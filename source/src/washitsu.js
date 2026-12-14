// 手で作り込んだ和室（8畳＋床の間・床脇・縁側・庭）。写真なし、すべてその場で描いた質感
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const U = 0.91; // 半間
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tex = (w, h, draw, rep = [1, 1], srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: o.map ? 0xffffff : c, map: o.map || null, roughness: o.r ?? 0.8, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.t, opacity: o.t ?? 1, side: o.side ?? THREE.FrontSide, bumpMap: o.bump || null, bumpScale: o.bs ?? 1 });
const mk = (g, m, x, y, z, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
const bx = (w, h, d, m, x, y, z, r = 0) => mk(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cy = (rt, rb, h, m, x, y, z, s = 20) => mk(new THREE.CylinderGeometry(rt, rb, h, s), m, x, y, z);

// ---- 質感 ----
function woodTex(base, dark, rep = [1, 1], vertical = false, knots = false) { return tex(256, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = rnd() * w, a = 0.04 + rnd() * 0.1; g.strokeStyle = `rgba(${dark},${a})`; g.lineWidth = 0.6 + rnd() * 2.2; g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.012 + i) * 4 + (rnd() - 0.5) * 1.2, y); g.stroke(); }
  if (knots) for (let k = 0; k < 2; k++) { const x = rnd() * w, y = rnd() * h; for (let r = 3; r < 26; r += 3) { g.strokeStyle = `rgba(${dark},.12)`; g.beginPath(); g.ellipse(x, y, r * 0.5, r * 1.6, 0, 0, 6.28); g.stroke(); } } if (vertical) {} }, rep); }
const WOOD_HINOKI = () => woodTex('#d9b98c', '120,80,40', [1, 1]);
const WOOD_SUGI = () => woodTex('#c59a68', '110,60,30', [1, 1], false, true);
const WOOD_DARK = () => woodTex('#6a4a32', '30,15,5', [1, 1]);
function tatamiTex(shade = 0) { return tex(256, 512, (g, w, h) => { const base = [196 - shade * 10, 190 - shade * 6, 132 - shade * 14]; g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 3) { const v = (rnd() - 0.5) * 22; g.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v * 0.6},1)`; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(60,60,20,.10)'; g.fillRect(x + 2, 0, 1, h); }
  for (let y = 0; y < h; y += 26) { g.fillStyle = 'rgba(70,70,30,.10)'; g.fillRect(0, y, w, 1.5); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,90,40,${rnd() * 0.06})`; g.fillRect(rnd() * w, rnd() * h, 2, 8 + rnd() * 20); } }, [1, 1]); }
function juraku(col) { return tex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = rnd(); g.fillStyle = v > 0.6 ? `rgba(255,250,235,${rnd() * 0.25})` : v > 0.2 ? `rgba(90,60,30,${rnd() * 0.18})` : `rgba(40,30,20,${rnd() * 0.3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5); } for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(200,170,110,${0.2 + rnd() * 0.2})`; g.lineWidth = 0.6; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 10, y + (rnd() - 0.5) * 10); g.stroke(); } }, [3, 3]); }
function washi(day) { return tex(256, 256, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(180,165,130,${rnd() * 0.22})`; g.lineWidth = 0.5 + rnd(); g.beginPath(); const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = 6 + rnd() * 26; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 1) * l * 0.5, y + Math.sin(a + 1) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }, [1, 1]); }
// 襖紙：淡い唐紙（雲と青海波の文様をその場で描く）
function karakami() { return tex(512, 1024, (g, w, h) => { g.fillStyle = '#ece3cc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(150,130,90,${rnd() * 0.06})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  g.strokeStyle = 'rgba(190,165,105,.55)'; g.lineWidth = 2; const R = 26; for (let row = 0; row < h / (R * 0.5) + 2; row++) for (let col = -1; col < w / (R * 2) + 1; col++) { const cx = col * R * 2 + (row % 2) * R, cy2 = row * R * 0.5; if (cy2 > h * 0.62) continue; for (let r = R; r > 4; r -= 7) { g.beginPath(); g.arc(cx, cy2, r, Math.PI, 0); g.stroke(); } }
  g.fillStyle = 'rgba(222,205,160,.28)'; for (let k = 0; k < 5; k++) { const x = rnd() * w, y = h * 0.66 + rnd() * h * 0.3; g.beginPath(); for (let a = 0; a < 6.28; a += 0.5) g.arc(x + Math.cos(a) * 34, y + Math.sin(a) * 12, 22, 0, 6.28); g.fill(); }
  g.fillStyle = 'rgba(240,232,210,1)'; g.fillRect(0, h * 0.62, w, 6); }, [1, 1]); }
// 掛け軸：墨の円相と山（オリジナル）
function scrollTex() { return tex(256, 768, (g, w, h) => { g.fillStyle = '#f1ead8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(160,140,100,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  g.strokeStyle = 'rgba(25,20,15,.88)'; g.lineCap = 'round'; for (let a = 0.3; a < 5.9; a += 0.04) { g.lineWidth = 9 + Math.sin(a * 2) * 4 + (a > 5.4 ? -(a - 5.4) * 14 : 0); g.beginPath(); g.arc(w / 2, h * 0.3, 78, a, a + 0.06); g.stroke(); }
  g.fillStyle = 'rgba(40,40,40,.35)'; g.beginPath(); g.moveTo(10, h * 0.86); g.lineTo(70, h * 0.66); g.lineTo(120, h * 0.78); g.lineTo(170, h * 0.6); g.lineTo(246, h * 0.86); g.fill(); g.fillStyle = 'rgba(40,40,40,.18)'; g.beginPath(); g.moveTo(40, h * 0.9); g.lineTo(140, h * 0.72); g.lineTo(240, h * 0.9); g.fill();
  g.fillStyle = '#b3261e'; g.fillRect(w - 46, h * 0.48, 16, 16); }); }
function quilt() { return tex(256, 256, (g, w, h) => { g.fillStyle = '#7d2f3a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(240,210,170,.55)'; g.lineWidth = 3; for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, y + 16, 12, 0, 6.28); g.stroke(); g.beginPath(); g.arc(x + 16, y + 16, 5, 0, 6.28); g.stroke(); } for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.08})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [3, 3]); }
function fabric(col, lines) { return tex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${rnd() * 0.07})` : `rgba(0,0,0,${rnd() * 0.09})`; g.fillRect(rnd() * w, rnd() * h, 1, 2); } if (lines) { g.strokeStyle = lines; g.lineWidth = 2; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } } }, [2, 2]); }

