// Chapter 10 · Security: switch role, see which schemas it can read (real test results).
import { $, h, fmt } from '../lib/ui.js';

const ROLES = {
  analyst: { title: 'analyst', why: 'BI tools and analysts. Reads the reviewed business views in analytics, and nothing underneath.',
    sql: 'GRANT USAGE ON SCHEMA analytics TO analyst;\nGRANT SELECT ON ALL TABLES IN SCHEMA analytics TO analyst;\nALTER DEFAULT PRIVILEGES IN SCHEMA analytics\n  GRANT SELECT ON TABLES TO analyst;' },
  etl_loader: { title: 'etl_loader', why: 'The pipeline itself: reads and writes raw, staging and warehouse, and creates the analytics views.',
    sql: 'GRANT USAGE, CREATE ON SCHEMA raw, staging, warehouse, analytics TO etl_loader;\nGRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE\n  ON ALL TABLES IN SCHEMA raw, staging, warehouse TO etl_loader;' },
  seller_portal: { title: 'seller_portal', why: 'A seller-facing app. One database role for all sellers; row-level security shows each seller only their own sales.',
    sql: "ALTER TABLE portal.seller_sales ENABLE ROW LEVEL SECURITY;\nCREATE POLICY seller_sees_own_rows ON portal.seller_sales\n  FOR SELECT TO seller_portal\n  USING (seller_id = current_setting('app.seller_id', true));" },
};
const SCHEMAS = ['raw', 'warehouse', 'analytics', 'portal'];

export function init(section, data) {
  const tests = data.security.tests;
  let role = 'analyst';
  const result = (r, target) => tests.find((t) => t.role === r && t.target === target)?.result || 'not tested';

  function render() {
    $('#sec-roles').replaceChildren(...Object.keys(ROLES).map((r) => h('button', { class: 'chip', 'aria-pressed': String(r === role), text: r, onclick: () => { role = r; render(); } })));
    $('#sec-schemas').replaceChildren(...SCHEMAS.map((s) => {
      const res = result(role, s), ok = res.startsWith('allowed');
      return h('div', { class: `schema ${ok ? 'allowed' : res === 'denied' ? 'denied' : ''}` },
        h('div', { class: 'nm', text: s }),
        h('div', { class: 'st', text: ok ? `✓ ${res}` : res === 'denied' ? '✗ permission denied' : '–' }));
    }));
    $('#sec-seller').hidden = role !== 'seller_portal';
    if (role === 'seller_portal') seller();
    $('#sec-panel').replaceChildren(
      h('h3', { text: ROLES[role].title }),
      h('p', { class: 'small muted', text: ROLES[role].why }),
      h('pre', { class: 'sql', text: ROLES[role].sql }),
      h('p', { class: 'small muted', text: 'Every result here was produced by running a query AS the role inside a sub-transaction that is always rolled back, so a test that is wrongly allowed leaves no trace. The project\'s own suite of 11 permission tests passes.' }));
  }
  function seller() {
    const set = $('#sec-setting').checked;
    const res = result('seller_portal', set ? 'portal' : 'portal (no seller set)');
    const n = Number((res.match(/\((\d+) rows\)/) || [])[1] || 0);
    $('#sec-seller-out').replaceChildren(
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'rows in the table' }), h('div', { class: 'v', text: fmt.int(data.security.total_rows) })),
      h('div', { class: 'readout' }, h('div', { class: 'k', text: 'rows this seller sees' }), h('div', { class: 'v', text: fmt.int(n) })),
      h('div', { class: 'small muted', style: 'grid-column:1/-1', text: set
        ? 'The policy filters every query to this seller\'s own sales.'
        : 'Forgot to say which seller? The policy shows NOTHING, not everything. Failing closed is the safe default.' }));
  }
  $('#sec-setting').addEventListener('change', seller);
  render();
}
