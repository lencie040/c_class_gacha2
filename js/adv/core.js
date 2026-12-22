// 冒険の計算（画面には触らない）。動き・戦い・仲間と敵の考え方・経験値
import { ADV, ROLES, MOBS, HARD, powers, moves, level, total, growth, mobExp, elementOf, roleOf } from './rules.js';
import { ZONES, BRIDGES, QUESTS, openTo, solids } from './maps.js';
const STEP = 1.15, TAU = Math.PI * 2, cl = (v, a, b) => Math.min(b, Math.max(a, v)), D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), A = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const balls = solids.map(l => l.flatMap(s => { if (s.r != null) return [{ x: s.x, z: s.z, r: s.r, h: s.h }]; const m = Math.min(s.hw, s.hd), L = Math.max(s.hw, s.hd), n = Math.max(1, Math.ceil(L / m)), ax = s.hw >= s.hd ? [s.c, -s.n] : [s.n, s.c]; return Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0 : (i / (n - 1) * 2 - 1) * (L - m); return { x: s.x + ax[0] * t, z: s.z + ax[1] * t, r: m * 1.12, h: s.h }; }); })); // よけるときに使う丸い近似
const inBox = (s, x, z, m = 0) => { const dx = x - s.x, dz = z - s.z; if (s.r != null) return dx * dx + dz * dz < (s.r + m) ** 2; return Math.abs(dx * s.c - dz * s.n) < s.hw + m && Math.abs(dx * s.n + dz * s.c) < s.hd + m; };

