// 転校生の登場。黒板に名前が書かれて、本人が現れる
import { ADV } from './adv/rules.js';
import { $, $$, esc, src, preload, card, stars, calm, node } from './ui.js';
import { paintBoard } from './chalk.js';
import { STATS } from './rules.js';

/* 粉・花びら・紙ふぶき */
export class FX {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.p = []; this.on = false; }
  size() { const d = Math.min(devicePixelRatio || 1, 2); this.w = innerWidth; this.h = innerHeight; this.cv.width = this.w * d; this.cv.height = this.h * d; this.x.setTransform(d, 0, 0, d, 0, 0); }
  add(o) { if (calm()) return; this.p.push({ t: 0, ...o }); if (!this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(t => this.run(t)); } }
  dust(x, y, n = 6, c = '#f3f0e4') { for (let i = 0; i < n; i++) this.add({ k: 'd', x: x + (Math.random() - .5) * 16, y, vx: (Math.random() - .5) * 26, vy: Math.random() * 30, r: .5 + Math.random() * 1.5, l: .5 + Math.random() * .8, c }); }
  burst(x, y, n = 26, cs = ['#ffe27a'], r0 = 90, r1 = 260) { for (let i = 0; i < n; i++) this.add({ k: 'l', x, y, a: i / n * 6.283 + Math.random() * .16, r0: r0 * (.9 + Math.random() * .3), r1: r1 * (.7 + Math.random() * .5), l: .4 + Math.random() * .3, c: cs[i % cs.length], w: 2 + Math.random() * 3 }); }
  fall(kind, n, cs, spread = 2.4) { for (let i = 0; i < n; i++) this.add({ k: kind, t: -Math.random() * spread, x: Math.random() * this.w, y: -20, vx: (Math.random() - .5) * 40, vy: 70 + Math.random() * 90, r: 5 + Math.random() * 6, a: Math.random() * 6, va: (Math.random() - .5) * 5, s: Math.random() * 6, l: 9, c: cs[i % cs.length] }); }
  clear() { this.p = []; }
  run(t) {
    const x = this.x, dt = Math.min(.05, (t - this.last) / 1000); this.last = t; x.clearRect(0, 0, this.w, this.h);
    this.p = this.p.filter(o => {
      o.t += dt; if (o.t < 0) return true; const k = o.t / o.l; if (k >= 1 || o.y > this.h + 30) return false; x.fillStyle = x.strokeStyle = o.c;
      if (o.k === 'd') { o.vy += 130 * dt; o.x += o.vx * dt; o.y += o.vy * dt; x.globalAlpha = (1 - k) * .8; x.beginPath(); x.arc(o.x, o.y, o.r, 0, 7); x.fill(); }
      else if (o.k === 'l') { const e = 1 - (1 - k) ** 3, a = o.r0 + (o.r1 - o.r0) * e, b = o.r0 + (o.r1 - o.r0) * Math.max(0, e - .28) * 1.1; x.globalAlpha = 1 - k * k; x.lineWidth = o.w; x.lineCap = 'round'; x.beginPath(); x.moveTo(o.x + Math.cos(o.a) * b, o.y + Math.sin(o.a) * b); x.lineTo(o.x + Math.cos(o.a) * a, o.y + Math.sin(o.a) * a); x.stroke(); }
      else { o.x += (o.vx + Math.sin(o.t * 2 + o.s) * 46) * dt; o.y += o.vy * dt; o.a += o.va * dt; x.globalAlpha = .95; x.save(); x.translate(o.x, o.y); x.rotate(o.a); x.scale(1, Math.abs(Math.cos(o.t * 3 + o.s)) * .8 + .2); const r = o.r; x.beginPath(); if (o.k === 'p') { x.moveTo(0, r); x.bezierCurveTo(-r * 1.1, r * .1, -r * .7, -r, -r * .16, -r * .9); x.lineTo(0, -r * .62); x.lineTo(r * .16, -r * .9); x.bezierCurveTo(r * .7, -r, r * 1.1, r * .1, 0, r); } else x.rect(-r * .55, -r * .8, r * 1.1, r * 1.6); x.fill(); x.restore(); }
      return true;
    });
    x.globalAlpha = 1; if (this.p.length) requestAnimationFrame(q => this.run(q)); else this.on = false;
  }
}
const hanamaru = () => { const P = [], n = 9; for (let i = 0; i <= n; i++) { const a = i / n * 6.283 - 1.57, b = a - 6.283 / n / 2, r = 70, q = 92; if (!i) P.push(`M${r * Math.cos(a)} ${r * Math.sin(a)}`); else P.push(`Q${q * 1.12 * Math.cos(b)} ${q * 1.12 * Math.sin(b)} ${r * Math.cos(a)} ${r * Math.sin(a)}`); } return `<svg viewBox="-104 -104 208 208" aria-hidden="true"><path pathLength="1" d="M0 -62a62 62 0 1 1 -8 .5"/><path pathLength="1" d="${P.join('')}"/></svg>`; };

