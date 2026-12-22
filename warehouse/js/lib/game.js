// The frame every mini-game sits in: goal, best score, and a result that says what the game just taught.
import { h, P, btn, svg } from './ui.js';
import { progress } from './progress.js';

export function stampIcon(on) {
  const s = svg('svg', { viewBox: '0 0 44 44', 'aria-hidden': 'true' });
  svg('rect', { x: 3, y: 3, width: 38, height: 38, rx: 3, fill: on ? '#ffc517' : '#fff', stroke: '#111a22', 'stroke-width': 2.5, 'stroke-dasharray': on ? '' : '4 4' }, s);
  if (on) svg('path', { d: 'M12 23l7 7 14-16', fill: 'none', stroke: '#111a22', 'stroke-width': 4.5, 'stroke-linecap': 'square' }, s);
  return s;
}
export function game({ id, title, how, start }) {
  const best = h('span', { class: 'game-best' });
  const body = h('div', { class: 'game-body' });
  const root = h('section', { class: 'game', 'data-game': id, 'aria-label': `Game: ${title}` },
    h('div', { class: 'game-head' }, h('h2', { text: title }), best, P(how)), body);
  const showBest = () => { const n = progress.get().stamps[id]; best.textContent = n ? `Best: ${n} of 3 stamps` : 'Not played yet'; };
  showBest(); progress.onChange(showBest);
  const api = {
    body,
    // stamps 1-3, a headline about what happened, and the lesson in one or two sentences
    finish(stamps, headline, lesson, ...extra) {
      progress.stamp(id, stamps);
      const r = h('div', { class: 'result', role: 'status', tabindex: -1 }, h('h3', { text: headline }),
        h('div', { class: 'stamps', role: 'img', 'aria-label': `${stamps} of 3 stamps` }, [1, 2, 3].map((i) => { const s = stampIcon(i <= stamps); if (i <= stamps) { s.classList.add('thump'); s.style.animationDelay = `${i * 0.22}s`; } return s; })),
        P(lesson, 'learned'), extra, btn('Play again', () => run(), 'slim'));
      body.append(r);
      r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      root.dispatchEvent(new CustomEvent('won', { bubbles: true, detail: { id, stamps } }));
    },
  };
  const run = () => { body.replaceChildren(); start(api); };
  run();
  return root;
}
export const line = () => {
  const el = h('p', { class: 'say-line', role: 'status' });
  return { el, set(text, tone = '') { el.className = `say-line ${tone}`; el.replaceChildren(text); } };
};
export const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
