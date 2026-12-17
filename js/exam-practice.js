/* exam-practice.js — Practice › HSK Mock Exam HSK模拟考试. Mounted by practice2.js: App.examPractice.mount(host, ctx).
 * Mock tests are BUILT BY THE APP from the textbook content of the chosen level (all its lessons): a Listening part (browser Chinese voice)
 * and a Reading part. Test 01-04 are fixed (seeded), so a test is the same every time. The size (20 questions) and the time (30 min) are the
 * APP'S OWN settings, NOT the official HSK exam format. HSK 2.0 has no content in this app. Attempts are stored in this browser (hsk_exam_v1). */
(function () {
  'use strict';
  const App = window.App; const LG = window.ListenPracticeGen; const RG = window.ReadingPracticeGen; const GG = window.GrammarPracticeGen;
  if (!App || !LG || !RG) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } } };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const lang = () => (App.lang === 'VI' ? 'VI' : 'EN');
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const LET = ['A', 'B', 'C', 'D', 'E', 'F']; const TESTS = 4; const PER = 10; const MINUTES = 30; const PACE_SEC = 40;
  const X = { host: null, ctx: null, level: null, view: 'hub', test: 1, data: {}, loading: false, qs: [], i: 0, ans: {}, mark: {}, end: 0, kind: 'full', pace: false, title: '', timer: null, section: 'L', count: 10, mode: 'pace', rep: null, repFilter: 'all', repI: 0, att: null };

  // ---------- data ----------
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const levels = () => [...new Set(X.ctx.lessons.map((l) => l.level))];
  const lvName = (c) => String(c).toUpperCase();
  const lessonsOf = (lv) => X.ctx.lessons.filter((l) => l.level === lv);
  async function loadLevel(lv) {
    if (X.data[lv] || X.loading) return; X.loading = true; paint();
    const merged = { vocabList: [], grammarList: [], conversationsList: [] };
    await Promise.all(lessonsOf(lv).map((l) => fetch(`/api/lessons/${encodeURIComponent(l.id)}`).then((r) => r.json()).then((j) => { const d = j && j.data; if (d) { merged.vocabList.push(...(d.vocabList || [])); merged.grammarList.push(...(d.grammarList || [])); merged.conversationsList.push(...(d.conversationsList || [])); } }).catch(() => {})));
    X.data[lv] = merged; X.loading = false; paint();
  }
  const stripTxt = (o) => (typeof o === 'string' ? o : o.text);
  const sentHtml = (q) => q.tokens.map((t, k) => (k === q.blank ? '＿＿＿' : esc(t.t)) + esc(t.after)).join('');
  function norm(q, sec) {
    if (q.mode === 'lchoice') return { sec, say: q.say, title: q.title, stem: '', options: q.options.map(stripTxt), answer: q.answer, explain: q.good || '', py: q.clip && q.clip.p };
    if (q.mode === 'rchoose') return { sec, title: q.title, stem: `<div class="ex-zh">${esc(q.zh)}</div>`, options: q.options.map(stripTxt), answer: q.answer, explain: `${q.zh}${q.clip && q.clip.m ? ' = ' + q.clip.m : ''}`, py: q.py };
    if (q.mode === 'fill') return { sec, title: ['Choose the missing word', '选择合适的词'], stem: `<div class="ex-zh">${sentHtml(q)}</div>`, options: q.options.slice(), answer: q.answer, explain: `${q.ex.zh}${q.ex.tr ? ' = ' + q.ex.tr : ''}`, py: q.ex.py };
    if (q.mode === 'rtf') return { sec, title: q.title, stem: `<div class="ex-pass">${q.passage.lines.map((l) => esc(l.zh)).join('<br>')}</div><div class="ex-zh">${esc(q.statement)}</div>`, options: q.options.map(stripTxt), answer: q.answer, explain: q.why || '', py: q.stPy };
    return null;
  }
  function buildTest(lv, seed, nL, nR) {
    const d = X.data[lv]; if (!d) return []; const r = rng(seed); const lg = lang();
    const L = LG.build(d, nL + 6, r, lg).filter((q) => q.mode === 'lchoice').slice(0, nL).map((q) => norm(q, 'L'));
    const rc = RG.build('choose', d, Math.ceil(nR * 0.4), r, lg).map((q) => norm(q, 'R'));
    const fl = RG.build('fill', d, Math.ceil(nR * 0.3), r, lg).map((q) => norm(q, 'R'));
    const tf = RG.build('tf', d, nR, r, lg).map((q) => norm(q, 'R'));
    const R = [...rc, ...fl, ...tf].filter(Boolean).slice(0, nR);
    return [...L, ...R].filter(Boolean);
  }
  const availableTests = (lv) => { const d = X.data[lv]; if (!d) return 0; return buildTest(lv, 1, PER, PER).length >= 8 ? TESTS : 0; };

  // ---------- attempts ----------
  const att = () => LS.get('hsk_exam_v1', []);
  const saveAtt = (a) => { const all = att(); all.push(a); LS.set('hsk_exam_v1', all.slice(-60)); };
  const fullAtt = (lv) => att().filter((a) => a.level === lv && a.kind === 'full');
  const done = (lv, n) => fullAtt(lv).some((a) => a.test === n);
  const unlocked = (lv, n) => n === 1 || done(lv, n - 1);
  const lastScore = (lv, n) => { const l = fullAtt(lv).filter((a) => a.test === n).pop(); return l ? l.score : null; };
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  function readiness(lv) {
    const list = att().filter((a) => a.level === lv).slice(-5); if (!list.length) return null;
    const avg = (f) => { const v = list.filter((a) => a[f + 'T']); return v.length ? Math.round(v.reduce((s, a) => s + pct(a[f + 'C'], a[f + 'T']), 0) / v.length) : null; };
    return { all: Math.round(list.reduce((s, a) => s + a.score, 0) / list.length), L: avg('L'), R: avg('R'), n: att().filter((a) => a.level === lv).length };
  }

  // ---------- official sample papers (CLEC HSK 3.0 "样卷") ----------
  // data/exam-official.json: { <level code>: { title, minutes, audio, questions:[{ n, sec, part, title, stem, opts:[{t,py,img}], answer, explain, clip:[from,to] }] } }.
  // The recording is ONE file: each listening question plays its own part of it (clip). Questions are the paper's own, answers from the official key.
  let official = null; let extra = {};
  function loadOfficial() { if (official !== null) return; official = {}; fetch('/data/exam-extra.json').then((r) => (r.ok ? r.json() : {})).then((j) => { extra = j || {}; if (X.view === 'hub') paint(); }).catch(() => {}); fetch('/data/exam-official.json').then((r) => (r.ok ? r.json() : {})).then((j) => { official = j || {}; if (X.view === 'hub') paint(); }).catch(() => {}); }
  const offOf = (lv) => (official && official[lv]) || null;
  const offQs = (lv) => { const o = offOf(lv); return o ? o.questions.map((q) => ({ sec: q.sec, title: q.title, stem: q.stem || '', options: q.opts.map((x, k) => x.t || LET[k]), opts: q.opts, answer: q.answer, explain: q.explain || '', py: '', clip: q.clip || null, audio: q.clip ? o.audio : null, script: q.script || '', say: '' })) : []; };
  const optHtml = (q, k, o) => (q.opts && q.opts[k] ? `<span class="ex-oc">${q.opts[k].img ? `<img class="ex-oimg" src="${esc(q.opts[k].img)}" alt="${LET[k]}" loading="lazy">` : ''}${q.opts[k].img && !q.opts[k].py ? '' : `<span class="lp-ot2 ${/[㐀-鿿]/.test(o) ? 'zh' : ''}">${esc(o)}</span>`}${q.opts[k].py ? `<small class="ex-opy">${esc(q.opts[k].py)}</small>` : ''}</span>` : `<span class="lp-ot2 ${/[㐀-鿿]/.test(o) ? 'zh' : ''}">${esc(o)}</span>`);
  const extOf = (lv) => extra[lv] || null;
  // Original practice paper (text only): listening questions are read by the browser's Chinese voice (q.say).
  const extQs = (lv) => { const o = extOf(lv); return o ? o.questions.map((q) => ({ sec: q.sec, title: q.title, stem: q.stem || '', options: q.opts.map((x, k) => x.t || LET[k]), opts: q.opts, answer: q.answer, explain: q.explain || '', py: '', clip: null, audio: null, script: q.script || '', say: q.say || '' })) : []; };
  let clipAu = null;
  function stopClip() { if (clipAu) { try { clipAu.pause(); } catch (e) { /* ignore */ } } }
  function playClip(q) {
    if (!clipAu || clipAu._src !== q.audio) { stopClip(); clipAu = new Audio(q.audio); clipAu._src = q.audio; }
    clipAu.onloadedmetadata = null; const go = () => { clipAu.currentTime = q.clip[0]; clipAu.play().catch(() => {}); };
    clipAu.ontimeupdate = () => { if (clipAu.currentTime >= q.clip[1]) clipAu.pause(); };
    if (clipAu.readyState >= 1) go(); else { clipAu.onloadedmetadata = go; clipAu.load(); }
  }
  const playQ = (q) => { if (q && q.clip) playClip(q); else if (q && q.say) say(q.say); };

  // ---------- run ----------
  const say = (t) => { try { App.playAudio(t, 'zh-CN', 0.9); } catch (e) { /* audio optional */ } };
  function clearTimer() { stopClip(); if (X.timer) { clearInterval(X.timer); X.timer = null; } }
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  function tick() { const left = Math.max(0, Math.round((X.end - Date.now()) / 1000)); const el = document.getElementById('ex-time'); if (el) el.textContent = fmt(left); if (left <= 0) { if (App.showToast) App.showToast(loc('Time is up. The exam was submitted. 时间到，已自动交卷')); submit(true); } }
  let begin = function (kind, qs, title, minutes, pace) {
    clearTimer(); Object.assign(X, { view: 'exam', kind, qs, i: 0, ans: {}, mark: {}, pace: !!pace, title, end: minutes ? Date.now() + minutes * 60000 : 0 });
    if (minutes) X.timer = setInterval(tick, 500); paint(); autoSay();
  };
  function autoSay() { const q = X.qs[X.i]; if (q && (q.say || q.clip)) setTimeout(() => { if (X.view === 'exam' && X.qs[X.i] === q) playQ(q); }, 300); }
  function submit(auto) {
    if (X.view !== 'exam') return; const un = X.qs.length - Object.keys(X.ans).length;
    if (!auto && un > 0 && !window.confirm(loc(`${un} question(s) unanswered. Submit anyway? 还有 ${un} 题未作答，确定交卷？`))) return;
    clearTimer(); const c = (s) => X.qs.reduce((n, q, k) => n + (q.sec === s && X.ans[k] === q.answer ? 1 : 0), 0); const t = (s) => X.qs.filter((q) => q.sec === s).length;
    const correct = c('L') + c('R'); const a = { level: X.level, kind: X.kind, test: X.kind === 'full' ? X.test : 0, title: X.title, ts: Date.now(), score: pct(correct, X.qs.length), LC: c('L'), LT: t('L'), RC: c('R'), RT: t('R'), qs: X.qs, ans: X.ans };
    saveAtt(a); if (App.practiceSfx) App.practiceSfx.play(a.score >= 60);
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: `gen:${X.level}:exam:${a.test}:${a.ts}`, lessonId: (lessonsOf(X.level)[0] || {}).id, skill: 'vocab', isCorrect: a.score >= 60, prompt: a.title, options: [String(a.score)], correctAnswer: '100', userAnswer: String(a.score) }) }).catch(() => {});
    X.rep = a; X.repFilter = 'all'; X.repI = 0; X.view = 'result'; paint();
  }
  const pick = (k) => { if (X.pace && X.ans[X.i] != null) return; X.ans[X.i] = k; if (X.pace && App.practiceSfx) App.practiceSfx.play(k === X.qs[X.i].answer); paint(); };

  // ---------- views ----------
  const head = (name) => `<div class="vp-crumb"><a data-ex="back">Practice 练习</a> › <a data-ex="hub">HSK Exam</a>${name ? ` › ${name}` : ''}</div>`;
  const title = (t, sub) => `<div class="vp-head"><h1 class="vp-ptitle">${t}</h1><p>${sub}</p></div>`;
  const noData = () => '<div class="vp-card"><p>This level has no lessons to build a mock exam from. 该等级暂无课程内容。</p></div>';
  // Readiness trend: score of the last 7 attempts of this level (sessions), drawn as a line chart.
  function trendSvg(lv) {
    const l = att().filter((a) => a.level === lv).slice(-7);
    if (l.length < 2) return '<small>Take at least 2 tests to see your trend. 至少完成 2 次后显示趋势。</small>';
    const w = 300; const h = 130; const px = (i) => 30 + i * ((w - 45) / (l.length - 1)); const py = (s) => 10 + (100 - Math.max(0, Math.min(100, s))) * ((h - 40) / 100);
    const pts = l.map((a, i) => `${px(i)},${py(a.score)}`).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" class="ex-trend" role="img" aria-label="Practice trend"><line x1="30" y1="${py(50)}" x2="${w - 10}" y2="${py(50)}" stroke="#E5DEFA" stroke-dasharray="4"/><text x="0" y="${py(100) + 4}" font-size="9" fill="#6B5B8E">100%</text><text x="0" y="${py(50) + 4}" font-size="9" fill="#6B5B8E">50%</text>
      <polyline fill="none" stroke="#7C3AED" stroke-width="3" stroke-linejoin="round" points="${pts}"/>${l.map((a, i) => `<circle cx="${px(i)}" cy="${py(a.score)}" r="4" fill="#fff" stroke="#7C3AED" stroke-width="2.5"/><text x="${px(i)}" y="${py(a.score) - 8}" font-size="10" text-anchor="middle" font-weight="700" fill="#4C1D95">${a.score}%</text><text x="${px(i)}" y="${h - 6}" font-size="9" text-anchor="middle" fill="#6B5B8E">${i + 1}</text>`).join('')}</svg>`;
  }
  function hub() {
    const lv = X.level; const d = X.data[lv]; const n = availableTests(lv); const rd = readiness(lv); const recent = att().filter((a) => a.level === lv).slice(-3).reverse();
    const lvSel = `<select class="lp-lsel" data-ex-sel="level" aria-label="HSK level">${levels().map((c) => `<option value="${esc(c)}" ${c === lv ? 'selected' : ''}>${esc(lvName(c))}</option>`).join('')}</select>`;
    const tSel = `<select class="lp-lsel" data-ex-sel="test" aria-label="Test set">${Array.from({ length: TESTS }, (_, k) => k + 1).map((k) => `<option value="${k}" ${X.test === k ? 'selected' : ''} ${unlocked(lv, k) ? '' : 'disabled'}>Mock Test ${String(k).padStart(2, '0')}${unlocked(lv, k) ? '' : ' 🔒'}</option>`).join('')}</select>`;
    const tests = Array.from({ length: TESTS }, (_, k) => k + 1).map((k) => { const lk = !unlocked(lv, k); const sc = lastScore(lv, k);
      return `<div class="ex-test ${X.test === k ? 'sel' : ''} ${lk ? 'lock' : ''}" ${lk ? '' : `role="button" tabindex="0" data-ex="pickTest" data-n="${k}"`}><b>Mock Test ${String(k).padStart(2, '0')}</b><span>Full mock test for comprehensive practice. 完整模拟，综合练习。</span>
        <em>${lk ? '🔒 Locked 锁定 · Complete the previous test to unlock. 完成前一套试卷后解锁。' : sc != null ? `Last score 上次得分: ${sc}%` : 'Not started 未开始'}</em></div>`; }).join('');
    const body = !d ? (X.loading ? '<p>Loading the exam content… 正在加载</p>' : '') : n ? `
      <h2 class="vp-h">Choose a mock test · 选择模拟试卷</h2><div class="ex-tests">${tests}</div>
      ${extOf(lv) ? `<h2 class="vp-h">Extra practice · Bài tập luyện thêm · 补充练习</h2><div class="ex-tests"><div class="ex-test off" role="button" tabindex="0" data-ex="extra"><b>${esc(extOf(lv).title)}</b><span>${extQs(lv).length} questions: listening replies, fill in the blank, question–answer, numbers / dates / time. 听力应答、选词填空、问答、数字日期时间。</span><em>${(() => { const l = att().filter((a) => a.level === lv && a.kind === 'extra').pop(); return l ? `Last score 上次得分: ${l.score}%` : 'Not started 未开始'; })()}</em></div></div>` : ''}
      ${offOf(lv) ? `<h2 class="vp-h">Official sample paper · 官方样卷</h2><div class="ex-tests"><div class="ex-test off" role="button" tabindex="0" data-ex="official"><b>${esc(offOf(lv).title)}</b><span>The real HSK sample paper: ${offQs(lv).length} questions with the official recording and answer key. 官方样卷，含听力录音与标准答案。</span><em>${(() => { const l = att().filter((a) => a.level === lv && a.kind === 'official').pop(); return l ? `Last score 上次得分: ${l.score}%` : 'Not started 未开始'; })()}</em></div></div>` : ''}
      <h2 class="vp-h">Choose exam mode · 选择考试模式</h2>
      <div class="ex-modes"><div class="ex-mode rec" role="button" tabindex="0" data-ex="intro"><span class="ex-rec">Recommended 推荐</span><b>Full Mock Exam · 完整模拟</b><span>Take a complete, timed mock exam under exam-like conditions. ${PER * 2} questions · ${MINUTES} min.</span></div>
        <div class="ex-mode" role="button" tabindex="0" data-ex="section"><b>Section Practice · 单项练习</b><span>Practice a specific section (listening or reading) to strengthen your skills.</span></div></div>
      <div class="ex-rules"><b>Exam rules · 考试规则</b><span>⏱ Timed test 限时答题: ${MINUTES} minutes.</span><span>✅ Auto-submit 自动交卷 when time is up.</span><span>📊 Score &amp; Review 成绩解析 after the test.</span></div>` : noData();
    return `<div class="vp">${head('')}${title('HSK Mock Exam · HSK模拟考试', 'Get exam-ready with realistic practice tests. 在接近真实的条件下练习。')}
      <div class="vp-grid"><div>
        <div class="lp-banner rp-banner"><img class="lp-bimg" src="/assets/practice/r-banner.png" alt=""><div class="cp-bt"><h1>Ready for your ${esc(lvName(lv))} exam?</h1><p class="rp-sub">Practice under exam-like conditions.</p>
          <button type="button" class="vp-start" data-ex="intro" ${n && unlocked(lv, X.test) ? '' : 'disabled'}>▶ Start Mock Exam 开始模拟考试</button></div></div>
        <div class="vp-sel"><b>HSK Level 等级</b>${lvSel}<b>Exam Version 考试版本</b><span class="ex-chip">HSK 3.0</span><b>Test set 试卷</b>${tSel}</div>${body}
      </div><aside class="vp-side">
        <div class="vp-card"><h3>Your Exam Readiness · 备考进度</h3>${rd ? `<div class="vp-ring big" style="background:conic-gradient(#7C3AED ${rd.all * 3.6}deg,#EDE9FE 0)"><span><b>${rd.all}%</b></span></div><div class="lp-rl"><b>Practice trend · 练习趋势</b></div>${trendSvg(lv)}<div class="ex-lr">Listening 听力: <b>${rd.L == null ? '–' : rd.L + '%'}</b> · Reading 阅读: <b>${rd.R == null ? '–' : rd.R + '%'}</b></div>` : '<small>No attempts yet. Take a mock test to see your readiness. 还没有记录，完成一套模拟试卷后显示。</small>'}</div>
        <div class="vp-card"><h3>Recent attempts · 最近考试</h3>${recent.length ? recent.map((a) => `<div class="ex-ra" role="button" tabindex="0" data-ex="report" data-ts="${a.ts}"><span>${esc(a.title)}</span><b>${a.score}%</b></div>`).join('') + '<button type="button" class="vp-btn ghost" data-ex="attempts">View all 查看全部</button>' : '<small>—</small>'}</div>
        <div class="vp-card"><h3>Quick Tips · 考试提示</h3><div class="gp-tip">Check your audio before starting. Answers are saved automatically.<br><small>Questions, size and time are set by this app, not the official HSK exam. 题目与时间由本应用设定，并非官方 HSK 考试。</small></div></div>
      </aside></div></div>`;
  }
  function intro() {
    const lv = X.level; return `<div class="vp">${head('Mock Test ' + String(X.test).padStart(2, '0'))}${title('Before you start · 考前须知', 'Check the rules and your audio, then enter the exam. 阅读规则、检查声音后进入考试。')}
      <div class="vp-card ex-intro"><h3>${esc(lvName(lv))} · Mock Test ${String(X.test).padStart(2, '0')}</h3><ul><li>🎧 Listening 听力: ${PER} questions (audio is read by your browser's Chinese voice).</li><li>📖 Reading 阅读: ${PER} questions.</li><li>⏱ Time 时间: ${MINUTES} minutes. The exam is submitted automatically at 00:00.</li><li>↔ You can move between questions, mark them for review and submit at any time.</li><li>ℹ Size and time are set by this app, not the official HSK format.</li></ul>
        <div class="lp-three"><button type="button" class="lp-reset" data-ex="audio">🔊 Test audio 测试声音</button><button type="button" class="lp-check" data-ex="enter">▶ Enter exam 进入考试</button><button type="button" class="lp-reset" data-ex="hub">‹ Back</button></div></div></div>`;
  }
  function sectionSetup() {
    const lv = X.level; return `<div class="vp">${head('Section Practice · 单项练习')}${title('Section Practice · 单项练习', 'Practice a specific skill to strengthen your Chinese. 专项训练。')}
      <div class="vp-card ex-intro"><h3>Skill · 练习技能</h3><div class="ex-modes"><div class="ex-mode ${X.section === 'L' ? 'rec' : ''}" role="button" tabindex="0" data-ex="sec" data-v="L"><b>Listening · 听力</b><span>Practice listening comprehension.</span></div><div class="ex-mode ${X.section === 'R' ? 'rec' : ''}" role="button" tabindex="0" data-ex="sec" data-v="R"><b>Reading · 阅读</b><span>Practice reading comprehension and short passages.</span></div></div>
        <h3>Practice mode · 练习模式</h3><div class="ex-modes"><div class="ex-mode ${X.mode === 'pace' ? 'rec' : ''}" role="button" tabindex="0" data-ex="smode" data-v="pace"><b>Learn at your pace</b><span>No time limit, instant feedback and explanations.</span></div><div class="ex-mode ${X.mode === 'timed' ? 'rec' : ''}" role="button" tabindex="0" data-ex="smode" data-v="timed"><b>Timed challenge</b><span>${PACE_SEC} seconds per question, report at the end.</span></div></div>
        <h3>Question count · 题目数量</h3><div class="ex-counts">${[5, 10, 20].map((n) => `<button type="button" class="lp-reset ${X.count === n ? 'on' : ''}" data-ex="cnt" data-v="${n}">${n}</button>`).join('')}</div>
        <div class="lp-three"><button type="button" class="lp-check" data-ex="startSec">▶ Start ${X.section === 'L' ? 'Listening' : 'Reading'} Practice 开始${X.section === 'L' ? '听力' : '阅读'}练习</button><button type="button" class="lp-reset" data-ex="hub">‹ Back</button></div></div></div>`;
  }
  function exam() {
    const q = X.qs[X.i]; const N = X.qs.length; const a = X.ans[X.i]; const lockedFb = X.pace && a != null; const nL = X.qs.filter((x) => x.sec === 'L').length;
    const opts = q.options.map((o, k) => { const right = lockedFb && k === q.answer; const wrong = lockedFb && k === a && k !== q.answer;
      return `<button type="button" class="lp-o2 ${a === k && !lockedFb ? 'sel' : ''} ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-ex="ans" data-k="${k}" ${lockedFb ? 'disabled' : ''}><i class="lp-radio ${a === k ? 'on' : ''}"></i><b class="lp-let2">${LET[k]}.</b>${optHtml(q, k, o)}</button>`; }).join('');
    const nav = (from, to) => Array.from({ length: to - from + 1 }, (_, k) => from + k).map((k) => `<button type="button" class="ex-nb ${k - 1 === X.i ? 'cur' : ''} ${X.ans[k - 1] != null ? 'ok' : ''} ${X.mark[k - 1] ? 'mk' : ''}" data-ex="goto" data-i="${k - 1}">${k}</button>`).join('');
    const nr = N - nL; const left = X.end ? Math.max(0, Math.round((X.end - Date.now()) / 1000)) : null;
    const fb = lockedFb ? `<div class="lp-fb ${a === q.answer ? 'ok' : 'bad'}"><span class="vp-vl"></span><div class="gp-cft"><b><i class="vp-fbi">${a === q.answer ? '✓' : '✕'}</i> ${a === q.answer ? 'Correct! 正确' : 'Not quite! 错误'} ${esc(q.options[q.answer])}</b><div>${esc(q.explain)}</div></div></div>` : '';
    return `<div class="vp">${head(esc(X.title))}<div class="ex-bar">${mascot('practice', 50)}<b>${esc(X.title)}</b>${left != null ? `<span class="ex-timer">⏱ <span id="ex-time">${fmt(left)}</span> Remaining</span>` : '<span class="ex-timer">No time limit</span>'}<button type="button" class="vp-exit" data-ex="exit">⎋ Exit Test</button></div>
      <div class="vp-grid q"><div><div class="lp-card"><h2 class="lp-h">${q.sec === 'L' ? '🎧 Listening 听力' : '📖 Reading 阅读'} · Question ${String(X.i + 1).padStart(2, '0')}</h2>
        ${q.sec === 'L' ? `<div class="sp-model"><button type="button" class="lp-bigplay" data-ex="play" aria-label="Play audio">▶</button><div class="lp-wavebars" aria-hidden="true">${Array.from({ length: 30 }, (_, k) => `<i style="height:${8 + Math.round(Math.abs(Math.sin(k * 0.8) * Math.cos(k * 0.2)) * 40)}px"></i>`).join('')}</div></div>` : ''}
        <div class="lp-qq rp-c"><span>${esc(q.title[0])} · ${esc(q.title[1])}</span></div>${q.stem}<div class="lp-opts2">${opts}</div>${fb}</div>
        <div class="lp-three"><button type="button" class="lp-reset" data-ex="prev" ${X.i ? '' : 'disabled'}>← Previous 上一题</button><button type="button" class="lp-reset ${X.mark[X.i] ? 'on' : ''}" data-ex="mark">🔖 Mark for Review 标记</button><button type="button" class="lp-check" data-ex="next" ${X.i < N - 1 ? '' : 'disabled'}>Next 下一题 →</button></div></div>
      <aside class="vp-side"><div class="vp-card"><h3>Question Navigator · 题目导航</h3>${nL ? `<div class="lp-rl"><b>Listening 听力 (1 – ${nL})</b></div><div class="ex-nbs">${nav(1, nL)}</div>` : ''}${nr ? `<div class="lp-rl"><b>Reading 阅读 (${nL + 1} – ${N})</b></div><div class="ex-nbs">${nav(nL + 1, N)}</div>` : ''}
        <div class="ex-leg"><span class="ex-nb ok">✓</span> Answered 已作答 <span class="ex-nb cur">·</span> Current 当前题 <span class="ex-nb">·</span> Unattempted 未作答 <span class="ex-nb mk">·</span> Marked 已标记</div><button type="button" class="lp-check" data-ex="submit">✈ Submit Exam 交卷</button></div></aside></div></div>`;
  }
  function result() {
    const a = X.rep; const ok = a.score >= 60; const list = a.qs.map((q, k) => ({ q, k, right: a.ans[k] === q.answer, skipped: a.ans[k] == null })).filter((x) => X.repFilter === 'all' || (X.repFilter === 'ok' ? x.right : !x.right));
    const cur = a.qs[X.repI] || a.qs[0]; const k = a.qs[X.repI] ? X.repI : 0; const my = a.ans[k];
    const rows = list.map((x) => `<div class="ex-rv ${x.k === k ? 'cur' : ''}" role="button" tabindex="0" data-ex="rvq" data-i="${x.k}"><b>${String(x.k + 1).padStart(2, '0')}</b><span class="${x.right ? 'ok' : 'bad'}">${x.right ? '✓ Correct 正确' : x.skipped ? '— Skipped 未答' : '✕ Wrong 错误'}</span></div>`).join('');
    const opts = cur.options.map((o, j) => `<div class="ex-ro ${j === cur.answer ? 'ok' : j === my ? 'bad' : ''}">${cur.opts && cur.opts[j] ? optHtml(cur, j, o) : `<span>${esc(o)}</span>`}${j === my ? '<em>Your answer 你的答案</em>' : ''}${j === cur.answer ? '<em class="g">Correct answer 正确答案</em>' : ''}</div>`).join('');
    const wrongN = a.qs.filter((q, i) => a.ans[i] !== q.answer).length;
    return `<div class="vp">${head('Score &amp; Review · 成绩解析')}${title('Score &amp; Review · 成绩解析', 'Review your answers, understand your mistakes. 回顾答案，理解错误。')}
      <div class="vp-card ex-score">${mascot(ok ? 'success' : 'done', 120)}<div class="vp-ring big" style="background:conic-gradient(#7C3AED ${a.score * 3.6}deg,#EDE9FE 0)"><span><b>${a.score}</b>/ 100</span></div>
        <div class="ex-sb"><div>🎧 Listening 听力 <b>${pct(a.LC, a.LT)}%</b> (${a.LC}/${a.LT})</div><div>📖 Reading 阅读 <b>${pct(a.RC, a.RT)}%</b> (${a.RC}/${a.RT})</div><small>${esc(a.title)} · ${new Date(a.ts).toLocaleString()}</small></div><button type="button" class="lp-reset" data-ex="hub">← Back to Exams 返回考试</button></div>
      <div class="ex-review"><div class="vp-card"><h3>Question Review · 试题回顾</h3><div class="ex-fl">${[['all', 'All 全部'], ['ok', 'Correct 正确'], ['bad', 'Wrong 错误']].map((f) => `<button type="button" class="${X.repFilter === f[0] ? 'on' : ''}" data-ex="rvf" data-v="${f[0]}">${f[1]}</button>`).join('')}</div><div class="ex-rvl">${rows}</div></div>
        <div class="vp-card"><h3>#${String(k + 1).padStart(2, '0')} · ${cur.sec === 'L' ? 'Listening 听力' : 'Reading 阅读'}</h3><p>${esc(cur.title[0])} · ${esc(cur.title[1])}</p>${cur.stem}${cur.sec === 'L' && cur.clip ? `<button type="button" class="sp-listen" data-ex="playq" data-i="${k}">▶ Listen again 再听一遍</button>${cur.script ? `<div class="ex-script"><b>听力原文</b> ${esc(cur.script)}</div>` : ''}` : cur.sec === 'L' ? `<button type="button" class="sp-listen" data-ex="say" data-t="${esc(cur.say)}">▶ Listen 听音频</button>` : ''}<div class="ex-ros">${opts}</div></div>
        <div class="vp-card"><h3>Explanation · 解析</h3><div class="gp-tip">${esc(cur.explain || '—')}${cur.py ? `<br><small>${esc(cur.py)}</small>` : ''}</div></div></div>
      ${wrongN ? '<button type="button" class="lp-check" data-ex="redo">▶ Practice incorrect answers · 错题重练</button>' : ''}</div>`;
  }
  function attempts() {
    const list = att().filter((a) => a.level === X.level).reverse(); const sc = list.map((a) => a.score);
    return `<div class="vp">${head('Recent Attempts · 最近考试')}${title('Recent Attempts · 最近考试', 'Review your mock exam history and see how you improve. 查看模拟考试记录。')}
      <div class="vp-grid"><div class="vp-card"><table class="ex-tb"><tr><th>Test Set 试卷</th><th>Date 日期</th><th>Score 分数</th><th></th></tr>${list.length ? list.map((a) => `<tr><td>${esc(a.title)}</td><td>${new Date(a.ts).toLocaleDateString()}</td><td><b>${a.score}</b>/100</td><td><button type="button" class="lp-reset" data-ex="report" data-ts="${a.ts}">View report 查看报告</button></td></tr>`).join('') : '<tr><td colspan="4">No attempts yet. 暂无记录</td></tr>'}</table></div>
        <aside class="vp-side"><div class="vp-card"><h3>Your progress · 学习变化</h3><div class="ex-stat"><div>Best score 最高分<b>${sc.length ? Math.max(...sc) : '–'}</b></div><div>Completed 已完成<b>${sc.length}</b></div><div>Average 平均分<b>${sc.length ? Math.round(sc.reduce((s, v) => s + v, 0) / sc.length) : '–'}</b></div></div></div></aside></div><button type="button" class="lp-reset" data-ex="hub">‹ Back</button></div>`;
  }
  // Pause & continue: the exam in progress is saved (answers, flags, position, time LEFT: the clock stops while paused).
  // Starting a test / section that has an unfinished attempt asks Continue / Start over.
  const exTag = (kind, test, section) => kind === 'official' || kind === 'extra' ? `ex|${X.level}|${kind}` : `ex|${X.level}|${kind === 'full' ? 'full' + (test || X.test) : 'sec' + (section || X.section)}`;
  const exSavable = () => X.view === 'exam' && X.qs.length && !/mistakes/.test(X.title || '');
  function examSave() {
    const P = App.practiceResume; if (!P || !exSavable()) return;
    P.save(exTag(X.kind, X.test, X.section), { view: 'quiz', level: X.level, kind: X.kind, test: X.test, title: X.title, pace: X.pace, qs: X.qs, i: X.i, ans: X.ans, mark: X.mark, section: X.section, count: X.count, mode: X.mode,
      leftMs: X.end ? Math.max(1000, X.end - Date.now()) : null, answeredCount: Object.keys(X.ans).length, hearts: null, xp: 0 });
  }
  // Exit button: "Leave this session?" (Save & Exit / Exit Without Saving / Keep Learning).
  function examExit() {
    const P = App.practiceResume; const leave = () => { clearTimer(); X.view = 'hub'; paint(); };
    if (!P) { if (window.confirm('Leave the exam? 退出考试？')) leave(); return; }
    const answered = Object.keys(X.ans).length; const tag = exTag(X.kind, X.test, X.section);
    if (!answered || /mistakes/.test(X.title || '')) { if (!answered || window.confirm(P.exitMsg())) leave(); return; }
    P.confirmExit({ title: X.title, skill: X.kind === 'full' ? 'Mock Test · 模拟考试' : 'Section practice · 分项练习', mode: '', n: X.i + 1, total: X.qs.length, answered },
      { onSave: () => { examSave(); leave(); }, onDiscard: () => { leave(); P.clear(tag); } });
  }
  function examResumeHook() {
    if (App.practiceLayout) App.practiceLayout.mobile(X.host);
    const P = App.practiceResume; if (!P || !X.host) return;
    if (X.view === 'exam') examSave(); else if (X.view === 'result' && X.rep) P.clear(exTag(X.rep.kind, X.rep.test, X.section));
  }
  const rawBegin = begin;
  begin = function (kind, qs, title, minutes, pace) {
    const P = App.practiceResume; const r = P && !/mistakes/.test(title || '') ? P.load(exTag(kind, X.test, X.section)) : null;
    if (!r) return rawBegin(kind, qs, title, minutes, pace);
    const d = r.data;
    P.ask({ title: d.title, skill: kind === 'full' ? 'Mock Test · 模拟考试' : 'Section practice · 分项练习', mode: '', answered: r.answered, total: d.qs.length, leftMs: d.leftMs, at: r.at }, {
      onContinue: () => { clearTimer(); Object.assign(X, { view: 'exam', kind: d.kind, qs: d.qs, i: (d.ans && d.ans[d.i] != null && d.i < d.qs.length - 1 ? d.i + 1 : d.i), ans: d.ans || {}, mark: d.mark || {}, pace: !!d.pace, title: d.title, test: d.test || X.test, section: d.section || X.section, end: d.leftMs ? Date.now() + d.leftMs : 0 }); if (X.end) X.timer = setInterval(tick, 500); paint(); autoSay(); },
      onRestart: () => { P.clear(exTag(kind, X.test, X.section)); rawBegin(kind, qs, title, minutes, pace); },
    });
  };
  function paint() {
    if (!X.host) return; if (!X.level) X.level = levels()[0];
    const v = { hub, intro, section: sectionSetup, exam, result, attempts }[X.view] || hub; X.host.innerHTML = loc(v());
    if (App.practiceExplain) {
      if (X.view === 'exam' && X.pace && X.ans[X.i] != null) App.practiceExplain.attach(X.host, { text: X.qs[X.i].explain, py: X.qs[X.i].py, showPy: true });
      else if (X.view === 'result' && X.rep && X.rep.qs[X.repI]) App.practiceExplain.attach(X.host, { text: X.rep.qs[X.repI].explain, py: X.rep.qs[X.repI].py, showPy: true, sel: '.gp-tip' });
    }
    try { examResumeHook(); } catch (e) { /* optional */ }
  }

  function onClick(e) {
    if (!X.host.querySelector('.vp')) return; const el = e.target.closest('[data-ex]'); if (!el || el.disabled) return; const q = X.qs[X.i];
    switch (el.dataset.ex) {
      case 'back': examSave(); clearTimer(); X.ctx.onOverview(); break;
      case 'hub': examSave(); clearTimer(); X.view = 'hub'; paint(); break;
      case 'pickTest': X.test = Number(el.dataset.n); paint(); break;
      case 'intro': if (availableTests(X.level) && unlocked(X.level, X.test)) { X.view = 'intro'; paint(); } break;
      case 'audio': say('你好，欢迎参加模拟考试'); break;
      case 'enter': { const nL = PER; const qs = buildTest(X.level, X.test * 7919 + 13, nL, PER); begin('full', qs, `HSK ${lvName(X.level)} · Mock Test ${String(X.test).padStart(2, '0')}`, MINUTES, false); break; }
      case 'extra': { const o = extOf(X.level); if (o) begin('extra', extQs(X.level), o.title, o.minutes, false); break; }
      case 'official': { const o = offOf(X.level); if (o) begin('official', offQs(X.level), o.title, o.minutes, false); break; }
      case 'section': X.view = 'section'; paint(); break;
      case 'sec': X.section = el.dataset.v; paint(); break;
      case 'smode': X.mode = el.dataset.v; paint(); break;
      case 'cnt': X.count = Number(el.dataset.v); paint(); break;
      case 'startSec': { const seed = Date.now() % 100000; const all = buildTest(X.level, seed, 30, 30).filter((x) => x.sec === X.section).slice(0, X.count); if (!all.length) { App.showToast && App.showToast('Not enough content for this section.'); break; } begin('section', all, `${lvName(X.level)} · ${X.section === 'L' ? 'Listening 听力' : 'Reading 阅读'} practice`, X.mode === 'timed' ? (all.length * PACE_SEC) / 60 : 0, X.mode === 'pace'); break; }
      case 'ans': pick(Number(el.dataset.k)); break;
      case 'play': playQ(q); break;
      case 'playq': playQ(X.rep.qs[Number(el.dataset.i)]); break;
      case 'goto': X.i = Number(el.dataset.i); paint(); autoSay(); break;
      case 'prev': if (X.i > 0) { X.i--; paint(); autoSay(); } break;
      case 'next': if (X.i < X.qs.length - 1) { X.i++; paint(); autoSay(); } break;
      case 'mark': X.mark[X.i] = !X.mark[X.i]; paint(); break;
      case 'submit': submit(false); break;
      case 'exit': examExit(); break;
      case 'report': { const a = att().find((x) => String(x.ts) === el.dataset.ts); if (a) { X.rep = a; X.repFilter = 'all'; X.repI = 0; X.view = 'result'; paint(); } break; }
      case 'attempts': X.view = 'attempts'; paint(); break;
      case 'rvf': X.repFilter = el.dataset.v; paint(); break;
      case 'rvq': X.repI = Number(el.dataset.i); paint(); break;
      case 'say': say(el.dataset.t); break;
      case 'redo': { const a = X.rep; const w = a.qs.filter((qq, i) => a.ans[i] !== qq.answer); begin('section', w, `${a.title} · mistakes`, 0, true); break; }
      default: break;
    }
  }
  function onChange(e) { const t = e.target.dataset && e.target.dataset.exSel; if (!t) return; if (t === 'level') { X.level = e.target.value; X.test = 1; loadLevel(X.level); paint(); } else if (t === 'test') { X.test = Number(e.target.value); paint(); } }
  function onKey(e) { if ((e.key !== 'Enter' && e.key !== ' ') || !X.host.querySelector('.vp')) return; const el = e.target.closest && e.target.closest('[role="button"][data-ex]'); if (el) { e.preventDefault(); el.click(); } }

  App.examPractice = {
    mount(host, ctx) {
      X.host = host; X.ctx = ctx; if (!host._ex) { host._ex = true; host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey); }
      if (!X.level || !levels().includes(X.level)) X.level = levels().find((l) => /^hsk3_1$/i.test(l)) || levels().find((l) => /^hsk3c1/i.test(l)) || levels()[0];
      if (X.view === 'exam' && !X.timer && X.end) X.timer = setInterval(tick, 500);
      loadOfficial(); paint(); loadLevel(X.level);
    },
    _test: { buildTest: (lv, s, a, b) => buildTest(lv, s, a, b), setData: (lv, d) => { X.data[lv] = d; }, rng },
  };

  const CSS = `
  .ex-trend{width:100%;height:auto}.ex-chip{background:#FCE7F3;color:#BE185D;border-radius:999px;padding:6px 18px;font-weight:800}.ex-tests{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  .ex-test{border:2.5px solid #EDE6FB;border-radius:20px;background:linear-gradient(135deg,#F5EEFF,#FFF);padding:14px;display:flex;flex-direction:column;gap:6px;cursor:pointer;box-shadow:0 4px 14px rgba(124,58,237,.10)}.ex-test b{font-size:22px;color:#2D1B4E}.ex-test span{color:#4C3A75;font-size:14px}.ex-test em{font-style:normal;font-weight:700;color:#5B21B6;font-size:14px}.ex-test.sel{border-color:#7C3AED;box-shadow:0 0 0 3px rgba(124,58,237,.2)}.ex-test.lock{opacity:.6;cursor:default;filter:grayscale(.4)}
  .ex-modes{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:12px}@media(max-width:800px){.ex-modes{grid-template-columns:1fr}}.ex-mode{position:relative;border:2.5px solid #EDE6FB;border-radius:20px;background:#FBF8FF;padding:16px;display:flex;flex-direction:column;gap:6px;cursor:pointer}.ex-mode b{font-size:20px;color:#2D1B4E}.ex-mode span{color:#4C3A75}.ex-mode.rec{border-color:#7C3AED;background:#F3EBFF}.ex-rec{position:absolute;right:14px;top:-10px;background:#EC4899;color:#fff!important;border-radius:999px;padding:2px 12px;font-size:12px;font-weight:800}
  .ex-rules{display:flex;gap:18px;flex-wrap:wrap;background:rgba(255,255,255,.8);border-radius:18px;padding:12px 16px;color:#4C3A75;font-size:14px}.ex-lr{text-align:center;margin-top:8px}.ex-ra{display:flex;justify-content:space-between;background:#FAF5FF;border-radius:12px;padding:8px 12px;margin-bottom:6px;cursor:pointer}
  .ex-intro ul{line-height:2;color:#2D1B4E;font-size:17px}.ex-counts{display:flex;gap:10px;margin-bottom:12px}.ex-counts .lp-reset.on,.lp-reset.on{background:#7C3AED;color:#fff}
  .ex-bar{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:linear-gradient(135deg,#5B21B6,#7C3AED);color:#fff;border-radius:20px;padding:6px 18px;margin-bottom:12px}.ex-bar b{font-size:22px;flex:1}.ex-timer{background:rgba(255,255,255,.18);border:1.5px solid rgba(255,255,255,.5);border-radius:999px;padding:8px 20px;font-size:22px;font-weight:800}
  .ex-oc{display:flex;flex-direction:column;gap:4px;align-items:flex-start;min-width:0}.ex-oimg{max-height:150px;max-width:100%;border-radius:10px;object-fit:contain;background:#fff}.ex-opy{color:#6B5B8E;font-size:13px}.ex-py{text-align:center;color:#6B5B8E;font-size:18px}.ex-zh2{font-family:var(--font-chinese,inherit);font-size:32px;font-weight:700;color:#2D1B4E;text-align:center}.ex-q{margin-top:8px;font-size:22px;font-weight:700;color:#2D1B4E;text-align:center}.ex-script{margin-top:8px;padding:8px 12px;border-radius:12px;background:#F6F1FF;color:#3B2A66}.ex-test.off{border-color:#F59E0B;background:linear-gradient(135deg,#FFF7E6,#FFF)}
  .ex-zh{font-family:var(--font-chinese,inherit);font-size:44px;font-weight:700;color:#2D1B4E;text-align:center;margin:8px 0}.ex-pass{background:#FFF7ED;border-radius:16px;padding:12px 18px;font-family:var(--font-chinese,inherit);font-size:26px;text-align:center}
  .ex-nbs{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:8px 0 14px}.ex-nb{height:42px;border:2px solid #E5DEF7;border-radius:12px;background:#fff;font-weight:800;color:#4C3A75;cursor:pointer;display:inline-grid;place-items:center;min-width:30px}.ex-nb.ok{background:#EDE3FF;border-color:#C4B5FD}.ex-nb.cur{background:#7C3AED;color:#fff;border-color:#7C3AED}.ex-nb.mk{box-shadow:inset 0 -4px 0 #F59E0B}.ex-leg{font-size:12.5px;color:#4C3A75;margin-bottom:10px;line-height:2.2}.ex-leg .ex-nb{height:22px;min-width:22px;font-size:12px}
  .ex-score{display:flex;align-items:center;gap:20px;flex-wrap:wrap;margin-bottom:14px}.ex-sb{flex:1;display:grid;gap:8px;font-size:18px;color:#2D1B4E}.ex-sb b{color:#7C3AED}
  .ex-review{display:grid;grid-template-columns:260px 1.3fr 1fr;gap:14px;margin-bottom:14px}@media(max-width:1350px){.ex-review{grid-template-columns:1fr}}.ex-fl{display:flex;gap:6px;margin-bottom:8px}.ex-fl button{border:0;border-radius:999px;padding:6px 12px;background:#EDE5FF;font-weight:700;color:#5B21B6;cursor:pointer}.ex-fl button.on{background:#7C3AED;color:#fff}
  .ex-rvl{display:grid;gap:6px;max-height:340px;overflow:auto}.ex-rv{display:flex;align-items:center;gap:10px;border:1.5px solid #EDE6FB;border-radius:12px;padding:8px 12px;cursor:pointer}.ex-rv.cur{background:#F3EBFF;border-color:#7C3AED}.ex-rv .ok{color:#15803D;font-weight:700}.ex-rv .bad{color:#B91C1C;font-weight:700}
  .ex-ros{display:grid;gap:8px;margin-top:10px}.ex-ro{display:flex;align-items:center;gap:10px;border:2px solid #EDE6FB;border-radius:14px;padding:10px 14px}.ex-ro.ok{background:#E9F8EE;border-color:#22C55E}.ex-ro.bad{background:#FDEEEE;border-color:#EF4444}.ex-ro span{flex:1;font-size:18px}.ex-ro em{font-style:normal;background:#fff;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;color:#B91C1C}.ex-ro em.g{color:#15803D}
  .ex-tb{width:100%;border-collapse:collapse}.ex-tb th{background:#EDE5FF;padding:10px;text-align:left}.ex-tb td{padding:10px;border-bottom:1px solid #EDE6FB}.ex-stat{display:grid;gap:10px}.ex-stat div{background:#F8F5FF;border-radius:14px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center}.ex-stat b{font-size:28px;color:#7C3AED}`;
  if (!document.getElementById('ex-style')) { const st = document.createElement('style'); st.id = 'ex-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
