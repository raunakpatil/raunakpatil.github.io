// The lighting every 3D thing reflects: strips of white, cyan, pink and violet light on black.
import * as THREE from 'three';

// A tiny photo studio around the chrome: strips of white, aqua, pink and violet light on black.
export function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0830);
  const lamp = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(0xffffff, 4, 4, 0.9, 0, 6, 1.5); lamp(0xffffff, 2.4, 0.6, 7, -5, 1, 4); lamp(0x3fd8ff, 2, 3, 5, 6, 1, 1); lamp(0xff4fc8, 2, 5, 2.4, 1, -5, 3); lamp(0x5b45ff, 2.6, 6, 6, -4, -2, -5); lamp(0x6fffc4, 1.5, 2, 5, 4, 3, -5); lamp(0xffc27a, 1.6, 2.6, 0.7, 3, 3, 6);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
}
export const chrome = (env, o = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.11, envMap: env, envMapIntensity: 1.15, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [160, 480], ...o });
