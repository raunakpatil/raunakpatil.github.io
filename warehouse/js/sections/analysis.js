// Chapter 6 · Analysis: delivery slider, RFM 3D scatter, cohort retention 3D bars, ML card.
import { createStage, THREE } from '../lib/stage.js';
import { $, h, fmt, svg, svgText, showTip, hideTip, COLORS } from '../lib/ui.js';

export function init(section, data) {
  delivery(data);
  rfm(data);
  cohorts(data);
  mlCard(data);
}

// ---------------------------------------------------------------- delivery
function starSVG(fill) {
  const s = svg('svg', { viewBox: '0 0 24 24' });
  const id = `c${Math.random().toString(36).slice(2)}`;
  const defs = svg('defs', {}, s);
  const cp = svg('clipPath', { id }, defs);
  svg('rect', { x: 0, y: 0, width: 24 * fill, height: 24 }, cp);
  const d = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
  svg('path', { d, fill: '#e9e5dc' }, s);
  svg('path', { d, fill: '#f2a600', 'clip-path': `url(#${id})` }, s);
  return s;
}
function delivery(data) {
  const rows = data.delivery_by_day, slider = $('#dl-slider');
  const byDay = Object.fromEntries(rows.map((r) => [r.days, r]));
  const W = 560, H = 210, m = { l: 30, r: 8, t: 12, b: 34 };
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Average review score by days early or late' });
  const x = (d) => m.l + ((d + 30) / 60) * (W - m.l - m.r), y = (v) => m.t + (1 - v / 5) * (H - m.t - m.b);
  [0, 1, 2, 3, 4, 5].forEach((v) => {
    svg('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v ? '#e7e7e7' : '#c2c2c2' }, root);
    svgText(root, m.l - 6, y(v) + 4, `${v}★`, { 'text-anchor': 'end' });
  });
  const bw = (W - m.l - m.r) / 61 - 1.5;
  const bars = rows.map((r) => svg('rect', { x: x(r.days) - bw / 2, y: y(r.avg_score), width: bw, height: y(0) - y(r.avg_score), rx: 1.5,
    fill: r.days > 0 ? '#ec4647' : '#257de0', opacity: 0.35 }, root));
  svg('line', { x1: x(0), x2: x(0), y1: m.t, y2: y(0), stroke: '#666', 'stroke-dasharray': '6 4', 'stroke-width': 1.5 }, root);
  svgText(root, x(0) + 5, m.t + 10, 'promised date');
  svgText(root, x(-30), H - 8, '30+ days early');
  svgText(root, x(30), H - 8, '30+ days late', { 'text-anchor': 'end' });
  const chart = $('#dl-chart');
  chart.replaceChildren(root, h('div', { class: 'legend' },
    h('span', {}, h('i', { style: 'background:#257de0' }), 'early or on time'), h('span', {}, h('i', { style: 'background:#ec4647' }), 'late')));

  function update() {
    const d = Number(slider.value), r = byDay[d];
    $('#dl-label').textContent = d === 0 ? 'on the promised day' : d < 0 ? `${-d} day${d === -1 ? '' : 's'} early${d === -30 ? ' (or more)' : ''}` : `${d} day${d === 1 ? '' : 's'} late${d === 30 ? ' (or more)' : ''}`;
    bars.forEach((b, i) => b.setAttribute('opacity', rows[i].days === d ? 1 : 0.35));
    if (!r) return;
    $('#dl-stars').replaceChildren(...[0, 1, 2, 3, 4].map((i) => starSVG(Math.max(0, Math.min(1, r.avg_score - i)))));
    $('#dl-readouts').replaceChildren(
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'average review' }), h('div', { class: 'v big', text: `${Number(r.avg_score).toFixed(2)}★` })),
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'rated 1–2★' }), h('div', { class: 'v', text: fmt.pct(r.pct_bad) })),
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'rated 5★' }), h('div', { class: 'v', text: fmt.pct(r.pct_five) })),
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'orders like this' }), h('div', { class: 'v', text: fmt.int(r.orders) })));
  }
  slider.addEventListener('input', update);
  update();
}

