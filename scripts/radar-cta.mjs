// Radar's two ways for visitors to stay in touch, shared by scripts/build-seo-pages.mjs (/ai-tools) and
// scripts/build-radar-page.mjs (/radar):
// - the email signup line, on every Radar page. Its form is the newsletter's own embed code, pasted as-is from beehiiv
//   into data/newsletter-embed.html; while that file holds only its note, the line is left out everywhere.
// - the submit-a-tool form, on the hub (/ai-tools/). It sends to Ronie's worker (POST /submit, worker/src/analytics.js),
//   and the submissions are listed in the command centre (hq.html → Radar).
import { readFileSync } from 'node:fs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const WORKER = 'https://ronie-chat.ronie-chat.workers.dev';

export const NEWSLETTER_EMBED = (() => {
  try { return readFileSync(at('data/newsletter-embed.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim(); } catch { return ''; }
})();

// the one line, then the form
export const signup = () => (NEWSLETTER_EMBED ? `
      <aside class="rd-signup" id="signup" aria-label="Radar by email">
        <p class="rd-signup-line"><b>Get the best new AI tools, tested by Raunak.</b> <span>Free, by email. Unsubscribe any time.</span></p>
        <div class="rd-signup-form">${NEWSLETTER_EMBED}</div>
      </aside>` : '');

// name, link, category, the maker's email; a hidden field that only bots fill in. Without the script it still posts
// (the worker sends the browser back here, to #submit-a-tool, with ?submitted=1).
export const submitForm = (cats) => `
      <section class="rd-submit" id="submit-a-tool" aria-labelledby="rd-submit-h">
        <div class="tl-sec-head pg-sec"><h2 id="rd-submit-h">Submit an AI tool</h2><span>free</span></div>
        <p class="pg-sub">Made an AI tool? Send it in. Raunak reads every one, and if it's listed you'll get an email with its Radar page and a "Listed on Radar" badge for your site.</p>
        <form class="rd-form" id="rd-form" action="${WORKER}/submit" method="post">
          <label><span>Tool name</span><input name="name" required maxlength="80" autocomplete="off"></label>
          <label><span>Link</span><input name="url" type="url" required maxlength="300" placeholder="https://" autocomplete="off"></label>
          <label><span>Category</span><select name="cat" required><option value="">Choose one</option>${Object.entries(cats).map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('')}</select></label>
          <label><span>Your email (the maker's)</span><input name="email" type="email" required maxlength="120" autocomplete="email"></label>
          <label class="rd-hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
          <button class="tl-pill rd-go" type="submit">Submit tool →</button>
          <p class="rd-msg" id="rd-msg" role="status" aria-live="polite"></p>
        </form>
        <p class="rd-fine">Your email is only used to tell you about your listing.</p>
      </section>
      <script>
        (function () {
          var f = document.getElementById('rd-form'), m = document.getElementById('rd-msg');
          var done = function () { f.reset(); f.classList.add('sent'); m.textContent = 'Thanks, it\\'s in. You\\'ll hear back by email if it\\'s listed.'; };
          if (/[?&]submitted=1/.test(location.search)) done();
          f.addEventListener('submit', function (e) {
            if (!window.fetch || !window.FormData) return;
            e.preventDefault();
            var b = f.querySelector('button'); b.disabled = true; m.textContent = 'Sending…';
            var data = {}; new FormData(f).forEach(function (v, k) { data[k] = String(v); });
            fetch(f.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
              .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong'); }); })
              .then(function () { done(); if (window.track) window.track('click', 'submit-tool'); })
              .catch(function (err) { m.textContent = err.message + '. Please try again.'; })
              .then(function () { b.disabled = false; });
          });
        })();
      </script>`;
