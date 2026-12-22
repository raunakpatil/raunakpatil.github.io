// Loading dock: toss the crates, race COPY, and pull the plug halfway through.
import { h, P, H2, block, btn, fmt, sql, sleep, facts } from '../lib/ui.js';
import { game, line } from '../lib/game.js';

export async function build(root, ctx) {
  const site = await ctx.site(), tables = site.raw.map((t) => ({ name: t.name, rows: t.rows })), total = tables.reduce((s, t) => s + t.rows, 0);

  root.append(h('section', { class: 'block' }, game({ id: 'load', title: 'Unload the truck', how: 'Nine crates, one for each file. **Grab one and drop it on the chrome drum**. That’s [[postgres|Postgres]], our database. Bigger crates hold more rows.',
    start({ body, finish }) {
      const rows = h('b', { text: '0' }), n = h('b', { text: '0/9' }), secs = h('b', { text: '0' }), msg = line();
      const box = h('div', { class: 'stage', style: 'height:min(520px,70vh)' }, h('div', { class: 'hint', text: 'Drag a crate, let go above the drum' }));
      const auto = btn('Load the rest for me', () => { auto.disabled = true; api.then((a) => a.auto()); }, 'slim');
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'crates'), h('span', {}, rows, 'rows'), h('span', {}, secs, 'sec')), box, msg.el, h('div', { class: 'row', style: 'margin-top:10px' }, auto));
      let sum = 0, t0 = 0, clock = 0;
      const api = import('../scenes/toss.js').then((m) => m.toss(box, tables, {
        onLoad(c, k) { if (!t0) { t0 = performance.now(); clock = setInterval(() => { secs.textContent = Math.round((performance.now() - t0) / 1000); }, 300); } sum += c.rows; rows.textContent = fmt.int(sum); n.textContent = `${k}/9`; msg.set(`${c.name}: ${fmt.int(c.rows)} rows in.`, 'good'); },
        onDone(hand) { clearInterval(clock); auto.disabled = true; const s = Math.round((performance.now() - t0) / 1000); finish(hand >= 9 && s <= 45 ? 3 : hand >= 5 ? 2 : 1, `${fmt.int(sum)} rows are in the building`, `You placed ${hand} of 9 crates by hand${hand ? ` in ${s} seconds` : ''}. Postgres has a command for exactly this, called [[copy|COPY]]. It takes a whole crate at a time and loads all nine files in about 2 seconds.`); },
      }));
      box.toss = api;
    } })));

  root.append(h('section', { class: 'block' }, race(total)));
  root.append(block('What if the power goes halfway?', 'Start loading, then **pull the plug**. A [[transaction]] means “all of it, or none of it”. Try it with one and without one.', plug(tables)));
  root.append(block('The real thing', 'These six lines load a whole file. The grey notes on the right say what each line does. Nothing gets cleaned here. That comes later, on purpose.', h('div', { class: 'panel two' },
    sql("BEGIN;                     -- all or nothing starts here\nTRUNCATE raw.orders;       -- empty it, so re-running is safe\nCOPY raw.orders\nFROM '/data/raw/olist_orders_dataset.csv'\nWITH (FORMAT csv, HEADER true);\nCOMMIT;                    -- now it counts"),
    h('div', { class: 'stack' }, P('**Every column is loaded as text**, even prices and dates. Text accepts anything, so one odd value can’t stop the load.'), P('**The table is emptied first.** Run this twice and you still have 99,441 orders, not double. That’s called being [[idempotent]].'), P('**Then count.** The file has 99,441 lines and the table has 99,441 rows. All nine match.')))));
}

