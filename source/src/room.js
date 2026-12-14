import * as THREE from 'three';

// 1LDK sample (approx. 42㎡). Coordinates in meters, x east, z south. Balcony on the south side.
// Layout drawn both as a 2D floor plan (間取り図) and as the 3D room so the "AI 3D化" step is visibly the same plan.
export const PLAN = {
  // Reconstructed from the resident's two walkthrough videos: Japanese 1K (~25㎡).
  // Entrance at the north, corridor with kitchen, toilet + unit bath on the west, 7.5帖 room with a window on the south.
  W: 2.9, D: 7.6,
  rooms: [
    { name: '洋室 7.5帖', x: 0, z: 3.4, w: 2.9, d: 4.2, floor: 0xc07a3e },
    { name: 'キッチン', x: 1.6, z: 0, w: 1.3, d: 3.4, floor: 0xb06f38 },
    { name: '浴室', x: 0, z: 1.4, w: 1.6, d: 2.0, floor: 0xdfe6ea },
    { name: 'トイレ', x: 0, z: 0, w: 1.6, d: 1.4, floor: 0xdfe6ea },
  ],
  windows: [{ x0: 0.25, x1: 2.65, side: 'S', h0: 0.05, h1: 2.0 }],
};

export function drawPlan(cv) {
  const g = cv.getContext('2d'); const W = cv.width, H = cv.height; const s = Math.min((W - 40) / PLAN.W, (H - 60) / PLAN.D); const ox = (W - PLAN.W * s) / 2, oz = 24;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  for (const r of PLAN.rooms) { g.fillStyle = r.floor === 0xdfe6ea ? '#eef3f6' : r.name.startsWith('玄') ? '#e6e2dc' : '#fbf3e6'; g.fillRect(ox + r.x * s, oz + r.z * s, r.w * s, r.d * s); g.strokeStyle = '#333'; g.lineWidth = 2; g.strokeRect(ox + r.x * s, oz + r.z * s, r.w * s, r.d * s); g.fillStyle = '#333'; g.font = `${Math.round(s * 0.28)}px sans-serif`; g.textAlign = 'center'; g.fillText(r.name, ox + (r.x + r.w / 2) * s, oz + (r.z + r.d / 2) * s); }
  g.strokeStyle = '#3a8fd6'; g.lineWidth = 5; for (const w of PLAN.windows) { g.beginPath(); if (w.side === 'S') { g.moveTo(ox + w.x0 * s, oz + PLAN.D * s); g.lineTo(ox + w.x1 * s, oz + PLAN.D * s); } else { g.moveTo(ox, oz + w.z0 * s); g.lineTo(ox, oz + w.z1 * s); } g.stroke(); }
  g.fillStyle = '#ddd'; g.fillRect(ox, oz + PLAN.D * s + 3, PLAN.W * s, 12); g.fillStyle = '#666'; g.font = '11px sans-serif'; g.fillText('バルコニー（南向きと仮定）', ox + PLAN.W * s / 2, oz + PLAN.D * s + 13);
  g.textAlign = 'left'; g.fillText('N↑', 8, 16);
}

