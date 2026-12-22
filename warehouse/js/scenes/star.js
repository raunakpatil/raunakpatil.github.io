// The star schema as shelves. Tap one to see what it holds, or follow one order through all eight.
import { createStage, THREE } from '../lib/stage.js';
import { h, P, btn, fmt, facts, table, showTip, hideTip, legend, COLORS as K, HEX } from '../lib/ui.js';

const WIDE = { fact_orders: [0, 0], fact_order_items: [-5, 3.4], fact_payments: [5, 3.4], dim_customer: [0, -5], dim_date: [5.8, -2.6], dim_geography: [-5.8, -2.6], dim_product: [-7.4, 7.2], dim_seller: [-1.2, 7.2] };
const THIN = { fact_orders: [0, -1], fact_order_items: [-2.3, 2.6], fact_payments: [2.5, 2.6], dim_customer: [0, -7.4], dim_date: [2.9, -4.4], dim_geography: [-2.9, -4.4], dim_product: [-2.7, 6.2], dim_seller: [2.3, 6.2] };
const EDGES = [['fact_orders', 'dim_customer'], ['fact_orders', 'dim_date'], ['fact_orders', 'dim_geography'], ['fact_order_items', 'fact_orders'], ['fact_order_items', 'dim_product'], ['fact_order_items', 'dim_seller'], ['fact_payments', 'fact_orders']];
const INFO = {
  fact_orders: ['one order', 'The centre of everything. Numbers about the order, plus small ids that point to the shelves around it.'],
  dim_customer: ['one real person', 'Who bought it. One row per person, however many orders they place.'],
  dim_geography: ['one zip code', 'Where they live. City, state, region and a point on the map.'],
  dim_date: ['one day', 'When it happened. Sounds silly to store a calendar, until someone asks about Fridays.'],
  fact_order_items: ['one item in an order', 'What was in the box. An order with three items has three rows here.'],
  dim_product: ['one product', 'What the thing is, with its category translated into English.'],
  dim_seller: ['one seller', 'Who sold it, with the city we cleaned at the wash bay.'],
  fact_payments: ['one payment', 'How it was paid. Card plus voucher means two rows.'],
};
export function star(container, panel, tables, s) {
  const thin = container.clientWidth < 600, POS = thin ? THIN : WIDE, rows = Object.fromEntries(tables.map((t) => [t.name, t]));
  const stage = createStage(container, thin ? { camera: [0, 16.4, 10.6], target: [0, 0, -0.4], fov: 42, night: true, designAspect: 0.78 } : { camera: [-1.2, 14.4, 14.6], target: [-1.2, 0, 1.2], fov: 40, night: true, designAspect: 1.5 });
  const mesh = {}, tape = new THREE.MeshBasicMaterial({ color: K.tape });
  for (const [name, [x, z]] of Object.entries(POS)) {
    const fact = name.startsWith('fact'), sz = fact ? (thin ? [2.6, 1, 1.6] : [3, 1.2, 1.9]) : (thin ? [2.1, 0.6, 1.2] : [2.4, 0.7, 1.4]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), new THREE.MeshStandardMaterial({ color: fact ? 0x7466ff : 0xdcd6ff, roughness: 0.6 })); m.position.set(x, sz[1] / 2, z); m.userData.name = name; stage.scene.add(m);
    const l = stage.label(name.replace('fact_', '').replace('dim_', '').replace('order_items', 'items'), { className: `label3d${name === 'fact_orders' ? ' big' : ''}` }); l.position.set(0, sz[1] / 2 + 0.5, 0); m.add(l); mesh[name] = m;
  }
  const edges = EDGES.map(([a, b]) => { const p = mesh[a].position, q = mesh[b].position, len = Math.hypot(q.x - p.x, q.z - p.z), t = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.13), new THREE.MeshBasicMaterial({ color: 0x6a5ce0 })); t.position.set((p.x + q.x) / 2, 0.02, (p.z + q.z) / 2); t.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); stage.scene.add(t); return { a, b, t }; });
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), new THREE.MeshStandardMaterial({ color: 0xff8358 })); const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.72), tape); parcel.add(strip); parcel.visible = false; stage.scene.add(parcel);
  const goal = new THREE.Vector3(); let hop = 1; const start = new THREE.Vector3();
  stage.onTick((dt) => { if (!parcel.visible) return; hop = Math.min(1, hop + dt / 0.7); parcel.position.lerpVectors(start, goal, hop); parcel.position.y += Math.sin(hop * Math.PI) * 1.8; parcel.rotation.y += dt * 0.6; });

  const { fact, item, customer, payment } = s, ROW = {
    fact_orders: [['customer_key', fact.customer_key], ['purchase_date_key', fact.purchase_date_key], ['order_value', fact.order_value], ['days_late', fact.days_late], ['review_score', fact.review_score]],
    dim_customer: [['customer_key', fact.customer_key], ['city', customer.city], ['state', customer.state], ['cohort_month', customer.cohort_month.slice(0, 7)]],
    dim_geography: [['geography_key', fact.customer_geography_key], ['city', customer.city], ['region', customer.region]],
    dim_date: [['date_key', fact.purchase_date_key], ['full_date', '2017-12-08'], ['day_name', 'Friday']],
    fact_order_items: [['product_key', item.product_key], ['seller_key', item.seller_key], ['price', item.price], ['freight_value', item.freight_value]],
    dim_product: [['product_key', item.product_key], ['category', item.category]],
    dim_seller: [['seller_key', item.seller_key], ['city', item.seller_city], ['state', item.seller_state]],
    fact_payments: [['payment_type', payment.payment_type], ['installments', payment.installments], ['payment_value', payment.payment_value]],
  };
  const ORDER = Object.keys(INFO); let step = -1;
  const glow = (name) => { Object.entries(mesh).forEach(([n, m]) => { const on = !name || n === name || EDGES.some(([a, b]) => (a === name && b === n) || (b === name && a === n)); m.material.transparent = !on; m.material.opacity = on ? 1 : 0.35; m.children[0].element.classList.toggle('now', n === name); }); edges.forEach((e) => e.t.material.color.setHex(name && (e.a === name || e.b === name) ? K.tape : 0x6a5ce0)); };
  const open = (name) => {
    glow(name); start.copy(parcel.visible ? parcel.position : mesh[name].position); goal.copy(mesh[name].position); goal.y = mesh[name].geometry.parameters.height + 0.35; hop = 0; parcel.visible = true; step = ORDER.indexOf(name);
    panel.replaceChildren(h('p', { class: 'small muted', text: name.startsWith('fact') ? 'Fact: numbers you add up' : 'Dimension: words that describe' }), h('h3', { class: 'mono', style: 'font-size:21px;overflow-wrap:anywhere', text: name }), P(INFO[name][1]), facts([['one row is', INFO[name][0]], ['rows', fmt.int(rows[name].rows)]]), h('p', { class: 'small', text: 'Our order here:' }), table(['column', 'value'], ROW[name].map(([k, v]) => [k, String(v)]), { color: 'var(--warehouse)' }),
      h('div', { class: 'row' }, step < 7 && btn(`Next shelf (${step + 2} of 8)`, () => open(ORDER[step + 1]), 'go'), btn('Show all', home, 'slim')));
  };
  const home = () => { glow(null); parcel.visible = false; panel.replaceChildren(h('h3', { text: 'One order, eight shelves' }), P('In the file, our order was one long line of text. Here each piece sits where it belongs, and small id numbers tie it back together.'), legend([['Facts', '#7466ff'], ['Dimensions', '#cfc7ff']]), h('div', { class: 'row' }, btn('Follow our order', () => open(ORDER[0]), 'go')), P('Or tap any shelf.', 'small muted')); };
  stage.interact(Object.values(mesh), { onHover: (hit, e) => { const n = hit.object.userData.name; showTip(e.clientX, e.clientY, [n, `one row is ${INFO[n][0]}`]); }, onLeave: hideTip, onClick: (hit) => { hideTip(); if (hit) open(hit.object.userData.name); } });
  home();
}
