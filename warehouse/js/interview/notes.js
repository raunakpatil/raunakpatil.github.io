// The interview corner: what an interviewer may ask about each step, and a strong answer using this project's own numbers.
// Everything the final interview asks is taught by one of these cards, by a move in games/gym.js, or by a game.
import { h, P, rich, btn, H2, calm } from '../lib/ui.js';

export const NOTES = {
  sql: [
    ['order-of-work', 'In which order does a database run a query?', 'FROM and JOIN first, then WHERE, GROUP BY, HAVING, SELECT, ORDER BY, and LIMIT last. It explains a lot: WHERE can’t use a count, because nothing is counted yet, and LIMIT cuts the list only after it’s sorted.'],
    ['pick-clause', 'Someone asks you a question in plain words. Where do you start?', '“Only” becomes WHERE. “For each” becomes GROUP BY. “Top five” becomes ORDER BY with LIMIT. “From another list” becomes JOIN. I say that translation out loud before I type.'],
  ],
  load: [
    ['raw', 'Why load everything as plain text first?', 'Because one bad value would stop a load that expects dates and numbers. As text, all 1,550,922 lines get in, and I convert them in the next step, where I can see what’s wrong. That’s called ELT: extract, load, then transform.'],
    ['txn', 'What does ACID mean?', '**Atomic**: all or nothing. **Consistent**: the rules still hold. **Isolated**: nobody sees half-finished work. **Durable**: once saved, it survives a power cut. My nine files load in one [[transaction]], so if file seven fails, nothing of files one to six stays behind either.'],
    ['copy-why', 'Why is COPY faster than a million INSERTs?', 'Each INSERT is a separate message to the database, with its own overhead. [[COPY]] opens one stream and sends the whole file through it.'],
  ],
  check: [
    ['silent', 'Which mistake worries you most?', 'The silent one. An error stops you. A wrong total looks just like a right one. That’s why I count rows and add up the money before and after every step, and compare.'],
    ['dupes', 'How do you find duplicates?', 'Group by what should be unique and keep the groups with more than one row: `GROUP BY review_id HAVING count(*) > 1`. In this data, 789 review ids turned out to be used on several orders.'],
    ['persons', 'How many customers does the shop have?', '99,441 customer ids, but only 96,096 people. The shop makes a new `customer_id` for every order. The person is `customer_unique_id`. Use the wrong one and nobody ever comes back.'],
  ],
  clean: [
    ['outlier', 'Average or median?', 'The [[median]] when one wild value could spoil the result, like a parcel that took 200 days or a GPS point in the sea. The [[average]] when every value should count, like money, because it adds back up to the total.'],
    ['keepraw', 'Why not fix the original data?', 'Because a fix can be wrong. The raw tables never change, and every fix is SQL that reads raw and writes a clean copy. If a rule was a mistake, I change the rule and run it again.'],
    ['dedupe', 'An order has two reviews. Which one do you keep?', 'The latest answer. Number them with ROW_NUMBER, `PARTITION BY order_id ORDER BY answered DESC`, and keep number 1. I also write down the rule, because it’s a choice.'],
  ],
  model: [
    ['grain', 'What’s the first question to ask about a table?', '“What does one row stand for?” That’s its [[grain]]. In `fact_orders` it’s one order. In `fact_order_items` it’s one item in an order. In `dim_customer` it’s one person.'],
    ['factdim', 'Fact or dimension?', 'If you’d add it up or average it, it’s a [[fact]]: price, freight, days to deliver. If you’d group or filter by it, it belongs in a [[dimension]]: city, category, weekday.'],
    ['fanout', 'A total suddenly doubles after a join. What happened?', 'A fan-out. Two items joined to two payments of the same order make four rows, so the money counts twice. I add each side up to one row per order first, and then join. Here it would have invented R$ 723,000.'],
    ['keys', 'Primary, foreign, surrogate: what are these keys?', 'A primary key names each row, once. A foreign key points at a row in another table. A surrogate key is a plain number the warehouse makes itself, so it still works when the shop changes its ids.'],
    ['star', 'Why a star, and not one giant table?', 'A town is written once in `dim_customer`, not on every sale. Fix it in one place and every report is right. And everybody joins the same way: from the fact, one step out.'],
  ],
  ask: [
    ['cause', 'Do late parcels cause bad reviews?', 'They go together very strongly: 4.29 stars on time, 2.27 when late. That’s a [[correlation]]. To prove the cause, I’d change the promised date for half the customers, chosen at random, and compare.'],
    ['avgavg', 'Can you take the average of two averages?', 'Only if the groups are the same size. Late orders average 2.27 and on-time ones 4.29, but the shop’s average isn’t 3.28. Only 7% are late, so it’s about 4.15. Go back to the rows, or weigh each group by its size.'],
    ['cohort', 'How do you measure if customers come back?', 'With a [[cohort]]: everybody who first bought in the same month. Then count how many of them buy again one month later, two months later. Here it’s about 5 in 1,000 after one month.'],
  ],
  speed: [
    ['explain', 'A query is slow. What do you do first?', 'I look before I change anything: `EXPLAIN ANALYZE` shows the plan and the time. If it reads the whole table for a few rows, an [[index]] may help. Then I measure again.'],
    ['composite', 'How do you choose the columns of an index?', 'First the column you look up with `=`, then the one you sort by. For “one customer’s orders, newest first” that’s `(customer_key, purchased_at)`. The rows come out already sorted. That took it from 2,116 pages to 4.'],
    ['writecost', 'Why not index every column?', 'Every new row has to be added to every index. Loading 112,650 rows took 57 ms with no indexes and 528 ms with four. And when a query needs most of the table, the database ignores the index anyway.'],
    ['matview', 'What’s a materialized view?', 'A saved **answer**. A normal [[view]] is a saved question, worked out again each time. My seller report went from 211 ms to 0.16 ms. The price: it’s only as fresh as its last refresh.'],
    ['partition', 'When would you split a table into partitions?', 'When it’s huge and people nearly always ask by date. One drawer per month: a question about March opens one drawer and skips the rest. Throwing away an old month is instant too.'],
  ],
  dbt: [
    ['ref', 'What does dbt do for you?', 'I write each table as one SELECT in its own file. Where a file reads another table, I write `ref()`. From those, dbt works out the build order, builds everything, and tests it.'],
    ['dag', 'One table changes. What has to be rebuilt?', 'Everything downstream of it: the tables that read it, and the ones that read those. Nothing upstream. That map is a [[DAG]]: arrows that never go round in a circle.'],
    ['tests', 'How do you test data?', 'With queries that look for broken rules: ids must be unique, never NULL, and must exist in the table they point to. This project runs 88 after every build. A failed test stops bad numbers before anybody sees them.'],
  ],
  daily: [
    ['watermark', 'The nightly job crashes. How does it know where to continue?', 'It keeps a [[watermark]]: the last day that was fully loaded. It’s saved in the same transaction as that day’s rows, so the two can never disagree. After a crash, start with the day after the watermark.'],
    ['upsert', 'New orders and changed orders arrive together. How do you load them?', 'With an [[upsert]]: `INSERT … ON CONFLICT DO UPDATE`. If the order number is new, add the row. If it’s already there, update it. Nothing is counted twice.'],
    ['idem', 'What happens if the same day is loaded twice?', 'Nothing, and that’s on purpose. The job is [[idempotent]]: the second run adds 0 rows and changes 0. So when something goes wrong, you can simply run it again.'],
    ['scd2', 'A seller moves to another state. What happens to last year’s sales?', 'They stay where they were. I keep one row per version of the seller, with `valid_from` and `valid_to`. A sale joins to the version that was valid on its date. It’s called a slowly changing dimension, type 2.'],
  ],
  lock: [
    ['least', 'Who gets access to what?', 'Only what the job needs, called least privilege. Analysts read the report [[view|views]], and nothing behind them. The nightly job may write. Give the rights to a [[role]], not to each person.'],
    ['rls', 'One table, 3,095 sellers. How does each see only their own rows?', '[[Row-level security]]: a rule on the table itself, `seller_id = current seller`. The database adds it to every query, so a bug in the app can’t leak a rival’s sales.'],
    ['failclosed', 'What should happen when something is misconfigured?', 'The door stays shut. If the app forgets to say which seller is asking, the answer is 0 rows, not everybody’s. That’s called failing closed, and there’s a test for it.'],
  ],
  answer: [
    ['talk', '“Tell me about a project you’ve built.”', 'Problem, what I did, result, in that order: “A shop had nine messy files and wanted to know what late parcels cost. I built a tested warehouse in PostgreSQL. It showed late orders get two stars fewer, so I recommended safer delivery dates.” Tools come last.'],
    ['hard', '“What was the hardest problem?”', 'Pick one bug, and tell how you found it, fixed it, and made sure it can’t return. “Re-running an old night undid 278 orders. A test caught it. Now a load may only change rows that no later day has changed.”'],
    ['scale', '“What if there were a hundred times more data?”', 'Don’t name ten tools. Say what would break first: “The full rebuild. So I’d load only what changed each night, split the big fact table by month, and store the heavy reports. Then I’d measure again.”'],
    ['dontknow', '“How would you do X?”, and you’ve never done X.', 'Say so, then reason: “I haven’t used that yet. I’d start by reading its plan, try it on a small copy, and compare it with the old result.” Guessing with confidence is what fails people.'],
  ],
};

export function corner(id) {
  const list = NOTES[id]; if (!list) return null;
  return h('section', { class: 'block corner' }, H2('Interview corner'), P('Say your answer out loud first. Then turn the card and compare.'),
    h('div', { class: 'notes' }, list.map(([key, q, a]) => {
      const ans = h('div', { class: 'note-a', role: 'status' }), turn = btn('Show a strong answer', () => open(), 'slim');
      const card = h('article', { class: 'note', 'data-lesson': key }, h('h3', { text: q }), ans, turn);
      const open = () => { if (card.classList.contains('open')) return; card.classList.add('open'); ans.replaceChildren(h('p', {}, rich(a))); turn.remove(); if (!calm()) ans.animate([{ opacity: 0, transform: 'rotateX(-70deg)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,1.35,.35,1)' }); };
      card.addEventListener('lesson', open);
      return card;
    })));
}
