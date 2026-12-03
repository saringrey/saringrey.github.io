/* A local, muted Web Audio graph. Visuals consume measurements, never the stream. */
const clamp = (value) => Math.max(0, Math.min(1, value));
const signal = {
  active: false, bass: 0, mid: 0, treble: 0, level: 0, beat: 0,
  bands: new Float32Array(32), wave: new Float32Array(128)
};
window.portfolioAudioSignal = signal;

const Audio = window.AudioContext || window.webkitAudioContext;
const devices = navigator.mediaDevices;
export const availableAudio = {
  microphone: Boolean(Audio && devices?.getUserMedia),
  tab: Boolean(Audio && devices?.getDisplayMedia),
  demo: Boolean(Audio)
};
export const audioNames = { microphone: 'Microphone', tab: 'Tab audio', demo: 'Demo pulse' };
const stateListeners = new Set();
const frameListeners = new Set();
let state = { status: 'off', source: null, message: '' };
let session;

export const audioState = () => state;
export function subscribeAudio(callback) {
  stateListeners.add(callback);
  return () => stateListeners.delete(callback);
}
export function subscribeFrames(callback) {
  frameListeners.add(callback);
  return () => frameListeners.delete(callback);
}

function publish(status, source = null, message = '') {
  state = { status, source, message };
  stateListeners.forEach((update) => update());
}

function endSession() {
  const previous = session;
  session = undefined;
  if (previous) {
    cancelAnimationFrame(previous.frame);
    previous.events.abort();
    previous.stream?.getTracks().forEach((track) => track.stop());
    previous.context?.close().catch(() => {});
  }
  Object.assign(signal, { active: false, bass: 0, mid: 0, treble: 0, level: 0, beat: 0 });
  signal.bands.fill(0);
  signal.wave.fill(0);
  frameListeners.forEach((update) => update());
}

export function stopAudio() {
  endSession();
  publish('off');
}

function demoSource(context) {
  const pulse = .53;
  const samples = context.createBuffer(1, Math.floor(context.sampleRate * pulse * 8), context.sampleRate);
  const channel = samples.getChannelData(0);
  const tau = 2 * Math.PI;
  let seed = 1771;
  for (let i = 0; i < channel.length; i++) {
    const time = i / context.sampleRate;
    const step = Math.floor(time / pulse);
    const phase = time % pulse;
    const half = time % (pulse / 2);
    const kick = Math.sin(tau * (48 * phase - 2.1 * Math.exp(-26 * phase))) * Math.exp(-21 * phase);
    const note = [132, 165, 110, 198][step >> 1];
    const tone = (Math.sin(tau * note * time) + .28 * Math.sin(tau * note * 3 * time)) * Math.exp(-8 * half);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const hat = (seed / 2147483648 - 1) * (step % 2 ? .38 : .21) * Math.exp(-42 * (half - .035)) * Number(half > .035);
    channel[i] = kick * .64 + tone * .19 + hat;
  }
  const player = context.createBufferSource();
  player.buffer = samples;
  player.loop = true;
  return player;
}

function spectralPeak(data, hertz, low, high) {
  const end = Math.min(data.length, Math.max(2, Math.ceil(high / hertz)));
  const start = Math.min(end - 1, Math.max(1, Math.floor(low / hertz)));
  let peak = 0;
  let sum = 0;
  for (let index = start; index < end; index++) {
    const weight = clamp((data[index] + 80) / 55);
    peak = Math.max(peak, weight);
    sum += weight;
  }
  return peak * .72 + sum / (end - start) * .28;
}

