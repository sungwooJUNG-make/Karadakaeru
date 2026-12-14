// 対策後の部屋：楽天のおすすめ商品に似せた3Dモデル（写真は使わず、形と色だけ参考にして作る）
import * as THREE from 'three';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.6, metalness: o.m ?? 0, transparent: !!o.t, opacity: o.t ?? 1, side: o.side || THREE.FrontSide });
const MAT = { cushion: std(0xd8c4a0, { r: 0.95 }), white: std(0xf4f4f2, { r: 0.4 }), steel: std(0xc9ccd1, { r: 0.3, m: 0.7 }), dark: std(0x3a3d42, { r: 0.7 }), rubber: std(0x3d3d3f, { r: 0.8 }), wood: std(0xb8875a, { r: 0.55 }), mat: null, film: std(0x9fd3ff, { t: 0.18, r: 0.1, side: THREE.DoubleSide }), strap: std(0xf2f2f2, { r: 0.8 }) };
MAT.mat = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#a69e91'; for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 64, 1); g.strokeStyle = '#8f877b'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 250); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); })();

const add = (v, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; v.add(o); return o; };
// 2点を結ぶ棒
function rod(v, a, b, r, m) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const L = A.distanceTo(B); const o = add(v, new THREE.CylinderGeometry(r, r, L, 14), m, 0, 0, 0); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return o; }
// 一番近い壁（点・内向きの向き）
function wallOf(p, R) { const W = R.W / 2, D = R.D / 2; const c = [[W - p[0], [W - 0.01, p[2]], [-1, 0]], [p[0] + W, [-W + 0.01, p[2]], [1, 0]], [D - p[2], [p[0], D - 0.01], [0, -1]], [p[2] + D, [p[0], -D + 0.01], [0, 1]]].sort((a, b) => a[0] - b[0])[0]; return { x: c[1][0], z: c[1][1], n: c[2], dist: c[0] }; }
const yawTo = (dx, dz) => Math.atan2(dx, dz);

