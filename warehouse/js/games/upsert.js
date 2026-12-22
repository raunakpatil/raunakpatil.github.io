// New or known? Do one night's work by hand: update the row that's there, or add a new one.
import { h, P, btn } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

// Real orders and dates: the night of 12 January 2018, from the practice table.
const START = [[4190, 'waiting at the seller'], [3995, 'on its way'], [4114, 'on its way']];
const NEWS = [
  [3995, 'delivered', 'Known order, new status. One line before, one line after.'],
  [3167, 'just bought', 'Never seen before, so it gets its own line.'],
  [4190, 'on its way', 'Our order! The seller finally posted it, a day after it was promised to arrive.'],
  [3178, 'just bought', 'Another new one.'],
  [4114, 'delivered', 'Known order. Its line changes, the count doesn’t.'],
  [3167, 'just bought', 'The same message came twice. It happens all the time. The order is already there, so nothing is added.'],
];
export function upsertGame() {
  return game({ id: 'daily-2', title: 'New or known?', how: 'It’s the night of 12 January 2018 and messages keep coming in. For each one: **tap the order’s line to update it, or add a new line** if the order isn’t in the table yet.',
    start({ body, finish }) {
      const rows = START.map(([id, st]) => ({ id, st })); let i = 0, slips = 0;
      const hud = h('div', { class: 'hud' }), card = h('div', { style: 'min-height:92px' }), list = h('div', { class: 'urows' }), msg = line(), more = h('div', { style: 'margin-top:8px' });
      const add = btn('Add a new line', () => answer(null));
      const show = () => hud.replaceChildren(h('span', {}, h('b', { text: `${Math.min(i + 1, NEWS.length)}/${NEWS.length}` }), 'messages'), h('span', {}, h('b', { text: rows.length }), 'orders in the table'), h('span', {}, h('b', { text: slips }), slips === 1 ? 'slip' : 'slips'));
      const paint = (hot) => { list.replaceChildren(...rows.map((r) => h('button', { type: 'button', class: `urow${r.id === hot ? ' hot' : ''}`, 'data-id': r.id, onclick: () => answer(r.id) }, h('b', { text: r.id }), h('span', { text: r.st })))); };
      const lock = (v) => { add.disabled = v; list.querySelectorAll('button').forEach((b) => { b.disabled = v; }); };
      function answer(id) {
        const [n, st, why] = NEWS[i], known = rows.find((r) => r.id === n);
        if (known ? id !== n : id !== null) { slips++; show(); shake(id ? list.querySelector(`[data-id="${id}"]`) : add); msg.set(known ? (id === null ? `Order ${n} is already in the table. Add it again and it counts twice.` : `That’s order ${id}. The message is about ${n}.`) : `Order ${n} isn’t in the table yet. Don’t overwrite somebody else’s line.`, 'bad'); return; }
        if (known) known.st = st; else rows.push({ id: n, st }); paint(n); show(); lock(true); msg.set(why, 'good');
        more.replaceChildren(btn(i < NEWS.length - 1 ? 'Next message' : 'Good morning', () => { if (++i < NEWS.length) next(); else finish(slips === 0 ? 3 : slips <= 2 ? 2 : 1, 'Six messages, five orders, nothing counted twice', 'You just did an [[upsert]]: **up**date the line if it exists, in**sert** it if it doesn’t. Even the message that came twice did no harm. That’s why the nightly job can always be run again.'); }, 'go')); more.firstChild.focus({ preventScroll: true });
      }
      const next = () => { const [n, st] = NEWS[i]; card.replaceChildren(h('div', { class: 'card-now' }, h('b', { text: `Order ${n}` }), st)); msg.set(''); more.replaceChildren(); paint(); lock(false); show(); };
      body.append(hud, h('div', { class: 'two' }, card, h('div', {}, P('**The table**'), list, h('div', { style: 'margin-top:8px' }, add))), msg.el, more); next();
    } });
}
