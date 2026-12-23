// 挑戦のルール（画面には触らない）：今日の迷宮（日替わり）・天空の塔（終わりなし）・今週の魔王（週替わり）
import { ELEMENTS, MOBS, powers } from './rules.js';
import { ZONES } from './maps.js';
import { hash, dayKey } from '../game.js';
import { might, rareFor, rollGear } from './gear.js';
const MOB = Object.keys(MOBS).filter(k => !MOBS[k].boss), BOSS = ['king', 'beetle', 'djinn', 'golem', 'dragon'], EL = Object.keys(ELEMENTS), at = (l, h) => l[Math.floor(h * l.length)];
/* 掟（きまり）：k は戦いの計算（core.js の mod）で使う名前 */
export const GOOD = [{ t: '必殺ゲージが2倍の速さでたまる', m: { chg: 1 } }, { t: '技の待ち時間が35%短い', m: { cdr: .35 } }, { t: '会心が出やすい', m: { crit: .22 } }, { t: 'みんなの足が速い', m: { spd: .18 } }, { t: '攻撃力が30%上がる', m: { atk: .3 } }, { t: '必殺技の威力が2倍', m: { ult: 1 } }];
export const BAD = [{ t: '敵の攻撃が強い', m: { eAtk: 1.25 } }, { t: '敵のHPが多い', m: { eHp: 1.35 } }, { t: '敵の攻撃が早く来る', m: { eWarn: .78 } }, { t: '敵がつぎつぎ攻撃してくる', m: { eCd: .7 } }, { t: '敵の数が多い', m: { more: 1.5 } }, { t: '回復する量が半分', m: { eHeal: .5 } }, { t: '敵の足が速い', m: { eSpd: 1.45 } }];
const merge = l => Object.assign({}, ...l.map(x => x.m));
/* おすすめの戦力：そのレベルの、ふつうの子4人ぶん */
export const mightAt = (lv, k = 1) => { let s = 0; for (const [r, p] of [[1, [60, 90, 60, 60, 60, 60]], [2, [60, 60, 90, 60, 60, 60]], [3, [60, 60, 60, 90, 60, 60]], [4, [60, 60, 60, 60, 90, 60]]]) { const P = powers({ p, s: 3 }, lv); s += might({ a: r === 2 ? P[2] / 1.5 * .6 + P[1] * .4 : P[r === 4 ? 4 : r] * (r === 4 ? .6 : 1) + (r === 4 ? P[3] * .4 : 0), hp: P[0], cr: .1, role: r }); } return Math.round(s * k); };
export const needOf = T => Math.round(mightAt(Math.min(100, T.lv)) * (1 + Math.max(0, T.lv - 100) * .012) * (T.hp / 1.6) ** .6 * (T.atk / 2.4) ** .4); // おすすめの戦力

/* ---------- 今日の迷宮 ---------- */
export const MAZE = { max: 20, time: 240, tiers: r => Math.min(100, 10 * r), hp: r => (1.2 + .1 * Math.min(10, r)) * 1.15 ** Math.max(0, r - 10), atk: r => (1.45 + .175 * Math.min(10, r)) * 1.15 ** Math.max(0, r - 10) }; // 難しさ1〜20。10でLv100、その先は敵の力だけが上がる
export function mazeOf(day = dayKey()) {
  const h = k => hash(day + '迷宮' + k), w = new Date(day + 'T00:00').getDay(), el = at(EL, h('主役')), good = at(GOOD, h('良')), bad = at(BAD, h('悪')), zi = Math.floor(h('島') * 5);
  return { day, zi, boss: at(BOSS, h('ぬし')), set: w ? w - 1 : null, el, good, bad, mobs: [0, 1, 2].map(i => at(MOB, h('敵' + i))), name: at(['ねむれる', 'まよいの', 'さかさまの', 'こだまの', 'わすれられた', 'きらめきの', 'ささやきの', 'まぼろしの'], h('名')) + at(['回廊', '地下宮', '書庫', '庭園', '宝物殿', '祭壇', '水路', '鏡の間'], h('名2')) };
}
export function mazeTrial(M, r) {
  const lv = MAZE.tiers(r), more = M.bad.m.more || 1, n = Math.round((4 + Math.min(3, r / 3)) * more), t = MAZE.time; return { kind: 'maze', title: M.name, sub: `難しさ ${r}`, r, zi: M.zi, time: t, lv, hp: MAZE.hp(r), atk: MAZE.atk(r), xp: 5, mod: merge([M.good, M.bad]), feat: { el: M.el, v: .35 }, waves: [{ m: [[M.mobs[0], lv - 2, n], [M.mobs[1], lv - 2, Math.max(1, n - 3)]] }, { m: [[M.mobs[1], lv - 1, n], [M.mobs[2], lv - 1, Math.max(2, n - 2)]] }, { boss: [M.boss, lv + 1], m: [[M.mobs[2], lv - 1, 2]] }] };
}
export function mazeGift(M, r, first, rnd = Math.random) { // クリアのごほうび。first=その日の1回目（休んだぶんは3回までたまる）
  const lv = MAZE.tiers(r) + Math.max(0, r - 10) * 4, g = min => rollGear({ s: M.set ?? undefined, rare: rareFor(lv, rnd, min) }, rnd), gear = [g(1), g(1)], base = { star: 1 + Math.floor(r / 5), dust: 10 + 3 * r, medal: 1, exp: 2 };
  if (first) { gear.push(g(r > 2 ? 3 : 2), g(2)); base.star += 5 + Math.floor(r / 2); base.dust += 40 + 6 * r; base.medal += 3; base.coin = 5; base.wish = 12; base.exp += 20; } return { ...base, gear };
}

