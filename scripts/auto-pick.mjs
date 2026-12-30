// Radar's pick of the day, chosen automatically from what the daily refresh added. It goes on top of
// /ai-tools/new-today as "Radar's pick" whenever Raunak hasn't set one himself (data/pick.json, "Raunak's pick").
// The Refresh Radar Action runs this between build-catalog and build-seo-pages; it writes data/auto-pick.json.
//
// How it chooses: from the past week's additions, the newest day's first in line, it
//   1. drops what a front page shouldn't recommend: face search, spying, scraping, account tricks, trading, early
//      alphas, mirrors and demos, one maker's near-identical family, anything not in English, not new, or picked before;
//   2. scores the rest: how fast it's rising (capped, since bought stars rise fastest), how new it is, whether anyone
//      could try it, whether it says plainly what it does, and whether the last picks came from the same category;
//   3. opens the best few's own project pages and takes the first one with nothing against it there.
// If nothing passes, the last pick stays up for its week and then the slot is empty: no pick beats a poor one.
//
// The line under it is never written by a model. It's the maker's own description, quoted and cut to whole sentences,
// then facts Radar measured itself. So it can't claim something the project doesn't, or that anyone here tried it.
//   node scripts/auto-pick.mjs             (GITHUB_TOKEN in the environment, for the project pages)
//   node scripts/auto-pick.mjs --dry       (shows the ranking and what it would pick; writes nothing)
// To stop it: "on": false in data/auto-pick.json. To take down one pick: the "Set Raunak's pick" Action, left empty.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isExcluded } from './excluded-tools.mjs';

export const SETTINGS = {
  minScore: 5.5,       // below this, no pick
  maxAge: 75,          // days since release: older ones are only new to Radar
  minAge: 5,           // a GitHub project this young has stars nobody can judge yet; it's still in the week's running later
  minForks: 0.04,      // forks for each star: real projects have about one in ten, bought stars come alone
  sameCategory: 3,     // a category in the last this-many picks counts against a tool
  sameMaker: 60,       // days before the same maker can be picked again
  minLikes: 60,        // a Hugging Face Space needs this many likes (Radar lists them from 40)
  look: 8,             // project pages opened at most, best first
};

