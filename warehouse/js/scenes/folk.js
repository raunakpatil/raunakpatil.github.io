// The little people of the warehouse. Used by the interview room and by the explainer films.
// person() builds one; change its `v` numbers and call pose() to make it act.
export const LOOK = [
  { color: 0xff9de6, dark: 0xb83c96 }, { color: 0x5fdcc0, dark: 0x14806a }, { color: 0xff8358, dark: 0xa53a14 }, { color: 0xffffff, dark: 0x3f31c9 },
];
export function folk(THREE, env) {
  const ball = new THREE.SphereGeometry(1, 40, 28), INK = 0x0d0b2e;
  const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.34, clearcoat: 0.85, clearcoatRoughness: 0.2, envMap: env, envMapIntensity: 0.55, ...o });
  const add = (g, m, p, parent, s) => { const x = new THREE.Mesh(g, m); x.position.set(...p); if (s) x.scale.set(...(Array.isArray(s) ? s : [s, s, s])); x.castShadow = x.receiveShadow = true; parent.add(x); return x; };
  const white = gloss(0xffffff), ink = gloss(INK, { roughness: 0.2 }), lime = gloss(0xc8fb5b);
  function person(i) {
    const p = LOOK[i], g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const shirt = gloss(p.color), skin = gloss(new THREE.Color(p.color).lerp(new THREE.Color(0xffffff), 0.58)), hair = gloss(p.dark), pts = [[0.02, 1.32], [0.3, 1.27], [0.56, 1.06], [0.72, 0.66], [0.78, 0.1], [0.78, -0.9]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
    add(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(40), 48), shirt, [0, 0, 0], body);
    const head = new THREE.Group(); head.position.set(0, 1.86, 0.04); body.add(head); add(ball, skin, [0, 0, 0], head, [0.68, 0.7, 0.64]); add(ball, skin, [0, -0.62, 0], head, [0.24, 0.22, 0.24]);
    for (const s of [-1, 1]) add(ball, skin, [s * 0.67, -0.02, -0.02], head, [0.1, 0.15, 0.1]);
    add(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, [0, 0.06, -0.07], head, [0.73, 0.7, 0.7]).rotation.x = -0.34;
    if (i === 0) { add(ball, hair, [0, 0.83, -0.12], head, 0.27); add(new THREE.TorusGeometry(0.2, 0.055, 12, 30), lime, [0, 0.67, -0.1], head).rotation.x = 1.4; for (const s of [-1, 1]) add(ball, lime, [s * 0.69, -0.22, 0], head, 0.075); }
    if (i === 1) { for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.2, 0.034, 12, 36), ink, [s * 0.24, 0.05, 0.6], head); add(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 8), ink, [0, 0.07, 0.62], head).rotation.z = Math.PI / 2; for (const [x, y] of [[-0.3, 0.62], [-0.05, 0.74], [0.24, 0.66]]) add(ball, hair, [x, y, 0.16], head, 0.23); }
    if (i === 2) { for (const s of [-1, 1]) add(ball, hair, [s * 0.56, 0.06, -0.24], head, [0.26, 0.48, 0.42]); add(new THREE.TorusGeometry(0.31, 0.05, 12, 40), lime, [0, 1.2, 0.16], body).rotation.x = 1.25; }
    if (i === 3) { add(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), lime, [0, 0.36, -0.03], head, [0.75, 0.52, 0.74]); add(new THREE.CylinderGeometry(0.755, 0.765, 0.16, 40), hair, [0, 0.36, -0.03], head); const peak = add(ball, lime, [0, 0.33, 0.62], head, [0.5, 0.05, 0.4]); peak.rotation.x = 0.12; }      // the courier's cap
    const eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.24, 0.05, 0.545); head.add(e); add(ball, white, [0, 0, 0], e, [0.12, 0.145, 0.07]).castShadow = false; const pu = add(ball, ink, [0, 0, 0.055], e, [0.064, 0.078, 0.04]); add(ball, new THREE.MeshBasicMaterial({ color: 0xffffff }), [0.02, 0.03, 0.09], e, 0.018); e.pu = pu; return e; });
    const brows = [-1, 1].map((s) => { const b = add(new THREE.CapsuleGeometry(0.03, 0.17, 6, 12), hair, [s * 0.24, 0.3, 0.57], head); b.rotation.z = Math.PI / 2; return b; });
    const mouth = add(new THREE.TorusGeometry(0.15, 0.028, 10, 30, Math.PI), ink, [0, -0.22, 0.585], head); mouth.rotation.z = Math.PI;
    const hands = [-1, 1].map((s) => add(ball, skin, [s * 0.52, 0.2, 1.05], body, [0.17, 0.13, 0.2]));
    // smile -0.5…1.4, brow, lean, tilt, turn, nod: the act. lx, ly: where the eyes look. lid: 1 open. lx/ly also turn the head a little.
    const v = { smile: 0.7, brow: 0, lean: 0, tilt: 0, turn: 0, nod: 0, lx: 0, ly: 0, lid: 1, jump: 0, hx: 0.52, hy: 0.17, hz: 1.05 };
    const pose = () => {
      body.position.y = v.jump; body.rotation.x = v.lean; head.rotation.set(v.nod - v.ly * 0.2, v.lx * 0.45 + v.turn, v.tilt);
      eyes.forEach((e) => { e.scale.y = Math.max(0.06, v.lid); e.pu.position.x = v.lx * 0.045; e.pu.position.y = v.ly * 0.045; });
      brows.forEach((b, j) => { b.position.y = 0.3 + v.brow; b.rotation.z = Math.PI / 2 + (j ? 1 : -1) * (v.brow < 0 ? -0.35 : 0.12); });
      const s = v.smile; mouth.scale.y = Math.abs(s) < 0.12 ? 0.12 * Math.sign(s || 1) : s; mouth.position.y = s < 0 ? -0.33 : -0.21;
      hands.forEach((h, j) => h.position.set((j ? 1 : -1) * v.hx, v.hy, v.hz));
    };
    pose(); return { g, head, hands, v, pose };
  }
  return { person, gloss, add, ball, lime, white, ink };
}
