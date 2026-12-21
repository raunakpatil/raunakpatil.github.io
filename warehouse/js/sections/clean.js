// Chapter 4 · Cleaning: the city cleaner (a JS port of staging.clean_city) and
// the geolocation collapse (1M GPS points -> one median point per zip), in 3D.
import { createStage, THREE, ease } from '../lib/stage.js';
import { $, h, fmt, wireTabs, highlightSQL, COLORS } from '../lib/ui.js';

// ---- the cleaning rule, step by step (same order as the SQL function) ----
const STATES = 'ac|al|ap|am|ba|ce|df|es|go|ma|mt|ms|mg|pa|pb|pr|pe|pi|rj|rn|rs|ro|rr|sc|sp|se|to';
const unaccent = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const STEPS = [
  ['Repair encoding leftovers and odd apostrophes', (s) => s.replaceAll('&oacute;', 'o').replaceAll('%26apos%3b', "'").replace(/[´`]/g, "'")],
  ['Lowercase and strip accents', (s) => unaccent(s).toLowerCase()],
  ['Drop a "(district)" in brackets', (s) => s.replace(/\s*\(.*$/, '')],
  ['Drop anything after / \\ or a comma', (s) => s.replace(/\s*[/\\,].*$/, '')],
  ['Drop " - sc" style suffixes', (s) => s.replace(/\s+-\s+.*$/, '')],
  ['Drop a glued-on state like "-pr"', (s) => s.replace(new RegExp(`-(${STATES})$`), '')],
  ['Tidy spaces and leading junk', (s) => s.replace(/^[^a-z0-9]+/, '').replace(/\s+/g, ' ').trim()],
];

const SQL = `CREATE OR REPLACE FUNCTION staging.clean_city(p_city TEXT)
RETURNS TEXT LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE c TEXT := p_city;
BEGIN
  c := replace(c, '&oacute;', 'o');              -- encoding leftovers
  c := translate(c, '´\`', '''''');               -- odd apostrophes
  c := lower(public.unaccent(c));                -- 'São Paulo' -> 'sao paulo'
  c := regexp_replace(c, '\\s*\\(.*$', '');         -- '(porto seguro)'
  c := regexp_replace(c, '\\s*[/\\\\,].*$', '');      -- '/sp', ', brasil'
  c := regexp_replace(c, '\\s+-\\s+.*$', '');        -- ' - sc'
  c := regexp_replace(c, '-(ac|al|...|to)$', ''); -- 'andira-pr'
  c := btrim(regexp_replace(c, '\\s+', ' ', 'g'));
  RETURN NULLIF(c, '');
END $$;

-- then, in stg_sellers: unknown name? trust the zip code
CASE WHEN known.city IS NULL AND geo.city IS NOT NULL
     THEN geo.city ELSE cleaned.city END`;

export function init(section, data) {
  initCleaner(data);
  initMap(data);
}

function initCleaner(data) {
  const known = new Set(data.known_cities);
  const input = $('#city-input'), zipIn = $('#zip-input');
  const picks = ['sp / sp', 'sao paluo', '04482255', 'vendas@creditparts.com.br', 'sbc/sp', 'auriflama/sp',
    "arraial d'ajuda (porto seguro)", 'novo hamburgo, rio grande do sul, brasil', 'belo horizont', 'santa barbara d´oeste', 'lages - sc', 'curitiba'];
  const examples = picks.map((p) => data.messy_sellers.find((m) => m.raw_city === p)).filter(Boolean);
  $('#city-examples').replaceChildren(
    h('span', { class: 'small muted', text: 'Real seller entries: ' }),
    ...examples.map((ex) => h('button', { class: 'chip', text: ex.raw_city, onclick: () => { input.value = ex.raw_city; zipIn.value = ex.zip; run(); } })),
  );
  const pre = $('#city-sql-code');
  pre.innerHTML = highlightSQL(SQL);
  wireTabs(pre.closest('.panel'));

  function run() {
    let s = input.value;
    const rows = [h('div', { class: 'row' }, h('div', { class: 'dot', text: '·' }),
      h('div', {}, h('div', { class: 'what', text: 'As typed by the seller' }), h('div', { class: 'val', text: JSON.stringify(s) })))];
    STEPS.forEach(([what, fn], i) => {
      const next = fn(s);
      const changed = next !== s;
      rows.push(h('div', { class: `row${changed ? ' changed' : ''}` }, h('div', { class: 'dot', text: String(i + 1) }),
        h('div', {}, h('div', { class: 'what', text: what + (changed ? '' : ' (no change)') }),
          h('div', { class: 'val' }, changed ? h('del', { text: s }) : null, changed ? '  →  ' : '', next))));
      s = next;
    });
    $('#city-trace').replaceChildren(...rows);

    const cleaned = s;
    const isKnown = cleaned.length >= 3 && known.has(cleaned);
    const zip = zipIn.value.trim().padStart(5, '0');
    const geo = data.zip_city[zip];
    const card = h('div', { class: `result-card${!isKnown && geo ? ' fallback' : ''}` });
    if (isKnown) {
      card.append(h('div', { class: 'small muted', text: '✓ A real city name' }), h('div', { class: 'city', text: cleaned }),
        h('div', { class: 'small', text: `Found among ${fmt.int(known.size)} city names in the geolocation data, so we keep it.` }));
    } else if (geo) {
      card.append(h('div', { class: 'small muted', text: `✗ "${cleaned || '(empty)'}" isn't a known city → trust zip ${zip}` }),
        h('div', { class: 'city', text: `${geo[0]}, ${geo[1]}` }),
        h('div', { class: 'small', text: 'Zip codes were validated by the system; free-text cities were not.' }));
    } else {
      card.append(h('div', { class: 'small muted', text: '✗ Unknown city, and no zip to fall back on' }), h('div', { class: 'city', text: cleaned || '(empty)' }),
        h('div', { class: 'small', text: 'We keep the cleaned text. Try a zip like 03363 or 04557.' }));
    }
    $('#city-result').replaceChildren(h('div', { class: 'small muted', text: 'Result in staging.stg_sellers' }), card);
  }
  input.addEventListener('input', run);
  zipIn.addEventListener('input', run);
  run();
}

