import * as THREE from 'three';
import { buildStage, walkable as walkRoom, floorY as floorRoom, LIPS as LIPS_R, HAZ as HAZ_R, FIXES, roomAt as roomAtR } from './stage.js';
import { buildScene } from './scene.js';
import { readSpec, hasKey, KEY, SAMPLE } from './claude.js';
import PRESET from './preset.json';
import { WASHITSU } from './washitsu.js';
import { NORDIC } from './nordic.js';
import { OBA } from './oba.js';
const ROOMS = { washitsu: { spec: WASHITSU, name: '実家の和室（8畳・床の間・縁側）', pick: { x: -1.2, z: 0.25, cx: 1.6, cz: 0.25, cy: 1.3, ty: 0.5, fov: 52 } }, nordic: { spec: NORDIC, name: '北欧風のリビング（ダイニング続き）', pick: { x: 0.0, z: 0.35, cx: 0.4, cz: 2.35, cy: 1.3, ty: 0.45, fov: 60 } }, oba: { spec: OBA, name: 'おばあちゃんの家（板の間の居間）', pick: { x: -0.45, z: 0.2, cx: -0.3, cz: 2.5, cy: 1.3, ty: 0.45, fov: 60 } } };
import { makeAvatars } from './avatar.js';
import { SFX } from './sfx.js';
import { PRODUCTS, productFor } from './products.js';
import { buildFixModel } from './fixmodels.js';
const AI = { state: 'claude' };

const $ = (s) => document.querySelector(s);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('#app').appendChild(renderer.domElement); const cv = renderer.domElement;
const H = buildStage(); let scene = H.scene;
// 写真モード
const P = { on: false, scene: null, M: null, haz: [], lips: [] };
const walkable = (x, z, b) => P.on ? P.M.reach(x, z, b) : walkRoom(x, z, b);
const floorY = (x, z, f) => P.on ? 0 : floorRoom(x, z, f);
const roomAt = (x, z) => P.on ? (P.roomName || `あなたが撮った写真 ${P.n}枚から`) : roomAtR(x, z);
const LIPS = new Proxy([], { get: (t, k) => (P.on ? P.lips : LIPS_R)[k] });
const HAZ = new Proxy([], { get: (t, k) => (P.on ? P.haz : HAZ_R)[k] });
const cam = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 200);
const rt = new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), { samples: 4, type: THREE.HalfFloatType });
const post = new THREE.ShaderMaterial({
  uniforms: { t: { value: rt.texture }, res: { value: new THREE.Vector2(innerWidth, innerHeight) }, cat: { value: 0 }, tunnel: { value: 0 }, dark: { value: 0 }, flash: { value: 0 }, dog: { value: 0 }, soft: { value: 0 }, mac: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `uniform sampler2D t; uniform vec2 res; uniform float cat, tunnel, dark, flash, dog, soft, mac; varying vec2 vUv;
  vec3 blur(vec2 uv, float r){ vec3 c=vec3(0.); float w=0.; for(int i=-3;i<=3;i++) for(int j=-3;j<=3;j++){ vec2 o=vec2(float(i),float(j))*r/res; float k=exp(-float(i*i+j*j)/6.); c+=texture2D(t,uv+o).rgb*k; w+=k; } return c/w; }
  void main(){ vec2 uv=vUv; float d=length((uv-.5)*vec2(res.x/res.y,1.)); float mc=mac*(1.-smoothstep(.08,.3,d));
    uv+=vec2(sin(uv.y*38.),sin(uv.x*38.+1.3))*.009*mc; vec3 c=texture2D(t,uv).rgb;   // 加齢黄斑変性：真ん中がゆがむ
    vec3 b=blur(uv, 2.2+tunnel*2.5*d+mc*7.);
    c=mix(c,b,clamp(cat*.8+soft+tunnel*smoothstep(.2,.6,d)+mc,0.,1.));
    c=mix(c,vec3(dot(c,vec3(.33)))*.45,mc*.75);
    float l=dot(c,vec3(.299,.587,.114));
    c=pow(max(c,0.),vec3(1.+dark*1.4));
    c=mix(c,vec3(l)*.7+c*.3,cat*.25); c=mix(c,vec3(.55,.5,.4),cat*.14); c*=mix(vec3(1.),vec3(1.,.88,.58),cat); c+=vec3(1.,.9,.6)*cat*.18*smoothstep(.75,1.,l);
    vec3 dg=vec3(dot(c,vec3(.625,.375,0.)),dot(c,vec3(.7,.3,0.)),dot(c,vec3(0.,.3,.7))); c=mix(c,dg,dog);   // 犬の色覚（青と黄が中心）
    float r0=mix(1.3,.38,tunnel); float v=1.-smoothstep(r0,r0+.32,d); c*=mix(.04,1.,v);
    c=mix(c,vec3(.95,.12,.08),flash*.55*smoothstep(.1,.8,d)); c+=vec3(.5,0.,0.)*flash*.15;
    gl_FragColor=vec4(c,1.); }`, depthTest: false, depthWrite: false,
});
const pscene = new THREE.Scene(); pscene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post)); const pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); rt.setSize(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio()); post.uniforms.res.value.set(innerWidth, innerHeight); });

// 体
const BODIES = {
  old: { label: '👵 80歳', eye: 1.42, fov: 72, sp: 0.5, gait: 2.2, bob: 0.035, clear: 0.012, desc: '白内障（黄ばみ・かすみ）・視野がせまい・暗い所が見えにくい・ひざが上がらない（すり足）', fx: { cat: 1, tunnel: 1, dark: 1 }, pitch: -0.12, who: 'お母さん' },
  baby: { label: '👶 赤ちゃん', eye: 0.4, fov: 70, sp: 0.32, gait: 3.0, bob: 0.03, clear: 0.03, desc: 'ハイハイの目の高さ（約40cm）・視野がせまい・何でも口に入れる', fx: { soft: 0.25, tunnel: 0.55 }, pitch: -0.05, who: '赤ちゃん' },
  dog: { label: '🐶 犬', eye: 0.32, fov: 100, sp: 1.0, gait: 5.0, bob: 0.02, clear: 0.05, desc: '目の高さ約32cm・視野が広い・色は青と黄が中心・細かい物はぼやける', fx: { dog: 1, soft: 0.35 }, pitch: 0.02, who: 'うちの子' },
};
// 80歳の体：病気・症状ごとにオン/オフ
const CONDS = [
  { k: 'cat', label: '白内障', tip: '黄ばみ・かすみ' },
  { k: 'glau', label: '緑内障', tip: '視野がせまい' },
  { k: 'night', label: '夜盲・暗順応の低下', tip: '暗い所が見えにくい' },
  { k: 'knee', label: '変形性ひざ関節症', tip: 'すり足・段差に弱い' },
  { k: 'back', label: '円背', tip: '腰が曲がり目線が下がる' },
  { k: 'sten', label: '脊柱管狭窄症', tip: '数メートル歩くと足がしびれて休む' },
  { k: 'park', label: 'パーキンソン病', tip: '小きざみ・すり足、向きを変える所で足が止まる（すくみ足）' },
  { k: 'osteo', label: '骨粗しょう症', tip: '転んだら骨折しやすい（寝たきりの原因）' },
  { k: 'amd', label: '加齢黄斑変性', tip: '見たい真ん中がゆがむ・暗く見える' },
];
const COND = { cat: true, glau: true, night: true, knee: true, back: false, sten: false, park: false, osteo: false, amd: false };
function applyConds() { const o = BODIES.old; o.fx = { cat: COND.cat ? 1 : 0, tunnel: COND.glau ? 1 : 0, dark: COND.night ? 1 : 0, mac: COND.amd ? 1 : 0 }; o.clear = COND.park ? 0.006 : COND.knee ? 0.012 : 0.04; o.sp = (COND.knee ? 0.5 : 0.85) * (COND.sten ? 0.85 : 1) * (COND.park ? 0.7 : 1); o.gait = COND.park ? 3.8 : COND.knee ? 2.2 : 3.0; o.eye = COND.back ? 1.22 : 1.42; o.pitch = COND.back ? -0.32 : -0.12; o.desc = CONDS.filter(c => COND[c.k]).map(c => c.label).join('・') || '病気なし（年齢だけ）'; }
applyConds();
function renderConds() { const el = $('#bdesc'); if (S.body !== 'old') { el.textContent = B().desc; el.classList.remove('conds'); return; } el.classList.add('conds'); el.innerHTML = ''; for (const c of CONDS) { const l = document.createElement('label'); l.title = c.tip; const i = document.createElement('input'); i.type = 'checkbox'; i.checked = COND[c.k]; i.onchange = () => { COND[c.k] = i.checked; applyConds(); if (S.body === 'old') { cam.fov = B().fov; cam.updateProjectionMatrix(); } toast((i.checked ? '✓ ' : '✕ ') + c.label, i.checked ? c.tip : 'この症状なしで歩きます', 'old'); }; l.append(i, document.createTextNode(c.label)); el.appendChild(l); } }
const S = { body: 'old', night: false, fixed: {}, x: 2.0, z: 2.0, yaw: 0, pitch: -0.1, y: 0, route: null, wp: 0, pause: 0, shake: 0, flash: 0, t: 0, found: new Map(), peek: false, done: false, start: 0, seen: new Set() };
const B = () => BODIES[S.body];
const ROUTES = {
  old: [
    { k: 'toilet', label: '🌙 夜中にトイレへ', night: true, start: [2.0, 5.1, Math.PI], pts: [[1.65, 4.75], [2.12, 4.3], [2.12, 3.3], [2.0, 2.6], [2.0, 0.7], [1.2, 0.7]], say: 'ベッドから夜中にトイレへ（1日2〜3回）' },
    { k: 'bath', label: '🛁 お風呂へ', night: false, start: [1.2, 5.3, Math.PI * 0.85], pts: [[1.65, 4.75], [2.12, 4.3], [2.12, 3.3], [2.0, 2.25], [1.2, 2.25]], say: '部屋からお風呂へ（毎日）' },
    { k: 'home', label: '🚪 買い物から帰宅', night: false, start: [2.55, 0.5, Math.PI * 0.75], pts: [[2.0, 0.6], [2.0, 1.3], [2.0, 3.0], [2.12, 3.6], [2.12, 4.3], [1.3, 5.2]], say: '玄関から帰宅して部屋へ（毎日）' },
  ],
  baby: [{ k: 'crawl', label: '🍼 ハイハイで探検', night: false, start: [1.2, 5.0, Math.PI], pts: [[1.65, 4.75], [1.6, 4.5], [1.0, 5.2], [0.7, 5.3], [1.1, 6.8], [1.6, 7.25], [2.1, 6.95], [2.6, 6.55], [2.15, 4.3], [2.12, 3.3], [2.0, 1.8], [1.75, 2.25]], say: 'ママが洗濯物をたたむ5分間、ハイハイで' }],
  dog: [{ k: 'alone', label: '🏠 お留守番中', night: false, start: [1.0, 5.5, Math.PI], pts: [[1.4, 5.0], [1.9, 5.3], [1.6, 4.7], [1.0, 6.6], [2.05, 6.6], [2.15, 4.3], [2.12, 3.3], [2.1, 1.8], [2.3, 0.6]], say: '飼い主が出かけたあとの30分' }],
};
const DAILY = { cable: '毎日', bathlip: '1日1回（ぬれた足で）', toiletlip: '1日 約8回（夜2〜3回）', genkan: '1日 2〜4回', dark: '夜 2〜3回', bed: '毎朝・夜中', narrow: '1日 約10回' };

