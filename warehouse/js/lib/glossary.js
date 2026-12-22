// Plain-language definitions. Any [[term]] in the text opens one of these.
export const GLOSSARY = {
  sql: ['SQL', 'Structured Query Language: the language for asking databases questions. You describe the answer you want; the database works out how to get it.'],
  database: ['Database', 'A program that stores tables, keeps them consistent, and answers questions about them very fast.'],
  postgres: ['PostgreSQL', 'A free, widely used database. Everyone calls it Postgres. This project runs on it.'],
  'data warehouse': ['Data warehouse', 'A database arranged for answering questions, rather than for running the shop.'],
  table: ['Table', 'A list with rules: every row is one thing, every column is one kind of fact about it.'],
  row: ['Row', 'One line in a table. In an orders table, one row is one order.'],
  column: ['Column', 'One kind of fact, the same for every row: a price, a date, a city.'],
  query: ['Query', 'A question written in SQL.'],
  csv: ['CSV', 'Comma-separated values: a table saved as plain text, one line per row.'],
  null: ['NULL', 'The database’s word for “unknown”. It is not zero and not empty text: nobody recorded a value.'],
  type: ['Type', 'What a column is allowed to hold: text, whole numbers, money, dates.'],
  transaction: ['Transaction', 'A group of steps that either all happen or none do. If something fails halfway, everything is undone.'],
  copy: ['COPY', 'The Postgres command that loads a whole file at once, instead of one row at a time.'],
  check: ['Check', 'A query that looks for rows breaking a rule. No rows back means everything is fine.'],
  duplicate: ['Duplicate', 'The same thing recorded twice, so it gets counted twice.'],
  median: ['Median', 'The middle value when you line everything up in order. One wild value can’t drag it far.'],
  average: ['Average', 'Add everything up and divide by how many there are. One wild value can drag it a long way.'],
  fact: ['Fact table', 'A table of events you can measure: orders, items sold, payments. It holds the numbers.'],
  dimension: ['Dimension table', 'A table that describes the who, what, where and when: customers, products, sellers, dates.'],
  'star schema': ['Star schema', 'Fact tables in the middle, dimension tables around them, joined by ids. Drawn out, it looks like a star.'],
  grain: ['Grain', 'What exactly one row stands for: one order, or one item in an order.'],
  join: ['Join', 'Matching rows from two tables that share an id.'],
  key: ['Key', 'An id column. A primary key names each row uniquely; a foreign key points at a row in another table.'],
  index: ['Index', 'A sorted lookup list, like the index at the back of a book, so the database can jump straight to a row.'],
  page: ['Page', 'An 8 KB block of a table, the smallest piece the database reads from storage.'],
  dbt: ['dbt', 'A tool that builds tables from SQL files in the right order, and tests them.'],
  model: ['dbt model', 'One SELECT statement saved in a file. dbt turns it into a table or view.'],
  dag: ['DAG', 'Directed acyclic graph: steps joined by arrows that never loop back. It fixes the build order.'],
  watermark: ['Watermark', 'A note of the last day that was fully loaded, so the next run knows where to start.'],
  upsert: ['Upsert', 'Update the row if it already exists, insert it if it doesn’t.'],
  idempotent: ['Idempotent', 'Safe to run twice: the second run changes nothing.'],
  view: ['View', 'A saved query that behaves like a table. People can read it without touching the tables behind it.'],
  role: ['Role', 'A named set of permissions in the database, like a staff badge.'],
  'row-level security': ['Row-level security', 'A rule inside the database that hides rows from people who shouldn’t see them.'],
  cohort: ['Cohort', 'A group of people who started in the same month, followed over time.'],
  correlation: ['Correlation', 'Two things that move together. It’s a clue about the cause, not proof.'],
};
export function wireGlossary() {
  const pop = document.getElementById('pop');
  const close = () => { pop.hidden = true; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.term');
    if (!b) return close();
    const [name, text] = GLOSSARY[b.dataset.term];
    const s = document.createElement('b'); s.textContent = name;
    pop.replaceChildren(s, text);
    pop.hidden = false;
    const r = b.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12)) + scrollX}px`;
    pop.style.top = `${r.bottom + 8 + scrollY}px`;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  addEventListener('hashchange', close);
}
