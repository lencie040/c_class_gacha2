// チョークの質感。粒の模様を1枚作り、3Dの黒板（canvas）と画面の文字（CSSのmask）の両方で使う
export const FONT = '"Yusei Magic", "Zen Maru Gothic", sans-serif';
let tile;
export function grain() {
  if (tile) return tile;
  const n = 256, c = document.createElement('canvas'), x = c.getContext('2d'), d = x.createImageData(n, n), v = new Float32Array(n * n);
  for (let i = 0; i < v.length; i++) v[i] = Math.random();
  for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) { // となりと混ぜて、かすれを斜めに流す
    const at = (a, b) => v[((b + n) % n) * n + ((a + n) % n)], m = at(k, y) * .5 + at(k + 1, y + 1) * .3 + at(k - 1, y - 1) * .2, a = m < .22 ? .12 : m < .34 ? .58 : m < .47 ? .86 : 1;
    d.data[(y * n + k) * 4 + 3] = a * 255;
  }
  c.width = c.height = n; x.putImageData(d, 0, 0); return (tile = c);
}
export function setGrainVar() { document.documentElement.style.setProperty('--grain', `url(${grain().toDataURL()})`); }
/* draw(ctx) で描いたものを、チョークの質感で重ねる */
export function chalkLayer(ctx, draw, alpha = .94) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = ctx.canvas.width; c.height = ctx.canvas.height; draw(x);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, c.width, c.height);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha; ctx.drawImage(c, 0, 0); ctx.restore();
}
/* 縦書き（黒板の日付・日直用） */
export function vtext(x, text, cx, top, size, gap = 1.04) {
  x.font = `${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; let y = top + size / 2;
  for (const ch of text) {
    if (ch === ' ') { y += size * .4; continue; }
    if (/[ー〜()（）「」\-…A-Za-z]/.test(ch)) { x.save(); x.translate(cx, y); x.rotate(Math.PI / 2); x.fillText(ch, 0, 0); x.restore(); } else x.fillText(ch, cx, y);
    y += size * gap;
  }
  return y - size / 2;
}

/* 登場シーンの黒板（花つきは★5用） */
export function paintBoard(cv, { art = 0 } = {}) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height, u = Math.min(w, h), R = Math.random, g = x.createLinearGradient(0, 0, w * .3, h); g.addColorStop(0, '#2f5f4e'); g.addColorStop(.55, '#26503f'); g.addColorStop(1, '#1c3d32'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) { x.save(); x.translate(R() * w, R() * h); x.rotate(-.5 + R() * .4); x.scale(1, .24); const r = u * (.2 + R() * .5), q = x.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(238,246,238,${.03 + R() * .045})`); q.addColorStop(1, 'rgba(238,246,238,0)'); x.fillStyle = q; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }
  if (art) chalkLayer(x, k => { // 縁に桜の黒板アート
    const n = Math.round((w + h) / u * 15), cols = ['#ffb6c6', '#ffd3dc', '#fff', '#ff9fb2'];
    for (let i = 0; i < n; i++) { const side = R() < .5, t = R(), e = Math.abs(R() + R() - 1) * u * .15, px = side ? (R() < .5 ? e : w - e) : t * w, py = side ? t * h : R() < .5 ? e : h - e, r = u * (.022 + R() * .045); if ((px > w * .84 && py > h * .05 && py < h * .62) || (px < w * .5 && py < h * .11)) continue; k.save(); k.translate(px, py); k.rotate(R() * 6.3); k.fillStyle = cols[i % 4]; k.globalAlpha = .55 + R() * .45;
      for (let j = 0; j < 5; j++) { k.rotate(1.2566); k.beginPath(); k.moveTo(0, 0); k.bezierCurveTo(r * .75, -r * .3, r * .62, -r * 1.02, r * .16, -r * 1.04); k.lineTo(0, -r * .86); k.lineTo(-r * .16, -r * 1.04); k.bezierCurveTo(-r * .62, -r * 1.02, -r * .75, -r * .3, 0, 0); k.fill(); }
      k.fillStyle = '#ffe27a'; k.globalAlpha = .9; k.beginPath(); k.arc(0, 0, r * .16, 0, 7); k.fill(); k.restore(); }
  }, .9);
}
