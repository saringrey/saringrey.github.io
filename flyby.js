/* Signal corridor — the original cyberdeck and new hardware in one WebGL2 canvas. */
(() => {
  const root = document.documentElement;
  const section = document.getElementById('flyby');
  if (!section) return;
  const stage = section.querySelector('.flyby__stage');
  const canvas = document.getElementById('flyby-canvas');
  const name = document.getElementById('flyby-name');
  const note = document.getElementById('flyby-note');
  const count = document.getElementById('flyby-count');
  const buttons = [...section.querySelectorAll('.flyby__index button')];
  const entries = [...section.querySelectorAll('.flyby__fallback li')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const chapters = [
    { accent: [0.95, 0.60, 0.38], poses: [
      { mesh: 'monolith', x: -0.06, size: 1.42, yaw: -0.30, pitch: -0.09, roll: 0.08 },
      { mesh: 'chip', x: 1.01, y: -0.43, z: -0.51, size: 0.59, yaw: 0.52, pitch: 0.24, roll: -0.23 }
    ] },
    { accent: [0.66, 0.55, 1.00], poses: [
      { mesh: 'gate', size: 1.48, yaw: 0.36, pitch: -0.24, roll: -0.07 }
    ] },
    { accent: [1.00, 0.31, 0.62], poses: [
      { mesh: 'prism', x: 0.09, size: 1.53, yaw: 0.53, pitch: 0.30, roll: -0.29 },
      { mesh: 'chip', x: -1.14, y: 0.65, z: -0.79, size: 0.56, yaw: -0.27, pitch: -0.36, roll: 0.28 }
    ] },
    { accent: [0.48, 0.90, 0.64], poses: [
      { mesh: 'swarm', x: -1.32, y: 0.59, z: -0.68, size: 0.68, yaw: -0.35, roll: -0.19 },
      { mesh: 'swarm', x: 1.38, y: -0.47, z: -0.62, size: 0.68, yaw: 0.57, roll: 0.21 },
      { mesh: 'swarm', x: 1.07, y: 0.76, z: -1.05, size: 0.54, yaw: -0.88, roll: -0.14 },
      { mesh: 'swarm', x: -0.91, y: -0.79, z: -0.95, size: 0.49, yaw: 0.81, roll: 0.21 },
      { mesh: 'swarm', size: 1.08, yaw: -0.34, pitch: 0.44, roll: 0.16 }
    ] },
    { accent: [0.33, 0.87, 1.00], poses: [
      { mesh: 'eye', size: 1.33, yaw: -0.27, pitch: 0.11, roll: 0.27 }
    ] },
    { accent: [0.76, 1.00, 0.39], poses: [
      { mesh: 'cyberdeck', size: 1.30, yaw: 0.34, pitch: 0.23, roll: -0.10, tumble: true },
      { mesh: 'chip', x: 1.28, y: 0.49, z: -0.86, size: 0.48, yaw: -0.61, pitch: 0.28, roll: 0.51 }
    ] }
  ];

  // Hardware forms share the laptop export's interleaved vertex layout. The
  // centroid and seed let the same vertex shader split solids into fragments.
  function buildHardware(makeParts) {
    const triangles = [];
    const sides = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4],
      [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]];
    const face = (vertices, color) => {
      triangles.push({ corners: vertices.slice(0, 3), color });
      triangles.push({ corners: [vertices[0], vertices[2], vertices[3]], color });
    };
    const solid = (outline, z, depth, color) => {
      const front = z + depth / 2;
      const back = z - depth / 2;
      const vertices = [...outline.map(([x, y]) => [x, y, back]), ...outline.map(([x, y]) => [x, y, front])];
      for (const side of sides) face(side.map(index => vertices[index]), color);
    };
    const box = (x, y, z, w, h, d, color, angle = 0) => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const outline = [[-w, -h], [w, -h], [w, h], [-w, h]]
        .map(([a, b]) => [x + (a * c - b * s) / 2, y + (a * s + b * c) / 2]);
      solid(outline, z, d, color);
    };
    const arc = (inner, outer, from, to, z, depth, color) => {
      const point = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
      solid([point(inner, from), point(outer, from), point(outer, to), point(inner, to)], z, depth, color);
    };
    makeParts(box, arc);

    const count = triangles.length * 3;
    const buffer = new ArrayBuffer(count * 24);
    const out = new DataView(buffer);
    for (const [index, { corners, color }] of triangles.entries()) {
      const [a, b, c] = corners;
      const u = b.map((v, axis) => v - a[axis]);
      const v = c.map((value, axis) => value - a[axis]);
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const length = Math.hypot(...normal) || 1;
      const center = a.map((value, axis) => (value + b[axis] + c[axis]) / 3);
      const seed = ((index * 11939) % 32767);
      corners.forEach((vertex, corner) => {
        const byte = (index * 3 + corner) * 24;
        for (let axis = 0; axis < 3; axis++) {
          out.setInt16(byte + axis * 2, Math.round(vertex[axis] * 32767), true);
          out.setInt16(byte + 8 + axis * 2, Math.round(center[axis] * 32767), true);
          out.setInt8(byte + 16 + axis, Math.round(normal[axis] * 127 / length));
          out.setUint8(byte + 20 + axis, color[axis]);
        }
        out.setInt16(byte + 6, seed, true);
      });
    }
    return { count, data: new Uint8Array(buffer) };
  }

  function hardwareMeshes() {
    const steel = [57, 67, 89];
    const casing = [102, 116, 142];
    const black = [30, 32, 46];
    const copper = [198, 117, 68];
    const violet = [162, 113, 250];
    const magenta = [249, 73, 158];
    const mint = [142, 255, 182];
    const blue = [96, 225, 255];
    const ice = [184, 239, 252];
    const white = [221, 225, 231];
    const turn = Math.PI * 2;

    const models = {
      monolith: buildHardware((box) => {
        box(0, 0, 0, 0.87, 1.86, 0.40, steel);
        box(0, 0, 0.21, 0.74, 1.70, 0.08, black);
        box(0, -0.76, 0.29, 0.71, 0.16, 0.10, casing);
        for (const x of [-0.40, 0.40]) {
          box(x, 0.04, 0.28, 0.07, 1.87, 0.20, casing);
          box(x, 0.41, 0.40, 0.028, 0.69, 0.04, copper);
        }
        for (let row = 0; row < 8; row++) {
          const y = row * 0.162 - 0.53;
          box(0, y, 0.27, 0.64, 0.115, 0.08, steel);
          box(-0.06, y, 0.32, 0.46, 0.031, 0.048, casing);
          box(0.24, y, 0.32, 0.073, 0.032, 0.036, row % 3 ? copper : white);
        }
        for (let i = 0; i < 6; i++) {
          box(-0.25 + i * 0.10, -0.77, 0.37, 0.062, 0.095, 0.062, i % 2 ? black : copper);
        }
      }),
      gate: buildHardware((box, arc) => {
        for (let i = 0; i < 12; i++) {
          const a = turn * i / 12;
          const step = turn / 12;
          arc(0.64, 0.98, a + 0.025, a + step - 0.025, 0, 0.41, i % 2 ? steel : casing);
          arc(0.72, 0.87, a + 0.055, a + step - 0.055, 0.24, 0.09, black);
          arc(0.63, 0.70, a + 0.040, a + step - 0.040, 0.15, 0.13, i % 3 ? violet : ice);
          const mid = a + step * 0.5;
          box(Math.cos(mid) * 0.79, Math.sin(mid) * 0.79, 0.315, 0.14, 0.049, 0.05, violet, mid);
        }
      }),
      prism: buildHardware((box) => {
        for (const z of [-0.34, 0, 0.34]) {
          box(0, 0.08, z, 1.53, 1.08, 0.105, z === 0 ? black : steel);
          box(0, 0.07, z + 0.091, 0.75, 0.64, 0.13, casing);
          box(0, 0.07, z + 0.167, 0.58, 0.47, 0.055, z === 0.34 ? magenta : violet);
          for (let i = 0; i < 8; i++) {
            const x = -0.61 + i * 0.174;
            box(x, -0.45, z, 0.067, 0.198, 0.127, copper);
            box(x, 0.53, z + 0.074, 0.053, 0.095, 0.045, i % 3 ? casing : ice);
          }
          for (const x of [-0.58, 0.58]) {
            box(x, 0.055, z + 0.063, 0.031, 0.71, 0.037, copper);
          }
        }
        for (const y of [-0.34, 0.48]) {
          for (const x of [-0.68, 0.68]) box(x, y, 0, 0.14, 0.13, 0.94, casing);
        }
      }),
      swarm: buildHardware((box) => {
        box(0, 0, 0, 0.56, 0.40, 0.76, black);
        box(0, 0.12, 0.06, 0.49, 0.35, 0.50, steel);
        box(0, 0.114, 0.41, 0.40, 0.105, 0.12, mint);
        box(0, 0, -0.46, 0.18, 0.085, 0.35, casing);
        for (const x of [-1, 1]) {
          box(x * 0.49, 0, 0, 0.55, 0.12, 0.31, casing, x * 0.23);
          box(x * 0.80, 0.02, -0.08, 0.24, 0.22, 0.79, steel, -x * 0.09);
          box(x * 0.80, 0.04, 0.34, 0.18, 0.076, 0.075, mint);
          box(x * 0.80, 0.05, -0.52, 0.20, 0.15, 0.13, copper);
        }
      }),
      eye: buildHardware((box, arc) => {
        for (let i = 0; i < 16; i++) {
          const a = turn * i / 16;
          const next = a + turn / 16;
          arc(0.66, 0.96, a + 0.013, next - 0.013, 0, 0.43, i % 2 ? casing : steel);
          arc(0.57, 0.64, a + 0.016, next - 0.016, 0.23, 0.16, i % 3 ? blue : ice);
          const mid = (a + next) / 2;
          box(Math.cos(mid) * 0.87, Math.sin(mid) * 0.87, 0.255, 0.135, 0.044, 0.096, blue, mid);
          arc(0.22, 0.56, a + 0.024, next - 0.026, -0.04, 0.16, i % 2 ? steel : blue);
          arc(0.03, 0.20, a, next, -0.13, 0.08, black);
        }
        box(0, -0.87, -0.20, 0.69, 0.21, 0.54, casing);
        box(0, 0.87, -0.20, 0.69, 0.21, 0.54, casing);
      }),
      chip: buildHardware((box) => {
        box(0, 0, 0, 1.22, 0.64, 0.33, black);
        box(0, 0, 0.19, 0.84, 0.39, 0.11, steel);
        for (let i = 0; i < 6; i++) {
          const x = -0.52 + i * 0.21;
          box(x, -0.39, 0, 0.074, 0.21, 0.12, copper);
          box(x, 0.39, 0, 0.074, 0.21, 0.12, copper);
        }
        box(0.32, 0.095, 0.27, 0.11, 0.057, 0.043, mint);
      })
    };
    return Object.entries(models);
  }

  const meshVertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 aPosition;
    layout(location=1) in vec3 aCenter;
    layout(location=2) in vec3 aNormal;
    layout(location=3) in vec3 aColor;
    uniform vec3 uAngles, uPosition;
    uniform vec2 uProjection, uOffset;
    uniform float uSize, uDecay, uBreak;
    uniform mediump int uChapter;
    out vec3 vNormal, vColor, vPosition;
    out float vFragment;
    mat2 rotation(float angle) {
      float c = cos(angle), s = sin(angle);
      return mat2(c, s, -s, c);
    }
    vec3 orient(vec3 p) {
      p.xz = rotation(uAngles.x) * p.xz;
      p.yz = rotation(uAngles.y) * p.yz;
      p.xy = rotation(uAngles.z) * p.xy;
      return p;
    }
    void main() {
      vec3 p = aPosition.xyz;
      vec3 normal = aNormal;
      vFragment = 0.;
      if (uBreak > 0.) {
        // Each group detaches from the full model before its triangles fan out.
        vec3 cell = floor((aCenter + 1.) * vec3(5., 4., 5.));
        float seed = fract(sin(dot(cell, vec3(31.4, 65.8, 14.3))) * 4375.28);
        float loose = smoothstep(seed * 0.38, 0.61 + seed * 0.36, uBreak);
        float fan = loose * loose * (0.35 + aPosition.w * 0.65);
        float spin = loose * (seed * 7.0 - 3.5);
        vec3 shard = p - aCenter;
        shard.xy = rotation(spin) * shard.xy;
        shard.yz = rotation(spin * 0.63) * shard.yz;
        normal.xy = rotation(spin) * normal.xy;
        normal.yz = rotation(spin * 0.63) * normal.yz;
        vec3 outward = normalize(aCenter + vec3(0.0001));
        vec3 drift = vec3(seed - 0.5, 0.35 + seed * 0.4, (seed - 0.4) * 1.9);
        p = aCenter + shard * (1. - loose * 0.39) + outward * (loose * 1.04 + fan * 0.57)
          + drift * loose + aNormal * fan * 0.43;
        vFragment = loose * (0.65 + aPosition.w * 0.35);
      }
      if (uChapter == 2 || uChapter == 3) {
        float scatter = smoothstep(aPosition.w * 0.7, 0.95, uDecay);
        p += (aCenter + aNormal * 0.3) * scatter * (0.9 + aPosition.w);
      }
      p = orient(p) * uSize + uPosition;
      float depth = -p.z;
      gl_Position = vec4(p.xy * uProjection + uOffset * depth, depth - 0.24, depth);
      vPosition = p;
      vNormal = orient(normal);
      vColor = aColor;
    }`;

  const meshFragment = `#version 300 es
    precision highp float;
    in vec3 vNormal, vColor, vPosition;
    in float vFragment;
    uniform vec3 uAccent;
    uniform float uFade, uTime;
    uniform mediump int uChapter;
    out vec4 color;
    void main() {
      vec3 n = normalize(vNormal);
      if (!gl_FrontFacing) n = -n;
      float key = max(0., dot(n, normalize(vec3(-0.50, 0.74, 0.45))));
      float fill = max(0., dot(n, normalize(vec3(0.68, -0.32, 0.48))));
      float rim = pow(1. - max(0., dot(n, normalize(-vPosition))), 2.5);
      float luma = dot(vColor, vec3(0.299, 0.587, 0.114));
      vec3 material = vColor;
      if (uChapter == 4) {
        material = mix(vColor, luma * uAccent, 0.40);
      }
      vec3 lit = material * (0.24 + key * 0.88 + fill * 0.20) + uAccent * rim * 0.38;
      float scan = exp(-abs(fract(vPosition.y * 0.5 + uTime * 0.28) - 0.5) * 38.);
      lit += uAccent * scan * 0.11;
      lit += uAccent * vFragment * (1. - vFragment) * 1.8;
      float fade = uFade * (1. - smoothstep(0.70, 1.06, vFragment));
      color = vec4(lit * fade, fade);
    }`;

  const screenVertex = `#version 300 es
    out vec2 vUv;
    void main() {
      vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
      vUv = p;
      gl_Position = vec4(p * 2. - 1., 0., 1.);
    }`;

  const screenFragment = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform sampler2D uScene;
    uniform vec2 uRes, uCenter, uPulse;
    uniform vec3 uAccent;
    uniform float uTime, uDecay, uFade, uPulseAge, uAspect;
    uniform mediump int uChapter;
    out vec4 color;

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    float line(float x, float width) {
      return 1. - smoothstep(width, width * 2., abs(x));
    }
    void main() {
      vec2 sampleUv = vUv;
      vec2 q = (vUv - uCenter) * vec2(uAspect, 1.);
      float r = length(q);
      float tick = floor(uTime * 8.);
      float grain = hash(floor(vUv * uRes) + tick * 0.031);
      float row = floor(vUv.y * 34.);
      vec3 overlay = vec3(0.);
      vec3 scene;
      if (uChapter == 0) {
        // Monolith: tape-head mistracking and torn horizontal echoes.
        float badRow = step(0.79, hash(vec2(row, tick)));
        float tracking = line(vUv.y - fract(uTime * 0.29) * 1.16 + 0.08, 0.011);
        sampleUv.x += (hash(vec2(tick, row + 6.)) - 0.5) * badRow * (0.07 + uDecay * 0.19);
        sampleUv.x += tracking * 0.036 * sin(vUv.y * 550.);
        scene = texture(uScene, sampleUv).rgb;
        overlay += uAccent * (tracking * (0.033 + grain * 0.10) + badRow * grain * 0.034);
      } else if (uChapter == 1) {
        // Gate: broken concentric pulses bend the signal through the aperture.
        float angle = atan(q.y, q.x);
        float rings = fract(r * 7.4 - uTime * 0.44);
        float arc = 1. - smoothstep(0.83, 1., sin(angle * 7. + floor(r * 12.)));
        float ripple = line(rings - 0.5, 0.017) * arc;
        sampleUv += (vUv - uCenter) * sin(r * 100. - uTime * 4.) * (0.04 + uDecay * 0.08);
        scene = texture(uScene, sampleUv).rgb;
        overlay += uAccent * ripple * exp(-r * 1.8) * 0.37;
        overlay += uAccent * line(r - 0.32, 0.0018) * arc * 0.48;
      } else if (uChapter == 2) {
        // Prism: diagonal facets pull the red and blue channels apart.
        float diagonal = q.x * 0.65 + q.y;
        float cut = floor(diagonal * 7.);
        vec2 split = vec2(1. / uAspect, 0.63) * (0.009 + uDecay * 0.045);
        float shard = hash(vec2(cut, 3.5));
        sampleUv += vec2(1. / uAspect, -0.38) * (shard - 0.5) * (0.065 + uDecay * 0.14);
        sampleUv += split * (hash(vec2(cut, floor(tick * 0.5))) - 0.5);
        scene = vec3(texture(uScene, sampleUv + split).r, texture(uScene, sampleUv).g,
          texture(uScene, sampleUv - split * 1.4).b);
        float facet = line(fract(diagonal * 7.) - 0.5, 0.008);
        overlay += mix(uAccent, vec3(0.26, 0.67, 1.), step(0.5, hash(vec2(cut, 7.))))
          * facet * exp(-r * 2.9) * 0.28;
      } else if (uChapter == 3) {
        // Swarm: corrupted macroblocks drift between copies of the model.
        vec2 grid = vec2(36. * min(uAspect, 1.45), 30.);
        vec2 tile = floor(vUv * grid);
        float damaged = step(0.76 - uDecay * 0.30, hash(tile + tick * 0.13));
        vec2 blockUv = (tile + 0.5) / grid;
        blockUv.x += (hash(tile.yx + tick) - 0.5) * (0.09 + uDecay * 0.15);
        scene = texture(uScene, mix(vUv, blockUv, damaged)).rgb;
        overlay += uAccent * damaged * step(0.82, hash(tile * 2.7 + tick * 0.2))
          * exp(-r * 3.) * (0.19 + grain * 0.08);
      } else if (uChapter == 4) {
        // Eye: phosphor dots and streaks trail the moving raster inside an iris.
        float sweep = q.y - sin(uTime * 0.81) * 0.30;
        vec2 drift = vec2(0., (0.009 + uDecay * 0.016) * sign(sweep));
        scene = texture(uScene, vUv).rgb;
        vec3 echo = texture(uScene, vUv + drift).rgb * 0.62;
        float raster = line(sweep, 0.006);
        float phosphor = 0.52 + 0.48 * step(0.40, fract(vUv.y * uRes.y * 0.32));
        float luminance = dot(max(scene, echo), vec3(0.299, 0.587, 0.114));
        float aperture = length(vec2(q.x * 0.98, abs(q.y) + 0.155));
        float apertureMask = 1. - smoothstep(0.312, 0.325, aperture);
        float pupil = smoothstep(0.044, 0.074, length(q * vec2(1.70, 1.)));
        scene = mix(scene, uAccent * luminance, 0.70) * phosphor * pupil * mix(0.25, 1., apertureMask);
        overlay += uAccent * (raster * 0.18 + line(aperture - 0.321, 0.0018) * 0.52) * exp(-r * 1.7);
        overlay += uAccent * line(r - 0.138, 0.001) * apertureMask * 0.35;
      } else {
        // Cyberdeck: tile memory dropouts chase a green terminal write head.
        float head = fract(uTime * 0.22) * 1.18 - 0.09;
        float trail = max(0., 1. - (vUv.y - head) * 15.) * step(head, vUv.y);
        vec2 cell = floor(vUv * vec2(42. * min(uAspect, 1.4), 33.));
        float error = step(0.82, hash(cell + floor(tick * 0.4))) * trail;
        sampleUv.x -= error * (0.045 + uDecay * 0.11);
        scene = texture(uScene, sampleUv).rgb;
        scene *= 1. - error * 0.70;
        overlay += uAccent * (line(vUv.y - head, 0.002) * 0.15 + error * (0.19 + grain * 0.11));
        overlay += uAccent * step(0.97, hash(cell)) * (1. - r * 0.50) * 0.048;
      }

      vec3 night = vec3(0.021, 0.021, 0.031);
      float glimmer = exp(-r * r * 5.5);
      float floorGrid = line(fract(q.x * 8. / max(0.15, -q.y) * 0.25) - 0.5, 0.009)
        + line(fract(0.4 / max(0.12, -q.y)) - 0.5, 0.012);
      float floorLight = smoothstep(0.15, 0.43, -q.y) * exp(-abs(q.x) * 2.5);
      night += uAccent * (glimmer * 0.047 + floorGrid * floorLight * 0.046);
      night += vec3((grain - 0.4) * 0.024);
      float wave = length((vUv - uPulse) * vec2(uAspect, 1.)) - uPulseAge * 0.82;
      overlay += uAccent * line(wave, 0.003) * (1. - uPulseAge) * 0.37;
      color = vec4(night + scene + max(overlay, vec3(0.)) * uFade, 1.);
    }`;

  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const smooth = (min, max, value) => {
    const t = clamp((value - min) / (max - min));
    return t * t * (3 - 2 * t);
  };

  function program(gl, vertex, fragment) {
    const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    });
    const id = gl.createProgram();
    try {
      for (const shader of shaders) {
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(id, shader);
      }
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id));
      const uniforms = {};
      for (let index = 0; index < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); index++) {
        const { name: key } = gl.getActiveUniform(id, index);
        uniforms[key] = gl.getUniformLocation(id, key);
      }
      return { id, uniforms };
    } catch (error) {
      gl.deleteProgram(id);
      throw error;
    } finally {
      for (const shader of shaders) gl.deleteShader(shader);
    }
  }

  async function loadMesh(model) {
    const url = `assets/flyby/${model}.mesh.gz`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    let buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    // Static hosts can also supply Content-Encoding and let fetch decode it.
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
      buffer = await new Response(stream).arrayBuffer();
    }
    const header = new DataView(buffer);
    const count = buffer.byteLength >= 8 ? header.getUint32(4, true) : 0;
    if (!count || header.getUint32(0) !== 0x53474d31 || count % 3 || buffer.byteLength !== 8 + count * 24) {
      throw new Error(`${url} is not a valid SGM1 mesh`);
    }
    return { count, data: new Uint8Array(buffer, 8) };
  }

  function createRenderer(gl, sources) {
    const mesh = program(gl, meshVertex, meshFragment);
    const screen = program(gl, screenVertex, screenFragment);
    const scene = gl.createFramebuffer();
    const texture = gl.createTexture();
    const depth = gl.createRenderbuffer();
    const screenArray = gl.createVertexArray();
    const geometry = {};
    for (const [key, source] of sources) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, source.data, gl.STATIC_DRAW);
      const layout = [
        [4, gl.SHORT, 0], [3, gl.SHORT, 8], [3, gl.BYTE, 16], [3, gl.UNSIGNED_BYTE, 20]
      ];
      layout.forEach(([size, type, offset], index) => {
        gl.enableVertexAttribArray(index);
        gl.vertexAttribPointer(index, size, type, true, 24, offset);
      });
      geometry[key] = { vao, count: source.count };
    }
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    let renderWidth = 0;
    let renderHeight = 0;
    return {
      draw(width, height, index, beat, time, chapterTime, pointer, drag, pulse) {
        const narrow = width < 760;
        const budget = narrow ? 365_000 : 720_000;
        const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(budget / (width * height)));
        const w = Math.max(2, Math.round(width * ratio));
        const h = Math.max(2, Math.round(height * ratio));
        if (w !== renderWidth || h !== renderHeight) {
          canvas.width = renderWidth = w;
          canvas.height = renderHeight = h;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        }

        const chapter = chapters[index];
        const aspect = width / height;
        const centerX = narrow ? 0 : 0.17;
        const centerY = narrow ? 0.16 : 0.11;
        const enter = smooth(0, 0.40, beat);
        const exit = smooth(0.67, 1, beat);
        // Keep the model readable at a chapter stop and pass through the lens near its end.
        const laptopChapter = index === 5;
        const distance = 8.0 - enter * 3.75 - exit * (laptopChapter ? 1.24 : 2.92);
        const fade = Math.min(index === 0 ? 1 : 0.42 + enter, 1 - exit * (laptopChapter ? 0.74 : 0.86));
        const energy = Math.max(exit, 0.14 * (1 - enter), (1 - pulse.age) * 0.70);
        const focal = Math.min(2.05, aspect * (narrow ? 2.72 : 2.25));
        gl.viewport(0, 0, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, scene);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(mesh.id);
        const m = mesh.uniforms;
        gl.uniform1i(m.uChapter, index);
        gl.uniform1f(m.uTime, time);
        gl.uniform1f(m.uFade, fade);
        gl.uniform1f(m.uDecay, energy);
        gl.uniform3fv(m.uAccent, chapter.accent);
        gl.uniform2f(m.uProjection, focal / aspect, focal);
        gl.uniform2f(m.uOffset, centerX, centerY);
        chapter.poses.forEach((pose, slot) => {
          const direction = slot % 2 ? -1 : 1;
          const drift = Math.sin(time * 0.67 + slot * 1.8);
          const size = pose.size * (narrow ? 0.81 : 1);
          const tumble = pose.tumble ? (beat - 0.46) * 4.8 + Math.max(0, chapterTime - 0.58) : 0;
          const turn = pose.tumble ? tumble : exit * direction;
          const x = (pose.x || 0) * (narrow ? 0.75 : 1)
            + exit * exit * direction * (pose.tumble ? 0.6 : 1.44) - pointer.x * 0.20;
          const y = (pose.y || 0) + drift * 0.045 + exit * 0.43 + pointer.y * 0.16;
          const fracture = pose.tumble ? Math.max(smooth(0.61, 0.97, beat), (1 - pulse.age) * 0.41) : 0;
          gl.uniform3f(m.uPosition, x, y, -distance + (pose.z || 0));
          gl.uniform1f(m.uSize, size);
          gl.uniform1f(m.uBreak, fracture);
          gl.uniform3f(m.uAngles, pose.yaw + drift * 0.16 + turn * 0.91 + drag.yaw,
            (pose.pitch || 0) + pointer.y * 0.12 + drag.pitch + tumble * 1.17, (pose.roll || 0) + turn * 0.53);
          const model = geometry[pose.mesh];
          gl.bindVertexArray(model.vao);
          gl.drawArrays(gl.TRIANGLES, 0, model.count);
        });

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(screen.id);
        gl.bindVertexArray(screenArray);
        const s = screen.uniforms;
        gl.uniform1i(s.uScene, 0);
        gl.uniform1i(s.uChapter, index);
        gl.uniform2f(s.uRes, w, h);
        gl.uniform2f(s.uCenter, (1 + centerX) / 2, (1 + centerY) / 2);
        gl.uniform2f(s.uPulse, pulse.x, pulse.y);
        gl.uniform1f(s.uPulseAge, pulse.age);
        gl.uniform1f(s.uAspect, aspect);
        gl.uniform1f(s.uTime, time);
        gl.uniform1f(s.uDecay, energy);
        gl.uniform1f(s.uFade, fade);
        gl.uniform3fv(s.uAccent, chapter.accent);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  let sourcePromise;
  let initializing = false;
  let failed = false;
  let renderer = null;
  let visible = false;
  let nearby = false;
  let frame = 0;
  let selected = -1;
  let chapterStart = 0;
  let width = 0;
  let height = 0;
  let span = 1;
  let start = 0;
  let shownProgress = -1;
  let drag = null;
  let pulse = null;
  const orientation = chapters.map(() => ({ yaw: 0, pitch: 0 }));
  const pointer = { x: 0, y: 0 };
  const steer = { x: 0, y: 0 };

  const available = () => !motion.matches && root.dataset.motion !== 'reduced';
  const pinned = () => Boolean(renderer) && available();

  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    start = section.getBoundingClientRect().top + window.scrollY;
    span = Math.max(1, section.offsetHeight - height);
  }

  function setChapter(index, now) {
    if (selected === index) return;
    selected = index;
    chapterStart = now;
    name.textContent = entries[index].querySelector('h3').textContent;
    note.textContent = entries[index].querySelector('p').textContent;
    count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
    section.dataset.flyChapter = buttons[index].dataset.model;
    buttons.forEach((button, slot) => {
      if (slot === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }

  function draw(now) {
    frame = 0;
    if (!pinned() || !visible || document.hidden || width < 2 || height < 2) return;
    const progress = clamp((window.scrollY - start) / span);
    const position = progress * chapters.length;
    const chapter = Math.min(Math.floor(position), chapters.length - 1);
    setChapter(chapter, now);
    const rounded = Math.round(progress * 1000) / 1000;
    if (rounded !== shownProgress) {
      shownProgress = rounded;
      section.style.setProperty('--fly-progress', rounded);
    }

    pointer.x += (steer.x - pointer.x) * 0.11;
    pointer.y += (steer.y - pointer.y) * 0.11;
    const currentPulse = pulse ? { ...pulse, age: clamp((now - pulse.start) / 860) } : { x: 0, y: 0, age: 1 };
    if (currentPulse.age === 1) pulse = null;
    renderer.draw(width, height, chapter, position - chapter, now / 1000, (now - chapterStart) / 1000,
      pointer, orientation[chapter], currentPulse);
    queue();
  }

  function queue() {
    if (!frame && pinned() && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function stopDrag() {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    stage.classList.remove('is-dragging');
  }

  function applyMotion() {
    const active = pinned();
    root.classList.toggle('has-flyby', active);
    if (active) {
      measure();
      queue();
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      stopDrag();
      pulse = null;
      steer.x = 0;
      steer.y = 0;
    }
  }

  async function prepare() {
    if (!nearby || !available() || failed || initializing || renderer) return;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) {
      failed = true;
      return;
    }
    if (gl.isContextLost()) return;
    initializing = true;
    try {
      sourcePromise ||= loadMesh('cyberdeck');
      const laptop = await sourcePromise;
      if (gl.isContextLost()) return;
      renderer = createRenderer(gl, [['cyberdeck', laptop], ...hardwareMeshes()]);
      applyMotion();
    } catch (error) {
      // The complete chapter index remains the default if the models or GPU are unavailable.
      failed = true;
      console.warn('[flyby] Could not load the signal corridor', error);
    } finally {
      initializing = false;
    }
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      measure();
      const top = start + ((index + 0.46) / chapters.length) * span;
      section.classList.add('is-touched');
      if (window.sarinScrollTo) window.sarinScrollTo(top);
      else window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const bounds = canvas.getBoundingClientRect();
    steer.x = clamp((event.clientX - bounds.left) / width * 2 - 1, -1, 1);
    steer.y = clamp((event.clientY - bounds.top) / height * 2 - 1, -1, 1);
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.pose.yaw = drag.yaw + dx * 0.010;
    drag.pose.pitch = clamp(drag.pitch + dy * 0.008, -1.25, 1.25);
    drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => { steer.x = 0; steer.y = 0; });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !orientation[selected]) return;
    const pose = orientation[selected];
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ...pose, pose, moved: 0 };
    if (event.isTrusted) canvas.setPointerCapture(event.pointerId);
    section.classList.add('is-touched');
    stage.classList.add('is-dragging');
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.moved < 6) {
      const bounds = canvas.getBoundingClientRect();
      pulse = { x: (event.clientX - bounds.left) / width, y: 1 - (event.clientY - bounds.top) / height, start: performance.now() };
    }
    stopDrag();
  });
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('lostpointercapture', stopDrag);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      prepare();
    }, { rootMargin: '100% 0px' }).observe(section);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      queue();
    }).observe(stage);
  } else {
    nearby = visible = true;
  }

  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(() => { if (pinned()) { measure(); queue(); } });
    resize.observe(document.body);
    resize.observe(stage);
  }
  window.addEventListener('resize', () => { if (pinned()) { measure(); queue(); } }, { passive: true });
  document.addEventListener('visibilitychange', queue);
  const syncMotion = () => { applyMotion(); prepare(); };
  window.addEventListener('portfolio:motion', syncMotion);
  motion.addEventListener('change', syncMotion);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    renderer = null;
    applyMotion();
  });
  canvas.addEventListener('webglcontextrestored', prepare);
  syncMotion();
})();
