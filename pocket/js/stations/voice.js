// Voice: on-device recognizer in, Paradee out (phase4-results.md), streamed sentence by sentence.
import { h, P, block, btn } from '../lib/ui.js';
import { game, line } from '../lib/game.js';
import { rounds, bars } from '../lib/rounds.js';

export async function build(root, ctx) {
  const d = await ctx.data();
  root.append(h('section', { class: 'block' }, first(d)));
  root.append(block('The voice, in numbers', 'Measured on the Pixel 9 Pro.', numbers()));
  root.append(h('section', { class: 'block' }, say()));
  root.append(block('Why this matters in a real job', 'Voice is where waiting hurts most: silence feels broken.', work()));
}

// the real reply to our message, split where speech could start
function first(d) {
  const words = d.guide.reply.replace(/\*/g, '').replace(/\s+/g, ' ').trim().split(' ');
  return game({ id: 'voice', title: 'When can Ronie start talking?', how: 'The reply arrives a token at a time. Ronie speaks the **first chunk as soon as it’s a clause of at least 4 words** ending in punctuation, then whole sentences. **Tap “Speak now”** at the first moment the rule allows. This is Ronie’s real reply to our message.',
    start({ body, finish }) {
      const out = h('div', { class: 'sofar', 'aria-live': 'polite' }), msg = line(); let k = 0, timer, done = false;
      const okAt = (n) => { const w = words.slice(0, n); return w.length >= 4 && /[,.:;!?]$/.test(w[w.length - 1]); };
      const best = words.findIndex((_, i) => okAt(i + 1)) + 1;
      const end = (n) => {
        done = true; clearInterval(timer); speak.disabled = true; const at = n, ok = at === best, early = at < best;
        msg.set(ok ? `Right on time: “${words.slice(0, best).join(' ')}”` : early ? `Too early: “${words.slice(0, at).join(' ') || '…'}” isn’t a full clause of 4 words yet.` : `Late by ${at - best} word${at - best > 1 ? 's' : ''}: you could have started after “${words.slice(0, best).join(' ')}”`, ok ? 'good' : 'bad');
        finish(ok ? 3 : !early && at - best <= 3 ? 2 : 1, ok ? 'Spoken at the first chance' : early ? 'Spoken too early' : 'Spoken a little late', '“For vegetarian options,” is only 3 words, so Ronie waits for the full clause: “**For vegetarian options, you could try:**”. Starting early gets the first sound out about **1.05 s** after the reply starts, while the rest is still being written.');
      };
      const speak = btn('Speak now', () => !done && end(k), 'go');
      body.append(out, h('div', { class: 'row', style: 'margin-top:12px' }, speak), msg.el);
      timer = setInterval(() => { if (!out.isConnected) { clearInterval(timer); return; } if (done) return; k++; out.replaceChildren(...words.slice(0, k).map((w) => h('span', { class: 'm', text: `${w} ` })), h('i', { 'aria-hidden': 'true' })); if (k >= words.length) end(k); }, 420);
    } });
}

function numbers() {
  return h('div', { class: 'panel', 'data-lesson': 'numbers' }, bars([['Time to make the speech (148–369 ms)', 0.05, 'work'], ['Length of that speech (2.3–9.2 s)', 1, 'speech', true]], 'var(--you)'),
    h('div', { class: 'facts' }, [['voice file (Paradee, int8)', '8.5 MB'], ['faster than real time', '17–28×'], ['loads, in the background', '0.8 s'], ['first sound after the reply starts', '1.05 s']].map(([k, v]) => h('div', {}, h('b', { text: v }), k))),
    P('Paradee is a small copy of the Kokoro voice, so Ronie sounds like his website version (voice `am_puck`). Your voice goes to the phone’s **on-device** recognizer; if a phone doesn’t have one, Ronie says voice isn’t available instead of using a cloud service. Tapping send, the mic, Stop or mute cuts the speech off at once.', 'small muted'));
}

function say() {
  const items = [
    { q: 'How should Ronie read **₹2,450**?', o: ['“rupee sign two comma four five zero”', '“two thousand four hundred fifty rupees”', 'Skip it'], a: 1, why: 'Money, including rupees, is spelled out as words with the currency at the end.' },
    { q: 'And **2026** in “since 2026”?', o: ['“two zero two six”', '“twenty twenty-six”', '“two thousand and twenty-six thousand”'], a: 1, why: 'Years are read the way people say them. Plain numbers, ordinals, times and percentages have their own rules too.' },
    { q: 'Ronie’s text contains an emoji: “Done! 🎉”. What gets spoken?', o: ['“Done! party popper”', '“Done!”', 'The emoji makes a sound'], a: 1, why: 'Emoji, markdown symbols and links are **stripped** before speaking. The persona spec says so: the voice model would skip or mangle them.' },
    { q: 'How does “OneDrive” get spoken?', o: ['“onedrive” as one strange word', '“one drive”', 'It’s spelled out letter by letter'], a: 1, why: 'Joined words are split. This exact word was a real bug found in testing, then fixed.' },
    { q: 'What does the voice model actually read?', o: ['Letters', 'Phonemes: speech sounds', 'The brain’s tokens'], a: 1, why: 'Text becomes **phonemes** first, using a dictionary of about 89,000 checked words plus 93,000 more, and spelling rules for names it doesn’t know.' },
  ];
  return rounds({ id: 'voice-2', title: 'Say it like Ronie', how: 'Before the voice model speaks, Ronie’s pronunciation rules (a Kotlin copy of the open-source **misaki** rules) turn written text into something sayable. **Pick what comes out.**', items,
    lesson: 'A voice model is only as good as **what you feed it**. Most of the work in Ronie’s voice is turning messy written text into clean, speakable words, before any AI is involved.' });
}

function work() {
  const items = [
    ['Stream everything', 'Brain, sentence splitter and voice run as a pipeline. Each part starts as soon as the previous one has enough to work with.'],
    ['Watch the licences', 'A common pronunciation tool (espeak-ng) is GPL-3, which didn’t fit the app’s Apache-2.0 licence. Porting misaki’s rules removed it.'],
    ['Let people interrupt', 'Barge-in (stopping speech the moment you act) matters as much as speed. It was tested: the player is released mid-sentence.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
