// 다듬기 묶음 e: robotics-manipulators, robot-autonomy, autonomous-driving
import { K } from './props.js?v=6';
import { pad, leg, trace, post, screw, pcb } from './finekit.js?v=6';
const { S, C, PI, sm } = K;
export default {
  traj: (v, base) => { base(); v.panel(22, 14.4, -1.4, 0.6); },
  checker: (v, base) => { base(); v.cyl(2, 2.2, 4.5, 0.9, 0.3, 'G', 'z'); v.rb(3.6, 4.3, 8, 2, 0.6, 1.6, 'k'); v.cyl(4.6, 4.2, 6.6, 0.4, 0.4, 'A'); [[-8, 2], [8, 2], [-8, 16], [8, 16]].forEach(([x, y]) => v.tube([[2, 2.2, 4.4], [x, y, -3.4]], 0.05, 'Y')); [-7, 7].forEach((x) => v.rb(x, 0.5, -5.4, 1, 1, 3.4, 'd')); },
  fusion: (v, base) => { base(); v.rb(0, 0.3, 0, 22, 0.6, 16, 'd'); v.cyl(-5.05, 3, -5, 1, 0.14, 'G', 'x'); v.tor(-8, 3.4, 5, 2.02, 0.12, 'k'); v.cyl(6.6, 0.8, 0, 1.6, 0.4, 'M'); v.tor(6.6, 7, 0, 3.6, 0.1, 'w'); v.cyl(-8, 0.8, -5, 0.6, 0.4, 'M'); v.cyl(-8, 0.75, 5, 1.2, 0.3, 'M'); },
  bells: (v, base) => { base(); v.panel(22, 15, -6.8, 0.4); },
};
export const TAGS = {
};
