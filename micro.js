/* ============================================================
   micro — universal micro-interactions
   press feedback, activation ink, cursor labels, focus anchoring.
   Decoration only: no copy, layout, tabindex or ARIA is touched.
   Event-driven, delegated, passive. No frame loop.
   ============================================================ */

(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => systemMotion.matches || root.dataset.motion === 'reduced';

  const PRESSABLE = 'a, button, [role="button"], summary, label[for]';
  const NATIVE = 'dialog, input, textarea, select, #mosh-wrap, [contenteditable]';

  /* ---------------- 1. press feedback ---------------- */
  let pressed = null;
  let pressedCleanup = null;

  const releasePress = () => {
    if (!pressed) return;
    pressed.classList.remove('micro-press');
    if (pressedCleanup) pressedCleanup();
    pressed = null;
    pressedCleanup = null;
  };

  doc.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || reduced()) return;
    const target = event.target instanceof Element ? event.target.closest(PRESSABLE) : null;
    if (!target || target.matches(':disabled, [aria-disabled="true"]')) return;
    releasePress();
    pressed = target;
    target.classList.add('micro-press');
    const onLeave = () => releasePress();
    target.addEventListener('pointerleave', onLeave, { passive: true });
    pressedCleanup = () => target.removeEventListener('pointerleave', onLeave);
  }, { passive: true });

  doc.addEventListener('pointerup', releasePress, { passive: true });
  doc.addEventListener('pointercancel', releasePress, { passive: true });

  /* ---------------- 2. activation ink ---------------- */
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  doc.addEventListener('click', (event) => {
    if (reduced()) return;
    const target = event.target instanceof Element ? event.target.closest(PRESSABLE) : null;
    if (!target || target.matches(':disabled, [aria-disabled="true"]')) return;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const keyboard = event.detail === 0;
    const x = clamp(keyboard ? rect.width / 2 : event.clientX - rect.left, 0, rect.width);
    const y = clamp(keyboard ? rect.height / 2 : event.clientY - rect.top, 0, rect.height);
    const radius = Math.max(
      Math.hypot(x, y),
      Math.hypot(rect.width - x, y),
      Math.hypot(x, rect.height - y),
      Math.hypot(rect.width - x, rect.height - y)
    );

    target.style.setProperty('--micro-x', x.toFixed(1) + 'px');
    target.style.setProperty('--micro-y', y.toFixed(1) + 'px');
    target.style.setProperty('--micro-r', (radius * 2).toFixed(1) + 'px');
    target.classList.remove('micro-ink');
    void target.offsetWidth;
    target.classList.add('micro-ink');
  }, { passive: true });

  doc.addEventListener('animationend', (event) => {
    if (event.animationName !== 'micro-ink-wipe') return;
    if (event.target instanceof Element) event.target.classList.remove('micro-ink');
  });

  /* ---------------- 3. cursor labels ---------------- */
  const cursor = doc.querySelector('.cursor');
  const cursorLabel = cursor ? cursor.querySelector('.cursor__label') : null;
  let labelHost = null;

  const clearLabel = () => {
    labelHost = null;
    if (!cursor) return;
    cursor.removeAttribute('data-micro-label');
    if (cursorLabel) cursorLabel.textContent = '';
  };

  const showLabel = (host, label) => {
    if (!cursor || !cursorLabel) return;
    labelHost = host;
    cursor.setAttribute('data-micro-label', label);
    cursorLabel.textContent = label;
  };

  const SPECIFIC = [
    ['.index__row', 'view'],
    ['.case__media', 'inspect'],
    ['.pair figure', 'inspect'],
    ['.uplink__mail', 'mail'],
    ['.uplink__addr', 'mail'],
    ['.tags li', 'tag'],
    ['.tx__tags li', 'tag'],
    ['.stat', 'data']
  ];

  const resolveLabel = (target) => {
    const nav = target.closest('.nav__links a');
    if (nav) {
      const id = (nav.getAttribute('href') || '').replace(/^#/, '');
      const section = id ? doc.getElementById(id) : null;
      const name = section && section.querySelector('.label');
      return { host: nav, label: (name && name.textContent.trim()) || id || 'jump' };
    }
    for (let i = 0; i < SPECIFIC.length; i++) {
      const host = target.closest(SPECIFIC[i][0]);
      if (host) return { host, label: SPECIFIC[i][1] };
    }
    const link = target.closest('a[href], [role="link"]');
    if (link) return { host: link, label: 'open' };
    const control = target.closest('button, [role="button"], summary, label[for]');
    if (control) return { host: control, label: 'press' };
    return null;
  };

  doc.addEventListener('pointerover', (event) => {
    if (!fine.matches || !cursor) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest(NATIVE)) {
      clearLabel();
      return;
    }
    const next = resolveLabel(target);
    if (!next) {
      clearLabel();
      return;
    }
    if (next.host === labelHost) return;
    showLabel(next.host, next.label);
  }, { passive: true });

  doc.addEventListener('pointerout', (event) => {
    if (!labelHost) return;
    const to = event.relatedTarget;
    if (to instanceof Node && labelHost.contains(to)) return;
    clearLabel();
  }, { passive: true });

  root.addEventListener('pointerleave', clearLabel, { passive: true });
  window.addEventListener('blur', clearLabel);
  fine.addEventListener('change', clearLabel);

  /* ---------------- 4. focus marker anchoring ---------------- */
  doc.addEventListener('focusin', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!target.matches('a, button, [role="button"], summary, label[for]')) return;
    if (getComputedStyle(target).position === 'static') target.classList.add('micro-focus-static');
  });

  doc.addEventListener('focusout', (event) => {
    if (event.target instanceof Element) event.target.classList.remove('micro-focus-static');
  });

  /* ---------------- 5. motion contract ---------------- */
  const onMotion = () => {
    if (!reduced()) return;
    releasePress();
    const inks = doc.querySelectorAll('.micro-ink');
    for (let i = 0; i < inks.length; i++) inks[i].classList.remove('micro-ink');
  };

  window.addEventListener('portfolio:motion', onMotion);
  systemMotion.addEventListener('change', onMotion);
})();
