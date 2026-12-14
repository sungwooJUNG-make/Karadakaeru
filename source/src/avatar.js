// 3人称視点のアバター（80歳のおばあちゃん・ハイハイの赤ちゃん・犬のオボク）
// すべてコードで作ったモデル。外部ファイルなし。モデルは -Z を向き、足元が原点。
import * as THREE from 'three';

// ───────── 共通の道具 ─────────
const std = (color, roughness = 0.75, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const SPH = new THREE.SphereGeometry(1, 32, 22), SPH_LO = new THREE.SphereGeometry(1, 14, 10);
function add(parent, geo, mat, p = [0, 0, 0], s, r) {
  const m = new THREE.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]);
  if (s !== undefined) { if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]); }
  if (r) m.rotation.set(r[0], r[1], r[2]);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const ball = (parent, mat, p, s, r) => add(parent, SPH, mat, p, s, r);
const piv = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const arcG = (R, tube, a) => new THREE.TorusGeometry(R, tube, 8, 24, a);
// 下向きにのびる手足（上の半径 r0・下の半径 r1・長さ len）。関節は球でなめらかに
function limb(parent, mat, r0, r1, len, cap0 = true, cap1 = true) {
  add(parent, new THREE.CylinderGeometry(r0, r1, len, 20, 1, true), mat, [0, -len / 2, 0]);
  if (cap0) ball(parent, mat, [0, 0, 0], r0); if (cap1) ball(parent, mat, [0, -len, 0], r1);
}
function tex(w, h, draw, rx = 1, ry = 1, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 顔のパーツ（∧形の目・口など）用の弧。center 角度 c（ラジアン、+Y が π/2）を中心に a の長さ
function arc(parent, mat, R, tube, a, c, p) { return add(parent, arcG(R, tube, a), mat, p, undefined, [0, 0, c - a / 2]); }

// ───────── なめらかな立体（SDF のスムーズ結合 → サーフェスネットでメッシュ化） ─────────
// 楕円体 {c,r,rot?} とカプセル {a,b,ra,rb} を粘土のようにつなげて 1 枚の曲面にする。くぼみの陰（AO）は頂点色に焼く
function makeSdf(prims, kDef) {
  const ps = prims.map((p) => { const q = { ...p }; if (p.rot) { q.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)).invert().elements; } if (p.a) { q.d = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]]; q.dd = q.d[0] ** 2 + q.d[1] ** 2 + q.d[2] ** 2 || 1e-9; } else { if (typeof p.r === 'number') q.r = [p.r, p.r, p.r]; q.R = Math.max(q.r[0], q.r[1], q.r[2]); } return q; });
  return (x, y, z) => { let d = 1e9;
    for (const p of ps) { let v;
      if (p.a) { const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2]; const h = clamp((px * p.d[0] + py * p.d[1] + pz * p.d[2]) / p.dd, 0, 1); v = Math.hypot(px - p.d[0] * h, py - p.d[1] * h, pz - p.d[2] * h) - (p.ra + (p.rb - p.ra) * h); }
      else { let px = x - p.c[0], py = y - p.c[1], pz = z - p.c[2]; const bd = Math.hypot(px, py, pz) - p.R, kk = p.k ?? kDef; if (p.sub ? bd > kk + Math.max(0, -d) : (d < 1e8 && bd > d + kk)) continue; if (p.m) { const m = p.m, X = m[0] * px + m[4] * py + m[8] * pz, Y = m[1] * px + m[5] * py + m[9] * pz, Z = m[2] * px + m[6] * py + m[10] * pz; px = X; py = Y; pz = Z; }
        const r = p.r, k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]), k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2])); v = k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; }
      const k = p.k ?? kDef;
      if (p.sub) { const h = Math.max(k - Math.abs(-v - d), 0) / k; d = Math.max(d, -v) + h * h * k / 4; }
      else if (d > 1e8) d = v; else { const h = Math.max(k - Math.abs(v - d), 0) / k; d = Math.min(d, v) - h * h * k / 4; } }
    return d; };
}
const PC = new THREE.Color(), BC = new THREE.Color();
const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function blob(parent, mat, prims, o = {}) {
  const k = o.k ?? 0.02, res = o.res ?? 0.006, sdf = makeSdf(prims, k), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of prims) { if (p.sub) continue; const pts = p.a ? [[p.a, Math.max(p.ra, p.rb)], [p.b, Math.max(p.ra, p.rb)]] : [[p.c, typeof p.r === 'number' ? p.r : Math.max(...p.r)]]; for (const [c, r] of pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] - r); hi[i] = Math.max(hi[i], c[i] + r); } }
  for (let i = 0; i < 3; i++) { lo[i] -= k * 0.5 + res * 2; hi[i] += k * 0.5 + res * 2; }
  const nx = Math.ceil((hi[0] - lo[0]) / res) + 1, ny = Math.ceil((hi[1] - lo[1]) / res) + 1, nz = Math.ceil((hi[2] - lo[2]) / res) + 1, V = new Float32Array(nx * ny * nz), I = (i, j, l) => i + nx * (j + ny * l);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[I(i, j, l)] = sdf(lo[0] + i * res, lo[1] + j * res, lo[2] + l * res);
  const cx = nx - 1, cy = ny - 1, C = new Int32Array(cx * cy * (nz - 1)).fill(-1), CI = (i, j, l) => i + cx * (j + cy * l), pos = [], cv = new Float32Array(8);
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let neg = 0; for (let c = 0; c < 8; c++) { cv[c] = V[I(i + (c & 1), j + (c >> 1 & 1), l + (c >> 2 & 1))]; if (cv[c] < 0) neg++; } if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of EDG) { const va = cv[a], vb = cv[b]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; n++; }
    C[CI(i, j, l)] = pos.length / 3; pos.push(lo[0] + (i + sx / n) * res, lo[1] + (j + sy / n) * res, lo[2] + (l + sz / n) * res); }
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), e = res * 0.5, tint = new THREE.Color(o.aoTint ?? 0x8a6f66), aoMin = o.aoMin ?? 0.3;
  for (let i = 0; i < nv; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e); const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; nor[i * 3] = gx; nor[i * 3 + 1] = gy; nor[i * 3 + 2] = gz;
    const ao = clamp(aoMin + (1 - aoMin) * (0.5 * sdf(x + gx * 0.015, y + gy * 0.015, z + gz * 0.015) / 0.015 + 0.5 * sdf(x + gx * 0.045, y + gy * 0.045, z + gz * 0.045) / 0.045), aoMin, 1), a2 = ao * ao * (3 - 2 * ao);
    col[i * 3] = tint.r + (1 - tint.r) * a2; col[i * 3 + 1] = tint.g + (1 - tint.g) * a2; col[i * 3 + 2] = tint.b + (1 - tint.b) * a2;
    if (o.paint) { const w = o.paint(x, y, z); if (w > 0) { const pc = PC.set(o.paintCol), bc = BC.copy(mat.color); col[i * 3] *= 1 + (pc.r / bc.r - 1) * w; col[i * 3 + 1] *= 1 + (pc.g / bc.g - 1) * w; col[i * 3 + 2] *= 1 + (pc.b / bc.b - 1) * w; } } }
  const idx = []; const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const v0 = V[I(i, j, l)];
    if ((v0 < 0) !== (V[I(i + 1, j, l)] < 0)) quad(C[CI(i, j - 1, l - 1)], C[CI(i, j, l - 1)], C[CI(i, j, l)], C[CI(i, j - 1, l)], v0 >= 0);
    if ((v0 < 0) !== (V[I(i, j + 1, l)] < 0)) quad(C[CI(i - 1, j, l - 1)], C[CI(i, j, l - 1)], C[CI(i, j, l)], C[CI(i - 1, j, l)], v0 < 0);
    if ((v0 < 0) !== (V[I(i, j, l + 1)] < 0)) quad(C[CI(i - 1, j - 1, l)], C[CI(i, j - 1, l)], C[CI(i, j, l)], C[CI(i - 1, j, l)], v0 >= 0); }
  const P = pos, N = Array.from(nor), CO = Array.from(col), uv = [];
  if (o.uv) { for (let i = 0; i < nv; i++) uv.push(Math.atan2(P[i * 3], P[i * 3 + 2]) / (Math.PI * 2) + 0.5, P[i * 3 + 1] * o.uv);   // 円筒 UV（つなぎ目は正面 -Z）
    for (let t = 0; t < idx.length; t += 3) { const u = [uv[idx[t] * 2], uv[idx[t + 1] * 2], uv[idx[t + 2] * 2]]; if (Math.max(...u) - Math.min(...u) < 0.5) continue;
      for (let q = 0; q < 3; q++) if (u[q] < 0.5) { const s = idx[t + q]; idx[t + q] = P.length / 3; P.push(P[s * 3], P[s * 3 + 1], P[s * 3 + 2]); N.push(N[s * 3], N[s * 3 + 1], N[s * 3 + 2]); CO.push(CO[s * 3], CO[s * 3 + 1], CO[s * 3 + 2]); uv.push(uv[s * 2] + 1, uv[s * 2 + 1]); } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3)); if (o.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = mat.clone(); m.vertexColors = true; const mesh = add(parent, geo, m); mesh.userData.sdf = sdf; return mesh;
}
// 立体の正面（-Z 側）の表面の z を求める。顔のパーツを表面にぴったり置くため
const surfZ = (sdf, x, y) => { let z = -0.4; for (let i = 0; i < 80; i++) { const d = sdf(x, y, z); if (d < 0.0002) break; z += d * 0.85; } return z; };
// やわらかい肌・布：sheen で輪郭にうっすら光がまわる
const soft = (color, roughness, sheenColor, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(sheenColor), ...o });