// ---- 部屋の設計（家具の足元・危険・ルートはこの数値で計算） ----
export const WASHITSU = {
  room: { w: 4 * U, d: 4 * U, h: 2.4, wall_color: '#d6c29c', floor_color: '#c4be86', ceiling_color: '#b9976a', floor_type: 'tatami', style: 'washitsu' },
  camera: { x: 1.45, z: 0.9, height: 1.25, pitch_deg: 6, look_x: -1.9, look_z: 0.55 },
  openings: [{ wall: 's', kind: 'shoji', center: 0, width: 4 * U, height: 1.8, sill: 0, frame_color: '#b08a5c', outside: 'garden' }, { wall: 'w', kind: 'alcove', center: 0, width: 4 * U, height: 2.38, sill: 0 }],
  items: [
    { type: 'kotatsu', x: 0, z: 0.25, w: 0.8, d: 0.8, h: 0.4, rot_deg: 0 },
    { type: 'zabuton', x: 0, z: 1.05, w: 0.55, d: 0.6, h: 0.07, rot_deg: 180, color: '#3f4f6b' },
    { type: 'zabuton', x: -0.85, z: 0.25, w: 0.55, d: 0.6, h: 0.07, rot_deg: 90, color: '#3f4f6b' },
    { type: 'zabuton', x: 0.85, z: 0.25, w: 0.55, d: 0.6, h: 0.07, rot_deg: -90, color: '#3f4f6b' },
    { type: 'zabuton', x: 0, z: -0.6, w: 0.55, d: 0.6, h: 0.07, rot_deg: 0, color: '#3f4f6b' },
    { type: 'outlet', x: 1.78, z: -1.3, w: 0.08, d: 0.02, h: 0.12 },
    { type: 'chocolate', x: -1.25, z: 1.25, w: 0.16, d: 0.08, h: 0.015 },
    { type: 'washi_pendant', x: 0, z: 0.1, w: 0.55, d: 0.55, h: 0.3 },
  ],
  hazards: [
    { body: 'old', x: 0.0, z: 0.7, title: '低いこたつと座布団', why: '床から立ち上がるとき、ひざに力が入らずよろける' },
    { body: 'old', x: -0.85, z: 0.6, title: '座布団', why: '畳の上ですべり、乗った瞬間に足を取られる' },
    { body: 'old', x: 0.5, z: -0.4, title: 'こたつのコード', why: '布団の下から出たコードにすり足がひっかかる' },
    { body: 'baby', x: 0.3, z: 0.65, title: 'こたつの中', why: 'もぐりこんでヒーターで低温やけど・脱水' },
    { body: 'baby', x: 1.45, z: -1.3, title: 'カバーのないコンセント', why: 'はいはいの高さ。指やヘアピンを差し込んで感電' },
    { body: 'baby', x: 0.0, z: 1.45, title: '縁側', why: 'はいはいのまま45cm下の庭へ落ちる' },
    { body: 'dog', x: 0.5, z: -0.4, title: 'こたつのコード', why: 'かじって感電・やけど' },
    { body: 'dog', x: 0.6, z: 1.45, title: '縁側', why: '45cm下の庭へ飛び降りて腰・ひざを痛める' },
    { body: 'dog', x: -1.25, z: 1.25, title: '床に落ちたチョコレート', why: '食べると中毒（テオブロミン）・少量でも嘔吐やけいれん' },
    { body: 'dog', x: -0.85, z: 0.6, title: '座布団', why: '畳の上ですべって転ぶ' },
  ],
  summary: '同じ和室でも、こたつ・座布団・縁側の危なさが体ごとにちがう',
};

