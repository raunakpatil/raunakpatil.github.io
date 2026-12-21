// Chapter 8 · dbt: the real lineage graph from dbt's manifest. Click to trace, press Build to run it.
import { $, h, svg, svgText } from '../lib/ui.js';

const KIND = (n) => (n.type === 'source' ? (n.folder === 'hand_built' ? 'hand-built warehouse' : 'source (raw)')
  : n.type === 'seed' ? 'seed' : n.folder === 'staging' ? 'staging' : n.folder === 'intermediate' ? 'intermediate'
  : n.folder === 'marts' && /^agg_/.test(n.name) ? 'analytics' : 'marts');
const COLOR = { 'source (raw)': '#257de0', 'hand-built warehouse': '#6a4ce2', seed: '#ee7fac', staging: '#00b894', intermediate: '#00b894', marts: '#6a4ce2', analytics: '#f47230' };

export function init(section, data) {
  const { nodes, edges } = data.dbt;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const parents = {}, children = {};
  edges.forEach(([a, b]) => { (parents[b] ||= []).push(a); (children[a] ||= []).push(b); });
  const depth = {};
  const d = (id) => (depth[id] ??= (parents[id] || []).filter((p) => byId[p]).reduce((m, p) => Math.max(m, d(p) + 1), 0));
  nodes.forEach((n) => d(n.id));
  const levels = [];
  nodes.forEach((n) => (levels[depth[n.id]] ||= []).push(n));
  levels.forEach((l) => l.sort((a, b) => KIND(a).localeCompare(KIND(b)) || a.name.localeCompare(b.name)));

  const colW = 205, nodeW = 178, nodeH = 26, gapY = 9;
  const maxRows = Math.max(...levels.map((l) => l.length));
  const W = levels.length * colW + 20, H = maxRows * (nodeH + gapY) + 40;
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'dbt lineage graph' });
  const gEdges = svg('g', {}, root), gNodes = svg('g', {}, root);
  const pos = {};
  levels.forEach((l, li) => {
    const off = ((maxRows - l.length) * (nodeH + gapY)) / 2;
    l.forEach((n, ri) => { pos[n.id] = { x: 10 + li * colW, y: 20 + off + ri * (nodeH + gapY) }; });
  });
  const paths = edges.filter(([a, b]) => pos[a] && pos[b]).map(([a, b]) => {
    const p = pos[a], q = pos[b], x1 = p.x + nodeW, y1 = p.y + nodeH / 2, x2 = q.x, y2 = q.y + nodeH / 2, mx = (x1 + x2) / 2;
    return { a, b, el: svg('path', { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}` }, gEdges) };
  });
  const els = {};
  nodes.forEach((n) => {
    const p = pos[n.id], kind = KIND(n);
    const g = svg('g', { class: 'dnode', transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'button', 'aria-label': `${n.name}, ${kind}` }, gNodes);
    svg('rect', { width: nodeW, height: nodeH, fill: '#fff', stroke: COLOR[kind] }, g);
    svg('rect', { width: 5, height: nodeH, fill: COLOR[kind], rx: 2 }, g);
    svgText(g, 11, 17, n.name.length > 27 ? `${n.name.slice(0, 26)}…` : n.name);
    g.addEventListener('click', () => focus(n.id));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') focus(n.id); });
    els[n.id] = g;
  });
  const box = $('#dag');
  box.replaceChildren(root, h('div', { class: 'legend', style: 'margin-top:8px' },
    ...Object.entries(COLOR).filter(([k]) => k !== 'intermediate').map(([k, c]) => h('span', {}, h('i', { style: `background:${c}` }), k))));

  const walk = (id, map, set = new Set()) => { (map[id] || []).forEach((x) => { if (!set.has(x)) { set.add(x); walk(x, map, set); } }); return set; };
  function focus(id) {
    const up = walk(id, parents), down = walk(id, children), on = new Set([id, ...up, ...down]);
    box.classList.add('hl');
    Object.entries(els).forEach(([k, g]) => g.classList.toggle('on', on.has(k)));
    paths.forEach((p) => p.el.classList.toggle('on', on.has(p.a) && on.has(p.b)));
    const n = byId[id];
    $('#dbt-detail').replaceChildren(
      h('b', { text: n.name }), ` · ${KIND(n)} · materialized as `, h('code', { text: n.materialized || 'n/a' }),
      ` · ${n.tests} test${n.tests === 1 ? '' : 's'} · depends on ${up.size} · used by ${down.size}. `,
      n.description ? h('span', { text: n.description }) : null,
      ' ', h('button', { class: 'chip', text: 'clear', onclick: () => { box.classList.remove('hl'); $('#dbt-detail').textContent = 'Click any box.'; } }));
  }

  // "dbt build": nodes complete level by level, tests tick up to 110
  let timer = 0;
  $('#dbt-build').addEventListener('click', () => {
    clearInterval(timer);
    Object.values(els).forEach((g) => g.classList.remove('built'));
    box.classList.remove('hl');
    let li = 0, passed = 0;
    const totalTests = 110;
    const perLevel = Math.ceil(totalTests / levels.length);
    timer = setInterval(() => {
      if (li >= levels.length) {
        clearInterval(timer);
        $('#dbt-status').textContent = `Done. PASS=${totalTests} WARN=0 ERROR=0 SKIP=0 · 20 models, 87 data tests, 1 unit test, 1 seed`;
        return;
      }
      levels[li].forEach((n) => els[n.id].classList.add('built'));
      passed = Math.min(totalTests, passed + perLevel);
      $('#dbt-status').textContent = `building level ${li + 1} of ${levels.length}… ${passed}/${totalTests} passed`;
      li++;
    }, 420);
  });
}
