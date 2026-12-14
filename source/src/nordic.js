// 手で作り込んだ北欧風リビング（写真3をもとに：高い白い窓・廻り縁・スプートニク照明・ウィングチェア・隣のダイニング）
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { KIT } from './washitsu.js';
const { tex, mat, mk, bx, cy, woodTex, fabric } = KIT; const rnd = KIT.rnd;

const W = 6.0, D = 5.0, H = 3.0;
export const NORDIC = {
  room: { w: W, d: D, h: H, wall_color: '#d3d4d2', floor_color: '#cdb89a', ceiling_color: '#f4f4f2', floor_type: 'oak', style: 'nordic' },
  camera: { x: -1.6, z: 2.1, height: 1.35, pitch_deg: 4, look_x: 1.0, look_z: -1.8 },
  openings: [
    { wall: 'n', kind: 'casement', center: -1.85, width: 1.3, height: 2.15, sill: 0.62, outside: 'city' },
    { wall: 'n', kind: 'casement', center: 0.15, width: 1.3, height: 2.15, sill: 0.62, outside: 'city' },
    { wall: 'n', kind: 'casement', center: 2.15, width: 1.3, height: 2.15, sill: 0.62, outside: 'city' },
    { wall: 'w', kind: 'passage', center: 0.35, width: 1.45, height: 2.45, sill: 0 },
  ],
  items: [
    { type: 'rug', x: -0.05, z: -0.55, w: 3.3, d: 2.5, h: 0.012, color: '#ddd6ca', color2: '#dad3c6' },
    { type: 'nordic_sofa', x: 0.35, z: -1.95, w: 2.2, d: 0.92, h: 0.84, rot_deg: 0 },
    { type: 'wingback', x: -2.45, z: -1.55, w: 0.78, d: 0.82, h: 1.02, rot_deg: 75 },
    { type: 'round_table', x: -0.15, z: -0.7, w: 1.0, d: 1.0, h: 0.42, shape: 'round' },
    { type: 'lounge', x: 1.85, z: -1.0, w: 0.72, d: 0.85, h: 0.8, rot_deg: -60 },
    { type: 'fiddle', x: 2.75, z: 1.75, w: 0.5, d: 0.5, h: 1.25, y0: 0.75 },
    { type: 'console', x: 2.75, z: 1.95, w: 0.4, d: 1.1, h: 0.75, rot_deg: -90 },
    { type: 'sputnik', x: -0.15, z: -0.7, w: 0.9, d: 0.9, h: 0.6 },
    { type: 'drape', x: -2.78, z: -2.45, w: 0.4, d: 0.12, h: 2.85 }, { type: 'drape', x: -0.85, z: -2.45, w: 0.5, d: 0.12, h: 2.85 }, { type: 'drape', x: 3.0, z: -2.45, w: 0.35, d: 0.12, h: 2.85 },
    { type: 'frame', x: -2.985, z: -1.95, w: 0.42, d: 0.03, h: 0.56, y0: 1.42, rot_deg: 90 }, { type: 'frame', x: -2.985, z: -1.35, w: 0.42, d: 0.03, h: 0.56, y0: 1.42, rot_deg: 90 },
    { type: 'outlet', x: -2.98, z: 1.8, w: 0.08, d: 0.02, h: 0.12 },
    { type: 'chocolate', x: -0.15, z: 0.75, w: 0.16, d: 0.08, h: 0.015 },
  ],
  hazards: [
    { body: 'old', x: 0.35, z: -1.25, title: '低くて沈むソファ', why: '座面が沈み、立ち上がるとき後ろに倒れる' },
    { body: 'old', x: 2.15, z: -2.0, title: '窓の下のラジエーター', why: 'ふらついて手をつくと、やけど・転倒' },
    { body: 'old', x: -2.75, z: 0.35, title: 'ダイニングへの敷居', why: '高さ2cm。すり足のつま先がひっかかる' },
    { body: 'baby', x: -2.6, z: 1.8, title: 'カバーのないコンセント', why: 'はいはいの高さ。指やヘアピンを差し込んで感電' },
    { body: 'baby', x: 0.15, z: -2.0, title: '窓の下のラジエーター', why: 'つかまり立ちで手をついて、やけど' },
    { body: 'baby', x: -0.15, z: -0.45, title: 'テーブルから落ちそうなマグ', why: 'つかまり立ちで引き寄せ、熱いお茶をかぶってやけど' },
    { body: 'baby', x: 2.6, z: 1.6, title: '観葉植物の鉢', why: '土や葉を口に入れる・台ごと引き倒す' },
    { body: 'dog', x: 2.6, z: 1.6, title: '観葉植物（フィカス）', why: '葉をかじって食べると中毒（嘔吐・よだれ）' },
    { body: 'dog', x: 1.15, z: -2.1, title: '窓の下のラジエーター', why: '寄りかかって寝そべり、低温やけど' },
    { body: 'dog', x: -0.15, z: 0.75, title: '床に落ちたチョコレート', why: '食べると中毒（テオブロミン）・少量でも嘔吐やけいれん' },
    { body: 'dog', x: -0.4, z: 1.4, title: 'つるつるのフローリング', why: '走ると足がすべって関節を痛める' },
  ],
  summary: '北欧風のリビングでも、体ごとに危ない場所がちがう',
};

