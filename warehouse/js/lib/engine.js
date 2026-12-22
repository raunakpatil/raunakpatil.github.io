// A real SQL database (SQLite, compiled to WebAssembly) running in the visitor's browser
// on 1,500 real orders. Loaded only when a station needs it.
let ready;
export function engine(ctx) {
  return (ready ||= (async () => {
    const [lab] = await Promise.all([ctx.lab(), new Promise((ok, bad) => { const s = document.createElement('script'); s.src = 'vendor/sqljs/sql-wasm.js'; s.onload = ok; s.onerror = () => bad(new Error('SQL engine did not load')); document.head.append(s); })]);
    const SQL = await globalThis.initSqlJs({ locateFile: (f) => `vendor/sqljs/${f}` });
    const db = new SQL.Database();
    for (const [name, t] of Object.entries(lab)) {
      const type = (i) => { const v = t.rows.find((r) => r[i] != null)[i]; return typeof v !== 'number' ? 'TEXT' : t.rows.every((r) => Number.isInteger(r[i])) ? 'INTEGER' : 'REAL'; };
      db.run(`CREATE TABLE ${name} (${t.cols.map((c, i) => `${c} ${type(i)}`).join(', ')})`);
      db.run('BEGIN');
      const st = db.prepare(`INSERT INTO ${name} VALUES (${t.cols.map(() => '?').join(',')})`);
      t.rows.forEach((r) => st.run(r)); st.free();
      db.run('COMMIT');
    }
    db.run('PRAGMA query_only = ON');            // a stray DELETE can't empty the practice tables
    const run = (q) => { const t0 = performance.now(), r = db.exec(q).at(-1) || { columns: [], values: [] }; return { cols: r.columns, rows: r.values.map((x) => x.map((v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v))), ms: performance.now() - t0 }; };
    return { run, lab };
  })());
}
export function friendly(msg) {
  let m;
  if ((m = msg.match(/no such column: (.+)/))) return `There’s no column called “${m[1]}”. Check the spelling, or put quotes around text, like 'SP'.`;
  if ((m = msg.match(/no such table: (.+)/))) return `There’s no table called “${m[1]}”. You have orders, items, sellers, visits and reviews.`;
  if ((m = msg.match(/no such function: (.+)/))) return `There’s no function called “${m[1]}”. Maybe a typo? You know count, sum, avg, min and max.`;
  if (/incomplete input/.test(msg)) return 'The query stops too early. Something is missing at the end.';
  if ((m = msg.match(/near "(.+?)": syntax error/))) return `The database got lost at “${m[1]}”. SQL has a fixed order: SELECT, FROM, JOIN, WHERE, GROUP BY, ORDER BY, LIMIT.`;
  if (/readonly|query_only/.test(msg)) return 'These practice tables are read-only. Ask questions, don’t change data.';
  return msg;
}
