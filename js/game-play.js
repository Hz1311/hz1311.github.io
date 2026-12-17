/* game-play.js — playing screens of the Lesson Game (Word Match / Dialogue Quest / Meaning Rush).
 * Registers itself as GameUI.play (see game.js). The server checks every answer, keeps the score,
 * the lives and the time limit; this file only shows the question and sends what the learner chose. */
(function () {
  'use strict';
  const GameUI = window.GameUI;
  const App = window.App;
  if (!GameUI || !App) return;
  const { G, api, esc, mascot, stars, mmss, GAMES } = GameUI;

  const LETTERS = ['A', 'B', 'C', 'D'];
  const ROLE = { zh: ['Chinese', '汉字'], pinyin: ['Pinyin', '拼音'], en: ['Meaning', '词义'], sentence: ['Sentence', '句子'] };

  const P = {
    status: 'idle', s: null, q: null, qi: 0, locked: false, fb: null, busy: false, timer: null, advance: null, shake: -1,
    score: 0, combo: 0, bestCombo: 0, lives: null, correct: 0, mascot: 'hello', msg: '', hintsUsed: {}, eliminated: [],
    t0: 0, pausedAcc: 0, pausedAt: 0, qStart: 0, err: null,
    // word match
    slots: [], rowLocked: [], rowNote: [], sel: null, hl: null,
    // arrange / build / match meaning
    order: [], pairs: {}, leftSel: null, hintText: '',
  };

  const total = () => (P.s ? P.s.config.total : 0);
  const gameType = () => (P.s ? P.s.gameType : G.game);
  const elapsed = () => ((P.status === 'paused' ? P.pausedAt : performance.now()) - P.t0 - P.pausedAcc) / 1000;

  // ---------------------------------------------------------------- lifecycle
  function stop() {
    if (P.timer) clearInterval(P.timer);
    if (P.advance) clearTimeout(P.advance);
    P.timer = null; P.advance = null; P.status = 'idle';
    document.removeEventListener('keydown', onKey);
  }

  function loading() { stop(); P.status = 'loading'; GameUI.repaint(); }

  function fail(e) {
    stop(); P.status = 'error'; P.err = e; GameUI.repaint();
  }

  function begin(session) {
    stop();
    Object.assign(P, {
      s: session, qi: 0, score: 0, combo: 0, bestCombo: 0, lives: session.config.lives, correct: 0, hintsUsed: {}, hist: {}, mascot: 'hello',
      msg: 'Ready? Go! 开始吧！', t0: performance.now(), pausedAcc: 0, pausedAt: 0, status: 'playing', err: null,
    });
    initQuestion();
    P.timer = setInterval(tick, 250);
    document.addEventListener('keydown', onKey);
    GameUI.repaint();
  }

  function initQuestion() {
    P.q = P.s.questions[P.qi];
    P.locked = false; P.fb = null; P.busy = false; P.shake = -1; P.eliminated = []; P.order = []; P.pairs = {}; P.leftSel = null;
    P.hintText = ''; P.sel = null; P.hl = null; P.qStart = Date.now();
    P.rStart = performance.now(); P.rPausedAcc = 0; P.timedOut = false; P.expiring = false; // Word Match round clock (the server has the real one)
    if (P.q.questionType === 'MATCH_ROUND') {
      P.slots = Array.from({ length: P.q.rows }, () => P.q.roles.map(() => null));
      P.rowLocked = Array(P.q.rows).fill(false);
      P.rowNote = Array(P.q.rows).fill('');
    }
    if (P.q.questionType === 'LISTEN') P.autoplay = true;
  }

  function tick() {
    if (P.status !== 'playing') return;
    const timerEl = document.getElementById('gm-timer');
    if (!timerEl) { if (!document.querySelector('.gm')) stop(); return; } // stop only when the learner left the game page (Dialogue Quest shows no clock)
    if (roundLimit() && P.q && P.q.questionType === 'MATCH_ROUND') {
      if (!P.locked) {
        const leftR = roundLeft();
        timerEl.textContent = mmss(leftR);
        document.querySelectorAll('[data-timer-copy]').forEach((e) => { e.textContent = mmss(leftR); });
        timerEl.parentElement.classList.toggle('low', leftR <= 10);
        if (leftR <= 0) roundExpired();
      }
      return;
    }
    const limit = P.s.config.timeLimit;
    if (limit) {
      const left = Math.max(0, limit - elapsed());
      timerEl.textContent = mmss(left);
      timerEl.parentElement.classList.toggle('low', left <= 10);
      if (left <= 0) finishGame();
    } else {
      timerEl.textContent = mmss(elapsed());
    }
  }

  // ---------------------------------------------------------------- Word Match round clock
  const roundLimit = () => (P.s && P.s.config.roundSeconds) || 0;
  const roundElapsed = () => ((P.status === 'paused' ? P.pausedAt : performance.now()) - P.rStart - P.rPausedAcc) / 1000;
  const roundLeft = () => Math.max(0, roundLimit() - roundElapsed());

  // The clock of the round reached 0: ask the server to close the round (it only does so when the time is really up).
  async function roundExpired() {
    if (P.expiring || P.locked || P.status !== 'playing') return;
    P.expiring = true;
    try {
      const r = await api('round-timeout', { attemptId: P.s.attemptId });
      if (r.advanced) {
        P.locked = true; P.timedOut = true; P.mascot = 'too_hard'; P.msg = "Time's up! 时间到！";
        P.score = r.score; P.combo = r.combo; P.bestCombo = r.bestCombo; P.correct = r.correctCount;
      } else if (r.remainingSeconds) { // our clock ran ahead of the server's: follow the server
        P.rStart = performance.now() - (roundLimit() - r.remainingSeconds) * 1000 - P.rPausedAcc;
      }
    } catch (e) { handleApiError(e); }
    P.expiring = false;
    GameUI.repaint();
  }

  async function finishGame() {
    if (P.status === 'finishing') return;
    stop(); P.status = 'finishing'; GameUI.repaint();
    try {
      const r = await api('finish', { attemptId: P.s.attemptId });
      P.status = 'idle';
      GameUI.showResult(r);
    } catch (e) { P.status = 'error'; P.err = e; P.retryFinish = true; GameUI.repaint(); }
  }

  // ---------------------------------------------------------------- applying a server answer
  function applyResult(r) {
    P.score = r.score; P.combo = r.combo; P.bestCombo = r.bestCombo; P.lives = r.lives; P.correct = r.correctCount;
    if (r.correct) { P.mascot = r.combo >= 5 ? 'success' : 'cheer'; P.msg = r.combo >= 3 ? `Combo ×${r.combo}! 连击！` : 'Great job! 太棒了！'; }
    else { P.mascot = P.lives === 1 ? 'too_hard' : 'wrong'; P.msg = 'Not quite — check the answer. 再看看答案。'; }
  }

  async function submit(answer) {
    if (P.busy || P.locked || P.status !== 'playing') return;
    P.busy = true;
    const q = P.q;
    try {
      const r = await api('answer', { attemptId: P.s.attemptId, questionId: q.id, answer, ms: Date.now() - P.qStart });
      applyResult(r);
      P.locked = true; P.fb = { correct: r.correct, correctAnswer: r.correctAnswer, explanation: r.explanation, points: r.points, answer };
      P.hist[q.id] = { correct: r.correct, correctAnswer: r.correctAnswer, explanation: r.explanation }; // for the "learned" list of Dialogue Quest
      P.busy = false;
      GameUI.repaint();
      if (r.gameOver) P.advance = setTimeout(finishGame, 1400);
      else if (gameType() === 'MEANING_RUSH') P.advance = setTimeout(next, r.correct ? 750 : 1700);
    } catch (e) { P.busy = false; handleApiError(e); }
  }

  function handleApiError(e) {
    if (e.code === 'TIME_UP' || e.code === 'GAME_OVER') { finishGame(); return; }
    if (e.code === 'ROUND_TIME_UP' || e.code === 'ROUND_CLOSED') { roundExpired(); return; }
    P.msg = e.message; P.mascot = 'too_hard'; GameUI.repaint();
  }

  function next() {
    if (P.advance) { clearTimeout(P.advance); P.advance = null; }
    if (P.status !== 'playing') return;
    if (P.qi >= P.s.questions.length - 1) { finishGame(); return; }
    P.qi += 1; P.mascot = TAB_MASCOT(P.s.questions[P.qi]); P.msg = ''; initQuestion(); GameUI.repaint();
  }
  const TAB_MASCOT = (q) => (q.questionType === 'LISTEN' ? 'listening' : q.questionType === 'MATCH_ROUND' ? 'practice' : 'hello');

  async function hint() {
    if (P.busy || P.status !== 'playing' || P.locked) return;
    const q = P.q;
    try {
      const h = await api('hint', { attemptId: P.s.attemptId, questionId: q.id });
      P.hintsUsed[q.id] = true; P.mascot = 'thinking';
      if (h.eliminate) P.eliminated.push(h.eliminate);
      if (h.highlightToken) P.hl = h.highlightToken;
      P.hintText = h.text || '';
      GameUI.repaint();
    } catch (e) { P.hintText = e.message; P.mascot = 'too_hard'; GameUI.repaint(); }
  }

  async function pause() {
    if (P.status !== 'playing') return;
    try { await api('pause', { attemptId: P.s.attemptId }); P.pausedAt = performance.now(); P.status = 'paused'; GameUI.repaint(); } catch (e) { handleApiError(e); }
  }
  async function resume() {
    if (P.status !== 'paused') return;
    try {
      await api('resume', { attemptId: P.s.attemptId });
      P.pausedAcc += performance.now() - P.pausedAt; P.rPausedAcc += performance.now() - P.pausedAt; P.status = 'playing'; P.qStart = Date.now(); GameUI.repaint();
    } catch (e) { handleApiError(e); }
  }

  // ---------------------------------------------------------------- Word Match
  const cardOf = (token) => P.q.cards.find((c) => c.token === token);
  const placedTokens = () => new Set(P.slots.flat().filter(Boolean));

  function placeCard(token, row, col) {
    const c = cardOf(token);
    if (!c || P.rowLocked[row] || P.slots[row][col] || c.role !== P.q.roles[col] || placedTokens().has(token)) return;
    P.slots[row][col] = token; P.sel = null; P.hl = null;
    if (P.slots[row].every(Boolean)) submitRow(row); else GameUI.repaint();
  }

  async function submitRow(row) {
    const tokens = P.slots[row].slice();
    P.busy = true;
    try {
      const r = await api('answer', { attemptId: P.s.attemptId, questionId: P.q.id, answer: tokens, ms: Date.now() - P.qStart });
      applyResult(r);
      P.busy = false;
      if (r.correct) {
        P.rowLocked[row] = true; P.rowNote[row] = r.explanation || '';
        if (r.roundSolved) { P.locked = true; P.msg = r.allSolved ? 'All matched! 全部配对！' : 'Round complete! 本轮完成！'; }
      } else {
        P.shake = row; P.msg = 'Those cards do not belong together. 这些卡片不是一组。';
        setTimeout(() => { if (P.q && P.slots[row] && !P.rowLocked[row]) { P.slots[row] = P.q.roles.map(() => null); P.shake = -1; GameUI.repaint(); } }, 900);
      }
      GameUI.repaint();
    } catch (e) { P.busy = false; P.slots[row] = P.q.roles.map(() => null); handleApiError(e); }
  }

  // Tap a card/slot -> read it aloud (Chinese & sentence in zh-CN, meaning in vi-VN, pinyin best-effort via zh-CN).
  function speakCard(c) {
    if (!c || !c.text) return;
    try { App.playAudio(c.text, c.role === 'en' ? 'vi-VN' : 'zh-CN'); } catch (e) { /* audio is optional */ }
  }

  // Read any Chinese text aloud on tap (non-Chinese text such as English/Vietnamese is skipped).
  function speakZh(t) {
    if (t && /[一-鿿]/.test(t)) { try { App.playAudio(t, 'zh-CN'); } catch (e) { /* audio is optional */ } }
  }

  const cardHtml = (c, extra = '') => `<span class="gm-card-text">${esc(c.text)}${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span>${extra}`;

  function matchBoard() {
    const q = P.q;
    const head = `<div class="gm-mhead" style="grid-template-columns:repeat(${q.roles.length},1fr)">${q.roles.map((r) => `<span>${ROLE[r][0]} ${ROLE[r][1]}</span>`).join('')}</div>`;
    const rows = P.slots.map((row, r) => `<div class="gm-mrow ${P.rowLocked[r] ? 'done' : ''} ${P.shake === r ? 'shake' : ''}">
        <span class="gm-rno">${P.rowLocked[r] ? '✔' : r + 1}</span>
        <div class="gm-slots" style="grid-template-columns:repeat(${q.roles.length},1fr)">${row.map((tok, c) => {
    const card = tok ? cardOf(tok) : null;
    const can = P.sel && !tok && cardOf(P.sel).role === q.roles[c] && !P.rowLocked[r];
    return `<button type="button" class="gm-slot role-${q.roles[c]} ${card ? 'full' : ''} ${can ? 'drop' : ''}" data-gm="p-slot" data-r="${r}" data-c="${c}" ${P.rowLocked[r] ? 'disabled' : ''}>${card ? cardHtml(card) : '?'}</button>`;
  }).join('')}</div>${P.rowNote[r] ? `<div class="gm-rnote">💡 ${esc(P.rowNote[r])}</div>` : ''}</div>`).join('');
    const placed = placedTokens();
    const tray = q.cards.filter((c) => !placed.has(c.token)).map((c) => `<button type="button" class="gm-tcard role-${c.role} ${P.sel === c.token ? 'sel' : ''} ${P.hl === c.token ? 'hl' : ''}" draggable="true" data-gm="p-card" data-token="${c.token}">${cardHtml(c)}</button>`).join('');
    return `<div class="gm-card gm-board"><p class="gm-note">Match the ${q.roles.length} related items: ${q.roles.map((r) => ROLE[r][0]).join(', ')}.<br>将相关的${q.roles.length}个内容配对：${q.roles.map((r) => ROLE[r][1]).join('、')}。</p>${head}${rows}</div>
      ${P.locked ? '' : `<div class="gm-card gm-tray"><p class="gm-note">Drag or tap a card, then tap its row. 拖动或点击卡片，再点击对应的位置。</p><div class="gm-trayGrid">${tray || '<small>All cards placed</small>'}</div></div>`}`;
  }

  // ---------------------------------------------------------------- multiple choice
  function say(text) { return text ? `<button type="button" class="gm-snd" data-gm="p-say" data-say="${esc(text)}" aria-label="Play audio">🔊</button>` : ''; }
  const py = (t) => (G.showPinyin && t ? `<small class="gm-py">${esc(t)}</small>` : '');

  function stimulus(q) {
    const p = q.prompt;
    switch (q.questionType) {
      case 'COMPLETE': {
        const ctx = (p.context || []).map((c) => `<div class="gm-bubble left"><b>${esc(c.speaker)}</b> ${esc(c.zh)}${py(c.pinyin)}</div>`).join('');
        const text = esc(p.text).replace('＿＿', '<span class="gm-blank">＿＿</span>');
        return `<div class="gm-dialog">${ctx}<div class="gm-bubble right now"><b>${esc(p.speaker)}</b> ${text}</div></div>`;
      }
      case 'RESPONSE':
        return `<div class="gm-dialog"><div class="gm-bubble left now"><b>${esc(p.speaker)}</b> ${esc(p.text)}${say(p.speak)}${py(p.pinyin)}</div>
          <p class="gm-note">Choose the best reply. 选择最合适的回答。</p></div>`;
      case 'EN_TO_ZH': return `<div class="gm-prompt"><div class="gm-en">${esc(p.en)}</div></div>`;
      case 'LISTEN': return `<div class="gm-prompt"><button type="button" class="gm-snd big" data-gm="p-say" data-say="${esc(p.speak)}">🔊</button><small>Tap to listen again. 点击重听</small></div>`;
      case 'SENT_TO_EN': return `<div class="gm-prompt">${say(p.speak)}<div><div class="gm-zh sent">${esc(p.zh)}</div>${py(p.pinyin)}</div></div>`;
      default: return `<div class="gm-prompt">${say(p.speak)}<div>${py(p.pinyin)}<div class="gm-zh">${esc(p.zh)}</div></div></div>`;
    }
  }

  function options(q) {
    return q.options.map((o, k) => {
      let cls = '';
      if (P.locked) cls = o === P.fb.correctAnswer ? 'ok' : (P.fb.answer === o ? 'bad' : '');
      else if (P.eliminated.includes(o)) cls = 'gone';
      const meta = q.optionMeta && q.optionMeta[o] ? py(q.optionMeta[o].pinyin) : '';
      return `<button type="button" class="gm-opt ${cls}" data-gm="p-opt" data-k="${k}" ${P.locked || cls === 'gone' ? 'disabled' : ''}><b>${LETTERS[k]}</b><span>${esc(o)}${meta}</span></button>`;
    }).join('');
  }

  // ---------------------------------------------------------------- arrange / build / match meaning
  function arrangeUi(q) {
    const used = new Set(P.order);
    const tray = q.items.map((it, i) => (used.has(i) ? '' : `<button type="button" class="gm-chip-btn" data-gm="p-arr-add" data-i="${i}">${esc(it.zh)}${py(it.pinyin)}</button>`)).join('');
    const built = P.order.map((i, n) => `<button type="button" class="gm-chip-btn placed" data-gm="p-arr-del" data-i="${n}" ${P.locked ? 'disabled' : ''}><em>${n + 1}</em> ${esc(q.items[i].zh)}</button>`).join('');
    return `<p class="gm-note">${esc(q.prompt.text)} Tap the turns in order. 按顺序点击每一句。</p><div class="gm-built">${built || '<small>Your order appears here 你的排序</small>'}</div>
      <div class="gm-chips">${tray}</div>${P.locked ? '' : `<button type="button" class="gm-btn main" data-gm="p-arr-check" ${P.order.length === q.items.length ? '' : 'disabled'}>✔ Check 检查</button>`}`;
  }

  function buildUi(q) {
    const used = new Set(P.order);
    const tray = q.tokens.map((t, i) => (used.has(i) ? '' : `<button type="button" class="gm-chip-btn" data-gm="p-build-add" data-i="${i}">${esc(t)}</button>`)).join('');
    const built = P.order.map((i, n) => `<button type="button" class="gm-chip-btn placed" data-gm="p-build-del" data-i="${n}" ${P.locked ? 'disabled' : ''}>${esc(q.tokens[i])}</button>`).join('');
    return `<p class="gm-note">${esc(q.prompt.text)}<br>Tap the words in the right order. 按正确顺序点击词语。</p><div class="gm-built big">${built || '<small>…</small>'}</div>
      <div class="gm-chips">${tray}</div>${P.locked ? '' : `<button type="button" class="gm-btn main" data-gm="p-build-check" ${P.order.length === q.tokens.length ? '' : 'disabled'}>✔ Check 检查</button>`}`;
  }

  function matchMeaningUi(q) {
    const usedEn = new Set(Object.values(P.pairs));
    const left = q.left.map((l, i) => `<button type="button" class="gm-mm l ${P.pairs[l.zh] ? 'paired' : ''} ${P.leftSel === i ? 'sel' : ''}" data-gm="p-mm-left" data-i="${i}" ${P.locked ? 'disabled' : ''}>${esc(l.zh)}${py(l.pinyin)}${P.pairs[l.zh] ? `<em>→ ${esc(P.pairs[l.zh])}</em>` : ''}</button>`).join('');
    const right = q.right.map((r, i) => `<button type="button" class="gm-mm r ${usedEn.has(r) ? 'used' : ''}" data-gm="p-mm-right" data-i="${i}" ${P.locked || usedEn.has(r) ? 'disabled' : ''}>${esc(r)}</button>`).join('');
    return `<p class="gm-note">${esc(q.prompt.text)} Tap a sentence, then its meaning. 先点句子，再点它的意思。</p><div class="gm-mmgrid"><div>${left}</div><div>${right}</div></div>
      ${P.locked ? '' : `<div class="gm-actions"><button type="button" class="gm-btn" data-gm="p-mm-reset">↺ Reset 重置</button><button type="button" class="gm-btn main" data-gm="p-mm-check" ${Object.keys(P.pairs).length === q.left.length ? '' : 'disabled'}>✔ Check 检查</button></div>`}`;
  }

  // ---------------------------------------------------------------- page
  function titleOf(q) {
    return ({
      MATCH_ROUND: 'Match the cards 配对卡片', COMPLETE: 'Complete the conversation 完成对话', RESPONSE: 'Choose the response 选择回答',
      ARRANGE: 'Arrange the dialogue 排列对话', BUILD: 'Build the sentence 组句', MATCH_MEANING: 'Match the meaning 配对词义',
      ZH_TO_EN: 'Chinese → English 汉译英', EN_TO_ZH: 'English → Chinese 英译汉', SENT_TO_EN: 'Sentence meaning 句子意思', LISTEN: 'Listen and choose 听音选义',
    })[q.questionType] || '';
  }

  function feedback() {
    if (!P.locked || !P.fb || P.q.questionType === 'MATCH_ROUND') return '';
    const f = P.fb;
    const correctText = Array.isArray(f.correctAnswer) ? f.correctAnswer.join(' ') : (f.correctAnswer && typeof f.correctAnswer === 'object' ? Object.entries(f.correctAnswer).map(([a, b]) => `${a} = ${b}`).join('; ') : f.correctAnswer);
    return `<div class="gm-fb ${f.correct ? 'ok' : 'bad'}"><b>${f.correct ? `✔ Correct 正确 +${f.points}` : '✘ Not quite 再接再厉'}</b>${f.correct ? '' : `<div>Answer 答案: ${esc(correctText)}</div>`}${f.explanation ? `<div class="gm-expl">💡 ${esc(f.explanation)}</div>` : ''}</div>`;
  }

  function hud() {
    const g = GAMES[P.s.gameType];
    const n = P.s.questions.length;
    const dots = Array.from({ length: n }, (_, i) => `<i class="${i < P.qi ? 'done' : i === P.qi ? 'cur' : ''}"></i>`).join('');
    const lesson = P.s.lessonTitle || {};
    const accuracy = Math.round((P.correct / Math.max(1, total())) * 100);
    const earned = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : accuracy >= 40 ? 1 : 0;
    return `<div class="gm-hud">
      <button type="button" class="gm-back" data-gm="p-quit" aria-label="Leave game">‹</button>
      <div class="gm-hud-title"><b>${g.icon} ${g.en} / ${g.zh}</b><span class="gm-chip">Lesson ${esc(lesson.no)} · ${esc(lesson.zh)}</span></div>
      <div class="gm-hud-stats">
        <div class="gm-pill">${P.s.gameType === 'WORD_MATCH' ? 'Round' : 'Question'} ${P.qi + 1} / ${n} <span class="gm-dots">${dots}</span></div>
        <div class="gm-pill">🏆 Score 得分 <b>${P.score}</b></div>
        ${P.s.gameType === 'MEANING_RUSH' ? `<div class="gm-pill lives">${Array.from({ length: P.s.config.lives }, (_, i) => `<span class="${i < P.lives ? 'on' : ''}">♥</span>`).join('')}</div>` : `<div class="gm-pill">${stars(earned)}</div>`}
        <div class="gm-pill ${P.combo >= 3 ? 'hot' : ''}">⚡ Combo 连击 <b>×${P.combo}</b></div>
        <div class="gm-pill timer">⏱ <b id="gm-timer">${mmss(P.s.config.timeLimit ? Math.max(0, P.s.config.timeLimit - elapsed()) : elapsed())}</b></div>
        <label class="gm-pill gm-toggle"><input type="checkbox" data-gm="p-pinyin" ${G.showPinyin ? 'checked' : ''}> Pinyin 拼音</label>
      </div></div>`;
  }

  function side() {
    const g = GAMES[P.s.gameType];
    const wm = P.s.gameType === 'WORD_MATCH';
    const mission = wm ? `<div class="gm-card"><h3>Mission <em>任务</em></h3><ul class="gm-mission"><li>★ Match all word groups 完成全部配对</li><li>★ Learn the meaning 理解词义</li>${P.q.roles && P.q.roles.includes('sentence') ? '<li>★ Read the communication sentence 熟读交际句子</li>' : ''}</ul></div>` : '';
    const rules = `<ul class="gm-mission">${g.rules.map((r) => `<li>${r}</li>`).join('')}</ul>`;
    return `<aside class="gm-side">${mission}
      <div class="gm-card gm-coach">${mascot(P.mascot, 130)}<div class="gm-bubble coach">${esc(P.hintText || P.msg || 'You can do it! 加油！')}</div>
        <div class="gm-actions"><button type="button" class="gm-btn hint" data-gm="p-hint" ${P.locked || P.q.questionType === 'MATCH_ROUND' && P.locked ? 'disabled' : ''}>💡 Hint 提示</button>
        <button type="button" class="gm-btn" data-gm="p-pause">⏸ Pause 暂停</button></div></div>
      ${wm ? '' : `<div class="gm-card"><h3>How to play <em>玩法</em></h3>${rules}</div>`}</aside>`;
  }

  function body() {
    const q = P.q;
    let inner;
    if (q.questionType === 'MATCH_ROUND') inner = matchBoard();
    else if (q.questionType === 'ARRANGE') inner = `<div class="gm-card gm-qcard"><h2>${titleOf(q)}</h2>${arrangeUi(q)}${feedback()}</div>`;
    else if (q.questionType === 'BUILD') inner = `<div class="gm-card gm-qcard"><h2>${titleOf(q)}</h2>${buildUi(q)}${feedback()}</div>`;
    else if (q.questionType === 'MATCH_MEANING') inner = `<div class="gm-card gm-qcard"><h2>${titleOf(q)}</h2>${matchMeaningUi(q)}${feedback()}</div>`;
    else inner = `<div class="gm-card gm-qcard"><h2>${titleOf(q)}</h2>${stimulus(q)}<div class="gm-opts">${options(q)}</div>${feedback()}</div>`;
    const auto = P.s.gameType === 'MEANING_RUSH'; // Meaning Rush moves on by itself to keep the pace
    const last = P.qi === P.s.questions.length - 1;
    const needNext = P.locked && !auto;
    return `${inner}<div class="gm-actions gm-foot">${needNext ? `<button type="button" class="gm-btn main big" data-gm="p-next">${last ? 'Finish 完成' : (P.s.gameType === 'WORD_MATCH' ? 'Next Round 下一轮' : 'Next 下一题')} ›</button>` : ''}</div>`;
  }

  function html() {
    if (P.status === 'loading') return `<div class="gm-card gm-state">${mascot('thinking', 120)}<h2>Loading… 加载中</h2><p>Building your questions from the lesson. 正在根据课文生成题目。</p></div>`;
    if (P.status === 'finishing') return `<div class="gm-card gm-state">${mascot('thinking', 120)}<h2>Calculating your result… 正在统计成绩</h2></div>`;
    if (P.status === 'error') {
      const none = P.err && P.err.code === 'NO_QUESTIONS';
      return `<div class="gm-top"><button type="button" class="gm-back" data-gm="pick" data-game="${esc(G.game)}">‹ Lessons 课程</button></div>
        <div class="gm-card gm-state">${mascot(none ? 'thinking' : 'too_hard', 120)}<h2>${none ? 'No available questions 暂无题目' : 'Something went wrong 出错了'}</h2><p>${esc(P.err ? P.err.message : '')}</p>
        <div class="gm-actions">${none ? '' : `<button type="button" class="gm-btn main" data-gm="${P.retryFinish ? 'p-retry-finish' : 'start'}">Retry 重试</button>`}<button type="button" class="gm-btn" data-gm="pick" data-game="${esc(G.game)}">Choose another lesson 选择其他课程</button></div></div>`;
    }
    if (!P.s || !P.q) return '';
    const paused = P.status === 'paused' ? `<div class="gm-overlay"><div class="gm-card gm-state">${mascot('hello', 120)}<h2>Paused 已暂停</h2><p>The timer is stopped. 计时已暂停。</p>
      <div class="gm-actions"><button type="button" class="gm-btn main big" data-gm="p-resume">▶ Resume 继续</button><button type="button" class="gm-btn" data-gm="p-quit">Leave 离开</button></div></div></div>` : '';
    if (GameUI.views) return GameUI.views.render() + paused; // game-views.js: the redesigned play screens
    return `${hud()}<div class="gm-play"><div class="gm-main">${body()}</div>${side()}</div>${paused}`;
  }

  function afterPaint() {
    if (P.autoplay && P.q && P.q.questionType === 'LISTEN' && !P.locked) { P.autoplay = false; App.playAudio(P.q.prompt.speak); }
  }

  // ---------------------------------------------------------------- events
  function handle(act, el, e) {
    if (!act.startsWith('p-')) return false;
    const q = P.q;
    switch (act) {
      case 'p-say': App.playAudio(el.dataset.say); break;
      case 'p-pinyin': G.showPinyin = el.checked !== undefined ? el.checked : !G.showPinyin; GameUI.repaint(); break;
      case 'p-quit': if (window.confirm('Leave this game? Your progress in this attempt will be lost.\n要离开游戏吗？本次进度将丢失。')) { stop(); GameUI.go('select'); } break;
      case 'p-hint': hint(); break;
      case 'p-pause': pause(); break;
      case 'p-resume': resume(); break;
      case 'p-next': next(); break;
      case 'p-retry-finish': P.retryFinish = false; P.status = 'playing'; finishGame(); break;
      case 'p-opt': if (q && !P.locked) { speakZh(q.options[Number(el.dataset.k)]); } if (q && !P.locked) submit(q.options[Number(el.dataset.k)]); break;
      case 'p-card': {
        P.sel = P.sel === el.dataset.token ? null : el.dataset.token;
        if (P.sel) speakCard(cardOf(P.sel));
        GameUI.repaint(); break;
      }
      case 'p-slot': {
        const r = Number(el.dataset.r); const c = Number(el.dataset.c);
        if (P.slots[r][c]) speakCard(cardOf(P.slots[r][c]));
        if (P.slots[r][c] && !P.rowLocked[r]) { P.slots[r][c] = null; GameUI.repaint(); } else if (P.sel) placeCard(P.sel, r, c);
        break;
      }
      case 'p-arr-add': case 'p-build-add': if (!P.locked) { speakZh(act === 'p-arr-add' ? q.items[Number(el.dataset.i)].zh : q.tokens[Number(el.dataset.i)]); P.order.push(Number(el.dataset.i)); GameUI.repaint(); } break;
      case 'p-arr-del': case 'p-build-del': if (!P.locked) { P.order.splice(Number(el.dataset.i), 1); GameUI.repaint(); } break;
      case 'p-arr-check': submit(P.order.map((i) => q.items[i].zh)); break;
      case 'p-build-check': submit(P.order.map((i) => q.tokens[i])); break;
      case 'p-mm-left': P.leftSel = Number(el.dataset.i); speakZh(q.left[P.leftSel].zh); if (P.pairs[q.left[P.leftSel].zh]) { delete P.pairs[q.left[P.leftSel].zh]; } GameUI.repaint(); break;
      case 'p-mm-right': speakZh(q.right[Number(el.dataset.i)]); if (P.leftSel != null) { P.pairs[q.left[P.leftSel].zh] = q.right[Number(el.dataset.i)]; P.leftSel = null; GameUI.repaint(); } break;
      case 'p-mm-reset': P.pairs = {}; P.leftSel = null; GameUI.repaint(); break;
      case 'p-mm-check': submit({ ...P.pairs }); break;
      default: return false;
    }
    return true;
  }

  function onKey(e) {
    if (P.status !== 'playing' || !P.q || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Escape') { pause(); return; }
    if (e.key === 'Enter') {
      if (P.locked && P.s.gameType !== 'MEANING_RUSH') next();
      else if (P.q.questionType === 'ARRANGE' && P.order.length === P.q.items.length) submit(P.order.map((i) => P.q.items[i].zh));
      else if (P.q.questionType === 'BUILD' && P.order.length === P.q.tokens.length) submit(P.order.map((i) => P.q.tokens[i]));
      return;
    }
    const k = '1234'.indexOf(e.key) >= 0 && e.key ? '1234'.indexOf(e.key) : 'abcd'.indexOf(String(e.key).toLowerCase());
    if (k >= 0 && P.q.options && !P.locked && P.q.options[k] != null) submit(P.q.options[k]);
  }

  // Drag & drop for Word Match (tap-to-place works too, for touch screens and keyboards)
  function bindDrag(root) {
    if (root.__gmDrag) return; root.__gmDrag = true;
    root.addEventListener('dragstart', (e) => {
      const el = e.target.closest && e.target.closest('[data-token]');
      if (el && e.dataTransfer) { e.dataTransfer.setData('text/plain', el.dataset.token); P.sel = el.dataset.token; }
    });
    root.addEventListener('dragover', (e) => { if (e.target.closest && e.target.closest('.gm-slot')) e.preventDefault(); });
    root.addEventListener('drop', (e) => {
      const slot = e.target.closest && e.target.closest('.gm-slot');
      if (!slot || !e.dataTransfer || P.status !== 'playing') return;
      e.preventDefault();
      const token = e.dataTransfer.getData('text/plain');
      if (token && P.q && P.q.questionType === 'MATCH_ROUND') placeCard(token, Number(slot.dataset.r), Number(slot.dataset.c));
    });
  }

  GameUI.play = { html, afterPaint, handle, begin, loading, fail, stop };
  // what the redesigned screens (game-views.js) need from this module
  GameUI.core = {
    P, cardOf, placedTokens, say, py, cardHtml, titleOf, feedback, stimulus, options, arrangeUi, buildUi, matchMeaningUi,
    roundLeft, roundLimit, LETTERS, ROLE, total,
  };
  const origRender = App.renderGame;
  App.renderGame = function (container) { origRender.call(App, container); bindDrag(container); };
  // 'p-pinyin' is a checkbox: route its change through the same handler
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el && el.dataset && el.dataset.gm === 'p-pinyin') { G.showPinyin = el.checked; GameUI.repaint(); }
  });
})();
