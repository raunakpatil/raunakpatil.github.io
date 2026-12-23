// Drawing: SD-Turbo through stable-diffusion.cpp on the phone's GPU (phase9.5-results.md, stage timings).
import { h, P, block, btn } from '../lib/ui.js';
import { game, line } from '../lib/game.js';
import { rounds, bars } from '../lib/rounds.js';

// measured stage times in seconds on the Pixel 9 Pro; text encoding varied 1.0–3.4 s (2 used here)
const STAGE = { gpu: { load: 2.0, text: 2.0, step: 12.3, decode: { big: 36.0, tiny: 2.04 } }, cpu: { load: 2.1, text: 2.8, step: 27.5, decode: { big: 272.1, tiny: null } } };
// whole-picture times that were measured directly
const MEASURED = { 'gpu-big-4': '85–90 s', 'gpu-tiny-4': '54.8 s', 'gpu-tiny-3': '43.2 s', 'cpu-big-4': 'about 387 s' };

export async function build(root) {
  root.append(h('section', { class: 'block' }, faster()));
  root.append(block('What happens in those 43 seconds', 'Each stage of one picture, measured on the phone’s GPU with Ronie’s settings.', stages()));
  root.append(h('section', { class: 'block' }, choose()));
  root.append(block('Why this matters in a real job', 'Generative models are slow. Making them usable is engineering.', work()));
}

function faster() {
  return game({ id: 'draw', title: 'Make the drawing faster', how: 'The first working setup took about 90 seconds a picture. **Change the settings to get under 45 seconds.** The stage times are real measurements from the phone.',
    start({ body, finish }) {
      const set = { chip: 'gpu', decode: 'big', steps: 4 }, msg = line(), out = h('div', {}), tries = { n: 0 };
      const pick = (k, opts) => h('div', { class: 'choice', style: 'margin:6px 0' }, h('b', { style: 'margin-right:8px', text: { chip: 'Run on', decode: 'Decoder', steps: 'Steps' }[k] }), opts.map(([v, t]) => { const b = btn(t, () => { set[k] = v; paint(); }, 'slim'); b.dataset.v = String(v); b.dataset.k = k; return b; }));
      const paint = () => {
        body.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(String(set[b.dataset.k]) === b.dataset.v)));
        const s = STAGE[set.chip], dec = s.decode[set.decode], key = `${set.chip}-${set.decode}-${set.steps}`;
        if (dec === null) { out.replaceChildren(P('The tiny decoder was never measured on the CPU. Try the GPU.', 'small muted')); return; }
        const rows = [['Load the model', s.load], ['Read your words', s.text], [`Clean up the noise, ${set.steps} steps × ${s.step} s`, s.step * set.steps], ['Decode into pixels', dec]], total = rows.reduce((a, r) => a + r[1], 0);
        out.replaceChildren(bars(rows.map(([t, v]) => [t, v / 300, `${v.toFixed(1)} s`]), 'var(--stay)'), P(`Total from the stages: **${Math.round(total)} s**${MEASURED[key] ? ` · measured as a whole: **${MEASURED[key]}**` : ' · this combination wasn’t timed as a whole'}`));
        tries.n++; if (total < 45 && !body.querySelector('.result')) { msg.set(`Under 45 s: about ${Math.round(total)} s.`, 'good'); finish(tries.n <= 5 ? 3 : tries.n <= 9 ? 2 : 1, `${Math.round(total)} seconds a picture`, 'Time each stage, then fix the biggest one you can. The **GPU** made every stage faster, a **tiny decoder** turned 36 s into 2 s, and **3 steps** instead of 4 saved 12 s. Ronie’s default is the last setup: about 43 s.'); }
      };
      body.append(pick('chip', [['cpu', 'CPU'], ['gpu', 'GPU']]), pick('decode', [['big', 'Standard'], ['tiny', 'Tiny (TAESD)']]), pick('steps', [[4, '4'], [3, '3']]), out, msg.el);
      paint(); tries.n = 0;
    } });
}

function stages() {
  return h('div', { class: 'panel', 'data-lesson': 'stages' }, bars([['Load the model (memory-mapped)', 2.0 / 37, '2.0 s'], ['Read your words (text encoder)', 3.2 / 37, '1.0–3.2 s'], ['Clean up the noise: 3 steps × 12.3 s', 36.9 / 37, '36.9 s', true], ['Decode with TAESD', 1.53 / 37, '1.5 s']], 'var(--stay)'),
    P('Peak memory: about **2.3 GB**. While a picture is drawn, the brain waits: a lock in the code lets only **one heavy GPU job** run at a time. Each picture gets a new random seed unless you ask for the same one.', 'small muted'));
}

// candidates from the Phase 9.5 decision guide
const CAND = [['SD-Turbo', '1.76 GB', '~0.49', 'Tested on the Pixel 9 Pro: ~43 s', '512 px'], ['SANA-Sprint 0.6B', '~3.3 GB', '0.74', 'Reported ~3.5 s on another phone’s NPU; not run in the app', '1024 px'], ['Nitro-E 0.3B', '~1.6 GB', '0.67', 'Reported fast on NPUs; not run in the app', '512 px']];
function choose() {
  const names = CAND.map((c) => c[0]), table = () => h('div', { class: 'panel', style: 'margin-top:10px' }, h('div', { class: 'stack small' }, CAND.map(([n, size, q, t, px]) => P(`**${n}**: ${size}, quality score ${q}, ${px}. ${t}.`))));
  const items = [
    { q: 'Which has the best quality score (GenEval)?', o: names, a: 1, show: table },
    { q: 'Which actually runs in the app on the Pixel 9 Pro today?', o: names, a: 0, show: table },
    { q: 'One version of the app showed SANA as “available”, but nothing downloaded it, so choosing it silently gave SD-Turbo. What’s the honest fix?', o: ['Leave it, nobody will notice', 'Mark it “coming later” until it really works', 'Rename SD-Turbo to SANA'], a: 1, why: 'That bug was found in review and fixed: SANA is now marked **coming later**. Never show a choice the app can’t really make.' },
  ];
  return rounds({ id: 'draw-2', title: 'Pick the drawing model', how: 'Three drawing models were compared. **Answer from the facts.** The numbers are from the project’s decision guide.', items,
    lesson: 'The best model on paper isn’t the one you ship. **SD-Turbo shipped because it runs, today, on this phone.** Better models wait until they’ve been run and measured.' });
}

function work() {
  const items = [
    ['Profile before optimising', 'The slow stage (decoding, 36 s) wasn’t the obvious one. Timing every stage found it.'],
    ['Share the hardware safely', 'Chat and drawing both need the GPU and gigabytes of memory, so a lock lets only one run at a time instead of crashing the phone.'],
    ['Be honest in the interface', 'A model listed as available must really be available. A review caught one that wasn’t.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
