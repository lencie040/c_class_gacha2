// 入口：画面の切りかえと、ガチャのページ
import { createGame } from './game.js';
import { RULES as R, RANK, rankName, rankFull } from './rules.js';
import { openGuild, guildName } from './guild.js';
import { $, $$, esc, face, stars, coin, gifts, icon, toast, sheet, node, preload, src, calm, sheetOpen } from './ui.js';
import { setVars } from './rune.js';
import { ELEMENTS } from './adv/rules.js';
import { mazeOf } from './adv/trial.js';
import { sfx } from './sfx.js';
import { createReveal } from './reveal.js';

setVars();
const D = await (await fetch('data/chars.json')).json(), G = createGame(D);
let infoP; const info = () => (infoP ||= fetch('data/info.json').then(r => r.json()).catch(() => { infoP = null; return null; }));
const view = $('#view'), top = $('.top'), MACH = [{ g: null, name: 'ぜんぶ', color: '#e5483a' }, ...D.groups.map((g, i) => ({ g: i, name: g.name, color: g.color }))].map(m => ({ ...m, n: G.pool(m.g).length }));
const WIDE = matchMedia('(min-width:900px),(min-width:600px) and (max-height:520px)'); // 横に広い画面（スマホの横向きもふくむ）
let tab = '', mi = 0, busy = false, ready = false, scene, reveal, making;
sfx.on = !!G.S.opt.sound; sfx.vib = !!G.S.opt.vib;

