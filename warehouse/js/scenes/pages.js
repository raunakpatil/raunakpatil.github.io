// Every 8 KB page of fact_orders as a cube: read them all, or walk the index.
import { createStage, THREE, ease } from '../lib/stage.js';
import { h, P, btn, fmt, facts, sql, legend, COLORS as K, HEX } from '../lib/ui.js';

export function pages(container, panel, site, heavy) {
  const thin = container.clientWidth < 600, N = site.table_pages, cols = Math.ceil(Math.sqrt(N)), S = 0.24, half = cols * S / 2, find = (v) => site.perf.find((p) => p.experiment.startsWith('01') && p.variant.startsWith(v)), T = { seq: find('A'), idx: find('B') };
  const stage = createStage(container, { camera: thin ? [0, 16.5, 15] : [0, 13, 14], target: [0, 1.4, 0], fov: 38, night: true, designAspect: thin ? 0.85 : 1.2 });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(S * 0.84, S * 0.6, S * 0.84), new THREE.MeshStandardMaterial({ roughness: 0.6 }), N), m4 = new THREE.Matrix4(); mesh.frustumCulled = false;
  const at = (i) => new THREE.Vector3((i % cols) * S - half, S * 0.3, Math.floor(i / cols) * S - half); for (let i = 0; i < N; i++) mesh.setMatrixAt(i, m4.setPosition(at(i))); stage.scene.add(mesh);
  const cap = stage.label(`the orders table: ${fmt.int(N)} pages`, { className: 'label3d big' }); cap.position.set(0, 0, half + 0.35); stage.scene.add(cap);
  const hits = heavy.pages, idle = new THREE.Color(0x4a3fb8), seen = new THREE.Color(0x8f86ff), found = new THREE.Color(K.tape);
  const pin = stage.label(`customer ${heavy.customer_key} is here`, { className: 'label3d now' }); pin.position.copy(at(hits[0])).setY(0.8); pin.visible = false; stage.scene.add(pin);
  const tree = new THREE.Group(); tree.position.set(0, 3.1, -0.5); stage.scene.add(tree); const node = (x, y) => { const n = new THREE.Mesh(new THREE.BoxGeometry(1, 0.34, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff })); n.position.set(x, y, 0); tree.add(n); return n; };
  const wire = (a, b, c = 0x8f86ff) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: c })); tree.add(l); return l; };
  const root = node(0, 1.1), leaf = [-2.6, -1.3, 0, 1.3, 2.6].map((x) => node(x, 0)); leaf.forEach((l) => wire(root.position, l.position)); const drop = hits.map((p) => wire(leaf[1].position, at(p).sub(tree.position), K.tape)); const tl = stage.label('the index', { className: 'label3d' }); tl.position.set(0, 1.75, 0); tree.add(tl);
  let mode = 'seq', run = null;
  const reset = () => { for (let i = 0; i < N; i++) mesh.setColorAt(i, idle); mesh.instanceColor.needsUpdate = true; [root, ...leaf].forEach((n) => n.material.color.setHex(0xffffff)); drop.forEach((d) => { d.visible = false; }); tree.visible = mode === 'idx'; pin.visible = false; };
  const big = h('div', {}), go = btn('Run the query', () => { reset(); go.disabled = true; run = { t: 0, done: 0 }; }, 'go'), note = h('p', {});
  const say = (n, r) => big.replaceChildren(facts([['pages read', fmt.int(n)], ['thousandths of a second', r ? Number(r.median_ms).toFixed(3) : '…']]));
  const ms = [['Read everything', 'seq'], ['Use the index', 'idx']].map(([t, k]) => btn(t, () => set(k), 'slim'));
  const set = (k) => { mode = k; run = null; go.disabled = false; ms.forEach((b, i) => b.setAttribute('aria-pressed', String((i ? 'idx' : 'seq') === k))); reset(); say(0); note.textContent = k === 'seq' ? 'No signposts. The database starts at page 1 and can’t stop early: the customer might turn up again on the last page.' : 'The index is a small sorted tree. It says which pages to open, so all the others are left alone.'; };
  panel.append(h('div', { class: 'row' }, ms), sql(`SELECT order_id, purchased_at\nFROM fact_orders\nWHERE customer_key = ${heavy.customer_key}`), big, note, h('div', { class: 'row' }, go), legend([['read', '#8f86ff'], ['holds this customer', HEX.tape]]), P('Real measurements from this project’s database. This customer’s 17 orders sit on just two pages, 1,165 and 1,166.', 'small muted'));
  stage.onTick((dt) => {
    if (!run) return; run.t += dt;
    if (mode === 'seq') { const to = Math.min(N, Math.floor(ease.inOutCubic(Math.min(1, run.t / 3.4)) * N)); for (let i = run.done; i < to; i++) mesh.setColorAt(i, hits.includes(i) ? found : seen); run.done = to; mesh.instanceColor.needsUpdate = true; say(to, to >= N ? T.seq : null); if (to > hits[1]) pin.visible = true; if (to >= N) { run = null; go.disabled = false; } }
    else { const st = Math.min(4, Math.floor(run.t / 0.55) + 1); root.material.color.setHex(K.tape); if (st > 1) leaf[1].material.color.setHex(K.tape); if (st > 2) { drop.forEach((d, i) => { d.visible = i < st - 2; }); hits.slice(0, st - 2).forEach((p) => mesh.setColorAt(p, found)); mesh.instanceColor.needsUpdate = true; } say(st, st === 4 ? T.idx : null); if (st === 4) { pin.visible = true; run = null; go.disabled = false; } }
  });
  set('seq');
}
