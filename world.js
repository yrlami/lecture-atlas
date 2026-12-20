// 3D 장면: 섬(과목 또는 덱)을 놓고 카메라를 옮긴다.
import * as THREE from './vendor/three.module.min.js';
import { P, Vox, digits } from './props.js';

const PAL = { w: '#e8eaec', g: '#8d949c', d: '#454b53', k: '#1b1e22', W: '#f3d9bd', S: '#5bbcf0', B: '#2f7fc4', N: '#1f3f5f', O: '#f08a24', Y: '#f7dc4a', P: '#d99abf', T: '#2aa58a' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => t * t * (3 - 2 * t);
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const STEP = 46, GRID = 35;

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#0b0c0e');
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
    this.scene.add(new THREE.AmbientLight('#ffffff', 1.25));
    const key = new THREE.DirectionalLight('#ffffff', 2.3); key.position.set(0.35, 1, 0.75); this.scene.add(key);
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
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = -Math.PI / 2; m.position.y = -1.3; return m;
  }
  mesh(boxes, mat, accent) {
    const m = new THREE.InstancedMesh(UNIT, mat, boxes.length), M = new THREE.Matrix4(), c = new THREE.Color();
    boxes.forEach(([x, y, z, w, h, d, col], i) => { M.makeScale(w, h, d).setPosition(x, y, z); m.setMatrixAt(i, M); m.setColorAt(i, c.set(col === 'A' ? accent : PAL[col] || col)); });
    m.computeBoundingSphere(); return m;
  }
  // items: [{prop, num, accent}], mode: 'grid' | 'path'
  build(items, mode, COLS = 6) {
    if (this.root) { this.scene.remove(this.root); this.root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.material) o.material.dispose(); }); }
    this.root = new THREE.Group(); this.scene.add(this.root); this.mode = mode; this.focus = -1;
    this.stations = items.map((it, i) => {
      const pos = mode === 'path' ? [Math.ceil(i / 2) * STEP, 0, Math.floor(i / 2) * STEP] : [((i % COLS) - (COLS - 1) / 2) * GRID, 0, (Math.floor(i / COLS) - (Math.ceil(items.length / COLS) - 1) / 2) * GRID];
      const g = new THREE.Group(); g.position.set(...pos);
      const mat = new THREE.MeshLambertMaterial(), base = new Vox(i + 11);
      base.b(0, -1.2, 0, 26, 1.2, 26, '#24282d'); base.b(0, -1.2, 13.3, 26.6, 0.7, 0.7, 'A'); base.b(13.3, -1.2, 0, 0.7, 0.7, 26, 'A');
      if (mode === 'path') {
        const dv = new Vox(1); digits(dv, it.num, -8, 19.5, 1.5, 'w'); dv.boxes.forEach((b) => { b[1] -= 1.2; base.boxes.push(b); });
        if (i < items.length - 1) { const ax = i % 2 === 0; for (let k = 15; k < STEP - 13; k += 3) ax ? base.b(k, -1.2, 0, 1.8, 0.4, 2.6, '#33383f') : base.b(0, -1.2, k, 2.6, 0.4, 1.8, '#33383f'); }
        for (let k = 0; k < 9; k++) { const a = base.rnd() * 6.28, r = 21 + base.rnd() * 15, x = Math.round(r * Math.cos(a)), z = Math.round(r * Math.sin(a)); if (Math.abs(x) < 15 && Math.abs(z) < 15 || Math.abs(x) < 4 || Math.abs(z) < 4 || (x < 4 && x > -24 && z > 10)) continue; if (k < 5) { const h = 2 + base.rnd() * 2; base.b(x, -1.2, z, 0.8, 1.4, 0.8, 'd'); base.b(x, 0.2, z, 2.6, h, 2.6, '#1d5c63'); base.b(x, h, z, 1.6, 1.6, 1.6, '#2a7b80'); } else base.b(x, -1.2, z, 1.2, 1.2, 1.2, ['Y', 'S', 'A', 'w'][k % 4]); }
      }
      g.add(this.mesh(base.boxes, mat, it.accent));
      const v = new Vox(i * 97 + 5); (P[it.prop] || P.blocks)(v);
      const grow = new THREE.Group(); if (v.boxes.length) grow.add(this.mesh(v.boxes, mat, it.accent));
      const parts = v.parts.map(({ o, v: pv }) => { const pg = new THREE.Group(), piv = o.pivot || [0, 0, 0]; pg.position.set(...piv); pg.add(this.mesh(pv.boxes, mat, it.accent)); grow.add(pg); return { o, pg, piv }; });
      g.add(grow); this.root.add(g); return { g, grow, parts, mat, pos, lv: -1 };
    });
    if (mode === 'path' && items.length > 1) { this.pulses = new THREE.InstancedMesh(UNIT, new THREE.MeshBasicMaterial({ color: items[0].accent }), 10); this.pulses.frustumCulled = false; this.root.add(this.pulses); } else this.pulses = null;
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
      else Object.assign(G, { x: 0, y: 2, z: 0, v: this.fit(278, 186) });
    } else {
      const n = this.stations.length, s = clamp(this.stage, 0, n), at = (k) => { const a = this.stations[clamp(Math.floor(k), 0, n - 1)].pos, b = this.stations[clamp(Math.ceil(k), 0, n - 1)].pos, t = k - Math.floor(k); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; };
      const near = this.fit(42, 40), over = this.fit(n > 1 ? 112 : 50, n > 1 ? 104 : 46), k = smooth(clamp(s)), o = at(Math.min(1.5, n - 1)), d = at(Math.max(0, s - 1)), hop = n > 1 && s > 1 ? Math.sin(Math.PI * (s - Math.floor(s))) * 0.28 : 0;
      Object.assign(G, { x: o[0] + (d[0] - o[0]) * k, z: o[1] + (d[1] - o[1]) * k, y: 5, v: (over + (near - over) * k) * (1 + hop) });
    }
    if (snap) this.cur = { ...this.goal }; this.dirty = true;
  }
  setStage(s, snap) { this.stageGoal = s; if (snap || Math.abs(s - this.stage) > 3.5) this.stage = snap ? s : s - Math.sign(s - this.stage) * 1.2; this.aim(snap); this.dirty = true; }
  setFocus(i, enter = false) { if (i === this.focus && !enter) return; this.focus = i; this.enter = enter; this.aim(); }
  resize() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.userData.aspect = w / h; this.aim(true); this.dirty = true; }
  pick(px, py) { // 화면 좌표에서 격자 섬 찾기
    const v = new THREE.Vector3((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2, -1).unproject(this.cam), d = new THREE.Vector3(); this.cam.getWorldDirection(d); const k = (3 - v.y) / d.y, x = v.x + d.x * k, z = v.z + d.z * k;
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
    const C = this.cur, a = this.cam.userData.aspect, w = C.v * a, cam = this.cam, t = this.t;
    cam.left = -C.fx * w; cam.right = (1 - C.fx) * w; cam.top = C.fy * C.v; cam.bottom = -(1 - C.fy) * C.v;
    const az = Math.PI / 4 + this.yaw; cam.position.set(C.x + 300 * Math.sin(az), C.y + 235, C.z + 300 * Math.cos(az)); cam.lookAt(C.x, C.y, C.z); cam.updateProjectionMatrix();
    this.floor.position.x = Math.round(C.x / 3) * 3; this.floor.position.z = Math.round(C.z / 3) * 3;
    const s = this.stage, ov = this.mode === 'path' ? 1 - smooth(clamp(s)) : 0;
    this.stations.forEach((q, i) => {
      let lv = this.mode === 'grid' ? (this.focus < 0 ? 0.92 : i === this.focus ? 1 : 0.34) : Math.max(smooth(1 - clamp((Math.abs(i + 1 - s) - 0.3) / 0.62)), ov * clamp(1 - (i - 3) * 0.28));
      if (q.lv < 0 || this.mode === 'path') q.lv = lv; else q.lv += (lv - q.lv) * 0.2;
      if (Math.abs(q.lv - lv) > 0.004) this.dirty = true;
      const b = 0.16 + 0.84 * q.lv; q.mat.color.setScalar(b); q.grow.scale.y = this.mode === 'grid' ? 1 : 0.06 + 0.94 * q.lv; q.grow.visible = this.mode === 'grid' || q.lv > 0.01;
      if (q.lv > 0.5) for (const { o, pg, piv } of q.parts) {
        const u = t * (o.speed || 1);
        if (o.spin) pg.rotation[o.spin] = u; if (o.swing) pg.rotation.z = Math.sin(u) * o.swing;
        if (o.bob) pg.position.y = piv[1] + Math.sin(u) * o.bob * 0.5; if (o.slide) pg.position.x = piv[0] + Math.sin(u) * o.slide; if (o.pulse) pg.scale.setScalar(1 + Math.sin(u * 2) * o.pulse * 0.5);
      }
    });
    if (this.pulses) { const M = new THREE.Matrix4(), n = this.stations.length; for (let i = 0; i < 10; i++) { const p = clamp(s - 2, 0, n) + ((i / 10 * 3 + t * 0.22) % 3), j = Math.floor(p), f = p - j, A = this.stations[j], B = this.stations[j + 1]; if (!A || !B || f < 0.3 || f > 0.7) M.makeScale(0, 0, 0); else M.makeScale(1.3, 1.3, 1.3).setPosition(A.pos[0] + (B.pos[0] - A.pos[0]) * f, 0, A.pos[2] + (B.pos[2] - A.pos[2]) * f); this.pulses.setMatrixAt(i, M); } this.pulses.instanceMatrix.needsUpdate = true; }
    this.r.render(this.scene, cam);
  }
}
