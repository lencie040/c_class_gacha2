// 挑戦の受付：今日の迷宮・天空の塔・今週の魔王・遠征と、終わったあとのごほうび画面
import { $, $$, esc, face, sheet, toast, gifts, addUp, GI } from '../ui.js';
import { ELEMENTS, MOBS } from './rules.js';
import { dayKey, daysBetween } from '../game.js';
import { MAZE, mazeOf, mazeTrial, mazeGift, needOf, TOWER, towerOf, towerGift, towerLv, RAID, raidOf, raidTrial, raidStep, raidGift, weekKey, EXP, placesOf, expScore, expGift } from './trial.js';
import { SETS, RARE } from './gear.js';
import { state, growOf, teamOf, setTeam, fighter, teamMight, bestTeam, addGear, topLv, lvTag } from './save.js';
import { gearTile, openGear } from './forge.js';
import { openPick } from './note.js';
const nf = n => Math.round(n).toLocaleString('ja-JP'), man = n => (n < 1e4 ? nf(n) : `${(n / 1e4).toFixed(n < 1e6 ? 1 : 0)}万`), el = k => `<span class="mag" style="--c:${ELEMENTS[k].c}">${ELEMENTS[k].k}</span>`;
export const cheer = G => (G.S.twl?.f === G.S.tw + 1 ? Math.min(.6, G.S.twl.n * .05) : 0); // 塔で同じ階に負けるたびに、応援で敵が5%ずつ弱くなる（60%まで）
export const nextFloor = (G, f = G.S.tw + 1) => { const T = towerOf(f), k = 1 + cheer(G); T.hp /= k; T.atk /= k; return T; };
export const mazeNow = G => Math.min(MAZE.max, Math.max(1, G.S.mz.r || G.S.mz.best || 1));
const rate = (a, b) => { const k = a / b; return k >= 1.25 ? ['余裕', 'g'] : k >= .95 ? ['ちょうどいい', 'b'] : k >= .75 ? ['手ごわい', 'y'] : ['かなり危険', 'r']; };
const versus = (a, b) => { const [t, c] = rate(a, b); return `<p class="vs ${c}"><span>チームの戦力<b>${nf(a)}</b></span><span>めやす<b>${nf(b)}</b></span><em>${t}</em></p>`; };

/* ---------- チームをえらぶ列 ---------- */
function teamRow(app, { key, day, T, box, onchange }) { // box の中に描く
  const { G, sfx } = app, p = teamOf(G, key, day), el_ = $('.tm-r', box); el_.innerHTML = `${Array.from({ length: 4 }, (_, i) => { const n = p[i]; if (n == null) return `<button class="av-as no" data-tm="${i}"><span>＋</span></button>`; const g = fighter(G, n, T, i, p); return `<button class="av-as" data-tm="${i}" style="--c:${g.R.c}">${g.feat ? '<i class="o">主役</i>' : ''}${face(g.c, { lazy: false, cls: 'sq' })}${lvTag(g.lv)}<b class="n">${esc(g.c.name)}</b><small>${ELEMENTS[g.el].k}・${g.R.k}</small></button>`; }).join('')}`;
  el_.onclick = e => { const b = e.target.closest('[data-tm]'); if (!b) return; sfx.tap(); const i = +b.dataset.tm; openPick(app, { title: 'チームに入れる子', sub: '主役の属性の子は、レベルが低くても強くなって戦えます', not: p, trial: T, sortBy: 'cp', onpick: m => { const q = p.slice(); if (i < q.length) q[i] = m; else q.push(m); setTeam(G, key, day, q); onchange(); } }); };
  return p;
}
const acts = '<div class="tm-a"><button class="btn s b" data-a="best">おすすめの4人にする</button><button class="btn s w" data-a="main">いつもの4人にする</button></div>';
const teamAct = (app, a, key, day, T, f) => { const { G, sfx } = app; if (a === 'best') { sfx.clack(); setTeam(G, key, day, bestTeam(G, T)); f(); } if (a === 'main') { sfx.tap(); setTeam(G, key, day, state(G).p); f(); } };

