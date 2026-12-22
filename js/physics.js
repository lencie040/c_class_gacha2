// カプセルの物理。球どうしと箱の壁だけを扱う小さな計算（位置を直接直す方式なので、暴れず安定する）
export class Balls {
  constructor(max, r, box) { this.r = r; this.box = box; this.n = 0; this.max = max; this.p = new Float32Array(max * 3); this.o = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.q = new Float32Array(max * 4); this.w = new Float32Array(max * 3); this.calm = 0; this.hit = null; }
  add(x, y, z, vx = 0, vy = 0, vz = 0) {
    if (this.n >= this.max) return -1; const i = this.n++; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3);
    const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), h = Math.random() * 3.14, s = Math.sin(h); this.q.set([Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s, Math.cos(h)], i * 4);
    this.w.set([(Math.random() - .5) * 8, 0, (Math.random() - .5) * 8], i * 3); this.calm = 0; return i;
  }
  remove(i) { const l = --this.n; if (i !== l) for (const [a, k] of [[this.p, 3], [this.v, 3], [this.o, 3], [this.w, 3], [this.q, 4]]) for (let j = 0; j < k; j++) a[i * k + j] = a[l * k + j]; this.calm = 0; return l; }
  get awake() { return this.calm < 24; }
  wake() { this.calm = 0; }
  step(dt) {
    const { p, o, v, q, w, r, n, box: b } = this, sub = 2, h = Math.min(dt, .033) / sub, d2 = 4 * r * r; let fast = 0, bang = 0;
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < n * 3; i += 3) { v[i + 1] -= 26 * h; for (let k = 0; k < 3; k++) { o[i + k] = p[i + k]; p[i + k] += v[i + k] * h; } }
      for (let it = 0; it < 5; it++) {
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = i * 3, c = j * 3, dx = p[c] - p[a], dy = p[c + 1] - p[a + 1], dz = p[c + 2] - p[a + 2], l = dx * dx + dy * dy + dz * dz;
          if (l < d2 && l > 1e-9) { const m = Math.sqrt(l), k = (2 * r - m) / m / 2 * .96; if (it === 0) bang = Math.max(bang, (2 * r - m) / h); p[a] -= dx * k; p[a + 1] -= dy * k; p[a + 2] -= dz * k; p[c] += dx * k; p[c + 1] += dy * k; p[c + 2] += dz * k; }
        }
        for (let i = 0; i < n * 3; i += 3) { p[i] = Math.min(b.x1 - r, Math.max(b.x0 + r, p[i])); p[i + 2] = Math.min(b.z1 - r, Math.max(b.z0 + r, p[i + 2])); if (p[i + 1] < b.y0 + r) { if (it === 0) bang = Math.max(bang, (b.y0 + r - p[i + 1]) / h); p[i + 1] = b.y0 + r; } else if (p[i + 1] > b.y1 - r) p[i + 1] = b.y1 - r; }
      }
      for (let i = 0; i < n; i++) {
        const a = i * 3, floor = p[a + 1] < b.y0 + r + .012; let e = 0; const vy0 = v[a + 1];
        for (let k = 0; k < 3; k++) { v[a + k] = (p[a + k] - o[a + k]) / h * (k === 1 ? .999 : floor ? .972 : .985); e += v[a + k] * v[a + k]; }
        if (floor && vy0 < -2.2 && b.bounce) v[a + 1] = -vy0 * b.bounce;
        if (e < .0025) { v[a] *= .5; v[a + 2] *= .5; }
        const mix = floor ? .35 : .04; w[a] += (v[a + 2] / r - w[a]) * mix; w[a + 2] += (-v[a] / r - w[a + 2]) * mix; w[a + 1] *= .96;
        const c = i * 4, wx = w[a] * h * .5, wy = w[a + 1] * h * .5, wz = w[a + 2] * h * .5, x = q[c], y = q[c + 1], z = q[c + 2], t = q[c + 3];
        q[c] = x + wx * t + wy * z - wz * y; q[c + 1] = y + wy * t + wz * x - wx * z; q[c + 2] = z + wz * t + wx * y - wy * x; q[c + 3] = t - wx * x - wy * y - wz * z; const m = 1 / Math.hypot(q[c], q[c + 1], q[c + 2], q[c + 3]); for (let k = 0; k < 4; k++) q[c + k] *= m;
        fast = Math.max(fast, e);
      }
    }
    this.calm = fast < .02 ? this.calm + 1 : 0; if (bang > 1.6 && this.hit) this.hit(Math.min(1, bang / 9));
  }
  stir(k) { for (let i = 0; i < this.n; i++) { const a = i * 3, x = this.p[a], z = this.p[a + 2], y = this.p[a + 1] - this.box.y0, f = Math.max(0, 1.5 - y) * k; this.v[a] += (-z * 1.1 + (Math.random() - .5)) * f; this.v[a + 2] += (x * 1.1 + (Math.random() - .5)) * f; this.v[a + 1] += Math.random() * 2.3 * f; } this.calm = 0; }
}