function toast(big, sub, cls = '') { if (S.attract) return; const el = $('#toast'); el.className = 'on ' + cls; el.innerHTML = `<b>${big}</b>${sub ? `<span>${sub}</span>` : ''}`; clearTimeout(toast.t); toast.t = setTimeout(() => el.className = '', 2600); }
function addFound(id, txt, kind, p) {
  const key = S.body + ':' + id;
  if (!S.found.has(key)) { const el = document.createElement('div'); el.className = 'mark ' + kind + ' ' + S.body; el.textContent = (kind === 'trip' ? '⚠ ' : S.body === 'old' ? '❗ ' : S.body === 'baby' ? '🍼 ' : '🐾 ') + txt; $('#labels').appendChild(el); S.found.set(key, { id, txt, kind, body: S.body, p, el, n: 0 }); }
  S.found.get(key).n++; renderReport();
}
function renderReport() {
  const L = [...S.found.values()].filter(f => f.body === S.body); $('#rcount').textContent = L.length; $('#rwho').textContent = B().label;
  $('#rlist').innerHTML = L.length ? L.map(f => `<div class="ri ${f.kind}"><b>${f.kind === 'trip' ? 'つまずき' : '危ない'}</b> ${f.txt}${S.body === 'old' && DAILY[f.id] ? `<small>${DAILY[f.id]} 通る場所</small>` : ''}</div>`).join('') : '<div class="rnone">ルートを選ぶか、WASDで歩いてみてください。</div>';
  $('#fixBtn').disabled = !L.length && !(P.on && P.fixes && P.fixes[S.body].length);
}
function setBody(b) { S.sit = null; if (b !== S.body && !S.attract) SFX.pop();
  S.body = b; document.querySelectorAll('#body button').forEach(x => x.classList.toggle('on', x.dataset.b === b)); renderConds(); cam.fov = B().fov; cam.updateProjectionMatrix();
  $('#routes').innerHTML = ''; for (const r of (P.on ? [photoRoute()] : ROUTES[b])) { const el = document.createElement('button'); el.textContent = r.label; el.onclick = () => startRoute(r); $('#routes').appendChild(el); }
  for (const f of S.found.values()) f.el.style.display = 'none'; renderReport(); S.route = null; S.seen.clear(); S.inToilet = S.inDark = false;
  if (!walkable(S.x, S.z, b)) { S.x = 2.0; S.z = 2.0; }
}
document.querySelectorAll('#body button').forEach(b => b.onclick = () => { setBody(b.dataset.b); startRoute(P.on ? photoRoute() : ROUTES[b.dataset.b][0]); S.pause = 0; S.done = true; });
function setNight(n) { S.night = n; if (P.on && P.M) { P.M.setDay(!n); P.M.group.traverse(o => { if (o.name === 'dayFill') o.visible = !n; }); } $('#nightBtn').textContent = n ? '🌙 夜（消灯）' : '☀ 昼'; $('#nightBtn').classList.toggle('on', n); H.sun.intensity = n ? 0 : 3.2; H.hemi.intensity = n ? 0.16 : 0.9; H.hemi.color.set(n ? 0x8fa6d8 : 0xffffff); /* 夜も月明かりで輪郭は見える */ H.lamp.intensity = 0; for (const l of H.lights) l.intensity = n ? 0 : l.userData.i; scene.background.set(n ? 0x0a0f1e : 0xdde8f0); }
$('#nightBtn').onclick = () => { SFX.click(); setNight(!S.night); };
function gridPath(a, b) { // 家具をよけて歩く道（10cmマスの幅優先探索）
  const M = P.M, c = 0.1, nx = Math.ceil(M.W / c), nz = Math.ceil(M.D / c); const id = (x, z) => [Math.floor((x + M.W / 2) / c), Math.floor((z + M.D / 2) / c)]; const ctr = (i, j) => [-M.W / 2 + (i + 0.5) * c, -M.D / 2 + (j + 0.5) * c];
  const [si, sj] = id(...a), [ti, tj] = id(...b); const prev = new Int32Array(nx * nz).fill(-2); const q = [si + sj * nx]; prev[q[0]] = -1; let found = false;
  for (let h = 0; h < q.length; h++) { const k = q[h], i = k % nx, j = (k / nx) | 0; if (i === ti && j === tj) { found = true; break; } for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue; const kk = ii + jj * nx; if (prev[kk] !== -2) continue; if (!M.reach(...ctr(ii, jj))) continue; prev[kk] = k; q.push(kk); } }
  if (!found) return [b]; const out = []; for (let k = ti + tj * nx; k >= 0; k = prev[k]) out.push(ctr(k % nx, (k / nx) | 0)); out.reverse(); return out.filter((_, i) => i % 3 === 0 || i === out.length - 1);
}
function photoRoute() {
  const M = P.M, [sx, sz] = M.start; const hs = P.haz.filter(h => h.who === S.body); const tg = [];
  let cur = [sx, sz]; const left = hs.slice();
  while (left.length) { left.sort((a, b) => Math.hypot(a.p[0] - cur[0], a.p[2] - cur[1]) - Math.hypot(b.p[0] - cur[0], b.p[2] - cur[1])); const h = left.shift();
    let best = null, bd = 1e9; for (let a = 0; a < 6.28; a += 0.39) for (const r of [0.55, 0.75, 1.0]) { const x = h.p[0] + Math.cos(a) * r, z = h.p[2] + Math.sin(a) * r; if (!M.reach(x, z)) continue; const d = Math.hypot(x - cur[0], z - cur[1]) + r; if (d < bd) { bd = d; best = [x, z]; } }
    if (best) { tg.push(best); cur = best; } }
  if (!tg.length) tg.push([M.look[0] * 0.5 + sx * 0.5, M.look[1] * 0.5 + sz * 0.5]); tg.push([sx, sz]);
  const pts = []; let p0 = [sx, sz]; for (const t of tg) { if (!M.reach(...t)) continue; pts.push(...gridPath(p0, t)); p0 = t; }
  if (S.body === 'baby' && M.kot && pts.length) { /* 赤ちゃんはこたつの中にもぐりこむ */ let bi = 0, bd = 1e9; pts.forEach((q, i) => { const d = Math.hypot(q[0] - M.kot.x, q[1] - M.kot.z); if (d < bd) { bd = d; bi = i; } }); const e = pts[bi]; pts.splice(bi + 1, 0, [M.kot.x + (e[0] - M.kot.x) * 0.15, M.kot.z + (e[1] - M.kot.z) * 0.15], [e[0], e[1]]); }
  return { k: 'photo', label: '🚶 この部屋を歩く（自動）', night: false, start: [sx, sz, Math.atan2(-(M.look[0] - sx), -(M.look[1] - sz)) || 0], pts, say: 'この部屋を、' + B().label + 'の体で' };
}
function startRoute(r) { S.sit = null; S.route = r; S.wp = 0; S.x = r.start[0]; S.z = r.start[1]; S.yaw = r.start[2]; S.lookOff = 0; S.faceTill = 0; S.y = floorY(S.x, S.z, S.fixed); S.pause = 0.8; S.done = false; S.start = S.t; setNight(false); document.querySelectorAll('#routes button').forEach(b => b.classList.toggle('on', b.textContent === r.label)); $('#rsay').textContent = r.say; S.seen.clear(); S.inToilet = S.inDark = false; if (S.body === 'old' && r.k === 'toilet' && !S.fixed.bedrail) { setTimeout(() => { addFound('bed', '低いベッドから立ち上がれない', 'hiyari', [1.85, 0.4, 5.2]); toast('⚠ 立ち上がれない', '低いベッド。ひざに力が入らない'); S.shake = 0.6; }, 300); S.pause = 2.2; } }
// 対策プラン
const sel = {}; for (const [b, L] of Object.entries(FIXES)) for (const f of L) sel[b + ':' + f.k] = true;
const FX = () => P.on ? P.fixes[S.body] : FIXES[S.body]; const SK = (k) => (P.on ? 'p' : '') + S.body + ':' + k;
const KW = [[/コンセントカバー/, 'コンセントカバー ベビー'], [/安全カバー/, '扇風機 カバー 安全ネット'], [/ヒーターガード/, 'ヒーターガード パネルヒーター 柵'], [/コーナーガード/, 'コーナーガード'], [/置き型手すり/, '置き型手すり 立ち上がり'], [/滑り止めテープ/, 'ラグ 滑り止めテープ'], [/ペット用の滑り止め/, 'ペット 滑り止めマット'], [/滑り止めマット/, '滑り止めマット'], [/洗えるラグ/, '洗えるラグ 滑り止め'], [/ベビーゲート/, 'ベビーゲート'], [/ペット.*ゲート/, 'ペットゲート'], [/補助錠/, '窓 補助錠 子供'], [/目印シール/, 'ガラス 衝突防止シール'], [/足元灯/, '足元灯 人感センサー'], [/コンセントカバー/, 'コンセントカバー'], [/コードカバー/, 'コードカバー'], [/開き戸ロック/, '開き戸ロック'], [/転倒防止ベルト/, '家具 転倒防止ベルト']];
const kwOf = (t) => (KW.find(([r]) => r.test(t)) || [])[1] || null;
function renderPlan() {
  const L = FX(); const on = (f) => sel[SK(f.k)];
  $('#ptitle').textContent = { old: '🔧 改修プラン（介護保険の住宅改修）', baby: '🧷 赤ちゃんの安全対策', dog: '🐾 犬との暮らしの対策' }[S.body];
  $('#plist').innerHTML = L.map(f => { const pc = (pr) => pr ? `<a class="prod" href="${pr.url}" target="_blank" rel="noopener"><img src="${pr.img}" alt="" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('b'),{className:'noimg',textContent:'楽天'}))"><span><em>${pr.name}</em><small>${pr.shop} · ¥${pr.price.toLocaleString()}${pr.note ? ' · ' + (S.body === 'dog' && /子ども/.test(pr.note) ? '犬が鼻や前足で開けられない高さに' : pr.note) : ''}</small></span><u>楽天で見る ↗</u></a>` : ''; if (f.prod) return `<label class="pi"><input type="checkbox" data-k="${f.k}" ${on(f) ? 'checked' : ''}><span><b>${f.where}</b> ${f.what}<small>${f.type}</small>${pc(f.prod)}${pc(f.prod2)}</span><i>${f.cost ? '¥' + f.cost.toLocaleString() : '0円'}</i></label>`; const q = f.ins ? null : kwOf(f.what); const a = q ? `<a class="rk" href="https://search.rakuten.co.jp/search/mall/${encodeURIComponent(q)}/" target="_blank" rel="noopener">楽天で探す ↗</a>` : f.ins ? '<em class="gy">工事：ケアマネ・業者へ</em>' : ''; return `<label class="pi"><input type="checkbox" data-k="${f.k}" ${on(f) ? 'checked' : ''}><span><b>${f.where}</b> ${f.what}<small>${f.type}</small>${a}</span><i>${f.cost ? '¥' + f.cost.toLocaleString() : '0円'}</i></label>`; }).join('');
  $('#plist').querySelectorAll('input').forEach(i => i.onchange = () => { sel[SK(i.dataset.k)] = i.checked; renderPlan(); });
  if (S.body === 'old' && L.some(f => f.ins)) {
    const ins = L.filter(f => f.ins && on(f)).reduce((a, f) => a + f.cost, 0), out = L.filter(f => !f.ins && on(f)).reduce((a, f) => a + f.cost, 0); const cov = Math.min(ins, 200000), over = Math.max(0, ins - 200000); const self = (r) => Math.round(cov * r + over).toLocaleString();
    $('#ptotal').innerHTML = `<div class="pr"><span>介護保険の対象工事</span><b>¥${ins.toLocaleString()}</b></div><div class="pr sm"><span>支給の上限 20万円</span><span>${over ? `超えた¥${over.toLocaleString()}は自己負担` : '上限内'}</span></div><div class="pr big"><span>自己負担（1割）</span><b>¥${self(0.1)}</b></div><div class="pr sm"><span>2割 / 3割の方</span><span>¥${self(0.2)} / ¥${self(0.3)}</span></div><div class="pr sm"><span>保険外</span><span>¥${out.toLocaleString()}</span></div><div class="pn">工事の前に、ケアマネジャー等の理由書をそえて市区町村へ申請が必要です。金額は目安（AI推定）。</div>`;
  } else { const tot = L.filter(on).reduce((a, f) => a + f.cost, 0); $('#ptotal').innerHTML = `<div class="pr big"><span>合計</span><b>¥${tot.toLocaleString()}</b></div><div class="pn">${P.on ? '価格は楽天市場の掲載価格（2026/12/12・送料別の場合あり）。写真は楽天から表示しています。' : '価格は2026/12/11 各社サイト掲載（〜は最安サイズ）。商品写真は使っていません。'}</div>`; }
}
$('#fixBtn').onclick = () => { renderPlan(); $('#plan').classList.add('on'); };
$('#pclose').onclick = () => $('#plan').classList.remove('on');
$('#apply').onclick = () => { SFX.fix();
  if (P.on) { for (const f of P.fixes[S.body]) { const v = !!sel[SK(f.k)]; for (const id of f.ids) S.fixed['h:' + id] = v; f.on = v; f.vis.visible = v; } for (const m of P.M.group.children) if (m.userData.corner) m.visible = !P.M.cornerFixed(S.fixed); }
  else { for (const f of FIXES[S.body]) S.fixed[f.k] = !!sel[S.body + ':' + f.k]; if (S.body === 'baby' || S.body === 'dog') S.fixed.small = true; H.applyFix(S.fixed); }
  $('#plan').classList.remove('on'); $('#fixedTag').classList.add('on'); for (const [k, f] of [...S.found]) if (f.body === S.body) { f.el.remove(); S.found.delete(k); } renderReport();
  { const nl = P.on ? [...new Set(P.okLab.filter(o => o.who === S.body && o.f.vis.visible).map(o => o.el.textContent.slice(2)))] : []; toast('✅ 対策した家になりました', nl.length ? '緑のところ：' + nl.slice(0, 4).join('・') + (nl.length > 4 ? ` ほか${nl.length - 4}` : '') : 'もう一度、同じ体で歩いてみてください'); } const rr = S.route || (P.on ? photoRoute() : null); if (rr) setTimeout(() => startRoute(rr), 1200);
};
$('#unfix').onclick = () => { S.fixed = {}; if (P.on) { for (const b in P.fixes) for (const f of P.fixes[b]) { f.on = false; f.vis.visible = false; } for (const m of P.M.group.children) if (m.userData.corner) m.visible = true; } else H.applyFix(S.fixed); $('#fixedTag').classList.remove('on'); toast('対策前に戻しました'); };