/* ---------- 画面の切りかえ ---------- */
const TABS = [['adv', '冒険'], ['gacha', 'ガチャ'], ['album', '図鑑']], pages = {}, load = { adv: () => import('./adv.js'), album: () => import('./album.js') };
$('#nav').innerHTML = TABS.map(([k, n]) => `<button data-t="${k}"><span>${icon[k]}</span>${n}</button>`).join('');
$('#menu').innerHTML = icon.menu;
const openStudent = async (n, o) => (await import('./student.js')).openStudent(app, n, o);
const app = { G, D, sfx, info, icon, openStudent, go, news, openGuild: o => openGuild(app, o), pageTop: () => scrollTo(0, 0), refresh() { drawTop(); drawWish(); }, get tab() { return tab; } };
async function go(t, arg) {
  if (busy || !TABS.some(x => x[0] === t)) return; const same = tab === t; if (!same) pages[tab]?.hide?.(); tab = t; document.body.dataset.tab = t; for (const b of $$('#nav button')) b.toggleAttribute('aria-current', b.dataset.t === t); for (const [k] of TABS) $('#p-' + k).hidden = k !== t;
  if (location.hash.slice(1) !== t) history.replaceState(history.state, '', '#' + t); scene?.pause(t !== 'gacha'); if (!same) scrollTo(0, 0);
  if (t === 'gacha') { drawWish(); await (making ||= makeScene()); if (tab === t) { scene.pause(false); fit(); } return; } if (!pages[t]) { const m = await load[t](); pages[t] = m.mount($('#p-' + t), app); } if (tab === t) pages[t].show(arg);
}
$('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !busy) { sfx.tap(); go(b.dataset.t); } }); $('#plate').addEventListener('click', () => { sfx.tap(); openGuild(app); });

/* ---------- 上の札・コイン ---------- */
let shown = G.S.coins; const left = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function drawTop() {
  const k = G.ready(); $('#plate').innerHTML = `<b>${guildName(G)}</b>${k ? `<i class="dot">${k}</i>` : ''}`; $('#nav [data-t=gacha]').classList.toggle('new', G.S.coins >= 10 && tab !== 'gacha'); const c = $('#coin'), v = G.S.coins; $('b', c).textContent = v; if (v !== shown) { c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop'); shown = v; } const n = G.nextCoin(); $('small', c).textContent = n ? `+1まで ${left(n)}` : '';
  c.setAttribute('aria-label', `コイン ${v}枚`); for (const b of $$('.g-go [data-x]')) b.classList.toggle('lack', v < +b.dataset.x);
}
G.on(drawTop); $('#coin').addEventListener('click', () => { sfx.tap(); const s = sheet(`<h2>コイン</h2><p class="lead">いま <b>${coin(G.S.coins)}枚</b>。1枚で1回まわせます。</p><ul class="dots"><li>待つと<b>${R.coins.regenMin}分に1枚</b>もどります（${R.coins.regenMax}枚まで）</li><li>1日の最初に<b>+${R.coins.daily}枚</b></li><li><b>今日の依頼</b>をこなすと、1日に10枚くらい</li><li><b>迷宮・塔・魔王・遠征</b>と、<b>天空クエスト</b>の達成でもらえます</li><li>島の敵がときどき落とします（1日${R.drop.day}枚まで）</li></ul><div class="row"><button class="btn">今日の依頼を見る</button></div>`, { cls: 'small', label: 'コイン' }); $('.btn', s.body).onclick = () => { s.shut(); setTimeout(() => openGuild(app), 60); }; });
function tick() { // 日が変わったら、その日の分を受けとって、今日の依頼を見せる
  const g = G.tick(); if (g) { const play = document.body.matches('.adv-play,.playing') || sheetOpen(); toast(`<b class="stamp">女神の恵み</b> ${gifts({ coin: g.coin })}${g.late ? `<br>きのうの依頼のごほうびも<b>${g.late}件</b>とどけました` : ''}`, { ms: 3600 }); sfx.seal(); if (G.S.pulls && !play) setTimeout(() => { if (!sheetOpen()) openGuild(app, { day: g }); }, 500); } drawTop();
}
function news() { // 達成のお知らせ
  const l = G.news.splice(0), play = document.body.classList.contains('adv-play'); if (!l.length) return; const t = l.filter(x => x.k === 'task'), r = l.filter(x => x.k === 'rank').at(-1), b = l.filter(x => x.k === 'bond'); if (r) { toast(`ギルドランクが<b>${rankFull(r.r)}</b>に上がりました ${gifts(r.r % 5 === 1 ? RANK.big : RANK.up)}`, { ms: 3800 }); sfx.fanfare(); }
  if (t.length) toast(`<b class="stamp">依頼達成</b> ${esc(t[0].t)}${t.length > 1 ? `　ほか${t.length - 1}件` : ''}`, play ? { ms: 3200 } : { ms: 4600, act: 'うけとる', on: () => openGuild(app) }); if (b.length) { toast(`<b>${esc(G.by.get(b[0].n).name)}</b>${b.length > 1 ? `たち${b.length}人` : ''}とのなかよし度が最大に！<br>みんなの力が<b>+${(b.length * R.bond.power * 100).toFixed(1)}%</b>`, { ms: 4200 }); sfx.sparkle(); } drawTop();
}
let begun = false; setInterval(() => { if (begun && !document.hidden) tick(); }, 1000);

/* ---------- ガチャのページ ---------- */
$('#p-gacha').innerHTML = `<p class="g-load">準備中…</p><button class="g-wish" id="wish"></button><div class="g-hint" aria-hidden="true"><svg viewBox="-60 -60 120 120"><path d="M-46 20A50 50 0 0 1 36-35M36-35l-17-3M36-35l3 17"/></svg></div>
<div class="g-ctl"><div class="g-chips" role="tablist" aria-label="マシンをえらぶ">${MACH.map((m, i) => `<button class="mag" role="tab" data-m="${i}" style="--c:${esc(m.color)}">${esc(m.name)}<small></small></button>`).join('')}</div>
<div class="g-go"><button class="btn y" data-x="1"><span>1回まわす</span><small>${coin(1)}</small></button><button class="btn" data-x="10"><span>10回まわす</span><small>${coin(10)}</small></button></div><p class="g-info"></p></div>`;
function drawWish() {
  const w = G.S.wish, el = $('#wish'), c = w && G.by.get(w.n), p = w && G.price(); el.classList.toggle('full', !!w && w.pt >= p);
  el.innerHTML = w ? `${face(c, { lazy: false })}<span class="t"><span class="a"><em>指名</em>${esc(c.name)} ${stars(c.s)}</span><span class="bar"><i style="--v:${w.pt / p * 100}%"></i></span><span class="b">${w.pt >= p ? '次の1回で かならず来ます' : `あと <b>${p - w.pt}</b> でかならず来る${MACH[mi].g != null && MACH[mi].g !== c.g ? '<i>いまのマシンには入っていません</i>' : ''}`}</span></span>` : '<span class="q">？</span><span class="t"><span class="a"><em>指名</em>会いたい子はいますか？</span><span class="b">えらんでおくと、まわすほど近づきます</span></span>';
  const n = R.pity - G.S.pity; $('.g-info').innerHTML = G.S.pulls ? `あと<b>${n}回</b>以内に★5<button id="odds">出る割合</button>` : `まずは10回まわして、仲間をむかえよう<button id="odds">出る割合</button>`; $('.g-hint').hidden = G.S.pulls > 3 || busy;
  for (const [i, b] of $$('.g-chips button').entries()) { b.setAttribute('aria-selected', i === mi); $('small', b).textContent = `${G.pool(MACH[i].g).filter(c => G.has(c.n)).length}/${MACH[i].n}`; }
}
$('#wish').addEventListener('click', () => { if (busy) return; sfx.tap(); G.S.wish ? openStudent(G.S.wish.n) : go('album', { wish: 1 }); });
const faces = m => { const l = G.pool(m.g).filter(c => c.i), d = Math.floor(Date.now() / 864e5); return [5, 4, 3, 2, 1].flatMap(s => { const q = l.filter(c => c.s === s); return q.map((_, i) => q[(i * 7 + d) % q.length]); }).filter((c, i, a) => a.indexOf(c) === i && (m.g != null || a.findIndex(x => x.g === c.g) === i)).slice(0, 3).map(c => src(c)); };
async function setMachine(i, dir = 1) { if (busy || !ready || i === mi) return; mi = i; const m = MACH[i]; sfx.tap(); drawWish(); $$('.g-chips button')[i].scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); busy = true; await scene.setMachine({ color: m.color, name: m.name, sub: `${m.n}人のなかから`, faces: faces(m), rates: G.stars(G.pool(m.g)), dir }); busy = false; }
$('.g-chips').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) setMachine(+b.dataset.m, +b.dataset.m > mi ? 1 : -1); });
$('.g-go').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) play(+b.dataset.x); });
$('.g-info').addEventListener('click', e => { if (e.target.id === 'odds') odds(); });
function odds() {
  const m = MACH[mi], r = G.stars(G.pool(m.g)), n = s => G.pool(m.g).filter(c => c.s === s).length; sfx.tap();
  sheet(`<h2>出る割合<small>${esc(m.name)}</small></h2><table class="tb"><tr><th>★</th><th>割合</th><th>人数</th></tr>${r.map(([s, p]) => `<tr><td>${stars(s)}</td><td>${(p * 100).toFixed(1)}%</td><td>${n(s)}人</td></tr>`).join('')}</table><ul class="dots"><li>10回まわすと、★${R.tenMin}以上が1人は来ます</li><li>${R.pity}回以内に、かならず★5が来ます</li><li>指名した子は、同じ★の中で${R.wish.share * 100}%の確率でえらばれます。まわすたびに${R.wish.pull}、迷宮や依頼でさらにゲージがたまり、満タンになると次の1回でかならず来ます</li><li>同じ子がまた来ると、冒険で<b>凸</b>が進み、なかよし度も上がります</li></ul>`, { label: '出る割合' });
}

