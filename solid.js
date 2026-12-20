// props.js 의 모형을 진짜 곡면 입체(구, 원통, 관, 회전체, 압출체, 곡면)로 만든다.
import * as THREE from './vendor/three.module.min.js';
import { Vox, hillcol, settle } from './props.js?v=6';

export const PAL = { w: '#eef0f2', g: '#8d949c', d: '#4a515a', k: '#24282e', W: '#f3d3b3', S: '#5bbcf0', B: '#2f7fc4', N: '#274d73', O: '#f08a24', Y: '#f7d63c', P: '#d99abf', T: '#2aa58a', M: '#d3d8de', C: '#dc8f58', U: '#e9b949', G: '#bfe3fa', Y2: '#ffe27a', F: '#23272d' };
const KIND = { M: 1, C: 1, U: 1, G: 2, Y2: 2, F: 0, W: 0 }; // 0 무광, 1 금속, 2 유리
const RAMP = [[0, '#274d73'], [3, '#2f7fc4'], [5.5, '#5bbcf0'], [8.5, '#f08a24'], [12, '#f7d63c']].map(([h, c]) => [h, new THREE.Color(c)]);
const ramp = (h) => { let i = 1; while (i < RAMP.length - 1 && h > RAMP[i][0]) i++; const [a, A] = RAMP[i - 1], [b, B] = RAMP[i]; return A.clone().lerp(B, Math.min(1, Math.max(0, (h - a) / (b - a)))); };
const { PI } = Math, TAU = PI * 2, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Solid extends Vox {
  constructor(seed) { super(seed); this.m = [0, 1, 2, 3].map(() => ({ p: [], n: [], c: [], i: [] })); this.fine = Solid.fine; this.accent = Solid.accent; }
  static fine = 1; static accent = '#f08a24';
  kind(key) { if (KIND[key] !== undefined) return KIND[key]; const k = typeof key === 'string' ? key : '#' + key.getHexString(); let r = Solid.kinds.get(k + this.accent); if (r === undefined) { const h = {}; this.col(key).getHSL(h); r = h.s > 0.42 && h.l > 0.28 && h.l < 0.8 ? 3 : 0; Solid.kinds.set(k + this.accent, r); } return r; } // 0 무광, 1 금속, 2 유리, 3 윤나는 플라스틱(선명한 색)
  static kinds = new Map();
  col(c) { return c.isColor ? c : new THREE.Color(c === 'A' ? this.accent : PAL[c] || c); }
  vert(M, p, n, c) { M.p.push(p[0], p[1], p[2]); M.n.push(n[0], n[1], n[2]); M.c.push(c.r, c.g, c.b); return M.p.length / 3 - 1; }
  tri(M, a, b, c) { // 법선과 같은 쪽을 앞면으로
    const P = (i) => [M.p[i * 3], M.p[i * 3 + 1], M.p[i * 3 + 2]], A = P(a), x = cross(sub(P(b), A), sub(P(c), A)), s = [0, 1, 2].map((k) => M.n[a * 3 + k] + M.n[b * 3 + k] + M.n[c * 3 + k]);
    if (len(x) < 1e-7) return; dot(x, s) >= 0 ? M.i.push(a, b, c) : M.i.push(a, c, b);
  }
  // rows×cols 격자면: f(i, j) → [점, 법선, 색?]
  sheet(key, rows, cols, f) { const M = this.m[this.kind(key)], c = this.col(key), id = []; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const [p, n, q] = f(i, j); id.push(this.vert(M, p, n, q || c)); } for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + 1, d = a + cols + 1, e = d + 1; this.tri(M, id[a], id[b], id[e]); this.tri(M, id[a], id[e], id[d]); } return this; }
  seg(r) { return Math.max(8, Math.round((r < 0.35 ? 8 : r < 0.8 ? 12 : r < 2 ? 22 : r < 5 ? 36 : 56) * this.fine)); }
  boxAt(cx, cy, cz, w, h, d, key, rot) { // 모서리를 살짝 둥글린 상자
    const M = this.m[this.kind(key)], c = this.col(key), H = [w / 2, h / 2, d / 2], r = Math.min(0.2, Math.min(w, h, d) * 0.2), E = rot && new THREE.Euler(...rot), v3 = new THREE.Vector3(), tr = (p) => { if (!E) return p; v3.set(...p).applyEuler(E); return [v3.x, v3.y, v3.z]; }, id = {};
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const s = [a, b, e], p = s.map((q, m) => q * (H[m] - (m === k ? 0 : r))), n = [0, 0, 0]; n[k] = s[k]; const q = tr(p); id[`${a}${b}${e}${k}`] = this.vert(M, [q[0] + cx, q[1] + cy, q[2] + cz], tr(n), c); }
    const g = (s, k) => id[`${s[0]}${s[1]}${s[2]}${k}`], quad = (a, b, e, f) => { this.tri(M, a, b, e); this.tri(M, a, e, f); };
    for (let k = 0; k < 3; k++) { const u = (k + 1) % 3, v = (k + 2) % 3; for (const s of [-1, 1]) { const at = (a, b) => { const q = []; q[k] = s; q[u] = a; q[v] = b; return g(q, k); }; quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const at = (s, f) => { const q = []; q[k] = s; q[u] = a; q[v] = b; return g(q, f); }; quad(at(-1, u), at(1, u), at(1, v), at(-1, v)); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) { const s = [a, b, e]; this.tri(M, g(s, 0), g(s, 1), g(s, 2)); }
    return this;
  }
  rb(x, y, z, w, h, d, c, rot) { return this.boxAt(x, y, z, w, h, d, c, rot); }
  sph(x, y, z, r, c, sx = 1, sy = 1, sz = 1) { const n = this.seg(r), m = Math.max(5, n >> 1); return this.sheet(c, m, n, (i, j) => { const a = PI * i / m, b = TAU * j / n, q = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; return [[x + r * sx * q[0], y + r * sy * q[1], z + r * sz * q[2]], unit([q[0] / sx, q[1] / sy, q[2] / sz])]; }); }
  turn(pr, x, y, z, c, ax, crease = 0.75) { // 단면 [반지름, 높이] 를 축 둘레로 돌린다
    pr = pr.filter((p, i) => !i || Math.hypot(p[0] - pr[i - 1][0], p[1] - pr[i - 1][1]) > 1e-4); const N = pr.slice(1).map((p, i) => unit([p[1] - pr[i][1], -(p[0] - pr[i][0]), 0])), n = this.seg(Math.max(...pr.map((p) => p[0])));
    const nm = (i, s) => { const a = N[s], b = N[i === s ? s - 1 : s + 1]; return b && dot(a, b) > crease ? unit([a[0] + b[0], a[1] + b[1], 0]) : a; }, to = (r, h, b) => { const u = r * Math.cos(b), v = r * Math.sin(b); return ax === 'x' ? [h, u, v] : ax === 'z' ? [u, v, h] : [u, h, v]; };
    for (let s = 0; s < N.length; s++) this.sheet(c, 1, n, (i, j) => { const p = pr[s + i], q = nm(s + i, s), b = TAU * j / n, w = to(p[0], p[1], b); return [[w[0] + x, w[1] + y, w[2] + z], to(q[0], q[1], b)]; });
    return this;
  }
  lat(pr, x, y, z, c) { return this.turn(pr, x, y, z, c, 'y'); }
  cyl(x, y, z, r, h, c, ax = 'y', r2 = r) { const b = Math.min(0.18, r * 0.25, r2 * 0.25, h * 0.25), H = h / 2; return this.turn([[0, -H], [r - b, -H], [r, -H + b], [r2, H - b], [r2 - b, H], [0, H]], x, y, z, c, ax, 0.62); }
  tube(pts, r, c, cap = true) {
    pts = pts.filter((p, i) => !i || len(sub(p, pts[i - 1])) > 1e-3); const n = Math.max(6, Math.round((r < 0.2 ? 6 : r < 0.6 ? 9 : 16) * this.fine)), L = pts.length; if (L < 2) return this; const ring = len(sub(pts[0], pts[L - 1])) < 0.02, T = [], F = [];
    for (let i = 0; i < L; i++) { const a = i ? unit(sub(pts[i], pts[i - 1])) : ring ? unit(sub(pts[0], pts[L - 2])) : null, b = i < L - 1 ? unit(sub(pts[i + 1], pts[i])) : ring ? unit(sub(pts[1], pts[0])) : null; T.push(unit(a && b ? [a[0] + b[0], a[1] + b[1], a[2] + b[2]] : a || b)); }
    let u = unit(cross(T[0], Math.abs(T[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); for (let i = 0; i < L; i++) { u = unit(sub(u, T[i].map((q) => q * dot(u, T[i])))); F.push([u, cross(T[i], u)]); }
    const R = []; if (cap && !ring) for (const a of [0, 0.5, 0.87]) R.push([0, r * a, -r * Math.sqrt(1 - a * a)]); pts.forEach((_, i) => R.push([i, r, 0])); if (cap && !ring) for (const a of [0.87, 0.5, 0]) R.push([L - 1, r * a, r * Math.sqrt(1 - a * a)]);
    return this.sheet(c, R.length - 1, n, (i, j) => { const [k, q, e] = R[i], b = TAU * j / n, [U, V] = F[k], d = [0, 1, 2].map((m) => Math.cos(b) * U[m] + Math.sin(b) * V[m]); return [[0, 1, 2].map((m) => pts[k][m] + d[m] * q + T[k][m] * e), unit([0, 1, 2].map((m) => d[m] * q + T[k][m] * e))]; });
  }
  tor(x, y, z, R0, r, c, ax = 'y', arc = TAU) { const n = this.seg(R0); return this.tube([...Array(n + 1)].map((_, i) => { const t = arc * (i === n && arc === TAU ? 0 : i / n), a = R0 * Math.cos(t), b = R0 * Math.sin(t); return ax === 'x' ? [x, y + a, z + b] : ax === 'z' ? [x + a, y + b, z] : [x + a, y, z + b]; }), r, c, arc !== TAU); }
  arr(a, b, c, r = 0.35) { const d = sub(b, a), l = len(d), u = unit(d), h = Math.min(l * 0.5, r * 5), q = [0, 1, 2].map((k) => b[k] - u[k] * h), M = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...u)), n = this.seg(r * 2.5), v = new THREE.Vector3(), rt = (p) => { v.set(...p).applyQuaternion(M); return [v.x, v.y, v.z]; }, w = r * 2.5;
    this.tube([a, [0, 1, 2].map((k) => q[k] + u[k] * 0.05)], r, c); this.sheet(c, 1, n, (i, j) => { const t = TAU * j / n, p = rt([i ? 0 : w * Math.cos(t), i ? h : 0, i ? 0 : w * Math.sin(t)]); return [[q[0] + p[0], q[1] + p[1], q[2] + p[2]], unit(rt([h * Math.cos(t), w, h * Math.sin(t)]))]; }); return this.sheet(c, 1, n, (i, j) => { const t = TAU * j / n, p = rt([i * w * Math.cos(t), 0, i * w * Math.sin(t)]); return [[q[0] + p[0], q[1] + p[1], q[2] + p[2]], u.map((k) => -k)]; }); }
  ext(poly, d, key, { x = 0, y = 0, z = 0, flat = false, smooth = false } = {}) {
    poly = poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; }); if (smooth) for (let k = 0; k < 3; k++) poly = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; });
    let area = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) poly = [...poly].reverse();
    const n = poly.length, M = this.m[this.kind(key)], c = this.col(key), E = poly.map((p, i) => { const q = poly[(i + 1) % n]; return unit([q[1] - p[1], p[0] - q[0], 0]); }), b = Math.min(0.16, d * 0.2), to = flat ? (p, h) => [x + p[0], y + h, z - p[1]] : (p, h) => [x + p[0], y + p[1], z + h], nt = flat ? (q) => [q[0], 0, -q[1]] : (q) => [q[0], q[1], 0], up = flat ? [0, 1, 0] : [0, 0, 1];
    const inn = poly.map((p, i) => { const a = E[(i + n - 1) % n], q = E[i], s = unit([a[0] + q[0], a[1] + q[1], 0]), k = Math.min(1.6, 1 / Math.max(0.5, dot(s, q))) * b; return [p[0] - s[0] * k, p[1] - s[1] * k]; });
    for (const s of [1, -1]) { const id = inn.map((p) => this.vert(M, to(p, s * d / 2), up.map((q) => q * s), c)); THREE.ShapeUtils.triangulateShape(inn.map((p) => new THREE.Vector2(...p)), []).forEach(([a, e, f]) => this.tri(M, id[a], id[e], id[f])); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, pv = E[(i + n - 1) % n], nx = E[j], na = dot(pv, E[i]) > 0.75 ? unit([pv[0] + E[i][0], pv[1] + E[i][1], 0]) : E[i], nb = dot(nx, E[i]) > 0.75 ? unit([nx[0] + E[i][0], nx[1] + E[i][1], 0]) : E[i]; this.sheet(key, 3, 1, (a, e) => { const q = e ? [j, nb] : [i, na], o = a === 0 || a === 3; return [to((o ? inn : poly)[q[0]], a === 0 ? -d / 2 : a === 1 ? -d / 2 + b : a === 2 ? d / 2 - b : d / 2), o ? up.map((k) => k * (a ? 1 : -1)) : nt(q[1])]; }); }
    return this;
  }
  skin(F, rows, cols, key, shade) { // 자유 곡면: F(u, v) → 점 (u, v 는 0~1). 법선은 이웃 점으로 구하고 바깥(가운데 점의 반대)을 앞면으로 본다
    if (this.fine < 1) { rows = Math.round(rows * 0.55); cols = Math.round(cols * 0.55); } const e = 1e-3, mid = [0, 0, 0]; for (let i = 0; i < 40; i++) F(((i * 7) % 40 + 0.5) / 40, (i + 0.5) / 40).forEach((q, k) => { mid[k] += q / 40; });
    return this.sheet(key, rows, cols, (i, j) => { const u = Math.min(1 - 2 * e, Math.max(2 * e, i / rows)), v = j / cols, p = F(i / rows, v), q = F(u, v), a = sub(F(u + e, v), F(u - e, v)), b = sub(F(u, v + e), F(u, v - e)); let n = unit(cross(a, b)); if (dot(n, sub(q, mid)) < 0 && !shade?.keep) n = n.map((x) => -x); const s = shade && shade(i / rows, v); return [p, n, s && (s.isColor ? s : this.mix(key, s[0], s[1]))]; });
  }
  mix(a, b, t) { return this.col(a).clone().lerp(this.col(b), Math.min(1, Math.max(0, t))); }
  surf(f, r, col, step = 1) { // 매끈한 곡면 + 격자선 + 옆면
    const n = Math.round(r * 2 * (this.fine < 1 ? 2 : 4)), R = r + 0.5, g = (q) => -R + 2 * R * q / n, H = (x, z) => Math.max(0.4, f(x, z)), Z = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => H(g(i), g(j)))), on = (x, z) => { const a = (x + R) / (2 * R) * n, b = (z + R) / (2 * R) * n, i = Math.min(n - 1, Math.floor(a)), j = Math.min(n - 1, Math.floor(b)), u = a - i, w = b - j, A = Z[i][j], E = Z[i + 1][j + 1]; return w >= u ? A + w * (Z[i][j + 1] - A) + u * (E - Z[i][j + 1]) : A + u * (Z[i + 1][j] - A) + w * (E - Z[i + 1][j]); }, hue = (h, x, z) => (col === hillcol || step > 1 ? ramp(h) : this.col(typeof col === 'function' ? col(h, x, z) : col)), e = 0.05;
    this.sheet('w', n, n, (i, j) => { const x = g(i), z = g(j), h = H(x, z); return [[x, h, z], unit([-(H(x + e, z) - H(x - e, z)) / (2 * e), 1, -(H(x, z + e) - H(x, z - e)) / (2 * e)]), hue(h, x, z)]; });
    for (const [a, b] of [[0, 1], [0, -1], [1, 1], [1, -1]]) this.sheet('w', 10, n, (i, j) => { const q = g(j), x = a ? q : b * R, z = a ? b * R : q, h = H(x, z); return [[x, i / 10 * h, z], a ? [0, 0, b] : [b, 0, 0], hue(Math.max(0.6, i / 10 * h), x, z).clone().multiplyScalar(0.8)]; });
    const G = step > 1 ? step : 3; for (let q = -r; q <= r + 0.01; q += G) for (const a of [0, 1]) this.tube([...Array(n + 1)].map((_, i) => { const t = g(i), x = a ? t : q, z = a ? q : t; return [x, on(x, z) + 0.03, z]; }), step > 1 ? 0.14 : 0.055, step > 1 ? 'w' : '#13202c', false);
    if (step > 1) for (let a = -r; a <= r; a += step) for (let b = -r; b <= r; b += step) this.sph(a, H(a, b), b, 0.42, 'Y'); return this;
  }
  // 예전 복셀 메서드도 곡면으로
  disc(x, y, z, r, h, c) { return this.cyl(x, y + h / 2, z, r + 0.4, h, c); }
  wheel(x, y, z, r, t, c) { return this.cyl(x, y + 0.5, z, r + 0.4, t, c, 'z'); }
  ring(x, y, z, r, c, up, t = 1) { return this.tor(x, y + 0.5, z, r, Math.max(0.25, t / 2), c, up ? 'z' : 'y'); }
  ball(x, y, z, r, c) { return this.sph(x, y + 0.5, z, r + 0.3, c); }
  line(a, b, c, d, e, f, col, t = 1) { return this.tube([[a, b + t / 2, c], [d, e + t / 2, f]], t / 2, col); }
  plot(f, a, b, z, c, t = 1) { const n = 90; return this.tube([...Array(n + 1)].map((_, i) => { const x = a + (b - a) * i / n; return [x, f(x) + 0.5, z]; }), 0.22 + t * 0.14, c); }
  // 그래프 뒤에 세우는 유리 격자판: 가운데 x, 아래 y0, 폭 w, 높이 h, 깊이 z
  panel(w, h, z = -1, y0 = 1.2, x = 0, nx = 5, ny = 4) { const L = '#5f6a76'; this.rb(x, y0 + h / 2, z, w, h, 0.1, 'G'); for (let i = 0; i <= nx; i++) this.rb(x - w / 2 + w * i / nx, y0 + h / 2, z + 0.08, i % nx ? 0.05 : 0.12, h, 0.05, L); for (let j = 0; j <= ny; j++) this.rb(x, y0 + h * j / ny, z + 0.08, w, j % ny ? 0.05 : 0.12, 0.05, L); if (y0 > 0.3) for (const s of [-1, 1]) { this.cyl(x + s * (w / 2 - 0.5), y0 / 2, z, 0.16, y0, 'd'); this.cyl(x + s * (w / 2 - 0.5), 0.12, z, 0.7, 0.24, 'd'); } return this; }
  axes(w = 9, h = 12, c = 'g', board = true) { this.arr([-w, 1.2, 0], [w + 1.4, 1.2, 0], c, 0.16).arr([-w, 1.2, 0], [-w, h + 2, 0], c, 0.16); for (let i = 1; i <= 4; i++) { const x = -w + 2 * w * i / 5, y = 1.2 + h * i / 4; this.tube([[x, 0.85, 0], [x, 1.55, 0]], 0.08, c); if (i < 4) this.tube([[-w - 0.35, y, 0], [-w + 0.35, y, 0]], 0.08, c); } this.sph(-w, 1.2, 0, 0.3, c); return board ? this.panel(2 * w, h, -1.1, 1.2, 0, 5, 4) : this; }
  done() { if (!this.sealed) { this.sealed = 1; settle(this.boxes); for (const [x, y, z, w, h, d, c] of this.boxes) this.boxAt(x, y, z, w, h, d, c); } return this.m.map((M) => { if (!M.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(M.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(M.c, 3)); g.setIndex(M.i); return g; }); }
}