const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') { S.peek = true; e.preventDefault(); } if (e.code === 'KeyE') sitToggle(); if (S.cele && S.cele.pick) { const c = { Digit1: 'old', Digit2: 'baby', Digit3: 'dog' }[e.code]; if (c) document.querySelector(`#csel [data-c="${c}"]`).click(); if (e.code === 'Enter') $('#cgo').click(); } });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') S.peek = false; });
let drag = null; cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; }); addEventListener('pointerup', () => drag = null);
addEventListener('pointermove', e => { if (!drag) return; const ddx = (e.clientX - drag.x) * 0.005; S.faceTill = 0; if (S.route && !S.done && !S.sit) { S.lookOff = (S.lookOff || 0) - ddx; S.lookT = S.t; } else S.yaw -= ddx; S.pitch = Math.max(-1.1, Math.min(0.9, S.pitch - (e.clientY - drag.y) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; });

const DOTS = { key: '', g: new THREE.Group(), geo: new THREE.SphereGeometry(0.045, 16, 10), mat: new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false, depthTest: false, transparent: true }), hgeo: new THREE.SphereGeometry(0.09, 16, 10), hmat: new THREE.MeshBasicMaterial({ color: 0xff3b2a, toneMapped: false, transparent: true, opacity: 0.4, depthWrite: false, depthTest: false }) };
function isFixed(id) { if (P.on) return 'h:' + id; return { cable: 'cable', bathlip: 'bath', toiletlip: 'toilet', genkan: 'genkan', dark: 'light', bed: 'bedrail', outlet: 'outlet', cableB: 'cable', small: 'small', window: 'window', rack: 'rack', kitchen: 'gate', bathB: 'gate', door: 'door', floor: 'rug', cableD: 'cable', under: 'under', kitchenD: 'gate', genkanD: 'gate', smallD: 'small', narrow: 'hall' }[id]; }
function moveTo(nx, nz) {
  if (!walkable(nx, nz, S.body)) return false;
  if (S.body === 'baby' || S.body === 'dog') { if (S.fixed.gate && nz < 3.3 && S.z >= 3.3) { toast('🚧 ゲートで止まりました', 'キッチン・浴室・玄関へは行けません'); S.route && (S.done = true); return false; } }
  for (const L of LIPS) {
    if (S.fixed[L.fix] || !L.who.includes(S.body)) continue; const [ax, az] = L.a, [bx, bz] = L.b; const side = (x, z) => Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));
    const s0 = side(S.x, S.z), s1 = side(nx, nz); if (s0 === s1 || s0 === 0) continue; const t = ((nx - ax) * (bx - ax) + (nz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2); if (t < -0.05 || t > 1.05) continue;
    if (L.h > B().clear) trip(L.id, L.txt, [nx, 0.3, nz]);
  }
  const y0 = floorY(S.x, S.z, S.fixed), y1 = floorY(nx, nz, S.fixed);
  if (S.body === 'old' && y1 - y0 > 0.05) { S.pause = 2.0; S.climb = 1; if (!S.fixed.genkan && y0 < -0.1) { addFound('genkan', '玄関の段差 13cm・つかまる所がない', 'hiyari', [2.25, 0.3, 0.95]); toast('⚠ ふらつく…', '玄関の段差。つかまる所がない'); S.shake = 1.2; } }
  S.x = nx; S.z = nz; return true;
}
const OST = () => S.body === 'old' && COND.osteo ? '　🦴骨粗しょう症：この転倒は骨折・寝たきりにつながります' : '';
function trip(id, txt, p) { if (!S.attract) SFX.trip(); S.shake = 1.4; S.flash = 1; S.pause = 1.2; S.pitchKick = -0.55; addFound(id, txt, 'trip', p); toast('⚠ つまずいた！ ' + txt, `ここ、${B().who}は ${DAILY[id] || '毎日'} 通っています` + OST(), 'trip'); }

