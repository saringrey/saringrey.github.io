/* Signal descent — a pinned WebGL2 sequence between the interlude and /02.
   The camera drops into a valley built from live code that streams
   right-to-left, while two scanned models — an
   organelle and a cyberdeck — rush the lens and detonate into shards. A
   feedback post pass adds datamosh smear, row tears and terminal-loss bands.

   Contract:
   - One canvas, one rAF loop. The loop only runs while the section is on
     screen, the tab is visible and motion is on.
   - Everything is decorative (aria-hidden). No-JS / no-WebGL2: the mount stays
     display:none. Reduced motion: one still frame, no pin, no loop.
   - Progress is native scrollY; nothing here intercepts input. */
(() => {
  const root = document.documentElement;
  const mount = document.getElementById('signal-descent');
  if (!mount || !('IntersectionObserver' in window)) return;

  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const isReduced = () => system.matches || root.dataset.motion === 'reduced';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const ASSETS = 'assets/descent/';

  /* ---------------- DOM ---------------- */
  const stage = document.createElement('div');
  stage.className = 'descent__stage';
  const canvas = document.createElement('canvas');
  canvas.className = 'descent__gl';
  const hud = document.createElement('div');
  hud.className = 'descent__hud';
  hud.innerHTML = `
    <p class="descent__kicker"><span>signal_05</span>&nbsp;&nbsp;descent / live code</p>
    <div class="descent__cap"><span class="descent__cap-id"></span><span class="descent__cap-text"></span></div>
    <ol class="descent__term"></ol>
    <p class="descent__loss" data-text="signal lost">signal lost</p>
    <div class="descent__meter">
      <span class="descent__count">fr 000000</span>
      <span class="descent__bar"><i></i></span>
      <span class="descent__depth">depth 0000m</span>
    </div>
    <span class="descent__reticle"></span>`;
  stage.append(canvas, hud);
  mount.append(stage);

  const capId = hud.querySelector('.descent__cap-id');
  const capText = hud.querySelector('.descent__cap-text');
  const term = hud.querySelector('.descent__term');
  const count = hud.querySelector('.descent__count');
  const depth = hud.querySelector('.descent__depth');

  /* ---------------- GL setup ---------------- */
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) { stage.remove(); return; }

  const HASH = `
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float hash1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
    float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

  const VALLEY = `
    const float W = 7.;
    float valley(float z){ float a = max(0., abs(z) - W); return pow(a, 1.38) * 0.34 * (z > 0. ? 0.45 : 1.); }`;

  const terrainVS = `#version 300 es
    precision highp float;
    in vec2 aXZ;
    uniform mat4 uVP; uniform float uOff, uTime, uWarp, uCollapse;
    out vec3 vW; out vec2 vUV; out float vWall;
    ${HASH}
    ${VALLEY}
    void main(){
      float x = aXZ.x, z = aXZ.y, wx = x + uOff;
      float wall = smoothstep(W, W + 7., abs(z));
      float y = valley(z);
      y += (vnoise(vec2(wx * 0.07, z * 0.11)) - 0.5) * 4.2 * wall;
      float terr = step(0.9, hash(vec2(floor(wx * 0.2), floor(uTime * 2.5))));
      y += terr * wall * 1.6 * uWarp;
      y -= uCollapse * (6. + vnoise(vec2(wx * 0.3, z * 0.3)) * 18.) * wall;
      vW = vec3(x, y, z);
      vUV = vec2(wx, z + sign(z) * y * 0.85);
      vWall = wall;
      gl_Position = uVP * vec4(x, y, z, 1.);
    }`;

  const terrainFS = `#version 300 es
    precision highp float;
    in vec3 vW; in vec2 vUV; in float vWall;
    uniform sampler2D uCode; uniform float uTime, uDecay, uFade; uniform vec3 uCam;
    out vec4 o;
    ${HASH}
    void main(){
      vec2 tile = vec2(17., 7.8);
      vec2 q = vUV / tile;
      vec2 cell = floor(q);
      vec2 f = fract(q);
      float line = floor(f.y * 9.);
      float tq = floor(uTime * 7.);
      float rowGlitch = step(0.94 - uDecay * 0.3, hash(vec2(line + cell.y * 17. + cell.x * 3.1, tq)));
      f.x = fract(f.x + hash(cell) * 0.41 + rowGlitch * (hash(vec2(line, tq + 3.)) - 0.5) * 0.35);

      // live typing: each tile types its program line by line, then holds
      float rev = fract(uTime * 0.035 + hash(cell + 3.1)) * 1.5;
      float typed = rev * 9. - line;
      float shown = typed >= 1. ? 1. : (typed > 0. ? step(f.x, typed) : 0.);
      float cursor = (typed > 0. && typed < 1. && abs(f.x - typed) < 0.007) ? 1. : 0.;

      float m = texture(uCode, f).r * shown;

      // glyph-cell decay: dropouts and solid blocks
      vec2 gc = floor(f * vec2(62., 9.));
      float gh = hash(gc + cell * 13.7 + floor(uTime * 2.) * 0.71);
      float dropout = step(1. - uDecay * 0.45, gh);
      float block = step(1. - uDecay * 0.08, hash(gc * 1.7 + cell + floor(uTime * 5.)));
      m = mix(m, 0., dropout);
      m = max(m, block * 0.85 * shown);

      vec3 bone = vec3(0.93, 0.9, 0.86), violet = vec3(0.66, 0.61, 1.), cyan = vec3(0.43, 0.91, 1.);
      float head = exp(-abs(fract((vUV.x - uTime * 9.) / 70.) - 0.5) * 30.);
      vec3 ink = mix(violet, bone, smoothstep(2., 18., vW.y));
      ink = mix(ink, cyan, head * 0.8);

      // tron grid
      vec2 gp = vec2(vUV.x, vW.z) * 0.5;
      vec2 gw = abs(fract(gp - 0.5) - 0.5) / max(fwidth(gp), 1e-4);
      float grid = 1. - min(min(gw.x, gw.y), 1.);
      float floorMask = 1. - vWall;

      vec3 col = vec3(0.018, 0.016, 0.035) + violet * 0.035 * vWall;
      col += ink * m * (0.95 + head * 0.9);
      col += cyan * cursor * 1.4;
      col += mix(violet, cyan, floorMask) * grid * (0.22 + 0.5 * floorMask + head * 0.6);

      float d = length(vW - uCam);
      float fog = exp(-d * 0.028);
      vec3 sky = mix(vec3(0.027, 0.027, 0.04), violet * 0.16, smoothstep(10., -2., vW.y) * 0.6);
      col = mix(sky, col, fog);
      o = vec4(col * uFade, 1.);
    }`;

  const modelVS = `#version 300 es
    precision highp float;
    in vec4 aPos; in vec3 aCen; in vec3 aNrm; in vec3 aCol;
    uniform mat4 uVP, uM; uniform float uExplode, uTime, uSnap, uSlice;
    out vec3 vN; out vec3 vC; out vec3 vWP; out vec3 vBC; out float vE;
    ${HASH}
    mat3 rotAxis(vec3 a, float t){ float s = sin(t), c = cos(t), k = 1. - c;
      return mat3(c + a.x*a.x*k, a.y*a.x*k + a.z*s, a.z*a.x*k - a.y*s,
                  a.x*a.y*k - a.z*s, c + a.y*a.y*k, a.z*a.y*k + a.x*s,
                  a.x*a.z*k + a.y*s, a.y*a.z*k - a.x*s, c + a.z*a.z*k); }
    void main(){
      float r = aPos.w;
      vec3 c = aCen;
      float e = clamp(uExplode * 1.35 - r * 0.35, 0., 1.);
      e = e * e * (3. - 2. * e);
      vec3 rnd = vec3(hash1(r * 31.7), hash1(r * 57.1), hash1(r * 83.3)) - 0.5;
      vec3 dir = normalize(aNrm * 0.9 + normalize(c + 1e-4) * 1.1 + rnd * 1.4);
      mat3 R = rotAxis(normalize(rnd + 1e-3), e * (4. + r * 10.));
      vec3 lp = R * ((aPos.xyz - c) * (1. - e * 0.55));
      vec3 p = c + dir * e * (1.6 + r * 5.5) + lp;
      vec4 wp = uM * vec4(p, 1.);
      float band = floor(wp.y * 2.6 + uTime * 1.7);
      wp.x += step(0.9, hash(vec2(band, floor(uTime * 11.)))) * (hash(vec2(band, 7.)) - 0.5) * uSlice;
      if (uSnap > 0.) wp.xyz = floor(wp.xyz * uSnap + 0.5) / uSnap;
      vN = normalize(mat3(uM) * (R * aNrm));
      vC = aCol; vWP = wp.xyz; vE = e;
      int id = gl_VertexID % 3;
      vBC = vec3(id == 0, id == 1, id == 2);
      gl_Position = uVP * wp;
    }`;

  const modelFS = `#version 300 es
    precision highp float;
    in vec3 vN; in vec3 vC; in vec3 vWP; in vec3 vBC; in float vE;
    uniform vec3 uCam; uniform float uTime, uWire, uFade, uTint;
    out vec4 o;
    ${HASH}
    void main(){
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      vec3 v = normalize(uCam - vWP);
      vec3 violet = vec3(0.66, 0.61, 1.), cyan = vec3(0.43, 0.91, 1.);
      float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.4))), 0.);
      float fill = max(dot(n, normalize(vec3(0.7, -0.4, 0.3))), 0.);
      float rim = pow(1. - max(dot(n, v), 0.), 2.2);
      vec3 base = mix(vC, vec3(dot(vC, vec3(0.33))), uTint);
      vec3 col = base * (0.28 + key * 0.95) + cyan * fill * 0.25 + violet * rim * 1.4;
      vec3 d = fwidth(vBC);
      vec3 a = smoothstep(vec3(0.), d * 1.3, vBC);
      float edge = 1. - min(min(a.x, a.y), a.z);
      float scan = exp(-abs(fract(vWP.y * 0.22 - uTime * 0.35) - 0.5) * 40.);
      col += cyan * edge * (uWire + scan * 0.9 + vE * 1.4);
      col += violet * scan * 0.25;
      col = mix(col, vec3(1., 0.96, 0.92) * 1.6, vE * (1. - vE) * 1.8);
      if (vE > 0.55 && hash(gl_FragCoord.xy + uTime) < (vE - 0.55) * 2.2) discard;
      float fog = exp(-length(uCam - vWP) * 0.012);
      col = mix(vec3(0.027, 0.027, 0.04), col, fog);
      o = vec4(col * uFade, 1.);
    }`;

  const postVS = `#version 300 es
    in vec2 aP; out vec2 vUv;
    void main(){ vUv = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0., 1.); }`;

  const postFS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uScene, uPrev; uniform vec2 uRes;
    uniform float uTime, uSplit, uMosh, uTear, uLoss, uDecay, uFlow, uHue;
    out vec4 o;
    ${HASH}
    void main(){
      vec2 uv = vUv;
      float tq = floor(uTime * 12.);
      float row = floor(uv.y * 54.);
      if (hash(vec2(row, tq)) < uTear * 0.22) uv.x += (hash(vec2(row * 3.1, tq)) - 0.5) * 0.14 * uTear;
      float bigRow = floor(uv.y * 7.);
      if (hash(vec2(bigRow, floor(uTime * 3.))) < uTear * 0.06) uv.x += 0.04 * sign(hash(vec2(bigRow, 2.)) - 0.5);

      float s = uSplit * (0.6 + 0.4 * hash(vec2(row, tq)));
      vec3 sc = vec3(texture(uScene, uv + vec2(s, 0.)).r, texture(uScene, uv).g, texture(uScene, uv - vec2(s, s * 0.3)).b);

      // datamosh: blocks hold the previous frame and drift with the code flow
      vec2 grid = vec2(30., 17.);
      vec2 b = floor(uv * grid);
      float bh = hash(b + floor(uTime * 6.) * 0.37);
      float held = step(bh, uMosh);
      vec2 mv = vec2(0.004 + hash(b * 1.3) * 0.018 * (0.4 + uFlow), (hash(b * 2.1) - 0.5) * 0.008);
      vec3 pv = texture(uPrev, uv + mv).rgb;
      float smear = held * (0.86 + 0.1 * hash(b * 3.3));
      vec3 col = mix(sc, pv, smear);
      // keyframe loss: some blocks show stale chroma only
      float chroma = step(1. - uMosh * 0.35, hash(b * 5.1 + floor(uTime * 4.)));
      col = mix(col, vec3(col.r * 0.2, pv.g, col.b * 1.4), chroma * 0.7);

      // terminal loss: dead bands of static + 1-bit bands
      float band = floor(uv.y * 26.);
      float dead = step(1. - uLoss * 0.5, hash(vec2(band, floor(uTime * 9.))));
      float n = hash(uv * uRes + fract(uTime) * 91.);
      col = mix(col, vec3(0.05, 0.045, 0.08) + vec3(n) * 0.28, dead);
      float onebit = step(1. - uDecay * 0.06, hash(vec2(band * 1.7, floor(uTime * 5.))));
      float lum = dot(col, vec3(0.3, 0.59, 0.11));
      vec2 bp = mod(floor(uv * uRes / 2.), 4.);
      float bayer = (mod(bp.x + bp.y * 2., 4.) * 4. + mod(bp.y + bp.x * 3., 4.)) / 16.;
      col = mix(col, vec3(0.66, 0.61, 1.) * 0.7 * step(bayer + 0.03, lum * 3.), onebit);

      // live palette (chroma.js): rotate hue around the luma axis in YIQ
      float hc = cos(uHue), hs = sin(uHue);
      mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
      mat3 toRGB = mat3(1., 1., 1., 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
      vec3 yiq = toYIQ * col;
      yiq.yz = mat2(hc, hs, -hs, hc) * yiq.yz;
      col = max(toRGB * yiq, 0.);

      // scanlines, grain, vignette
      col *= 0.9 + 0.1 * sin(uv.y * uRes.y * 1.6);
      col += (n - 0.5) * 0.045;
      vec2 c = vUv - 0.5;
      col *= smoothstep(0.85, 0.25, length(c * vec2(1.1, 1.3)));
      o = vec4(col, 1.);
    }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      u[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { p, u };
  }

  let progs;
  try {
    progs = {
      terrain: program(terrainVS, terrainFS),
      model: program(modelVS, modelFS),
      post: program(postVS, postFS)
    };
  } catch (error) {
    console.warn('[descent] shader build failed', error);
    stage.remove();
    return;
  }

  /* terrain grid */
  const terrain = (() => {
    const nx = narrow.matches ? 150 : 220;
    const nz = narrow.matches ? 64 : 90;
    const x0 = -70, x1 = 150, z0 = -46, z1 = 16;
    const verts = new Float32Array(nx * nz * 2);
    let k = 0;
    for (let j = 0; j < nz; j++) {
      const tz = j / (nz - 1);
      const z = z0 + (z1 - z0) * Math.pow(tz, 1.0);
      for (let i = 0; i < nx; i++) {
        verts[k++] = x0 + (x1 - x0) * (i / (nx - 1));
        verts[k++] = z;
      }
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
    k = 0;
    for (let j = 0; j < nz - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        idx[k++] = a; idx[k++] = c; idx[k++] = b;
        idx[k++] = b; idx[k++] = c; idx[k++] = d;
      }
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(progs.terrain.p, 'aXZ');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length };
  })();

  /* fullscreen triangle */
  const quad = (() => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(progs.post.p, 'aP');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vao;
  })();

  /* code texture: 1px black until the image arrives */
  const codeTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, codeTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');

  function loadCode() {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, codeTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      requestDraw();
    };
    img.src = `${ASSETS}tidal-code.png`;
  }

  /* models: gzip'd SGM1 — [magic, vertexCount] + 24-byte vertex records */
  const models = {};
  async function inflate(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return buffer; // already decoded by the server
    if (!('DecompressionStream' in window)) throw new Error('no DecompressionStream');
    const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }
  async function loadModel(name, file) {
    const response = await fetch(ASSETS + file);
    if (!response.ok) throw new Error(`${file} ${response.status}`);
    const buffer = await inflate(await response.arrayBuffer());
    const head = new DataView(buffer, 0, 8);
    const magic = String.fromCharCode(head.getUint8(0), head.getUint8(1), head.getUint8(2), head.getUint8(3));
    if (magic !== 'SGM1') throw new Error(`${file} bad magic`);
    const count = head.getUint32(4, true);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buffer, 8, count * 24), gl.STATIC_DRAW);
    const p = progs.model.p;
    const attr = (n, size, type, offset) => {
      const loc = gl.getAttribLocation(p, n);
      if (loc < 0) return;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, type, true, 24, offset);
    };
    attr('aPos', 4, gl.SHORT, 0);
    attr('aCen', 3, gl.SHORT, 8);
    attr('aNrm', 3, gl.BYTE, 16);
    attr('aCol', 3, gl.UNSIGNED_BYTE, 20);
    gl.bindVertexArray(null);
    models[name] = { vao, count };
    requestDraw();
  }

  /* render targets: scene (color+depth) and two feedback buffers */
  const targets = { w: 0, h: 0 };
  function makeTex(w, h) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function makeFbo(tex, depth) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (depth) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    return f;
  }
  function resize() {
    const w = stage.clientWidth || innerWidth;
    const h = stage.clientHeight || innerHeight;
    const budget = narrow.matches ? 0.55e6 : 1.1e6;
    const scale = Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(budget / Math.max(1, w * h)));
    const bw = Math.max(2, Math.round(w * scale));
    const bh = Math.max(2, Math.round(h * scale));
    if (bw === targets.w && bh === targets.h) return;
    canvas.width = bw; canvas.height = bh;
    for (const k of ['sceneTex', 'fbTexA', 'fbTexB']) if (targets[k]) gl.deleteTexture(targets[k]);
    for (const k of ['sceneFbo', 'fbA', 'fbB']) if (targets[k]) gl.deleteFramebuffer(targets[k]);
    if (targets.depth) gl.deleteRenderbuffer(targets.depth);
    targets.w = bw; targets.h = bh;
    targets.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, targets.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, bw, bh);
    targets.sceneTex = makeTex(bw, bh);
    targets.sceneFbo = makeFbo(targets.sceneTex, targets.depth);
    targets.fbTexA = makeTex(bw, bh);
    targets.fbA = makeFbo(targets.fbTexA);
    targets.fbTexB = makeTex(bw, bh);
    targets.fbB = makeFbo(targets.fbTexB);
    for (const f of [targets.fbA, targets.fbB]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.clearColor(0.027, 0.027, 0.04, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    targets.flip = false;
  }

  /* ---------------- math ---------------- */
  const v3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  };
  function mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function lookAt(eye, target, up) {
    const z = v3.norm(v3.sub(eye, target));
    const x = v3.norm(v3.cross(up, z));
    const y = v3.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -v3.dot(x, eye), -v3.dot(y, eye), -v3.dot(z, eye), 1]);
  }
  function trs(pos, axis, angle, s) {
    const [x, y, z] = v3.norm(axis);
    const c = Math.cos(angle), n = Math.sin(angle), k = 1 - c;
    return new Float32Array([
      (c + x * x * k) * s, (y * x * k + z * n) * s, (z * x * k - y * n) * s, 0,
      (x * y * k - z * n) * s, (c + y * y * k) * s, (z * y * k + x * n) * s, 0,
      (x * z * k + y * n) * s, (y * z * k - x * n) * s, (c + z * z * k) * s, 0,
      pos[0], pos[1], pos[2], 1]);
  }

  /* ---------------- choreography ----------------
     p 0.00–0.08  acquire: fade in from black, the valley types itself
     p 0.06–0.42  specimen_01: organelle rushes the lens, detonates at ~0.32
     p 0.20–0.62  three small organelles stream past on outer lanes
     p 0.44–0.86  vessel_02: cyberdeck tumbles in, detonates at ~0.74
     p 0.84–1.00  terminal loss: valley collapses, signal lost, cut to /02 */
  const passes = [
    // lane/exit: [z across the valley, height]; the camera sits at z 0.8
    // explode: [distance ahead where it starts, where it is fully shards]
    { model: 'organelle', from: 0.05, to: 0.4, scale: 4.2, lane: [-5, 5], exit: [0.2, 2.4], explode: [14, -2], spin: [0.3, 1, 0.2], wire: 0.35, tint: 0.2 },
    { model: 'organelle', from: 0.18, to: 0.48, scale: 0.9, lane: [-11, 9], exit: [-3.5, 4.2], explode: null, spin: [1, 0.2, 0.4], wire: 0.6, tint: 0.7 },
    { model: 'organelle', from: 0.25, to: 0.55, scale: 0.7, lane: [5, 7], exit: [2.6, 3.4], explode: null, spin: [0.2, 1, 1], wire: 0.6, tint: 0.7 },
    { model: 'organelle', from: 0.31, to: 0.6, scale: 1.1, lane: [-15, 13], exit: [-2, 1.2], explode: [9, -3], spin: [1, 1, 0], wire: 0.5, tint: 0.6 },
    { model: 'cyberdeck', from: 0.44, to: 0.84, scale: 4.6, lane: [-4, 4.2], exit: [0.4, 2.2], explode: [16, -1], spin: [0.15, 1, 0.35], wire: 0.25, tint: 0 }
  ];

  const captions = [
    { at: 0, id: 'acq', text: 'acquiring signal — the valley is live code' },
    { at: 0.1, id: 'specimen_01', text: 'organelle / building codes — inbound' },
    { at: 0.3, id: 'specimen_01', text: 'disassembling — 26k fragments' },
    { at: 0.46, id: 'vessel_02', text: 'cyberdeck — terminal attached' },
    { at: 0.72, id: 'vessel_02', text: 'terminal loss — write failed' },
    { at: 0.88, id: 'eof', text: 'carrier dropped → /02 artifacts' }
  ];

  const termLines = [
    [0.02, 'd1 $ stack [ ... ]          -- mount ok'],
    [0.08, 'whenmod 16 16 (const silence)'],
    [0.16, '[scan] specimen_01 lock 98%'],
    [0.26, '[warn] mesh integrity 61%'],
    [0.32, '[fail] specimen_01 :: segfault 0x0b'],
    [0.42, 'rarely (striate 20) $ ...'],
    [0.5, '[scan] vessel_02 lock 71%'],
    [0.62, '[warn] frame buffer overrun'],
    [0.72, '[fail] write /dev/vessel_02: i/o error'],
    [0.8, '[fail] lost 14,203 blocks'],
    [0.88, '-- carrier lost --']
  ];
  const termEls = termLines.map(([, text]) => {
    const li = document.createElement('li');
    li.dataset.src = text;
    li.textContent = text;
    term.append(li);
    return li;
  });
  const GLITCH = '█▓▒░▚▞#/\\_<>|01';

  /* ---------------- state + frame ---------------- */
  let active = false;
  let running = false;
  let reduced = isReduced();
  let raf = 0;
  let pShown = 0;
  let lastY = scrollY;
  let speed = 0;
  let t0 = performance.now();
  let frameNo = 0;
  let lastHud = 0;
  let lastCap = '';
  let modelsRequested = false;

  function progress() {
    const rect = mount.getBoundingClientRect();
    const span = Math.max(1, mount.offsetHeight - innerHeight);
    return clamp(-rect.top / span);
  }

  function camera(p, time) {
    const h = lerp(4.2, 1.7, smooth(0, 0.7, p)) + Math.sin(time * 0.6) * 0.08;
    const eye = [Math.sin(time * 0.23) * 0.25, h, 0.8];
    const yaw = lerp(0.98, 1.12, p) + Math.sin(time * 0.17) * 0.03;
    const pitch = lerp(-0.24, -0.08, smooth(0, 0.6, p));
    const fwd = v3.norm([Math.sin(yaw), pitch, -Math.cos(yaw)]);
    const roll = Math.sin(time * 0.31) * 0.025 + (smooth(0.84, 1, p) * 0.18);
    const up = v3.norm([Math.sin(roll), 1, 0]);
    return { eye, fwd, up, right: v3.norm(v3.cross(fwd, [0, 1, 0])) };
  }

  function draw(now) {
    raf = 0;
    const time = (now - t0) / 1000;
    const target = reduced ? 0.3 : progress();
    pShown = reduced ? target : lerp(pShown, target, 0.18);
    const p = pShown;

    const y = scrollY;
    speed = lerp(speed, Math.min(1, Math.abs(y - lastY) / 60), 0.2);
    lastY = y;

    resize();
    const W = targets.w, H = targets.h;
    const t = reduced ? 4.2 : time;

    const cam = camera(p, t);
    const proj = perspective(narrow.matches ? 1.15 : 0.95, W / H, 0.1, 260);
    const view = lookAt(cam.eye, v3.add(cam.eye, cam.fwd), cam.up);
    const vp = mul(proj, view);

    const fade = smooth(0, 0.06, p) * (1 - smooth(0.93, 1, p));
    const collapse = smooth(0.84, 1, p);
    let explodeKick = 0;
    for (const pass of passes) {
      if (!pass.explode) continue;
      const lt = (p - pass.from) / (pass.to - pass.from);
      if (lt <= 0 || lt >= 1) continue;
      const along = lerp(110, -12, 1 - Math.pow(1 - lt, 1.6));
      const e = smooth(pass.explode[0], pass.explode[1], along);
      explodeKick = Math.max(explodeKick, Math.sin(Math.PI * e) * (pass.scale > 2 ? 1 : 0.5));
    }
    const decay = clamp(0.15 + p * 0.55 + collapse * 0.4 + explodeKick * 0.3);

    /* scene pass */
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets.sceneFbo);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0.027, 0.027, 0.04, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);

    const tp = progs.terrain;
    gl.useProgram(tp.p);
    gl.uniformMatrix4fv(tp.u.uVP, false, vp);
    gl.uniform1f(tp.u.uOff, p * 170 + t * 1.4);
    gl.uniform1f(tp.u.uTime, t);
    gl.uniform1f(tp.u.uWarp, 0.4 + decay);
    gl.uniform1f(tp.u.uCollapse, collapse);
    gl.uniform1f(tp.u.uDecay, decay);
    gl.uniform1f(tp.u.uFade, fade);
    gl.uniform3fv(tp.u.uCam, cam.eye);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, codeTex);
    gl.uniform1i(tp.u.uCode, 0);
    gl.bindVertexArray(terrain.vao);
    gl.drawElements(gl.TRIANGLES, terrain.count, gl.UNSIGNED_INT, 0);

    const mp = progs.model;
    gl.useProgram(mp.p);
    gl.uniformMatrix4fv(mp.u.uVP, false, vp);
    gl.uniform3fv(mp.u.uCam, cam.eye);
    gl.uniform1f(mp.u.uTime, t);
    gl.uniform1f(mp.u.uFade, fade);
    gl.disable(gl.CULL_FACE);
    for (const pass of passes) {
      const m = models[pass.model];
      if (!m) continue;
      const lt = (p - pass.from) / (pass.to - pass.from);
      if (lt <= 0 || lt >= 1) continue;
      // path: far down the valley (screen right) → at the lens → behind-left.
      // Detonation is keyed to distance so it always happens in your face.
      const travel = 1 - Math.pow(1 - lt, 1.6);
      const along = lerp(110, -12, travel);
      const close = smooth(30, 0, along);
      const across = lerp(pass.lane[0], pass.exit[0], close);
      const lift = lerp(pass.lane[1], pass.exit[1], close) + Math.sin(t * 1.3 + pass.from * 20) * 0.15;
      const pos = [cam.eye[0] + along, lift, across];
      const angle = lt * 6 + t * 0.35 + close * 1.4;
      const model = trs(pos, pass.spin, angle, pass.scale);
      const e = pass.explode ? smooth(pass.explode[0], pass.explode[1], along) : 0;
      gl.uniformMatrix4fv(mp.u.uM, false, model);
      gl.uniform1f(mp.u.uExplode, e);
      gl.uniform1f(mp.u.uWire, pass.wire);
      gl.uniform1f(mp.u.uTint, pass.tint);
      const glitchy = Math.sin(t * 3.1 + pass.from * 9) > 0.93 || (e > 0.02 && e < 0.4);
      gl.uniform1f(mp.u.uSnap, glitchy ? lerp(9, 3, e) : 0);
      gl.uniform1f(mp.u.uSlice, 0.35 + e * 2.2 + decay * 0.4);
      gl.bindVertexArray(m.vao);
      gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);

    /* post: scene + previous output → next feedback buffer → screen */
    const prevTex = targets.flip ? targets.fbTexB : targets.fbTexA;
    const outFbo = targets.flip ? targets.fbA : targets.fbB;
    targets.flip = !targets.flip;
    const pp = progs.post;
    gl.useProgram(pp.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, outFbo);
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, targets.sceneTex);
    gl.uniform1i(pp.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, prevTex);
    gl.uniform1i(pp.u.uPrev, 1);
    gl.uniform2f(pp.u.uRes, W, H);
    gl.uniform1f(pp.u.uTime, t);
    const spike = (!reduced && Math.sin(t * 0.9) > 0.985) ? 1 : 0;
    gl.uniform1f(pp.u.uSplit, reduced ? 0.002 : 0.0015 + speed * 0.012 + explodeKick * 0.01 + spike * 0.006);
    gl.uniform1f(pp.u.uMosh, reduced ? 0 : clamp(0.025 + speed * 0.22 + explodeKick * 0.16 + collapse * 0.35 + spike * 0.12, 0, 0.5));
    gl.uniform1f(pp.u.uTear, reduced ? 0.1 : clamp(0.1 + speed * 0.5 + explodeKick * 0.3 + collapse * 0.7 + spike * 0.8));
    gl.uniform1f(pp.u.uLoss, reduced ? 0 : clamp(collapse * 0.9 + explodeKick * 0.12 + spike * 0.25));
    gl.uniform1f(pp.u.uDecay, decay);
    gl.uniform1f(pp.u.uFlow, speed);
    gl.uniform1f(pp.u.uHue, ((window.sarinChroma?.shift || 0) * Math.PI) / 180);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, outFbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    /* HUD (throttled DOM writes) */
    frameNo++;
    mount.style.setProperty('--descent-p', p.toFixed(4));
    mount.style.setProperty('--descent-kick', explodeKick.toFixed(3));
    mount.style.setProperty('--descent-loss', smooth(0.86, 0.94, p).toFixed(3));
    if (now - lastHud > 90 || reduced) {
      lastHud = now;
      updateHud(p, decay);
    }

    if (running && !reduced) raf = requestAnimationFrame(draw);
  }

  function updateHud(p, decay) {
    let cap = captions[0];
    for (const c of captions) if (p >= c.at) cap = c;
    const key = cap.id + cap.text;
    if (key !== lastCap) {
      lastCap = key;
      capId.textContent = cap.id;
      capText.textContent = cap.text;
      hud.classList.remove('is-swap');
      void hud.offsetWidth;
      hud.classList.add('is-swap');
    }
    count.textContent = `fr ${String(frameNo % 1e6).padStart(6, '0')}`;
    depth.textContent = `depth ${String(Math.round(p * 4096)).padStart(4, '0')}m`;
    termLines.forEach(([at], i) => {
      const li = termEls[i];
      const on = p >= at;
      li.classList.toggle('is-on', on);
      if (!on) return;
      const src = li.dataset.src;
      const rot = clamp((p - at) * 3 * decay);
      if (rot < 0.05) { if (li.textContent !== src) li.textContent = src; return; }
      let out = '';
      for (let k = 0; k < src.length; k++) {
        const r = Math.random();
        out += r < rot * 0.6 ? (r < rot * 0.25 ? ' ' : GLITCH[(Math.random() * GLITCH.length) | 0]) : src[k];
      }
      li.textContent = out;
    });
  }

  function requestDraw() {
    if (!raf && (running || reduced) && active) raf = requestAnimationFrame(draw);
  }

  function ensureAssets() {
    if (modelsRequested) return;
    modelsRequested = true;
    loadCode();
    loadModel('organelle', 'organelle.mesh.gz').catch((e) => console.warn('[descent]', e.message));
    loadModel('cyberdeck', 'cyberdeck.mesh.gz').catch((e) => console.warn('[descent]', e.message));
  }

  function update() {
    reduced = isReduced();
    root.classList.add('has-descent');
    mount.classList.toggle('is-still', reduced);
    const shouldRun = active && !reduced && !document.hidden;
    if (shouldRun && !running) {
      running = true;
      lastY = scrollY;
      pShown = progress();
      requestDraw();
    } else if (!shouldRun && running) {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
    if (reduced && active) requestDraw();
  }

  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) ensureAssets();
  }, { rootMargin: '150% 0px' });
  near.observe(mount);

  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) active = entry.isIntersecting;
    update();
  }, { rootMargin: '10% 0px' });
  seen.observe(mount);

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    running = false;
    mount.classList.add('is-lost');
  });

  document.addEventListener('visibilitychange', update);
  window.addEventListener('resize', requestDraw, { passive: true });
  window.addEventListener('portfolio:motion', update);
  system.addEventListener('change', update);
  update();
})();