// ───────── 顔の部品（目・くちびる・まゆ） ─────────
// 目：白目＋虹彩（放射状のすじ・瞳孔・ふちの濃い輪）＋ハイライト。上まぶたは動いて、まばたきする
const IRT = {};
function irisTex(col) {
  if (IRT[col]) return IRT[col]; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, c3 = new THREE.Color(col);
  return IRT[col] = tex(256, 64, (c, w, h) => { c.fillStyle = '#' + c3.getHexString(); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const l = rnd() > 0.5; c.fillStyle = l ? `rgba(255,225,180,${0.08 + rnd() * 0.2})` : `rgba(20,8,0,${0.1 + rnd() * 0.25})`; c.fillRect(rnd() * w, h * (0.3 + rnd() * 0.15), 1 + rnd() * 2.5, h * 0.7); }
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#040202'); g.addColorStop(0.36, '#040202'); g.addColorStop(0.44, 'rgba(60,30,10,0)'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(8,4,2,.9)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
}
// デフォルメ用の虹彩：すじは入れず、下半分がほんのり明るい大きな黒目
function cuteIris(col) { const k = 'c' + col; if (IRT[k]) return IRT[k]; const c3 = new THREE.Color(col), l = c3.clone().lerp(new THREE.Color(0x9a6a48), 0.55);
  return IRT[k] = tex(64, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050303'); g.addColorStop(0.5, '#050303'); g.addColorStop(0.62, '#' + c3.getHexString()); g.addColorStop(0.86, '#' + l.getHexString()); g.addColorStop(0.95, '#' + c3.getHexString()); g.addColorStop(1, '#070404'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); }
function makeEye(parent, c, R, o) {
  const e = piv(parent, c[0], c[1], c[2]), gz = piv(e, 0, 0, 0), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  add(gz, SPH, new THREE.MeshPhysicalMaterial({ color: o.sclera ?? 0xf3ede6, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }), [0, 0, 0], R).castShadow = false;
  add(gz, new THREE.SphereGeometry(R * 1.012, 40, 10, 0, Math.PI * 2, 0, o.iris), new THREE.MeshPhysicalMaterial({ map: o.cute ? cuteIris(o.color) : irisTex(o.color), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }), [0, 0, 0], undefined, [-Math.PI / 2, 0, 0]).castShadow = false;
  const hl = o.cute ? 1.75 : 1; add(e, SPH_LO, white, [R * 0.3, R * 0.36, -R * 0.96], R * 0.13 * hl).castShadow = false; add(e, SPH_LO, white, [-R * 0.26, -R * 0.24, -R * 1.0], R * 0.055 * hl).castShadow = false;
  const capG = (a) => new THREE.SphereGeometry(R * 1.1, 32, 10, 0, Math.PI * 2, 0, a), UC = o.upCap ?? 1.08, LC = o.loCap ?? 0.95;
  const up = piv(e, 0, 0, 0); add(up, capG(UC), o.lid); add(up, new THREE.TorusGeometry(R * 1.1 * Math.sin(UC), R * (o.lash ?? 0.055), 6, 48), o.lashMat, [0, R * 1.1 * Math.cos(UC), 0], undefined, [Math.PI / 2, 0, 0]);
  const lo = piv(e, 0, 0, 0); add(lo, capG(LC), o.lid); lo.rotation.x = Math.PI + (o.loTilt ?? 0.3);
  const rest = o.rest ?? 0.3; up.rotation.x = -rest;
  return { e, look(rx, ry) { gz.rotation.set(rx, ry, 0); }, blink(b) { up.rotation.x = -(rest + (1.05 - rest) * b); } };
}
// まばたきのタイミング（ときどき二度まばたき）
const blinkAt = (t, off = 0) => { const p = (t + off) % 4.3; return p < 0.16 ? Math.sin(Math.PI * p / 0.16) : (p > 0.42 && p < 0.56 && Math.floor((t + off) / 4.3) % 3 === 0) ? Math.sin(Math.PI * (p - 0.42) / 0.14) : 0; };
// くちびる：上くちびる（山が二つ）と下くちびるを顔の丸みに沿わせて作る
function lips(head, hz, mat, My, w, th, smile, tint) {
  const P = [], y = (x, d) => My + d + smile * x * x / w;
  for (const u of [-1, -0.5, 0, 0.5, 1]) { const x = u * w * 0.7, yy = y(x, th * 0.75) - (u === 0 ? th * 0.18 : 0); P.push({ c: [x, yy, hz(x, yy) + th * 0.35], r: [w * 0.34, th * 0.8, th * 1.25] }); }
  for (const u of [-0.75, 0, 0.75]) { const x = u * w * 0.62, yy = y(x, -th * 1.0); P.push({ c: [x, yy, hz(x, yy) + th * 0.45], r: [w * 0.42, th, th * 1.35] }); }
  for (const s of [-1, 1]) { const x = s * w * 1.02, yy = y(x, th * 0.3); P.push({ c: [x, yy, hz(x, yy) + th * 0.4], r: [w * 0.2, th * 0.55, th * 0.7] }); }
  for (let i = -4; i < 4; i++) { const x0 = i * w / 4, x1 = (i + 1) * w / 4, y0 = y(x0, 0), y1 = y(x1, 0); P.push({ a: [x0, y0, hz(x0, y0) - th * 0.75], b: [x1, y1, hz(x1, y1) - th * 0.75], ra: th * 0.3, rb: th * 0.3, sub: 1, k: th * 0.35 }); }
  return blob(head, mat, P, { k: th * 0.9, res: Math.max(0.0012, th * 0.36), aoTint: tint, aoMin: 0.15 });
}
// まゆ：毛の束を弧に並べる
function brow(head, hz, mat, s, x0, x1, y0, arch, r, tint) {
  const P = []; let px, py; for (let i = 0; i <= 6; i++) { const u = i / 6, x = s * (x0 + (x1 - x0) * u), y = y0 + arch * Math.sin(Math.PI * Math.min(1, u * 1.25)) - u * arch * 0.6; if (i) P.push({ a: [px, py, hz(px, py) - r * 0.2], b: [x, y, hz(x, y) - r * 0.2], ra: r * (1 - (u - 1 / 6) * 0.55), rb: r * (1 - u * 0.55) }); px = x; py = y; }
  return blob(head, mat, P, { k: r * 0.8, res: Math.max(0.0012, r * 0.42), aoTint: tint, aoMin: 0.5 });
}

// 服の柄：小さなハートを表面に沿って散らす（ゆがまないよう 1 個ずつ面の向きに合わせる）
const HEART = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.95, 0.1, -0.5, 0.8, 0, 0.3); s.bezierCurveTo(0.5, 0.8, 0.95, 0.1, 0, -0.5); return new THREE.ShapeGeometry(s, 6).toNonIndexed().attributes.position; })();
const HCOL = [0xf59ab8, 0x8fd3e6, 0xf5d06a, 0xaede98, 0xf5ad8a].map((c) => new THREE.Color(c));
function hearts(parent, pts, size = 0.012) {
  const P = [], N = [], C = [], q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(), v = new THREE.Vector3();
  pts.forEach((pt, i) => { n.set(...pt.n).normalize(); q.setFromUnitVectors(Z, n).multiply(q2.setFromAxisAngle(Z, (i * 2.399) % 6.283)); const c = HCOL[i % HCOL.length];
    for (let j = 0; j < HEART.count; j++) { v.fromBufferAttribute(HEART, j).multiplyScalar(size).applyQuaternion(q); P.push(v.x + pt.p[0] + n.x * 0.0009, v.y + pt.p[1] + n.y * 0.0009, v.z + pt.p[2] + n.z * 0.0009); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  add(parent, geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })).castShadow = false;
}
// 立体の表面に、たがいに minD 以上はなれた点を n 個とる
function onBlob(sdf, c, n, minD, seed = 3) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [], e = 0.002;
  for (let t = 0; t < n * 40 && out.length < n; t++) { const u = rnd() * 2 - 1, th = rnd() * 6.283, q = Math.sqrt(1 - u * u), d = [q * Math.cos(th), u, q * Math.sin(th)]; let p = [c[0] + d[0] * 0.5, c[1] + d[1] * 0.5, c[2] + d[2] * 0.5];
    for (let i = 0; i < 80; i++) { const ds = sdf(p[0], p[1], p[2]); if (ds < 0.0002) break; p = [p[0] - d[0] * ds * 0.85, p[1] - d[1] * ds * 0.85, p[2] - d[2] * ds * 0.85]; }
    if (out.some((o) => Math.hypot(o.p[0] - p[0], o.p[1] - p[1], o.p[2] - p[2]) < minD)) continue;
    out.push({ p, n: [sdf(p[0] + e, p[1], p[2]) - sdf(p[0] - e, p[1], p[2]), sdf(p[0], p[1] + e, p[2]) - sdf(p[0], p[1] - e, p[2]), sdf(p[0], p[1], p[2] + e) - sdf(p[0], p[1], p[2] - e)] }); }
  return out;
}
// 下向きの手足（limb と同じ形）の表面の点
const onLimb = (r0, r1, len, n, seed) => { const out = []; for (let i = 0; i < n; i++) { const th = seed + i * 2.399, u = (i + 0.5) / n, r = r0 + (r1 - r0) * u; out.push({ p: [Math.cos(th) * r, -u * len, Math.sin(th) * r], n: [Math.cos(th), 0, Math.sin(th)] }); } return out; };
// リボン
function bow(parent, mat, p, sc, r) { const b = piv(parent, p[0], p[1], p[2]); b.scale.setScalar(sc); if (r) b.rotation.set(...r);
  blob(b, mat, [{ c: [-0.6, 0, 0], r: [0.6, 0.38, 0.16], rot: [0, 0, 0.25] }, { c: [0.6, 0, 0], r: [0.6, 0.38, 0.16], rot: [0, 0, -0.25] }, { c: [0, 0, -0.05], r: [0.2, 0.24, 0.2] }, { a: [-0.1, -0.2, 0], b: [-0.35, -0.9, 0], ra: 0.13, rb: 0.1 }, { a: [0.1, -0.2, 0], b: [0.35, -0.9, 0], ra: 0.13, rb: 0.1 },
    { c: [-0.75, 0, -0.16], r: [0.3, 0.2, 0.12], sub: 1, k: 0.08 }, { c: [0.75, 0, -0.16], r: [0.3, 0.2, 0.12], sub: 1, k: 0.08 }], { k: 0.12, res: 0.06, aoTint: 0xb0506e, aoMin: 0.3 }); return b; }

