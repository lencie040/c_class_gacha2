// 冒険の3D部品をつくる道具。色と質感を頂点に焼きこんで、たくさんの部品を1つにまとめる
import * as T from '../../vendor/three.js';
export { T };
export const PI = Math.PI, UI = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif', MK = '"Yusei Magic", "Zen Maru Gothic", sans-serif';
export const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
export const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
/* 形の近道 */
export const DETAIL = { k: 1 }; // スマホでは形のこまかさを下げて軽くする
const D_ = (n, min = 5) => Math.max(Math.min(n, min), Math.round(n * DETAIL.k));
export const G = {
  box: (w, h, d, r = .08, s = 2) => (DETAIL.k < 1 && r < .06 ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, DETAIL.k < 1 ? Math.max(1, s - 1) : s, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), cyl: (a, b, h, n = 20, open = false) => new T.CylinderGeometry(a, b, h, D_(n, 6), 1, open), ball: (r, n = 18, m = 12) => new T.SphereGeometry(r, D_(n, 8), D_(m, 6)), dome: (r, k = .5, n = 24) => new T.SphereGeometry(r, D_(n, 8), D_(10, 6), 0, PI * 2, 0, PI * k),
  cone: (r, h, n = 20) => new T.ConeGeometry(r, h, D_(n, 5)), torus: (r, t, n = 10, m = 28, a = PI * 2) => new T.TorusGeometry(r, t, D_(n, 5), D_(m, 12), a), cap: (r, l, n = 14) => new T.CapsuleGeometry(r, l, D_(6, 3), D_(n, 6)), lathe: (p, n = 28) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), D_(n, 12)), plane: (w, h, a = 1, b = 1) => new T.PlaneGeometry(w, h, a, b),
  slab: (pts, h, b = .04) => { const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map(p => new T.Vector2(...p))); const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, h - b * 2), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: DETAIL.k < 1 ? 1 : 2, curveSegments: D_(14, 6) }); g.rotateX(-PI / 2); g.translate(0, b, 0); return g; }, // 平たい板（上がy=h）
  tube: (pts, r, n = 40, m = 7, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), D_(n, 12), r, D_(m, 5), closed),
};
export const rrect = (w, d, r) => { const s = new T.Shape(), a = w / 2, b = d / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
export const blob = (r, n, k, rnd) => { const p = Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, q = r * (1 - k + rnd() * k * 2); return new T.Vector2(Math.cos(a) * q, Math.sin(a) * q); }), s = new T.Shape(); s.moveTo((p[0].x + p[n - 1].x) / 2, (p[0].y + p[n - 1].y) / 2); for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; s.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + q.x) / 2, (p[i].y + q.y) / 2); } return s; };
/* 部品：[形, 色, 位置, 向き, 大きさ, 質感{r:ざらつき m:金属 e:光る ao:下を暗く}] を1つの形にまとめる */
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color(), col2 = new T.Color();
export function bake(parts, { x = 0, y = 0, z = 0, a = 0, s = 1 } = {}) {
  const base = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, a, 0)), new T.Vector3(s, s, s)), out = [];
  for (const [g0, c, p = [0, 0, 0], r = [0, 0, 0], k = 1, o = {}] of parts) {
    let g = g0.index ? g0.toNonIndexed() : g0; if (g !== g0) g0.dispose(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); if (!g.attributes.normal || o.flat) g.computeVertexNormals();
    const pos = g.attributes.position, n = pos.count, C = new Float32Array(n * 3), M = new Float32Array(n * 3); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, h = Math.max(1e-4, g.boundingBox.max.y - y0), two = Array.isArray(c); col.set(two ? c[0] : c); if (two) col2.set(c[1]);
    for (let i = 0; i < n; i++) { const t = (pos.getY(i) - y0) / h, d = o.ao ? 1 - o.ao * (1 - Math.min(1, t * 2.2)) : 1, f = o.f ? o.f(pos.getX(i), pos.getY(i), pos.getZ(i)) : 1; C[i * 3] = (two ? col.r + (col2.r - col.r) * t : col.r) * d * f; C[i * 3 + 1] = (two ? col.g + (col2.g - col.g) * t : col.g) * d * f; C[i * 3 + 2] = (two ? col.b + (col2.b - col.b) * t : col.b) * d * f; M[i * 3] = o.r ?? .55; M[i * 3 + 1] = o.m ?? 0; M[i * 3 + 2] = o.e ?? 0; }
    g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('pbr', new T.BufferAttribute(M, 3)); m4.compose(v3.set(...p), q4.setFromEuler(e3.set(...r)), Array.isArray(k) ? s3.set(...k) : s3.set(k, k, k)).premultiply(base); g.applyMatrix4(m4); if (m4.determinant() < 0) { const ps = g.attributes; for (const nm of Object.keys(ps)) { const A = ps[nm].array, w = ps[nm].itemSize; for (let i = 0; i < n; i += 3) for (let j = 0; j < w; j++) { const q = A[(i + 1) * w + j]; A[(i + 1) * w + j] = A[(i + 2) * w + j]; A[(i + 2) * w + j] = q; } } } out.push(g);
  }
  if (!out.length) return null; const g = T.mergeGeometries(out, false); out.forEach(k => k.dispose()); return g;
}
/* まとめた形に使う材質。頂点の pbr（ざらつき・金属・光る）を読む。flash で光らせられる */
export function skin(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...o }); m.userData.u = { uFlash: { value: new T.Vector4(1, 1, 1, 0) } };
  m.onBeforeCompile = s => { s.uniforms.uFlash = m.userData.u.uFlash; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pbr; varying vec3 vPbr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = pbr;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPbr; uniform vec4 uFlash;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPbr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPbr.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vPbr.z;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'skin'; return m;
}
/* 小さな絵（表紙・ラベル・落書き）を1枚の画像にまとめて貼る */
export function decals(size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), list = []; let sx = 2, sy = 2, row = 0;
  return {
    add(w, h, px, draw, p, a = 0, tilt = -PI / 2, k = 1) { // 横w×縦h の絵を、位置pに向きaで置く
      const W = Math.round(w * px), H = Math.round(h * px); if (sx + W + 4 > size) { sx = 2; sy += row + 4; row = 0; } if (sy + H > size) return; x.save(); x.beginPath(); x.rect(sx, sy, W, H); x.clip(); x.translate(sx, sy); x.scale(px, px); draw(x, w, h); x.restore();
      const g = new T.PlaneGeometry(w * k, h * k), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (sx + u.getX(i) * W) / size, 1 - (sy + (1 - u.getY(i)) * H) / size); g.rotateX(tilt); g.rotateY(a); g.translate(...p); list.push(g.toNonIndexed()); sx += W + 4; row = Math.max(row, H);
    },
    mesh(o = {}) { if (!list.length) return null; const t = tex(c), m = new T.Mesh(T.mergeGeometries(list), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o })); m.receiveShadow = true; m.renderOrder = 1; return m; },
  };
}
export const eyes = (y, z, gap = .28, r = .1, { mad = 0, tilt = 0, x = 0, brow = '#2b2523', cheek = 0 } = {}) => [-1, 1].flatMap(s => [[G.ball(r, 12, 10), '#1d1a1c', [x + s * gap, y, z], [0, 0, 0], [1, 1.25, .5], { r: .15 }], [G.ball(r * .38, 8, 6), '#ffffff', [x + s * gap - r * .28, y + r * .5, z + r * .42], [0, 0, 0], 1, { r: .3, e: .5 }], ...(mad ? [[G.box(r * 2.5, r * .55, r * .5, .02), brow, [x + s * gap * 1.02, y + r * 1.75, z + r * .3], [0, 0, s * .42 * mad], 1, { r: .8 }]] : []), ...(cheek ? [[G.ball(r * .7, 10, 6), '#ff9aa8', [x + s * (gap + r * 1.7), y - r * 1.2, z - r * .1], [0, 0, 0], [1, .6, .3], { r: .9 }]] : [])]);
