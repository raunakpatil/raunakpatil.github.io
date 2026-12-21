// Chapter 9 · Real pipelines: day-by-day incremental loading, one order's life, and SCD Type 2.
import { $, h, fmt, svg, svgText } from '../lib/ui.js';

export function init(section, data) {
  incremental(data);
  scd2(data);
}

function incremental(data) {
  const log = data.load_log, N = log.length, slider = $('#inc-slider');
  slider.max = N - 1;
  const cumI = [], cumU = []; let a = 0, b = 0;
  log.forEach(([, i, u]) => { a += i; b += u; cumI.push(a); cumU.push(b); });

  // chart: daily inserts and updates (7-day average), with the watermark line
  const W = 620, H = 180, m = { l: 36, r: 8, t: 10, b: 24 };
  const avg = (k) => log.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 6); j <= i; j++) { s += log[j][k]; n++; } return s / n; });
  const ins = avg(1), upd = avg(2), max = Math.max(...ins, ...upd);
  const x = (i) => m.l + (i / (N - 1)) * (W - m.l - m.r), y = (v) => m.t + (1 - v / max) * (H - m.t - m.b);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Rows inserted and updated per day' });
  [0, 0.5, 1].forEach((f) => { svg('line', { x1: m.l, x2: W - m.r, y1: y(max * f), y2: y(max * f), stroke: f ? '#e7e7e7' : '#c2c2c2' }, root); svgText(root, m.l - 6, y(max * f) + 4, fmt.int(max * f), { 'text-anchor': 'end' }); });
  const line = (vals, color) => svg('path', { d: vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(''), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round' }, root);
  line(ins, '#257de0'); line(upd, '#f47230');
  [0, Math.floor(N / 2), N - 1].forEach((i) => svgText(root, x(i), H - 6, fmt.date(log[i][0]), { 'text-anchor': i === 0 ? 'start' : i === N - 1 ? 'end' : 'middle' }));
  const wm = svg('line', { y1: m.t, y2: H - m.b, stroke: '#191919', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, root);
  $('#inc-chart').replaceChildren(root, h('div', { class: 'legend' },
    h('span', {}, h('i', { style: 'background:#257de0' }), 'new orders inserted / day'),
    h('span', {}, h('i', { style: 'background:#f47230' }), 'older orders updated / day (7-day avg)')));

  // one order's life
  const o = data.order_life;
  const events = [['purchased', o.purchased_at], ['approved', o.approved_at], ['handed to carrier', o.delivered_to_carrier_at],
    ['delivered', o.delivered_to_customer_at], [`reviewed ${o.review_score}★`, o.review_answered_at]].filter(([, t]) => t);
  const lifeIdx = log.findIndex(([d]) => d >= o.purchased_at.slice(0, 10));
  function life(day) {
    const done = events.filter(([, t]) => t.slice(0, 10) <= day);
    const status = done.length ? done[done.length - 1][0] : 'not placed yet';
    $('#inc-life').replaceChildren(
      h('div', { class: 'small muted' }, `Order ${o.order_id.slice(0, 8)}… as the warehouse knows it on ${fmt.date(day)}: `, h('b', { text: status }), ` · version ${Math.max(0, done.length)} of ${events.length}`),
      h('div', { style: 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap' }, ...events.map(([name, t]) => h('div', {
        class: 'chip', style: t.slice(0, 10) <= day ? 'background:#191919;color:#fff;border-color:#191919' : '',
        text: `${name} · ${fmt.date(t.slice(0, 10))}`,
      }))),
      h('button', { class: 'btn', style: 'margin-top:8px', text: 'Jump to this order\'s week', onclick: () => { slider.value = Math.max(0, lifeIdx); update(); } }));
  }

  function update() {
    const i = Number(slider.value), [day] = log[i];
    wm.setAttribute('x1', x(i)); wm.setAttribute('x2', x(i));
    $('#inc-readouts').replaceChildren(
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'watermark (loaded through)' }), h('div', { class: 'v', text: fmt.date(day) })),
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'days loaded' }), h('div', { class: 'v', text: fmt.int(i + 1) })),
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'rows inserted' }), h('div', { class: 'v', text: fmt.int(cumI[i]) })),
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'rows updated' }), h('div', { class: 'v', text: fmt.int(cumU[i]) })));
    life(day);
  }
  slider.addEventListener('input', update);

  let playing = 0;
  $('#inc-play').addEventListener('click', (e) => {
    if (playing) { clearInterval(playing); playing = 0; e.target.textContent = '▶ Play'; return; }
    if (Number(slider.value) >= N - 1) slider.value = 0;
    e.target.textContent = '❚❚ Pause';
    playing = setInterval(() => {
      slider.value = Math.min(N - 1, Number(slider.value) + 4);
      update();
      if (Number(slider.value) >= N - 1) { clearInterval(playing); playing = 0; e.target.textContent = '▶ Play'; }
    }, 30);
  });
  $('#inc-rerun').addEventListener('click', () => {
    const row = log.find(([d]) => d === '2017-03-15');
    $('#inc-rerun-out').replaceChildren(h('div', { class: 'result-card', style: 'margin-top:4px' },
      h('div', { class: 'small muted', text: 'CALL etl.load_orders_day(\'2017-03-15\')' }),
      h('div', {}, 'first load that day: ', h('b', { text: `${row ? row[1] : 108} inserted, ${row ? row[2] : 286} updated` })),
      h('div', {}, 're-run after later days loaded: ', h('b', { text: '0 inserted, 0 updated ✓' })),
      h('div', { class: 'small muted', text: 'Measured on the real database. Before the guard was added, the same re-run wound 278 orders back in time.' })));
  });
  slider.value = Math.max(0, lifeIdx);
  update();
}