// ───────── おばあちゃん ─────────
// 銀髪のパーマとおだんご・丸めがね・ニットのカーディガン・プリーツスカート・室内スリッパ・杖。
// 杖を持つ右腕は IK で毎フレーム解く（円背でも杖先が床につく）
function grandma() {
  const g = new THREE.Group();
  const knit = tex(32, 32, (c) => { c.fillStyle = '#d9d9d9'; c.fillRect(0, 0, 32, 32); c.lineCap = 'round'; c.lineWidth = 5;
    for (const [oy, col] of [[0, '#ffffff'], [16, '#f4f4f4']]) for (const ox of [0, 16]) { c.strokeStyle = col; c.beginPath(); c.moveTo(ox + 2, oy + 2); c.lineTo(ox + 8, oy + 13); c.lineTo(ox + 14, oy + 2); c.stroke(); }
    c.strokeStyle = 'rgba(90,90,90,.55)'; c.lineWidth = 1.5; for (const ox of [0, 16]) { c.beginPath(); c.moveTo(ox, 0); c.lineTo(ox, 32); c.stroke(); } }, 28, 1);
  const knitArm = knit.clone(); knitArm.repeat.set(10, 7); knitArm.needsUpdate = true;
  const skin = soft(0xf3cfb3, 0.58, 0xff9a80), skinD = std(0xd9a487, 0.7), hairM = soft(0xe9e7e4, 0.7, 0xffffff), hair2 = std(0xcfccc8, 0.85);
  const card = soft(0xb0647c, 0.9, 0xf0b0c0, { map: knit, bumpMap: knit, bumpScale: 0.6 }), cardArm = soft(0xb0647c, 0.9, 0xf0b0c0, { map: knitArm, bumpMap: knitArm, bumpScale: 0.6 }), rib = std(0x94506a, 0.95);
  const blouse = soft(0xf6efe2, 0.8, 0xffffff), skirtM = soft(0x474d68, 0.85, 0x8f98c4, { side: THREE.DoubleSide }), sock = soft(0xdcc0a4, 0.8, 0xffe6d0), slip = soft(0xd49aa0, 0.95, 0xffd6da), fluff = std(0xf7f1ea, 1), sole = std(0x8b6a58, 0.9);
  const wood = std(0x6e4023, 0.32), gold = std(0xc49a55, 0.3, { metalness: 0.7 }), rubber = std(0x2b2928, 0.9), dark = std(0x4a332b, 0.5), lip = std(0xb86060, 0.6);
  const blush = std(0xee9d8f, 0.8, { transparent: true, opacity: 0.5 });

  // 脚（股→ひざ→足）とスリッパ
  const legs = [], knees = [];
  for (const s of [-1, 1]) { const hip = piv(g, s * 0.075, 0.74, 0); add(hip, new THREE.CylinderGeometry(0.055, 0.048, 0.32, 14), sock, [0, -0.16, 0]);
    const kn = piv(hip, 0, -0.32, 0); ball(kn, sock, [0, 0, 0], 0.048); add(kn, new THREE.CylinderGeometry(0.046, 0.034, 0.34, 18), sock, [0, -0.17, 0]); ball(kn, sock, [0, -0.355, 0.005], [0.036, 0.03, 0.045]);
    ball(kn, sole, [0, -0.402, -0.035], [0.05, 0.014, 0.108]); ball(kn, slip, [0, -0.375, -0.078], [0.052, 0.036, 0.066]);
    add(kn, new THREE.TorusGeometry(0.04, 0.013, 8, 20), fluff, [0, -0.362, -0.036], [1.15, 1, 1], [1.15, 0, 0]);
    legs.push(hip); knees.push(kn); }
  // プリーツスカート（ひだはすそに向かって深くなる）。座るときは腰から前へ倒して太ももにかける
  const skirtP = piv(g, 0, 0.74, 0);
  { const N = 96, R = 16, pos = [], idx = []; const prof = (t) => 0.15 + 0.026 * Math.min(1, t / 0.11) + 0.062 * Math.max(0, t - 0.11) / 0.89;
    for (let j = 0; j <= R; j++) { const t = j / R, y = 0.8 - t * 0.49; for (let i = 0; i < N; i++) { const th = i / N * Math.PI * 2, r = prof(t) * (1 + 0.05 * t * Math.sin(th * 16)); pos.push(Math.cos(th) * r, y, Math.sin(th) * r * 0.86); } }
    for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); add(skirtP, geo, skirtM, [0, -0.74, 0]); }

  ball(g, skirtM, [0, 0.772, 0], [0.166, 0.075, 0.142]);   // 腰（上体を倒してもすき間が見えない）
  // 上半身（円背のときはここを前に倒す）：胴・肩・背中の丸みを 1 枚の曲面に
  const torso = piv(g, 0, 0.8, 0);
  const tb = blob(torso, card, [{ a: [0, -0.045, 0], b: [0, 0.2, 0], ra: 0.178, rb: 0.166 }, { c: [0, 0.3, 0], r: [0.16, 0.1, 0.14] }, { c: [0, 0.29, 0.06], r: [0.12, 0.1, 0.09] },
    { c: [-0.148, 0.345, 0], r: 0.06 }, { c: [0.148, 0.345, 0], r: 0.06 }, { a: [0, 0.36, 0], b: [0, 0.435, -0.005], ra: 0.075, rb: 0.052 }, { c: [0, -0.37, 0], r: [0.5, 0.3, 0.5], sub: 1, k: 0.012 }], { k: 0.045, res: 0.008, uv: 28, aoTint: 0x6a3248, aoMin: 0.35 });
  tb.scale.z = 0.86; tb.position.z = -0.008; const tz = (y) => surfZ(tb.userData.sdf, 0, y) * 0.86 - 0.008;
  add(torso, new THREE.TorusGeometry(0.176, 0.013, 10, 40), rib, [0, -0.058, -0.008], [1, 0.86, 1.4], [Math.PI / 2, 0, 0]);       // すそのリブ
  for (let i = 0; i < 12; i++) { const y = -0.04 + i * 0.035, z0 = tz(y), z1 = tz(y + 0.035); add(torso, new THREE.BoxGeometry(0.03, 0.04, 0.005), rib, [0, y + 0.0175, (z0 + z1) / 2 - 0.0005], undefined, [Math.atan2(z1 - z0, 0.035), 0, 0]); } // 前立て
  for (const y of [0.03, 0.105, 0.18, 0.255]) ball(torso, gold, [0, y, tz(y) - 0.004], [0.011, 0.011, 0.005], [Math.atan2(tz(y + 0.02) - tz(y - 0.02), 0.04), 0, 0]);  // ボタン
  ball(torso, blouse, [0, 0.39, tz(0.39) + 0.012], [0.05, 0.05, 0.03]);                                                // ブラウスの胸元
  for (const s of [-1, 1]) ball(torso, blouse, [s * 0.04, 0.42, tz(0.42) - 0.004], [0.042, 0.016, 0.03], [0.5, 0, s * -0.55]);   // えり
  add(torso, new THREE.TorusGeometry(0.056, 0.013, 8, 28), rib, [0, 0.432, 0.0], [1, 1.05, 1], [Math.PI / 2 - 0.2, 0, 0]);  // えりぐりのリブ

  // 首と頭（頭・ほほ・あご・鼻・耳はひとつながり）
  const neck = piv(torso, 0, 0.43, 0); add(neck, new THREE.CylinderGeometry(0.04, 0.046, 0.09, 16), skin, [0, 0.03, 0]);
  const head = piv(neck, 0, 0.175, -0.012); head.scale.setScalar(1.16); const HR = [0.107, 0.117, 0.11];
  // 顔の土台：頭・ほほ・あご・まゆの骨・鼻筋・鼻先・小鼻・耳・目の下のふくらみ
  const ER = 0.0165, EX = 0.041, EY = 0.007;
  const base = [{ c: [0, 0, 0], r: HR }, { c: [0, -0.055, -0.02], r: [0.078, 0.058, 0.073] }, { c: [-0.05, -0.026, -0.056], r: [0.034, 0.03, 0.031] }, { c: [0.05, -0.026, -0.056], r: [0.034, 0.03, 0.031] },
    { c: [0, -0.088, -0.062], r: [0.03, 0.022, 0.028] }, { c: [-0.04, 0.03, -0.086], r: [0.03, 0.012, 0.016] }, { c: [0.04, 0.03, -0.086], r: [0.03, 0.012, 0.016] }, { c: [0, -0.054, -0.086], r: [0.034, 0.022, 0.02] },
    { a: [0, 0.024, -0.099], b: [0, -0.016, -0.119], ra: 0.0085, rb: 0.0112, k: 0.012 }, { c: [0, -0.021, -0.121], r: [0.0128, 0.0105, 0.012], k: 0.008 }, { c: [-0.0125, -0.026, -0.109], r: [0.009, 0.0075, 0.0095], k: 0.006 }, { c: [0.0125, -0.026, -0.109], r: [0.009, 0.0075, 0.0095], k: 0.006 },
    { c: [-0.108, -0.004, 0.012], r: [0.012, 0.027, 0.02], k: 0.008 }, { c: [0.108, -0.004, 0.012], r: [0.012, 0.027, 0.02], k: 0.008 }, { c: [-0.04, -0.017, -0.093], r: [0.02, 0.008, 0.01], k: 0.012 }, { c: [0.04, -0.017, -0.093], r: [0.02, 0.008, 0.01], k: 0.012 }];
  const pre = makeSdf(base, 0.026), pz = (x, y) => surfZ(pre, x, y), EZ = pz(EX, EY) + ER * 0.82;
  // しわ・くぼみ：鼻の穴、目のくぼみ、耳の内側、ほうれい線、口角、おでこ、目じり
  const groove = (pts, r, k) => { for (let i = 1; i < pts.length; i++) base.push({ a: [pts[i - 1][0], pts[i - 1][1], pz(pts[i - 1][0], pts[i - 1][1]) - r * 0.2], b: [pts[i][0], pts[i][1], pz(pts[i][0], pts[i][1]) - r * 0.2], ra: r, rb: r, sub: 1, k }); };
  for (const s of [-1, 1]) { base.push({ c: [s * 0.0072, -0.0325, -0.1135], r: [0.0042, 0.003, 0.005], sub: 1, k: 0.003 }, { c: [s * EX, EY, EZ], r: ER * 1.13, sub: 1, k: 0.007 }, { c: [s * 0.1195, -0.002, 0.009], r: [0.0062, 0.016, 0.0105], sub: 1, k: 0.004 });
    groove([[s * 0.019, -0.028], [s * 0.028, -0.039], [s * 0.035, -0.052]], 0.0016, 0.011);
    for (const dy of [0.012, 0.002, -0.008]) groove([[s * 0.063, EY + dy * 0.3], [s * 0.076, EY + dy]], 0.0016, 0.004); }
  for (const [y, w] of [[0.056, 0.05], [0.07, 0.044], [0.083, 0.03]]) groove([-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => [u * w, y - u * u * 0.004]), 0.0015, 0.007);
  const hb = blob(head, skin, base, { k: 0.026, res: 0.004, aoTint: 0xb86a54, aoMin: 0.45,
    paint: (x, y, z) => Math.max(Math.exp(-(((Math.abs(x) - 0.056) / 0.026) ** 2 + ((y + 0.03) / 0.022) ** 2)) * (z < 0 ? 0.36 : 0), Math.exp(-((x / 0.014) ** 2 + ((y + 0.022) / 0.012) ** 2)) * (z < -0.09 ? 0.35 : 0), Math.abs(x) > 0.1 ? 0.35 : 0), paintCol: 0xf08f80 });
  const hz = (x, y) => surfZ(hb.userData.sdf, x, y);
  const lidM = skin.clone(); lidM.color.set(0xeec4a8); const lashM = std(0x5a4a44, 0.6), eyes = [];
  for (const s of [-1, 1]) {
    const E = makeEye(head, [s * EX, EY, EZ], ER, { color: 0x5c3d26, iris: 0.72, lid: lidM, lashMat: lashM, rest: 0.14, loTilt: 0.3, lash: 0.045 }); E.e.rotation.z = s * -0.24; eyes.push(E);
    brow(head, hz, hair2, s, 0.02, 0.066, 0.038, 0.0045, 0.0032, 0x77757a);
    ball(head, std(0xfaf6ee, 0.25), [s * 0.112, -0.034, 0.012], 0.0065);                                                // 真珠
    const gz = hz(s * 0.042, 0.03) - 0.013; add(head, new THREE.TorusGeometry(0.031, 0.003, 8, 32), gold, [s * 0.042, 0.003, gz]);   // 丸めがね
    add(head, new THREE.CircleGeometry(0.03, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), [s * 0.042, 0.003, gz]).castShadow = false;
    add(head, new THREE.CylinderGeometry(0.0022, 0.0022, 0.125, 6), gold, [s * 0.09, 0.006, gz + 0.058], undefined, [Math.PI / 2, 0, s * 0.27]); }
  add(head, arcG(0.012, 0.003, Math.PI), gold, [0, 0.002, hz(0.042, 0.03) - 0.013]);                                    // ブリッジ
  lips(head, hz, soft(0xc98780, 0.55, 0xffb8b0), -0.057, 0.0185, 0.003, 0.2, 0x7a3a38);
  // 髪：キャップ＋パーマのカール＋おだんごを粘土のようにひとかたまりに
  { const HC = [0, 0.024, 0.022], HS = [0.116, 0.113, 0.118], hp = [{ c: HC, r: HS }]; const NC = 120;
    for (let i = 0; i < NC; i++) { const y = 1 - (i + 0.5) / NC * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996; const d = [Math.cos(th) * rr, y, Math.sin(th) * rr];
      if ((d[1] < -0.62 && d[2] < 0.25) || d[1] < -0.93 || (d[2] < -0.42 && d[1] < 0.6) || (d[2] < -0.75)) continue;
      hp.push({ c: [HC[0] + d[0] * HS[0] * 0.96, HC[1] + d[1] * HS[1] * 0.96, HC[2] + d[2] * HS[2] * 0.96], r: 0.026 + ((i * 7) % 5) * 0.0022 }); }
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3, x = Math.sin(a) * 0.1; hp.push({ c: [x, 0.082 - Math.abs(a) * 0.035, hz(Math.sin(a) * 0.085, 0.075) - 0.004 + Math.abs(a) * 0.02], r: 0.026 }); }
    hp.push({ c: [0, 0.108, 0.1], r: [0.05, 0.046, 0.046] }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; hp.push({ c: [Math.cos(a) * 0.036, 0.108 + Math.sin(a) * 0.033, 0.118], r: 0.02 }); }
    blob(head, hairM, hp, { k: 0.013, res: 0.006, aoTint: 0x7c7a80, aoMin: 0.2 }); }
  add(head, new THREE.CylinderGeometry(0.0028, 0.0028, 0.16, 6), gold, [0.0, 0.114, 0.105], undefined, [0, 0, 1.15]); ball(head, std(0xc8414b, 0.3), [0.075, 0.147, 0.105], 0.0095);

  // 腕（肩→ひじ→手）
  const arms = [], elbows = [], A1 = 0.25, A2 = 0.245;
  for (const s of [-1, 1]) {
    const sh = piv(torso, s * 0.168, 0.35, 0); sh.rotation.z = s * 0.07; limb(sh, cardArm, 0.052, 0.045, A1);
    const el = piv(sh, 0, -A1, 0); limb(el, cardArm, 0.045, 0.038, 0.2, false, false); add(el, new THREE.CylinderGeometry(0.04, 0.041, 0.035, 18), rib, [0, -0.205, 0]);
    const hand = piv(el, 0, -A2, 0); const hp = [{ c: [0, 0, 0], r: [0.029, 0.04, 0.022] }, { c: [s * -0.023, 0.006, -0.012], r: [0.0105, 0.022, 0.0105], rot: [0, 0, s * 0.5] }];
    for (let i = 0; i < 4; i++) hp.push({ c: [s * (-0.017 + i * 0.0115), -0.034, -0.005], r: [0.0066, 0.017, 0.0085], k: 0.004 });
    blob(hand, skin, hp, { k: 0.009, res: 0.003, aoTint: 0xc07a62, aoMin: 0.45 });
    arms.push(sh); elbows.push(el); sh.userData.hand = hand; }
  // 杖（T字のにぎり・金のリング・ゴムの先）
  const CL = 0.75, cane = piv(arms[1].userData.hand, 0, -0.01, -0.012);
  add(cane, new THREE.CapsuleGeometry(0.0135, 0.1, 6, 12), wood, [0, 0.006, 0.006], undefined, [Math.PI / 2, 0, 0]);
  add(cane, new THREE.CylinderGeometry(0.012, 0.0095, CL - 0.04, 12), wood, [0, -(CL - 0.04) / 2, 0]); add(cane, new THREE.CylinderGeometry(0.0135, 0.0135, 0.016, 12), gold, [0, -0.03, 0]);
  add(cane, new THREE.CylinderGeometry(0.013, 0.016, 0.045, 12), rubber, [0, -CL + 0.022, 0]);

  return { g, h: 1.5, shadow: [0.5, 0.42], anim(t, mv, o) {
    const sit = clamp(o.sit || 0, 0, 1), se = sit * sit * (3 - 2 * sit), w = 1 - se, lerp = (x, y) => x + (y - x) * se;
    const ph = t * o.gait, a = mv ? Math.sin(ph) * w : 0, c = mv ? Math.cos(ph) * w : 0, br = Math.sin(t * 1.6) * 0.004;
    // 座る：腰を座面の高さまで下げて後ろへ、太ももは水平、すねは垂直
    const hipY = clamp((o.seatH ?? 0.42) + 0.055, 0.4, 0.62), thS = Math.PI / 2 - Math.asin(clamp((hipY - 0.44) / 0.32, -1, 1));
    const tau = -(o.back ? 0.55 : 0.1) + br; torso.rotation.x = tau; torso.rotation.z = c * 0.02; torso.rotation.y = -a * 0.06;
    neck.rotation.x = (o.back ? 0.45 : 0.06) + Math.sin(t * 0.7) * 0.015; neck.rotation.z = -c * 0.025; neck.rotation.y = a * 0.05 + (mv ? 0 : Math.sin(t * 0.4) * 0.12);
    for (const E of eyes) { E.blink(blinkAt(t)); E.look(Math.sin(t * 0.37) * 0.05, Math.sin(t * 0.53) * 0.16); }
    // すり足ぎみの歩き：前に出す脚はひざを少し曲げ、体重は支える脚の側へ
    const fl = Math.max(0, c), fr = Math.max(0, -c); legs[0].rotation.x = a * 0.2 + fl * 0.14 + se * thS; legs[1].rotation.x = -a * 0.2 + fr * 0.14 + se * thS; knees[0].rotation.x = -fl * 0.38 - se * thS; knees[1].rotation.x = -fr * 0.38 - se * thS; skirtP.rotation.x = se * 1.2;
    g.position.y = (mv ? -Math.abs(a) * 0.006 : 0) - (0.74 - hipY) * se; g.position.z = 0.15 * se; g.position.x = c * 0.014; g.rotation.z = -c * 0.018;
    // 腕は 2 関節 IK。右手は杖のにぎり、左手は座ったらひざの上へ
    const Sy = 0.8 + 0.35 * Math.cos(tau), Sz = 0.35 * Math.sin(tau);
    const ik = (Ty, Tz) => { const d = clamp(Math.hypot(Sy - Ty, Sz - Tz), 0.05, A1 + A2 - 0.002), th = Math.atan2(Sz - Tz, Sy - Ty);
      const al = Math.acos(clamp((A1 * A1 + d * d - A2 * A2) / (2 * A1 * d), -1, 1)), be = Math.acos(clamp((A2 * A2 + d * d - A1 * A1) / (2 * A2 * d), -1, 1)); return [th - al, th + be]; };
    const kl = ik(0.805, -0.27); arms[0].rotation.x = lerp(-tau * 0.9 - a * 0.16, kl[0] - tau); elbows[0].rotation.x = lerp(0.22 + (mv ? 0.08 + a * 0.06 : 0), kl[1] - kl[0]);
    const Tyf = lerp(o.back ? 0.735 : 0.75, 0.71), Ty = Tyf - g.position.y, Tz = lerp((o.back ? -0.4 : -0.2) - a * 0.035, -0.37);
    const [t1, t2] = ik(Ty, Tz); arms[1].rotation.x = t1 - tau; elbows[1].rotation.x = t2 - t1;
    const Gz = Tz - 0.05 * w - a * 0.07; cane.rotation.x = Math.atan2(Tz - Gz, Tyf) - t2; cane.rotation.z = -0.09 + c * 0.018;
  } };
}