// ---------------------------------------------------------------- RFM scatter
const SEG_INFO = {
  1: 'Repeat buyers who bought recently. The rare loyal core.',
  2: 'Bought twice or more, but have gone quiet.',
  3: 'First purchase recently, and a big one. Worth a second-order nudge.',
  4: 'First purchase recently, small basket.',
  5: 'One big purchase, ~9 months ago. The best win-back target.',
  6: 'One small purchase, a while ago.',
  7: 'One purchase, over a year ago.',
};
function rfm(data) {
  const stage = createStage($('#rfm-stage'), { camera: [13, 9, 15], target: [0, 2.6, 2], fov: 40, autoRotate: true, maxPolar: 1.5 });
  const { scene } = stage;
  stage.controls.addEventListener('start', () => { stage.controls.autoRotate = false; });
  const pts = data.rfm_sample, N = pts.length;
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  pts.forEach(([r, f, mo], i) => {
    pos[i * 3] = 6 - r / 60;                                  // recency: recent -> right
    pos[i * 3 + 1] = Math.max(0, (Math.log10(Math.max(mo, 10)) - 1) * 2.2);   // spend (log)
    pos[i * 3 + 2] = (Math.min(f, 5) - 1) * 2.2 + (Math.random() - 0.5) * 0.9; // orders (jittered)
  });
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fillStyle = '#fff'; g.fill(); return new THREE.CanvasTexture(c); })();
  const cloud = new THREE.Points(geom, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, map: dot, alphaTest: 0.5 }));
  scene.add(cloud);

  // axes
  const axisMat = new THREE.LineBasicMaterial({ color: 0x9c9c9c });
  const line = (a, b) => scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), axisMat));
  line([-7, 0, -0.6], [6.6, 0, -0.6]); line([-7, 0, -0.6], [-7, 7.5, -0.6]); line([-7, 0, -0.6], [-7, 0, 9.5]);
  const lab = (text, p) => { const l = stage.label(text, { className: 'label3d' }); l.position.set(...p); scene.add(l); };
  lab('more recent →', [5, -0.5, -0.6]); lab('spend (R$, log) ↑', [-7, 7.9, -0.6]); lab('orders →', [-7, -0.5, 9.5]);
  lab('1 order', [-7.8, 0, 0]); lab('2', [-7.6, 0, 2.2]); lab('3', [-7.6, 0, 4.4]); lab('5+', [-7.6, 0, 8.8]);
  const grid = new THREE.GridHelper(16, 16, 0xe6e2d8, 0xefece4); grid.position.set(-0.5, -0.01, 4.4); scene.add(grid);

  const segs = data.rfm_segments;
  let current = 5;
  const blue = new THREE.Color(COLORS.raw), gray = new THREE.Color(0xd9d5cb);
  function paint() {
    pts.forEach((p, i) => { const c = p[3] === current ? blue : gray; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; });
    geom.attributes.color.needsUpdate = true;
    const s = segs.find((x) => Number(x.segment[0]) === current);
    $('#rfm-panel').replaceChildren(
      h('h3', { text: 'RFM segments' }),
      h('p', { class: 'small muted', text: 'Recency (days since last order), Frequency (orders), Monetary (total spent). 97% of customers ordered once, so they all sit on the "1 order" row. That\'s why textbook RFM scoring breaks on this data.' }),
      h('div', { class: 'chips' }, ...segs.map((x) => h('button', { class: 'chip', 'aria-pressed': String(Number(x.segment[0]) === current), text: x.segment.replace(/^\d\.\s*/, ''),
        onclick: () => { current = Number(x.segment[0]); paint(); } }))),
      h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:#257de0' }), 'selected segment'), h('span', {}, h('i', { style: 'background:#d9d5cb' }), 'everyone else')),
      h('div', { class: 'readouts' },
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'of customers' }), h('div', { class: 'v', text: fmt.pct(s.pct_customers) })),
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'of revenue' }), h('div', { class: 'v', text: fmt.pct(s.pct_revenue) })),
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'avg spent' }), h('div', { class: 'v', text: fmt.brl(s.avg_spent) }))),
      h('p', { class: 'small', text: SEG_INFO[current] }));
  }
  paint();
}

// ---------------------------------------------------------------- cohort bars
function cohorts(data) {
  const stage = createStage($('#cohort-stage'), { camera: [9, 8, 13], target: [2.5, 0.8, 0], fov: 38 });
  const { scene } = stage;
  const rows = data.cohorts, M = 6;
  const ramp = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'].map((c) => new THREE.Color(c));
  const bin = (v) => Math.min(6, Math.floor(v / 0.1));
  const geo = new THREE.BoxGeometry(0.72, 1, 0.42); geo.translate(0, 0.5, 0);
  const cells = [];
  rows.forEach((r, ci) => r.months.forEach((v, mi) => { if (v != null) cells.push({ r, ci, mi, v }); }));
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55 }), cells.length);
  const m4 = new THREE.Matrix4();
  cells.forEach((c, i) => {
    m4.compose(new THREE.Vector3(c.mi * 1.0, 0, (c.ci - rows.length / 2) * 0.5), new THREE.Quaternion(), new THREE.Vector3(1, Math.max(0.02, c.v * 5), 1));
    mesh.setMatrixAt(i, m4);
    mesh.setColorAt(i, ramp[bin(c.v)]);
  });
  scene.add(mesh);
  const base = new THREE.Mesh(new THREE.BoxGeometry(M + 0.6, 0.05, rows.length * 0.5 + 0.6), new THREE.MeshStandardMaterial({ color: 0xf1eee6 }));
  base.position.set((M - 1) / 2, -0.03, -0.25); scene.add(base);
  for (let mi = 0; mi < M; mi++) { const l = stage.label(`M${mi + 1}`); l.position.set(mi, 0, rows.length * 0.25 + 0.5); scene.add(l); }
  rows.forEach((r, ci) => { if (ci % 3 === 0) { const l = stage.label(r.cohort); l.position.set(-1.6, 0, (ci - rows.length / 2) * 0.5); scene.add(l); } });
  stage.interact([mesh], {
    onHover: (hit, e) => { const c = cells[hit.instanceId]; showTip(e.clientX, e.clientY, [`${c.v.toFixed(2)}% came back`, `cohort ${c.r.cohort} · month ${c.mi + 1}`, `${fmt.int(c.r.size)} customers in the cohort`]); },
    onLeave: hideTip,
  });
}

// ---------------------------------------------------------------- ML card
function mlCard(data) {
  const ml = data.ml, best = ml.models[ml.best_model];
  const top = ml.importance.slice(0, 5), max = top[0].auc_drop;
  $('#ml-card').replaceChildren(h('div', { class: 'card', style: 'padding:12px 14px;margin-top:6px' },
    h('h4', { text: 'Can we predict who returns? (Python model)' }),
    h('div', { class: 'small muted', text: `${ml.best_model}: test AUC ${best.test_auc.toFixed(2)} (0.5 = guessing). The top 10% it picks return ${best.top_decile_lift.toFixed(1)}× as often. What people bought matters more than delivery or the review:` }),
    ...top.map((f) => h('div', { class: 'bar-row' }, h('span', { text: f.feature.replace(/_/g, ' ') }),
      h('div', { class: 'bar', style: `width:${Math.max(4, (f.auc_drop / max) * 100)}%` }), h('span', { class: 'num', text: f.auc_drop.toFixed(3) })))));
}
