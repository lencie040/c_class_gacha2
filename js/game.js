// 遊びの中身（画面には触らない）。セーブデータと、ガチャ・指名・なかよし度・毎日の依頼・ギルドランク・称号の計算
import { RULES as R, STAMPS, ALLDONE, RANK, TASKS, TITLES, titleGift } from './rules.js';
import { ADV, ROLES, ELEMENTS, level } from './adv/rules.js';
import { ZONES, openTo } from './adv/maps.js';
const KEY = 'cgacha2_save';
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const kana = s => String(s || '').normalize('NFKC').replace(/[ぁ-ん]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).toUpperCase();
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) || 0;
const X = { zones: ZONES.map(z => z.name), roles: ROLES.map(r => r.k), elems: Object.entries(ELEMENTS).map(([k, e]) => [k, e.k]) };

export function createGame({ chars, groups }, store) {
  if (store === undefined) try { store = globalThis.localStorage; } catch { store = null; } // 保存できない設定のブラウザでも遊べるように
  const by = new Map(chars.map(c => [c.n, c])), subs = new Set();
  const fresh = () => ({ v: 1, coins: R.coins.start, regen: Date.now(), day: '', own: {}, seq: 0, wish: null, pity: 0, pulls: 0, name: '', seen: 0, opt: { sound: 1, vib: 1, bgm: 1 }, born: Date.now(),
    days: 0, dq: null, ach: {}, title: '', gx: 0, gr: 1, stat: {}, drop: { d: '', n: 0 }, mt: { star: 0, dust: 0, medal: 0 }, gear: [], gid: 0, eq: {}, aw: {}, mz: { n: 1, best: 0, p: null }, tw: 0, rd: { w: '', best: 0, c: 0, top: 0 }, ex: [] }); // 下の段は、毎日の依頼・ギルド・素材・装備・覚醒・迷宮・塔・魔王・遠征
  let S;
  const G = {
    R, chars, groups, by, X, news: [], get S() { return S; },
    on(f) { subs.add(f); return () => subs.delete(f); },
    emit() { for (const f of subs) f(S); },
    save() { try { store?.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } },
    commit() { const ok = G.save(); G.emit(); return ok; },
    load(raw) {
      let d = null; try { d = raw ?? JSON.parse(store?.getItem(KEY) || 'null'); } catch { /* 壊れていたら新しく始める */ }
      const f = fresh(), num = (v, x) => (Number.isFinite(v) ? v : x); S = d && d.v === 1 && d.own && typeof d.own === 'object' ? { ...f, ...d, opt: { ...f.opt, ...d.opt } } : f;
      let odd = 0; for (const [k, o] of Object.entries(S.own)) if (!Array.isArray(o) || !(o[0] > 0)) delete S.own[k]; else { if (o[2]) odd++; S.own[k] = [o[0] | 0, Math.min(R.bond.max, num(o[1], 0)), 0, num(o[3], 0)]; }
      S.coins = Math.max(0, num(S.coins, 0) | 0); S.pity = num(S.pity, 0); if (S.wish && !by.has(S.wish.n)) S.wish = null;
      for (const k of ['stat', 'mt', 'eq', 'aw', 'mz', 'rd', 'drop', 'ach']) S[k] = S[k] && typeof S[k] === 'object' && !Array.isArray(S[k]) ? { ...f[k], ...S[k] } : f[k]; for (const k of ['gear', 'ex']) if (!Array.isArray(S[k])) S[k] = []; for (const k of ['star', 'dust', 'medal']) S.mt[k] = Math.max(0, num(S.mt[k], 0) | 0); S.gx = Math.max(0, num(S.gx, 0)); S.tw = Math.max(0, num(S.tw, 0) | 0); S.days = Math.max(0, num(S.days, 0) | 0);
      if (d && 'seats' in d) { if (d.gx != null) S.seats = null; else { // C組・闘技場・色違いがあったころのセーブ：ランクはギルドの経験値に、色違いと竜の試練の記録は、お礼のごほうびにかえる
        const g = Math.max(1, num(d.grade, 1) | 0), hard = Math.max(0, num(d.adv?.hard, 0) | 0), gift = { coin: odd * 5, star: hard * 5 }; S.gx = G.rankAt(g > 3 ? 12 + g : (g - 1) * 5 + 1); S.gr = G.rank().r; S.coins += gift.coin; S.mt.star += gift.star; S.moved = { odd, hard, ...gift }; }
        for (const k of ['seats', 'auto', 'grade', 'cups', 'wins', 'cup', 'duel', 'lastTheme', 'next']) delete S[k]; if (S.adv) delete S.adv.hard;
      }
      return S;
    },
    reset() { S = fresh(); G.commit(); },

    /* ----- コイン ----- */
    tick(now = Date.now()) { // 自然回復と、その日最初のごほうび。日が変わったら、もらえたものを返す
      const step = R.coins.regenMin * 6e4; let got = null, ch = false;
      if (S.regen > now) S.regen = now;
      if (S.coins < R.coins.regenMax) { const k = Math.floor((now - S.regen) / step); if (k > 0) { S.coins = Math.min(R.coins.regenMax, S.coins + k); S.regen += k * step; ch = true; } } else S.regen = now;
      const today = dayKey(now); if (S.day !== today || !S.days) {
        const first = S.day !== today, gone = S.day ? Math.max(1, daysBetween(S.day, today)) : 0, late = G.settle(); S.days++; const stamp = STAMPS[(S.days - 1) % 10]; S.day = today; if (first) S.coins += R.coins.daily; G.give(stamp); if (gone) S.mz.n = Math.min(3, S.mz.n + gone); S.dq = G.tasksFor(today); got = { coin: first ? R.coins.daily : 0, stamp, days: S.days, late }; ch = true;
      }
      if (ch) G.commit(); return got;
    },
    nextCoin(now = Date.now()) { return S.coins >= R.coins.regenMax ? 0 : Math.max(0, S.regen + R.coins.regenMin * 6e4 - now); },

    /* ----- 名簿 ----- */
    has: n => !!S.own[n], owned: () => Object.keys(S.own).map(Number).filter(n => by.has(n)), count: () => G.owned().length, // 元のデータから消えた子は数えない
    bond: n => S.own[n]?.[1] || 0, tight: n => (S.own[n]?.[1] || 0) >= R.bond.max, tights: () => Object.entries(S.own).filter(([n, o]) => o[1] >= R.bond.max && by.has(+n)).length, bondPower: () => Math.min(R.bond.most, G.tights() * R.bond.power), // tight=なかよし度が最大
    seatNo: n => S.own[n]?.[3] || 0,
    isFresh: c => c.d && Date.now() - Date.parse(c.d) < 14 * 864e5,
    addBond(n, v) { const o = S.own[n]; if (!o) return null; const from = o[1]; o[1] = Math.min(R.bond.max, from + v); const max = o[1] >= R.bond.max && from < R.bond.max; if (max) G.news.push({ k: 'bond', n }); return { from, to: o[1], max }; },
    join(n) { // 1人むかえる
      const isNew = !S.own[n]; let bond = null; if (isNew) S.own[n] = [1, 0, 0, ++S.seq]; else { S.own[n][0]++; bond = G.addBond(n, R.bond.dup[by.get(n).s]); }
      const wished = S.wish?.n === n; if (wished) S.wish = null; return { n, isNew, bond, wished, times: S.own[n][0] };
    },

    /* ----- ガチャ ----- */
    pool: g => (g == null ? chars : chars.filter(c => c.g === g)),
    stars(pool) { const has = [5, 4, 3, 2, 1].filter(s => pool.some(c => c.s === s)), sum = has.reduce((a, s) => a + R.rate[s], 0); return has.map(s => [s, R.rate[s] / sum]); },
    pull(times, g = null, r = Math.random) {
      if (S.coins < times) return null;
      if (S.coins >= R.coins.regenMax && S.coins - times < R.coins.regenMax) S.regen = Date.now();
      const pool = G.pool(g), rates = G.stars(pool), out = []; S.coins -= times;
      const roll = list => { let x = r() * list.reduce((a, [, w]) => a + w, 0); for (const [s, w] of list) if ((x -= w) < 0) return s; return list.at(-1)[0]; };
      for (let i = 0; i < times; i++) {
        S.pulls++; let n = null, w = S.wish, c;
        if (w && w.pt >= G.price()) n = w.n; // 指名が満タン
        else {
          let s = roll(rates); const max = rates[0][0];
          if (S.pity >= R.pity - 1 && max === 5) s = 5;
          else if (times >= 10 && i === times - 1 && !out.some(o => by.get(o.n).s >= R.tenMin)) { const hi = rates.filter(([k]) => k >= R.tenMin); if (hi.length) s = Math.max(s, roll(hi)); }
          const same = pool.filter(k => k.s === s); c = w && same.some(k => k.n === w.n) && r() < R.wish.share ? by.get(w.n) : pick(same, r); n = c.n;
        }
        c = by.get(n); S.pity = c.s === 5 ? 0 : S.pity + 1; if (S.wish && S.wish.n !== n) G.wishUp(R.wish.pull);
        out.push({ ...G.join(n), s: c.s });
      }
      G.did('pull', times); G.commit(); return out;
    },

    /* ----- 指名 ----- */
    price: (n = S.wish?.n) => R.wish.price[by.get(n)?.s] || 0,
    carry: n => Math.floor(Math.min(S.wish?.pt || 0, G.price(n)) / 2), // 相手を変えるときに引きつげるゲージ（半分まで。貯めておいて新しい子をすぐ呼ぶことはできない）
    setWish(n) { S.wish = n == null ? null : { n, pt: G.carry(n) }; G.commit(); },
    wishUp(v) { if (S.wish) S.wish.pt = Math.min(G.price(), S.wish.pt + v); },

    /* ----- ごほうび・ギルドのランク ----- */
    give(r) { if (r.coin) S.coins += r.coin; if (r.wish) G.wishUp(r.wish); for (const k of ['star', 'dust', 'medal']) if (r[k]) S.mt[k] += r[k]; if (r.exp) { S.gx += r.exp; for (let k = G.rank().r; S.gr < k;) { S.gr++; G.news.push({ k: 'rank', r: S.gr }); G.give(S.gr % 5 === 1 ? RANK.big : RANK.up); } } return r; },
    rank() { let r = 1, x = S.gx; while (x >= RANK.need(r)) x -= RANK.need(r++); return { r, now: x, need: RANK.need(r) }; }, rankAt(r) { let x = 0; for (let i = 1; i < r; i++) x += RANK.need(i); return x; },

    /* ----- 毎日の依頼 ----- */
    about() { const q = S.adv?.q || 0; return { q, open: openTo(q), own: G.count(), gear: S.gear.length }; },
    tasksFor(day) { // 日付で決まる6つ。まだ遊べないものは出さない
      const u = G.about(), ok = k => !TASKS[k].ok || TASKS[k].ok(u), h = k => hash(day + '/' + k), l = Object.keys(TASKS).filter(ok), base = l.filter(k => TASKS[k].base), more = l.filter(k => TASKS[k].w).map(k => [h(k) ** (1 / TASKS[k].w), k]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
      return { l: [...base, ...more].slice(0, 6).map(k => ({ k, a: TASKS[k].arg ? TASKS[k].arg(h(k + '#'), u, X) : null, p: 0, c: 0 })), all: 0 };
    },
    did(k, n = 1, a) { // 依頼が進む。a は、たおしたときの場所・役割・属性
      S.stat[k] = (S.stat[k] || 0) + n; if (!S.dq) return; for (const [i, t] of S.dq.l.entries()) { const T = TASKS[t.k]; if (!T || t.p >= T.n) continue; if (t.k === k || (k === 'kill' && a && ((t.k === 'zone' && a.zone === t.a) || (t.k === 'role' && a.roles.has(t.a)) || (t.k === 'elem' && a.elems.has(X.elems[t.a][0]))))) { t.p = Math.min(T.n, t.p + n); if (t.p >= T.n) G.news.push({ k: 'task', i, t: G.taskText(t) }); } }
    },
    taskText: t => TASKS[t.k].txt(t.a, X), taskDone: t => t.p >= TASKS[t.k].n,
    claim(i) { const t = S.dq?.l[i]; if (!t || t.c || !G.taskDone(t)) return null; t.c = 1; S.stat.task = (S.stat.task || 0) + 1; return G.give(TASKS[t.k].r); },
    claimAll() { if (!S.dq || S.dq.all || !S.dq.l.every(t => t.c)) return null; S.dq.all = 1; return G.give(ALLDONE); },
    settle() { let n = 0; S.dq?.l.forEach((t, i) => { if (TASKS[t.k] && G.claim(i)) n++; }); G.claimAll(); return n; }, // うけとり忘れは、つぎの日にまとめて渡す
    dropLeft() { const d = dayKey(); if (S.drop.d !== d) S.drop = { d, n: 0 }; return R.drop.day - S.drop.n; }, dropCoin() { if (G.dropLeft() < 1) return 0; S.drop.n++; S.coins++; return 1; },

    /* ----- 称号 ----- */
    count_: { own: () => G.count(), bond: () => G.tights(), pull: () => S.pulls, days: () => S.days, task: () => S.stat.task || 0, kill: () => S.stat.kill || 0, quest: () => S.adv?.q || 0, lv: () => Math.max(1, ...Object.values(S.adv?.xp || {}).map(x => level(x).lv)), top: () => Object.values(S.adv?.xp || {}).filter(x => level(x).lv >= ADV.max).length, tower: () => S.tw, maze: () => S.mz.best, mazen: () => S.stat.maze || 0, raid: () => S.rd.top || 0, expd: () => S.stat.back || 0, gear: () => S.gear.filter(g => g.r === 4 && g.l >= 15).length },
    titles: () => TITLES.map(T => { const v = G.count_[T.k](), c = S.ach[T.k] || 0, next = T.l[c]; return { ...T, v, c, next, ready: !!next && v >= next[1] }; }),
    claimTitle(k) { const t = G.titles().find(x => x.k === k); if (!t?.ready) return null; S.ach[k] = t.c + 1; if (!S.title) S.title = k + ':' + t.c; return { name: t.next[0], r: G.give(titleGift(t.c)) }; },
    titleName(id = S.title) { const [k, i] = String(id || '').split(':'), T = TITLES.find(t => t.k === k); return T && (S.ach[k] || 0) > +i ? T.l[+i][0] : ''; },
    ready: () => (S.dq ? S.dq.l.filter(t => !t.c && TASKS[t.k] && G.taskDone(t)).length + (!S.dq.all && S.dq.l.length && S.dq.l.every(t => t.c) ? 1 : 0) : 0) + G.titles().filter(t => t.ready).length, // うけとれる数

    /* ----- 引き継ぎ ----- */
    exportSave() { return 'C2.' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); },
    importSave(t) { try { const d = JSON.parse(decodeURIComponent(escape(atob(String(t).trim().replace(/^C2\./, ''))))); if (d.v !== 1 || !d.own) return false; G.load(d); G.commit(); return true; } catch { return false; } },
  };
  G.load(); return G;
}
