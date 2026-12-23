/* terminal — the hidden signal terminal.
   Open it from the splash, or type "help" anywhere on the page. */
(() => {
  if (!('showModal' in HTMLDialogElement.prototype)) return;

  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const root = document.documentElement;

  const box = make('dialog', 'term');
  box.setAttribute('aria-labelledby', 'term-title');
  const head = make('header', 'term__head');
  const title = make('h2', '', 'signal terminal');
  title.id = 'term-title';
  const close = make('button', '', 'Close');
  close.type = 'button';
  head.append(title, close);
  const log = make('div', 'term__log');
  log.setAttribute('role', 'log');
  log.tabIndex = 0;
  const form = make('form', 'term__form');
  const prompt = make('label', '', 'operator@signal:~$');
  prompt.htmlFor = 'term-input';
  const input = make('input');
  input.id = 'term-input';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('autocorrect', 'off');
  input.enterKeyHint = 'go';
  form.append(prompt, input);
  box.append(head, log, form);
  document.body.append(box);

  const print = (text, kind) => {
    text.split('\n').forEach((line) => log.append(make('p', kind ? `is-${kind}` : '', line || '\u00a0')));
    log.scrollTop = log.scrollHeight;
  };

  const PLACES = ['top', 'transmission', 'interlude', 'signal-descent', 'artifacts',
    ...[...document.querySelectorAll('.case[id]')].map((c) => c.id), 'phantasm', 'doctrine', 'uplink'];

  const go = (id) => {
    window.sarinLeaveSplash?.();
    box.close();
    const target = document.getElementById(id);
    target.scrollIntoView({ behavior: 'instant' });
    target.focus({ preventScroll: true });
  };

  const COMMANDS = {
    help: () => print([
      'help              this list',
      'whoami            identify the operator',
      'ls                list what is here',
      'cat manifesto     read the manifesto',
      'goto <place>      travel to a section or project',
      'play <project>    run a project',
      'decay             six seconds of entropy',
      'sound on|off      the drone',
      'clear             wipe this log',
      'exit              close the terminal'
    ].join('\n')),
    whoami: () => print('operator // local\nyou are holding the cursor.'),
    ls: () => print(`manifesto\n\nplaces:   ${PLACES.join('  ')}\n\nplayable: ${(window.sarinPlay?.ids || []).join('  ')}`),
    cat: (what) => {
      if (what !== 'manifesto') { print(what ? `no such file: ${what}` : 'usage: cat manifesto', 'error'); return; }
      print('the machine is not hidden. it is only quiet.\n\ni build until the system shows its seams,\nthen i leave the seams visible.\n\nif you are reading this, you already found one.');
    },
    goto: (where) => {
      if (PLACES.includes(where)) go(where);
      else print(where ? `no such place: ${where}\ntype ls to see them all.` : 'usage: goto <place>', 'error');
    },
    play: (what) => {
      const ids = window.sarinPlay?.ids || [];
      const id = ids.find((x) => x === what || (what && x.replace('-', '').startsWith(what.replace(/[.-]/g, ''))));
      if (!id) { print(`usage: play ${ids.join(' | ')}`, 'error'); return; }
      box.close();
      window.sarinPlay.run(id);
    },
    decay: () => {
      if (root.dataset.motion === 'reduced') { print('motion is paused, so entropy is off.'); return; }
      root.classList.add('is-decaying');
      setTimeout(() => root.classList.remove('is-decaying'), 6000);
      window.dispatchEvent(new CustomEvent('sarin:hit', { detail: { power: 1 } }));
      print('entropy engaged. 6s.');
    },
    sound: async (mode) => {
      if (!window.sarinSound || !['on', 'off'].includes(mode)) { print('usage: sound on|off', 'error'); return; }
      await window.sarinSound.set(mode === 'on');
      print(`sound ${mode}.`);
    },
    clear: () => log.replaceChildren(),
    exit: () => box.close()
  };

  const history = [];
  let cursor = 0;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const line = input.value.trim();
    input.value = '';
    if (!line) return;
    history.push(line);
    cursor = history.length;
    print(`$ ${line}`, 'echo');
    const [name, arg] = line.toLowerCase().split(/\s+/);
    if (Object.hasOwn(COMMANDS, name)) COMMANDS[name](arg);
    else print(`command not found: ${name}\ntype help for the list.`, 'error');
  });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[cursor] || '';
  });

  // The software keyboard can resize only the visual viewport in iOS Safari.
  const viewport = window.visualViewport;
  const fitKeyboard = () => {
    if (!box.open || !viewport || viewport.scale !== 1) return;
    box.style.top = `${viewport.offsetTop}px`;
    box.style.bottom = `${Math.max(0, innerHeight - viewport.height - viewport.offsetTop)}px`;
    box.style.maxHeight = `${Math.max(0, viewport.height - 16)}px`;
  };
  const open = () => {
    if (box.open) return;
    box.showModal();
    fitKeyboard();
    viewport?.addEventListener('resize', fitKeyboard);
    viewport?.addEventListener('scroll', fitKeyboard);
    if (!log.childElementCount) print('signal acquired. type help.');
    input.focus();
  };
  close.addEventListener('click', () => box.close());
  box.addEventListener('close', () => {
    viewport?.removeEventListener('resize', fitKeyboard);
    viewport?.removeEventListener('scroll', fitKeyboard);
  });
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-terminal]')) open(); });

  let typed = '';
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    if (document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'help') {
      e.preventDefault();
      typed = '';
      open();
    }
  });
})();
