// The problem: every word you type into a cloud AI leaves your phone. Ronie's brain is a file on the phone instead.
import { h, P, block, btn, fmt, shuffle, jump } from '../lib/ui.js';
import { reveal } from '../lib/motion.js';
import { game, line } from '../lib/game.js';
import { dots } from '../lib/dots.js';
import { GUIDE } from '../content.js';

export async function build(root, ctx) {
  const d = await ctx.data();
  const title = h('h1', {}, 'Every word you type to an AI ', h('span', { class: 'glow-text', text: 'leaves your phone.' }));
  const hero = h('div', { class: 'hero' },
    h('div', { class: 'stack' },
      h('div', { class: 'kicker' }, dots('01', { color: '#3dff9a' }), 'the problem'),
      title, h('p', { class: 'ask', text: 'Unless the AI lives inside the phone.' }),
      P('Most AI chat apps send what you type to a company’s computers, called the [[cloud]]. The answer is worked out there and sent back. That needs the internet, usually an account, and it means somebody else has your words.'),
      P('**The project: Ronie Pocket**, a personal assistant whose whole brain is a file on the phone. He chats, talks, remembers you, reads photos and draws pictures, in flight mode, and nothing you say leaves the phone. This site shows you how that works, step by step.'),
      h('div', { class: 'row' }, btn('Start: open the phone', () => jump(document.getElementById('data')), 'go big'), h('a', { class: 'btn big', href: '#basics', text: 'Skip to the basics' })),
      P('You don’t need to know anything yet. Short films and small games teach you as you go, and your progress is saved in this browser.', 'small muted')),
    hero3d(d));
  root.append(hero); reveal(title);

  root.append(h('section', { class: 'block' }, h('h2', { text: 'Follow one message all the way' }),
    P('At every station you’ll see what happens to **one real message**. It started a little earlier, when you told Ronie a fact about your sister. Now you write this:'),
    h('div', { class: 'two', style: 'margin-top:20px' },
      h('div', { class: 'panel chat' },
        h('div', { class: 'msg you' }, h('small', { text: 'earlier' }), `My sister Priya is vegetarian.`),
        h('div', { class: 'msg you' }, h('small', { text: 'today' }), GUIDE.message),
        h('div', { class: 'msg' }, h('small', { text: 'Ronie · reminder set' }), `Reminder: ${d.guide.call?.args.text || 'start cooking'}, Saturday 6:00 pm`),
        h('div', { class: 'msg' }, h('small', { text: 'Ronie' }), d.guide.reply.replace(/\*\s+/g, '• '))),
      h('div', { class: 'stack' },
        P('**That answer is real.** It came from the same brain file the phone runs, given the app’s exact instructions, on a PC. The message itself was written for this site.'),
        P('Look at what Ronie had to do: **remember** that Priya is vegetarian, **use a tool** to set a reminder at the right time, and **write** a short list. By the last station you’ll know how each of those works, and why it all fits in your pocket.'),
        P('Our message has a **green** tag wherever it appears.', 'small muted')))));

  const data = block('This is what’s on the phone', `Besides the app itself, Ronie is eight files, about **${fmt.gb(d.files.reduce((a, f) => a + f.bytes, 0))}** in all. These are the real files with their real sizes. **Tap one to see what it does.**`, explorer(d)); data.id = 'data';
  root.append(data);
  root.append(h('section', { class: 'block' }, whichFile(d)));
  root.append(h('section', { class: 'block' }, flight()));
  root.append(block('Cloud or phone: the honest trade', 'Running the AI on the phone isn’t free. You give some things up to get others. This whole project is about getting the good side without too much of the bad.', trade(d)));
  root.append(block('Your route', 'Twelve stations, one job each, then a practice interview. Every station has a short film, games, pictures and three quick questions.', route(ctx.stations)));
}

