// The problem: one angry customer, 100,000 orders, and why reading them by eye is hopeless.
import { h, P, H2, block, btn, fmt, sql, shuffle, legend, jump } from '../lib/ui.js';
import { game, line } from '../lib/game.js';
import { progress } from '../lib/progress.js';
import { explorer, whichFile } from '../games/files.js';

export async function build(root, ctx) {
  const [play, files] = await Promise.all([ctx.play(), ctx.sample()]), s = play.story;
  root.append(h('div', { class: 'two', style: 'align-items:center;gap:28px;padding-top:10px' },
    h('div', { class: 'stack' }, h('h1', { text: '“My order still hasn’t arrived.” One customer, or a pattern?' }),
      P('Olist is an online marketplace in Brazil. Thousands of small shops sell on it, a bit like eBay. It has **100,000 orders** on file, and some of its customers are angry. Why? The answer is hidden in nine messy files.'),
      P('**The project:** put those nine files into one tidy place, where anyone can ask a question and **trust the answer**. That place is called a [[data warehouse]]. You’re going to build one, step by step, and find out what went wrong with this order.'),
      h('div', { class: 'row' }, btn('Start: see the data', () => jump(document.getElementById('data')), 'go'), h('a', { class: 'btn', href: '#sql', text: 'Skip to SQL' })),
      P('You don’t need to know anything yet. 24 small games will teach you, and your progress is saved in this browser.', 'small muted')),
    complaint(s)));

  const data = block('This is the data', 'Everything the shop knows is in these nine files. **Tap one to open it.** These are real lines, and the yellow one is always our angry customer’s order.', explorer(files)); data.id = 'data';
  root.append(data, h('section', { class: 'block' }, whichFile()));
  root.append(h('section', { class: 'block' }, spot(play)));

  root.append(block('Why not just add it all up?', 'Between the files and the answer there are ten steps. Is each one really needed? **Take one out** and see what goes wrong.', skipLab(ctx.stations)));

  const map = h('div', { class: 'stage', style: 'height:min(560px,72vh)' }, h('div', { class: 'hint', text: 'Drag to look around. Tap a station to walk in.' }));
  root.append(block('Your route through the warehouse', 'Ten stations, one job each. You’ll follow the parcel along the yellow line. Every station has games to play, pictures, and three quick questions.', h('figure', {}, map)));
  const { floor } = await import('../lib/floor.js');
  floor(map, ctx.stations, { go: (id) => { location.hash = id; }, done: (id) => Object.keys(progress.get().stamps).some((k) => k.split('-')[0] === id) });
}

function complaint(s) {
  const r = s.raw, row = (k, v, cls) => h('div', { style: 'display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--hair);padding:6px 0' }, h('span', { class: 'muted', text: k }), h('b', { class: 'mono', style: cls ? `color:var(--${cls})` : null, text: v }));
  return h('div', { class: 'panel', style: 'border-width:2.5px' },
    h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px' }, h('h3', { text: 'Order 4190' }), h('span', { role: 'img', 'aria-label': '1 star out of 5', style: 'font-size:26px;letter-spacing:2px;color:var(--bad)', text: '★☆☆☆☆' })),
    h('p', { style: 'font:600 25px/1.2 var(--display);margin-bottom:8px', text: '“My purchase still hasn’t arrived. They don’t respect the delivery deadline, they don’t answer me. A total lack of respect.”' }),
    h('p', { class: 'small muted', style: 'margin-bottom:12px', text: 'A real review, translated from Portuguese. Customer in Trancoso, Bahia.' }),
    row('Ordered', fmt.date(r.order_purchase_timestamp)), row('Promised by', fmt.date(r.order_estimated_delivery_date)), row('Arrived', fmt.date(r.order_delivered_customer_date), 'bad'), row('Late by', `${s.fact.days_late} days`, 'bad'));
}

