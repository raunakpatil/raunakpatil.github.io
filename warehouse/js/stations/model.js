// Shelves: sort facts from dimensions, catch the double count, and walk the star schema.
import { mixer } from '../games/mixer.js';
import { h, P, block, btn, table, sql, shuffle, fmt } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

const CARDS = [
  ['R$ 172.50', 'price', 1, 'Add up prices and you get sales.'],
  ['Trancoso', 'customer’s city', 0, 'You can’t add cities. You group by them: sales per city.'],
  ['87025', 'seller’s zip code', 0, 'It looks like a number, but what would two zip codes added together mean? It’s a label.'],
  ['20', 'days late', 1, 'Average it and you know how late the shop runs.'],
  ['computers', 'product category', 0, 'A word that splits a total into pieces.'],
  ['Friday', 'day it was bought', 0, 'It describes when. Now you can compare Fridays with Mondays.'],
  ['R$ 38.76', 'delivery fee', 1, 'Money adds up, so it’s a fact.'],
  ['1', 'review stars', 1, 'You average stars. This one number is what the whole project is about.'],
  ['Paraná', 'seller’s state', 0, 'You filter and group by it.'],
  ['4190', 'order number', 0, 'Another number you’d never add up. It’s a name tag that happens to be made of digits.'],
];
export async function build(root, ctx) {
  const [site, play] = await Promise.all([ctx.site(), ctx.play()]);
  root.append(h('section', { class: 'block' }, game({ id: 'model', title: 'Which shelf?', how: 'Ten pieces of order 4190. Ask one question: **would you ever add these up, or average them?** Watch out, two of them are dressed up as numbers.',
    start({ body, finish }) {
      const deck = shuffle(CARDS); let i = 0, right = 0;
      const hud = h('div', { class: 'hud' }), now = h('div', { style: 'min-height:104px' }), msg = line(), more = h('div', { style: 'margin-top:8px' });
      const bins = [['Yes: a fact', 'Numbers you add up or average', 1], ['No: a dimension', 'Words that describe', 0]].map(([t, d, v]) => { const inside = h('div', { class: 'in' }), b = h('button', { type: 'button', class: 'bin', onclick: () => put(v) }, h('strong', { text: t }), h('span', { class: 'small', text: d }), inside); b.inside = inside; b.v = v; return b; });
      const put = (v) => { const [val, , want, why] = deck[i], ok = v === want; right += ok; bins.forEach((b) => { b.disabled = true; }); const home = bins.find((b) => b.v === want); home.inside.append(h('span', { text: val })); if (!ok) shake(now); msg.set(`${ok ? 'Right.' : 'Other shelf.'} ${why}`, ok ? 'good' : 'bad'); show(); more.replaceChildren(btn(i < 9 ? 'Next piece' : 'Finish', () => { if (++i < deck.length) next(); else finish(right >= 9 ? 3 : right >= 7 ? 2 : 1, `${right} of 10 on the right shelf`, 'Facts are measured, dimensions describe. Almost every business question is one of each: **average stars** (fact) **by state** (dimension).'); }, 'go')); more.firstChild.focus({ preventScroll: true }); };
      const show = () => hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/10` }), 'pieces'), h('span', {}, h('b', { text: right }), 'right'));
      const next = () => { show(); now.replaceChildren(h('div', { class: 'card-now' }, h('b', { text: deck[i][0] }), deck[i][1])); msg.set(''); more.replaceChildren(); bins.forEach((b) => { b.disabled = false; }); };
      body.append(hud, now, h('div', { class: 'bins' }, bins), msg.el, more); next();
    } })));

  const box = h('div', { class: 'stage', style: 'height:560px' }, h('div', { class: 'hint', text: 'Drag to turn, tap a shelf' })), panel = h('div', { class: 'panel stack' });
  root.append(block('The shelves', 'Dark shelves hold numbers, light shelves hold words. Lines show which ones belong together. It looks a bit like a star, so people call it a [[star schema]].', h('div', { class: 'two wide' }, box, panel)));
  (await import('../scenes/star.js')).star(box, panel, site.warehouse, play.story);
  root.append(block('Mix your own question', 'Now see why two kinds of shelf are so handy. **Pick a number, then pick a word**, and you have a question with an answer.', mixer(play.mixer)));
  root.append(h('section', { class: 'block' }, doubled(play.fanout)));
  root.append(block('How the project avoids it', 'Add things up **first**, so each order has just one row on each side. Then join.', h('div', { class: 'panel two' }, sql('WITH items AS (\n  SELECT order_id, sum(price + freight_value) AS total\n  FROM order_items GROUP BY order_id     -- one row per order\n), paid AS (\n  SELECT order_id, sum(payment_value) AS total\n  FROM payments GROUP BY order_id        -- one row per order\n)\nSELECT * FROM items JOIN paid USING (order_id)'), h('div', { class: 'stack' }, P('What one row stands for is called the [[grain]] of a table. **Say it out loud before you join**: “one row is one item”, “one row is one payment”.'), P('If both sides can have several rows for the same order, they’ll multiply. Add up first, then join.'), P('Done carelessly on the whole shop, this one mistake invents **R$ 723,000** of sales.')))));
}

function doubled(f) {
  const it = f.items.map((x) => x.value), pay = f.payments.map((x) => x.value), sum = (a) => a.reduce((x, y) => x + y, 0), true_ = sum(it);
  return game({ id: 'model-2', title: 'Spot the money that isn’t there', how: `A real order: two items, paid in two parts. It’s worth **${fmt.money(true_)}**. Someone joined the two tables and added up the items. What did they get?`,
    start({ body, finish }) {
      const opts = shuffle([['The right total', true_, 0], ['Twice as much', sum(it) * 2, 1], ['Half as much', true_ / 2, 0]]), msg = line(); let wrong = 0;
      const res = h('div', { style: 'margin-top:14px' }), bs = opts.map(([t, v, ok]) => btn(`${t}: ${fmt.money(v)}`, (e) => { if (!ok) { wrong++; e.currentTarget.disabled = true; msg.set(v === true_ ? 'That’s what they hoped for. Think: each item gets matched with **each** payment.'.replace(/\*/g, '') : 'Joining can’t lose rows here. Every item finds a match, in fact it finds more than one.', 'bad'); return; }
        bs.forEach((b) => { b.disabled = true; }); msg.set('Yes. Two items × two payments = four rows, so every item is in there twice.', 'good');
        const rows = it.flatMap((a, i) => pay.map((p, j) => [`item ${i + 1}`, a, `part ${j + 1}`, p]));
        res.replaceChildren(table(['item', 'worth', 'part', 'paid'], rows, { color: 'var(--bad)', hot: (r) => r[2] === 'part 2' }), h('p', { class: 'small muted', style: 'margin:8px 0 12px', text: 'The yellow rows shouldn’t exist. They’re the same items again.' }), btn('What does this cost the shop?', () => finish(3 - Math.min(2, wrong), 'R$ 723,000 of imaginary sales', 'On all 99,441 orders, the same slip turns R$ 15.84M into R$ 16.57M. The query runs, nothing turns red, and the number looks believable. That’s what makes it dangerous.'), 'go')); }));
      body.append(h('div', { class: 'pairs' }, table(['item', 'worth'], it.map((v, i) => [`item ${i + 1}`, v]), { color: 'var(--warehouse)' }), table(['part', 'paid'], pay.map((v, i) => [`part ${i + 1}`, v]), { color: 'var(--warehouse)' })), h('div', { class: 'row', style: 'margin-top:14px' }, bs), msg.el, res);
    } });
}
