// The frame every mini-game sits in: goal, best score, and a result that says what the game just taught.
import { h, P, btn, svg } from './ui.js';
import { progress } from './progress.js';
import { letters, party } from './motion.js';
import { play } from './sound.js';

// what stands on top of each game: [scene, who hosts it]. The rest have a 3D scene of their own.
const CAST = { 'start-2': ['files', 0], start: ['parcels', 0], sql: ['tower', 1], 'sql-2': ['tower', 1], 'sql-3': ['tower', 1], 'load-race': ['drum', 3], check: ['gate', 2], 'check-2': ['gate', 2], clean: ['wash', 0], 'clean-2': ['wash', 0], model: ['rack', 1], 'model-2': ['rack', 1], ask: ['stars', 0], 'ask-2': ['road', 3], speed: ['wall', 2], 'speed-2': ['wall', 2], dbt: ['graph', 1], 'dbt-2': ['graph', 1], daily: ['night', 3], 'daily-2': ['night', 3], lock: ['vault', 2], 'lock-2': ['vault', 2], answer: ['road', 3], 'answer-2': ['tower', 1] };

export function stampIcon(on) {
  const s = svg('svg', { viewBox: '0 0 44 44', 'aria-hidden': 'true' });
  svg('rect', { x: 3, y: 3, width: 38, height: 38, rx: 19, fill: on ? '#c8fb5b' : '#fff', stroke: on ? '#c8fb5b' : '#b9b4dc', 'stroke-width': 2.5, 'stroke-dasharray': on ? '' : '4 4' }, s);
  if (on) svg('path', { d: 'M12 23l7 7 14-16', fill: 'none', stroke: '#0d0b2e', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s);
  return s;
}
export function game({ id, title, how, start }) {
  const best = h('span', { class: 'game-best' });
  const body = h('div', { class: 'game-body' });
  const root = h('section', { class: 'game', 'data-game': id, 'aria-label': `Game: ${title}` },
    h('div', { class: `game-head ${CAST[id] ? 'live' : ''}` }, h('div', { class: 'game-say' }, h('h2', { text: title }), best, P(how)), CAST[id] && h('canvas', { class: 'game-cast', 'aria-hidden': 'true' })), body);
  let set = null, hits = 0, ended = false;
  if (CAST[id]) { const spot = root.querySelector('.game-cast'), near = new IntersectionObserver(async (seen) => { if (!seen.some((e) => e.isIntersecting)) return; near.disconnect(); try { set = (await import('./cast.js')).cast(spot, ...CAST[id]); far(); } catch (err) { console.warn('game scene', err); spot.remove(); } }, { rootMargin: '250px' }); near.observe(spot); }
  // how far you are: the first "3/9" the game shows, or else the number of right answers
  const far = () => { const m = [...body.querySelectorAll('.hud b')].map((b) => b.textContent.match(/^(\d+)\s*\/\s*(\d+)$/)).find(Boolean); set?.at(ended ? 1 : m ? m[1] / m[2] : Math.min(0.9, hits / 5)); };
  body.addEventListener('said', (e) => { const ok = e.detail === 'good'; if (ok) hits++; play(ok ? 'good' : 'bad'); set?.[ok ? 'good' : 'bad'](); setTimeout(far, 30); });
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
      ended = true; set?.win(stamps); setTimeout(() => play('win', stamps), 250);
      body.append(r); letters(r.firstChild, { swoosh: true }); if (stamps > 1) party(r, stamps === 3);
      r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      root.dispatchEvent(new CustomEvent('won', { bubbles: true, detail: { id, stamps } }));
    },
  };
  const run = () => { hits = 0; ended = false; body.replaceChildren(); start(api); set?.at(0); };
  run();
  return root;
}
export const line = () => {
  const el = h('p', { class: 'say-line', role: 'status' });
  return { el, set(text, tone = '') { el.className = `say-line ${tone}`; el.replaceChildren(text); if (tone === 'good' || tone === 'bad') el.dispatchEvent(new CustomEvent('said', { bubbles: true, detail: tone })); } };
};
export const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
