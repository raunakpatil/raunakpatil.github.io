// A small wrapper around three.js: one "stage" per 3D section.
// It only renders while the section is on screen, resizes with its box,
// supports HTML labels (CSS2D), hover/click picking and an optional orbit camera.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export { THREE };

// Phones allow only about eight 3D canvases at once, so stations that scroll out of memory give theirs back.
const live = new Set();
export function release(root) {
  for (const s of [...live]) if (root.contains(s.container)) { s.stop(); live.delete(s); }
}

export function createStage(container, opts = {}) {
  const {
    fov = 38, camera: camPos = [0, 8, 14], target = [0, 0, 0], orbit = true,
    autoRotate = false, minPolar = 0.15, maxPolar = Math.PI / 2.05, shadows = false, night = false,
  } = opts;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.prepend(renderer.domElement);
  container.classList.toggle('night', night);

  const labels = new CSS2DRenderer();
  Object.assign(labels.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 2000);
  camera.position.set(...camPos);

  scene.add(new THREE.HemisphereLight(0xffffff, night ? 0x6a5cf0 : 0xd8d2ff, 2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(6, 12, 8);
  if (shadows) {
    sun.castShadow = true;
    const px = container.clientWidth < 600 ? 1024 : 2048; sun.shadow.mapSize.set(px, px); // lighter on phones
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
  }
  scene.add(sun);

  let controls = null;
  if (orbit) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = minPolar;
    controls.maxPolarAngle = maxPolar;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.6;
    // Wheel zoom only with Ctrl/Cmd held, so the page still scrolls normally
    controls.enableZoom = false;
    renderer.domElement.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const dir = camera.position.clone().sub(controls.target);
      dir.multiplyScalar(e.deltaY > 0 ? 1.08 : 0.92);
      const len = dir.length();
      if (len > 2 && len < 400) camera.position.copy(controls.target).add(dir);
    }, { passive: false });
    // Phones: an up/down swipe still scrolls the page, a sideways swipe turns the scene
    renderer.domElement.style.touchAction = 'pan-y';
    controls.update();
  } else {
    camera.lookAt(...target);
  }

  // ---- size ----
  // Scenes are composed for a landscape box (designAspect). On narrower screens
  // (phones, portrait), pull the camera back so the whole scene still fits.
  const designAspect = opts.designAspect ?? 1.6;
  const baseOffset = camera.position.clone().sub(new THREE.Vector3(...target));
  let lastFactor = 1;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const factor = Math.min(2.4, Math.max(1, designAspect / camera.aspect));
    if (Math.abs(factor - lastFactor) > 0.01) {
      const center = controls ? controls.target : new THREE.Vector3(...target);
      const dir = camera.position.clone().sub(center);
      const scaled = dir.lengthSq() > 0 ? dir.normalize().multiplyScalar(baseOffset.length() * factor) : baseOffset.clone().multiplyScalar(factor);
      camera.position.copy(center).add(scaled);
      if (!controls) camera.lookAt(center);
      lastFactor = factor;
    }
  }
  const sizer = new ResizeObserver(resize); sizer.observe(container);
  resize();

  // ---- loop: only while visible ----
  const tickers = [];
  let visible = false, dead = false, raf = 0, last = performance.now();
  const clock = { t: 0 };
  function frame(now) {
    raf = 0;
    if (dead) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));      // a frame can carry a time from just before we woke up
    last = now;
    clock.t += dt;
    for (const fn of tickers) fn(dt, clock.t);
    controls && controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    if (visible) raf = requestAnimationFrame(frame);
  }
  const watcher = new IntersectionObserver((seen) => {
    const entry = seen.at(-1);      // several changes can arrive at once: only the newest counts
    visible = entry.isIntersecting;
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }, { rootMargin: '120px' });
  watcher.observe(container);
  live.add({ container, stop() { dead = true; visible = false; cancelAnimationFrame(raf); sizer.disconnect(); watcher.disconnect(); renderer.dispose(); renderer.forceContextLoss(); } });

  // ---- picking ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function ndc(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    return pointer;
  }
  function pick(e, objects) {
    raycaster.setFromCamera(ndc(e), camera);
    return raycaster.intersectObjects(objects, false)[0] || null;
  }
  // hover + click on a set of objects (or an InstancedMesh, with instanceId)
  function interact(objects, { onHover, onLeave, onClick } = {}) {
    let downAt = null, current = null;
    const el = renderer.domElement;
    el.addEventListener('pointermove', (e) => {
      const hit = pick(e, typeof objects === 'function' ? objects() : objects);
      const key = hit ? `${hit.object.uuid}:${hit.instanceId ?? ''}` : null;
      if (key !== current) { if (current && onLeave) onLeave(); current = key; }
      el.style.cursor = hit ? 'pointer' : '';
      if (hit && onHover) onHover(hit, e);
    });
    el.addEventListener('pointerleave', () => { current = null; onLeave && onLeave(); el.style.cursor = ''; });
    el.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', (e) => {
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return; // it was a drag
      const hit = pick(e, typeof objects === 'function' ? objects() : objects);
      if (onClick) onClick(hit, e);
    });
  }

  function label(text, { className = 'label3d', html = false, x = 0.5 } = {}) {
    const div = document.createElement('div');
    div.className = className;
    if (html) div.innerHTML = text; else div.textContent = text;
    return new CSS2DObject(div);
  }

  return {
    THREE, renderer, scene, camera, controls, raycaster, ndc, pick, interact, label,
    onTick: (fn) => tickers.push(fn), resize, isVisible: () => visible,
  };
}

// Simple easing helpers
export const ease = {
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};
