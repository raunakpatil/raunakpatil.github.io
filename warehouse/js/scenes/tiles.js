// All 80 checks as tiles: height = rows caught, colour = result. Tap one to read its SQL.
import { createStage, THREE, ease } from '../lib/stage.js';
import { h, fmt, showTip, hideTip, sql, btn, legend, facts, COLORS as K } from '../lib/ui.js';

const COL = { PASS: K.good, WARN: K.warn, INFO: K.info, FAIL: K.crit }, WORD = { PASS: 'Passes', WARN: 'Found something', INFO: 'Good to know', FAIL: 'Fails' };
const LAYERS = [['raw', 'Raw', 8], ['staging', 'Clean', 5], ['warehouse', 'Shelves', 5]];
export function tiles(container, panel, checks) {
  checks = checks.map((c) => ({ ...c, layer: c.table_name.split('.')[0] }));
  const thin = container.clientWidth < 600;
  const stage = createStage(container, thin ? { camera: [0, 17, 15], target: [0, 0, 1.4], fov: 40, night: true, designAspect: 0.86 } : { camera: [0.6, 12.6, 17], target: [0.6, 0, 0.4], fov: 40, night: true, designAspect: 1.5 });
  const S = 0.95, geo = new THREE.BoxGeometry(0.8, 1, 0.8); geo.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55 }), checks.length); mesh.frustumCulled = false; stage.scene.add(mesh);
  const T = []; let cx = -8.4;
  LAYERS.forEach(([key, name, cols], li) => {
    const list = checks.filter((c) => c.layer === key), rows = Math.ceil(list.length / cols), w = cols * S, d = rows * S;
    const ox = thin ? (li === 0 ? -w / 2 : li === 1 ? -w - 0.3 : 0.3) : cx, oz = thin ? (li === 0 ? -5.6 : 2.6) : -d / 2;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.1, d + 0.4), new THREE.MeshStandardMaterial({ color: 0x2c2190 })); slab.position.set(ox + w / 2, -0.05, oz + d / 2); stage.scene.add(slab);
    const bad = list.filter((c) => c.status !== 'PASS').length, l = stage.label(`${name}: ${bad ? `${bad} of ${list.length} found something` : `all ${list.length} pass`}`, { className: 'label3d' }); l.position.set(ox + w / 2, 0, oz + d + 0.75); stage.scene.add(l);
    list.forEach((c, i) => T.push({ c, x: ox + S / 2 + (i % cols) * S, z: oz + S / 2 + Math.floor(i / cols) * S, hgt: c.status === 'PASS' ? 0.16 : 0.35 + Math.log10(Number(c.failed_rows) + 1) * 0.5 }));
    cx += w + 1;
  });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); let sel = -1, t = 0;
  const paint = () => { T.forEach((o, i) => { const k = ease.outCubic(Math.max(0, Math.min(1, (t - i * 0.012) / 0.6))); m4.compose(new THREE.Vector3(o.x, 0, o.z), q, new THREE.Vector3(1, Math.max(0.001, o.hgt * k), 1)); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col.setHex(sel >= 0 && sel !== i ? COL[o.c.status] : COL[o.c.status]).lerp(new THREE.Color(0x2c2190), sel >= 0 && sel !== i ? 0.6 : 0)); }); mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere(); };
  stage.onTick((dt) => { if (t < 2) { t += dt; paint(); } }); paint();
  stage.interact([mesh], { onHover: (hit, e) => { const c = T[hit.instanceId].c; showTip(e.clientX, e.clientY, [c.description, `${WORD[c.status]}: ${fmt.int(c.failed_rows)} rows`]); }, onLeave: hideTip, onClick: (hit) => { hideTip(); if (hit) open(hit.instanceId); } });
  const home = () => { sel = -1; paint(); panel.replaceChildren(h('h3', { text: 'Tap a tile to read the check' }), h('p', { text: 'Taller means more rows caught. The raw files set off 33 of 56. After cleaning, only one still has something to say, and it’s a note, not a fault.' }), legend([['Passes', '#5fdcc0'], ['Found something', '#ff8358'], ['Good to know', '#9a95c4']]), h('div', { class: 'row' }, [['U10', 'The tallest'], ['K09', 'The one that caught our order'], ['U11', 'The customer trap']].map(([id, n]) => btn(n, () => open(T.findIndex((o) => o.c.check_id === id)), 'slim')))); };
  const open = (i) => { sel = i; paint(); const c = T[i].c; panel.replaceChildren(h('p', { class: 'small muted', text: `${c.check_id}, on ${c.table_name}` }), h('h3', { text: c.description }), facts([[WORD[c.status].toLowerCase(), fmt.int(c.failed_rows)], ['rows looked at', fmt.int(c.total_rows)]]), h('p', { class: 'small', text: `What we do: ${c.handling}` }), h('div', { style: 'max-height:260px;overflow:auto' }, sql(c.sql)), btn('Back to all checks', home, 'slim')); };
  home();
}