// ---- the 3D phone: send our message to a cloud app or to Ronie, with flight mode on or off ----
function hero3d(d) {
  const box = h('div', { class: 'pocket' }, h('div', { class: 'hint', text: 'Drag to turn the phone' }));
  const out = h('div', { class: 'trip', 'aria-live': 'polite' }, h('div', {}, h('b', { text: '–' }), 'where it went'), h('div', {}, h('b', { text: '–' }), 'who could read it'), h('div', {}, h('b', { text: '–' }), 'in flight mode'));
  let app = 'ronie', flight = false, scene = null;
  const apps = [['Ronie Pocket', 'ronie'], ['A cloud app', 'cloud']].map(([t, k]) => btn(t, () => { app = k; apps.forEach((b) => b.setAttribute('aria-pressed', String(b === apps[k === 'ronie' ? 0 : 1]))); scene?.set(app, flight); }, 'slim'));
  apps[0].setAttribute('aria-pressed', 'true');
  const fl = btn('✈ Flight mode: off', () => { flight = !flight; fl.textContent = `✈ Flight mode: ${flight ? 'on' : 'off'}`; fl.setAttribute('aria-pressed', String(flight)); scene?.set(app, flight); }, 'slim'); fl.setAttribute('aria-pressed', 'false');
  const send = btn('Send our message', async () => {
    if (!scene) return; send.disabled = true;
    const r = await scene.send(); send.disabled = false;
    const cells = out.querySelectorAll('b'), set = (i, t, cls) => { cells[i].textContent = t; cells[i].parentElement.className = cls; };
    if (r === 'stay') { set(0, 'nowhere', 'stay'); set(1, 'only you', 'stay'); set(2, 'still works', 'stay'); }
    if (r === 'leave') { set(0, 'to a server', 'leave'); set(1, 'the company', 'leave'); set(2, 'wouldn’t work', 'leave'); }
    if (r === 'blocked') { set(0, 'nowhere', 'leave'); set(1, '–', ''); set(2, 'no answer', 'leave'); }
  }, 'go');
  const reply = `Reminder set for 6 pm. Try: Paneer Tikka Masala with naan, Vegetable Biryani, Palak Paneer with roti.`;
  import('../scenes/pocket.js').then((m) => { scene = m.pocket(box, { message: GUIDE.message, reply, fact: GUIDE.fact }); }).catch((e) => { console.error('pocket', e); box.replaceChildren(P('The 3D phone didn’t load on this device. Everything else on the page works.')); });
  const wrap = h('div', { class: 'show' }, box, h('div', { class: 'modes' }, apps, fl, send), out, h('p', { class: 'cap', text: 'Try each app with flight mode off, then on. Ronie’s answer is shortened from his real one.' }));
  reveal(wrap);
  return wrap;
}

// ---- the eight files, and a look inside the brain ----
function explorer(d) {
  const big = Math.max(...d.files.map((f) => f.bytes)), note = h('div', { class: 'panel', style: 'margin-top:14px' });
  const show = (f) => {
    note.replaceChildren(h('h3', { text: f.name }), P(`**${fmt.gb(f.bytes)}** · ${f.from}. This file is ${f.what}.`));
    if (f.job === 'think') note.append(inside(d.brain));
    if (f.name.startsWith('FULL-')) note.append(h('div', { class: 'inside' }, P(`It holds Ronie’s instructions, **${fmt.int(d.prompt_chars)} characters** of them, already read by the brain once on a PC. This is how they start (the brain reads the odd \`<|turn>\` marks as “a new part starts here”):`), h('pre', { class: 'raw', text: d.prompt_head + '\n…' })));
  };
  const tiles = d.files.map((f) => h('button', { type: 'button', class: 'pfile', 'aria-pressed': 'false', onclick: (e) => { tiles.forEach((t) => t.setAttribute('aria-pressed', String(t === e.currentTarget))); show(f); } },
    h('b', { text: f.name }), h('span', { text: f.from }), h('span', { class: 'size', text: fmt.gb(f.bytes) }), h('div', { class: 'meter' }, h('i', { style: `width:${Math.max(1.5, 100 * Math.sqrt(f.bytes / big))}%` }))));
  tiles[0].setAttribute('aria-pressed', 'true'); show(d.files[0]);
  return h('div', {}, h('div', { class: 'pfiles files' }, tiles), note, P('Bars are scaled by square root, so the small files still show. The brain is by far the biggest.', 'small muted'));
}
function inside(b) {
  const total = b.kinds.reduce((a, k) => a + k[1], 0), col = { Q5_K: '#8b5cff', Q4_K: '#c44bff', Q6_K: '#ff3bd4', F32: '#2de2ff', BF16: '#3dff9a' };
  const name = { Q5_K: '5-bit', Q4_K: '4-bit', Q6_K: '6-bit', F32: '32-bit', BF16: '16-bit' };
  return h('div', { class: 'inside' },
    P('**Look inside the brain file.** It starts with a short description of itself, then the numbers. These figures are read from the real file:'),
    h('div', { class: 'facts' }, [[`numbers (weights)`, `${(b.params / 1e9).toFixed(1)} billion`], ['layers to pass through', b.layers], ['different tokens it knows', fmt.int(b.vocab)], ['named blocks of numbers', b.tensors], ['numbers per token, side by side', fmt.int(b.width)]].map(([k, v]) => h('div', {}, h('b', { text: String(v) }), k))),
    P('**How each number is stored.** Most are squeezed into 4, 5 or 6 bits instead of the usual 16 or 32. That squeezing is why 4.6 billion numbers fit in 3.1 GB. Station 4 shows how.', 'small'),
    h('div', { class: 'blend', role: 'img', 'aria-label': b.kinds.map(([k, n]) => `${name[k] || k}: ${Math.round(100 * n / total)}%`).join(', ') }, b.kinds.map(([k, n]) => h('i', { style: `width:${100 * n / total}%;background:${col[k] || '#847ea6'}` }))),
    h('div', { class: 'legend' }, b.kinds.map(([k, n]) => h('span', {}, h('i', { style: `background:${col[k] || '#847ea6'};color:${col[k] || '#847ea6'}` }), `${name[k] || k} · ${Math.round(100 * n / total)}%`))));
}