export function buildFixModel(v, kind, h, R) {
  const p = h.p, who = h.who;
  if (kind === 'outlet') { const w = wallOf(p, R); const g = new THREE.Group(); g.position.set(w.x + w.n[0] * 0.012, 0.25, w.z + w.n[1] * 0.012); g.rotation.y = yawTo(w.n[0], w.n[1]); const m = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.4 }); const c = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.02), m); c.castShadow = true; g.add(c); const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.022), new THREE.MeshStandardMaterial({ color: 0x9ad0f5, roughness: 0.5 })); t.position.set(0, 0.045, 0.002); g.add(t); v.add(g); return; }
  if (kind === 'corner') { // 家具の角にクッションのコーナーガード（同じ家具の角すべて）
    const grp = (R.corners || []).find(c => c.pts.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.05)); const pts = grp ? grp.pts : [p];
    const fo = (R.foot || []).find(f => grp && f.type === grp.type && Math.hypot(f.x - grp.pts[0][0], f.z - grp.pts[0][2]) < Math.hypot(f.w, f.d)); const cx = fo ? fo.x : p[0], cz = fo ? fo.z : p[2];
    for (const q of pts) { const g = new THREE.Group(); g.position.set(q[0], q[1], q[2]); g.rotation.y = yawTo(cx - q[0], cz - q[2]) + Math.PI; v.add(g);
      const cap = add(g, new THREE.SphereGeometry(0.04, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.cushion, 0, -0.005, 0); cap.scale.set(1, 0.35, 1);
      add(g, new THREE.CapsuleGeometry(0.018, 0.05, 4, 10), MAT.cushion, 0, -0.04, 0); }
  }
  if (kind === 'slope') { // ゴムの段差プレート（くさび形）
    const L = h.lip || (() => { const w0 = wallOf(p, R); const tx = -w0.n[1], tz = w0.n[0]; return { a: [w0.x - tx * 0.45, w0.z - tz * 0.45], b: [w0.x + tx * 0.45, w0.z + tz * 0.45] }; })(); const dx = L.b[0] - L.a[0], dz = L.b[1] - L.a[1]; const len = Math.hypot(dx, dz) + 0.06;
    const sh = new THREE.Shape([new THREE.Vector2(-0.25, 0), new THREE.Vector2(0.25, 0), new THREE.Vector2(0.04, 0.04), new THREE.Vector2(-0.04, 0.04)]);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); geo.translate(0, 0, -len / 2); const cx = (L.a[0] + L.b[0]) / 2, cz = (L.a[1] + L.b[1]) / 2; const wl = wallOf([cx, 0, cz], R); const off = wl.dist < 0.28 ? 0.28 - wl.dist : 0; const o = add(v, geo, MAT.rubber, cx + wl.n[0] * off, 0.001, cz + wl.n[1] * off); o.rotation.y = yawTo(dx, dz);
    for (let k = -0.15; k <= 0.15; k += 0.05) { const gr = add(v, new THREE.BoxGeometry(0.008, 0.004, len - 0.04), MAT.dark, 0, 0, 0); gr.position.set(o.position.x + Math.cos(o.rotation.y) * k, Math.max(0.004, 0.04 * (1 - Math.abs(k) / 0.25)) + 0.002, o.position.z - Math.sin(o.rotation.y) * k); gr.rotation.y = o.rotation.y; }
  }
  if (kind === 'tape') { add(v, new THREE.BoxGeometry(1.0, 0.004, 0.05), MAT.white, p[0], 0.017, p[2]); }
  if (kind === 'pole') { // 床置き式手すり（縦型）：ベース板＋支柱＋木の握り
    const g = new THREE.Group(); g.position.set(p[0] + 0.5, 0, p[2] + 0.15); g.rotation.y = yawTo(-0.5, -0.15); v.add(g);
    add(g, new THREE.BoxGeometry(0.5, 0.02, 0.42), MAT.dark, 0, 0.01, 0); rod(g, [0, 0.02, -0.12], [0, 0.85, -0.12], 0.02, MAT.steel);
    for (const y of [0.55, 0.8]) { rod(g, [0, y, -0.12], [0, y, 0.1], 0.018, MAT.steel); rod(g, [0, y, 0.1], [0, y, 0.18], 0.026, MAT.wood); }
  }
  if (kind === 'stairs' && who === 'old') { // 階段の両側に木の手すり（ブラケット付き）
    const s = (R.foot || []).filter(f => f.type === 'stairs').sort((a, b) => Math.hypot(a.x - p[0], a.z - p[2]) - Math.hypot(b.x - p[0], b.z - p[2]))[0];
    if (s) { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.r; v.add(g);
      for (const sd of [-1, 1]) { const x = sd * (s.w / 2 + 0.05); rod(g, [x, 0.8, s.d / 2 + 0.2], [x, s.h + 0.8, -s.d / 2], 0.02, MAT.wood); for (const t of [0.15, 0.5, 0.85]) { const z = s.d / 2 + 0.2 - t * (s.d + 0.2), y = 0.8 + t * s.h; rod(g, [x, y - 0.06, z], [x, y - 0.005, z], 0.008, MAT.steel); } } }
  }
  if (kind === 'stairs' && who !== 'old') { // ゲート（階段の下に）
    const s = (R.foot || []).filter(f => f.type === 'stairs').sort((a, b) => Math.hypot(a.x - p[0], a.z - p[2]) - Math.hypot(b.x - p[0], b.z - p[2]))[0];
    const g = new THREE.Group(); if (s) { g.position.set(s.x + Math.sin(s.r) * (s.d / 2 + 0.12), 0, s.z + Math.cos(s.r) * (s.d / 2 + 0.12)); g.rotation.y = s.r; } else { g.position.set(p[0], 0, p[2]); g.rotation.y = yawTo(-p[0], -p[2]); } v.add(g);
    if (who === 'dog') { for (let i = -1; i <= 1; i++) { const pn = new THREE.Group(); pn.position.x = i * 0.37; g.add(pn); add(pn, new THREE.BoxGeometry(0.36, 0.04, 0.025), MAT.wood, 0, 0.7, 0); add(pn, new THREE.BoxGeometry(0.36, 0.04, 0.025), MAT.wood, 0, 0.06, 0); for (let x = -0.15; x <= 0.15; x += 0.075) add(pn, new THREE.BoxGeometry(0.02, 0.64, 0.02), MAT.wood, x, 0.38, 0); } }
    else { const w = 0.8; rod(g, [-w / 2, 0.02, 0], [-w / 2, 0.76, 0], 0.016, MAT.white); rod(g, [w / 2, 0.02, 0], [w / 2, 0.76, 0], 0.016, MAT.white); rod(g, [-w / 2, 0.76, 0], [w / 2, 0.76, 0], 0.016, MAT.white); rod(g, [-w / 2, 0.06, 0], [w / 2, 0.06, 0], 0.012, MAT.white);
      for (let x = -w / 2 + 0.08; x < w / 2 - 0.02; x += 0.07) rod(g, [x, 0.06, 0], [x, 0.76, 0], 0.007, MAT.white); add(g, new THREE.BoxGeometry(0.06, 0.08, 0.04), MAT.white, w / 2 - 0.08, 0.72, 0.02); }
  }
  if (kind === 'lock') { const wl = wallOf(p, R); const ang = yawTo(wl.n[0], wl.n[1]);
    if (who === 'old') { for (const [o, y] of [[-0.25, 1.0], [0, 1.25], [0.25, 1.0], [0.5, 1.25]]) { const d = add(v, new THREE.CylinderGeometry(0.03, 0.03, 0.003, 20), MAT.steel, wl.x + wl.n[1] * o + wl.n[0] * 0.01, y, wl.z - wl.n[0] * o + wl.n[1] * 0.01); d.rotation.set(Math.PI / 2, 0, 0); d.rotation.y = 0; d.lookAt(d.position.x + wl.n[0], y, d.position.z + wl.n[1]); d.rotateX(Math.PI / 2); } }
    else { for (const o of [-0.3, 0.3]) { const b = add(v, new THREE.BoxGeometry(0.05, 0.09, 0.035), MAT.dark, wl.x + wl.n[1] * o + wl.n[0] * 0.02, 1.55, wl.z - wl.n[0] * o + wl.n[1] * 0.02); b.rotation.y = ang; }
      const f = add(v, new THREE.PlaneGeometry(1.4, 1.9), MAT.film, wl.x + wl.n[0] * 0.015, 0.97, wl.z + wl.n[1] * 0.015); f.rotation.y = ang; f.castShadow = false; } }
  if (kind === 'light' || (kind === 'lock' && who === 'old')) { const wl = wallOf(p, R); const x = wl.x + wl.n[0] * 0.03, z = wl.z + wl.n[1] * 0.03; const b = add(v, new THREE.BoxGeometry(0.07, 0.1, 0.035), MAT.white, x, 0.3, z); b.rotation.y = yawTo(wl.n[0], wl.n[1]);
    add(v, new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), x + wl.n[0] * 0.02, 0.29, z + wl.n[1] * 0.02);
    const l = new THREE.SpotLight(0xffe7a8, 2.2, 3.5, 0.9, 0.6); l.position.set(x, 0.3, z); l.target.position.set(x + wl.n[0] * 1.2, 0, z + wl.n[1] * 1.2); v.add(l); v.add(l.target); }
  if (kind === 'mat') { const o = add(v, new THREE.BoxGeometry(0.6, 0.006, 2.4), MAT.mat, p[0], 0.003, p[2]); o.rotation.y = yawTo(-p[0], -p[2]); }
  if (kind === 'cord') { const wl = wallOf(p, R); const L = Math.max(0.4, wl.dist); const o = add(v, new THREE.BoxGeometry(0.07, 0.014, L), MAT.wood, (p[0] + wl.x) / 2, 0.007, (p[2] + wl.z) / 2); o.rotation.y = yawTo(wl.n[0], wl.n[1]); const o2 = add(v, new THREE.BoxGeometry(0.07, 0.014, 1.2), MAT.wood, wl.x + wl.n[0] * 0.05, 0.007, wl.z + wl.n[1] * 0.05); o2.rotation.y = yawTo(wl.n[0], wl.n[1]) + Math.PI / 2; }
  if (kind === 'belt') { const wl = wallOf(p, R); const y = Math.max(0.5, p[1]); rod(v, [p[0], y, p[2]], [wl.x, y + 0.05, wl.z], 0.012, MAT.strap); add(v, new THREE.BoxGeometry(0.05, 0.05, 0.01), MAT.strap, wl.x + wl.n[0] * 0.005, y + 0.05, wl.z + wl.n[1] * 0.005).rotation.y = yawTo(wl.n[0], wl.n[1]); }
}
