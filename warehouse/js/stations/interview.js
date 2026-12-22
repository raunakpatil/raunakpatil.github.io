// The last station: an interview that never asks the same question twice.
import { h, P, btn, sql, table, rich, block, H2, calm, jump } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';
import { progress } from '../lib/progress.js';
import { letters, party, tick } from '../lib/motion.js';
import { engine, friendly } from '../lib/engine.js';
import { machine, draw } from '../interview/questions.js';
import { NOTES } from '../interview/notes.js';
import { MOVES } from '../games/gym.js';
import { PANEL } from '../scenes/panel.js';

const plan = (s) => s.split(' ').map((x) => ({ level: +x[0], kind: { w: 'write', s: 'say' }[x[1]] || 'pick' }));
const ROLES = [
  { id: 'junior', name: 'Junior analyst', text: 'The basics, one easy query to write, and how you talk about your work.', color: 'var(--analytics)', plan: plan('1 1 1 1w 2 2 2 3s 3s 3') },
  { id: 'analyst', name: 'Data analyst', text: 'Joins, groups, windows, and two queries to write.', color: 'var(--staging)', plan: plan('1 1 1w 2 2 2 2w 3s 3 3') },
  { id: 'engineer', name: 'Data engineer', text: 'Fewer basics. More indexes, night jobs, and things that go wrong.', color: 'var(--raw)', plan: plan('1 1 2 2 2w 3 3 3s 3 3') },
];
const TABLES = { orders: 'order_id, city, state, bought, promised, delivered, stars, total', items: 'order_id, seller_id, category, price, freight', sellers: 'seller_id, city, state', visits: 'order_id, customer, bought, delivered, total', reviews: 'order_id, stars' };
const YES = ['Exactly.', 'Right.', 'Good answer.', 'Yes. That’s it.', 'I like that.'], NO = ['Hmm. Look again.', 'Not quite. One more try.', 'Careful. Think it through.'], HALF = ['There you go.', 'Got it on the second try.', 'Yes, that’s better.'];
const any = (a) => a[Math.floor(Math.random() * a.length)];

// Where was this taught? Every topic has exactly one lesson, and the link opens it.
const STATION = { start: 'The problem', sql: 'Learn SQL', load: 'Load', check: 'Check', clean: 'Clean', model: 'Model', ask: 'Ask', speed: 'Speed up', dbt: 'Rebuild', daily: 'Run nightly', lock: 'Lock up', answer: 'Deliver the answer' };
const SHORT = { missions: 'First queries', 'order-of-work': 'Order of work', 'pick-clause': 'Words to SQL', raw: 'Raw first', txn: 'Transactions', 'copy-why': 'COPY', silent: 'Silent errors', dupes: 'Duplicates', persons: 'Counting people', outlier: 'Median', keepraw: 'Keep the raw', dedupe: 'Keep the latest', grain: 'Grain', factdim: 'Fact or dimension', fanout: 'Fan-out', keys: 'Keys', star: 'Star schema', cause: 'Cause or not', avgavg: 'Averages', cohort: 'Cohorts', explain: 'Slow queries', composite: 'Choosing an index', writecost: 'Cost of an index', matview: 'Stored answers', partition: 'Partitions', ref: 'dbt', dag: 'Build order', tests: 'Testing data', watermark: 'Watermark', upsert: 'Upsert', idem: 'Run it twice', scd2: 'Old versions', least: 'Access', rls: 'Row security', failclosed: 'Failing closed', talk: 'Your project', hard: 'A hard bug', scale: 'More data', dontknow: 'Not knowing' };
export function lesson(topic) {
  if (topic === 'missions') return { at: 'sql', name: SHORT.missions };
  const m = MOVES.find((x) => x.id === topic); if (m) return { at: 'sql', name: m.name };
  const at = Object.keys(NOTES).find((s) => NOTES[s].some((n) => n[0] === topic)); if (!at) throw new Error(`no lesson for ${topic}`);
  return { at, name: SHORT[topic] || topic };
}
const learnLink = (topic, text) => { const l = lesson(topic); return h('a', { href: `#${l.at}/${topic}`, text: text || `${l.name}, in “${STATION[l.at]}”` }); };

