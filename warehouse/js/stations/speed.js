// Express lane: search a wall of boxes by hand, then follow three signs.
import { highLow } from '../games/highlow.js';
import { h, P, block, btn, sql, shuffle, fmt } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';
const WHO = 9460, WALL = 24;

export async function build(root, ctx) {
  const [site, play] = await Promise.all([ctx.site(), ctx.play()]);
  root.append(h('section', { class: 'block' }, game({ id: 'speed', title: `Find customer ${WHO}`, how: `Somewhere in these ${WALL} boxes are the parcels of customer **${WHO}**. Tap a box to look inside. Press the button when you’re sure you have **all of them**.`,
    start({ body, finish }) { byHand(body, (o, miss) => bySign(body, finish, o, miss)); } })));
  root.append(h('section', { class: 'block' }, highLow()));
  const box = h('div', { class: 'stage', style: 'height:540px' }, h('div', { class: 'hint', text: 'Drag to turn' })), panel = h('div', { class: 'panel stack' });
  root.append(block('The same race on the real table', 'Every little block is one [[page]] of the orders table, with about 47 orders on it. **Run the query both ways** and count the blocks it touches.', h('div', { class: 'two wide' }, box, panel)));
  (await import('../scenes/pages.js')).pages(box, panel, site, play.heavy_customer);
  const v = (e, k) => Number(site.perf.find((p) => p.experiment.startsWith(e) && p.variant.startsWith(k)).median_ms), CARD = (t, x, a, b, why) => h('div', {}, h('h3', { text: t }), h('span', { class: 'x', text: x }), h('p', { class: 'small', text: `${a} → ${b}` }), P(why, 'small muted'));
  root.append(block('Four more ways to be fast', 'All measured in this project, before and after. “ms” means thousandths of a second.', h('div', { class: 'ba' },
    CARD('Save the answer', `${fmt.int(v('03 seller scorecard d', 'A') / v('03 seller scorecard d', 'B'))}× faster`, `${v('03 seller scorecard d', 'A').toFixed(0)} ms`, `${v('03 seller scorecard d', 'B').toFixed(2)} ms`, 'The seller report was worked out again for every visitor. Now it’s stored, and refreshed after each load.'),
    CARD('Split by month', `${(v('04', 'A') / v('04', 'B')).toFixed(0)}× faster`, `${v('04', 'A').toFixed(1)} ms`, `${v('04', 'B').toFixed(1)} ms`, 'One drawer per month. Asking about March opens only the March drawer.'),
    CARD('Look back, don’t start over', `${(v('02', 'B') / v('02', 'C')).toFixed(1)}× faster`, `${v('02', 'B').toFixed(0)} ms`, `${v('02', 'C').toFixed(0)} ms`, '“How long since the previous order?” One pass that remembers the last row, instead of a new search per order.'),
    CARD('And what it costs', `${(v('05', 'B') / v('05', 'A')).toFixed(0)}× slower`, `${v('05', 'A').toFixed(0)} ms`, `${v('05', 'B').toFixed(0)} ms`, 'Loading 112,650 rows into a table with four indexes. Every signpost has to be kept up to date.'))));
  root.append(block('One line does it', '', h('div', { class: 'panel two' }, sql('CREATE INDEX ON fact_orders (customer_key);\n\n-- then ask the database how it plans to work\nEXPLAIN ANALYZE\nSELECT * FROM fact_orders\nWHERE customer_key = 9460;'), h('div', { class: 'stack' }, P('Your query doesn’t change at all. The database notices the index and uses it by itself.'), P('`EXPLAIN ANALYZE` shows the plan and the time it took. That’s how every number on this page was measured: look first, then fix, then look again.')))));
}

function byHand(body, done) {
  const nums = Array.from({ length: WALL - 2 }, () => { let n; do n = 1 + Math.floor(Math.random() * 96000); while (n === WHO); return n; }), deck = shuffle([...nums, WHO, WHO]); let opened = 0, got = 0; const msg = line(), cnt = h('b', { text: 0 }), g = h('b', { text: 0 });
  const wall = h('div', { class: 'wall' }, deck.map((n, i) => { const b = h('button', { type: 'button', class: 'crate', 'aria-label': `Box ${i + 1}, closed`, onclick: () => { if (b.classList.contains('open') || end.disabled) return; look(b, n); } }); b.n = n; return b; }));
  const look = (b, n) => { opened++; cnt.textContent = opened; b.classList.add('open'); b.textContent = n; b.setAttribute('aria-label', `customer ${n}`); if (n === WHO) { got++; g.textContent = got; b.classList.add('hit'); msg.set(got === 1 ? 'Found one! Is it the only one?' : 'Another one. Any more?', 'good'); } if (opened === 8) rest.hidden = false; };
  const rest = btn('Open the rest for me', async () => { rest.disabled = true; for (const b of wall.children) if (!b.classList.contains('open')) { look(b, b.n); await new Promise((r) => setTimeout(r, 70)); } }, 'slim'); rest.hidden = true;
  const end = btn('I have them all', () => { end.disabled = rest.disabled = true; const miss = 2 - got; msg.set(miss ? `You missed ${miss}. The only way to be sure was to open every box.` : opened < WALL ? `Both found after ${opened} boxes. But you were guessing: the others could have held a third.` : 'Both found, and you had to open every single box to be sure.', miss ? 'bad' : 'good'); wall.querySelectorAll('.crate').forEach((b) => { if (b.n === WHO) { b.classList.add('open', 'hit'); b.textContent = WHO; } }); more.replaceChildren(btn('Now try it with signs', () => done(opened, miss), 'go')); });
  const more = h('div', { style: 'margin-top:10px' });
  body.append(h('div', { class: 'hud' }, h('span', {}, cnt, 'opened'), h('span', {}, g, 'found')), wall, msg.el, h('div', { class: 'row', style: 'margin-top:8px' }, end, rest), more);
}
function bySign(body, finish, opened, miss) {
  const LV = [['Customers are in order now. Which way?', [['1 to 32,000', 1], ['32,001 to 64,000', 0], ['64,001 to 96,096', 0]]], ['And now?', [['1 to 8,000', 0], ['8,001 to 16,000', 1], ['16,001 to 32,000', 0]]], ['Last sign. It says which page to open.', [['9458 → page 12', 0], ['9459 → page 1871', 0], ['9460 → pages 1165, 1166', 1], ['9461 → page 604', 0]]]];
  let k = 0, taps = 0; const msg = line(), n = h('b', { text: 0 }), q = h('h3', {}), signs = h('div', { class: 'signs' });
  const next = () => { q.textContent = LV[k][0]; signs.replaceChildren(...LV[k][1].map(([t, ok]) => btn(t, (e) => { n.textContent = ++taps; if (!ok) { shake(e.currentTarget); e.currentTarget.disabled = true; msg.set(`${WHO} isn’t in there.`, 'bad'); return; } msg.set(''); if (++k < 3) next(); else { signs.replaceChildren(); q.textContent = `Straight to the right boxes.`; const slips = taps - 3; finish(slips || miss ? (slips > 1 ? 1 : 2) : 3, `${opened} boxes by hand. ${taps} signs.`, `${miss ? 'And by hand you missed one. ' : ''}With signs you know there isn’t another, because everything for ${WHO} stands together. That’s an [[index]]. With ten times the customers you’d need about one more sign, not ten times the boxes.`); } }))); };
  body.replaceChildren(h('div', { class: 'hud' }, h('span', {}, n, 'signs read')), q, h('div', { style: 'height:10px' }), signs, msg.el); next(); body.scrollIntoView({ block: 'nearest' });
}
