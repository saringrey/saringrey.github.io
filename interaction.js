import { createElement as h, Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { connectPhantasm } from './phantasm-shader.js';

const chapters = [
  ['top', 'Sarin Grey', 'Home'],
  ['transmission', 'Transmission', 'About'],
  ['interlude', 'Interlude', 'Night drive'],
  ['flyby', 'Signal corridor', 'Five objects'],
  ['artifacts', 'Artifacts', 'Work index'],
  ['sarinswarm', 'SarinSwarm', 'Agent cockpit for macOS'],
  ['greyos', 'greyOS', 'Kali desktop on Hyprland'],
  ['greyvision', 'greyVISION', 'Live effects camera'],
  ['sarinspot', 'SarinSpot', 'Spotify theme + visualizer'],
  ['phantasm', 'Phantasm', 'Interactive datamosh'],
  ['doctrine', 'Doctrine', 'Process'],
  ['uplink', 'Uplink', 'Contact']
];

function subscribeMotion(update) {
  window.addEventListener('portfolio:motion', update);
  return () => window.removeEventListener('portfolio:motion', update);
}

function currentMotion() {
  const { motion, systemMotion } = document.documentElement.dataset;
  if (systemMotion === 'reduced') return 'system';
  return motion === 'reduced' ? 'paused' : 'full';
}

function MotionButton() {
  const mode = useSyncExternalStore(subscribeMotion, currentMotion);
  return h('button', {
    className: 'signal-button motion-button',
    type: 'button',
    'aria-label': 'Reduce motion',
    'aria-pressed': mode !== 'full',
    disabled: mode === 'system',
    title: mode === 'system' ? 'Reduced motion is enabled in your system settings' : undefined,
    onClick: () => window.dispatchEvent(new Event('portfolio:motion-toggle'))
  }, h('span', { className: 'motion-button__dot', 'aria-hidden': true }),
  mode === 'full' ? 'Motion on' : 'Motion off');
}

function NavigationTools() {
  const dialog = useRef(null);
  const search = useRef(null);
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const matches = chapters.filter((chapter) => chapter.join(' ').toLowerCase().includes(needle));

  function showIndex() {
    if (dialog.current.open) return;
    setQuery('');
    dialog.current.showModal();
    search.current.focus();
  }

  useEffect(() => {
    function onShortcut(event) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      showIndex();
    }
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  function jump(id) {
    const target = document.getElementById(id);
    dialog.current.close();
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    target.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (window.sarinScrollTo) window.sarinScrollTo(target);
      else target.scrollIntoView();
    });
  }

  return h(Fragment, null,
    h(MotionButton),
    h('button', {
      className: 'signal-button signal-button--index', type: 'button', 'aria-haspopup': 'dialog',
      'aria-controls': 'site-index', 'aria-keyshortcuts': 'Meta+K Control+K', onClick: showIndex
    }, h('span', { className: 'signal-button__icon', 'aria-hidden': true }), 'Index'),
    h('dialog', {
      className: 'site-index', id: 'site-index', 'aria-labelledby': 'site-index-title', ref: dialog,
      onKeyDownCapture: (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          dialog.current.close();
          return;
        }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        const items = [...dialog.current.querySelectorAll('input, a[href], button:not([disabled])')];
        if (!items.length) return;
        event.preventDefault();
        const at = items.indexOf(document.activeElement);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        items[(at + step + items.length) % items.length].focus();
      },
      onClick: (event) => { if (event.target === dialog.current) dialog.current.close(); }
    },
      h('div', { className: 'site-index__panel' },
        h('header', { className: 'site-index__head' },
          h('h2', { id: 'site-index-title' }, 'Index'),
          h('button', { className: 'signal-button', type: 'button', onClick: () => dialog.current.close() }, 'Close')
        ),
        h('form', { onSubmit: (event) => { event.preventDefault(); if (matches.length) jump(matches[0][0]); } },
          h('label', { className: 'visually-hidden', htmlFor: 'index-search' }, 'Find a chapter'),
          h('input', {
            id: 'index-search', type: 'search', ref: search, value: query,
            placeholder: 'Find a chapter…', autoComplete: 'off', onChange: (event) => setQuery(event.target.value)
          }),
          h('button', { className: 'signal-button', type: 'submit', disabled: !matches.length }, 'Jump')
        ),
        h('p', { className: 'site-index__hint', 'aria-hidden': 'true' },
          h('span', null, '↑↓ move'), h('span', null, '↵ jump'),
          h('span', null, 'esc close'), h('span', null, '⌘K toggle')
        ),
        matches.length ? h('nav', { className: 'site-index__links', 'aria-label': 'Chapters' },
          matches.map(([id, title, note]) => h('a', {
            href: `#${id}`, key: id,
            onClick: (event) => {
              if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              jump(id);
            }
          }, h('span', null, title), h('span', null, note)))
        ) : h('p', { className: 'site-index__empty', role: 'status' }, 'No matching chapters.')
      )
    )
  );
}

