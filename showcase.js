/* showcase — the splash as a playable surface.

   It opens on three layers: the ink sigil, the name, and a cyberdeck that
   smashes through the name and lands in front of it. From there a visitor flies
   from project to project (worlds.js holds the stops and draws them), or swaps
   the stage for their photo or camera. Everything runs through a small WebGL2 datamosh: the picture is a feedback
   buffer, split into macroblocks, and each block copies the previous frame
   along its own motion vector instead of taking a fresh one.

   - Vectors come from the pointer, and for the camera also from real movement
     (one step of optical flow on a tiny greyscale copy).
   - A block that has been hurt holds its damage for a moment, then refreshes
     at random, like a decoder waiting for the next keyframe.
   - Changing the picture does not cut: the old one melts into the new one.
   - Holding charges a pull towards the pointer; letting go releases it.
   - Damage drains the signal. At zero the stage goes dark, then reboots and
     flies to the next stop.
   - Flying: scroll, flick, arrow keys, the project strip or the "next" door.
     One gesture is one stop. The camera goes straight through what it leaves.
   - At stops that are loopers, what a visitor plays comes round again.
   - Photos and camera frames never leave the page: nothing here uploads.

   Contract:
   - main.js owns opening and closing the splash and sends `sarin:splash`.
   - This file sends `sarin:hit`, `sarin:beat`, `sarin:energy`, `sarin:play` and
     `sarin:lost`, which sound.js turns into noise.
   - play.js sends `sarin:pause` while an app is running on top.
   - The loop stops when the splash is closed, paused, hidden or at rest.
   - Reduced motion: nothing moves unless the visitor drags it. No arrival, no
     melting, no charge, no blackout, and stops change without a flight.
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

  /* ---------------- the journey ---------------- */
  const makeWorlds = () => { try { return window.sarinWorlds?.stage() || null; } catch (error) { console.warn(error); return null; } };
  const worlds = makeWorlds();
  const STOPS = worlds ? window.sarinWorlds.list : [{ key: 'cyberdeck', name: 'sarin grey', label: 'home' }];
  const ARRIVE = 0.85; /* seconds from far away to the name */
  const FLY = 1.25;    /* seconds between two stops */
  const DEPTH = 14;    /* how far apart they are, as in worlds.js */
  let stop = 0;        /* where the visitor is, or is flying to */
  let next = null;     /* one more flight, asked for during this one */
  const flight = { from: 0, to: 0, clock: 1, way: 1, eased: 0 };
  const flying = () => flight.from !== flight.to;
  let intro = reduced ? 9 : 0;
  let since = 9;       /* seconds since the last landing */
  let time = 0;
  let frame = 0;
  let pulse = 0;       /* heartbeats so far */
  let heat = 0;        /* how hard the visitor has been at it lately */

  const models = {};
  const modelOf = (index) => {
    const name = index ? STOPS[index].model : 'cyberdeck';
    if (!name || !window.sarinObjects) return null;
    if (!models[name]) {
      const model = window.sarinObjects.stage(name);
      models[name] = { model, on: false };
      model.ready.then(() => { models[name].on = true; redraw = true; wake(); }, () => {});
    }
    return models[name];
  };

  /* a project's own screen on the cyberdeck's display */
  const panels = {};
  const panelOf = (src) => {
    if (!panels[src]) {
      const c = document.createElement('canvas');
      c.width = c.height = 512;
      panels[src] = { c, on: false };
      const image = Object.assign(new Image(), { src });
      image.decode().then(() => { c.getContext('2d').drawImage(image, 0, 0, 512, 512); panels[src].on = true; }, () => {});
    }
    return panels[src].on ? panels[src].c : null;
  };

  const drawModel = (index, delta, dt) => {
    const held = modelOf(index);
    if (!held?.on || delta < -0.4) return;
    const { model } = held;
    const u = intro - ARRIVE;
    const away = index === 0 && u < 0
      ? 30 * (1 - Math.pow(intro / ARRIVE, 1.7))
      : delta ? (delta > 0 ? 30 * delta : 9 * delta) : -2.3 * Math.exp(-3.4 * since) * Math.sin(6.5 * since);
    model.place(away, (H > W ? 0.9 : 0.8) * (index ? 0.72 : 1) * (1 - charge * 0.3));
    const now = performance.now();
    if (now - painted > (index ? 400 : 80)) {
      if (!index) model.panel(paintScreen(now));
      else if (STOPS[index].panel) { const c = panelOf(STOPS[index].panel); if (c) { painted = now; model.panel(c); } }
    }
    model.render(W, H, reduced ? 0 : dt * (1 + charge * 5));
    const shake = charge * 9 * scale;
    return () => pen.drawImage(model.canvas,
      lean.x * 26 * scale + (Math.random() - 0.5) * shake,
      lean.y * 16 * scale + (Math.random() - 0.5) * shake - H * 0.05);
  };

  /* the opening layers as seen from further back, or from inside them */
  const flyLayers = (delta) => {
    const cy = H * (H > W ? 0.33 : 0.43);
    for (const [layer, depth, mode] of [[nameLayer, 3.5, 'source-over'], [sigilLayer, 6, 'screen']]) {
      const z = (depth + delta * DEPTH) / depth;
      if (z < 0.12) continue;
      pen.globalCompositeOperation = mode;
      pen.globalAlpha = Math.min(1, z * 1.6 - 0.15, 3 / (z * z));
      pen.drawImage(layer, W / 2 - W / 2 / z, cy - cy / z, W / z, H / z);
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
  };

  /* flying drags the whole picture outwards, or back in */
  const rush = (speed) => {
    const cy = H * (H > W ? 0.33 : 0.43);
    const reach = Math.hypot(W, H) / 2;
    for (let i = 0; i < hurt.length; i++) {
      if (Math.random() > 0.11) continue; /* the rest shows what is flying past */
      const dx = ((i % gw) + 0.5) * block - W / 2;
      const dy = (Math.floor(i / gw) + 0.5) * block - cy;
      const k = (speed * 13 * scale) / reach;
      push(i, dx * k, dy * k, 40 + Math.random() * 130);
    }
  };

  const spot = { x: -1, y: 0, near: 0 }; /* the pointer, wherever it is */
  const feed = document.createElement('canvas'); /* what the camera wall shows */
  const feedPen = feed.getContext('2d');
  feed.width = 640;

  const surroundings = (settle, speed) => ({
    t: time, frame, lean, settle, heat, torn,
    beat: reduced ? 0 : Math.exp(-(pulse % 1) * 6),
    tear: reduced ? 0 : charge * 0.7 + Math.min(0.35, energy * 0.05) + Math.min(0.5, speed * 0.16),
    down: Boolean(from) && !charge,
    near: spot.near,
    bars: trace.slice(-23),
    feed,
    hand: spot.near ? { x: clamp(spot.x / W, 0, 1), y: clamp(spot.y / H / 0.62, 0, 1) } : { x: 0.5 + Math.sin(time) * 0.2, y: 0.5 + Math.cos(time * 0.7) * 0.2 },
    point: { x: ((spot.x / W) * 2 - 1) * (W / H), y: 1 - (spot.y / H) * 2 - (H > W ? 0.34 : 0.14) }
  });

  const land = () => {
    flight.from = flight.to;
    since = 0;
    burst(W / 2, H * 0.43, 1.4, 0.45); /* short, so the project shows */
    emit('sarin:hit', { power: 0.65 });
    if (next === null) return;
    const [index, way] = next;
    next = null;
    fly(index, way);
  };

  const journey = {
    get kind() { return STOPS[stop].key; },
    live: true,
    arrive() { if (!reduced && !flying() && stop === 0) intro = 0; },
    model: {
      turn(dx, dy) { modelOf(stop)?.model.turn(dx, dy); if (stop) worlds.turn(dx, dy); },
      shatter(power) { modelOf(stop)?.model.shatter(power); if (stop) worlds.shatter(power); },
      busy: () => Boolean(modelOf(stop)?.model.busy() || (stop && worlds.busy()))
    },
    draw(dt) {
      if (reduced) dt = 0;
      const before = intro;
      intro += dt;
      since += dt;
      time += dt;
      frame += 1;
      const want = flying() || since < 1 ? 0 : Math.min(1, energy / 2.6 + charge);
      heat += (want - heat) * (want > heat ? 0.07 : 0.008);
      const beats = Math.floor(pulse);
      pulse += (dt * (66 + heat * 92)) / 60;
      if (STOPS[stop].beat && !flying() && Math.floor(pulse) > beats) emit('sarin:beat', { power: 0.5 + heat * 0.5 });

      let t = 0;
      let speed = 0;
      if (flying()) {
        flight.clock = Math.min(1, flight.clock + dt / FLY);
        const c = flight.clock;
        t = c < 0.5 ? 4 * c * c * c : 1 - Math.pow(2 - 2 * c, 3) / 2;
        speed = (t - flight.eased) / Math.max(dt, 0.001);
        flight.eased = t;
        rush(speed * flight.way);
      }
      const { from: a, to: b, way } = flight;
      const atHome = !flying() && a === 0;
      if (atHome) {
        const place = drawModel(0, 0, dt);
        if (before < ARRIVE && intro >= ARRIVE && place) {
          since = 0;
          burst(W / 2, H * 0.43, 2.1);
          emit('sarin:hit', { power: 0.9 });
        }
        if (!place && !reduced) intro = 0; /* it waits for the model */
        backdrop(intro < ARRIVE ? place : null);
        if (intro >= ARRIVE) place?.();
      } else {
        ground();
        const home = a === 0 ? -t * way : b === 0 ? (1 - t) * way : null;
        if (home !== null) flyLayers(home);
        const settle = -Math.exp(-3.4 * since) * Math.sin(6.5 * since);
        worlds.render(W, H, dt, { from: a, to: b, t, way, speed: speed * way }, surroundings(settle, speed));
        pen.drawImage(worlds.canvas, 0, 0);
        const seen = flying() ? [[a, -t * way], [b, (1 - t) * way]].sort((x, y) => y[1] - x[1]) : [[a, 0]];
        for (const [index, delta] of seen) drawModel(index, delta, dt)?.();
      }
      if (flight.clock === 1 && flying()) land();
    }
  };

  /* what was played at a looper comes round every four beats, a little fainter */
  const BAR = 2140;
  let loop = [];
  const keep = (part) => {
    if (!STOPS[stop].loops || subject !== journey || reduced) return;
    loop.push({ ...part, due: performance.now() + BAR, left: 5, gain: 0.8 });
    if (loop.length > 260) loop.shift();
  };
  const replay = (now) => {
    let any = false;
    for (const part of loop) {
      if (part.due > now) continue;
      part.due += BAR;
      part.left -= 1;
      if (part.power) {
        burst(part.x, part.y, part.power * part.gain);
        emit('sarin:hit', { power: 0.4 * part.gain });
      } else {
        smear(part.x, part.y, part.dx * part.gain, part.dy * part.gain, 84 * scale);
        if (!from) { hand.x = part.x; hand.y = part.y; hand.level = Math.max(hand.level, part.level * part.gain); }
        any = true;
      }
      part.gain *= 0.8;
    }
    loop = loop.filter((part) => part.left > 0);
    return any;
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

  const burst = (x, y, power, linger = 1) => {
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const dx = (gx + 0.5) * block - x;
        const dy = (gy + 0.5) * block - y;
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(W, H) * 0.55;
        if (d > reach || Math.random() < 0.25) continue;
        const k = (1 - d / reach) * power * 15;
        push(gy * gw + gx, (dx / d) * k, (dy / d) * k, (900 + Math.random() * 1100) * linger);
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
    loop = [];
    emit('sarin:lost', true);
    burst(W / 2, H * 0.43, 3);
    melt(500);
    setTimeout(() => {
      lost = false;
      signal = 100;
      note('rebooted');
      emit('sarin:lost', false);
      melt();
      if (open && subject === journey) fly(stop + 1, 1);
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

    const echo = loop.length > 0 && replay(now);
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
    if (STOPS[stop].key === 'eyes' && subject === journey) {
      if (feed.height !== Math.round((640 * H) / W)) feed.height = Math.round((640 * H) / W);
      feedPen.drawImage(canvas, 0, 0, feed.width, feed.height);
    }

    emit('sarin:energy', Math.min(1, energy / 3));
    emit('sarin:play', { x: hand.x / W, y: hand.y / H, level: (from && !charge) || echo || loop.length ? hand.level : 0, charge, tone: subject.kind });
    hand.level *= 0.86;
    const spinning = subject.live && !(reduced && subject === journey);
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
  const touch = matchMedia('(pointer: coarse)').matches;
  const HINT = {
    home: STOPS.length > 1 ? `Break it. ${touch ? 'Flick up' : 'Scroll'} to see what I’ve built.` : 'Break it. Drag, click, hold.',
    photo: 'Wreck it. Nothing is uploaded.',
    camera: 'Move. Nothing is uploaded.'
  };

  const rail = $('.boot__rail');
  const homeDoors = splash.querySelectorAll('[data-home]');
  const act = $('[data-splash-door="act"]');
  const onward = $('[data-splash-door="next"]');
  const sayStop = () => (stop ? `${STOPS[stop].line}${STOPS[stop].loops ? ' Drag, and it loops.' : ''}` : HINT.home);

  /* the strip, the doors and the line follow the stop */
  const label = () => {
    const here = subject === journey;
    const at = STOPS[stop];
    splash.dataset.subject = subject.kind;
    splash.querySelectorAll('[data-subject-key]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.subjectKey === subject.kind)));
    [...rail.children].forEach((b, i) => {
      if (here && i === stop) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    const tab = rail.children[stop];
    if (tab) rail.scrollTo({ left: tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
    const away = here && stop > 0;
    $('.boot__name').textContent = away ? at.name : '';
    homeDoors.forEach((d) => { d.hidden = away; });
    onward.hidden = !away;
    act.hidden = !away || !at.act;
    if (!away) return;
    const following = STOPS[(stop + 1) % STOPS.length];
    onward.querySelector('b').textContent = following.label || following.name;
    if (!at.act) return;
    const [kind, id, verb = 'read how it was made'] = at.act;
    act.querySelector('b').textContent = at.name;
    act.querySelector('span').textContent = verb;
    if (kind === 'play') act.dataset.play = id; else delete act.dataset.play;
    act.dataset.read = kind === 'read' ? id : '';
  };

  const stopCamera = () => {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  };

  const choose = (to, hint) => {
    if (to.kind !== 'camera') stopCamera();
    loop = [];
    subject = to;
    label();
    say(hint);
    to.arrive?.();
    melt();
  };

  let asked = 'journey';
  let trip = 0;
  const fly = async (index, way) => {
    index = (index + STOPS.length) % STOPS.length;
    asked = 'journey';
    if (lost || STOPS.length < 2) return;
    if (flying()) { next = index === stop ? null : [index, way]; return; }
    const back = subject !== journey;
    if (index === stop && !back) return;
    const mine = ++trip;
    /* neighbours are loaded already; anything else gets a moment to arrive */
    await Promise.race([worlds.load(index), new Promise((done) => { setTimeout(done, index ? 700 : 0); })]);
    if (mine !== trip || asked !== 'journey' || flying() || lost || !open) return;
    const start = stop;
    stop = index;
    modelOf(index);
    if (STOPS[index].panel) panelOf(STOPS[index].panel);
    if (reduced || back) {
      flight.from = flight.to = index;
      since = 0;
      worlds.load(index).then(() => { redraw = true; wake(); });
      choose(journey, sayStop());
      return;
    }
    Object.assign(flight, { from: start, to: index, clock: 0, eased: 0, way: way || (index > start ? 1 : -1) });
    loop = [];
    label();
    say(sayStop());
    wake();
  };
  const toJourney = () => {
    asked = 'journey';
    if (subject !== journey) choose(journey, sayStop());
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
    b.addEventListener('click', () => { if (subject.kind === 'camera') toJourney(); else { asked = 'camera'; useCamera(); } });
  });

  STOPS.forEach(({ name, label: short }, i) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.textContent = short || name;
    tab.addEventListener('click', () => fly(i));
    rail.append(tab);
  });
  if (STOPS.length < 2) rail.remove();
  onward.addEventListener('click', () => fly(stop + 1, 1));
  act.addEventListener('click', () => {
    if (!act.dataset.read) return; /* play.js opens the apps */
    const place = document.getElementById(act.dataset.read);
    window.sarinLeaveSplash?.();
    place.scrollIntoView({ behavior: 'instant' });
    place.focus({ preventScroll: true });
  });

  /* one gesture is one stop, however long a trackpad keeps coasting */
  const wheel = { at: 0, last: 0, sum: 0, spent: false };
  splash.addEventListener('wheel', (e) => {
    if (e.ctrlKey || STOPS.length < 2) return;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (sideways && e.target.closest('.boot__rail')) return;
    e.preventDefault();
    const d = (sideways ? e.deltaX : e.deltaY) * (e.deltaMode ? 32 : 1);
    const now = e.timeStamp; /* when it happened, not when a busy page got to it */
    const notch = Math.abs(d) >= 100 && Math.abs(d) === Math.abs(wheel.last);
    const fresh = now - wheel.at > 160 || notch || Math.abs(d) > Math.abs(wheel.last) * 1.7 + 6;
    wheel.at = now;
    wheel.last = d;
    if (fresh) { wheel.spent = false; if (Math.sign(d) !== Math.sign(wheel.sum)) wheel.sum = 0; }
    if (wheel.spent) return;
    wheel.sum += d;
    if (Math.abs(wheel.sum) < 45) return;
    const way = Math.sign(wheel.sum);
    wheel.sum = 0;
    wheel.spent = true;
    fly((subject === journey ? stop : stop - way) + way, way);
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (!open || paused || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea') || document.querySelector('dialog[open]')) return;
    const way = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    fly(stop + way, way);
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
    Object.assign(spot, at(e), { near: 1 });
    if (reduced || e.pointerType !== 'mouse') return;
    lean.tx = (e.clientX / innerWidth) * 2 - 1;
    lean.ty = (e.clientY / innerHeight) * 2 - 1;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || lost || from) return;
    canvas.setPointerCapture(e.pointerId);
    const p = at(e);
    from = { ...p, x0: p.x, y0: p.y, id: e.pointerId, touch: e.pointerType === 'touch', began: e.timeStamp, still: true, since: performance.now() };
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
      if (length > 1) keep({ x: to.x, y: to.y, dx, dy, level: hand.level });
      drain((length / scale) * 0.012);
    }
    if (length < 0.5 || !W) return;
    const soft = subject === journey && STOPS[stop].soft; /* things to play, not to wreck */
    const force = hover ? 0.35 : soft ? 0.4 : 1;
    const radius = (hover || soft ? 44 : 92) * scale;
    const steps = Math.ceil(length / (radius * 0.6));
    for (let s = 1; s <= steps; s++) {
      smear(a.x + (dx * s) / steps, a.y + (dy * s) / steps, (dx / steps) * force * 1.6, (dy / steps) * force * 1.6, radius);
    }
    if (!hover && from) subject?.model?.turn(dx / scale, dy / scale);
    wake();
  });
  const blow = (x, y, power) => {
    burst(x, y, power);
    keep({ x, y, power });
    if (!reduced) subject?.model?.shatter(power);
    hits += 1;
    note(power > 1.5 ? `blast ${Math.round(power * 25)}%` : `hit ${hits}`);
    emit('sarin:hit', { power: Math.min(1.3, (subject?.model ? 0.8 : 0.5) * (0.8 + power * 0.25)) });
    drain(power * 11);
    wake();
  };
  const release = (e) => {
    if (!from || e.pointerId !== from.id) return;
    const { x, y, x0, y0, still, began } = from;
    const finger = from.touch;
    const held = charge;
    from = null;
    charge = 0;
    if (!still) note(`torn ${Math.round(torn).toLocaleString('en-US')}px`);
    if (e.type !== 'pointerup') return;
    if (still) { blow(x, y, 1 + held * 3); return; }
    /* a quick flick flies; a slow drag only tears */
    const along = Math.abs(y - y0) > Math.abs(x - x0) ? y - y0 : x - x0;
    if (finger && e.timeStamp - began < 330 && Math.abs(along) > 56 * scale) fly(stop - Math.sign(along), -Math.sign(along));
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
      if (stream) toJourney();
      worlds?.rest();
      loop = [];
      from = null;
      charge = 0;
      quiet();
      return;
    }
    if (sizeStage()) clean = true;
    if (e.detail.subject) (e.detail.subject === 'photo' ? file : rail.children[stop])?.focus();
    refresh();
    subject.arrive?.();
  });
  window.addEventListener('sarin:pause', (e) => {
    paused = e.detail;
    if (paused && stream) toJourney();
    if (paused) { film?.stop(); worlds?.rest(); peek = null; quiet(); } else { redraw = true; wake(); }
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
  say(HINT.home);
  refresh();
  sigil.decode().then(() => { if (W) paintLayers(); refresh(); }).catch(() => {});
  if (window.sarinObjects) {
    modelOf(0);
    choose(journey, HINT.home);
    worlds?.load(0);
  } else {
    if (worlds) fly(1, 1);
    else if (!reduced) setTimeout(sweep, 900);
  }
})();
