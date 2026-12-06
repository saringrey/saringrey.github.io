/* Page chrome, motion preference and the hero's 2D fallback. */
(() => {
  const root = document.documentElement;
  const $ = (selector) => document.querySelector(selector);
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const motionKey = 'portfolio.motion';
  const reduced = () => root.dataset.motion === 'reduced';
  let paused = false;

  try { paused = localStorage.getItem(motionKey) === 'reduced'; } catch { /* Session only. */ }

  const updateMotion = () => {
    root.dataset.motion = system.matches || paused ? 'reduced' : 'full';
    root.dataset.systemMotion = system.matches ? 'reduced' : 'full';
    if (reduced()) root.classList.remove('has-cursor');
    window.dispatchEvent(new CustomEvent('portfolio:motion', { detail: { reduced: reduced() } }));
  };
  updateMotion();
  system.addEventListener('change', updateMotion);
  window.addEventListener('portfolio:motion-toggle', () => {
    if (system.matches) return;
    paused = !paused;
    try { localStorage.setItem(motionKey, paused ? 'reduced' : 'full'); } catch { /* Session only. */ }
    updateMotion();
  });

  const boot = $('.boot');
  // Phones skip the splash entirely: it covers the whole screen for about a
  // second, which is the one thing a slow connection does not need.
  const splash = boot && !matchMedia('(pointer: coarse)').matches;
  if (splash && !reduced() && !location.hash && !window.scrollY) {
    boot.classList.add('is-booting');
    window.setTimeout(() => boot.classList.add('is-out'), 260);
    window.setTimeout(() => boot.remove(), 820);
  } else {
    boot?.remove();
  }
  root.classList.add('js');

  const clock = $('#clock');
  const footClock = $('#foot-clock');
  const clockTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', hour12: true
  });
  const clockSeconds = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true
  });
  const tick = () => {
    const now = new Date();
    if (clock) clock.textContent = clockTime.format(now).toLowerCase();
    if (footClock) footClock.textContent = clockSeconds.format(now).toLowerCase();
  };
  tick();
  window.setInterval(tick, 1000);

  const nav = $('#nav');
  const rail = $('.rail__fill');
  const percentage = $('.rail__pct');
  const hero = $('.hero');
  const scene = $('#hero-scene');
  const cursor = $('.cursor');
  const ring = $('.cursor__ring');
  const dot = $('.cursor__dot');
  let mx = innerWidth / 2;
  let my = innerHeight / 2;
  let cx = mx;
  let cy = my;
  let velocity = 0;
  let lastY = scrollY;
  let lastFrame = 0;
  let frame = 0;
  let activeTilt = null;
  const tilt = { x: 0, y: 0 };

  const drawChrome = (now) => {
    frame = 0;
    const blend = 1 - Math.pow(0.78, Math.min(32, now - lastFrame || 16.7) / 16.7);
    lastFrame = now;
    const y = scrollY;
    velocity = y - lastY;
    lastY = y;
    const span = root.scrollHeight - innerHeight;
    const progress = span > 0 ? Math.max(0, Math.min(1, y / span)) : 0;
    if (rail) rail.style.height = `${progress * 100}%`;
    if (percentage) {
      const label = String(Math.round(progress * 100)).padStart(2, '0');
      if (percentage.textContent !== label) percentage.textContent = label;
    }
    nav?.classList.toggle('is-solid', y > 40);

    if (reduced()) return;
    let easing = false;
    if (hero && scene && y < hero.offsetHeight) {
      const progress = Math.max(0, Math.min(1, y / hero.offsetHeight));
      const aimX = fine.matches ? -(my / innerHeight - 0.5) * 6 : 0;
      const aimY = fine.matches ? (mx / innerWidth - 0.5) * 8 : 0;
      tilt.x += (aimX - tilt.x) * blend;
      tilt.y += (aimY - tilt.y) * blend;
      scene.style.setProperty('--hx', `${tilt.x.toFixed(2)}deg`);
      scene.style.setProperty('--hy', `${tilt.y.toFixed(2)}deg`);
      scene.style.setProperty('--hxS', `${(progress * 14).toFixed(2)}deg`);
      scene.style.setProperty('--hzS', `${(-progress * 180).toFixed(1)}px`);
      easing = Math.abs(aimX - tilt.x) + Math.abs(aimY - tilt.y) > 0.04;
    }
    if (ring && dot && root.classList.contains('has-cursor')) {
      cx += (mx - cx) * blend;
      cy += (my - cy) * blend;
      ring.style.left = `${cx}px`;
      ring.style.top = `${cy}px`;
      dot.style.left = `${mx}px`;
      dot.style.top = `${my}px`;
      easing ||= Math.abs(mx - cx) + Math.abs(my - cy) > 0.2;
    }
    if (easing) schedule();
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(drawChrome);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('portfolio:motion', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);

  const clearPointer = () => {
    root.classList.remove('has-cursor');
    activeTilt?.style.removeProperty('--rxP');
    activeTilt?.style.removeProperty('--ryP');
    activeTilt = null;
  };
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !fine.matches || reduced()) return;
    mx = event.clientX;
    my = event.clientY;
    const target = event.target;
    const nativeCursor = target.closest('dialog, input, textarea, select, #mosh-wrap');
    if (nativeCursor) root.classList.remove('has-cursor');
    else if (!root.classList.contains('has-cursor')) {
      cx = mx;
      cy = my;
      root.classList.add('has-cursor');
    }
    cursor?.classList.toggle('is-hover', Boolean(target.closest('a, button')));

    const next = target.closest('.tilt');
    if (next !== activeTilt) {
      activeTilt?.style.removeProperty('--rxP');
      activeTilt?.style.removeProperty('--ryP');
      activeTilt = next;
    }
    if (activeTilt) {
      const bounds = activeTilt.getBoundingClientRect();
      activeTilt.style.setProperty('--rxP', `${(0.5 - (my - bounds.top) / bounds.height) * 5}deg`);
      activeTilt.style.setProperty('--ryP', `${((mx - bounds.left) / bounds.width - 0.5) * 6}deg`);
    }
    schedule();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', clearPointer);
  window.addEventListener('blur', clearPointer);
  fine.addEventListener('change', clearPointer);
  window.addEventListener('portfolio:motion', clearPointer);

  schedule();

  /* ---------------- 3d field ---------------- */
  const field = $('#field');
  if (field && field.getContext) {
    const ctx = field.getContext('2d');
    if (!ctx) return;
    let W = 0;
    let H = 0;
    let DPR = 1;

    const resize = () => {
      W = field.clientWidth || window.innerWidth;
      H = field.clientHeight || window.innerHeight;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      field.width = Math.max(1, Math.round(W * DPR));
      field.height = Math.max(1, Math.round(H * DPR));
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };


    let seed = 90210;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };

    const shell = [];
    for (let i = 0; i < 340; i++) {
      const t = Math.acos(2 * rnd() - 1);
      const p = rnd() * Math.PI * 2;
      const r = 250 + rnd() * 430;
      shell.push([
        r * Math.sin(t) * Math.cos(p),
        r * Math.cos(t),
        r * Math.sin(t) * Math.sin(p),
        0.5 + rnd() * 1.2
      ]);
    }

    const rings = [];
    for (let k = 0; k < 3; k++) {
      const ringPts = [];
      const R = 175 + k * 115;
      const tiltA = (k - 1) * 0.62;
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        ringPts.push([
          Math.cos(a) * R,
          Math.sin(a) * R * Math.sin(tiltA),
          Math.sin(a) * R * Math.cos(tiltA)
        ]);
      }
      rings.push(ringPts);
    }

    let ry = 0;
    const rx = -0.16;
    let camZ = 0;

    const project = (p, ay, ax) => {
      const cyw = Math.cos(ay);
      const syw = Math.sin(ay);
      const x1 = p[0] * cyw - p[2] * syw;
      const z1 = p[0] * syw + p[2] * cyw;
      const cxp = Math.cos(ax);
      const sxp = Math.sin(ax);
      const y1 = p[1] * cxp - z1 * sxp;
      const z2 = p[1] * sxp + z1 * cxp;
      const zz = z2 + 1280 - camZ;
      if (zz < 60) return null;
      const s = 900 / zz;
      return [W / 2 + x1 * s, H * 0.45 + y1 * s, zz, s];
    };

    const glitchBands = (amount) => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (let i = 0; i < 3; i++) {
        const by = Math.random() * field.height;
        const bh = 4 + Math.random() * 30;
        const dx = (Math.random() - 0.5) * amount;
        ctx.drawImage(field, 0, by, field.width, bh, dx, by, field.width, bh);
      }
      ctx.restore();
    };

    const draw = (still = false) => {
      ctx.fillStyle = 'rgba(7,7,10,0.3)';
      ctx.fillRect(0, 0, W, H);

      if (!still) ry += 0.0016;
      const ay = ry + (mx / window.innerWidth - 0.5) * 0.4;
      const ax = rx + (my / window.innerHeight - 0.5) * 0.16;
      camZ += (Math.max(-240, Math.min(240, velocity * 1.6)) - camZ) * 0.06;

      ctx.globalCompositeOperation = 'lighter';

      rings.forEach((ring, idx) => {
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < ring.length; i++) {
          const q = project(ring[i], ay, ax);
          if (!q) { started = false; continue; }
          if (!started) { ctx.moveTo(q[0], q[1]); started = true; }
          else ctx.lineTo(q[0], q[1]);
        }
        ctx.strokeStyle = idx === 1
          ? 'rgba(169,156,255,0.30)'
          : 'rgba(236,231,221,0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      for (let i = 0; i < shell.length; i++) {
        const p = shell[i];
        const q = project(p, ay, ax);
        if (!q) continue;
        const depth = Math.max(0, Math.min(1, (1500 - q[2]) / 1500));
        const size = Math.max(0.4, p[3] * (0.5 + depth * 1.5));
        ctx.fillStyle = i % 7 === 0
          ? `rgba(111,233,255,${0.18 + depth * 0.35})`
          : `rgba(236,231,221,${0.06 + depth * 0.42})`;
        ctx.fillRect(q[0], q[1], size, size);
      }

      ctx.globalCompositeOperation = 'source-over';

      const effort = Math.min(26, Math.abs(velocity) * 2.2);
      if (!still && effort > 6 && Math.random() < 0.5) glitchBands(effort);
    };

    let visible = true;
    let animation = 0;
    const canDraw = () => visible && !document.hidden && !hero.classList.contains('is-shader-live');
    const loop = () => {
      animation = 0;
      if (!canDraw() || reduced()) return;
      draw();
      animation = requestAnimationFrame(loop);
    };
    const updateField = () => {
      if (animation) cancelAnimationFrame(animation);
      animation = 0;
      if (!canDraw()) return;
      if (reduced()) draw(true);
      else animation = requestAnimationFrame(loop);
    };
    const resizeField = () => {
      resize();
      updateField();
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateField();
      }).observe(hero);
    }
    new MutationObserver(updateField).observe(hero, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', resizeField, { passive: true });
    window.addEventListener('portfolio:motion', updateField);
    document.addEventListener('visibilitychange', updateField);
    resizeField();
  }
})();
