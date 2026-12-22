// The warehouse floor in 3D: ten little machines along one yellow line, and our parcel riding between them.
import { createStage, THREE } from './stage.js';
import { COLORS as K, showTip, hideTip, calm } from './ui.js';

const SPOTS = { sql: [-8, -3.6], load: [-4, -3.6], check: [0, -3.6], clean: [4, -3.6], model: [8, -3.6], ask: [8, 3.4], speed: [4, 3.4], dbt: [0, 3.4], daily: [-4, 3.4], lock: [-8, 3.4] };

export function floor(container, stations, { go, done = () => false } = {}) {
  // On a phone the floor is turned sideways, so its long side runs up the screen
  const tall = container.clientWidth < container.clientHeight * 1.1;
  const stage = createStage(container, { camera: tall ? [-21, 21, 0] : [0, 13.6, 14.6], target: tall ? [-0.6, 0, 0] : [0, 0, 0.3], fov: 40, shadows: true, night: true, minPolar: 0.3, maxPolar: 1.25, designAspect: tall ? 0.72 : 1.75 });
  const { scene } = stage;
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, ...o });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 14), mat(0x33269f)); slab.position.y = -0.15; slab.receiveShadow = true; scene.add(slab);

  const pts = [[-10.4, -0.4], [-8, -0.9], [-4, -0.9], [0, -0.9], [4, -0.9], [8, -0.9], [9.9, 0], [8, 0.9], [4, 0.9], [0, 0.9], [-4, 0.9], [-8, 0.9], [-10.4, 0.5]].map(([x, z]) => new THREE.Vector3(x, 0.03, z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tape = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.13, 4, false), new THREE.MeshBasicMaterial({ color: K.tape })); tape.scale.y = 0.25; scene.add(tape);

  const spin = [], picks = [];
  const add = (g, geo, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = true; g.add(o); return o; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (r, h, r2 = r) => new THREE.CylinderGeometry(r, r2, h, 28);
  const ink = mat(0x8f84ff), white = mat(0xffffff), card = mat(0xff8358), yellow = mat(K.tape);
  const MAKE = {
    sql(g) { add(g, B(2, 1.3, 0.12), ink, 0, 1.15, 0); [0.9, 1.2, 0.6].forEach((w, i) => add(g, B(w, 0.1, 0.05), i === 0 ? yellow : white, -0.75 + w / 2, 1.5 - i * 0.32, 0.09)); add(g, B(0.1, 0.6, 0.1), ink, -0.7, 0.3, 0); add(g, B(0.1, 0.6, 0.1), ink, 0.7, 0.3, 0); },
    load(g) { add(g, Cy(0.75, 1.5), mat(K.raw), 0.55, 0.75, 0); add(g, B(0.55, 0.45, 0.5), card, -0.8, 0.23, 0.2, 0.3); add(g, B(0.45, 0.4, 0.45), card, -0.75, 0.65, 0.15, -0.2); },
    check(g) { add(g, B(0.22, 1.7, 0.5), ink, -0.85, 0.85, 0); add(g, B(0.22, 1.7, 0.5), ink, 0.85, 0.85, 0); add(g, B(1.92, 0.24, 0.5), ink, 0, 1.75, 0); const beam = add(g, B(1.5, 0.05, 0.4), new THREE.MeshBasicMaterial({ color: K.crit, transparent: true, opacity: 0.75 }), 0, 1, 0); spin.push((t) => { beam.position.y = 0.9 + Math.sin(t * 2) * 0.6; }); add(g, B(0.55, 0.42, 0.45), card, 0, 0.21, 0); },
    clean(g) { const m = mat(K.staging); [-0.6, 0.6].forEach((x) => { const c = add(g, Cy(0.38, 1.7), m, x, 0.95, 0); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(B(0.12, 1.5, 0.12), white); f.position.set(Math.cos(i * 1.047) * 0.4, 0, Math.sin(i * 1.047) * 0.4); c.add(f); } spin.push((t) => { c.rotation.y = t * (x > 0 ? 1.6 : -1.6); }); }); add(g, B(2, 0.14, 0.9), ink, 0, 1.87, 0); },
    model(g) { const m = mat(K.warehouse); [-0.95, 0.95].forEach((x) => add(g, B(0.1, 1.9, 0.6), m, x, 0.95, 0)); [0.12, 0.75, 1.38].forEach((y, r) => { add(g, B(1.9, 0.08, 0.6), m, 0, y, 0); [-0.6, 0, 0.6].forEach((x, i) => (r + i) % 4 !== 3 && add(g, B(0.42, 0.34, 0.4), card, x, y + 0.21, 0)); }); },
    ask(g) { [0.6, 1, 1.4, 0.45].forEach((h, i) => add(g, B(0.36, h, 0.36), i === 3 ? mat(K.crit) : mat(K.analytics), -0.75 + i * 0.5, h / 2, 0)); },
    speed(g) { for (let i = 0; i < 24; i++) add(g, B(0.28, 0.12, 0.28), i === 14 ? yellow : white, -0.85 + (i % 6) * 0.34, 0.07, -0.5 + Math.floor(i / 6) * 0.34); const a = add(g, new THREE.ConeGeometry(0.2, 0.5, 16), ink, -0.17, 0.9, 0.18); a.rotation.x = Math.PI; spin.push((t) => { a.position.y = 0.75 + Math.abs(Math.sin(t * 2.2)) * 0.4; }); },
    dbt(g) { const n = [[-0.8, 0.5], [-0.8, -0.5], [0, 0], [0.8, 0.5], [0.8, -0.5]]; n.forEach(([x, z], i) => add(g, B(0.42, 0.42, 0.42), i === 2 ? yellow : white, x, 0.75, z)); [[0, 2], [1, 2], [2, 3], [2, 4]].forEach(([a, b]) => { const p = new THREE.Vector3(n[a][0], 0.75, n[a][1]), q = new THREE.Vector3(n[b][0], 0.75, n[b][1]); const o = add(g, Cy(0.04, p.distanceTo(q)), ink, (p.x + q.x) / 2, 0.75, (p.z + q.z) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()); }); },
    daily(g) { const f = add(g, Cy(0.95, 0.14), white, 0, 1.15, 0); f.rotation.x = 1.25; const r = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 10, 40), ink); r.rotation.x = Math.PI / 2; f.add(r); const hand = new THREE.Mesh(B(0.08, 0.05, 0.75), ink); hand.geometry.translate(0, 0, -0.33); hand.position.y = 0.1; f.add(hand); spin.push((t) => { hand.rotation.y = -t; }); add(g, B(0.2, 0.7, 0.2), ink, 0, 0.35, -0.3); },
    lock(g) { add(g, B(1.3, 0.95, 0.5), ink, 0, 0.5, 0); const s = add(g, new THREE.TorusGeometry(0.42, 0.1, 12, 30, Math.PI), mat(0xffffff), 0, 0.98, 0); s.castShadow = true; add(g, Cy(0.13, 0.06), yellow, 0, 0.55, 0.27).rotation.x = Math.PI / 2; },
  };
  stations.filter((s) => SPOTS[s.id]).forEach((s) => {
    const [x, z] = SPOTS[s.id], g = new THREE.Group(); g.position.set(x, 0, z + (z < 0 ? 0.2 : -0.1)); MAKE[s.id](g); scene.add(g);
    const pad = new THREE.Mesh(B(3.2, 0.05, 2.9), mat(done(s.id) ? 0xc8fb5b : 0x4a3cc4)); pad.position.set(x, 0.01, z); pad.receiveShadow = true; pad.userData.id = s.id; scene.add(pad);
    const hit = new THREE.Mesh(B(3.2, 2.3, 2.9), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, 1.1, z); hit.userData = s; scene.add(hit); picks.push(hit);
    const l = stage.label(`${stations.indexOf(s) + 1} ${s.name}`, { className: 'label3d big' }); l.position.set(x - (tall ? 1.7 : 0), 0, z + (tall ? 0 : 1.75)); scene.add(l);
  });
  const box = new THREE.Group(); const b = new THREE.Mesh(B(0.75, 0.55, 0.6), card), st = new THREE.Mesh(B(0.17, 0.56, 0.61), yellow); b.castShadow = true; box.add(b, st); scene.add(box);
  let p = 0;
  stage.onTick((dt, t) => { if (!calm()) { p = (p + dt / 34) % 1; spin.forEach((f) => f(t)); } const at = curve.getPointAt(p), to = curve.getPointAt(Math.min(1, p + 0.01)); box.position.set(at.x, 0.36, at.z); box.rotation.y = -Math.atan2(to.z - at.z, to.x - at.x); });
  stage.interact(picks, { onHover: (h, e) => showTip(e.clientX, e.clientY, [h.object.userData.place, h.object.userData.title]), onLeave: hideTip, onClick: (h) => { if (h && go) { hideTip(); go(h.object.userData.id); } } });
  return stage;
}
