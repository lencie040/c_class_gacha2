// 冒険「天空クエスト」：旅立ちの前のひとときと、空の島での戦い
import { $, $$, esc, face, node, sheet, sheetOpen, toast, calm, icon, gifts } from './ui.js';
import { openGuild } from './guild.js';
import { RULES } from './rules.js';
import { ADV, ROLES, moves, level } from './adv/rules.js';
import { ZONES, QUESTS, openTo, questLv } from './adv/maps.js';
import { createWorld } from './adv/core.js';
import { state, plusOf, growOf, suggest, lvTag, gearOf, fighter, partyMight } from './adv/save.js';
import { sumGear, GEAR } from './adv/gear.js';
import { TOWER, RAID, raidStep } from './adv/trial.js';
import { openMaze, openTower, openRaid, openExped, settle, showResult, nextFloor, mazeNow, raidWeek, trips } from './adv/gate.js';
import { openForge } from './adv/forge.js';
import { openNote, openPick } from './adv/note.js';
import { createHud } from './adv/hud.js';
import { createAdvSound } from './adv/song.js';
const LOCK = '<svg viewBox="0 0 20 20"><path d="M6 9V6.500a4 4 0 0 1 8 0V9M4.500 9h11v8h-11z"/></svg>';
export function mount(root, app) {
  const { G, sfx } = app, still = calm(), touch = matchMedia('(pointer:coarse)').matches || innerWidth < 700, snd = createAdvSound(sfx, () => G.S.opt.bgm !== 0);
  root.innerHTML = `<canvas class="av-3d" aria-hidden="true"></canvas><p class="av-load"><b>空の島へむかっています…</b></p>
  <div class="av-lobby" hidden><div class="av-h"><h1 class="lore">天空クエスト</h1><div class="av-q"></div></div><div class="av-z" role="group" aria-label="行き先の島"></div><div class="av-pick" hidden></div><div class="av-b"><div class="av-m" role="group" aria-label="毎日の挑戦"></div><div class="av-p"></div><div class="av-go"><button class="btn" data-a="go"><span>出発する</span><small></small></button></div></div></div><div class="ah" hidden></div>`;
  const q = s => $(s, root), lobby = q('.av-lobby'), hudEl = q('.ah'), cv = q('.av-3d'); let view = null, hud = null, W = null, mode = 'none', raf = 0, last = 0, on = false, key = '', born = 0, dirty = 0, got = null, building = null, inf = null, trip = 0, kc = 0, bk = 0;
  const opt = () => state(G), A = () => state(G);

  /* ---------- 計算の世界を作る ---------- */
  const partyKey = (a = A()) => [G.S.born, a.p.map(n => `${n}:${plusOf(G, n)}:${G.tight(n) ? 1 : 0}`).join(), a.q, a.z].join('|');
  function build(T = null, team = A().p) { // T=迷宮・塔・魔王（なければ島の冒険）
    const a = A(); a.z = Math.min(a.z, openTo(a.q)); W = createWorld({ party: team.map((n, i) => { const f = fighter(G, n, T, i, team); return { c: f.c, xp: a.xp[n] || 0, plus: f.plus, gear: f.b, cap: f.cap, sync: f.sync, moves: moves(f.c, inf || undefined) }; }), quest: { i: a.q, n: a.k }, zone: a.z, trial: T, auto: !!a.auto, bond: G.bondPower() }); for (const u of W.units) u.lv0 = level(u.xp).lv; W.luck = !T && G.dropLeft() > 0 ? RULES.drop.rate : 0; kc = 0; key = partyKey(); born = G.S.born; dirty = 0;
    view.setWorld(W, u => ({ tight: G.tight(u.n), color: G.groups[u.c.g].color })); hud.bind(W);
  }
  function save() { if (!W || born !== G.S.born || W.fake) return; const a = A(); for (const u of W.units) if (u.xp > (a.xp[u.n] || 0)) a.xp[u.n] = u.xp; if (!W.trial) { if (W.quest.i > a.q) { a.q = W.quest.i; a.k = W.quest.n; } else if (W.quest.i === a.q) a.k = Math.max(a.k, W.quest.n); a.z = W.zone; } for (const u of W.units) if (u.rk || u.rm) { const r = a.rec[u.n] ||= [0, 0]; r[0] += u.rk || 0; r[1] = Math.max(r[1], u.rm || 0); u.rk = 0; } dirty = 0; tally(); if (mode === 'play') key = partyKey(); G.save(); app.news(); }
  function tally() { // たおした数を、依頼・称号・なかよし度に数える（20体ごとに、みんなのなかよし度+1）
    if (!kc) return; G.did('kill', kc, { zone: W.zone, roles: new Set(W.units.map(u => u.role)), elems: new Set(W.units.map(u => u.el)) }); bk += kc; kc = 0; const k = Math.floor(bk / 20); bk %= 20; if (k) for (const u of W.units) G.addBond(u.n, k);
  }

  /* ---------- ロビー ---------- */
  function draw() {
    const a = A(), Q = QUESTS[a.q], open = openTo(a.q), n = a.p.length, low = Q && n && a.p.reduce((s, m) => s + growOf(G, m).lv, 0) / n < questLv(a.q) - 3; q('.av-q').innerHTML = Q ? `<small>${low ? `<i>相手はLv${questLv(a.q)}。先に育てるのがおすすめ</i>` : 'つぎにやること'}<em>${a.q + 1} / ${QUESTS.length}</em></small><b>${esc(Q.txt)}</b><span class="bar"><i style="--v:${(a.k / Q.n) * 100}%"></i></span>` : `<small>ぜんぶクリア<em>${QUESTS.length} / ${QUESTS.length}</em></small><b>迷宮と塔で、どこまでも強く！</b><span class="bar"><i style="--v:100%"></i></span>`;
    q('.av-z').innerHTML = ZONES.map((Z, i) => (i <= open ? `<button class="chip" data-z="${i}" aria-pressed="${i === a.z}">${esc(Z.name)}<small>Lv${Z.lv[0]}〜${Z.lv[1]}</small></button>` : i === open + 1 ? `<span class="chip lock">${LOCK}つぎの島</span>` : '')).join(''); q('.av-z').hidden = !open && !a.q; { const b = q('.av-z'), c = $('[aria-pressed=true]', b); if (c) b.scrollLeft = c.offsetLeft - (b.clientWidth - c.offsetWidth) / 2; }
    q('.av-p').innerHTML = Array.from({ length: 4 }, (_, i) => { const m = a.p[i]; if (m == null) return `<button class="av-as no" data-i="${i}"${i > n ? ' disabled' : ''}><span>＋</span><b>${i > n ? '' : '入れる'}</b></button>`; const g = growOf(G, m); return `<button class="av-as${g.plus >= ADV.plus ? ' max' : ''}" data-i="${i}" style="--c:${g.R.c}">${i ? '' : '<i class="o">推し</i>'}${face(g.c, { lazy: false, cls: 'sq' })}${lvTag(g.lv)}<span class="bar"><i style="--v:${g.k * 100}%"></i></span><b class="n">${esc(g.c.name)}</b><small>${g.R.k}${g.plus ? `<u>${g.plus}凸</u>` : ''}</small>${g.full && g.cap < ADV.max ? '<i class="wk">覚醒</i>' : ''}</button>`; }).join('');
    modes(); q('.av-go small').textContent = n ? `戦力 ${partyMight(G).toLocaleString()}` : ''; const first = !n; lobby.classList.toggle('first', first); const pk = q('.av-pick'); pk.hidden = !first; q('.av-b').hidden = first; if (first) pk.innerHTML = G.count() ? '<h2>だれを推す？</h2><p>えらんだ子を先頭に、4人で冒険します。<br>たたかうとレベルが上がり、<br>ガチャでまた来ると凸が進みます。</p><button class="btn" data-a="pick">推しをえらぶ</button>' : '<h2>まだだれもいません</h2><p>ガチャをまわして、いっしょに冒険する子をむかえよう。</p><button class="btn y" data-a="gacha">ガチャへ</button>';
    requestAnimationFrame(frameBox);
  }
  /* 毎日の挑戦の入口：草原のぬしをたおすとひらく */
  const MODES = [['task', '依頼'], ['maze', '迷宮', 5], ['tower', '塔', 5], ['raid', '魔王', 9], ['expd', '遠征', 5], ['bag', '鍛冶']];
  function modes() {
    const a = A(), t = trips(G), rd = raidWeek(G), S = G.S, dot = { task: G.ready(), maze: S.mz.n > 0 ? '!' : 0, tower: 0, raid: rd.best ? 0 : '!', expd: t.back || (t.free && G.count() > 8 && !S.ex.length ? '!' : 0), bag: S.mt.medal >= GEAR.craft ? '!' : 0 }, sub = { task: S.dq ? `${S.dq.l.filter(x => x.c).length}/${S.dq.l.length}` : '', maze: `難しさ${mazeNow(G)}`, tower: `${S.tw + 1}階`, raid: `${raidStep(rd.best)}段`, expd: t.back ? '帰還' : S.ex.length ? '旅の途中' : '待機中', bag: `装備${S.gear.length}` };
    q('.av-m').innerHTML = MODES.map(([k, n, need = 0]) => { const lock = a.q < need; return `<button data-m="${k}" class="m-${k}${lock ? ' lock' : ''}"><span>${lock ? LOCK : icon[k]}</span><b>${n}</b><small>${lock ? '？' : sub[k]}</small>${!lock && dot[k] ? `<i class="dot">${dot[k]}</i>` : ''}</button>`; }).join('');
  }
  const ctx = { start(s, T, team) { s.shut(); setTimeout(() => depart(T, team), 70); } };
  function openMode(k) {
    const need = MODES.find(m => m[0] === k)?.[2] || 0; if (A().q < need) { toast(`<b>${esc(QUESTS[need - 1].txt)}</b>と、ひらきます`); return; } if (k === 'go') { depart(); return; } if (!A().p.length && k !== 'task') { toast('まず、推しをえらんでください'); return; }
    if (k === 'task') openGuild(app); if (k === 'maze') openMaze(app, ctx); if (k === 'tower') openTower(app, ctx); if (k === 'raid') openRaid(app, ctx); if (k === 'expd') openExped(app, () => { modes(); app.refresh(); }); if (k === 'bag') openForge(app, () => draw());
  }
  function frameBox() { if (!view || lobby.hidden) return; const r = root.getBoundingClientRect(), h = q('.av-h').getBoundingClientRect(), b = (q('.av-b').hidden ? q('.av-pick') : q('.av-b')).getBoundingClientRect(), wide = innerWidth > innerHeight, side = wide && b.left > r.width * .36 && b.right > r.width - 70; view.frameBox(side ? { l: 0, r: Math.max(0, r.right - b.left), t: 60, b: 14 } : wide ? { l: 0, r: 0, t: 66, b: Math.max(20, r.bottom - b.top - 6) } : { l: 0, r: 0, t: Math.max(h.bottom, q('.av-z').hidden ? 0 : q('.av-z').getBoundingClientRect().bottom) - r.top + 6, b: r.bottom - b.top + 4 }); }
  const change = p => { const a = A(); a.p = (p || a.p).filter(n => G.has(n)).slice(0, 4); G.save(); if (view && mode !== 'play') build(); draw(); sfx.adv?.join(); };
  function toLobby(now) {
    const was = mode === 'play'; if (was) { save(); if (W.trial) got = null; report(); } mode = 'lobby'; document.body.classList.remove('adv-play'); hudEl.hidden = true; lobby.hidden = false; hud.release(); if (was || partyKey() !== key || !W || W.trial) build(); draw(); view.lobby(A().z, now); snd.play('lobby'); if (was) setTimeout(() => { if (history.state?.adv && mode === 'lobby' && !sheetOpen()) history.back(); }, 80);
  }
  function report() { if (!got) return; const up = W.units.filter((u, i) => u.lv > got.lv[i]).map((u) => `<b>${esc(u.c.name)}</b> Lv${u.lv}`), n = W.kills; if (n) toast(`${n}体たおしました${up.length ? `<br>レベルアップ：${up.join('、')}` : ''}`, { ms: 4200 }); got = null; }
  function depart(T = null, team) {
    if (!view || mode === 'play' || !A().p.length) return; sfx.adv?.go(); $('#toasts', document)?.replaceChildren(); build(T, team); mode = 'play'; trip = 0; got = { lv: W.units.map(u => u.lv) }; document.body.classList.add('adv-play'); lobby.hidden = true; hudEl.hidden = false; view.play(); hud.resize(); if (!history.state?.adv) history.pushState({ adv: 1 }, ''); snd.play('field'); const Z = ZONES[W.zone];
    if (T) hud.banner(`<small>${esc(T.sub || (T.kind === 'tower' ? '敵をぜんぶたおそう' : ''))}</small><b>${esc(T.title)}</b>`, 'zone', 1500); else { hud.banner(`<small>${esc(Z.sub)}</small><b>${esc(Z.name)}</b>`, 'zone', 2200); if (!A().q && !A().k) setTimeout(() => { if (mode === 'play') guide(); }, 2300); }
  }
  const guide = () => hud.banner(touch ? '<small>そうさ</small><b class="s">左をなぞって移動・敵をタップで攻撃</b>' : '<small>そうさ</small><b class="s">WASDで移動・敵をクリックで攻撃</b>', 'help', 5200);

  /* ---------- ひとやすみ ---------- */
  function pause() {
    if (mode !== 'play' || sheetOpen()) return; save(); snd.duck(true); sfx.tap(); const s = sheet(`<h2>ひとやすみ</h2><div class="pz">${W.units.map((u, i) => { const l = level(u.xp); return `<button class="av-as" data-u="${i}" style="--c:${u.R.c}">${face(u.c, { lazy: false, cls: 'sq' })}${lvTag(u.lv)}<span class="bar"><i style="--v:${l.k * 100}%"></i></span><b class="n">${esc(u.c.name)}</b></button>`; }).join('')}</div><div class="row"><button class="btn" data-a="on">つづける</button><button class="btn w" data-a="back">${W.trial?.kind === 'raid' ? 'ここで終わる' : W.trial ? 'あきらめてもどる' : 'ギルドにもどる'}</button></div>
    <h3>そうさ</h3><ul class="dots">${touch ? '<li><b>左下をなぞる</b>と移動、<b>ほかの場所をなぞる</b>とカメラが回ります。2本指でズーム</li><li><b>敵をタップ</b>すると、近づいて攻撃しつづけます</li>' : '<li><b>WASD</b>で移動、<b>ドラッグ</b>かQ・Eでカメラ、ホイールでズーム</li><li><b>敵をクリック</b>か<b>スペース</b>で攻撃。<b>1・2・3</b>で技、<b>Shift</b>でよける、<b>C</b>で交代、<b>Tab</b>でねらう敵を変える、<b>R</b>でオート</li>'}<li><b>赤い印</b>は敵の攻撃が来る場所。出ていれば当たりません</li><li>左上の<b>名札</b>を押すと、動かす子が交代します</li><li><b>オート</b>にすると、やることを自動で進めます</li></ul>`, { cls: 'small', label: 'ひとやすみ', onclose: () => { snd.duck(false); last = 0; } });
    s.body.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a, u = e.target.closest('[data-u]'); if (u) { sfx.tap(); openNote(app, W.units[+u.dataset.u].n, { change: () => {} }).classList.add('look'); } if (!a) return; sfx.tap(); s.shut(); if (a === 'back') setTimeout(() => { if (W.trial?.kind === 'raid' && W.score > 0) W.finish(false); else toLobby(); }, 0); });
  }
  addEventListener('popstate', e => { if (mode === 'play' && on && !e.state?.adv && !e.state?.sheet) { history.pushState({ adv: 1 }, ''); if (!sheetOpen()) pause(); } }); // 戻るボタン・はしからのスワイプで、いきなり終わらないように
  function endTrial() { // 迷宮・塔・魔王が終わった：記録して、ごほうびの画面へ
    if (W.done) return; W.done = 1; const T = W.trial, w = W; save(); const o = settle(app, w, T), wait = T.kind === 'raid' ? 1900 : o.win ? 1500 : W.left <= 0 ? 1500 : 500; snd.play('field'); setTimeout(() => {
      if (mode !== 'play' || W !== w || !on) return; const team = w.units.map(u => u.n), run = (T2, p = team) => { mode = 'lobby'; depart(T2, p); }, home = () => { if (mode === 'play' && W === w) toLobby(); };
      const next = !o.win ? null : T.kind === 'tower' ? { t: `${G.S.tw + 1}階へ`, f: () => run(nextFloor(G), A().p) } : T.kind === 'maze' && o.up && T.r < 20 ? { t: `難しさ${T.r + 1}へ`, f: () => { toLobby(true); setTimeout(() => openMaze(app, ctx), 200); } } : null;
      showResult(app, w, o, { next, home, again: () => run(T.kind === 'tower' ? nextFloor(G) : T.kind === 'maze' ? { ...T } : T), auto: !!A().auto && T.kind === 'tower' && o.win }); if (o.win || o.best) sfx.sparkle(); app.refresh();
    }, wait);
  }

  /* ---------- はじめての人へのひとこと（1回ずつ） ---------- */
  const tip = (bit, f, ms = 0) => { const a = A(); if (a.tip & bit || W.trial) return; a.tip |= bit; setTimeout(() => { if (mode === 'play') f(); }, ms); };
  function tips(e) {
    const L = W.units[W.lead]; if (e.k === 'tele' && Math.hypot(e.e.x - L.x, e.e.z - L.z) < 6) tip(1, () => hud.banner('<small>あぶない！</small><b>赤い印の外へ出よう</b>', 'help', 2600)); if (e.k === 'next') tip(2, () => hud.banner('<small>まよったら</small><b>足もとの矢印のほうへ</b>', 'help', 3000), 2900); if (e.k === 'hit' && L.ult >= 100 && W.knows(L, 2)) tip(4, () => hud.banner('<small>ゲージ満タン</small><b>必殺技が使えます</b>', 'help', 2600));
  }

  /* ---------- 毎コマ ---------- */
  const heed = e => {
    if (mode !== 'play') return; if (e.k === 'coin') { e.got = G.dropCoin(); if (G.dropLeft() < 1) W.luck = 0; dirty ||= 1; } hud.on(e); tips(e); if (e.k === 'skill' && e.i === 2) G.did('ult'); if (e.k === 'level') G.did('level', e.to - e.from); if (e.k === 'die') { kc++; if (e.m.T.boss) G.did('boss'); } if (e.k === 'clear') { const r = e.boss ? { coin: 10, star: 3, wish: 5 } : { coin: 3, wish: 3 }; G.give(r); for (const u of W.units) G.addBond(u.n, e.boss ? 5 : 2); hud.log(`クエスト達成 ${gifts(r)}`, 'y'); }
    if (e.k === 'hit' && e.s.ally) { e.s.rm = Math.max(e.s.rm || 0, e.v); dirty ||= 1; } else if (e.k === 'die') { for (const u of W.units) u.rk = (u.rk || 0) + 1; dirty = 1; } else if (e.k === 'level' || e.k === 'quest') dirty = 2; else if (e.k === 'clear') { save(); if (e.end) finale(); } else if (e.k === 'boss') snd.play('boss'); else if (e.k === 'bossoff' || e.k === 'camp' || (e.k === 'die' && e.m.T.boss)) snd.play('field'); else if (e.k === 'trialwin' || e.k === 'triallose') endTrial(); if (e.k === 'die' && e.m.T.boss) snd.play('field'); if (e.k === 'zone') dirty = 2;
  };
  function finale() { setTimeout(() => { if (mode !== 'play') return; save(); const t = `<h2>全クリア！</h2><p class="lead">空の島々に平和がもどりました。<br><b>${esc(W.units[0].c.name)}</b>たちは、もうりっぱな英雄です。</p><ul class="dots"><li>どの島でも、好きなだけ育てられます（最大Lv${ADV.cap}）</li><li><b>今日の迷宮・天空の塔・今週の魔王</b>は、どこまでも強くなります。装備と覚醒の星を集めて、いけるところまでいこう</li></ul><div class="row"><button class="btn">やったー！</button></div>`, s = sheet(t, { cls: 'small', label: '全クリア' }); $('.btn', s.body).onclick = () => s.shut(); }, 6500); }
  function loop(now) {
    raf = requestAnimationFrame(loop); if (document.hidden || !view || !W) { last = 0; return; } const stop = mode === 'play' && sheetOpen(), dt = last ? Math.min(.12, (now - last) / 1000) : .016; last = now; if (stop) return; if (mode === 'lobby' && sheetOpen() && (now | 0) % 3) return;
    if (mode === 'play') { hud.input(dt); if (!hud.frozen && !view.focus) { const n = Math.max(1, Math.ceil(dt / .034)); for (let i = 0; i < n; i++) W.step(dt / n); } if (dirty) { trip += dt; if (trip > (dirty > 1 ? 1.5 : 8)) { trip = 0; save(); } } } view.frame(dt, { heed }); if (mode === 'play') hud.draw(dt);
  }
  const start = () => { cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(loop); }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') save(); snd.sleep(true); } else if (on) { snd.sleep(false); last = 0; if (mode === 'play' && !sheetOpen()) pause(); } }); addEventListener('pagehide', () => { if (mode === 'play') save(); }); const resize = () => { if (!view || !on) return; view.size(); hud.resize(); frameBox(); }; addEventListener('resize', resize); new ResizeObserver(resize).observe(root);
  G.on(() => { if (on && view && mode === 'lobby' && partyKey() !== key) { build(); draw(); view.lobby(A().z, true); } else if (mode === 'play' && G.S.born !== born) toLobby(true); else if (on && view && mode === 'lobby') modes(); });

  /* ---------- ロビーの操作 ---------- */
  lobby.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a, z = e.target.closest('[data-z]'), p = e.target.closest('.av-as'); if (a) sfx.unlock(); if (a === 'go') depart(); { const m = e.target.closest('[data-m]'); if (m) { sfx.unlock(); sfx.tap(); openMode(m.dataset.m); return; } } if (a === 'gacha') { sfx.tap(); app.go('gacha'); } if (a === 'pick') { sfx.tap(); openPick(app, { title: 'だれを推す？', sub: 'あとからいつでも変えられます', onpick: n => { change(suggest(G, n)); toast(`<b>${esc(G.by.get(n).name)}</b>を推しにしました。仲間もえらんでおきました`, { ms: 4200 }); sfx.seal(); } }); }
    if (z && +z.dataset.z !== A().z) { sfx.tap(); A().z = +z.dataset.z; G.save(); build(); draw(); view.lobby(A().z); } if (p) { sfx.tap(); const i = +p.dataset.i, n = A().p[i]; n == null ? openPick(app, { title: 'パーティに入れる子', not: A().p, onpick: m => change([...A().p, m]) }) : openNote(app, n, { change, list: A().p.slice() }); return; }
    if (!a && !z && e.target === lobby && view && W) { let b = null, bd = 90; view.units.forEach((v, i) => { const s = view.at(v.x, (v.y || 0) + 1.3, v.z), d = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (d < bd) { bd = d; b = i; } }); if (b != null) { sfx.tap(); view.units[b].jump = { t: 0, d: .45, h: 1.1 }; setTimeout(() => openNote(app, A().p[b], { change, list: A().p.slice() }), 260); } }
  });

  /* ---------- 3Dの準備 ---------- */
  async function ready() {
    const say = t => { q('.av-load').innerHTML = `<b>${t}</b>`; }; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
    try { const [m, i] = await Promise.all([import('./adv/view.js'), app.info(), document.fonts?.load('700 60px "Kaisei Decol"', '天空クエスト天空の塔今日の迷宮今週の魔王旅立はじまりの草原妖精の森水晶の谷火竜の火山魔竜の城のぬしをたおすガルドレイクスライム大王クワガルドランプの魔神溶岩ゴーレム推私こくごさんすう').catch(() => {})]); inf = i; view = m.createView(cv, { mobile: touch, still }); }
    catch (e) { console.warn('冒険の3Dを作れませんでした', e); say('この端末では3Dを表示できないため、冒険は遊べません'); return false; }
    view.hear = (k, v) => (k === 'buzz' ? sfx.buzz(v) : sfx.adv?.[k]?.(v)); hud = createHud(hudEl, { view, sfx, G, opt, still, onPause: pause }); hud.live = () => on && mode === 'play' && !sheetOpen(); root.classList.add('ok'); return true;
  }
  return {
    async show(arg) {
      on = true; const want = arg?.open; if (!view) { building ||= ready(); if (!await building) { building = null; return; } if (!on) return; } view.size(); if (mode !== 'play') toLobby(true); start(); snd.sleep(false); if (arg?.n != null && G.has(arg.n)) openNote(app, arg.n, { change }); if (want && mode === 'lobby') setTimeout(() => openMode(want), 120); app.adv = { get W() { return W; }, get view() { return view; }, get hud() { return hud; }, get mode() { return mode; }, depart, toLobby, build };
    },
    hide() { on = false; if (mode === 'play') { save(); mode = 'lobby'; document.body.classList.remove('adv-play'); hudEl.hidden = true; } stop(); snd.stop(); },
  };
}
