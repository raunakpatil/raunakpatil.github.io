// How things move. Letters fall into place, cards spring in, a press ripples, colour bands carry you to the next
// station, and winning throws tickets. Everything here is decoration: with "reduce motion" on, none of it runs.
import { h, svg, calm } from './ui.js';
import { dots } from './dots.js';

export const SPRING = 'cubic-bezier(.2,1.35,.35,1)', OUT = 'cubic-bezier(.16,1,.3,1)';
const COL = { go: '#8b5cff', lime: '#3dff9a', mint: '#2de2ff', lilac: '#c4a8ff', orange: '#ff3bd4', ink: '#07060c' };

// ---- titles: letters drop in one by one, then a quick underline under the last word ----
export function letters(el, { swoosh = false, delay = 0 } = {}) {
  if (el.dataset.set || calm()) { if (swoosh) underline(el, 0); return; }
  el.dataset.set = '1';
  const text = el.textContent; el.setAttribute('aria-label', text);
  const words = text.split(/(\s+)/), all = [];
  el.replaceChildren(...words.map((w) => (/^\s*$/.test(w) ? document.createTextNode(w) : h('span', { class: 'w', 'aria-hidden': 'true' }, [...w].map((c) => { const s = h('span', { class: 'l', text: c }); all.push(s); return s; })))));
  const gap = Math.min(26, 620 / all.length);
  all.forEach((s, i) => s.animate([{ opacity: 0, transform: `translateY(.62em) rotate(${i % 2 ? 14 : 9}deg)`, filter: 'blur(5px)' }, { opacity: 1, filter: 'blur(0)', offset: 0.55 }, { opacity: 1, transform: 'none' }], { duration: 560, delay: delay + i * gap, easing: OUT, fill: 'backwards' }));
  if (swoosh) underline(el, delay + all.length * gap + 180);
}
function underline(el, delay) {
  let w = el.querySelector('.w:last-child');
  if (!w) { const t = el.textContent, i = t.lastIndexOf(' ') + 1; w = h('span', { class: 'w', text: t.slice(i) }); el.replaceChildren(t.slice(0, i), w); }
  const s = svg('svg', { viewBox: '0 0 200 22', preserveAspectRatio: 'none', class: 'swoosh', 'aria-hidden': 'true' });
  svg('path', { d: 'M4 9C62 3 138 2 196 6C140 7 84 11 44 18', 'vector-effect': 'non-scaling-stroke' }, s);
  w.classList.add('under'); w.append(s);
  if (!calm()) s.animate([{ clipPath: 'inset(-80% 101% -80% -4%)' }, { clipPath: 'inset(-80% -4% -80% -4%)' }], { duration: 460, delay, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
}

// ---- pictures build themselves, piece by piece; tap one to see it again ----
export function assemble(art) {
  if (calm()) return;
  const parts = [...art.querySelectorAll('svg > *')], gap = Math.min(45, 900 / parts.length);
  parts.forEach((p, i) => { p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center'; const base = p.getAttribute('transform') ? 'opacity' : 'both'; p.animate(base === 'both' ? [{ opacity: 0, transform: 'translateY(16px) scale(.8)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 440, delay: i * gap, easing: SPRING, fill: 'backwards' }); });
}

// ---- things arrive when you reach them ----
const waiting = new WeakMap();
const eye = 'IntersectionObserver' in window && new IntersectionObserver((seen) => {
  const now = seen.filter((e) => e.isIntersecting).map((e) => e.target);
  now.forEach((el, i) => { eye.unobserve(el); el.classList.remove('wait'); waiting.get(el)?.(Math.min(i, 6) * 70); });
}, { rootMargin: '0px 0px -7% 0px' });
export function reveal(el, how) {
  if (!el || !eye || calm()) return;
  waiting.set(el, how || ((d) => el.animate([{ opacity: 0, transform: 'translateY(34px) scale(.975)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: d, easing: OUT, fill: 'backwards' })));
  el.classList.add('wait'); eye.observe(el);
}
export function dress(root) {
  root.querySelectorAll('.block > h2, .game-head h2').forEach((t) => reveal(t, (d) => letters(t, { delay: d })));
  root.querySelectorAll('.block > p, .block > .panel, .block > .game, .block > .two, .block > .stack, .block > figure, .files, .qcard, .order, .words').forEach((e) => reveal(e, e.matches('.qcard') ? (d) => { e.animate([{ opacity: 0, transform: `translateY(60px) rotate(${3 - d / 40}deg)` }, { opacity: 1, transform: 'none' }], { duration: 700, delay: d, easing: SPRING, fill: 'backwards' }); setTimeout(() => assemble(e.querySelector('.pic')), d + 220); } : null));
  root.querySelectorAll('.flow li').forEach((e, i) => { reveal(e, () => { e.animate([{ opacity: 0, transform: `translateY(40px) rotate(${[-4, 2, 4][i % 3]}deg) scale(.92)` }, { opacity: 1, transform: 'none' }], { duration: 640, delay: i * 260, easing: SPRING, fill: 'backwards' }); setTimeout(() => assemble(e), i * 260 + 160); }); });
  root.querySelectorAll('.flow li .art, .qcard .pic').forEach((e) => e.addEventListener('click', () => assemble(e)));
}

// ---- a press sends out a ring ----
let press = null;
addEventListener('pointerdown', (e) => {
  press = { x: e.clientX, y: e.clientY, t: performance.now() };
  if (calm() || !e.target.closest?.('button:not(:disabled), a.btn, .route a, .bin, .opt')) return;
  const r = h('span', { class: 'ring', style: `left:${e.clientX}px;top:${e.clientY}px` }); document.body.append(r);
  r.animate([{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 0.55 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 520, easing: OUT }).onfinish = () => r.remove();
}, { passive: true, capture: true });

// ---- from station to station: the press floods the screen, the next name lands, colour bands wipe it away ----
let busy = 0;
export function travel(title, no) {
  if (calm()) return { covered: Promise.resolve(), leave() {} };
  const id = ++busy; document.querySelectorAll('.travel').forEach((e) => e.remove());
  const p = press && performance.now() - press.t < 700 ? press : { x: innerWidth / 2, y: innerHeight / 2 }, R = Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y)) + 40;
  const name = h('div', { class: 'travel-name' }, h('small', {}, dots(String(no).padStart(2, '0'), { color: '#3dff9a', label: `Station ${no}` })), h('b', { text: title }));
  const root = h('div', { class: 'travel', 'aria-hidden': 'true' }, [['#1b1533', 0], ['#3b1f7a', 60], ['#0b0914', 120]].map(([c, d]) => { const r = h('i', { style: `left:${p.x}px;top:${p.y}px;width:${R * 2}px;height:${R * 2}px;background:${c}` }); r.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 340, delay: d, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'both' }); return r; }), name);
  document.body.append(root);
  letters(name.lastChild, { delay: 260 }); name.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 300, fill: 'backwards' });
  const t0 = performance.now(), covered = new Promise((r) => setTimeout(r, 460));
  return { covered, leave() {
    setTimeout(() => {
      if (id !== busy) return root.remove();
      const bands = h('div', { class: 'bands' }, [COL.go, COL.orange, COL.mint, COL.ink].map((c) => h('i', { style: `background:${c}` })));
      root.replaceChildren(bands);
      bands.animate([{ transform: 'rotate(-14deg) translateY(0)' }, { transform: 'rotate(-14deg) translateY(-215vmax)' }], { duration: 640, easing: 'cubic-bezier(.6,0,.25,1)', fill: 'forwards' }).onfinish = () => root.remove();
    }, Math.max(0, 780 - (performance.now() - t0)));
  } };
}

