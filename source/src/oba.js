// 4つ目の部屋：日本のおばあちゃんの家（板の間の居間・奥の部屋つき）。写真は参考だけ、画面には出さない
import * as THREE from 'three';
import { KIT } from './washitsu.js';
const { tex, mat, mk, bx, cy, woodTex, fabric } = KIT;
let _s = 11; const rnd = () => { _s = (_s * 16807) % 2147483647; return _s / 2147483647; };

const WD = () => woodTex('#9a6034', '60,30,10', [1, 1]);
const WL = () => woodTex('#b8834e', '70,40,15', [1, 1]);

export const OBA = {
  room: { w: 4.6, d: 5.4, h: 2.5, wall_color: '#ece3cf', floor_color: '#a8743e', ceiling_color: '#f1ece0', style: 'oba' },
  camera: { x: 0.2, z: 2.3, height: 1.35, pitch_deg: 4, look_x: 0.3, look_z: -2.7 },
  openings: [
    { wall: 'w', kind: 'glass_door', center: -0.55, width: 4.0, height: 2.08, sill: 0, frame_color: '#5a3a22', outside: 'city' },
    { wall: 'n', kind: 'passage', center: 0.68, width: 1.72, height: 2.05, sill: 0 },
    { wall: 'e', kind: 'door', center: -1.55, width: 0.82, height: 2.02, sill: 0, frame_color: '#b3733c' },
  ],
  items: [
    { type: 'rug', x: 0.18, z: -2.12, w: 1.0, d: 0.62, h: 0.012, rot_deg: 0, color: '#c4ad8a', color2: '#b49c78' },
    { type: 'rug', x: 0.35, z: 1.55, w: 1.5, d: 1.15, h: 0.012, rot_deg: 0, color: '#cdb27e', color2: '#b89c68' },
    { type: 'oba_table', x: 1.4, z: 0.7, w: 1.25, d: 0.8, h: 0.72, rot_deg: 0 },
    { type: 'oba_chair', x: 1.4, z: 1.42, w: 0.44, d: 0.46, h: 0.92, rot_deg: 180 },
    { type: 'oba_chair', x: 1.6, z: -0.02, w: 0.44, d: 0.46, h: 0.92, rot_deg: 0 },
    { type: 'oba_fan', x: 0.5, z: -0.3, w: 0.4, d: 0.35, h: 1.05, rot_deg: 160 },
    { type: 'oba_teashelf', x: 2.11, z: 0.35, w: 1.4, d: 0.38, h: 2.15, rot_deg: -90 },
    { type: 'oba_tansu', x: 1.05, z: -2.48, w: 0.56, d: 0.36, h: 0.86, rot_deg: 0 },
    { type: 'oba_curio', x: 2.12, z: -2.32, w: 0.62, d: 0.34, h: 1.75, rot_deg: -90 },
    { type: 'oba_pot', x: 0.5, z: 1.42, w: 0.34, d: 0.34, h: 0.24, rot_deg: 0 },
    { type: 'oba_canvas', x: -2.12, z: 1.35, w: 0.85, d: 0.2, h: 1.15, rot_deg: 90 },
    { type: 'oba_broom', x: -0.98, z: -2.52, w: 0.3, d: 0.2, h: 1.3, rot_deg: 0 },
    { type: 'oba_panel', x: -0.62, z: -2.6, w: 0.42, d: 0.12, h: 0.92, rot_deg: 0 },
    { type: 'oba_scroll', x: -0.62, z: -2.69, w: 0.42, d: 0.02, h: 1.05, rot_deg: 0 },
    { type: 'oba_clock', x: -2.29, z: -0.9, w: 0.36, d: 0.05, h: 0.36, rot_deg: 90 },
    { type: 'oba_gourd', x: 0.55, z: -1.2, w: 0.25, d: 0.25, h: 0.6, rot_deg: 0 },
    { type: 'block', x: -1.95, z: -2.35, w: 1.15, d: 1.15, h: 2.4, rot_deg: 45 },
    { type: 'curtain', x: -2.22, z: 2.25, w: 0.6, d: 0.08, h: 2.2, rot_deg: 90, color: '#d8d49c' },
    { type: 'outlet', x: -0.32, z: -2.69, w: 0.08, d: 0.02, h: 0.12, rot_deg: 0 },
    { type: 'chocolate', x: -0.55, z: 0.55, w: 0.16, d: 0.08, h: 0.015, rot_deg: 30 },
  ],
  hazards: [
    { body: 'old', x: 0.5, z: 1.42, title: '置きっぱなしの壺とお盆', why: 'すり足のつま先が当たってつまずく' },
    { body: 'old', x: -0.05, z: -1.1, title: '部屋を横切る扇風機のコード', why: 'すり足でひっかけて転ぶ' },
    { body: 'old', x: -1.9, z: 1.35, title: '立てかけた大きな絵', why: 'よろけてつかまると一緒に崩れる' },
    { body: 'baby', x: 0.5, z: -0.3, title: '回っている扇風機の羽', why: 'ガードのすき間から指を入れる・引っぱって下敷き' },
    { body: 'baby', x: -0.32, z: -2.35, title: 'カバーのないコンセント', why: 'はいはいの高さ。指やヘアピンを差し込んで感電' },
    { body: 'baby', x: 0.5, z: 1.42, title: '重い壺', why: 'つかまり立ちでひっくり返し、手足をはさむ・割れて切る' },
    { body: 'baby', x: 1.05, z: -2.2, title: 'たんすの引き出し', why: '引き出しに足をかけ、たんすごと倒れてくる' },
    { body: 'old', x: 0.9, z: 1.15, title: 'テーブルの端から落ちそうなコップ', why: '手が当たって落ちると割れたガラスを踏む・拾おうとかがんでふらつく' },
    { body: 'baby', x: 0.9, z: 1.2, title: 'テーブルの端から落ちそうなコップ', why: 'はみ出した紙を引っぱると、コップごと頭の上に落ちてくる' },
    { body: 'dog', x: -0.55, z: 0.55, title: '床に落ちたチョコレート', why: '食べると中毒（テオブロミン）・少量でも嘔吐やけいれん' },
    { body: 'dog', x: -0.05, z: -1.1, title: '扇風機のコード', why: 'かじって感電・やけど' },
    { body: 'dog', x: 1.4, z: 0.7, title: '食卓の上の食べ物', why: '椅子に飛び乗って拾い食い' },
  ],
  summary: '昔ながらの家は、物が多いぶん体ごとに危ない所がちがう',
};