const clock = new THREE.Clock(); const v3 = new THREE.Vector3();
// 3人称：少し後ろからアバターを見る
const AV = makeAvatars(); AV.A.baby.g.scale.setScalar(0.8); /* 生後9か月くらい：ハイハイで頭の高さ約40cm */ S.third = false; const rc = new THREE.Raycaster(); const camList = new WeakMap();
const TP = { old: [1.6, 1.75, 0.9], baby: [1.2, 0.95, 0.25], dog: [1.1, 0.85, 0.22] }; let hid = []; const hidT = new Map();
function blockers(sc) { let L = camList.get(sc); if (L) return L; L = []; sc.traverse(o => { if (!o.isMesh || !o.visible) return; let q = o; while (q) { if (q.userData.noCam) return; q = q.parent; } const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.transparent && m.opacity < 0.95) return; L.push(o); }); camList.set(sc, L); return L; }
function setView(t) { S.third = t; const v = $('#viewBtn'); if (v) v.textContent = t ? '🎥 後ろから見ている（目線に切替）' : '👁 その体の目線（後ろからに切替）'; }
// 遅いPCなら自動で画質を下げる（解像度1倍・MSAAなし）
const Q = { n: 0, sum: 0, low: false };
function lowerQuality() { Q.low = true; renderer.setPixelRatio(1); rt.samples = 0; window.dispatchEvent(new Event('resize')); }
// ソファに座る・立ち上がる（体ごと）
const SEAT_TOP = 0.43;
function seats() { if (!P.on || !P.spec) return []; const M = P.M; return (P.spec.items || []).filter(i => ['sofa', 'armchair', 'nordic_sofa', 'wingback', 'lounge'].includes(i.type)).map((i, n) => { const r = (+i.rot_deg || 0) * Math.PI / 180, fx = Math.sin(r), fz = Math.cos(r), d = +i.d || 0.9; const x = Math.max(-M.W / 2, Math.min(M.W / 2, +i.x || 0)), z = Math.max(-M.D / 2, Math.min(M.D / 2, +i.z || 0)); return { n, yaw: r + Math.PI, f: [fx, fz], edge: [x + fx * d / 2, z + fz * d / 2], mid: [x + fx * 0.1, z + fz * 0.1], name: i.type === 'armchair' || (+i.w || 2) < 1.4 ? '一人がけソファ' : 'ソファ' }; }); }
function nearSeat() { if (!P.on || S.attract || S.reveal) return null; let best = null, bd = 1.5; for (const st of seats()) { const d = Math.hypot(S.x - st.edge[0], S.z - st.edge[1]); if (d < bd) { bd = d; best = st; } } return best; }
const oldRisk = () => COND.knee || COND.park || COND.sten || COND.osteo;
function sitToggle() { if (S.sit) { if (S.sit.k >= 1 && S.sit.dir === 1) standUp(); return; } const st = nearSeat(); if (st) sitDown(st); }
function sitDown(st) { const t = S.body === 'old' ? st.edge : st.mid; S.sit = { st, k: 0, dir: 1, from: [S.x, S.z, S.yaw], to: [t[0], t[1], st.yaw], route: S.route, wp: S.wp, done: S.done, dur: S.body === 'old' ? (oldRisk() ? 2.0 : 1.3) : S.body === 'baby' ? 2.4 : 0.9 }; S.route = null; SFX.sit(S.body); }
function standUp() { const s = S.sit; s.dir = -1; SFX.stand(S.body, S.body === 'old' && oldRisk()); s.dur = S.body === 'old' ? (oldRisk() ? 3.0 : 1.3) : S.body === 'baby' ? 0.9 : 0.45;
  if (S.body === 'old' && oldRisk()) { S.shake = 0.7; toast('😣 よいしょ…なかなか立てない', '低い座面からだと、ひざに力が入らない。ひじ掛けを押して何度も勢いをつける → 前に倒れやすい' + OST(), 'old'); }
  if (S.body === 'dog') toast('🐾 ピョン！と飛び降りた', '着地のたびに前足・腰に体重の数倍がかかる', 'dog'); }
function onSeated(st) { const id = 'sit' + st.n + S.body; const p = [st.edge[0], 0.5, st.edge[1]]; const h = Math.round(SEAT_TOP * 100);
  if (S.body === 'old') { if (oldRisk()) { addFound(id, `低い${st.name}（座面${h}cm）・ひざが深く曲がり、立ち上がる時にふらつく`, 'hiyari', p); toast(`🛋 ${st.name}に座った`, `座面${h}cm。座るのは楽、でも立つのが大変`, 'old'); } else toast(`🛋 ${st.name}に座った`, 'ひざの病気がなければ、この高さでも立ち上がれます', 'old'); }
  else if (S.body === 'baby') { addFound(id, `${st.name}の上（高さ${h}cm）・背もたれによじ登って頭から落ちる。下は硬い床`, 'hiyari', p); toast(`🍼 ${st.name}によじ登った`, `高さ${h}cm。背もたれの上まで登ると頭から落ちる`, 'baby'); }
  else { addFound(id, `${st.name}への飛び乗り・飛び降り（${h}cm）・くり返すと腰・ひざ（膝蓋骨）を痛める`, 'hiyari', p); toast(`🐾 ${st.name}に飛び乗った`, `${h}cm。毎日の飛び降りが腰とひざの負担に`, 'dog'); } }
function sitStep(dt) { const s = S.sit; const a = (u, v, k) => { let d = v - u; d = Math.atan2(Math.sin(d), Math.cos(d)); return u + d * k; };
  if (s.dir === 1) { const was = s.k; s.k = Math.min(1, s.k + dt / s.dur); if (S.body === 'dog' || S.body === 'baby') { /* 犬：ふちまで寄ってかがむ → 跳ぶ。赤ちゃん：ふちまで這う → 手をついて体を引き上げ → ひざをかけてよじ登る */ const bb = S.body === 'baby', k0 = bb ? 0.25 : 0.3, k1 = bb ? 0.6 : 0.5; const ed = s.st.edge, p1 = Math.min(1, s.k / k0), e1 = p1 * p1 * (3 - 2 * p1), p2r = Math.max(0, Math.min(1, (s.k - k0) / k1)), p2 = bb ? Math.max(0, (p2r - 0.35) / 0.65) ** 1.3 : p2r; const fx = s.from[0] + (ed[0] - s.from[0]) * e1, fz = s.from[1] + (ed[1] - s.from[1]) * e1; S.x = fx + (s.to[0] - ed[0]) * p2; S.z = fz + (s.to[1] - ed[1]) * p2; S.yaw = a(s.from[2], s.to[2] + Math.PI, e1); if (p2 > 0.6) S.yaw = a(S.yaw, s.to[2], Math.min(1, (p2 - 0.6) / 0.4 + (s.k >= 1 ? 1 : 0))); } else { const m = Math.min(1, s.k * 1.6), e = m * m * (3 - 2 * m); S.x = s.from[0] + (s.to[0] - s.from[0]) * e; S.z = s.from[1] + (s.to[1] - s.from[1]) * e; S.yaw = a(s.from[2], s.to[2], e); } if (was < 1 && s.k >= 1) onSeated(s.st); }
  else { s.k = Math.max(0, s.k - dt / s.dur); if (s.k <= 0) { const st = s.st; let nx = st.edge[0] + st.f[0] * 0.35, nz = st.edge[1] + st.f[1] * 0.35; if (!walkable(nx, nz, S.body)) { nx = st.edge[0] + st.f[0] * 0.6; nz = st.edge[1] + st.f[1] * 0.6; } S.x = nx; S.z = nz; S.sit = null; if (s.route && !s.done) { S.route = s.route; S.wp = s.wp; S.done = false; } } } }
