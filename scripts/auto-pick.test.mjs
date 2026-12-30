// node --test scripts/auto-pick.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { candidates, choose, handPick, line, look, quote, unfit } from './auto-pick.mjs';

const DAY = '2026-12-28';
const repo = (id, desc, o = {}) => ({ row: [o.name || id.split('/')[1], id, desc, o.pop ?? 1500, o.cat || 'work', 1, o.rel || '2026-12-15', o.rise ?? 120], fresh: { desc, license: 'MIT', forks: 150, pushed: '2026-12-27', topics: [], ...o.more }, joined: o.joined || DAY });
const data = (...list) => ({
  day: DAY, catalog: { gh: list.map((x) => x.row), hf: [], ph: [] },
  state: { joined: Object.fromEntries(list.map((x) => [`gh:${x.row[1]}`, x.joined])), fresh: Object.fromEntries(list.map((x) => [`gh:${x.row[1]}`, x.fresh])) },
});
const GOOD = 'Turn any recording into clean meeting notes. A free desktop app for Windows and macOS that works offline.';
const README = `# App\n${'It records a meeting and writes the notes on your own computer. '.repeat(20)}`;
const pages = (readme = README, created = '2020-01-01T00:00:00Z', people = 5) => async (url) => (/\/readme$/.test(url) ? readme
  : /\/contributors/.test(url) ? JSON.stringify(Array.from({ length: people }, () => ({ type: 'User' }))) : JSON.stringify({ created_at: created }));
const why = (d) => candidates(d).dropped[0]?.why || '';

