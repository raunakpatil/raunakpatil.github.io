// Three small pictures per station: what comes in, what happens, what comes out.
import { T, R, L, A, box, ok, no, cyl, tab, man, C } from './lib/kit.js';

const mini = (alt, ...p) => `<svg viewBox="0 0 200 116" role="img" aria-label="${alt}">${p.flat(9).join('')}</svg>`;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const code = (...lines) => R(12, 14, 176, 88, { f: C.ink }) + lines.map((t, i) => T(24, 41 + i * 22, t, { m: 1, s: 14.5, f: i ? '#fff' : C.tape })).join('');
const file = (x, y) => R(x, y, 24, 28, { sw: 1.6 }) + L(`M${x + 5},${y + 9}h14M${x + 5},${y + 15}h14M${x + 5},${y + 21}h9`, { k: C.raw, sw: 2 });
const shelf = (x, f, label) => R(x, 20, 78, 62, { f: '#fff', k: f, sw: 3 }) + L(`M${x},51h78`, { k: f, sw: 3 }) + box(x + 8, 30, 24) + box(x + 40, 30, 24) + box(x + 8, 61, 24) + box(x + 40, 61, 24) + T(x + 39, 104, label, { a: 'middle', s: 14, w: 600 });
const key = (x, y, f) => `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${f}" stroke-width="6"/>` + L(`M${x + 12},${y}h36v11M${x + 38},${y}v9`, { k: f, sw: 6 });

