// Ronie's natural voice (Paradee TTS), running in a background thread so speaking never stutters the 3D scene.
// Text → phonemes (eSpeak) → Paradee's spelling of them → one small model on the processor → 24 kHz audio.
// Messages: { id, type: 'load', model, config } → { id, ok }
//           { id, type: 'speak', text, voice, speed } → { id, ok, audio, rate }
import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs';
import { phonemize as espeak } from 'https://cdn.jsdelivr.net/npm/phonemizer@1.2.1/dist/phonemizer.min.js';

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
ort.env.wasm.numThreads = 1;   // it's many times faster than speech on one

const MAX = 510;   // phonemes the model reads in one go
let session = null, config = null;

/* ---- text clean-up and phonemes: adapted from kokoro-js (hexgrad/kokoro, Apache 2.0) ---- */
function year(m) {
  if (m.includes('.')) return m;
  if (m.includes(':')) {
    const [h, min] = m.split(':').map(Number);
    return min === 0 ? `${h} o'clock` : min < 10 ? `${h} oh ${min}` : `${h} ${min}`;
  }
  const y = parseInt(m.slice(0, 4), 10);
  if (y < 1100 || y % 1000 < 10) return m;
  const left = m.slice(0, 2), right = parseInt(m.slice(2, 4), 10), s = m.endsWith('s') ? 's' : '';
  if (y % 1000 >= 100) {
    if (right === 0) return `${left} hundred${s}`;
    if (right < 10) return `${left} oh ${right}${s}`;
  }
  return `${left} ${right}${s}`;
}
function money(m) {
  const unit = m[0] === '$' ? 'dollar' : 'pound', n = m.slice(1);
  if (isNaN(Number(n))) return `${n} ${unit}s`;
  if (!n.includes('.')) return `${n} ${unit}${n === '1' ? '' : 's'}`;
  const [a, b] = n.split('.'), c = parseInt(b.padEnd(2, '0'), 10);
  return `${a} ${unit}${a === '1' ? '' : 's'} and ${c} ${m[0] === '$' ? (c === 1 ? 'cent' : 'cents') : (c === 1 ? 'penny' : 'pence')}`;
}
const clean = (t) => t
  .replace(/[‘’]/g, "'").replace(/[«»“”]/g, '"')
  .replace(/\s+/g, ' ')
  .replace(/\bD[Rr]\.(?= [A-Z])/g, 'Doctor').replace(/\bMr\./g, 'Mister').replace(/\bMs\./g, 'Miss').replace(/\bMrs\./g, 'Mrs')
  .replace(/\betc\.(?! [A-Z])/gi, 'etc')
  .replace(/\d*\.\d+|\b\d{4}s?\b|(?<!:)\b(?:[1-9]|1[0-2]):[0-5]\d\b(?!:)/g, year)
  .replace(/(?<=\d),(?=\d)/g, '')
  .replace(/[$£]\d+(?:\.\d+)?(?: hundred| thousand| (?:[bm]|tr)illion)*\b/gi, money)
  .replace(/\d*\.\d+/g, (m) => { const [a, b] = m.split('.'); return `${a} point ${b.split('').join(' ')}`; })
  .replace(/(?<=\d)-(?=\d)/g, ' to ')
  .replace(/(?<=[A-Z])\.(?=[A-Z])/gi, '-')
  .trim();

const PUNCT = /(\s*[;:,.!?—…"()]+\s*)+/g;   // eSpeak drops punctuation, and the voice needs it for its pauses and tone
async function phonemes(text) {
  const t = clean(text);
  let out = '', prev = 0;
  const say = async (s) => (s.trim() ? (await espeak(s, 'en-us')).join(' ') : '');
  for (const m of t.matchAll(PUNCT)) { out += await say(t.slice(prev, m.index)) + m[0]; prev = m.index + m[0].length; }
  out += await say(t.slice(prev));
  return toMisaki(out
    .replace(/(?<=[a-zɹː])(?=hˈʌndɹɪd)/g, ' ')
    .replace(/ z(?=[;:,.!?—…" ]|$)/g, 'z')
    .replace(/(?<=nˈaɪn)ti(?!ː)/g, 'di')).trim();
}

/* ---- eSpeak's spelling → misaki's, the only one Paradee learned: from paradee's web/misaki.js (Apache 2.0) ----
   (without it he mumbles: about 31% of words are misheard, against 2 to 3%) */
const E2M = [['ʔˌn̩', 'ʔn'], ['ʔn̩', 'ʔn'], ['aɪ', 'I'], ['aʊ', 'W'], ['dʒ', 'ʤ'], ['eɪ', 'A'], ['e', 'A'], ['tʃ', 'ʧ'], ['ɔɪ', 'Y'],
  ['ʲo', 'jo'], ['ʲə', 'jə'], ['ʲ', ''], ['ɚ', 'əɹ'], ['r', 'ɹ'], ['x', 'k'], ['ç', 'k'], ['ɬ', 'l'], ['\u0303', '']];
function toMisaki(ps) {
  for (const [a, b] of E2M) ps = ps.split(a).join(b);
  return ps.replace(/(\S)\u0329/gu, 'ᵊ$1').replace(/\u0329/g, '')
    .replace(/əl(?=[\s;:,.!?—…"“”()]|$)/gu, 'ᵊl')
    .replace(/ɐ(?![\s;:,.!?—…"“”()]|$)/gu, 'ə')
    .split('oʊ').join('O').split('ɜːɹ').join('ɜɹ').split('ɜː').join('ɜɹ').split('ɪə').join('iə').split('ː').join('')
    .split('o').join('ɔ').split('ɾ').join('T').split('ʔ').join('t');
}

async function speak({ text, voice, speed }) {
  let ps = [...await phonemes(text)].filter((c) => c in config.vocab).join('');
  const parts = [];
  while (ps) {
    let cut = ps.length;
    if (cut > MAX) { cut = ps.lastIndexOf(' ', MAX); if (cut <= 0) cut = MAX; }
    const ids = [0, ...[...ps.slice(0, cut)].map((c) => config.vocab[c]), 0];
    ps = ps.slice(cut).trimStart();
    const { waveform } = await session.run({
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
      speed: new ort.Tensor('float32', Float32Array.of(speed), [1]),
      voice: new ort.Tensor('int64', BigInt64Array.of(BigInt(config.voices.indexOf(voice))), [1]),
    });
    parts.push(waveform.data);
  }
  const audio = new Float32Array(parts.reduce((n, p) => n + p.length, 0) || 1);
  let at = 0;
  for (const p of parts) { audio.set(p, at); at += p.length; }
  return audio;
}

let queue = Promise.resolve();   // one thing at a time: the model can't run twice at once
self.onmessage = ({ data }) => { queue = queue.then(() => handle(data)); };
async function handle(data) {
  const { id, type } = data;
  try {
    if (type === 'load') {
      const [cfg, model] = await Promise.all([data.config, data.model].map(async (u) => {
        const r = await fetch(u);
        if (!r.ok) throw new Error(`${r.status} ${u}`);
        return u === data.config ? r.json() : r.arrayBuffer();
      }));
      config = cfg;
      session = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
      self.postMessage({ id, ok: true });
    } else if (type === 'speak') {
      if (!session) throw new Error('voice not loaded');
      const audio = await speak(data);
      self.postMessage({ id, ok: true, audio, rate: config.sample_rate }, [audio.buffer]);
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message || err) });
  }
}
