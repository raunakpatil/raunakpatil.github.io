// Toss CSV crates onto the database (real physics). A crate let go near the target is nudged in,
// so it works with a thumb as well as a mouse.
import * as CANNON from 'cannon-es';
import { createStage, THREE, ease } from '../lib/stage.js';
import { fmt, COLORS as K } from '../lib/ui.js';
import { studio, chrome } from './coil.js';

function face(name, rows) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#ff8358'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#c8fb5b'; g.fillRect(206, 0, 100, 512);
  g.fillStyle = '#fff'; g.fillRect(36, 130, 440, 262); g.strokeStyle = '#0d0b2e'; g.lineWidth = 9; g.strokeRect(36, 130, 440, 262);
  g.fillStyle = '#0d0b2e'; g.font = '700 64px "Barlow", sans-serif';
  const w = name.split('_'), lines = name.length > 13 ? [w.slice(0, Math.ceil(w.length / 2)).join('_') + '_', w.slice(Math.ceil(w.length / 2)).join('_')] : [name];
  lines.forEach((t, i) => g.fillText(t, 56, (lines.length > 1 ? 200 : 236) + i * 68, 400));
  g.fillStyle = '#5546f5'; g.fillText(`${fmt.int(rows)} rows`, 56, 366, 400);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export async function toss(container, tables, { onLoad, onDone }) {
  await document.fonts.load('700 64px "Barlow"').catch(() => {});
  const thin = container.clientWidth < 600, M = thin ? { x: 0, z: -2.6, r: 1.7, h: 1.9 } : { x: 5, z: 0, r: 1.65, h: 2.2 };
  const W = thin ? 4 : 9.4, Z = thin ? 6 : 4;
  const stage = createStage(container, thin ? { orbit: false, camera: [0, 12, 12.6], target: [0, 0.5, 0.9], shadows: true, night: true, fov: 40, designAspect: 0.72 } : { orbit: false, camera: [0.4, 7.4, 14.6], target: [0.2, 0.9, 0], shadows: true, night: true, fov: 36, designAspect: 1.75 });
  const { scene, camera, renderer } = stage, el = renderer.domElement;
  el.style.touchAction = 'pan-y';

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.allowSleep = true; world.defaultContactMaterial.friction = 0.35; world.defaultContactMaterial.restitution = 0.2;
  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() }); ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(ground);
  [[-W, 0, 0.3, Z + 1], [W, 0, 0.3, Z + 1], [0, -Z, W + 1, 0.3], [0, Z, W + 1, 0.3]].forEach(([x, z, sx, sz]) => { const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(sx, 8, sz)) }); b.position.set(x, 8, z); world.addBody(b); });
  const drum = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Cylinder(M.r, M.r, M.h, 24) }); drum.position.set(M.x, M.h / 2, M.z); world.addBody(drum);

  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W * 2, 0.2, Z * 2), mat(0x5546f5)); floor.position.y = -0.1; floor.receiveShadow = true; scene.add(floor);
  const tape = new THREE.MeshBasicMaterial({ color: K.tape });
  const ringF = new THREE.Mesh(new THREE.RingGeometry(M.r + 0.35, M.r + 0.6, 48), tape); ringF.rotation.x = -Math.PI / 2; ringF.position.set(M.x, 0.02, M.z); scene.add(ringF);
  const g = new THREE.Group(); g.position.set(M.x, 0, M.z); scene.add(g);
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(M.r, M.r, M.h, 48), chrome(studio(renderer), { roughness: 0.2 })); cyl.position.y = M.h / 2; cyl.castShadow = true; g.add(cyl);
  [0.33, 0.66].forEach((f) => { const b = new THREE.Mesh(new THREE.TorusGeometry(M.r + 0.01, 0.05, 8, 64), tape); b.rotation.x = Math.PI / 2; b.position.y = M.h * f; g.add(b); });
  const lid = new THREE.Mesh(new THREE.CircleGeometry(M.r - 0.16, 48), new THREE.MeshBasicMaterial({ color: 0x1a1160 })); lid.rotation.x = -Math.PI / 2; lid.position.y = M.h + 0.012; g.add(lid);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(M.r - 0.08, 0.08, 10, 64), tape); rim.rotation.x = Math.PI / 2; rim.position.y = M.h + 0.02; g.add(rim);
  const lbl = stage.label('Postgres: drop crates in here', { className: 'label3d big now' }); lbl.position.set(0, M.h + (thin ? 0.9 : 1.2), 0); g.add(lbl);

  const N = 400, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.07, 0.13), new THREE.MeshBasicMaterial({ color: K.tape }), N), parts = Array.from({ length: N }, () => ({ on: false })), m4 = new THREE.Matrix4(), nil = new THREE.Matrix4().makeScale(0, 0, 0), v = new THREE.Vector3();
  bits.frustumCulled = false; for (let i = 0; i < N; i++) bits.setMatrixAt(i, nil); scene.add(bits); let np = 0;
  const burst = (n) => { for (let k = 0; k < n; k++) { const p = parts[np = (np + 1) % N], a = Math.random() * 6.28; Object.assign(p, { on: true, t: -k * 0.006, a, r: Math.random() * M.r * 1.5, h: 1 + Math.random() * 2.2 }); } };

  const crates = tables.map((t, i) => {
    const s = (thin ? 0.5 : 0.62) + (thin ? 0.17 : 0.2) * Math.log10(t.rows), d = [s, s * 0.82, s * 0.92];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...d), new THREE.MeshStandardMaterial({ map: face(t.name, t.rows), roughness: 0.8 })); mesh.castShadow = true; scene.add(mesh);
    const body = new CANNON.Body({ mass: 1 + s, shape: new CANNON.Box(new CANNON.Vec3(d[0] / 2, d[1] / 2, d[2] / 2)), linearDamping: 0.05 });
    if (thin) body.position.set(-2.4 + (i % 3) * 2.4, 1 + Math.floor(i / 3) * 0.3, 1.2 + Math.floor(i / 3) * 1.75); else body.position.set(-7.4 + (i % 4) * 2.5, 1 + Math.floor(i / 4) * 0.3, -2.3 + Math.floor(i / 4) * 2.3);
    body.quaternion.setFromEuler(0, (Math.random() - 0.5) * 0.7, 0); world.addBody(body);
    return { ...t, mesh, body, state: 'free' };
  });
  let drag = null, left = crates.length, byHand = 0;
  const load = (c, hand) => { c.state = 'in'; c.k = 0; c.from = c.mesh.position.clone(); if (c.body.world) world.removeBody(c.body); if (drag?.c === c) drop(); burst(60); left--; if (hand) byHand++; onLoad?.(c, tables.length - left); if (!left) setTimeout(() => onDone?.(byHand), 900); };

  const joint = new CANNON.Body({ mass: 0 }); joint.addShape(new CANNON.Sphere(0.05)); joint.collisionFilterGroup = joint.collisionFilterMask = 0; world.addBody(joint);
  const plane = new THREE.Plane(), hitAt = (e) => stage.pick(e, crates.filter((c) => c.state === 'free').map((c) => c.mesh));
  // On touch: grabbing a crate must not scroll the page, but swiping the empty floor should
  el.addEventListener('touchstart', (e) => { if (hitAt(e.touches[0])) e.preventDefault(); }, { passive: false });
  el.addEventListener('pointerdown', (e) => {
    const hit = hitAt(e); if (!hit) return;
    const c = crates.find((x) => x.mesh === hit.object);
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), hit.point);
    joint.position.copy(hit.point);
    const con = new CANNON.PointToPointConstraint(c.body, c.body.quaternion.inverse().vmult(new CANNON.Vec3().copy(hit.point).vsub(c.body.position)), joint, new CANNON.Vec3(), 70);
    world.addConstraint(con); c.body.wakeUp(); c.body.angularDamping = 0.7; drag = { c, con };
    try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    el.style.cursor = 'grabbing';
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) { if (e.pointerType === 'mouse') el.style.cursor = hitAt(e) ? 'grab' : ''; return; }
    stage.raycaster.setFromCamera(stage.ndc(e), camera);
    if (stage.raycaster.ray.intersectPlane(plane, v)) joint.position.set(Math.max(-W + 0.8, Math.min(W - 0.8, v.x)), Math.max(0.35, Math.min(8, v.y)), Math.max(-Z + 0.7, Math.min(Z - 0.7, v.z)));
  });
  function drop() { if (!drag) return; world.removeConstraint(drag.con); drag.c.body.angularDamping = 0.05; drag.c.help = 1.4; drag = null; el.style.cursor = ''; }
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);

  stage.onTick((dt) => {
    world.step(1 / 60, dt, 3);
    for (const c of crates) {
      if (c.state === 'free') {
        const p = c.body.position, dx = M.x - p.x, dz = M.z - p.z, far = Math.hypot(dx, dz);
        // aim help: only after a throw, only near the drum
        if (c.help > 0) { c.help -= dt; if (far < M.r * 2.3 && p.y > 0.9) { c.body.velocity.x += dx * dt * 9; c.body.velocity.z += dz * dt * 9; if (p.y < M.h + 0.5) c.body.velocity.y += dt * 24; } }
        c.mesh.position.copy(p); c.mesh.quaternion.copy(c.body.quaternion);
        if (far < M.r + 0.2 && p.y > M.h - 0.1) load(c, true);
      } else if (c.state === 'fly') {
        c.k = Math.min(1, c.k + dt / 0.7); c.mesh.position.lerpVectors(c.from, v.set(M.x, M.h + 0.5, M.z), c.k); c.mesh.position.y += Math.sin(c.k * Math.PI) * 3; c.mesh.rotation.x += dt * 5; if (c.k >= 1) load(c, false);
      } else if (c.state === 'in') { c.k += dt / 0.45; const k = ease.inOutCubic(Math.min(1, c.k)); c.mesh.position.lerpVectors(c.from, v.set(M.x, M.h - 0.5, M.z), k); c.mesh.scale.setScalar(Math.max(0.001, 1 - k)); if (c.k >= 1) { c.state = 'gone'; c.mesh.visible = false; } }
    }
    parts.forEach((p, i) => { if (!p.on) return; p.t += dt * 1.5; if (p.t < 0) return; if (p.t >= 1) { p.on = false; bits.setMatrixAt(i, nil); return; } const r = p.r * (1 - p.t); bits.setMatrixAt(i, m4.makeTranslation(M.x + Math.cos(p.a) * r, M.h + Math.sin(p.t * Math.PI) * p.h, M.z + Math.sin(p.a) * r)); });
    bits.instanceMatrix.needsUpdate = true;
  });
  return { auto() { crates.filter((c) => c.state === 'free').forEach((c, i) => setTimeout(() => { if (c.state !== 'free') return; if (drag?.c === c) drop(); world.removeBody(c.body); c.state = 'fly'; c.k = 0; c.from = c.mesh.position.clone(); }, i * 200)); },
    // where a crate and the drum are on screen (used by the playtests)
    spots() { const s = (p) => { const q = p.clone().project(camera), r = el.getBoundingClientRect(); return [r.left + (q.x + 1) / 2 * r.width, r.top + (1 - q.y) / 2 * r.height]; }; return { crates: crates.filter((c) => c.state === 'free').map((c) => s(c.mesh.position)), drum: s(new THREE.Vector3(M.x, M.h + 1.4, M.z)) }; } };
}
