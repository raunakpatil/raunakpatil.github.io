// The station map: a rendered picture of the inside of the phone (learn/films/scenes/map.js), with one HTML label per
// station pinned where its little island is. Two pictures: wide for big screens, tall for phones.
import { h } from './ui.js';
import { progress } from './progress.js';
import { GAMES } from './games.js';

// where each island sits, in % of the picture (from the render): [x, y] of the island's front edge
const WIDE = [[19.98, 32.02], [35.09, 30.27], [50, 32.02], [64.91, 30.27], [80.02, 32.02], [78.42, 56.59], [61.09, 58.74], [43.58, 56.59], [25.05, 58.74], [16.1, 89.24], [37.56, 91.94], [59.24, 89.24], [82.12, 91.94]];
const TALL = [[30.85, 16.77], [69.3, 21.39], [30.45, 29.23], [69.7, 34.04], [30.03, 42.23], [70.13, 47.25], [29.59, 55.79], [70.58, 61.04], [29.14, 69.97], [71.04, 75.45], [28.66, 84.79], [71.53, 90.53], [50, 98.2]];
const CHAPTERS = [['1', 'Make it run', 'Stations 1–5', '#ff3bd4'], ['2', 'Make it useful', 'Stations 6–9', '#ffb547'], ['3', 'Give it senses', 'Stations 10–12', '#2de2ff'], ['4', 'Prove it', 'The interview', '#3dff9a']];

export function stationMap(stations) {
  const wrap = h('figure', { class: 'smap' });
  const paint = () => {
    const { seen, stamps } = progress.get(), won = (id) => GAMES.some((g) => g.split('-')[0] === id && stamps[g]);
    const next = stations.find((s) => !seen[s.id] && !won(s.id)) || stations[0];
    const pins = (where, cls) => h('div', { class: `smap-pins ${cls}` }, stations.map((s, i) => {
      const [x, y] = where[i], done = won(s.id), here = s === next;
      return h('a', { class: `smap-pin${done ? ' done' : ''}${here ? ' here' : ''}`, href: `#${s.id}`, style: `left:${x}%;top:${y}%`, 'aria-label': `${i + 1}. ${s.name}${done ? ', played' : ''}${here ? ', start here' : ''}` },
        h('i', { 'aria-hidden': 'true', text: done ? '✓' : String(i + 1) }), h('span', { text: s.name }), here && h('em', { text: i ? 'Next' : 'Start here' }));
    }));
    wrap.replaceChildren(
      h('div', { class: 'smap-chapters' }, CHAPTERS.map(([n, t, s, c]) => h('div', { style: `--c:${c}` }, h('small', { text: `Chapter ${n} · ${s}` }), h('b', { text: t })))),
      h('div', { class: 'smap-art wide' }, h('img', { src: 'img/map-wide.webp', width: 2400, height: 1350, alt: 'A map of the inside of the phone: thirteen glowing islands on a circuit board, one per station, joined by a dotted trace.', loading: 'lazy', decoding: 'async' }), pins(WIDE, '')),
      h('div', { class: 'smap-art tall' }, h('img', { src: 'img/map-tall.webp', width: 1000, height: 2000, alt: 'A map of the inside of the phone: thirteen glowing islands on a circuit board, one per station, in a zigzag.', loading: 'lazy', decoding: 'async' }), pins(TALL, '')));
  };
  paint(); progress.onChange(paint);
  return wrap;
}
