// Make a promise you can keep: choose delivery dates and see, on real parcels, how many would have come late.
import { h, P, btn, fmt } from '../lib/ui.js';
import { game, line } from '../lib/game.js';
const LIMIT = 6;

export function promise({ days, today }) {
  const regions = today.map((t) => t.region), size = Object.fromEntries(regions.map((r) => [r, days[r].reduce((a, b) => a + b, 0)])), all = Object.values(size).reduce((a, b) => a + b, 0);
  const late = (r, x) => days[r].slice(x + 1).reduce((a, b) => a + b, 0) / size[r] * 100;
  const single = Array.from({ length: 61 }, (_, x) => x).find((x) => regions.every((r) => late(r, x) <= LIMIT));
  return game({ id: 'ask-2', title: 'Make a promise you can keep', how: `You run the shop. When someone orders, you tell them how many days it will take. Promise too little and parcels come late. Promise too much and people wonder why it takes so long. **Get every bar into the green, with the shortest promise you can.**`,
    start({ body, finish }) {
      const x = Object.fromEntries(regions.map((r) => [r, 20])); let split = false; const avgB = h('b', {}), lateB = h('b', {}), msg = line(), rows = h('div', { class: 'stack' });
      const slider = (label, get, set) => { const i = h('input', { type: 'range', min: 10, max: 50, value: get(), 'aria-label': `Promised days, ${label}`, oninput: () => { set(Number(i.value)); paint(); } }); return i; };
      const one = h('div', { class: 'pone' }), oneN = h('b', {}), oneS = slider('all of Brazil', () => 20, (v) => regions.forEach((r) => { x[r] = v; })); one.append(h('span', {}, 'One promise for all of Brazil: ', oneN), oneS);
      const parts = regions.map((r) => { const n = h('b', {}), bar = h('i', {}), pct = h('b', {}), s = slider(r, () => x[r], (v) => { x[r] = v; }); s.hidden = true; const el = h('div', { class: 'preg', 'data-r': r }, h('div', { class: 'ptop' }, h('span', {}, h('b', { text: r }), ` · ${fmt.int(size[r])} parcels`), n), s, h('div', { class: 'plate' }, h('div', { class: 'pbar' }, bar), pct)); return { r, n, bar, pct, s, el }; });
      const paint = () => {
        let L = 0, D = 0; oneN.textContent = `${x[regions[0]]} days`;
        for (const p of parts) { const l = late(p.r, x[p.r]), ok = l <= LIMIT; L += l * size[p.r]; D += x[p.r] * size[p.r]; p.n.textContent = `${x[p.r]} days`; p.s.value = x[p.r]; p.bar.style.width = `${Math.min(100, l * 2)}%`; p.bar.style.background = ok ? 'var(--good)' : 'var(--bad)'; p.pct.textContent = `${l.toFixed(1)}% late`; p.pct.style.color = ok ? 'var(--good)' : 'var(--bad)'; }
        avgB.textContent = (D / all).toFixed(1); lateB.textContent = `${(L / all).toFixed(1)}%`;
        const bad = regions.filter((r) => late(r, x[r]) > LIMIT); done.disabled = bad.length > 0;
        msg.set(bad.length ? `Too many late parcels in ${bad.length === 5 ? 'every region' : bad.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : split ? 'All green. Can any promise be shorter?' : 'All green. But look how long most people are now told to wait. Try a promise for each region.', bad.length ? 'bad' : 'good');
      };
      const each = btn('A promise for each region', () => { split = true; each.disabled = true; one.hidden = true; parts.forEach((p) => { p.s.hidden = false; }); paint(); });
      const done = btn('This is my promise', () => { const avg = regions.reduce((a, r) => a + x[r] * size[r], 0) / all; [done, each].forEach((b) => { b.disabled = true; }); body.querySelectorAll('input').forEach((i) => { i.disabled = true; });
        finish(avg <= 27.5 ? 3 : avg <= 32 ? 2 : 1, `You promise ${avg.toFixed(0)} days on average`, `One promise for the whole country needs **${single} days** to keep every region green, because the far north takes so long. A promise for each region gets there with about **26**. The parcels didn’t get any faster. You just told people the truth.`,
          h('p', { class: 'small muted', style: 'margin-bottom:14px', text: 'This replays 96,470 real deliveries against your promise. What it can’t tell you: whether a longer promise would scare some buyers away. For that, the shop would have to try it.' })); }, 'go');
      rows.append(one, ...parts.map((p) => p.el));
      const base = today.map((t) => t.promised * size[t.region]).reduce((a, b) => a + b, 0) / all, baseLate = today.map((t) => t.late * size[t.region]).reduce((a, b) => a + b, 0) / all;
      body.append(h('div', { class: 'hud' }, h('span', {}, avgB, 'days promised on average'), h('span', {}, lateB, 'late overall')), rows, msg.el, h('div', { class: 'row', style: 'margin-top:8px' }, done, each), P(`Green means no more than ${LIMIT} in 100 parcels come late. The real shop promised ${base.toFixed(0)} days on average and was late with ${baseLate.toFixed(1)}%. In the Northeast it was ${today.find((t) => t.region === 'Northeast').late}%.`, 'small muted')); paint();
    } });
}
