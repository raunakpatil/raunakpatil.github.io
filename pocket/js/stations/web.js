// Web search: the web_search tool (STATUS.md, Phase 8): DuckDuckGo, 3 pages, 4 passages, citations, scrubbing.
import { h, P, block, btn } from '../lib/ui.js';
import { game, line } from '../lib/game.js';
import { rounds, bars } from '../lib/rounds.js';

export async function build(root) {
  root.append(h('section', { class: 'block' }, when()));
  root.append(block('What one search does', 'Every step runs on the phone except fetching pages. A search takes about 2–4 seconds.', steps()));
  root.append(h('section', { class: 'block' }, scrub()));
  root.append(block('Why this matters in a real job', 'Grounding answers in sources is how AI products stay current and checkable.', work()));
}

function when() {
  const o = ['Search the web', 'Answer without searching'];
  const items = [
    { q: '“Who won the most recent F1 race?”', o, a: 0, why: 'Real phone test: Ronie searched and answered **Norris, São Paulo**, citing [1]. The brain alone can’t know a race that happened after it was made.' },
    { q: '“How long do I boil an egg?”', o, a: 1, why: 'Real phone test: answered **directly, no tool**. It doesn’t change, so the brain already knows.' },
    { q: '“What’s the RBI repo rate right now?”', o, a: 0, why: 'Real phone test: **5.50%**, citing [3]. “Right now” is the clue: rates change.' },
    { q: '“Set a timer for 10 minutes.”', o, a: 1, why: 'That’s a phone tool (`set_timer`), not a question about the world.' },
    { q: '“Good biryani in Bangalore?”', o, a: 0, why: 'Real phone test: it searched and found 5 real places. But only one had a citation, a known weak spot: list items partly came from the brain’s own memory.' },
  ];
  return rounds({ id: 'web', title: 'Search or not?', how: 'Ronie’s rule: **search for anything current or uncertain**, answer from the sources, cite them, and say so when they don’t cover it. Decide for each question. Most of these were real tests on the phone.', items,
    lesson: 'Searching costs a few seconds and sends your words out, so **only search when the brain can’t know**. In the tool tests, everyday chat questions never triggered a search.' });
}

function steps() {
  return h('div', { class: 'panel', 'data-lesson': 'pipeline' }, h('ol', { class: 'stack' }, [
    'Remove personal details from the question (see the game below).',
    'Ask DuckDuckGo (no account, no key). If that fails, ask Wikipedia.',
    'Read the top **3 pages** at the same time: HTTPS only, up to 1.5 MB each, menus and scripts stripped.',
    'Cut them into passages of about **500 characters**.',
    'The memory model picks the **4 most relevant** passages, at most 2 per site.',
    'The brain answers from those, citing them as **[1]**, **[2]**. The card says “Sends data to duckduckgo.com + the sites below”.',
  ].map((t) => h('li', {}, P(t)))), P('In the tool tests, search and grounded-answer cases scored **95% (79 of 83)**. Turning on offline mode blocks search completely.', 'small muted'));
}

// a made-up search for this game; the kinds of details removed are the app's
const Q = [['Find', 0], [' a cardiologist near', 0], [' 14 MG Road, Pune', 1], [' who takes my insurance', 0], [' 4021 7788 3310', 1], [' and email the list to', 0], [' arjun.k@example.com', 1], [' or text', 0], [' +91 98765 43210', 1]];
function scrub() {
  return game({ id: 'web-2', title: 'Scrub the search', how: 'Before a search leaves the phone, Ronie removes your name, emails, phone numbers, long ID numbers and street addresses. **Tap every part that should be removed**, then send. (This search is made up for the game.)',
    start({ body, finish }) {
      const msg = line(), on = new Set();
      const parts = Q.map(([t, bad], i) => h('button', { type: 'button', class: 'tok', style: 'cursor:pointer;margin:3px', 'aria-pressed': 'false', onclick: (e) => { if (sent) return; on.has(i) ? on.delete(i) : on.add(i); e.currentTarget.setAttribute('aria-pressed', String(on.has(i))); e.currentTarget.style.textDecoration = on.has(i) ? 'line-through' : ''; e.currentTarget.style.opacity = on.has(i) ? '.5' : ''; } }, t.trim()));
      let sent = false;
      const send = btn('Send the search', () => {
        sent = true; send.disabled = true; let hit = 0, miss = 0, extra = 0;
        Q.forEach(([, bad], i) => { if (bad && on.has(i)) hit++; else if (bad) miss++; else if (on.has(i)) extra++; parts[i].style.borderColor = bad ? (on.has(i) ? 'var(--stay)' : 'var(--bad)') : on.has(i) ? 'var(--leave)' : ''; });
        msg.set(miss ? `${miss} personal detail${miss > 1 ? 's' : ''} would have left the phone.` : extra ? 'All personal details removed, but you also cut words the search needs.' : 'Clean: the search still works and says nothing about you.', miss ? 'bad' : 'good');
        body.append(P(`What leaves the phone: **“${Q.filter(([, bad]) => !bad).map(([t]) => t.trim()).join(' ')}”**`, 'small'));
        finish(!miss && !extra ? 3 : !miss ? 2 : 1, `${hit} of 4 personal details removed`, 'Send the **question, not the person**. Ronie scrubs details in code before any query leaves, lists every search in the Activity log, and blocks search entirely in offline mode.');
      }, 'go');
      body.append(h('div', { class: 'panel', style: 'line-height:2.4' }, parts), h('div', { class: 'row', style: 'margin-top:12px' }, send), msg.el);
    } });
}

function work() {
  const items = [
    ['Cite or it didn’t happen', 'Numbered sources let people check an answer. The weak spot found in testing (a list with only one citation) is now a known follow-up: check every sentence against the sources.'],
    ['Small context, careful choice', 'The brain can’t read three whole web pages. Choosing the best 4 passages is retrieval again, with the same memory model.'],
    ['Be honest about data', 'The one feature that sends data out says so on the card, scrubs personal details and logs every request.'],
  ];
  void bars;
  return h('div', { class: 'two', style: 'grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))' }, items.map(([t, x]) => h('div', { class: 'panel' }, h('h3', { text: t }), P(x))));
}