/* ---------- 今日の迷宮 ---------- */
export function openMaze(app, ctx) {
  const { G, sfx } = app, day = dayKey(), M = mazeOf(day); let r = mazeNow(G); const s = sheet('', { cls: 'gate mz', label: '今日の迷宮' });
  const draw = () => {
    const T = mazeTrial(M, r), top = Math.min(MAZE.max, G.S.mz.best + 1), first = G.S.mz.n > 0, p = teamOf(G, 'maze', day), g = mazeGift(M, r, first, () => .5), S = M.set != null && SETS[M.set];
    s.body.innerHTML = `<div class="gh" style="--z:${['#4b9440', '#2b8a78', '#5560c4', '#bf4d2c', '#6a4aa0'][M.zi]}"><small>今日の迷宮</small><h2>${esc(M.name)}</h2><p>ぬし <b>${esc(MOBS[M.boss].name)}</b></p></div>
    <ul class="rl"><li class="f"><i>主役</i><span>${el(M.el)}属性の子は、レベルが<b>${topLv(G)}</b>になって力も+35%</span></li><li class="g"><i>味方</i><span>${M.good.t}</span></li><li class="b"><i>敵</i><span>${M.bad.t}</span></li></ul>
    <div class="lvs"><button data-r="-1"${r > 1 ? '' : ' disabled'} aria-label="やさしくする">‹</button><span>難しさ <b>${r}</b><small>敵のレベル ${T.lv}${r > G.S.mz.best ? '・はじめて' : ''}</small></span><button data-r="1"${r < top ? '' : ' disabled'} aria-label="難しくする">›</button></div>
    <div class="tm-r"></div>${acts}${versus(teamMight(G, p, T), needOf(T))}
    <div class="pr"><p><b>クリアでもらえるもの</b>${first ? `<em>今日のボーナス${G.S.mz.n > 1 ? `　あと${G.S.mz.n}回ぶん` : ''}</em>` : '<small>今日のボーナスは受けとりました</small>'}</p>${gifts(g)}<p class="ge">${S ? `<span class="se" style="--s:${S.c}">${S.k}</span>の装備` : 'いろいろな装備'}　${g.gear.length}こ${first ? `（1つは${RARE[r > 2 ? 3 : 2].k}以上）` : ''}</p></div>
    <div class="row"><button class="btn" data-a="go">いどむ</button></div>${first && G.S.mz.n < 2 ? '' : first ? '<p class="note">休んだ日のボーナスは、3回ぶんまでたまります。</p>' : '<p class="note">このあとも、装備と魔石を集めに何度でもいどめます。</p>'}`;
    teamRow(app, { key: 'maze', day, T, box: s.body, onchange: draw });
  };
  draw(); s.body.addEventListener('click', e => { const b = e.target.closest('[data-r]'), a = e.target.closest('[data-a]')?.dataset.a; if (b) { sfx.tap(); G.S.mz.r = r = Math.min(Math.min(MAZE.max, G.S.mz.best + 1), Math.max(1, r + +b.dataset.r)); G.save(); draw(); } if (!a) return; teamAct(app, a, 'maze', day, mazeTrial(M, r), draw); if (a === 'go') { sfx.tap(); const p = teamOf(G, 'maze', day), T = mazeTrial(M, r); T.day = day; ctx.start(s, T, p); } }); return s;
}
/* ---------- 天空の塔 ---------- */
export function openTower(app, ctx) {
  const { G, sfx } = app, s = sheet('', { cls: 'gate tw', label: '天空の塔' }), f = G.S.tw + 1, T = nextFloor(G), A = state(G), c = cheer(G), a = teamMight(G, A.p, T), up = [f + 4, f + 3, f + 2, f + 1, f];
  s.body.innerHTML = `<div class="gh" style="--z:#4a7fd0"><small>どこまでも高くつづく</small><h2>天空の塔</h2><p>これまで <b>${G.S.tw}階</b></p></div><ol class="fl">${up.map(n => { const g = towerGift(n, () => .5), q = towerOf(n); return `<li class="${n === f ? 'now' : ''}${q.mid ? ' mid' : ''}"><b>${n}<small>階</small></b><span>${q.mid ? `${q.big ? '番人' : 'ぬし'} ${esc(MOBS[q.waves.at(-1).boss[0]].name)}` : `敵のレベル ${q.lv}`}</span>${gifts(g)}${g.gear ? '<i class="gb">装備</i>' : ''}</li>`; }).join('')}</ol>
  ${T.bad ? `<ul class="rl"><li class="b"><i>敵</i><span>${T.bad.t}</span></li></ul>` : ''}${versus(a, needOf(T))}${c ? `<p class="note ch">応援の力で、敵が<b>${Math.round(c * 100)}%</b>弱くなっています</p>` : ''}<div class="row"><button class="btn" data-a="go">${f}階にいどむ</button></div><p class="note">いつもの4人でいどみます。<b>${TOWER.fast}秒</b>より早く勝つと、2階ぶん進みます。負けても、同じ階なら敵が少しずつ弱くなります。</p>`;
  s.body.addEventListener('click', e => { if (e.target.closest('[data-a=go]')) { sfx.tap(); ctx.start(s, T, A.p); } }); return s;
}
/* ---------- 今週の魔王 ---------- */
export const raidWeek = G => { const w = weekKey(); if (G.S.rd.w !== w) G.S.rd = { w, best: 0, c: 0, top: G.S.rd.top || 0 }; return G.S.rd; };
export function openRaid(app, ctx) {
  const { G, sfx } = app, R = raidWeek(G), Q = raidOf(R.w), s = sheet('', { cls: 'gate rd', label: '今週の魔王' }), lv = () => Math.max(1, ...teamOf(G, 'raid', R.w).map(n => growOf(G, n).lv)), left = 7 - daysBetween(R.w, dayKey());
  const draw = () => {
    const T = raidTrial(Q, lv()), n = raidStep(R.best), nx = Math.min(RAID.steps, n + 1), a = n ? RAID.at(n) : 0, p = teamOf(G, 'raid', R.w);
    s.body.innerHTML = `<div class="gh" style="--z:#a03050"><small>今週の魔王　あと${left}日</small><h2>${esc(Q.name)}${esc(MOBS[Q.boss].name)}</h2><p>2分間で、どれだけダメージを与えられるか</p></div>
    <ul class="rl"><li class="f"><i>主役</i><span>${el(Q.el)}属性の子は、力が+50%</span></li><li class="g"><i>味方</i><span>${Q.good.t}</span></li></ul>
    <div class="rs"><p><span>今週の最高 <b>${man(R.best)}</b></span><em>${n}<small>／${RAID.steps}段</small></em></p><span class="bar"><i style="--v:${n >= RAID.steps ? 100 : (R.best - a) / (RAID.at(nx) - a) * 100}%"></i></span><small>${n >= RAID.steps ? 'さいごの段までとどきました！' : `つぎの段まで あと ${man(RAID.at(nx) - R.best)}`}</small><ol>${Array.from({ length: Math.min(4, RAID.steps - n) }, (_, i) => { const k = n + 1 + i, g = raidGift(k, () => .5); return `<li><b>${k}段</b><small>${man(RAID.at(k))}</small>${gifts(g)}${g.gear ? '<i class="gb">装備</i>' : ''}</li>`; }).join('')}</ol></div>
    <div class="tm-r"></div>${acts}<div class="row"><button class="btn" data-a="go">いどむ</button></div><p class="note">何度でもいどめます。ごほうびは、とどいた段ごとに週1回。月曜日に、つぎの魔王と入れかわります。</p>`;
    teamRow(app, { key: 'raid', day: R.w, T, box: s.body, onchange: draw });
  };
  draw(); s.body.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; teamAct(app, a, 'raid', R.w, raidTrial(Q, lv()), draw); if (a === 'go') { sfx.tap(); const T = raidTrial(Q, lv()); T.week = R.w; ctx.start(s, T, teamOf(G, 'raid', R.w)); } }); return s;
}
/* ---------- 遠征 ---------- */
export const trips = (G, now = Date.now()) => ({ back: G.S.ex.filter(x => x.t <= now).length, free: EXP.slots - G.S.ex.length });
export function openExped(app, change = () => {}) {
  const { G, sfx } = app, s = sheet('', { cls: 'gate ex', label: '遠征' }), day = dayKey(), PL = placesOf(day), mine = new Map(); let tm;
  const unit = n => { const g = growOf(G, n); return { n, s: g.c.s, el: g.el, tight: G.tight(n), b: G.bond(n) }; }, busy = () => new Set([...state(G).p, ...G.S.ex.flatMap(x => x.p), ...[...mine.values()].flat()]);
  const auto = P => { const no = busy(), l = G.owned().filter(n => !no.has(n)).map(unit).sort((a, b) => expScore(P, [b]) + (b.tight ? -7 : b.b * .03) - expScore(P, [a]) - (a.tight ? -7 : a.b * .03)); return l.slice(0, EXP.size).map(x => x.n); }; // 合う属性の子を先に。同じくらいなら、なかよし度がのびる子を先に
  const fill = () => { mine.clear(); for (const P of PL) if (!G.S.ex.some(x => x.i === P.i)) mine.set(P.i, auto(P)); };
  const left = t => { const m = Math.max(0, Math.ceil((t - Date.now()) / 6e4)); return m > 59 ? `${Math.floor(m / 60)}時間${m % 60}分` : `${m}分`; };
  const send = P => { const p = mine.get(P.i); if (!p?.length || p.length < EXP.size || G.S.ex.some(x => x.i === P.i)) return 0; const sc = expScore(P, p.map(unit)); G.S.ex.push({ i: P.i, g: P.g, name: P.name, p, sc, t: Date.now() + EXP.hours * 36e5 }); mine.delete(P.i); G.did('expd'); return 1; };
  const take = l => { const r = []; for (const x of l) { const k = G.S.ex.indexOf(x); if (k < 0) continue; G.S.ex.splice(k, 1); r.push(expGift({ g: x.g }, x.sc)); G.give(r.at(-1)); for (const n of x.p) G.addBond(n, EXP.bond); G.did('back'); } if (r.length) { sfx.coin(); toast(`おかえりなさい！ ${gifts(addUp(r))}<br>なかよし度が<b>+${EXP.bond}</b>`, { ms: 3200 }); } };
  const draw = () => {
    const now = Date.now(), done = G.S.ex.filter(x => x.t <= now), few = G.count() < EXP.size + 4; s.body.innerHTML = `<div class="gh" style="--z:#2b8f8a"><small>毎日かわる行き先</small><h2>遠征</h2><p>仲間が<b>${EXP.hours}時間</b>の旅へ。なかよし度 +${EXP.bond}</p></div>${PL.map(P => { const x = G.S.ex.find(q => q.i === P.i), ok = x && x.t <= now, p = x ? x.p : mine.get(P.i) || [], sc = x ? x.sc : expScore(P, p.map(unit)); return `<section class="xp${ok ? ' ok' : x ? ' on' : ''}"><h3>${esc(x ? x.name : P.name)}<small>${GI[x ? x.g : P.g][1]}${GI[x ? x.g : P.g][0]}</small></h3>${x ? '' : `<p>${P.els.map(el).join('')}の子がとくい</p>`}<div class="xf">${p.map(n => { const c = G.by.get(n), g = growOf(G, n); return c ? `<button data-sw="${P.i}:${n}"${x ? ' disabled' : ''} class="${!x && P.els.includes(g.el) ? 'fit' : ''}" aria-label="${esc(c.name)}">${face(c, { lazy: false, cls: 'sq' })}</button>` : ''; }).join('')}</div>${gifts(expGift({ g: x ? x.g : P.g }, sc))}${ok ? `<button class="btn s" data-tk="${P.i}">むかえる</button>` : x ? `<em>あと ${left(x.t)}</em>` : `<button class="btn s b" data-go="${P.i}"${p.length < EXP.size ? ' disabled' : ''}>送りだす</button>`}</section>`; }).join('')}
    <div class="row">${done.length ? '<button class="btn" data-a="take">まとめてむかえる</button>' : [...mine.values()].some(p => p.length >= EXP.size) ? '<button class="btn" data-a="all">まとめて送りだす</button>' : ''}</div><p class="note">${few ? `ギルドの仲間が${EXP.size + 4}人になると送りだせます。` : '冒険に出る4人のほかから、合う子を自動でえらんでいます。顔を押すと、別の子にかえられます。'}</p>`; clearTimeout(tm); tm = setTimeout(() => { if (s.isConnected) draw(); }, 30000);
  };
  fill(); draw(); const done = () => { G.commit(); fill(); draw(); change(); };
  s.body.addEventListener('click', e => {
    const b = q => e.target.closest(q); if (b('[data-tk]')) { take(G.S.ex.filter(x => x.i === +b('[data-tk]').dataset.tk)); done(); } if (b('[data-a=take]')) { take(G.S.ex.filter(x => x.t <= Date.now())); done(); }
    if (b('[data-go]')) { if (send(PL.find(P => P.i === +b('[data-go]').dataset.go))) sfx.gale?.(); G.commit(); draw(); change(); } if (b('[data-a=all]')) { let n = 0; for (const P of PL) n += send(P); if (n) { sfx.gale?.(); toast(`<b>${n}組</b>が旅に出ました。${EXP.hours}時間後に帰ってきます`); } G.commit(); draw(); change(); }
    if (b('[data-sw]')) { sfx.tap(); const [i, n] = b('[data-sw]').dataset.sw.split(':').map(Number); openPick(app, { title: '遠征に出す子', sub: `${PL.find(P => P.i === i).els.map(el).join('')}の子がとくいな場所です`, not: [...busy()], sortBy: 'bond', onpick: m => { const p = mine.get(i); p[p.indexOf(n)] = m; draw(); } }); }
  }); return s;
}