function spot(play) {
  const rows = play.spot, lateN = rows.filter((r) => r.late).length;
  return game({ id: 'start', title: 'Find the late parcels, by eye', how: `Here are ${rows.length} real lines from the file. Tap every order that was **delivered after the promised date**. The real file has 96,470 deliveries to check, so be quick.`,
    start({ body, finish }) {
      const go = btn('Start the clock', begin, 'go');
      body.append(h('div', { class: 'row' }, go, h('span', { class: 'muted', text: `${rows.length} lines, some of them late` })));
      function begin() {
        const t0 = performance.now(), picked = new Set(), msg = line(), clock = h('b', { text: '0' });
        const tick = setInterval(() => { clock.textContent = Math.round((performance.now() - t0) / 1000); }, 250);
        const cells = shuffle(rows).map((r) => {
          const b = h('button', { type: 'button', class: 'opt', 'aria-pressed': 'false', 'data-late': String(r.late), style: 'font:400 15px/1.5 var(--mono)', onclick: () => { const on = !picked.has(r); on ? picked.add(r) : picked.delete(r); b.setAttribute('aria-pressed', String(on)); b.style.background = on ? 'var(--tape)' : ''; } },
            h('span', { class: 'muted', text: 'delivered ' }), r.delivered, h('br'), h('span', { class: 'muted', text: 'promised  ' }), r.promised);
          return { r, b };
        });
        body.replaceChildren(h('div', { class: 'hud' }, h('span', {}, clock, 'seconds')),
          h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(min(255px,100%),1fr));gap:8px' }, cells.map((c) => c.b)), msg.el,
          btn('I’ve found them all', () => {
            clearInterval(tick);
            const secs = Math.max(1, (performance.now() - t0) / 1000), hits = cells.filter((c) => c.r.late && picked.has(c.r)).length, wrong = cells.filter((c) => !c.r.late && picked.has(c.r)).length;
            cells.forEach(({ r, b }) => { b.disabled = true; b.style.background = r.late ? 'var(--bad-bg)' : ''; if (r.late) b.append(h('b', { style: 'display:block;color:var(--bad)', text: 'late' })); });
            const all = play.late.groups.reduce((a, g) => a + g.orders, 0), pace = (secs / rows.length) * all;
            const stars = hits === lateN && !wrong ? (secs < 40 ? 3 : 2) : 1;
            finish(stars, `You found ${hits} of ${lateN}${wrong ? `, plus ${wrong} that ${wrong === 1 ? 'was' : 'were'} on time` : ''}, in ${Math.round(secs)} second${Math.round(secs) === 1 ? "" : "s"}`,
              `At that speed, checking all ${fmt.int(all)} delivered orders would take you **${fmt.span(pace)}** without a break. Here’s the same question in SQL. The database answered it in **${play.late.ms} thousandths of a second**.`,
              h('div', { class: 'two', style: 'margin-bottom:14px' }, sql('SELECT is_late, avg(review_score)\nFROM fact_orders\nGROUP BY is_late'),
                h('div', { class: 'row', style: 'gap:28px' }, play.late.groups.map((g) => h('div', { style: `font:700 46px/1 var(--display);color:var(--${g.is_late ? 'bad' : 'good'})` }, `${g.avg_score} ★`, h('small', { style: 'display:block;font:400 16px/1.3 var(--body);color:var(--ink)', text: g.is_late ? 'when late' : 'when on time' }))))));
          }, 'go'));
      }
    } });
}

function skipLab(stations) {
  const steps = stations.filter((s) => s.skip), out = h('div', { class: 'panel', role: 'status' });
  let off = null;
  const buttons = steps.map((s) => h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', text: s.name, onclick: () => { off = off === s.id ? null : s.id; draw(); } }));
  function draw() {
    buttons.forEach((b, i) => { const gone = steps[i].id === off; b.setAttribute('aria-pressed', String(gone)); b.style.textDecoration = gone ? 'line-through' : ''; });
    const s = steps.find((x) => x.id === off);
    out.replaceChildren(...(s ? [h('h3', { text: `Without “${s.name}”: ${s.skip[0]}` }), h('div', { class: 'row', style: 'gap:18px 44px;margin:12px 0' },
      h('div', { style: 'font:700 40px/1.05 var(--display);color:var(--bad)' }, h('small', { style: 'display:block;font:600 16px/1.3 var(--body)', text: 'If you skip it' }), s.skip[1]),
      h('div', { style: 'font:700 40px/1.05 var(--display);color:var(--good)' }, h('small', { style: 'display:block;font:600 16px/1.3 var(--body)', text: 'If you do it' }), s.skip[2])), P(s.skip[3]), h('p', { style: 'margin-top:12px' }, h('a', { href: `#${s.id}`, text: `Go to ${s.name}` }))]
      : [h('h3', { text: 'All steps in place' }), P('The answer is right: parcels on time get **4.29 stars**, late ones **2.27**. That’s from 96,470 real deliveries. Now tap a step to take it out.')]));
  }
  draw();
  return h('div', { class: 'stack', style: 'margin-top:18px' }, h('div', { class: 'five', role: 'group', 'aria-label': 'Steps' }, buttons), out);
}
