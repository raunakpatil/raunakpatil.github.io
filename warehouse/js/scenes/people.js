// Two 3D answers: who the customers are (recency, spend, orders) and whether they come back.
import { createStage, THREE } from '../lib/stage.js';
import { h, btn, fmt, facts, legend, showTip, hideTip, COLORS as K, HEX } from '../lib/ui.js';

const SEG = { 1: ['Loyal', 'Bought more than once, and recently. The rare regulars.'], 2: ['Slipping away', 'Used to come back. Not lately.'], 3: ['New, big spender', 'First order not long ago, and a large one. Worth a thank-you and a reason to return.'], 4: ['New', 'First order not long ago, a small one.'], 5: ['Big spender, gone quiet', 'One large order, about nine months ago. If the shop writes to anyone, it should be these people.'], 6: ['Asleep', 'One small order, a while ago.'], 7: ['Gone', 'One order, more than a year ago.'] };
export function customers(container, panel, site) {
  const thin = container.clientWidth < 600, stage = createStage(container, { camera: thin ? [12, 10, 19] : [13, 7.5, 14], target: thin ? [2.6, 2, 3] : [1.6, 2.4, 3], fov: 40, maxPolar: 1.5, night: true, designAspect: thin ? 1 : 1.4 });
  const pts = site.rfm_sample, N = pts.length, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  pts.forEach(([r, f, m], i) => pos.set([6 - r / 60, Math.max(0, (Math.log10(Math.max(m, 10)) - 1) * 2.4), (Math.min(f, 5) - 1) * 2.1 + (Math.random() - 0.5) * 0.9], i * 3));
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fillStyle = '#fff'; x.fill();
  stage.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.24, vertexColors: true, map: new THREE.CanvasTexture(c), alphaTest: 0.5 })));
  const grid = new THREE.GridHelper(16, 16, 0x5a4fd6, 0x33289a); grid.position.set(-0.5, -0.02, 4.4); stage.scene.add(grid);
  const lab = (t, p, cls = '') => { const l = stage.label(t, { className: `label3d ${cls}` }); l.position.set(...p); stage.scene.add(l); };
  lab('bought recently', [5.2, -0.3, -1.2]); lab('long ago', [-5.6, -0.3, -1.2]); lab('spent more', [-1, 7.4, -0.6]); lab('1 order', [7.8, 0, 0]); lab('2 orders', [7.8, 0, 2.1]); lab('5 or more', [7.8, 0, 8.4]);
  const on = new THREE.Color(K.tape), off = new THREE.Color(0x5b50b8);
  const pick = (n) => { pts.forEach((p, i) => (p[3] === n ? on : off).toArray(col, i * 3)); g.attributes.color.needsUpdate = true; const s = site.rfm_segments.find((q) => Number(q.segment[0]) === n);
    panel.replaceChildren(h('h3', { text: 'Who are the customers?' }), h('p', { text: 'Each dot is a person. Almost everyone stands in the first row: 97 of 100 bought exactly once.' }), h('div', { class: 'row' }, Object.entries(SEG).map(([k, [t]]) => { const b = btn(t, () => pick(Number(k)), 'slim'); b.setAttribute('aria-pressed', String(Number(k) === n)); return b; })), facts([['of customers', fmt.pct(s.pct_customers)], ['of all spending', fmt.pct(s.pct_revenue)], ['spent on average', fmt.brl(s.avg_spent)]]), h('p', { text: SEG[n][1] }), legend([[SEG[n][0], HEX.tape], ['Everyone else', '#5b50b8']])); };
  pick(5);
}
export function returns(container, panel, site) {
  const thin = container.clientWidth < 600, rows = site.cohorts, stage = createStage(container, { camera: thin ? [4.6, 13, 16] : [8, 8, 13], target: thin ? [1.4, 0.4, 0] : [2.2, 0.6, 0], fov: 38, night: true, designAspect: thin ? 0.95 : 1.4 });
  const ramp = ['#463bb4', '#5a4fd6', '#7d74ff', '#5fc3e8', '#6fe3cb', '#a9f08e', '#e2ff9a'].map((c) => new THREE.Color(c)), geo = new THREE.BoxGeometry(0.72, 1, 0.42); geo.translate(0, 0.5, 0);
  const cells = []; rows.forEach((r, ci) => r.months.forEach((v, mi) => v != null && cells.push({ r, ci, mi, v })));
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55 }), cells.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  cells.forEach((c, i) => { m4.compose(new THREE.Vector3(c.mi, 0, (c.ci - rows.length / 2) * 0.5), q, new THREE.Vector3(1, Math.max(0.02, c.v * 4), 1)); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, ramp[Math.min(6, Math.floor(c.v / 0.1))]); }); stage.scene.add(mesh);
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.05, rows.length * 0.5 + 0.6), new THREE.MeshStandardMaterial({ color: 0x2c2190 })); base.position.set(2.5, -0.03, -0.25); stage.scene.add(base);
  const lab = (t, p) => { const l = stage.label(t); l.position.set(...p); stage.scene.add(l); };
  ['1 month later', '6 months later'].forEach((t, i) => lab(t, [i * 5, 0, rows.length * 0.25 + 0.9])); rows.forEach((r, i) => i % 6 === 0 && lab(`joined ${r.cohort}`, [-2, 0, (i - rows.length / 2) * 0.5]));
  stage.interact([mesh], { onHover: (hit, e) => { const c = cells[hit.instanceId]; showTip(e.clientX, e.clientY, [`${c.v.toFixed(2)}% came back`, `joined ${c.r.cohort}, ${c.mi + 1} month${c.mi ? 's' : ''} later`, `${fmt.int(c.r.size)} people in the group`]); }, onLeave: hideTip, onClick: (hit, e) => { if (hit) { const c = cells[hit.instanceId]; showTip(e.clientX, e.clientY, [`${c.v.toFixed(2)}% came back`, `joined ${c.r.cohort}, ${c.mi + 1} month${c.mi ? 's' : ''} later`]); setTimeout(hideTip, 2500); } } });
  const top = cells.reduce((a, b) => (b.v > a.v ? b : a));
  panel.replaceChildren(h('h3', { text: 'Do they come back?' }), h('p', { text: 'Each row is a group of people who first bought in the same month. A bar is the share who bought again so many months later.' }), facts([['the best month of all', `${top.v.toFixed(2)}%`], ['groups', rows.length]]), h('p', { text: 'Even the tallest bar is below 1 in 100. And the groups all look alike, so it isn’t one bad season. This shop lives on first-time buyers, which makes a bad first delivery extra expensive.' }), legend([['fewer', '#463bb4'], ['more', '#e2ff9a']]));
}