/* ---------- 終わったあと ---------- */
export function settle(app, W, T) { // 勝ち負けを記録して、ごほうびを渡す。画面に出す内容を返す
  const { G } = app, S = G.S, win = W.over === 'win', o = { win, T, got: [], gear: [], note: '' }, add = r => { const { gear, ...x } = r; o.got.push(G.give(x)); if (gear) o.gear.push(...gear); }, bond = v => { for (const u of W.units) G.addBond(u.n, v); o.bond = v; };
  if (T.kind === 'maze' && win) { const first = S.mz.n > 0; if (first) S.mz.n--; o.first = first; o.up = T.r > S.mz.best; S.mz.best = Math.max(S.mz.best, T.r); if (o.up) S.mz.r = Math.min(MAZE.max, T.r + 1); G.did('maze'); add(mazeGift(mazeOf(T.day), T.r, first)); bond(first ? 8 : 3); }
  if (T.kind === 'tower') { if (win && T.f === S.tw + 1) { const fast = T.time - W.left < TOWER.fast && T.f % 5 && (T.f + 1) % 5; o.floors = fast ? 2 : 1; for (let i = 0; i < o.floors; i++) add(towerGift(++S.tw)); S.twl = null; G.did('tower'); bond(2); } else if (!win) { S.twl = { f: T.f, n: S.twl?.f === T.f ? S.twl.n + 1 : 1 }; o.note = `応援の力で、つぎは敵が<b>${Math.round(cheer(G) * 100)}%</b>弱くなります`; } }
  if (T.kind === 'raid') { const R = raidWeek(G), old = R.best; o.score = Math.round(W.score); o.old = old; o.best = o.score > old; G.did('raid'); if (T.week === R.w) { R.best = Math.max(old, o.score); o.step = raidStep(R.best); o.from = R.c; for (let i = R.c + 1; i <= o.step; i++) add(raidGift(i)); R.c = Math.max(R.c, o.step); R.top = Math.max(R.top || 0, o.step); } else o.step = raidStep(o.score); bond(3); }
  o.over = addGear(G, o.gear); o.sum = addUp(o.got); G.commit(); return o;
}
export function showResult(app, W, o, { again, next, home, auto }) {
  const { G, sfx } = app, T = o.T, ok = o.win || T.kind === 'raid', head = T.kind === 'raid' ? (o.best ? '自己ベスト！' : 'おつかれさま！') : o.win ? 'クリア！' : 'まけてしまった…'; let tm = 0;
  const s = sheet(`<div class="rz ${ok ? 'win' : 'lose'}"><small>${esc(T.title)}${T.kind === 'maze' ? `　${T.sub}` : ''}</small><h2>${head}</h2>${T.kind === 'raid' ? `<p class="sc"><b>${nf(o.score)}</b><small>ダメージ</small></p><p>${o.step}段目${o.step > (o.from || 0) ? `<em>+${o.step - o.from}段</em>` : ''}${o.best ? '' : `（今週の最高 ${nf(o.old)}）`}</p>` : ''}${o.floors > 1 ? '<p><em>早い！ 2階ぶん進みました</em></p>' : ''}${o.first ? '<p><em>今日のボーナス</em></p>' : ''}${o.up && T.r < MAZE.max ? `<p>難しさ<b>${T.r + 1}</b>にいどめるようになりました</p>` : ''}</div>
  ${Object.keys(o.sum).length ? gifts(o.sum, { name: true }) : ''}${o.gear.length ? `<div class="gl-g new">${o.gear.sort((a, b) => b.r - a.r).map((g, i) => gearTile(g, { cls: 'in' }).replace('style="', `style="--i:${i};`)).join('')}</div>` : ''}${o.over ? `<p class="note">持ちものがいっぱいなので、弱い装備を魔石<b>${o.over}</b>にかえました</p>` : ''}
  <div class="rz-u">${W.units.map(u => { const g = growOf(G, u.n); return `<span>${face(u.c, { lazy: false, cls: 'sq' })}<b>Lv${g.lv}</b>${u.lv0 < g.lv ? `<em>+${g.lv - u.lv0}</em>` : ''}</span>`; }).join('')}</div>${o.bond ? `<p class="bn">${GI.wish[1]}なかよし度 +${o.bond}</p>` : ''}${o.note ? `<p class="note ch">${o.note}</p>` : ''}${ok ? '' : `<ul class="dots"><li>装備をきたえる・レベルを上げる・覚醒する</li><li>${T.kind === 'maze' ? '主役の属性の子を入れる、難しさを下げる' : 'きずなを深めて、みんなの力を上げる'}</li></ul>`}
  <div class="row"><button class="btn w" data-a="home">もどる</button>${next ? `<button class="btn" data-a="next"><span>${next.t}</span>${auto ? '<small></small>' : ''}</button>` : `<button class="btn" data-a="again">もう一度</button>`}</div>${next && T.kind === 'maze' ? '<div class="row"><button class="btn s w" data-a="again">同じ難しさをもう一度</button></div>' : ''}`, { cls: 'small gate res', label: '結果', onclose: () => { clearInterval(tm); if (!s.to) home(); } });
  const act = a => { clearInterval(tm); if (s.to) return; s.to = a === 'home' ? 0 : 1; s.shut(); if (a === 'next') setTimeout(next.f, 60); if (a === 'again') setTimeout(again, 60); };
  s.body.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a, g = e.target.closest('.gt'); if (g) { clearInterval(tm); $('.row .btn small', s.body)?.remove(); sfx.tap(); openGear(app, G.S.gear.find(x => x.i === +g.dataset.g)); } if (a) { sfx.tap(); act(a); } });
  if (auto && next) { let n = 4; const el = $('[data-a=next] small', s.body), f = () => { el.textContent = `${--n}秒後に進みます`; if (n <= 0 && !document.hidden) act('next'); }; f(); tm = setInterval(f, 1000); } return s;
}
