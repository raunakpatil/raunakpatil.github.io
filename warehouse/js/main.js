// The building: one station on screen at a time, a tracking line on top, progress kept in this browser.
import { STATIONS, QA } from './content.js';
import { $, h, rich, P, H2, jump } from './lib/ui.js';
import { wireGlossary, GLOSSARY } from './lib/glossary.js';
import { FLOW } from './flow.js';
import { GAMES } from './lib/games.js';
import { progress } from './lib/progress.js';
import { dress, letters, travel, tick } from './lib/motion.js';
import { corner } from './interview/notes.js';
import { film } from './lib/film.js';
import { toggle } from './lib/sound.js';

const IDS = STATIONS.map((s) => s.id);
const OLD = { top: 'start', map: 'start', quality: 'check', analyse: 'ask', pipelines: 'daily', secure: 'lock', build: 'answer' };   // links to the first version
const app = $('#app');
const once = (url) => { let p; return () => (p ||= fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); })); };
export const ctx = { play: once('data/play.json'), site: once('data/site.json'), geo: once('data/geo.json'), lab: once('data/lab.json'), sample: once('data/sample.json'), stations: STATIONS, qa: QA };

const parcel = () => { const s = h('span', {}); s.innerHTML = '<svg width="26" height="21" viewBox="0 0 26 21" aria-hidden="true"><rect x="1" y="1" width="24" height="19" rx="1.5" fill="#ff8358" stroke="#fff" stroke-width="1.6"/><rect x="10" y="1.5" width="6" height="18" fill="#c8fb5b"/></svg>'; return s.firstChild; };

function label(s, i) {
  const [ask, wrong, right, text] = s.skip;
  return h('header', {},
    h('div', { class: 'ship', style: s.color ? `--c:${s.color}` : null },
      h('div', { class: 'no' }, h('b', { text: i + 1 }), h('span', { text: s.place })),
      h('div', { class: 'say' }, h('h1', { style: 'font-size:clamp(32px,4.4vw,50px)', text: s.title }), P(s.lede)),
      h('div', { class: 'skip' }, h('p', { class: 'small', style: 'font-weight:600', text: 'Why this step matters' }), h('h3', { text: ask }),
        h('div', { class: 'nums' }, h('div', { class: 'wrong' }, h('small', { text: 'If you skip it' }), wrong), h('div', { class: 'right' }, h('small', { text: 'If you do it' }), right)), P(text))),
    flow(FLOW[s.id]),
    h('p', { class: 'words' }, h('b', { text: 'New words here. Tap one:' }), s.words.map((w) => h('button', { type: 'button', class: 'word term', 'data-term': w, 'aria-label': `${GLOSSARY[w][0]}: what does it mean?`, text: GLOSSARY[w][0] }))),
    h('div', { class: 'order' }, h('div', { class: 'tag' }, parcel(), 'Our order, here'), h('div', { class: 'is' }, rich(s.order))));
}

function flow(frames) {
  return h('ol', { class: 'flow', 'aria-label': 'This step in three pictures' }, frames.map(([text, art]) => { const f = h('div', { class: 'art' }); f.innerHTML = art; return h('li', {}, f, h('b', { text })); }));      // our own static drawings from flow.js
}

// "In this room": jump straight to any game or explainer
function room(root) {
  const parts = [...root.querySelectorAll('.block')].map((b) => { const t = b.querySelector('h2'); return t && [t.textContent, b, !!b.querySelector('.game')]; }).filter(Boolean);
  return h('nav', { class: 'room', 'aria-label': 'In this room' }, h('b', { text: 'In this room' }), h('div', { class: 'room-in' }, parts.map(([t, b, play]) => h('button', { type: 'button', class: play ? 'play' : null, onclick: () => jump(b) }, play && h('i', { 'aria-hidden': 'true', text: '▶' }), t))));
}

function qaCard(sid, item, n) {
  const why = h('div', { class: 'why', role: 'status' });
  const opts = item.o.map((text, i) => h('button', { type: 'button', class: 'opt', text, onclick: () => {
    const right = i === item.a;
    opts.forEach((b, j) => { b.disabled = true; if (j === item.a) b.classList.add('right'); });
    if (!right) opts[i].classList.add('wrong');
    why.replaceChildren(h('b', { text: right ? 'Yes. ' : 'Not quite. ' }), ...rich(item.why));
    if (right) tick(fig);
    progress.answer(`${sid}-${n}`, right);
  } }));
  const fig = h('div', { class: 'pic' }); fig.innerHTML = item.pic;      // our own static drawing from content.js
  return h('article', { class: 'qcard' }, fig, h('div', { class: 'in' }, h('h3', { text: item.q }), h('div', { class: 'opts' }, opts), why));
}

