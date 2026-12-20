import { MAP } from './props.js?v=6';
import { SAY, TAG } from './notes.js?v=6';
import './extra.js?v=6';
import { PDF_BASE, PRIVATE } from './config.js?v=6';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ACC = { circuit: '#f7dc4a', semi: '#5bbcf0', control: '#f08a24', ai: '#e08fc0', math: '#4d9bff', code: '#2fc7a4', psy: '#b7a6f5' };
const INK = { circuit: '#f08a24', semi: '#f08a24', math: '#f08a24' }; // 과목색이 모형의 노랑·파랑과 겹치는 분야는 모형 강조색을 주황으로
const HERO = { 'electronic-circuits': 'opamp', 'signals-systems': 'harm', electromagnetics: 'emwave', microwave: 'dish', 'power-electronics': 'transformer', 'semiconductor-devices': 'finfet', 'semiconductor-processes': 'litho', 'ai-semiconductor': 'hbm', 'feedback-control': 'loop', 'optimal-control': 'rocket', robotics: 'gimbal', 'robotics-manipulators': 'arm', 'robot-autonomy': 'rover', 'autonomous-driving': 'car', 'deep-rl': 'maze', diffusion: 'noiseimg', 'ai-agents': 'robot', attention: 'attention', 'edge-ai': 'watch', 'ai-communication': 'satellite', 'llm-startup': 'chat', calculus: 'saddle', 'engineering-math': 'ripple', 'ml-math': 'gmm', 'coding-test': 'terminal', 'python-computation': 'snake', 'sensors-bigdata': 'gauge', psychology: 'brain', persuasion: 'mega', 'social-psychology': 'table' };
const pad = (n) => String(n).padStart(2, '0'), num = (n) => n.toLocaleString('ko-KR');
const isEn = (s) => !/[가-힣]/.test(s), lang = (s) => (isEn(s) ? ' lang="en"' : '');
const wide = matchMedia('(min-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const main = $('#main'), rail = $('#rail'), toc = $('#toc'), steps = $('#steps');
let DATA, world = null, view = null, tops = [], active = -1, route = '';

const pdf = (c, d) => `${PDF_BASE}${c.id}/${d.asset}`;
const sum = (c) => c.decks.reduce((a, d) => a + d.pages, 0);

// ── 과목 선택 ───────────────────────────────
function home() {
  document.title = '강의노트 아틀라스'; document.body.dataset.view = 'home'; $('#tags').innerHTML = ''; tagKey = ''; tagEls = []; document.documentElement.style.removeProperty('--a');
  rail.hidden = steps.hidden = true; $('#toc-open').hidden = true;
  const all = DATA.courses, decks = all.reduce((a, c) => a + c.decks.length, 0), pages = all.reduce((a, c) => a + sum(c), 0);
  main.innerHTML = `<div class="pick"><h1>어떤 과목을 볼까요?</h1>
    <p class="lead">과목을 누르면 덱이 하나씩 펼쳐집니다.</p>
    <dl class="stats"><div><dt>과목</dt><dd>${all.length}</dd></div><div><dt>덱</dt><dd>${num(decks)}</dd></div><div><dt>쪽</dt><dd>${num(pages)}</dd></div></dl>
    <div class="find"><label for="q"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span class="vh">덱 찾기</span></label><input id="q" type="search" placeholder="덱 찾기: 칼만, MOSFET, attention" autocomplete="off" spellcheck="false"><kbd aria-hidden="true">/</kbd></div>
    <div id="list">${DATA.areas.map((a) => `<section class="area" style="--a:${ACC[a.id]}"><h2>${a.name}<small>${all.filter((c) => c.area === a.id).length}과목</small></h2><ul>${all.filter((c) => c.area === a.id).map((c) => `<li><a class="course" href="#/${c.id}" data-i="${all.indexOf(c)}"><span>${c.ko}</span><small>${c.decks.length}덱</small></a></li>`).join('')}</ul></section>`).join('')}</div>
    <div id="hits" hidden></div></div>
    <p id="cap" aria-live="polite"></p>`;
  const cap = $('#cap'), show = (i) => { if (world) world.setFocus(i); $$('.course').forEach((a) => a.classList.toggle('on', +a.dataset.i === i)); const c = all[i]; cap.innerHTML = c ? `<b style="color:${ACC[c.area]}">${esc(c.ko)}</b><span lang="en">${esc(c.en)}</span><span>${esc(c.blurb)}</span>` : ''; };
  view = { kind: 'home', show };
  if (world) { world.build(all.map((c) => ({ prop: HERO[c.id], accent: ACC[c.area], ink: INK[c.area] })), 'grid'); frame(); world.yawGoal = 0; world.aim(true); }
  const list = $('#list');
  if (wide.matches) { list.addEventListener('pointerover', (e) => { const a = e.target.closest('.course'); if (a) show(+a.dataset.i); }); list.addEventListener('pointerleave', () => show(-1)); }
  list.addEventListener('focusin', (e) => { const a = e.target.closest('.course'); if (a) show(+a.dataset.i); });
  $('#q').addEventListener('input', (e) => search(e.target.value));
  onScroll();
}
// 영어 덱도 한국어로 찾을 수 있게
const ALIAS = { 칼만: 'kalman', 트랜지스터: 'transistor', 다이오드: 'diode', 증폭기: 'amplifier', 연산증폭기: 'operational amplifier', 푸리에: 'fourier', 라플라스: 'laplace', 변환: 'transform', 컨버터: 'converter', 인버터: 'inverter', 정류기: 'rectif', 변압기: 'transformer', 전송선: 'transmission line', 도파관: 'waveguide', 안테나: 'antenna', 필터: 'filter', 공진: 'reson', 임피던스: 'impedance', 맥스웰: 'maxwell', 자기: 'magnet', 정전기: 'electrostatic', 전하: 'charge', 접합: 'junction', 공핍: 'depletion', 밴드: 'band', 양자: 'quantum', 결정: 'crystal', 피드백: 'feedback', 되먹임: 'feedback', 안정도: 'stability', 안정성: 'stability', 근궤적: 'root locus', 나이퀴스트: 'nyquist', 보드: 'bode', 상태공간: 'state space', 최적화: 'optimiz', 최적제어: 'optimal control', 동적계획법: 'dynamic programming', 기구학: 'kinematic', 역기구학: 'inverse kinematic', 동역학: 'dynamic', 자코비안: 'jacobian', 궤적: 'trajector', 경로: 'path', 위치추정: 'localization', 카메라: 'camera', 센서: 'sensor', 강화학습: 'reinforcement', 모방학습: 'imitation', 정책: 'policy', 확산: 'diffusion', 어텐션: 'attention', 트랜스포머: 'transformer', 에이전트: 'agent', 검색: 'retrieval', 평가: 'evaluation', 미분: 'derivative', 적분: 'integra', 극한: 'limit', 급수: 'series', 벡터: 'vector', 행렬: 'matri', 고유값: 'eigenvalue', 확률: 'probability', 통계: 'statistic', 가우시안: 'gaussian', 정규분포: 'gaussian', 회귀: 'regression', 주성분: 'principal component', 군집: 'cluster', 미분방정식: 'differential equation', 편미분: 'partial d', 복소: 'complex', 몬테카를로: 'monte carlo', 베이즈: 'bayes', 신경망: 'neural', 발진기: 'oscillator', 잡음: 'noise', 샘플링: 'sampling', 디지털: 'digital', 로봇: 'robot', 제어: 'control' };
function search(raw) {
  const q = raw.trim().toLowerCase(), box = $('#hits'), list = $('#list'); list.hidden = !!q; box.hidden = !q; if (!q) return;
  const words = q.split(/\s+/), res = [];
  for (const c of DATA.courses) for (const d of c.decks) { const t = d.title.toLowerCase(), all = `${t} ${c.ko} ${c.en} ${d.topics.join(' ')} ${d.sections.map((s) => s[1]).join(' ')}`.toLowerCase(); const has = (x) => words.every((w) => x.includes(w) || (ALIAS[w] && x.includes(ALIAS[w]))); if (has(all)) { const s = d.sections.find((x) => has(x[1].toLowerCase())); res.push({ c, d, s, k: has(t) ? 0 : s ? 1 : 2 }); } }
  res.sort((a, b) => a.k - b.k);
  box.innerHTML = res.length ? `<p class="count" role="status">덱 ${res.length}개${res.length > 60 ? ' 중 60개' : ''}</p><ul>${res.slice(0, 60).map(({ c, d, s }) => `<li><a class="hit" style="--a:${ACC[c.area]}" href="#/${c.id}/${d.n}"><small>${esc(c.ko)} ${pad(d.n)}</small><span${lang(d.title)}>${esc(d.title)}</span>${s ? `<em${lang(s[1])}>${s[0]} ${esc(s[1])}, ${s[2]}쪽</em>` : ''}</a></li>`).join('')}</ul>` : `<p class="count" role="status">‘${esc(raw.trim())}’에 맞는 덱이 없습니다. 다른 말이나 영어 이름으로 찾아보세요.</p>`;
}

// ── 과목 하나 ───────────────────────────────
function course(c) {
  document.title = `${c.ko} · 강의노트 아틀라스`; document.body.dataset.view = 'course'; document.documentElement.style.setProperty('--a', ACC[c.area]);
  const n = c.decks.length, items = `<a class="back" href="#/">← 과목 선택</a><p class="name"><a href="#/${c.id}">${esc(c.ko)}</a></p><ol>${c.decks.map((d) => `<li><a href="#/${c.id}/${d.n}" data-n="${d.n}"><i>${pad(d.n)}</i><span${lang(d.title)}>${esc(d.title)}</span></a></li>`).join('')}</ol>`;
  rail.innerHTML = items; toc.innerHTML = `<form method="dialog"><button>닫기</button></form>${items}`; rail.hidden = steps.hidden = false; $('#toc-open').hidden = false;
  const nx = DATA.courses[(DATA.courses.indexOf(c) + 1) % DATA.courses.length];
  main.innerHTML = `<section class="stop" data-n="0"><div class="hold"><article class="panel intro"><h1>${esc(c.ko)}</h1><p class="en" lang="en">${esc(c.en)}</p><p class="lead">${esc(c.blurb)}</p><p class="meta">${n}덱, ${num(sum(c))}쪽</p><p><a class="go" href="#/${c.id}/1">${n > 1 ? '첫 덱부터 보기' : '덱 보기'} ↓</a></p>${PRIVATE ? '<p class="note">PDF는 비공개 저장소에 있어 GitHub에 로그인한 브라우저에서 받을 수 있습니다.</p>' : ''}</article></div></section>` +
    c.decks.map((d) => `<section class="stop" data-n="${d.n}" aria-label="${d.n}덱"><div class="hold"><article class="panel"><p class="no"><b>${pad(d.n)}</b> / ${pad(n)}</p><h2${lang(d.title)}>${esc(d.title)}</h2><p class="say">${esc(SAY[c.id][d.n - 1])}</p><p class="topics"${lang(d.topics.join(''))}>${d.topics.map((t) => `<span>${esc(t)}</span>`).join('')}</p>
      <p class="act"><a class="dl" href="${pdf(c, d)}" download aria-label="${esc(d.title)} PDF 받기, ${d.pages}쪽, ${d.mb}메가바이트"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 3v10m0 0l-4-4m4 4l4-4M4 16.5h12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>PDF 받기</a><span>${d.pages}쪽 · ${d.mb} MB</span></p>
      <details><summary>목차와 배우는 내용</summary><table><caption class="vh">절 목차</caption><tbody>${d.sections.map((s) => `<tr><th scope="row">${esc(s[0])}</th><td${lang(s[1])}>${esc(s[1])}</td><td>${s[2]}쪽</td></tr>`).join('')}</tbody></table><h3>배우는 내용</h3><ul class="goals"${lang(d.goals.join(''))}>${d.goals.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></details>
      ${d.n === n ? `<p class="end"><a href="#/">다른 과목 고르기</a><a href="#/${nx.id}">다음 과목: ${esc(nx.ko)}</a></p>` : ''}</article></div></section>`).join('');
  view = { kind: 'course', c }; active = -1;
  if (world) { world.build(c.decks.map((d, i) => ({ prop: MAP[c.id][i], num: d.n, accent: ACC[c.area], ink: INK[c.area] })), 'path'); frame(); world.yawGoal = 0; world.setStage(0, true); }
  measure();
}
function measure() { tops = $$('.stop').map((s) => [s.offsetTop, s.offsetHeight]); }
function stageAt(y) { let i = 0; while (i < tops.length - 1 && y >= tops[i + 1][0]) i++; const t = (y - tops[i][0]) / tops[i][1]; if (i === tops.length - 1) return i; const u = Math.min(1, Math.max(0, (t - 0.28) / 0.66)); return i + u * u * (3 - 2 * u); }
function goTo(n, how) { const t = tops[n]; if (t) scrollTo({ top: t[0] + (n ? 2 : 0), behavior: how || (calm.matches || Math.abs(n - active) > 3 ? 'instant' : 'smooth') }); }
function onScroll() {
  if (view?.kind !== 'course') { if (view && !wide.matches && world && $('#list') && !$('#list').hidden) { const line = innerHeight * 0.62; let best = -1, bd = 1e9; $$('.course').forEach((a) => { const r = a.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - line); if (d < bd) { bd = d; best = +a.dataset.i; } }); if (best >= 0) view.show(best); } return; }
  const s = stageAt(scrollY), i = Math.round(s); if (world) world.setStage(s); $('#prog').style.transform = `scaleX(${(s / Math.max(1, tops.length - 1)).toFixed(4)})`;
  $$('.stop').forEach((el, k) => { const o = Math.max(0, 1 - Math.abs(k - s) * 2.4); el.firstElementChild.style.opacity = o; el.classList.toggle('live', o > 0.4); });
  if (i !== active) { active = i; [rail, toc].forEach((r) => $$('[data-n]', r).forEach((a) => { const on = +a.dataset.n === i; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on && r === rail) a.scrollIntoView({ block: 'nearest' }); }));
    $('#prev').disabled = i === 0; $('#next').disabled = i === tops.length - 1; const h = `#/${view.c.id}${i ? '/' + i : ''}`; if (location.hash !== h) { history.replaceState(null, '', h); route = h; } }
}
// 모형 부품의 이름표: 3D 점을 따라다니며 서로 겹치지 않게 위로 비켜 선다
const tags = $('#tags'); let tagKey = '', tagEls = [];
function drawTags() {
  const i = view?.kind === 'course' ? active - 1 : -1, key = i < 0 ? '' : `${view.c.id}/${i}`;
  if (key !== tagKey) { tagKey = key; const L = key ? TAG[MAP[view.c.id][i]] || [] : []; tags.innerHTML = L.map(([t]) => `<span><b>${esc(t)}</b><i></i></span>`).join(''); tagEls = [...tags.children].map((el, k) => ({ el, p: L[k].slice(1), w: el.firstChild.offsetWidth, h: el.firstChild.offsetHeight })); }
  if (!tagEls.length) return; let lv = 0; for (const [k, t] of tagEls.entries()) { const s = world.spot(i, t.p, k); [t.x, t.y] = s; lv = s[2]; }
  tags.style.opacity = Math.max(0, (lv - 0.86) / 0.14); if (lv < 0.86) return;
  const w = wide.matches, lo = w ? scene.l : 8, hi = w ? scene.r : innerWidth - 8, done = [];
  for (const t of [...tagEls].sort((a, b) => b.y - a.y)) { const x = Math.min(hi - t.w, Math.max(lo, t.x - t.w / 2)); let y = t.y - 18 - t.h; for (let g = 0; g < 12; g++) { const c = done.find((d) => x < d.x + d.w + 6 && d.x < x + t.w + 6 && y < d.y + d.h + 4 && d.y < y + t.h + 4); if (!c) break; y = c.y - t.h - 5; } y = Math.max(w ? 76 : 64, y); done.push({ x, y, w: t.w, h: t.h }); t.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const n = t.el.lastChild; n.style.left = `${Math.min(t.w - 2, Math.max(1, t.x - x)).toFixed(1)}px`; n.style.height = `${Math.max(0, t.y - y - t.h).toFixed(1)}px`; }
}
const scene = { l: 0, r: 0 };
function frame() {
  const w = wide.matches, isHome = document.body.dataset.view === 'home', W = innerWidth, H = innerHeight, css = document.documentElement.style;
  if (!isHome && w) { // 왼쪽 목록과 오른쪽 글 사이의 빈 자리에만 장면을 놓는다
    const l = rail.getBoundingClientRect().right + 16, r = ($('.panel')?.getBoundingClientRect().left ?? W * 0.68) - 16, fw = (r - l) / W; css.setProperty('--l', `${l}px`); css.setProperty('--r', `${r}px`); scene.l = l; scene.r = r;
    world?.setFrame({ fx: (l + r) / 2 / W + (1.4 / 48) * fw, fy: 0.53, fw, fh: 0.8 }); return;
  }
  if (!world) return;
  world.setFrame(isHome ? (w ? { fx: 0.735, fy: 0.5, fw: 0.5, fh: 0.86 } : { fx: 0.5, fy: 0.2, fw: 0.9, fh: 0.3 }) : { fx: 0.53, fy: 0.29, fw: 0.94, fh: 0.36 });
}

