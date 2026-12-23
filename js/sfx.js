// 効果音（すべてその場で合成。音声ファイルは使わない）
let ac, out, on = true, nb, last = {}, lv = 1;
function ctx() {
  if (!on) return null;
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; out = ac.createGain(); out.gain.value = .5; out.connect(c); c.connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state !== 'running') ac.resume(); return ac;
}
const every = (k, ms) => { const t = performance.now(); if (t - (last[k] || 0) < ms) return false; last[k] = t; return true; };
function tone(f, { t = 0, d = .2, v = .2, type = 'sine', a = .004, to } = {}) {
  const c = ctx(); if (!c) return; const s = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v * lv, s + a); g.gain.exponentialRampToValueAtTime(.0001, s + a + d); o.connect(g); g.connect(out); o.start(s); o.stop(s + a + d + .02);
}
function noise({ t = 0, d = .1, v = .2, f = 2000, q = 1, type = 'bandpass', to, a = .003 } = {}) {
  const c = ctx(); if (!c) return; const s = c.currentTime + t, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = nb; n.loop = true; b.type = type; b.frequency.setValueAtTime(f, s); if (to) b.frequency.exponentialRampToValueAtTime(to, s + d); b.Q.value = q;
  g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v * lv, s + a); g.gain.exponentialRampToValueAtTime(.0001, s + a + d); n.connect(b); b.connect(g); g.connect(out); n.start(s, Math.random() * .8); n.stop(s + a + d + .02);
}
export { tone, noise }; export const audio = (make = true) => { if (!make && !ac) return null; const c = make ? ctx() : on ? ac : null; return c && { ac: c, out }; }; // 冒険の音楽でも使う
const bell = (f, t, v = .2, d = 1.9) => { [[1, 1], [2.01, .42], [3.02, .2], [4.24, .12], [5.4, .05]].forEach(([m, k]) => tone(f * m, { t, d: d / Math.sqrt(m), v: v * k, a: .006 })); };
const vibes = (f, t, v = .2, d = .9) => { tone(f, { t, d, v }); tone(f * 4, { t, d: d * .25, v: v * .22 }); };
const buzz = p => { try { if (sfx.vib && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p); } catch { /* 非対応 */ } };
export const sfx = {
  vib: true, set on(v) { on = v; if (!v && ac) ac.suspend(); else if (v && ac) ac.resume(); }, get on() { return on; }, unlock() { ctx(); }, buzz,
  tap() { tone(880, { d: .05, v: .07, type: 'triangle' }); noise({ d: .02, v: .05, f: 3200 }); },
  ng() { tone(190, { d: .1, v: .13, type: 'square' }); tone(170, { t: .13, d: .14, v: .13, type: 'square' }); },
  click() { if (every('click', 28)) { noise({ d: .022, v: .26, f: 2300, q: 3 }); tone(310, { d: .03, v: .09, type: 'square' }); buzz(6); } },
  clunk() { noise({ d: .09, v: .34, f: 520, q: 1.4 }); tone(118, { d: .13, v: .3, to: 70 }); buzz(18); },
  rattle(k) { if (every('rattle', 34)) { const f = 1300 + Math.random() * 1500; noise({ d: .035, v: .05 + k * .16, f, q: 5 }); tone(f * .42, { d: .03, v: .03 + k * .05, type: 'triangle' }); } },
  clack(k = .5) { if (every('clack', 44)) { noise({ d: .045, v: .08 + k * .3, f: 1100 + Math.random() * 500, q: 3 }); tone(420 + Math.random() * 120, { d: .05, v: .04 + k * .12, type: 'triangle' }); if (k > .4) buzz(8); } },
  slide() { noise({ d: .42, v: .16, f: 420, to: 900, q: .8 }); }, drop() { noise({ d: .06, v: .22, f: 700, q: 2 }); }, coinUp() { tone(1500, { d: .09, v: .05 }); },
  coin() { [2093, 2794].forEach((f, i) => tone(f, { t: i * .05, d: .22, v: .11, type: 'triangle' })); noise({ t: .1, d: .05, v: .16, f: 3400, q: 4 }); },
  lift() { tone(420, { d: .28, v: .1, to: 900, type: 'triangle' }); }, pop() { noise({ d: .07, v: .42, f: 1500, q: .9 }); tone(300, { d: .1, v: .3, to: 820 }); buzz(24); },
  shake() { noise({ d: .08, v: .2, f: 1500, q: 3 }); tone(240, { d: .1, v: .12, type: 'triangle' }); buzz(14); }, up() { [659, 988, 1319].forEach((f, i) => tone(f, { t: i * .07, d: .3, v: .13, type: 'triangle' })); },
  glint() { if (every('glint', 40)) { const f = [1568, 1760, 2093, 2349, 2637][Math.random() * 5 | 0]; tone(f, { d: .13, v: .07 }); tone(f * 2.76, { d: .05, v: .03 }); } }, rise() { tone(330, { d: .4, v: .08, to: 990, type: 'triangle' }); noise({ d: .4, v: .05, f: 1200, to: 4200, q: 1, a: .06 }); }, // 光の文字・魔法陣が立ちのぼる
  gale() { noise({ d: .36, v: .13, f: 700, to: 2600, q: .7, a: .08 }); for (let i = 0; i < 4; i++) tone(1400 + i * 420, { t: .06 + i * .06, d: .14, v: .025 }); }, set() { [784, 1175].forEach(f => tone(f, { d: .3, v: .09, type: 'triangle' })); noise({ d: .03, v: .2, f: 1700, q: 2 }); }, star(i) { tone(1047 * 2 ** ([0, 4, 7, 12, 16][i] / 12), { d: .24, v: .09, type: 'triangle' }); },
  seal() { tone(196, { d: .3, v: .24, to: 98 }); tone(587, { d: .34, v: .1, type: 'triangle' }); noise({ d: .06, v: .2, f: 600 }); buzz(20); }, whoosh() { noise({ d: .26, v: .13, f: 500, to: 2300, q: .8, a: .06 }); },
  omen() { [392, 523.3, 587.3, 784, 1046.5, 1568].forEach((f, i) => vibes(f, i * .13, .19, i === 5 ? 1.3 : .8)); }, // 竪琴をかきならす
  oracle() { [261.6, 329.6, 392, 523.3, 659.3, 784, 987.8, 1174.7, 1318.5, 1568].forEach((f, i) => vibes(f, i * .085, .12, 1)); for (const f of [130.8, 196, 261.6, 329.6]) for (const k of [-4, 4]) tone(f + k * f / 700, { t: .1, d: 2.1, v: .06, type: 'triangle', a: .7 }); for (const [f, t] of [[1046.5, 1.05], [1318.5, 1.3], [1568, 1.55], [2093, 1.85]]) bell(f, t, .13, 1.6); }, // 天の鐘と、光の合唱
  ta() { [523, 659, 784].forEach((f, i) => tone(f, { t: i * .06, d: .34, v: .1, type: 'triangle' })); }, sparkle() { for (let i = 0; i < 9; i++) tone(1600 + Math.random() * 2600, { t: i * .05, d: .22, v: .045 }); },
  horn() { for (const [f, t, d] of [[196, 0, .14], [294, .17, .55]]) for (const [m, v] of [[1, .1], [1.006, .08], [2, .05], [3, .025]]) tone(f * m, { t, d, v, type: m < 2 ? 'sawtooth' : 'triangle', a: .05 }); }, gong() { [98, 147.5, 233, 311, 466].forEach((f, i) => tone(f, { d: 1.3 - i * .2, v: .22 - i * .035, a: .006 })); noise({ d: .3, v: .22, f: 900, to: 300, q: .5 }); buzz(30); }, // 角笛・どら
  clap(d = 1.4) { for (let i = 0; i < d * 34; i++) noise({ t: Math.random() * d, d: .02 + Math.random() * .02, v: .05 + Math.random() * .07, f: 1000 + Math.random() * 1500, q: 1.6 }); }, good() { [1047, 1568].forEach((f, i) => tone(f, { t: i * .05, d: .16, v: .12, type: 'triangle' })); buzz(12); }, bad() { tone(247, { d: .14, v: .1, type: 'triangle' }); },
  step() { if (every('step', 70)) noise({ d: .03, v: .07, f: 480 + Math.random() * 200, q: 1.4 }); }, tick() { if (every('tick', 34)) tone(1250, { d: .02, v: .05, type: 'square' }); }, spell() { if (every('spell', 90)) tone(1200 + Math.random() * 1600, { d: .09, v: .03 }); },
  win() { [[523, 0], [659, .1], [784, .2], [1047, .32], [784, .46], [1047, .56]].forEach(([f, t]) => { tone(f, { t, d: .3, v: .13, type: 'triangle' }); tone(f / 2, { t, d: .26, v: .07, type: 'square' }); }); }, lose() { [392, 370, 349, 311].forEach((f, i) => tone(f, { t: i * .17, d: .3, v: .12, type: 'triangle' })); },
  fanfare() { [[523, 0, .12], [523, .14, .12], [523, .28, .12], [698, .42, .5], [622, .7, .2], [698, .92, .2], [880, 1.14, 1]].forEach(([f, t, d]) => { for (const m of [1, 1.25, 1.5]) tone(f * m, { t, d, v: .075, type: 'sawtooth', a: .012 }); }); sfx.clap(2.2); },
};
// 音ごとの大きさ（小さい音が埋もれないように、書き出して測った値でそろえている）
for (const [k, v] of Object.entries({ tap: 3.5, ng: 1.6, click: 4.5, clunk: 3.2, rattle: 4.5, clack: 4, slide: 5, drop: 11.2, coinUp: 3.5, coin: 2.5, lift: 4.5, pop: 3.5, shake: 5.6, up: 1.8, glint: 3.5, rise: 2.5, gale: 2.5, set: 3.5, star: 6.3, seal: 2.8, whoosh: 2.8, omen: 0.8, oracle: 0.8, ta: 2.2, sparkle: 2.5, horn: 1.3, gong: 1.05, clap: 2, good: 2.5, bad: 3.5, step: 14.1, tick: 4.5, spell: 4.5, win: 1.6, lose: 2, fanfare: 1.8 })) { const f = sfx[k]; sfx[k] = (...a) => { const p = lv; lv = v; f.apply(sfx, a); lv = p; }; }
for (const t of ['click', 'touchend', 'keydown']) addEventListener(t, () => { if (on && (!ac || ac.state !== 'running')) ctx(); }, { passive: true }); // スマホは、触ったときに音が出せるようになる
