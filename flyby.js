/* Flyby — five procedural wireframe objects on a scroll-driven camera dolly.
   Canvas 2D, no models, no libraries. Scroll moves the camera through the
   corridor; pointer steers it, hover inspects, drag rotates, click pulses.
   The section falls back to a readable static index when motion is reduced. */
(() => {
  const root = document.documentElement;
  const section = document.getElementById('flyby');
  const canvas = document.getElementById('flyby-canvas');
  if (!section || !canvas) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  const stage = section.querySelector('.flyby__stage');
  const nameEl = document.getElementById('flyby-name');
  const noteEl = document.getElementById('flyby-note');
  const countEl = document.getElementById('flyby-count');
  const buttons = [...section.querySelectorAll('.flyby__index button')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const NEAR = 0.6;
  const CAM_START = -6.2;
  const CAM_END = 35.8;
  const TRAVEL = CAM_END - CAM_START;
  const PRESENT = 5.2;

  /* ---------- deterministic geometry helpers ---------- */
  function seeded(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function buildMonolith() {
    const w = 0.78;
    const h = 2.05;
    const d = 0.14;
    const verts = [
      [-w, -h, -d], [w, -h, -d], [w, h, -d], [-w, h, -d],
      [-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d],
      [0, -h * 0.52, -d - 0.02], [w * 0.52, 0, -d - 0.02],
      [0, h * 0.52, -d - 0.02], [-w * 0.52, 0, -d - 0.02],
      [0, -h * 0.52, d + 0.02], [w * 0.52, 0, d + 0.02],
      [0, h * 0.52, d + 0.02], [-w * 0.52, 0, d + 0.02]
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [8, 9], [9, 10], [10, 11], [11, 8],
      [12, 13], [13, 14], [14, 15], [15, 12],
      [8, 12], [9, 13], [10, 14], [11, 15]
    ];
    return { verts, edges, points: [8, 9, 10, 11], radius: 2.35 };
  }

  function buildGate() {
    const R = 1.02;
    const r = 0.17;
    const U = 18;
    const V = 5;
    const verts = [];
    const edges = [];
    const seen = new Set();
    const add = (a, b) => {
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (seen.has(key)) return;
      seen.add(key);
      edges.push([a, b]);
    };

    for (let u = 0; u < U; u++) {
      const a = (u / U) * Math.PI * 2;
      for (let v = 0; v < V; v++) {
        const b = (v / V) * Math.PI * 2;
        const rr = R + r * Math.cos(b);
        verts.push([rr * Math.cos(a), rr * Math.sin(a), r * Math.sin(b)]);
      }
    }
    for (let u = 0; u < U; u++) {
      for (let v = 0; v < V; v++) {
        const i = u * V + v;
        add(i, ((u + 1) % U) * V + v);
        add(i, u * V + ((v + 1) % V));
      }
    }
    return { verts, edges, points: [], radius: 1.28 };
  }

  function buildPrism() {
    const random = seeded(4242);
    const base = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
    ];
    const verts = base.map((point) => point.map((axis) => axis + (random() - 0.5) * 0.26));
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [0, 6], [1, 7], [2, 4], [3, 5],
      [0, 5], [1, 4], [2, 7], [3, 6]
    ];
    return { verts, edges, points: verts.map((_, index) => index), radius: 1.75 };
  }

  function buildSwarm() {
    const count = 42;
    const random = seeded(9001);
    const verts = [];

    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * 2.399963229728653;
      verts.push([
        Math.cos(theta) * radius * 1.12 + (random() - 0.5) * 0.06,
        y * 1.12 + (random() - 0.5) * 0.06,
        Math.sin(theta) * radius * 1.12 + (random() - 0.5) * 0.06
      ]);
    }

    const edges = [];
    const seen = new Set();
    const add = (a, b) => {
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (seen.has(key)) return;
      seen.add(key);
      edges.push([a, b]);
    };

    for (let i = 0; i < count; i++) {
      const nearest = verts
        .map((point, index) => ({
          index,
          distance: (point[0] - verts[i][0]) ** 2
            + (point[1] - verts[i][1]) ** 2
            + (point[2] - verts[i][2]) ** 2
        }))
        .filter((entry) => entry.index !== i)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 2);
      nearest.forEach((entry) => add(i, entry.index));
    }
    for (let i = 0; i < 6; i++) {
      add(Math.floor(random() * count), Math.floor(random() * count));
    }

    return { verts, edges, points: verts.map((_, index) => index), radius: 1.3 };
  }

  function buildEye() {
    const rings = [
      { radius: 1.3, segments: 24, z: 0 },
      { radius: 0.98, segments: 20, z: -0.03 },
      { radius: 0.64, segments: 16, z: -0.06 },
      { radius: 0.3, segments: 12, z: -0.1 }
    ];
    const verts = [];
    const edges = [];
    const points = [];
    const starts = [];

    rings.forEach((ring) => {
      const start = verts.length;
      starts.push(start);
      points.push(start);
      for (let i = 0; i < ring.segments; i++) {
        const angle = (i / ring.segments) * Math.PI * 2;
        verts.push([Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, ring.z]);
      }
      for (let i = 0; i < ring.segments; i++) {
        edges.push([start + i, start + ((i + 1) % ring.segments)]);
      }
    });

    for (let ring = 0; ring < rings.length - 1; ring++) {
      const from = starts[ring];
      const to = starts[ring + 1];
      const fromSegments = rings[ring].segments;
      const toSegments = rings[ring + 1].segments;
      for (let spoke = 0; spoke < 12; spoke++) {
        const a = Math.round((spoke / 12) * fromSegments) % fromSegments;
        const b = Math.round((spoke / 12) * toSegments) % toSegments;
        edges.push([from + a, to + b]);
      }
    }

    const pupil = starts[3];
    edges.push([pupil, pupil + 6], [pupil + 3, pupil + 9]);
    edges.push([pupil, pupil + 3], [pupil + 3, pupil + 6], [pupil + 6, pupil + 9], [pupil + 9, pupil]);
    return { verts, edges, points, radius: 1.42 };
  }

  const definitions = [
    {
      id: 'monolith', name: 'monolith', note: 'a slab that remembers the signal',
      accent: '#ece7dd', build: buildMonolith, z: 5.2, x: -1.28, y: 0.12,
      scale: 1, spin: 0.16, spinSpeed: 0.1, tilt: 0.05
    },
    {
      id: 'gate', name: 'gate', note: 'a ring with no other side',
      accent: '#a99cff', build: buildGate, z: 11.6, x: 1.16, y: -0.12,
      scale: 0.96, spin: 0.12, spinSpeed: 0.07, tilt: 0.08
    },
    {
      id: 'prism', name: 'prism', note: 'geometry after compression',
      accent: '#6fe9ff', build: buildPrism, z: 18, x: -0.94, y: 0.26,
      scale: 0.94, spin: 0.42, spinSpeed: 0.22, tilt: -0.06
    },
    {
      id: 'swarm', name: 'swarm', note: 'forty nodes, one intent',
      accent: '#a99cff', build: buildSwarm, z: 24.4, x: 1.06, y: -0.22,
      scale: 1, spin: 0.2, spinSpeed: 0.15, tilt: 0.1
    },
    {
      id: 'eye', name: 'eye', note: 'an optic nerve in wireframe',
      accent: '#ece7dd', build: buildEye, z: 30.8, x: 0.02, y: 0.1,
      scale: 1, spin: 0.08, spinSpeed: 0.035, tilt: -0.04
    }
  ];

  const models = definitions.map((definition, index) => {
    const geometry = definition.build();
    const random = seeded(1000 + index * 97);
    return {
      ...definition,
      ...geometry,
      number: String(index + 1).padStart(2, '0'),
      phase: index * 1.7,
      dragYaw: 0,
      dragPitch: 0,
      jitter: geometry.verts.map(() => random() * 2 - 1)
    };
  });

  /* ---------- canvas state ---------- */
  let width = 1;
  let height = 1;
  let focal = 1;
  let progress = 0;
  let reduced = motion.matches || root.dataset.motion === 'reduced';
  let active = false;
  let visible = false;
  let frame = 0;
  let lastActive = -1;
  let lastLabel = '';
  let camX = 0;
  let camY = 0;
  let hoverIndex = -1;
  let highlightIndex = -1;
  let drag = null;
  let pulse = null;
  let lastItems = [];
  let lastTime = 0;
  let pointer = { x: 0, y: 0, px: 0, py: 0, active: false };

  const inkCache = new Map();
  function ink(hex, alpha) {
    let rgb = inkCache.get(hex);
    if (!rgb) {
      const value = parseInt(hex.slice(1), 16);
      rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
      inkCache.set(hex, rgb);
    }
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(alpha, 0, 1).toFixed(3)})`;
  }

  const dust = [];
  {
    const random = seeded(7331);
    for (let i = 0; i < 90; i++) {
      dust.push({
        x: (random() - 0.5) * 10,
        y: (random() - 0.5) * 7,
        z: random() * 48,
        size: 0.6 + random() * 1.4
      });
    }
  }

  /* ---------- projection ---------- */
  function projectPoint(x, y, z, camZ, camOffsetX, camOffsetY) {
    const depth = z - camZ;
    if (depth <= NEAR) return null;
    const scale = focal / depth;
    return {
      x: width * 0.5 + (x - camOffsetX) * scale,
      y: height * 0.5 - (y - camOffsetY) * scale,
      depth,
      scale
    };
  }

  function projectModelPoint(model, point, camZ) {
    return projectPoint(
      model.x + point[0] * model.scale,
      model.y + point[1] * model.scale,
      model.z + point[2] * model.scale,
      camZ,
      camX,
      camY
    );
  }

  function screenFor(model, camZ) {
    const point = projectPoint(model.x, model.y, model.z, camZ, camX, camY);
    if (!point) return null;
    return {
      x: point.x,
      y: point.y,
      radius: model.radius * model.scale * point.scale,
      depth: point.depth
    };
  }

  /* ---------- render ---------- */
  function drawCorridor(camZ, time) {
    context.lineWidth = 1;

    for (let x = -4; x <= 4; x++) {
      const near = projectPoint(x, -2.75, 0, camZ, camX, camY);
      const far = projectPoint(x, -2.75, 44, camZ, camX, camY);
      if (!near || !far) continue;
      context.strokeStyle = ink('#a99cff', 0.055);
      context.beginPath();
      context.moveTo(near.x, near.y);
      context.lineTo(far.x, far.y);
      context.stroke();
    }

    for (let z = 0; z <= 42; z += 3) {
      const left = projectPoint(-4, -2.75, z, camZ, camX, camY);
      const right = projectPoint(4, -2.75, z, camZ, camX, camY);
      if (!left || !right) continue;
      context.strokeStyle = ink('#a99cff', 0.045);
      context.beginPath();
      context.moveTo(left.x, left.y);
      context.lineTo(right.x, right.y);
      context.stroke();
    }

    for (const mote of dust) {
      const depth = ((mote.z - camZ) % 46 + 46) % 46;
      if (depth <= NEAR) continue;
      const scale = focal / depth;
      const x = width * 0.5 + (mote.x - camX) * scale;
      const y = height * 0.5 - (mote.y - camY) * scale;
      if (x < -20 || x > width + 20 || y < -20 || y > height + 20) continue;
      const alpha = clamp(0.38 - depth / 120, 0.03, 0.3);
      context.fillStyle = ink('#ece7dd', alpha);
      const size = clamp(mote.size * (2.2 - depth / 24), 0.5, 2.2);
      context.fillRect(x, y, size, size);
    }

    // A slow signal sweep keeps the empty corridor alive.
    const sweep = ((time * 0.12) % 1) * 46;
    const sweepPoint = projectPoint(0, 0, sweep, camZ, camX, camY);
    if (sweepPoint) {
      context.strokeStyle = ink('#a99cff', 0.08);
      context.lineWidth = 1;
      context.beginPath();
      context.arc(sweepPoint.x, sweepPoint.y, clamp(sweepPoint.scale * 0.7, 8, 220), 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawModel(item, now) {
    const { model, depth } = item;
    const time = now / 1000;
    const burst = clamp(1 - depth / 5, 0, 1);
    const fade = clamp((depth - NEAR) / 1.5, 0, 1);
    const depthFade = clamp(1.3 - depth / 40, 0.12, 1);
    let alpha = fade * depthFade;
    const focused = item.index === hoverIndex || item.index === highlightIndex;
    if (focused) alpha = Math.min(1, alpha * 1.35 + 0.12);

    const yaw = model.spin + time * model.spinSpeed + model.dragYaw;
    const pitch = model.tilt + Math.sin(time * 0.37 + model.phase) * 0.08 + model.dragPitch;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cx = Math.cos(pitch);
    const sx = Math.sin(pitch);
    const hit = now < model.hitUntil ? 1 : 0;

    const points = model.verts.map((vertex, index) => {
      let x = vertex[0] * cy - vertex[2] * sy;
      let z = vertex[0] * sy + vertex[2] * cy;
      let y = vertex[1] * cx - z * sx;
      z = vertex[1] * sx + z * cx;

      if (burst > 0.01) {
        const power = burst * burst;
        const length = Math.hypot(x, y, z) || 1;
        const jitter = (model.jitter[index] + hit * 1.2) * power * 0.55;
        const expand = 1 + power * 1.15;
        x = x * expand + (x / length) * jitter;
        y = y * expand + (y / length) * jitter;
        z = z * expand + (z / length) * jitter;
      }

      return projectModelPoint(model, [x, y, z], item.camZ);
    });

    const path = new Path2D();
    let edgeCount = 0;
    for (const [a, b] of model.edges) {
      const from = points[a];
      const to = points[b];
      if (!from || !to) continue;
      if (from.x < -400 || from.x > width + 400 || from.y < -400 || from.y > height + 400) continue;
      if (to.x < -400 || to.x > width + 400 || to.y < -400 || to.y > height + 400) continue;
      path.moveTo(from.x, from.y);
      path.lineTo(to.x, to.y);
      edgeCount++;
    }
    if (!edgeCount) return;

    const weight = clamp(1.5 - depth * 0.035, 0.45, 1.6);

    context.save();
    context.globalCompositeOperation = 'lighter';
    context.strokeStyle = ink(model.accent, alpha * 0.1);
    context.lineWidth = weight + 2.4;
    context.stroke(path);
    context.restore();

    if (depth < 10) {
      context.save();
      context.translate(-1.6, 0);
      context.strokeStyle = ink('#6fe9ff', alpha * 0.2);
      context.lineWidth = weight;
      context.stroke(path);
      context.translate(3.2, 0);
      context.strokeStyle = ink('#ff2e63', alpha * 0.16);
      context.stroke(path);
      context.restore();
    }

    context.strokeStyle = ink(model.accent, alpha * 0.9);
    context.lineWidth = weight;
    context.stroke(path);

    context.fillStyle = ink(model.accent, alpha);
    for (const index of model.points) {
      const point = points[index];
      if (!point) continue;
      const size = clamp(2.6 - depth * 0.05, 0.9, 2.6);
      context.fillRect(point.x - size * 0.5, point.y - size * 0.5, size, size);
    }
  }

  function drawReticle(x, y, size, accent, alpha) {
    const arm = size * 0.22;
    context.strokeStyle = ink(accent, alpha);
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x - size, y - size + arm);
    context.lineTo(x - size, y - size);
    context.lineTo(x - size + arm, y - size);
    context.moveTo(x + size - arm, y - size);
    context.lineTo(x + size, y - size);
    context.lineTo(x + size, y - size + arm);
    context.moveTo(x + size, y + size - arm);
    context.lineTo(x + size, y + size);
    context.lineTo(x + size - arm, y + size);
    context.moveTo(x - size + arm, y + size);
    context.lineTo(x - size, y + size);
    context.lineTo(x - size, y + size - arm);
    context.stroke();

    context.strokeStyle = ink(accent, alpha * 0.85);
    context.beginPath();
    context.moveTo(x, y - 4);
    context.lineTo(x + 4, y);
    context.lineTo(x, y + 4);
    context.lineTo(x - 4, y);
    context.closePath();
    context.stroke();
  }

  function drawLabel(model, x, y, size, accent, alpha) {
    const text = `${model.number} ${model.name}`;
    context.font = '500 10px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    const metrics = context.measureText(text);
    const padding = 6;
    let labelX = x + 26;
    let labelY = y - size - 14;
    if (labelX + metrics.width + padding * 2 > width - 18) labelX = x - 26 - metrics.width - padding * 2;
    if (labelY < 54) labelY = y + size + 26;

    context.fillStyle = 'rgba(7,7,10,0.62)';
    context.fillRect(labelX - padding, labelY - 12, metrics.width + padding * 2, 18);
    context.strokeStyle = ink(accent, alpha * 0.4);
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(labelX - padding, labelY + 6);
    context.lineTo(labelX + metrics.width + padding, labelY + 6);
    context.stroke();
    context.fillStyle = ink(accent, alpha);
    context.fillText(text, labelX, labelY);
  }

  function draw(now) {
    if (width < 2 || height < 2) return;
    const delta = Math.min(48, now - lastTime || 16.7);
    lastTime = now;
    const time = now / 1000;

    const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
    const top = section.getBoundingClientRect().top + window.scrollY;
    progress = clamp((window.scrollY - top) / scrollable, 0, 1);

    const targetX = pointer.active ? pointer.x * 0.55 : Math.sin(time * 0.15) * 0.12;
    const targetY = pointer.active ? pointer.y * 0.3 : Math.sin(time * 0.12 + 1) * 0.08;
    const ease = 1 - Math.pow(0.93, delta / 16.7);
    camX += (targetX - camX) * ease;
    camY += (targetY - camY) * ease;

    const camZ = CAM_START + progress * TRAVEL;
    context.clearRect(0, 0, width, height);
    drawCorridor(camZ, time);

    const items = models.map((model, index) => {
      const depth = model.z - camZ;
      const screen = screenFor(model, camZ);
      return { model, index, camZ, depth, screen };
    }).filter((item) => item.depth > NEAR && item.depth < 44 && item.screen)
      .sort((a, b) => b.depth - a.depth);

    lastItems = items;

    let hover = null;
    if (pointer.active && !drag) {
      for (const item of items) {
        const distance = Math.hypot(item.screen.x - pointer.px, item.screen.y - pointer.py);
        if (distance < Math.max(56, item.screen.radius * 0.95)) hover = item;
      }
    }
    hoverIndex = hover ? hover.index : -1;

    for (const item of items) drawModel(item, now);

    let activeIndex = 0;
    let activeDistance = Infinity;
    models.forEach((model, index) => {
      const distance = Math.abs((model.z - camZ) - PRESENT);
      if (distance < activeDistance) {
        activeDistance = distance;
        activeIndex = index;
      }
    });

    const focusItem = hover || (highlightIndex >= 0 ? items.find((item) => item.index === highlightIndex) : null);
    if (focusItem) {
      const size = clamp(focusItem.screen.radius * 1.15, 28, 210);
      drawReticle(focusItem.screen.x, focusItem.screen.y, size, focusItem.model.accent, 0.55);
      drawLabel(focusItem.model, focusItem.screen.x, focusItem.screen.y, size, focusItem.model.accent, 0.9);
    }

    if (pulse) {
      const t = (now - pulse.start) / 900;
      if (t < 1) {
        context.strokeStyle = ink(pulse.accent, 0.75 * (1 - t));
        context.lineWidth = 2.2;
        context.beginPath();
        context.arc(pulse.x, pulse.y, 16 + t * pulse.reach, 0, Math.PI * 2);
        context.stroke();
        if (t < 0.7) {
          context.strokeStyle = ink(pulse.accent, 0.35 * (1 - t / 0.7));
          context.lineWidth = 1;
          context.beginPath();
          context.arc(pulse.x, pulse.y, 8 + t * pulse.reach * 0.55, 0, Math.PI * 2);
          context.stroke();
        }
      } else {
        pulse = null;
      }
    }

    if (activeIndex !== lastActive) {
      lastActive = activeIndex;
      const model = models[activeIndex];
      if (nameEl) nameEl.textContent = model.name;
      if (noteEl) noteEl.textContent = model.note;
      if (countEl) countEl.textContent = `${model.number} / ${String(models.length).padStart(2, '0')}`;
      buttons.forEach((button, index) => {
        button.classList.toggle('is-active', index === activeIndex);
        if (index === activeIndex) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
    }

    const progressLabel = progress.toFixed(3);
    if (progressLabel !== lastLabel) {
      lastLabel = progressLabel;
      section.style.setProperty('--fly-progress', progressLabel);
    }
  }

  /* ---------- loop lifecycle ---------- */
  function frameStep(now) {
    frame = 0;
    if (!active || !visible || document.hidden) return;
    draw(now);
    frame = requestAnimationFrame(frameStep);
  }

  function queue() {
    if (!frame && active && visible && !document.hidden) frame = requestAnimationFrame(frameStep);
  }

  function resize() {
    const bounds = stage.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    focal = Math.max(1, Math.min(width, height) * 1.12);
    queue();
  }

  /* ---------- interactions ---------- */
  function localPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function hitTest(x, y) {
    let best = null;
    for (const item of lastItems) {
      const distance = Math.hypot(item.screen.x - x, item.screen.y - y);
      if (distance < Math.max(56, item.screen.radius * 0.95)) best = item;
    }
    return best;
  }

  function markTouched() {
    section.classList.add('is-touched');
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = localPoint(event);
    pointer.px = point.x;
    pointer.py = point.y;
    pointer.x = (point.x / Math.max(1, width)) * 2 - 1;
    pointer.y = (point.y / Math.max(1, height)) * 2 - 1;
    pointer.active = event.pointerType === 'mouse';

    if (drag) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag.model.dragYaw = drag.yaw + dx * 0.01;
      drag.model.dragPitch = clamp(drag.pitch + dy * 0.008, -0.95, 0.95);
      drag.moved += Math.abs(dx) + Math.abs(dy);
      queue();
    }
  }, { passive: true });

  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
    pointer.px = -9999;
    pointer.py = -9999;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const point = localPoint(event);
    markTouched();
    const hit = hitTest(point.x, point.y);
    const model = hit ? hit.model : models[Math.max(0, lastActive)];
    if (!model) return;
    drag = {
      model,
      x: event.clientX,
      y: event.clientY,
      yaw: model.dragYaw,
      pitch: model.dragPitch,
      moved: 0
    };
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (error) {
      /* synthetic or already-released pointers cannot be captured */
    }
    stage.classList.add('is-dragging');
    queue();
  });

  function endDrag(event, allowPulse) {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    stage.classList.remove('is-dragging');
    if (allowPulse && moved < 6) {
      const point = localPoint(event);
      const hit = hitTest(point.x, point.y);
      pulse = {
        x: point.x,
        y: point.y,
        start: performance.now(),
        reach: hit ? clamp(hit.screen.radius * 1.35, 140, 520) : 220,
        accent: hit ? hit.model.accent : '#a99cff'
      };
      if (hit) hit.model.hitUntil = performance.now() + 620;
      markTouched();
    }
    queue();
  }

  canvas.addEventListener('pointerup', (event) => endDrag(event, true));
  canvas.addEventListener('pointercancel', (event) => endDrag(event, false));

  /* ---------- accessible index ---------- */
  function scrollToModel(index) {
    const model = models[index];
    if (!model) return;
    const targetProgress = clamp((model.z - PRESENT - CAM_START) / TRAVEL, 0.02, 0.97);
    const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
    const top = section.getBoundingClientRect().top + window.scrollY + targetProgress * scrollable;
    markTouched();
    if (window.sarinScrollTo) window.sarinScrollTo(top);
    else window.scrollTo({ top, behavior: 'smooth' });
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => scrollToModel(index));
    button.addEventListener('pointerenter', () => { highlightIndex = index; queue(); });
    button.addEventListener('pointerleave', () => { if (highlightIndex === index) highlightIndex = -1; });
    button.addEventListener('focus', () => { highlightIndex = index; queue(); });
    button.addEventListener('blur', () => { if (highlightIndex === index) highlightIndex = -1; });
  });

  /* ---------- motion and visibility ---------- */
  function applyMotion() {
    reduced = motion.matches || root.dataset.motion === 'reduced';
    const next = !reduced;
    root.classList.toggle('has-flyby', next);
    active = next;

    if (!next) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      hoverIndex = -1;
      highlightIndex = -1;
      drag = null;
      pulse = null;
      stage.classList.remove('is-dragging');
      return;
    }

    requestAnimationFrame(() => {
      resize();
      queue();
    });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      if (visible) queue();
    }, { rootMargin: '20% 0px' }).observe(section);
  } else {
    visible = true;
  }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(section);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', queue);
  window.addEventListener('portfolio:motion', applyMotion);
  motion.addEventListener('change', applyMotion);

  applyMotion();
  resize();
})();
