// 3Dの教室とガチャマシン
import * as T from '../vendor/three.js';
import { Balls } from './physics.js';
import { chalkLayer, vtext, FONT } from './chalk.js';
const UI = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif';
export const CAPS = { 1: '#f3efe4', 2: '#43a9ea', 3: '#a55fe6', 4: '#f7b718', 5: '#ff5a7a' };
const LOOK = { // 時間帯ごとの光
  asa: { key: '#fff0d2', ki: 2.5, sky: '#fff6e6', gr: '#a98a66', hi: 1.25, win: '#fff3cf', wa: .5, wall: '#f3ead6', at: [-7, 9, 9] },
  hiru: { key: '#ffffff', ki: 2.7, sky: '#f6fbff', gr: '#b19a78', hi: 1.35, win: '#ffffff', wa: .4, wall: '#f4eedf', at: [-5, 12, 9] },
  yu: { key: '#ffdcb4', ki: 2.7, sky: '#fff0e2', gr: '#9b7a60', hi: 1.15, win: '#ffb469', wa: .42, wall: '#f3dfc4', at: [-9, 7, 8] },
  yoru: { key: '#fff2dc', ki: 2.1, sky: '#c9d4f2', gr: '#6d5b58', hi: .95, win: '#9db8ff', wa: .22, wall: '#cfcbd6', at: [-3, 13, 8] },
};
export const timeOf = h => (h >= 5 && h < 10 ? 'asa' : h < 15 && h >= 10 ? 'hiru' : h >= 15 && h < 18 ? 'yu' : 'yoru');
const ease = t => 1 - (1 - t) ** 3, io = t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
const soft = (w, h, k, f) => { let c = canvas(Math.round(w / k), Math.round(h / k), x => { x.scale(1 / k, 1 / k); f(x, w, h); }); for (let q = k / 2; q >= 1; q /= 2) { const p = c; c = canvas(Math.round(w / q), Math.round(h / q), (x, a, b) => { x.imageSmoothingQuality = 'high'; x.drawImage(p, 0, 0, a, b); }); } return c; }; // ぼかし（小さく描いて引きのばす）
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

