/* ============================================================
   toys — six small, section-specific interactions
   stat counters · tag constellation · tape scrub ·
   doctrine overclock · image develop · uplink charge

   Classic deferred IIFE. No imports, no dependencies.
   Motion is gated by html[data-motion] plus the
   'portfolio:motion' event from main.js. Content is complete
   without this file: every effect is an additive class,
   variable, filter or playback-rate change.
   ============================================================ */

(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = root.dataset.motion === 'reduced' ||
    (root.dataset.motion == null && motionQuery.matches);

  /* every section registers a reaction to the motion contract */
  const motionHooks = [];
  const onMotion = (isReduced) => {
    reduced = isReduced;
    motionHooks.forEach((fn) => fn(isReduced));
  };
  window.addEventListener('portfolio:motion', (event) => {
    const next = event.detail && typeof event.detail.reduced === 'boolean'
      ? event.detail.reduced
      : motionQuery.matches;
    onMotion(next);
  });
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', (event) => {
      /* main.js owns the dataset; only react here when it is absent */
      if (root.dataset.motion == null) onMotion(event.matches);
    });
  }

  /* ================================================================
     1. STAT COUNTERS
     [data-count] + optional data-prefix / data-suffix. One shared
     rAF, 900ms ease-out, exact authored text restored at the end.
     ================================================================ */
  const counters = [];
  const counterByEl = new Map();
  let countRaf = 0;

  const finishCounter = (counter) => {
    counter.running = false;
    counter.done = true;
    counter.el.textContent = counter.final;
  };

  const countFrame = (now) => {
    countRaf = 0;
    let active = false;
    counters.forEach((counter) => {
      if (!counter.running) return;
      const t = Math.min(1, (now - counter.start) / 900);
      const eased = 1 - Math.pow(1 - t, 3);
      if (t >= 1) {
        finishCounter(counter);
      } else {
        counter.el.textContent =
          counter.prefix + Math.round(eased * counter.target) + counter.suffix;
        active = true;
      }
    });
    if (active) countRaf = window.requestAnimationFrame(countFrame);
  };

  const startCounter = (counter) => {
    if (counter.done || counter.running) return;
    if (reduced) {
      finishCounter(counter);
      return;
    }
    counter.running = true;
    counter.start = performance.now();
    counter.el.textContent = counter.prefix + '0' + counter.suffix;
    if (!countRaf) countRaf = window.requestAnimationFrame(countFrame);
  };

  const stopCounter = (counter) => {
    if (counter.running) finishCounter(counter);
  };

  $$('.stats [data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count);
    if (!Number.isFinite(target)) return;
    const counter = {
      el,
      target,
      prefix: el.dataset.prefix || '',
      suffix: el.dataset.suffix || '',
      final: el.textContent,
      start: 0,
      running: false,
      done: false,
      started: false
    };
    counters.push(counter);
    counterByEl.set(el, counter);
  });

  if (counters.length) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const counter = counterByEl.get(entry.target);
          if (!counter) return;
          if (entry.isIntersecting) {
            if (!counter.started) {
              counter.started = true;
              startCounter(counter);
            }
          } else {
            stopCounter(counter);
          }
        });
      }, { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });
      counters.forEach((counter) => io.observe(counter.el));
    } else {
      counters.forEach(startCounter);
    }
  }

  motionHooks.push((isReduced) => {
    if (!isReduced) return;
    if (countRaf) {
      window.cancelAnimationFrame(countRaf);
      countRaf = 0;
    }
    counters.forEach(stopCounter);
  });

  /* ================================================================
     2. TAG CONSTELLATION
     Hover/focus a tag to light every tag with the same text and dim
     its neighbours. Click locks the text, Escape clears. Classes
     only: no content is hidden, no list semantics change.
     ================================================================ */
  const tagLists = $$('.tags, .tx__tags');
  const tags = [];
  let previewTag = null;
  let lockedTag = null;

  tagLists.forEach((list) => {
    Array.from(list.children).forEach((li) => {
      if (li.tagName !== 'LI') return;
      li.classList.add('toy-tag');
      tags.push({ el: li, list, key: norm(li.textContent) });
    });
  });

  const paintTags = () => {
    const active = previewTag || lockedTag;
    tags.forEach((tag) => {
      const match = !!active && tag.key === active;
      tag.el.classList.toggle('toy-tag-match', match);
      tag.el.classList.toggle('toy-tag-dim', !!active && tag.key !== active);
      tag.el.classList.toggle('toy-tag-locked', !!lockedTag && tag.key === lockedTag);
    });
  };

  tags.forEach((tag) => {
    tag.el.addEventListener('pointerenter', () => {
      previewTag = tag.key;
      paintTags();
    });
    tag.el.addEventListener('click', () => {
      lockedTag = lockedTag === tag.key ? null : tag.key;
      paintTags();
    });
  });

  tagLists.forEach((list) => {
    list.addEventListener('pointerleave', () => {
      previewTag = null;
      paintTags();
    });
    list.addEventListener('focusin', (event) => {
      const li = event.target.closest && event.target.closest('li');
      if (!li || !list.contains(li)) return;
      const tag = tags.find((entry) => entry.el === li);
      if (!tag) return;
      previewTag = tag.key;
      paintTags();
    });
    list.addEventListener('focusout', (event) => {
      if (event.relatedTarget && list.contains(event.relatedTarget)) return;
      previewTag = null;
      paintTags();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !lockedTag) return;
    if (event.target instanceof Element
      && event.target.closest('dialog[open], input, textarea, select, [contenteditable]')) return;
    lockedTag = null;
    paintTags();
  });

  motionHooks.push((isReduced) => {
    if (!isReduced) return;
    previewTag = null;
    paintTags();
  });

  /* ================================================================
     3. TAPE SCRUB
     Hover slows .ticker / .foot__marquee; drag pauses and offsets
     with the individual translate property; release eases home.
     Double-click reverses for 8s. Wheel is never touched.
     ================================================================ */
  const tapes = [];
  let easeRaf = 0;
  let easeLast = 0;

  const findAnim = (tape) => {
    if (tape.anim) return tape.anim;
    if (typeof tape.track.getAnimations !== 'function') return null;
    const anims = tape.track.getAnimations();
    tape.anim = anims.find((anim) => anim.animationName === 'slide') || anims[0] || null;
    return tape.anim;
  };

  const applyRate = (tape) => {
    const anim = findAnim(tape);
    if (!anim) return;
    const rate = reduced ? 1 : tape.dragging ? 0 : tape.reversing ? 1 : tape.hovering ? 0.25 : 1;
    if (anim.playbackRate !== rate) anim.playbackRate = rate;
    const direction = !reduced && tape.reversing ? 'reverse' : '';
    if (tape.track.style.animationDirection !== direction) {
      tape.track.style.animationDirection = direction;
    }
  };

  const setOffset = (tape, value) => {
    tape.offset = value;
    tape.track.style.translate = Math.abs(value) < 0.05 ? '' : value.toFixed(1) + 'px 0';
  };

  const easeTapes = (now) => {
    easeRaf = 0;
    const dt = easeLast ? Math.min(64, now - easeLast) : 16.7;
    easeLast = now;
    let active = false;
    tapes.forEach((tape) => {
      if (!tape.easing) return;
      tape.offset *= Math.exp(-dt / 90);
      if (Math.abs(tape.offset) < 0.5) {
        tape.easing = false;
        setOffset(tape, 0);
        applyRate(tape);
      } else {
        setOffset(tape, tape.offset);
        active = true;
      }
    });
    if (active) easeRaf = window.requestAnimationFrame(easeTapes);
    else easeLast = 0;
  };

  const startEase = (tape) => {
    tape.easing = true;
    if (!easeRaf) {
      easeLast = 0;
      easeRaf = window.requestAnimationFrame(easeTapes);
    }
  };

  const endDrag = (tape) => {
    if (!tape.dragging) return;
    tape.dragging = false;
    if (tape.pointerId != null) {
      try {
        if (tape.wrap.hasPointerCapture(tape.pointerId)) {
          tape.wrap.releasePointerCapture(tape.pointerId);
        }
      } catch { /* capture already gone */ }
    }
    tape.pointerId = null;
    tape.wrap.classList.remove('toy-tape--dragging');
    if (reduced) {
      tape.easing = false;
      setOffset(tape, 0);
      applyRate(tape);
    } else {
      startEase(tape);
    }
  };

  $$('.ticker, .foot__marquee').forEach((wrap) => {
    const track = wrap.querySelector('.ticker__track, .foot__track');
    if (!track) return;
    wrap.classList.add('toy-tape');
    const tape = {
      wrap,
      track,
      anim: null,
      hovering: false,
      dragging: false,
      reversing: false,
      easing: false,
      pointerId: null,
      startX: 0,
      startOffset: 0,
      max: 0,
      offset: 0,
      reverseTimer: 0
    };
    tapes.push(tape);

    wrap.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      tape.hovering = true;
      applyRate(tape);
    });

    wrap.addEventListener('pointerleave', () => {
      tape.hovering = false;
      if (!tape.dragging) applyRate(tape);
    });

    wrap.addEventListener('pointerdown', (event) => {
      if (reduced || (event.pointerType === 'mouse' && event.button !== 0)) return;
      tape.dragging = true;
      tape.easing = false;
      tape.pointerId = event.pointerId;
      tape.startX = event.clientX;
      tape.startOffset = tape.offset;
      tape.max = wrap.clientWidth || 1; /* one layout read per gesture */
      try { wrap.setPointerCapture(event.pointerId); } catch { /* unsupported */ }
      wrap.classList.add('toy-tape--dragging');
      applyRate(tape);
    });

    wrap.addEventListener('pointermove', (event) => {
      if (!tape.dragging || event.pointerId !== tape.pointerId) return;
      const next = clamp(tape.startOffset + (event.clientX - tape.startX), -tape.max, tape.max);
      setOffset(tape, next);
    });

    wrap.addEventListener('pointerup', (event) => {
      if (event.pointerId === tape.pointerId) endDrag(tape);
    });
    wrap.addEventListener('pointercancel', (event) => {
      if (event.pointerId === tape.pointerId) endDrag(tape);
    });
    wrap.addEventListener('lostpointercapture', () => {
      if (tape.dragging) endDrag(tape);
    });

    wrap.addEventListener('dblclick', () => {
      if (reduced) return;
      tape.reversing = true;
      window.clearTimeout(tape.reverseTimer);
      applyRate(tape);
      tape.reverseTimer = window.setTimeout(() => {
        tape.reversing = false;
        applyRate(tape);
      }, 8000);
    });
  });

  motionHooks.push((isReduced) => {
    tapes.forEach((tape) => {
      window.clearTimeout(tape.reverseTimer);
      tape.reverseTimer = 0;
      tape.reversing = false;
      tape.hovering = false;
      if (isReduced) {
        if (tape.dragging) endDrag(tape);
        tape.easing = false;
        setOffset(tape, 0);
      }
      applyRate(tape);
    });
    if (isReduced && easeRaf) {
      window.cancelAnimationFrame(easeRaf);
      easeRaf = 0;
      easeLast = 0;
    }
  });

  /* ================================================================
     4. DOCTRINE OVERCLOCK
     Click / Enter toggles a 2.5s overclock. The ghost number is a
     pseudo-element fed by --toy-ghost (never text in .doc__n).
     No tabindex or role is added.
     ================================================================ */
  const doctrine = $('.doc');
  if (doctrine) {
    doctrine.classList.add('toy-doc');
    $$('.doc__col', doctrine).forEach((col, index) => {
      col.style.setProperty('--toy-ghost', '"' + String(index + 1).padStart(2, '0') + '"');
      let timer = 0;
      const toggle = () => {
        if (col.classList.contains('toy-overclock')) {
          col.classList.remove('toy-overclock');
          window.clearTimeout(timer);
          return;
        }
        col.classList.add('toy-overclock');
        window.clearTimeout(timer);
        timer = window.setTimeout(() => col.classList.remove('toy-overclock'), 2500);
      };
      col.addEventListener('click', (event) => {
        if (event.target.closest('a, button, input, textarea, select')) return;
        toggle();
      });
      col.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        if (event.target.closest('a, button, input, textarea, select')) return;
        event.preventDefault();
        toggle();
      });
    });
  }

  /* ================================================================
     5. IMAGE DEVELOP
     Hover / focus-within restores colour and runs a scan sweep.
     The image keeps its own transform (scroll-cinema / decay own it).
     ================================================================ */
  $$('.case__media, .pair figure').forEach((figure) => {
    figure.classList.add('toy-develop');
    const scan = document.createElement('span');
    scan.className = 'toy-scan';
    scan.setAttribute('aria-hidden', 'true');
    const cap = figure.querySelector(':scope > .cap');
    if (cap) figure.insertBefore(scan, cap);
    else figure.appendChild(scan);
  });

  /* ================================================================
     6. UPLINK CHARGE
     Pointer proximity charges --toy-charge on .uplink__sigil and
     #uplink (the ::after halo reads it). Filter/opacity only: the
     sigil's translate/scale belong to scroll-experience.
     ================================================================ */
  const uplink = $('#uplink');
  const sigil = uplink ? $('.uplink__sigil', uplink) : null;
  if (uplink && sigil) {
    uplink.classList.add('toy-uplink');
    let rect = null;
    let lastCharge = -1;

    const writeCharge = (charge) => {
      if (Math.abs(charge - lastCharge) < 0.015) return;
      lastCharge = charge;
      const value = charge.toFixed(3);
      sigil.style.setProperty('--toy-charge', value);
      uplink.style.setProperty('--toy-charge', value);
    };

    const clearCharge = () => {
      lastCharge = -1;
      writeCharge(0);
    };

    uplink.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch' || reduced) return;
      rect = sigil.getBoundingClientRect();
    });

    uplink.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch' || reduced) return;
      if (!rect) rect = sigil.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const distance = Math.hypot(event.clientX - cx, event.clientY - cy);
      const radius = Math.max(rect.width, 420) * 1.1;
      let charge = clamp(1 - distance / radius, 0, 1);
      charge = charge * charge * (3 - 2 * charge);
      writeCharge(charge);
    });

    uplink.addEventListener('pointerleave', clearCharge);
    window.addEventListener('scroll', () => { rect = null; }, { passive: true });
    window.addEventListener('resize', () => { rect = null; }, { passive: true });

    motionHooks.push((isReduced) => {
      if (isReduced) clearCharge();
      rect = null;
    });
  }

  /* ================================================================
     shared housekeeping
     ================================================================ */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (countRaf) {
      window.cancelAnimationFrame(countRaf);
      countRaf = 0;
    }
    counters.forEach(stopCounter);
    if (easeRaf) {
      window.cancelAnimationFrame(easeRaf);
      easeRaf = 0;
      easeLast = 0;
    }
    tapes.forEach((tape) => {
      if (tape.dragging) {
        tape.dragging = false;
        tape.pointerId = null;
        tape.wrap.classList.remove('toy-tape--dragging');
      }
      if (!tape.easing) return;
      tape.easing = false;
      setOffset(tape, 0);
      applyRate(tape);
    });
  });
})();
