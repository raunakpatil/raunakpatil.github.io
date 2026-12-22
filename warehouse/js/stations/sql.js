// Training room: what a table is, what a query does to it, seven missions, SQL at work, and a playground.
import { beDatabase } from '../games/bedb.js';
import { gym } from '../games/gym.js';
import { h, P, H2, block, btn, table, sql, rich, shuffle, fmt, sleep, calm } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';
import { engine, friendly } from '../lib/engine.js';

export async function build(root, ctx) {
  const lab = await ctx.lab();
  root.append(block('First, what’s a table?', 'A [[table]] is a list with rules. Tap a word to see it in five real orders.', anatomy(lab)));
  root.append(block('What a query does, one step at a time', 'One question: **do late orders in São Paulo get fewer stars?** Here are ten real orders, chosen to behave like the whole file. Press Next and watch the database work it out.', machine(lab)));
  root.append(h('section', { class: 'block' }, missions(ctx)));
  root.append(h('section', { class: 'block' }, beDatabase(lab)));
  root.append(h('section', { class: 'block' }, gym(ctx)));
  root.append(block('Where people use this at work', 'Many different jobs use SQL every day. **Pick a person** to see their question, and their query running on 1,500 real orders.', atWork(ctx)));
  root.append(block('Your turn: ask anything', 'This is a real database, running on your own device. Change anything you like. **You can’t break it.**', playground(ctx, lab)));
}

function anatomy(lab) {
  const cols = [0, 2, 4, 5, 6, 7], t = lab.orders, rows = [4190, 3004, 3010, 3021, 3033].map((id) => t.rows.find((r) => r[0] === id));
  const view = table(cols.map((c) => t.cols[c]), rows.map((r) => cols.map((c) => r[c])), { cap: 'Five orders' });
  const out = P('Each of the six columns is one kind of fact. Each line is one order.');
  const show = { 'a row': ['One line = one order. This one is ours: number 4190.', (r, c) => r === 0], 'a column': ['One kind of fact, for every order. Here, how many stars the customer gave.', (r, c) => c === 4], 'one value': ['Where a row and a column cross: order 4190 got 1 star.', (r, c) => r === 0 && c === 4], 'an id': ['A number that names each row and is never reused. Ids are how tables find each other.', (r, c) => c === 0] };
  const bs = Object.entries(show).map(([k, [text, hit]]) => btn(k, (e) => { bs.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); out.textContent = text; view.querySelectorAll('tbody tr').forEach((tr, r) => [...tr.cells].forEach((td, c) => { td.style.background = hit(r, c) ? 'var(--tape)' : ''; })); }, 'slim'));
  return h('div', { class: 'panel stack' }, h('div', { class: 'row' }, h('span', { text: 'Show me' }), bs), view, out);
}

