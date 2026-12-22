// Small sounds for the games, made with Tone.js. Off until you ask for them, and Tone only loads then.
import { h } from './ui.js';
const KEY = 'warehouse-sound'; let on = false, T = null, kit = null, loading = null, last = 0;
try { on = localStorage.getItem(KEY) === '1'; } catch { /* private window */ }
const load = () => (loading ||= new Promise((ok, no) => { const s = h('script', { src: new URL('vendor/tone/Tone.js', document.baseURI).href }); s.onload = ok; s.onerror = () => { loading = null; no(new Error('Tone.js didn’t load')); }; document.head.append(s); }).then(() => {
  T = window.Tone; const room = new T.Reverb({ decay: 1.6, wet: 0.22 }).toDestination(), out = new T.Limiter(-6).connect(room);
  kit = { bell: new T.PolySynth(T.FMSynth, { harmonicity: 3, modulationIndex: 4, envelope: { attack: 0.002, decay: 0.32, sustain: 0, release: 0.4 }, modulationEnvelope: { attack: 0.002, decay: 0.16, sustain: 0, release: 0.1 }, volume: -13 }).connect(out), wood: new T.MembraneSynth({ pitchDecay: 0.012, octaves: 2.4, envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.05 }, volume: -17 }).connect(out), soft: new T.PolySynth(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.2, sustain: 0, release: 0.2 }, volume: -15 }).connect(out) };
}));
const LIFT = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6']; let run = 0;
const PLAY = {
  tap: (t) => kit.wood.triggerAttackRelease('G3', 0.05, t),
  good: (t) => { const i = Math.min(run++, 4); kit.bell.triggerAttackRelease(LIFT[i], 0.2, t); kit.bell.triggerAttackRelease(LIFT[i + 1], 0.25, t + 0.09); },
  bad: (t) => { run = 0; kit.soft.triggerAttackRelease('E3', 0.14, t); kit.soft.triggerAttackRelease('C3', 0.22, t + 0.13); },
  win: (t, n = 3) => { run = 0; ['C5', 'E5', 'G5', 'C6'].slice(0, n + 1).forEach((k, i) => kit.bell.triggerAttackRelease(k, 0.3, t + i * 0.11)); kit.soft.triggerAttackRelease(['C4', 'E4', 'G4'], 0.9, t + (n + 1) * 0.11); },
};
export async function play(name, arg) {
  if (!on) return;
  try { if (!T) await load(); await T.start(); const t = Math.max(T.now(), last + 0.012); last = t; PLAY[name](t, arg); } catch (e) { console.warn('sound', e); }
}
const drawing = (yes) => `<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.4L12 18.5v-13L7.4 9.5z" fill="currentColor"/>${yes ? '<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.6 7.6 0 0 1 0 10.8"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}</svg>`;
export function toggle() {
  const b = h('button', { type: 'button', class: 'sound', onclick: () => { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* fine */ } show(); play('win', 1); } });
  const show = () => { b.innerHTML = drawing(on) + '<span></span>'; b.lastChild.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Game sounds are on' : 'Game sounds are off'); };
  show(); return b;
}
addEventListener('click', (e) => { if (on && e.target.closest?.('.game button, .game .card, .opt')) play('tap'); }, { passive: true });
