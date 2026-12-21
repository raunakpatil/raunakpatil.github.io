// Chapter 3 · Data quality: 80 checks as 3D tiles (height = failed rows, colour = status).
import { createStage, THREE, ease } from '../lib/stage.js';
import { $, h, fmt, showTip, hideTip, highlightSQL, COLORS } from '../lib/ui.js';

const STATUS_COLOR = { PASS: COLORS.good, WARN: COLORS.warn, INFO: COLORS.info, FAIL: COLORS.crit };
const STATUS_WORD = { PASS: '✓ pass', WARN: '⚠ warning', INFO: 'ℹ info', FAIL: '✗ fail' };
const LAYERS = [
  { key: 'raw', title: 'raw', cols: 8 },
  { key: 'staging', title: 'staging', cols: 5 },
  { key: 'warehouse', title: 'warehouse', cols: 5 },
];

export function init(section, data) {
  const checks = data.dq.map((c) => ({ ...c, layer: c.table_name.split('.')[0] }));
  const stage = createStage($('#dq-stage'), { camera: [2.4, 12.5, 19.5], target: [2.4, 0.4, 0], fov: 36 });
  const { scene } = stage;

  // ---- layout: one block of tiles per layer, side by side ----
  const S = 0.92, GAP = 1.6;
  const geo = new THREE.BoxGeometry(0.78, 1, 0.78);
  geo.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.55 }), checks.length);
  scene.add(mesh);

  let xCursor = -7.5;
  const tiles = [];
  LAYERS.forEach((L) => {
    const list = checks.filter((c) => c.layer === L.key);
    const rows = Math.ceil(list.length / L.cols);
    const w = L.cols * S, d = rows * S;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.08, d + 0.4), new THREE.MeshStandardMaterial({ color: 0xf1eee6 }));
    base.position.set(xCursor + w / 2 - S / 2, -0.04, 0);
    scene.add(base);
    const warn = list.filter((c) => c.status !== 'PASS').length;
    const lbl = stage.label(`<b>${L.title}</b> <span class="n">· ${list.length} checks · ${warn ? `${warn} not passing` : 'all pass ✓'}</span>`, { className: 'label3d big', html: true });
    lbl.position.set(base.position.x, 0, d / 2 + 0.9);
    scene.add(lbl);
    list.forEach((c, i) => {
      const x = xCursor + (i % L.cols) * S, z = -d / 2 + S / 2 + Math.floor(i / L.cols) * S;
      const height = c.status === 'PASS' ? 0.14 : 0.3 + Math.log10(Number(c.failed_rows) + 1) * 0.55;
      tiles.push({ check: c, x, z, height, delay: tiles.length * 0.012 });
    });
    xCursor += w + GAP;
  });

  const m4 = new THREE.Matrix4(), color = new THREE.Color();
  let filter = 'all', selected = -1, grow = 0;
  function paint() {
    tiles.forEach((t, i) => {
      const k = ease.outCubic(Math.max(0, Math.min(1, (grow - t.delay) / 0.6)));
      const lift = i === selected ? 1.15 : 1;
      m4.compose(new THREE.Vector3(t.x, 0, t.z), new THREE.Quaternion(), new THREE.Vector3(lift, Math.max(0.001, t.height * k * lift), lift));
      mesh.setMatrixAt(i, m4);
      const on = filter === 'all' || filter === t.check.layer || (filter === 'problems' && t.check.status !== 'PASS');
      color.setHex(STATUS_COLOR[t.check.status]);
      if (!on) color.lerp(new THREE.Color(0xf4f2ec), 0.82);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
  stage.onTick((dt) => { if (grow < 2.2) { grow += dt; paint(); } });
  paint();

  // ---- interaction ----
  stage.interact([mesh], {
    onHover: (hit, e) => {
      const c = tiles[hit.instanceId].check;
      showTip(e.clientX, e.clientY, [`${c.check_id} · ${STATUS_WORD[c.status]}`, c.description,
        `${fmt.int(c.failed_rows)} failing rows · ${c.table_name}`]);
    },
    onLeave: hideTip,
    onClick: (hit) => { if (hit) { selected = hit.instanceId; paint(); detail(tiles[selected].check); } },
  });

  // ---- filters ----
  const filters = $('#dq-filters');
  const opts = [['all', 'All 80'], ['problems', 'Not passing'], ['raw', 'raw'], ['staging', 'staging'], ['warehouse', 'warehouse']];
  filters.replaceChildren(...opts.map(([k, t]) => h('button', {
    class: 'chip', text: t, 'aria-pressed': String(k === filter),
    onclick: (e) => { filter = k; [...filters.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); paint(); },
  })));

  // ---- side panel ----
  const panel = $('#dq-panel');
  function overview() {
    const by = (layer) => checks.filter((c) => c.layer === layer);
    const count = (list, s) => list.filter((c) => c.status === s).length;
    panel.replaceChildren(
      h('h3', { text: '80 checks, 6 dimensions' }),
      h('p', { class: 'small muted', text: 'Uniqueness, completeness, integrity, validity, consistency and coverage: the standard vocabulary of data quality. Critical checks must return zero rows; warnings are real problems to fix in staging.' }),
      h('div', { class: 'legend' }, ...Object.entries(STATUS_WORD).map(([s, w]) =>
        h('span', {}, h('i', { style: `background:#${STATUS_COLOR[s].toString(16).padStart(6, '0')}` }), w))),
      h('div', { class: 'readouts' }, ...LAYERS.map((L) => {
        const list = by(L.key);
        return h('div', { class: 'readout' }, h('div', { class: 'k', text: L.title }),
          h('div', { class: 'v', text: `${count(list, 'PASS')}/${list.length}` }),
          h('div', { class: 'small muted', text: count(list, 'WARN') ? `${count(list, 'WARN')} warnings` : 'pass' }));
      })),
      h('p', { class: 'small muted', text: 'Tallest tile: U10, 261,831 exact duplicate GPS rows. Click any tile to read its SQL.' }),
    );
  }
  function detail(c) {
    let example = '';
    try { example = c.example_row ? JSON.stringify(typeof c.example_row === 'string' ? JSON.parse(c.example_row) : c.example_row, null, 2) : ''; } catch { example = String(c.example_row); }
    const pct = c.total_rows ? (100 * c.failed_rows / c.total_rows) : 0;
    const pre = h('pre', { class: 'sql' });
    pre.innerHTML = highlightSQL(c.sql);
    panel.replaceChildren(
      h('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
        h('span', { class: `badge ${c.status}`, text: `${c.check_id} · ${STATUS_WORD[c.status]}` }),
        h('button', { class: 'btn', text: '← all checks', onclick: () => { selected = -1; paint(); overview(); } })),
      h('h3', { text: c.description }),
      h('div', { class: 'readouts' },
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'failing rows' }), h('div', { class: 'v', text: fmt.int(c.failed_rows) })),
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'of the table' }), h('div', { class: 'v', text: pct >= 0.01 ? fmt.pct(pct, 2) : '0%' }))),
      h('div', { class: 'small muted' }, h('b', { text: 'Table ' }), c.table_name, ' · ', h('b', { text: 'Dimension ' }), c.dimension, ' · ', h('b', { text: 'Severity ' }), c.severity),
      h('div', { class: 'small' }, h('b', { text: 'What we do about it: ' }), c.handling),
      h('div', { class: 'small muted', text: 'The check (returns the BAD rows):' }), pre,
      example ? h('details', {}, h('summary', { class: 'small', text: 'Example failing row' }), h('pre', { class: 'sql', text: example })) : null,
    );
  }
  overview();
}
