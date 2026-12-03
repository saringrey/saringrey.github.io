/* Texture displacement passes for fig.03. The source image stays in the DOM. */
const vertexSource = `
  attribute vec2 aPosition;
  varying vec2 vUV;
  void main() {
    vUV = aPosition * .5 + .5;
    gl_Position = vec4(aPosition, 0., 1.);
  }
`;

const fragmentSource = `
  precision mediump float;
  uniform sampler2D uImage;
  uniform vec2 uResolution;
  uniform vec2 uCrop;
  uniform vec2 uOrigin;
  uniform float uTime;
  uniform float uAmount;
  uniform float uMode;
  uniform vec4 uSpectrum;
  uniform float uBeat;
  varying vec2 vUV;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  vec3 sampleInk(vec2 p) {
    return texture2D(uImage, (clamp(p, 0., 1.) - .5) * uCrop + .5).rgb;
  }
  float ink(vec2 p) { return dot(sampleInk(p), vec3(.2126, .7152, .0722)); }

  void main() {
    if (uMode < .5 || uAmount < .005) {
      gl_FragColor = vec4(sampleInk(vUV), 1.);
      return;
    }

    vec2 st = vUV;
    vec2 delta = (st - uOrigin) * vec2(1.25, 1.);
    float distanceFromOrigin = length(delta);
    float influence = exp(-distanceFromOrigin * 4.3);
    float amount = uAmount * (.38 + influence * .75 + uSpectrum.w * .25);
    float tick = mod(floor(uTime * 9.), 197.);
    float beat = uBeat * uAmount;
    float rolling = .5 + .5 * sin((st.y - uOrigin.y) * 14. + uTime * 2.4);
    float register = smoothstep(.83, .99, rolling) * beat;
    float halo = 0.;

    if (uMode < 1.5) {
      // Uneven scan bands shear as units, then break into macroblocks near the point of impact.
      float band = floor(st.y * 30. + hash(vec2(tick, 3.)) * 4.);
      float drop = hash(vec2(band, tick));
      st.x += (drop - .5) * step(.36, drop) * amount * (.36 + uSpectrum.x * .37);
      st.x += sin(band * .59 + uTime * 1.7) * register * .07;
      vec2 block = floor(st * vec2(41., 18.));
      if (hash(block + tick) > 1. - amount * (.26 + uSpectrum.y * .18)) {
        st.y += (hash(block - tick) - .5) * amount * .27;
        st.x = mix(st.x, block.x / 41., amount);
      }
    } else if (uMode < 2.5) {
      // Stretch bright fragments along lanes, rejecting dark taps from the accumulation.
      float row = floor(st.y * 154.);
      float lane = hash(vec2(floor(row / 3.), 10.));
      float stride = amount * (.008 + lane * .024) * (1. + uSpectrum.x * .72 + uSpectrum.y * .53);
      float signal = ink(st);
      float sum = 0.;
      float weight = 0.;
      for (int i = 1; i <= 6; i++) {
        float tap = ink(st + vec2(stride * float(i), 0.));
        float keep = smoothstep(.1, .72, tap);
        sum += tap * keep;
        weight += keep;
      }
      float streak = sum / max(1., weight);
      float mapped = mix(signal, max(signal, streak * .85), min(1., amount * 1.2));
      st.x += (lane - .5) * stride * 2.2 * sin(uTime * 1.7 + row * .026);
      halo = max(0., mapped - signal) * (.75 + register * .7);
    } else {
      // Luminance ghosts trail the expanding rings, emulating frame feedback.
      float ripple = sin(distanceFromOrigin * (52. + uSpectrum.y * 13.) - uTime * 2.3);
      st += delta * ripple * influence * amount * (.85 + uSpectrum.x * .75 + beat * .28);
      for (int i = 1; i <= 4; i++) {
        float offset = float(i) * amount * (.12 + uSpectrum.x * .07);
        halo += ink(st - delta * offset) * .062 * amount;
      }
    }

    float split = amount * (.029 + uSpectrum.z * .034 + register * .008);
    float intensity = ink(st);
    float shifted = ink(st + vec2(split, -split * .2));
    float rim = max(0., shifted - intensity) * amount;
    float scan = .9 + .1 * cos(vUV.y * uResolution.y * 1.36);
    float grain = hash(gl_FragCoord.xy + tick) - .5;
    vec3 paper = vec3(.92, .90, .86) * intensity;
    vec3 violet = vec3(.56, .42, .91) * (halo + rim + register * rim * .6);
    vec3 cyan = vec3(.27, .69, .79) * max(0., intensity - shifted) * amount * (.23 + uSpectrum.z * .46);
    gl_FragColor = vec4((paper + violet + cyan) * scan + grain * amount * .028, 1.);
  }
`;

const audioBands = ['bass', 'mid', 'treble', 'level', 'beat'];

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createProgram(gl) {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  if (program) gl.deleteProgram(program);
  return null;
}

