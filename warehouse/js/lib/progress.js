// What the visitor has finished. Lives only in their own browser.
const KEY = 'warehouse-explorer-v2';
let mem = { seen: {}, stamps: {}, qa: {} };
try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode: keep it in memory */ }
const subs = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* ignore */ } subs.forEach((f) => f(mem)); };
export const progress = {
  get: () => mem,
  see(id) { mem.seen[id] = 1; save(); },
  stamp(id, n) { mem.stamps[id] = Math.max(mem.stamps[id] || 0, n); save(); },
  answer(key, right) { if (!(key in mem.qa)) { mem.qa[key] = right ? 1 : 0; save(); } },
  reset() { mem = { seen: {}, stamps: {}, qa: {} }; save(); },
  onChange: (f) => subs.push(f),
};
