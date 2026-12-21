// Chapter 2 · The map: every table, layer by layer, with lineage ribbons.
// Hover a table to light up everything upstream and downstream of it.
import { $, fmt, svg, svgText, showTip, hideTip } from '../lib/ui.js';

const LINEAGE = {
  // raw -> staging
  customers: ['stg_customers'], geolocation: ['stg_geolocation', 'stg_customers', 'stg_sellers'],
  orders: ['stg_orders'], order_items: ['stg_order_items'], order_payments: ['stg_order_payments'],
  order_reviews: ['stg_order_reviews'], products: ['stg_products'], sellers: ['stg_sellers'],
  product_category_translation: ['stg_product_categories'],
  // staging -> warehouse
  stg_geolocation: ['dim_geography'], stg_customers: ['dim_geography', 'dim_customer', 'fact_orders'],
  stg_sellers: ['dim_geography', 'dim_seller'], stg_product_categories: ['dim_product'], stg_products: ['dim_product'],
  stg_orders: ['dim_customer', 'fact_orders', 'fact_order_items'], stg_order_items: ['fact_orders', 'fact_order_items'],
  stg_order_reviews: ['fact_orders'], stg_order_payments: ['fact_orders', 'fact_payments'],
  // warehouse -> analytics
  dim_date: ['v_monthly_kpis', 'v_cohort_retention', 'v_delivery_reviews', 'v_item_economics'],
  dim_geography: ['v_delivery_reviews', 'v_item_economics'],
  dim_customer: ['v_cohort_retention', 'v_customer_value'],
  dim_product: ['v_item_economics', 'v_category_pairs'], dim_seller: ['v_seller_scorecard'],
  fact_orders: ['v_monthly_kpis', 'v_cohort_retention', 'v_customer_rfm', 'v_customer_value', 'v_delivery_reviews',
                'v_seller_scorecard', 'v_item_economics', 'v_category_pairs'],
  fact_order_items: ['v_seller_scorecard', 'v_item_economics', 'v_category_pairs'], fact_payments: [],
};
const TARGET = { raw: '#load', staging: '#clean', warehouse: '#model', analytics: '#analyse' };

export function init(section, data) {
  const cols = [
    { key: 'raw', title: 'raw', color: 'var(--raw)', items: data.raw.map((t) => ({ name: t.name, rows: t.rows })) },
    { key: 'staging', title: 'staging', color: 'var(--staging)', items: data.staging.map((t) => ({ name: t.name, rows: t.rows })) },
    { key: 'warehouse', title: 'warehouse', color: 'var(--warehouse)', items: data.warehouse.map((t) => ({ name: t.name, rows: t.rows })) },
    { key: 'analytics', title: 'analytics (views)', color: 'var(--analytics)', items: data.analytics_views.map((n) => ({ name: n, rows: null })) },
  ];
  const W = 1220, rowH = 46, top = 46, nodeW = 196, nodeH = 32;
  const H = top + Math.max(...cols.map((c) => c.items.length)) * rowH + 20;
  const colX = (i) => 20 + i * ((W - 40 - nodeW) / (cols.length - 1));

  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Pipeline lineage map' });
  const gRibbons = svg('g', {}, root), gFlows = svg('g', {}, root), gNodes = svg('g', {}, root);
  const pos = {};
  cols.forEach((col, ci) => {
    svgText(root, colX(ci), 24, col.title, { class: 'col-title' });
    const offset = ((Math.max(...cols.map((c) => c.items.length)) - col.items.length) * rowH) / 2;
    col.items.forEach((it, ri) => {
      const x = colX(ci), y = top + offset + ri * rowH;
      pos[it.name] = { x, y, col: ci, color: col.color, layer: col.key, rows: it.rows };
    });
  });

  // ribbons (thickness ~ log of rows flowing)
  const edges = [];
  for (const [from, tos] of Object.entries(LINEAGE)) {
    for (const to of tos) {
      const a = pos[from], b = pos[to];
      if (!a || !b) continue;
      const x1 = a.x + nodeW, y1 = a.y + nodeH / 2, x2 = b.x, y2 = b.y + nodeH / 2, mx = (x1 + x2) / 2;
      const d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
      const width = a.rows ? Math.max(2, Math.log10(a.rows) * 2.4) : 3;
      const ribbon = svg('path', { d, class: 'ribbon', stroke: a.color, 'stroke-width': width }, gRibbons);
      const flow = svg('path', { d, class: 'flow', stroke: a.color, 'stroke-width': 2.2 }, gFlows);
      edges.push({ from, to, ribbon, flow });
    }
  }

  // nodes
  const nodes = {};
  for (const [name, p] of Object.entries(pos)) {
    const g = svg('g', { class: 'node', transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'button', 'aria-label': `${name}${p.rows != null ? `, ${fmt.int(p.rows)} rows` : ''}` }, gNodes);
    svg('rect', { width: nodeW, height: nodeH, fill: '#fff', stroke: p.color, 'stroke-width': 1.5 }, g);
    svg('rect', { width: 6, height: nodeH, fill: p.color }, g);
    svgText(g, 14, 20, name);
    if (p.rows != null) svgText(g, nodeW - 8, 20, fmt.compact(p.rows), { class: 'n', 'text-anchor': 'end' });
    nodes[name] = g;
    const on = (e) => highlight(name, e);
    g.addEventListener('pointerenter', on);
    g.addEventListener('pointermove', (e) => showInfo(name, e));
    g.addEventListener('focus', on);
    g.addEventListener('pointerleave', clear);
    g.addEventListener('blur', clear);
    g.addEventListener('click', () => document.querySelector(TARGET[p.layer])?.scrollIntoView({ behavior: 'smooth' }));
  }

  const box = $('#pipeline');
  box.replaceChildren(root);

  function related(name) {
    const set = new Set([name]);
    const down = (n) => (LINEAGE[n] || []).forEach((t) => { if (!set.has(t)) { set.add(t); down(t); } });
    const up = (n) => Object.entries(LINEAGE).forEach(([f, tos]) => { if (tos.includes(n) && !set.has(f)) { set.add(f); up(f); } });
    down(name); up(name);
    return set;
  }
  function highlight(name) {
    const set = related(name);
    box.classList.add('hl');
    Object.entries(nodes).forEach(([n, g]) => g.classList.toggle('on', set.has(n)));
    edges.forEach((e) => {
      const on = set.has(e.from) && set.has(e.to);
      e.ribbon.classList.toggle('on', on);
      e.flow.classList.toggle('on', on);
    });
  }
  function showInfo(name, e) {
    const p = pos[name];
    const ups = Object.entries(LINEAGE).filter(([, tos]) => tos.includes(name)).map(([f]) => f);
    showTip(e.clientX, e.clientY, [
      name,
      p.rows != null ? `${fmt.int(p.rows)} rows · ${p.layer}` : `${p.layer} view`,
      ups.length ? `built from: ${ups.join(', ')}` : (p.layer === 'raw' ? 'loaded straight from the CSV' : 'generated (no source table)'),
      'click to open its chapter',
    ]);
  }
  function clear() {
    box.classList.remove('hl');
    hideTip();
  }
}
