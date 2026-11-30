/* app.js — 화면 구성 · 라우팅 · 퀴즈 엔진 · 오답노트 · 검색 · 진도 저장
   데이터는 window.ISEC.chapters(기본서)와 window.ISEC.modules(우선순위 학습)에서 읽어요.
   기출(①)을 붙일 때는 같은 문항 형식 { q, box?, code?, o:[4개], a, e, t? }으로 새 묶음을 만들면 퀴즈 엔진을 그대로 쓸 수 있어요. */
{
'use strict';
const A = window.ISEC;
const esc = A.esc;
const CH = A.chapters, MD = A.modules;
const $ = (s, el) => (el || document).querySelector(s);
const main = $('#main');
const CIRC = ['①', '②', '③', '④', '⑤'];

/* ── 문항 색인 ── */
const SETS = {};
CH.forEach(c => { SETS[c.id] = { id: c.id, title: c.no + '장 ' + c.title, src: c.no + '장', quiz: c.quiz, back: c.id }; });
MD.forEach(m => { SETS[m.id] = { id: m.id, title: m.no + ' ' + m.title, src: m.no + ' ' + m.short, quiz: m.quiz, back: 'study-' + m.id }; });
const QIDX = {};
Object.values(SETS).forEach(s => s.quiz.forEach((q, i) => { QIDX[s.id + '_' + i] = { q, set: s.id }; }));
const QN = Object.keys(QIDX).length;
const CHQ = CH.reduce((a, c) => a + c.quiz.length, 0);
const SECN = CH.reduce((a, c) => a + c.sections.length, 0);

/* ── 진도 저장: 이 브라우저(localStorage) + 가능하면 계정(기기 간 동기화) ── */
const KEY = 'isec9-study-v1';
const S = { read: {}, best: {}, wrong: {}, done: {}, ans: 0, ok: 0, hide: false, last: '', t: 0 };
function loadLocal() {
  try { const r = localStorage.getItem(KEY); if (r) { const o = JSON.parse(r); if (o && typeof o === 'object') Object.assign(S, o); } } catch (e) { /* 저장소를 쓸 수 없는 환경 */ }
}
function saveLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 무시 */ } }
function save() { S.t = Date.now(); saveLocal(); Cloud.queue(); refreshNav(); }

const Cloud = {
  ref: null, busy: false, again: false, timer: 0, on: false,
  async init() {
    if (!window.claude || typeof window.claude.use !== 'function') return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      const ref = db.doc('data/users/' + id + '/progress');
      const snap = await Promise.race([ref.get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000))]);
      this.ref = ref; this.on = true;
      const rs = snap && snap.exists && snap.data() ? snap.data().s : null;
      if (rs && (rs.t || 0) > (S.t || 0)) { Object.assign(S, JSON.parse(JSON.stringify(rs))); saveLocal(); applyHide(); softRefresh(); }
      else if (!rs || (S.t || 0) > (rs.t || 0)) this.queue();
    } catch (e) { this.ref = null; this.on = false; }
    syncLabel();
  },
  queue() { if (!this.ref) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 1500); },
  async flush() {
    if (!this.ref) return;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    try { await this.ref.set({ s: JSON.parse(JSON.stringify(S)) }); }
    catch (e) {
      const c = e && e.code;
      if (c === 'unavailable') setTimeout(() => this.queue(), 4000);
      else { this.ref = null; this.on = false; syncLabel(); }
    }
    this.busy = false;
    if (this.again) { this.again = false; this.flush(); }
  }
};
function syncLabel() {
  const el = $('#sync');
  if (el) el.textContent = Cloud.on ? '진도는 계정에 저장되어 다른 기기에서도 이어져요.' : '진도는 이 브라우저에 저장돼요.';
}

