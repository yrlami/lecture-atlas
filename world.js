// 3D 장면: 섬(과목 또는 덱)을 놓고 카메라를 옮긴다.
import * as THREE from './vendor/three.module.min.js';
import { P, turnOf } from './props.js?v=6';
import { Solid } from './solid.js?v=6';
import { TAG } from './notes.js?v=6';
import { bind } from './anchor.js?v=6';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => t * t * (3 - 2 * t);
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const STEP = 46, GRID = 35, BG = '#0b0c0e';
// 금속이 비출 주변: 어두운 방에 큰 조명판 몇 개
function studio(r) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#6b7480'); const pl = (w, h, p, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  pl(9, 9, [0, 9, 0], '#ffffff', 5); pl(5, 9, [9, 3, 4], '#fff3dd', 4); pl(5, 8, [-8, 3, 6], '#dcecff', 2.4); pl(12, 3, [0, 1, -10], '#bcd4ee', 1.6);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, 0.03).texture; g.dispose(); return t;
}

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.08;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.localClippingEnabled = true;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0b0c0e');
    this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = true;
    this.scene.environment = studio(this.r); this.scene.environmentIntensity = 0.7;
    const key = this.key = new THREE.DirectionalLight('#fff6ea', 2.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.12; key.shadow.bias = -0.0006; key.shadow.radius = 5; this.scene.add(key, key.target);
    const rim = new THREE.DirectionalLight('#b9d4ff', 1.0); rim.position.set(-0.8, 0.75, -1); const fill = new THREE.DirectionalLight('#ffe9d2', 0.35); fill.position.set(-0.6, 0.3, 1); this.scene.add(rim, fill); // 뒤에서 윤곽을 살리는 빛 + 그늘을 푸는 빛
    this.floor = this.makeFloor(); this.scene.add(this.floor);
    this.stations = []; this.root = null; this.pulses = null;
    this.cur = { x: 0, y: 5, z: 0, v: 120, fx: 0.5, fy: 0.5 }; this.goal = { ...this.cur };
    this.yaw = 0; this.yawGoal = 0; this.stage = 0; this.stageGoal = 0; this.focus = -1;
    this.motion = true; this.dirty = true; this.t = 0; this.last = 0; this.lastDraw = 0;
    this.resize(); addEventListener('resize', () => this.resize());
    requestAnimationFrame((t) => this.loop(t));
  }
  makeFloor() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1c1f23'; g.fillRect(26, 26, 12, 12);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(500, 500); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = -1.3; return m;
  }
  // 재질 셋: 무광, 금속, 유리
  mats() { const o = { vertexColors: true, side: THREE.DoubleSide }; return [new THREE.MeshStandardMaterial({ ...o, roughness: 0.62, metalness: 0 }), new THREE.MeshStandardMaterial({ ...o, roughness: 0.24, metalness: 0.9, envMapIntensity: 1.25 }), new THREE.MeshStandardMaterial({ ...o, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 1.8 }), new THREE.MeshStandardMaterial({ ...o, roughness: 0.26, metalness: 0.04, envMapIntensity: 1.1 })]; }
  glow(c, mats) { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), gr = g.createRadialGradient(64, 64, 18, 64, 64, 64); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); mats.push(m); const p = new THREE.Mesh(new THREE.PlaneGeometry(52, 52), m); p.rotation.x = -Math.PI / 2; p.position.y = -1.27; return p; }
  solid(v, mats, to) { v.done().forEach((g, k) => { if (!g) return; const m = new THREE.Mesh(g, mats[k]); m.castShadow = k !== 2; m.receiveShadow = k !== 2; if (k === 2) m.renderOrder = 2; to.add(m); }); }
  addParts(v, q, to, mats, depth = 0) { for (const { o, v: pv } of v.parts) { const pg = new THREE.Group(), piv = o.pivot || (o.path ? o.path[0] : [0, 0, 0]); pg.position.set(...piv); pg.userData.o = o; let use = mats;
      if (o.fix !== undefined) { pg.rotation.y = o.fix; pg.rotation.z = o.fz || 0; } if (o.tilt) { pg.rotation.z = -0.75; }
      if (o.wave) { const pl = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)]; use = mats.map((m) => { const c = m.clone(); c.clippingPlanes = pl; return c; }); q.extra.push(...use); q.clips.push({ pl, span: o.span, cx: o.cx || 0 }); const T = 2 * Math.PI / o.wave, n = Math.max(1, Math.floor(2 * o.span / T)), one = new THREE.Group(); this.solid(pv, use, one); const two = one.clone(); two.position.x = -n * T; pg.add(one, two); o.T = T; } else this.solid(pv, mats, pg);
      to.add(pg); q.parts.push({ o, pg, piv }); this.addParts(pv, q, pg, mats, depth + 1); } }
  // 바닥에 쓰는 덱 번호
  number(n, mats) { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.font = "800 150px 'Pretendard Variable', Pretendard, 'Helvetica Neue', Arial, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n).padStart(2, '0'), 128, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); mats.push(m); const p = new THREE.Mesh(new THREE.PlaneGeometry(11, 6.9), m); p.rotation.x = -Math.PI / 2; p.position.set(-6.4, -1.12, 18); return p; }
  make(i) { const q = this.stations[i], it = this.items[i]; if (q.made) return; q.made = true; Solid.fine = this.mode === 'grid' ? 0.6 : 1; Solid.accent = it.ink || it.accent; q.turn = q.grow.rotation.y = turnOf(it.prop); const v = new Solid(i * 97 + 5); (P[it.prop] || P.blocks)(v); this.solid(v, q.mats, q.grow); this.addParts(v, q, q.grow, q.mats); q.tags = this.mode === 'path' ? bind(q.grow, TAG[it.prop] || [], q.turn) : []; }
  drop() { if (!this.root) return; this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry && o.geometry !== UNIT) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
  // items: [{prop, num, accent}], mode: 'grid' | 'path'
  build(items, mode, COLS = 6) {
    this.drop(); this.items = items;
    this.root = new THREE.Group(); this.scene.add(this.root); this.mode = mode; this.focus = -1;
    this.stations = items.map((it, i) => {
      const pos = mode === 'path' ? [Math.ceil(i / 2) * STEP, 0, Math.floor(i / 2) * STEP] : [((i % COLS) - (COLS - 1) / 2) * GRID, 0, (Math.floor(i / COLS) - (Math.ceil(items.length / COLS) - 1) / 2) * GRID];
      const g = new THREE.Group(); g.position.set(...pos);
      const mats = this.mats(); Solid.fine = 1; Solid.accent = it.accent; const base = new Solid(i + 11);
      const rr = (w, r) => { const p = [], h = w / 2 - r; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 8; k++) { const a = (a0 + k / 8) * Math.PI / 2; p.push([sx * h + r * Math.cos(a), sz * h + r * Math.sin(a)]); } return p; };
      base.ext(rr(26, 1.8), 0.56, 'F', { y: -0.28, flat: true }); base.ext(rr(26.5, 2), 0.2, 'A', { y: -0.66, flat: true }); base.ext(rr(22.5, 1.6), 0.46, '#14161a', { y: -0.98, flat: true }); g.add(this.glow(it.accent, mats)); // 얇은 판 + 둘레의 색 띠 + 안으로 들어간 받침
      if (mode === 'path') {
        g.add(this.number(it.num, mats));
        if (i < items.length - 1) { const ax = i % 2 === 0; for (let k = 15; k < STEP - 13; k += 3) ax ? base.b(k, -1.2, 0, 1.8, 0.4, 2.6, '#33383f') : base.b(0, -1.2, k, 2.6, 0.4, 1.8, '#33383f'); }
      }
      this.solid(base, mats, g); const grow = new THREE.Group(); grow.position.y = 0.04; g.add(grow); /* 바닥판 윗면과 같은 높이면 유리 바닥이 깜빡인다 */ this.root.add(g); return { g, grow, parts: [], clips: [], extra: [], mats, pos, lv: -1, made: false };
    });
    if (mode === 'path' && items.length > 1) { this.pulses = new THREE.InstancedMesh(UNIT, new THREE.MeshBasicMaterial({ color: items[0].accent }), 10); this.pulses.frustumCulled = false; this.root.add(this.pulses); } else this.pulses = null;
    const S = this.key.shadow.camera, R = mode === 'grid' ? 125 : 42; S.left = S.bottom = -R; S.right = S.top = R; S.near = 1; S.far = 420; S.updateProjectionMatrix();
    this.dirty = true;
  }
  // 화면에서 대상이 놓일 자리(fx, fy)와 쓸 수 있는 폭 비율(fw)
  setFrame(f) { this.frame = f; this.aim(); }
  fit(w, h) { const a = this.cam.userData.aspect || 1.6; return Math.max(h / this.frame.fh, w / (a * this.frame.fw)); }
  aim(snap) {
    if (!this.frame || !this.stations.length) return; const f = this.frame, G = this.goal; G.fx = f.fx; G.fy = f.fy;
    if (this.mode === 'grid') {
      const s = this.stations[this.focus];
      if (s) Object.assign(G, { x: s.pos[0], y: 6, z: s.pos[2], v: this.enter ? this.fit(34, 30) : this.fit(72, 60) });
      else Object.assign(G, { x: 0, y: 2, z: 0, v: this.fit(256, 172) });
    } else {
      const n = this.stations.length, s = clamp(this.stage, 0, n), at = (k) => { const a = this.stations[clamp(Math.floor(k), 0, n - 1)].pos, b = this.stations[clamp(Math.ceil(k), 0, n - 1)].pos, t = k - Math.floor(k); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
      const near = this.fit(42, 37), over = this.fit(n > 1 ? 112 : 50, n > 1 ? 104 : 46), k = smooth(clamp(s)), o = at(Math.min(1.5, n - 1)), d = at(Math.max(0, s - 1)), hop = n > 1 && s > 1 ? Math.sin(Math.PI * (s - Math.floor(s))) * 0.28 : 0;
      Object.assign(G, { x: o[0] + (d[0] - o[0]) * k, z: o[1] + (d[1] - o[1]) * k, y: 5, v: (over + (near - over) * k) * (1 + hop) });
    }
    if (snap) this.cur = { ...this.goal }; this.dirty = true;
  }
  setStage(s, snap) { this.stageGoal = s; if (snap || Math.abs(s - this.stage) > 3.5) this.stage = snap ? s : s - Math.sign(s - this.stage) * 1.2; this.aim(snap); this.dirty = true; }
  setFocus(i, enter = false) { if (i === this.focus && !enter) return; this.focus = i; this.enter = enter; this.aim(); }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.userData.aspect = w / h; this.aim(true); this.dirty = true; }
  // 이름표 k가 가리킬 화면 자리. 모형 표면에 붙여 둔 점이 있으면 그 조각을 따라간다
  spot(i, p, k) { const q = this.stations[i]; if (!q) return null; const t = q.tags?.[k], v = t ? t.at.clone().applyMatrix4(t.obj.matrixWorld) : q.grow.localToWorld(new THREE.Vector3(...p)); v.project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, q.lv]; }
  pick(px, py) { // 화면 좌표에서 격자 섬 찾기
    const v = new THREE.Vector3((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, 0.5).unproject(this.cam), d = v.clone().sub(this.cam.position).normalize(); const k = (3 - v.y) / d.y, x = v.x + d.x * k, z = v.z + d.z * k;
    return this.stations.findIndex((s) => Math.abs(s.pos[0] - x) < 15 && Math.abs(s.pos[2] - z) < 15);
  }
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const C = this.cur, G = this.goal, still = matchMedia('(prefers-reduced-motion: reduce)').matches, k = still ? 1 : 1 - Math.exp(-dt * 7); let mv = 0;
    if (Math.abs(this.stageGoal - this.stage) > 1e-4) { this.stage += (this.stageGoal - this.stage) * (still ? 1 : 1 - Math.exp(-dt * 10)); this.aim(); mv = 1; }
    for (const q in G) { const d = G[q] - C[q]; if (Math.abs(d) > 1e-3) { C[q] += d * k; mv = 1; } }
    if (Math.abs(this.yawGoal - this.yaw) > 1e-4) { this.yaw += (this.yawGoal - this.yaw) * k; mv = 1; }
    const idle = this.motion && !still; if (!mv && !this.dirty && !(idle && now - this.lastDraw > 32)) return; // 멈춰 있으면 초당 30번만
    if (idle) this.t += Math.min(0.06, (now - this.lastDraw) / 1000); this.lastDraw = now; this.dirty = false; this.draw();
  }
  draw() {
    const C = this.cur, a = this.cam.userData.aspect, w = C.v * a, cam = this.cam, t = this.t, s = this.stage;
    const D = C.v * 2.5, near = D * 0.25, k0 = near / D; cam.projectionMatrix.makePerspective(-C.fx * w * k0, (1 - C.fx) * w * k0, C.fy * C.v * k0, -(1 - C.fy) * C.v * k0, near, D * 5); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); // 원근: 보는 점이 화면의 (fx, fy)에 오게 비껴 찍는다
    const az = Math.PI / 4 + this.yaw + (this.mode === 'path' && this.motion ? Math.sin(t * 0.32) * 0.13 * smooth(clamp(s)) : 0); cam.position.set(C.x + D * 0.81 * Math.sin(az), C.y + D * 0.586, C.z + D * 0.81 * Math.cos(az)); cam.lookAt(C.x, C.y, C.z); cam.updateMatrixWorld();
    this.floor.position.x = Math.round(C.x / 3) * 3; this.floor.position.z = Math.round(C.z / 3) * 3;
    this.key.target.position.set(C.x, 0, C.z); this.key.position.set(C.x + 62, 165, C.z + 34);
    const ov = this.mode === 'path' ? 1 - smooth(clamp(s)) : 0;
    this.stations.forEach((q, i) => {
      let lv = this.mode === 'grid' ? (this.focus < 0 ? 0.92 : i === this.focus ? 1 : 0.34) : Math.max(smooth(1 - clamp((Math.abs(i + 1 - s) - 0.3) / 0.62)), ov * clamp(1 - (i - 3) * 0.28));
      if (q.lv < 0 || this.mode === 'path') q.lv = lv; else q.lv += (lv - q.lv) * 0.2;
      if (Math.abs(q.lv - lv) > 0.004) this.dirty = true;
      const b = 0.16 + 0.84 * q.lv; if (q.lv > 0.02 && !q.made) this.make(i); for (const m of q.mats) m.color.setScalar(b); for (const m of q.extra) m.color.setScalar(b); for (const { pl, span, cx } of q.clips) { const k = this.mode === 'grid' ? 1 : Math.max(0.001, q.lv); const nx = Math.cos(q.turn), nz = -Math.sin(q.turn), o = nx * q.pos[0] + nz * q.pos[2]; pl[0].normal.set(nx, 0, nz); pl[1].normal.set(-nx, 0, -nz); pl[0].constant = (span - cx) * k - o; pl[1].constant = (span + cx) * k + o; } q.grow.scale.setScalar(this.mode === 'grid' ? 1 : Math.max(0.001, q.lv)); q.grow.visible = this.mode === 'grid' || q.lv > 0.02;
      if (q.lv > 0.02) for (const { o, pg, piv } of q.parts) {
        const u = t * (o.speed || 1);
        if (o.wave) pg.position.x = piv[0] + (u / o.wave) % o.T; if (o.path) { const n = o.path.length - 1, f = (u % 1 + 1) % 1, j = Math.min(n - 1, Math.floor(f * n)), e = f * n - j, A = o.path[j], B = o.path[j + 1]; pg.position.set(A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e, A[2] + (B[2] - A[2]) * e); pg.scale.setScalar(Math.max(0.001, Math.min(1, f * 9, (1 - f) * 9))); } if (o.swingy) pg.rotation.y = Math.sin(u) * o.swingy; if (o.spin) pg.rotation[o.spin] = u; if (o.swing) pg.rotation.z = Math.sin(u) * o.swing;
        if (o.bob) pg.position.y = piv[1] + Math.sin(u) * o.bob * 0.5; if (o.slide) pg.position.x = piv[0] + Math.sin(u) * o.slide; if (o.stretch) pg.scale.x = 1 + Math.sin(u) * o.stretch; if (o.pulse) pg.scale.setScalar(1 + Math.sin(u * 2) * o.pulse * 0.5);
      }
    });
    if (this.pulses) { const M = new THREE.Matrix4(), n = this.stations.length; for (let i = 0; i < 10; i++) { const p = clamp(s - 2, 0, n) + ((i / 10 * 3 + t * 0.22) % 3), j = Math.floor(p), f = p - j, A = this.stations[j], B = this.stations[j + 1]; if (!A || !B || f < 0.3 || f > 0.7) M.makeScale(0, 0, 0); else { const e = 1.3 * Math.min(1, (f - 0.3) * 10, (0.7 - f) * 10); M.makeScale(e, e, e).setPosition(A.pos[0] + (B.pos[0] - A.pos[0]) * f, 0, A.pos[2] + (B.pos[2] - A.pos[2]) * f); } this.pulses.setMatrixAt(i, M); } this.pulses.instanceMatrix.needsUpdate = true; }
    this.r.render(this.scene, cam); this.onDraw?.();
  }
}