let sitTxt = '';
function sitUI() { const el = $('#sitBtn'); if (!el) return; let t = ''; if (S.sit) t = S.sit.k >= 1 && S.sit.dir === 1 ? (S.body === 'old' ? '🧍 立ち上がる　E' : S.body === 'baby' ? '🍼 降りる　E' : '🐾 飛び降りる　E') : ''; else { const st = nearSeat(); if (st) t = (S.body === 'old' ? '🛋 ' : S.body === 'baby' ? '🍼 ' : '🐾 ') + st.name + (S.body === 'old' ? 'に座る　E' : S.body === 'baby' ? 'によじ登る　E' : 'に飛び乗る　E'); } if (t !== sitTxt) { sitTxt = t; el.textContent = t; el.classList.toggle('on', !!t); } }
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); if (!Q.low && !document.hidden) { const raw = clock.elapsedTime; Q.n++; Q.sum += dt; if (Q.n === 150) { if (Q.sum / Q.n > 1 / 38) lowerQuality(); Q.n = 0; Q.sum = 0; } } S.t += dt; const b = B();
  let moving = false; const px0 = S.x, pz0 = S.z;
  if (S.sit) sitStep(dt);
  else if (S.pause > 0) S.pause -= dt;
  else if (S.route && !S.done && S.wp >= S.route.pts.length) S.done = true;
  else if (S.route && !S.done) {
    const P = S.route.pts; const [tx, tz] = P[S.wp]; const dx = tx - S.x, dz = tz - S.z, d = Math.hypot(dx, dz); const st = b.sp * dt;
    const ty = Math.atan2(-dx, -dz); let dy = ty - S.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    if (S.body === 'old' && COND.park && Math.abs(dy) > 1.0 && S.t > (S.frz || 0) && d > 0.15) { S.frz = S.t + 7; S.pause = 1.4; SFX.stop(); S.shake = 0.4; toast('⏸ すくみ足', 'パーキンソン病：向きを変える所で足が床に貼りついたように止まる。ここで転びやすい' + OST(), 'old'); } S.yaw += dy * Math.min(1, dt * 3);
    if (d < st + 0.02) { if (!moveTo(tx, tz)) { S.x = tx; S.z = tz; } S.wp++; if (S.wp >= P.length) { S.done = true; S.faceTill = S.t + 2.5; $('#rsay').textContent = `${S.route.say} — ${(S.t - S.start).toFixed(0)}秒`; } }
    else { if (!moveTo(S.x + dx / d * st, S.z + dz / d * st)) { S.x += dx / d * st; S.z += dz / d * st; } moving = true; }
  } else {
    const fw = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), sd = S.third ? 0 : (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    if (fw || sd) { S.route = null; const st = b.sp * dt; const mx = -Math.sin(S.yaw) * fw + Math.cos(S.yaw) * sd, mz = -Math.cos(S.yaw) * fw - Math.sin(S.yaw) * sd; const L = Math.hypot(mx, mz); if (!moveTo(S.x + mx / L * st, S.z + mz / L * st)) { if (!moveTo(S.x + mx / L * st, S.z)) moveTo(S.x, S.z + mz / L * st); } moving = true; }
  }
  if (moving && S.body === 'old' && COND.sten) { S.walkD = (S.walkD || 0) + Math.hypot(S.x - px0, S.z - pz0); if (S.walkD > 5) { S.walkD = 0; S.pause = 2.6; SFX.stop(); toast('🦵 足がしびれて立ち止まる', '脊柱管狭窄症：数メートルごとに休みが必要。途中に腰かける所・手すりがあると安心', 'old'); } }
  if (S.done && P.on && !S.sit && !S.attract && P.M && S.t < (S.faceTill || 0)) { const ty = Math.atan2(-(P.M.look[0] - S.x), -(P.M.look[1] - S.z)); let dy = ty - S.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); S.yaw += dy * Math.min(1, dt * 1.5); } // 歩き終わったら部屋のほうを向く（壁だけ見て終わらない）
  { const tn = (keys.ArrowLeft || (S.third && keys.KeyA) ? 1 : 0) - (keys.ArrowRight || (S.third && keys.KeyD) ? 1 : 0); if (tn && !S.sit) { S.faceTill = 0; if (S.route && !S.done) { S.lookOff = (S.lookOff || 0) + tn * 1.8 * dt; S.lookT = S.t; } else S.yaw += tn * 1.8 * dt; } }
  if (!(S.route && !S.done) && S.lookOff) { S.yaw += S.lookOff; S.lookOff = 0; } else if (S.lookOff && S.t - (S.lookT || 0) > 2) S.lookOff *= 1 - Math.min(1, dt * 1.5); /* 歩きながら見回し：手を離して2秒で前に戻る */
  if (moving && !S.attract) { const ph = Math.floor(S.t * b.gait / Math.PI); if (ph !== S.stepPh) { S.stepPh = ph; SFX.step(S.body); } }
  sitUI();
  // 体ごとの危ない場所（近づいたら）
  { // 危ない所の赤い点（いまの体の分だけ・対策済みは消える）
    const sc = P.on ? P.scene : scene; const list = P.on && !S.attract && !S.cele ? [...P.haz.filter(h => h.who === S.body && !S.fixed[isFixed(h.id)]).map(h => h.p), ...(S.body === 'old' ? P.lips.filter(L => !S.fixed[L.fix]).map(L => [(L.a[0] + L.b[0]) / 2, 0.06, (L.a[1] + L.b[1]) / 2]) : [])] : [];
    const key = (sc && sc.uuid) + '|' + list.map(p => p.map(v => v.toFixed(2)).join(',')).join(';');
    if (key !== DOTS.key) { DOTS.key = key; DOTS.g.removeFromParent(); DOTS.g.clear(); for (const p of list) { const d = new THREE.Mesh(DOTS.geo, DOTS.mat); d.position.set(p[0], Math.max(0.06, p[1]), p[2]); d.renderOrder = 5; DOTS.g.add(d); const h = new THREE.Mesh(DOTS.hgeo, DOTS.hmat); h.position.copy(d.position); h.renderOrder = 4; DOTS.g.add(h); } if (sc) sc.add(DOTS.g); }
    const k = 1 + 0.25 * Math.sin(S.t * 5); for (const c of DOTS.g.children) if (c.geometry === DOTS.hgeo) c.scale.setScalar(k); DOTS.hmat.opacity = 0.35 + 0.2 * Math.sin(S.t * 5); }
  for (const h of HAZ) { if (h.who !== S.body || S.seen.has(h.id) || S.fixed[isFixed(h.id)] || (h.night && !S.night)) continue; if (Math.hypot(S.x - h.p[0], S.z - h.p[2]) < h.r) { S.seen.add(h.id); if (!S.attract) SFX.alert(S.body); addFound(h.id, h.txt, 'hiyari', h.p); toast((S.body === 'old' ? '⚠ ' : S.body === 'baby' ? '🍼 ' : '🐾 ') + h.txt.split('・')[0], h.txt.split('・').slice(1).join('・') + OST(), S.body); if (S.body === 'old') S.shake = COND.osteo ? 0.9 : 0.5; } }
  $('#room').textContent = roomAt(S.x, S.z);
  // カメラ
  const CY = S.yaw + (S.lookOff || 0);
  const sk = S.sit ? S.sit.k : 0; let gy = S.sit && S.body !== 'old' ? SEAT_TOP * sk : floorY(S.x, S.z, S.fixed); S.dogTilt = 0; if (S.sit && S.body === 'baby') { /* 赤ちゃん：手をつく→上体を引き上げ→ひざをかけて乗る */ const u = Math.max(0, Math.min(1, (sk - 0.25) / 0.6)); const up = u < 0.35 ? (u / 0.35) * 0.14 : 0.14 + (SEAT_TOP - 0.14) * Math.min(1, (u - 0.35) / 0.55) ** 0.8; gy = sk < 0.25 ? 0 : up; S.dogTilt = sk < 0.25 ? 0 : u < 0.35 ? 0.7 * (u / 0.35) : u < 0.8 ? 0.7 - 0.7 * ((u - 0.35) / 0.45) - 0.15 * Math.sin((u - 0.35) / 0.45 * Math.PI) : 0; if (S.sit.k >= 1 || S.sit.dir === -1 && sk > 0.97) S.dogTilt = 0; S.y = gy; S.shakeB = u > 0.35 && u < 0.8 ? Math.sin(S.t * 18) * 0.004 : 0; S.y += S.shakeB; } else if (S.sit && S.body === 'dog') { /* 犬：かがむ→放物線でジャンプ→着地 */ const u = Math.max(0, Math.min(1, (sk - 0.3) / 0.5)); gy = sk < 0.3 ? 0 : sk < 0.8 ? SEAT_TOP * u + 0.2 * 4 * u * (1 - u) * 1.0 + (0.2 * 0) : SEAT_TOP; S.dogTilt = sk > 0.3 && sk < 0.8 ? (u < 0.5 ? 0.35 * (1 - u * 2) : -0.3 * (u * 2 - 1)) : sk > 0.15 && sk <= 0.3 ? -0.12 * (sk - 0.15) / 0.15 : 0; S.y = gy; } else S.y += (gy - S.y) * Math.min(1, dt * 8);
  const gait = moving ? b.gait : 0; const bob = moving ? Math.sin(S.t * gait * 2) * b.bob : 0; const sway = moving && S.body !== 'dog' ? Math.sin(S.t * gait) * (S.body === 'old' ? 0.04 : 0.05) : 0;
  S.shake = Math.max(0, S.shake - dt); S.flash = Math.max(0, S.flash - dt * 0.9); S.pitchKick = (S.pitchKick || 0) * Math.exp(-dt * 3);
  const sh = S.shake * 0.06; const climb = S.pause > 0 && S.climb ? -0.12 * Math.sin(Math.min(1, S.pause / 2) * Math.PI) : 0; if (S.pause <= 0) S.climb = 0;
  const K = P.on && P.M && P.M.kot; S.inKot = !!(K && S.body === 'baby' && !S.attract && Math.abs(S.x - K.x) < K.hs - 0.08 && Math.abs(S.z - K.z) < K.hs - 0.08); if (P.on && P.M && P.M.kotGlow) P.M.kotGlow.visible = S.inKot;
  if (S.inKot && !S.kotT) { S.kotT = 1; S.pause = Math.max(S.pause, 3.2); toast('🔥 こたつの中', '赤ちゃんの目線：暗くて暑い。ヒーターに手が届き、出口も分からなくなる'); } if (!S.inKot) S.kotT = 0;
  const peek = S.peek; const eye = S.inKot ? 0.17 : peek ? 1.6 : S.sit && S.body === 'old' ? b.eye + (1.12 - b.eye) * sk : b.eye;
  cam.position.set(S.x + Math.cos(CY) * sway + (Math.random() - 0.5) * sh, S.y + eye + bob + climb + (Math.random() - 0.5) * sh, S.z - Math.sin(CY) * sway + (Math.random() - 0.5) * sh);
  const p = S.pitch + (peek ? 0 : b.pitch) + S.pitchKick; cam.lookAt(cam.position.clone().add(v3.set(-Math.sin(CY) * Math.cos(p), Math.sin(p), -Math.cos(CY) * Math.cos(p)))); cam.rotation.z += (Math.random() - 0.5) * sh * 2;
  { const sc = P.on ? P.scene : scene; if (AV.root.parent !== sc) sc.add(AV.root); const tp = S.third && !peek && !S.inKot; AV.root.visible = tp && !(S.reveal && S.reveal.t < S.reveal.dur * 0.8); if (!tp && hid.length) { for (const o of hid) o.visible = true; hid = []; } AV.set(S.body);
    if (tp) { AV.root.position.set(S.x, S.y, S.z); AV.root.rotation.order = 'YXZ'; AV.root.rotation.y = S.yaw; AV.root.rotation.x = S.dogTilt || 0; AV.A[S.body].anim(S.t, moving, { gait: b.gait, back: S.body === 'old' && COND.back, sit: sk, seatH: S.body === 'old' ? SEAT_TOP : 0 });
      const [dist, hh, ty] = TP[S.body]; const head = new THREE.Vector3(S.x, S.y + Math.max(hh * 0.7, ty + 0.3), S.z); const se = sk * sk * (3 - 2 * sk), cy = CY + Math.PI * 0.82 * se, cd = dist * (1 + 0.25 * se); const want = new THREE.Vector3(S.x + Math.sin(cy) * cd, head.y, S.z + Math.cos(cy) * cd); // 座ったら前に回り込んで顔を見る
      want.y = Math.min((P.on ? P.M.H : 2.4) - 0.1, S.y + hh); // 壁は裏から見えないので、そのまま後ろへ（ドールハウス式）
      if (P.on) { const mx = P.M.W / 2 - 0.22, mz = P.M.D / 2 - 0.22; want.x = Math.max(-mx, Math.min(mx, want.x)); want.z = Math.max(-mz, Math.min(mz, want.z)); const lost = cd - Math.hypot(want.x - S.x, want.z - S.z); if (lost > 0.05) want.y = Math.min(P.M.H - 0.12, want.y + lost * 0.55); } /* カメラは部屋の中だけ：壁の外へ出ないので、壁が抜けて見えない */ cam.position.set(want.x + (Math.random() - 0.5) * sh, want.y + bob * 0.5 + (Math.random() - 0.5) * sh, want.z + (Math.random() - 0.5) * sh);
      const tgt = new THREE.Vector3(S.x - Math.sin(CY) * 2, S.y + ty + Math.tan(Math.max(-1.2, Math.min(1.2, S.pitch))) * 2, S.z - Math.cos(CY) * 2); if (se > 0) tgt.lerp(new THREE.Vector3(S.x, S.y + (S.body === 'old' ? 0.75 : 0.2), S.z), se); cam.lookAt(tgt);
      // カメラとアバターの間、カメラのすぐ近くにある物（後ろの壁の窓枠・カーテン等）は消す
      for (const o of hid) if (S.t - (hidT.get(o) || 0) > 0.5) o.visible = true; hid = hid.filter(o => !o.visible); const hp = new THREE.Vector3(S.x, S.y + ty, S.z), d0 = hp.clone().sub(cam.position); const dl = d0.length(); const bl = blockers(sc), sideV = new THREE.Vector3(Math.cos(S.yaw), 0, -Math.sin(S.yaw)); for (const [ox, oy] of [[0, 0], [0.18, 0], [-0.18, 0], [0, 0.2], [0, -0.12], [0.1, 0.12], [-0.1, 0.12]]) { const tp2 = hp.clone().addScaledVector(sideV, ox); tp2.y += oy; const dd = tp2.sub(cam.position); const L2 = dd.length(); rc.set(cam.position, dd.normalize()); rc.far = L2; for (const h of rc.intersectObjects(bl, false)) if (h.distance < L2 - 0.25) { let o = h.object; for (let q = o; q; q = q.parent) if (q.userData.item) { o = q; break; } hidT.set(o, S.t); if (!o.visible) continue; if (o.userData.item === 'stairs') { if (!o.userData.bx) o.userData.bx = new THREE.Box3().setFromObject(o); const bx = o.userData.bx; if (S.x > bx.min.x && S.x < bx.max.x && S.z > bx.min.z && S.z < bx.max.z) continue; } o.visible = false; hid.push(o); } }
      if (!S.reveal && Math.abs(cam.fov - 62) > 0.1) { cam.fov = 62; cam.updateProjectionMatrix(); } }
    else if (!S.reveal && Math.abs(cam.fov - b.fov) > 0.1) { cam.fov = b.fov; cam.updateProjectionMatrix(); } }
  // 写真を撮った位置・角度から、体の目の高さへ降りていく（最初の3秒）
  if (S.reveal && P.on) { S.reveal.t += dt; const k = Math.min(1, S.reveal.t / S.reveal.dur); const e = k < 0.3 ? 0 : (k - 0.3) / 0.7; const s2 = e * e * (3 - 2 * e); const R0 = S.reveal;
    const to = cam.position.clone(), fw = new THREE.Vector3(); cam.getWorldDirection(fw); const from = new THREE.Vector3(...R0.pos), ff = new THREE.Vector3(-Math.sin(R0.yaw) * Math.cos(R0.pitch), -Math.sin(R0.pitch), -Math.cos(R0.yaw) * Math.cos(R0.pitch));
    cam.position.lerpVectors(from, to, s2); cam.lookAt(cam.position.clone().add(ff.lerp(fw, s2).normalize())); const fv = S.third ? 62 : b.fov; cam.fov = R0.fov + (fv - R0.fov) * s2; cam.updateProjectionMatrix(); if (k >= 1) { S.reveal = null; cam.fov = fv; cam.updateProjectionMatrix(); } }
  const U = post.uniforms; const f = (peek || S.attract || (S.reveal && S.reveal.t < S.reveal.dur * 0.5)) ? {} : b.fx; const fk = S.third && !peek ? 0.45 : 1; const lp = (u, v) => u.value += (v * fk - u.value) * Math.min(1, dt * 4);
  lp(U.cat, f.cat || 0); lp(U.tunnel, f.tunnel || 0); lp(U.dark, (f.dark || 0) * (S.night ? (S.third && !peek ? 0.3 : 0.75) : 0.08)); lp(U.dog, f.dog || 0); lp(U.soft, f.soft || 0); lp(U.mac, S.third && !peek ? 0 : (f.mac || 0)); /* 3人称だとおばあさん自身がゆがむので、目線のときだけ */ U.flash.value = S.flash;
  
  for (const fd of S.found.values()) { if (fd.body !== S.body) { fd.el.style.display = 'none'; continue; } v3.set(...fd.p).project(cam); const dd = Math.hypot(cam.position.x - fd.p[0], cam.position.z - fd.p[2]); if (v3.z > 1 || Math.abs(v3.x) > 1 || Math.abs(v3.y) > 1 || dd > 5) { fd.el.style.display = 'none'; continue; } fd.el.style.display = ''; fd.el.style.transform = `translate(-50%,-50%) translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px)`; }
  if (P.on && P.okLab) { const tt = performance.now() / 1000; for (const b in P.fixes) for (const f of P.fixes[b]) f.vis.visible = !!f.on && b === S.body; for (const o of P.okLab) { const on = o.who === S.body && o.f.vis.visible; if (on) o.f.vis.traverse(m => { if (m.userData.pulse) m.scale.setScalar(1 + 0.12 * Math.sin(tt * 4)); if (m.userData.beam) m.visible = Math.hypot(cam.position.x - m.position.x, cam.position.z - m.position.z) > 0.9; }); if (!on) { o.el.style.display = 'none'; continue; } v3.set(...o.p).project(cam); const dd = Math.hypot(cam.position.x - o.p[0], cam.position.z - o.p[2]); if (v3.z > 1 || Math.abs(v3.x) > 1 || Math.abs(v3.y) > 1 || dd > 8) { o.el.style.display = 'none'; continue; } o.el.style.display = ''; o.el.style.transform = `translate(-50%,-50%) translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px)`; } }
  if (S.attract) { if (S.done) { const nx = { old: 'baby', baby: 'dog', dog: 'old' }[S.body]; setBody(nx); startRoute(photoRoute()); S.reveal = null; }
    const a = S.t * 0.12, rr = Math.max(1.6, Math.min(P.M.W, P.M.D) / 2 - 0.35); S.camOv = { pos: [Math.sin(a) * (P.M.W / 2 - 0.25), P.M.H - 0.25, Math.cos(a) * (P.M.D / 2 - 0.25)], tgt: [S.x * 0.6, 0.35, S.z * 0.6], fov: 72 }; }
  if (S.cele) { const c = S.cele, sc = P.on ? P.scene : scene; if (AV.root.parent !== sc) sc.add(AV.root); AV.root.visible = true; AV.root.position.set(c.x, floorY(c.x, c.z, S.fixed), c.z); AV.root.rotation.y = c.yaw;
    for (const k of ['old', 'baby', 'dog']) { const w = c.W[k], A = AV.A[k], sp = { old: 2.2, baby: 3.2, dog: 7 }[k], hop = { old: 0.025, baby: 0.05, dog: 0.13 }[k], ph = { old: 0, baby: 1.3, dog: 2.1 }[k]; A.g.visible = true; A.anim(S.t, true, { gait: { old: 2.4, baby: 3.2, dog: 5 }[k], back: false, sit: 0, seatH: 0 });
      if (c.pick && c.sel !== k) { A.anim(S.t, false, { gait: 2, back: false, sit: 0, seatH: 0 }); w.position.y = 0; w.rotation.y = c.face[k] * 0.4; w.rotation.z = 0; w.scale.setScalar(1); continue; } if (c.pick) { const e = Math.min(1, (S.t - (c.selT || 0)) * 3); w.scale.setScalar(1 + 0.12 * Math.sin(e * Math.PI)); }
      w.position.y = Math.abs(Math.sin(S.t * sp + ph)) * hop * (c.pick ? 1.6 : 1); w.rotation.y = c.face[k] + Math.sin(S.t * sp * 0.5 + ph) * (k === 'dog' ? 0.35 : 0.12); w.rotation.z = Math.sin(S.t * sp * 0.5 + ph) * (k === 'old' ? 0.03 : 0.06); } }
  if (S.camOv) { cam.position.set(...S.camOv.pos); cam.lookAt(...S.camOv.tgt); cam.fov = S.camOv.fov || 50; cam.updateProjectionMatrix(); }
  renderer.setRenderTarget(rt); renderer.render(P.on ? P.scene : scene, cam); renderer.setRenderTarget(null); renderer.render(pscene, pcam);
  requestAnimationFrame(frame);
}
$('#go').onclick = async () => {
  stopAttract(); P.on = false; for (const f of S.found.values()) f.el.remove(); S.found.clear();
  const steps = ['部屋の動画 2本（27秒）を読み込み', '壁・床・ドア・窓を検出して間取りを推定（1K・約25㎡）', '段差を推定：玄関 13cm / 浴室入口 13cm / トイレ 2cm', '家具・コンセント・ケーブルの位置を推定', '3Dの部屋が完成'];
  $('#go').disabled = true; for (let i = 0; i < steps.length; i++) { $('#gstep').textContent = steps[i]; $('#gbar').style.width = ((i + 1) / steps.length * 100) + '%'; await new Promise(r => setTimeout(r, 550)); }
  $('#intro').classList.add('off'); setBody('old'); startRoute(ROUTES.old[2]);
};
async function fromPhotos(files) {
  files = [...files].filter(f => f.type.startsWith('image')).slice(0, 4); if (!files.length) { const g = $('#gstep'); if (g) g.textContent = '写真（JPG・PNG）を選んでください'; return; } stopAttract();
  const T0 = performance.now(); $('#intro').classList.remove('off'); $('#go').disabled = true;
  const step = (t, p) => { $('#gstep').textContent = t; $('#gbar').style.width = p + '%'; };
  $('#gthumbs').innerHTML = ''; const imgs = [];
  for (const f of files) { const img = new Image(); img.src = URL.createObjectURL(f); await img.decode(); imgs.push(img); const t = document.createElement('img'); t.src = img.src; $('#gthumbs').appendChild(t); }
  let spec = null, err = '';
  await SAMPLE.ready;
  // 同じ写真なら前に作った設計図をそのまま使う（Claudeを呼ばない＝トークン節約）
  let hkey = ''; try { const bufs = await Promise.all(files.map(f => f.arrayBuffer())); const all = new Uint8Array(bufs.reduce((n, b) => n + b.byteLength, 0)); let o = 0; for (const b of bufs) { all.set(new Uint8Array(b), o); o += b.byteLength; } hkey = 'kk_spec2_' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', all))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) {}
  const memo = (window.__kkMemo = window.__kkMemo || {}); try { const v = memo[hkey] || (hkey && localStorage.getItem(hkey)); if (v) spec = typeof v === 'string' ? JSON.parse(v) : v; } catch (e) {}
  const cached = !!spec;
  if (cached) step('前に読み取った同じ写真です → 保存した部屋を使います（Claudeは呼びません）', 80);
  else if (hasKey()) {
    step(`Claudeが写真${imgs.length}枚を見て、部屋の寸法・窓・家具を読み取り中…（10〜40秒）`, 25); let k = 25; const tick = setInterval(() => { k = Math.min(88, k + 3); $('#gbar').style.width = k + '%'; }, 400);
    try { spec = await Promise.race([readSpec(imgs), new Promise((_, rj) => setTimeout(() => rj(new Error('時間切れ（ネット接続を確認）')), 75000))]); if (spec && hkey) { memo[hkey] = spec; try { localStorage.setItem(hkey, JSON.stringify(spec)); } catch (e) {} } } catch (e) { err = String(e.message || e.code || e).slice(0, 80); console.warn(e); } clearInterval(tick);
  } else err = 'Claudeにつながっていません';
  const preset = !spec; if (preset) spec = structuredClone(NORDIC);
  step(preset ? `Claudeが混み合っているため、サンプルの部屋で体験します` : `家具 ${spec.items.length}点・窓とドア ${spec.openings.length}か所 → 3Dの部屋を組み立て`, 94);
  SFX.setFloor && SFX.setFloor('wood'); buildPhotoScene(spec, preset ? null : imgs[0]); P.roomName = null;
  [...$('#gthumbs').children].forEach(t => t.classList.add('done'));
  const sec = ((performance.now() - T0) / 1000).toFixed(1);
  step(preset ? `サンプルの部屋（${err}）` : `完成：写真${imgs.length}枚 → ${sec}秒で3Dの部屋に（Claude${cached ? '・保存済み' : ''}）`, 100); await new Promise(r => setTimeout(r, preset ? 1600 : 700));
  $('#intro').classList.add('off'); $('#go').disabled = false;
  $('#brand p').textContent = preset ? '家族の体で、家を歩く。 — サンプルの部屋' : `家族の体で、家を歩く。 — 写真${imgs.length}枚から ${sec}秒で3D化（Claude）`;
  if (spec.summary) toast('🤖 ' + spec.summary, '', S.body);
}
function buildPhotoScene(spec, img) {
  const R = buildScene(spec, img, { day: !S.night });
  if (P.scene) P.scene.clear(); P.scene = new THREE.Scene(); P.scene.background = new THREE.Color(0xdfe6ea); P.scene.add(R.group);
  P.M = R; P.on = true; P.n = 1; P.spec = spec; P.lips = R.lips.map(L => ({ ...L, fix: 'h:' + L.id })); P.haz = []; S.fixed = {}; $('#fixedTag').classList.remove('on');
  for (const hz of spec.hazards || []) { if (!['old', 'baby', 'dog'].includes(hz.body)) continue; const x = +hz.x || 0, z = +hz.z || 0; P.haz.push({ id: 'c' + Math.round(x * 10) + '_' + Math.round(z * 10) + hz.body, who: hz.body, p: [x, 0.35, z], r: 1.2, txt: `${hz.title}・${hz.why}` }); }
  // とがった角：体ごとに「ぶつかる高さ」にある角だけ危険にする
  const NAME = { coffee_table: 'ローテーブル', side_table: 'サイドテーブル', dining_table: 'テーブル', desk: '机', cabinet: '棚', tv_stand: 'テレビ台', kitchen_counter: 'カウンター', bookshelf: '本棚', box: 'ベンチ', fridge: '冷蔵庫', stairs: '階段', chair: '椅子' };
  const RANGE = { old: [0.3, 1.05, '転んだとき頭・顔を打つ'], baby: [0.3, 0.85, 'つかまり立ち・よちよち歩きで頭をぶつける'], dog: [0.2, 0.6, '走り回って目・顔をぶつける'] };
  for (const c of R.corners) for (const who of ['old', 'baby', 'dog']) { const [lo, hi, why] = RANGE[who]; if (c.h < lo || c.h > hi) continue; const p = c.pts.slice().sort((a, b) => Math.hypot(a[0] - R.start[0], a[2] - R.start[1]) - Math.hypot(b[0] - R.start[0], b[2] - R.start[1]))[0];
    if (P.haz.some(h => h.who === who && Math.hypot(h.p[0] - p[0], h.p[2] - p[2]) < 0.35)) continue; P.haz.push({ id: 'corner' + Math.round(p[0] * 10) + '_' + Math.round(p[2] * 10) + who, who, p: [p[0], p[1] + 0.05, p[2]], r: 1.0, txt: `${NAME[c.type] || '家具'}のとがった角（高さ${Math.round(c.h * 100)}cm）・${why}`, corner: true }); }
  P.fixes = buildPhotoFixes(R); for (const b of ['old', 'baby', 'dog']) for (const f of P.fixes[b]) sel['p' + b + ':' + f.k] = true;
  for (const f of S.found.values()) f.el.remove(); S.found.clear();
  S.pitch = 0; setBody(S.body); startRoute(photoRoute());
  const c = spec.camera || {}; const dx = R.look[0] - (+c.x || 0), dz = R.look[1] - (+c.z || 0);
  SFX.build(); S.reveal = { t: 0, dur: 3.2, pos: [+c.x || 0, Math.max(0.5, +c.height || 1.4), +c.z || 0], yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(Math.max(0.5, +c.height || 1.4) - 0.6, Math.hypot(dx, dz) || 1), fov: 60 }; S.pause = 3.4; if (!S.attract) S.done = true; P.reveal0 = { ...S.reveal }; if (!S.attract) setTimeout(() => { if (S.done && !S.cele) toast('▶ 「部屋を歩く」を押すと歩き始めます', '自分で歩くなら W/S・↑↓ で前後、←→ で向きを変える'); }, 3600);
}
// 写真の部屋：見つけた危険 → 対策（市販品の目安価格）＋3Dの見た目
function buildPhotoFixes(R) {
  const out = { old: [], baby: [], dog: [] }; const G = new THREE.Group(); R.group.add(G); for (const o of P.okLab || []) o.el.remove(); P.okLab = [];
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, emissive: 0x18c46e, emissiveIntensity: 0.35 });
  const ring = (p) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.42, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x19d27a, transparent: true, opacity: 0.75, depthWrite: false })); m.position.set(p[0], 0.02, p[2]); m.userData.pulse = 1; g.add(m);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.6, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x19d27a, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(p[0], 0.8, p[2]); beam.userData.beam = 1; g.add(beam); return g; };
  const NAME = { corner: 'コーナーガード', slope: '段差スロープ', tape: '滑り止めテープ', mat: '滑り止めマット', pole: '置き型手すり', up: '小物を高い所へ', cord: 'コードカバー', belt: '転倒防止ベルト', light: '足元灯', move: '動線を片付け', guard: 'ヒーターガード', food: 'すぐ拾う', fanguard: '扇風機カバー', edgeobj: '端の物を奥へ' };
  const RULES = [
    { t: /落ちそう/, kind: 'edgeobj', what: 'テーブルの端の物は奥へ・はみ出す紙やクロスを置かない', type: '0円', cost: 0 },
    { t: /扇風機の羽/, kind: 'fanguard', what: '扇風機に指が入らない安全カバー（または羽なし扇風機）', type: '安全グッズ', cost: 1500 },
    { t: /チョコ/, kind: 'food', what: '床の食べ物はすぐ拾う・お菓子は犬の届かない棚へ', type: '0円', cost: 0 },
    { t: /ラジエーター|暖房器/, kind: 'guard', what: '暖房器具にヒーターガード（さわれない柵）', type: '安全グッズ', cost: 4000 },
    { t: /角/, kind: 'corner', what: 'コーナーガード（やわらかいクッション）', type: '安全グッズ', cost: 600, per: true },
    { t: /レール|敷居|段差/, kind: 'slope', what: '段差解消スロープを取り付け', type: '介護保険：段差の解消', cost: 15000, ins: 1, only: 'old' },
    { t: /ラグのふち/, kind: 'tape', what: 'ラグのふちを滑り止めテープで固定', type: '安全グッズ', cost: 800 },
    { t: /階段|吹き抜け|ロフト/, kind: 'stairs', old: ['階段の両側に手すり', '介護保険：手すりの取付け', 60000, 1], other: ['ゲート（階段の上下）', '安全グッズ', 9000] },
    { t: /ガラス|プール|戸|窓/, kind: 'lock', old: ['ガラス戸に目印シール＋足元灯', '保険外', 3500], other: ['補助錠（高い位置）＋飛散防止フィルム', '安全グッズ', 3500] },
    { t: /立ち上が|ソファ|ベッド|座面/, kind: 'pole', what: '立ち上がり用の置き型手すり', type: '介護保険：福祉用具（貸与なら月額数百円）', cost: 20000 },
    { t: /すべ|滑|つるつる|ツルツル|床/, kind: 'mat', old: ['滑り止めマット（動線）', '保険外', 4000], other: ['ペット用の滑り止めマット・ワックス', '保険外', 4000] },
    { t: /飾り|小物|誤飲|口に|拾い食い|食べ/, kind: 'up', what: '小物を80cmより高い所へ移す', type: '0円', cost: 0 },
    { t: /縁側/, kind: 'edge', old: ['縁側の出入口に縦手すり', '介護保険：手すりの取付け', 40000, 1], other: ['ゲート（縁側の前）', '安全グッズ', 9000] },
    { t: /こたつの中|ヒーター/, kind: 'heat', what: 'こたつは使う時だけ電源・温度「弱」、入る前に中を確認', type: '0円', cost: 0 },
    { t: /コンセント/, kind: 'outlet', what: 'コンセントカバー（差し込み口をふさぐ）', type: '安全グッズ', cost: 500 },
    { t: /コード|ケーブル|電飾/, kind: 'cord', what: 'コードを壁ぞいへ・コードカバー', type: '0円〜', cost: 500 },
    { t: /倒|ランプ/, kind: 'belt', what: '転倒防止ベルトで固定', type: '安全グッズ', cost: 1500 },
    { t: /暗|夜|照明/, kind: 'light', what: '人感センサーの足元灯', type: '保険外', cost: 3000 },
    { t: /./, kind: 'move', what: '動線から片付ける・配置を変える', type: '0円', cost: 0 },
  ];
  const all = [...P.haz.map(h => ({ id: h.id, who: h.who, p: h.p, txt: h.txt })), ...P.lips.map(L => ({ id: L.id, who: 'old', p: [(L.a[0] + L.b[0]) / 2, 0.05, (L.a[1] + L.b[1]) / 2], txt: L.txt, lip: L }))];
  for (const h of all) { const r = RULES.find(r => r.t.test(h.txt) && (!r.only || r.only === h.who)); const [what, type, cost, ins] = r.what ? [r.what, r.type, r.cost, r.ins] : (h.who === 'old' ? r.old : r.other).map((x, i) => i === 0 && typeof x === 'string' ? x.replace('ゲート（', h.who === 'dog' ? 'ペットゲート（' : 'ベビーゲート（') : x);
    const key = r.kind + (r.per ? '' : ':' + h.id); let f = out[h.who].find(x => x.k === key && r.per) || (r.per ? null : out[h.who].find(x => x.kind === r.kind && x.ps.some(q => Math.hypot(q[0] - h.p[0], q[2] - h.p[2]) < 1.2)));
    const merged = !!f && !r.per;
    if (!f) { f = { k: key, where: h.txt.split('・')[0].replace(/（.*?）/, ''), what, type, cost: 0, ins: ins || 0, ids: [], vis: new THREE.Group(), n: 0, kind: r.kind, ps: [] }; f.vis.visible = false; G.add(f.vis); out[h.who].push(f); }
    const pr = (ins || (r.kind === 'stairs' && h.who === 'old')) ? null : productFor(r.kind, h.who); f.prod = pr; if (pr && r.kind === 'lock' && h.who === 'old') f.prod2 = PRODUCTS.light; /* 介護保険の工事は市販品を出さない（金額が合わなくなる） */
    const c1 = pr && !ins ? pr.price + (f.prod2 ? f.prod2.price : 0) : cost;
    f.ids.push(h.id); f.ps.push(h.p); f.n++; if (r.per) { f.cost = pr ? Math.ceil(f.n / 4) * pr.price : f.n * cost; } else if (!merged) f.cost += c1; if (merged) continue; if (r.per) { f.where = `とがった角 ${f.n}か所`; f.type = pr ? `${type}（4か所で1セット）` : `${type}（1か所 ¥${cost}）`; }
    // 3Dで「直った」ことが見えるように
    const v = f.vis; v.add(ring(h.p));
    const nm = NAME[r.kind] || (r.kind === 'edge' ? (h.who === 'old' ? '縦手すり' : h.who === 'dog' ? 'ペットゲート' : 'ベビーゲート') : r.kind === 'heat' ? '使う時だけ電源' : r.kind === 'outlet' ? 'コンセントカバー' : r.kind === 'stairs' ? (h.who === 'old' ? '手すり' : h.who === 'dog' ? 'ペットゲート' : 'ベビーゲート') : (h.who === 'old' ? '目印シール＋足元灯' : '補助錠＋フィルム'));
    const el = document.createElement('div'); el.className = 'mark ok'; el.textContent = '✓ ' + nm; el.style.display = 'none'; $('#labels').appendChild(el); P.okLab.push({ f, who: h.who, p: [h.p[0], Math.max(0.9, (h.p[1] || 0) + 0.45), h.p[2]], el });
    buildFixModel(v, r.kind, h, R);
  }
  R.cornerFixed = (fx) => out.old.concat(out.baby, out.dog).filter(f => f.k === 'corner').some(f => f.ids.some(id => fx['h:' + id]));
  return out;
}
const JA = { bottle: 'ボトル', cup: 'カップ', 'wine glass': 'グラス', scissors: 'はさみ', knife: 'ナイフ', 'cell phone': 'スマホ', remote: 'リモコン', book: '本', backpack: 'リュック', handbag: 'バッグ', chair: '椅子', couch: 'ソファ', bed: 'ベッド', 'dining table': 'テーブル', toilet: 'トイレ', sink: '洗面台', oven: 'オーブン', microwave: '電子レンジ', refrigerator: '冷蔵庫', tv: 'テレビ', laptop: 'パソコン', 'potted plant': '観葉植物', vase: '花びん', 'teddy bear': 'ぬいぐるみ', umbrella: '傘', suitcase: 'スーツケース' };
$('#photo').onchange = (e) => fromPhotos(e.target.files);
SAMPLE.ready.then(f => { if (f) { const d = document.querySelector('.ck'); if (d) d.outerHTML = '<div class="ck">🤖 あなたのClaudeとつながっています（キー不要）</div>'; } });
{ const k = $('#ckey'); if (k) { k.value = localStorage.getItem(KEY) ? '••••••••（保存済み）' : ''; k.onchange = () => { const v = k.value.trim(); if (v.startsWith('sk-')) { localStorage.setItem(KEY, v); k.value = '••••••••（保存済み）'; } else if (!v) localStorage.removeItem(KEY); }; } }
$('#sitBtn').onclick = () => sitToggle(); $('#viewBtn').onclick = () => setView(!S.third); setView(false);
$('#newPhoto').onclick = () => $('#photo').click();
async function loadRoom(k, pick) { const r = ROOMS[k]; if (!r) return; stopAttract(); $('#intro').classList.remove('off'); $('#gstep').textContent = r.name + 'を組み立て中…'; $('#gbar').style.width = '60%'; await new Promise(q => setTimeout(q, 60));
  for (const f of S.found.values()) f.el.remove(); S.found.clear(); SFX.setFloor && SFX.setFloor(k === 'washitsu' ? 'tatami' : 'wood'); buildPhotoScene(structuredClone(r.spec), null); P.roomName = r.name; document.querySelectorAll('[data-sw]').forEach(b => b.classList.toggle('on', b.dataset.room === k)); $('#gbar').style.width = '100%'; await new Promise(q => setTimeout(q, 300)); $('#intro').classList.add('off'); $('#brand p').textContent = '家族の体で、家を歩く。 — ' + r.name; if (pick) charSelect(r.name, r.pick); }
