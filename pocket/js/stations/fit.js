// Fit it in a phone: quantization (real number types from the GGUF file) and CPU vs GPU (phase1-results.md).
import { h, P, block, fmt } from '../lib/ui.js';
import { rounds, bars } from '../lib/rounds.js';

// bits per number for each storage type in llama.cpp (blocks include their scale factors)
const BITS = { Q4_K: 4.5, Q5_K: 5.5, Q6_K: 6.5625, F32: 32, BF16: 16 };
const gb = (b) => `${(b / 1e9).toFixed(2)} GB`;

export async function build(root, ctx) {
  const d = await ctx.data(), b = d.brain;
  root.append(h('section', { class: 'block' }, squeeze(b)));
  root.append(block('Play with the bits', 'Drag to store every number with the same number of bits and watch the file size. The real file mixes several kinds.', slider(b)));
  root.append(h('section', { class: 'block' }, chip()));
  root.append(block('Three settings that mattered on the phone', 'Small settings, measured one by one on the Pixel 9 Pro.', settings(b)));
  root.append(block('Why this matters in a real job', 'Most AI products run on hardware someone else chose. Making a model fit is everyday work.', work()));
}

function squeeze(b) {
  const n = b.params, mix = b.kinds.map(([k, c]) => [k, c, (c * BITS[k]) / 8]), total = mix.reduce((a, x) => a + x[2], 0);
  const items = [
    { q: `The brain has **${fmt.int(n)}** numbers. Stored at **16 bits** (2 bytes) each, how big is the file?`, o: ['2.3 GB', '4.6 GB', '9.3 GB'], a: 2, why: `${fmt.int(n)} × 2 bytes = **${gb(n * 2)}**. Too big to ship comfortably in a phone app.` },
    { q: 'At **8 bits** (1 byte) each?', o: ['2.3 GB', '4.6 GB', '9.3 GB'], a: 1, why: `Half the bits, half the size: **${gb(n)}**.` },
    { q: 'At **4 bits** each?', o: ['1.2 GB', '2.3 GB', '4.6 GB'], a: 1, why: `**${gb(n / 2)}**. Smaller still, but going too low starts to damage the answers.` },
    { q: 'The real file mixes five kinds of numbers (below). About how big is it?', o: ['2.3 GB', '3.1 GB', '4.6 GB'], a: 1,
      show: () => h('div', { class: 'panel', style: 'margin-top:10px' }, h('div', { class: 'stack small' }, mix.map(([k, c]) => h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { class: 'mono', text: k }), h('span', { text: `${fmt.int(c)} numbers × ${BITS[k]} bits` }))))),
      reveal: () => bars(mix.map(([k, , by]) => [k, by / total, gb(by), k === 'Q5_K']), 'var(--gpu)'),
      why: `Adding them up gives **${gb(total)}**; the real file is **${gb(b.bytes)}** (the rest is names and settings). That’s about **${((b.bytes * 8) / n).toFixed(1)} bits a number** on average.` },
    { q: 'Why does the file keep about 28 million numbers at full 32 bits?', o: ['By mistake', 'They’re few but sensitive, so precision there is cheap', 'The GPU needs it'], a: 1,
      why: 'Those are mostly small scaling tables (like `output_norm.weight`) that every token passes through. Keeping them exact costs only about **0.11 GB**.' },
  ];
  return rounds({ id: 'fit', title: 'Squeeze the brain', how: 'Work out how big the brain file is at different precisions. You only need to multiply. These are the **real numbers** from Ronie’s brain file.', items,
    lesson: '**Size = how many numbers × bits per number.** Ronie’s brain mixes 4.5- to 6.6-bit types for most numbers and keeps the sensitive few at full precision: 9.3 GB became 3.1 GB.' });
}