test('a good new tool is picked, with a line that quotes it', async () => {
  const { pick } = await choose(data(repo('ana/notely', GOOD)), { read: pages() });
  assert.equal(pick.key, 'gh:ana/notely');
  assert.equal(pick.why, `In the maker's words: "${GOOD}" Free and open source, with 1,500 GitHub stars since 15 December.`);
  assert.ok(pick.why.length <= 280);
});
test('what a front page should not recommend is ruled out', () => {
  for (const s of ['Find a person by photo with free face lookup', 'View Instagram Stories anonymously and download for free', 'free chatgpt api', 'Open-source anti-detect fingerprint browser',
    'Static front-end mirror of the ACE Music UI', 'An OS for your agents. Pretty sloppy. Early alpha. Be careful.', 'Pick an AI agent, fund it, and it trades for you 24/7', 'A tool for managing multiple OpenAI Codex CLI accounts'])
    assert.ok(unfit(s), s);
  for (const s of [GOOD, 'Your tasks, your server. No account needed, without the subscription or the lock-in.', 'Create editable designs, decks & sites on one AI canvas'])
    assert.equal(unfit(s), '', s);
});
test('old, foreign, repeated, unlicensed and star-bought ones are ruled out', () => {
  assert.equal(why(data(repo('a/b', GOOD, { rel: '2021-08-07' }))), 'not new');
  assert.equal(why(data(repo('a/b', `会议记录工具 ${GOOD}`))), 'not in English');
  assert.equal(why(data(repo('a/b', GOOD, { more: { license: '' } }))), 'no open-source licence');
  assert.equal(why(data(repo('a/b', GOOD, { more: { forks: 0 } }))), 'stars without forks');
  assert.equal(why({ ...data(repo('a/b', GOOD)), history: [{ date: '2026-12-01', key: 'gh:a/b', tool: 'b' }] }), 'picked before');
  assert.equal(why({ ...data(repo('a/b', GOOD)), history: [{ date: '2026-12-20', key: 'gh:a/c', tool: 'c', by: 'a' }] }), 'same maker as a recent pick');
  assert.equal(why({ ...data(repo('a/b', GOOD)), hand: 'B' }), 'picked before');
});
test("a warning on the project's own page passes it over for the next", async () => {
  const d = data(repo('a/first', GOOD, { rise: 400 }), repo('b/second', 'Edit photos in your browser with plain words. Free, no sign-up, works on any phone.', { cat: 'image' }));
  const read = async (url) => (url.includes('a/first/readme') ? `${README} This is alpha software. Expect bugs.` : pages()(url));
  const got = await choose(d, { read });
  assert.equal(got.pick.key, 'gh:b/second');
  assert.match(got.passed[0].against, /alpha software/);
});
test('traps, brand-new accounts and pages that do not open are passed over', async () => {
  const t = { src: 'gh', id: 'a/b', by: 'a' };
  assert.match(await look(t, { read: pages(`${README} Archive password: 1234`) }), /password/);
  assert.match(await look(t, { read: pages(README, new Date(Date.now() - 5 * 864e5).toISOString(), 1) }), /brand-new/);
  assert.match(await look(t, { read: async () => { throw new Error('404'); } }), /didn't open/);
  assert.equal(await look(t, { read: pages() }), '');
});
test('the first live pick, Dec 30, would not get through again', async () => {
  const d = 'GFlow for AI Agents, a free, open-source Windows studio that lets Claude, ChatGPT, Cursor or any MCP/REST agent create images and videos with your own Google Flow accounts.';
  assert.ok(!/ChatGPT\.$/.test(quote(d)));
  assert.equal(quote(d + ' And more words after it, one, two, three', '', 120), '');
  assert.ok(unfit(d));
  assert.equal(why(data(repo('a/b', GOOD, { rel: '2026-12-27' }))), 'too young to judge');
  assert.equal(why(data(repo('a/b', GOOD, { pop: 2095, more: { forks: 53 } }))), 'stars without forks');
  const t = { src: 'gh', id: 'a/b', by: 'a' };
  for (const s of ['Google may restrict accounts that use automation.', 'Choose More info, then Run anyway.', 'It removes only the visible Gemini mark.']) assert.match(await look(t, { read: pages(`${README} ${s}`) }), /its page says/);
});
test('nothing good enough means no pick', async () => {
  assert.equal((await choose(data(repo('a/b', 'Bare-metal CUDA inference kernel for MoE checkpoints in C++20.', { rise: 5 })), { read: pages() })).pick, null);
});
test('the quote is plain text, keeps what numbers mean, and never carries a link', () => {
  assert.equal(quote('🚀 **Notely**: turns talk into notes. Join us at https://discord.gg/x', 'Notely'), 'Turns talk into notes.');
  assert.equal(quote('<img src=x onerror=alert(1)>A small app for notes. ~30 MB, <6 ms to open.'), 'A small app for notes. ~30 MB, <6 ms to open.');
  assert.equal(quote('Give your AI agent a real phone. Turn a spare Android into a remote MCP server.'), 'Give your AI agent a real phone.');
  assert.equal(quote('Records your screen and writes a guide (steps, pictures and captions for every click you make in…'), 'Records your screen and writes a guide.');
  assert.ok(!/["<>]/.test(quote('A "smart" <b>editor</b> for long documents and notes.')));
});
test('lines for the other two sources say only what is known', () => {
  assert.equal(line({ src: 'hf', quote: 'Removes noise.', pop: 82, rel: '2026-11-18' }), 'In the maker\'s words: "Removes noise." Free to open on Hugging Face, with 82 likes since 18 November.');
  assert.equal(line({ src: 'ph', quote: 'Edits video.', pop: 310, rel: '2026-12-23', price: 'freemium' }), 'In the maker\'s words: "Edits video." It has a free plan. Launched on Product Hunt on 23 December, with 310 upvotes.');
});
test("Raunak's own pick is current for a week", () => {
  assert.ok(handPick({ tool: 'x', date: '2026-12-21' }, DAY));
  assert.equal(handPick({ tool: 'x', date: '2026-12-20' }, DAY), null);
  assert.equal(handPick({ tool: '', date: '' }, DAY), null);
});