export function buildRoom() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdde8f0);
  const root = new THREE.Group(); scene.add(root);
  const { W, D } = PLAN; const HT = 2.5;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xc8b8a0, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d6, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 60; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target); sun.target.position.set(W / 2, 0, D / 2);
  const lamp = new THREE.PointLight(0xffd9a0, 0, 12, 1.5); lamp.position.set(2.6, 2.3, 2.8); scene.add(lamp);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  const box = (w, h, d, x, y, z, m, par = root) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; par.add(b); return b; };
  // floors
  for (const r of PLAN.rooms) { const f = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d).rotateX(-Math.PI / 2), M(r.floor, { roughness: r.floor === 0xdfe6ea ? 0.3 : 0.55 })); f.position.set(r.x + r.w / 2, 0.001, r.z + r.d / 2); f.receiveShadow = true; root.add(f); }
  // floor planks texture lines
  { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#c79a6b'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(28,${38 + (i * 7) % 12}%,${54 + (i * 13) % 8}%)`; g.fillRect(0, i * 32, 512, 31); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(((i * 197) % 512), i * 32, 2, 32); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; root.children.slice(0, 2).forEach(f => { f.material.map = t; f.material.color.set(0xffffff); }); }
  const wallM = M(0xf4f1ec, { roughness: 0.95 });
  // walls with window openings: build from segments
  const wallSeg = (x0, z0, x1, z1, opens) => { // opens: [[a0,a1,h0,h1]] along the wall (0..L)
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0); const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = -ang; root.add(g);
    const T = 0.12; let a = 0; const sorted = (opens || []).slice().sort((p, q) => p[0] - q[0]);
    for (const [a0, a1, h0, h1] of sorted) { if (a0 > a) box(a0 - a, HT, T, (a + a0) / 2, HT / 2, 0, wallM, g); if (h0 > 0.01) box(a1 - a0, h0, T, (a0 + a1) / 2, h0 / 2, 0, wallM, g); box(a1 - a0, HT - h1, T, (a0 + a1) / 2, (HT + h1) / 2, 0, wallM, g);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, h1 - h0), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.12, roughness: 0, side: THREE.DoubleSide })); glass.position.set((a0 + a1) / 2, (h0 + h1) / 2, 0); g.add(glass);
      box(0.05, h1 - h0, 0.06, (a0 + a1) / 2, (h0 + h1) / 2, 0, M(0x888888), g); a = a1; }
    if (a < L) box(L - a, HT, T, (a + L) / 2, HT / 2, 0, wallM, g);
  };
  wallSeg(0, 0, W, 0); // north (entrance)
  wallSeg(0, D, W, D, PLAN.windows.filter(w => w.side === 'S').map(w => [w.x0, w.x1, w.h0, w.h1]));
  wallSeg(0, 0, 0, D);
  wallSeg(W, 0, W, D);
  // interior partitions
  wallSeg(0, 3.4, W, 3.4, [[1.95, 2.75, 0, 2.0]]); // room door
  wallSeg(1.6, 0, 1.6, 3.4, [[0.3, 1.0, 0, 2.0], [1.9, 2.6, 0, 2.0]]); // toilet / bath doors
  wallSeg(0, 1.4, 1.6, 1.4);
  // ceiling (hidden from top camera), receives no light for perf
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8e4dc })); ceil.position.set(W / 2, HT, D / 2); root.add(ceil);
  // balcony
  box(W, 0.1, 1.0, W / 2, -0.05, D + 0.5, M(0xbdbab5)); box(W, 1.1, 0.05, W / 2, 0.55, D + 1.0, M(0xdddddd, { transparent: true, opacity: 0.5 }));
  // outside: street level 3F view — ground, street trees and neighbours
  const outG = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), M(0x9aa39a)); outG.position.set(4, -7.5, 30); outG.receiveShadow = true; scene.add(outG);
  for (let i = 0; i < 14; i++) { const w = 6 + (i * 37 % 9), h = 8 + (i * 53 % 24), x = -30 + i * 6.5, z = 22 + (i * 29 % 18); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), M([0xe9e4dc, 0xd8d4cc, 0xcfd6dc, 0xe2d6c6][i % 4])); b.position.set(x, -7.5 + h / 2, z); b.castShadow = true; b.receiveShadow = true; scene.add(b); }
  for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), M([0xe8a33a, 0xd9672b, 0x7da34f][i % 3], { flatShading: true })); t.position.set(-6 + i * 4, -3.5, 12); t.castShadow = true; scene.add(t); }
  // furniture (positions and colours estimated from the videos)
  const wood = M(0xc9853f, { roughness: 0.6 }), white = M(0xf7f7f5), dark = M(0x3a3433), metal = M(0xb8bcc0, { metalness: 0.6, roughness: 0.3 });
  box(1.6, 2.3, 0.62, 0.8, 1.15, 3.73, wood); box(0.02, 2.0, 0.02, 0.8, 1.1, 4.05, dark); // closet with wooden doors
  box(0.06, 2.2, 0.9, W - 0.03, 1.1, 0.5, wood); // entrance door (inside face)
  box(0.55, 0.85, 1.5, 2.62, 0.425, 1.75, white); box(0.57, 0.04, 1.52, 2.62, 0.87, 1.75, metal); box(0.4, 0.02, 0.5, 2.62, 0.9, 1.35, dark); // kitchen + stove
  box(0.5, 0.85, 0.5, 2.64, 0.425, 2.85, white); box(0.45, 0.28, 0.35, 2.64, 1.0, 2.85, white); // mini fridge + microwave
  box(0.5, 0.25, 0.9, 2.65, 2.1, 1.7, M(0xe8d27a)); // range hood (yellow)
  box(0.75, 0.55, 1.3, 0.42, 0.28, 2.4, white); box(0.4, 0.15, 0.3, 1.35, 0.85, 1.75, white); // unit bath + basin
  box(0.4, 0.4, 0.6, 0.8, 0.2, 0.45, white); box(0.4, 0.35, 0.18, 0.8, 0.55, 0.15, white); // toilet
  box(1.0, 0.25, 2.0, 2.4, 0.13, 5.45, dark); box(0.96, 0.22, 1.96, 2.4, 0.36, 5.45, white); box(0.6, 0.12, 0.35, 2.4, 0.53, 4.65, M(0xb9a3e3)); // single bed + lavender pillow
  for (const z of [4.5, 6.0]) box(0.04, 1.6, 0.04, 0.35, 0.8, z, metal); box(0.04, 0.04, 1.5, 0.35, 1.6, 5.25, metal); // hanging rack
  for (let i = 0; i < 5; i++) box(0.08, 0.8 + (i % 2) * 0.2, 0.45, 0.35, 1.15 - (i % 2) * 0.1, 4.65 + i * 0.27, M([0x1f2433, 0x2c2c2c, 0xd9d9d9][i % 3]));
  box(0.45, 0.7, 0.45, 2.6, 0.35, 6.95, white); // drawers by the window
  box(0.6, 0.02, 0.45, 1.1, 0.33, 6.2, M(0xe9e3d6)); for (const [dx, dz] of [[-0.27, -0.2], [0.27, -0.2], [-0.27, 0.2], [0.27, 0.2]]) box(0.03, 0.32, 0.03, 1.1 + dx, 0.16, 6.2 + dz, dark); // low table
  const curtain = M(0x3b2a3a, { roughness: 1 }); box(0.55, 2.1, 0.08, 0.45, 1.05, D - 0.12, curtain); box(0.55, 2.1, 0.08, 2.45, 1.05, D - 0.12, curtain); // curtains (open)
  box(0.24, 0.3, 0.8, 0.14, 2.15, 6.6, white); // air conditioner
  const lightM = new THREE.MeshBasicMaterial({ color: 0xfffbf0 }); const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 32), lightM); disc.position.set(1.45, HT - 0.04, 5.4); root.add(disc);
  box(0.08, 0.12, 0.02, W - 0.02, 0.25, 6.6, white); // outlet
  // hazard markers
  const hazards = [
    { p: [2.62, 0.95, 1.35], txt: 'コンロ · 手が届く高さ', who: 'kid' },
    { p: [0.42, 0.6, 2.4], txt: '浴槽 · 転落・溺水に注意', who: 'kid' },
    { p: [2.85, 0.3, 6.6], txt: 'コンセント · 手が届く高さ', who: 'kid' },
    { p: [1.45, 0.3, 7.5], txt: '掃き出し窓 · 鍵は高い位置に', who: 'kid' },
    { p: [0.35, 1.0, 5.25], txt: '物干しラック · 倒れやすい', who: 'kid' },
    { p: [1.3, 0.02, 5.2], txt: 'フローリング · 滑りやすい（足腰に負担）', who: 'dog' },
    { p: [2.4, 0.08, 5.45], txt: 'ベッド下のすき間 · 入り込み注意', who: 'dog' },
    { p: [2.55, 0.05, 6.7], txt: '充電ケーブル · かじり注意', who: 'dog' },
    { p: [2.35, 0.05, 3.4], txt: 'キッチンへの入口 · ゲート推奨', who: 'dog' },
  ];

  // light patch helper: sunlight hits the floor through south windows (handled by shadows)
  return { scene, sun, hemi, lamp, hazards, HT, ceil };
}

export function applyRoomTime(R, hour) {
  const t = (hour - 6.75) / (16.5 - 6.75); const alt = t > 0 && t < 1 ? Math.sin(t * Math.PI) * 31 : -10; const az = (-60 + t * 120) * Math.PI / 180; const ar = alt * Math.PI / 180;
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(ar), Math.sin(Math.max(ar, 0.02)), Math.cos(az) * Math.cos(ar));
  R.sun.position.set(PLAN.W / 2 + dir.x * 30, dir.y * 30, PLAN.D / 2 + dir.z * 30);
  const day = Math.max(0, Math.min(1, alt / 10)); R.sun.intensity = 4.0 * day; R.hemi.intensity = 0.25 + 0.75 * day; R.lamp.intensity = (1 - day) * 9;
  R.scene.background = new THREE.Color(0x101a30).lerp(new THREE.Color(0xdde8f0), day);
  // estimate how deep the sun reaches into the LDK (m) through a 2.1m high south window
  const depth = alt > 0 ? Math.min(9, 2.1 / Math.tan(ar) * Math.cos(az)) : 0;
  return { alt, depth };
}