function machine(lab) {
  const o = lab.orders.rows, late = (r) => r[5] > r[4], pick = (sp, l, stars) => { const used = new Set(); return stars.map((n) => { const r = o.find((x) => (x[2] === 'SP') === sp && late(x) === l && x[6] === n && !used.has(x)); used.add(r); return r; }); };
  const data = [...pick(true, true, [1, 1, 5]), ...pick(true, false, [5, 4, 3, 5]), ...pick(false, true, [2]), ...pick(false, false, [5, 4])].sort((a, b) => a[0] - b[0]);
  const box = h('div', { class: 'machine' }), note = h('div', { class: 'stack' }), q = h('pre', { class: 'sql' });
  const cards = data.map((r) => { const c = h('div', { class: `mcard${late(r) ? ' late' : ''}` }, h('b', { text: r[0] }), h('br'), `${r[2]} ${r[6]}★`, h('br'), late(r) ? 'late' : 'on time'); box.append(c); return c; });
  const tags = [0, 1].map(() => { const t = h('div', { class: 'mnote' }); box.append(t); return t; });
  const clause = ['SELECT late, avg(stars)', 'FROM orders', "WHERE state = 'SP'", 'GROUP BY late'];
  const STEPS = [
    ['Read the question', 'This query asks for the average stars, for late and on-time orders, in the state of São Paulo (SP). Written, it starts with SELECT. The database starts somewhere else.', -1],
    ['FROM: fetch the table', 'First it needs something to work on. FROM names the table, and every row comes along.', 1],
    ['WHERE: keep only some rows', 'Each row is tested: is the state SP? Rows that fail leave now, before any counting.', 2],
    ['GROUP BY: make piles', 'Rows with the same value go together. Two values of “late”, so two piles.', 3],
    ['SELECT: one line per pile', 'Last, it works out what you asked to see. Each pile becomes a single row with its average.', 0]];
  let step = 0;
  const back = btn('Back', () => { step--; draw(); }, 'slim'), next = btn('Next', () => { step = (step + 1) % STEPS.length; draw(); }, 'go'), dots = h('span', { class: 'muted small' });
  function draw() {
    const W = box.clientWidth || 600, [title, text, hot] = STEPS[step], per = Math.max(3, Math.min(5, Math.floor(W / 98))), half = W / 2;
    const seat = { l: 0, o: 0 };
    cards.forEach((c, i) => {
      const r = data[i], sp = r[2] === 'SP';
      let x = (i % per) * 98 + Math.max(0, (W - per * 98) / 2), y = Math.floor(i / per) * 74 + 8, a = step === 0 ? 0.25 : 1, s = 1;
      if (step >= 2 && !sp) { a = 0; y += 70; }
      if (step >= 3 && sp) { const k = late(r) ? 'l' : 'o', n = seat[k]++, base = late(r) ? 0 : half, cols = W < 420 ? 1 : 2; x = base + 6 + (n % cols) * 98 + (cols === 1 ? n * 14 : 0); y = 42 + (cols === 1 ? n * 46 : Math.floor(n / 2) * 74); }
      if (step === 4) { a = 0; s = 0.9; }
      c.style.transform = `translate(${x}px,${y}px) scale(${s})`; c.style.opacity = a;
    });
    tags.forEach((t, i) => {
      const g = data.filter((r) => r[2] === 'SP' && late(r) === (i === 0)), avg = g.reduce((s, r) => s + r[6], 0) / g.length;
      t.style.cssText = `left:${i ? half + 6 : 6}px;top:${step === 4 ? 70 : 8}px;opacity:${step >= 3 ? 1 : 0};color:var(--${i ? 'good' : 'bad'})`;
      t.replaceChildren(i ? 'on time' : 'late'); if (step === 4) t.append(h('div', { style: 'font-size:64px;line-height:1', text: `${avg.toFixed(1)}★` }), h('small', { style: 'font:400 15px var(--body);color:var(--ink)', text: `average of ${g.length} orders` }));
    });
    q.replaceChildren(...clause.map((t, i) => h('div', { style: `padding:1px 6px;margin:0 -6px;border-radius:2px;${i === hot ? 'background:var(--tape);color:var(--ink);font-weight:600' : hot >= 0 ? 'opacity:.55' : ''}`, text: t })));
    note.replaceChildren(h('h3', { text: title }), P(text));
    back.disabled = step === 0; next.textContent = step === STEPS.length - 1 ? 'Watch again' : 'Next'; dots.textContent = `Step ${step + 1} of ${STEPS.length}`;
  }
  new ResizeObserver(draw).observe(box);
  return h('div', { class: 'panel two wide' }, box, h('div', { class: 'stack' }, q, note, h('div', { class: 'row' }, back, next, dots)));
}