const DAY = 864e5;
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const words = (n) => String(n).replace(/[-_./]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');

/* ---------- 1. what Radar lists but its front page shouldn't recommend ---------- */
const UNFIT = [
  ['people search or face search', /\b(face|person|people|photo)[- ]?(search|finder|lookup|look-up)|reverse (face|image|phone)|find (a|any) person|facial recognition|\bosint\b|background check|\bdox/i],
  ['spying or evading', /anonym(ous|ously)|\b(stalk\w*|spy\w*|track (someone|anyone)|surveil\w*|stealth|undetect\w*|anti-?detect|fingerprint browser|bypass\w*|unlock\w*|unblock\w*|evad\w*|humaniz\w*|captcha\w*|prox(y|ies)|vpn|clash|mihomo|v2ray)\b/i],
  ['account or paywall tricks', /free (chat ?gpt|gpt|claude|gemini|openai)[\w -]*\bapi|gpt ?2 ?api|\b((multiple|multi|shared|switch\w*|manag\w*) ([\w-]+ ){0,4}accounts?|your (own )?([\w-]+ ){0,3}accounts|accounts? (switch\w*|pool|safety|manager)|recharge|top-?up|resell\w*|leak(ed|s)?|system prompts?|api key pool|reverse[- ]?engineer\w*|decompil\w*|pirat\w*|watermark\w*)\b/i],
  ['security attack tools', /\b(pentest\w*|penetration test\w*|exploit\w*|hack(ing|er|ers)?|bug bount\w*|red[- ]?team\w*|malware|phishing|payloads?)\b/i],
  ['scraping, ripping or bulk outreach', /\b((media|video|music|youtube|tiktok|instagram) (downloader|ripper)|download(er|s)? (videos?|music) from|scrap(e|er|ers|ing)|crawl\w*|lead (finder|gen\w*)|cold (email|call|outreach)\w*|outreach|mass (dm|email)\w*|auto-?(apply|post|dm|comment)\w*|growth hack\w*|influencer campaign\w*|fire your)\b/i],
  ['money, health or legal advice', /\b(trad(e|es|ing|er)|invest\w*|stocks?|fund(s|ing|raising)? ?(it|network)?|forex|loans?|finance|financial|medical|clinical|diagnos\w*|therap\w*|drugs?|legal advice|lawyer|crispr|weapons?)\b/i],
  ['changing or copying real people', /\b(outfit|undress\w*|try-?on|dress a person|clone (any|a) voice|voice clon\w*|mock a throat|celebrit\w*|girlfriend|boyfriend|companion|nsfw|unrestricted|uncensored|unfiltered|looksmax\w*|person from a still|talking (head|video|photo|portrait)s?|face ?swap\w*|deepfake\w*)\b/i],
  ['adult or rude', /cum4|doggy|\bf[\W_]?u?c?k(ing)?\b|\b(shit|bitch|bowel)\b|\b(sexy?|porn\w*|nude\w*|erotic\w*|milf|fetish)\b/i],
  ['mirror, demo or test', /\b(static|mirror|snapshot|front-?end only|demo|preview|playground|toy|proof[- ]of[- ]concept|poc|unofficial|clone of|repro(duce|duction)?|challenge|leaderboards?|benchmarks?|index)\b/i],
  ['unfinished', /\b(alpha|pre-?release|wip|work in progress|sloppy|be careful|experimental|unstable|not (yet )?ready|deprecated|unmaintained|unexpected model)\b/i],
  ['reading, not a tool', /\b(archive|database of|knowledge base|textbook|guide|handbook|survey|papers?|dataset|specification|spec|format|prompts?|curated|gallery|news)\b/i],
];
// (these two are read in the name and first sentence only: "prompts" or "guide" further on says little)
const OPENING = ['mirror, demo or test', 'reading, not a tool'];
export const unfit = (text, opening = text) => (UNFIT.find(([why, re]) => re.test(OPENING.includes(why) ? opening : text)) || [''])[0];
// (more than a stray symbol in another script: the line under the pick quotes this)
const notEnglish = (s) => (s.match(/[^\x00-\u024f\u2000-\u2bff\u{1f000}-\u{1faff}\s]/gu) || []).length > 2;

/* ---------- 2. what makes a good one ---------- */
// (someone reading the page could use it today)
const TRY = /\b(desktop|macos|mac|windows|linux|android|iphone|ipad|ios|phone|browser|chrome|app|offline|locally|local-first|no (api key|sign-?up|account|install|pc|code)|one[- ]click|free|self-?hosted)\b/gi;
// (what people come to Radar for)
const MAKES = /\b(video|videos|image|images|photos?|music|songs?|voice|speech|transcri\w*|translat\w*|subtitles?|captions?|podcasts?|slides?|pdfs?|documents?|notes?|email|meetings?|tasks?|calendar|3d|design\w*|animat\w*|draw\w*|websites?|sites?|decks?|canvas|games?|screen|spreadsheets?|study|learn)\b/gi;
// (written for people who build models and agent plumbing)
const PLUMBING = /\b(sdk|cuda|gguf|vram|moe|quant\w*|lora|loras|distill\w*|dmd|t2v|i2v|t2i|inference|post-training|pre-?training|rl|rlhf|reinforcement|harness\w*|orchestrat\w*|framework|middleware|gateway|router|observability|opentelemetry|rbac|oidc|jwt|schema|ontology|worktrees?|ci|yaml|json|grpc|webassembly|wasm|b-?rep|c\+\+\d*|rust|kubernetes|k8s|checkpoint\w*|kernel|vae|webgpu|monocular|depth|gaussian|splats?|unposed|heuristic|steps?|\d+b|tok\/s|vulkan|webassembly|leaderboard|eval\w*|agent skill|skills?|plugin|mcp|cli|tokens?)\b/gi;
const HYPE = /#1\b|\b(best|ultimate|world'?s first|revolutionary|next-gen\w*|cheapest|insane|10x|viral|game-?chang\w*|\d+% free)\b/gi;
const count = (s, re) => new Set((s.match(re) || []).map((w) => w.toLowerCase())).size;

// (two descriptions of much the same thing: "an open-source alternative to X for macOS", twice in a week)
const STOP = new Set('a an and the of for to in on with your you it its any from that this is are or by one ai open source free local windows linux macos mac app'.split(' '));
const bag = (s) => new Set(String(s).toLowerCase().match(/[a-z][a-z0-9]{2,}/g)?.filter((w) => !STOP.has(w)) || []);
const alike = (a, b) => { const x = bag(a), y = bag(b), both = [...x].filter((w) => y.has(w)).length; return both >= 3 && both / Math.min(x.size, y.size) >= 0.4; };

export function score(t, { recentCats = [], recentSaid = [] } = {}) {
  const s = `${words(t.name)}. ${t.desc}`;
  // (jargon in the first sentence is what the tool is; after it, it's mostly how it's built)
  const first = (t.quote.match(/^.*?[.!?](?=\s|$)/) || [t.quote])[0];
  const jargon = count(first, PLUMBING);
  const parts = {
    // stars, likes or upvotes gained a day, against what's usual for each source; past the cap, more adds nothing
    rising: Math.min(3, Math.log2(1 + t.rise / { gh: 25, hf: 2.5, ph: 10 }[t.src]) * 1.5),
    fresh: t.age <= 14 ? 1.5 : t.age <= 35 ? 1 : t.age <= 60 ? 0.5 : 0,
    // (a Space or a launched product opens in the browser; a repository has to say where it runs)
    usable: Math.min(2.4, (t.src === 'gh' ? 0 : 0.8) + count(s, TRY) * 0.8),
    useful: Math.min(2, count(s, MAKES) * 0.7),
    plain: -Math.min(4, jargon * 0.8 + Math.max(0, count(s, PLUMBING) - jargon) * 0.35),
    hype: -Math.min(2, count(s, HYPE) * 1),
    clear: t.quote.length < 32 ? -1.5 : t.quote.length < 45 ? -0.5 : t.quote.length >= 60 ? 0.5 : 0,
    variety: recentCats.includes(t.cat) ? (recentCats[0] === t.cat ? -2 : -1) : 0,
    alike: recentSaid.some((x) => alike(x, t.quote)) ? -2.5 : 0,
  };
  return { total: Math.round(Object.values(parts).reduce((a, b) => a + b, 0) * 10) / 10, parts };
}

/* ---------- the line ---------- */
// The maker's words, as plain text: no emoji, markup, links, handles or hashtags, and only sentences that end.
// (build-seo-pages escapes it for the page like any other text)
// (a sentence too long to quote whole ends at a colon, a bracket or a semicolon, or at a comma that starts a new clause;
// never at one inside a list, which would leave "lets Claude, ChatGPT.")
const clause = (s, max) => {
  const x = s.slice(0, max);
  const at = [/[:;](?=\s)|\s\(/g, /,(?=\s(?:with|so|which|where|while|without|powered|built|using|including|plus|then|no)\b)/g].map((re) => [...x.matchAll(re)].map((m) => m.index).filter((i) => i >= 30).pop()).find((i) => i);
  const kept = at ? x.slice(0, at) : '';
  const open = kept.lastIndexOf('(');
  const whole = (open > kept.lastIndexOf(')') ? kept.slice(0, open) : kept).trim();
  return whole.length >= 30 ? `${whole}.` : '';
};
export function quote(desc, name = '', max = 185) {
  let s = String(desc || '')
    .replace(/<[^>]*>/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/:[a-z0-9_+-]+:/g, ' ').replace(/[#~<>](?!\d)|[*_`|{}\\]+/g, ' ')
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u2300-\u23ff\u2500-\u2bff]/gu, ' ')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ')
    .replace(/[\u201c\u201d"\u00ab\u00bb]/g, "'").replace(/\s*[\u2014\u2013]\s*/g, ', ')
    .replace(/\s+/g, ' ').replace(/\s+([.,!?;:])/g, '$1').replace(/([.!?,])(\s*[.,])+/g, '$1').trim();
  // ("Name: what it does" and "Name is …" both read better without repeating the card above)
  const own = words(name).trim().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).join('[\\s_.-]*');
  if (own) s = s.replace(new RegExp(`^${own}(\\s*\\([^)]*\\))?\\s*[:,|-]\\s*`, 'iu'), '');
  const cut = /…$|\.\.\.$/.test(s);
  const sentences = s.replace(/(…|\.\.\.)$/, '').match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*(?:[.!?]+(?=\s|$)|$)/g) || [];
  const link = /https?:|www\.|@\w|\b[\w-]+\.(com|io|gg|dev|ai|org|net|app|sh|me|co)\b|discord|telegram|wechat|whatsapp|join (us|our)|follow (us|me)|star (us|this)|sponsor/i;
  let out = '';
  for (const [i, x] of sentences.entries()) {
    const one = x.trim();
    if (cut && i === sentences.length - 1 && !/[.!?]$/.test(one)) {
      // (Radar's copy of a long description stops mid-sentence: keep it only up to its last full clause)
      if (!out && !link.test(one)) out = clause(one, max);
      break;
    }
    if (link.test(one)) { if (out) break; continue; }
    // (once it's said what the tool is, a sentence on how it's built adds nothing)
    if (out.length >= 30 && count(one, PLUMBING)) break;
    const more = `${out}${out ? ' ' : ''}${one}${/[.!?]$/.test(one) ? '' : '.'}`;
    if (more.length > max) {
      if (!out) out = clause(one, max);
      break;
    }
    out = more;
  }
  return out ? out[0].toUpperCase() + out.slice(1) : '';
}
const num = (n) => Number(n).toLocaleString('en-US');
const since = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const OPEN = /^(MIT|MIT-0|Apache-2\.0|BSD-[23]-Clause|0BSD|ISC|MPL-2\.0|[AL]?GPL-[23]\.[01](-only|-or-later)?|Unlicense|EPL-2\.0|Zlib|BSL-1\.0|EUPL-1\.2|Artistic-2\.0)$/;
export function line(t) {
  const said = `In the maker's words: "${t.quote}"`;
  if (t.src === 'gh') return `${said} ${OPEN.test(t.license || '') ? `Free and open source, with ${num(t.pop)} GitHub stars` : `It has ${num(t.pop)} GitHub stars`} since ${since(t.rel)}.`;
  if (t.src === 'hf') return `${said} Free to open on Hugging Face, with ${num(t.pop)} likes since ${since(t.rel)}.`;
  return `${said} ${t.price === 'free' ? 'Free, and launched' : t.price === 'freemium' ? 'It has a free plan. Launched' : 'Launched'} on Product Hunt on ${since(t.rel)}, with ${num(t.pop)} upvotes.`;
}

/* ---------- who's in the running ---------- */
export function candidates({ catalog, state, day, history = [], hand = '', settings = SETTINGS }) {
  const rows = [
    ...(catalog.gh || []).map(([name, id, desc, pop, cat, , rel, rise]) => ({ src: 'gh', name, id, desc, pop, cat, rel, rise, url: `https://github.com/${id}`, by: id.split('/')[0] })),
    ...(catalog.hf || []).map(([name, id, desc, pop, cat, , , , rel, rise]) => ({ src: 'hf', name, id, desc, pop, cat, rel, rise, url: `https://huggingface.co/spaces/${id}`, by: id.split('/')[0] })),
    ...(catalog.ph || []).map(([name, id, desc, pop, cat, , price, url, rel, rise]) => ({ src: 'ph', name, id, desc, pop, cat, price, rel, rise, url, by: '' })),
  ].map((t) => ({ ...t, key: `${t.src}:${t.id}`, joined: state.joined?.[`${t.src}:${t.id}`] || '' }))
    .filter((t) => t.joined && t.joined <= day && daysBetween(t.joined, day) < 7);
  const newest = rows.map((t) => t.joined).sort().pop() || '';
  const past = [...history].sort((a, b) => b.date.localeCompare(a.date));
  const same = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const done = new Set([...past.flatMap((p) => [p.key, same(p.tool)]), same(hand)].filter(Boolean));
  const makers = new Set(past.filter((p) => daysBetween(p.date, day) < settings.sameMaker && p.by).map((p) => p.by.toLowerCase()));
  const recentCats = past.slice(0, settings.sameCategory).map((p) => p.cat);
  const recentSaid = past.slice(0, 7).map((p) => p.said).filter(Boolean);
  const family = {};
  for (const t of rows) if (t.by) family[t.by] = (family[t.by] || 0) + 1;
  const out = [], dropped = [];
  for (const t of rows) {
    const more = state.fresh?.[t.key] || {};
    // (what the refresh keeps for the week's tools: the whole description, the licence, forks, topics)
    Object.assign(t, { license: more.license || '', forks: more.forks, pushed: more.pushed, full: more.desc || t.desc, known: !!state.fresh?.[t.key] });
    t.age = t.rel ? daysBetween(t.rel, day) : 999;
    t.quote = quote(t.full, t.name);
    const opening = `${words(t.name)} ${words(t.id)}. ${(t.full.match(/^.*?[.!?](?=\s|$)/) || [t.full])[0]}`;
    const text = `${opening} ${t.full} ${(more.topics || []).join(' ').replace(/-/g, ' ')}`;
    const why = done.has(t.key) || done.has(same(t.name)) ? 'picked before'
      : isExcluded({ name: t.name, url: t.url, slug: t.id.split('/').pop(), text: t.full }) ? 'taken down'
      : t.by && makers.has(t.by.toLowerCase()) ? 'same maker as a recent pick'
      : t.age > settings.maxAge || t.age < 0 ? 'not new'
      : family[t.by] > 2 ? "one of a maker's family"
      : t.src === 'hf' && t.pop < settings.minLikes ? 'too few likes yet'
      : notEnglish(`${t.name} ${t.full}`) ? 'not in English'
      : unfit(text, opening) || (t.quote.length < 25 ? 'no clear description'
      : t.src === 'gh' && t.known && !OPEN.test(t.license) ? 'no open-source licence'
      : t.src === 'gh' && t.age < settings.minAge ? 'too young to judge'
      : t.src === 'gh' && t.known && !(t.forks >= t.pop * settings.minForks) ? 'stars without forks'
      : t.src === 'gh' && t.known && t.pushed && daysBetween(t.pushed, day) > 30 ? 'gone quiet' : '');
    if (why) { dropped.push({ ...t, why }); continue; }
    const s = score({ ...t, desc: t.full }, { recentCats, recentSaid });
    out.push({ ...t, score: s.total, parts: s.parts });
  }
  // (the newest day's tools get a head start of one point over the rest of the week's)
  const lead = (t) => t.score + (t.joined === newest ? 1 : 0);
  const rank = (a, b) => lead(b) - lead(a) || b.pop - a.pop || a.key.localeCompare(b.key);
  return { newest, ranked: out.filter((t) => t.score >= settings.minScore).sort(rank), below: out.filter((t) => t.score < settings.minScore).sort(rank), dropped };
}

/* ---------- 3. a look at the project's own page ---------- */
const WARNS = /\bpre-?alpha\b|\bearly (release|preview|access|stage)\b|\b(early|pre-?|still in|currently in) ?(alpha|development)\b|\balpha (software|release|version|stage)\b|work in progress|under (heavy|active) development|not (yet )?(ready for|intended for|recommended for) (production|general|daily|real)|do not use|proof of concept|no longer maintained|unmaintained|deprecated|has moved to|\bexpect (bugs|breaking changes|things to break)\b/i;
// (how look-alike and booby-trapped repositories talk)
const TRAP = /(disable|turn off|pause) (your |the )?(antivirus|anti-virus|windows defender|defender|firewall)|(archive|zip|rar|extract\w*) password|password (for|to) (the )?(archive|zip|rar)|\b(mediafire\.com|mega\.nz|anonfiles|gofile\.io)\b|cracked|keygen|activation key|\bairdrop\b|connect your wallet/i;
// (what could cost someone their account, or has them click past their computer's own warning)
const RISKS = /(restrict|ban|suspend|block|terminat|disabl)\w* (your |the |an? )?([\w-]+ )?accounts?|accounts? (can|could|may|might|will) (be|get) (restrict|bann|suspend|block|terminat|disabl)\w*|(violat\w*|against|breach\w*) [^.]{0,40}\bterms\b|risk of (a |getting )?ban|\bprox(y|ies) (per|for each)|per-(profile|account) prox|remov\w* [^.]{0,40}\b(watermark|(gemini|sora|veo) (mark|logo))|watermark remov|run anyway/i;
const readText = async (url, headers = {}) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'raunakpatil.com radar', ...headers }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.text();
};
// "" when there's nothing against it, or the reason to pass it over. Product Hunt's launches have no page to read here:
// what stands for them is the votes, and only the tagline is quoted.
export async function look(t, { token = process.env.GITHUB_TOKEN || '', read = readText } = {}) {
  if (t.src === 'ph') return '';
  const auth = token ? { Authorization: `Bearer ${token}` } : {};
  const api = (path, accept = 'application/vnd.github+json') => read(`https://api.github.com/${path}`, { Accept: accept, ...auth });
  let page;
  try {
    page = t.src === 'gh'
      ? await api(`repos/${t.id}/readme`, 'application/vnd.github.raw+json')
      : await read(`https://huggingface.co/spaces/${t.id}/raw/main/README.md`);
  } catch (err) { return `its page didn't open (${err.message})`; }
  const text = String(page).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' ');
  if (t.src === 'gh' && text.trim().length < 600) return 'hardly any project page';
  if (t.src === 'gh' && notEnglish(text.slice(0, 400)) && (text.slice(0, 3000).match(/\p{Script=Latin}/gu) || []).length < 1200) return 'page not in English';
  const warns = text.slice(0, 12000).match(WARNS);
  if (warns) return `its own page says "${warns[0].replace(/\s+/g, ' ')}"`;
  const trap = text.match(TRAP) || text.match(RISKS);
  if (trap) return `its page says "${trap[0]}"`;
  if (t.src === 'gh') {
    // (a brand-new account with one person's commits and a thousand stars is how fake projects look)
    try {
      const owner = JSON.parse(await api(`users/${t.by}`));
      if (daysBetween(owner.created_at, new Date().toISOString()) < 60) {
        const people = JSON.parse(await api(`repos/${t.id}/contributors?per_page=5`)).filter((c) => c.type !== 'Bot');
        if (people.length < 3) return "a brand-new account's project";
      }
    } catch (err) { return `its maker's page didn't open (${err.message})`; }
  }
  if (t.src === 'hf' && /duplicated_from:/.test(text)) return 'a copy of another Space';
  return '';
}

