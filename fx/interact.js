/* ============================================================
   fx/interact — the hands-on layer
   ribbons + pixel trail cursor, click sparks, spotlight cards,
   magnets, image trail, dot field, letter glitch, tag pop,
   proximity rows, section hud on the rail.
   Vanilla ports of React Bits ideas. Never touches `transform`
   on anything main.js drives; magnets use the `translate` property.
   ============================================================ */

(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const mm = (q) => window.matchMedia(q).matches;
  const reduce = mm('(prefers-reduced-motion: reduce)');
  const fine = mm('(hover: hover) and (pointer: fine)');
  /* system reduce disables the layer outright; the page's own motion
     toggle (html[data-motion="reduced"]) pauses it live */
  const live = !reduce;
  const motionOn = () => live && root.dataset.motion !== 'reduced';
  const $ = (s, c = doc) => c.querySelector(s);
  const $$ = (s, c = doc) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const capDPR = () => Math.min(window.devicePixelRatio || 1, 1.75);
  const FX = (window.FX = window.FX || {});

  root.classList.add('ix');
  if (fine && live) root.classList.add('ix-fine');

  const C = {
    violet: [169, 156, 255],
    cyan: [111, 233, 255],
    bone: [236, 231, 221],
    blood: [255, 46, 99],
    acid: [201, 255, 94]
  };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
  const mix = (a, b, t) => [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t))
  ];

  /* ---------------- one shared, self-pausing frame loop ---------------- */
  const tasks = [];
  let raf = 0;
  let lastT = 0;
  const tick = (now) => {
    raf = 0;
    const dt = lastT ? Math.min(50, now - lastT) : 16.7;
    lastT = now;
    let awake = false;
    for (let i = 0; i < tasks.length; i++) {
      if (tasks[i](dt, now)) awake = true;
    }
    if (awake) wake();
    else lastT = 0;
  };
  const wake = () => {
    if (!raf && !doc.hidden) raf = window.requestAnimationFrame(tick);
  };
  const offHooks = [];
  window.addEventListener('portfolio:motion', () => {
    if (!motionOn()) offHooks.forEach((f) => f());
    wake();
  });
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) {
      window.cancelAnimationFrame(raf);
      raf = 0;
      lastT = 0;
    } else wake();
  });

  const watch = (el, cb, margin = '120px') => {
    if (!('IntersectionObserver' in window)) {
      cb(true);
      return;
    }
    new IntersectionObserver((entries) => {
      entries.forEach((e) => cb(e.isIntersecting));
    }, { rootMargin: margin }).observe(el);
  };

  /* ---------------- pointer + scroll state ---------------- */
  const P = { x: -9999, y: -9999, speed: 0, on: false, t: 0, moved: 0 };
  const moveHooks = [];
  window.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (P.on) {
      const dx = e.clientX - P.x;
      const dy = e.clientY - P.y;
      const inst = Math.hypot(dx, dy) / Math.max(4, now - P.t);
      P.speed = lerp(P.speed, inst, 0.4);
    }
    P.x = e.clientX;
    P.y = e.clientY;
    P.t = now;
    P.on = true;
    P.moved = now;
    for (let i = 0; i < moveHooks.length; i++) moveHooks[i](e);
    wake();
  }, { passive: true });
  root.addEventListener('mouseleave', () => {
    P.on = false;
    wake();
  });

  let ownSV = 0;
  let lastScrollY = window.scrollY;
  const scrollHooks = [];
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    ownSV = clamp(ownSV * 0.6 + ((y - lastScrollY) / 70) * 0.4, -1, 1);
    lastScrollY = y;
    for (let i = 0; i < scrollHooks.length; i++) scrollHooks[i]();
    wake();
  }, { passive: true });
  const scrollVel = () => {
    const s = FX.scroll;
    if (s && typeof s.velocity === 'number' && isFinite(s.velocity)) return clamp(s.velocity, -1, 1);
    return ownSV;
  };
  tasks.push((dt) => {
    ownSV *= Math.pow(0.9, dt / 16.7);
    if (Math.abs(ownSV) < 0.001) ownSV = 0;
    return ownSV !== 0;
  });

  /* ================================================================
     1. RIBBONS + PIXEL TRAIL + CLICK SPARK — one fixed overlay canvas
     ================================================================ */
  if (live && !root.hasAttribute('data-pointer-ink')) {
    const cv = doc.createElement('canvas');
    cv.className = 'ix-fx';
    cv.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    let W = 0;
    let H = 0;
    const size = () => {
      const d = capDPR();
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = Math.round(W * d);
      cv.height = Math.round(H * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    window.addEventListener('resize', size, { passive: true });

    const cursorEl = $('.cursor');
    const N = 26;
    const ribbons = fine ? [
      { k: 0.2, d: 0.66, w: 7, a: C.violet, b: C.cyan },
      { k: 0.13, d: 0.72, w: 4.5, a: [190, 170, 255], b: C.cyan },
      { k: 0.085, d: 0.78, w: 2.6, a: C.cyan, b: C.violet }
    ].map((r) => Object.assign(r, { x: -1, y: -1, vx: 0, vy: 0, pts: [] })) : [];

    let energy = 0;
    const pixels = [];
    const sparks = [];
    const rings = [];

    if (fine) {
      moveHooks.push(() => {
        if (energy < 0.3 || pixels.length > 180) return;
        const n = Math.random() < energy ? (energy > 0.7 ? 3 : 1) : 0;
        for (let i = 0; i < n; i++) {
          const g = 7;
          const spread = 6 + energy * 26;
          pixels.push({
            x: Math.round((P.x + rand(-spread, spread)) / g) * g,
            y: Math.round((P.y + rand(-spread, spread)) / g) * g,
            s: Math.random() < 0.25 ? g * 2 - 1 : g - 1,
            life: 1,
            c: Math.random() < 0.06 ? C.blood : Math.random() < 0.5 ? C.violet : C.cyan
          });
        }
      });
    }

    window.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !fine || !motionOn()) return;
      const x = e.clientX;
      const y = e.clientY;
      const n = 14;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + rand(-0.18, 0.18);
        const pick = Math.random();
        sparks.push({
          x,
          y,
          ang,
          dist: rand(4, 10),
          v: rand(3.2, 6.8),
          len: rand(8, 22),
          life: 1,
          c: pick < 0.1 ? C.acid : pick < 0.2 ? C.blood : pick < 0.6 ? C.violet : pick < 0.85 ? C.cyan : C.bone,
          tri: Math.random() < 0.3,
          rot: rand(0, 6.28),
          spin: rand(-0.3, 0.3)
        });
      }
      rings.push({ x, y, r: 4, life: 1 });
      wake();
    }, { passive: true });

    const drawRibbon = (r) => {
      const p = r.pts;
      if (p.length < 3) return;
      for (let i = 1; i < p.length - 1; i++) {
        const t = i / (p.length - 1);
        const fade = 1 - t;
        const a0x = (p[i - 1].x + p[i].x) / 2;
        const a0y = (p[i - 1].y + p[i].y) / 2;
        const a1x = (p[i].x + p[i + 1].x) / 2;
        const a1y = (p[i].y + p[i + 1].y) / 2;
        ctx.beginPath();
        ctx.moveTo(a0x, a0y);
        ctx.quadraticCurveTo(p[i].x, p[i].y, a1x, a1y);
        ctx.strokeStyle = rgba(mix(r.a, r.b, t), fade * energy * 0.85);
        ctx.lineWidth = Math.max(0.4, r.w * fade * (0.45 + energy * 0.9));
        ctx.stroke();
      }
    };

    tasks.push((dt) => {
      const k = dt / 16.7;
      if (!motionOn()) {
        energy = 0;
        pixels.length = 0;
        sparks.length = 0;
        rings.length = 0;
      }
      const target = fine && P.on && motionOn() && root.classList.contains('has-cursor')
        ? clamp(0.1 + P.speed / 2.4, 0, 1) : 0;
      energy = lerp(energy, target, target > energy ? 0.25 : 0.06);
      P.speed *= Math.pow(0.88, k);
      if (energy < 0.004) energy = 0;
      if (cursorEl) cursorEl.style.setProperty('--ix-sp', energy.toFixed(3));

      const busy = energy > 0 || pixels.length || sparks.length || rings.length;
      ctx.clearRect(0, 0, W, H);
      if (!busy) {
        ribbons.forEach((r) => { r.pts.length = 0; r.x = -1; });
        return false;
      }

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      /* ribbons: three springs chasing the pointer, each leaving a tail */
      for (let j = 0; j < ribbons.length; j++) {
        const r = ribbons[j];
        if (r.x < 0) {
          r.x = P.x;
          r.y = P.y;
        }
        r.vx = (r.vx + (P.x - r.x) * r.k * k) * Math.pow(r.d, k);
        r.vy = (r.vy + (P.y - r.y) * r.k * k) * Math.pow(r.d, k);
        r.x += r.vx * k;
        r.y += r.vy * k;
        r.pts.unshift({ x: r.x, y: r.y });
        if (r.pts.length > N) r.pts.length = N;
        if (energy > 0) drawRibbon(r);
      }

      /* pixel trail */
      for (let i = pixels.length - 1; i >= 0; i--) {
        const px = pixels[i];
        px.life -= dt / 520;
        if (px.life <= 0) {
          pixels.splice(i, 1);
          continue;
        }
        ctx.fillStyle = rgba(px.c, px.life * 0.55);
        ctx.fillRect(px.x - px.s / 2, px.y - px.s / 2, px.s, px.s);
      }

      /* click sparks */
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt / 520;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        const e = 1 - s.life;
        s.dist += s.v * k * (1 - e * 0.7);
        const cx = Math.cos(s.ang);
        const cy = Math.sin(s.ang);
        const x0 = s.x + cx * s.dist;
        const y0 = s.y + cy * s.dist;
        if (s.tri) {
          s.rot += s.spin * k;
          const sz = 5 * s.life + 1;
          ctx.save();
          ctx.translate(x0, y0 + e * e * 18);
          ctx.rotate(s.rot);
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.8, sz * 0.7);
          ctx.lineTo(-sz * 0.6, sz * 0.4);
          ctx.closePath();
          ctx.fillStyle = rgba(s.c, s.life * 0.9);
          ctx.fill();
          ctx.restore();
        } else {
          const l = s.len * s.life;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + cx * l, y0 + cy * l);
          ctx.strokeStyle = rgba(s.c, s.life);
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i];
        g.life -= dt / 460;
        if (g.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        g.r += (46 - g.r) * 0.16 * k;
        ctx.strokeStyle = rgba(C.violet, g.life * 0.7);
        ctx.lineWidth = 1;
        ctx.strokeRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2);
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r * 0.7, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(C.cyan, g.life * 0.5);
        ctx.stroke();
      }

      ctx.globalCompositeOperation = 'source-over';
      return true;
    });
  }

  /* ================================================================
     2. SPOTLIGHT CARDS — doctrine cols + stats, glow bleeds to neighbours
     ================================================================ */
  if (fine && live) {
    const groups = [
      { wrap: $('.doc'), cards: $$('.doc__col'), reach: 240 },
      { wrap: $('.stats'), cards: $$('.stat'), reach: 200 }
    ].filter((g) => g.wrap && g.cards.length);

    groups.forEach((g) => {
      g.vis = false;
      g.cards.forEach((card) => {
        card.classList.add('ix-spotted');
        const spot = doc.createElement('span');
        spot.className = 'ix-spot';
        spot.setAttribute('aria-hidden', 'true');
        spot.innerHTML = '<i class="ix-spot__glare"></i>';
        card.insertBefore(spot, card.firstChild);
      });
      watch(g.wrap, (v) => { g.vis = v; if (v) dirty = true; wake(); });
    });

    let dirty = false;
    moveHooks.push(() => { dirty = true; });
    scrollHooks.push(() => { dirty = true; });

    tasks.push(() => {
      if (!dirty) return false;
      dirty = false;
      groups.forEach((g) => {
        if (!g.vis) return;
        g.cards.forEach((card) => {
          const r = card.getBoundingClientRect();
          const lx = P.x - r.left;
          const ly = P.y - r.top;
          const ox = Math.max(0, -lx, lx - r.width);
          const oy = Math.max(0, -ly, ly - r.height);
          const glow = P.on && motionOn() ? clamp(1 - Math.hypot(ox, oy) / g.reach, 0, 1) : 0;
          card.style.setProperty('--mx', `${lx.toFixed(0)}px`);
          card.style.setProperty('--my', `${ly.toFixed(0)}px`);
          card.style.setProperty('--ix-glow', glow.toFixed(3));
        });
      });
      return false;
    });
  }

  /* ================================================================
     3. MAGNETS — `translate` only, which composes with css transforms
     ================================================================ */
  if (fine && live) {
    const defs = [
      ['.nav__links a', 0.3, 34],
      ['.cue', 0.28, 70],
      ['.uplink__addr', 0.2, 90],
      ['.foot__row a', 0.32, 50],
      ['.index__go', 0.55, 70],
      ['.nav__brand', 0.18, 40],
      ['.signal-button', 0.22, 30],
      ['.artifact-explorer__link', 0.3, 50]
    ];
    const items = [];
    const seen = new WeakSet();
    /* some targets are mounted late by the page's own modules: look again */
    const collect = () => {
      defs.forEach(([sel, s, pad]) => {
        $$(sel).forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);
          const it = { el, s, pad, x: 0, y: 0, vis: false, on: false };
          el.classList.add('ix-mag');
          items.push(it);
          watch(el, (v) => { it.vis = v; }, '40px');
        });
      });
    };
    collect();
    window.addEventListener('load', collect);
    [800, 2000, 4500].forEach((t) => window.setTimeout(collect, t));
    offHooks.push(() => items.forEach((it) => {
      it.x = 0;
      it.y = 0;
      it.el.style.translate = '';
      it.el.classList.remove('ix-mag--on');
    }));

    tasks.push((dt) => {
      const k = 1 - Math.pow(0.8, dt / 16.7);
      let busy = false;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (!it.vis && !it.x && !it.y) continue;
        if (!it.el.isConnected) continue;
        let tx = 0;
        let ty = 0;
        if (P.on && it.vis && motionOn()) {
          const r = it.el.getBoundingClientRect();
          const cx = r.left + r.width / 2 - it.x;
          const cy = r.top + r.height / 2 - it.y;
          const dx = P.x - cx;
          const dy = P.y - cy;
          const reachX = r.width / 2 + it.pad;
          const reachY = r.height / 2 + it.pad;
          if (Math.abs(dx) < reachX && Math.abs(dy) < reachY) {
            tx = dx * it.s;
            ty = dy * it.s;
          }
        }
        const on = tx !== 0 || ty !== 0;
        if (on !== it.on) {
          it.on = on;
          it.el.classList.toggle('ix-mag--on', on);
        }
        it.x += (tx - it.x) * k;
        it.y += (ty - it.y) * k;
        if (Math.abs(tx - it.x) < 0.05 && Math.abs(ty - it.y) < 0.05) {
          it.x = tx;
          it.y = ty;
        } else busy = true;
        it.el.style.translate = it.x || it.y ? `${it.x.toFixed(2)}px ${it.y.toFixed(2)}px` : '';
      }
      return busy;
    });
  }

  /* ================================================================
     4. IMAGE TRAIL over the artifact index + PROXIMITY rows
     ================================================================ */
  const index = $('#work-index');
  const artifacts = $('#artifacts');
  if (index && artifacts && fine && live) {
    const srcs = $$('.index__row', index).map((r) => r.dataset.preview).filter(Boolean);
    srcs.forEach((s) => { const im = new Image(); im.src = s; });
    const ROWS = '.index__row, .artifact-explorer__row';
    /* the page may swap the plain index for its explorer; use whichever is shown */
    const liveRows = () => {
      const ex = $$('.artifact-explorer__row', artifacts);
      return ex.length ? ex : $$('.index__row', index);
    };
    const srcFor = (row) => {
      if (row.dataset.preview) return row.dataset.preview;
      const list = $$('.artifact-explorer__row', artifacts);
      return srcs[Math.max(0, list.indexOf(row)) % srcs.length];
    };

    const layer = doc.createElement('div');
    layer.className = 'ix-itrail';
    layer.setAttribute('aria-hidden', 'true');
    const pool = [];
    for (let i = 0; i < 12; i++) {
      const it = doc.createElement('div');
      it.className = 'ix-itrail__item';
      const im = doc.createElement('img');
      im.alt = '';
      im.decoding = 'async';
      it.appendChild(im);
      it.addEventListener('animationend', () => it.classList.remove('is-on'));
      layer.appendChild(it);
      pool.push(it);
    }
    doc.body.appendChild(layer);

    let lx = null;
    let ly = 0;
    let acc = 0;
    let z = 1;
    let pi = 0;
    let cyc = 0;
    moveHooks.push((e) => {
      const t = e.target;
      const row = t && t.closest ? t.closest(ROWS) : null;
      if (!row || !artifacts.contains(row) || !motionOn()) {
        lx = null;
        return;
      }
      if (lx === null) {
        lx = P.x;
        ly = P.y;
        return;
      }
      const dx = P.x - lx;
      const dy = P.y - ly;
      acc += Math.hypot(dx, dy);
      lx = P.x;
      ly = P.y;
      if (acc < 70 || !srcs.length) return;
      acc = 0;
      const it = pool[pi++ % pool.length];
      const im = it.firstChild;
      const src = Math.random() < 0.7 ? srcFor(row) : srcs[cyc++ % srcs.length];
      if (src && im.getAttribute('src') !== src) im.src = src;
      it.classList.remove('is-on');
      it.style.left = `${P.x}px`;
      it.style.top = `${P.y}px`;
      it.style.zIndex = String(++z);
      it.style.setProperty('--r', `${rand(-14, 14).toFixed(1)}deg`);
      it.style.setProperty('--dx', `${(-dx * 2).toFixed(0)}px`);
      it.style.setProperty('--dy', `${(-dy * 2 + 40).toFixed(0)}px`);
      it.style.setProperty('--w', `${rand(96, 150).toFixed(0)}px`);
      it.classList.toggle('is-mosh', Math.random() < 0.35);
      void it.offsetWidth;
      it.classList.add('is-on');
    });

    /* proximity: rows swell and brighten with cursor distance */
    let near = false;
    let pdirty = false;
    watch(artifacts, (v) => { near = v; if (v) pdirty = true; }, '200px');
    moveHooks.push(() => { if (near) pdirty = true; });
    scrollHooks.push(() => { if (near) pdirty = true; });
    const prox = new Map();
    tasks.push((dt) => {
      if (!pdirty && !prox.size) return false;
      const rows = near ? liveRows() : [];
      let busy = false;
      const k = 1 - Math.pow(0.82, dt / 16.7);
      const box = rows.length ? (rows[0].closest('ul, .index') || rows[0]).getBoundingClientRect() : null;
      const inBand = box && P.on && motionOn() && P.x > box.left - 60 && P.x < box.right + 60;
      rows.forEach((row) => { if (!prox.has(row)) prox.set(row, 0); });
      prox.forEach((cur, row) => {
        let target = 0;
        if (inBand && row.isConnected) {
          const r = row.getBoundingClientRect();
          const d = Math.abs(P.y - (r.top + r.height / 2));
          target = clamp(1 - d / 230, 0, 1);
          target *= target;
        }
        let v = cur + (target - cur) * k;
        if (Math.abs(v - target) < 0.002) v = target;
        else busy = true;
        row.style.setProperty('--ix-prox', v.toFixed(3));
        if (v === 0 && target === 0) prox.delete(row);
        else prox.set(row, v);
      });
      const keep = busy || pdirty;
      pdirty = false;
      return keep;
    });
  }

  /* ================================================================
     5. DOT FIELD — doctrine backdrop: dots flee, lines point at you
     ================================================================ */
  const doctrine = $('#doctrine');
  if (doctrine && doctrine.getBoundingClientRect) {
    const cv = doc.createElement('canvas');
    cv.className = 'ix-field';
    cv.setAttribute('aria-hidden', 'true');
    doctrine.insertBefore(cv, doctrine.firstChild);
    doctrine.classList.add('ix-has-field');
    const ctx = cv.getContext('2d');
    const GAP = 26;
    let W = 0;
    let H = 0;
    let cols = 0;
    let n = 0;
    let bx;
    let by;
    let ox;
    let oy;
    let vx;
    let vy;
    let heat;
    let vis = false;
    let still = false;
    const shocks = [];

    const build = () => {
      const d = capDPR();
      W = doctrine.clientWidth;
      H = doctrine.clientHeight;
      cv.width = Math.max(1, Math.round(W * d));
      cv.height = Math.max(1, Math.round(H * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
      cols = Math.ceil(W / GAP) + 1;
      const rowsN = Math.ceil(H / GAP) + 1;
      n = cols * rowsN;
      bx = new Float32Array(n);
      by = new Float32Array(n);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      heat = new Float32Array(n);
      const offX = (W - (cols - 1) * GAP) / 2;
      for (let i = 0; i < n; i++) {
        bx[i] = offX + (i % cols) * GAP;
        by[i] = Math.floor(i / cols) * GAP + GAP / 2;
      }
      still = false;
      render(16.7, performance.now(), true);
    };

    const render = (dt, now, force) => {
      const r = cv.getBoundingClientRect();
      const px = P.x - r.left;
      const py = P.y - r.top;
      const inside = motionOn() && P.on && px > -80 && px < W + 80 && py > -80 && py < H + 80;
      const sv = motionOn() ? scrollVel() : 0;
      const k = dt / 16.7;
      const R = 150 + Math.min(1, P.speed / 2) * 70;
      const R2 = R * R;
      const damp = Math.pow(0.8, k);
      let motion = 0;

      for (let s = shocks.length - 1; s >= 0; s--) {
        shocks[s].r += 9 * k;
        shocks[s].life -= dt / 900;
        if (shocks[s].life <= 0) shocks.splice(s, 1);
      }

      if (motionOn() || shocks.length) {
        for (let i = 0; i < n; i++) {
          const x = bx[i] + ox[i];
          const y = by[i] + oy[i];
          let fx = -ox[i] * 0.05;
          let fy = (sv * 16 * Math.sin(bx[i] * 0.009 + now * 0.002) - oy[i]) * 0.05;
          let h = heat[i] * Math.pow(0.93, k);
          if (inside) {
            const dx = x - px;
            const dy = y - py;
            const d2 = dx * dx + dy * dy;
            if (d2 < R2 && d2 > 0.01) {
              const d = Math.sqrt(d2);
              const f = (1 - d / R);
              const push = f * f * 4.2;
              fx += (dx / d) * push;
              fy += (dy / d) * push;
              if (f > h) h = f;
            }
          }
          for (let s = 0; s < shocks.length; s++) {
            const sh = shocks[s];
            const dx = x - sh.x;
            const dy = y - sh.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            const band = 1 - Math.abs(d - sh.r) / 40;
            if (band > 0) {
              fx += (dx / d) * band * 5 * sh.life;
              fy += (dy / d) * band * 5 * sh.life;
              if (band * sh.life > h) h = band * sh.life;
            }
          }
          vx[i] = (vx[i] + fx * k) * damp;
          vy[i] = (vy[i] + fy * k) * damp;
          ox[i] += vx[i] * k;
          oy[i] += vy[i] * k;
          heat[i] = h < 0.01 ? 0 : h;
          motion += Math.abs(vx[i]) + Math.abs(vy[i]) + h;
        }
      }

      if (!force && still && motion < 0.5 && !inside) return false;
      still = motion < 0.5 && !inside && !shocks.length && Math.abs(sv) < 0.01;

      ctx.clearRect(0, 0, W, H);
      /* cold dots in one path */
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (heat[i] > 0.04) continue;
        ctx.rect(bx[i] + ox[i] - 0.75, by[i] + oy[i] - 0.75, 1.5, 1.5);
      }
      ctx.fillStyle = 'rgba(236,231,221,0.15)';
      ctx.fill();

      /* hot dots in four heat buckets, each with a needle aimed at the cursor */
      for (let b = 0; b < 4; b++) {
        const lo = 0.04 + b * 0.24;
        const hi = lo + 0.24;
        const c = mix(C.violet, C.cyan, b / 3);
        ctx.beginPath();
        const lines = new Path2D();
        let any = false;
        for (let i = 0; i < n; i++) {
          const h = heat[i];
          if (h <= lo || (b < 3 && h > hi)) continue;
          any = true;
          const x = bx[i] + ox[i];
          const y = by[i] + oy[i];
          const s = 1.5 + h * 2;
          ctx.rect(x - s / 2, y - s / 2, s, s);
          if (inside) {
            const a = Math.atan2(py - y, px - x);
            const l = 3 + h * 9;
            lines.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
            lines.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          }
        }
        if (!any) continue;
        ctx.fillStyle = rgba(c, 0.35 + b * 0.18);
        ctx.fill();
        ctx.strokeStyle = rgba(c, 0.12 + b * 0.1);
        ctx.lineWidth = 1;
        ctx.stroke(lines);
      }
      return !still;
    };

    if (live) {
      watch(doctrine, (v) => { vis = v; if (v) { still = false; wake(); } }, '80px');
      tasks.push((dt, now) => (vis && motionOn() ? render(dt, now, false) : false));
      window.addEventListener('pointerdown', (e) => {
        if (!vis || !motionOn()) return;
        const r = cv.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        if (x < 0 || y < 0 || x > W || y > H) return;
        shocks.push({ x, y, r: 0, life: 1 });
        still = false;
        wake();
      }, { passive: true });
      moveHooks.push(() => { if (vis) still = false; });
      scrollHooks.push(() => { if (vis) still = false; });
    }
    if ('ResizeObserver' in window) new ResizeObserver(build).observe(doctrine);
    else window.addEventListener('resize', build);
    build();
  }

  /* ================================================================
     6. LETTER GLITCH — terminal rain behind the uplink
     ================================================================ */
  const uplink = $('#uplink');
  if (uplink) {
    const cv = doc.createElement('canvas');
    cv.className = 'ix-glyph';
    cv.setAttribute('aria-hidden', 'true');
    uplink.insertBefore(cv, uplink.firstChild);
    uplink.classList.add('ix-has-glyph');
    const ctx = cv.getContext('2d');
    const CW = 11;
    const CH = 17;
    const GLYPHS = '01<>/\\[]{}#*+=-_:;.~^!?$%&abcdefxyz▓▒░█▚▞◈✳⇄ΣΨΔλ';
    const PAL = [
      [C.violet, 0.34],
      [C.violet, 0.2],
      [C.cyan, 0.24],
      [C.bone, 0.14],
      [C.bone, 0.08],
      [C.blood, 0.32],
      [C.acid, 0.26]
    ];
    const palPick = () => {
      const q = Math.random();
      return q < 0.3 ? 0 : q < 0.5 ? 1 : q < 0.66 ? 2 : q < 0.8 ? 3 : q < 0.96 ? 4 : q < 0.985 ? 5 : 6;
    };
    let W = 0;
    let H = 0;
    let cols = 0;
    let rowsN = 0;
    let n = 0;
    let ch;
    let col;
    let heat;
    const hot = new Set();
    let vis = false;
    let acc = 0;

    const font = `10px ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace`;
    const cell = (i) => {
      const x = (i % cols) * CW;
      const y = Math.floor(i / cols) * CH;
      ctx.clearRect(x, y, CW, CH);
      const h = heat[i];
      if (h > 0.02) {
        ctx.fillStyle = rgba(mix(C.violet, h > 0.6 ? C.bone : C.cyan, h), 0.3 + h * 0.7);
      } else {
        const p = PAL[col[i]];
        ctx.fillStyle = rgba(p[0], p[1]);
      }
      ctx.fillText(GLYPHS[ch[i]], x + 2, y + CH * 0.72);
    };

    const build = () => {
      const d = capDPR();
      W = uplink.clientWidth;
      H = uplink.clientHeight;
      cv.width = Math.max(1, Math.round(W * d));
      cv.height = Math.max(1, Math.round(H * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
      cols = Math.ceil(W / CW);
      rowsN = Math.ceil(H / CH);
      n = cols * rowsN;
      ch = new Uint8Array(n);
      col = new Uint8Array(n);
      heat = new Float32Array(n);
      hot.clear();
      ctx.font = font;
      for (let i = 0; i < n; i++) {
        ch[i] = (Math.random() * GLYPHS.length) | 0;
        col[i] = palPick();
        cell(i);
      }
    };

    const step = (dt) => {
      if (!n) return false;
      ctx.font = font;
      acc += dt;
      if (acc > 48) {
        acc = 0;
        const sv = Math.abs(scrollVel());
        const m = Math.ceil(n * (0.012 + sv * 0.04));
        for (let j = 0; j < m; j++) {
          const i = (Math.random() * n) | 0;
          ch[i] = (Math.random() * GLYPHS.length) | 0;
          col[i] = palPick();
          if (!hot.has(i)) cell(i);
        }
      }

      if (P.on && fine) {
        const r = cv.getBoundingClientRect();
        const px = P.x - r.left;
        const py = P.y - r.top;
        const RAD = 120;
        if (px > -RAD && py > -RAD && px < W + RAD && py < H + RAD) {
          const c0 = Math.max(0, Math.floor((px - RAD) / CW));
          const c1 = Math.min(cols - 1, Math.floor((px + RAD) / CW));
          const r0 = Math.max(0, Math.floor((py - RAD) / CH));
          const r1 = Math.min(rowsN - 1, Math.floor((py + RAD) / CH));
          for (let yy = r0; yy <= r1; yy++) {
            for (let xx = c0; xx <= c1; xx++) {
              const dx = xx * CW + CW / 2 - px;
              const dy = yy * CH + CH / 2 - py;
              const f = 1 - Math.sqrt(dx * dx + dy * dy) / RAD;
              if (f <= 0) continue;
              const i = yy * cols + xx;
              if (f * f > heat[i]) heat[i] = f * f;
              hot.add(i);
            }
          }
        }
      }

      const k = Math.pow(0.9, dt / 16.7);
      hot.forEach((i) => {
        if (Math.random() < heat[i] * 0.45) ch[i] = (Math.random() * GLYPHS.length) | 0;
        heat[i] *= k;
        if (heat[i] < 0.02) {
          heat[i] = 0;
          hot.delete(i);
        }
        cell(i);
      });
      return true;
    };

    if ('ResizeObserver' in window) new ResizeObserver(build).observe(uplink);
    else window.addEventListener('resize', build);
    build();
    if (live) {
      watch(uplink, (v) => { vis = v; if (v) wake(); }, '60px');
      tasks.push((dt) => (vis && motionOn() ? step(dt) : false));
    }
  }

  /* ================================================================
     7. TAGS — elastic pop + pixel dissolve, neighbours flinch
     ================================================================ */
  if (fine && live) {
    $$('.tags, .tx__tags').forEach((list) => {
      const lis = Array.from(list.children);
      lis.forEach((li, i) => {
        li.classList.add('ix-tag');
        li.addEventListener('pointerenter', () => {
          if (!motionOn()) return;
          li.classList.remove('ix-pop');
          void li.offsetWidth;
          li.classList.add('ix-pop');
          li.style.setProperty('--ix-j', `${rand(-6, 6).toFixed(1)}deg`);
          lis.forEach((o, j) => {
            const d = j - i;
            if (!d || o.offsetTop !== li.offsetTop) {
              if (d) o.style.translate = '';
              return;
            }
            const f = Math.max(0, 3 - Math.abs(d)) * Math.sign(d);
            o.style.translate = f ? `${f * 2.5}px 0` : '';
          });
        });
        li.addEventListener('animationend', () => li.classList.remove('ix-pop'));
      });
      list.addEventListener('pointerleave', () => lis.forEach((o) => { o.style.translate = ''; }));
    });
  }

  /* ================================================================
     8. SECTION HUD — tick marks + names on the existing rail
     ================================================================ */
  const rail = $('.rail');
  const SECTIONS = [
    ['transmission', '01'],
    ['artifacts', '02'],
    ['phantasm', '03'],
    ['doctrine', '04'],
    ['uplink', '05']
  ].map(([id, no]) => ({ id, no, el: doc.getElementById(id) })).filter((s) => s.el);

  if (rail && SECTIONS.length) {
    rail.classList.add('ix-rail');
    const hud = doc.createElement('div');
    hud.className = 'ix-hud';
    const ticks = doc.createElement('span');
    ticks.className = 'ix-hud__ticks';
    hud.appendChild(ticks);
    const head = doc.createElement('span');
    head.className = 'ix-hud__head';
    hud.appendChild(head);

    SECTIONS.forEach((s) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'ix-hud__mark';
      b.tabIndex = -1;
      b.innerHTML = `<span class="ix-hud__tick"></span><span class="ix-hud__lbl"><b>${s.no}</b><span class="ix-hud__name">${s.id}</span></span>`;
      b.addEventListener('click', () => {
        const top = s.el.getBoundingClientRect().top + window.scrollY - 64;
        window.scrollTo({ top, behavior: motionOn() ? 'smooth' : 'auto' });
      });
      s.btn = b;
      hud.appendChild(b);
    });
    rail.appendChild(hud);

    let max = 1;
    const layout = () => {
      max = Math.max(1, root.scrollHeight - window.innerHeight);
      SECTIONS.forEach((s) => {
        s.top = s.el.getBoundingClientRect().top + window.scrollY;
        s.btn.style.top = `${(clamp((s.top - 64) / max, 0, 1) * 100).toFixed(2)}%`;
      });
      update();
    };
    let active = null;
    const update = () => {
      const y = window.scrollY;
      const probe = y + window.innerHeight * 0.45;
      let cur = null;
      SECTIONS.forEach((s) => { if (s.top <= probe) cur = s; });
      head.style.top = `${(clamp(y / max, 0, 1) * 100).toFixed(2)}%`;
      if (cur !== active) {
        if (active) active.btn.classList.remove('is-active');
        if (cur) {
          cur.btn.classList.add('is-active');
          cur.btn.classList.remove('is-ping');
          void cur.btn.offsetWidth;
          cur.btn.classList.add('is-ping');
        }
        active = cur;
      }
      SECTIONS.forEach((s) => s.btn.classList.toggle('is-past', s.top <= probe && s !== cur));
    };
    let hudQueued = false;
    scrollHooks.push(() => {
      if (hudQueued) return;
      hudQueued = true;
      window.requestAnimationFrame(() => { hudQueued = false; update(); });
    });
    window.addEventListener('resize', layout, { passive: true });
    window.addEventListener('load', layout);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(doc.body);
    layout();
  }

  FX.interact = { wake };
  wake();
})();
