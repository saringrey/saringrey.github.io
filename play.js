/* play — runs the real projects inside the site, and opens gallery shots.

   [data-play="<id>"] opens the app from play/<id>/ in a modal dialog. Nothing
   is fetched until then, and closing the dialog unloads the app completely.
   `sarin:pause` tells the splash and the sound to stand down meanwhile.

   On touch screens the game gets a walk pad, a look pad and two buttons. They
   appear to it as a standard gamepad, which it already supports. puff.wire is a
   desktop layout, so narrow screens show it scaled down instead of cut off. */
(() => {
  const APPS = {
    'cheetah-peach': { title: 'The Cheetah & The Peach', note: 'about 13 MB', touch: true },
    'puff-wire': { title: 'puff.wire', note: 'about 2 MB', minWidth: 900 }
  };
  if (!('showModal' in HTMLDialogElement.prototype)) return;

  const pause = (detail) => window.dispatchEvent(new CustomEvent('sarin:pause', { detail }));
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };

  /* ---------------- app window ---------------- */
  const runner = make('dialog', 'runner');
  runner.setAttribute('aria-labelledby', 'runner-title');
  const bar = make('header', 'runner__bar');
  const title = make('h2', 'runner__title');
  title.id = 'runner-title';
  const tab = make('a', 'runner__tab', 'Open in a new tab');
  tab.target = '_blank';
  tab.rel = 'noopener';
  const close = make('button', 'runner__close', 'Close');
  close.type = 'button';
  bar.append(title, tab, close);
  const room = make('div', 'runner__room');
  const status = make('p', 'runner__status');
  status.setAttribute('role', 'status');
  room.append(status);
  runner.append(bar, room);
  document.body.append(runner);

  /* ---------------- touch controls, as a gamepad ---------------- */
  const touch = matchMedia('(any-pointer: coarse)');
  const pad = {
    id: 'sarin touch', index: 0, connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }))
  };
  const press = (i, down) => { pad.buttons[i] = { pressed: down, touched: down, value: down ? 1 : 0 }; };

  const stick = (label, axis) => {
    const el = make('div', 'pad__stick');
    el.append(make('span', '', label), make('i'));
    let id = null;
    const move = (e) => {
      if (e.pointerId !== id) return;
      const r = el.getBoundingClientRect();
      let x = ((e.clientX - r.left) / r.width) * 2 - 1;
      let y = ((e.clientY - r.top) / r.height) * 2 - 1;
      const far = Math.max(1, Math.hypot(x, y));
      x /= far;
      y /= far;
      pad.axes[axis] = x;
      pad.axes[axis + 1] = y;
      if (axis === 0) press(7, Math.hypot(x, y) > 0.97); /* the rim runs */
      el.style.setProperty('--x', x.toFixed(2));
      el.style.setProperty('--y', y.toFixed(2));
    };
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      pad.axes[axis] = pad.axes[axis + 1] = 0;
      if (axis === 0) press(7, false);
      el.style.setProperty('--x', 0);
      el.style.setProperty('--y', 0);
    };
    el.addEventListener('pointerdown', (e) => { id = e.pointerId; el.setPointerCapture(id); move(e); });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    return el;
  };
  const key = (label, i) => {
    const el = make('button', '', label);
    el.type = 'button';
    el.addEventListener('pointerdown', () => press(i, true));
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => el.addEventListener(n, () => press(i, false)));
    return el;
  };
  const controls = make('div', 'pad');
  const keys = make('div', 'pad__keys');
  keys.append(key('act', 0), key('jump', 1));
  controls.append(stick('walk', 0), keys, stick('look', 2));

  const sideways = make('p', 'runner__note', 'Built for a desktop. Turn your phone sideways for bigger controls.');

  let frame = null;
  let minWidth = 0;
  const MIN_HEIGHT = 560;
  const fitFrame = () => {
    if (!frame) return;
    const { clientWidth: w, clientHeight: h } = room;
    const s = minWidth ? Math.min(1, w / minWidth, h / MIN_HEIGHT) : 1;
    Object.assign(frame.style, s < 1
      ? { width: `${w / s}px`, height: `${h / s}px`, transform: `scale(${s})` }
      : { width: '', height: '', transform: '' });
  };
  new ResizeObserver(fitFrame).observe(room);

  const run = (id) => {
    const app = APPS[id];
    if (!app || runner.open) return;
    // Attaching a trackpad does not remove an iPad's touchscreen.
    const hasTouch = touch.matches || navigator.maxTouchPoints > 0;
    title.textContent = app.title;
    tab.href = `play/${id}/`;
    status.textContent = `Loading ${app.title}, ${app.note}.`;
    frame = make('iframe', 'runner__frame');
    frame.title = app.title;
    frame.allow = 'autoplay; fullscreen; bluetooth; gamepad';
    frame.addEventListener('load', () => {
      if (!frame) return;
      status.textContent = '';
      runner.classList.add('is-ready');
      if (app.touch && hasTouch) {
        Object.defineProperty(frame.contentWindow.navigator, 'getGamepads', { value: () => [pad] });
      }
      frame.focus();
    });
    frame.src = `play/${id}/`;
    room.append(frame);
    minWidth = app.minWidth || 0;
    if (app.touch && hasTouch) runner.append(controls);
    if (minWidth && hasTouch) runner.append(sideways);
    runner.showModal();
    fitFrame();
    pause(true);
  };
  close.addEventListener('click', () => runner.close());
  runner.addEventListener('close', () => {
    frame?.remove();
    frame = null;
    controls.remove();
    sideways.remove();
    runner.classList.remove('is-ready');
    pause(false);
  });
  /* leaving through the new tab: do not keep a second copy running here */
  tab.addEventListener('click', () => runner.close());

  window.sarinPlay = { run, ids: Object.keys(APPS) };

  /* case studies whose project can run get a button beside the repo link */
  Object.entries(APPS).forEach(([id, app]) => {
    if (document.querySelector(`[data-play="${id}"]`)) return;
    const repo = document.querySelector(`#${id} .case__repo`);
    if (!repo) return;
    const button = make('button', 'play', `Run ${app.title} here`);
    button.type = 'button';
    button.dataset.play = id;
    repo.before(button);
  });

  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-play]');
    if (button) run(button.dataset.play);
  });

  /* ---------------- gallery viewer ---------------- */
  const shots = [...document.querySelectorAll('.shots__link')];
  if (!shots.length) return;
  const viewer = make('dialog', 'viewer');
  viewer.setAttribute('aria-label', 'Screenshot');
  const picture = make('img', 'viewer__img');
  const foot = make('div', 'viewer__bar');
  const caption = make('p', 'viewer__cap');
  const prev = make('button', '', 'Previous');
  const next = make('button', '', 'Next');
  const done = make('button', '', 'Close');
  [prev, next, done].forEach((b) => { b.type = 'button'; });
  foot.append(caption, prev, next, done);
  viewer.append(picture, foot);
  document.body.append(viewer);

  let index = 0;
  let strip = [];
  const showShot = (i) => {
    index = (i + strip.length) % strip.length;
    const link = strip[index];
    const img = link.querySelector('img');
    picture.src = link.href;
    picture.alt = img.alt;
    picture.width = img.getAttribute('width');
    picture.height = img.getAttribute('height');
    caption.textContent = link.parentElement.querySelector('.cap').textContent.replace(/\s+/g, ' ').trim();
  };
  shots.forEach((link) => link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    strip = [...link.closest('.shots').querySelectorAll('.shots__link')];
    showShot(strip.indexOf(link));
    viewer.showModal();
  }));
  prev.addEventListener('click', () => showShot(index - 1));
  next.addEventListener('click', () => showShot(index + 1));
  done.addEventListener('click', () => viewer.close());
  let swipe = null;
  picture.addEventListener('pointerdown', (e) => {
    swipe = e.isPrimary && e.pointerType === 'touch' ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  });
  picture.addEventListener('pointercancel', () => { swipe = null; });
  picture.addEventListener('pointerup', (e) => {
    if (swipe?.id !== e.pointerId) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > Math.max(42, Math.abs(dy) * 1.5)) showShot(index - Math.sign(dx));
  });
  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') showShot(index - 1);
    if (e.key === 'ArrowRight') showShot(index + 1);
  });
})();
