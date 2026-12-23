// Memory: real similarity scores from the app's own memory model (learn/build_memory.py) on the project's
// retrieval test set, the embedding bake-off and the "uses memory" fix (STATUS.md, Phase 6).
import { h, P, block } from '../lib/ui.js';
import { rounds, bars } from '../lib/rounds.js';

const PICK = [2, 12, 11, 3, 14, 35];          // test questions used: some the finder gets right, some it gets wrong

export async function build(root, ctx) {
  const d = await ctx.data(), m = d.memory;
  root.append(block('Our message, scored', 'The app’s real memory model compared our message with 60 saved test facts. These are its top five scores. Facts scoring **0.55 or more** can go to the brain.', guide(m)));
  root.append(h('section', { class: 'block' }, finder(m)));
  root.append(h('section', { class: 'block' }, pick()));
  root.append(block('Finding it isn’t enough', 'In the first phone test the memory finder did its job, and Ronie still suggested **butter chicken** for a vegetarian sister.', use()));
  root.append(block('Why this matters in a real job', 'This is retrieval, the core of most AI products that answer from your own data.', work()));
}

const scoreBars = (rows, m, mark) => bars(rows.map(([f, s]) => [f, Math.max(0, (s - 0.3) / 0.5), `${s.toFixed(2)}${s >= m.threshold ? '' : ' · too low'}`, mark(f)]), 'var(--brain)');

function guide(m) {
  const g = m.asks[0];
  return h('div', { class: 'panel', 'data-lesson': 'scores' }, h('p', {}, h('b', { text: 'Message: ' }), g.ask), scoreBars(g.scores.slice(0, 5), m, (f) => /Priya is vegetarian/.test(f)),
    P('The right fact wins, but only just: “goes to the gym on Monday, Wednesday and Friday” scored 0.63. Meaning-based scores are **close together**, so Ronie passes up to 6 relevant facts and lets the brain decide what matters. (The test facts are about a made-up user, “Arjun”.)', 'small muted'));
}

function finder(m) {
  const items = PICK.map((i) => {
    const a = m.asks[i], want = a.want.map((j) => m.facts[j]), top = a.scores.filter(([f]) => !want.includes(f)).slice(0, 3), mine = a.scores.find(([f]) => f === want[0]);
    const opts = [mine, ...top].sort((x, y) => x[0].localeCompare(y[0])), hit = a.scores[0][0] === want[0];
    return { q: `“${a.ask}” Which saved fact should Ronie use?`, o: opts.map(([f]) => f), a: opts.indexOf(mine),
      reveal: () => scoreBars([...opts].sort((x, y) => y[1] - x[1]), m, (f) => f === want[0]),
      why: hit ? `The memory finder agreed: **${mine[1].toFixed(2)}**, its top score.` : `**You beat the memory finder.** It put “${a.scores[0][0]}” first (${a.scores[0][1].toFixed(2)}). The right fact scored ${mine[1].toFixed(2)}.` };
  });
  return rounds({ id: 'memory', title: 'Beat the memory finder', how: 'For each message, **pick the saved fact that helps**. Then see how the app’s real memory model scored them. It doesn’t match words, it compares meaning, and sometimes it gets it wrong.', items,
    lesson: 'The finder puts the right fact **first 78.6%** of the time and in the **top 3 95.7%** of the time. That’s why Ronie passes several facts, not one, and lets the brain choose.' });
}

// the Phase 6 bake-off: 70 English + 10 Hinglish test questions, int8 models, one CPU thread on a PC
const MODELS = [['EmbeddingGemma-300m', 0.957, 0.971, 146, 310], ['bge-small-en-v1.5', 0.786, 0.957, 4, 34], ['arctic-embed-xs', 0.714, 0.90, 1.7, 23], ['all-MiniLM-L6-v2', 0.20, 0.286, 11, 23]];
function pick() {
  const names = MODELS.map((x) => x[0]), show = (k, f, hot) => () => bars(MODELS.map((x) => [x[0], k === 3 ? 1 - x[3] / 150 : k === 4 ? x[4] / 310 : x[k], f(x[k]), hot(x)]), 'var(--brain)');
  const items = [
    { q: 'Which finds the right fact **first** most often?', o: names, a: 0, reveal: show(1, (v) => `${(v * 100).toFixed(1)}%`, (x) => x[0] === names[0]) },
    { q: 'Which is **fastest** per sentence?', o: names, a: 2, reveal: show(3, (v) => `${v} ms`, (x) => x[0] === names[2]) },
    { q: 'Which got the right fact into the **top 3** at least 95% of the time and is **under 50 MB**?', o: names, a: 1, reveal: show(2, (v) => `${(v * 100).toFixed(1)}%`, (x) => x[0] === names[1]) },
    { q: 'Ronie ships the model **inside the app** and runs it on every message. Which would you ship?', o: names, a: 1, reveal: show(4, (v) => `${v} MB`, (x) => x[0] === names[1]),
      why: 'The project chose **bge-small**: 34 MB, MIT licence, top-3 recall 95.7%, and **15 ms** per message on the phone. The 310 MB model stays a possible optional upgrade.' },
  ];
  return rounds({ id: 'memory-2', title: 'Pick the memory model', how: 'Four memory models were tested on the same 80 questions. **Answer from the results**, then make the call.', items,
    lesson: 'There’s rarely one best model, only **the best for your limits**. Here: small enough to ship, fast enough for every message, and good enough when it can pass a few facts instead of one.' });
}

function use() {
  return h('div', { class: 'panel', 'data-lesson': 'use' }, bars([['Facts at the end of the instructions (Tone 0)', 0.60, '60%'], ['Facts ride along with the message, plus a rule (Tone 0)', 0.87, '87%', true], ['Same fix with the swear slider at +100%', 0.80, '80%']], 'var(--brain)'),
    P('Measured on 10 scenarios × 3 runs with the app’s exact prompt. Now the recalled facts are attached to your message as “Keep in mind for this answer…”, with a rule to check every suggestion against them. In phone test 2, the vegetarian sister got **paneer tikka**.', 'small muted'));
}

function work() {
  const items = [
    ['Retrieval is everywhere', 'Searching your own documents, a help centre, or a memory works the same way: embed, compare, pass the best few to the model.'],
    ['Measure two things', 'Did it find the right fact (recall)? Did the model use it (“uses memory”)? Ronie’s first phone test passed the first and failed the second.'],
    ['Privacy by design', 'Facts live in an encrypted database with its key in the phone’s secure key store. Forgetting a fact wipes it and keeps a fingerprint, so it’s never saved again.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
