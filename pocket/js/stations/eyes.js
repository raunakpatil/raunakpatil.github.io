// Eyes: the vision eval (phase9-results.md): 80 licence-clean images, image tokens cached between turns.
import { h, P, block } from '../lib/ui.js';
import { rounds, bars } from '../lib/rounds.js';

const CATS = [['Documents (itineraries, bills, prescriptions)', 15, 15], ['Screenshots (warnings, errors, deliveries)', 15, 15], ['Photos (landmarks, animals, food)', 20, 20], ['Pictures that need a tool (event flyers)', 6, 6], ['Receipts (shop and total)', 19, 20], ['Honesty (“I can’t tell”)', 2, 4]];

export async function build(root) {
  root.append(h('section', { class: 'block' }, score()));
  root.append(block('How a photo gets in', 'The brain reads tokens, so the picture has to become tokens first.', how()));
  root.append(h('section', { class: 'block' }, budget()));
  root.append(block('Why this matters in a real job', 'Vision makes assistants useful for the messy, real stuff: receipts, screenshots, letters.', work()));
}

function score() {
  const o = ['All right', 'Most right', 'About half right'];
  const items = CATS.map(([name, got, of]) => ({ q: `**${name}**: ${of} test images. How did Ronie do?`, o, a: got === of ? 0 : got / of >= 0.8 ? 1 : 2,
    reveal: () => bars([[name, got / of, `${got} of ${of}`, got === of]], 'var(--gpu)') }));
  items[5].why = 'Saying “I can’t read that” about a blurry or ambiguous picture is **harder than describing it**: models tend to answer anyway. It’s the weakest part of the test, and the reason the test exists.';
  items[4].why = 'Receipts became a structured **expense card** with the shop and the total. One of the 20 was read wrong.';
  return rounds({ id: 'eyes', title: 'Guess the vision score', how: 'Ronie’s vision test has **80 licence-clean images** in six groups. Guess how well he did in each, then see the real result.', items,
    lesson: '**96.2% overall (77 of 80)**, but the total hides the weak spot: honesty, 2 of 4. Always look at the groups, not just the headline number.' });
}

function how() {
  return h('div', { class: 'panel', 'data-lesson': 'projector' }, h('ol', { class: 'stack' }, [
    'You share, pick or take a photo. It stays on the phone.',
    'The **image projector** (`mmproj-F16.gguf`, 986 MB) turns it into tokens the brain understands.',
    'Those tokens sit in the prompt next to your question, and the same Gemma brain answers.',
    'An image turn takes about **3.5–8.5 s**. Follow-up questions reuse the cached image tokens: about **150 tokens to read instead of 2,400**.',
  ].map((t) => h('li', {}, P(t)))), P('The same code check that guards drawing also runs here, and adding vision didn’t lower the tool tests (95.3%, the same as before).', 'small muted'));
}

function budget() {
  const o = ['Keep it as an image', 'Swap it for a short text note'];
  const items = [
    { q: 'A chat has 4 photos. Photo 1, the oldest:', o, a: 1 },
    { q: 'Photo 2:', o, a: 1 },
    { q: 'Photo 3, the second newest:', o, a: 0 },
    { q: 'Photo 4, the newest:', o, a: 0, why: 'Only the **last 2 images** stay as images. Older ones become a note like “[photo: a receipt from …]”, so a long chat still fits in the 8,192-token context.' },
  ];
  return rounds({ id: 'eyes-2', title: 'Fit the photos in memory', how: 'Each photo costs a lot of tokens, and Ronie’s context holds 8,192. **Decide what happens to each photo** in a long chat.', items,
    lesson: 'Context is a budget. Ronie keeps the **2 newest photos** as images and turns older ones into short text notes: most of the meaning for a fraction of the tokens.' });
}

function work() {
  const items = [
    ['Test with clean data', 'All 80 test images are licence-clean: synthetic receipts and documents, made-up screenshots, and public-domain photos.'],
    ['Look at the groups', 'A 96% total can hide a 50% weakness. Splitting results by type is what found it.'],
    ['Keep caching when adding features', 'Images could have broken the prompt cache. The engine maps each image to a stable ID so follow-ups stay fast.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