function ending(i) {
  const s = STATIONS[i], n = STATIONS[i + 1];
  return n && h('nav', { class: 'next', 'aria-label': 'Next station' }, h('p', { text: s.next || '' }),
    h('div', { class: 'row' }, i > 0 && h('a', { class: 'btn', href: `#${STATIONS[i - 1].id}`, text: `Back to ${STATIONS[i - 1].name}` }), h('a', { class: 'btn go', href: `#${n.id}`, text: `Next: ${n.name}` })));
}

const built = {};
async function build(id) {
  const i = IDS.indexOf(id), s = STATIONS[i];
  const body = h('div', {});
  const root = h('article', { class: 'station', id: `s-${id}` }, s.place && label(s, i), body);
  app.append(root);
  try {
    const mod = await import(`./stations/${id}.js`);
    await mod.build(body, ctx);
  } catch (err) {
    console.error(`station ${id}`, err);
    body.append(h('div', { class: 'panel', style: 'margin-top:20px' }, h('p', { text: 'This station didn’t load. Check your connection and reload the page.' })));
  }
  if (id !== 'answer') root.append(corner(id) || '');
  if (QA[id]) root.append(h('section', { class: 'block' }, H2('Quick questions'), P('Look at the picture, then pick an answer.'), h('div', { class: 'qa' }, QA[id].map((q, n) => qaCard(id, q, n)))));
  (s.place ? root.querySelector('.ship') : body.firstElementChild).after(room(root), film(id));
  root.append(ending(i) || '');
  dress(root); const name = root.querySelector('.ship h1'); if (name) letters(name, { delay: document.querySelector('.travel') ? 560 : 80 });
  return root;
}

function drawRoute(now) {
  const { seen, stamps } = progress.get();
  $('#route').replaceChildren(...STATIONS.map((s, i) => {
    const won = Object.keys(stamps).some((k) => k.split('-')[0] === s.id);
    return h('li', { class: `${seen[s.id] ? 'seen' : ''} ${won ? 'won' : ''} ${s.id === now ? 'now' : ''}` },
      h('a', { href: `#${s.id}`, 'aria-current': s.id === now ? 'page' : null, 'aria-label': `${i + 1}. ${s.name}${won ? ', played' : ''}` }, h('i', { text: won ? '✓' : '' }), h('span', { text: s.short })));
  }));
  const i = IDS.indexOf(now);
  const got = GAMES.reduce((a, g) => a + (stamps[g] || 0), 0);
  $('#score').replaceChildren(h('i', { 'aria-hidden': 'true', text: '✓' }), `${got}/${GAMES.length * 3}`, h('span', { text: ' stamps' }));
  $('#here').textContent = `${i + 1}/${IDS.length} ${STATIONS[i].short}`;
}

// "#sql/lag" opens a station and goes straight to one lesson in it
function learn(root, key) {
  const card = root.querySelector(`[data-lesson="${CSS.escape(key)}"]`), move = root.querySelector('[data-game="sql-3"]'), el = card?.closest('.game') ? move : card || (key === 'missions' ? root.querySelector('[data-game="sql"]') : move);
  if (!el) return; root.querySelectorAll('.wait').forEach((e) => { if (e.contains(el) || el.contains(e)) e.classList.remove('wait'); });
  card?.dispatchEvent(new Event('lesson')); move?.lesson(key); setTimeout(() => jump(el), 60);
}
let current = '';
const trail = [];                    // stations kept in memory, newest last
async function show() {
  let [id, key] = location.hash.slice(1).split('/'); id = OLD[id] || id;
  if (!IDS.includes(id)) id = 'start';
  if (id === current) { if (key) learn(await built[id], key); return; }
  const trip = current ? travel(STATIONS[IDS.indexOf(id)].name, IDS.indexOf(id) + 1) : null;
  current = id;
  progress.see(id);
  drawRoute(id);
  document.title = `${STATIONS[IDS.indexOf(id)].name} · Olist Warehouse Explorer`;
  await trip?.covered;
  if (id !== current) return;      // somebody was faster: the newer trip takes over
  Object.values(built).forEach((p) => p.then((r) => { r.hidden = r.id !== `s-${current}`; }));
  scrollTo(0, 0);
  const root = await (built[id] ||= build(id));
  root.hidden = id !== current;
  trip?.leave(); if (key) learn(root, key);
  if (trail.includes(id)) trail.splice(trail.indexOf(id), 1);
  trail.push(id);
  while (trail.length > 3) {
    const old = trail.shift(), gone = await built[old];
    delete built[old]; gone.remove();
    (await import('./lib/stage.js')).release(gone);
  }
}
progress.onChange(() => drawRoute(current));
addEventListener('hashchange', show);
wireGlossary();
$('#score').after(toggle());
show();
