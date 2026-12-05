import { createElement as h, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function trackLens(event) {
  if (event.pointerType !== 'mouse' || reducedMotion.matches || document.documentElement.dataset.motion === 'reduced') return;

  const surface = event.currentTarget;
  const bounds = surface.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));

  surface.dataset.tracking = '';
  surface.style.setProperty('--lens-x', `${x * 100}%`);
  surface.style.setProperty('--lens-y', `${y * 100}%`);
  surface.style.setProperty('--lens-pitch', `${(0.5 - y) * 6}deg`);
  surface.style.setProperty('--lens-yaw', `${(x - 0.5) * 8}deg`);
}

function clearLens(event) {
  delete event.currentTarget.dataset.tracking;
}

function titleFor(project) {
  return [project.title, h('span', { key: 'suffix' }, project.suffix)];
}

function ArtifactExplorer({ projects, selected, select, inspect }) {
  const listButtons = useRef([]);
  const project = projects[selected];

  function onIndexKey(event, index) {
    let next;

    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index + projects.length - 1) % projects.length;
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % projects.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = projects.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    select(next);
    listButtons.current[next]?.focus();
  }

  return h('div', { className: 'artifact-explorer' },
    h('div', { className: 'artifact-explorer__index' },
      h('ul', { className: 'artifact-explorer__list', 'aria-label': 'Project previews' },
        projects.map((entry, index) => h('li', { key: entry.href },
          h('button', {
            className: 'artifact-explorer__row',
            type: 'button',
            'aria-pressed': index === selected,
            'aria-controls': 'artifact-preview',
            ref: (element) => { listButtons.current[index] = element; },
            onClick: () => select(index),
            onKeyDown: (event) => onIndexKey(event, index),
            onPointerEnter: (event) => {
              if (event.pointerType === 'mouse' && !document.activeElement?.matches(':focus-visible')) {
                select(index);
              }
            },
          },
          h('span', { className: 'artifact-explorer__number', 'aria-hidden': 'true' }, entry.number),
          h('span', { className: 'artifact-explorer__name' }, titleFor(entry)),
          h('span', { className: 'artifact-explorer__year', 'aria-hidden': 'true' }, entry.year),
          h('span', { className: 'artifact-explorer__indicator', 'aria-hidden': 'true' })),
        )),
      ),
      h('div', { className: 'artifact-explorer__detail' },
        h('p', { className: 'artifact-explorer__type', key: project.href }, project.type),
        h('a', {
          className: 'artifact-explorer__link',
          href: project.href,
          'aria-label': `Read the ${project.name} case study`,
        }, 'Read case study', h('span', { 'aria-hidden': 'true' }, '↘')),
      ),
    ),
    h('div', { className: 'artifact-explorer__preview', id: 'artifact-preview' },
      h('button', {
        className: 'artifact-explorer__plate',
        type: 'button',
        'aria-label': `Inspect ${project.name} screenshot`,
        onClick: (event) => inspect(project.media, event.currentTarget),
        onPointerMove: trackLens,
        onPointerLeave: clearLens,
        onPointerCancel: clearLens,
      },
      h('span', { className: 'artifact-explorer__frames', 'aria-hidden': 'true' },
        projects.map((entry, index) => h('span', {
          className: 'artifact-explorer__frame',
          'data-active': index === selected ? '' : undefined,
          'data-portrait': entry.media.width < entry.media.height ? '' : undefined,
          key: entry.href,
        }, h('img', {
          src: entry.media.src,
          width: entry.media.width,
          height: entry.media.height,
          alt: '',
          loading: 'lazy',
          decoding: 'async',
        }))),
      ),
      h('span', { className: 'artifact-viewfinder', 'aria-hidden': 'true' }),
      h('span', { className: 'artifact-inspect', 'aria-hidden': 'true' }, 'Inspect frame'),
      ),
      h('p', { className: 'artifact-explorer__caption', key: project.href }, project.media.caption),
    ),
  );
}

function FigureControl({ media, inspect }) {
  return h('button', {
    className: 'artifact-media__control',
    'aria-label': `Inspect frame: ${media.caption}`,
    type: 'button',
    onClick: (event) => inspect(media, event.currentTarget),
    onPointerMove: trackLens,
    onPointerLeave: clearLens,
    onPointerCancel: clearLens,
  },
  h('span', { className: 'artifact-viewfinder', 'aria-hidden': 'true' }),
  h('span', { className: 'artifact-inspect', 'aria-hidden': 'true' }, 'Inspect frame'));
}

