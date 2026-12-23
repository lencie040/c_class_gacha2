// 装備のルールと計算（画面には触らない）。武器・よろい・お守りの3つを1人ずつ身につける
export const RARE = [null, { k: '銅', c: '#b5713a' }, { k: '銀', c: '#7f8ea4' }, { k: '金', c: '#d79a00' }, { k: '虹', c: '#8a55d2' }];
export const SLOTS = [{ k: '武器', t: '攻撃' }, { k: 'よろい', t: 'HPと守り' }, { k: 'お守り', t: '技と必殺技' }];
/* セット：同じ名前を2つ・3つそろえると、力がつく */
export const SETS = [
  { k: '獅子王', c: '#e5483a', two: { atk: .12 }, three: { basic: .3 }, name: ['の剣', 'のよろい', 'の牙'], d: ['攻撃力 +12%', '通常攻撃の威力 +30%'] },
  { k: '巨人', c: '#b5793e', two: { hp: .15 }, three: { less: .12 }, name: ['の大槌', 'の岩よろい', 'のこぶし石'], d: ['HP +15%', '受けるダメージ -12%'] },
  { k: '賢者', c: '#3b8fd0', two: { sk: .12 }, three: { cdr: .2 }, name: ['の杖', 'のローブ', 'の書'], d: ['技の威力 +12%', '技の待ち時間 -20%'] },
  { k: '女神', c: '#3a9d68', two: { heal: .2 }, three: { regen: .01 }, name: ['の竪琴', 'の羽衣', 'のしずく'], d: ['回復する量 +20%', '戦いのあいだ、毎秒HPが1%回復'] },
  { k: '疾風', c: '#2bb0a0', two: { spd: .1 }, three: { crit: .12 }, name: ['の双剣', 'の軽よろい', 'の羽根'], d: ['はやさ +10%', '会心率 +12%'] },
  { k: '魔竜', c: '#7a4fd0', two: { ult: .18 }, three: { chg: .35 }, name: ['の爪', 'のうろこ', 'の心臓'], d: ['必殺技の威力 +18%', '必殺ゲージのたまる速さ +35%'] },
];
/* つく効果。v=いちばん良いときの数値 */
export const OPT = { atk: ['攻撃力', .08], hp: ['HP', .1], def: ['守り', .1], sk: ['技の威力', .1], ult: ['必殺技の威力', .14], crit: ['会心率', .05], cd: ['会心ダメージ', .12], heal: ['回復する量', .12], spd: ['はやさ', .05], chg: ['必殺ゲージ', .08], boss: ['ボスへのダメージ', .1] };
const KEYS = Object.keys(OPT), GRADE = [.3, .28, .22, .13, .07], MAIN = [0, .06, .09, .12, .16];
export const GEAR = { max: 15, bag: 150, craft: 20, reroll: 40, pity: 10, back: .8, scrap: [0, 4, 10, 25, 70] }; // reroll=打ち直しに使う魔石、pity=この回数つづけて打ち直すと、最高の数値が確定
export const optVal = ([k, g]) => OPT[k][1] * (.4 + .15 * (g - 1));
export const mainVal = (g, l = g.l) => MAIN[g.r] * (1 + .1 * l);
export const mainOf = (g, l) => { const v = mainVal(g, l); return g.k === 0 ? { atk: v } : g.k === 1 ? { hp: v, def: v * .6 } : { sk: v * .8, ult: v * .8 }; };
export const gearName = g => SETS[g.s].k + SETS[g.s].name[g.k];
export const upCost = (g, l = g.l) => Math.round((15 + 9 * l) * [0, .5, .75, 1, 1.25][g.r]);
export const spent = g => { let n = 0; for (let l = 0; l < g.l; l++) n += upCost(g, l); return n; };
export const scrapOf = g => GEAR.scrap[g.r] + Math.round(spent(g) * GEAR.back); // 分解すると、使った魔石の8割がもどる
const grade = r => { let x = r(); for (let i = 0; i < 5; i++) if ((x -= GRADE[i]) < 0) return i + 1; return 1; };
export function rollOpt(have, r = Math.random, best = false) { const l = KEYS.filter(k => !have.includes(k)); return [l[Math.floor(r() * l.length)], best ? 5 : grade(r)]; }
export function rollGear({ s, k, rare }, r = Math.random) { const g = { s: s ?? Math.floor(r() * 6), k: k ?? Math.floor(r() * 3), r: rare, l: 0, o: [] }; for (let i = 0; i < rare; i++) g.o.push(rollOpt(g.o.map(o => o[0]), r)); return g; }
/* 難しさ（敵のレベル）で変わる、銅・銀・金・虹の出やすさ */
export function rareFor(lv, r = Math.random, min = 1) { const k = Math.min(1.4, lv / 100), p = [0, Math.max(0, .62 - k * .55), .34, .05 + k * .38, k < .3 ? 0 : (k - .2) * .14]; let x = r() * (p[1] + p[2] + p[3] + p[4]); for (let i = 1; i < 5; i++) if ((x -= p[i]) < 0) return Math.max(min, i); return min; }
/* 身につけた3つから、効果の合計 */
export function sumGear(list) {
  const b = {}, n = {}, add = o => { for (const k in o) b[k] = (b[k] || 0) + o[k]; }; for (const g of list) { if (!g) continue; add(mainOf(g)); for (const o of g.o) add({ [o[0]]: optVal(o) }); n[g.s] = (n[g.s] || 0) + 1; }
  for (const s in n) { if (n[s] > 1) add(SETS[s].two); if (n[s] > 2) add(SETS[s].three); } return b;
}
/* 強さのめやす（戦力）：攻撃する力と、たおれにくさから計算する。base={a,hp,cr,role} は装備なしの力 */
export function might({ a, hp, cr, role }, b = {}) {
  const v = k => b[k] || 0, hit = a * (1 + v('atk')) * (1 + (cr + v('crit')) * (.6 + v('cd'))) * (1 + v('boss') * .4), dmg = hit * (.5 * (1 + v('basic')) * (1 + v('spd')) + .3 * (1 + v('sk')) / (1 - v('cdr')) + .2 * (1 + v('ult')) * (1 + v('chg'))), live = hp * (1 + v('hp')) * (1 + v('def') * .4) / (1 - v('less')) * (1 + v('regen') * 9) * (1 + v('heal') * (role === 4 ? 1.2 : .1));
  return (dmg * 10) ** .6 * live ** .4 * (role === 4 ? 1.12 : 1);
}