/* ---------- 天空の塔 ---------- */
export const TOWER = { time: 180, fast: 20 }; // この秒数より早く勝つと、2階ぶんとばせる
export const towerLv = f => (f <= 92 ? 8 + f : 100 + Math.floor((f - 92) / 2)), towerHp = f => (1.15 + .013 * Math.min(92, f)) * 1.02 ** Math.max(0, f - 92), towerAtk = f => (1.4 + .02 * Math.min(92, f)) * 1.02 ** Math.max(0, f - 92);
export function towerOf(f) {
  const h = k => hash('塔' + f + k), b = Math.floor((f - 1) / 10), zi = b % 5, big = f % 10 === 0, mid = f % 5 === 0, lv = towerLv(f), z = ZONES[zi].mobs.map(m => m[0]), kinds = [at(z, h('a')), at(h('x') < .4 ? MOB : z, h('b')), at(z, h('c'))], bad = f > 20 && f % 2 === 0 ? at(BAD, h('掟')) : big ? at(BAD, h('掟')) : null, n = Math.round((4 + (f % 3)) * (bad?.m.more || 1));
  return { kind: 'tower', title: `天空の塔 ${f}階`, sub: big ? '番人の間' : mid ? 'ぬしの間' : '', f, zi, time: TOWER.time, lv, hp: towerHp(f) * (big ? 1.35 : mid ? 1.15 : 1), atk: towerAtk(f) * (big ? 1.15 : 1), xp: 5, mod: bad?.m || {}, bad, big, mid, waves: mid ? [{ m: [[kinds[0], lv - 1, n]] }, { boss: [big ? BOSS[zi] : at(BOSS, h('d')), lv + 1], m: big ? [[kinds[1], lv, 2]] : [] }] : [{ m: [[kinds[0], lv - 1, n]] }, { m: [[kinds[1], lv, n - 1], [kinds[2], lv, 2]] }] };
}
export function towerGift(f, rnd = Math.random) { const mid = f % 5 === 0, big = f % 10 === 0, lv = towerLv(f), r = { dust: 10 + Math.min(100, f), star: 1, coin: 1, wish: 2, exp: 3 }; if (mid) { r.star += 2; r.coin += 1; r.gear = [rollGear({ rare: rareFor(lv, rnd, 3) }, rnd)]; } if (big) { r.star += 4; r.coin += 5; r.medal = 5; r.exp += 10; r.gear = [rollGear({ rare: f > 20 ? 4 : 3 }, rnd)]; } return r; }

/* ---------- 今週の魔王 ---------- */
export const RAID = { time: 120, steps: 30, at: n => Math.round(20000 * 1.22 ** (n - 1) / 1000) * 1000 }; // n段目にとどくのに必要なダメージ
export const weekKey = (t = Date.now()) => { const d = new Date(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dayKey(d); };
export function raidOf(week = weekKey()) { const h = k => hash(week + '魔王' + k), i = Math.floor(Date.parse(week) / 6048e5) % 5; return { week, boss: BOSS[i], zi: i, el: at(EL, h('弱点')), good: at(GOOD, h('良')), name: at(['憤怒の', '夜明けの', '紅蓮の', '終わりの', '千年の', '深淵の', '雷鳴の', '白銀の'], h('名')) }; }
export const raidTrial = (Q, lv) => ({ kind: 'raid', title: Q.name + MOBS[Q.boss].name, sub: '今週の魔王', zi: Q.zi, time: RAID.time, lv, hp: 1, atk: 1.9, xp: 2, mod: Q.good.m, feat: { el: Q.el, v: .5 }, waves: [{ boss: [Q.boss, lv], m: [] }] });
export const raidStep = s => { let n = 0; while (n < RAID.steps && s >= RAID.at(n + 1)) n++; return n; };
export function raidGift(n, rnd = Math.random) { const r = { star: 1 + Math.floor(n / 6), dust: 15 + 4 * n, coin: 1, wish: 2, exp: 4 }; if (n % 5 === 0) { r.medal = 3; r.gear = [rollGear({ rare: n > 9 ? 4 : 3 }, rnd)]; } return r; }

/* ---------- 遠征：ギルドの仲間を送りだす ---------- */
export const EXP = { slots: 3, size: 5, hours: 6, bond: 8 };
export function placesOf(day = dayKey()) { // 日替わりの行き先。合う属性の子を入れるほど、持ちかえりが増える
  const h = k => hash(day + '遠征' + k), used = new Set(); return [['coin', 'コイン'], ['dust', '魔石'], ['star', '覚醒の星']].map(([g, gn], i) => { const els = []; for (let j = 0; els.length < 2; j++) { const e = at(EL, h(i + ':' + j)); if (!used.has(e)) { used.add(e); els.push(e); } } return { i, g, gn, els, name: at(['北の海', '竜のねむる谷', '星くず砂漠', '月の湖', '雲の港町', '古い見はり塔', '花の都', '氷の洞くつ', '巨人の足あと', '風の図書館', '虹の滝', '黄金の遺跡'], h(i + '名')) }; });
}
export const expScore = (P, team) => Math.round(team.reduce((a, c) => a + 8 + c.s * 2 + (P.els.includes(c.el) ? 10 : 0) + (c.tight ? 4 : 0), 0)); // 5人で50〜160くらい
export const expGift = (P, sc) => (P.g === 'coin' ? { coin: Math.round(sc / 30), exp: 4 } : P.g === 'dust' ? { dust: Math.round(sc * .6), exp: 4 } : { star: Math.round(sc / 40), exp: 4 });
