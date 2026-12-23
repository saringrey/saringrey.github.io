/* showcase — the splash as a playable surface.

   It opens on the figure and the name (muse.js), and a MacBook that smashes
   through them and lands in front. Once it has landed, the name tears off
   the room, sits on the laptop screen, and is printed back out. From there a visitor flies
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
   - Flying: scroll, flick, arrow keys or the all-projects page.
     One gesture is one stop. The camera goes straight through what it leaves.
   - At stops that are loopers, what a visitor plays comes round again.
   - Every stop shows what it can do by itself, one option every few seconds,
     and the indicator on the deck names the current one. A press there, or on
     keys 1 to 9, skips ahead. worlds.js lists the options, groove.js keeps the
     beat for the musical ones, and press() below is what they do.
   - "all projects" opens a list of every stop over the stage.
   - A lens or a colour look is laid over the finished picture, so it reaches
     photos, the camera, saved pictures and clips too. "mend" takes it off.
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
  let reduced = document.documentElement.dataset.motion === 'reduced';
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
    uniform highp sampler3D uLook;
    uniform vec2 uRes;
    uniform float uT, uGrade;
    uniform int uLens;
    out vec4 color;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
    vec3 look(vec2 p) { return texture(uPrev, 1. - abs(1. - mod(p, 2.))).rgb; }
    float dots(vec2 p, float a, float v) {
      p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; vec2 f = fract(p) - .5;
      return smoothstep(.12, -.12, length(f) - sqrt(clamp(v, 0., 1.)) * .68);
    }
    void main() {
      float unit = uRes.y / 900.; vec2 aspect = vec2(uRes.x / uRes.y, 1.);
      vec3 c;
      if (uLens == 1) { /* kaleidoscope, six ways */
        vec2 p = (vUv - vec2(.5, .57)) * aspect; float r = length(p), a = atan(p.y, p.x) + uT * .08, w = 1.0472;
        a = abs(mod(a, w) - w * .5) - uT * .05;
        c = look(vec2(cos(a), sin(a)) * r / aspect + vec2(.5, .57));
      } else if (uLens == 2) { /* pixel sort: bright runs streak down */
        c = look(vUv); float col = hash(vec2(floor(vUv.x * uRes.x / (2. * unit)), 1.));
        for (int i = 1; i < 30; i++) {
          float k = float(i) / 30.; vec3 s = look(vUv + vec2(0., k * (.12 + .3 * col)));
          if (lum(s) > .36 + .1 * sin(uT + vUv.x * 9.)) c = max(c, s * (1. - k) * 1.15);
        }
      } else if (uLens == 3) { /* point smear: the picture as loose points */
        c = vec3(.02, .02, .035); float size = 9. * unit;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 id = floor(gl_FragCoord.xy / size) + vec2(x, y); vec3 s = look((id + .5) * size / uRes); float l = lum(s);
          vec2 at = id + .5 + vec2(sin(uT * 1.3 + id.y * .31), cos(uT + id.x * .27)) * l * .8;
          c = max(c, s * 1.5 * smoothstep(.62, .3, length(gl_FragCoord.xy / size - at) / (.35 + l)));
        }
      } else if (uLens == 4) { /* halftone, one screen per colour */
        vec2 p = gl_FragCoord.xy / (7. * unit); c = look(vUv) * 1.25;
        c = vec3(dots(p, .26, c.r), dots(p, 1.3, c.g), dots(p, .78, c.b));
      } else if (uLens == 5) { /* thermal */
        float l = pow(lum(look(vUv)), .7) + .03 * sin(uT * 2. + vUv.y * 8.);
        c = mix(vec3(.02, .01, .16), vec3(.42, .05, .55), smoothstep(0., .22, l)); c = mix(c, vec3(.96, .22, .2), smoothstep(.2, .45, l));
        c = mix(c, vec3(1., .75, .1), smoothstep(.42, .7, l)); c = mix(c, vec3(1., 1., .92), smoothstep(.7, .95, l));
      } else if (uLens == 6) { /* edges */
        vec2 e = 1.6 * unit / uRes; float n = lum(look(vUv + vec2(0., e.y))), o = lum(look(vUv - vec2(0., e.y)));
        float w = lum(look(vUv - vec2(e.x, 0.))), v = lum(look(vUv + vec2(e.x, 0.))); vec2 g = vec2(v - w, n - o); float m = length(g);
        c = (.55 + .45 * cos(atan(g.y, g.x) + vec3(0., 2.1, 4.2) + uT * .4)) * smoothstep(.03, .3, m) * 1.6 + look(vUv) * .12;
      } else if (uLens == 7) { /* analog tape */
        float y = vUv.y, roll = fract(uT * .11), near = exp(-abs(y - roll) * 26.);
        float x = vUv.x + sin(y * 90. + uT * 5.) * .0011 + (hash(vec2(floor(y * uRes.y / (3. * unit)), floor(uT * 24.))) - .5) * (.003 + near * .06);
        c = vec3(look(vec2(x + .005, y)).r, look(vec2(x, y)).g, look(vec2(x - .007, y)).b);
        c = mix(c, vec3(lum(c)), .25) * (.86 + .14 * sin(y * uRes.y / unit * 1.6)) + (hash(gl_FragCoord.xy + fract(uT) * 91.) - .5) * (.1 + near * .5);
      } else c = texture(uPrev, vUv).rgb;
      c = clamp(c, 0., 1.);
      if (uGrade > 0.) c = mix(c, texture(uLook, c * (16. / 17.) + .5 / 17.).rgb, uGrade);
      color = vec4(c, 1.);
    }`;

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
  /* the LUT pack's looks: 17 × 17 × 17 colours each, one after another */
  const lookTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_3D, lookTex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, 1, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.activeTexture(gl.TEXTURE0);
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
  const deck = $('.boot__deck');
  const topBar = $('.boot__top');
  let artTop = 0;
  let artBottom = 0;

  const sizeStage = () => {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return false;
    const s = Math.max(0.66, Math.min(window.devicePixelRatio || 1, 1.5, 1920 / Math.max(cw, ch)) * quality);
    // The controls sit below the stage in portrait and beside it in landscape.
    artTop = topBar.offsetHeight * s;
    artBottom = (deck.offsetLeft >= cw - 1 ? ch : Math.min(ch, deck.offsetTop)) * s;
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

  /* the figure, its light and the name share one shader, in muse.js; without
     it the name stands alone. The name is painted once per size. */
  const makeMuse = () => { try { return window.sarinMuse?.stage() || null; } catch (error) { console.warn(error); return null; } };
  const muse = makeMuse();
  const nameLayer = document.createElement('canvas');
  const MIDDLE = () => 0.52; /* how far down the name sits */
  const BESIDE = () => Math.min(1, W / H / 1.6); /* the object shrinks to fit between the words */
  const word = (pen, lines, share) => {
    const tall = H > W;
    pen.fillStyle = '#ece7dd';
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    pen.font = `400 100px ${serif}`;
    const widest = Math.max(...lines.map((l) => pen.measureText(l).width));
    const size = Math.min((W * share / widest) * 100, H * (tall ? 0.205 : 0.62));
    pen.font = `400 ${size}px ${serif}`;
    if ('letterSpacing' in pen) pen.letterSpacing = `${-size * 0.035}px`;
    const lead = size * 0.8;
    const top = H * (tall ? (innerHeight < 700 ? 0.36 : 0.425) : 0.43) - ((lines.length - 1) * lead) / 2 + size * 0.24;
    lines.forEach((l, i) => pen.fillText(l, W / 2 - size * 0.0175, top + i * lead));
    if ('letterSpacing' in pen) pen.letterSpacing = '0px';
  };
  /* the name leaves its middle to the object: a word either side of it, or one
     above and one below when the stage is tall */
  const nameMetrics = (pen) => {
    const tall = H > W;
    pen.textBaseline = 'alphabetic';
    pen.font = `400 100px ${serif}`;
    if ('letterSpacing' in pen) pen.letterSpacing = '-3.5px';
    const words = ['sarin', 'grey'];
    const [first, last] = words.map((t) => pen.measureText(t).width);
    const gap = tall ? 0 : H * 0.32 * BESIDE();
    const size = Math.min(((tall ? W * 0.9 : W * 0.94 - gap) / (tall ? first : 2 * Math.max(first, last))) * 100, H * (tall ? 0.24 : 0.62));
    pen.font = `400 ${size}px ${serif}`;
    if ('letterSpacing' in pen) pen.letterSpacing = `${-size * 0.035}px`;
    const mid = H * MIDDLE() + size * 0.24;
    const letters = [];
    words.forEach((text, wi) => {
      const y = mid + (tall ? (wi ? size * 0.72 : -size * 0.72) : 0);
      const width = pen.measureText(text).width;
      /* prefix widths keep the shaped string's kerning and tracking */
      const origin = tall ? (W - width) / 2 : wi ? (W + gap) / 2 : (W - gap) / 2 - width;
      for (let i = 0; i < text.length; i++) {
        const left = pen.measureText(text.slice(0, i)).width;
        const right = pen.measureText(text.slice(0, i + 1)).width;
        letters.push({ ch: text[i], left: origin + left, y, w: right - left });
      }
    });
    return { tall, size, mid, gap, letters };
  };
  /* the settled name leans with the pointer; the print has to start and end there */
  const nameLean = () => {
    if (!muse) return { x: -lean.x * 9 * scale, y: -lean.y * 5 * scale };
    const k = H / 900;
    return { x: -lean.x * 9 * k, y: -lean.y * 5 * k };
  };
  const nameplate = (pen) => {
    const { tall, size, mid, gap } = nameMetrics(pen);
    pen.fillStyle = '#ece7dd';
    pen.font = `400 ${size}px ${serif}`;
    if ('letterSpacing' in pen) pen.letterSpacing = `${-size * 0.035}px`;
    pen.textAlign = tall ? 'center' : 'right';
    pen.fillText('sarin', tall ? W / 2 : (W - gap) / 2, mid - (tall ? size * 0.72 : 0));
    pen.textAlign = tall ? 'center' : 'left';
    pen.fillText('grey', tall ? W / 2 : (W + gap) / 2, mid + (tall ? size * 0.72 : 0));
    if ('letterSpacing' in pen) pen.letterSpacing = '0px';
  };
  /* after the laptop lands, the name leaves the room, waits on the screen,
     and is printed back. Reduced motion never starts it. */
  const PRINT = 2.35;
  let print = null;
  const printAge = () => (print && !print.wait ? (performance.now() - print.started) / 1000 : 0);
  const printing = () => Boolean(print) && !print.wait && printAge() < PRINT;
  const endPrint = () => {
    if (!print) return;
    print = null;
    if (W && H) paintLayers();
  };
  const paintLayers = () => {
    nameLayer.width = W;
    nameLayer.height = H;
    const ink = nameLayer.getContext('2d');
    if (printing()) ink.clearRect(0, 0, W, H);
    else nameplate(ink);
    muse?.name(nameLayer);
  };
  const drawPrint = () => {
    if (!printing()) return;
    const age = printAge();
    const smooth = (t) => t * t * (3 - 2 * t);
    let pull = 0;
    let scale = 1;
    let alpha = 1;
    let split = 0;
    if (age < 0.72) {
      const u = smooth(age / 0.72);
      pull = u;
      scale = 1 - u * 0.9;
      alpha = 1 - u * u;
      split = u;
    } else if (age < 1.08) {
      pull = 1;
      scale = 0.1;
      alpha = 0;
      split = 1;
    } else if (age < 1.88) {
      const u = (age - 1.08) / 0.8;
      const back = 1 - (1 - u) ** 3;
      pull = 1 - back;
      scale = 0.1 + 1.12 * back;
      alpha = Math.min(1, u * 2.4);
      split = 1 - u;
    } else {
      const u = smooth(Math.min(1, (age - 1.88) / 0.47));
      scale = 1.22 - 0.22 * u;
    }
    if (age >= 1.08 && age < 1.22) {
      pen.fillStyle = `rgba(236, 231, 221, ${(1 - (age - 1.08) / 0.14) * 0.42})`;
      pen.fillRect(0, 0, W, H);
    }
    if (alpha < 0.03) return;
    const { size, letters } = nameMetrics(pen);
    const shift = nameLean();
    const cx = W / 2;
    const cy = H * MIDDLE();
    pen.save();
    pen.textAlign = 'left';
    pen.textBaseline = 'alphabetic';
    pen.font = `400 ${Math.max(8, size * scale)}px ${serif}`;
    if ('letterSpacing' in pen) pen.letterSpacing = '0px';
    letters.forEach((letter, i) => {
      const homeX = letter.left + shift.x;
      const homeY = letter.y + shift.y;
      const x = homeX + (cx - letter.w * scale / 2 - homeX) * pull;
      const y = homeY + (cy + size * 0.18 - homeY) * pull;
      const fringe = split * (8 + i * 1.4) * scale;
      pen.globalAlpha = alpha * 0.5;
      pen.fillStyle = '#ff4a9e';
      pen.fillText(letter.ch, x - fringe, y);
      pen.fillStyle = '#5fe6ea';
      pen.fillText(letter.ch, x + fringe, y);
      pen.globalAlpha = alpha;
      pen.fillStyle = '#ece7dd';
      pen.fillText(letter.ch, x, y);
    });
    pen.restore();
  };

  const whole = () => ({ x: 0, y: 0, w: W, h: H });

  /* the figure and the name lean apart with the pointer. far: how far back. */
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const backdrop = (far = 0) => {
    ground();
    if (!muse) {
      if (!far) pen.drawImage(nameLayer, -lean.x * 9 * scale, -lean.y * 5 * scale);
      return;
    }
    muse.render(W, H, {
      t: reduced ? 7 : 7 + time, lean, far,
      point: { x: spot.x / W, y: spot.y / H }, near: spot.near,
      energy: reduced ? 0 : charge * 0.5 + Math.min(0.6, energy * 0.07), beat: reduced ? 0 : thump
    });
    pen.drawImage(muse.canvas, 0, 0);
  };

  /* no object: while one loads, or if none can */
  const bareSubject = () => ({ kind: 'plain', live: false, draw: () => backdrop() });

  /* the MacBook's own display: a readout of what is being done to it */
  const screen = document.createElement('canvas');
  screen.width = 1024;
  screen.height = 662;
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
    const mono = 'ui-monospace, Menlo, Consolas, monospace';
    ink.fillStyle = '#07070a';
    ink.fillRect(0, 0, 1024, 662);
    ink.textBaseline = 'alphabetic';
    ink.textAlign = 'left';
    if (printing() && printAge() < 1.72) {
      const age = printAge();
      const flare = age >= 1.02 && age < 1.2;
      ink.fillStyle = flare ? '#ece7dd' : '#07070a';
      ink.fillRect(0, 0, 1024, 662);
      ink.fillStyle = flare ? '#07070a' : '#ece7dd';
      ink.textAlign = 'center';
      ink.font = `400 168px ${serif}`;
      ink.fillText('sarin', 512, 292);
      ink.fillText('grey', 512, 468);
      ink.textAlign = 'left';
      ink.fillStyle = flare ? '#07070a' : acid;
      ink.font = `36px ${mono}`;
      ink.fillText(age < 1.08 ? '> inside_' : '> printed', 54, 600);
      return screen;
    }
    ink.fillStyle = acid;
    ink.font = `36px ${mono}`;
    ink.fillText('s4rin.xyz', 54, 104);
    ink.font = `400 260px ${serif}`;
    ink.fillStyle = signal < 35 ? '#ff4a9e' : '#ece7dd';
    ink.fillText(`${Math.ceil(signal)}%`, 44, 330);
    trace.push(Math.min(1, energy / 5 + charge * 0.8));
    trace.shift();
    ink.strokeStyle = '#a99cff';
    ink.lineWidth = 6;
    ink.beginPath();
    trace.forEach((v, i) => ink.lineTo(54 + i * 14.6, 410 - (i % 2 ? 1 : -1) * (3 + v * 60)));
    ink.stroke();
    ink.font = `36px ${mono}`;
    ink.fillStyle = acid;
    const lines = charge ? [`holding ${Math.round(charge * 100)}%`, ...log] : log.length ? log : ['break me'];
    lines.slice(0, 3).forEach((line, i) => {
      ink.globalAlpha = 1 - i * 0.28;
      ink.fillText(`> ${line}${i || Math.floor(now / 500) % 2 ? '' : '_'}`, 54, 514 + i * 52);
    });
    ink.globalAlpha = 1;
    return screen;
  };

  /* ---------------- the journey ---------------- */
  const makeWorlds = () => { try { return window.sarinWorlds?.stage() || null; } catch (error) { console.warn(error); return null; } };
  const worlds = makeWorlds();
  const STOPS = worlds ? window.sarinWorlds.list : [{ key: 'home', name: 'sarin grey', label: 'home' }];
  const FRONT = worlds ? window.sarinWorlds.front : 0; /* the last stop of the scroll; the rest are on the all-projects page */
  const NAME_HOLD = 1.2; /* seconds of a readable name before the smash */
  const ARRIVE = 0.85; /* seconds from far away to the name */
  const FLY = 1.25;    /* seconds between two stops */
  const SMASH = NAME_HOLD + ARRIVE;
  const DEPTH = 14;    /* how far apart they are, as in worlds.js */
  let stop = 0;        /* where the visitor is, or is flying to */
  let pressed = null;  /* a button pressed while still on the way */
  let next = null;     /* one more flight, asked for during this one */
  const flight = { from: 0, to: 0, clock: 1, way: 1, eased: 0 };
  const flying = () => flight.from !== flight.to;
  let heldOpen = !reduced; /* first paint holds a readable name, then the smash */
  let openedAt = 0;
  let swap = null;         /* one object is taking another's place on home */
  const elapsed = () => (openedAt ? (performance.now() - openedAt) / 1000 : 0);
  let since = 9;       /* seconds since the last landing */
  let time = 0;
  let frame = 0;
  let pulse = 0;       /* heartbeats so far */
  let thump = 0;       /* the last drum, dying away */
  let wall = false;    /* the visitor's camera is on the camera wall */
  let heat = 0;        /* how hard the visitor has been at it lately */

  const models = {};
  const modelNamed = (name) => {
    if (!name || !window.sarinObjects) return null;
    if (!models[name]) {
      const model = window.sarinObjects.stage(name);
      models[name] = { model, on: false };
      model.ready.then(() => {
        models[name].on = true;
        if (modelOf(stop) === models[name]) since = 0;
        redraw = true;
        wake();
      }, () => {});
    }
    return models[name];
  };
  const modelOf = (index) => {
    const { model: wanted = index ? null : 'macbook', dial } = STOPS[index];
    return modelNamed(typeof wanted === 'function' ? wanted(dial) : wanted);
  };

  /* a project's own screen on the MacBook's display */
  const panels = {};
  const panelOf = (src) => {
    if (!panels[src]) {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 662;
      panels[src] = { c, on: false };
      const image = Object.assign(new Image(), { src });
      image.decode().then(() => { c.getContext('2d').drawImage(image, 0, 0, 1024, 662); panels[src].on = true; }, () => {});
    }
    return panels[src].on ? panels[src].c : null;
  };

  const drawModel = (index, delta, dt) => {
    const held = modelOf(index);
    if (!held?.on || delta < -0.4) return;
    const { model } = held;
    const arriveT = reduced ? ARRIVE : Math.max(0, elapsed() - (index === 0 ? NAME_HOLD : 0));
    const u = arriveT - ARRIVE;
    const away = index === 0 && u < 0
      ? 30 * (1 - Math.pow(arriveT / ARRIVE, 1.7))
      : delta ? (delta > 0 ? 30 * delta : 9 * delta) : -2.3 * Math.exp(-3.4 * since) * Math.sin(6.5 * since);
    model.place(away, (H > W ? 0.9 : 0.8) * (index ? (STOPS[index].panes ? 0.72 : 1) : 0.62 * (H > W ? 0.82 : BESIDE())) * (1 + thump * 0.05) * (1 - charge * 0.3));
    const now = performance.now();
    if (now - painted > (printing() && printAge() < 1.72 ? 0 : index ? 400 : 80)) {
      if (!index) { if (held === models.macbook) model.panel(paintScreen(now)); }
      else if (STOPS[index].panel) { const c = panelOf(STOPS[index].panel(STOPS[index].dial)); if (c) { painted = now; model.panel(c); } }
    }
    model.render(W, H, reduced ? 0 : dt * (1 + charge * 5));
    const shake = charge * 9 * scale;
    return () => pen.drawImage(model.canvas,
      lean.x * 26 * scale + (Math.random() - 0.5) * shake,
      lean.y * 16 * scale + (Math.random() - 0.5) * shake + H * (index ? (H > W ? 0.12 : -0.01) : MIDDLE() - (H > W ? 0.5 : 0.42)));
  };

  /* flying drags the whole picture outwards, or back in */
  const rush = (speed) => {
    const cy = H * 0.46;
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
    beat: reduced ? 0 : Math.max(thump, STOPS[stop].beat ? Math.exp(-(pulse % 1) * 6) : 0),
    tear: reduced ? 0 : charge * 0.7 + Math.min(0.35, energy * 0.05) + Math.min(0.5, speed * 0.16),
    down: Boolean(from) && !charge,
    near: spot.near,
    bars: trace.slice(-23),
    feed,
    eye: wall,
    hand: spot.near ? { x: clamp(spot.x / W, 0, 1), y: clamp(spot.y / H / 0.62, 0, 1) } : { x: 0.5 + Math.sin(time) * 0.2, y: 0.5 + Math.cos(time * 0.7) * 0.2 },
    point: { x: ((spot.x / W) * 2 - 1) * (W / H), y: 1 - (spot.y / H) * 2 - (H > W ? -0.02 : 0.06) }
  });

  const land = () => {
    flight.from = flight.to;
    since = 0;
    tune();
    burst(W / 2, H * 0.47, 1.4, 0.45); /* short, so the project shows */
    emit('sarin:hit', { power: 0.65 });
    const late = pressed;
    pressed = null;
    if (next === null) { late?.(); return; }
    const [index, way] = next;
    next = null;
    fly(index, way);
  };

  const journey = {
    get kind() { return STOPS[stop].key; },
    live: true,
    arrive() { if (!reduced && !flying() && stop === 0) { swap = null; endPrint(); heldOpen = true; openedAt = performance.now(); } },
    model: {
      turn(dx, dy) { modelOf(stop)?.model.turn(dx, dy); if (stop) worlds.turn(dx, dy); },
      shatter(power) { modelOf(stop)?.model.shatter(power); if (stop) worlds.shatter(power); },
      busy: () => Boolean(modelOf(stop)?.model.busy() || (stop && worlds.busy()))
    },
    draw(dt) {
      if (reduced) dt = 0;
      since += dt;
      time += dt;
      frame += 1;
      const want = flying() || since < 1 ? 0 : Math.min(1, energy / 2.6 + charge);
      heat += (want - heat) * (want > heat ? 0.07 : 0.008);
      const beats = Math.floor(pulse);
      const pace = STOPS[stop].dial?.pace;
      pulse += (dt * (pace ? pace + heat * 20 : 96)) / 60;
      if (pace) heat = Math.max(heat, (pace - 62) / 130);
      if (pace && !flying() && Math.floor(pulse) > beats) emit('sarin:beat', { power: 0.5 + heat * 0.5 });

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
        if (!openedAt) openedAt = performance.now();
        if (swap) endPrint();
        else if (print?.wait) {
          print.wait = false;
          print.started = performance.now();
          paintLayers();
        } else if (print && !printing()) endPrint();
        const age = elapsed();
        const holding = !reduced && heldOpen && age < NAME_HOLD;
        if (holding) modelOf(0);
        const place = holding ? null : drawModel(0, 0, dt);
        if (!holding && heldOpen && age >= SMASH && place) {
          since = 0;
          heldOpen = false;
          burst(W / 2, H * MIDDLE(), swap ? 0.6 : 2.1, swap ? 0.2 : 1);
          if (!swap?.alone) emit('sarin:hit', { power: 0.9 });
          if (!reduced && !swap) print = { wait: true, started: 0, burst: false };
          swap = null;
        }
        if (!holding && !place && !reduced) openedAt = performance.now() - NAME_HOLD * 1000; /* it waits for the model */
        const behind = holding || (heldOpen && age < SMASH);
        backdrop();
        if (!behind) {
          place?.();
          if (printing()) {
            if (!print.burst && printAge() >= 1.08) {
              print.burst = true;
              burst(W / 2, H * MIDDLE(), 2.4, 0.65);
              emit('sarin:hit', { power: 1 });
              tear(0.9, 820, true);
            }
            drawPrint();
          }
        }
      } else {
        const home = a === 0 ? -t * way : b === 0 ? (1 - t) * way : null;
        if (home === null) ground(); else backdrop(home * DEPTH);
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
    const top = artTop;
    const room = { w: W - 32 * scale, h: Math.max(1, artBottom - top - 12 * scale) };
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

  let panic = false;
  const lostScreen = () => {
    ground();
    word(pen, panic ? (H > W ? ['kernel', 'panic'] : ['kernel panic']) : H > W ? ['signal', 'lost'] : ['signal lost'], 0.6);
  };

  /* behind the list of all projects: the background of the one pointed at */
  let browse = null;
  const browseScreen = (dt) => {
    time += dt;
    if (!browse) { backdrop(); return; }
    ground();
    worlds.render(W, H, reduced ? 0 : dt, { from: browse, to: browse, t: 0, way: 1, speed: 0, bare: true }, surroundings(0, 0));
    pen.drawImage(worlds.canvas, 0, 0);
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
    groove?.open(null);
    emit('sarin:lost', true);
    burst(W / 2, H * 0.43, 3);
    melt(500);
    setTimeout(() => {
      lost = false;
      signal = 100;
      note('rebooted');
      emit('sarin:lost', false);
      melt();
      if (open && subject === journey && !panic) fly(stop === FRONT ? 0 : stop + 1, 1);
      panic = false;
      tune();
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

  /* laid over the finished picture */
  const LENS = ['off', 'kaleidoscope', 'sort', 'points', 'halftone', 'thermal', 'edges', 'analog'];
  let lens = 'off';
  let grade = 0;
  let looks = null;
  const setLook = async (index) => {
    grade = 0;
    if (index) {
      looks ??= fetch('assets/worlds/looks.bin.gz').then(async (r) => {
        if (!r.ok) throw new Error('looks');
        const packed = new Uint8Array(await r.arrayBuffer());
        if (packed[0] !== 0x1f) return packed;
        return new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      });
      try {
        const all = await looks;
        if (STOPS.find((s) => s.key === 'lut-pack').dial.look !== index) return;
        const size = 17 ** 3 * 3;
        gl.activeTexture(gl.TEXTURE3);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, 17, 17, 17, 0, gl.RGB, gl.UNSIGNED_BYTE, all.subarray((index - 1) * size, index * size));
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        grade = index;
      } catch { looks = null; say('Couldn’t load that look. Try again.'); }
    }
    redraw = true;
    wake();
  };

  const present = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(show.id);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pair[front].tex);
    gl.uniform1i(show.at('uPrev'), 0);
    gl.uniform1i(show.at('uLook'), 3);
    gl.uniform1i(show.at('uLens'), Math.max(0, LENS.indexOf(lens)));
    gl.uniform1f(show.at('uGrade'), grade ? 1 : 0);
    gl.uniform1f(show.at('uT'), reduced ? 1 : (performance.now() / 1000) % 600);
    gl.uniform2f(show.at('uRes'), W, H);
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
    advance(Math.min(gap, 400)); /* real time, so a slow device keeps the pace */

    /* the beat, as the picture sees it */
    thump *= Math.exp(-dt / 150);
    if (groove && subject === journey && !lost) {
      for (const { voice, power } of groove.tick(now)) {
        if (reduced) continue;
        if (/kick|808|sub|thump|clang/.test(voice)) thump = Math.max(thump, power);
        else if (/snare|zap|burst|shard|fold/.test(voice)) jolt(power * 0.7);
        else thump = Math.max(thump, power * 0.35);
      }
    }

    if (mic && !reduced) hear();
    const echo = loop.length > 0 && replay(now);
    const live = subject.live || browse !== null;
    if (((heldOpen && !swap && elapsed() < SMASH) || printing() || print?.wait) && subject === journey && stop === 0 && !flying()) clean = true;
    if (live || clean || redraw) {
      if (lost) lostScreen();
      else if (browse !== null) browseScreen(dt / 1000);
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
      let fresh = live ? 1 : 0;
      if (hurt[i] > 0) {
        hurt[i] -= dt;
        fresh = live ? 0.03 : 0;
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
      const tall = wall ? 397 : Math.round((640 * H) / W);
      if (feed.height !== tall) feed.height = tall;
      if (wall && video.videoWidth) {
        const s = Math.max(640 / video.videoWidth, tall / video.videoHeight);
        feedPen.setTransform(-1, 0, 0, 1, 640, 0);
        feedPen.drawImage(video, (640 - video.videoWidth * s) / 2, (tall - video.videoHeight * s) / 2, video.videoWidth * s, video.videoHeight * s);
        feedPen.setTransform(1, 0, 0, 1, 0, 0);
      } else feedPen.drawImage(canvas, 0, 0, feed.width, feed.height);
    }

    emit('sarin:energy', Math.min(1, energy / 3));
    emit('sarin:play', { x: hand.x / W, y: hand.y / H, level: (from && !charge) || echo || loop.length ? hand.level : 0, charge, tone: subject.kind, keyed: subject === journey && STOPS[stop].key === 'sarinkeys' });
    hand.level *= 0.86;
    const spinning = (live && !(reduced && (subject === journey || browse !== null))) || groove?.running;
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
  const touch = matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  const HINT = {
    home: STOPS.length > 1 ? (touch ? 'Drag to tear. Swipe up to explore.' : 'Break it. Scroll to see what I’ve built.') : 'Break it. Drag, tap, hold.',
    photo: 'Wreck it. Nothing is uploaded.',
    camera: 'Move. Nothing is uploaded.'
  };

  const sayStop = () => (stop ? [STOPS[stop].line, STOPS[stop].tip].filter(Boolean).join(' ') : HINT.home);

  /* ---------------- what a stop can do ---------------- */
  const groove = window.sarinGroove || null;
  const SCORE = { 'grey-tape': 'tape', 'sarin-loop': 'loop', 'sarin-wav': 'wav' };
  if (reduced) STOPS.forEach(({ kit = [], dial }) => kit.forEach(({ many, id }) => { if (many) dial[id].clear(); }));
  /* the music belongs to the stop: it starts on landing and ends on leaving */
  const tune = () => {
    const at = STOPS[stop];
    const name = subject === journey && !flying() && open ? SCORE[at.key] : null;
    groove?.open(name || null, at.dial?.layers || at.dial?.run);
  };

  /* photos and the camera get the lenses */
  const lensKit = (STOPS.find((s) => s.key === 'greyvision')?.kit || []).filter((g) => g.id === 'lens');
  const bench = { dial: { lens: 'off' }, kit: lensKit };
  const owner = () => (subject === journey || !subject ? STOPS[stop] : subject.kind === 'plain' ? {} : bench);

  /* dark inks are lifted until dark lettering reads on them */
  const legible = (hex = '#a99cff') => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const light = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
    const k = Math.max(0, (0.5 - light) / (1 - light));
    return `rgb(${c.map((v) => Math.round(v + (255 - v) * k)).join(' ')})`;
  };

  /* A stop runs through its options by itself: DWELL seconds each, one thin bar
     per option, and a name for the one that is on. It waits while a visitor is
     dragging, resting on the indicator or looking at something else. */
  const DWELL = 5;
  const cycle = $('.boot__cycle');
  const which = $('.boot__which');
  const bars = $('.boot__bars');
  const lines = [...splash.querySelectorAll('.boot__me p')];
  const single = matchMedia('(max-width: 1150px), (max-height: 760px)'); /* one line at a time, as in showcase.css */
  const hovers = matchMedia('(hover: hover)');
  const optionsOf = ({ pick, many, tap }, dial) => pick || many || (typeof tap === 'function' ? tap(dial) : tap);
  const tours = new Map();
  const tourOf = (of) => {
    if (!tours.has(of)) {
      const steps = (of.kit || []).filter(({ own }) => !own).flatMap((group) => optionsOf(group, of.dial)
        .map(([text, value], i) => ({ group, value, i, text: group.many && i ? `+ ${text}` : text })));
      tours.set(of, { steps, n: 0, t: 0, fresh: false });
    }
    return tours.get(of);
  };
  let shown = null;
  let hushed = false; /* the stop is changing by itself: nothing makes a noise */
  let rest = 0;       /* a visitor just played: give the picture a moment */

  const markTour = () => {
    const of = owner();
    const { steps, n } = tourOf(of);
    if (!steps.length) return;
    const { group, text } = steps[n];
    const name = group.tell ? group.tell(of.dial) : text;
    if (which.textContent !== name) {
      which.textContent = name;
      cycle.setAttribute('aria-label', `Showing ${name}. Show the next one`);
    }
    cycle.style.setProperty('--ink', legible((of.tint?.(of.dial) || of.ink)?.[0]));
    [...bars.children].forEach((bar, i) => bar.classList.toggle('is-on', i === n));
    more.querySelectorAll('[aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String(b.isOn())));
    /* on small screens the words about sarin turn with the objects */
    if (of !== STOPS[0]) return;
    lines.forEach((line, i) => {
      const on = i === n % lines.length;
      if (on && !line.classList.contains('is-on') && single.matches) tear(1, 700, true, line);
      line.classList.toggle('is-on', on);
    });
  };
  const showTour = () => {
    const of = owner();
    const tour = tourOf(of);
    if (of !== shown) {
      shown = of;
      const { steps } = tour;
      const [first] = steps;
      bars.replaceChildren(...steps.map(() => document.createElement('i')));
      cycle.hidden = steps.length < 2;
      tour.t = 0;
      tour.n = Math.max(0, steps.findIndex(({ group, value }) => group.pick && of.dial[group.id] === value));
      /* an effect has to happen once to be seen; a mix starts from its first layer */
      tour.fresh = Boolean(first && (first.group.tap || first.group.id === 'pads'));
      if (first?.group.many && !reduced) { of.dial[first.group.id].clear(); of.dial[first.group.id].add(first.value); }
    }
    showMore();
    markTour();
  };
  const runStep = (n, alone) => {
    const of = owner();
    const tour = tourOf(of);
    if (!tour.steps.length || flying() || lost) return;
    tour.n = (n + tour.steps.length) % tour.steps.length;
    tour.t = 0;
    tour.fresh = tour.ready = false;
    const { group, value, i } = tour.steps[tour.n];
    hushed = alone;
    if (group.many) {
      const set = of.dial[group.id];
      set.clear();
      group.many.slice(0, i + 1).forEach(([, layer]) => set.add(layer));
      changed(group.id, set);
    } else press(group, value);
    /* a pad kit and a synth patch are nothing to look at until they play */
    if (group.id === 'pads') {
      if (!i) groove?.clear();
      const pads = of.kit.find(({ tap }) => typeof tap === 'function').tap(of.dial);
      tapped(pads[i % pads.length][1], of.dial);
    }
    if (group.id === 'patch') strike(2 + Math.floor(Math.random() * 8));
    hushed = false;
    markTour();
  };
  const advance = (dt) => {
    if (reduced || subject !== journey) return;
    const tour = tourOf(owner());
    const { steps, n } = tour;
    rest = from ? 2200 : Math.max(0, rest - dt);
    if (steps.length < 2 || rest || flying() || lost || browse !== null || (heldOpen && !swap) || printing() || print?.wait) return;
    if (cycle.matches(':focus-visible') || (hovers.matches && cycle.matches(':hover'))) return;
    tour.t += dt / 1000;
    if (tour.fresh) { if (tour.t > 0.6) runStep(n, true); return; }
    const after = steps[(n + 1) % steps.length];
    if (!tour.ready && tour.t > 1.5) { /* have the next one waiting */
      tour.ready = true;
      if (after.group.id === 'object' || after.group.id === 'top') modelNamed(after.value);
      if (after.group.id === 'screen') panelOf(site(after.value));
    }
    bars.children[n]?.style.setProperty('--p', Math.min(1, tour.t / DWELL).toFixed(3));
    if (tour.t >= DWELL) runStep(n + 1, true);
  };
  cycle.addEventListener('click', () => runStep(tourOf(owner()).n + 1));
  $('.boot__me').addEventListener('click', () => { if (single.matches) runStep(tourOf(owner()).n + 1); });

  /* at most one way in per project; a photo or the camera gets its own three */
  const more = $('.boot__more');
  const showMore = () => {
    const { act, kit = [], dial } = STOPS[stop];
    const out = [];
    const add = (text, run) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
      if (run) b.addEventListener('click', run);
      out.push(b);
      return b;
    };
    if (subject !== journey) {
      if (subject.kind !== 'plain') { add('save', save); add('mend', mend); add('close', toJourney); }
    } else {
      if (act) {
        const [kind, id, text = 'how it was made'] = act;
        if (kind === 'play') add(text).dataset.play = id; /* play.js opens it */
        else add(text, () => readCase(id));
      }
      kit.filter(({ ask }) => ask).forEach((group) => {
        const [[text, value]] = group.many;
        const b = add(text, () => press(group, value));
        b.isOn = () => dial[group.id].has(value);
        b.setAttribute('aria-pressed', String(b.isOn()));
      });
    }
    more.replaceChildren(...out);
  };

  const readCase = (id) => {
    const place = document.getElementById(id);
    if (!place) return;
    window.sarinLeaveSplash?.();
    place.scrollIntoView({ behavior: 'instant' });
    place.focus({ preventScroll: true });
  };

  /* a few rows slip and catch: enough to feel the press, not to hide its result */
  const jolt = (power = 0.8) => {
    if (reduced || !W) return;
    for (let k = 0; k < 3 + power * 4; k++) {
      const row = Math.floor(Math.random() * gh * 0.7);
      const start = Math.floor(Math.random() * gw * 0.6);
      const slip = (Math.random() - 0.5) * 56 * power;
      for (let gx = start; gx < Math.min(gw, start + gw * 0.4); gx++) push(row * gw + gx, slip, 0, 60 + Math.random() * 160);
    }
    wake();
  };
  const press = (group, value) => {
    if (lost) return;
    if (flying()) { pressed = () => press(group, value); return; } /* counts once it lands */
    const { dial } = owner();
    if (group.pick) {
      if (dial[group.id] === value) return;
      dial[group.id] = value;
      changed(group.id, value);
    } else if (group.many) {
      const set = dial[group.id];
      if (set.has(value)) set.delete(value); else set.add(value);
      changed(group.id, set);
    } else tapped(value, dial);
    const tour = tourOf(owner());
    const at = tour.steps.findIndex((step) => !group.many && step.group === group && step.value === value);
    if (at >= 0) { tour.n = at; tour.t = 0; }
    markTour();
    redraw = true;
    wake();
  };

  const noise = (name, detail) => { if (!hushed) emit(name, detail); };
  const changed = (id, value) => {
    if (id === 'layers' || id === 'run') { groove?.set(value); jolt(); return; }
    if (id === 'ear') { listen(value.has('mic')); return; }
    if (id === 'eye') { watchWall(value.has('camera')); return; }
    if (id === 'lens') lens = value;
    if (id === 'look') setLook(value);
    if (id === 'screen') { panelOf(site(value)); painted = 0; }
    if (id === 'object') {
      modelOf(0);
      if (reduced) return;
      /* the last one breaks up and this one comes through the name */
      endPrint();
      burst(W / 2, H * MIDDLE(), 1.5, 0.4);
      swap = { alone: hushed };
      heldOpen = true;
      openedAt = performance.now() - (NAME_HOLD - 0.25) * 1000;
      return;
    }
    if (id === 'top') { modelOf(stop); since = 0; noise('sarin:hit', { power: 0.6 }); jolt(1); return; }
    noise('sarin:note', { voice: 'pluck', hz: 220 * 2 ** (Math.floor(Math.random() * 5) / 5), power: 0.7 });
    jolt();
  };
  const site = (name) => `assets/${name}.webp`;

  const tapped = (value, dial) => {
    const [name, arg] = value.split(':');
    dial.tap = { name: value, t: 0, n: (dial.tap?.n || 0) + 1 };
    if (name === 'pad') { groove?.pad(arg, performance.now()); thump = reduced ? 0 : 1; jolt(1.2); return; }
    if (name === 'pad-fx') {
      dial.run.add('play');
      groove?.set(dial.run);
      groove?.effect(arg);
      jolt(1.4);
      return;
    }
    if (name === 'clear') { groove?.clear(); return; }
    if (name === 'panic') { panic = true; signal = 0; lose(); return; }
    if (name === 'agents') dial.agents = arg === '0' ? 3 : Math.min(999, (dial.agents || 3) + Number(arg));
    if (name === 'preset') { dial.preset = (dial.preset || 0) + 1; melt(300); }
    if (name === 'burn') torn += 10000;
    if (/^(click|scroll|drag|sweep|close)$/.test(name)) { noise('sarin:note', { voice: name === 'close' ? 'bell' : 'rim', hz: 440, power: 0.8 }); return; }
    noise('sarin:hit', { power: name === 'fx' ? 0.45 : 0.35 });
    if (name !== 'fx') jolt(1.4);
  };

  /* thirteen white keys, from C */
  const WHITE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21];
  const strike = (note) => {
    const { dial, tone } = STOPS[stop];
    dial.lit = { note, at: time };
    emit('sarin:note', { voice: dial.patch === 'bass' ? 'fmbass' : dial.patch, hz: tone * 2 ** (WHITE[note] / 12) * 2, power: 0.9 });
    redraw = true;
    wake();
  };
  const atKeys = () => subject === journey && !flying() && STOPS[stop].key === 'sarinkeys';
  const keyUnder = (x) => Math.floor(clamp(x / W, 0, 0.999) * 13);

  /* the deck follows the stop */
  const label = () => {
    const here = subject === journey;
    const at = STOPS[stop];
    splash.dataset.subject = subject.kind;
    [...list.children].forEach(({ firstChild: b }, i) => {
      if (here && i === stop) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    showTour();
    const away = here && stop > 0;
    splash.classList.toggle('is-away', !here || away);
    const title = $('.boot__name');
    if (title.textContent !== (away ? at.name : '')) {
      title.textContent = away ? at.name : '';
      if (away && !reduced) { /* the name wipes in, then its line follows */
        const easing = 'cubic-bezier(.16, 1, .3, 1)';
        title.animate([{ clipPath: 'inset(-20% 100% -20% 0)', filter: 'blur(8px)', translate: '-14px 0' }, { clipPath: 'inset(-20% 0 -20% 0)', filter: 'blur(0)', translate: '0 0' }], { duration: 900, easing });
        $('.boot__hint').animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 600, delay: 220, easing, fill: 'backwards' });
      }
    }
  };

  const stopCamera = () => {
    wall = false;
    STOPS.find((s) => s.key === 'eyes')?.dial.eye.clear();
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    video.srcObject = null;
  };

  const choose = (to, hint) => {
    if (to.kind !== 'camera') stopCamera();
    loop = [];
    const same = subject === to;
    subject = to;
    if (to === journey && STOPS[stop].key !== 'greyvision') lens = 'off';
    bench.dial.lens = lens;
    label();
    if (to !== journey) stopMic();
    if (to !== journey || !same) tune();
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
    endPrint();
    const mine = ++trip;
    /* neighbours are loaded already; anything else gets a moment to arrive */
    await Promise.race([worlds.load(index), new Promise((done) => { setTimeout(done, index ? 700 : 0); })]);
    if (mine !== trip || asked !== 'journey' || flying() || lost || !open) return;
    const start = stop;
    if (wall) stopCamera();
    stopMic();
    if (STOPS[start].key === 'greyvision') lens = STOPS[start].dial.lens = 'off';
    if (STOPS[start].key === 'lut-pack') setLook(STOPS[start].dial.look = 0);
    stop = index;
    modelOf(index);
    if (STOPS[index].panel) panelOf(STOPS[index].panel(STOPS[index].dial));
    if (reduced || back) {
      flight.from = flight.to = index;
      since = 0;
      worlds.load(index).then(() => { redraw = true; wake(); });
      choose(journey, sayStop());
      tune();
      return;
    }
    Object.assign(flight, { from: start, to: index, clock: 0, eased: 0, way: way || (index > start ? 1 : -1) });
    loop = [];
    groove?.open(null);
    label();
    say(sayStop());
    wake();
  };
  /* one stop on or back. The scroll ends at the all-projects page. */
  const move = (way) => {
    const away = subject !== journey; /* leaving a photo comes back to the stop */
    if (away || lost) { fly(stop, way); return; }
    if (way > 0 && stop === FRONT) { if (!flying()) showIndex(true); return; }
    fly(way < 0 && stop === 0 ? FRONT : stop + way, way);
  };
  const toJourney = () => {
    asked = 'journey';
    if (subject !== journey) choose(journey, sayStop());
  };

  /* resolves to true once pictures arrive; says why when they do not */
  const openCamera = async (still) => {
    if (stream) return true;
    if (!navigator.mediaDevices?.getUserMedia) { say('No camera here. Use a photo.'); return false; }
    say('Allow the camera.');
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      if (!open || paused || !still()) { got.getTracks().forEach((t) => t.stop()); return false; }
      stream = got;
      video.srcObject = got;
      await video.play();
      return true;
    } catch (error) {
      stopCamera();
      say(error?.name === 'NotAllowedError'
        ? 'Camera blocked. Allow it in the address bar, or use a photo.'
        : 'No camera found. Use a photo.');
      return false;
    }
  };
  const useCamera = async () => {
    if (wall) stopCamera();
    if (await openCamera(() => asked === 'camera')) choose(cameraSubject(), HINT.camera);
  };
  /* Prism's button: the room moves the light. Nothing is recorded. */
  let mic = null;
  const stopMic = () => {
    if (!mic) return;
    mic.stream.getTracks().forEach((t) => t.stop());
    mic.ctx.close();
    mic = null;
    STOPS.find((s) => s.key === 'prism').dial.ear.clear();
  };
  const listen = async (yes) => {
    if (!yes) { stopMic(); say(sayStop()); return; }
    const here = stop;
    const { dial } = STOPS[here];
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
      say('Allow the microphone.');
      const got = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!open || paused || stop !== here || subject !== journey || !dial.ear.has('mic')) { got.getTracks().forEach((t) => t.stop()); return; }
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const ear = ctx.createAnalyser();
      ear.fftSize = 512;
      ctx.createMediaStreamSource(got).connect(ear);
      mic = { stream: got, ctx, ear, bins: new Uint8Array(ear.frequencyBinCount), floor: 0.2 };
      say('Listening. Clap, talk, play something. Nothing is recorded.');
    } catch (error) {
      dial.ear.clear();
      markTour();
      say(error?.name === 'NotAllowedError' ? 'Microphone blocked. Allow it in the address bar.' : 'No microphone found.');
    }
  };
  const hear = () => {
    mic.ear.getByteFrequencyData(mic.bins);
    let sum = 0;
    for (let i = 1; i < 60; i++) sum += mic.bins[i];
    const loud = sum / 59 / 255;
    const rise = Math.max(0, loud - mic.floor);
    mic.floor += (loud - mic.floor) * (loud < mic.floor ? 0.1 : 0.01);
    heat = Math.max(heat, Math.min(1, rise * 2.2));
    thump = Math.max(thump, Math.min(1, rise * 3.2));
  };
  const watchWall = async (yes) => {
    if (!yes) { stopCamera(); say(sayStop()); markTour(); return; }
    const here = stop;
    const got = await openCamera(() => stop === here && subject === journey);
    if (got) { wall = true; say('That’s you. Nothing is uploaded.'); STOPS[here].dial.eye.add('camera'); }
    else if (stop === here) STOPS[here].dial.eye.clear();
    markTour();
  };

  const usePhoto = async (file) => {
    if (!file) return;
    showIndex(false);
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

  $('[data-subject-key]').addEventListener('click', () => { showIndex(false); asked = 'camera'; useCamera(); });

  /* ---------------- every project at once ---------------- */
  const panel = $('.boot__index');
  const opener = $('[data-splash-act="index"]');
  if (STOPS.length < 2) opener.remove();
  const list = panel.querySelector('ul');
  const lineOf = panel.querySelector('.boot__about');
  const point = (i) => {
    if (browse === i) return;
    browse = i;
    [...list.children].forEach((li, k) => li.firstChild.classList.toggle('is-on', k === i));
    lineOf.textContent = i ? STOPS[i].line : 'Where you came in.';
    if (!reduced && W) melt(160);
    redraw = true;
    wake();
  };
  STOPS.forEach(({ name, label: short, ink }, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = short || name;
    b.style.setProperty('--ink', legible(ink?.[0]));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') point(i); });
    b.addEventListener('focus', () => point(i));
    b.addEventListener('click', () => { showIndex(false); fly(i); });
    li.append(b);
    list.append(li);
  });
  const showIndex = (yes, cut) => {
    if (yes === !panel.hidden) return;
    panel.hidden = !yes;
    splash.classList.toggle('is-index', yes);
    if (yes) {
      groove?.open(null);
      point(stop);
      list.children[stop].firstChild.focus();
    } else {
      browse = null;
      opener.focus({ preventScroll: true });
      if (cut) refresh(); else melt(200);
      tune();
    }
  };
  opener.addEventListener('click', () => showIndex(true));
  panel.querySelector('[data-close]').addEventListener('click', () => showIndex(false));

  /* one gesture is one stop, however long a trackpad keeps coasting */
  const wheel = { at: 0, last: 0, sum: 0, spent: false };
  splash.addEventListener('wheel', (e) => {
    if (e.ctrlKey || STOPS.length < 2 || browse !== null) return;
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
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
    move(way);
  }, { passive: false });
  window.addEventListener('keydown', (e) => {
    if (open && !paused && !lost && (e.metaKey || e.ctrlKey) && e.key === 'k' && STOPS.length > 1 && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      showIndex(browse === null);
      return;
    }
    if (!open || paused || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea') || document.querySelector('dialog[open]')) return;
    if (browse !== null) {
      if (e.key === 'Escape') { showIndex(false); return; }
      const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!move) return;
      e.preventDefault();
      list.children[(browse + move + STOPS.length) % STOPS.length].firstChild.focus();
      return;
    }
    if (atKeys() && !e.repeat) {
      const note = 'asdfghjk'.indexOf(e.key.toLowerCase());
      if (note >= 0) { strike(note); return; }
    }
    if (/^[1-9]$/.test(e.key)) {
      const { kit = [], dial } = owner();
      const [group, value] = kit.flatMap((g) => optionsOf(g, dial).map(([, v]) => [g, v]))[e.key - 1] || [];
      if (group) press(group, value);
      return;
    }
    const way = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    move(way);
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
    heldOpen = false;
    endPrint();
    canvas.setPointerCapture(e.pointerId);
    const p = at(e);
    from = { ...p, x0: p.x, y0: p.y, id: e.pointerId, touch: e.pointerType === 'touch', began: e.timeStamp, still: true, since: performance.now() };
    travelled = 0;
    if (atKeys()) { strike(keyUnder(p.x)); from.still = false; } /* a key is played, not blasted */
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
    const a = from ? { x: from.x, y: from.y } : { x: to.x - e.movementX * scale, y: to.y - e.movementY * scale };
    const dx = to.x - a.x;
    const dy = to.y - a.y;
    const length = Math.hypot(dx, dy);
    if (!hover) {
      if (atKeys() && keyUnder(to.x) !== keyUnder(from.x)) strike(keyUnder(to.x));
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
    const playing = !hover && atKeys(); /* the keyboard holds still while it is played */
    const force = playing ? 0.12 : hover ? 0.35 : soft ? 0.4 : 1;
    const radius = (hover || soft ? 44 : 92) * scale;
    const steps = Math.ceil(length / (radius * 0.6));
    for (let s = 1; s <= steps; s++) {
      smear(a.x + (dx * s) / steps, a.y + (dy * s) / steps, (dx / steps) * force * 1.6, (dy / steps) * force * 1.6, radius);
    }
    if (!hover && from && !playing) subject?.model?.turn(dx / scale, dy / scale);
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
    // Only a deliberate vertical flick changes stops. Fast horizontal strokes
    // still turn the model, play the keys or tear the image.
    const dy = y - y0;
    if (finger && e.timeStamp - began < 330 && Math.abs(dy) > Math.max(56 * scale, Math.abs(x - x0) * 1.3)) {
      move(-Math.sign(dy));
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  /* one swipe across the picture, to show that it gives */
  const sweep = () => {
    const y0 = H * (0.32 + Math.random() * 0.2);
    let i = 0;
    const go = () => {
      if (!open || paused || reduced || i > 26) return;
      const x = W * (0.12 + (i / 26) * 0.76);
      smear(x, y0 + Math.sin(i / 4) * H * 0.05, 26 * scale, Math.cos(i / 3) * 9 * scale, 84 * scale);
      i += 1;
      wake();
      setTimeout(go, 22);
    };
    go();
  };

  /* ---------------- save and mend ---------------- */
  const mend = () => {
    hurt.fill(-1e6);
    lens = bench.dial.lens = 'off';
    shown = null;
    showTour();
    refresh();
  };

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

  /* the all-projects page steps aside first, without a melt */
  const onStage = (run) => () => { showIndex(false, true); requestAnimationFrame(() => requestAnimationFrame(run)); };
  const save = () => {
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
  };
  $('[data-splash-act="save"]').addEventListener('click', onStage(save));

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
        else say(`Recording. ${left}`);
      }
    };
    recorder.addEventListener('dataavailable', (e) => { if (e.data.size) parts.push(e.data); });
    recorder.addEventListener('stop', () => {
      film = null;
      say(sayStop());
      tracks.forEach((track) => track.stop());
      const type = format.split(';')[0];
      if (parts.length) handOver(new Blob(parts, { type }), `broken-by-me-s4rin.${type.slice(6)}`);
    });
    recorder.start();
    wake();
  };
  clip.addEventListener('click', onStage(() => { if (W && !film) record(); }));

  /* ---------------- life cycle ---------------- */
  window.addEventListener('portfolio:motion', (event) => {
    reduced = event.detail.reduced;
    if (reduced) {
      heldOpen = false;
      endPrint();
      flight.from = flight.to = stop;
      next = pressed = swap = null;
      loop = [];
      charge = thump = 0;
      lean.x = lean.tx = lean.y = lean.ty = 0;
      tune();
    }
    refresh();
  });
  window.addEventListener('sarin:splash', (e) => {
    open = e.detail.open;
    if (!open) {
      film?.stop();
      if (browse !== null) showIndex(false);
      if (wall) stopCamera();
      stopMic();
      if (stream) toJourney();
      worlds?.rest();
      groove?.open(null);
      loop = [];
      from = null;
      charge = 0;
      endPrint();
      quiet();
      return;
    }
    if (sizeStage()) clean = true;
    if (e.detail.subject === 'photo') file.click();
    if (e.detail.subject) opener.focus();
    refresh();
    tune();
    subject.arrive?.();
  });
  window.addEventListener('sarin:pause', (e) => {
    paused = e.detail;
    if (paused) stopMic();
    if (paused && wall) { stopCamera(); markTour(); }
    if (paused && stream) toJourney();
    if (paused) { film?.stop(); worlds?.rest(); quiet(); } else { redraw = true; wake(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  /* some iPhone browsers float their bar over the page and report no inset for
     it; the page is then nearly as tall as the screen */
  const clearBar = () => splash.classList.toggle('is-under',
    /iPhone/.test(navigator.userAgent) && !navigator.standalone && innerHeight > innerWidth && window.screen.height - innerHeight < 70);
  clearBar();
  const sizing = new ResizeObserver(() => {
    clearBar();
    if (open && (sizeStage() || subject?.frame)) refresh();
  });
  sizing.observe(canvas);
  sizing.observe(deck);

  /* the corner text decodes itself on the way in, and comes apart again when
     the stage is hit. A letter is swapped for one about as wide, so lines hold. */
  const bio = $('.boot__bio');
  const GLYPHS = [['iljtfr', "il1!|/:;[]tfr'"], ['mwMW', '#%&@WM'], ['ABCDEFGHIKLMNOPQRSTUVXYZ', 'XKZ#&$VNH'], ['', 'aeszxuonvck3795$?+=']];
  const letters = [];
  const walk = document.createTreeWalker(bio, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (node.data.trim()) letters.push({ node, line: node.parentElement, text: node.data, until: new Float64Array(node.data.length) });
  }
  let decoding = 0;
  const decode = () => {
    const now = performance.now();
    let left = false;
    for (const { node, text, until } of letters) {
      let out = '';
      for (let i = 0; i < text.length; i++) {
        if (until[i] <= now || !/[\w]/.test(text[i])) { out += text[i]; continue; }
        const [, set] = GLYPHS.find(([like]) => !like || like.includes(text[i]));
        out += set[Math.floor(Math.random() * set.length)];
        left = true;
      }
      if (node.data !== out) node.data = out;
    }
    bio.classList.toggle('is-torn', left);
    if (!left) { clearInterval(decoding); decoding = 0; }
  };
  /* share: how much of the text breaks. sweep: it comes back from left to right */
  const tear = (share, last, sweep, only) => {
    if (reduced || splash.classList.contains('is-away')) return;
    const now = performance.now();
    for (const { line, text, until } of letters) {
      if (only && line !== only) continue;
      for (let i = 0; i < text.length; i++) {
        if (Math.random() < share) until[i] = now + last * (sweep ? 0.25 + (0.75 * i) / text.length : Math.random());
      }
    }
    decoding ||= setInterval(decode, 45);
    decode();
  };
  window.addEventListener('sarin:hit', (e) => { if (e.detail.power >= 0.5) tear(Math.min(0.7, e.detail.power * 0.4), 700); });
  bio.addEventListener('pointerover', () => tear(0.5, 500));
  tear(1, 1300, true);

  canvas.addEventListener('webglcontextlost', () => {
    open = false;
    splash.classList.remove('has-stage');
  });

  sizeStage();
  subject = bareSubject();
  splash.dataset.subject = subject.kind;
  say(HINT.home);
  refresh();
  muse?.ready.then(() => { redraw = true; refresh(); }, () => {});
  if (window.sarinObjects) {
    modelOf(0);
    choose(journey, HINT.home);
    worlds?.load(0);
  } else {
    if (worlds) fly(1, 1);
    else if (!reduced) setTimeout(sweep, 900);
  }
})();
