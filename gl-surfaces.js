/* gl-surfaces — one WebGL context for every small shader surface on the page.
   The tuner monitors, the channel rooms and the retune wipe all draw through a
   single hidden canvas; each visible surface is an ordinary 2D canvas that takes
   one blit per frame. Browsers drop the oldest WebGL context past a limit and the
   page already runs five, so nothing here opens a second one.

   Contract:
   - One rAF loop. It runs only while a surface is on screen, the tab is visible
     and motion is on. Otherwise every surface settles on one still frame.
   - Surfaces are sized from their host's box, DPR-clamped and pixel-budgeted.
   - A shader that fails to build is reported once and its surface stays blank.
     Nothing on the page depends on a surface being drawn.
   - Surface canvases are aria-hidden. Owners own the pointer and the uniforms.
   - Materials are written in GLSL ES 1.00 against a shared prelude. v_uv has its
     origin at the top left (y down), like pointer coordinates. Colours are fixed
     palette values; palette() rotates them to whatever chroma.js is publishing.

   API (window.SarinGL):
     ok                                   a context exists
     define(name, { frag, still })        register a material (still = frozen time)
     mount(host, material, options)       → surface; options: rate, dpr, maxPx, tex, before
       surface.set({ a, b, c, d, p, tex })  four vec4 params, the pointer, textures 0-2
       surface.redraw()                     invalidate a still frame
       surface.remove()
     texture(source, { nearest })         url | HTMLImageElement | HTMLCanvasElement
     touch(texture)                       re-upload a canvas that changed
     target(width, height)                offscreen ping-pong pair; target.read is a texture
     pass(target, material, values)       draw one material into a target
     resize(target, width, height)
     PALETTE                              { violet, cyan, blood, bone } as vec4 arrays */
