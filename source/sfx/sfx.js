// 効果音 v2：実際に録音された音（Kenney "Impact Sounds", CC0）＋ 部屋の響き。UI音だけ合成。
// 使い方は今までと同じ（SFX.step(body) など）。床の種類は SFX.setFloor('wood'|'tatami') か step(body, 'tatami')。
import { SND } from './sfx_data.js';

let ac = null, out = null, wet = null, nbuf = null, muted = false, floor = 'wood';
const buf = {};
function b64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
function makeIR(sec, decay) { // 小さな部屋の残響
  const n = Math.floor(ac.sampleRate * sec), ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return ir;
}
function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  ac = new C(); out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination);
  const conv = ac.createConvolver(); conv.buffer = makeIR(0.45, 3.2); wet = ac.createGain(); wet.gain.value = 0.18; wet.connect(conv).connect(out);
  nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const [k, arr] of Object.entries(SND)) buf[k] = [], arr.forEach((s, i) => ac.decodeAudioData(b64(s)).then(x => buf[k][i] = x).catch(() => {}));
}
for (const e of ['pointerdown', 'keydown', 'touchstart']) addEventListener(e, init, { passive: true });
const ok = () => ac && !muted && ac.state === 'running';
const r = (a, b) => a + Math.random() * (b - a);
const last = {};
// サンプル再生：同じ音が続かないようにランダム選択＋ピッチ・音量を少し揺らす
function play(k, o = {}) {
  const L = (buf[k] || []).filter(Boolean); if (!L.length) return;
  let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[k]) i = (i + 1) % L.length; last[k] = i;
  const t = ac.currentTime + (o.at || 0), s = ac.createBufferSource(); s.buffer = L[i];
  s.playbackRate.value = (o.rate || 1) * r(0.95, 1.05);
  let n = s;
  if (o.hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; n = n.connect(f); }
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n = n.connect(f); }
  const g = ac.createGain(), gv = (o.gain ?? 0.5) * r(0.85, 1.1); g.gain.setValueAtTime(gv, t); if (o.dur) { g.gain.setValueAtTime(gv, t + o.dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur); } n = n.connect(g);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = o.pan ?? r(-0.15, 0.15); n = n.connect(p); }
  n.connect(out); const w = ac.createGain(); w.gain.value = o.wet ?? 1; n.connect(w).connect(wet);
  s.start(t, o.off || 0); if (o.dur) s.stop(t + o.dur + 0.02);
}
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function noise(at, dur, type, f, q, peak, a = 0.005) { const t = ac.currentTime + at, s = ac.createBufferSource(); s.buffer = nbuf; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); env(g, t, a, peak, dur); s.connect(fl).connect(g).connect(out); g.connect(wet); s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.05); return fl; }
function tone(at, f0, f1, dur, type, peak, a = 0.005) { const t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ac.createGain(); env(g, t, a, peak, dur); o.connect(g).connect(out); o.start(t); o.stop(t + a + dur + 0.05); }
function chime(at, f, dur, peak) { tone(at, f, f, dur, 'sine', peak, 0.004); tone(at, f * 2.01, f * 2.01, dur * 0.5, 'sine', peak * 0.25, 0.004); tone(at, f * 3.02, f * 3.02, dur * 0.25, 'sine', peak * 0.1, 0.004); }

