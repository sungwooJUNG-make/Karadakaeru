// 白いリビング（写真2）専用の家具：ブークレのソファ・1人掛け・台座つきサイドテーブル
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { KIT } from './washitsu.js';
const { tex, mat, mk, bx, cy } = KIT;

let BOU = null;
function boucle() { // 小さなループ糸の凹凸（白のまま、影だけで質感を出す）
  if (BOU) return BOU;
  const bump = tex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const x = Math.random() * w, y = Math.random() * h, r = 1.5 + Math.random() * 2.6; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }, [5, 5], false);
  const col = tex(128, 128, (g, w, h) => { g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(200,190,175,.16)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [5, 5]);
  BOU = mat(0, { map: col, bump, r: 1 }); BOU.bumpScale = 1.2; return BOU;
}
// ふくらんだクッション（角を丸め、上面を少しふくらませる）
function puff(w, h, d, m, x, y, z, r = 0.08, k = 0.035) {
  const geo = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const px = p.getX(i) / (w / 2), pz = p.getZ(i) / (d / 2), py = p.getY(i); const b = Math.max(0, 1 - px * px) * Math.max(0, 1 - pz * pz); p.setY(i, py + (py > 0 ? k * b : -k * 0.3 * b)); }
  geo.computeVertexNormals(); return mk(geo, m, x, y, z);
}

function boucleSofa(it, seats) {
  const g = new THREE.Group(), m = boucle(), { w, d } = it; const arm = seats > 1 ? 0.25 : 0.2, aw = w - arm * 2, sh = 0.47;
  g.add(bx(w - 0.02, 0.29, d - 0.02, m, 0, 0.145, 0, 0.05)); // 床まで布の台（脚は見えない）
  for (const s of [-1, 1]) g.add(puff(arm, 0.6, d, m, s * (w / 2 - arm / 2), 0.3, 0, 0.11, 0.02)); // 太くて低い四角い肘
  g.add(bx(aw + 0.02, 0.36, 0.2, m, 0, 0.29 + 0.18, -d / 2 + 0.1, 0.07)); // 背の土台（低い）
  const cw = aw / seats; for (let i = 0; i < seats; i++) { const x = -aw / 2 + cw * (i + 0.5);
    g.add(puff(cw - 0.015, 0.19, d - 0.22, m, x, sh - 0.085, 0.1, 0.08, 0.035)); // 座クッション
    const bk = puff(cw - 0.03, 0.5, 0.24, m, x, sh + 0.24, -d / 2 + 0.27, 0.11, 0.04); bk.rotation.x = -0.2; g.add(bk); } // 大きな背クッション
  // 小さめの飾りクッション
  const px = seats > 1 ? aw / 2 - 0.3 : 0.05; const p = puff(0.42, 0.4, 0.13, m, px, sh + 0.2, -d / 2 + 0.48, 0.07, 0.03); p.rotation.set(-0.3, seats > 1 ? -0.25 : 0.1, seats > 1 ? 0.08 : -0.05); g.add(p);
  if (seats === 1) { // 肘に掛けたひざ掛け
    const tm = mat(0, { map: tex(64, 64, (c, W, H) => { c.fillStyle = '#f7f5f0'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(190,180,165,.35)'; for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2); }, [3, 3]), r: 1 });
    const t1 = bx(0.5, 0.035, 0.42, tm, -0.18, sh + 0.035, 0.16, 0.015); t1.rotation.y = 0.18; g.add(t1); const t2 = bx(0.5, 0.03, 0.18, tm, -0.2, sh - 0.06, d / 2 + 0.005, 0.012); t2.rotation.x = Math.PI / 2; t2.rotation.z = 0.06; g.add(t2); }
  return g;
}

export const LV_ITEMS = {
  boucle_sofa(it) { return boucleSofa(it, 2); },
  boucle_chair(it) { return boucleSofa(it, 1); },
  pedestal_box(it) { // 木の箱 + クロームの支柱 + 丸い台
    const g = new THREE.Group(), h = it.h || 0.78, cr = mat('#e4e6e8', { r: 0.22, m: 0.35 }), wd = mat('#a9764a', { r: 0.6 });
    g.add(cy(0.17, 0.18, 0.015, cr, 0, 0.008, 0, 32)); g.add(cy(0.018, 0.018, h - 0.2, cr, 0, (h - 0.2) / 2, 0, 16));
    g.add(bx(0.34, 0.24, 0.27, wd, 0, h - 0.12, 0, 0.008)); g.add(bx(0.3, 0.012, 0.012, mat('#6e4a2c'), 0, h - 0.12, 0.137)); return g; },
};
