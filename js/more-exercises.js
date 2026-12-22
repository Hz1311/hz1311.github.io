/* more-exercises.js — "More Exercises · 更多练习" of a lesson (Bài tập step): 7 practice-style screens.
 *  Flashcards 闪卡 · Spot the Right Character 辨字找字 · Character → Pinyin 看汉字选拼音 · Pinyin → Characters 看拼音选汉字
 *  Find the Word in the Sentence 在句子中找词 · Build the Word from Characters 用汉字拼词 · Lesson Quiz 课文小测验
 * Questions come from the sets built by exercises.js / exercises2.js (the lesson's own words, dialogues and quiz). One question per screen,
 * Check / Skip / Back, 3 hearts (out of hearts ends the set), score, explanation after checking, Vietnamese UI for Chinese–Vietnamese learners.
 * API: App.moreEx.mount(host, lesson, sets) */
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = (h) => (App.lang === 'VI' && window.PracticeI18n && window.PracticeI18n.loc ? window.PracticeI18n.loc(h) : h);
  const LS = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* optional */ } },
  };
  const shuffle = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const say = (t, r) => { try { App.playAudio(t, 'zh-CN', r || 0.9); } catch (e) { /* audio optional */ } };
  const sfx = (ok) => { try { if (App.practiceSfx) App.practiceSfx.play(ok); } catch (e) { /* optional */ } };
  const short = (w) => String((w && (w.meaningEn || w.meaningVi)) || '').split(/[;；]/)[0].trim();
  const LET = ['A', 'B', 'C', 'D', 'E', 'F'];
  const MAX_Q = 10;

  const META = {
    flash: { en: 'Flashcards', zh: '闪卡', sub: ['Review and remember vocabulary with flashcards.', '使用闪卡复习并记住词汇。'], pose: 'learning', ico: '🗂️', short: 'Flip the card, then rate how well you remember it.', shortZh: '翻卡并评价记忆程度。',
      tip: ['Use flashcards to quickly review words, strengthen memory, and build vocabulary.', '使用闪卡快速复习词汇，加强记忆，扩充词汇量。'] },
    look: { en: 'Spot the Right Character', zh: '辨字找字', sub: ['Tell similar-looking characters apart.', '分辨形近字。'], pose: 'thinking', ico: '🔍', short: 'Tell look-alike characters apart.', shortZh: '分辨容易混淆的汉字。',
      tip: ['Tell similar characters apart by their visual differences. Focus on the top (or key) component.', '通过字形的细节来区分相似的汉字。重点关注上方（或关键）部件。'] },
    readpy: { en: 'Character to Pinyin', zh: '看汉字选拼音', sub: ['Match the Chinese character with the correct pinyin.', '根据汉字选择正确的拼音。'], pose: 'practice', ico: '📖', short: 'Look at the character, choose the pinyin.', shortZh: '看汉字，选拼音。',
      tip: ['Listen closely to the tones.', '注意声调。'] },
    pyhz: { en: 'Pinyin to Characters', zh: '看拼音选汉字', sub: ['Match the pinyin with the right Chinese word.', '根据拼音选择正确的汉字。'], pose: 'practice', ico: '✍️', short: 'Look at the pinyin, choose the characters.', shortZh: '看拼音，选汉字。',
      tip: ['Match the sounds and tones to the right characters.', '根据拼音的发音和声调，选择正确的汉字。'] },
    insent: { en: 'Find the Word in the Sentence', zh: '在句子中找词', sub: ['Tap the word in the sentence.', '在句子中点选对应的词。'], pose: 'idea', ico: '🔎', short: 'Tap the word directly in the sentence.', shortZh: '直接在句子中点选词语。',
      tip: ['Tap a word to select it!', '点击词语进行选择！'] },
    build: { en: 'Build the Word from Characters', zh: '用汉字拼词', sub: ['Put the characters in the right order.', '按正确顺序排列汉字。'], pose: 'cheer', ico: '🧩', short: 'Put the characters in the correct order.', shortZh: '按正确顺序排列汉字。',
      tip: ['Word order matters. Combine the characters to form a word.', '词语的汉字顺序很重要。把汉字组合起来就能形成新词语。'] },
    quiz: { en: 'Lesson Quiz', zh: '课文小测验', sub: ['Questions about this lesson.', '本课知识测验。'], pose: 'success', ico: '📝', short: 'Questions of this lesson.', shortZh: '本课自己的测验题。',
      tip: ['Read the question carefully, then choose the best answer.', '仔细读题，再选出最佳答案。'] },
  };
  const ORDER = ['flash', 'look', 'readpy', 'pyhz', 'insent', 'build', 'quiz'];

  const M = { host: null, lesson: null, sets: [], view: 'hub', key: null, qs: [], i: 0, st: {}, picked: null, sel: null, placed: [], locked: false, ok: false, hearts: PracticeXP.HEARTS, score: 0, endAt: -1, results: [], trans: false,
    deck: [], f: 0, flip: false, info: null, fstat: { again: 0, good: 0, easy: 0 } };

  // Pinyin on/off (per exercise, like the Practice screens). Not offered where the pinyin IS the question or the answer (Character → Pinyin, Pinyin → Characters).
  const PY_KEYS = ['flash', 'look', 'insent', 'build', 'quiz'];
  const pyOn = () => !PY_KEYS.includes(M.key) || (LS.get('mx_pinyin_v1', {})[M.key] !== false);
  const pyBox = () => (PY_KEYS.includes(M.key) ? `<label class="mx-py"><input type="checkbox" data-mx="py" ${pyOn() ? 'checked' : ''}> Pinyin 拼音</label>` : '');
  const lid = () => (M.lesson && M.lesson.id) || 'lesson';
  const setOf = (k) => M.sets.find((s) => s.key === k);
  const info = () => {
    let lv = ''; (App.curriculum || []).forEach((l) => (l.units || []).forEach((u) => (u.lessons || []).forEach((x) => { if (x && x.id === lid()) lv = l.code; })));
    return { lv: String(lv || '').toUpperCase().replace(/^HSK3_?/, 'HSK '), no: M.lesson && M.lesson.lessonNo, zh: M.lesson && M.lesson.titleZh };
  };
  const best = () => LS.get('mx_best_v1', {});
  const saveBest = (k, sc, total) => { const b = best(); const o = b[lid()] = b[lid()] || {}; if (!o[k] || sc > o[k].sc) o[k] = { sc, total }; LS.set('mx_best_v1', b); };
  const ratings = () => (LS.get('mx_flash_v1', {})[lid()] || {});
  const setRating = (h, r) => { const all = LS.get('mx_flash_v1', {}); (all[lid()] = all[lid()] || {})[h] = r; LS.set('mx_flash_v1', all); };

  // ---------- parsing the question HTML of the existing sets ----------
  const pick = (html, sel) => { try { const d = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html'); const e = d.querySelector(sel); return e ? e.textContent.trim() : ''; } catch (e) { return ''; } };
  const unq = (s) => String(s || '').replace(/^[“"']|[”"']$/g, '');
  function vocabTokens(zh) {
    const words = ((M.lesson && M.lesson.vocabList) || []).map((w) => w.hanzi).filter(Boolean); const set = new Set(words); const cs = Array.from(zh); const out = []; let i = 0;
    while (i < cs.length) {
      if (/[，。？！、；：“”‘’（）…—,.?!;:"'()\s]/.test(cs[i])) { out.push({ t: cs[i], p: true }); i++; continue; }
      let hit = null; for (let n = Math.min(4, cs.length - i); n >= 1; n--) { const w = cs.slice(i, i + n).join(''); if (set.has(w)) { hit = w; break; } }
      if (hit) { out.push({ t: hit }); i += Array.from(hit).length; } else { out.push({ t: cs[i] }); i++; }
    }
    return out;
  }
  function prep(set) {
    const key = set.key;
    if (key === 'build') return shuffle(set.items).slice(0, 8).map((it) => ({ kind: 'build', h: it.h, p: it.p, m: it.m, tiles: it.tiles, explain: `${it.h} (${it.p}) = ${it.m}.` }));
    return shuffle(set.qs).slice(0, MAX_Q).map((q) => {
      const base = { kind: 'mcq', options: q.options, answer: q.answer, explain: q.explain || '', qtr: q.qtr || '', speak: q.speak || '' };
      if (key === 'look') return { ...base, meaning: pick(q.prompt, '.ex-en'), py: pick(q.prompt, '.ex-py') };
      if (key === 'readpy') return { ...base, hz: pick(q.prompt, '.ex-hz') };
      if (key === 'pyhz') return { ...base, py: pick(q.prompt, '.ex-py') };
      if (key === 'insent') { const zh = pick(q.prompt, '.ex-hz'); return { ...base, kind: 'insent', zh, py: pick(q.prompt, '.ex-py'), meaning: unq(pick(q.prompt, '.ex-en')), target: q.options[q.answer], toks: vocabTokens(zh) }; }
      return { ...base, text: pick(q.prompt, '.ex-q') || pick(q.prompt, 'span') || String(q.prompt).replace(/<[^>]+>/g, '') };
    });
  }

  // ---------- pause & continue ----------
  const rtag = (k) => `mx|${lid()}|${k}`;
  const lessonTitle = () => { const I = info(); return I.no ? `Lesson ${I.no} · ${I.zh || ''}` : ''; };
  function snapshot() {
    if (M.view === 'quiz') return { view: 'quiz', kind: 'quiz', mode: META[M.key].en, key: M.key, qs: M.qs, i: M.i, st: M.st, picked: M.picked, sel: M.sel, placed: M.placed, locked: M.locked, ok: M.ok, hearts: M.hearts, score: M.score, endAt: M.endAt, results: M.results, trans: M.trans };
    if (M.view === 'flash') return { view: 'quiz', kind: 'flash', mode: META.flash.en, key: 'flash', qs: M.deck, i: M.f, deck: M.deck, f: M.f, fstat: M.fstat, locked: false, hearts: null, xp: 0, answeredCount: M.f };
    return null;
  }
  function autosave() { const P = App.practiceResume; if (!P) return; const snap = snapshot(); if (snap) P.save(rtag(snap.key), snap, []); else if (M.view === 'result' && M.key) P.clear(rtag(M.key)); }
  function resume(d) {
    if (d.kind === 'flash') { Object.assign(M, { view: 'flash', key: 'flash', deck: d.deck, f: d.f, flip: false, info: null, fstat: d.fstat || { again: 0, good: 0, easy: 0 } }); paint(); return; }
    Object.assign(M, { view: 'quiz', key: d.key, qs: d.qs, i: d.i, st: d.st || {}, picked: d.picked, sel: d.sel, placed: d.placed || [], locked: d.locked, ok: d.ok, hearts: d.hearts, score: d.score, endAt: d.endAt, results: d.results || [], trans: !!d.trans }); PracticeXP.begin(M); M.score = 0;
    if (M.locked) go(1); else paint(); // the question that was already answered is done: go straight to the next one
  }
  function open(key) {
    const set = setOf(key); if (!set) return; const P = App.practiceResume; const r = P ? P.load(rtag(key)) : null;
    if (!r) { start(key); return; }
    P.ask({ title: lessonTitle(), skill: 'More exercises · 更多练习', mode: META[key].en, answered: r.answered, total: r.data.qs.length, at: r.at },
      { onContinue: () => resume(r.data), onRestart: () => { P.clear(rtag(key)); start(key); } });
  }
  function exitAsk() {
    const P = App.practiceResume; const snap = snapshot(); const leave = () => { M.view = 'hub'; paint(); };
    const answered = snap ? (snap.answeredCount != null ? snap.answeredCount : snap.i + (snap.locked ? 1 : 0)) : 0;
    if (!P || !snap || !answered) { leave(); return; } // nothing answered yet: nothing to save
    P.confirmExit({ title: lessonTitle(), skill: 'More exercises · 更多练习', mode: META[snap.key].en, n: snap.i + 1, total: snap.qs.length, answered },
      { onSave: () => { P.save(rtag(snap.key), snap, []); leave(); }, onDiscard: () => { leave(); P.clear(rtag(snap.key)); } });
  }

  // ---------- session ----------
  function start(key) {
    const set = setOf(key); if (!set) return;
    if (key === 'flash') {
      const r = ratings(); const cards = set.cards || [];
      M.deck = shuffle(cards.map((c, i) => i)); Object.assign(M, { view: 'flash', key, f: 0, flip: false, info: null, fstat: { again: 0, good: 0, easy: 0 }, ratingsNow: r }); paint(); return;
    }
    const qs = prep(set); if (!qs.length) return;
    Object.assign(M, { view: 'quiz', key, qs, i: 0, st: {}, picked: null, sel: null, placed: [], locked: false, ok: false, hearts: PracticeXP.HEARTS, score: 0, endAt: -1, results: [], trans: false }); PracticeXP.begin(M); M.score = PracticeXP.MAX; paint();
  }
  const total = () => M.qs.length;
  const isEnd = () => M.i >= total() - 1;
  const saveQ = () => { M.st[M.i] = { picked: M.picked, sel: M.sel, placed: M.placed.slice(), locked: M.locked, ok: M.ok, skipped: !!(M.st[M.i] && M.st[M.i].skipped), trans: M.trans }; };
  function loadQ() { const s = M.st[M.i] || { picked: null, sel: null, placed: [], locked: false, ok: false, trans: false }; Object.assign(M, { picked: s.picked, sel: s.sel, placed: (s.placed || []).slice(), locked: s.locked, ok: s.ok, trans: !!s.trans }); }
  function finish() { saveBest(M.key, M.results.filter((r) => r.ok).length, total()); M.view = 'result'; paint(); }
  function check() {
    const q = M.qs[M.i]; if (M.locked) return; let ok;
    if (q.kind === 'mcq') { if (M.picked == null) return; ok = M.picked === q.answer; }
    else if (q.kind === 'insent') { if (M.sel == null) return; ok = q.toks[M.sel].t === q.target; }
    else { if (M.placed.length < Array.from(q.h).length) return; ok = M.placed.map((t) => q.tiles[t]).join('') === q.h; }
    M.locked = true; M.ok = ok; M.results.push({ i: M.i, ok });
    if (ok) M.score = PracticeXP.add(M.score, true, M); else { M.hearts = Math.max(0, M.hearts - 1); M.score = PracticeXP.add(M.score, false, M); if (M.hearts <= 0 && M.endAt < 0) M.endAt = M.i; }
    sfx(ok); saveQ();
    const ans = q.kind === 'build' ? q.h : q.kind === 'insent' ? q.target : q.options[q.answer];
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: `gen:${lid()}:mx:${M.key}:${ans}`, lessonId: lid(), skill: 'vocab', isCorrect: ok,
      prompt: q.text || q.zh || q.hz || q.py || q.h || ans, options: [ans], correctAnswer: ans, userAnswer: ok ? ans : '', ...PracticeXP.stamp(M, 'score') }) }).then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    paint();
  }
  function go(d) {
    saveQ();
    if (d > 0 && isEnd()) { finish(); return; }
    if (d < 0 && M.i <= 0) { M.view = 'hub'; paint(); return; }
    M.i += d; loadQ(); paint();
  }

  // ---------- pieces ----------
  const crumb = (name) => { const I = info(); return `<div class="mx-crumb"><a data-mx="home">🏠</a> › <b>Vocabulary</b> / <a data-mx="hub">More exercises · 更多练习</a>${name ? ` / <span>${esc(name)}</span>` : ''} / <b>${esc(I.lv)} · Lesson ${esc(String(I.no || '').padStart(2, '0'))}</b></div>`; };
  const banner = (key, title2) => { const m = META[key]; const sub = key === 'quiz' ? `${info().lv} · Lesson ${info().no || ''} — ${info().zh || ''}` : m.sub[0]; const subZh = key === 'quiz' ? '' : m.sub[1];
    return `<div class="mx-banner"><img class="mx-bimg" src="/assets/mascot/${m.pose}.png" alt=""><div class="mx-bt"><h1>${esc(m.en)} <span>· ${esc(m.zh)}</span></h1><p>${esc(sub)}${subZh ? `<br>${esc(subZh)}` : ''}</p></div></div>`; };
  const hearts = () => `<span class="mx-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < M.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  function bar() {
    const n = total(); const cur = M.i + 1;
    return `<div class="mx-bar"><div class="mx-qn"><b>Question ${cur} of ${n}</b> · 第 ${cur} / ${n} 题</div>
      <div class="mx-dots">${Array.from({ length: n }, (_, k) => { const s = k === M.i ? { locked: M.locked, ok: M.ok } : (M.st[k] || {}); return `<i class="${k === M.i ? 'cur' : ''} ${s.locked ? (s.ok ? 'ok' : 'bad') : s.skipped ? 'skip' : ''}"></i>`; }).join('')}</div>
      <span class="mx-sep"></span>${hearts()}<span class="mx-sep"></span><span class="mx-score">⭐ Score · 得分: <b>${M.score}</b></span>${pyBox()}
      <button type="button" class="mx-exit" data-mx="exit">⎘ Exit 退出</button></div>`;
  }
  function side(extra) {
    const m = META[M.key]; const ws = ((M.lesson && M.lesson.vocabList) || []).filter((w) => w.hanzi && w.pinyin).slice(0, 3);
    const mini = M.key === 'quiz'
      ? `<h3 class="mx-h3">📘 Lesson focus · 本课重点</h3><div class="mx-focus">${((M.lesson && M.lesson.vocabList) || []).slice(0, 6).map((w) => `<span><b>${esc(w.hanzi)}</b> ${pyOn() ? esc(w.pinyin || '') : ''}</span>`).join('')}</div>`
      : `<h3 class="mx-h3">📖 Mini Lesson · 迷你学习</h3>${ws.map((w) => `<div class="mx-mini"><b>${esc(w.hanzi)}</b><span>${pyOn() ? esc(w.pinyin) : esc(short(w))}${pyOn() ? `<small>${esc(short(w))}</small>` : ''}</span><button type="button" data-mx="say" data-t="${esc(w.hanzi)}" aria-label="Play audio">🔊</button></div>`).join('')}`;
    return `<aside class="mx-side"><div class="mx-card"><h3 class="mx-h3">💡 Learning Tip · 学习提示</h3><div class="mx-tip"><img src="/assets/mascot/${m.pose === 'success' ? 'idea' : m.pose}.png" alt=""><div><b>${esc(m.tip[0])}</b><span>${esc(m.tip[1])}</span></div></div></div>
      ${extra || ''}<div class="mx-card">${mini}</div></aside>`;
  }
  function foot() {
    const q = M.qs[M.i]; const can = q.kind === 'mcq' ? M.picked != null : q.kind === 'insent' ? M.sel != null : M.placed.length >= Array.from(q.h).length;
    return `<div class="mx-foot"><button type="button" class="mx-btn" data-mx="back">‹ Back 返回</button>
      ${M.locked || isEnd() ? '' : '<button type="button" class="mx-btn" data-mx="skip">⏭ Skip 跳过</button>'}
      ${M.locked ? `<button type="button" class="mx-btn main" data-mx="next">${isEnd() ? 'See results 查看结果' : 'Next 下一题'} ›</button>` : `<button type="button" class="mx-btn main" data-mx="check" ${can ? '' : 'disabled'}>✔ Check 检查</button>`}</div>`;
  }
  function feedback(q) {
    if (!M.locked) return '';
    const ans = q.kind === 'build' ? q.h : q.kind === 'insent' ? q.target : q.options[q.answer];
    return `<div class="mx-fb ${M.ok ? 'ok' : 'bad'}"><img src="/assets/mascot/${M.ok ? 'cheer' : 'wrong'}.png" alt=""><div><b>${M.ok ? 'Correct! 答对了！' : `Not quite. 不对哦 — ${esc(ans)}`}</b>${q.explain ? `<p>${esc(q.explain)}</p>` : ''}${q.qtr ? `<p class="tr">${esc(q.qtr)}</p>` : ''}
      <button type="button" class="mx-listen" data-mx="say" data-t="${esc(q.speak || (q.kind === 'insent' ? q.zh : ans))}">🔊 Listen 听一听</button></div></div>`;
  }
  const optCls = (k) => (M.locked ? (k === M.qs[M.i].answer ? 'ok' : k === M.picked ? 'bad' : '') : k === M.picked ? 'sel' : '');
  const opts = (q, big, letters) => `<div class="mx-opts ${big ? 'big' : ''}">${q.options.map((o, k) => `<button type="button" class="mx-opt ${optCls(k)}" data-mx="pick" data-k="${k}" ${M.locked ? 'disabled' : ''}>${letters ? `<b class="mx-let">${LET[k]}</b>` : `<i class="mx-rd">${(M.locked && k === q.answer) || k === M.picked ? '✓' : ''}</i>`}<span>${esc(o)}</span></button>`).join('')}</div>`;

  // ---------- screens ----------
  function quizView() {
    const q = M.qs[M.i]; const key = M.key; const m = META[key]; let body = '';
    if (key === 'look') {
      body = `<div class="mx-qcard"><h2 class="mx-qh">Which character means ${esc(q.meaning)}? · 哪个字是“${esc(q.meaning)}”？</h2>${q.py && pyOn() ? `<span class="mx-clue">Clue (拼音): <b>${esc(q.py)}</b></span>` : ''}
        ${opts(q, true)}<div class="mx-hint">🔍 Look closely at the top component. · 仔细看上面的部件。</div></div>`;
    } else if (key === 'readpy') {
      body = `<div class="mx-qcard"><h2 class="mx-qh">Choose the correct pinyin · 选择正确拼音</h2><div class="mx-stage"><span class="mx-hzbig">${esc(q.hz)}</span><button type="button" class="mx-snd" data-mx="say" data-t="${esc(q.hz)}" aria-label="Play audio">🔊</button></div>${opts(q, true)}</div>`;
    } else if (key === 'pyhz') {
      body = `<div class="mx-qcard"><h2 class="mx-qh">Which characters match this pinyin? · 请选择对应的汉字</h2><div class="mx-stage pill"><button type="button" class="mx-snd" data-mx="say" data-t="${esc(q.options[q.answer])}" ${M.locked ? '' : 'disabled'} aria-label="Play audio">🔊</button><span class="mx-pybig">${esc(q.py)}</span></div>${opts(q, true)}
        <div class="mx-sel">${M.picked != null ? '✓ 1 option selected' : 'Choose one option · 请选择一个选项'}</div></div>`;
    } else if (key === 'insent') {
      body = `<div class="mx-qcard"><h2 class="mx-qh">Find the word for ${esc(q.meaning)} · 找出表示“${esc(q.meaning)}”的词</h2>
        <div class="mx-sent">${q.toks.map((t, k) => (t.p ? `<span class="mx-pun">${esc(t.t)}</span>` : `<button type="button" class="mx-tok ${M.sel === k ? 'sel' : ''} ${M.locked ? (t.t === q.target ? 'ok' : M.sel === k ? 'bad' : '') : ''}" data-mx="tok" data-k="${k}" ${M.locked ? 'disabled' : ''}>${esc(t.t)}</button>`)).join('')}</div>
        ${pyOn() ? `<div class="mx-spy">${esc(q.py)}</div>` : ''}<button type="button" class="mx-trans" data-mx="trans">${M.trans ? '🙈 Hide translation · 隐藏翻译' : '👁 Show translation · 显示翻译'}</button>${M.trans ? `<p class="mx-tr">${esc(q.qtr || '')}</p>` : ''}</div>`;
    } else if (key === 'build') {
      const n = Array.from(q.h).length; const used = new Set(M.placed);
      body = `<div class="mx-qcard"><h2 class="mx-qh"><span class="mx-step">Step ${M.i + 1}</span> Build the word “${esc(q.m)}” · 拼出“${esc(q.m)}”对应的词语</h2>
        <button type="button" class="mx-pychip" data-mx="say" data-t="${esc(q.h)}" ${M.locked ? '' : 'disabled'}>🔊 ${pyOn() ? esc(q.p) : 'Listen 听'}</button>
        <div class="mx-slots">${Array.from({ length: n }, (_, s) => { const t = M.placed[s]; return `<button type="button" class="mx-slot ${t != null ? 'full' : ''} ${M.locked ? (M.ok ? 'ok' : 'bad') : ''}" data-mx="unplace" data-s="${s}" ${M.locked ? 'disabled' : ''}>${t != null ? esc(q.tiles[t]) : ''}</button>`; }).join('')}<button type="button" class="mx-undo" data-mx="undo" ${M.locked ? 'disabled' : ''} aria-label="Reset">↻</button></div>
        <div class="mx-instr">👆 Tap the characters below to put them in the boxes. · 点击下方汉字，放入上方方框。</div>
        <div class="mx-bank">${q.tiles.map((t, k) => `<button type="button" class="mx-tile ${used.has(k) ? 'used' : ''}" data-mx="tile" data-k="${k}" ${used.has(k) || M.locked ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div></div>`;
    } else { // quiz
      body = `<div class="mx-qcard"><h2 class="mx-qh">${esc(q.text)}</h2>${opts(q, false, true)}</div>`;
    }
    return `<div class="mx-wrap">${crumb(m.en)}${banner(key)}${bar()}<div class="mx-grid"><div class="mx-main">${body}${feedback(q)}</div>${side()}</div>${foot()}</div>`;
  }

  const MINI = [['Word meaning · 词义解析', 'meaning'], ['Example sentences · 例句', 'example'], ['Usage & collocations · 用法与搭配', 'usage']];
  function flashView() {
    const set = setOf('flash'); const cards = set.cards || []; const rt = ratings();
    const mastered = cards.filter((c) => rt[c.hanzi] === 'easy').length; const learning = cards.filter((c) => rt[c.hanzi] === 'good').length; const review = cards.filter((c) => rt[c.hanzi] === 'again').length;
    const pct = cards.length ? Math.round((mastered / cards.length) * 100) : 0;
    if (M.f >= M.deck.length) { return `<div class="mx-wrap">${crumb('Flashcards')}${banner('flash')}<div class="mx-qcard center"><img class="mx-big" src="/assets/mascot/done.png" alt=""><h2 class="mx-qh">All cards reviewed! · 全部复习完成！</h2>
      <p class="mx-sum">Again ${M.fstat.again} · Good ${M.fstat.good} · Easy ${M.fstat.easy}</p><div class="mx-foot"><button type="button" class="mx-btn" data-mx="hub">‹ Back to list 返回</button><button type="button" class="mx-btn main" data-mx="open" data-key="flash">↻ Study again 再学一遍</button></div></div></div>`; }
    const c = cards[M.deck[M.f]]; const pose = window.Mascot && window.Mascot.forWord ? window.Mascot.forWord({ hanzi: c.hanzi, meaningEn: short(c) }) : 'learning';
    const detail = (k) => (k === 'meaning' ? `<b>${esc(c.hanzi)}</b> (${esc(c.pinyin)}) — ${esc(short(c))}${c.pos ? ` · ${esc(c.pos)}` : ''}${c.hanviet ? ` · ${esc(c.hanviet)}` : ''}`
      : k === 'example' ? (c.exampleZh ? `<b>${esc(c.exampleZh)}</b><br>${esc(c.examplePinyin || '')}<br>${esc(c.exampleEn || c.exampleVi || '')}` : 'No example sentence for this word. 本词暂无例句。')
      : (c.mnemonicVi ? esc(c.mnemonicVi) : `Say it aloud and use ${esc(c.hanzi)} in your own sentence. 大声读出来，并用“${esc(c.hanzi)}”造句。`));
    const sideDeck = `<aside class="mx-side"><div class="mx-card"><h3 class="mx-h3">🗂 Today’s deck · 今日卡组</h3><div class="mx-deck"><b>${cards.length} cards · ${cards.length} 张卡片</b><span>${esc(info().lv)} · Lesson ${esc(info().no || '')}</span></div>
        <div class="mx-ring"><div class="mx-pie" style="--p:${pct}"><b>${pct}%</b><small>Mastery · 掌握度</small></div><ul><li><i class="d1"></i><b>${mastered}</b> Mastered 已掌握</li><li><i class="d2"></i><b>${learning}</b> Learning 学习中</li><li><i class="d3"></i><b>${review}</b> To review 待复习</li></ul></div></div>
      <div class="mx-card"><h3 class="mx-h3">💡 Learning tips · 学习提示</h3><div class="mx-tip"><img src="/assets/mascot/${pose}.png" alt=""><div><b>${esc(META.flash.tip[0])}</b><span>${esc(META.flash.tip[1])}</span></div></div></div>
      <div class="mx-card"><h3 class="mx-h3">📖 Mini lessons · 相关小知识</h3>${MINI.map(([t, k]) => `<button type="button" class="mx-acc ${M.info === k ? 'open' : ''}" data-mx="acc" data-k="${k}">${t} <i>›</i></button>${M.info === k ? `<div class="mx-accb">${detail(k)}</div>` : ''}`).join('')}</div></aside>`;
    return `<div class="mx-wrap">${crumb('Flashcards')}${banner('flash')}
      <div class="mx-bar"><div class="mx-qn"><b>Card ${M.f + 1} of ${M.deck.length}</b> · 第 ${M.f + 1} / ${M.deck.length} 张</div><div class="mx-dots">${M.deck.map((_, k) => `<i class="${k === M.f ? 'cur' : k < M.f ? 'ok' : ''}"></i>`).join('')}</div>${pyBox()}<button type="button" class="mx-exit" data-mx="exit">⎘ Exit 退出</button></div>
      <div class="mx-grid"><div class="mx-main"><div class="mx-fc ${M.flip ? 'flip' : ''}" data-mx="flip" role="button" tabindex="0"><span class="mx-side-tag">${M.flip ? 'Back · 背面' : 'Front · 正面'}</span>
        <div class="mx-fcm"><div class="mx-fchz">${esc(c.hanzi)}</div><div class="mx-fcpy">${pyOn() ? `<span>${esc(c.pinyin)}</span>` : ''}<button type="button" data-mx="say" data-t="${esc(c.hanzi)}" aria-label="Play audio">🔊</button></div>
          ${M.flip ? `<div class="mx-fcmean">${esc(short(c))}</div>${c.exampleZh ? `<div class="mx-fcex">${esc(c.exampleZh)}<small>${esc(c.exampleEn || c.exampleVi || '')}</small></div>` : ''}` : '<div class="mx-fcmean dim">？</div>'}</div>
        <img class="mx-fcimg" src="/assets/mascot/${pose}.png" alt=""><div class="mx-fcflip">↻ Tap to flip · 点击翻转</div></div>
        <div class="mx-fnav"><button type="button" class="mx-btn" data-mx="fprev" ${M.f <= 0 ? 'disabled' : ''}>‹ Previous 上一张</button><span class="mx-pill">${M.f + 1} of ${M.deck.length} · 第 ${M.f + 1} / ${M.deck.length} 张</span><button type="button" class="mx-btn" data-mx="fnext">Next 下一张 ›</button></div>
        <div class="mx-rate"><button type="button" class="again" data-mx="rate" data-r="again">↻ Again · 再学</button><button type="button" class="good" data-mx="rate" data-r="good">✔ Good · 记住了</button><button type="button" class="easy" data-mx="rate" data-r="easy">✔✔ Easy · 很简单</button></div></div>${sideDeck}</div></div>`;
  }

  function resultView() {
    const n = total(); const ok = M.results.filter((r) => r.ok).length; const pct = n ? Math.round((ok / n) * 100) : 0; const out = M.endAt >= 0 && M.hearts <= 0;
    return `<div class="mx-wrap">${crumb(META[M.key].en)}<div class="mx-qcard center"><img class="mx-big" src="/assets/mascot/${out ? 'too_hard' : pct >= 60 ? 'success' : 'learning'}.png" alt="">
      <h2 class="mx-qh">${out ? 'Out of hearts · 爱心用完了' : pct >= 60 ? 'Well done! · 做得好！' : 'Keep practising · 继续加油'}</h2>
      <div class="mx-ringbig" style="--p:${pct}"><b>${pct}%</b></div><p class="mx-sum">${ok} / ${n} correct 答对 · ⭐ ${M.score} · ${hearts()}</p>
      <div class="mx-foot"><button type="button" class="mx-btn" data-mx="hub">‹ Back to list 返回列表</button><button type="button" class="mx-btn main" data-mx="open" data-key="${esc(M.key)}">↻ Try again 再试一次</button></div></div></div>`;
  }

  function hub() {
    const B = best()[lid()] || {}; const I = info();
    const cards = ORDER.map((k) => ({ k, set: setOf(k) })).filter((x) => x.set).map(({ k, set }) => {
      const m = META[k]; const b = B[k]; const n = k === 'flash' ? (set.cards || []).length : k === 'build' ? Math.min(8, (set.items || []).length) : Math.min(MAX_Q, (set.qs || []).length);
      const fl = k === 'flash' ? (() => { const r = ratings(); return Object.keys(r).filter((h) => r[h] === 'easy').length; })() : null;
      return `<button type="button" class="mx-hc" data-mx="open" data-key="${k}"><img src="/assets/mascot/${m.pose}.png" alt=""><span class="mx-hct"><b>${m.ico} ${esc(m.en)}</b><em>${esc(m.zh)}</em><small>${esc(m.short)}<br>${esc(m.shortZh)}</small></span>
        <span class="mx-hcf">${k === 'flash' ? `${fl}/${n} mastered 已掌握` : b ? `Best ${b.sc}/${b.total} 最高` : `${n} questions 题`}<i>›</i></span></button>`;
    }).join('');
    return `<div class="mx-wrap">${crumb('')}<div class="mx-banner"><img class="mx-bimg" src="/assets/mascot/practice.png" alt=""><div class="mx-bt"><h1>More Exercises <span>· 更多练习</span></h1><p>Flashcards, character and pinyin practice, and the quiz of ${esc(I.lv)} Lesson ${esc(I.no || '')}.<br>闪卡、汉字与拼音练习，以及本课测验。</p></div></div>
      ${cards ? `<div class="mx-hubgrid">${cards}</div>` : '<div class="mx-qcard">No exercises for this lesson yet. 本课暂无练习。</div>'}</div>`;
  }

  // The list (hub) sits in the lesson page; every exercise opens as a FULL-SCREEN layer above the page (not inside the lesson).
  let layer = null; let lastKey = '';
  function closeLayer() { if (layer) { layer.remove(); layer = null; document.body.style.overflow = ''; } lastKey = ''; }
  function ensureLayer() {
    if (layer && document.body.contains(layer)) return layer;
    layer = document.createElement('div'); layer.className = 'mx-full'; layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true');
    layer.addEventListener('click', onClick); layer.addEventListener('keydown', onKey); document.body.appendChild(layer); document.body.style.overflow = 'hidden'; return layer;
  }
  function paint() {
    if (!M.host) return;
    if (M.view === 'hub') { closeLayer(); M.host.innerHTML = loc(hub()); if (App.practiceLayout) App.practiceLayout.mobile(M.host); return; }
    const o = ensureLayer();
    o.innerHTML = loc(`<div class="mx-fin">${M.view === 'quiz' ? quizView() : M.view === 'flash' ? flashView() : resultView()}</div>`);
    const k = `${M.view}|${M.key}|${M.i}|${M.f}`; if (k !== lastKey) { o.scrollTop = 0; lastKey = k; }
    if (App.practiceLayout) App.practiceLayout.mobile(o);
    try { autosave(); } catch (e) { /* optional */ }
  }

  function onClick(e) {
    const el = e.target.closest && e.target.closest('[data-mx]'); if (!el || !e.currentTarget.contains(el) || el.disabled) return;
    const a = el.dataset.mx; const q = M.qs[M.i];
    if (a === 'say') { e.stopPropagation(); say(el.dataset.t); return; }
    switch (a) {
      case 'home': closeLayer(); M.view = 'hub'; window.location.hash = '#/'; break;
      case 'hub': M.view = 'hub'; paint(); break;
      case 'open': open(el.dataset.key); break;
      case 'pick': if (!M.locked) { M.picked = Number(el.dataset.k); paint(); } break;
      case 'tok': if (!M.locked) { M.sel = Number(el.dataset.k); say(q.toks[M.sel].t); paint(); } break;
      case 'tile': if (!M.locked) { const k = Number(el.dataset.k); if (!M.placed.includes(k) && M.placed.length < Array.from(q.h).length) { M.placed = M.placed.concat(k); say(q.tiles[k], 0.8); paint(); } } break;
      case 'unplace': if (!M.locked) { M.placed = M.placed.filter((_, s) => s !== Number(el.dataset.s)); paint(); } break;
      case 'undo': if (!M.locked) { M.placed = []; paint(); } break;
      case 'trans': M.trans = !M.trans; paint(); break;
      case 'py': { const all = LS.get('mx_pinyin_v1', {}); all[M.key] = !pyOn(); LS.set('mx_pinyin_v1', all); paint(); break; }
      case 'check': check(); break;
      case 'next': go(1); break;
      case 'back': go(-1); break;
      case 'skip': if (!M.locked) { M.st[M.i] = Object.assign(M.st[M.i] || {}, { skipped: true }); if (isEnd()) { saveQ(); finish(); } else { saveQ(); M.i += 1; loadQ(); paint(); } } break;
      case 'exit': exitAsk(); break;
      case 'flip': M.flip = !M.flip; paint(); break;
      case 'acc': M.info = M.info === el.dataset.k ? null : el.dataset.k; paint(); break;
      case 'fprev': if (M.f > 0) { M.f -= 1; M.flip = false; paint(); } break;
      case 'fnext': M.f += 1; M.flip = false; paint(); break;
      case 'rate': {
        const set = setOf('flash'); const c = set.cards[M.deck[M.f]]; const r = el.dataset.r; setRating(c.hanzi, r); M.fstat[r] += 1; sfx(r !== 'again');
        if (r === 'again' && M.deck.filter((x) => x === M.deck[M.f]).length < 2) M.deck.push(M.deck[M.f]); // shows again at the end of the deck
        M.f += 1; M.flip = false; paint(); break;
      }
      default: break;
    }
  }
  function onKey(e) { if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button') { e.preventDefault(); e.target.click(); } }

  App.moreEx = {
    mount(host, lesson, sets) {
      M.host = host; M.lesson = lesson;
      M.sets = ORDER.map((k) => (sets || []).find((s) => s.key === k)).filter(Boolean);
      if (M.lessonId !== lesson.id) { M.lessonId = lesson.id; M.view = 'hub'; }
      if (!host._mx) { host._mx = true; host.addEventListener('click', onClick); host.addEventListener('keydown', onKey); }
      if (M.view !== 'hub' && !setOf(M.key)) M.view = 'hub';
      if (M.view !== 'hub' && !layer) M.view = 'hub'; // the full-screen layer is gone (page changed): back to the list
      paint();
    },
    KEYS: ORDER,
  };

  window.addEventListener('hashchange', () => { closeLayer(); if (M.view !== 'hub') M.view = 'hub'; });
  const CSS = `
  .mx-full{position:fixed;inset:0;z-index:9000;overflow:auto;background:linear-gradient(160deg,#EFE4FF,#F7EEFF 45%,#FDEBF5);padding:18px 20px 40px;-webkit-overflow-scrolling:touch}
  .mx-fin{position:relative;max-width:1180px;margin:0 auto}
  .mx-wrap{max-width:1180px;margin:0 auto;color:#2D1B4E}.mx-wrap *{box-sizing:border-box}
  .mx-crumb{display:inline-block;background:#fff;border-radius:999px;padding:7px 18px;font-size:13px;margin-bottom:10px;box-shadow:0 2px 8px rgba(124,58,237,.12)}.mx-crumb a{color:#7C3AED;cursor:pointer;font-weight:700}.mx-crumb span{color:#4C3A75}
  .mx-banner{position:relative;overflow:hidden;display:flex;align-items:center;gap:16px;min-height:110px;padding:8px 24px 8px 18px;border-radius:24px;background:linear-gradient(120deg,#E9D5FF,#FCE7F3 70%,#FFF);margin-bottom:12px;box-shadow:0 4px 16px rgba(124,58,237,.12)}
  .mx-banner:after{content:'';position:absolute;right:0;top:0;bottom:0;width:240px;background:url(/assets/practice/p-blossom.png) right center/contain no-repeat;opacity:.9;pointer-events:none}
  .mx-bimg{height:104px;width:auto;flex:none}.mx-bt h1{font-size:26px;margin:0 0 4px;color:#2D1B4E}.mx-bt h1 span{font-weight:800}.mx-bt p{margin:0;color:#4C3A75;font-size:14px}
  .mx-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;border-radius:20px;padding:10px 16px;margin-bottom:12px;box-shadow:0 2px 10px rgba(124,58,237,.1)}
  .mx-qn{font-size:15px}.mx-dots{display:flex;gap:6px;flex:1;min-width:120px}.mx-dots i{flex:1;max-width:34px;height:10px;border-radius:99px;background:#E9DFFB}.mx-dots i.ok{background:#8B5CF6}.mx-dots i.bad{background:#F87171}.mx-dots i.skip{background:#FDE68A}.mx-dots i.cur{background:#7C3AED;box-shadow:0 0 0 3px #DDD0FA}
  .mx-sep{width:1px;height:26px;background:#E4D9FA}.mx-hearts i{font-style:normal;color:#E5DDF5;font-size:22px;margin:0 1px}.mx-hearts i.on{color:#EC4899}.mx-score{font-size:14px;background:#FFF7E0;border-radius:999px;padding:5px 12px}.mx-score b{color:#7C3AED;font-size:18px}
  .mx-py{display:inline-flex;align-items:center;gap:6px;background:#F3EAFE;border-radius:999px;padding:6px 14px;font-weight:700;font-size:14px;color:#4C3A75;cursor:pointer}.mx-py input{accent-color:#7C3AED;width:17px;height:17px}
  .mx-exit{border:0;border-radius:14px;padding:11px 20px;background:linear-gradient(135deg,#7C3AED,#9333EA);color:#fff;font-weight:800;font-size:15px;cursor:pointer}
  .mx-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px}@media(max-width:1350px){.mx-grid{grid-template-columns:1fr}}
  .mx-card,.mx-qcard{background:#fff;border-radius:24px;padding:16px 18px;box-shadow:0 4px 16px rgba(124,58,237,.1);margin-bottom:14px}.mx-qcard.center{text-align:center;padding:26px}
  .mx-qh{font-size:21px;margin:0 0 10px;color:#2D1B4E;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.mx-qh:before{content:'';width:6px;height:26px;border-radius:4px;background:#EC4899;flex:none}.mx-qcard.center .mx-qh{justify-content:center}.mx-qcard.center .mx-qh:before{display:none}
  .mx-step{background:#EDE4FD;color:#7C3AED;border-radius:999px;padding:4px 14px;font-size:15px}.mx-clue{display:inline-block;background:#F3EAFE;border-radius:999px;padding:6px 16px;color:#4C3A75;margin-bottom:12px}.mx-clue b{color:#7C3AED}
  .mx-opts{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:560px){.mx-opts{grid-template-columns:1fr}}
  .mx-opt{display:flex;align-items:center;gap:14px;border:2.5px solid #EDE6FB;background:#fff;border-radius:18px;padding:12px 16px;font-size:19px;font-weight:700;color:#2D1B4E;cursor:pointer;text-align:left;transition:.12s}.mx-opts.big .mx-opt{font-size:34px;justify-content:flex-start;padding:10px 18px;min-height:84px}.mx-opts.big .mx-opt span{flex:1;text-align:center}
  .mx-opt:hover{border-color:#C4B5FD;background:#FAF7FF}.mx-opt.sel{border-color:#7C3AED;background:#F3EAFE;box-shadow:0 0 0 3px #DDD0FA}.mx-opt.ok{border-color:#22C55E;background:#ECFDF3}.mx-opt.bad{border-color:#EF4444;background:#FEF2F2}
  .mx-rd{width:28px;height:28px;border-radius:50%;border:2.5px solid #C4B5FD;display:grid;place-items:center;font-style:normal;font-size:15px;color:#fff;flex:none}.mx-opt.sel .mx-rd{background:#7C3AED;border-color:#7C3AED}.mx-opt.ok .mx-rd{background:#22C55E;border-color:#22C55E}.mx-opt.bad .mx-rd{background:#EF4444;border-color:#EF4444;font-size:0}
  .mx-let{width:36px;height:36px;border-radius:50%;background:#EDE4FD;color:#7C3AED;display:grid;place-items:center;flex:none}.mx-opt.sel .mx-let{background:#7C3AED;color:#fff}.mx-opt.ok .mx-let{background:#22C55E;color:#fff}.mx-opt.bad .mx-let{background:#EF4444;color:#fff}
  .mx-stage{display:flex;align-items:center;justify-content:center;gap:18px;border-radius:20px;padding:14px;margin:6px 0 14px;background:linear-gradient(120deg,#F3EAFE,#FCE7F3 80%)}.mx-stage.pill{background:#F3EAFE;width:max-content;max-width:100%;margin-left:auto;margin-right:auto;border-radius:999px;padding:8px 22px}
  .mx-hzbig{font-size:84px;font-weight:800;line-height:1.1;color:#2D1B4E}.mx-pybig{font-size:44px;font-weight:800;color:#2D1B4E}
  .mx-snd,.mx-listen,.mx-fcpy button,.mx-mini button{border:0;background:#EDE4FD;color:#7C3AED;border-radius:999px;cursor:pointer;font-size:18px;width:46px;height:46px}.mx-snd:disabled{opacity:.4;cursor:not-allowed}
  .mx-hint,.mx-instr{background:#F6F1FF;border-radius:16px;padding:12px 16px;color:#4C3A75;font-weight:600;margin-top:12px}.mx-instr{border:2px dashed #D8C8FA;text-align:center;margin:12px 0}.mx-sel{text-align:center;color:#7C3AED;font-weight:700;margin-top:12px}
  .mx-sent{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;background:linear-gradient(120deg,#F3EAFE,#FCE7F3 80%);border-radius:20px;padding:22px 14px}.mx-tok{border:2.5px solid #EDE6FB;background:#fff;border-radius:14px;padding:10px 18px;font-size:32px;font-weight:700;color:#2D1B4E;cursor:pointer}
  .mx-tok:hover{border-color:#C4B5FD}.mx-tok.sel{background:#7C3AED;border-color:#7C3AED;color:#fff;box-shadow:0 0 0 3px #DDD0FA}.mx-tok.ok{background:#22C55E;border-color:#22C55E;color:#fff}.mx-tok.bad{background:#EF4444;border-color:#EF4444;color:#fff}.mx-pun{font-size:32px;align-self:center;color:#4C3A75}
  .mx-spy{text-align:center;color:#6B5A91;font-size:18px;margin:10px 0}.mx-trans{display:block;margin:6px auto;border:2px solid #C4B5FD;background:#fff;color:#7C3AED;border-radius:999px;padding:9px 22px;font-weight:700;cursor:pointer}.mx-tr{text-align:center;color:#4C3A75}
  .mx-pychip{display:block;margin:0 auto 12px;border:0;background:#EDE4FD;color:#2D1B4E;border-radius:999px;padding:8px 22px;font-size:20px;font-weight:700}.mx-slots{display:flex;gap:14px;justify-content:center;align-items:center;margin:8px 0}
  .mx-slot{width:96px;height:104px;border:3px dashed #C4B5FD;border-radius:20px;background:#F6F1FF;font-size:52px;font-weight:800;color:#2D1B4E;cursor:pointer}.mx-slot.full{border-style:solid;border-color:#7C3AED;background:#EDE4FD}.mx-slot.ok{background:#DCFCE7;border-color:#22C55E}.mx-slot.bad{background:#FEE2E2;border-color:#EF4444}
  .mx-undo{width:44px;height:44px;border-radius:50%;border:2px solid #DDD0FA;background:#fff;color:#7C3AED;font-size:20px;cursor:pointer}.mx-bank{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
  .mx-tile{width:76px;height:80px;border:2.5px solid #EDE6FB;background:#fff;border-radius:16px;font-size:40px;font-weight:800;color:#2D1B4E;cursor:pointer;box-shadow:0 3px 10px rgba(124,58,237,.1)}.mx-tile:hover:not(:disabled){border-color:#7C3AED}.mx-tile.used{opacity:.35}
  .mx-fb{display:flex;gap:14px;align-items:flex-start;border-radius:20px;padding:12px 16px;margin-top:2px}.mx-fb.ok{background:#ECFDF3;border:2px solid #86EFAC}.mx-fb.bad{background:#FEF2F2;border:2px solid #FCA5A5}.mx-fb img{height:76px;width:auto;flex:none}.mx-fb p{margin:4px 0;color:#4C3A75}.mx-fb p.tr{color:#6B5A91;font-style:italic}.mx-listen{width:auto;height:auto;padding:7px 16px;font-size:14px;font-weight:700;margin-top:4px}
  .mx-foot{display:flex;gap:12px;justify-content:space-between;align-items:center;margin-top:6px;flex-wrap:wrap}.mx-foot .main{flex:1;max-width:520px;margin-left:auto}.mx-qcard.center .mx-foot{justify-content:center}
  .mx-btn{border:2px solid #E4D9FA;background:#fff;color:#4C3A75;border-radius:999px;padding:13px 26px;font-size:17px;font-weight:700;cursor:pointer}.mx-btn:hover:not(:disabled){border-color:#C4B5FD}.mx-btn:disabled{opacity:.45;cursor:not-allowed}
  .mx-btn.main{background:linear-gradient(135deg,#7C3AED,#9333EA);border-color:#7C3AED;color:#fff;font-size:19px;font-weight:800;box-shadow:0 6px 18px rgba(124,58,237,.35)}.mx-btn.main:disabled{background:#C4B5FD;border-color:#C4B5FD;box-shadow:none}
  .mx-side .mx-card{padding:14px 16px}.mx-h3{font-size:16px;margin:0 0 10px;color:#2D1B4E}.mx-tip{display:flex;gap:10px;align-items:center}.mx-tip img{height:96px;width:auto;flex:none}.mx-tip b{display:block;font-size:14px}.mx-tip span{display:block;color:#4C3A75;font-size:13px;margin-top:4px}
  .mx-mini{display:flex;align-items:center;gap:12px;background:#F6F1FF;border-radius:14px;padding:8px 12px;margin-bottom:8px}.mx-mini>b{font-size:24px;background:#EDE4FD;border-radius:10px;padding:4px 10px}.mx-mini span{flex:1;font-weight:700}.mx-mini small{display:block;color:#6B5A91;font-weight:500}.mx-mini button{width:36px;height:36px;font-size:15px}
  .mx-focus{display:flex;flex-wrap:wrap;gap:8px}.mx-focus span{background:#F3EAFE;border-radius:12px;padding:6px 12px;font-size:14px}.mx-focus b{font-size:18px}
  .mx-fc{position:relative;min-height:380px;border-radius:30px;background:linear-gradient(135deg,#F3EAFE,#FFF 55%,#FCE7F3);border:3px solid #E4D9FA;box-shadow:0 10px 0 -4px #EDE4FD,0 18px 30px rgba(124,58,237,.18);padding:24px 28px;margin-bottom:22px;cursor:pointer;overflow:hidden}.mx-fc.flip{background:linear-gradient(135deg,#FFF7E0,#FFF 55%,#F3EAFE)}
  .mx-side-tag{position:absolute;right:20px;top:16px;background:#fff;border-radius:999px;padding:5px 16px;font-weight:700;font-size:13px;box-shadow:0 2px 8px rgba(124,58,237,.15)}.mx-fcm{position:relative;z-index:1;max-width:58%}.mx-fchz{font-size:104px;font-weight:800;line-height:1.1;color:#2D1B4E;margin-top:18px}
  .mx-fcpy{display:flex;align-items:center;gap:12px;margin:8px 0}.mx-fcpy span{background:#EDE4FD;border-radius:999px;padding:8px 28px;font-size:30px;font-weight:700;color:#7C3AED}.mx-fcmean{font-size:32px;font-weight:800;margin-top:8px}.mx-fcmean.dim{color:#C4B5FD}.mx-fcex{margin-top:10px;font-size:22px}.mx-fcex small{display:block;font-size:14px;color:#6B5A91}
  .mx-fcimg{position:absolute;right:16px;bottom:34px;height:230px;width:auto;opacity:.95}.mx-fcflip{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:#fff;border-radius:999px;padding:8px 26px;font-weight:700;color:#4C3A75;box-shadow:0 3px 10px rgba(124,58,237,.2)}
  .mx-fnav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;flex-wrap:wrap}.mx-pill{background:#fff;border-radius:999px;padding:9px 22px;color:#4C3A75;box-shadow:0 2px 8px rgba(124,58,237,.12)}
  .mx-rate{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;background:#fff;border-radius:24px;padding:12px;box-shadow:0 4px 16px rgba(124,58,237,.1)}.mx-rate button{border:2px solid;border-radius:16px;padding:14px 8px;font-size:18px;font-weight:800;cursor:pointer}
  .mx-rate .again{background:#FFF1F5;border-color:#FBCFE8;color:#BE185D}.mx-rate .good{background:#F3EAFE;border-color:#C4B5FD;color:#7C3AED}.mx-rate .easy{background:#ECFDF3;border-color:#86EFAC;color:#15803D}
  .mx-deck{background:#F6F1FF;border-radius:16px;padding:10px 14px;margin-bottom:10px}.mx-deck b{display:block;font-size:18px}.mx-deck span{color:#6B5A91;font-size:13px}.mx-ring{display:flex;gap:14px;align-items:center}.mx-ring ul{list-style:none;margin:0;padding:0;font-size:13px;color:#4C3A75}.mx-ring li{margin:6px 0}.mx-ring li b{font-size:16px;color:#2D1B4E;margin-right:4px}
  .mx-ring i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px}.mx-ring .d1{background:#22C55E}.mx-ring .d2{background:#A78BFA}.mx-ring .d3{background:#E4D9FA}
  .mx-pie,.mx-ringbig{--p:0;width:126px;height:126px;border-radius:50%;background:conic-gradient(#7C3AED calc(var(--p)*1%),#E9DFFB 0);display:grid;place-items:center;position:relative;flex:none}.mx-pie:before,.mx-ringbig:before{content:'';position:absolute;inset:14px;background:#fff;border-radius:50%}.mx-pie b,.mx-pie small,.mx-ringbig b{position:relative}.mx-pie{align-content:center}.mx-pie b{font-size:28px;line-height:1}.mx-pie small{font-size:11px;color:#6B5A91}
  .mx-ringbig{width:150px;height:150px;margin:10px auto}.mx-ringbig b{font-size:34px}.mx-sum{color:#4C3A75;font-size:16px}.mx-big{height:150px;width:auto}
  .mx-acc{display:flex;justify-content:space-between;align-items:center;width:100%;border:2px solid #EDE6FB;background:#fff;border-radius:14px;padding:10px 14px;margin-bottom:8px;font-weight:700;color:#2D1B4E;cursor:pointer;text-align:left}.mx-acc i{font-style:normal;color:#7C3AED}.mx-acc.open{border-color:#C4B5FD}.mx-accb{background:#F6F1FF;border-radius:12px;padding:10px 14px;margin:-2px 0 10px;font-size:14px;color:#4C3A75}
  .mx-hubgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}.mx-hc{display:flex;flex-direction:column;gap:8px;text-align:left;border:2.5px solid #EDE6FB;border-radius:24px;padding:14px 16px;cursor:pointer;background:linear-gradient(135deg,#F5EEFF,#FFF);box-shadow:0 4px 14px rgba(124,58,237,.1);position:relative;overflow:hidden;min-height:170px}
  .mx-hc:hover{border-color:#C4B5FD;transform:translateY(-2px)}.mx-hc img{position:absolute;right:10px;top:10px;height:84px;width:auto;opacity:.95}.mx-hct{display:flex;flex-direction:column;gap:2px;max-width:66%}.mx-hct b{font-size:19px;color:#2D1B4E}.mx-hct em{font-style:normal;font-weight:700;color:#7C3AED}.mx-hct small{color:#4C3A75;font-size:13px;margin-top:4px}
  .mx-hcf{margin-top:auto;display:flex;justify-content:space-between;align-items:center;background:#fff;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:700;color:#7C3AED}.mx-hcf i{font-style:normal;font-size:20px}
  @media(max-width:1350px){.mx-foot + .mx-side{margin-top:16px}}
  @media(max-width:700px){.mx-banner:after{display:none}.mx-fcm{max-width:100%}.mx-fcimg{display:none}.mx-fchz{font-size:76px}.mx-bimg{height:76px}.mx-bt h1{font-size:20px}.mx-hzbig{font-size:60px}.mx-slot{width:74px;height:82px;font-size:40px}}
  `;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
})();
