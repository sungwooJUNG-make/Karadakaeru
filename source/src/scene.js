// Claudeが写真から読み取った「部屋の設計図(JSON)」→ 反転・ゆがみのない3Dの部屋
// 座標：部屋の中心が原点、床 y=0、x=東(右)/西(左)、z=南(手前)/北(奥 = -z)。単位 m
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WA_ITEMS, styleWashitsu, buildJapaneseGarden } from './washitsu.js';
import { NORDIC_ITEMS, styleNordic } from './nordic.js';
import { LV_ITEMS } from './living.js';
import { OBA_ITEMS, styleOba } from './oba.js';

const C = (c, d = '#cccccc') => new THREE.Color(/^#?[0-9a-f]{6}$/i.test(c || '') ? (c[0] === '#' ? c : '#' + c) : d);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: o.map ? new THREE.Color(1, 1, 1) : C(c), roughness: o.r ?? 0.85, metalness: o.m ?? 0, map: o.map || null, transparent: !!o.t, opacity: o.t ?? 1, emissive: o.e ? C(o.e) : new THREE.Color(0), emissiveIntensity: o.ei ?? 1, side: o.side || THREE.FrontSide });
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const box = (w, h, d, m, x, y, z, r = 0) => mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (rt, rb, h, m, x, y, z, s = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, s), m, x, y, z);

