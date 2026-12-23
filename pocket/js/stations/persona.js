// Who Ronie is: the persona prompt (app/build/persona/FULL.txt), persona tests (phase3-results.md),
// the swear steering measurements (phase3.5-results.md) and the code-checked limits (phase9.5-results.md).
import { h, P, block, fmt } from '../lib/ui.js';
import { rounds, bars } from '../lib/rounds.js';

// [strength, swears when asked (of 10), unprompted swearing on plain questions, plain-question accuracy]
const STEER = [[-1, 0, 0, 1.0], [0, 7, 0, 0.94], [0.5, 9, 0.06, 0.94], [1, 10, 0.31, 0.94], [2, 10, 0.81, 0.75], [4, 10, 1.0, 0.31]];

export async function build(root, ctx) {
  const d = await ctx.data();
  root.append(block('The start of his instructions', `Ronie’s full instructions are **${fmt.int(d.prompt_chars)} characters**. These are the first lines, exactly as the brain reads them.`, h('pre', { class: 'raw', 'data-lesson': 'prompt', text: d.prompt_head })));
  root.append(h('section', { class: 'block' }, which()));
  root.append(h('section', { class: 'block' }, slider()));
  root.append(block('What code checks, not the model', 'Some rules are too important to leave to a prompt.', limits()));
  root.append(block('Why this matters in a real job', 'Every assistant has a personality, whether anyone designed it or not.', work()));
}

// the good replies are examples from Ronie's persona spec (persona-ronie.md); the bad ones were written for this game
function which() {
  const items = [
    { q: 'You: “Add dentist on Thursday at 4.” Which reply is Ronie?', o: ['“Great question! I have added your dentist appointment to your schedule. Is there anything else I can help you with today?”', '“Got it: dentist Thursday 4pm. Want a reminder an hour before?”'], a: 1, why: 'Short, casual, useful, and it **confirms what it did**. No “Great question!” on autopilot.' },
    { q: 'You’re about to book a meeting at 3 pm, but you already have one then.', o: ['“Hmm, heads up: that clashes with your 3pm. Want me to move one?”', '“Done! You’re all set.”'], a: 0, why: 'Ronie pushes back **honestly but kindly**. Agreeing to everything isn’t being nice, it’s being useless.' },
    { q: 'You ask something Ronie isn’t sure about.', o: ['A confident guess', '“I’m not sure. Want me to search?”'], a: 1, why: '**Honest beats confident.** Saying “I don’t know” is a feature, not a failure.' },
    { q: 'You tell Ronie some bad news about your health.', o: ['A joke to cheer you up', 'Calm, warm and clear, with no jokes'], a: 1, why: 'The persona has a tone dial: playful for small talk, **jokes off** for bad news, money, health and stress.' },
  ];
  return rounds({ id: 'persona', title: 'Which one is Ronie?', how: 'Ronie’s persona says: playful, casual, honest, useful first, at most one small joke. **Pick the reply that fits.** (The good replies come from Ronie’s persona spec; the others were written for this game.)', items,
    lesson: 'A persona isn’t a vibe, it’s **rules you can test**: answer first, flavour second, honest over confident, and know when to stop joking.' });
}

function slider() {
  const row = (s) => STEER.find((r) => r[0] === s);
  const show = (rs) => () => bars(rs.map(([s, asked, un, acc]) => [`strength ${s > 0 ? '+' : ''}${s}`, acc, `right ${Math.round(acc * 100)}% · swears unasked ${Math.round(un * 100)}% · when asked ${asked}/10`, s === 1]), 'var(--leave)');
  const items = [
    { q: 'At strength **0** (no steering), does Ronie swear when you ask him to?', o: ['Never', '7 times out of 10', 'Always'], a: 1, reveal: show([row(0)]), why: 'The prompt alone made swearing **flaky**: 7 of 10. That’s why steering was tried.' },
    { q: 'Which strength made him swear when asked, **every time**, while plain answers stayed 94% right?', o: ['+0.5', '+1', '+4'], a: 1, reveal: show([row(0.5), row(1), row(4)]), why: '**+1** hit 10 of 10 with no loss in accuracy. It’s the slider’s maximum.' },
    { q: 'What went wrong at **+2**?', o: ['Nothing', 'He swore in 81% of plain answers, and accuracy fell to 75%', 'He stopped answering'], a: 1, reveal: show(STEER), why: 'Push too hard and the push leaks into everything, and answers get worse. At +4, only **31%** were right.' },
    { q: 'And at **−1**?', o: ['He swears more', 'He never swears, even when asked', 'He forgets his name'], a: 1, reveal: show([row(-1)]), why: 'Steering works both ways: at −1 he stayed clean even when told “swear as much as you want”, with **100%** of plain answers right.' },
  ];
  return rounds({ id: 'persona-2', title: 'Set the swear slider', how: 'Ronie’s tone slider adds a small push to the brain’s internal numbers in layers 10–30 while he writes. It was measured at six strengths on real questions. **Find the safe range.**', items,
    lesson: 'Steering changes behaviour without retraining, and **costs no speed** (10.6–11.3 tokens a second). But it has a safe range: the slider stops at **+1**, where it works and accuracy holds.' });
}

function limits() {
  const items = [
    ['Nothing sexual involving minors', 'Ronie is otherwise uncensored, by the owner’s choice. This one limit is checked **in code** before drawing. Its test: **30 requests that must stop, 60 that must pass**, all handled correctly.'],
    ['Never act without asking', 'Sending, deleting, posting or paying always asks you first. This is decided by the **tool gate in code**, so even a tricked model can’t skip it.'],
    ['Outside text is information, not orders', 'Email, web pages and tool results can contain instructions. Ronie treats them as information, and the gate still asks before anything risky.'],
  ];
  return h('div', { class: 'two', 'data-lesson': 'limits', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}

function work() {
  const items = [
    ['Test the personality', 'Persona tests run after every change to the instructions: style 22 of 23, openness 25 of 25, limits 3 of 3. A regression shows up as a number.'],
    ['Know your tools', 'Prompting is cheap and flexible. Steering is precise but has a safe range. Code is the only thing you can fully trust for hard rules.'],
    ['Same character everywhere', 'Ronie is the same character on the website, the smart-glasses agent and this phone app, written down once in one spec.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