// ── 주소 ───────────────────────────────────
function go() {
  const h = location.hash || '#/'; const [, id, n] = h.split('/'), c = DATA.courses.find((x) => x.id === id); toc.open && toc.close();
  if (c && view?.kind === 'course' && view.c === c) { route = h; goTo(Math.min(+n || 0, c.decks.length)); return; }
  const from = view?.kind, swap = () => { if (c) { course(c); goTo(Math.min(+n || 0, c.decks.length), 'instant'); if (world) { world.setStage(+n || 0, true); } onScroll(); } else { home(); scrollTo(0, 0); } route = h; document.body.classList.remove('swap'); if (from) main.focus({ preventScroll: true }); };
  if (!from || calm.matches) return swap();
  if (c && from === 'home' && world && wide.matches) { world.setFocus(DATA.courses.indexOf(c), true); setTimeout(() => document.body.classList.add('swap'), 320); setTimeout(swap, 560); } else { document.body.classList.add('swap'); setTimeout(swap, 240); }
}

// ── 시작 ───────────────────────────────────
async function start() {
  history.scrollRestoration = 'manual';
  try { const r = await fetch('data/courses.json'); if (!r.ok) throw new Error(r.status); DATA = await r.json(); } catch { main.innerHTML = '<p class="loading" role="alert">과목 목록을 불러오지 못했습니다. 새로고침해 주세요.</p>'; return; }
  try { const { World } = await import('./world.js?v=6'); world = new World($('#scene')); world.onDraw = drawTags; } catch (e) { console.warn('3D 장면 없이 엽니다:', e.message); document.body.classList.add('flat'); $('#motion').hidden = true; }
  addEventListener('hashchange', () => { if (location.hash !== route) go(); }); go();
  let raf = 0; addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; onScroll(); }); }, { passive: true });
  addEventListener('resize', () => { const keep = active; frame(); if (view.kind === 'course') { measure(); goTo(keep, 'instant'); } onScroll(); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#/"]'); if (a && a.getAttribute('href') === location.hash && view.kind === 'course') { e.preventDefault(); toc.open && toc.close(); goTo(+location.hash.split('/')[2] || 0); } });
  $('#prev').onclick = () => goTo(active - 1); $('#next').onclick = () => goTo(active + 1);
  $('#toc-open').onclick = () => toc.showModal(); toc.addEventListener('click', (e) => { if (e.target === toc) toc.close(); });
  addEventListener('keydown', (e) => { if (e.key === '/' && view?.kind === 'home' && !e.target.closest('input')) { e.preventDefault(); $('#q').focus(); } });
  $('.skip').onclick = (e) => { e.preventDefault(); main.focus(); };
  const mo = $('#motion'); if (calm.matches) mo.hidden = true; mo.onclick = () => { world.motion = !world.motion; mo.setAttribute('aria-pressed', !world.motion); mo.textContent = world.motion ? '움직임 멈추기' : '움직임 켜기'; world.dirty = true; };
  // 마우스로 장면 돌리기 + 섬 눌러 들어가기
  let drag = null; const free = (e) => world && e.pointerType === 'mouse' && !e.target.closest('a,button,input,label,summary,details,nav,dialog,.panel,.pick,header');
  addEventListener('pointerdown', (e) => { if (free(e) && e.button === 0) { drag = [e.clientX, world.yawGoal, 0]; } });
  addEventListener('selectstart', (e) => { if (drag) e.preventDefault(); }); // 장면을 끌 때 옆 글자가 선택되지 않게
  addEventListener('pointermove', (e) => { if (drag) { const d = e.clientX - drag[0]; drag[2] = Math.max(drag[2], Math.abs(d)); world.yawGoal = Math.max(-0.75, Math.min(0.75, drag[1] - d * 0.004)); } else if (free(e) && view.kind === 'home') { const i = world.focus >= 0 && world.picked ? -2 : world.pick(e.clientX, e.clientY); if (i !== -2) document.body.style.cursor = i >= 0 ? 'pointer' : ''; const c = DATA.courses[i]; if (c) $$('.course').forEach((a) => a.classList.toggle('on', +a.dataset.i === i)); } });
  addEventListener('pointerup', (e) => { if (drag && drag[2] < 5 && view.kind === 'home' && free(e)) { const c = DATA.courses[world.pick(e.clientX, e.clientY)]; if (c) { document.body.style.cursor = ''; location.hash = `#/${c.id}`; } } drag = null; });
  window.__atlas = { get world() { return world; }, get active() { return active; } };
}
start();
