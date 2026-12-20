// 다듬기 묶음 h: calculus, engineering-math, ml-math
import { K } from './props.js?v=6';
const { S, C, PI, sm } = K;
export default {
  helix: (v, base) => { base(); v.cyl(0, 0.3, 0, 7.6, 0.6, 'd'); v.tor(0, 0.62, 0, 6, 0.08, 'w'); },
  pca: (v, base) => { base(); v.panel(22, 15, -3.2, 0.4); v.rb(0, 0.2, 0, 22.4, 0.4, 8, 'd'); },
  svm: (v, base) => { base(); v.b(0, -0.02, 0, 22.6, 0.3, 19, 'd'); },
};
export const TAGS = {
};