// こたつ・座布団など（scene.js の家具リストに追加）
export const WA_ITEMS = {
  kotatsu(it) { const g = new THREE.Group(), s = it.w, h = 0.39; const top = mat(0, { map: WOOD_DARK(), r: 0.35 }); g.add(bx(s + 0.1, 0.03, s + 0.1, top, 0, h - 0.015, 0, 0.008));
    const q = mat(0, { map: quilt(), r: 1 }); const fut = new THREE.Mesh(new RoundedBoxGeometry(s + 0.75, h - 0.05, s + 0.75, 5, 0.16), q); fut.position.y = (h - 0.05) / 2; fut.castShadow = fut.receiveShadow = true; fut.scale.set(1, 1, 1); g.add(fut);
    const mk2 = mat('#e39a2d', { r: 0.6 }); for (let i = 0; i < 5; i++) { const o = mk(new THREE.SphereGeometry(0.035, 14, 10), mk2, 0.12 + Math.cos(i * 1.3) * 0.05, h + 0.03 + (i > 3 ? 0.04 : 0), -0.08 + Math.sin(i * 1.3) * 0.05); o.scale.y = 0.85; g.add(o); }
    g.add(cy(0.11, 0.08, 0.04, mat('#2b2420', { r: 0.4 }), 0.12, h + 0.02, -0.08, 24)); g.add(cy(0.045, 0.04, 0.08, mat('#3d5a45', { r: 0.3 }), -0.15, h + 0.04, 0.1, 16)); g.add(cy(0.03, 0.028, 0.06, mat('#efe6d0', { r: 0.4 }), -0.05, h + 0.03, 0.16, 16));
    { /* こたつの中（赤ちゃんがもぐりこんだ時に見える） */ const F = s + 0.75 - 0.05, ih = 0.32;
      const inq = mat(0, { map: quilt(), r: 1, side: THREE.BackSide }); inq.color.set('#6e5250'); const sh = new THREE.Mesh(new THREE.BoxGeometry(F, ih, F), inq); sh.position.y = ih / 2 + 0.004; sh.receiveShadow = true; g.add(sh);
      const rug = mat(0, { map: fabric('#7a2f2a', 'rgba(255,220,200,.08)'), r: 1 }); g.add(bx(F - 0.02, 0.008, F - 0.02, rug, 0, 0.006, 0, 0)); /* こたつ敷き */
      const lw = mat(0, { map: WOOD_DARK(), r: 0.5 }), fr = s / 2 - 0.035; for (const [x, z] of [[-fr, -fr], [fr, -fr], [-fr, fr], [fr, fr]]) g.add(bx(0.055, ih, 0.055, lw, x, ih / 2, z, 0.006));
      for (const sg of [-1, 1]) { g.add(bx(s - 0.02, 0.05, 0.02, lw, 0, ih - 0.025, sg * fr, 0.004)); g.add(bx(0.02, 0.05, s - 0.02, lw, sg * fr, ih - 0.025, 0, 0.004)); } /* 枠 */
      g.add(bx(s - 0.04, 0.012, s - 0.04, mat('#3a2a20', { r: 0.8 }), 0, ih - 0.006, 0)); /* 天板の裏 */
      const hb = mat('#2c2c2e', { r: 0.5, m: 0.4 }); g.add(bx(0.34, 0.05, 0.34, hb, 0, ih - 0.04, 0, 0.01)); /* ヒーター本体 */
      const grill = tex(128, 128, (c, W, H) => { const gr = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2); gr.addColorStop(0, '#fff1a8'); gr.addColorStop(0.35, '#ff7a1a'); gr.addColorStop(1, '#a5140a'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(25,20,20,.9)'; c.lineWidth = 3; for (let x = 6; x < W; x += 11) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); });
      const gm = new THREE.MeshBasicMaterial({ map: grill, side: THREE.DoubleSide }); const gp = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28).rotateX(Math.PI / 2), gm); gp.position.y = ih - 0.066; g.add(gp);
      const warn = tex(128, 48, (c, W, H) => { c.fillStyle = '#f3d23a'; c.fillRect(0, 0, W, H); c.fillStyle = '#111'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('高温注意', W / 2, H / 2 + 1); });
      const wp = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.0375), new THREE.MeshBasicMaterial({ map: warn })); wp.position.set(0, ih - 0.04, 0.171); g.add(wp);
      const sw = mat('#e9e6df', { r: 0.4 }); const ic = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.15, ih - 0.04, -0.17), new THREE.Vector3(0.2, 0.15, -0.3), new THREE.Vector3(0.26, 0.026, -0.42), new THREE.Vector3(0.3, 0.026, -0.5)]), 24, 0.007, 6), sw); g.add(ic);
      g.add(bx(0.05, 0.025, 0.1, sw, 0.24, 0.02, -0.36, 0.006)); g.add(bx(0.02, 0.006, 0.03, mat('#d33'), 0.24, 0.034, -0.37)); /* 中間スイッチ */
      const glow = new THREE.PointLight(0xff6a2a, 1.1, 1.1, 1.6); glow.position.y = ih - 0.1; glow.name = 'kotGlow'; glow.visible = false; g.add(glow); }
    const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.3, 0.026, -0.5), new THREE.Vector3(0.5, 0.026, -0.8), new THREE.Vector3(0.9, 0.025, -1.05), new THREE.Vector3(1.3, 0.024, -1.3), new THREE.Vector3(1.6, 0.022, -1.37), new THREE.Vector3(1.665, 0.022, -1.37)]), 40, 0.007, 6), mat('#efefea', { r: 0.5 })); cord.castShadow = true; g.add(cord);
    return g; },
  chocolate(it) { const g = new THREE.Group(); const w = bx(0.16, 0.012, 0.075, mat('#5a2e1a', { r: 0.5 }), 0, 0.006, 0, 0.003); g.add(w); const f = bx(0.09, 0.0125, 0.077, mat('#c9c9cf', { r: 0.25, m: 0.9 }), 0.035, 0.0065, 0, 0.002); g.add(f); g.add(bx(0.06, 0.013, 0.078, mat('#b0242e', { r: 0.5 }), 0.035, 0.0068, 0)); for (let i = 0; i < 3; i++) g.add(bx(0.022, 0.014, 0.03, mat('#3d1e10', { r: 0.4 }), -0.065 + i * 0.024, 0.008, -0.015, 0.003)); g.rotation.y = 0.5; return g; },
  outlet(it) { const g = new THREE.Group(); const pl = mat('#f4f2ec', { r: 0.35 }); g.add(bx(0.075, 0.12, 0.01, pl, 0, 0.25, 0.005, 0.004)); const hole = mat('#222'); for (const yy of [0.27, 0.23]) for (const xx of [-0.008, 0.008]) g.add(bx(0.003, 0.012, 0.004, hole, xx, yy, 0.011));
    const plug = bx(0.03, 0.035, 0.03, mat('#efefe9', { r: 0.4 }), 0, 0.23, 0.025, 0.004); g.add(plug); const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.215, 0.035), new THREE.Vector3(0, 0.12, 0.05), new THREE.Vector3(0.05, 0.022, 0.1), new THREE.Vector3(0.18, 0.022, 0.16)]), 24, 0.0045, 6), mat('#e9e9e4', { r: 0.5 })); cord.castShadow = true; g.add(cord); return g; },
  zabuton(it) { const g = new THREE.Group(), m = mat(0, { map: fabric(it.color || '#3f4f6b', 'rgba(255,255,255,.06)'), r: 1 }); const z = mk(new RoundedBoxGeometry(0.55, 0.08, 0.6, 4, 0.035), m, 0, 0.04, 0); z.scale.y = 1; g.add(z); const k = mat('#c9a65a', { r: 0.6 }); g.add(mk(new THREE.SphereGeometry(0.014, 8, 6), k, 0, 0.081, 0)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const t = mk(new THREE.ConeGeometry(0.01, 0.03, 6), k, a * 0.27, 0.04, b * 0.29); t.rotation.z = a * 1.2; g.add(t); } return g; },
  zaisu(it) { const g = new THREE.Group(), f = mat(0, { map: fabric('#5a4b3c'), r: 1 }), fr = mat('#2a2522', { r: 0.4, m: 0.3 }); g.add(bx(0.48, 0.08, 0.5, f, 0, 0.05, 0.02, 0.03)); const b = bx(0.46, 0.5, 0.08, f, 0, 0.3, -0.25, 0.03); b.rotation.x = -0.3; g.add(b); g.add(bx(0.5, 0.012, 0.52, fr, 0, 0.006, 0.02)); return g; },
  andon(it) { const g = new THREE.Group(), w = mat(0, { map: WOOD_DARK(), r: 0.5 }), p = mat(0, { map: washi(), r: 1, e: 0xffd9a0, ei: 0.0 }); const h = it.h; g.add(bx(0.3, 0.03, 0.3, w, 0, 0.015, 0)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.018, h, 0.018, w, a * 0.13, h / 2, b * 0.13)); const sh = bx(0.25, h * 0.55, 0.25, p, 0, h * 0.58, 0); sh.castShadow = false; g.add(sh); g.add(bx(0.3, 0.02, 0.3, w, 0, h * 0.31, 0)); g.add(bx(0.3, 0.02, 0.3, w, 0, h, 0));
    const L = new THREE.PointLight(0xffc98a, 0.8, 4, 1.8); L.position.y = h * 0.6; g.add(L); g.userData.lampMat = p; return g; },
  washi_pendant(it, ctx) { const g = new THREE.Group(), H = ctx.H, w = mat(0, { map: WOOD_HINOKI(), r: 0.6 }), p = mat(0, { map: washi(), r: 1, e: 0xfff0d6, ei: 0.35, side: THREE.DoubleSide }); const y = H - 0.75, s = 0.5; const sh = bx(s, 0.26, s, p, 0, y, 0); sh.castShadow = false; g.add(sh); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.016, 0.28, 0.016, w, a * s / 2, y, b * s / 2)); g.add(bx(s + 0.02, 0.016, s + 0.02, w, 0, y + 0.135, 0)); g.add(bx(s + 0.02, 0.016, s + 0.02, w, 0, y - 0.135, 0));
    g.add(cy(0.004, 0.004, H - y - 0.13, mat('#222'), 0, (H + y + 0.13) / 2, 0, 6)); g.add(cy(0.0025, 0.0025, 0.55, mat('#e8e0cf'), 0.12, y - 0.4, 0.05, 4)); g.add(cy(0.012, 0.016, 0.05, mat('#7a2a2a', { r: 0.9 }), 0.12, y - 0.69, 0.05, 10));
    const L = new THREE.PointLight(0xfff1dc, 3.2, 7, 1.4); L.position.y = y - 0.05; g.add(L); ctx.lamps.push(L); return g; },
};