export function connectPhantasm(frame, options) {
  const canvas = frame.querySelector('canvas');
  const image = frame.querySelector('img');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const controller = new AbortController();
  const { signal } = controller;
  let gl;
  let program;
  let uniforms;
  let buffers;
  let texture;
  let observedWidth = 0;
  let observedHeight = 0;
  let visible = false;
  let unavailable = false;
  let animation = 0;
  let last = 0;
  let seconds = 1.1;
  let drag = null;
  let origin = [0.48, 0.54];
  const audio = new Float32Array(audioBands.length);
  const spectrum = audio.subarray(0, 4);

  function initialize() {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
    program = gl && createProgram(gl);
    if (!program) return false;

    gl.useProgram(program);
    buffers = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    uniforms = Object.fromEntries(['Resolution', 'Crop', 'Origin', 'Time', 'Amount', 'Mode', 'Spectrum', 'Beat']
      .map((name) => [name, gl.getUniformLocation(program, `u${name}`)]));
    return gl.getError() === gl.NO_ERROR;
  }

  function draw(now) {
    animation = 0;
    const settings = options.current;
    if (!visible || document.hidden || unavailable || !image.naturalWidth || !observedWidth || !observedHeight) return;
    if (!program && !initialize()) {
      unavailable = true;
      program = null;
      return;
    }
    const targetWidth = fine.matches ? 1000 : 680;
    const ratio = Math.min(devicePixelRatio || 1, 1.4, targetWidth / observedWidth);
    const width = Math.max(1, Math.round(observedWidth * ratio));
    const height = Math.max(1, Math.round(observedHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const aspect = width / height;
    const imageAspect = image.naturalWidth / image.naturalHeight;
    const animate = !settings.frozen && !settings.reduced && settings.amount > 0 && settings.mode > 0;
    if (animate) {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      if (last) seconds += dt;
      const live = window.portfolioAudioSignal;
      for (let i = 0; i < audioBands.length; i++) {
        const value = live?.active ? Math.max(0, Math.min(1, live[audioBands[i]] || 0)) : 0;
        const rate = value > audio[i] ? 17 : 7;
        audio[i] += (value - audio[i]) * (1 - Math.exp(-dt * rate));
      }
    } else if (settings.reduced || !settings.frozen) {
      audio.fill(0);
    }
    last = animate ? now : 0;

    gl.viewport(0, 0, width, height);
    gl.uniform2f(uniforms.Resolution, width, height);
    gl.uniform2f(uniforms.Crop, Math.min(1, aspect / imageAspect), Math.min(1, imageAspect / aspect));
    gl.uniform2f(uniforms.Origin, origin[0], origin[1]);
    gl.uniform1f(uniforms.Time, seconds % 197);
    gl.uniform1f(uniforms.Amount, settings.amount / 100);
    gl.uniform1f(uniforms.Mode, settings.mode);
    gl.uniform4fv(uniforms.Spectrum, spectrum);
    gl.uniform1f(uniforms.Beat, audio[4]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame.classList.add('mosh--rendered');
    if (animate) update();
  }

  function update() {
    if (!animation && visible && !document.hidden && !unavailable) animation = requestAnimationFrame(draw);
  }

  function moveOrigin(x, y) {
    origin = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))];
    frame.style.setProperty('--mosh-x', `${origin[0] * 100}%`);
    frame.style.setProperty('--mosh-y', `${(1 - origin[1]) * 100}%`);
    update();
  }

  function positionFromPointer(event) {
    const rect = frame.getBoundingClientRect();
    moveOrigin((event.clientX - rect.left) / rect.width, 1 - (event.clientY - rect.top) / rect.height);
  }

  frame.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = event.pointerId;
    frame.setPointerCapture(drag);
    positionFromPointer(event);
  }, { signal });
  frame.addEventListener('pointermove', (event) => {
    if (event.pointerId === drag) positionFromPointer(event);
  }, { signal });
  frame.addEventListener('lostpointercapture', () => { drag = null; }, { signal });
  frame.addEventListener('keydown', (event) => {
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    moveOrigin(origin[0] + direction[0] * .06, origin[1] + direction[1] * .06);
  }, { signal });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    program = null;
    unavailable = true;
    frame.classList.remove('mosh--rendered');
  }, { signal });
  canvas.addEventListener('webglcontextrestored', () => {
    unavailable = false;
    update();
  }, { signal });

  const resize = () => {
    observedWidth = canvas.clientWidth;
    observedHeight = canvas.clientHeight;
    update();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(frame);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) last = 0;
    update();
  });
  intersection.observe(frame);
  image.addEventListener('load', update, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last = 0;
    update();
  }, { signal });

  return {
    update,
    destroy() {
      controller.abort();
      observer.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(animation);
      gl?.deleteProgram(program);
      gl?.deleteTexture(texture);
      gl?.deleteBuffer(buffers);
      frame.classList.remove('mosh--rendered');
    }
  };
}
