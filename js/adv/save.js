// 冒険のセーブデータ（G.S.adv）と、凸・レベルの読みとり。ここの数字は、ほかのページの強さには使わない
import { ADV, ROLES, ELEMENTS, TIERS, tierOf, level, powers, roleOf, elementOf, total } from './rules.js';
import { QUESTS } from './maps.js';
let checked = null;
export function state(G) {
  let A = G.S.adv; const f = { v: 1, p: [], xp: {}, q: 0, k: 0, z: 0, hard: 0, rec: {}, auto: 0, tip: 0 };
  if (!A || typeof A !== 'object' || A.v !== 1) A = G.S.adv = f; if (checked !== A) { // 読みこんだときに一度だけ、おかしな値を直す
    for (const k in f) if (A[k] == null || typeof A[k] !== typeof f[k] || Array.isArray(A[k]) !== Array.isArray(f[k])) A[k] = f[k]; const int = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v | 0)) : a);
    A.q = int(A.q, 0, QUESTS.length); A.k = int(A.k, 0, Math.max(0, (QUESTS[A.q]?.n || 1) - 1)); A.z = int(A.z, 0, 4); A.hard = int(A.hard, 0, 9999); for (const [n, x] of Object.entries(A.xp)) if (!Number.isFinite(x) || x <= 0) delete A.xp[n]; else A.xp[n] = Math.min(total(ADV.cap), Math.round(x)); checked = A;
  } A.p = [...new Set(A.p)].filter(n => G.has(n) && G.by.has(n)).slice(0, 4); return A;
}
export const plusOf = (G, n) => Math.min(ADV.plus, Math.max(0, (G.S.own[n]?.[0] || 1) - 1)); // 凸：同じ子が2回目に来たときから1つずつ
export function growOf(G, n) { const c = G.by.get(n), A = state(G), l = level(A.xp[n] || 0), plus = plusOf(G, n), role = roleOf(c), el = elementOf(c); return { c, ...l, plus, role, R: ROLES[role], el, E: ELEMENTS[el], P: powers(c, l.lv, plus), rec: A.rec[n] || [0, 0] }; }
export function suggest(G, first) { // 推しに合わせて、守る子・回復する子・攻撃する子を1人ずつ選ぶ
  const A = state(G), got = [first], role = n => roleOf(G.by.get(n)), val = n => level(A.xp[n] || 0).lv * 10 + G.by.get(n).s * 2 + plusOf(G, n), own = G.owned().filter(n => n !== first).sort((a, b) => val(b) - val(a)), add = rs => { const n = own.find(n => !got.includes(n) && rs.includes(role(n))); if (n != null) got.push(n); };
  if (![0, 2].includes(role(first))) { const k = got.length; add([2]); if (got.length === k) add([0]); } if (role(first) !== 4) add([4]); if (got.length < 4) add([1, 3, 5]); for (const n of own) { if (got.length >= 4) break; if (!got.includes(n)) got.push(n); } return got.slice(0, 4);
}
export const lvTag = lv => `<em class="lt t${tierOf(lv)}">Lv<b>${lv}</b></em>`; // レベルの札（台座と同じ色）
export const pips = p => `<span class="pips${p >= ADV.plus ? ' max' : ''}" aria-label="${p}凸">${Array.from({ length: ADV.plus }, (_, i) => `<i${i < p ? ' class="on"' : ''}></i>`).join('')}</span>`;
