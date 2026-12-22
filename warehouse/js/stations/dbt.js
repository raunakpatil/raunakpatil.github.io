// Blueprints: build tables in an order that works, then watch dbt do all of them.
import { damage } from '../games/damage.js';
import { h, P, block, btn, sql, shuffle, svg, svgText, legend, HEX, fmt } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

const SLICE = [
  ['stg_geolocation', 'one point per zip code', []], ['int_known_city_names', 'every real city name', []], ['stg_orders', 'orders with real dates', []],
  ['stg_customers', 'customers, cities fixed', ['int_known_city_names', 'stg_geolocation']], ['stg_order_items', 'what was in each order', ['stg_orders']],
  ['dim_geography', 'the place shelf', ['stg_geolocation', 'stg_customers']], ['dim_customer', 'the people shelf', ['stg_customers', 'stg_orders', 'dim_geography']],
  ['fact_orders', 'the order shelf', ['stg_orders', 'stg_order_items', 'dim_customer']], ['agg_monthly_kpis', 'the monthly report', ['fact_orders']],
];
export async function build(root, ctx) {
  const { dbt } = await ctx.site();
  root.append(h('section', { class: 'block' }, game({ id: 'dbt', title: 'What goes first?', how: 'Nine of the project’s tables, shuffled. Each one says what it’s made from. **Tap them in an order that works.** You can’t build a table before the ones it needs.',
    start({ body, finish }) {
      const built = []; let slips = 0; const msg = line(), n = h('b', { text: '0/9' }), sl = h('b', { text: 0 });
      const bricks = shuffle(SLICE).map(([name, what, needs]) => { const no = h('span', { class: 'n' }), b = h('button', { type: 'button', class: 'brick', onclick: () => { const miss = needs.filter((x) => !built.includes(x)); if (miss.length) { slips++; sl.textContent = slips; shake(b); msg.set(`${name} needs ${miss.length > 2 ? `${miss.slice(0, -1).join(', ')} and ${miss.at(-1)}` : miss.join(' and ')} first.`, 'bad'); return; } built.push(name); n.textContent = `${built.length}/9`; no.textContent = built.length; b.disabled = true; msg.set(`${name} is built.`, 'good'); if (built.length === 9) finish(slips === 0 ? 3 : slips <= 3 ? 2 : 1, slips ? `Built, with ${slips} false start${slips === 1 ? '' : 's'}` : 'Built, no false starts', 'More than one order works, as long as nothing starts before the things it needs. dbt reads those needs straight from the SQL and finds an order by itself, for 20 tables or for 2,000.'); } }, no, h('b', { text: name }), what, h('br'), needs.length ? `needs: ${needs.join(', ')}` : 'needs: only raw files'); return b; });
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'built'), h('span', {}, sl, 'false starts')), h('div', { class: 'stay' }, msg.el), h('div', { class: 'bricks' }, bricks)); msg.set('Look for one that needs only raw files.');
    } })));
  root.append(block('How dbt knows', 'You write a normal query. Instead of a table’s name you write `ref()`. That’s the whole trick.', h('div', { class: 'panel two' }, sql("-- fact_orders.sql\nSELECT o.order_id,\n       c.customer_key,\n       i.total\nFROM {{ ref('stg_orders') }} o\nJOIN {{ ref('dim_customer') }} c USING (customer_id)\nJOIN {{ ref('stg_order_items') }} i USING (order_id)"), h('div', { class: 'stack' }, P('Three `ref()`s, so three arrows into `fact_orders`. From every arrow together, [[dbt]] draws the map below.'), P('**Tests live next to the query.** “`order_id` is never empty and never repeats” is two words in a small file, and it’s checked on every build.'), P('**Anyone can rebuild it.** One command, same result, on any computer.')))));
  root.append(h('section', { class: 'block' }, damage()));
  root.append(block('The real map', 'Every arrow in this project. **Tap a box** to light up everything it depends on and everything that depends on it.', map(dbt)));
}
const KIND = (n) => (n.type === 'source' ? 'raw' : n.type === 'seed' ? 'seed' : n.folder === 'staging' || n.folder === 'intermediate' ? 'clean' : /^agg_/.test(n.name) ? 'reports' : 'shelves');
const COLOR = { raw: HEX.raw, seed: '#8f98a3', clean: HEX.staging, shelves: HEX.warehouse, reports: HEX.analytics };
function map({ nodes, edges }) {
  const short = (n) => n.name.replace('olist.', ''), ids = Object.fromEntries(nodes.map((n) => [n.id, n])), up = {}, down = {}; edges.forEach(([a, b]) => { (up[b] ||= []).push(a); (down[a] ||= []).push(b); });
  const D = {}, dep = (id) => (D[id] ??= (up[id] || []).filter((p) => ids[p]).reduce((m, p) => Math.max(m, dep(p) + 1), 0)); nodes.forEach((n) => dep(n.id));
  const lv = []; nodes.forEach((n) => (lv[D[n.id]] ||= []).push(n)); const cw = 212, nw = 184, nh = 28, gap = 11, mr = Math.max(...lv.map((l) => l.length)), W = lv.length * cw, H = mr * (nh + gap) + 16;
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': 'Map of all dbt models' }), ge = svg('g', {}, s), gn = svg('g', {}, s), pos = {}, el = {};
  // order each column by the average height of what feeds it, so fewer lines cross
  lv.forEach((l, li) => { const key = (n) => { const p = (up[n.id] || []).filter((q) => pos[q]); return p.length ? p.reduce((a, q) => a + pos[q].y, 0) / p.length : 0; }; if (li) l.sort((a, b) => key(a) - key(b)); const off = (mr - l.length) * (nh + gap) / 2; l.forEach((n, i) => { pos[n.id] = { x: 6 + li * cw, y: 8 + off + i * (nh + gap) }; }); });
  const paths = edges.filter(([a, b]) => pos[a] && pos[b]).map(([a, b]) => { const p = pos[a], q = pos[b], x1 = p.x + nw, y1 = p.y + nh / 2, y2 = q.y + nh / 2, mx = (x1 + q.x) / 2; return { a, b, el: svg('path', { d: `M${x1},${y1}C${mx},${y1} ${mx},${y2} ${q.x},${y2}` }, ge) }; });
  const box = h('div', { id: 'dag', tabindex: 0, role: 'region', 'aria-label': 'Scrollable map' }, s), out = h('p', { role: 'status', text: 'The map is wide. Scroll or swipe it sideways.' });
  const walk = (id, m, set = new Set()) => { (m[id] || []).forEach((q) => { if (!set.has(q)) { set.add(q); walk(q, m, set); } }); return set; };
  const focus = (id) => { const u = walk(id, up), d = walk(id, down), on = new Set([id, ...u, ...d]), n = ids[id]; box.classList.add('hl'); Object.entries(el).forEach(([k, g]) => g.classList.toggle('on', on.has(k))); paths.forEach((p) => p.el.classList.toggle('on', on.has(p.a) && on.has(p.b))); out.replaceChildren(h('b', { class: 'mono', text: short(n) }), ` stands on ${u.size} other${u.size === 1 ? '' : 's'}, and ${d.size} ${d.size === 1 ? 'depends' : 'depend'} on it. ${n.tests ? `${n.tests} test${n.tests === 1 ? '' : 's'} guard it.` : ''}`); clear.hidden = false; };
  nodes.forEach((n) => { const p = pos[n.id], k = KIND(n), t = short(n), g = svg('g', { class: 'dnode', transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'button', 'aria-label': `${t}, ${k}` }, gn); svg('rect', { width: nw, height: nh, rx: 3, fill: '#fff', stroke: '#111a22', 'stroke-width': 1.3 }, g); svg('rect', { width: 7, height: nh, fill: COLOR[k] }, g); svgText(g, 14, 19, t.length > 21 ? `${t.slice(0, 20)}…` : t); g.addEventListener('click', () => focus(n.id)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focus(n.id); } }); el[n.id] = g; });
  const clear = btn('Show all', () => { box.classList.remove('hl'); clear.hidden = true; out.textContent = ''; }, 'slim'); clear.hidden = true;
  const go = btn('Run dbt build', async () => { go.disabled = true; clear.click(); Object.values(el).forEach((g) => g.classList.remove('built')); for (let i = 0; i < lv.length; i++) { lv[i].forEach((n) => el[n.id].classList.add('built')); box.scrollTo({ left: i * cw * (box.scrollWidth / W) - 60, behavior: 'smooth' }); out.textContent = i ? `Wave ${i} of ${lv.length - 1}: ${lv[i].map(short).join(', ')}` : 'The raw files are already here.'; await new Promise((r) => setTimeout(r, 850)); } out.replaceChildren(h('b', { text: 'Done. All 110 steps passed: ' }), '20 models, 1 seed table, 1 setup step and 88 tests. One of those tests compares this build with the hand-written one, to the cent.'); go.disabled = false; }, 'go');
  return h('div', { class: 'panel stack' }, h('div', { class: 'row' }, go, clear), out, box, legend(Object.entries(COLOR).map(([k, c]) => [k, c])));
}