function ArtifactViewer({ gallery, active, setActive, onClose }) {
  const dialog = useRef(null);
  const closeButton = useRef(null);
  const open = active !== null;
  const media = gallery[active];

  useLayoutEffect(() => {
    const panel = dialog.current;

    if (open && !panel.open) {
      panel.showModal();
      closeButton.current.focus({ preventScroll: true });
    }
  }, [open]);

  function step(direction) {
    setActive((index) => (index + direction + gallery.length) % gallery.length);
  }

  return createPortal(h('dialog', {
    className: 'artifact-viewer',
    'aria-labelledby': 'artifact-viewer-title',
    ref: dialog,
    onClose,
    onClick: (event) => {
      if (event.target === event.currentTarget) dialog.current.close();
    },
    onKeyDown: (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    },
  },
  h('div', { className: 'artifact-viewer__body' },
    h('header', { className: 'artifact-viewer__head' },
      h('h2', { id: 'artifact-viewer-title' }, 'Artifact viewer'),
      h('button', {
        type: 'button',
        className: 'artifact-viewer__button',
        ref: closeButton,
        onClick: () => dialog.current.close(),
      }, 'Close'),
    ),
    media && h('figure', { className: 'artifact-viewer__figure' },
      h('img', { key: media.src, src: media.src, alt: media.alt, width: media.width, height: media.height }),
      h('figcaption', { 'aria-live': 'polite' }, media.caption),
    ),
    h('div', { className: 'artifact-viewer__nav' },
      h('button', { className: 'artifact-viewer__button', type: 'button', onClick: () => step(-1) }, 'Previous frame'),
      h('span', {}, open ? `${active + 1} / ${gallery.length}` : ''),
      h('button', { className: 'artifact-viewer__button', type: 'button', onClick: () => step(1) }, 'Next frame'),
    ),
  )), document.body);
}

function ArtifactExperience({ projects, gallery, section }) {
  const [selected, select] = useState(0);
  const [active, setActive] = useState(null);
  const trigger = useRef(null);

  useLayoutEffect(() => {
    section.classList.add('artifacts-explorer-ready');
    return () => section.classList.remove('artifacts-explorer-ready');
  }, [section]);

  function inspect(media, element) {
    trigger.current = element;
    setActive(gallery.indexOf(media));
  }

  return h('div', { className: 'artifact-experience' },
    h(ArtifactExplorer, { projects, selected, select, inspect }),
    h(ArtifactViewer, {
      gallery,
      active,
      setActive,
      onClose: () => {
        setActive(null);
        trigger.current?.focus({ preventScroll: true });
        trigger.current = null;
      },
    }),
    gallery.map((media) => createPortal(h(FigureControl, { media, inspect }), media.figure, media.src)),
  );
}

const index = document.querySelector('#work-index');

if (index && typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function') {
  const section = index.closest('#artifacts');
  const gallery = Array.from(section.querySelectorAll('.case__media, .shots__shot, .pair figure'), (figure) => {
    const image = figure.querySelector('img');

    return {
      figure,
      src: image.getAttribute('src'),
      width: Number(image.getAttribute('width')),
      height: Number(image.getAttribute('height')),
      alt: image.alt,
      caption: figure.querySelector('figcaption').textContent.trim().replace(/\s+/g, ' '),
    };
  });
  const projects = Array.from(index.querySelectorAll('a[data-preview]'), (row) => {
    const title = row.querySelector('.index__title');

    return {
      href: row.getAttribute('href'),
      name: row.dataset.label,
      title: title.firstChild.textContent.trim(),
      suffix: title.querySelector('.lt').textContent,
      number: row.querySelector('.index__num').textContent,
      year: row.querySelector('.index__year').textContent,
      type: row.querySelector('.index__desc').textContent,
      media: gallery.find((entry) => entry.src === row.dataset.preview),
    };
  }).filter((project) => project.media);

  if (projects.length) {
    const mount = document.createElement('div');
    index.before(mount);
    createRoot(mount).render(h(ArtifactExperience, { projects, gallery, section }));
  }
}