export async function build(root, ctx) {
  const title = h('h1', { text: 'Your job interview' });
  root.append(h('header', { style: 'padding-top:26px' }, h('p', { class: 'muted', text: 'Everything you’ve learned, in ten questions' }), title,
    P('Three people want to know if you can do the job. Ten questions, new ones **every time**: the values come from 1,500 real orders, and the site remembers what it has already asked you. Everything they ask was taught in one of the twelve stations, and each answer links back to its lesson.', 'lead')));
  letters(title, { swoosh: true, delay: 520 });
  root.append(h('section', { class: 'block' }, round(ctx)));
  root.append(block('Before a real interview', 'Four things that help as much as knowing SQL.', h('div', { class: 'ba' }, [
    ['Say what you’re thinking', 'Silence looks like being stuck. “One row per state, so I need GROUP BY” already earns you points.'],
    ['Ask what a row is', '“Is this one row per order, or per item?” Good analysts ask it first, and interviewers wait for it.'],
    ['Check your own result', 'Read the numbers out loud. Do they make sense? Finding your own mistake is better than having none.'],
    ['Bring this project', 'The code is public. Open one file you like, and be ready to explain why you wrote it that way.']].map(([t, d]) => h('div', {}, h('h3', { text: t }), h('p', { style: 'margin-top:6px', text: d }))))));
  root.append(h('div', { class: 'row done', style: 'margin-top:26px' }, h('a', { class: 'btn', href: 'https://github.com/raunakpatil/olist-ecommerce-data-warehouse', target: '_blank', rel: 'noopener', text: 'See the project’s code' }), h('a', { class: 'btn', href: '#start', text: 'Back to the first station' })));
}

