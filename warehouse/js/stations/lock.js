// Key cabinet: hand out exactly the right keys, then see one rule hide 110,000 rows.
import { breakIn } from '../games/breakin.js';
import { h, P, block, btn, sql, fmt, facts, legend } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

const ROOMS = [['raw', 'Raw files'], ['warehouse', 'Shelves'], ['analytics', 'Reports'], ['portal', 'Seller window']];
const PEOPLE = [
  ['analyst', 'The analyst', 'Makes the monthly presentation from finished, checked totals.', 'analyst'],
  ['etl_loader', 'The nightly job', 'Reads the files, fills the shelves and prepares the reports. Never talks to sellers.', 'etl_loader'],
  ['seller_portal', 'The sellers’ app', 'Lets a seller look up their own sales. Nothing else.', 'seller_portal'],
];
const TOO_MUCH = { 'analyst|raw': 'can read raw files with every customer’s zip code', 'analyst|warehouse': 'can bypass the reports and quote unfinished numbers', 'analyst|portal': 'can open the sellers’ private window', 'etl_loader|portal': 'has a key it never uses. If the job is hacked, so is the window', 'seller_portal|raw': 'exposes all raw files to a public app', 'seller_portal|warehouse': 'shows every competitor’s sales', 'seller_portal|analytics': 'gives sellers the company’s internal reports' };
const TOO_LITTLE = { 'analyst|analytics': 'can’t open the reports', 'etl_loader|raw': 'can’t read the new files', 'etl_loader|warehouse': 'can’t fill the shelves', 'etl_loader|analytics': 'can’t prepare the reports', 'seller_portal|portal': 'shows sellers an error' };

export async function build(root, ctx) {
  const { security } = await ctx.site(), allowed = (role, room) => security.tests.find((t) => t.role === role && t.target === room).result.startsWith('allowed');
  root.append(h('section', { class: 'block' }, game({ id: 'lock', title: 'Hand out the keys', how: 'Three users, four rooms. Give each one **enough keys to do the job, and not one more**. Then open for business and see what happens.',
    start({ body, finish }) {
      const keys = {}; let tries = 0; const res = h('div', { class: 'stack', role: 'status', style: 'margin-top:12px' });
      const cards = PEOPLE.map(([id, name, job, db]) => { keys[id] = new Set(); const row = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:10px' }, ROOMS.map(([r, t]) => { const b = btn(t, () => { keys[id][keys[id].has(r) ? 'delete' : 'add'](r); b.setAttribute('aria-pressed', String(keys[id].has(r))); }, 'slim'); b.setAttribute('aria-pressed', 'false'); b.dataset.key = `${id}|${r}`; return b; })); return h('div', { style: 'border:1.5px solid var(--line);border-radius:18px;padding:16px 18px' }, h('h3', { text: name }), h('p', { class: 'small', text: job }), row); });
      const go = btn('Open for business', () => {
        tries++; const bad = []; for (const [id, name] of PEOPLE) for (const [r] of ROOMS) { const has = keys[id].has(r), ok = allowed(id, r); if (has && !ok) bad.push([`${name} ${TOO_MUCH[`${id}|${r}`]}.`, 'Too many keys']); if (!has && ok) bad.push([`${name} ${TOO_LITTLE[`${id}|${r}`]}.`, 'Locked out']); }
        if (bad.length) { shake(go); res.replaceChildren(h('p', { class: 'say-line bad', text: `${bad.length} problem${bad.length === 1 ? '' : 's'}. Change the keys and try again.` }), ...bad.slice(0, 3).map(([t, k]) => h('p', { class: 'small' }, h('b', { text: `${k}: ` }), t)), bad.length > 3 ? h('p', { class: 'small muted', text: `And ${bad.length - 3} more.` }) : ''); return; }
        go.disabled = true; body.querySelectorAll('[data-key]').forEach((b) => { b.disabled = true; }); res.replaceChildren(); finish(tries === 1 ? 3 : tries === 2 ? 2 : 1, tries === 1 ? 'Perfect at the first try' : `Locked up properly after ${tries} tries`, 'That’s **least privilege**, and these are the project’s real settings. Eleven tests try every door as each user, including the ones that must stay shut.');
      }, 'go');
      body.append(h('div', { class: 'stack' }, cards), h('div', { class: 'row', style: 'margin-top:14px' }, go), res);
    } })));
  root.append(block('One table, 3,095 sellers', 'All sellers use the same app and the same table. Every square is about 470 sales. Watch what the app can see.', rows(security)));
  root.append(h('section', { class: 'block' }, breakIn(security)));
  root.append(block('The rule itself', 'The lock is on the table itself, not in the app. So every question, from anywhere, has to pass it.', h('div', { class: 'panel two' }, sql("ALTER TABLE portal.seller_sales\n  ENABLE ROW LEVEL SECURITY;\n\nCREATE POLICY seller_sees_own_rows\n  ON portal.seller_sales\n  FOR SELECT TO seller_portal\n  USING (seller_id =\n         current_setting('app.seller_id', true));"), h('div', { class: 'stack' }, P('Read it as: “when the sellers’ app looks at this table, show a row only if it belongs to the seller who is logged in”. It’s called [[row-level security]].'), P('The last word, `true`, means “if nobody is logged in, treat it as [[null|unknown]]”. Nothing equals unknown, so nothing is shown.'), P('An analyst gets a different kind of protection: a [[view]] that contains only monthly totals, with no key to the tables behind it.')))));
}

function rows({ seller_rows, total_rows }) {
  const N = 240, W = 24, mine = new Set([31, 97, 150, 203]), cells = Array.from({ length: N }, (_, i) => h('i', { style: 'aspect-ratio:1;border-radius:2px;transition:background .35s;background:var(--hair)' })), out = h('div', {}), note = h('p', { role: 'status' });
  const M = { none: ['No rule in the table', total_rows, 'The app is supposed to filter. One forgotten line of code, and every seller sees every competitor.'], on: ['Rule on, one seller logged in', seller_rows, 'The same query, `SELECT * FROM seller_sales`. The database quietly leaves out everything that isn’t theirs. This is the busiest seller.'], who: ['Rule on, nobody logged in', 0, 'The app forgot to say who is asking. The answer is nothing. A mistake should lock the door, not open it.'] };
  const set = (k) => { const [, n, t] = M[k]; cells.forEach((c, i) => { c.style.background = k === 'none' || (k === 'on' && mine.has(i)) ? (mine.has(i) ? '#c8fb5b' : 'var(--warehouse)') : 'var(--hair)'; }); out.replaceChildren(facts([['rows the app can see', fmt.int(n)], ['rows in the table', fmt.int(total_rows)]])); note.replaceChildren(...P(t).childNodes); bs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === k))); };
  const bs = Object.entries(M).map(([k, [t]]) => { const b = btn(t, () => set(k), 'slim'); b.dataset.k = k; return b; });
  const el = h('div', { class: 'panel stack' }, h('div', { class: 'row' }, bs), h('div', { class: 'two wide' }, h('div', { style: `display:grid;grid-template-columns:repeat(${W},minmax(0,1fr));gap:3px` }, cells), h('div', { class: 'stack' }, out, note, legend([['this seller’s sales', '#c8fb5b'], ['other sellers’', '#a897ff'], ['hidden', '#dcd9ec']])))); set('none'); return el;
}
