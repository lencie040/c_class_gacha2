// 冒険のルール。数字はここを変えるだけで調整できます。
export const ADV = {
  cap: 50, step: 5, max: 100,                // レベルの上限。覚醒1回で step ずつ、max まで上がる
  wake: [10, 16, 24, 34, 46, 60, 76, 94, 114, 136], // 覚醒に使う「覚醒の星」（1回目〜10回目）
  plus: 5, plusRate: .05,                    // 凸の最大数と、1凸ごとに上がる全ステータス
  grow: .12,                                 // レベル1つごとの伸び
  gap: .035, gapMax: [.4, 1.8],             // レベルの差1つごとに、与える・受けるダメージが変わる割合と、その下限・上限
  star: { 1: 1, 2: 1.04, 3: 1.08, 4: 1.13, 5: 1.2 }, // ★の差は小さめ（どの子も育てれば戦える）
  oshi: 1.5,                                 // 推し（先頭の子）がもらう経験値の倍率
  few: [1, 1.7, 1.35, 1.15, 1],              // パーティの人数（0〜4人）ごとの、1人あたりの経験値の倍率
  brave: [1, 1.5, 1.2, 1.07, 1],             // 同じく、全ステータスの倍率。推し1人だけの旅でも進めるように
  late: .12, lateMax: 4,                     // パーティでいちばん高い子より下の子は、1レベル差ごとに経験値が増える
  learn: [1, 4, 8],                          // 技1・技2・必殺技をおぼえるレベル
  boost: [20, 35], boostRate: .15,           // このレベルになると、技の威力が上がる
  kills: [6, 2],                              // 1レベル上がるのに必要な、同じ強さの敵の数 = a + b×レベル
  mob: { hp: 330, atk: 12.5, de: 11, boss: 1.15 }, // 敵の強さのもと（bossはボスのHPの倍率）
  reward: { boss: 14, quest: 1, questBoss: 8 }, // 経験値：ボスは雑魚の何体ぶんか、やることを達成したときのおまけ
};
export const capOf = aw => Math.min(ADV.max, ADV.cap + ADV.step * (aw || 0)); // 覚醒した回数から、いまのレベル上限
export const TIERS = [['', ''], ['銅', '#b5713a'], ['銀', '#8c99a8'], ['金', '#d79a00'], ['紅', '#e0588a'], ['虹', '#7b61d9']], tierOf = lv => (lv >= ADV.cap ? 5 : Math.min(4, Math.floor(lv / 10))); // レベル10ごとに、足もとの台座が豪華になる
export const POWERS = ['HP', 'こうげき', 'まもり', 'まほう', 'ささえ', 'はやさ'];
/* 役割：いちばん高い能力で決まる。at=通常攻撃 [間隔, 威力, 射程, 範囲]、mix=攻撃に使う能力の割合 */
export const ROLES = [
  { k: '闘士', c: '#f08a24', hp: 1.45, de: 1.1, mix: [.45, .55, 0, 0, 0, 0], at: [.95, 1.2, 2.3, 1.5], tool: 'hammer', txt: 'ＨＰが高く、ねばり強い' },
  { k: '剣士', c: '#e5483a', hp: 1.05, de: .95, mix: [0, 1, 0, 0, 0, 0], at: [.78, 1.2, 2.5, 1.2], tool: 'sword', txt: '近くの敵に大ダメージ' },
  { k: '騎士', c: '#3b8fd0', hp: 1.3, de: 1.5, mix: [0, .4, .6, 0, 0, 0], at: [.9, .92, 2.2, 1.2], tool: 'shield', txt: '敵を引きつけて仲間を守る' },
  { k: '魔導士', c: '#8a55d2', hp: .88, de: .8, mix: [0, 0, 0, 1, 0, 0], at: [1.02, 1.12, 9.5, 1.1], tool: 'staff', far: 1, txt: '遠くからまとめて攻撃' },
  { k: '吟遊詩人', c: '#3a9d68', hp: 1, de: .95, mix: [0, 0, 0, .4, .6, 0], at: [.98, .82, 8.5, 0], tool: 'harp', far: 1, solo: 1.6, txt: '回復と応援で仲間を支える' },
  { k: '双剣士', c: '#e0a100', hp: .92, de: .85, mix: [0, .5, 0, 0, 0, .5], at: [.46, .64, 2.4, 0], tool: 'daggers', txt: 'すばやく何度も攻撃' },
];
/* 技：cd=待ち時間、m=威力（攻撃の何倍か） */
export const SKILLS = [
  [{ n: 'たいあたり', cd: 7, m: 2.3, r: 1.6, len: 6, kind: 'dash', stun: .8, d: '前に突進して、当たった敵をはじく' }, { n: 'ふんばり', cd: 17, heal: .28, guard: .45, dur: 6, r: 6, kind: 'brace', d: 'HPを回復し、しばらくダメージを減らして敵を引きつける' }, { n: '大地の行進', m: 1.9, hits: 5, r: 6.5, kind: 'march', d: '足ぶみの衝撃で、まわりの敵を5回攻撃' }],
  [{ n: '大回転', cd: 6, m: 2.4, r: 3.4, kind: 'spin', d: 'まわりの敵をまとめて切る' }, { n: '飛竜斬り', cd: 11, m: 3.5, r: 2.8, len: 9, stun: 1, kind: 'leap', d: '敵に飛びこんで大ダメージ。少しの間動けなくする' }, { n: '一刀両断', m: 9.5, r: 2, len: 13, kind: 'slash', d: '前方の敵をまとめて切りさく' }],
  [{ n: '盾アタック', cd: 7, m: 1.7, r: 2.6, stun: 1.4, kind: 'bash', d: '前の敵をはじき、動けなくして引きつける' }, { n: '守りの結界', cd: 16, shield: .2, dur: 9, kind: 'ward', d: '仲間全員に、ダメージを防ぐ盾をはる' }, { n: '大城壁', m: 4.8, r: 6.5, dur: 5, stun: 2, kind: 'wall', d: '敵を押しつぶし、5秒間だれも傷つかない' }],
  [{ n: '魔法弾', cd: 6, m: .95, hits: 5, kind: 'bolts', d: '敵を追いかける弾を5発うつ' }, { n: 'いん石', cd: 12, m: 3.7, r: 3.5, kind: 'meteor', d: '大きなかたまりを落として、まわりごと攻撃' }, { n: '星くず花火', m: 1.5, hits: 10, r: 7.5, kind: 'fireworks', d: '空から花火がふりそそぐ' }],
  [{ n: 'いやしの歌', cd: 9, heal: .2, kind: 'cheer', d: '仲間全員のHPを回復' }, { n: '勇気の歌', cd: 18, atk: .25, spd: .15, dur: 9, kind: 'buff', d: '仲間全員の攻撃とはやさを上げる' }, { n: '女神の大合唱', heal: .55, m: 4, r: 8, kind: 'chorus', d: '全員を大きく回復し、たおれた仲間も起こす' }],
  [{ n: 'かけぬけ', cd: 5, m: 2, r: 1.5, len: 7.5, kind: 'rush', d: '敵の中をかけぬけて切る' }, { n: 'みだれ打ち', cd: 11, m: .6, hits: 8, kind: 'flurry', d: '1体に8回つづけて攻撃' }, { n: '分身ラッシュ', m: 1.05, hits: 13, r: 9, kind: 'shadow', d: '分身しながら、まわりの敵を13回攻撃' }],
];
/* 属性：見た目と技の名前が変わる（相性はない） */
export const ELEMENTS = {
  hono: { k: '炎', n: 'ほのおの', c: '#ff6b35', d: '#ffd34a', p: 'flame' }, mizu: { k: '水', n: 'みずの', c: '#3aa0ee', d: '#b8e6ff', p: 'drop' }, kori: { k: '氷', n: 'こおりの', c: '#6fd0ee', d: '#ffffff', p: 'snow' },
  kami: { k: '雷', n: 'いなずま', c: '#f5b800', d: '#fff6a8', p: 'bolt' }, happa: { k: '草', n: 'はっぱの', c: '#4fb84a', d: '#d3f089', p: 'leaf' }, kaze: { k: '風', n: 'かぜの', c: '#3fc4a8', d: '#e2fff4', p: 'swirl' },
  hikari: { k: '光', n: 'きらめき', c: '#ff8ac0', d: '#fff0b8', p: 'star' }, yami: { k: '闇', n: 'やみの', c: '#7a4fd0', d: '#e0b5ff', p: 'moon' }, tsuchi: { k: '土', n: 'いわの', c: '#b5793e', d: '#f0d6a0', p: 'rock' },
};
const TYPE = { 炎: 'hono', 竜: 'hono', 闘: 'hono', 水: 'mizu', 氷: 'kori', 電: 'kami', 鋼: 'kami', 草: 'happa', 花: 'happa', 虫: 'happa', 食: 'happa', 飛: 'kaze', 無: 'kaze', 光: 'hikari', 妖: 'hikari', 虹: 'hikari', 賢: 'hikari', 超: 'hikari', 月: 'yami', 闇: 'yami', 霊: 'yami', 悪: 'yami', 虚: 'yami', 毒: 'yami', 反: 'yami', 埃: 'yami', 岩: 'tsuchi', 地: 'tsuchi', 古: 'tsuchi' };
const hue = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; return { s: M ? d / M : 0, h: !d ? 0 : ((M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360, v: M }; };
export function elementOf(c) { // タイプがある子はタイプから。ない子は、絵の色から決める
  for (const t of c.t || []) if (TYPE[t]) return TYPE[t]; const { h, s, v } = hue(c.a || '#888888');
  if (s < .16) return v > .8 ? 'kori' : v < .35 ? 'yami' : 'kaze'; return h < 18 ? 'hono' : h < 40 ? 'tsuchi' : h < 66 ? 'kami' : h < 150 ? 'happa' : h < 186 ? 'kaze' : h < 205 ? 'kori' : h < 245 ? 'mizu' : h < 292 ? (v < .5 ? 'yami' : 'hikari') : h < 345 ? 'hikari' : 'hono';
}
export const roleOf = c => c.p.indexOf(Math.max(...c.p));
export const growth = lv => 1 + ADV.grow * (lv - 1);
export const mobExp = lv => 10 * growth(lv);
export const need = lv => Math.round((ADV.kills[0] + ADV.kills[1] * lv) * mobExp(lv)); // 次のレベルまでに必要な経験値
const TOTAL = [0, 0]; for (let l = 1; l < ADV.max; l++) TOTAL[l + 1] = TOTAL[l] + need(l);
export const total = lv => TOTAL[Math.min(ADV.max, lv)];
export function level(xp) { let l = 1; while (l < ADV.max && xp >= TOTAL[l + 1]) l++; const a = TOTAL[l], b = l < ADV.max ? TOTAL[l + 1] - a : 1; return { lv: l, now: l < ADV.max ? xp - a : 1, need: b, k: l < ADV.max ? (xp - a) / b : 1 }; }
/* 6つのステータス（レベル・凸こみ） */
export function powers(c, lv, plus = 0) {
  const avg = c.p.reduce((a, b) => a + b, 0) / 6, k = growth(lv) * ADV.star[c.s] * (1 + ADV.plusRate * plus), q = c.p.map(v => Math.min(1.6, Math.max(.6, (v / avg) ** .6)));
  return q.map((v, i) => Math.round((i ? 12 : 130) * v * k * (i === 0 ? ROLES[roleOf(c)].hp : i === 2 ? ROLES[roleOf(c)].de : 1)));
}
/* 技の名前。元のデータに技の名前がある子は、必殺技にその名前を使う */
export function moves(c, info) {
  const r = roleOf(c), e = ELEMENTS[elementOf(c)], f = Object.fromEntries(info?.[c.n]?.f || []), own = (f['専用技'] || '').split(/\s*\/\s*/).filter(Boolean), q = t => t?.match(/「([^」]+)」/)?.[1];
  const ult = own.find(x => x.includes('★')) || own[0] || q(f['スペシャルスキル']) || `${c.k}・${SKILLS[r][2].n}`;
  return SKILLS[r].map((s, i) => ({ ...s, i, name: i < 2 ? e.n + s.n : ult, lv: ADV.learn[i] }));
}

/* 敵。hp/atk/de は強さの倍率、sp=歩くはやさ、see=気づく距離（0は攻撃されるまで何もしない）、mv=攻撃のしかた */
const M = (name, hp, atk, de, sp, see, r, h, mv, o = {}) => ({ name, hp, atk, de, sp, see, r, h, mv, ...o });
export const MOBS = {
  slime: M('ぷにスライム', .75, .7, .8, 3, 0, .8, 1.4, [{ k: 'hop', m: 1, r: 1.5, len: 3, w: .75, cd: 2.4 }], { walk: 'hop' }),
  bee: M('トゲバチ', .7, .75, .7, 3.6, 5.5, .7, 2.6, [{ k: 'shot', m: .8, w: .6, cd: 2.6, len: 8, sp: 8 }], { fly: 1.1 }),
  goblin: M('ゴブリン槍兵', 1, 1, 1, 3.4, 7, .7, 2.5, [{ k: 'dash', m: 1.2, r: .8, len: 6, w: .8, cd: 3.2 }]),
  king: M('スライム大王', 15, 1.15, 1.1, 3, 11, 2, 4.4, [{ k: 'slam', m: 1.2, r: 4, w: 1, cd: 3 }, { k: 'dash', m: 1.4, r: 1.9, len: 11, w: 1.1, cd: 6 }, { k: 'rain', m: .9, r: 1.8, n: 5, w: 1.1, cd: 8 }], { boss: 1, walk: 'hop' }),
  shroom: M('おどるキノコ', 1, .95, 1, 3.4, 6.5, .7, 2.4, [{ k: 'fan', m: 1.1, len: 3.6, a: 1.1, w: .75, cd: 2.8 }]),
  frog: M('ばくだんガエル', 1.25, .85, .7, 2.6, 5, .9, 1.5, [{ k: 'bomb', m: 1, r: 1.7, len: 7, w: .9, cd: 3.2 }], { walk: 'hop' }),
  owl: M('やみフクロウ', .8, 1.05, .8, 4.4, 8, .8, 2.8, [{ k: 'dash', m: 1.15, r: .9, len: 8, w: .7, cd: 3 }], { fly: 1.3 }),
  beetle: M('森のぬしクワガルド', 16, 1.2, 1.15, 3.8, 12, 2.2, 3.4, [{ k: 'fan', m: 1.4, len: 5.2, a: 1.2, w: .8, cd: 2.8 }, { k: 'dash', m: 1.5, r: 2, len: 13, w: 1, cd: 6 }, { k: 'spin', m: 1, r: 4.4, w: 1, cd: 9 }], { boss: 1 }),
  totem: M('いにしえの石像', 1.2, 1, 1.35, 2.8, 7, .8, 2.3, [{ k: 'pull', m: .6, r: 6, w: .8, cd: 7 }, { k: 'slam', m: 1.2, r: 2.5, w: .8, cd: 3 }]),
  lantern: M('おばけランタン', .95, 1.1, .75, 2.8, 8, .8, 2.6, [{ k: 'bomb', m: 1.25, r: 2, len: 9, w: 1, cd: 3.2 }]),
  spark: M('いかずち水晶', 1.15, 1.05, 1.2, 3.4, 7, .7, 2.3, [{ k: 'slam', m: 1.1, r: 3, w: .85, cd: 3, el: 'kami' }]),
  djinn: M('ランプの魔神', 17, 1.25, 1, 3.2, 12, 1.9, 5.4, [{ k: 'fan', m: 1.4, len: 7, a: .9, w: .95, cd: 3, el: 'hono' }, { k: 'rain', m: 1, r: 2, n: 6, w: 1.1, cd: 7, el: 'hono' }, { k: 'ring', m: 1.3, r: 9, in: 3.4, w: 1.4, cd: 10, el: 'hono' }], { boss: 1, fly: .4 }),
  magma: M('マグマスライム', 1.4, .95, .8, 2.8, 5, .95, 1.8, [{ k: 'hop', m: 1.1, r: 2, len: 5, w: .8, cd: 2.8 }], { walk: 'hop' }),
  imp: M('火ふきインプ', 1.05, 1.05, 1, 3, 8.5, .75, 2.5, [{ k: 'shot', m: .75, n: 3, w: .7, cd: 2.8, len: 9, sp: 10 }]),
  boulder: M('ゴロゴロ岩', 1.1, 1.15, 1.1, 4, 7.5, .85, 1.8, [{ k: 'dash', m: 1.25, r: 1, len: 9, w: .75, cd: 3 }]),
  golem: M('溶岩ゴーレム', 20, 1.25, 1.25, 2.8, 12, 2.5, 5, [{ k: 'slam', m: 1.4, r: 4.8, w: 1.1, cd: 3 }, { k: 'rain', m: 1, r: 2.1, n: 7, w: 1.1, cd: 7 }, { k: 'line', m: 1.6, r: 1.7, len: 14, w: 1.1, cd: 6 }], { boss: 1 }),
  skull: M('がいこつ魔術師', 1, 1.15, .95, 3.4, 9, .7, 2.8, [{ k: 'shot', m: .85, n: 2, w: .55, cd: 2.4, len: 10, sp: 12 }]),
  armor: M('のろいの鎧', 1.35, 1.15, 1.3, 3, 7, .85, 2.3, [{ k: 'hop', m: 1.35, r: 2.3, len: 6, w: .85, cd: 3 }], { walk: 'hop' }),
  ghost: M('やみのゴースト', 1, 1.2, .75, 3.8, 9, .8, 2.7, [{ k: 'fan', m: 1.2, len: 4.8, a: 1, w: .75, cd: 2.8, el: 'yami' }], { fly: .7 }),
  dragon: M('魔竜ガルドレイク', 26, 1.3, 1.2, 3.4, 14, 2.8, 6, [{ k: 'line', m: 1.6, r: 1.8, len: 15, w: 1, cd: 3.2 }, { k: 'fan', m: 1.5, len: 9, a: 1.1, w: 1.05, cd: 5 }, { k: 'rain', m: 1.1, r: 2, n: 9, w: 1.1, cd: 8 }, { k: 'ring', m: 1.4, r: 11, in: 4, w: 1.5, cd: 12 }], { boss: 1, fly: .5 }),
};
