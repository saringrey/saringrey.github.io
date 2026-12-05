/* Scroll cinema — hero camera push, media parallax and clip reveals. The
   pinned horizontal reel was replaced by signal-descent.js (Z fly-past).
   Everything here is decoration: content is fully readable with the module
   absent or reduced motion on. */
(() => {
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const figures = [...document.querySelectorAll('.case__media, .pair figure')];

  let reduced = motion.matches || root.dataset.motion === 'reduced';
  let revealObserver = null;
  let frame = 0;
  let lastHero = -1;

  /* ---------- per-frame choreography ---------- */
  function drawHero() {
    if (!hero || reduced) return;
    const progress = clamp(window.scrollY / Math.max(1, hero.offsetHeight));
    if (Math.abs(progress - lastHero) < 0.0004) return;
    lastHero = progress;
    hero.style.setProperty('--hero-exit', progress.toFixed(4));
  }

  function drawFigures() {
    if (reduced) return;
    for (const figure of figures) {
      const rect = figure.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > window.innerHeight + 80) continue;
      const progress = clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height));
      figure.style.setProperty('--cine-y', `${((0.5 - progress) * 26).toFixed(2)}px`);
    }
  }

  function draw() {
    frame = 0;
    if (reduced) return;
    drawHero();
    drawFigures();
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  /* ---------- masked entrances ---------- */
  function setupReveals() {
    const targets = [...document.querySelectorAll('.reveal, [data-split]')];
    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach((target) => target.classList.add('is-cine-in'));
      revealObserver?.disconnect();
      revealObserver = null;
      return;
    }

    // A [data-split] heading starts fully clipped (clip-path inset 100%), and
    // Chrome counts a target's own clip-path, so it would never intersect.
    // Watch its parent instead and reveal the heading through that proxy.
    revealObserver?.disconnect();
    const proxies = new Map();
    revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const target of proxies.get(entry.target) || []) target.classList.add('is-cine-in');
        proxies.delete(entry.target);
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px' });

    targets.forEach((target) => {
      if (target.classList.contains('is-cine-in')) return;
      const watch = target.matches('[data-split]') && target.parentElement ? target.parentElement : target;
      if (!proxies.has(watch)) proxies.set(watch, []);
      proxies.get(watch).push(target);
      revealObserver.observe(watch);
    });
  }

  function applyMotion() {
    reduced = motion.matches || root.dataset.motion === 'reduced';
    root.classList.toggle('has-scroll-cinema', !reduced);

    if (reduced) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastHero = -1;
      hero?.style.setProperty('--hero-exit', '0');
      figures.forEach((figure) => figure.style.setProperty('--cine-y', '0px'));
    } else {
      lastHero = -1;
      queue();
    }

    setupReveals();
  }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  window.addEventListener('pageshow', queue);
  window.addEventListener('portfolio:motion', applyMotion);
  motion.addEventListener('change', applyMotion);
  applyMotion();
})();
