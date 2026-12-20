// 다듬기 묶음 g: ai-agents, attention, edge-ai, ai-communication, llm-startup
import { K } from './props.js?v=6';
const { S, C, PI, sm } = K;
export default {
  attention: (v, base) => { base(); v.rb(0, 0.25, 5, 22.4, 0.5, 4.4, 'd'); v.rb(0, 11.78, -5, 22.4, 0.4, 4.4, 'd'); [-10.6, 10.6].forEach((x) => v.cyl(x, 5.8, -6.6, 0.3, 11.6, 'M')); },
  shrink: (v, base) => { base(); v.b(0, -0.02, 0.6, 23.4, 0.4, 12.4, 'd'); v.rb(-6, 10.03, 0, 6, 0.06, 6, 'N'); v.rb(3, 5.63, 1, 3.2, 0.06, 3.2, 'O'); v.rb(9, 2.83, 2, 1.4, 0.06, 1.4, 'w'); },
  robot: (v, base) => { base(); v.tor(0, 0.2, 0, 5.6, 0.16, 'A'); v.tor(0, 0.16, 0, 7.6, 0.08, 'S'); },
};
export const TAGS = {
};
