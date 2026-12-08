/* Chroma — the palette is alive.
   data-chroma-zone selects the site's surfaces, ink and texture.
   CSS accent tokens are rebuilt in OKLCH on chapter changes. The shader
   palette uses the following signals without invalidating the whole page:
     --chroma-shift  hue rotation in degrees
     --chroma-split  extra hue spread between violet and cyan (aberration)
     --chroma-boost  chroma multiplier (saturation)
   Inputs, blended every frame while anything is moving:
     chapter   each section has its own hue, eased as you scroll into it
     cursor    horizontal position leans the hue ±11°, a light follows it
     scroll    speed saturates and splits the palette, direction leans it
     click     a click on empty space briefly slips the palette
     decay     rare one-frame palette corruption, a slow idle drift
   Reduced motion: chapter hues only, applied without easing; no cursor
   light, no spikes. No OKLCH support: the module does nothing.
   Other modules can read window.sarinChroma = { shift, split, boost }. */
(() => {
  const root = document.documentElement;
  if (!window.CSS?.supports?.('color', 'oklch(0.5 0.1 120)')) return;

  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const isReduced = () => system.matches || root.dataset.motion === 'reduced';

  // Ordered by their start positions, including the articles inside Artifacts.
  const zones = [
    ['hero', '.hero', 0],
    ['transmission', '#transmission', 97],
    ['interlude', '#interlude', 265],
    ['descent', '#signal-descent', 185],
    ['artifacts', '#artifacts', 34],
    ['sarinswarm', '#sarinswarm', 304],
    ['greyos', '#greyos', 218],
    ['greyvision', '#greyvision', 138],
    ['sarinspot', '#sarinspot', 170],
    ['phantasm', '#phantasm', 61],
    ['doctrine', '#doctrine', 72],
    ['uplink', '#uplink', 326],
    ['footer', '.foot', 23]
  ].map(([name, selector, hue]) => ({ name, el: document.querySelector(selector), hue })).filter((zone) => zone.el);

  const veil = document.createElement('div');
  veil.className = 'chroma-veil';
  veil.setAttribute('aria-hidden', 'true');
  document.body.append(veil);

  const state = {
    base: 0, baseTarget: 0,
    lean: 0, leanTarget: 0,
    vel: 0, velTarget: 0,
    slip: 0, snap: 0, drift: 0,
    px: innerWidth / 2, py: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2
  };
  window.sarinChroma = { shift: 0, split: 0, boost: 1 };

  let reduced = isReduced();
  let frame = 0;
  let last = performance.now();
  let lastY = scrollY;
  let lastScrollT = last;
  let pointerDirty = false;

  let zoneDirty = true;
  let layoutDirty = true;
  let scrollEnd = 0;
  function updateZone() {
    zoneDirty = false;
    const y = scrollY;
    if (layoutDirty) {
      layoutDirty = false;
      scrollEnd = root.scrollHeight - innerHeight;
      for (const zone of zones) {
        const box = zone.el.getBoundingClientRect();
        zone.top = box.height ? box.top + y : Infinity;
      }
    }
    const line = y + innerHeight * 0.49;
    const atEnd = y > 0 && scrollEnd - y <= 2;
    let pick = zones[0];
    for (const zone of zones) {
      if (zone.top <= line || (atEnd && zone.name === 'footer')) pick = zone;
    }
    if (!pick || root.dataset.chromaZone === pick.name) return;
    root.dataset.chromaZone = pick.name;
    state.baseTarget = (((pick.hue + 180) % 360) - 180) * 0.58;
    root.style.setProperty('--chroma-shift', String(Math.round(state.baseTarget)));
    if (reduced) state.base = state.baseTarget;
  }

  function refreshZone() {
    zoneDirty = true;
    kick();
  }

  function refreshLayout() {
    layoutDirty = true;
    refreshZone();
  }

  if ('ResizeObserver' in window) new ResizeObserver(refreshLayout).observe(document.body);
  addEventListener('resize', refreshLayout, { passive: true });
  addEventListener('pageshow', refreshLayout);

  function write() {
    const shift = Math.round(state.base + state.lean + state.vel * 11 + state.slip + state.snap + state.drift);
    const split = Math.round(Math.min(24, Math.abs(state.vel) * 28 + Math.abs(state.slip) * 0.1));
    const boost = Math.round((1 + Math.min(0.23, Math.abs(state.vel) * 0.35) + Math.abs(state.slip) / 760) * 50) / 50;
    window.sarinChroma.shift = shift;
    window.sarinChroma.split = split;
    window.sarinChroma.boost = boost;
  }

  function step(now) {
    frame = 0;
    if (document.hidden) return;
    if (zoneDirty) updateZone();
    const dt = Math.min(48, now - last || 16.7) / 16.7;
    last = now;
    const k = (rate) => 1 - Math.pow(1 - rate, dt);

    // shortest way round the wheel for chapter changes
    let d = state.baseTarget - state.base;
    d = ((d + 540) % 360) - 180;
    state.base += d * k(reduced ? 1 : 0.13);
    if (Math.abs(d) < 0.2) state.base = state.baseTarget;

    if (!reduced) {
      state.lean += (state.leanTarget - state.lean) * k(0.06);
      state.velTarget *= Math.pow(0.86, dt);
      state.vel += (state.velTarget - state.vel) * k(0.2);
      state.slip *= Math.pow(0.93, dt);
      if (Math.abs(state.slip) < 0.5) state.slip = 0;
      state.tx += (state.px - state.tx) * k(0.08);
      state.ty += (state.py - state.ty) * k(0.08);
      if (pointerDirty || Math.abs(state.px - state.tx) > 0.5 || Math.abs(state.py - state.ty) > 0.5) {
        pointerDirty = false;
        veil.style.setProperty('--chroma-x', `${state.px.toFixed(0)}px`);
        veil.style.setProperty('--chroma-y', `${state.py.toFixed(0)}px`);
        veil.style.setProperty('--chroma-tx', `${state.tx.toFixed(0)}px`);
        veil.style.setProperty('--chroma-ty', `${state.ty.toFixed(0)}px`);
      }
    } else {
      state.lean = state.vel = state.velTarget = state.slip = state.snap = state.drift = 0;
    }

    write();

    const moving = !reduced && (Math.abs(d) > 0.2
      || Math.abs(state.leanTarget - state.lean) > 0.3
      || Math.abs(state.vel) > 0.01 || state.slip !== 0
      || Math.abs(state.px - state.tx) > 0.5 || Math.abs(state.py - state.ty) > 0.5);
    if (moving && !document.hidden) frame = requestAnimationFrame(step);
  }

  function kick() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  /* inputs */
  addEventListener('pointermove', (event) => {
    if (reduced || event.pointerType !== 'mouse') return;
    state.px = event.clientX;
    state.py = event.clientY;
    state.leanTarget = (event.clientX / innerWidth - 0.5) * 22;
    pointerDirty = true;
    root.classList.add('chroma-live');
    kick();
  }, { passive: true });

  document.addEventListener('pointerleave', () => root.classList.remove('chroma-live'));

  addEventListener('scroll', () => {
    const now = performance.now();
    const v = (scrollY - lastY) / Math.max(8, now - lastScrollT);
    lastY = scrollY;
    lastScrollT = now;
    if (!reduced) state.velTarget = Math.max(-1.4, Math.min(1.4, state.velTarget * 0.5 + v * 0.35));
    refreshZone();
  }, { passive: true });

  const ignore = 'a, button, input, select, textarea, label, summary, [role="slider"], [role="button"], canvas, dialog, [contenteditable]';
  addEventListener('pointerdown', (event) => {
    if (reduced || event.button !== 0 || event.target.closest?.(ignore)) return;
    state.slip += (Math.random() < 0.5 ? -1 : 1) * (46 + Math.random() * 26);
    root.classList.remove('chroma-slip');
    void root.offsetWidth;
    root.classList.add('chroma-slip');
    setTimeout(() => root.classList.remove('chroma-slip'), 520);
    kick();
  });

  /* decay: rare palette corruption + slow idle drift (timers, not frames) */
  let snapTimer = 0;
  let driftTimer = 0;
  function scheduleSnap() {
    clearTimeout(snapTimer);
    if (reduced) return;
    snapTimer = setTimeout(() => {
      if (!document.hidden) {
        state.snap = 35 + Math.random() * 20;
        write();
        setTimeout(() => { state.snap = 0; write(); }, 60 + Math.random() * 90);
      }
      scheduleSnap();
    }, 7000 + Math.random() * 9000);
  }
  function scheduleDrift() {
    clearTimeout(driftTimer);
    if (reduced) return;
    driftTimer = setTimeout(() => {
      state.drift = Math.round(Math.sin(performance.now() / 9000) * 10);
      kick();
      scheduleDrift();
    }, 1200);
  }

  function apply() {
    reduced = isReduced();
    root.classList.add('has-chroma');
    root.classList.toggle('chroma-motion', !reduced && fine.matches);
    if (reduced) {
      clearTimeout(snapTimer);
      clearTimeout(driftTimer);
      root.classList.remove('chroma-live');
      state.base = state.baseTarget;
    } else {
      scheduleSnap();
      scheduleDrift();
    }
    kick();
  }

  document.addEventListener('visibilitychange', kick);
  addEventListener('portfolio:motion', apply);
  system.addEventListener('change', apply);
  fine.addEventListener?.('change', apply);
  apply();
})();
