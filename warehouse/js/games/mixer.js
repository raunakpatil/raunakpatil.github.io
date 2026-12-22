// Mix a question: one number (a fact) by one word (a dimension) gives a chart, a sentence and the query behind it.
import { h, btn, sql, fmt } from '../lib/ui.js';

const NUM = {
  orders: ['how many orders', 1, (v) => fmt.int(v), 'count(*)'], sales: ['how much money', 2, (v) => fmt.brl(v), 'sum(order_value)'], stars: ['average stars', 3, (v) => `${v.toFixed(2)}★`, 'avg(review_score)'],
  days: ['average days to arrive', 4, (v) => `${v.toFixed(1)} days`, 'avg(delivery_days)'], late: ['how many came late', 5, (v) => `${v.toFixed(1)}%`, 'avg(is_late) * 100'],
};
const WORD = { region: ['part of Brazil', 'region', 'dim_customer'], weekday: ['day of the week', 'day_name', 'dim_date'], month: ['month', 'year_month', 'dim_date'], kind: ['kind of product', 'category', 'dim_product'] };
const NAMES = { bed_bath_table: 'Bed & bath', health_beauty: 'Health & beauty', sports_leisure: 'Sports', computers_accessories: 'Computer parts', furniture_decor: 'Furniture & decor', housewares: 'Housewares', watches_gifts: 'Watches & gifts', telephony: 'Phones' };
const nice = (w, k) => (w === 'month' ? new Date(`${k}-15T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : NAMES[k] || k);

export function mixer(data) {
  let n = 'stars', w = 'region';
  const row = (set, cur, on) => Object.entries(set).map(([k, [t]]) => { const b = btn(t, () => { on(k); draw(); }, 'slim'); b.dataset.k = k; return b; });
  const ns = row(NUM, n, (k) => { n = k; }), ws = row(WORD, w, (k) => { w = k; }), out = h('div', { class: 'stack', role: 'status' }), code = h('div', {});
  function draw() {
    ns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === n))); ws.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === w)));
    const [label, i, show, fn] = NUM[n], [word, col, dim] = WORD[w], rows = data[w].map((r) => [nice(w, r[0]), r[i]]), max = Math.max(...rows.map((r) => r[1])), hi = rows.reduce((a, b) => (b[1] > a[1] ? b : a)), lo = rows.reduce((a, b) => (b[1] < a[1] ? b : a));
    out.replaceChildren(h('h3', { text: `${label[0].toUpperCase()}${label.slice(1)}, for each ${word}` }),
      h('div', { class: 'bars' }, rows.map((r) => [h('span', { text: r[0] }), h('div', { class: 'bar' }, h('i', { class: r === hi ? 'top' : null, style: `width:calc((100% - 84px) * ${(r[1] / max).toFixed(4)})` }), h('b', { text: show(r[1]) }))])),
      h('p', {}, h('b', { text: 'Highest: ' }), `${hi[0]}, ${show(hi[1])}. `, h('b', { text: 'Lowest: ' }), `${lo[0]}, ${show(lo[1])}.`), ...(w === 'kind' ? [h('p', { class: 'small muted', text: 'The eight most popular kinds of product.' })] : []));
    code.replaceChildren(sql(w === 'kind' ? `SELECT ${col}, ${n === 'sales' ? 'sum(item_total)' : n === 'orders' ? 'count(DISTINCT order_id)' : fn}\nFROM fact_order_items\nJOIN dim_product USING (product_key)${n === 'sales' || n === 'orders' ? '' : '\nJOIN fact_orders USING (order_id)'}\nGROUP BY ${col}` : `SELECT ${col}, ${fn}\nFROM fact_orders\nJOIN ${dim} ${dim === 'dim_date' ? 'ON date_key = purchase_date_key' : 'USING (customer_key)'}\nGROUP BY ${col}`));
  }
  draw();
  return h('div', { class: 'panel two wide', 'data-mixer': '' }, h('div', { class: 'stack' }, h('div', {}, h('p', { style: 'font-weight:600;margin-bottom:6px' }, 'I want to know…'), h('div', { class: 'row' }, ns)), h('div', {}, h('p', { style: 'font-weight:600;margin-bottom:6px' }, '…for each'), h('div', { class: 'row' }, ws)), out),
    h('div', { class: 'stack' }, h('h3', { text: 'What you just asked' }), code, h('p', { class: 'small muted', text: 'The first row picks a number from a fact shelf. The second picks a word from a dimension shelf. That’s 20 different questions from two shelves. These queries are shortened, but the results are real, for all delivered orders.' })));
}
