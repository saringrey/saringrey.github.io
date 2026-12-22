/* showcase — the splash as a playable surface.

   Whatever is on the stage (the sigil, a 3D object, the visitor's photo or
   camera) runs through a small WebGL2 datamosh: the picture is a feedback
   buffer, split into macroblocks, and each block copies the previous frame
   along its own motion vector instead of taking a fresh one.

   - Vectors come from the pointer, and for the camera also from real movement
     (one step of optical flow on a tiny greyscale copy).
   - A block that has been hurt holds its damage for a moment, then refreshes
     at random, like a decoder waiting for the next keyframe.
   - Photos and camera frames never leave the page: nothing here uploads.

   Contract:
   - main.js owns opening and closing the splash and sends `sarin:splash`.
   - play.js sends `sarin:pause` while an app is running on top.
   - The loop stops when the splash is closed, paused, hidden or at rest.
   - Reduced motion: nothing moves unless the visitor drags it.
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
    const s = Math.min(window.devicePixelRatio || 1, 1.5, 1920 / Math.max(cw, ch));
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

  /* the name is part of the picture, so it breaks with everything else */
  const name = () => {
    const tall = H > W;
    pen.fillStyle = '#ece7dd';
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    const lines = tall ? ['sarin', 'grey'] : ['sarin grey'];
    pen.font = `400 100px ${serif}`;
    const widest = Math.max(...lines.map((l) => pen.measureText(l).width));
    const size = Math.min((W * 0.93 / widest) * 100, H * (tall ? 0.29 : 0.62));
    pen.font = `400 ${size}px ${serif}`;
    if ('letterSpacing' in pen) pen.letterSpacing = `${-size * 0.035}px`;
    const lead = size * 0.8;
    const top = H * (tall ? 0.33 : 0.43) - ((lines.length - 1) * lead) / 2 + size * 0.24;
    lines.forEach((l, i) => pen.fillText(l, W / 2 - size * 0.0175, top + i * lead));
    if ('letterSpacing' in pen) pen.letterSpacing = '0px';
  };

  const whole = () => ({ x: 0, y: 0, w: W, h: H });

  const sigilSubject = () => ({
    kind: 'sigil',
    live: false,
    draw() {
      ground();
      name();
      if (!sigil.naturalWidth) return;
      const h = Math.min(H * 0.86, (W * 0.92 * 1200) / 896);
      const w = (h * 896) / 1200;
      pen.globalCompositeOperation = 'screen';
      pen.drawImage(sigil, (W - w) / 2, H * 0.42 - h / 2, w, h);
      pen.globalCompositeOperation = 'source-over';
    }
  });

  const objectSubject = (key) => {
    const model = window.sarinObjects.stage(key);
    return {
      kind: key,
      live: true,
      model,
      draw(dt) {
        /* drawn at stage size, so shards are not cut off at a box edge */
        model.render(W, H, reduced ? 0 : dt);
        ground();
        name();
        pen.drawImage(model.canvas, 0, -H * 0.07);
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

  /* ---------------- frame ---------------- */
  let open = !splash.classList.contains('is-out');
  let paused = false;
  let raf = 0;
  let last = 0;
  let front = 0;
  let clean = true;  /* the next step takes every block fresh */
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

    if (subject.live || clean) {
      subject.draw(dt / 1000);
      upload(srcTex, 1, plate);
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

    emit('sarin:energy', Math.min(1, energy / 3));
    const spinning = subject.live && !(reduced && subject.model && !subject.model.busy());
    if (alive || spinning) raf = requestAnimationFrame(tick);
    else { last = 0; emit('sarin:energy', 0); }
  };

  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const refresh = () => { clean = true; vx?.fill(0); vy?.fill(0); lumaBefore = null; wake(); };

  /* ---------------- choosing a subject ---------------- */
  const HINT = {
    sigil: 'Drag across the name to break it.',
    object: 'Drag to turn it and tear it. Click to shatter it.',
    photo: 'Drag to wreck it. Your photo stays in this browser.',
    camera: 'Move, and the picture drags behind you. Nothing is recorded or uploaded.'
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
    refresh();
  };

  const useKey = async (key) => {
    if (key === 'sigil') choose(sigilSubject(), HINT.sigil);
    else if (key === 'camera') await useCamera();
    else if (window.sarinObjects) {
      const next = objectSubject(key);
      say('Loading the model.');
      try { await next.model.ready; } catch { say('That model did not load. Pick another one.'); return; }
      choose(next, HINT.object);
    }
  };

  const useCamera = async () => {
    if (stream) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      say('This browser has no camera access here. Drop in a photo instead.');
      return;
    }
    say('Waiting for you to allow the camera.');
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      if (!open || paused) { got.getTracks().forEach((t) => t.stop()); return; }
      stream = got;
      video.srcObject = got;
      await video.play();
      choose(cameraSubject(), HINT.camera);
    } catch (error) {
      stopCamera();
      say(error?.name === 'NotAllowedError'
        ? 'The camera is blocked. Allow it in the address bar, or use a photo.'
        : 'No camera found. Use a photo instead.');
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
      choose(photoSubject(), HINT.photo);
      if (!reduced) sweep();
    } catch {
      say('This browser can’t open that file. Try a JPG or PNG.');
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
  let from = null;
  let travelled = 0;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * scale, y: (e.clientY - r.top) * scale };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    from = at(e);
    travelled = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    const to = at(e);
    /* a hovering mouse only scratches; a drag tears */
    const hover = !from;
    if (hover && (e.pointerType !== 'mouse' || reduced)) return;
    const a = from || { x: to.x - e.movementX * scale, y: to.y - e.movementY * scale };
    const dx = to.x - a.x;
    const dy = to.y - a.y;
    const length = Math.hypot(dx, dy);
    if (!hover) { from = to; travelled += length; }
    if (length < 0.5 || !W) return;
    const force = hover ? 0.35 : 1;
    const radius = (hover ? 44 : 92) * scale;
    const steps = Math.ceil(length / (radius * 0.6));
    for (let s = 1; s <= steps; s++) {
      smear(a.x + (dx * s) / steps, a.y + (dy * s) / steps, (dx / steps) * force * 1.6, (dy / steps) * force * 1.6, radius);
    }
    if (!hover) subject?.model?.turn(dx / scale, dy / scale);
    wake();
  });
  const release = (e) => {
    if (from && travelled < 6 * scale && e.type === 'pointerup') {
      burst(from.x, from.y, 1);
      if (!reduced) subject?.model?.shatter();
      emit('sarin:hit', { power: subject?.model ? 0.9 : 0.5 });
      wake();
    }
    from = null;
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

  $('[data-splash-act="save"]').addEventListener('click', () => {
    if (!W) return;
    present(); /* draw and read in one task: the buffer is not preserved */
    const f = subject.frame || whole();
    const out = document.createElement('canvas');
    out.width = f.w;
    out.height = f.h;
    const c = out.getContext('2d');
    c.drawImage(canvas, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
    const size = Math.max(14, Math.round(Math.min(f.w, f.h) * 0.032));
    c.font = `${size}px ui-monospace, Menlo, Consolas, monospace`;
    c.textAlign = 'right';
    c.fillStyle = '#ece7dd';
    c.shadowColor = 'rgba(0,0,0,.8)';
    c.shadowBlur = size * 0.6;
    c.fillText('s4rin.xyz', f.w - size, f.h - size);
    out.toBlob(async (blob) => {
      if (!blob) { say('The image could not be saved.'); return; }
      const image = new File([blob], 'broken-by-me-s4rin.png', { type: 'image/png' });
      /* phones get the share sheet, which includes saving to photos */
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [image] })) {
        try { await navigator.share({ files: [image] }); return; } catch (error) { if (error?.name === 'AbortError') return; }
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = image.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
      say('Image saved.');
    }, 'image/png');
  });

  /* ---------------- life cycle ---------------- */
  window.addEventListener('sarin:splash', (e) => {
    open = e.detail.open;
    if (!open) {
      if (stream) choose(sigilSubject(), HINT.sigil);
      emit('sarin:energy', 0);
      return;
    }
    if (sizeStage()) clean = true;
    if (e.detail.subject) splash.querySelector(`[data-subject-key="${e.detail.subject}"], #splash-photo`)?.focus();
    refresh();
  });
  window.addEventListener('sarin:pause', (e) => {
    paused = e.detail;
    if (paused && stream) choose(sigilSubject(), HINT.sigil);
    if (paused) emit('sarin:energy', 0);
    else wake();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  new ResizeObserver(() => { if (open && sizeStage()) refresh(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    open = false;
    splash.classList.remove('has-stage');
  });

  sizeStage();
  choose(sigilSubject(), HINT.sigil);
  sigil.decode().then(() => {
    if (subject.kind !== 'sigil') return;
    refresh();
    if (!reduced) setTimeout(() => { if (subject.kind === 'sigil') sweep(); }, 900);
  }).catch(() => {});
  if (!window.sarinObjects) splash.querySelectorAll('[data-object]').forEach((b) => b.remove());
})();
