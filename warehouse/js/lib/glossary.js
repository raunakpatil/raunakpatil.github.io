// Plain-language definitions. Any [[term]] in the text opens one of these.
export const GLOSSARY = {
  sql: ['SQL', 'Structured Query Language: the language for asking databases questions. You describe the answer you want; the database works out how to get it.', 'Like ordering in a restaurant: you say what you want, not how to cook it.'],
  database: ['Database', 'A program that stores tables, keeps them consistent, and answers questions about them very fast.', 'Like a very fast librarian who never loses a book.'],
  postgres: ['PostgreSQL', 'A free, widely used database. Everyone calls it Postgres. This project runs on it.'],
  'data warehouse': ['Data warehouse', 'A database arranged for answering questions, rather than for running the shop.', 'Like a real warehouse: everything arrives, is checked, and gets its own shelf.'],
  table: ['Table', 'A list with rules: every row is one thing, every column is one kind of fact about it.', 'Like a sheet of squared paper with rules.'],
  row: ['Row', 'One line in a table. In an orders table, one row is one order.', 'Like one card in a card box.'],
  column: ['Column', 'One kind of fact, the same for every row: a price, a date, a city.', 'Like one question on a form that everybody filled in.'],
  query: ['Query', 'A question written in SQL.', 'Like a question on a slip of paper.'],
  csv: ['CSV', 'Comma-separated values: a table saved as plain text, one line per row.', 'Like a shopping list with commas instead of new lines.'],
  null: ['NULL', 'The database’s word for “unknown”. It is not zero and not empty text: nobody recorded a value.', 'Like a question left blank on a form.'],
  type: ['Type', 'What a column is allowed to hold: text, whole numbers, money, dates.'],
  transaction: ['Transaction', 'A group of steps that either all happen or none do. If something fails halfway, everything is undone.', 'Like a bank transfer: the money leaves one account and reaches the other, or nothing happens at all.'],
  copy: ['COPY', 'The Postgres command that loads a whole file at once, instead of one row at a time.', 'Like unloading a truck with a forklift instead of by hand.'],
  check: ['Check', 'A query that looks for rows breaking a rule. No rows back means everything is fine.', 'Like a smoke alarm: silence is good news.'],
  duplicate: ['Duplicate', 'The same thing recorded twice, so it gets counted twice.', 'Like getting the same bill twice.'],
  median: ['Median', 'The middle value when you line everything up in order. One wild value can’t drag it far.', 'Like the person in the middle when a class lines up by height.'],
  average: ['Average', 'Add everything up and divide by how many there are. One wild value can drag it a long way.', 'Like splitting a restaurant bill equally.'],
  fact: ['Fact table', 'A table of events you can measure: orders, items sold, payments. It holds the numbers.', 'Like the numbers on a till receipt.'],
  dimension: ['Dimension table', 'A table that describes the who, what, where and when: customers, products, sellers, dates.', 'Like the labels on the shelves.'],
  'star schema': ['Star schema', 'Fact tables in the middle, dimension tables around them, joined by ids. Drawn out, it looks like a star.', 'Like a town square with streets leading off it.'],
  grain: ['Grain', 'What exactly one row stands for: one order, or one item in an order.', 'Like asking “one what?” before you start counting.'],
  join: ['Join', 'Matching rows from two tables that share an id.', 'Like matching a coat to its owner by the ticket number.'],
  key: ['Key', 'An id column. A primary key names each row uniquely; a foreign key points at a row in another table.', 'Like the number on a cloakroom ticket.'],
  index: ['Index', 'A sorted lookup list, like the index at the back of a book, so the database can jump straight to a row.', 'Like the index at the back of a book.'],
  page: ['Page', 'An 8 KB block of a table, the smallest piece the database reads from storage.', 'Like one page of a book: you can’t open half of it.'],
  dbt: ['dbt', 'A tool that builds tables from SQL files in the right order, and tests them.', 'Like a cook who reads all your recipes and knows which to start first.'],
  model: ['dbt model', 'One SELECT statement saved in a file. dbt turns it into a table or view.', 'Like one recipe card.'],
  dag: ['DAG', 'Directed acyclic graph: steps joined by arrows that never loop back. It fixes the build order.', 'Like getting dressed: socks before shoes, and never in a circle.'],
  watermark: ['Watermark', 'A note of the last day that was fully loaded, so the next run knows where to start.', 'Like a bookmark.'],
  upsert: ['Upsert', 'Update the row if it already exists, insert it if it doesn’t.', 'Like an address book: change the entry if the person is in it, add them if not.'],
  idempotent: ['Idempotent', 'Safe to run twice: the second run changes nothing.', 'Like pressing the button for a lift twice.'],
  view: ['View', 'A saved query that behaves like a table. People can read it without touching the tables behind it.', 'Like a shop window: you can look, but you can’t walk into the stockroom.'],
  role: ['Role', 'A named set of permissions in the database, like a staff badge.', 'Like a staff badge.'],
  'row-level security': ['Row-level security', 'A rule inside the database that hides rows from people who shouldn’t see them.', 'Like a bank: everybody uses the same one, but you only see your own account.'],
  cohort: ['Cohort', 'A group of people who started in the same month, followed over time.', 'Like a school class, followed from year to year.'],
  correlation: ['Correlation', 'Two things that move together. It’s a clue about the cause, not proof.', 'Like ice cream and sunburn: they come together, but one doesn’t cause the other.'],
};
export function wireGlossary() {
  const pop = document.getElementById('pop');
  const close = () => { pop.hidden = true; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.term');
    if (!b) return close();
    const [name, text, like] = GLOSSARY[b.dataset.term];
    const s = document.createElement('b'); s.textContent = name;
    pop.replaceChildren(s, text);
    if (like) { const l = document.createElement('i'); l.textContent = like; pop.append(l); }
    pop.hidden = false;
    const r = b.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 12)) + scrollX}px`;
    // In a row of new words, open below the whole row so the other words stay tappable
    const row = b.closest('.words');
    pop.style.top = `${(row ? row.getBoundingClientRect().bottom : r.bottom) + 8 + scrollY}px`;
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  addEventListener('hashchange', close);
}
