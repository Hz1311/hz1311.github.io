/* learn-v2.js — the Learn 学习 screens, drawn like the approved mock-ups:
 *   #/curriculum            "Your Learning Journey": hero + current focus, stage stepper, one section per stage, progress panel
 *   #/curriculum/<LEVEL>    "All 15 Lessons": banner, search + filter chips, lesson card grid
 * Data: App.curriculum (levels > units > lessons) and App.progress (completedIds, nextLesson, streak) — nothing is invented.
 * Replaces App.renderCurriculum; lesson pages and the old unit scroll (App.goToUnit) keep working. */
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.renderCurriculum) return;

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
  const zh = (z) => `<span class="zh">${z}</span>`;
  const T = (en, z, vi) => `${esc(L(en, vi))} ${z ? zh(z) : ''}`;
  const pad2 = (n) => String(n).padStart(2, '0');

  const STAGES = [
    { code: 'FOUNDATION', en: 'Foundation', zh: '基础', vi: 'Nền tảng', sec: ['Foundation & Pronunciation', '基础与语音', 'Nền tảng & Phát âm'], pill: false },
    { code: 'HSK3_1', en: 'HSK 1', zh: '一级', vi: 'HSK 1', sec: ['HSK 1', '一级', 'HSK 1'], pill: true },
    { code: 'HSK3_2', en: 'HSK 2', zh: '二级', vi: 'HSK 2', sec: ['HSK 2', '二级', 'HSK 2'], pill: true },
    { code: 'HSK3_3', en: 'HSK 3', zh: '三级', vi: 'HSK 3', sec: ['HSK 3', '三级', 'HSK 3'], pill: true },
  ];
  const GLYPH = { 'foundation-l1': ['b p m f', 'a o e i'], 'foundation-l2': ['永'], 'foundation-l3': ['1 2 3'], 'foundation-l4': ['词'], 'foundation-l5': ['字'], 'foundation-l6': ['类'], 'foundation-l7': ['节'] };
  const ui = { filter: 'all', q: '', open: {} };

  const ICON = {
    check: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="2" fill="#9CA3AF"/><path d="M6.5 9V7a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="#9CA3AF" stroke-width="2"/></svg>',
    play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>',
    arrow: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    redo: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10a6 6 0 1 1-2-4.5M16 3v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chev: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    list: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 5h12M4 10h12M4 15h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-6 1-9z" fill="#FB923C"/><path d="M12 22a3.5 3.5 0 0 0 3.5-3.5c0-2-2-3-3.5-5-1.5 2-3.5 3-3.5 5A3.5 3.5 0 0 0 12 22z" fill="#FDE68A"/></svg>',
    book: '<svg viewBox="0 0 32 28" aria-hidden="true"><path d="M3 4h10a3 3 0 0 1 3 3v17a3 3 0 0 0-3-3H3z" fill="#A78BFA"/><path d="M29 4H19a3 3 0 0 0-3 3v17a3 3 0 0 1 3-3h10z" fill="#7C3AED"/></svg>',
    bars: '<svg viewBox="0 0 28 24" aria-hidden="true"><rect x="2" y="12" width="6" height="10" rx="2" fill="#8B5CF6"/><rect x="11" y="6" width="6" height="16" rx="2" fill="#A78BFA"/><rect x="20" y="2" width="6" height="20" rx="2" fill="#7C3AED"/></svg>',
  };

  // ---------------------------------------------------------------- data helpers
  const levels = () => (App.curriculum || []).filter((l) => (l.curriculum || 'STANDARD') === 'HSK3');
  const lessonsOf = (lvl) => [].concat(...((lvl && lvl.units) || []).map((u) => u.lessons || []));
  const doneSet = () => new Set((App.progress && App.progress.completedIds) || []);
  const titleEn = (l) => (L(l.titleEn, l.titleVi) || l.titleVi || l.titleEn || '');
  const stageOf = (code) => STAGES.find((s) => s.code === code) || { code, en: String(code).replace('_', ' '), zh: '', vi: String(code).replace('_', ' '), sec: [code, '', code], pill: true };
  const stageName = (s) => L(s.en, s.vi);

  function findNext(lvl, done) { return lessonsOf(lvl).find((l) => !done.has(l.id)) || null; }
  function overallNext(done) {
    const pn = App.progress && App.progress.nextLesson;
    if (pn) { for (const lv of levels()) { const hit = lessonsOf(lv).find((l) => l.id === pn.id); if (hit) return { lesson: hit, level: lv }; } }
    for (const lv of levels()) { const n = findNext(lv, done); if (n) return { lesson: n, level: lv }; }
    return null;
  }

  // ---------------------------------------------------------------- pieces
  function thumb(lvl, l) {
    const FD = { 'foundation-l1': 'fd-1', 'foundation-l2': 'fd-2', 'foundation-l3': 'fd-3' };
    if (FD[l.id]) return `<div class="ln-th ln-th-pic"><img src="/assets/lh/${FD[l.id]}.png" alt="" loading="lazy"></div>`;
    const g = GLYPH[l.id];
    if (g) {
      const inner = g.length === 2
        ? `<span class="ln-keys">${g[0].split(' ').map((k) => `<b>${k}</b>`).join('')}</span><span class="ln-keys">${g[1].split(' ').map((k) => `<b>${k}</b>`).join('')}</span>`
        : `<span class="ln-big zh">${g[0]}</span>`;
      return `<div class="ln-th ln-th-art">${inner}</div>`;
    }
    return `<div class="ln-th"><img src="/assets/lessons/${esc(l.id)}/dialogue-1.jpg" alt="" loading="lazy" onerror="this.remove()"><i class="ln-fallback"></i></div>`;
  }

  function status(l, done, nextId) {
    if (done.has(l.id)) return { cls: 'done', label: T('Completed', '已完成', 'Đã hoàn thành') };
    if (l.id === nextId) return { cls: 'next', label: T('Up Next', '接下来', 'Tiếp theo') };
    return { cls: 'todo', label: T('Not Started', '未开始', 'Chưa học') };
  }

  function btn(l, st) {
    if (st.cls === 'done') return `<a class="ln-btn ghost" href="#/lesson/${esc(l.id)}">${ICON.redo} ${T('Review', '复习', 'Ôn lại')}</a>`;
    return `<a class="ln-btn solid" href="#/lesson/${esc(l.id)}">${T('Start', '开始', 'Bắt đầu')} ${ICON.arrow}</a>`;
  }

  // pinyin of a lesson title only ("Bài 2: 我叫李文 (Wǒ jiào Lǐ Wén)" -> "Wǒ jiào Lǐ Wén")
  const pinyinOf = (l) => l.titlePinyin || ((/\(([^()]*)\)\s*$/.exec(titleEn(l)) || [])[1] || '');

  // compact card used on the hub (Foundation row, level preview)
  function card(lvl, l, done, nextId, big) {
    const st = status(l, done, nextId);
    const badge = st.cls === 'done' ? `<span class="ln-badge done">${ICON.check.replace('#fff', '#16A34A')} ${st.label}</span>`
      : st.cls === 'next' ? `<span class="ln-badge next">${st.label}</span>` : `<span class="ln-badge todo"><i></i>${st.label}</span>`;
    const found = lvl.code === 'FOUNDATION';
    const h = found ? `<span class="ln-no">${pad2(l.lessonNo)}</span> · ${esc(titleEn(l))}${l.titleZh && titleEn(l).includes(l.titleZh) ? '' : ' ' + zh(esc(l.titleZh || ''))}`
      : `${esc(L('Lesson', 'Bài'))} ${pad2(l.lessonNo)} · <span class="zh">${esc(l.titleZh || '')}</span>`;
    return `<article class="ln-card ${st.cls} ${big ? 'big' : ''}">${thumb(lvl, l)}
      <div class="ln-card-b"><h4>${h}</h4>${found ? '' : `<p class="ln-sub">${esc(pinyinOf(l))}</p>`}${badge}${btn(l, st)}</div></article>`;
  }

  function stepper(done) {
    const lv = levels(); const cur = (lv.find((x) => lessonsOf(x).length && lessonsOf(x).some((l) => !done.has(l.id))) || {}).code;
    return `<div class="ln-steps" role="list">${STAGES.map((s) => {
      const x = lv.find((q) => q.code === s.code); const ls = lessonsOf(x);
      const all = ls.length && ls.every((l) => done.has(l.id));
      const st = !ls.length ? 'lock' : all ? 'done' : s.code === cur ? 'cur' : 'todo';
      const dot = st === 'done' ? ICON.check : st === 'lock' ? ICON.lock : st === 'cur' ? '<i></i>' : '';
      const label = s.pill && st === 'cur' ? `<span class="ln-pill">${esc(stageName(s))} ${zh(s.zh)}</span>` : `<span>${esc(stageName(s))} ${zh(s.zh)}</span>`;
      return `<div class="ln-step ${st}" role="listitem"><div class="ln-dot">${dot}</div>${label}</div>`;
    }).join('')}</div>`;
  }

  function hero(done) {
    const nx = overallNext(done); const l = nx && nx.lesson; const lv = nx && nx.level;
    const focus = l
      ? `<div class="ln-focus"><span class="ln-tag">${T('Current Focus', '当前学习', 'Đang học')}</span>
          <h3>${esc(stageName(stageOf(lv.code)))} / ${esc(L('Lesson', 'Bài'))} ${pad2(l.lessonNo)}</h3><div class="ln-focus-zh zh">${esc(l.titleZh || '')}</div>
          <a class="ln-btn solid wide" href="#/lesson/${esc(l.id)}">${T('Start Lesson', '开始学习', 'Vào học')} ${ICON.arrow}</a></div>`
      : `<div class="ln-focus"><span class="ln-tag">${T('All done', '全部完成', 'Hoàn thành')}</span><h3>${esc(L('You finished every lesson!', 'Bạn đã học xong mọi bài!'))}</h3></div>`;
    return `<section class="ln-hero"><div class="ln-hero-t">
        <h1>${T('Your Learning Journey', '我的学习之旅', 'Hành trình học của bạn')}</h1>
        <p>${STAGES.map((s) => esc(stageName(s))).join(' <i>→</i> ')}</p>
        <a class="ln-btn solid big" href="${l ? '#/lesson/' + esc(l.id) : '#/progress'}"><span class="ln-play">${ICON.play}</span> ${T('Continue Learning', '继续学习', 'Tiếp tục học')} ${ICON.arrow}</a></div>
      <img class="ln-hero-m" src="/assets/mascot/learning.png" alt="">${focus}</section>`;
  }

  function section(s, lvl, done, nextAll) {
    const ls = lessonsOf(lvl); if (!ls.length) return '';
    const dn = ls.filter((l) => done.has(l.id)).length; const pct = Math.round(dn / ls.length * 100);
    const open = ui.open[s.code] !== false;
    const nextId = nextAll && nextAll.lesson.id;
    let body;
    // completed lessons stay hidden: only the lesson being studied and the one after it; "View all" lists everything
    const n = ls.findIndex((l) => !done.has(l.id));
    const win = n < 0 ? [] : ls.slice(n, n + 2);
    const all = `<a class="ln-all" href="#/curriculum/${esc(lvl.code)}">${ICON.list} ${T(`View all ${ls.length} lessons`, `查看全部${ls.length}课`, `Xem tất cả ${ls.length} bài`)} ${ICON.arrow}</a>`;
    if (s.code === 'FOUNDATION') body = `${win.length ? `<div class="ln-row3">${win.map((l) => card(lvl, l, done, nextId)).join('')}</div>` : ''}${all}`;
    else body = `${win.length ? `<div class="ln-row2">${win.map((l) => card(lvl, l, done, nextId, true)).join('')}</div>` : ''}${all}`;
    const head = s.code === 'FOUNDATION'
      ? `<h2><i class="ln-medal"></i>${T(s.sec[0], s.sec[1], s.sec[2])}</h2><span class="ln-count">${dn}/${ls.length} ${esc(L('lessons completed', 'bài đã xong'))}</span>`
      : `<h2><i class="ln-medal"></i>${esc(L(s.sec[0], s.sec[2]))} <span class="zh">· ${s.sec[1]}</span></h2><span class="ln-chip">${ls.length} ${esc(L('lessons', 'bài'))} ${zh(`共${ls.length}课`)}</span>
         <span class="ln-spacer"></span><span class="ln-frac">${dn}/${ls.length} ${esc(L('lessons completed', 'bài đã xong'))}</span><span class="ln-mbar"><i style="width:${Math.max(pct, dn ? 3 : 0)}%"></i></span><span class="ln-pct">(${pct}%)</span>`;
    return `<section class="ln-sec ${open ? 'open' : ''}" data-ln-sec="${esc(s.code)}"><header class="ln-sec-h">${head}<button type="button" class="ln-tgl" data-ln="toggle" data-code="${esc(s.code)}" aria-label="toggle">${ICON.chev}</button></header>
      <div class="ln-sec-b">${body}</div></section>`;
  }

  function side(done) {
    const ls = [].concat(...levels().map(lessonsOf)); const total = ls.length; const dn = ls.filter((l) => done.has(l.id)).length;
    const pct = total ? Math.round(dn / total * 100) : 0; const nx = overallNext(done); const st = (App.progress && App.progress.streak) || 0;
    const C = 2 * Math.PI * 52;
    return `<aside class="ln-side"><section class="ln-pcard"><h3>${T('Your Learning Progress', '学习进度', 'Tiến độ học tập')}</h3>
        <div class="ln-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#EDE9FE" stroke-width="12"/><circle cx="60" cy="60" r="52" fill="none" stroke="#7C3AED" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/></svg><b>${pct}%</b></div>
        <div class="ln-mini"><i>${ICON.book}</i><span>${T('Lessons completed', '已完成课程', 'Bài đã hoàn thành')}</span><b>${dn}</b></div>
        <div class="ln-mini"><i>${ICON.flame}</i><span>${T('Study streak', '连续学习', 'Chuỗi ngày học')}</span><b>${st} ${esc(L(st === 1 ? 'day' : 'days', 'ngày'))}<small class="zh">${st}天</small></b></div>
        <hr><h3 class="ln-h3s">${T('Next milestone', '下一个目标', 'Mục tiêu tiếp theo')}</h3>
        <div class="ln-mile"><img src="/assets/mascot/success.png" alt=""><b>${nx ? esc(L('Complete Lesson', 'Hoàn thành Bài')) + ' ' + pad2(nx.lesson.lessonNo) : esc(L('All lessons complete', 'Đã xong mọi bài'))}</b>${nx ? `<span class="zh">完成第 ${pad2(nx.lesson.lessonNo)} 课</span>` : ''}</div>
        <a class="ln-btn ghost wide" href="#/progress">${ICON.bars} ${T('View Progress', '查看进度', 'Xem tiến độ')}</a></section></aside>`;
  }

  // ---------------------------------------------------------------- screens
  function hub(container) {
    const done = doneSet(); const nx = overallNext(done);
    // finished levels go to the bottom (the original order is kept inside each group)
    const finished = (s) => { const lvl = levels().find((x) => x.code === s.code); const ls = lvl ? lessonsOf(lvl) : []; return ls.length > 0 && ls.every((l) => done.has(l.id)); };
    const ordered = [...STAGES.filter((s) => !finished(s)), ...STAGES.filter(finished)];
    const secs = ordered.map((s) => { const lvl = levels().find((x) => x.code === s.code); return lvl ? section(s, lvl, done, nx) : ''; }).join('');
    container.innerHTML = `<div class="ln-page one"><div class="ln-main">${hero(done)}${stepper(done)}${secs}</div></div>`;
  }

  function lessonCard(lvl, l, done, nextId) {
    const st = status(l, done, nextId);
    const mark = st.cls === 'done' ? `<span class="ln-badge done">${ICON.check.replace('#fff', '#16A34A')} ${st.label}</span>` : st.cls === 'next' ? `<span class="ln-badge next">${st.label}</span>` : `<span class="ln-badge todo"><i></i>${st.label}</span>`;
    return `<article class="ln-gc ${st.cls}">${thumb(lvl, l)}<div class="ln-gc-b"><div class="ln-gc-t"><span class="ln-no">${pad2(l.lessonNo)}</span><h4>${esc(l.titleZh || '')}</h4></div>
      <p class="ln-sub">${esc(titleEn(l))}</p><div class="ln-gc-f">${mark}${btn(l, st)}</div></div></article>`;
  }

  function filtered(ls, done) {
    const q = ui.q.trim().toLowerCase();
    return ls.filter((l) => {
      if (ui.filter === 'done' && !done.has(l.id)) return false;
      if (ui.filter === 'todo' && done.has(l.id)) return false;
      if (!q) return true;
      return [l.titleZh, l.titleEn, l.titleVi, l.titlePinyin, String(l.lessonNo), pad2(l.lessonNo)].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }

  function grid(lvl, done, nextId) {
    const ls = filtered(lessonsOf(lvl), done);
    return ls.length ? ls.map((l) => lessonCard(lvl, l, done, nextId)).join('') : `<div class="ln-empty">${esc(L('No lessons match.', 'Không có bài nào phù hợp.'))}</div>`;
  }

  function levelPage(container, code) {
    const lvl = levels().find((x) => x.code === code);
    if (!lvl) { window.location.hash = '#/curriculum'; return; }
    const s = stageOf(code); const done = doneSet(); const all = lessonsOf(lvl); const dn = all.filter((l) => done.has(l.id)).length;
    const pct = all.length ? Math.round(dn / all.length * 100) : 0; const nxt = findNext(lvl, done); const nextId = nxt && nxt.id;
    container.innerHTML = `<div class="ln-page one"><div class="ln-main">
      <nav class="ln-crumb"><a href="#/" aria-label="Home">⌂</a><i>›</i><a href="#/curriculum">${T('Learn', '学习', 'Học')}</a><i>/</i><a href="#/curriculum">${esc(stageName(s))}${s.zh ? '·' + s.zh : ''}</a><i>/</i><b>${T('All Lessons', '全部课程', 'Tất cả bài')}</b></nav>
      <section class="ln-banner"><img src="/assets/mascot/hello.png" alt=""><div class="ln-banner-t"><h1>${esc(stageName(s))} · ${esc(L(`All ${all.length} Lessons`, `Tất cả ${all.length} bài`))} <span class="zh">· 全部${all.length}课</span></h1>
        <p>${dn} ${esc(L('of', '/'))} ${all.length} ${esc(L('completed', 'đã xong'))} · <span class="zh">已完成${dn}/${all.length}课</span></p><div class="ln-bar"><i style="width:${Math.max(pct, dn ? 3 : 0)}%"></i></div></div><b class="ln-bpct">${pct}%</b>
        ${nxt ? `<a class="ln-btn solid big" href="#/lesson/${esc(nxt.id)}"><span class="ln-play">${ICON.play}</span> ${esc(L('Continue Lesson', 'Tiếp tục Bài'))} ${pad2(nxt.lessonNo)} <span class="zh">· 继续第${pad2(nxt.lessonNo)}课</span></a>` : ''}</section>
      <div class="ln-tools"><label class="ln-search">${ICON.search}<input type="search" data-ln="q" value="${esc(ui.q)}" placeholder="${esc(L('Search lessons', 'Tìm bài học'))} · 搜索课程"></label>
        <div class="ln-chips" role="tablist">${[['all', `${esc(L('All', 'Tất cả'))} ${all.length} ${zh('全部')}`], ['done', `${ICON.check.replace('#fff', '#16A34A')} ${T('Completed', '已完成', 'Đã xong')}`], ['todo', `<i class="ln-ring0"></i> ${T('Not Started', '未开始', 'Chưa học')}`]]
          .map(([k, h]) => `<button type="button" class="ln-chip2 ${ui.filter === k ? 'on' : ''}" data-ln="filter" data-k="${k}">${h}</button>`).join('')}</div></div>
      <div class="ln-grid" id="ln-grid">${grid(lvl, done, nextId)}</div>
      <p class="ln-foot">${T('Choose a lesson to begin', '选择课程开始学习', 'Chọn một bài để bắt đầu')}</p></div></div>`;
  }

  // ---------------------------------------------------------------- entry
  App.renderCurriculum = function (container) {
    if (!container) return;
    if (!App.curriculum || !App.curriculum.length) { container.innerHTML = `<div class="loading-spinner">${esc(L('Loading…', 'Đang tải…'))}</div>`; return; }
    const m = (window.location.hash || '').match(/^#\/curriculum\/([A-Za-z0-9_]+)/);
    const draw = () => { if (m) levelPage(container, m[1]); else hub(container); };
    draw();
    container.onclick = (e) => {
      const t = e.target.closest && e.target.closest('[data-ln]'); if (!t) return;
      const act = t.dataset.ln;
      if (act === 'toggle') { const c = t.dataset.code; ui.open[c] = ui.open[c] === false; const sec = t.closest('.ln-sec'); if (sec) sec.classList.toggle('open', ui.open[c] !== false); }
      else if (act === 'filter') { ui.filter = t.dataset.k; draw(); }
    };
    container.oninput = (e) => {
      const t = e.target.closest && e.target.closest('[data-ln="q"]'); if (!t || !m) return;
      ui.q = t.value; const lvl = levels().find((x) => x.code === m[1]); const g = document.getElementById('ln-grid');
      if (lvl && g) { const nx = findNext(lvl, doneSet()); g.innerHTML = grid(lvl, doneSet(), nx && nx.id); }
    };
    const target = App._scrollToUnit; App._scrollToUnit = null; void target;
  };
})();
