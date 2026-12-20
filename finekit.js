// 다듬기 파일들이 같이 쓰는 작은 부품: 기판 나사, 납땜 패드, 다리, 구리 배선, 단자 기둥
export const pad = (v, x, z, y = 1.06, r = 0.55) => v.cyl(x, y, z, r, 0.12, 'U');
export const leg = (v, x, z, y0, y1) => { v.cyl(x, (y0 + y1) / 2, z, 0.22, y1 - y0, 'M'); return pad(v, x, z, y0 + 0.06); };
export const trace = (v, pts, y = 1.08, c = 'U') => v.tube(pts.map(([x, z]) => [x, y, z]), 0.14, c);
export const post = (v, x, z, c = 'U', y = 1) => { v.cyl(x, y + 1, z, 0.42, 2, c); v.sph(x, y + 2.2, z, 0.62, c); return pad(v, x, z, y + 0.06, 0.8); };
export const screw = (v, x, y, z, r = 0.5, ax = 'y') => { v.cyl(x, y, z, r, 0.2, 'M', ax); return ax === 'y' ? v.rb(x, y + 0.11, z, r * 1.4, 0.05, 0.13, 'k') : v.rb(x, y, z + 0.11, r * 1.4, 0.13, 0.05, 'k'); };
export const pcb = (v, w = 20, d = 16, top = 1) => { for (const a of [-1, 1]) for (const b of [-1, 1]) screw(v, a * (w / 2 - 1.1), top + 0.08, b * (d / 2 - 1.1)); return v; };
