// Small DOM helpers shared by every section. Text is always set with textContent.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null) el.append(c instanceof Node ? c : document.createTextNode(c));
  return el;
}

export const fmt = {
  int: (v) => Math.round(v).toLocaleString('en-US'),
  pct: (v, d = 1) => `${Number(v).toFixed(d)}%`,
  brl: (v) => (Math.abs(v) >= 1e6 ? `R$ ${(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e3 ? `R$ ${Math.round(v / 1e3)}K` : `R$ ${Math.round(v)}`),
  compact: (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : `${v}`),
  date: (s) => new Date(s + (s.length === 10 ? 'T00:00:00' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
};

// ---- tooltip ----
const tip = () => document.getElementById('tip');
export function showTip(x, y, lines) {
  const t = tip();
  t.replaceChildren(...lines.map((l, i) => h(i === 0 ? 'strong' : 'span', { text: l })));
  t.hidden = false;
  const r = t.getBoundingClientRect();
  let left = x + 14, top = y + 14;
  if (left + r.width > innerWidth - 8) left = x - r.width - 14;
  if (top + r.height > innerHeight - 8) top = y - r.height - 14;
  t.style.left = `${left}px`;
  t.style.top = `${top}px`;
}
export const hideTip = () => { tip().hidden = true; };

// ---- tabs inside a panel: buttons with data-tab="<panel id>" ----
export function wireTabs(root) {
  const buttons = $$('[role="tab"]', root);
  buttons.forEach((b) => b.addEventListener('click', () => {
    buttons.forEach((o) => {
      o.setAttribute('aria-selected', String(o === b));
      document.getElementById(o.dataset.tab).hidden = o !== b;
    });
  }));
}

// ---- very small SQL highlighter (keywords, functions, strings, comments) ----
const KW = /\b(SELECT|FROM|WHERE|JOIN|LEFT|ON|GROUP|BY|ORDER|HAVING|AND|OR|NOT|IN|IS|NULL|AS|WITH|CASE|WHEN|THEN|ELSE|END|DISTINCT|COUNT|SUM|AVG|MIN|MAX|EXISTS|BETWEEN|LIMIT|OVER|PARTITION|INSERT|INTO|VALUES|UPDATE|SET|ON CONFLICT|DO|RETURNING|CREATE|TABLE|VIEW|INDEX|INCLUDE|USING|FILTER|UNION|ALL|DESC|ASC|INTERVAL|TRUE|FALSE)\b/gi;
export function highlightSQL(sql) {
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  return sql.split(/('(?:[^']|'')*'|--[^\n]*)/g).map((part) => {
    if (part.startsWith("'")) return `<span class="str">${esc(part)}</span>`;
    if (part.startsWith('--')) return `<span class="cm">${esc(part)}</span>`;
    return esc(part)
      .replace(KW, (m) => `<span class="kw">${m}</span>`)
      .replace(/\b([a-z_]+)(?=\()/g, '<span class="fn">$1</span>');
  }).join('');
}

// ---- tiny SVG helpers ----
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, parent) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
}
export function svgText(parent, x, y, text, attrs = {}) {
  const t = svg('text', { x, y, ...attrs }, parent);
  t.textContent = text;
  return t;
}

// Colors used by the 3D scenes (match the CSS variables)
export const COLORS = {
  raw: 0x257de0, audit: 0xf2a600, staging: 0x00b894, warehouse: 0x6a4ce2, analytics: 0xf47230, dbt: 0xee7fac,
  good: 0x0aac23, warn: 0xfbb315, info: 0x8f98a3, crit: 0xdc3c3d, ink: 0x191919, paper: 0xf4f2ec,
};
export const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
