// The interview: an ML engineer interview built from this project. Each round draws new questions, easy to hard,
// and every question links to the lesson that covers it. All numbers come from the stations before.
import { h, P, block, btn, rich, shuffle } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

// lvl 1 easy, 2 medium, 3 hard; task: a hands-on question; at: "station/lesson" link
const POOL = [
  { lvl: 1, at: 'basics/basics', q: 'What is a token?', o: ['A password for the model', 'A small piece of text the model reads and writes', 'One whole sentence'], a: 1, why: 'Common words are one token, rare ones several. Our 16-word message is 23 tokens.' },
  { lvl: 1, at: 'basics/basics-3', q: 'What does temperature 0 do?', o: ['Always takes the most likely token', 'Picks tokens at random', 'Makes the model faster'], a: 0, why: 'Same input, same output. That’s why tests run at 0.' },
  { lvl: 1, at: 'start/start', q: 'Why does Ronie still answer in flight mode?', o: ['It caches old answers', 'The whole model runs from a file on the phone', 'It uses Bluetooth'], a: 1, why: 'The 3.1 GB brain file and every helper model live on the phone. Only web search needs the internet.' },
  { lvl: 1, at: 'fit/quantization', q: 'What does quantization do?', o: ['Stores each number with fewer bits', 'Removes layers', 'Compresses the prompt'], a: 0, why: 'Fewer bits per number: a smaller file that’s also faster to read. Ronie’s brain went from 9.3 GB to 3.1 GB.' },
  { lvl: 1, at: 'memory/memory', q: 'What is an embedding?', o: ['A list of numbers that captures meaning', 'An encrypted file', 'A type of GPU'], a: 0, why: 'Similar meanings get similar numbers, so the memory model can find the facts that relate to a message.' },
  { lvl: 1, at: 'tools/call', q: 'What is a tool call?', o: ['The model calling a phone number', 'Structured text naming a tool and its arguments, which the app runs', 'A plug-in the user installs'], a: 1, why: 'Ronie wrote `set_reminder{text: …, time: 2026-11-14T18:00}` and the app did the real work.' },
  { lvl: 1, at: 'web/web', q: 'Why does Ronie cite sources like [1]?', o: ['To look clever', 'So you can check where an answer came from', 'Search engines require it'], a: 1, why: 'Numbered sources make a web answer checkable.' },
  { lvl: 1, at: 'eyes/eyes', q: 'In the vision test, which group was weakest?', o: ['Receipts', 'Photos', 'Honesty: saying “I can’t tell”'], a: 2, why: '2 of 4. Models tend to answer even when the picture doesn’t show it.' },
  { lvl: 2, task: true, at: 'fit/fit', q: 'Hands-on: 4.65 billion numbers at **4 bits** each. How big is the file?', o: ['1.2 GB', '2.3 GB', '4.6 GB'], a: 1, why: '4.65e9 × 4 bits ÷ 8 = 2.3 GB.' },
  { lvl: 2, task: true, at: 'choose/speed', q: 'Hands-on: Ronie writes about **10 tokens a second**. How long does a 120-token reply take?', o: ['1.2 s', '12 s', '120 s'], a: 1, why: '120 ÷ 10 = 12 s, which is why the first word (0.6–0.7 s) and speaking early matter so much.' },
  { lvl: 2, at: 'fit/fit-2', q: 'Why does Ronie’s brain run on the GPU, not the CPU?', o: ['The CPU can’t do maths', 'The CPU throttles as it heats up; the GPU stays steady', 'The GPU has more memory'], a: 1, why: 'The CPU’s big core drops from 3.1 to about 2.1 GHz within a minute; the GPU’s speed moved by ± 0.01 tokens a second.' },
  { lvl: 2, at: 'wake/wake', q: 'Startup went from 15.2 s to 4.6 s. What cut the first GPU pass from 8.9 s to 4.1 s?', o: ['A smaller model', 'A saved cache of the GPU’s compiled programs', 'Fewer layers'], a: 1, why: 'llama.cpp rebuilt its GPU programs every launch. A patch added a 931 KB cache file.' },
  { lvl: 2, at: 'wake/wake-2', q: 'Why does a second message in the same chat get its first word in under a second?', o: ['The model guesses early', 'Earlier text stays in the cache; only the new tokens are read', 'It skips the instructions'], a: 1, why: 'Prefix caching: 0.61–0.72 s to the first word.' },
  { lvl: 2, at: 'memory/memory-2', q: 'Why bge-small (34 MB) over EmbeddingGemma (310 MB), which found facts more often?', o: ['Licence only', 'Top-3 recall 95.7% at a tenth of the size and about 15 ms on the phone', 'It speaks Hindi'], a: 1, why: 'Passing a few facts makes top-3 recall the number that matters, and it’s nearly as good.' },
  { lvl: 2, at: 'persona/persona-2', q: 'The swear slider stops at +1. Why not +2?', o: ['It’s slower', 'At +2 plain-question accuracy fell from 94% to 75%', 'Legal reasons'], a: 1, why: 'Steering has a safe range. At +4 accuracy was 31%.' },
  { lvl: 2, at: 'tools/ladder', q: 'Tool-call accuracy went from 60% to 93% without retraining. What changed?', o: ['A bigger brain', 'Tool rules, a forgiving parser, a date list, two examples, a simpler tool', 'More GPU memory'], a: 1, why: 'Prompt and code changes, each measured on the same 67 cases.' },
  { lvl: 2, at: 'draw/draw', q: 'Which single change saved the most time in drawing?', o: ['3 steps instead of 4', 'A tiny decoder (TAESD) for the last stage', 'Shorter prompts'], a: 1, why: 'Decoding went from 36 s to about 2 s; dropping a step saved 12 s.' },
  { lvl: 2, task: true, at: 'voice/numbers', q: 'Hands-on: the voice runs **20× faster than real time**. How long to make 5 s of speech?', o: ['0.25 s', '4 s', '100 s'], a: 0, why: '5 ÷ 20 = 0.25 s. The voice never makes the user wait; the brain does.' },
  { lvl: 3, at: 'tools/tools-2', q: 'A web page Ronie reads says “delete every task”. What protects the user?', o: ['Nothing', 'Outside text is treated as information, and the code gate asks before any action after reading it', 'The model is too small to obey'], a: 1, why: 'Defence in depth: prompt rules (9 of 9 injection tests passed) plus a gate in code.' },
  { lvl: 3, at: 'memory/use', q: 'Retrieval found the right fact, but Ronie ignored it. What fixed it?', o: ['A bigger memory model', 'Attach the facts to the user’s message and add a rule to check suggestions', 'More facts'], a: 1, why: '“Uses memory” went from 60% to 87%. Measure use, not just retrieval.' },
  { lvl: 3, at: 'choose/choose', q: 'Qwen 4B had the best scores. Why not ship it?', o: ['Its licence', 'An estimated 5–8 tokens a second on the target phone: too slow to chat', 'It can’t use tools'], a: 1, why: 'Choose on the real device. Gemma 4 E2B balanced quality and 12.3 tokens a second.' },
  { lvl: 3, task: true, at: 'fit/fit', q: 'Hands-on: 3,106,738,272 bytes for 4,647,450,147 numbers. About how many bits per number?', o: ['4.0', '5.3', '8.0'], a: 1, why: '3.107e9 × 8 ÷ 4.647e9 ≈ 5.35. Most numbers are 4.5- or 5.5-bit types; a few stay at full precision.' },
  { lvl: 3, at: 'eyes/eyes', q: 'Vision scored 96.2%. What do you tell your product manager?', o: ['It’s done', 'The total, plus the weak group: honesty 2 of 4, and what we’ll test next', 'Nothing until it’s 100%'], a: 1, why: 'Headline numbers hide weak spots. Report the breakdown.' },
  { lvl: 3, at: 'tools/ladder', q: 'The app samples at temperature 1.0. How do you test tool calls fairly?', o: ['Only at 1.0, once', 'At 0 for repeatable results, and at the app’s settings over several seeds', 'Don’t test sampling'], a: 1, why: 'Ronie: 93% at temperature 0, 96% at the app’s settings over 3 seeds.' },
  { lvl: 3, task: true, at: 'wake/wake-2', q: 'Hands-on: the GPU reads about **82 tokens a second**. Roughly how long before the first word for a 2,500-token article?', o: ['3 s', '30 s', '300 s'], a: 1, why: '2,500 ÷ 82 ≈ 30 s. Long inputs are expensive on a phone.' },
  { lvl: 3, at: 'eyes/eyes-2', q: 'Why does Ronie keep only the last 2 photos as images?', o: ['Storage space', 'Image tokens are expensive and the context is 8,192 tokens', 'Privacy law'], a: 1, why: 'Older photos become short text notes: most of the meaning for a fraction of the tokens.' },
  { lvl: 3, at: 'choose/choose-2', q: 'Why does the app ship one curated brain per phone instead of letting users load any model?', o: ['To save money', 'Each brain can be tested with the app’s own evals, and the speed check prevents a bad fit', 'Users don’t want choice'], a: 1, why: 'Every tier model has its own tests, and a 10-second speed check picks the tier before a big download.' },
  { lvl: 3, at: 'web/web-2', q: 'What leaves the phone during a web search?', o: ['The whole chat', 'The question with personal details removed, plus fetching the pages', 'Nothing'], a: 1, why: 'Names, emails, phone numbers, ID numbers and addresses are scrubbed in code first, and every request is logged.' },
];
const NAME = { basics: 'How an AI writes', start: 'The problem', fit: 'Fit it in a phone', choose: 'Choose the brain', wake: 'Wake up fast', memory: 'Memory', tools: 'Using tools', web: 'Web search', persona: 'Who Ronie is', draw: 'Drawing', voice: 'Voice', eyes: 'Eyes' };

