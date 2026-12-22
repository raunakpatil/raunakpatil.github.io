// Find the twins: real misspelled cities next to the real ones, with two look-alikes that are different places.
import { h, shuffle } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

const PAIRS = [
  ['sao paluo', 'são paulo', 'Two letters changed places.'], ['garulhos', 'guarulhos', 'One letter went missing.'], ['floranopolis', 'florianopolis', 'One letter went missing.'],
  ['sbc', 'sao bernardo do campo', 'Locals shorten it, like “LA” for Los Angeles. A computer has no idea.'], ['robeirao preto', 'ribeirao preto', 'An o instead of an i.'],
  ['sao jose dos pinhas', 'sao jose dos pinhais', 'One letter went missing.'], ['s jose do rio preto', 'sao jose do rio preto', 'Someone was in a hurry.'],
];
export function twins() {
  return game({ id: 'clean-2', title: 'Find the twins', how: 'Every city is here twice: once spelled right, once the way a seller really typed it. **Tap two cards that mean the same place.** Careful: some different cities look alike.',
    start({ body, finish }) {
      let first = null, done = 0, slips = 0; const n = h('b', { text: '0/7' }), sl = h('b', { text: 0 }), msg = line();
      const cards = shuffle(PAIRS.flatMap(([a, b], i) => [[a, i], [b, i]])).map(([t, i]) => { const b = h('button', { type: 'button', class: 'twin', 'data-pair': i, 'aria-pressed': 'false', text: t, onclick: () => pick(b, i) }); return b; });
      const pick = (b, i) => {
        if (first === b) { b.setAttribute('aria-pressed', 'false'); first = null; return; }
        if (!first) { first = b; b.setAttribute('aria-pressed', 'true'); msg.set('And its twin?'); return; }
        const a = first; first = null; a.setAttribute('aria-pressed', 'false');
        if (a.dataset.pair !== b.dataset.pair) { slips++; sl.textContent = slips; shake(a); shake(b); msg.set(/^(sao|s) jose/.test(a.textContent) && /^(sao|s) jose/.test(b.textContent) ? 'They look alike, but those are two different cities, about 500 km apart.' : 'Those are two different places.', 'bad'); return; }
        [a, b].forEach((x) => { x.disabled = true; x.classList.add('match'); }); n.textContent = `${++done}/7`; msg.set(PAIRS[i][2], 'good');
        if (done === 7) finish(slips === 0 ? 3 : slips <= 3 ? 2 : 1, slips ? `Seven pairs, ${slips} mix-up${slips === 1 ? '' : 's'}` : 'Seven pairs, no mix-ups', 'To you, “garulhos” is obviously a typo. To a computer it’s a brand new city, with its own line in the report. Cleaning is teaching the computer what you just saw at a glance.');
      };
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'pairs'), h('span', {}, sl, 'mixed up')), h('div', { class: 'twins' }, cards), msg.el);
    } });
}
