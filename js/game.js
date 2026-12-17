/* game.js — Lesson Game 课堂游戏: game list, lesson selection and results.
 * The three games themselves (Word Match / Dialogue Quest / Meaning Rush) are rendered by game-play.js.
 * Every score is decided by the server (/api/game/*); the browser only shows and sends answers.
 * UI language: English + Chinese. */
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mascot = (name, h) => `<img class="gm-mascot" src="/assets/mascot/${name}.png" alt="" style="height:${h || 96}px">`;
  const stars = (n, max = 3) => Array.from({ length: max }, (_, i) => `<span class="gm-star ${i < n ? 'on' : ''}">★</span>`).join('');
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const GAMES = {
    WORD_MATCH: { en: 'Word Match', zh: '词汇配对', icon: '🧩', mascot: 'practice', desc: 'Match word, pinyin, and meaning.', descZh: '匹配汉字、拼音和词义。', rules: ['Drag or tap the cards into the rows.', 'Each row holds one word with its pinyin, meaning and sentence.', 'Fewer mistakes earn more points and stars.'] },
    DIALOGUE_QUEST: { en: 'Dialogue Quest', zh: '对话挑战', icon: '🎯', mascot: 'hello', desc: 'Build useful everyday sentences.', descZh: '组建实用的日常对话。', rules: ['Complete, order and build real dialogues from the lesson.', 'One try per question — read carefully.', 'Hints cost a few points.'] },
    MEANING_RUSH: { en: 'Meaning Rush', zh: '释义冲关', icon: '⚡', mascot: 'cheer', desc: 'Choose the correct meaning fast.', descZh: '快速选出正确的意思。', rules: ['Answer before the time runs out.', 'You have 3 lives — a wrong answer costs one.', 'Correct answers in a row build a combo multiplier.'] },
  };

  const G = {
    root: null, view: 'home', game: null, loading: false, error: null,
    overview: null, lessons: [], levelCode: null, textbookId: null, lessonId: null,
    result: null, session: null, showPinyin: true,
  };

  async function api(path, body) {
    const opts = body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    let res;
    try { res = await fetch('/api/game/' + path, opts); } catch (e) { const err = new Error('Network error. Please check your connection. 网络错误'); err.code = 'NETWORK'; throw err; }
    let json = null;
    try { json = await res.json(); } catch (e) { /* not JSON */ }
    if (!res.ok || !json || !json.success) {
      const err = new Error((json && json.error) || `Request failed (${res.status})`);
      err.code = (json && json.code) || 'HTTP_' + res.status;
      throw err;
    }
    return json.data;
  }

  // The play module registers itself here.
  const GameUI = (window.GameUI = { G, api, esc, mascot, stars, mmss, GAMES, repaint: () => paint(), go });

  function go(view, extra) { Object.assign(G, { view, error: null }, extra || {}); if (G.view !== 'play' && GameUI.play) GameUI.play.stop(); paint(); }

  // ---------------------------------------------------------------- shell
  const crumb = () => `<div class="gm-top"><button type="button" class="gm-back" data-gm="home">‹ Games 游戏</button></div>`;

  function banner(title, sub, pose) {
    return `<div class="gm-banner"><div class="gm-banner-text"><h1>${title}</h1><p>${sub}</p></div>${mascot(pose || 'hello', 150)}</div>`;
  }

  function stateBox(kind, title, text, actions) {
    const pose = kind === 'loading' ? 'thinking' : kind === 'empty' ? 'thinking' : 'too_hard';
    return `<div class="gm-card gm-state">${mascot(pose, 110)}<h2>${title}</h2><p>${text}</p><div class="gm-actions">${actions || ''}</div></div>`;
  }

  // ---------------------------------------------------------------- home
  async function loadHome() {
    G.loading = true; G.error = null; G.notice = null; paint();
    try { G.overview = await api('overview'); } catch (e) { G.error = e; }
    G.loading = false; paint();
  }

  function homeHtml() {
    if (G.loading) return stateBox('loading', 'Loading… 加载中', 'Getting your games ready.');
    if (G.error) return stateBox('error', 'Something went wrong 出错了', esc(G.error.message), '<button type="button" class="gm-btn main" data-gm="retry-home">Retry 重试</button>');
    if (GameUI.home) return GameUI.home.html(); // game-home.js: the redesigned home screen
    const ov = G.overview || { games: [], today: { finished: 0, goal: 3, stars: 0, starsMax: 9 } };
    const best = (g) => (ov.games.find((x) => x.gameType === g) || { bestStars: 0, plays: 0 });
    const cards = Object.entries(GAMES).map(([key, g]) => `
      <div class="gm-card gm-gamecard">
        <div class="gm-gameart gm-art-${key.toLowerCase()}"><span>${g.icon}</span></div>
        <h3>${g.en}<em>${g.zh}</em></h3>
        <p>${g.desc}<br><small>${g.descZh}</small></p>
        <div class="gm-gamemeta">${stars(best(key).bestStars)} <span>${best(key).plays} plays 次</span></div>
        <button type="button" class="gm-btn main" data-gm="pick" data-game="${key}">▶ Play 开始</button>
      </div>`).join('');
    const t = { ...ov.today, finished: Math.min(ov.today.finished, ov.today.goal) }; // show the goal at most (e.g. 3 / 3)
    return `${banner('Lesson Game <em>/ 课堂游戏</em>', 'Learn vocabulary, dialogue, and meaning through play.<br>在游戏中学习词汇、对话和词义。', 'cheer')}
      <div class="gm-layout"><div class="gm-grid3">${cards}</div>
      <aside class="gm-card gm-side"><h3>Today’s Game Progress <em>今日游戏进度</em></h3>
        <div class="gm-row"><span>Game Lessons 今日游戏课程</span><b>${t.finished} / ${t.goal}</b></div>
        <div class="gm-bar"><i style="width:${Math.min(100, (t.finished / t.goal) * 100)}%"></i></div>
        <div class="gm-row"><span>Stars Earned 获得星星</span><b>★ ${t.stars} / ${t.starsMax}</b></div>
        <div class="gm-stars-big">${stars(Math.min(9, t.stars), 9)}</div>
        <p class="gm-small">Finish ${t.goal} different games today to reach your goal. 今天完成 ${t.goal} 个不同的游戏即可达成目标。</p></aside></div>`;
  }

  // ---------------------------------------------------------------- lesson selection
  async function loadLessons(game) {
    G.game = game; G.loading = true; G.error = null; G.lessons = []; G.lessonId = null; G.view = 'select'; paint();
    try {
      G.lessons = await api('lessons?game=' + encodeURIComponent(game));
      // Open on the level + textbook that has the most playable lessons (HSK 3.0 Level 1 today).
      const tally = new Map();
      G.lessons.filter((l) => l.available).forEach((l) => { const k = `${l.levelCode}|${l.textbookId}`; tally.set(k, (tally.get(k) || 0) + 1); });
      const bestKey = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
      const first = bestKey ? G.lessons.find((l) => `${l.levelCode}|${l.textbookId}` === bestKey[0]) : G.lessons[0];
      if (first) { G.levelCode = first.levelCode; G.textbookId = first.textbookId; }
    } catch (e) { G.error = e; }
    G.loading = false; paint();
  }

  const uniq = (arr, key, label) => { const m = new Map(); arr.forEach((x) => { if (!m.has(x[key])) m.set(x[key], x[label]); }); return [...m.entries()]; };

  function selectHtml() {
    const g = GAMES[G.game];
    const head = banner(`${g.en} <em>/ ${g.zh}</em>`, `Select Lesson 选择课程<br>${g.desc} ${g.descZh}`, g.mascot);
    if (G.loading) return crumb() + head + stateBox('loading', 'Loading lessons… 加载课程', 'Checking which lessons have enough content.');
    if (G.error) return crumb() + head + stateBox('error', 'Could not load lessons 无法加载', esc(G.error.message), '<button type="button" class="gm-btn main" data-gm="retry-lessons">Retry 重试</button>');
    const levels = uniq(G.lessons, 'levelCode', 'levelName');
    const books = uniq(G.lessons.filter((l) => l.levelCode === G.levelCode), 'textbookId', 'textbookName');
    if (!books.some(([id]) => id === G.textbookId) && books.length) G.textbookId = books[0][0];
    const list = G.lessons.filter((l) => l.levelCode === G.levelCode && l.textbookId === G.textbookId);
    const sel = list.find((l) => l.id === G.lessonId);
    const opt = (pairs, cur) => pairs.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const cards = list.map((l) => `
      <button type="button" class="gm-lesson ${l.id === G.lessonId ? 'sel' : ''}" data-gm="lesson" data-id="${esc(l.id)}" ${l.available ? '' : 'disabled'}>
        <span class="gm-no">${esc(l.no)}</span>
        <span class="gm-ltxt"><small>Lesson ${esc(l.no)}</small><b>${esc(l.titleZh)}</b><span>${esc(l.titleEn)}</span></span>
        <span class="gm-lmeta">${l.available ? `${stars(l.best.bestStars)}<small>${l.best.attempts ? `Best ${l.best.bestScore} · ${l.best.attempts}× 次` : 'New 新'}</small>` : `<small class="gm-warn">${esc(l.reason)}</small>`}</span>
      </button>`).join('');
    const ready = sel ? `<div class="gm-ready gm-card">${mascot('hello', 90)}<div><h3>Ready to play? 准备好了吗？</h3>
        <p><b>Lesson ${esc(sel.no)} · ${esc(sel.titleZh)}</b> — ${esc(sel.titleEn)}</p>
        <ul>${g.rules.map((r) => `<li>${r}</li>`).join('')}</ul>
        <small>${sel.count} ${G.game === 'WORD_MATCH' ? 'word groups' : 'questions'} available 可用 · replays earn XP only when you beat your best 重玩只有超越最佳才获得经验</small></div>
        <button type="button" class="gm-btn main big" data-gm="start">▶ Start Game 开始</button></div>` : '<p class="gm-small gm-center">Choose a lesson to begin. 请选择一个课程开始。</p>';
    return `${crumb()}${head}
      <div class="gm-card gm-filters"><label>HSK Level 级别<select data-gm-select="level">${opt(levels, G.levelCode)}</select></label>
        <label>Textbook 教材<select data-gm-select="book">${opt(books, G.textbookId)}</select></label></div>
      <div class="gm-lessons">${cards || '<div class="gm-card">No lessons in this textbook yet. 该教材暂无课程。</div>'}</div>${ready}`;
  }

  // ---------------------------------------------------------------- results
  const outcomeText = (r) => (r.outcome === 'GAME_OVER' ? ['Game Over <em>/ 游戏结束</em>', 'You ran out of lives — review the mistakes and try again! 生命用完了，复习错题再来一次！', 'too_hard']
    : r.outcome === 'TIME_UP' ? ['Time’s Up <em>/ 时间到</em>', 'Be faster next time — you can do it! 下次再快一点！', 'too_hard']
      : r.stars >= 2 ? ['Level Complete! <em>/ 本关完成！</em>', 'Great job! You’ve completed the lesson game! 太棒了！你已完成本课的课堂游戏！', r.stars === 3 ? 'success' : 'done']
        : ['Keep practising! <em>/ 继续加油！</em>', 'Review your mistakes and play again to earn more stars. 复习错题，再玩一次赢得更多星星。', 'done']);

  const fmtAnswer = (a) => (typeof a === 'string' ? a : Array.isArray(a) ? a.join(' ') : Object.entries(a || {}).map(([k, v]) => `${k} = ${v}`).join('; '));
  const sourceLabel = (m) => `${m.sourceType === 'WORKBOOK' ? 'Workbook 练习册' : 'Textbook 教材'} · ${esc(String(m.sourceReference || '').replace(/^(textbook|workbook):/, ''))}`;

  function resultHtml() {
    const r = G.result;
    if (!r) return stateBox('error', 'No result 暂无结果', 'Play a game first.', '<button type="button" class="gm-btn main" data-gm="home">Back to Games 返回游戏</button>');
    const [title, sub, pose] = outcomeText(r);
    const mistakes = r.mistakes.map((m) => `<li class="gm-mistake"><div><b>${esc(m.prompt)}</b>${m.unanswered ? ' <em class="gm-warn">not answered 未作答</em>' : ''}</div>
      <div>✔ ${esc(m.correctAnswer)}</div>${m.yourAnswer ? `<div class="gm-small">Your answer 你的答案: ${esc(fmtAnswer(m.yourAnswer))}</div>` : ''}
      ${m.explanation ? `<div class="gm-expl">💡 ${esc(m.explanation)}</div>` : ''}<div class="gm-src">${sourceLabel(m)}</div></li>`).join('');
    const lesson = G.session && G.session.lessonTitle;
    return `<div class="gm-banner gm-win"><div class="gm-banner-text"><h1>${title}</h1><p>${sub}</p></div>${mascot(pose, 170)}</div>
      <div class="gm-card gm-stats">
        <div class="gm-stat-lesson"><span class="gm-chip">${esc(GAMES[r.gameType].en)}</span><h3>${lesson ? `Lesson ${esc(lesson.no)} · ${esc(lesson.zh)}` : ''}</h3><small>${lesson ? esc(lesson.en) : ''}</small></div>
        <div class="gm-stat"><small>Final Score 最终得分</small><b class="gm-big">${r.score}</b>${r.isNewBest ? '<em class="gm-new">New best! 新纪录</em>' : ''}</div>
        <div class="gm-stat"><small>Correct 正确</small><b>${r.correct} / ${r.total}</b><small>Accuracy 正确率 ${Math.round(r.accuracy * 100)}%</small></div>
        <div class="gm-stat"><small>Best Combo 最佳连击</small><b>${r.bestCombo}</b><small>Time 用时 ${mmss(r.timeUsed)}</small></div>
        <div class="gm-stat"><small>Stars 星星</small><div class="gm-stars-big">${stars(r.stars)}</div>
          <small>XP 经验 <b>+${r.xpAwarded}</b>${r.xpAwarded === 0 && r.xpEarned > 0 ? ' · beat your best to earn more 超越最佳才获得更多' : ''}</small></div>
      </div>
      <div class="gm-actions gm-wide">
        <button type="button" class="gm-btn" data-gm="again">↻ Play Again 再玩一次</button>
        <button type="button" class="gm-btn main" data-gm="review" ${r.mistakes.length ? '' : 'disabled'}>📖 Review Mistakes (${r.mistakes.length}) 复习错题</button>
        <button type="button" class="gm-btn" data-gm="pick" data-game="${r.gameType}">Select Another Lesson 选择其他课程</button>
        <button type="button" class="gm-btn" data-gm="home">Back to Games 返回游戏</button>
      </div>
      ${r.mistakes.length ? `<div class="gm-card" id="gm-mistakes"><h3>Review Mistakes <em>错题回顾</em></h3><ul class="gm-mlist">${mistakes}</ul></div>` : '<div class="gm-card gm-center">🎉 No mistakes — perfect! 没有错题，太棒了！</div>'}`;
  }

  // ---------------------------------------------------------------- paint + events
  function paint() {
    if (!G.root) return;
    let html;
    if (G.view === 'home') html = homeHtml();
    else if (G.view === 'select') html = selectHtml();
    else if (G.view === 'result') html = resultHtml();
    else if (G.view === 'play' && GameUI.play) html = GameUI.play.html();
    else html = homeHtml();
    G.root.innerHTML = `<div class="gm">${html}</div>`;
    if (G.view === 'play' && GameUI.play) GameUI.play.afterPaint();
  }

  async function startGame(game, lessonId) {
    G.game = game; G.lessonId = lessonId; G.error = null;
    G.view = 'play'; G.session = null;
    GameUI.play.loading(); // shows the loading state
    try {
      G.session = await api('start', { gameType: game, lessonId });
      GameUI.play.begin(G.session);
    } catch (e) {
      GameUI.play.fail(e);
    }
  }

  function onClick(e) {
    if (!G.root || !G.root.querySelector('.gm')) return;
    const el = e.target.closest('[data-gm]');
    if (!el || el.disabled) return;
    const act = el.dataset.gm;
    if (GameUI.play && GameUI.play.handle(act, el, e)) return;
    if (GameUI.home && GameUI.home.handle(act, el)) return;
    switch (act) {
      case 'home': G.view = 'home'; loadHome(); break;
      case 'retry-home': loadHome(); break;
      case 'pick': loadLessons(el.dataset.game); break;
      case 'retry-lessons': loadLessons(G.game); break;
      case 'lesson': G.lessonId = el.dataset.id; paint(); break;
      case 'start': startGame(G.game, G.lessonId); break;
      case 'again': startGame(G.result.gameType, G.result.lessonId); break;
      case 'review': { const box = document.getElementById('gm-mistakes'); if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
      default: break;
    }
  }

  function onChange(e) {
    if (!G.root || !G.root.querySelector('.gm')) return;
    const kind = e.target.dataset && e.target.dataset.gmSelect;
    if (kind === 'level') { G.levelCode = e.target.value; const l = G.lessons.find((x) => x.levelCode === G.levelCode); G.textbookId = l ? l.textbookId : null; G.lessonId = null; paint(); }
    if (kind === 'book') { G.textbookId = e.target.value; G.lessonId = null; paint(); }
  }

  App.renderGame = function (container) {
    G.root = container;
    container.onclick = onClick;
    container.onchange = onChange;
    if (GameUI.play) GameUI.play.stop();
    G.view = 'home';
    loadHome();
  };
  GameUI.startGame = startGame;
  GameUI.showResult = (r) => { G.result = r; go('result'); };
})();
