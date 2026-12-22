// Night shift: six decisions that keep tomorrow's numbers right, then 789 real nights and a seller who moved.
import { upsertGame } from '../games/upsert.js';
import { h, P, block, btn, sql, svg, svgText, fmt, table, facts, legend, shuffle, HEX } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

// Each choice: text, points of trust lost, what happens. The first one is the right one; they are shuffled on screen.
const NIGHTS = [
  { t: '22:00', title: '108 new orders came in today', d: 'The table already holds everything up to yesterday.', o: [
    ['Load only what’s new since yesterday', 0, 'Seconds of work, and it stays that way even after ten years of orders.'],
    ['Empty the table and load everything again', 10, 'It works, but it reads every order ever placed, and takes a little longer every single night.'],
    ['Wait until there are more', 25, 'Tomorrow’s report is missing a day.']] },
  { t: '23:15', title: 'Order 4190 was delivered today', d: 'It’s already in the table, marked “shipped”.', show: [['4190', 'shipped']], o: [
    ['Update its row', 0, 'One order, one row, now marked delivered. Insert if new, update if known: that’s an [[upsert]].'],
    ['Add a new row', 30, 'Now the order is in there twice, and so is its R$ 211.26.'],
    ['Leave it, that day is closed', 25, 'According to your report it never arrived.']] },
  { t: '02:10', title: 'Power cut, halfway through a night', d: 'You were loading 17 March. The last finished night is 16 March. What now?', o: [
    ['Start 17 March again from its beginning', 0, 'The half-loaded night was undone by the [[transaction]]. The [[watermark]] says 16 March, so 17 March is next.'],
    ['Continue with 18 March', 30, 'Half of 17 March is gone, and nobody will ever notice.'],
    ['Delete everything, to be safe', 15, 'Safe, but you just threw away months of finished work.']] },
  { t: '03:00', title: 'Someone wants 15 March 2017 loaded again', d: 'You’ve loaded many later days since then. In the 15 March data, plenty of orders still say “shipped”.', o: [
    ['Run it, but never let old news replace newer news', 0, 'Nothing changes, which is exactly right. In SQL it’s one line: `WHERE last_changed_on <= this_day`.'],
    ['Just run it again', 35, '278 delivered orders are suddenly “shipped” again. This bug really happened in this project, and a test caught it.'],
    ['Refuse. Old days are never re-run', 10, 'Sooner or later an old file will be corrected. You need a safe way to do this.']] },
  { t: '03:40', title: 'A seller moved from São Paulo to Belo Horizonte', d: 'Their sales from last year are already in the reports.', o: [
    ['Keep both addresses, each with its dates', 0, 'Last year’s sales stay in São Paulo, new ones count for Belo Horizonte. Both reports are right.'],
    ['Replace the old city', 25, 'Last year’s São Paulo report just changed by itself. Somebody will ask why.'],
    ['Create a second seller', 20, 'One shop is now two, and its history is cut in half.']] },
  { t: '04:30', title: 'A check fails: 12 orders have no customer', d: 'The reports are built from this table next.', o: [
    ['Stop here and keep yesterday’s report', 0, 'Yesterday’s right answer beats today’s wrong one. `dbt build` does this by itself: whatever depends on a failed test isn’t built.'],
    ['Publish, and fix it in the morning', 30, 'By nine, three people have copied the wrong number into their slides.'],
    ['Delete the 12 orders', 25, 'The check is green again, and the shop is missing 12 sales.']] },
];