(() => {
  'use strict';

  const root = document.documentElement;
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => system.matches || root.dataset.motion === 'reduced';
  const warn = (...args) => console.warn('[gl-surfaces]', ...args);

  const shared = document.createElement('canvas');
  const gl = shared.getContext('webgl', {
    alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true,
    preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false
  });
  if (!gl) { window.SarinGL = { ok: false }; return; }

  const PALETTE = {
    violet: [0.663, 0.612, 1, 1],
    cyan: [0.435, 0.914, 1, 1],
    blood: [1, 0.18, 0.388, 1],
    bone: [0.925, 0.906, 0.867, 1]
  };

  const VERTEX = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = vec2(a_pos.x, -a_pos.y) * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }`;

  const PRELUDE = `
    precision highp float;
    varying vec2 v_uv;
    uniform vec2 u_res;
    uniform float u_time;
    uniform vec4 u_a;
    uniform vec4 u_b;
    uniform vec4 u_c;
    uniform vec4 u_d;
    uniform vec4 u_p;
    uniform sampler2D u_tex0;
    uniform sampler2D u_tex1;
    uniform sampler2D u_tex2;
    uniform float u_hue;
    uniform float u_boost;

    const float TAU = 6.28318530718;

    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float hash1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
    float vnoise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
    }
    float fbm(vec2 p){
      float v = 0., a = .5;
      for (int i = 0; i < 4; i++){ v += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; }
      return v;
    }
    float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
    vec2 aspect(){ return vec2(u_res.x / max(u_res.y, 1.), 1.); }

    /* live palette (chroma.js): rotate hue around the luma axis in YIQ */
    vec3 palette(vec3 c){
      if (abs(u_hue) < .001 && abs(u_boost - 1.) < .001) return c;
      float hc = cos(u_hue), hs = sin(u_hue);
      mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
      mat3 toRGB = mat3(1., 1., 1., 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
      vec3 yiq = toYIQ * c;
      yiq.yz *= u_boost;
      yiq.yz = mat2(hc, hs, -hs, hc) * yiq.yz;
      return clamp(toRGB * yiq, 0., 1.);
    }

    /* retune wipe: content revealed bottom-up behind a noisy frontier line.
       wipe 0 = hidden, 1 = fully shown; the tint draws the frontier. */
    vec3 applyWipe(vec3 col, float wipe, vec2 uv, vec2 res, float time, vec3 tint){
      if (wipe >= 0.999) return col;
      float n = hash(vec2(floor(uv.y * res.y * 0.4), floor(time * 24.0)));
      float cutoff = (1.0 - wipe) * 1.06 - 0.03 + (n - 0.5) * 0.05;
      float vis = smoothstep(cutoff, cutoff + 0.012, uv.y);
      col *= vis;
      col += palette(tint) * exp(-abs(uv.y - cutoff) * 110.0) * 0.8 * step(0.001, wipe);
      return col;
    }`;

  /* ---------------- materials and programs ---------------- */
  const materials = new Map();
  const programs = new Map();
  const U4 = ['a', 'b', 'c', 'd', 'p'];
  const ZERO4 = new Float32Array(4);
  let vertexShader = null;
  let blank = null;
  let lost = false;

  function geometry() {
    vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, VERTEX);
    gl.compileShader(vertexShader);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    /* stands in for a texture that has not arrived yet */
    blank = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    setTexParams(true);
  }

  /* Programs build on first use, so a room's shaders cost nothing until it opens. */
  function program(name) {
    let entry = programs.get(name);
    if (entry) return entry;
    entry = { ok: false, prog: null, u: {} };
    programs.set(name, entry);
    const material = materials.get(name);
    if (!material) { warn(`unknown material "${name}"`); return entry; }
    try {
      const frag = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(frag, PRELUDE + material.frag);
      gl.compileShader(frag);
      if (!gl.getShaderParameter(frag, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(frag) || 'fragment shader');
      const prog = gl.createProgram();
      gl.attachShader(prog, vertexShader);
      gl.attachShader(prog, frag);
      gl.bindAttribLocation(prog, 0, 'a_pos');
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
      gl.deleteShader(frag);
      for (const key of ['u_res', 'u_time', 'u_hue', 'u_boost', 'u_tex0', 'u_tex1', 'u_tex2']) entry.u[key] = gl.getUniformLocation(prog, key);
      U4.forEach((key) => { entry.u[key] = gl.getUniformLocation(prog, `u_${key}`); });
      entry.ok = true;
      entry.prog = prog;
    } catch (error) {
      warn(`shader "${name}" failed to build: ${String(error.message).trim().split('\n').slice(0, 6).join(' | ')}`);
    }
    return entry;
  }

  const stillTime = (name) => (materials.get(name)?.still ?? 5.2);

  /* ---------------- textures ---------------- */
  const textures = new Set();
  const targets = new Set();
  const live = { hue: 0, boost: 1, time: 0 };

  function texture(source, { nearest = false } = {}) {
    const tex = { glTex: null, src: null, ready: false, fresh: false, nearest };
    textures.add(tex);
    if (typeof source === 'string') {
      const image = new Image();
      image.decoding = 'async';
      image.onload = () => {
        tex.src = image;
        tex.ready = true;
        tex.fresh = true;
        /* still surfaces have already settled; give them one redraw with the
           new texture, otherwise they stay blank until the next interaction */
        for (const surface of surfaces) surface.dirty = true;
        wake();
      };
      image.onerror = () => warn(`texture failed to load: ${source}`);
      image.src = source;
    } else if (source) {
      tex.src = source;
      tex.ready = true;
      tex.fresh = true;
    }
    return tex;
  }

  function setTexParams(nearest) {
    const filter = nearest ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  }

  /* Uploads a texture whose source is new or has changed; returns its handle. */
  function upload(tex) {
    if (!tex.fresh) return tex.glTex;
    if (!tex.glTex) tex.glTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex.glTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex.src);
    setTexParams(tex.nearest);
    tex.fresh = false;
    return tex.glTex;
  }

  const touch = (tex) => {
    if (!tex) return;
    tex.fresh = true;
    for (const surface of surfaces) surface.dirty = true;
    wake();
  };

  /* ---------------- offscreen targets (for multi-pass chains) ---------------- */
  function buildTarget(made) {
    made.fbos = made.pair.map(() => gl.createFramebuffer());
    made.pair.forEach((tex, index) => {
      tex.glTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex.glTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, made.w, made.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      setTexParams(false);
      gl.bindFramebuffer(gl.FRAMEBUFFER, made.fbos[index]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.glTex, 0);
      if (!made.checked && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        made.checked = true;
        warn('offscreen target is incomplete; multi-pass effects will be blank');
      }
    });
    made.checked = true;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function target(width, height) {
    const made = { w: 0, h: 0, index: 0, pair: null, fbos: null, read: null, checked: false };
    targets.add(made);
    resize(made, width, height);
    return made;
  }

  function resize(made, width, height) {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (w === made.w && h === made.h && made.fbos) return;
    made.w = w;
    made.h = h;
    for (const tex of made.pair || []) if (tex.glTex) gl.deleteTexture(tex.glTex);
    for (const fbo of made.fbos || []) gl.deleteFramebuffer(fbo);
    made.pair = [{ ready: true, fresh: false, glTex: null }, { ready: true, fresh: false, glTex: null }];
    made.index = 0;
    buildTarget(made);
    made.read = made.pair[0];
  }

  /* Draws one material into a target. Reads target.read, writes the other half. */
  function pass(made, name, values = {}) {
    const entry = program(name);
    if (!entry.ok || !made.fbos) return false;
    made.index ^= 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, made.fbos[made.index]);
    gl.viewport(0, 0, made.w, made.h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    draw(entry, made.w, made.h, values, live.time);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    made.read = made.pair[made.index];
    return true;
  }

  /* ---------------- drawing ---------------- */
  function syncPalette() {
    const chroma = window.sarinChroma;
    live.hue = chroma ? (Number(chroma.shift) || 0) * Math.PI / 180 : 0;
    live.boost = chroma ? 1 + ((Number(chroma.boost) || 1) - 1) * 0.5 : 1;
  }

  function draw(entry, w, h, u, time) {
    gl.useProgram(entry.prog);
    gl.uniform2f(entry.u.u_res, w, h);
    gl.uniform1f(entry.u.u_time, time);
    gl.uniform1f(entry.u.u_hue, live.hue);
    gl.uniform1f(entry.u.u_boost, live.boost);
    U4.forEach((key) => { if (entry.u[key]) gl.uniform4fv(entry.u[key], u[key] || ZERO4); });
    for (let i = 0; i < 3; i++) {
      const tex = u.tex && u.tex[i];
      const handle = tex && tex.ready ? upload(tex) : null;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, handle || blank);
      if (entry.u[`u_tex${i}`]) gl.uniform1i(entry.u[`u_tex${i}`], i);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* The GL viewport sits at the bottom left of the shared canvas (GL origin), which
     is the last rows of its bitmap (top-left origin). Copy exactly that rect. */
  function present(surface) {
    const { ctx, w, h } = surface;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(shared, 0, shared.height - h, w, h, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------------- surfaces ---------------- */
  const surfaces = new Set();
  const byHost = new WeakMap();
  const viewer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const surface = byHost.get(entry.target);
      if (!surface) continue;
      surface.visible = entry.isIntersecting;
      if (surface.visible) surface.dirty = true;
    }
    wake();
  }) : null;
  const sizer = 'ResizeObserver' in window ? new ResizeObserver((entries) => {
    for (const entry of entries) {
      const surface = byHost.get(entry.target);
      if (surface) surface.sized = true;
    }
    wake();
  }) : null;

  function measure(surface) {
    const cw = surface.host.clientWidth;
    const ch = surface.host.clientHeight;
    surface.sized = false;
    if (!cw || !ch) { surface.w = 0; surface.h = 0; return; }
    const { dpr, maxPx } = surface.opts;
    const scale = Math.min(window.devicePixelRatio || 1, dpr, Math.sqrt(maxPx / (cw * ch)));
    const w = Math.max(1, Math.round(cw * scale));
    const h = Math.max(1, Math.round(ch * scale));
    if (w === surface.w && h === surface.h) return;
    surface.w = w;
    surface.h = h;
    surface.canvas.width = w;
    surface.canvas.height = h;
    surface.dirty = true;
  }

  function mount(host, name, opts = {}) {
    if (!host || !materials.has(name)) return null;
    const canvas = document.createElement('canvas');
    canvas.className = 'gl-surface';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;
    host.append(canvas);
    const vec = () => new Float32Array(4);
    const surface = {
      host, canvas, ctx, name,
      opts: {
        rate: Math.max(1, opts.rate | 0), dpr: opts.dpr || 2, maxPx: opts.maxPx || 1.2e6,
        before: typeof opts.before === 'function' ? opts.before : null
      },
      u: { a: vec(), b: vec(), c: vec(), d: vec(), p: vec(), tex: [null, null, null] },
      w: 0, h: 0, visible: !viewer, dirty: true, sized: true, tick: 0,
      set(values) {
        U4.forEach((key) => { if (values[key]) surface.u[key].set(values[key]); });
        if (values.tex) for (let i = 0; i < 3; i++) surface.u.tex[i] = values.tex[i] || null;
        surface.redraw();
      },
      redraw() { surface.dirty = true; wake(); },
      remove() {
        surfaces.delete(surface);
        viewer?.unobserve(host);
        sizer?.unobserve(host);
        byHost.delete(host);
        canvas.remove();
      }
    };
    surface.u.tex = [(opts.tex && opts.tex[0]) || null, (opts.tex && opts.tex[1]) || null, (opts.tex && opts.tex[2]) || null];
    surfaces.add(surface);
    byHost.set(host, surface);
    viewer?.observe(host);
    sizer?.observe(host);
    wake();
    return surface;
  }

  /* ---------------- the loop ---------------- */
  let raf = 0;
  let drawing = false;

  function loop(now) {
    raf = 0;
    drawing = true;
    if (lost) { drawing = false; return; }
    syncPalette();
    live.time = now / 1000;
    const animate = !isReduced() && !document.hidden;
    let needW = 0;
    let needH = 0;
    let again = false;

    /* measure first, write after: no layout reads inside the draw pass */
    for (const surface of surfaces) {
      if (!surface.visible) continue;
      if (surface.sized) measure(surface);
      if (!surface.w) continue;
      if (animate || surface.dirty) {
        if (surface.w > needW) needW = surface.w;
        if (surface.h > needH) needH = surface.h;
      }
    }
    if (needW && (shared.width !== needW || shared.height !== needH)) {
      shared.width = needW;
      shared.height = needH;
    }

    for (const surface of surfaces) {
      if (!surface.visible || !surface.w) continue;
      if (!animate && !surface.dirty) continue;
      if (animate && surface.tick++ % surface.opts.rate) continue;
      const time = animate ? live.time : stillTime(surface.name);
      if (surface.opts.before) surface.opts.before(surface, time);
      const entry = program(surface.name);
      if (entry.ok) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, surface.w, surface.h);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, 0, surface.w, surface.h);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.SCISSOR_TEST);
        draw(entry, surface.w, surface.h, surface.u, time);
        present(surface);
      }
      surface.dirty = false;
      if (animate) again = true;
    }
    if (again) raf = requestAnimationFrame(loop);
    drawing = false;
  }

  function wake() {
    /* set() invalidates a surface inside before(); that is the frame being
       drawn, not a request for another one (especially in reduced motion). */
    if (raf || drawing || lost) return;
    raf = requestAnimationFrame(loop);
  }

  function rebuild() {
    programs.clear();
    geometry();
    for (const tex of textures) { tex.glTex = null; tex.fresh = tex.ready; }
    for (const made of targets) { const { w, h } = made; made.fbos = null; resize(made, w, h); }
    for (const surface of surfaces) surface.dirty = true;
  }

  const invalidate = () => {
    for (const surface of surfaces) surface.dirty = true;
    wake();
  };

  shared.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    root.classList.remove('has-gl');
  });
  shared.addEventListener('webglcontextrestored', () => {
    lost = false;
    rebuild();
    root.classList.add('has-gl');
    invalidate();
  });
  window.addEventListener('portfolio:motion', invalidate);
  document.addEventListener('visibilitychange', wake);

  geometry();
  root.classList.add('has-gl');

  window.SarinGL = {
    ok: true,
    PALETTE,
    define(name, { frag, still = 5.2 } = {}) {
      if (!name || typeof frag !== 'string') return false;
      materials.set(name, { frag, still });
      programs.delete(name);
      return true;
    },
    mount, texture, touch, target, pass, resize
  };
})();
