// Wash bay: pick the gentlest tool that works, feel why medians beat averages, then clean a million points.
import { twins } from '../games/twins.js';
import { h, P, block, btn, sql, svg, svgText, fmt } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const UF = 'ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to';
const TOOLS = {
  accents: ['Remove accents', (s) => plain(s).toLowerCase()],
  marks: ['Fix odd marks', (s) => s.replace(/[´`]/g, "'").replaceAll('&oacute;', 'o')],
  cut: ['Cut the extra bit', (s) => s.replace(/\s*\(.*$/, '').replace(/\s*[/\\,].*$/, '').replace(/\s+-\s+.*$/, '').replace(new RegExp(`-(${UF})$`), '')],
  space: ['Tidy the spaces', (s) => s.replace(/\s+/g, ' ').trim()],
};
const LEVELS = [
  ['são paulo', '04557', 'accents', 'Half the file writes it with the accent, half without. To a computer those are two cities.'],
  ['sao  paulo', '05303', 'space', 'Two spaces. You can hardly see it, but the database can.'],
  ['rio de janeiro, rio de janeiro, brasil', '22793', 'cut', 'City, state and country in one box. We only want the first.'],
  ['sao paluo', '08050', 'zip', 'A typo. No rule about commas or accents fixes that, but the zip code knows.'],
  ["arraial d'ajuda (porto seguro)", '45816', 'cut', 'The part in brackets is the bigger town nearby.'],
  ['santa barbara d´oeste', '13450', 'marks', 'That ´ isn’t an apostrophe. It only looks like one.'],
  ['vendas@creditparts.com.br', '87025', 'zip', 'Our order’s seller. There’s no city in there to rescue, so the zip code decides: Maringá.'],
];
export const cleanCity = (s) => ['marks', 'accents', 'cut', 'space'].reduce((v, t) => TOOLS[t][1](v), s).replace(/^[^a-z0-9]+/, '');

export async function build(root, ctx) {
  const site = await ctx.site(), known = new Set(site.known_cities);
  const isCity = (s) => s.length >= 3 && known.has(s);
  root.append(h('section', { class: 'block' }, game({ id: 'clean', title: 'Scrub the city names', how: 'Sellers typed these by hand. Turn each one into a real city with the **gentlest tool that works**. The zip code always gives an answer, but it throws away what the seller wrote, so save it for last.',
    start({ body, finish }) {
      let i = 0, slips = 0; const hud = h('div', { class: 'hud' }), area = h('div', {}); body.append(hud, area);
      const level = () => {
        const [raw, zip, best, why] = LEVELS[i]; let s = raw, used = 0;
        const word = h('div', { style: 'font:600 clamp(19px,5.4vw,30px)/1.3 var(--mono);background:var(--floor);border-radius:var(--r);padding:20px 16px;overflow-wrap:anywhere;white-space:pre-wrap;text-align:center' }), msg = line(), more = h('div', { style: 'margin-top:12px' });
        const show = () => { word.textContent = s; word.style.background = isCity(s) ? 'var(--good-bg)' : ''; hud.replaceChildren(h('span', {}, h('b', { text: `${i + 1}/${LEVELS.length}` }), 'names'), h('span', {}, h('b', { text: slips }), slips === 1 ? 'slip' : 'slips')); };
        const done = (note, tone) => { show(); bs.forEach((b) => { b.disabled = true; }); msg.set(note, tone); more.replaceChildren(btn(i < LEVELS.length - 1 ? 'Next name' : 'Finish', () => { if (++i < LEVELS.length) level(); else finish(slips === 0 ? 3 : slips <= 3 ? 2 : 1, slips ? `Seven names clean, ${slips} slip${slips === 1 ? '' : 's'}` : 'Seven names clean, no slips', 'You just wrote the project’s cleaning rule: tidy the text, and if it still isn’t a city anyone has heard of, trust the zip code. It fixed 44 sellers, and turned up 35 more with the wrong state.'); }, 'go')); more.firstChild.focus({ preventScroll: true }); };
        const use = (t) => {
          if (t === 'zip') { const c = site.zip_city[zip]; s = c[0]; if (best !== 'zip') { slips++; done(`That works, but a gentler tool would have kept what the seller wrote. ${why}`, 'bad'); } else done(`${why}`, 'good'); return; }
          const n = TOOLS[t][1](s); used++;
          if (n === s) { slips++; shake(word); msg.set('Nothing to do there. Try another tool.', 'bad'); show(); return; }
          s = n; if (isCity(s)) done(why, 'good'); else { slips++; show(); msg.set('Better, but still not a city we know.', 'bad'); }
        };
        const bs = [...Object.entries(TOOLS).map(([k, [n]]) => btn(n, () => use(k))), btn(`Ask zip code ${zip}`, () => use('zip'))];
        area.replaceChildren(word, h('div', { class: 'row', style: 'margin-top:12px' }, bs), msg.el, more); show();
      };
      level();
    } })));
  root.append(h('section', { class: 'block' }, twins()));
  root.append(block('Why the middle beats the average', 'Where is this zip code? We have seven GPS points, and the red one is wrong. **Drag it far away** and see who gets fooled: the [[average]], or the point in the middle, called the [[median]].', medianDemo()));
  const box = h('div', { class: 'stage', style: 'height:540px' }, h('div', { class: 'hint', text: 'Drag to turn the map' })), panel = h('div', { class: 'panel stack' });
  root.append(block('A million points, one per zip code', 'The map file has 1,000,163 GPS readings. A quarter are exact copies, and 42 aren’t even in Brazil: one Brazilian zip code turns up in the Philippines.', h('div', { class: 'two wide' }, box, panel)));
  const geo = await ctx.geo(); (await import('../scenes/brazil.js')).brazil(box, panel, geo);
  root.append(block('Make your own mess', 'Type any Brazilian city as badly as you like, and watch the rules clean it up.', own(isCity)));
}

function own(isCity) {
  const input = h('input', { type: 'text', value: '  SÃO PAULO / SP', 'aria-label': 'A city, badly typed', autocomplete: 'off', style: 'width:100%;font:400 18px var(--mono);padding:12px;border:2px solid var(--line);border-radius:var(--r)' }), out = h('p', { role: 'status', style: 'font-size:19px' });
  const go = () => { const c = cleanCity(input.value); out.replaceChildren(h('code', { text: c || '(nothing left)' }), isCity(c) ? ' is a real city. We keep it.' : ' isn’t a city we know, so the zip code would decide.'); }; input.addEventListener('input', go); go();
  return h('div', { class: 'panel two' }, h('div', { class: 'stack' }, input, out, P('Nothing is hidden: a column called `is_city_from_geolocation` marks every row where the zip code won.', 'small muted')),
    sql("c := lower(unaccent(c));                 -- São Paulo\nc := regexp_replace(c, '\\s*\\(.*$', '');   -- (porto seguro)\nc := regexp_replace(c, '\\s*[/\\\\,].*$', ''); -- / sp\nc := btrim(regexp_replace(c, '\\s+', ' ', 'g'));\n\n-- unknown name? trust the zip code\nCASE WHEN known.city IS NULL\n     THEN zip.city ELSE c END"));
}

function medianDemo() {
  const W = innerWidth < 640 ? 380 : 720, H = 260, base = [[92, 120], [118, 96], [126, 146], [146, 122], [160, 92], [172, 140]], out = h('p', { role: 'status', style: 'font-weight:600' });
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, style: 'width:100%;height:auto;display:block;background:var(--floor);border-radius:4px', role: 'img', 'aria-label': 'Seven points. The average follows the red one, the median stays.' });
  base.forEach(([x, y]) => svg('circle', { cx: x, cy: y, r: 8, fill: '#00806a' }, s));
  const mark = (color, name, dy) => { const g = svg('g', {}, s); svg('path', { d: 'M-13,0H13M0,-13V13', stroke: color, 'stroke-width': 5 }, g); svgText(g, 0, dy, name, { 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 600, fill: color }); return g; };
  const med = mark('#111a22', 'median', -58), avg = mark('#c22a2b', 'average', 72); let p = [200, 116];
  const d = svg('circle', { r: 19, fill: '#c22a2b', stroke: '#ffc517', 'stroke-width': 6, style: 'cursor:grab;touch-action:none', tabindex: 0, role: 'slider', 'aria-label': 'The stray point. Use arrow keys.' }, s);
  const mid = (a) => [...a].sort((x, y) => x - y)[3], mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const draw = () => { const all = [...base, p], xs = all.map((q) => q[0]), ys = all.map((q) => q[1]), m = [mid(xs), mid(ys)], a = [mean(xs), mean(ys)]; d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); med.setAttribute('transform', `translate(${m})`); avg.setAttribute('transform', `translate(${a})`); const off = Math.hypot(a[0] - 135, a[1] - 119); out.textContent = off > 24 ? 'The average has left town. The median hasn’t moved.' : 'All together: both methods agree. Now drag the red point to the far right.'; };
  const at = (e) => { const r = s.getBoundingClientRect(); p = [Math.max(20, Math.min(W - 20, (e.clientX - r.left) / r.width * W)), Math.max(20, Math.min(H - 20, (e.clientY - r.top) / r.height * H))]; draw(); };
  d.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });   // touch-action is ignored on shapes inside an SVG
  d.addEventListener('pointerdown', (e) => { try { d.setPointerCapture(e.pointerId); } catch { /* fine */ } d.onpointermove = at; }); const up = () => { d.onpointermove = null; }; d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
  d.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-25, 0], ArrowRight: [25, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (m) { e.preventDefault(); p = [Math.max(20, Math.min(W - 20, p[0] + m[0])), Math.max(20, Math.min(H - 20, p[1] + m[1]))]; draw(); } });
  draw(); return h('div', { class: 'panel stack' }, s, out);
}