// ───────── 赤ちゃん ─────────
// しましまの手足のロンパース・おむつで丸いおしり・大きな頭とつぶらな目。よつんばいでハイハイ
function baby() {
  const g = new THREE.Group();
  const stripe = (n) => tex(8, 64, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 8, 64); c.fillStyle = '#8fd0c4'; c.fillRect(0, 0, 8, 30); }, 1, n);
  const suit = soft(0xfbf5ec, 0.9, 0xffffff), suitL = suit, cuff = std(0xfffaf2, 0.95), mint = soft(0xf7b3c8, 0.9, 0xffe0ea), pinkM = soft(0xf48fb0, 0.7, 0xffd0e0);
  const skin = soft(0xf9d9c0, 0.56, 0xff9a86), hairM = soft(0x2b211d, 0.62, 0x8a7466), dark = std(0x2a1a14, 0.1), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), brow0 = std(0x2c211d, 0.8);
  const blush = std(0xf59c96, 0.8, { transparent: true, opacity: 0.55 }), mouthM = std(0x9c3b40, 0.6), tongue = std(0xf08c94, 0.6), sockM = soft(0xfbd3de, 0.95, 0xffffff);
  const body = piv(g, 0, 0.25, 0);
  const bb = blob(body, suit, [{ a: [0, 0, -0.1], b: [0, -0.004, 0.09], ra: 0.098, rb: 0.11 }, { c: [0, -0.04, -0.01], r: [0.09, 0.075, 0.12] }, { c: [0, 0.002, 0.125], r: [0.12, 0.108, 0.105] },
    { c: [-0.082, -0.005, -0.112], r: 0.05 }, { c: [0.082, -0.005, -0.112], r: 0.05 }, { c: [-0.08, -0.025, 0.122], r: 0.058 }, { c: [0.08, -0.025, 0.122], r: 0.058 }], { k: 0.04, res: 0.006, aoTint: 0xb8a394, aoMin: 0.4 });
  hearts(body, onBlob(bb.userData.sdf, [0, 0, 0.02], 64, 0.042), 0.0125);                                     // ハート柄
  { const fr = [], cp = [0, 0.05, -0.145]; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; fr.push({ c: [Math.cos(a) * 0.066, Math.sin(a) * 0.066, 0], r: [0.016, 0.016, 0.011] }); } fr.push({ c: [0, 0, 0.004], r: [0.062, 0.062, 0.012] }, { c: [0, 0, 0.004], r: [0.04, 0.04, 0.03], sub: 1, k: 0.004 });
    const cg = piv(body, ...cp); cg.rotation.x = 0.5; blob(cg, cuff, fr, { k: 0.006, res: 0.004, aoTint: 0xb8a394, aoMin: 0.35 }); }   // フリルのえり
  bow(body, pinkM, [0, 0.107, 0.02], 0.036, [-Math.PI / 2, Math.PI, 0]); bow(body, pinkM, [0.0, -0.075, -0.118], 0.026, [0.35, 0, 0]);   // 背中と胸のリボン
  // 頭
  const head = piv(body, 0, 0.085, -0.215);
  // 顔はデフォルメ寄り：丸いほほ、低めで離れた大きな黒目、ちょこんとした鼻、小さくとがらせた口
  const ER = 0.0175, EX = 0.044, EY = -0.004;
  const base = [{ c: [0, 0, 0], r: [0.115, 0.108, 0.112] }, { c: [-0.051, -0.032, -0.05], r: [0.04, 0.037, 0.042] }, { c: [0.051, -0.032, -0.05], r: [0.04, 0.037, 0.042] }, { c: [0, -0.064, -0.05], r: [0.032, 0.03, 0.032] },
    { c: [0, -0.05, -0.094], r: [0.022, 0.016, 0.016] }, { c: [0, -0.026, -0.1125], r: [0.0085, 0.0068, 0.0075], k: 0.01 }, { c: [-0.117, -0.01, 0.008], r: [0.013, 0.023, 0.017], k: 0.01 }, { c: [0.117, -0.01, 0.008], r: [0.013, 0.023, 0.017], k: 0.01 }];
  const pre = makeSdf(base, 0.034), EZ = surfZ(pre, EX, EY) + ER * 0.7;
  for (const s of [-1, 1]) base.push({ c: [s * EX, EY, EZ], r: ER * 1.06, sub: 1, k: 0.004 }, { c: [s * 0.129, -0.008, 0.006], r: [0.0062, 0.014, 0.009], sub: 1, k: 0.004 });
  const hb = blob(head, skin, base, { k: 0.034, res: 0.004, aoTint: 0xd89078, aoMin: 0.62,
    paint: (x, y, z) => Math.max(Math.exp(-(((Math.abs(x) - 0.066) / 0.024) ** 2 + ((y + 0.036) / 0.019) ** 2)) * (z < 0 ? 0.8 : 0), Math.exp(-((x / 0.01) ** 2 + ((y + 0.026) / 0.008) ** 2)) * (z < -0.09 ? 0.25 : 0), Math.abs(x) > 0.112 ? 0.35 : 0), paintCol: 0xf79a96 });
  const hz = (x, y) => surfZ(hb.userData.sdf, x, y);
  const lidM = skin.clone(); const lashM = std(0x1c1210, 0.6), eyes = [];
  for (const s of [-1, 1]) { const E = makeEye(head, [s * EX, EY, EZ], ER, { color: 0x1d120d, iris: 1.02, sclera: 0xf7f3ee, lid: lidM, lashMat: lashM, rest: -0.46, loTilt: -0.75, loCap: 0.6, lash: 0.05, cute: 1 }); E.e.rotation.y = s * -0.06; eyes.push(E);
    brow(head, hz, brow0, s, 0.032, 0.056, 0.028, 0.004, 0.0019, 0x000000); }
  lips(head, hz, soft(0xee8d98, 0.4, 0xffc8c8), -0.0535, 0.0078, 0.0042, 0.1, 0xb85060);                  // ちょこんと突き出たくちびる
  // 髪：やわらかい黒茶のボブ。前髪は短めに、てっぺんで結んだ「りんごヘア」にリボン
  { const hp = [{ c: [0, 0.014, 0.006], r: [0.127, 0.119, 0.126] }, { c: [0, -0.07, -0.112], r: [0.1, 0.135, 0.1], sub: 1, k: 0.014 }, { c: [0, -0.3, 0], r: [0.4, 0.245, 0.4], sub: 1, k: 0.016 }];
    // 毛束：つむじから放射状に流れる束を重ね、毛先は生えぎわより少し長く・ふぞろいに。前髪は短く片側へ流す
    const HC = [0, 0.014, 0.006], HR = [0.127, 0.119, 0.126], rn = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
    const HP = (a, th, sc = 1) => [HC[0] + HR[0] * sc * Math.sin(th) * Math.cos(a), HC[1] + HR[1] * sc * Math.cos(th), HC[2] + HR[2] * sc * Math.sin(th) * Math.sin(a)];
    const NL = 26, wisps = [], wispM = std(0x3a2a22, 0.7);
    for (let i = 0; i < NL; i++) { const a0 = (i + (rn(i) - 0.5) * 0.5) / NL * 6.283, d = Math.abs(Math.atan2(Math.sin(a0 + Math.PI / 2), Math.cos(a0 + Math.PI / 2)));
      const bang = d < 0.72, temple = !bang && d < 1.2, end = bang ? 1.2 + rn(i + 50) * 0.18 + d * d * 0.12 : temple ? 1.5 + rn(i + 50) * 0.22 : 2.2 + rn(i + 50) * 0.24;
      const sw = bang ? 0.22 : (rn(i + 90) - 0.5) * 0.2, rr = [0.0115, 0.0105, bang ? 0.0058 : 0.0052], tip = bang ? 0.975 : temple ? 0.965 : 0.985, pts = [];
      for (let q = 0; q < 3; q++) { const u = q / 2; pts.push(HP(a0 + sw * u * u, 0.32 + (end - 0.32) * u, 0.968 + (tip - 0.968) * u * u)); }
      for (let q = 0; q < 2; q++) hp.push({ a: pts[q], b: pts[q + 1], ra: rr[q], rb: rr[q + 1], k: 0.0055 });
      if (i % 3 == 0) { const a1 = a0 + 0.1, e2 = end + 0.04; wisps.push([HP(a1, e2 - 0.4, bang ? 0.995 : 1.0), HP(a1 + sw * 0.5, e2 - 0.18, bang ? 1.0 : 1.014), HP(a1 + sw, e2, bang ? 0.985 : 1.022), HP(a1 + sw * 1.2, e2 + 0.05, bang ? 0.975 : 1.028)]); } }
    hp.push({ a: [0, 0.125, 0.0], b: [0, 0.152, -0.004], ra: 0.014, rb: 0.01, k: 0.01 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rn(i + 7), rd = 0.02 + rn(i + 20) * 0.02, hy = 0.19 - rn(i + 30) * 0.022, m = [Math.cos(a) * rd * 0.45, 0.152 + (hy - 0.152) * 0.6, -0.004 + Math.sin(a) * rd * 0.45];
      hp.push({ a: [0, 0.152, -0.004], b: m, ra: 0.0075, rb: 0.0055, k: 0.006 }, { a: m, b: [Math.cos(a) * rd * 1.15, hy - 0.004, -0.004 + Math.sin(a) * rd * 1.15], ra: 0.0055, rb: 0.003, k: 0.006 });
      if (i % 3 == 0) wisps.push([[0, 0.154, -0.004], m, [Math.cos(a + 0.3) * rd * 1.15, hy + 0.002, -0.004 + Math.sin(a + 0.3) * rd * 1.15], [Math.cos(a + 0.45) * rd * 1.35, hy + 0.001, -0.004 + Math.sin(a + 0.45) * rd * 1.35]]); }
    // 毛流れのテクスチャ（円筒 UV：つむじ→毛先に走る細いすじ。色むらと凹凸の両方に使う）
    const strandT = (col) => tex(1024, 64, (c) => { c.fillStyle = col ? '#b9b2ac' : '#808080'; c.fillRect(0, 0, 1024, 64);
      for (let i = 0; i < 900; i++) { const x = rn(i + 200) * 1024, w = 0.6 + rn(i + 1200) * 2.2, v = rn(i + 2200); c.globalAlpha = 0.16 + rn(i + 3200) * 0.3; c.fillStyle = col ? (v > 0.5 ? '#ffffff' : '#57493f') : (v > 0.5 ? '#ffffff' : '#000000'); c.fillRect(x, 0, w, 64); } c.globalAlpha = 1; }, 1, 1, col);
    hairM.map = strandT(true); hairM.bumpMap = strandT(false); hairM.bumpScale = 1.4; hairM.color.set(0x3a2c26);
    blob(head, hairM, hp, { k: 0.012, res: 0.005, uv: 1, aoTint: 0x0a0605, aoMin: 0.35 });
    for (const w of wisps) add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w.map((q) => new THREE.Vector3(...q))), 10, 0.001, 5), wispM, [0, 0, 0]);   // ふわっと浮いた細い毛
    add(head, new THREE.TorusGeometry(0.0125, 0.0045, 8, 20), pinkM, [0, 0.148, -0.003], undefined, [Math.PI / 2, 0, 0]); bow(head, pinkM, [0, 0.149, -0.019], 0.017, [0.25, 0, 0]); }
  // 腕
  const L = [];
  for (const s of [-1, 1]) { const p = piv(body, s * 0.088, -0.005, -0.115); p.rotation.z = s * 0.06;
    limb(p, suitL, 0.04, 0.032, 0.17); hearts(p, onLimb(0.04, 0.032, 0.17, 7, s + 2).slice(1), 0.011); add(p, new THREE.CylinderGeometry(0.034, 0.035, 0.022, 16), mint, [0, -0.178, 0]);
    const hp = [{ c: [0, -0.213, -0.016], r: [0.031, 0.02, 0.038] }, { c: [s * -0.027, -0.215, -0.014], r: [0.012, 0.011, 0.02], rot: [0, s * 0.6, 0] }];
    for (let i = 0; i < 4; i++) hp.push({ c: [s * (-0.019 + i * 0.0125), -0.2175, -0.05], r: [0.0072, 0.0095, 0.015], k: 0.005 });
    blob(p, skin, hp, { k: 0.01, res: 0.003, aoTint: 0xcc8068, aoMin: 0.45 }); L.push(p); }
  // 脚（ひざをついて、すねは床にそって後ろへ）
  const shins = [];
  for (const s of [-1, 1]) { const p = piv(body, s * 0.082, -0.03, 0.125); p.rotation.z = s * 0.1; limb(p, suitL, 0.056, 0.045, 0.14); hearts(p, onLimb(0.056, 0.045, 0.14, 7, s + 1).slice(2), 0.012);
    const sh = piv(p, 0, -0.14, 0); limb(sh, suitL, 0.044, 0.033, 0.13, false, true); hearts(sh, onLimb(0.044, 0.033, 0.13, 6, s + 4), 0.011); add(sh, new THREE.CylinderGeometry(0.034, 0.035, 0.02, 16), mint, [0, -0.135, 0]);
    ball(sh, sockM, [0, -0.162, -0.01], [0.028, 0.04, 0.032]); L.push(p); shins.push(sh); }
  // ソファによじ登る：sit の進み具合 k に合わせて、はいはい → 座面に手をかける → 片ひざを上げる → 体を引き上げる → 座る。根元の高さ・傾きは main.js 側
  const sm = (x, a, b) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  return { g, h: 0.45, shadow: [0.42, 0.6], anim(t, mv, o) {
    const k = clamp(o.sit || 0, 0, 1), se = sm(k, 0.8, 1), w = 1 - se, lerp = (x, y) => x + (y - x) * se, climbing = k > 0 && k < 0.8;
    const crawlK = climbing ? (1 - sm(k, 0.2, 0.27)) + sm(k, 0.71, 0.75) : 0, go = climbing ? crawlK > 0 : mv, ph = climbing ? k * 44 : t * o.gait;
    const a = go ? Math.sin(ph) * w * (climbing ? crawlK : 1) : 0, c = go ? Math.cos(ph) * w * (climbing ? crawlK : 1) : 0;
    const pit = 0.7 * (sm(k, 0.25, 0.46) - sm(k, 0.46, 0.73));                                             // 根元の傾き（main.js）の見積もり
    const rL = sm(k, 0.24, 0.32) - sm(k, 0.5, 0.68), rR = sm(k, 0.3, 0.39) - sm(k, 0.56, 0.73);              // 手を座面へ（左→右の順）
    const kL = sm(k, 0.45, 0.54) - sm(k, 0.61, 0.72), kR = sm(k, 0.58, 0.66) - sm(k, 0.68, 0.77);            // ひざを上げる（左→右の順）
    L[0].rotation.x = a * 0.42 - se * 1.0 + rL * 1.7; L[1].rotation.x = -a * 0.42 - se * 1.0 + rR * 1.7; L[0].position.y = -0.005 + Math.max(0, c) * 0.02; L[1].position.y = -0.005 + Math.max(0, -c) * 0.02;
    const t0 = 0.3 - a * 0.3 - pit * 0.9 * (1 - kL) + kL * 1.05, t1 = 0.3 + a * 0.3 - pit * 0.9 * (1 - kR) + kR * 1.05, tl = lerp(t0, 0.12), tr = lerp(t1, 0.12); L[2].rotation.x = tl; L[3].rotation.x = tr;
    shins[0].rotation.x = lerp(-1.5 + kL * 0.75 - pit * (1 - kL) - t0 + Math.max(0, -c) * 0.12, -0.18); shins[1].rotation.x = lerp(-1.5 + kR * 0.75 - pit * (1 - kR) - t1 + Math.max(0, c) * 0.12, -0.18); L[2].rotation.z = -0.1 - se * 0.3 - kL * 0.35; L[3].rotation.z = 0.1 + se * 0.3 + kR * 0.35;
    const wob = Math.sin(k * 38) * 0.09 * (sm(k, 0.46, 0.54) - sm(k, 0.68, 0.76));
    body.rotation.z = a * 0.07 + wob + (kL - kR) * 0.12; body.rotation.y = a * 0.09; body.rotation.x = (go ? Math.sin(ph * 2) * 0.02 * w : 0) + se * (1.32 + Math.sin(t * 1.1) * 0.03); body.position.y = lerp(0.25, 0.195) + (go ? Math.abs(a) * 0.006 : Math.sin(t * 1.8) * 0.003); body.position.z = se * 0.06; body.position.x = go ? c * 0.008 : 0;
    for (const E of eyes) { E.blink(blinkAt(t, 1.7)); E.look(Math.sin(t * 0.41) * 0.06 - 0.05, Math.sin(t * 0.6) * 0.2); }
    head.position.y = lerp(0.085, 0.04); head.position.z = lerp(-0.215, -0.238);
    head.rotation.x = 0.2 - se * 1.55 + Math.sin(t * 1.3) * 0.05 + 0.3 * (sm(k, 0.18, 0.28) - sm(k, 0.4, 0.5)) - pit * 0.5; head.rotation.y = Math.sin(t * 0.6) * (go ? 0.1 : climbing ? 0.05 : 0.22) - a * 0.08; head.rotation.z = -a * 0.06 + Math.sin(t * 0.45) * 0.05 - wob * 0.6;
  } };
}

