// 다듬기 묶음 i: coding-test, python-computation, sensors-bigdata
import { K } from './props.js?v=6';
const { S, C, PI, sm } = K;
export default {
  sortbars: (v, base) => { base(); v.b(0, -0.02, 0, 22.4, 0.4, 6, 'd'); v.panel(22, 14, -3.2, 0.4); v.tube(sm((t) => [-1.3 + 7.5 * t, 7.4 + 4.5 * t + 3 * S(PI * t), 0], 0, 1, 24), 0.14, 'w'); },
  graph: (v, base) => { base(); v.rb(0, 0.3, 0.6, 22, 0.6, 15.4, 'd'); [[-8, 4, -4], [-3, 12, -2], [3, 6, 4], [8, 13, -3], [9, 4, 5], [-5, 4, 6]].forEach(([x, y, z]) => { v.tube([[x, 0.6, z], [x, y, z]], 0.1, 'g'); v.cyl(x, 0.66, z, 0.7, 0.12, 'M'); }); },
  coins: (v, base) => { base(); v.b(0, -0.02, 0, 19, 0.4, 10.4, 'd'); },
  lists: (v, base) => { base(); [0, 1, 2].forEach((r) => v.rb(-8 + (6 - r) * 1.35, 0.8 + r * 4.6, -r * 2, (7 - r) * 2.7 + 0.4, 0.36, 3.6, 'd')); v.rb(-9.8, 6.2, -2, 0.4, 12.4, 8, 'd'); },
  bell: (v, base) => { base(); v.panel(22, 14.4, -3.4, 0.4); v.b(0, -0.02, 0, 23, 0.3, 8.4, 'd'); },
  thermo: (v, base) => { base(); v.cyl(0, 0.3, 0, 4.4, 0.6, 'd'); v.tor(0, 0.62, 0, 3.6, 0.08, 'w'); },
};
export const TAGS = {
};