export const FLOW = {
  sql: [
    ['You have a question', mini('A person asking which orders came late', man(34, 52), R(68, 16, 122, 56), L('M68,56l-14,10l14,2z', { f: '#fff' }), T(129, 41, 'Which orders', { a: 'middle' }), T(129, 60, 'came late?', { a: 'middle' }))],
    ['You write it in SQL', mini('The question written as SQL', code('SELECT order_id', 'FROM orders', 'WHERE late'))],
    ['You get a small table back', mini('A table with three late orders', tab(30, 14, [66, 74], [['order', 'late by'], ['3008', '7 days'], ['3135', '16 days'], ['4190', '20 days']], { hot: [3], s: 14 }))],
  ],
  load: [
    ['Nine files full of text', mini('Nine small files', range(9, (i) => file(20 + (i % 5) * 34, 18 + Math.floor(i / 5) * 42)))],
    ['Copied in one go', mini('Files flowing into a database', file(14, 24), file(26, 40), file(38, 56), A(72, 56, 104, 56, { sw: 4 }), cyl(112, 16, 76, 82, 'Postgres', C.raw))],
    ['Nine tables you can search', mini('Nine tables', range(9, (i) => R(24 + (i % 3) * 54, 12 + Math.floor(i / 3) * 34, 44, 27, { k: C.raw }) + `<rect x="${24 + (i % 3) * 54}" y="${12 + Math.floor(i / 3) * 34}" width="44" height="9" fill="${C.raw}"/>`))],
  ],
  check: [
    ['Some lines can’t be true', mini('A table where one order was shipped before it was bought', tab(24, 14, [76, 76], [['bought', 'shipped'], ['10:15', '11:40'], ['13:50', '13:27'], ['09:00', '12:20']], { s: 14 }))],
    ['A check goes looking', mini('A magnifying glass over the row that is wrong', tab(24, 14, [76, 76], [['bought', 'shipped'], ['10:15', '11:40'], ['13:50', '13:27'], ['09:00', '12:20']], { bad: [2], s: 14 }), `<circle cx="138" cy="72" r="25" fill="none" stroke="${C.ink}" stroke-width="5"/>`, L('M156,90l18,18', { sw: 8 }))],
    ['You get a list to fix', mini('A list with one bad row', R(20, 26, 160, 56), no(44, 54), T(66, 50, 'Shipped before', { s: 14 }), T(66, 68, 'it was bought', { s: 14 }))],
  ],
  clean: [
    ['The same city, three ways', mini('Three spellings of São Paulo', ['sao paluo', 'SP / sp', 'São  Paulo'].map((t, i) => R(28, 10 + i * 34, 144, 28, { f: '#fbe3e3' }) + T(100, 29 + i * 34, t, { a: 'middle', m: 1 })))],
    ['Wash it with simple rules', mini('Soap bubbles over a label', R(34, 46, 132, 32), T(100, 67, 'sao paluo', { a: 'middle', m: 1 }), [[40, 40, 13], [66, 28, 10], [92, 38, 15], [126, 26, 12], [152, 40, 14], [56, 84, 12], [90, 90, 9], [118, 84, 14], [150, 88, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d9f2ec" fill-opacity=".88" stroke="${C.stg}" stroke-width="2"/>`))],
    ['One city, one name', mini('One clean label', R(28, 42, 144, 34, { f: '#dff3e2' }), T(100, 64, 'sao paulo', { a: 'middle', m: 1, s: 17 }), ok(170, 42))],
  ],
  model: [
    ['Everything in one heap', mini('A heap of boxes', L('M10,104H190', { sw: 3 }), box(24, 72, 40), box(70, 70, 42), box(122, 74, 38), box(44, 40, 40), box(94, 40, 38), box(70, 10, 38))],
    ['Sort: numbers, or words?', mini('A box with two arrows, one to numbers and one to words', box(78, 8, 44), A(88, 50, 54, 74, { sw: 3.5 }), A(112, 50, 146, 74, { sw: 3.5 }), R(10, 78, 82, 30, { f: '#eae5fd', k: C.wh }), T(51, 98, 'R$ 172.50', { a: 'middle', s: 14, w: 600 }), R(108, 78, 82, 30, { f: '#eae5fd', k: C.wh }), T(149, 98, 'Trancoso', { a: 'middle', s: 14, w: 600 }))],
    ['Two tidy kinds of shelf', mini('Two shelves, facts and dimensions', shelf(12, C.wh, 'facts'), shelf(110, '#a894f2', 'dimensions'))],
  ],
  ask: [
    ['The question', mini('Do late parcels get fewer stars', box(20, 38, 56), T(92, 58, 'late?', { s: 22, w: 600 }), T(92, 84, '★ ★ ★ ?', { s: 18, f: C.an }))],
    ['One short query', mini('A short SQL query', code('SELECT is_late,', '  avg(stars)', 'GROUP BY is_late'))],
    ['The answer', mini('4.29 stars on time, 2.27 stars when late', L('M16,96H184', { sw: 2.5 }), R(32, 20, 52, 76, { f: C.raw }), R(116, 56, 52, 40, { f: C.bad }), T(58, 44, '4.29★', { a: 'middle', f: '#fff', w: 600 }), T(142, 80, '2.27★', { a: 'middle', f: '#fff', w: 600 }), T(58, 112, 'on time', { a: 'middle', s: 14 }), T(142, 112, 'late', { a: 'middle', s: 14 }))],
  ],
  speed: [
    ['No signs: look everywhere', mini('Twenty boxes, all opened', range(20, (i) => R(16 + (i % 5) * 35, 8 + Math.floor(i / 5) * 26, 29, 21, { f: '#ffe28a' }) + T(30 + (i % 5) * 35, 24 + Math.floor(i / 5) * 26, '?', { a: 'middle', s: 14 })))],
    ['Put up a sign', mini('A signpost pointing the way', L('M100,18V108', { sw: 6 }), L('M44,24h104l16,14l-16,14h-104z', { f: C.tape }), T(98, 43, 'customer 9460', { a: 'middle', s: 14, w: 600 }), L('M60,108H140', { sw: 4 }))],
    ['Go straight there', mini('Twenty boxes, only one opened', range(20, (i) => R(16 + (i % 5) * 35, 8 + Math.floor(i / 5) * 26, 29, 21, { f: i === 13 ? '#ffc517' : '#fff', k: i === 13 ? C.ink : C.hair })), ok(148, 70))],
  ],
  dbt: [
    ['A recipe for each table', mini('Three recipe cards', [0, 1, 2].map((i) => R(16 + i * 60, 22, 50, 70) + `<rect x="${16 + i * 60}" y="22" width="50" height="12" fill="${[C.stg, C.wh, C.an][i]}"/>` + L(`M${24 + i * 60},48h34M${24 + i * 60},60h34M${24 + i * 60},72h22`, { sw: 2.4, k: C.ink2 })))],
    ['dbt works out the order', mini('Three boxes joined by arrows, numbered one to three', [[14, 44], [78, 44], [142, 44]].map(([x, y], i) => R(x, y, 44, 32, { f: C.tape }) + T(x + 22, y + 22, i + 1, { a: 'middle', s: 18, w: 600 })), A(60, 60, 76, 60, { sw: 3 }), A(124, 60, 140, 60, { sw: 3 }))],
    ['Built, and tested', mini('Three finished tables with green ticks', [0, 1, 2].map((i) => R(16 + i * 60, 34, 50, 46, { f: '#dff3e2' }) + `<rect x="${16 + i * 60}" y="34" width="50" height="11" fill="${[C.stg, C.wh, C.an][i]}"/>` + ok(41 + i * 60, 64)))],
  ],
  daily: [
    ['Today brought changes', mini('Two new parcels and one message', box(18, 48, 44), box(68, 48, 44), T(65, 34, '2 new orders', { a: 'middle', s: 14, w: 600 }), R(126, 42, 62, 44), L('M126,42l31,24l31,-24', { sw: 2 }), T(157, 34, '1 change', { a: 'middle', s: 14, w: 600 }))],
    ['Update the old, add the new', mini('A table with one changed row and two new rows', tab(24, 12, [62, 90], [['order', 'status'], ['4190', 'delivered'], ['5001', 'new'], ['5002', 'new']], { hot: [1], s: 14 }), T(188, 53, '↻', { s: 18, a: 'middle', w: 600 }), T(188, 78, '+', { s: 22, a: 'middle', w: 600 }), T(188, 101, '+', { s: 22, a: 'middle', w: 600 }))],
    ['Fresh numbers by morning', mini('A sunrise', L('M14,86H186', { sw: 4 }), L('M62,84a38,38 0 0 1 76,0z', { f: C.tape }), [[100, 34, 100, 18], [58, 48, 46, 37], [142, 48, 154, 37], [46, 74, 30, 70], [154, 74, 170, 70]].map(([a, b, c, d]) => L(`M${a},${b}L${c},${d}`, { sw: 4 })))],
  ],
  lock: [
    ['Different people', mini('Three people in different colours', [C.an, C.stg, C.raw].map((f, i) => man(42 + i * 58, 40, f)), ['analyst', 'night job', 'seller'].map((t, i) => T(42 + i * 58, 98, t, { a: 'middle', s: 14 })))],
    ['Each gets their own keys', mini('Three keys in different colours', key(42, 26, C.an), key(112, 58, C.stg), key(42, 88, C.raw))],
    ['Everyone sees only their part', mini('A table where only one row is visible', range(5, (i) => R(24, 12 + i * 19, 152, 15, { f: i === 2 ? C.raw : C.hair, k: i === 2 ? C.ink : C.hair })), T(100, 62, 'your sales', { a: 'middle', s: 13, f: '#fff', w: 600 }))],
  ],
};