// ---- game: which file does this job? ----
const JOBS = [
  ['think', 'Read our message and write the reply'], ['see', 'Look at a photo of a receipt'], ['draw', 'Paint a cat astronaut in watercolour'],
  ['preview', 'Show the picture while it’s still being painted'], ['speak', 'Say the answer out loud'], ['remember', 'Find “Priya is vegetarian” among everything you told Ronie'],
  ['state', 'Let Ronie start in seconds, without re-reading his 11,698 characters of instructions'], ['cache', 'Skip rebuilding the GPU’s programs every time the app opens'],
];
function whichFile(d) {
  const key = (f) => (f.name.startsWith('FULL-') ? 'state' : f.name === 'gpu_pipelines.bin' ? 'cache' : f.job);
  return game({ id: 'start-2', title: 'Which file does this job?', how: 'Ronie gets a job. **Tap the file that does it.** Eight jobs, eight files. If you’re not sure, the list above tells you.',
    start({ body, finish }) {
      const jobs = shuffle(JOBS), msg = line(), n = h('b', { text: '0/8' }), sc = h('b', { text: '0' }); let k = 0, right = 0;
      const card = h('div', { class: 'job' }), tiles = shuffle(d.files).map((f) => h('button', { type: 'button', class: 'pfile', onclick: () => pick(f) }, h('b', { text: f.name }), h('span', { class: 'size', style: 'font-size:18px', text: fmt.gb(f.bytes) })));
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'jobs'), h('span', {}, sc, 'right')), card, h('div', { class: 'pfiles' }, tiles), msg.el);
      const ask = () => { card.replaceChildren(h('small', { text: `JOB ${k + 1}` }), h('b', { text: jobs[k][1] })); tiles.forEach((t) => { t.classList.remove('right', 'wrong'); t.disabled = false; }); };
      function pick(f) {
        const t = tiles.find((x) => x.firstChild.textContent === f.name), want = jobs[k][0], good = key(f) === want, real = d.files.find((x) => key(x) === want);
        tiles.forEach((x) => { x.disabled = true; }); t.classList.add(good ? 'right' : 'wrong'); if (!good) tiles.find((x) => x.firstChild.textContent === real.name).classList.add('right');
        if (good) right++;
        msg.set(good ? `Yes: ${real.name} is ${real.what}.` : `That one is ${f.what}. The job needs ${real.name}.`, good ? 'good' : 'bad');
        k++; n.textContent = `${k}/8`; sc.textContent = right;
        setTimeout(() => (k < 8 ? ask() : finish(right >= 7 ? 3 : right >= 5 ? 2 : 1, `${right} of 8 jobs matched`, 'An AI app isn’t one program. Ronie is a **brain** plus helpers: eyes, a voice, a memory finder, a painter, and two files that only exist to make him **start fast**. Six of the eight files are models of their own, and every file has to fit on the phone.')), 1900);
      }
      ask();
    } });
}

