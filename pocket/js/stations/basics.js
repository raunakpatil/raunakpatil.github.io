// The basics: tokens, next-token prediction and temperature, all with real output from Ronie's brain file.
import { h, P, block, btn, fmt, shuffle } from '../lib/ui.js';
import { game, line, shake } from '../lib/game.js';

const COLS = ['#2de2ff', '#8b5cff', '#ff3bd4', '#3dff9a', '#ffb547'];
const show = (t) => t.replace(/\n/g, '⏎').replace(/^ /, '·');      // a leading space is part of the token: make it visible

export async function build(root, ctx) {
  const d = await ctx.data();
  root.append(h('section', { class: 'block' }, cutGame(d)));
  root.append(block('Real tokens, from Ronie’s brain', 'The [[tokenizer]] has a fixed list of 262,144 pieces. Common words are one piece; rare words, names and other alphabets are built from several. A dot `·` at the start means the piece includes the space before the word.', examples(d)));
  root.append(h('section', { class: 'block' }, beModel(d)));
  root.append(h('section', { class: 'block' }, dial(d)));
  root.append(block('Why this matters in a real job', 'These three ideas come up in every AI project, on a phone or in the cloud.', work(d)));
}

// ---- game 1: cut the sentence where the tokenizer does ----
function cutGame(d) {
  const toks = d.tokens.message.map((t) => t[1]), stop = toks.findIndex((t, i) => t === '?' && i > 5), use = toks.slice(0, stop + 1);
  const text = use.join(''), real = new Set(); let at = 0; use.slice(0, -1).forEach((t) => { at += t.length; real.add(at); });
  return game({ id: 'basics', title: 'Cut it into tokens', how: `The tokenizer cuts our message into pieces before the brain sees it. **Tap between the letters** to cut where you think it does, then check. Hint: it isn’t always between words.`,
    start({ body, finish }) {
      const cuts = new Set(), line1 = h('div', { class: 'cutline' }), msg = line(), n = h('b', { text: '0' });
      [...text].forEach((ch, i) => {
        if (i > 0) { const c = h('button', { type: 'button', class: 'cut', 'aria-pressed': 'false', 'aria-label': `Cut before letter ${i + 1}`, onclick: () => { if (line1.classList.contains('shown')) return; cuts.has(i) ? cuts.delete(i) : cuts.add(i); c.setAttribute('aria-pressed', String(cuts.has(i))); n.textContent = cuts.size + 1; } }); c.dataset.at = i; line1.append(c); }
        line1.append(h('span', { text: ch === ' ' ? '\u00a0' : ch }));
      });
      const check = btn('Check my cuts', () => {
        check.disabled = true; line1.classList.add('shown');
        let hit = 0, extra = 0; line1.querySelectorAll('.cut').forEach((c) => { const i = +c.dataset.at, mine = cuts.has(i), is = real.has(i); c.classList.toggle('real', mine && is); c.classList.toggle('miss', !mine && is); c.classList.toggle('extra', mine && !is); if (mine && is) hit++; if (mine && !is) extra++; });
        const score = hit / (real.size + extra);
        msg.set(`${hit} of ${real.size} real cuts found, ${extra} extra.`, score >= 0.55 ? 'good' : 'bad');
        const got = h('div', { class: 'toks', style: 'margin-top:14px' }, use.map((t, i) => h('span', { class: `tok${t.startsWith(' ') ? ' sp' : ''}`, style: `--c:${COLS[i % 5]}` }, t.trim() || t)));
        body.append(h('p', { class: 'small muted', style: 'margin-top:14px', text: 'The real pieces:' }), got);
        finish(score >= 0.8 ? 3 : score >= 0.55 ? 2 : 1, `${use.length} tokens, not ${text.split(' ').length} words`, '“Priya” became `P` + `riya`, and “Priya’s” four pieces, while `Saturday` is one. The tokenizer keeps **common pieces whole** and builds rare ones from parts. Green lines are cuts you found, amber ones you missed, red ones aren’t real cuts.');
      }, 'go');
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'pieces so far'), h('span', {}, h('b', { text: String(use.length) }), 'real pieces')), line1, h('div', { class: 'row', style: 'margin-top:14px' }, check), msg.el);
    } });
}

