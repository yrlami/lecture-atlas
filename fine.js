// 묶음별 다듬기 파일(fine_a~j)을 기존 모형 위에 덧씌운다. 각 파일: export default { 모형이름: (v, base) => {…} }, export const TAGS = { 모형이름: [[이름표, x, y, z], …] }
// base() 를 부르면 원래 모형이 그려진다(부르지 않으면 새로 만든 모형만 남는다). 파일 하나가 깨져도 나머지는 그대로 쓴다.
export async function fine(P, TAG) { for (const k of 'abcdefghij') { try { const m = await import(`./fine_${k}.js?v=6`); for (const n in m.default) { const old = P[n], f = m.default[n]; if (!old) { console.warn('fine: 없는 모형', n); continue; } P[n] = (v) => f(v, () => old(v)); } Object.assign(TAG, m.TAGS || {}); } catch (e) { console.warn('fine_' + k, e.message); } } }
