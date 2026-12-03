(() => {
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const canvas = document.createElement('canvas');
  const paint = canvas.getContext('2d');
  if (!paint) return;

  const ink = '#ad95ff';
  const bright = '#eee4ff';
  const trailDuration = 520;
  const rippleDuration = 530;
  const trail = [];
  const bursts = [];
  const hoverSurfaces = '.cue, .doc__col, .artifact-explorer__row, .uplink__mail, .tags li, .tx__tags li';
  const controls = 'a[href], button, [role="button"], label, summary';
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastPoint = null;
  let pendingHover = null;
  let hovered = null;

  canvas.className = 'pointer-ink';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  root.setAttribute('data-pointer-ink', '');
  document.body.append(canvas);

  function enabled() {
    return !motion.matches && root.dataset.motion !== 'reduced' && !document.hidden;
  }

  function resize() {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.35, Math.sqrt(2100000 / (width * height)));

    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    paint.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }

  function setHover(target) {
    if (hovered === target) return;

    if (hovered) {
      delete hovered.dataset.inkHover;
      hovered.style.removeProperty('--ink-x');
      hovered.style.removeProperty('--ink-y');
    }

    hovered = target;
    if (hovered) hovered.dataset.inkHover = '';
  }

  function drawHover() {
    if (!pendingHover) return;

    const { target, x, y } = pendingHover;
    pendingHover = null;
    const bounds = target?.getBoundingClientRect();
    setHover(target);
    if (!bounds || !bounds.width || !bounds.height) return;

    hovered.style.setProperty('--ink-x', `${((x - bounds.left) / bounds.width * 100).toFixed(1)}%`);
    hovered.style.setProperty('--ink-y', `${((y - bounds.top) / bounds.height * 100).toFixed(1)}%`);
  }

  function clearHover() {
    pendingHover = null;
    setHover(null);
    lastPoint = null;
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    trail.length = 0;
    bursts.length = 0;
    clearHover();
    paint.clearRect(0, 0, width, height);
    canvas.hidden = true;
  }

  function trim(points, count, cutoff) {
    while (points.length && (points.length > count || points[0].time < cutoff)) points.shift();
  }

  function drawTrail(now) {
    let previous = null;

    for (const point of trail) {
      const age = Math.min(1, Math.max(0, (now - point.time) / trailDuration));
      const fade = (1 - age) ** 2;

      if (previous && !point.start) {
        paint.strokeStyle = ink;
        paint.globalAlpha = fade * 0.36;
        paint.lineWidth = point.size * 1.15;
        paint.beginPath();
        paint.moveTo(previous.x, previous.y);
        paint.lineTo(point.x, previous.y);
        paint.lineTo(point.x, point.y);
        paint.stroke();
      }

      paint.fillStyle = point.bright ? bright : ink;
      paint.globalAlpha = fade * 0.92;
      paint.fillRect(point.x - point.size / 2, point.y - point.size / 2, point.size, point.size);

      paint.fillStyle = ink;
      paint.globalAlpha = fade * 0.34;
      paint.fillRect(point.x + point.dx, point.y + point.dy, point.size + 2, 2);
      previous = point;
    }
  }

  function drawCorners(x, y, radius, length) {
    paint.beginPath();

    for (const sideX of [-1, 1]) {
      for (const sideY of [-1, 1]) {
        const cornerX = x + sideX * radius;
        const cornerY = y + sideY * radius;
        paint.moveTo(cornerX - sideX * length, cornerY);
        paint.lineTo(cornerX, cornerY);
        paint.lineTo(cornerX, cornerY - sideY * length);
      }
    }

    paint.stroke();
  }

  function drawBurst(burst, now) {
    const age = Math.min(1, Math.max(0, (now - burst.time) / rippleDuration));
    const spread = 1 - (1 - age) ** 3;
    const fade = (1 - age) ** 1.6;
    const radius = 7 + spread * burst.radius;

    paint.strokeStyle = bright;
    paint.lineWidth = 1 + fade * 0.5;
    paint.globalAlpha = fade * 0.83;
    drawCorners(burst.x, burst.y, radius, 8 + spread * 12);

    paint.strokeStyle = ink;
    paint.globalAlpha = fade * 0.44;
    paint.lineWidth = 1;
    drawCorners(burst.x, burst.y, radius + 6, 3 + spread * 8);

    for (const spark of burst.sparks) {
      const x = Math.round(burst.x + spark.x * spread);
      const y = Math.round(burst.y + spark.y * spread + age ** 2 * 10);
      paint.globalAlpha = fade * spark.tint;
      paint.fillStyle = spark.bright ? bright : ink;
      paint.fillRect(x, y, spark.width, spark.height);
    }
  }

  function draw(now) {
    frame = 0;
    if (!enabled()) return reset();

    drawHover();
    trim(trail, 95, now - trailDuration);
    trim(bursts, 5, now - rippleDuration);
    if (!canvas.hidden) paint.clearRect(0, 0, width, height);

    if (trail.length || bursts.length) {
      canvas.hidden = false;
      drawTrail(now);
      for (const burst of bursts) drawBurst(burst, now);
      paint.globalAlpha = 1;
      schedule();
    } else {
      canvas.hidden = true;
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function addTrail(x, y, time) {
    const dx = lastPoint ? x - lastPoint.x : 0;
    const dy = lastPoint ? y - lastPoint.y : 0;
    const distance = Math.hypot(dx, dy);
    const fresh = !lastPoint || time - lastPoint.time > 220;
    if (!fresh && distance < 5) return;

    const count = fresh ? 1 : Math.min(25, Math.ceil(distance / 7));
    const speed = fresh ? 0 : Math.min(1, distance / Math.max(12, time - lastPoint.time) / 3);

    for (let i = 1; i <= count; i++) {
      const remaining = 1 - i / count;
      trail.push({
        x: Math.round((x - dx * remaining) / 2) * 2,
        y: Math.round((y - dy * remaining) / 2) * 2,
        dx: Math.round((Math.random() - 0.5) * (8 + speed * 20)),
        dy: Math.round((Math.random() - 0.5) * (8 + speed * 20)),
        size: Math.random() < 0.28 ? 4 + speed * 2 : 2 + speed * 2,
        bright: Math.random() < 0.24,
        start: fresh,
        time,
      });
    }

    trim(trail, 95, time - trailDuration);
    lastPoint = { x, y, time };
  }

  function pointerMove(event) {
    if (!enabled() || !fine.matches || !event.isPrimary || event.pointerType === 'touch') return;
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('dialog, input, textarea, select, [contenteditable], #mosh-wrap')) {
      clearHover();
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    pendingHover = { target: event.target.closest(hoverSurfaces), x, y };
    addTrail(x, y, performance.now());
    schedule();
  }

  function click(event) {
    if (!enabled() || event.button !== 0 || !(event.target instanceof Element)) return;
    if (event.target.closest('dialog, :disabled, [aria-disabled="true"], input, textarea, select, [contenteditable]')) return;

    const target = event.target.closest(controls);
    const center = event.detail === 0 && target ? target.getBoundingClientRect() : null;
    if (!center && event.detail === 0) return;

    const x = center ? center.left + center.width / 2 : event.clientX;
    const y = center ? center.top + center.height / 2 : event.clientY;
    const touch = event.pointerType === 'touch' || !fine.matches;
    const count = target ? 15 : 11;
    const radius = touch ? 42 : 54;
    const sparks = Array.from({ length: count }, (_, i) => {
      const angle = (i + Math.random() * 0.65) * 2 * Math.PI / count;
      const distance = radius * (0.62 + Math.random() * 0.75);

      return {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        width: i % 4 === 0 ? 7 : 2 + Math.random() * 3,
        height: i % 4 === 0 ? 2 : 3,
        bright: i % 3 === 0,
        tint: 0.45 + Math.random() * 0.5,
      };
    });

    bursts.push({ x, y, radius, sparks, time: performance.now() });
    trim(bursts, 5, 0);
    schedule();
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', pointerMove, { passive: true });
  window.addEventListener('click', click, { capture: true, passive: true });
  window.addEventListener('blur', reset);
  window.addEventListener('portfolio:motion', reset);
  root.addEventListener('pointerleave', clearHover, { passive: true });
  motion.addEventListener('change', reset);
  fine.addEventListener('change', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
})();
