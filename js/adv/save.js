// 冒険のセーブデータ（G.S.adv）と、凸・レベル・覚醒・装備の読みとりと操作
import { ADV, ROLES, ELEMENTS, tierOf, capOf, level, powers, roleOf, elementOf, total } from './rules.js';
import { QUESTS } from './maps.js';
import { GEAR, SETS, RARE, sumGear, might, upCost, spent, scrapOf, rollGear, rollOpt } from './gear.js';
let checked = null;
export function state(G) {
  let A = G.S.adv; const f = { v: 1, p: [], xp: {}, q: 0, k: 0, z: 0, rec: {}, auto: 0, tip: 0, tm: {} };
  if (!A || typeof A !== 'object' || A.v !== 1) A = G.S.adv = f; if (checked !== A) { // 読みこんだときに一度だけ、おかしな値を直す
    for (const k in f) if (A[k] == null || typeof A[k] !== typeof f[k] || Array.isArray(A[k]) !== Array.isArray(f[k])) A[k] = f[k]; const int = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v | 0)) : a), S = G.S;
    A.q = int(A.q, 0, QUESTS.length); A.k = int(A.k, 0, Math.max(0, (QUESTS[A.q]?.n || 1) - 1)); A.z = int(A.z, 0, 4); for (const [n, x] of Object.entries(A.xp)) if (!Number.isFinite(x) || x <= 0) delete A.xp[n]; else A.xp[n] = Math.min(total(capOf(int(S.aw[n], 0, 10))), Math.round(x));
    S.gear = S.gear.filter(g => g && SETS[g.s] && g.k >= 0 && g.k < 3 && RARE[g.r] && Array.isArray(g.o)); const ids = new Set(S.gear.map(g => g.i)); for (const n in S.eq) S.eq[n] = [0, 1, 2].map(k => (ids.has(S.eq[n]?.[k]) ? S.eq[n][k] : 0)); checked = A;
  } A.p = [...new Set(A.p)].filter(n => G.has(n) && G.by.has(n)).slice(0, 4); return A;
}
export const plusOf = (G, n) => Math.min(ADV.plus, Math.max(0, (G.S.own[n]?.[0] || 1) - 1)); // 凸：同じ子が2回目に来たときから1つずつ
export const gearOf = (G, n) => [0, 1, 2].map(k => { const i = G.S.eq[n]?.[k]; return (i && G.S.gear.find(g => g.i === i)) || null; });
const baseOf = (c, lv, plus) => { const P = powers(c, lv, plus), R = ROLES[roleOf(c)], m = R.mix; return { a: m[0] * P[0] / 10.83 / R.hp + m[1] * P[1] + m[2] * P[2] / R.de + m[3] * P[3] + m[4] * P[4] + m[5] * P[5], hp: P[0], cr: .04 + .06 * P[5] / P.reduce((a, b, i) => a + (i ? b / 5 : 0), 0), role: roleOf(c) }; };
export function growOf(G, n) { const c = G.by.get(n), A = state(G), l = level(A.xp[n] || 0), plus = plusOf(G, n), role = roleOf(c), el = elementOf(c), aw = G.S.aw[n] || 0, cap = capOf(aw), gear = gearOf(G, n), b = sumGear(gear); return { c, ...l, plus, role, R: ROLES[role], el, E: ELEMENTS[el], P: powers(c, l.lv, plus), aw, cap, full: l.lv >= cap, gear, b, cp: Math.round(might(baseOf(c, l.lv, plus), b)), rec: A.rec[n] || [0, 0] }; }
export const partyMight = (G, p = state(G).p) => Math.round(p.reduce((a, n) => a + growOf(G, n).cp, 0) * (1 + G.bondPower()));
export function suggest(G, first) { // 推しに合わせて、守る子・回復する子・攻撃する子を1人ずつ選ぶ
  const A = state(G), got = [first], role = n => roleOf(G.by.get(n)), val = n => level(A.xp[n] || 0).lv * 10 + G.by.get(n).s * 2 + plusOf(G, n), own = G.owned().filter(n => n !== first).sort((a, b) => val(b) - val(a)), add = rs => { const n = own.find(n => !got.includes(n) && rs.includes(role(n))); if (n != null) got.push(n); };
  if (![0, 2].includes(role(first))) { const k = got.length; add([2]); if (got.length === k) add([0]); } if (role(first) !== 4) add([4]); if (got.length < 4) add([1, 3, 5]); for (const n of own) { if (got.length >= 4) break; if (!got.includes(n)) got.push(n); } return got.slice(0, 4);
}

