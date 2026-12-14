// 舞台：ユーザーの部屋（1K・約25㎡）を動画2本から再構成したもの。「親の家／子育て／犬との暮らし」に見立てて歩く
import * as THREE from 'three';
import { buildRoom } from '../room.js';
import CURTAIN from './curtain.jpg';

// 歩ける範囲（部屋・通路）とドア開口
export const WALK = [
  { n: '玄関', x0: 1.75, x1: 2.75, z0: 0.15, z1: 0.92 },
  { n: 'キッチン通路', x0: 1.75, x1: 2.28, z0: 0.92, z1: 3.3 },
  { n: 'トイレ', x0: 0.55, x1: 1.45, z0: 0.3, z1: 1.25 },
  { n: '浴室', x0: 0.85, x1: 1.45, z0: 1.55, z1: 3.25 },
  { n: '洋室', x0: 0.2, x1: 2.75, z0: 4.1, z1: 7.4 },
  { d: 1, x0: 1.3, x1: 1.9, z0: 0.4, z1: 0.95 },   // トイレの戸
  { d: 1, x0: 1.3, x1: 1.9, z0: 1.95, z1: 2.55 },  // 浴室の戸
  { d: 1, x0: 1.98, x1: 2.28, z0: 3.2, z1: 4.2 },  // 部屋の戸
];
// 家具（体の大きさで通れるかが変わる）
export const BLOCK = [
  { x0: 0, x1: 1.65, z0: 3.3, z1: 4.1, all: 1 },          // クローゼット
  { x0: 1.88, x1: 2.95, z0: 4.4, z1: 6.5, all: 1, n: 'bed' }, // ベッド（犬・赤ちゃんも上には乗らない）
  { x0: 0.2, x1: 0.5, z0: 4.45, z1: 6.05, all: 1 },        // 物干しラック
  { x0: 0.78, x1: 1.42, z0: 5.95, z1: 6.45, tall: 1 },     // ローテーブル（大人だけぶつかる）
  { x0: 2.33, x1: 2.9, z0: 6.68, z1: 7.22, all: 1 },       // 引き出し
  { x0: 0, x1: 0.82, z0: 1.7, z1: 3.1, all: 1 },           // 浴槽
  { x0: 0.55, x1: 1.05, z0: 0.15, z1: 0.8, all: 1 },       // 便器
];
export const roomAt = (x, z) => { for (const r of WALK) if (!r.d && x >= r.x0 - 0.1 && x <= r.x1 + 0.1 && z >= r.z0 - 0.1 && z <= r.z1 + 0.1) return r.n; return ''; };
export const walkable = (x, z, body) => WALK.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) && !BLOCK.some(b => (b.all || (b.tall && body === 'old')) && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
export function floorY(x, z, fixed) {
  if (x > 1.65 && z < 0.92) return fixed.genkan ? -0.06 : -0.13; // 玄関の土間（式台で半分に）
  if (x < 1.6 && z > 1.45 && z < 3.35) return 0.13;              // ユニットバスの床は一段高い
  return 0;
}
// つまずき線
export const LIPS = [
  { id: 'cable', a: [1.42, 4.62], b: [1.9, 4.62], h: 0.015, txt: '床の充電ケーブル', fix: 'cable', who: ['old', 'dog', 'baby'] },
  { id: 'bathlip', a: [1.6, 1.95], b: [1.6, 2.55], h: 0.13, txt: '浴室入口の立ち上がり 13cm', fix: 'bath', who: ['old'] },
  { id: 'toiletlip', a: [1.6, 0.4], b: [1.6, 0.95], h: 0.02, txt: 'トイレ入口の段差 2cm', fix: 'toilet', who: ['old'] },
];
// 体ごとの危ない場所（近づくと表示）
export const HAZ = [
  // 80歳
  { id: 'genkan', who: 'old', p: [2.25, 0.2, 0.92], r: 0.6, txt: '玄関の段差 13cm・つかまる所がない' },
  { id: 'dark', who: 'old', p: [2.0, 1.0, 2.0], r: 0.8, txt: '夜のキッチン通路・足もとが見えない', night: 1 },
  { id: 'bed', who: 'old', p: [1.85, 0.4, 5.2], r: 0.45, txt: '低いベッドから立ち上がれない' },
  { id: 'narrow', who: 'old', p: [2.0, 1.0, 1.6], r: 0.35, txt: '通路幅 約55cm・杖や歩行器が通れない' },
  // 赤ちゃん
  { id: 'outlet', who: 'baby', p: [2.85, 0.25, 6.6], r: 0.9, txt: 'コンセント・ヘアピンを差し込む' },
  { id: 'cableB', who: 'baby', p: [1.65, 0.05, 4.62], r: 0.6, txt: '充電ケーブル・口に入れる／首に絡まる' },
  { id: 'small', who: 'baby', p: [2.05, 0.05, 6.9], r: 0.6, txt: 'ペットボトルのキャップ・誤飲（直径39mm以下）' },
  { id: 'window', who: 'baby', p: [1.45, 0.3, 7.45], r: 0.7, txt: '掃き出し窓・ベランダから転落' },
  { id: 'rack', who: 'baby', p: [0.45, 0.6, 5.2], r: 0.7, txt: '物干しラック・つかまり立ちで倒れる' },
  { id: 'kitchen', who: 'baby', p: [2.4, 0.9, 1.4], r: 0.7, txt: 'コンロ・包丁に手が届く（つかまり立ち）' },
  { id: 'bathB', who: 'baby', p: [1.3, 0.4, 2.3], r: 0.6, txt: '浴槽・残り湯10cmでもおぼれる' },
  { id: 'door', who: 'baby', p: [2.15, 0.5, 3.4], r: 0.5, txt: 'ドアのすき間・指はさみ' },
  // 犬
  { id: 'floor', who: 'dog', p: [1.3, 0.02, 5.2], r: 0.9, txt: 'フローリング・すべって関節に負担' },
  { id: 'cableD', who: 'dog', p: [1.65, 0.05, 4.62], r: 0.6, txt: '充電ケーブル・かじって感電' },
  { id: 'under', who: 'dog', p: [2.0, 0.08, 5.5], r: 0.5, txt: 'ベッド下のすき間・入り込んで出られない' },
  { id: 'kitchenD', who: 'dog', p: [2.1, 0.3, 1.8], r: 0.6, txt: 'キッチン・玉ねぎ／チョコを拾い食い' },
  { id: 'genkanD', who: 'dog', p: [2.3, 0.3, 0.5], r: 0.6, txt: '玄関・ドアが開くと飛び出す' },
  { id: 'smallD', who: 'dog', p: [2.05, 0.05, 6.9], r: 0.6, txt: 'キャップ・小物の誤飲' },
];
// 対策（金額は目安。介護保険の住宅改修は上限20万円・自己負担1〜3割）
export const FIXES = {
  old: [
    { k: 'genkan', where: '玄関', what: '縦手すり＋式台（段差を半分に）', type: '介護保険：手すり・段差の解消', cost: 45000, ins: 1 },
    { k: 'hall', where: 'キッチン通路', what: '横手すり（約2.5m）', type: '介護保険：手すりの取付け', cost: 40000, ins: 1 },
    { k: 'bath', where: '浴室', what: '入口の段差解消（すのこ）＋縦手すり', type: '介護保険：段差の解消・手すり', cost: 60000, ins: 1 },
    { k: 'toilet', where: 'トイレ', what: 'L字手すり＋入口段差の解消', type: '介護保険：手すり・段差の解消', cost: 35000, ins: 1 },
    { k: 'light', where: 'ベッド〜トイレ', what: '人感センサーの足元灯 3個', type: '保険外', cost: 3000 },
    { k: 'bedrail', where: 'ベッド', what: '置くだけの立ち上がり手すり', type: '保険外（介護保険のレンタルなら月数百円）', cost: 12000 },
    { k: 'cable', where: '洋室', what: 'ケーブルを壁ぞいにまとめる', type: '0円でできる', cost: 0 },
  ],
  baby: [
    { k: 'outlet', where: '洋室', what: 'コンセントカバー', type: '安全グッズ', cost: 500 },
    { k: 'cable', where: '洋室', what: 'ケーブルを家具の裏へ・カバー', type: '0円〜', cost: 0 },
    { k: 'gate', where: 'キッチン入口', what: 'ベビーゲート（突っ張り式）', type: 'ニトリ 伸縮式アルミゲート ¥12,190〜', cost: 12190 },
    { k: 'window', where: '掃き出し窓', what: '補助錠（高い位置）', type: '安全グッズ', cost: 1500 },
    { k: 'rack', where: '洋室', what: '物干しラックを浴室へ移動', type: '0円', cost: 0 },
    { k: 'door', where: 'ドア', what: '開き戸ロック', type: 'リッチェル はがせる開き戸ロックR ¥1,210', cost: 1210 },
  ],
  dog: [
    { k: 'rug', where: '洋室', what: '洗えるラグで滑り止め', type: 'ニトリ 洗えるラグ(FR02) ¥3,490〜', cost: 3490 },
    { k: 'cable', where: '洋室', what: 'ケーブルを家具の裏へ', type: '0円', cost: 0 },
    { k: 'gate', where: 'キッチン・玄関', what: 'ペット用セーフティゲート', type: 'ニトリ 幅76〜85cm対応 ¥6,490', cost: 6490 },
    { k: 'under', where: 'ベッド下', what: '収納ケースですき間をふさぐ', type: '家にある物で', cost: 0 },
  ],
};

export function buildStage() {
  const R = buildRoom(); const scene = R.scene;
  // 動画から切り出したカーテンの質感
  const tl = new THREE.TextureLoader(); const ct = tl.load(CURTAIN); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = ct.wrapT = THREE.MirroredRepeatWrapping;
  scene.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x3b2a3a) { o.material = o.material.clone(); o.material.map = ct; o.material.color.set(0xffffff); } });
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
  const add = (w, h, d, x, y, z, m, par = scene) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; par.add(b); return b; };
  // 玄関の土間（グレーのタイル）と框
  add(1.25, 0.01, 0.9, 2.25, 0.003, 0.47, M(0x8e8b86)); add(1.25, 0.03, 0.05, 2.25, 0.015, 0.93, M(0x6b4a2f));
  // ユニットバスの立ち上がり
  add(0.05, 0.13, 0.62, 1.6, 0.065, 2.25, M(0xf2f2f0));
  // 床のケーブル・ペットボトル
  const cable = add(0.48, 0.01, 0.012, 1.66, 0.006, 4.62, M(0x222222));
  const bottles = new THREE.Group(); scene.add(bottles); for (const [x, z] of [[2.05, 6.9], [2.15, 6.85], [1.98, 6.98]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 12), M(0xbfe3f0, { transparent: true, opacity: 0.6, roughness: 0.1 })); b.position.set(x, 0.1, z); b.rotation.z = x > 2.1 ? 1.5 : 0; scene.add(b); bottles.add(b); }
  // 対策パーツ
  const fx = {}; const rail = M(0xd8b07a, { roughness: 0.5 }); const mk = (k) => { const g = new THREE.Group(); g.visible = false; scene.add(g); fx[k] = g; return g; };
  const bar = (g, x, y, z, len, axis) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, len, 10), rail); if (axis === 'z') c.rotation.x = Math.PI / 2; if (axis === 'x') c.rotation.z = Math.PI / 2; c.position.set(x, y, z); c.castShadow = true; g.add(c); };
  { const g = mk('genkan'); bar(g, 2.82, 0.85, 1.0, 0.9, 'y'); add(0.9, 0.07, 0.35, 2.2, 0.035, 0.75, M(0x7a5232), g); }
  { const g = mk('hall'); bar(g, 1.7, 0.8, 2.1, 2.4, 'z'); }
  { const g = mk('bath'); add(0.62, 0.1, 0.7, 1.75, 0.05, 2.25, M(0x9fb5bb), g); bar(g, 1.55, 1.0, 1.9, 0.7, 'y'); }
  { const g = mk('toilet'); bar(g, 0.4, 0.7, 0.55, 0.6, 'z'); bar(g, 0.4, 0.85, 0.85, 0.6, 'y'); add(0.05, 0.02, 0.5, 1.62, 0.01, 0.67, M(0x9a9a96), g); }
  { const g = mk('light'); for (const z of [1.2, 2.6, 4.4]) { const p = new THREE.PointLight(0xffd89a, 0.8, 2.5, 1.5); p.position.set(1.78, 0.2, z); g.add(p); add(0.02, 0.06, 0.1, 1.67, 0.25, z, new THREE.MeshBasicMaterial({ color: 0xffe3a8 }), g); } }
  { const g = mk('outlet'); add(0.02, 0.1, 0.07, 2.86, 0.25, 6.6, M(0xe8e8e8), g); }
  { const g = mk('gate'); add(0.55, 0.75, 0.03, 2.0, 0.38, 3.3, M(0xf0f0f0, { transparent: true, opacity: 0.85 }), g); }
  { const g = mk('rug'); add(1.6, 0.012, 2.0, 1.15, 0.006, 5.2, M(0xc9b8a0, { roughness: 1 }), g); }
  { const g = mk('window'); add(0.06, 0.06, 0.03, 2.55, 1.8, 7.52, M(0xdddddd), g); }
  { const g = mk('under'); add(0.95, 0.22, 1.9, 2.4, 0.11, 5.45, M(0xd0d4d8, { transparent: true, opacity: 0.9 }), g); }
  const lights = []; for (const [x, z, i] of [[2.0, 1.8, 1.4], [1.0, 0.7, 0.8], [1.1, 2.4, 0.9], [1.45, 5.4, 1.6], [2.2, 0.5, 0.8], [1.5, 6.8, 0.8]]) { const l = new THREE.PointLight(0xfff1dc, i, 7, 1.2); l.position.set(x, 2.3, z); l.userData.i = i; scene.add(l); lights.push(l); }
  function applyFix(f) { for (const [k, g] of Object.entries(fx)) g.visible = !!f[k]; cable.visible = !f.cable; bottles.visible = !f.small; }
  return { ...R, applyFix, lights };
}