function scd2(data) {
  const { versions, sales_by_month: sales, relocated } = data.scd2;
  const months = sales.map((s) => s.month), slider = $('#scd-slider');
  slider.max = months.length - 1;
  const vFor = (month) => versions.find((v) => `${month}-15` >= v.valid_from.slice(0, 10) && `${month}-15` <= v.valid_to.slice(0, 10));
  const W = 620, H = 170, m = { l: 8, r: 8, t: 10, b: 24 };
  const max = Math.max(...sales.map((s) => s.revenue));
  const bw = (W - m.l - m.r) / months.length;
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Seller revenue per month, coloured by seller version' });
  const bars = sales.map((s, i) => {
    const v = vFor(s.month), hgt = (s.revenue / max) * (H - m.t - m.b);
    return svg('rect', { x: m.l + i * bw + 1, y: H - m.b - hgt, width: Math.max(2, bw - 2), height: hgt, rx: 2, fill: v === versions[0] ? '#257de0' : '#f47230' }, root);
  });
  svgText(root, m.l, H - 6, months[0]); svgText(root, W - m.r, H - 6, months[months.length - 1], { 'text-anchor': 'end' });
  $('#scd-chart').replaceChildren(root, h('div', { class: 'legend' },
    ...versions.map((v, i) => h('span', {}, h('i', { style: `background:${i ? '#f47230' : '#257de0'}` }), `version ${i + 1}: ${v.city}, ${v.state}`))));

  function update() {
    const i = Number(slider.value), month = months[i], v = vFor(month);
    bars.forEach((b, j) => b.setAttribute('opacity', j === i ? 1 : 0.4));
    $('#scd-date').textContent = month;
    $('#scd-panel').replaceChildren(
      h('h3', { text: 'Which version was true on that date?' }),
      h('div', { class: 'result-card' }, h('div', { class: 'small muted', text: `seller ${v.seller_id.slice(0, 8)}… on ${month}` }),
        h('div', { class: 'city', text: `${v.city}, ${v.state}` }),
        h('div', { class: 'small', text: `valid ${v.valid_from.slice(0, 10)} → ${v.valid_to.startsWith('9999') ? 'today' : v.valid_to.slice(0, 10)}` })),
      h('pre', { class: 'sql', text: 'JOIN warehouse.dim_seller_scd2 s\n  ON s.seller_id = item.seller_id\n AND sale_date BETWEEN s.valid_from\n                   AND s.valid_to' }),
      h('p', { class: 'small muted', text: `A point-in-time join books each sale to where the seller was at that time. Simulated data: Olist has one seller snapshot, so ${relocated} sellers were "moved" on 2018-01-01 to demonstrate the mechanics.` }));
  }
  slider.addEventListener('input', update);
  update();
}
