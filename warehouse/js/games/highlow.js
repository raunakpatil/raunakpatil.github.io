// Too high, too low: why a sorted list can be searched in a handful of steps.
import { h, P, btn, fmt } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

export function highLow() {
  return game({ id: 'speed-2', title: 'Too high, too low', how: 'A customer is hiding somewhere in a list of **1,000**, sorted by number. Guess, and you’ll hear “higher” or “lower”. A clever searcher never needs more than **10 guesses**. Can you do it?',
    start({ body, finish }) {
      const secret = 1 + Math.floor(Math.random() * 1000); let lo = 1, hi = 1000, n = 0;
      const nB = h('b', { text: 0 }), leftB = h('b', { text: '1,000' }), msg = line(), zone = h('i', {}), mark = h('u', { hidden: true }), track = h('div', { class: 'track', role: 'img', 'aria-label': 'What is left of the list' }, zone, mark);
      const input = h('input', { type: 'number', inputmode: 'numeric', min: 1, max: 1000, 'aria-label': 'Your guess, 1 to 1,000', class: 'guess' });
      const paint = () => { zone.style.left = `${(lo - 1) / 10}%`; zone.style.width = `${Math.max(0.6, (hi - lo + 1) / 10)}%`; leftB.textContent = fmt.int(hi - lo + 1); ends.replaceChildren(h('span', { text: fmt.int(lo) }), h('span', { text: fmt.int(hi) })); };
      const ends = h('div', { class: 'ends' });
      const go = () => {
        const g = Math.round(Number(input.value)); if (!input.value || g < 1 || g > 1000) { shake(input); msg.set('Type a number from 1 to 1,000.', 'bad'); return; }
        if (g < lo || g > hi) { shake(input); msg.set(`You already know it’s between ${fmt.int(lo)} and ${fmt.int(hi)}.`, 'bad'); return; }
        const before = hi - lo + 1; nB.textContent = ++n; mark.hidden = false; mark.style.left = `${(g - 0.5) / 10}%`; input.value = '';
        if (g === secret) { lo = hi = g; paint(); [input, ok, mid].forEach((e) => { e.disabled = true; }); msg.set(`Customer ${fmt.int(g)}. Found!`, 'good'); finish(n <= 10 ? 3 : n <= 14 ? 2 : 1, `Found in ${n} guess${n === 1 ? '' : 'es'}`, `The trick is to guess the middle: each answer throws away half the list. The shop has 96,096 customers, almost a hundred times more, and still needs only **17** guesses at most. That works because the list is **sorted**, and keeping a sorted list is exactly what an [[index]] does.`); return; }
        if (g < secret) lo = g + 1; else hi = g - 1; const gone = before - (hi - lo + 1); paint(); msg.set(`${g < secret ? 'Higher' : 'Lower'} than ${fmt.int(g)}. ${fmt.int(gone)} customer${gone === 1 ? '' : 's'} crossed off.`); if (n >= 3) mid.hidden = false; if (matchMedia('(pointer:fine)').matches) input.focus({ preventScroll: true });
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      const ok = btn('Guess', go, 'go'), mid = btn('Show me the middle', () => { input.value = Math.floor((lo + hi) / 2); }, 'slim'); mid.hidden = true;
      track.addEventListener('click', (e) => { if (input.disabled) return; const r = track.getBoundingClientRect(); input.value = Math.max(1, Math.min(1000, Math.round((e.clientX - r.left) / r.width * 1000))); });
      body.append(h('div', { class: 'hud' }, h('span', {}, nB, 'guesses'), h('span', {}, leftB, 'customers left')), track, ends, h('div', { class: 'row', style: 'margin-top:14px' }, input, ok, mid), msg.el, P('Type a number, or tap the bar.', 'small muted')); paint();
    } });
}
