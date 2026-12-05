/* cipher.js -- the esoteric text/code layer.
   1. Hover decode: leaf text gets a scrambled ::after overlay driven through
      a data-cipher attribute. The element's own text nodes are never written.
   2. Heading scan: CSS-only chromatic scan state on headings that do not
      already own their ::before (fx/text owns .case__title's glitch pseudos).
   3. Ambient source margin: fixed right-edge pseudo-code that follows the
      section crossing the viewport centre, with a short typing transition.
   4. Hex readout: bottom-left scroll position in hex + a glyph sequence,
      updated in one rAF per scroll burst and stopped when idle.
   All motion is off under the site motion contract (portfolio:motion +
   prefers-reduced-motion). Everything this module adds is aria-hidden. */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const isReduced = () => system.matches || root.dataset.motion === 'reduced';

  const GLYPHS = '\u2591\u2592\u2593\u2588<>/\\#*01\u25C8';
  const glyph = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

  /* ---------------- one rAF for every cipher task ---------------- */
  const jobs = new Set();
  let frame = 0;
  const loop = (t) => {
    frame = 0;
    for (const job of [...jobs]) {
      if (job(t) === false) jobs.delete(job);
    }
    if (jobs.size) frame = requestAnimationFrame(loop);
  };
  const schedule = (job) => {
    jobs.add(job);
    if (!frame) frame = requestAnimationFrame(loop);
  };
  const clearJobs = () => {
    jobs.clear();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  /* innerText skips the sr-only originals fx/text leaves behind; fall back to
     textContent when the element is not rendered. Read only, never written. */
  const readText = (el) => {
    let text = '';
    try { text = el.innerText || ''; } catch (_) { text = ''; }
    if (!text) text = el.textContent || '';
    return text.replace(/\s+/g, ' ').trim();
  };

  const scramble = (text, reveal) => {
    const chars = [...text];
    const keep = Math.floor(chars.length * reveal);
    let out = '';
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      out += i < keep || c === ' ' ? c : glyph();
    }
    return out;
  };

  /* ================= 1. hover decode ================= */
  const TARGETS = [
    '.idx',
    '.sec-head .label',
    '.sec-head .label--right',
    '.meta dt', '.meta dd',
    '.facts dt', '.facts dd',
    '.hero__meta span',
    '.tags li', '.tx__tags li',
    '.cap', '.stat__l', '.zoom__kicker', '.mosh__hud',
    '.index__desc', '.index__year', '.index__num',
    '.case__no',
    '.doc__n',
    '.uplink__eyebrow',
    '.foot__row span',
    '.nav__links a'
  ].join(',');

  const eligible = new WeakMap();
  const canDecode = (el) => {
    let ok = eligible.get(el);
    if (ok !== undefined) return ok;
    ok = true;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || cs.display === 'none' || cs.visibility === 'hidden') ok = false;
    if (ok) {
      /* never stack on another module's ::after (nav underline, etc.) */
      const after = getComputedStyle(el, '::after');
      if (after.content !== 'none' && after.content !== 'normal') ok = false;
    }
    if (ok && el.closest('[aria-hidden="true"]')) ok = false;
    if (ok && !readText(el)) ok = false;
    eligible.set(el, ok);
    return ok;
  };

  let active = null;

  const finish = () => {
    if (!active) return;
    const el = active.el;
    active = null;
    el.classList.remove('cipher-decoding', 'cipher-host');
    el.removeAttribute('data-cipher');
    el.style.removeProperty('--cipher-pt');
    el.style.removeProperty('--cipher-pr');
    el.style.removeProperty('--cipher-pb');
    el.style.removeProperty('--cipher-pl');
  };

  const start = (el) => {
    finish();
    if (isReduced() || !canDecode(el)) return;
    const text = readText(el);
    if (!text) return;
    /* cache padding once, at hover start, so the overlay aligns without reads
       inside the animation frames */
    const cs = getComputedStyle(el);
    el.style.setProperty('--cipher-pt', cs.paddingTop);
    el.style.setProperty('--cipher-pr', cs.paddingRight);
    el.style.setProperty('--cipher-pb', cs.paddingBottom);
    el.style.setProperty('--cipher-pl', cs.paddingLeft);
    el.classList.add('cipher-host');
    active = { el };
    const t0 = performance.now();
    const reveals = [0, 0.18, 0.4, 0.62, 0.82];
    let last = -1;
    schedule((t) => {
      if (!active || active.el !== el) return false;
      if (isReduced()) { finish(); return false; }
      const p = Math.min(1, (t - t0) / 260);
      const idx = Math.min(reveals.length - 1, Math.floor(p * reveals.length));
      if (idx !== last) {
        last = idx;
        el.setAttribute('data-cipher', scramble(text, reveals[idx]));
        el.classList.add('cipher-decoding');
      }
      if (p >= 1) { finish(); return false; }
      return true;
    });
  };

  doc.addEventListener('pointerover', (e) => {
    if (isReduced() || !fine.matches || e.pointerType === 'touch') return;
    const target = e.target instanceof Element ? e.target.closest(TARGETS) : null;
    if (!target || (active && active.el === target)) return;
    if (active && active.el.contains(e.target)) return;
    start(target);
  }, { passive: true });

  doc.addEventListener('pointerout', (e) => {
    if (!active) return;
    if (active.el.contains(e.relatedTarget)) return;
    if (e.target === active.el || active.el.contains(e.target)) finish();
  }, { passive: true });

  window.addEventListener('blur', finish);

  /* ================= 2. heading scan (CSS state) ================= */
  ['.display', '.ph__line'].forEach((sel) => {
    doc.querySelectorAll(sel).forEach((el) => {
      if (el.closest('[aria-hidden="true"], .cd-shatter, .tx-gt')) return;
      el.classList.add('cipher-scan');
    });
  });

  /* ================= 3. ambient source margin ================= */
  const SECTIONS = [
    ['.hero', ['// 00 boot :: open()', 'while (signal) decay();', '0xdecay & 0xff']],
    ['#transmission', ['// 01 transmission :: open()', 'if (!image) return bytes;', 'git log --oneline | head -1']],
    ['#interlude', ['// 02 interlude :: seek()', 'image = bytes >> agreement;', '[ok] frame 4410 held']],
    ['#signal-descent', ['// 02.5 descent :: z-fly', 'while (model) approach(lens);', 'post: mosh(buffer)']],
    ['#artifacts', ['// 03 artifacts :: ls -la', '[ok] 41.8781n 87.6298w', '0xdecay & 0xff']],
    ['#phantasm', ['// 04 phantasm :: mosh()', 'sort(pixels, by: luminance);', 'if (frame) drop(frame);']],
    ['#doctrine', ['// 05 doctrine :: man', 'break(dark, once);', 'leave(scar, where: counts)']],
    ['#uplink', ['// 06 uplink :: connect()', 'open(channel) -> 3am', 'replies: two days']],
    ['.foot', ['// 07 exit :: 0', 'git log --oneline | head -1', '[ok] signal closed']]
  ];

  const buildMargin = () => {
    if (!doc.body) return null;
    const wrap = doc.createElement('aside');
    wrap.className = 'cipher-margin';
    wrap.setAttribute('aria-hidden', 'true');
    const tag = doc.createElement('span');
    tag.className = 'cipher-margin__tag';
    tag.textContent = '// src';
    const list = doc.createElement('div');
    list.className = 'cipher-margin__lines';
    wrap.append(tag, list);
    doc.body.append(wrap);

    const DURS = [11.3, 13.7, 17.9];
    const lineEls = [];
    for (let i = 0; i < 3; i++) {
      const ln = doc.createElement('span');
      ln.className = 'cipher-margin__ln';
      ln.style.setProperty('--cipher-d', DURS[i] + 's');
      ln.style.setProperty('--cipher-delay', (-i * 3.1).toFixed(1) + 's');
      const tx = doc.createElement('span');
      tx.className = 'cipher-margin__tx';
      ln.append(tx);
      list.append(ln);
      lineEls.push({ ln, tx });
    }

    const found = [];
    SECTIONS.forEach(([sel, lines]) => {
      const el = doc.querySelector(sel);
      if (el) found.push({ el, lines });
    });

    let activeIndex = -1;
    let marginJob = null;

    const show = (lines, instant) => {
      if (marginJob) marginJob.cancelled = true;
      marginJob = null;
      const full = [0, 1, 2].map((i) => lines[i] || '');
      if (instant || isReduced()) {
        lineEls.forEach((l, i) => {
          l.tx.textContent = full[i];
          l.ln.classList.remove('cipher-typing');
        });
        return;
      }
      const total = Math.max(1, ...full.map((s) => s.length));
      lineEls.forEach((l) => l.ln.classList.add('cipher-typing'));
      const t0 = performance.now();
      const job = (t) => {
        if (job.cancelled) return false;
        const p = Math.min(1, (t - t0) / 420);
        const shown = Math.ceil(p * total);
        full.forEach((s, i) => {
          const l = lineEls[i];
          const cut = Math.min(s.length, shown);
          l.tx.textContent = cut >= s.length
            ? s
            : s.slice(0, cut) + GLYPHS[(shown + i) % GLYPHS.length];
        });
        if (p >= 1) {
          lineEls.forEach((l) => l.ln.classList.remove('cipher-typing'));
          marginJob = null;
          return false;
        }
        return true;
      };
      marginJob = job;
      schedule(job);
    };

    const activate = (i) => {
      if (i === activeIndex) return;
      activeIndex = i;
      show(found[i].lines, false);
    };

    if (found.length) {
      activeIndex = 0;
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const i = found.findIndex((f) => f.el === entry.target);
            if (i >= 0) activate(i);
          }
        }, { rootMargin: '-44% 0px -44% 0px' });
        found.forEach((f) => io.observe(f.el));
      }
      show(found[0].lines, isReduced());
    }

    return {
      show,
      lines: () => (found[activeIndex] ? found[activeIndex].lines : [])
    };
  };

  /* ================= 4. hex readout ================= */
  const buildHex = () => {
    if (!doc.body) return null;
    const box = doc.createElement('div');
    box.className = 'cipher-hex';
    box.setAttribute('aria-hidden', 'true');
    const num = doc.createElement('span');
    num.className = 'cipher-hex__num';
    const seq = doc.createElement('span');
    seq.className = 'cipher-hex__glyph';
    const cursor = doc.createElement('span');
    cursor.className = 'cipher-hex__cursor';
    box.append(num, seq, cursor);
    doc.body.append(box);

    const paint = () => {
      const y = Math.max(0, Math.round(window.scrollY));
      num.textContent = '0x' + y.toString(16).toUpperCase().padStart(5, '0');
      seq.textContent = '\u25C8 ' + [3, 6, 9]
        .map((shift) => GLYPHS[(y >> shift) % GLYPHS.length])
        .join('');
    };
    paint();

    let pending = false;
    window.addEventListener('scroll', () => {
      if (isReduced() || pending) return;
      pending = true;
      schedule(() => {
        pending = false;
        if (isReduced()) return false;
        paint();
        return false;
      });
    }, { passive: true });

    return {
      paint,
      reset: () => { pending = false; }
    };
  };

  const margin = buildMargin();
  const hex = buildHex();

  const applyMotion = () => {
    if (!isReduced()) return;
    finish();
    clearJobs();
    if (margin) margin.show(margin.lines(), true);
    if (hex) { hex.reset(); hex.paint(); }
  };

  window.addEventListener('portfolio:motion', applyMotion);
  system.addEventListener('change', applyMotion);
})();
