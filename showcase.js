/* showcase — the splash as a playable surface.

   The stage has three layers: the ink sigil, the name, and a 3D object that
   smashes through the name and lands in front of it. A visitor can swap the
   whole thing for their photo or camera. Everything runs through a small WebGL2 datamosh: the picture is a feedback
   buffer, split into macroblocks, and each block copies the previous frame
   along its own motion vector instead of taking a fresh one.

   - Vectors come from the pointer, and for the camera also from real movement
     (one step of optical flow on a tiny greyscale copy).
   - A block that has been hurt holds its damage for a moment, then refreshes
     at random, like a decoder waiting for the next keyframe.
   - Changing the picture does not cut: the old one melts into the new one.
   - Holding charges a pull towards the pointer; letting go releases it.
   - Damage drains the signal. At zero the stage goes dark, then reboots with
     the next object.
   - Photos and camera frames never leave the page: nothing here uploads.

   Contract:
   - main.js owns opening and closing the splash and sends `sarin:splash`.
   - This file sends `sarin:hit`, `sarin:energy`, `sarin:play` and `sarin:lost`,
     which sound.js turns into noise.
   - play.js sends `sarin:pause` while an app is running on top.
   - The loop stops when the splash is closed, paused, hidden or at rest.
   - Reduced motion: nothing moves unless the visitor drags it. No arrival, no
     melting, no charge and no blackout.
   - Slow machines: the stage drops its resolution instead of its frame rate.
   - No WebGL2: the plain title and the doors stay, the stage controls go. */
