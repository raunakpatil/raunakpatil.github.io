# Raunak Patil — Portfolio

A dashboard-style portfolio (bento cards, ASCII greeting, hours gauge, skill matrix,
3D project tunnel, dotted experience map) plus Projects and Library pages (case studies and certificates).
Plain HTML/CSS/JS with no build step.

## Edit your content
Everything lives in **`js/data.js`**: name, links, skills, experience (map pins),
projects and case studies. Values marked *estimate* (hours) are guesses.

- **Real screenshots:** add `image: 'img/resrescue.png'` to a project to replace the generated mock-up.
- **ASCII portrait:** set `hello.asciiImage` to a portrait on a plain background (e.g. `img/me.png`).
- **Map region:** the map frames itself around the places in `experience`, always at true proportions.

## Run locally
Serve the folder over http, because a local portrait image won't render as ASCII from `file://`:

```bash
python -m http.server 5173
```

Then open http://localhost:5173.

## Deploy
Hosted free on GitHub Pages from the `portfolio` repo, at https://raunakpatil.com
(the `CNAME` file holds the domain). Every push to `main` goes live within a minute or two.

Browsers cache files for 10 minutes, so `index.html` loads the CSS/JS as `?v=<version>`. Before every push run
`node scripts/deploy-prep.mjs`: it sets a new version and rebuilds `radar.html` (the page `/radar` serves — a copy of
`index.html` with Radar's own title and a list for search engines), so the two always match.

DNS for raunakpatil.com (at GoDaddy):
- `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- `CNAME` record `www` → `raunakpatil.github.io`

## Library: the certificate shelf
Certificates (`certifications` in `js/data.js`) are books on their own shelf, in the same style as the case studies:
`spine`, `ink`, `coverInk` and `colors` set a book's colours, `short` is the title on its cover and spine, and the cover
window shows `photo` (a picture in `img/certs/`) or, failing that, `logo` (an issuer's emblem): `img/logos/helsinki.svg`
(University of Helsinki, public domain, Wikimedia Commons) and `img/logos/drdo.webp` / `img/logos/nielit.webp` (DRDO's
and NIELIT's emblems, used to identify who issued a certificate). Opening a book shows `brief`, the skills, the
credential `id` and a link to `url`.

## Radar (raunakpatil.com/radar)
AI news, trending open models and a directory of AI tools. `radar.html` sends visitors to `/#radar` and the site keeps
`/radar` in the address bar (like `/ronie`); the page's first address, `/tools`, still works. The page itself is
`js/radar.js`, loaded once someone heads that way.
- **Latest in AI** (headlines with their pictures, and trending open models) comes live from Ronie's worker,
  `GET /feed` (`worker/src/feed.js`): a cron trigger rebuilds it every 30 minutes into the `FEED` KV namespace. Only
  headlines, sources, dates, links and each story's preview picture are kept; stories on crime, adult content or party
  politics are left out, and trending models are only shown from the makers listed in `MAKERS`. If the worker doesn't
  answer, the page shows the snapshot in `data/feed.json` (`node scripts/build-feed.mjs`).
- **AI Tools, hand-picked** is `data/tools.json`: `n` name, `u` link, `d` one line about it, `c` category (a key of
  `categories`), `p` price (`free`, `freemium`, `paid` or `open`), `pick` for Raunak's picks, `uses` for a badge
  ("Ronie's voice"), `added` (YYYY-MM-DD) on new ones — they show as New for a month and turn on the New sort. Update
  `updated` too. Icons: `python -I scripts/tool-icons.py` fetches any missing ones into `img/tools/` (`icon` names
  another domain to take the icon from; `"icon": false` shows the tool's first letter instead).
- **AI Tools, the catalogue** is `data/catalog.json`, thousands more: the most-starred open-source AI projects on GitHub
  (1,000+ stars), the most-liked running apps on Hugging Face Spaces, and the most upvoted AI launches on Product Hunt
  (150+ votes, with its price label — this part needs a Product Hunt developer token saved as the `PRODUCTHUNT_TOKEN`
  repository secret), in their makers' own words, with a category guessed from them (`scripts/build-catalog.mjs`).
  Each is listed once: nothing already hand-picked, no two with the same name or description (the most popular
  stays), no copied Spaces, and no lists, courses or templates. `data/excluded-tools.json` is a do-not-publish list
  (name, slug, or domain): the refresh and the page build both drop a match, so a removed tool is not added back
  from GitHub, Hugging Face or Product Hunt. Hedra is on that list. Each entry ends with two dates: the day it joined
  Radar, and the day it was released (the project or Space created, the product launched), which drives **New
  releases** (the last 90 days). The **Refresh Radar** GitHub Action rebuilds it every morning (03:17 UTC) and commits
  it — so pull before pushing.
- The page's three views: **Browse all** (search, then Source, Price, Category and Sort; the default), **Top 50** (the
  `pick`s, in the order they're listed), **New releases**. A tap turns a card over to its details: what it does in
  plain words (written once per tool by Ronie's worker, `POST /explain`, which looks the tool up in the site's own data
  and keeps the answer in KV), how to get it, when it was added, where it ranks and what's like it; only its ↗ opens
  the page. The trending models each take a colour along the skill matrix's spectrum.

- **Rising** (a sort, and a chip on the fastest climbers): each entry's stars, likes or upvotes gained a day, measured
  from its counts on earlier runs (kept in `data/catalog-state.json`, which visitors never download); until there's
  history, only things released in the last 120 days count, by their average since release.
- **Saved**: the ♥ on a card keeps it in this browser (`localStorage`), shown under Source → Saved.
- **Links to a view**: search, filters and view live in the address (`/radar?view=new&cat=video&price=free`), and the
  back button steps back through them.
- **Ask Radar**: the radar mark at the end of the search box (pressed again, or ×, or Esc, it closes and clears the search). Focusing the empty box (or pressing the mark) opens the same panel of examples to try; once what's
  typed reads as a question (three words or more) the radar mark opens into "Ask Radar". The page picks the likeliest
  few dozen tools by their words and Ronie's worker (`POST /ask`) chooses the best few, saying how each helps; the
  other likely ones fill the grid below. A question is part of the link (`/radar?q=…&ask=1`) and is asked again when
  it's opened. Card backs are also written ahead of time by the worker's cron, a few each half hour.
- **Misspellings**: every word in the directory's names and descriptions is known; a search word that isn't one of
  them is read as the nearest that is ("trancribe" → "transcribe"), and the count above the results says so. Ask Radar
  picks its candidates the same way.
- **No em dashes**: the site's own text uses commas, colons and en dashes; outside text (headlines, makers'
  descriptions, the model's lines) has them turned into commas as it's gathered and as it's shown.
- **Broken links**: the Refresh Radar Action checks every hand-picked link (`scripts/check-links.mjs`) and keeps a
  GitHub issue open listing any that look broken; it closes itself once they answer again.
- **Pages for search engines** (`/ai-tools`, `scripts/build-seo-pages.mjs`): plain, fast HTML built from the same
  data, so Radar's lists can be found on Google. A hub, a "Best AI … tools" page per category, the Top 50, new, free
  and open-source tools, "… alternatives" for each of the Top 50, and a page per tool (every hand-picked one and the
  catalogue's best-known: 20k+ GitHub stars, 500+ Hugging Face likes or Product Hunt upvotes), with structured data,
  breadcrumbs and links between them. Each tool page offers its makers the **Listed on Radar** badge
  (`img/badges/listed-on-radar.svg`), linking back to it. A tool's plain-words line comes from the worker's
  `/explained` (only what's already written), kept in `data/explained.json`. The same lists go out as open data,
  `/ai-tools/radar.json`, which the [best-ai-tools](https://github.com/raunakpatil/best-ai-tools)
  repo builds its README from. `deploy-prep` and the Refresh Radar Action rebuild them all, and the Action then tells
  IndexNow (Bing and others) which pages changed (`scripts/indexnow.mjs`, key file `/<key>.txt`).
- **Tool page addresses stay put**: `data/tool-pages.json` remembers every `/ai-tools/tool/` address ever given out.
  A tool keeps its page and address for as long as it's on Radar, even if it slips under the numbers above; one that
  leaves Radar gets a short "no longer on Radar" page at its old address (noindex, kept out of the sitemap, pointing to
  its category), so an address search engines know never turns into a 404. A tool taken down (`data/excluded-tools.json`)
  gets no page. Links to `/radar?q=…` (tools without a page of their own) carry `rel="nofollow"`, and a sitemap
  entry's `lastmod` moves only when the page's content changed. `node scripts/audit-seo.mjs` also checks that every link
  between Radar's pages lands on a page.
- **New on Radar today** (`/ai-tools/new-today`, linked from the hub and from Radar's heading): the tools the morning
  refresh added (the day each joined is in `data/catalog-state.json`), most popular first, then the rest of the week,
  with **Raunak's pick** on top. Set the pick from the **Set Raunak's pick** Action (Actions tab, or the GitHub phone
  app: the tool's name on Radar and a line or two on why), or with `node scripts/set-pick.mjs "<tool>" "<why>"` and a
  rebuild; it's kept in `data/pick.json` and shows for a week from its date.
- **Radar's pick** (automatic): on mornings when Raunak has no pick up, the Refresh Radar Action chooses one from the
  past week's new tools (`scripts/auto-pick.mjs`, kept in `data/auto-pick.json`), labelled **Radar's pick**. It rules out
  what a front page shouldn't recommend, scores the rest (rising, new, usable by anyone, plainly described, a change from
  the last picks), then reads the best few's own project pages for warnings. The line under it quotes the maker and adds
  the licence and star count; no model writes it. No tool comes twice, and if none is good enough the last pick stays for
  its week. `node scripts/auto-pick.mjs --dry` shows the ranking without changing anything; `"on": false` in
  `data/auto-pick.json` stops it; the **Set Raunak's pick** Action, left empty, hides the one that's up. Its tests:
  `node --test scripts/auto-pick.test.mjs`.
- **Tested by Raunak**: add `"tested": "YYYY-MM-DD"` (the day you last tried it) to a hand-picked tool in
  `data/tools.json` and its cards and page show the mark with that date, linking to **How Radar tests tools**
  (`/ai-tools/how-radar-tests`), which says what the mark means, where the gathered tools come from and how they rank.
  No date, no mark.
- **Raunak's reviews**: a hand-picked tool's own page also shows `data/reviews/<slug>.html` when there is one (plain
  HTML: `h2`, `h3`, `p`, `ul`, and tables inside `<div class="pg-table">`), under its card. No file, no review.
- **Email signup** (every Radar page: `/radar` and all of `/ai-tools`): one line, "Get the best new AI tools, tested by
  Raunak", with the newsletter's own form. Paste beehiiv's embed code into `data/newsletter-embed.html` and run
  `node scripts/deploy-prep.mjs`; while that file holds only its note, the line is left out (`scripts/radar-cta.mjs`).
- **Submit a tool** (the hub, `/ai-tools/#submit-a-tool`): name, link, category and the maker's email, sent to the worker's
  `POST /submit` and listed in HQ → Radar → Tools submitted, where each is marked Listed or Declined. It needs the
  worker deployed once (`cd worker`, then `wrangler deploy` as below).
- `robots.txt` points search engines at `sitemap.xml`, which lists `/`, `/radar` and every `/ai-tools` page meant to be
  found (`/ronie` and `/tools` only send visitors on, so they're left out and carry a canonical to where they go).
  The share images (what a link shows on LinkedIn, X, WhatsApp) are `img/og.png` for the site (brought down to 256 colours to stay well under WhatsApp's ~300 KB for its big card) and `img/radar-og.png`
  for Radar (`scripts/og/home-og.html` and `radar-og.html`, rendered by `scripts/build-og.mjs`).

## Ronie's surroundings
By default Ronie stands in front of a picture (neon mountains under a colossal moon, 3:1) behind his transparent
3D canvas. It's a pair: `img/ronie-bg.webp` has the mountains' neon subdued, and `img/ronie-bg-lit.webp` has it
glowing. The lit one lies over the other and fades in and out. The subdued one was warped (optical flow) to line up
with the lit one exactly, so swapping in new versions means re-aligning them. `placeBackdrop` in `js/assistant.js` fits it to the window: on landscape
screens it fills the frame with the moon just right of him and the waterline 87% down; on portrait screens the
moon sits behind his head like a halo. A canvas over it brings it to life (`drawBackdropFx`):
- the water ripples;
- the neon glows up and down in a slow, smooth breath, as the lit picture fades in and out, its reflections included;
- mist drifts along the mountains;
- embers float up off the glowing veins (wherever the lit picture is brighter than the subdued one);
- the moon's rim glows;
- the stars (soft glowing points, the brightest with diffraction spikes, plus a faint field between them) twinkle
  unevenly;
- a shooting star, sometimes two, crosses now and then;
- the picture drifts slightly against the mouse.

In the 3D scene, soft lavender motes of light drift around him.

Other rooms are kept: `/ronie?room=space` builds the same idea in 3D, and `/ronie?room=tubes` is the earlier
neon-tube room.

## Ronie's extra moves (Blender)
`models/ronie-anims.glb` holds Ronie's idle variations, the chat moves, and the guessing game's photo moves
(`pickup`, `toss_happy`, `toss_angry`, `toss`) and the project card's `pickup_show` (held out to the viewer, gripped by its bottom-left corner), authored in Blender 5.2 by
`scripts/blender/ronie_anims.py` on the original model (unzip `3dmodel/sci-fi_o.b._robot_unit_th-icc02_animated.zip`):

```
blender -b --factory-startup --python scripts/blender/ronie_anims.py -- path/to/scene.gltf models/ronie-anims.glb
python -I scripts/squeeze-anims.py models/ronie-anims.glb models/ronie-anims.glb 1e-4
```

The second step shrinks the export (a quarter less to download) without changing a pose: it drops the keyframes
the motion between their neighbours already reproduces (checked: no joint ends up more than 0.06° off, at any
frame) and the channels on non-bone nodes.

The dotted maps' coastline, `js/world-land.json`, is baked from world-atlas's land-50m by `scripts/bake-world-land.py`
(how to run it is at the top of that file).

Poses are written as world-space rotations on top of his idle pose, so edit the angle tables in that script.
It also saves a `.blend` next to the output; `scripts/blender/ronie_preview.py` (body) and `ronie_hands_preview.py` (hands)
render poses from it to check them. Fingers: each hand has a finger block (Index1-3) and a thumb; poses for them
(`FL`/`FR`) are in the script but switched off with `FINGERS = False`.

Crouching: a pose's `CR` entry (`{'d': drop, 'b': hips back}`, metres) lowers his hips and re-solves both legs so
the feet stay planted. In the guessing game he crouches (`pickup`) and comes up holding a polaroid of his guess by
his face; the page holds that last frame until a throw takes over. The polaroid is a small card in the 3D scene
(`updateCard` in `js/assistant.js`): picture from Wikipedia's free images, name written underneath. It rides on his
right hand and flies off with spin and gravity at each throw's release time (`TOSS` in the same file — keep those
in step with the clips' timings).

## Ronie's chat (Cloudflare Workers AI)
"Ask me anything" sends visitors' questions to a tiny Cloudflare Worker (`worker/`) running a small model on
Workers AI's free daily allowance. Ronie only knows `worker/src/facts.js`, generated from `js/data.js`, and the
site falls back to the scripted menu if the worker can't answer. The worker URL is `assistant.chatUrl` in data.js.

After changing your details in data.js (wrangler needs Node 22; this runs it without changing your system Node):

```
node scripts/ronie-facts.mjs
cd worker
npx -y -p node@22 -p wrangler@4 -- wrangler deploy
```

Persona, rules and the model live in `worker/src/index.js`. Usage is visible in the Cloudflare dashboard → AI.

### Ronie's voice
With sound on (the default), Ronie speaks every line, using no server and no AI quota:
- **Paradee TTS** (`am_puck`, a male voice) runs in the visitor's browser, on computers and phones, on the processor: no
  WebGPU needed. The model (8.5 MB, Apache 2.0) is in `voice/` and the runtime (about 4 MB) comes from jsDelivr; both sit
  in the browser's normal cache. It loads when his room opens (`js/ronie-voice-worker.js`).
- Where it can't run or load, or the visitor is saving data, he uses the **device's own speech voice** (the most natural
  male English voice it has).
- He used to speak with Kokoro (325 MB, WebGPU computers only). `sw.js` now only deletes that old copy from returning
  visitors' browsers and removes itself.
A server voice (Deepgram Aura) was tried and removed: ~150 neurons per line used up the free allowance the chat needs.

### Model fallback chain (Gemini API free tier)
If Workers AI fails (e.g. its 10,000-neuron daily allowance is used up), the worker walks down a list of Google
models (`GOOGLE` in `worker/src/index.js`: Gemini 2.5 Flash-Lite, Flash-Lite latest, 3.1 / 3.5 Flash-Lite,
2.5 Flash), each with its own free rate limit. Gemma 4 was tried and dropped: it always thinks first (60 s+).

The model is settled while the room loads: the page calls `POST /pick`, the worker pings down the list and names
the first that answers, and every message then goes straight to it (`model` in the request; the reply says which
model answered, and the page sticks with that). The worker remembers a used-up Workers AI until 00:00 UTC and a
rate-limited Google model for 5 minutes, so neither costs a wasted round trip.

The key is a worker secret. In PowerShell, from `worker/` (a hidden prompt, so the key never shows or lands in history):

```
$k = Read-Host 'Gemini key' -AsSecureString; [Net.NetworkCredential]::new('', $k).Password | npx.cmd -y -p node@22 -p wrangler@4 -- wrangler secret put GEMINI_API_KEY
```

### Address
Ronie lives at **raunakpatil.com/ronie** (`ronie.html` hands visitors to the site, which keeps `/ronie` in the
address bar); every other page is `/#page`.

## Command centre (raunakpatil.com/hq)
`hq.html` is a private dashboard of what visitors do on the site, in the site's own look. Five tabs: **Overview**
(visitors, visits, time, traffic, who's on the site now, a dotted world map of cities, countries, sections, where they
came from, devices, when they visit, the networks they visit from), **People** (everyone seen, named ones first: name,
email and company if they gave them to Ronie, place, network, device, visits; click someone for their whole story,
add notes, or forget them), **Ronie** (every conversation, word for word, topics, opening questions, and a briefing
Ronie writes from the period's questions), **Radar** (searches, searches that found nothing, Ask Radar questions and
what it picked, cards flipped, tools visited and saved, filters, headlines and models opened), **Work** (projects, case
studies and certificates opened, links followed out, every button clicked). `hq.html?demo` shows made-up data.

How it works: `js/track.js` (on every page, and on the `/ai-tools` pages) keeps a random visitor id in
`localStorage` and sends small batches of events to Ronie's worker (`POST /t`); `/chat` logs each question and answer
itself. The worker (`worker/src/analytics.js`) keeps them in a D1 database, adding the city, region, country and
network Cloudflare reads from the visitor's IP address (the address itself is never stored), and skips bots. The
dashboard reads it through `/admin/*`, which needs the `ADMIN_TOKEN` passphrase. Opening HQ once switches tracking off
for that browser (`rp-notrack` in `localStorage`), and visitors with Do Not Track on aren't tracked.

One-time setup, from `worker/` (Node 22, as for deploying Ronie):

```
npx -y -p node@22 -p wrangler@4 -- wrangler d1 create ronie-analytics
```
Paste the `database_id` it prints into `wrangler.toml` and uncomment the `[[d1_databases]]` lines there. Then set the
passphrase (any long random string; HQ asks for it) and deploy:

```
npx -y -p node@22 -p wrangler@4 -- wrangler secret put ADMIN_TOKEN
npx -y -p node@22 -p wrangler@4 -- wrangler deploy
```
**Affiliate links** (HQ → Affiliate links): every tool on Radar is listed there, searchable (hand-picked, Top 50,
Product Hunt, everything, the ones with your link, paid ones), each with its website and **Find program ↗** (a search
for its affiliate program). Sign up, paste your link into the tool's row (and, if you like, the button's words), Save.
On Radar that tool's ↗ and its Ask Radar answer then go through your link (`rel="sponsored"`), and the back of its
card gets a "Try …" button to it; Radar never says "affiliate" anywhere. They also join Radar's **Top 50**: the first four picks stay
(ChatGPT, Claude, Gemini, Grok), then the tools with your link, in the order you added them, then the rest of the picks
(still 50; the last picks drop off). Removing a link and adding it again puts it at the end. The links live in the worker's database
(`affiliates` table), which Radar reads from `GET /aff` on every visit (cached five minutes), so nothing needs
deploying. HQ shows how often each link was followed. The `/ai-tools` pages are static and keep the tools' own links.

The tables create themselves on the first event. Until the database exists the worker simply ignores the beacon.
Since the site now records names, emails and approximate locations, the site should say so (a line in Ronie's
first message or the footer, e.g. "This site keeps anonymous visit statistics and what you tell Ronie").

### The jukebox tile
The dashboard's jukebox is a turntable drawn live in dots by `initJuke` in `js/main.js`; it opens
[raunakpatil/jukebox](https://github.com/raunakpatil/jukebox).

### The project films
Every project's card plays a short film when it's opened (`video` / `videoPoster` in `js/data.js`, files in `media/films`). They're
built from the projects' own screens with HyperFrames and GSAP; the sources, scores and render scripts are kept outside this repo.
The four opening stills (night flight, parcel, resumes, iceberg) were generated with Google Flow; the ship is the app's own 3D model.
Sound effects: Pixabay (Pixabay Content License). The panther in the Jukebox film is based on
[black panther](https://sketchfab.com/3d-models/black-panther-7fca11c89cca4362a525c891a8345112) by kenchoo, itself based on a model by
NMC BC, both CC BY 4.0, modified.
