// Be the database: read a small query, then do by hand what the computer would do.
import { h, P, btn, sql, fmt } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

export function beDatabase(lab) {
  const all = lab.orders.rows, IDS = [3006, 3004, 3007, 3009, 3010, 3019, 3022, 3023, 4190], rows = IDS.map((id) => all.find((r) => r[0] === id));
  const id = (r) => r[0], state = (r) => r[2], stars = (r) => r[6], total = (r) => r[7];
  const ROUNDS = [
    { q: 'SELECT *\nFROM orders\nWHERE stars = 1', say: 'Show me the orders that got one star.', want: rows.filter((r) => stars(r) === 1).map(id), why: 'WHERE is a filter. Every card is tested, and only the ones that pass stay.' },
    { q: "SELECT *\nFROM orders\nWHERE state = 'SP'\n  AND stars = 5", say: 'Show me the orders from São Paulo (SP) that got five stars.', want: rows.filter((r) => state(r) === 'SP' && stars(r) === 5).map(id), why: 'AND means both things must be true at the same time.' },
    { q: 'SELECT *\nFROM orders\nORDER BY total DESC\nLIMIT 3', say: 'Show me the three most expensive orders, biggest first.', ordered: true, want: [...rows].sort((a, b) => total(b) - total(a)).slice(0, 3).map(id), why: 'ORDER BY sorts the cards, DESC puts the biggest first, and LIMIT 3 stops after three.' },
    { q: 'SELECT state, count(*)\nFROM orders\nGROUP BY state', say: 'Count the orders for each state. How many lines will the answer have?', choose: [1, new Set(rows.map(state)).size, 9], want: new Set(rows.map(state)).size, why: 'GROUP BY makes one pile per state, and each pile becomes one line. Nine cards, but only four different states.' },
  ];
  return game({ id: 'sql-2', title: 'Now you be the database', how: 'You get a query and nine real orders. **Tap the cards the database would give back.** For a moment, you’re the computer.',
    start({ body, finish }) {
      let i = 0, slips = 0, hints = 0;
      const area = h('div', {}), hud = h('div', { class: 'hud' }); body.append(hud, area);
      const next = () => {
        const R = ROUNDS[i], picked = [], msg = line(), more = h('div', { style: 'margin-top:10px' });
        const show = () => hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/${ROUNDS.length}` }), 'queries'), h('span', {}, h('b', { text: slips }), slips === 1 ? 'slip' : 'slips'));
        const won = () => { area.querySelectorAll('.ocard,[data-n],.act').forEach((b) => { b.disabled = true; }); msg.set(R.why, 'good'); more.replaceChildren(btn(i < ROUNDS.length - 1 ? 'Next query' : 'Finish', () => { if (++i < ROUNDS.length) next(); else finish(slips === 0 && !hints ? 3 : slips <= 2 ? 2 : 1, slips ? `Four queries by hand, ${slips} slip${slips === 1 ? '' : 's'}` : 'Four queries by hand, no slips', 'That’s all a database does: filter, sort, make piles, count. The difference is speed. You did nine cards, it does a hundred thousand in the blink of an eye.'); }, 'go')); more.firstChild.focus({ preventScroll: true }); };
        const cards = rows.map((r) => { const n = h('span', { class: 'n' }), b = h('button', { type: 'button', class: 'ocard', 'data-id': r[0], 'aria-pressed': 'false', onclick: () => { const k = picked.indexOf(r[0]); if (k >= 0) picked.splice(k, 1); else picked.push(r[0]); paint(); } }, n, h('b', { text: r[0] }), h('span', { text: `state ${r[2]}` }), h('span', { 'aria-label': `${r[6]} stars`, text: `${'★'.repeat(r[6])}${'☆'.repeat(5 - r[6])}` }), h('span', { text: `R$ ${fmt.int(total(r))}` })); b.n = n; if (R.choose) b.disabled = true; return b; });
        const paint = () => cards.forEach((b) => { const k = picked.indexOf(Number(b.dataset.id)); b.setAttribute('aria-pressed', String(k >= 0)); b.n.textContent = R.ordered && k >= 0 ? k + 1 : ''; });
        const check = btn('That’s my answer', () => {
          const ok = R.ordered ? picked.join() === R.want.join() : picked.length === R.want.length && R.want.every((x) => picked.includes(x));
          if (ok) return won();
          slips++; show(); shake(area.querySelector('.ocards')); const extra = picked.filter((x) => !R.want.includes(x)).length, miss = R.want.filter((x) => !picked.includes(x)).length;
          msg.set(extra ? `${extra} card${extra === 1 ? '' : 's'} shouldn’t be there. Read the query again.` : miss ? `${miss} still missing.` : 'The right cards, in the wrong order. Biggest first.', 'bad');
        }, 'go act');
        const hint = btn('Say it in English', () => { hints++; hint.disabled = true; hint.replaceWith(h('p', { style: 'font-weight:600', text: `“${R.say}”` })); }, 'slim');
        const act = R.choose ? h('div', { class: 'row' }, R.choose.map((n) => { const b = btn(`${n} line${n === 1 ? '' : 's'}`, () => { if (n === R.want) return won(); slips++; show(); shake(b); b.disabled = true; msg.set('Count how many different states you see on the cards.', 'bad'); }); b.dataset.n = n; return b; })) : check;
        area.replaceChildren(h('div', { class: 'two', style: 'margin-bottom:14px' }, sql(R.q), h('div', { class: 'stack' }, i === 3 ? h('p', { style: 'font-weight:600', text: `“${R.say}”` }) : hint, P(R.ordered ? 'Tap three cards **in the right order**.' : R.choose ? 'Pick a number below.' : 'Tap every card that belongs.', 'small muted'))), h('div', { class: 'ocards' }, cards), msg.el, act, more);
        show();
      };
      next();
    } });
}