/* 1回・10回まわす */
async function play(times, drag = false) {
  if (busy || !ready) return; sfx.unlock();
  if (G.S.coins < times) { sfx.ng(); scene.jam(); scene.springBack(); toast(`コインがあと<b>${times - G.S.coins}枚</b>たりません`, { act: '今日の依頼', on: () => openGuild(app) }); return; }
  busy = true; document.body.classList.add('playing'); $('.g-hint').hidden = true; const m = MACH[mi], res = G.pull(times, m.g), fast = !!G.S.opt.fast, first = G.S.pulls === times; scene.speed = fast ? 2.4 : 1;
  for (const r of res) preload(G.by.get(r.n), true); document.fonts?.load('700 40px "Kaisei Decol"', res.map(r => { const c = G.by.get(r.n); return c.name + c.yomi + c.k; }).join('')).catch(() => {}); // 絵と名前の文字を先に読んでおく
  let again = false;
  try {
    if (!drag) await scene.coin(); scene.lean(false); await scene.turn(scene.angle);
    const look = res.map(r => (r.s >= 4 && Math.random() < .4 ? 2 + (Math.random() * (r.s - 2) | 0) : r.s)); // ときどき、開ける前に色が変わる
    for (let i = 0; i < times; i++) { await scene.drop(look[i]); if (i < times - 1) await scene.wait(times > 5 ? 70 : 0); } await scene.settle();
    const hi = times === 1 ? 0 : res.reduce((a, r, i) => (r.s > res[a].s ? i : a), 0), s = res[hi].s; await scene.wait(times === 1 ? 120 : 320);
    if (times === 1 || s >= 4) { await scene.lift(hi, look[hi]); if (look[hi] !== s) { sfx.shake(); await scene.wobble(1, 0, .15); await scene.wait(120); sfx.up(); await scene.wobble(1.4, s, .8); } if (s >= 4) { sfx.shake(); await scene.wobble(1.2, 0, .8); if (s === 5) { await scene.wait(110); sfx.shake(); await scene.wobble(1.7, 0, 1); } } else await scene.wait(90); await scene.open(s); }
    $('#flash').className = 's' + s; await new Promise(r => setTimeout(r, calm() ? 0 : 130)); setTimeout(() => { $('#flash').className = 'end'; }, 60); again = await reveal.show(res, { fast });
  } catch (e) { console.error(e); }
  $('#flash').className = ''; scene.speed = 1; scene.clearDesk(); scene.refill(); scene.lean(true); busy = false; document.body.classList.remove('playing'); drawWish(); drawTop(); fit(); news();
  if (again) return play(10); if (res.some(r => r.wished)) toast('指名した子が来ました。次の子を指名できます', { act: 'えらぶ', on: () => go('album', { wish: 1 }) }); else if (first) toast(`仲間が<b>${G.count()}人</b>になりました。推しをえらんで冒険へ！`, { act: '冒険へ', on: () => go('adv'), ms: 8000 });
}

