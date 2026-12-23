// The little stage on top of a game card. Ronie the robot watches you play, and the scene beside him is built by your
// right answers: words that stay in the phone, a growing stack of tokens. One 3D renderer draws all of them.
import * as THREE from 'three';
import { studio } from '../scenes/studio.js';
import { robot } from '../scenes/robot.js';
import { calm } from './ui.js';

const C = { ink: 0x07060c, white: 0xffffff, violet: 0x8b5cff, deep: 0x1c1733, green: 0x3dff9a, cyan: 0x2de2ff, pink: 0xff3bd4, amber: 0xffb547, red: 0xff5470, glass: 0x2a2546, dim: 0x4b4470 };
const E = { out: (t) => 1 - (1 - t) ** 3, io: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, bounce: (t) => { const n = 7.56, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + 0.75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + 0.9375 : n * (t -= 2.625 / d) * t + 0.984; }, lin: (t) => t };
let gl, env, make, live = [], raf = 0;
function room() {
  if (gl) return;
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; env = studio(gl); make = robot(THREE, env);
}
const box = new THREE.BoxGeometry(1, 1, 1), tube = new THREE.CylinderGeometry(1, 1, 1, 40), skins = new Map(), shared = new Set([box, tube]);
const skin = (c) => { if (!skins.has(c)) skins.set(c, make.gloss(c)); return skins.get(c); };