// ───────── 犬：オボク（白いふわふわ・丸い頭・立ち耳・背中に巻いたしっぽ） ─────────
// 毛は「シェルファー」：同じ形を少しずつ大きくして重ね、外の層ほど毛先だけ残す。
export const DOG = { coat: 0xfbf9f4, nose: 0x141212 };
const NS = 16; let FURM = null;
function furMats() {
  if (FURM) return FURM;
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const t = tex(256, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'lighten';
    for (let i = 0; i < 620; i++) { const x = rnd() * 256, y = rnd() * 256, r = 7 + rnd() * 9, v = 150 + rnd() * 105 | 0;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { if (x + ox < -r || x + ox > 256 + r || y + oy < -r || y + oy > 256 + r) continue; const gr = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, `rgb(${v},${v},${v})`); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.beginPath(); c.arc(x + ox, y + oy, r, 0, 7); c.fill(); } } }, 1, 1, false);
  const root = new THREE.Color(0xa89e90), tip = new THREE.Color(0xece7df); FURM = [];
  for (let i = 0; i < NS; i++) { const f = i / (NS - 1); const m = new THREE.MeshStandardMaterial({ color: root.clone().lerp(tip, Math.pow(f, 0.55)), roughness: 1, emissive: 0xfff6ea, emissiveIntensity: 0.03 + 0.04 * f });
    if (i) { m.alphaMap = t; m.alphaTest = 0.1 + 0.62 * Math.pow(f, 1.15); } FURM.push(m); }
  return FURM;
}
const CUBE = (() => { const b = new THREE.BoxGeometry(2, 2, 2, 8, 8, 8).toNonIndexed(), p = b.attributes.position, d = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); d[i * 3] = v.x; d[i * 3 + 1] = v.y; d[i * 3 + 2] = v.z; } return { d, uv: b.attributes.uv.array, n: p.count }; })();
// ひとつの関節グループにぶら下がる毛のかたまり。add() で楕円体を足し、build() で層ごとに 1 メッシュへまとめる
function furGroup(parent) {
  const L = []; for (let i = 0; i < NS; i++) L.push({ p: [], n: [], u: [] });
  const P = new THREE.Vector3(), Nn = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Euler(), DN = new THREE.Vector3();
  return { add(c, r, len, o = {}) { const k = o.k || clamp((r[0] + r[1] + r[2]) / 3 * 1.57 / 0.1, 0.35, 2.2); E.set(...(o.rot || [0, 0, 0])); const ph = c[0] * 31 + c[1] * 17 + c[2] * 7;
      for (let i = 0; i < NS; i++) { const f = i / (NS - 1), l = L[i];
        for (let j = 0; j < CUBE.n; j++) { D.set(CUBE.d[j * 3], CUBE.d[j * 3 + 1], CUBE.d[j * 3 + 2]); const m = o.mask ? o.mask(D) : 1, h = len * m * f;
          Nn.set(D.x / r[0], D.y / r[1], D.z / r[2]).normalize(); P.set(D.x * r[0], D.y * r[1], D.z * r[2]).addScaledVector(Nn, h); P.applyEuler(E); Nn.applyEuler(E);
          P.y -= len * m * 0.22 * f * f; l.p.push(P.x + c[0], P.y + c[1], P.z + c[2]); l.n.push(Nn.x, Nn.y, Nn.z);
          l.u.push(CUBE.uv[j * 2] * k + ph + Math.sin(f * 5 + ph) * 0.012, CUBE.uv[j * 2 + 1] * k + ph * 1.7 + Math.cos(f * 4 + ph) * 0.012); } } },
    build() { const M = furMats(), out = []; for (let i = 0; i < NS; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(L[i].p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(L[i].n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(L[i].u, 2));
        const m = new THREE.Mesh(geo, M[i]); m.castShadow = i === 0 || i === NS - 5; m.receiveShadow = true; parent.add(m); out.push(m); } return out; } };
}
function dog() {
  const g = new THREE.Group(); const dark = std(DOG.nose, 0.12), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), pink = std(0xf08a9c, 0.5), earIn = std(0xf3b7bd, 0.85), lipM = std(0x3a2a2a, 0.6);
  const collar = std(0x4d9be0, 0.6), gold = std(0xd8ab4e, 0.3, { metalness: 0.7 });
  const body = piv(g, 0, 0.235, 0);
  { const F = furGroup(body); F.add([0, 0, 0.03], [0.082, 0.082, 0.15], 0.034); F.add([0, 0.012, -0.1], [0.084, 0.092, 0.075], 0.036);  // 胴・胸
    F.add([0, 0.07, -0.135], [0.062, 0.06, 0.05], 0.036); F.add([0, 0.0, 0.14], [0.08, 0.082, 0.07], 0.036); F.build(); }               // 首・おしり
  add(body, new THREE.TorusGeometry(0.083, 0.011, 8, 28), collar, [0, 0.075, -0.142], undefined, [Math.PI / 2 - 0.75, 0, 0]);            // 首輪
  ball(body, gold, [0, 0.008, -0.2], [0.016, 0.016, 0.005], [-0.5, 0, 0]);
  // 頭
  const head = piv(body, 0, 0.135, -0.185);
  const face = (d) => { const f = clamp((-d.z - 0.55) / 0.3, 0, 1) * clamp((0.62 - d.y) / 0.3, 0, 1); return 1 - 0.62 * f; };
  { const F = furGroup(head); F.add([0, 0.012, 0], [0.094, 0.088, 0.09], 0.042, { mask: face });
    for (const s of [-1, 1]) F.add([s * 0.06, -0.03, -0.04], [0.045, 0.04, 0.045], 0.03, { mask: (d) => d.z < -0.3 ? 0.55 : 1 });   // ほほ
    F.add([0, -0.03, -0.088], [0.042, 0.032, 0.04], 0.016, { mask: (d) => (d.z < -0.55 && d.y > -0.2) ? 0.25 : 1 });             // 口元
    F.build(); }
  const ears = [], eyes = [], lidD = std(0x241c1a, 0.7);
  for (const s of [-1, 1]) { const e = piv(head, s * 0.074, 0.088, 0.012); e.rotation.z = s * -0.42; const F = furGroup(e); F.add([0, 0.03, 0], [0.03, 0.046, 0.02], 0.022, { mask: (d) => d.z < -0.35 ? 0.12 : 1 }); F.build();
    ball(e, earIn, [0, 0.03, -0.019], [0.017, 0.03, 0.006]); ears.push(e);
    const E = makeEye(head, [s * 0.04, 0.012, -0.0905], 0.0165, { color: 0x4a2c18, iris: 1.05, sclera: 0x2a1a12, lid: lidD, lashMat: lidD, rest: -0.25, loTilt: 0.0, lash: 0.07 }); E.e.rotation.y = s * -0.3; eyes.push(E); }
  blob(head, new THREE.MeshPhysicalMaterial({ color: 0x1a1414, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.2 }), [{ c: [0, -0.014, -0.136], r: [0.0165, 0.012, 0.011] }, { c: [-0.0068, -0.0165, -0.1452], r: [0.0036, 0.0028, 0.004], sub: 1, k: 0.002 }, { c: [0.0068, -0.0165, -0.1452], r: [0.0036, 0.0028, 0.004], sub: 1, k: 0.002 },
    { a: [0, -0.017, -0.1475], b: [0, -0.027, -0.142], ra: 0.0012, rb: 0.0016, sub: 1, k: 0.002 }], { k: 0.004, res: 0.0013, aoTint: 0x000000, aoMin: 0.1 });    // 鼻（鼻の穴と中央のみぞ）
  add(head, new THREE.CylinderGeometry(0.0018, 0.0018, 0.016, 6), lipM, [0, -0.031, -0.135]);
  for (const s of [-1, 1]) arc(head, lipM, 0.011, 0.002, 1.7, -Math.PI / 2 + s * 0.15, [s * 0.011, -0.037, -0.133]);
  const tongue = ball(head, pink, [0, -0.054, -0.128], [0.0125, 0.007, 0.02], [0.5, 0, 0]);
  // しっぽ（背中の上にくるんと巻く）
  const tail = piv(body, 0, 0.055, 0.165);
  { const F = furGroup(tail); F.add([0, 0.045, 0.012], [0.028, 0.06, 0.03], 0.04, { rot: [0.25, 0, 0] }); F.add([0, 0.115, -0.012], [0.035, 0.045, 0.045], 0.05, { rot: [-0.6, 0, 0] }); F.add([0, 0.135, -0.07], [0.034, 0.034, 0.045], 0.05); F.build(); }
  // 脚
  const L = [];
  for (const [x, z] of [[-0.052, -0.1], [0.052, -0.1], [-0.055, 0.125], [0.055, 0.125]]) { const p = piv(body, x, -0.03, z); const F = furGroup(p);
    F.add([0, -0.075, 0], [0.027, 0.085, 0.03], 0.022); F.add([0, -0.168, -0.012], [0.03, 0.02, 0.038], 0.014); F.build(); L.push(p); }
  // ソファへの飛び乗り・飛び降り：sit（0→1 で上がる、1→0 で降りる）に合わせたキーフレーム。根元の高さ・前後の傾きは main.js 側
  const kf = (x, K) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const u = (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = u * u * (3 - 2 * u); return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * e; } return K[K.length - 1][1]; };
  const UP = { F: [[0, 0], [0.25, -0.4], [0.4, 0.95], [0.62, 1.05], [0.8, 0.4], [0.9, -0.1], [1, 0]], H: [[0, 0], [0.25, 0.75], [0.38, -0.95], [0.62, -0.85], [0.8, 0.35], [0.9, 0.45], [1, 0]],
    y: [[0, 0], [0.25, -0.065], [0.36, 0], [0.84, 0], [0.92, -0.04], [1, 0]], p: [[0, 0], [0.25, 0.28], [0.5, 0.1], [0.8, -0.12], [0.92, 0.06], [1, 0]], e: [[0, 0], [0.3, 0.25], [0.5, 0.8], [0.85, 0.5], [1, 0]], tl: [[0, 0], [0.28, 0.25], [0.5, 1.0], [0.88, 0.3], [1, 0]] };
  const DN = { F: [[0, 0], [0.15, -0.3], [0.3, 0.85], [0.62, 0.95], [0.8, 0.2], [0.9, -0.25], [1, 0]], H: [[0, 0], [0.15, 0.65], [0.28, -0.95], [0.7, -0.65], [0.86, 0.45], [1, 0]],
    y: [[0, 0], [0.15, -0.05], [0.25, 0], [0.76, 0], [0.86, -0.075], [1, 0]], p: [[0, 0], [0.15, -0.18], [0.5, -0.38], [0.8, -0.5], [0.9, 0.12], [1, 0]], e: [[0, 0], [0.3, 0.6], [0.8, 0.85], [1, 0]], tl: [[0, 0], [0.3, 0.8], [0.8, 1.0], [1, 0]] };
  let lastK = 0, dirK = 1, topT = -1;
  return { g, h: 0.45, shadow: [0.34, 0.55], anim(t, mv, o) {
    const sit = clamp(o.sit || 0, 0, 1); if (sit > lastK + 1e-5) dirK = 1; else if (sit < lastK - 1e-5) dirK = -1; lastK = sit;
    // 上に着いたら、その場でくるりと一回りしてからおすわり
    if (sit >= 1) { if (topT < 0) topT = t; } else topT = -1;
    const ts = topT < 0 ? 0 : t - topT, spin = topT < 0 ? 0 : clamp(ts / 1.1, 0, 1), sq = clamp((ts - 1.1) / 0.45, 0, 1), se = sq * sq * (3 - 2 * sq), turning = topT >= 0 && spin < 1;
    const air = sit > 0 && sit < 1, K = dirK > 0 ? UP : DN, x = dirK > 0 ? sit : 1 - sit, J = (n) => air ? kf(x, K[n]) : 0;
    g.userData.air = air;
    const jF = J('F'), jH = J('H'), jy = J('y'), jp = J('p'), je = J('e'), jt = J('tl');
    const go = turning ? true : (mv && !air), gait = turning ? 13 : o.gait, w = 1 - se;
    const a = go ? Math.sin(t * gait) * w : 0, c1 = go ? Math.cos(t * gait) * w : 0, c = go ? Math.cos(t * gait * 2) * w : 0;
    g.rotation.y = turning ? -Math.PI * 2 * (spin * spin * (3 - 2 * spin)) : 0;
    // おすわり：前を起こし、後ろ脚はたたんで前へ、前脚はまっすぐ
    L[0].rotation.x = a * 0.5 - se * 0.75 + jF; L[1].rotation.x = -a * 0.5 - se * 0.75 + jF; L[2].rotation.x = -a * 0.5 + se * 0.75 + jH; L[3].rotation.x = a * 0.5 + se * 0.75 + jH;
    const spl = air ? Math.min(1, Math.abs(jF) + Math.abs(jH)) * 0.1 : 0; L[0].rotation.z = L[2].rotation.z = -spl; L[1].rotation.z = L[3].rotation.z = spl;
    const up = Math.max(0, c1) * 0.022, up2 = Math.max(0, -c1) * 0.022; L[0].position.y = L[3].position.y = -0.03 + up; L[1].position.y = L[2].position.y = -0.03 + up2; body.rotation.y = a * 0.05 + (turning ? -0.25 : 0);
    body.position.y = 0.235 - se * 0.062 + jy + (go ? (0.008 + c * 0.008) * w : air ? 0 : Math.sin(t * 2.2) * 0.003); body.position.z = se * 0.03; body.rotation.z = a * 0.03; body.rotation.x = (go ? c * 0.02 : 0) + se * 0.75 + jp;
    tail.rotation.z = Math.sin(t * (go || air ? 13 : 5)) * (go ? 0.35 : 0.22) * (1 - jt * 0.8); tail.rotation.x = (go ? c * 0.05 : 0) + jt * 0.9;
    head.rotation.x = Math.sin(t * 0.9) * 0.06 * (air ? 0 : 1) - (go ? c * 0.03 : 0) - se * 0.6 - jp * 0.7 + (turning ? -0.1 : 0); head.rotation.z = air ? 0 : Math.sin(t * 0.7) * (go ? 0.05 : 0.14); head.rotation.y = air ? 0 : turning ? -0.35 : Math.sin(t * 0.5) * (go ? 0.05 : 0.15);
    for (const E of eyes) { E.blink(air ? 0 : blinkAt(t, 0.9)); E.look(0, Math.sin(t * 0.5) * 0.1); }
    ears[0].rotation.x = ears[1].rotation.x = (go ? c * 0.12 : 0) + je * 0.6; tongue.visible = go || air || Math.sin(t * 0.8) > 0.2;
  } };
}

export function makeAvatars() {
  const A = { old: grandma(), baby: baby(), dog: dog() }; const root = new THREE.Group(); root.userData.noCam = 1;
  // 足もとのやわらかい影（床に体が「のっている」感じを出す）
  const st = tex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(20,12,6,.5)'); gr.addColorStop(0.55, 'rgba(20,12,6,.22)'); gr.addColorStop(1, 'rgba(20,12,6,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  for (const k in A) { const sm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sm.rotation.x = -Math.PI / 2; sm.position.y = 0.008; sm.scale.set(A[k].shadow[0], A[k].shadow[1], 1); sm.renderOrder = 1; A[k].g.add(sm); const an = A[k].anim, gg = A[k].g; A[k].anim = (t, mv, o) => { an(t, mv, o || {}); sm.position.set(-gg.position.x, 0.008 - gg.position.y, -gg.position.z); sm.visible = !gg.userData.air; };
    A[k].g.visible = false; A[k].g.traverse((o) => { o.userData.noCam = 1; }); root.add(A[k].g); }
  return { root, A, set(body) { for (const k in A) A[k].g.visible = k === body; } };
}
