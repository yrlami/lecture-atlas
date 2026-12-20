// 이름표가 가리킬 점을 모형의 실제 표면에 붙인다.
import * as THREE from './vendor/three.module.min.js';
const V = THREE.Vector3, still = (o) => (o.spin && (o.speed || 1) > 0.5) || o.wave; // 빨리 돌거나 흐르는 조각은 처음 자리를 가리킨다
export function bind(root, tags, turn, info) {
  if (!tags.length) return [];
  const T = []; // 삼각형: 꼭짓점 셋, 법선, 색, 유리 여부, 붙을 조각
  root.traverse((m) => { if (!m.isMesh) return; const M = new THREE.Matrix4(); let hold = root, up = new THREE.Matrix4(), skip = false;
    for (let n = m; n !== root; n = n.parent) { n.updateMatrix(); M.premultiply(n.matrix); const o = n.userData.o; if (o?.path) skip = true; }
    if (skip) return; let hit = null; for (let n = m.parent; n !== root; n = n.parent) { if (n.userData.o) { if (!hit) hit = n; if (still(n.userData.o)) hit = null; } } hold = hit || root; for (let n = hold; n !== root; n = n.parent) up.premultiply(n.matrix); up.invert();
    const p = m.geometry.attributes.position, c = m.geometry.attributes.color, I = m.geometry.index.array, w = []; for (let i = 0; i < p.count; i++) w.push(new V().fromBufferAttribute(p, i).applyMatrix4(M));
    for (let i = 0; i < I.length; i += 3) { const a = w[I[i]], e = w[I[i + 1]].clone().sub(a), f = w[I[i + 2]].clone().sub(a), n = e.clone().cross(f), l = n.length(); if (l < 1e-7) continue; const j = I[i]; T.push({ a, e, f, n: n.divideScalar(l), c: [c.getX(j), c.getY(j), c.getZ(j)], glass: m.renderOrder === 2, hold, up, r: Math.max(e.length(), f.length()) }); } });
  const ray = (t, o, d) => { const { a: A, e, f } = t, hx = d.y * f.z - d.z * f.y, hy = d.z * f.x - d.x * f.z, hz = d.x * f.y - d.y * f.x, a = e.x * hx + e.y * hy + e.z * hz; if (a < 1e-9 && a > -1e-9) return 0; const sx = o.x - A.x, sy = o.y - A.y, sz = o.z - A.z, u = (sx * hx + sy * hy + sz * hz) / a; if (u < 0 || u > 1) return 0; const qx = sy * e.z - sz * e.y, qy = sz * e.x - sx * e.z, qz = sx * e.y - sy * e.x, v = (d.x * qx + d.y * qy + d.z * qz) / a; return v < 0 || u + v > 1 ? 0 : (f.x * qx + f.y * qy + f.z * qz) / a; };
  const b = Math.PI / 4 - turn, eye = new V(Math.sin(b) * 0.81, 0.586, Math.cos(b) * 0.81).normalize(), tri = new THREE.Triangle(), diff = (x, y) => Math.hypot(x.c[0] - y.c[0], x.c[1] - y.c[1], x.c[2] - y.c[2]);
  return tags.map(([name, ...xyz]) => { const p = new V(...xyz); let best = Infinity; const L = [];
    for (const t of T) { if (p.distanceTo(t.a) - t.r > best + 2.5) continue; const q = new V(); tri.a.copy(t.a); tri.b.copy(t.a).add(t.e); tri.c.copy(t.a).add(t.f); tri.closestPointToPoint(p, q); const d = p.distanceTo(q); if (d < best) best = d; L.push([d, q, t]); }
    if (!L.length) return null; const N = L.filter((x) => x[0] <= best + 2.5).sort((x, y) => x[0] - y[0]), first = N[0][2], seen = ([, q, t]) => { if (t.n.dot(eye) < 0.12) return false; const o = q.clone().addScaledVector(t.n, 0.03).addScaledVector(eye, 0.03); return !T.some((x) => x !== t && !x.glass && ray(x, o, eye) > 0.02); };
    // 가장 가까운 면과 같은 색(같은 부품)이면서 앞에서 보이는 자리를 먼저 고른다
    let n = 0, ok = null; for (const x of N) { if (x[2].n.dot(eye) < 0.12 || diff(x[2], first) > 0.14 || x[2].hold !== first.hold) continue; if (++n > 60) break; if (seen(x)) { ok = x; break; } }
    const [d, q, t] = ok || N[0], back = t.n.clone().negate(), from = q.clone().addScaledVector(back, 0.02); let deep = 9; for (const x of T) { const k = ray(x, from, back); if (k > 0.02 && k < deep) deep = k; }
    info?.push({ name, d, seen: !!ok, q }); return { obj: t.hold, at: q.clone().addScaledVector(back, Math.min(0.4, deep / 2)).applyMatrix4(t.up) }; });
}
