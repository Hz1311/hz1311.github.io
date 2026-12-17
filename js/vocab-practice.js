/* vocab-practice.js — Practice › Vocabulary 词汇 screen (5 modes, one question per screen).
 * Mounted by practice2.js when the Vocabulary tab is open: App.vocabPractice.mount(host, ctx).
 * Questions come from the lesson's own vocabList (vocab-practice-gen.js). There is no Image Match mode (dropped on purpose).
 * "Mastered" (shown on the cards) = a word answered correctly in 2 different modes. Progress is stored in this browser. */
(function () {
  'use strict';
  const App = window.App; const G = window.VocabPracticeGen;
  if (!App || !G) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const LET = ['A', 'B', 'C', 'D'];
  const MODES = {
    meaning: { en: 'Meaning Choice', zh: '选择词义', skill: 'Word meaning', desc: 'Choose the correct English meaning for the word.', ask: ['Choose the correct meaning', '选择正确词义'], mascot: 'learning' },
    match: { en: 'Word Match', zh: '词语配对', skill: 'Word recognition', desc: 'Match each Chinese word with its English meaning.', ask: ['Match each word to its meaning', '词语配对'], mascot: 'thinking' },
    listen: { en: 'Listen & Identify', zh: '听音辨词', skill: 'Listening comprehension', desc: 'Listen to the audio and choose the correct word.', ask: ['Listen to the audio and choose the correct word', '听音选词'], mascot: 'listening' },
    build: { en: 'Sentence Building', zh: '组句练习', skill: 'Sentence making', desc: 'Arrange the words to make a meaningful sentence.', ask: ['Arrange the words into a sentence', '将词语排列成句子'], mascot: 'practice' },
    write: { en: 'Write the Word', zh: '词语书写', skill: 'Writing', desc: 'See the English meaning, then write the word in Chinese characters or pinyin.', ask: ['Write the word for this meaning', '根据英文写出对应词语'], mascot: 'practice' },
    insights: { en: 'Character Insights', zh: '汉字解析', skill: 'Character structure', desc: "Explore a character's meaning and sound through its components.", ask: ['Which component gives the clue?', '哪个部件提供线索？'], mascot: 'idea' },
  };
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;

  let DATA = null; let loadingData = null;
  const loadData = () => (DATA ? Promise.resolve(DATA) : (loadingData = loadingData || fetch('/data/hanzi-analysis.json').then((r) => r.json()).then((j) => (DATA = window.Simp ? window.Simp.clean(j) : j)).catch(() => (DATA = {}))));


  // ---- Meaning of single characters / components in the learner's language (app dictionary of 616 characters + the 214 radicals incl. variants such as 扌 = 手) ----
  const CI = {}; let RADV = null;
  async function loadChars(chars) {
    const need = [...new Set(chars)].filter((c) => /[㐀-鿿]/.test(c) && !(c in CI));
    await Promise.all(need.map((c) => (App.fetchHanziDetail ? App.fetchHanziDetail(c).then((d) => { CI[c] = d || null; }).catch(() => { CI[c] = null; }) : Promise.resolve())));
    if (!RADV) { RADV = {}; try { const j = await (await fetch('/api/radicals')).json(); (j.data || []).forEach((r) => { const o = { hv: r.hanviet, m: r.meaningVi, n: r.number }; RADV[r.radical] = o; if (window.Simp) RADV[window.Simp.s(r.radical)] = o; (r.variantForms || []).forEach((v) => { RADV[v] = o; }); }); } catch (e) { /* optional */ } }
  }
  // "thủ · Tay" for a radical / component; the dictionary meaning for a normal character; English gloss (Make Me a Hanzi) only for English learners.
  function compMean(ch) {
    const r = RADV && RADV[ch]; if (r) return isVI() ? [r.hv, r.m].filter(Boolean).join(' · ') : ((window.RadicalsEn && window.RadicalsEn.radicalEn(r.n)) || '');
    const d = CI[ch]; if (d && d.meaningVi) return [d.hanviet, d.meaningVi].filter(Boolean).join(' · ');
    const e = DATA && DATA[ch]; return !isVI() && e ? String(e.d || '').split(/[;,]/)[0].trim() : '';
  }
  // Detailed explanation of a word: each character with pinyin, Hán-Việt (Vietnamese learners) and meaning.
  function explainWord(w) {
    if (!w || !w.h) return '';
    const rows = Array.from(w.h).filter((c) => /[㐀-鿿]/.test(c)).map((c) => { const d = CI[c]; const m = compMean(c); const e = DATA && DATA[c];
      return `<div class="vp-xr"><b class="vp-fh">${esc(c)}</b><span>${pyOn('meaning') && (d && d.pinyin || e && e.p) ? `<i>${esc((d && d.pinyin) || e.p)}</i> ` : ''}${m ? esc(m) : ''}</span></div>`; }).join('');
    return `<div class="vp-xp2"><b>${esc(w.h)}</b> ${esc(w.p || '')} = ${esc(w.m || '')}${Array.from(w.h).length > 1 ? `<div class="vp-xrows">${rows}</div>` : ''}</div>`;
  }

  const V = { host: null, ctx: null, lessonId: null, words: [], level: null, view: 'hub', mode: null, qs: [], i: 0, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], plays: 0, mm: null, out: false };

  // ---------- mastery (per lesson) ----------
  const CLEAR = 2; // a mistake leaves the review list after this many correct answers in a row
  const nw = (v) => (v && typeof v === 'object' ? { n: v.n || 1, t: v.t || 0, c: v.c || 0 } : { n: 1, t: 0, c: 0 });
  const store = () => LS.get('vp_mastery_v1', {});
  const lessonStore = (all) => (all[V.lessonId] = all[V.lessonId] || { modes: {}, wrong: {} });
  function remember(mode, hanzi, ok) {
    const all = store(); const L = lessonStore(all);
    L.total = V.words.length;
    let cleared = false;
    if (ok) {
      (L.modes[mode] = L.modes[mode] || {})[hanzi] = 1;
      if (L.wrong[hanzi]) { const w = nw(L.wrong[hanzi]); w.c += 1; if (w.c >= CLEAR) { delete L.wrong[hanzi]; cleared = true; } else L.wrong[hanzi] = w; }
    } else if (mode !== 'insights') { const had = !!L.wrong[hanzi]; const w = nw(L.wrong[hanzi]); w.n = had ? w.n + 1 : 1; w.t = Date.now(); w.c = 0; L.wrong[hanzi] = w; }
    LS.set('vp_mastery_v1', all);
    const t = new Date(); const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; const log = LS.get('pr_daily_v1', {}); const d = log[day] || { ok: 0, n: 0 };
    d.n += 1; if (ok) d.ok += 1; log[day] = d; LS.set('pr_daily_v1', log);
    return cleared;
  }
  const modeCount = (mode) => Object.keys((lessonStore(store()).modes[mode]) || {}).length;
  // Words of this lesson that were missed and not yet cleared, most-missed first.
  const wrongInfo = () => { const L = lessonStore(store()); return V.words.filter((w) => L.wrong[w.h]).map((w) => ({ w, ...nw(L.wrong[w.h]) })).sort((a, b) => b.n - a.n || b.t - a.t); };
  const wrongList = () => wrongInfo().map((x) => x.w.h);
  const masteredCount = () => {
    const m = lessonStore(store()).modes;
    const wrong = lessonStore(store()).wrong;
    return V.words.filter((w) => !wrong[w.h] && Object.keys(m).some((k) => m[k] && m[k][w.h])).length;
  };

  // Show/hide pinyin, remembered per practice mode (default: shown).
  const pyOn = (m) => LS.get('vp_pinyin_v1', {})[m] !== false;
  const setPy = (m, v) => { const o = LS.get('vp_pinyin_v1', {}); o[m] = v; LS.set('vp_pinyin_v1', o); };
  const pyBox = (m, cls) => `<label class="vp-pyt ${cls || ''}" data-vp="pytoggle" data-mode="${m}"><input type="checkbox" ${pyOn(m) ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>`;

  // Sound effects: "tinh tinh" (two bright chimes) for a right answer, "tẹt tẹt" (two low buzzes) for a wrong one.
  let actx = null;
  const sfxOn = () => LS.get('vp_sfx', true) !== false;
  function tone(freq, start, dur, type, vol) {
    const o = actx.createOscillator(); const g = actx.createGain();
    o.type = type; o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
    const t0 = actx.currentTime + start;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sfx(ok) {
    if (!sfxOn()) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      if (ok) { tone(1175, 0, 0.32, 'sine', 0.25); tone(1568, 0.13, 0.45, 'sine', 0.25); tone(2349, 0.13, 0.3, 'sine', 0.06); }
      else { tone(190, 0, 0.14, 'square', 0.12); tone(160, 0.19, 0.2, 'square', 0.12); }
    } catch (e) { /* audio is optional */ }
  }

  App.practiceSfx = { play: sfx, on: sfxOn }; // shared with the Characters practice

  const say = (t, rate) => { try { App.playAudio(t, 'zh-CN', rate || 0.9); } catch (e) { /* audio optional */ } };

  function record(q, w, ok, userAnswer, correctAnswer) {
    if (remember(q.mode, w.h, ok)) V.cleared.push(w.h);
    V.results.push({ mode: q.mode, word: w, ok, correct: correctAnswer });
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      questionId: `gen:${V.lessonId}:vp:${q.mode}:${w.h}`, lessonId: V.lessonId, skill: 'vocab', isCorrect: ok,
      prompt: `${w.h} (${w.p})`, options: [correctAnswer], correctAnswer, userAnswer, ...PracticeXP.stamp(V) }) })
      .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
  }

  // ---------- session ----------
  // Other words of the same HSK level (from the app vocabulary) used for the "related words" questions.
  let CORPUS = null;
  async function loadCorpus() {
    if (CORPUS) return;
    try {
      const j = await (await fetch('/api/vocabulary?limit=all')).json(); const seen = new Set();
      CORPUS = (j.data || []).map((v) => ({ h: String(v.hanzi || '').trim(), p: String(v.pinyin || '').trim(), m: String(v.meaningEn || '').split(/[;；]/)[0].trim(), lv: v.levelCode, lesson: v.lessonId }))
        .filter((x) => x.h && x.p && x.m && !seen.has(x.h) && seen.add(x.h));
    } catch (e) { CORPUS = []; }
  }
  const corpusFor = () => { const lv = (V.ctx && V.ctx.lesson && (V.ctx.lesson.levelCode || V.ctx.lesson.level)) || null; const mine = new Set(V.words.map((w) => w.h)); return (CORPUS || []).filter((x) => !mine.has(x.h) && (!lv || !x.lv || x.lv === lv)); };
  async function start(mode, only, review) {
    await loadData();
    // One question per word of the lesson, minimum 20 (mistake review: 2 x those words, min 10).
    const reviewing = !!(only && only.length); const n = reviewing ? Math.max(10, 2 * only.length) : mode === 'match' ? 100 : Math.max(20, V.words.length); // Word Match: 20 rounds of 5 pairs (generator takes pairs)
    await loadCorpus(); let SENTS = App.practiceRelated ? await App.practiceRelated.loadSentences(V.ctx).catch(() => []) : [];
    { const cur = ((V.ctx && V.ctx.lessons) || []).find((l) => l.id === V.lessonId); if (cur && cur.no != null) SENTS = SENTS.filter((x) => x.no == null || x.no <= cur.no); } // only this lesson and the ones before it: never content the learner has not reached yet
    let qs = G.build(mode, V.words, DATA, n, null, only, corpusFor(), SENTS);
    if (App.practiceRelated && !reviewing) qs = App.practiceRelated.finalize(qs, () => G.build(mode, V.words, DATA, n, null, only, corpusFor(), SENTS), `vp|${V.lessonId}|${mode}`, mode === 'match' ? 20 : n);
    const cap = App.vocabPractice.wantLimit; App.vocabPractice.wantLimit = 0; // Home "Daily Challenge": a short 10-question set
    if (cap > 0 && qs.length > cap) qs = qs.slice(0, cap);
    if (!qs.length) { if (App.showToast) App.showToast('Not enough words for this practice yet.'); return; }
    await loadChars(qs.flatMap((q) => Array.from(`${(q.word && q.word.h) || ''}${q.char || ''}${q.se || ''}${q.ph || ''}${(q.pairs || []).map((p) => p.h).join('')}`)));
    Object.assign(V, { view: 'quiz', mode, qs, i: 0, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], plays: 0, out: false, st: {}, endAt: -1, cleared: [], review: !!review, modal: null }); PracticeXP.begin(V);
    initQ(); paint();
  }
  const isEnd = () => V.i >= V.qs.length - 1;
  function saveQ() { V.st[V.i] = { picked: V.picked, locked: V.locked, ok: V.ok, mm: V.mm, hint: V.hint, plays: V.plays, wr: V.wr }; }
  function initQ() {
    const saved = V.st[V.i];
    if (saved) { Object.assign(V, saved); return; } // coming back to a question: show it as it was (answered questions stay locked)
    V.picked = null; V.locked = false; V.ok = false; V.plays = 0; V.mm = null; V.hint = null;
    const q = V.qs[V.i];
    V.wr = null; if (q.mode === 'write' && App.vpWrite) App.vpWrite.init(q);
    if (q.mode === 'build' && App.vpBuild) App.vpBuild.init(q);
    if (q.mode === 'match') V.mm = { sel: null, pairs: {}, checked: false, res: {} };
    if (q.mode === 'listen') setTimeout(() => { if (V.view === 'quiz' && V.qs[V.i] === q) { V.plays = 1; say(q.say); paint(); } }, 300);
  }
  function answer(k) {
    const q = V.qs[V.i]; if (V.locked) return;
    V.picked = k; V.locked = true; V.ok = k === q.answer;
    const opt = q.options[q.answer];
    if (V.ok) V.xp = PracticeXP.add(V.xp, true, V); else loseHeart(); // XP first: the answer is sent together with the session's XP
    record(q, q.mode === 'insights' ? { h: q.char, p: q.py, m: q.def } : q.word, V.ok, q.options[k], opt);
    sfx(V.ok);
    if (q.mode === 'meaning' && q.dir !== 'zh2m' && q.dir !== 'zh2py') setTimeout(() => say(q.word.h), 700);
    paint();
  }
  // Each heart is worth 10 XP: a wrong answer costs one heart and 10 XP; a session earns at most 30 XP (practice-xp.js). No hearts left = the attempt ends.
  function loseHeart() { V.hearts = Math.max(0, V.hearts - 1); V.xp = PracticeXP.add(V.xp, false, V); if (V.hearts <= 0 && V.endAt < 0) V.endAt = V.i; }
  function checkMatch() {
    const q = V.qs[V.i]; const mm = V.mm; if (V.locked || Object.keys(mm.pairs).length < q.pairs.length) return;
    let bad = 0;
    q.pairs.forEach((w, li) => { const ok = q.right[mm.pairs[li]] === w.m; mm.res[li] = ok; if (!ok) bad++; else V.xp = PracticeXP.add(V.xp, true, V, 1 / q.pairs.length); });
    mm.checked = true; V.locked = true; V.ok = bad === 0;
    if (bad) loseHeart();
    q.pairs.forEach((w, li) => record(q, w, mm.res[li], q.right[mm.pairs[li]], w.m)); // sent with the XP of the whole question
    sfx(bad === 0);
    paint();
  }
  function next() {
    if (!V.locked) return;
    saveQ();
    if (isEnd()) { V.out = V.endAt === V.i; V.view = 'result'; paint(); return; }
    V.i += 1; initQ(); paint();
  }
  function prev() {
    if (V.i <= 0) return;
    saveQ(); V.i -= 1; initQ(); paint();
  }

  // ---------- views ----------
  function levels() { return [...new Set(V.ctx.lessons.map((l) => l.level))]; }
  const lessonLabel = (l) => `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${String(l.no).padStart(2, '0')} · ${l.zh || ''}`;

  function hub() {
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lv = V.level || L.level;
    const modes = Object.keys(MODES).map((k) => {
      const m = MODES[k]; const ok = V.ctx.ready && G.available(k, V.words, DATA); const n = modeCount(k); const tot = V.words.length || 1;
      return `<div class="vp-mode ${k} ${ok ? '' : 'dis'}" role="button" tabindex="${ok ? 0 : -1}" aria-disabled="${ok ? 'false' : 'true'}" data-vp="start" data-mode="${k}">
        <b>${m.en} · ${m.zh}</b><div class="vp-prev"></div><p>${ok ? m.desc : 'Not enough words in this lesson for this practice yet.'}</p>
        <div class="vp-mrow1"><span class="vp-chip">Skill: ${m.skill}</span>${ok && k !== 'write' ? pyBox(k) : ''}</div>
        <div class="vp-mfoot"><em>${n} / ${V.words.length} mastered</em><span class="vp-go">→</span></div>
        <div class="vp-mbar"><i style="width:${Math.round(n / tot * 100)}%"></i></div></div>`;
    }).join('');
    const mastered = masteredCount(); const tot = V.words.length; const pct = tot ? Math.round(mastered / tot * 100) : 0;
    const wrong = wrongList(); const info = wrongInfo(); const rmode = LS.get('vp_rmode', 'mixed');
    const list = V.words.map((w) => `<div class="vp-w"><span class="vp-wh">${esc(w.h)}</span><span class="vp-wt">${esc(w.p)}<small>${esc(w.m)}</small></span>
      <button type="button" class="vp-wp" data-vp="say" data-t="${esc(w.h)}" aria-label="Play ${esc(w.h)}">▶</button></div>`).join('');
    return `<div class="vp"><div class="vp-crumb"><a data-vp="overview">Practice 练习</a> › Vocabulary 词汇</div>
      <div class="vp-head"><h1 class="vp-ptitle">Vocabulary · 词汇</h1><p>Build your word knowledge, one question at a time. 一次一题，积累词汇。</p></div>
      <div class="vp-grid"><div>
        <div class="vp-banner"><img class="vp-bmas" src="/assets/practice/v-mascot.png" alt=""><img class="vp-bbl" src="/assets/practice/v-blossom.png" alt=""><div class="vp-bt"><h1>Vocabulary Practice · 词汇练习</h1><span class="vp-pill">📖 ${esc(lessonLabel(L))} · ${tot} words</span>
          <button type="button" class="vp-start" data-vp="start" data-mode="mixed" ${tot >= 3 ? '' : 'disabled'}>▶ Start Practice 开始练习</button></div></div>
        <div class="vp-sel"><select data-vp-sel="level" aria-label="HSK level">${levels().map((c) => `<option value="${esc(c)}" ${c === lv ? 'selected' : ''}>${esc(String(c).toUpperCase())}</option>`).join('')}</select>
          <select data-vp-sel="lesson" aria-label="Lesson">${V.ctx.lessons.filter((l) => l.level === lv).map((l) => `<option value="${esc(l.id)}" ${l.id === V.lessonId ? 'selected' : ''}>${esc(lessonLabel(l))}</option>`).join('')}</select>
          <button type="button" class="vp-lnk" data-vp="all">⇄ More practice types 更多练习</button></div>
        <h2 class="vp-h">Choose practice mode · 选择练习方式</h2>
        ${V.ctx.loading ? '<p>Loading…</p>' : V.ctx.error ? `<p>Could not load this lesson: ${esc(V.ctx.error)}</p>` : `<div class="vp-modes">${modes}</div>`}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/v-ic-words.png" alt="">Lesson words · 本课词汇</h3><div class="vp-wlist">${list || '<small>No words.</small>'}</div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/v-ic-prog.png" alt="">Your progress · 学习进度</h3><div class="vp-row"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${pct * 3.6}deg,#EDE9FE 0)"><span><b>${mastered} / ${tot}</b>mastered</span></div>
          <small>You have mastered ${mastered} of ${tot} words in this lesson. (Mastered = answered correctly and not missed since.)</small></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/v-ic-wrong.png" alt="">Mistakes to review · 错题复习</h3><div class="vp-row"><span class="vp-num">${wrong.length}</span><small>${wrong.length === 1 ? 'word needs' : 'words need'} review.</small></div>
          ${info.length ? `<div class="vp-mlist">${info.map((x) => `<div class="vp-mw"><span class="vp-wh sm">${esc(x.w.h)}</span><span class="vp-mwt">${esc(x.w.p)}<small>${esc(x.w.m)}</small></span>
            <span class="vp-mwn" title="Times missed 答错次数">×${x.n}</span><span class="vp-dots" title="Correct in a row 连续答对">${'●'.repeat(Math.min(x.c, CLEAR))}${'○'.repeat(Math.max(0, CLEAR - x.c))}</span>
            <button type="button" class="vp-wp" data-vp="say" data-t="${esc(x.w.h)}" aria-label="Play ${esc(x.w.h)}">▶</button></div>`).join('')}</div>` : '<small>No mistakes yet. Words you miss will appear here. 暂无错题。</small>'}
          <select class="vp-rsel" data-vp-sel="rmode" aria-label="Review type">${[['mixed', 'Mixed review 综合复习'], ['meaning', 'Meaning Choice 选择词义'], ['listen', 'Listen & Identify 听音辨词'], ['build', 'Sentence Building 组句练习'], ['match', 'Word Match 词语配对']].map(([k, l]) => `<option value="${k}" ${rmode === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <button type="button" class="vp-btn ghost" data-vp="review" ${wrong.length >= 1 ? '' : 'disabled'}>▶ Review words (${wrong.length})</button>
          <small>A word leaves this list after ${CLEAR} correct answers in a row. 连续答对 ${CLEAR} 次即移出错题。</small></div>
      </aside></div></div>`;
  }

  const hearts = () => `<span class="vp-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < V.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  const sndBtn = (t, cls) => `<button type="button" class="vp-snd ${cls || ''}" data-vp="say" data-t="${esc(t)}" aria-label="Play audio">🔊</button>`;

  function body(q) {
    const done = V.locked; const picked = V.picked;
    const cls = (k) => (done ? (k === q.answer ? 'ok' : k === picked ? 'bad' : '') : k === picked ? 'sel' : '');
    if (q.mode === 'meaning') {
      const mark = (k) => (done && k === q.answer ? '<i class="vp-ck">✓</i>' : done && k === picked ? '<i class="vp-ck x">✕</i>' : '');
      const deco = '<img class="vp-pb" src="/assets/practice/p-blossom.png" alt=""><img class="vp-pm" src="/assets/practice/p-mtn-l.png" alt=""><img class="vp-pm r" src="/assets/practice/p-mtn-l.png" alt=""><img class="vp-psp" src="/assets/practice/p-spark.png" alt="">';
      let core; let ask;
      if (q.rel) {
        core = `<div class="vp-pcore"><div class="${q.small ? 'vp-mean' : 'vp-hz big'}">${esc(q.core)}</div>${q.sent ? (done ? sndBtn(q.say, 'round') : '') : q.small ? '' : sndBtn(q.say, 'round')}</div>${q.sent && pyOn('meaning') && done ? `<div class="vp-py">${esc(q.py || '')}</div>` : ''}<div class="vp-py">${esc(q.note)}</div>`;
        ask = q.ask[0];
      } else if (q.dir === 'm2zh') { core = `<div class="vp-pcore"><div class="vp-mean">${esc(q.word.m)}</div></div>`; ask = 'Which Chinese word matches this meaning?'; }
      else if (q.dir === 'py2zh') { core = `<div class="vp-pcore"><div class="vp-mean py">${esc(q.word.p)}</div></div>`; ask = 'Which word is written with this pinyin?'; }
      else {
        core = `<div class="vp-pcore"><div class="vp-hz big">${esc(q.word.h)}</div>${sndBtn(q.say, 'round')}</div>${q.dir === 'zh2m' && pyOn('meaning') ? `<div class="vp-py">${esc(q.word.p)}</div>` : ''}`;
        ask = q.dir === 'zh2py' ? 'Choose the correct pinyin' : 'What does this word mean?';
      }
      const opt = (o, k) => (q.optType === 'zh'
        ? `<span class="vp-ohzw"><span class="vp-ohz big">${esc(o)}</span>${(q.dir === 'm2zh' || q.rel) && q.sub && pyOn('meaning') ? `<small>${esc(q.sub[k])}</small>` : ''}</span><span class="vp-sp"></span>`
        : `<span>${esc(o)}</span>`);
      return `<div class="vp-prompt">${deco}${core}</div><div class="vp-ask">${ask}</div>
        <div class="vp-opts m">${q.options.map((o, k) => `<button type="button" class="vp-opt ${cls(k)}" data-vp="pick" data-k="${k}" ${done ? 'disabled' : ''}><b>${LET[k]}</b>${opt(o, k)}${mark(k)}</button>`).join('')}</div>`;
    }
    if (q.mode === 'listen') {
      const mark = (k) => (done && k === q.answer ? '<i class="vp-ck">✓</i>' : done && k === picked ? '<i class="vp-ck x">✕</i>' : '');
      const spk = '<svg viewBox="0 0 24 24" width="54" height="54" aria-hidden="true"><path fill="#fff" d="M3 9v6h4l5 4V5L7 9H3z"/><path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/></svg>';
      return `<div class="vp-audio"><img class="vp-wv" src="/assets/practice/l-wave-l.png" alt=""><button type="button" class="vp-bigsnd" data-vp="say" data-t="${esc(q.say)}" data-play="1" aria-label="Play audio">${spk}</button><img class="vp-wv r" src="/assets/practice/l-wave-r.png" alt="">
          <div class="vp-tap">Tap to listen</div><div class="vp-lbtns"><button type="button" class="vp-pillbtn" data-vp="say" data-t="${esc(q.say)}" data-play="1">↻ Play again</button>
          <button type="button" class="vp-pillbtn" data-vp="say" data-t="${esc(q.say)}" data-play="1" data-rate="0.675">🐢 Slow 0.75×</button></div></div>
        <div class="vp-opts m l">${q.options.map((o, k) => `<button type="button" class="vp-opt ${cls(k)}" data-vp="pick" data-k="${k}" ${done ? 'disabled' : ''}><b>${LET[k]}</b>${q.optType === 'zh' ? `<span class="vp-ohzw"><span class="vp-ohz big">${esc(o)}</span>${pyOn('listen') ? `<small>${esc(q.sub[k])}</small>` : ''}</span><span class="vp-sp"></span>` : `<span class="vp-otxt">${esc(o)}</span>`}${mark(k)}</button>`).join('')}</div>
        <div class="vp-foot3"><span>🔊 Audio played ${V.plays} time${V.plays === 1 ? '' : 's'}</span>${done ? '' : '<span class="vp-hint">Choose an answer and it is checked right away. 选择答案后自动检查</span>'}</div>`;
    }
    if (q.mode === 'fill') {
      const cells = q.chars.map((c, n) => (n === q.blank ? `<div class="vp-cell blank ${done ? (V.ok ? 'ok' : 'bad') : ''}">${picked != null ? esc(q.options[picked]) : ''}</div>` : `<div class="vp-cell">${esc(c)}</div>`)).join('');
      return `<div class="vp-cells">${cells}</div><div class="vp-row c">${sndBtn(q.say, 'sm')}${pyOn('fill') ? `<span class="vp-py big">${esc(q.word.p)}</span>` : ''}</div><div class="vp-row c"><span class="vp-chip big">${esc(q.word.m)}</span></div>
        <div class="vp-tiles">${q.options.map((o, k) => `<button type="button" class="vp-tile ${cls(k)}" data-vp="pick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    }
    if (q.mode === 'insights') {
      const head = `<div class="vp-ihead"><div class="vp-ibig">${esc(q.char)}</div><div>${pyOn('insights') ? `<div class="vp-py big">${esc(q.py)}</div>` : ''}<div>${esc(q.def)}</div></div>${sndBtn(q.say, 'sm')}</div>`;
      const ask = q.asked === 'meaning' ? 'Which component suggests the meaning? 哪个部件提示字义？' : 'Which component gives the sound clue? 哪个部件提示读音？';
      const tiles = q.options.map((o, k) => `<button type="button" class="vp-tile wide ${cls(k)}" data-vp="pick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('');
      let reveal = '';
      if (done) {
        reveal = `<div class="vp-break"><div class="vp-comp m"><em>Meaning · 意符</em><b>${esc(q.se)}</b><span>${esc(q.seDef)}</span></div><span class="vp-plus">+</span>
          <div class="vp-comp s"><em>Sound · 声符</em><b>${esc(q.ph)}</b><span>${pyOn('insights') ? esc(q.phPy) : ''}</span></div><span class="vp-plus">→</span><div class="vp-comp r"><b>${esc(q.char)}</b><span>${pyOn('insights') ? esc(q.py) + ' · ' : ''}${esc(q.def)}</span></div></div>
          <p class="vp-tip">💡 “${esc(q.char)}” = ${esc(q.se)} (meaning: ${esc(q.seDef)}) + ${esc(q.ph)}${pyOn('insights') ? ` (sound: ${esc(q.phPy)})` : ' (sound part)'}.</p>
          ${q.related.length ? `<div class="vp-rel">Characters with the same ${esc(q.se)} component 同部件汉字：${q.related.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
          <small class="vp-src">Component data: Make Me a Hanzi (app data, not from the textbook).</small>`;
      }
      return `${head}<div class="vp-ask">${ask}</div><div class="vp-tiles">${tiles}</div>${reveal}`;
    }
    return matchBody(q);
  }

  function feedback(q) {
    if (!V.locked) return '';
    let msg;
    if (q.mode === 'match') { const bad = q.pairs.filter((w, li) => !V.mm.res[li]); msg = bad.length ? `Check: ${bad.map((w) => `${w.h} = ${w.m}`).join(' · ')}` : 'All pairs matched!'; } else if (q.mode === 'listen' && !pyOn('listen')) msg = V.ok ? `${q.word.h} means ${q.word.m}.` : `You heard ${q.word.h}, ${q.word.m}.`;
    else msg = V.ok ? q.good : q.bad;
    const last = isEnd();
    const lead = V.ok ? 'Correct! ' : 'Not quite! ';
    return `<div class="vp-fb2 ${V.ok ? 'ok' : 'bad'}">${V.ok ? '<img class="vp-fbm" src="/assets/practice/q-fbmas.png" alt="">' : mascot('wrong', 78)}<span class="vp-vl"></span>
      <div class="vp-fbt"><i class="vp-fbi">${V.ok ? '✓' : '✕'}</i><div><b>${lead}${esc(msg)}</b>${q.word && q.mode !== 'match' ? explainWord(q.word) : ''}${V.endAt === V.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div>
      <div class="vp-fbr"><button type="button" class="vp-next" data-vp="next">${last ? 'See results' : 'Next question'} →</button><a class="vp-report" data-vp="report">⚑ Report issue</a></div></div>`;
  }

  const TIPS = { meaning: 'Pay attention to the meaning of the word, and choose the most appropriate option.', match: 'Select a Chinese word first, then pick its English meaning on the right.',
    listen: 'Listen for the tone and the syllables before you choose.', build: 'Read the meaning, then put the words in the order of a Chinese sentence.', insights: 'Look for the part that hints at the meaning and the part that hints at the sound.' };

  // Learning Tip: how the characters of the current word are built (radical, sound + meaning parts, picture), shown after answering.
  const dshort = (d) => String(d || '').split(/[;,]/)[0].trim();
  const isVI = () => !!(window.App && window.App.lang === 'VI');
  function formationTip(q) {
    const word = q.mode === 'insights' ? q.char : q.word && q.word.h;
    if (!DATA || !word) return '';
    const showPy = pyOn(q.mode); const seen = new Set(); const rows = [];
    Array.from(word).forEach((ch) => {
      const e = DATA[ch]; if (!e || seen.has(ch) || !/[㐀-鿿]/.test(ch) || rows.length >= 3) return;
      seen.add(ch);
      const se = e.se && DATA[e.se]; const ph = e.ph && DATA[e.ph]; const py = showPy && e.p ? ` <span class="vp-fpy">${esc(e.p)}</span>` : '';
      let how = '';
      if (e.t === 'pictophonetic' && e.se && e.ph) {
        how = `<b>Sound + meaning 形声字</b>: <span class="m">${esc(e.se)}</span>  (${esc((isVI() ? compMean(e.se) : dshort(se && se.d)) || 'meaning part')}) hints the <u>meaning</u>; <span class="s">${esc(e.ph)}</span>${showPy && ph && ph.p ? ` (${esc(ph.p)})` : ''} hints the <u>sound</u>.`;
      } else if (e.t === 'pictographic') how = `<b>Picture 象形字</b>: it started as a drawing of the thing.${e.h && !isVI() ? ` ${esc(e.h)}.` : ''}`;
      else if (e.t === 'ideographic' || e.t === 'indicative') how = `<b>${e.t === 'indicative' ? 'Idea shown by a mark 指事字' : 'Ideas combined 会意字'}</b>${e.h && !isVI() ? `: ${esc(e.h)}` : ''}.`;
      else if (e.h && !isVI()) how = esc(e.h) + '.';
      const rad = e.r && e.r !== ch ? `<div class="vp-frad">Radical 部首: <b>${esc(e.r)}</b>${compMean(e.r) ? ` (${esc(compMean(e.r))})` : ''}</div>` : '';
      rows.push(`<div class="vp-fchar"><div><b class="vp-fh">${esc(ch)}</b>${py} ${compMean(ch) ? `<em>${esc(compMean(ch))}</em>` : ''}</div>${how ? `<p>${how}</p>` : ''}${rad}</div>`);
    });
    if (!rows.length) return '';
    return `${rows.join('')}<small class="vp-src">Component data: Make Me a Hanzi (app data, not from the textbook).</small>`;
  }
  const tipHtml = (q) => { const f = V.locked && q.mode !== 'match' ? formationTip(q) : ''; return f || `<p class="vp-tipt">${TIPS[q.mode]}</p>`; };

  // ---------- Word Match screen (connector lines between the two columns) ----------
  function matchBody(q) {
    const mm = V.mm; const showPy = pyOn('match');
    const inv = {}; Object.keys(mm.pairs).forEach((l) => { inv[mm.pairs[l]] = Number(l); });
    const state = (paired, li) => (mm.checked ? (mm.res[li] ? 'ok' : 'bad') : paired ? 'paired' : '');
    const icon = (st, sel) => (st === 'ok' || st === 'paired' ? '✓' : st === 'bad' ? '✕' : sel ? '◉' : '');
    const left = q.pairs.map((w, li) => {
      const paired = mm.pairs[li] != null; const st = state(paired, li); const sel = mm.sel === li && !mm.checked;
      return `<button type="button" class="vp-mr ${st} ${sel ? 'sel' : ''}" data-vp="mleft" data-i="${li}" ${mm.checked ? 'disabled' : ''}><span class="vp-mi">${icon(st, sel)}</span><b>${esc(w.h)}</b>${showPy ? `<small>${esc(w.p)}</small>` : ''}</button>`;
    }).join('');
    const right = q.right.map((m, ri) => {
      const li = inv[ri]; const paired = li != null; const st = state(paired, li);
      return `<button type="button" class="vp-mr r ${st} ${mm.selR === ri && !mm.checked ? 'sel' : ''}" data-vp="mright" data-i="${ri}" ${mm.checked ? 'disabled' : ''}><span class="vp-mi">${icon(st, mm.selR === ri && !mm.checked)}</span><b>${esc(m)}</b></button>`;
    }).join('');
    const n = Object.keys(mm.pairs).length;
    return `<div class="vp-mcols m"><svg class="vp-lines" aria-hidden="true"></svg><div>${left}</div><div>${right}</div></div>
      ${mm.checked ? '' : `<div class="vp-mact"><button type="button" class="vp-checkbtn" data-vp="mcheck" ${n === q.pairs.length ? '' : 'disabled'}>▶ Check matches</button><button type="button" class="vp-resetbtn" data-vp="mreset">↻ Reset pairs</button></div>`}`;
  }

  // Position of an element inside the matching area in layout units (offset chain) — the arrows are drawn in the same units, so they hit the exact cell edges at any zoom.
  function relBox(el, box) {
    let x = 0; let y = 0; let n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    if (n !== box) { const bb = box.getBoundingClientRect(); const r = el.getBoundingClientRect(); const k = (box.offsetWidth ? bb.width / box.offsetWidth : 1) || 1; x = (r.left - bb.left) / k; y = (r.top - bb.top) / k; }
    return { left: x, top: y, right: x + el.offsetWidth, h: el.offsetHeight };
  }
  function drawLines() {
    try {
      const box = V.host.querySelector('.vp-mcols'); if (!box || !V.mm) return;
      const svg = box.querySelector('.vp-lines'); if (!svg) return;
      const bb = box.getBoundingClientRect(); const zk = (box.offsetWidth ? bb.width / box.offsetWidth : 1) || 1; /* CSS zoom: rects are on screen, the svg lives in layout units */ const parts = [];
      Object.keys(V.mm.pairs).forEach((li) => {
        const a = box.querySelector(`[data-vp="mleft"][data-i="${li}"]`); const b = box.querySelector(`[data-vp="mright"][data-i="${V.mm.pairs[li]}"]`);
        if (!a || !b) return;
        const ra = relBox(a, box); const rb = relBox(b, box); /* layout units, relative to the matching area: independent of page zoom */
        const x1 = ra.right; const y1 = ra.top + ra.h / 2; const x2 = rb.left; const y2 = rb.top + rb.h / 2; const mx = (x1 + x2) / 2;
        const col = V.mm.checked ? (V.mm.res[li] ? '#22C55E' : '#EF4444') : '#7C3AED';
        parts.push(`<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="5" fill="${col}"/>`);
      });
      svg.setAttribute('width', box.offsetWidth); svg.setAttribute('height', box.offsetHeight); svg.innerHTML = parts.join('');
    } catch (e) { /* lines are decorative */ }
  }
  if (typeof window.addEventListener === 'function') window.addEventListener('resize', () => { if (V.view === 'quiz') drawLines(); });

  const navRow = () => `<div class="vp-navrow"><button type="button" class="vp-prevbtn" data-vp="prev" ${V.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>`;

  function quizMatch() {
    const q = V.qs[V.i]; const M = MODES.match; const pct = Math.round((V.i + (V.locked ? 1 : 0)) / V.qs.length * 100);
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lno = `${/^found/i.test(String(L.id)) ? 'Foundation' : 'Lesson'} ${String(L.no == null ? '' : L.no).padStart(2, '0')}`;
    let streak = 0; for (let k = V.results.length - 1; k >= 0 && V.results[k].ok; k--) streak++;
    const n = Object.keys(V.mm.pairs).length;
    const say2 = V.locked ? (V.ok ? 'Great job! 太棒了！' : 'Almost! 再接再厉！') : 'Keep going! 你可以的！';
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / ${esc(lno)} / <a data-vp="hub">Vocabulary</a> / ${M.en}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">${M.en} · ${M.zh}</h1></div>
      <div class="vp-bar3"><img class="vp-ic" src="/assets/practice/w-ic-clip.png" alt=""><span class="vp-bq3">Question <b>${V.i + 1}</b> of ${V.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span><span class="vp-pill">${hearts()}</span><span class="vp-sep"></span><span class="vp-xp">⭐ XP +${V.xp}</span>${pyBox('match', 'bar')}<button type="button" class="vp-exit sm" data-vp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-vp="exit">⎘ Exit</button></div>
      <div class="vp-qcard"><div class="vp-mgrid"><div><h2 class="vp-qh">${M.ask[0]} · ${M.ask[1]}</h2><p class="vp-sub">Select a Chinese word, then its English meaning.</p>${matchBody(q)}</div>
        <aside class="vp-mside"><div class="vp-stat"><img class="vp-ic" src="/assets/practice/w-ic-target.png" alt=""><span>Matched pairs</span><b>${n} / ${q.pairs.length}</b></div>
          <div class="vp-stat"><img class="vp-ic" src="/assets/practice/w-ic-flame.png" alt=""><span>Perfect streak</span><b>${streak}</b></div>
          <div class="vp-wmas"><img src="/assets/practice/w-mas.png" alt=""><div class="vp-bubble">${say2}</div></div></aside></div>
        ${feedback(q)}</div>${navRow()}</div>`;
  }

  function quizListen() {
    const q = V.qs[V.i]; const M = MODES.listen; const pct = Math.round((V.i + (V.locked ? 1 : 0)) / V.qs.length * 100);
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lno = `${/^found/i.test(String(L.id)) ? 'Foundation' : 'Lesson'} ${String(L.no == null ? '' : L.no).padStart(2, '0')}`;
    const ringPct = Math.round((V.i + 1) / V.qs.length * 100);
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / ${esc(lno)} / <a data-vp="hub">Vocabulary</a> / ${M.en}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">${M.en} · ${M.zh}</h1></div>
      <div class="vp-grid q"><div>
        <div class="vp-bar2"><img class="vp-bmas2" src="/assets/practice/l-bar-mas.png" alt=""><div class="vp-bq"><span><b>${V.i + 1}</b> of ${V.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div></div><b class="vp-pct">${pct}%</b>
          <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⚡ +${V.xp} XP</span>${pyBox('listen', 'bar')}<button type="button" class="vp-exit sm" data-vp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-vp="exit">⎘ Exit</button></div>
        <div class="vp-qcard"><h2 class="vp-qh">${(q.title || M.ask)[0]} · ${(q.title || M.ask)[1]}</h2>${q.word && q.word.synth ? '<span class="vp-gen">✨ Number built from the counting rule (app-generated) 按数字规则生成</span>' : ''}${body(q)}${feedback(q)}</div>${navRow()}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-head.png" alt="">Listening tips · 听力提示</h3><div class="vp-lmas"><img src="/assets/practice/l-side-mas.png" alt=""><div class="vp-bubble">Listen for tone and syllables.</div></div>
          <div class="vp-row"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${ringPct * 3.6}deg,#EDE9FE 0)"><span><b>${V.i + 1} / ${V.qs.length}</b></span></div><span class="vp-sep"></span><div class="vp-small">Progress<br>${V.i + 1} of ${V.qs.length}</div></div></div>
      </aside></div></div>`;
  }

  // ---------- Fill in the Word screen ----------
  function fillFeedback(q) {
    if (!V.locked) return '';
    const eq = `${q.chars.join(' + ')} = ${q.word.h}`;
    return `<div class="vp-ffb ${V.ok ? 'ok' : 'bad'}">${V.ok ? '<img class="vp-ffm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-ffw">${esc(q.word.h)}</span><span class="vp-vl"></span>
      <div class="vp-fft"><i class="vp-fbi">${V.ok ? '✓' : '✕'}</i><div><b>${V.ok ? 'Correct! ' : 'Not quite! '}${esc(eq)}</b>${V.endAt === V.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div></div>`;
  }

  function fillBody(q) {
    const done = V.locked; const picked = V.picked;
    const tiles = q.chars.map((c, n) => (n === q.blank
      ? `<div class="vp-ftile blank ${done ? (V.ok ? 'ok' : 'bad') : ''}">${picked != null ? esc(q.options[picked]) : ''}</div>`
      : `<div class="vp-ftile">${esc(c)}</div>`)).join('');
    const opts = q.options.map((o, k) => {
      const gone = V.hint === k; const right = done && k === q.answer; const wrong = done && k === picked && k !== q.answer;
      return `<button type="button" class="vp-fopt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''} ${gone ? 'gone' : ''}" data-vp="pick" data-k="${k}" ${done || gone ? 'disabled' : ''}>${esc(o)}${right ? '<i class="vp-fbadge">✓</i>' : wrong ? '<i class="vp-fbadge x">✕</i>' : ''}</button>`;
    }).join('');
    return `<div class="vp-fcard"><img class="vp-fd bl" src="/assets/practice/f-blossom.png" alt=""><img class="vp-fd ml" src="/assets/practice/f-mtn-l.png" alt=""><img class="vp-fd mr" src="/assets/practice/f-mtn-r.png" alt="">
      <div class="vp-fpill">Complete the missing character · 补全词语</div>
      <div class="vp-fword"><img class="vp-fsp" src="/assets/practice/f-spark-l.png" alt="">${tiles}<img class="vp-fsp" src="/assets/practice/f-spark-r.png" alt=""></div>
      <div class="vp-fsound">${sndBtn(q.say, 'pill')}${pyOn('fill') ? `<span class="vp-fpy">${esc(q.word.p)}</span>` : ''}</div>
      <div class="vp-fmean"><span class="vp-fchip">${esc(q.word.m)}</span></div>
      <div class="vp-ftiles">${opts}</div>${fillFeedback(q)}</div>`;
  }

  function breakdown(q) {
    const D = DATA || {};
    const rows = q.chars.map((c, n) => {
      if (n === q.blank && !V.locked) return '<div class="vp-brow"><span class="vp-bh">?</span><div class="vp-bt2"><b>…</b><small>Answer to reveal 答对后显示</small></div></div>';
      const e = D[c] || {}; const mean = isVI() ? compMean(c) : String(e.d || '').split(/[;,]/).slice(0, 2).map((x) => x.trim()).filter(Boolean).join(' / ');
      return `<div class="vp-brow"><span class="vp-bh">${esc(c)}</span><div class="vp-bt2">${pyOn('fill') && e.p ? `<b>${esc(e.p)}</b>` : ''}<small>${esc(mean)}</small></div>
        <button type="button" class="vp-wp" data-vp="say" data-t="${esc(c)}" aria-label="Play ${esc(c)}">▶</button></div>`;
    }).join('');
    return rows;
  }

  function quizFill() {
    const q = V.qs[V.i]; const M = MODES.fill; const pct = Math.round((V.i + (V.locked ? 1 : 0)) / V.qs.length * 100);
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lno = `${/^found/i.test(String(L.id)) ? 'Foundation' : 'Lesson'} ${String(L.no == null ? '' : L.no).padStart(2, '0')}`;
    const last = isEnd(); const done = V.i + (V.locked ? 1 : 0);
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / ${esc(lno)} / <a data-vp="hub">Vocabulary</a> / ${M.en}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">${M.en} · ${M.zh}</h1></div>
      <div class="vp-bar3"><span class="vp-bq3">Question <b>${V.i + 1}</b> / ${V.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ +${V.xp} XP</span>${pyBox('fill', 'bar')}<button type="button" class="vp-exit sm" data-vp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-vp="exit">⎘ Exit 退出</button></div>
      <div class="vp-grid q"><div>${q.word && q.word.synth ? '<span class="vp-gen">✨ Number built from the counting rule (app-generated) 按数字规则生成</span>' : ''}${fillBody(q)}
        <div class="vp-ffoot"><span class="vp-ffl"><button type="button" class="vp-prevbtn" data-vp="prev" ${V.i === 0 ? 'disabled' : ''}>‹ Previous 上一题</button> <button type="button" class="vp-hintbtn" data-vp="hint" ${V.locked || V.hint != null ? 'disabled' : ''}>💡 Show hint 提示</button></span>
          <button type="button" class="vp-next wide" data-vp="next" ${V.locked ? '' : 'disabled'}>${last ? 'See results' : 'Next question'} →</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/f-ic-book.png" alt="">Word breakdown · 词语拆解</h3><div class="vp-brk">${breakdown(q)}</div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/f-ic-target.png" alt="">Your progress · 学习进度</h3><div class="vp-row c"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${Math.round(done / V.qs.length * 360)}deg,#EDE9FE 0)"><span><b>${done} / ${V.qs.length}</b>completed</span></div></div></div>
      </aside></div></div>`;
  }

  // ---------- Character Insights screen ----------
  let wtok = 0; let wrt = null;
  function mountWriter() {
    if (!V.modal) return;
    const box = V.host.querySelector('#vp-writer'); if (!box || !App.loadHanziWriter) return;
    const tok = ++wtok;
    App.loadHanziWriter().then((HW) => {
      if (tok !== wtok || !V.modal) return;
      box.innerHTML = '';
      wrt = HW.create(box, V.modal, { width: 260, height: 260, padding: 10, showOutline: true, strokeColor: '#2D1B4E', outlineColor: '#E5DEF7', highlightColor: '#7C3AED', strokeAnimationSpeed: 1, delayBetweenStrokes: 250 });
      wrt.animateCharacter();
    }).catch(() => { box.textContent = 'Stroke data needs an Internet connection. 需要网络加载笔顺数据。'; });
  }
  const modalHtml = () => (V.modal ? `<div class="vp-modal"><div class="vp-mbox"><h3>Practice strokes · 笔顺练习</h3><div id="vp-writer" class="vp-writer"></div>
      <div class="vp-lbtns"><button type="button" class="vp-pillbtn" data-vp="wanim">▶ Animate</button><button type="button" class="vp-pillbtn" data-vp="wquiz">✍ Trace it</button><button type="button" class="vp-pillbtn" data-vp="mclose">✕ Close</button></div></div></div>` : '');

  function quizInsights() {
    const q = V.qs[V.i]; const M = MODES.insights; const pct = Math.round((V.i + (V.locked ? 1 : 0)) / V.qs.length * 100);
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lno = `${/^found/i.test(String(L.id)) ? 'Foundation' : 'Lesson'} ${String(L.no == null ? '' : L.no).padStart(2, '0')}`;
    const done = V.locked; const picked = V.picked; const py = pyOn('insights'); const last = isEnd();
    const ask = q.asked === 'meaning' ? ['Which component suggests the meaning?', '哪个部件提示字义？'] : ['Which component gives the sound clue?', '哪个部件提示读音？'];
    const tile = (ch, role) => (role === 'm'
      ? `<div class="vp-icomp m"><span class="vp-itile">${esc(ch)}</span><div><em class="vp-tag m">Meaning · 意符</em><b>${esc(isVI() ? (compMean(q.se) || '') : q.seDef) || '&nbsp;'}</b></div></div>`
      : role === 's' ? `<div class="vp-icomp s"><span class="vp-itile">${esc(ch)}</span><div><em class="vp-tag s">Sound · 声符</em><b>${py ? esc(q.phPy) : '&nbsp;'}</b></div></div>`
        : `<div class="vp-icomp n"><span class="vp-itile">${esc(ch)}</span><div class="vp-iq">?</div></div>`);
    const parts = done ? [tile(q.se, 'm'), tile(q.ph, 's')] : q.options.map((o) => tile(o, 'n'));
    const opts = q.options.map((o, k) => {
      const right = done && k === q.answer; const wrong = done && k === picked && k !== q.answer;
      return `<button type="button" class="vp-iopt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-vp="pick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`;
    }).join('');
    const fb = done ? `<div class="vp-ifb ${V.ok ? 'ok' : 'bad'}"><i class="vp-fbi">${V.ok ? '✓' : '✕'}</i><div class="vp-ifbt"><b>${V.ok ? 'Correct! ' : 'Not quite! '}</b>${esc(V.ok ? q.good : q.bad)}${V.endAt === V.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div>
      <button type="button" class="vp-next" data-vp="next">${last ? 'See results' : 'Next question'} →</button></div>` : '';
    const tip = done ? `<div class="vp-itip">“${esc(q.char)}” = ${esc(q.se)} (meaning: ${esc(isVI() ? compMean(q.se) : q.seDef)}) + ${esc(q.ph)}${py ? ` (sound: ${esc(q.phPy)})` : ' (sound part)'}${isVI() ? '.' : `, together meaning “${esc(q.def)}.”`}</div>` : '<div class="vp-itip">Look for the part that hints at the <b>meaning</b> and the part that hints at the <b>sound</b>. 找出提示意思和读音的部件。</div>';
    const rel = done ? [q.char, ...q.related].slice(0, 3) : [];
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / ${esc(lno)} / <a data-vp="hub">Vocabulary</a> / ${M.en}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">${M.en} · ${M.zh}</h1></div>
      <div class="vp-bar3"><span class="vp-bq3">Question ${V.i + 1} of ${V.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp"><i class="vp-coin">XP</i> +${V.xp}</span>${pyBox('insights', 'bar')}<button type="button" class="vp-exit sm" data-vp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-vp="exit">⎘ Exit 退出</button></div>
      <div class="vp-grid q"><div>
        <div class="vp-ihero"><img class="vp-fd" style="right:0;top:0;height:100%;-webkit-mask-image:linear-gradient(to left,#000 50%,transparent);mask-image:linear-gradient(to left,#000 50%,transparent)" src="/assets/practice/p-blossom.png" alt="">
          <img class="vp-ihm" src="/assets/practice/q-mas.png" alt=""><div class="vp-ibw"><div class="vp-ibigtile">${esc(q.char)}</div>${py ? `<span class="vp-ipy">${esc(q.py)}</span>` : ''}</div>
          <div class="vp-imeta"><div class="vp-idef">${esc(isVI() ? q.wordM : q.def)}</div></div>${sndBtn(q.say, 'out')}</div>
        <div class="vp-icard"><h2 class="vp-qh">Break down the character · 拆解汉字</h2>
          <div class="vp-ibreak">${parts[0]}<span class="vp-plus">+</span>${parts[1]}<span class="vp-plus">→</span><div class="vp-icomp r"><span class="vp-ibig2">${esc(q.char)}</span><span class="vp-ipill">${py ? esc(q.py) + ' · ' : ''}${esc(isVI() ? q.wordM : q.def)}</span></div></div></div>
        <div class="vp-icard"><h2 class="vp-qh2"><img class="vp-ic" src="/assets/practice/i-ic-q.png" alt="">${ask[0]} · ${ask[1]}</h2><div class="vp-iopts">${opts}</div>${fb}</div>
        ${navRow()}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/i-ic-bulb.png" alt="">Memory tip · 记忆技巧</h3><div class="vp-lmas"><img src="/assets/practice/i-mas.png" alt="" style="width:70%"></div>
          <div class="vp-ipillw">Meaning + Sound = Character</div>${tip}</div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/i-ic-link.png" alt="">Related characters · 相关汉字</h3>
          ${done ? `<small>Characters with the same <b>${esc(q.se)}</b> component 同部件汉字</small><div class="vp-rel2">${rel.map((c) => `<span>${esc(c)}</span>`).join('')}</div><small class="vp-src">Component data: Make Me a Hanzi (app data, not from the textbook).</small>` : '<small>Answer the question to see related characters. 答题后显示。</small>'}</div>
        <button type="button" class="vp-strokebtn" data-vp="strokes"><img class="vp-ic" src="/assets/practice/i-ic-pen.png" alt="">Practice strokes · 笔顺练习</button>
      </aside></div>${modalHtml()}</div>`;
  }

  function quiz() {
    const m = V.qs[V.i].mode;
    if (m === 'write' && App.vpWrite) return App.vpWrite.quiz();
    if (m === 'build' && App.vpBuild) return App.vpBuild.quiz();
    return m === 'match' ? quizMatch() : m === 'listen' ? quizListen() : m === 'fill' ? quizFill() : m === 'insights' ? quizInsights() : quizStd();
  }
  function quizStd() {
    const q = V.qs[V.i]; const M = MODES[q.mode]; const pct = Math.round((V.i + (V.locked ? 1 : 0)) / V.qs.length * 100);
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lno = `${/^found/i.test(String(L.id)) ? 'Foundation' : 'Lesson'} ${String(L.no == null ? '' : L.no).padStart(2, '0')}`;
    const mastered = masteredCount(); const tot = V.words.length; const rp = tot ? Math.round(mastered / tot * 100) : 0;
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / ${esc(lno)} / <a data-vp="hub">Vocabulary</a> / ${M.en}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">${M.en} · ${M.zh}</h1></div>
      <div class="vp-grid q"><div>
        <div class="vp-bar2"><img class="vp-bmas2" src="/assets/practice/q-mas.png" alt=""><div class="vp-bq"><span>Question <b>${V.i + 1}</b> of ${V.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div></div>
          <span class="vp-sep"></span><span class="vp-xp">⭐ XP +${V.xp}</span>${hearts()}${pyBox(q.mode, 'bar')}<button type="button" class="vp-exit sm" data-vp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-vp="exit">⎘ Exit</button></div>
        <div class="vp-qcard"><h2 class="vp-qh">${(q.title || M.ask)[0]} · ${(q.title || M.ask)[1]}</h2>${q.word && q.word.synth ? '<span class="vp-gen">✨ Number built from the counting rule (app-generated) 按数字规则生成</span>' : ''}${body(q)}${feedback(q)}</div>${navRow()}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/q-ic-prog.png" alt="">Lesson Progress</h3><div class="vp-row c"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${rp * 3.6}deg,#EDE9FE 0)"><span><b>${mastered} / ${tot}</b>Words<br>mastered</span></div></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/q-ic-tip.png" alt="">Learning Tip · 学习小贴士</h3><div class="vp-row c"><img src="/assets/practice/q-books.png" alt="" style="width:70%;height:auto"></div><div class="vp-tipbody">${tipHtml(q)}</div></div>
      </aside></div></div>`;
  }

  const LBL = { meaning: 'Meaning', match: 'Match', listen: 'Listen', build: 'Build', insights: 'Insights', write: 'Write' };
  function result() {
    const n = V.results.length; const ok = V.results.filter((r) => r.ok).length; const r = n ? ok / n : 0;
    const wrong = V.results.filter((r2) => !r2.ok);
    const only = [...new Set(wrong.map((x) => x.word.h))]; const cleared = [...new Set(V.cleared)];
    const rows = wrong.map((x) => `<div class="vp-wrow"><b>${esc(x.word.h)}</b><span>${esc(x.word.p)}</span><span>${esc(x.word.m)}</span><small>${LBL[x.mode]}</small>
      <button type="button" class="vp-wp" data-vp="say" data-t="${esc(x.word.h)}">▶</button></div>`).join('');
    return `<div class="vp"><div class="vp-card vp-sum">${mascot(V.out ? 'too_hard' : r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard', 140)}
      <h2>${ok} / ${n} correct 答对</h2><p>${Math.round(r * 100)}% · ${V.xp} XP</p>${V.out ? '<p class="vp-outmsg">💔 Out of hearts! 爱心用完了。XP was reset to 0 — start a new attempt to earn XP again. 经验已归零，重新开始练习可再次获得经验。</p>' : ''}
      ${cleared.length ? `<p class="vp-clear">🎉 Cleared from your mistakes 已移出错题: ${cleared.map(esc).join(' · ')}</p>` : ''}${V.review ? `<p class="vp-small">${wrongList().length} word(s) still to review. 还有 ${wrongList().length} 个词待复习。</p>` : ''}
      ${wrong.length ? `<h3>Review your mistakes 错题回顾</h3><div class="vp-wlist">${rows}</div>` : '<p>🌟 Perfect round! 全部答对！</p>'}
      <div class="vp-lbtns">${only.length >= 1 ? `<button type="button" class="vp-btn main" data-vp="redo" data-w="${esc(only.join('|'))}">▶ Practise mistakes 练习错题</button>` : ''}
        <button type="button" class="vp-btn ${V.out ? 'main' : ''}" data-vp="again">↻ ${V.out ? 'Start again 重新开始' : 'Try again'}</button><button type="button" class="vp-btn" data-vp="hub">${backTo() ? '‹ Back to Textbook · Vocabulary 返回教材' : '‹ Back to modes'}</button></div></div></div>`;
  }

  function paint() {
    if (!V.host) return;
    const html = V.view === 'quiz' ? quiz() : V.view === 'result' ? result() : hub();
    V.host.innerHTML = window.PracticeI18n ? window.PracticeI18n.loc(html) : html; // Vietnamese UI for Chinese-Vietnamese learners
    if (V.view === 'quiz' && V.mm) drawLines();
    if (V.view === 'quiz' && V.modal) mountWriter();
    if (App.vpWrite) App.vpWrite.after();
  }

  // ---------- events ----------
  // Opened from the Textbook › Vocabulary quiz: Back / Exit / "Back to modes" return to that Textbook screen (set in tb-screens.js).
  const backTo = () => { const r = App.vocabPractice && App.vocabPractice.returnTo; return r && r.lessonId === V.lessonId && Date.now() - r.at < 6 * 3600e3 && /^#\/practice/.test(window.location.hash) ? r.hash : ''; };
  function goBackTo() { const h = backTo(); if (!h) return false; App.vocabPractice.returnTo = null; window.location.hash = h; return true; }
  window.addEventListener('hashchange', () => { if (App.vocabPractice && App.vocabPractice.returnTo && !/^#\/practice/.test(window.location.hash)) App.vocabPractice.returnTo = null; });
  function onClick(e) {
    if (!V.host.querySelector('.vp')) return;
    const el = e.target.closest('[data-vp]'); if (!el || el.disabled || el.classList.contains('dis')) return;
    const a = el.dataset.vp; const q = V.qs[V.i];
    switch (a) {
      case 'say': if (el.dataset.play) V.plays += 1; say(el.dataset.t, el.dataset.rate ? Number(el.dataset.rate) : 0.9); if (el.dataset.play) paint(); break;
      case 'start': start(el.dataset.mode); break;
      case 'review': start(LS.get('vp_rmode', 'mixed'), wrongList(), true); break;
      case 'redo': start(V.mode, V.mode === 'insights' ? null : el.dataset.w.split('|')); break;
      case 'again': start(V.mode); break;
      case 'hub': if (goBackTo()) break; V.view = 'hub'; paint(); break;
      case 'all': V.ctx.onAll(); break;
      case 'overview': V.ctx.onOverview(); break;
      case 'exit': exitAsk(() => { if (goBackTo()) return; V.view = 'hub'; paint(); }); break;
      case 'pick': answer(Number(el.dataset.k)); break;
      case 'check': if (V.picked != null) answer(V.picked); break;
      case 'pytoggle': e.preventDefault(); setPy(el.dataset.mode, !pyOn(el.dataset.mode)); paint(); break;
      case 'hint': { const qq = V.qs[V.i]; if (qq && qq.options && !V.locked && V.hint == null) { const wrong = qq.options.map((_, k) => k).filter((k) => k !== qq.answer); V.hint = wrong[Math.floor(Math.random() * wrong.length)]; paint(); } break; }
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'strokes': V.modal = V.qs[V.i].char || null; paint(); break;
      case 'mclose': V.modal = null; wtok++; paint(); break;
      case 'wanim': if (wrt) wrt.animateCharacter(); break;
      case 'wquiz': if (wrt) wrt.quiz(); break;
      case 'sfx': LS.set('vp_sfx', !sfxOn()); if (sfxOn()) sfx(true); paint(); break;
      case 'report': { const r = LS.get('vp_reports', []); const qq = V.qs[V.i]; r.push({ lesson: V.lessonId, mode: qq.mode, word: (qq.word && qq.word.h) || qq.char || '', at: Date.now() }); LS.set('vp_reports', r); if (App.showToast) App.showToast('Thanks for the report! 感谢反馈'); break; }
      case 'mleft': { const i = Number(el.dataset.i); if (V.mm.selR != null) { delete V.mm.pairs[i]; V.mm.pairs[i] = V.mm.selR; V.mm.selR = null; V.mm.sel = null; paint(); break; } if (V.mm.pairs[i] != null) delete V.mm.pairs[i]; V.mm.sel = i; say(q.pairs[i].h); paint(); break; }
      case 'mright': { const ri = Number(el.dataset.i); const li = Object.keys(V.mm.pairs).find((x) => V.mm.pairs[x] === ri); if (li != null) { delete V.mm.pairs[li]; V.mm.sel = null; V.mm.selR = null; paint(); } else if (V.mm.sel != null) { V.mm.pairs[V.mm.sel] = ri; V.mm.sel = null; V.mm.selR = null; paint(); } else { V.mm.selR = V.mm.selR === ri ? null : ri; paint(); } break; }
      case 'mreset': V.mm.pairs = {}; V.mm.sel = null; V.mm.selR = null; paint(); break;
      case 'mcheck': checkMatch(); break;
      default: if (a.charAt(0) === 'w' && App.vpWrite) App.vpWrite.click(a, el); else if (a.charAt(0) === 'b' && App.vpBuild) App.vpBuild.click(a, el); break;
    }
  }
  function onKey(e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !V.host.querySelector('.vp')) return;
    const el = e.target.closest && e.target.closest('.vp-mode'); if (!el || el.classList.contains('dis')) return;
    e.preventDefault(); start(el.dataset.mode);
  }
  function onChange(e) {
    const t = e.target.dataset && e.target.dataset.vpSel; if (!t || !V.host.querySelector('.vp')) return;
    if (t === 'rmode') { LS.set('vp_rmode', e.target.value); return; }
    if (t === 'level') { V.level = e.target.value; const l = V.ctx.lessons.find((x) => x.level === V.level); if (l) V.ctx.onLesson(l.id); } else V.ctx.onLesson(e.target.value);
  }

  // Pause & continue: the set is auto-saved while it is open (practice-resume.js). Opening an exercise that has an unfinished set asks Continue / Start over.
  const resumeTag = (m) => `vp|${V.lessonId}|${m}`;
  // Exit button: "Leave this session?" (Save & Exit / Exit Without Saving / Keep Learning).
  function exitAsk(leave) {
    const P = App.practiceResume; const answered = V.i + (V.locked ? 1 : 0);
    if (!P || !answered) { if (!P && !window.confirm('Leave this practice? 要离开练习吗？')) return; leave(); return; } // nothing answered yet: nothing to save
    const L0 = ((V.ctx && V.ctx.lessons) || []).find((l) => l.id === V.lessonId) || {}; const tag = resumeTag(V.mode);
    P.confirmExit({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Vocabulary 词汇', mode: V.mode, n: V.i + 1, total: V.qs.length, answered },
      { onSave: () => { P.save(tag, V, ['words']); leave(); }, onDiscard: () => { leave(); P.clear(tag); } });
  }
  function resumeHook() {
    if (App.practiceLayout) App.practiceLayout.mobile(V.host);
    const P = App.practiceResume; if (!P || !V.host) return;
    if (V.view === 'quiz') P.save(resumeTag(V.mode), V, ['words']); else if (V.view === 'result') P.clear(resumeTag(V.mode));
  }
  { const _paint = paint; paint = function () { _paint(); try { resumeHook(); } catch (e) { /* optional */ } }; }
  { const _start = start; start = function () {
    const a = arguments; const P = App.practiceResume; const mode = a[0]; const r = P && !a[2] && mode ? P.load(resumeTag(mode)) : null;
    if (!r) return _start.apply(null, a);
    const L0 = ((V.ctx && V.ctx.lessons) || []).find((l) => l.id === V.lessonId) || {};
    P.ask({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Vocabulary 词汇', mode, answered: r.answered, total: r.data.qs.length, at: r.at },
      { onContinue: async () => { const d = r.data; await loadChars(d.qs.flatMap((q) => Array.from(`${(q.word && q.word.h) || ''}${q.char || ''}${q.se || ''}${q.ph || ''}${(q.pairs || []).map((p) => p.h).join('')}`))); Object.assign(V, d, { view: 'quiz', modal: null }); if (V.locked) next(); else paint(); }, onRestart: () => { P.clear(resumeTag(mode)); _start.apply(null, a); } });
  }; }
  App.vocabPractice = {
    mount(host, ctx) {
      V.host = host; V.ctx = ctx; if (App.vpWrite) App.vpWrite.bind(host); if (App.vpBuild) App.vpBuild.bind(host);
      if (!host._vp) { host._vp = true; host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey); }
      if (V.lessonId !== ctx.lessonId) { V.lessonId = ctx.lessonId; V.view = 'hub'; V.level = null; }
      V.words = G.words(ctx.lesson);
      ctx.ready = !!DATA;
      paint();
      if (!DATA) loadData().then(() => { ctx.ready = true; if (V.view === 'hub') paint(); });
      if (App.vocabPractice.wantMode && V.words.length && !ctx.loading) { const wm = App.vocabPractice.wantMode; App.vocabPractice.wantMode = null; start(wm); return; }
      if (App.vocabPractice.wantReview && V.words.length && !ctx.loading) { App.vocabPractice.wantReview = false; start(LS.get('vp_rmode', 'mixed'), wrongList(), true); }
    },
  };

  // Shared with vocab-write.js (Write the Word)
  App.vocabPractice.api = { V, esc, LS, say, sfx: (ok) => sfx(ok), record: (...a) => record(...a), loseHeart: () => loseHeart(), paint: () => paint(), isEnd: () => isEnd(), hearts: () => hearts(), explainWord: (w) => explainWord(w), pyOn, pyBox, sfxOn, shuffle: (a) => G.shuffle(a) };

  const CSS = `
  .vp{--p:#7C3AED;color:#2D1B4E;max-width:1180px;margin:0 auto}.vp *{box-sizing:border-box}
  .vp-crumb{display:inline-block;background:#fff;border-radius:999px;padding:6px 16px;font-size:13px;margin-bottom:10px;box-shadow:0 2px 8px rgba(124,58,237,.12)}.vp-crumb a{color:#7C3AED;cursor:pointer;font-weight:700}
  .vp-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px}@media(max-width:1350px){.vp-grid{grid-template-columns:1fr}.vp-side{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;align-items:start}.vp-side>.vp-card{margin-bottom:0}}
  .vp-banner{position:relative;overflow:hidden;min-height:196px;display:flex;align-items:center;gap:20px;padding:14px 24px 14px 290px;border-radius:24px;background:linear-gradient(120deg,#E9D5FF,#FCE7F3 70%,#FFF);margin-bottom:12px;box-shadow:0 4px 18px rgba(124,58,237,.12)}
  .vp-bmas{position:absolute;left:0;top:0;height:100%;width:auto;-webkit-mask-image:linear-gradient(to right,#000 80%,transparent);mask-image:linear-gradient(to right,#000 80%,transparent)}
  .vp-bbl{position:absolute;right:0;top:0;height:100%;width:auto;-webkit-mask-image:linear-gradient(to right,transparent,#000 40%);mask-image:linear-gradient(to right,transparent,#000 40%)}
  .vp-bbk{position:absolute;right:120px;bottom:0;height:62%;width:auto}
  .vp-head{position:relative;min-height:80px}.vp-head::before{content:'';position:absolute;right:-8px;top:-44px;width:360px;height:140px;background:url('/assets/practice/hdr-bg.png') right top/auto 100% no-repeat;-webkit-mask-image:linear-gradient(to left,#000 55%,transparent);mask-image:linear-gradient(to left,#000 55%,transparent);pointer-events:none}
  .vp-head>*{position:relative}.vp-ptitle{margin:4px 0 0;font-size:32px;border-left:4px solid #F43F8E;padding-left:12px}.vp-head p{margin:2px 0 10px 16px;color:#6B5B8E}
  .vp-ic{height:30px;width:auto;vertical-align:middle;margin-right:8px;border-radius:8px}.vp-card h3{display:flex;align-items:center}
  .vp-bt{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:8px}.vp-bt h1{margin:0;font-size:30px;color:#4C1D95}
  .vp-pill{background:#fff;border-radius:999px;padding:6px 16px;font-weight:700;color:#4C1D95}
  .vp-start{border:0;border-radius:999px;padding:13px 34px;font-size:17px;font-weight:800;color:#fff;background:linear-gradient(135deg,#7C3AED,#9F67FF);box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer}.vp-start:disabled{opacity:.5}
  .vp-sel{display:flex;gap:10px;flex-wrap:wrap;align-items:center;background:rgba(255,255,255,.7);border-radius:18px;padding:10px 14px;margin-bottom:6px}
  .vp-sel select{border:1.5px solid #DDD0FA;border-radius:12px;padding:9px 12px;font-weight:700;background:#fff;color:#2D1B4E;max-width:100%}.vp-sel select:nth-child(2){flex:1;min-width:160px}
  .vp-lnk{border:0;background:#FCE7F3;color:#BE185D;border-radius:12px;padding:9px 14px;font-weight:700;cursor:pointer}
  .vp-h{font-size:19px;margin:14px 0 10px;border-left:4px solid #F43F8E;padding-left:10px;color:#2D1B4E}
  .vp-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  .vp-mode{position:relative;overflow:hidden;text-align:left;border:0;border-radius:20px;padding:14px;cursor:pointer;color:#2D1B4E;box-shadow:0 4px 16px rgba(124,58,237,.12);display:flex;flex-direction:column;gap:6px;background:var(--bg) center 10px/100% auto no-repeat,linear-gradient(180deg,var(--t),var(--b))}
  .vp-mode>*{position:relative}.vp-mode.dis{opacity:.55;cursor:default}
  .vp-mrow1{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
  .vp-pyt{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.85);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;color:#4C1D95;cursor:pointer;user-select:none}
  .vp-pyt input{width:15px;height:15px;accent-color:#7C3AED;margin:0;pointer-events:none}.vp-pyt.bar{font-size:14px;padding:7px 14px;border:1.5px solid #DDD0FA;background:#fff}
  .vp-mode.meaning{--t:#fee9f6;--b:#fdedf9;--bg:url('/assets/practice/bgm-meaning.png')}.vp-mode.match{--t:#eedffd;--b:#f8eefd;--bg:url('/assets/practice/bgm-match.png')}.vp-mode.listen{--t:#e3ebfd;--b:#f2f4fd;--bg:url('/assets/practice/bgm-listen.png')}.vp-mode.build,.vp-mode.fill{--t:#fbeae6;--b:#fef5f1;--bg:url('/assets/practice/bgm-fill.png')}.vp-mode.insights{--t:#f8e4fa;--b:#fbeffe;--bg:url('/assets/practice/bgm-insights.png')}
  .vp-mode:hover:not(.dis){transform:translateY(-3px)}
  .vp-mode p{margin:2px 0 4px;font-size:13px;color:#4C3A75;min-height:36px}.vp-prev{flex:none;width:100%;aspect-ratio:326/118}
  .vp-pv.big{background:#fff;border-radius:12px;padding:6px 14px;font-family:var(--font-chinese,inherit);font-size:26px;font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,.08)}
  .vp-pv-opts{display:grid;gap:4px}.vp-pv-opts i{font-style:normal;font-size:12px;background:#fff;border-radius:8px;padding:2px 14px}.vp-pv-opts i.on{outline:2px solid #7C3AED}.vp-pv-arrow{font-size:22px;color:#7C3AED;font-weight:800}.vp-pv-snd{font-size:44px}.vp-pv-wave{color:#7C3AED;letter-spacing:2px;font-size:20px}
  .vp-mfoot{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.vp-mfoot em{font-style:normal;font-size:12px;font-weight:700;margin-left:auto}.vp-chip{background:#EDE9FE;border-radius:999px;padding:2px 10px;font-size:11.5px;color:#5B21B6;font-weight:700}.vp-chip.big{font-size:16px;padding:5px 18px}
  .vp-go{width:28px;height:28px;border-radius:50%;background:#fff;display:grid;place-items:center;color:#7C3AED;font-weight:800}.vp-mbar{height:6px;border-radius:9px;background:#fff;overflow:hidden}.vp-mbar i{display:block;height:100%;background:linear-gradient(90deg,#7C3AED,#C084FC)}
  .vp-card{background:#fff;border-radius:22px;padding:16px;margin-bottom:14px;box-shadow:0 4px 18px rgba(124,58,237,.10)}.vp-card h3{margin:0 0 10px;font-size:15px;color:#4C1D95}
  .vp-wlist{max-height:330px;overflow:auto;display:grid;gap:8px}.vp-w,.vp-wrow{display:flex;align-items:center;gap:10px;background:#FAF5FF;border-radius:14px;padding:6px 10px}
  .vp-wh{font-family:var(--font-chinese,inherit);font-size:22px;font-weight:800;min-width:56px}.vp-wt{flex:1;display:flex;flex-direction:column;font-size:14px}.vp-wt small{color:#6B5B8E}
  .vp-wp{width:32px;height:32px;border-radius:50%;border:0;background:#EDE9FE;color:#7C3AED;cursor:pointer;flex:none}
  .vp-row{display:flex;align-items:center;gap:14px}.vp-row.c{justify-content:center;margin:8px 0}.vp-row small{color:#6B5B8E}
  .vp-ring{width:104px;height:104px;border-radius:50%;display:grid;place-items:center;flex:none}.vp-ring span{width:78px;height:78px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px}.vp-ring b{font-size:19px}
  .vp-num{font-size:38px;font-weight:800;color:#F43F8E;background:#FCE7F3;border-radius:14px;padding:2px 22px}
  .vp-btn{padding:10px 20px;border-radius:999px;border:1.5px solid #DDD0FA;background:#fff;color:#4C3A75;font-weight:700;cursor:pointer}.vp-btn:disabled{opacity:.45;cursor:default}.vp-btn.ghost{margin-top:8px}.vp-btn.main{background:linear-gradient(135deg,#7C3AED,#9F67FF);border:0;color:#fff;box-shadow:0 6px 16px rgba(124,58,237,.3);margin-top:0}
  .vp-title{font-size:28px;margin:4px 0 10px;border-left:4px solid #F43F8E;padding-left:12px;color:#2D1B4E}
  .vp-bar{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#fff;border-radius:20px;padding:8px 16px;margin-bottom:12px;box-shadow:0 4px 14px rgba(124,58,237,.1)}.vp-bm{margin:-16px 0 -4px}
  .vp-prog{flex:1;min-width:120px;height:9px;border-radius:9px;background:#EDE9FE;overflow:hidden}.vp-prog i{display:block;height:100%;background:linear-gradient(90deg,#7C3AED,#C084FC)}.vp-xp{background:#FFF7ED;border-radius:999px;padding:5px 12px;font-weight:700}
  .vp-hearts i{font-style:normal;color:#E5DEF7;font-size:22px;margin:0 1px}.vp-hearts i.on{color:#F43F5E}
  .vp-qcard{background:#fff;border-radius:24px;padding:22px;box-shadow:0 4px 18px rgba(124,58,237,.10)}.vp-qh{margin:0 0 14px;font-size:20px;border-left:4px solid #F43F8E;padding-left:10px}
  .vp-stim{display:flex;align-items:center;justify-content:center;gap:18px;background:linear-gradient(120deg,#F3E8FF,#FDF2F8);border-radius:20px;padding:20px;margin-bottom:12px}
  .vp-hz{font-family:var(--font-chinese,inherit);font-size:64px;font-weight:800;line-height:1.1;text-align:center}.vp-py{color:#6B5B8E;font-size:20px;text-align:center}.vp-py.big{font-size:26px;font-weight:700;color:#2D1B4E}
  .vp-snd{width:48px;height:48px;border-radius:50%;border:0;background:#7C3AED;color:#fff;font-size:20px;cursor:pointer;flex:none}.vp-snd.sm{width:38px;height:38px;font-size:16px}.vp-snd.big{width:92px;height:92px;font-size:38px}
  .vp-ask{text-align:center;background:#EDE9FE;border-radius:999px;padding:7px 18px;font-weight:700;width:fit-content;margin:6px auto 14px;color:#4C1D95}
  .vp-opts{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:700px){.vp-opts{grid-template-columns:1fr}}
  .vp-opt{display:flex;align-items:center;gap:12px;border:2px solid #E5DEF7;border-radius:16px;background:#fff;padding:12px 14px;font-size:19px;cursor:pointer;color:#2D1B4E;text-align:left}
  .vp-opt b{width:34px;height:34px;border-radius:50%;background:#EDE9FE;color:#6D28D9;display:grid;place-items:center;font-size:15px;flex:none}.vp-opt small{color:#6B5B8E;font-size:14px}.vp-ohz{font-family:var(--font-chinese,inherit);font-size:26px;font-weight:800}
  .vp-opt:hover:not(:disabled){border-color:#A78BFA}.vp-opt.sel,.vp-tile.sel{border-color:#7C3AED;background:#F3E8FF}.vp-opt.ok,.vp-tile.ok{border-color:#22C55E;background:#F0FDF4}.vp-opt.bad,.vp-tile.bad{border-color:#EF4444;background:#FEF2F2}
  .vp-listen{display:flex;flex-direction:column;align-items:center;gap:6px;background:linear-gradient(120deg,#F3E8FF,#EFF6FF);border-radius:20px;padding:18px;margin-bottom:14px}.vp-wave{color:#A78BFA;letter-spacing:3px;font-size:22px}.vp-lbtns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .vp-foot2{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:14px;color:#5B4B7E}
  .vp-cells{display:flex;justify-content:center;gap:14px;margin:8px 0}.vp-cell{min-width:84px;height:92px;border-radius:18px;background:#F3E8FF;display:grid;place-items:center;padding:0 12px;font-family:var(--font-chinese,inherit);font-size:52px;font-weight:800}.vp-cell.blank{background:#FFF;border:3px solid #F9A8D4}.vp-cell.ok{border-color:#22C55E;background:#F0FDF4}.vp-cell.bad{border-color:#EF4444}
  .vp-tiles{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:14px 0}.vp-tile{width:92px;height:92px;border-radius:18px;border:2px solid #E5DEF7;background:#FFF7ED;font-family:var(--font-chinese,inherit);font-size:44px;font-weight:800;cursor:pointer;color:#2D1B4E}.vp-tile.wide{width:200px}
  .vp-ihead{display:flex;align-items:center;gap:18px;justify-content:center;background:linear-gradient(120deg,#F3E8FF,#FDF2F8);border-radius:20px;padding:14px;margin-bottom:6px}.vp-ibig{font-family:var(--font-chinese,inherit);font-size:80px;font-weight:800;background:#fff;border-radius:18px;padding:0 20px}
  .vp-break{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;margin:8px 0}.vp-comp{display:flex;flex-direction:column;align-items:center;border-radius:16px;padding:10px 20px;background:#F5F3FF;min-width:120px}.vp-comp b{font-family:var(--font-chinese,inherit);font-size:40px}
  .vp-comp em{font-style:normal;font-size:12px;font-weight:700;padding:1px 10px;border-radius:999px;background:#fff}.vp-comp.m{background:#FDF2F8}.vp-comp.m em{color:#BE185D}.vp-comp.s{background:#EFF6FF}.vp-comp.s em{color:#1D4ED8}.vp-comp.r{background:#FAF5FF}.vp-plus{font-size:24px;font-weight:800;color:#7C3AED}
  .vp-tip{background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;padding:10px 12px;margin:8px 0}.vp-rel span{display:inline-block;font-family:var(--font-chinese,inherit);font-size:28px;background:#FDF2F8;border-radius:12px;padding:2px 12px;margin:4px 6px 0 0}.vp-src{display:block;color:#8B7BAE;margin-top:6px}
  .vp-mcols{display:grid;grid-template-columns:1fr 1fr;gap:26px}.vp-mrow{display:flex;align-items:center;gap:12px;width:100%;border:2px solid #E5DEF7;border-radius:999px;background:#fff;padding:10px 18px;margin-bottom:10px;font-size:20px;cursor:pointer;color:#2D1B4E;text-align:left}.vp-mrow b{font-family:var(--font-chinese,inherit)}.vp-mrow.r b{font-family:inherit}.vp-mrow small{color:#6B5B8E}
  .vp-dot{width:20px;height:20px;border-radius:50%;border:2px solid #C4B5FD;flex:none}.vp-mrow.sel{background:#8B5CF6;color:#fff;border-color:#8B5CF6}.vp-mrow.sel small{color:#EDE9FE}.vp-mrow.sel .vp-dot{background:#fff}.vp-mrow.paired{background:#EDE9FE;border-color:#A78BFA}.vp-mrow.paired .vp-dot{background:#7C3AED;border-color:#7C3AED}
  .vp-mrow.ok{background:#DCFCE7;border-color:#22C55E}.vp-mrow.bad{background:#FEE2E2;border-color:#EF4444}
  .vp-fb{display:flex;align-items:center;gap:14px;flex-wrap:wrap;border-radius:18px;padding:10px 16px;margin-top:16px;background:#F0FDF4}.vp-fb.bad{background:#FEF2F2}.vp-fb>div{flex:1;min-width:180px}.vp-fb .vp-btn{margin-left:auto}
  .vp-sum{text-align:center;padding:26px}.vp-sum .vp-wlist{text-align:left;max-width:640px;margin:0 auto 16px}.vp-wrow span{flex:1}.vp-wrow small{color:#8B7BAE}.vp-sum .vp-btn{margin-top:0}.vp-outmsg{background:#FEF2F2;color:#B91C1C;border-radius:14px;padding:10px 14px;font-weight:700}
  .vp-head.q::before{background:url('/assets/practice/q-hdr.png') center/100% 100% no-repeat;width:430px;height:138px;right:0;top:-44px;-webkit-mask-image:linear-gradient(to right,transparent,#000 40%),linear-gradient(to top,transparent,#000 45%);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent,#000 40%),linear-gradient(to top,transparent,#000 45%);mask-composite:intersect}
  .vp-grid.q{grid-template-columns:minmax(0,1fr) 300px}
  .vp-bar2{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:rgba(255,255,255,.85);border-radius:22px;padding:10px 20px 10px 190px;margin:0 0 14px;position:relative;min-height:84px;box-shadow:0 4px 14px rgba(124,58,237,.12)}
  .vp-bmas2{position:absolute;left:6px;bottom:2px;height:104px;width:auto;-webkit-mask-image:linear-gradient(to right,transparent,#000 16%,#000 84%,transparent),linear-gradient(to bottom,transparent,#000 14%,#000 90%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent,#000 16%,#000 84%,transparent),linear-gradient(to bottom,transparent,#000 14%,#000 90%,transparent);mask-composite:intersect}
  .vp-bq{flex:1;min-width:180px;font-size:20px}.vp-bq b{color:#7C3AED}.vp-bq .vp-prog{margin-top:6px}
  .vp-sep{width:1px;align-self:stretch;background:#E5DEF7}.vp-hearts i{font-size:26px}
  .vp-exit.sm{padding:10px 12px}.vp-exit{border:1.5px solid #DDD0FA;background:#fff;border-radius:14px;padding:10px 18px;font-weight:700;color:#2D1B4E;cursor:pointer}
  .vp-prompt{position:relative;overflow:hidden;border-radius:22px;background:linear-gradient(120deg,#F3E8FF,#FAF0FF);border:2px solid #EADCFB;text-align:center;padding:28px 20px 18px;margin:6px auto 14px;max-width:640px}
  .vp-prompt>img{position:absolute;pointer-events:none}.vp-pb{right:0;top:0;height:62%;-webkit-mask-image:linear-gradient(to left,#000 60%,transparent);mask-image:linear-gradient(to left,#000 60%,transparent)}
  .vp-pm{left:0;bottom:0;height:42%;-webkit-mask-image:linear-gradient(to right,#000 60%,transparent);mask-image:linear-gradient(to right,#000 60%,transparent)}.vp-pm.r{left:auto;right:0;transform:scaleX(-1);opacity:.8}
  .vp-psp{left:70px;top:14px;height:56px}.vp-pcore{position:relative;display:flex;align-items:center;justify-content:center;gap:22px}
  .vp-hz.big{font-size:96px;font-weight:700;color:#2D1B4E;letter-spacing:6px}.vp-prompt .vp-py{position:relative;font-size:26px;color:#6B5B8E}
  .vp-snd.round{width:60px;height:60px;font-size:24px;box-shadow:0 6px 14px rgba(124,58,237,.4)}
  .vp-opts.m{gap:14px}.vp-opts.m .vp-opt{padding:16px 20px;font-size:26px;border-radius:18px;background:rgba(255,255,255,.9);border-color:#E5DEF7}
  .vp-opts.m .vp-opt b{width:44px;height:44px;font-size:20px}.vp-opts.m .vp-opt span{flex:1}
  .vp-opt.ok{border-color:#7C3AED;background:#fff;box-shadow:0 4px 14px rgba(124,58,237,.25)}.vp-opt.bad{border-color:#EF4444;background:#FEF2F2}
  .vp-gen{display:inline-block;margin:-6px 0 10px 14px;background:#FFF6CC;color:#8A6D00;border-radius:999px;padding:3px 12px;font-size:12.5px;font-weight:700}
  .vp-mean{font-size:46px;font-weight:800;color:#2D1B4E;padding:10px 24px;line-height:1.2}.vp-mean.py{font-size:56px;color:#5B21B6}.vp-otxt{flex:1;font-size:26px}
  .vp-xp2{margin-top:6px;font-size:16px;color:#2D1B4E}.vp-xrows{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}.vp-xr{display:flex;align-items:center;gap:8px;background:#fff;border-radius:12px;padding:4px 10px;font-size:15px}.vp-xr i{font-style:normal;font-weight:700;color:#7C3AED}
  .vp-ck{width:34px;height:34px;border-radius:50%;background:#7C3AED;color:#fff;font-style:normal;display:grid;place-items:center;font-size:18px;font-weight:800}.vp-ck.x{background:#EF4444}
  .vp-fb2{display:flex;align-items:center;gap:16px;flex-wrap:wrap;border-radius:20px;padding:10px 16px;margin-top:18px;background:#E8F8EC}.vp-fb2.bad{background:#FDEEEE}
  .vp-fbm{height:92px;width:auto;border-radius:16px;margin:-6px 0}.vp-vl{width:1px;align-self:stretch;background:#CFE8D6}.vp-fb2.bad .vp-vl{background:#F1CFCF}
  .vp-fbt{flex:1;min-width:200px;display:flex;align-items:center;gap:12px}.vp-fbt b{font-size:24px;color:#1F2937}.vp-fbt small{display:block;font-size:13px;font-weight:400;color:#6B5B8E}
  .vp-fbi{width:40px;height:40px;border-radius:50%;background:#22C55E;color:#fff;font-style:normal;display:grid;place-items:center;font-size:22px;font-weight:800;flex:none}.vp-fb2.bad .vp-fbi{background:#EF4444}
  .vp-fbr{display:flex;flex-direction:column;align-items:center;gap:6px}.vp-next{border:0;border-radius:999px;padding:15px 34px;font-size:20px;font-weight:800;color:#fff;background:linear-gradient(135deg,#7C3AED,#9F67FF);box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer}
  .vp-report{color:#5B21B6;text-decoration:underline;cursor:pointer;font-size:14px}
  .vp-ring.big{width:190px;height:190px}.vp-ring.big span{width:150px;height:150px;font-size:18px;text-align:center;color:#2D1B4E}.vp-ring.big b{font-size:30px;display:block}
  .vp-tipt{font-size:16px;color:#4C3A75;margin:8px 0 0;line-height:1.5}.vp-tipbody{max-height:340px;overflow:auto;padding-right:4px}
  .vp-fchar{background:#FAF5FF;border-radius:14px;padding:8px 12px;margin-top:8px;font-size:14px;color:#4C3A75}.vp-fchar p{margin:4px 0}.vp-fh{font-family:var(--font-chinese,inherit);font-size:26px;color:#2D1B4E}.vp-fpy{font-weight:700;color:#7C3AED}.vp-fchar em{font-style:normal;color:#6B5B8E}
  .vp-fchar .m{background:#FCE7F3;border-radius:6px;padding:0 6px;font-family:var(--font-chinese,inherit);font-weight:700}.vp-fchar .s{background:#DBEAFE;border-radius:6px;padding:0 6px;font-family:var(--font-chinese,inherit);font-weight:700}.vp-frad{margin-top:2px;color:#6B5B8E}
  @media(max-width:1350px){.vp-grid.q{grid-template-columns:1fr}}
  .vp-bar3{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:rgba(255,255,255,.88);border-radius:20px;padding:10px 18px;margin-bottom:14px;box-shadow:0 4px 14px rgba(124,58,237,.12)}
  .vp-bq3{font-size:20px;font-weight:700}.vp-bq3 b{color:#7C3AED}.vp-bar3 .vp-prog{flex:1;min-width:140px}.vp-pct{color:#7C3AED}.vp-pill{background:#fff;border:1.5px solid #EADCFB;border-radius:999px;padding:2px 16px}
  .vp-sub{margin:-8px 0 14px 14px;color:#6B5B8E;font-size:17px}
  .vp-mgrid{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:18px;align-items:start}@media(max-width:1350px){.vp-mgrid{grid-template-columns:1fr}}
  .vp-mcols.m{position:relative;display:grid;grid-template-columns:1fr 1fr;column-gap:110px;max-width:760px}.vp-mcols.m>div{position:relative;z-index:1}.vp-lines{position:absolute;left:0;top:0;pointer-events:none;z-index:0;overflow:visible}
  .vp-mr{display:flex;align-items:center;gap:16px;width:100%;height:68px;border:2px solid #EDE6FB;border-radius:999px;background:#fff;padding:0 22px 0 14px;margin-bottom:14px;font-size:30px;color:#2D1B4E;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.10);text-align:left}
  .vp-mr b{font-family:var(--font-chinese,inherit);font-size:32px;font-weight:800}.vp-mr.r b{font-family:inherit;font-size:28px}.vp-mr small{font-size:14px;color:#6B5B8E;margin-left:auto}
  .vp-mi{width:34px;height:34px;border-radius:50%;border:2.5px solid #C9BDEB;display:grid;place-items:center;flex:none;color:#fff;font-size:18px;font-weight:800;background:#fff}
  .vp-mr.paired{background:#FFF6CC;border-color:#F3D56B}.vp-mr.paired .vp-mi{background:#F5B301;border-color:#F5B301}.vp-mr.ok{background:#E6F7EA;border-color:#8FD6A5}.vp-mr.ok .vp-mi{background:#22C55E;border-color:#22C55E}
  .vp-mr.bad{background:#FDEEEE;border-color:#F1B7B7}.vp-mr.bad .vp-mi{background:#EF4444;border-color:#EF4444}
  .vp-mr.sel{background:linear-gradient(135deg,#8B5CF6,#A78BFA);border-color:#8B5CF6;color:#fff}.vp-mr.sel small{color:#EDE9FE}.vp-mr.sel .vp-mi{background:transparent;border-color:#fff;color:#fff}
  .vp-mact{display:flex;gap:16px;flex-wrap:wrap;margin-top:6px}.vp-checkbtn{flex:1;min-width:240px;height:60px;border:0;border-radius:999px;font-size:22px;font-weight:800;color:#fff;background:linear-gradient(135deg,#7C3AED,#9F67FF);box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer}.vp-checkbtn:disabled{background:linear-gradient(135deg,#C4B5FD,#DDD0FA);box-shadow:none;cursor:default}
  .vp-resetbtn{height:60px;padding:0 30px;border:1.5px solid #DDD0FA;border-radius:999px;background:#fff;font-size:20px;font-weight:700;color:#5B21B6;cursor:pointer}
  .vp-mside{background:linear-gradient(180deg,#FAF7FF,#F3EEFF);border:1.5px solid #EDE6FB;border-radius:22px;padding:14px;display:flex;flex-direction:column;gap:12px}
  .vp-stat{display:flex;align-items:center;gap:10px;background:#fff;border-radius:16px;padding:10px 14px;font-weight:700;font-size:17px;box-shadow:0 2px 8px rgba(124,58,237,.08)}.vp-stat span{flex:1}.vp-stat b{font-size:30px;color:#7C3AED}.vp-stat .vp-ic{height:34px;margin:0}
  .vp-wmas{position:relative;text-align:center}.vp-wmas img{width:100%;height:auto;border-radius:16px;-webkit-mask-image:linear-gradient(to bottom,#000 80%,transparent);mask-image:linear-gradient(to bottom,#000 80%,transparent)}

  .vp-audio{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14px;background:linear-gradient(180deg,#EFE7FE,#F7F1FF);border-radius:22px;padding:22px 16px 16px;margin-bottom:16px;overflow:hidden}
  .vp-wv{width:100%;height:auto;max-height:70px;object-fit:cover;opacity:.95;-webkit-mask-image:linear-gradient(to right,transparent,#000 25%,#000);mask-image:linear-gradient(to right,transparent,#000 25%,#000)}.vp-wv.r{-webkit-mask-image:linear-gradient(to left,transparent,#000 25%,#000);mask-image:linear-gradient(to left,transparent,#000 25%,#000)}
  .vp-bigsnd{width:132px;height:132px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#A78BFA,#7C3AED 70%);box-shadow:0 0 0 12px rgba(167,139,250,.25),0 12px 28px rgba(124,58,237,.45);cursor:pointer;display:grid;place-items:center}
  .vp-tap{grid-column:1/-1;text-align:center;color:#6B5B8E;font-size:18px;margin-top:-2px}.vp-audio .vp-lbtns{grid-column:1/-1}
  .vp-pillbtn{border:0;background:#fff;border-radius:999px;padding:11px 26px;font-size:19px;font-weight:800;color:#5B21B6;box-shadow:0 4px 12px rgba(124,58,237,.18);cursor:pointer}
  .vp-opts.l .vp-opt{padding:12px 20px}.vp-ohz.big{font-size:42px}.vp-opts.l .vp-opt small{font-size:19px;margin-left:6px}.vp-sp{flex:1}
  .vp-foot3{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-top:14px;font-size:18px;color:#3B2A66}.vp-hint{color:#8B7BAE;font-size:15px;border-left:1px solid #E5DEF7;padding-left:18px}
  .vp-lmas{text-align:center;margin-bottom:10px}.vp-lmas img{width:100%;border-radius:16px;-webkit-mask-image:linear-gradient(to bottom,#000 82%,transparent);mask-image:linear-gradient(to bottom,#000 82%,transparent)}
  .vp-lmas .vp-bubble{margin:-30px 6px 0;font-size:20px}

  .vp-fcard{position:relative;overflow:hidden;border-radius:26px;background:linear-gradient(180deg,#F1E8FF,#F9F4FF);padding:20px 24px 22px;text-align:center}
  .vp-fcard>*{position:relative}.vp-fd{position:absolute!important;pointer-events:none}.vp-fd.bl{left:0;top:0;height:46%;-webkit-mask-image:linear-gradient(to right,#000 60%,transparent);mask-image:linear-gradient(to right,#000 60%,transparent)}
  .vp-fd.ml{left:0;bottom:24%;height:30%;opacity:.8;-webkit-mask-image:linear-gradient(to right,#000 55%,transparent);mask-image:linear-gradient(to right,#000 55%,transparent)}
  .vp-fd.mr{right:0;top:20%;height:55%;opacity:.85;-webkit-mask-image:linear-gradient(to left,#000 55%,transparent);mask-image:linear-gradient(to left,#000 55%,transparent)}
  .vp-fpill{display:inline-block;background:rgba(255,255,255,.92);border-radius:999px;padding:10px 34px;font-size:24px;font-weight:800;color:#2D1B4E;box-shadow:0 4px 12px rgba(124,58,237,.12)}
  .vp-fword{display:flex;align-items:center;justify-content:center;gap:16px;margin:26px 0 12px}.vp-fsp{height:64px;width:auto;opacity:.95}
  .vp-ftile{width:140px;height:128px;border-radius:24px;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:84px;font-weight:800;color:#2D1B4E;background:linear-gradient(160deg,#EEDFFF,#D8C4FF);box-shadow:0 10px 22px rgba(124,58,237,.22)}
  .vp-ftile.blank{background:#FFF8F2;border:4px solid #F472B6;color:#2D1B4E}.vp-ftile.blank.ok{border-color:#22C55E;background:#F0FDF4}.vp-ftile.blank.bad{border-color:#EF4444;background:#FEF2F2}
  .vp-fsound{display:flex;align-items:center;justify-content:center;gap:14px}.vp-snd.pill{width:66px;height:42px;border-radius:14px;background:#EDE5FF;color:#7C3AED;box-shadow:0 3px 8px rgba(124,58,237,.18)}
  .vp-fpy{font-size:40px;font-weight:800;color:#2D1B4E}.vp-fmean{margin:6px 0 14px}.vp-fchip{display:inline-block;background:rgba(237,229,255,.95);border-radius:999px;padding:6px 40px;font-size:22px;color:#4C1D95}
  .vp-ftiles{display:flex;gap:20px;justify-content:center;flex-wrap:wrap;margin:6px 0 12px}
  .vp-fopt{position:relative;width:170px;height:118px;border-radius:22px;border:3px solid #FBE3D2;background:#FFF3EA;font-family:var(--font-chinese,inherit);font-size:68px;font-weight:800;color:#2D1B4E;cursor:pointer;box-shadow:0 6px 14px rgba(180,120,80,.15)}
  .vp-fopt:hover:not(:disabled){border-color:#C4B5FD}.vp-fopt.ok{border-color:#7C3AED;background:#F3EAFF;box-shadow:0 8px 20px rgba(124,58,237,.3)}.vp-fopt.bad{border-color:#EF4444;background:#FEF2F2}.vp-fopt.gone{opacity:.3;cursor:default}
  .vp-fbadge{position:absolute;right:-10px;top:-12px;width:36px;height:36px;border-radius:50%;background:#7C3AED;color:#fff;font-style:normal;font-family:inherit;font-size:20px;display:grid;place-items:center;box-shadow:0 3px 8px rgba(0,0,0,.2)}.vp-fbadge.x{background:#EF4444}
  .vp-ffb{display:flex;align-items:center;gap:16px;flex-wrap:wrap;border-radius:20px;padding:8px 18px;margin-top:10px;background:rgba(230,247,234,.95);text-align:left}.vp-ffb.bad{background:rgba(253,238,238,.96)}
  .vp-ffm{height:96px;width:auto;margin:-12px 0 -8px;-webkit-mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent)}
  .vp-ffw{background:#fff;border-radius:14px;padding:6px 18px;font-family:var(--font-chinese,inherit);font-size:36px;font-weight:800;color:#2D1B4E;box-shadow:0 3px 8px rgba(0,0,0,.08)}
  .vp-fft{flex:1;min-width:200px;display:flex;align-items:center;gap:12px;font-size:24px}.vp-fft small{display:block;font-size:13px;font-weight:400;color:#6B5B8E}
  .vp-ffoot{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:14px}
  .vp-hintbtn{height:56px;padding:0 26px;border-radius:999px;border:2px solid #DDD0FA;background:#fff;font-size:19px;font-weight:700;color:#5B21B6;cursor:pointer}.vp-hintbtn:disabled{opacity:.5;cursor:default}
  .vp-next.wide{height:60px;min-width:300px;font-size:22px}.vp-next:disabled{background:linear-gradient(135deg,#C4B5FD,#DDD0FA);box-shadow:none;cursor:default}
  .vp-brk{display:grid;gap:10px}.vp-brow{display:flex;align-items:center;gap:12px;background:#FAF5FF;border-radius:16px;padding:8px 10px}
  .vp-bh{width:60px;height:60px;border-radius:14px;background:linear-gradient(160deg,#F3EBFF,#E3D3FF);display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:34px;font-weight:800;color:#2D1B4E;flex:none}
  .vp-bt2{flex:1;display:flex;flex-direction:column;font-size:17px}.vp-bt2 b{font-size:19px}.vp-bt2 small{color:#6B5B8E;font-size:15px}
  .vp-navrow{margin-top:12px}.vp-ffl{display:flex;gap:12px;flex-wrap:wrap}
  .vp-prevbtn{height:50px;padding:0 22px;border-radius:999px;border:2px solid #DDD0FA;background:#fff;font-size:17px;font-weight:700;color:#5B21B6;cursor:pointer}.vp-prevbtn:disabled{opacity:.4;cursor:default}
  .vp-mlist{max-height:230px;overflow:auto;display:grid;gap:8px;margin:8px 0}.vp-mw{display:flex;align-items:center;gap:8px;background:#FEF2F7;border-radius:14px;padding:6px 10px}
  .vp-wh.sm{font-size:22px;min-width:46px}.vp-mwt{flex:1;display:flex;flex-direction:column;font-size:13.5px;line-height:1.25}.vp-mwt small{color:#6B5B8E}.vp-mwn{font-size:12px;font-weight:800;color:#BE185D}.vp-dots{font-size:11px;color:#7C3AED;letter-spacing:1px}
  .vp-rsel{width:100%;border:1.5px solid #DDD0FA;border-radius:12px;padding:9px 10px;background:#fff;font-weight:700;color:#2D1B4E;margin:4px 0}
  .vp-clear{background:#F0FDF4;color:#166534;border-radius:14px;padding:10px 14px;font-weight:700}.vp-small{color:#6B5B8E}

  .vp-coin{font-style:normal;background:#F5B301;color:#fff;border-radius:50%;width:26px;height:26px;display:inline-grid;place-items:center;font-size:10px;font-weight:900;vertical-align:middle}
  .vp-ihero{position:relative;overflow:hidden;display:flex;align-items:center;gap:22px;border-radius:24px;background:linear-gradient(120deg,#E9DDFF,#F6EEFF);padding:12px 26px;margin-bottom:14px;min-height:196px}
  .vp-ihero>*{position:relative}.vp-ihm{height:188px;width:auto;margin:-4px 0 -12px -8px;-webkit-mask-image:linear-gradient(to right,#000 82%,transparent);mask-image:linear-gradient(to right,#000 82%,transparent)}
  .vp-ibigtile{width:190px;height:170px;border-radius:26px;background:#fff;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:120px;font-weight:700;color:#2D1B4E;box-shadow:0 10px 26px rgba(124,58,237,.2)}
  .vp-imeta{display:flex;flex-direction:column;gap:6px;min-width:120px}.vp-ipy{align-self:flex-start;background:#EDE5FF;border-radius:999px;padding:6px 26px;font-size:34px;font-weight:800;color:#2D1B4E}.vp-idef{font-size:34px;font-weight:700;color:#2D1B4E;padding-left:6px}
  .vp-snd.out{background:#fff;color:#7C3AED;border:3px solid #C4B5FD;width:72px;height:72px;font-size:28px;margin-left:auto;box-shadow:none}
  .vp-icard{background:rgba(255,255,255,.92);border-radius:22px;padding:14px 20px 18px;margin-bottom:14px;box-shadow:0 4px 16px rgba(124,58,237,.10)}.vp-qh2{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:20px}
  .vp-ibreak{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap}.vp-icomp{display:flex;align-items:center;gap:12px;border-radius:20px;padding:12px 16px;min-width:230px;box-shadow:0 4px 12px rgba(124,58,237,.12)}
  .vp-icomp.m{background:linear-gradient(135deg,#FDE7F1,#FFF1F7)}.vp-icomp.s{background:linear-gradient(135deg,#E3EEFF,#F1F6FF)}.vp-icomp.n{background:linear-gradient(135deg,#F1E8FF,#F8F2FF)}
  .vp-itile{width:86px;height:86px;border-radius:18px;background:#fff;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:58px;font-weight:800;color:#2D1B4E;box-shadow:0 4px 10px rgba(0,0,0,.08);flex:none}
  .vp-icomp>div{display:flex;flex-direction:column;gap:6px;font-size:22px}.vp-iq{font-size:34px;font-weight:800;color:#A78BFA}
  .vp-tag{font-style:normal;font-size:14px;font-weight:800;border-radius:999px;padding:3px 12px;width:fit-content;background:#fff}.vp-tag.m{color:#BE185D}.vp-tag.s{color:#1D4ED8}
  .vp-icomp.r{flex-direction:column;gap:6px;background:linear-gradient(135deg,#F3EBFF,#FBF7FF);text-align:center;min-width:170px}.vp-ibig2{font-family:var(--font-chinese,inherit);font-size:62px;font-weight:800;color:#2D1B4E;line-height:1.1}.vp-ipill{background:#EDE5FF;border-radius:999px;padding:4px 16px;font-weight:700;color:#4C1D95}
  .vp-iopts{display:grid;grid-template-columns:1fr 1fr;gap:16px}.vp-iopt{position:relative;height:84px;border-radius:18px;border:2.5px solid #EADCFB;background:#fff;font-family:var(--font-chinese,inherit);font-size:54px;font-weight:800;color:#2D1B4E;cursor:pointer}
  .vp-iopt:hover:not(:disabled){border-color:#A78BFA}.vp-iopt.ok{border-color:#22C55E;background:#EAF8EE}.vp-iopt.bad{border-color:#EF4444;background:#FEF2F2}
  .vp-ick{position:absolute;right:16px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;background:#22C55E;color:#fff;font-style:normal;font-family:inherit;font-size:22px;display:grid;place-items:center}.vp-ick.x{background:#EF4444}
  .vp-ifb{display:flex;align-items:center;gap:14px;flex-wrap:wrap;border-radius:16px;padding:10px 16px;margin-top:14px;background:#E6F7EA}.vp-ifb.bad{background:#FDEEEE}
  .vp-ifbt{flex:1;min-width:200px;font-size:22px}.vp-ifbt b{color:#1F2937}.vp-ifbt small{display:block;font-size:13px;color:#6B5B8E}
  .vp-ipillw{background:#E9E0FF;border-radius:999px;text-align:center;padding:10px;font-size:20px;font-weight:800;color:#4C1D95;margin-bottom:10px}.vp-itip{background:#F7F3FF;border-radius:14px;padding:12px 14px;font-size:17px;line-height:1.5;color:#2D1B4E}
  .vp-rel2{display:flex;gap:12px;margin:10px 0}.vp-rel2 span{width:76px;height:76px;border-radius:16px;background:linear-gradient(135deg,#FDE7F1,#FFF1F7);display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:44px;font-weight:800;color:#2D1B4E;box-shadow:0 3px 8px rgba(190,24,93,.12)}
  .vp-strokebtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:58px;border:2px solid #C4B5FD;border-radius:999px;background:#fff;font-size:19px;font-weight:800;color:#5B21B6;cursor:pointer}.vp-strokebtn .vp-ic{margin:0;height:26px}
  .vp-modal{position:fixed;inset:0;background:rgba(45,27,78,.45);display:grid;place-items:center;z-index:50}.vp-mbox{background:#fff;border-radius:24px;padding:20px 26px;text-align:center;max-width:94vw}.vp-writer{width:260px;height:260px;margin:8px auto 14px;border:2px solid #C4B5FD;border-radius:16px;background:linear-gradient(#EDE9FE 1px,transparent 1px) center/50% 50%,linear-gradient(90deg,#EDE9FE 1px,transparent 1px) center/50% 50%,#fff;display:grid;place-items:center;font-size:13px;color:#6B5B8E}
  .vp-bubble{margin:-34px 8px 0;position:relative;background:#EDE5FF;border-radius:999px;padding:10px 14px;font-size:17px;font-weight:800;color:#2D1B4E;line-height:1.3}`;
  if (!document.getElementById('vp-style')) { const st = document.createElement('style'); st.id = 'vp-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
