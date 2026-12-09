/* ============================================================
   fx/shaders — raw webgl, hand-written glsl, no dependencies
   1. ether   — fixed full-viewport domain-warped field behind content,
                reacting to pointer, scroll, scroll velocity and section
   2. optic   — hover distortion on figures (rgb split + liquid displacement),
                one shared context that moves into whichever figure is hovered
   3. --sv    — scroll velocity on visible headings + window.FX.scroll
   4. wipe    — scan/dissolve pulse through the ether as each section enters
   ============================================================ */
(() => {
  const root = document.documentElement;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motionPreference.matches || root.dataset.motion === 'reduced';
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ease = (base, dt) => 1 - Math.pow(base, dt / 16.7);

  const FX = (window.FX = window.FX || {});
  const scrollState = (FX.scroll = { velocity: 0, progress: 0 });

  /* ---------------- gl helpers ---------------- */
  const compile = (gl, type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('[fx/shaders]', gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  };
  const program = (gl, vs, fs) => {
    const v = compile(gl, gl.VERTEX_SHADER, vs);
    const f = compile(gl, gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    const p = gl.createProgram();
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('[fx/shaders]', gl.getProgramInfoLog(p));
      return null;
    }
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      u[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { p, u };
  };
  const quad = (gl) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  };
  const ctxOpts = {
    alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance'
  };
  const getGL = (c) => {
    try {
      return c.getContext('webgl', ctxOpts) || c.getContext('experimental-webgl', ctxOpts);
    } catch {
      return null;
    }
  };

  const VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
             mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}`;

  /* ============================================================
     1 + 4. ETHER — background field with section wipe
     ============================================================ */
  const ETHER_FS = (oct, deriv) => `${deriv ? '#extension GL_OES_standard_derivatives : enable\n#define DERIV 1' : ''}
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseAmt;
uniform float uVel;
uniform float uY;
uniform float uMode;
uniform float uPulse;
uniform float uPulseDir;
uniform float uSeed;
uniform vec4 uAudio;
${NOISE}
const mat2 ROT = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < ${oct}; i++){ s += a * vnoise(p); p = ROT * p; a *= 0.5; }
  return s;
}
const vec3 VOID = vec3(0.027, 0.027, 0.039);
const vec3 VIO  = vec3(0.663, 0.612, 1.0);
const vec3 CY   = vec3(0.435, 0.914, 1.0);
const vec3 BL   = vec3(1.0, 0.180, 0.388);
const vec3 AC   = vec3(0.788, 1.0, 0.369);
const vec3 BONE = vec3(0.925, 0.906, 0.867);

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  float t = uTime;
  float w0 = max(0.0, 1.0 - abs(uMode));
  float w1 = max(0.0, 1.0 - abs(uMode - 1.0));
  float w2 = max(0.0, 1.0 - abs(uMode - 2.0));
  float w3 = max(0.0, 1.0 - abs(uMode - 3.0));
  float w4 = max(0.0, 1.0 - abs(uMode - 4.0));
  float w5 = max(0.0, 1.0 - abs(uMode - 5.0));
  float w6 = max(0.0, 1.0 - abs(uMode - 6.0));
  float av = abs(uVel);

  vec2 p = (uv - 0.5) * vec2(asp, 1.0);
  p *= 1.0 - uAudio.x * 0.11;
  p.x += sin(p.y * 8.0 - t * 0.7) * uAudio.y * 0.07;

  /* scroll velocity: shear horizontal slices, stretch along the scroll axis */
  float slice = floor(uv.y * 56.0);
  float tk = floor(t * 18.0);
  float tearOn = step(1.0 - av * 0.85, h21(vec2(slice * 0.37, tk + 3.0)));
  p.x += (h21(vec2(slice, tk)) - 0.5) * tearOn * av * 0.22;
  p.y *= 1.0 - av * 0.32;

  /* section wipe: a scan front crossing the screen */
  float sp = 1.0 - uPulse;
  float env = uPulse > 0.0 ? sin(3.14159 * clamp(sp * 1.15, 0.0, 1.0)) : 0.0;
  float yy = uPulseDir > 0.0 ? 1.0 - uv.y : uv.y;
  float pd = yy - (sp * 1.3 - 0.15);
  float front = exp(-abs(pd) * 34.0) * env;
  p.x += (h21(vec2(slice, uSeed)) - 0.5) * front * 0.12;

  p.y += uY;

  /* phantasm: block datamosh — cells carry displaced pieces of the field */
  vec2 cell = floor(uv * vec2(18.0 * asp / 1.6, 11.0));
  float bk = floor(t * 4.0);
  float hb = h21(cell + bk * 1.7);
  float moshOn = step(0.8, hb) * w4;
  p += (vec2(h21(cell * 1.3 + bk), h21(cell * 2.1 - bk)) - 0.5) * moshOn * 0.3;

  /* pointer: a soft lens that pulls the field and lights the veins */
  vec2 m = (uMouse - 0.5) * vec2(asp, 1.0);
  m.y += uY;
  vec2 dm = p - m;
  float md2 = dot(dm, dm);
  float lens = exp(-md2 * 12.0) * uMouseAmt;
  p -= dm * lens * 0.2;

  /* domain-warped fbm */
  float ts = t * 0.035;
  vec2 s = p * 1.35;
  vec2 q = vec2(fbm(s + vec2(0.0, ts)), fbm(s + vec2(5.2, 1.3) - ts));
  vec2 r = vec2(fbm(s + 3.2 * q + vec2(1.7, 9.2) + ts * 1.6),
                fbm(s + 3.2 * q + vec2(8.3, 2.8) - ts * 1.3));
  float f = fbm(s + 2.6 * r + vec2(uVel * 0.5, 0.0));
  float lq = length(q), lr = length(r);

  vec3 iri = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + f * 1.4 + r.x * 0.8 + t * 0.015));
  vec3 tint = mix(VIO, CY, smoothstep(0.35, 0.85, r.y));
  tint = mix(tint, iri, 0.22 + 0.4 * w1);

  /* body: the veil itself, near-black */
  float body = smoothstep(0.32, 0.95, f);
  vec3 col = VOID + tint * body * body * (0.065 + 0.03 * w1 - 0.035 * w5 + 0.02 * w6 + 0.07 * uAudio.w);

  /* veins: a single iso-line of the warped field; velocity splits it into rgb */
  float vf = f - 0.53 + (lr - 0.6) * 0.18;
