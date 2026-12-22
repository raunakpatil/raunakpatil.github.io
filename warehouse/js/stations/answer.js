// The answer: who was late, what to do about it, a last test without help, a slip to keep, and how to build it all.
import { h, P, block, btn, sql, fmt, table, facts } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';
import { progress } from '../lib/progress.js';
import { letters } from '../lib/motion.js';
import { engine, friendly } from '../lib/engine.js';
import { playground } from './sql.js';
import { GAMES as ALL } from '../lib/games.js';
const GAMES = ALL.filter((g) => g !== 'interview');      // the slip is for the road up to here
import { QA } from '../content.js';
import { corner } from '../interview/notes.js';

const REPO = 'https://github.com/raunakpatil/olist-ecommerce-data-warehouse';

export async function build(root, ctx) {
  const [play, lab] = await Promise.all([ctx.play(), ctx.lab()]), L = Object.fromEntries(play.late.groups.map((g) => [g.is_late, g]));
  const big = (v, t, c) => h('div', { style: 'flex:1 1 220px' }, h('div', { style: `font:800 clamp(64px,12vw,124px)/.95 var(--display);letter-spacing:-.06em;color:${c}`, text: v }), h('p', { style: 'font-weight:600', text: t }));
  const title = h('h1', { text: 'Two whole stars' });
  root.append(h('header', { style: 'padding-top:26px' }, h('p', { class: 'muted', text: 'What does a late parcel cost the shop?' }), title,
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:18px 40px;margin:22px 0 10px' }, big(`${L[false].avg_score}★`, `when it’s on time (${fmt.int(L[false].orders)} orders)`, 'var(--go)'), big(`${L[true].avg_score}★`, `when it’s late (${fmt.int(L[true].orders)} orders)`, '#d92b45')),
    P('More than half of late orders get one star. People whose first order came late are also a quarter less likely to buy again: 3.05% come back, against 4.09%. You can defend these numbers, because you’ve seen how every one of them was made.')));

  letters(title, { swoosh: true, delay: 520 });

  root.append(h('section', { class: 'block' }, game({ id: 'answer', title: 'Close the case', how: 'Back to order 4190 and its angry customer. Here is everything the warehouse knows. **Tap the moment it went wrong.**',
    start({ body, finish }) {
      let slips = 0; const msg = line(), T = [
        ['8 Dec, 11:38', 'Bought', 'Nothing wrong yet. The shop promised 11 January, which leaves almost five weeks.'],
        ['9 Dec, 02:36', 'Payment approved', 'Fifteen hours later. The customer did their part.'],
        ['11 Jan', 'Promised delivery day', 'By now it was too late, but the reason is something else. When did the parcel leave the seller?'],
        ['12 Jan, 00:35', 'Seller hands it to the courier', null],
        ['31 Jan, 19:08', 'Delivered', 'The trip was long, 1,537 km. But the promise was already broken before the courier ever touched it.']];
      const bs = T.map(([d, t, no]) => { const b = h('button', { type: 'button', class: 'opt', style: 'display:grid;grid-template-columns:112px 1fr;gap:10px;align-items:center;text-align:left', onclick: () => { if (no) { slips++; b.disabled = true; shake(b); msg.set(no, 'bad'); return; } bs.forEach((x) => { x.disabled = true; }); b.classList.add('right'); msg.set('There it is. The seller posted it the day after it should have arrived.', 'good'); finish(slips === 0 ? 3 : slips === 1 ? 2 : 1, 'The seller, not the courier', 'And it isn’t a one-off: 329 orders were handed over after the day they were promised for. When a seller misses the posting deadline, **20.8%** of orders arrive late. When they don’t, 5.4%.'); } }, h('span', { class: 'mono small', text: d }), h('b', { text: t })); return b; });
      body.append(h('div', { style: 'display:grid;gap:8px' }, bs), msg.el);
    } })));

  root.append(block('So what should the shop do?', 'An analysis isn’t finished until someone can act on it.', h('div', { class: 'ba' }, [
    ['Promise dates you can keep', 'Arriving three weeks early earns barely more stars than one week early: 4.31 against 4.26. So a safer date costs little, and a broken one costs two stars.'],
    ['Watch when sellers post', 'You know a seller is late days before the review arrives. Warn them, then show them less often.'],
    ['Write to the big spenders who went quiet', '14,170 people who spent well once, about nine months ago. They account for 27% of all sales.']].map(([t, d]) => h('div', {}, h('h3', { text: t }), h('p', { style: 'margin-top:6px', text: d }))))));
  root.append(h('p', { class: 'small muted', style: 'margin-top:12px', text: 'To be fair to the data: it shows that late parcels and low stars go together, very strongly. To prove that a better date raises the score, the shop should try it on half its customers and compare.' }));

  root.append(corner('answer'));
  root.append(h('section', { class: 'block' }, exam(ctx)));
  root.append(slip());
  root.append(block('Keep asking', 'The practice database is still here. Try something nobody has asked yet.', playground(ctx, lab, 'SELECT state, count(*) AS orders,\n       avg(delivered > promised) * 100 AS percent_late\nFROM orders\nGROUP BY state\nHAVING count(*) >= 20\nORDER BY percent_late DESC')));
  root.append(guide());
}

