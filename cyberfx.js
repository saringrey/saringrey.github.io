/* cyberfx — the heavy glitch layer.

   Sits on top of main.js and signal-descent.js and adds hit effects to
   load, scroll, hover, click and section changes:

   - smear      an SVG displacement + RGB-split filter, pooled, that tears
                headings into stepped bands for a few hundred ms
   - mosh       per-image canvases that copy macroblocks along a motion
                vector (P-frame smear). Hover drags pixels with the
                pointer; entering the screen or scrolling fast bursts them
   - hits       one fixed canvas for click impacts: chromatic shockwave,
                hexagon ring, shards, pixel debris, cracks, a tx hash
   - tears      fixed bands that open over the page while scrolling fast
   - breach     a full-frame slice tear when a new chapter arrives, plus
                label decrypt and a block-hash stamp on the chapter rule
   - scramble   glyph decrypt for mono labels on hover and on arrival
   - hud        a small block / gas / hash readout, bottom left

   Contract (same as every module here):
   - Decorative only. Every node it adds is aria-hidden and pointer-events
     none; text it scrambles is restored exactly.
   - Runs only while motion is full: listens to `portfolio:motion`,
     `data-motion` and the system preference, and tears everything down
     when motion goes off. CSS is gated on html.cfx-on.
   - One rAF loop for every job, stopped when nothing is running or the
     tab is hidden. No layout reads inside the loop. */
