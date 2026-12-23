// Wake up fast: the startup work in STATUS.md ("Startup speed") and phase3/phase5 results.
import { h, P, block } from '../lib/ui.js';
import { rounds, bars } from '../lib/rounds.js';

const FIXES = ['Compute it on the PC and ship it in the app', 'Save the GPU’s programs in a cache file', 'Open the chat first, warm up behind it', 'Ask for a smaller context size'];

export async function build(root, ctx) {
  const d = await ctx.data();
  root.append(block('Where the 15.2 seconds went', 'Measured on the Pixel 9 Pro, launch after launch. Each fix targets one part.', timeline(d)));
  root.append(h('section', { class: 'block' }, match()));
  root.append(h('section', { class: 'block' }, fastSlow()));
  root.append(block('Why this matters in a real job', 'Speed work is mostly measuring.', work()));
}

function timeline(d) {
  const rows = [
    ['Before: ready after', 15.2, '15.2 s', false], ['After the fixes: ready after', 4.6, '4.6 s', true],
    ['First GPU pass, before', 8.9, '8.9 s', false], ['First GPU pass, with the cache', 4.1, '4.1 s', true],
    ['Restoring his read-through of his instructions', 0.1, '0.1 s', true],
  ];
  return h('div', { class: 'panel', 'data-lesson': 'startup' }, bars(rows.map(([t, v, s, hot]) => [t, v / 15.2, s, hot]), 'var(--you)'),
    P(`What’s left is mostly **loading the 3.1 GB brain onto the GPU** (about 4.5–6 s). The very first launch after installing went from **56.3 s to 24.1 s**. Ready time measured on two launches: ${d.speed.ready_before_s} s → ${d.speed.ready_s} s.`, 'small muted'));
}

function match() {
  const items = [
    { q: 'Every launch, the GPU built all its programs from scratch: **8.9 s** for its first 131 tokens.', o: FIXES, a: 1, why: 'llama.cpp’s GPU code had no cache for its programs, so the project **added one** (a patch to llama.cpp). The 931 KB file cut the first pass to **4.1 s**.' },
    { q: 'On first launch the phone spent **about 49 s** reading Ronie’s instructions (the PC needs 7 s).', o: FIXES, a: 0, why: 'The read-through is an 18 MB “state” file. It’s made on the PC and **shipped in the app**, and the phone restores it in 0.1 s. First launch: **56.3 s → 24.1 s**.' },
    { q: 'You stare at a loading screen while the GPU does its first slow pass.', o: FIXES, a: 2, why: 'The chat now opens right after the instructions are restored, and the warm-up runs behind it. A message sent early just waits for it. Ready time: **15.2 s → 4.6 s**.' },
    { q: 'Qwen took **7.9 s** just to load, because by default it reserved room for 262,144 tokens.', o: FIXES, a: 3, why: 'Ronie asks for **8,192 tokens** of context. Reserving memory you won’t use costs time.' },
  ];
  return rounds({ id: 'wake', title: 'Fix the slow start', how: 'Four slow parts were measured on the phone. **Pick the fix** that solved each one.', items,
    lesson: '**Measure each part, then fix the biggest.** Work that never changes (reading the instructions, building GPU programs) can be done once and saved, and what’s left can run while you’re already typing.' });
}

function fastSlow() {
  const o = ['Fast: under a second', 'Slow: several seconds'];
  const items = [
    { q: 'You send a second message in the same chat.', o, a: 0, why: 'Everything before your message is still in the brain’s **cache**, so only the new words are read. First word: **0.61–0.72 s**.' },
    { q: 'You paste a long article, about 2,500 tokens, and ask for a summary.', o, a: 1, why: 'Every new token has to be read once. Gemma reads about **82 tokens a second** on the phone’s GPU, so 2,500 tokens is roughly **30 s** before the first word (worked out from the measured speed).' },
    { q: 'You ask a follow-up about a photo you sent a moment ago.', o, a: 0, why: 'The photo’s tokens stay cached. The follow-up reads about **150 tokens instead of 2,400**.' },
    { q: 'You ask what’s on your calendar, and it has 83 events.', o, a: 1, why: 'Ronie had to read every event: **33.5 s** to the first word. Shortening each event to one line and showing 25 brought it to **8.4 s**. Still slow, much better.' },
  ];
  return rounds({ id: 'wake-2', title: 'Fast or slow?', how: 'After startup, speed depends on **how much the brain has to read again**. Guess whether the first word comes fast or slow. All times were measured on the phone.', items,
    lesson: 'The brain only has to read what’s **new**, as long as what came before is unchanged. Anything that changes earlier text, or adds a lot of it, costs seconds.' });
}

function work() {
  const items = [
    ['Time each part', 'The fixes came from splitting startup into load, instructions and first GPU pass, and timing each, not from guessing.'],
    ['Do work once, not every time', 'The instructions and the GPU programs are the same on every launch, so they’re computed once and saved. Caching is one of the most common speed-ups in engineering.'],
    ['Hide what you can’t remove', 'Loading the 3.1 GB file still takes seconds. Opening the chat first means you can start typing while it finishes.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
