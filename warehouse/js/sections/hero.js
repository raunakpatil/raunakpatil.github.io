// Chapter 1 · Ingestion: toss CSV crates onto the database (real physics via cannon-es).
import * as CANNON from 'cannon-es';
import { createStage, THREE, ease } from '../lib/stage.js';
import { $, h, fmt, COLORS } from '../lib/ui.js';

const MACHINE = { x: 5.4, z: 0, r: 1.55, h: 2.3 };
const GRAVITY = 9.82;

function crateTexture(name, rows) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#257de0'; g.fillRect(0, 0, 512, 70);
  g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 502);
  // faint "rows" lines
  g.strokeStyle = 'rgba(37,125,224,.12)'; g.lineWidth = 3;
  for (let y = 300; y < 500; y += 24) { g.beginPath(); g.moveTo(40, y); g.lineTo(472, y); g.stroke(); }
  g.fillStyle = '#fff'; g.font = '600 38px system-ui, sans-serif'; g.fillText('.csv', 30, 50);
  g.fillStyle = '#191919'; g.font = '600 44px system-ui, sans-serif';
  const words = name.split('_'); let line = '', y = 140;
  for (const w of words) {
    const test = line ? `${line}_${w}` : w;
    if (g.measureText(test).width > 440 && line) { g.fillText(line, 34, y); y += 52; line = w; } else line = test;
  }
  g.fillText(line, 34, y);
  g.fillStyle = '#5f5f5f'; g.font = '500 40px system-ui, sans-serif';
  g.fillText(`${fmt.int(rows)} rows`, 34, y + 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function init(section, data) {
  const stage = createStage($('#hero-stage'), { orbit: false, camera: [0.6, 6.8, 15.5], target: [0.8, 1.2, 0], shadows: true, fov: 36 });
  const { scene, camera, renderer } = stage;

  // ---- physics world ----
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -GRAVITY, 0) });
  world.allowSleep = true;
  world.defaultContactMaterial.friction = 0.35;
  world.defaultContactMaterial.restitution = 0.25;

  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);
  // invisible walls keep crates on the table
  [[-10.5, 0, 0, 0.3, 6, 7], [10.5, 0, 0, 0.3, 6, 7], [0, 0, -4.8, 12, 6, 0.3], [0, 0, 5.2, 12, 6, 0.3]].forEach(([x, y, z, sx, sy, sz]) => {
    const wall = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(sx, sy, sz)) });
    wall.position.set(x, sy, z);
    world.addBody(wall);
  });
  const machineBody = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Cylinder(MACHINE.r, MACHINE.r, MACHINE.h, 24) });
  machineBody.position.set(MACHINE.x, MACHINE.h / 2, MACHINE.z);
  world.addBody(machineBody);

  // ---- visuals: floor + database ----
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.09 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(22, 22, 0xd8d4c8, 0xe6e2d8);
  grid.position.y = 0.002;
  grid.material.transparent = true; grid.material.opacity = 0.6;
  scene.add(grid);

  const machine = new THREE.Group();
  machine.position.set(MACHINE.x, 0, MACHINE.z);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2a2a31, roughness: 0.45, metalness: 0.2 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x3a3a44, roughness: 0.4 });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(MACHINE.r, MACHINE.r, MACHINE.h, 48), bodyMat);
  cyl.position.y = MACHINE.h / 2; cyl.castShadow = true; machine.add(cyl);
  [0.75, 1.5].forEach((y) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(MACHINE.r + 0.01, 0.035, 8, 64), bandMat);
    band.rotation.x = Math.PI / 2; band.position.y = y; machine.add(band);
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: COLORS.raw, transparent: true, opacity: 0.85 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(MACHINE.r - 0.12, 0.06, 12, 64), glowMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = MACHINE.h + 0.02; machine.add(ring);
  const top = new THREE.Mesh(new THREE.CircleGeometry(MACHINE.r - 0.2, 48), new THREE.MeshBasicMaterial({ color: 0x1b3d66 }));
  top.rotation.x = -Math.PI / 2; top.position.y = MACHINE.h + 0.01; machine.add(top);
  scene.add(machine);
  const dbLabel = stage.label('<b>Postgres</b> · raw schema<br><span class="n">drop a crate on top</span>', { className: 'label3d big', html: true });
  dbLabel.position.set(0, MACHINE.h + 1.1, 0);
  machine.add(dbLabel);

  // ---- particles (rows flowing into the database) ----
  const PCOUNT = 600;
  const pMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.05, 0.08), new THREE.MeshBasicMaterial({ color: COLORS.raw }), PCOUNT);
  pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(pMesh);
  const particles = Array.from({ length: PCOUNT }, () => ({ life: 0 }));
  let pNext = 0;
  const m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < PCOUNT; i++) pMesh.setMatrixAt(i, zero);
  function emit(from, n) {
    for (let k = 0; k < n; k++) {
      const p = particles[pNext]; pNext = (pNext + 1) % PCOUNT;
      p.life = 1; p.t = -k * 0.012;
      p.a = new THREE.Vector3(from.x + (Math.random() - .5), from.y + Math.random() * 0.6, from.z + (Math.random() - .5));
      p.b = new THREE.Vector3(MACHINE.x + (Math.random() - .5) * 0.6, MACHINE.h - 0.2, MACHINE.z + (Math.random() - .5) * 0.6);
      p.arc = 1 + Math.random() * 1.5;
    }
  }

  // ---- crates ----
  const tables = data.raw.map((t) => ({ name: t.name, rows: t.rows }));
  const list = $('#hero-list');
  let crates = [], loadedRows = 0, shownRows = 0;

  function buildList() {
    list.replaceChildren(...tables.map((t) => h('div', { id: `ld-${t.name}` }, h('b', { text: t.name }), h('span', { text: fmt.compact(t.rows) }))));
  }

  function spawn() {
    crates.forEach((c) => { scene.remove(c.mesh); if (c.body.world) world.removeBody(c.body); });
    crates = tables.map((t, i) => {
      const s = 0.55 + 0.22 * Math.log10(t.rows);
      const dims = [s, s * 0.82, s * 0.9];
      const mat = new THREE.MeshStandardMaterial({ map: crateTexture(t.name, t.rows), roughness: 0.8 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dims), mat);
      mesh.castShadow = true;
      const body = new CANNON.Body({ mass: 1 + s, shape: new CANNON.Box(new CANNON.Vec3(dims[0] / 2, dims[1] / 2, dims[2] / 2)) });
      const col = i % 3, row = Math.floor(i / 3);
      body.position.set(-8 + col * 2.6 + Math.random() * 0.4, 2.5 + row * 1.6, -2.4 + row * 2.2);
      body.quaternion.setFromEuler(Math.random() * 0.6, Math.random() * Math.PI, Math.random() * 0.6);
      body.sleepSpeedLimit = 0.2;
      world.addBody(body);
      scene.add(mesh);
      return { ...t, mesh, body, loaded: false, anim: null };
    });
    loadedRows = 0;
    buildList();
    dbLabel.element.innerHTML = '<b>Postgres</b> · raw schema<br><span class="n">drop a crate on top</span>';
  }

  function loadFlown(c) { load(c, true); }
  function load(c, alreadyRemoved = false) {
    c.loaded = true;
    if (!alreadyRemoved && c.body.world) world.removeBody(c.body);
    if (drag && drag.crate === c) endDrag();
    c.anim = { t: 0, from: c.mesh.position.clone(), scale: 1 };
    emit(c.mesh.position, Math.min(160, 30 + Math.round(Math.log10(c.rows) * 22)));
    loadedRows += c.rows;
    document.getElementById(`ld-${c.name}`)?.classList.add('done');
    if (crates.every((x) => x.loaded)) {
      dbLabel.element.innerHTML = `<b>${fmt.int(loadedRows)} rows</b><br><span class="n">all 9 tables loaded ✓</span>`;
    }
  }

  // ---- drag & throw ----
  let drag = null;
  const jointBody = new CANNON.Body({ mass: 0 });
  jointBody.addShape(new CANNON.Sphere(0.05));
  jointBody.collisionFilterGroup = 0; jointBody.collisionFilterMask = 0;
  world.addBody(jointBody);
  const dragPlane = new THREE.Plane();
  const tmp = new THREE.Vector3();
  const el = renderer.domElement;

  el.addEventListener('pointerdown', (e) => {
    const hit = stage.pick(e, crates.filter((c) => !c.loaded).map((c) => c.mesh));
    if (!hit) return;
    const crate = crates.find((c) => c.mesh === hit.object);
    const normal = camera.getWorldDirection(tmp).clone().negate();
    dragPlane.setFromNormalAndCoplanarPoint(normal, hit.point);
    jointBody.position.set(hit.point.x, hit.point.y, hit.point.z);
    const local = crate.body.quaternion.inverse().vmult(new CANNON.Vec3().copy(hit.point).vsub(crate.body.position));
    const constraint = new CANNON.PointToPointConstraint(crate.body, local, jointBody, new CANNON.Vec3(0, 0, 0), 60);
    world.addConstraint(constraint);
    crate.body.wakeUp();
    crate.body.angularDamping = 0.6;
    drag = { crate, constraint };
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic or already-released pointer */ }
    el.style.cursor = 'grabbing';
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag) {
      const hit = stage.pick(e, crates.filter((c) => !c.loaded).map((c) => c.mesh));
      el.style.cursor = hit ? 'grab' : '';
      return;
    }
    stage.raycaster.setFromCamera(stage.ndc(e), camera);
    if (stage.raycaster.ray.intersectPlane(dragPlane, tmp)) {
      jointBody.position.set(tmp.x, Math.max(0.3, tmp.y), Math.max(-4.2, Math.min(4.6, tmp.z)));
    }
  });
  function endDrag() {
    if (!drag) return;
    world.removeConstraint(drag.constraint);
    drag.crate.body.angularDamping = 0.01;
    drag = null;
    el.style.cursor = '';
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  // ---- buttons ----
  $('#hero-reset').addEventListener('click', () => { clearTimeout(autoTimer); endDrag(); spawn(); });
  // "Load them all": fly each crate along a scripted arc onto the database
  // (hand-tossing uses full physics; this just guarantees a clean demo).
  let autoTimer = 0;
  $('#hero-auto').addEventListener('click', () => {
    clearTimeout(autoTimer);
    const queue = crates.filter((c) => !c.loaded && !c.flight);
    const next = () => {
      const c = queue.shift();
      if (!c) return;
      if (drag && drag.crate === c) endDrag();
      world.removeBody(c.body);
      c.flight = { t: 0, from: c.mesh.position.clone(), q: c.mesh.quaternion.clone() };
      autoTimer = setTimeout(next, 320);
    };
    next();
  });

  // ---- loop ----
  stage.onTick((dt) => {
    world.step(1 / 60, dt, 3);
    for (const c of crates) {
      if (c.flight) {
        c.flight.t = Math.min(1, c.flight.t + dt / 0.85);
        const k = c.flight.t;
        c.mesh.position.lerpVectors(c.flight.from, new THREE.Vector3(MACHINE.x, MACHINE.h + 0.5, MACHINE.z), k);
        c.mesh.position.y += Math.sin(k * Math.PI) * 3.2;
        c.mesh.rotation.x += dt * 5; c.mesh.rotation.z += dt * 3;
        if (k >= 1) { c.flight = null; c.loaded = false; loadFlown(c); }
        continue;
      }
      if (!c.loaded) {
        c.mesh.position.copy(c.body.position);
        c.mesh.quaternion.copy(c.body.quaternion);
        const dx = c.body.position.x - MACHINE.x, dz = c.body.position.z - MACHINE.z;
        if (Math.hypot(dx, dz) < MACHINE.r + 0.15 && c.body.position.y > MACHINE.h - 0.1 && c.body.position.y < MACHINE.h + 1.6) load(c);
      } else if (c.anim) {
        c.anim.t = Math.min(1, c.anim.t + dt / 0.7);
        const k = ease.inOutCubic(c.anim.t);
        c.mesh.position.lerpVectors(c.anim.from, new THREE.Vector3(MACHINE.x, MACHINE.h - 0.4, MACHINE.z), k);
        c.mesh.scale.setScalar(Math.max(0.001, 1 - k));
        c.mesh.rotation.y += dt * 6;
        if (c.anim.t >= 1) { c.mesh.visible = false; c.anim = null; }
      }
    }
    // particles: arc from the crate into the database
    for (let i = 0; i < PCOUNT; i++) {
      const p = particles[i];
      if (p.life <= 0) continue;
      p.t += dt * 1.3;
      if (p.t < 0) continue;
      if (p.t >= 1) { p.life = 0; pMesh.setMatrixAt(i, zero); continue; }
      tmp.lerpVectors(p.a, p.b, p.t);
      tmp.y += Math.sin(p.t * Math.PI) * p.arc;
      m4.makeTranslation(tmp.x, tmp.y, tmp.z);
      pMesh.setMatrixAt(i, m4);
    }
    pMesh.instanceMatrix.needsUpdate = true;
    // counter eases toward the loaded total; the ring pulses while loading
    if (shownRows !== loadedRows) {
      shownRows += (loadedRows - shownRows) * Math.min(1, dt * 4);
      if (Math.abs(loadedRows - shownRows) < 1) shownRows = loadedRows;
      $('#hero-count').textContent = fmt.int(shownRows);
      glowMat.opacity = 0.6 + Math.random() * 0.4;
    } else glowMat.opacity = 0.85;
  });

  spawn();
}