function examples(d) {
  const notes = { vegetarian: 'common: one piece', Saturday: 'common: one piece', 'paneer tikka': 'less common: four pieces', unbelievably: 'long and rare: four pieces', Ronie: 'a name it rarely saw: two pieces', 'नमस्ते': 'Hindi: one piece', '🍕 pizza': 'an emoji is a piece too', '2026-11-14': 'every digit is its own piece' };
  return h('div', { class: 'panel', 'data-lesson': 'tokens' }, h('div', { class: 'stack' }, Object.entries(d.tokens.examples).map(([w, t]) => h('div', { class: 'row', style: 'gap:8px 14px' },
    h('code', { style: 'min-width:140px;font-size:15px', text: w }), h('div', { class: 'toks' }, t.map(([id, p], i) => h('span', { class: `tok${p.startsWith(' ') ? ' sp' : ''}`, style: `--c:${COLS[i % 5]}`, title: `token number ${id}` }, p.trim() || p, h('small', { text: String(id) })))),
    h('span', { class: 'small muted', text: notes[w] || '' })))),
    P(`The small grey number is each token’s **ID** in the brain’s list. The brain never sees letters, only these numbers. Ronie’s instructions alone are **${fmt.int(d.tokens.system_tokens)} tokens** long.`, 'small'));
}

// ---- game 2: be the model ----
function beModel(d) {
  const steps = d.next.steps;
  return game({ id: 'basics-2', title: 'Be the model', how: `We asked Ronie’s brain: **“${d.next.ask}”** At every step it gave each possible next token a score. Here are its top five, mixed up. **Guess its favourite.** Then the bars show the real scores.`,
    start({ body, finish }) {
      let k = 0, right = 0; const sofar = h('div', { class: 'sofar', 'aria-live': 'polite' }), alts = h('div', { class: 'alts' }), msg = line(), n = h('b', { text: `0/${steps.length}` }), sc = h('b', { text: '0' });
      const text = []; const paint = () => { sofar.replaceChildren(...text.map((t) => h('span', { class: 'm', text: t })), h('i', { 'aria-hidden': 'true' })); };
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'tokens'), h('span', {}, sc, 'favourites guessed')), sofar, alts, msg.el);
      const ask = () => {
        const s = steps[k], top = s.alts.slice(0, 5), best = top[0][0];
        const buttons = shuffle(top).map(([t, p]) => { const fill = h('span', { class: 'fill', style: 'width:0' }); const b = h('button', { type: 'button', class: 'alt', onclick: () => pick(t) }, fill, h('span', { class: 't', text: t === '<turn|>' ? '(end of reply)' : show(t) }), h('span', { class: 'pr', text: '?' })); b.p = p; b.t = t; b.fill = fill; return b; });
        alts.replaceChildren(...buttons);
        function pick(t) {
          buttons.forEach((b) => { b.disabled = true; b.fill.style.width = `${Math.max(1, b.p * 100)}%`; b.lastChild.textContent = `${(b.p * 100).toFixed(b.p < 0.01 ? 1 : 0)}%`; if (b.t === best) b.classList.add('right'); else if (b.t === t) b.classList.add('wrong'); });
          const good = t === best; if (good) right++; else shake(alts);
          msg.set(good ? `Yes, ${(top[0][1] * 100).toFixed(0)}% for “${show(best)}”.` : `Its favourite was “${show(best)}” at ${(top[0][1] * 100).toFixed(0)}%.`, good ? 'good' : 'bad');
          if (best !== '<turn|>') text.push(best); k++; paint(); n.textContent = `${k}/${steps.length}`; sc.textContent = right;
          setTimeout(() => (k < steps.length ? ask() : finish(right >= steps.length - 4 ? 3 : right >= steps.length / 2 ? 2 : 1, `${right} of ${steps.length} favourites guessed`, 'That is the whole trick: **score every possible next token, pick one, repeat.** Sometimes the favourite is almost certain (`at` after “stared intently”: 100%), sometimes it’s a close race (`determined` 39% against `cat` 32%). Nothing plans the sentence ahead.')), 1500);
        }
      };
      paint(); ask();
    } });
}

