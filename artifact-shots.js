/* Artifact shots — live 3D specimens in each case study's gallery strip.
   Each .specimen[data-specimen] gets one of the signal-corridor models:
     swarm      five drones       (SarinSwarm)
     macbook    space black MacBook Pro (greyOS; also the splash)
     eye        mechanical optic  (greyVISION)
     prism      three glass panes (SarinSpot)
   The splash also stages the crystal tops: assets/tops/*.mesh.gz, made from the
   print files.
   The hardware forms are built here from boxes and arcs in the same SGM1
   vertex layout as the print files, so one shader draws all of them.

   Contract:
   - One offscreen WebGL2 context and one rAF loop for every specimen. Each
     visible specimen is rendered into the shared buffer and copied to its own
     2D canvas, with occasional row tears on the copy.
   - The loop only runs while a specimen is near the viewport, the tab is
     visible and motion is on. Reduced motion: no spin, no tears, no shatter;
     a frame is drawn only when something changes (load, resize, drag).
   - Scroll position shatters the model as it enters and leaves the viewport
     (--spec-break on the figure). Drag turns it; a click detonates it.
   - Touch: horizontal drags turn the model, vertical drags scroll the page
     (touch-action: pan-y pinch-zoom). No WebGL2: the poster image stays.
   - window.sarinObjects.stage(name) hands the same models to the splash,
     which draws them on its own clock. */
