/* game-views.js — the three play screens of the Lesson Game, drawn like the approved mock-ups:
 *   Word Match 词汇配对   hero banner, chained match rows, drag tray, Mission / Remaining Time / Combo / Hint
 *   Dialogue Quest 对话挑战 scene with speech bubbles, A–D answers, hint box, XP / lesson / score / learned list
 *   Meaning Rush 释义冲关   notebook prompt, coloured answer cards, lives and progress
 * All logic (server calls, scoring, clocks, drag & drop) stays in game-play.js; this file only turns its state into HTML.
 * game-play.js exposes what is needed as GameUI.core and calls GameUI.views.render(). */
(function () {
  'use strict';
  const GameUI = window.GameUI;
  const App = window.App;
  if (!GameUI || !App || !GameUI.core) return;
  const { G, esc, mmss } = GameUI;
  const C = GameUI.core;
  const P = C.P;
  const A = GameUI.art || {};

  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
  const clip = (s, n) => { const t = String(s == null ? '' : s); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  const mascotImg = (name, cls) => `<img class="${cls || ''}" src="/assets/mascot/${name}.png" alt="">`;

  // ------------------------------------------------------------------ shared pieces
  const starsNow = () => {
    const acc = P.correct / Math.max(1, C.total());
    return acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : acc >= 0.4 ? 1 : 0;
  };
  const starRow = (n, max) => Array.from({ length: max || 3 }, (_, i) => (A.starSvg ? A.starSvg(i < n) : (i < n ? '★' : '☆'))).join('');
  const lessonLabel = () => {
    const id = String((P.s && P.s.lessonId) || '');
    const m = /^hsk3c(\d)/.exec(id);
    const book = m ? `HSK ${m[1]}` : /^foundation/.test(id) ? L('Foundation', 'Nền tảng') : '';
    const no = ((P.s && P.s.lessonTitle) || {}).no;
    return `${book ? book + ' · ' : ''}${L('Lesson', 'Bài')} ${esc(no)}`;
  };
  const pinyinToggle = () => `<label class="gv-toggle"><input type="checkbox" data-gm="p-pinyin" ${G.showPinyin ? 'checked' : ''}> Pinyin <span class="zh">拼音</span></label>`;
  const gameHead = (en, zh, sub) => `<h1 class="gv-h1">${A.GAMEPAD || ''}<span data-no-i18n><span class="gh-u">${en}</span> <span class="gh-sl">/</span> <span class="zh">${zh}</span></span></h1><p class="gv-sub">${sub}</p>`;

  // ------------------------------------------------------------------ Word Match
  function wordMatch() {
    const q = P.q;
    const n = P.s.questions.length;
    const roles = q.roles;
    const left = P.timedOut ? 0 : C.roundLeft();
    const dots = Array.from({ length: n }, (_, i) => `<i class="${i < P.qi ? 'done' : i === P.qi ? 'cur' : ''}"></i>`).join('');
    const placed = C.placedTokens();
    const solved = P.rowLocked.filter(Boolean).length;
    const rows = P.slots.map((row, r) => {
      const done = P.rowLocked[r];
      const slots = row.map((tok, c) => {
        const card = tok ? C.cardOf(tok) : null;
        const can = P.sel && !tok && C.cardOf(P.sel).role === roles[c] && !P.rowLocked[r];
        return `<button type="button" class="gm-slot gv-slot role-${roles[c]} ${card ? 'full' : ''} ${can ? 'drop' : ''}" data-gm="p-slot" data-r="${r}" data-c="${c}" ${done || P.timedOut ? 'disabled' : ''}>${card ? C.cardHtml(card) : '?'}</button>`;
      }).join('');
      return `<div class="gv-row ${done ? 'done' : ''} ${P.shake === r ? 'shake' : ''}">
        <span class="gv-rno ${done ? 'ok' : ''}">${done ? '✓' : r + 1}</span>
        <div class="gv-slots" style="--cols:${roles.length}">${slots}</div>
        <span class="gv-rno ${done ? 'ok' : 'ghost'}">${done ? '✓' : ''}</span>
        ${P.rowNote[r] ? `<div class="gv-note">💡 ${esc(P.rowNote[r])}</div>` : ''}
      </div>`;
    }).join('');
    const tray = q.cards.filter((c) => !placed.has(c.token)).map((c) => `<button type="button" class="gm-tcard gv-card role-${c.role} ${P.sel === c.token ? 'sel' : ''} ${P.hl === c.token ? 'hl' : ''}" draggable="true" data-gm="p-card" data-token="${esc(c.token)}"><span class="gv-grip" aria-hidden="true">⋮⋮</span>${C.cardHtml(c)}</button>`).join('');
    const four = roles.length === 4;
    const instrEn = four ? 'Match the four related items: Chinese word, pinyin, meaning, and a communication sentence.' : 'Match the three related items: Chinese word, pinyin, and meaning.';
    const instrVi = four ? 'Ghép bốn mục liên quan: từ tiếng Trung, pinyin, nghĩa và câu giao tiếp.' : 'Ghép ba mục liên quan: từ tiếng Trung, pinyin và nghĩa.';
    const instrZh = four ? '将相关的四个内容配对：词语（汉字）、拼音、词义和实际句子。' : '将相关的三个内容配对：词语（汉字）、拼音和词义。';
    const m1 = P.rowLocked.length > 0 && P.rowLocked.every(Boolean);
    const m2 = solved > 0;
    const m3 = four && P.rowLocked.some(Boolean);
    const mission = [
      [m1, 'Match all word groups', '完成全部配对', 'Ghép hết các nhóm từ'],
      [m2, 'Learn the meaning', '理解词义', 'Hiểu nghĩa của từ'],
      ...(four ? [[m3, 'Read the communication sentence', '熟读交际句子', 'Đọc câu giao tiếp']] : []),
    ].map(([on, en, z, vi]) => `<li class="${on ? 'on' : ''}">${A.starSvg ? A.starSvg(on) : '★'}<span>${L(en, vi)}<br><small class="zh">${z}</small></span></li>`).join('');
    const last = P.qi === n - 1;
    // when the round is over (solved or timed out) its result message wins over an old hint
    const hintText = (P.locked && P.msg) || P.hintText || P.msg || L('Look for items with the same meaning and pronunciation.', 'Hãy tìm các mục cùng nghĩa và cùng cách đọc.');
    return `<div class="gv gv-wm">
      <section class="gv-hero">
        ${A.BLOSSOM || ''}
        <div class="gv-hero-text">${gameHead('Word Match', '词汇配对', L('Match words, pinyin, dialogue, and meaning.', 'Ghép từ, pinyin, hội thoại và nghĩa.'))}</div>
        <div class="gv-hero-art" aria-hidden="true"><div class="gh-hanzi zh">词</div>${mascotImg('hello')}<i class="gh-spark gh-s1"></i></div>
      </section>
      <div class="gv-grid">
        <div class="gv-main">
          <div class="gv-bar">
            <span class="gv-chip gv-lesson">📖 <b>${lessonLabel()}</b></span>
            <span class="gv-chip">${L('Round', 'Vòng')} <b>${P.qi + 1} / ${n}</b> <span class="gm-dots">${dots}</span></span>
            <span class="gv-chip">🏆 ${L('Score', 'Điểm')} <span class="zh">得分</span> <b>${P.score}</b></span>
            <span class="gv-chip gv-starsrow" title="${esc(L('Stars so far', 'Sao hiện tại'))}">${starRow(starsNow())}</span>
            <span class="gv-chip gv-timerchip">⏱ <b data-timer-copy>${mmss(left)}</b></span>
          </div>
          <div class="gv-board">
            <p class="gv-instr"><i></i><span>${L(instrEn, instrVi)}<br><small class="zh">${instrZh}</small></span><i></i></p>
            <div class="gv-rows">${rows}</div>
            ${P.locked ? `<p class="gv-done">${esc(P.msg || '')}</p>` : `<div class="gv-tray"><p class="gv-trayhead"><span class="gv-grip" aria-hidden="true">⠿</span> ${L('Drag the cards below to complete the matches.', 'Kéo các thẻ bên dưới để hoàn thành ghép nối.')} <span class="zh">拖动下方卡片，完成配对。</span></p><div class="gv-trayGrid" style="--cols:${roles.length}">${tray || `<small>${L('All cards placed', 'Đã đặt hết thẻ')}</small>`}</div></div>`}
          </div>
          <div class="gv-actions">
            <button type="button" class="gv-btn gv-pause" data-gm="p-pause">⏸ ${L('Pause', 'Tạm dừng')} / <span class="zh">暂停</span></button>
            <button type="button" class="gv-btn gv-hint" data-gm="p-hint" ${P.locked ? 'disabled' : ''}>💡 ${L('Hint', 'Gợi ý')} / <span class="zh">提示</span></button>
            <button type="button" class="gv-btn gv-next" data-gm="p-next" ${P.locked ? '' : 'disabled'}>▶ ${last ? L('Finish', 'Hoàn thành') + ' / <span class="zh">完成</span>' : L('Next', 'Tiếp') + ' / <span class="zh">下一轮</span>'}</button>
          </div>
        </div>
        <aside class="gv-side">
          <div class="gv-panel"><h2><span class="gv-pico">🎯</span>${L('Mission', 'Nhiệm vụ')} / <span class="zh">任务</span></h2><ul class="gv-mission">${mission}</ul></div>
          <div class="gv-two">
            <div class="gv-mini"><span class="gv-micon">⏳</span><small>${L('Remaining Time', 'Thời gian còn lại')}<br><span class="zh">剩余时间</span></small><b class="gv-timer"><span id="gm-timer">${mmss(left)}</span></b></div>
            <div class="gv-mini ${P.combo >= 3 ? 'hot' : ''}"><span class="gv-micon">⚡</span><small>${L('Combo', 'Combo')} <span class="zh">连击</span></small><b>× ${Math.max(P.combo, 0)}</b></div>
          </div>
          <div class="gv-coach"><div class="gv-bubble"><b>💡 ${L('Hint', 'Gợi ý')} / <span class="zh">提示</span></b><p>${esc(hintText)}</p></div>${mascotImg('idea', 'gv-coach-img')}</div>
          ${pinyinToggle()}
        </aside>
      </div>
    </div>`;
  }

  // ------------------------------------------------------------------ Dialogue Quest
  const answerText = (a) => (Array.isArray(a) ? a.join(' ') : a && typeof a === 'object' ? Object.entries(a).map(([k, v]) => `${k} = ${v}`).join('; ') : String(a == null ? '' : a));

  function dqScene(q) {
    const p = q.prompt;
    const sayBtn = (t) => (t ? C.say(t) : '');
    let bubbles = '';
    if (q.questionType === 'COMPLETE') {
      const ctx = (p.context || []).map((c) => `<div class="gd-bubble left"><span class="zh">${esc(c.zh)}</span>${sayBtn(c.zh)}${C.py(c.pinyin)}</div>`).join('');
      const text = esc(p.text).replace('＿＿', '<span class="gd-blank">＿＿＿</span>');
      bubbles = `${ctx}<div class="gd-bubble right now"><span class="zh">${text}</span></div>`;
    } else {
      bubbles = `<div class="gd-bubble left now"><span class="zh">${esc(p.text)}</span>${sayBtn(p.speak)}${C.py(p.pinyin)}</div>`;
    }
    return `<div class="gd-scene"><div class="gd-decor" aria-hidden="true"><i class="gd-lantern a">🏮</i><i class="gd-lantern b">🏮</i><i class="gd-awning"></i></div>
      ${mascotImg('learning', 'gd-char l')}${mascotImg('like', 'gd-char r')}<div class="gd-bubbles">${bubbles}</div></div>`;
  }

  function dqOptions(q) {
    return `<div class="gd-opts">${q.options.map((o, k) => {
      let cls = '';
      if (P.locked) cls = o === P.fb.correctAnswer ? 'ok' : (P.fb.answer === o ? 'bad' : '');
      else if (P.eliminated.includes(o)) cls = 'gone';
      const meta = q.optionMeta && q.optionMeta[o] ? C.py(q.optionMeta[o].pinyin) : '';
      return `<button type="button" class="gd-opt c${k % 4} ${cls}" data-gm="p-opt" data-k="${k}" ${P.locked || cls === 'gone' ? 'disabled' : ''}><b>${C.LETTERS[k]}</b><span class="zh">${esc(o)}${meta}</span></button>`;
    }).join('')}</div>`;
  }

  function dialogueQuest() {
    const q = P.q;
    const n = P.s.questions.length;
    const lesson = P.s.lessonTitle || {};
    const hist = P.hist || {};
    const steps = Array.from({ length: n }, (_, i) => {
      const h = hist[P.s.questions[i].id];
      if (h) return `<span class="gd-step ${h.correct ? 'done' : 'wrong'}">${h.correct ? '✓' : '✕'}</span>`;
      return `<span class="gd-step ${i === P.qi ? 'cur' : ''}">${i + 1}</span>`;
    }).join('<i class="gd-link"></i>');
    const optionType = !!q.options;
    const learned = P.s.questions.map((qq) => ({ qq, h: hist[qq.id] })).filter((x) => x.h).map(({ h }) => `<li class="${h.correct ? 'ok' : 'no'}"><span class="gd-tick">${h.correct ? '✓' : '✕'}</span><b class="zh">${esc(clip(answerText(h.correctAnswer), 14))}</b><small>${esc(clip((h.explanation || '').replace(/^.*?=\s*/, ''), 26))}</small></li>`).join('');
    const xp = P.correct * 2 + starsNow() * 10;
    const last = P.qi === n - 1;
    const defaultHint = L('Need a clue? Tap Hint to remove one wrong answer.', 'Cần gợi ý? Bấm Gợi ý để loại một đáp án sai.');
    const body = optionType
      ? `${dqScene(q)}${dqOptions(q)}`
      : `<div class="gd-card gd-qcard"><h2>${C.titleOf(q)}</h2>${q.questionType === 'ARRANGE' ? C.arrangeUi(q) : q.questionType === 'BUILD' ? C.buildUi(q) : q.questionType === 'MATCH_MEANING' ? C.matchMeaningUi(q) : C.stimulus(q) + `<div class="gm-opts">${C.options(q)}</div>`}</div>`;
    return `<div class="gv gv-dq">
      <header class="gd-head">
        <button type="button" class="gd-back" data-gm="p-quit" aria-label="${esc(L('Leave game', 'Rời trò chơi'))}">←</button>
        <div class="gd-title">${gameHead('Dialogue Quest', '对话挑战', '')}<span class="gd-pill">${C.titleOf(q)}</span></div>
        <div class="gd-steps">${steps}</div>
      </header>
      <div class="gv-grid">
        <div class="gv-main">
          ${body}
          <div class="gd-hintrow">${mascotImg('learning', 'gd-hintimg')}
            <div class="gd-hintbox"><button type="button" class="gd-hintpill" data-gm="p-hint" ${P.locked ? 'disabled' : ''}>💡 ${L('Hint', 'Gợi ý')} / <span class="zh">提示</span></button>
              <div class="gd-hinttext">${P.locked ? C.feedback() : `<p>${esc(P.hintText || P.msg || defaultHint)}</p>`}</div></div>
          </div>
          <div class="gv-actions gd-actions">
            <button type="button" class="gv-btn gv-pause" data-gm="p-pause">⏸ ${L('Pause', 'Tạm dừng')} / <span class="zh">暂停</span></button>
            ${pinyinToggle()}
            <button type="button" class="gv-btn gv-next" data-gm="p-next" ${P.locked ? '' : 'disabled'}>▶ ${last ? L('Finish', 'Hoàn thành') + ' / <span class="zh">完成</span>' : L('Next', 'Tiếp') + ' / <span class="zh">下一题</span>'}</button>
          </div>
        </div>
        <aside class="gv-side">
          <div class="gd-xp"><span>${A.starSvg ? A.starSvg(true) : '⭐'}</span><b>+${xp} XP</b></div>
          <div class="gv-panel gd-lesson"><span class="gd-lico">🗣️</span><div><b>${L('Lesson', 'Bài')} ${esc(lesson.no)} – <span class="zh">${esc(lesson.zh)}</span></b><small>${esc(lesson.en || '')}</small></div>
            <p class="gd-progline">${L('Progress', 'Tiến độ')} <span class="zh">进度</span><b>${Math.min(P.qi + (P.locked ? 1 : 0), n)} / ${n}</b></p><div class="gh-bar"><i style="width:${Math.round(Math.min(P.qi + (P.locked ? 1 : 0), n) / n * 100)}%"></i></div></div>
          <div class="gv-panel gd-score"><b>${L('Game Score', 'Điểm trò chơi')}</b><span class="gd-score-stars">${starRow(starsNow())}</span></div>
          <div class="gv-panel gd-vocab"><h3>${L('Vocabulary & Sentence', 'Từ vựng & Câu đã học')}</h3><ul>${learned || `<li class="empty">${L('Answer a question to fill this list.', 'Trả lời câu hỏi để hiện ở đây.')}</li>`}</ul></div>
        </aside>
      </div>
    </div>`;
  }

  // ------------------------------------------------------------------ Meaning Rush
  function meaningRush() {
    const q = P.q;
    const n = P.s.questions.length;
    const lives = P.s.config.lives;
    const limit = P.s.config.timeLimit;
    const clock = limit ? Math.max(0, limit - ((P.status === 'paused' ? P.pausedAt : performance.now()) - P.t0 - P.pausedAcc) / 1000) : 0;
    const t = q.questionType;
    const p = q.prompt || {};
    const pinyin = G.showPinyin && p.pinyin ? `<div class="gr-pyrow">${p.speak ? C.say(p.speak) : ''}<span>${esc(p.pinyin)}</span></div>` : (p.speak ? `<div class="gr-pyrow">${C.say(p.speak)}</div>` : '');
    const prompt = t === 'EN_TO_ZH' ? `<div class="gr-word">${esc(p.en)}</div>`
      : t === 'LISTEN' ? `<div class="gr-listen"><button type="button" class="gm-snd big" data-gm="p-say" data-say="${esc(p.speak)}">🔊</button><small>${L('Tap to listen again', 'Bấm để nghe lại')} <span class="zh">点击重听</span></small></div>`
        : `<div class="${p.sentence ? 'gr-sent' : 'gr-word'} zh">${esc(p.zh)}</div>${pinyin}`;
    const speakLang = App.lang === 'VI' ? 'vi-VN' : 'en-US';
    const cards = q.options.map((o, k) => {
      let cls = '';
      if (P.locked) cls = o === P.fb.correctAnswer ? 'ok' : (P.fb.answer === o ? 'bad' : '');
      else if (P.eliminated.includes(o)) cls = 'gone';
      const hz = t === 'EN_TO_ZH';
      const meta = q.optionMeta && q.optionMeta[o] ? C.py(q.optionMeta[o].pinyin) : '';
      return `<button type="button" class="gr-opt c${k % 4} ${cls}" data-gm="p-opt" data-k="${k}" ${P.locked || cls === 'gone' ? 'disabled' : ''}>
        <b class="gr-letter">${C.LETTERS[k]}</b><span class="gr-opt-txt ${hz ? 'zh big' : ''}">${esc(o)}</span>${meta}</button>`;
    }).join('');
    const prog = Math.round(((P.qi + (P.locked ? 1 : 0)) / n) * 100);
    return `<div class="gv gr">
      <button type="button" class="gr-back" data-gm="p-quit">← ${L('Back', 'Quay lại')}</button>
      <div class="gr-stage">
        <aside class="gr-left">
          <div class="gr-ban"><span class="gr-play">▶</span><b data-no-i18n>Meaning Rush</b></div>
          <div class="gr-tip"><span>🎯</span><p>${L('Guess the meaning before time runs out!', 'Đoán nghĩa trước khi hết giờ!')}</p></div>
          <div class="gr-mascot">${mascotImg('cheer')}<span class="gr-cheer zh">加油！</span></div>
        </aside>
        <section class="gr-center">
          <div class="gr-ribbon"><span>★</span><b data-no-i18n>Meaning Rush</b><span>★</span></div>
          <div class="gr-frame">
            <div class="gr-top"><span class="gv-chip gr-time">⏱ <b id="gm-timer">${mmss(clock)}</b></span><span class="gv-chip gr-score">${A.starSvg ? A.starSvg(true) : '⭐'} <b>${P.score}</b></span></div>
            <div class="gr-card"><i class="gr-clip" aria-hidden="true"></i>${prompt}</div>
            <div class="gr-opts" style="--n:${q.options.length}">${cards}</div>
            ${P.locked ? C.feedback() : ''}
          </div>
          <div class="gv-actions gr-actions">
            <button type="button" class="gv-btn gv-pause" data-gm="p-pause">⏸ ${L('Pause', 'Tạm dừng')} / <span class="zh">暂停</span></button>
            <button type="button" class="gv-btn gv-hint" data-gm="p-hint" ${P.locked ? 'disabled' : ''}>💡 ${L('Hint', 'Gợi ý')} / <span class="zh">提示</span></button>
            ${pinyinToggle()}
          </div>
        </section>
        <aside class="gr-right">
          <div class="gr-panel"><h3>${A.starSvg ? A.starSvg(true) : ''} ${L('Lives', 'Mạng')}</h3><div class="gr-hearts">${Array.from({ length: lives }, (_, i) => (A.heartSvg ? A.heartSvg(i < P.lives) : (i < P.lives ? '♥' : '♡'))).join('')}</div></div>
          <div class="gr-panel"><h3>${L('Progress', 'Tiến độ')}</h3><div class="gr-prog"><i style="width:${Math.max(prog, 6)}%"></i><b>${Math.min(P.qi + (P.locked ? 1 : 0), n)}/${n}</b></div></div>
          <div class="gr-tap"><span>💡</span><p>${L('Tap to select your answer!', 'Chạm để chọn đáp án!')}</p></div>
        </aside>
      </div>
    </div>`;
  }

  function render() {
    const g = P.s.gameType;
    if (g === 'WORD_MATCH') return wordMatch();
    if (g === 'DIALOGUE_QUEST') return dialogueQuest();
    return meaningRush();
  }

  GameUI.views = { render };
})();