function race(total) {
  const SECS = 8;
  return game({ id: 'load-race', title: 'Can you beat COPY?', how: `Each tap puts **one row** into the database. You have ${SECS} seconds. Then [[copy|COPY]], the database’s own fast loader, takes its turn.`,
    start({ body, finish }) {
      let n = 0, on = false, end = 0;
      const mine = h('div', { style: 'height:26px;background:var(--tape);width:2px;border-radius:2px;transition:width .1s' }), theirs = h('div', { style: 'height:26px;background:var(--raw);width:2px;border-radius:2px;transition:width 2s linear' });
      const count = h('b', { text: '0' }), left = h('b', { text: SECS }), copy = h('b', { text: '0' });
      const tap = btn('INSERT one row', () => { if (!on) { if (end) return; on = true; end = performance.now() + SECS * 1000; tick(); } n++; count.textContent = n; mine.style.width = `${Math.min(100, n)}%`; }, 'go'); tap.style.cssText = 'width:100%;min-height:96px;font:700 30px/1 var(--display);user-select:none;-webkit-user-select:none';
      const tick = () => { const s = Math.max(0, (end - performance.now()) / 1000); left.textContent = Math.ceil(s); if (s > 0) return setTimeout(tick, 100); on = false; tap.disabled = true; go(); };
      const go = async () => { theirs.style.width = '100%'; const t0 = performance.now(); while (performance.now() - t0 < 2000) { copy.textContent = fmt.int(total * Math.min(1, (performance.now() - t0) / 2000)); await sleep(50); } copy.textContent = fmt.int(total);
        finish(n >= 45 ? 3 : n >= 25 ? 2 : 1, `You: ${n} rows. COPY: ${fmt.int(total)}.`, `At your speed the truck would take **${fmt.span((total / Math.max(1, n)) * SECS)}** to unload. Every INSERT is a separate trip: open the door, carry one row, close the door. COPY keeps the door open.`); };
      body.append(h('div', { class: 'hud' }, h('span', {}, left, 'seconds left')), tap, h('div', { class: 'stack', style: 'margin-top:14px' }, h('div', {}, h('div', { class: 'hud', style: 'margin:0' }, h('span', {}, count, 'you')), mine), h('div', {}, h('div', { class: 'hud', style: 'margin:0' }, h('span', {}, copy, 'COPY')), theirs)));
    } });
}

function plug(tables) {
  let safe = true, run = 0, copies = tables.map(() => 0);
  const cells = tables.map((t) => h('div', { style: 'border:1.5px solid var(--line);border-radius:13px;padding:8px 10px;min-height:62px;transition:background .25s;min-width:0' }, h('b', { class: 'mono small', style: 'display:block;overflow:hidden;text-overflow:ellipsis', text: { geolocation: 'map', order_items: 'items', order_payments: 'payments', order_reviews: 'reviews', product_category_translation: 'names' }[t.name] || t.name }), h('span', { class: 'small', text: 'empty' })));
  const msg = line(), draw = (tent = false) => cells.forEach((c, i) => { const n = copies[i]; c.lastChild.textContent = !n ? 'empty' : n === 1 ? (tent ? 'not final' : 'loaded') : `${n} times!`; c.style.background = !n ? '' : n > 1 ? 'var(--bad-bg)' : tent ? 'var(--tape-2)' : 'var(--good-bg)'; });
  const go = btn('Start loading', async () => {
    const me = ++run; go.disabled = true; cut.disabled = false; const before = [...copies]; if (safe) copies = tables.map(() => 0);
    msg.set(safe ? 'Loading inside a transaction…' : 'Loading, one file after another…');
    for (let i = 0; i < tables.length; i++) { await sleep(420); if (me !== run) return; copies[i]++; draw(safe); }
    draw(); cut.disabled = true; go.disabled = false; msg.set(copies.some((c) => c > 1) ? 'Finished, but the files that made it in the first time are now in there twice.' : 'All nine are in, exactly once. Load again and pull the plug this time.', copies.some((c) => c > 1) ? 'bad' : 'good');
  }, 'go');
  const cut = btn('Pull the plug', () => { run++; cut.disabled = true; go.disabled = false; const got = copies.filter(Boolean).length; if (safe) { copies = tables.map(() => 0); draw(); msg.set('Everything is undone. The tables look as if nothing happened, so you can simply start again.', 'good'); } else { draw(); msg.set(`${got} of 9 files are in, the rest aren’t. Now start loading again and see what happens to those ${got}.`, 'bad'); } }); cut.disabled = true;
  const sw = [['With a transaction', true], ['Without', false]].map(([t, v]) => { const b = btn(t, () => { run++; safe = v; copies = tables.map(() => 0); draw(); go.disabled = false; cut.disabled = true; sw.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); msg.set(''); }, 'slim'); b.setAttribute('aria-pressed', String(v)); return b; });
  draw();
  return h('div', { class: 'panel stack' }, h('div', { class: 'row' }, sw), h('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px' }, cells), h('div', { class: 'row' }, go, cut), msg.el);
}
