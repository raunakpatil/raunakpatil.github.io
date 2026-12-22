// 96,470 deliveries as 500 dots in an arena: the answer you can see before you read a number.
import { h, P, btn, svg, fmt, calm } from '../lib/ui.js';
import { reveal } from '../lib/motion.js';

const LOOK = { ok: '#6fe3cb', late: '#ff8358', one: '#ff4d5e', off: '#3a2f96', dim: '#a2587f' };
export function arena(groups) {
  const L = Object.fromEntries(groups.map((g) => [g.is_late, g])), all = L[false].orders + L[true].orders, N = 500, lateN = Math.round(L[true].orders / all * N), each = Math.round(all / N);
  const oneLate = Math.round(L[true].ones / all * N), oneOk = Math.round(L[false].ones / all * N);
  // five lanes around a stadium, the same distance between seats everywhere
  const s = svg('svg', { viewBox: '0 0 640 400', role: 'img', 'aria-label': `${N} dots, ${lateN} of them late` }), lanes = [0, 1, 2, 3, 4].map((i) => ({ r: 88 + i * 21, half: 118 })), len = lanes.map((l) => 4 * l.half + 2 * Math.PI * l.r), sum = len.reduce((a, b) => a + b, 0), seats = [];
  let left = N;
  lanes.forEach((l, i) => { const n = i === 4 ? left : Math.round(N * len[i] / sum); left -= n; for (let k = 0; k < n; k++) { let d = (k + (i % 2) / 2) / n * len[i]; const arc = Math.PI * l.r; let x, y; if (d < l.half) { x = d; y = -l.r; } else if (d < l.half + arc) { const a = (d - l.half) / l.r - Math.PI / 2; x = l.half + Math.cos(a) * l.r; y = Math.sin(a) * l.r; } else if (d < 3 * l.half + arc) { x = l.half - (d - l.half - arc); y = l.r; } else if (d < 3 * l.half + 2 * arc) { const a = (d - 3 * l.half - arc) / l.r + Math.PI / 2; x = -l.half + Math.cos(a) * l.r; y = Math.sin(a) * l.r; } else { x = -l.half + (d - 3 * l.half - 2 * arc); y = -l.r; } const f = (k + (i % 2) / 2) / n; seats.push({ x: 320 + x, y: 200 + y, f: Math.min(f, 1 - f) }); } });
  seats.sort((a, b) => a.f - b.f);
  const dots = seats.map((p) => svg('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 6.4, fill: LOOK.off }, s));
  const T = (y, size, w) => { const t = svg('text', { x: 320, y, 'text-anchor': 'middle', 'font-size': size, 'font-weight': w, fill: '#fff' }, s); return t; }, big = T(208, 58, 800), sub = T(236, 17, 400);
  const isLate = (i) => i >= N - lateN, isOne = (i) => (isLate(i) ? i >= N - oneLate : i % Math.floor((N - lateN) / oneOk) === 4 && i / Math.floor((N - lateN) / oneOk) < oneOk);
  const VIEW = {
    all: ['All deliveries', (i) => (isLate(i) ? 'late' : 'ok'), all, 'parcels delivered', `Every dot is about **${each} deliveries**. ${lateN} of the ${N} dots are orange: those came late. Most of the time, this shop does fine.`],
    late: ['Only the late ones', (i) => (isLate(i) ? 'late' : 'off'), L[true].orders, 'came late', `Late parcels are a small corner of the arena: **${(L[true].orders / all * 100).toFixed(1)} in 100**. So are they worth worrying about? Try the next button.`],
    one: ['Who gave one star?', (i) => (isOne(i) ? 'one' : isLate(i) ? 'dim' : 'off'), L[true].ones + L[false].ones, 'gave one star', `Red dots gave **one star**. Look how they crowd into the late corner: **${oneLate} of ${lateN}** late dots, against ${oneOk} of the ${N - lateN} on time. That small corner makes more than a third of all the anger.`],
  };
  const note = h('div', { class: 'stack' }); let run = 0;
  const show = (k) => {
    const [, look, n, word, text] = VIEW[k], id = ++run, t0 = performance.now(), T0 = calm() ? 1 : 1500; let done = 0; sub.textContent = word; note.replaceChildren(P(text)); bs.forEach(([key, b]) => b.setAttribute('aria-pressed', String(key === k)));
    if (k === 'all') dots.forEach((d) => d.setAttribute('fill', LOOK.off));
    const step = () => { if (id !== run) return; const f = Math.min(1, (performance.now() - t0) / T0), e = 1 - (1 - f) ** 2, to = Math.round(e * N); for (; done < to; done++) { const d = dots[done], v = LOOK[look(done)]; if (d.getAttribute('fill') !== v) { d.setAttribute('fill', v); if (!calm() && v !== LOOK.off && v !== LOOK.dim) d.animate([{ r: '11px' }, { r: '6.4px' }], { duration: 380 }); } } big.textContent = fmt.int(e * n); if (f < 1) requestAnimationFrame(step); };
    step();
  };
  const bs = Object.entries(VIEW).map(([k, v]) => [k, btn(v[0], () => show(k), 'slim')]);
  const el = h('div', { class: 'arena' }, s, h('div', { class: 'arena-side stack' }, h('div', { class: 'row' }, bs.map((b) => b[1])), note));
  big.textContent = fmt.int(all); sub.textContent = 'parcels delivered'; note.append(P(VIEW.all[4])); bs[0][1].setAttribute('aria-pressed', 'true'); dots.forEach((d, i) => d.setAttribute('fill', LOOK[VIEW.all[1](i)]));
  reveal(s, () => show('all'));
  return el;
}