// ---- game: flight mode test ----
const CASES = [
  ['Ask Ronie what to cook for a vegetarian guest', 'Chat with the brain', true, 'The brain is on the phone, so it answers with no signal.'],
  ['Set a reminder for 6 pm', 'A tool inside the app', true, 'Reminders are saved by the phone itself. No server involved.'],
  ['Draw a cat astronaut', 'The drawing model', true, 'The drawing model runs on the phone’s GPU. About 45 seconds a picture, with no internet.'],
  ['Who won yesterday’s F1 race?', 'Something that happened after the brain was made', false, 'The brain only knows what it learned before it was made. For news, Ronie has to search the web, and that needs a connection.'],
  ['Read the total off a photo of a receipt', 'The eyes file', true, 'The vision file is on the phone too, so photos never leave it.'],
  ['Install Ronie and get his brain for the first time', 'A 3.1 GB download', false, 'The brain is downloaded once, from Hugging Face. After that, the internet is optional.'],
  ['Add a task to a notes app on the web', 'A connector to someone else’s service', false, 'Connectors talk to another service’s servers. Ronie labels each one with where its data goes.'],
];
function flight() {
  return game({ id: 'start', title: 'The flight-mode test', how: 'The phone is in flight mode. **Will each request still work?** Decide, then see what Ronie does.',
    start({ body, finish }) {
      const msg = line(); let done = 0, right = 0; const n = h('b', { text: '0/7' });
      const rows = shuffle(CASES).map(([ask, what, offline, why]) => {
        const verdict = h('div', { class: 'verdict' });
        const pick = (says) => { row.querySelectorAll('.btn').forEach((b) => { b.disabled = true; }); const good = says === offline; if (good) right++; done++; n.textContent = `${done}/7`;
          verdict.replaceChildren(h('b', { class: good ? 'ok' : 'no', text: offline ? 'Works offline. ' : 'Needs the internet. ' }), why);
          row.classList.add('done'); msg.set(good ? 'Right.' : 'Not this one.', good ? 'good' : 'bad');
          if (done === 7) setTimeout(() => finish(right >= 6 ? 3 : right >= 4 ? 2 : 1, `${right} of 7 called right`, 'Anything the phone already **has** works offline: the brain, the eyes, the painter, your reminders. Anything **new** from outside (news, someone else’s service, the first download) needs a connection. That line is the whole idea of the project.'), 700); };
        const row = h('div', { class: 'case' }, h('div', { class: 'what' }, h('b', { text: ask }), h('span', { text: what })), h('div', { class: 'pick' }, btn('Works', () => pick(true), 'slim'), btn('Needs internet', () => pick(false), 'slim')), verdict);
        return row;
      });
      body.append(h('div', { class: 'hud' }, h('span', {}, n, 'decided')), h('div', { class: 'cases' }, rows), msg.el);
    } });
}

// ---- cloud or phone ----
function trade(d) {
  const rows = [
    ['Your words', 'go to a company’s servers', 'stay on the phone'],
    ['Without internet', 'nothing works', 'chat, voice, memory, photos and drawing still work'],
    ['Account', 'usually needed', 'none'],
    ['Size of the brain', 'as big as a data centre can run', `has to fit in the phone: ${fmt.gb(d.brain.bytes)}`],
    ['Speed', 'fast, on big server chips', `about ${d.speed.tok_s} tokens a second on a Pixel 9 Pro`],
    ['Cost to you', 'often a subscription', 'free after the download, but it uses battery and storage'],
  ];
  return h('div', { class: 'panel' }, h('div', { class: 'scroller' }, h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', { text: '' }), h('th', { text: 'Cloud AI app' }), h('th', { text: 'Ronie Pocket' }))),
    h('tbody', {}, rows.map(([k, a, b]) => h('tr', {}, h('td', { style: 'color:#fff;font-weight:600;font-family:var(--body)', text: k }), h('td', { style: 'color:var(--leave);white-space:normal', text: a }), h('td', { style: 'color:var(--stay);white-space:normal', text: b })))))),
    P('The hard parts of this project come from the right-hand column: **a small brain** that still has to be smart, on **a phone’s chip** that still has to feel quick.', 'small'));
}

// ---- the route ----
function route(stations) {
  return h('div', { class: 'pfiles' }, stations.slice(1).map((s, i) => h('a', { class: 'pfile', href: `#${s.id}`, style: `text-decoration:none;${s.soon ? 'opacity:.55' : ''}` },
    h('span', { style: 'height:22px;color:var(--brain)' }, dots(String(i + 2).padStart(2, '0'), { color: 'currentColor' })), h('b', { style: 'font:700 18px/1.2 var(--display)', text: s.name }), h('span', { text: s.soon ? 'coming soon' : 'ready' }))));
}
