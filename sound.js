/* sound — a synthesised drone, on unless the visitor has muted it.

   - Drone: detuned oscillators through a low-pass. Scrolling bends the pitch
     down and opens the filter; at rest it settles.
   - Crackle: filtered noise that follows how hard the splash is being torn.
   - Lead: dragging on the splash plays a minor scale, left to right, and each
     project has its own key. Holding winds a riser up.
   - Beat: a heart, at the stop that has one.
   - Hits: the descent's two impacts, shattering a model, a click on the splash.
   - "SIGNAL LOST", here and in the descent, cuts everything to silence at once.

   No audio files. Browsers refuse sound before the visitor does something, so
   it starts with the first click, tap or key. Muting is remembered. It
   suspends when the tab is hidden or an app runs. */
(() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  const buttons = [...document.querySelectorAll('[data-sound]')];
  if (!Context) { buttons.forEach((b) => b.remove()); return; }

  const descent = document.getElementById('signal-descent');
  const IMPACTS = [[0.33, 0.75], [0.76, 1]]; /* descent progress, power */

  let on = true;
  try { on = localStorage.getItem('sarin-sound') !== 'off'; } catch { /* private mode */ }
  let held = false;
  let ctx = null;
  let nodes = null;
  let raf = 0;
  let lastY = 0;
  let lastP = 0;
  let speed = 0;
  let energy = 0;
  let lost = false;
  let dark = false;   /* the splash lost its signal */
  let play = { x: 0, y: 0, level: 0, charge: 0 };
  const KEYS = { photo: 123.5, camera: 82.4 };
  (window.sarinWorlds?.list || []).forEach(({ key, tone }) => { KEYS[key] = tone; });
  const SCALE = [1, 1.2, 4 / 3, 1.5, 1.8];

  const build = () => {
    ctx = new Context();
    const now = ctx.currentTime;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(limiter).connect(ctx.destination);

    /* a hard gate of its own, so silence does not disturb the fades */
    const gate = ctx.createGain();
    gate.connect(master);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.Q.value = 5;
    const bed = ctx.createGain();
    bed.gain.value = 0.2;
    filter.connect(bed).connect(gate);
    const voices = [[55, 'sawtooth', 0.5], [55.37, 'sawtooth', 0.5], [82.6, 'triangle', 0.35], [110.4, 'sine', 0.4]]
      .map(([hz, type, level]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = hz;
        gain.gain.value = level;
        osc.connect(gain).connect(filter);
        osc.start(now);
        return osc;
      });
    const drift = ctx.createOscillator();
    const depth = ctx.createGain();
    drift.frequency.value = 0.07;
    depth.gain.value = 90;
    drift.connect(depth).connect(filter.frequency);
    drift.start(now);

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let hold = 0;
    for (let i = 0; i < data.length; i++) {
      if (i % 5 === 0) hold = Math.random() * 2 - 1; /* crushed, like a bad codec */
      data[i] = hold;
    }
    const hiss = ctx.createBufferSource();
    hiss.buffer = noise;
    hiss.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1400;
    band.Q.value = 0.8;
    const crackle = ctx.createGain();
    crackle.gain.value = 0;
    hiss.connect(band).connect(crackle).connect(gate);
    hiss.start(now);

    /* the lead and the riser share one filter; both rest at zero */
    const leadFilter = ctx.createBiquadFilter();
    leadFilter.type = 'lowpass';
    leadFilter.Q.value = 7;
    leadFilter.connect(gate);
    const voice = (type) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      gain.gain.value = 0;
      osc.connect(gain).connect(leadFilter);
      osc.start(now);
      return { osc, gain };
    };
    const lead = voice('square');
    const riser = voice('sawtooth');

    nodes = { master, limiter, gate, filter, bed, voices, noise, crackle, band, leadFilter, lead, riser };
  };

  const hit = (power = 1) => {
    if (!on || held || lost || !ctx) return;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.55 * power;
    out.connect(nodes.gate);

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.frequency.setValueAtTime(150, t);
    boom.frequency.exponentialRampToValueAtTime(30, t + 0.5);
    boomGain.gain.setValueAtTime(1, t);
    boomGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
    boom.connect(boomGain).connect(out);
    boom.start(t);
    boom.stop(t + 1.15);

    const debris = ctx.createBufferSource();
    const debrisFilter = ctx.createBiquadFilter();
    const debrisGain = ctx.createGain();
    debris.buffer = nodes.noise;
    debrisFilter.type = 'lowpass';
    debrisFilter.frequency.setValueAtTime(6500, t);
    debrisFilter.frequency.exponentialRampToValueAtTime(180, t + 0.7);
    debrisGain.gain.setValueAtTime(0.7, t);
    debrisGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    debris.connect(debrisFilter).connect(debrisGain).connect(out);
    debris.start(t, Math.random());
    debris.stop(t + 0.85);

    [523, 789, 1187, 1730].forEach((hz, i) => { /* glass */
      const ring = ctx.createOscillator();
      const ringGain = ctx.createGain();
      ring.frequency.value = hz * (0.97 + Math.random() * 0.06);
      ringGain.gain.setValueAtTime(0.07, t);
      ringGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5 - i * 0.08);
      ring.connect(ringGain).connect(out);
      ring.start(t);
      ring.stop(t + 0.55);
    });
  };

  /* lub, dub */
  const beat = (power) => {
    if (!on || held || lost || !ctx) return;
    [[0, 62, 1], [0.17, 48, 0.6]].forEach(([after, hz, level]) => {
      const t = ctx.currentTime + after;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(hz * 1.7, t);
      osc.frequency.exponentialRampToValueAtTime(hz, t + 0.06);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.5 * power * level, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain).connect(nodes.gate);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  };

  const splashOpen = () => document.documentElement.classList.contains('splash-lock');

  const follow = () => {
    raf = 0;
    if (!on || held || document.hidden) return;
    const t = ctx.currentTime;
    const y = window.scrollY;
    speed += (Math.min(1, Math.abs(y - lastY) / 70) - speed) * 0.12;
    lastY = y;
    const root = (splashOpen() && KEYS[play.tone]) || 110;
    const key = 1200 * Math.log2(root / 110);
    nodes.voices.forEach((osc, i) => osc.detune.setTargetAtTime(key - speed * (420 + i * 130), t, 0.08));
    /* quieter behind the reading, until something moves */
    nodes.bed.gain.setTargetAtTime(splashOpen() ? 0.2 : 0.08 + speed * 0.14, t, 0.3);

    const note = Math.floor(Math.min(0.999, Math.max(0, play.x)) * 13);
    nodes.lead.osc.frequency.setTargetAtTime(root * SCALE[note % 5] * 2 ** Math.floor(note / 5), t, 0.012);
    nodes.lead.gain.gain.setTargetAtTime(play.level * 0.16, t, play.level > 0.05 ? 0.02 : 0.12);
    nodes.riser.osc.frequency.setTargetAtTime(root * 0.5 * 2 ** (play.charge * 4), t, 0.03);
    nodes.riser.gain.gain.setTargetAtTime(play.charge * 0.2, t, play.charge ? 0.05 : 0.015);
    nodes.leadFilter.frequency.setTargetAtTime(500 + (1 - play.y) * 2600 + play.charge * 3000, t, 0.04);

    nodes.filter.frequency.setTargetAtTime(260 + speed * 1500 + energy * 500, t, 0.08);
    nodes.crackle.gain.setTargetAtTime(energy * 0.3 + play.charge * 0.12 + speed * 0.05, t, 0.03);
    nodes.band.frequency.setTargetAtTime(900 + energy * 2600, t, 0.05);

    let gone = false;
    if (descent) {
      const style = descent.style;
      const p = Number(style.getPropertyValue('--descent-p')) || 0;
      IMPACTS.forEach(([at, power]) => { if (!splashOpen() && lastP < at && p >= at && p - lastP < 0.4) hit(power); });
      lastP = p;
      /* silence lasts only while the lost screen is what you are looking at */
      gone = !splashOpen()
        && Number(style.getPropertyValue('--descent-loss')) > 0.5
        && descent.getBoundingClientRect().bottom > window.innerHeight * 0.45;
    }
    gone ||= dark;
    if (gone !== lost) {
      lost = gone;
      nodes.gate.gain.cancelScheduledValues(t);
      if (gone) nodes.gate.gain.setValueAtTime(0, t);
      else nodes.gate.gain.setTargetAtTime(1, t, 0.25);
    }
    raf = requestAnimationFrame(follow);
  };

  const settle = async () => {
    if (!ctx) return;
    if (on && !held && !document.hidden) {
      await ctx.resume();
      lastY = window.scrollY;
      nodes.master.gain.setTargetAtTime(0.8, ctx.currentTime, 0.35);
      if (!raf) raf = requestAnimationFrame(follow);
    } else {
      nodes.master.gain.cancelScheduledValues(ctx.currentTime);
      nodes.master.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      setTimeout(() => { if (!on || held || document.hidden) ctx.suspend(); }, 260);
    }
  };

  const label = () => buttons.forEach((b) => {
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'sound on' : 'sound off';
  });
  const set = async (next) => {
    on = next;
    try { localStorage.setItem('sarin-sound', on ? 'on' : 'off'); } catch { /* private mode */ }
    if (on && !ctx) build();
    label();
    await settle();
  };

  /* the first gesture the browser accepts starts it; the switch itself is
     left out, so muting first never lets a blip through */
  const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  const begin = (e) => {
    if (!on || held || e.target.closest?.('[data-sound]')) return;
    if (ctx?.state === 'running') { GESTURES.forEach((n) => window.removeEventListener(n, begin, true)); return; }
    if (!ctx) build();
    settle();
  };
  GESTURES.forEach((n) => window.addEventListener(n, begin, true));
  label();

  buttons.forEach((b) => b.addEventListener('click', () => set(!on)));
  window.addEventListener('sarin:hit', (e) => hit(e.detail.power));
  window.addEventListener('sarin:beat', (e) => beat(e.detail.power));
  window.addEventListener('sarin:energy', (e) => { energy = e.detail; });
  window.addEventListener('sarin:play', (e) => { play = e.detail; });
  window.addEventListener('sarin:lost', (e) => { dark = e.detail; });
  window.addEventListener('sarin:pause', (e) => { held = e.detail; settle(); });
  document.addEventListener('visibilitychange', settle);

  /* for clips: a copy of what is playing */
  const tracks = () => {
    if (!on || !ctx || ctx.state !== 'running') return [];
    const out = ctx.createMediaStreamDestination();
    nodes.limiter.connect(out);
    return out.stream.getAudioTracks();
  };

  window.sarinSound = { set, tracks, get on() { return on; } };
})();