async function initMap(data) {
  const geo = await fetch('data/geo.json').then((r) => r.json());
  const stage = createStage($('#geo-stage'), { camera: [3.5, 30, 15], target: [3.5, 0, -5.5], fov: 42, maxPolar: 1.25 });
  const { scene } = stage;
  const K = 0.55;
  const px = (lng) => (lng + 51) * K, pz = (lat) => -(lat + 14) * K;

  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    return new THREE.CanvasTexture(c);
  })();
  const pointsOf = (n, size) => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geom.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const mat = new THREE.PointsMaterial({ size, vertexColors: true, map: dotTex, alphaTest: 0.5, sizeAttenuation: true });
    return new THREE.Points(geom, mat);
  };

  // all zip centroids: the "map" (faint) and the final state (sequential blue by customers)
  const Z = geo.zips.length;
  const zipPts = pointsOf(Z, 0.22);
  const ramp = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'].map((c) => new THREE.Color(c));
  const faint = new THREE.Color(0xdcd8cf);
  const zp = zipPts.geometry.attributes.position.array, zc = zipPts.geometry.attributes.color.array;
  geo.zips.forEach(([lat, lng], i) => { zp[i * 3] = px(lng); zp[i * 3 + 1] = 0; zp[i * 3 + 2] = pz(lat); });
  const custBin = (n) => (n <= 0 ? 0 : Math.min(6, Math.floor(Math.log2(n + 1))));
  function colorZips(mode) {
    geo.zips.forEach((z, i) => {
      const c = mode === 'all' ? ramp[custBin(z[3])] : faint;
      zc[i * 3] = c.r; zc[i * 3 + 1] = c.g; zc[i * 3 + 2] = c.b;
    });
    zipPts.geometry.attributes.color.needsUpdate = true;
  }
  scene.add(zipPts);

  // raw sample points: start at their GPS position, can collapse to their zip median
  const R = geo.raw.length;
  const rawPts = pointsOf(R, 0.3);
  rawPts.position.y = 0.05;
  const rp = rawPts.geometry.attributes.position.array, rc = rawPts.geometry.attributes.color.array;
  const from = new Float32Array(R * 3), to = new Float32Array(R * 3), outlier = new Uint8Array(R);
  const orange = new THREE.Color(COLORS.analytics), red = new THREE.Color(COLORS.crit), blue = new THREE.Color(COLORS.raw);
  let outliers = 0;
  geo.raw.forEach(([lat, lng, zi], i) => {
    from[i * 3] = px(lng); from[i * 3 + 2] = pz(lat);
    const out = !(lat >= -34 && lat <= 5.3 && lng >= -74 && lng <= -34);
    outlier[i] = out ? 1 : 0; outliers += out;
    const z = geo.zips[zi];
    to[i * 3] = z ? px(z[1]) : from[i * 3]; to[i * 3 + 2] = z ? pz(z[0]) : from[i * 3 + 2];
  });
  scene.add(rawPts);

  // the farthest outlier gets a callout (a São Paulo zip in the Canary Islands)
  let far = 0;
  geo.raw.forEach(([lat, lng], i) => { if (outlier[i] && lng > geo.raw[far][1]) far = i; });
  const callout = stage.label(`<b>${geo.raw[far][0].toFixed(1)}°, ${geo.raw[far][1].toFixed(1)}°</b><br><span class="n">a Brazilian zip plotted off Africa</span>`, { className: 'label3d', html: true });
  callout.position.set(from[far * 3], 0.6, from[far * 3 + 2]);
  scene.add(callout);
  const grid = new THREE.GridHelper(80, 40, 0xe6e2d8, 0xefece4);
  grid.position.set(8, -0.02, -6);
  scene.add(grid);

  let mode = 'raw', t = 0, target = 0;
  function setRawColors(k) {
    for (let i = 0; i < R; i++) {
      const c = outlier[i] ? red.clone().lerp(new THREE.Color(0xfbfaf7), k) : orange.clone().lerp(blue, k);
      rc[i * 3] = c.r; rc[i * 3 + 1] = c.g; rc[i * 3 + 2] = c.b;
      const m = outlier[i] ? 0 : k;
      rp[i * 3] = from[i * 3] + (to[i * 3] - from[i * 3]) * m;
      rp[i * 3 + 2] = from[i * 3 + 2] + (to[i * 3 + 2] - from[i * 3 + 2]) * m;
      rp[i * 3 + 1] = outlier[i] ? k * 4 : Math.sin(m * Math.PI) * 0.8;
    }
    rawPts.geometry.attributes.position.needsUpdate = true;
    rawPts.geometry.attributes.color.needsUpdate = true;
  }
  stage.onTick((dt) => {
    if (t === target) return;
    t = target > t ? Math.min(target, t + dt / 2.2) : Math.max(target, t - dt / 1.2);
    setRawColors(ease.inOutCubic(t));
  });

  const sampleZips = new Set(geo.raw.map((r) => r[2])).size;
  function readouts() {
    const items = mode === 'all'
      ? [['zip prefixes', fmt.int(Z)], ['with coordinates', fmt.int(Z)], ['customers mapped', fmt.int(geo.zips.reduce((s, z) => s + z[3], 0))]]
      : [['raw GPS rows', fmt.int(geo.raw_rows)], ['sample shown', fmt.int(R)], [t > 0.5 ? 'collapsed to' : 'zips in sample', `${fmt.int(sampleZips)} pts`], ['outside Brazil', fmt.int(outliers)]];
    $('#geo-readouts').replaceChildren(...items.map(([k, v]) => h('div', { class: 'readout' }, h('div', { class: 'k', text: k }), h('div', { class: 'v', text: v }))));
    const legend = mode === 'all'
      ? [['fewer customers', ramp[1]], ['more customers', ramp[6]]]
      : [['raw GPS point', orange], ['outside Brazil (dropped)', red], ['zip median', blue]];
    $('#geo-legend').replaceChildren(...legend.map(([l, c]) => h('span', {}, h('i', { style: `background:#${c.getHexString()}` }), l)));
    $('#geo-note').textContent = mode === 'all'
      ? 'All 19,010 zip medians, coloured by how many customers live there. The dense dark areas are São Paulo and Rio, where most orders come from.'
      : 'Red points are outside Brazil\'s bounding box. They are dropped before the median is computed. Then every zip keeps exactly one point: its median latitude and longitude.';
  }
  $('#geo-collapse').addEventListener('click', () => { mode = 'raw'; rawPts.visible = true; callout.visible = true; colorZips('raw'); target = 1; setTimeout(readouts, 2300); readouts(); });
  $('#geo-reset').addEventListener('click', () => { mode = 'raw'; rawPts.visible = true; callout.visible = true; colorZips('raw'); target = 0; readouts(); });
  $('#geo-all').addEventListener('click', () => { mode = 'all'; rawPts.visible = false; callout.visible = false; colorZips('all'); readouts(); });
  colorZips('raw');
  setRawColors(0);
  readouts();
}