#ifdef DERIV
  float fw = clamp(fwidth(vf), 1e-4, 0.006) * (1.3 + av * 2.0);
#else
  float fw = 0.006 * (1.0 + av * 2.0);
#endif
  /* crisp filament + a soft halo around it */
  float vein  = exp(-abs(vf) / fw) + exp(-abs(vf) / (fw * 7.0)) * 0.22;
  float vs = uVel * 0.03;
  float veinR = exp(-abs(vf + vs) / fw) + exp(-abs(vf + vs) / (fw * 7.0)) * 0.22;
  float veinB = exp(-abs(vf - vs) / fw) + exp(-abs(vf - vs) / (fw * 7.0)) * 0.22;
  float vmask = smoothstep(0.25, 0.8, lq);
  float vI = (0.2 + lens * 0.4 + 0.1 * w1 - 0.08 * w5 - 0.1 * w2 + 0.22 * uAudio.z) * vmask;
  col += tint * vein * vI;
  col += (BL * max(veinR - vein, 0.0) + CY * max(veinB - vein, 0.0)) * vmask * av * 0.9;
  col += tint * lens * body * 0.05;

  /* 0 hero — aurora curtains up top */
  if (w0 > 0.001){
    float ax = p.x * 1.1 + r.x * 1.4;
    float cur = fbm(vec2(ax * 2.0, ts * 3.0));
    float band = exp(-pow((uv.y - 0.74 - (cur - 0.5) * 0.4) * 3.6, 2.0));
    float rays = 0.55 + 0.45 * sin(ax * 24.0 + cur * 9.0 + t * 0.2);
    col += mix(VIO, CY, cur) * band * rays * 0.11 * w0;
  }

  /* 3 artifacts — a warped measuring grid that surfaces in patches + scan */
  if (w3 > 0.001){
    vec2 gp = p * 14.0 + r * 0.9;
    vec2 gl = abs(fract(gp) - 0.5);
    float grid = smoothstep(0.465, 0.5, max(gl.x, gl.y));
    float dots = smoothstep(0.42, 0.5, min(gl.x, gl.y) + 0.06) ;
    float patchm = smoothstep(0.5, 0.75, f);
    float sy = 1.0 - fract(t * 0.07);
    float scan = exp(-abs(uv.y - sy) * 26.0);
    col += CY * grid * (patchm * 0.05 + scan * 0.18) * w3;
    col += CY * scan * 0.025 * w3;
    col += VIO * dots * patchm * 0.05 * w3;
  }

  /* 4 phantasm — hot blocks */
  if (w4 > 0.001){
    float hot = step(0.94, hb);
    col += mix(BL, AC, h21(cell + 9.0)) * hot * 0.035 * w4;
    col += CY * moshOn * vein * 0.15;
    float rowg = step(0.97, h21(vec2(floor(uv.y * 140.0), bk)));
    col += BONE * rowg * 0.03 * w4;
  }

  /* 5 doctrine — slow horizontal veils of bone */
  if (w5 > 0.001){
    float veil = fbm(vec2(p.x * 0.6 + r.x, p.y * 3.2 + ts * 2.0));
    col += BONE * pow(veil, 3.0) * 0.06 * w5;
  }

  /* 6 uplink — the channel glows */
  if (w6 > 0.001){
    vec2 gc = (uv - vec2(0.5, 0.42)) * vec2(asp, 1.0);
    float gd = length(gc);
    float breath = 0.8 + 0.2 * sin(t * 1.2);
    float glow = exp(-gd * 2.4) * breath;
    float a = atan(gc.y, gc.x);
    float rays = pow(0.5 + 0.5 * sin(a * 13.0 + f * 7.0 + t * 0.25), 6.0) * exp(-gd * 2.2);
    vec3 hotc = mix(VIO, BL, 0.25 + 0.25 * sin(t * 0.4 + f * 4.0));
    col += hotc * (glow * 0.13 + rays * 0.06) * w6;
    col += tint * vein * exp(-gd * 1.2) * 0.22 * w6;
  }

  /* 2 interlude — the image covers most of it; keep the field quiet */
  col = mix(col, VOID + (col - VOID) * 0.45, w2);

  /* section wipe: bright front, pixel dissolve in its wake */
  if (env > 0.0){
    float behind = step(pd, 0.0) * exp(pd * 5.0);
    vec2 dc = floor(uv * vec2(asp * 72.0, 72.0));
    float dis = step(h21(dc + uSeed), behind * 0.7) * step(0.6, h21(dc * 0.7 + uSeed + 1.0));
    col += CY * front * 0.24 + BONE * pow(front, 6.0) * 0.16;
    col += mix(VIO, CY, h21(dc)) * dis * 0.07 * env;
    col += tint * vein * behind * 0.25 * env;
  }

  col = min(col, vec3(0.42));
  col += (h21(gl_FragCoord.xy + fract(t) * 17.0) - 0.5) / 128.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  /* ============================================================
     2. OPTIC — image hover distortion
     ============================================================ */
  const OPTIC_FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uBox;