/* ── 공통 도우미 ── */
const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const rich = h => h.split(/(<pre[\s\S]*?<\/pre>)/).map((seg, i) => i % 2 ? seg : seg.replace(/\[\[([\s\S]+?)\]\]/g, '<mark class="k">$1</mark>')).join('');
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const bar = p => '<span class="bar" aria-hidden="true"><span style="width:' + Math.max(0, Math.min(100, p)) + '%"></span></span>';
const modDone = m => !!(S.read[m.id] || (S.best[m.id] && S.best[m.id].p >= 60) || (m.missions && m.missions.every(x => S.done[x.id])));
const wrongCount = () => Object.keys(S.wrong).filter(id => QIDX[id]).length;
function applyHide() { document.body.classList.toggle('hide-k', !!S.hide); }
let toastTimer = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ── 라우팅 (#home, #book, #ch1, #study, #study-pairs, #quiz-ch1, #wrong, #exam, #search) ── */
const state = { view: '', arg: '', hash: '', q: '', quiz: null, restored: false, scrollTo: null, openMission: null, missionsAll: false };
let term = null;
const MS = {};
function parse(h) {
  if (/^ch\d+$/.test(h) && SETS[h]) return ['chapter', h];
  if (h.startsWith('study-') && MD.some(m => m.id === h.slice(6))) return ['module', h.slice(6)];
  if (h.startsWith('quiz-')) return ['quiz', h.slice(5)];
  if (['home', 'book', 'study', 'wrong', 'exam', 'search'].includes(h)) return [h, ''];
  return ['home', ''];
}
function route() {
  const h = decodeURIComponent((location.hash || '').slice(1)) || 'home';
  const [v, arg] = parse(h);
  state.view = v; state.arg = arg; state.hash = h;
  closeMenu();
  render(true);
}
function render(fresh) {
  if (state.view !== 'module' || state.arg !== 'linux') term = null;
  const v = state.view;
  if (v === 'chapter') viewChapter(state.arg);
  else if (v === 'module') viewModule(state.arg);
  else if (v === 'quiz') viewQuiz(state.arg, fresh);
  else if (v === 'book') viewBook();
  else if (v === 'study') viewStudy();
  else if (v === 'wrong') viewWrong();
  else if (v === 'exam') viewExam();
  else if (v === 'search') viewSearch();
  else viewHome();
  refreshNav();
  if (fresh) {
    if (state.scrollTo) {
      const el = document.getElementById(state.scrollTo);
      state.scrollTo = null;
      if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
    } else window.scrollTo(0, 0);
  }
}
function softRefresh() {
  refreshNav();
  if (['home', 'book', 'study', 'wrong', 'exam', 'chapter'].includes(state.view)) render(false);
}
function go(hash, scrollTo) {
  state.scrollTo = scrollTo || null;
  if ((location.hash || '').slice(1) === hash) { route(); } else location.hash = hash;
}

/* ── 옆 메뉴 ── */
function buildRail() {
  $('#rail').innerHTML =
    '<a class="brand" href="#home"><b>정보시스템보안</b><span>9급 학습 노트</span></a>' +
    '<form class="search" id="searchForm" role="search"><label for="q" class="sr">기본서 검색</label>' +
    '<input id="q" type="search" placeholder="주제 검색 (예: shadow, CSRF)" autocomplete="off"></form>' +
    '<nav class="nav" aria-label="학습 메뉴">' +
    '<a href="#home" data-nav="home">홈 · 학습 지도</a>' +
    '<div class="nav-h"><a href="#book" data-nav="book">1단계 · 기본서와 단원 퀴즈</a></div>' +
    CH.map(c => '<a href="#' + c.id + '" data-nav="' + c.id + '" class="sub"><span class="dot" data-dot="' + c.id + '"></span><span class="nn">' + c.no + '장</span> ' + esc(c.short) + '</a>').join('') +
    '<div class="nav-h"><a href="#study" data-nav="study">2단계 · 우선순위 학습</a></div>' +
    MD.map(m => '<a href="#study-' + m.id + '" data-nav="study-' + m.id + '" class="sub"><span class="dot" data-dot="' + m.id + '"></span><span class="nn">' + m.no + '</span> ' + esc(m.short) + '</a>').join('') +
    '<a href="#exam" data-nav="exam" class="sub"><span class="dot soon"></span><span class="nn">①</span> 기출 실전 <em>예정</em></a>' +
    '<div class="nav-h">복습</div>' +
    '<a href="#quiz-mix" data-nav="quiz-mix" class="sub">랜덤 모의 퀴즈 20문항</a>' +
    '<a href="#wrong" data-nav="wrong" class="sub">오답노트 <b class="badge" id="wrongBadge"></b></a>' +
    '</nav>' +
    '<p class="sync" id="sync">진도는 이 브라우저에 저장돼요.</p>';
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    state.q = $('#q').value.trim();
    if (state.q) go('search');
  });
}
function refreshNav() {
  document.querySelectorAll('[data-nav]').forEach(a => {
    const k = a.getAttribute('data-nav');
    const on = k === state.hash || (state.view === 'quiz' && k === state.arg) || (state.view === 'quiz' && k === 'quiz-' + state.arg);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-dot]').forEach(d => {
    const id = d.getAttribute('data-dot');
    const m = MD.find(x => x.id === id);
    d.classList.toggle('full', m ? modDone(m) : !!S.read[id]);
    d.classList.toggle('half', !m && !S.read[id] && !!S.best[id]);
  });
  const wb = $('#wrongBadge'); if (wb) { const n = wrongCount(); wb.textContent = n ? String(n) : ''; }
  const tb = $('#topWrong'); if (tb) { const n = wrongCount(); tb.textContent = n ? '오답 ' + n : '오답노트'; }
}
function closeMenu() { document.body.classList.remove('menu-open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }

/* ── 홈 ── */
function stations() {
  const readN = CH.filter(c => S.read[c.id]).length;
  const tried = CH.filter(c => S.best[c.id]);
  const avg = tried.length ? Math.round(tried.reduce((a, c) => a + S.best[c.id].p, 0) / tried.length) : 0;
  const nextRead = CH.find(c => !S.read[c.id]);
  const nextQuiz = CH.find(c => !S.best[c.id]);
  const md = MD.filter(modDone).length;
  const nextMod = MD.find(m => !modDone(m));
  return [
    { k: '1단계 · 읽기', t: '기본서 12단원', stat: readN + ' / ' + CH.length + ' 단원 학습 완료', p: pct(readN, CH.length), href: nextRead ? '#' + nextRead.id : '#book', cta: nextRead ? nextRead.no + '장 읽기' : '다시 보기' },
    { k: '1단계 · 확인', t: '단원 퀴즈', stat: tried.length + ' / ' + CH.length + ' 단원 풀이' + (tried.length ? ' · 평균 ' + avg + '%' : ''), p: pct(tried.length, CH.length), href: nextQuiz ? '#quiz-' + nextQuiz.id : '#quiz-mix', cta: nextQuiz ? nextQuiz.no + '장 퀴즈 풀기' : '랜덤 모의 퀴즈' },
    { k: '2단계', t: '우선순위 학습 ②~⑤', stat: md + ' / ' + MD.length + ' 묶음 완료', p: pct(md, MD.length), href: nextMod ? '#study-' + nextMod.id : '#study', cta: nextMod ? nextMod.no + ' ' + nextMod.short : '다시 보기' },
    { k: '다음 단계', t: '기출 실전 ①', stat: '준비 중 · 7개년 140문항', p: 0, href: '#exam', cta: '계획 보기', soon: true }
  ];
}
function viewHome() {
  const st = stations();
  const now = st.findIndex(s => !s.soon && s.p < 100);
  const lastHash = S.last && parse(S.last)[0] !== 'home' ? S.last : '';
  const lastTitle = lastHash ? titleOf(lastHash) : '';
  const wn = wrongCount();
  main.innerHTML =
    '<section class="home">' +
    '<header class="home-head"><h1>정보시스템보안<br>9급 학습 노트</h1>' +
    '<p class="lead">국가직 9급 정보보호 직렬 2020~2026년 기출 140문항에 나온 주제를 모두 담은 기본서 ' + CH.length + '단원(' + SECN + '개 절)과 퀴즈 ' + QN + '문항이에요. 아래 순서대로 공부하세요.</p></header>' +
    '<ol class="route">' + st.map((s, i) => {
      const cls = s.soon ? 'soon' : (s.p >= 100 ? 'done' : (i === now ? 'now' : 'todo'));
      return '<li class="st ' + cls + '"><span class="node" aria-hidden="true">' + (s.p >= 100 ? '✓' : (s.soon ? '①' : i + 1)) + '</span>' +
        '<span class="st-k">' + s.k + '</span><b class="st-t">' + s.t + '</b><span class="st-stat">' + s.stat + '</span>' + (s.soon ? '' : bar(s.p)) +
        '<a class="btn ' + (cls === 'now' ? 'primary' : '') + '" href="' + s.href + '">' + esc(s.cta) + '</a></li>';
    }).join('') + '</ol>' +
    '<div class="home-grid">' +
    '<div class="panel"><h2>이어서 학습</h2>' + (lastHash ? '<p>' + esc(lastTitle) + '</p><a class="btn primary" href="#' + lastHash + '">계속하기</a>' : '<p>1장부터 시작해 보세요. 단원을 읽고 끝에 있는 퀴즈를 풀면 돼요.</p><a class="btn primary" href="#ch1">1장 시작</a>') + '</div>' +
    '<div class="panel stats"><h2>지금까지</h2><div class="nums"><div><b>' + S.ans + '</b><span>푼 문제</span></div><div><b>' + (S.ans ? pct(S.ok, S.ans) + '%' : '-') + '</b><span>정답률</span></div><div><b>' + wn + '</b><span>오답노트</span></div></div></div>' +
    '<div class="panel"><h2>복습</h2><div class="stack-btns"><a class="btn" href="#quiz-mix">랜덤 모의 퀴즈 20문항</a>' + (wn ? '<a class="btn" href="#quiz-wrong">오답 ' + wn + '문항 다시 풀기</a>' : '<span class="muted">틀린 문제가 생기면 여기서 다시 풀 수 있어요.</span>') + '</div></div>' +
    '</div>' +
    '<h2 class="sec-h">1단계 기본서 ' + CH.length + '단원</h2>' +
    '<div class="ch-grid">' + CH.map(chCard).join('') + '</div>' +
    '</section>';
}
function chCard(c) {
  const b = S.best[c.id];
  return '<a class="ch-card' + (S.read[c.id] ? ' is-read' : '') + '" href="#' + c.id + '">' +
    '<span class="ch-no">' + c.no + '장</span><b class="ch-t">' + esc(c.title) + '</b>' +
    '<span class="ch-meta">' + c.sections.length + '개 절 · 퀴즈 ' + c.quiz.length + '문항</span>' +
    '<span class="ch-state">' + (S.read[c.id] ? '<span class="ok">학습 완료</span>' : '') + (b ? '<span>퀴즈 최고 ' + b.s + '/' + b.n + '</span>' : '') + '</span></a>';
}
function titleOf(h) {
  const [v, arg] = parse(h);
  if (v === 'chapter') { const c = CH.find(x => x.id === arg); return c.no + '장 ' + c.title; }
  if (v === 'module') { const m = MD.find(x => x.id === arg); return m.no + ' ' + m.title; }
  return '';
}

/* ── 기본서 목록 ── */
function viewBook() {
  main.innerHTML =
    '<section class="list-page"><header class="page-head"><h1>1단계 · 기본서와 단원 퀴즈</h1>' +
    '<p class="lead">7개년 기출 140문항에 나온 주제를 단원별로 정리했어요. 단원을 읽고 끝에 있는 퀴즈로 바로 확인하세요. 형광펜 친 말이 핵심어이고, <b>핵심어 가리기</b>를 켜면 빈칸 노트처럼 스스로 확인할 수 있어요.</p></header>' +
    '<ol class="rows">' + CH.map(c => {
      const b = S.best[c.id];
      return '<li><a class="row" href="#' + c.id + '"><span class="row-no">' + c.no + '장</span><span class="row-main"><b>' + esc(c.title) + '</b><span>' + esc(c.lead) + '</span></span>' +
        '<span class="row-side">' + (S.read[c.id] ? '<span class="ok">학습 완료</span>' : '<span class="muted">' + c.sections.length + '개 절</span>') + '<span>' + (b ? '최고 ' + b.s + '/' + b.n : '퀴즈 ' + c.quiz.length + '문항') + '</span></span></a></li>';
    }).join('') + '</ol></section>';
}

/* ── 단원 · 모듈 읽기 화면 ── */
function docHead(o) {
  return '<header class="doc-head">' +
    '<nav class="crumbs" aria-label="위치">' + o.crumbs + '</nav>' +
    '<h1>' + esc(o.title) + '</h1><p class="lead">' + o.lead + '</p>' +
    '<div class="doc-tools">' +
    '<button type="button" class="toggle" data-act="hide" aria-pressed="' + (S.hide ? 'true' : 'false') + '"><span class="sw" aria-hidden="true"></span>핵심어 가리기</button>' +
    '<a class="btn primary" href="#quiz-' + o.id + '">' + o.quizLabel + '</a>' +
    '</div>' +
    '<p class="doc-note">' + o.note + '</p>' +
    '</header>';
}
function chips(prefix, secs, label) {
  return '<nav class="chips" aria-label="' + label + '">' + secs.map((s, i) => '<button type="button" data-act="goto" data-to="' + prefix + '-' + s.id + '">' + s.label + '</button>').join('') + '</nav>';
}
function docEnd(id, n, prev, next) {
  const b = S.best[id];
  return '<footer class="doc-end">' +
    '<div class="end-quiz"><div><b>이 단원 퀴즈</b><span>' + n + '문항 · ' + (b ? '최고 ' + b.s + '/' + b.n + ' (' + b.p + '%)' : '아직 풀지 않았어요') + '</span></div><a class="btn primary" href="#quiz-' + id + '">퀴즈 풀기</a></div>' +
    '<button type="button" class="btn read-btn' + (S.read[id] ? ' is-on' : '') + '" data-act="read" data-id="' + id + '" aria-pressed="' + (S.read[id] ? 'true' : 'false') + '">' + (S.read[id] ? '✓ 학습 완료로 표시됨' : '이 단원을 학습 완료로 표시') + '</button>' +
    '<nav class="pager">' + (prev ? '<a href="#' + prev[0] + '">← ' + esc(prev[1]) + '</a>' : '<span></span>') + (next ? '<a href="#' + next[0] + '">' + esc(next[1]) + ' →</a>' : '<span></span>') + '</nav>' +
    '</footer>';
}
function markLast() { if (S.last !== state.hash) { S.last = state.hash; save(); } }
function viewChapter(id) {
  const i = CH.findIndex(c => c.id === id), c = CH[i];
  const secs = c.sections.map((s, k) => ({ id: s.id, title: s.title, label: c.no + '-' + (k + 1) + ' ' + s.title, html: s.html, no: c.no + '-' + (k + 1) }));
  main.innerHTML = '<article class="doc">' +
    docHead({ id, crumbs: '<a href="#book">기본서</a><span>›</span>' + c.no + '장', title: c.title, lead: esc(c.lead), quizLabel: '단원 퀴즈 ' + c.quiz.length + '문항', note: '관련 기출 ' + esc(c.years) + ' · 형광펜 친 말이 시험에 나온 핵심어예요. 가리기를 켠 뒤 가려진 곳을 누르면 보여요.' }) +
    chips(id, secs, '이 단원의 절') +
    secs.map(s => '<section class="sec" id="' + id + '-' + s.id + '"><h2><span class="sec-no">' + s.no + '</span>' + esc(s.title) + '</h2>' + rich(s.html) + '</section>').join('') +
    docEnd(id, c.quiz.length, i > 0 ? [CH[i - 1].id, CH[i - 1].no + '장 ' + CH[i - 1].short] : null, i < CH.length - 1 ? [CH[i + 1].id, CH[i + 1].no + '장 ' + CH[i + 1].short] : null) +
    '</article>';
  markLast();
}
function viewModule(id) {
  const i = MD.findIndex(m => m.id === id), m = MD[i];
  const secs = m.sections.map(s => ({ id: s.id, title: s.title, label: s.title, html: s.html }));
  const prev = i > 0 ? ['study-' + MD[i - 1].id, MD[i - 1].no + ' ' + MD[i - 1].short] : ['study', '우선순위 학습 목록'];
  const next = i < MD.length - 1 ? ['study-' + MD[i + 1].id, MD[i + 1].no + ' ' + MD[i + 1].short] : ['exam', '① 기출 실전 (예정)'];
  main.innerHTML = '<article class="doc' + (m.terminal ? ' wide' : '') + '">' +
    docHead({ id, crumbs: '<a href="#study">우선순위 학습</a><span>›</span>' + m.no, title: m.no + ' ' + m.title, lead: esc(m.lead), quizLabel: '퀴즈 ' + m.quiz.length + '문항', note: m.terminal ? '터미널에서 미션을 하나씩 해 본 뒤, 아래 정리와 퀴즈로 마무리하세요.' : '표의 형광펜은 짝을 구별하는 핵심어예요. 가리기를 켜고 빈칸을 채우듯 읽어 보세요.' }) +
    (m.terminal ? labHtml(m) : '') +
    chips(id, secs, '이 묶음의 내용') +
    secs.map(s => '<section class="sec" id="' + id + '-' + s.id + '"><h2>' + esc(s.title) + '</h2>' + rich(s.html) + '</section>').join('') +
    docEnd(id, m.quiz.length, prev, next) +
    '</article>';
  if (m.terminal) mountLab(m);
  markLast();
}

/* ── ③ 실습 터미널과 미션 ── */
function openMissionId(m) { return state.openMission && m.missions.some(x => x.id === state.openMission) ? state.openMission : (m.missions.find(x => !S.done[x.id]) || m.missions[0]).id; }
function missionsHtml(m) {
  const done = m.missions.filter(x => S.done[x.id]).length;
  const open = openMissionId(m);
  return '<div class="lab-prog"><b>미션</b><span>' + done + ' / ' + m.missions.length + '</span>' + bar(pct(done, m.missions.length)) +
    '<button type="button" class="link m-all" data-act="m-all" aria-expanded="' + (state.missionsAll ? 'true' : 'false') + '">' + (state.missionsAll ? '지금 미션만 보기' : '전체 미션 보기') + '</button></div>' +
    '<ol class="missions">' + m.missions.map((x, k) => {
      const d = !!S.done[x.id], o = x.id === open;
      const nx = m.missions[k + 1];
      return '<li class="mission' + (d ? ' done' : '') + (o ? ' open' : '') + '">' +
        '<button type="button" class="m-head" data-act="m-open" data-id="' + x.id + '" aria-expanded="' + o + '"><span class="m-no">' + (d ? '✓' : k + 1) + '</span><span class="m-title">' + esc(x.title) + '</span></button>' +
        (o ? '<div class="m-body"><p>' + x.goal + '</p><div class="m-cmds">' + x.cmds.map(cm => '<button type="button" class="cmd" data-act="m-fill" data-cmd="' + esc(cm) + '"><code>' + esc(cm) + '</code></button>').join('') + '</div>' +
          (d ? '<div class="m-done"><b>확인 포인트</b><p>' + x.done + '</p>' + (nx ? '<button type="button" class="link" data-act="m-open" data-id="' + nx.id + '">다음 미션: ' + esc(nx.title) + ' →</button>' : '<p class="ok">미션을 모두 마쳤어요. 아래 퀴즈로 마무리하세요.</p>') + '</div>' : '<p class="m-wait">명령을 누르면 입력창에 채워져요. Enter로 실행하세요.</p>') +
          '</div>' : '') +
        '</li>';
    }).join('') + '</ol>';
}
function labHtml(m) {
  return '<section class="lab" aria-label="실습 터미널"><div class="lab-side' + (state.missionsAll ? ' all' : '') + '" id="missions">' + missionsHtml(m) + '</div><div class="lab-term" id="term"></div></section>';
}
function renderMissions() { const m = MD.find(x => x.terminal); const el = $('#missions'); if (m && el) { el.innerHTML = missionsHtml(m); el.classList.toggle('all', !!state.missionsAll); } }
function mountLab(m) {
  const el = $('#term');
  if (!el || !window.ISEC_TERM) return;
  term = window.ISEC_TERM.mount(el, {
    onCommand(ev, sh) {
      let changed = false, last = null;
      for (const x of m.missions) {
        if (S.done[x.id]) continue;
        const st = MS[x.id] || (MS[x.id] = {});
        let ok = false;
        try { ok = !!x.check(ev, sh, st); } catch (e) { ok = false; }
        if (ok) { S.done[x.id] = Date.now(); changed = true; last = x; }
      }
      if (changed) { state.openMission = last.id; save(); renderMissions(); toast('미션 완료 · ' + last.title); }
    },
    onReset() { Object.keys(MS).forEach(k => delete MS[k]); }
  });
}

/* ── 우선순위 학습 목록 ── */
function viewStudy() {
  main.innerHTML =
    '<section class="list-page"><header class="page-head"><h1>2단계 · 우선순위 학습</h1>' +
    '<p class="lead">기본서를 한 번 읽고 단원 퀴즈를 푼 다음, 아래 순서대로 공부하세요. 각 묶음도 정리 + 퀴즈로 되어 있어요. ① 기출 실전은 다음에 추가할 예정이에요.</p></header>' +
    '<div class="mod-grid">' + MD.map(m => {
      const b = S.best[m.id];
      const ms = m.missions ? m.missions.filter(x => S.done[x.id]).length : 0;
      return '<a class="mod-card' + (modDone(m) ? ' is-read' : '') + '" href="#study-' + m.id + '"><span class="mod-no">' + m.no + '</span><b>' + esc(m.title) + '</b><span class="mod-lead">' + esc(m.lead) + '</span>' +
        '<span class="mod-meta">' + (m.missions ? '미션 ' + ms + '/' + m.missions.length + ' · ' : '') + m.sections.length + '개 정리 · 퀴즈 ' + m.quiz.length + '문항' + (b ? ' · 최고 ' + b.s + '/' + b.n : '') + '</span></a>';
    }).join('') +
    '<a class="mod-card soon" href="#exam"><span class="mod-no">①</span><b>기출 실전 (준비 중)</b><span class="mod-lead">2020~2026년 140문항을 연도별 실전 모드와 보기별 해설로 추가할 예정이에요.</span><span class="mod-meta">다음 단계</span></a>' +
    '</div></section>';
}

/* ── ① 기출 (예정) ── */
function viewExam() {
  main.innerHTML =
    '<section class="list-page"><header class="page-head"><h1>① 기출 실전 · 준비 중</h1>' +
    '<p class="lead">다음 단계에서 2020~2026년 국가직 9급 정보시스템보안 7개년 140문항을 이 앱에 넣을 예정이에요.</p></header>' +
    '<div class="panel plan"><h2>추가할 기능</h2><ul>' +
    '<li><b>연도별 실전 모드</b> — 한 해 20문항을 실제 시험처럼 풀고 채점</li>' +
    '<li><b>보기별 해설</b> — 정답뿐 아니라 각 보기가 왜 맞고 왜 틀린지</li>' +
    '<li><b>조합형만 모아 풀기</b> — 2026년에 늘어난 "옳은 것만을 모두 고르면" 유형 집중 연습</li>' +
    '<li><b>주제별 기출 모아 보기</b> — 기본서 단원과 연결해서 같은 주제의 기출을 한눈에</li>' +
    '<li><b>오답노트 연동</b> — 틀린 기출도 지금의 오답노트에 함께 쌓임</li></ul>' +
    '<p class="muted">기출 문항은 지금 퀴즈와 같은 형식(문제 · 보기 4개 · 정답 · 해설)에 연도와 번호만 더하면 바로 붙일 수 있게 만들어 두었어요.</p></div>' +
    '<div class="row-btns"><a class="btn primary" href="#quiz-mix">그동안 랜덤 모의 퀴즈 풀기</a><a class="btn" href="#book">기본서로</a></div></section>';
}

/* ── 퀴즈 ── */
const isFixed = q => q.fixed || q.o.some(o => /→/.test(o)) || q.o.every(o => /^[ㄱ-ㅎ](\s*,\s*[ㄱ-ㅎ])*$/.test(o.trim()));
function buildQuiz(setId) {
  let ids, title, back;
  if (setId === 'mix') { ids = shuffle(CH.flatMap(c => c.quiz.map((q, i) => c.id + '_' + i))).slice(0, 20); title = '랜덤 모의 퀴즈'; back = 'home'; }
  else if (setId === 'wrong') { ids = shuffle(Object.keys(S.wrong).filter(id => QIDX[id])); if (!ids.length) return null; title = '오답노트 다시 풀기'; back = 'wrong'; }
  else { const s = SETS[setId]; if (!s) return null; ids = s.quiz.map((q, i) => s.id + '_' + i); title = s.title; back = s.back; }
  return { set: setId, title, back, items: ids.map(id => ({ id, ord: isFixed(QIDX[id].q) ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3]), pick: null })), i: 0, done: false };
}
function viewQuiz(setId, fresh) {
  if (fresh) {
    if (state.restored && state.quiz && state.quiz.set === setId) state.restored = false;
    else {
      const Q = buildQuiz(setId);
      if (!Q) {
        main.innerHTML = '<section class="list-page"><header class="page-head"><h1>' + (setId === 'wrong' ? '오답노트가 비어 있어요' : '퀴즈를 찾을 수 없어요') + '</h1><p class="lead">' + (setId === 'wrong' ? '틀린 문제가 생기면 여기서 모아 다시 풀 수 있어요.' : '메뉴에서 단원을 골라 주세요.') + '</p></header><a class="btn primary" href="#book">기본서로</a></section>';
        return;
      }
      state.quiz = Q;
    }
  }
  renderQuiz();
}
function qBody(q) {
  return '<h2 class="q-stem">' + q.q + '</h2>' +
    (q.code ? '<pre class="q-code"><code>' + esc(q.code) + '</code></pre>' : '') +
    (q.box ? '<ul class="q-box">' + q.box.map(b => '<li>' + b + '</li>').join('') + '</ul>' : '');
}
function renderQuiz() {
  const Q = state.quiz;
  if (!Q) return;
  if (Q.done) return renderResult();
  const it = Q.items[Q.i], ent = QIDX[it.id], q = ent.q;
  const answered = it.pick != null;
  const correctPos = it.ord.indexOf(q.a);
  const showSrc = Q.set === 'mix' || Q.set === 'wrong';
  main.innerHTML = '<section class="quiz">' +
    '<div class="quiz-top"><a class="back" href="#' + Q.back + '">← 그만 풀기</a><span class="quiz-title">' + esc(Q.title) + '</span><span class="quiz-count">' + (Q.i + 1) + ' / ' + Q.items.length + '</span></div>' +
    bar(pct(Q.i + (answered ? 1 : 0), Q.items.length)) +
    '<article class="qcard">' +
    '<div class="q-meta">' + (showSrc ? '<span class="src">' + esc(SETS[ent.set].src) + '</span>' : '') + (q.t ? '<span class="ex">' + esc(q.t) + '</span>' : '') + '</div>' +
    qBody(q) +
    '<div class="opts" role="group" aria-label="보기">' + it.ord.map((oi, k) => {
      let cls = 'opt';
      if (answered) { if (k === correctPos) cls += ' right'; else if (k === it.pick) cls += ' wrong'; else cls += ' dim'; }
      return '<button type="button" class="' + cls + '" data-act="pick" data-k="' + k + '"' + (answered ? ' disabled' : '') + '><span class="n">' + CIRC[k] + '</span><span class="t">' + q.o[oi] + '</span></button>';
    }).join('') + '</div>' +
    (answered ? '<div class="exp ' + (it.pick === correctPos ? 'is-ok' : 'is-bad') + '" role="status"><b>' + (it.pick === correctPos ? '정답이에요.' : '아쉬워요. 정답은 ' + CIRC[correctPos] + '이에요.') + '</b><p>' + q.e + '</p></div>' : '') +
    '</article>' +
    '<div class="quiz-nav">' + (answered ? '<button type="button" class="btn primary" data-act="next" id="nextBtn">' + (Q.i === Q.items.length - 1 ? '결과 보기' : '다음 문제') + '</button>' : '<span class="muted kbd">숫자 키 1~4로도 고를 수 있어요</span>') + '</div>' +
    '</section>';
  if (answered) { const nb = $('#nextBtn'); if (nb) nb.focus({ preventScroll: true }); }
}
function pick(k) {
  const Q = state.quiz;
  if (!Q || Q.done) return;
  const it = Q.items[Q.i];
  if (it.pick != null) return;
  const q = QIDX[it.id].q;
  it.pick = k;
  const ok = it.ord[k] === q.a;
  S.ans++;
  if (ok) { S.ok++; delete S.wrong[it.id]; }
  else { const w = S.wrong[it.id] || { n: 0 }; w.n++; w.t = Date.now(); S.wrong[it.id] = w; }
  save();
  renderQuiz();
}
function next() {
  const Q = state.quiz;
  if (!Q || Q.done) return;
  if (Q.items[Q.i].pick == null) return;
  if (Q.i < Q.items.length - 1) { Q.i++; renderQuiz(); window.scrollTo(0, 0); return; }
  Q.done = true;
  const n = Q.items.length, s = Q.items.filter(x => x.ord[x.pick] === QIDX[x.id].q.a).length;
  if (SETS[Q.set] && !Q.retry) {
    const p = pct(s, n), b = S.best[Q.set];
    if (!b || p >= b.p) S.best[Q.set] = { s, n, p, t: Date.now() };
    save();
  }
  renderResult();
  window.scrollTo(0, 0);
}
function renderResult() {
  const Q = state.quiz;
  const n = Q.items.length;
  const wrongs = Q.items.filter(x => x.ord[x.pick] !== QIDX[x.id].q.a);
  const s = n - wrongs.length, p = pct(s, n);
  const msg = p >= 90 ? '아주 좋아요. 이 범위는 거의 다 잡았어요.' : p >= 70 ? '좋아요. 틀린 문제의 해설만 다시 확인하면 돼요.' : p >= 50 ? '절반은 넘었어요. 해당 절을 다시 읽고 틀린 문제만 다시 풀어 보세요.' : '기본서를 한 번 더 읽고 다시 도전해요.';
  main.innerHTML = '<section class="quiz result">' +
    '<div class="score-card"><span class="quiz-title">' + esc(Q.title) + (Q.retry ? ' · 다시 풀기' : '') + '</span>' +
    '<div class="score"><b>' + s + '</b><span>/ ' + n + '</span></div>' + bar(p) +
    '<p class="score-msg">' + msg + '</p>' +
    '<div class="row-btns">' + (wrongs.length ? '<button type="button" class="btn primary" data-act="retry-wrong">틀린 ' + wrongs.length + '문항만 다시 풀기</button>' : '') +
    '<button type="button" class="btn" data-act="retry">처음부터 다시</button><a class="btn" href="#' + Q.back + '">돌아가기</a></div></div>' +
    (wrongs.length ? '<h2 class="sec-h">틀린 문제 다시 보기</h2>' + wrongs.map(x => reviewHtml(x.id, x)).join('') : '<p class="muted center">틀린 문제가 없어요.</p>') +
    '</section>';
}
function reviewHtml(id, it) {
  const ent = QIDX[id], q = ent.q, set = SETS[ent.set];
  const mine = it && it.pick != null ? q.o[it.ord[it.pick]] : null;
  return '<article class="review">' +
    '<div class="q-meta"><span class="src">' + esc(set.src) + '</span>' + (q.t ? '<span class="ex">' + esc(q.t) + '</span>' : '') + (S.wrong[id] ? '<span class="muted">' + S.wrong[id].n + '번 틀림</span>' : '') + '</div>' +
    qBody(q) +
    '<ol class="rv-opts">' + q.o.map((o, k) => '<li class="' + (k === q.a ? 'right' : (mine === o ? 'wrong' : '')) + '">' + o + (k === q.a ? ' <b class="tag">정답</b>' : (mine === o ? ' <b class="tag bad">내 답</b>' : '')) + '</li>').join('') + '</ol>' +
    '<div class="exp is-ok"><p>' + q.e + '</p></div>' +
    '<div class="rv-foot"><a class="link" href="#' + set.back + '">' + esc(set.src) + ' 다시 읽기</a></div>' +
    '</article>';
}