// ---- 小物 ----
const cup = (g, x, y, z, col, r = 0.035, h = 0.05) => { g.add(cy(r, r * 0.75, h, mat(col, { r: 0.3 }), x, y + h / 2, z, 16)); };
const bowl = (g, x, y, z, col, r = 0.06) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(col, { r: 0.3, side: THREE.DoubleSide })); m.position.set(x, y + r, z); m.scale.y = 0.6; m.castShadow = true; g.add(m); };
const plate = (g, x, y, z, col, r = 0.09) => { const m = cy(r, r, 0.012, mat(col, { r: 0.3 }), x, y + r, z, 24); m.rotation.x = Math.PI / 2 - 0.25; g.add(m); };
const POT = ['#f2efe6', '#e7dfcf', '#6d4a33', '#3e5a6b', '#efe9dc', '#a8563a', '#d9d3c2', '#2f3e52'];
function blueWhite() { return tex(128, 128, (c, w, h) => { c.fillStyle = '#f3f1ea'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c4f8a'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(rnd() * w, 30 + rnd() * 70, 8 + rnd() * 14, 0, 6.28); c.stroke(); } c.fillStyle = '#2c4f8a'; c.fillRect(0, 8, w, 4); c.fillRect(0, h - 14, w, 4); }); }
const lathe = (pts, m, seg = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);

export const OBA_ITEMS = {
  oba_table(it) { const g = new THREE.Group(), { w, d, h } = it, m = mat(0, { map: WL(), r: 0.45 });
    g.add(bx(w, 0.035, d, m, 0, h - 0.018, 0, 0.006)); g.add(bx(w - 0.1, 0.07, d - 0.1, m, 0, h - 0.07, 0));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.055, h - 0.04, 0.055, m, x * (w / 2 - 0.07), (h - 0.04) / 2, z * (d / 2 - 0.07)));
    const y = h; const ck = mat('#f4f3ef', { r: 0.3 }); g.add(mk(new THREE.CapsuleGeometry(0.11, 0.06, 6, 16), ck, w / 2 - 0.2, y + 0.15, -d / 2 + 0.2)); g.add(cy(0.08, 0.08, 0.02, mat('#d8d6d0'), w / 2 - 0.2, y + 0.27, -d / 2 + 0.2, 20)); /* 炊飯器 */
    for (let i = 0; i < 7; i++) cup(g, -w / 2 + 0.15 + rnd() * (w - 0.6), y, -0.2 + rnd() * 0.4, POT[i % POT.length], 0.03 + rnd() * 0.015, 0.05 + rnd() * 0.05);
    g.add(cy(0.05, 0.05, 0.14, mat('#c9a24a', { r: 0.4, t: 0.85 }), -0.35, y + 0.07, -0.25, 16)); g.add(cy(0.052, 0.052, 0.025, mat('#d33a2a'), -0.35, y + 0.152, -0.25, 16)); /* 梅干しのびん */
    const pa = bx(0.3, 0.004, 0.22, mat('#f7f6f0'), -0.05, y + 0.003, 0.18); pa.rotation.y = 0.3; g.add(pa); const pa2 = bx(0.21, 0.004, 0.3, mat('#eef0f4'), 0.12, y + 0.007, 0.2); pa2.rotation.y = -0.2; g.add(pa2);
    g.add(bx(0.24, 0.09, 0.12, mat('#f0ece4'), -w / 2 + 0.2, y + 0.045, 0.22, 0.01)); /* ティッシュ */ g.add(bx(0.32, 0.02, 0.22, mat('#3d2a20', { r: 0.4 }), 0.2, y + 0.01, -0.22, 0.008)); /* お盆 */
    const mk2 = mat('#e3952c', { r: 0.6 }); for (let i = 0; i < 3; i++) g.add(mk(new THREE.SphereGeometry(0.035, 12, 9), mk2, 0.15 + i * 0.07, y + 0.055, -0.22));
    /* 端からはみ出して落ちそうな物：ガラスのコップ（半分はみ出し・少し傾く）と、垂れ下がった紙・スプーン */ { const gl = new THREE.Group(); gl.position.set(-w / 2 + 0.12, y, d / 2 + 0.005); gl.rotation.z = 0.07; gl.rotation.x = 0.1; g.add(gl); gl.add(mk(new THREE.CylinderGeometry(0.036, 0.03, 0.1, 20, 1, true), mat('#dfeef2', { r: 0.05, t: 0.45, side: THREE.DoubleSide }), 0, 0.05, 0)); gl.add(cy(0.03, 0.03, 0.006, mat('#cfe2e8', { r: 0.05, t: 0.6 }), 0, 0.003, 0, 20)); gl.add(cy(0.032, 0.028, 0.06, mat('#8a5a2a', { r: 0.2, t: 0.85 }), 0, 0.035, 0, 20));
      const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.3, 1, 8), mat('#f6f4ee', { side: THREE.DoubleSide })); const pa3 = pp.geometry.attributes.position; for (let i = 0; i < pa3.count; i++) { const v = pa3.getY(i) + 0.15; const over = Math.max(0, v - 0.12); pa3.setZ(i, -over * over * 2.2); } pp.geometry.computeVertexNormals(); pp.rotation.x = -Math.PI / 2; pp.position.set(-0.12, y + 0.009, d / 2 - 0.08); g.add(pp);
      const sp = bx(0.012, 0.004, 0.13, mat('#c8c8cc', { r: 0.2, m: 0.9 }), 0.12, y + 0.004, d / 2 + 0.02); sp.rotation.x = 0.12; g.add(sp); }
    return g; },
  oba_chair(it) { const g = new THREE.Group(), m = mat(0, { map: WL(), r: 0.5 }), seat = mat('#1f1b1a', { r: 0.6 }); const sh = 0.45;
    g.add(bx(0.44, 0.04, 0.44, m, 0, sh, 0, 0.01)); g.add(bx(0.4, 0.035, 0.38, seat, 0, sh + 0.035, 0.01, 0.012));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.04, sh, 0.04, m, x * 0.19, sh / 2, z * 0.19));
    for (const x of [-0.19, 0.19]) g.add(bx(0.045, 0.5, 0.045, m, x, sh + 0.25, -0.2)); g.add(bx(0.44, 0.1, 0.035, m, 0, sh + 0.44, -0.2, 0.01)); g.add(bx(0.44, 0.06, 0.03, m, 0, sh + 0.22, -0.2)); for (const x of [-0.06, 0.06]) g.add(bx(0.03, 0.2, 0.02, m, x, sh + 0.33, -0.2)); return g; },
  oba_fan(it) { const g = new THREE.Group(), wb = mat('#f1f1ee', { r: 0.4 }), bl = mat('#4d7fc0', { r: 0.3, t: 0.85, side: THREE.DoubleSide });
    g.add(cy(0.16, 0.17, 0.04, wb, 0, 0.02, 0, 24)); g.add(cy(0.018, 0.018, 0.72, wb, 0, 0.38, 0, 12)); g.add(bx(0.12, 0.12, 0.16, wb, 0, 0.82, -0.05, 0.03));
    const hd = new THREE.Group(); hd.position.set(0, 0.88, 0.07); g.add(hd); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.008, 6, 40), wb); hd.add(ring);
    for (let i = 0; i < 12; i++) { const sp = bx(0.003, 0.34, 0.003, wb, 0, 0, 0.03); sp.rotation.z = i * Math.PI / 12; hd.add(sp); } hd.add(cy(0.035, 0.035, 0.05, wb, 0, 0, 0.0, 16).rotateX(Math.PI / 2));
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16, 0, 1.0), bl); b.position.z = 0.015; b.rotation.z = i * 1.2566; b.scale.set(1.2, 0.8, 1); hd.add(b); }
    /* コード：床を這ってコンセント（部屋の北の壁）へ */ const inv = new THREE.Matrix4(); const r = (it.rot_deg || 0) * Math.PI / 180; const toL = (wx, wz) => { const dx = wx - it.x, dz = wz - it.z; return new THREE.Vector3(dx * Math.cos(r) - dz * Math.sin(r), 0.008, dx * Math.sin(r) + dz * Math.cos(r)); };
    const pts = [new THREE.Vector3(0, 0.03, -0.12), toL(it.x - 0.15, it.z - 0.5), toL(0.0, -1.1), toL(-0.25, -2.0), toL(-0.32, -2.62)]; const end = toL(-0.32, -2.66); end.y = 0.23; pts.push(end);
    g.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0055, 6), mat('#ecebe6', { r: 0.5 }), 0, 0, 0)); return g; },
  oba_teashelf(it) { const g = new THREE.Group(), { w, d, h } = it, m = mat(0, { map: WD(), r: 0.55 }); const t = 0.03;
    g.add(bx(t, h, d, m, -w / 2 + t / 2, h / 2, 0)); g.add(bx(t, h, d, m, w / 2 - t / 2, h / 2, 0)); g.add(bx(w, h, 0.015, m, 0, h / 2, -d / 2 + 0.008)); g.add(bx(w, 0.1, d, m, 0, 0.05, 0));
    const ys = [0.1, 0.55, 0.95, 1.3, 1.65, 1.95]; for (const y of ys) g.add(bx(w, 0.025, d, m, 0, y, 0));
    for (let s = 0; s < ys.length - 1; s++) { const y = ys[s] + 0.013; let x = -w / 2 + 0.1; while (x < w / 2 - 0.1) { const k = rnd(), col = POT[Math.floor(rnd() * POT.length)]; if (k < 0.4) { cup(g, x, y, 0.02 + rnd() * 0.06, col); x += 0.09; } else if (k < 0.7) { bowl(g, x + 0.03, y, 0.0, col, 0.055 + rnd() * 0.03); x += 0.14; } else if (k < 0.85) { plate(g, x + 0.04, y, -d / 2 + 0.08, col, 0.08 + rnd() * 0.04); x += 0.12; } else { g.add(cy(0.04, 0.05, 0.13, mat(col, { r: 0.35 }), x + 0.02, y + 0.065, 0.02, 16)); x += 0.1; } } }
    const sg = tex(256, 64, (c, W, H) => { c.fillStyle = '#2b1b12'; c.fillRect(0, 0, W, H); c.fillStyle = '#e8d6a8'; c.font = 'bold 40px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('茶 の 間', W / 2, H / 2 + 2); });
    g.add(bx(w * 0.7, 0.18, 0.03, mat(0, { map: sg, r: 0.5 }), 0, h + 0.02, d / 2 - 0.02)); return g; },
  oba_tansu(it) { const g = new THREE.Group(), { w, d, h } = it, m = mat('#5a2e1c', { r: 0.25 }), mt = mat('#b8913f', { r: 0.3, m: 0.8 });
    g.add(bx(w, h, d, m, 0, h / 2, 0, 0.01)); const rows = [0.12, 0.32, 0.52, 0.7]; for (const y of rows) { for (const x of [-w / 4, w / 4]) { g.add(bx(w / 2 - 0.03, 0.16, 0.01, mat('#6b3822', { r: 0.25 }), x, y, d / 2 + 0.003)); g.add(bx(0.07, 0.025, 0.02, mt, x, y + 0.02, d / 2 + 0.012)); } }
    g.add(bx(0.1, 0.1, 0.01, mt, 0, h - 0.06, d / 2 + 0.006)); const gd = lathe([[0, 0], [0.06, 0.02], [0.075, 0.07], [0.04, 0.13], [0.05, 0.17], [0.03, 0.24], [0.005, 0.27]], mat('#c97a3a', { r: 0.4 })); gd.position.set(-0.1, h, 0); g.add(gd); cup(g, 0.13, h, 0.02, '#3e5a6b', 0.045, 0.07); return g; },
  oba_curio(it) { const g = new THREE.Group(), { w, d, h } = it, m = mat('#6a3a22', { r: 0.35 }); const gl = mat('#cfe0e6', { r: 0.05, t: 0.18 });
    g.add(bx(w, h, 0.02, m, 0, h / 2, -d / 2 + 0.01)); for (const x of [-1, 1]) g.add(bx(0.03, h, d, m, x * (w / 2 - 0.015), h / 2, 0)); g.add(bx(w, 0.05, d, m, 0, h - 0.025, 0)); g.add(bx(w, 0.6, d, m, 0, 0.3, 0)); g.add(bx(w, 0.025, d, m, 0, 1.15, 0));
    g.add(bx(w - 0.06, h - 0.65, 0.005, gl, 0, 0.6 + (h - 0.65) / 2, d / 2 - 0.01)); for (const x of [-w / 4, w / 4]) g.add(bx(w / 2 - 0.05, 0.5, 0.01, mat('#7a4528', { r: 0.35 }), x, 0.3, d / 2 + 0.003));
    const vs = lathe([[0, 0], [0.07, 0.01], [0.13, 0.09], [0.12, 0.18], [0.06, 0.24], [0.05, 0.28], [0.07, 0.3]], mat(0, { map: blueWhite(), r: 0.2 })); vs.position.set(0, 1.165, 0); g.add(vs);
    for (const [x, col] of [[-0.18, '#a8563a'], [0.2, '#efe9dc']]) cup(g, x, 0.62, 0, col, 0.05, 0.12); bowl(g, 0, 0.62, 0, '#3e5a6b', 0.08);
    const art = tex(128, 96, (c, W, H) => { const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#6fa0c8'); gr.addColorStop(1, '#e3ddc8'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#4a6a52'; c.beginPath(); c.moveTo(0, H); c.lineTo(W * 0.3, H * 0.55); c.lineTo(W * 0.6, H * 0.8); c.lineTo(W, H * 0.5); c.lineTo(W, H); c.fill(); });
    const ca = bx(0.5, 0.38, 0.02, mat(0, { map: art }), 0.02, h + 0.19, -0.05); ca.rotation.x = -0.12; g.add(ca); return g; },
  oba_pot(it) { const g = new THREE.Group(); const p = lathe([[0, 0], [0.1, 0.005], [0.15, 0.08], [0.15, 0.15], [0.1, 0.22], [0.09, 0.235], [0.1, 0.24]], mat('#3b2318', { r: 0.2 })); p.castShadow = true; g.add(p);
    const tr = bx(0.3, 0.02, 0.22, mat('#7a3a24', { r: 0.35 }), 0.28, 0.01, 0.1, 0.01); tr.rotation.y = 0.4; g.add(tr); g.add(cy(0.035, 0.03, 0.06, mat('#2f6fb0', { r: 0.3 }), 0.12, 0.03, 0.18, 14)); return g; },
  oba_canvas(it) { const g = new THREE.Group(), { w, h } = it; const art = tex(128, 160, (c, W, H) => { c.fillStyle = '#2a1414'; c.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { c.fillStyle = `hsl(${350 + rnd() * 25},${70 + rnd() * 25}%,${30 + rnd() * 35}%)`; c.beginPath(); c.arc(rnd() * W, rnd() * H * 0.85, 2 + rnd() * 7, 0, 6.28); c.fill(); } c.fillStyle = '#3d2a1c'; c.fillRect(0, H * 0.86, W, H * 0.14); });
    const p = new THREE.Group(); p.add(bx(w, h, 0.03, mat(0, { map: art, r: 0.9 }), 0, h / 2, 0)); p.rotation.x = -0.18; p.position.z = 0.02; g.add(p); return g; },
  oba_broom(it) { const g = new THREE.Group(); const s = cy(0.012, 0.012, 1.25, mat('#d9b77a', { r: 0.5 }), 0, 0.68, 0, 8); const b = bx(0.26, 0.2, 0.05, mat('#e6c36a', { r: 1 }), 0, 0.08, 0.0, 0.02); const pg = new THREE.Group(); pg.add(s, b); pg.rotation.x = -0.2; pg.position.z = 0.13; g.add(pg); return g; },
  oba_panel(it) { const g = new THREE.Group(), { w, h } = it; const pt = tex(64, 128, (c, W, H) => { c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(120,90,50,.5)'; for (let y = 6; y < H - 4; y += 7) for (let x = 5; x < W - 4; x += 6) if (rnd() > 0.25) c.fillRect(x, y, 3, 4); });
    const p = bx(w, h, 0.025, mat(0, { map: pt, r: 0.8 }), 0, h / 2, 0); const pg = new THREE.Group(); pg.add(p); pg.rotation.x = -0.12; pg.position.z = 0.04; g.add(pg); return g; },
  oba_scroll(it) { const g = new THREE.Group(), { w, h } = it; const st = tex(96, 240, (c, W, H) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { const x = 30 + rnd() * 40, y = 80 + i * 38; for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(${200 + rnd() * 40},${40 + rnd() * 50},${70 + rnd() * 40},.55)`; c.beginPath(); c.ellipse(x + Math.cos(k) * 8, y + Math.sin(k) * 6, 9, 6, k, 0, 6.28); c.fill(); } } c.strokeStyle = '#3e5a2e'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(48, 230); c.quadraticCurveTo(20 + rnd() * 50, 150, 25 + rnd() * 50, 70 + rnd() * 120); c.stroke(); } c.fillStyle = '#222'; for (let y = 16; y < 64; y += 10) c.fillRect(74, y, 6, 6); });
    g.add(bx(w + 0.06, h + 0.06, 0.008, mat('#3b4a3a'), 0, 1.0 + h / 2, 0.006)); g.add(mk(new THREE.PlaneGeometry(w, h), mat(0, { map: st, r: 0.9 }), 0, 1.0 + h / 2, 0.012, false)); g.add(cy(0.008, 0.008, w + 0.1, mat('#2a2a2a'), 0, 1.0 + h + 0.04, 0.012, 8).rotateZ(Math.PI / 2)); return g; },
  oba_clock(it) { const g = new THREE.Group(); const f = tex(128, 128, (c, W, H) => { c.fillStyle = '#f5f1e6'; c.beginPath(); c.arc(64, 64, 62, 0, 6.28); c.fill(); c.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; c.fillRect(64 + Math.sin(a) * 50 - 2, 64 - Math.cos(a) * 50 - 4, 4, 8); } c.strokeStyle = '#222'; c.lineWidth = 4; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + 26, 64 - 14); c.moveTo(64, 64); c.lineTo(64 - 6, 64 - 40); c.stroke(); });
    const r = cy(0.19, 0.19, 0.05, mat('#a8a29a', { r: 0.3, m: 0.6 }), 0, 2.25, 0.025, 32); r.rotation.x = Math.PI / 2; g.add(r); g.add(mk(new THREE.CircleGeometry(0.165, 32), mat(0, { map: f, r: 0.4 }), 0, 2.25, 0.052, false)); return g; },
  oba_gourd(it, ctx) { const g = new THREE.Group(), H = ctx.H; const m = mat('#c4642c', { r: 0.35, e: 0x5a2008, ei: 0.25 }); const gd = lathe([[0, 0], [0.09, 0.03], [0.11, 0.11], [0.06, 0.2], [0.05, 0.23], [0.08, 0.3], [0.075, 0.37], [0.03, 0.42], [0.01, 0.45]], m); gd.position.y = H - 1.15; g.add(gd);
    g.add(cy(0.004, 0.004, 0.72, mat('#ddd'), 0, H - 0.36, 0, 6)); return g; },
};

// ---- 建物の手づくり部分：格天井・回り縁・板戸の鏡板・奥の部屋 ----
export function styleOba({ group, W, D, H, walls, ops, along }) {
  const G = new THREE.Group(); G.userData.noCam = 0; group.add(G); const wd = mat(0, { map: WD(), r: 0.5 }), wl = mat(0, { map: WL(), r: 0.45 });
  // 天井：木の回り縁と一段下がった縁、奥は青みの鏡天井
  for (const [k, w] of Object.entries(walls)) { const gr = new THREE.Group(); gr.position.set(w.pos[0], 0, w.pos[1]); gr.rotation.y = w.rot; G.add(gr); gr.add(bx(w.len, 0.07, 0.05, wd, 0, H - 0.035, 0.025)); gr.add(bx(w.len, 0.03, 0.42, mat('#e9e2d2'), 0, H - 0.1, 0.21)); gr.add(bx(w.len, 0.05, 0.03, wd, 0, H - 0.1, 0.43)); }
  { const L = new THREE.PointLight(0xfff1dc, 1.6, 7, 1.4); L.position.set(0.3, H - 0.35, 0); G.add(L); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0xfff7ea, emissive: 0xfff1d8, emissiveIntensity: 0.8 })); sh.position.set(0.3, H - 0.05, 0.6); G.add(sh); }
  G.add(mk(new THREE.PlaneGeometry(W - 0.9, D - 0.9).rotateX(Math.PI / 2), mat('#93a0bb', { r: 0.6 }), 0, H - 0.005, 0, false));
  const drawDoor = (gr, t, ow, oh) => {
      for (const s of [-1, 1]) gr.add(bx(0.07, oh + 0.07, 0.025, wd, t + s * (ow / 2 + 0.035), (oh + 0.07) / 2, 0.012)); gr.add(bx(ow + 0.14, 0.07, 0.025, wd, t, oh + 0.035, 0.012));
      gr.add(bx(ow - 0.02, oh - 0.01, 0.04, wl, t, oh / 2, -0.015)); for (const [y, hh] of [[0.32, 0.42], [1.0, 0.62], [1.7, 0.42]]) for (const s of [-1, 1]) { gr.add(bx(ow / 2 - 0.12, hh, 0.012, wd, t + s * ow / 4, y, 0.008, 0.006)); gr.add(bx(ow / 2 - 0.2, hh - 0.08, 0.01, wl, t + s * ow / 4, y, 0.016, 0.004)); }
      gr.add(bx(0.03, 0.16, 0.02, mat('#b89a4a', { r: 0.3, m: 0.85 }), t + ow / 2 - 0.08, 1.0, 0.02)); gr.add(cy(0.022, 0.022, 0.05, mat('#c8a85a', { r: 0.3, m: 0.85 }), t + ow / 2 - 0.08, 0.96, 0.045, 12).rotateX(Math.PI / 2)); };
  { /* 北西の角を斜めに切った壁と、その壁の板戸 */ const ax = -W / 2, az = -D / 2 + 1.15, bxp = -W / 2 + 1.15, bz = -D / 2; const L = Math.hypot(bxp - ax, bz - az), ow = 0.82, oh = 2.02; const gr = new THREE.Group(); gr.position.set((ax + bxp) / 2, 0, (az + bz) / 2); gr.rotation.y = Math.PI / 4; G.add(gr);
    const sh = new THREE.Shape(); sh.moveTo(-L / 2, 0); sh.lineTo(L / 2, 0); sh.lineTo(L / 2, H); sh.lineTo(-L / 2, H); sh.closePath(); const ho = new THREE.Path(); ho.moveTo(-ow / 2, 0); ho.lineTo(ow / 2, 0); ho.lineTo(ow / 2, oh); ho.lineTo(-ow / 2, oh); ho.closePath(); sh.holes.push(ho);
    gr.add(mk(new THREE.ShapeGeometry(sh), mat('#ece3cf', { r: 0.95 }), 0, 0, 0, false)); gr.add(mk(new THREE.PlaneGeometry(ow, oh), mat('#2a1d14'), 0, oh / 2, -0.06, false)); drawDoor(gr, 0, ow, oh);
    for (const s of [-1, 1]) gr.add(bx((L - ow) / 2 - 0.1, 0.06, 0.012, mat('#d9cfb8'), s * (L / 4 + ow / 4 + 0.05), 0.03, 0.006)); gr.add(bx(L, 0.07, 0.05, wd, 0, H - 0.035, 0.025)); }
  for (const o of ops) { const w = walls[o.wall]; const gr = new THREE.Group(); gr.position.set(w.pos[0], 0, w.pos[1]); gr.rotation.y = w.rot; G.add(gr); const t = o._t, ow = o._w, oh = o._h;
    if (o.kind === 'door') { drawDoor(gr, t, ow, oh); continue; }
    if (false) { // 板戸：鏡板6枚・真鍮の取っ手・額縁
      for (const s of [-1, 1]) gr.add(bx(0.07, oh + 0.07, 0.025, wd, t + s * (ow / 2 + 0.035), (oh + 0.07) / 2, 0.012)); gr.add(bx(ow + 0.14, 0.07, 0.025, wd, t, oh + 0.035, 0.012));
      gr.add(bx(ow - 0.02, oh - 0.01, 0.04, wl, t, oh / 2, -0.015)); for (const [y, hh] of [[0.32, 0.42], [1.0, 0.62], [1.7, 0.42]]) for (const s of [-1, 1]) { gr.add(bx(ow / 2 - 0.12, hh, 0.012, wd, t + s * ow / 4, y, 0.008, 0.006)); gr.add(bx(ow / 2 - 0.2, hh - 0.08, 0.01, wl, t + s * ow / 4, y, 0.016, 0.004)); }
      gr.add(bx(0.03, 0.16, 0.02, mat('#b89a4a', { r: 0.3, m: 0.85 }), t + ow / 2 - 0.08, 1.0, 0.02)); gr.add(cy(0.022, 0.022, 0.05, mat('#c8a85a', { r: 0.3, m: 0.85 }), t + ow / 2 - 0.08, 0.96, 0.045, 12).rotateX(Math.PI / 2)); continue; }
    if (o.kind === 'glass_door') { // 欄間の板と、縦格子のガラス戸
      gr.add(mk(new THREE.PlaneGeometry(ow, oh), mat('#eceee8', { r: 0.7, e: 0xf4f2ea, ei: 0.55 }), t, oh / 2, -0.03, false)); // すりガラス（外は見えない）
      { const n = Math.max(2, Math.round(ow / 0.85)); for (let i = 1; i < n; i++) gr.add(bx(i % 2 ? 0.035 : 0.06, oh, 0.05, mat('#5a3a22', { r: 0.4 }), t - ow / 2 + i * ow / n, oh / 2, 0)); } gr.add(bx(ow + 0.12, 0.08, 0.04, wd, t, oh + 0.04, 0.02)); continue; }
    if (o.kind === 'passage') { // 開口の枠・右半分は格子ガラスの建具（閉）・奥の部屋
      for (const s of [-1, 1]) gr.add(bx(0.08, oh + 0.08, 0.03, wd, t + s * (ow / 2 + 0.04), (oh + 0.08) / 2, 0.015)); gr.add(bx(ow + 0.16, 0.08, 0.03, wd, t, oh + 0.04, 0.015));
      gr.add(bx(ow, 0.02, 0.12, wd, t, 0.01, -0.05)); const half = ow * 0.48, dx = t + ow / 2 - half / 2 - 0.01; const df = mat('#a8693a', { r: 0.45 }); const dg = new THREE.Group(); dg.position.set(dx, 0, -0.06); gr.add(dg);
      for (const s of [-1, 1]) dg.add(bx(0.05, oh - 0.02, 0.04, df, s * (half / 2 - 0.025), oh / 2, 0)); for (const y of [0.04, oh - 0.04, 0.45]) dg.add(bx(half, 0.06, 0.04, df, 0, y, 0));
      dg.add(bx(half - 0.08, 0.38, 0.015, df, 0, 0.24, 0)); for (let i = 1; i < 4; i++) dg.add(bx(0.015, oh - 0.5, 0.02, df, -half / 2 + i * half / 4, 0.48 + (oh - 0.5) / 2, 0)); for (let j = 1; j < 6; j++) dg.add(bx(half - 0.08, 0.015, 0.02, df, 0, 0.48 + j * (oh - 0.5) / 6, 0)); dg.add(bx(half - 0.08, oh - 0.52, 0.004, mat('#e8eef0', { r: 0.1, t: 0.35 }), 0, 0.48 + (oh - 0.52) / 2, 0));
      // 奥の部屋（壁の外側 = −z）
      const R2 = new THREE.Group(); R2.userData.noCam = 1; gr.add(R2); const rw = 3.0, rd = 2.6, cx = t - 0.2; const wm = mat('#e7dfcb', { r: 0.9 });
      R2.add(mk(new THREE.PlaneGeometry(rw, rd).rotateX(-Math.PI / 2), mat('#8d5a30', { map: WD(), r: 0.5 }), cx, 0.002, -rd / 2, false));
      R2.add(mk(new THREE.PlaneGeometry(rw, rd).rotateX(Math.PI / 2), mat('#efe9dc'), cx, H, -rd / 2, false));
      R2.add(mk(new THREE.PlaneGeometry(rd, H), wm, cx - rw / 2, H / 2, -rd / 2, false).rotateY(Math.PI / 2)); R2.add(mk(new THREE.PlaneGeometry(rd, H), wm, cx + rw / 2, H / 2, -rd / 2, false).rotateY(-Math.PI / 2));
      // 奥の壁：格子窓（明るい）＋ローマンシェード
      const bw = new THREE.Shape(); bw.moveTo(-rw / 2, 0); bw.lineTo(rw / 2, 0); bw.lineTo(rw / 2, H); bw.lineTo(-rw / 2, H); const hole = new THREE.Path(); const wx = 0.1, ww = 0.9, wy = 0.95, wh = 0.95; hole.moveTo(wx - ww / 2, wy); hole.lineTo(wx + ww / 2, wy); hole.lineTo(wx + ww / 2, wy + wh); hole.lineTo(wx - ww / 2, wy + wh); bw.holes.push(hole);
      R2.add(mk(new THREE.ShapeGeometry(bw), wm, cx, 0, -rd, false)); const lat = tex(128, 128, (c, W2, H2) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, W2, H2); c.strokeStyle = '#4a3020'; c.lineWidth = 5; c.strokeRect(2, 2, W2 - 4, H2 - 4); c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(i * W2 / 4, 0); c.lineTo(i * W2 / 4, H2); c.moveTo(0, i * H2 / 4); c.lineTo(W2, i * H2 / 4); c.stroke(); } c.strokeRect(W2 * 0.3, H2 * 0.3, W2 * 0.4, H2 * 0.4); });
      R2.add(mk(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: lat }), cx + wx, wy + wh / 2, -rd - 0.01, false)); const shade = bx(ww + 0.1, 0.42, 0.03, mat('#f1ece0', { r: 1 }), cx + wx, wy + wh + 0.12, -rd + 0.03, 0.01); R2.add(shade);
      const L = new THREE.PointLight(0xfff0d8, 1.2, 4.5, 1.5); L.position.set(cx, H - 0.4, -rd / 2); R2.add(L);
      // 奥の部屋の小さな丸テーブルと椅子
      R2.add(cy(0.4, 0.4, 0.03, wd, cx - 0.1, 0.7, -rd + 0.75, 28)); R2.add(cy(0.05, 0.12, 0.68, wd, cx - 0.1, 0.34, -rd + 0.75, 12)); R2.add(cy(0.2, 0.2, 0.02, wd, cx - 0.1, 0.01, -rd + 0.75, 20));
      const ch = new THREE.Group(); ch.position.set(cx - 0.6, 0, -rd + 0.8); ch.rotation.y = 1.3; R2.add(ch); ch.add(bx(0.4, 0.04, 0.4, mat('#2a3550'), 0, 0.45, 0, 0.01)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ch.add(bx(0.03, 0.45, 0.03, wd, x * 0.17, 0.225, z * 0.17)); ch.add(bx(0.4, 0.45, 0.03, wd, 0, 0.7, -0.19));
      for (let i = 0; i < 3; i++) cup(R2, cx - 0.2 + i * 0.12, 0.715, -rd + 0.75, POT[i]); }
  }
}