// ---- 建物そのもの（scene.js から style:'washitsu' で呼ばれる） ----
export function styleWashitsu({ group, W, D, H, day, lamps, outsideHook }) {
  const G = new THREE.Group(); group.add(G);
  const zT = -D / 2; // 北の壁から南へ畳8枚（床の間は西の壁のくぼみ）
  // 畳（8畳の敷き方・へりは長い辺だけ）
  const heri = mat(0, { map: tex(64, 64, (g, w, h) => { g.fillStyle = '#2d2a22'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(160,140,90,.35)'; g.lineWidth = 1; for (let y = 4; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [1, 8]), r: 0.7 });
  const mats = [[0, 0, 2, 1], [2, 0, 2, 1], [0, 1, 1, 2], [1, 1, 2, 1], [1, 2, 2, 1], [3, 1, 1, 2], [0, 3, 2, 1], [2, 3, 2, 1]];
  mats.forEach(([i, j, a, b], n) => { const x = -W / 2 + (i + a / 2) * U, z = zT + (j + b / 2) * U, w = a * U, d = b * U, long = w > d; const t = tatamiTex(n % 3); t.rotation = long ? Math.PI / 2 : 0; t.center.set(0.5, 0.5);
    const m = mk(new RoundedBoxGeometry(w - 0.004, 0.02, d - 0.004, 2, 0.006), mat(0, { map: t, r: 0.85 }), x, 0.0, z, false); G.add(m);
    for (const s of [-1, 1]) G.add(mk(new THREE.BoxGeometry(long ? w - 0.004 : 0.03, 0.021, long ? 0.03 : d - 0.004), heri, x + (long ? 0 : s * (w / 2 - 0.017)), 0.0005, z + (long ? s * (d / 2 - 0.017) : 0), false)); });
  // 柱・長押・鴨居・廻り縁・畳寄せ
  const hin = mat(0, { map: WOOD_HINOKI(), r: 0.55 }), sug = mat(0, { map: WOOD_SUGI(), r: 0.6 });
  for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-W / 2, zT], [W / 2, zT], [W / 2, zT + 2 * U]]) G.add(bx(0.105, H, 0.105, hin, x - Math.sign(x) * 0.04, H / 2, z - Math.sign(z) * 0.04));
  const ring = (y, h, d, m, noW) => { G.add(bx(W, h, d, m, 0, y, -D / 2 + d / 2)); G.add(bx(W, h, d, m, 0, y, D / 2 - d / 2)); if (!noW) G.add(bx(d, h, D, m, -W / 2 + d / 2, y, 0)); G.add(bx(d, h, D, m, W / 2 - d / 2, y, 0)); };
  ring(1.84, 0.1, 0.045, hin, 1); ring(1.79, 0.035, 0.03, hin, 1); ring(H - 0.025, 0.05, 0.05, hin); ring(0.012, 0.024, 0.02, hin, 1);
  // 竿縁天井
  const ceil = mat(0, { map: woodTex('#c8a476', '120,70,30', [3, 1], false, true), r: 0.8 }); const cg = mk(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), ceil, 0, H - 0.002, 0, false); G.add(cg);
  for (let x = -W / 2 + 0.45; x < W / 2; x += 0.45) G.add(bx(0.03, 0.03, D, hin, x, H - 0.017, 0));
  // 床の間（西の壁に奥行き0.6mのくぼみ。障子のとなりの面）：TGの中では奥の壁が z=-0.6、前が z=0、左(-x)が南
  const TG = new THREE.Group(); TG.position.set(-W / 2, 0, 0); TG.rotation.y = Math.PI / 2; G.add(TG);
  { const jw = mat(0, { map: juraku('#cdb48a'), r: 1 }); TG.add(mk(new THREE.PlaneGeometry(W, H), jw, 0, H / 2, -0.6, false));
    for (const s of [-1, 1]) { const sp = mk(new THREE.PlaneGeometry(0.6, H), jw, s * W / 2, H / 2, -0.3, false); sp.rotation.y = -s * Math.PI / 2; TG.add(sp); }
    TG.add(mk(new THREE.PlaneGeometry(W, 0.6).rotateX(Math.PI / 2), mat(0, { map: woodTex('#c8a476', '120,70,30', [1, 1], false, true), r: 0.8 }), 0, H, -0.3, false));
    TG.add(mk(new THREE.PlaneGeometry(W, 0.6).rotateX(-Math.PI / 2), mat('#5a4030', { r: 0.9 }), 0, 0.001, -0.3, false)); }
  // 床の間（左半分）と床脇（右半分）
  const tokoW = W / 2, dk = mat('#1a1410', { r: 0.25, m: 0.1 });
  TG.add(bx(tokoW - 0.02, 0.1, 0.6, mat(0, { map: woodTex('#8a5a35', '40,20,5', [1, 1]), r: 0.25 }), -W / 4, 0.05, (-0.6) + 0.3)); TG.add(bx(tokoW - 0.02, 0.1, 0.05, dk, -W / 4, 0.05, 0 - 0.025)); // 床板＋黒い床框
  TG.add(bx(tokoW, 0.06, 0.05, sug, -W / 4, 1.95, 0 - 0.02)); // 落とし掛け
  TG.add(mk(new THREE.PlaneGeometry(tokoW, 0.4), mat(0, { map: juraku('#cdb48a'), r: 1 }), -W / 4, H - 0.2, 0 - 0.005, false));
  const post = mk(new THREE.CylinderGeometry(0.06, 0.065, H, 18), mat(0, { map: woodTex('#b0855a', '70,40,15', [2, 1], false, true), r: 0.45 }), 0, H / 2, 0 - 0.05); TG.add(post); // 床柱
  // 掛け軸
  const sx = -W / 4, sw = 0.5; TG.add(bx(sw + 0.1, 1.45, 0.006, mat(0, { map: fabric('#56605a'), r: 0.9 }), sx, 1.27, (-0.6) + 0.012)); TG.add(mk(new THREE.PlaneGeometry(sw, 0.95), mat(0, { map: scrollTex(), r: 1 }), sx, 1.25, (-0.6) + 0.017, false));
  TG.add(cy(0.012, 0.012, sw + 0.16, mat('#2a1d14', { r: 0.4 }), sx, 0.54, (-0.6) + 0.02).rotateZ(Math.PI / 2)); TG.add(cy(0.008, 0.008, sw + 0.1, mat('#2a1d14'), sx, 2.0, (-0.6) + 0.02).rotateZ(Math.PI / 2));
  const fus = mat(0, { map: karakami(), r: 0.9 });
  // 刀掛け（床の間の真ん中に日本刀を1振り）
  { const kx = -W / 4, kz = (-0.6) + 0.3, ky = 0.1, blk = mat('#151110', { r: 0.25, m: 0.15 }), lac = mat('#1b1512', { r: 0.18, m: 0.2 }); const KG = new THREE.Group(); KG.position.set(kx, ky, kz); TG.add(KG);
    KG.add(bx(0.62, 0.035, 0.16, blk, 0, 0.018, 0, 0.008)); for (const s of [-1, 1]) { const arm = new THREE.Shape(); arm.moveTo(-0.02, 0); arm.lineTo(0.02, 0); arm.lineTo(0.02, 0.26); arm.quadraticCurveTo(0.03, 0.3, 0.07, 0.3); arm.lineTo(0.07, 0.33); arm.lineTo(-0.03, 0.33); arm.lineTo(-0.03, 0.2); arm.quadraticCurveTo(-0.02, 0.17, 0.0, 0.17); arm.lineTo(0.0, 0.12); arm.lineTo(-0.02, 0.12); arm.closePath(); const ag = new THREE.ExtrudeGeometry(arm, { depth: 0.03, bevelEnabled: false }); const m = mk(ag, blk, s * 0.24 - 0.015, 0.03, -0.015); m.rotation.y = -Math.PI / 2; m.position.x = s * 0.24 + 0.015; KG.add(m); }
    /* 鞘・柄・鍔（少し反った刀） */ const sw = (y, len, r, m) => { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-len / 2, y, 0), new THREE.Vector3(0, y + 0.012, 0), new THREE.Vector3(len / 2, y, 0)]); return mk(new THREE.TubeGeometry(c, 24, r, 10), m, 0, 0, 0); };
    KG.add(sw(0.335, 0.74, 0.016, lac)); const tsuka = mk(new THREE.CylinderGeometry(0.017, 0.017, 0.25, 10), mat(0, { map: tex(32, 64, (c, w, h) => { c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a22'; for (let y = 0; y < h; y += 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(w / 2, y + 6); c.lineTo(w, y); c.lineTo(w / 2, y + 12); c.fill(); } }, [1, 3]), r: 0.7 }), 0.5, 0.336, 0); tsuka.rotation.z = Math.PI / 2 - 0.04; KG.add(tsuka);
    const tsuba = cy(0.04, 0.04, 0.008, mat('#3a3a36', { r: 0.4, m: 0.7 }), 0.37, 0.336, 0, 20); tsuba.rotation.z = Math.PI / 2; KG.add(tsuba); KG.add(cy(0.019, 0.019, 0.02, mat('#b8913f', { r: 0.3, m: 0.85 }), 0.385, 0.336, 0, 12).rotateZ(Math.PI / 2)); KG.add(cy(0.018, 0.016, 0.025, mat('#2a2420', { r: 0.4, m: 0.5 }), -0.37, 0.335, 0, 12).rotateZ(Math.PI / 2)); }
  // 床の間の左：鉢植え（葉蘭）
  { const PG = new THREE.Group(); PG.position.set(-W / 2 + 0.3, 0.1, (-0.6) + 0.32); TG.add(PG);
    const prof = [[0.0, 0], [0.075, 0], [0.085, 0.01], [0.1, 0.12], [0.112, 0.17], [0.118, 0.18], [0.1, 0.18]].map(([x, y]) => new THREE.Vector2(x, y));
    PG.add(mk(new THREE.LatheGeometry(prof, 28), mat('#2f3b46', { r: 0.25, m: 0.05 }), 0, 0, 0));
    PG.add(mk(new THREE.LatheGeometry([new THREE.Vector2(0.1, 0.12), new THREE.Vector2(0.112, 0.17), new THREE.Vector2(0.118, 0.18)], 28), mat('#c9b894', { r: 0.4 }), 0, 0.001, 0));
    PG.add(cy(0.1, 0.1, 0.01, mat('#3a2a1c', { r: 1 }), 0, 0.165, 0, 20));
    const lf = mat('#2f5a2a', { r: 0.55 }), st = mat('#4c6b32', { r: 0.7 });
    for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.3, tilt = 0.18 + (i % 4) * 0.12, len = 0.34 + (i % 3) * 0.08;
      const L = new THREE.Group(); L.position.set(Math.cos(a) * 0.02, 0.17, Math.sin(a) * 0.02); L.rotation.order = 'YXZ'; L.rotation.y = a; L.rotation.x = -tilt; PG.add(L);
      L.add(cy(0.004, 0.005, len * 0.45, st, 0, len * 0.22, 0, 5));
      const leaf = mk(new THREE.SphereGeometry(1, 14, 8), lf, 0, len * 0.45 + len * 0.3, 0.004); leaf.scale.set(0.045, len * 0.32, 0.006); leaf.rotation.x = -0.25; L.add(leaf); } }
  // 床脇の位置は、ただの襖戸（2枚）
  const fx = W / 4; { const dh = 1.8, pw = (tokoW - 0.06) / 2; for (let i = 0; i < 2; i++) { const x = fx - pw / 2 + i * pw, off = i * 0.022; TG.add(bx(pw - 0.004, dh, 0.018, mat(0, { map: karakami(), r: 0.9 }), x, dh / 2, 0 - 0.03 - off)); for (const [ww, hh, xx, yy] of [[0.018, dh, x - pw / 2 + 0.009, dh / 2], [0.018, dh, x + pw / 2 - 0.009, dh / 2], [pw, 0.02, x, dh - 0.01], [pw, 0.02, x, 0.01]]) TG.add(bx(ww, hh, 0.022, dk, xx, yy, 0 - 0.028 - off)); const hk = cy(0.022, 0.022, 0.006, mat('#2a2420', { r: 0.3, m: 0.6 }), x + (i ? -1 : 1) * (pw / 2 - 0.07), 0.85, 0 - 0.018 - off, 16); hk.rotation.x = Math.PI / 2; TG.add(hk); }
    TG.add(bx(tokoW, 0.05, 0.06, hin, fx, dh + 0.025, 0 - 0.03)); TG.add(mk(new THREE.PlaneGeometry(tokoW, H - dh - 0.05), mat(0, { map: juraku('#cdb48a'), r: 1 }), fx, (H + dh + 0.05) / 2, 0 - 0.006, false)); }
  // 東：襖4枚＋欄間（隣の部屋へ）
  const fusuma = (x0, z0, rotY, n, w, h) => { const grp = new THREE.Group(); grp.position.set(x0, 0, z0); grp.rotation.y = rotY; G.add(grp); const pw = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + pw * (i + 0.5), off = (i % 2) * 0.022; grp.add(bx(pw - 0.004, h, 0.018, fus, x, h / 2, off)); for (const [ww, hh, xx, yy] of [[0.018, h, x - pw / 2 + 0.009, h / 2], [0.018, h, x + pw / 2 - 0.009, h / 2], [pw, 0.02, x, h - 0.01], [pw, 0.02, x, 0.01]]) grp.add(bx(ww, hh, 0.022, dk, xx, yy, off + 0.002));
      const pull = mk(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 24).rotateX(Math.PI / 2), mat('#8a7550', { r: 0.3, m: 0.8 }), x + (i % 2 ? -1 : 1) * (pw / 2 - 0.08), 0.85, off + 0.011); grp.add(pull); } return grp; };
  fusuma(W / 2 - 0.012, zT + 2 * U, -Math.PI / 2, 4, 4 * U, 1.79);
  const ranma = new THREE.Group(); ranma.position.set(W / 2 - 0.02, 0, zT + 2 * U); ranma.rotation.y = -Math.PI / 2; G.add(ranma); const rw = 4 * U, ry = 1.89 + (H - 0.05 - 1.89) / 2, rh = H - 0.05 - 1.89; ranma.add(mk(new THREE.PlaneGeometry(rw, rh), mat('#1d1712', { r: 1 }), 0, ry, -0.01, false));
  for (let x = -rw / 2; x <= rw / 2 + 0.001; x += 0.12) ranma.add(bx(0.012, rh, 0.02, hin, x, ry, 0)); for (let y = 1.89; y <= H - 0.05; y += rh / 3) ranma.add(bx(rw, 0.012, 0.02, hin, 0, y, 0)); for (let x = -rw / 2 + 0.06; x < rw / 2; x += 0.24) { const d1 = bx(0.17, 0.01, 0.018, hin, x, ry, 0.002); d1.rotation.z = 0.6; ranma.add(d1); const d2 = bx(0.17, 0.01, 0.018, hin, x, ry, 0.002); d2.rotation.z = -0.6; ranma.add(d2); }
  // 北：押入れ（襖4枚）
  fusuma(0, -D / 2 + 0.012, 0, 4, 4 * U, 1.79);
  // 南：障子4枚（真ん中2枚を開けて縁側と庭が見える）
  const sho = new THREE.Group(); sho.position.set(0, 0, D / 2 - 0.02); sho.rotation.y = Math.PI; G.add(sho); const paper = mat(0, { map: washi(), r: 1, e: 0xfff6e6, ei: day ? 0.45 : 0.02, side: THREE.DoubleSide, t: 0.96 });
  const kumi = mat(0, { map: WOOD_HINOKI(), r: 0.6 }); const panel = (x, off) => { const pw = U, h = 1.79, g = new THREE.Group(); g.position.set(x, 0, off); sho.add(g); const pp = mk(new THREE.PlaneGeometry(pw - 0.05, h - 0.3), paper, 0, 0.27 + (h - 0.3) / 2, 0, false); g.add(pp); g.add(bx(pw - 0.05, 0.24, 0.02, kumi, 0, 0.14, 0));
    for (const [ww, hh, xx, yy] of [[0.03, h, -pw / 2 + 0.015, h / 2], [0.03, h, pw / 2 - 0.015, h / 2], [pw, 0.035, 0, h - 0.017], [pw, 0.03, 0, 0.015]]) g.add(bx(ww, hh, 0.03, kumi, xx, yy, 0)); for (let c = 1; c < 4; c++) g.add(bx(0.01, h - 0.3, 0.018, kumi, -pw / 2 + c * pw / 4, 0.27 + (h - 0.3) / 2, 0)); for (let r = 1; r < 7; r++) g.add(bx(pw - 0.05, 0.01, 0.018, kumi, 0, 0.27 + r * (h - 0.3) / 7, 0)); };
  panel(-1.5 * U, 0.0); panel(-0.5 * U, 0.032); panel(0.5 * U, 0.032); panel(1.5 * U, 0.0); // 4枚とも閉めた
  G.add(bx(W, 0.03, 0.1, hin, 0, 0.015, D / 2 - 0.01)); // 敷居
  // 縁側（外）＋庭
  const eng = mat(0, { map: woodTex('#a77a4c', '60,30,10', [6, 1]), r: 0.35 }); const ed = 1.0; for (let i = 0; i < 9; i++) G.add(bx(W + 1.2, 0.035, ed / 9 - 0.004, eng, 0, -0.018, D / 2 + 0.01 + (i + 0.5) * ed / 9));
  G.add(bx(W + 1.2, 0.45, 0.12, mat('#5a3e28', { r: 0.6 }), 0, -0.23, D / 2 + ed - 0.06)); for (const x of [-W / 2 - 0.5, 0, W / 2 + 0.5]) G.add(bx(0.12, 0.45, 0.12, mat('#4a3322', { r: 0.6 }), x, -0.23, D / 2 + ed - 0.06));
  G.add(bx(W + 1.4, 0.12, 0.12, hin, 0, H + 0.2, D / 2 + ed)); // 軒
  const roof = mk(new THREE.BoxGeometry(W + 1.6, 0.05, ed + 0.6), mat('#3b3f44', { r: 0.7 }), 0, H + 0.4, D / 2 + ed / 2 + 0.1); roof.rotation.x = -0.25; G.add(roof);
  outsideHook && outsideHook({ groundY: -0.45, noDeck: true, japanese: true, z0: D / 2 + ed });
  return G;
}