/* ── 오답노트 ── */
function viewWrong() {
  const ids = Object.keys(S.wrong).filter(id => QIDX[id]).sort((a, b) => (S.wrong[b].t || 0) - (S.wrong[a].t || 0));
  if (!ids.length) {
    main.innerHTML = '<section class="list-page"><header class="page-head"><h1>오답노트</h1><p class="lead">아직 틀린 문제가 없어요. 퀴즈에서 틀린 문제는 자동으로 여기에 모이고, 다시 맞히면 빠져요.</p></header><div class="row-btns"><a class="btn primary" href="#quiz-mix">랜덤 모의 퀴즈 풀기</a><a class="btn" href="#book">기본서로</a></div></section>';
    return;
  }
  const bySet = {};
  ids.forEach(id => { const s = QIDX[id].set; (bySet[s] = bySet[s] || []).push(id); });
  main.innerHTML = '<section class="list-page"><header class="page-head"><h1>오답노트 · ' + ids.length + '문항</h1><p class="lead">틀린 문제가 모여 있어요. 다시 풀어서 맞히면 목록에서 빠져요.</p></header>' +
    '<div class="row-btns"><a class="btn primary" href="#quiz-wrong">오답 ' + ids.length + '문항 다시 풀기</a><span id="clearBox"><button type="button" class="btn" data-act="clear-ask">전체 비우기</button></span></div>' +
    Object.keys(SETS).filter(s => bySet[s]).map(s => '<h2 class="sec-h">' + esc(SETS[s].title) + ' <span class="muted">' + bySet[s].length + '</span></h2>' +
      bySet[s].map(id => '<details class="wrong-item"><summary><span class="w-n">' + S.wrong[id].n + '회</span><span class="w-q">' + esc(A.strip(QIDX[id].q.q)) + '</span></summary>' + reviewHtml(id, null) + '<button type="button" class="link" data-act="del-wrong" data-id="' + id + '">오답노트에서 빼기</button></details>').join('')).join('') +
    '</section>';
}

