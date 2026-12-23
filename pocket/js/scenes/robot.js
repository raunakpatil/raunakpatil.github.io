// Ronie, as a small 3D robot: a rounded head with a dark visor, glowing eyes and an antenna. He hosts every game
// and stars in the films. Same handle as a person in the warehouse site: change `v`, call pose().
export const LOOK = [
  { glow: 0x8b5cff, shell: 0xf4f2ff }, { glow: 0x2de2ff, shell: 0xf4f2ff }, { glow: 0xff3bd4, shell: 0xf4f2ff }, { glow: 0x3dff9a, shell: 0xf4f2ff },
];
export function robot(THREE, env) {
  const ball = new THREE.SphereGeometry(1, 40, 28);
  const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.18, envMap: env, envMapIntensity: 0.7, ...o });
  const lamp = (c) => new THREE.MeshBasicMaterial({ color: c });
  const add = (g, m, p, parent, s) => { const x = new THREE.Mesh(g, m); x.position.set(...p); if (s) x.scale.set(...(Array.isArray(s) ? s : [s, s, s])); x.castShadow = x.receiveShadow = true; x.userData.keep = true; parent.add(x); return x; };   // shared shapes: never freed with one scene
  const round = (w, h, d, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 6, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; };
  const shellGeo = round(1.42, 1.12, 0.9, 0.42), visorGeo = round(1.18, 0.74, 0.1, 0.3), bodyGeo = round(1.0, 0.95, 0.7, 0.4);
  const pill = new THREE.CapsuleGeometry(0.075, 0.16, 6, 14), arc = new THREE.TorusGeometry(0.11, 0.045, 10, 24, Math.PI);
  const white = gloss(0xffffff), visor = gloss(0x0a0814, { roughness: 0.08, clearcoat: 1, envMapIntensity: 1.2 });

  function person(i) {
    const p = LOOK[i % LOOK.length], g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const shell = gloss(p.shell), glow = lamp(p.glow), dim = gloss(new THREE.Color(p.glow).multiplyScalar(0.55));
    add(bodyGeo, shell, [0, 0.05, 0], body);
    add(new THREE.TorusGeometry(0.3, 0.05, 10, 36), glow, [0, 0.12, 0.47], body);                // the chest light
    const head = new THREE.Group(); head.position.set(0, 1.42, 0.02); body.add(head);
    add(shellGeo, shell, [0, 0, 0], head);
    add(visorGeo, visor, [0, -0.02, 0.5], head);
    for (const s of [-1, 1]) add(ball, dim, [s * 0.86, -0.02, 0], head, [0.1, 0.2, 0.2]);         // ears
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 10), shell, [0, 0.72, 0], head);
    const tip = add(ball, glow, [0, 0.93, 0], head, 0.09);
    // eyes: pills when calm, upside-down arcs when happy; mouth: a little light that bends
    const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.27, 0.04, 0.72); head.add(e); const open = add(pill, glow, [0, 0, 0], e); open.castShadow = false; const happy = add(arc, glow, [0, -0.04, 0], e); happy.castShadow = false; happy.visible = false; e.open = open; e.happy = happy; return e; });
    const mouth = add(new THREE.TorusGeometry(0.12, 0.028, 8, 24, Math.PI), glow, [0, -0.2, 0.72], head); mouth.rotation.z = Math.PI; mouth.castShadow = false;
    const hands = [-1, 1].map((s) => add(ball, shell, [s * 0.62, 0.15, 0.6], body, [0.16, 0.16, 0.16]));
    const v = { smile: 0.7, brow: 0, lean: 0, tilt: 0, turn: 0, nod: 0, lx: 0, ly: 0, lid: 1, jump: 0, hx: 0.62, hy: 0.15, hz: 0.6 };
    const pose = () => {
      body.position.y = v.jump; body.rotation.x = v.lean; head.rotation.set(v.nod - v.ly * 0.2, v.lx * 0.45 + v.turn, v.tilt);
      const glad = v.smile > 1.1;
      eyes.forEach((e, j) => { e.open.visible = !glad; e.happy.visible = glad; e.scale.y = Math.max(0.08, v.lid); e.position.x = (j ? 1 : -1) * 0.27 + v.lx * 0.05; e.position.y = 0.04 + v.ly * 0.04 + v.brow * 0.4; e.rotation.z = (j ? -1 : 1) * (v.brow < 0 ? 0.35 : 0); });
      const s = v.smile; mouth.scale.y = Math.abs(s) < 0.12 ? 0.12 * Math.sign(s || 1) : s; mouth.position.y = s < 0 ? -0.28 : -0.2;
      tip.scale.setScalar(0.09 + Math.max(0, s - 0.7) * 0.05);
      hands.forEach((h, j) => h.position.set((j ? 1 : -1) * v.hx, v.hy, v.hz));
    };
    pose(); return { g, head, hands, v, pose };
  }
  return { person, gloss, add, ball, white, lamp };
}