/* つまみをなぞって回す・横になぞってマシンを変える */
let dr = null, sw = null;
view.addEventListener('pointerdown', e => { if (busy) { scene.speed = 4; return; } if (tab !== 'gacha' || !ready) return; const k = scene.knobAt(), x = e.clientX - k.x, y = e.clientY - k.y; if (Math.hypot(x, y) < k.r * 1.4) { dr = { a: Math.atan2(y, x), sum: 0, t: performance.now(), done: 0 }; view.setPointerCapture(e.pointerId); sfx.unlock(); } else sw = { x: e.clientX, y: e.clientY }; });
view.addEventListener('pointermove', e => {
  if (!dr) { const k = scene?.knobAt?.(); if (e.pointerType === 'mouse' && scene) { scene.parallax(e.clientX / innerWidth - .5, .5 - e.clientY / innerHeight); view.style.cursor = !busy && Math.hypot(e.clientX - k.x, e.clientY - k.y) < k.r * 1.4 ? 'grab' : ''; } return; } if (dr.done) return;
  const k = scene.knobAt(), a = Math.atan2(e.clientY - k.y, e.clientX - k.x); let d = a - dr.a; d -= Math.round(d / 6.28319) * 6.28319; dr.a = a; dr.sum = Math.max(0, dr.sum + d);
  if (dr.sum > .25 && !dr.coin) { if (G.S.coins < 1) { dr.done = 1; play(1); return; } dr.coin = 1; scene.coin(); } scene.setAngle(dr.sum); if (dr.sum > 4.4) { dr.done = 1; play(1, true); }
});
const endDrag = e => { if (dr) { const d = dr; dr = null; if (!d.done) { if (d.sum < .2 && performance.now() - d.t < 400) play(1); else scene.springBack(); } } if (sw) { const x = e.clientX - sw.x, y = e.clientY - sw.y; sw = null; if (Math.abs(x) > 46 && Math.abs(x) > Math.abs(y) * 1.4) { const n = mi + (x < 0 ? 1 : -1); if (MACH[n]) setMachine(n, x < 0 ? 1 : -1); } } };
view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', () => { if (dr && !dr.done) scene.springBack(); dr = sw = null; });
addEventListener('keydown', e => { if (tab !== 'gacha' || busy || sheetOpen() || e.target.closest?.('button,input') || e.metaKey || e.ctrlKey) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); play(1); } const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && MACH[mi + d]) setMachine(mi + d, d); });