export function createWorld({ party, quest = { i: 0, n: 0 }, zone = 0, hard = 0, auto = false }, rnd = Math.random) {
  let ID = 0, open = hard ? 4 : openTo(quest.i); const later = [], pick = a => a[Math.floor(rnd() * a.length)], R = (a, b) => a + rnd() * (b - a);
  const W = { t: 0, units: [], mobs: [], shots: [], teles: [], drops: [], ev: [], lead: 0, auto, input: { x: 0, z: 0, atk: false, use: -1, dodge: false }, target: null, quest: { ...quest }, zone, hard, hot: 0, state: 'play', groups: [], kills: 0, lost: 0, get open() { return open; } };
  const ev = (k, o) => { W.ev.push({ k, ...o }); }, after = (t, f) => later.push({ t: W.t + t, f }), up = l => l.filter(u => u.hp > 0);

  /* ----- 地形 ----- */
  const desk = (x, z, m = .5) => { for (let i = 0; i <= open; i++) { const Z = ZONES[i]; if (Math.abs(x - Z.x) < Z.w / 2 - m && Math.abs(z - Z.z) < Z.d / 2 - m) return i; } return -1; };
  const bridge = (x, z, m = .5) => { for (let i = 0; i < open; i++) { const B = BRIDGES[i]; if (Math.abs(x - B.x) < B.w / 2 - (B.w > B.d ? 0 : m) && Math.abs(z - B.z) < B.d / 2 - (B.w > B.d ? m : 0)) return i; } return -1; };
  const top = (x, z, i = desk(x, z, 0)) => { if (i < 0) return bridge(x, z, 0) < 0 ? null : .3; let h = 0; for (const s of solids[i]) if (s.h > h && inBox(s, x, z)) h = s.h; return h; };
  const free = (x, z) => desk(x, z) >= 0 || bridge(x, z) >= 0;
  function move(u, dx, dz) { // 進む。高いものと机の外はよける。進めたら true
    let x = u.x + dx, z = u.z + dz; const i = desk(x, z, 0), ox = u.x, oz = u.z;
    if (i >= 0) for (let k = 0; k < 2; k++) for (const s of solids[i]) {
      if (s.h - u.gy <= STEP || (u.fly && s.h < 3.2)) continue; const px = x - s.x, pz = z - s.z, m = u.r;
      if (s.r != null) { const d = Math.hypot(px, pz), w = s.r + m; if (d < w && d > 1e-4) { x = s.x + px / d * w; z = s.z + pz / d * w; } } else { let lx = px * s.c - pz * s.n, lz = px * s.n + pz * s.c; const ex = s.hw + m - Math.abs(lx), ez = s.hd + m - Math.abs(lz); if (ex > 0 && ez > 0) { if (ex < ez) lx += Math.sign(lx || 1) * ex; else lz += Math.sign(lz || 1) * ez; x = s.x + lx * s.c + lz * s.n; z = s.z - lx * s.n + lz * s.c; } }
    }
    if (!free(x, z)) { if (free(x, oz)) z = oz; else if (free(ox, z)) x = ox; else { x = ox; z = oz; } }
    const g = top(x, z); if (g == null || (!u.fly && g - u.gy > STEP)) return false; u.x = x; u.z = z; u.gy = u.fly && g > 3 ? u.gy : g; return Math.hypot(x - ox, z - oz) > Math.hypot(dx, dz) * .3;
  }
  function steer(u, tx, tz) { // 目的地への向き。途中に高いものがあれば、ふちを回る
    let a = Math.atan2(tx - u.x, tz - u.z); const L = Math.hypot(tx - u.x, tz - u.z), i = desk(u.x, u.z, 0); if (i < 0) return a; let best = 9, B = null; const s = Math.sin(a), c = Math.cos(a);
    for (const b of balls[i]) { if (b.h - u.gy <= STEP) continue; const px = b.x - u.x, pz = b.z - u.z, f = px * s + pz * c, w = b.r + u.r + .25; if (f <= 0 || f > Math.min(9, L + b.r)) continue; const side = px * c - pz * s; if (Math.abs(side) < w && f - w < best) { best = f - w; B = { px, pz, w, side }; } }
    if (B) { const d = Math.hypot(B.px, B.pz), o = Math.asin(Math.min(1, B.w / Math.max(d, B.w))), base = Math.atan2(B.px, B.pz); u.lean = u.lean && u.leanT > W.t ? u.lean : B.side > 0 ? -1 : 1; u.leanT = W.t + .5; a = base + u.lean * (o + .06); } return a;
  }
  const go = (u, a, v, dt) => { u.dir += turn(u.dir, a) * Math.min(1, dt * 14); u.mv = v; const ok = move(u, Math.sin(a) * v * dt, Math.cos(a) * v * dt); if (!ok) { u.stuck = (u.stuck || 0) + dt; if (u.stuck > .35) { u.jam = W.t + .5; u.jamA = a + (rnd() < .5 ? 1.4 : -1.4); u.stuck = 0; } } else u.stuck = 0; return ok; };
  const walk = (u, tx, tz, v, dt) => go(u, u.jam > W.t ? u.jamA : steer(u, tx, tz), v, dt);

  /* ----- 仲間 ----- */
  function refresh(u) {
    const P = u.P = powers(u.c, u.lv, u.plus), k = growth(u.lv) * ADV.star[u.c.s] * (1 + ADV.plusRate * u.plus) * 12, M = u.R.mix, B = ADV.brave[party.length] || 1, hp = Math.round(P[0] * B), old = u.max || hp; u.max = hp; u.hp = u.hp == null ? u.max : Math.min(u.max, u.hp + Math.max(0, u.max - old));
    u.a = B * (party.length === 1 && u.R.solo || 1) * (M[0] * P[0] / 10.83 / u.R.hp + M[1] * P[1] + M[2] * P[2] / u.R.de + M[3] * P[3] + M[4] * P[4] + M[5] * P[5]); u.d = P[2] * B; u.sk = (.75 + .25 * P[3] / k) * (1 + ADV.boostRate * ADV.boost.filter(b => u.lv >= b).length); u.su = .6 + .4 * P[4] / k; u.ms = 7 * (.88 + .12 * P[5] / k); u.as = 1 / (.85 + .15 * P[5] / k); u.cr = .04 + .06 * P[5] / k;
  }
  party.forEach((p, i) => { const role = roleOf(p.c), u = { ally: 1, id: ++ID, i, n: p.c.n, c: p.c, role, R: ROLES[role], el: elementOf(p.c), moves: p.moves || moves(p.c), xp: p.xp || 0, plus: p.plus || 0, lv: level(p.xp || 0).lv, r: .6, dir: Math.PI, gy: 0, cd: [0, 0, 0], ult: 0, atk: 0, busy: 0, inv: 0, guard: 0, sh: 0, shT: 0, bA: 0, bS: 0, slow: 0, down: 0, mv: 0, think: 0, dodge: 0 }; refresh(u); W.units.push(u); });
  const knows = (u, i) => u.lv >= ADV.learn[i];
  function put(zi, x = ZONES[zi].x + ZONES[zi].camp[0], z = ZONES[zi].z + ZONES[zi].camp[1]) { W.zone = zi; W.units.forEach((u, i) => { u.x = x + [0, -2.3, 2.3, -1.1][i]; u.z = z + [0, .8, .8, 3][i]; if (!free(u.x, u.z)) { u.x = x; u.z = z; } u.gy = top(u.x, u.z) || 0; u.busy = 0; }); }

  /* ----- 敵 ----- */
  function spawn(type, lv, x, z, g) {
    const T = MOBS[type], k = growth(lv), hh = W.hard ? HARD.hp : 1, hk = W.hard ? HARD.atk * (1 + HARD.rise * (W.hard - 1)) : 1; let px = x, pz = z; if (!T.boss) for (let i = 0; i < 12; i++) { const a = R(0, TAU), d = Math.sqrt(rnd()) * (g?.rad || 3); px = x + Math.sin(a) * d; pz = z + Math.cos(a) * d; const h = top(px, pz); if (free(px, pz) && h != null && h < 2.2 && !W.mobs.some(m => Math.hypot(m.x - px, m.z - pz) < 1.7)) break; }
    const m = { id: ++ID, type, T, lv, x: px, z: pz, hx: px, hz: pz, r: T.r, fly: !!T.fly, gy: 0, dir: R(0, TAU), max: Math.round(ADV.mob.hp * k * T.hp * hh * (T.boss ? ADV.mob.boss : 1)), a: ADV.mob.atk * k * T.atk * hk, d: ADV.mob.de * k * T.de, st: 'idle', t: R(0, 2), cd: T.mv.map(() => R(.6, 1.6)), busy: 0, stun: 0, tg: null, mv: 0, g, born: W.t, th: new Map() }; m.gy = top(px, pz) || 0; m.hp = m.max; W.mobs.push(m); ev('spawn', { m }); return m;
  }
  function boss() { const zi = W.hard ? (W.hard - 1) % 5 : QUESTS[W.quest.i]?.z ?? 4, Z = ZONES[zi], [type, lv, x, z] = Z.boss, q = QUESTS[W.quest.i]; if (W.mobs.some(m => m.T.boss)) return; if (W.hard) return spawn(type, HARD.from + HARD.step * (W.hard - 1), Z.x + x, Z.z + z); if (q ? q.m === type : true) spawn(q ? type : ZONES[W.zone].boss[0], q ? lv : ZONES[W.zone].boss[1], ...(q ? [Z.x + x, Z.z + z] : [ZONES[W.zone].x + ZONES[W.zone].boss[2], ZONES[W.zone].z + ZONES[W.zone].boss[3]])); }
  if (!hard) ZONES.forEach((Z, zi) => Z.mobs.forEach(([type, lv, x, z, n, rad]) => { const g = { zi, type, lv, x: Z.x + x, z: Z.z + z, n, rad, wait: [] }; W.groups.push(g); }));
  const fill = zi => { for (const g of W.groups) if (g.zi === zi && !g.on) { g.on = 1; for (let i = 0; i < g.n; i++) spawn(g.type, g.lv, g.x, g.z, g); } };

  /* ----- ダメージ・回復・経験値 ----- */
  function hurt(s, t, m, o = {}) {
    if (t.hp <= 0 || t.inv > W.t || t.st === 'back') { if (t.inv > W.t && t.ally) ev('miss', { u: t }); return 0; }
    const a = s.a * (s.bA > W.t ? 1 + s.bAv : 1), crit = s.ally && rnd() < s.cr + (s.role === 5 ? .1 : 0); let v = a * m * 2 * a / (a + t.d) * R(.92, 1.08) * (crit ? 1.6 : 1) * Math.min(ADV.gapMax[1], Math.max(ADV.gapMax[0], 1 + (s.lv - t.lv) * ADV.gap)); if (t.guard > W.t) v *= 1 - t.gv; v = Math.max(1, Math.round(v));
    if (t.sh > 0) { const k = Math.min(t.sh, v); t.sh -= k; v -= k; if (!v) ev('block', { u: t }); } if (v) { t.hp = Math.max(0, t.hp - v); ev('hit', { s, t, v, crit, el: o.el || s.el, big: o.big }); } W.hot = W.t + 4;
    if (t.ally) t.ult = Math.min(100, t.ult + v / t.max * 40); else { if (s.ally) { t.th.set(s.i, (t.th.get(s.i) || 0) + v * (s.role === 2 ? 2.4 : s.role === 0 ? 1.5 : 1)); if (!t.tg) { t.tg = s; wake(t); } } if (o.stun && !t.T.boss) { t.stun = Math.max(t.stun, o.stun); t.busy = 0; for (const e of W.teles) if (e.by === t) e.off = 1; } if (o.kb && !t.T.boss) { const d = o.dir ?? A(s, t); after(0, () => { for (let i = 0; i < 4; i++) move(t, Math.sin(d) * o.kb / 4, Math.cos(d) * o.kb / 4); }); } }
    if (t.hp <= 0) t.ally ? fall(t) : die(t); return v;
  }
  function heal(u, v, s) { if (u.hp <= 0) return; const k = Math.min(u.max - u.hp, Math.round(v)); u.hp += k; if (v > 0 && (k > 0 || !s)) ev('heal', { u, v: Math.max(k, 0) }); }
  function fall(u) { u.down = 14; u.busy = 0; u.sh = 0; ev('fall', { u }); const alive = up(W.units); if (!alive.length) { W.state = 'wipe'; W.lost++; W.auto2 = W.auto; ev('wipe', {}); after(3.2, () => { if (W.hard) { ev('hardlose', {}); return; } for (const m of W.mobs) { if (m.T.boss) { m.hp = m.max; m.st = 'idle'; m.x = m.hx; m.z = m.hz; } m.tg = null; m.th.clear(); if (m.st !== 'idle') m.st = 'back'; } for (const x of W.units) { x.down = 0; x.hp = x.max; } W.teles.length = 0; W.shots.length = 0; put(W.zone); W.lead = 0; W.state = 'play'; W.hot = 0; ev('camp', {}); }); } else if (W.units[W.lead] === u) { W.lead = alive[0].i; ev('lead', { u: alive[0] }); } }
  function gain(xp, all = true) { const ref = Math.max(...W.units.map(u => u.lv)); for (const u of W.units) { const k = (u.i === 0 ? ADV.oshi : 1) * ADV.few[W.units.length] * Math.min(ADV.lateMax, 1 + ADV.late * (ref - u.lv)), v = Math.round(xp * k); if (u.lv >= ADV.cap) continue; u.xp = Math.min(total(ADV.cap), u.xp + v); if (u.i === 0) ev('exp', { v }); const l = level(u.xp).lv; if (l > u.lv) { const from = u.lv; u.lv = l; refresh(u); if (u.hp > 0) u.hp = u.max; ev('level', { u, from, to: l, got: ADV.learn.map((x, i) => (x > from && x <= l ? i : -1)).filter(i => i >= 0) }); } } }
  function die(m) {
    m.st = 'dead'; W.kills++; W.mobs.splice(W.mobs.indexOf(m), 1); for (const e of W.teles) if (e.by === m) e.off = 1; if (W.target === m) W.target = null; ev('die', { m });
    const top = Math.max(...W.units.map(u => u.lv)), k = m.lv < top - 6 ? Math.max(.15, 1 - (top - 6 - m.lv) * .12) : 1; if (!W.hard) gain(mobExp(m.lv) * (m.T.boss ? ADV.reward.boss : .7 + m.T.hp * .3) * k); if (m.g) m.g.wait.push(W.t + R(11, 16));
    for (let i = 0, n = m.T.boss ? 6 : rnd() < .22 ? 1 : 0; i < n; i++) { const a = R(0, TAU), d = m.T.boss ? R(1.5, 4) : .4; const x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d; if (free(x, z)) W.drops.push({ id: ++ID, x, z, y: top_(x, z), k: 'heal', t: W.t }); }
    if (W.hard) { ev('hardwin', { m }); return; } const q = QUESTS[W.quest.i]; if (q && q.m === m.type) { W.quest.n++; ev('quest', { n: W.quest.n, of: q.n }); if (W.quest.n >= q.n) clear(q, m); }
  }
  const top_ = (x, z) => top(x, z) || 0;
  function clear(q, m) { const lv = m.lv, bossed = m.T.boss; W.quest.i++; W.quest.n = 0; W.lost = 0; const before = open; open = openTo(W.quest.i); ev('clear', { q, boss: bossed, end: W.quest.i >= QUESTS.length, open: open > before ? open : 0 }); gain(mobExp(lv) * q.n * (bossed ? ADV.reward.questBoss : ADV.reward.quest)); if (open > before) fill(open); after(bossed ? 4 : 1.4, () => { ev('next', { q: QUESTS[W.quest.i] }); if (QUESTS[W.quest.i]?.m === ZONES[QUESTS[W.quest.i]?.z ?? 0]?.boss[0]) boss(); }); }

  /* ----- 範囲と当たり ----- */
  const inside = (e, u, m = 0) => { const dx = u.x - e.x, dz = u.z - e.z, d = Math.hypot(dx, dz); if (e.s === 'circle') return d < e.r + m; if (e.s === 'ring') return d < e.r + m && d > e.in - m; const s = Math.sin(e.dir), c = Math.cos(e.dir), f = dx * s + dz * c, w = dx * c - dz * s; if (e.s === 'line') return f > -m - .4 && f < e.len + m && Math.abs(w) < e.r + m; return d < e.len + m && (d < 1 || Math.abs(turn(e.dir, Math.atan2(dx, dz))) < e.a / 2 + m / Math.max(1, d)); };
  const tele = (by, o) => { const e = { id: ++ID, by, t: W.t, end: W.t + o.w, ...o }; for (const u of W.units) if (rnd() < (u.i === W.lead ? .82 : .58)) (e.av ||= new Set()).add(u.i); W.teles.push(e); ev('tele', { e }); return e; };
  const foes = (x, z, r) => W.mobs.filter(m => m.st !== 'back' && Math.hypot(m.x - x, m.z - z) < r + m.r);
  const near = (u, r, f) => { let b = null, bd = r; for (const m of W.mobs) { if (m.st === 'back' || (f && !f(m))) continue; const d = D(u, m) - m.r; if (d < bd) { bd = d; b = m; } } return b; };
  const area = (u, x, z, r, m, o) => { const l = foes(x, z, r); for (const t of l) hurt(u, t, m, o); return l.length; };
  const line = (u, x, z, dir, len, r, m, o) => { const e = { s: 'line', x, z, dir, len, r }; let n = 0; for (const t of [...W.mobs]) if (t.st !== 'back' && inside(e, t, t.r)) { hurt(u, t, m, o); n++; } return n; };
  const slide = (u, dir, len, t, f) => { const n = Math.max(3, Math.round(t * 60)); u.busy = W.t + t; for (let i = 0; i < n; i++) after(t * i / n, () => { if (u.hp <= 0) return; move(u, Math.sin(dir) * len / n, Math.cos(dir) * len / n); f?.(i); }); };
  const charge = (u, v) => { u.ult = Math.min(100, u.ult + v * u.su); };

  /* ----- 仲間の攻撃と技 ----- */
  function attack(u, t) {
    const [iv, m, , r] = u.R.at; u.atk = W.t + iv * u.as * (u.bS > W.t ? .85 : 1); u.dir = A(u, t); u.combo = ((u.combo || 0) + 1) % 3; const w = u.R.far ? .16 : .12; u.busy = Math.max(u.busy, W.t + w); ev('atk', { u, t, c: u.combo }); const k = m * (u.combo === 0 && !u.R.far ? 1.35 : 1);
    after(w, () => { if (u.hp <= 0) return; if (u.R.far) { shoot(u, t, k, { r, el: u.el, heal: u.role === 4 }); return; } if (t.hp <= 0 || D(u, t) > u.R.at[2] + t.r + 1.4) return; hurt(u, t, k); charge(u, 3.4 * iv); if (r) for (const o of foes(t.x, t.z, r)) if (o !== t) hurt(u, o, k * .5); });
  }
  function shoot(u, t, m, o = {}) { W.shots.push({ id: ++ID, by: u, x: u.x + Math.sin(u.dir) * .7, z: u.z + Math.cos(u.dir) * .7, y: u.gy + 1.1, t, dir: o.dir ?? u.dir, sp: o.sp || 17, m, life: 1.6, ...o }); }
  function use(u, i, t) { // 技を出す
    const s = u.moves[i]; if (!s || !knows(u, i) || u.hp <= 0 || u.busy > W.t + .02 || (i < 2 ? u.cd[i] > W.t : u.ult < 100)) return false; t ||= W.target?.hp > 0 && D(u, W.target) < 13 ? W.target : near(u, 12); if (t) u.dir = A(u, t);
    if (i < 2) u.cd[i] = W.t + s.cd * (u.i === W.lead ? 1 : 1.12); else { u.ult = 0; u.inv = Math.max(u.inv, W.t + .9); } const m = (s.m || 0) * u.sk, el = u.el, x = t ? t.x : u.x + Math.sin(u.dir) * 4, z = t ? t.z : u.z + Math.cos(u.dir) * 4, dir = u.dir; ev('skill', { u, i, s, dir, x, z, t }); u.busy = W.t + .3; W.hot = Math.max(W.hot, W.t + 1); const big = i === 2, hits = new Set();
    const K = {
      dash() { slide(u, dir, s.len, .3, () => { for (const o of foes(u.x, u.z, s.r)) if (!hits.has(o)) { hits.add(o); hurt(u, o, m, { stun: s.stun, kb: 2.2, dir }); } }); u.inv = Math.max(u.inv, W.t + .3); },
      brace() { heal(u, u.max * s.heal * u.su, u); u.guard = W.t + s.dur; u.gv = s.guard; taunt(u, s.r); }, march() { for (let k = 0; k < s.hits; k++) after(.15 + k * .34, () => { ev('boom', { x: u.x, z: u.z, r: s.r, el, u }); area(u, u.x, u.z, s.r, m, { big }); }); u.busy = W.t + .4; },
      spin() { after(.16, () => area(u, u.x, u.z, s.r, m, { kb: .8 })); }, leap() { const d = t ? Math.max(0, D(u, t) - t.r - .7) : 4; slide(u, dir, Math.min(s.len, d), .42); u.inv = Math.max(u.inv, W.t + .42); after(.43, () => { ev('boom', { x, z, r: s.r, el, u }); area(u, x, z, s.r, m, { stun: s.stun }); }); },
      slash() { u.busy = W.t + .55; after(.38, () => { ev('cut', { u, dir, len: s.len, el }); line(u, u.x, u.z, dir, s.len, s.r, m, { big }); }); }, bash() { after(.14, () => { for (const o of foes(u.x + Math.sin(dir) * 1.3, u.z + Math.cos(dir) * 1.3, s.r)) { hurt(u, o, m, { stun: s.stun, kb: 1.6, dir }); o.tg = u; o.th.set(u.i, (o.th.get(u.i) || 0) + u.a * 6); } }); },
      ward() { for (const a of up(W.units)) { a.sh = Math.round(u.max * s.shield * (a === u ? 1.3 : 1)); a.shT = W.t + s.dur; } }, wall() { after(.3, () => { ev('boom', { x: u.x, z: u.z, r: s.r, el, u, wall: 1 }); area(u, u.x, u.z, s.r, m, { stun: s.stun, big }); taunt(u, s.r + 2); }); for (const a of up(W.units)) a.inv = Math.max(a.inv, W.t + s.dur); },
      bolts() { for (let k = 0; k < s.hits; k++) after(.08 + k * .1, () => { const o = t?.hp > 0 ? t : near(u, 12); shoot(u, o, m, { dir: dir + (k - 2) * .42, el, sp: 15, r: .8, home: 7 }); }); }, meteor() { ev('fall_', { x, z, r: s.r, el, w: .75 }); after(.75, () => { ev('boom', { x, z, r: s.r, el, u, big: 1 }); area(u, x, z, s.r, m, {}); }); },
      fireworks() { for (let k = 0; k < s.hits; k++) after(.2 + k * .15, () => { const l = foes(x, z, s.r), o = l.length ? pick(l) : null, a = R(0, TAU), d = R(0, s.r * .8), px = o ? o.x : x + Math.sin(a) * d, pz = o ? o.z : z + Math.cos(a) * d; ev('fall_', { x: px, z: pz, r: 2, el, w: .4, fw: k }); after(.4, () => { ev('boom', { x: px, z: pz, r: 2.2, el, u, fw: 1 }); area(u, px, pz, 2.2, m, { big }); }); }); },
      cheer() { for (const a of up(W.units)) heal(a, a.max * s.heal * u.su, u); }, buff() { for (const a of up(W.units)) { a.bA = W.t + s.dur; a.bAv = s.atk; a.bS = W.t + s.dur; } }, chorus() { for (const a of W.units) { if (a.hp <= 0) { a.hp = 1; a.down = 0; ev('rise', { u: a }); } heal(a, a.max * s.heal * u.su, u); } for (let k = 0; k < 3; k++) after(.2 + k * .3, () => { ev('boom', { x: u.x, z: u.z, r: s.r, el, u, song: 1 }); area(u, u.x, u.z, s.r, m / 3, { big }); }); },
      rush() { slide(u, dir, s.len, .2, () => { for (const o of foes(u.x, u.z, s.r)) if (!hits.has(o)) { hits.add(o); hurt(u, o, m); } }); u.inv = Math.max(u.inv, W.t + .28); }, flurry() { if (!t) return; u.busy = W.t + .75; for (let k = 0; k < s.hits; k++) after(.06 + k * .085, () => { if (t.hp > 0 && u.hp > 0) { if (D(u, t) > t.r + 1.8) { const a = A(u, t), d = D(u, t) - t.r - 1.2; move(u, Math.sin(a) * d, Math.cos(a) * d); } hurt(u, t, m); ev('slice', { u, t, k }); } }); },
      shadow() { u.busy = W.t + 1.5; u.inv = W.t + 1.7; const ox = u.x, oz = u.z; for (let k = 0; k < s.hits; k++) after(.1 + k * .11, () => { const l = foes(ox, oz, s.r + 3); if (!l.length) return; const o = pick(l); ev('blink', { u, t: o, k }); hurt(u, o, m, { big }); }); },
    }; K[s.kind](); if (i < 2) charge(u, 7); return true;
  }
  function taunt(u, r) { for (const o of foes(u.x, u.z, r)) { o.tg = u; o.lock = W.t + 6; o.th.set(u.i, (o.th.get(u.i) || 0) + u.a * 8); wake(o); } ev('taunt', { u, r }); }
  function dodge(u, a) { if (u.dodge > W.t || u.busy > W.t || u.hp <= 0) return false; u.dodge = W.t + 1.1; u.inv = Math.max(u.inv, W.t + .34); u.dir = a; slide(u, a, 4.6, .24); ev('dodge', { u, dir: a }); return true; }
  const danger = u => W.teles.find(e => !e.off && e.av?.has(u.i) && inside(e, u, .7)), escape = (u, e) => { if (e.s === 'circle') return D(u, e) < .2 ? u.dir : A(e, u); if (e.s === 'ring') return D(u, e) - e.in < e.r - D(u, e) ? A(u, e) : A(e, u); const w = (u.x - e.x) * Math.cos(e.dir) - (u.z - e.z) * Math.sin(e.dir); return e.dir + (w >= 0 ? 1 : -1) * Math.PI / 2; };

  /* ----- 仲間の考え方 ----- */
  function skills(u, t, dt) { // 自動で技を使う
    u.think -= dt; if (u.think > 0) return false; u.think = R(.25, .6); const hurtN = up(W.units).filter(a => a.hp < a.max * .62).length, low = u.hp < u.max * .6, bossed = t?.T.boss, n = t ? foes(t.x, t.z, 4).length : 0, d = t ? D(u, t) - t.r : 99;
    if (u.ult >= 100 && knows(u, 2) && t && (u.role === 4 ? hurtN > 1 || W.units.some(a => a.hp <= 0) || (bossed && rnd() < .15) : (bossed || n > 1 || t.hp > t.max * .5) && d < (u.role === 3 ? 11 : u.role === 1 ? 6 : 4.5))) return use(u, 2, t);
    const ok = [[d < 6.5 && t, low], [n > 0 && d < 3, d < 9 && t], [d < 2.6 && t, W.teles.length > 0 && t], [d < 10 && t, d < 10 && (n > 1 || bossed)], [hurtN > 0 || low, t && d < 10], [d < 7 && t, d < 3 && t]][u.role]; for (const i of [1, 0]) if (ok[i] && u.cd[i] <= W.t && use(u, i, t)) return true; return false;
  }
  function fight(u, t, dt) { // 近づいて攻撃
    const d = D(u, t) - t.r, reach = u.R.at[2]; if (skills(u, t, dt)) return; if (d > reach - .15) { walk(u, t.x, t.z, u.ms, dt); return; } if (u.R.far && d < 3.4 && u.i !== W.lead) { const a = A(t, u); if (move(u, Math.sin(a) * u.ms * .6 * dt, Math.cos(a) * u.ms * .6 * dt)) u.mv = u.ms * .6; } else u.dir += turn(u.dir, A(u, t)) * Math.min(1, dt * 12); if (u.atk <= W.t) attack(u, t);
  }
  function follow(u, dt) {
    const L = W.units[W.lead], e = danger(u); if (e) { if (skills(u, null, 0)) return; go(u, escape(u, e), u.ms, dt); return; } const d = D(u, L); if (d > 26) { u.x = L.x; u.z = L.z; u.gy = L.gy; ev('warp', { u }); return; }
    let t = u.tg; if (!t || t.hp <= 0 || t.st === 'back' || D(t, L) > 15 || rnd() < dt * .5) { const l = W.mobs.filter(m => m.tg && m.st !== 'back' && D(m, L) < 14); t = u.tg = W.target?.hp > 0 && W.target.tg && D(W.target, L) < 14 ? (rnd() < .7 ? W.target : null) : null; if (!t && l.length) t = u.tg = l.sort((a, b) => D(a, u) - D(b, u))[0]; }
    if (t && d < 17) { fight(u, t, dt); return; } u.tg = null; if (u.role === 4 && up(W.units).some(a => a.hp < a.max * .5) && u.cd[0] <= W.t) use(u, 0);
    const k = W.units.filter(x => x !== L).indexOf(u), [ox, oz] = [[-2.3, -.8], [2.3, -.8], [-1.1, -3]][k] || [0, -2], s = Math.sin(L.dir), c = Math.cos(L.dir), x = L.x + ox * c + oz * s, z = L.z - ox * s + oz * c, q = Math.hypot(u.x - x, u.z - z); if (q > (u.fol ? .5 : 1.6)) { u.fol = 1; walk(u, x, z, Math.min(u.ms * 1.25, Math.max(q * 3, L.mv ? L.mv * .9 : 2.5)), dt); } else u.fol = 0;
  }
  const ends = i => { const B = BRIDGES[i], a = B.w > B.d ? [[B.x - B.w / 2 - 1.5, B.z], [B.x + B.w / 2 + 1.5, B.z]] : [[B.x, B.z - B.d / 2 - 1.5], [B.x, B.z + B.d / 2 + 1.5]], Z = ZONES[i]; return Math.hypot(a[0][0] - Z.x, a[0][1] - Z.z) < Math.hypot(a[1][0] - Z.x, a[1][1] - Z.z) ? a : [a[1], a[0]]; };
  function route(u, zi) { const at = desk(u.x, u.z, 0), b = bridge(u.x, u.z, 0); if (at === zi) return null; if (at < 0) { const e = ends(b < 0 ? 0 : b); return b >= zi ? e[0] : e[1]; } const up_ = zi > at, i = up_ ? at : at - 1, e = ends(i), [p, q] = up_ ? e : [e[1], e[0]]; return Math.hypot(u.x - p[0], u.z - p[1]) < 1.7 || u.via === i ? (u.via = i, q) : p; }
  W.goal = () => { const q = QUESTS[W.quest.i]; if (W.hard || !q) { const b = W.mobs.find(m => m.T.boss); return b ? { zi: W.zone, m: b } : { zi: W.zone, m: null }; } const L = W.units[W.lead], avg = W.units.reduce((a, u) => a + u.lv, 0) / W.units.length, Z = ZONES[q.z], isB = q.m === Z.boss[0]; let l = W.mobs.filter(m => m.type === q.m); const want = (isB ? Z.boss[1] : Math.min(...Z.mobs.filter(g => g[0] === q.m).map(g => g[1]))) - 3 + Math.min(12, W.lost * 2); if (avg < want && W.auto) { /* まだ早い相手なら、勝てる敵で育ててから行く */ const G = W.groups.filter(g => g.on && g.lv <= avg + 2.5 - Math.min(4, W.lost)).sort((a, b) => b.lv - a.lv), top = G[0]?.lv ?? 1, k = W.mobs.filter(m => m.g && m.lv >= top - 1 && m.lv <= avg + 3); if (k.length) { k.sort((a, b) => D(a, L) - D(b, L)); return { zi: k[0].g.zi, m: k[0], farm: 1 }; } } l.sort((a, b) => D(a, L) - D(b, L)); return { zi: q.z, m: l[0] || null, isB }; };
  W.guide = () => { const g = W.goal(), L = W.units[W.lead]; if (W.hard) return null; const r = route(L, g.zi); if (r) return { x: r[0], z: r[1] }; L.via = -1; const q = QUESTS[W.quest.i], Z = ZONES[g.zi]; if (g.m) return D(L, g.m) > 9 ? { x: g.m.x, z: g.m.z } : null; const c = q && Z.mobs.find(m => m[0] === q.m), p = c ? [c[2], c[3]] : q ? [Z.boss[2], Z.boss[3]] : null; return p && Math.hypot(L.x - Z.x - p[0], L.z - Z.z - p[1]) > 7 ? { x: Z.x + p[0], z: Z.z + p[1] } : null; };
  function autoLead(u, dt) {
    const e = danger(u); if (e) { const a = escape(u, e); if (e.end - W.t < .45 && rnd() < .3 && dodge(u, a)) return; go(u, a, u.ms, dt); return; }
    let t = W.target?.hp > 0 && W.target.st !== 'back' ? W.target : null; const hit = W.mobs.filter(m => m.tg && m.st !== 'back' && D(m, u) < 12); if (hit.length && (!t || !t.tg)) t = hit.sort((a, b) => D(a, u) - D(b, u))[0]; if (t) { W.target = t; fight(u, t, dt); return; }
    const hp = up(W.units).reduce((a, x) => a + x.hp / x.max, 0) / W.units.length; if (hp < .6 && W.hot < W.t) return; const g = W.goal(), r = route(u, g.zi); if (r) { walk(u, r[0], r[1], u.ms, dt); return; } u.via = -1; if (g.m) { if (D(u, g.m) < 11) W.target = g.m; walk(u, g.m.x, g.m.z, u.ms, dt); } else { const Z = ZONES[g.zi], q = QUESTS[W.quest.i], c = q && Z.mobs.find(m => m[0] === q.m), p = c ? [c[2], c[3]] : [Z.boss[2], Z.boss[3]]; if (Math.hypot(u.x - Z.x - p[0], u.z - Z.z - p[1]) > 4) walk(u, Z.x + p[0], Z.z + p[1], u.ms, dt); }
  }
  function human(u, dt) {
    const I = W.input, mag = Math.min(1, Math.hypot(I.x, I.z)), a = Math.atan2(I.x, I.z); if (I.dodge) { I.dodge = false; if (dodge(u, mag > .2 ? a : u.dir)) return; } if (I.use >= 0) { const i = I.use; I.use = -1; if (use(u, i)) return; ev('nope', { i }); }
    let t = W.target; if (t && (t.hp <= 0 || t.st === 'back' || D(u, t) > (W.engage ? 26 : 16))) t = W.target = null; if (I.atk && !t) { t = W.target = near(u, 11, m => m.tg) || near(u, 11); if (!t && u.atk <= W.t) { u.atk = W.t + .5; ev('atk', { u, t: null, c: 0 }); } } if (I.atk && t) W.engage = 1; if (mag > .15) W.engage = I.atk ? 1 : 0;
    const d = t ? D(u, t) - t.r : 99; if (mag > .15) go(u, a, u.ms * mag * (u.atk - W.t > u.R.at[0] * .6 ? .75 : 1), dt); else if (t && (W.engage || I.atk) && d > u.R.at[2] - .15) walk(u, t.x, t.z, u.ms, dt);
    if (t && (W.engage || I.atk) && d <= u.R.at[2] + (mag > .15 ? .4 : 0) && u.atk <= W.t && u.busy <= W.t) attack(u, t);
  }

  /* ----- 敵の考え方 ----- */
  const wake = m => { if (m.st === 'idle') { m.st = 'chase'; ev('see', { m }); if (m.T.boss) ev('boss', { m }); if (m.g) for (const o of W.mobs) if (o.g === m.g && o.st === 'idle' && o.T.see && D(o, m) < 4.5) { o.tg = m.tg; o.st = 'chase'; ev('see', { m: o }); } } };
  function mob(m, dt) {
    m.mv = 0; if (m.stun > 0) { m.stun -= dt; return; } if (m.busy > W.t) return; const al = up(W.units), T = m.T;
    if (m.st === 'back') { const d = Math.hypot(m.x - m.hx, m.z - m.hz); if (d < .8) { m.st = 'idle'; m.hp = m.max; m.tg = null; m.th.clear(); } else { const f = m.fly; m.fly = true; walk(m, m.hx, m.hz, T.sp * 2.4, dt); m.fly = f; m.t = (m.t2 = (m.t2 || 0) + dt); if (m.t2 > 6) { m.x = m.hx; m.z = m.hz; m.t2 = 0; } } return; } m.t2 = 0;
    if (m.st === 'idle') { m.t -= dt; if (m.t < 0) { m.t = R(1.5, 4); const a = R(0, TAU), d = R(0, 3.2); m.gx = m.hx + Math.sin(a) * d; m.gz = m.hz + Math.cos(a) * d; m.goT = W.t + 2.2; } if (!T.boss && m.goT > W.t && Math.hypot(m.gx - m.x, m.gz - m.z) > .4) go(m, Math.atan2(m.gx - m.x, m.gz - m.z), T.sp * .45, dt); if (T.see) { const u = al.filter(x => D(x, m) < T.see).sort((a, b) => D(a, m) - D(b, m))[0]; if (u && W.t - m.born > 1.2) { m.tg = u; wake(m); } } return; }
    if (!al.length) { m.st = 'back'; return; } if (!(m.lock > W.t) && (!m.tg || m.tg.hp <= 0 || rnd() < dt * .7)) { let b = null, bv = -1e9; for (const u of al) { const v = (m.th.get(u.i) || 0) / Math.max(1, m.max) * 12 - D(m, u) * .5 + (u.role === 2 ? 2.5 : 0); if (v > bv) { bv = v; b = u; } } m.tg = b; } if (m.tg.hp <= 0) m.tg = al[0];
    const t = m.tg, d = D(m, t), home = Math.hypot(m.x - m.hx, m.z - m.hz); if (home > (T.boss ? 26 : 21) || d > (T.boss ? 24 : 17)) { m.st = 'back'; m.th.clear(); if (T.boss) ev('bossoff', { m }); return; }
    const rage = T.boss && m.hp < m.max * .4 ? .72 : 1; if (T.boss && rage < 1 && !m.rage) { m.rage = 1; ev('rage', { m }); }
    const L = T.mv.map((v, i) => i).filter(i => m.cd[i] <= W.t && d < ({ hop: T.mv[i].len, dash: T.mv[i].len, shot: T.mv[i].len, bomb: T.mv[i].len, line: T.mv[i].len, fan: T.mv[i].len, rain: 13, ring: T.mv[i].r, pull: T.mv[i].r }[T.mv[i].k] || T.mv[i].r) + t.r - .3 + (T.boss ? 1 : 0)).sort((a, b) => T.mv[b].cd - T.mv[a].cd);
    if (L.length && !(m.rest > W.t)) { strike(m, T.mv[L[0]], t, L[0], rage); return; } const keep = T.mv[0].k === 'shot' || T.mv[0].k === 'bomb' ? T.mv[0].len * .72 : m.r + t.r + .5; if (d > keep) walk(m, t.x, t.z, T.sp * (T.boss ? 1.1 : 1), dt); else m.dir += turn(m.dir, A(m, t)) * Math.min(1, dt * 8);
  }
  function strike(m, v, t, i, rage) { // 予告を出してから攻撃
    const w = v.w * (rage < 1 ? .85 : 1), dir = m.dir = A(m, t), el = v.el; m.cd[i] = W.t + v.cd * R(.9, 1.2) * rage + w; m.rest = W.t + w + R(.5, 1) * rage; m.busy = W.t + w; ev('wind', { m, v, w, dir }); const zap = (e, k = v.m) => { for (const u of up(W.units)) if (inside(e, u, .3)) hurt(m, u, k, { el }); }, fire = (e, f) => after(w, () => { if (e.off || m.hp <= 0) return; ev('strike', { m, v, e }); f?.(); zap(e); });
    if (v.k === 'hop') { const d = Math.min(v.len, D(m, t)), x = m.x + Math.sin(dir) * d, z = m.z + Math.cos(dir) * d, e = tele(m, { s: 'circle', x, z, r: v.r, w }); after(w - .32, () => { if (!e.off && m.hp > 0) slide(m, dir, d, .32); }); fire(e); }
    else if (v.k === 'dash') { const e = tele(m, { s: 'line', x: m.x, z: m.z, dir, len: v.len, r: v.r, w }); fire(e, () => { slide(m, dir, v.len - .5, .26); m.busy = W.t + .5; }); } else if (v.k === 'shot') after(w, () => { if (m.hp <= 0 || m.stun > 0) return; const n = v.n || 1; ev('strike', { m, v }); for (let k = 0; k < n; k++) W.shots.push({ id: ++ID, by: m, foe: 1, x: m.x + Math.sin(dir) * m.r, z: m.z + Math.cos(dir) * m.r, y: m.gy + 1, dir: A(m, t) + (k - (n - 1) / 2) * .26, sp: v.sp, m: v.m, life: 1.7, r: .5, el }); });
    else if (v.k === 'slam' || v.k === 'spin') { const e = tele(m, { s: 'circle', x: m.x, z: m.z, r: v.r, w }); fire(e, () => { if (v.k === 'spin') for (let k = 1; k < 4; k++) after(k * .28, () => { if (m.hp > 0) zap({ ...e, x: m.x, z: m.z }, v.m * .6); }); }); } else if (v.k === 'ring') fire(tele(m, { s: 'ring', x: m.x, z: m.z, r: v.r, in: v.in, w })); else if (v.k === 'fan') fire(tele(m, { s: 'fan', x: m.x, z: m.z, dir, len: v.len, a: v.a, w })); else if (v.k === 'line') fire(tele(m, { s: 'line', x: m.x, z: m.z, dir, len: v.len, r: v.r, w }));
    else if (v.k === 'bomb') { const e = tele(m, { s: 'circle', x: t.x, z: t.z, r: v.r, w, lob: 1 }); fire(e); } else if (v.k === 'pull') { const e = tele(m, { s: 'circle', x: m.x, z: m.z, r: v.r, w, pull: 1 }); fire(e, () => { for (const u of up(W.units)) if (inside(e, u) && u.inv < W.t) { const a = A(u, m), d = Math.max(0, D(u, m) - m.r - 1); slide(u, a, d, .28); } }); }
    else if (v.k === 'rain') { const al = up(W.units); for (let k = 0; k < v.n; k++) after(k * .16, () => { if (m.hp <= 0) return; const u = al[k % al.length], j = k < al.length ? 0 : 3.4, x = u.x + R(-j, j), z = u.z + R(-j, j); if (!free(x, z)) return; const e = tele(m, { s: 'circle', x, z, r: v.r, w: v.w, drop: 1 }); after(v.w, () => { if (e.off || m.hp <= 0) return; ev('strike', { m, v, e }); zap(e); }); }); m.busy = W.t + .9; }
  }

  /* ----- 1コマ進める ----- */
  W.step = dt => {
    W.t += dt; const t = W.t; for (let i = 0; i < later.length; i++) if (later[i].t <= t) { const f = later[i].f; later.splice(i--, 1); f(); } if (W.state !== 'play') return; const L0 = W.units[W.lead], calm = W.hot < t && !W.mobs.some(m => m.tg && m.st === 'chase' && D(m, L0) < 16);
    for (const u of W.units) {
      u.mv = 0; if (u.shT < t) u.sh = 0; if (u.hp <= 0) { u.down -= dt * (calm ? 3 : 1); if (u.down <= 0) { const L = W.units[W.lead]; if (D(u, L) > 9) { u.x = L.x; u.z = L.z; u.gy = L.gy; } u.hp = Math.round(u.max * .45); u.inv = t + 1.2; ev('rise', { u }); } continue; }
      u.hp = Math.min(u.max, u.hp + u.max * (calm ? .1 : .004) * dt); if (!calm) charge(u, .9 * dt); if (u.busy > t) continue; if (u.i === W.lead) W.auto ? autoLead(u, dt) : human(u, dt); else follow(u, dt);
    }
    const L = W.units[W.lead]; for (const m of [...W.mobs]) if (m.hp > 0 && (m.st !== 'idle' || D(m, L) < 44)) mob(m, dt);
    const near_ = W.mobs.filter(m => D(m, L) < 30); for (let i = 0; i < near_.length; i++) for (let j = i + 1; j < near_.length; j++) { const a = near_[i], b = near_[j], w = (a.r + b.r) * .95, d = D(a, b); if (d < w && d > .01) { const k = (w - d) * .5 * Math.min(1, dt * 8), x = (b.x - a.x) / d * k, z = (b.z - a.z) / d * k; if (!a.T.boss) move(a, -x, -z); if (!b.T.boss) move(b, x, z); } }
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < W.units.length; j++) { const a = W.units[i], b = W.units[j]; if (!a || a.hp <= 0 || b.hp <= 0) continue; const d = D(a, b); if (d < 1.15) { const k = (1.15 - d) * Math.min(1, dt * 7), g = d > .01 ? A(a, b) : R(0, TAU); if (i !== W.lead) move(a, -Math.sin(g) * k, -Math.cos(g) * k); if (j !== W.lead) move(b, Math.sin(g) * k, Math.cos(g) * k); } }
    for (let i = 0; i < W.shots.length; i++) {
      const s = W.shots[i]; s.life -= dt; if (!s.foe && s.t?.hp > 0) { const a = A(s, s.t); s.dir += cl(turn(s.dir, a), -(s.home || 12) * dt, (s.home || 12) * dt); if (s.home) s.home += dt * 16; } s.x += Math.sin(s.dir) * s.sp * dt; s.z += Math.cos(s.dir) * s.sp * dt; let gone = s.life <= 0;
      if (s.foe) { for (const u of W.units) if (u.hp > 0 && D(u, s) < u.r + s.r) { hurt(s.by, u, s.m, { el: s.el }); gone = true; break; } } else { const m = s.t?.hp > 0 && D(s, s.t) < s.t.r + .5 ? s.t : s.t?.hp > 0 ? null : W.mobs.find(o => o.st !== 'back' && D(o, s) < o.r + .4); if (m) { hurt(s.by, m, s.m, { el: s.el }); charge(s.by, 3.2); if (s.r) for (const o of foes(m.x, m.z, s.r)) if (o !== m) hurt(s.by, o, s.m * .5, { el: s.el }); if (s.heal) { const l = up(W.units).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (l && l.hp < l.max) heal(l, s.by.a * .55 * s.by.su); } gone = true; } }
      if (gone) { ev('burst', { s }); W.shots.splice(i--, 1); }
    }
    for (let i = 0; i < W.teles.length; i++) if (W.teles[i].off || W.teles[i].end + .05 < t) W.teles.splice(i--, 1);
    for (let i = 0; i < W.drops.length; i++) { const o = W.drops[i], u = up(W.units).find(x => D(x, o) < 1.5); if (u && t - o.t > .35) { W.drops.splice(i--, 1); ev('pick', { o, u }); for (const a of up(W.units)) heal(a, a.max * (a === u ? .22 : .1)); } else if (t - o.t > 40) W.drops.splice(i--, 1); }
    for (const g of W.groups) if (g.on) for (let i = 0; i < g.wait.length; i++) if (g.wait[i] < t) { if (Math.hypot(g.x - L.x, g.z - L.z) < 3 && g.wait[i] > t - 5) continue; g.wait.splice(i--, 1); spawn(g.type, g.lv, g.x, g.z, g); }
    const zi = desk(L.x, L.z, 0); if (zi >= 0 && zi !== W.zone) { W.zone = zi; if (!hard) fill(zi); ev('zone', { zi }); if (!QUESTS[W.quest.i] && !W.hard) { for (const m of W.mobs.filter(o => o.T.boss)) { W.mobs.splice(W.mobs.indexOf(m), 1); ev('gone', { m }); } boss(); } } if (!QUESTS[W.quest.i] && !W.hard && !W.mobs.some(m => m.T.boss) && !W.bw) { W.bw = 1; after(25, () => { W.bw = 0; boss(); }); }
  };
  W.swap = i => { const u = W.units[i]; if (!u || u.hp <= 0 || i === W.lead) return false; W.lead = i; u.tg = null; ev('lead', { u }); return true; };
  W.use = use; W.near = near; W.knows = knows; W.top = top; W.level = level; W.inside = inside; W.put = put;
  if (hard) W.zone = (hard - 1) % 5; put(W.zone); if (!hard) fill(W.zone); if (hard) { const Z = ZONES[W.zone]; const bx = Z.x + Z.boss[2], bz = Z.z + Z.boss[3], a = Math.atan2(ZONES[W.zone].x + Z.camp[0] - bx, Z.z + Z.camp[1] - bz); put(W.zone, bx + Math.sin(a) * 13, bz + Math.cos(a) * 13); boss(); } else if (!QUESTS[W.quest.i] || QUESTS[W.quest.i].m === ZONES[QUESTS[W.quest.i].z].boss[0]) boss(); W.units.forEach(u => { u.dir = Math.PI; }); W.ev.length = 0; for (const m of W.mobs) ev('spawn', { m }); return W;
}
