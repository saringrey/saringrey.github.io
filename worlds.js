/* worlds — every project as a place the splash can fly to.

   window.sarinWorlds.list holds the stops, in flight order; the first one is
   the cyberdeck, which showcase.js draws itself. window.sarinWorlds.stage()
   returns a renderer with its own WebGL2 canvas. For each stop it draws:

   - a moving background from the BACK shader, picked by `back`;
   - the project's name, large, in the page's serif;
   - its real screens as solid slabs (`panes`), or a small live drawing where a
     project has no screenshot to show (`ink`).

   A flight is drawn as two stops at once: the one being left rushes past the
   lens while the next one comes out of the distance. A blast breaks every slab
   into shards, which find their way back.

   To add a project: add an entry to LIST. To remove one: delete its entry and
   its files in assets/worlds. Nothing else refers to them.
   Images load for the current stop and its neighbours only. */
(() => {
  const A = 'assets/worlds/';
  const TAU = Math.PI * 2;
  const mono = 'ui-monospace, Menlo, Consolas, monospace';
  const serif = getComputedStyle(document.documentElement).getPropertyValue('--serif') || 'serif';

  /* ---------------- live drawings, for projects without a screenshot ---------------- */
  const paper = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const wipe = (c, color) => { c.globalAlpha = 1; c.fillStyle = color; c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
  const pictures = {};
  const picture = (name) => {
    const held = pictures[name] ??= Object.assign(new Image(), { src: `${A}${name}.webp` });
    return held.complete && held.naturalWidth ? held : null;
  };
  const trail = [];
  const follow = (env) => {
    trail.push([env.hand.x, env.hand.y]);
    if (trail.length > 26) trail.shift();
  };
  const INK = {
    /* the watch as a trackpad: the finger is the visitor's pointer */
    watchpad: [368, 448, (c, env) => {
      follow(env);
      wipe(c, '#050507');
      c.strokeStyle = 'rgba(236,231,221,.16)';
      c.lineWidth = 2;
      for (let i = 1; i < 6; i++) {
        c.beginPath(); c.moveTo(i * 61, 0); c.lineTo(i * 61, 448); c.stroke();
        c.beginPath(); c.moveTo(0, i * 74); c.lineTo(368, i * 74); c.stroke();
      }
      trail.forEach(([x, y], i) => {
        c.globalAlpha = (i / trail.length) ** 2;
        c.fillStyle = '#8df7ff';
        c.beginPath(); c.arc(x * 368, y * 448, 6 + i * 1.4, 0, TAU); c.fill();
      });
    }],
    /* Prism's own frames, turning */
    prism: [360, 780, (c, env) => {
      wipe(c, '#000');
      const ring = picture('prism-ring');
      const figure = picture('figure');
      if (!ring || !figure) return;
      const s = 900 + env.beat * 60 + env.heat * 200;
      c.save();
      c.translate(180, 390);
      c.rotate(env.t * 0.25);
      c.drawImage(ring, -s / 2, -s / 2, s, s);
      c.restore();
      const w = 250 + env.beat * 14;
      c.drawImage(figure, 180 - w / 2, 390 - w * 0.48, w, w * 0.97);
    }],
    pointer: [640, 400, (c, env) => {
      const g = c.createLinearGradient(0, 0, 640, 400);
      g.addColorStop(0, '#1b1433'); g.addColorStop(0.6, '#0c2430'); g.addColorStop(1, '#07070a');
      c.fillStyle = g;
      c.fillRect(0, 0, 640, 400);
      c.fillStyle = 'rgba(236,231,221,.85)';
      c.fillRect(0, 0, 640, 14);
      [[70, 70, 260, 170], [250, 150, 300, 190]].forEach(([x, y, w, h], i) => {
        const near = env.hand.x * 640 > x && env.hand.x * 640 < x + w && env.hand.y * 400 > y && env.hand.y * 400 < y + h;
        c.fillStyle = near ? '#a99cff' : i ? '#23202f' : '#191722';
        c.fillRect(x, y, w, h);
        c.fillStyle = near ? '#07070a' : '#ece7dd';
        c.fillRect(x, y, w, 16);
      });
      const x = env.hand.x * 640;
      const y = env.hand.y * 400;
      c.fillStyle = '#fff';
      c.strokeStyle = '#000';
      c.lineWidth = 3;
      c.beginPath();
      [[0, 0], [0, 46], [11, 36], [20, 56], [29, 52], [20, 33], [35, 33]].forEach(([a, b]) => c.lineTo(x + a, y + b));
      c.closePath(); c.stroke(); c.fill();
    }],
    /* thirteen notes, the same ones a drag plays from left to right */
    keys: [1040, 420, (c, env) => {
      wipe(c, '#0d0c12');
      const lit = env.down ? Math.floor(Math.min(0.999, Math.max(0, env.hand.x)) * 13) : -1;
      for (let i = 0; i < 13; i++) {
        c.fillStyle = i === lit ? '#ff9a5c' : '#e9e4da';
        c.fillRect(i * 80 + 2, 60, 76, 356);
      }
      for (let i = 0; i < 12; i++) {
        if (i % 7 === 2 || i % 7 === 6) continue;
        c.fillStyle = '#0d0c12';
        c.fillRect(i * 80 + 55, 60, 50, 214);
      }
      c.fillStyle = '#ff9a5c';
      for (let x = 0; x < 1040; x += 10) {
        const h = 4 + Math.abs(Math.sin(x * 0.021 + env.t * 4) * Math.sin(x * 0.006 - env.t * 1.7)) * (env.down ? 44 : 14);
        c.fillRect(x, 54 - h, 6, h);
      }
    }],
    /* TokenWatch counts tokens; this counts what the visitor has burned here */
    meter: [512, 512, (c, env) => {
      wipe(c, '#0a0908');
      c.fillStyle = '#f29d29';
      c.font = `30px ${mono}`;
      c.fillText('burned by you', 34, 66);
      const n = Math.round(env.torn).toLocaleString('en-US');
      c.font = `400 100px ${serif}`;
      c.font = `400 ${Math.min(170, (100 * 440) / c.measureText(n).width)}px ${serif}`;
      c.fillStyle = '#ece7dd';
      c.fillText(n, 30, 216);
      c.font = `30px ${mono}`;
      c.fillText('pixels', 34, 266);
      env.bars.forEach((v, i) => {
        c.fillStyle = ['#f29d29', '#7a6bfa', '#29bd85', '#29b8e6'][i % 4];
        const h = 6 + v * 170;
        c.fillRect(34 + i * 19, 480 - h, 13, h);
      });
    }],
    /* the topics are sweepdeck's own */
    sweep: [900, 620, (c, env) => {
      wipe(c, '#000');
      const topics = ['agents', 'audio & MIDI', 'cameras & film', 'local AI', 'terminal', 'Apple Watch', 'creative code', 'developer perks', 'typography'];
      const at = Math.floor(Math.min(0.999, Math.max(0, env.hand.y)) * topics.length);
      c.font = `34px ${mono}`;
      c.fillStyle = '#9f9f9f';
      c.fillText('$ sweepdeck', 36, 58);
      topics.forEach((topic, i) => {
        const y = 118 + i * 55;
        if (i === at) { c.fillStyle = '#fff'; c.fillRect(20, y - 38, 860, 52); }
        c.fillStyle = i === at ? '#000' : '#cdcdcd';
        c.fillText(topic, 36, y);
        for (let k = 0; k < 14; k++) {
          c.globalAlpha = Math.sin(i * 7 + k * 3 + Math.floor(env.t * 3 + i)) > 0.2 ? 1 : 0.2;
          c.fillRect(430 + k * 31, y - 23, 22, 22);
        }
        c.globalAlpha = 1;
      });
    }],
    food: [512, 512, (c, env) => {
      wipe(c, '#14110f');
      c.translate(256, 256);
      const a = env.t * 1.6;
      const sweep = c.createConicGradient(a, 0, 0);
      sweep.addColorStop(0, 'rgba(183,217,138,0)');
      sweep.addColorStop(0.7, 'rgba(183,217,138,0)');
      sweep.addColorStop(1, 'rgba(183,217,138,.55)');
      c.fillStyle = sweep;
      c.beginPath(); c.arc(0, 0, 236, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(183,217,138,.4)';
      c.lineWidth = 3;
      [78, 157, 236].forEach((r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); });
      for (let i = 0; i < 11; i++) {
        const b = i * 2.4;
        const r = 50 + ((i * 67) % 170);
        const since = ((a - b) % TAU + TAU) % TAU;
        c.globalAlpha = Math.max(0.12, 1 - since / 4);
        c.fillStyle = i % 3 ? '#e8a37c' : '#b7d98a';
        c.beginPath(); c.arc(Math.cos(b) * r, Math.sin(b) * r, 9 + (since < 0.5 ? 9 : 0), 0, TAU); c.fill();
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
    }]
  };

  /* ---------------- the stops ---------------- */
  /* loops: what is played here comes round again. soft: a drag plays more than
     it tears. beat: a heart sets the pace.
     pane: art (file in assets/worlds, a path, or ink:name), w (1 = half the
     stage's height), at [x, y, z], yaw, roll, uv [x, y, w, h], round, rim */
  const watch = { round: 0.23, rim: 0.045, crown: true };
  const phone = { round: 0.13, rim: 0.028 };
  const mac = { round: 0.018, rim: 0.006 };
  const loose = { round: 0, rim: 0, cut: true };
  const cell = (n, of) => [n / of, 0, 1 / of, 1];
  const site = (name) => `assets/${name}.webp`;

  const LIST = [
    { key: 'cyberdeck', name: 'sarin grey', label: 'home', tone: 110 },
    {
      key: 'grey-pulse', name: 'grey.pulse', line: 'Your heartbeat runs the music. Apple Watch.',
      tone: 98, back: 0, ink: ['#a99cff', '#8df7ff', '#ff4a9e'], beat: true,
      panes: [
        { art: 'pulse', uv: (env) => cell(Math.min(3, Math.floor(env.heat * 4)), 4), w: 0.98, at: [0, 0.02, 0.25], yaw: -0.28, ...watch },
        { art: 'pulse', uv: cell(1, 4), w: 0.52, at: [-1.16, 0.2, -0.25], yaw: 0.5, roll: 0.08, ...watch },
        { art: 'pulse', uv: cell(3, 4), w: 0.52, at: [1.16, 0.1, -0.35], yaw: -0.6, roll: -0.08, ...watch }
      ]
    },
    {
      key: 'grey-tape', name: 'grey.tape', line: 'A four-track live looper for watch, iPhone and Mac.', loops: true,
      tone: 116.5, back: 1, ink: ['#ece7dd', '#8df7ff', '#ff3b6b'],
      panes: [
        { art: 'tape-mac', w: 1.75, at: [0.32, 0.1, -0.35], yaw: -0.3, ...mac },
        { art: 'tape', uv: (env) => cell(Math.floor(env.t / 3) % 3, 3), w: 0.66, at: [-0.82, -0.02, 0.4], yaw: 0.34, roll: 0.05, ...watch },
        { art: 'tape-iphone', w: 0.42, at: [1.18, 0, 0.3], yaw: -0.5, ...phone }
      ]
    },
    {
      key: 'island', name: 'Island', line: 'The Mac’s notch, alive. With effects for every window, cursor and desktop.',
      tone: 130.8, back: 5, ink: ['#38e0ff', '#a24bff', '#ff4ad2'],
      panes: [
        { art: 'island.mp4', w: 1.34, at: [-0.28, 0.06, 0.05], yaw: 0.24, ...mac },
        { art: 'island-lock', w: 0.66, at: [0.92, 0.12, 0.3], yaw: -0.4, roll: -0.03, round: 0.05, rim: 0.008 },
        { art: 'island-neon', w: 0.44, at: [-1.32, 0.14, -0.4], yaw: 0.6, round: 0.05, rim: 0.008 }
      ]
    },
    {
      key: 'sarin-loop', name: 'sarin.loop', line: 'Keyboard, live looper and effects rack for Mac.', loops: true,
      tone: 110, back: 2, ink: ['#5fe6ea', '#8d7bff', '#e07bc4'],
      panes: [
        { art: 'loop-looper', w: 1.62, at: [0, 0.04, 0.1], yaw: 0.2, ...mac },
        { art: 'loop-launch', w: 1.05, at: [-1.12, 0.2, -0.6], yaw: 0.62, ...mac },
        { art: 'loop-morph', w: 1.05, at: [1.14, 0.14, -0.6], yaw: -0.62, ...mac }
      ]
    },
    {
      key: 'watch-faces', name: 'watch faces', line: 'Every one a different way to lose time. Apple Watch.',
      tone: 146.8, back: 6, ink: ['#ff8a3c', '#a99cff', '#ece7dd'], orbit: true,
      panes: Array.from({ length: 36 }, (_, i) => ({
        art: 'dials', uv: [(i % 9) / 9, Math.floor(i / 9) / 4, 1 / 9, 1 / 4], w: 0.36, ...watch, crown: false
      }))
    },
    {
      key: 'prism', name: 'Prism', line: 'The room’s sound as light, on your phone.',
      tone: 123.5, back: 4, ink: ['#ff2fd0', '#38ff8a', '#3aa0ff'],
      panes: [
        { art: 'ink:prism', w: 0.66, at: [0.5, 0.02, 0], yaw: -0.36, ...phone },
        { art: 'figure', w: 0.98, at: [-0.34, 0.02, 0.35], yaw: 0.2, ...loose }
      ]
    },
    {
      key: 'sarinswarm', name: 'SarinSwarm', line: 'Any model, any agent. One swarm.', act: ['read', 'sarinswarm'],
      tone: 98, back: 8, ink: ['#8effb6', '#a99cff', '#60e1ff'], model: 'swarm',
      panes: [
        { art: 'swarm-splash', w: 1.3, at: [-0.98, 0.2, -0.5], yaw: 0.5, ...mac },
        { art: site('shots/swarm-cockpit'), w: 1.3, at: [0.98, 0.14, -0.5], yaw: -0.5, ...mac }
      ]
    },
    {
      key: 'greyvision', name: 'greyVISION', line: 'Tears images apart and rebuilds them, live. iPhone.', act: ['read', 'greyvision'],
      tone: 130.8, back: 9, ink: ['#b8ff5c', '#ece7dd', '#60e1ff'], model: 'eye',
      panes: [
        { art: 'vision-console', w: 0.6, at: [-1.02, 0.04, 0.05], yaw: 0.46, ...phone },
        { art: 'vision-effects', w: 0.6, at: [1.02, 0.04, 0.05], yaw: -0.46, ...phone },
        { art: 'vision-entry', w: 0.5, at: [-1.62, 0.12, -0.7], yaw: 0.6, ...phone }
      ]
    },
    {
      key: 'sarin-wav', name: 'sarin.wav', line: 'An audio workstation you play live. Mac.', loops: true,
      tone: 87.3, back: 3, ink: ['#ece7dd', '#ff4a9e', '#8df7ff'],
      panes: [{ art: 'wav-icon', w: 1.24, at: [0, 0.02, 0.25], yaw: 0, ...loose }]
    },
    {
      key: 'puff-wire', name: 'puff.wire', line: 'Control and light a Puffco Peak Pro over Bluetooth.', act: ['play', 'puff-wire', 'run the app'],
      tone: 110, back: 11, ink: ['#38d6c8', '#a24bff', '#ff9a5c'],
      panes: [
        { art: site('projects/puff-wire'), w: 1.5, at: [-0.2, 0.05, 0.1], yaw: 0.22, ...mac },
        { art: site('peek/puff-wire'), w: 1.0, at: [1.06, 0.16, -0.35], yaw: -0.5, ...mac }
      ]
    },
    {
      key: 'greyos', name: 'greyOS', line: 'An offensive OS forked from Kali.', act: ['read', 'greyos'],
      tone: 82.4, back: 10, ink: ['#ff3b6b', '#a99cff', '#ece7dd'], model: 'cyberdeck', panel: site('shots/greyos-vm-desktop'),
      panes: [
        { art: site('shots/greyos-vm-terminal'), w: 1.15, at: [-1.14, 0.24, -0.5], yaw: 0.55, ...mac },
        { art: site('shots/greyos-vm-overview'), w: 1.15, at: [1.14, 0.2, -0.5], yaw: -0.55, ...mac }
      ]
    },
    {
      key: 'sarinspot', name: 'SarinSpot', line: 'A Spotify theme with a live MilkDrop visualizer.', act: ['read', 'sarinspot'],
      tone: 146.8, back: 13, ink: ['#38ff8a', '#ff2fd0', '#ffd23c'], model: 'prism',
      panes: [
        { art: site('shots/spot-theme'), w: 1.25, at: [-1.02, 0.18, -0.45], yaw: 0.5, ...mac },
        { art: site('shots/spot-milkdrop'), w: 1.25, at: [1.02, 0.12, -0.45], yaw: -0.5, ...mac }
      ]
    },
    {
      key: 'cheetah-peach', name: 'Cheetah & Peach', line: 'A small world to walk through.', act: ['play', 'cheetah-peach', 'play the game'],
      tone: 164.8, back: 12, ink: ['#ffb08a', '#ff7f9e', '#ffe2b8'],
      panes: [{ art: site('peek/cheetah-peach'), w: 1.9, at: [0, 0.06, 0], yaw: 0.14, ...mac }]
    },
    {
      key: 'eyes', name: 'EYES', line: 'Every camera on one wall. Today they all watch you. Mac.',
      tone: 73.4, back: 7, ink: ['#ece7dd', '#ff3b3b', '#38ff8a'],
      panes: Array.from({ length: 9 }, (_, i) => {
        const x = i % 3;
        const y = Math.floor(i / 3);
        return {
          art: 'feed', w: 0.64, at: [(x - 1) * 0.71, (1 - y) * 0.43 + 0.09, 0.12 - Math.abs(x - 1) * 0.02], yaw: (1 - x) * 0.3, round: 0.012, rim: 0.008,
          uv: i === 4 ? [0, 0, 1, 0.62] : [0.06 + x * 0.24, 0.02 + y * 0.16, 0.4, 0.26], tally: i % 4 === 0
        };
      })
    },
    {
      key: 'watchpad', name: 'Watchpad', line: 'Your watch as the Mac’s trackpad.',
      soft: true, tone: 123.5, back: 15, ink: ['#8df7ff', '#a99cff', '#ece7dd'],
      panes: [
        { art: 'ink:pointer', w: 1.5, at: [0.42, 0.12, -0.25], yaw: -0.26, ...mac },
        { art: 'ink:watchpad', w: 0.7, at: [-0.86, -0.02, 0.35], yaw: 0.34, ...watch }
      ]
    },
    {
      key: 'sarinkeys', name: 'sarinkeys', line: 'My fork of Virtual FM-1, a software FM synth. Drag to play it.',
      soft: true, tone: 130.8, back: 14, ink: ['#ff9a5c', '#ffd23c', '#a99cff'],
      panes: [{ art: 'ink:keys', w: 2.3, at: [0, -0.02, 0.1], yaw: 0, tip: -0.5, round: 0.02, rim: 0.008 }]
    },
    {
      key: 'mari', name: 'Mari', line: 'Talk to models and work beside coding agents. Mac.', act: ['read', 'mari'],
      tone: 116.5, back: 16, ink: ['#ff9ec4', '#ffd6e6', '#a99cff'],
      panes: [{ art: site('projects/mari'), w: 1.36, at: [0, 0.04, 0.1], yaw: -0.24, ...mac }]
    },
    {
      key: 'tokenwatch', name: 'TokenWatch', line: 'What your AI agents burn, live in the Mac’s menu bar.',
      tone: 98, back: 17, ink: ['#f29d29', '#7a6bfa', '#29bd85'],
      panes: [{ art: 'ink:meter', w: 1.02, at: [0, 0.03, 0.2], yaw: 0.26, round: 0.05, rim: 0.012 }]
    },
    {
      key: 'sweeps', name: 'sweeps', line: 'CodingSweep, Sweeper and sweepdeck: new coding tools every morning, on iPhone, Mac and terminal.',
      tone: 110, back: 18, ink: ['#ece7dd', '#e6b062', '#8df7ff'],
      panes: [{ art: 'ink:sweep', w: 1.5, at: [0, 0.03, 0.15], yaw: -0.22, ...mac }]
    },
    {
      key: 'greyfood', name: 'GreyFood', line: 'Free food near you, and how to claim it. iPhone and Mac.',
      tone: 146.8, back: 19, ink: ['#b7d98a', '#e8a37c', '#ffe2b8'],
      panes: [{ art: 'ink:food', w: 1.12, at: [0, 0.03, 0.2], yaw: 0.22, round: 0.5, rim: 0.012 }]
    }
  ];

  /* ---------------- shaders ---------------- */
  const BACK_VERT = `#version 300 es
    void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
  const BACK = `#version 300 es
    precision highp float;
    uniform vec2 uRes, uHand;
    uniform float uLift, uT, uE, uBeat, uMix, uZoomA, uZoomB, uSpeed;
    uniform int uA, uB;
    uniform vec3 uInkA[3], uInkB[3];
    out vec4 color;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return v; }
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    float line(float d, float w) { return w / (abs(d) + w * .6); }
    float ecg(float x) {
      x = fract(x);
      return exp(-pow((x - .3) * 40., 2.)) - .4 * exp(-pow((x - .345) * 40., 2.)) + .22 * exp(-pow((x - .55) * 13., 2.));
    }
    vec3 scene(int m, vec2 p, vec3 a, vec3 b, vec3 c) {
      float r = length(p), th = atan(p.y, p.x), T = uT;
      vec3 o = vec3(0);
      if (m == 0) { /* heartbeats */
        for (int i = 0; i < 6; i++) {
          float k = float(i), y = p.y + .62 - k * .27;
          float f = ecg(p.x * (.55 + k * .05) - T * .42 + k * .37) * (.2 + uBeat * .12 + uE * .2);
          o += mix(a, b, k / 5.) * line(y - f, .0035) * (.3 + .7 * fract(p.x * .4 - T * .3 + k * .2)) * .6;
        }
        o += c * exp(-abs(r - (1. - uBeat) * 2.2) * 9.) * uBeat * .5;
      } else if (m == 1) { /* two runs of tape */
        for (int i = 0; i < 2; i++) {
          float s = i == 0 ? 1. : -1.;
          vec2 q = rot(-.16 * s) * p; q.y -= .5 * s; q.x += T * .34 * s;
          float strip = step(abs(q.y), .2), hole = step(abs(abs(q.y) - .165), .017) * step(.45, fract(q.x * 9.));
          float mark = step(.72, hash(floor(q * vec2(7., 24.)))) * step(abs(q.y), .13);
          o = mix(o, i == 0 ? a * .8 : b * .62, strip);
          o = mix(o, mix(vec3(.02), c, step(.5, hash(floor(q * vec2(7., 24.)) + 3.))), max(hole, mark * strip) );
          o += c * strip * line(q.y - .1 * sin(q.x * 7.) * sin(q.x * 2.3 + T), .003) * .4;
        }
      } else if (m == 2) { /* ribbons */
        for (int i = 0; i < 16; i++) {
          float k = float(i) / 16.;
          float f = sin(p.x * 1.2 + T * .35 + k * 1.7) * .42 + sin(p.x * 2.3 - T * .22 + k * 3.) * (.2 + uE * .3);
          o += mix(mix(a, b, smoothstep(0., .5, k)), c, smoothstep(.5, 1., k)) * line(p.y - f - (k - .5) * .5, .0016) * .55;
        }
      } else if (m == 3) { /* a spectrum of blocks */
        vec2 g = vec2(22., 30.), id = floor(p * g), f = fract(p * g);
        float h = noise(vec2(id.x * .32, T * 1.6)) * noise(vec2(id.x * .07 + 9., T * .5)) * (1.5 + uE * 1.6 + uBeat);
        float on = step(abs(id.y / g.y), h), box = step(.12, f.x) * step(.2, f.y);
        vec3 k = mix(a, b, smoothstep(.2, .9, abs(id.y / g.y)));
        o = k * on * box * (.2 + .5 * hash(id + floor(T * 9.)));
        o += c * step(.985, hash(vec2(id.y, floor(T * 12.)))) * .5;
      } else if (m == 4) { /* light round a hole */
        float swirl = th + log(r + .02) * 1.9 - T * .35;
        float hole = smoothstep(.46 - uE * .16, .62, r) * exp(-max(0., r - .6) * 1.15);
        vec3 hue = .5 + .5 * cos(swirl + vec3(0., 2.1, 4.2) + T * .2);
        float thread = pow(.5 + .5 * sin(swirl * 34. + noise(p * 5.) * 5.), 3.) * .8 + .35;
        o = hue * hole * thread * (1. + uE);
      } else if (m == 5) { /* caustics */
        vec2 q = p * 2.1, i = floor(q), f = fract(q); float d1 = 9., d2 = 9.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y); float h = hash(i + g);
          float d = length(g + .5 + .42 * sin(T * .7 + TAU_ * vec2(h, fract(h * 17.))) - f);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        o = mix(a, b, smoothstep(-1., 1., p.x + sin(T * .3))) * (exp(-(d2 - d1) * 13.) * .75 + .04);
        vec2 n = abs(p - vec2(0., 1. - uLift)) - vec2(.34 + uE * .3 + uBeat * .1, .06);
        float d = length(max(n, 0.)) - .05; o = d < 0. ? vec3(0) : o + c * exp(-d * 24.) * 1.1;
      } else if (m == 6) { /* clockwork */
        for (int i = 0; i < 6; i++) {
          float k = float(i), n = 12. * (k + 1.), R = .3 + k * .29;
          float s = mod(k, 2.) * 2. - 1., x = abs(fract((th + T * .08 * s * (1. + k * .3)) / TAU_ * n) - .5) / n * TAU_ * R;
          o += mix(a, b, mod(k, 2.)) * smoothstep(.006, .002, x) * step(abs(r - R), .035 + .03 * step(4.5, k)) * .8;
          o += c * line(r - R - .07, .0009) * .25;
        }
      } else if (m == 7) { /* a wall of dead channels */
        vec2 g = vec2(5., 5.6), id = floor(p * g), f = fract(p * g);
        float live = step(.55, hash(id + floor(T * .5 + hash(id) * 4.))), s = hash(floor(p * 190.) + floor(T * 24.));
        float in_ = step(.03, f.x) * step(.03, f.y) * step(f.x, .97) * step(f.y, .97);
        o = a * in_ * (live * s * .28 + .035) * (.7 + .3 * sin(p.y * 420.));
        o += b * step(.9, f.x) * step(f.x, .94) * step(.86, f.y) * step(f.y, .93) * live;
      } else if (m == 8) { /* a flock */
        for (int i = 0; i < 3; i++) {
          float k = float(i); vec2 q = rot(.3 * k + .1) * p * (3.5 + k * 2.4) + vec2(T * (.5 - .2 * k), sin(T * .4 + k));
          vec2 id = floor(q), f = fract(q) - .5; float h = hash(id + k * 7.);
          f += .3 * vec2(sin(T * 1.3 + h * 40.), cos(T + h * 23.));
          f = rot(h * 6. + sin(T + h * 9.)) * f;
          float tri = max(abs(f.x) * 1.6 + f.y * .8, -f.y) - .075;
          o += (h > .6 ? a : h > .3 ? b : c) * smoothstep(.02, 0., tri) * (.9 - k * .24);
        }
      } else if (m == 9) { /* contours */
        float h = fbm(p * 1.5 + vec2(T * .06, -T * .04)) + .16 * exp(-dot(p - uHand, p - uHand) * 5.);
        float e = abs(fract(h * 15.) - .5) / max(1e-4, fwidth(h * 15.));
        o = mix(a * .85, b * .4, smoothstep(.35, .6, h)) * smoothstep(1.6, .4, e) * .7;
        o += a * step(.992, hash(floor(p * 34.) + floor(T * 4.))) * .7;
      } else if (m == 10) { /* the floor */
        float y = p.y + .12; vec2 q = vec2(p.x / max(.02, abs(y)), 1. / max(.02, abs(y)) + T * 1.1 * sign(-y));
        vec2 w = fwidth(q), g = abs(fract(q * vec2(2.2, .9)) - .5) ;
        float l = max(smoothstep(.5 - w.x * 4., .5, g.x), smoothstep(.5 - w.y * 2., .5, g.y));
        o = mix(a, b, smoothstep(-1.2, 1.2, p.x)) * l * smoothstep(0., .5, abs(y)) * .75;
        o += a * exp(-abs(y) * 16.) * .6 + c * step(.997, hash(floor(p * 90.))) * .5 * step(0., y);
      } else if (m == 11) { /* vapour */
        vec2 q = p * 1.2; q.y -= T * .13; float f = fbm(q + 1.7 * vec2(fbm(q * 1.3 + T * .05), fbm(q + 5. - T * .04)));
        o = mix(a, b, smoothstep(-1., 1., p.x + f)) * smoothstep(.34, .85, f) * 1.15 + c * smoothstep(.62, .9, f) * .5;
      } else if (m == 12) { /* a low sun, in few colours */
        vec2 q = floor(p * 74.) / 74.; float d = length(q - vec2(0., .1)) - .74;
        float bayer = fract(dot(floor(p * 74.), vec2(.5, .25)) + .125 * mod(floor(p.y * 74.), 4.));
        float sky = smoothstep(-.9, 1.1, q.y), band = step(.5, fract(q.y * 9. + T * .3)) * step(q.y, .1);
        o = mix(b, vec3(.09, .04, .12), step(bayer, sky)) * .8; o = mix(o, mix(c, a, step(bayer, .5 - q.y)), step(d, 0.) * (1. - band));
        o = mix(o, vec3(.1, .03, .09), step(q.y, -.38 + .12 * noise(vec2(q.x * 3. + T * .1, 1.))));
        o *= .72;
      } else if (m == 13) { /* a folded preset */
        float n = 6.; th = abs(mod(th + T * .1, TAU_ / n) - 3.14159 / n); vec2 q = vec2(cos(th), sin(th)) * r;
        for (int i = 0; i < 4; i++) { q = abs(q) - vec2(.34, .16 + .06 * sin(T * .5)); q = rot(.6 + T * .06) * q * 1.32; }
        float f = sin(q.x * 5. + T) * cos(q.y * 5. - T * .7);
        o = (a * smoothstep(.2, 1., f) + b * smoothstep(.2, 1., -f)) * .6 + c * line(length(q) - .7, .012) * .4;
        o *= smoothstep(1.9, .2, r);
      } else if (m == 14) { /* two operators */
        float I = 2. + 5. * abs(uHand.x) + uE * 6.;
        for (int i = 0; i < 9; i++) {
          float k = float(i) - 4., f = sin(p.x * 5. + T + k * .2 + I * sin(p.x * 3. * (1. + abs(k) * .25) - T * .6)) * .13;
          o += mix(a, b, abs(k) / 4.) * line(p.y - k * .22 - f, .002) * .6;
        }
      } else if (m == 15) { /* touches */
        for (int i = 0; i < 4; i++) {
          float k = float(i), w = fract(T * .4 + k * .25); vec2 h = i == 0 ? uHand : vec2(sin(k * 5. + T * .3), cos(k * 3. + T * .2) * .6);
          o += mix(a, b, k / 3.) * exp(-abs(length(p - h) - w * 1.5) * 26.) * (1. - w) * .8;
        }
        vec2 g = abs(fract(p * 9.) - .5); o += c * smoothstep(.09, .04, length(g)) * .16;
      } else if (m == 16) { /* petals */
        for (int i = 0; i < 4; i++) {
          float k = float(i); vec2 q = p * (2. + k * 1.3); q += vec2(T * .22 + sin(T * .5 + k) * .3, T * (.42 - k * .05));
          vec2 id = floor(q), f = fract(q) - .5; float h = hash(id + k * 3.);
          f = rot(h * 6.28 + T * (h - .5) * 2.) * (f - .24 * vec2(sin(h * 50.), cos(h * 71.)));
          f.x *= 1.2 + 1.2 * abs(sin(T * 1.1 + h * 30.)); float d = length(f * vec2(1.7, 1.)) - .13 * step(.35, h) + .05 * smoothstep(.05, .0, abs(f.x)) * step(.05, f.y);
          o = mix(o, mix(a, b, h) * (.95 - k * .18), smoothstep(.02, 0., d) * step(.35, h));
        }
      } else if (m == 17) { /* falling figures */
        vec2 g = vec2(15., 9.); float col = floor(p.x * g.x), v = .5 + hash(vec2(col, 3.)) * 1.4 + uE * 2.;
        vec2 q = vec2(p.x * g.x, p.y * g.y + T * v * 2. + hash(vec2(col, 8.)) * 40.), id = floor(q), f = fract(q);
        int d = int(hash(id + floor(T * 2. * hash(id))) * 10.);
        int n[10] = int[10](31599, 9879, 29671, 29647, 23497, 31183, 31215, 29257, 31727, 31695);
        ivec2 c3 = ivec2(floor((f - vec2(.2, .14)) / vec2(.6, .72) * vec2(3., 5.)));
        float on = (c3.x >= 0 && c3.x < 3 && c3.y >= 0 && c3.y < 5) ? float((n[d] >> (c3.y * 3 + 2 - c3.x)) & 1) : 0.;
        float h = hash(vec2(col, 5.)); o = (h > .75 ? b : h > .6 ? c : a) * on * (.12 + .75 * pow(fract(id.y * .11 + h), 3.));
      } else if (m == 18) { /* lists scrolling by */
        vec2 q = vec2(p.x * 1.0, p.y + T * .1); float row = floor(q.y * 26.), f = fract(q.y * 26.);
        float col = floor((p.x + 3.) / .85), x = fract((p.x + 3.) / .85), len = .2 + .7 * hash(vec2(row, col + floor(T * .2)));
        float word = step(.18, hash(vec2(floor(x * 26.), row + col * 9.)));
        float hot = step(.95, hash(vec2(row, col)));
        o = mix(a * .3, b, hot) * step(.3, f) * step(x, len) * word;
        o += c * exp(-abs(p.y - 1.2 + fract(T * .16) * 2.6) * 30.) * .4;
      } else { /* a town, from above */
        vec2 q = rot(.4) * p * 5. + T * .12, id = floor(q), f = fract(q); float h = hash(id);
        float road = step(.12, f.x) * step(.12, f.y), ping = fract(T * .5 + h * 7.);
        o = mix(vec3(.0), a * .13, road * step(.25, h));
        if (h > .82) o += (h > .92 ? b : a) * (smoothstep(.09, .06, length(f - .55)) + exp(-abs(length(f - .55) - ping * .5) * 40.) * (1. - ping));
        o += c * exp(-abs(r - fract(T * .22) * 2.4) * 16.) * .25;
      }
      return o;
    }
    void main() {
      vec2 p = (gl_FragCoord.xy / uRes * 2. - 1.) * vec2(uRes.x / uRes.y, 1.); p.y -= uLift;
      float cell = hash(floor(gl_FragCoord.xy / uRes.y * 34.) + 2.);
      bool next = cell < uMix;
      int m = next ? uB : uA;
      vec2 q = p * (next ? uZoomB : uZoomA);
      if (m < 0) { color = vec4(0); return; }
      vec3 o = next ? scene(m, q, uInkB[0], uInkB[1], uInkB[2]) : scene(m, q, uInkA[0], uInkA[1], uInkA[2]);
      o = o / (1. + max(o.r, max(o.g, o.b)) * .35);
      o *= .8 * (1. - .35 * smoothstep(.6, 2.1, length(p)));
      color = vec4(max(o, vec3(.027, .027, .039)), 1.);
    }`.replaceAll('TAU_', '6.28318');

  const SLAB_VERT = `#version 300 es
    precision highp float;
    uniform vec3 uAt, uTurn, uGroup;       /* group: yaw, pitch, distance */
    uniform vec2 uSize, uCells;
    uniform float uAspect, uLift, uBreak, uDeep, uSeed;
    out vec2 vUv; out vec3 vNormal; out float vDepth;
    vec3 rx(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
    vec3 ry(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
    vec3 rz(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
    vec3 hash(float n) { return fract(sin(vec3(n, n + 1.7, n + 4.1) * vec3(12.99, 78.23, 37.71)) * 43758.5); }
    void main() {
      int v = gl_VertexID; vec2 corner = vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5);
      float n = float(gl_InstanceID); vec2 cell = vec2(mod(n, uCells.x), floor(n / uCells.x));
      vUv = (cell + corner) / uCells;
      vec2 mid = ((cell + .5) / uCells - .5) * uSize;
      vec3 p = vec3((corner - .5) / uCells * uSize, 0.), nrm = vec3(0, 0, 1), h = hash(n + uSeed);
      if (uBreak > 0.) {
        vec3 a = (h - .5) * uBreak * 9.;
        p = rz(ry(rx(p, a.x), a.y), a.z); nrm = rz(ry(rx(nrm, a.x), a.y), a.z);
        p += vec3(mid * 1.6 + (h.xy - .5) * 1.1, .15 + h.z * 1.5) * uBreak * (.5 + h.x);
      }
      p += vec3(mid, uDeep);
      p = ry(rx(rz(p, uTurn.z), uTurn.y), uTurn.x) + uAt; nrm = ry(rx(rz(nrm, uTurn.z), uTurn.y), uTurn.x);
      p = rx(ry(p, uGroup.x), uGroup.y); nrm = rx(ry(nrm, uGroup.x), uGroup.y);
      p.z += uGroup.z;
      float w = 2.6 - p.z;
      vNormal = nrm; vDepth = w;
      gl_Position = vec4(p.x * 2.6 / uAspect, p.y * 2.6 + uLift * w, (w * .9 - .1), w);
    }`;
  const SLAB = `#version 300 es
    precision highp float;
    in vec2 vUv; in vec3 vNormal; in float vDepth;
    uniform sampler2D uArt; uniform vec4 uCrop; uniform vec2 uSize;
    uniform float uRound, uRim, uTear, uTime, uFade; uniform int uKind; /* 0 screen, 1 cut-out, 2 edge */
    uniform vec3 uGlow;
    out vec4 color;
    float hash(float n) { return fract(sin(n * 91.7) * 43758.5); }
    void main() {
      vec2 p = (vUv - .5) * uSize, h = uSize * .5;
      float rim = uRim, rad = uRound * min(uSize.x, uSize.y);
      vec2 q = abs(p) - h + rad; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - rad;
      float aa = fwidth(d), inside = 1. - smoothstep(-aa, 0., d);
      float fog = exp(-max(0., vDepth - 3.4) * .24) * smoothstep(.12, .5, vDepth) * uFade;
      if (uKind != 1 && inside <= 0.) discard;
      float facing = abs(vNormal.z), glare = pow(max(0., 1. - abs(dot(vNormal.xy, vec2(.8, .5)) * 2.6 + p.x * .7 - p.y * .9 - .25) * 2.2), 3.);
      if (uKind == 2) { color = vec4(mix(vec3(.05, .05, .07), vec3(.36, .35, .42) + uGlow * .3, .25 + .5 * abs(vNormal.x)) * fog, 1.) * inside; return; }
      vec2 uv = (p / (h - rim)) * .5 + .5; uv.y = 1. - uv.y;
      float row = floor(uv.y * 30.) + floor(uTime * 14.) * 31.;
      float slip = step(1. - uTear * .8, hash(row)) * (hash(row + 5.) - .5) * uTear * .5;
      vec2 at = vec2(uv.x + slip, uv.y); float split = .0015 + uTear * .02;
      vec4 mid = texture(uArt, uCrop.xy + clamp(at, 0., 1.) * uCrop.zw);
      vec4 red = texture(uArt, uCrop.xy + clamp(at + vec2(split, 0.), 0., 1.) * uCrop.zw), blue = texture(uArt, uCrop.xy + clamp(at - vec2(split, 0.), 0., 1.) * uCrop.zw);
      if (uKind == 1) { float a = max(mid.a, max(red.a, blue.a) * .8); color = vec4(red.r, mid.g, blue.b, a) * fog; return; }
      vec3 o = vec3(red.r, mid.g, blue.b) * (.55 + .45 * facing) + vec3(.5, .52, .6) * glare * .28;
      float edge = smoothstep(-rim - aa, -rim, d);
      o = mix(o, mix(vec3(.13, .125, .16), vec3(.72, .7, .78), pow(.5 + .5 * sin(atan(p.y, p.x) * 2. + vNormal.x * 5. + .6), 2.)) + uGlow * .12, edge);
      color = vec4(o * fog, 1.) * inside;
    }`;
  const DUST_VERT = `#version 300 es
    uniform float uAspect, uLift, uGo, uSpeed; out float vA;
    float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    void main() {
      float n = float(gl_VertexID / 2), tail = float(gl_VertexID & 1);
      float z = mod(hash(n + .5) * 16. + uGo, 16.) - 13.5 - tail * (.03 + abs(uSpeed) * .22);
      float a = hash(n) * 6.283, r = .35 + hash(n + 9.) * 3.4;
      float w = 2.6 - z;
      gl_Position = vec4(cos(a) * r * 2.6 / uAspect, sin(a) * r * 2.6 + uLift * w, 0., w);
      vA = (1. - tail) * smoothstep(16., 5., w) * (.25 + min(1., abs(uSpeed) * .3));
    }`;
  const DUST = `#version 300 es
    precision mediump float; in float vA; uniform vec3 uInk; out vec4 color;
    void main() { color = vec4(uInk * vA, vA); }`;

  /* ---------------- the renderer ---------------- */
  const stage = () => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) return null;

    const program = (vertex, fragment) => {
      const id = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(id, s);
      }
      gl.linkProgram(id);
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
        throw new Error(gl.getAttachedShaders(id).map((s) => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(id));
      }
      const places = {};
      return { id, at: (name) => (places[name] ??= gl.getUniformLocation(id, name)) };
    };
    const back = program(BACK_VERT, BACK);
    const slab = program(SLAB_VERT, SLAB);
    const dust = program(DUST_VERT, DUST);
    const vao = gl.createVertexArray();

    /* ---- art ---- */
    const upload = (tex, source, mip) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    };
    const texture = (mip) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    const art = new Map(); /* name → { tex, shape, ready, draw?, video? } */
    const fetchArt = (name) => {
      if (art.has(name)) return art.get(name).ready;
      const entry = { tex: null, shape: 1, at: -1 };
      art.set(name, entry);
      if (name.startsWith('ink:')) {
        const [w, h, draw] = INK[name.slice(4)];
        const c = paper(w, h).getContext('2d');
        Object.assign(entry, { tex: texture(false), shape: h / w, ready: Promise.resolve(), refresh(env) { draw(c, env); upload(entry.tex, c.canvas); } });
      } else if (name === 'feed') {
        Object.assign(entry, { tex: texture(false), shape: 0.62, ready: Promise.resolve(), refresh(env) { upload(entry.tex, env.feed); } });
      } else if (name.endsWith('.mp4')) {
        const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: A + name });
        entry.video = video;
        entry.ready = new Promise((done, fail) => {
          video.addEventListener('error', () => fail(new Error(name)), { once: true });
          video.addEventListener('loadeddata', () => {
            if (art.get(name) !== entry) return;
            entry.shape = video.videoHeight / video.videoWidth;
            entry.tex = texture(false);
            upload(entry.tex, video);
            done();
          }, { once: true });
        });
        entry.refresh = () => { if (entry.tex && video.readyState > 1) upload(entry.tex, video); };
      } else {
        const image = Object.assign(new Image(), { src: name.includes('/') ? name : `${A}${name}.webp` });
        entry.ready = image.decode().then(() => {
          if (art.get(name) !== entry) return;
          entry.shape = image.naturalHeight / image.naturalWidth;
          entry.tex = texture(true);
          upload(entry.tex, image, true);
        });
      }
      return entry.ready;
    };
    const wanted = (stop) => [...new Set((stop.panes || []).map((p) => p.art))];
    const load = (index) => {
      const near = [0, 1, -1].map((d) => LIST[(index + d + LIST.length) % LIST.length]);
      const keep = new Set(near.flatMap(wanted));
      for (const [name, entry] of art) {
        if (keep.has(name)) continue;
        if (entry.tex) gl.deleteTexture(entry.tex);
        entry.video?.removeAttribute('src');
        entry.video?.load();
        art.delete(name);
      }
      const now = Promise.allSettled(wanted(near[0]).map(fetchArt));
      now.then(() => near.slice(1).forEach((s) => wanted(s).forEach((n) => fetchArt(n).catch(() => {}))));
      return now;
    };

    /* ---- names ---- */
    const names = new Map();
    const nameOf = (stop, tall) => {
      const id = stop.key + tall;
      if (names.has(id)) return names.get(id);
      const lines = tall ? stop.name.split(/(?=\.)| (?=\S{4})/) : [stop.name];
      const c = paper(8, 8).getContext('2d');
      const set = () => { c.font = `400 300px ${serif}`; if ('letterSpacing' in c) c.letterSpacing = '-10px'; };
      set();
      const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 40;
      c.canvas.width = Math.ceil(w);
      c.canvas.height = 330 + (lines.length - 1) * 235;
      set();
      c.fillStyle = '#ece7dd';
      c.textAlign = 'center';
      lines.forEach((l, i) => c.fillText(l, w / 2, 245 + i * 235));
      const tex = texture(true);
      upload(tex, c.canvas, true);
      const made = { tex, shape: c.canvas.height / c.canvas.width, wide: c.canvas.width };
      names.set(id, made);
      return made;
    };

    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    LIST.forEach((stop) => { if (stop.ink) stop.rgb = stop.ink.map(rgb); });
    const BLACK = [0, 0, 0, 0, 0, 0, 0, 0, 0];

    const group = { yaw: 0, pitch: 0, vyaw: 0, vpitch: 0, blast: 0, power: 0, go: 0 };
    /* the shards leave fast, hang, and come home */
    const broken = () => {
      const b = group.blast;
      if (b <= 0) return 0;
      const out = Math.min(1, (1 - b) * 9);
      const home = Math.min(1, b * 1.7);
      return out * home * home * (3 - 2 * home) * group.power;
    };

    let W = 0;
    let H = 0;
    const drawStop = (stop, delta, env, lift, breakBy) => {
      const aspect = W / H;
      const tall = aspect < 0.9;
      const near = Math.min(1, 0.3 + aspect * 0.5);
      const spread = Math.min(1, aspect / 1.5);
      const go = -delta * 14 + env.settle * 0.35;
      const lean = env.lean;
      const parts = [];
      const name = nameOf(stop, tall);
      const deep = 3.5 / 2.6;
      const room = Math.min(2 * aspect * 0.93, (tall ? 1.05 : 1.2) / name.shape) * deep;
      parts.push({ tex: name.tex, crop: [0, 0, 1, 1], size: [room, room * name.shape], at: [lean.x * -0.03, tall ? 0.16 : 0.04, -0.9], turn: [0, 0, 0], kind: 1, cells: [Math.round(12 / name.shape / 2) || 6, 6], tear: env.tear * 0.5, round: 0, rim: 0, still: true });

      (stop.panes || []).forEach((pane, i) => {
        const entry = art.get(pane.art);
        if (!entry?.tex) return;
        if (entry.refresh && entry.at !== env.frame && (!entry.video || env.frame % 2)) { entry.at = env.frame; entry.refresh(env); }
        const crop = typeof pane.uv === 'function' ? pane.uv(env) : pane.uv || [0, 0, 1, 1];
        const shape = pane.art === 'feed' ? 0.62 : (entry.shape * crop[3]) / crop[2];
        let w = pane.w * near;
        let at;
        let yaw = pane.yaw || 0;
        let roll = pane.roll || 0;
        if (stop.orbit) {
          const row = i % 3;
          const a = (Math.floor(i / 3) / 12) * TAU + row * 0.35 + env.t * (0.14 + row * 0.03) * (row % 2 ? -1 : 1);
          at = [Math.cos(a) * 1.72 * Math.max(0.42, spread), (row - 1) * 0.52 + Math.sin(a * 2 + row) * 0.07 + 0.04, Math.sin(a) * 1.1 - 0.75];
          yaw = -Math.cos(a) * 0.55;
          /* they get out of the pointer's way */
          const dx = at[0] - env.point.x;
          const dy = at[1] - env.point.y;
          const flee = Math.exp(-(dx * dx + dy * dy) * 7) * 0.34 * env.near;
          at[0] += dx * flee * 2;
          at[1] += dy * flee * 2;
          at[2] += flee * 0.9;
          roll = flee * 1.6 * Math.sign(dx);
        } else {
          at = [pane.at[0] * spread, pane.at[1] * (tall ? 1.5 : 1) + Math.sin(env.t * 0.8 + i * 1.9) * 0.014, pane.at[2]];
          /* on a tall screen the side panes step up and down instead of out */
          if (tall && i && stop.panes.length < 9) at[1] += i % 2 ? 0.2 : -0.3;
          if (pane.art === 'feed') {
            const fit = spread * (tall ? 1.3 : 1);
            w = pane.w * fit;
            at = [pane.at[0] * fit, pane.at[1] * fit, pane.at[2]];
          }
          if (tall) w = Math.min(w, aspect * 2.05);
        }
        yaw += lean.x * 0.12;
        const turn = [yaw, -lean.y * 0.09 + (pane.tip || 0), roll];
        const swell = 1 + (stop.beat ? env.beat * 0.05 : 0);
        parts.push({
          tex: entry.tex, crop, at, turn, size: [w * swell, w * shape * swell], kind: pane.cut ? 1 : 0, round: pane.round, rim: pane.rim * near,
          cells: stop.orbit ? [3, 4] : pane.cut ? [14, 14] : [14, Math.max(4, Math.round(14 * shape))], tear: env.tear + (pane.cut ? env.beat * 0.2 + 0.04 : 0),
          thick: pane.cut ? 0 : stop.orbit ? 2 : 5, crown: pane.crown, seed: i * 31
        });
      });
      parts.sort((a, b) => a.at[2] - b.at[2]);

      gl.useProgram(slab.id);
      const u = slab.at;
      gl.uniform3f(u('uGroup'), group.yaw, group.pitch, go);
      gl.uniform1f(u('uAspect'), aspect);
      gl.uniform1f(u('uLift'), lift);
      gl.uniform1f(u('uTime'), env.t);
      gl.uniform1f(u('uFade'), 1);
      gl.uniform3fv(u('uGlow'), stop.rgb[0]);
      const quad = (part, kind, size, at, deep, cells, by) => {
        gl.uniform1i(u('uKind'), kind);
        gl.uniform2fv(u('uSize'), size);
        gl.uniform3fv(u('uAt'), at);
        gl.uniform1f(u('uDeep'), deep);
        gl.uniform2fv(u('uCells'), cells);
        gl.uniform1f(u('uBreak'), by);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cells[0] * cells[1]);
      };
      for (const part of parts) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, part.tex);
        gl.uniform1i(u('uArt'), 0);
        gl.uniform4fv(u('uCrop'), part.crop);
        gl.uniform3fv(u('uTurn'), part.turn);
        gl.uniform1f(u('uRound'), part.round);
        gl.uniform1f(u('uRim'), part.rim);
        gl.uniform1f(u('uTear'), Math.min(1, part.tear));
        gl.uniform1f(u('uSeed'), part.seed || 0);
        if (!breakBy) {
          if (part.crown) {
            const side = Math.cos(part.turn[0]) * (part.size[0] / 2 + 0.012);
            const into = -Math.sin(part.turn[0]) * (part.size[0] / 2);
            quad(part, 2, [0.05 * near, 0.17 * near], [part.at[0] + side, part.at[1] + part.size[1] * 0.2, part.at[2] + into - 0.03], 0, [1, 1], 0);
          }
          for (let k = part.thick || 0; k > 0; k--) quad(part, 2, part.size, part.at, -k * 0.012, [1, 1], 0);
        }
        quad(part, part.kind, part.size, part.at, 0, breakBy ? part.cells : [1, 1], breakBy * (part.still ? 0.45 : 1));
      }
    };

    return {
      canvas,
      load,
      turn(dx, dy) { group.vyaw += dx * 0.0007; group.vpitch += dy * 0.0005; },
      shatter(power) { group.blast = 1; group.power = 0.45 + power * 0.28; },
      busy: () => group.blast > 0 || Math.abs(group.vyaw) + Math.abs(group.vpitch) > 1e-3,
      /* from and to are indexes; t runs 0 to 1 between them; way is 1 or -1 */
      render(w, h, dt, { from, to, t, way, speed }, env) {
        if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; }
        group.yaw += group.vyaw;
        group.pitch = Math.max(-0.8, Math.min(0.8, group.pitch + group.vpitch));
        const home = Math.round(group.yaw / TAU) * TAU;
        group.yaw += (home - group.yaw) * Math.min(1, dt * 1.4);
        group.pitch -= group.pitch * Math.min(1, dt * 1.4);
        group.vyaw *= 0.93;
        group.vpitch *= 0.93;
        group.blast = Math.max(0, group.blast - dt * 0.52);
        group.go += dt * (0.35 + speed * 14);

        const a = LIST[from];
        const b = LIST[to];
        const lift = H > W ? 0.34 : 0.14;
        gl.viewport(0, 0, W, H);
        gl.bindVertexArray(vao);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);

        gl.useProgram(back.id);
        const u = back.at;
        gl.uniform2f(u('uRes'), W, H);
        gl.uniform2f(u('uHand'), env.point.x, env.point.y);
        gl.uniform1f(u('uLift'), lift);
        gl.uniform1f(u('uT'), env.t % 1000);
        gl.uniform1f(u('uE'), env.heat);
        gl.uniform1f(u('uBeat'), env.beat);
        gl.uniform1f(u('uMix'), Math.max(0, Math.min(1, t * 2 - 0.5)));
        gl.uniform1f(u('uZoomA'), Math.exp(-t * way * 1.6));
        gl.uniform1f(u('uZoomB'), Math.exp((1 - t) * way * 1.6));
        gl.uniform1i(u('uA'), a.back ?? -1);
        gl.uniform1i(u('uB'), b.back ?? -1);
        gl.uniform3fv(u('uInkA'), a.rgb?.flat() || BLACK);
        gl.uniform3fv(u('uInkB'), b.rgb?.flat() || BLACK);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        if (dt) {
          gl.useProgram(dust.id);
          gl.uniform1f(dust.at('uAspect'), W / H);
          gl.uniform1f(dust.at('uLift'), lift);
          gl.uniform1f(dust.at('uGo'), group.go % 16);
          gl.uniform1f(dust.at('uSpeed'), speed * 3);
          gl.uniform3fv(dust.at('uInk'), (t > 0.5 ? b : a).rgb?.[0] || [0.66, 0.61, 1]);
          gl.drawArrays(gl.LINES, 0, 520);
        }

        const by = broken();
        const stops = from === to ? [[a, 0]] : [[a, -t * way], [b, (1 - t) * way]];
        stops.sort((x, y) => y[1] - x[1]);
        for (const [stop, delta] of stops) if (stop.panes && delta > -0.3) drawStop(stop, delta, env, lift, by);

        for (const [name, entry] of art) {
          if (!entry.video) continue;
          const seen = stops.some(([s]) => wanted(s).includes(name)) && dt > 0;
          if (seen && entry.video.paused) entry.video.play().catch(() => {});
          if (!seen && !entry.video.paused) entry.video.pause();
        }
      },
      rest() { for (const entry of art.values()) entry.video?.pause(); }
    };
  };

  window.sarinWorlds = { list: LIST, stage };
})();
