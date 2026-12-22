// 遊びの中身（画面には触らない）。セーブデータと、ガチャ・指名・なかよし度・編成・闘技場の計算
import { RULES as R, EVENTS, THEMES, FOES, COND } from './rules.js';
const KEY = 'cgacha2_save';
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ROWS = ['アイウエオ', 'カキクケコガギグゲゴ', 'サシスセソザジズゼゾ', 'タチツテトダヂヅデド', 'ナニヌネノ', 'ハヒフヘホバビブベボパピプペポ', 'マミムメモ', 'ヤユヨ', 'ラリルレロ', 'ワヲン'];
export const kana = s => String(s || '').normalize('NFKC').replace(/[ぁ-ん]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).toUpperCase();
export const rowOf = c => { const k = kana(c.yomi || c.name)[0]; const i = ROWS.findIndex(r => r.includes(k)); return i < 0 ? '' : ROWS[i][0]; };

export function createGame({ chars, groups }, store) {
  if (store === undefined) try { store = globalThis.localStorage; } catch { store = null; } // 保存できない設定のブラウザでも遊べるように
  const by = new Map(chars.map(c => [c.n, c])), subs = new Set();
  const fresh = () => ({ v: 1, coins: R.coins.start, regen: Date.now(), day: '', own: {}, seq: 0, wish: null, pity: 0, pulls: 0, seats: Array(R.seats).fill(null), auto: 1, grade: 1, cups: 0, wins: 0, cup: null, duel: { day: '', n: 0 }, name: '', seen: 0, opt: { sound: 1, vib: 1, bgm: 1 }, born: Date.now() });
  let S, duel = null, dutyMemo; const C = () => duel || S.cup;
  const G = {
    R, chars, groups, by, get S() { return S; },
    on(f) { subs.add(f); return () => subs.delete(f); },
    emit() { for (const f of subs) f(S); },
    save() { try { store?.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } },
    commit() { const ok = G.save(); G.emit(); return ok; },
    load(raw) {
      let d = null; try { d = raw ?? JSON.parse(store?.getItem(KEY) || 'null'); } catch { /* 壊れていたら新しく始める */ }
      const f = fresh(), num = (v, x) => (Number.isFinite(v) ? v : x); S = d && d.v === 1 && d.own && typeof d.own === 'object' ? { ...f, ...d, opt: { ...f.opt, ...d.opt } } : f;
      for (const [k, o] of Object.entries(S.own)) if (!Array.isArray(o) || !(o[0] > 0)) delete S.own[k]; else S.own[k] = [o[0] | 0, Math.min(R.bond.max, num(o[1], 0)), o[2] === 2 ? 2 : o[2] ? 1 : 0, num(o[3], 0)];
      S.coins = Math.max(0, num(S.coins, 0) | 0); S.pity = num(S.pity, 0); S.grade = Math.max(1, num(S.grade, 1) | 0);
      S.seats = Array.from({ length: R.seats }, (_, i) => (S.seats?.[i] != null && S.own[S.seats[i]] && by.has(S.seats[i]) ? S.seats[i] : null));
      if (S.wish && !by.has(S.wish.n)) S.wish = null; if (S.cup && !(S.cup.rounds?.length === R.rounds && S.cup.rounds.every(r => r.ev.every(e => by.has(e.foe))))) S.cup = null; S.cup?.rounds.forEach((r, i) => { if (/^\d年.組$|^生徒会$|中$/.test(r.foe)) r.foe = FOES[0][i]; }); // 前の世界で始めた大会の、相手の名前
      return S;
    },
    reset() { S = fresh(); G.commit(); },

    /* ----- コイン ----- */
    tick(now = Date.now()) { // 自然回復と、その日最初のボーナス。もらえたボーナスを返す
      const step = R.coins.regenMin * 6e4; let got = 0, ch = false;
      if (S.regen > now) S.regen = now;
      if (S.coins < R.coins.regenMax) { const k = Math.floor((now - S.regen) / step); if (k > 0) { S.coins = Math.min(R.coins.regenMax, S.coins + k); S.regen += k * step; ch = true; } } else S.regen = now;
      if (S.day !== dayKey(now)) { S.day = dayKey(now); S.coins += R.coins.daily; got = R.coins.daily; for (const n of S.seats) if (n != null) G.addBond(n, R.bond.daily); ch = true; }
      if (ch) G.commit(); return got;
    },
    nextCoin(now = Date.now()) { return S.coins >= R.coins.regenMax ? 0 : Math.max(0, S.regen + R.coins.regenMin * 6e4 - now); },

    /* ----- 名簿 ----- */
    has: n => !!S.own[n], owned: () => Object.keys(S.own).map(Number).filter(n => by.has(n)), count: () => G.owned().length, // 元のデータから消えた子は数えない
    bond: n => S.own[n]?.[1] || 0, lv: n => 1 + Math.floor((S.own[n]?.[1] || 0) / 25), shiny: n => !!S.own[n]?.[2], showShiny: n => S.own[n]?.[2] === 1, setLook(n, on) { if (S.own[n]?.[2]) { S.own[n][2] = on ? 1 : 2; G.commit(); } }, // 色違い：1=手に入れて表示中 2=持っているが元の姿で表示
    seatNo: n => S.own[n]?.[3] || 0,
    isFresh: c => c.d && Date.now() - Date.parse(c.d) < 14 * 864e5,
    addBond(n, v) { const o = S.own[n]; if (!o) return null; const b0 = o[1], l0 = G.lv(n); o[1] = Math.min(R.bond.max, b0 + v); let shiny = false; if (o[1] >= R.bond.max && !o[2]) { o[2] = 1; shiny = true; } return { from: b0, to: o[1], up: G.lv(n) > l0, shiny }; },
    join(n, r = Math.random) { // 1人むかえる
      const c = by.get(n), isNew = !S.own[n]; let bond = null, shiny = false;
      if (isNew) { S.own[n] = [1, 0, 0, ++S.seq]; if (S.auto) { const i = S.seats.indexOf(null); if (i >= 0) S.seats[i] = n; } } else { S.own[n][0]++; bond = G.addBond(n, R.bond.dup[c.s]); shiny = bond.shiny; }
      if (!S.own[n][2] && r() < R.shiny) { S.own[n][2] = 1; shiny = true; }
      const wished = S.wish?.n === n; if (wished) S.wish = null;
      return { n, isNew, bond, shiny, wished, times: S.own[n][0] };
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
        out.push({ ...G.join(n, r), s: c.s });
      }
      G.commit(); return out;
    },

    /* ----- 指名 ----- */
    price: (n = S.wish?.n) => R.wish.price[by.get(n)?.s] || 0,
    carry: n => Math.floor(Math.min(S.wish?.pt || 0, G.price(n)) / 2), // 相手を変えるときに引きつげるゲージ（半分まで。貯めておいて新しい子をすぐ呼ぶことはできない）
    setWish(n) { S.wish = n == null ? null : { n, pt: G.carry(n) }; G.commit(); },
    wishUp(v) { if (S.wish) S.wish.pt = Math.min(G.price(), S.wish.pt + v); },

    /* ----- 助っ人：日付で決まる2人（みんな同じ） ----- */
    duty(day = dayKey()) { if (dutyMemo?.day === day) return dutyMemo.l; const l = chars.map(c => [hash(day + ':' + c.n), c]).sort((a, b) => a[0] - b[0]); const a = l.find(x => x[1].i)[1]; dutyMemo = { day, l: [a, l.find(x => x[1] !== a)[1]] }; return dutyMemo.l; },

    /* ----- 能力 ----- */
    stats(n, lv = S.own[n] ? G.lv(n) : 1) { const k = 1 + (lv - 1) * R.bond.perLv; return by.get(n).p.map(v => Math.round(v * k)); },
    fit: (n, e, lv) => { const s = G.stats(n, lv); return EVENTS[e].w.reduce((a, w, i) => a + w * s[i], 0); },
    members() { const m = S.seats.filter(n => n != null); for (const c of G.duty()) if (!m.includes(c.n)) m.push(c.n); return m; },
    bestSeats(theme) { // おまかせ編成：大会の種目に強い順に、種目が偏らないように選ぶ
      const evs = theme ? theme.ev : EVENTS.map((_, i) => i), own = G.owned(), got = new Set(), lists = evs.map(e => own.map(n => [G.fit(n, e), n]).sort((a, b) => b[0] - a[0]));
      for (let d = 0; got.size < Math.min(R.seats, own.length); d++) for (const l of lists) { if (got.size >= R.seats) break; const x = l.find(y => !got.has(y[1])); if (x) got.add(x[1]); }
      return [...got];
    },

    /* ----- 闘技場 ----- */
    foeTarget: (grade, k) => R.foe.base + R.foe.grade * (grade - 1) + R.foe.round * k,
    traits(c) { const t = [['g' + c.g, groups[c.g].name + 'の子']]; if (c.m) t.push(['m' + c.m, c.m + '月生まれ']); for (const x of c.t || []) t.push(['t' + x, `「${x}」の子`]); const r = rowOf(c); if (r) t.push(['r' + r, `名前が${r}行`]); return t; },
    hasTrait: (c, k) => G.traits(c).some(t => t[0] === k),
    makeEvent(e, target, r) { const base = pick(chars.filter(c => c.s >= 2), r), cand = [base, ...Array.from({ length: 14 }, () => pick(chars, r))]; const best = cand.map(c => [Math.abs(G.fit(c.n, e, 3) - target), c]).sort((a, b) => a[0] - b[0])[0][1]; return { e, foe: best.n, fs: Math.round(target + (r() * 2 - 1) * R.foe.swing) }; },
    get cur() { return C(); },
    nextTheme() { if (!THEMES[S.next]) { S.next = pick(THEMES.map((_, i) => i).filter(i => i !== S.lastTheme)); G.save(); } return S.next; }, // 次の大会は先に分かる（編成を合わせられる）
    startCup(grade = S.grade, r = Math.random) {
      grade = Math.min(S.grade, Math.max(1, grade)); const ti = G.nextTheme(), theme = THEMES[ti], names = grade <= 3 ? FOES[0] : [...FOES[1]].sort(() => r() - .5).slice(0, 5), mem = G.members();
      const rounds = Array.from({ length: R.rounds }, (_, k) => { const pool = [...theme.ev].sort(() => r() - .5).slice(0, R.events); return { foe: names[k], ev: pool.map(e => { const x = G.makeEvent(e, G.foeTarget(grade, k), r); if (r() < .4 && mem.length) { const t = pick(G.traits(by.get(pick(mem, r))), r); x.b = t[0]; x.bl = t[1]; } return x; }), me: [], res: [] }; });
      S.cup = { theme: ti, grade, k: 0, rounds, used: [], seed: Math.floor(r() * 1e9), got: { coin: 0, wish: 0 } }; S.lastTheme = ti; S.next = null; G.commit(); return S.cup;
    },
    startDuel(v, r = Math.random) { // 挑戦状：友だちのC組と3種目
      const left = [...v.m], ev = EVENTS.map((_, i) => i).sort(() => r() - .5).slice(0, R.events).map(e => { left.sort((a, b) => G.fit(b.n, e, b.lv) - G.fit(a.n, e, a.lv)); const f = left.length > 1 ? left.shift() : left[0]; return { e, foe: f.n, fs: Math.round(G.fit(f.n, e, f.lv) * .96) }; });
      duel = { duel: 1, theme: null, grade: 1, k: 0, rounds: [{ foe: (v.name || '友だち') + 'のC組', ev, me: [], res: [] }], used: [], seed: Math.floor(r() * 1e9), got: { coin: 0, wish: 0 } }; return duel;
    },
    cond(n, seed = C()?.seed || 0) { if (G.duty().some(c => c.n === n)) return COND[0]; const h = hash(seed + ':' + n); return COND[h < .15 ? 0 : h < .4 ? 1 : h < .82 ? 2 : 3]; },
    score(n, x, seed) { return Math.round(G.fit(n, x.e) * G.cond(n, seed).v * (x.b && G.hasTrait(by.get(n), x.b) ? R.bonus : 1) * (G.tired(n) ? R.tired : 1)); },
    tired: n => !!C()?.used.includes(n), // 同じ大会で2回目の子はつかれている
    odds: (mine, foe) => { const d = mine / foe; return d >= 1.12 ? 3 : d >= .98 ? 2 : d >= .88 ? 1 : 0; }, // ◎○△×
    playEvent(i, n, cheer = .5, r = Math.random) { // 1種目の決着。cheer は 0〜1
      const c = C(), rd = c.rounds[c.k], x = rd.ev[i], mine = Math.round(G.score(n, x, c.seed) * (1 + R.cheer * cheer) * (.97 + r() * .06)), win = mine >= x.fs;
      rd.me[i] = n; rd.res[i] = win ? 1 : 0; (rd.sc ||= [])[i] = mine; c.used.push(n); const bond = G.addBond(n, win ? R.bond.win : R.bond.play);
      if (win) { S.wins++; G.gain(R.reward.event, R.wish.event); } G.save(); return { mine, foe: x.fs, win, bond };
    },
    gain(coin, wish) { S.coins += coin; G.wishUp(wish); const c = C(); if (c) { c.got.coin += coin; c.got.wish += wish; } },
    endRound() { // 1回戦ぶんの決着
      const c = C(), win = c.rounds[c.k].res.filter(Boolean).length * 2 > R.events; let champ = false;
      if (c.duel) { if (S.duel.day !== dayKey()) S.duel = { day: dayKey(), n: 0 }; if (win && S.duel.n < R.reward.duelPerDay) { S.duel.n++; G.gain(R.reward.duel, 0); } c.over = win ? 1 : 2; }
      else if (win) { G.gain(R.reward.round + Math.floor(c.grade / 2), R.wish.round); if (c.k === R.rounds - 1) { champ = true; G.gain(R.reward.cup, R.wish.cup); if (c.grade === S.grade) { S.grade++; c.up = 1; } S.cups++; c.over = 1; } else c.k++; } else c.over = 2;
      const got = { ...c.got }; G.commit(); return { win, champ, got };
    },
    quitCup() { if (duel) duel = null; else S.cup = null; G.commit(); },

    /* ----- 挑戦状・引き継ぎ ----- */
    packClass() { const nm = new TextEncoder().encode((S.name || '').slice(0, 12)), b = [1, nm.length, ...nm]; for (const n of S.seats) { const v = n == null ? 65535 : n | (G.lv(n) << 13); b.push(v >> 8, v & 255); } return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    unpackClass(t) { try { const b = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (b[0] !== 1) return null; const k = b[1], name = new TextDecoder().decode(b.slice(2, 2 + k)).replace(/[<>&"]/g, ''), m = []; for (let i = 2 + k; i + 1 < b.length && m.length < R.seats; i += 2) { const v = b[i] << 8 | b[i + 1]; if (v !== 65535 && by.has(v & 8191)) m.push({ n: v & 8191, lv: Math.min(5, v >> 13) || 1 }); } return m.length ? { name, m } : null; } catch { return null; } },
    exportSave() { return 'C2.' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); },
    importSave(t) { try { const d = JSON.parse(decodeURIComponent(escape(atob(String(t).trim().replace(/^C2\./, ''))))); if (d.v !== 1 || !d.own) return false; G.load(d); G.commit(); return true; } catch { return false; } },
  };
  G.load(); return G;
}
