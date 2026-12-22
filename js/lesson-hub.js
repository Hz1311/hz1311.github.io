/* lesson-hub.js — lesson detail screens drawn like the approved mock-ups.
 *   #/lesson/<id>            Lesson hub: banner + Textbook / Workbook / Exercises cards + progress strip
 *   #/lesson/<id>/textbook   Textbook overview: Warm-Up (lessons 4-15 only), Text, Vocabulary, Classroom Activity, Bonus, Summary
 *   #/lesson/<id>/play[/n]   the existing continuous lesson page, scrolled to step n (1 Textbook, 2 Workbook, 3 Exercises)
 * Only for HSK 3.0 lessons (hsk3cN-lM). Data: /api/lessons/<id>, App.curriculum, App.progress, App.warmupData — nothing invented.
 * Per-text progress is read from localStorage `lh-text:<id>` (array of finished text numbers). */
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
  const T = (en, z, vi) => `${esc(L(en, vi))}${z ? ` <span class="zh">${z}</span>` : ''}`;
  const pad2 = (n) => String(n).padStart(2, '0');
  const ID_RE = /^hsk3c(\d+)-l(\d+)$/;

  const IC = {
    arrow: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  const rd = (k, id) => { try { const a = JSON.parse(localStorage.getItem(`lh-${k}:${id}`) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  // Server is the source of truth (per account); localStorage is only a cache so screens can render synchronously.
  const KINDS = ['text', 'vocab', 'act', 'bonus', 'warm', 'sum', 'note', 'tq', 'wbs', 'wbd', 'vq', 'ce'];
  const cache = (k, id, a) => { try { localStorage.setItem(`lh-${k}:${id}`, JSON.stringify(a)); } catch (e) { /* private mode */ } };
  let queue = Promise.resolve();
  const put = (id, k, a) => { queue = queue.then(() => fetch(`/api/lessons/${id}/textbook-progress`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: k, data: a }) }).catch(() => {})); };
  const wr = (k, id, a) => { cache(k, id, a); put(id, k, a); };
  async function sync(id) {
    await queue;
    try {
      const r = await fetch(`/api/lessons/${id}/textbook-progress`); const j = await r.json();
      if (!r.ok || !j || !j.success) return;
      const srv = j.data || {};
      KINDS.forEach((k) => cache(k, id, Array.isArray(srv[k]) ? srv[k] : []));
    } catch (e) { /* offline: keep the cache */ }
  }
  const add = (k, id, v) => { const a = rd(k, id); if (!a.includes(v)) { a.push(v); wr(k, id, a); } };
  const readTexts = (id) => rd('text', id);
  // What a lesson's Textbook contains (only real data) and how far the learner is.
  function parts(id, lesson) {
    const m = ID_RE.exec(id), no = Number(m[2]);
    return { no, course: m[1], texts: Math.max(1, (lesson.conversationsList || []).length), vocab: (lesson.vocabList || []).length,
      ce: !!(App.compExData && App.compExData[id]), warm: !!(m[1] === '1' && App.warmupData && App.warmupData[no]), bonus: !!((App.bonusNotesData && App.bonusNotesData[id]) || (App.bonusTopics && App.bonusTopics.has(id))) };
  }
  // A word counts as "learned" once it was answered correctly in Practice › Vocabulary › Meaning Choice (or in the older Textbook quiz).
  function learnedSet(id) {
    let m = {}; try { m = (JSON.parse(localStorage.getItem('vp_mastery_v1') || '{}') || {})[id] || {}; } catch (e) { /* ignore */ }
    return new Set([...rd('vq', id), ...Object.keys((m.modes && m.modes.meaning) || {})]);
  }
  function wrongCount(id) {
    try { const m = (JSON.parse(localStorage.getItem('vp_mastery_v1') || '{}') || {})[id]; return m && m.wrong ? Object.keys(m.wrong).length : 0; } catch (e) { return 0; }
  }
  function progress(id, lesson) {
    const p = parts(id, lesson), seen = new Set(rd('text', id).filter((n) => n >= 1 && n <= p.texts)).size;
    const learned = learnedSet(id).size, comps = [];
    const flags = { text: seen >= p.texts, vocab: p.vocab ? learned >= p.vocab : true, act: rd('act', id).length > 0, bonus: rd('bonus', id).length > 0, warm: rd('warm', id).length > 0, sum: rd('sum', id).length > 0, ce: rd('ce', id).length > 0 };
    comps.push(seen / p.texts, p.vocab ? Math.min(1, learned / p.vocab) : 1, flags.act ? 1 : 0);
    if (p.bonus) comps.push(flags.bonus ? 1 : 0);
    if (p.warm) comps.push(flags.warm ? 1 : 0);
    if (p.ce) comps.push(flags.ce ? 1 : 0);
    const pct = Math.round((comps.reduce((a, b) => a + b, 0) / comps.length) * 100);
    return { p, seen, learned, flags, pct };
  }
  // Practice (Exercises card): items the learner has answered correctly for this lesson, read from the Practice screens' stored mastery.
  const lsj = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
  function practiceCount(id) {
    const n = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
    const v = lsj('vp_mastery_v1')[id], l = lsj('lp_mastery_v1')[id], s = lsj('sp_mastery_v1')[id];
    const vocab = v ? Math.max(0, ...Object.values(v.modes || {}).map(n)) : 0;
    const listen = l ? Object.values(l.ok || {}).reduce((a, m) => a + n(m), 0) : 0;
    const speak = s ? Object.values(s.best || {}).filter((x) => x > 0).length : 0;
    return vocab + listen + speak;
  }
  // Fraction (0..1) finished in each of the lesson's sections; the server's COMPLETED flag overrides to 1.
  function sectionFractions(id, lesson, hasWb, hasEx, done) {
    const tb = progress(id, lesson).pct / 100;
    const wc = hasWb && App.wbCounts ? App.wbCounts(id, lesson) : { total: 0, done: 0 };
    const wb = wc.total ? wc.done / wc.total : 0;
    const target = Math.max(10, (lesson.vocabList || []).length);
    const ex = Math.min(1, practiceCount(id) / target);
    const f = [tb].concat(hasWb ? [wb] : [], hasEx ? [ex] : []);
    return done ? f.map(() => 1) : f;
  }
  const isDone = (id) => ((App.progress && App.progress.completedIds) || []).includes(id);

  function lessonsOfLevel(code) {
    const lv = (App.curriculum || []).find((l) => l.code === code);
    return lv ? [].concat(...((lv.units || []).map((u) => u.lessons || []))) : [];
  }
  const levelCode = (id) => { const m = ID_RE.exec(id); return m ? `HSK3_${m[1]}` : ''; };
  const levelNo = (id) => { const m = ID_RE.exec(id); return m ? m[1] : ''; };
  const levelName = (id) => `HSK ${levelNo(id)}`;
  const levelZh = (id) => ({ 1: '一级', 2: '二级', 3: '三级' }[levelNo(id)] || '');

  async function ensureCurriculum() {
    if (App.curriculum && App.curriculum.length) return;
    try { const r = await fetch('/api/curriculum'); const j = await r.json(); if (j && j.data) App.curriculum = j.data; } catch (e) { /* neighbours optional */ }
  }
  async function loadLesson(id) {
    await sync(id);
    const r = await fetch(`/api/lessons/${id}`); const j = await r.json();
    if (!j.success || !j.data) throw new Error('not found');
    if (!j.data.workbook && App.wbBuildL1) { const w = App.wbBuildL1(j.data); if (w) j.data.workbook = w; }   // Lesson 1: Workbook expressed as data
    return j.data;
  }

  // The "Back 返回" pill (see the approved button design) — goes to the parent screen.
  const backBtn = (href, attrs) => `<a class="lh-back" href="${href}" ${attrs || ''}>${IC.back}<span>${esc(L('Back', 'Quay lại'))} <span class="zh">返回</span></span></a>`;
  function crumb(id, lesson, tail) {
    const lvl = `<a href="#/curriculum/${levelCode(id)}">${esc(levelName(id))} ${levelZh(id)}</a>`;
    const ls = `<a href="#/lesson/${id}">${esc(L('Lesson', 'Bài'))} ${pad2(lesson.lessonNo)}</a>`;
    return `<div class="lh-topbar" data-no-i18n>${backBtn(tail ? `#/lesson/${id}` : `#/curriculum/${levelCode(id)}`)}<nav class="lh-crumb"><a href="#/curriculum">${T('Learn', '学习', 'Học')}</a><i>›</i>${lvl}<i>›</i>${tail ? ls + '<i>›</i><b>' + tail + '</b>' : `<b>${esc(L('Lesson', 'Bài'))} ${pad2(lesson.lessonNo)}</b>`}</nav></div>`;
  }

  function banner(lesson, mid, right, mascot) {
    return `<section class="lh-banner">
      <img class="lh-banner-m" src="/assets/mascot/${mascot || 'hello'}.png" alt="">
      <div class="lh-banner-c">
        <h1>Lesson ${pad2(lesson.lessonNo)} · <span class="zh">${esc(lesson.titleZh)}</span></h1>
        <p class="lh-py">${esc(lesson.titlePinyin || '')}</p>
        <p class="lh-en">${esc(lesson.titleEn || '')}</p>
        ${mid || ''}
      </div>
      <div class="lh-banner-r">${right || ''}</div>
    </section>`;
  }

  const dots = (states) => `<span class="lh-dots">${states.map((s) => `<i class="${s}">${s === 'done' ? IC.check : ''}</i>`).join('<b></b>')}</span>`;

  // ------------------------------------------------------------------ hub
  // go = { tab, lessonId, chipTabs }: the card opens the Practice screen of THIS lesson (button → `tab`, each chip → its own tab)
  const goPractice = (tab, lessonId) => `window.App.practiceDeepLink={tab:'${tab}',lessonId:'${lessonId}'}`;
  function hubCard(n, cls, name, nameZh, img, sub, chips, btn, href, go) {
    const chip = (c, i) => (go && go.chipTabs ? `<a href="${href}" onclick="${goPractice(go.chipTabs[i], go.lessonId)}"><b>${c[0]}</b><small>${c[1]}</small></a>` : `<span><b>${c[0]}</b><small>${c[1]}</small></span>`);
    return `<article class="lh-card ${cls}">
      <h2><span class="lh-n">${n}</span>${name} <span class="zh">${nameZh}</span></h2>
      <div class="lh-art"><img src="/assets/mascot/${img}.png" alt="" loading="lazy"></div>
      <p class="lh-sub">${sub}</p>
      <div class="lh-chips">${chips.map(chip).join('')}</div>
      <a class="lh-btn solid wide" href="${href}"${go ? ` onclick="${goPractice(go.tab, go.lessonId)}"` : ''}>${btn} ${IC.arrow}</a>
    </article>`;
  }

  const autoTried = new Set();
  async function renderHub(container, id) {
    container.innerHTML = `<div class="loading-spinner">${esc(L('Loading lesson…', 'Đang tải bài học…'))}</div>`;
    let lesson;
    try { [lesson] = await Promise.all([loadLesson(id), ensureCurriculum()]); } catch (e) {
      container.innerHTML = `<div class="app-card">${esc(L('Lesson not found.', 'Không tìm thấy bài học.'))} <a href="#/curriculum">${esc(L('Back', 'Quay lại'))}</a></div>`; return;
    }
    App.activeLesson = lesson;
    const done = isDone(id);
    const hasEx = !!(App.renderLessonExercises && App.renderLessonExercises(lesson));
    const hasWb = !!(App.renderWorkbook && App.renderWorkbook(lesson));
    const texts = Math.max(1, (lesson.conversationsList || []).length);
    const seen = readTexts(id).filter((n) => n <= texts).length;
    const sections = 1 + (hasWb ? 1 : 0) + (hasEx ? 1 : 0);
    const fr = sectionFractions(id, lesson, hasWb, hasEx, done);
    const doneN = fr.filter((x) => x >= 0.999).length;
    // Every section finished but the server doesn't know yet (the Completed flag used to be set only by the old step-by-step page): record it once, then redraw.
    if (!done && fr.length && fr.every((x) => x >= 0.999) && !autoTried.has(id)) {
      autoTried.add(id);
      Promise.resolve(App.completeLesson && App.completeLesson(id)).then(() => { if (location.hash.indexOf(id) >= 0) renderHub(container, id); });
    }
    const list = lessonsOfLevel(levelCode(id));
    const idx = list.findIndex((l) => l.id === id);
    const next = idx >= 0 ? list[idx + 1] : null;

    const status = done
      ? `<span class="lh-status ok">${IC.check} ${T('Completed', '已完成', 'Đã hoàn thành')}</span>`
      : `<span class="lh-status">${T('In progress', '学习中', 'Đang học')}</span>`;
    const mid = `<div class="lh-meta">${status}<span class="lh-sep"></span>${dots(fr.map((x) => (x >= 0.999 ? 'done' : x > 0 ? 'part' : 'todo')))}<small>${sections} ${esc(L('learning sections', 'phần học'))}</small></div>`;

    const cards = [
      hubCard('01', 'tb', 'Textbook', '教材', 'learning', T('Learn the lesson', '学习课文', 'Học bài khóa'),
        [[`${texts}`, `${L('Dialogues', 'Hội thoại')} 对话`], [`${(lesson.vocabList || []).length}`, `${L('Vocabulary', 'Từ vựng')} 生词`], [`${(lesson.grammarList || []).length || '—'}`, `${L('Grammar', 'Ngữ pháp')} 语法`]],
        T('Open Textbook', '打开教材', 'Mở giáo trình'), `#/lesson/${id}/textbook`),
      hasWb ? hubCard('02', 'wb', 'Workbook', '练习册', 'practice', T('Apply what you learned', '巩固所学', 'Vận dụng kiến thức'),
        [[L('Exercises', 'Bài tập'), '习题'], [L('Writing', 'Luyện viết'), '书写'], [L('Answers', 'Đáp án'), '答案解析']],
        T('Open Workbook', '打开练习册', 'Mở sách bài tập'), `#/lesson/${id}/workbook`) : '',
      hasEx ? hubCard('03', 'ex', 'Exercises', '练习', 'cheer', T('Practice and improve', '巩固练习', 'Luyện tập'),
        [[L('Vocabulary', 'Từ vựng'), '词汇'], [L('Listening', 'Nghe'), '听力'], [L('Speaking', 'Nói'), '口语']],
        T('Start Practice', '开始练习', 'Bắt đầu'), `#/practice`, { tab: 'vocab', lessonId: id, chipTabs: ['vocab', 'listening', 'speaking'] }) : '',
    ].join('');

    const pct = fr.length ? Math.round((fr.reduce((a, b) => a + b, 0) / fr.length) * 100) : 0;
    container.innerHTML = `<div class="lh-page">
      ${crumb(id, lesson)}
      ${banner(lesson, mid, '', 'hello')}
      <div class="lh-cards c${1 + (hasWb ? 1 : 0) + (hasEx ? 1 : 0)}">${cards}</div>
      <section class="lh-strip">
        <div class="lh-flow"><span>${T('Textbook', '教材', 'Giáo trình')}</span>${hasWb ? `<i>→</i><span>${T('Workbook', '练习册', 'Bài tập')}</span>` : ''}${hasEx ? `<i>→</i><span>${T('Exercises', '练习', 'Luyện tập')}</span>` : ''}</div>
        <div class="lh-prog"><b>${T('Your progress', '学习进度', 'Tiến độ')}</b><div class="lh-bar"><i style="width:${pct}%"></i></div><span>${doneN} / ${sections} (${pct}%)${seen && !done ? ` · ${esc(L('Texts', 'Bài khóa'))} ${seen}/${texts}` : ''}</span></div>
      </section>
      <div class="lh-foot"><a class="lh-btn ghost" href="#/curriculum/${levelCode(id)}">${IC.back} ${T('All lessons', '全部课程', 'Tất cả bài')}</a>
        ${next ? `<a class="lh-btn solid" href="#/lesson/${next.id}">${T('Next Lesson', '下一课', 'Bài tiếp theo')} ${IC.arrow}</a>` : ''}</div>
    </div>`;
  }

  // ------------------------------------------------------------------ textbook overview
  const TB = (id, part) => `#/lesson/${id}/textbook/${part}`;
  function secCard(n, name, zhName, imgHtml, body, href, btn, done) {
    return `<article class="lh-sec ${done ? 'is-done' : ''}"><div class="lh-sec-img">${imgHtml}</div><div class="lh-sec-b"><h3><span class="lh-n">${n}</span>${name} <span class="zh">${zhName}</span>${done ? `<em class="lh-tick">${IC.check}</em>` : ''}</h3>${body}<a class="lh-btn ghost" href="${href}">${btn} ${IC.arrow}</a></div></article>`;
  }

  async function renderTextbook(container, id) {
    container.innerHTML = `<div class="loading-spinner">${esc(L('Loading…', 'Đang tải…'))}</div>`;
    let lesson;
    try { [lesson] = await Promise.all([loadLesson(id), ensureCurriculum()]); } catch (e) {
      container.innerHTML = `<div class="app-card">${esc(L('Lesson not found.', 'Không tìm thấy bài học.'))}</div>`; return;
    }
    App.activeLesson = lesson;
    const pr = progress(id, lesson), P = pr.p, texts = P.texts;
    const seenList = readTexts(id).filter((n) => n >= 1 && n <= texts), seen = pr.seen;
    const nextText = [...Array(texts)].map((_, i) => i + 1).find((n) => !seenList.includes(n)) || texts;
    const img = (n) => `<img src="/assets/lessons/${id}/dialogue-${n}.jpg" alt="" loading="lazy" onerror="this.style.display='none'">`;
    const art = (k) => `<img src="/assets/lh/${k}.png" alt="" loading="lazy">`;
    const F = pr.flags;

    const items = [];
    if (P.warm) {
      items.push(`<article class="lh-sec lh-opt ${F.warm ? 'is-done' : ''}"><div class="lh-sec-img"><img src="/assets/mascot/idea.png" alt=""></div><div class="lh-sec-b"><h3><span class="lh-n">00</span>Warm-Up <span class="zh">热身</span>${F.warm ? `<em class="lh-tick">${IC.check}</em>` : ''}</h3><p class="lh-note">${esc(L('Match the pictures with the words', 'Nối hình với từ'))}</p><a class="lh-btn ghost" href="${TB(id, 'warmup')}">${T('Start', '开始', 'Bắt đầu')} ${IC.arrow}</a></div></article>`);
    }
    const kz = (n) => '一二三四五六七八九'[n - 1] || n;
    const textBtn = seen >= texts ? T('Review Texts', '复习课文', 'Ôn bài khóa') : (seen ? `${esc(L('Continue Text', 'Tiếp tục bài khóa'))} ${nextText} <span class="zh">继续课文${kz(nextText)}</span>` : `${esc(L('Start Text', 'Bắt đầu bài khóa'))} 1 <span class="zh">开始课文一</span>`);
    const pills = [...Array(texts)].map((_, i) => `<a class="lh-pill ${seenList.includes(i + 1) ? 'done' : i + 1 === nextText ? 'cur' : ''}" href="${TB(id, 'text/' + (i + 1))}">Text ${i + 1} ${seenList.includes(i + 1) ? IC.check : ''}</a>`).join('<i>›</i>');
    items.push(`<article class="lh-text">
      <div class="lh-text-img art">${art('tb-text')}</div>
      <div class="lh-text-b"><h3><span class="lh-n">01</span>Text <span class="zh">课文</span></h3>
        <div class="lh-pills">${pills}</div>
        <p class="lh-note">${seen} ${esc(L('of', 'trên'))} ${texts} ${esc(L('texts completed', 'bài khóa đã hoàn thành'))} · <span class="zh">已完成${seen}/${texts}篇课文</span></p></div>
      <a class="lh-btn solid big" href="${TB(id, 'text/' + nextText)}">${textBtn} ${IC.arrow}</a></article>`);

    const small = [];
    small.push(secCard('02', 'Vocabulary', '生词', art('tb-vocab'), `<p class="lh-note">${P.vocab} ${esc(L('new words', 'từ mới'))} · ${pr.learned}/${P.vocab} ${esc(L('learned', 'đã thuộc'))}</p>`, TB(id, 'vocab'), T('Start', '学习', 'Học'), F.vocab));
    if (P.ce) small.push(secCard('03', esc(L('Comprehensive Exercises', 'Bài tập tổng hợp')), '综合练习', art('tb-vocab'), `<p class="lh-note">${esc(L('Fill in the blanks · Describe pictures', 'Điền từ · Miêu tả tranh'))}</p>`, TB(id, 'compex'), T('Start', '开始', 'Bắt đầu'), F.ce));
    small.push(secCard(P.ce ? '04' : '03', 'Classroom Activity', '课堂活动', art('tb-activity'), `<p class="lh-note">${esc(L('Pair work · Roleplay', 'Làm việc theo cặp · Đóng vai'))}</p>`, TB(id, 'activity'), T('Start', '开始', 'Bắt đầu'), F.act));
    if (P.bonus) small.push(secCard(P.ce ? '05' : '04', 'Xiaoyu’s Bonus Content', '小语的彩蛋', art('tb-bonus'), `<p class="lh-note">${esc(App.bonusNotesData[id] ? App.bonusNotesData[id].title : App.bonusTopics.title(id))}</p>`, TB(id, 'bonus'), T('Watch', '观看', 'Xem'), F.bonus).replace('</div></article>', `<label class="lh-chk"><input type="checkbox" data-lh-bonus="${esc(id)}" ${F.bonus ? 'checked' : ''}> ${esc(L('Mark as completed', 'Đánh dấu đã hoàn thành'))}</label></div></article>`));
    small.push(secCard(String(3 + (P.ce ? 1 : 0) + (P.bonus ? 1 : 0) + 1).padStart(2, '0'), 'Summary', '学习总结', art('tb-summary'), `<p class="lh-note">${esc(L('Key expressions & review', 'Cách diễn đạt chính & ôn tập'))}</p>`, TB(id, 'summary'), T('Review', '复习', 'Ôn tập'), F.sum));

    const flagList = [F.text, F.vocab, F.act, ...(P.ce ? [F.ce] : []), ...(P.bonus ? [F.bonus] : []), F.sum, ...(P.warm ? [F.warm] : [])];
    const fin = flagList.filter(Boolean).length;
    const mid = `<div class="lh-meta"><small>${fin} ${esc(L('of', 'trên'))} ${flagList.length} ${esc(L('sections completed', 'phần đã hoàn thành'))}</small>${dots(flagList.map((f) => (f ? 'done' : 'todo')))}</div>`;
    container.innerHTML = `<div class="lh-page">
      ${crumb(id, lesson, T('Textbook', '教材', 'Giáo trình'))}
      ${banner(lesson, `<p class="lh-sec-name">${T('Textbook', '教材', 'Giáo trình')}</p>` + mid, '', 'learning').replace('class="lh-banner"', 'class="lh-banner art tb"')}
      <div class="lh-path-h"><h2>${T('Learning Path', '学习目录', 'Lộ trình học')}</h2>${P.warm ? `<span class="lh-opt-tag">${T('Warm-Up', '热身', 'Khởi động')} | ${esc(L('Available in selected lessons', 'Có ở một số bài'))}</span>` : ''}</div>
      ${P.warm ? items[0] : ''}
      ${items[P.warm ? 1 : 0]}
      <div class="lh-grid2">${small.join('')}</div>
      <div class="lh-foot"><a class="lh-btn ghost" href="#/lesson/${id}">${IC.back} ${T('Back to Lesson', '返回课程', 'Về bài học')}</a></div>
    </div>`;
    const chk = container.querySelector('[data-lh-bonus]');
    if (chk) chk.onchange = () => { if (chk.checked) add('bonus', id, 1); else wr('bonus', id, []); renderTextbook(container, id); };
  }

  App.renderLessonHub = function (container, id, sub, a, b) {
    if (sub === 'wb' && a && App.renderWorkbookPlayer) return App.renderWorkbookPlayer(container, id, decodeURIComponent(a));
    if ((sub === 'exercises' || sub === 'ex') && App.renderExercisesHub) return App.renderExercisesHub(container, id, sub, a);
    if (sub === 'workbook' && App.renderWorkbookHub) return App.renderWorkbookHub(container, id);
    if (sub === 'textbook' && a && App.renderTextbookPart) return App.renderTextbookPart(container, id, a, b);
    return sub === 'textbook' ? renderTextbook(container, id) : renderHub(container, id);
  };
  App.isHubLesson = (id) => ID_RE.test(id || '');
  App.lh = { backBtn, esc, L, T, pad2, IC, ID_RE, loadLesson, learnedSet, wrongCount, ensureCurriculum, crumb, banner, dots, rd, wr, add, parts, progress, TB, lessonsOfLevel, levelCode };
})();
