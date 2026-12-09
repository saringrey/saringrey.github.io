/* Smooth scroll — inertial wheel travel with native scroll kept authoritative.
   The browser still owns window.scrollY (sticky, anchors, a11y, scrollbars all
   behave); this module only eases the position between wheel events. Touch and
   keyboard scrolling are never intercepted. */
(() => {
  const root = document.documentElement;
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = document.getElementById('nav');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
  const lerpBase = 0.26;

  let enabled = false;
  let frame = 0;
  let tween = null;
  let current = window.scrollY;
  let target = current;
  let lastWritten = Math.round(current);
  let lastTime = 0;

  const maxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);
  const navOffset = () => (nav ? nav.offsetHeight + 12 : 0);
  const reduced = () => systemMotion.matches || root.dataset.motion === 'reduced';

  function write(value) {
    lastWritten = value;
    window.scrollTo(0, value);
  }

  /* Elements that scroll themselves keep their wheel/trackpad gesture. */
  function scrollerFor(node) {
    let element = node instanceof Element ? node : node?.parentElement;
    while (element && element !== document.body) {
      const { overflowY } = getComputedStyle(element);
      if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
        && element.scrollHeight > element.clientHeight + 2) return element;
      element = element.parentElement;
    }
    return null;
  }

  function atEdge(element, delta) {
    if (delta < 0) return element.scrollTop <= 0;
    return element.scrollTop + element.clientHeight >= element.scrollHeight - 1;
  }

  function start() {
    if (!enabled || frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(step);
  }

  function step(now) {
    frame = 0;
    if (!enabled) return;

    if (tween) {
      const { from, to, start: began, duration, ease } = tween;
      const t = Math.min(1, (now - began) / duration);
      const value = from + (to - from) * ease(t);
      current = target = value;
      write(value);
      if (t < 1) {
        frame = requestAnimationFrame(step);
      } else {
        tween = null;
        current = target = to;
        write(to);
      }
      return;
    }

    const dt = Math.min(48, Math.max(1, now - lastTime || 16.7));
    lastTime = now;
    const blend = 1 - Math.pow(1 - lerpBase, dt / 16.667);
    const diff = target - current;

    if (Math.abs(diff) < 0.38) {
      current = target;
      write(target);
      return;
    }

    current += diff * blend;
    write(current);
    frame = requestAnimationFrame(step);
  }

  function glideTo(top) {
    const from = window.scrollY;
    const distance = Math.abs(top - from);
    // Chapter links that cross several screens skip intervening pinned scenes.
    if (distance < 2 || distance > innerHeight * 2.5) {
      tween = null;
      current = target = top;
      write(top);
      return;
    }
    tween = {
      from,
      to: top,
      start: performance.now(),
      // A chapter jump should respond immediately, even across the whole page.
      duration: Math.min(610, 210 + distance * 0.10),
      ease: easeOutQuart
    };
    target = top;
    current = from;
    start();
  }

  function scrollToElement(element, { immediate = false } = {}) {
    if (!element) return;
    // Respect the target's own scroll-margin-top when it declares one; the
    // nav height is only the fallback. Keeps anchors aligned with CSS.
    const margin = parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
    const offset = margin > 0 ? margin : navOffset();
    const top = clamp(
      Math.round(element.getBoundingClientRect().top + window.scrollY - offset),
      0,
      maxScroll()
    );
    if (!enabled || immediate || reduced()) {
      tween = null;
      current = target = top;
      write(top);
      return;
    }
    glideTo(top);
  }

  function onWheel(event) {
    if (!enabled || event.ctrlKey || event.defaultPrevented) return;
    const origin = event.target instanceof Element ? event.target : null;
    if (origin?.closest('dialog[open], [data-scroll-prevent], textarea, select')) return;

    const nested = origin ? scrollerFor(origin) : null;
    if (nested && !atEdge(nested, event.deltaY)) return;

    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    const delta = event.deltaY * unit * 1.05;
    if (!delta) return;

    event.preventDefault();
    tween = null;
    target = clamp(target + delta, 0, maxScroll());
    start();
  }

  /* A scroll the engine did not write (keys, scrollbar, touch) wins immediately. */
  function onScroll() {
    if (frame && Math.abs(window.scrollY - lastWritten) < 2) return;
    tween = null;
    current = target = window.scrollY;
    lastWritten = current;
  }

  function onClick(event) {
    if (!enabled || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;

    const element = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!element) return;

    event.preventDefault();
    if (element.matches('main, section, article, [tabindex]')) {
      element.focus({ preventScroll: true });
    }
    scrollToElement(element);
    if (location.hash !== url.hash) history.pushState(null, '', url.hash);
  }

  function configure() {
    const next = !systemMotion.matches && root.dataset.motion !== 'reduced';
    if (next === enabled) return;
    enabled = next;
    root.classList.toggle('has-smooth-scroll', enabled);
    tween = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    current = target = window.scrollY;
    lastWritten = current;
    window.dispatchEvent(new CustomEvent('portfolio:smooth-scroll', { detail: { enabled } }));
  }

  window.sarinScrollTo = (input, options) => {
    if (typeof input === 'number') {
      const top = clamp(input, 0, maxScroll());
      if (!enabled || reduced()) {
        current = target = top;
        write(top);
      } else {
        glideTo(top);
      }
      return;
    }
    const element = typeof input === 'string' ? document.querySelector(input) : input;
    if (element?.nodeType === 1) scrollToElement(element, options);
  };
  window.sarinScroll = { refresh: () => { target = clamp(target, 0, maxScroll()); }, enabled: () => enabled };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', window.sarinScroll.refresh, { passive: true });
  window.addEventListener('pageshow', onScroll);
  document.addEventListener('click', onClick);
  window.addEventListener('portfolio:motion', configure);
  systemMotion.addEventListener('change', configure);

  configure();
})();