export async function build(root, ctx) {
  const [site, play] = await Promise.all([ctx.site(), ctx.play()]);
  root.append(h('section', { class: 'block' }, game({ id: 'daily', title: 'Survive the night shift', how: 'Six things happen tonight. Decide what the nightly job should do. The bar shows how far people can **trust the numbers** tomorrow morning.',
    start({ body, finish }) {
      let i = 0, trust = 100; const bar = h('div', { style: 'height:16px;background:var(--good);width:100%;transition:width .5s, background .5s' }), pct = h('b', { text: '100%' }), clock = h('b', { text: '22:00' }), area = h('div', {});
      body.append(h('div', { class: 'hud' }, h('span', {}, clock, ''), h('span', {}, pct, 'trust')), h('div', { style: 'border:2px solid var(--line);border-radius:3px;overflow:hidden;margin-bottom:16px;background:#fff' }, bar), area);
      const next = () => {
        const n = NIGHTS[i], msg = h('p', { class: 'say-line', role: 'status' }), more = h('div', { style: 'margin-top:10px' }); clock.textContent = n.t;
        const bs = shuffle(n.o).map(([t, cost, why]) => { const b = btn(t, () => {
          bs.forEach((x) => { x.disabled = true; }); b.style.cssText += cost ? 'background:var(--bad-bg);color:var(--ink);opacity:1' : 'background:var(--good-bg);color:var(--ink);opacity:1'; trust = Math.max(0, trust - cost); pct.textContent = `${trust}%`; bar.style.width = `${trust}%`; if (trust < 70) bar.style.background = trust < 40 ? 'var(--bad)' : 'var(--tape)'; if (cost) shake(area);
          msg.className = `say-line ${cost ? 'bad' : 'good'}`; msg.replaceChildren(...P(why).childNodes); if (cost) more.append(P(`Better: **${n.o[0][0].toLowerCase()}**. ${n.o[0][2]}`, 'small'), h('div', { style: 'height:10px' }));
          const go = btn(i < NIGHTS.length - 1 ? 'Next' : 'Sunrise', () => { if (++i < NIGHTS.length) next(); else finish(trust === 100 ? 3 : trust >= 60 ? 2 : 1, trust === 100 ? 'Sunrise. Every number can be trusted' : `Sunrise. ${trust}% trust left`, 'None of these were about clever SQL. They’re about what happens on a bad night. A pipeline is good when you can run it again, any time, without fear.'); }, 'go'); more.append(go); go.focus({ preventScroll: true });
        }); b.style.cssText = 'width:100%;justify-content:flex-start;text-align:left;white-space:normal'; return b; });
        area.replaceChildren(h('h3', { text: n.title }), h('p', { style: 'margin:4px 0 12px', text: n.d }), n.show ? h('div', { style: 'max-width:280px;margin-bottom:12px' }, table(['order', 'status'], n.show)) : '', h('div', { style: 'display:grid;gap:8px' }, bs), msg, more);
      };
      next();
    } })));
  root.append(h('section', { class: 'block' }, upsertGame()));
  root.append(block('Replay 789 real nights', 'Press play, or drag the line. **Blue** counts brand new orders. **Orange** counts orders we already had, where something changed.', timeline(site, play.story)));
  root.append(block('The seller who moved', 'Pick a month. Which address counts for the sales in it?', moved(site.scd2)));
  root.append(block('The line that saves the night', 'From the project’s real nightly job, shortened.', h('div', { class: 'panel two' }, sql('INSERT INTO orders_daily AS f (...)\nSELECT ... FROM orders_of(this_day)\nON CONFLICT (order_id) DO UPDATE   -- known? update it\nSET status = EXCLUDED.status,\n    versions = f.versions + 1\nWHERE f.last_changed_on <= this_day  -- never go back in time'), h('div', { class: 'stack' }, P('`ON CONFLICT` turns “insert” into “insert, or update if it’s already here”.'), P('The last line is the guard. Without it, re-running an old day dragged **278 orders** back into the past.'), P('Each night is saved together with its [[watermark]], in one [[transaction]]. Either both are there or neither is.')))));
}

