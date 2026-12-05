/* Cyberdeath — the page keeps failing on purpose.
   1. Heading shatter: big headings split into clipped bands that scatter as
      they leave the top of the screen, and reassemble on the way back.
   2. Tile burst: a few figures break into tiles that fly at the viewer.
   3. Signal tears: a corrupted band rips across the viewport when a chapter
      boundary crosses the centre, on hard scroll flicks, and now and then at
      rest — with a terminal-loss line printed in it.
   4. Glyph rot: small mono labels lose characters for a few frames.
   All scroll work happens in one on-demand rAF (only after a scroll event).
   Reduced motion / the in-page toggle: nothing is built or animated, and the
   originals are never hidden. Clones are aria-hidden and hold no controls. */
(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => system.matches || root.dataset.motion === 'reduced';
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };

  // deterministic noise so a heading always breaks the same way
  const rand = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9;
      s = Math.imul(s ^ (s >>> 13), 3266489909);
      return ((s ^= s >>> 16) >>> 0) / 4294967296;
    };
  };

  let enabled = false;
  let frame = 0;
  const shatters = [];
  const bursts = [];
  const live = new Set();

  /* ---------------- 1. heading shatter ---------------- */
  const SHATTER = '#transmission .display, .case__title';
  const BANDS = 11;

  function cleanMarkup(heading) {
    const copy = heading.cloneNode(true);
    copy.querySelectorAll('.decay-print, [aria-hidden="true"]').forEach((n) => n.remove());
    return copy.innerHTML;
  }

  function buildShatter(heading, index) {
    const host = heading.parentElement;
    if (!host) return;
    const r = rand(0x5eed + index * 977);
    const layer = document.createElement('div');
    layer.className = 'cd-shatter';
    layer.setAttribute('aria-hidden', 'true');
    const markup = cleanMarkup(heading);
    const keep = [...heading.classList].filter((c) => !/^(reveal|tilt|is-|tx-|cd-)/.test(c)).join(' ');
    const cuts = [0];
    for (let i = 1; i < BANDS; i++) cuts.push(i / BANDS + (r() - 0.5) * 0.06);
    cuts.push(1);
    for (let i = 0; i < BANDS; i++) {
      const band = document.createElement('span');
      band.className = `cd-band ${keep}`;
      const side = r() < 0.5 ? -1 : 1;
      band.style.cssText = [
        `--top:${(cuts[i] * 100).toFixed(2)}%`,
        `--bot:${((1 - cuts[i + 1]) * 100).toFixed(2)}%`,
        `--dx:${(side * (40 + r() * 260)).toFixed(0)}px`,
        `--dy:${((r() - 0.65) * 120).toFixed(0)}px`,
        `--r:${((r() - 0.5) * 22).toFixed(1)}deg`,
        `--sk:${((r() - 0.5) * 40).toFixed(1)}deg`,
        `--lag:${(r() * 0.35).toFixed(2)}`
      ].join(';');
      const roll = r();
      if (roll < 0.18) band.classList.add('cd-band--red');
      else if (roll < 0.34) band.classList.add('cd-band--cyan');
      else if (roll < 0.42) band.classList.add('cd-band--dead');
      band.innerHTML = markup;
      layer.append(band);
    }
    host.classList.add('cd-host');
    heading.classList.add('cd-src');
    host.append(layer);
    shatters.push({ el: heading, host, layer, last: -1 });
  }

  function placeShatter(item) {
    const { el, host, layer } = item;
    const a = el.getBoundingClientRect();
    const b = host.getBoundingClientRect();
    layer.style.left = `${(a.left - b.left).toFixed(1)}px`;
    layer.style.top = `${(a.top - b.top).toFixed(1)}px`;
    layer.style.width = `${a.width.toFixed(1)}px`;
    layer.style.height = `${a.height.toFixed(1)}px`;
  }

  /* ---------------- 2. tile burst ---------------- */
  const BURST = '.pair figure, #sarinswarm .case__media';

  function buildBurst(figure, index) {
    const img = figure.querySelector('img');
    const host = figure.parentElement;
    if (!img || !host) return;
    const cols = 9;
    const rows = 7;
    const r = rand(0xb0057 + index * 131);
    const layer = document.createElement('div');
    layer.className = 'cd-burst';
    layer.setAttribute('aria-hidden', 'true');
    const tiles = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const tile = document.createElement('i');
        const cx = (x + 0.5) / cols - 0.5;
        const cy = (y + 0.5) / rows - 0.5;
        tile.style.cssText = [
          `--tx:${(cx * (260 + r() * 520)).toFixed(0)}px`,
          `--ty:${(cy * (200 + r() * 420) - 60 - r() * 120).toFixed(0)}px`,
          `--tz:${(120 + r() * 620).toFixed(0)}px`,
          `--rx:${((r() - 0.5) * 220).toFixed(0)}deg`,
          `--ry:${((r() - 0.5) * 220).toFixed(0)}deg`,
          `--lag:${(r() * 0.4).toFixed(2)}`
        ].join(';');
        if (r() < 0.12) tile.className = 'cd-tile--hot';
        layer.append(tile);
        tiles.push({ tile, x, y });
      }
    }
    host.classList.add('cd-host');
    host.append(layer);
    bursts.push({ el: figure, img, host, layer, tiles, cols, rows, last: -1 });
  }

  function placeBurst(item) {
    const { el, img, host, layer, tiles, cols, rows } = item;
    const f = el.getBoundingClientRect();
    const i = img.getBoundingClientRect();
    const h = host.getBoundingClientRect();
    // the visible image is the image box clipped by its figure
    const left = Math.max(f.left, i.left);
    const top = Math.max(f.top, i.top);
    const right = Math.min(f.right, i.right);
    const bottom = Math.min(f.bottom, i.bottom);
    const w = Math.max(1, right - left);
    const hh = Math.max(1, bottom - top);
    layer.style.left = `${(left - h.left).toFixed(1)}px`;
    layer.style.top = `${(top - h.top).toFixed(1)}px`;
    layer.style.width = `${w.toFixed(1)}px`;
    layer.style.height = `${hh.toFixed(1)}px`;
    const tw = w / cols;
    const th = hh / rows;
    const src = img.currentSrc || img.src;
    layer.style.setProperty('--img', `url("${src}")`);
    layer.style.setProperty('--bw', `${i.width.toFixed(1)}px`);
    layer.style.setProperty('--bh', `${i.height.toFixed(1)}px`);
    for (const { tile, x, y } of tiles) {
      tile.style.left = `${(x * tw).toFixed(1)}px`;
      tile.style.top = `${(y * th).toFixed(1)}px`;
      tile.style.width = `${Math.ceil(tw + 0.5)}px`;
      tile.style.height = `${Math.ceil(th + 0.5)}px`;
      tile.style.backgroundPosition = `${(i.left - left - x * tw).toFixed(1)}px ${(i.top - top - y * th).toFixed(1)}px`;
    }
  }

  /* ---------------- scroll scrub ---------------- */
  const watcher = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) live.add(entry.target);
        else live.delete(entry.target);
      }
      queue();
    }, { rootMargin: '20% 0px 20% 0px' })
    : null;

  function exitProgress(rect, start, span) {
    const vh = innerHeight;
    const center = rect.top + rect.height / 2;
    return clamp((vh * start - center) / (vh * span));
  }

  function draw() {
    frame = 0;
    if (!enabled) return;
    // read everything first, then write
    const reads = [];
    for (const item of shatters) if (live.has(item.el)) reads.push([item, ease(exitProgress(item.el.getBoundingClientRect(), 0.34, 0.42))]);
    for (const item of bursts) if (live.has(item.el)) reads.push([item, ease(exitProgress(item.el.getBoundingClientRect(), 0.4, 0.5))]);
    for (const [item, p] of reads) {
      if (Math.abs(p - item.last) < 0.002) continue;
      const starting = item.last <= 0 && p > 0;
      item.last = p;
      if (item.tiles) {
        if (starting) placeBurst(item);
        item.layer.style.setProperty('--bp', p.toFixed(4));
        item.el.classList.toggle('cd-bursting', p > 0.004);
        item.layer.classList.toggle('is-on', p > 0.004);
      } else {
        if (starting) placeShatter(item);
        item.layer.style.setProperty('--sh', p.toFixed(4));
        item.host.classList.toggle('is-shattering', p > 0.004);
      }
    }
  }

  function queue() {
    if (enabled && !frame) frame = requestAnimationFrame(draw);
  }

  /* ---------------- 3. signal tears ---------------- */
  const tear = document.createElement('div');
  tear.className = 'cd-tear';
  tear.setAttribute('aria-hidden', 'true');
  tear.innerHTML = '<span class="cd-tear__slab"></span><span class="cd-tear__slab cd-tear__slab--b"></span><p class="cd-tear__msg"></p>';
  const tearMsg = tear.querySelector('.cd-tear__msg');
  const messages = [
    '[fail] read /dev/signal: i/o error',
    'terminal loss — 0x3f bytes unrecoverable',
    'kernel: frame 4410 dropped — no carrier',
    'segfault in /dev/signal at 0x0000dead',
    'datamosh: i-frame missing, holding p-frames',
    '[warn] checksum mismatch — continuing anyway',
    'pipe broken: sarin@grey ~ $ █',
    'cyberdeath imminent — do not reboot'
  ];
  let lastTear = 0;
  let tearTimer = 0;
  let msgIndex = 0;

  function fireTear(kind = 'cut') {
    if (!enabled) return;
    const now = performance.now();
    if (now - lastTear < 1100) return;
    lastTear = now;
    const r = Math.random;
    tear.style.setProperty('--y', `${(8 + r() * 74).toFixed(1)}vh`);
    tear.style.setProperty('--h', `${(kind === 'idle' ? 3 + r() * 6 : 7 + r() * 16).toFixed(1)}vh`);
    tear.style.setProperty('--y2', `${(r() * 80).toFixed(1)}vh`);
    tear.style.setProperty('--shift', `${((r() - 0.5) * 9).toFixed(1)}vw`);
    tear.style.setProperty('--hue', `${Math.round(160 + r() * 140)}deg`);
    tearMsg.textContent = messages[msgIndex++ % messages.length];
    tear.classList.remove('is-on', 'is-idle');
    void tear.offsetWidth;
    tear.classList.add('is-on');
    if (kind === 'idle') tear.classList.add('is-idle');
  }

  function scheduleIdle() {
    clearTimeout(tearTimer);
    if (!enabled) return;
    tearTimer = setTimeout(() => {
      if (!document.hidden) fireTear('idle');
      scheduleIdle();
    }, 9000 + Math.random() * 11000);
  }

  const boundaries = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) fireTear('cut');
    }, { rootMargin: '-49.5% 0px -49.5% 0px' })
    : null;

  let lastY = scrollY;
  let lastT = performance.now();
  function onScroll() {
    queue();
    const now = performance.now();
    const v = Math.abs(scrollY - lastY) / Math.max(8, now - lastT);
    lastY = scrollY;
    lastT = now;
    if (v > 4.5) fireTear('flick');
  }

  /* ---------------- 4. glyph rot ---------------- */
  const ROT = '.sec-head .idx, .cap span, .index__num, .rail__pct, .doc__n, .descent__count';
  const GLYPHS = '█▓▒░#/\\<>_|01';
  let rotTimer = 0;
  function rotOnce() {
    const pool = [...document.querySelectorAll(ROT)].filter((el) => {
      if (el.children.length) return false;
      const b = el.getBoundingClientRect();
      return b.bottom > 0 && b.top < innerHeight;
    });
    const el = pool[(Math.random() * pool.length) | 0];
    if (!el || !el.textContent.length) return;
    const src = el.textContent;
    const chars = [...src];
    const hits = 1 + ((Math.random() * Math.min(3, chars.length)) | 0);
    for (let i = 0; i < hits; i++) chars[(Math.random() * chars.length) | 0] = GLYPHS[(Math.random() * GLYPHS.length) | 0];
    const broken = chars.join('');
    el.textContent = broken;
    el.classList.add('cd-rot');
    setTimeout(() => {
      // only restore if nobody else rewrote it meanwhile
      if (el.textContent === broken) el.textContent = src;
      el.classList.remove('cd-rot');
    }, 70 + Math.random() * 110);
  }
  function scheduleRot() {
    clearTimeout(rotTimer);
    if (!enabled) return;
    rotTimer = setTimeout(() => {
      if (!document.hidden) rotOnce();
      scheduleRot();
    }, 380 + Math.random() * 900);
  }

  /* ---------------- hairline gaps under chapter heads ---------------- */
  function buildHairlines() {
    document.querySelectorAll('.sec-head').forEach((head, i) => {
      if (head.querySelector('.cd-hair')) return;
      const hair = document.createElement('span');
      hair.className = 'cd-hair';
      hair.setAttribute('aria-hidden', 'true');
      hair.style.setProperty('--d', `${(13 + i * 3.7).toFixed(1)}s`);
      head.append(hair);
    });
  }

  /* ---------------- lifecycle ---------------- */
  let built = false;
  function build() {
    if (built) return;
    built = true;
    document.querySelectorAll(SHATTER).forEach(buildShatter);
    document.querySelectorAll(BURST).forEach(buildBurst);
    buildHairlines();
    document.body.append(tear);
    for (const item of [...shatters, ...bursts]) watcher?.observe(item.el);
    document.querySelectorAll('main > section, main > .descent, main > .zoom').forEach((s) => boundaries?.observe(s));
  }

  function reset() {
    for (const item of shatters) {
      item.last = -1;
      item.host.classList.remove('is-shattering');
      item.layer.style.setProperty('--sh', '0');
    }
    for (const item of bursts) {
      item.last = -1;
      item.el.classList.remove('cd-bursting');
      item.layer.classList.remove('is-on');
      item.layer.style.setProperty('--bp', '0');
    }
    tear.classList.remove('is-on', 'is-idle');
  }

  function apply() {
    const next = !isReduced();
    if (next === enabled) return;
    enabled = next;
    root.classList.toggle('has-cyberdeath', enabled);
    if (enabled) {
      build();
      scheduleIdle();
      scheduleRot();
      queue();
    } else {
      clearTimeout(tearTimer);
      clearTimeout(rotTimer);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (built) reset();
    }
  }

  function relayout() {
    for (const item of [...shatters, ...bursts]) item.last = -1;
    queue();
  }

  // build after the other modules have finished decorating headings
  let ready = false;
  const start = () => setTimeout(() => { ready = true; apply(); }, 60);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', relayout, { passive: true });
  window.addEventListener('portfolio:motion', () => { if (ready) apply(); });
  system.addEventListener('change', () => { if (ready) apply(); });
})();