// ---- game 3: the temperature dial ----
function dial(d) {
  const S = d.temperature.samples, temps = Object.keys(S), junk = (s) => /[^\x00-\x7F’‘“”–—…é]/.test(s) || /unused/.test(s);
  const JOBS = [
    ['Ronie’s tests must give the same answer every run, so a failure can be repeated and fixed.', ['0']],
    ['You want lots of different names to choose from.', ['0.7', '1.0', '1']],
    ['Which is the lowest setting where some answers already fall apart?', ['1.6']],
  ];
  return game({ id: 'basics-3', title: 'Turn the temperature dial', how: `We asked the brain **“${d.temperature.ask}”** six times at each setting. **Turn the dial and roll** to see its real answers. Then pick the right setting for three jobs.`,
    start({ body, finish }) {
      const out = h('output', { text: '0' }), slider = h('input', { type: 'range', min: 0, max: temps.length - 1, step: 1, value: 0, 'aria-label': 'Temperature' });
      const rolls = h('div', { class: 'rolls', 'aria-live': 'polite' }), seen = new Set(), msg = line(), q = h('div', { style: 'margin-top:22px' }); let j = 0, right = 0;
      slider.addEventListener('input', () => { out.textContent = temps[slider.value]; });
      const roll = btn('Roll 6 times', () => { const t = temps[slider.value]; seen.add(t); rolls.replaceChildren(...S[t].map((s, i) => { const r = h('div', { class: `roll${junk(s) ? ' junk' : ''}`, style: `animation-delay:${i * 90}ms` }, h('small', { text: `temperature ${t} · roll ${i + 1}` }), s || '(empty)'); return r; })); if (seen.size >= 2 && !q.childElementCount) ask(); }, 'go');
      body.append(h('div', { class: 'dial' }, h('span', { class: 'muted', text: 'calm' }), slider, h('span', { class: 'muted', text: 'wild' })), h('div', { class: 'row', style: 'margin-top:10px' }, h('span', {}, 'Temperature ', out), roll), rolls, q, msg.el,
        P('These rolls used the raw dice, with no safety limits, to show the effect clearly. The app uses temperature 1.0 and keeps only the 64 likeliest tokens at each step, so a rare garbage token can’t win.', 'small muted'));
      function ask() {
        const [text, ok] = JOBS[j];
        q.replaceChildren(h('h3', { style: 'font-size:20px', text: `Job ${j + 1} of 3. ${text}` }), h('div', { class: 'choice' }, temps.map((t) => btn(`${t}`, (e) => {
          q.querySelectorAll('.btn').forEach((b) => { b.disabled = true; }); const good = ok.includes(t); if (good) right++; e.currentTarget.setAttribute('aria-pressed', 'true');
          msg.set(good ? 'Right.' : `Not quite: ${ok[0]} fits best.`, good ? 'good' : 'bad'); j++;
          setTimeout(() => (j < 3 ? ask() : finish(right === 3 ? 3 : right === 2 ? 2 : 1, `${right} of 3 jobs set right`, '**Temperature 0** always picks the favourite: perfect for tests, dull for ideas. **Around 1** gives variety that still makes sense. **Too high**, and unlikely tokens win, and the text turns into noise.')), 1200);
        }, 'slim'))));
      }
    } });
}

function work(d) {
  const items = [
    ['Tokens are the unit of everything', `Cloud AI is billed per token, and every model can only see so many at once. Ronie’s phone gives it room for **${fmt.int(d.speed.context)} tokens**, and his instructions already use **${fmt.int(d.tokens.system_tokens)}** of them, so every word in them has to earn its place.`],
    ['Speed is counted in tokens per second', `Ronie writes about **${d.speed.tok_s} tokens a second** on a Pixel 9 Pro, and the first word appears in **${d.speed.first_word_s[0]}–${d.speed.first_word_s[1]} s**. Engineers measure both, because people notice waiting before the first word most.`],
    ['Temperature is about trust', 'Tests run at 0 so a failure can be repeated. Chat runs warmer so Ronie doesn’t sound like a robot. Picking that number is a real decision with a real trade-off.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
