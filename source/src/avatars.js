import * as THREE from 'three';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m);

// Low-poly family members, real-world scale in meters (height ≈ h).
export function makeHuman(kind = 'adult') {
  const kid = kind === 'kid';
  const g = new THREE.Group();
  const skin = M(0xf1c9a5), hairM = M(0x2b211c);
  const top = M(kid ? 0x4aa3df : 0xff6b4a), bottom = M(kid ? 0xf2f2f2 : 0x2f3d5c), shoe = M(kid ? 0xe34b4b : 0x2a2a2a);
  const H = kid ? 0.98 : 1.7; const headR = kid ? 0.13 : 0.12; const legL = kid ? 0.36 : 0.78; const torso = kid ? 0.32 : 0.55;
  const hip = legL + 0.06;
  const body = cap(kid ? 0.15 : 0.19, torso - 0.1, top); body.position.y = hip + torso / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(headR, 18, 14), skin); head.position.y = hip + torso + headR * 0.95;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(headR * 1.05, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM); hair.position.copy(head.position).add(new THREE.Vector3(0, headR * 0.1, 0)); hair.rotation.x = -0.25;
  g.add(body, head, hair);
  if (kid) { // yellow kindergarten hat + red randoseru-style backpack
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(headR * 1.05, headR * 1.12, headR * 0.7, 18), M(0xf6c624)); hat.position.copy(head.position).add(new THREE.Vector3(0, headR * 0.65, 0));
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(headR * 1.6, headR * 1.6, 0.012, 24), M(0xf6c624)); brim.position.copy(head.position).add(new THREE.Vector3(0, headR * 0.35, 0));
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.1), M(0xd8343a)); bag.position.set(0, hip + torso * 0.6, -0.15);
    g.add(hat, brim, bag);
  } else { const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.1), M(0x39404f)); bag.position.set(0, hip + torso * 0.55, -0.22); g.add(bag); }
  // eyes so the facing direction reads
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.12, 8, 6), M(0x111111)); e.position.copy(head.position).add(new THREE.Vector3(sx * headR * 0.35, 0, headR * 0.92)); g.add(e); }
  const legG = new THREE.CapsuleGeometry(kid ? 0.06 : 0.08, legL - 0.12, 3, 6); legG.translate(0, -(legL) / 2 + 0.02, 0);
  const lL = new THREE.Mesh(legG, bottom), lR = new THREE.Mesh(legG, bottom); lL.position.set(-0.09 * (kid ? 0.8 : 1), hip, 0); lR.position.set(0.09 * (kid ? 0.8 : 1), hip, 0);
  for (const l of [lL, lR]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.16), shoe); s.position.set(0, -legL + 0.03, 0.03); l.add(s); }
  const armL = kid ? 0.3 : 0.55; const armG = new THREE.CapsuleGeometry(kid ? 0.045 : 0.06, armL - 0.1, 3, 6); armG.translate(0, -armL / 2 + 0.03, 0);
  const sh = hip + torso - 0.04, sw = (kid ? 0.19 : 0.26);
  const aL = new THREE.Mesh(armG, top), aR = new THREE.Mesh(armG, top); aL.position.set(-sw, sh, 0); aR.position.set(sw, sh, 0);
  g.add(lL, lR, aL, aR);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { kind, H, anim(t, moving) { const s = moving ? Math.sin(t * (kid ? 12 : 9)) * 0.6 : 0; lL.rotation.x = s; lR.rotation.x = -s; aL.rotation.x = -s * 0.8; aR.rotation.x = s * 0.8; body.position.y = hip + torso / 2 + (moving ? Math.abs(Math.sin(t * 9)) * 0.02 : 0); } };
  return g;
}

// Placeholder small dog (shape tuned for a shiba-ish mix). Colors are replaced once the real dog's photo arrives.
export function makeDog(colors = { body: 0xc98a4b, belly: 0xf3e4cf, dark: 0x3a2a20 }) {
  const g = new THREE.Group();
  const bodyM = M(colors.body), bellyM = M(colors.belly), darkM = M(colors.dark);
  const body = cap(0.11, 0.28, bodyM); body.rotation.x = Math.PI / 2; body.position.set(0, 0.28, 0);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), bellyM); chest.position.set(0, 0.26, 0.15); chest.scale.set(0.9, 1, 0.8);
  const head = new THREE.Group(); head.position.set(0, 0.42, 0.22);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), bodyM);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), bellyM); snout.position.set(0, -0.03, 0.09); snout.scale.set(1, 0.8, 1.2);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), darkM); nose.position.set(0, -0.015, 0.155);
  const earG = new THREE.ConeGeometry(0.04, 0.09, 4); const eL = new THREE.Mesh(earG, bodyM), eR = new THREE.Mesh(earG, bodyM); eL.position.set(-0.055, 0.09, -0.01); eR.position.set(0.055, 0.09, -0.01); eL.rotation.z = 0.25; eR.rotation.z = -0.25;
  const eyes = [-1, 1].map(sx => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), darkM); e.position.set(sx * 0.04, 0.02, 0.085); return e; });
  head.add(skull, snout, nose, eL, eR, ...eyes);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.022, 8, 12, Math.PI * 1.4), bodyM); tail.position.set(0, 0.36, -0.2); tail.rotation.y = Math.PI / 2;
  const legG = new THREE.CapsuleGeometry(0.028, 0.14, 3, 6); legG.translate(0, -0.08, 0);
  const legs = [[-0.06, 0.12], [0.06, 0.12], [-0.06, -0.13], [0.06, -0.13]].map(([x, z]) => { const l = new THREE.Mesh(legG, x < 0 ? bodyM : bodyM); l.position.set(x, 0.2, z); return l; });
  g.add(body, chest, head, tail, ...legs);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { kind: 'dog', H: 0.45, anim(t, moving) { const s = moving ? Math.sin(t * 14) * 0.7 : 0; legs[0].rotation.x = s; legs[3].rotation.x = s; legs[1].rotation.x = -s; legs[2].rotation.x = -s; tail.rotation.z = Math.sin(t * (moving ? 16 : 6)) * 0.4; head.rotation.x = moving ? Math.sin(t * 7) * 0.05 : Math.sin(t * 1.3) * 0.08; } };
  return g;
}

export const CHARS = {
  adult: { label: '大人', ic: '🧑', mpm: 80, note: '不動産広告の基準（80m/分）' },
  kid: { label: '子ども', ic: '🧒', mpm: 50, note: '3〜5歳と手をつないで歩く速さ（約50m/分・推定）' },
  dog: { label: '犬', ic: '🐶', mpm: 60, note: '散歩ペース（においかぎ込み・約60m/分・推定）' },
};
