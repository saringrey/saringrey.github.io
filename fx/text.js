/* fx/text — owned by the text agent
   Vanilla ports of React Bits text components:
     DecryptedText   mono labels decode on enter-view, re-scramble on hover
     GlitchText      hero title bursts (hover / scroll spikes / idle), case titles on hover
     ShinyText       sweeping sheen on hero sub, outlined words, uplink channel
     RotatingText    hero "now compiling" line cycling through obsessions
     ScrollVelocity  tickers speed up, reverse and skew with scroll velocity
     TextPressure    "open a channel." letters react to cursor distance
     CircularText    rotating badges in the hero and uplink
     Typewriter      terminal tape in #phantasm, one-liner in #transmission
   Rules kept: never touches [data-split] text or .wd spans, never sets
   transform on elements main.js drives — only on spans created here. */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const $ = (s, r = doc) => r.querySelector(s);
  const $$ = (s, r = doc) => Array.from(r.querySelectorAll(s));
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => mqReduce.matches || root.dataset.motion === 'reduced';
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const now = () => performance.now();
  const el = (tag, cls, text) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  root.classList.add('tx-on');
  const FX = (window.FX = window.FX || {});

  /* ------------------------------------------------------------------
     Scroll velocity — px per 60fps frame, signed (+ = scrolling down),
     smoothed. Computed here so it never depends on another module's units.
     ------------------------------------------------------------------ */
  const scroll = { v: 0, raw: 0, y: window.scrollY, t: now() };
  const sampleScroll = () => {
    const t = now();
    const y = window.scrollY;
    const dt = Math.max(1, t - scroll.t);
    const inst = ((y - scroll.y) / dt) * 16.67;
    scroll.raw = inst;
    scroll.v += (inst - scroll.v) * 0.25;
    if (Math.abs(scroll.v) < 0.01) scroll.v = 0;
    scroll.y = y;
    scroll.t = t;
  };

  /* ------------------------------------------------------------------
     One shared rAF loop; modules register tick(dt, t) and are skipped
     while their owner is off-screen.
     ------------------------------------------------------------------ */
  const ticks = new Set();
  let rafId = 0;
  let last = now();
  const loop = (t) => {
    const dt = Math.min(64, t - last) / 1000;
    last = t;
    sampleScroll();
    if (!isReduced()) ticks.forEach((fn) => fn(dt, t));
    rafId = requestAnimationFrame(loop);
  };
  const startLoop = () => {
    if (!rafId) { last = now(); rafId = requestAnimationFrame(loop); }
  };
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) { cancelAnimationFrame(rafId); rafId = 0; } else startLoop();
  });

  const watch = (target, onChange, margin = '0px') => {
    if (!('IntersectionObserver' in window)) { onChange(true); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => onChange(e.isIntersecting)), { rootMargin: margin });
    io.observe(target);
  };

  /* ==================================================================
     1. DecryptedText / ScrambledText
     ================================================================== */
  const GLYPHS = '░▒▓█<>/\\#*01◈';
  const glyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
  const noise = (s) => s.replace(/\S/g, glyph);

  const DECRYPT = [
    '.nav__links a',
    '.sec-head .idx', '.sec-head .label',
    '.case__no',
    '.cap',
    '.meta dd', '.facts dd', '.facts dt',
    '.hero__meta > span',
    '.index__desc', '.index__year',
    '.stat__l',
    '.zoom__kicker', '.zoom__foot',
    '.mosh__hud',
    '.uplink__eyebrow',
    '.foot__row > span'
  ];
  const HOVER_HOST = 'a, figure, .meta > div, .facts > div, .sec-head, .case__head, .index__row, .stat, .hero__meta, .foot__row';

  const units = [];
  const hostUnits = new WeakMap();

  const wrapText = (node) => {
    const orig = node.nodeValue;
    const wrap = el('span', 'tx-d');
    const sr = el('span', 'tx-sr', orig);
    const vis = el('span', 'tx-g');
    vis.setAttribute('aria-hidden', 'true');
    const ok = el('span', 'tx-ok');
    const nz = el('span', 'tx-nz');
    vis.append(ok, nz);
    wrap.append(sr, vis);
    node.parentNode.replaceChild(wrap, node);
    const unit = { orig, ok, nz, raf: 0, done: true };
    ok.textContent = orig;
    return unit;
  };

  const paint = (u, revealed) => {
    const s = u.orig;
    if (revealed >= s.length) {
      u.ok.textContent = s;
      u.nz.textContent = '';
      return;
    }
    u.ok.textContent = s.slice(0, revealed);
    u.nz.textContent = noise(s.slice(revealed));
  };

  const decrypt = (u, dur, delay = 0) => {
    cancelAnimationFrame(u.raf);
    clearTimeout(u.timer);
    if (isReduced()) { paint(u, Infinity); u.done = true; return; }
    u.done = false;
    paint(u, 0);
    const len = u.orig.length;
    let lastSwap = 0;
    const begin = () => {
      const t0 = now();
      const step = (t) => {
        const p = clamp((t - t0) / dur, 0, 1);
        /* ease-out so the tail lingers in noise a beat longer */
        const shown = Math.floor((1 - Math.pow(1 - p, 2)) * len);
        if (t - lastSwap > 45 || p >= 1) {
          paint(u, p >= 1 ? Infinity : shown);
          lastSwap = t;
        }
        if (p < 1) u.raf = requestAnimationFrame(step);
        else u.done = true;
      };
      u.raf = requestAnimationFrame(step);
    };
    if (delay) u.timer = setTimeout(begin, delay); else begin();
  };

  const durFor = (u) => clamp(u.orig.length * 34, 380, 1300);

  const initDecrypt = () => {
    const seen = new Set();
    DECRYPT.forEach((sel) => $$(sel).forEach((host) => {
      if (seen.has(host) || host.closest('[data-split]') || host.closest('.tx-d')) return;
      seen.add(host);
      const walker = doc.createTreeWalker(host, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => {
          if (!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = n.parentElement;
          if (!p || p.closest('[data-split], .wd, .tx-d, script, style')) return NodeFilter.FILTER_REJECT;
          /* the nav numbers stay exactly as authored */
          if (p.tagName === 'I' && p.closest('.nav__links')) return NodeFilter.FILTER_REJECT;
          if (p.id === 'clock' || p.id === 'foot-clock' || p.closest('[id$="clock"]')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      if (!nodes.length) return;
      const list = nodes.map(wrapText);
      units.push(...list);
      host.classList.add('tx-dhost');

      if (!isReduced()) list.forEach((u) => paint(u, 0));

      let visible = false;
      watch(host, (on) => {
        if (on && !visible) list.forEach((u, i) => decrypt(u, durFor(u), rand(60, 320) + i * 90));
        visible = on;
      }, '0px 0px -8% 0px');

      const hover = host.closest(HOVER_HOST) || host;
      if (!hostUnits.has(hover)) {
        hostUnits.set(hover, []);
        const rescramble = () => {
          if (isReduced()) return;
          hostUnits.get(hover).forEach((u) => decrypt(u, Math.min(700, durFor(u) * 0.7)));
        };
        hover.addEventListener('mouseenter', rescramble);
        hover.addEventListener('focusin', rescramble);
      }
      hostUnits.get(hover).push(...list);
    }));
  };

  FX.text = FX.text || {};
  FX.text.decrypt = (node) => (hostUnits.get(node) || []).forEach((u) => decrypt(u, durFor(u)));

  /* ==================================================================
     2. GlitchText — hero .wt (enhances the existing data-glitch pseudos)
        and case titles on hover
     ================================================================== */
  const burst = (node, ms = 420) => {
    if (isReduced() || node.classList.contains('tx-burst')) return;
    node.classList.add('tx-burst');
    setTimeout(() => node.classList.remove('tx-burst'), ms);
  };

  const initGlitch = () => {
    const wts = $$('.wt');
    const title = $('.hero__title');
    if (wts.length) {
      wts.forEach((w) => {
        w.addEventListener('mouseenter', () => burst(w, 560));
      });
      /* idle bursts so the name never fully settles */
      const idle = () => {
        if (!doc.hidden && title && title.getBoundingClientRect().bottom > 0) {
          const w = wts[(Math.random() * wts.length) | 0];
          burst(w, rand(220, 520));
        }
        setTimeout(idle, rand(2200, 5200));
      };
      setTimeout(idle, 1800);

      let heroOn = true;
      if (title) watch(title, (on) => { heroOn = on; });
      let cool = 0;
      ticks.add((dt) => {
        if (!heroOn || !title) return;
        const v = clamp(scroll.v / 30, -1, 1);
        title.style.setProperty('--tx-rgb', v.toFixed(3));
        title.style.setProperty('--tx-rgba', Math.min(1, Math.abs(v) * 1.4).toFixed(3));
        cool -= dt;
        if (Math.abs(scroll.raw) > 26 && cool <= 0) {
          wts.forEach((w) => burst(w, 300));
          cool = 0.5;
        }
      });
    }

    $$('.case__title').forEach((t) => {
      t.setAttribute('data-tx-glitch', (t.textContent || '').trim());
      t.classList.add('tx-gt');
      const head = t.closest('.case__head') || t;
      head.addEventListener('mouseenter', () => burst(t, 650));
    });
    $$('.index__row').forEach((row) => {
      const t = $('.index__title', row);
      if (!t) return;
      t.setAttribute('data-tx-glitch', (t.textContent || '').trim());
      t.classList.add('tx-gt');
      row.addEventListener('mouseenter', () => burst(t, 480));
    });
  };

  /* ==================================================================
     3. ShinyText — CSS does the sweep; JS only tags the targets
     ================================================================== */
  const initShine = () => {
    $$('.hero__sub em, .uplink__eyebrow').forEach((n) => {
      if (!n.closest('[data-split]')) n.classList.add('tx-shine');
    });
  };

  /* ==================================================================
     4. RotatingText — hero "now compiling" line
     ================================================================== */
  const ROT_WORDS = ['datamosh', 'agent swarms', 'kernel surgery', 'pixel sorting', 'lidar', 'terminal loss', 'bad ideas'];

  const initRotating = () => {
    const sub = $('.hero__sub');
    if (!sub || !sub.parentNode) return;
    const line = el('p', 'tx-rot');
    const sr = el('span', 'tx-sr', `now compiling: ${ROT_WORDS.join(', ')}`);
    const vis = el('span', 'tx-rot__vis');
    vis.setAttribute('aria-hidden', 'true');
    const pre = el('span', 'tx-rot__pre', '// now compiling');
    const box = el('span', 'tx-rot__box');
    const caret = el('span', 'tx-rot__caret', '▍');
    vis.append(pre, box, caret);
    line.append(sr, vis);
    sub.parentNode.insertBefore(line, sub.nextSibling);

    const build = (word) => {
      const w = el('span', 'tx-rot__w');
      [...word].forEach((c, i) => {
        const ch = el('span', 'tx-rot__c', c === ' ' ? ' ' : c);
        ch.style.setProperty('--i', i);
        w.append(ch);
      });
      return w;
    };

    let idx = 0;
    let cur = build(ROT_WORDS[0]);
    cur.classList.add('is-in');
    box.append(cur);
    const fit = (w) => { box.style.width = `${w.scrollWidth}px`; };
    requestAnimationFrame(() => fit(cur));

    if (isReduced()) return;
    const next = () => {
      if (isReduced()) return;
      idx = (idx + 1) % ROT_WORDS.length;
      const old = cur;
      old.classList.remove('is-in');
      old.classList.add('is-out');
      const nw = build(ROT_WORDS[idx]);
      box.append(nw);
      fit(nw);
      requestAnimationFrame(() => requestAnimationFrame(() => nw.classList.add('is-in')));
      setTimeout(() => old.remove(), 900);
      cur = nw;
    };
    setInterval(() => { if (!doc.hidden) next(); }, 2600);
  };

  /* ==================================================================
     5. ScrollVelocity — tickers
     ================================================================== */
  const initVelocity = () => {
    if (isReduced()) return;
    [
      { track: $('.ticker__track'), base: 42, dir: -1 },
      { track: $('.foot__track'), base: 60, dir: 1 }
    ].forEach(({ track, base, dir }) => {
      if (!track || !track.children.length) return;
      const host = track.parentElement;
      /* double the run so the wrap at half-width is seamless at any viewport */
      Array.from(track.children).forEach((c) => track.appendChild(c.cloneNode(true)));
      track.classList.add('tx-vel');
      let x = 0;
      let flip = 1;
      let speed = 1;
      let skew = 0;
      let on = false;
      let hover = false;
      let period = track.scrollWidth / 2;
      window.addEventListener('resize', () => { period = track.scrollWidth / 2; }, { passive: true });
      host.addEventListener('mouseenter', () => { hover = true; });
      host.addEventListener('mouseleave', () => { hover = false; });
      watch(host, (v) => { on = v; period = track.scrollWidth / 2 || period; }, '100px');
      ticks.add((dt) => {
        if (!on || !period) return;
        const v = scroll.v;
        if (v > 0.6) flip = 1; else if (v < -0.6) flip = -1;
        const target = (hover ? 0.25 : 1) + Math.min(14, Math.abs(v) * 0.55);
        speed += (target - speed) * Math.min(1, dt * 6);
        x += dir * flip * base * speed * dt;
        if (x <= -period) x += period;
        if (x > 0) x -= period;
        skew += (clamp(-v * 0.45, -16, 16) - skew) * Math.min(1, dt * 8);
        track.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
        host.style.setProperty('--tx-sv', Math.min(1, Math.abs(v) / 24).toFixed(3));
      });
    });
  };

  /* ==================================================================
     6. TextPressure — "open a channel." + per-letter sheen on "channel"
     ================================================================== */
  const initPressure = () => {
    const mail = $('.uplink__mail');
    if (!mail) return;
    mail.setAttribute('aria-label', (mail.textContent || '').replace(/\s+/g, ' ').trim());
    const letters = [];
    const walker = doc.createTreeWalker(mail, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (!node.nodeValue.trim()) return;
      const frag = doc.createDocumentFragment();
      [...node.nodeValue].forEach((c) => {
        if (/\s/.test(c)) { frag.append(doc.createTextNode(c)); return; }
        const o = el('span', 'tx-p');
        const i = el('span', 'tx-pi', c);
        o.setAttribute('aria-hidden', 'true');
        o.append(i);
        frag.append(o);
        letters.push({ o, i, t: 0, chan: !!node.parentElement.closest('.uplink__chan') });
      });
      node.parentNode.replaceChild(frag, node);
    });
    if (!letters.length) return;
    mail.classList.add('tx-pressure');
    const chan = letters.filter((l) => l.chan);

    let px = -1e4;
    let py = -1e4;
    let on = false;
    if (fine) {
      window.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
      doc.addEventListener('pointerleave', () => { px = py = -1e4; });
    }
    watch(mail, (v) => { on = v; }, '120px');

    const R = 260;
    ticks.add((dt, t) => {
      if (!on) return;
      const k = Math.min(1, dt * 9);
      const near = fine && px > -1e3;
      letters.forEach((l) => {
        let target = 0;
        if (near) {
          const r = l.o.getBoundingClientRect();
          const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
          const q = clamp(1 - d / R, 0, 1);
          target = q * q * (3 - 2 * q);
        }
        l.t += (target - l.t) * k;
        if (l.t < 0.002) l.t = 0;
        if (l.t !== l.last) {
          const s = l.t;
          l.i.style.transform = s
            ? `translate3d(0,${(-s * 0.06).toFixed(3)}em,0) scale(${(1 + s * 0.16).toFixed(3)},${(1 + s * 0.34).toFixed(3)}) skewX(${(-s * 6).toFixed(2)}deg)`
            : '';
          l.o.style.setProperty('--pp', s.toFixed(3));
          l.o.style.marginInline = s ? `${(s * 0.045).toFixed(3)}em` : '';
          l.last = l.t;
        }
      });
      /* ShinyText band crossing the outlined word every ~3.4s */
      const n = chan.length;
      const band = ((t / 3400) % 1) * 2.2 - 0.6;
      chan.forEach((l, j) => {
        const x = n > 1 ? j / (n - 1) : 0;
        const sh = clamp(1 - Math.abs(x - band) / 0.22, 0, 1);
        l.o.style.setProperty('--sh', sh.toFixed(3));
      });
    });
  };

  /* ==================================================================
     7. CircularText badges
     ================================================================== */
  let orbN = 0;
  const makeOrb = (text, extra) => {
    const id = `tx-orb-path-${++orbN}`;
    const wrap = el('div', `tx-orb ${extra || ''}`);
    wrap.setAttribute('aria-hidden', 'true');
    const ring = el('div', 'tx-orb__ring');
    ring.innerHTML =
      `<svg viewBox="0 0 200 200" focusable="false"><defs><path id="${id}" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0"/></defs>` +
      `<circle class="tx-orb__track" cx="100" cy="100" r="96"/>` +
      `<text><textPath href="#${id}" textLength="500" lengthAdjust="spacing"></textPath></text></svg>`;
    ring.querySelector('textPath').textContent = text;
    const core = el('span', 'tx-orb__core', '◈');
    wrap.append(ring, core);

    if (!isReduced()) {
      let a = rand(0, 360);
      let boost = 0;
      let on = false;
      let hover = false;
      wrap.addEventListener('mouseenter', () => { hover = true; });
      wrap.addEventListener('mouseleave', () => { hover = false; });
      watch(wrap, (v) => { on = v; });
      ticks.add((dt) => {
        if (!on) return;
        const target = (hover ? 5 : 1) + Math.min(10, Math.abs(scroll.v) * 0.4);
        boost += (target - boost) * Math.min(1, dt * 4);
        a = (a + (scroll.v < -0.5 ? -1 : 1) * 14 * boost * dt) % 360;
        ring.style.transform = `rotate(${a.toFixed(2)}deg)`;
        wrap.style.setProperty('--tx-ob', Math.min(1, (boost - 1) / 5).toFixed(3));
      });
    }
    return wrap;
  };

  const initOrbs = () => {
    const side = $('.hero__side');
    if (side) {
      side.classList.add('tx-orb-host');
      side.append(makeOrb('sarin grey ✳ code dreamweaver ✳ sarin grey ✳ code dreamweaver ✳ ', 'tx-orb--hero'));
    }
    const up = $('.uplink__inner');
    if (up) {
      up.classList.add('tx-orb-host');
      up.append(makeOrb('open channel ✳ replies at 3am ✳ chicago ✳ signal live ✳ ', 'tx-orb--up'));
    }
  };

  /* ==================================================================
     8. Typewriter terminal
     ================================================================== */
  const PH_SCRIPT = [
    ['$', 'mosh --src fig.03 --buffers 4 --drift 0.6'],
    ['›', 'decoding motion vectors ........ ok'],
    ['›', 'tracking blobs · 5/14 lock'],
    ['!', 'keyframe dropped. continuing anyway.'],
    ['$', 'sort --pixels --by luminance --rate capture'],
    ['›', 'frame lost its argument with itself'],
    ['!', 'buffer drift 0.31 → 0.58'],
    ['$', 'echo "the artwork is the error"'],
    ['›', 'the artwork is the error']
  ];
  const TX_SCRIPT = [
    ['$', 'whoami'],
    ['›', 'sarin grey — code dreamweaver'],
    ['$', 'cat /dev/signal | decode --lossy'],
    ['›', 'art ⇄ code, usually simultaneously'],
    ['$', 'uptime'],
    ['›', 'transmitting since 2019, chicago']
  ];

  const makeTerminal = (title, script, rows) => {
    const box = el('div', 'tx-term');
    box.setAttribute('aria-hidden', 'true');
    const bar = el('div', 'tx-term__bar');
    bar.append(el('i'), el('i'), el('i'), el('span', null, title));
    const body = el('div', 'tx-term__body');
    box.append(bar, body);

    const addLine = (kind, text) => {
      const ln = el('div', `tx-term__ln${kind === '!' ? ' is-err' : kind === '$' ? ' is-cmd' : ''}`);
      ln.append(el('span', 'tx-term__pr', kind === '$' ? '$' : kind === '!' ? '!' : '›'), el('span', 'tx-term__tx', text));
      body.append(ln);
      while (body.children.length > rows) body.firstChild.remove();
      return ln.lastChild;
    };

    if (isReduced()) {
      script.slice(-rows).forEach(([k, s]) => addLine(k, s));
      return box;
    }

    let i = 0;
    let running = false;
    let on = false;
    const caret = el('span', 'tx-term__caret', '▍');
    const typeNext = () => {
      if (!on || isReduced()) { running = false; return; }
      running = true;
      const [kind, text] = script[i % script.length];
      i++;
      const out = addLine(kind, '');
      out.after(caret);
      let c = 0;
      const speed = kind === '$' ? 32 : 12;
      const step = () => {
        if (!on) { out.textContent = text; running = false; return; }
        c++;
        out.textContent = text.slice(0, c);
        if (c < text.length) setTimeout(step, speed + rand(-8, kind === '$' ? 34 : 8));
        else setTimeout(typeNext, kind === '$' ? 380 : (kind === '!' ? 1100 : 700));
      };
      setTimeout(step, kind === '$' ? 240 : 60);
    };
    watch(box, (v) => {
      on = v;
      if (v && !running) typeNext();
    });
    return box;
  };

  const initTerminals = () => {
    const ph = $('#phantasm .ph__copy');
    if (ph) ph.append(makeTerminal('tty0 — mosh.sh', PH_SCRIPT, 5));
    const tx = $('#transmission .tx__copy');
    const lede = tx && $('.tx__lede', tx);
    if (tx && lede && lede.parentNode === tx) {
      const t = makeTerminal('~/sarin', TX_SCRIPT, 3);
      t.classList.add('tx-term--slim');
      lede.after(t);
    }
  };

  /* ------------------------------------------------------------------ */
  const safe = (fn) => { try { fn(); } catch (e) { if (window.console) console.warn('[fx/text]', e); } };
  [initDecrypt, initGlitch, initShine, initRotating, initVelocity, initPressure, initOrbs, initTerminals].forEach(safe);

  /* reduced motion flipped on mid-session: land every scramble on its final text */
  const settleAll = () => {
    if (!isReduced()) return;
    units.forEach((u) => { cancelAnimationFrame(u.raf); clearTimeout(u.timer); paint(u, Infinity); });
    $$('.tx-vel').forEach((t) => { t.style.transform = ''; });
  };
  mqReduce.addEventListener('change', settleAll);
  window.addEventListener('portfolio:motion', settleAll);

  FX.text.velocity = () => scroll.v;
  startLoop();
})();
