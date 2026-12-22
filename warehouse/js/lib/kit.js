// Picture kit for the Q&A cards: small, consistent drawings made of labels, parcels, tables and arrows.
const E = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const C = { ink: '#0d0b2e', ink2: '#4f4b70', tape: '#c8fb5b', box: '#ffa585', raw: '#ff8358', stg: '#5fdcc0', wh: '#a897ff', an: '#ff9de6', good: '#0b7d5c', bad: '#d92b45', hair: '#dcd9ec', w: '#fff', go: '#5546f5' };
export const pic = (alt, ...parts) => `<svg viewBox="0 0 320 190" role="img" aria-label="${E(alt)}">${parts.flat(9).join('')}</svg>`;
export const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 15}" font-weight="${o.w || 400}" fill="${o.f || C.ink}" text-anchor="${o.a || 'start'}"${o.m ? ' style="font-family:Overpass Mono,monospace"' : ''}>${E(s)}</text>`;
export const R = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 6}" fill="${o.f || C.w}" stroke="${o.k || C.ink}" stroke-width="${o.sw ?? 1.8}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
export const L = (d, o = {}) => `<path d="${d}" fill="${o.f || 'none'}" stroke="${o.k || C.ink}" stroke-width="${o.sw || 2.2}" stroke-linecap="round" stroke-linejoin="round"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
export const A = (x1, y1, x2, y2, o = {}) => { const t = Math.atan2(y2 - y1, x2 - x1), p = (a) => `${x2 - 9 * Math.cos(t + a)},${y2 - 9 * Math.sin(t + a)}`; return L(`M${x1},${y1}L${x2},${y2}`, o) + `<path d="M${x2},${y2}L${p(0.45)}L${p(-0.45)}Z" fill="${o.k || C.ink}"/>`; };
export const box = (x, y, s = 40, label = '', f = C.box) => R(x, y, s, s * 0.8, { f }) + `<rect x="${x + s * 0.4}" y="${y + 1}" width="${s * 0.2}" height="${s * 0.8 - 2}" fill="${C.tape}"/>` + (label ? R(x + 3, y + s * 0.8 - 18, s - 6, 15, { sw: 1, r: 1 }) + T(x + s / 2, y + s * 0.8 - 6, label, { s: 12, a: 'middle', w: 600 }) : '');
export const ok = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="${C.tape}"/>` + L(`M${x - 6},${y}l4,5l8,-9`, { k: C.ink, sw: 3.2 });
export const no = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="${C.bad}"/>` + L(`M${x - 5},${y - 5}l10,10M${x + 5},${y - 5}l-10,10`, { k: '#fff', sw: 3 });
export const cyl = (x, y, w, h, label, f = C.ink) => `<path d="M${x},${y + 8}a${w / 2},8 0 0 1 ${w},0v${h - 16}a${w / 2},8 0 0 1 ${-w},0z" fill="${f}"/><ellipse cx="${x + w / 2}" cy="${y + 8}" rx="${w / 2}" ry="8" fill="${C.w}" fill-opacity=".3"/>` + (label ? T(x + w / 2, y + h / 2 + 9, label, { a: 'middle', f: f === C.ink || f === C.go ? '#fff' : C.ink, w: 600 }) : '');
export const tab = (x, y, widths, rows, o = {}) => {
  const rh = o.rh || 23, W = widths.reduce((a, b) => a + b, 0);
  let s = R(x, y, W, rows.length * rh) + `<rect x="${x}" y="${y}" width="${W}" height="${rh}" fill="${o.f || C.ink}"/>`;
  rows.forEach((r, i) => {
    if ((o.hot || []).includes(i)) s += `<rect x="${x + 1}" y="${y + i * rh}" width="${W - 2}" height="${rh}" fill="#e6ffb0"/>`;
    if ((o.bad || []).includes(i)) s += `<rect x="${x + 1}" y="${y + i * rh}" width="${W - 2}" height="${rh - 1}" fill="#ffe3e0"/>`;
    let cx = x;
    r.forEach((c, j) => { s += T(cx + 6, y + i * rh + rh - 7, c, { s: o.s || 13, m: 1, f: i ? C.ink : '#fff', w: i ? 400 : 600 }); cx += widths[j]; });
    if (i) s += L(`M${x},${y + i * rh}h${W}`, { k: C.hair, sw: 1 });
  });
  return s + R(x, y, W, rows.length * rh, { f: 'none' });
};
export const man = (x, y, f = C.ink) => `<circle cx="${x}" cy="${y}" r="10" fill="${f}"/><path d="M${x - 16},${y + 36}v-9a14,14 0 0 1 32,0v9z" fill="${f}"/>`;