// ---- last exercise: write real SQL, checked by comparing answers, not wording ----
function exam(ctx) {
  const Q = [
    ['How many orders arrived late?', 'SELECT count(*)\nFROM orders\nWHERE delivered > promised', 'An order is late when `delivered` is bigger than `promised`. Count those rows.', 'SELECT count(*)\nFROM orders\nWHERE ', 'You just defined “late” in your own words.'],
    ['What’s the average number of stars for late orders?', 'SELECT avg(stars)\nFROM orders\nWHERE delivered > promised', 'Almost the same query. Swap `count(*)` for `avg(stars)`.', 'SELECT \nFROM orders\nWHERE ', 'Close to the real 2.27, from a sample of only 1,500 orders.'],
    ['Now both groups in one table: average stars for late and for on-time orders.', 'SELECT delivered > promised, avg(stars)\nFROM orders\nGROUP BY delivered > promised', 'Use the comparison itself as a column: `SELECT delivered > promised, avg(stars)`, and then `GROUP BY` the same thing.', 'SELECT \nFROM orders\nGROUP BY ', 'That is the whole project in three lines.'],
  ];
  return game({ id: 'answer-2', title: 'Now you write it', how: 'No tiles this time. Three questions, a real database, and an empty page. The table is called `orders` and has `order_id`, `city`, `state`, `bought`, `promised`, `delivered`, `stars` and `total`.',
    start({ body, finish }) {
      let i = 0, hints = 0; const area = h('div', { class: 'stack' }); body.append(area);
      const next = () => {
        const [q, sol, hint, start, praise] = Q[i], ta = h('textarea', { class: 'code', rows: 5, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Your query' }), msg = line(), out = h('div', {}), more = h('div', { class: 'row' }); ta.value = start; let used = 0;
        // compare numbers only, in any order, so a different wording or an extra label column still counts
        const nums = (r) => r.rows.map((x) => x.filter((v) => typeof v === 'number' && !(i === 2 && (v === 0 || v === 1))).map((v) => Math.round(v * 10) / 10));
        const run = async () => { let r; const db = await engine(ctx); try { r = db.run(ta.value); } catch (e) { msg.set(friendly(e.message), 'bad'); out.replaceChildren(); return; }
          out.replaceChildren(r.cols.length ? table(r.cols, r.rows.slice(0, 8)) : ''); const want = nums(db.run(sol)).map((w) => w[0]).sort((a, b) => a - b), got = nums(r), ok = got.length === want.length && want.every((w) => got.some((g) => g.includes(w)));
          if (!ok) { msg.set(r.rows.length > want.length ? `It runs, but gives ${fmt.int(r.rows.length)} rows. We’re looking for ${want.length}.` : 'It runs, but that isn’t the answer yet.', 'bad'); return; }
          runB.disabled = hintB.disabled = true; msg.set(praise, 'good'); const go = btn(i < 2 ? 'Next question' : 'Done', () => { if (++i < 3) next(); else finish(hints === 0 ? 3 : hints <= 2 ? 2 : 1, 'You can write SQL', 'The real thing runs on 96,470 orders instead of 1,500, but it’s the same query. You started this page by checking twelve parcels by eye.'); }, 'go'); more.replaceChildren(go); go.focus({ preventScroll: true }); };
        const hintB = btn('Give me a hint', () => { hints++; if (!used) { used = 1; msg.el.className = 'say-line'; msg.el.replaceChildren(...P(hint).childNodes); hintB.textContent = 'Show me the query'; } else { ta.value = sol; msg.set('Read it line by line, then run it.'); hintB.disabled = true; } }, 'slim'), runB = btn('Run it', run, 'go');
        ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
        area.replaceChildren(h('p', { class: 'small muted', text: `Question ${i + 1} of 3` }), h('h3', { text: q }), ta, h('div', { class: 'row' }, runB, hintB), msg.el, out, more);
      };
      next();
    } });
}

// ---- delivery slip: drawn on a canvas so it can be saved as a picture ----
function slip() {
  const W = 1200, H = 675, c = h('canvas', { width: W, height: H, role: 'img', style: 'width:100%;height:auto;display:block;border-radius:var(--r)' }), g = c.getContext('2d'), todo = h('div', { class: 'stack' });
  const asked = Object.values(QA).flat().length;
  const draw = async () => {
    await Promise.all(['800 90px "Barlow"', '700 26px "Barlow"', '400 26px "Barlow"', '600 26px "Barlow"', '400 24px "Overpass Mono"'].map((f) => document.fonts.load(f))).catch(() => {});
    const p = progress.get(), won = GAMES.reduce((a, k) => a + (p.stamps[k] || 0), 0), max = GAMES.length * 3, q = Object.values(p.qa), right = q.reduce((a, b) => a + b, 0), played = GAMES.filter((k) => p.stamps[k]).length, all = played === GAMES.length;
    const ink = '#0d0b2e', t = (s, x, y, f, col = '#fff', a = 'left') => { g.font = f; g.fillStyle = col; g.textAlign = a; g.fillText(s, x, y); };
    const card = (col, x, y, w, hh, r, turn = 0) => { g.save(); g.translate(W / 2, H / 2); g.rotate(turn); g.translate(-W / 2, -H / 2); g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, hh, r); g.fill(); g.restore(); };
    g.clearRect(0, 0, W, H); card('#f6f5f1', 0, 0, W, H, 0); card('#ff8358', 92, 62, 1016, 551, 38, -0.05); card('#c8fb5b', 92, 62, 1016, 551, 38, 0.04); card('#5546f5', 92, 62, 1016, 551, 38);
    t('Olist Warehouse Explorer', 140, 124, '700 28px Barlow'); t(all ? 'Delivered' : 'In transit', 134, 238, '800 112px "Barlow"'); t(all ? 'Learned to turn messy files into an answer you can trust.' : `${played} of ${GAMES.length} games played so far.`, 140, 288, '400 28px Barlow', '#e4e0ff', 'left');
    [[`${won} of ${max}`, 'stamps'], [`${right} of ${asked}`, 'questions right']].forEach(([a, b], i) => { const x = 140 + i * 290; t(a, x, 388, '800 56px "Barlow"'); t(b, x, 424, '400 26px Barlow', '#e4e0ff'); });
    // your own coil: every stamp adds one ring
    for (let i = 0; i < max; i++) { const a = i / max * Math.PI * 2 - Math.PI / 2, r = 100 + 14 * Math.cos(3 * a), on = i < won; g.save(); g.translate(925 + Math.cos(a) * r, 262 + Math.sin(a) * r); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 40, 11, 0, 0, 7); g.strokeStyle = on ? ['#ffffff', '#c8fb5b', '#8ef0dc', '#ff9de6', '#d3caff'][i % 5] : 'rgba(255,255,255,.17)'; g.lineWidth = on ? 3.5 : 2; g.stroke(); g.restore(); }
    card('#ffffff', 108, 464, 984, 133, 24); g.strokeStyle = '#cdc8ea'; g.lineWidth = 3; g.setLineDash([9, 8]); g.beginPath(); g.moveTo(108, 464); g.lineTo(1092, 464); g.stroke(); g.setLineDash([]);
    GAMES.forEach((k, i) => { const n = p.stamps[k] || 0, x = 154 + i * (893 / (GAMES.length - 1)), y = 512; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fillStyle = n === 3 ? '#c8fb5b' : n ? '#efffc8' : '#fff'; g.fill(); if (n < 3) { g.lineWidth = 2.5; g.strokeStyle = n ? '#a6d93d' : '#cdc8ea'; g.stroke(); } if (n) t(n, x, y + 8, '700 22px "Barlow"', ink, 'center'); });
    t('One circle per game, one ring per stamp', 140, 572, '600 23px Barlow', ink); t('order 4190', 1060, 572, '400 23px "Overpass Mono"', '#4f4b70', 'right');
    c.setAttribute('aria-label', `${all ? 'Delivered' : 'In transit'}. ${won} of ${max} stamps, ${right} of ${asked} questions right, ${played} of ${GAMES.length} games played.`);
    const left = GAMES.filter((k) => !p.stamps[k]), st = [...new Set(left.map((k) => k.split('-')[0]))].filter((s) => s !== 'answer'); save.hidden = !played;
    todo.replaceChildren(h('h3', { text: st.length ? 'Still waiting for you' : 'What you can do now' }), st.length ? h('div', { class: 'row' }, st.map((s) => h('a', { class: 'btn slim', href: `#${s}`, text: { start: 'Problem', sql: 'SQL', load: 'Load', check: 'Check', clean: 'Clean', model: 'Model', ask: 'Ask', speed: 'Speed up', dbt: 'Rebuild', daily: 'Run nightly', lock: 'Lock up' }[s] }))) : h('ul', { style: 'margin:0;padding-left:20px' }, ['Read a query, and write a simple one', 'Say what’s wrong with a data file, and how to prove it', 'Tell a fact from a dimension, and spot a double count', 'Explain what an index, a transaction and a watermark are for', 'Take a question from raw files to an answer someone can act on'].map((x) => h('li', { text: x }))));
  };
  const save = btn('Save as picture', () => c.toBlob((b) => { const a = h('a', { href: URL.createObjectURL(b), download: 'warehouse-delivery-slip.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }), 'go');
  const reset = btn('Start over', () => { if (reset.dataset.sure) { progress.reset(); location.hash = '#start'; location.reload(); } else { reset.dataset.sure = 1; reset.textContent = 'Erase all my stamps?'; setTimeout(() => { delete reset.dataset.sure; reset.textContent = 'Start over'; }, 4000); } }, 'slim');
  draw(); progress.onChange(draw);
  return block('Your delivery slip', 'Fills up as you play. It’s stored only in this browser.', h('div', { class: 'two wide done' }, h('div', { style: 'border-radius:var(--R);overflow:hidden;box-shadow:var(--lift)' }, c), h('div', { class: 'panel stack' }, todo, h('div', { class: 'row' }, save, reset))));
}

// ---- build it yourself ----
function guide() {
  const S = [
    ['Install three free tools', 'Docker runs the database, Python runs the scripts, Git fetches the code. On a Mac or Linux, install them from their websites.', 'winget install Docker.DockerDesktop\nwinget install Python.Python.3.13\nwinget install Git.Git', 'All three open without an error.'],
    ['Get the code', 'Every query you’ve seen is in here.', `git clone ${REPO}.git\ncd olist-ecommerce-data-warehouse`, 'Folders called sql, dbt, scripts and docs.'],
    ['Download the data', 'On Kaggle, search for “Brazilian E-Commerce Public Dataset by Olist”. Unzip the nine files into data/raw.', '', 'data/raw/olist_orders_dataset.csv and eight more.'],
    ['Start the database', 'One command, and PostgreSQL is running on your computer.', 'copy .env.example .env\ndocker compose up -d', 'docker ps shows olist_pg as healthy.'],
    ['Build the whole warehouse', 'Loads, checks, cleans, models, analyses, locks. The stations you walked through, in order.', '.\\scripts\\run_all.ps1', 'About two minutes, then “Pipeline rebuilt”.'],
    ['Ask it something', 'You know enough SQL for this.', 'docker exec -it olist_pg psql -U olist -d olist_dw\n\nSELECT * FROM analytics.v_monthly_kpis;', 'Twenty months of orders and sales.'],
    ['Do it again with dbt', 'The same warehouse from blueprints.', 'python -m venv .venv\n.\\.venv\\Scripts\\pip install -r dbt\\requirements.txt\n.\\scripts\\run_dbt.ps1 deps\n.\\scripts\\run_dbt.ps1 build', 'PASS=110 WARN=0 ERROR=0'],
  ];
  return block('Build the real one', 'Everything here is open. An afternoon is enough.', h('div', { class: 'panel' }, S.map(([t, why, cmd, see], i) => h('details', { style: `padding:12px 0;${i ? 'border-top:1px solid var(--hair)' : ''}` }, h('summary', { style: 'cursor:pointer;font-weight:600;font-size:18px;min-height:32px', text: `${i + 1}. ${t}` }), h('div', { class: 'stack', style: 'padding-top:10px' }, h('p', { text: why }), cmd && sql(cmd), cmd && h('div', {}, copy(cmd)), h('p', { class: 'small muted', text: `You should see: ${see}` }))))),
    h('div', { class: 'row', style: 'margin-top:16px' }, h('a', { class: 'btn go', href: REPO, text: 'Open the project on GitHub' })));
}
const copy = (t) => { const b = btn('Copy', async () => { try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text to copy it'; } setTimeout(() => { b.textContent = 'Copy'; }, 1600); }, 'slim'); return b; };