const MISSIONS = [
  { ask: 'Show me every order.', tiles: ['SELECT *', 'FROM orders'], extra: ['WHERE orders'], hint: 'You need what to show, then where from.', learn: '**SELECT** picks the columns (`*` means all of them) and **FROM** names the table. Every query starts with these two.' },
  { ask: 'Show me only the one-star orders.', tiles: ['SELECT *', 'FROM orders', 'WHERE stars = 1'], extra: ['WHERE stars = 5'], hint: 'Those aren’t the one-star ones.', learn: '**WHERE** keeps the rows that pass a test and drops the rest.' },
  { ask: 'Which 3 orders cost the most? Dearest first.', tiles: ['SELECT order_id, total', 'FROM orders', 'ORDER BY total DESC', 'LIMIT 3'], extra: ['ORDER BY total'], hint: 'That sorts from cheap to dear. DESC means descending: biggest first.', learn: '**ORDER BY** sorts, **DESC** puts the biggest first, and **LIMIT** stops after a few.' },
  { ask: 'How many stars does an order get, on average?', tiles: ['SELECT avg(stars)', 'FROM orders'], extra: ['SELECT stars', 'SELECT sum(stars)'], hint: 'You want one number in the middle, not a list or a total.', learn: '**avg()** squeezes 1,500 rows into one number. Its friends are `count()`, `sum()`, `min()` and `max()`.' },
  { ask: 'How many orders come from each state? Most first.', tiles: ['SELECT state, count(*)', 'FROM orders', 'GROUP BY state', 'ORDER BY count(*) DESC'], extra: ['WHERE state'], hint: 'Make one pile per state, then sort the piles.', learn: '**GROUP BY** makes a pile per state, and `count(*)` counts each pile. “For each…” in a question almost always means GROUP BY.' },
  { ask: 'Which city was order 4190 sent from? The seller’s city is in another table.', tiles: ['SELECT sellers.city', 'FROM items', 'JOIN sellers ON sellers.seller_id = items.seller_id', 'WHERE items.order_id = 4190'], extra: ['JOIN orders'], hint: 'You need the table that knows cities, matched by the seller’s id.', learn: '**JOIN** follows an id from one table to another: from the item to its seller, and from the seller to a city.' },
  { ask: 'The big one: do late orders get fewer stars?', tiles: ['SELECT delivered > promised AS late, avg(stars)', 'FROM orders', 'GROUP BY late'], extra: ['WHERE late', 'ORDER BY stars'], hint: 'Two piles, late and on time, and an average for each.', learn: 'You just asked the question this whole project is about. `late = 1` scores about two stars lower. The rest of the building makes sure you can **trust** that.' },
];
function missions(ctx) {
  return game({ id: 'sql', title: 'Seven missions', how: 'Someone asks a question in plain words. Tap the pieces in the right order to build the query, then run it. It runs on **real orders**.',
    start({ body, finish }) {
      let i = 0, slips = 0, db;
      const hud = h('div', { class: 'hud' }), area = h('div', {}); body.append(hud, area);
      engine(ctx).then((e) => { db = e; }).catch(() => {});
      const mission = () => {
        const m = MISSIONS[i], placed = [], msg = line(), out = h('div', { style: 'margin-top:12px' });
        hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/${MISSIONS.length}` }), 'missions'), h('span', {}, h('b', { text: slips }), slips === 1 ? 'slip' : 'slips'));
        const slots = h('div', { class: 'slots', 'aria-label': 'Your query' }), tray = h('div', { class: 'tiles', 'aria-label': 'Pieces' });
        const pool = shuffle([...m.tiles, ...m.extra]);
        const draw = () => {
          slots.replaceChildren(...(placed.length ? placed.map((t) => h('button', { type: 'button', class: 'tile', text: t, 'aria-label': `Remove ${t}`, onclick: () => { placed.splice(placed.indexOf(t), 1); draw(); } })) : [h('span', { class: 'muted', text: 'Tap pieces below. Tap one here to take it back.' })]));
          tray.replaceChildren(...pool.filter((t) => !placed.includes(t)).map((t) => h('button', { type: 'button', class: 'tile', text: t, onclick: () => { placed.push(t); draw(); } })));
          run.disabled = !placed.length;
        };
        const run = btn('Run it', async () => {
          run.disabled = true; msg.set('Running…');
          try { db ||= await engine(ctx); } catch { msg.set('The practice database didn’t load. Check your connection and reload.', 'bad'); return; }
          let r; const want = db.run(m.tiles.join(' '));
          try { r = db.run(placed.join(' ')); } catch (e) { slips++; msg.set(friendly(e.message), 'bad'); shake(slots); run.disabled = false; out.replaceChildren(); return; }
          const same = JSON.stringify(r.rows) === JSON.stringify(want.rows) && r.cols.length === want.cols.length;
          out.replaceChildren(table(r.cols, r.rows.slice(0, 5)), h('p', { class: 'small muted', text: `${fmt.int(r.rows.length)} row${r.rows.length === 1 ? '' : 's'}${r.rows.length > 5 ? ', showing 5' : ''}` }));
          if (!same) { slips++; msg.set(`It ran, but that’s a different question. ${m.hint}`, 'bad'); shake(slots); run.disabled = false; return; }
          msg.set('That’s it.', 'good'); tray.remove(); slots.querySelectorAll('button').forEach((b) => { b.disabled = true; });
          run.replaceWith(h('div', { class: 'stack' }, P(m.learn), i < MISSIONS.length - 1 ? btn('Next mission', () => { i++; mission(); }, 'go')
            : btn('Finish', () => finish(slips <= 1 ? 3 : slips <= 5 ? 2 : 1, slips ? `Seven missions done, with ${slips} slip${slips === 1 ? '' : 's'}` : 'Seven missions, no slips', 'SELECT, FROM, WHERE, GROUP BY, ORDER BY and JOIN. Those six words cover most of the SQL written at work every day, and everything in the next ten stations.'), 'go')));
        }, 'go');
        area.replaceChildren(h('h3', { text: `“${m.ask}”`, style: 'margin-bottom:12px' }), slots, tray, msg.el, h('div', { style: 'margin-top:12px' }, run), out); draw();
      };
      mission();
    } });
}

const JOBS = [
  ['Customer support', 'Which late customers in Bahia should I call first?', "SELECT order_id, city, promised, delivered, total\nFROM orders\nWHERE state = 'BA' AND delivered > promised\nORDER BY total DESC", 'A call list, most valuable orders first. Without SQL this is an afternoon of scrolling.'],
  ['Data analyst', 'How are sales moving month by month?', 'SELECT substr(bought, 1, 7) AS month,\n       count(*) AS orders, sum(total) AS sales\nFROM orders\nGROUP BY month\nORDER BY month', 'This becomes the line chart in Monday’s meeting. Station 7 is this job.'],
  ['Data engineer', 'Did last night’s load create duplicates?', 'SELECT order_id, count(*)\nFROM orders\nGROUP BY order_id\nHAVING count(*) > 1', 'Zero rows, so no duplicates. Stations 3, 4, 9 and 10 are this job.'],
  ['Product manager', 'What do people buy when they leave one star?', 'SELECT category, count(*) AS bad_reviews\nFROM items\nJOIN orders ON orders.order_id = items.order_id\nWHERE stars = 1\nGROUP BY category\nORDER BY bad_reviews DESC\nLIMIT 5', 'A place to start asking why. Big categories top any list, so the next step is a percentage.'],
  ['Data scientist', 'Give me a tidy table to train a model on.', 'SELECT total, delivered > promised AS late, stars\nFROM orders\nLIMIT 6', 'Most of the work in machine learning happens here, before any model.'],
  ['App developer', 'Show order 4190 on its tracking page.', 'SELECT city, promised, delivered\nFROM orders\nWHERE order_id = 4190', 'Every time you open “My orders”, an app runs something like this.'],
];
function atWork(ctx) {
  const out = h('div', { class: 'two', style: 'margin-top:16px' });
  const show = async (k) => {
    bs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
    const [, ask, q, note] = JOBS[k], res = h('div', { class: 'stack' }, h('p', { class: 'muted', text: 'Running…' }));
    out.replaceChildren(h('div', { class: 'stack' }, h('h3', { text: `“${ask}”` }), sql(q), P(note)), res);
    try { const r = (await engine(ctx)).run(q); res.replaceChildren(r.rows.length ? table(r.cols, r.rows.slice(0, 7)) : h('h3', { text: '0 rows' }), h('p', { class: 'small muted', text: `${r.rows.length} row${r.rows.length === 1 ? '' : 's'}${r.rows.length > 7 ? ', showing 7' : ''}, in ${r.ms < 1 ? 'under 1' : Math.round(r.ms)} ms on your device` })); }
    catch { res.replaceChildren(h('p', { text: 'The practice database didn’t load. Reload the page to try again.' })); }
  };
  const bs = JOBS.map(([name], k) => btn(name, () => show(k), 'slim'));
  show(0);
  const stat = P('In Stack Overflow’s 2025 survey, **59% of developers** said they’d used SQL in the past year. Only JavaScript and HTML/CSS came higher.'); stat.append(' ', h('a', { href: 'https://survey.stackoverflow.co/2025/technology', target: '_blank', rel: 'noopener', text: 'See the survey' }));
  return h('div', { class: 'panel' }, h('div', { class: 'row' }, bs), out, h('div', { style: 'border-top:1.5px solid var(--hair);margin-top:18px;padding-top:14px' }, stat));
}

export function playground(ctx, lab, first = 'SELECT city, count(*) AS orders, avg(stars) AS stars\nFROM orders\nGROUP BY city\nORDER BY orders DESC\nLIMIT 5') {
  const ta = h('textarea', { class: 'code', rows: 6, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Your SQL query' }); ta.value = first;
  const msg = line(), out = h('div', {});
  const run = async () => { msg.set('Running…'); try { const r = (await engine(ctx)).run(ta.value); msg.set(`${fmt.int(r.rows.length)} row${r.rows.length === 1 ? '' : 's'}`, 'good'); out.replaceChildren(r.cols.length ? table(r.cols, r.rows.slice(0, 50)) : ''); if (r.rows.length > 50) out.append(h('p', { class: 'small muted', text: 'Showing the first 50.' })); } catch (e) { msg.set(friendly(e.message), 'bad'); out.replaceChildren(); } };
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  const IDEAS = { 'Our order': 'SELECT * FROM orders WHERE order_id = 4190', 'Stars per state': 'SELECT state, count(*) AS orders, avg(stars) AS stars\nFROM orders\nGROUP BY state\nHAVING count(*) >= 20\nORDER BY stars', 'Dearest items': 'SELECT category, price, freight\nFROM items\nORDER BY price DESC\nLIMIT 10', 'Busiest sellers': 'SELECT sellers.city, count(*) AS items_sold\nFROM items JOIN sellers ON sellers.seller_id = items.seller_id\nGROUP BY items.seller_id\nORDER BY items_sold DESC\nLIMIT 5' };
  return h('div', { class: 'panel two wide' }, h('div', { class: 'stack' }, ta, h('div', { class: 'row' }, btn('Run it', run, 'go'), h('span', { class: 'small muted', text: 'or Ctrl + Enter' })), msg.el, out),
    h('div', { class: 'stack' }, h('h3', { text: 'Tables you can use' }), Object.entries(lab).map(([n, t]) => h('p', { class: 'small' }, h('b', { class: 'mono', text: n }), ` ${fmt.int(t.rows.length)} rows: `, h('span', { class: 'mono', text: t.cols.join(', ') }))),
      h('h3', { text: 'Try one of these' }), h('div', { class: 'row' }, Object.entries(IDEAS).map(([n, q]) => btn(n, () => { ta.value = q; run(); }, 'slim'))),
      h('p', { class: 'small muted', text: 'This runs SQLite. The project uses PostgreSQL, where these queries work the same way.' })));
}