/* 設定など */
$('#menu').addEventListener('click', async () => { if (busy) return; sfx.tap(); (await import('./menu.js')).openMenu(app); });

/* ガチャの3Dは、はじめてガチャを開いたときに作る */
const board = () => { const M = mazeOf(); return [M.name, `主役は${ELEMENTS[M.el].k}属性`]; };
async function makeScene() {
  const wantFonts = Promise.race([Promise.all(['700 60px "Kaisei Decol"', '900 60px "Zen Maru Gothic"'].map(f => document.fonts?.load(f, 'C組ガチャ今日の迷宮主役属性月火水木金土一二三四五六七八九十銅銀伝説まわすと仲間が召喚されるぜんぶ1回コイン'))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  try { const { createScene } = await import('./scene.js'); scene = createScene(view, { sfx, still: calm() }); app.scene = scene; } catch (e) { console.warn('3Dなしで動かします', e); scene = flat; document.body.classList.add('flat'); view.insertAdjacentHTML('afterend', `<svg class="g-flat" viewBox="0 0 240 420" aria-hidden="true"><rect x="22" y="6" width="196" height="66" rx="12" fill="#e2b04a"/><rect x="28" y="12" width="184" height="54" rx="8" fill="var(--c)"/><text x="120" y="48" text-anchor="middle" fill="#fff" font-size="24" font-weight="900"></text><rect x="26" y="98" width="188" height="120" fill="#e8f6ff" opacity=".5"/>${Array.from({ length: 26 }, (_, i) => `<g transform="translate(${46 + (i % 6) * 29 + (Math.floor(i / 6) % 2) * 9},${202 - Math.floor(i / 6) * 25}) rotate(${i * 67 % 90 - 45})"><circle r="14" fill="${['#e8557a', '#43a9ea', '#a55fe6', '#f7b718', '#dfe6f2'][i * 7 % 5]}"/><path d="M-14 0h28" stroke="#e2b04a" stroke-width="4"/><path d="M-6-7a9 9 0 0 1 7-3" stroke="#fff"/></g>`).join('')}<rect x="14" y="78" width="212" height="24" rx="11" fill="#e2b04a"/><rect x="16" y="214" width="208" height="16" rx="8" fill="#e2b04a"/><path d="M22 230h196v170a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10z" fill="#eef1f7"/><rect x="38" y="242" width="164" height="156" rx="9" fill="var(--c)"/><rect x="78" y="340" width="84" height="54" rx="4" fill="#2b2a2e"/><circle cx="120" cy="290" r="40" fill="#e2b04a"/><circle cx="120" cy="290" r="33" fill="#17335f"/><g class="kn"><rect x="88" y="281" width="64" height="18" rx="9" fill="#ffd968"/><circle cx="120" cy="290" r="8" fill="#e8557a"/></g></svg>`); }
  drawWish(); fit(); scene.start(); await wantFonts; scene.drawBoard({ lines: board() }); fit();
  const m0 = MACH[mi]; await scene.setMachine({ color: m0.color, name: m0.name, sub: `${m0.n}人のなかから`, faces: faces(m0), rates: G.stars(G.pool(m0.g)) }); ready = true; document.body.classList.add('g-ok');
}

/* ---------- はじまり ---------- */
function fit() { if (!scene || tab !== 'gacha') return; const b = top.getBoundingClientRect().bottom, w = $('#wish').getBoundingClientRect(), c = $('.g-ctl').getBoundingClientRect(), wide = WIDE.matches, side = wide && innerHeight < 521; scene.layout({ left: side ? $('.g-chips').getBoundingClientRect().right + 12 : 0, right: side ? innerWidth - w.left + 10 : 0, bar: wide ? b : w.bottom, top: (wide ? b : w.bottom) + (wide ? 26 : 12), bottom: side ? 8 : innerHeight - (wide ? $('.g-go').getBoundingClientRect().top - 18 : c.top - 6) }); const k = scene.knobAt(), h = $('.g-hint'); h.style.width = k.r * 3.1 + 'px'; h.style.transform = `translate(${k.x - k.r * 1.55}px,${k.y - k.r * 1.55}px)`; }
const flat = { layout(p) { const g = $('.g-flat'); if (g) Object.assign(g.style, { top: p.top + 6 + 'px', height: Math.max(150, innerHeight - p.top - p.bottom - 12) + 'px' }); }, start() {}, pause(v) { $('.g-flat')?.classList.toggle('off', v); }, parallax() {}, setAngle() {}, knobAt() { const b = $('.g-flat .kn')?.getBoundingClientRect(); return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2, r: Math.max(b.width, b.height) * .62 } : { x: innerWidth / 2, y: innerHeight * .55, r: 70 }; }, async setMachine({ color, name }) { const g = $('.g-flat'); if (g) { g.style.setProperty('--c', color); $('text', g).textContent = name; } }, async coin() { sfx.coin(); }, async turn() { const k = $('.g-flat .kn'); k?.animate([{ transform: 'none' }, { transform: 'rotate(360deg)' }], { duration: 500, easing: 'ease-in-out' }); for (let i = 0; i < 8; i++) { sfx.click(); await flat.wait(50); } sfx.clunk(); }, async springBack() {}, async jam() {}, async lean() {}, async drop() { sfx.drop(); }, async settle() {}, async lift() {}, async wobble() {}, async open() { sfx.pop(); }, clearDesk() {}, refill() {}, wait: ms => new Promise(r => setTimeout(r, ms)), drawBoard() {}, poke() {} };
reveal = createReveal($('#rv'), { G, sfx, info, openStudent });
drawTop(); drawWish();
{ // Safari は、見た目の指定（CSS）がそろう前に動きだすことがある。位置を測る前に、そろうのを待つ
  const css = $$('link[href^="css/"]'), root = getComputedStyle(document.documentElement); for (let i = 0; i < 600 && !(css.every(l => l.sheet) && root.getPropertyValue('--ink')); i++) await new Promise(r => setTimeout(r, 16));
}
const h0 = location.hash.slice(1); drawTop(); await go(TABS.some(t => t[0] === h0) ? h0 : G.S.pulls ? 'adv' : 'gacha'); document.body.classList.add('ready');
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== tab) TABS.some(t => t[0] === h) ? go(h) : history.replaceState(history.state, '', '#' + tab); });
new ResizeObserver(() => fit()).observe(document.documentElement); addEventListener('resize', fit); let day = new Date().getDate(); setInterval(() => { if (new Date().getDate() !== day) { day = new Date().getDate(); if (ready) scene.drawBoard({ lines: board() }); } }, 30000);
{ const m = G.S.moved; if (m) { delete G.S.moved; G.save(); await new Promise(r => { const s = sheet(`<h2>冒険が中心になりました</h2><p class="lead">C組タブ・闘技場・色違いはおわり、毎日あそべる冒険にうまれかわりました。これまでの記録は、こうなります。</p><ul class="dots"><li>仲間・コイン・指名・なかよし度・レベル・凸は<b>そのまま</b></li><li>闘技場のランク → ギルドランク<b>${rankFull(G.rank().r)}</b></li>${m.odd ? `<li>色違い<b>${m.odd}人</b> → ${gifts({ coin: m.coin })}</li>` : ''}${m.hard ? `<li>竜の試練<b>${m.hard}回</b> → ${gifts({ star: m.star })}（レベルの上限を上げる星）</li>` : ''}</ul><div class="row"><button class="btn">はじめる</button></div>`, { cls: 'small', label: 'お知らせ', onclose: r }); $('.btn', s.body).onclick = () => s.shut(); }); await new Promise(r => setTimeout(r, 200)); } }
begun = true; tick(); setTimeout(info, 1500); addEventListener('storage', e => { if (e.key === 'cgacha2_save' && !busy) { G.load(); G.emit(); drawWish(); } }); // 別のタブで進めたぶんを反映
const fresh = D.chars.filter(c => c.d), latest = fresh.reduce((a, c) => (c.d > a ? c.d : a), ''); if (latest && latest !== G.S.seen) { if (G.S.pulls) { const l = fresh.filter(c => c.d > (G.S.seen || '')); toast(`新しいキャラが<b>${l.length}人</b>ふえました`, { act: '見る', ms: 6000, on: () => go('album', { fresh: 1 }) }); } G.S.seen = latest; G.save(); }
app.reveal = reveal; window.app = app;