function round(ctx) {
  let room = null, bank = null;
  return game({ id: 'interview', title: 'The interview', how: 'You get **two tries** per question. The first try earns 2 points, the second earns 1. Pick the job you’re going for.',
    start({ body, finish }) {
      const box = h('div', { class: 'stage iv-stage' }), bubble = h('p', { class: 'bubble', role: 'status' }), card = h('div', { class: 'iv-card' }), dots = h('ol', { class: 'iv-dots', 'aria-label': 'Questions' }), grid = h('div', { class: 'iv' }, h('div', { class: 'iv-left' }, box, bubble), h('div', {}, dots, card));
      body.append(grid); const say = (t) => { bubble.textContent = t; if (!calm()) bubble.animate([{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.35,.35,1)' }); };
      room = null; const scene = import('../scenes/panel.js').then((m) => { room = m.panel(box); return room; }).catch((e) => { console.error(e); box.remove(); });
      say('Nice to meet you. Which job is it?');
      const p = progress.get(), n = Object.keys(p.asked).length;
      card.append(h('div', { class: 'roles' }, ROLES.map((r) => h('button', { type: 'button', class: 'role', style: `--c:${r.color}`, onclick: () => go(r) }, h('b', { text: r.name }), h('span', { text: r.text }), h('small', { text: p.best[r.id] ? `Your best: ${p.best[r.id]} of 20` : 'Not tried yet' })))), n > 0 ? h('p', { class: 'small muted', style: 'margin-top:12px', text: `You’ve been asked ${n} questions so far. None of them will come back.` }) : '');

      async function go(role) {
        card.replaceChildren(h('p', { class: 'muted', text: 'They’re reading your letter…' }));
        const lab = await ctx.lab(); bank ||= machine(lab); await scene; room?.clear();
        const Q = draw(bank, role.plan, progress.get().asked), log = []; let i = 0, who = -1;
        const paint = () => dots.replaceChildren(...Q.map((q, k) => h('li', { class: `${k === i ? 'now ' : ''}${log[k] ? ['bad', 'half', 'good'][log[k].pts] : ''}`, style: `--c:${PANEL[q.level - 1].hex}`, 'aria-label': `Question ${k + 1}${log[k] ? `: ${log[k].pts} points` : ''}` })));
        const next = () => {
          if (i >= Q.length) return end();
          const q = Q[i]; progress.ask(q.key); paint();
          if (q.level - 1 !== who) { who = q.level - 1; room?.to(who); say(['Hi, I’m Bia. Let’s start easy.', 'Téo here. Let’s look at some SQL.', 'Dr. Lima. I run the data team. My turn.'][who]); } else { room?.mood('ask'); say(any(['Next one.', 'Let’s go on.', 'And this?', 'Here’s another.'])); }
          card.replaceChildren(question(q, ctx, room, say, (pts) => { log[i] = { q, pts }; paint(); room?.print(lesson(q.topic).name, pts); }, () => { i++; next(); if (grid.getBoundingClientRect().top < 70 || grid.getBoundingClientRect().top > innerHeight * 0.5) jump(grid); }, i === Q.length - 1, i + 1));
          if (!calm()) card.firstChild.animate([{ opacity: 0, transform: 'translateX(40px) rotate(1.5deg)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,1.2,.35,1)' });
        };
        const end = () => {
          const pts = log.reduce((a, x) => a + x.pts, 0), st = pts >= 16 ? 3 : pts >= 11 ? 2 : 1; progress.scored(role.id, pts);
          const weak = [...new Map(log.filter((x) => x.pts < 2).map((x) => [x.q.topic, x])).values()];
          card.replaceChildren(); dots.replaceChildren(); if (st === 3) { room?.party(); say('Welcome to the team!'); } else { room?.mood(st === 2 ? 'half' : 'ask'); say(st === 2 ? 'We’d like to see you again.' : 'Not yet. But now you know what to look at.'); }
          grid.classList.add('over'); card.append(offer(role, pts, st));
          finish(st, st === 3 ? `Hired: ${role.name}` : st === 2 ? 'A second interview' : 'Not this time', weak.length ? `${pts} of 20 points. These are worth another look before the next one:` : `${pts} of 20 points, and nothing to repeat. The next interview will ask you something else.`, weak.length ? h('div', { class: 'row', style: 'margin:0 0 16px' }, weak.map((x) => { const a = learnLink(x.q.topic, lesson(x.q.topic).name); a.className = 'btn slim'; return a; })) : null);
          const again = body.querySelector('.result > .btn:last-child'); if (again) { again.textContent = 'New interview, new questions'; again.classList.add('go'); }
        };
        next();
      }
    } });
}

function question(q, ctx, room, say, scored, next, last, no) {
  const el = h('div', { class: 'ivq' }), who = PANEL[q.level - 1], msg = line(), after = h('div', { class: 'iv-after' }); let tries = 0, over = false;
  const tb = (t) => h('div', {}, t.name && h('b', { class: 'mono small', text: t.name }), table(t.cols, t.rows));
  el.append(h('p', { class: 'iv-who' }, h('i', { style: `background:${who.hex}` }), h('b', { text: who.name }), ` ${who.job.toLowerCase()} · question ${no} of 10`), h('h3', { class: 'iv-ask' }, rich(q.ask)));
  const parts = h('div', { class: q.sql && (q.table || q.tables) ? 'iv-parts' : '' }, q.sql && sql(q.sql), q.table && tb(q.table), q.tables && h('div', { class: 'iv-tabs' }, q.tables.map(tb))); if (q.sql || q.table || q.tables) el.append(parts);
  const done = (pts, extra) => {
    over = true; scored(pts); room?.mood(pts === 2 ? 'yes' : pts ? 'half' : 'no'); say(pts === 2 ? any(YES) : pts ? any(HALF) : 'That’s fine. Now you know it.');
    msg.el.className = `say-line ${pts ? 'good' : 'bad'}`; msg.el.replaceChildren(pts === 2 ? '2 points.' : pts ? '1 point.' : 'No points this time.'); const n = btn(last ? 'Hear the result' : 'Next question', next, 'go');
    after.replaceChildren(h('div', { class: 'iv-why' }, P(q.why), extra, h('p', { class: 'small' }, 'You learned this in ', learnLink(q.topic))), n); if (pts === 2) party(after, false); n.focus({ preventScroll: true }); after.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  };
  const miss = (b) => { tries++; shake(b); if (tries === 1) { room?.mood('no'); say(any(NO)); msg.el.className = 'say-line'; msg.el.replaceChildren(...rich(`Hint: ${q.hint}`)); return true; } return false; };
  if (q.kind === 'fix') {
    const bs = q.lines.map((t, i) => h('button', { type: 'button', class: 'fixline', onclick: (e) => { if (over) return; const b = e.currentTarget; if (i === q.a) { bs.forEach((x) => { x.disabled = true; }); b.classList.add('right'); done(tries ? 1 : 2, h('p', { class: 'mono small fixed', text: q.fixed })); } else { b.disabled = true; b.classList.add('wrong'); if (!miss(b)) { bs.forEach((x) => { x.disabled = true; }); bs[q.a].classList.add('right'); done(0, h('p', { class: 'mono small fixed', text: q.fixed })); } } } }, ...sql(t).childNodes));
    el.append(h('div', { class: 'fixbox', role: 'group', 'aria-label': 'The query, line by line' }, bs));
  } else if (q.kind === 'write') {
    const ta = h('textarea', { class: 'code', rows: Math.max(5, q.start.split('\n').length + 2), spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Your query' }), out = h('div', {}); ta.value = q.start; let hinted = false;
    const names = Object.keys(TABLES).filter((t) => new RegExp(`\\b${t}\\b`).test(q.sol)); el.append(h('div', { class: 'iv-schema' }, names.map((t) => h('p', { class: 'mono small' }, h('b', { text: t }), ` (${TABLES[t]})`))));
    const run = async () => {
      if (over) return; let r, want; msg.set('Running…'); const db = await engine(ctx).catch(() => null); if (!db) return msg.set('The practice database didn’t load. Reload the page.', 'bad');
      try { r = db.run(ta.value); } catch (e) { msg.set(friendly(e.message), 'bad'); room?.mood('no'); return; }
      want = db.run(q.sol); out.replaceChildren(r.cols.length ? table(r.cols, r.rows.slice(0, 8)) : ''); if (r.rows.length > 8) out.append(h('p', { class: 'small muted', text: `${r.rows.length} rows, showing 8` }));
      if (same(want, r, /ORDER BY/.test(q.sol) && !q.loose)) { runB.disabled = hintB.disabled = ta.disabled = true; tick(out); done(hinted ? 1 : 2); } else { room?.mood('no'); say('Runs, but it’s not what I asked.'); msg.set(r.rows.length !== want.rows.length ? `It gives ${r.rows.length} row${r.rows.length === 1 ? '' : 's'}. The answer has ${want.rows.length}. Try again, trying is free.` : 'The right number of rows, but other values. Try again, trying is free.', 'bad'); }
    };
    const hintB = btn('Hint (costs 1 point)', () => { if (!hinted) { hinted = true; msg.el.className = 'say-line'; msg.el.replaceChildren(...rich(q.hint)); hintB.textContent = 'Show me the answer'; } else { ta.value = q.sol; runB.disabled = hintB.disabled = ta.disabled = true; done(0); } }, 'slim'), runB = btn('Run it', run, 'go');
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } }); el.append(ta, h('div', { class: 'row', style: 'margin-top:12px' }, runB, hintB, h('span', { class: 'small muted', text: 'Run it as often as you like' })), out);
  } else {
    const opts = q.o.map((t, i) => h('button', { type: 'button', class: `opt${q.mono ? ' mono' : ''}`, text: t, onclick: (e) => { if (over) return; const b = e.currentTarget; if (i === q.a) { opts.forEach((x) => { x.disabled = true; }); b.classList.add('right'); done(tries ? 1 : 2); } else { b.disabled = true; b.classList.add('wrong'); if (!miss(b)) { opts.forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add('right'); }); done(0); } } } }));
    el.append(h('div', { class: `opts${q.kind === 'say' ? ' talk' : ''}` }, opts));
  }
  el.append(msg.el, after); return el;
}

// Same answer? Compare the rows, not the wording: extra columns and other names are fine, order only counts when it was asked for.
export function same(want, got, ordered) {
  if (want.rows.length !== got.rows.length) return false;
  const v = (x) => (typeof x === 'number' ? (Math.round(x * 10) / 10).toString() : String(x)), fits = (w, g) => { const pool = g.map(v); return w.every((x) => { const i = pool.indexOf(v(x)); if (i < 0) return false; pool.splice(i, 1); return true; }); };
  if (ordered) return want.rows.every((w, i) => fits(w, got.rows[i]));
  const left = [...got.rows]; return want.rows.every((w) => { const i = left.findIndex((g) => fits(w, g)); if (i < 0) return false; left.splice(i, 1); return true; });
}

// The offer, as a ticket you can keep. It never leaves this browser.
function offer(role, pts, st) {
  const W = 1200, H = 630, c = h('canvas', { width: W, height: H, role: 'img', class: 'offer', 'aria-label': `${role.name}: ${pts} of 20 points` }), g = c.getContext('2d'), name = h('input', { type: 'text', maxlength: 28, placeholder: 'Your name', 'aria-label': 'Your name on the ticket', autocomplete: 'off' });
  const col = { junior: '#ff9de6', analyst: '#5fdcc0', engineer: '#ff8358' }[role.id];
  const draw = () => {
    const t = (s, x, y, f, k = '#fff', a = 'left') => { g.font = f; g.fillStyle = k; g.textAlign = a; g.fillText(s, x, y); }, r = (k, x, y, w, hh, rad, turn = 0) => { g.save(); g.translate(W / 2, H / 2); g.rotate(turn); g.translate(-W / 2, -H / 2); g.fillStyle = k; g.beginPath(); g.roundRect(x, y, w, hh, rad); g.fill(); g.restore(); };
    r('#f6f5f1', 0, 0, W, H, 0); r(col, 88, 56, 1024, 518, 36, -0.045); r('#c8fb5b', 88, 56, 1024, 518, 36, 0.035); r('#5546f5', 88, 56, 1024, 518, 36);
    t('Olist Warehouse Explorer', 136, 116, '700 26px Barlow'); t('Practice interview', 1064, 116, '400 26px Barlow', '#e4e0ff', 'right'); t(st === 3 ? 'Hired' : st === 2 ? 'Second round' : 'Keep going', 130, 238, '800 118px "Barlow"'); t(name.value.trim() || role.name, 136, 300, '700 38px Barlow', '#c8fb5b'); if (name.value.trim()) t(role.name, 136, 346, '400 28px Barlow', '#e4e0ff');
    r('#fff', 104, 398, 992, 160, 24); g.strokeStyle = '#cdc8ea'; g.lineWidth = 3; g.setLineDash([9, 8]); g.beginPath(); g.moveTo(104, 398); g.lineTo(1096, 398); g.stroke(); g.setLineDash([]);
    t(`${pts} of 20`, 136, 494, '800 66px "Barlow"', '#0d0b2e'); t('points', 136, 532, '600 24px Barlow', '#4f4b70'); for (let i = 0; i < 20; i++) { const x = 420 + (i % 10) * 64, y = 446 + Math.floor(i / 10) * 62; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fillStyle = i < pts ? '#c8fb5b' : '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = i < pts ? '#a6d93d' : '#cdc8ea'; g.stroke(); }
  };
  document.fonts?.load('800 90px Barlow').then(draw).catch(() => {}); draw(); name.addEventListener('input', draw);
  if (!calm()) c.animate([{ opacity: 0, transform: 'translateY(60px) rotate(-6deg) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.2,1.35,.35,1)', fill: 'backwards' });
  return h('div', {}, c, h('div', { class: 'row', style: 'margin-top:12px' }, name, btn('Save the ticket', () => c.toBlob((b) => { const a = h('a', { href: URL.createObjectURL(b), download: 'practice-interview.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }), 'slim')), h('p', { class: 'small muted', style: 'margin-top:8px', text: 'Your name stays on your device. This is practice, not a certificate.' }));
}
