// The gym: twelve SQL moves that interviews ask about. Each one plays out on a handful of real rows,
// then runs for real on every row, and ends with a sentence you could say out loud.
import { h, P, btn, table, rich, fmt, calm, sleep } from '../lib/ui.js';
import { game, line } from '../lib/game.js';
import { engine, friendly } from '../lib/engine.js';

const TINT = ['#e4e0ff', '#d8f8ef', '#ffe9df', '#ffe6f8'], day = (s) => (s == null ? null : s.slice(2));

// ---- a small table whose rows can leave, gather, fold together and gain a column ----
function board(cols, rows, widths) {
  const H = 40, el = h('div', { class: 'gb', style: `--w:${widths.map((w) => `${w}fr`).join(' ')}` });
  const extra = h('span', { class: 'gb-new' }), head = h('div', { class: 'gb-row gb-head' }, cols.map((c) => h('span', { text: c })), extra);
  const els = rows.map((r) => { const x = h('span', { class: 'gb-new' }), e = h('div', { class: 'gb-row' }, r.map((v) => h('span', { class: v == null ? 'gb-null' : null, text: v == null ? 'NULL' : v })), x); e.x = x; return e; });
  el.append(head, ...els); let sums = [];
  const show = ({ keep = () => true, by, sort, add, fold, win = () => true, line: cut, hit } = {}) => {
    sums.forEach((s) => s.remove()); sums = [];
    const live = rows.map((r, i) => i).filter((i) => keep(rows[i])); if (sort) live.sort((a, b) => sort(rows[a], rows[b]));
    const groups = []; live.forEach((i) => { const k = by ? String(by(rows[i])) : ''; let g = groups.find((x) => x.k === k); if (!g) groups.push(g = { k, at: [] }); g.at.push(i); });
    el.classList.toggle('add', !!add); extra.textContent = add ? add[0] : '';
    let y = H + 6; const place = {};
    groups.forEach((g, gi) => {
      if (fold) { const text = fold(g.at.map((i) => rows[i])), ok = win(g.at.map((i) => rows[i])); g.at.forEach((i) => { place[i] = { y, o: 0, s: 0.94 }; }); const s = h('div', { class: `gb-sum${ok ? '' : ' out'}`, style: `top:${y}px;background:${by ? TINT[gi % 4] : '#e4e0ff'}` }, h('span', { text: text[0] }), h('b', { text: text[1] })); el.append(s); sums.push(s); if (!calm()) s.animate([{ opacity: 0, transform: 'scaleY(.4)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 180 + gi * 90, easing: 'cubic-bezier(.2,1.35,.35,1)', fill: 'backwards' }); y += H + 8; }
      else { g.at.forEach((i, n) => { place[i] = { y, o: 1, s: 1, bg: by ? TINT[gi % 4] : '#fff', add: add && add[1](rows[i], n, g.at.map((j) => rows[j])), n }; y += H; }); y += by ? 10 : 0; }
    });
    els.forEach((e, i) => { const p = place[i]; if (!p) { e.style.opacity = 0; e.style.transform += ' translateX(60px)'; e.classList.add('gone'); return; } e.classList.remove('gone'); e.style.cssText = `transform:translateY(${p.y}px) scale(${p.s});opacity:${p.o};background:${hit?.(rows[i]) ? 'var(--tape)' : p.bg || '#fff'}`; if (add) { e.x.textContent = p.add == null ? 'NULL' : p.add; e.x.classList.toggle('gb-null', p.add == null); e.x.style.transitionDelay = calm() ? '0s' : `${0.15 + 0.12 * p.n}s`; } });
    el.style.height = `${Math.max(rows.length * H + H + 34, y + 6)}px`;
  };
  return { el, show };
}

export const MOVES = [
  { id: 'distinct', name: 'DISTINCT', ask: 'How many different people are in this list?', from: 'visits', cols: ['order', 'customer'], pick: (v) => [...v.two, ...v.one].map((r) => [r[0], `no. ${r[1]}`]), w: [1, 1],
    steps: [['Each line is an order, so the same customer can be here many times.', {}], ['DISTINCT puts equal values together…', { by: (r) => r[1] }], ['…and counts each value once.', { by: (r) => r[1], fold: (g) => [g[0][1], '1'] }]],
    sql: 'SELECT count(*) AS orders,\n       count(DISTINCT customer) AS people\nFROM visits', say: '“count(*) counts rows. count(DISTINCT customer) counts different customers. I check which one the question means.”', trap: 'Adding DISTINCT to make doubled rows disappear hides a broken join. Find out why they doubled.' },
  { id: 'null', name: 'NULL', ask: 'How many parcels arrived?', cols: ['order', 'delivered'], pick: (v) => [...v.gap, ...v.two].map((r) => [r[0], r[3]]), w: [1, 1.4],
    steps: [['Some orders were never delivered. The box is empty: that’s NULL, “we don’t know”.', { hit: (r) => r[1] == null }], ['count(*) counts every row, full or empty.', { fold: (g) => ['count(*)', g.length] }], ['count(delivered) skips the empty ones.', { keep: (r) => r[1] != null, fold: (g) => ['count(delivered)', g.length] }]],
    sql: 'SELECT count(*) AS orders,\n       count(delivered) AS arrived\nFROM visits', say: '“NULL means unknown, so nothing equals it, not even another NULL. I test it with IS NULL.”', trap: '`WHERE delivered = NULL` never finds anything, and gives no error. Write `WHERE delivered IS NULL`.' },
  { id: 'coalesce', name: 'COALESCE', ask: 'What should we show when a value is missing?', cols: ['order', 'delivered'], pick: (v) => v.gap.map((r) => [r[0], r[3]]), w: [1, 1.4],
    steps: [['One of these dates is missing.', { hit: (r) => r[1] == null }], ['COALESCE takes the first value that isn’t NULL.', { add: ['shown', (r) => r[1] || 'not yet'] }]],
    sql: "SELECT order_id,\n       COALESCE(delivered, 'not yet') AS shown\nFROM visits\nORDER BY delivered\nLIMIT 6", say: '“COALESCE gives a fallback for missing values. I only use one that’s true: a missing review isn’t zero stars.”', trap: 'avg(stars) skips NULLs. avg(COALESCE(stars, 0)) counts every missing review as a zero, and drags the average down.' },
  { id: 'left', name: 'LEFT JOIN', ask: 'Which orders have no review?', cols: ['order', 'bought'], pick: (v) => v.noreview.map((r) => [r[0], r[2], r[5]]).map((r) => Object.assign([r[0], r[1]], { stars: r[2] })), w: [1, 1.4],
    steps: [['Orders are in one table and reviews in another. One of these orders was never reviewed.', {}], ['JOIN keeps only orders that have a match. The one without a review is gone.', { keep: (r) => r.stars != null, add: ['stars', (r) => r.stars] }], ['LEFT JOIN keeps every row of the first table, and fills the gap with NULL.', { add: ['stars', (r) => r.stars], hit: (r) => r.stars == null }]],
    sql: 'SELECT visits.order_id, stars\nFROM visits\nLEFT JOIN reviews ON reviews.order_id = visits.order_id\nWHERE reviews.order_id IS NULL', say: '“A JOIN drops rows without a match. A LEFT JOIN keeps them. I count rows before and after, so I notice.”', trap: 'Adding `WHERE stars > 3` after a LEFT JOIN throws the NULL rows away again. Put that test in the ON part.' },
  { id: 'case', name: 'CASE', ask: 'How do I turn a number into a label?', cols: ['order', 'total'], pick: (v) => [...v.two, ...v.one].slice(0, 6).map((r) => [r[0], r[4]]), w: [1, 1],
    steps: [['We want small, medium and large orders.', {}], ['CASE tries each rule from the top, and stops at the first that fits.', { add: ['size', (r) => (r[1] > 200 ? 'large' : r[1] > 80 ? 'medium' : 'small')] }]],
    sql: "SELECT CASE WHEN total > 200 THEN 'large'\n            WHEN total > 80  THEN 'medium'\n            ELSE 'small' END AS size,\n       count(*) AS orders\nFROM visits\nGROUP BY size", say: '“CASE is SQL’s if-else. The first rule that’s true wins, so the order of the rules matters.”', trap: 'Put `total > 80` first and nothing is ever “large”: 250 is also more than 80.' },
  { id: 'having', name: 'HAVING', ask: 'Who ordered more than twice?', cols: ['order', 'customer'], pick: (v) => [...v.four, ...v.pair].map((r) => [r[0], `no. ${r[1]}`]), w: [1, 1],
    steps: [['First make a pile per customer.', { by: (r) => r[1] }], ['Count each pile.', { by: (r) => r[1], fold: (g) => [g[0][1], g.length] }], ['HAVING tests the piles. WHERE couldn’t: it works before the piles exist.', { by: (r) => r[1], fold: (g) => [g[0][1], g.length], win: (g) => g.length > 2 }]],
    sql: 'SELECT customer, count(*) AS orders\nFROM visits\nGROUP BY customer\nHAVING count(*) > 3\nORDER BY orders DESC', say: '“WHERE filters rows before grouping. HAVING filters groups after.”', trap: '`WHERE count(*) > 3` is an error: when WHERE runs, nothing has been counted yet.' },
  { id: 'with', name: 'WITH', ask: 'What does a customer spend in total, on average?', cols: ['customer', 'total'], pick: (v) => [...v.two, ...v.one].map((r) => [`no. ${r[1]}`, r[4]]), w: [1, 1],
    steps: [['That’s two steps. First: how much did each customer spend?', { by: (r) => r[0] }], ['WITH gives that step a name, like a small table of its own.', { by: (r) => r[0], fold: (g) => [g[0][0], `R$ ${Math.round(g.reduce((a, r) => a + r[1], 0))}`] }], ['Then use it: take the average of those totals.', { fold: (g) => ['average', `R$ ${Math.round(g.reduce((a, r) => a + r[1], 0) / new Set(g.map((r) => r[0])).size)}`] }]],
    sql: 'WITH spent AS (\n  SELECT customer, sum(total) AS total\n  FROM visits\n  GROUP BY customer\n)\nSELECT count(*) AS customers, round(avg(total), 2) AS average\nFROM spent', say: '“I use WITH to name each step, so somebody else can read the query from top to bottom.” People also call it a CTE.', trap: 'You can also put the first query in brackets inside the second: a subquery. It gives the same answer, but gets hard to read.' },
  { id: 'union', name: 'UNION ALL', ask: 'How do I put two lists under each other?', cols: ['list', 'state'], pick: () => [['customers', 'SP'], ['customers', 'RJ'], ['customers', 'BA'], ['sellers', 'SP'], ['sellers', 'PR']], w: [1.3, 1],
    steps: [['Two lists: where customers live, and where sellers are.', { by: (r) => r[0] }], ['UNION ALL stacks them. Five rows, SP twice.', {}], ['UNION also removes repeats. Four rows, and more work.', { by: (r) => r[1], fold: (g) => [g[0][1], g.length > 1 ? 'was twice' : '1'] }]],
    sql: 'SELECT count(*) AS all_rows,\n       count(DISTINCT state) AS different\nFROM (SELECT state FROM orders\n      UNION ALL\n      SELECT state FROM sellers)', say: '“JOIN makes a table wider, UNION makes it longer. I use UNION ALL unless I really need repeats removed.”', trap: 'Plain UNION can silently delete real rows that happen to look the same.' },
  { id: 'rownum', name: 'ROW_NUMBER', ask: 'What was each customer’s first order?', cols: ['order', 'customer', 'bought'], pick: (v) => [...v.two, ...v.one].map((r) => [r[0], `no. ${r[1]}`, day(r[2])]).sort((a, b) => a[0] - b[0]), w: [1, 1, 1.3],
    steps: [['GROUP BY would fold the rows. We want to keep them.', {}], ['PARTITION BY puts each customer’s rows side by side. Nothing is folded.', { by: (r) => r[1] }], ['ORDER BY bought, then number them. It starts again for each customer.', { by: (r) => r[1], add: ['n', (r, i) => i + 1] }], ['Keep number 1.', { by: (r) => r[1], add: ['n', (r, i) => i + 1], hit: null, first: true }]],
    sql: 'WITH numbered AS (\n  SELECT order_id, customer, bought,\n         ROW_NUMBER() OVER (PARTITION BY customer ORDER BY bought) AS n\n  FROM visits\n)\nSELECT order_id, customer, bought\nFROM numbered\nWHERE n = 1', say: '“A window function looks at a group of rows without folding them. ROW_NUMBER with PARTITION BY is how I get the first, the latest, or one copy of each.”', trap: 'You can’t write `WHERE ROW_NUMBER() … = 1`. Windows are worked out after WHERE, so number first in a WITH.' },
  { id: 'rank', name: 'RANK', ask: 'What if two rows share a place?', cols: ['order', 'stars'], pick: () => [['A', 5], ['B', 4], ['C', 4], ['D', 3]], w: [1, 1],
    steps: [['B and C both have 4 stars.', { hit: (r) => r[1] === 4 }], ['ROW_NUMBER doesn’t care about ties: 1, 2, 3, 4. Which one is 2 is luck.', { add: ['row_number', (r, i) => i + 1] }], ['RANK shares the place, then skips one: 1, 2, 2, 4. Like the Olympics.', { add: ['rank', (r, i, g) => 1 + g.filter((x) => x[1] > r[1]).length] }], ['DENSE_RANK shares the place and skips nothing: 1, 2, 2, 3.', { add: ['dense_rank', (r, i, g) => 1 + new Set(g.filter((x) => x[1] > r[1]).map((x) => x[1])).size] }]],
    sql: 'SELECT state, count(*) AS orders,\n       ROW_NUMBER() OVER (ORDER BY count(*) DESC) AS row_number,\n       RANK()       OVER (ORDER BY count(*) DESC) AS rank,\n       DENSE_RANK() OVER (ORDER BY count(*) DESC) AS dense_rank\nFROM orders\nGROUP BY state\nORDER BY orders DESC\nLIMIT 7 OFFSET 13', say: '“They only differ when there’s a tie: ROW_NUMBER never repeats, RANK leaves a gap, DENSE_RANK doesn’t.”', trap: '“The second highest price” usually means DENSE_RANK = 2. With ROW_NUMBER you could get the highest price again.' },
  { id: 'lag', name: 'LAG', ask: 'How long since the previous order?', cols: ['customer', 'bought'], pick: (v) => [...v.two, ...v.one].map((r) => [`no. ${r[1]}`, day(r[2])]), w: [1, 1.3],
    steps: [['Each customer’s orders, oldest first.', { by: (r) => r[0] }], ['LAG looks one row up. The first order has nothing above it, so it gets NULL.', { by: (r) => r[0], add: ['before', (r, i, g) => (i ? g[i - 1][1] : null)] }]],
    sql: 'SELECT customer, bought,\n       LAG(bought) OVER (PARTITION BY customer ORDER BY bought) AS before\nFROM visits\nLIMIT 8', say: '“LAG brings the previous row’s value onto this row. LEAD does the same with the next one.”', trap: 'Forget PARTITION BY and one customer’s first order is compared with somebody else’s last.' },
  { id: 'running', name: 'Running total', ask: 'How much had they spent so far?', cols: ['bought', 'total'], pick: (v) => v.four.map((r) => [day(r[2]), r[4]]), w: [1.3, 1],
    steps: [['One customer’s orders, in order of date.', {}], ['sum() with OVER keeps every row, and adds up everything until here.', { add: ['so far', (r, i, g) => Math.round(g.slice(0, i + 1).reduce((a, x) => a + x[1], 0))] }]],
    sql: 'SELECT customer, bought, total,\n       sum(total) OVER (PARTITION BY customer ORDER BY bought) AS so_far\nFROM visits\nLIMIT 8', say: '“sum() with GROUP BY gives one row per group. sum() with OVER keeps every row, and an ORDER BY inside makes it a running total.”', trap: 'Without the ORDER BY inside OVER, every row shows the full total instead.' },
];

export function gym(ctx) {
  return game({ id: 'sql-3', title: 'Twelve moves for the interview', how: 'These come up again and again in SQL interviews, and this project uses every one of them. **Watch each move on real rows, then run it.** The practice table `visits` has 197 orders from 60 people who came back.',
    start({ body, finish }) {
      const seen = new Set(), stage = h('div', {}); let now = 0;
      const chips = MOVES.map((m, i) => h('button', { type: 'button', class: 'chip', 'data-move': m.id, onclick: () => open(i) }, h('i', { 'aria-hidden': 'true' }), m.name));
      const count = h('b', { text: 0 }); body.append(h('div', { class: 'hud' }, h('span', {}, count, 'of 12 moves run')), h('div', { class: 'chips', role: 'group', 'aria-label': 'Choose a move' }, chips), stage);
      const data = ctx.lab().then((lab) => {
        const stars = new Map(lab.reviews.rows), v = lab.visits.rows.map((r) => [...r, stars.get(r[0]) ?? null]), who = {}; v.forEach((r) => (who[r[1]] ||= []).push(r));
        const all = Object.values(who), full = all.filter((g) => g.every((r) => r[3] && r[5]));
        return { two: full.find((g) => g.length === 3), one: full.filter((g) => g.length === 3)[4], four: full.find((g) => g.length === 4), pair: full.filter((g) => g.length === 3)[7].slice(0, 2), gap: all.find((g) => g.some((r) => !r[3])), noreview: [...full.filter((g) => g.length === 3)[2].slice(0, 2), ...all.find((g) => g.some((r) => !r[5]))] };
      });
      async function open(i) {
        now = i; const m = MOVES[i], v = await data; if (now !== i) return;
        chips.forEach((c, j) => { c.setAttribute('aria-pressed', String(j === i)); });
        const rows = m.pick(v), b = board(m.cols, rows, m.w), cap = P(m.steps[0][0]), dots = h('span', { class: 'small muted' }); let s = 0;
        const draw = () => { const [text, st] = m.steps[s]; cap.replaceChildren(...rich(text)); b.show(st); if (st.first) { b.el.querySelectorAll('.gb-row:not(.gb-head)').forEach((e) => { const f = e.x.textContent === '1'; e.style.background = f ? 'var(--tape)' : '#fff'; e.style.opacity = f ? 1 : 0.35; }); } dots.textContent = `${s + 1} of ${m.steps.length}`; back.disabled = !s; next.textContent = s === m.steps.length - 1 ? 'Watch again' : 'Next'; };
        const back = btn('Back', () => { s--; draw(); }, 'slim'), next = btn('Next', () => { s = (s + 1) % m.steps.length; draw(); }, 'slim go');
        const ta = h('textarea', { class: 'code', rows: Math.max(5, m.sql.split('\n').length + 1), spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': `${m.name} query` }), msg = line(), out = h('div', {}); ta.value = m.sql;
        const run = async () => { msg.set('Running…'); try { const r = (await engine(ctx)).run(ta.value); msg.set(`${fmt.int(r.rows.length)} row${r.rows.length === 1 ? '' : 's'}${r.rows.length > 7 ? ', showing 7' : ''}. Change something and run it again.`, 'good'); out.replaceChildren(r.cols.length ? table(r.cols, r.rows.slice(0, 7)) : ''); if (!seen.has(i)) { seen.add(i); count.textContent = seen.size; chips[i].classList.add('done'); if (seen.size === MOVES.length) finish(3, 'All twelve moves', 'Those are the moves behind most SQL interview questions. The last station asks you about them, with new rows every time.'); } if (seen.size < MOVES.length) { nextMove.hidden = false; } } catch (e) { msg.set(friendly(e.message), 'bad'); out.replaceChildren(); } };
        ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
        const nextMove = btn('Next move', () => { let j = i; do j = (j + 1) % MOVES.length; while (seen.has(j)); open(j); chips[j].scrollIntoView({ block: 'nearest', inline: 'center' }); }, 'slim'); nextMove.hidden = true;
        stage.replaceChildren(h('div', { class: 'move', 'data-lesson': m.id }, h('h3', { text: m.ask }), h('div', { class: 'two' }, h('div', { class: 'stack' }, b.el, cap, h('div', { class: 'row' }, back, next, dots)), h('div', { class: 'stack' }, ta, h('div', { class: 'row' }, btn('Run it', run, 'go'), nextMove), msg.el, out)),
          h('div', { class: 'saybox' }, h('div', {}, h('b', { text: 'Say it in an interview' }), P(m.say)), h('div', {}, h('b', { text: 'Watch out' }), P(m.trap)))));
        draw(); if (!calm()) stage.firstChild.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
      body.closest('.game').lesson = (id) => { const i = MOVES.findIndex((m) => m.id === id); if (i >= 0) open(i); };
      open(0);
    } });
}
