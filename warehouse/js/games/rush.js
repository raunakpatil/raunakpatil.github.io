// Rush hour: catch bad values on a moving belt, then let the automatic checks do the same at full speed.
import { h, btn, shuffle } from '../lib/ui.js';
import { game, line } from '../lib/game.js';

const GOOD = [['stars', '5'], ['stars', '1'], ['price', 'R$ 49.90'], ['state', 'SP'], ['took', '9 days'], ['weight', '850 g'], ['date', '8 Dec'], ['items', '2'], ['price', 'R$ 6,735'], ['took', '41 days'], ['fee', 'R$ 0'], ['state', 'BA']];
const BAD = [['stars', '6', 'Stars only go up to 5.'], ['price', 'R$ -20', 'A price can’t be below zero.'], ['took', '-2 days', 'Nothing arrives before it’s sent.'], ['weight', '0 g', 'Nothing weighs nothing.'], ['date', '31 Feb', 'February never has 31 days.'], ['state', '??', 'That isn’t a state.'], ['items', '-1', 'You can’t buy minus one thing.'], ['stars', 'blue', 'Stars must be a number.']];

export function rush() {
  return game({ id: 'check-2', title: 'Rush hour at the gate', how: 'Now the belt is moving, and it keeps getting faster. **Tap every value that can’t be true** before it reaches the report. Leave the good ones alone.',
    start({ body, finish }) {
      const caught = h('b', { text: 0 }), through = h('b', { text: 0 }), wasted = h('b', { text: 0 }), msg = line();
      const lane = h('div', { class: 'rush' }, h('div', { class: 'gate' }, h('span', { text: 'the report' })));
      const go = btn('Start the belt', () => play(false), 'go');
      body.append(h('div', { class: 'hud' }, h('span', {}, caught, 'caught'), h('span', {}, through, 'got through'), h('span', {}, wasted, 'good ones lost')), lane, msg.el, h('div', { class: 'row', style: 'margin-top:8px' }, go));
      msg.set('Eight bad values are hiding among twenty.');
      let hits = 0, missed = 0, lost = 0, autoBtn;
      function play(auto) {
        go.disabled = true; let n = 0, live = [], clock = 0, due = 0, last = performance.now(), stopped = 0;
        const deck = shuffle([...GOOD.map((x) => [...x]), ...BAD]), W = lane.clientWidth, end = W - 64, speed = () => (auto ? W * 1.1 : W / Math.max(3.4, 6.4 - n * 0.16)), gap = () => (auto ? 0.13 : Math.max(0.85, 1.5 - n * 0.035));
        msg.set(auto ? 'The checks are watching…' : 'Go!');
        const remove = (p, cls) => { p.gone = true; p.el.classList.add(cls); p.el.disabled = true; setTimeout(() => p.el.remove(), 380); };
        const tapIt = (p) => { if (p.gone) return; if (p.why) { if (auto) stopped++; else { hits++; caught.textContent = hits; msg.set(`Caught! ${p.why}`, 'good'); } remove(p, 'zap'); } else if (!auto) { lost++; wasted.textContent = lost; msg.set(`“${p.name} ${p.val}” was fine. You threw away good data.`, 'bad'); remove(p, 'oops'); } };
        const step = (now) => {
          if (!lane.isConnected) return;
          const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
          if (n < deck.length && clock >= due) { const [name, val, why] = deck[n], p = { x: -96, name, val, why, lane: n % 3 }; p.el = h('button', { type: 'button', class: 'parcel', 'data-bad': why ? '1' : '0', style: `top:${12 + p.lane * 74}px`, onpointerdown: () => tapIt(p), onclick: () => tapIt(p) }, h('small', { text: name }), val); if (auto) p.el.disabled = true; lane.append(p.el); live.push(p); n++; due = clock + gap(); }
          for (const p of live) { if (p.gone) continue; p.x += speed() * dt; p.el.style.transform = `translateX(${p.x}px)`; if (auto && p.why && p.x > W * 0.42) tapIt(p); else if (p.x > end) { if (p.why && !auto) { missed++; through.textContent = missed; msg.set(`“${p.name} ${p.val}” got into the report. ${p.why}`, 'bad'); } remove(p, 'in'); } }
          live = live.filter((p) => !p.gone);
          if (n < deck.length || live.length) return requestAnimationFrame(step);
          if (!auto) { msg.set(missed ? `${missed} bad value${missed === 1 ? '' : 's'} got into the report. Now watch the automatic checks do the same twenty.` : 'Nothing got past you. Now watch the automatic checks do the same twenty.', missed ? 'bad' : 'good'); autoBtn = btn('Switch on the checks', () => play(true), 'go'); go.replaceWith(autoBtn); autoBtn.focus({ preventScroll: true }); lane.classList.add('auto'); return; }
          msg.set(`The checks stopped all ${stopped}, and let every good one pass.`, 'good');
          const slips = missed + lost; finish(slips === 0 ? 3 : slips <= 3 ? 2 : 1, `You caught ${hits} of 8. The checks caught ${stopped} of 8.`, 'You need sharp eyes for every single value. A check needs a rule, written once: “stars must be between 1 and 5”. After that it never blinks, never gets tired, and works at any speed.');
        };
        if (auto) autoBtn.disabled = true;
        requestAnimationFrame((t) => { last = t; step(t); });
      }
    } });
}
