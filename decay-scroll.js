/* The source remains in document flow. Scroll scrubs its edge treatment in either direction. */
(() => {
  if (!('IntersectionObserver' in window)) return;

  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 700px)');
  const items = new Map();
  const nearby = new Set();
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  let running = false;
  let frame = 0;

  const profiles = {
    fracture: [0.53, 0.47],
    interlace: [0.59, 0.54],
    afterimage: [0.63, 0.47],
    signal: [0.75, 0.32],
    static: [0.74, 0.31],
    strip: [0.62, 0.39],
    aperture: [0.54, 0.45],
    circuit: [0.57, 0.46],
    mosh: [0.52, 0.54],
    smear: [0.58, 0.5],
    splice: [0.58, 0.53],
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const item = items.get(entry.target);
      if (!item) continue;
      if (entry.isIntersecting) nearby.add(item);
      else {
        nearby.delete(item);
        clear(item);
      }
    }
    schedule();
  }, { rootMargin: '15% 0px' });

  function addEcho(element) {
    const lines = element.matches('.uplink__mail')
      ? [...element.children].map((child) => child.textContent)
      : [...element.childNodes].map((node) => node.nodeName === 'BR' ? '\u000b' : node.textContent).join('').split('\u000b');
    const echo = document.createElement('span');
    echo.className = 'decay-print';
    echo.dataset.ink = lines.map((line) => line.replace(/\s+/g, ' ').trim()).join('\n');
    echo.setAttribute('aria-hidden', 'true');
    element.append(echo);
  }

  function register(selector, effect, options = {}) {
    document.querySelectorAll(selector).forEach((element, index) => {
      if (items.has(element)) return;
      const image = options.image && element.querySelector(options.image);
      if (options.image && !image) return;
      const item = {
        element,
        profile: profiles[effect],
        seed: items.size + 1,
        stagger: options.stagger ? (index % options.stagger) * 0.037 : 0,
        dimension: options.image ? image : element,
        image,
        effect,
        last: '',
      };
      element.dataset.scrollDecay = effect;
      if (options.echo) addEcho(element);
      if (image) image.addEventListener('load', schedule, { passive: true });
      items.set(element, item);
      if (running) observer.observe(element);
    });
  }

  function registerArchive() {
    const archive = document.querySelector('#artifacts');
    if (!archive) return;
    const find = () => {
      if (!archive.querySelector('.artifact-explorer')) return false;
      register('.artifact-explorer__index', 'strip');
      register('.artifact-explorer__preview', 'aperture');
      return true;
    };
    if (find()) return;

    const mountObserver = new MutationObserver(() => {
      if (find()) mountObserver.disconnect();
    });
    mountObserver.observe(archive, { childList: true, subtree: true });
  }

  function clear(item) {
    if (!item.last) return;
    item.element.removeAttribute('data-decay-edge');
    item.last = '';
  }

  // A stable hash keeps block choices reversible when the visitor scrolls back.
  function sample(seed, index) {
    let value = Math.imul(seed, 1597334677) ^ Math.imul(index + 1, 747796405);
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  }

  function createSurface(item) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return null;
    canvas.className = 'decay-media';
    canvas.setAttribute('aria-hidden', 'true');
    item.image.after(canvas);
    item.surface = { canvas, context };
    return item.surface;
  }

  function drawMedia(item, { width, height, amount, exit, small }) {
    const { image, seed, effect } = item;
    if (!image.complete || !image.naturalWidth || width < 2 || height < 2) return;
    const surface = item.surface ?? createSurface(item);
    if (!surface) return;

    const { canvas, context } = surface;
    const scale = Math.min(small ? 0.56 : 0.67, 540 / Math.max(width, height));
    const w = Math.max(2, Math.round(width * scale));
    const h = Math.max(2, Math.round(height * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const ratio = Math.min(image.naturalWidth / w, image.naturalHeight / h);
    const cropX = (image.naturalWidth - w * ratio) / 2;
    const cropY = (image.naturalHeight - h * ratio) / 2;
    const direction = exit ? 1 : -1;
    const block = Math.max(5, Math.round(Math.min(w, h) / (small ? 13 : 17)));
    const strips = effect === 'smear' ? 27 : 16;
    const phase = Math.floor(amount * 15);
    const amp = amount * amount;
    context.clearRect(0, 0, w, h);
    context.imageSmoothingEnabled = false;

    for (let i = 0; i < strips; i++) {
      const n = i * 6;
      if (sample(seed, n) > 0.17 + amount * 0.96) continue;
      const align = effect === 'mosh' ? block : 2;
      const x = Math.floor(sample(seed, n + 1) * w / align) * align;
      const y = Math.floor(sample(seed, n + 2) * h / align) * align;
      const stripWidth = Math.max(1, Math.min(w - x, block * (effect === 'smear' ? 8 : 5) * (0.8 + sample(seed + phase, n + 3) * 1.15)));
      const stripHeight = Math.max(1, Math.min(h - y, effect === 'smear' ? 1 + sample(seed, n + 4) * 4 : block * (1 + Math.floor(sample(seed, n + 4) * 2))));
      const jump = (0.18 + sample(seed + phase, n + 5) * 0.42) * (i % 3 ? direction : -direction);
      const sourceX = Math.max(0, Math.min(w - stripWidth, x + w * jump * amp));
      const sourceY = Math.max(0, Math.min(h - stripHeight, y + (i % 2 ? -1 : 1) * h * amp * 0.17));
      const stretch = effect === 'smear' ? 2.8 : effect === 'splice' ? 1.42 : 1;

      context.globalAlpha = 0.42 + amp * 0.5;
      context.drawImage(image,
        cropX + sourceX * ratio, cropY + sourceY * ratio, stripWidth / stretch * ratio, stripHeight * ratio,
        x, y, stripWidth, stripHeight);

      context.globalAlpha = amp * 0.62;
      context.fillStyle = i % 6 === 0 ? '#a99cff' : i % 6 === 1 ? '#6fe9ff' : '#07070a';
      const edgeHeight = effect === 'smear' ? 1 : Math.max(1, Math.round(stripHeight * (i % 3 ? 0.07 : 0.24)));
      context.fillRect(x, y, stripWidth, edgeHeight);
    }
    context.globalAlpha = 1;
  }

  function draw() {
    frame = 0;
    if (!running) return;

    const viewport = root.clientHeight;
    const small = narrow.matches;
    // Read layout for the intersection set before changing any paint state.
    const samples = [...nearby].map((item) => {
      const { top, bottom } = item.dimension.getBoundingClientRect();
      const [entryLine, exitLine] = item.profile;
      const enter = ease((top / viewport - entryLine - item.stagger) / (1 - entryLine - item.stagger));
      const leave = ease((exitLine + item.stagger - bottom / viewport) / (exitLine + item.stagger));
      return {
        item,
        enter,
        leave,
        small,
        width: item.image?.offsetWidth,
        height: item.image?.offsetHeight,
      };
    });

    for (const bounds of samples) {
      const { item, enter, leave, width, height } = bounds;
      const exit = leave > enter;
      const amount = exit ? leave : enter;
      if (amount < 0.013) {
        clear(item);
        continue;
      }

      const phase = Math.round(amount * (item.image ? 48 : 160));
      const naturalWidth = item.image?.complete ? item.image.naturalWidth : 0;
      const stamp = `${exit}/${phase}/${width}/${height}/${naturalWidth}`;
      if (item.last === stamp) continue;
      item.last = stamp;
      const { element } = item;
      element.dataset.decayEdge = exit ? 'leaving' : 'entering';
      element.style.setProperty('--decay-amount', amount.toFixed(3));
      element.style.setProperty('--decay-seed', String(item.seed % 4));
      if (item.image) drawMedia(item, { ...bounds, amount, exit });
    }
  }

  function schedule() {
    if (running && !frame) frame = requestAnimationFrame(draw);
  }

  function configure() {
    const next = !motion.matches && root.dataset.motion !== 'reduced';
    if (next === running) return;
    running = next;
    root.classList.toggle('has-decay-scroll', running);
    if (running) {
      items.forEach(({ element }) => observer.observe(element));
      schedule();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      observer.disconnect();
      nearby.forEach(clear);
      nearby.clear();
    }
  }

  register('.hero__lede, .hero__side .facts > div', 'signal', { stagger: 4 });
  register('.sec-head .label--right, .case__no, .case__kicker, .meta > div, .stat__l', 'signal', { stagger: 4 });
  register('#transmission .display, #sarinswarm .case__title', 'fracture', { echo: true });
  register('#greyos .case__title', 'interlace', { echo: true });
  register('#greyvision .case__title', 'afterimage', { echo: true });
  register('.tx__lede, .tx__cols > p, .case__text > p, .uplink__row > p', 'static', { stagger: 3 });
  register('.margin-note, .tx__tags, .case__text .tags, .stat, .ph__line, .uplink__eyebrow, .foot__row a', 'strip', { stagger: 4 });
  register('#work-index .index__row, .doc__col', 'circuit', { stagger: 3 });
  register('#transmission .exposure__frame, #sarinswarm .case__media, .pair figure:first-child', 'mosh', { image: 'img' });
  register('#greyos .case__media, .pair figure:last-child', 'smear', { image: 'img' });
  register('#greyvision .case__media', 'splice', { image: 'img' });
  register('#mosh-wrap', 'aperture');
  register('.uplink__mail', 'afterimage', { echo: true });
  registerArchive();

  document.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  window.addEventListener('portfolio:motion', configure);
  motion.addEventListener('change', configure);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  configure();
})();