function oakTex() { return tex(1024, 1024, (g, w, h) => { const rows = 8, rh = h / rows; for (let r = 0; r < rows; r++) { let x = -rnd() * 400; while (x < w) { const L = 380 + rnd() * 420, v = (rnd() - 0.5) * 22; g.fillStyle = `rgb(${198 + v},${188 + v},${172 + v * 0.8})`; g.fillRect(x, r * rh, L, rh);
  for (let i = 0; i < 26; i++) { const y = r * rh + rnd() * rh; g.strokeStyle = `rgba(120,85,50,${0.05 + rnd() * 0.08})`; g.lineWidth = 0.8 + rnd() * 1.6; g.beginPath(); g.moveTo(x, y); for (let xx = 0; xx < L; xx += 30) g.lineTo(x + xx, y + Math.sin((x + xx) * 0.01 + i) * 2.5); g.stroke(); }
  g.fillStyle = 'rgba(80,60,40,.35)'; g.fillRect(x, r * rh, 2, rh); x += L; } g.fillStyle = 'rgba(70,50,30,.35)'; g.fillRect(0, r * rh, w, 2); } }, [W / 2.4, D / 2.4]); }
function wallTexN() { return tex(256, 256, (g, w, h) => { g.fillStyle = '#c8c9c8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},.015)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [4, 2]); }
const boucle = (c) => fabric(c, null);

export const NORDIC_ITEMS = {
  nordic_sofa(it) { const g = new THREE.Group(), w = it.w, d = it.d; const f = mat(0, { map: fabric('#d9cfbe'), r: 1 }), leg = mat('#2b2b2b', { r: 0.3, m: 0.8 });
    g.add(bx(w, 0.22, d, f, 0, 0.28, 0, 0.05)); g.add(bx(w - 0.04, 0.42, 0.2, f, 0, 0.6, -d / 2 + 0.1, 0.07)); for (const s of [-1, 1]) g.add(bx(0.16, 0.6, d, f, s * (w / 2 - 0.08), 0.37, 0, 0.06));
    for (let i = 0; i < 3; i++) { const cx = -w / 2 + 0.16 + (i + 0.5) * (w - 0.32) / 3; g.add(bx((w - 0.32) / 3 - 0.015, 0.13, d - 0.24, f, cx, 0.455, 0.07, 0.055)); const bc = bx((w - 0.32) / 3 - 0.03, 0.4, 0.17, f, cx, 0.72, -d / 2 + 0.25, 0.07); bc.rotation.x = -0.12; g.add(bc); }
    for (const [x, c, r] of [[-0.7, '#1f3f74', 0.25], [-0.25, '#b0782d', -0.1], [0.55, '#2a4f8a', -0.2]]) { const p = bx(0.45, 0.42, 0.13, mat(0, { map: fabric(c), r: 1 }), x, 0.7, -d / 2 + 0.38, 0.08); p.rotation.set(-0.25, r * 0.4, r * 0.3); g.add(p); }
    const th = mk(new THREE.BoxGeometry(0.45, 0.02, 0.85, 1, 1, 8), mat(0, { map: fabric('#e8e2d6', 'rgba(0,0,0,.05)'), r: 1 }), w / 2 - 0.12, 0.62, 0.0); const pa = th.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const z = pa.getZ(i); pa.setY(i, pa.getY(i) - Math.max(0, Math.abs(z) - 0.3) * 0.6); } th.geometry.computeVertexNormals(); g.add(th);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cy(0.015, 0.012, 0.17, leg, a * (w / 2 - 0.08), 0.085, b * (d / 2 - 0.08), 10)); return g; },
  wingback(it) { const g = new THREE.Group(); const f = mat(0, { map: fabric('#b0b5ba'), r: 1 }), wd = mat(0, { map: woodTex('#b68a5a', '90,55,25'), r: 0.45 }); const sw = 0.62;
    g.add(bx(sw + 0.08, 0.16, 0.62, f, 0, 0.42, 0.05, 0.05)); const back = bx(sw, 0.62, 0.14, f, 0, 0.82, -0.27, 0.06); back.rotation.x = -0.18; g.add(back);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.add(mk(new THREE.SphereGeometry(0.012, 8, 6), mat('#6f767c'), -0.21 + c * 0.14, 0.66 + r * 0.14, -0.19 + r * 0.025));
    for (const s of [-1, 1]) { const wing = mk(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 20, 1, false, 0, Math.PI), f, s * (sw / 2 + 0.01), 0.98, -0.18); wing.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI / 2); wing.scale.set(1, 1, 1.3); g.add(wing); const arm = bx(0.09, 0.2, 0.55, f, s * (sw / 2 + 0.02), 0.58, 0.02, 0.045); g.add(arm); const ear = bx(0.07, 0.5, 0.2, f, s * (sw / 2 + 0.0), 0.85, -0.2, 0.035); ear.rotation.z = s * -0.12; g.add(ear); }
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cy(0.018, 0.012, 0.36, wd, a * 0.3, 0.17, b * 0.28 + 0.03, 10); l.rotation.set(b * 0.18, 0, -a * 0.18); g.add(l); } return g; },
  round_table(it) { const g = new THREE.Group(), r = it.w / 2, wd = mat(0, { map: woodTex('#bd9466', '80,50,20'), r: 0.4 }); g.add(cy(r, r, 0.035, wd, 0, 0.405, 0, 48)); g.add(mk(new THREE.TorusGeometry(r - 0.005, 0.018, 8, 48).rotateX(Math.PI / 2), wd, 0, 0.42, 0)); g.add(mk(new THREE.TorusGeometry(r * 0.86, 0.022, 8, 48).rotateX(Math.PI / 2), wd, 0, 0.1, 0));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const l = bx(0.05, 0.39, 0.05, wd, Math.cos(a) * r * 0.82, 0.2, Math.sin(a) * r * 0.82); g.add(l); }
    const bk = [['#e9e4d8', 0.2], ['#3c5a7a', 0.24], ['#c9b28a', 0.22]]; bk.forEach(([c, w], i) => { const b = bx(w, 0.03, w * 0.72, mat(c, { r: 0.7 }), -0.2, 0.44 + i * 0.031, 0.1, 0.004); b.rotation.y = i * 0.15; g.add(b); });
    g.add(bx(0.28, 0.02, 0.18, mat('#7a5a3a', { r: 0.4 }), 0.18, 0.433, -0.1, 0.006)); g.add(cy(0.03, 0.03, 0.07, mat('#f3efe6', { r: 0.6 }), 0.13, 0.475, -0.1, 16)); g.add(cy(0.025, 0.025, 0.05, mat('#e8a84a', { r: 0.5 }), 0.23, 0.465, -0.1, 16)); return g; },
  lounge(it) { const g = new THREE.Group(), le = mat('#5e3a24', { r: 0.38 }), le2 = mat('#6b4430', { r: 0.42 }), wd = mat(0, { map: woodTex('#3e2a1c', '20,10,5'), r: 0.5 }); /* 茶色の革のアームチェア（ひざ掛けつき） */
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cy(0.016, 0.012, 0.3, wd, x * 0.3, 0.15, z * 0.3, 10); l.rotation.z = x * 0.08; g.add(l); }
    g.add(bx(0.7, 0.12, 0.72, le, 0, 0.32, 0, 0.04)); g.add(bx(0.56, 0.11, 0.6, le2, 0, 0.42, 0.04, 0.05)); const bk = bx(0.6, 0.5, 0.13, le2, 0, 0.66, -0.28, 0.06); bk.rotation.x = -0.18; g.add(bk); g.add(bx(0.7, 0.62, 0.08, le, 0, 0.62, -0.34, 0.04));
    for (const sx of [-1, 1]) g.add(bx(0.08, 0.26, 0.7, le, sx * 0.31, 0.5, 0.0, 0.035));
    const throwM = mat(0, { map: fabric('#3a3a3c', 'rgba(255,255,255,.06)'), r: 1 }); g.add(bx(0.09, 0.012, 0.5, throwM, 0.31, 0.635, 0.04, 0.005)); const t2 = bx(0.012, 0.32, 0.5, throwM, 0.358, 0.49, 0.04, 0.004); t2.rotation.z = 0.05; g.add(t2); return g; },
  fiddle(it) { const g = new THREE.Group(); g.add(cy(0.2, 0.16, 0.36, mat('#e9e6df', { r: 0.35 }), 0, 0.18, 0, 28)); g.add(cy(0.19, 0.19, 0.01, mat('#3a2b20'), 0, 0.355, 0, 24)); const st = mat('#5a4632', { r: 0.9 }); g.add(cy(0.018, 0.025, 1.1, st, 0, 0.9, 0, 8));
    const lm = mat('#2f5a2a', { r: 0.55, side: THREE.DoubleSide }); for (let i = 0; i < 34; i++) { const y = 0.55 + rnd() * 1.15, a = rnd() * 6.28, L = 0.16 + rnd() * 0.12; const shp = new THREE.Shape(); shp.moveTo(0, 0); shp.bezierCurveTo(L * 0.45, L * 0.2, L * 0.5, L * 0.9, 0, L * 1.4); shp.bezierCurveTo(-L * 0.5, L * 0.9, -L * 0.45, L * 0.2, 0, 0);
      const lf = mk(new THREE.ShapeGeometry(shp, 6), lm, Math.cos(a) * 0.08, y, Math.sin(a) * 0.08); lf.rotation.set(-0.9 + rnd() * 0.6, -a + Math.PI / 2, rnd() * 0.4 - 0.2); g.add(lf); } return g; },
  console(it) { const g = new THREE.Group(), wd = mat(0, { map: woodTex('#8a5c38', '50,25,8'), r: 0.4 }); g.add(bx(it.w + 0.6, 0.04, it.d - 0.6, wd, 0, 0.73, 0)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.04, 0.71, 0.04, wd, a * (it.w + 0.52) / 2, 0.355, b * (it.d - 0.68) / 2)); g.add(bx(it.w + 0.5, 0.025, it.d - 0.66, wd, 0, 0.2, 0));
    g.add(cy(0.06, 0.05, 0.22, mat('#d9e4ea', { r: 0.05, t: 0.55 }), -0.2, 0.86, 0, 20)); g.add(cy(0.07, 0.07, 0.03, mat('#c7c2b8'), 0.25, 0.765, 0, 20)); return g; },
  sputnik(it, ctx) { const g = new THREE.Group(), H2 = ctx.H, bk = mat('#1b1b1b', { r: 0.35, m: 0.7 }), bulb = mat('#fff6e0', { e: 0xfff1d0, ei: 1.4, r: 0.2 }); const y = H2 - 0.95; g.add(cy(0.006, 0.006, H2 - y, bk, 0, (H2 + y) / 2, 0, 6)); g.add(cy(0.06, 0.06, 0.02, bk, 0, H2 - 0.01, 0, 20)); g.add(mk(new THREE.SphereGeometry(0.05, 16, 12), bk, 0, y, 0));
    for (let i = 0; i < 12; i++) { const a = i * 2.4, e = (i % 3 - 1) * 0.5; const dir = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.6, Math.sin(a) * Math.cos(e)).normalize(); const L = 0.32 + (i % 2) * 0.08; const rod = mk(new THREE.CylinderGeometry(0.006, 0.006, L, 6), bk, dir.x * L / 2, y + dir.y * L / 2, dir.z * L / 2); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(rod); const b = mk(new THREE.SphereGeometry(0.035, 14, 10), bulb, dir.x * L, y + dir.y * L, dir.z * L, false); g.add(b); }
    const L = new THREE.PointLight(0xffefd6, 3.5, 9, 1.4); L.position.y = y; g.add(L); ctx.lamps.push(L); return g; },
  drape(it, ctx) { const g = new THREE.Group(), h = ctx.H - 0.12, w = it.w; const geo = new THREE.PlaneGeometry(w, h, 24, 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin((x / w) * Math.PI * 5) * 0.04); } geo.computeVertexNormals(); const c = mk(geo, mat(0, { map: fabric('#8d9195'), r: 1, side: THREE.DoubleSide }), 0, h / 2 + 0.02, 0.06); g.add(c); g.add(cy(0.012, 0.012, w + 0.3, mat('#2a2a2a', { m: 0.7, r: 0.3 }), 0, h + 0.05, 0.08).rotateZ(Math.PI / 2)); return g; },
  frame(it) { const g = new THREE.Group(), y = (it.y0 || 1.4) + it.h / 2; g.add(bx(it.w, it.h, 0.025, mat('#1c1c1c', { r: 0.4 }), 0, y, 0.0125)); g.add(mk(new THREE.PlaneGeometry(it.w - 0.1, it.h - 0.1), mat('#f2f0ea'), 0, y, 0.026, false));
    const art = tex(128, 160, (c, w, h) => { c.fillStyle = '#eeeae2'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(40,40,40,.8)'; c.beginPath(); c.moveTo(0, h * 0.75); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * 0.55 - Math.sin(x * 0.05 + rnd() * 3) * 18 - rnd() * 8); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.fillStyle = 'rgba(40,40,40,.4)'; c.fillRect(w * 0.6, h * 0.2, 12, 12); }); g.add(mk(new THREE.PlaneGeometry(it.w - 0.18, it.h - 0.2), mat(0, { map: art }), 0, y, 0.027, false)); return g; },
};

// 建物：廻り縁・高い巾木・上げ下げでなく開き窓・ラジエーター・隣のダイニング
export function styleNordic({ group, W: W2, D: D2, H: H2, walls, ops, along }) {
  const G = new THREE.Group(); group.add(G); const wh = mat('#f5f5f2', { r: 0.45 }); { const hl = new THREE.HemisphereLight(0xf4f7ff, 0xd8cfc2, 0.85); hl.name = 'dayFill'; G.add(hl); } /* 写真の明るい北欧の昼 */
  // 床（オーク）
  G.add(mk(new THREE.PlaneGeometry(W2, D2).rotateX(-Math.PI / 2), mat(0, { map: oakTex(), r: 0.42 }), 0, 0.001, 0, false));
  for (const [k, w] of Object.entries(walls)) { const grp = new THREE.Group(); grp.position.set(w.pos[0], 0, w.pos[1]); grp.rotation.y = w.rot; G.add(grp);
    const cuts = ops.filter(o => o.wall === k && o.kind === 'passage');
    const seg = (a, b, y, h, d) => { if (b - a > 0.01) grp.add(bx(b - a, h, d, wh, (a + b) / 2, y, d / 2)); };
    // 巾木（通路の所は切る）
    let x0 = -w.len / 2; for (const o of cuts.sort((p, q) => p._t - q._t)) { seg(x0, o._t - o._w / 2 - 0.08, 0.075, 0.15, 0.018); x0 = o._t + o._w / 2 + 0.08; } seg(x0, w.len / 2, 0.075, 0.15, 0.018);
    // 廻り縁（3段）
    grp.add(bx(w.len, 0.09, 0.03, wh, 0, H2 - 0.045, 0.015)); grp.add(bx(w.len, 0.05, 0.06, wh, 0, H2 - 0.025, 0.03)); grp.add(bx(w.len, 0.025, 0.09, wh, 0, H2 - 0.012, 0.045)); grp.add(bx(w.len, 0.02, 0.012, wh, 0, H2 - 0.14, 0.006)); }
  // 窓：深い窓台・白い開き窓（縦2枚＋上の欄間）・ラジエーター
  for (const o of ops.filter(o => o.kind === 'casement')) { const w = walls[o.wall], g = new THREE.Group(); g.position.set(w.pos[0], 0, w.pos[1]); g.rotation.y = w.rot; G.add(g); const t = o._t, ow = o._w, oh = o._h, s0 = o._s, dep = 0.28; { /* 写真のように窓の外は白く明るい空（建物・地面は見せない） */ const sk = tex(64, 256, (c, W2, H2) => { const gr = c.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#e6eef8'); gr.addColorStop(0.55, '#f7f9fc'); gr.addColorStop(1, '#ffffff'); c.fillStyle = gr; c.fillRect(0, 0, W2, H2); }); const bm = new THREE.MeshBasicMaterial({ map: sk, toneMapped: false }); const bp = new THREE.Mesh(new THREE.PlaneGeometry(ow + 0.6, oh + 0.6), bm); bp.position.set(t, s0 + oh / 2, -dep - 0.06); g.add(bp); }
    g.add(bx(ow, 0.012, dep, wh, t, s0 - 0.006, -dep / 2 + 0.02)); g.add(bx(ow + 0.12, 0.04, 0.06, wh, t, s0 - 0.02, 0.03, 0.01)); for (const s of [-1, 1]) g.add(bx(0.012, oh, dep, wh, t + s * ow / 2, s0 + oh / 2, -dep / 2 + 0.01)); g.add(bx(ow, 0.012, dep, wh, t, s0 + oh, -dep / 2 + 0.01));
    for (const s of [-1, 1]) g.add(bx(0.08, oh + 0.08, 0.025, wh, t + s * (ow / 2 + 0.04), s0 + oh / 2, 0.012)); g.add(bx(ow + 0.24, 0.08, 0.025, wh, t, s0 + oh + 0.04, 0.012));
    const z = -dep + 0.05, fr = mat('#fafaf8', { r: 0.35 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.1 }); const ty = s0 + oh * 0.74;
    for (const [x, y, ww, hh] of [[t - ow / 2 + 0.03, s0 + oh / 2, 0.06, oh], [t + ow / 2 - 0.03, s0 + oh / 2, 0.06, oh], [t, s0 + 0.03, ow, 0.06], [t, s0 + oh - 0.03, ow, 0.06], [t, s0 + oh * 0.37, 0.07, oh * 0.74], [t, ty, ow, 0.06]]) g.add(bx(ww, hh, 0.06, fr, x, y, z));
    for (const [x, y] of [[t - ow / 4, s0 + oh * 0.37], [t + ow / 4, s0 + oh * 0.37]]) { for (let r = 1; r < 3; r++) g.add(bx(ow / 2 - 0.08, 0.025, 0.03, fr, x, s0 + r * oh * 0.74 / 3, z)); g.add(bx(0.025, oh * 0.74 - 0.08, 0.03, fr, x, y, z)); g.add(mk(new THREE.BoxGeometry(0.012, 0.12, 0.02), mat('#d0d0d0', { m: 0.8, r: 0.3 }), x + (x < t ? 0.2 : -0.2), y, z + 0.04)); }
    g.add(mk(new THREE.PlaneGeometry(ow - 0.08, oh - 0.08), glass, t, s0 + oh / 2, z - 0.01, false));
    // ラジエーター
    const rad = new THREE.Group(); rad.position.set(t, 0, 0.0); g.add(rad); const n = 16, rw = ow * 0.85, rm = mat('#f2f2ef', { r: 0.3, m: 0.2 }); for (let i = 0; i < n; i++) rad.add(bx(rw / n - 0.012, 0.5, 0.1, rm, -rw / 2 + (i + 0.5) * rw / n, 0.38, 0.08, 0.02)); rad.add(bx(rw, 0.03, 0.06, rm, 0, 0.62, 0.08, 0.01)); rad.add(bx(rw, 0.03, 0.06, rm, 0, 0.14, 0.08, 0.01)); rad.add(cy(0.012, 0.012, 0.14, mat('#cfcfcf', { m: 0.8, r: 0.3 }), rw / 2 + 0.05, 0.07, 0.08, 8));
    // 窓辺の小さな鉢
    if (o === ops.find(q => q.kind === 'casement')) { g.add(cy(0.06, 0.05, 0.1, mat('#e8e3da'), t - 0.35, s0 + 0.05, -0.12, 16)); for (let i = 0; i < 7; i++) { const c = mk(new THREE.SphereGeometry(0.03, 8, 6), mat('#4f7f45'), t - 0.35 + (rnd() - 0.5) * 0.06, s0 + 0.13 + rnd() * 0.08, -0.12 + (rnd() - 0.5) * 0.06); c.scale.y = 1.5; g.add(c); } } }
  // 通路：枠と、その先のダイニング
  for (const o of ops.filter(o => o.kind === 'passage')) { const w = walls[o.wall], g = new THREE.Group(); g.position.set(w.pos[0], 0, w.pos[1]); g.rotation.y = w.rot; G.add(g); const t = o._t, ow = o._w, oh = o._h, th = 0.22;
    for (const s of [-1, 1]) { g.add(bx(0.08, oh + 0.08, 0.02, wh, t + s * (ow / 2 + 0.04), (oh + 0.08) / 2, 0.01)); g.add(bx(0.015, oh, th, wh, t + s * ow / 2, oh / 2, -th / 2)); } g.add(bx(ow + 0.24, 0.08, 0.02, wh, t, oh + 0.04, 0.01)); g.add(bx(ow, 0.015, th, wh, t, oh, -th / 2));
    g.add(bx(ow, 0.02, th, mat(0, { map: woodTex('#b89a72', '90,60,30'), r: 0.4 }), t, 0.01, -th / 2)); // 敷居 2cm
    // ダイニング（壁の向こう：奥行き3.2m）
    const R2 = new THREE.Group(); R2.userData.noCam = 1; R2.position.set(t, 0, -th); g.add(R2); const rw = 3.4, rd = 3.2, wm2 = mat(0, { map: wallTexN(), r: 0.95 }), fl = mat(0, { map: oakTex(), r: 0.42 });
    R2.add(mk(new THREE.PlaneGeometry(rw, rd).rotateX(-Math.PI / 2), fl, 0, 0.001, -rd / 2, false)); R2.add(mk(new THREE.PlaneGeometry(rw, rd).rotateX(Math.PI / 2), mat('#f4f4f2'), 0, H2, -rd / 2, false));
    const back = mk(new THREE.PlaneGeometry(rw, H2), wm2, 0, H2 / 2, -rd, false); R2.add(back); for (const s of [-1, 1]) { const sw2 = mk(new THREE.PlaneGeometry(rd, H2), wm2, s * rw / 2, H2 / 2, -rd / 2, false); sw2.rotation.y = -s * Math.PI / 2; R2.add(sw2); }
    // 奥の窓（光）
    const win = mk(new THREE.PlaneGeometry(0.9, 1.8), mat('#ffffff', { e: 0xf4f7fa, ei: 1.1 }), -0.55, 1.6, -rd + 0.01, false); R2.add(win); for (const [x, y, ww, hh] of [[-0.55, 1.6, 0.05, 1.8], [-0.55, 2.0, 0.9, 0.05], [-1.0, 1.6, 0.05, 1.85], [-0.1, 1.6, 0.05, 1.85], [-0.55, 0.7, 0.95, 0.05], [-0.55, 2.5, 0.95, 0.05]]) R2.add(bx(ww, hh, 0.04, wh, x, y, -rd + 0.03));
    const rm2 = mat('#f2f2ef', { r: 0.3 }); for (let i = 0; i < 10; i++) R2.add(bx(0.045, 0.45, 0.08, rm2, -0.95 + i * 0.09, 0.4, -rd + 0.1, 0.015)); R2.add(cy(0.07, 0.06, 0.12, mat('#e7e3dc'), -0.75, 0.76, -rd + 0.1, 14)); for (let i = 0; i < 6; i++) R2.add(mk(new THREE.ConeGeometry(0.025, 0.22, 6), mat('#5d8a4c'), -0.75 + (rnd() - 0.5) * 0.08, 0.92, -rd + 0.1 + (rnd() - 0.5) * 0.06));
    const L2 = new THREE.PointLight(0xfff6ea, 2.2, 6, 1.5); L2.position.set(-0.5, 1.8, -rd + 0.6); R2.add(L2);
    // テーブルと椅子
    const wd = mat(0, { map: woodTex('#5e4330', '30,15,5'), r: 0.4 }), bkm = mat('#222', { r: 0.4 }); const tx = 0.35, tz = -1.6; R2.add(cy(0.45, 0.45, 0.03, bkm, tx, 0.74, tz, 32)); R2.add(cy(0.03, 0.03, 0.72, bkm, tx, 0.37, tz, 10)); R2.add(cy(0.22, 0.25, 0.02, bkm, tx, 0.01, tz, 24));
    const chair = (x, z, ry) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; R2.add(c); c.add(bx(0.42, 0.04, 0.42, wd, 0, 0.45, 0, 0.01)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.add(cy(0.015, 0.012, 0.45, wd, a * 0.17, 0.225, b * 0.17, 8)); for (let i = 0; i < 5; i++) c.add(cy(0.008, 0.008, 0.42, wd, -0.16 + i * 0.08, 0.68, -0.19, 6)); c.add(bx(0.44, 0.04, 0.04, wd, 0, 0.9, -0.19, 0.01)); };
    chair(tx - 0.62, tz + 0.1, Math.PI / 2); chair(tx + 0.1, tz - 0.62, 0); chair(tx + 0.5, tz + 0.5, -Math.PI * 0.75);
    R2.add(cy(0.04, 0.05, 0.12, mat('#cfd8d2', { r: 0.2 }), tx, 0.81, tz, 16)); for (let i = 0; i < 5; i++) R2.add(mk(new THREE.SphereGeometry(0.025, 8, 6), mat(i % 2 ? '#f4e6c8' : '#d9a6a0'), tx + (rnd() - 0.5) * 0.08, 0.9 + rnd() * 0.05, tz + (rnd() - 0.5) * 0.08));
    // 壁の棚とアームランプ
    R2.add(bx(0.9, 0.025, 0.2, mat('#f1f0ec'), 1.15, 1.55, -rd + 0.1)); R2.add(bx(0.9, 0.025, 0.2, mat('#f1f0ec'), 1.15, 1.95, -rd + 0.1)); for (let i = 0; i < 5; i++) R2.add(cy(0.035, 0.03, 0.09, mat(['#e9e2d4', '#c86f4a', '#e9e2d4', '#7f9fb0', '#e9e2d4'][i]), 0.8 + i * 0.17, 1.61, -rd + 0.1, 14)); for (let i = 0; i < 6; i++) R2.add(bx(0.03, 0.2 + rnd() * 0.05, 0.15, mat(['#2f4a6a', '#c9b28a', '#8a3b2e'][i % 3]), 0.8 + i * 0.05, 2.07, -rd + 0.1));
    R2.add(cy(0.012, 0.012, 1.55, bkm, 1.35, 0.78, -0.6, 8)); R2.add(cy(0.16, 0.18, 0.02, bkm, 1.35, 0.01, -0.6, 20)); const arm = cy(0.01, 0.01, 0.8, bkm, 1.1, 1.62, -0.6, 8); arm.rotation.z = 1.1; R2.add(arm); const shade = mk(new THREE.ConeGeometry(0.13, 0.16, 20, 1, true), mat('#1d1d1d', { side: THREE.DoubleSide }), 0.75, 1.75, -0.6); R2.add(shade); const L3 = new THREE.SpotLight(0xffe2b8, 2, 3, 0.8, 0.5); L3.position.set(0.75, 1.72, -0.6); L3.target.position.set(0.75, 0, -0.6); R2.add(L3, L3.target); }
  return G;
}
