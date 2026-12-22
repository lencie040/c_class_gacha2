// 魔法陣とルーン文字。ガチャの床・登場シーン・絵のない子のマス（CSSの --sigil）・冒険の床で同じ絵を使う
export const FONT = '"Kaisei Decol", "Zen Maru Gothic", serif';
const TAU = Math.PI * 2, rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
/* ルーン1文字：たて棒に、ななめの枝を組み合わせた、この世界の文字 */
export function rune(x, cx, cy, h, rot, r) {
  const w = h * .34, y = v => (v - .5) * h, P = [[-w, 0], [-w, 1]], k = Math.floor(r() * 7); x.save(); x.translate(cx, cy); x.rotate(rot); x.beginPath(); x.moveTo(P[0][0], y(0)); x.lineTo(P[1][0], y(1));
  if (k < 5) { x.moveTo(-w, y(.04)); x.lineTo(w, y(k % 2 ? .3 : .22)); } if (k === 1 || k === 4) x.lineTo(-w, y(.56)); if (k === 0 || k === 2) { x.moveTo(-w, y(.42)); x.lineTo(w, y(.66)); } if (k === 3) { x.lineTo(w, y(1)); } if (k === 4) x.lineTo(w, y(1)); if (k === 5) { x.moveTo(w, y(0)); x.lineTo(w, y(1)); x.moveTo(-w, y(.3)); x.lineTo(w, y(.7)); } if (k === 6) { x.moveTo(-w, y(.5)); x.lineTo(w, y(.1)); x.moveTo(-w, y(.5)); x.lineTo(w, y(.92)); }
  x.stroke(); x.restore();
}
/* 魔法陣：中心(0,0)・半径1で描く。呼ぶ側で translate / scale しておく */
export function sigil(x, { color = '#fff', seed = 5, star = 6, thin = 1, core = true } = {}) {
  const r = rng(seed), L = (w, f) => { x.lineWidth = w * thin; x.beginPath(); f(); x.stroke(); }, at = (a, d) => [Math.cos(a) * d, Math.sin(a) * d]; x.save(); x.strokeStyle = x.fillStyle = color; x.lineJoin = x.lineCap = 'round';
  L(.018, () => x.arc(0, 0, .975, 0, TAU)); L(.008, () => x.arc(0, 0, .93, 0, TAU)); L(.013, () => x.arc(0, 0, .74, 0, TAU)); x.lineWidth = .013 * thin; const n = 26; for (let i = 0; i < n; i++) { const a = i / n * TAU; rune(x, ...at(a, .835), .105, a + Math.PI / 2, r); }
  for (const o of star % 2 ? [0] : [0, Math.PI / star * 2]) { const m = star % 2 ? star : star / 2, q = star % 2 ? 2 : 1; L(.012, () => { for (let i = 0; i <= m; i++) { const p = at(i * q / m * TAU + o - Math.PI / 2, .74); x[i ? 'lineTo' : 'moveTo'](...p); } }); }
  for (let i = 0; i < star; i++) { const [a, b] = at(i / star * TAU - Math.PI / 2, .74); x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(a, b, .07, 0, TAU); x.fill(); x.restore(); L(.011, () => x.arc(a, b, .07, 0, TAU)); x.beginPath(); x.arc(a, b, .026, 0, TAU); x.fill(); }
  L(.009, () => x.arc(0, 0, .43, 0, TAU)); if (core) { L(.013, () => x.arc(0, 0, .35, 0, TAU)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = i % 3 ? .3 : .37; L(.009, () => { x.moveTo(...at(a, .24)); x.lineTo(...at(a, d)); }); } x.beginPath(); for (let i = 0; i < 16; i++) x[i ? 'lineTo' : 'moveTo'](...at(i / 16 * TAU - Math.PI / 2, i % 2 ? .055 : i % 4 ? .13 : .21)); x.closePath(); x.fill(); }
  x.restore();
}
const pic = (w, f) => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); return c; };
export function setVars() { document.documentElement.style.setProperty('--sigil', `url(${pic(512, (x, w) => { x.translate(w / 2, w / 2); x.scale(w / 2, w / 2); sigil(x, { color: '#fff3cc', core: false }); }).toDataURL()})`); }
/* 縦書き（垂れ幕用） */
export function vtext(x, text, cx, top, size, gap = 1.04, weight = 700) {
  x.font = `${weight} ${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; let y = top + size / 2;
  for (const ch of text) { if (ch === ' ') { y += size * .4; continue; } if (/[ー〜()（）「」\-…A-Za-z]/.test(ch)) { x.save(); x.translate(cx, y); x.rotate(Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); } else x.fillText(ch, cx, y); y += size * gap; }
  return y - size / 2;
}
/* もくもくした雲：下ほど濃い、やわらかい丸の集まり */
export function cloud(x, cx, cy, w, { lit = '#fff', dark = '#c9dcf4', a = 1, n = 13, r = Math.random } = {}) {
  const B = Array.from({ length: n }, (_, i) => { const k = i / (n - 1) * 2 - 1, h = Math.cos(k * 1.45); return [cx + k * w * .5, cy - h * w * .1 * (.5 + r()), w * (.07 + h * .1) * (.75 + r() * .5)]; }); x.save(); x.globalAlpha = a;
  for (const [c, dy, m] of [[dark, .3, 1], [lit, -.08, .92]]) for (const [px, py, q] of B) { const R = q * m, g = x.createRadialGradient(px, py + q * dy, 0, px, py + q * dy, R); g.addColorStop(0, c); g.addColorStop(.62, c); g.addColorStop(1, c + '00'); x.fillStyle = g; x.beginPath(); x.arc(px, py + q * dy, R, 0, TAU); x.fill(); }
  x.restore();
}
/* 登場シーンの空（star5 は、オーロラと光の柱つき） */
export function paintSky(cv, { five = 0 } = {}) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height, u = Math.min(w, h), R = Math.random, G = (l, a = 0, b = 0, c = 0, d = h) => { const g = x.createLinearGradient(a, b, c, d); l.forEach(([k, s]) => g.addColorStop(k, s)); return g; };
  x.fillStyle = G(five ? [[0, '#1c1a55'], [.34, '#4b3f9e'], [.62, '#b476c4'], [.82, '#ffb9a6'], [1, '#ffe6b0']] : [[0, '#10285c'], [.4, '#2a5ca6'], [.72, '#7db4e6'], [.9, '#ffe0b8'], [1, '#fff0d0']]); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) { const y = R() ** 1.7 * h * .66, s = (R() ** 3 * 1.7 + .5) * u / 700; x.globalAlpha = (1 - y / h / .7) * (.35 + R() * .65); x.fillStyle = i % 5 ? '#fff' : '#ffe9b0'; x.beginPath(); x.arc(R() * w, y, s, 0, TAU); x.fill(); if (i % 19 === 0) { x.globalAlpha *= .6; const a = R() * w, l = s * 7; x.fillRect(a - l, y - s * .16, l * 2, s * .32); x.fillRect(a - s * .16, y - l, s * .32, l * 2); } } x.globalAlpha = 1;
  if (five) { x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const b = h * (.13 + k * .1), c = ['#46e0c0', '#6aa8ff', '#ff8fd0'][k]; for (let i = 0; i < 240; i++) { const t = i / 240, X = t * w, y = b + Math.sin(t * 6 + k * 2) * h * .05 + Math.sin(t * 15 + k) * h * .012, H_ = h * (.12 + .06 * Math.sin(t * 9 + k * 3)); x.globalAlpha = .13; x.fillStyle = G([[0, c + '00'], [.75, c], [1, c + '00']], 0, y - H_, 0, y + h * .02); x.fillRect(X, y - H_, w / 240 + 1, H_ + h * .02); } } x.restore(); }
  x.save(); x.globalCompositeOperation = 'lighter'; const q = x.createRadialGradient(w * .42, h * .5, 0, w * .42, h * .5, u * .85); q.addColorStop(0, five ? 'rgba(255,214,190,.42)' : 'rgba(160,205,255,.3)'); q.addColorStop(1, 'rgba(120,160,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.restore();
  for (let i = 0; i < 12; i++) cloud(x, R() * w, h * (.84 + i * .013), u * (.5 + R() * .5), { lit: five ? '#fff1e6' : '#f7fbff', dark: five ? '#e9a9c4' : '#a9c9ee', a: .3 + i * .045 });
}
