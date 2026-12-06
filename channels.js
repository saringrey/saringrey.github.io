/* channels — the receiver. The sigil room (ch.00) is owned by carrier.js; each artifact
   broadcasts its own channel, opened from the fixed tuner, the hero, its case
   study, or the number keys. A channel is a full-viewport room: a shader environment drawn
   by gl-surfaces.js plus an instrument panel that operates the artifact's real
   mechanism. Closing retunes back to the carrier.

   ch.01 swarm — SarinSwarm's orchestrator console over an orbital agent field.
                 Decompose / kill stalled / replay drive both the task list and
                 the shader (agents, flashes, spend).
   ch.02 boot  — greyOS's boot path as a CRT. Cut services out of the boot
                 sequence and watch the shell clock fall toward ~0.3s.
   ch.03 optic — greyVISION's frame graph on fig.03. Reorder and toggle the
                 mosh / sort / blob passes; the chain re-renders in the new order.
   ch.04 spot  — SarinSpot as a visual instrument. Three generated presets,
                 response control, manual pulses and an opt-in muted demo signal.

   Contract:
   - Everything is built here; without this file the page is exactly as before.
     Nothing in index.html depends on channels existing.
   - All canvases come from the shared SarinGL context; the tuner monitors run at
     ~15fps, a room only draws while its dialog is open.
   - Motion: rooms still open and read under reduced motion (wipe is instant,
     idle simulation pauses, actions redraw one frame). The engine owns the
     still/loop decision; this module never runs its own rAF.
   - Rooms are native <dialog> elements: focus trap, Escape and background
     inertness come from the platform. Focus returns to the key that opened.
   - Keyboard: 1/2/3/4 tune in (or switch), 0 opens the carrier. Ignored for
     editable targets and modifier combos.
   - Uniform conventions per material are documented next to each definition.
     u_a.w is the wipe (0 closed → 1 open) on every room material.

   Owns: .tuner*, .room*, .channel-*, .swarm-*, .bootc-*, .optic-*, .spot-*
   classes and no transforms
   on elements owned by other modules. */