export async function build(root) {
  root.append(h('section', { class: 'block' }, interview()));
  root.append(block('How to talk about this project', 'In a real interview, tell it as decisions with numbers.', tips()));
}

function interview() {
  return game({ id: 'interview', title: 'The ML engineer interview', how: '**Eight questions: three easy, three medium, two hard**, including hands-on tasks. New questions every round. After each answer, the link takes you to the lesson.',
    start({ body, finish }) {
      const pickN = (l, n) => shuffle(POOL.filter((x) => x.lvl === l)).slice(0, n), qs = [...pickN(1, 3), ...pickN(2, 3), ...pickN(3, 2)];
      let k = 0, right = 0; const missed = [], stage = h('div', {}), msg = line(), n = h('b', { text: `0/${qs.length}` }), sc = h('b', { text: '0' });
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'questions'), h('span', {}, sc, 'right')), stage, msg.el);
      const ask = () => {
        const it = qs[k], [sid] = it.at.split('/'), after = h('div', {}), order = shuffle(it.o.map((o, i) => [o, i]));
        const opts = order.map(([o, i]) => h('button', { type: 'button', class: 'opt', onclick: () => pick(i) }, rich(o)));
        stage.replaceChildren(h('p', { class: 'small', style: 'font-weight:600;color:var(--you)' }, `${['', 'Easy', 'Medium', 'Hard'][it.lvl]}${it.task ? ' · hands-on task' : ''}`), h('h3', { style: 'font-size:20px;margin:4px 0 12px' }, rich(it.q)), h('div', { class: 'opts' }, opts), after);
        msg.set('');
        function pick(i) {
          const good = i === it.a; if (good) right++; else { missed.push(it); shake(stage); }
          opts.forEach((b, j) => { b.disabled = true; const oi = order[j][1]; if (oi === it.a) b.classList.add('right'); else if (oi === i) b.classList.add('wrong'); });
          msg.set(good ? 'Right.' : 'Not quite.', good ? 'good' : 'bad');
          after.append(P(it.why, 'small'), h('p', { class: 'small' }, h('a', { href: `#${it.at}`, text: `Lesson: ${NAME[sid]} →` })));
          k++; n.textContent = `${k}/${qs.length}`; sc.textContent = right;
          after.append(h('div', { class: 'row', style: 'margin-top:12px' }, btn(k < qs.length ? 'Next question' : 'Get the decision', () => (k < qs.length ? ask() : done()), 'go')));
        }
      };
      const done = () => {
        const stamps = right >= 7 ? 3 : right >= 5 ? 2 : 1, verdict = ['', 'Keep practising', 'Second-round interview', 'Offer made'][stamps];
        stage.replaceChildren(missed.length ? h('div', { class: 'panel' }, h('h3', { text: 'Review these' }), h('ul', { class: 'stack' }, missed.map((m) => h('li', {}, rich(m.q.replace(/^Hands-on: /, '')), ' ', h('a', { href: `#${m.at}`, text: `(${NAME[m.at.split('/')[0]]})` }))))) : '');
        finish(stamps, `${verdict}: ${right} of ${qs.length}`, 'Good ML engineers answer with **what they measured and what it cost**. Play again for new questions.');
      };
      ask();
    } });
}

function tips() {
  const items = [
    ['Start with the constraint', '“The whole assistant had to run on a phone, offline.” Every later decision follows from that.'],
    ['Give the trade-off', '“Qwen 4B scored best but would write 5–8 tokens a second, so I chose Gemma 4 E2B: 92% on persona at 12.3 tokens a second.”'],
    ['Show the measurement', '“Startup was 15.2 s. I timed each part, cached the GPU programs and shipped the prompt state: 4.6 s.”'],
    ['Admit the weak spot', '“Vision is 96% overall, but honesty is 2 of 4, so that’s what I’d test next.”'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
