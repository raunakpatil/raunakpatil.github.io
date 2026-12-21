// Chapter 5 · The star schema in 3D: click tables, or trace one real order through them.
import { createStage, THREE, ease } from '../lib/stage.js';
import { $, h, fmt, showTip, hideTip, COLORS } from '../lib/ui.js';

const TABLES = {
  fact_orders:      { pos: [0, 0, 0],      size: [3.4, 1.3, 2.1], fact: true, grain: 'one order', note: 'Order-level measures: item count, order value, payment value, delivery days, review score. No seller here: one order can have several sellers.' },
  fact_order_items: { pos: [-5, 0, 3.6],   size: [2.9, 1.1, 1.8], fact: true, grain: 'one item line in an order', note: 'Product, seller, price and freight per line. Seller and product questions start here.' },
  fact_payments:    { pos: [5, 0, 3.6],    size: [2.7, 1.0, 1.7], fact: true, grain: 'one payment record', note: 'An order can mix credit card and vouchers. Payment-method questions only; revenue comes from items.' },
  dim_customer:     { pos: [0, 0, -5.2],   size: [2.6, 0.8, 1.5], grain: 'one REAL person (customer_unique_id)', note: 'Not customer_id, which is created per order. Holds the latest address (SCD Type 1) and the cohort month.' },
  dim_date:         { pos: [6.2, 0, -2.4], size: [2.3, 0.8, 1.4], grain: 'one calendar day', note: 'Generated with generate_series. Plays three roles on an order: purchase, delivered and estimated date.' },
  dim_geography:    { pos: [-6.2, 0, -2.4],size: [2.5, 0.8, 1.4], grain: 'one zip-code prefix', note: 'City, state, Brazil region and median lat/lng. Plays two roles: where the customer is, and where the seller ships from.' },
  dim_product:      { pos: [-8.8, 0, 7.6], size: [2.4, 0.8, 1.4], grain: 'one product', note: 'English category, weight band, volume.' },
  dim_seller:       { pos: [-2.6, 0, 8.2], size: [2.3, 0.8, 1.4], grain: 'one seller', note: 'City, state and region copied in (a "star", not a "snowflake"), so most questions need one join.' },
};
const EDGES = [
  ['fact_orders', 'dim_customer', 'customer_key'], ['fact_orders', 'dim_date', '3 date keys'], ['fact_orders', 'dim_geography', 'customer_geography_key'],
  ['fact_order_items', 'fact_orders', 'order_id'], ['fact_order_items', 'dim_product', 'product_key'], ['fact_order_items', 'dim_seller', 'seller_key'],
  ['fact_order_items', 'dim_geography', 'seller_geography_key'], ['fact_payments', 'fact_orders', 'order_id'], ['fact_payments', 'dim_date', 'purchase_date_key'],
  ['dim_seller', 'dim_geography', 'geography_key'],
];
const TRACE_ORDER = ['fact_orders', 'fact_order_items', 'fact_payments', 'dim_customer', 'dim_date', 'dim_geography', 'dim_product', 'dim_seller'];