function beginAnalysis(current, analyser) {
  const frequency = new Float32Array(analyser.frequencyBinCount);
  const waveform = new Float32Array(analyser.fftSize);
  const hertz = current.context.sampleRate / analyser.fftSize;
  const lower = 28;
  const ratio = Math.pow(Math.min(13000, current.context.sampleRate / 2) / lower, 1 / signal.bands.length);
  const bands = Array.from(signal.bands, (_, index) => lower * Math.pow(ratio, index));
  let previous = 0;
  let beatAt = -Infinity;
  let floor = .08;
  let lastAnalysis = 0;
  const reduced = () => document.documentElement.dataset.motion === 'reduced';

  function analyse(now) {
    current.frame = 0;
    if (session !== current || document.hidden) return;
    current.frame = requestAnimationFrame(analyse);
    if (now - lastAnalysis < (reduced() ? 110 : 24)) return;
    const elapsed = previous ? Math.min(200, now - previous) : 25;
    previous = lastAnalysis = now;
    analyser.getFloatFrequencyData(frequency);
    analyser.getFloatTimeDomainData(waveform);

    const bass = spectralPeak(frequency, hertz, 35, 160);
    const mid = spectralPeak(frequency, hertz, 160, 1800);
    const treble = spectralPeak(frequency, hertz, 1800, 11500);
    let power = 0;
    for (const sample of waveform) power += sample * sample;
    const rms = Math.sqrt(power / waveform.length);
    const level = rms < .003 ? 0 : clamp((Math.log10(rms) + 2.52) / 2.03);
    const attack = (old, next) => old + (next - old) * (1 - Math.exp(-elapsed / (next > old ? 34 : 135)));
    signal.bass = attack(signal.bass, bass);
    signal.mid = attack(signal.mid, mid);
    signal.treble = attack(signal.treble, treble);
    signal.level = attack(signal.level, level);
    floor += (bass - floor) * (1 - Math.exp(-elapsed / 680));
    signal.beat *= Math.exp(-elapsed / 185);
    if (bass > Math.max(.24, floor + .10) && level > .10 && now - beatAt > 230) {
      signal.beat = Math.max(signal.beat, .52 + bass * .48);
      beatAt = now;
    }

    for (let index = 0; index < bands.length; index++) {
      signal.bands[index] = attack(signal.bands[index], spectralPeak(frequency, hertz, bands[index], bands[index] * ratio));
    }
    for (let index = 0; index < signal.wave.length; index++) {
      signal.wave[index] = waveform[index * (waveform.length / signal.wave.length)];
    }
    frameListeners.forEach((update) => update());
  }

  function wake() {
    if (!document.hidden && !current.frame) current.frame = requestAnimationFrame(analyse);
  }
  document.addEventListener('visibilitychange', wake, { signal: current.events.signal });
  wake();
}

export async function startAudio(source) {
  if (!availableAudio[source]) return;
  endSession();
  const current = { events: new AbortController(), frame: 0 };
  session = current;
  publish('connecting', source);

  try {
    const context = current.context = new Audio();
    const resumed = context.resume();
    // Handle rejection now, even if the browser is still showing a permission prompt.
    resumed.catch(() => {});
    const stream = source === 'microphone' ? await devices.getUserMedia({ audio: {
      echoCancellation: false, noiseSuppression: false, autoGainControl: false
    } }) : source === 'tab' ? await devices.getDisplayMedia({
      video: { displaySurface: 'browser' }, audio: true, systemAudio: 'exclude',
      selfBrowserSurface: 'exclude', monitorTypeSurfaces: 'exclude'
    }) : null;
    current.stream = stream;
    if (session !== current) {
      stream?.getTracks().forEach((track) => track.stop());
      return;
    }
    if (stream && !stream.getAudioTracks().length) {
      endSession();
      publish('error', source, 'No audio came through. Choose a tab playing sound and turn on Share tab audio.');
      return;
    }
    const input = stream ? context.createMediaStreamSource(stream) : demoSource(context);
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = .56;
    const muted = context.createGain();
    muted.gain.value = 0;
    input.connect(analyser).connect(muted).connect(context.destination);
    await resumed;
    if (session !== current) return;
    stream?.getTracks().forEach((track) => track.addEventListener('ended', () => {
      if (session !== current) return;
      endSession();
      publish('off', null, 'Audio source disconnected.');
    }, { signal: current.events.signal }));
    if (source === 'demo') input.start();
    signal.active = true;
    publish('live', source);
    beginAnalysis(current, analyser);
  } catch (error) {
    if (session !== current) return;
    endSession();
    const message = error.name === 'NotAllowedError' ? 'Audio access was declined or cancelled.' :
      error.name === 'NotFoundError' ? 'No audio input was found.' : 'Could not connect to this audio source.';
    publish('error', source, message);
  }
}

window.addEventListener('pagehide', stopAudio);
