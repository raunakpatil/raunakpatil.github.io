// "Check yourself" questions, one block per chapter.
import { $$, h } from './lib/ui.js';

const QUIZZES = {
  load: [{
    q: 'Why does the raw layer store every column as TEXT?',
    options: [
      'Text takes less disk space than dates and numbers',
      'So one bad value ("N/A" in a date column) can never make the load fail',
      'Postgres can only COPY text columns',
    ],
    answer: 1,
    why: 'The raw layer\'s only job is to capture the file exactly. Types are enforced later, in staging, where bad values are found and fixed on purpose.',
  }],
  quality: [{
    q: 'A data-quality check in this project is a SQL query that returns…',
    options: ['A single TRUE / FALSE value', 'The rows that BREAK the rule', 'A percentage score from 0 to 100'],
    answer: 1,
    why: 'Zero rows back means the check passes. Returning the bad rows also gives you an example to investigate, and it\'s exactly how dbt tests work.',
  }, {
    q: 'Which column identifies a real person in the Olist data?',
    options: ['customer_id', 'customer_unique_id', 'customer_zip_code_prefix'],
    answer: 1,
    why: 'customer_id is created for every order: 99,441 ids, but only 96,096 people. Counting customer_id would make the repeat-purchase rate look like 0%.',
  }],
  clean: [{
    q: 'Why use the MEDIAN of the GPS points for each zip, not the average?',
    options: ['It is faster to compute', 'One wrong point (e.g. in the ocean) barely moves a median but drags an average far away', 'Postgres has no AVG for coordinates'],
    answer: 1,
    why: 'The median is "robust": a single outlier, like the São Paulo zip plotted in the Canary Islands, can\'t pull it away.',
  }],
  model: [{
    q: 'An order can contain items from several sellers. Where does seller_key belong?',
    options: ['On fact_orders (one row per order)', 'On fact_order_items (one row per item line)', 'On dim_customer'],
    answer: 1,
    why: 'Seller is a property of each item line, not of the order. Putting it on the order would force you to pick one seller or duplicate rows, and both break the totals.',
  }],
  analyse: [{
    q: 'What hurts review scores the most?',
    options: ['Slow delivery, even when it arrives by the promised date', 'Arriving AFTER the promised date', 'Expensive freight'],
    answer: 1,
    why: 'Orders delivered early or on time average about 4.2–4.3★ no matter how slow they were. Late orders average 2.27★. The promise is what matters.',
  }],
  speed: [{
    q: 'Postgres automatically creates an index for…',
    options: ['Every column used in a WHERE clause', 'PRIMARY KEY and UNIQUE constraints, but not foreign keys', 'Foreign keys only'],
    answer: 1,
    why: 'customer_key on fact_orders is a foreign key, and it had no index until we added one. Every index also slows down writes (9× on a bulk load here), so add them for known queries only.',
  }],
  dbt: [{
    q: 'How does dbt know the order in which to build models?',
    options: ['From the numbers in the file names', 'From the ref() and source() calls inside each model', 'You list the order in dbt_project.yml'],
    answer: 1,
    why: 'Each ref() is an edge in a dependency graph (a DAG). dbt sorts the graph and builds every model after the ones it depends on.',
  }],
  pipelines: [{
    q: 'What makes re-running a finished day harmless in the incremental pipeline?',
    options: ['It deletes the day first', 'Upserts only change rows whose values differ, and never overwrite a row a LATER day already changed', 'It skips days older than a week'],
    answer: 1,
    why: 'IS DISTINCT FROM skips no-op updates, and the "last_changed_on <= day" guard stops older days from winding data back in time. Re-running gives 0 inserted, 0 updated.',
  }],
  secure: [{
    q: 'The analyst role can read analytics.v_monthly_kpis but not the warehouse table under it. How?',
    options: ['The view copies the data', 'A view runs with its OWNER\'s privileges, so the analyst never touches the table directly', 'Postgres ignores permissions on views'],
    answer: 1,
    why: 'Views are a security layer: they expose exactly the columns and rows chosen. (You can opt into the caller\'s privileges with security_invoker.)',
  }],
};

export function renderQuizzes() {
  $$('.quiz').forEach((box) => {
    const set = QUIZZES[box.dataset.quiz];
    if (!set) return;
    box.replaceChildren(h('div', { class: 'label', text: 'Check yourself' }));
    set.forEach((item) => {
      const why = h('div', { class: 'why', hidden: true });
      const opts = item.options.map((text, i) => h('button', {
        class: 'opt', text,
        onclick: () => {
          opts.forEach((b, j) => b.classList.toggle('right', j === item.answer));
          if (i !== item.answer) opts[i].classList.add('wrong');
          why.textContent = (i === item.answer ? '✓ Right. ' : '✗ Not quite. ') + item.why;
          why.hidden = false;
        },
      }));
      box.append(h('div', { class: 'q', text: item.q }), h('div', { class: 'opts' }, opts), why);
    });
  });
}
