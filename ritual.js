/* ritual.js - hidden interactions, signal fragments and the secret terminal.
   Classic deferred IIFE. No imports, no dependencies, no eval.

   Owns localStorage['portfolio.rituals'] (a JSON array of secret ids) and the
   .ritual-* classes / --ritual-* variables. Every timeout is tracked and
   cleared on motion-off or when the terminal closes. */
(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const STORE_KEY = 'portfolio.rituals';

  const SECRETS = [
    { id: 'konami', label: 'override sequence' },
    { id: 'sarin', label: 'signature match' },
    { id: 'decay', label: 'entropy ritual' },
    { id: 'help', label: 'secret terminal' },
    { id: 'sigil', label: 'rune ring' },
    { id: 'archive', label: 'archive phase' },
    { id: 'idle', label: 'ghost carrier' }
  ];
  const SECRET_IDS = SECRETS.map((secret) => secret.id);
  const found = new Set();

  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved)) {
        saved.forEach((id) => {
          if (SECRET_IDS.includes(id)) found.add(id);
        });
      }
    }
  } catch {
    /* private mode: keep the session in memory only */
  }

  const save = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(SECRET_IDS.filter((id) => found.has(id))));
    } catch {
      /* private mode: fail silently */
    }
  };

  const reduced = () => root.dataset.motion === 'reduced'
    || (root.dataset.motion === undefined && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  /* ---------------- timer registry ---------------- */
  const pending = new Map();

  const cancel = (name) => {
    const id = pending.get(name);
    if (id !== undefined) {
      window.clearTimeout(id);
      pending.delete(name);
    }
  };

  const later = (name, fn, ms) => {
    cancel(name);
    const id = window.setTimeout(() => {
      pending.delete(name);
      fn();
    }, ms);
    pending.set(name, id);
    return id;
  };

  const cancelAll = () => {
    pending.forEach((id) => window.clearTimeout(id));
    pending.clear();
  };

  /* ---------------- fixed furniture ---------------- */
  const status = node('span', 'ritual-sr');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const hud = node('div', 'ritual-hud');
  hud.setAttribute('aria-hidden', 'true');

  const ghost = node('div', 'ritual-ghost', '// ghost carrier · still here');
  ghost.setAttribute('aria-hidden', 'true');

  const entropyVeil = node('div', 'ritual-entropy-veil');
  entropyVeil.setAttribute('aria-hidden', 'true');

  const archiveVeil = node('div', 'ritual-archive-veil');
  archiveVeil.setAttribute('aria-hidden', 'true');

  const override = node('div', 'ritual-override');
  override.setAttribute('aria-hidden', 'true');
  override.append(
    node('p', 'ritual-override__title', 'OVERRIDE'),
    node('p', 'ritual-override__line', '> root access granted // hello, operator')
  );

  const meter = node('button', 'ritual-meter');
  meter.type = 'button';
  meter.setAttribute('aria-haspopup', 'dialog');
  meter.setAttribute('aria-controls', 'ritual-terminal');

  const diamondRow = node('span', 'ritual-meter__diamonds');
  diamondRow.setAttribute('aria-hidden', 'true');
  const diamonds = SECRET_IDS.map(() => {
    const diamond = node('span', 'ritual-meter__diamond', '◇');
    diamondRow.append(diamond);
    return diamond;
  });

  const meterCount = node('span', 'ritual-meter__count');
  meterCount.setAttribute('aria-hidden', 'true');
  meter.append(diamondRow, meterCount);

  body.append(status, hud, ghost, entropyVeil, archiveVeil, override, meter);

  const updateMeter = () => {
    const count = found.size;
    meter.setAttribute('aria-label', `Signal fragments: ${count} of ${SECRET_IDS.length} discovered`);
    meterCount.textContent = `${String(count).padStart(2, '0')}/${String(SECRET_IDS.length).padStart(2, '0')}`;
    diamonds.forEach((diamond, index) => {
      diamond.classList.toggle('ritual-found', found.has(SECRET_IDS[index]));
    });
  };

  const announce = (message) => {
    status.textContent = message;
  };

  const discover = (id) => {
    const secret = SECRETS.find((entry) => entry.id === id);
    if (!secret || found.has(id)) return;
    found.add(id);
    save();
    updateMeter();

    const diamond = diamonds[SECRET_IDS.indexOf(id)];
    if (diamond) {
      diamond.classList.add('ritual-pulse');
      later(`pulse-${id}`, () => diamond.classList.remove('ritual-pulse'), 900);
    }
    announce(`Signal fragment ${found.size} of ${SECRET_IDS.length} discovered: ${secret.label}.`);
  };

  const showHud = (text, ms = 3200) => {
    hud.textContent = text;
    hud.classList.add('ritual-on');
    later('hud', () => hud.classList.remove('ritual-on'), ms);
  };

  /* ---------------- page anchors ---------------- */
  const heroTitle = document.getElementById('hero-title');
  const sigil = document.querySelector('.hero__sigil');
  const footYear = Array.from(document.querySelectorAll('.foot__row span'))
    .find((span) => span.textContent.includes('©'));

  const glitchTitle = () => {
    if (!heroTitle) return;
    heroTitle.classList.remove('ritual-glitch');
    void heroTitle.offsetWidth;
    heroTitle.classList.add('ritual-glitch');
    later('glitch', () => heroTitle.classList.remove('ritual-glitch'), 850);
  };

  /* ---------------- konami ---------------- */
  const KONAMI = [
    'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'
  ];
  let konamiIndex = 0;

  const runOverride = () => {
    root.classList.add('ritual-override');
    override.classList.remove('ritual-on');
    void override.offsetWidth;
    override.classList.add('ritual-on');
    later('override', () => override.classList.remove('ritual-on'), 2800);
    discover('konami');
  };

  /* ---------------- entropy ---------------- */
  const runEntropy = () => {
    root.classList.add('ritual-entropy');
    entropyVeil.classList.add('ritual-on');
    later('entropy', () => {
      root.classList.remove('ritual-entropy');
      entropyVeil.classList.remove('ritual-on');
    }, 6000);
    discover('decay');
  };

  /* ---------------- archive ---------------- */
  let archiveOn = false;

  const setArchive = (on) => {
    archiveOn = on;
    root.classList.toggle('ritual-archive', on);
    archiveVeil.classList.toggle('ritual-on', on);
    if (on) {
      discover('archive');
      later('archive', () => setArchive(false), 8000);
    } else {
      cancel('archive');
    }
  };

  const toggleArchive = () => setArchive(!archiveOn);
  footYear?.addEventListener('dblclick', toggleArchive);

  /* ---------------- sigil ---------------- */
  const RUNES = ['◇', '✳', '⟡', '✦', '◈', '✧', '⟢', '✳'];
  const runeRing = node('span', 'ritual-rune-ring');
  runeRing.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 12; i += 1) {
    const rune = node('span', 'ritual-rune', RUNES[i % RUNES.length]);
    rune.style.setProperty('--ritual-i', String(i));
    runeRing.append(rune);
  }
  sigil?.append(runeRing);

  let sigilClicks = 0;
  sigil?.addEventListener('click', () => {
    sigilClicks += 1;
    if (sigilClicks < 5) return;
    sigilClicks = 0;
    sigil.classList.add('ritual-sigil-unlocked');
    showHud('> sigil_000 unlocked // rune ring engaged');
    discover('sigil');
  });

  /* ---------------- idle carrier ---------------- */
  let ghostShown = false;
  let lastIdleReset = 0;

  const canIdle = () => !reduced()
    && !found.has('idle')
    && !ghostShown
    && !document.querySelector('dialog[open]')
    && document.visibilityState === 'visible';

  const startIdle = () => {
    cancel('idle');
    if (!canIdle()) return;
    later('idle', () => {
      if (!canIdle()) return;
      ghostShown = true;
      ghost.classList.add('ritual-on');
    }, 45000);
  };

  const noteActivity = () => {
    if (ghostShown || found.has('idle') || reduced()) return;
    const now = Date.now();
    if (now - lastIdleReset < 1000) return;
    lastIdleReset = now;
    startIdle();
  };

  const wake = (event) => {
    noteActivity();
    if (!ghostShown) return;
    if (event.type !== 'pointermove' && event.type !== 'scroll') return;
    ghostShown = false;
    ghost.classList.remove('ritual-on');
    cancel('idle');
    discover('idle');
  };

  window.addEventListener('pointermove', wake, { passive: true });
  window.addEventListener('pointerdown', wake, { passive: true });
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('touchstart', wake, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel('idle');
    else startIdle();
  });

  /* ---------------- secret terminal ---------------- */
  const terminal = node('dialog', 'ritual-terminal');
  terminal.id = 'ritual-terminal';
  terminal.setAttribute('aria-labelledby', 'ritual-terminal-title');

  const terminalPanel = node('div', 'ritual-terminal__panel');
  const terminalHead = node('header', 'ritual-terminal__head');
  const terminalTitle = node('h2', 'ritual-terminal__title', 'signal terminal');
  terminalTitle.id = 'ritual-terminal-title';

  const terminalClose = node('button', 'ritual-terminal__close', 'esc');
  terminalClose.type = 'button';
  terminalClose.setAttribute('aria-label', 'Close terminal');
  terminalHead.append(terminalTitle, terminalClose);

  const terminalLog = node('div', 'ritual-terminal__log');
  terminalLog.setAttribute('role', 'log');
  terminalLog.setAttribute('aria-live', 'polite');
  terminalLog.setAttribute('aria-relevant', 'additions text');
  terminalLog.tabIndex = 0;

  const terminalForm = node('form', 'ritual-terminal__form');
  const terminalPrompt = node('label', 'ritual-terminal__prompt', 'operator@signal:~$');
  terminalPrompt.setAttribute('for', 'ritual-terminal-input');

  const terminalInput = node('input', 'ritual-terminal__input');
  terminalInput.id = 'ritual-terminal-input';
  terminalInput.type = 'text';
  terminalInput.autocomplete = 'off';
  terminalInput.spellcheck = false;
  terminalInput.placeholder = 'type help';
  terminalInput.setAttribute('autocapitalize', 'off');

  terminalForm.append(terminalPrompt, terminalInput);
  terminalPanel.append(terminalHead, terminalLog, terminalForm);
  terminal.append(terminalPanel);
  body.append(terminal);

  const writeLine = (text, kind = '') => {
    const line = node(
      'p',
      `ritual-terminal__line${kind ? ` ritual-terminal__line--${kind}` : ''}`,
      text
    );
    terminalLog.append(line);
    terminalLog.scrollTop = terminalLog.scrollHeight;
  };

  const writeLines = (lines, kind = '') => {
    lines.forEach((line) => writeLine(line, kind));
  };

  let wordBuffer = '';
  let opener = null;

  const openTerminal = (source) => {
    if (terminal.open) {
      terminalInput.focus();
      return;
    }
    opener = source instanceof HTMLElement && source !== document.body
      ? source
      : (document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : null);
    wordBuffer = '';
    cancel('idle');
    if (typeof terminal.showModal === 'function') terminal.showModal();
    else terminal.setAttribute('open', '');
    terminalInput.value = '';
    terminalInput.focus();
  };

  const closeTerminal = () => {
    if (typeof terminal.close === 'function') terminal.close();
    else terminal.removeAttribute('open');
  };

  const resetTransient = () => {
    cancelAll();
    root.classList.remove('ritual-entropy', 'ritual-archive');
    entropyVeil.classList.remove('ritual-on');
    archiveVeil.classList.remove('ritual-on');
    override.classList.remove('ritual-on');
    hud.classList.remove('ritual-on');
    ghost.classList.remove('ritual-on');
    heroTitle?.classList.remove('ritual-glitch');
    diamonds.forEach((diamond) => diamond.classList.remove('ritual-pulse'));
    archiveOn = false;
    ghostShown = false;
  };

  terminal.addEventListener('close', () => {
    resetTransient();
    if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus();
    opener = null;
    startIdle();
  });

  terminalClose.addEventListener('click', closeTerminal);
  terminal.addEventListener('click', (event) => {
    if (event.target === terminal) closeTerminal();
  });

  /* ---------------- commands ---------------- */
  const commandHelp = [
    'commands',
    '  help              this list',
    '  whoami            identify the operator',
    '  ls                list the machine',
    '  cat manifesto     read the manifesto',
    '  decay             run entropy for 6s',
    '  goto <section>    travel to a section id',
    '  motion on|off     toggle page motion',
    '  secrets           fragment ledger',
    '  clear             wipe this log',
    '  exit              close the terminal'
  ];

  const commandManifesto = [
    'the machine is not hidden. it is only quiet.',
    '',
    'i build until the system shows its seams,',
    'then i leave the seams visible.',
    '',
    'if you are reading this, you already found one.'
  ];

  const runCommand = (raw, options = {}) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (options.echo !== false) writeLine(`operator@signal:~$ ${trimmed}`, 'echo');

    const parts = trimmed.split(/\s+/);
    const command = parts[0].toLowerCase();
    const argument = parts[1] || '';

    switch (command) {
      case 'help':
        writeLines(commandHelp);
        break;

      case 'whoami':
        writeLines(['operator // local', 'you are holding the cursor.']);
        break;

      case 'ls':
        writeLines([
          'manifesto   secrets   sections/',
          'ghosts/     operator  terminal',
          '',
          'sections/: top transmission interlude artifacts sarinswarm greyos greyvision sarinspot phantasm doctrine uplink'
        ]);
        break;

      case 'cat':
        if (!argument) writeLine('usage: cat manifesto');
        else if (argument.toLowerCase() === 'manifesto') writeLines(commandManifesto);
        else writeLine(`no such file: ${argument}`, 'error');
        break;

      case 'decay':
        runEntropy();
        writeLine('entropy engaged // 6s');
        break;

      case 'goto': {
        if (!argument) {
          writeLine('usage: goto <section-id>');
          break;
        }
        const target = document.getElementById(argument);
        if (!target) {
          writeLine(`no such section: ${argument}`, 'error');
          break;
        }
        writeLine(`jumping to #${argument}`);
        if (typeof window.sarinScrollTo === 'function') window.sarinScrollTo(target);
        else target.scrollIntoView();
        break;
      }

      case 'motion': {
        const mode = argument.toLowerCase();
        if (mode !== 'on' && mode !== 'off') {
          writeLine('usage: motion on|off');
          break;
        }
        if (root.dataset.systemMotion === 'reduced') {
          writeLine('motion is locked by the system preference.');
          break;
        }
        const isReduced = root.dataset.motion === 'reduced';
        if (isReduced === (mode === 'off')) {
          writeLine(`motion already ${mode}.`);
          break;
        }
        window.dispatchEvent(new Event('portfolio:motion-toggle'));
        writeLine(`motion ${root.dataset.motion === 'reduced' ? 'off' : 'on'}.`);
        break;
      }

      case 'secrets': {
        const lines = [`signal fragments  ${found.size} / ${SECRET_IDS.length}`];
        SECRETS.forEach((secret, index) => {
          const mark = found.has(secret.id) ? '[x]' : '[ ]';
          lines.push(`  ${mark} ${String(index + 1).padStart(2, '0')}  ${secret.id.padEnd(8)} ${secret.label}`);
        });
        lines.push('', 'some are typed. some are touched. one waits.');
        writeLines(lines);
        break;
      }

      case 'clear':
        terminalLog.replaceChildren();
        break;

      case 'exit':
        closeTerminal();
        break;

      default:
        writeLine(`command not found: ${parts[0]}`, 'error');
        writeLine('type help for the manifest.', 'dim');
    }
  };

  const history = [];
  let historyIndex = 0;

  terminalForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const raw = terminalInput.value;
    terminalInput.value = '';
    if (!raw.trim()) return;
    history.push(raw);
    historyIndex = history.length;
    runCommand(raw);
  });

  terminalInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' && history.length) {
      event.preventDefault();
      historyIndex = Math.max(0, historyIndex - 1);
      terminalInput.value = history[historyIndex] || '';
    } else if (event.key === 'ArrowDown' && history.length) {
      event.preventDefault();
      historyIndex = Math.min(history.length, historyIndex + 1);
      terminalInput.value = history[historyIndex] || '';
    }
  });

  meter.addEventListener('click', () => {
    openTerminal(meter);
    runCommand('secrets');
  });

  /* ---------------- global keys ---------------- */
  const isEditable = (target) => {
    if (!(target instanceof Element)) return false;
    if (target.closest('input, textarea, select')) return true;
    const editable = target.closest('[contenteditable]');
    return Boolean(editable && editable.getAttribute('contenteditable') !== 'false');
  };

  const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));
  const MODIFIERS = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'];

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || isEditable(event.target) || dialogOpen()) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (MODIFIERS.includes(event.key) || event.repeat) return;
    noteActivity();

    const key = event.key;
    const expected = KONAMI[konamiIndex];
    if (key === expected || (expected.length === 1 && key.toLowerCase() === expected)) {
      konamiIndex += 1;
      if (konamiIndex === KONAMI.length) {
        konamiIndex = 0;
        runOverride();
      }
    } else {
      konamiIndex = key === KONAMI[0] ? 1 : 0;
    }

    if (key.length !== 1) return;
    wordBuffer = (wordBuffer + key.toLowerCase()).slice(-12);

    if (wordBuffer.endsWith('sarin')) {
      wordBuffer = '';
      glitchTitle();
      showHud('> signature accepted // sarin');
      discover('sarin');
    } else if (wordBuffer.endsWith('decay')) {
      wordBuffer = '';
      runEntropy();
    } else if (wordBuffer.endsWith('help')) {
      wordBuffer = '';
      discover('help');
      openTerminal();
    }
  });

  /* ---------------- motion contract ---------------- */
  window.addEventListener('portfolio:motion', () => {
    if (reduced()) resetTransient();
    else startIdle();
  });

  /* ---------------- boot ---------------- */
  updateMeter();
  if (found.has('konami')) root.classList.add('ritual-override');
  if (found.has('sigil')) sigil?.classList.add('ritual-sigil-unlocked');
  startIdle();
})();