document.querySelectorAll('[data-room]').forEach(b => b.onclick = () => loadRoom(b.dataset.room, !b.hasAttribute('data-sw')));
// STEP 2：キャラクター選択（三人が部屋の中に並んで、選んだ体が跳ねる）
function charSelect(name, pk) { S.reveal = null; if (pk) { const dx = pk.x - pk.cx, dz = pk.z - pk.cz; celebrate(true, { x: pk.x, z: pk.z, yaw: Math.atan2(dx, dz), dist: 2 }); S.cele.sel = 'old'; S.cele.pick = true; for (const k in S.cele.W) { S.cele.W[k].position.x *= -1; S.cele.face[k] *= -1; } S.camOv = { pos: [pk.cx, pk.cy, pk.cz], tgt: [pk.x, pk.ty, pk.z], fov: pk.fov }; $('#cselRoom').textContent = name; document.body.classList.add('csel'); markC(); return; } const M = P.M; const c0 = (P.spec && P.spec.camera) || {}; let cx = +c0.x || 0, cz = +c0.z || 0; let dx = M.look[0] - cx, dz = M.look[1] - cz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const clear = (d) => { for (let t = 0.6; t < d; t += 0.25) if (!walkable(cx + dx * t, cz + dz * t, 'old')) return false; return true; };
  let best = null; for (const d of [3.0, 2.7, 3.3, 2.4, 2.1, 1.8]) { const x = cx + dx * d, z = cz + dz * d; const ok = [-0.75, -0.4, 0, 0.4, 0.75].every(o => walkable(x - dz * o, z + dx * o, 'old')); if (ok && clear(d - 0.4)) { best = [x, z, d]; break; } }
  if (!best) for (const d of [2.4, 2.1, 1.8, 2.7]) { const x = cx + dx * d, z = cz + dz * d; if ([-0.7, 0, 0.7].every(o => walkable(x - dz * o, z + dx * o, 'old'))) { best = [x, z, d]; break; } }
  if (!best) best = [S.x, S.z, 2]; const yaw = Math.atan2(dx, dz); /* 三人はカメラの方を向く */
  celebrate(true, { x: best[0], z: best[1], yaw, dist: 2.5, camY: 1.0, fov: 52 }); S.cele.sel = 'old'; S.cele.pick = true;
  for (const k in S.cele.W) { S.cele.W[k].position.x *= -1; S.cele.face[k] *= -1; } /* 画面の左から 80歳・赤ちゃん・犬（カードと同じ順） */
  S.camOv = { pos: [cx, 1.3, cz], tgt: [best[0], 0.42, best[1]], fov: 50 };
  $('#cselRoom').textContent = name; document.body.classList.add('csel'); markC(); }
