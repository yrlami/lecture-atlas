// extra1~3의 모형을 props(모형·배정)와 notes(설명·이름표)에 끼워 넣는다
import { P, MAP, FACE } from './props.js?v=3';
import { SAY, TAG } from './notes.js?v=3';
import A from './extra1.js?v=3'; import B from './extra2.js?v=3'; import C from './extra3.js?v=3';
export const X = { ...A, ...B, ...C };
for (const k in X) { const [face, say, tag, f] = X[k], [c, n] = k.split('/'); P[k] = f; MAP[c][n - 1] = k; SAY[c][n - 1] = say; TAG[k] = tag; if (face) FACE.push(k); }
