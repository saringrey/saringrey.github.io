/* Velocity FX — scroll-speed reactive overlays and rail chapters. */
(() => {
  const root = document.documentElement;
  const rail = document.querySelector('.rail');
  const chapters = [
    { id: 'transmission', label: 'transmission' },
    { id: 'artifacts', label: 'artifacts' },
    { id: 'phantasm', label: 'phantasm' },
    { id: 'doctrine', label: 'doctrine' },
    { id: 'uplink', label: 'uplink' }
  ].map((chapter) => ({ ...chapter, el: document.getElementById(chapter.id) }))
    .filter((chapter) => chapter.el);

  const reduced = () => root.dataset.motion === 'reduced';

  /* ---------- rail chapter ticks + live label ---------- */
  let ticks = [];
  let chapterLabel = null;
  let labelTimer = 0;
  let current = -1;

  const buildRail = () => {
    if (!rail || rail.querySelector('.ix-hud') || !chapters.length) return;
    const group = document.createElement('span');
    group.className = 'rail__ticks';
    group.setAttribute('aria-hidden', 'true');
    chapters.forEach(() => {
      const tick = document.createElement('i');
      group.appendChild(tick);
      ticks.push(tick);
    });
    chapterLabel = document.createElement('span');
    chapterLabel.className = 'rail__chapter';
    chapterLabel.setAttribute('aria-hidden', 'true');
    chapterLabel.textContent = chapters[0].label;
    rail.appendChild(group);
    rail.appendChild(chapterLabel);
  };

  const setLabel = (label) => {
    if (!chapterLabel || chapterLabel.dataset.value === label) return;
    chapterLabel.dataset.value = label;
    chapterLabel.classList.add('is-swap');
    window.clearTimeout(labelTimer);
    labelTimer = window.setTimeout(() => {
      chapterLabel.textContent = label;
      chapterLabel.classList.remove('is-swap');
    }, 240);
  };

  const updateChapters = () => {
    if (!ticks.length) return;
    const mid = window.innerHeight * 0.5;
    let hit = current;
    for (let i = 0; i < chapters.length; i++) {
      const bounds = chapters[i].el.getBoundingClientRect();
      if (bounds.top <= mid) hit = i;
    }
    if (hit < 0) hit = 0;
    if (hit !== current) {
      current = hit;
      ticks.forEach((tick, i) => tick.classList.toggle('is-on', i === current));
      setLabel(chapters[current].label);
    }
  };

  /* Keep the scroll pulse on the four elements that actually paint it. */
  const pulseLayers = document.querySelectorAll('.fx--grain, .fx--scan, .fx--vignette, .ticker__track');
  let frame = 0;
  let lastY = window.scrollY;
  let dist = 0;
  let publishedDist = '';

  const draw = () => {
    frame = 0;
    const y = window.scrollY;
    const raw = Math.max(-60, Math.min(60, y - lastY));
    lastY = y;

    const surge = Math.min(1, Math.abs(raw) / 42);
    dist += (surge - dist) * (surge > dist ? 0.25 : 0.9);
    if (dist < 0.004) dist = 0;
    const next = dist.toFixed(2);
    if (next !== publishedDist) {
      publishedDist = next;
      for (const layer of pulseLayers) layer.style.setProperty('--dist', next);
    }

    updateChapters();
    if (dist > 0) schedule();
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  /* ---------- reduced-motion path: static overlays, no rAF loop ---------- */
  let passive = false;
  const strip = () => {
    for (const layer of pulseLayers) layer.style.removeProperty('--dist');
    publishedDist = '';
    dist = 0;
    lastY = window.scrollY;
  };

  const engage = () => {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    if (reduced()) {
      if (!passive) {
        passive = true;
        strip();
        window.addEventListener('scroll', updateChapters, { passive: true });
        updateChapters();
      }
      return;
    }
    if (passive) {
      passive = false;
      window.removeEventListener('scroll', updateChapters);
    }
    schedule();
  };

  buildRail();
  window.addEventListener('scroll', () => { if (!passive) schedule(); }, { passive: true });
  window.addEventListener('resize', () => { if (!passive) schedule(); }, { passive: true });
  window.addEventListener('portfolio:motion', engage);
  engage();
})();