// ---- 質感（その場で描く。写真の色をベースに） ----
// 窓の外：写真は使わず、種類ごとに描いた景色（部屋の中が映りこまない）
const OUT = {};
function outsideTex(kind, ok) {
  const k = ok === 'door' || ok === 'opening' ? 'hallway' : (kind || 'garden'); if (OUT[k]) return OUT[k];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return OUT[k] = canvasTex(512, 512, (c, w, h) => {
    if (k === 'hallway') { c.fillStyle = '#e9e4dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9d1c4'; c.fillRect(0, h * 0.72, w, h); c.fillStyle = '#cfc6b8'; c.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.52); return; }
    const hz = k === 'sky' ? 0.85 : 0.58; const sky = c.createLinearGradient(0, 0, 0, h * hz); sky.addColorStop(0, '#8fc3ea'); sky.addColorStop(1, '#e3f0f8'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 6; i++) { const x = rnd() * w, y = rnd() * h * 0.35; for (let j = 0; j < 4; j++) { c.beginPath(); c.ellipse(x + j * 18, y + (j % 2) * 6, 30, 14, 0, 0, 7); c.fill(); } }
    if (k === 'city' || k === 'sky') { for (let x = 0; x < w;) { const bw = 30 + rnd() * 50, bh = h * (0.15 + rnd() * 0.3); c.fillStyle = ['#b8bcc4', '#c9c4ba', '#a9b2bd', '#d4d0c8'][(rnd() * 4) | 0]; c.fillRect(x, h * hz - bh, bw, bh + 2); c.fillStyle = 'rgba(80,110,140,.35)'; for (let yy = h * hz - bh + 8; yy < h * hz - 8; yy += 14) for (let xx = x + 6; xx < x + bw - 8; xx += 12) c.fillRect(xx, yy, 6, 7); x += bw + 4; } }
    if (k === 'garden' || k === 'pool') { c.fillStyle = '#7fa36a'; for (let x = -20; x < w + 40; x += 34) { c.beginPath(); c.arc(x, h * hz - 10 - rnd() * 30, 30 + rnd() * 26, 0, 7); c.fill(); } c.fillStyle = '#5e8a4e'; for (let x = 0; x < w; x += 46) { c.beginPath(); c.arc(x + rnd() * 20, h * hz + 4, 22 + rnd() * 14, 0, 7); c.fill(); } }
    if (k !== 'sky') { const gr = c.createLinearGradient(0, h * hz, 0, h); if (k === 'pool') { gr.addColorStop(0, '#d9d3c6'); gr.addColorStop(0.15, '#d9d3c6'); gr.addColorStop(0.16, '#7fd0dc'); gr.addColorStop(1, '#3f9fb4'); } else if (k === 'city') { gr.addColorStop(0, '#a8a49c'); gr.addColorStop(1, '#8c887f'); } else { gr.addColorStop(0, '#8db36f'); gr.addColorStop(1, '#6a9254'); } c.fillStyle = gr; c.fillRect(0, h * hz, w, h); }
    if (k === 'pool') { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = rnd() * w, y = h * (hz + 0.12) + rnd() * h * 0.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 4, x + 24, y); c.stroke(); } }
  });
}
// 窓の外：立体の外（地面・木・生け垣・プール・街の建物・空）。平面の絵は使わない
function buildOutside(group, W, D, H, ops, outside, opt = {}) {
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const G = new THREE.Group(); G.userData.noCam = 1; group.add(G); const keep = (m) => { outside.push(m); return m; };
  const kinds = new Set(ops.filter(o => o.kind !== 'door' && o.kind !== 'passage').map(o => o.outside || 'garden')); const city = kinds.has('city') || kinds.has('sky'); const sky = kinds.has('sky');
  // 空：グラデーションの大きな球
  const skyTex = canvasTex(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6fa8dc'); g.addColorStop(0.48, '#cfe4f3'); g.addColorStop(0.52, '#e9eef0'); g.addColorStop(1, '#e9eef0'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const skyM = keep(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, toneMapped: false, fog: false }))); skyM.userData.noCam = 1; G.add(skyM);
  // 雲
  const cloudM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, toneMapped: false }); keep({ material: cloudM }); for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, r = 45 + rnd() * 25, cg = new THREE.Group(); cg.position.set(Math.cos(a) * r, 18 + rnd() * 14, Math.sin(a) * r); cg.lookAt(0, cg.position.y, 0); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.2 + rnd() * 1.5, 12, 8), cloudM); m.position.set((k - 1.5) * 2.4, rnd(), 0); m.scale.y = 0.55; cg.add(m); } G.add(cg); }
  // 地面（部屋の床より少し下）
  const gTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = city ? '#a9a59c' : '#7da35f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = city ? `rgba(0,0,0,${rnd() * 0.06})` : `rgba(${40 + rnd() * 40},${90 + rnd() * 60},${30 + rnd() * 30},.5)`; c.fillRect(rnd() * w, rnd() * h, 2, 3); } }, [30, 30]);
  if (opt.japanese) { buildJapaneseGarden(G, W, D, opt.japanese.z0, keep); return; }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 })); ground.position.y = -0.03; ground.receiveShadow = true; G.add(ground);
  // 家のまわりのテラス（床の外側）
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 3, 0.06, D + 3), new THREE.MeshStandardMaterial({ color: 0xd9d3c6, roughness: 0.9 })); deck.position.y = -0.042; deck.receiveShadow = true; G.add(deck);
  const out = (k) => ({ n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] })[k];
  const leafM = [0x4f7f3a, 0x5d8f44, 0x3f6e33].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })), trunkM = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 });
  const tree = (x, z, sc) => { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(sc); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.2, 8), trunkM); tr.position.y = 1.1; tr.castShadow = true; t.add(tr); for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + rnd() * 0.5, 1), leafM[k % 3]); l.position.set((rnd() - 0.5) * 1.2, 2.6 + k * 0.6, (rnd() - 0.5) * 1.2); l.castShadow = true; t.add(l); } G.add(t); };
  const done = new Set();
  for (const o of ops) { if (o.kind === 'door' || o.kind === 'passage' || done.has(o.wall + (o.outside || 'garden'))) continue; done.add(o.wall + (o.outside || 'garden')); const [nx, nz] = out(o.wall); const tx = -nz, tz = nx; const base = (nx ? W : D) / 2; const kind = o.outside || 'garden'; const span = (nx ? D : W) + 10;
    const at = (dist, side) => [nx * (base + dist) + tx * side, nz * (base + dist) + tz * side];
    if (kind === 'pool') { const [px, pz] = at(3.2, 0); const pool = new THREE.Mesh(new THREE.BoxGeometry(nx ? 3.5 : span * 0.6, 0.05, nx ? span * 0.6 : 3.5), new THREE.MeshStandardMaterial({ color: 0x3aa7c4, roughness: 0.08, metalness: 0.1, emissive: 0x0c3c50, emissiveIntensity: 0.4 })); pool.position.set(px, -0.029, pz); G.add(keep(pool)); const rim = new THREE.Mesh(new THREE.BoxGeometry(nx ? 4.1 : span * 0.6 + 0.6, 0.04, nx ? span * 0.6 + 0.6 : 4.1), new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.8 })); rim.position.set(px, -0.039, pz); rim.receiveShadow = true; G.add(rim); }
    if (kind === 'garden' || kind === 'pool') { const d0 = kind === 'pool' ? 7 : 3; for (let i = 0; i < 9; i++) { const [x, z] = at(d0 + rnd() * 9, (rnd() - 0.5) * span); tree(x, z, 0.8 + rnd() * 0.7); } const [hx, hz] = at(d0 + 11, 0); const hedge = new THREE.Mesh(new THREE.BoxGeometry(nx ? 1.2 : span + 8, 1.6, nx ? span + 8 : 1.2), leafM[2]); hedge.position.set(hx, 0.8, hz); G.add(hedge); }
    if (kind === 'city' || kind === 'sky') { const wt = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#c9c6bf'; c.fillRect(0, 0, w, h); c.fillStyle = '#6f8aa3'; for (let y = 6; y < h - 4; y += 10) for (let x = 5; x < w - 6; x += 12) c.fillRect(x, y, 7, 6); });
      for (let i = 0; i < 10; i++) { const bh = (sky ? 2 : 6) + rnd() * (sky ? 6 : 22), bw = 4 + rnd() * 6; const [x, z] = at((sky ? 25 : 9) + rnd() * 18, (rnd() - 0.5) * span * 1.6); const t2 = wt.clone(); t2.needsUpdate = true; t2.repeat.set(bw / 4, bh / 6); const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.8, color: [0xffffff, 0xeee6da, 0xdde4ea][i % 3] })); b.position.set(x, bh / 2 - (sky ? 6 : 0), z); b.castShadow = true; b.receiveShadow = true; G.add(b); } }
  }
}
function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const shade = (col, k) => { const c = C(col).clone(); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };
function floorTex(type, col, W, D) {
  const rnd = mulberry(3);
  if (type === 'tatami') return canvasTex(512, 512, (g, w, h) => { const c0 = '#c9c08a'; g.fillStyle = c0; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(80,90,30,${0.04 + rnd() * 0.05})`; g.fillRect(0, y, w, 1); }
    g.fillStyle = '#4a4636'; const hw = 4; g.fillRect(0, 0, w, hw); g.fillRect(0, h / 2 - hw / 2, w / 2, hw); g.fillRect(0, h - hw, w, hw); g.fillRect(0, 0, hw, h); g.fillRect(w / 2 - hw / 2, 0, hw, h / 2); g.fillRect(w / 2 - hw / 2, h / 2, hw, h / 2); g.fillRect(w - hw, 0, hw, h); g.fillRect(w / 2, h * 0.75 - hw / 2, w / 2, hw); }, [W / 1.82, D / 1.82]);
  if (type === 'herringbone' || type === 'tile') return canvasTex(512, 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.strokeStyle = shade(col, -0.07); g.lineWidth = 2;
    if (type === 'tile') { for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }
    else { const s = 64; for (let y = -s * 2; y < h + s * 2; y += s / 2) for (let x = -s * 2; x < w + s * 2; x += s) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + s / 2, y + s / 2); g.lineTo(x + s / 2 + 16, y + s / 2 - 16); g.stroke(); } }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.025})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); } }, [W / 2, D / 2]);
  if (type === 'carpet') return canvasTex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.06})` : `rgba(0,0,0,${rnd() * 0.06})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [W, D]);
  return canvasTex(512, 512, (g, w, h) => { // 木のフローリング
    const pw = 64; for (let x = 0; x < w; x += pw) for (let y = -rnd() * 300; y < h; y += 300) { g.fillStyle = shade(col, (rnd() - 0.5) * 0.08); g.fillRect(x, y, pw, 300); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(0,0,0,${0.03 + rnd() * 0.04})`; g.beginPath(); const yy = y + rnd() * 300; g.moveTo(x, yy); g.bezierCurveTo(x + 20, yy + 6, x + 40, yy - 6, x + pw, yy + 2); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y, 1.5, 300); g.fillRect(x, y, pw, 1.5); } }, [W / 2.4, D / 2.4]);
}
const wallTex = (col) => canvasTex(256, 256, (g, w, h) => { const r = mulberry(9); g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.025)`; g.fillRect(r() * w, r() * h, 2, 2); } }, [3, 2]);
const weave = (col, col2) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = ((x + y) / 4) % 2 ? shade(col, -0.05) : shade(col, 0.04); g.fillRect(x, y, 4, 4); } g.strokeStyle = col2 || shade(col, -0.15); g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); }, [1, 1]);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function crop(img, b) { if (!img || !b || b.length < 4) return null; const W = img.naturalWidth, H = img.naturalHeight; const x0 = Math.max(0, b[0]) * W, y0 = Math.max(0, b[1]) * H, x1 = Math.min(1, b[2]) * W, y1 = Math.min(1, b[3]) * H; if (x1 - x0 < 8 || y1 - y0 < 8) return null; const c = document.createElement('canvas'); c.width = Math.min(512, x1 - x0); c.height = Math.round(c.width * (y1 - y0) / (x1 - x0)); c.getContext('2d').drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---- 家具（原点＝床の中心、正面が +z） ----
const B = {
  sofa(it) { if (it.model && B[it.model]) return B[it.model](it); const g = new THREE.Group(), { w, d, h } = it, m = M(it.color, { r: 0.95 }), m2 = M(it.color2 || shade(it.color, 0.05), { r: 0.95 }); const arm = Math.min(0.2, w * 0.1), sh = 0.42;
    g.add(box(w, 0.26, d, m, 0, 0.17, 0, 0.05)); g.add(box(w, h - 0.05, 0.22, m, 0, (h - 0.05) / 2 + 0.04, -d / 2 + 0.11, 0.08));
    g.add(box(arm, 0.62, d, m, -w / 2 + arm / 2, 0.31, 0, 0.07)); g.add(box(arm, 0.62, d, m, w / 2 - arm / 2, 0.31, 0, 0.07));
    const n = Math.max(1, Math.round((w - arm * 2) / 0.75)), cw = (w - arm * 2) / n; for (let i = 0; i < n; i++) { g.add(box(cw - 0.02, 0.14, d - 0.26, m2, -w / 2 + arm + cw * (i + 0.5), sh - 0.06, 0.1, 0.06)); g.add(box(cw - 0.06, 0.42, 0.16, m2, -w / 2 + arm + cw * (i + 0.5), sh + 0.2, -d / 2 + 0.3, 0.07)); }
    const pc = it.accent ? M(it.accent) : null; if (pc) for (let i = 0; i < Math.min(3, n); i++) { const p = box(0.4, 0.38, 0.12, pc, -w / 2 + arm + 0.35 + i * 0.6, sh + 0.17, -d / 2 + 0.42, 0.06); p.rotation.x = -0.2; g.add(p); }
    return g; },
  armchair(it) { return B.sofa(it); },
  coffee_table(it) { const g = new THREE.Group(), { w, d, h } = it, m = M(it.color, { r: 0.5 }), lm = M(it.color2 || it.color, { r: 0.5 });
    if (it.shape === 'round') { g.add(cyl(w / 2, w / 2, 0.04, m, 0, h - 0.02, 0, 40)); g.add(cyl(0.05, 0.05, h - 0.04, lm, 0, (h - 0.04) / 2, 0)); g.add(cyl(w * 0.25, w * 0.28, 0.03, lm, 0, 0.015, 0)); }
    else { g.add(box(w, 0.04, d, m, 0, h - 0.02, 0, 0.01)); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.04, h - 0.04, 0.04, lm, sx * (w / 2 - 0.05), (h - 0.04) / 2, sz * (d / 2 - 0.05))); }
    return g; },
  side_table(it) { if (it.model && B[it.model]) return B[it.model](it); return B.coffee_table(it); },
  dining_table(it) { const g = new THREE.Group(), { w, d, h } = it, m = M(it.color, { r: 0.45 });
    if (it.shape === 'round') { g.add(cyl(w / 2, w / 2, 0.035, m, 0, h - 0.02, 0, 48)); g.add(cyl(0.12, 0.22, h - 0.04, m, 0, (h - 0.04) / 2, 0, 32)); }
    else { g.add(box(w, 0.035, d, m, 0, h - 0.02, 0, 0.01)); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.05, h - 0.035, 0.05, m, sx * (w / 2 - 0.06), (h - 0.035) / 2, sz * (d / 2 - 0.06))); }
    return g; },
  desk(it) { return B.dining_table(it); },
  chair(it) { const g = new THREE.Group(), { w, d, h } = it, m = M(it.color); g.add(box(w, 0.05, d, m, 0, 0.45, 0, 0.02)); g.add(box(w, h - 0.47, 0.04, m, 0, 0.47 + (h - 0.47) / 2, -d / 2 + 0.02, 0.02)); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.035, 0.45, 0.035, m, sx * (w / 2 - 0.03), 0.225, sz * (d / 2 - 0.03))); return g; },
  stool(it) { const g = new THREE.Group(), { w, h } = it, m = M(it.color, { r: 1 }); const top = mesh(new THREE.SphereGeometry(w / 2, 32, 16), m, 0, h - w * 0.18, 0); top.scale.y = 0.42; g.add(top);
    for (let i = 0; i < 3; i++) { const a = i * 2.09; g.add(cyl(w * 0.12, w * 0.12, h - w * 0.2, m, Math.cos(a) * w * 0.24, (h - w * 0.2) / 2, Math.sin(a) * w * 0.24, 16)); } return g; },
  bookshelf(it) { const g = new THREE.Group(), { w, d, h } = it, m = M(it.color, { r: 0.7 }), t = 0.025; g.add(box(t, h, d, m, -w / 2 + t / 2, h / 2, 0)); g.add(box(t, h, d, m, w / 2 - t / 2, h / 2, 0)); g.add(box(w, h, t, m, 0, h / 2, -d / 2 + t / 2));
    const n = Math.max(2, Math.round(h / 0.36)), r = mulberry(Math.round(w * 100)); const cols = Math.max(1, Math.round(w / 0.8));
    for (let c = 1; c < cols; c++) g.add(box(t, h, d, m, -w / 2 + c * w / cols, h / 2, 0));
    for (let i = 0; i <= n; i++) { const y = i * (h - t) / n + t / 2; g.add(box(w, t, d, m, 0, y, 0)); if (i < n) for (let k = 0; k < cols * 2; k++) { if (r() < 0.35) continue; const x = -w / 2 + (k + 0.5) * w / (cols * 2); const oh = 0.08 + r() * 0.16; const col = ['#2a2a2a', '#d8d2c6', '#9a8b74', '#ffffff', '#6b5a48'][Math.floor(r() * 5)]; g.add(r() < 0.5 ? cyl(0.035, 0.045, oh, M(col, { r: 0.4 }), x, y + oh / 2 + t / 2, 0, 16) : box(0.06 + r() * 0.08, oh, d * 0.6, M(col), x, y + oh / 2 + t / 2, 0)); } }
    return g; },
  cabinet(it) { const g = new THREE.Group(), { w, d, h } = it, m = M(it.color, { r: 0.55 }); g.add(box(w, h, d, m, 0, h / 2, 0, 0.01)); const n = Math.max(1, Math.round(w / 0.45)); for (let i = 1; i < n; i++) g.add(box(0.004, h - 0.04, 0.004, M(shade(it.color, -0.2)), -w / 2 + i * w / n, h / 2, d / 2)); return g; },
  tv_stand(it) { return B.cabinet(it); },
  kitchen_counter(it) { const g = B.cabinet(it); g.add(box(it.w + 0.02, 0.03, it.d + 0.02, M(it.color2 || '#e8e6e2', { r: 0.3 }), 0, it.h + 0.015, 0)); return g; },
  fridge(it) { return B.cabinet(it); },
  tv(it) { const g = new THREE.Group(), { w, h } = it; g.add(box(w, h, 0.05, M('#111111', { r: 0.25, m: 0.3 }), 0, it.y0 || 0.75 + h / 2, 0)); return g; },
  bed(it) { const g = new THREE.Group(), { w, d } = it, m = M(it.color2 || '#8a7560'); g.add(box(w, 0.3, d, m, 0, 0.15, 0, 0.02)); g.add(box(w - 0.04, 0.22, d - 0.06, M(it.color || '#f2efe9', { r: 1 }), 0, 0.41, 0.02, 0.06)); g.add(box(w, 0.9, 0.06, m, 0, 0.45, -d / 2 + 0.03, 0.02)); for (let i = 0; i < 2; i++) g.add(box(w / 2 - 0.15, 0.12, 0.35, M('#ffffff', { r: 1 }), (i - 0.5) * w / 2, 0.58, -d / 2 + 0.3, 0.05)); return g; },
  floor_lamp(it, ctx) { const g = new THREE.Group(), { h } = it, mm = M(it.color2 || '#c9c9c9', { r: 0.3, m: 0.7 }); g.add(cyl(0.16, 0.18, 0.025, mm, 0, 0.012, 0)); g.add(cyl(0.012, 0.012, h - 0.25, mm, 0, (h - 0.25) / 2, 0, 8));
    g.add(cyl(0.12, 0.22, 0.26, M(it.color || '#f6f3ea', { e: '#fff1d6', ei: 0.6, side: THREE.DoubleSide }), 0, h - 0.13, 0, 32)); const L = new THREE.PointLight(0xffe2b8, 2.5, 5, 1.6); L.position.set(0, h - 0.25, 0); g.add(L); ctx.lamps.push(L); return g; },
  table_lamp(it, ctx) { const g = new THREE.Group(), { h } = it; g.add(cyl(0.04, 0.07, h * 0.55, M(it.color2 || '#d8d2c6'), 0, h * 0.275, 0)); g.add(cyl(0.08, 0.13, h * 0.4, M(it.color || '#f6f3ea', { e: '#fff1d6', ei: 0.6 }), 0, h * 0.78, 0)); const L = new THREE.PointLight(0xffe2b8, 1.6, 3, 1.6); L.position.set(0, h * 0.7, 0); g.add(L); ctx.lamps.push(L); return g; },
  ceiling_light(it, ctx) { const g = new THREE.Group(); g.add(box(it.w, 0.06, it.d, M('#ffffff', { e: '#ffffff', ei: 0.9 }), 0, ctx.H - 0.04, 0, 0.01)); const L = new THREE.PointLight(0xfff4e6, 4, 7, 1.4); L.position.set(0, ctx.H - 0.3, 0); g.add(L); ctx.lamps.push(L); return g; },
  pendant_lamp(it, ctx) { const g = new THREE.Group(); g.add(cyl(0.004, 0.004, 0.8, M('#333'), 0, ctx.H - 0.4, 0, 6)); g.add(cyl(0.05, it.w / 2, 0.22, M(it.color || '#f2f2f2', { e: '#fff1d6', ei: 0.4 }), 0, ctx.H - 0.9, 0, 32)); const L = new THREE.PointLight(0xffe2b8, 2.5, 5, 1.6); L.position.set(0, ctx.H - 1.0, 0); g.add(L); ctx.lamps.push(L); return g; },
  rug(it) { const g = new THREE.Group(), { w, d } = it; const r = mesh(new THREE.BoxGeometry(w, 0.012, d), M(it.color, { map: weave(it.color, it.color2), r: 1 }), 0, 0.006, 0, false); g.add(r); return g; },
  plant(it) { const g = new THREE.Group(), { w, h } = it; g.add(cyl(w * 0.32, w * 0.25, h * 0.28, M(it.color2 || '#c9b8a0', { r: 0.9 }), 0, h * 0.14, 0)); const lm = M(it.color || '#4f6b3a', { r: 0.9 }), r = mulberry(5);
    for (let i = 0; i < 9; i++) { const s = mesh(new THREE.IcosahedronGeometry(w * (0.18 + r() * 0.14), 0), lm, (r() - 0.5) * w * 0.6, h * (0.45 + r() * 0.5), (r() - 0.5) * w * 0.6); g.add(s); } return g; },
  tree(it) { const g = new THREE.Group(), { w, h } = it, lm = M(it.color || '#2f4a35', { r: 0.95 }); g.add(cyl(w * 0.2, w * 0.25, 0.25, M(it.color2 || '#e8e2d6'), 0, 0.125, 0)); for (let i = 0; i < 4; i++) { const r0 = w / 2 * (1 - i * 0.2), hh = (h - 0.25) / 3; g.add(mesh(new THREE.ConeGeometry(r0, hh, 18), lm, 0, 0.25 + hh / 2 + i * hh * 0.62, 0)); } return g; },
  art(it, ctx) { const g = new THREE.Group(), { w, h } = it; const tex = crop(ctx.img, it.img_box); g.add(box(w + 0.04, h + 0.04, 0.03, M(it.color2 || '#222222'), 0, 0, 0)); g.add(mesh(new THREE.PlaneGeometry(w, h), tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }) : M(it.color || '#ffffff'), 0, 0, 0.022)); g.position.y = it.y0 || 1.5; return g; },
  mirror(it) { const g = new THREE.Group(); g.add(box(it.w, it.h, 0.02, M('#dfe8ee', { r: 0.05, m: 0.9 }), 0, (it.y0 || 0.3) + it.h / 2, 0)); return g; },
  curtain(it) { const g = new THREE.Group(), { w, h } = it; const geo = new THREE.PlaneGeometry(w, h, Math.max(8, Math.round(w * 20)), 1); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26) * 0.04); geo.computeVertexNormals();
    const c = mesh(geo, M(it.color || '#f4f1ea', { t: 0.86, side: THREE.DoubleSide, r: 1 }), 0, h / 2 + 0.02, 0); c.castShadow = false; g.add(c); g.add(box(w, 0.04, 0.06, M('#d8d8d8'), 0, h + 0.03, 0)); return g; },
  ac_unit(it, ctx) { const g = new THREE.Group(); g.add(box(it.w, it.h, it.d, M(it.color || '#f4f4f4', { r: 0.4 }), 0, (it.y0 || ctx.H - 0.45), 0, 0.03)); g.add(box(it.w * 0.9, 0.02, 0.02, M('#cccccc'), 0, (it.y0 || ctx.H - 0.45) - it.h / 2 + 0.04, it.d / 2)); return g; },
  stairs(it) { const g = new THREE.Group(), { w, d, h } = it, m = M(it.color || '#c49a6c', { r: 0.6 }); const n = Math.max(3, Math.round(h / 0.2)); for (let i = 0; i < n; i++) g.add(box(w, (i + 1) * h / n, d / n, m, 0, (i + 1) * h / n / 2, d / 2 - (i + 0.5) * d / n)); return g; },
  railing(it) { const g = new THREE.Group(), { w, h } = it, m = M(it.color || '#c49a6c', { r: 0.6 }); g.add(box(w, 0.05, 0.06, m, 0, h, 0)); for (let x = -w / 2; x <= w / 2 + 1e-3; x += 0.12) g.add(box(0.03, h, 0.03, m, x, h / 2, 0)); return g; },
  niche(it, ctx) { const g = new THREE.Group(); g.add(box(it.w, it.h, 0.02, M(shade(ctx.wallColor, -0.06)), 0, (it.y0 || 1.2) + it.h / 2, 0, 0.01)); return g; },
  toilet(it) { const g = new THREE.Group(), w = M('#ffffff', { r: 0.2 }); g.add(box(0.38, 0.4, 0.5, w, 0, 0.2, 0.05, 0.12)); g.add(box(0.4, 0.4, 0.18, w, 0, 0.6, -0.2, 0.04)); return g; },
  bathtub(it) { const g = new THREE.Group(); g.add(box(it.w, it.h, it.d, M('#ffffff', { r: 0.2 }), 0, it.h / 2, 0, 0.05)); g.add(box(it.w - 0.1, 0.02, it.d - 0.1, M('#cfe3ea', { r: 0.05 }), 0, it.h - 0.05, 0)); return g; },
  // 和室：襖・障子・押入れは壁に沿う引き戸、床の間は壁の奥の一段高い所
  fusuma(it, ctx) { const g = new THREE.Group(), { w } = it, h = Math.min(it.h, ctx.H - 0.05), n = Math.max(2, Math.round(w / 0.9)), pw = w / n; const paper = M(it.color || '#efe6d2', { r: 0.9 }), fr = M(it.color2 || '#3b2a1e', { r: 0.6 });
    g.add(box(w + 0.04, 0.06, 0.05, fr, 0, h + 0.03, 0)); for (let i = 0; i < n; i++) { const x = -w / 2 + pw * (i + 0.5); g.add(box(pw - 0.012, h - 0.01, 0.02, paper, x, h / 2, (i % 2) * 0.012)); g.add(box(0.02, h, 0.03, fr, x - pw / 2 + 0.01, h / 2, 0.005)); g.add(box(0.02, 0.07, 0.03, M('#2a2a2a', { m: 0.6, r: 0.4 }), x + (i % 2 ? -1 : 1) * (pw / 2 - 0.1), h * 0.48, 0.02)); }
    g.add(box(0.02, h, 0.03, fr, w / 2 - 0.01, h / 2, 0.005)); return g; },
  shoji(it, ctx) { const g = new THREE.Group(), { w } = it, h = Math.min(it.h, ctx.H - 0.05), n = Math.max(2, Math.round(w / 0.9)), pw = w / n; const paper = M('#f7f4ec', { r: 0.95, e: '#fffaf0', ei: ctx.day ? 0.35 : 0.05 }), wd = M(it.color2 || '#c9a878', { r: 0.7 });
    for (let i = 0; i < n; i++) { const x = -w / 2 + pw * (i + 0.5); g.add(box(pw - 0.01, h - 0.02, 0.008, paper, x, h / 2, 0)); for (let c = 0; c <= 3; c++) g.add(box(0.012, h, 0.02, wd, x - pw / 2 + c * pw / 3, h / 2, 0.006)); for (let r = 0; r <= 6; r++) g.add(box(pw, 0.012, 0.02, wd, x, 0.02 + r * (h - 0.04) / 6, 0.006)); }
    return g; },
  oshiire(it, ctx) { const g = B.fusuma({ ...it, h: Math.min(it.h || 1.8, ctx.H - 0.05) }, ctx); g.add(box(it.w, 0.04, 0.04, M(it.color2 || '#3b2a1e'), 0, 0.02, 0.01)); return g; },
  tokonoma(it, ctx) { const g = new THREE.Group(), { w } = it, d = Math.min(0.6, it.d || 0.5); g.add(box(w, 0.1, d, M(it.color || '#8a6a48', { r: 0.4 }), 0, 0.05, d / 2 - 0.02)); g.add(box(w, ctx.H - 0.45, 0.02, M(shade(ctx.wallColor, -0.08)), 0, (ctx.H - 0.45) / 2 + 0.1, 0.012));
    g.add(box(0.5, 1.1, 0.01, M('#efe7d6'), 0, 1.25, 0.03)); g.add(box(0.06, 0.06, 0.06, M('#d8cbb0'), w * 0.25, 0.13, d / 2)); g.add(box(w + 0.02, 0.08, 0.06, M('#5a4030'), 0, ctx.H - 0.4, 0.03)); return g; },
  chabudai(it) { const g = new THREE.Group(), h = Math.min(it.h, 0.4), m = M(it.color || '#7a5234', { r: 0.4 }); g.add(cyl(it.w / 2, it.w / 2, 0.035, m, 0, h - 0.018, 0, 40)); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.add(box(0.04, h - 0.03, 0.04, m, a * it.w * 0.28, (h - 0.03) / 2, b * it.w * 0.28)); return g; },
  kotatsu(it) { const g = new THREE.Group(), h = Math.min(it.h, 0.45); g.add(box(it.w + 0.5, h - 0.04, it.d + 0.5, M(it.color2 || '#a8553e', { r: 1 }), 0, (h - 0.04) / 2, 0, 0.12)); g.add(box(it.w, 0.035, it.d, M(it.color || '#8a6240', { r: 0.4 }), 0, h - 0.017, 0, 0.01)); return g; },
  zabuton(it) { const g = new THREE.Group(); g.add(box(0.55, 0.07, 0.6, M(it.color || '#7a3b46', { r: 1 }), 0, 0.035, 0, 0.03)); return g; },
  box(it) { const g = new THREE.Group(); g.add(box(it.w, it.h, it.d, M(it.color), 0, it.h / 2 + (it.y0 || 0), 0, 0.02)); return g; },
};
Object.assign(B, WA_ITEMS, NORDIC_ITEMS, LV_ITEMS, OBA_ITEMS); B.block = () => new THREE.Group(); B.pouf = B.stool; B.ottoman = B.stool; B.shelf = B.bookshelf; B.sideboard = B.cabinet; B.lamp = B.floor_lamp; B.light = B.ceiling_light; B.wall_art = B.art; B.picture = B.art;
const WALLY = new Set(['outlet', 'art', 'wall_art', 'picture', 'mirror', 'niche', 'ac_unit', 'curtain', 'fusuma', 'shoji', 'oshiire', 'tokonoma']); const DEFC = { chabudai: '#7a5234', kotatsu: '#8a6240', zabuton: '#7a3b46', fusuma: '#efe6d2', oshiire: '#efe6d2', shoji: '#f7f4ec', tokonoma: '#8a6a48' }; const WALL_ALWAYS = new Set(['fusuma', 'shoji', 'oshiire', 'tokonoma']); // 和室の建具は部屋の真ん中に置かない
const NOBLOCK = new Set(['outlet', 'chocolate', 'fusuma', 'shoji', 'oshiire', 'zabuton', 'rug', 'art', 'wall_art', 'picture', 'curtain', 'ac_unit', 'ceiling_light', 'light', 'pendant_lamp', 'mirror', 'niche', 'tv']);

// ---- 部屋 ----
export function buildScene(spec, img, { day = true } = {}) {
  const R = spec.room || {}; const W = clamp(R.w, 2, 14, 4.5), D = clamp(R.d, 2, 14, 5), H = clamp(R.h, 2.1, 7, 2.5);
  const wallColor = '#' + C(R.wall_color, '#eeeae3').getHexString(), floorColor = '#' + C(R.floor_color, '#c8b49a').getHexString();
  const group = new THREE.Group(); const ctx = { img, H, day, lamps: [], wallColor };
  const fm = M(floorColor, { map: floorTex(R.floor_type, floorColor, W, D), r: R.floor_type === 'tile' || R.floor_type === 'herringbone' ? 0.45 : 0.7 });
  group.add(mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), fm, 0, 0, 0, false));
  const WA = R.style === 'washitsu', NO = R.style === 'nordic'; const cm = M(R.ceiling_color || '#f7f6f3', { side: THREE.DoubleSide }); const ceil = mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), cm, 0, H + (WA ? 0.01 : 0), 0, false); group.add(ceil);
  // 壁（開口部を穴として抜く）
  const wm = M(wallColor, { map: wallTex(wallColor), r: 0.95 });
  const walls = { n: { len: W, pos: [0, -D / 2], rot: 0 }, s: { len: W, pos: [0, D / 2], rot: Math.PI }, w: { len: D, pos: [-W / 2, 0], rot: Math.PI / 2 }, e: { len: D, pos: [W / 2, 0], rot: -Math.PI / 2 } };
  // 壁の上の位置 → 部屋座標（壁の内側から見て左→右が +）
  const along = (k, t) => { const w = walls[k]; const c = Math.cos(w.rot), s = Math.sin(w.rot); return [w.pos[0] + t * c, w.pos[1] - t * s]; };
  const ops = (spec.openings || []).filter(o => walls[o.wall]);
  for (const [k, w] of Object.entries(walls)) {
    const sh = new THREE.Shape(); sh.moveTo(-w.len / 2, 0); sh.lineTo(w.len / 2, 0); sh.lineTo(w.len / 2, H); sh.lineTo(-w.len / 2, H); sh.closePath();
    for (const o of ops.filter(o => o.wall === k)) { const ow = clamp(o.width, 0.4, w.len - 0.1, 1), oh = clamp(o.height, 0.5, H - 0.02, 2), sill = clamp(o.sill, 0, H - oh, 0); const t = wallT(o, k, W, D, ow, w.len); const hole = new THREE.Path(); hole.moveTo(t - ow / 2, sill); hole.lineTo(t + ow / 2, sill); hole.lineTo(t + ow / 2, sill + oh); hole.lineTo(t - ow / 2, sill + oh); hole.closePath(); sh.holes.push(hole); o._t = t; o._w = ow; o._h = oh; o._s = sill; }
    const wl = mesh(new THREE.ShapeGeometry(sh), wm, 0, 0, 0, false); wl.position.set(w.pos[0], 0, w.pos[1]); wl.rotation.y = w.rot; group.add(wl);
    // 巾木
    if (WA || NO) continue;
    const bb = box(w.len, 0.06, 0.012, M(shade(wallColor, -0.05)), 0, 0.03, 0.006); const bg = new THREE.Group(); bg.add(bb); bg.position.set(w.pos[0], 0, w.pos[1]); bg.rotation.y = w.rot; group.add(bg);
  }
  // 窓・ガラス戸・ドア
  const outside = [];
  for (const o of ops) { const w = walls[o.wall]; const g = new THREE.Group(); g.position.set(w.pos[0], 0, w.pos[1]); g.rotation.y = w.rot; group.add(g);
    const fmat = M(o.frame_color || '#2a2a2a', { r: 0.4, m: 0.4 }), t = o._t, ow = o._w, oh = o._h, s0 = o._s, ft = 0.045;
    if (o.kind === 'shoji') { o._dir = o.wall; continue; }
    if (o.kind === 'casement' || o.kind === 'passage' || o.kind === 'alcove') continue;
    if (o.kind === 'door') { g.add(box(ow - 0.02, oh - 0.01, 0.04, M(o.frame_color || '#e9e4dc', { r: 0.5 }), t, s0 + oh / 2, -0.02)); g.add(cyl(0.02, 0.02, 0.12, M('#b0b0b0', { m: 0.8, r: 0.3 }), t + ow / 2 - 0.1, 1.0, 0.03, 12)); continue; }
    for (const [x, y, ww, hh] of [[t - ow / 2, s0 + oh / 2, ft, oh], [t + ow / 2, s0 + oh / 2, ft, oh], [t, s0, ow, ft], [t, s0 + oh, ow, ft]]) g.add(box(ww, hh, 0.07, fmat, x, y, 0));
    const mull = Math.max(0, Math.round(ow / 1.1) - 1); for (let i = 1; i <= mull; i++) g.add(box(ft * 0.8, oh, 0.06, fmat, t - ow / 2 + i * ow / (mull + 1), s0 + oh / 2, 0));
    if (o.kind === 'window' || o.kind === 'glass_door') { const gl = mesh(new THREE.PlaneGeometry(ow, oh), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.12, metalness: 0 }), t, s0 + oh / 2, 0, false); gl.castShadow = false; g.add(gl); }
    if (o.kind === 'glass_door' && s0 < 0.1) g.add(box(ow, 0.03, 0.1, fmat, t, 0.015, 0)); // 敷居（レールの段差）
    o._dir = o.wall;
  }
  // 家具
  const foot = []; const items = (spec.items || []).slice(0, 60);
  for (const it0 of items) { const f = B[it0.type] || B.box; const it = { ...it0, w: clamp(it0.w, 0.05, 8, 0.6), d: clamp(it0.d, 0.02, 8, 0.6), h: clamp(it0.h, 0.01, 7, 0.8), color: '#' + C(it0.color, DEFC[it0.type] || '#b8b2a8').getHexString(), color2: it0.color2 ? '#' + C(it0.color2).getHexString() : null, accent: it0.accent ? '#' + C(it0.accent).getHexString() : null };
    const x = clamp(it0.x, -W / 2, W / 2, 0), z = clamp(it0.z, -D / 2, D / 2, 0); const wd0 = Math.min(W / 2 - Math.abs(x), D / 2 - Math.abs(z));
    const wallLike = (it.type === 'box' || it.type === 'cabinet') && it.h >= 1.5 && Math.min(it.w, it.d) <= 0.35 && Math.max(it.w, it.d) >= 0.9; // 薄くて背の高い「仕切り壁」
    if ((wallLike || WALL_ALWAYS.has(it.type)) && wd0 > 1.2) continue; // 部屋の真ん中の壁・襖は作らない（隣の部屋との境は部屋の壁として扱う）
    if (wallLike && it.w < it.d) { const t = it.w; it.w = it.d; it.d = t; }
    const o = f(it, ctx); o.position.x = x; o.position.z = z; if (it0.y0 > 0 && !['art', 'frame', 'wall_art', 'picture', 'mirror', 'niche', 'ac_unit', 'tv', 'box', 'ceiling_light', 'light', 'pendant_lamp', 'floor_lamp', 'lamp'].includes(it.type)) o.position.y = Math.min(+it0.y0, H - it.h - 0.05); /* 天井の照明は天井に固定（y0を足すと屋根の上に浮く） */ o.rotation.y = (it0.rot_deg || 0) * Math.PI / 180; o.userData.item = it.type;
    // 壁に付く物は、いちばん近い壁にぴったり沿わせる（壁にめり込む・重なって ちらつくのを防ぐ）
        if (WALLY.has(it.type) || wallLike) { const dd = [[W / 2 - x, 'e'], [x + W / 2, 'w'], [D / 2 - z, 's'], [z + D / 2, 'n']].sort((a, b) => a[0] - b[0])[0]; const th = (it.type === 'outlet' ? 0.001 : it.type === 'curtain' ? 0.09 : it.type === 'ac_unit' ? it.d / 2 + 0.01 : wallLike ? Math.min(it.w, it.d) / 2 + 0.01 : it.type === 'tokonoma' ? 0.012 : 0.03);
      if (dd[0] < 0.6 || WALL_ALWAYS.has(it.type) || wallLike) { const k = dd[1]; if (k === 'e') { o.position.x = W / 2 - th; o.rotation.y = -Math.PI / 2; } if (k === 'w') { o.position.x = -W / 2 + th; o.rotation.y = Math.PI / 2; } if (k === 's') { o.position.z = D / 2 - th; o.rotation.y = Math.PI; } if (k === 'n') { o.position.z = -D / 2 + th; o.rotation.y = 0; } } }
    group.add(o);
    if (!NOBLOCK.has(it.type) && !(it.y0 > 0.9)) foot.push({ x: o.position.x, z: o.position.z, w: it.w + (it.type === 'kotatsu' ? 0.75 : 0), d: it.d + (it.type === 'kotatsu' ? 0.75 : 0), r: o.rotation.y, type: it.type, h: it.h + (it0.y0 > 0 && it.type !== 'box' ? it0.y0 : 0) + (it.type === 'box' ? (it0.y0 || 0) : 0), shape: it.shape });
    if (it.type === 'rug') foot.push({ x, z, w: it.w, d: it.d, r: o.rotation.y, type: 'rug', h: 0.012 }); }
  if (NO) styleNordic({ group, W, D, H, walls, ops, along });
  if (R.style === 'oba') styleOba({ group, W, D, H, walls, ops, along });
  let jp = null; if (WA) styleWashitsu({ group, W, D, H, day, lamps: ctx.lamps, outsideHook: (o) => { jp = o; } });
  buildOutside(group, W, D, H, ops, outside, jp ? { japanese: jp } : {});
  // 光：空の明るさ＋窓からの日差し（影つき）＋天井の灯り
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8cfc2, day ? 1.25 : 0.06); group.add(hemi);
  const amb = new THREE.AmbientLight(0xffffff, day ? 0.35 : 0.02); group.add(amb);
  const win = ops.find(o => o.kind !== 'door'); const sun = new THREE.DirectionalLight(0xfff3df, day ? 2.4 : 0); const wp = win ? along(win.wall, win._t) : [0, -D / 2];
  sun.position.set(wp[0] * 2.2 + 1, H + 3, wp[1] * 2.2); sun.target.position.set(0, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -Math.max(W, D); sc.right = sc.top = Math.max(W, D); sc.near = 0.5; sc.far = 40; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; group.add(sun, sun.target);
  const outMats = new Set(); for (const o of outside) { if (o.isObject3D) o.traverse(q => { if (q.material) outMats.add(q.material); }); else if (o.material) outMats.add(o.material); }
  const dimOut = (d) => { for (const m of outMats) { if (!m.color) continue; if (!m.userData.c0) m.userData.c0 = m.color.clone(); m.color.copy(m.userData.c0).multiplyScalar(d ? 1 : 0.12); } }; dimOut(day);
  // 歩ける所：部屋の内側 − 家具（少し太らせる）
  const inFoot = (x, z, f, pad) => { const c = Math.cos(f.r), s = Math.sin(f.r); const lx = (x - f.x) * c - (z - f.z) * s, lz = (x - f.x) * s + (z - f.z) * c; return Math.abs(lx) < f.w / 2 + pad && Math.abs(lz) < f.d / 2 + pad; };
  const reach = (x, z, b) => { if (Math.abs(x) > W / 2 - 0.25 || Math.abs(z) > D / 2 - 0.25) return false; for (const f of foot) if (f.type !== 'rug' && !(b === 'baby' && f.type === 'kotatsu') && inFoot(x, z, f, 0.12)) return false; return true; };
  const kf = foot.find(f => f.type === 'kotatsu'); const kot = kf ? { x: kf.x, z: kf.z, hs: kf.w / 2 } : null; let kotGlow = null; group.traverse(o => { if (o.name === 'kotGlow') kotGlow = o; });
  const nearestFree = (x, z) => { if (reach(x, z)) return [x, z]; let best = [0, 0], bd = 1e9; for (let i = -W / 2; i < W / 2; i += 0.1) for (let j = -D / 2; j < D / 2; j += 0.1) if (reach(i, j)) { const dd = Math.hypot(i - x, j - z); if (dd < bd) { bd = dd; best = [i, j]; } } return best; };
  const cam = spec.camera || {}; const start = nearestFree(clamp(cam.x, -W / 2, W / 2, 0), clamp(cam.z, -D / 2, D / 2, D / 2 - 0.8));
  const look = [clamp(cam.look_x, -W, W, 0), clamp(cam.look_z, -D, D, 0)];
  // 敷居・ラグのふち（80歳のすり足がひっかかる）
  const lips = [];
  for (const o of ops) if (o.kind === 'shoji' && o._s < 0.1) { const a = along(o.wall, o._t - o._w / 2), b = along(o.wall, o._t + o._w / 2); const w = walls[o.wall]; const nx = Math.sin(w.rot) * 0.15, nz = Math.cos(w.rot) * 0.15; lips.push({ id: 'sill_' + o.wall, a: [a[0] + nx, a[1] + nz], b: [b[0] + nx, b[1] + nz], h: 0.03, txt: '縁側の敷居 3cm', fix: 'sill', who: ['old'] }); }
  for (const o of ops) if (o.kind === 'passage') { const a = along(o.wall, o._t - o._w / 2), b = along(o.wall, o._t + o._w / 2); const w = walls[o.wall]; const nx = Math.sin(w.rot) * 0.12, nz = Math.cos(w.rot) * 0.12; lips.push({ id: 'sill_' + o.wall, a: [a[0] + nx, a[1] + nz], b: [b[0] + nx, b[1] + nz], h: 0.02, txt: '隣の部屋との敷居 2cm', fix: 'sill', who: ['old'] }); }
  for (const o of ops) if (o.kind === 'glass_door' && o._s < 0.1) { const a = along(o.wall, o._t - o._w / 2), b = along(o.wall, o._t + o._w / 2); const w = walls[o.wall]; const nx = -Math.sin(w.rot) * -0.2, nz = -Math.cos(w.rot) * -0.2; lips.push({ id: 'sill_' + o.wall, a: [a[0] + nx, a[1] + nz], b: [b[0] + nx, b[1] + nz], h: 0.03, txt: 'ガラス戸のレール 3cm', fix: 'sill', who: ['old'] }); }
  for (const f of foot.filter(f => f.type === 'rug')) { const c = Math.cos(f.r), s = Math.sin(f.r); const P = (lx, lz) => [f.x + lx * c + lz * s, f.z - lx * s + lz * c]; const hw = f.w / 2, hd = f.d / 2; lips.push({ id: 'rug' + Math.round(f.x * 10) + Math.round(f.z * 10), a: P(-hw, hd), b: P(hw, hd), h: 0.015, txt: 'ラグのふち 1.5cm', fix: 'rug_tape', who: ['old'] }); }
  for (const L of ctx.lamps) { L.userData.ni = L.intensity; }
  const setDay = (d) => { hemi.intensity = d ? 1.25 : 0.14; amb.intensity = d ? 0.35 : 0.04; sun.intensity = d ? 2.4 : 0; for (const L of ctx.lamps) L.intensity = L.userData.ni * (d ? 0.25 : (spec._lightsOffAtNight ? 0 : 1)); dimOut(d); };
  setDay(day);
  // とがった角：四角い家具の天板の角（丸い物・ソファ・ベッドは除く）
  const SHARP = new Set(['coffee_table', 'side_table', 'dining_table', 'desk', 'cabinet', 'tv_stand', 'kitchen_counter', 'bookshelf', 'shelf', 'sideboard', 'box', 'fridge', 'stairs', 'chair']);
  const corners = []; const crm = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.9 }); // 家具の向こうの角が透けて宙に浮いて見えないように
  for (const f of foot) { if (!SHARP.has(f.type) || f.shape === 'round') continue; const c = Math.cos(f.r), s = Math.sin(f.r); const hy = f.type === 'stairs' ? f.h / 3 : f.type === 'chair' ? Math.min(f.h, 0.47) : f.h; // 椅子は座面の角（背もたれの高さだと前の角が宙に浮く）
    const pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const lx = a * f.w / 2, lz = b * f.d / 2; return [f.x + lx * c + lz * s, hy, f.z - lx * s + lz * c]; });
    const free = pts.filter(p => Math.abs(p[0]) < W / 2 - 0.15 && Math.abs(p[2]) < D / 2 - 0.15); // 壁に付いている角は除く
    if (!free.length) continue; corners.push({ type: f.type, h: hy, pts: free });
    for (const p of free) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), crm); m.position.set(...p); m.renderOrder = 5; m.userData.corner = true; group.add(m); } }
  return { group, W, D, H, reach, kot, kotGlow, corners, start, look, lips, foot, setDay, camH: 0, floorC: look, parts: [], eyeCam: { h: clamp(cam.height, 0.3, 6, 1.4), pitch: (cam.pitch_deg ?? 8) * Math.PI / 180 } };
}
function wallT(o, k, W, D, ow, len) { // 開口部の中心（壁を内側から見て左→右）
  let t = Number.isFinite(o.center) ? o.center : 0; // center = 部屋座標（n/s壁ならx、e/w壁ならz）
  if (k === 's' || k === 'w') t = -t; // 内側から見た左右に合わせる
  return clamp(t, -len / 2 + ow / 2 + 0.03, len / 2 - ow / 2 - 0.03, 0);
}
function clamp(v, a, b, d) { v = Number(v); if (!Number.isFinite(v)) return d; return Math.max(a, Math.min(b, v)); }
