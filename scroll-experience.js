(() => {
  const root = document.documentElement;
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const interlude = document.querySelector('#interlude');
  const stage = interlude?.querySelector('.zoom__stage');
  const words = [...(stage?.querySelectorAll('.zw') ?? [])];
  const counter = stage?.querySelector('.zoom__count');
  const navSections = [...document.querySelectorAll('.nav__links a[href^="#"]')]
    .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(({ section }) => section);
  const chapterHeads = [...document.querySelectorAll('.sec-head')];
  const doctrine = document.querySelector('#doctrine .doc');
  const uplink = document.querySelector('#uplink');
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const smooth = (value) => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  let reduced = motionPreference.matches || root.dataset.motion === 'reduced';
  let frameId = 0;
  let currentLink;
  let lastInterludeProgress;

  function addExposureScan() {
    const figure = document.querySelector('#transmission .panel');
    const original = figure?.querySelector('img');
    if (!original) return;

    const frame = document.createElement('div');
    frame.className = 'exposure__frame';
    const exposed = original.cloneNode();
    exposed.alt = '';
    exposed.setAttribute('aria-hidden', 'true');
    exposed.className = 'exposure__emulsion';
    const beam = document.createElement('span');
    beam.className = 'exposure__beam';
    beam.setAttribute('aria-hidden', 'true');
    original.before(frame);
    frame.append(original, exposed, beam);

    const controls = document.createElement('div');
    controls.className = 'exposure';
    const label = document.createElement('label');
    label.htmlFor = 'transmission-exposure';
    label.textContent = 'Exposure scan';
    const slider = document.createElement('input');
    slider.id = label.htmlFor;
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = '38';
    const readout = document.createElement('output');
    readout.setAttribute('for', slider.id);
    readout.setAttribute('aria-hidden', 'true');
    controls.append(label, slider, readout);
    figure.after(controls);

    const setPosition = (value) => {
      frame.style.setProperty('--exposure-position', `${value}%`);
    };
    const updateSlider = () => {
      setPosition(slider.value);
      slider.style.setProperty('--exposure-position', `${slider.value}%`);
      slider.setAttribute('aria-valuetext', `${slider.value}%`);
      readout.value = `${slider.value}%`;
    };
    slider.addEventListener('input', updateSlider);
    frame.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || reduced) return;
      const { left, width } = frame.getBoundingClientRect();
      if (width) setPosition((clamp((event.clientX - left) / width) * 100).toFixed(1));
    }, { passive: true });
    frame.addEventListener('pointerleave', () => setPosition(slider.value));
    window.addEventListener('portfolio:motion', () => setPosition(slider.value));
    updateSlider();
  }

  function setupInterlude() {
    if (!stage || !words.length) return;
    const gate = document.createElement('div');
    gate.className = 'film-gate';
    gate.setAttribute('aria-hidden', 'true');
    stage.prepend(gate);
    stage.querySelector('.zoom__hud')?.setAttribute('aria-hidden', 'true');
    words.forEach((word) => { word.dataset.interludeEcho = word.textContent.trim(); });
  }

  function renderInterlude({ top, height }, stageHeight) {
    const distance = Math.max(1, height - stageHeight);
    const progress = clamp(-top / distance);
    const progressValue = progress.toFixed(4);
    if (lastInterludeProgress === progressValue) return;
    lastInterludeProgress = progressValue;

    const timeline = clamp((progress - 0.025) / 0.95) * (words.length - 1);
    const active = Math.round(timeline);
    const cut = Math.abs(timeline - active) * 2;
    interlude.style.setProperty('--interlude-progress', progressValue);
    interlude.style.setProperty('--film-cut', cut.toFixed(3));
    interlude.style.setProperty('--film-pan', `${(36 - progress * 72).toFixed(1)}px`);
    words.forEach((word, index) => {
      const phase = timeline - index;
      const arrival = smooth((phase + 0.69) / 0.52);
      const departure = smooth((phase - 0.17) / 0.55);
      const opacity = arrival * (1 - departure);
      word.style.setProperty('--film-opacity', opacity.toFixed(3));
      if (opacity < 0.001) return;

      const depth = -390 * (1 - arrival) + 130 * departure;
      const scale = 0.88 + 0.12 * arrival + 0.36 * departure;
      const skew = ((1 - arrival) * -13 + departure * 11) * (index % 2 ? -1 : 1);
      word.style.setProperty('--film-depth', `${depth.toFixed(1)}px`);
      word.style.setProperty('--film-scale', scale.toFixed(3));
      word.style.setProperty('--film-skew', `${skew.toFixed(2)}deg`);
      word.style.setProperty('--film-echo', Math.max(1 - arrival, departure).toFixed(3));
    });
    if (counter) counter.textContent = `${String(active + 1).padStart(2, '0')} / ${String(words.length).padStart(2, '0')}`;
  }

  function draw() {
    frameId = 0;
    const height = document.documentElement.clientHeight;
    let current;
    for (const item of navSections) {
      if (item.section.getBoundingClientRect().top > height * 0.42) break;
      current = item;
    }
    const heads = reduced ? [] : chapterHeads.map((head) => ({ head, top: head.getBoundingClientRect().top }));
    const interludeBounds = reduced ? null : interlude?.getBoundingClientRect();
    const stageHeight = interludeBounds && stage?.offsetHeight;
    const doctrineTop = reduced ? null : doctrine?.getBoundingClientRect().top;
    const uplinkTop = reduced ? null : uplink?.getBoundingClientRect().top;

    if (currentLink !== current?.link) {
      currentLink?.removeAttribute('aria-current');
      current?.link.setAttribute('aria-current', 'location');
      currentLink = current?.link;
    }
    heads.forEach(({ head, top }) => {
      const progress = smooth((height * 0.86 - top) / (height * 0.48));
      head.style.setProperty('--chapter-progress', progress.toFixed(3));
    });
    if (stageHeight && interludeBounds.top < height && interludeBounds.bottom > 0) {
      renderInterlude(interludeBounds, stageHeight);
    }
    if (doctrineTop != null && doctrineTop < height && doctrineTop > -height) {
      const progress = smooth((height * 0.88 - doctrineTop) / (height * 0.45));
      doctrine.style.setProperty('--doctrine-progress', progress.toFixed(3));
    }
    if (uplinkTop != null && uplinkTop < height && uplinkTop > -height) {
      const progress = smooth((height * 0.82 - uplinkTop) / (height * 0.64));
      uplink.style.setProperty('--uplink-progress', progress.toFixed(3));
    }
  }

  function queueDraw() {
    if (!frameId) frameId = requestAnimationFrame(draw);
  }

  function updateMotion(next) {
    const wasPinned = interlude?.classList.contains('is-kinetic');
    const bounds = wasPinned && interlude.getBoundingClientRect();
    const readingInterlude = bounds && bounds.top < 0 && bounds.bottom > innerHeight * 0.5;
    reduced = next;
    interlude?.classList.toggle('is-kinetic', !reduced && words.length > 0);
    root.classList.toggle('has-scroll-choreography', !reduced);
    if (reduced && readingInterlude) interlude.scrollIntoView({ behavior: 'instant' });
    lastInterludeProgress = undefined;
    queueDraw();
  }

  setupInterlude();
  addExposureScan();
  updateMotion(reduced);
  document.addEventListener('scroll', queueDraw, { passive: true });
  window.addEventListener('resize', queueDraw, { passive: true });
  window.addEventListener('pageshow', queueDraw);
  window.addEventListener('portfolio:motion', ({ detail }) => updateMotion(detail.reduced));
  motionPreference.addEventListener('change', ({ matches }) => updateMotion(matches || root.dataset.motion === 'reduced'));
  if ('ResizeObserver' in window) {
    new ResizeObserver(queueDraw).observe(document.body);
  }
})();
