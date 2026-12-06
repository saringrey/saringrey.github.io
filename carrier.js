/* Channel 00. Native controls are available independently of the 3D renderer. */
(() => {
  const dialog = document.getElementById('room-00');
  if (!dialog?.showModal) return;

  const title = dialog.querySelector('h2');
  const portrait = dialog.querySelector('.carrier__portrait');
  const art = portrait.querySelector('.carrier__art');
  const image = art.querySelector('img');
  const action = portrait.querySelector('.carrier__action > span');
  const root = document.documentElement;
  let scattered = false;
  let rendererReady;
  let wake = () => {};

  function emit(open) {
    window.dispatchEvent(new CustomEvent('portfolio:channel', { detail: { id: '00', open } }));
  }

  document.querySelector('.carrier-entry').hidden = false;
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest?.('[data-carrier-open]');
    if (!trigger || dialog.open || document.querySelector('dialog[open]')) return;
    trigger.focus({ preventScroll: true });
    dialog.showModal();
    dialog.scrollTop = 0;
    title.focus({ preventScroll: true });
    emit(true);
    rendererReady ||= createRenderer().catch(() => {});
    wake();
  });

  dialog.addEventListener('close', () => {
    if (!dialog.open) emit(false);
  });
  dialog.querySelector('[data-carrier-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('.carrier__sections').addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.target.closest('a[href]')) dialog.close();
  });

  portrait.addEventListener('click', () => {
    scattered = !scattered;
    portrait.toggleAttribute('data-scattered', scattered);
    action.textContent = scattered ? 'Reassemble sigil' : 'Scatter sigil';
    wake();
  });

  async function createRenderer() {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: true, antialias: false });
    if (!context) return;

    const THREE = await import('./vendor/three.module.min.js');
    await image.decode();

    // Sample the original ink silhouette into one geometry. Depth and fragment
    // travel are stable on every visit so the two states always line up.
    const sample = document.createElement('canvas');
    sample.width = 140;
    sample.height = 188;
    const ink = sample.getContext('2d');
    ink.drawImage(image, 0, 0, sample.width, sample.height);
    const pixels = ink.getImageData(0, 0, sample.width, sample.height).data;
    const positions = [];
    const fragments = [];
    const density = [];
    for (let y = 0; y < sample.height; y++) {
      for (let x = 0; x < sample.width; x++) {
        const index = y * sample.width + x;
        const alpha = pixels[index * 4 + 3] / 255;
        if (alpha < 0.35) continue;
        const row = (y % 19) / 19;
        const noise = Math.sin(index * 56.78);
        const px = (x - sample.width / 2) / sample.height;
        const py = 0.5 - y / sample.height;
        positions.push(px, py, 0.06 * noise + 0.12 * (1 - 3 * Math.abs(px)));
        fragments.push(px * 0.58 + (row - 0.5) * 0.31 + noise * 0.12,
          py * 0.17 + noise * 0.09, noise * 0.6);
        density.push(alpha * (0.65 + 0.35 * Math.abs(noise)));
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('fragmentOffset', new THREE.Float32BufferAttribute(fragments, 3));
    geometry.setAttribute('density', new THREE.Float32BufferAttribute(density, 1));
    const uniforms = { spread: { value: 0 }, pointSize: { value: 1 } };
    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float spread, pointSize;
        attribute vec3 fragmentOffset;
        attribute float density;
        varying float ink, tint;
        void main() {
          vec3 p = position + fragmentOffset * spread;
          vec4 view = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * view;
          gl_PointSize = pointSize * (2.5 / -view.z) * mix(1.0, 0.77, spread);
          ink = density;
          tint = clamp(0.48 + p.z * 0.72, 0.0, 1.0);
        }`,
      fragmentShader: `
        varying float ink, tint;
        void main() {
          float edge = 1.0 - smoothstep(0.15, 0.5, length(gl_PointCoord - 0.5));
          vec3 bone = vec3(0.93, 0.90, 0.84);
          vec3 lavender = vec3(0.68, 0.63, 0.82);
          gl_FragColor = vec4(mix(lavender, bone, tint), edge * ink);
        }`
    });

    const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
    const scene = new THREE.Scene();
    const sigil = new THREE.Points(geometry, material);
    sigil.frustumCulled = false;
    scene.add(sigil);
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 10);
    art.append(canvas);

    let frame = 0;
    let lastTime = 0;
    let tiltX = 0;
    let tiltY = 0;
    let visible = false;
    let lost = false;
    let needsResize = true;

    wake = () => {
      if (!frame && dialog.open && visible && !document.hidden && !lost) {
        frame = requestAnimationFrame(draw);
      }
    };

    function draw(now) {
      frame = 0;
      if (!dialog.open || !visible || document.hidden || lost) return;
      if (needsResize) {
        const width = art.clientWidth;
        const height = art.clientHeight;
        if (!width || !height) return;
        needsResize = false;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        renderer.setPixelRatio(dpr);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.position.z = Math.max(2.7, 2.2 / camera.aspect);
        camera.updateProjectionMatrix();
        uniforms.pointSize.value = Math.max(1.4, height / 165) * dpr;
      }

      const reduced = root.dataset.motion === 'reduced';
      const delta = Math.min(64, now - lastTime);
      lastTime = now;
      const blend = reduced ? 1 : 1 - Math.exp(-delta / 115);
      const target = Number(scattered);
      uniforms.spread.value = THREE.MathUtils.lerp(uniforms.spread.value, target, blend);
      sigil.rotation.x = THREE.MathUtils.lerp(sigil.rotation.x, reduced ? 0 : tiltX, blend);
      sigil.rotation.y = THREE.MathUtils.lerp(sigil.rotation.y, reduced ? 0 : tiltY, blend);
      renderer.render(scene, camera);
      art.classList.add('is-rendering');

      if (!reduced && (
        Math.abs(uniforms.spread.value - target) > 0.003 ||
        Math.abs(sigil.rotation.x - tiltX) > 0.003 ||
        Math.abs(sigil.rotation.y - tiltY) > 0.003
      )) wake();
    }

    portrait.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || root.dataset.motion === 'reduced') return;
      const bounds = art.getBoundingClientRect();
      tiltX = THREE.MathUtils.clamp(0.5 - (event.clientY - bounds.top) / bounds.height, -0.5, 0.5) * 0.38;
      tiltY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.64;
      wake();
    }, { passive: true });
    portrait.addEventListener('pointerleave', () => {
      tiltX = tiltY = 0;
      wake();
    });
    new ResizeObserver(() => {
      needsResize = true;
      wake();
    }).observe(art);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }).observe(art);
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      lost = true;
      art.classList.remove('is-rendering');
    });
    canvas.addEventListener('webglcontextrestored', () => {
      lost = false;
      needsResize = true;
      wake();
    });
    window.addEventListener('portfolio:motion', () => {
      tiltX = tiltY = 0;
      wake();
    });
    document.addEventListener('visibilitychange', wake);
  }
})();