// 庭（苔・飛び石・灯籠・松・もみじ・竹垣）
export function buildJapaneseGarden(G, W, D, z0, keep) {
  const y = -0.45; const moss = tex(256, 256, (g, w, h) => { g.fillStyle = '#4f6a35'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${60 + rnd() * 50},${90 + rnd() * 60},${30 + rnd() * 30},.6)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [20, 20]);
  const gr = keep(mk(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), mat(0, { map: moss, r: 1 }), 0, y, 0, false)); G.add(gr);
  const grav = tex(256, 256, (g, w, h) => { g.fillStyle = '#d8d3c6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${120 + rnd() * 100},${120 + rnd() * 90},${110 + rnd() * 80},.7)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.strokeStyle = 'rgba(140,130,110,.6)'; g.lineWidth = 2; for (let yy = 0; yy < h; yy += 12) { g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); } }, [6, 2]);
  G.add(keep(mk(new THREE.PlaneGeometry(W + 6, 3).rotateX(-Math.PI / 2), mat(0, { map: grav, r: 1 }), 0, y + 0.005, z0 + 2.3, false)));
  const stoneM = mat('#8f8b84', { r: 0.85 }); const stone = (x, z, s, h = 0.08) => { const o = mk(new THREE.DodecahedronGeometry(s, 1), stoneM, x, y + h * 0.3, z); o.scale.y = h / s; G.add(keep(o)); };
  stone(0.2, z0 + 0.35, 0.32, 0.3); for (let i = 0; i < 6; i++) stone(0.4 + Math.sin(i) * 0.6, z0 + 1.0 + i * 0.55, 0.2 + rnd() * 0.06);
  // 灯籠
  const lx = -2.2, lz = z0 + 2.4; const lm = mat('#9a968d', { r: 0.9 }); G.add(keep(cy(0.22, 0.26, 0.12, lm, lx, y + 0.06, lz, 6))); G.add(keep(cy(0.08, 0.1, 0.55, lm, lx, y + 0.4, lz, 12))); G.add(keep(cy(0.2, 0.16, 0.1, lm, lx, y + 0.72, lz, 6))); G.add(keep(bx(0.24, 0.2, 0.24, lm, lx, y + 0.87, lz))); G.add(keep(mk(new THREE.ConeGeometry(0.34, 0.22, 6), lm, lx, y + 1.08, lz))); G.add(keep(mk(new THREE.SphereGeometry(0.05, 8, 6), lm, lx, y + 1.22, lz)));
  // 松（雲形の枝）
  const pine = (x, z, s) => { const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); G.add(keep(t)); const bark = mat('#4a3a2c', { r: 1 }); const tr = mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, 0.9, 0), new THREE.Vector3(-0.2, 1.7, 0.1), new THREE.Vector3(0.4, 2.4, 0)]), 20, 0.09, 8), bark, 0, 0, 0); t.add(tr);
    const nm = mat('#2f4a2a', { r: 0.95 }); for (const [px, py, pz, r] of [[0.9, 1.0, 0, 0.55], [-0.7, 1.5, 0.2, 0.5], [0.8, 2.0, -0.1, 0.45], [0.2, 2.6, 0, 0.55], [-0.5, 2.25, -0.2, 0.35]]) { const c = mk(new THREE.SphereGeometry(r, 16, 10), nm, px, py, pz); c.scale.y = 0.38; t.add(c); const br2 = mk(new THREE.CylinderGeometry(0.03, 0.04, Math.hypot(px, 0.3), 6), bark, px / 2, py - 0.1, pz / 2); br2.rotation.z = -Math.atan2(px, 0.3); t.add(br2); } };
  pine(2.0, z0 + 2.2, 1.0);
  // もみじ
  const mp = (x, z) => { const t = new THREE.Group(); t.position.set(x, y, z); G.add(keep(t)); t.add(cy(0.05, 0.07, 1.6, mat('#5a4636'), 0, 0.8, 0, 8)); const cols = ['#c0392b', '#d35400', '#a93226', '#e67e22']; for (let i = 0; i < 70; i++) { const a2 = rnd() * 6.28, r2 = Math.sqrt(rnd()) * 0.75; const c = mk(new THREE.SphereGeometry(0.12 + rnd() * 0.08, 10, 8), mat(cols[i % 4], { r: 0.9 }), Math.cos(a2) * r2, 1.55 + rnd() * 0.75 - r2 * 0.3, Math.sin(a2) * r2 * 0.8); c.scale.y = 0.7; t.add(c); } };
  mp(-1.1, z0 + 3.4);
  // 竹垣
  const bam = mat('#b9a86a', { r: 0.6 }); const fz = z0 + 4.6; for (let x = -W / 2 - 3; x <= W / 2 + 3; x += 0.07) G.add(keep(cy(0.03, 0.03, 1.8, bam, x, y + 0.9, fz, 8))); for (const yy of [0.4, 1.0, 1.6]) G.add(keep(cy(0.025, 0.025, W + 6, mat('#6e5a3a'), 0, y + yy, fz - 0.05, 6).rotateZ(Math.PI / 2)));
  // 遠くの木々
  const far = mat('#3e5a34', { r: 1 }); for (let i = 0; i < 14; i++) { const c = mk(new THREE.SphereGeometry(1.2 + rnd(), 12, 8), far, -8 + i * 1.3, y + 2.4 + rnd() * 1.2, fz + 2 + rnd() * 3); c.scale.y = 1.3; G.add(keep(c)); }
}
export const KIT = { tex, mat, mk, bx, cy, woodTex, fabric, rnd: () => rnd(), washi };
