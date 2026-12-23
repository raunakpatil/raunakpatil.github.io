// The home page: the whole course as a journey. Each station is a floating island (rendered by
// learn/films/scenes/map.js with ?island=n), in a zigzag joined by a dashed path, grouped into chapters.
import { h, P, rich } from './lib/ui.js';
import { progress } from './lib/progress.js';
import { GAMES } from './lib/games.js';

const CHAPTERS = [
  { n: 1, name: 'Make it run', note: 'A whole brain in a phone, and awake in seconds', from: 0, to: 4, c: '#ff3bd4' },
  { n: 2, name: 'Make it useful', note: 'A character, tools, a memory and the web', from: 5, to: 8, c: '#ffb547' },
  { n: 3, name: 'Give it senses', note: 'Talking, seeing and drawing', from: 9, to: 11, c: '#2de2ff' },
  { n: 4, name: 'Prove it', note: 'The final boss', from: 12, to: 12, c: '#3dff9a' },
];

export function build(root, ctx) {
  const S = ctx.stations, state = () => { const { seen, stamps } = progress.get(); return { seen: S.filter((s) => seen[s.id]).length, stamps: GAMES.reduce((a, g) => a + (stamps[g] || 0), 0), played: (id) => GAMES.some((g) => g.split('-')[0] === id && stamps[g]), was: (id) => !!seen[id] }; };
  const count = h('span', { class: 'jb-count' }), score = h('span', { class: 'jb-score' });
  const about = h('div', { class: 'jb-about', hidden: true }, P('A playable guide to **Ronie Pocket**, an AI assistant that runs entirely inside a phone. Follow one message through 13 stations: each has a 30-second film, small games built on the project’s real numbers, three pictures and three quick questions. No sign-in; your progress stays in this browser.'));
  const chapters = h('details', { class: 'jb-chapters' }, h('summary', { text: 'Chapters' }), h('div', {}, CHAPTERS.map((c) => h('a', { href: '#home', style: `--c:${c.c}`, onclick: (e) => { e.preventDefault(); e.currentTarget.closest('details').open = false; root.querySelector(`#ch-${c.n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }, h('b', { text: String(c.n).padStart(2, '0') }), c.name))));
  const bar = h('div', { class: 'jbar' }, h('a', { class: 'jb-back', href: '#start', 'aria-label': 'Go to station 1', text: '→' }), h('h1', { text: 'Ronie Pocket: how it’s made' }),
    h('button', { type: 'button', class: 'jb-info', 'aria-label': 'About this guide', 'aria-expanded': 'false', text: 'i', onclick: (e) => { about.hidden = !about.hidden; e.currentTarget.setAttribute('aria-expanded', String(!about.hidden)); } }), h('span', { class: 'jb-gap' }), count, score, chapters);

  const hero = h('section', { class: 'jhero' }, h('p', { class: 'kicker', text: 'A course in 13 stations' }), h('h2', {}, 'How does an AI live ', h('span', { class: 'glow-text', text: 'inside a phone?' })),
    P('Most chat apps send your words to a company’s computers. Ronie Pocket keeps the whole AI on the phone: a 3.1 GB brain, a voice, a memory, eyes and a painter. **Follow one message** from the first token to the last, and learn how each piece works, with real numbers from the project.'),
    h('div', { class: 'row' }, h('a', { class: 'btn go big', href: '#start', text: 'Start the journey' }), h('span', { class: 'small muted', text: 'About 30 seconds of film per station. No sign-in.' })));

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); path.setAttribute('class', 'jpath'); path.setAttribute('aria-hidden', 'true');
  const way = h('div', { class: 'jway' }, path), coins = [], tags = [];
  let k = 0;
  CHAPTERS.forEach((c) => {
    way.append(h('div', { class: 'jchapter', id: `ch-${c.n}`, style: `--c:${c.c}` }, h('div', { class: 'ribbon' }, h('small', { text: `Chapter ${c.n}` }), h('b', { text: c.name }), h('span', { class: 'dashes' }, S.slice(c.from, c.to + 1).map((s) => h('i', { 'data-s': s.id })))), h('p', { class: 'small muted', text: c.note })));
    for (let i = c.from; i <= c.to; i++, k++) {
      const s = S[i], boss = i === S.length - 1, coin = h('span', { class: 'coin', 'aria-hidden': 'true' }), tag = h('em', {});
      coins.push(coin); tags.push([tag, s, coin]);
      way.append(h('a', { class: `jstop ${k % 2 ? 'right' : 'left'}${boss ? ' boss' : ''}`, href: `#${s.id}`, 'aria-label': `${i + 1}. ${s.name}` },
        h('span', { class: 'isle' }, h('img', { src: `img/islands/${i}.webp`, width: 600, height: 600, alt: '', loading: i < 3 ? 'eager' : 'lazy', decoding: 'async' }), coin),
        h('span', { class: 'label', style: `--c:${c.c}` }, h('b', { text: boss ? 'The final boss: the interview' : s.name }), h('small', {}, rich(s.title || 'Why your words leave your phone')), tag)));
    }
  });
  way.append(h('div', { class: 'deco planet p1', 'aria-hidden': 'true' }), h('div', { class: 'deco planet p2', 'aria-hidden': 'true' }), h('div', { class: 'deco planet p3', 'aria-hidden': 'true' }), h('div', { class: 'deco sat', 'aria-hidden': 'true' }));

  const paint = () => {
    const st = state(), next = S.find((s) => !st.played(s.id) && !st.was(s.id)) || S.find((s) => !st.played(s.id)) || S[0];
    count.textContent = `${st.seen} / ${S.length} visited`; score.replaceChildren(h('i', { 'aria-hidden': 'true', text: '✓' }), `${st.stamps} stamps`);
    tags.forEach(([tag, s, coin]) => { const i = S.indexOf(s), done = st.played(s.id); coin.textContent = done ? '✓' : String(i + 1); coin.classList.toggle('done', done); tag.className = done ? 'done' : s === next ? 'next' : ''; tag.textContent = done ? 'Played ✓' : s === next ? (st.seen ? 'Next →' : 'Start here →') : ''; });
    way.querySelectorAll('.dashes i').forEach((d) => d.classList.toggle('on', st.played(d.dataset.s)));
  };
  // the dashed path from coin to coin, redrawn when the layout changes
  const draw = () => {
    const box = way.getBoundingClientRect(); if (!box.width) return;
    const pts = coins.map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    path.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`); path.setAttribute('width', box.width); path.setAttribute('height', box.height);
    let d = `M${pts[0][0]},${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y0 + y1) / 2; d += ` C${x0},${my} ${x1},${my} ${x1},${y1}`; }
    path.innerHTML = `<path d="${d}" fill="none" stroke="rgba(244,242,255,.55)" stroke-width="3" stroke-dasharray="2 11" stroke-linecap="round"/>`;
  };
  new ResizeObserver(draw).observe(way); way.querySelectorAll('img').forEach((im) => im.addEventListener('load', draw));
  paint(); progress.onChange(paint);
  root.append(bar, about, hero, way);
}