const passes = ['Source', 'Tear', 'Sort', 'Echo'];

function PhantasmControls({ frame }) {
  const [mode, setMode] = useState(1);
  const [amount, setAmount] = useState(58);
  const [frozen, setFrozen] = useState(false);
  const reduced = useSyncExternalStore(subscribeMotion, currentMotion) !== 'full';
  const settings = useRef({ mode, amount, frozen, reduced });
  const renderer = useRef(null);

  useEffect(() => {
    renderer.current = connectPhantasm(frame, settings);
    frame.tabIndex = 0;
    frame.setAttribute('aria-describedby', 'phantasm-position-hint');
    return () => {
      renderer.current.destroy();
      renderer.current = null;
      frame.removeAttribute('tabindex');
      frame.removeAttribute('aria-describedby');
    };
  }, [frame]);

  useLayoutEffect(() => {
    settings.current = { mode, amount, frozen, reduced };
    frame.dataset.pass = passes[mode].toLowerCase();
    frame.style.setProperty('--mosh-amount', amount / 100);
    renderer.current?.update();
  }, [mode, amount, frozen, reduced, frame]);

  return h('div', { className: 'phantasm-control' },
    h('p', { id: 'phantasm-position-hint', className: 'visually-hidden' },
      'Use the arrow keys here to move the point of distortion.'),
    h('fieldset', { className: 'phantasm-control__passes' },
      h('legend', null, 'Image pass'),
      passes.map((name, pass) => h('button', {
        className: 'signal-button', type: 'button', key: name, 'aria-pressed': pass === mode,
        onClick: () => setMode(pass)
      }, name))
    ),
    h('div', { className: 'phantasm-control__strength' },
      h('label', { htmlFor: 'phantasm-intensity' }, 'Intensity'),
      h('output', { htmlFor: 'phantasm-intensity', 'aria-hidden': true }, `${amount}%`),
      h('input', {
        id: 'phantasm-intensity', type: 'range', min: 0, max: 100, value: amount,
        style: { '--range-value': `${amount}%` }, disabled: mode === 0,
        onChange: (event) => setAmount(event.currentTarget.valueAsNumber)
      })
    ),
    h('button', {
      type: 'button', className: 'signal-button phantasm-control__hold', 'aria-pressed': frozen,
      disabled: reduced || mode === 0 || amount === 0, onClick: () => setFrozen((current) => !current)
    }, h('span', { 'aria-hidden': true }, frozen ? '▶' : 'Ⅱ'), 'Freeze frame')
  );
}

function CopyEmail({ address }) {
  const [status, setStatus] = useState('');
  const reset = useRef(0);

  useEffect(() => () => clearTimeout(reset.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      setStatus('Copied');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      setStatus('Address selected');
    }
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus(''), 2400);
  }

  return h(Fragment, null,
    h('button', { type: 'button', className: 'signal-button', onClick: copy }, status || 'Copy email'),
    h('span', { className: 'visually-hidden', role: 'status' }, status)
  );
}

const navigation = document.getElementById('navigation-tools');
if (navigation && typeof HTMLDialogElement !== 'undefined') createRoot(navigation).render(h(NavigationTools));
const phantasm = document.getElementById('phantasm-controls');
const frame = document.getElementById('mosh-wrap');
if (phantasm && frame) createRoot(phantasm).render(h(PhantasmControls, { frame }));
const copyEmail = document.getElementById('copy-email');
const address = document.querySelector('.uplink__addr');
if (copyEmail && address) createRoot(copyEmail).render(h(CopyEmail, { address }));