(() => {
  const root = document.documentElement;
  if (!('IntersectionObserver' in window) || !document.body) return;

  const system = matchMedia('(prefers-reduced-motion: reduce)');
  let preference = null;
  const wantOn = () => !system.matches && preference !== true && root.dataset.motion !== 'reduced';
  let on = false;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const HEX = '0123456789abcdef';
  const hex = (n) => { let s = ''; for (let i = 0; i < n; i++) s += HEX[(Math.random() * 16) | 0]; return s; };
  const shortHash = () => `0x${hex(4)}…${hex(4)}`;
  /* stable hash from a string, so a chapter always mints the same block */
  const fnv = (str) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  const COLORS = ['#ff2e63', '#6fe9ff', '#a99cff', '#90efdf', '#ece7dd', '#c9ff5e'];

  /* ---------------- one loop for every job ---------------- */
  const jobs = new Set();
  let raf = 0;
  /* frame guard: if the whole page sits under ~30 fps for two seconds while
     effects run, drop to lite (fewer blocks, no backdrop filters, no smear on
     very large elements). It never switches back within a visit. */
  let lite = false;
  let lastLoop = 0;
  let slowFor = 0;
  const guard = (now) => {
    const dt = lastLoop ? now - lastLoop : 16.7;
    lastLoop = now;
    if (lite || dt > 250) return; /* a hidden tab or a pause, not a slow frame */
    slowFor = dt > 34 ? slowFor + dt : Math.max(0, slowFor - dt * 2);
    if (slowFor > 2000) {
      lite = true;
      root.classList.add('cfx-lite');
    }
  };
  const loop = (now) => {
    raf = 0;
    guard(now);
    for (const job of jobs) {
      if (job.step(now) === false) jobs.delete(job);
    }
    if (jobs.size && !document.hidden) raf = requestAnimationFrame(loop);
    else lastLoop = 0;
  };
  const run = (job) => {
    jobs.add(job);
    if (!raf && !document.hidden) raf = requestAnimationFrame(loop);
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && jobs.size && !raf) raf = requestAnimationFrame(loop);
  });

  /* ---------------- layers ---------------- */
  const layer = (cls, tag = 'div') => {
    const el = document.createElement(tag);
    el.className = `cfx-layer ${cls}`;
    el.setAttribute('aria-hidden', 'true');
    return el;
  };

  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('class', 'cfx-defs');
  defs.setAttribute('aria-hidden', 'true');
  defs.setAttribute('focusable', 'false');
  const SMEARS = 5;
  let filterMarkup = '';
  for (let i = 0; i < SMEARS; i++) {
    /* stepped horizontal noise -> displacement -> red / cyan split */
    filterMarkup += `
      <filter id="cfx-smear-${i}" x="-30%" y="-40%" width="160%" height="180%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.0004 0.04" numOctaves="1" seed="${i + 3}" result="n"/>
        <feComponentTransfer in="n" result="q">
          <feFuncR type="discrete" tableValues="0 0.5 0.5 1 0.5 0.5 0.15 0.5 0.85"/>
          <feFuncG type="discrete" tableValues="0.5"/>
          <feFuncB type="discrete" tableValues="0.5"/>
          <feFuncA type="discrete" tableValues="1"/>
        </feComponentTransfer>
        <feDisplacementMap in="SourceGraphic" in2="q" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feColorMatrix in="d" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
        <feOffset in="r" dx="0" dy="0" result="ro"/>
        <feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb"/>
        <feOffset in="gb" dx="0" dy="0" result="gbo"/>
        <feBlend in="ro" in2="gbo" mode="screen"/>
      </filter>`;
  }
  defs.innerHTML = filterMarkup;

  const hitCanvas = layer('cfx-hits', 'canvas');
  const hitCtx = hitCanvas.getContext('2d');
  const flash = layer('cfx-flash');
  const tears = layer('cfx-tears');
  const TEARS = 6;
  const tearBands = Array.from({ length: TEARS }, () => {
    const b = document.createElement('i');
    b.className = 'cfx-tear';
    tears.append(b);
    return b;
  });
  const breach = layer('cfx-breach');
  const BREACH = 9;
  const breachBands = Array.from({ length: BREACH }, (_, i) => {
    const b = document.createElement('i');
    b.style.setProperty('--i', i);
    breach.append(b);
    return b;
  });
  const hud = layer('cfx-hud');
  hud.innerHTML = `
    <span class="cfx-hud__row"><b>◈ blk</b> <span data-k="blk">19224301</span></span>
    <span class="cfx-hud__row"><b>gas</b> <span data-k="gas">14</span> gwei</span>
    <span class="cfx-hud__row"><b>tx</b> <span data-k="tx">0x9fe2…a1c3</span></span>
    <span class="cfx-hud__row"><b>peers</b> <span data-k="peers">64</span> · <span data-k="state">synced</span></span>`;
  document.body.append(defs, hitCanvas, flash, tears, breach);
  const navMeta = $('.nav__meta');
  if (navMeta) navMeta.prepend(hud);
  else document.body.append(hud);

  /* ---------------- scramble: glyph decrypt, restored exactly ---------------- */
  const GLYPHS = 'ABCDEF0123456789#$%&@*+=/<>[]{}ΞΔΣ░▒▓█';
  const NO_SCRAMBLE = '.nav__clock, #foot-clock, #zoom-count, [data-count], .stat__n, .wd, .descent__hud, .sec-head, .index__title, .index__row, .case__title, .case__no, .case__kicker, .case__repo, .meta, .uplink__addr, .uplink__mail, .nav__links, .hero__lede';
  const textCache = new WeakMap();
  const scrambles = new Map();
  const textNodes = (el) => {
    let list = textCache.get(el);
    if (list) return list;
    list = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim() && !n.parentElement.closest(NO_SCRAMBLE)
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
    });
    while (walker.nextNode()) list.push({ node: walker.currentNode, orig: walker.currentNode.nodeValue });
    textCache.set(el, list);
    return list;
  };
  const scramble = (el, ms = 620) => {
    if (!on || !el || el.closest(NO_SCRAMBLE)) return;
    const list = textNodes(el);
    if (!list.length) return;
    const existing = scrambles.get(el);
    if (existing) { existing.start = performance.now(); existing.ms = ms; return; }
    const job = {
      start: performance.now(),
      ms,
      last: 0,
      step(now) {
        const p = (now - this.start) / this.ms;
        if (p >= 1 || !on) { this.kill(); return false; }
        if (now - this.last < 42) return true;
        this.last = now;
        for (const item of list) {
          const s = item.orig;
          let out = '';
          for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            out += (ch === ' ' || ch === '\n' || i / s.length < p * p * 1.15 - 0.05) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
          }
          item.node.nodeValue = out;
        }
        return true;
      },
      kill() {
        for (const item of list) item.node.nodeValue = item.orig;
        scrambles.delete(el);
      }
    };
    scrambles.set(el, job);
    run(job);
  };

  /* ---------------- smear: pooled SVG displacement ---------------- */
  const slots = Array.from({ length: SMEARS }, (_, i) => {
    const f = defs.querySelector(`#cfx-smear-${i}`);
    return {
      id: `url(#cfx-smear-${i})`,
      turb: f.querySelector('feTurbulence'),
      disp: f.querySelector('feDisplacementMap'),
      offs: f.querySelectorAll('feOffset'),
      el: null,
      start: 0,
      until: 0,
      power: 0,
      hold: false,
      last: 0,
      step(now) {
        if (!this.el) return false;
        if (!on || (!this.hold && now >= this.until)) { this.release(); return false; }
        if (now - this.last < 48) return true; /* stepped, like a bad decoder */
        this.last = now;
        const life = this.hold ? 1 : clamp((this.until - now) / Math.max(1, this.until - this.start));
        const spike = Math.random() < 0.22 ? rand(1.6, 2.6) : rand(0.35, 1);
        const amp = this.power * Math.pow(life, 0.7) * spike;
        this.turb.setAttribute('seed', String((Math.random() * 999) | 0));
        this.turb.setAttribute('baseFrequency', `0.0004 ${rand(0.012, 0.07).toFixed(3)}`);
        this.disp.setAttribute('scale', (amp * 46).toFixed(1));
        this.offs[0].setAttribute('dx', (amp * rand(3, 9)).toFixed(1));
        this.offs[1].setAttribute('dx', (-amp * rand(2, 7)).toFixed(1));
        return true;
      },
      release() {
        if (this.el) {
          this.el.style.removeProperty('filter');
          smearOf.delete(this.el);
        }
        this.el = null;
        this.hold = false;
        this.disp.setAttribute('scale', '0');
      }
    };
  });
  const smearOf = new Map();
  const smear = (el, ms = 360, power = 1, hold = false) => {
    if (!on || !el) return null;
    const now = performance.now();
    let slot = smearOf.get(el);
    if (!slot && lite && el.offsetWidth * el.offsetHeight > 360000) return null;
    if (!slot) {
      slot = slots.find((s) => !s.el) || slots.filter((s) => !s.hold).sort((a, b) => a.until - b.until)[0];
      if (!slot) return null;
      slot.release();
      slot.el = el;
      slot.start = now;
      slot.until = 0;
      slot.power = 0;
      smearOf.set(el, slot);
      el.style.filter = slot.id;
    }
    slot.hold = hold || slot.hold;
    slot.until = Math.max(slot.until, now + ms);
    slot.power = Math.max(power, slot.power * 0.6);
    run(slot);
    return slot;
  };
  const unhold = (el, tail = 180) => {
    const slot = smearOf.get(el);
    if (!slot) return;
    slot.hold = false;
    slot.start = performance.now();
    slot.until = slot.start + tail;
  };

  /* ---------------- mosh: macroblock smear on images ---------------- */
  const MOSH_MAX = 720;
  class Mosh {
    constructor(host, img) {
      this.host = host;
      this.img = img;
      this.cv = document.createElement('canvas');
      this.cv.className = 'cfx-mosh';
      this.cv.setAttribute('aria-hidden', 'true');
      this.ctx = this.cv.getContext('2d');
      this.clean = null;
      this.w = 0;
      this.h = 0;
      this.live = false;
      this.until = 0;
      this.power = 0;
      this.vx = 0;
      this.vy = 0;
      this.hover = false;
      this.trail = [];
      this.sc = 1;
      this.last = 0;
      host.classList.add('cfx-mosh-host');
      const anchor = img.closest('a') && host.contains(img.closest('a')) ? img.closest('a') : img;
      anchor.after(this.cv);
    }
    ready() {
      const img = this.img;
      if (!img.complete || !img.naturalWidth) return false;
      const w = img.offsetWidth;
      const h = img.offsetHeight;
      if (!w || !h) return false;
      if (w !== this.w || h !== this.h) {
        this.w = w;
        this.h = h;
        this.sc = Math.min(1, MOSH_MAX / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * this.sc));
        const ch = Math.max(1, Math.round(h * this.sc));
        this.cv.width = cw;
        this.cv.height = ch;
        /* the canvas sits exactly over the picture, wherever the picture is */
        let x = 0;
        let y = 0;
        let n = img;
        while (n && n !== this.host) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
        if (n !== this.host) { x = img.offsetLeft; y = img.offsetTop; }
        Object.assign(this.cv.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
        this.clean = document.createElement('canvas');
        this.clean.width = cw;
        this.clean.height = ch;
        this.prev = document.createElement('canvas');
        this.prev.width = cw;
        this.prev.height = ch;
        this.prevCtx = this.prev.getContext('2d');
        const c = this.clean.getContext('2d');
        const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        c.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      }
      return true;
    }
    burst(ms, power, vx = rand(-6, 6), vy = rand(-10, 10)) {
      if (!on || !this.ready()) return;
      this.wake();
      this.until = Math.max(this.until, performance.now() + ms);
      this.power = Math.max(this.power, power);
      this.vx = vx;
      this.vy = vy;
    }
    wake() {
      if (this.live) return;
      this.live = true;
      this.ctx.globalAlpha = 1;
      this.ctx.drawImage(this.clean, 0, 0);
      this.cv.classList.add('is-on');
      run(this);
    }
    brush(x, y, dx, dy) {
      if (!on || !this.ready()) return;
      this.hover = true;
      this.wake();
      const s = this.sc;
      this.trail.push([x * s, y * s, clamp(dx * s * 0.9, -46, 46), clamp(dy * s * 0.9, -46, 46)]);
      if (this.trail.length > 10) this.trail.shift();
      this.power = Math.max(this.power, clamp(Math.hypot(dx, dy) / 24, 0.35, 1.4));
    }
    leave() {
      this.hover = false;
      this.trail.length = 0;
      this.until = performance.now() + 260;
    }
    step(now) {
      const { ctx, cv } = this;
      const W = cv.width;
      const H = cv.height;
      if (!on) { this.stop(); return false; }
      const life = this.hover ? 1 : clamp((this.until - now) / 420);
      if (!this.hover && life <= 0) { this.stop(); return false; }
      if (now - this.last < 32) return true; /* ~30 fps is plenty for a broken decoder */
      this.last = now;
      const p = this.power * (0.35 + life * 0.65);

      /* one snapshot per frame; blocks copy from it instead of from the live
         canvas, which would force a full copy on every drawImage */
      this.prevCtx.drawImage(cv, 0, 0);
      const src = this.prev;
      /* P-frame smear: blocks copy themselves along the motion vector */
      const n = ((this.hover ? 30 : 12) + p * 60) * (lite ? 0.5 : 1);
      for (let i = 0; i < n; i++) {
        const b = pick([8, 16, 16, 16, 24, 32, 48, 64]);
        let bx;
        let by;
        let dx;
        let dy;
        const t = this.hover && this.trail.length ? this.trail[(Math.random() * this.trail.length) | 0] : null;
        if (t) {
          bx = t[0] + rand(-90, 90);
          by = t[1] + rand(-60, 60);
          dx = t[2] * rand(0.4, 1.3);
          dy = t[3] * rand(0.4, 1.3);
        } else {
          bx = Math.random() * W;
          by = Math.random() * H;
          dx = this.vx * rand(0.5, 1.6) + rand(-2, 2);
          dy = this.vy * rand(0.5, 1.6) + rand(-2, 2);
        }
        bx = Math.floor(bx / 8) * 8;
        by = Math.floor(by / 8) * 8;
        ctx.drawImage(src, bx, by, b, b, bx + dx, by + dy, b, b);
      }

      /* row tears pulled from the clean frame */
      if (Math.random() < 0.18 + p * 0.4) {
        const ty = Math.random() * H;
        const th = rand(2, 10 + p * 22);
        ctx.drawImage(this.clean, 0, ty, W, th, rand(-1, 1) * (12 + p * 70), ty, W, th);
      }
      /* chroma blocks */
      if (Math.random() < p * 0.35) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = pick(['#ff2e63', '#6fe9ff', '#a99cff']);
        const bs = pick([8, 16, 24]);
        ctx.fillRect(Math.floor(Math.random() * W / 8) * 8, Math.floor(Math.random() * H / 8) * 8, bs * rand(1, 4), bs);
        ctx.globalCompositeOperation = 'source-over';
      }
      /* the frame heals slowly, so trails stay for a moment */
      ctx.globalAlpha = this.hover ? 0.035 : 0.06 + (1 - life) * 0.2;
      ctx.drawImage(this.clean, 0, 0);
      ctx.globalAlpha = 1;
      this.power *= this.hover ? 0.985 : 0.995;
      return true;
    }
    stop() {
      this.live = false;
      this.power = 0;
      this.cv.classList.remove('is-on');
    }
  }

  const moshes = new Map();
  const visibleMosh = new Set();
  const moshIO = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const m = moshes.get(entry.target);
      if (!m) continue;
      if (entry.isIntersecting) {
        if (!visibleMosh.has(m)) {
          visibleMosh.add(m);
          if (on) setTimeout(() => m.burst(820, 1.15, rand(-4, 4), rand(8, 20)), 120);
        }
      } else {
        visibleMosh.delete(m);
      }
    }
  }, { threshold: 0.3 });

  const MOSH_HOSTS = '.case__media, .panel, .pair figure, .zoom__media';
  $$(MOSH_HOSTS).forEach((host) => {
    const img = $('img', host);
    if (!img) return;
    const m = new Mosh(host, img);
    moshes.set(host, m);
    moshIO.observe(host);
    if (host.classList.contains('zoom__media')) return;
    // Touch movementX/Y can stay at zero. Track the contact until the browser
    // takes over for a vertical scroll or pinch.
    let contact = null;
    host.addEventListener('pointerdown', (e) => {
      if (on && e.isPrimary && e.pointerType !== 'mouse') contact = e;
    }, { passive: true });
    host.addEventListener('pointermove', (e) => {
      if (!on || (e.pointerType !== 'mouse' && contact?.pointerId !== e.pointerId)) return;
      const previous = contact?.pointerId === e.pointerId ? contact : null;
      if (previous) contact = e;
      const r = m.img.getBoundingClientRect();
      m.brush(e.clientX - r.left, e.clientY - r.top,
        previous ? e.clientX - previous.clientX : e.movementX || 0,
        previous ? e.clientY - previous.clientY : e.movementY || 0);
    }, { passive: true });
    const finish = (e) => {
      if (contact?.pointerId === e.pointerId) contact = null;
      if (e.isPrimary && m.hover) m.leave();
    };
    host.addEventListener('pointerleave', finish, { passive: true });
    host.addEventListener('pointercancel', finish, { passive: true });
    host.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse') finish(e);
    }, { passive: true });
  });

  /* ---------------- holo sheen + mint badges ---------------- */
  const HOLO_HOSTS = '.case__media, .panel, .pair figure, .doc__col, .index__row, .mosh';
  $$(HOLO_HOSTS).forEach((host) => {
    const sheen = document.createElement('span');
    sheen.className = 'cfx-holo';
    sheen.setAttribute('aria-hidden', 'true');
    host.append(sheen);
    host.classList.add('cfx-holo-host');
    host.addEventListener('pointermove', (e) => {
      if (!on) return;
      const r = host.getBoundingClientRect();
      const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
      const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
      host.style.setProperty('--cfx-mx', `${x.toFixed(1)}%`);
      host.style.setProperty('--cfx-my', `${y.toFixed(1)}%`);
    }, { passive: true });
  });
  $$('.case').forEach((c, i) => {
    const media = $('.case__media', c);
    if (!media) return;
    const badge = document.createElement('span');
    badge.className = 'cfx-mint';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = `#${String(i + 1).padStart(3, '0')} · minted · 0x${fnv(c.id || String(i)).slice(0, 6)}`;
    media.append(badge);
  });

  /* chapter rules carry a block hash, stamped on arrival */
  $$('.sec-head').forEach((head) => {
    const sec = head.closest('section, article');
    head.dataset.cfxHash = `blk ${parseInt(fnv(sec?.id || 'x').slice(0, 5), 16)} · 0x${fnv((sec?.id || 'x') + '#')}…`;
  });

  /* a perspective grid floor under the uplink */
  const uplink = $('.uplink');
  if (uplink) {
    const grid = document.createElement('div');
    grid.className = 'cfx-grid';
    grid.setAttribute('aria-hidden', 'true');
    grid.innerHTML = '<i></i>';
    uplink.prepend(grid);
  }

  /* ---------------- hits: one canvas, alive only while debris flies ---------------- */
  let HW = 0;
  let HH = 0;
  let HDPR = 1;
  const sizeHits = () => {
    HW = window.innerWidth;
    HH = window.innerHeight;
    HDPR = Math.min(window.devicePixelRatio || 1, 1.5);
    hitCanvas.width = Math.round(HW * HDPR);
    hitCanvas.height = Math.round(HH * HDPR);
    hitCtx.setTransform(HDPR, 0, 0, HDPR, 0, 0);
  };
  sizeHits();
  window.addEventListener('resize', sizeHits, { passive: true });

  const hits = {
    parts: [],
    rings: [],
    cracks: [],
    labels: [],
    live: false,
    spawn(x, y, power = 1, label) {
      const now = performance.now();
      const reach = clamp(HW / 1200, 0.5, 1);
      this.rings.push({ x, y, t0: now, life: 560, max: (120 + power * 140) * reach, hexa: false });
      this.rings.push({ x, y, t0: now + 40, life: 700, max: (70 + power * 120) * reach, hexa: true, rot: rand(0, Math.PI) });
      const shards = Math.round(18 + power * 16);
      for (let i = 0; i < shards; i++) {
        const a = rand(0, Math.PI * 2);
        const v = rand(3, 13) * (0.6 + power * 0.5);
        this.parts.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - rand(0, 2),
          r: rand(0, 6.28), vr: rand(-0.4, 0.4), s: rand(3, 11), c: pick(COLORS),
          t0: now, life: rand(420, 900), px: Math.random() < 0.4
        });
      }
      for (let i = 0; i < 6 + power * 4; i++) {
        let a = rand(0, Math.PI * 2);
        let cx = x;
        let cy = y;
        const pts = [[cx, cy]];
        const len = rand(30, 90 + power * 80);
        for (let d = 0; d < len;) {
          const st = rand(8, 22);
          d += st;
          a += rand(-0.5, 0.5);
          cx += Math.cos(a) * st;
          cy += Math.sin(a) * st;
          pts.push([cx, cy]);
        }
        this.cracks.push({ pts, t0: now, life: rand(300, 520) });
      }
      this.labels.push({
        x: x + rand(14, 30), y: y - rand(10, 24), t0: now, life: 1150,
        text: label || `tx ${shortHash()} · confirmed`
      });
      if (!this.live) { this.live = true; run(this); }
    },
    step(now) {
      const ctx = hitCtx;
      ctx.clearRect(0, 0, HW, HH);
      if (!on) { this.parts.length = this.rings.length = this.cracks.length = this.labels.length = 0; this.live = false; return false; }
      ctx.globalCompositeOperation = 'lighter';

      this.rings = this.rings.filter((r) => {
        const t = (now - r.t0) / r.life;
        if (t < 0) return true;
        if (t >= 1) return false;
        const e = 1 - Math.pow(1 - t, 3);
        const rad = 6 + r.max * e;
        const a = (1 - t) * 0.9;
        const shapes = [['rgba(255,46,99,', -3], ['rgba(111,233,255,', 3], ['rgba(236,231,221,', 0]];
        for (const [col, off] of shapes) {
          ctx.strokeStyle = `${col}${(a * (off ? 0.7 : 1)).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.5, (1 - t) * (r.hexa ? 2 : 3.5));
          ctx.beginPath();
          if (r.hexa) {
            for (let k = 0; k <= 6; k++) {
              const ang = r.rot + t * 0.9 + (k / 6) * Math.PI * 2;
              const px = r.x + off + Math.cos(ang) * rad;
              const py = r.y + Math.sin(ang) * rad;
              if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
            }
          } else {
            ctx.arc(r.x + off, r.y, rad, 0, Math.PI * 2);
          }
          ctx.stroke();
        }
        return true;
      });

      this.cracks = this.cracks.filter((c) => {
        const t = (now - c.t0) / c.life;
        if (t >= 1) return false;
        ctx.strokeStyle = `rgba(236,231,221,${(0.75 * (1 - t)).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const upto = Math.max(2, Math.ceil(c.pts.length * Math.min(1, t * 4)));
        for (let i = 0; i < upto; i++) {
          if (i) ctx.lineTo(c.pts[i][0], c.pts[i][1]); else ctx.moveTo(c.pts[i][0], c.pts[i][1]);
        }
        ctx.stroke();
        return true;
      });

      this.parts = this.parts.filter((p) => {
        const t = (now - p.t0) / p.life;
        if (t >= 1) return false;
        if (p.px) {
          /* pixel debris teleports on a grid instead of flying */
          if (((now / 50) | 0) !== p.tick) {
            p.tick = (now / 50) | 0;
            p.x += p.vx * 2.6;
            p.y += p.vy * 2.6;
          }
          ctx.globalAlpha = 1 - t;
          ctx.fillStyle = p.c;
          ctx.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, p.s * 0.8, p.s * 0.8);
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.9;
          p.vy = p.vy * 0.9 + 0.25;
          p.r += p.vr;
          ctx.globalAlpha = 1 - t * t;
          ctx.fillStyle = p.c;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.r);
          ctx.beginPath();
          ctx.moveTo(-p.s * 0.5, -p.s * 0.2);
          ctx.lineTo(p.s * 0.6, 0);
          ctx.lineTo(-p.s * 0.2, p.s * 0.35);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        return true;
      });

      ctx.globalCompositeOperation = 'source-over';
      ctx.font = '10px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
      ctx.textBaseline = 'middle';
      this.labels = this.labels.filter((l) => {
        const t = (now - l.t0) / l.life;
        if (t >= 1) return false;
        const reveal = Math.min(1, t * 3.2);
        let s = '';
        for (let i = 0; i < l.text.length; i++) {
          s += i / l.text.length < reveal ? l.text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        const y = l.y - t * 26;
        ctx.globalAlpha = t < 0.75 ? 1 : (1 - t) / 0.25;
        ctx.fillStyle = 'rgba(7,7,10,0.78)';
        const w = ctx.measureText(s).width;
        const x = Math.max(8, Math.min(l.x, HW - w - 12));
        ctx.fillRect(x - 5, y - 9, w + 10, 18);
        ctx.fillStyle = '#ff2e63';
        ctx.fillText(s, x - 1, y);
        ctx.fillStyle = '#90efdf';
        ctx.fillText(s, x, y);
        ctx.globalAlpha = 1;
        return true;
      });

      const alive = this.parts.length + this.rings.length + this.cracks.length + this.labels.length;
      if (!alive) { this.live = false; ctx.clearRect(0, 0, HW, HH); return false; }
      return true;
    }
  };

  const doFlash = (x, y, strength = 1) => {
    flash.style.setProperty('--cfx-x', `${x}px`);
    flash.style.setProperty('--cfx-y', `${y}px`);
    flash.style.setProperty('--cfx-f', String(strength));
    flash.classList.remove('is-hit');
    void flash.offsetWidth; /* restart the one-shot animation */
    flash.classList.add('is-hit');
  };

  const SHAKE = '.case__media, .panel, .doc__col, .index__row, .stats, .mosh, .uplink__mail, .hero__type, .tx__copy, .pair figure, .case__head, .sec-head, .ticker, .facts, .tags li, .tx__tags li, .meta, .nav__brand';
  const shake = (el, power = 1) => {
    if (!el || !el.animate) return;
    const k = 6 * power;
    const frames = [];
    for (let i = 0; i < 7; i++) {
      const d = i === 6 ? 0 : (1 - i / 6);
      frames.push({ translate: `${(rand(-1, 1) * k * d).toFixed(1)}px ${(rand(-1, 1) * k * 0.6 * d).toFixed(1)}px` });
    }
    try {
      el.animate(frames, { duration: 300, easing: 'steps(7, end)', composite: 'add' });
    } catch (e) {
      /* composite unsupported: skip rather than fight the owner of translate */
    }
  };

  /* ---------------- breach: full-frame slice tear ---------------- */
  let lastBreach = 0;
  const doBreach = (strength = 1) => {
    const now = performance.now();
    if (now - lastBreach < 650) return;
    lastBreach = now;
    breachBands.forEach((b) => {
      const k = strength * (Math.random() < 0.3 ? 2.2 : 1);
      b.style.setProperty('--x1', `${(rand(-1, 1) * 9 * k).toFixed(1)}vw`);
      b.style.setProperty('--x2', `${(rand(-1, 1) * 5 * k).toFixed(1)}vw`);
      b.style.setProperty('--x3', `${(rand(-1, 1) * 2 * k).toFixed(1)}vw`);
      b.style.setProperty('--d', `${Math.round(rand(0, 140))}ms`);
      b.style.setProperty('--h', `${Math.round(rand(40, 300))}deg`);
      b.dataset.hex = `${hex(8)} ${hex(8)} ${hex(4)}`;
    });
    breach.classList.remove('is-run');
    void breach.offsetWidth;
    breach.classList.add('is-run');
  };

  /* ---------------- scroll: velocity tears + bursts ---------------- */
  let lastY = window.scrollY;
  let lastT = performance.now();
  let vel = 0;
  let fast = false;
  let lastMoshScroll = 0;
  const scrollJob = {
    live: false,
    last: 0,
    step(now) {
      vel *= 0.86;
      const a = Math.abs(vel);
      if (!on || a < 0.6) {
        tearBands.forEach((b) => b.classList.remove('is-on'));
        if (fast) { fast = false; root.classList.remove('cfx-fast'); }
        this.live = false;
        vel = 0;
        return false;
      }
      if (fast !== a > 26) { fast = a > 26; root.classList.toggle('cfx-fast', fast); }
      if (now - this.last > 70) {
        this.last = now;
        const want = a < 7 ? 0 : Math.min(TEARS, Math.ceil((a - 6) / 9));
        tearBands.forEach((b, i) => {
          if (i < want && Math.random() < 0.85) {
            b.style.top = `${(Math.random() * 100).toFixed(2)}%`;
            b.style.height = `${Math.round(rand(2, 12 + a * 0.9))}px`;
            b.style.translate = `${(rand(-1, 1) * Math.min(60, a * 1.4)).toFixed(0)}px 0`;
            b.style.setProperty('--cfx-tx', `${Math.round(rand(4, 70))}%`);
            b.dataset.hex = `0x${hex(12)}`;
            b.classList.add('is-on');
          } else {
            b.classList.remove('is-on');
          }
        });
      }
      if (a > 22 && now - lastMoshScroll > 650) {
        lastMoshScroll = now;
        Array.from(visibleMosh).slice(-2).forEach((m) => m.burst(520, clamp(a / 40, 0.5, 1.3), rand(-3, 3), -Math.sign(vel) * clamp(a * 0.6, 6, 30)));
      }
      return true;
    }
  };
  window.addEventListener('scroll', () => {
    if (!on) return;
    const now = performance.now();
    const y = window.scrollY;
    const dt = Math.max(8, now - lastT);
    const v = ((y - lastY) / dt) * 16.7;
    lastY = y;
    lastT = now;
    vel = vel * 0.5 + v * 0.5;
    if (!scrollJob.live) { scrollJob.live = true; run(scrollJob); }
  }, { passive: true });

  /* ---------------- chapters: breach + decrypt + stamp ---------------- */
  const headingOf = (el) => $('.case__title, .display, .ph__line, .uplink__mail, .doc__col h3, .index, .descent__transcript h2', el);
  const arrive = (el) => {
    if (!on) return;
    if (el.classList.contains('case')) {
      /* case titles, labels, and metadata stay readable */
      el.classList.add('cfx-minted');
      setTimeout(() => el.classList.remove('cfx-minted'), 2600);
      return;
    }
    doBreach(el.id === 'signal-descent' || el.id === 'interlude' ? 1.4 : 1);
    const head = $('.sec-head', el);
    if (head) {
      /* section labels stay readable */
      head.classList.remove('cfx-stamped');
      void head.offsetWidth;
      head.classList.add('cfx-stamped');
      shake(head, 0.8);
    }
    const h = headingOf(el);
    if (h && !h.matches('.ph__line, .uplink__mail, .index, .case__title')) setTimeout(() => smear(h, 700, 1.2), 160);
    if (el.classList.contains('ticker')) smear(el, 420, 1);
    if (el.id === 'doctrine') $$('.doc__col', el).forEach((c, i) => setTimeout(() => { smear(c, 380, 0.9); scramble($('h3', c), 650); }, 200 + i * 160));
    if (el.id === 'transmission') setTimeout(() => scramble($('.tx__tags', el), 900), 300);
    /* contact address stays readable */
  };
  const seen = new Set();
  const chapterIO = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        if (!seen.has(entry.target)) { seen.add(entry.target); arrive(entry.target); }
      } else {
        seen.delete(entry.target);
      }
    }
  }, { rootMargin: '-32% 0px -32% 0px' });
  $$('main > section, .ticker, article.case').forEach((el) => chapterIO.observe(el));

  /* ---------------- hover ---------------- */
  const HOVER_SCRAMBLE = '.nav__brand, .cue, .foot__row a, .tags li, .tx__tags li, .cap, .hero__meta span, .facts dd, .doc__n, .ph__meta, .zoom__kicker, .skip';
  const HOVER_SMEAR = '.display, .hero__title, .doc__col h3, .hero__sub, .stat__n, .margin-note, .tx__lede';
  document.addEventListener('pointerover', (e) => {
    if (!on || e.pointerType !== 'mouse') return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    const sc = t.closest(HOVER_SCRAMBLE);
    if (sc && !sc.contains(e.relatedTarget)) scramble(sc, 520);
    const row = t.closest('.index__row');
    if (row && !row.contains(e.relatedTarget)) {
      /* project titles stay readable on hover */
    }
    const col = t.closest('.doc__col');
    if (col && !col.contains(e.relatedTarget)) scramble($('h3', col), 560);
    const sm = t.closest(HOVER_SMEAR);
    if (sm && !sm.contains(e.relatedTarget) && !row) smear(sm, 420, 0.75, true);
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const row = t.closest('.index__row');
    if (row && !row.contains(e.relatedTarget)) unhold($('.index__title', row));
    const sm = t.closest(HOVER_SMEAR);
    if (sm && !sm.contains(e.relatedTarget)) unhold(sm);
  }, { passive: true });

  /* ---------------- click / tap: impact ---------------- */
  const SKIP_HIT = 'input, textarea, select, [contenteditable], dialog, .boot';
  document.addEventListener('pointerup', (e) => {
    if (!on || !e.isPrimary || e.pointerType !== 'touch') return;
    const t = e.target;
    if (!(t instanceof Element) || t.closest(SKIP_HIT)) return;
    const label = t.closest(HOVER_SCRAMBLE) || t.closest('.doc__col')?.querySelector('h3');
    if (label) scramble(label, 420);
  }, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    if (!on || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest(SKIP_HIT)) return;
    const interactive = t && t.closest('a, button, .index__row, .case__media, .mosh');
    const power = interactive ? 1.25 : 0.85;
    hits.spawn(e.clientX, e.clientY, power, interactive?.matches?.('a[href^="mailto:"]') ? 'uplink · handshake ok' : undefined);
    doFlash(e.clientX, e.clientY, power);
    if (t) {
      shake(t.closest(SHAKE), power);
      const host = t.closest(MOSH_HOSTS);
      if (host && moshes.get(host)) moshes.get(host).burst(900, 1.6, rand(-20, 20), rand(-20, 20));
      const sm = t.closest(HOVER_SMEAR) || t.closest('.case__head, .sec-head, .doc__col, .tx__copy, .ticker, .hero__type, .uplink__inner');
      if (sm) smear(sm, 340, 1.4);
    }
  }, { passive: true });
  /* keyboard activation gets the same hit, centred on the control */
  document.addEventListener('click', (e) => {
    if (!on || e.detail !== 0) return;
    const t = e.target instanceof Element ? e.target.closest('a, button') : null;
    if (!t || t.closest('.boot')) return;
    const r = t.getBoundingClientRect();
    hits.spawn(r.left + r.width / 2, r.top + r.height / 2, 0.8);
  });

  /* ---------------- ambient: something is always failing somewhere ---------------- */
  const AMBIENT = '.hero__title, .case__title, .display, .uplink__mail, .ph__line, .index__title, .doc__col h3, .zw, .ticker, .tx__lede, .hero__sigil, .stat__n';
  const AMBIENT_TEXT = '.cap, .facts dd, .hero__meta span, .zoom__kicker, .foot__row span';
  const visible = new Set();
  const visIO = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target); else visible.delete(entry.target);
    }
  });
  $$(`${AMBIENT}, ${AMBIENT_TEXT}`).forEach((el) => visIO.observe(el));
  let ambientTimer = 0;
  const ambient = () => {
    ambientTimer = setTimeout(ambient, rand(900, 2600));
    if (!on || document.hidden) return;
    const list = Array.from(visible);
    if (!list.length) return;
    const smearable = list.filter((el) => el.matches(AMBIENT));
    const texts = list.filter((el) => el.matches(AMBIENT_TEXT));
    if (smearable.length && Math.random() < 0.75) smear(pick(smearable), rand(140, 420), rand(0.5, 1.4));
    if (texts.length && Math.random() < 0.6) scramble(pick(texts), rand(380, 760));
    if (Math.random() < 0.12 && visibleMosh.size) pick(Array.from(visibleMosh)).burst(rand(260, 520), rand(0.4, 0.9));
  };

  /* ---------------- hud ---------------- */
  const hudKeys = Object.fromEntries($$('[data-k]', hud).map((el) => [el.dataset.k, el]));
  let block = 19224301 + ((Date.now() / 12000) | 0) % 9000;
  let hudTimer = 0;
  const hudTick = () => {
    hudTimer = setTimeout(hudTick, rand(1800, 3400));
    if (!on || document.hidden) return;
    block += 1;
    hudKeys.blk.textContent = String(block);
    hudKeys.gas.textContent = String(Math.round(rand(8, 41)));
    hudKeys.tx.textContent = shortHash();
    hudKeys.peers.textContent = String(Math.round(rand(48, 96)));
    hudKeys.state.textContent = Math.random() < 0.15 ? 'reorg' : Math.random() < 0.2 ? 'desync' : 'synced';
    $$('[data-k]', hud).forEach((el) => { textCache.delete(el); scramble(el, 480); });
    hud.classList.remove('is-tick');
    void hud.offsetWidth;
    hud.classList.add('is-tick');
  };

  /* ---------------- load: genesis ---------------- */
  const boot = $('.boot');
  let chainTimer = 0;
  const genesis = () => {
    clearInterval(chainTimer);
    if (!on) return;
    /* The splash already held the first frame. Enter the existing site quietly. */
  };
  if (boot && !boot.classList.contains('is-out')) {
    const mo = new MutationObserver(() => {
      if (boot.classList.contains('is-out') || !boot.isConnected) { mo.disconnect(); genesis(); }
    });
    mo.observe(boot, { attributes: true, attributeFilter: ['class'] });
    mo.observe(document.body, { childList: true });
  } else {
    setTimeout(genesis, 200);
  }

  /* ---------------- on / off ---------------- */
  const setOn = (next) => {
    if (next === on) return;
    on = next;
    root.classList.toggle('cfx-on', on);
    if (on) {
      if (!ambientTimer) ambientTimer = setTimeout(ambient, 1600);
      if (!hudTimer) hudTimer = setTimeout(hudTick, 1200);
    } else {
      clearTimeout(ambientTimer);
      clearTimeout(hudTimer);
      ambientTimer = hudTimer = 0;
      scrambles.forEach((job) => job.kill());
      slots.forEach((s) => s.release());
      moshes.forEach((m) => m.stop());
      hitCtx.clearRect(0, 0, HW, HH);
      root.classList.remove('cfx-fast');
      breach.classList.remove('is-run');
      flash.classList.remove('is-hit');
      tearBands.forEach((b) => b.classList.remove('is-on'));
    }
  };
  window.addEventListener('portfolio:motion', (event) => {
    preference = event.detail?.reduced ?? null;
    setOn(wantOn());
  });
  system.addEventListener('change', () => setOn(wantOn()));
  new MutationObserver(() => setOn(wantOn())).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
  setOn(wantOn());
})();