export function createReveal(root, { G, sfx, info, openStudent }) {
  root.innerHTML = '<canvas class="rv-board"></canvas><div class="rv-stage"></div><canvas class="rv-fx"></canvas><div class="rv-eraser"><i></i></div><div class="rv-tray"><span class="ck"><i></i><i></i><i></i><i></i></span><p class="rv-hint">タップで次へ</p><button class="btn w rv-skip">まとめて見る</button></div><p class="vh" aria-live="polite"></p>';
  const stage = $('.rv-stage', root), board = $('.rv-board', root), fx = new FX($('.rv-fx', root)), eraser = $('.rv-eraser', root), hint = $('.rv-hint', root), skipB = $('.rv-skip', root), live = $('.vh', root);
  let hurry = false, waiter = null, skipping = false, art = -1; const naps = new Set();
  const nap = ms => new Promise(r => { if (hurry) return r(); const f = () => { clearTimeout(t); naps.delete(f); r(); }, t = setTimeout(f, ms); naps.add(f); });
  const rush = () => { hurry = true; stage.classList.add('now'); for (const f of [...naps]) f(); }, tap = () => new Promise(r => { waiter = r; hint.classList.add('on'); });
  const poke = () => { sfx.unlock(); if (waiter) { const w = waiter; waiter = null; hint.classList.remove('on'); w(); } else rush(); };
  root.addEventListener('click', e => { if (e.target.closest('.rv-skip')) { skipping = true; rush(); if (waiter) poke(); } else if (!e.target.closest('button,a,.rv-sum')) poke(); });
  addEventListener('keydown', e => { if (!root.hidden && !document.querySelector('.sheet') && (e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button')) { e.preventDefault(); poke(); } });
  function paint(a) { const d = Math.min(devicePixelRatio || 1, 2); if (a === art && board.width === Math.round(innerWidth * d)) return; art = a; board.width = innerWidth * d; board.height = innerHeight * d; paintBoard(board, { art: a }); }
  addEventListener('resize', () => { if (!root.hidden) { const a = art; art = -1; paint(a); fx.size(); } });

  async function wipe() { if (!stage.firstChild) return; if (calm() || skipping) { stage.innerHTML = ''; return; } sfx.erase(); eraser.classList.add('on'); stage.classList.add('wipe'); const t = performance.now(); await new Promise(r => { const f = () => (performance.now() - t < 330 ? requestAnimationFrame(f) : r()); f(); }); eraser.classList.remove('on'); stage.innerHTML = ''; stage.classList.remove('wipe'); }
  const artHTML = (c, shiny) => { const u = src(c, true, shiny), s2 = src(c, false, shiny); return u ? `<div class="rv-art ${c.c ? 'cut' : 'print'}${shiny ? ' holo' + (c.x?.i || c.x?.u ? ' own' : '') : ''}"><div class="in"><img src="${esc(u)}" alt="" style="--r:${c.r || .75};background-image:url(${esc(s2)})" draggable="false">${c.c ? '' : '<i class="m a"></i><i class="m b"></i>'}</div></div>` : `<div class="rv-art word${shiny ? ' holo' : ''}"><div class="in">${hanamaru()}<b>${esc(c.k)}</b></div></div>`; };

  async function write(el, step) { // 1文字ずつ書く
    const l = $$('i', el), stick = node('<span class="rv-stick"></span>'), col = getComputedStyle(el).color; if (!calm()) stage.append(stick);
    for (const i of l) { i.classList.add('w'); if (hurry) continue; const b = i.getBoundingClientRect(); stick.style.transform = `translate(${b.left + b.width * .2}px,${b.top + b.height * .2}px)`; sfx.chalk(); await nap(step * .5); stick.style.transform = `translate(${b.right - b.width * .1}px,${b.bottom - b.height * .15}px)`; sfx.chalk(); fx.dust(b.left + b.width / 2, b.bottom, 4, col); await nap(step * .5); } stick.remove();
  }
  async function one(r, i, total) {
    const c = G.by.get(r.n), s = c.s, big = s >= 4 || r.wished || r.shiny, len = Math.max(4, [...c.name].length - (c.name.includes(' ') ? .5 : 0)), g = G.groups[c.g]; hurry = false; paint(s === 5 ? 1 : 0); fx.clear(); stage.className = `rv-stage s${s}${big ? ' big' : ''}`; stage.style.setProperty('--a', c.a);
    const [inf] = await Promise.all([Promise.race([info(), new Promise(f => setTimeout(f, 200))]), preload(c, true), r.shiny && preload(c, true, true)]), quote = inf?.[c.n]?.f.find(x => x[0] === 'ひとこと')?.[1] || '';
    if (big && !calm()) { // 前ぶれ
      const w = r.wished ? '指名した子が来ました' : s === 5 ? 'キーンコーンカーンコーン' : s === 4 ? 'ピンポンパンポーン' : '……おや？'; stage.innerHTML = `<div class="rv-call"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M20 26h16l22-16v50L36 44H20z"/><path class="v" d="M68 24q8 11 0 22M80 16q15 19 0 38M92 8q22 27 0 54"/></svg><p>${[...w].map((x, k) => `<i style="--i:${k}">${x}</i>`).join('')}</p></div>`;
      if (s === 5) sfx.chime(); else if (s === 4 || r.wished) sfx.pinpon(); else sfx.sparkle(); await nap(s === 5 ? 2500 : 1350); if (!hurry) { stage.innerHTML = '<div class="rv-flash"></div>'; sfx.whoosh(); await nap(170); }
    }
    stage.innerHTML = `${big ? '<div class="rv-rays"></div>' : ''}${artHTML(c)}<div class="rv-head"><span class="rv-st" aria-hidden="true">${Array.from({ length: s }, (_, k) => `<i style="--i:${k}">★</i>`).join('')}</span><span class="mag" style="--c:${esc(g.color)}">${esc(g.name)}</span></div>
      <h2 class="rv-name" style="--n:${len}" aria-label="${esc(c.name)}">${[...c.name].map(x => (x === ' ' ? '<u></u>' : `<i>${esc(x)}</i>`)).join('')}</h2>${c.yomi && c.yomi !== c.name ? `<p class="rv-yomi">${esc(c.yomi)}</p>` : ''}
      <div class="rv-foot">${quote ? `<p class="rv-q">${esc(quote)}</p>` : ''}${note(r, c)}</div>${total > 1 ? `<p class="rv-no">${i + 1}<small>/${total}</small></p>` : ''}`;
    live.textContent = `${c.name}、★${s}、${r.isNew ? '新しい転校生' : 'なかよし度アップ'}`; const a = $('.rv-art', stage); a.classList.contains('print') ? (sfx.whoosh(), setTimeout(() => sfx.magnet(), hurry ? 0 : 210)) : a.classList.contains('word') ? sfx.stroke(.4) : sfx.whoosh();
    if (big) { const b = a.getBoundingClientRect(); setTimeout(() => fx.burst(b.left + b.width / 2, b.top + b.height * .5, s === 5 ? 44 : 30, s === 5 ? ['#ff9fb2', '#ffe27a', '#9fd6ef', '#b9f0c5'] : s === 4 ? ['#ffe27a', '#fff'] : ['#9fd6ef', '#fff'], b.width * .34, b.width * .95), 60); sfx.ta(); if (s === 5) fx.fall('p', 70, ['#ffc4d2', '#ff9fb2', '#fff'], 5); else if (s === 4) fx.fall('c', 54, ['#ffe27a', '#ff9fb2', '#9fd6ef', '#fff'], 1.6); }
    await nap(big ? 330 : 190); const nm = $('.rv-name', stage); await write(nm, Math.min(130, 760 / len)); if (hurry) $$('i', nm).forEach(x => x.classList.add('w'));
    for (let k = 0; k < s; k++) { $$('.rv-st i', stage)[k].classList.add('w'); sfx.star(k); await nap(70); } stage.classList.add('done'); if (r.isNew) sfx.stamp(); await nap(160);
    if (r.shiny) { await nap(420); const f = node('<div class="rv-flash"></div>'); stage.append(f); sfx.up(); sfx.sparkle(); $('.rv-art', stage).outerHTML = artHTML(c, true).replace('rv-art ', 'rv-art re '); stage.append(node(`<p class="rv-shiny">色違い</p>`)); live.textContent = `${c.name}の色違いを手に入れました`; await nap(260); f.remove(); }
    hurry = false; if (!skipping) { await nap(big ? 450 : 60); hurry = false; await tap(); }
  }
  const note = (r, c) => (r.isNew ? `<div class="rv-note"><b class="stamp">転校生</b><span>出席番号 ${G.seatNo(c.n)}番${G.S.seats.includes(c.n) ? '・C組の席につきました' : ''}<small>とくい ${c.p.map((v, k) => [v, STATS[k]]).sort((x, y) => y[0] - x[0]).slice(0, 2).map(([v, k]) => `${k} <b>${v}</b>`).join('　')}</small></span></div>` : `<div class="rv-note"><b class="stamp b">再会</b><span class="gl"><span>なかよし度 <b>Lv.${1 + Math.floor(r.bond.to / 25)}</b>${r.bond.up ? '<em>アップ</em>' : ''}</span><span class="bar"><i style="--f:${r.bond.from}%;--v:${r.bond.to}%"></i></span></span><span class="tt">冒険<b>${r.times - 1 > ADV.plus ? '凸最大' : r.times - 1 + '凸'}</b></span></div>`);

  function summary(list, again) { // 10人ぶんのまとめ
    skipB.hidden = true; hint.classList.remove('on'); fx.clear(); paint(list.some(r => r.s === 5) ? 1 : 0); stage.className = 'rv-stage sum'; const news = list.filter(r => r.isNew).length;
    stage.innerHTML = `<div class="rv-sum"><h2 class="chalk">今日の転校生</h2><p class="chalk sub">新しい子 ${news}人${news < list.length ? `・再会 ${list.length - news}人` : ''}</p><div class="rv-grid">${list.map((r, i) => { const c = G.by.get(r.n); const tag = r.shiny ? '色違い' : r.wished ? '指名' : r.isNew ? '転校生' : '', p = r.times - 1, dup = !tag && p <= ADV.plus; return `<div style="--i:${i}"${dup ? ' class="dp"' : ''}>${card(c, { shiny: r.shiny, lazy: false, tag: dup ? p + '凸' : tag, sub: r.isNew ? '' : `<span class="pc-b">なかよし${r.bond.to >= 100 ? 'MAX' : ' ' + r.bond.to}</span>` })}</div>`; }).join('')}</div><div class="row"><button class="btn w" data-x="0">もどる</button><button class="btn" data-x="1"${G.S.coins < 10 ? ' disabled' : ''}>もう10回まわす</button></div></div>`;
    sfx.ta(); return new Promise(r => { stage.onclick = e => { const p = e.target.closest('.pc'), b = e.target.closest('[data-x]'); if (p) openStudent(+p.dataset.n); if (b) { sfx.tap(); stage.onclick = null; r(b.dataset.x === '1'); } }; });
  }
  return {
    async show(list, { fast = false } = {}) { // 戻り値 true なら「もう10回」
      root.hidden = false; root.classList.remove('out'); fx.size(); skipping = fast && list.length > 1; skipB.hidden = list.length < 2; const n = list.length; let again = false;
      for (let i = 0; i < n; i++) { const r = list[i]; if (skipping && !(r.s >= 4 || r.wished || r.shiny)) continue; const was = skipping; skipping = false; await one(r, i, n); if (was) skipping = true; await wipe(); }
      if (n > 1) again = await summary(list); root.classList.add('out'); await new Promise(r => setTimeout(r, calm() ? 0 : 240)); root.hidden = true; stage.innerHTML = ''; fx.clear(); return again;
    },
  };
}
