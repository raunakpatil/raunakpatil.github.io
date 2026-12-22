// Follow the damage: one table breaks; which others are now wrong? Arrows are real ones from the project's map.
import { h, btn, svg, svgText } from '../lib/ui.js';
import { game, line } from '../lib/game.js';

const NODES = { prod: ['Clean products', 0, 0], rev: ['Clean reviews', 1, 0], pay: ['Clean payments', 2, 0], dprod: ['Product shelf', 0, 1], ord: ['Order shelf', 1, 1], item: ['Item shelf', 0, 2], fpay: ['Payment shelf', 2, 2], sell: ['Seller report', 0.5, 3], month: ['Monthly report', 1.6, 3] };
const EDGES = [['prod', 'dprod'], ['pay', 'ord'], ['rev', 'ord'], ['pay', 'fpay'], ['dprod', 'item'], ['ord', 'item'], ['ord', 'fpay'], ['ord', 'month'], ['ord', 'sell'], ['item', 'sell']];
const ROUNDS = [['prod', 'A new product file arrived with every weight missing.'], ['ord', 'Someone changed how the order shelf adds up totals, and got it wrong.'], ['pay', 'The payments file was cut off halfway.']];
const COLOR = ['#00a383', '#6a4ce2', '#6a4ce2', '#f47230'];
const down = (id, set = new Set()) => { EDGES.filter(([a]) => a === id).forEach(([, b]) => { if (!set.has(b)) { set.add(b); down(b, set); } }); return set; };

export function damage() {
  return game({ id: 'dbt-2', title: 'Follow the damage', how: 'One table breaks. Everything made from it is now wrong too, and so is everything made from **that**. Follow the arrows down and **tap every table you can’t trust any more**.',
    start({ body, finish }) {
      let i = 0, slips = 0; const hud = h('div', { class: 'hud' }), q = h('h3', { style: 'margin-bottom:8px' }), msg = line(), act = h('div', { class: 'row', style: 'margin-top:8px' }), map = h('div', { class: 'dmap' });
      body.append(hud, q, map, msg.el, act);
      const next = () => {
        const [broken, story] = ROUNDS[i], want = down(broken), picked = new Set(), W = 390, bw = 118, bh = 46, el = {};
        const pos = (k) => { const [, c, r] = NODES[k]; return [6 + c * 130, 8 + r * 92]; };
        const s = svg('svg', { viewBox: `0 0 ${W} 338`, role: 'group', 'aria-label': 'Nine tables and the arrows between them' }), lines = EDGES.map(([a, b]) => { const [x, y] = pos(a), [u, v] = pos(b), x1 = x + bw / 2, y1 = y + bh, x2 = u + bw / 2, my = (y1 + v) / 2; return { a, b, el: svg('path', { d: `M${x1},${y1}C${x1},${my} ${x2},${my} ${x2},${v - 7}`, fill: 'none', stroke: '#8a979e', 'stroke-width': 2.4 }, s), tip: svg('path', { d: `M${x2 - 6},${v - 10}h12l-6,9z`, fill: '#8a979e' }, s) }; });
        const show = () => hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/${ROUNDS.length}` }), 'accidents'), h('span', {}, h('b', { text: slips }), slips === 1 ? 'slip' : 'slips'));
        const paint = (over) => Object.entries(el).forEach(([k, g]) => { const bad = k === broken || (over ? want.has(k) : picked.has(k)); g.firstChild.setAttribute('fill', k === broken ? '#c22a2b' : over && bad ? '#f6bcbc' : bad ? '#ffc517' : over ? '#dff3e2' : '#fff'); g.setAttribute('aria-pressed', String(bad)); });
        Object.entries(NODES).forEach(([k, [name, , r]]) => { const [x, y] = pos(k), g = svg('g', { transform: `translate(${x},${y})`, class: 'dn', tabindex: k === broken ? -1 : 0, role: 'button', 'data-k': k, 'aria-label': `${name}${k === broken ? ', broken' : ''}` }, s); svg('rect', { width: bw, height: bh, rx: 4, stroke: '#111a22', 'stroke-width': 2 }, g); svg('rect', { width: bw, height: 6, fill: COLOR[r], rx: 2 }, g); svgText(g, bw / 2, 31, name, { 'text-anchor': 'middle', 'font-weight': 600, 'font-size': 14.5, fill: k === broken ? '#fff' : '#111a22' }); const t = () => { if (k === broken || check.disabled) return; picked.has(k) ? picked.delete(k) : picked.add(k); paint(); }; g.addEventListener('click', t); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } }); el[k] = g; });
        const check = btn('These are all wrong now', () => {
          const extra = [...picked].filter((k) => !want.has(k)), miss = [...want].filter((k) => !picked.has(k));
          if (extra.length || miss.length) { slips++; show(); msg.set(extra.length ? `${NODES[extra[0]][0]} is fine. No arrow leads there from the broken one.` : `${miss.length} more ${miss.length === 1 ? 'is' : 'are'} wrong. Did you follow the arrows all the way down?`, 'bad'); return; }
          check.disabled = true; paint(true); lines.forEach((l) => { const on = (l.a === broken || want.has(l.a)) && want.has(l.b); if (on) { l.el.setAttribute('stroke', '#c22a2b'); l.el.setAttribute('stroke-width', 4); l.tip.setAttribute('fill', '#c22a2b'); } });
          msg.set(`Right. One accident, ${want.size} more tables wrong. The green ones are safe.`, 'good'); const go = btn(i < 2 ? 'Next accident' : 'Finish', () => { if (++i < 3) next(); else finish(slips === 0 ? 3 : slips <= 2 ? 2 : 1, slips ? `Three accidents traced, ${slips} slip${slips === 1 ? '' : 's'}` : 'Three accidents traced, no slips', 'dbt knows these arrows by heart. When a test fails it stops everything below the broken table, so the reports keep yesterday’s right numbers instead of showing today’s wrong ones.'); }, 'go'); act.append(go); go.focus({ preventScroll: true });
        }, 'go');
        q.textContent = story; map.replaceChildren(s); act.replaceChildren(check); msg.set('Red is broken. Tap what it ruins.'); show(); paint();
      };
      next();
    } });
}
