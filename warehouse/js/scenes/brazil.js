// A million GPS points become one point per zip code, on a 3D map of Brazil.
import { createStage, THREE, ease } from '../lib/stage.js';
import { h, btn, fmt, legend, facts, HEX } from '../lib/ui.js';

export function brazil(container, panel, geo) {
  const thin = container.clientWidth < 600, K = 0.55;
  const stage = createStage(container, { camera: [-1.6, 27, 13], target: [-1.6, 0, 0.6], fov: 42, maxPolar: 1.2, night: true, designAspect: thin ? 0.9 : 1.2 });
  const px = (lng) => (lng + 51) * K, pz = (lat) => -(lat + 14) * K, inside = (a, b) => a >= -34 && a <= 5.3 && b >= -74 && b <= -34;
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fillStyle = '#fff'; g.fill(); return new THREE.CanvasTexture(c); })();
  const cloud = (n, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true, map: tex, alphaTest: 0.5 })); p.frustumCulled = false; stage.scene.add(p); return p; };
  const Z = geo.zips, base = cloud(Z.length, 0.2), bp = base.geometry.attributes.position.array, bc = base.geometry.attributes.color.array;
  const ramp = ['#5a4fd6', '#7d74ff', '#5fc3e8', '#6fe3cb', '#a9f08e', '#e2ff9a'].map((c) => new THREE.Color(c)), faint = new THREE.Color('#4a3fb8');
  Z.forEach(([lat, lng], i) => bp.set([px(lng), 0, pz(lat)], i * 3));
  const shade = (full) => { Z.forEach((z, i) => (full ? ramp[Math.min(5, Math.floor(Math.log2(z[3] + 1) / 1.3))] : faint).toArray(bc, i * 3)); base.geometry.attributes.color.needsUpdate = true; };
  const near = geo.raw.filter(([a, b]) => inside(a, b)), lost = geo.raw.filter(([a, b]) => !inside(a, b));
  const dots = cloud(near.length, 0.28), dp = dots.geometry.attributes.position.array, dc = dots.geometry.attributes.color.array, from = near.map(([a, b]) => [px(b), pz(a)]), to = near.map((r) => (Z[r[2]] ? [px(Z[r[2]][1]), pz(Z[r[2]][0])] : [px(r[1]), pz(r[0])]));
  const A = new THREE.Color('#ff8358'), B = new THREE.Color(HEX.staging), c = new THREE.Color();
  const put = (k) => { from.forEach((f, i) => { dp[i * 3] = f[0] + (to[i][0] - f[0]) * k; dp[i * 3 + 1] = 0.08 + Math.sin(k * Math.PI) * (1.2 + (i % 7) * 0.12); dp[i * 3 + 2] = f[1] + (to[i][1] - f[1]) * k; c.copy(A).lerp(B, k).toArray(dc, i * 3); }); dots.geometry.attributes.position.needsUpdate = true; dots.geometry.attributes.color.needsUpdate = true; };
  let k = 0, goal = 0; stage.onTick((dt) => { if (k !== goal) { k = goal > k ? Math.min(1, k + dt / 2) : Math.max(0, k - dt / 0.8); put(ease.inOutCubic(k)); } });
  const zips = new Set(near.map((r) => r[2])).size;
  const say = (mode) => {
    dots.visible = mode !== 'all'; shade(mode === 'all');
    const T = { raw: ['As it arrived', `Orange dots are ${fmt.int(near.length)} real GPS readings for ${zips} zip codes. Many readings per zip code, none of them quite the same.`], one: ['One point per zip code', 'Every zip code keeps its median position. Points that landed outside Brazil were dropped first.'], all: ['The whole country', `All ${fmt.int(Z.length)} zip codes. Brighter means more customers. You can see São Paulo and Rio straight away.`] }[mode];
    panel.replaceChildren(h('h3', { text: T[0] }), h('p', { text: T[1] }), facts(mode === 'all' ? [['zip codes on the map', fmt.int(Z.length)], ['GPS rows they came from', fmt.compact(geo.raw_rows)]] : [['dots', fmt.int(mode === 'raw' ? near.length : zips)], ['outside Brazil, removed', lost.length]]),
      legend(mode === 'all' ? [['few customers', HEX.raw && '#5a4fd6'], ['many', '#e2ff9a']] : [['GPS reading', '#ff8358'], ['median', HEX.staging]]),
      h('div', { class: 'row' }, btn(mode === 'raw' ? 'Collapse to one per zip code' : 'Show the raw points', () => { goal = mode === 'raw' ? 1 : 0; if (mode === 'all') { k = 0; put(0); goal = 0; } say(mode === 'raw' ? 'one' : 'raw'); }, 'go'), mode !== 'all' && btn('Show every zip code', () => say('all'), 'slim')));
  };
  put(0); say('raw');
}
