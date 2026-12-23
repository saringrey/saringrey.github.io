/* ============================================================
   sarin grey — code dreamweaver
   interactions, 3d field, live datamosh
   ============================================================ */

(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const motionSystem = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const compactLayout = matchMedia('(max-width: 860px), (any-pointer: coarse)');
  let paused = false;
  try { paused = localStorage.getItem('portfolio.motion') === 'reduced'; } catch {}
  let reduce = motionSystem.matches || paused;
  let fine = false;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* ---------------- boot / splash ----------------
     The splash stays in the page after it closes, so [data-splash-open] can
     bring it back. showcase.js runs what is on it and listens to `sarin:splash`. */
  const boot = $('.boot');
  if (boot) {
    const rest = Array.from(document.body.children)
      .filter((el) => el !== boot && !/^(SCRIPT|DIALOG)$/.test(el.tagName) && !el.matches('.cursor, .skip'));
    const enter = $('.boot__enter', boot);
    let away = 0;
    let opener = null;

    const setSplash = (open, subject) => {
      window.clearTimeout(away);
      root.classList.toggle('splash-lock', open);
      rest.forEach((el) => { el.inert = open; });
      if (open) {
        boot.hidden = false;
        boot.getBoundingClientRect(); /* start the fade from the hidden state */
      } else {
        away = window.setTimeout(() => { boot.hidden = true; }, reduce ? 200 : 900);
      }
      boot.classList.toggle('is-out', !open);
      window.dispatchEvent(new CustomEvent('sarin:splash', { detail: { open, subject } }));
    };
    const leave = () => {
      if (boot.classList.contains('is-out')) return;
      setSplash(false);
      opener?.focus({ preventScroll: true });
      opener = null;
    };
    window.sarinLeaveSplash = leave;

    enter.addEventListener('click', leave);
    $('.skip')?.addEventListener('click', (e) => {
      if (boot.classList.contains('is-out')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      leave();
      const artifacts = $('#artifacts');
      artifacts?.focus({ preventScroll: true });
      artifacts?.scrollIntoView({ block: 'start' });
    }, true);
    $$('[data-splash-open]').forEach((button) => button.addEventListener('click', () => {
      opener = button;
      setSplash(true, button.dataset.splashOpen);
    }));

    root.classList.add('splash-lock');
    rest.forEach((el) => { el.inert = true; });
    enter.focus({ preventScroll: true });
  }

  /* ---------------- clock (chicago) ---------------- */
  /* 12-hour, lowercase meridiem — reads like the rest of the page */
  const fmt = (o) => {
    const opts = { timeZone: 'America/Chicago', hour12: true, ...o };
    try {
      return new Intl.DateTimeFormat('en-US', opts);
    } catch (e) {
      return new Intl.DateTimeFormat(undefined, opts);
    }
  };
  const clockHM = fmt({ hour: 'numeric', minute: '2-digit' });
  const clockHMS = fmt({ hour: 'numeric', minute: '2-digit', second: '2-digit' });
  const navClock = $('#clock');
  const footClock = $('#foot-clock');

  const tick = () => {
    const now = new Date();
    if (navClock) navClock.textContent = clockHM.format(now).toLowerCase();
    if (footClock) footClock.textContent = clockHMS.format(now).toLowerCase();
  };
  tick();
  window.setInterval(tick, 1000);

  /* ---------------- pointer state ---------------- */
  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let cx = mx;
  let cy = my;
  let press = 0;
  let pressTarget = 0;

  const cursor = $('.cursor');
  const ring = $('.cursor__ring');
  const dot = $('.cursor__dot');
  const cursorLabel = $('.cursor__label');

  // On a tablet, a trackpad and the touchscreen can both be available.
  let usingMouse = true;
  const updatePointer = () => {
    fine = !reduce && usingMouse && hover.matches;
    root.classList.toggle('has-cursor', fine);
  };
  updatePointer();
  hover.addEventListener('change', updatePointer);
  document.addEventListener('pointerover', (e) => {
    const mouse = e.pointerType === 'mouse';
    if (mouse === usingMouse) return;
    usingMouse = mouse;
    updatePointer();
  }, { passive: true });

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;

    if (fine && dot && e.pointerType === 'mouse') placeCursor(dot, mx, my);

    /* the frame loop eases the hero and panel tilt toward the pointer */
    if (!reduce) {
      pointerDirty = true;
      if (fine && ring) cursorLive = true;
      kick();
    }
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    if (!reduce) {
      pointerDirty = true;
      kick();
    }
  }, { passive: true });

  if (cursor) {
    const hoverables = 'a, button, .index__row, .tilt, .doc__col, .tags li';
    document.addEventListener('pointerover', (e) => {
      if (!fine || e.pointerType !== 'mouse') return;
      const t = e.target.closest ? e.target.closest(hoverables) : null;
      if (!t) return;
      const isView = !!t.closest('.tilt') || t.classList.contains('index__row');
      cursor.classList.toggle('is-view', isView);
      cursor.classList.toggle('is-hover', !isView);
      if (cursorLabel) cursorLabel.textContent = isView ? 'view' : '';
    });
    document.addEventListener('pointerout', (e) => {
      const t = e.target.closest ? e.target.closest(hoverables) : null;
      if (!t) return;
      cursor.classList.remove('is-hover', 'is-view');
      if (cursorLabel) cursorLabel.textContent = '';
    });
  }

  /* ---------------- scroll state ---------------- */
  const bar = $('.rail__fill');
  const pct = $('.rail__pct');
  const nav = $('#nav');
  const tiltEls = $$('.tilt');
  const hero = $('.hero');
  const heroScene = $('#hero-scene');

  if (nav && 'IntersectionObserver' in window) {
    const chapterLinks = new Map($$('.nav__links a[href^="#"]', nav).map((link) => [link.hash.slice(1), link]));
    let chapters;
    const observeChapters = () => {
      chapters?.disconnect();
      const readingLine = Math.floor(window.innerHeight * 0.38);
      const bottom = Math.max(0, window.innerHeight - readingLine - 1);
      chapters = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          const link = chapterLinks.get(target.id);
          if (isIntersecting) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }, { rootMargin: `-${readingLine}px 0px -${bottom}px 0px` });
      chapterLinks.forEach((link, id) => {
        const chapter = document.getElementById(id);
        if (chapter) chapters.observe(chapter);
      });
    };
    observeChapters();
    window.addEventListener('resize', observeChapters, { passive: true });
  }

  /* ---------------- scroll 3d state ---------------- */
  const easeS = (t) => t * t * (3 - 2 * t);
  const clampS = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  const splitWords = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const value = node.nodeValue;
      if (!value || !value.trim()) return;
      const frag = document.createDocumentFragment();
      value.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (!part.trim()) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        const span = document.createElement('span');
        span.className = 'wd';
        span.textContent = part;
        frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return Array.from(el.querySelectorAll('.wd'));
  };

  const rand = (a, b) => a + Math.random() * (b - a);

  /* Compare before writing: the same value never re-invalidates style. */
  const written = new WeakMap();
  const setStyle = (el, prop, value) => {
    let map = written.get(el);
    if (!map) written.set(el, (map = new Map()));
    if (map.get(prop) === value) return;
    map.set(prop, value);
    el.style.setProperty(prop, value);
  };

  /* Cursor follows on the transform channel: no left/top layout writes. */
  const placeCursor = (el, x, y, scale = 1) => {
    setStyle(el, 'transform', `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`);
  };
  if (fine && ring) placeCursor(ring, cx, cy);
  if (fine && dot) placeCursor(dot, mx, my);

  if (ring) {
    const setPress = (value) => {
      if (!fine) return;
      pressTarget = value;
      cursorLive = true;
      kick();
    };
    window.addEventListener('pointerdown', () => setPress(1), { passive: true });
    window.addEventListener('pointerup', () => setPress(0), { passive: true });
    window.addEventListener('pointercancel', () => setPress(0), { passive: true });
  }

  /* Once the entrance ends, let opacity follow scroll directly. */
  const settle = (el) => {
    const wait = (parseFloat(el.style.getPropertyValue('--fd')) || 0) + 550;
    window.setTimeout(() => el.classList.add('is-lit'), wait);
  };

  /* ----------------------------------------------------------------
     Five ways to leave a frame — and so five ways to arrive, since
     every curve runs both directions:
       huge   blows up several times its size and rushes the viewer
       tunnel recedes into the far end of the z axis and shrinks
       swing  pivots away on a wide arc, sometimes from a corner
       drift  slides far out sideways with almost no depth change
       hold   sits perfectly still, then is simply gone
     Each group draws from a shuffled deck so neighbours never move
     alike, and short pieces are the ones allowed to grow.
     ---------------------------------------------------------------- */
  const MODES = ['tunnel', 'swing', 'drift', 'hold'];
  const wordCount = (el) => (el.textContent || '').trim().split(/\s+/).filter(Boolean).length;
  const shuffle = (arr) => arr
    .map((v) => [Math.random(), v])
    .sort((a, b) => a[0] - b[0])
    .map((v) => v[1]);

  const seedFrag = (kid, mode) => {
    /* how far this piece may grow before it swallows the viewport */
    const w = kid.getBoundingClientRect().width || 1;
    const cap = Math.max(1.3, Math.min(3.2, (window.innerWidth * 1.3) / w));
    kid.style.setProperty('--fd', `${Math.round(rand(0, 140) / 35) * 35}ms`);
    kid.style.setProperty('--fdu', `${rand(0.32, 0.5).toFixed(2)}s`);
    if (mode === 'swing') {
      kid.style.setProperty('--fgo', Math.random() < 0.5 ? '50% 0%' : '0% 50%');
    }
    kid.frag = {
      mode,
      lag: rand(-0.2, 0.2),
      kill: rand(0.86, 1.02),
      start: mode === 'huge' ? rand(0.1, 0.24) : rand(0.28, 0.7),
      fade: mode === 'huge' ? rand(0.95, 1.25) : rand(0.55, 1.05),
      drift: rand(-1, 1),
      /* tunnel */
      z: rand(0.7, 2.2),
      y: rand(-1.4, 1.4),
      r: rand(-1, 1),
      shrink: rand(0.34, 0.56),
      /* huge */
      grow: rand(0.62, 1) * (cap - 1),
      pop: rand(80, 260),
      /* swing */
      swing: rand(9, 26)
    };
  };

  const fragGroups = $$('[data-frag]').map((el) => {
    const kids = Array.from(el.children);
    /* roughly a third of the groups send one short piece enormous, so it
       stays an event rather than the house style */
    const small = kids.filter((k) => wordCount(k) <= 12);
    const growers = new Set(
      kids.length >= 2 && small.length && Math.random() < 0.6 ? shuffle(small).slice(0, 1) : []
    );
    const deck = shuffle(MODES);
    kids.forEach((kid, i) => seedFrag(kid, growers.has(kid) ? 'huge' : deck[i % deck.length]));
    return { el, kids };
  });

  const splitGroups = $$('[data-split]').map((el) => {
    const words = splitWords(el);
    words.forEach((w) => {
      w.wRate = rand(0.72, 1.3);
      w.wLag = rand(-0.14, 0.14);
    });
    return { el, words };
  });

  const zoomSection = $('.zoom');
  const zoomWords = zoomSection ? $$('.zw', zoomSection) : [];
  const zoomCount = $('#zoom-count');
  const zoomBar = $('.zoom__bar i');
  const zoomMedia = $('.zoom__media');

  /* ------------------------------------------------------------------
     Layout cache + write cache.

     Positions only change on resize, so they are measured then and
     derived from scrollY while scrolling. Style values are also compared
     before writing, so a slow scroll stops re-invalidating the same text.
     ------------------------------------------------------------------ */
  const boxes = new WeakMap();
  let maxScroll = 0;
  /* Shared scratch rect: every caller reads it before the next lookup. */
  const viewRect = { top: 0, bottom: 0, left: 0, width: 0, height: 0 };
  const viewBox = (el, y) => {
    const b = boxes.get(el);
    if (!b) return null;
    const top = b.top - y;
    viewRect.top = top;
    viewRect.bottom = top + b.height;
    viewRect.left = b.left;
    viewRect.width = b.width;
    viewRect.height = b.height;
    return viewRect;
  };
  const measureBoxes = () => {
    const y = window.scrollY;
    const put = (el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      boxes.set(el, { top: r.top + y, left: r.left, width: r.width, height: r.height });
    };
    put(hero);
    tiltEls.forEach(put);
    fragGroups.forEach((group) => put(group.el));
    splitGroups.forEach((group) => put(group.el));
    put(zoomSection);
    maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  };
  measureBoxes();

  let measureQueued = false;
  const queueMeasure = () => {
    if (measureQueued) return;
    measureQueued = true;
    window.requestAnimationFrame(() => {
      measureQueued = false;
      measureBoxes();
      if (reduce) {
        chrome(window.scrollY);
        return;
      }
      needsApply = true;
      pointerDirty = true;
      kick();
    });
  };
  window.addEventListener('resize', queueMeasure, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(queueMeasure).observe(document.body);

  /* ------------------------------------------------------------------
     One clock for every scroll-driven value. `smoothY` eases toward the
     real offset; everything below resolves depth against it, so a group is
     whole at the centre of the screen and separates as it leaves.
     ------------------------------------------------------------------ */
  let smoothY = window.scrollY;
  let lastY = smoothY;
  let velocity = 0;
  let lastFrameAt = 0;
  let needsApply = true;
  let pointerDirty = true;
  let tiltLive = false;
  let raf = 0;
  let cursorLive = false;

  /* fraction of the remaining distance to cover this frame, at any refresh rate */
  const ease = (base, dt) => 1 - Math.pow(base, dt / 16.7);

  const chrome = (y) => {
    if (!maxScroll) maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const p = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
    if (bar) setStyle(bar, 'height', `${p * 100}%`);
    if (pct) {
      const t = String(Math.round(p * 100)).padStart(2, '0');
      if (pct.textContent !== t) pct.textContent = t;
    }
  };

  const onScroll = () => {
    const y = window.scrollY;
    velocity = y - lastY;

    if (nav) {
      nav.classList.toggle('is-hidden', !reduce && !root.classList.contains('splash-lock') && y > lastY && y > 340);
      nav.classList.toggle('is-solid', y > 40);
    }
    lastY = y;

    if (reduce) {
      chrome(y);
      return;
    }

    needsApply = true;

    /* frames can be throttled (background tab, embedded view): resolve at
       once instead of waiting for a frame that never arrives */
    if (performance.now() - lastFrameAt > 400) {
      smoothY = y;
      chrome(y);
      depth(16.7);
      needsApply = false;
    } else {
      kick();
    }
  };

  const heroTilt = { x: 0, y: 0 };
  const tiltPointer = new WeakMap();

  const depth = (dt) => {
    const vh = window.innerHeight;
    const compact = compactLayout.matches;
    const y = window.scrollY;
    const delta = y - smoothY;
    /* -1 above the fold, 0 centred, 1 below */
    const mid = (top, h) => Math.max(-1, Math.min(1, (top + h / 2 - vh / 2) / (vh / 2)));

    if (hero && heroScene) {
      const hr = viewBox(hero, y);
      if (hr) {
        const top = hr.top + delta;
        if (top < vh && hr.bottom > 0) {
          const hp = Math.min(1, Math.max(0, -top / Math.max(1, hr.height * 0.92)));
          setStyle(heroScene, '--hxS', `${(hp * 18).toFixed(2)}deg`);
          setStyle(heroScene, '--hzS', `${(-hp * 260).toFixed(1)}px`);
          setStyle(heroScene, '--hsS', `${(1 - hp * 0.16).toFixed(3)}`);
        }
      }
    }

    for (const el of tiltEls) {
      const r = viewBox(el, y);
      if (!r) continue;
      const top = r.top + delta;
      if (r.bottom < -320 || top > vh + 320) continue;

      const raw = parseFloat(el.dataset.tilt) || 1;
      const shot = el.closest('.shots');
      const k = (shot ? raw * 0.28 : raw) * (Math.abs(delta) > 28 ? 0.18 : 1);
      const c = mid(top, r.height);
      const dist = Math.abs(c);
      setStyle(el, '--ryS', `${(c * 17 * k).toFixed(2)}deg`);
      setStyle(el, '--rxS', `${(c * -7 * k).toFixed(2)}deg`);
      setStyle(el, '--rzS', `${(c * 1.6 * k).toFixed(2)}deg`);
      setStyle(el, '--pyS', `${(-c * 52 * k).toFixed(1)}px`);
      setStyle(el, '--tzS', `${(-dist * 240 * k).toFixed(1)}px`);
      setStyle(el, '--scS', `${(1 - dist * 0.09 * k).toFixed(3)}`);
    }

    fragGroups.forEach((group) => {
      const r = viewBox(group.el, y);
      if (!r) return;
      if (r.bottom < -vh * 0.55 || r.top > vh * 1.7) return;
      if (r.top < vh && r.bottom > 0) {
        group.kids.forEach((kid) => {
          if (kid.classList.contains('is-in')) return;
          kid.classList.add('is-in');
          settle(kid);
        });
      }
      const c = mid(r.top + delta, r.height);
        const n = group.kids.length;
        for (let i = 0; i < n; i++) {
          const kid = group.kids[i];
          const s = kid.frag;
          const k = (compact ? 0.13 : fine ? 0.45 : 0.28) * (Number(kid.dataset.depth) || 1);
          const t = c + s.lag;
          const a = Math.abs(t);
          const out = Math.max(0, (a - s.start) / (1 - s.start));
          let fx = 0;
          let fy = 0;
          let fz = 0;
          let fr = 0;
          let fs = 1;

          if (s.mode === 'huge') {
            const q = Math.max(0, (a - 0.06) / 0.94);
            // Leave room for captions even when a gallery tile swells at the edge.
            fs = 1 + Math.min(q * q * s.grow * k, compact ? 0.035 : Infinity);
            fz = Math.min(q * q * s.pop * k, compact ? 12 : Infinity);
            fy = t * 14 * k;
            fr = t * s.r * 4 * k;
          } else if (s.mode === 'tunnel') {
            const q = Math.min(1, a / s.kill);
            fs = 1 - q * q * s.shrink * k;
            fz = -q * q * 540 * s.z * k;
            fy = t * 34 * s.y * k;
            fr = t * s.r * 14 * k;
          } else if (s.mode === 'swing') {
            fr = t * s.swing * k;
            fs = 1 - a * 0.06 * k;
            fy = t * 22 * s.y * k;
            fx = t * s.drift * 1.6 * k;
          } else if (s.mode === 'drift') {
            const q = Math.min(1, a / s.kill);
            fx = s.drift * q * q * 20 * k;
            fy = (s.drift * q * q * 15 + t * 8) * k;
            fs = 1 - q * 0.1 * k;
          } else {
            fs = 1 - a * 0.04;
            fy = t * 8;
            fr = t * 2.5;
          }

          if (kid.classList.contains('index__row')) {
            fx = 0; fy = 0; fz = 0; fr = 0; fs = 1;
          }
          setStyle(kid, '--fx', `${fx.toFixed(2)}vw`);
          setStyle(kid, '--fz', `${fz.toFixed(1)}px`);
          setStyle(kid, '--fy', `${fy.toFixed(1)}px`);
          setStyle(kid, '--fr', `${fr.toFixed(2)}deg`);
          setStyle(kid, '--fs', `${Math.max(0.2, fs).toFixed(3)}`);
          setStyle(kid, '--fo', (1 - clampS(out * s.fade) * 0.12).toFixed(3));
        }
    });

    splitGroups.forEach((group) => {
      const r = viewBox(group.el, y);
      if (!r) return;
      if (r.bottom < -vh * 0.4 || r.top > vh * 1.5) return;
      const c = mid(r.top + delta, r.height);
      const dist = Math.abs(c);
      const n = group.words.length;
      const denom = n > 1 ? (n - 1) / 2 : 1;
      for (let i = 0; i < n; i++) {
        const w = group.words[i];
        const t = c + w.wLag;
        const sp = dist < 0.22 || compact ? 0 : (n > 1 ? (i - denom) / denom : 0) * w.wRate;
        setStyle(w, '--wy', `${(t * 18 * sp).toFixed(1)}px`);
        setStyle(w, '--wz2', `${(-Math.abs(t) * 80 * Math.abs(sp)).toFixed(1)}px`);
        setStyle(w, '--wrz', `${(t * 2.2 * sp).toFixed(2)}deg`);
      }
    });

    if (zoomSection && zoomWords.length) {
      const r = viewBox(zoomSection, y);
      if (!r) return;
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return;
      const span = Math.max(1, r.height - vh);
      const p = Math.max(0, Math.min(1, -(r.top + delta) / span));
      const n = zoomWords.length;
      for (let i = 0; i < n; i++) {
        const t = p * (n - 1) - i;
        const ent = easeS(clampS((t + 0.55) / 0.55));
        const ext = easeS(clampS((t - 0.45) / 0.6));
        const sc = Math.min(1, 0.62 + 0.38 * ent);
        const z = -860 * (1 - ent) + 620 * ext * ext;
        const op = ent * (1 - ext);
        const ry = (1 - ent) * -34 + ext * 18;
        const w = zoomWords[i];
        setStyle(w, '--ws', sc.toFixed(3));
        setStyle(w, '--wz', `${z.toFixed(1)}px`);
        setStyle(w, '--wo', op.toFixed(3));
        setStyle(w, '--wr', `${ry.toFixed(2)}deg`);
      }
      if (zoomCount) {
        const cur = Math.min(n, Math.round(p * (n - 1)) + 1);
        const txt = `${String(cur).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
        if (zoomCount.textContent !== txt) zoomCount.textContent = txt;
      }
      if (zoomBar) setStyle(zoomBar, 'transform', `scaleX(${p.toFixed(4)})`);
      if (zoomMedia) {
        setStyle(
          zoomMedia,
          'transform',
          `translate3d(0, ${((0.5 - p) * 90).toFixed(1)}px, 0) scale(${(1.04 + p * 0.12).toFixed(3)})`
        );
      }
    }
  };

  /* Pointer-driven tilt only: moving the mouse no longer re-resolves every
     scroll fracture group. Scroll frames still refresh it, so a panel sliding
     under a stationary pointer keeps tracking correctly. */
  const aimDepth = (dt) => {
    const vh = window.innerHeight;
    let live = false;

    if (hero && heroScene) {
      const hr = viewBox(hero, smoothY);
      if (hr && hr.top < vh && hr.bottom > 0) {
        const hk = ease(0.78, dt);
        const hTargetX = -(my / Math.max(1, vh) - 0.5) * 6;
        const hTargetY = (mx / Math.max(1, window.innerWidth) - 0.5) * 8;
        heroTilt.x += (hTargetX - heroTilt.x) * hk;
        heroTilt.y += (hTargetY - heroTilt.y) * hk;
        if (Math.abs(hTargetX - heroTilt.x) + Math.abs(hTargetY - heroTilt.y) > 0.02) live = true;
        setStyle(heroScene, '--hx', `${heroTilt.x.toFixed(2)}deg`);
        setStyle(heroScene, '--hy', `${heroTilt.y.toFixed(2)}deg`);
      }
    }

    const tk = ease(0.8, dt);
    for (const el of tiltEls) {
      const r = viewBox(el, smoothY);
      if (!r) continue;
      if (r.bottom < -320 || r.top > vh + 320) continue;

      let st = tiltPointer.get(el);
      if (!st) {
        st = { rx: 0, ry: 0 };
        tiltPointer.set(el, st);
      }
      let tx = 0;
      let ty = 0;
      if (fine && mx >= r.left && mx <= r.left + r.width && my >= r.top && my <= r.bottom) {
        tx = -((my - r.top) / Math.max(1, r.height) - 0.5) * 8;
        ty = ((mx - r.left) / Math.max(1, r.width) - 0.5) * 9;
      }
      st.rx += (tx - st.rx) * tk;
      st.ry += (ty - st.ry) * tk;
      if (Math.abs(st.rx) < 0.02) st.rx = 0;
      if (Math.abs(st.ry) < 0.02) st.ry = 0;
      if (Math.abs(tx - st.rx) > 0.02 || Math.abs(ty - st.ry) > 0.02) live = true;
      setStyle(el, '--rxP', `${st.rx.toFixed(2)}deg`);
      setStyle(el, '--ryP', `${st.ry.toFixed(2)}deg`);
    }
    tiltLive = live;
  };

  const frame = (now) => {
    raf = 0;
    if (reduce) return;
    const dt = lastFrameAt ? Math.min(64, now - lastFrameAt) : 16.7;
    lastFrameAt = now;

    const y = window.scrollY;
    const diff = y - smoothY;
    let easing = false;
    if (Math.abs(diff) > 0.4) {
      /* snappy: a wheel notch lands within a couple of frames */
      smoothY += diff * ease(0.7, dt);
      needsApply = true;
      easing = true;
    } else if (smoothY !== y) {
      smoothY = y;
      needsApply = true;
    }

    velocity *= ease(0.9, dt);

    if (needsApply) {
      needsApply = false;
      chrome(smoothY);
      depth(dt);
      pointerDirty = true;
    }
    if (pointerDirty || tiltLive) {
      pointerDirty = false;
      aimDepth(dt);
    }

    if (cursorLive && ring) {
      const ck = ease(0.82, dt);
      cx += (mx - cx) * ck;
      cy += (my - cy) * ck;
      press += (pressTarget - press) * ease(0.72, dt);
      if (Math.abs(pressTarget - press) < 0.005) press = pressTarget;
      placeCursor(ring, cx.toFixed(1), cy.toFixed(1), (1 - press * 0.18).toFixed(3));
      if (Math.abs(mx - cx) + Math.abs(my - cy) < 0.3 && press === pressTarget) cursorLive = false;
    }

    if (easing || tiltLive || cursorLive) raf = window.requestAnimationFrame(frame);
  };

  const kick = () => {
    if (raf) return;
    lastFrameAt = 0;
    raf = window.requestAnimationFrame(frame);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  /* ---------------- reveals ---------------- */
  const revealEls = $$('.reveal, [data-frag] > *');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        settle(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });

    revealEls.forEach((el) => {
      el.style.setProperty('--d', `${Math.floor(Math.random() * 4) * 80}ms`);
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------------- artifacts preview ---------------- */
  const preview = $('.preview');
  const previewImg = preview ? $('img', preview) : null;

  if (preview && previewImg) {
    let activeRow = null;
    let on = false;
    const hide = () => {
      on = false;
      preview.classList.remove('is-on');
    };
    compactLayout.addEventListener('change', hide);
    hover.addEventListener('change', hide);
    window.addEventListener('portfolio:motion', hide);

    const placePreview = () => {
      if (!on || !activeRow) return;
      const rr = activeRow.getBoundingClientRect();
      const parkX = Math.min(168, window.innerWidth * 0.18);
      const parkY = Math.max(130, rr.top + rr.height / 2);
      setStyle(preview, 'left', `${parkX}px`);
      setStyle(preview, 'top', `${parkY}px`);
    };

    $$('.index__row').forEach((row) => {
      const show = (e) => {
        if (!fine || compactLayout.matches || e.pointerType !== 'mouse') return;
        const src = row.dataset.preview;
        if (src && previewImg.getAttribute('src') !== src) previewImg.src = src;
        const alt = `${row.dataset.label || ''} preview`;
        if (previewImg.alt !== alt) previewImg.alt = alt;
        activeRow = row;
        on = true;
        placePreview();
        preview.classList.add('is-on');
      };
      row.addEventListener('pointerenter', show);
      row.addEventListener('pointerleave', hide);
    });

    window.addEventListener('scroll', placePreview, { passive: true });
    window.addEventListener('resize', placePreview, { passive: true });
  }



  /* A bounded ambient canvas only draws on screen while the tab is visible. */
  const animateCanvas = (element, draw) => {
    let visible = !('IntersectionObserver' in window);
    let pending = 0;
    let lastDraw = -Infinity;

    const frame = (now) => {
      if (now - lastDraw >= 31) {
        lastDraw = now;
        draw(now);
      }
      pending = window.requestAnimationFrame(frame);
    };

    const update = () => {
      if (visible && !document.hidden && !reduce && !root.classList.contains('splash-lock')) {
        if (!pending) pending = window.requestAnimationFrame(frame);
      } else if (pending) {
        window.cancelAnimationFrame(pending);
        pending = 0;
      }
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      }).observe(element);
    }
    document.addEventListener('visibilitychange', update);
    window.addEventListener('sarin:splash', update);
    window.addEventListener('portfolio:motion', update);
    update();
  };

  /* ---------------- 3d field ---------------- */
  const field = $('#field');
  const fieldContext = field?.getContext('2d');
  if (fieldContext) {
    const ctx = fieldContext;
    let W = 0;
    let H = 0;
    let DPR = 1;

    const resize = () => {
      W = field.clientWidth || window.innerWidth;
      H = field.clientHeight || window.innerHeight;
      DPR = Math.min(window.devicePixelRatio || 1, 1.5);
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
    let rx = -0.16;
    let camZ = 0;
    let aimX = 0;
    let aimY = 0;
    let lastAt = 0;
    const projected = [0, 0, 0, 0];
    const boneShades = Array.from({ length: 12 }, (_, i) => `rgba(236,231,221,${(0.06 + (i / 11) * 0.42).toFixed(2)})`);
    const cyanShades = Array.from({ length: 12 }, (_, i) => `rgba(111,233,255,${(0.18 + (i / 11) * 0.35).toFixed(2)})`);

    /* Writes into a shared tuple instead of allocating one per point. */
    const project = (p, cyw, syw, cxp, sxp, out) => {
      const x1 = p[0] * cyw - p[2] * syw;
      const z1 = p[0] * syw + p[2] * cyw;
      const y1 = p[1] * cxp - z1 * sxp;
      const z2 = p[1] * sxp + z1 * cxp;
      const zz = z2 + 1280 - camZ;
      if (zz < 60) return false;
      const s = 900 / zz;
      out[0] = W / 2 + x1 * s;
      out[1] = H * 0.45 + y1 * s;
      out[2] = zz;
      out[3] = s;
      return true;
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

    const draw = (now = performance.now()) => {
      const dt = lastAt ? Math.min(64, now - lastAt) : 16.7;
      lastAt = now;

      ctx.fillStyle = 'rgba(7,7,10,0.3)';
      ctx.fillRect(0, 0, W, H);

      ry += 0.003 * (dt / 16.7);
      const pk = ease(0.86, dt);
      aimX += (mx / Math.max(1, window.innerWidth) - 0.5 - aimX) * pk;
      aimY += (my / Math.max(1, window.innerHeight) - 0.5 - aimY) * pk;
      const ay = ry + aimX * 0.4;
      const ax = rx + aimY * 0.16;
      const cyw = Math.cos(ay);
      const syw = Math.sin(ay);
      const cxp = Math.cos(ax);
      const sxp = Math.sin(ax);
      camZ += (Math.max(-240, Math.min(240, velocity * 1.6)) - camZ) * ease(0.94, dt);

      ctx.globalCompositeOperation = 'lighter';

      rings.forEach((ring, idx) => {
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < ring.length; i++) {
          if (!project(ring[i], cyw, syw, cxp, sxp, projected)) { started = false; continue; }
          if (!started) { ctx.moveTo(projected[0], projected[1]); started = true; }
          else ctx.lineTo(projected[0], projected[1]);
        }
        ctx.strokeStyle = idx === 1
          ? 'rgba(169,156,255,0.37)'
          : 'rgba(144,239,223,0.21)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      let fill = '';
      for (let i = 0; i < shell.length; i++) {
        const p = shell[i];
        if (!project(p, cyw, syw, cxp, sxp, projected)) continue;
        const depth = Math.max(0, Math.min(1, (1500 - projected[2]) / 1500));
        const size = Math.max(0.4, p[3] * (0.5 + depth * 1.5));
        const bucket = Math.min(11, Math.max(0, Math.round(depth * 11)));
        const color = i % 7 === 0 ? cyanShades[bucket] : boneShades[bucket];
        if (color !== fill) {
          fill = color;
          ctx.fillStyle = color;
        }
        ctx.fillRect(projected[0], projected[1], size, size);
      }

      ctx.globalCompositeOperation = 'source-over';

      const effort = Math.min(26, Math.abs(velocity) * 2.2);
      if (effort > 6 && Math.random() < 0.5) glitchBands(effort);
    };

    const sizeField = () => { resize(); draw(); };
    let fieldResize = 0;
    const queueFieldSize = () => {
      if (fieldResize) return;
      fieldResize = window.requestAnimationFrame(() => {
        fieldResize = 0;
        sizeField();
      });
    };
    window.addEventListener('resize', queueFieldSize, { passive: true });
    sizeField();
    animateCanvas(field, draw);
  }

  /* ---------------- cursor ring ---------------- */
  /* The ring eases inside the shared frame loop, which only runs while
     something is actually moving. */
  if (fine && ring && !reduce) cursorLive = true;

  /* ---------------- live datamosh ---------------- */
  const mosh = $('#mosh');
  const moshContext = mosh?.getContext('2d');
  if (moshContext) {
    const ctx = moshContext;
    const wrap = $('#mosh-wrap');
    const img = new Image();

    let W = 0;
    let H = 0;
    let DPR = 1;
    let base = null;
    let warm = null;
    let cold = null;
    let ready = false;
    let vignette = null;

    let target = 0;
    let energy = 0;
    let localX = 0.5;
    let localY = 0.5;
    let aimX = 0.5;
    let aimY = 0.5;
    let lastMove = 0;
    let lastAt = 0;
    let wrapRect = null;

    const bw = 720;

    const buildBuffers = () => {
      if (!img.naturalWidth) return;
      const bh = Math.round(bw * 0.625);
      base = document.createElement('canvas');
      base.width = bw;
      base.height = bh;
      const bctx = base.getContext('2d');

      const scale = Math.max(bw / img.naturalWidth, bh / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      bctx.drawImage(img, (bw - dw) / 2, (bh - dh) / 2, dw, dh);

      const tint = (color) => {
        const c = document.createElement('canvas');
        c.width = bw;
        c.height = bh;
        const x = c.getContext('2d');
        x.drawImage(base, 0, 0);
        x.globalCompositeOperation = 'source-in';
        x.fillStyle = color;
        x.fillRect(0, 0, bw, bh);
        return c;
      };

      warm = tint('#ff2e63');
      cold = tint('#6fe9ff');
      ready = true;
      render(performance.now(), true);
    };

    const size = () => {
      W = mosh.clientWidth || 640;
      H = mosh.clientHeight || 400;
      DPR = Math.min(window.devicePixelRatio || 1, 1.5);
      mosh.width = Math.max(1, Math.round(W * DPR));
      mosh.height = Math.max(1, Math.round(H * DPR));
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.9);
      vignette.addColorStop(0, 'rgba(5,5,10,0)');
      vignette.addColorStop(1, 'rgba(5,5,10,0.7)');
      wrapRect = null;
      render(performance.now(), true);
    };
    let moshResize = 0;
    const queueMoshSize = () => {
      if (moshResize) return;
      moshResize = window.requestAnimationFrame(() => {
        moshResize = 0;
        size();
      });
    };
    window.addEventListener('resize', queueMoshSize, { passive: true });
    size();

    let held = false;
    let heldId = null;
    if (wrap) {
      const cursorMark = $('.mosh__cursor', wrap);
      const aim = (e) => {
        if (reduce) return;
        if (held && heldId != null && e.pointerId !== heldId) return;
        if (!wrapRect) wrapRect = wrap.getBoundingClientRect();
        const r = wrapRect;
        localX = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
        localY = Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height)));
        target = 1;
        lastMove = performance.now();
        if (cursorMark) {
          setStyle(cursorMark, 'left', `${(localX * 100).toFixed(2)}%`);
          setStyle(cursorMark, 'top', `${(localY * 100).toFixed(2)}%`);
        }
      };
      wrap.addEventListener('pointerenter', () => { wrapRect = null; }, { passive: true });
      wrap.addEventListener('pointermove', aim, { passive: true });
      wrap.addEventListener('pointerdown', (e) => {
        if (held && heldId != null && e.pointerId !== heldId) return;
        held = true;
        heldId = e.pointerId;
        try { wrap.setPointerCapture(e.pointerId); } catch {}
        aim(e);
      }, { passive: true });
      const release = (e) => {
        if (!held || (e && heldId != null && e.pointerId !== heldId)) return;
        held = false;
        heldId = null;
        if (e && (e.pointerType === 'touch' || e.pointerType === 'pen')) lastMove = performance.now();
      };
      wrap.addEventListener('pointerup', release, { passive: true });
      window.addEventListener('pointerup', release, { passive: true });
      wrap.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch' || e.pointerType === 'pen') return;
        if (!held) target = 0;
        wrapRect = null;
      }, { passive: true });
      const cancel = (e) => {
        if (!held || heldId == null) return;
        if (e && e.pointerId !== heldId) return;
        held = false;
        heldId = null;
        target = 0;
        wrapRect = null;
      };
      wrap.addEventListener('pointercancel', cancel, { passive: true });
      window.addEventListener('pointercancel', cancel, { passive: true });
      window.addEventListener('scroll', () => { wrapRect = null; }, { passive: true });
    }

    function render(t, still) {
      if (!ready || !W || !H) return;

      const dt = lastAt ? Math.min(64, t - lastAt) : 16.7;
      lastAt = t;

      /* phones and other hoverless pointers never rest a cursor on the canvas,
         so the piece runs its own pass until a tap or drag takes over */
      if (!hover.matches && !reduce) {
        const idle = !held && t - lastMove > 1400;
        if (idle) {
          const time = t * 0.001;
          localX = 0.5 + Math.sin(time * 0.7) * 0.34;
          localY = 0.5 + Math.cos(time * 0.52) * 0.28;
          target = 1;
        }
      } else if (!held && t - lastMove > 1400) {
        target = 0;
      }
      energy += (target - energy) * ease(0.93, dt);

      const e = still ? 0.12 : energy;
      const time = t * 0.001;
      const ak = ease(0.86, dt);
      aimX += (localX - aimX) * ak;
      aimY += (localY - aimY) * ak;

      ctx.clearRect(0, 0, W, H);

      // base
      ctx.drawImage(base, 0, 0, bw, base.height, 0, 0, W, H);

      // horizontal datamosh bands
      const bands = 9;
      for (let i = 0; i < bands; i++) {
        const n = i / bands;
        const by = (n + (Math.sin(time * 0.4 + i) * 0.02)) * H;
        const bh = H / bands;
        const wave = Math.sin(time * 1.4 + i * 1.9) * (2 + e * 26);
        const pull = (aimY - 0.5) * 40 * e * Math.sin(i * 2.1 + time);
        const sy = (by / H) * base.height;
        ctx.drawImage(
          base,
          0, sy, bw, base.height / bands,
          wave + pull, by, W, bh + 1
        );
      }

      // chromatic ghosts
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.28 + e * 0.34;
      const split = 3 + e * 16;
      ctx.drawImage(warm, -split + (aimX - 0.5) * 12 * e, 0, W, H);
      ctx.drawImage(cold, split + (aimX - 0.5) * 12 * e, e * 3, W, H);
      ctx.globalAlpha = 1;

      // vertical tears
      if (!still && (e > 0.35 || Math.random() < 0.02)) {
        for (let i = 0; i < 2; i++) {
          const sx = Math.random() * W;
          const sw = 2 + Math.random() * (18 + e * 40);
          const dy = (Math.random() - 0.5) * e * 90;
          ctx.drawImage(base, (sx / W) * bw, 0, (sw / W) * bw, base.height, sx + dy, 0, sw, H);
        }
      }

      // block noise
      if (!still && Math.random() < 0.1 + e * 0.4) {
        const bx = Math.random() * W;
        const by2 = Math.random() * H;
        const bs = 4 + Math.random() * 26 * (0.4 + e);
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = Math.random() < 0.5 ? '#6fe9ff' : '#ff2e63';
        ctx.fillRect(bx, by2, bs, bs * 0.6);
        ctx.globalAlpha = 1;
      }

      ctx.globalCompositeOperation = 'source-over';

      // vignette
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, W, H);
    }

    img.decoding = 'async';
    img.addEventListener('load', buildBuffers, { once: true });
    img.src = 'assets/04-heart.webp';
    animateCanvas(mosh, (now) => render(now, false));
    window.addEventListener('portfolio:motion', () => { if (reduce) render(performance.now(), true); });
  }

  const clips = $$('video.case__clip');
  const syncClips = () => {
    clips.forEach((clip) => {
      if (reduce) {
        clip.autoplay = false;
        clip.pause();
      } else {
        clip.autoplay = true;
        clip.play().catch(() => {});
      }
    });
  };
  if (clips.length) {
    clips.forEach((clip) => {
      clip.addEventListener('play', () => { if (reduce) clip.pause(); });
    });
    syncClips();
    window.addEventListener('portfolio:motion', syncClips);
  }

  /* ---------------- counters ---------------- */
  const counters = $$('[data-count]');
  const counterText = (el, value) =>
    `${el.dataset.prefix || ''}${value}${el.dataset.suffix || ''}`;

  if (reduce || !('IntersectionObserver' in window)) {
    counters.forEach((el) => {
      el.textContent = counterText(el, parseFloat(el.dataset.count) || 0);
    });
  } else if (counters.length) {
    /* One loop for every counter: separate rAF chains would keep scheduling
       after the section has left the viewport. */
    const running = new Set();
    let counterRaf = 0;
    const stepCounters = (now) => {
      counterRaf = 0;
      for (const item of running) {
        const p = reduce ? 1 : Math.min((now - item.start) / 1300, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const text = counterText(item.el, Math.round(item.target * eased));
        if (item.el.textContent !== text) item.el.textContent = text;
        if (p >= 1) running.delete(item);
      }
      if (running.size) counterRaf = window.requestAnimationFrame(stepCounters);
    };
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        cio.unobserve(el);
        running.add({
          el,
          start: performance.now(),
          target: parseFloat(el.dataset.count) || 0
        });
        if (!counterRaf) counterRaf = window.requestAnimationFrame(stepCounters);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => cio.observe(el));
  }

  /* ---------------- smooth anchors ---------------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const targetEl = document.querySelector(id);
      if (!targetEl) return;
      e.preventDefault();
      const headerOffset = Math.max(64, (nav?.offsetHeight ?? 0) + 8);
      // On phones the header and the section's own padding can otherwise
      // consume most of the first screen after a chapter jump.
      const inset = targetEl.matches('.sec, .case') && compactLayout.matches
        ? Math.max(0, parseFloat(getComputedStyle(targetEl).paddingTop) - 20) : 0;
      const top = targetEl.getBoundingClientRect().top + window.scrollY - headerOffset + inset;
      targetEl.focus({ preventScroll: true });
      const jump = id === '#artifacts' || Math.abs(top - window.scrollY) > window.innerHeight * 2;
      window.scrollTo({ top, behavior: reduce || jump ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  /* ---------------- copy the address ---------------- */
  $$('[data-copy]').forEach((button) => {
    if (!navigator.clipboard) { button.remove(); return; }
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = 'copied';
      } catch {
        button.textContent = 'can’t copy, select it instead';
      }
      window.setTimeout(() => { button.textContent = 'copy'; }, 2400);
    });
  });

  /* Re-evaluate both sources without reloading the page or resetting a project. */
  const motionButton = $('[data-motion-toggle]');
  const applyMotion = () => {
    reduce = motionSystem.matches || paused;
    root.dataset.motion = reduce ? 'reduced' : 'full';
    if (reduce) nav?.classList.remove('is-hidden');
    updatePointer();
    if (motionButton) {
      motionButton.hidden = false;
      motionButton.textContent = motionSystem.matches ? 'motion off' : paused ? 'resume motion' : 'pause motion';
      motionButton.disabled = motionSystem.matches;
    }
    window.dispatchEvent(new CustomEvent('portfolio:motion', { detail: { reduced: reduce } }));
    queueMeasure();
  };
  motionButton?.addEventListener('click', () => window.dispatchEvent(new CustomEvent('portfolio:motion-toggle')));
  window.addEventListener('portfolio:motion-toggle', () => {
    if (motionSystem.matches) return;
    paused = !paused;
    try { localStorage.setItem('portfolio.motion', paused ? 'reduced' : 'full'); } catch {}
    applyMotion();
  });
  motionSystem.addEventListener('change', applyMotion);
  applyMotion();
  onScroll();
  if (!reduce) kick();
})();
