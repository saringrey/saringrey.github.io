/* groove — the sequencer behind the splash's playable stops.

   One bar is sixteen steps at 112 bpm, grey.tape's own default tempo. At
   sarin.loop the visitor switches layers on and off. At sarin.wav a whole beat
   runs and the buttons throw that app's pad effects on it. At grey.tape every
   pad that is hit lands on the grid and comes round again.

   showcase.js calls tick() every frame. Notes go out as `sarin:note` a little
   early, with the wait in `after`, so sound.js can place them exactly. The
   picture gets the same notes back when they are due. Nothing here makes sound. */
(() => {
  const STEP = 2140 / 16;
  const AHEAD = 130; /* ms */
  const semis = (n) => 2 ** (n / 12);
  const at = (steps, make) => ({ steps, make });

  /* sarin.loop: A minor, two bars home, one down four, one down two */
  const ROOTS = [0, 0, -4, -2];
  const LOOP = {
    drums: [
      at([0, 6, 10], () => ({ voice: 'kick', power: 1 })),
      at([4, 12], () => ({ voice: 'snare', power: 0.8 })),
      at([0, 2, 4, 6, 8, 10, 12, 14, 15], (s) => ({ voice: 'hat', power: s % 4 ? 0.5 : 0.3 }))
    ],
    bass: [at([0, 3, 6, 10, 11], (s, bar) => ({ voice: 'bass', hz: 55 * semis(ROOTS[bar % 4] + (s === 11 ? 12 : 0)), power: 0.8 }))],
    chords: [at([0, 7], (s, bar) => ({ voice: 'chord', hz: 220 * semis(ROOTS[bar % 4]), power: s ? 0.35 : 0.5 }))],
    melody: [at([0, 3, 4, 7, 9, 12, 14], (s, bar) => ({ voice: 'pluck', hz: 440 * semis([0, 3, 7, 10, 12, 7, 3, 5][(s * 3 + bar * 2) % 8]), power: 0.45 }))],
    vocals: [at([2, 5, 13], (s, bar) => ({ voice: 'vox', hz: 220 * semis([0, 3, 7][(s + bar) % 3]), power: 0.6 }))]
  };
  /* sarin.wav: four on the floor, in F */
  const WAV = {
    play: [
      at([0, 4, 8, 12], () => ({ voice: 'kick', power: 1 })),
      at([4, 12], () => ({ voice: 'snare', power: 0.5 })),
      at([2, 6, 10, 14], () => ({ voice: 'hat', power: 0.7 })),
      at([1, 3, 5, 7, 9, 11, 13, 15], () => ({ voice: 'tick', power: 0.25 })),
      at([2, 3, 6, 7, 10, 11, 14, 15], (s, bar) => ({ voice: 'bass', hz: 43.65 * semis([0, 0, 3, -2][bar % 4] + (s % 4 === 3 ? 12 : 0)), power: 0.7 })),
      at([3, 6, 11, 14], (s, bar) => ({ voice: 'stab', hz: 174.6 * semis([0, 0, 3, -2][bar % 4]), power: 0.4 }))
    ]
  };

  const send = (detail) => window.dispatchEvent(new CustomEvent('sarin:note', { detail }));

  let part = null;       /* which stop is playing */
  let on = new Set();
  let step = 0;
  let next = 0;          /* when the coming step is due */
  let effect = null;     /* { name, from } while a pad effect runs, one bar */
  let taped = [];        /* { step, voice }, what was hit at grey.tape */
  let due = [];          /* notes the picture has not seen yet */

  const notesAt = (s, bar) => [...on].flatMap((layer) => (part.layers[layer] || [])
    .filter((line) => line.steps.includes(s)).map((line) => line.make(s, bar)));

  const fire = (now, when, note) => {
    send({ ...note, after: Math.max(0, when - now) / 1000 });
    due.push({ when, voice: note.voice, power: note.power });
  };

  const play = (now) => {
    let s = step % 16;
    let bar = Math.floor(step / 16);
    let length = STEP;
    let shape = {};
    let silent = false;
    if (effect) {
      const k = step - effect.from;
      const { name } = effect;
      if (name === 'repeat') s = (effect.from + (k % (k < 8 ? 4 : 2))) % 16;
      if (name === 'shuffle') s = Math.floor(Math.random() * 16);
      if (name === 'reverse') s = 15 - s;
      if (name === 'half') { silent = k % 2 === 1; s = (effect.from + Math.floor(k / 2)) % 16; shape = { bend: -1200 }; }
      if (name === 'gate') shape = { gate: true };
      if (name === 'sweep') shape = { cut: 0.02 + (k / 15) ** 2 };
      if (name === 'stop') { silent = k > 10; length = k > 10 ? STEP : STEP * (1 + k * 0.13); shape = { bend: -k * k * 26 }; }
      if (k >= 15) effect = null;
    }
    if (!silent) for (const note of notesAt(s, bar)) fire(now, next, { ...note, ...shape });
    if (shape.gate) fire(now, next, { voice: 'stab', hz: 174.6 * semis([0, 0, 3, -2][bar % 4]), power: 0.45 });
    for (const hit of taped) if (hit.step === step % 32 && hit.after <= step) fire(now, next, { voice: hit.voice, power: 0.8 });
    step += 1;
    next += length;
  };

  const running = () => Boolean(part) && (on.size > 0 || taped.length > 0);

  window.sarinGroove = {
    /* name: 'loop', 'wav', 'tape' or null */
    open(name, layers) {
      const layersOf = { loop: LOOP, wav: WAV, tape: {} }[name];
      part = layersOf ? { name, layers: layersOf } : null;
      on = part ? layers || new Set() : new Set();
      taped = [];
      due = [];
      effect = null;
      step = 0;
      next = 0;
    },
    set(layers) { on = layers; },
    effect(name) { effect = { name, from: step }; },
    /* sounds at once, then again on the nearest step of every second bar */
    pad(voice, now) {
      send({ voice, power: 1, after: 0 });
      if (!running() || !next) { step = 0; next = now; }
      const slot = Math.max(0, step + Math.round((now - next) / STEP));
      taped.push({ step: slot % 32, voice, after: slot + 16 });
      if (taped.length > 48) taped.shift();
    },
    clear() { taped = []; due = []; },
    get taped() { return taped.length; },
    get running() { return running(); },
    /* returns the notes that are heard right now */
    tick(now) {
      if (running()) {
        if (!next || now - next > 400) next = now + 40; /* first note, or back from a pause */
        while (next < now + AHEAD) play(now);
      } else next = 0;
      const heard = due.filter((note) => note.when <= now);
      if (heard.length) due = due.filter((note) => note.when > now);
      return heard;
    }
  };
})();
