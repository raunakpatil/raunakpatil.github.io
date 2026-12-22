// Question desk: guess the curve by drawing it, then see the real one.
import { promise } from '../games/promise.js';
import { arena } from '../games/arena.js';
import { h, P, block, btn, sql, svg, svgText, fmt, table, legend, showTip, hideTip } from '../lib/ui.js';
import { game, line } from '../lib/game.js';

export async function build(root, ctx) {
  const [site, play] = await Promise.all([ctx.site(), ctx.play()]), days = site.delivery_by_day;
  root.append(h('section', { class: 'block' }, game({ id: 'ask', title: 'Draw your guess', how: 'Left: parcels that came early. Right: parcels that came late. **Drag across the chart** to draw how many stars you think customers gave. Then we’ll show you 96,470 real answers.',
    start({ body, finish }) { drawGame(body, finish, days); } })));

  root.append(block('All 96,470 deliveries, as 500 dots', 'How many came late? And who’s angry? **Press the buttons and watch the dots.**', arena(play.late.groups)));
  root.append(block('Is it slowness, or the broken promise?', 'In each pair below, the parcels took equally long. The only difference: did they come by the day the shop **promised**?', slow()));
  root.append(h('section', { class: 'block' }, promise(play.promise)));
  const L = Object.fromEntries(play.late.groups.map((g) => [g.is_late, g]));
  root.append(block('The query that answers it', 'You can read this now: make two piles, late and on time, then count each pile and average its stars.', h('div', { class: 'panel two' },
    sql("SELECT is_late,\n       count(*)          AS orders,\n       avg(review_score) AS avg_stars\nFROM fact_orders\nWHERE order_status = 'delivered'\n  AND review_score IS NOT NULL\nGROUP BY is_late"),
    h('div', { class: 'stack' }, table(['is_late', 'orders', 'avg_stars'], [['no', L[false].orders, L[false].avg_score], ['yes', L[true].orders, L[true].avg_score]], { color: 'var(--analytics)', hot: (r) => r[0] === 'yes' }), P(`Two stars lost. More than half of the late orders, **${L[true].pct_one}%**, got the lowest score there is. For orders on time it’s ${L[false].pct_one}%.`), P('`is_late` is a column we built at the shelves, once. Everyone who asks after us gets the same definition of late.', 'small muted')))));

  const scenes = await import('../scenes/people.js');
  const pair = (fn) => { const b = h('div', { class: 'stage', style: 'height:500px' }, h('div', { class: 'hint', text: 'Drag to turn' })), p = h('div', { class: 'panel stack' }); return [h('div', { class: 'two wide', style: 'margin-top:18px' }, b, p), () => fn(b, p, site)]; };
  const [a, runA] = pair(scenes.customers), [b, runB] = pair(scenes.returns);
  root.append(block('While you’re here', 'The shelves can answer questions nobody had thought of when they were built.', a, b)); runA(); runB();
}

function slow() {
  const D = [['A week or less', 4.41, 3.97], ['8 to 14 days', 4.31, 3.27], ['15 to 21 days', 4.16, 2.94], ['Over 3 weeks', 3.89, 2.11]], bar = (v, c, t) => h('div', { style: 'display:grid;grid-template-columns:62px 1fr 48px;gap:8px;align-items:center' }, h('span', { class: 'small', text: t }), h('div', { style: `height:20px;width:${v / 5 * 100}%;background:${c};border-radius:0 3px 3px 0` }), h('b', { text: `${v.toFixed(2)}★` }));
  return h('div', { class: 'panel stack' }, h('div', { class: 'two', style: 'gap:18px 28px' }, D.map(([t, ok, late]) => h('div', {}, h('h3', { style: 'margin-bottom:6px', text: t }), bar(ok, 'var(--go)', 'on time'), h('div', { style: 'height:3px' }), bar(late, '#ff6a3d', 'late')))), P('Slow parcels do lose a little. But one that takes two to three weeks **and arrives when promised** (4.16★) beats one that’s there within a week but late (3.97★). So the cheapest fix may not be faster trucks. It may be a more honest date.'));
}

