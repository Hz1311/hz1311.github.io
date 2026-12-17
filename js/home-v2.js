/* home-v2.js — the Home 首页 dashboard, drawn like the approved mock-up:
 *   greeting, "Continue learning" hero, 4 stat cards, Your Learning Path, Quick Practice,
 *   Weekly progress, Today's goal and Daily Challenge.
 * Every number comes from GET /api/progress (derived on the server from the learner's own records, see lib/home-stats.js).
 * Replaces App.renderHome; the old Vietnamese-only dashboard in app.js stays as a fallback. */
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.renderHome) return;

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
  const zh = (z) => `<span class="zh">${z}</span>`;
  const T = (en, z, vi) => `${L(en, vi)} ${z ? zh(z) : ''}`;
  const T2 = (en, z, vi) => `${L(en, vi)}${z ? `<span class="zh hm-zhline">${z}</span>` : ''}`; // Chinese label on its own line
  const pad2 = (n) => String(n).padStart(2, '0');
  const clip = (s, n) => { const t = String(s == null ? '' : s); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

  const art = () => (window.GameUI && window.GameUI.art) || {};

  // ---------------------------------------------------------------- small illustrations (inline SVG, no image files)
  const ICON = {
    books: '<svg viewBox="0 0 64 56" aria-hidden="true"><rect x="6" y="36" width="46" height="14" rx="3" fill="#7C3AED"/><rect x="10" y="22" width="42" height="14" rx="3" fill="#A78BFA"/><rect x="4" y="8" width="38" height="14" rx="3" fill="#C4B5FD"/><text x="14" y="46" font-size="9" font-weight="800" fill="#fff" font-family="Inter,sans-serif">HSK</text><circle cx="52" cy="14" r="4" fill="#F9A8D4"/></svg>',
    cards: '<svg viewBox="0 0 64 56" aria-hidden="true"><rect x="6" y="14" width="34" height="34" rx="5" fill="#EDE9FE" stroke="#C4B5FD" stroke-width="2" transform="rotate(-8 23 31)"/><rect x="20" y="8" width="36" height="36" rx="5" fill="#fff" stroke="#A78BFA" stroke-width="2.5"/><text x="38" y="33" text-anchor="middle" font-size="18" font-weight="700" fill="#6D28D9" font-family="Noto Sans SC,sans-serif">汉字</text></svg>',
    target: '<svg viewBox="0 0 64 56" aria-hidden="true"><circle cx="30" cy="30" r="22" fill="#EDE9FE" stroke="#8B5CF6" stroke-width="4"/><circle cx="30" cy="30" r="14" fill="#fff" stroke="#A78BFA" stroke-width="4"/><circle cx="30" cy="30" r="6" fill="#7C3AED"/><path d="M30 30 L52 8" stroke="#F43F8E" stroke-width="4" stroke-linecap="round"/><path d="M46 6 l8 2 -2 8" fill="none" stroke="#F43F8E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    calendar: '<svg viewBox="0 0 64 56" aria-hidden="true"><rect x="8" y="10" width="46" height="40" rx="7" fill="#fff" stroke="#A78BFA" stroke-width="3"/><rect x="8" y="10" width="46" height="12" rx="7" fill="#8B5CF6"/><path d="M20 4v10M42 4v10" stroke="#6D28D9" stroke-width="4" stroke-linecap="round"/><path d="M31 46c-7 0-10-5-8-10 1-3 3-4 3-8 3 2 5 5 5 8 2-1 3-3 3-5 4 4 5 15-3 15z" fill="#FB923C"/><path d="M31 46c-3 0-4-3-3-5 1 1 2 1 3 0 1 1 2 3 0 5z" fill="#FDE68A"/></svg>',
    chart: '<svg viewBox="0 0 28 24" aria-hidden="true"><rect x="2" y="12" width="6" height="10" rx="2" fill="#8B5CF6"/><rect x="11" y="6" width="6" height="16" rx="2" fill="#A78BFA"/><rect x="20" y="2" width="6" height="20" rx="2" fill="#C4B5FD"/></svg>',
    trophy: '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M8 3h16v9a8 8 0 0 1-16 0z" fill="#FFC72C" stroke="#D99A00" stroke-width="1.5"/><path d="M8 6H3c0 6 2 9 6 10M24 6h5c0 6-2 9-6 10" fill="none" stroke="#D99A00" stroke-width="2"/><rect x="13" y="19" width="6" height="5" fill="#D99A00"/><rect x="9" y="24" width="14" height="4" rx="1.5" fill="#FFC72C" stroke="#D99A00" stroke-width="1.2"/></svg>',
    flag: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="#EDE9FE" stroke="#8B5CF6" stroke-width="2.5"/><circle cx="14" cy="14" r="6" fill="#fff" stroke="#A78BFA" stroke-width="2.5"/><circle cx="14" cy="14" r="2.4" fill="#7C3AED"/></svg>',
    clipboard: '<svg viewBox="0 0 84 76" aria-hidden="true"><rect x="10" y="10" width="52" height="60" rx="8" fill="#fff" stroke="#A78BFA" stroke-width="3"/><rect x="24" y="4" width="24" height="12" rx="5" fill="#C4B5FD"/><g fill="none" stroke="#8B5CF6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 30l4 4 7-8M20 46l4 4 7-8"/></g><g stroke="#DDD6FE" stroke-width="4" stroke-linecap="round"><path d="M38 30h16M38 46h16M20 62h34"/></g><path d="M58 60l18-30 6 4-18 30-8 2z" fill="#FDBA74" stroke="#EA8C3C" stroke-width="2"/></svg>',
  };

  const LEVEL_LABEL = (code) => (/^HSK3_(\d)$/.test(code) ? `HSK ${code.slice(-1)}` : code === 'FOUNDATION' ? L('Foundation', 'Nền tảng') : String(code || '').replace('_', ' '));
  const GLYPH = { 'foundation-l1': 'ā', 'foundation-l2': '永', 'foundation-l3': '123', 'foundation-l4': '词', 'foundation-l5': '字', 'foundation-l6': '类', 'foundation-l7': '节' };
  const GREET = { morning: ['Good morning', '早上好', 'Chào buổi sáng'], afternoon: ['Good afternoon', '下午好', 'Chào buổi chiều'], evening: ['Good evening', '晚上好', 'Chào buổi tối'] };
  const TILES = [
    { tab: 'vocab', en: 'Vocabulary', zh: '词汇', vi: 'Từ vựng', img: 'art-vocab', d: ['Build and review your word bank.', '积累与复习词汇。', 'Xây dựng và ôn lại vốn từ của bạn.'] },
    { tab: 'listening', en: 'Listening', zh: '听力', vi: 'Nghe', img: 'art-listen', d: ['Practice listening with real Chinese.', '通过真实语境练习听力。', 'Luyện nghe với tiếng Trung thực tế.'] },
    { tab: 'speaking', en: 'Speaking', zh: '口语', vi: 'Nói', img: 'art-speak', d: ['Improve your spoken Chinese.', '提升中文口语表达。', 'Cải thiện khả năng nói tiếng Trung.'] },
    { tab: 'exam', en: 'HSK Exam', zh: '模拟考试', vi: 'Thi thử HSK', img: 'art-exam', d: ['Try a timed test and check your level.', '进行限时模拟考试，检测学习水平。', 'Thi thử có tính giờ để kiểm tra trình độ.'] },
  ];

  const titleOf = (x) => (x ? (x.titleEn || x.titleVi || '') : '');

  // ---------------------------------------------------------------- sections
  function greeting() {
    const h = new Date().getHours();
    const g = GREET[h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'];
    const name = (App.user && App.user.name) || '';
    return `<header class="hm-greet"><i></i><div>
      <h1>${esc(L(g[0], g[2]))}${name ? ', ' + esc(name) : ''}! <span class="hm-dot">·</span> <span class="zh">${g[1]}！</span></h1>
      <p>${esc(L('Keep up the great progress! A little Chinese every day takes you further!', 'Cứ giữ vững phong độ nhé! Mỗi ngày học một chút tiếng Trung sẽ đưa bạn đi xa hơn!'))} <span class="hm-dot">·</span> <span class="zh">继续加油！每天学一点中文，离目标更近一步！</span></p></div></header>`;
  }

  function hero(pr) {
    const nl = pr.nextLesson;
    const pct = pr.currentLevel ? pr.currentLevel.percent : pr.lessonPercent;
    const head = nl ? `${esc(LEVEL_LABEL(nl.levelCode))} <span class="hm-dot">·</span> ${L('Lesson', 'Bài')} ${pad2(nl.lessonNo)}` : esc(L('All lessons complete!', 'Bạn đã học xong mọi bài!'));
    const sub = nl ? `${esc(clip(titleOf(nl), 44))} <span class="hm-dot">·</span> ${zh(esc(nl.titleZh || ''))}` : '';
    return `<section class="hm-hero">
      ${art().BLOSSOM || ''}
      <div class="hm-hero-mascot" aria-hidden="true"><img src="/assets/mascot/learning.png" alt=""><div class="hm-book zh">汉字</div></div>
      <div class="hm-hero-main">
        <h2><i></i>${head}</h2>
        ${sub ? `<p>${sub}</p>` : ''}
        <div class="hm-progress"><div class="hm-pbar"><i style="width:${Math.max(pct, 3)}%"></i></div><b>${pct}% ${L('Complete', 'hoàn thành')}</b></div>
        <a class="hm-cta" href="${nl ? '#/lesson/' + esc(nl.id) : '#/curriculum'}" data-hm="continue"><span aria-hidden="true">▶</span> ${T(pr.completedLessons ? 'Continue Learning' : 'Start Learning', '继续学习', pr.completedLessons ? 'Tiếp tục học' : 'Bắt đầu học')} <span aria-hidden="true">›</span></a>
      </div>
      <div class="hm-scroll" aria-hidden="true"><div class="hm-scroll-paper"><small>${nl ? pad2(nl.lessonNo) : '✓'}</small><b class="zh">${esc(nl ? clip(nl.titleZh || '', 6) : '完成')}</b></div><i class="hm-brush">🖌️</i></div>
    </section>`;
  }

  function stats(pr) {
    const cur = pr.currentLevel || { completed: pr.completedLessons, total: pr.totalLessons };
    const items = [
      [ICON.books, T2('Lessons completed', '完成课程', 'Bài đã hoàn thành'), `${cur.completed}/${cur.total}`, '#/curriculum'],
      [ICON.cards, T2('Words learned', '已学词汇', 'Từ đã học'), String(pr.wordsKnown != null ? pr.wordsKnown : pr.learnedWords), 'practice:vocab'],
      [ICON.target, T2('Practice accuracy', '练习正确率', 'Độ chính xác'), pr.accuracyPercent == null ? '—' : `${pr.accuracyPercent}%`, 'practice:vocab'],
      [ICON.calendar, T2('Study streak', '学习连续天数', 'Chuỗi ngày học'), `${pr.streak} ${L(pr.streak === 1 ? 'day' : 'days', 'ngày')}`, 'practice:vocab'],
    ];
    return `<div class="hm-stats">${items.map(([ic, label, v, to]) => { const inner = `<span class="hm-stat-ic">${ic}</span><div><small>${label}</small><b>${v}</b></div>`; return to.indexOf('practice:') === 0 ? `<button type="button" class="hm-stat hm-link" data-hm="practice" data-tab="${to.slice(9)}">${inner}</button>` : `<a class="hm-stat hm-link" href="${to}">${inner}</a>`; }).join('')}</div>`;
  }

  function path(pr) {
    const rows = (pr.learningPath || []).map((l) => {
      const glyph = GLYPH[l.id] || (l.titleZh ? l.titleZh.charAt(0) : String(l.lessonNo));
      const status = l.status === 'done' ? `<span class="hm-status done">✓ ${T('Completed', '已完成', 'Đã xong')}</span>`
        : l.status === 'current' ? `<span class="hm-status cur"><i></i>${T('In Progress', '学习中', 'Đang học')}</span>` : `<span class="hm-status todo">${T('Up next', '即将学习', 'Sắp tới')}</span>`;
      return `<div class="hm-step ${l.status}"><span class="hm-node">${l.status === 'done' ? '✓' : ''}</span>
        <a class="hm-lesson" href="#/lesson/${esc(l.id)}"><span class="hm-tile ${glyph.length > 1 ? 'small' : ''} zh">${esc(glyph)}</span>
          <span class="hm-ltxt"><b>${L('Lesson', 'Bài')} ${pad2(l.lessonNo)}</b><small>${esc(clip(titleOf(l), 30))} <span class="hm-dot">·</span> ${zh(esc(l.titleZh || ''))}</small></span>
          ${status}${l.status === 'current' ? `<span class="hm-go">${T('Continue', '继续学习', 'Tiếp tục')} ›</span>` : ''}</a></div>`;
    }).join('');
    return `<section class="hm-card hm-path"><h3><i></i><span class="hm-h3t">${T('Your Learning Path', '我的学习路径', 'Lộ trình học của bạn')}</span></h3>
      <div class="hm-steps">${rows || `<p class="hm-empty">${L('No lessons yet.', 'Chưa có bài học.')}</p>`}</div>
      <a class="hm-more" href="#/curriculum">${L('See the whole path', 'Xem toàn bộ lộ trình')} →</a></section>`;
  }

  function quick() {
    const tiles = TILES.map((t) => `<button type="button" class="hm-tile2" data-hm="practice" data-tab="${t.tab}">
      <img src="/assets/practice/${t.img}.png" alt=""><span><b>${L(t.en, t.vi)} ${zh(t.zh)}</b><small>${esc(L(t.d[0], t.d[2]))}</small><small class="zh">${t.d[1]}</small></span></button>`).join('');
    return `<section class="hm-card hm-quick"><h3><i></i><span class="hm-h3t">${T('Quick Practice', '快速练习', 'Luyện tập nhanh')}</span></h3><div class="hm-tiles">${tiles}</div></section>`;
  }

  function weekly(pr) {
    const bars = pr.weekBars || [];
    const n = bars.filter((b) => b.active).length;
    return `<section class="hm-card hm-week"><h3><span class="hm-ico">${ICON.chart}</span><span class="hm-h3t">${T('Weekly progress', '每周进度', 'Tiến độ tuần')}</span></h3>
      <div class="hm-weekbox"><div class="hm-weeknum"><b>${n}</b> ${L('of 7 days', 'trên 7 ngày')}<small class="zh">本周已学习 ${n} 天</small></div><img src="/assets/mascot/cheer.png" alt="" class="hm-weekmascot"></div>
      <div class="hm-chart" role="img" aria-label="${esc(L(`${n} of 7 days active this week`, `${n} trên 7 ngày có học trong tuần`))}">${bars.map((b) => `<div class="hm-col"><span class="hm-barwrap" data-tip="${b.xp == null ? b.count : b.xp + ' XP'}"><i class="${b.active ? 'on' : ''} ${b.isToday ? 'today' : ''}" style="height:${b.height}%" title="${b.xp == null ? b.count + ' ' + esc(L('activities', 'hoạt động')) : b.xp + ' XP'}"></i></span><em class="${b.isToday ? 'today' : ''}">${b.label}</em></div>`).join('')}</div></section>`;
  }

  function goal(pr) {
    const g = pr.goals || { percent: 0, goals: [] };
    const R = 54; const C = 2 * Math.PI * R;
    const text = {
      practice: (x) => [L(`Complete ${x.target} practice sets.`, `Hoàn thành ${x.target} bài luyện tập.`), `完成 ${x.target} 套练习。`],
      words: (x) => [L(`Review ${x.target} words.`, `Ôn ${x.target} từ vựng.`), `复习 ${x.target} 个词汇。`],
      sets: () => [L('Do 1 practice set.', 'Làm 1 bộ luyện tập.'), '完成 1 套练习。'],
    };
    const items = g.goals.map((x) => { const [en, z] = text[x.key](x); const act = 'data-hm="practice" data-tab="vocab"'; return `<li class="${x.complete ? 'done' : ''}"><button type="button" class="hm-goalbtn" ${act}><span class="hm-check">${x.complete ? '✓' : ''}</span><span>${esc(en)}<small class="zh">${z}</small></span></button></li>`; }).join('');
    return `<section class="hm-card hm-goal"><h3><span class="hm-ico">${ICON.flag}</span><span class="hm-h3t">${T('Today’s goal', '今日目标', 'Mục tiêu hôm nay')}</span></h3>
      <div class="hm-goalbox"><div class="hm-ring"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="${R}" fill="none" stroke="#EDE9FE" stroke-width="14"/><circle cx="64" cy="64" r="${R}" fill="none" stroke="#7C3AED" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(C * g.percent) / 100} ${C}" transform="rotate(-90 64 64)"/></svg><b>${g.percent}%</b></div>
      <ul>${items}</ul></div>${g.allDone ? `<p class="hm-allgood">🎉 ${T('All goals complete today!', '今日目标全部完成！', 'Đã hoàn thành mọi mục tiêu hôm nay!')}</p>` : ''}</section>`;
  }

  function challenge(pr) {
    const c = pr.challenge || { target: 10, done: 0, complete: false };
    return `<section class="hm-card hm-chal"><h3><span class="hm-ico">${ICON.trophy}</span><span class="hm-h3t">${T('Daily Challenge', '每日挑战', 'Thử thách hằng ngày')}</span></h3>
      <div class="hm-chalbox"><span class="hm-clip">${ICON.clipboard}</span><div><b>${esc(L(`Review ${c.target} words.`, `Ôn ${c.target} từ vựng.`))}</b><small class="zh">复习 ${c.target} 个词汇。</small>
        <p class="hm-chalprog">${c.done} / ${c.target}${c.complete ? ' · ' + esc(L('tap to practise more', 'bấm để luyện thêm')) : ''}</p></div></div>
      <button type="button" class="hm-cta2 ${c.complete ? 'done' : ''}" data-hm="practice" data-tab="vocab" data-limit="${c.target}"><span aria-hidden="true">${c.complete ? '✓' : '▶'}</span> ${c.complete ? T('Completed', '已完成', 'Đã hoàn thành') : T('Start Challenge', '开始挑战', 'Bắt đầu thử thách')}</button></section>`;
  }

  // ---------------------------------------------------------------- page
  const EMPTY = { streak: 0, level: 1, completedLessons: 0, totalLessons: 0, lessonPercent: 0, learnedWords: 0, accuracyPercent: null, weekBars: [], goals: { percent: 0, goals: [] }, challenge: null, learningPath: [], nextLesson: null, currentLevel: null };

  function html(pr) {
    return `<div class="hm" data-no-i18n>
      <nav class="hm-crumb" aria-label="breadcrumb"><span aria-hidden="true">🏠</span><span>›</span><b>${T('Home', '首页', 'Trang chủ')}</b></nav>
      ${greeting()}
      <div class="hm-grid">
        <div class="hm-left">${hero(pr)}${stats(pr)}<div class="hm-two">${path(pr)}${quick()}</div></div>
        <aside class="hm-right">${weekly(pr)}${goal(pr)}${challenge(pr)}</aside>
      </div></div>`;
  }

  App.homeOpenPractice = function (tab, limit) {
    const nl = App.progress && App.progress.nextLesson;
    App.practiceDeepLink = { tab, lessonId: nl && nl.id, limit: limit || 0 };
    if (tab === 'vocab' && limit && App.vocabPractice) { App.vocabPractice.wantMode = 'mixed'; App.vocabPractice.wantLimit = limit; } // Daily Challenge: straight into a 10-question mixed set
    if (window.location.hash === '#/practice') App.handleRoute(); else window.location.hash = '#/practice';
  };

  let lastJson = '';
  App.renderHome = function (container) {
    const draw = () => { const pr = Object.assign({}, EMPTY, App.progress || {}); lastJson = JSON.stringify(pr); container.innerHTML = html(pr); };
    draw();
    container.onclick = (e) => {
      const go = e.target.closest && e.target.closest('[data-hm="go"]');
      if (go) { e.preventDefault(); window.location.hash = go.dataset.href; return; }
      const el = e.target.closest && e.target.closest('[data-hm="practice"]');
      if (el) { e.preventDefault(); App.homeOpenPractice(el.dataset.tab, Number(el.dataset.limit) || 0); }
    };
    // fresh numbers: re-draw once if the server's answer differs from what we drew from the cache
    if (App.fetchProgress) App.fetchProgress().then(() => {
      const h = window.location.hash;
      if ((h === '#/' || h === '' || h === '#') && container.isConnected && JSON.stringify(Object.assign({}, EMPTY, App.progress || {})) !== lastJson) draw();
    }).catch(() => {});
  };
})();