uniform vec2 uImg;
uniform vec2 uMouse;
uniform vec2 uMv;
uniform float uAmt;
uniform float uTime;
uniform float uZoom;
${NOISE}
vec2 cover(vec2 uv){
  float s = max(uBox.x / uImg.x, uBox.y / uImg.y);
  vec2 size = uImg * s;
  vec2 px = (uv * uBox - (uBox - size) * 0.5) / size;
  return clamp((px - 0.5) / uZoom + 0.5, 0.0, 1.0);
}
void main(){
  vec2 uv = vUv;
  float asp = uBox.x / uBox.y;
  float t = uTime;
  vec2 d = (uv - uMouse) * vec2(asp, 1.0);
  float dl = length(d);
  float fall = exp(-dl * dl * 9.0);
  vec2 nd = d / max(dl, 1e-3);

  vec2 flow = vec2(vnoise(uv * 4.0 + vec2(t * 0.5, 0.0)),
                   vnoise(uv * 4.0 + vec2(3.1, t * 0.45))) - 0.5;
  float ripple = sin(dl * 46.0 - t * 7.0) * exp(-dl * 4.5);
  vec2 disp = flow * 0.03 * uAmt
            + nd * ripple * 0.011 * uAmt
            - nd * fall * 0.035 * uAmt
            + uMv * fall * 0.9;

  float row = floor(uv.y * 38.0);
  float tk = floor(t * 11.0);
  float g = step(0.88, h21(vec2(row, tk))) * uAmt * (0.35 + fall);
  disp.x += (h21(vec2(row * 0.7, tk)) - 0.5) * 0.07 * g;

  vec2 dir = normalize(uMv * 30.0 + nd * 0.6 + vec2(1.0, 0.0) * 0.2);
  float split = (0.003 + 0.018 * fall + min(length(uMv), 0.03) * 0.9 + g * 0.02) * uAmt;
  vec2 uvs = uv + disp;
  float cr = texture2D(uTex, cover(uvs + dir * split)).r;
  vec3 cg = texture2D(uTex, cover(uvs)).rgb;
  float cb = texture2D(uTex, cover(uvs - dir * split)).b;
  vec3 col = vec3(cr, cg.g, cb);

  float scan = exp(-abs(uv.y - uMouse.y) * 90.0) * 0.16 * uAmt;
  col += vec3(0.435, 0.914, 1.0) * scan * (0.4 + fall);
  col += vec3(0.663, 0.612, 1.0) * 0.1 * (1.0 - cg.g) * fall * uAmt;
  float lines = 0.94 + 0.06 * sin(uv.y * uBox.y * 1.6);
  col *= mix(1.0, lines, uAmt);
  gl_FragColor = vec4(col, 1.0);
}`;

  /* ============================================================
     scroll state + sections
     ============================================================ */
  const sectionSel = ['.hero', '#transmission', '#interlude', '#artifacts', '#phantasm', '#doctrine', '#uplink'];
  const sectionEls = sectionSel.map((s) => document.querySelector(s));
  let tops = sectionEls.map(() => 0);
  const theatres = [sectionEls[2], document.getElementById('signal-descent')];
  let theatreBounds = [];
  let maxScroll = 1;
  let vh = window.innerHeight;
  let vw = window.innerWidth;

  const measure = () => {
    vh = window.innerHeight;
    vw = window.innerWidth;
    const y = window.scrollY;
    tops = sectionEls.map((el) => (el ? el.getBoundingClientRect().top + y : Infinity));
    theatreBounds = theatres.filter(Boolean).map((el) => {
      const r = el.getBoundingClientRect();
      return [r.top + y, r.bottom + y];
    });
    maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
  };
  measure();
  window.addEventListener('resize', () => { measure(); sizeEther(); }, { passive: true });
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(document.body);

  const sectionAt = (y) => {
    const line = y + vh * 0.55;
    let idx = 0;
    for (let i = 0; i < tops.length; i++) if (tops[i] <= line) idx = i;
    return idx;
  };

  let lastScrollY = window.scrollY;
  let sv = 0;
  let svShown = 0;
  const speedTargets = document.querySelectorAll('.display, .case__title, .uplink__chan, .doc__col h3, .ph__line, .index__title, .sec-head, .uplink__eyebrow');
  const visibleSpeedTargets = new Set();
  function showVelocity(el, velocity) {
    el.style.setProperty('--sv', velocity.toFixed(3));
    el.style.setProperty('--sva', Math.abs(velocity).toFixed(3));
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) {
          visibleSpeedTargets.add(target);
          showVelocity(target, svShown);
        } else {
          visibleSpeedTargets.delete(target);
        }
      }
    });
    for (const el of speedTargets) observer.observe(el);
  } else {
    for (const el of speedTargets) visibleSpeedTargets.add(el);
  }
  let lastActivity = performance.now();
  let curSection = sectionAt(lastScrollY);
  let mode = curSection;
  let pulse = 0;
  let pulseDir = 1;
  let pulseSeed = 0;

  const enterSection = (idx, dir) => {
    const el = sectionEls[idx];
    if (!el || reduced()) return;
    if (el.classList.contains('sec')) {
      pulse = 1;
      pulseDir = dir;
      pulseSeed = Math.random() * 100;
      el.classList.remove('fx-enter');
      void el.offsetWidth;
      el.classList.add('fx-enter');
      window.clearTimeout(el.__fxT);
      el.__fxT = window.setTimeout(() => el.classList.remove('fx-enter'), 1600);
    }
  };

  /* pointer */
  let pmx = 0.5;
  let pmy = 0.5;
  let smx = 0.5;
  let smy = 0.5;
  let mouseAmt = 0;
  let mouseIn = false;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    pmx = e.clientX / vw;
    pmy = 1 - e.clientY / vh;
    mouseIn = true;
    lastActivity = performance.now();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouseIn = false; }, { passive: true });
  window.addEventListener('blur', () => { mouseIn = false; });
  window.addEventListener('scroll', () => { lastActivity = performance.now(); }, { passive: true });

  /* ============================================================
     ether setup
     ============================================================ */
  let ether = null;
  const etherCanvas = document.createElement('canvas');
  etherCanvas.className = 'fx-ether';
  etherCanvas.setAttribute('aria-hidden', 'true');
  const egl = getGL(etherCanvas);
  if (egl) {
    const deriv = !!egl.getExtension('OES_standard_derivatives');
    const prog = program(egl, VS, ETHER_FS(fine ? 5 : 4, deriv));
    if (prog) {
      document.body.insertBefore(etherCanvas, document.body.firstChild);
      egl.useProgram(prog.p);
      quad(egl);
      ether = { gl: egl, u: prog.u, w: 0, h: 0 };
      root.classList.add('fx-ether-on');
      etherCanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ether = null; etherCanvas.remove(); root.classList.remove('fx-ether-on'); });
    }
  }

  function sizeEther() {
    if (!ether) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const scale = fine ? 0.50 : 0.38;
    const w = Math.max(2, Math.round(vw * dpr * scale));
    const h = Math.max(2, Math.round(vh * dpr * scale));
    if (w !== ether.w || h !== ether.h) {
      etherCanvas.width = w;
      etherCanvas.height = h;
      ether.w = w;
      ether.h = h;
      ether.gl.viewport(0, 0, w, h);
    }
    if (reduced()) drawEther(12.0);
  }

  function drawEther(time) {
    const { gl, u } = ether;
    gl.uniform2f(u.uRes, ether.w, ether.h);
    gl.uniform1f(u.uTime, time);
    gl.uniform2f(u.uMouse, smx, smy);
    gl.uniform1f(u.uMouseAmt, mouseAmt);
    gl.uniform1f(u.uVel, sv);
    gl.uniform1f(u.uY, (window.scrollY / vh) * 0.32);
    gl.uniform1f(u.uMode, mode);
    gl.uniform1f(u.uPulse, pulse);
    gl.uniform1f(u.uPulseDir, pulseDir);
    gl.uniform1f(u.uSeed, pulseSeed);
    const signal = window.portfolioAudioSignal;
    if (signal?.active && !reduced()) gl.uniform4f(u.uAudio, signal.bass, signal.mid, signal.treble, signal.beat);
    else gl.uniform4f(u.uAudio, 0, 0, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  if (ether) {
    sizeEther();
    requestAnimationFrame(() => etherCanvas.classList.add('is-on'));
  }

  /* ============================================================
     optic setup — one context, carried into the hovered figure
     ============================================================ */
  let optic = null;
  if (fine) {
    const hosts = Array.from(document.querySelectorAll('.case__media, .panel, .pair figure'))
      .map((fig) => ({ fig, img: fig.querySelector('img') }))
      .filter((h) => h.img);
    if (hosts.length) {
      const canvas = document.createElement('canvas');
      canvas.className = 'fx-optic';
      canvas.setAttribute('aria-hidden', 'true');
      let gl = null;
      let prog = null;
      const textures = new Map();
      let tainted = false;

      const ensureGL = () => {
        if (gl || tainted) return !!gl;
        gl = getGL(canvas);
        if (!gl) { tainted = true; return false; }
        prog = program(gl, VS, OPTIC_FS);
        if (!prog) { tainted = true; gl = null; return false; }
        gl.useProgram(prog.p);
        quad(gl);
        gl.uniform1i(prog.u.uTex, 0);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); tainted = true; gl = null; canvas.remove(); });
        return true;
      };

      const texFor = (img) => {
        if (textures.has(img)) return textures.get(img);
        if (!img.complete || !img.naturalWidth || !ensureGL()) return null;
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        } catch {
          /* cross-origin (e.g. file://) — no pixels for us; stay out of the way */
          gl.deleteTexture(tex);
          tainted = true;
          return null;
        }
        const entry = { tex, w: img.naturalWidth, h: img.naturalHeight };
        textures.set(img, entry);
        return entry;
      };

      /* pre-upload textures as figures approach the viewport */
      if ('IntersectionObserver' in window) {
        const idle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 60));
        const io = new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            const img = en.target.querySelector('img');
            const go = () => idle(() => texFor(img));
            if (img.complete && img.naturalWidth) go();
            else img.addEventListener('load', go, { once: true });
            io.unobserve(en.target);
          });
        }, { rootMargin: '300px 0px' });
        hosts.forEach((h) => io.observe(h.fig));
      }

      optic = {
        canvas,
        host: null,
        target: 0,
        amt: 0,
        mx: 0.5, my: 0.5, smx: 0.5, smy: 0.5, mvx: 0, mvy: 0,
        zoom: 0,
        cw: 0, ch: 0,
        texFor,
        gl: () => gl,
        prog: () => prog
      };

      const place = (h) => {
        const { img } = h;
        const w = img.offsetWidth;
        const hh = img.offsetHeight;
        canvas.style.left = `${img.offsetLeft}px`;
        canvas.style.top = `${img.offsetTop}px`;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${hh}px`;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const cw = Math.max(2, Math.round(w * dpr));
        const ch = Math.max(2, Math.round(hh * dpr));
        if (cw !== optic.cw || ch !== optic.ch) {
          canvas.width = cw;
          canvas.height = ch;
          optic.cw = cw;
          optic.ch = ch;
        }
        optic.bw = w;
        optic.bh = hh;
      };

      const local = (h, e) => {
        const r = h.img.getBoundingClientRect();
        return [clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1), clamp(1 - (e.clientY - r.top) / Math.max(1, r.height), 0, 1)];
      };

      hosts.forEach((h) => {
        h.fig.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'mouse' || tainted) return;
          if (!texFor(h.img)) return;
          if (optic.host !== h) {
            optic.host = h;
            optic.amt = 0;
            optic.zoom = 0;
            h.img.after(canvas);
            const [x, y] = local(h, e);
            optic.mx = optic.smx = x;
            optic.my = optic.smy = y;
          }
          place(h);
          optic.target = 1;
          h.fig.classList.add('fx-optic-host');
        });
        h.fig.addEventListener('pointermove', (e) => {
          if (optic.host !== h) return;
          const [x, y] = local(h, e);
          optic.mx = x;
          optic.my = y;
        });
        h.fig.addEventListener('pointerleave', () => {
          if (optic.host === h) optic.target = 0;
        });
      });
      window.addEventListener('resize', () => { if (optic.host) place(optic.host); }, { passive: true });
    }
  }

  const drawOptic = (time, dt) => {
    const o = optic;
    if (!o || !o.host) return;
    const gl = o.gl();
    const prog = o.prog();
    if (!gl || !prog) return;
    const k = ease(o.target ? 0.9 : 0.86, dt);
    o.amt += (o.target - o.amt) * k;
    const isCase = o.host.fig.classList.contains('case__media');
    o.zoom += ((isCase ? o.target : 0) - o.zoom) * ease(0.95, dt);
    const px = o.smx;
    const py = o.smy;
    const mk = ease(0.78, dt);
    o.smx += (o.mx - o.smx) * mk;
    o.smy += (o.my - o.smy) * mk;
    o.mvx += ((o.smx - px) - o.mvx) * ease(0.7, dt);
    o.mvy += ((o.smy - py) - o.mvy) * ease(0.7, dt);

    if (!o.target && o.amt < 0.004) {
      o.host.fig.classList.remove('fx-optic-host');
      o.canvas.style.opacity = '0';
      o.canvas.remove();
      o.host = null;
      o.amt = 0;
      return;
    }
    const entry = o.texFor(o.host.img);
    if (!entry) return;
    o.canvas.style.opacity = String(clamp(o.amt * 2.4, 0, 1));
    gl.viewport(0, 0, o.cw, o.ch);
    gl.bindTexture(gl.TEXTURE_2D, entry.tex);
    const u = prog.u;
    gl.uniform2f(u.uBox, o.bw, o.bh);
    gl.uniform2f(u.uImg, entry.w, entry.h);
    gl.uniform2f(u.uMouse, o.smx, o.smy);
    gl.uniform2f(u.uMv, clamp(o.mvx, -0.05, 0.05), clamp(o.mvy, -0.05, 0.05));
    gl.uniform1f(u.uAmt, o.amt);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uZoom, 1 + 0.03 * o.zoom);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /* ============================================================
     one loop
     ============================================================ */
  let raf = 0;
  let last = performance.now();
  let lastEther = -Infinity;
  let channelOpen = false;
  const t0 = last;

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(64, Math.max(1, now - last));
    last = now;

    /* scroll velocity */
    const y = window.scrollY;
    const raw = ((y - lastScrollY) / dt) * 16.7;
    lastScrollY = y;
    const target = clamp(raw / 70, -1, 1);
    sv += (target - sv) * ease(target === 0 ? 0.88 : 0.75, dt);
    if (Math.abs(sv) < 0.002) sv = 0;
    const progress = clamp(y / maxScroll, 0, 1);
    scrollState.velocity = sv;
    scrollState.progress = progress;
    if (Math.abs(sv - svShown) > 0.004 || (sv === 0 && svShown !== 0)) {
      svShown = sv;
      for (const el of visibleSpeedTargets) showVelocity(el, sv);
    }

    /* section */
    const idx = sectionAt(y);
    if (idx !== curSection) {
      const dir = idx > curSection ? 1 : -1;
      curSection = idx;
      enterSection(idx, dir);
    }
    mode += (curSection - mode) * ease(0.94, dt);
    if (pulse > 0) pulse = Math.max(0, pulse - dt / 1250);

    /* pointer */
    const mk = ease(0.92, dt);
    smx += (pmx - smx) * mk;
    smy += (pmy - smy) * mk;
    mouseAmt += ((mouseIn ? 1 : 0) - mouseAmt) * ease(0.96, dt);

    const time = (now - t0) / 1000;

    if (ether && !channelOpen) {
      // The sticky interlude and descent already fill the viewport.
      const covered = theatreBounds.some(([top, bottom]) => y >= top && y + vh <= bottom);
      const idle = now - lastActivity > 1600 && pulse === 0;
      const interval = idle ? 82 : fine ? 39 : 48;
      if (!covered && now - lastEther >= interval) {
        drawEther(time);
        lastEther = now;
      }
    }
    if (!channelOpen) drawOptic(time, dt);

    if (!document.hidden) raf = requestAnimationFrame(frame);
  };

  function syncMotion() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (document.hidden) return;
    if (reduced()) {
      mouseAmt = sv = pulse = 0;
      svShown = 0;
      for (const el of speedTargets) showVelocity(el, 0);
      if (ether) drawEther(12.0);
    } else {
      last = performance.now();
      lastScrollY = window.scrollY;
      raf = requestAnimationFrame(frame);
    }
  }
  window.addEventListener('portfolio:motion', syncMotion);
  window.addEventListener('portfolio:channel', () => {
    channelOpen = !!document.querySelector('.room[open], .carrier[open]');
  });
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();
})();