function drawGame(body, finish, days) {
  const thin = innerWidth < 640, W = thin ? 380 : 800, H = thin ? 320 : 360, m = { l: 34, r: 12, t: 26, b: 44 }, n = days.length;
  const x = (i) => m.l + (i / (n - 1)) * (W - m.l - m.r), y = (v) => m.t + (1 - (v - 1) / 4) * (H - m.t - m.b);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'draw', role: 'img', 'aria-label': 'Chart: average stars from 30 days early to 30 days late. Drag to draw your guess.' });
  svg('rect', { x: x(30.5), y: m.t, width: x(60) - x(30.5), height: H - m.t - m.b, fill: '#ffe3e0' }, s);
  [1, 2, 3, 4, 5].forEach((v) => { svg('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: '#dcd9ec' }, s); svgText(s, m.l - 6, y(v) + 5, `${v}★`, { 'text-anchor': 'end' }); });
  svg('line', { x1: x(30), x2: x(30), y1: m.t, y2: H - m.b, stroke: '#0d0b2e', 'stroke-width': 2 }, s); svgText(s, x(30), 17, 'promised day', { 'text-anchor': 'middle', 'font-weight': 600, fill: '#0d0b2e' });
  svgText(s, m.l, H - 20, thin ? '30 days early' : '30 days early or more'); svgText(s, W - m.r, H - 20, thin ? '30 days late' : '30 days late or more', { 'text-anchor': 'end' });
  const mine = svg('path', { fill: 'none', stroke: '#0d0b2e', 'stroke-width': 4, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }, s), real = svg('path', { fill: 'none', stroke: '#5546f5', 'stroke-width': 5, 'stroke-linejoin': 'round' }, s);
  const guess = Array(n).fill(null), msg = line(); let last = null, over = false;
  const path = (a) => { let d = '', pen = false; a.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; }); return d; };
  const at = (e) => { if (over) return; const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * W - m.l) / (W - m.l - m.r) * (n - 1)))), v = Math.max(1, Math.min(5, 1 + 4 * (1 - ((e.clientY - r.top) / r.height * H - m.t) / (H - m.t - m.b)))); if (last) { const [j, u] = last, k = Math.abs(i - j); for (let q = 0; q <= k; q++) guess[j + Math.sign(i - j) * q] = k ? u + (v - u) * q / k : v; } else guess[i] = v; last = [i, v]; mine.setAttribute('d', path(guess)); const c = guess.filter((g) => g != null).length; check.disabled = c < n * 0.85; msg.set(c < n * 0.85 ? 'Keep going, all the way from left to right.' : 'Happy with it? You can redraw any part.'); };
  s.addEventListener('pointerdown', (e) => { if (over) return; try { s.setPointerCapture(e.pointerId); } catch { /* fine */ } last = null; at(e); s.onpointermove = at; }); const up = () => { s.onpointermove = null; last = null; }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
  const reveal = async (drew) => {
    over = true; check.disabled = skip.disabled = true; msg.set('Counting 96,470 reviews…');
    for (let k = 1; k <= n; k++) { real.setAttribute('d', path(days.slice(0, k).map((d) => d.avg_score))); await new Promise((r) => setTimeout(r, 22)); }
    s.style.touchAction = 'pan-y'; s.style.cursor = ''; msg.set('Dotted: you. Solid: the customers. Tap the chart to read a day.');
    s.addEventListener('pointermove', tip); s.addEventListener('pointerdown', tip); s.addEventListener('pointerleave', hideTip);
    const full = guess.map((g, i) => g ?? guess.slice(0, i).reverse().find((q) => q != null) ?? guess.find((q) => q != null) ?? 3), err = full.reduce((a, g, i) => a + Math.abs(g - days[i].avg_score), 0) / n, bad = full.slice(31).reduce((a, g) => a + g, 0) / 30;
    if (!drew) return finish(1, 'Four stars, then a cliff', 'Early by 5 days or by 25: customers don’t care, it’s about 4.3 stars either way. But from the first late day the score drops, and after a week it settles around 1.7.');
    finish(err <= 0.45 ? 3 : err <= 0.9 ? 2 : 1, `You were off by ${err.toFixed(1)} stars on average`, `${bad > 2.6 ? 'Most people draw a gentle slope. The truth is a cliff.' : 'You saw the cliff coming.'} Early by 5 days or by 25: customers don’t care, it’s about 4.3 stars either way. But from the first late day the score drops, and after a week it settles around 1.7.`);
  };
  const tip = (e) => { const r = s.getBoundingClientRect(), i = Math.round(((e.clientX - r.left) / r.width * W - m.l) / (W - m.l - m.r) * (n - 1)); if (i < 0 || i >= n) return hideTip(); const d = days[i], a = Math.abs(d.days); showTip(e.clientX, e.clientY, [`${d.avg_score.toFixed(2)}★`, d.days === 0 ? 'on the promised day' : `${a}${a === 30 ? ' or more' : ''} day${a === 1 ? '' : 's'} ${d.days < 0 ? 'early' : 'late'}`, `${fmt.int(d.orders)} orders`]); };
  const check = btn('Show the real answer', () => reveal(true), 'go'), skip = btn('Skip, just show me', () => reveal(false), 'slim'); check.disabled = true;
  body.append(s, legend([['parcel came late', '#ffe3e0']]), msg.el, h('div', { class: 'row', style: 'margin-top:8px' }, check, skip)); msg.set('Start at the left edge and drag to the right.');
}
