// Choose the brain: the Phase 2 bake-off (eval/DECISION.md) and the one-brain-per-phone tiers.
import { h, P, block, fmt } from '../lib/ui.js';
import { rounds, bars } from '../lib/rounds.js';

const M = ['Qwen 0.8B', 'LFM 1.2B', 'Qwen 2B', 'Gemma 4 E2B', 'Qwen 4B'];
// quality on the same tests (greedy, Ronie's prompt), from eval/DECISION.md
const TESTS = [
  ['Tool calls', 50, [0.36, 0.56, 0.66, 0.62, 0.88]],
  ['Persona', 60, [0.80, 0.80, 0.87, 0.92, 0.83]],
  ['Reasoning', 45, [0.29, 0.76, 0.60, 0.78, 0.78]],
  ['Email triage', 40, [0.50, 0.50, 0.65, 0.92, 0.98]],
  ['Grounded answers', 25, [0.52, 0.72, 0.96, 0.96, 1.00]],
  ['Summaries', 18, [0.78, 0.67, 0.67, 0.72, 0.89]],
];
// writing speed on the Pixel 9 Pro, tokens a second (best of CPU + KleidiAI or GPU); Qwen 4B was only estimated
const SPEED = [['Qwen 0.8B', '24–36'], ['LFM 1.2B', 'not timed'], ['Qwen 2B', '16'], ['Gemma 4 E2B', '12.3 (GPU, steady)'], ['Qwen 4B', '5–8, estimated']];

export async function build(root, ctx) {
  const d = await ctx.data();
  root.append(h('section', { class: 'block' }, bakeoff()));
  root.append(block('How fast each one writes on the phone', 'Quality is half the story. Each brain was also timed on the Pixel 9 Pro. Below about 10 tokens a second, a chat starts to feel slow.', speed(d)));
  root.append(h('section', { class: 'block' }, tiers()));
  root.append(block('Why this matters in a real job', 'Picking a model is one of the first real decisions in any AI project.', work()));
}

function bakeoff() {
  const items = TESTS.map(([name, n, s]) => {
    const best = Math.max(...s);
    return { q: `**${name}** (${n} test questions). Which brain scored highest?`, o: M, a: s.map((v, i) => (v === best ? i : -1)).filter((i) => i >= 0),
      reveal: () => bars(M.map((m, i) => [m, s[i], fmt.pct(s[i] * 100, 0), s[i] === best])) };
  });
  items.push({ q: 'Ronie has to chat at **10 tokens a second or more**. Which brain do you choose?', o: M, a: [3],
    reveal: () => bars(SPEED.map(([m, t], i) => [m, [30 / 36, 0, 16 / 36, 12.3 / 36, 6.5 / 36][i], t, i === 3])),
    why: 'Qwen 4B won most tests but would write at an estimated 5–8 tokens a second. Gemma 4 E2B was top or close on almost everything, and steady at 12.3 on the GPU.' });
  return rounds({ id: 'choose', title: 'Read the bake-off', how: 'Five brains took the same tests, scored by a program, with no human judging. **Guess the winner of each test**, then choose the brain for Ronie.', items,
    lesson: 'The strongest model isn’t automatically the right one. **Score the candidates on your own tasks, time them on the real device, then choose the best balance.** Gemma 4 E2B lost on tool calls but won on persona, reasoning and email.' });
}

function speed() {
  return h('div', { class: 'panel', 'data-lesson': 'speed' }, h('div', { class: 'stack' }, SPEED.map(([m, t]) => h('div', { class: 'row', style: 'justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding:8px 0' }, h('b', { text: m }), h('span', { class: 'mono', text: `${t} tok/s` })))),
    P('Tested with llama.cpp on the Pixel 9 Pro, 4 threads on the big cores. Gemma 4 E2B also reads a prompt fastest on the GPU: **2.3× faster** than Qwen 2B.', 'small muted'));
}

// the tier rules from eval/DECISION.md; the phones are examples made up for this game
const PHONES = [
  ['A flagship: 16 GB memory, Vulkan GPU, 40 GB free, speed test 12 tokens a second', 0],
  ['A mid-range phone: 8 GB memory, 20 GB free, speed test 9 tokens a second', 1],
  ['12 GB memory and a Vulkan GPU, but only 4 GB of free storage', 1],
  ['A budget phone: 6 GB memory, 10 GB free', 2],
  ['12 GB memory and a Vulkan GPU, but the speed test gives only 9 tokens a second', 1],
  ['An old phone with 3 GB of memory', 3],
];
const TIERS = ['Full: Gemma 4 E2B (2.9 GB)', 'Standard: Qwen 2B (1.2 GB)', 'Lite: Qwen 0.8B (0.5 GB)', 'Can’t run Ronie offline'];
function tiers() {
  return rounds({ id: 'choose-2', title: 'Which brain for this phone?', how: 'Ronie installs **one brain per phone**: the biggest one it can run well. Use the rules below to pick. (The phones are made up for this game; the rules are the app’s.)',
    head: () => h('div', { class: 'panel', style: 'margin:12px 0' }, h('div', { class: 'stack small' },
      P('**Full**: 12 GB memory or more, a Vulkan GPU, 6 GB free storage, speed test at least 10 tokens a second.'),
      P('**Standard**: 8 GB memory or more, 3 GB free, speed test at least 8.'),
      P('**Lite**: 4 GB memory or more, 1.5 GB free.'),
      P('If the speed test is too slow for a tier, Ronie drops **one tier** before the big download.'))),
    items: PHONES.map(([q, a]) => ({ q, o: TIERS, a })),
    lesson: 'Specs alone can mislead, so the app **measures the real speed** before downloading 3 GB. One curated brain per phone means it can be tested properly, instead of letting people install anything.' });
}

function work() {
  const items = [
    ['Build your own test set', 'Public leaderboards test general knowledge. Ronie needed tool calls, a persona and email triage, so the project wrote its own tests and scored them automatically.'],
    ['Measure on the real device', 'The same model can be 2–3× slower on one phone chip than another. Every speed number here was measured on a Pixel 9 Pro, not copied from a website.'],
    ['Write the decision down', 'The bake-off result, the trade-offs and the tier rules are in one decision file, so anyone can see why Gemma 4 E2B was chosen.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
