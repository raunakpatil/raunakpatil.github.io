// The coil: every ring is one week of real orders. Wider means busier; warm orange means many came late.
import { createStage, THREE } from '../lib/stage.js';
import { showTip, hideTip, fmt, calm } from '../lib/ui.js';

// A tiny photo studio around the chrome: strips of white, aqua, pink and violet light on black.
export function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0830);
  const lamp = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(0xffffff, 4, 4, 0.9, 0, 6, 1.5); lamp(0xffffff, 2.4, 0.6, 7, -5, 1, 4); lamp(0x3fd8ff, 2, 3, 5, 6, 1, 1); lamp(0xff4fc8, 2, 5, 2.4, 1, -5, 3); lamp(0x5b45ff, 2.6, 6, 6, -4, -2, -5); lamp(0x6fffc4, 1.5, 2, 5, 4, 3, -5); lamp(0xffc27a, 1.6, 2.6, 0.7, 3, 3, 6);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
}
export const chrome = (env, o = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.11, envMap: env, envMapIntensity: 1.15, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [160, 480], ...o });

export function coil(container, weeks) {
  const stage = createStage(container, { camera: [0, 0, 9.5], target: [0, 0, 0], fov: 34, minPolar: 0.5, maxPolar: 2.6, designAspect: 1 });
  const { scene, controls } = stage, top = Math.max(...weeks.map((w) => w[1])), N = weeks.length;
  const knot = new THREE.CatmullRomCurve3(Array.from({ length: 120 }, (_, i) => { const a = i / 120 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * (1.62 + 0.24 * Math.cos(3 * a + 0.6)), Math.sin(a) * (1.72 + 0.26 * Math.cos(3 * a + 0.6)), 0.62 * Math.sin(2 * a + 0.4)); }), true);
  const at = (i) => (i + 0.5) / N, spin = new THREE.Group(); scene.add(spin);
  const mesh = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.062, 10, 60), chrome(studio(stage.renderer)), N); mesh.frustumCulled = false; spin.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), sc = new THREE.Vector3(), white = new THREE.Color(0xffffff), hot = new THREE.Color(0xff5a2a), c = new THREE.Color();
  const size = weeks.map((w) => 0.2 + 0.56 * Math.sqrt(w[1] / top)); let on = -1;
  const place = (t) => { for (let i = 0; i < N; i++) { const breathe = 1 + 0.045 * Math.sin(t * 1.7 - i * 0.3), r = size[i] * breathe * (i === on ? 1.22 : 1); q.setFromUnitVectors(Z, knot.getTangentAt(at(i))); mesh.setMatrixAt(i, m.compose(knot.getPointAt(at(i)), q, sc.set(r, r, 0.62))); } mesh.instanceMatrix.needsUpdate = true; };
  weeks.forEach((w, i) => mesh.setColorAt(i, c.copy(white).lerp(hot, Math.min(0.92, Math.max(0, w[2] / w[1] - 0.07) * 6)))); place(0); mesh.computeBoundingSphere(); mesh.boundingSphere.radius *= 1.3;
  let held = false; controls.addEventListener('start', () => { held = true; }); controls.addEventListener('end', () => { held = false; });
  stage.onTick((dt, t) => { if (calm()) return; place(t); if (!held && on < 0) { spin.rotation.y = Math.sin(t * 0.42) * 0.75; spin.rotation.z += dt * 0.11; } });
  const say = (hit, e) => { on = hit.instanceId; const w = weeks[on]; showTip(e.clientX, e.clientY, [`Week of ${fmt.date(w[0])}`, `${fmt.int(w[1])} orders`, `${Math.round(w[2] / w[1] * 100)} in 100 came late`]); };
  const off = () => { on = -1; hideTip(); };
  stage.interact([mesh], { onHover: say, onLeave: off, onClick: (hit, e) => { if (!hit) return off(); say(hit, e); if (e.pointerType !== 'mouse') setTimeout(off, 2600); } });
  return stage;
}
