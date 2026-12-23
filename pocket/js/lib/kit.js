// Picture kit for the small drawings (three per station, and one per question): phones, chat bubbles, token chips,
// clouds and files, drawn as SVG on the dark cards. Colours mean the same thing everywhere on the site.
const E = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const C = {
  text: '#f4f2ff', text2: '#b3aed0', dim: '#6f6a90', line: '#3a3560', card: '#1b1830', deep: '#100e1c',
  you: '#2de2ff', brain: '#8b5cff', gpu: '#ff3bd4', stay: '#3dff9a', leave: '#ffb547', bad: '#ff5470',
};
export const pic = (alt, ...parts) => `<svg viewBox="0 0 320 190" role="img" aria-label="${E(alt)}">${parts.flat(9).join('')}</svg>`;
export const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 15}" font-weight="${o.w || 400}" fill="${o.f || C.text}" text-anchor="${o.a || 'start'}"${o.m ? ' style="font-family:Overpass Mono,monospace"' : ''}>${E(s)}</text>`;
export const R = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 8}" fill="${o.f || C.card}" stroke="${o.k || C.line}" stroke-width="${o.sw ?? 1.6}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
export const L = (d, o = {}) => `<path d="${d}" fill="${o.f || 'none'}" stroke="${o.k || C.text2}" stroke-width="${o.sw || 2.2}" stroke-linecap="round" stroke-linejoin="round"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
export const A = (x1, y1, x2, y2, o = {}) => { const t = Math.atan2(y2 - y1, x2 - x1), p = (a) => `${x2 - 9 * Math.cos(t + a)},${y2 - 9 * Math.sin(t + a)}`; return L(`M${x1},${y1}L${x2},${y2}`, o) + `<path d="M${x2},${y2}L${p(0.45)}L${p(-0.45)}Z" fill="${o.k || C.text2}"/>`; };
export const ok = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="${C.stay}"/>` + L(`M${x - 6},${y}l4,5l8,-9`, { k: C.deep, sw: 3.2 });
export const no = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="${C.bad}"/>` + L(`M${x - 5},${y - 5}l10,10M${x + 5},${y - 5}l-10,10`, { k: '#fff', sw: 3 });
// a phone seen from the front; `inside` is drawn on its screen
export const phone = (x, y, w = 64, h = 112, inside = '', glow = C.brain) => R(x, y, w, h, { r: 13, f: C.deep, k: glow, sw: 2.4 }) + `<rect x="${x + w / 2 - 9}" y="${y + 6}" width="18" height="4" rx="2" fill="${C.line}"/>` + inside;
// a chat bubble: from the user (cyan, right) or from Ronie (violet, left)
export const bubble = (x, y, w, h, text, who = 'you', s = 12) => { const c = who === 'you' ? C.you : C.brain; return R(x, y, w, h, { r: 10, f: who === 'you' ? '#0d2d36' : '#221a44', k: c, sw: 1.4 }) + (text ? T(x + 8, y + h / 2 + s / 2.8, text, { s, f: C.text }) : ''); };
// one token: a glowing chip with its text
export const chip = (x, y, text, c = C.brain, o = {}) => { const w = o.w || Math.max(26, String(text).length * (o.s || 13) * 0.62 + 14); return `<rect x="${x}" y="${y}" width="${w}" height="${o.h || 26}" rx="7" fill="${c}" fill-opacity=".18" stroke="${c}" stroke-width="1.6"/>` + T(x + w / 2, y + (o.h || 26) / 2 + 5, text, { s: o.s || 13, a: 'middle', m: 1, w: 600 }); };
export const cloud = (x, y, s = 1, c = C.leave) => `<path transform="translate(${x},${y}) scale(${s})" d="M14,40h52a16,16 0 0 0 -2,-32a22,22 0 0 0 -40,6a14,14 0 0 0 -10,26z" fill="${c}" fill-opacity=".14" stroke="${c}" stroke-width="2.2"/>`;
export const file = (x, y, label, c = C.brain, w = 34, h = 42) => R(x, y, w, h, { r: 5, k: c, sw: 1.8 }) + L(`M${x + 7},${y + 13}h${w - 14}M${x + 7},${y + 20}h${w - 14}M${x + 7},${y + 27}h${w - 20}`, { k: c, sw: 1.8 }) + (label ? T(x + w / 2, y + h + 15, label, { s: 11.5, a: 'middle', f: C.text2 }) : '');
export const bar = (x, y, w, h, f, c = C.brain) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.line}"/><rect x="${x}" y="${y}" width="${Math.max(h, w * f)}" height="${h}" rx="${h / 2}" fill="${c}"/>`;
export const chipBox = (x, y, w, h, label) => R(x, y, w, h, { r: 8, f: '#1a1530', k: C.gpu, sw: 2 }) + Array.from({ length: 5 }, (_, i) => L(`M${x + 10 + i * (w - 20) / 4},${y}v-7M${x + 10 + i * (w - 20) / 4},${y + h}v7`, { k: C.gpu, sw: 2 })).join('') + T(x + w / 2, y + h / 2 + 5, label, { a: 'middle', s: 13, w: 600 });