(() => {
  const splash = document.querySelector('.boot');
  const canvas = splash?.querySelector('.boot__stage');
  if (!canvas) return;

  const $ = (s) => splash.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const say = (text) => { const el = $('.boot__hint'); if (el.textContent !== text) el.textContent = text; };
  const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return;

  /* ---------------- programs ---------------- */
  const VERT = `#version 300 es
    out vec2 vUv;
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      vUv = p;
      gl_Position = vec4(p * 2. - 1., 0., 1.);
    }`;
  const STEP = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uPrev, uSrc, uFlow;
    uniform vec2 uRes, uGrid;
    uniform float uSeed, uMax;
    out vec4 color;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1)) + uSeed) * 43758.55); }
    void main() {
      vec2 cell = floor(vec2(vUv.x, 1. - vUv.y) * uGrid);
      vec4 f = texelFetch(uFlow, ivec2(cell), 0);
      vec2 mv = (f.xy * 255. - 128.) / 127. * uMax;
      mv.y = -mv.y;
      vec2 px = round(mv) / uRes;
      vec3 held = vec3(
        texture(uPrev, vUv - px * 1.07).r,
        texture(uPrev, vUv - px).g,
        texture(uPrev, vUv - px * 0.94).b);
      vec3 fresh = texture(uSrc, vUv).rgb;
      color = vec4(hash(cell) < f.z ? fresh : held, 1.);
    }`;
  const SHOW = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uPrev;
    out vec4 color;
    void main() { color = vec4(texture(uPrev, vUv).rgb, 1.); }`;

  const program = (fragment) => {
    const id = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(id, s);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id));
    return { id, at: (name) => gl.getUniformLocation(id, name) };
  };
  let step;
  let show;
  try { step = program(STEP); show = program(SHOW); } catch { return; }
  const vao = gl.createVertexArray();

  const texture = (filter) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const srcTex = texture(gl.LINEAR);
  const flowTex = texture(gl.NEAREST);
  const pair = [0, 1].map(() => ({ tex: texture(gl.LINEAR), fbo: gl.createFramebuffer() }));

  splash.classList.add('has-stage');

  /* ---------------- stage size and motion grid ---------------- */
  const MAX_PUSH = 40;
  let W = 0;
  let H = 0;
  let scale = 1;      /* canvas pixels per CSS pixel */
  let quality = 1;    /* lowered when frames take too long */
  let block = 16;
  let gw = 0;
  let gh = 0;
  let vx;
  let vy;
  let hurt;           /* ms of damage left to hold, per block */
  let flowBytes;
  const plate = document.createElement('canvas'); /* the clean frame */
  const pen = plate.getContext('2d');

  const sizeStage = () => {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return false;
    const s = Math.max(0.66, Math.min(window.devicePixelRatio || 1, 1.5, 1920 / Math.max(cw, ch)) * quality);
    const w = Math.round(cw * s);
    const h = Math.round(ch * s);
    if (w === W && h === H) return false;
    W = w; H = h; scale = s;
    canvas.width = plate.width = W;
    canvas.height = plate.height = H;
    block = Math.round((cw < 700 ? 12 : 16) * s);
    gw = Math.ceil(W / block);
    gh = Math.ceil(H / block);
    vx = new Float32Array(gw * gh);
    vy = new Float32Array(gw * gh);
    hurt = new Float32Array(gw * gh);
    flowBytes = new Uint8Array(gw * gh * 4);
    for (const { tex, fbo } of pair) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    paintLayers();
    return true;
  };

  /* ---------------- subjects ---------------- */
  const serif = getComputedStyle(document.documentElement).getPropertyValue('--serif') || 'serif';
  const sigil = new Image();
  sigil.src = 'assets/ink-sigil-violet.svg';

  let subject = null; /* { kind, live, draw(), frame: {x,y,w,h} } */
  let picture = null; /* the visitor's photo, kept so a resize can redraw it */
  let stream = null;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;

  const ground = () => {
    pen.fillStyle = '#07070a';
    pen.fillRect(0, 0, W, H);
  };

  /* the name and the sigil are painted once per size, then only copied */
  const nameLayer = document.createElement('canvas');
  const sigilLayer = document.createElement('canvas');
  const word = (pen, lines, share) => {
    const tall = H > W;
    pen.fillStyle = '#ece7dd';
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    pen.font = `400 100px ${serif}`;
    const widest = Math.max(...lines.map((l) => pen.measureText(l).width));
    const size = Math.min((W * share / widest) * 100, H * (tall ? 0.29 : 0.62));
    pen.font = `400 ${size}px ${serif}`;
    if ('letterSpacing' in pen) pen.letterSpacing = `${-size * 0.035}px`;
    const lead = size * 0.8;
    const top = H * (tall ? 0.33 : 0.43) - ((lines.length - 1) * lead) / 2 + size * 0.24;
    lines.forEach((l, i) => pen.fillText(l, W / 2 - size * 0.0175, top + i * lead));
    if ('letterSpacing' in pen) pen.letterSpacing = '0px';
  };
  const paintLayers = () => {
    for (const layer of [nameLayer, sigilLayer]) { layer.width = W; layer.height = H; }
    word(nameLayer.getContext('2d'), H > W ? ['sarin', 'grey'] : ['sarin grey'], 0.93);
    if (!sigil.naturalWidth) return;
    const h = Math.min(H * 0.86, (W * 0.92 * 1200) / 896);
    const w = (h * 896) / 1200;
    sigilLayer.getContext('2d').drawImage(sigil, (W - w) / 2, H * 0.42 - h / 2, w, h);
  };

  const whole = () => ({ x: 0, y: 0, w: W, h: H });

  /* the sigil stays put; the name and the object lean with the pointer */
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const backdrop = (between) => {
    ground();
    between?.();
    pen.drawImage(nameLayer, -lean.x * 9 * scale, -lean.y * 5 * scale);
    pen.globalCompositeOperation = 'screen';
    pen.drawImage(sigilLayer, 0, 0);
    pen.globalCompositeOperation = 'source-over';
  };

  /* no object: while one loads, or if none can */
  const bareSubject = () => ({ kind: 'sigil', live: false, draw: () => backdrop() });

  /* the cyberdeck's own display: a readout of what is being done to it */
  const screen = document.createElement('canvas');
  screen.width = screen.height = 512;
  const ink = screen.getContext('2d');
  const trace = new Array(64).fill(0);
  const log = [];
  let hits = 0;
  let torn = 0;
  let painted = 0;
  const note = (line) => { log.unshift(line); log.length = Math.min(log.length, 4); };
  const paintScreen = (now) => {
    painted = now;
    const acid = '#b8ff5c';
    ink.fillStyle = '#07070a';
    ink.fillRect(0, 0, 512, 512);
    ink.fillStyle = acid;
    ink.textBaseline = 'alphabetic';
    ink.font = '30px ui-monospace, Menlo, Consolas, monospace';
    ink.fillText('s4rin.xyz', 30, 56);
    ink.font = `400 150px ${serif}`;
    ink.fillStyle = signal < 35 ? '#ff4a9e' : '#ece7dd';
    ink.fillText(`${Math.ceil(signal)}%`, 24, 196);
    trace.push(Math.min(1, energy / 5 + charge * 0.8));
    trace.shift();
    ink.strokeStyle = '#a99cff';
    ink.lineWidth = 5;
    ink.beginPath();
    trace.forEach((v, i) => ink.lineTo(30 + i * 7.2, 268 - (i % 2 ? 1 : -1) * (2 + v * 44)));
    ink.stroke();
    ink.font = '30px ui-monospace, Menlo, Consolas, monospace';
    ink.fillStyle = acid;
    const lines = charge ? [`holding ${Math.round(charge * 100)}%`, ...log] : log.length ? log : ['break me'];
    lines.slice(0, 4).forEach((line, i) => {
      ink.globalAlpha = 1 - i * 0.24;
      ink.fillText(`> ${line}${i || Math.floor(now / 500) % 2 ? '' : '_'}`, 30, 362 + i * 42);
    });
    ink.globalAlpha = 1;
    return screen;
  };

  const ARRIVE = 0.85; /* seconds from far away to the name */
  const objectSubject = (key) => {
    const model = window.sarinObjects.stage(key);
    let clock = reduced ? 9 : 0;
    return {
      kind: key,
      live: true,
      model,
      arrive() { if (!reduced) clock = 0; },
      draw(dt) {
        const before = clock;
        clock += dt;
        const u = clock - ARRIVE;
        const away = u < 0
          ? 30 * (1 - Math.pow(clock / ARRIVE, 1.7))
          : -2.3 * Math.exp(-3.4 * u) * Math.sin(6.5 * u);
        if (before < ARRIVE && u >= 0) {
          burst(W / 2, H * 0.43, 2.1);
          emit('sarin:hit', { power: 0.9 });
        }
        model.place(away, (H > W ? 0.9 : 0.8) * (1 - charge * 0.3));
        const now = performance.now();
        if (key === 'cyberdeck' && now - painted > 80) model.panel(paintScreen(now));
        model.render(W, H, reduced ? 0 : dt * (1 + charge * 5));
        const shake = charge * 9 * scale;
        const x = lean.x * 26 * scale + (Math.random() - 0.5) * shake;
        const y = lean.y * 16 * scale + (Math.random() - 0.5) * shake - H * 0.05;
        const place = () => pen.drawImage(model.canvas, x, y);
        backdrop(u < 0 ? place : null);
        if (u >= 0) place();
      }
    };
  };

  /* photos and camera keep their own shape, above the controls */
  const fit = (w, h) => {
    const top = 64 * scale;
    const foot = ($('.boot__deck').offsetHeight + 24) * scale;
    const room = { w: W - 32 * scale, h: Math.max(H * 0.3, H - top - foot) };
    const s = Math.min(room.w / w, room.h / h);
    return {
      x: Math.round((W - w * s) / 2), y: Math.round(top + (room.h - h * s) / 2),
      w: Math.round(w * s), h: Math.round(h * s)
    };
  };

  const photoSubject = () => ({
    kind: 'photo',
    live: false,
    draw() {
      ground();
      const f = this.frame = fit(picture.width, picture.height);
      pen.drawImage(picture, f.x, f.y, f.w, f.h);
    }
  });

  const cameraSubject = () => ({
    kind: 'camera',
    live: true,
    draw() {
      ground();
      if (!video.videoWidth) return;
      const f = this.frame = fit(video.videoWidth, video.videoHeight);
      pen.save();
      pen.translate(f.x * 2 + f.w, 0);
      pen.scale(-1, 1);
      pen.drawImage(video, f.x, f.y, f.w, f.h);
      pen.restore();
      opticalFlow(f);
    }
  });

  const lostScreen = () => {
    ground();
    word(pen, H > W ? ['signal', 'lost'] : ['signal lost'], 0.6);
  };

  /* what a door leads to, shown while the pointer rests on it */
  const peeks = {};
  let peek = null;
  const peekScreen = () => {
    ground();
    const s = Math.max(W / peek.naturalWidth, H / peek.naturalHeight);
    const w = peek.naturalWidth * s;
    const h = peek.naturalHeight * s;
    pen.drawImage(peek, (W - w) / 2, (H - h) * 0.35, w, h);
  };

  /* one Lucas-Kanade step per block, on a copy with one pixel per block */
  const small = document.createElement('canvas');
  const smallPen = small.getContext('2d', { willReadFrequently: true });
  let lumaBefore = null;
  const opticalFlow = (f) => {
    if (small.width !== gw || small.height !== gh) {
      small.width = gw;
      small.height = gh;
      lumaBefore = null;
    }
    smallPen.drawImage(plate, 0, 0, gw * block, gh * block, 0, 0, gw, gh);
    const px = smallPen.getImageData(0, 0, gw, gh).data;
    const luma = new Float32Array(gw * gh);
    for (let i = 0; i < luma.length; i++) luma[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
    if (lumaBefore) {
      const x0 = Math.ceil(f.x / block) + 1;
      const x1 = Math.floor((f.x + f.w) / block) - 1;
      const y0 = Math.ceil(f.y / block) + 1;
      const y1 = Math.floor((f.y + f.h) / block) - 1;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * gw + x;
          const dt = luma[i] - lumaBefore[i];
          if (Math.abs(dt) < 9) continue; /* sensor noise */
          const dx = (luma[i + 1] - luma[i - 1]) / 2;
          const dy = (luma[i + gw] - luma[i - gw]) / 2;
          const d = dx * dx + dy * dy + 60;
          push(i, clamp(-dt * dx / d, -1, 1) * block * 0.7, clamp(-dt * dy / d, -1, 1) * block * 0.7, 700);
        }
      }
    }
    lumaBefore = luma;
  };

  /* ---------------- damage ---------------- */
  const push = (i, dx, dy, hold) => {
    vx[i] = clamp(vx[i] + dx, -MAX_PUSH, MAX_PUSH);
    vy[i] = clamp(vy[i] + dy, -MAX_PUSH, MAX_PUSH);
    hurt[i] = Math.max(hurt[i], hold);
  };

  const smear = (x, y, dx, dy, radius) => {
    const r = Math.ceil(radius / block);
    const cx = Math.floor(x / block);
    const cy = Math.floor(y / block);
    for (let gy = Math.max(0, cy - r); gy <= Math.min(gh - 1, cy + r); gy++) {
      for (let gx = Math.max(0, cx - r); gx <= Math.min(gw - 1, cx + r); gx++) {
        const d = Math.hypot(gx - cx, gy - cy) / r;
        if (d > 1 || Math.random() < d * 0.7) continue; /* ragged, blocky edge */
        const k = (1 - d * 0.6) * 0.3;
        push(gy * gw + gx, dx * k, dy * k, 1800 + Math.random() * 1800);
      }
    }
  };

  const burst = (x, y, power) => {
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const dx = (gx + 0.5) * block - x;
        const dy = (gy + 0.5) * block - y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(W, H) * 0.55;
        if (d > reach || Math.random() < 0.25) continue;
        const k = (1 - d / reach) * power * 15;
        push(gy * gw + gx, (dx / d) * k, (dy / d) * k, 900 + Math.random() * 1100);
      }
    }
  };

  /* everything within reach slides towards the pointer */
  const pull = (x, y, power) => {
    const reach = Math.min(W, H) * (0.25 + power * 0.45);
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const dx = x - (gx + 0.5) * block;
        const dy = y - (gy + 0.5) * block;
        const d = Math.hypot(dx, dy) || 1;
        if (d > reach || Math.random() < 0.55) continue;
        const k = (1 - d / reach) * power * 3.4;
        push(gy * gw + gx, (dx / d - (dy / d) * 0.7) * k, (dy / d + (dx / d) * 0.7) * k, 260 + Math.random() * 500);
      }
    }
  };

  /* the old picture runs like wet paint while the new one comes through */
  const melt = (hold = 420) => {
    if (reduced || !W) { refresh(); return; }
    redraw = true;
    for (let gx = 0; gx < gw; gx++) {
      const run = 3 + Math.random() * 13;
      const side = (Math.random() - 0.5) * 7;
      for (let gy = 0; gy < gh; gy++) push(gy * gw + gx, side, run, Math.random() * hold);
    }
    wake();
  };

  /* ---------------- signal ---------------- */
  const meter = $('.boot__signal b');
  const ORDER = ['cyberdeck', 'swarm', 'eye', 'prism'];
  let signal = 100;
  let calm = 0;
  let lost = false;
  const drain = (amount) => {
    if (reduced || lost) return;
    signal = Math.max(0, signal - amount);
    calm = 0;
    if (signal === 0) lose();
  };
  const lose = () => {
    lost = true;
    charge = 0;
    from = null;
    emit('sarin:lost', true);
    burst(W / 2, H * 0.43, 3);
    melt(500);
    setTimeout(() => {
      lost = false;
      signal = 100;
      note('rebooted');
      emit('sarin:lost', false);
      const next = ORDER[(ORDER.indexOf(subject.kind) + 1) % ORDER.length];
      if (open && subject.model) useKey(next);
      else melt();
    }, 1900);
  };

  /* ---------------- frame ---------------- */
  let open = !splash.classList.contains('is-out');
  let paused = false;
  let raf = 0;
  let last = 0;
  let front = 0;
  let clean = true;  /* the next step takes every block fresh */
  let redraw = false; /* a still subject changed */
  let slow = 0;
  let charge = 0;    /* 0 to 1 while the pointer is held */
  let from = null;   /* where the pressed pointer is */
  let travelled = 0;
  let film = null;   /* a clip being recorded */
  let energy = 0;

  const upload = (tex, unit, source) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  };

  const present = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(show.id);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pair[front].tex);
    gl.uniform1i(show.at('uPrev'), 0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now) => {
    raf = 0;
    if (!open || paused || document.hidden || !subject || !W) return;
    const gap = last ? now - last : 16.7;
    if (gap < 14) { raf = requestAnimationFrame(tick); return; } /* same look at 120 Hz */
    last = now;
    const dt = Math.min(gap, 50);

    slow = gap > 30 && gap < 400 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40 && quality > 0.5 && !film) {
      slow = 0;
      quality *= 0.75;
      if (sizeStage()) clean = true;
    }

    if (from?.still && !reduced && now - from.since > 200) {
      charge = Math.min(1, (now - from.since - 200) / 1300);
      pull(from.x, from.y, 0.3 + charge);
    }
    lean.x += (lean.tx - lean.x) * 0.07;
    lean.y += (lean.ty - lean.y) * 0.07;
    calm += dt;
    if (calm > 1500 && signal < 100 && !lost) signal = Math.min(100, signal + dt * 0.006);
    const reading = lost ? '--' : `${Math.ceil(signal)}%`;
    if (meter.textContent !== reading) meter.textContent = reading;

    if (subject.live || clean || redraw) {
      if (lost) lostScreen();
      else if (peek) peekScreen();
      else subject.draw(dt / 1000);
      upload(srcTex, 1, plate);
      redraw = false;
    }

    /* idle blocks of a live subject stay fresh; hurt ones hold, then heal */
    let alive = false;
    let sum = 0;
    const fade = Math.pow(0.9, dt / 16.7);
    for (let i = 0; i < hurt.length; i++) {
      const moving = Math.abs(vx[i]) + Math.abs(vy[i]);
      let fresh = subject.live ? 1 : 0;
      if (hurt[i] > 0) {
        hurt[i] -= dt;
        fresh = subject.live ? 0.03 : 0;
        alive = true;
      } else if (hurt[i] > -900) {
        hurt[i] -= dt;
        fresh = 0.12;
        alive = true;
      }
      if (clean || (hurt[i] <= -900 && hurt[i] > -1e6)) {
        fresh = 1; /* the last blocks snap clean */
        hurt[i] = -1e6;
        alive = true;
      }
      const o = i * 4;
      flowBytes[o] = 128 + Math.round((clamp(vx[i], -MAX_PUSH, MAX_PUSH) / MAX_PUSH) * 127);
      flowBytes[o + 1] = 128 + Math.round((clamp(vy[i], -MAX_PUSH, MAX_PUSH) / MAX_PUSH) * 127);
      flowBytes[o + 2] = Math.round(fresh * 255);
      flowBytes[o + 3] = 255;
      vx[i] *= fade;
      vy[i] *= fade;
      sum += moving;
    }
    energy = sum / hurt.length;

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, flowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, flowBytes);

    const back = 1 - front;
    gl.bindFramebuffer(gl.FRAMEBUFFER, pair[back].fbo);
    gl.viewport(0, 0, W, H);
    gl.useProgram(step.id);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pair[front].tex);
    gl.uniform1i(step.at('uPrev'), 0);
    gl.uniform1i(step.at('uSrc'), 1);
    gl.uniform1i(step.at('uFlow'), 2);
    gl.uniform2f(step.at('uRes'), W, H);
    gl.uniform2f(step.at('uGrid'), W / block, H / block);
    gl.uniform1f(step.at('uMax'), MAX_PUSH);
    gl.uniform1f(step.at('uSeed'), (now % 9973) / 7);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    front = back;
    clean = false;
    present();
    if (film) film.frame();

    emit('sarin:energy', Math.min(1, energy / 3));
    emit('sarin:play', { x: hand.x / W, y: hand.y / H, level: from && !charge ? hand.level : 0, charge, tone: subject.kind });
    hand.level *= 0.86;
    const spinning = subject.live && !(reduced && subject.model && !subject.model.busy());
    if (alive || spinning || from || film || lost || signal < 100) raf = requestAnimationFrame(tick);
    else { last = 0; quiet(); }
  };

  const quiet = () => {
    emit('sarin:energy', 0);
    emit('sarin:play', { x: 0, y: 0, level: 0, charge: 0, tone: subject?.kind });
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const refresh = () => { clean = true; vx?.fill(0); vy?.fill(0); lumaBefore = null; wake(); };

  /* ---------------- choosing a subject ---------------- */
  const HINT = {
    object: matchMedia('(pointer: coarse)').matches ? 'Break it. Drag, tap, hold.' : 'Break it. Drag, click, hold.',
    photo: 'Wreck it. Nothing is uploaded.',
    camera: 'Move. Nothing is uploaded.'
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  };

  const choose = (next, hint) => {
    if (next.kind !== 'camera') stopCamera();
    subject = next;
    splash.dataset.subject = next.kind;
    splash.querySelectorAll('[data-subject-key]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.subjectKey === next.kind));
    });
    say(hint);
    next.arrive?.();
    melt();
  };

  let asked = '';
  const useKey = async (key) => {
    asked = key;
    if (key === 'camera') { await useCamera(); return; }
    if (!window.sarinObjects) return;
    const next = objectSubject(key);
    const wait = setTimeout(() => say('Loading.'), 400);
    try { await next.model.ready; } catch { say('Didn’t load. Pick another.'); return; } finally { clearTimeout(wait); }
    if (asked === key) choose(next, HINT.object);
  };

  const useCamera = async () => {
    if (stream) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      say('No camera here. Use a photo.');
      return;
    }
    say('Allow the camera.');
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      if (!open || paused || asked !== 'camera') { got.getTracks().forEach((t) => t.stop()); return; }
      stream = got;
      video.srcObject = got;
      await video.play();
      choose(cameraSubject(), HINT.camera);
    } catch (error) {
      stopCamera();
      say(error?.name === 'NotAllowedError'
        ? 'Camera blocked. Allow it in the address bar, or use a photo.'
        : 'No camera found. Use a photo.');
    }
  };

  const usePhoto = async (file) => {
    if (!file) return;
    try {
      const full = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const s = Math.min(1, 2000 / Math.max(full.width, full.height));
      picture = document.createElement('canvas');
      picture.width = Math.max(1, Math.round(full.width * s));
      picture.height = Math.max(1, Math.round(full.height * s));
      picture.getContext('2d').drawImage(full, 0, 0, picture.width, picture.height);
      full.close();
      asked = 'photo';
      choose(photoSubject(), HINT.photo);
      if (!reduced) sweep();
    } catch {
      say('Can’t open that file. Try a JPG or PNG.');
    }
  };

  splash.querySelectorAll('[data-subject-key]').forEach((b) => {
    b.addEventListener('click', () => useKey(b.dataset.subjectKey));
  });
  const file = $('#splash-photo');
  file.addEventListener('change', () => { usePhoto(file.files[0]); file.value = ''; });

  splash.addEventListener('dragover', (e) => {
    if (![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    splash.classList.add('is-drop');
  });
  splash.addEventListener('dragleave', (e) => { if (!splash.contains(e.relatedTarget)) splash.classList.remove('is-drop'); });
  splash.addEventListener('drop', (e) => {
    e.preventDefault();
    splash.classList.remove('is-drop');
    usePhoto(e.dataTransfer.files[0]);
  });

  /* ---------------- pointer ---------------- */
  const hand = { x: 0, y: 0, level: 0 };
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * scale, y: (e.clientY - r.top) * scale };
  };
  splash.addEventListener('pointermove', (e) => {
    if (reduced || e.pointerType !== 'mouse') return;
    lean.tx = (e.clientX / innerWidth) * 2 - 1;
    lean.ty = (e.clientY / innerHeight) * 2 - 1;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || lost || from) return;
    canvas.setPointerCapture(e.pointerId);
    from = { ...at(e), id: e.pointerId, still: true, since: performance.now() };
    travelled = 0;
    wake();
  });
  canvas.addEventListener('contextmenu', (e) => { if (from) e.preventDefault(); });
  canvas.addEventListener('pointermove', (e) => {
    const to = at(e);
    if (lost || (from && e.pointerId !== from.id)) return;
    if (from && charge > 0.15) { from.x = to.x; from.y = to.y; return; }
    /* a hovering mouse only scratches; a drag tears */
    const hover = !from;
    if (hover && (e.pointerType !== 'mouse' || reduced)) return;
    const a = from || { x: to.x - e.movementX * scale, y: to.y - e.movementY * scale };
    const dx = to.x - a.x;
    const dy = to.y - a.y;
    const length = Math.hypot(dx, dy);
    if (!hover) {
      from.x = to.x;
      from.y = to.y;
      travelled += length;
      if (travelled > 8 * scale) { from.still = false; charge = 0; }
      hand.x = to.x;
      hand.y = to.y;
      hand.level = Math.min(1, hand.level + length / (90 * scale));
      torn += length / scale;
      drain((length / scale) * 0.012);
    }
    if (length < 0.5 || !W) return;
    const force = hover ? 0.35 : 1;
    const radius = (hover ? 44 : 92) * scale;
    const steps = Math.ceil(length / (radius * 0.6));
    for (let s = 1; s <= steps; s++) {
      smear(a.x + (dx * s) / steps, a.y + (dy * s) / steps, (dx / steps) * force * 1.6, (dy / steps) * force * 1.6, radius);
    }
    if (!hover && from) subject?.model?.turn(dx / scale, dy / scale);
    wake();
  });
  const blow = (x, y, power) => {
    burst(x, y, power);
    if (!reduced) subject?.model?.shatter(power);
    hits += 1;
    note(power > 1.5 ? `blast ${Math.round(power * 25)}%` : `hit ${hits}`);
    emit('sarin:hit', { power: Math.min(1.3, (subject?.model ? 0.8 : 0.5) * (0.8 + power * 0.25)) });
    drain(power * 11);
    wake();
  };
  const release = (e) => {
    if (!from || e.pointerId !== from.id) return;
    const { x, y, still } = from;
    const held = charge;
    from = null;
    charge = 0;
    if (!still) note(`torn ${Math.round(torn).toLocaleString('en-US')}px`);
    if (still && e.type === 'pointerup') blow(x, y, 1 + held * 3);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  /* one swipe across the picture, to show that it gives */
  const sweep = () => {
    const y0 = H * (0.32 + Math.random() * 0.2);
    let i = 0;
    const go = () => {
      if (!open || paused || i > 26) return;
      const x = W * (0.12 + (i / 26) * 0.76);
      smear(x, y0 + Math.sin(i / 4) * H * 0.05, 26 * scale, Math.cos(i / 3) * 9 * scale, 84 * scale);
      i += 1;
      wake();
      setTimeout(go, 22);
    };
    go();
  };

  /* ---------------- save and mend ---------------- */
  $('[data-splash-act="mend"]').addEventListener('click', () => { hurt.fill(-1e6); refresh(); });

  $('[data-splash-act="blast"]').addEventListener('click', () => { if (W && !lost) blow(W / 2, H * 0.43, 2); });

  const mark = (c, w, h) => {
    const size = Math.max(14, Math.round(Math.min(w, h) * 0.032));
    c.font = `${size}px ui-monospace, Menlo, Consolas, monospace`;
    c.textAlign = 'right';
    c.fillStyle = '#ece7dd';
    c.shadowColor = 'rgba(0,0,0,.8)';
    c.shadowBlur = size * 0.6;
    c.fillText('s4rin.xyz', w - size, h - size);
  };
  const handOver = async (blob, filename) => {
    const image = new File([blob], filename, { type: blob.type });
    /* phones get the share sheet, which includes saving to photos */
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [image] })) {
      try { await navigator.share({ files: [image] }); return; } catch (error) { if (error?.name === 'AbortError') return; }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    say('Saved.');
  };

  $('[data-splash-act="save"]').addEventListener('click', () => {
    if (!W) return;
    present(); /* draw and read in one task: the buffer is not preserved */
    const f = subject.frame || whole();
    const out = document.createElement('canvas');
    out.width = f.w;
    out.height = f.h;
    const c = out.getContext('2d');
    c.drawImage(canvas, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
    mark(c, f.w, f.h);
    out.toBlob((blob) => {
      if (blob) handOver(blob, 'broken-by-me-s4rin.png');
      else say('Couldn’t save that.');
    }, 'image/png');
  });

  /* a five second clip of the stage, with sound when it is on */
  const CLIP = 5;
  const clip = $('[data-splash-act="clip"]');
  const format = window.MediaRecorder && canvas.captureStream
    && ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((f) => MediaRecorder.isTypeSupported(f));
  if (!format) clip.remove();
  const record = () => {
    const f = subject.frame || whole();
    const s = Math.min(1, 1280 / Math.max(f.w, f.h));
    const out = document.createElement('canvas');
    out.width = Math.round((f.w * s) / 2) * 2;
    out.height = Math.round((f.h * s) / 2) * 2;
    const c = out.getContext('2d', { alpha: false });
    const tracks = [...out.captureStream(30).getVideoTracks(), ...(window.sarinSound?.tracks() || [])];
    const parts = [];
    let recorder;
    try { recorder = new MediaRecorder(new MediaStream(tracks), { mimeType: format, videoBitsPerSecond: 9e6 }); } catch { say('Can’t record here.'); return; }
    const start = performance.now();
    film = {
      stop() { if (recorder.state !== 'inactive') recorder.stop(); },
      frame() {
        const left = Math.ceil(CLIP - (performance.now() - start) / 1000);
        c.shadowBlur = 0;
        c.drawImage(canvas, f.x, f.y, f.w, f.h, 0, 0, out.width, out.height);
        mark(c, out.width, out.height);
        if (left <= 0) this.stop();
        else if (clip.textContent !== `rec ${left}`) clip.textContent = `rec ${left}`;
      }
    };
    recorder.addEventListener('dataavailable', (e) => { if (e.data.size) parts.push(e.data); });
    recorder.addEventListener('stop', () => {
      film = null;
      clip.textContent = 'clip';
      clip.removeAttribute('data-on');
      tracks.forEach((track) => track.stop());
      const type = format.split(';')[0];
      if (parts.length) handOver(new Blob(parts, { type }), `broken-by-me-s4rin.${type.slice(6)}`);
    });
    clip.setAttribute('data-on', '');
    recorder.start();
    wake();
  };
  clip.addEventListener('click', () => { if (film) film.stop(); else if (W) record(); });

  /* resting on a door melts the stage into what is behind it */
  if (!reduced && matchMedia('(hover: hover)').matches) {
    splash.querySelectorAll('[data-peek]').forEach((door) => {
      const look = async () => {
        const image = peeks[door.dataset.peek] ||= Object.assign(new Image(), { src: door.dataset.peek });
        door.dataset.looking = '';
        try { await image.decode(); } catch { return; }
        if (!('looking' in door.dataset) || lost || film) return;
        peek = image;
        melt(360);
      };
      const away = () => {
        delete door.dataset.looking;
        if (!peek) return;
        peek = null;
        melt(360);
      };
      door.addEventListener('pointerenter', look);
      door.addEventListener('pointerleave', away);
    });
  }

  /* ---------------- life cycle ---------------- */
  window.addEventListener('sarin:splash', (e) => {
    open = e.detail.open;
    if (!open) {
      film?.stop();
      if (stream) useKey(ORDER[0]);
      from = null;
      charge = 0;
      quiet();
      return;
    }
    if (sizeStage()) clean = true;
    if (e.detail.subject) splash.querySelector(`[data-subject-key="${e.detail.subject}"], #splash-photo`)?.focus();
    refresh();
    subject.arrive?.();
  });
  window.addEventListener('sarin:pause', (e) => {
    paused = e.detail;
    if (paused && stream) useKey(ORDER[0]);
    if (paused) { film?.stop(); peek = null; quiet(); } else { redraw = true; wake(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  new ResizeObserver(() => { if (open && sizeStage()) refresh(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    open = false;
    splash.classList.remove('has-stage');
  });

  sizeStage();
  subject = bareSubject();
  splash.dataset.subject = subject.kind;
  say(HINT.object);
  refresh();
  sigil.decode().then(() => { if (W) paintLayers(); refresh(); }).catch(() => {});
  if (window.sarinObjects) useKey(ORDER[0]);
  else {
    splash.querySelectorAll('[data-object]').forEach((b) => b.remove());
    if (!reduced) setTimeout(sweep, 900);
  }
})();
