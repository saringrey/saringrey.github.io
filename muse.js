/* muse — the opening picture: the figure, the light behind it and the name.

   window.sarinMuse.stage() returns a renderer with its own WebGL2 canvas, or
   null. showcase.js paints the name into a canvas and hands it over with
   name(); render() draws one frame.

   How the parts answer each other, all in one shader:
   - light: slow smoke behind the figure. It gathers where the pointer is.
   - figure: assets/muse.webp. Its brightness is read as relief, so the smoke
     reflects in it, bleeds through its blacks and lights its outline. A band
     of colour crosses it every few seconds. Damage splits its channels and
     slides it sideways in strips.
   - name: bone, with the same band of colour crossing it. Where it runs over
     the figure it inverts, so the letters and the face both stay readable.

   render() takes: t (seconds), lean, point (0 to 1), near, energy, beat, and
   far (how far back the camera is; 0 at home). It never moves by itself, so
   reduced motion is a single still frame. */
(() => {
  const SMOKE = [384, 274]; /* the size the smoke is worked out at */
  const VERT = `#version 300 es
    void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
  const FRAG = `#version 300 es
    precision highp float;
    uniform vec2 uRes, uPoint, uLean, uZoom;  /* zoom: name, figure */
    uniform vec4 uBox;                        /* the figure's place: x, y, w, h */
    uniform float uT, uNear, uHurt, uBeat, uEye, uHas, uShow;
    uniform bool uSmoke;                      /* first pass: the smoke alone, small */
    uniform sampler2D uFigure, uName, uLight;
    out vec4 color;
    const vec3 VIOLET = vec3(.46, .36, 1.), PINK = vec3(1., .22, .58), CYAN = vec3(.28, .82, 1.), BONE = vec3(.925, .906, .867);
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) { return noise(p) * .54 + noise(p * 2.1 + 7.) * .29 + noise(p * 4.3 + 19.) * .17; }
    vec3 rainbow(float x) { return .5 + .5 * cos(6.2832 * (x + vec3(0., .33, .67))); }

    /* p: from the face outwards, in heights of the stage */
    vec3 smoke(vec2 p, vec2 hand) {
      float w = fbm(p * 2.3 + vec2(uT * .05, uT * .11));
      float f = fbm(p * vec2(3.4, 2.4) + vec2(w * 2.6, -uT * .17 + w));
      float body = smoothstep(.3, .82, f + uBeat * .06);
      vec3 c = mix(VIOLET, PINK, smoothstep(.4, .75, w));
      c = mix(c, CYAN, smoothstep(.5, .85, fbm(p * 1.7 + 31. - uT * .06)) * .8);
      float round_ = exp(-dot(p * vec2(1.15, 1.35), p * vec2(1.15, 1.35)) * 3.6);
      vec2 d = p - hand;
      float by = exp(-dot(d, d) * 9.) * uNear;
      return c * body * (round_ * (1. + uHurt * .8) + by * .5) + c * by * .1;
    }
    /* the smoke is soft, so it is worked out small and read back */
    const vec2 SPAN = vec2(2.8, 2.);
    vec3 glow(vec2 p) { vec3 c = texture(uLight, p / SPAN + .5).rgb; return c * c * 2.; }
    float letters(vec2 uv, float lod) { return textureLod(uName, clamp(uv, 0., 1.), lod).a * step(abs(uv.x - .5), .5) * step(abs(uv.y - .5), .5); }

    void main() {
      if (uSmoke) {
        vec2 hand = (uPoint - vec2(.5, uEye / uRes.y)) * vec2(uRes.x / uRes.y, 1.);
        color = vec4(sqrt(smoke((gl_FragCoord.xy / vec2(${SMOKE}) - .5) * SPAN, hand) * .5), 1.);
        return;
      }
      vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
      vec2 eye = vec2(uRes.x * .5, uEye);
      float k = uRes.y / 900.;                  /* one design pixel */
      vec2 at = eye + (px - eye) * uZoom.y;     /* on the figure's plane */
      vec2 p = (at - eye) / uRes.y, hand = (uPoint * uRes - eye) / uRes.y;
      vec3 light = glow(p + uLean * .03);
      vec3 o = light * (.86 + .14 * sin(px.y * 1.6));

      /* the figure */
      vec2 f = (at + uLean * vec2(-14., -8.) * k - uBox.xy) / uBox.zw;
      float strip = floor(f.y * 44.), beat = floor(uT * 9.);
      float slip = step(.988 - uHurt * .5, hash(vec2(strip, beat))) * (hash(vec2(strip + 3., beat)) - .5) * (.05 + uHurt * .34);
      vec2 sway = vec2(noise(f * 5. + uT * .35), noise(f * 5. + 40. - uT * .3)) - .5;
      vec2 away = p - hand;
      f += vec2(slip, 0.) + sway * (.008 + uHurt * .05) - away * exp(-dot(away, away) * 26.) * uNear * .16;
      float inside = step(abs(f.x - .5), .5) * step(abs(f.y - .5), .5) * uHas;
      float split = .0022 + uHurt * .02 + uBeat * .004;
      /* most of the stage is outside the figure, or away from the name: skip it there */
      vec4 mid = vec4(0.), red = mid, blue = mid, l = mid, r = mid, u = mid, d = mid;
      if (inside > 0.) {
        float lod = max(0., log2(float(textureSize(uFigure, 0).y) / uBox.w * uZoom.y));
        mid = textureLod(uFigure, f, lod); red = textureLod(uFigure, f + vec2(split, 0.), lod); blue = textureLod(uFigure, f - vec2(split, 0.), lod);
        vec2 e = vec2(.006, 0.);
        l = textureLod(uFigure, f - e, 1.5); r = textureLod(uFigure, f + e, 1.5); u = textureLod(uFigure, f - e.yx, 1.5); d = textureLod(uFigure, f + e.yx, 1.5);
      }
      float solid = max(mid.a, max(red.a, blue.a) * .75) * inside * smoothstep(1., .86, f.y);
      vec3 fig = vec3(red.r * red.a, mid.g * mid.a, blue.b * blue.a);
      vec2 relief = vec2(l.g * l.a - r.g * r.a, u.g * u.a - d.g * d.a);
      float lum = dot(fig, vec3(.3, .5, .2));
      float line_ = (at.x + at.y * .55) / uRes.y - lum * .22 + relief.x * .25;
      float pass_ = fract(line_ * .42 - uT * .13);
      float band = smoothstep(.0, .06, pass_) * smoothstep(.2, .06, pass_);
      if (solid > .003) {
        vec3 mirrored = glow(p * .8 + relief * .5 + vec2(0., .06));
        float edge = mid.a * (1. - (l.a + r.a + u.a + d.a) * .25);
        vec3 lit = fig * (.84 + .16 * mirrored) + mirrored * (lum * .7 + max(0., relief.x + relief.y) * 1.3) + light * (1. - lum) * .16;
        lit += rainbow(line_ * 1.6 + relief.y) * band * smoothstep(.08, .7, lum) * .55;
        lit += (light * 1.6 + VIOLET * .3) * edge * 2.2;
        lit *= .94 + .06 * sin(at.y * 2.1 / k);
        o = mix(o, lit, solid);
      }

      /* the name */
      vec2 nat = eye + (px - eye) * uZoom.x + uLean * vec2(9., 5.) * k;
      if (abs(nat.y - uEye) < uRes.y * .36) {
        float row = floor(nat.y / (7. * k));
        float tear = step(.994 - uHurt * .3, hash(vec2(row, beat + 5.))) * (hash(vec2(row, beat)) - .5) * (22. + uHurt * 130.) * k;
        vec2 n = (nat + vec2(tear, 0.)) / uRes;
        float fringe = (1.1 + uHurt * 12. + band * 2.5) * k / uRes.x;
        float far = log2(max(1., uZoom.x));
        vec3 ink = vec3(letters(n + vec2(fringe, 0.), far), letters(n, far), letters(n - vec2(fringe, 0.), far));
        float ns = (nat.x + nat.y * .7) / uRes.y, np = fract(ns * .3 - uT * .16);
        float gleam = smoothstep(.0, .05, np) * smoothstep(.17, .05, np);
        float close = exp(-dot(away, away) * 22.) * uNear;
        vec3 skin = BONE * (.86 + .14 * noise(nat / k * vec2(.012, .05) + uT * .4));
        skin = mix(skin, rainbow(ns * 1.3 - uT * .1) * .55 + .5, max(gleam * .85, close * .6));
        skin += gleam * .12;
        o += (light * .7 + VIOLET * .05) * letters(n, 5.) * (1. - ink.g) * (1. - solid) * (.7 + gleam);
        vec3 over = mix(skin, abs(skin - o * 1.05), solid * smoothstep(.12, .5, lum));
        o = mix(o, over, ink);
      }
      o = o / (1. + max(0., max(o.r, max(o.g, o.b)) - .9) * .6);
      color = vec4(max(o, vec3(.027, .027, .039)), 1.) * uShow;
    }`;

  const stage = () => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    const places = {};
    const u = (name) => (places[name] ??= gl.getUniformLocation(program, name));

    /* straight alpha: the shader reads a colour and its cover apart */
    const texture = (unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
      return (source) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
      };
    };
    const putFigure = texture(0);
    const putName = texture(1);
    gl.uniform1i(u('uFigure'), 0);
    gl.uniform1i(u('uName'), 1);
    gl.uniform1i(u('uLight'), 2);
    texture(2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ...SMOKE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const small = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, small);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);

    const figure = Object.assign(new Image(), { src: 'assets/muse.webp' });
    let shape = 0; /* its width over its height, once it is here */
    const ready = figure.decode().then(() => { putFigure(figure); shape = figure.naturalWidth / figure.naturalHeight; });

    /* the face: where it is in the picture, and where it goes on the stage */
    const FACE = [0.53, 0.48];
    return {
      canvas, ready,
      name: putName,
      render(w, h, { t, lean, point, near, energy, beat, far = 0 }) {
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const tall = h > w;
        const high = tall ? Math.min(h * 0.7, w * 1.5) : h * 0.86;
        const wide = high * (shape || 1);
        const eye = h * (tall ? 0.52 : 0.43); /* the middle of the name, MIDDLE in showcase.js */
        const zoom = (depth) => Math.max(0.02, (depth + far) / depth);
        const [zn, zf] = [zoom(3.5), zoom(6)];
        gl.uniform2f(u('uRes'), w, h);
        gl.uniform2f(u('uPoint'), point.x, point.y);
        gl.uniform2f(u('uLean'), lean.x, lean.y);
        gl.uniform2f(u('uZoom'), zn, zf);
        gl.uniform4f(u('uBox'), w / 2 - wide * FACE[0], h * (tall ? 0.255 : 0.285) - high * FACE[1], wide, high);
        gl.uniform1f(u('uEye'), eye);
        gl.uniform1f(u('uT'), t);
        gl.uniform1f(u('uNear'), near);
        gl.uniform1f(u('uHurt'), Math.min(1, energy));
        gl.uniform1f(u('uBeat'), beat);
        gl.uniform1f(u('uHas'), shape ? 1 : 0);
        gl.uniform1f(u('uShow'), Math.max(0, Math.min(1, zf * 2.2 - 0.9, 3 / (zf * zf))));
        for (const smoke of [1, 0]) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, smoke ? small : null);
          gl.viewport(0, 0, ...(smoke ? SMOKE : [w, h]));
          gl.uniform1i(u('uSmoke'), smoke);
          gl.uniform1i(u('uLight'), smoke ? 0 : 2); /* never read what is being written */
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      }
    };
  };

  window.sarinMuse = { stage };
})();