export async function choose(input, opts = {}) {
  const c = candidates(input);
  const passed = [];
  for (const t of c.ranked.slice(0, (input.settings || SETTINGS).look)) {
    const against = await look(t, opts);
    if (!against) return { ...c, pick: { ...t, why: line(t) }, passed };
    passed.push({ ...t, against });
  }
  return { ...c, pick: null, passed };
}

/* ---------- the daily run ---------- */
const at = (p) => new URL(`../${p}`, import.meta.url);
const json = (p, d) => { try { return JSON.parse(readFileSync(at(p), 'utf8')); } catch { return d; } };
export const AUTO = 'data/auto-pick.json';
export const AUTO_NOTE = 'Radar\'s pick on /ai-tools/new-today, chosen by scripts/auto-pick.mjs in the daily refresh and shown when Raunak has set none (data/pick.json). "on": false stops it. "history" is every tool picked so far, so none comes twice.';
export const save = (a) => writeFileSync(at(AUTO), `${JSON.stringify({ note: AUTO_NOTE, on: a.on !== false, date: a.date || '', key: a.key || '', tool: a.tool || '', why: a.why || '', ...(a.hidden ? { hidden: true } : {}), history: a.history || [] }, null, 1)}\n`);
// Raunak's own pick is current for a week from its date (as build-seo-pages shows it)
export const handPick = (p, day) => (p?.tool && /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') && daysBetween(p.date, day) >= 0 && daysBetween(p.date, day) <= 7 ? p : null);

async function main() {
  const dry = process.argv.includes('--dry');
  const day = new Date().toISOString().slice(0, 10);
  const auto = json(AUTO, {});
  auto.history ||= [];
  const hand = json('data/pick.json', {});
  if (auto.on === false && !dry) return console.log('Automatic pick: switched off in data/auto-pick.json.');
  // (one he set counts as picked, so Radar doesn't come back with it later)
  if (hand.tool && hand.date && !auto.history.some((h) => h.date === hand.date && h.tool === hand.tool)) {
    auto.history.push({ date: hand.date, tool: hand.tool, by: '', cat: '', raunak: true });
    if (!dry) save(auto);
  }
  if (handPick(hand, day) && !dry) return console.log(`Automatic pick: none today, Raunak's own pick is up (${hand.tool}).`);
  if (auto.date === day && !dry) return console.log(`Automatic pick: already made today (${auto.tool}).`);
  const got = await choose({ catalog: json('data/catalog.json', {}), state: json('data/catalog-state.json', {}), day, history: auto.history, hand: hand.tool });
  if (dry) {
    for (const t of got.ranked.slice(0, 12)) console.log(`${String(t.score).padStart(5)}  ${t.key}  ${t.cat}, ${t.age}d, +${t.rise}/day  ${t.quote}`);
    console.log(`(${got.below.length} under the bar, ${got.dropped.length} ruled out)`);
  }
  for (const p of got.passed) console.log(`Passed over ${p.key}: ${p.against}`);
  if (!got.pick) return console.log(`Automatic pick: nothing good enough among the ${got.newest || 'latest'} additions; the last one stays until its week is up.`);
  const { key, name: tool, why, cat, by } = got.pick;
  console.log(`Automatic pick for ${day}: ${tool} (${key}), score ${got.pick.score}\n  ${why}`);
  if (!dry) save({ ...auto, hidden: false, date: day, key, tool, why, history: [...auto.history, { date: day, key, tool, by, cat, said: got.pick.quote }] });
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
