// DOM helpers shared by every station. Visitor or data text is always set as text, never as HTML.
import { GLOSSARY } from './glossary.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(3)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(c));
  return el;
}

// "**bold**, `code` and [[term]] or [[term|shown words]]" -> nodes. Terms open a plain-language definition.
export function rich(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]]+\]\])/g).filter(Boolean).map((p) => {
    if (p.startsWith('**')) return h('b', { text: p.slice(2, -2) });
    if (p.startsWith('`')) return h('code', { text: p.slice(1, -1) });
    if (p.startsWith('[[')) {
      const [key, shown] = p.slice(2, -2).split('|');
      if (!GLOSSARY[key.toLowerCase()]) throw new Error(`no glossary entry: ${key}`);
      return h('button', { type: 'button', class: 'term', 'data-term': key.toLowerCase(), 'aria-label': `${shown || key}: what does it mean?`, text: shown || key });
    }
    return document.createTextNode(p);
  });
}
export const P = (text, cls) => h('p', { class: cls }, rich(text));
export const H2 = (text) => h('h2', { text });
export const block = (title, lead, ...kids) => h('section', { class: 'block' }, title && H2(title), lead && P(lead), ...kids);
export const btn = (text, onclick, cls = '') => h('button', { type: 'button', class: `btn ${cls}`, text, onclick });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const fmt = {
  int: (v) => Math.round(v).toLocaleString('en-US'),
  pct: (v, d = 1) => `${Number(v).toFixed(d)}%`,
  money: (v) => `R$ ${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  brl: (v) => (Math.abs(v) >= 1e6 ? `R$ ${(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e3 ? `R$ ${Math.round(v / 1e3)}K` : `R$ ${Math.round(v)}`),
  compact: (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : `${v}`),
  gb: (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(b >= 1e7 ? 0 : 1)} MB` : `${Math.round(b / 1e3)} KB`),
  date: (s) => new Date(`${s.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  span: (s) => (s < 90 ? `${Math.round(s)} seconds` : s < 5400 ? `${Math.round(s / 60)} minutes` : s < 172800 ? `${Math.round(s / 3600)} hours` : `${Math.round(s / 86400)} days`),
};

export function table(cols, rows, { color, hot = () => false, cap } = {}) {
  const num = cols.map((_, i) => rows.length > 0 && rows.every((r) => r[i] == null || typeof r[i] === 'number'));
  return h('div', { class: 'scroller', tabindex: 0, role: 'region', 'aria-label': cap || 'Data table' }, h('table', { class: 'data', style: color ? `--c:${color}` : null },
    h('thead', {}, h('tr', {}, cols.map((c, i) => h('th', { class: num[i] ? 'num' : null, text: c })))),
    h('tbody', {}, rows.map((r, ri) => h('tr', { class: hot(r, ri) ? 'hot' : null }, r.map((v, i) => h('td', { class: num[i] ? 'num' : null, text: v == null ? 'NULL' : String(v) })))))));
}

// ---- chart / 3D tooltip ----
export function showTip(x, y, lines) {
  const t = $('#tip');
  t.replaceChildren(...lines.map((l, i) => h(i === 0 ? 'strong' : 'span', { text: l })));
  t.hidden = false;
  const r = t.getBoundingClientRect();
  t.style.left = `${Math.max(8, x + 14 + r.width > innerWidth - 8 ? x - r.width - 14 : x + 14)}px`;
  t.style.top = `${Math.max(8, y + 14 + r.height > innerHeight - 8 ? y - r.height - 14 : y + 14)}px`;
}
export const hideTip = () => { $('#tip').hidden = true; };

// ---- small SQL highlighter ----
const KW = /\b(SELECT|FROM|WHERE|JOIN|LEFT|ON|GROUP BY|ORDER BY|HAVING|AND|OR|NOT|IN|IS|NULL|AS|WITH|CASE|WHEN|THEN|ELSE|END|DISTINCT|EXISTS|BETWEEN|LIMIT|OVER|PARTITION BY|INSERT|INTO|VALUES|UPDATE|SET|CONFLICT|DO|CREATE|TABLE|INDEX|INCLUDE|USING|FILTER|DESC|ASC|INTERVAL|TRUE|FALSE|COPY|BEGIN|COMMIT|TRUNCATE|GRANT|POLICY|FOR|TO|SCHEMA|WITHIN|HEADER|FORMAT|CSV|REFERENCES|PRIMARY KEY)\b/gi;
export function sql(text) {
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const pre = h('pre', { class: 'sql' });
  pre.innerHTML = text.split(/('(?:[^']|'')*'|--[^\n]*)/g).map((p) => (p.startsWith("'") ? `<span class="str">${esc(p)}</span>`
    : p.startsWith('--') ? `<span class="cm">${esc(p)}</span>`
    : esc(p).replace(KW, '<span class="kw">$&</span>').replace(/\b(count|sum|avg|round|min|max|lower|unaccent|regexp_replace|mode|percentile_cont|row_number|current_setting|ref|btrim)(?=\s*\()/gi, '<span class="fn">$1</span>'))).join('');
  return pre;
}

const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, parent) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
}
export function svgText(parent, x, y, text, attrs = {}) {
  const t = svg('text', { x, y, 'font-size': 14, fill: '#b3aed0', ...attrs }, parent);
  t.textContent = text;
  return t;
}
export const COLORS = { you: 0x2de2ff, brain: 0x8b5cff, gpu: 0xff3bd4, stay: 0x3dff9a, leave: 0xffb547, bad: 0xff5470, deep: 0x100e1c, glass: 0x1b1830, line: 0x3a3560, white: 0xffffff };
export const HEX = { you: '#2de2ff', brain: '#8b5cff', gpu: '#ff3bd4', stay: '#3dff9a', leave: '#ffb547', bad: '#ff5470', text: '#f4f2ff', text2: '#b3aed0', deep: '#100e1c' };
export const legend = (items) => h('div', { class: 'legend' }, items.map(([label, color]) => h('span', {}, h('i', { style: `background:${color}` }), label)));
export const facts = (items) => h('div', { class: 'facts' }, items.map(([k, v]) => h('div', {}, h('b', { text: v }), k)));

// Our own smooth scroll. The browser's can stall while a 3D scene is busy and then finish late, in the wrong place.
// This one follows the clock, aims at the target on every frame, and stops as soon as the visitor scrolls.
export function jump(el) {
  let mine = true; const from = scrollY, t0 = performance.now(), gap = (document.querySelector('header')?.offsetHeight || 80) + 14, time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 450;
  const stop = () => { mine = false; }, ev = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  ev.forEach((e) => addEventListener(e, stop, { once: true, passive: true }));
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / time), to = el.getBoundingClientRect().top + scrollY - gap;
    if (mine) scrollTo({ top: from + (to - from) * (1 - (1 - k) ** 3), behavior: 'instant' });
    if (mine && k < 1) requestAnimationFrame(step); else ev.forEach((e) => removeEventListener(e, stop));
  };
  requestAnimationFrame(step);
}
