// Three small pictures per station: what goes in, what happens, what comes out.
import { T, R, L, A, ok, chip, bubble, bar, phone, file, C } from './lib/kit.js';

const mini = (alt, ...p) => `<svg viewBox="0 0 200 116" role="img" aria-label="${alt}">${p.flat(9).join('')}</svg>`;

export const FLOW = {
  basics: [
    ['Your message comes in', mini('A chat bubble with the message about Priya', bubble(14, 30, 172, 54, '', 'you'), T(26, 52, 'Priya’s coming over', { s: 13.5 }), T(26, 72, 'on Saturday…', { s: 13.5 }))],
    ['It’s cut into tokens', mini('The message as coloured token chips', chip(10, 18, 'Pri', C.you), chip(50, 18, 'ya', C.brain), chip(84, 18, '’', C.gpu), chip(114, 18, 's', C.stay), chip(10, 52, ' coming', C.brain), chip(92, 52, ' over', C.you), chip(10, 86, ' on', C.gpu), chip(52, 86, ' Saturday', C.stay))],
    ['A score for every next token, then one is picked', mini('Real scores for the word after “A determined cat stared”: intently 53%, at 41%, intensely 4%', T(12, 24, '…cat stared', { s: 13, m: 1 }), T(12, 50, ' intently', { s: 12, m: 1, f: C.text2 }), bar(92, 40, 96, 12, 0.534, C.stay), T(12, 76, ' at', { s: 12, m: 1, f: C.text2 }), bar(92, 66, 96, 12, 0.409, C.brain), T(12, 102, ' intensely', { s: 12, m: 1, f: C.text2 }), bar(92, 92, 96, 12, 0.035, C.brain))],
  ],
  choose: [
    ['Five candidate brains', mini('Five model files of different sizes', file(14, 30, '0.8B', C.you, 26, 34), file(50, 26, '1.2B', C.you, 28, 38), file(88, 22, '2B', C.brain, 30, 42), file(128, 18, 'E2B', C.gpu, 32, 46), file(168, 14, '4B', C.brain, 26, 50))],
    ['The same tests and a speed check for each', mini('A score sheet and a stopwatch', R(14, 16, 104, 84, { r: 8 }), T(24, 40, 'tools 62%', { s: 12, m: 1 }), T(24, 62, 'persona 92%', { s: 12, m: 1 }), T(24, 84, 'reasoning 78%', { s: 12, m: 1 }), `<circle cx="158" cy="62" r="26" fill="none" stroke="${C.you}" stroke-width="4"/>`, L('M158,62V44M158,62l12,8', { k: C.you, sw: 3 }))],
    ['One brain per kind of phone', mini('Three phones of different sizes, each with a brain', phone(16, 22, 44, 78, T(38, 66, 'Full', { a: 'middle', s: 11 }), C.gpu), phone(78, 30, 40, 70, T(98, 70, 'Std', { a: 'middle', s: 11 }), C.brain), phone(136, 38, 36, 62, T(154, 74, 'Lite', { a: 'middle', s: 11 }), C.you))],
  ],
  fit: [
    ['4.6 billion numbers, 9.3 GB at 16 bits', mini('A huge stack of numbers', T(100, 44, '0.0213 −0.4471', { a: 'middle', s: 12, m: 1, f: C.text2 }), T(100, 64, '1.0938 0.0004 …', { a: 'middle', s: 12, m: 1, f: C.text2 }), T(100, 96, '9.3 GB', { a: 'middle', s: 18, w: 700 }))],
    ['Stored in about 5.3 bits each', mini('Long numbers squeezed into short ones', T(40, 56, '16 bits', { a: 'middle', s: 13, f: C.text2 }), bar(10, 66, 60, 12, 1, C.line), A(82, 72, 116, 72, { k: C.gpu }), T(160, 56, '~5.3 bits', { a: 'middle', s: 13, f: C.gpu }), bar(130, 66, 60, 12, 0.33, C.gpu))],
    ['A 3.1 GB file, run on the GPU', mini('A file inside a phone with a glowing GPU chip', phone(70, 10, 60, 100, R(84, 40, 32, 32, { f: C.card, k: C.gpu, r: 4 }) + T(100, 60, 'GPU', { a: 'middle', s: 10, f: C.gpu }), C.gpu), T(160, 64, '3.1 GB', { a: 'middle', s: 14, w: 700 }))],
  ],
  wake: [
    ['15.2 s before Ronie could answer', mini('A long loading bar', bar(14, 50, 172, 16, 1, C.bad), T(100, 92, '15.2 s', { a: 'middle', s: 16, w: 700 }))],
    ['Ship the read-through, cache GPU programs, warm up behind the chat', mini('Three fixes as chips', chip(10, 16, 'ship state', C.stay), chip(10, 48, 'GPU cache', C.gpu), chip(10, 80, 'warm up later', C.you))],
    ['Ready in 4.6 s', mini('A short loading bar', bar(14, 50, 172, 16, 0.3, C.stay), T(100, 92, '4.6 s', { a: 'middle', s: 16, w: 700, f: C.stay }))],
  ],
  persona: [
    ['11,698 characters of instructions', mini('A long instructions document', R(50, 8, 100, 100, { r: 6 }), ...[0, 1, 2, 3, 4, 5, 6].map((i) => L(`M62,${24 + i * 11}h${60 + (i % 3) * 8}`, { k: C.line, sw: 3 })))],
    ['Tests, a tone slider and code-checked limits', mini('A test score, a slider and a lock', T(14, 34, '22/23', { s: 14, m: 1, f: C.stay }), R(14, 58, 110, 8, { f: C.line, r: 4 }), `<circle cx="88" cy="62" r="9" fill="${C.leave}"/>`, R(150, 46, 32, 28, { f: C.card, k: C.bad, r: 5 }), L('M156,46v-8a10,10 0 0 1 20,0v8', { k: C.bad, sw: 3 }))],
    ['One Ronie, the same every time', mini('Ronie’s friendly reply', bubble(14, 30, 172, 54, '', 'ronie'), T(26, 52, 'That should keep things', { s: 12.5 }), T(26, 72, 'interesting.', { s: 12.5 }))],
  ],
  tools: [
    ['Ronie writes a tool call', mini('A tool call written as text', R(8, 30, 184, 56, { r: 8, k: C.stay }), T(18, 52, 'set_reminder{', { s: 12, m: 1, f: C.stay }), T(18, 72, ' time:"…18:00"}', { s: 12, m: 1, f: C.stay }))],
    ['The gate checks it', mini('A gate with three doors', chip(10, 16, 'run', C.stay), chip(10, 48, 'run + Undo', C.you), chip(10, 80, 'ask first', C.leave))],
    ['The phone sets the reminder', mini('A reminder card with a tick', R(20, 30, 160, 56, { r: 10, k: C.stay }), T(34, 54, 'Start cooking', { s: 13 }), T(34, 74, 'Sat 6:00 pm', { s: 12, f: C.text2 }), ok(160, 58))],
  ],
  memory: [
    ['Facts saved, encrypted', mini('A locked box of facts', R(30, 30, 140, 70, { r: 10, k: C.brain }), T(100, 60, 'Priya: vegetarian', { a: 'middle', s: 12 }), T(100, 82, '+ 39 more', { a: 'middle', s: 12, f: C.text2 }))],
    ['The message finds the closest ones', mini('A message pointing to one fact on a map of dots', ...[[30, 30], [60, 80], [150, 30], [170, 90], [110, 96]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${C.line}"/>`), `<circle cx="112" cy="48" r="7" fill="${C.brain}"/>`, `<circle cx="86" cy="58" r="6" fill="${C.you}"/>`, L('M86,58L112,48', { k: C.you, d: '3 4' }))],
    ['That fact rides along with the message', mini('The message with the fact attached', bubble(14, 18, 172, 34, '', 'you'), T(26, 40, 'What should I cook?', { s: 12.5 }), R(14, 62, 172, 30, { k: C.brain, r: 8 }), T(26, 82, 'keep in mind: vegetarian', { s: 12, f: C.brain }))],
  ],
  web: [
    ['A question about now', mini('A question bubble', bubble(14, 36, 172, 44, '', 'you'), T(26, 62, 'RBI repo rate right now?', { s: 12.5 }))],
    ['Scrub, search, read 3 pages, keep 4 passages', mini('Pages turning into a few passages', ...[0, 1, 2].map((i) => R(10 + i * 34, 24, 28, 60, { r: 4 })), A(116, 54, 136, 54, { k: C.leave }), ...[0, 1, 2, 3].map((i) => R(142, 22 + i * 18, 48, 12, { f: C.leave, r: 4 })))],
    ['An answer with numbered sources', mini('An answer with a citation chip', bubble(14, 30, 172, 44, '', 'ronie'), T(26, 57, 'It’s 5.50%', { s: 13 }), chip(118, 42, '[3]', C.leave))],
  ],
  voice: [
    ['You speak', mini('A microphone', `<rect x="86" y="20" width="28" height="50" rx="14" fill="none" stroke="${C.you}" stroke-width="4"/>`, L('M74,58a26,26 0 0 0 52,0M100,84v14', { k: C.you, sw: 4 }))],
    ['On-device recognizer, brain, then Paradee', mini('Three steps in a row', chip(6, 44, 'to text', C.you), A(70, 57, 82, 57, { k: C.text2 }), chip(86, 44, 'brain', C.brain), A(138, 57, 150, 57, { k: C.text2 }), chip(152, 44, 'voice', C.stay))],
    ['Ronie talks back, sentence by sentence', mini('Sound waves', ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => R(30 + i * 12, 58 - [10, 22, 34, 18, 40, 26, 14, 30, 38, 20, 12, 6][i], 6, [10, 22, 34, 18, 40, 26, 14, 30, 38, 20, 12, 6][i] * 2, { f: C.stay, k: C.stay, r: 3, sw: 0 })))],
  ],
  eyes: [
    ['A photo and a question', mini('A receipt photo and a question', R(20, 14, 64, 90, { r: 6 }), ...[0, 1, 2, 3].map((i) => L(`M30,${34 + i * 14}h44`, { k: C.line, sw: 3 })), bubble(100, 40, 90, 34, 'Total?', 'you'))],
    ['The projector turns it into tokens', mini('A photo becoming token chips', R(14, 36, 40, 50, { r: 4 }), A(60, 61, 84, 61, { k: C.gpu }), chip(90, 24, 'img', C.gpu), chip(90, 54, 'img', C.gpu), chip(140, 24, 'img', C.gpu), chip(140, 54, 'Total?', C.you))],
    ['The brain answers about it', mini('An expense card', R(20, 26, 160, 64, { r: 10, k: C.gpu }), T(34, 50, 'Merchant: …', { s: 13 }), T(34, 74, 'Total: …', { s: 13, w: 700 }))],
  ],
  draw: [
    ['Your words and random noise', mini('A square of noise', ...Array.from({ length: 36 }, (_, i) => R(60 + (i % 6) * 13, 16 + Math.floor(i / 6) * 13, 12, 12, { f: [C.line, C.card, C.dim, C.brain][(i * 7) % 4], k: 'none', r: 1, sw: 0 })))],
    ['3 cleaning steps on the GPU', mini('Noise getting clearer in three steps', ...[0, 1, 2].map((i) => R(14 + i * 62, 30, 50, 50, { f: [C.dim, C.brain, C.stay][i], r: 6, k: 'none', sw: 0 })))],
    ['A tiny decoder makes the picture', mini('A finished picture with a sun and hills', R(50, 14, 100, 90, { r: 8 }), `<circle cx="122" cy="38" r="10" fill="${C.leave}"/>`, L('M52,92L84,58L106,80L124,64L148,92', { k: C.stay, sw: 3 }))],
  ],
};
void R; void L; void A; void phone;
