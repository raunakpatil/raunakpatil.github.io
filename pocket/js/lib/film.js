// One short film per station: watch it, or read what it says. The words follow the film, and a tap on them jumps there.
import { h, jump } from './ui.js';
export const FILMS = {
  start: ['Why your words leave your phone', 30], basics: ['How an AI writes', 30],
  choose: ['Choosing the brain', 28], fit: ['Fitting the brain in a phone', 24], wake: ['Waking up fast', 27], persona: ['Who Ronie is', 26], tools: ['How Ronie uses tools', 26], memory: ['How Ronie remembers', 26],
  web: ['Searching the web', 25], voice: ['Talking and listening', 24], eyes: ['How Ronie sees', 22], draw: ['How Ronie draws', 22], interview: ['The interview', 24],
};
const secs = (t) => { const [m, s] = t.split(':').slice(-2); return +m * 60 + +s; };
const cues = (text) => text.split(/\r?\n\r?\n/).slice(1).map((b) => { const [t, ...say] = b.trim().split(/\r?\n/), [a, z] = (t || '').split(' --> '); return z && { a: secs(a), z: secs(z), say: say.join(' ') }; }).filter(Boolean);

export function film(id) {
  if (!FILMS[id]) return '';
  const [name, len] = FILMS[id], src = (x) => new URL(`film/${id}.${x}`, document.baseURI).href;
  const v = h('video', { playsinline: true, preload: 'none', poster: src('jpg'), width: 1280, height: 720, 'aria-label': `Film: ${name}, ${len} seconds, with captions` },
    h('source', { src: src('mp4'), type: 'video/mp4' }), h('track', { kind: 'captions', src: src('vtt'), srclang: 'en', label: 'English', default: true }));
  const play = h('button', { type: 'button', class: 'film-play', onclick: () => start() }, h('i', { 'aria-hidden': 'true' }), h('span', {}, h('b', { text: 'Watch' }), `${len} seconds`));
  const say = h('ol', { class: 'film-say' }), read = h('details', { class: 'film-read' }, h('summary', { text: 'Read it instead' }), say);
  const box = h('div', { class: 'film-box' }, v, play), root = h('section', { class: 'film', 'aria-label': `Film: ${name}` }, box, read);
  const start = (at) => { play.remove(); v.controls = true; if (at != null) { const to = () => { v.currentTime = at; }; v.readyState ? to() : v.addEventListener('loadedmetadata', to, { once: true }); } v.play().catch(() => {}); v.focus({ preventScroll: true }); };
  let list = null, on = -1;
  const words = async () => { if (list) return; list = []; try { const r = await fetch(src('vtt')); if (!r.ok) throw new Error(r.status); list = cues(await r.text()); say.replaceChildren(...list.map((c) => h('li', {}, h('button', { type: 'button', onclick: () => { start(c.a); if (box.getBoundingClientRect().top < 60) jump(root); } }, c.say)))); } catch (e) { list = null; say.replaceChildren(h('li', { text: 'The words didn’t load. Try again in a moment.' })); console.warn('film words', e); } };
  if (matchMedia('(min-width: 941px)').matches) read.open = true;
  const seen = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && read.open) { words(); seen.disconnect(); } }, { rootMargin: '300px' }); seen.observe(root);
  read.addEventListener('toggle', () => { if (read.open) words(); });
  v.addEventListener('timeupdate', () => { if (!list) return; const i = list.findIndex((c) => v.currentTime >= c.a - 0.05 && v.currentTime < c.z); if (i === on) return; on = i; [...say.children].forEach((li, j) => li.classList.toggle('on', j === i)); const li = say.children[i]; if (li && say.scrollHeight > say.clientHeight) say.scrollTo({ top: li.offsetTop - say.clientHeight / 2 + li.clientHeight / 2, behavior: 'smooth' }); });
  v.addEventListener('play', () => { play.remove(); v.controls = true; words(); });
  v.addEventListener('ended', () => { [...say.children].forEach((li) => li.classList.remove('on')); on = -1; });
  v.addEventListener('error', () => { console.warn('film', id); }, true);
  addEventListener('hashchange', function away() { v.pause(); if (!root.isConnected) removeEventListener('hashchange', away); });
  return root;
}
