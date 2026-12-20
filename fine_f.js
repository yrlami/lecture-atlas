// 다듬기 묶음 f: deep-rl, diffusion
import { K } from './props.js?v=6';
const { S, C, PI, sm } = K;
export default {
  bars: (v, base) => { base(); v.b(0, -0.02, 0, 22.4, 0.4, 7, 'd'); v.panel(22, 13, -3.6, 0.4); v.sph(-3.8, 11.9, 0, 0.7, 'w'); },
  stairs: (v, base) => { base(); for (let i = 0; i < 6; i++) v.rb(-9 + i * 3.6, 2.03 + i * 2, 4.4, 3.3, 0.06, 0.5, 'w'); v.sph(-1.8, 6.9, 0, 0.9, 'w'); v.arr([-1.8, 8.6, 0], [1.4, 10.6, 0], 'w', 0.16); },
  flow: (v, base) => { base(); v.rb(0, 0.3, 0, 22, 0.6, 8, 'd'); v.cyl(-9.6, 3.7, 0, 0.25, 6.2, 'M'); v.cyl(-9.6, 0.75, 0, 1.2, 0.3, 'M'); },
  straight: (v, base) => { base(); v.rb(0, 0.3, 0, 22, 0.6, 16, 'd'); for (let k = 0; k < 7; k++) v.cyl(-9, (3 + (k * 5) % 13) / 2, -6 + k * 2, 0.08, 2.2 + (k * 5) % 13, 'g'); },
  latent: (v, base) => { base(); v.rb(0, 0.3, 0, 23, 0.6, 14.4, 'd'); v.cyl(0, 3.5, 0, 0.3, 5.8, 'M'); },
  unet: (v, base) => { base(); v.rb(0, 0.25, 0, 21.4, 0.44, 9, 'd'); },
};
export const TAGS = {
};