/* ── 검색 ── */
let IDX = null;
function plain(html) { const d = document.createElement('div'); d.innerHTML = html.replace(/\[\[|\]\]/g, ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
function buildIndex() {
  IDX = [];
  CH.forEach(c => c.sections.forEach((s, k) => IDX.push({ href: c.id, to: c.id + '-' + s.id, owner: c.no + '장 ' + c.short, title: c.no + '-' + (k + 1) + ' ' + s.title, text: plain(s.html) })));
  MD.forEach(m => m.sections.forEach(s => IDX.push({ href: 'study-' + m.id, to: m.id + '-' + s.id, owner: m.no + ' ' + m.short, title: s.title, text: plain(s.html) })));
}
function viewSearch() {
  if (!IDX) buildIndex();
  const q = state.q.trim();
  const input = $('#q'); if (input && input.value !== q) input.value = q;
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = terms.length ? IDX.map(e => {
    const hay = (e.title + ' ' + e.text).toLowerCase();
    if (!terms.every(t => hay.includes(t))) return null;
    const score = terms.reduce((a, t) => a + (e.title.toLowerCase().includes(t) ? 8 : 0) + hay.split(t).length - 1, 0);
    return { e, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 40) : [];
  const snip = text => {
    const low = text.toLowerCase(); const at = Math.max(0, low.indexOf(terms[0]));
    const from = Math.max(0, at - 50); let s = (from ? '…' : '') + text.slice(from, at + 110) + (at + 110 < text.length ? '…' : '');
    s = esc(s);
    terms.forEach(t => { const re = new RegExp('(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'); s = s.replace(re, '<mark class="hit">$1</mark>'); });
    return s;
  };
  main.innerHTML = '<section class="list-page"><header class="page-head"><h1>검색 · ' + esc(q || '') + '</h1><p class="lead">' + (q ? hits.length + '곳에서 찾았어요.' : '왼쪽 검색창에 주제를 입력하세요.') + '</p></header>' +
    '<ol class="hits">' + hits.map(h => '<li><button type="button" class="hit-row" data-act="open-sec" data-href="' + h.e.href + '" data-to="' + h.e.to + '"><span class="muted">' + esc(h.e.owner) + '</span><b>' + esc(h.e.title) + '</b><span class="snip">' + snip(h.e.text) + '</span></button></li>').join('') + '</ol>' +
    (q && !hits.length ? '<p class="muted">찾는 말이 없어요. 영어 이름(예: shadow, umask)이나 한글(예: 스택, 쿠키)로 바꿔 검색해 보세요.</p>' : '') +
    '</section>';
}

/* ── 이벤트 ── */
document.addEventListener('click', e => {
  const k = e.target.closest('mark.k');
  if (k && document.body.classList.contains('hide-k')) { k.classList.toggle('rev'); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.getAttribute('data-act');
  if (act === 'pick') pick(+b.getAttribute('data-k'));
  else if (act === 'next') next();
  else if (act === 'retry') { state.quiz = buildQuiz(state.quiz.set) || state.quiz; renderQuiz(); window.scrollTo(0, 0); }
  else if (act === 'retry-wrong') {
    const Q = state.quiz;
    const items = Q.items.filter(x => x.ord[x.pick] !== QIDX[x.id].q.a).map(x => ({ id: x.id, ord: isFixed(QIDX[x.id].q) ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3]), pick: null }));
    state.quiz = { set: Q.set, title: Q.title, back: Q.back, items, i: 0, done: false, retry: true };
    renderQuiz(); window.scrollTo(0, 0);
  }
  else if (act === 'hide') { S.hide = !S.hide; applyHide(); document.querySelectorAll('[data-act="hide"]').forEach(x => x.setAttribute('aria-pressed', S.hide ? 'true' : 'false')); document.querySelectorAll('mark.k.rev').forEach(x => x.classList.remove('rev')); save(); }
  else if (act === 'goto') { const el = document.getElementById(b.getAttribute('data-to')); if (el) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  else if (act === 'read') { const id = b.getAttribute('data-id'); if (S.read[id]) delete S.read[id]; else S.read[id] = Date.now(); save(); b.classList.toggle('is-on', !!S.read[id]); b.setAttribute('aria-pressed', S.read[id] ? 'true' : 'false'); b.textContent = S.read[id] ? '✓ 학습 완료로 표시됨' : '이 단원을 학습 완료로 표시'; if (S.read[id]) toast('학습 완료로 표시했어요.'); }
  else if (act === 'm-open') { state.openMission = b.getAttribute('data-id'); renderMissions(); }
  else if (act === 'm-fill') { if (term) term.fill(b.getAttribute('data-cmd')); }
  else if (act === 'm-all') { state.missionsAll = !state.missionsAll; renderMissions(); }
  else if (act === 'open-sec') go(b.getAttribute('data-href'), b.getAttribute('data-to'));
  else if (act === 'del-wrong') { delete S.wrong[b.getAttribute('data-id')]; save(); viewWrong(); }
  else if (act === 'clear-ask') { $('#clearBox').innerHTML = '<span class="confirm">모두 지울까요? <button type="button" class="btn danger" data-act="clear-yes">지우기</button><button type="button" class="btn" data-act="clear-no">취소</button></span>'; }
  else if (act === 'clear-no') viewWrong();
  else if (act === 'clear-yes') { S.wrong = {}; save(); viewWrong(); toast('오답노트를 비웠어요.'); }
  else if (act === 'menu') { const open = !document.body.classList.contains('menu-open'); document.body.classList.toggle('menu-open', open); $('#menuBtn').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  else if (act === 'close-menu') closeMenu();
});
document.addEventListener('keydown', e => {
  if (state.view !== 'quiz' || !state.quiz || state.quiz.done) return;
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  if (/^[1-4]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); }
  else if (e.key === 'Enter' || e.key === 'ArrowRight') { if (state.quiz.items[state.quiz.i].pick != null) { e.preventDefault(); next(); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
window.addEventListener('hashchange', route);

/* ── 시작 ── */
function start(data) {
  loadLocal();
  applyHide();
  buildRail();
  if (data && data.quiz && Array.isArray(data.quiz.items) && data.quiz.items.every(x => QIDX[x.id])) { state.quiz = data.quiz; state.restored = true; }
  route();
  syncLabel();
  Cloud.init();
}
const hot = window.claude && window.claude.hot;
if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ quiz: state.quiz }));
if (hot && typeof hot.ready === 'function') hot.ready(start); else start((hot && hot.data) || {});
}
