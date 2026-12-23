// The opening scene: a phone you can turn. Send our message to a cloud app and it flies out to a server and back;
// send it to Ronie and it drops into the chip inside the phone. In flight mode, only one of them can answer.
import { createStage, THREE } from '../lib/stage.js';
import { studio } from './studio.js';
import { calm } from '../lib/ui.js';

const K = { you: 0x2de2ff, brain: 0x8b5cff, gpu: 0xff3bd4, stay: 0x3dff9a, leave: 0xffb547, bad: 0xff5470 };

export function pocket(container, { message, reply, fact }) {
  const stage = createStage(container, { camera: [0, 1.2, 9.4], target: [0, 0.2, 0], fov: 34, minPolar: 0.9, maxPolar: 2.0, designAspect: 0.9 });
  const { scene, renderer, controls } = stage, env = studio(renderer);
  if (controls) { controls.minAzimuthAngle = -1.1; controls.maxAzimuthAngle = 1.1; controls.enablePan = false; }
  scene.add(new THREE.AmbientLight(0x6b4cff, 0.4));
  const rim = new THREE.PointLight(K.brain, 18, 12); rim.position.set(-3, 2, 2); scene.add(rim);
  const rim2 = new THREE.PointLight(K.gpu, 10, 10); rim2.position.set(3, -2, 1); scene.add(rim2);

  // ---- the phone ----
  const shape = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const phone = new THREE.Group(); phone.position.x = -0.55; scene.add(phone);
  const bodyGeo = new THREE.ExtrudeGeometry(shape(2.5, 5.1, 0.42), { depth: 0.24, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 6, curveSegments: 16 }); bodyGeo.translate(0, 0, -0.12);
  phone.add(new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({ color: 0x15121f, metalness: 0.6, roughness: 0.28, clearcoat: 1, envMap: env, envMapIntensity: 1.1 })));
  const glass = document.createElement('canvas'); glass.width = 600; glass.height = 1220; const g = glass.getContext('2d');
  const tex = new THREE.CanvasTexture(glass); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const screen = new THREE.Mesh(new THREE.ShapeGeometry(shape(2.32, 4.92, 0.34)), new THREE.MeshBasicMaterial({ map: tex })); screen.position.z = 0.19; phone.add(screen);
  // map the shape's UVs to the canvas
  { const uv = screen.geometry.attributes.uv, pos = screen.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2.32 + 0.5, pos.getY(i) / 4.92 + 0.5); }
  // the brain: a chip behind the screen that lights up when Ronie thinks
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.12), new THREE.MeshPhysicalMaterial({ color: 0x1a1530, emissive: K.gpu, emissiveIntensity: 0.05, metalness: 0.4, roughness: 0.3, envMap: env }));
  chip.position.set(0, 0.6, -0.28); phone.add(chip);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const pin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.04), new THREE.MeshBasicMaterial({ color: 0x5a4a8a })); pin.position.set(-0.35 + i * 0.14, 0.6 + s * 0.52, -0.28); phone.add(pin); }

  // ---- the cloud ----
  const cloud = new THREE.Group(); cloud.position.set(1.5, 2.25, -0.8); cloud.scale.setScalar(0.62); scene.add(cloud);
  const cmat = new THREE.MeshPhysicalMaterial({ color: 0xffd08a, emissive: K.leave, emissiveIntensity: 0.22, roughness: 0.55, clearcoat: 0.4, transparent: true, opacity: 1, envMap: env, envMapIntensity: 0.5 });
  // a cartoon cloud: puffs on top of a flat, rounded base
  [[-0.95, 0, 0.5], [-0.35, 0.32, 0.72], [0.4, 0.4, 0.82], [1.1, 0.08, 0.55], [0.1, -0.05, 0.6]].forEach(([x, y, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), cmat); b.position.set(x, y, 0); b.scale.z = 0.62; cloud.add(b); });
  { const base = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.95, 8, 24), cmat); base.rotation.z = Math.PI / 2; base.position.set(0.08, -0.22, 0); base.scale.z = 0.62; cloud.add(base); }
  const cross = new THREE.Group(); [1, -1].forEach((s) => { const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.1), new THREE.MeshBasicMaterial({ color: K.bad })); bar.rotation.z = s * 0.7; cross.add(bar); }); cross.position.z = 0.8; cross.visible = false; cloud.add(cross);
  const label = (text) => { const o = stage.label(text); o.element.className = 'label3d'; return o; };
  const cl = label('a company’s servers'); cl.position.set(0.1, -1.15, 0); cloud.add(cl);
  

  // ---- the message: a glowing capsule that travels ----
  const dot = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.36, 8, 16), new THREE.MeshBasicMaterial({ color: K.you })); dot.rotation.z = Math.PI / 2; dot.visible = false; scene.add(dot);
  const trail = new THREE.PointLight(K.you, 0, 3); dot.add(trail);

  // ---- the screen ----
  const state = { app: 'ronie', flight: false, sent: false, answered: null, thinking: 0 };
  function wrap(text, w) { const words = text.split(' '), lines = []; let l = ''; for (const x of words) { const t = l ? `${l} ${x}` : x; if (g.measureText(t).width > w && l) { lines.push(l); l = x; } else l = t; } if (l) lines.push(l); return lines; }
  function bubbleOn(text, right, y, fill, edge) { g.font = '500 34px Barlow, sans-serif'; const lines = wrap(text, 380), w = Math.min(440, Math.max(...lines.map((x) => g.measureText(x).width)) + 44), hgt = lines.length * 44 + 28, x = right ? 560 - w : 40; g.fillStyle = fill; g.strokeStyle = edge; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, w, hgt, 26); g.fill(); g.stroke(); g.fillStyle = '#f4f2ff'; lines.forEach((ln, i) => g.fillText(ln, x + 22, y + 52 + i * 44)); return y + hgt + 22; }
  function draw() {
    g.fillStyle = '#07060c'; g.fillRect(0, 0, 600, 1220);
    const gr = g.createRadialGradient(300, 200, 10, 300, 300, 700); gr.addColorStop(0, state.app === 'ronie' ? 'rgba(139,92,255,.25)' : 'rgba(255,181,71,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 600, 1220);
    g.fillStyle = '#b3aed0'; g.font = '600 28px Barlow, sans-serif'; g.fillText('9:41', 46, 66);
    if (state.flight) { g.fillStyle = '#ffb547'; g.font = '700 26px "Overpass Mono", monospace'; g.fillText('✈ flight mode', 330, 66); }
    g.fillStyle = '#ffffff'; g.font = '800 52px Barlow, sans-serif'; g.fillText(state.app === 'ronie' ? 'Ronie' : 'Cloud chat', 46, 150);
    g.fillStyle = state.app === 'ronie' ? '#3dff9a' : '#ffb547'; g.beginPath(); g.arc(state.app === 'ronie' ? 216 : 330, 134, 10, 0, 7); g.fill();
    g.fillStyle = '#847ea6'; g.font = '500 26px Barlow, sans-serif'; g.fillText(state.app === 'ronie' ? 'runs on this phone' : 'runs on a company’s servers', 46, 192);
    let y = 260;
    if (state.sent) y = bubbleOn(message, true, y, 'rgba(45,226,255,.16)', '#2de2ff');
    if (state.thinking) { g.fillStyle = state.app === 'ronie' ? '#8b5cff' : '#ffb547'; for (let i = 0; i < 3; i++) { g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(performance.now() / 260 + i)); g.beginPath(); g.arc(70 + i * 34, y + 30, 11, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (state.answered === 'ok') y = bubbleOn(reply, false, y, 'rgba(139,92,255,.18)', '#8b5cff');
    if (state.answered === 'fail') y = bubbleOn('No connection. Try again later.', false, y, 'rgba(255,84,112,.16)', '#ff5470');
    g.fillStyle = '#13111f'; g.beginPath(); g.roundRect(30, 1110, 540, 76, 38); g.fill(); g.font = '500 28px Barlow, sans-serif'; if (state.sent) { g.fillStyle = '#847ea6'; g.fillText('Ask anything', 66, 1158); } else { g.fillStyle = '#f4f2ff'; const t = message.length > 34 ? message.slice(0, 33) + '…' : message; g.fillText(t, 66, 1158); g.fillStyle = '#2de2ff'; g.beginPath(); g.arc(528, 1148, 24, 0, 7); g.fill(); g.fillStyle = '#07060c'; g.font = '800 30px Barlow'; g.fillText('↑', 518, 1159); }
    tex.needsUpdate = true;
  }
  draw();
  if (fact) void fact;

  // ---- moves ----
  const tweens = [];
  const go = (f, ms) => new Promise((done) => { if (calm()) { f(1); done(); return; } tweens.push({ f, ms, t0: performance.now(), done }); });
  stage.onTick((dt, t) => {
    const now = performance.now();
    for (const w of [...tweens]) { const k = Math.min(1, (now - w.t0) / w.ms); w.f(k); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.done(); } }
    if (!calm()) { phone.position.y = Math.sin(t * 0.9) * 0.06 - 0.2; cloud.position.y = 2.25 + Math.sin(t * 0.7 + 1) * 0.1; }
    chip.material.emissiveIntensity += ((state.thinking && state.app === 'ronie' ? 1.4 : 0.05) - chip.material.emissiveIntensity) * Math.min(1, dt * 6);
    if (state.thinking) draw();
  });
  const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const fly = (from, to, ms, arc = 0.8) => go((k) => { const e = ease(k); dot.position.lerpVectors(from, to, e); dot.position.y += Math.sin(e * Math.PI) * arc; }, ms);
  const sleep = (ms) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));

  let busy = false;
  async function send() {
    if (busy) return null; busy = true;
    Object.assign(state, { sent: true, answered: null, thinking: 0 }); draw();
    const start = new THREE.Vector3(0.4, -1.6, 0.4).add(phone.position), into = new THREE.Vector3(0, 0.6, -0.2).add(phone.position), sky = cloud.position.clone();
    dot.material.color.set(K.you); trail.color.set(K.you); trail.intensity = 4; dot.visible = true; dot.position.copy(start);
    let outcome;
    if (state.app === 'ronie') {
      await fly(start, into, 700, 0.2); dot.visible = false; state.thinking = 1; await sleep(1400); state.thinking = 0; state.answered = 'ok'; outcome = 'stay';
    } else if (state.flight) {
      await fly(start, new THREE.Vector3(1.9, 1.1, -0.9), 650, 0.4); dot.material.color.set(K.bad); trail.color.set(K.bad); await fly(dot.position.clone(), start, 600, -0.2); dot.visible = false; state.answered = 'fail'; outcome = 'blocked';
    } else {
      await fly(start, sky, 900, 1.2); dot.visible = false; state.thinking = 1; draw(); await sleep(900); dot.visible = true; dot.material.color.set(K.leave); trail.color.set(K.leave); await fly(sky, into, 900, 1.2); dot.visible = false; state.thinking = 0; state.answered = 'ok'; outcome = 'leave';
    }
    trail.intensity = 0; draw(); busy = false; return outcome;
  }
  return {
    send,
    set(app, flight) { Object.assign(state, { app, flight, sent: false, answered: null, thinking: 0 }); cross.visible = flight; cmat.opacity = flight ? 0.35 : 1; cmat.transparent = true; draw(); },
  };
}
