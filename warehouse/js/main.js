// Entry point: load the exported data, then start each section only when it
// scrolls near the screen (so 3D scenes don't all start at once).
import { $, $$ } from './lib/ui.js';
import { renderQuizzes } from './quizzes.js';

const SECTIONS = {
  load:      () => import('./sections/hero.js'),
  map:       () => import('./sections/pipeline.js'),
  quality:   () => import('./sections/quality.js'),
  clean:     () => import('./sections/clean.js'),
  model:     () => import('./sections/star.js'),
  analyse:   () => import('./sections/analysis.js'),
  speed:     () => import('./sections/performance.js'),
  dbt:       () => import('./sections/dbt.js'),
  pipelines: () => import('./sections/pipelines.js'),
  secure:    () => import('./sections/security.js'),
  build:     () => import('./sections/guide.js'),
};

async function boot() {
  const data = await fetch('data/site.json').then((r) => r.json());
  $('#gen').textContent = data.generated_at;
  renderQuizzes();

  const started = new Set();
  const start = async (id) => {
    if (started.has(id)) return;
    started.add(id);
    try {
      const mod = await SECTIONS[id]();
      await mod.init(document.getElementById(id), data);
    } catch (err) {
      console.error(`section ${id} failed`, err);
    }
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) start(e.target.id); });
  }, { rootMargin: '600px 0px' });
  Object.keys(SECTIONS).forEach((id) => io.observe(document.getElementById(id)));

  // highlight the current chapter in the top bar
  const links = $$('#steps a');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`));
      const active = links.find((a) => a.classList.contains('active'));
      active && active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(SECTIONS).forEach((id) => spy.observe(document.getElementById(id)));
}

boot();
