// Try to break in: play a nosy seller, and predict what the database gives you. Results are the project's own tests.
import { h, P, btn, sql, fmt } from '../lib/ui.js';
import { game, line } from '../lib/game.js';

const TRIES = (own) => [
  ['Ask for everything', 'SELECT * FROM seller_sales', 1, `${own} rows. You asked for everything, and got only your own. The database never mentions that there was more.`],
  ['Ask for a rival’s sales', "SELECT * FROM seller_sales\nWHERE seller_id = 'my rival'", 2, '0 rows. The lock hides their rows first, and then looks for your rival in what’s left. There’s nobody there.'],
  ['Log out, then ask', '-- nobody is logged in\nSELECT * FROM seller_sales', 2, '0 rows. If the database doesn’t know who’s asking, it shows nothing. A mistake keeps the door shut.'],
  ['Go around: open the raw files', 'SELECT * FROM raw.orders', 2, 'Permission denied. The sellers’ app has no key to that room at all.'],
  ['Read the company’s reports', 'SELECT * FROM monthly_report', 2, 'Permission denied. That key belongs to the analyst.'],
];
export function breakIn({ seller_rows, total_rows }) {
  return game({ id: 'lock-2', title: 'Try to break in', how: 'You’re a seller, and you’d love to see what your rivals earn. Try five tricks. Before each one, **guess what the database will show you**.',
    start({ body, finish }) {
      const T = TRIES(fmt.int(seller_rows)); let i = 0, right = 0; const hud = h('div', { class: 'hud' }), area = h('div', { class: 'stack' }); body.append(hud, area); hud.hidden = true;
      const open = btn('SELECT * FROM seller_sales', () => { open.disabled = true; area.append(h('div', { class: 'vault open' }, h('b', { text: `${fmt.int(total_rows)} rows` }), 'Everyone’s sales. Yours, and all your rivals’.'), h('p', { text: 'That was easy, and that’s the problem. Now the owner switches on the lock.' }), btn('Switch on the lock', () => { hud.hidden = false; next(); }, 'go')); }, 'go');
      area.append(h('h3', { text: 'First, without a lock' }), P('Nobody has protected the table yet. Ask for the sales:'), open); open.style.fontFamily = 'var(--mono)'; open.style.alignSelf = 'flex-start';
      const show = () => hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/${T.length}` }), 'tricks'), h('span', {}, h('b', { text: right }), 'guessed right'));
      const next = () => {
        const [name, q, want, why] = T[i], msg = line(), more = h('div', {}), door = h('div', { class: 'vault' }, h('b', { text: '?' }), 'What will you see?'); show();
        const bs = [['Everyone’s sales', 0], ['Only my own', 1], ['Nothing', 2]].map(([t, v]) => btn(t, () => { const ok = v === want; right += ok; show(); bs.forEach((b) => { b.disabled = true; }); door.className = `vault ${want === 1 ? 'own' : 'shut'}`; door.replaceChildren(h('b', { text: want === 1 ? `${fmt.int(seller_rows)} rows` : i < 3 ? '0 rows' : 'Denied' }), want === 1 ? 'Only your own sales' : 'Nothing to see'); msg.set(`${ok ? 'Right.' : 'Not this time.'} ${why.replace(/^[^.]*\. /, '')}`, ok ? 'good' : 'bad'); more.replaceChildren(btn(i < T.length - 1 ? 'Next trick' : 'Give up', () => { if (++i < T.length) next(); else finish(right === 5 ? 3 : right >= 3 ? 2 : 1, 'Five tricks, and not one rival’s sale', `You guessed ${right} of 5. The lock is on the table itself, so it doesn’t matter which app you use or how you ask. The project replays tricks like these as tests, to be sure the lock still holds.`); }, 'go')); more.firstChild.focus({ preventScroll: true }); }));
        area.replaceChildren(h('h3', { text: name }), h('div', { class: 'two' }, sql(q), door), h('div', { class: 'thirds' }, bs), msg.el, more);
      };
    } });
}
