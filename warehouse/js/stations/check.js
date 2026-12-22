// Inspection: be the inspector, then see how a query does the same job on a hundred thousand rows.
import { rush } from '../games/rush.js';
import { h, P, block, btn, table, sql, shuffle, fmt } from '../lib/ui.js';
import { game, line } from '../lib/game.js';

// Every ticket is a real row. "n" is how many rows in the whole file have the same fault.
const TICKETS = [
  { what: 'An order', d: { bought: '2018-08-16 13:50', shipped: '2018-08-16 13:27', delivered: '2018-08-24 14:58' }, bad: 1, why: 'Shipped 23 minutes before it was bought. Somebody’s clock is wrong.', id: 'K01', n: 166 },
  { what: 'An order', d: { bought: '2017-12-08', promised: '2018-01-11', delivered: '2018-01-31', stars: '1' }, bad: 0, why: 'This is our order. Being late is bad news, but it isn’t bad data. It really happened, so it stays.' },
  { what: 'A product', d: { category: 'cama_mesa_banho (bed & bath)', weight: '0 g', length: '30 cm' }, bad: 1, why: 'Nothing weighs nothing. The real weight is unknown.', id: 'V13', n: 4 },
  { what: 'An item', d: { product: 'bed & bath', price: 'R$ 195.00', delivery_fee: 'R$ 0.00' }, bad: 0, why: 'Free delivery. A zero can be perfectly true, so you have to ask what it means before calling it a mistake.', id: 'V12', n: 383 },
  { what: 'A seller', d: { city: 'vendas@creditparts.com.br', state: 'PR', zip_code: '87025' }, bad: 1, why: 'That’s an email address. And this is the seller of our late order.', id: 'K09', n: 24 },
  { what: 'An order', d: { shipped: '2017-07-14 12:41', delivered: '2017-07-12 20:49' }, bad: 1, why: 'It arrived two days before it left.', id: 'K03', n: 23 },
  { what: 'An order', d: { status: 'canceled', bought: '2018-07-12', delivered: 'NULL' }, bad: 0, why: 'A cancelled order never arrives. Here “unknown” is exactly what you’d expect.' },
  { what: 'An order', d: { status: 'delivered', bought: '2017-11-28', delivered: 'NULL' }, bad: 1, why: 'It says delivered, but nobody wrote down when. It can’t be used to measure delivery times.', id: 'C02', n: 8 },
  { what: 'An item', d: { bought: '2017-03-14', seller_must_ship_by: '2020-02-03' }, bad: 1, why: 'Almost three years to post a parcel. More likely a slip in the seller’s system.', id: 'V15', n: 12 },
  { what: 'An item', d: { product: 'household goods', price: 'R$ 6,735.00', delivery_fee: 'R$ 194.31' }, bad: 0, why: 'The dearest item in the whole file, and it’s real. Unusual isn’t the same as wrong.' },
];
export async function build(root, ctx) {
  const site = await ctx.site();
  root.append(h('section', { class: 'block' }, game({ id: 'check', title: 'You’re the inspector', how: 'Ten real records come down the belt. For each one: **could this be true?** Strange is allowed. Impossible isn’t.',
    start({ body, finish }) {
      const deck = shuffle(TICKETS); let i = 0, right = 0;
      const hud = h('div', { class: 'hud' }), belt = h('div', { class: 'belt' }), act = h('div', {}), msg = line(), more = h('div', {}); body.append(hud, belt, act, msg.el, more);
      const next = () => {
        const t = deck[i]; hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/${deck.length}` }), 'records'), h('span', {}, h('b', { text: right }), 'right'));
        belt.replaceChildren(h('div', { class: 'ticket' }, h('h3', { text: t.what }), h('dl', {}, Object.entries(t.d).map(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })])))); msg.set(''); more.replaceChildren();
        const say = (bad) => {
          const ok = bad === !!t.bad; right += ok; act.querySelectorAll('button').forEach((b) => { b.disabled = true; });
          belt.firstChild.style.borderColor = t.bad ? 'var(--bad)' : 'var(--good)'; belt.firstChild.style.background = t.bad ? 'var(--bad-bg)' : 'var(--good-bg)';
          msg.set(`${ok ? 'Right.' : 'Look again.'} ${t.why}`, ok ? 'good' : 'bad');
          hud.lastChild.firstChild.textContent = right;
          more.replaceChildren(t.id && t.bad ? h('p', { class: 'small muted', style: 'margin-top:6px', text: `Check ${t.id} finds every one of these: ${fmt.int(t.n)} in the whole file.` }) : '', h('div', { style: 'margin-top:12px' }, btn(i < deck.length - 1 ? 'Next record' : 'See my score', () => { if (++i < deck.length) next(); else finish(right >= 9 ? 3 : right >= 7 ? 2 : 1, `${right} of 10 judged correctly`, 'Every rule you just used, like “shipped can’t come before bought”, can be written as a query. You did ten records. The queries do 1.55 million, every time the data is loaded, and never get bored.'); }, 'go')));
          more.querySelector('button').focus({ preventScroll: true });
        };
        act.replaceChildren(h('div', { class: 'choice' }, btn('Could be true', () => say(false)), btn('Impossible', () => say(true))));
      };
      next();
    } })));

  root.append(block('How a check works', 'A [[check]] is a normal query, but it asks for the rows that **break** a rule. If nothing comes back, everything is fine. Pick a rule and run it.', oneCheck()));
  root.append(h('section', { class: 'block' }, rush()));
  const box = h('div', { class: 'stage', style: 'height:520px' }, h('div', { class: 'hint', text: 'Drag to turn' })), panel = h('div', { class: 'panel stack' });
  root.append(block('All 80 checks in this project', 'Each tile is one rule, tested on the real data. Green is fine. **The taller the tile, the more bad rows it found.**', h('div', { class: 'two wide' }, box, panel)));
  (await import('../scenes/tiles.js')).tiles(box, panel, site.dq);
}

function oneCheck() {
  const rows = [['3001', '09-02 10:15', '09-04 08:30'], ['3002', '09-02 11:40', '09-03 17:05'], ['b9afd', '08-16 13:50', '08-16 13:27'], ['3004', '09-03 09:00', '09-05 12:20'], ['ad133', '06-15 15:41', '06-15 14:52']];
  const RULES = { 'Shipped before it was bought': ['SELECT order_id, bought, shipped\nFROM orders\nWHERE shipped < bought', (r) => r[2] < r[1]], 'The same order twice': ['SELECT order_id, count(*)\nFROM orders\nGROUP BY order_id\nHAVING count(*) > 1', () => false], 'No shipping date at all': ['SELECT order_id\nFROM orders\nWHERE shipped IS NULL', () => false] };
  const left = h('div', {}), right = h('div', { class: 'stack' }), msg = line(); let cur = Object.keys(RULES)[0];
  const draw = (ran) => { const [q, hit] = RULES[cur], bad = rows.filter(hit); left.replaceChildren(table(['order', 'bought', 'shipped'], rows, { color: 'var(--raw)', hot: (r) => ran && hit(r) })); right.replaceChildren(sql(q), btn('Run the check', () => { draw(true); msg.set(bad.length ? `${bad.length} rows came back. These need fixing.` : 'Zero rows came back. This rule holds.', bad.length ? 'bad' : 'good'); }, 'go'), msg.el); };
  const bs = Object.keys(RULES).map((k) => btn(k, () => { cur = k; bs.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === k))); msg.set(''); draw(false); }, 'slim')); bs[0].setAttribute('aria-pressed', 'true'); draw(false);
  return h('div', { class: 'panel stack' }, h('div', { class: 'row' }, bs), h('div', { class: 'two' }, left, right));
}
