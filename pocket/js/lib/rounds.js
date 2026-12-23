// A game made of rounds: a question (with an optional picture or panel), a few choices, then the real answer,
// often as bars of real numbers. Most station games are built from this.
import { h, P, btn, rich } from './ui.js';
import { game, line, shake } from './game.js';

// bars: [[label, value 0-1, text shown, hot?]]
export const bars = (rows, color = 'var(--brain)') => h('div', { class: 'alts bars', style: 'margin-top:12px' }, rows.map(([t, v, txt, hot]) => h('div', { class: `alt shown${hot ? ' right' : ''}` }, h('span', { class: 'fill', style: `width:${Math.max(1, v * 100)}%;${hot ? '' : `background:${color};opacity:.35`}` }), h('span', { class: 't', text: t }), h('span', { class: 'pr', text: txt }))));

export function rounds({ id, title, how, items, lesson, head, pace = 0 }) {
  return game({ id, title, how,
    start({ body, finish }) {
      let k = 0, right = 0; const n = h('b', { text: `0/${items.length}` }), sc = h('b', { text: '0' }), stage = h('div', {}), msg = line();
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'rounds'), h('span', {}, sc, 'right')), head ? head() : '', stage, msg.el);
      const ask = () => {
        const it = items[k], ok = [].concat(it.a), after = h('div', {});
        const opts = it.o.map((o, i) => h('button', { type: 'button', class: 'opt', onclick: () => pick(i) }, rich(String(o))));
        stage.replaceChildren(h('h3', { style: 'font-size:20px;margin:6px 0 4px' }, `Round ${k + 1} of ${items.length}. `, rich(it.q)), it.show ? it.show() : '', h('div', { class: `opts${it.o.length > 3 ? ' many' : ''}`, style: 'margin-top:12px' }, opts), after);
        msg.set('');
        function pick(i) {
          const good = ok.includes(i); if (good) right++; else shake(stage);
          opts.forEach((b, j) => { b.disabled = true; if (ok.includes(j)) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); });
          msg.set(good ? 'Right.' : `Not quite: ${String(it.o[ok[0]]).replace(/\*\*|`/g, '')}.`, good ? 'good' : 'bad');
          after.append(it.reveal ? it.reveal() : '', it.why ? P(it.why, 'small') : '');
          k++; n.textContent = `${k}/${items.length}`; sc.textContent = right;
          const go = () => (k < items.length ? ask() : finish(right >= items.length - (items.length > 4 ? 1 : 0) ? 3 : right >= items.length / 2 ? 2 : 1, `${right} of ${items.length} right`, lesson));
          after.append(h('div', { class: 'row', style: 'margin-top:12px' }, btn(k < items.length ? 'Next round' : 'See the result', go, 'go')));
          void pace;
        }
      };
      ask();
    } });
}
