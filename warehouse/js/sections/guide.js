// Chapter 11 · Build it yourself: a checklist with copyable commands (progress saved locally).
import { $, h } from '../lib/ui.js';

const REPO = 'https://github.com/raunakpatil/olist-ecommerce-data-warehouse';
const STEPS = [
  { t: 'Install the tools', why: 'Docker Desktop runs Postgres; Python runs dbt, the dashboard and the model; Git fetches the code.', cmd: 'winget install Docker.DockerDesktop\nwinget install Python.Python.3.13\nwinget install Git.Git', out: 'Mac/Linux: install Docker Desktop, Python 3.11+ and Git from their websites.' },
  { t: 'Get the code', why: 'Everything (SQL, dbt, scripts, docs) is in one repository.', cmd: `git clone ${REPO}.git\ncd olist-ecommerce-data-warehouse`, out: 'You now have the sql/, dbt/, scripts/ and docs/ folders.' },
  { t: 'Download the data', why: 'The 9 CSV files (~120 MB) come from Kaggle and are not stored in Git.', cmd: '# Download "Brazilian E-Commerce Public Dataset by Olist" from Kaggle\n# and unzip the 9 CSV files into data/raw/', out: 'data/raw/ should contain olist_orders_dataset.csv and 8 more.' },
  { t: 'Start Postgres', why: 'One command starts PostgreSQL 17 in a container, with the CSV folder mounted inside it.', cmd: 'copy .env.example .env\ndocker compose up -d', out: 'docker ps shows the container olist_pg as healthy.' },
  { t: 'Build the whole warehouse', why: 'Runs every SQL folder in order: raw load, 56 quality checks, staging, star schema, analytics, benchmarks, security, SCD2, incremental loads.', cmd: '.\\scripts\\run_all.ps1', out: 'About 2 minutes. Ends with "Pipeline rebuilt in … s". Every check prints PASS.' },
  { t: 'Look inside', why: 'Query the warehouse yourself. Try the analytics views.', cmd: 'docker exec -it olist_pg psql -U olist -d olist_dw\n\nSELECT * FROM analytics.v_monthly_kpis;', out: '20 months of orders, revenue and growth.' },
  { t: 'Run the dbt version', why: 'The same pipeline in dbt, with 110 tests, including one proving both versions agree.', cmd: 'python -m venv .venv\n.\\.venv\\Scripts\\pip install -r dbt\\requirements.txt\n.\\scripts\\run_dbt.ps1 deps\n.\\scripts\\run_dbt.ps1 build', out: 'Done. PASS=110 WARN=0 ERROR=0' },
  { t: 'Build the dashboard and the model', why: 'Python reads the analytics views and writes an HTML dashboard, then trains the repeat-purchase model.', cmd: '.\\.venv\\Scripts\\pip install -r ml\\requirements.txt\n.\\.venv\\Scripts\\python dashboard\\build_dashboard.py\n.\\.venv\\Scripts\\python ml\\repeat_purchase_model.py', out: 'docs/dashboard.html and docs/repeat_purchase_model.md are regenerated.' },
  { t: 'Orchestrate it with Dagster', why: 'See the whole project as one graph of assets with quality checks, and run it with one click.', cmd: '.\\.venv\\Scripts\\pip install -r orchestration\\requirements.txt\n.\\scripts\\run_dagster.ps1 dev', out: 'Open http://localhost:3000 and materialize the full_refresh job.' },
  { t: 'Rebuild this explorer site', why: 'The site reads two JSON files exported from your own warehouse.', cmd: '.\\.venv\\Scripts\\python site\\build_data.py\npython -m http.server 8765 --directory site', out: 'Open http://localhost:8765 to explore your own build.' },
];
const KEY = 'olist-explorer-guide';

export function init() {
  const done = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
  const save = () => { localStorage.setItem(KEY, JSON.stringify([...done])); $('#guide-progress').style.width = `${(done.size / STEPS.length) * 100}%`; };
  $('#guide').replaceChildren(...STEPS.map((s, i) => {
    const step = h('div', { class: `gstep${done.has(i) ? ' done' : ''}` });
    const num = h('button', { class: 'num', text: done.has(i) ? '✓' : String(i + 1), 'aria-label': `Mark step ${i + 1} done`,
      onclick: () => {
        if (done.has(i)) done.delete(i); else done.add(i);
        step.classList.toggle('done', done.has(i)); num.textContent = done.has(i) ? '✓' : String(i + 1); save();
      } });
    const pre = h('pre', { class: 'sql', text: s.cmd });
    const copy = h('button', { text: 'Copy', onclick: async () => { await navigator.clipboard.writeText(s.cmd.split('\n').filter((l) => !l.startsWith('#')).join('\n')); copy.textContent = 'Copied ✓'; setTimeout(() => { copy.textContent = 'Copy'; }, 1500); } });
    step.append(num, h('div', {}, h('h4', { text: s.t }), h('div', { class: 'small muted', text: s.why }),
      h('div', { class: 'cmd' }, pre, copy), h('div', { class: 'out', text: `Expect: ${s.out}` })));
    return step;
  }));
  save();
}