// ---- winning: tokens everywhere ----
const WORDS = ['token', 'local', 'yours', 'ok', 'GPU', 'offline', '✓', 'nice'];
export function party(from, big = true) {
  if (calm()) return;
  const c = h('canvas', { class: 'party', 'aria-hidden': 'true' }), g = c.getContext('2d'), k = Math.min(devicePixelRatio, 2), W = innerWidth, H = innerHeight; c.width = W * k; c.height = H * k; g.scale(k, k); document.body.append(c);
  const r = from.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = Math.min(H * 0.7, Math.max(120, r.top + 60)), cols = [COL.go, COL.lime, COL.mint, COL.orange], R = Math.random, s = W < 600 ? 0.72 : 1;
  const bits = Array.from({ length: big ? 90 : 34 }, (_, i) => { const a = -Math.PI / 2 + (R() - 0.5) * 2.9, v = 380 + R() * 760, t = i < (big ? 20 : 6); return { w: WORDS[i % WORDS.length], t, x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cols[i % 4], r: R() * 6.3, vr: (R() - 0.5) * 7, f: R() * 6.3, vf: 3 + R() * 6, z: (t ? 1 : 0.6 + R() * 0.7) * s }; });
  let last = performance.now(); const t0 = last;
  const draw = (now) => {
    const dt = Math.min(0.04, (now - last) / 1000), age = (now - t0) / 1000; last = now; g.clearRect(0, 0, W, H); g.globalAlpha = Math.max(0, Math.min(1, (3 - age) / 0.6));
    for (const b of bits) {
      b.vx *= 1 - dt * 1.5; b.vy += (b.t ? 520 : 640) * dt; b.vy *= 1 - dt * 1.1; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.vr *= 1 - dt * 0.7; b.f += b.vf * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(b.z, b.z * (0.35 + 0.65 * Math.abs(Math.cos(b.f)))); g.fillStyle = b.c;
      if (!b.t) g.fillRect(-5, -3, 10, 6);
      else { g.beginPath(); g.roundRect(-46, -23, 92, 46, 5); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(22, -23, 5, 0, 7); g.arc(22, 23, 5, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = COL.ink; g.font = '700 15px "Overpass Mono"'; g.textAlign = 'center'; g.fillText(b.w, -12, 6, 64); g.fillStyle = b.c === COL.lime ? COL.ink : '#fff'; g.beginPath(); g.arc(32, 0, 5, 0, 7); g.fill(); }
      g.restore();
    }
    if (age < 3) requestAnimationFrame(draw); else c.remove();
  };
  requestAnimationFrame(draw);
}

// ---- a lime tick with rays, on whatever was just right ----
export function tick(el) {
  if (calm()) return;
  const s = svg('svg', { viewBox: '0 0 100 100', class: 'tick', 'aria-hidden': 'true' });
  const rays = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return svg('line', { x1: 50 + Math.cos(a) * 33, y1: 50 + Math.sin(a) * 33, x2: 50 + Math.cos(a) * 45, y2: 50 + Math.sin(a) * 45, pathLength: 1 }, s); });
  svg('circle', { cx: 50, cy: 50, r: 26 }, s); const p = svg('path', { d: 'M38 51l9 9l16-19', pathLength: 1 }, s); el.append(s);
  s.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1)' }], { duration: 420, easing: SPRING }); p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, delay: 170, fill: 'backwards' });
  rays.forEach((r) => r.animate([{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.5 }, { strokeDashoffset: -1, opacity: 1 }], { duration: 700, delay: 160, fill: 'both' }));
}