export function cast(canvas, kind, host) {
  room();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 2, 0.1, 80), tweens = [], beats = [], g2 = canvas.getContext('2d'); let time = 0;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b4cff, 2.1)); const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(-4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.001; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -3 }); scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.45 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // ---- props and moves ----
  const put = (m, x, y, z = 0, parent = scene) => { m.position.set(x, y, z); parent.add(m); return m; };
  const mesh = (geo, c, s, x, y, z, parent) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? skin(c) : c); m.scale.set(...s); m.castShadow = m.receiveShadow = true; return put(m, x, y, z, parent); };
  const cube = (c, w, h, d, x = 0, y = 0, z = 0, p) => mesh(box, c, [w, h, d], x, y, z, p), disc = (c, r, h, x = 0, y = 0, z = 0, p) => mesh(tube, c, [r, h, r], x, y, z, p), group = (x = 0, y = 0, z = 0) => put(new THREE.Group(), x, y, z);
  const word = (s, w, h, c = C.white, ink = '#07060c') => { const g = new THREE.Group(); cube(c, w, h, 0.5, 0, 0, 0, g); const k = document.createElement('canvas'); k.width = w * 150; k.height = h * 150; const p = k.getContext('2d'); p.font = `600 ${h * 82}px "Overpass Mono"`; p.fillStyle = ink; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(s, k.width / 2, k.height * 0.54, k.width - 16); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; put(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })), 0, 0, 0.256, g); return g; };
  const glowing = (c) => new THREE.MeshBasicMaterial({ color: c });
  const rod = (a, b, r = 0.045, c = C.dim) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = mesh(tube, c, [r, d.length(), r], 0, 0, 0); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const to = (o, p, d = 0.6, ease = E.io, wait = 0, done) => { if (calm()) { Object.assign(o, p); done?.(); return; } for (const k in p) { const i = tweens.findIndex((t) => t.o === o && t.k === k && !t.wait && !wait); if (i >= 0) tweens.splice(i, 1); } Object.entries(p).forEach(([k, v], i) => tweens.push({ o, k, v, from: null, d, ease, wait, t: 0, done: i ? null : done })); };
  const size = (o, s, d = 0.45, wait = 0, ease = E.back) => ['x', 'y', 'z'].forEach((k) => to(o.scale, { [k]: s }, d, ease, wait));
  const pop = (o, wait = 0) => { o.scale.setScalar(calm() ? 1 : 0.001); size(o, 1, 0.5, wait); return o; };
  const shiver = (o) => { const x = o.position.x; [0.12, -0.12, 0.08, 0].forEach((v, i) => to(o.position, { x: x + v }, 0.08, E.lin, i * 0.08)); };
  const paint = (m, c) => { m.material = skin(c); }, every = (f) => beats.push(f);
  const flash = (o, c = C.red) => { const parts = []; o.traverse((m) => m.isMesh && m.material.color && !m.material.map && parts.push([m, m.material])); parts.forEach(([m]) => { m.material = skin(c); }); setTimeout(() => { parts.forEach(([m, old]) => { m.material = old; }); wake(); }, 420); };

  // ---- the scenes: at(f) shows how far you are (0 to 1), good() and bad() react to an answer ----
  const steps = (n, on, off = () => {}) => { let k = 0; return (f) => { const w = Math.round(f * n); while (k < w) on(k, k++); while (k > w) off(--k); }; };
  const SCENES = {
    // Station 1: a phone. Right answers send a word into it (green: it stays on the phone); wrong ones send it out to a cloud.
    phone() { const ph = group(1.9, 0.08, 0); cube(C.deep, 1.7, 3.1, 0.2, 0, 1.6, 0, ph); const screen = cube(glowing(0x120f22), 1.5, 2.8, 0.02, 0, 1.62, 0.11, ph); screen.castShadow = false;
      const bars = Array.from({ length: 6 }, (_, i) => { const b = cube(glowing(i % 2 ? C.violet : C.cyan), 0.2 + (i * 37 % 5) / 10, 0.2, 0.02, (i % 2 ? 0.3 : -0.3) - 0.05, 0.6 + i * 0.36, 0.13, ph); b.castShadow = false; b.visible = false; return b; });
      const cloud = group(4.6, 2.9, -1.2); [[-0.4, 0, 0.42], [0.1, 0.18, 0.55], [0.6, 0, 0.42], [0.1, -0.12, 0.5]].forEach(([x, y, r]) => mesh(make.ball, C.dim, [r, r * 0.8, r * 0.8], x, y, 0, cloud)); every((t) => { cloud.position.y = 2.9 + Math.sin(t * 0.9) * 0.08; });
      const fly = (into) => { const w = cube(glowing(into ? C.green : C.amber), 0.36, 0.2, 0.08, -1.1, 1.6, 0.6); w.castShadow = false; if (into) to(w.position, { x: 1.9, y: 1.6, z: 0.4 }, 0.55, E.io, 0, () => { size(w, 0.001, 0.2); setTimeout(() => scene.remove(w), 260); }); else { to(w.position, { x: 1.9, y: 1.6 }, 0.35, E.out); to(w.position, { x: 4.6, y: 2.9, z: -1 }, 0.6, E.io, 0.35, () => { scene.remove(w); shiver(cloud); }); } };
      return { at: steps(6, (i) => { bars[i].visible = true; pop(bars[i]); }, (i) => { bars[i].visible = false; }), good: () => fly(true), bad: () => fly(false) }; },
    // Station 2: tokens. Right answers stack another glowing tile; the newest one hops.
    tokens() { const T = ['Pri', 'ya', "'s", ' com', 'ing', ' over', ' on', ' Sat'], cols = [C.cyan, C.violet, C.pink, C.green], all = T.map((t, i) => { const g = word(t, 1.15, 0.46, cols[i % 4]); put(g, 0.2 + (i % 4) * 1.24, 0.3 + Math.floor(i / 4) * 0.6, 0); g.visible = false; return g; });
      return { at: steps(8, (i) => { all[i].visible = true; const y = all[i].position.y; if (!calm()) all[i].position.y = 4.5; to(all[i].position, { y }, 0.55, E.bounce); }, (i) => { all[i].visible = false; }), good() { const v = all.filter((g) => g.visible), o = v[v.length - 1]; if (o) { to(o.position, { z: 0.5 }, 0.14, E.out); to(o.position, { z: 0 }, 0.4, E.bounce, 0.16); } }, bad() { all.filter((g) => g.visible).forEach(shiver); } }; },
  };
  const S = SCENES[kind](), p = make.person(host); p.g.position.set(-3.15, 0.55, 0.1); p.g.scale.setScalar(1.18); Object.assign(p.v, { hx: 0.86, hy: 0.36, hz: 0.42, lx: 0.5, turn: 0.12 }); scene.add(p.g);
  const v = p.v, feel = (o, d = 0.3, wait = 0) => to(v, o, d, E.out, wait); let rest = 0;
  every((t) => { p.g.position.y = 0.55 + Math.sin(t * 2) * 0.05; const b = t % 3.4; v.lid = b < 0.13 ? 0.08 : v.shut || 1; p.pose(); if (rest && t > rest) { rest = 0; feel({ smile: 0.7, brow: 0, tilt: 0, nod: 0, turn: 0.12, lx: 0.5, hy: 0.36, hx: 0.86 }, 0.5); } });
  p.pose();

  const me = { canvas, on: false, seen: false, W: 0, H: 0,
    size() { const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (!w || (w === me.w && h === me.h && k === me.k)) return; Object.assign(me, { w, h, k, W: Math.round(w * k), H: Math.round(h * k) }); canvas.width = me.W; canvas.height = me.H; const r = w / h; camera.aspect = r; const d = Math.max(4.9 / Math.tan(12 * Math.PI / 180) / r, 2.35 / Math.tan(12 * Math.PI / 180)); camera.position.set(0.55, 2.55, d); camera.lookAt(0.55, 1.95, 0); camera.updateProjectionMatrix(); },
    step(dt) { time += dt; for (const w of [...tweens]) { if (w.wait > 0) { w.wait -= dt; continue; } if (w.from === null) w.from = w.o[w.k]; w.t = Math.min(w.d, w.t + dt); w.o[w.k] = w.from + (w.v - w.from) * w.ease(w.t / w.d); if (w.t >= w.d) { w.o[w.k] = w.v; const i = tweens.indexOf(w); if (i >= 0) tweens.splice(i, 1); w.done?.(); } } beats.forEach((f) => f(time)); },
    draw() { me.size(); if (!me.W) return; const s = gl.getSize(new THREE.Vector2()); if (s.x !== me.W || s.y !== me.H) { gl.setPixelRatio(1); gl.setSize(me.W, me.H, false); } gl.render(scene, camera); g2.clearRect(0, 0, me.W, me.H); g2.drawImage(gl.domElement, 0, 0); },
    at(f) { S.at(Math.max(0, Math.min(1, f))); wake(); },
    good() { S.good(); feel({ smile: 1.4, brow: 0.08, lx: 0.2, hy: 0.75 }); if (!calm()) { feel({ jump: 0.3 }, 0.18); to(v, { jump: 0 }, 0.35, E.bounce, 0.19); } rest = time + 1.7; wake(); },
    bad() { S.bad(); feel({ smile: -0.5, brow: -0.05, tilt: 0.14, hy: 0.2 }); if (!calm()) [0.35, -0.2, 0.3, 0.12].forEach((x, i) => feel({ turn: x }, 0.15, i * 0.15)); rest = time + 1.9; wake(); },
    win(stars) { S.at(1); S.good(); feel({ smile: 1.4, brow: 0.1, hy: 1.7, hx: 0.95, lx: 0 }); if (!calm()) for (let i = 0; i < stars; i++) { to(v, { jump: 0.45 }, 0.2, E.out, i * 0.5); to(v, { jump: 0 }, 0.28, (t) => t * t, i * 0.5 + 0.21); } rest = time + 1 + stars; wake(); },
    drop() { scene.traverse((o) => { if (o.geometry && !shared.has(o.geometry) && o.geometry !== make.ball && !o.userData.keep) o.geometry.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } }); sun.shadow.map?.dispose(); },
  };
  live.push(me); me.step(0.001);
  new IntersectionObserver((seen) => { me.on = seen.at(-1).isIntersecting; if (me.on) wake(); }, { rootMargin: '60px' }).observe(canvas);
  new ResizeObserver(wake).observe(canvas);
  return me;
}
let last = 0;
function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(now) {
  raf = 0; const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; let any = false;
  live = live.filter((m) => { if (m.seen && !m.canvas.isConnected) { m.drop(); return false; } m.seen ||= m.canvas.isConnected; return true; });
  for (const m of live) if (m.on && m.canvas.offsetParent) { m.step(dt); m.draw(); any = true; }
  if (any && !calm()) raf = requestAnimationFrame(frame);
}