let stepN = 0;
export const SFX = {
  get muted() { return muted; },
  toggle() { muted = !muted; return muted; },
  get floor() { return floor; },
  setFloor(f) { floor = f === 'tatami' ? 'tatami' : 'wood'; },
  // 足音：体ごと・床ごとに違う
  step(body, fl) {
    if (!ok()) return; const tt = (fl || floor) === 'tatami'; stepN++;
    if (body === 'old') { // スリッパのすり足＋杖
      play('carpet', { rate: r(0.78, 0.9), lp: tt ? 1500 : 3200, gain: tt ? 0.35 : 0.5 });
      const d = noise(0.02, 0.2, 'bandpass', tt ? 2600 : 1100, tt ? 0.9 : 0.7, tt ? 0.05 : 0.035, 0.06); d.frequency.linearRampToValueAtTime(tt ? 1800 : 600, ac.currentTime + 0.28); // 引きずる
      if (stepN % 2 === 0) { if (tt) play('soft', { at: 0.14, rate: 1.7, lp: 1400, gain: 0.32, wet: 0.4 }); else play('cane', { at: 0.14, rate: r(1.35, 1.5), hp: 350, gain: 0.32 }); }
    } else if (body === 'baby') { // てのひらペタ＋ひざトン
      play('soft', { rate: r(1.5, 1.8), hp: 140, lp: tt ? 1800 : 5000, gain: tt ? 0.35 : 0.45, wet: 0.6 });
      if (!tt) play('carpet', { rate: 1.6, hp: 1600, gain: 0.12, wet: 0.5 });
      if (stepN % 2 === 0) play('softH', { at: 0.11, rate: r(1.3, 1.5), lp: tt ? 600 : 900, gain: 0.25, wet: 0.5 });
    } else { // 犬：4本足の爪がフローリングに当たる短い「トッ・トッ」（木を叩いた録音の頭だけを切り出し）
      const claw = (at, g) => play(Math.random() < 0.5 ? 'cane' : 'wood', { at, rate: r(2.4, 3.1), hp: 1800, lp: 9000, dur: r(0.018, 0.03), gain: g, wet: 0.15 });
      if (tt) { play('carpet', { rate: r(1.9, 2.2), hp: 1500, lp: 5000, dur: 0.05, gain: 0.1, wet: 0.2 }); }
      else { const a = r(0.045, 0.075); claw(0, r(0.16, 0.22)); claw(a, r(0.09, 0.14)); if (Math.random() < 0.35) claw(a + r(0.03, 0.05), 0.06); }
      play('soft', { rate: r(2.0, 2.4), lp: 1800, dur: 0.06, gain: 0.07, wet: 0.2 }); // 肉球
    }
  },
  // 危ない場所を見つけた（やわらかい2音チャイム）
  alert(body) { if (!ok()) return; const f = body === 'old' ? 660 : body === 'baby' ? 880 : 740; chime(0, f, 0.5, 0.09); chime(0.16, f * 0.75, 0.8, 0.08); },
  // つまずいた・転んだ：すべる足→体が床に落ちる
  trip(fl) { if (!ok()) return; const tt = (fl || floor) === 'tatami';
    play('carpet', { rate: 0.8, lp: 2500, gain: 0.5 }); noise(0, 0.15, 'bandpass', 900, 0.8, 0.06, 0.02);
    play('softH', { at: 0.17, rate: 0.8, lp: tt ? 700 : 1200, gain: 0.95 });
    play('thud', { at: 0.18, rate: 0.75, lp: tt ? 500 : 2000, gain: tt ? 0.35 : 0.7 });
    play('punch', { at: 0.19, rate: 0.6, lp: 380, gain: 0.45, wet: 0.5 });
  },
  // 足が止まる（狭窄症・すくみ足）：スリッパがキュッと止まる
  stop() { if (!ok()) return; play('carpet', { rate: 0.65, lp: 1600, gain: 0.45 }); const d = noise(0, 0.35, 'bandpass', 900, 1, 0.04, 0.03); d.frequency.linearRampToValueAtTime(400, ac.currentTime + 0.4); tone(0.05, 220, 200, 0.6, 'sine', 0.04, 0.08); },
  // ソファに座る／犬が飛び乗る
  sit(body) { if (!ok()) return;
    if (body === 'dog') { play('soft', { rate: 2.2, lp: 2500, gain: 0.25 }); noise(0.05, 0.12, 'bandpass', 1500, 0.8, 0.03, 0.02); play('softH', { at: 0.2, rate: 1.25, lp: 700, gain: 0.5, wet: 0.3 }); return; }
    const at = body === 'baby' ? 0.15 : 0.3;
    const f = noise(at - 0.05, 0.45, 'lowpass', 1100, 0.5, 0.12, 0.05); f.frequency.exponentialRampToValueAtTime(180, ac.currentTime + at + 0.5); // クッションの空気
    play('softH', { at, rate: body === 'baby' ? 1.3 : 0.75, lp: 800, gain: body === 'baby' ? 0.4 : 0.85, wet: 0.3 });
    if (body === 'old') play('plank', { at: at + 0.12, rate: 0.5, lp: 1300, gain: 0.12, wet: 0.5 });
  },
  // 立ち上がる（ソファのきしみ・ひざに手をついて何度も）／犬が飛び降りる
  stand(body, hard) { if (!ok()) return;
    if (body === 'dog') { play('soft', { rate: 1.8, lp: 1500, gain: 0.2 }); play('soft', { at: 0.2, rate: 2.1, lp: 3000, gain: 0.35 }); play('cane', { at: 0.21, rate: 2.8, hp: 1800, dur: 0.025, gain: 0.18, wet: 0.15 }); play('cane', { at: 0.26, rate: 2.6, hp: 1800, dur: 0.025, gain: 0.12, wet: 0.15 }); return; }
    const n = hard ? 3 : 1;
    for (let i = 0; i < n; i++) { const at = i * 0.5; play('plank', { at, rate: r(0.45, 0.55), lp: 1500, gain: hard ? 0.2 : 0.14, wet: 0.5 }); const f = noise(at, 0.3, 'lowpass', 300, 0.5, 0.08, 0.08); f.frequency.linearRampToValueAtTime(900, ac.currentTime + at + 0.3); }
    play('carpet', { at: n * 0.5 - 0.1, rate: 0.8, lp: 2500, gain: 0.35 }); // 立った足
  },
  // 対策を入れた（きらっ）
  fix() { if (!ok()) return; [523, 659, 784, 1047].forEach((f, i) => chime(i * 0.08, f, 0.6, 0.07)); noise(0.3, 0.6, 'highpass', 6000, 1, 0.025, 0.05); },
  // 体を切り替え・ボタン
  pop() { if (!ok()) return; play('tick', { rate: 1.6, hp: 600, gain: 0.25, wet: 0.2 }); tone(0, 520, 880, 0.07, 'sine', 0.05); },
  // 電気のスイッチ（カチッ・カチッ）
  click() { if (!ok()) return; play('tick', { rate: 1.9, hp: 1200, gain: 0.45, wet: 0.3 }); play('tick', { at: 0.07, rate: 1.6, hp: 1000, gain: 0.25, wet: 0.3 }); },
  // 写真から部屋ができた
  build() { if (!ok()) return; const fl = noise(0, 1.4, 'bandpass', 300, 2, 0.1, 0.5); fl.frequency.exponentialRampToValueAtTime(3000, ac.currentTime + 1.6); play('thud', { at: 1.2, rate: 0.6, lp: 600, gain: 0.35 }); [392, 523, 659].forEach((f, i) => chime(1.2 + i * 0.09, f, 0.8, 0.06)); },
};