(() => {
  const root = document.documentElement;
  const figures = [...document.querySelectorAll('.specimen[data-specimen]')];
  if (!('IntersectionObserver' in window)) return;

  const gl = document.createElement('canvas').getContext('webgl2', {
    alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false
  });
  if (!gl) return;

  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => system.matches || root.dataset.motion === 'reduced';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---------------- geometry ---------------- */

  function buildHardware(makeParts) {
    const triangles = [];
    const sides = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]];
    const face = (v, color) => {
      triangles.push({ corners: v.slice(0, 3), color });
      triangles.push({ corners: [v[0], v[2], v[3]], color });
    };
    const solid = (outline, z, depth, color) => {
      const front = z + depth / 2;
      const back = z - depth / 2;
      const v = [...outline.map(([x, y]) => [x, y, back]), ...outline.map(([x, y]) => [x, y, front])];
      for (const side of sides) face(side.map((i) => v[i]), color);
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
    /* any flat outline, given a thickness, standing wherever `put` places it */
    const plate = (outline, low, high, color, put) => {
      const top = outline.map(([a, b]) => put(a, b, high));
      const foot = outline.map(([a, b]) => put(a, b, low));
      for (let i = 1; i < outline.length - 1; i++) triangles.push({ corners: [top[0], top[i], top[i + 1]], color });
      outline.forEach((_, i) => {
        const j = (i + 1) % outline.length;
        face([foot[i], foot[j], top[j], top[i]], color);
      });
      for (let i = 1; i < outline.length - 1; i++) triangles.push({ corners: [foot[0], foot[i + 1], foot[i]], color });
    };
    makeParts(box, arc, plate);

    const count = triangles.length * 3;
    const out = new DataView(new ArrayBuffer(count * 24));
    triangles.forEach(({ corners, color }, index) => {
      const [a, b, c] = corners;
      const u = b.map((v, i) => v - a[i]);
      const w = c.map((v, i) => v - a[i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const len = Math.hypot(...n) || 1;
      const center = a.map((v, i) => (v + b[i] + c[i]) / 3);
      const seed = (index * 11939) % 32767;
      corners.forEach((vertex, corner) => {
        const byte = (index * 3 + corner) * 24;
        for (let i = 0; i < 3; i++) {
          out.setInt16(byte + i * 2, Math.round(vertex[i] * 32767), true);
          out.setInt16(byte + 8 + i * 2, Math.round(center[i] * 32767), true);
          out.setInt8(byte + 16 + i, Math.round(n[i] * 127 / len));
          out.setUint8(byte + 20 + i, color[i]);
        }
        out.setInt16(byte + 6, seed, true);
      });
    });
    return { count, data: new Uint8Array(out.buffer) };
  }

  const steel = [57, 67, 89];
  const casing = [102, 116, 142];
  const black = [30, 32, 46];
  const copper = [198, 117, 68];
  const violet = [162, 113, 250];
  const magenta = [249, 73, 158];
  const mint = [142, 255, 182];
  const blue = [96, 225, 255];
  const ice = [184, 239, 252];
  const turn = Math.PI * 2;
  /* where the MacBook's hinge is, how far its lid leans, and its display on the lid */
  const MAC = { y: -0.4, z: -0.45, cos: Math.cos(0.34), sin: Math.sin(0.34), w: 1.6, h: 1.035, b: 0.055, out: 0.007 };

  const builders = {
    swarm: () => buildHardware((box) => {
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
    eye: () => buildHardware((box, arc) => {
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
    prism: () => buildHardware((box) => {
      for (const z of [-0.34, 0, 0.34]) {
        box(0, 0.08, z, 1.53, 1.08, 0.105, z === 0 ? black : steel);
        box(0, 0.07, z + 0.091, 0.75, 0.64, 0.13, casing);
        box(0, 0.07, z + 0.167, 0.58, 0.47, 0.055, z === 0.34 ? magenta : violet);
        for (let i = 0; i < 8; i++) {
          const x = -0.61 + i * 0.174;
          box(x, -0.45, z, 0.067, 0.198, 0.127, copper);
          box(x, 0.53, z + 0.074, 0.053, 0.095, 0.045, i % 3 ? casing : ice);
        }
        for (const x of [-0.58, 0.58]) box(x, 0.055, z + 0.063, 0.031, 0.71, 0.037, copper);
      }
      for (const y of [-0.34, 0.48]) {
        for (const x of [-0.68, 0.68]) box(x, y, 0, 0.14, 0.13, 0.94, casing);
      }
    }),
    chip: () => buildHardware((box) => {
      box(0, 0, 0, 1.22, 0.64, 0.33, black);
      box(0, 0, 0.19, 0.84, 0.39, 0.11, steel);
      for (let i = 0; i < 6; i++) {
        const x = -0.52 + i * 0.21;
        box(x, -0.39, 0, 0.074, 0.21, 0.12, copper);
        box(x, 0.39, 0, 0.074, 0.21, 0.12, copper);
      }
      box(0.32, 0.095, 0.27, 0.11, 0.057, 0.043, mint);
    }),
    /* a 14-inch MacBook Pro in space black, open. 1 unit is about 18.6 cm. */
    macbook: () => buildHardware((box, arc, plate) => {
      const shell = [46, 46, 50];
      const groove = [17, 17, 19];
      const key = [15, 15, 18];
      const mark = [150, 150, 158];
      const glass = [7, 7, 9];
      const rounded = (x0, y0, x1, y1, r, steps = 5) => {
        const out = [];
        [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]].forEach(([cx, cy, q]) => {
          for (let i = 0; i <= steps; i++) {
            const a = (q + i / steps) * turn / 4;
            out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
          }
        });
        return out;
      };
      /* the deck lies flat: b runs from the hinge to the front edge */
      const deck = (a, b, h) => [a, MAC.y + h, MAC.z + b];
      plate(rounded(-0.84, 0, 0.84, 1.19, 0.075), -0.068, 0, shell, deck);
      plate(rounded(-0.79, 0.05, 0.79, 1.14, 0.07), -0.078, -0.068, groove, deck);
      plate(rounded(-0.695, 0.09, 0.695, 0.7, 0.022, 3), 0, 0.0025, groove, deck);
      plate(rounded(-0.37, 0.745, 0.37, 1.16, 0.024, 3), 0, 0.0018, groove, deck);
      plate(rounded(-0.366, 0.749, 0.366, 1.156, 0.021, 3), 0.0018, 0.0036, [60, 60, 67], deck);
      plate(rounded(-0.15, 1.172, 0.15, 1.196, 0.01, 3), -0.022, 0.0012, groove, deck);

      const unit = 1.372 / 14.5;
      const ones = (n) => Array(n).fill(1);
      [
        [1.5, ...ones(13)], [...ones(13), 1.5], [1.5, ...ones(13)], [1.75, ...ones(11), 1.75], [2.25, ...ones(10), 2.25],
        [1, 1, 1, 1.25, 5, 1.25, 1]
      ].forEach((row, line) => {
        let x = -0.686;
        const b = 0.098 + line * 0.0995;
        row.forEach((wide, i) => {
          plate(rounded(x + 0.005, b, x + wide * unit - 0.005, b + 0.0895, 0.01, 2), 0.0025, 0.0115, key, deck);
          if (wide < 2 && !(line === 0 && i === 13)) {
            const m = x + wide * unit / 2;
            plate([[m - 0.007, b + 0.036], [m + 0.007, b + 0.036], [m + 0.007, b + 0.054], [m - 0.007, b + 0.054]], 0.0115, 0.0119, mark, deck);
          }
          x += wide * unit;
        });
        if (line < 5) return;
        [[0, 0.047, 0.0425], [1, 0, 0.0425], [1, 0.047, 0.0425], [2, 0.047, 0.0425]].forEach(([col, down, deep]) => {
          plate(rounded(x + col * unit + 0.005, b + down, x + (col + 1) * unit - 0.005, b + down + deep, 0.008, 2), 0.0025, 0.0115, key, deck);
        });
      });
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 30; j++) {
          const x = side * (0.722 + i * 0.022);
          const b = 0.1 + j * 0.02;
          plate([[x - 0.0055, b], [x, b - 0.0055], [x + 0.0055, b], [x, b + 0.0055]], 0, 0.0012, groove, deck);
        }
        const edge = (a, b, h) => [side * (0.8385 + h), MAC.y + b, MAC.z + a];
        (side < 0 ? [[0.13, 0.12], [0.31, 0.05], [0.42, 0.05], [0.53, 0.026]] : [[0.13, 0.1], [0.31, 0.05], [0.43, 0.15]]).forEach(([a, long]) => {
          plate(rounded(a, -0.044, a + long, -0.02, 0.011, 3), 0, 0.0022, glass, edge);
        });
      }
      plate(rounded(-0.6, -0.018, 0.6, 0.03, 0.012, 3), -0.03, 0.006, groove, deck);

      /* the lid leans back from the hinge: b runs up it, h towards the visitor */
      const lid = (a, b, h) => [a, MAC.y + 0.012 + b * MAC.cos + h * MAC.sin, MAC.z - b * MAC.sin + h * MAC.cos];
      plate(rounded(-0.84, 0, 0.84, 1.13, 0.075), -0.03, 0, shell, lid);
      plate(rounded(-0.828, 0.012, 0.828, 1.118, 0.066), 0, 0.004, glass, lid);
      plate(rounded(-MAC.w / 2, MAC.b, MAC.w / 2, MAC.b + MAC.h, 0.022, 4), 0.004, MAC.out, glass, lid);
      plate(rounded(-0.1, MAC.b + MAC.h - 0.042, 0.1, MAC.b + MAC.h + 0.006, 0.014, 3), 0.004, 0.0085, glass, lid);
      plate(rounded(-0.008, MAC.b + MAC.h - 0.028, 0.008, MAC.b + MAC.h - 0.012, 0.007, 3), 0.0085, 0.0095, [26, 30, 52], lid);
    })
  };
  const TOPS = ['cathedral', 'bloom', 'relic', 'moonstone', 'crescent'];
  TOPS.forEach((name) => { builders[name] = () => loadMesh(`assets/tops/${name}.mesh.gz`); });

  async function loadMesh(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    let buffer = await response.arrayBuffer();
    const head = new Uint8Array(buffer, 0, 2);
    if (head[0] === 0x1f && head[1] === 0x8b) {
      const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
      buffer = await new Response(stream).arrayBuffer();
    }
    const view = new DataView(buffer);
    const count = buffer.byteLength >= 8 ? view.getUint32(4, true) : 0;
    if (!count || view.getUint32(0) !== 0x53474d31 || buffer.byteLength !== 8 + count * 24) {
      throw new Error(`${url} is not an SGM1 mesh`);
    }
    return { count, data: new Uint8Array(buffer, 8) };
  }

  /* Poses: x/y/z offsets in model units, angles in radians, spin in rad/s. */
  const scenes = {
    swarm: { accent: '--acid', distance: 4.2, poses: [
      { mesh: 'swarm', size: 1.15, yaw: -0.34, pitch: 0.44, roll: 0.16, spin: 0.25 },
      { mesh: 'swarm', x: -1.25, y: 0.75, z: -0.7, size: 0.5, yaw: -0.35, roll: -0.19, orbit: 0.30 },
      { mesh: 'swarm', x: 1.3, y: -0.55, z: -0.6, size: 0.55, yaw: 0.57, roll: 0.21, orbit: 0.24 },
      { mesh: 'swarm', x: 1.05, y: 0.95, z: -1.1, size: 0.42, yaw: -0.88, roll: -0.14, orbit: 0.36 },
      { mesh: 'swarm', x: -0.95, y: -0.95, z: -0.95, size: 0.4, yaw: 0.81, roll: 0.21, orbit: 0.28 }
    ] },
    macbook: { accent: '--violet', distance: 3.9, screen: 'assets/shots/greyos-vm-desktop.webp', poses: [
      { mesh: 'macbook', size: 1.05, yaw: 0.36, pitch: 0.34, roll: -0.03, spin: 0.22 }
    ] },
    eye: { accent: '--cyan', distance: 3.9, poses: [
      { mesh: 'eye', size: 1.05, yaw: -0.27, pitch: 0.11, roll: 0.27, spin: 0.18 }
    ] },
    prism: { accent: '--violet', distance: 3.7, poses: [
      { mesh: 'prism', size: 1.12, yaw: 0.53, pitch: 0.30, roll: -0.29, spin: 0.2 },
      { mesh: 'chip', x: -1.0, y: 0.85, z: -0.8, size: 0.4, yaw: -0.27, pitch: -0.36, roll: 0.28, orbit: 0.35 }
    ] }
  };

  TOPS.forEach((name) => {
    scenes[name] = { accent: '--violet', distance: 3.7, poses: [{ mesh: name, y: 0.2, size: 0.98, yaw: 0.4, pitch: 0.16, roll: -0.05, spin: 0.2 }] };
  });

  /* ---------------- GL ---------------- */

  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 aPosition;
    layout(location=1) in vec3 aCenter;
    layout(location=2) in vec3 aNormal;
    layout(location=3) in vec3 aColor;
    uniform vec3 uAngles, uPosition;
    uniform vec2 uProjection;
    uniform float uSize, uBreak;
    out vec3 vNormal, vColor, vPosition, vLocal;
    out float vFragment;
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    vec3 orient(vec3 p) {
      p.xz = rot(uAngles.x) * p.xz;
      p.yz = rot(uAngles.y) * p.yz;
      p.xy = rot(uAngles.z) * p.xy;
      return p;
    }
    void main() {
      vec3 p = aPosition.xyz;
      vLocal = p;
      vec3 n = aNormal;
      vFragment = 0.;
      if (uBreak > 0.) {
        vec3 cell = floor((aCenter + 1.) * vec3(5., 4., 5.));
        float seed = fract(sin(dot(cell, vec3(31.4, 65.8, 14.3))) * 4375.28);
        float loose = smoothstep(seed * 0.38, 0.61 + seed * 0.36, uBreak);
        float fan = loose * loose * (0.35 + aPosition.w * 0.65);
        float spin = loose * (seed * 7. - 3.5);
        vec3 shard = p - aCenter;
        shard.xy = rot(spin) * shard.xy;
        shard.yz = rot(spin * 0.63) * shard.yz;
        n.xy = rot(spin) * n.xy;
        n.yz = rot(spin * 0.63) * n.yz;
        vec3 outward = normalize(aCenter + vec3(0.0001));
        vec3 drift = vec3(seed - 0.5, 0.35 + seed * 0.4, (seed - 0.4) * 1.9);
        p = aCenter + shard * (1. - loose * 0.39) + outward * (loose * 1.04 + fan * 0.57)
          + drift * loose + aNormal * fan * 0.43;
        vFragment = loose * (0.65 + aPosition.w * 0.35);
      }
      p = orient(p) * uSize + uPosition;
      float depth = -p.z;
      gl_Position = vec4(p.xy * uProjection, depth - 0.2, depth);
      vPosition = p;
      vNormal = orient(n);
      vColor = aColor;
    }`;

  const fragment = `#version 300 es
    precision highp float;
    in vec3 vNormal, vColor, vPosition, vLocal;
    in float vFragment;
    uniform vec3 uAccent;
    uniform float uTime, uLive, uGloss;
    uniform sampler2D uPanel;
    out vec4 color;
    void main() {
      vec3 n = normalize(vNormal);
      if (!gl_FrontFacing) n = -n;
      float key = max(0., dot(n, normalize(vec3(-0.50, 0.74, 0.45))));
      float fill = max(0., dot(n, normalize(vec3(0.68, -0.32, 0.48))));
      float rim = pow(1. - max(0., dot(n, normalize(-vPosition))), 2.5);
      vec3 lit = vColor * (0.24 + key * 0.88 + fill * 0.20) + uAccent * rim * 0.42;
      float scan = exp(-abs(fract(vPosition.y * 0.5 + uTime * 0.28) - 0.5) * 38.);
      lit += uAccent * scan * 0.12;
      lit += uAccent * vFragment * (1. - vFragment) * 1.8;
      if (uGloss > 0.) { /* anodised metal under two long studio lights */
        vec3 r = reflect(normalize(vPosition), n);
        float lamp = smoothstep(.2, .0, abs(r.y - .52)) * smoothstep(1.1, .1, abs(r.x)) + .6 * smoothstep(.12, .0, abs(r.x + .62));
        lit += vec3(.62, .64, .74) * lamp * (.05 + vColor.r * .9) + uAccent * pow(max(0., -r.y), 3.) * .1;
        /* the display shows uPanel */
        vec3 up = vLocal - vec3(0., ${(MAC.y + 0.012).toFixed(4)}, ${MAC.z.toFixed(4)});
        float high = up.y * ${MAC.cos.toFixed(5)} - up.z * ${MAC.sin.toFixed(5)};
        float out_ = up.y * ${MAC.sin.toFixed(5)} + up.z * ${MAC.cos.toFixed(5)};
        vec2 pane = vec2(up.x / ${MAC.w.toFixed(3)} + .5, (high - ${MAC.b.toFixed(4)}) / ${MAC.h.toFixed(4)});
        if (uLive > 0. && abs(out_ - ${MAC.out.toFixed(4)}) < .0008 && pane == clamp(pane, 0., 1.)) {
          lit = texture(uPanel, pane).rgb + vec3(.6, .62, .75) * lamp * .05 + uAccent * rim * .1;
        }
      }
      float fade = 1. - smoothstep(0.70, 1.06, vFragment);
      color = vec4(lit * fade, fade);
    }`;

  function compile() {
    const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    });
    const id = gl.createProgram();
    shaders.forEach((s) => gl.attachShader(id, s));
    gl.linkProgram(id);
    shaders.forEach((s) => gl.deleteShader(s));
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(id));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(id, i);
      u[name] = gl.getUniformLocation(id, name);
    }
    return { id, u };
  }

  let prog;
  try { prog = compile(); } catch { return; }

  /* what a model's display shows: an image or a canvas */
  function show(s, source) {
    gl.activeTexture(gl.TEXTURE0);
    if (!s.panel) {
      s.panel = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, s.panel);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    }
    gl.bindTexture(gl.TEXTURE_2D, s.panel);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  const geometry = {};
  const pending = {};
  function upload(key, source) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, source.data, gl.STATIC_DRAW);
    [[4, gl.SHORT, 0], [3, gl.SHORT, 8], [3, gl.BYTE, 16], [3, gl.UNSIGNED_BYTE, 20]]
      .forEach(([size, type, offset], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, type, true, 24, offset);
      });
    gl.bindVertexArray(null);
    geometry[key] = { vao, count: source.count };
  }
  function need(key) {
    if (geometry[key]) return Promise.resolve();
    pending[key] ||= Promise.resolve(builders[key]()).then((src) => upload(key, src));
    return pending[key];
  }

  /* Accent colours follow the live palette: resolve var(--x) to sRGB via a 1px canvas. */
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  probe.canvas.width = probe.canvas.height = 1;
  const accents = {};
  let accentStamp = -1e9;
  function refreshAccents(now) {
    if (now - accentStamp < 400) return;
    accentStamp = now;
    const style = getComputedStyle(root);
    for (const name of ['--acid', '--cyan', '--violet']) {
      const value = style.getPropertyValue(name).trim();
      if (!value) continue;
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#a99cff';
      probe.fillStyle = value;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      accents[name] = [r / 255, g / 255, b / 255];
    }
  }

  /* ---------------- specimens ---------------- */

  const specimens = figures.map((el) => {
    const scene = scenes[el.dataset.specimen];
    const canvas = el.querySelector('.specimen__canvas');
    if (!scene || !canvas) return null;
    return {
      el, scene, canvas, ctx: canvas.getContext('2d'),
      near: false, ready: false, failed: false,
      yaw: 0, pitch: 0, vyaw: 0, vpitch: 0,
      sways: Boolean(scene.screen), panel: null,
      shatter: 1, blast: 0, hover: 0, w: 0, h: 0, dirty: true
    };
  }).filter(Boolean);

  function prepare(s) {
    if (s.loading || s.ready || s.failed) return;
    s.loading = true;
    const picture = s.scene.screen && Object.assign(new Image(), { src: s.scene.screen });
    Promise.all([picture && picture.decode().then(() => show(s, picture)), ...new Set(s.scene.poses.map((p) => p.mesh))].map((x) => typeof x === 'string' ? need(x) : x))
      .then(() => { s.ready = true; s.dirty = true; wake(); })
      .catch(() => { s.failed = true; })
      .finally(() => { s.loading = false; });
  }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const s = specimens.find((x) => x.el === entry.target);
      if (!s) continue;
      s.near = entry.isIntersecting;
      if (s.near) { prepare(s); s.dirty = true; }
    }
    wake();
  }, { rootMargin: '40% 0px' });
  specimens.forEach((s) => io.observe(s.el));

  // pointer: drag turns, a click without movement detonates
  for (const s of specimens) {
    let last = null;
    let moved = 0;
    s.el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      last = { x: e.clientX, y: e.clientY };
      moved = 0;
      s.el.classList.add('is-dragging');
      if (e.pointerType === 'mouse') s.el.setPointerCapture(e.pointerId);
    });
    s.el.addEventListener('pointermove', (e) => {
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      moved += Math.abs(dx) + Math.abs(dy);
      if (isReduced()) {
        s.yaw += dx * 0.012;
        s.pitch = clamp(s.pitch + dy * 0.008, -0.9, 0.9);
      } else {
        s.vyaw += dx * 0.0035;
        s.vpitch += dy * 0.0025;
      }
      s.dirty = true;
      wake();
    });
    const end = () => {
      if (last && moved < 5 && !isReduced()) {
        s.blast = 1;
        window.dispatchEvent(new CustomEvent('sarin:hit', { detail: { power: 0.7 } }));
        wake();
      }
      last = null;
      s.el.classList.remove('is-dragging');
    };
    s.el.addEventListener('pointerup', end);
    s.el.addEventListener('pointercancel', () => { last = null; s.el.classList.remove('is-dragging'); });
    s.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { s.hover = 1; wake(); } });
    s.el.addEventListener('pointerleave', () => { s.hover = 0; wake(); });
  }

  /* ---------------- frame ---------------- */

  let raf = 0;
  let lastTime = 0;
  let clock = 0;
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  function wake() {
    if (raf || document.hidden) return;
    raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    raf = 0;
    const reduced = isReduced();
    const dt = Math.min(0.05, lastTime ? (now - lastTime) / 1000 : 0.016);
    lastTime = now;
    if (!reduced) clock += dt;
    refreshAccents(now);

    // reads first
    const vh = window.innerHeight;
    const active = [];
    for (const s of specimens) {
      if (!s.near || !s.ready) continue;
      const rect = s.el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) continue;
      const w = Math.max(1, Math.round(s.el.clientWidth * dpr()));
      const h = Math.max(1, Math.round(s.el.clientHeight * dpr()));
      const offset = (rect.top + rect.height / 2 - vh / 2) / vh; // -0.5 … 0.5 while centred-ish
      active.push({ s, w, h, offset });
    }

    let animating = false;
    for (const a of active) {
      const { s } = a;
      // entering from below or leaving above shatters it
      const target = reduced ? 0 : Math.max(smooth(0.18, 0.62, Math.abs(a.offset)), s.hover * 0.07);
      const before = s.shatter;
      s.shatter += (target - s.shatter) * (reduced ? 1 : 1 - Math.exp(-dt * 7));
      s.blast = reduced ? 0 : Math.max(0, s.blast - dt * 1.1);
      if (!reduced) {
        s.yaw += s.vyaw;
        s.pitch = clamp(s.pitch + s.vpitch, -0.9, 0.9);
        s.vyaw *= Math.exp(-dt * 3.2);
        s.vpitch *= Math.exp(-dt * 3.2);
        animating = true;
      } else if (Math.abs(before - s.shatter) > 1e-3 || s.dirty || s.w !== a.w || s.h !== a.h) {
        s.dirty = true;
      }
    }

    // writes
    const maxW = Math.max(0, ...active.map((a) => a.w));
    const maxH = Math.max(0, ...active.map((a) => a.h));
    if (maxW && (gl.canvas.width < maxW || gl.canvas.height < maxH)) {
      gl.canvas.width = Math.max(gl.canvas.width, maxW);
      gl.canvas.height = Math.max(gl.canvas.height, maxH);
    }

    for (const a of active) {
      const { s, w, h } = a;
      if (reduced && !s.dirty) continue;
      if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h; }
      s.w = w; s.h = h;
      draw(s, w, h);
      copy(s, w, h, reduced);
      s.dirty = false;
      if (!s.el.classList.contains('is-live')) s.el.classList.add('is-live');
      s.el.style.setProperty('--spec-break', (Math.min(1, s.shatter + s.blast)).toFixed(3));
    }

    if (animating && !document.hidden) raf = requestAnimationFrame(frame);
    else lastTime = 0;
  }

  function draw(s, w, h) {
    gl.viewport(0, 0, w, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(prog.id);

    const aspect = w / h;
    const f = 1 / Math.tan((36 * Math.PI) / 360);
    const fit = aspect >= 1 ? [f / aspect, f] : [f, f * aspect];
    const accent = accents[s.scene.accent] || [0.66, 0.6, 1];
    const brk = Math.min(1, s.shatter + s.blast * 0.85);
    gl.uniform2f(prog.u.uProjection, fit[0], fit[1]);
    gl.uniform3f(prog.u.uAccent, accent[0], accent[1], accent[2]);
    gl.uniform1f(prog.u.uTime, clock);
    gl.uniform1f(prog.u.uBreak, brk);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, s.panel || null);
    gl.uniform1i(prog.u.uPanel, 0);

    const cy = Math.cos(s.yaw);
    const sy = Math.sin(s.yaw);
    const cp = Math.cos(s.pitch * 0.6);
    const sp = Math.sin(s.pitch * 0.6);
    for (const pose of s.scene.poses) {
      const g = geometry[pose.mesh];
      if (!g) continue;
      let x = pose.x || 0;
      let y = pose.y || 0;
      let z = pose.z || 0;
      if (pose.orbit) {
        const a = clock * pose.orbit;
        const r = Math.hypot(x, y);
        const base = Math.atan2(y, x);
        x = Math.cos(base + a) * r;
        y = Math.sin(base + a) * r + Math.sin(clock * 1.3 + r) * 0.05;
      }
      // the group turns with the drag
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const y1 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      gl.uniform3f(prog.u.uPosition, x1, y1, z2 - s.scene.distance - (s.away || 0));
      gl.uniform3f(prog.u.uAngles,
        (pose.yaw || 0) + s.yaw + Math.max(0, s.away || 0) * 0.22 + (s.sways && pose.spin
          ? Math.sin(clock * 0.55) * 0.3
          : clock * (pose.spin || pose.orbit * 0.8 || 0)),
        (pose.pitch || 0) + s.pitch * 0.6,
        (pose.roll || 0));
      gl.uniform1f(prog.u.uLive, s.panel ? 1 : 0);
      gl.uniform1f(prog.u.uGloss, pose.mesh === 'macbook' ? 1 : 0);
      gl.uniform1f(prog.u.uSize, pose.size * (s.grow || 1));
      gl.bindVertexArray(g.vao);
      gl.drawArrays(gl.TRIANGLES, 0, g.count);
    }
    gl.bindVertexArray(null);
  }

  // copy from the shared buffer (origin bottom-left) and tear a few rows
  function copy(s, w, h, reduced) {
    const ctx = s.ctx;
    const H = gl.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(gl.canvas, 0, H - h, w, h, 0, 0, w, h);
    if (reduced) return;
    const stress = Math.min(1, s.shatter + s.blast);
    const tears = Math.random() < 0.06 + stress * 0.5 ? 1 + Math.floor(Math.random() * (1 + stress * 4)) : 0;
    for (let i = 0; i < tears; i++) {
      const bh = Math.max(2, Math.round(h * (0.01 + Math.random() * 0.05)));
      const y = Math.floor(Math.random() * (h - bh));
      const dx = Math.round((Math.random() - 0.5) * w * (0.04 + stress * 0.18));
      ctx.drawImage(s.canvas, 0, y, w, bh, dx, y, w, bh);
    }
    if (stress > 0.08) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.22 * stress;
      ctx.drawImage(gl.canvas, 0, H - h, w, h, Math.round(w * 0.012 * stress), 0, w, h);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------------- the same models, on the splash's clock ---------------- */
  window.sarinObjects = {
    stage(name) {
      const scene = scenes[name];
      const canvas = document.createElement('canvas');
      const s = {
        scene, canvas, ctx: canvas.getContext('2d'),
        yaw: 0, pitch: 0, vyaw: 0, vpitch: 0, shatter: 0, blast: 0, away: 0, grow: 1,
        sways: true, panel: null /* on the splash a model faces the visitor */
      };
      return {
        canvas,
        ready: Promise.all([...new Set(scene.poses.map((p) => p.mesh))].map(need)),
        turn(dx, dy) { s.vyaw += dx * 0.0006; s.vpitch += dy * 0.0005; },
        shatter(power = 1) { s.blast = 0.9 + power * 0.35; },
        /* away: extra distance from the lens. grow: size, 1 is normal. */
        place(away, grow) { s.away = away; s.grow = grow; },
        /* what the laptop's display shows; other models have no display */
        panel(source) { show(s, source); },
        busy: () => s.blast > 0 || Math.abs(s.vyaw) + Math.abs(s.vpitch) > 1e-3,
        render(w, h, dt) {
          clock += dt;
          refreshAccents(performance.now());
          s.yaw += s.vyaw;
          s.pitch = clamp(s.pitch + s.vpitch, -0.9, 0.9);
          /* after a spin it drifts back round to face you */
          const home = Math.round(s.yaw / (Math.PI * 2)) * Math.PI * 2;
          s.yaw += (home - s.yaw) * Math.min(1, dt * 0.9);
          s.pitch -= s.pitch * Math.min(1, dt * 0.9);
          s.vyaw *= 0.95;
          s.vpitch *= 0.95;
          s.blast = Math.max(0, s.blast - dt * 0.8);
          if (gl.canvas.width < w || gl.canvas.height < h) {
            gl.canvas.width = Math.max(gl.canvas.width, w);
            gl.canvas.height = Math.max(gl.canvas.height, h);
          }
          if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
          draw(s, w, h);
          copy(s, w, h, true);
        }
      };
    }
  };

  const redrawAll = () => { specimens.forEach((s) => { s.dirty = true; }); lastTime = 0; wake(); };
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', redrawAll);
  window.addEventListener('portfolio:motion', redrawAll);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) redrawAll(); });
  gl.canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
    specimens.forEach((s) => s.el.classList.remove('is-live'));
  });
})();
