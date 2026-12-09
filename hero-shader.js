/* Two materials for the same signal: a drawn ink field and an exposed night frame. */
(() => {
  'use strict';

  const vert = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position * 0.5 + 0.5;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const common = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
    varying vec2 uv;
    uniform vec2 size;
    uniform float clock;
    uniform float progress;
    uniform float speed;
    uniform vec4 spectrum;
    uniform vec2 onset;

    float hash(vec2 point) {
      vec3 p = fract(vec3(point.xyx) * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }
  `;

  const ink = `${common}
    uniform vec2 center;
    uniform vec3 pointer;
    uniform vec3 ripple;

    mat2 rotate(float a) {
      float s = sin(a);
      float c = cos(a);
      return mat2(c, -s, s, c);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 w = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), w.x),
                 mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), w.x), w.y);
    }

    float fbm(vec2 p) {
      float sum = 0.0;
      float amplitude = 0.54;
      for (int i = 0; i < 3; i++) {
        sum += noise(p) * amplitude;
        p = rotate(0.51) * p * 2.07 + vec2(9.3, 16.7);
        amplitude *= 0.47;
      }
      return sum;
    }

    float rim(float x, float width) {
      return 1.0 - smoothstep(0.0, width, abs(x));
    }

    void main() {
      float unit = min(size.x, size.y);
      vec2 aspect = size / unit;
      vec2 p = (uv - center) * aspect;
      float t = mod(clock, 720.0) * 0.24;
      float bass = spectrum.x;
      float mid = spectrum.y;
      float treble = spectrum.z;

      // The cursor refracts nearby plates. A press sends a packet through the same field.
      vec2 delta = (uv - pointer.xy) * aspect;
      float bend = exp(-dot(delta, delta) * 14.0) * pointer.z;
      vec2 echo = (uv - ripple.xy) * aspect;
      float wave = rim(length(echo) - ripple.z * 0.7, 0.065);
      wave *= 1.0 - smoothstep(0.02, 1.8, ripple.z);
      p += vec2(-delta.y, delta.x) * bend * 0.56;
      p += echo * wave * 0.08;

      // Bass swells the plate. Beat transients travel through it as a printed wavefront.
      vec2 waveOrigin = p * vec2(0.95, 1.21);
      float distanceFromCenter = length(waveOrigin);
      float soundWave = rim(distanceFromCenter - (0.08 + onset.y * 0.9), 0.09);
      soundWave *= onset.x * (1.0 - smoothstep(0.12, 1.02, onset.y));
      p *= 1.0 - bass * 0.14 - soundWave * 0.09;

      float tear = step(0.89, hash(vec2(floor(uv.y * 64.0), floor(t * 15.0))));
      p.x += tear * speed * 0.024;
      p = rotate(-0.46 + 0.12 * sin(t * 0.5) - progress * 0.28 + mid * 0.17) * p;
      p.x *= 0.87 + progress * 0.29;
      p.y *= 1.47 + progress * 0.16;

      float radius = length(p);
      float angle = atan(p.y, p.x + 0.00001);
      float twist = angle + radius * (3.95 + progress + mid * 0.9) + sin(t * 0.45) * 0.3;
      vec2 coil = vec2(cos(twist), sin(twist)) * radius;
      vec2 warp = vec2(fbm(coil * 4.1 + vec2(t * 0.13, 3.9)),
                       fbm(coil * 4.4 + vec2(14.7, -t * 0.12))) - 0.42;
      float ink = fbm(coil * 5.3 + warp * 1.72 + vec2(0, t * 0.11));
      float plates = ink * 0.93 + radius * 0.84 + sin(twist * 3.0) * 0.092;

      // An ink edge, a misregistered violet impression and a screen-printed dot fill.
      float edge = rim(fract(plates * 10.3) - 0.5, 0.085);
      float misprint = rim(fract((plates + warp.x * (0.02 + treble * 0.14)) * 10.3) - 0.36, 0.21);
      float petal = smoothstep(-0.65, 0.65, sin(twist * 2.0 + warp.y * 3.7));
      float veil = smoothstep(0.12, 0.34, radius) * (1.0 - smoothstep(0.53, 0.94, radius));
      float density = smoothstep(0.21, 0.87, ink + petal * 0.24);
      float paper = veil * density * mix(0.14, 1.0, petal);
      vec2 print = rotate(0.59) * (uv * size - size * 0.5) / max(3.0, unit * 0.0068);
      float dotRadius = length(fract(print) - 0.5);
      float dots = 1.0 - smoothstep(0.15 + density * 0.15, 0.25 + density * 0.18, dotRadius);
      float phosphor = step(0.87, hash(floor(print))) * (1.0 - smoothstep(0.1, 0.26, dotRadius));

      // Calibration marks sit outside the dense center, where the wordmark can breathe.
      vec2 scope = rotate(0.18 + sin(t * 0.22) * 0.12) * p;
      scope.y *= 0.91;
      float scopeRadius = length(scope);
      float scopeAngle = atan(scope.y, scope.x + 0.00001);
      float tick = rim(fract(scopeAngle * 15.28) - 0.5, 0.085);
      float dial = (rim(scopeRadius - 0.65, 0.0027) * 0.2
                 + rim(scopeRadius - 0.675, 0.019) * tick * 0.74
                 + rim(scopeRadius - 0.535, 0.0031) * 0.48)
                 * (0.22 + 0.78 * smoothstep(-0.27, 0.78, cos(scopeAngle * 2.0 - t * 0.35)));
      vec3 sectors = abs(fract(scopeAngle * 0.15915 + vec3(0.0, 0.3333, 0.6667)) - 0.5);
      float magnitude = dot(1.0 - smoothstep(0.025, 0.166, sectors), spectrum.xyz);
      float meter = tick * smoothstep(0.689, 0.694, scopeRadius) * magnitude;
      meter *= 1.0 - smoothstep(0.691 + magnitude * 0.15, 0.70 + magnitude * 0.15, scopeRadius);
      float activity = 0.86 + min(0.5, bend * 0.4 + wave * 0.6) + spectrum.w * 0.44;
      float burn = pow(density, 3.0) * 0.36 + misprint * 0.20 + dots * 0.22;
      vec3 color = vec3(0.027, 0.027, 0.039);
      color += paper * activity * (vec3(0.36, 0.25, 0.79) * burn
             + vec3(0.68, 0.58, 0.83) * edge * (0.13 + density * 0.33));
      color += vec3(0.43, 0.43, 0.65) * dial * 0.34;
      color += vec3(0.44, 0.47, 0.77) * wave * paper * 0.13;
      color += vec3(0.33, 0.54, 0.75) * treble * (phosphor * paper * 0.6 + dial * 0.25);
      color += vec3(0.50, 0.32, 0.80) * soundWave * (edge * paper * 0.68 + veil * 0.08);
      color += vec3(0.41, 0.35, 0.68) * meter * 0.33;
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  const exposure = `${common}
    uniform sampler2D photograph;
    uniform float photoAspect;

    void main() {
      float viewAspect = size.x / size.y;
      vec2 cover = min(vec2(1), vec2(viewAspect / photoAspect, photoAspect / viewAspect));
      float chapter = progress * 9.0;
      float exposureGate = pow(clamp(1.0 - abs(fract(chapter) - 0.17) * 2.8, 0.0, 1.0), 3.0);
      float signal = min(1.0, abs(speed) * 0.81) * exposureGate;
      float spliceY = 1.0 - onset.y * 1.15;
      float splice = exp(-abs(uv.y - spliceY) * 19.0) * onset.x * (1.0 - smoothstep(0.4, 0.95, onset.y));
      float slit = floor(uv.y * (31.0 + 16.0 * signal));
      float offset = (hash(vec2(slit, floor(chapter * 4.0))) - 0.5);
      float burst = step(0.75, hash(vec2(slit, floor(chapter * 2.0) + 9.0)));
      float bend = sin(uv.y * 14.0 + chapter * 2.5) * 0.006 * exposureGate;
      vec2 sampleUV = (uv - 0.5) * cover / 1.05 + 0.5;
      sampleUV -= (sampleUV - 0.5) * spectrum.x * 0.10;
      float flutter = sin(uv.y * 18.0 + clock * 1.2) * spectrum.y * 0.014;
      sampleUV += vec2(bend + flutter + burst * offset * (signal * 0.055 + splice * 0.08), 0.0);
      float separation = (signal * 0.008 + exposureGate * 0.002 + spectrum.z * 0.021 + splice * 0.012) * cover.x;
      vec3 color = texture2D(photograph, sampleUV).rgb;
      color.r = texture2D(photograph, sampleUV + vec2(separation, 0)).r;
      color.b = texture2D(photograph, sampleUV - vec2(separation, 0)).b;
      float gray = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color = mix(vec3(gray), color, 0.33 + spectrum.z * 0.28);
      color = max(vec3(0), (color - 0.24) * 1.17 + 0.17) * (0.56 + spectrum.w * 0.17);
      float scan = 0.85 + 0.15 * sin(uv.y * size.y * 1.26 + clock * 0.09);
      vec2 screen = uv - 0.5;
      float sweep = exp(-abs(screen.y - sin(chapter * 0.58) * 0.32) * 22.0);
      color = color * scan + vec3(0.17, 0.12, 0.37) * sweep * signal * 0.16;
      color += vec3(0.32, 0.24, 0.56) * splice * (0.03 + gray * 0.19);
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function compile(gl, kind, source) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    console.warn('Portfolio shader compilation failed', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }

  function renderer(canvas, fragment, image) {
    const gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'
    });
    if (!gl) return null;

    const vertex = compile(gl, gl.VERTEX_SHADER, vert);
    const pixel = compile(gl, gl.FRAGMENT_SHADER, fragment);
    const program = gl.createProgram();
    if (!vertex || !pixel || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (pixel) gl.deleteShader(pixel);
      if (program) gl.deleteProgram(program);
      return null;
    }

    gl.attachShader(program, vertex);
    gl.attachShader(program, pixel);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(pixel);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Portfolio shader linking failed', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }

    gl.useProgram(program);
    const quad = gl.createBuffer();
    const position = gl.getAttribLocation(program, 'position');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const units = {};
    for (const name of ['size', 'clock', 'progress', 'speed', 'spectrum', 'onset', 'center', 'pointer', 'ripple']) {
      units[name] = gl.getUniformLocation(program, name);
    }

    if (image) {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      } catch {
        gl.deleteTexture(texture);
        gl.deleteBuffer(quad);
        gl.deleteProgram(program);
        return null;
      }
      gl.uniform1i(gl.getUniformLocation(program, 'photograph'), 0);
      gl.uniform1f(gl.getUniformLocation(program, 'photoAspect'), image.naturalWidth / image.naturalHeight);
    }

    return { gl, units };
  }

  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 750px), (pointer: coarse)');
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  let pageMotionPaused = document.documentElement.dataset.motion === 'reduced';
  const reduced = () => systemMotion.matches || pageMotionPaused;

  window.addEventListener('portfolio:motion', ({ detail }) => {
    pageMotionPaused = detail?.reduced ?? document.documentElement.dataset.motion === 'reduced';
  });

  const audioBands = ['bass', 'mid', 'treble', 'level'];

  function mount({ host, watch, fragment, className, image, focal }) {
    const canvas = document.createElement('canvas');
    canvas.className = className;
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);

    let graphics = null;
    let inView = false;
    let channelOpen = false;
    let contextLost = false;
    let unavailable = false;
    let frame = 0;
    let previous = 0;
    let previousProgress = 0;
    let renderTime = 0;
    let settledProgress = 0;
    let speed = 0;
    let pressure = 0;
    let lowQuality = false;
    let resizeNeeded = true;
    let centerX = 0.5;
    let centerY = 0.55;
    let burstX = 0.5;
    let burstY = 0.5;
    let burstAt = -5;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let pointerPower = 0;
    let position = null;
    const spectrum = new Float32Array(audioBands.length);
    let beatAge = 2;
    let beatStrength = 0;
    let previousBeat = 0;

    function updateAudio(dt) {
      const audio = window.portfolioAudioSignal;
      for (let i = 0; i < audioBands.length; i++) {
        const value = audio?.active ? clamp(audio[audioBands[i]] || 0, 0, 1) : 0;
        const rate = value > spectrum[i] ? 16 : 7;
        spectrum[i] += (value - spectrum[i]) * (1 - Math.exp(-dt * rate));
      }

      const beat = audio?.active ? clamp(audio.beat || 0, 0, 1) : 0;
      beatAge = Math.min(2, beatAge + dt);
      if (beat > 0.24 && beat - previousBeat > 0.16 && beatAge > 0.20) {
        beatStrength = beat;
        beatAge = 0;
      }
      if (!audio?.active) beatStrength = Math.max(0, beatStrength - dt * 3);
      previousBeat = beat;
    }

    const canRun = () => inView && !channelOpen && !document.hidden && !reduced() &&
      !contextLost && !unavailable && (!image || (image.complete && image.naturalWidth > 0));

    function sync() {
      if (canRun()) {
        if (!frame) frame = requestAnimationFrame(draw);
        return;
      }
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      position = null;
      pointerPower = 0;
      spectrum.fill(0);
      beatAge = 2;
      beatStrength = 0;
      previousBeat = 0;
      if (reduced() || contextLost) host.classList.remove('is-shader-live');
    }

    function resize() {
      resizeNeeded = false;
      const width = host.clientWidth;
      const height = host.clientHeight;
      const mobile = compact.matches;
      const budget = mobile ? 300000 : lowQuality ? 480000 : 850000;
      const scale = Math.min(mobile ? 0.94 : 1.15, Math.sqrt(budget / Math.max(1, width * height)));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      graphics.gl.viewport(0, 0, canvas.width, canvas.height);
      if (focal) {
        const hero = host.getBoundingClientRect();
        const mark = focal.getBoundingClientRect();
        centerX = (mark.left + mark.width * 0.5 - hero.left) / Math.max(1, width);
        centerY = 1 - (mark.top + mark.height * 0.48 - hero.top) / Math.max(1, height);
      }
    }

    function localPoint(rect, x, y) {
      return [clamp((x - rect.left) / rect.width, 0, 1), 1 - clamp((y - rect.top) / rect.height, 0, 1)];
    }

    function draw(timestamp) {
      frame = 0;
      if (!canRun()) return;
      if (!graphics) {
        graphics = renderer(canvas, fragment, image);
        if (!graphics) {
          unavailable = true;
          return;
        }
      }

      const elapsed = previous ? timestamp - previous : 16.7;
      if (previous && elapsed < (compact.matches ? 29 : 14)) {
        sync();
        return;
      }

      if (previous && !compact.matches && !lowQuality) {
        pressure = clamp(pressure + (elapsed >= 29 ? 1 : -0.7), 0, 20);
        if (pressure >= 20) {
          resizeNeeded = true;
          lowQuality = true;
        }
      }
      if (resizeNeeded) resize();

      const dt = Math.min(0.05, elapsed / 1000);
      renderTime += dt;
      updateAudio(dt);
      const rect = watch.getBoundingClientRect();
      const extent = focal ? rect.height : rect.height - innerHeight;
      const nextProgress = clamp(-rect.top / Math.max(1, extent), 0, 1);
      const ease = 1 - Math.exp(-dt * 9);
      if (!previous) {
        previousProgress = nextProgress;
        settledProgress = nextProgress;
        speed = 0;
      }
      settledProgress += (nextProgress - settledProgress) * ease;
      const nextSpeed = clamp((nextProgress - previousProgress) / Math.max(dt, 0.001), -4, 4);
      speed += (nextSpeed - speed) * ease;
      previousProgress = nextProgress;
      previous = timestamp;

      const { gl, units } = graphics;
      gl.uniform2f(units.size, canvas.width, canvas.height);
      gl.uniform1f(units.clock, renderTime);
      gl.uniform1f(units.progress, settledProgress);
      gl.uniform1f(units.speed, speed);
      gl.uniform4fv(units.spectrum, spectrum);
      gl.uniform2f(units.onset, beatStrength, beatAge);
      if (focal) {
        if (position) {
          const [x, y] = localPoint(rect, position.clientX, position.clientY);
          pointerX += (x - pointerX) * ease;
          pointerY += (y - pointerY) * ease;
        }
        pointerPower += ((position ? 1 : 0) - pointerPower) * ease;
        gl.uniform2f(units.center, centerX, centerY);
        gl.uniform3f(units.pointer, pointerX, pointerY, pointerPower);
        gl.uniform3f(units.ripple, burstX, burstY, renderTime - burstAt);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!host.classList.contains('is-shader-live')) host.classList.add('is-shader-live');
      sync();
    }

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      contextLost = true;
      graphics = null;
      sync();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      unavailable = false;
      resizeNeeded = true;
      sync();
    });

    if (focal) {
      host.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'touch' && canRun()) position = event;
      }, { passive: true });
      host.addEventListener('pointerleave', () => { position = null; }, { passive: true });
      host.addEventListener('pointerdown', (event) => {
        if (!event.isPrimary || event.button !== 0 || !canRun()) return;
        [burstX, burstY] = localPoint(host.getBoundingClientRect(), event.clientX, event.clientY);
        burstAt = renderTime;
      }, { passive: true });
    }

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    visibility.observe(host);
    const sizing = new ResizeObserver(() => { resizeNeeded = true; });
    sizing.observe(host);
    if (focal) sizing.observe(focal);
    if (image) image.addEventListener('load', sync);

    systemMotion.addEventListener('change', sync);
    compact.addEventListener('change', () => { resizeNeeded = true; });
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('portfolio:motion', sync);
    window.addEventListener('portfolio:channel', () => {
      channelOpen = !!document.querySelector('.room[open], .carrier[open]');
      sync();
    });
  }

  if (!window.IntersectionObserver || !window.ResizeObserver) return;

  const hero = document.querySelector('.hero');
  const focal = hero?.querySelector('.hero__stage');
  if (focal) mount({ host: hero, watch: hero, focal, fragment: ink, className: 'hero__shader' });

  const interlude = document.querySelector('#interlude');
  const host = interlude?.querySelector('.zoom__media');
  const image = host?.querySelector('img');
  if (image) mount({ host, watch: interlude, image, fragment: exposure, className: 'zoom__shader' });
})();