(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const G = window.SarinGL;
  if (!G || !G.ok) return;
  if (document.getElementById('tuner')) return;

  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => system.matches || root.dataset.motion === 'reduced';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad2 = (n) => String(Math.max(0, Math.round(n))).padStart(2, '0');

  const dispatch = (id, open) => {
    window.dispatchEvent(new CustomEvent('portfolio:channel', { detail: { id, open } }));
  };

  /* ================================================================
     1. Materials
     ================================================================ */

  /* Monitor 00 — carrier static. u_a unused; pure ambience. */
  G.define('ch-carrier', {
    frag: `
    void main() {
      vec2 uv = v_uv;
      float t = floor(u_time * 9.0);
      float n = hash(uv * u_res.xy * 0.35 + t);
      float roll = fract(u_time * 0.07);
      float band = exp(-abs(uv.y - roll) * 34.0);
      float rows = step(0.965, hash1(floor(uv.y * 46.0) + floor(u_time * 3.0) * 13.1));
      vec3 col = vec3(0.028) + vec3(n * 0.10);
      col += palette(vec3(0.66, 0.61, 1.0)) * band * 0.30;
      col *= 1.0 - rows * 0.55;
      gl_FragColor = vec4(col, 1.0);
    }`
  });

  /* Swarm field — orbital agents with comet trails around a live core.
     u_a: x agent count 0..1 (× NA), y kill flash (decays), z core pulse, w wipe
     u_b: x hub pull to pointer, y spread (stall pressure), z time speed, w activity
     u_c: x done ratio, y stalled ratio, z spend glow, w replay flash */
  G.define('ch-swarm', {
    frag: `
    const int NA = 12;
    const int TR = 5;
    void main() {
      vec2 uv = v_uv;
      vec2 asp = aspect();
      vec2 center = mix(vec2(asp.x * 0.5, 0.52), u_p.xy, clamp(u_b.x, 0.0, 1.0) * 0.5);
      float act = u_b.w;
      vec3 col = vec3(0.010, 0.009, 0.016);
      col += vec3(0.016, 0.012, 0.030) * fbm(uv * vec2(2.6, 4.2) + u_time * 0.03);

      /* lane rings */
      vec2 rel = (uv - center) / vec2(1.0, 0.62);
      rel.x /= asp.x * 0.62;
      float em = length(rel * vec2(0.82, 1.28));
      for (int r = 0; r < 3; r++) {
        float lane = 0.10 + 0.16 * float(r);
        col += palette(vec3(0.66, 0.61, 1.0)) * smoothstep(0.0075, 0.0, abs(em - lane)) * (0.10 + 0.05 * act);
      }

      /* agents + trails */
      float count = u_a.x * float(NA);
      for (int i = 0; i < NA; i++) {
        float fi = float(i);
        float on = step(fi, count - 0.5);
        if (on < 0.5) continue;
        float lane = 0.13 + 0.42 * pow(hash1(fi * 7.13), 1.6);
        float spd = (0.30 + 0.5 * hash1(fi * 3.71)) * (0.5 + u_b.z * 1.3);
        float dir = hash1(fi * 11.37) > 0.5 ? 1.0 : -1.0;
        float ang = hash1(fi * 5.31) * TAU + u_time * spd * dir;
        float cA = cos(ang), sA = sin(ang);
        vec2 p = center + vec2(cA * lane * asp.x * 0.86, sA * lane * 0.9);
        float depth = 0.45 + 0.55 * (0.5 + 0.5 * sA);
        /* trail */
        for (int k = 1; k <= TR; k++) {
          float fk = float(k);
          float a2 = ang - dir * fk * 0.07;
          vec2 tp = center + vec2(cos(a2) * lane * asp.x * 0.86, sin(a2) * lane * 0.9);
          float td = length(uv - tp);
          col += palette(vec3(0.43, 0.91, 1.0)) * exp(-td * 260.0) * (1.0 - fk / float(TR + 1)) * 0.16 * depth * on;
        }
        /* head */
        float hd = length(uv - p);
        float dead = step(hash1(fi * 9.7), u_a.y);
        vec3 headCol = palette(vec3(0.66, 0.61, 1.0));
        headCol = mix(headCol, palette(vec3(1.0, 0.18, 0.39)), dead * 0.9);
        col += headCol * exp(-hd * 420.0) * (0.9 + 0.8 * dead) * depth;
        col += headCol * exp(-hd * 48.0) * 0.10 * depth;
      }

      /* core */
      float coreR = 0.05 + 0.014 * sin(u_time * 2.1) + u_c.z * 0.03;
      float cd = length((uv - center) / vec2(1.0, 0.62));
      col += palette(vec3(0.66, 0.61, 1.0)) * exp(-cd * cd / (coreR * coreR)) * (0.5 + 0.5 * act);
      col += palette(vec3(0.43, 0.91, 1.0)) * exp(-abs(em - coreR * 1.7) * 40.0) * (0.10 + 0.30 * u_c.w);

      col = applyWipe(col, u_a.w, uv, u_res, u_time, vec3(0.43, 0.91, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }`
  });

  /* Boot CRT — phosphor raster behind the boot log.
     u_a: x boot progress, y tear flash (decays), z beam speed boost, w wipe
     u_b: x cuts ratio, y clock glow, z scan speed, w jitter
     u_c: x booting pulse, y restore flash, z spare, w spare */
  G.define('ch-boot', {
    frag: `
    void main() {
      vec2 uv = v_uv;
      vec2 cc = uv - 0.5;
      uv += cc * dot(cc, cc) * 0.05;
      float row = floor(uv.y * 42.0);
      uv.x += (hash1(row + floor(u_time * 13.0)) - 0.5) * 0.06 * u_a.y;

      float g = fbm(uv * vec2(3.0, 6.0) + u_time * 0.05) * 0.05;
      vec3 col = vec3(0.004, 0.013, 0.017) + vec3(0.0, g * 0.5, g * 0.62);

      float beam = fract(u_time * 0.10 * (0.5 + u_a.z * 1.6));
      col += palette(vec3(0.43, 0.91, 1.0)) * exp(-abs(uv.y - beam) * 80.0) * 0.10;

      float bp = u_a.x;
      col += palette(vec3(0.66, 0.61, 1.0)) * exp(-abs(uv.y - bp) * 52.0) * (0.16 + 0.34 * u_c.x);
      col *= 1.0 + 0.22 * step(uv.y, bp);

      col += palette(vec3(1.0, 0.18, 0.39)) * u_a.y * 0.20;
      col += palette(vec3(0.66, 0.61, 1.0)) * u_c.y * exp(-abs(uv.y - 0.5) * 4.0) * 0.10;

      col *= 0.86 + 0.14 * sin(v_uv.y * u_res.y * 2.1);
      col += (hash(v_uv * u_res.xy + fract(u_time) * 17.7) - 0.5) * 0.045;
      vec2 vg = v_uv - 0.5;
      col *= smoothstep(0.95, 0.32, length(vg * vec2(1.18, 1.28)));

      col = applyWipe(col, u_a.w, v_uv, u_res, u_time, vec3(0.43, 0.91, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }`
  });

  /* Optic monitor — edge-glow thumbnail of fig.03. */
  G.define('ch-optic-mini', {
    frag: `
    void main() {
      vec3 s = texture2D(u_tex0, v_uv).rgb;
      vec2 px = 2.0 / u_res.xy;
      vec3 gx = texture2D(u_tex0, v_uv + vec2(px.x, 0.0)).rgb - texture2D(u_tex0, v_uv - vec2(px.x, 0.0)).rgb;
      vec3 gy = texture2D(u_tex0, v_uv + vec2(0.0, px.y)).rgb - texture2D(u_tex0, v_uv - vec2(0.0, px.y)).rgb;
      float e = length(vec2(luma(gx), luma(gy)));
      vec3 col = s * 0.30 + palette(vec3(0.66, 0.61, 1.0)) * smoothstep(0.10, 0.55, e) * 0.85;
      col += palette(vec3(0.43, 0.91, 1.0)) * exp(-abs(v_uv.y - fract(u_time * 0.12)) * 46.0) * 0.22;
      col *= 0.9 + 0.1 * sin(v_uv.y * u_res.y * 2.0);
      gl_FragColor = vec4(col, 1.0);
    }`
  });

  /* Optic room passes — the frame graph. Each pass reads u_tex0 (the previous
     result) and writes the next target.
     opt-mosh  u_b: x strength 0..1, y block scale 0..1
     opt-sort  u_b: z amount 0..1
     opt-blob  u_b: w box visibility 0..1
     opt-view  u_a: w wipe; u_c: x corruption tint */
  G.define('opt-src', { frag: `void main(){ gl_FragColor = texture2D(u_tex0, v_uv); }` });

  G.define('opt-mosh', {
    frag: `
    void main() {
      vec2 uv = v_uv;
      float cells = mix(16.0, 42.0, u_b.y);
      vec2 cid = floor(uv * vec2(cells, cells * 0.72));
      float t = floor(u_time * 1.7);
      float gate = step(0.74, hash(cid * 2.31 + t));
      vec2 shift = vec2(hash(cid + t * 7.31) - 0.5, hash(cid * 1.71 + t * 3.13) - 0.5) * 0.16 * u_b.x * gate;
      gl_FragColor = texture2D(u_tex0, clamp(uv + shift, 0.0, 1.0));
    }`
  });

  G.define('opt-sort', {
    frag: `
    void main() {
      vec2 uv = v_uv;
      float cols = 96.0;
      float ci = floor(uv.x * cols);
      vec3 acc = vec3(0.0);
      float wsum = 0.0;
      for (int k = 0; k < 6; k++) {
        float fk = float(k) / 5.0;
        vec2 o = vec2(0.0, fk * 0.10 * clamp(u_b.z, 0.0, 1.0));
        vec3 s = texture2D(u_tex0, vec2((ci + 0.5) / cols, clamp(uv.y + o.y, 0.0, 1.0))).rgb;
        float w = luma(s) * luma(s);
        acc += s * w;
        wsum += w;
      }
      vec3 src = texture2D(u_tex0, uv).rgb;
      vec3 sorted = wsum > 0.0005 ? acc / wsum : src;
      gl_FragColor = vec4(mix(src, sorted, clamp(u_b.z, 0.0, 1.0)), 1.0);
    }`
  });

  G.define('opt-blob', {
    frag: `
    void main() {
      vec3 s = texture2D(u_tex0, v_uv).rgb;
      vec2 px = 1.5 / u_res.xy;
      vec3 gx = texture2D(u_tex0, v_uv + vec2(px.x, 0.0)).rgb - texture2D(u_tex0, v_uv - vec2(px.x, 0.0)).rgb;
      vec3 gy = texture2D(u_tex0, v_uv + vec2(0.0, px.y)).rgb - texture2D(u_tex0, v_uv - vec2(0.0, px.y)).rgb;
      float e = length(vec2(luma(gx), luma(gy)));
      vec3 col = s * 0.84 + palette(vec3(0.43, 0.91, 1.0)) * smoothstep(0.12, 0.5, e) * 0.5;
      float boxes = 0.0;
      for (int i = 0; i < 5; i++) {
        float fi = float(i);
        vec2 anchor = vec2(0.12 + 0.74 * hash1(fi * 13.7 + floor(u_time * 0.5) * 0.13), 0.16 + 0.68 * hash1(fi * 17.31 + 2.7));
        vec2 half_ = vec2(0.055 + 0.075 * hash1(fi * 5.13), 0.085 + 0.11 * hash1(fi * 9.91));
        vec2 d = abs(v_uv - anchor) - half_;
        boxes += smoothstep(0.0032, 0.0008, abs(max(d.x, d.y))) * (0.45 + 0.55 * (0.5 + 0.5 * sin(u_time * 1.4 + fi * 2.4)));
      }
      col = mix(col, palette(vec3(0.66, 0.61, 1.0)), clamp(boxes, 0.0, 1.0) * 0.9 * clamp(u_b.w, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }`
  });

  G.define('opt-view', {
    frag: `
    void main() {
      vec3 s = texture2D(u_tex0, v_uv).rgb;
      s = palette(s);
      s *= 0.90 + 0.10 * sin(v_uv.y * u_res.y * 1.7);
      s += (hash(v_uv * u_res.xy + fract(u_time) * 31.7) - 0.5) * 0.055;
      vec2 vg = v_uv - 0.5;
      s *= smoothstep(0.92, 0.3, length(vg * vec2(1.12, 1.26)));
      s = mix(s, palette(vec3(1.0, 0.18, 0.39)), clamp(u_c.x, 0.0, 1.0) * 0.25);
      s = applyWipe(s, u_a.w, v_uv, u_res, u_time, vec3(0.43, 0.91, 1.0));
      gl_FragColor = vec4(s, 1.0);
    }`
  });

  /* Spot visual instrument — generated from the live measurement object or a
     synthetic pulse. u_a: x preset 0..2, y response, z strike, w wipe.
     u_b: x trail, y live-source flag, z pointer energy, w spare.
     u_c: bass / mid / treble / level, all normalised. */
  G.define('ch-spot', {
    frag: `
    void main() {
      vec2 uv = v_uv;
      vec2 asp = aspect();
      vec2 pointer = mix(vec2(0.5), u_p.xy, 0.24);
      vec2 q = (uv - pointer) * vec2(asp.x, 1.0);
      float r = length(q);
      float angle = atan(q.y, q.x);
      float response = 0.35 + u_a.y * 0.9;
      float strike = u_a.z;
      float bass = u_c.x;
      float mid = u_c.y;
      float treble = u_c.z;
      float t = u_time * (0.45 + response * 0.35);
      vec3 violet = palette(vec3(0.66, 0.61, 1.0));
      vec3 cyan = palette(vec3(0.43, 0.91, 1.0));
      vec3 blood = palette(vec3(1.0, 0.18, 0.39));
      vec3 col = vec3(0.006, 0.005, 0.012);
      col += violet * fbm(uv * vec2(3.0, 5.0) + t * 0.025) * 0.035;

      /* A shared vanishing-point grid makes all three presets feel like rooms. */
      vec2 floorUv = vec2(q.x / max(0.08, uv.y), 1.0 / max(0.08, uv.y));
      float gridX = smoothstep(0.065, 0.0, abs(fract(floorUv.x * 0.45) - 0.5));
      float gridY = smoothstep(0.055, 0.0, abs(fract(floorUv.y * 0.22 - t * 0.18) - 0.5));
      col += violet * (gridX + gridY) * smoothstep(0.12, 0.85, uv.y) * 0.055;

      if (u_a.x < 0.5) {
        /* afterhours — concentric pressure waves and a torn oscilloscope. */
        for (int i = 0; i < 6; i++) {
          float fi = float(i);
          float radius = 0.075 + fi * 0.066 + bass * 0.035;
          radius += sin(angle * (3.0 + mod(fi, 3.0)) + t * 1.4 + fi) * (0.006 + mid * 0.014);
          float ring = exp(-abs(r - radius) * (86.0 - response * 20.0));
          col += mix(violet, cyan, fi / 6.0) * ring * (0.18 + response * 0.30);
        }
        float wave = pointer.y + sin(uv.x * 18.0 + t * 2.0) * (0.025 + bass * 0.09);
        wave += sin(uv.x * 61.0 - t * 3.2) * treble * 0.018;
        col += cyan * exp(-abs(uv.y - wave) * 170.0) * 0.85;
      } else if (u_a.x < 1.5) {
        /* cathedral — six vaulted light arches over a sequenced colonnade. */
        for (int i = 0; i < 5; i++) {
          float fi = float(i);
          float arch = 0.10 + fi * 0.07 + abs(sin(angle * 3.0)) * (0.10 + fi * 0.014);
          arch += sin(t + fi * 0.8) * 0.008 * response;
          col += mix(violet, blood, fi / 7.0) * exp(-abs(r - arch) * 74.0) * (0.18 + bass * 0.5);
        }
        float columns = pow(abs(sin((q.x + 0.015 * sin(t)) * 20.0)), 34.0);
        col += cyan * columns * smoothstep(0.1, 0.72, uv.y) * (0.06 + mid * 0.18);
      } else {
        /* bloom — a field of stars pulled into radial streaks by the beat. */
        vec2 cells = vec2(74.0, 42.0);
        vec2 id = floor(uv * cells);
        vec2 f = fract(uv * cells) - 0.5;
        float rnd = hash(id);
        float star = step(0.91 - treble * 0.08, rnd) * exp(-length(f) * 15.0);
        float rays = pow(abs(sin(angle * 14.0 + t * 0.35)), 42.0) * exp(-r * 2.6);
        col += mix(cyan, blood, rnd) * star * (0.35 + response * 0.8);
        col += violet * rays * (0.12 + bass * 0.55 + strike * 0.35);
        col += blood * exp(-abs(r - 0.13 - strike * 0.22) * 48.0) * strike * 0.65;
      }

      /* The source core brightens on audio peaks and manual strikes. */
      col += mix(violet, cyan, mid) * exp(-r * r / (0.002 + bass * 0.005)) * (0.35 + bass * 0.9 + strike);
      col += cyan * exp(-abs(r - 0.042 - strike * 0.035) * 110.0) * (0.22 + strike * 0.8);
      col += (hash(uv * u_res.xy + floor(u_time * 12.0)) - 0.5) * 0.035;
      col *= 0.90 + 0.10 * sin(v_uv.y * u_res.y * 1.8);
      col *= smoothstep(1.0, 0.22, length((v_uv - 0.5) * vec2(1.05, 1.2)));
      col = applyWipe(col, u_a.w, v_uv, u_res, u_time, vec3(1.0, 0.18, 0.39));
      gl_FragColor = vec4(col, 1.0);
    }`
  });

  /* ================================================================
     2. Tuner
     ================================================================ */

  const CHANNELS = [
    { id: '00', name: 'carrier', monitor: 'ch-carrier' },
    { id: '01', name: 'swarm', monitor: 'ch-swarm' },
    { id: '02', name: 'boot', monitor: 'ch-boot' },
    { id: '03', name: 'optic', monitor: 'ch-optic-mini' },
    { id: '04', name: 'spot', monitor: 'ch-spot' }
  ];

  const tuner = document.createElement('div');
  tuner.className = 'tuner';
  tuner.id = 'tuner';
  tuner.setAttribute('role', 'navigation');
  tuner.setAttribute('aria-label', 'Channels');
  tuner.innerHTML = `
    <span class="tuner__label" aria-hidden="true">ch</span>
    ${CHANNELS.map((ch) => `
      <button class="tuner__key" type="button" data-channel="${ch.id}" aria-pressed="false">
        <span class="tuner__monitor" aria-hidden="true"></span>
        <span class="tuner__num">${ch.id}</span>
        <span class="tuner__name">${ch.name}</span>
      </button>`).join('')}
    <span class="tuner__meter" aria-hidden="true"><i></i></span>`;

  const meterWave = tuner.querySelector('.tuner__meter > i');
  const keys = {};
  const monitors = {};
  let scrollVel = 0;
  let lastScrollY = window.scrollY;
  let lastScrollT = 0;
  let meterFrame = -1;

  /* one shared per-frame bookkeeping pass for all monitors: scroll velocity
     feeds the signal meter. The `time` stamp is identical for every surface
     drawn in the same engine frame, so exactly one monitor does the work. */
  function meterTick(time) {
    if (meterFrame === time) return;
    meterFrame = time;
    const now = performance.now();
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    const dt = Math.max(8, now - lastScrollT);
    lastScrollT = now;
    scrollVel += (clamp(dy / dt, -1.4, 1.4) - scrollVel) * 0.25;
    if (meterWave) meterWave.style.transform = `scaleX(${(0.18 + Math.min(0.82, Math.abs(scrollVel))).toFixed(3)})`;
  }

  for (const ch of CHANNELS) {
    const key = tuner.querySelector(`[data-channel="${ch.id}"]`);
    keys[ch.id] = key;
    monitors[ch.id] = G.mount(key.querySelector('.tuner__monitor'), ch.monitor, {
      rate: 4, dpr: 1.5, maxPx: 2.4e4,
      before: (surface, time) => {
        meterTick(time);
        if (ch.id === '01') swarmUniforms(surface, time, true);
        if (ch.id === '02') bootUniforms(surface, time, true);
        if (ch.id === '03') opticMiniUniforms(surface);
        if (ch.id === '04') spotMiniUniforms(surface, time);
      }
    });
  }

  /* ================================================================
     3. Room shell
     ================================================================ */

  const rooms = {};
  let openId = null;

  function roomShell(id, no, title, kick) {
    const dialog = document.createElement('dialog');
    dialog.className = `room room--${id}`;
    dialog.id = `room-${id}`;
    dialog.setAttribute('aria-labelledby', `room-${id}-title`);
    dialog.innerHTML = `
      <div class="room__stage"><div class="room__gl"></div></div>
      <header class="room__head">
        <p class="room__no">ch.${no}</p>
        <h2 class="room__title" id="room-${id}-title" tabindex="-1">${title}</h2>
        <p class="room__kick">${kick}</p>
        <button class="room__exit signal-button" type="button">return to carrier</button>
      </header>
      <section class="room__panel"></section>
      <p class="room__status visually-hidden" role="status"></p>
      <footer class="room__foot" aria-hidden="true"><span>41.8781n 87.6298w</span><span>signal local</span></footer>`;
    body.append(dialog);
    return dialog;
  }

  /* Sims run once per engine frame even though several surfaces (monitor +
     room) ask for them in the same pass. Returns a time delta, or 0 when the
     frame was already accounted for. */
  const frameKeys = {};
  function frameDt(key, now) {
    const last = frameKeys[key] || 0;
    if (now - last < 4) return 0;
    frameKeys[key] = now;
    return last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  }

  function wipeOf(room, nowMs) {
    if (!room.isOpen) return 0;
    if (room.closing) return Math.max(0, 1 - (nowMs - room.closeT) / (room.fast ? 150 : 300));
    if (isReduced()) return 1;
    return clamp((nowMs - room.openT) / 700, 0, 1);
  }

  function openRoom(id) {
    const room = rooms[id];
    if (!room || room.isOpen || room.closing) return;
    if (openId && openId !== id) closeRoom(openId, true);
    room.isOpen = true;
    room.openT = performance.now();
    room.dialog.showModal();
    openId = id;
    root.classList.add('room-open');
    keys[id]?.setAttribute('aria-pressed', 'true');
    keys[id]?.classList.add('is-here');
    room.title.focus({ preventScroll: true });
    dispatch(id, true);
  }

  function closeRoom(id, fast) {
    const room = rooms[id];
    if (!room || !room.isOpen || room.closing) return;
    if (isReduced()) { finishClose(id); return; }
    room.closing = true;
    room.fast = !!fast;
    room.closeT = performance.now();
    room.closeTimer = setTimeout(() => finishClose(id), fast ? 170 : 330);
  }

  function finishClose(id) {
    const room = rooms[id];
    clearTimeout(room.closeTimer);
    if (room.dialog.open) room.dialog.close();
    room.isOpen = false;
    room.closing = false;
    if (openId === id) openId = null;
    keys[id]?.setAttribute('aria-pressed', 'false');
    keys[id]?.classList.remove('is-here');
    root.classList.toggle('room-open', !!openId);
    dispatch(id, false);
  }

  /* ================================================================
     4. ch.01 — swarm orchestrator
     ================================================================ */

  const TASK_NAMES = [
    'draft: capability cards',
    'spawn: local-7b worker',
    'recon: harness caps',
    'wire: native ipc bus',
    'watch: budget ceiling',
    'cross: three runtimes',
    'audit: replay log'
  ];

  const swarm = {
    tasks: TASK_NAMES.slice(0, 6).map((name, i) => ({ name, state: i < 2 ? 'done' : i < 4 ? 'running' : 'queued', t: 0 })),
    flash: 0,
    replayFlash: 0,
    spend: 0.32,
    status: ''
  };

  let swarmActivity = 0.4;
  let swarmHubPull = 0.15;
  let swarmStatusT = 0;

  function swarmStep(dt, now) {
    if (isReduced()) return;
    let activity = 0;
    for (const task of swarm.tasks) {
      task.t += dt;
      if (task.state === 'queued' && task.t > 1.4 + Math.random() * 2.2) { task.state = 'running'; task.t = 0; syncSwarmRow(task); }
      else if (task.state === 'running') {
        activity++;
        const stall = Math.random() < 0.004 + swarm.tasks.length * 0.0016;
        if (stall) { task.state = 'stalled'; task.t = 0; syncSwarmRow(task); }
        else if (task.t > 4 + Math.random() * 5) { task.state = 'done'; task.t = 0; syncSwarmRow(task); }
      } else if (task.state === 'stalled') activity += 0.2;
    }
    const running = swarm.tasks.filter((t) => t.state === 'running').length;
    swarm.spend = clamp(swarm.spend + (running * 0.0009 - 0.0012) * dt * 3, 0.08, 0.96);
    swarm.flash = Math.max(0, swarm.flash - dt * 1.4);
    swarm.replayFlash = Math.max(0, swarm.replayFlash - dt * 1.1);
    swarmActivity = activity / Math.max(4, swarm.tasks.length);
    swarmStatus(now);
  }

  function syncSwarmRow(task) {
    if (!task.el) return;
    task.el.className = `swarm__task is-${task.state}`;
    task.el.querySelector('.swarm__tstate').textContent = task.state;
  }

  function buildSwarmRows(list) {
    list.innerHTML = '';
    for (const task of swarm.tasks) {
      const li = document.createElement('li');
      li.className = `swarm__task is-${task.state}`;
      li.innerHTML = `<span class="swarm__dot" aria-hidden="true"></span>
        <span class="swarm__tname">${task.name}</span><span class="swarm__tstate">${task.state}</span>`;
      task.el = li;
      list.append(li);
    }
  }

  function swarmStatus(now) {
    if (now - swarmStatusT < 900) return;
    swarmStatusT = now;
    const counts = { queued: 0, running: 0, stalled: 0, done: 0 };
    for (const t of swarm.tasks) counts[t.state]++;
    const line = `swarm: ${counts.running} running, ${counts.stalled} stalled, ${counts.done} done, spend ${swarm.spend.toFixed(2)}`;
    if (line !== swarm.status) {
      swarm.status = line;
      const out = rooms['01'].status;
      if (out) out.textContent = line;
      const meters = rooms['01'].meters;
      if (meters) {
        meters.agents.textContent = pad2(swarm.tasks.length);
        meters.running.textContent = pad2(counts.running);
        meters.stalled.textContent = pad2(counts.stalled);
        meters.spend.textContent = swarm.spend.toFixed(2);
      }
    }
  }

  function swarmUniforms(surface, time, mini) {
    const now = performance.now();
    const dt = frameDt('swarm', now);
    if (dt) swarmStep(dt, now);
    const room = rooms['01'];
    const stalled = swarm.tasks.filter((t) => t.state === 'stalled').length / Math.max(1, swarm.tasks.length);
    const done = swarm.tasks.filter((t) => t.state === 'done').length / Math.max(1, swarm.tasks.length);
    const wipe = mini ? 1 : wipeOf(room, now);
    surface.set({
      a: [clamp(swarm.tasks.length / 10, 0.2, 1), swarm.flash, 0.5 + 0.5 * Math.sin(time * 1.7), wipe],
      b: [swarmHubPull, 0.25 + stalled * 0.75, 0.4 + swarmActivity * 1.2, 0.35 + swarmActivity * 0.65],
      c: [done, stalled, swarm.spend, swarm.replayFlash]
    });
  }

  function buildSwarmRoom() {
    const dialog = roomShell('01', '01 / orbiter', 'SarinSwarm — orchestrator console',
      'Any model. Any agent. Any native program. One coordinated swarm. Decompose, kill what stalls, replay what worked — the field answers.');
    const panel = dialog.querySelector('.room__panel');
    panel.innerHTML = `
      <div class="swarm">
        <ol class="swarm__tasks" aria-label="Task queue"></ol>
        <div class="swarm__side">
          <dl class="swarm__meters">
            <div><dt>agents</dt><dd data-meter="agents">06</dd></div>
            <div><dt>running</dt><dd data-meter="running">02</dd></div>
            <div><dt>stalled</dt><dd data-meter="stalled">00</dd></div>
            <div><dt>spend</dt><dd data-meter="spend">0.32</dd></div>
          </dl>
          <div class="swarm__ctrl" role="group" aria-label="Orchestrator actions">
            <button class="signal-button" type="button" data-act="decompose">decompose</button>
            <button class="signal-button" type="button" data-act="kill">kill stalled</button>
            <button class="signal-button" type="button" data-act="replay">replay</button>
          </div>
        </div>
      </div>`;
    const list = panel.querySelector('.swarm__tasks');
    buildSwarmRows(list);
    rooms['01'] = {
      dialog,
      title: dialog.querySelector('.room__title'),
      status: dialog.querySelector('.room__status'),
      meters: {
        agents: panel.querySelector('[data-meter="agents"]'),
        running: panel.querySelector('[data-meter="running"]'),
        stalled: panel.querySelector('[data-meter="stalled"]'),
        spend: panel.querySelector('[data-meter="spend"]')
      },
      surface: null
    };
    panel.addEventListener('click', (event) => {
      const act = event.target instanceof Element ? event.target.closest('[data-act]') : null;
      if (!act) return;
      const kind = act.dataset.act;
      if (kind === 'decompose') {
        for (let i = 0; i < 2 && swarm.tasks.length < 10; i++) {
          const task = { name: TASK_NAMES[(swarm.tasks.length + i * 3) % TASK_NAMES.length] + ` #${swarm.tasks.length + 1}`, state: 'queued', t: 0 };
          swarm.tasks.push(task);
          const li = document.createElement('li');
          li.className = 'swarm__task is-queued';
          li.innerHTML = `<span class="swarm__dot" aria-hidden="true"></span>
            <span class="swarm__tname">${task.name}</span><span class="swarm__tstate">queued</span>`;
          task.el = li;
          list.append(li);
        }
      } else if (kind === 'kill') {
        const doomed = swarm.tasks.filter((t) => t.state === 'stalled');
        if (!doomed.length) return;
        for (const task of doomed) { task.el?.remove(); }
        swarm.tasks = swarm.tasks.filter((t) => t.state !== 'stalled');
        swarm.flash = 1;
      } else if (kind === 'replay') {
        const done = swarm.tasks.filter((t) => t.state === 'done').slice(0, 4);
        for (const task of done) { task.state = 'queued'; task.t = 0; syncSwarmRow(task); }
        swarm.replayFlash = 1;
      }
      swarmStatus(performance.now() + 1000);
    });
    rooms['01'].surface = G.mount(dialog.querySelector('.room__gl'), 'ch-swarm', {
      rate: 2, dpr: 2, maxPx: 8.0e5,
      before: (surface, time) => {
        const now = performance.now();
        const st = surface.host.getBoundingClientRect();
        void st;
        swarmUniforms(surface, time, false);
      }
    });
    /* pointer pulls the hub */
    dialog.addEventListener('pointermove', (event) => {
      const stage = dialog.querySelector('.room__stage');
      const rect = stage.getBoundingClientRect();
      swarmHubPull = clamp(Math.hypot(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2)) / (rect.width * 0.5), 0, 1);
      rooms['01'].surface?.set({ p: [(event.clientX - rect.left) / rect.width, 1 - (event.clientY - rect.top) / rect.height, 0, 0] });
    }, { passive: true });
    dialog.addEventListener('pointerleave', () => { swarmHubPull = 0.15; }, { passive: true });
  }

  /* ================================================================
     5. ch.02 — boot path
     ================================================================ */

  const SERVICES = [
    { name: 'persistent storage daemon', cost: 0.34 },
    { name: 'network manager', cost: 0.28 },
    { name: 'package index', cost: 0.24 },
    { name: 'discovery services', cost: 0.22 },
    { name: 'desktop search index', cost: 0.21 },
    { name: 'bluetooth stack', cost: 0.18 },
    { name: 'telemetry agent', cost: 0.16 },
    { name: 'log daemon', cost: 0.12 }
  ];

  const BOOT_LOG = [
    'sg:boot stripping the boot path',
    'sg:boot toolchain ships pre-tuned',
    'sg:boot heavyweight services off the critical path',
    'sg:boot fresh shell, warm cache',
    'sg:boot operator time respected'
  ];

  const boot = {
    services: SERVICES.map((s) => ({ ...s, cut: false })),
    booting: false,
    bootT0: 0,
    tear: 0,
    restore: 0,
    lastDur: 0
  };

  const shellTime = () => 0.32 + boot.services.reduce((sum, s) => sum + (s.cut ? 0 : s.cost), 0);

  function bootUniforms(surface, time, mini) {
    const now = performance.now();
    const dt = frameDt('boot', now);
    let progress = 1;
    if (boot.booting) {
      const dur = 800 + 1600 * (shellTime() / 2.07);
      progress = clamp((now - boot.bootT0) / dur, 0, 1);
      if (progress >= 1) { boot.booting = false; boot.lastDur = shellTime(); bootClockReadout(); }
      else if (!mini) bootClockReadout(progress);
    }
    const wipe = mini ? 1 : wipeOf(rooms['02'], now);
    const cuts = boot.services.filter((s) => s.cut).length / boot.services.length;
    if (dt) {
      boot.tear = Math.max(0, boot.tear - dt * 1.4);
      boot.restore = Math.max(0, boot.restore - dt);
      const log = rooms['02']?.log;
      if (log && !mini) {
        const lines = log.children;
        const lit = Math.floor(progress * lines.length + 0.0001);
        for (let i = 0; i < lines.length; i++) lines[i].classList.toggle('is-on', !boot.booting || i < lit);
      }
    }
    surface.set({
      a: [boot.booting ? progress : 1, boot.tear, boot.booting ? 1 : 0.2, wipe],
      b: [cuts, 0.4 + cuts * 0.6, 0.5 + cuts * 0.5, (Math.random() - 0.5) * 0.06 * (1 - progress)],
      c: [boot.booting ? 0.8 : 0.15, boot.restore, 0, 0]
    });
  }

  function bootClockReadout(progress) {
    const out = rooms['02']?.clock;
    if (!out) return;
    const dur = shellTime();
    const value = boot.booting && progress != null ? progress * dur : dur;
    out.textContent = `${value.toFixed(2)}s`;
  }

  function buildBootRoom() {
    const dialog = roomShell('02', '02 / boot sector', 'greyOS — boot-path matrix',
      'It boots before the thought finishes. Cut what a red team never reaches for and watch the shell clock fall.');
    const panel = dialog.querySelector('.room__panel');
    panel.innerHTML = `
      <div class="bootc">
        <div class="bootc__clockwrap">
          <span class="bootc__t" id="boot-clock">2.07s</span>
          <span class="bootc__l">to shell</span>
        </div>
        <ol class="bootc__services" aria-label="Boot path services"></ol>
        <div class="bootc__ctrl">
          <button class="signal-button" type="button" data-act="boot">cold boot</button>
        </div>
      </div>
      <ol class="bootc__log" aria-hidden="true">${BOOT_LOG.map((l) => `<li>${l}</li>`).join('')}</ol>`;
    const list = panel.querySelector('.bootc__services');
    for (const svc of boot.services) {
      const li = document.createElement('li');
      li.innerHTML = `<button class="bootc__svc" type="button" aria-pressed="false"
        aria-label="${svc.name}, adds ${svc.cost.toFixed(2)} seconds to boot">
        <span class="bootc__name">${svc.name}</span>
        <span class="bootc__cost">${svc.cost.toFixed(2)}s</span>
        <span class="bootc__mark" aria-hidden="true"></span>
      </button>`;
      svc.el = li.firstElementChild;
      list.append(li);
    }
    rooms['02'] = {
      dialog,
      title: dialog.querySelector('.room__title'),
      status: dialog.querySelector('.room__status'),
      clock: panel.querySelector('#boot-clock'),
      log: dialog.querySelector('.bootc__log'),
      surface: null
    };
    boot.lastDur = shellTime();
    bootClockReadout();
    panel.addEventListener('click', (event) => {
      const svcBtn = event.target instanceof Element ? event.target.closest('.bootc__svc') : null;
      const act = event.target instanceof Element ? event.target.closest('[data-act]') : null;
      if (svcBtn) {
        const svc = boot.services.find((s) => s.el === svcBtn);
        if (!svc) return;
        svc.cut = !svc.cut;
        svcBtn.setAttribute('aria-pressed', String(svc.cut));
        boot.tear = 1;
        if (boot.booting) boot.bootT0 = performance.now();
        bootClockReadout(boot.booting ? 0 : undefined);
        const out = rooms['02'].status;
        if (out) out.textContent = svc.cut
          ? `${svc.name} cut from the boot path, shell at ${shellTime().toFixed(2)}s`
          : `${svc.name} back on the boot path, shell at ${shellTime().toFixed(2)}s`;
      } else if (act?.dataset.act === 'boot') {
        boot.booting = true;
        boot.bootT0 = performance.now();
      }
    });
    rooms['02'].surface = G.mount(dialog.querySelector('.room__gl'), 'ch-boot', {
      rate: 2, dpr: 2, maxPx: 8.0e5,
      before: (surface, time) => { bootUniforms(surface, time, false); }
    });
  }

  /* ================================================================
     6. ch.03 — optic frame graph
     ================================================================ */

  const optic = {
    layers: [
      { id: 'mosh', on: true },
      { id: 'sort', on: true },
      { id: 'blob', on: true }
    ],
    strength: 0.55,
    corruption: 0,
    target: null,
    pointerEnergy: 0
  };

  let heartTex = null;

  function opticChain(surface, wipe) {
    if (!heartTex?.ready) return;
    const w = surface.w;
    const h = surface.h;
    if (!optic.target) optic.target = G.target(w, h);
    else G.resize(optic.target, w, h);
    optic.pointerEnergy = Math.max(0, optic.pointerEnergy - 0.02);
    const boost = optic.strength * (0.75 + optic.pointerEnergy * 0.9);
    G.pass(optic.target, 'opt-src', { tex: [heartTex] });
    for (const layer of optic.layers) {
      if (!layer.on) continue;
      if (layer.id === 'mosh') G.pass(optic.target, 'opt-mosh', { tex: [optic.target.read], b: [boost, 0.42, 0, 0] });
      if (layer.id === 'sort') G.pass(optic.target, 'opt-sort', { tex: [optic.target.read], b: [0, 0, boost, 0] });
      if (layer.id === 'blob') G.pass(optic.target, 'opt-blob', { tex: [optic.target.read], b: [0, 0, 0, 0.85] });
    }
    optic.corruption = Math.max(0, optic.corruption - 0.015);
    surface.set({
      a: [0, 0, 0, wipe],
      c: [optic.corruption, 0, 0, 0],
      tex: [optic.target.read]
    });
  }

  function opticMiniUniforms(surface) {
    if (!heartTex) heartTex = G.texture('assets/04-heart.webp');
    surface.set({
      a: [0, 0, 0, 1],
      b: [0, 0, 0.4 + 0.2 * Math.sin(performance.now() / 1700), 0],
      tex: [heartTex]
    });
  }

  function opticReadout() {
    const chain = ['source', ...optic.layers.filter((l) => l.on).map((l) => l.id), 'out'].join(' → ');
    const el = rooms['03'].chain;
    if (el) el.textContent = chain;
    const out = rooms['03'].status;
    if (out) out.textContent = `frame graph: ${chain}`;
  }

  function spotMiniUniforms(surface, time) {
    const phase = (time * 1.9) % (Math.PI * 2);
    const pulse = Math.max(0, Math.sin(phase)) * Math.exp(-phase * 0.32);
    const signal = window.portfolioAudioSignal;
    const live = Boolean(signal?.active);
    const bass = live ? signal.bass : 0.10 + pulse * 0.5;
    const mid = live ? signal.mid : 0.08 + Math.max(0, Math.sin(time * 2.3 + 1.2)) * 0.3;
    const treble = live ? signal.treble : 0.05 + Math.max(0, Math.sin(time * 7.7)) * 0.22;
    const level = live ? signal.level : 0.08 + pulse * 0.4;
    surface.set({
      a: [0, 0.45, pulse * 0.35, 1],
      b: [0, live ? 1 : 0, clamp(level, 0, 1), 0],
      c: [clamp(bass, 0, 1), clamp(mid, 0, 1), clamp(treble, 0, 1), clamp(level, 0, 1)]
    });
  }

  function buildSpotRoom() {
    const dialog = roomShell('04', '04 / spot', 'SarinSpot — visual instrument',
      'A reactive field: live audio (muted graph) or a synthetic pulse drives presets. Room title follows the source state.');
    const panel = dialog.querySelector('.room__panel');
    panel.innerHTML = `
      <div class="spot">
        <div class="spot__controls">
          <button class="spot__preset signal-button" type="button" data-preset="0" aria-pressed="true">afterhours</button>
          <button class="spot__preset signal-button" type="button" data-preset="1">cathedral</button>
          <button class="spot__preset signal-button" type="button" data-preset="2">bloom</button>
          <button class="spot__audio signal-button" type="button" aria-pressed="false">demo pulse on</button>
          <span class="spot__hint">off = quiet synthetic field; on = stronger muted pulse. Audio-reactor sources still drive it when live.</span>
        </div>
        <div class="spot__response">
          <label class="spot__label">response</label>
          <input class="spot__slider" type="range" min="0" max="1" step="0.01" value="0.4">
          <output class="spot__out">0.4</output>
        </div>
        <p class="spot__live" aria-live="polite">audio source: off</p>
        <button class="spot__strike signal-button" type="button">strike</button>
      </div>`;
    const presetEls = panel.querySelectorAll('.spot__preset');
    const audioEl = panel.querySelector('.spot__audio');
    const responseEl = panel.querySelector('.spot__response input');
    const responseOut = panel.querySelector('.spot__out');
    const strikeEl = panel.querySelector('.spot__strike');
    let preset = 0;
    let response = 0.4;
    let strike = 0;
    let audioEnabled = false;

    rooms['04'] = {
      dialog,
      title: dialog.querySelector('.room__title'),
      status: dialog.querySelector('.room__status'),
      surface: null
    };

    function syncReadout() {
      const line = `preset: ${preset + 1}/3 · response: ${response.toFixed(2)} · source: ${audioEnabled ? 'demo pulse on' : 'synthetic pulse'}`;
      rooms['04'].status.textContent = line;
      const liveLine = panel.querySelector('.spot__live');
      if (liveLine) liveLine.textContent = line;
    }

    for (const el of presetEls) {
      el.addEventListener('click', () => {
        preset = Number(el.dataset.preset);
        for (const p of presetEls) p.setAttribute('aria-pressed', String(p === el));
        syncReadout();
        rooms['04'].surface?.set({ a: [preset, response, strike, 0] });
      });
    }

    responseEl.addEventListener('input', () => {
      response = Number(responseEl.value);
      responseOut.textContent = response.toFixed(2);
      rooms['04'].surface?.set({ a: [preset, response, strike, 0] });
      syncReadout();
    });

    audioEl.addEventListener('click', () => {
      audioEnabled = !audioEnabled;
      audioEl.setAttribute('aria-pressed', String(audioEnabled));
      audioEl.textContent = audioEnabled ? 'demo pulse on' : 'demo audio';
      rooms['04'].surface?.redraw();
      syncReadout();
    });

    strikeEl.addEventListener('click', () => {
      strike = 1;
      rooms['04'].surface?.set({ a: [preset, response, strike, 0] });
      setTimeout(() => {
        strike = 0;
        rooms['04'].surface?.set({ a: [preset, response, strike, 0] });
      }, 220);
    });

    syncReadout();
    rooms['04'].surface = G.mount(dialog.querySelector('.room__gl'), 'ch-spot', {
      rate: 2, dpr: 1.75, maxPx: 1.2e6,
      before: (surface, time) => {
        const signal = window.portfolioAudioSignal || { active: false, bass: 0, mid: 0, treble: 0, level: 0, beat: 0 };
        const live = Boolean(signal.active);
        let bass = signal.bass || 0;
        let mid = signal.mid || 0;
        let treble = signal.treble || 0;
        let level = signal.level || 0;
        if (!live) {
          const phase = (time * 1.9) % (Math.PI * 2);
          const pulse = Math.max(0, Math.sin(phase)) * Math.exp(-phase * 0.32);
          const gain = audioEnabled ? 1 : 0.28;
          bass = (0.10 + pulse * 0.66) * gain;
          mid = (0.08 + Math.max(0, Math.sin(time * 2.3 + 1.2)) * 0.36) * gain;
          treble = (0.05 + Math.max(0, Math.sin(time * 7.7)) * 0.28) * gain;
          level = (0.08 + pulse * 0.55) * gain;
        }
        surface.set({
          a: [preset, response, strike, wipeOf(rooms['04'], performance.now())],
          b: [clamp(level * 1.5, 0, 1), live || audioEnabled ? 1 : 0, clamp(level, 0, 1), 0],
          c: [clamp(bass, 0, 1), clamp(mid, 0, 1), clamp(treble, 0, 1), clamp(level, 0, 1)]
        });
      }
    });
  }

  function buildOpticRoom() {
    const dialog = roomShell('03', '03 / optic nerve', 'greyVISION — frame graph',
      'A sort on a mosh on a depth pass, still scrubbable. Reorder the stack and the graph re-renders in the new order.');
    const panel = dialog.querySelector('.room__panel');
    panel.innerHTML = `
      <div class="optic">
        <ol class="optic__stack" aria-label="Layer stack"></ol>
        <p class="optic__chain" aria-hidden="true">source → mosh → sort → blob → out</p>
      </div>`;
    const stack = panel.querySelector('.optic__stack');
    const renderStack = () => {
      stack.innerHTML = '';
      optic.layers.forEach((layer, index) => {
        const li = document.createElement('li');
        li.className = 'optic__layer';
        li.dataset.layer = layer.id;
        li.innerHTML = `
          <button class="optic__toggle" type="button" aria-pressed="${layer.on}">
            <span class="optic__mark" aria-hidden="true"></span>${layer.id}
          </button>
          <span class="optic__wire" aria-hidden="true"></span>
          <span class="optic__move">
            <button type="button" data-move="up" aria-label="move ${layer.id} up" ${index === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" data-move="dn" aria-label="move ${layer.id} down" ${index === optic.layers.length - 1 ? 'disabled' : ''}>↓</button>
          </span>`;
        stack.append(li);
      });
    };
    renderStack();
    rooms['03'] = {
      dialog,
      title: dialog.querySelector('.room__title'),
      status: dialog.querySelector('.room__status'),
      chain: panel.querySelector('.optic__chain'),
      surface: null
    };
    opticReadout();
    stack.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target.closest('button') : null;
      if (!target) return;
      const li = target.closest('.optic__layer');
      const layer = optic.layers.find((l) => l.id === li?.dataset.layer);
      if (!layer) return;
      if (target.classList.contains('optic__toggle')) {
        layer.on = !layer.on;
        target.setAttribute('aria-pressed', String(layer.on));
        optic.corruption = 0.6;
      } else if (target.dataset.move === 'up' || target.dataset.move === 'dn') {
        const at = optic.layers.indexOf(layer);
        const to = at + (target.dataset.move === 'up' ? -1 : 1);
        if (to < 0 || to >= optic.layers.length) return;
        optic.layers[at] = optic.layers[to];
        optic.layers[to] = layer;
        renderStack();
        optic.corruption = 0.8;
      }
      opticReadout();
    });
    if (!heartTex) heartTex = G.texture('assets/04-heart.webp');
    rooms['03'].surface = G.mount(dialog.querySelector('.room__gl'), 'opt-view', {
      rate: 2, dpr: 1.75, maxPx: 0.9e6,
      before: (surface, time) => {
        opticChain(surface, wipeOf(rooms['03'], performance.now()));
      }
    });
    dialog.addEventListener('pointermove', (event) => {
      optic.pointerEnergy = Math.min(1, optic.pointerEnergy + 0.06);
      const stage = dialog.querySelector('.room__stage');
      const rect = stage.getBoundingClientRect();
      rooms['03'].surface?.set({ p: [(event.clientX - rect.left) / rect.width, 1 - (event.clientY - rect.top) / rect.height, 0, 0] });
    }, { passive: true });
  }

  /* ================================================================
     7. Wiring
     ================================================================ */

  function wireRoom(id) {
    const room = rooms[id];
    room.dialog.querySelector('.room__exit').addEventListener('click', () => closeRoom(id));
    room.dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeRoom(id); });
    room.dialog.addEventListener('close', () => { if (room.isOpen) finishClose(id); });
  }

  function onKeydown(event) {
    if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return;
    const carrier = document.getElementById('room-00');
    const otherDialog = document.querySelector('dialog[open]:not(.room, .carrier)');
    if (otherDialog) return;

    if (event.key === '0') {
      event.preventDefault();
      if (carrier.open) { carrier.close(); return; }
      if (openId) finishClose(openId);
      keys['00'].click();
      return;
    }

    if (/^[1-4]$/.test(event.key)) {
      const id = '0' + event.key;
      if (openId === id) return;
      event.preventDefault();
      if (carrier.open) carrier.close();
      if (openId) finishClose(openId);
      openRoom(id);
    }
  }

  function build() {
    body.append(tuner);
    buildSwarmRoom();
    buildBootRoom();
    buildOpticRoom();
    buildSpotRoom();
    for (const id of ['01', '02', '03', '04']) wireRoom(id);
    keys['00'].setAttribute('data-carrier-open', '');
    keys['00'].setAttribute('aria-haspopup', 'dialog');
    keys['00'].setAttribute('aria-controls', 'room-00');
    window.addEventListener('portfolio:channel', ({ detail }) => {
      if (detail.id !== '00') return;
      keys['00'].setAttribute('aria-pressed', String(detail.open));
      keys['00'].classList.toggle('is-here', detail.open);
    });
    for (const id of ['01', '02', '03', '04']) {
      keys[id].addEventListener('click', () => openRoom(id));
    }
    document.addEventListener('keydown', onKeydown);
    root.classList.add('has-channels');
  }

  build();
  document.querySelectorAll('[data-room]').forEach((trigger) => {
    const id = trigger.dataset.room;
    if (!rooms[id]) return;
    trigger.hidden = false;
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', rooms[id].dialog.id);
    trigger.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      trigger.focus({ preventScroll: true });
      openRoom(id);
    });
  });
})();