export function createScene(el, { sfx = {}, still = false } = {}) {
  const R = new T.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, 1, 80), look = LOOK[timeOf(new Date().getHours())];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mesh = (g, m, x = 0, y = 0, z = 0, p = S, sh = 1) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (sh) o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .5, ...o }), box = (w, h, d, r, s = 5) => new T.RoundedBoxGeometry(w, h, d, s, r);

  /* 映り込み：窓と蛍光灯だけの小さな部屋 */
  { const e = new T.Scene(), lit = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new T.Color(look.sky).multiplyScalar(.42); lit(look.win, 7, 3, 7, -9, 3, 5); lit(look.win, 7, 3, 7, -10, 3, 0); lit('#ffffff', 5, 8, 1.1, 2, 9, 3); lit('#ffffff', 4, 1.4, 8, 9, 3, 4); lit('#8a5a34', .7, 30, 30, 0, -9, 0);
    const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(e, .03).texture; S.environmentIntensity = .62; pm.dispose(); }
  const key = new T.DirectionalLight(look.key, look.ki); key.position.set(...look.at); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 9, bottom: -4, near: 1, far: 34 }); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .03; S.add(key, key.target); key.target.position.set(0, 2.5, 0);
  S.add(new T.HemisphereLight(look.sky, look.gr, look.hi));

  /* 教室 */
  const wood = (a, b, w = 1024, h = 256) => canvas(w, h, x => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = rnd() * h; x.strokeStyle = b; x.globalAlpha = .06 + rnd() * .16; x.lineWidth = .6 + rnd() * 2.6; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= w; k += w / 8) x.lineTo(k, y + Math.sin(k / 150 + i) * 5 * rnd()); x.stroke(); } });
  S.background = new T.Color(look.wall).multiplyScalar(.92);
  mesh(new T.PlaneGeometry(70, 40), std(look.wall, { roughness: .95 }), 0, 6, -7.4, S, 0);
  mesh(box(15, .4, 5.4, .12), std('#fff', { map: tex(wood('#dba765', '#8b5626')), roughness: .42 }), 0, -.2, .5);
  mesh(box(14.4, 8, .3, .08), std('#fff', { map: tex(wood('#c58d4e', '#7a4a20')), roughness: .55 }), 0, -4.3, 2.9);
  const board = mesh(new T.PlaneGeometry(1, 1), std('#fff', { roughness: .93, envMapIntensity: .3 }), 0, 6, -7.2, S, 0), frame = new T.Group(); S.add(frame);
  const glow = new T.Mesh(new T.PlaneGeometry(26, 15), new T.MeshBasicMaterial({ color: look.win, transparent: true, opacity: look.wa, blending: T.AdditiveBlending, depthWrite: false, map: tex(soft(512, 296, 16, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.transform(1, 0, -.42, 1, 120, 0); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(1, '#333'); x.fillStyle = g; x.fillRect(40 + i * 118, 24 + k * 124, 104, 112); } })) })); glow.position.set(-1.5, 6.6, -7.05); S.add(glow);
  let boardInfo = {}, boardW = 0, boardSig = '';
  function drawBoard(info = boardInfo) {
    boardInfo = info; const W = boardW, H = 9.4, P = Math.min(150, 2048 / W), w = Math.round(W * P), h = Math.round(H * P);
    const c = canvas(w, h, x => {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2c5a49'); g.addColorStop(.6, '#234b3d'); g.addColorStop(1, '#1d4034'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { x.save(); x.translate(rnd() * w, rnd() * h); x.rotate((rnd() - .5) * .5); x.scale(1, .28); const r = (1 + rnd() * 2.4) * P, q = x.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, 'rgba(235,245,235,.05)'); q.addColorStop(1, 'rgba(235,245,235,0)'); x.fillStyle = q; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); }
      const V = vis(), U = v => (v + W / 2) * P, Y = v => (6.4 + H / 2 - v) * P, top = Math.max(Y(V.top) + P * .12, P * .4), bot = Math.min(Y(V.bottom), h - P * .3), l = Math.max(U(V.l), P * .45), r = Math.min(U(V.r), w - P * .4), mL = U(V.mL), mR = U(V.mR);
      chalkLayer(x, k => {
        const d = new Date(), z = '日月火水木金土'[d.getDay()], num = n => ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'][n % 10], jp = n => (n >= 10 ? (n >= 20 ? num(Math.floor(n / 10)) : '') + '十' : '') + num(n), names = (info.duty || []).map(n => n.replace(/\s/g, '')), day = `${jp(d.getMonth() + 1)}月${jp(d.getDate())}日(${z})`;
        const len = day.length + 3.4 + Math.max(4, ...names.map(n => Math.min(7, n.length))) * .86, s = Math.min(P * .62, (r - mR) / 2.15, (bot - top) / len / 1.05), cx = r - s * 1.02; if (!info.plain) { k.fillStyle = '#f3f0e4'; const y = vtext(k, day, cx, top, s); k.fillStyle = '#ffe27a'; vtext(k, '日直', cx, y + s * .7, s, 1.06); k.fillStyle = '#f3f0e4';
        names.forEach((n, i) => vtext(k, n, cx + (i ? -.52 : .52) * s, y + s * 3.1, s * .86 * Math.min(1, 7 / n.length))); }
        const fl = (cx, cy, r, col, n = 5) => { k.strokeStyle = col; k.lineWidth = Math.max(2, r * .11); for (let i = 0; i < n; i++) { const a = i / n * 6.283 - 1.57; k.beginPath(); k.ellipse(cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62, r * .5, r * .34, a, 0, 7); k.stroke(); } k.beginPath(); k.arc(cx, cy, r * .2, 0, 7); k.stroke(); };
        const room = mL - l; k.lineCap = 'round';
        if (room > P * 3.4) { const f = Math.min(P * 1.9, room / 5.6), y = top + f * 1.15; k.textAlign = 'left'; k.textBaseline = 'alphabetic'; k.fillStyle = '#f3f0e4'; k.save(); k.translate(l + f * .1, y); k.rotate(-.025); k.font = `${f}px ${FONT}`; k.fillText('C組ガチャ', 0, 0); k.strokeStyle = '#ff9fb2'; k.lineWidth = f * .055; k.beginPath(); k.moveTo(f * .05, f * .26); k.quadraticCurveTo(f * 2.4, f * .14, f * 4.8, f * .24); k.stroke(); k.restore(); k.fillStyle = '#9fd6ef'; k.font = `${f * .3}px ${FONT}`; k.fillText('まわすと、転校生がやってくる', l + f * .2, y + f * .78); fl(l + f * 5.05, y - f * .95, f * .2, '#ffe27a', 6); }
        else if (room > P * .35) { const q = room / 2, cx = l + q * .92; fl(cx, top + q * 1.1, q * .72, '#ff9fb2'); fl(cx + q * .1, top + q * 2.9, q * .5, '#ffe27a', 6); fl(cx - q * .1, top + q * 4.5, q * .6, '#9fd6ef'); }
      });
    });
    board.material.map?.dispose(); board.material.map = tex(c); board.material.needsUpdate = true; board.scale.set(W, H, 1); board.position.y = 6.4;
    while (frame.children.length) frame.remove(frame.children[0]); const m = std('#b98046', { roughness: .5 }), t = .32; for (const [a, b, x, y] of [[W + t * 2, t, 0, H / 2 + t / 2], [W + t * 2, t, 0, -H / 2 - t / 2], [t, H, W / 2 + t / 2, 0], [t, H, -W / 2 - t / 2, 0]]) mesh(box(a, b, .34, .05, 2), m, x, 6.4 + y, -7.1, frame, 0);
    dirty = 3;
  }

  /* マシン本体 */
  const M = new T.Group(); S.add(M);
  const paint = new T.MeshPhysicalMaterial({ color: '#e5483a', roughness: .34, clearcoat: .7, clearcoatRoughness: .22 }), dark = std('#33302f', { roughness: .6 }), cream = std('#fff6e2', { roughness: .45 }), chrome = std('#e9edf2', { metalness: 1, roughness: .16 }), yellow = new T.MeshPhysicalMaterial({ color: '#ffc42e', roughness: .3, clearcoat: .6, clearcoatRoughness: .2 });
  mesh(box(2.95, .24, 2.6, .1), dark, 0, .12, 0, M); mesh(box(3.3, 3.0, 2.95, .3, 8), paint, 0, 1.68, 0, M); mesh(box(2.66, 2.62, .16, .16, 6), cream, 0, 1.68, 1.44, M);
  mesh(box(3.36, .3, 3.0, .13, 6), paint, 0, 3.24, 0, M);
  const lid = mesh(box(3.44, .46, 3.08, .2, 8), paint, 0, 5.98, 0, M); mesh(new T.CylinderGeometry(.5, .56, .12, 40), chrome, 0, 6.24, 0, M);
  // つまみ
  const K = new T.Group(); K.position.set(0, 2.08, 1.56); M.add(K);
  const ring = mesh(new T.TorusGeometry(.72, .075, 16, 64), chrome, 0, 0, .03, K), disc = mesh(new T.CylinderGeometry(.69, .69, .1, 56), std('#fff', { map: tex(canvas(256, 256, x => { x.fillStyle = '#f7ecd2'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); x.strokeStyle = '#e5483a'; x.fillStyle = '#e5483a'; x.lineWidth = 9; x.lineCap = 'round'; for (let i = 0; i < 2; i++) { x.rotate(Math.PI); x.beginPath(); x.arc(0, 0, 100, -1.25, -.35); x.stroke(); x.save(); x.rotate(-.3); x.translate(100, 0); x.rotate(.12); x.beginPath(); x.moveTo(-15, -8); x.lineTo(15, -8); x.lineTo(0, 17); x.fill(); x.restore(); } })), roughness: .5 }), 0, 0, 0, K); disc.geometry.rotateX(Math.PI / 2); disc.geometry.rotateZ(-Math.PI / 2);
  const knob = new T.Group(); K.add(knob); const kb = mesh(new T.CylinderGeometry(.36, .4, .2, 48), yellow, 0, 0, .12, knob); kb.geometry.rotateX(Math.PI / 2); mesh(box(1.16, .3, .36, .14, 8), yellow, 0, 0, .3, knob); const cap = mesh(new T.CylinderGeometry(.13, .13, .05, 32), chrome, 0, 0, .49, knob); cap.geometry.rotateX(Math.PI / 2);
  // 取り出し口・コイン投入口・値札
  mesh(box(1.5, .98, .16, .16, 6), dark, 0, .72, 1.47, M); mesh(box(1.22, .74, .1, .1), std('#141211', { roughness: 1, envMapIntensity: 0 }), 0, .7, 1.52, M, 0);
  const flap = new T.Group(); flap.position.set(0, 1.05, 1.6); M.add(flap); const fm = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .2, roughness: .08, clearcoat: 1 }); mesh(box(1.2, .72, .04, .02, 3), fm, 0, -.36, 0, flap, 0);
  mesh(box(.36, .58, .08, .05, 4), chrome, 1.03, 2.5, 1.53, M); mesh(box(.055, .34, .03, .01, 2), std('#111', { roughness: 1 }), 1.03, 2.52, 1.58, M, 0);
  const tag = mesh(new T.CircleGeometry(.33, 40), std('#fff', { transparent: true, roughness: .6, map: tex(canvas(200, 200, x => { x.fillStyle = '#ffc42e'; x.beginPath(); for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, r = i % 2 ? 98 : 86; x.lineTo(100 + Math.cos(a) * r, 100 + Math.sin(a) * r); } x.fill(); x.fillStyle = '#2d2b29'; x.textAlign = 'center'; x.font = `900 52px ${UI}`; x.fillText('1回', 100, 92); x.font = `900 34px ${UI}`; x.fillText('1コイン', 100, 138); })) }), -1.0, 2.56, 1.535, M, 0); tag.rotation.z = .14;
  // 透明の箱
  const glass = (side, o) => new T.MeshPhysicalMaterial({ color: '#f2fbff', transparent: true, opacity: o, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .03, side, depthWrite: false, envMapIntensity: 1.5 }), gg = box(3.2, 2.5, 2.86, .2, 6);
  const g1 = mesh(gg, glass(T.BackSide, .1), 0, 4.58, 0, M, 0), g2 = mesh(gg, glass(T.FrontSide, .13), 0, 4.58, 0, M, 0); g1.receiveShadow = g2.receiveShadow = false; g1.renderOrder = 1; g2.renderOrder = 4;
  for (const x of [-1.52, 1.52]) for (const z of [-1.36, 1.36]) mesh(new T.CylinderGeometry(.055, .055, 2.5, 12), chrome, x, 4.58, z, M);
  // 看板
  const sign = new T.Group(); sign.position.set(0, 6.98, .1); M.add(sign); const face = std('#fff', { roughness: .55 }); mesh(box(3.3, 1.3, .14, .14, 6), cream, 0, 0, 0, sign); const signFace = mesh(new T.PlaneGeometry(3.14, 1.14), face, 0, 0, .075, sign, 0);

  /* カプセル */
  const RAD = .34, half = (a, b) => new T.SphereGeometry(RAD, 28, 14, 0, 6.2832, a, b), lower = new T.LatheGeometry([[0, -RAD], ...Array.from({ length: 13 }, (_, i) => { const a = -1.5708 + i / 12 * 1.5708; return [Math.cos(a) * RAD, Math.sin(a) * RAD]; }), [RAD * 1.045, 0], [RAD * 1.045, .045], [RAD * .97, .045], [0, .045]].map(v => new T.Vector2(...v)), 28), upper = half(0, 1.5708); upper.translate(0, .03, 0); const slip = new T.CylinderGeometry(RAD * .17, RAD * .17, RAD * 1.05, 14); slip.rotateZ(1.5708); slip.rotateY(.5); slip.translate(0, RAD * .24, 0);
  const rain = lower.clone(); { const p = rain.attributes.position, c = new Float32Array(p.count * 3), k = new T.Color(); for (let i = 0; i < p.count; i++) { k.setHSL((Math.atan2(p.getZ(i), p.getX(i)) / 6.2832 + 1) % 1, .95, .6); k.toArray(c, i * 3); } rain.setAttribute('color', new T.BufferAttribute(c, 3)); }
  const mLow = std('#fff', { roughness: .3 }), mRain = std('#fff', { roughness: .22, vertexColors: true, emissive: '#331122' }), mUp = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .26, roughness: .05, clearcoat: 1, clearcoatRoughness: .04, depthWrite: false, envMapIntensity: 1.7 }), mSlip = std('#fffdf4', { roughness: .8 });
  const swarm = (max, parent) => { const mk = (g, m, o) => { const i = new T.InstancedMesh(g, m, max); i.instanceMatrix.setUsage(T.DynamicDrawUsage); i.castShadow = o < 3; i.receiveShadow = o < 3; i.renderOrder = o; i.frustumCulled = false; parent.add(i); return i; }; const a = mk(lower, mLow, 0), b = mk(rain, mRain, 0), u = mk(upper, mUp, 3), s = mk(slip, mSlip, 0), m4 = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), no = new T.Matrix4().makeScale(0, 0, 0), col = new T.Color();
    return { star: [], draw(B, skip) { for (let i = 0; i < B.n; i++) { v.fromArray(B.p, i * 3); q.fromArray(B.q, i * 4); m4.compose(v, q, one); if (skip === i || this.star[i] == null) m4.copy(no); const five = this.star[i] === 5; a.setMatrixAt(i, five ? no : m4); b.setMatrixAt(i, five ? m4 : no); u.setMatrixAt(i, m4); s.setMatrixAt(i, m4); a.setColorAt(i, col.set(CAPS[this.star[i]] || '#fff')); } for (const x of [a, b, u, s]) { x.count = B.n; x.instanceMatrix.needsUpdate = true; } if (a.instanceColor) a.instanceColor.needsUpdate = true; } }; };
  const IN = 46, inside = new Balls(IN, RAD, { x0: -1.5, x1: 1.5, y0: 3.4, z0: -1.33, z1: 1.33 }), inView = swarm(IN, M), desk = new Balls(10, RAD, { x0: -2.3, x1: 2.3, y0: 0, z0: 1.62, z1: 3.15, bounce: .42 }), deskView = swarm(10, S);
  inside.hit = k => sfx.rattle?.(k); desk.hit = k => sfx.clack?.(k);
  function fill(rates) { inside.n = 0; inView.star = []; const l = rates || [[5, .04], [4, .08], [3, .22], [2, .32], [1, .34]]; for (let i = 0; i < IN; i++) { let x = rnd(), s = 1; for (const [k, w] of l) if ((x -= w) < 0) { s = k; break; } if (i === IN - 1 && l[0][0] === 5) s = 5; inside.add((rnd() - .5) * 2.1, 3.8 + (i * .085) % 1.8, (rnd() - .5) * 1.8); inView.star.push(s); } for (let i = 0; i < 260; i++) { inside.step(1 / 60); if (i === 60 || i === 100) inside.stir(.7); } inside.calm = 24; dirty = 3; }

  /* 目の前に来るカプセル */
  const hero = new T.Group(), hUp = new T.Group(), hLow = new T.Mesh(lower, std('#fff', { roughness: .25 })), hRain = new T.Mesh(rain, mRain), hS = new T.Mesh(slip, mSlip), hu = new T.Mesh(upper, mUp.clone()); hu.material.opacity = .34; hu.renderOrder = 6; hUp.add(hu); hero.add(hUp, hLow, hRain, hS); hero.visible = false; S.add(hero); const burst = new T.PointLight('#fff', 0, 14, 1.6); hero.add(burst);

  const coin = mesh(new T.CylinderGeometry(.2, .2, .05, 32), std('#ffcb3d', { metalness: .85, roughness: .3 }), 0, 0, 0, M); coin.geometry.rotateZ(1.5708); coin.visible = false;
  const veil = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: '#0b1713', transparent: true, opacity: 0, depthWrite: false, depthTest: false })), rays = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, map: tex(soft(512, 512, 8, x => { x.translate(256, 256); for (let i = 0; i < 26; i++) { x.rotate(6.2832 / 26 * (.6 + rnd() * .8)); const g = x.createLinearGradient(0, 0, 250, 0); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; const w = 8 + rnd() * 26; x.beginPath(); x.moveTo(0, 0); x.lineTo(250, -w); x.lineTo(250, w); x.fill(); } })) }));
  veil.renderOrder = 8; rays.renderOrder = 9; veil.visible = rays.visible = false; S.add(veil, rays); for (const o of [hLow, hRain, hS]) o.renderOrder = 10; hu.renderOrder = 11; hLow.material.transparent = true; hS.material = mSlip.clone(); hRain.material = mRain.clone(); hS.material.transparent = hRain.material.transparent = true;

  /* ほこり */
  const N = still ? 0 : 46, dp = new Float32Array(N * 3), dv = Array.from({ length: N }, () => [rnd(), rnd(), rnd()]); for (let i = 0; i < N; i++) dp.set([(rnd() - .5) * 11, rnd() * 9, -5 + rnd() * 8], i * 3);
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); const dust = new T.Points(dg, new T.PointsMaterial({ color: look.win, size: .055, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, map: tex(canvas(32, 32, x => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); })) })); S.add(dust);

  /* カメラ */
  const FINE = [2, 1.4, 1]; let coarse = 0; const view = { y: 3.6, d: 30, px: 60 }, now = { y: 3.6, d: 30, x: 0, z: 0, shake: 0 }, par = { x: 0, y: 0, tx: 0, ty: 0 }; let W = 1, H = 1, pad = { top: 60, bottom: 200 };
  function layout(p) {
    if (p) pad = p; W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, FINE[coarse])); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const free = Math.max(160, H - pad.top - pad.bottom), need = 7.75; view.px = Math.min(free / need, W * .72 / 3.4); view.d = H / view.px / 2 / Math.tan(cam.fov * Math.PI / 360) + 1.4; view.y = 3.72 + (pad.top + free / 2 - H / 2) / view.px;
    if (!busy) { now.y = view.y; now.d = view.d; } const bw = Math.min(30, Math.max(7.2, W / view.px * (view.d + 7) / view.d * (W > H ? .86 : .985))); const sig = [W, H, pad.top, pad.bottom, pad.left, pad.right].join(); if (sig !== boardSig && !busy) { boardSig = sig; boardW = bw; drawBoard(); } const hw = Math.min(2.6, W / view.px / 2 * .82); desk.box.x0 = -hw; desk.box.x1 = hw; dirty = 3;
  }
  function vis() { // 画面の点が黒板のどこに当たるか
    place(); const at = (px, py) => { const v = new T.Vector3(px / W * 2 - 1, 1 - py / H * 2, .5).unproject(cam).sub(cam.position), t = (-7.2 - cam.position.z) / v.z; return [cam.position.x + v.x * t, cam.position.y + v.y * t]; };
    const edge = project(1.78, 5, 1.4)[0]; return { top: at(0, pad.bar || 0)[1], bottom: at(0, H)[1], l: at(Math.max(8, pad.left || 0), 0)[0], r: at(W - Math.max(6, pad.right || 0), 0)[0], mL: at(W - edge, 0)[0], mR: at(edge, 0)[0] };
  }
  const v3 = new T.Vector3(); function project(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
  function place() { const sh = now.shake; cam.position.set(now.x + par.x * .55 + (Math.random() - .5) * sh, now.y + now.d * .075 + par.y * .3 + (Math.random() - .5) * sh, now.d + now.z); cam.lookAt(now.x * .6, now.y, 0); cam.updateMatrixWorld(); }

  /* 動きの時間割 */
  let dirty = 3, busy = false, on = true, last = 0, idle = 0, many = 0, slow = 0; const acts = new Set();
  const tween = (ms, f, e = ease) => new Promise(res => { const a = { t: 0, ms: still ? 1 : ms, f, e, res }; acts.add(a); });
  const wait = ms => tween(ms, () => {});
  function frame_(t) {
    requestAnimationFrame(frame_); if (!on || document.hidden) { last = t; return; }
    const real = Math.min(.25, (t - last) / 1000 || .016), dt = Math.min(.05, real), n = Math.min(3, Math.ceil(real / .034)); let act = acts.size > 0; // 描画が遅い端末でも、時間どおりに進める
    for (const a of [...acts]) { a.t += real * 1000 * speed; const k = Math.min(1, a.t / a.ms); a.f(a.e(k), k); if (k >= 1) { acts.delete(a); a.res(); } }
    if (inside.awake) { for (let i = 0; i < n; i++) inside.step(real / n); inView.draw(inside); act = true; } if (desk.n && desk.awake) { for (let i = 0; i < n; i++) desk.step(real / n); deskView.draw(desk, held); act = true; }
    if (act && t - last < 300 && ++many) { if (t - last > 42) slow++; if (many >= 40) { if (slow > 24 && coarse < 2) { coarse++; R.setPixelRatio(Math.min(devicePixelRatio || 1, FINE[coarse])); R.setSize(W, H, false); if (coarse === 2) S.traverse(o => { if (o.isLight) o.castShadow = false; }); dirty = 3; } many = slow = 0; } } // 重い端末では、絵の細かさを下げて動きを優先
    const dx = par.tx - par.x, dy = par.ty - par.y; if (Math.abs(dx) + Math.abs(dy) > .002) { par.x += dx * .06; par.y += dy * .06; act = true; }
    if (act) { idle = 0; dirty = Math.max(dirty, 1); } else { idle += dt; if (N && idle < 90 && t - last > 30) dirty = Math.max(dirty, 1); else if (!dirty) return; }
    last = t; for (let i = 0; i < N; i++) { dp[i * 3] += (dv[i][0] - .4) * dt * .12; dp[i * 3 + 1] += (dv[i][1] - .55) * dt * .14; if (dp[i * 3 + 1] < 0) dp[i * 3 + 1] = 9; if (dp[i * 3] > 6) dp[i * 3] = -6; } dg.attributes.position.needsUpdate = true;
    if (dirty) { dirty--; place(); R.render(S, cam); }
  }
  let speed = 1, held = -1, angle = 0, notch = 0;
  function setAngle(a) { const d = a - angle; angle = a; knob.rotation.z = -a; const n = Math.floor(a / .5236); if (n !== notch) { notch = n; sfx.click?.(); inside.stir(Math.min(.5, .16 + Math.abs(d) * 1.4)); } dirty = 2; }

  const api = {
    layout, project, drawBoard, fill, tween, wait, get view() { return view; }, set speed(v) { speed = v; }, get angle() { return angle; }, setAngle,
    start() { layout(); if (!inside.n) fill(); inView.draw(inside); requestAnimationFrame(frame_); },
    pause(p) { on = !p; if (on) dirty = 3; }, poke(n = 2) { dirty = Math.max(dirty, n); }, parallax(x, y) { par.tx = x; par.ty = y; idle = 0; },
    knobAt() { place(); const [x, y] = project(0, 2.08, 1.9), [x2] = project(.8, 2.08, 1.9); return { x, y, r: x2 - x }; },
    snapshot() { place(); R.render(S, cam); return el; },
    async setMachine({ color, name, sub, faces = [], rates, dir = 0 }) { // マシンを入れかえる
      const imgs = await Promise.all(faces.slice(0, 3).map(u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; }))); await Promise.race([document.fonts?.load(`900 60px ${UI}`, name + sub), new Promise(r => setTimeout(r, 1500))]);
      const apply = () => { paint.color.set(color); face.map?.dispose(); face.map = tex(canvas(942, 342, (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.fillStyle = color; rr(x, 14, 14, w - 28, h - 28, 26); x.fill(); const f = imgs.filter(Boolean), D = 226; f.forEach((im, i) => { const cx = w - 156 - (f.length - 1 - i) * 118, cy = h / 2; x.save(); x.beginPath(); x.arc(cx, cy, D / 2 + 9, 0, 7); x.fillStyle = '#fffaf0'; x.fill(); x.beginPath(); x.arc(cx, cy, D / 2, 0, 7); x.clip(); x.fillStyle = '#ffe9b8'; x.fillRect(cx - D, cy - D, D * 2, D * 2); const s = D / im.width * (im.width > im.height * .9 ? 1.12 : 1.05); x.drawImage(im, cx - im.width * s / 2, cy - D / 2 - 2, im.width * s, im.height * s); x.restore(); }); x.fillStyle = '#fffaf0'; x.textBaseline = 'middle'; const tw = w - (f.length ? 330 + (f.length - 1) * 118 : 80); let fs = 104; x.font = `900 ${fs}px ${UI}`; while (x.measureText(name).width > tw && fs > 40) { fs -= 4; x.font = `900 ${fs}px ${UI}`; } x.fillText(name, 50, h * .43); x.font = `700 36px ${UI}`; x.fillText(sub, 54, h * .73, tw); })); face.needsUpdate = true; fill(rates); inView.draw(inside); };
      if (!dir) { apply(); return; } const off = W / view.px + 2.5; sfx.slide?.(); await tween(230, k => { M.position.x = -dir * off * k; }, t => t * t); apply(); await tween(420, k => { M.position.x = dir * off * (1 - k); }, back); M.position.x = 0;
    },
    async turn(from = angle) { const to = from + Math.max(1.2, 6.2832 - (from % 6.2832)); await tween(300 + (to - from) * 75, k => setAngle(from + (to - from) * k), io); angle %= 6.2832; notch = Math.floor(angle / .5236); sfx.clunk?.(); },
    async coin() { coin.visible = true; sfx.coinUp?.(); await tween(330, k => { coin.position.set(2.1 - 1.07 * k, 1.0 + 1.52 * k + Math.sin(k * 3.14) * .55, 4.4 - 2.62 * k); coin.rotation.set(k * 12.57, 1.2 * (1 - k), 0); }, io); sfx.coin?.(); await tween(110, k => { coin.position.z = 1.78 - .4 * k; }); coin.visible = false; },
    async springBack() { const a = angle; if (a > .01) await tween(220, k => { angle = a * (1 - k); knob.rotation.z = -angle; notch = Math.floor(angle / .5236); }); },
    async jam() { await tween(260, (_, k) => { knob.rotation.z = -Math.sin(k * 12.6) * .09 * (1 - k); }); },
    lean(up) { busy = true; const y0 = now.y, d0 = now.d, y1 = up ? view.y : Math.min(view.y, 2.3), d1 = up ? view.d : view.d * (W > H ? .86 : .93); return tween(up ? 380 : 420, k => { now.y = y0 + (y1 - y0) * k; now.d = d0 + (d1 - d0) * k; if (up && k === 1) busy = false; }, io); },
    async drop(s) { // カプセルが1つ出てくる
      let best = 0, bd = 9; for (let i = 0; i < inside.n; i++) { const d = Math.hypot(inside.p[i * 3], inside.p[i * 3 + 2]) + (inside.p[i * 3 + 1] - 3.4) * 1.4; if (d < bd) { bd = d; best = i; } } if (inside.n > 4) { const l = inside.remove(best); inView.star[best] = inView.star[l]; inView.star.length = inside.n; }
      const i = desk.add((Math.random() - .5) * .3, .62, 1.62, (Math.random() - .5) * 3.4, 1.6, 3.4 + Math.random() * 2.2); deskView.star[i] = s; tween(420, (_, k) => { flap.rotation.x = -Math.sin(k * 3.14) * 1.15; }); sfx.drop?.(); await wait(60);
    },
    settle: () => new Promise(r => { const t0 = performance.now(), f = () => (desk.awake && performance.now() - t0 < 1100 / speed ? setTimeout(f, 40) : r()); f(); }),
    async lift(i, s) { // カプセルを目の前へ
      held = i; desk.wake(); const a = new T.Vector3().fromArray(desk.p, i * 3), q0 = new T.Quaternion().fromArray(desk.q, i * 4), q1 = new T.Quaternion().setFromEuler(new T.Euler(.28, .3, -.14)), to = new T.Vector3(now.x * .6, now.y + .15, now.d - (W > H ? 6.6 : 7.4)); hero.visible = true; hLow.visible = s !== 5; hRain.visible = s === 5; hLow.material.color.set(CAPS[s]); hUp.position.set(0, 0, 0); hUp.rotation.set(0, 0, 0); hu.material.opacity = .34; hS.visible = true; burst.intensity = 0; burst.color.set(CAPS[s]); sfx.lift?.();
      veil.position.set(to.x, to.y, to.z - .1); rays.position.set(to.x, to.y, to.z - .05); veil.visible = true; rays.visible = true; rays.material.color.set(CAPS[s]); rays.material.opacity = 0;
      await tween(430, k => { veil.material.opacity = .52 * k; hero.position.lerpVectors(a, to, k); hero.position.y += Math.sin(k * 3.14) * .5; hero.quaternion.slerpQuaternions(q0, q1, k); hero.scale.setScalar(1 + .25 * k); }, io); api.heroAt = to; },
    async wobble(power = 1, s = 0, glow = 0) { const p = hero.position.clone(), g0 = rays.material.opacity; if (s) { hLow.visible = s !== 5; hRain.visible = s === 5; hLow.material.color.set(CAPS[s]); rays.material.color.set(CAPS[s]); burst.color.set(CAPS[s]); } await tween(300, (_, k) => { rays.material.opacity = g0 + (glow - g0) * k; rays.rotation.z += .02; burst.intensity = glow * 40 * k; hero.position.x = p.x + Math.sin(k * 31) * .05 * power * (1 - k * .3); hero.rotation.z = -.14 + Math.sin(k * 25) * .1 * power; now.shake = .03 * power * k; }); hero.position.copy(p); now.shake = 0; },
    async open(s) { sfx.pop?.(); await tween(230, k => { hUp.position.y = k * 1.5; hUp.position.x = k * .7; hUp.rotation.z = -k * 1.7; hu.material.opacity = .34 * (1 - k); rays.material.opacity = Math.max(rays.material.opacity, k * .7); rays.scale.setScalar(1 + k * .6); burst.intensity = k * (s >= 4 ? 90 : 40); hero.scale.setScalar(1.25 + k * .35); }); },
    putAway() { hero.visible = veil.visible = rays.visible = false; rays.scale.setScalar(1); veil.material.opacity = 0; burst.intensity = 0; held = -1; }, clearDesk() { desk.n = 0; deskView.star = []; deskView.draw(desk); api.putAway(); dirty = 3; },
    refill() { while (inside.n < IN) { const i = inside.add((Math.random() - .5) * 2, 5.2 - Math.random() * .4, (Math.random() - .5) * 1.8); let x = Math.random(); inView.star[i] = x < .05 ? 5 : x < .13 ? 4 : x < .35 ? 3 : x < .67 ? 2 : 1; } }, desk,
  };
  return api;
}
