// Chapter 7 · Performance: every 8 KB page of fact_orders as a cube.
// Seq scan sweeps them all; the covering index walks a small B-tree and never touches the table.
import { createStage, THREE, ease } from '../lib/stage.js';
import { $, h, fmt, COLORS } from '../lib/ui.js';

export function init(section, data) {
  const N = data.table_pages, cols = Math.ceil(Math.sqrt(N)), S = 0.24;
  const perf = Object.fromEntries(data.perf.map((p) => [`${p.experiment}|${p.variant}`, p]));
  const seq = data.perf.find((p) => p.experiment.startsWith('01') && p.variant.startsWith('A'));
  const idx = data.perf.find((p) => p.experiment.startsWith('01') && p.variant.startsWith('C'));

  const stage = createStage($('#perf-stage'), { camera: [0, 13, 12.5], target: [0, 1.2, 0], fov: 38 });
  const { scene } = stage;
  const half = (cols * S) / 2;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(S * 0.82, S * 0.5, S * 0.82), new THREE.MeshStandardMaterial({ roughness: 0.6 }), N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    m4.makeTranslation((i % cols) * S - half, S * 0.25, Math.floor(i / cols) * S - half);
    mesh.setMatrixAt(i, m4);
  }
  scene.add(mesh);
  const tLabel = stage.label(`<b>fact_orders</b> <span class="n">· ${fmt.int(N)} pages of 8 KB</span>`, { className: 'label3d big', html: true });
  tLabel.position.set(0, 0, half + 0.8); scene.add(tLabel);

  // the B-tree index floating above the table (root -> 3 branches -> 9 leaves)
  const tree = new THREE.Group(); tree.position.y = 3.0; scene.add(tree);
  const nodeGeo = new THREE.BoxGeometry(0.9, 0.32, 0.5);
  const nodes = [];
  const addNode = (x, y, level) => { const n = new THREE.Mesh(nodeGeo, new THREE.MeshStandardMaterial({ color: 0xdedad0 })); n.position.set(x, y, -0.5); tree.add(n); nodes.push({ n, level }); return n; };
  const root = addNode(0, 1.6, 0);
  const branches = [-2.6, 0, 2.6].map((x) => addNode(x, 0.8, 1));
  const leaves = [];
  branches.forEach((b) => [-0.95, 0, 0.95].forEach((dx) => leaves.push(addNode(b.position.x + dx, 0, 2))));
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xc2bfb5 });
  const link = (a, b) => tree.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a.position, b.position]), edgeMat));
  branches.forEach((b) => link(root, b));
  leaves.forEach((l, i) => link(branches[Math.floor(i / 3)], l));
  const iLabel = stage.label('<b>covering index</b> <span class="n">(customer_key, purchased_at) INCLUDE (…)</span>', { className: 'label3d', html: true });
  iLabel.position.set(0, 2.3, -0.5); tree.add(iLabel);

  // the customer's rows live in a handful of scattered pages
  const hitPages = new Set(); let s = 7;
  while (hitPages.size < 17) { s = (s * 9301 + 49297) % 233280; hitPages.add(Math.floor((s / 233280) * N)); }
  const path = [root, branches[1], leaves[4], leaves[5]];

  const idle = new THREE.Color(0xe9e6de), scanned = new THREE.Color(0xb6d5f8), found = new THREE.Color(COLORS.analytics);
  let mode = 'seq', run = null;
  function reset() {
    for (let i = 0; i < N; i++) mesh.setColorAt(i, idle);
    mesh.instanceColor.needsUpdate = true;
    nodes.forEach(({ n }) => n.material.color.setHex(0xdedad0));
    tree.visible = mode === 'idx';
    panel(0, null);
  }
  function setMode(m) {
    mode = m;
    $('#perf-mode-seq').setAttribute('aria-pressed', String(m === 'seq'));
    $('#perf-mode-idx').setAttribute('aria-pressed', String(m === 'idx'));
    run = null; reset();
  }
  $('#perf-mode-seq').addEventListener('click', () => setMode('seq'));
  $('#perf-mode-idx').addEventListener('click', () => setMode('idx'));
  $('#perf-run').addEventListener('click', () => { reset(); run = { t: 0, done: 0 }; });

  stage.onTick((dt) => {
    if (!run) return;
    run.t += dt;
    if (mode === 'seq') {
      const upto = Math.min(N, Math.floor(ease.inOutCubic(Math.min(1, run.t / 3.2)) * N));
      for (let i = run.done; i < upto; i++) mesh.setColorAt(i, hitPages.has(i) ? found : scanned);
      run.done = upto;
      mesh.instanceColor.needsUpdate = true;
      panel(upto, upto >= N ? seq : null);
      if (upto >= N) run = null;
    } else {
      const step = Math.min(path.length, Math.floor(run.t / 0.45) + 1);
      path.slice(0, step).forEach((n, i) => n.material.color.setHex(i === path.length - 1 || i === path.length - 2 ? COLORS.analytics : COLORS.raw));
      panel(step, step >= path.length ? idx : null);
      if (step >= path.length) run = null;
    }
  });

  function panel(pagesRead, result) {
    const isSeq = mode === 'seq';
    $('#perf-panel').replaceChildren(
      h('h3', { text: isSeq ? 'Sequential scan' : 'Index-only scan' }),
      h('pre', { class: 'sql', text: 'SELECT order_id, purchased_at, order_value\nFROM warehouse.fact_orders\nWHERE customer_key = 9460\nORDER BY purchased_at DESC;' }),
      h('div', { class: 'readouts' },
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'pages read' }), h('div', { class: 'v big', text: fmt.int(pagesRead) })),
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'measured time' }), h('div', { class: 'v big', text: result ? `${Number(result.median_ms).toFixed(3)} ms` : '…' }))),
      h('p', { class: 'small muted', text: isSeq
        ? 'With no index, Postgres must read every page of the table to find this customer\'s 17 rows (orange: pages holding them; positions are illustrative), then sort them.'
        : 'The index is a sorted tree. Postgres walks root → branch → leaf. Because the index also stores the needed columns (INCLUDE), the answer is in the index itself, and the table is never read ("Heap Fetches: 0").' }),
      result ? h('div', { class: 'small' }, h('b', { text: 'Plan: ' }), result.plan_nodes) : null);
  }

  // other experiments: before/after bars on a log scale
  const groups = {};
  data.perf.forEach((p) => (groups[p.experiment] ||= []).push(p));
  const TITLES = { '02': 'Rewrite a correlated subquery', '03': 'Materialized view', '04': 'Partition by month', '05': 'The cost of indexes (writes)' };
  const cards = Object.entries(groups).filter(([k]) => !k.startsWith('01') && !k.includes('refresh')).map(([k, list]) => {
    const max = Math.max(...list.map((p) => Number(p.median_ms)));
    return h('div', { class: 'card' }, h('h4', { text: TITLES[k.slice(0, 2)] || k }),
      h('div', { class: 'small muted', text: k }),
      ...list.map((p) => h('div', { class: 'bar-row', style: 'grid-template-columns:150px 1fr 76px' },
        h('span', { class: 'small', text: p.variant.replace(/^[A-Z]\.\s*/, '') }),
        h('div', { class: `bar${p.variant.startsWith('A') ? ' alt' : ''}`, style: `width:${Math.max(2, (Math.log10(Number(p.median_ms) * 100 + 1) / Math.log10(max * 100 + 1)) * 100)}%` }),
        h('span', { class: 'num', text: `${Number(p.median_ms) >= 100 ? fmt.int(p.median_ms) : Number(p.median_ms).toFixed(2)} ms` }))));
  });
  $('#perf-cards').replaceChildren(...cards);
  reset();
}