function markC() { $('#homeBtn').onclick = () => { if (S.cele) celebrate(false); document.body.classList.remove('csel'); S.sit = null; S.route = null; S.done = true; S.pause = 0; S.peek = false; $('#toast').className = ''; $('#gbar').style.width = '0%'; $('#gstep').textContent = ''; $('#intro').classList.remove('off'); };
document.querySelectorAll('#csel [data-c]').forEach(b => b.classList.toggle('on', S.cele && b.dataset.c === S.cele.sel)); }
document.querySelectorAll('#csel [data-c]').forEach(b => { b.onclick = () => { if (!S.cele) return; S.cele.sel = b.dataset.c; S.cele.selT = S.t; SFX.click && SFX.click(); markC(); }; b.ondblclick = () => $('#cgo').click(); });
$('#cgo').onclick = () => { const k = (S.cele && S.cele.sel) || 'old'; celebrate(false); document.body.classList.remove('csel'); S.peek = false; setBody(k); startRoute(photoRoute()); S.pause = 0; S.done = true; toast('▶ 「部屋を歩く」で自動で歩きます', 'W/S・↑↓ で前後、←→ で向きを変える・自分で歩けます'); };
$('#sampleRoom').onclick = () => { P.on = false; for (const f of S.found.values()) f.el.remove(); S.found.clear(); setBody(S.body); startRoute(ROUTES[S.body][0]); $('#brand p').textContent = '家族の体で、家を歩く。 — 動画2本から3D化した 1K（約25㎡）'; };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); fromPhotos(e.dataTransfer.files); });

