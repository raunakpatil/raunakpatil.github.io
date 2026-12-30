// Sets Raunak's pick of the day, shown on top of /ai-tools/new-today (and the hub's "New on Radar today" link) for a
// week from today, or until the next pick. The tool is any on Radar, hand-picked or gathered, by its name as Radar
// lists it (or its link); "why" is the two lines shown under it.
//   node scripts/set-pick.mjs "Cursor" "Why it's worth a look today, in a line or two."
// then rebuild the pages: node scripts/build-seo-pages.mjs  (the "Set Raunak's pick" Action does both, and commits)
//   node scripts/set-pick.mjs --clear       (takes the pick down; with none of his up, Radar's automatic one instead)
import { readFileSync, writeFileSync } from 'node:fs';
import { isExcluded } from './excluded-tools.mjs';
import { AUTO, handPick, save } from './auto-pick.mjs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const FILE = at('data/pick.json');
const NOTE = 'Raunak\'s pick on /ai-tools/new-today: set with scripts/set-pick.mjs or the "Set Raunak\'s pick" Action. Shown for 7 days from its date.';
const [tool = '', why = ''] = process.argv.slice(2).map((s) => s.trim());
if (tool === '--clear') {
  // (his own goes first, and Radar's shows in its place; with none of his up, Radar's is hidden until its next one)
  let auto = {}, his = {};
  try { his = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* none */ }
  try { auto = JSON.parse(readFileSync(at(AUTO), 'utf8')); } catch { /* none */ }
  if (!handPick(his, new Date().toISOString().slice(0, 10)) && auto.tool) {
    save({ ...auto, hidden: true });
    console.log(`Radar's automatic pick hidden: ${auto.tool}.`);
  }
  writeFileSync(FILE, `${JSON.stringify({ note: NOTE, date: '', tool: '', why: '' }, null, 1)}\n`);
  console.log('Pick cleared.');
  process.exit(0);
}
if (!tool) { console.error('Usage: node scripts/set-pick.mjs "<tool name>" "<why, a line or two>"'); process.exit(1); }
if (why.length > 280) { console.error(`"why" is ${why.length} characters; keep it to two lines (280 at most).`); process.exit(1); }

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const T = JSON.parse(readFileSync(at('data/tools.json'), 'utf8'));
const C = JSON.parse(readFileSync(at('data/catalog.json'), 'utf8'));
const names = [
  ...T.tools.map((t) => [t.n, t.u]),
  ...(C.gh || []).map((r) => [r[0], `https://github.com/${r[1]}`]),
  ...(C.hf || []).map((r) => [r[0], `https://huggingface.co/spaces/${r[1]}`]),
  ...(C.ph || []).map((r) => [r[0], r[7]]),
].filter(([n, u]) => !isExcluded({ name: n, url: u }));
const want = norm(tool), link = tool.replace(/\/$/, '').toLowerCase();
const hit = names.find(([n]) => norm(n) === want) || names.find(([, u]) => String(u).replace(/\/$/, '').toLowerCase() === link);
if (!hit) {
  const close = names.filter(([n]) => norm(n).includes(want) || (norm(n).length > 3 && want.includes(norm(n)))).slice(0, 8).map(([n]) => n);
  console.error(`No tool on Radar called "${tool}".${close.length ? ` Did you mean: ${close.join(', ')}?` : ''}`);
  process.exit(1);
}
const date = new Date().toISOString().slice(0, 10);
writeFileSync(FILE, `${JSON.stringify({ note: NOTE, date, tool: hit[0], why }, null, 1)}\n`);
console.log(`Pick for ${date}: ${hit[0]}`);
