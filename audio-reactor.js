import { createElement as h, Fragment, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { audioNames, audioState, availableAudio, startAudio, stopAudio, subscribeAudio, subscribeFrames } from './audio-signal.js';

function frameMotion() {
  return document.documentElement.dataset.motion !== 'reduced';
}

function PulseMonitor({ compact = false }) {
  const surface = useRef(null);
  useEffect(() => {
    const canvas = surface.current;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    let width = 0;
    let height = 0;

    function paint() {
      if (!width || !height) return;
      const { active, bands, wave, beat } = window.portfolioAudioSignal;
      const moving = active && frameMotion();
      context.clearRect(0, 0, width, height);
      const columns = compact ? 10 : bands.length;
      const column = width / columns;
      const baseline = compact ? height * .88 : height * .83;
      const gradient = context.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#ece7dd');
      gradient.addColorStop(.57, '#c0adff');
      gradient.addColorStop(1, '#514378');
      for (let index = 0; index < columns; index++) {
        const power = bands[Math.floor(index * bands.length / columns)];
        const lit = moving ? Math.max(.035, power) : .035;
        const bar = Math.max(1, Math.floor(lit * height * .74));
        context.globalAlpha = moving ? .44 + lit * .52 : .42;
        context.fillStyle = gradient;
        context.fillRect(index * column, baseline - bar, Math.max(1, column - (compact ? 1 : 4)), bar);
      }
      context.globalAlpha = 1;
      if (compact) return;

      context.fillStyle = 'rgba(169, 156, 255, .18)';
      context.fillRect(0, baseline, width, 1);
      context.beginPath();
      for (let index = 0; index < wave.length; index++) {
        const x = index * width / (wave.length - 1);
        const y = height * .48 - (moving ? wave[index] : 0) * height * .48;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = moving ? `rgba(236, 231, 221, ${.46 + beat * .36})` : '#ece7dd49';
      context.lineWidth = 1.2;
      context.stroke();
    }

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const unsubscribe = subscribeFrames(paint);
    window.addEventListener('portfolio:motion', paint);
    resize();
    return () => {
      observer.disconnect();
      unsubscribe();
      window.removeEventListener('portfolio:motion', paint);
    };
  }, [compact]);

  return h('canvas', { ref: surface, className: compact ? 'audio-meter audio-meter--compact' : 'audio-meter', 'aria-hidden': true });
}

function AudioEdges() {
  const surface = useRef(null);
  useEffect(() => subscribeFrames(() => {
    const { bass, mid, treble, beat, level } = window.portfolioAudioSignal;
    const style = surface.current?.style;
    if (!style || !frameMotion()) return;
    style.setProperty('--reactor-low', bass.toFixed(3));
    style.setProperty('--reactor-mid', mid.toFixed(3));
    style.setProperty('--reactor-high', treble.toFixed(3));
    style.setProperty('--reactor-beat', beat.toFixed(3));
    style.setProperty('--reactor-level', level.toFixed(3));
  }), []);
  return h('div', { ref: surface, className: 'audio-edges', 'aria-hidden': true });
}

function AudioReactor({ alternate }) {
  const state = useSyncExternalStore(subscribeAudio, audioState);
  const dialog = useRef(null);
  const openingButton = useRef(null);
  const active = state.status === 'live';
  const pending = state.status === 'connecting';
  const sources = [
    ['microphone', 'Microphone', 'Use your mic'],
    ['tab', 'Tab audio', 'Share a tab playing sound'],
    ['demo', 'Demo pulse', 'Try a silent synth loop']
  ].filter(([id]) => availableAudio[id]);

  function launch(event) {
    openingButton.current = event.currentTarget;
    if (!dialog.current.open) dialog.current.showModal();
  }

  function trigger(dense) {
    return h('button', { className: `signal-button audio-trigger${dense ? ' audio-trigger--compact' : ''}`,
      type: 'button', 'aria-haspopup': 'dialog', 'aria-controls': 'audio-dialog', onClick: launch },
    h(PulseMonitor, { compact: true }), active ? 'Audio live' : 'Audio reactive');
  }

  return h(Fragment, null,
    trigger(false), alternate && createPortal(trigger(true), alternate),
    active && createPortal(h(Fragment, null,
      h(AudioEdges),
      h('div', { className: 'audio-live' },
        h('button', { className: 'signal-button audio-live__open', type: 'button', 'aria-label': `Audio settings, ${audioNames[state.source]} active`, 'aria-haspopup': 'dialog', onClick: launch },
          h(PulseMonitor, { compact: true }), audioNames[state.source]),
        h('button', { className: 'signal-button audio-live__stop', type: 'button', 'aria-label': 'Stop audio', onClick: stopAudio }, 'Stop')
      )), document.body),
    createPortal(h('dialog', {
      ref: dialog, id: 'audio-dialog', className: 'audio-dialog', 'aria-labelledby': 'audio-title',
      onClick: (event) => { if (event.target === dialog.current) dialog.current.close(); },
      onClose: () => openingButton.current?.focus()
    }, h('div', { className: 'audio-dialog__panel' },
      h('header', { className: 'audio-dialog__header' },
        h('h2', { id: 'audio-title' }, 'Audio reactive'),
        h('button', { className: 'signal-button', type: 'button', onClick: () => dialog.current.close() }, 'Close')),
      h('div', { className: 'audio-dialog__signal' },
        h(PulseMonitor),
        h('div', { className: 'audio-dialog__bands', 'aria-hidden': true }, ['Bass', 'Mid', 'Treble'].map((band) => h('span', { key: band }, band)))),
      h('div', { className: 'audio-dialog__sources', 'aria-label': 'Audio source', role: 'group' },
        sources.map(([id, name, note]) => h('button', {
          key: id, className: 'audio-source', type: 'button', disabled: pending,
          'aria-pressed': active && state.source === id,
          onClick: () => { if (!active || state.source !== id) startAudio(id); }
        }, h('strong', null, name), h('span', null, note)))),
      h('div', { className: 'audio-dialog__footer' },
        h('div', null,
          h('p', null, 'Drive the ink and distortion with sound. Audio stays on this device.'),
          h('p', { className: 'audio-dialog__status', role: 'status' }, state.message || (pending ? 'Waiting for audio access…' :
            active ? `${audioNames[state.source]} active. Close the panel to explore.` : 'Choose an audio source.'))),
        (active || pending) && h('button', { className: 'signal-button', type: 'button', onClick: stopAudio }, pending ? 'Cancel' : 'Stop audio'))
    )), document.body)
  );
}

const audioMount = document.getElementById('audio-trigger');
if (audioMount && Object.values(availableAudio).some(Boolean) && typeof HTMLDialogElement !== 'undefined') {
  createRoot(audioMount).render(h(AudioReactor, { alternate: document.getElementById('phantasm-audio') }));
}