function slider(b) {
  const out = h('b', { text: '' }), size = h('div', { class: 'bigline' }), fill = h('span', { class: 'fill' }), s = h('input', { type: 'range', min: 2, max: 16, step: 0.5, value: 16, 'aria-label': 'Bits per number' });
  const paint = () => { const v = +s.value, by = (b.params * v) / 8; out.textContent = `${v} bits`; size.replaceChildren(h('b', { text: gb(by) }), ` for ${fmt.int(b.params)} numbers`); fill.style.width = `${(by / (b.params * 2)) * 100}%`; };
  s.addEventListener('input', paint); paint();
  return h('div', { class: 'panel', 'data-lesson': 'quantization' }, h('div', { class: 'dial' }, h('span', { class: 'muted', text: 'small' }), s, h('span', { class: 'muted', text: 'precise' })), h('p', {}, 'Every number stored in ', out), size,
    h('div', { class: 'alts bars' }, h('div', { class: 'alt shown' }, fill, h('span', { class: 't', text: 'file size' }), h('span', { class: 'pr', text: '' }))),
    P(`The real file: **${gb(b.bytes)}**, about ${((b.bytes * 8) / b.params).toFixed(1)} bits a number. In the phone tests a 4-bit model was also **faster** than the 8-bit version of itself (Qwen 0.8B: 18.7 vs 15.7 tokens a second), because each token means reading the whole file from memory.`, 'small muted'));
}

function chip() {
  const items = [
    { q: 'Ronie chats for ten minutes and the phone is warm.', o: ['CPU', 'GPU'], a: 1, why: 'Within about a minute the CPU’s big core drops from **3.1 to about 2.1 GHz**. The GPU’s speed barely moved: **± 0.01 tokens a second**.' },
    { q: 'A tiny 0.8B model on a cool phone. You want the single fastest reply.', o: ['CPU', 'GPU'], a: 0, why: 'From cold, the CPU with ARM’s KleidiAI maths library wrote **35.9** tokens a second against the GPU’s **24.9**. It just doesn’t stay that fast.' },
    { q: 'The phone is charging on a wireless charger.', o: ['CPU', 'GPU'], a: 1, why: 'The charger’s heat capped the CPU at **45%** of its clock. Ronie’s tip: avoid wireless charging during heavy use.' },
    { q: 'The phone’s GPU doesn’t support Vulkan.', o: ['CPU', 'GPU'], a: 0, why: 'Then the GPU can’t run the brain at all. Ronie falls back to the CPU with KleidiAI, which is how the smaller tiers run.' },
    { q: 'Gemma 4 E2B writes a long reply.', o: ['CPU', 'GPU'], a: 1, why: 'Gemma wrote **12.3** tokens a second on the GPU and **11.6** on the CPU from cold, and only the GPU keeps its speed. So the Full tier runs on the GPU.' },
  ];
  return rounds({ id: 'fit-2', title: 'CPU or GPU?', how: 'The phone has two chips that can run the brain. **Pick the better one** for each situation. Every answer comes from speed tests on the Pixel 9 Pro.', items,
    lesson: '**Heat is the real limit on a phone, not peak speed.** The CPU wins a sprint and loses the marathon. Ronie’s brain runs on the GPU because it stays steady.' });
}

function settings(b) {
  const items = [
    ['Pin the work to the big cores', 'Left to Android, a background run varied between **3 and 20 tokens a second**. Pinning 4 threads to the 4 fast cores made it steady.'],
    ['Set the context size', `Gemma can read up to ${fmt.int(b.context)} tokens, but reserving that much memory is slow. The app asks for **8,192**. Qwen’s default of 262,144 made it take 7.9 s just to load.`],
    ['Build for this exact chip', 'A build tuned for the Tensor G4’s instructions read prompts **3× faster** than a generic one, and ARM’s KleidiAI library added another **1.5–2×** on the CPU.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}

function work() {
  const items = [
    ['Quantization is a standard tool', 'Shipping a smaller, faster model is normal practice, on phones, laptops and in the cloud. Knowing what it costs in quality, and measuring it, is the skill.'],
    ['Measure where it runs', 'Peak speed on a cool phone is not what users get. Ronie’s numbers were taken on the real phone, including after it warmed up.'],
    ['Memory bandwidth sets the pace', 'On phones the limit is usually how fast numbers can be read from memory, not how fast the chip does maths. That’s why a smaller file can be a faster one.'],
  ];
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