/* ---------- 覚醒：レベルの上限を上げる ---------- */
export const wakeCost = (G, n) => ADV.wake[G.S.aw[n] || 0] || 0; // 0 ならもう上がらない
export function awaken(G, n) { const g = growOf(G, n), c = wakeCost(G, n); if (!c || !g.full || G.S.mt.star < c) return false; G.S.mt.star -= c; G.S.aw[n] = g.aw + 1; G.commit(); return true; }
export const wokeStars = (G, n) => ADV.wake.slice(0, G.S.aw[n] || 0).reduce((a, b) => a + b, 0);
export function unwake(G, n) { const s = wokeStars(G, n), A = state(G); G.S.mt.star += s; delete G.S.aw[n]; A.xp[n] = Math.min(A.xp[n] || 0, total(ADV.cap)); G.commit(); return s; } // 使った星は全部もどる。レベルは50までにもどる

/* ---------- 装備 ---------- */
export const wearer = (G, i) => { for (const n in G.S.eq) if (G.S.eq[n].includes(i)) return +n; return null; };
export function addGear(G, l = []) { for (const g of l) { g.i = ++G.S.gid; G.S.gear.push(g); } let over = 0; if (G.S.gear.length > GEAR.bag) for (const g of [...G.S.gear].sort((a, b) => a.r - b.r || a.l - b.l)) { if (G.S.gear.length <= GEAR.bag) break; if (g.f || wearer(G, g.i) != null || l.includes(g)) continue; over += scrap(G, [g]); } return over; } // 持ちきれないぶんは、弱いものから魔石にかえる
export function wear(G, n, g) { const k = g.k, from = wearer(G, g.i), old = G.S.eq[n]?.[k] || 0; if (from != null) G.S.eq[from][k] = from === n ? 0 : old; (G.S.eq[n] ||= [0, 0, 0])[k] = g.i; }
export const takeOff = (G, n, k) => { if (G.S.eq[n]) G.S.eq[n][k] = 0; };
export function best(G, party) { // 戦力がいちばん高くなる組み合わせを、先頭の子から順に選ぶ
  const used = new Set(), S = G.S; for (const n of party) { const g = growOf(G, n), b = baseOf(g.c, g.lv, g.plus), v = l => might(b, sumGear(l)), L = [0, 1, 2].map(k => { const l = S.gear.filter(x => x.k === k && !used.has(x.i)).map(x => [v([x]), x]).sort((a, c) => c[0] - a[0]), top = l.slice(0, 6).map(x => x[1]); for (let s = 0; s < 6; s++) { const x = l.find(y => y[1].s === s); if (x && !top.includes(x[1])) top.push(x[1]); } return top.length ? top : [null]; }); let bv = -1, B = []; for (const x of L[0]) for (const y of L[1]) for (const z of L[2]) { const q = v([x, y, z]); if (q > bv) { bv = q; B = [x, y, z]; } }
    for (const x of B) if (x) used.add(x.i); for (const m in S.eq) S.eq[m] = S.eq[m].map(i => (B.some(x => x?.i === i) ? 0 : i)); S.eq[n] = B.map(x => x?.i || 0); }
  G.commit();
}
export const gainOf = (G, n, g) => { const c = growOf(G, n), b = baseOf(c.c, c.lv, c.plus), now = c.gear, nx = now.slice(); nx[g.k] = g; return Math.round(might(b, sumGear(nx)) - might(b, sumGear(now))); }; // つけたら戦力がいくつ変わるか
export function forge(G, g, times = 1) { let n = 0; while (n < times && g.l < GEAR.max && G.S.mt.dust >= upCost(g)) { G.S.mt.dust -= upCost(g); g.l++; n++; } if (n) { G.did('forge', n); G.commit(); } return n; }
export function scrap(G, l) { let d = 0; for (const g of l) { const i = G.S.gear.indexOf(g); if (i < 0) continue; const w = wearer(G, g.i); if (w != null) takeOff(G, w, g.k); d += scrapOf(g); G.S.gear.splice(i, 1); } G.S.mt.dust += d; return d; }
export const reCost = same => GEAR.reroll * (same ? 2 : 1); // same=効果の種類はそのままで、数値だけ打ち直す
export function reroll(G, g, i, same) { const c = reCost(same); if (G.S.mt.dust < c) return null; G.S.mt.dust -= c; g.p = (g.p || 0) + 1; const best = g.p >= GEAR.pity; let o; if (same) { o = [g.o[i][0], best ? 5 : rollOpt([])[1]]; } else o = rollOpt(g.o.map(x => x[0]), Math.random, best); if (o[1] === 5) g.p = 0; G.did('forge'); G.commit(); return o; }
export function craft(G, s, k) { if (G.S.mt.medal < GEAR.craft) return null; G.S.mt.medal -= GEAR.craft; const g = rollGear({ s, k, rare: 4 }); addGear(G, [g]); G.commit(); return g; }

