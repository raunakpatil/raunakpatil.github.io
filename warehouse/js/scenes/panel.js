// The interview room: three interviewers behind a desk. They blink, follow your pointer, nod or frown,
// and a small machine prints your offer, one line for every point you earn.
import { createStage, THREE } from '../lib/stage.js';
import { studio } from './coil.js';
import { folk as people } from './folk.js';
import { calm } from '../lib/ui.js';

export const PANEL = [
  { name: 'Bia', job: 'Recruiter', hex: '#ff9de6' },
  { name: 'Téo', job: 'Senior analyst', hex: '#5fdcc0' },
  { name: 'Dr. Lima', job: 'Head of data', hex: '#ff8358' },
];
const GAP = 3.5;

export function panel(box) {
  const stage = createStage(box, { camera: [0, 1.55, 8.4], target: [0, 1.2, 0], fov: 30, orbit: false, night: true, shadows: true, designAspect: 1.05 }), { scene, camera, renderer } = stage;
  const env = studio(renderer), still = calm(), { person, gloss, add, ball } = people(THREE, env);
  const folk = PANEL.map((_, i) => { const p = person(i); p.g.position.set((i - 1) * GAP, 0, -0.55); scene.add(p.g); return Object.assign(p, { blink: 1 + i * 0.9, look: new THREE.Vector2(), mood: 'idle', at: 0, m: { smile: 0.7, brow: 0, lean: 0, tilt: 0 } }); });

  // ---- desk, lamp and the offer machine ----
  add(new THREE.BoxGeometry(14, 0.22, 1.9), gloss(0x5546f5, { roughness: 0.25 }), [0, -0.05, 0.95], scene); add(new THREE.BoxGeometry(14, 2, 0.12), gloss(0x3f31c9), [0, -1.1, 1.8], scene);
  const floor = add(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0x21167a, roughness: 0.9 }), [0, 0, -4.2], scene); floor.castShadow = false;
  const back = new THREE.Group(); scene.add(back); [0xff8358, 0xa897ff, 0x5fdcc0, 0xc8fb5b].forEach((c, i) => { for (let k = 0; k < 3; k++) { const r = add(new THREE.TorusGeometry(0.5 + (i * 7 + k * 3) % 4 * 0.12, 0.05, 12, 60), new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.7, roughness: 0.2, envMap: env }), [-7.5 + (i * 3 + k) * 1.36, 2.7 + Math.sin(i * 2.1 + k * 1.7) * 0.7, -3.3], back); r.castShadow = false; } });
  const mach = new THREE.Group(); mach.position.set(1.32, 0.06, 1.28); scene.add(mach);
  add(new THREE.CapsuleGeometry(0.2, 0.66, 8, 20), gloss(0xffffff), [0, 0.2, 0], mach, [1, 1, 1.25]).rotation.z = Math.PI / 2; const lamp = add(ball, new THREE.MeshBasicMaterial({ color: 0xc8fb5b }), [0.38, 0.27, 0.2], mach, 0.045); lamp.castShadow = false;
  const LEN = 2.5, WID = 0.66, tex = document.createElement('canvas'); tex.width = 330; tex.height = 1250; const g2 = tex.getContext('2d'), map = new THREE.CanvasTexture(tex); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 60), new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.75 })); paper.castShadow = true; mach.add(paper); let long = 0, want = 0.3, lines = [];
  const ink2 = () => { g2.fillStyle = '#fff'; g2.fillRect(0, 0, 330, 1250); g2.fillStyle = '#c8fb5b'; g2.fillRect(0, 0, 330, 120); g2.fillStyle = '#0d0b2e'; g2.font = '800 56px Barlow'; g2.fillText('OFFER', 26, 80); lines.forEach(([t, ok], i) => { const y = 176 + i * 84; g2.fillStyle = ok === 2 ? '#0b7d5c' : ok ? '#8a4a00' : '#d92b45'; g2.font = '800 40px Barlow'; g2.fillText(ok === 2 ? '✓' : ok ? '½' : '×', 24, y); g2.fillStyle = '#0d0b2e'; g2.font = '600 32px Barlow'; g2.fillText(t.length > 15 ? `${t.slice(0, 14)}…` : t, 74, y - 2); g2.fillStyle = '#cdc8ea'; for (let x = 20; x < 310; x += 16) g2.fillRect(x, y + 26, 8, 3); }); map.needsUpdate = true; };
  const roll = () => { const pos = paper.geometry.attributes.position, uv = paper.geometry.attributes.uv; for (let r = 0; r <= 60; r++) { const s = r / 60 * long, bend = Math.max(0, s - 0.55), a = Math.min(2.6, bend * 0.95), y = 0.34 + Math.min(s, 0.55) + (bend ? Math.sin(a) / 0.95 : 0), z = bend ? -(1 - Math.cos(a)) / 0.95 : 0; for (let c = 0; c < 2; c++) { const k = r * 2 + c; pos.setXYZ(k, (c - 0.5) * WID, y, z); uv.setXY(k, c, 1 - (long - s) / LEN); } } pos.needsUpdate = uv.needsUpdate = true; paper.geometry.computeVertexNormals(); };
  ink2(); document.fonts?.load('800 56px Barlow').then(ink2).catch(() => {});

  const spot = new THREE.SpotLight(0xffffff, 60, 14, 0.42, 0.7); spot.position.set(0, 6.2, 4.4); scene.add(spot, spot.target);
  let now = 0, camX = -GAP, aim = -GAP; const ptr = new THREE.Vector2(); addEventListener('pointermove', (e) => { if (!stage.isVisible()) return; const r = box.getBoundingClientRect(); ptr.set(Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 700)), Math.max(-1, Math.min(1, (r.top + r.height * 0.45 - e.clientY) / 500))); }, { passive: true });
  const MOOD = { idle: { smile: 0.55, brow: 0, lean: 0, tilt: 0 }, ask: { smile: 0.5, brow: 0.06, lean: 0.16, tilt: 0.07 }, yes: { smile: 1.25, brow: 0.09, lean: 0.1, tilt: 0 }, half: { smile: 0.75, brow: 0.03, lean: 0.04, tilt: -0.1 }, no: { smile: -0.5, brow: -0.05, lean: 0, tilt: 0.05 }, party: { smile: 1.4, brow: 0.12, lean: 0.05, tilt: 0 } };
  stage.onTick((dt, t) => {
    const k = still ? 1 : 1 - Math.exp(-dt * 5); camX += (aim - camX) * k; const wide = camera.aspect > 1.5 ? 0.35 : 0.5; camera.position.x = camX + wide; camera.lookAt(camX + wide, 1.22, 0); mach.position.x = camX + 1.32; spot.position.x = camX; spot.target.position.set(camX, 1, 0);
    if (!still) back.children.forEach((r, i) => { r.rotation.set(t * 0.3 + i, t * 0.42 + i * 0.7, 0); });
    folk.forEach((p, i) => {
      const on = i === now, to = MOOD[p.mood], a = t - p.at, m = p.m, v = p.v; for (const n in m) m[n] += (to[n] - m[n]) * (still ? 1 : 1 - Math.exp(-dt * 9));
      const side = Math.max(-1, Math.min(1, (camX - p.g.position.x) * 0.22)); p.look.lerp(on ? ptr : new THREE.Vector2(side, 0), k * 0.7);
      p.blink -= dt; if (p.blink < -0.13) p.blink = 1.6 + Math.random() * 3.4; const lid = p.blink < 0 && !still ? 0.08 : m.smile > 1.1 ? 0.62 : 1, clap = (p.mood === 'yes' && a < 1.2) || p.mood === 'party';
      Object.assign(v, { smile: m.smile, brow: m.brow, lean: m.lean * (on ? 1 : 0.2), tilt: m.tilt + (still ? 0 : Math.sin(t * 0.9 + i) * 0.015), lx: p.look.x, ly: p.look.y,
        nod: p.mood === 'yes' && a < 1.1 ? Math.sin(a * 13) * 0.13 * (1.1 - a) : 0, turn: p.mood === 'no' && a < 0.9 ? Math.sin(a * 15) * 0.2 * (0.9 - a) : 0, jump: still ? 0 : (p.mood === 'party' ? Math.abs(Math.sin(t * 5 + i)) * 0.24 : 0) + Math.sin(t * 1.6 + i * 2) * 0.014 });
      v.lid += (lid - v.lid) * Math.min(1, dt * 40); v.hx += ((clap && !still ? 0.12 + 0.13 * Math.abs(Math.sin(t * 14)) : 0.52) - v.hx) * Math.min(1, dt * 22); v.hy += ((clap ? 0.72 : 0.17) - v.hy) * Math.min(1, dt * 12); p.pose();
    });
    if (Math.abs(want - long) > 0.002) { long += (want - long) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); roll(); mach.position.y = 0.06 + (still ? 0 : Math.sin(t * 70) * 0.006); } lamp.material.color.set(Math.abs(want - long) > 0.05 && Math.sin(t * 20) > 0 ? 0xff8358 : 0xc8fb5b);
  });
  roll();
  const mood = (m, i = now) => { folk[i].mood = m; folk[i].at = time; };
  let time = 0; stage.onTick((dt, t) => { time = t; }); 
  return { to(i) { folk.forEach((p, j) => { if (j !== i) p.mood = 'idle'; }); now = i; aim = (i - 1) * GAP; mood('ask', i); }, mood, print(text, ok) { lines.push([text, ok]); ink2(); want = Math.min(LEN, 0.3 + lines.length * 0.168 + 0.16); }, clear() { lines = []; ink2(); want = 0.3; }, party() { folk.forEach((p, i) => { mood('party', i); }); } };
}
