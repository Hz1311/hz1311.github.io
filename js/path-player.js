/* path-player.js — the full-screen lesson player of the learning path (#/path): one question at a time, Duolingo-style.
 * Flow and state live here; the pictures of each question type are drawn by path-views.js, the microphone is path-mic.js.
 * Wrong answers cost 1 heart (5 per set) and come back once at the end of the set. XP follows the shared practice rule (practice-xp.js):
 * each answer is sent to /api/practice/generated with the set's session id, so XP, streak and progress use the existing system.
 * Opened by path.js: PathPlayer.open({ lessonId, node, items, lang, onDone, onExit, onClose, onRetry }). */
(function () {
  'use strict';
  const App = window.App; const PG = window.PathGen; const XP = window.PracticeXP; const PV = window.PathViews; const Mic = window.PathMic;
  if (!App || !PG || !XP || !PV) return;
  const { esc, svg, ICON } = PV;
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const vi = () => App.lang === 'VI';
  const T = (v, e) => (vi() ? v : e);
  const loc = (h) => (vi() && window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const pyOn = () => lsGet('vp_pinyin_v1', {}).path !== false;
  const setPy = (v) => { const o = lsGet('vp_pinyin_v1', {}); o.path = v; try { localStorage.setItem('vp_pinyin_v1', JSON.stringify(o)); } catch (e) { /* storage blocked */ } };
  const sfx = (ok) => { try { if (lsGet('vp_sfx', true) !== false && App.practiceSfx) App.practiceSfx.play(ok); } catch (e) { /* sound optional */ } };
  const say = (text, slow) => { try { App.playAudio(text, 'zh-CN', slow ? 0.65 : 0.9); } catch (e) { /* audio optional */ } };
  const SKILL = { listen: ['Listening', 'Nghe'], speak: ['Speaking', 'Nói'], read: ['Reading', 'Đọc'], write: ['Writing', 'Viết'] };
  const SKILL_API = { listen: 'listening', speak: 'speaking', read: 'reading', write: 'writing' };
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto">`;
  const THEME = (q) => q.theme || (q.type === 'speak' ? 'purple' : 'green');

  let S = null; let root = null;

  // ---------------------------------------------------------------- session
  function fresh() { return { sel: null, multi: [], tiles: [], typed: '', hint: false, checked: false, ok: false, pairs: { sel: null, done: new Set(), bad: null, mistakes: 0 }, mic: { supported: Mic ? Mic.supported() : false, state: 'idle', heard: '', tries: 0 } }; }
  function open(cfg) {
    close();
    const items = cfg.items.slice();
    // XP is paid with the LAST answer of a set, so the last item must be one that is always sent (not a skippable speaking / listening item)
    const skippable = (q) => q.type === 'speak' || !!(q.prompt && q.prompt.audio) || (q.type === 'pairs' && q.audioLeft);
    const k = items.length - 1; if (items[k] && skippable(items[k])) { let j = -1; for (let x = items.length - 1; x >= 0; x--) if (!skippable(items[x])) { j = x; break; } if (j >= 0) [items[k], items[j]] = [items[j], items[k]]; }
    S = { ...cfg, ...fresh(), qs: items, total: items.length, i: 0, hearts: XP.HEARTS, xp: 0, redo: new Set(), right: 0, bySkill: {}, view: 'q', pinyin: pyOn(), T, loc, combo: 0, best: 0, t0: Date.now(), exp: false, vi: vi(), pyOf: (t) => { const w = cfg.dict && cfg.dict.w && cfg.dict.w[PG.han(t)]; return w ? w.py : ''; } };
    XP.begin(S);
    root = document.createElement('div'); root.id = 'pp-root'; root.className = 'pp'; root.setAttribute('data-no-i18n', '');
    document.body.appendChild(root); document.body.classList.add('pp-open');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    // iPhone only opens the keyboard when focus() runs inside the tap itself, so focus the typing box explicitly on touch / click
    const focusBox = (e) => { const t = e.target && e.target.closest && e.target.closest('.pv-input'); if (t && !t.disabled && document.activeElement !== t) t.focus(); };
    root.addEventListener('touchend', focusBox); root.addEventListener('click', focusBox);
    document.addEventListener('keydown', onKey);
    paint(); autoplay();
  }
  function close() {
    if (!root) return; document.removeEventListener('keydown', onKey); if (Mic) Mic.stop();
    root.remove(); root = null; document.body.classList.remove('pp-open'); S = null;
  }
  const cur = () => S.qs[S.i];
  const progressPct = () => Math.min(100, Math.round(((S.i + (S.checked ? 1 : 0)) / S.total) * 100));
  const hasAudio = (q) => (q.prompt && q.prompt.audio) || q.type === 'speak';

  function autoplay() { const q = cur(); if (q && hasAudio(q) && q.type !== 'pairs') setTimeout(() => { if (S && cur() === q && !S.checked) say(q.say); }, 350); }

  // one finished question -> the progress system (hearts and XP are applied by the caller)
  function record(q, ok, answerText, userText) {
    S.bySkill[q.skill] = S.bySkill[q.skill] || { n: 0, ok: 0 }; S.bySkill[q.skill].n++; if (ok) S.bySkill[q.skill].ok++;
    try {
      fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        questionId: `gen:${S.lessonId}:pa:${q.skill}:${String(q.key).slice(0, 60)}`, lessonId: S.lessonId, skill: SKILL_API[q.skill],
        isCorrect: ok, prompt: q.prompt && q.prompt.audio ? '(audio)' : String((q.prompt && (q.prompt.zh || q.prompt.text)) || q.key).slice(0, 200), options: (q.options || []).map((o) => o.text), correctAnswer: String(answerText).slice(0, 200), userAnswer: ok ? String(answerText).slice(0, 200) : String(userText || '').slice(0, 200), ...XP.stamp(S) }) }).catch(() => {});
    } catch (e) { /* progress is best effort */ }
  }
  const lose = () => { S.hearts = Math.max(0, S.hearts - 1); S.xp = XP.add(S.xp, false, S); };

  function check() {
    const q = cur(); if (!q || S.checked) return;
    let ok = false; let answerText = ''; let user = '';
    if (q.type === 'choice') { if (S.sel == null) return; ok = S.sel === q.answer; answerText = q.options[q.answer].text; user = q.options[S.sel].text; }
    else if (q.type === 'multi') { if (S.multi.length !== q.k) return; ok = S.multi.every((i) => q.answers.includes(i)); answerText = q.good; user = S.multi.map((i) => q.options[i].text).join(' '); }
    else if (q.type === 'tiles') { if (!S.tiles.length) return; const chosen = S.tiles.map((t) => t.t); ok = PG.tilesOk(q, chosen); answerText = q.parts.join(q.en ? ' ' : ''); user = chosen.join(' '); }
    else if (q.type === 'type') { if (!PG.han(S.typed)) return; ok = PG.typedOk(q, S.typed); answerText = q.shown || q.good; user = S.typed; }
    else if (q.type === 'speak') { ok = true; answerText = q.good; }
    else return;
    S.checked = true; S.ok = ok; sfx(ok);
    if (q.type !== 'speak') { S.combo = ok ? S.combo + 1 : 0; S.best = Math.max(S.best, S.combo); }
    if (!ok && q.type !== 'speak') lose();
    record(q, ok, answerText, user);
    if (ok) S.right++; else if (!S.redo.has(q.key)) { S.redo.add(q.key); S.qs.push({ ...q }); }
    paint();
  }
  function pairClick(side, id) {
    const q = cur(); const P = S.pairs; if (S.checked) return;
    const it = (side === 'l' ? q.left : q.right).find((x) => x.id === id);
    if (side === 'l' && q.audioLeft) say(it.say);
    if (!P.sel || P.sel.side === side) { P.sel = { side, id }; return paint(); }
    const a = P.sel.side === 'l' ? P.sel.id : id; const b = P.sel.side === 'l' ? id : P.sel.id; P.sel = null;
    if (a === b) {
      P.done.add(a); sfx(true);
      if (P.done.size === q.left.length) { S.checked = true; S.ok = P.mistakes === 0; S.right++; record(q, S.ok, q.good, ''); }
    } else {
      P.mistakes++; P.bad = { side, id }; sfx(false); lose(); setTimeout(() => { if (S && S.pairs === P) { P.bad = null; paint(); } }, 450);
      if (S.hearts <= 0) { S.checked = true; S.ok = false; record(q, false, q.good, ''); }
    }
    paint();
  }
  function micTap() {
    const q = cur(); const M = S.mic; if (!Mic || !M.supported || S.checked) return;
    if (M.state === 'listening') { Mic.stop(); M.state = 'idle'; return paint(); }
    M.state = 'listening'; M.heard = ''; paint();
    Mic.listen((alts) => {
      if (!S || cur() !== q) return; const best = Math.max(...alts.map((a) => PG.heardScore(q.say, a))); M.heard = alts[0] || ''; M.tries++;
      M.state = best >= 0.7 ? 'ok' : 'bad'; if (M.state === 'ok') sfx(true); paint();
    }, (err) => {
      if (!S || cur() !== q || M.state !== 'listening') return;
      if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture' || err === 'language-not-supported') M.supported = false;
      M.state = 'idle'; paint();
    });
  }
  function next() {
    if (!S.checked) return;
    if (S.hearts <= 0) { S.view = 'fail'; paint(); return; }
    if (S.i >= S.qs.length - 1) { finish(); return; }
    if (Mic) Mic.stop();
    S.i++; Object.assign(S, fresh()); S.exp = false; paint(); autoplay();
  }
  function finish() {
    const n = Object.values(S.bySkill).reduce((a, b) => a + b.n, 0); const ok = Object.values(S.bySkill).reduce((a, b) => a + b.ok, 0);
    const acc = n ? ok / n : 1; S.acc = acc; S.stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1; S.view = 'done'; paint();
    if (S.onDone) S.onDone({ stars: S.stars, xp: XP.clamp(S.xp), accuracy: Math.round(acc * 100) });
  }

  // ---------------------------------------------------------------- views
  const heart = () => `<span class="pp-heart">${svg('M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.6 5 6 5c2 0 3.4 1.1 4.1 2.3h.2C11 6.1 12.4 5 14.4 5c3.4 0 5.1 3.4 3.6 6.8C16.5 16.4 12 21 12 21z', 'pp-hi')}<b>${S.hearts}</b></span>`;
  // result sheet data: the right answer, the meaning of the sentence / word, and whether there is something to explain
  function sheetInfo(q) {
    const right = q.type === 'choice' ? q.options[q.answer].text : q.type === 'multi' ? q.good : q.type === 'tiles' ? q.parts.join(q.en ? ' ' : '') : q.type === 'type' ? (q.shown || q.good) : q.type === 'pairs' ? q.good : '';
    const x = PG.explainOf(S.dict, q, S.vi); const gd = q.good && q.good !== right && q.type !== 'pairs' ? loc(q.good) : '';
    return { right, mean: (x && x.m) || (q.type === 'pairs' ? '' : gd), hasExplain: !!x };
  }
  const skipLabel = (q) => (q.type === 'speak' ? T('TẠM THỜI KHÔNG NÓI ĐƯỢC', "CAN'T SPEAK NOW") : hasAudio(q) || (q.type === 'pairs' && q.audioLeft) ? T('HIỆN KHÔNG NGHE ĐƯỢC', "CAN'T LISTEN NOW") : '');
  function footer(q) {
    if (S.checked) return PV.sheet(S, q, sheetInfo(q));
    const link = skipLabel(q); const skip = link ? `<button type="button" class="pp-link" data-a="skip">${link}</button>` : '';
    if (q.type === 'pairs') return `${skip}<button type="button" class="pp-btn arrow" disabled>→</button>`;
    if (q.type === 'speak') {
      const ready = !S.mic.supported || S.mic.state === 'ok';
      return `${skip}<button type="button" class="pp-btn" data-a="check" ${ready ? '' : 'disabled'}>${S.mic.supported ? T('KIỂM TRA', 'CHECK') : T('TÔI ĐÃ ĐỌC ✓', 'I SAID IT ✓')}</button>`;
    }
    const ready = q.type === 'choice' ? S.sel != null : q.type === 'multi' ? S.multi.length === q.k : q.type === 'tiles' ? S.tiles.length > 0 : !!PG.han(S.typed);
    return `${skip}<button type="button" class="pp-btn" data-a="check" ${ready ? '' : 'disabled'}>${T('KIỂM TRA', 'CHECK')}</button>`;
  }
  // pinyin is only offered where it helps reading; listening, dictation and "write the character" questions never show it
  const needsPy = (q) => !(q.skill === 'listen' || q.type === 'type' || (q.type === 'tiles' && q.prompt && q.prompt.audio) || (q.skill === 'write' && q.type === 'choice') || (q.type === 'pairs' && q.audioLeft));
  function questionView() {
    const q = cur(); const th = THEME(q); const pyShow = needsPy(q); const V = pyShow ? S : { ...S, pinyin: false };
    return `<div class="pp-in ${th}"><header class="pp-top"><button type="button" class="pp-x" data-a="close" aria-label="${T('Đóng', 'Close')}">✕</button><div class="pp-bar"><i style="width:${progressPct()}%"></i></div>${S.combo >= 3 ? `<em class="pp-combo" title="COMBO">x${S.combo}</em>` : ''}<span class="pp-count">${Math.min(S.i + 1, S.total)}/${S.total}</span>${heart()}${pyShow ? `<button type="button" class="pp-pyt ${S.pinyin ? 'on' : ''}" data-a="py" aria-label="Pinyin">拼</button>` : '<span class="pp-pyt off" aria-hidden="true"></span>'}</header>
      ${PV.hero(q, T, loc)}<main class="pp-main">${PV.body(V, q)}</main><footer class="pp-foot ${S.checked ? (S.ok ? 'ok' : 'bad') : ''}">${footer(q)}</footer></div>`;
  }
  const clock = (ms) => { const t = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  function doneView() {
    const chips = Object.keys(S.bySkill).map((k) => `<span class="pp-chip">${vi() ? SKILL[k][1] : SKILL[k][0]} <b>${S.bySkill[k].ok}/${S.bySkill[k].n}</b></span>`).join('');
    const perfect = S.acc >= 0.9;
    return `<div class="pp-in green"><main class="pp-end">${mascot(perfect ? 'success' : 'done', 150)}<h1>${perfect ? T('Hoàn hảo!', 'Perfect!') : T('Hoàn thành!', 'Lesson complete!')}</h1><div class="pp-stars">${[1, 2, 3].map((n) => `<span class="${n <= S.stars ? 'on' : ''}">★</span>`).join('')}</div>
      <p class="pp-endsub">${perfect ? T('Bạn làm rất tốt phần này!', 'You nailed this part!') : T('Phần này vẫn còn vài câu cần ôn lại.', 'A few questions here are worth another look.')}</p>
      <div class="pp-cards"><div class="pp-card gold"><small>${T('TỔNG XP', 'TOTAL XP')}</small><b>⚡ ${XP.clamp(S.xp)}</b></div><div class="pp-card blue"><small>COMBO</small><b>◎ x${S.best}</b></div><div class="pp-card green"><small>${T('TỐC ĐỘ', 'SPEED')}</small><b>✔ ${clock(Date.now() - S.t0)}</b></div></div><div class="pp-chips">${chips}</div></main>
      <footer class="pp-foot"><button type="button" class="pp-btn" data-a="finish">${T('NHẬN XP', 'CLAIM XP')}</button></footer></div>`;
  }
  function failView() {
    return `<div class="pp-in purple"><main class="pp-end">${mascot('too_hard', 150)}<h1>${T('Hết tim rồi!', 'Out of hearts!')}</h1><p>${T('Đừng lo, thử lại nhé. Lần này sẽ tốt hơn.', 'No worries. Give it another go.')}</p></main>
      <footer class="pp-foot"><div class="pp-row"><button type="button" class="pp-btn ghost" data-a="finish">${T('Thoát', 'Quit')}</button><button type="button" class="pp-btn" data-a="retry">${T('THỬ LẠI', 'TRY AGAIN')}</button></div></footer></div>`;
  }
  function paint() {
    if (!root || !S) return;
    const keep = root.querySelector('.pv-input'); const had = keep && document.activeElement === keep;
    root.innerHTML = S.view === 'done' ? doneView() : S.view === 'fail' ? failView() : S.exp ? PV.explain(S, PG.explainOf(S.dict, cur(), S.vi)) : questionView();
    const inp = root.querySelector('.pv-input'); if (inp && had && !S.checked) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }

  // ---------------------------------------------------------------- events
  function onInput(e) {
    if (!S || !e.target.classList.contains('pv-input')) return;
    S.typed = e.target.value; const b = root.querySelector('.pp-btn[data-a="check"]'); if (b) b.disabled = !PG.han(S.typed);
  }
  function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b || !S) return; const a = b.dataset.a; const q = cur();
    if (a === 'close') { if (S.view !== 'q' || confirm(T('Thoát bài? Tiến độ của lượt này sẽ mất.', 'Quit? Progress of this round is lost.'))) { const f = S.onClose; close(); if (f) f(); } return; }
    if (a === 'finish') { const f = S.onExit; close(); if (f) f(); return; }
    if (a === 'retry') { const f = S.onRetry; close(); if (f) f(); return; }
    if (a === 'explain') { S.exp = true; S.exTok = 0; return paint(); }
    if (a === 'extok') { S.exTok = +b.dataset.i; const t = PG.explainOf(S.dict, q, S.vi); const tk = t && t.tokens && t.tokens[S.exTok]; if (tk) say(tk.t); return paint(); }
    if (a === 'unexplain') { S.exp = false; return paint(); }
    if (a === 'py') { S.pinyin = !S.pinyin; setPy(S.pinyin); return paint(); }
    if (S.view !== 'q') return;
    if (a === 'play') return say(q.say);
    if (a === 'slow') return say(q.say, true);
    if (a === 'sayline') return say(b.dataset.t);
    if (a === 'opt' && !S.checked) { S.sel = Number(b.dataset.i); return paint(); }
    if (a === 'mopt' && !S.checked) { const i = Number(b.dataset.i); S.multi = S.multi.includes(i) ? S.multi.filter((x) => x !== i) : S.multi.length < q.k ? [...S.multi, i] : S.multi; return paint(); }
    if (a === 'tile' && !S.checked) { S.tiles.push({ t: q.bank[Number(b.dataset.i)], i: Number(b.dataset.i) }); return paint(); }
    if (a === 'untile' && !S.checked) { S.tiles.splice(Number(b.dataset.k), 1); return paint(); }
    if (a === 'reset' && !S.checked) { S.tiles = []; return paint(); }
    if (a === 'pair') return pairClick(b.dataset.s, Number(b.dataset.id));
    if (a === 'hint') { S.hint = true; return paint(); }
    if (a === 'mic') return micTap();
    if (a === 'check') return check();
    if (a === 'skip') { S.checked = true; S.ok = true; return next(); }
    if (a === 'next') return next();
  }
  function onKey(e) {
    if (!S || S.view !== 'q') return; const q = cur();
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (S.checked) next(); else if (q.type !== 'pairs') check(); }
    else if (q && q.type === 'choice' && !S.checked && /^[1-4]$/.test(e.key) && q.options[Number(e.key) - 1] && document.activeElement.tagName !== 'TEXTAREA') { S.sel = Number(e.key) - 1; paint(); }
  }

  window.PathPlayer = { open, close };
})();