export function init(section, data) {
  const rows = Object.fromEntries(data.warehouse.map((t) => [t.name, t]));
  const stage = createStage($('#star-stage'), { camera: [0, 18, 22], target: [-1.2, 0, 1.6], fov: 38, autoRotate: true });
  const { scene } = stage;
  stage.controls.addEventListener('start', () => { stage.controls.autoRotate = false; });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.MeshStandardMaterial({ color: 0xf6f4ee }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01;
  scene.add(floor);

  const meshes = {};
  for (const [name, t] of Object.entries(TABLES)) {
    const mat = new THREE.MeshStandardMaterial({ color: t.fact ? COLORS.warehouse : 0xc9bff5, roughness: 0.5 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(...t.size), mat);
    m.position.set(t.pos[0], t.size[1] / 2, t.pos[2]);
    m.userData.name = name;
    scene.add(m);
    const lbl = stage.label(`<b>${name}</b><br><span class="n">${fmt.int(rows[name].rows)} rows · ${t.fact ? 'fact' : 'dimension'}</span>`, { className: 'label3d', html: true });
    lbl.position.set(0, t.size[1] / 2 + 0.55, 0);
    m.add(lbl);
    meshes[name] = m;
  }

  // edges as soft tubes along a raised arc
  const edgeObjs = EDGES.map(([a, b, key]) => {
    const pa = meshes[a].position, pb = meshes[b].position;
    const mid = pa.clone().add(pb).multiplyScalar(0.5); mid.y = 1.6;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(pa.x, 0.4, pa.z), mid, new THREE.Vector3(pb.x, 0.4, pb.z));
    const mat = new THREE.MeshBasicMaterial({ color: 0xb9b3a4, transparent: true, opacity: 0.7 });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.045, 8, false), mat);
    scene.add(tube);
    const lbl = stage.label(key, { className: 'label3d' });
    lbl.position.copy(curve.getPoint(0.5)); lbl.position.y += 0.25;
    lbl.visible = false;
    scene.add(lbl);
    return { a, b, key, curve, tube, mat, lbl };
  });

  // a glowing "packet" that travels along edges during the trace
  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), new THREE.MeshBasicMaterial({ color: COLORS.analytics }));
  packet.visible = false;
  scene.add(packet);

  let selected = null;
  function select(name) {
    selected = name;
    for (const [n, m] of Object.entries(meshes)) {
      const linked = !name || n === name || EDGES.some(([a, b]) => (a === name && b === n) || (b === name && a === n));
      m.material.opacity = linked ? 1 : 0.25;
      m.material.transparent = !linked;
      m.children[0].element.classList.toggle('dim', !linked);
    }
    edgeObjs.forEach((e) => {
      const on = name && (e.a === name || e.b === name);
      e.mat.color.setHex(on ? COLORS.ink : 0xb9b3a4);
      e.mat.opacity = !name || on ? 0.75 : 0.15;
      e.lbl.visible = !!on;
    });
    if (name) tableDetail(name); else overview();
  }

  stage.interact(Object.values(meshes), {
    onHover: (hit, e) => { const n = hit.object.userData.name; showTip(e.clientX, e.clientY, [n, `grain: ${TABLES[n].grain}`, `${fmt.int(rows[n].rows)} rows`]); },
    onLeave: hideTip,
    onClick: (hit) => { stage.controls.autoRotate = false; select(hit ? hit.object.userData.name : null); },
  });

  // ---- panel ----
  const panel = $('#star-panel');
  function overview() {
    panel.replaceChildren(
      h('h3', { text: '3 facts · 5 dimensions' }),
      h('p', { class: 'small muted', text: 'Facts (dark) hold the numbers you add up. Dimensions (light) hold the words you group and filter by. Every arrow is a foreign key: a small integer that points from a fact row to exactly one dimension row.' }),
      h('div', { class: 'readouts' },
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'item lines' }), h('div', { class: 'v', text: fmt.int(rows.fact_order_items.rows) })),
        h('div', { class: 'readout' }, h('div', { class: 'k', text: 'real people' }), h('div', { class: 'v', text: fmt.int(rows.dim_customer.rows - 1) }))),
      h('p', { class: 'small muted', text: 'Each dimension also has one "unknown" row (key -1), so a fact with a missing value still joins instead of silently disappearing.' }),
    );
  }
  function tableDetail(name) {
    const t = TABLES[name], r = rows[name];
    const isKey = (c) => /_key$|^order_id$|^order_item_id$|^payment_sequential$/.test(c);
    panel.replaceChildren(
      h('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
        h('span', { class: 'badge', text: t.fact ? 'fact table' : 'dimension' }),
        h('button', { class: 'btn', text: '← overview', onclick: () => select(null) })),
      h('h3', { text: name }),
      h('div', { class: 'small' }, h('b', { text: 'Grain: ' }), `one row = ${t.grain}`),
      h('div', { class: 'small muted', text: t.note }),
      h('div', { class: 'small muted', text: `${fmt.int(r.rows)} rows · ${r.columns.length} columns` }),
      h('div', { class: 'scroll', style: 'max-height:260px' }, h('table', { style: 'width:100%;font-size:12.5px;border-collapse:collapse' },
        ...r.columns.map((c) => h('tr', {}, h('td', { style: `padding:3px 0;font-family:var(--mono);${isKey(c.name) ? 'font-weight:700' : ''}`, text: (isKey(c.name) ? '🔑 ' : '') + c.name }),
          h('td', { style: 'padding:3px 0;color:var(--ink-3);text-align:right', text: c.type }))))),
    );
  }

  // ---- trace a real order ----
  const tr = data.trace;
  const show = (obj, keys) => h('table', { style: 'width:100%;font-size:12px;border-collapse:collapse' },
    ...keys.filter((k) => obj && obj[k] != null).map((k) => h('tr', {}, h('td', { style: 'color:var(--ink-3);padding:2px 0', text: k }),
      h('td', { style: 'text-align:right;font-family:var(--mono);padding:2px 0', text: String(obj[k]).slice(0, 26) }))));
  const CARDS = {
    fact_orders: () => show(tr.fact_orders, ['order_id', 'order_status', 'item_count', 'seller_count', 'order_value', 'payment_value', 'delivery_days', 'is_late', 'review_score', 'customer_key', 'purchase_date_key']),
    fact_order_items: () => h('div', {}, ...tr.fact_order_items.map((i) => show(i, ['order_item_id', 'product_key', 'seller_key', 'price', 'freight_value', 'item_total']))),
    fact_payments: () => h('div', {}, ...tr.fact_payments.map((p) => show(p, ['payment_sequential', 'payment_type', 'installments', 'payment_value']))),
    dim_customer: () => show(tr.dim_customer, ['customer_key', 'customer_unique_id', 'cohort_month', 'city', 'state', 'region']),
    dim_date: () => show(tr.dim_date, ['date_key', 'full_date', 'day_name', 'year_month', 'is_weekend']),
    dim_geography: () => show(tr.dim_geography, ['geography_key', 'zip_code_prefix', 'city', 'state', 'region']),
    dim_product: () => h('div', {}, ...tr.dim_product.map((p) => show(p, ['product_key', 'category', 'weight_band']))),
    dim_seller: () => h('div', {}, ...tr.dim_seller.map((s) => show(s, ['seller_key', 'city', 'state']))),
  };
  let trace = null;
  $('#star-trace').addEventListener('click', () => {
    stage.controls.autoRotate = false;
    select(null);
    const list = h('div', { class: 'scroll', style: 'max-height:430px;display:flex;flex-direction:column;gap:10px' });
    panel.replaceChildren(
      h('h3', { text: `Order ${tr.order_id.slice(0, 8)}…` }),
      h('p', { class: 'small muted', text: `One real order: ${tr.fact_orders.item_count} items from ${tr.fact_orders.seller_count} different sellers, paid in ${tr.fact_orders.payment_count} payments, reviewed ${tr.fact_orders.review_score}★. In the raw file it was one row of text; in the warehouse it is spread across 8 tables, linked by integer keys.` }),
      list);
    trace = { i: 0, t: 0, list };
  });
  function addCard(name) {
    trace.list.prepend(h('div', { class: 'card', style: 'padding:10px 12px' }, h('h4', { text: `${name}` }), CARDS[name]()));
    meshes[name].scale.setScalar(1.12);
  }
  stage.onTick((dt) => {
    for (const m of Object.values(meshes)) m.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 4));
    if (!trace) return;
    if (trace.i === 0 && trace.t === 0) addCard('fact_orders');
    trace.t += dt / 0.9;
    const from = trace.i === 0 ? 'fact_orders' : TRACE_ORDER[trace.i];
    const to = TRACE_ORDER[trace.i + 1];
    if (!to) { packet.visible = false; trace = null; return; }
    const src = ['fact_order_items', 'fact_payments', 'dim_customer', 'dim_date', 'dim_geography'].includes(to) ? 'fact_orders'
      : to === 'dim_product' || to === 'dim_seller' ? 'fact_order_items' : from;
    const edge = edgeObjs.find((e) => (e.a === src && e.b === to) || (e.b === src && e.a === to));
    if (edge) {
      const k = ease.inOutCubic(Math.min(1, trace.t));
      packet.visible = true;
      packet.position.copy(edge.curve.getPoint(edge.a === src ? k : 1 - k));
      edge.mat.color.setHex(COLORS.analytics); edge.mat.opacity = 1;
    }
    if (trace.t >= 1) { addCard(to); trace.i++; trace.t = 0.0001; }
  });

  overview();
}
