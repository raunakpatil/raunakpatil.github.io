// What the visitor has finished. Lives only in their own browser.
const KEY = 'pocket-learn-v1';      // all of raunakpatil.com shares one storage: this site's own key
const EMPTY = () => ({ seen: {}, stamps: {}, qa: {}, asked: {}, best: {} });
let mem = EMPTY();
try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode: keep it in memory */ }
const subs = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* ignore */ } subs.forEach((f) => f(mem)); };
export const progress = {
  get: () => mem,
  see(id) { mem.seen[id] = 1; save(); },
  stamp(id, n) { mem.stamps[id] = Math.max(mem.stamps[id] || 0, n); save(); },
  answer(key, right) { if (!(key in mem.qa)) { mem.qa[key] = right ? 1 : 0; save(); } },
  ask(key) { mem.asked[key] = 1; save(); },                 // the interview never asks the same thing twice
  scored(role, n) { mem.best[role] = Math.max(mem.best[role] || 0, n); save(); },
  reset() { mem = EMPTY(); save(); },
  onChange: (f) => subs.push(f),
};