function timeline(site, s) {
  const log = site.load_log, N = log.length, thin = innerWidth < 640, W = thin ? 380 : 860, H = 240, m = { l: 40, r: 10, t: 22, b: 30 };
  const avg = (k) => log.map((_, i) => { const a = log.slice(Math.max(0, i - 6), i + 1); return a.reduce((x, r) => x + r[k], 0) / a.length; }), ins = avg(1), upd = avg(2), max = Math.max(...ins, ...upd);
  const cum = [0, 0], tot = log.map(([, a, b]) => { cum[0] += a; cum[1] += b; return [...cum]; });
  const x = (i) => m.l + i / (N - 1) * (W - m.l - m.r), y = (v) => m.t + (1 - v / max) * (H - m.t - m.b);
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'draw', style: 'cursor:ew-resize', role: 'img', 'aria-label': 'New and changed orders per day, September 2016 to October 2018' });
  [0, 200, 400, 600, 800].filter((v) => v <= max).forEach((v) => { svg('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: '#c3cbcf' }, g); svgText(g, m.l - 6, y(v) + 5, v, { 'text-anchor': 'end' }); });
  const path = (a, c) => svg('path', { d: a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(''), fill: 'none', stroke: c, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g); path(ins, HEX.raw); path(upd, HEX.analytics);
  ['2017-01-01', '2018-01-01'].forEach((d) => { const i = log.findIndex((r) => r[0] === d); if (i >= 0) svgText(g, x(i), H - 8, d.slice(0, 4), { 'text-anchor': 'middle' }); });
  const shade = svg('rect', { y: m.t, height: H - m.t - m.b, fill: '#fff', opacity: 0.72 }, g), cur = svg('line', { y1: m.t - 6, y2: H - m.b, stroke: '#111a22', 'stroke-width': 3 }, g), knob = svg('circle', { cy: m.t - 8, r: 9, fill: '#ffc517', stroke: '#111a22', 'stroke-width': 2.5 }, g);
  const steps = [['bought', s.raw.order_purchase_timestamp], ['payment approved', s.raw.order_approved_at], ['handed to the courier', s.raw.order_delivered_carrier_date], ['reviewed, 1 star', s.review.answered_at], ['delivered', s.raw.order_delivered_customer_date]].map(([n, t]) => [n, t.slice(0, 10)]);
  const out = h('div', { class: 'stack' }), at = (d) => log.findIndex((r) => r[0] === d), range = h('input', { type: 'range', min: 0, max: N - 1, 'aria-label': 'Which night', style: 'width:100%;height:36px;accent-color:#111a22' });
  let timer = 0;
  const set = (i) => {
    i = Math.max(0, Math.min(N - 1, i)); range.value = i; const X = x(i); cur.setAttribute('x1', X); cur.setAttribute('x2', X); knob.setAttribute('cx', X); shade.setAttribute('x', X); shade.setAttribute('width', Math.max(0, W - m.r - X)); const day = log[i][0], done = steps.filter(([, d]) => d <= day);
    out.replaceChildren(facts([['loaded up to', fmt.date(day)], ['orders added so far', fmt.int(tot[i][0])], ['changes to known orders', fmt.int(tot[i][1])]]), h('p', { class: 'small', style: 'margin-top:4px' }, h('b', { text: 'Our order that night: ' }), done.length ? `${done.at(-1)[0]}, version ${done.length} of 5` : 'not placed yet'),
      h('div', { class: 'row' }, steps.map(([n, d]) => { const b = btn(`${fmt.date(d).replace(/ 20\d\d/, '')}: ${n}`, () => { stop(); set(at(d)); }, 'slim'); b.setAttribute('aria-pressed', String(d <= day)); return b; })));
  };
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = 'Play'; }, play = btn('Play', () => { if (timer) return stop(); if (Number(range.value) >= N - 1) set(0); play.textContent = 'Pause'; timer = setInterval(() => { const v = Number(range.value) + 4; set(v); if (v >= N - 1 || !g.isConnected) stop(); }, 40); }, 'go');
  range.addEventListener('input', () => { stop(); set(Number(range.value)); });
  const move = (e) => { const r = g.getBoundingClientRect(); set(Math.round(((e.clientX - r.left) / r.width * W - m.l) / (W - m.l - m.r) * (N - 1))); };
  g.style.touchAction = 'pan-y'; g.addEventListener('pointerdown', (e) => { stop(); try { g.setPointerCapture(e.pointerId); } catch { /* fine */ } move(e); g.onpointermove = move; }); ['pointerup', 'pointercancel'].forEach((t) => g.addEventListener(t, () => { g.onpointermove = null; }));
  set(at(steps[0][1]));
  return h('div', { class: 'panel stack' }, g, range, h('div', { class: 'row' }, play, legend([['new orders a day', HEX.raw], ['known orders that changed', HEX.analytics]])), out);
}

function moved({ versions, sales_by_month: sales, relocated }) {
  const thin = innerWidth < 640, W = thin ? 380 : 700, H = 210, b0 = H - 28, max = Math.max(...sales.map((r) => r.revenue)), bw = (W - 10) / sales.length, C = [HEX.raw, HEX.analytics], ver = (m) => (`${m}-15` <= versions[0].valid_to ? 0 : 1);
  const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, style: 'width:100%;height:auto;display:block', role: 'img', 'aria-label': 'Sales of one seller per month, before and after the move' }), side = h('div', { class: 'stack' });
  const cap = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase()).replace('Sao ', 'São ');
  const bars = sales.map((r, i) => { const hh = r.revenue / max * (b0 - 30), hit = svg('rect', { x: 5 + i * bw, y: 0, width: bw, height: H, fill: 'transparent', style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': r.month }, g), b = svg('rect', { x: 5 + i * bw + 2, y: b0 - hh, width: bw - 4, height: hh, fill: C[ver(r.month)], style: 'pointer-events:none' }, g); hit.addEventListener('click', () => pick(i)); hit.addEventListener('keydown', (e) => { if (e.key === 'Enter') pick(i); }); return b; });
  const cut = sales.findIndex((r) => ver(r.month)), cx = 5 + cut * bw; svg('line', { x1: cx, x2: cx, y1: 0, y2: b0, stroke: '#111a22', 'stroke-width': 2, 'stroke-dasharray': '6 5' }, g); svgText(g, cx - 7, 15, 'moved', { 'text-anchor': 'end', 'font-weight': 600 });
  svgText(g, 6, H - 8, sales[0].month); svgText(g, W - 6, H - 8, sales.at(-1).month, { 'text-anchor': 'end' });
  const pick = (i) => { bars.forEach((b, j) => b.setAttribute('opacity', j === i ? 1 : 0.38)); const r = sales[i], v = versions[ver(r.month)]; side.replaceChildren(facts([[`sold in ${r.month}`, fmt.money(r.revenue)], ['counts for', `${cap(v.city)}, ${v.state}`]]), table(['city', 'from', 'until'], versions.map((q) => [cap(q.city), q.valid_from, q.valid_to.startsWith('9999') ? 'now' : q.valid_to]), { color: 'var(--warehouse)', hot: (_, j) => j === ver(r.month) })); };
  pick(cut - 1);
  return h('div', { class: 'panel two wide' }, h('div', { class: 'stack' }, g, legend(versions.map((v, i) => [cap(v.city), C[i]]))), h('div', { class: 'stack' }, side, P(`People call this a “slowly changing dimension, type 2”. It just means: keep history, with dates. The sales are real. The move isn’t: Olist never published address changes, so we moved ${relocated} sellers to show how it works.`, 'small muted')));
}