/* ---------- 迷宮・魔王のチーム（ふだんのパーティとは別にえらべる） ---------- */
export function teamOf(G, k, d) { const A = state(G), t = A.tm[k], p = t?.d === d && Array.isArray(t.p) ? t.p.filter(n => G.has(n) && G.by.has(n)) : []; return p.length ? p : A.p.slice(); }
export function setTeam(G, k, d, p) { state(G).tm[k] = { d, p: [...new Set(p)].filter(n => G.has(n)).slice(0, 4) }; G.commit(); }
export function fighter(G, n, T, i = -1, team = []) { // T の挑戦に出るときの強さ。主役の属性の子は強くなり、装備のない助っ人は、入れかわった子の装備を借りる
  const A = state(G), g = growOf(G, n), feat = T?.feat?.el === g.el ? T.feat.v : 0, sync = feat && T.kind === 'maze' ? topLv(G) : 0, lv = Math.max(g.lv, sync), m = A.p[i], lend = T && !g.gear.some(Boolean) && m != null && !team.includes(m) ? gearOf(G, m) : null, b = lend ? sumGear(lend) : g.b, base = baseOf(g.c, lv, g.plus); return { ...g, lv, sync, feat, b, lend: !!lend, cp: Math.round(might({ ...base, a: base.a * (1 + feat), hp: base.hp * (1 + feat) }, b)) };
}
export const topLv = G => Math.max(1, ...Object.values(state(G).xp).map(x => level(x).lv));
export const teamMight = (G, p, T) => Math.round(p.reduce((a, n, i) => a + fighter(G, n, T, i, p).cp, 0) * (1 + G.bondPower()));
export function bestTeam(G, T) { // いちばん強い組み合わせ：回復1人・守り1人・攻撃2人
  const l = G.owned().map(n => fighter(G, n, T)).sort((a, b) => b.cp - a.cp), got = [], add = rs => { const x = l.find(g => rs.includes(g.role) && !got.includes(g)); if (x) got.push(x); }; add([1, 3, 5]); add([1, 3, 5]); add([2, 0]); add([4]); for (const g of l) { if (got.length >= 4) break; if (!got.includes(g)) got.push(g); } return got.map(g => g.c.n);
}

export const lvTag = lv => `<em class="lt t${tierOf(lv)}">Lv<b>${lv}</b></em>`; // レベルの札（台座と同じ色）
export const pips = p => `<span class="pips${p >= ADV.plus ? ' max' : ''}" aria-label="${p}凸">${Array.from({ length: ADV.plus }, (_, i) => `<i${i < p ? ' class="on"' : ''}></i>`).join('')}</span>`;