setBody('old'); setNight(false); renderReport();
// 最初の画面の後ろで、サンプルの部屋をおばあちゃん→赤ちゃん→オボクが順に歩く（ぼかして表示）
function celebrate(on, o = {}) { /* 動画用：三人そろって喜ぶ（UIなし） */
  if (!on) { if (!S.cele) return; for (const k in S.cele.W) { const w = S.cele.W[k]; AV.root.add(AV.A[k].g); w.removeFromParent(); } AV.root.rotation.set(0, 0, 0); S.cele = null; S.camOv = null; S.pause = 0; AV.set(S.body); return; }
  if (S.cele) celebrate(false); S.sit = null; S.route = null; S.done = true; S.pause = 1e9;
  const x = o.x ?? S.x, z = o.z ?? S.z, yaw = o.yaw ?? S.yaw; const W = {}; const X = { old: -0.62, baby: 0.08, dog: 0.62 }, Z = { old: 0, baby: 0.18, dog: 0.12 };
  const face = { old: -0.25, baby: 0, dog: 0.35 };
  for (const k of ['old', 'baby', 'dog']) { const w = new THREE.Group(); w.position.set(X[k], 0, Z[k]); w.add(AV.A[k].g); AV.root.add(w); W[k] = w; }
  S.cele = { x, z, yaw, W, face }; const fx = -Math.sin(yaw), fz = -Math.cos(yaw), d = o.dist ?? 2.5;
  S.camOv = { pos: [x + fx * d, o.camY ?? 1.05, z + fz * d], tgt: [x, 0.5, z], fov: o.fov ?? 50 }; S.peek = true; return S.camOv; }
function stopAttract() { if (!S.attract) return; S.attract = false; S.camOv = null; document.body.classList.remove('attract'); for (const f of S.found.values()) f.el.remove(); S.found.clear(); setBody('old'); }
try { S.attract = true; document.body.classList.add('attract'); buildPhotoScene(structuredClone(NORDIC), null); S.reveal = null; } catch (e) { S.attract = false; console.warn(e); }
frame();
window.__e = { celebrate, loadRoom, SFX, sitToggle, seats, COND, applyConds, hidL: () => hid.map(o => o.userData.item || o.type), AV, cam, AI, buildPhotoScene, P, fromPhotos, S, startRoute, setBody, setNight, H, sel, ROUTES, apply: () => $('#apply').click(), openPlan: () => $('#fixBtn').click() };
