/* worlds — every project as a place the splash can fly to.

   window.sarinWorlds.list holds the stops, in flight order; the first one is
   home, which showcase.js and muse.js draw themselves. window.sarinWorlds.stage()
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

   A stop's buttons are its `kit`, a list of groups:
     { id, pick: [[label, value]…], start }   one of these at a time
     { id, many: [[label, value]…], start }   any of these, on or off
     { tap: [[label, value]…] }               happens once
   What is chosen lives in `stop.dial`, which showcase.js writes. Here it steers
   `tint` (the three inks), `rate` (how fast the background runs), `knob` (one
   number for the shader), `arrange` (where panes go) and the live drawings.
   `links` are the ways out: `code` is a repository, `read` a case study.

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
    const held = pictures[name] ??= Object.assign(new Image(), { src: `${name.includes('/') ? 'assets/' : A}${name}.webp` });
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
    /* a small desktop; the buttons do to it what the watch does to the Mac */
    pointer: [640, 400, (c, env, dial) => {
      const g = c.createLinearGradient(0, 0, 640, 400);
      g.addColorStop(0, '#1b1433'); g.addColorStop(0.6, '#0c2430'); g.addColorStop(1, '#07070a');
      c.fillStyle = g;
      c.fillRect(0, 0, 640, 400);
      c.fillStyle = 'rgba(236,231,221,.85)';
      c.fillRect(0, 0, 640, 14);
      const act = recent(dial, 1.6);
      const swing = act.name === 'drag' ? Math.sin(Math.min(1, act.t / 1.2) * Math.PI) : 0;
      const down = act.name === 'scroll' ? 1 - (1 - Math.min(1, act.t)) ** 3 : 0;
      dial.rolled = (dial.rolled || 0) + (act.name === 'scroll' ? (1 - Math.min(1, act.t)) * 7 : 0);
      const x = env.hand.x * 640 + swing * 120;
      const y = env.hand.y * 400 - swing * 60;
      [[70, 70, 260, 170], [250, 150, 300, 190]].forEach(([wx, wy, w, h], i) => {
        if (i) { wx += swing * 120; wy -= swing * 60; }
        const near = x > wx && x < wx + w && y > wy && y < wy + h;
        const lit = near !== (i === 1 && act.name === 'click' && act.t < 0.5);
        c.fillStyle = lit ? '#a99cff' : i ? '#23202f' : '#191722';
        c.fillRect(wx, wy, w, h);
        c.save();
        c.beginPath(); c.rect(wx, wy + 16, w, h - 16); c.clip();
        c.fillStyle = lit ? 'rgba(7,7,10,.5)' : 'rgba(236,231,221,.24)';
        for (let k = -1; k < 12; k++) c.fillRect(wx + 18, wy + 34 + k * 22 - (dial.rolled % 22), (w - 40) * (0.35 + 0.6 * Math.abs(Math.sin((k + Math.floor(dial.rolled / 22)) * 2.3))), 9);
        c.restore();
        c.fillStyle = lit ? '#07070a' : '#ece7dd';
        c.fillRect(wx, wy, w, 16);
      });
      if (act.name === 'click') {
        c.strokeStyle = '#8df7ff';
        c.lineWidth = 8 * (1 - act.t / 1.6);
        c.beginPath(); c.arc(x, y, 10 + act.t * 190, 0, TAU); c.stroke();
      }
      if (down) { c.fillStyle = '#8df7ff'; c.fillRect(622, 30 + down * 240, 8, 90); }
      c.fillStyle = '#fff';
      c.strokeStyle = '#000';
      c.lineWidth = 3;
      c.beginPath();
      [[0, 0], [0, 46], [11, 36], [20, 56], [29, 52], [20, 33], [35, 33]].forEach(([a, b]) => c.lineTo(x + a, y + b));
      c.closePath(); c.stroke(); c.fill();
    }],
    /* thirteen notes, the same ones a drag plays from left to right */
    keys: [1040, 420, (c, env, dial) => {
      wipe(c, '#0d0c12');
      const lit = dial.lit && env.t - dial.lit.at < 0.4 ? dial.lit.note : -1;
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
        const h = 4 + Math.abs(Math.sin(x * 0.021 + env.t * 4) * Math.sin(x * 0.006 - env.t * 1.7)) * (lit >= 0 ? 44 : 14);
        c.fillRect(x, 54 - h, 6, h);
      }
    }],
    /* TokenWatch counts tokens; this counts what the visitor has burned here */
    meter: [512, 512, (c, env, dial) => {
      wipe(c, '#0a0908');
      c.fillStyle = '#f29d29';
      c.font = `30px ${mono}`;
      c.fillText('burned by you', 34, 66);
      const [n, unit] = {
        pixels: [Math.round(env.torn).toLocaleString('en-US'), 'pixels'],
        cost: [`$${((env.torn * 15) / 1e6).toFixed(2)}`, 'at $15 a million'],
        rate: [Math.round((env.torn / Math.max(20, env.t)) * 3600).toLocaleString('en-US'), 'pixels an hour']
      }[dial.metric];
      c.font = `400 100px ${serif}`;
      c.font = `400 ${Math.min(170, (100 * 440) / c.measureText(n).width)}px ${serif}`;
      c.fillStyle = '#ece7dd';
      c.fillText(n, 30, 216);
      c.font = `30px ${mono}`;
      c.fillText(unit, 34, 266);
      const act = recent(dial, 1.4);
      env.bars.forEach((v, i) => {
        c.fillStyle = ['#f29d29', '#7a6bfa', '#29bd85', '#29b8e6'][i % 4];
        const h = 6 + Math.min(1, v + (act.name ? Math.max(0, 1 - Math.abs(act.t * 24 - i) / 5) : 0)) * 170;
        c.fillRect(34 + i * 19, 480 - h, 13, h);
      });
    }],
    /* three apps with one job, each in its own clothes */
    sweep: [900, 620, (c, env, dial) => {
      const act = recent(dial, 2.6);
      const done = act.name ? act.t / 2.6 : 1;
      const at = Math.floor(Math.min(0.999, Math.max(0, env.hand.y)) * 7);
      if (dial.app === 'codingsweep') {
        wipe(c, '#000');
        c.font = `34px ${mono}`;
        c.fillStyle = '#fff';
        c.fillText('CODINGSWEEP', 36, 62);
        c.fillText(act.name ? `${Math.round(done * 100)}%` : '▶ RUN SWEEP', 610, 62);
        ['coding agents', 'editors', 'terminals', 'harnesses', 'model routes', 'free credits', 'TestFlight betas'].forEach((row, i) => {
          const y = 146 + i * 68;
          if (i / 7 > done) return;
          if (i === at) { c.fillStyle = '#fff'; c.fillRect(20, y - 42, 860, 60); }
          c.fillStyle = i === at ? '#000' : '#fff';
          c.fillText(row, 36, y);
          c.globalAlpha = i % 3 ? 1 : 0.5;
          c.fillText(i % 3 ? '[verified]' : '[search-only]', 580, y);
          c.globalAlpha = 1;
        });
        return;
      }
      if (dial.app === 'sweeper') {
        wipe(c, '#1b1816');
        c.fillStyle = '#f3e9dc';
        c.font = `400 58px ${serif}`;
        c.fillText('Discover', 40, 76);
        let x = 40;
        c.font = `22px ${mono}`;
        ['All', 'Launch Boards', 'TestFlight Betas', 'Datamosh'].forEach((chip, i) => {
          const w = c.measureText(chip).width + 36;
          c.fillStyle = i ? '#2d2825' : '#d98355';
          c.beginPath(); c.roundRect(x, 104, w, 46, 23); c.fill();
          c.fillStyle = i ? '#cdbfae' : '#1b1816';
          c.fillText(chip, x + 18, 134);
          x += w + 12;
        });
        for (let i = 0; i < 6; i++) {
          const cx = 40 + (i % 2) * 415;
          const cy = 176 + Math.floor(i / 2) * 142;
          const lift = i === at % 6 ? 8 : 0;
          c.globalAlpha = i / 6 > done ? 0.12 : 1;
          c.fillStyle = lift ? '#3a322d' : '#282320';
          c.beginPath(); c.roundRect(cx, cy - lift, 400, 126, 22); c.fill();
          c.fillStyle = '#f3e9dc'; c.beginPath(); c.roundRect(cx + 24, cy + 26 - lift, 210 + ((i * 53) % 120), 16, 8); c.fill();
          c.fillStyle = '#8d8074'; c.beginPath(); c.roundRect(cx + 24, cy + 58 - lift, 330 - ((i * 37) % 90), 11, 6); c.fill();
          c.fillStyle = i % 2 ? '#8fb09a' : '#d98355'; c.beginPath(); c.roundRect(cx + 24, cy + 86 - lift, 92, 18, 9); c.fill();
        }
        c.globalAlpha = 1;
        return;
      }
      /* the topics are sweepdeck's own */
      wipe(c, '#000');
      const topics = ['agents', 'audio & MIDI', 'cameras & film', 'local AI', 'terminal', 'Apple Watch', 'creative code', 'developer perks', 'typography'];
      c.font = `34px ${mono}`;
      c.fillStyle = '#9f9f9f';
      c.fillText('$ sweepdeck', 36, 58);
      topics.forEach((topic, i) => {
        const y = 118 + i * 55;
        if (i / 9 > done) return;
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
    food: [512, 512, (c, env, dial) => {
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
      for (let i = 0; i < 25; i++) {
        const kind = i % 5;
        const b = i * 2.4;
        const r = 50 + ((i * 67) % 170);
        const since = ((a - b) % TAU + TAU) % TAU;
        const wanted = dial.kind === 'all' || dial.kind === kind;
        c.globalAlpha = wanted ? Math.max(0.3, 1 - since / 4) : 0.07;
        c.fillStyle = ['#c98f5a', '#e8a37c', '#ffd9e4', '#ff7f5c', '#b7d98a'][kind];
        c.beginPath(); c.arc(Math.cos(b) * r, Math.sin(b) * r, (wanted && dial.kind !== 'all' ? 15 : 9) + (since < 0.5 && wanted ? 9 : 0), 0, TAU); c.fill();
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
    }],
    /* Album Current: two pills in the menu bar, coloured by the cover */
    album: [1040, 650, (c, env, dial) => {
      const [low, mid, high] = colours(dial);
      const cover = picture(COVERS[dial.cover]?.art || 'figure');
      wipe(c, '#0b0a10');
      if (cover) {
        c.globalAlpha = 0.35;
        c.filter = 'blur(26px)';
        c.drawImage(cover, -60, -200, 1160, 1160);
        c.filter = 'none';
        c.globalAlpha = 1;
      }
      const level = [env.beat, 0.47 + 0.37 * Math.sin(env.t * 4.1), 0.39 + 0.35 * Math.cos(env.t * 7.2)];
      [[14, 430], [470, 556]].forEach(([x, w], i) => {
        const g = c.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, i ? mid : low);
        g.addColorStop(Math.min(0.95, 0.2 + level[0] * 0.6), i ? high : mid);
        g.addColorStop(1, i ? low : high);
        c.fillStyle = g;
        c.globalAlpha = 0.62 + level[i + 1] * 0.38;
        c.beginPath(); c.roundRect(x, 12, w, 54, 27); c.fill();
        c.globalAlpha = 1;
        c.fillStyle = 'rgba(255,255,255,.92)';
        for (let k = 0; k < (i ? 5 : 4); k++) c.fillRect(i ? x + w - 60 - k * 74 : x + 34 + k * 92, 34, i ? 34 : 62, 11);
      });
      const s = 380 + env.beat * 22;
      if (cover) {
        const side = Math.min(cover.naturalWidth, cover.naturalHeight);
        c.drawImage(cover, (cover.naturalWidth - side) / 2, (cover.naturalHeight - side) / 2, side, side, 300 - s / 2, 350 - s / 2, s, s);
      }
      for (let k = 0; k < 13; k++) {
        const h = 24 + Math.abs(Math.sin(env.t * (2.2 + k * 0.31) + k)) * (110 + env.beat * 190);
        c.fillStyle = [low, mid, high][k % 3];
        c.fillRect(560 + k * 34, 350 - h / 2, 20, h);
      }
    }],
    /* every hue at every lightness: what a look does shows here first */
    chart: [640, 480, (c) => {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
        c.fillStyle = y === 7 ? `hsl(0 0% ${(x / 11) * 100}%)` : `hsl(${x * 30} ${35 + y * 9}% ${84 - y * 10}%)`;
        c.fillRect(x * 53.4, y * 60, 54, 60);
      }
    }]
  };

  /* what was tapped last, while it still matters */
  const recent = (dial, seconds) => (dial.tap && dial.tap.t < seconds ? dial.tap : { name: '', t: 0 });

  /* three colours out of a picture, the way Album Current reads a cover */
  const COVERS = {
    violet: { colours: ['#30388c', '#a64d8c', '#29879c'] },
    jade: { colours: ['#1f524f', '#40854f', '#b55e2b'], art: 'dials' },
    figure: { art: 'figure' }, neon: { art: 'island-neon' }, peach: { art: 'peek/cheetah-peach' }, milkdrop: { art: 'shots/spot-milkdrop' }
  };
  const colours = (dial) => {
    const cover = COVERS[dial.cover];
    if (cover.colours) return cover.colours;
    const image = picture(cover.art);
    if (!image) return COVERS.violet.colours;
    const c = paper(24, 24).getContext('2d', { willReadFrequently: true });
    c.drawImage(image, 0, 0, 24, 24);
    const px = c.getImageData(0, 0, 24, 24).data;
    const bins = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
      const top = Math.max(r, g, b);
      const span = top - Math.min(r, g, b);
      if (span < 14) continue;
      const hue = (top === r ? ((g - b) / span + 6) % 6 : top === g ? (b - r) / span + 2 : (r - g) / span + 4) * 2;
      const bin = bins[Math.floor(hue) % 12];
      const weight = span * (px[i + 3] / 255);
      bin[0] += r * weight; bin[1] += g * weight; bin[2] += b * weight; bin[3] += weight;
    }
    const best = bins.filter((b) => b[3]).sort((x, y) => y[3] - x[3]).slice(0, 3)
      .map(([r, g, b, w]) => {
        const lift = Math.max(1, 190 / (Math.max(r, g, b) / w));
        return `#${[r, g, b].map((v) => Math.min(255, Math.round((v / w) * lift)).toString(16).padStart(2, '0')).join('')}`;
      });
    while (best.length < 3) best.push(best[0] || '#a99cff');
    cover.colours = best;
    return best;
  };

  /* ---------------- the stops ---------------- */
  /* loops: what is played here comes round again. soft: a drag plays more than
     it tears. beat: a heart sets the pace.
     pane: art (file in assets/worlds, a path, or ink:name), w (1 = half the
     stage's height), at [x, y, z], yaw, roll, uv [x, y, w, h], round, rim,
     glass (how solid it is, below 1 what is behind shows through) */
  const watch = { round: 0.23, rim: 0.045, crown: true };
  const phone = { round: 0.13, rim: 0.028 };
  const mac = { round: 0.018, rim: 0.006 };
  const loose = { round: 0, rim: 0, cut: true };
  const cell = (n, of) => [n / of, 0, 1 / of, 1];
  const site = (name) => `assets/${name}.webp`;

  /* effects laid over the whole stage; showcase.js draws them */
  const LENSES = [['off', 'off'], ['kaleidoscope', 'kaleidoscope'], ['pixel sort', 'sort'], ['point smear', 'points'], ['halftone', 'halftone'], ['thermal', 'thermal'], ['edges', 'edges'], ['analog', 'analog']];
  /* nine of the pack's own .cube files, in the order they sit in looks.bin.gz */
  const LOOKS = ['off', 'Golden Hour', 'Rose Gold', 'Teal Ember', 'Cyanosis', 'Violet Drift', 'Acid Bloom', 'Decay Protocol', 'Chromatic Ruin', 'Solarized Dream'].map((name, i) => [name, i]);
  /* grey.tape's four pad kits */
  const PADS = {
    dark808: ['808', 'hat', 'fm m7', 'zap'], industrial: ['clang', 'shard', 'drone', 'static'],
    dubfm: ['sub', 'rim', 'chord', 'spring'], glitch: ['thump', 'tick', 'fold', 'burst']
  };

  const LIST = [
    {
      key: 'home', name: 'sarin grey', label: 'home', tone: 110,
      model: (dial) => dial.object,
      kit: [{ id: 'object', pick: [['macbook', 'macbook'], ['drones', 'swarm'], ['eye', 'eye'], ['glass', 'prism'], ['crystal', 'cathedral']] }]
    },
    {
      key: 'grey-pulse', name: 'grey.pulse', line: 'Your heartbeat runs the music. Apple Watch.',
      tone: 98, back: 0, ink: ['#a99cff', '#8df7ff', '#ff4a9e'], beat: true,
      tip: 'Pick a pace.',
      kit: [{ id: 'pace', pick: [['still', 62], ['walk', 98], ['run', 144], ['sprint', 182]] }],
      panes: [
        { art: 'pulse', uv: (env) => cell(Math.min(3, Math.floor(env.heat * 4)), 4), w: 0.98, at: [0, 0.02, 0.25], yaw: -0.28, ...watch },
        { art: 'pulse', uv: cell(1, 4), w: 0.52, at: [-1.16, 0.2, -0.25], yaw: 0.5, roll: 0.08, ...watch },
        { art: 'pulse', uv: cell(3, 4), w: 0.52, at: [1.16, 0.1, -0.35], yaw: -0.6, roll: -0.08, ...watch }
      ]
    },
    {
      key: 'grey-tape', name: 'grey.tape', line: 'A four-track live looper for watch, iPhone and Mac.', loops: true,
      tone: 116.5, back: 1, ink: ['#ece7dd', '#8df7ff', '#ff3b6b'],
      tip: 'Hit the pads. They loop.',
      kit: [
        { id: 'pads', pick: [['dark 808', 'dark808'], ['industrial', 'industrial'], ['dub fm', 'dubfm'], ['glitch', 'glitch']], quiet: true },
        { tap: (dial) => PADS[dial.pads].map((name) => [name, `pad:${name}`]) },
        { tap: [['clear', 'clear']], quiet: true }
      ],
      panes: [
        { art: 'tape-mac', w: 1.75, at: [0.32, 0.1, -0.35], yaw: -0.3, ...mac },
        { art: 'tape', uv: (env) => cell(Math.floor(env.t / 3) % 3, 3), w: 0.66, at: [-0.82, -0.02, 0.4], yaw: 0.34, roll: 0.05, ...watch },
        { art: 'tape-iphone', w: 0.42, at: [1.18, 0, 0.3], yaw: -0.5, ...phone }
      ]
    },
    {
      key: 'island', name: 'Island', line: 'The Mac’s notch, alive. With effects for every window, cursor and desktop.',
      tone: 130.8, back: 5, ink: ['#38e0ff', '#a24bff', '#ff4ad2'],
      tip: 'Close a window.',
      kit: [{ tap: [['burn', 'fx:burn'], ['melt', 'fx:melt'], ['shatter', 'fx:shatter'], ['glitch', 'fx:glitch'], ['pixelate', 'fx:pixelate'], ['black hole', 'fx:hole'], ['tv off', 'fx:tv'], ['suck to notch', 'fx:notch']] }],
      panes: [
        { art: 'island.mp4', w: 1.34, at: [-0.28, 0.06, 0.05], yaw: 0.24, ...mac },
        { art: 'island-lock', w: 0.66, at: [0.92, 0.12, 0.3], yaw: -0.4, roll: -0.03, round: 0.05, rim: 0.008 },
        { art: 'island-neon', w: 0.44, at: [-1.32, 0.14, -0.4], yaw: 0.6, round: 0.05, rim: 0.008 }
      ]
    },
    {
      key: 'sarin-loop', name: 'sarin.loop', line: 'Keyboard, live looper and effects rack for Mac.', loops: true,
      tone: 110, back: 2, ink: ['#5fe6ea', '#8d7bff', '#e07bc4'],
      tip: 'Layer the loops.',
      kit: [{ id: 'layers', many: [['drums', 'drums'], ['bass', 'bass'], ['chords', 'chords'], ['melody', 'melody'], ['vocals', 'vocals']], start: ['drums', 'chords'] }],
      panes: [
        { art: 'loop-launch', w: 1.62, at: [0, 0.03, 0.3], yaw: 0.06, glass: 0.8, ...mac },
        { art: 'loop-looper', w: 1.5, at: [-0.82, 0.13, -0.5], yaw: 0.36, ...mac },
        { art: 'loop-morph', w: 1.5, at: [0.84, 0.07, -0.55], yaw: -0.36, ...mac }
      ]
    },
    {
      key: 'watch-faces', name: 'watch faces', line: 'Every one a different way to lose time. Apple Watch.',
      tone: 146.8, back: 6, ink: ['#ff8a3c', '#a99cff', '#ece7dd'], orbit: true,
      rate: (dial) => dial.time,
      kit: [
        { id: 'time', pick: [['tick', 1], ['stop', 0], ['rewind', -3], ['race', 9]] },
        { tap: [['pull one close', 'close']] }
      ],
      panes: Array.from({ length: 36 }, (_, i) => ({
        art: 'dials', uv: [(i % 9) / 9, Math.floor(i / 9) / 4, 1 / 9, 1 / 4], w: 0.36, ...watch, crown: false
      }))
    },
    {
      key: 'prism', name: 'Prism', line: 'The room’s sound as light, on your phone.',
      tone: 123.5, back: 4, ink: ['#ff2fd0', '#38ff8a', '#3aa0ff'],
      knob: (dial) => (dial.light === 'all' ? 0 : 1),
      tint: (dial) => ({ all: null, rose: ['#ff2f7d', '#ffb0d0', '#ff2fd0'], acid: ['#b8ff5c', '#29bd85', '#ffd23c'], ice: ['#8df7ff', '#3a6bff', '#ece7dd'] })[dial.light],
      kit: [{ id: 'light', pick: [['spectrum', 'all'], ['rose', 'rose'], ['acid', 'acid'], ['ice', 'ice']] }, { id: 'ear', many: [['listen to the room', 'mic']] }],
      panes: [
        { art: 'ink:prism', w: 0.66, at: [0.5, 0.02, 0], yaw: -0.36, ...phone },
        { art: 'figure', w: 0.98, at: [-0.34, 0.02, 0.35], yaw: 0.2, ...loose }
      ]
    },
    {
      key: 'sarinswarm', name: 'SarinSwarm', line: 'Any model, any agent. One swarm.', act: ['read', 'sarinswarm'],
      tone: 98, back: 8, ink: ['#8effb6', '#a99cff', '#60e1ff'], model: 'swarm',
      links: { code: 'https://github.com/saringrey/SarinSwarm' },
      knob: (dial) => 2 + Math.log2(dial.agents || 3),
      kit: [{ tap: [['+1 agent', 'agents:1'], ['+8', 'agents:8'], ['+64', 'agents:64'], ['recall', 'agents:0']] }],
      panes: [
        { art: 'swarm-splash', w: 1.3, at: [-0.98, 0.2, -0.5], yaw: 0.5, ...mac },
        { art: site('shots/swarm-cockpit'), w: 1.3, at: [0.98, 0.14, -0.5], yaw: -0.5, ...mac }
      ]
    },
    {
      key: 'greyvision', name: 'greyVISION', line: 'Tears images apart and rebuilds them, live. iPhone.', act: ['read', 'greyvision'],
      tone: 130.8, back: 9, ink: ['#b8ff5c', '#ece7dd', '#60e1ff'], model: 'eye',
      links: { code: 'https://github.com/saringrey/greyVISION' },
      tip: 'Look through an effect.',
      kit: [{ id: 'lens', pick: LENSES }],
      panes: [
        { art: site('shots/vision-fx-horizon'), w: 0.72, at: [-0.98, 0.04, 0.05], yaw: 0.42, ...phone },
        { art: site('shots/vision-fx-cybergrid'), w: 0.72, at: [0.98, 0.04, 0.05], yaw: -0.42, ...phone },
        { art: site('shots/vision-fx-contour'), w: 0.64, at: [-1.62, 0.1, -0.6], yaw: 0.56, ...phone },
        { art: 'vision-launch', w: 0.56, at: [1.62, 0.1, -0.6], yaw: -0.56, ...phone }
      ]
    },
    {
      key: 'lut-pack', name: 'LUT pack', line: 'Colour looks for Blackmagic Camera.', tip: 'Pick one. It stays on while you fly.',
      tone: 130.8, back: 22, ink: ['#ff8a5c', '#5fe6ea', '#ffd23c'],
      kit: [{ id: 'look', pick: LOOKS }],
      panes: [
        { art: 'ink:chart', w: 1.42, at: [-0.42, 0.1, 0.1], yaw: 0.26, ...mac },
        { art: 'ink:chart', w: 0.92, at: [0.86, 0.02, 0.25], yaw: -0.42, ...mac }
      ]
    },
    {
      key: 'sarin-wav', name: 'sarin.wav', line: 'An audio workstation you play live. Mac.', loops: true,
      tone: 87.3, back: 3, ink: ['#ece7dd', '#ff4a9e', '#8df7ff'],
      tip: 'Throw a pad effect on it.',
      kit: [
        { id: 'run', many: [['play', 'play']], start: ['play'] },
        { tap: [['beat repeat', 'pad-fx:repeat'], ['slice shuffle', 'pad-fx:shuffle'], ['reverse', 'pad-fx:reverse'], ['halftime', 'pad-fx:half'], ['trance gate', 'pad-fx:gate'], ['filter sweep', 'pad-fx:sweep'], ['tape stop', 'pad-fx:stop']] }
      ],
      panes: [{ art: 'wav-icon', w: 1.24, at: [0, 0.02, 0.25], yaw: 0, ...loose }]
    },
    {
      key: 'puff-wire', name: 'puff.wire', line: 'Control and light a Puffco Peak Pro over Bluetooth.', act: ['play', 'puff-wire', 'run the app'],
      tone: 110, back: 11, ink: ['#38d6c8', '#a24bff', '#ff9a5c'],
      links: { read: 'puff-wire', code: 'https://github.com/saringrey/puff.wire' },
      tint: (dial) => ({ teal: null, violet: ['#7a4bff', '#ff4ad2', '#a99cff'], ember: ['#ff5a2c', '#ffb03c', '#ff2f5c'], ice: ['#e8f4ff', '#7fb6ff', '#ffffff'] })[dial.light],
      knob: (dial) => { const act = recent(dial, 5); return act.name ? Math.sin((act.t / 5) * Math.PI) * 0.6 : 0; },
      kit: [
        { id: 'light', pick: [['teal', 'teal'], ['violet', 'violet'], ['ember', 'ember'], ['ice', 'ice']] },
        { tap: [['heat', 'heat']] }
      ],
      panes: [
        { art: site('projects/puff-wire'), w: 1.5, at: [-0.2, 0.05, 0.1], yaw: 0.22, ...mac },
        { art: site('peek/puff-wire'), w: 1.12, at: [1.12, 0.16, -0.35], yaw: -0.46, ...mac }
      ]
    },
    {
      key: 'crystal-tops', name: 'crystal tops', line: 'Puffco Peak Pro tops, sculpted for the 3D printer.', tip: 'Pick one. Spin it, break it.',
      tone: 164.8, back: 21, ink: ['#a99cff', '#ff9ec4', '#8df7ff'],
      model: (dial) => dial.top,
      tint: (dial) => ({ cathedral: null, bloom: ['#5fe6c8', '#29879c', '#ece7dd'], relic: ['#e0b862', '#b5562b', '#ffe2b8'], moonstone: ['#ff9ec4', '#8a4b9c', '#ffd6e6'], crescent: ['#7fb0ff', '#3a4bc0', '#ece7dd'] })[dial.top],
      kit: [{ id: 'top', pick: [['Crystal Cathedral II', 'cathedral'], ['Borosilicate Bloom', 'bloom'], ['Orbital Relic', 'relic'], ['Opal Moonstone', 'moonstone'], ['Crescent Tide', 'crescent']] }]
    },
    {
      key: 'greyos', name: 'greyOS', line: 'An offensive OS forked from Kali.', act: ['read', 'greyos'],
      tone: 82.4, back: 10, ink: ['#ff3b6b', '#a99cff', '#ece7dd'], model: 'macbook', panel: (dial) => site(dial.screen),
      kit: [
        { id: 'screen', pick: [['desktop', 'shots/greyos-vm-desktop'], ['login', 'shots/greyos-greeter'], ['settings', 'shots/greyos-vm-settings'], ['boot', 'shots/greyos-grub']] },
        { tap: [['panic', 'panic']] }
      ],
      panes: [
        { art: site('08-greyos'), w: 1.15, at: [-1.14, 0.24, -0.5], yaw: 0.55, ...mac },
        { art: site('shots/greyos-greeter'), w: 1.15, at: [1.14, 0.2, -0.5], yaw: -0.55, ...mac }
      ]
    },
    {
      key: 'sarinspot', name: 'SarinSpot', line: 'A Spotify theme with a live MilkDrop visualizer.', act: ['read', 'sarinspot'],
      tone: 146.8, back: 13, ink: ['#38ff8a', '#ff2fd0', '#ffd23c'], model: 'prism',
      links: { code: 'https://github.com/saringrey/SarinSpot' },
      knob: (dial) => dial.folds + (dial.preset || 0) * 100,
      kit: [
        { id: 'folds', pick: [['3 folds', 3], ['6', 6], ['9', 9], ['16', 16]], start: 6 },
        { tap: [['next preset', 'preset']] }
      ],
      panes: [
        { art: site('shots/spot-theme'), w: 1.25, at: [-1.02, 0.18, -0.45], yaw: 0.5, ...mac },
        { art: site('shots/spot-milkdrop'), w: 1.25, at: [1.02, 0.12, -0.45], yaw: -0.5, ...mac }
      ]
    },
    {
      key: 'album-current', name: 'Album Current', line: 'Paints the Mac’s menu bar from the album cover, to the beat.', tip: 'Pick a cover.',
      tone: 123.5, back: 20, ink: ['#30388c', '#a64d8c', '#29879c'], beat: true,
      tint: (dial) => colours(dial),
      kit: [{ id: 'cover', pick: [['violet / cyan', 'violet'], ['jade / amber', 'jade'], ['figure', 'figure'], ['neon', 'neon'], ['peach', 'peach'], ['milkdrop', 'milkdrop']] }],
      panes: [{ art: 'ink:album', w: 1.72, at: [0, 0.05, 0.1], yaw: 0.2, ...mac }]
    },
    {
      key: 'cheetah-peach', name: 'Cheetah & Peach', line: 'A small world to walk through.', act: ['play', 'cheetah-peach', 'play the game'],
      tone: 164.8, back: 12, ink: ['#ffb08a', '#ff7f9e', '#ffe2b8'],
      links: { code: 'https://github.com/saringrey/the-cheetah-and-the-peach' },
      tint: (dial) => ({ dusk: null, dawn: ['#ffd9b0', '#8fb6d9', '#ff9e9e'], noon: ['#ffe2a0', '#5fc3e8', '#ffffff'], night: ['#cfd6ff', '#2a2f7a', '#a99cff'] })[dial.sky],
      knob: (dial) => ({ dawn: -0.22, noon: 0.42, dusk: 0.1, night: 0.34 })[dial.sky],
      kit: [{ id: 'sky', pick: [['dawn', 'dawn'], ['noon', 'noon'], ['dusk', 'dusk'], ['night', 'night']], start: 'dusk' }],
      panes: [{ art: site('peek/cheetah-peach'), w: 1.9, at: [0, 0.06, 0], yaw: 0.14, ...mac }]
    },
    {
      key: 'eyes', name: 'EYES', line: 'A Wyze platform for Mac. Every cam on one wall, with webcams and RTSP as extras.',
      tone: 73.4, back: 7, ink: ['#ece7dd', '#ff3b3b', '#38ff8a'],
      kit: [
        { id: 'grid', pick: [['1 × 1', 1], ['2 × 2', 2], ['3 × 3', 3], ['4 × 4', 4], ['focus', 0]], start: 3 },
        { id: 'eye', many: [['use my camera', 'camera']] }
      ],
      arrange(i, { grid }, env) {
        const n = grid || 4;
        if (i >= (grid ? n * n : 5)) return null;
        const x = i % n;
        const y = Math.floor(i / n);
        const mid = (n - 1) / 2;
        const w = (n === 1 ? 1.75 : 2.05 / n) * 0.96;
        const spot = grid
          ? { w, at: [((x - mid) * w) / 0.94, ((mid - y) * w * 0.62) / 0.92 + 0.09, 0.12], yaw: (mid - x) * (0.6 / n) }
          : i ? { w: 0.42, at: [0.93, 0.5 - (i - 1) * 0.275, 0.12], yaw: -0.3 } : { w: 1.42, at: [-0.1, 0.09, 0.12], yaw: 0.06 };
        const seen = env.eye
          ? [[0, 0, 1, 1], [0.2, 0.05, 0.6, 0.6], [0.3, 0.12, 0.4, 0.4]][(i * 2) % 3]
          : n === 1 || (!grid && !i) ? [0, 0, 1, 0.62] : [0.06 + ((x * 0.24 * 3) / n), 0.02 + ((y * 0.16 * 3) / n), 0.4, 0.26];
        return { ...spot, uv: seen };
      },
      panes: Array.from({ length: 16 }, () => ({ art: 'feed', w: 0.64, at: [0, 0, 0], round: 0.012, rim: 0.008 }))
    },
    {
      key: 'watchpad', name: 'Watchpad', line: 'Your watch as the Mac’s trackpad.',
      soft: true, tone: 123.5, back: 15, ink: ['#8df7ff', '#a99cff', '#ece7dd'],
      tip: 'Work the desktop.',
      kit: [{ tap: [['click', 'click'], ['scroll', 'scroll'], ['drag', 'drag']] }],
      panes: [
        { art: 'ink:pointer', w: 1.5, at: [0.42, 0.12, -0.25], yaw: -0.26, ...mac },
        { art: 'ink:watchpad', w: 0.7, at: [-0.86, -0.02, 0.35], yaw: 0.34, ...watch }
      ]
    },
    {
      key: 'sarinkeys', name: 'sarinkeys', line: 'My fork of Virtual FM-1, a software FM synth. Drag to play.',
      soft: true, tone: 130.8, back: 14, ink: ['#ff9a5c', '#ffd23c', '#a99cff'],
      tip: matchMedia('(hover: hover)').matches ? 'Or type A to K.' : '',
      kit: [{ id: 'patch', pick: [['electric', 'electric'], ['bell', 'bell'], ['bass', 'bass'], ['brass', 'brass'], ['broken', 'broken']] }],
      panes: [{ art: 'ink:keys', w: 2.3, at: [0, -0.02, 0.1], yaw: 0, tip: -0.5, round: 0.02, rim: 0.008 }]
    },
    {
      key: 'mari', name: 'Mari', line: 'Uncensored agentic coding. Zero refusals, zero lectures. You say it, it ships.', act: ['read', 'mari'],
      tone: 116.5, back: 16, ink: ['#ff9ec4', '#ffd6e6', '#a99cff'],
      links: { code: 'https://github.com/saringrey/Mari' },
      rate: (dial) => dial.wind,
      kit: [{ id: 'wind', pick: [['still', 0.12], ['breeze', 1], ['gust', 3.5], ['storm', 8]], start: 1 }],
      panes: [{ art: site('projects/mari'), w: 1.36, at: [0, 0.04, 0.1], yaw: -0.24, ...mac }]
    },
    {
      key: 'tokenwatch', name: 'TokenWatch', line: 'What your AI agents burn, live in the Mac’s menu bar.',
      tone: 98, back: 17, ink: ['#f29d29', '#7a6bfa', '#29bd85'],
      kit: [
        { id: 'metric', pick: [['pixels', 'pixels'], ['cost', 'cost'], ['burn rate', 'rate']] },
        { tap: [['burn 10,000', 'burn']] }
      ],
      panes: [
        { art: 'ink:meter', w: 1.02, at: [-0.34, 0.03, 0.15], yaw: 0.3, round: 0.05, rim: 0.012 },
        { art: 'icon-tokenwatch', w: 0.86, at: [0.72, 0.06, 0.3], yaw: -0.36, ...loose }
      ]
    },
    {
      key: 'sweeps', name: 'sweeps', line: 'CodingSweep, Sweeper and sweepdeck: new coding tools every morning, on iPhone, Mac and terminal.',
      tone: 110, back: 18, ink: ['#ece7dd', '#e6b062', '#8df7ff'],
      kit: [
        { id: 'app', pick: [['sweepdeck', 'sweepdeck'], ['Sweeper', 'sweeper'], ['CodingSweep', 'codingsweep']] },
        { tap: [['run a sweep', 'sweep']] }
      ],
      panes: [{ art: 'ink:sweep', w: 1.5, at: [0, 0.03, 0.15], yaw: -0.22, ...mac }]
    },
    {
      key: 'greyfood', name: 'GreyFood', line: 'Free food near you, and how to claim it. iPhone and Mac.',
      tone: 146.8, back: 19, ink: ['#b7d98a', '#e8a37c', '#ffe2b8'],
      kit: [{ id: 'kind', pick: [['everything', 'all'], ['coffee', 0], ['fast food', 1], ['bakery', 2], ['pizza', 3], ['rescue', 4]] }],
      panes: [
        { art: 'ink:food', w: 1.12, at: [-0.3, 0.03, 0.2], yaw: 0.22, round: 0.5, rim: 0.012 },
        { art: 'icon-greyfood', w: 0.56, at: [0.78, 0.08, 0.35], yaw: -0.4, roll: -0.05, round: 0.22, rim: 0.01 }
      ]
    }
  ];

  /* selected work, same six as the artifacts index. The scroll shows the front
     ones; the all-projects page shows every one of them, in this order. */
  const FRONT = ['puff-wire', 'sarinswarm', 'greyos', 'greyvision', 'mari', 'sarinspot'];
  const REST = [
    'island', 'sarin-loop', 'sarin-wav', 'cheetah-peach', 'sarinkeys', 'crystal-tops', 'grey-tape', 'grey-pulse', 'prism',
    'eyes', 'album-current', 'lut-pack', 'watch-faces', 'watchpad', 'tokenwatch', 'sweeps', 'greyfood'
  ];
  const ORDER = ['home', ...FRONT, ...REST];
  LIST.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));

  for (const stop of LIST) {
    stop.dial = {};
    for (const { id, pick, many, start } of stop.kit || []) {
      if (pick) stop.dial[id] = start ?? pick[0][1];
      if (many) stop.dial[id] = new Set(start || []);
    }
  }

  /* ---------------- shaders ---------------- */
  const BACK_VERT = `#version 300 es
    void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
  const BACK = `#version 300 es
    precision highp float;
    uniform vec2 uRes, uHand;
    uniform float uLift, uE, uBeat, uMix, uZoomA, uZoomB, uTimeA, uTimeB, uKnobA, uKnobB;
    uniform int uA, uB;
    uniform vec3 uInkA[3], uInkB[3];
    out vec4 color;
    float clock, K; /* this stop's own time, and its dial */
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
      float r = length(p), th = atan(p.y, p.x), T = clock;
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
        hue = mix(hue, mix(a, b, .5 + .5 * sin(swirl + T)) + c * .25 * (.5 + .5 * cos(swirl * 2.)), K);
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
        for (int i = 0; i < 9; i++) {
          float k = float(i); if (k >= K) break;
          vec2 q = rot(.3 * k + .1) * p * (3.5 + k * 2.4) + vec2(T * (.5 - .2 * mod(k, 4.)), sin(T * .4 + k));
          vec2 id = floor(q), f = fract(q) - .5; float h = hash(id + k * 7.);
          f += .3 * vec2(sin(T * 1.3 + h * 40.), cos(T + h * 23.));
          f = rot(h * 6. + sin(T + h * 9.)) * f;
          float tri = max(abs(f.x) * 1.6 + f.y * .8, -f.y) - .075;
          o += (h > .6 ? a : h > .3 ? b : c) * smoothstep(.02, 0., tri) * max(.22, .9 - k * .2) * clamp(K - k, 0., 1.);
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
        o = mix(a, b, smoothstep(-1., 1., p.x + f)) * smoothstep(.34 - K * .3, .85 - K * .25, f) * (1.15 + K * .5) + c * smoothstep(.62 - K * .3, .9 - K * .2, f) * (.5 + K);
      } else if (m == 12) { /* a low sun, in few colours */
        vec2 q = floor(p * 74.) / 74.; float d = length(q - vec2(0., K)) - .74;
        float bayer = fract(dot(floor(p * 74.), vec2(.5, .25)) + .125 * mod(floor(p.y * 74.), 4.));
        float sky = smoothstep(-.9, 1.1, q.y), band = step(.5, fract(q.y * 9. + T * .3)) * step(q.y, K);
        o = mix(b, vec3(.09, .04, .12), step(bayer, sky)) * .8; o = mix(o, mix(c, a, step(bayer, .5 - q.y)), step(d, 0.) * (1. - band));
        o = mix(o, vec3(.1, .03, .09), step(q.y, -.38 + .12 * noise(vec2(q.x * 3. + T * .1, 1.))));
        o *= .72;
      } else if (m == 13) { /* a folded preset */
        float n = mod(K, 100.), sd = floor(K / 100.); th = abs(mod(th + T * .1, TAU_ / n) - 3.14159 / n); vec2 q = vec2(cos(th), sin(th)) * r;
        for (int i = 0; i < 4; i++) { q = abs(q) - vec2(.34 + .11 * sin(sd * 2.1), .16 + .06 * sin(T * .5) + .09 * sin(sd * 1.3)); q = rot(.6 + sd * .83 + T * .06) * q * 1.32; }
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
      } else if (m == 20) { /* the cover's colours, running along the bar */
        vec2 q = p * .8; float f = fbm(q + vec2(T * .25, -T * .1)), g = fbm(q * 1.6 - vec2(T * .2, T * .16) + 4.);
        o = mix(mix(a, b, smoothstep(.25, .6, f)), c, smoothstep(.35, .7, g)) * (.25 + .7 * f + uBeat * .5);
        float x = floor((p.x + 4.) * 16.), h = noise(vec2(x * .4, T * 2.2)) * (.35 + uBeat * .7 + uE * .5);
        o += mix(b, c, noise(vec2(x, 1.))) * step(abs(p.y), h) * step(.3, fract((p.x + 4.) * 16.)) * .5;
      } else if (m == 21) { /* inside the crystal */
        vec2 q = p * 1.5 + .25 * vec2(sin(T * .2), cos(T * .17)); vec2 id = floor(q), f = fract(q); float d1 = 9., d2 = 9., h = 0.;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(x, y); float n = hash(id + g); vec2 at = g + .5 + .4 * sin(T * .12 + TAU_ * vec2(n, fract(n * 13.))) - f;
          float d = max(abs(at.x) + abs(at.y) * .5, abs(at.y)); if (d < d1) { d2 = d1; d1 = d; h = n; } else if (d < d2) d2 = d;
        }
        float face = .5 + .5 * sin(h * 40. + dot(p, vec2(cos(h * TAU_), sin(h * TAU_))) * 3. + T * .5);
        o = mix(a, b, h) * face * face * .62 + c * smoothstep(.07, .0, d2 - d1) * (.35 + uE) + a * pow(face, 12.) * .6;
      } else if (m == 22) { /* every colour there is */
        vec2 g = floor(p * 11.) / 11.; vec3 hue = .5 + .5 * cos(TAU_ * (g.x * .33 + T * .04 + vec3(0., .33, .67)));
        float lift = .5 + .5 * sin(g.y * 2.4 + T * .5 + sin(g.x * 3.)); vec2 e = fract(p * 11.);
        o = mix(vec3(lift), hue * (.25 + lift), smoothstep(-1., .8, sin(g.y * 5. - T * .3))) * step(.05, e.x) * step(.05, e.y);
        o *= .7 + .3 * hash(g * 11. + floor(T * 2.));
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
      clock = next ? uTimeB : uTimeA; K = next ? uKnobB : uKnobA;
      vec3 o = next ? scene(m, q, uInkB[0], uInkB[1], uInkB[2]) : scene(m, q, uInkA[0], uInkA[1], uInkA[2]);
      o = o / (1. + max(o.r, max(o.g, o.b)) * .35);
      o *= .8 * (1. - .35 * smoothstep(.6, 2.1, length(p)));
      color = vec4(max(o, vec3(.027, .027, .039)), 1.);
    }`.replaceAll('TAU_', '6.28318');

  const SLAB_VERT = `#version 300 es
    precision highp float;
    uniform vec3 uAt, uTurn, uGroup;       /* group: yaw, pitch, distance */
    uniform vec2 uSize, uCells;
    uniform float uAspect, uLift, uBreak, uDeep, uSeed, uGone; uniform highp int uFx; /* how a window closes, and how far */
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
      if (uFx == 6) { float r = length(p.xy); p.xy *= 1. - uGone; float a = uGone * uGone * (9. - r * 4.); p.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xy; p.z -= uGone * 1.2; }
      if (uFx == 7) { p.y *= max(.006, 1. - uGone * 1.7); p.x *= 1. - smoothstep(.6, 1., uGone); }
      p = ry(rx(rz(p, uTurn.z), uTurn.y), uTurn.x) + uAt; nrm = ry(rx(rz(nrm, uTurn.z), uTurn.y), uTurn.x);
      p = rx(ry(p, uGroup.x), uGroup.y); nrm = rx(ry(nrm, uGroup.x), uGroup.y);
      p.z += uGroup.z;
      float w = 2.6 - p.z;
      vNormal = nrm; vDepth = w;
      gl_Position = vec4(p.x * 2.6 / uAspect, p.y * 2.6 + uLift * w, (w * .9 - .1), w);
      if (uFx == 8) { /* the top edge goes first and drags the rest along */
        float k = smoothstep(0., 1., clamp(uGone * 2.2 - (1. - vUv.y) * 1.2, 0., 1.));
        gl_Position.xy = mix(gl_Position.xy, vec2((vUv.x - .5) * .12 / uAspect, 1.) * w, k);
      }
    }`;
  const SLAB = `#version 300 es
    precision highp float;
    in vec2 vUv; in vec3 vNormal; in float vDepth;
    uniform sampler2D uArt; uniform vec4 uCrop; uniform vec2 uSize;
    uniform float uRound, uRim, uTear, uTime, uFade, uGone, uGlass; uniform int uKind; uniform highp int uFx; /* 0 screen, 1 cut-out, 2 edge */
    uniform vec3 uGlow;
    out vec4 color;
    float hash(float n) { return fract(sin(n * 91.7) * 43758.5); }
    float grain(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); float n = i.x + i.y * 57.;
      return mix(mix(hash(n), hash(n + 1.), f.x), mix(hash(n + 57.), hash(n + 58.), f.x), f.y); }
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
      vec3 ember = vec3(0);
      if (uFx == 1) { /* burn */
        float left = grain(vUv * vec2(9., 6.)) * .6 + grain(vUv * 26.) * .25 + vUv.y * .35 - uGone * 1.3;
        if (left < 0.) discard; ember = vec3(3., .9, .15) * exp(-left * 26.) * step(.01, uGone);
      } else if (uFx == 2) { /* melt */
        uv.y -= uGone * (.35 + 1.3 * grain(vec2(vUv.x * 13., 1.))) * (.4 + uGone); if (uv.y < 0.) discard;
      } else if (uFx == 4) { /* glitch */
        float bar = floor(vUv.y * 22.), beat = floor(uTime * 18.);
        uv.x += (hash(bar + beat) - .5) * uGone; if (hash(bar * 3. + floor(vUv.x * 9.) * 7. + beat) < uGone * uGone * 1.05) discard;
      } else if (uFx == 5) { /* pixelate */
        vec2 n = max(vec2(3., 2.), floor(vec2(90., 56.) * (1. - uGone))), g = floor(uv * n); uv = (g + .5) / n;
        if (hash(g.x + g.y * 41.) < uGone * uGone * 1.05) discard;
      } else if (uFx == 7) ember = vec3(.7, .9, 1.) * smoothstep(.2, .8, uGone) * 1.6;
      float row = floor(uv.y * 30.) + floor(uTime * 14.) * 31.;
      float slip = step(1. - uTear * .8, hash(row)) * (hash(row + 5.) - .5) * uTear * .5;
      vec2 at = vec2(uv.x + slip, uv.y); float split = .0015 + uTear * .02;
      vec4 mid = texture(uArt, uCrop.xy + clamp(at, 0., 1.) * uCrop.zw);
      vec4 red = texture(uArt, uCrop.xy + clamp(at + vec2(split, 0.), 0., 1.) * uCrop.zw), blue = texture(uArt, uCrop.xy + clamp(at - vec2(split, 0.), 0., 1.) * uCrop.zw);
      if (uKind == 1) { float a = max(mid.a, max(red.a, blue.a) * .8); color = vec4(red.r, mid.g, blue.b, a) * fog; return; }
      vec3 o = vec3(red.r, mid.g, blue.b) * (.55 + .45 * facing) + vec3(.5, .52, .6) * glare * .28;
      float edge = smoothstep(-rim - aa, -rim, d);
      o = mix(o, mix(vec3(.13, .125, .16), vec3(.72, .7, .78), pow(.5 + .5 * sin(atan(p.y, p.x) * 2. + vNormal.x * 5. + .6), 2.)) + uGlow * .12, edge);
      float solid = mix(uGlass, 1., clamp(edge * .8 + max(o.r, max(o.g, o.b)) * .55, 0., 1.)); /* what glows stays solid */
      color = vec4(o * fog + ember, 1.) * inside * solid;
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
        throw new Error([gl.getProgramInfoLog(id), ...gl.getAttachedShaders(id).map((s) => gl.getShaderInfoLog(s))].join('\n'));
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
        Object.assign(entry, { tex: texture(false), shape: h / w, ready: Promise.resolve(), refresh(env, dial) { draw(c, env, dial); upload(entry.tex, c.canvas); } });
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
    const FX = { burn: 1, melt: 2, shatter: 3, glitch: 4, pixelate: 5, hole: 6, tv: 7, notch: 8 };
    /* a stop's own clock, its inks on their way to the chosen ones, its last tap */
    const live = (stop, dt) => {
      if (!stop.rgb) return;
      const { dial } = stop;
      stop.time = (stop.time || 40) + dt * (stop.rate ? stop.rate(dial) : 1);
      if (dial.tap) dial.tap.t += dt;
      const to = stop.tint?.(dial) || stop.ink;
      stop.rgb = to.map((hex, i) => rgb(hex).map((v, k) => stop.rgb[i][k] + (v - stop.rgb[i][k]) * (dt ? Math.min(1, dt * 5) : 1)));
    };
    /* closed in a second, gone for a moment, back in another */
    const gone = (stop) => {
      const act = recent(stop.dial, 2.4);
      if (!act.name?.startsWith('fx:')) return [0, 0];
      const t = act.t < 1.2 ? Math.min(1, act.t / 0.95) : Math.max(0, (2.4 - act.t) / 1.0);
      return [FX[act.name.slice(3)], Math.min(1, t) ** 1.4];
    };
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

      const [fx, shut] = gone(stop);
      (stop.panes || []).forEach((pane, i) => {
        if (stop.arrange) {
          const put = stop.arrange(i, stop.dial, env);
          if (!put) return;
          pane = { ...pane, ...put };
        }
        const entry = art.get(pane.art);
        if (!entry?.tex) return;
        if (entry.refresh && entry.at !== env.frame && (!entry.video || env.frame % 2)) { entry.at = env.frame; entry.refresh(env, stop.dial); }
        const crop = typeof pane.uv === 'function' ? pane.uv(env) : pane.uv || [0, 0, 1, 1];
        const shape = pane.art === 'feed' ? 0.62 : (entry.shape * crop[3]) / crop[2];
        let w = pane.w * near;
        let at;
        let yaw = pane.yaw || 0;
        let roll = pane.roll || 0;
        if (stop.orbit) {
          const row = i % 3;
          const a = (Math.floor(i / 3) / 12) * TAU + row * 0.35 + stop.time * (0.14 + row * 0.03) * (row % 2 ? -1 : 1);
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
          const act = recent(stop.dial, 6);
          if (act.name === 'close' && i === (act.n * 11) % stop.panes.length) {
            const k = Math.min(1, act.t * 1.6, Math.max(0, 6 - act.t)) ** 2 * (3 - 2 * Math.min(1, act.t * 1.6, Math.max(0, 6 - act.t)));
            at = at.map((v, axis) => v + ([0, 0.05, 0.75][axis] - v) * k);
            yaw *= 1 - k;
            w *= 1 + k * 1.1;
          }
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
          thick: pane.cut || pane.glass ? 0 : stop.orbit ? 2 : 5, glass: pane.glass || 1, crown: pane.crown, seed: i * 31, fx: pane.cut ? 0 : fx, shut: Math.min(1, shut * (1.12 - i * 0.06))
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
        gl.uniform1f(u('uGlass'), part.glass || 1);
        gl.uniform1f(u('uTear'), Math.min(1, part.tear));
        gl.uniform1f(u('uSeed'), part.seed || 0);
        const closing = part.fx && part.shut > 0;
        const apart = closing && part.fx === 3 ? part.shut * 1.5 : breakBy;
        if (closing && part.shut >= 1) continue;
        gl.uniform1i(u('uFx'), closing ? part.fx : 0);
        gl.uniform1f(u('uGone'), part.shut || 0);
        if (!apart && !closing) {
          if (part.crown) {
            const side = Math.cos(part.turn[0]) * (part.size[0] / 2 + 0.012);
            const into = -Math.sin(part.turn[0]) * (part.size[0] / 2);
            quad(part, 2, [0.05 * near, 0.17 * near], [part.at[0] + side, part.at[1] + part.size[1] * 0.2, part.at[2] + into - 0.03], 0, [1, 1], 0);
          }
          for (let k = part.thick || 0; k > 0; k--) quad(part, 2, part.size, part.at, -k * 0.012, [1, 1], 0);
        }
        quad(part, part.kind, part.size, part.at, 0, apart || closing ? part.cells : [1, 1], apart * (part.still ? 0.45 : 1));
      }
    };

    return {
      canvas,
      load,
      turn(dx, dy) { group.vyaw += dx * 0.0007; group.vpitch += dy * 0.0005; },
      shatter(power) { group.blast = 1; group.power = 0.45 + power * 0.28; },
      busy: () => group.blast > 0 || Math.abs(group.vyaw) + Math.abs(group.vpitch) > 1e-3,
      /* from and to are indexes; t runs 0 to 1 between them; way is 1 or -1 */
      /* bare: the background alone, for the list of all projects */
      render(w, h, dt, { from, to, t, way, speed, bare }, env) {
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
        for (const stop of new Set([a, b])) live(stop, dt);
        gl.viewport(0, 0, W, H);
        gl.bindVertexArray(vao);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);

        gl.useProgram(back.id);
        const u = back.at;
        gl.uniform2f(u('uRes'), W, H);
        gl.uniform2f(u('uHand'), env.point.x, env.point.y);
        gl.uniform1f(u('uLift'), lift);
        [['A', a], ['B', b]].forEach(([side, stop]) => {
          gl.uniform1f(u(`uTime${side}`), stop.time || 0);
          gl.uniform1f(u(`uKnob${side}`), stop.knob?.(stop.dial) || 0);
        });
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
        for (const [stop, delta] of stops) if (!bare && stop.rgb && delta > -0.3) drawStop(stop, delta, env, lift, by);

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

  window.sarinWorlds = { list: LIST, front: FRONT.length, stage };
})();
