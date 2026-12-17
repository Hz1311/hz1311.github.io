/* grammar-practice.js — Practice › Grammar 语法 (hub + Fill in the Blank 选词填空).
 * Mounted by practice2.js when the Grammar tab is open: App.grammarPractice.mount(host, ctx).
 * Sentences are the lesson's own grammar examples (lesson.grammarList); the other five modes of the design are "Coming soon".
 * Same rules as the other Practice screens: 3 hearts, -10 XP per heart, back button, sound effects, Vietnamese UI via PracticeI18n. */
(function () {
  'use strict';
  const App = window.App; const G = window.GrammarPracticeGen;
  if (!App || !G) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const lang = () => (App.lang === 'VI' ? 'VI' : 'EN');
  // Pinyin next to the Chinese is switched per practice mode (checkbox on each mode card and on the question screen).
  const pyMode = () => (S.view === 'quiz' && S.qs[S.i] ? S.qs[S.i].mode : 'all');
  const pyOnFor = (m) => LS.get('vp_pinyin_v1', {})['grammar_' + m] !== false;
  const setPyFor = (m, v) => { const o = LS.get('vp_pinyin_v1', {}); o['grammar_' + m] = v; LS.set('vp_pinyin_v1', o); };
  const pyOn = () => pyOnFor(pyMode());
  const pyBoxG = () => `<label class="vp-pyt bar" data-gp="pytoggle"><input type="checkbox" ${pyOn() ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>`;
  const sfxOn = () => LS.get('vp_sfx', true) !== false;
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const LET = ['A', 'B', 'C', 'D']; const CLEAR = 2;

  const S = { host: null, ctx: null, lessonId: null, level: null, view: 'hub', mode: 'fill', qs: [], i: 0, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: false, modal: null };

  // ---------- progress (per lesson, this browser) ----------
  const nw = (v) => (v && typeof v === 'object' ? { n: v.n || 1, t: v.t || 0, c: v.c || 0 } : { n: 1, t: 0, c: 0 });
  const store = () => LS.get('gp_mastery_v1', {});
  const lstore = (all) => { const L = (all[S.lessonId] = all[S.lessonId] || {}); L.ok = L.ok || {}; L.wrong = L.wrong || {}; return L; };
  const sents = (mode) => G.sentences(S.ctx.lesson, lang(), mode || 'fill');
  function remember(key, ok, mode) {
    const all = store(); const L = lstore(all); let cleared = false;
    if (ok) { (L.ok[mode] = L.ok[mode] || {})[key] = 1; if (L.wrong[key]) { const w = nw(L.wrong[key]); w.c += 1; if (w.c >= CLEAR) { delete L.wrong[key]; cleared = true; } else L.wrong[key] = w; } }
    else { const had = !!L.wrong[key]; const w = nw(L.wrong[key]); w.n = had ? w.n + 1 : 1; w.t = Date.now(); w.c = 0; L.wrong[key] = w; }
    LS.set('gp_mastery_v1', all);
    const t = new Date(); const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const log = LS.get('pr_daily_v1', {}); const d = log[day] || { ok: 0, n: 0 }; d.n += 1; if (ok) d.ok += 1; log[day] = d; LS.set('pr_daily_v1', log);
    return cleared;
  }
  const wrongKeys = () => { const L = lstore(store()); const have = new Set(sents().map((x) => x.key)); return Object.keys(L.wrong).filter((k) => have.has(k)); };
  const modeDone = (mode) => { const L = lstore(store()); return sents(mode).filter((x) => (L.ok[mode] || {})[x.key] && !L.wrong[x.key]).length; };
  const pointMastered = (pid) => { const L = lstore(store()); const ss = sents().filter((x) => x.pid === pid); return ss.length > 0 && ss.every((x) => !L.wrong[x.key] && Object.keys(L.ok).some((m) => L.ok[m][x.key])); };

  // ---------- session ----------
  function start(only, review, mode) {
    mode = mode || 'fill'; const cnt = sents(mode).length;
    const reviewing = !!(only && only.length); const n = reviewing ? Math.min(40, Math.max(10, 2 * only.length)) : 20;
    const gen = () => App.practiceRelated ? App.practiceRelated.blend(S.ctx, (les, k) => G.build(mode, les, k, null, lang(), only, les === S.ctx.lesson && App.practiceRelated ? { sents: App.practiceRelated.sentences(S.ctx), vocab: App.practiceRelated.levelVocab(S.ctx), no: App.practiceRelated.curNo(S.ctx) } : null), n, only) : G.build(mode, S.ctx.lesson, n, null, lang(), only);
    let qs = gen(); if (App.practiceRelated && !reviewing) qs = App.practiceRelated.finalize(qs, gen, `gp|${S.lessonId}|${mode}`);
    if (!qs.length) { if (App.showToast) App.showToast('Not enough sentences for this practice yet.'); return; }
    Object.assign(S, { view: 'quiz', mode, placed: null, edit: null, hist: null, hinted: false, text: '', tiles: null, tmode: 'type', qs, i: 0, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: !!review, modal: null }); PracticeXP.begin(S);
    paint();
  }
  const isEnd = () => S.i >= S.qs.length - 1;
  const saveQ = () => { S.st[S.i] = { picked: S.picked, locked: S.locked, ok: S.ok, placed: S.placed, edit: S.edit, hist: S.hist, hinted: S.hinted, text: S.text, tiles: S.tiles, tmode: S.tmode }; };
  function loadQ() { Object.assign(S, S.st[S.i] || { picked: null, locked: false, ok: false, placed: null, edit: null, hist: null, hinted: false, text: '', tiles: null, tmode: 'type' }); }
  function answer(k) {
    const q = S.qs[S.i]; if (S.locked) return;
    S.picked = k; S.locked = true; S.ok = k === q.answer;
    settle(q, q.options[k], q.word); paint();
  }
  // Scores a finished question (right/wrong already in S.ok): progress, XP, hearts, sound, server record.
  function settle(q, userAnswer, correct) {
    if (remember(q.key, S.ok, q.mode)) S.cleared.push(q.key);
    S.results.push({ q, ok: S.ok });
    if (S.ok) S.xp = PracticeXP.add(S.xp, true, S); else { S.hearts = Math.max(0, S.hearts - 1); S.xp = PracticeXP.add(S.xp, false, S); if (S.hearts <= 0 && S.endAt < 0) S.endAt = S.i; }
    if (App.practiceSfx) App.practiceSfx.play(S.ok);
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      questionId: `gen:${S.lessonId}:gp:${q.mode}:${q.key}`, lessonId: S.lessonId, skill: 'grammar', isCorrect: S.ok, prompt: (q.ex && q.ex.zh) || q.zh, options: [correct], correctAnswer: correct, userAnswer, ...PracticeXP.stamp(S) }) })
      .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
  }
  function next() { if (!S.locked) return; saveQ(); if (isEnd()) { S.view = 'result'; paint(); return; } S.i += 1; loadQ(); paint(); }
  function prev() { if (S.i <= 0) return; saveQ(); S.i -= 1; loadQ(); paint(); }

  // ---------- views ----------
  const lessonLabel = (l) => `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${String(l.no).padStart(2, '0')} · ${l.zh || ''}`;
  const MODES = [
    { k: 'fill', en: 'Fill in the Blank', zh: '选词填空', desc: 'Fill in the blank with the correct word.', on: true },
    { k: 'building', en: 'Sentence Building', zh: '组句练习', desc: 'Arrange the words to make a correct sentence.', on: true },
    { k: 'error', en: 'Error Correction', zh: '病句修改', desc: 'Find and correct the mistake in the sentence.', on: true },
    { k: 'translate', en: 'Sentence Translation', zh: '句子翻译', desc: 'Translate the English sentence into Chinese.', on: true },
    { k: 'choice', en: 'Grammar Choice', zh: '语法选择', desc: 'Choose the correct word to complete the sentence.', on: true },
    { k: 'dialogue', en: 'Dialogue Completion', zh: '对话补全', desc: 'Complete the dialogue with the correct sentence.', on: true },
  ];
  const hearts = () => `<span class="vp-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < S.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  const barTools = () => `<label class="vp-pyt bar" data-gp="pytoggle"><input type="checkbox" ${pyOn() ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>
    <button type="button" class="vp-exit sm" data-gp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-gp="exit">⎘ Exit</button>`;
  const pts = () => G.points(S.ctx.lesson, lang());

  function modalHtml() {
    const p = S.modal != null ? pts().find((x) => x.id === S.modal) : null; if (!p) return '';
    return `<div class="vp-modal"><div class="vp-mbox gp-mbox"><h3>${esc(p.name)}</h3>${p.pattern ? `<div class="gp-pat">${esc(p.pattern)}</div>` : ''}${p.explanation ? `<p class="gp-expl">${esc(p.explanation)}</p>` : ''}
      <div class="gp-exs">${p.examples.map((e) => `<div class="gp-ex"><b>${esc(e.zh)}</b>${pyOn() && e.py ? `<small>${esc(e.py)}</small>` : ''}${e.tr ? `<span>${esc(e.tr)}</span>` : ''}</div>`).join('')}</div>
      <div class="vp-lbtns"><button type="button" class="vp-pillbtn" data-gp="mclose">✕ Close</button></div></div></div>`;
  }

  function hub() {
    const lessons = S.ctx.lessons; const L = lessons.find((l) => l.id === S.lessonId) || {}; const lv = S.level || L.level;
    const P = pts(); const ss = sents(); const wrong = wrongKeys(); const masteredN = P.filter((p) => pointMastered(p.id)).length;
    const modes = MODES.map((x) => { const n = x.on ? sents(x.k).length : 0; const d = x.on ? modeDone(x.k) : 0; const ok = x.on && n > 0;
      return `<div class="gp-mode ${ok ? '' : 'dis'}" ${ok ? `role="button" tabindex="0" data-gp="start" data-mode="${x.k}"` : ''} style="--bg:url('/assets/practice/bgg-${x.k}.png')"><b>${x.en} · ${x.zh}</b><span class="gp-desc">${x.on && !n ? 'This lesson has no usable example sentences yet.' : x.desc}</span><div class="gp-prev"></div>
      ${ok ? `<label class="vp-pyt" data-gp="pytoggle" data-mode="${x.k}"><input type="checkbox" ${pyOnFor(x.k) ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>` : ''}<div class="cp-mfoot">${x.on ? `<em>${d} / ${n} mastered</em>${ok ? '<span class="vp-go">→</span>' : ''}` : '<em>Coming soon · 敬请期待</em>'}</div>${x.on ? `<div class="vp-mbar"><i style="width:${n ? Math.round(d / n * 100) : 0}%"></i></div>` : ''}</div>`; }).join('');
    const list = P.map((p, k) => `<div class="gp-pt"><span class="gp-pn">${k + 1}</span><div><b>${esc(p.nameEn)}</b><small>例: ${esc((p.examples[0] || {}).zh || '')}</small></div><a data-gp="detail" data-id="${esc(p.id)}">查看详情 ›</a></div>`).join('');
    return `<div class="vp"><div class="vp-crumb"><a data-gp="overview">Practice 练习</a> › Grammar 语法</div>
      <div class="vp-head"><h1 class="vp-ptitle">Grammar · 语法</h1><p>Build correct sentences with confidence. 自信地造出正确的句子。</p></div>
      <div class="vp-grid"><div>
        <div class="cp-banner"><img class="cp-bimg" src="/assets/practice/g-banner.png" alt=""><div class="cp-bt"><h1>Grammar Practice · 语法练习</h1><span class="vp-pill">📖 ${esc(lessonLabel(L))} · ${P.length} grammar points</span>
          <button type="button" class="vp-start" data-gp="start" ${ss.length ? '' : 'disabled'}>▶ Start Practice 开始练习</button></div><img class="cp-brt" src="/assets/practice/g-banner-r.png" alt=""></div>
        <div class="vp-sel"><select data-gp-sel="level" aria-label="HSK level">${[...new Set(lessons.map((l) => l.level))].map((c) => `<option value="${esc(c)}" ${c === lv ? 'selected' : ''}>${esc(String(c).toUpperCase())}</option>`).join('')}</select>
          <select data-gp-sel="lesson" aria-label="Lesson">${lessons.filter((l) => l.level === lv).map((l) => `<option value="${esc(l.id)}" ${l.id === S.lessonId ? 'selected' : ''}>${esc(lessonLabel(l))}</option>`).join('')}</select>
          <button type="button" class="vp-lnk" data-gp="all">⇄ More practice types 更多练习</button></div>
        <h2 class="vp-h">Choose practice mode · 选择练习方式</h2>
        ${S.ctx.loading ? '<p>Loading…</p>' : S.ctx.error ? `<p>Could not load this lesson: ${esc(S.ctx.error)}</p>` : `<div class="gp-modes">${modes}</div>`}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-book.png" alt="">Grammar points · 本课语法</h3><div class="gp-pts">${list || '<small>No grammar points in this lesson.</small>'}</div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-bars.png" alt="">Your progress · 学习进度</h3><div class="vp-row"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${(P.length ? masteredN / P.length : 0) * 360}deg,#EDE9FE 0)"><span><b>${masteredN} / ${P.length}</b>mastered</span></div>
          <div class="cp-leg"><div><i class="a"></i>已掌握: <b>${masteredN}个</b></div><div><i class="b"></i>未掌握: <b>${Math.max(0, P.length - masteredN)}个</b></div></div></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-target.png" alt="">Mistakes to review · 错题复习</h3><div class="vp-row"><img class="cp-wart" src="/assets/practice/g-review-art.png" alt=""><div><span class="vp-num">${wrong.length}</span> <b>${wrong.length === 1 ? 'sentence' : 'sentences'}</b><br><small>to review</small></div></div>
          <button type="button" class="vp-btn ghost gp-review" data-gp="review" ${wrong.length ? '' : 'disabled'}>Review now 立即复习</button></div>
      </aside></div>${modalHtml()}</div>`;
  }

  function quiz() {
    const q = S.qs[S.i]; const done = S.locked; const last = isEnd(); const P = q.point;
    const L = S.ctx.lessons.find((l) => l.id === S.lessonId) || {}; const pct = Math.round((S.i + (done ? 1 : 0)) / S.qs.length * 100);
    const tiles = q.tokens.map((t, k) => (k === q.blank
      ? `<div class="gp-tok blank ${done ? (S.ok ? 'ok' : 'bad') : ''}"><span>${done ? esc(q.word) : '＿＿＿'}</span>${esc(t.after)}</div>`
      : `<div class="gp-tok">${esc(t.t)}${esc(t.after)}</div>`)).join('');
    const pyLine = pyOn() ? (done ? esc(q.ex.py || q.pyMasked || '') : esc(q.pyMasked || '')) : '';
    const opts = q.options.map((o, k) => { const right = done && k === q.answer; const wrong = done && k === S.picked && k !== q.answer;
      return `<button type="button" class="gp-opt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-gp="pick" data-k="${k}" ${done ? 'disabled' : ''}><b>${LET[k]}</b><span>${esc(o)}</span>${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const fb = done ? `<div class="gp-fb ${S.ok ? 'ok' : 'bad'}">${S.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-fbt"><b><i class="vp-fbi">${S.ok ? '✓' : '✕'}</i> ${S.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(q.ex.zh)}</span></b><div><span class="cp-hz">${esc(q.word)}</span> · ${esc(P.nameEn)}</div>${S.endAt === S.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div>
      <button type="button" class="vp-next" data-gp="next">${last ? 'See results' : 'Next question'} →</button></div>` : '';
    const patHtml = esc(P.pattern || P.zh).split(esc(q.word)).join(`<em class="gp-hl">${esc(q.word)}</em>`);
    const doneN = S.i + (done ? 1 : 0);
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / Practice / <a data-gp="hub">Grammar</a> / Fill in the Blank</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Fill in the Blank · 选词填空</h1></div>
      <div class="vp-bar3"><span class="vp-bq3">Question ${S.i + 1} of ${S.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ +${S.xp} XP</span>${barTools()}</div>
      <div class="vp-grid q"><div>
        <div class="gp-card"><img class="gp-bl" src="/assets/practice/g-blossom.png" alt=""><img class="gp-bk" src="/assets/practice/g-books.png" alt="">
          <div class="gp-ask"><img class="gp-mas" src="/assets/practice/g-mas.png" alt=""><div class="cp-bubble">Choose the missing word · 选择合适的词语</div></div>
          <div class="gp-sent">${tiles}</div>${pyLine ? `<div class="gp-py">${pyLine}</div>` : ''}
          <div class="gp-tr"><span data-gp="say" role="button" tabindex="0" aria-label="Play audio">${esc(done && q.ex.tr ? q.ex.tr : 'Listen to the sentence 听句子')}</span></div>
          <div class="gp-opts">${opts}</div>${fb}</div>
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-gp="prev" ${S.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-bulb.png" alt="">Grammar tip · 语法提示</h3><div class="gp-pat">${done ? patHtml : esc(P.pattern || P.zh)}</div>
          <p class="gp-exh">Examples:</p>${P.examples.slice(0, 3).map((e) => `<div class="gp-eg"><i></i><span class="cp-hz">${esc(e.zh)}</span></div>`).join('')}
          <h4 class="cp-h4"><img class="vp-ic" src="/assets/practice/g-ic-prog.png" alt="">Progress · 练习进度</h4>
          <div class="vp-row c"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${doneN / S.qs.length * 360}deg,#EDE9FE 0)"><span><b>${doneN} / ${S.qs.length}</b>${pct}%</span></div></div></div>
      </aside></div></div>`;
  }

  // ----- Sentence Building (drag or tap the words into the answer box) -----
  const PUNCT = /^[，。？！、；：“”‘’（）…—,.?!;:"'()]$/;
  function afterPlace() {
    const q = S.qs[S.i]; if (S.locked || (S.placed || []).length < q.parts.length) return;
    const built = S.placed.map((bi) => q.bank[bi]); S.picked = built.join(''); S.locked = true; S.ok = built.join('') === q.parts.join('');
    settle(q, built.join(''), q.parts.join('')); paint();
  }
  function placeAt(bi, pos) {
    if (S.locked) return; const q = S.qs[S.i]; S.placed = S.placed || [];
    const at = S.placed.indexOf(bi); if (at >= 0) { S.placed.splice(at, 1); if (pos != null && pos > at) pos -= 1; }
    if (S.placed.length >= q.parts.length) { paint(); return; }
    S.placed.splice(pos == null ? S.placed.length : Math.min(pos, S.placed.length), 0, bi); paint(); afterPlace();
  }
  function sentencePattern(q, done) {
    const segs = String(q.point.pattern || q.point.zh || '').split(/\s*[+＋]\s*/).filter(Boolean); const words = q.parts.filter((p) => !PUNCT.test(p));
    const mapped = done && segs.length === words.length;
    return `<div class="gp-pseq">${segs.map((s, i) => `<div class="gp-seg"><small>${esc(s)}</small><b>${mapped ? esc(words[i]) : '&nbsp;'}</b></div>`).join('<span class="gp-plus">+</span>')}</div>`;
  }
  function quizBuilding(q) {
    const done = S.locked; const last = isEnd(); const placed = S.placed || []; const P = q.point;
    const L = S.ctx.lessons.find((l) => l.id === S.lessonId) || {}; const pct = Math.round((S.i + (done ? 1 : 0)) / S.qs.length * 100);
    const ans = placed.map((bi, pos) => { const w = q.bank[bi]; const st = done ? (w === q.parts[pos] ? 'ok' : 'bad') : '';
      return `<div class="gp-at ${st}" ${done ? '' : 'draggable="true"'} data-gp="atile" data-pos="${pos}">${esc(w)}${done ? `<i class="vp-ick ${st === 'bad' ? 'x' : ''}">${st === 'bad' ? '✕' : '✓'}</i>` : ''}</div>`; }).join('');
    const bank = q.bank.map((w, bi) => { const used = placed.includes(bi);
      return `<div class="gp-bt ${used ? 'used' : ''}" ${used || done ? '' : 'draggable="true"'} data-gp="${used || done ? 'none' : 'btile'}" data-k="${bi}"><span>⠿</span>${esc(w)}</div>`; }).join('');
    const fb = done ? `<div class="gp-bfb ${S.ok ? 'ok' : 'bad'}">${S.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<div class="gp-fbt"><b><i class="vp-fbi">${S.ok ? '✓' : '✕'}</i> ${S.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(q.ex.zh)}</span></b>${S.endAt === S.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div>
      <button type="button" class="vp-next" data-gp="next">${last ? 'See results' : 'Next question'} →</button>` : '';
    const doneN = S.i + (done ? 1 : 0);
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / Practice / <a data-gp="hub">Grammar</a> / Sentence Building</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Sentence Building · 组句练习</h1></div>
      <div class="vp-bar3"><img class="vp-ic" src="/assets/practice/g-ic-doc.png" alt=""><span class="vp-bq3">Question ${S.i + 1} of ${S.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ +${S.xp} XP</span>${pyBoxG()}<button type="button" class="vp-exit sm" data-gp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-gp="exit">⎘ Exit 退出</button></div>
      <div class="vp-grid q"><div>
        <div class="gp-card"><div class="gp-ask"><img class="gp-mas" src="/assets/practice/g-mas2.png" alt=""><div><h2 class="gp-h">Arrange the words to form a correct sentence · 排列词语组成句子</h2>
          <div class="gp-tr left"><span data-gp="say" role="button" tabindex="0" aria-label="Play audio">${esc(q.ex.tr || 'Listen to the sentence 听句子')}</span></div></div></div>
          <div class="gp-area ${done ? (S.ok ? 'ok' : 'bad') : ''}" data-gp="area">${ans}${Array.from({ length: Math.max(0, q.parts.length - placed.length) }, () => '<div class="gp-slot"></div>').join('')}</div>
          <div class="gp-bank"><div class="gp-bhead"><b><img class="vp-ic" src="/assets/practice/g-ic-layers.png" alt="">Word Bank · 词语库</b>
            <span><button type="button" class="gp-tool" data-gp="bundo" ${done || !placed.length ? 'disabled' : ''}>↶ Undo 撤销</button><button type="button" class="gp-tool" data-gp="bclear" ${done || !placed.length ? 'disabled' : ''}>🗑 Clear 清空</button></span></div>
            <div class="gp-btiles">${bank}</div></div>
          <div class="gp-bfoot">${fb}</div></div>
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-gp="prev" ${S.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-net.png" alt="">Sentence pattern · 句型结构</h3>${sentencePattern(q, done)}<img class="gp-pag" src="/assets/practice/g-pagoda.png" alt="">
          <small class="vp-src">${esc(P.nameEn)}</small></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-prog.png" alt="">Progress · 学习进度</h3><div class="vp-row"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${doneN / S.qs.length * 360}deg,#EDE9FE 0)"><span><b>${doneN}/${S.qs.length}</b></span></div>
          <div class="gp-pp"><b>${pct}%</b><div class="vp-mbar"><i style="width:${pct}%"></i></div></div></div></div>
      </aside></div></div>`;
  }

  // ----- Error Correction (remove the extra word / reorder the words, then check) -----
  const sameSeq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  function editOf(q) { if (!S.edit) { S.edit = q.wrong.slice(); S.hist = []; } return S.edit; }
  function pushHist() { S.hist = S.hist || []; S.hist.push(S.edit.slice()); }
  function checkError() {
    const q = S.qs[S.i]; if (S.locked) return; const cur = editOf(q);
    S.picked = cur.join(''); S.locked = true; S.ok = sameSeq(cur, q.parts); settle(q, cur.join(''), q.parts.join('')); paint();
  }
  function moveTile(from, to) { const q = S.qs[S.i]; if (S.locked) return; editOf(q); if (from === to || from == null) return; pushHist(); const [w] = S.edit.splice(from, 1); S.edit.splice(to == null ? S.edit.length : (to > from ? to - 1 : to), 0, w); paint(); }
  function explainError(q) {
    return q.errType === 'extra' ? `Remove ${q.extra}: it does not belong in this sentence. The correct sentence is ${q.ex.zh}`
      : `Word order: ${q.b}${q.a} → ${q.a}${q.b}. The correct sentence is ${q.ex.zh}`;
  }
  function quizError(q) {
    const done = S.locked; const last = isEnd(); const cur = editOf(q); const P = q.point; const L = S.ctx.lessons.find((l) => l.id === S.lessonId) || {};
    const pct = Math.round((S.i + (done ? 1 : 0)) / S.qs.length * 100); const show = done || S.hinted;
    const top = q.wrong.map((w, k) => (show && q.badIdx.includes(k) ? `<span class="gp-bad">${esc(w)}</span>` : esc(w))).join('');
    const tiles = cur.map((w, pos) => `<div class="gp-et ${done ? (S.ok ? 'ok' : 'bad') : ''}" ${done ? '' : 'draggable="true"'} data-gp="etile" data-pos="${pos}">${esc(w)}${done ? '' : `<i class="gp-x" data-gp="edel" data-pos="${pos}" title="Remove" aria-label="Remove">×</i>`}</div>`).join('');
    const fb = done ? `<div class="gp-efb ${S.ok ? 'ok' : 'bad'}">${S.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<b><i class="vp-fbi">${S.ok ? '✓' : '✕'}</i> ${S.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(q.ex.zh)}</span></b></div>
      <div class="gp-einfo">ⓘ ${esc(explainError(q))}${S.endAt === S.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div>
      <button type="button" class="gp-enext" data-gp="next">${last ? 'See results' : 'Next question'} →</button>`
      : `<button type="button" class="gp-echeck" data-gp="echeck">✔ Check sentence</button>`;
    const rule = q.rule ? `${esc(q.rule.hanzi)} <small>(${esc(q.rule.py)}) · ${esc(q.rule.m)}</small>` : esc(P.nameEn);
    const doneN = S.i + (done ? 1 : 0);
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / Practice / <a data-gp="hub">Grammar</a> / Error Correction</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Error Correction · 病句修改</h1></div>
      <div class="vp-bar3"><img class="vp-ic" src="/assets/practice/g-ic-doc.png" alt=""><span class="vp-bq3">${S.i + 1} of ${S.qs.length}</span><b class="vp-pct">${pct}%</b><div class="vp-prog"><i style="width:${pct}%"></i></div>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ XP +${S.xp}</span>${pyBoxG()}<button type="button" class="vp-exit sm" data-gp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-gp="exit">⎘ Exit</button></div>
      <div class="vp-grid q"><div>
        <div class="gp-card"><div class="gp-ask err"><img class="gp-mas" src="/assets/practice/g-mas3.png" alt=""><div class="gp-ebox"><div class="cp-bubble">Find and correct the grammar mistake · 找出并改正语法错误</div>
          <div class="gp-wrong" data-gp="say">${top}</div>${q.ex.tr ? `<div class="gp-wtr">${esc(q.ex.tr)}</div>` : ''}</div></div>
          <div class="gp-editbox"><div class="gp-ehead"><b><img class="vp-ic" src="/assets/practice/g-ic-pencil.png" alt="">Edit sentence · 修改句子</b>
            <span><button type="button" class="gp-tool" data-gp="eundo" ${done || !(S.hist || []).length ? 'disabled' : ''}>↶ Undo</button><button type="button" class="gp-tool" data-gp="eclear" ${done ? 'disabled' : ''}>🗑 Clear</button><button type="button" class="gp-tool" data-gp="ehint" ${done || S.hinted ? 'disabled' : ''}>💡 Hint</button></span></div>
            <div class="gp-edit ${done ? (S.ok ? 'ok' : 'bad') : ''}" data-gp="earea">${tiles || '<span class="gp-hint">Nothing left. Press Clear to start again. 请点击清空重来。</span>'}</div>
            ${done ? '' : '<div class="gp-ehelp">Tap × to remove a word, drag the words to reorder them. 点 × 删除词语，拖动词语调整顺序。</div>'}</div>
          <div class="gp-efoot">${fb}</div></div>
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-gp="prev" ${S.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-book.png" alt="">Grammar Rule · 语法规则</h3><div class="gp-rule">${rule}</div>
          <div class="gp-rl"><span>Pattern · 句型</span></div><div class="gp-pat">${esc(P.pattern || P.zh)}</div>
          <div class="gp-rl"><span>Example · 例句</span></div><div class="gp-expl2 cp-hz">${esc(q.otherEx)}</div>
          <div class="vp-row gp-eprog"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${doneN / S.qs.length * 360}deg,#EDE9FE 0)"><span><b>${doneN} / ${S.qs.length}</b></span></div><div><b>Progress · 学习进度</b><br><span class="gp-pill">${doneN} of ${S.qs.length}</span> <span class="gp-pill">${pct}%</span></div></div></div>
      </aside></div></div>`;
  }

  // ----- Sentence Translation (type the Chinese sentence or build it from word tiles) -----
  const stripP = (s) => String(s || '').replace(/[\s，。？！、；：“”‘’（）…—,.?!;:"'()]/g, '');
  function checkTranslate() {
    const q = S.qs[S.i]; if (S.locked) return; const text = S.tmode === 'tiles' ? (S.tiles || []).map((bi) => q.bank[bi]).join('') : (S.text || '');
    if (!stripP(text)) { if (App.showToast) App.showToast(loc('Write your translation first. 请先写出翻译')); return; }
    S.picked = text; S.locked = true; S.ok = stripP(text) === stripP(q.zh); settle(q, text, q.zh); paint();
  }
  const curText = (q) => (S.tmode === 'tiles' ? (S.tiles || []).map((bi) => q.bank[bi]).join('') : (S.text || ''));
  function quizTranslate(q) {
    const done = S.locked; const last = isEnd(); const P = q.point; const L = S.ctx.lessons.find((l) => l.id === S.lessonId) || {};
    const pct = Math.round((S.i + (done ? 1 : 0)) / S.qs.length * 100); const tiles = q.bank && q.bank.length; const mode = tiles ? (S.tmode || 'type') : 'type';
    const text = curText(q); const used = new Set(S.tiles || []);
    const bank = (q.bank || []).map((w, bi) => `<button type="button" class="gp-tt ${mode === 'tiles' && used.has(bi) ? 'used' : ''}" data-gp="ttile" data-k="${bi}" ${done ? 'disabled' : ''}>${esc(w)}</button>`).join('');
    const fb = done ? `<div class="gp-tfb ${S.ok ? 'ok' : 'bad'}">${S.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-tfbt"><b><i class="vp-fbi">${S.ok ? '✓' : '✕'}</i> ${S.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(q.zh)}</span></b>
        <div>${pyOn() && q.py ? `${esc(q.py)} · ` : ''}${P ? esc(`${P.nameEn}`) : esc(q.tr)}</div>${S.endAt === S.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div>
      <button type="button" class="gp-enext" data-gp="next">${last ? 'See results' : 'Next question'} →</button>`
      : `<button type="button" class="gp-echeck" data-gp="tcheck">✔ Check translation</button>`;
    const mastered = modeDone('translate'); const total = sents('translate').length;
    const focus = P ? `<div class="gp-pat">${esc(P.pattern || P.zh)}</div>${q.otherEx ? `<div class="gp-expl2 cp-hz"><small>例:</small> ${esc(q.otherEx)}</div>` : ''}` : `<div class="gp-pat">${esc(q.py || q.zh)}</div>`;
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / Practice / <a data-gp="hub">Grammar</a> / Sentence Translation</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Sentence Translation · 句子翻译</h1><p>Translate the sentence into Chinese. 把句子翻译成中文。</p></div>
      <div class="vp-bar3"><span class="vp-bq3">Question ${S.i + 1} of ${S.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span><span class="vp-xp">🔥 XP +${S.xp}</span>${hearts()}${pyBoxG()}<button type="button" class="vp-exit sm" data-gp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-gp="exit">⎘ Exit 退出</button></div>
      <div class="vp-grid q"><div>
        <div class="gp-card"><div class="gp-ask"><img class="gp-mas" src="/assets/practice/g-mas4.png" alt=""><div class="gp-tbub" data-gp="say" role="button" tabindex="0"><span class="gp-spk">🔊</span>${esc(q.tr)}</div></div>
          <div class="gp-yhead"><h2 class="gp-h">Your translation · 你的翻译</h2>${tiles ? `<div class="gp-seg2"><button type="button" class="${mode === 'type' ? 'on' : ''}" data-gp="tmode" data-m="type" ${done ? 'disabled' : ''}>⌨ Type 输入</button><button type="button" class="${mode === 'tiles' ? 'on' : ''}" data-gp="tmode" data-m="tiles" ${done ? 'disabled' : ''}>▦ Word tiles 词语拼接</button></div>` : ''}</div>
          <input id="gp-in" class="gp-input ${done ? (S.ok ? 'ok' : 'bad') : ''}" value="${esc(text)}" placeholder="Type the Chinese sentence here 在这里输入中文" ${done || mode === 'tiles' ? 'readonly' : ''} autocomplete="off" autocapitalize="off" spellcheck="false">
          ${tiles ? `<div class="gp-trow"><div class="gp-tts">${bank}</div><button type="button" class="gp-key" data-gp="tback" aria-label="Backspace" ${done ? 'disabled' : ''}>⌫</button><button type="button" class="gp-key" data-gp="tfocus" aria-label="Keyboard" ${done || mode === 'tiles' ? 'disabled' : ''}>⌨</button></div>` : ''}
          <div class="gp-efoot">${fb}</div></div>
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-gp="prev" ${S.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-book.png" alt="">Grammar focus · 语法重点</h3>${focus}
          <h4 class="cp-h4"><img class="vp-ic" src="/assets/practice/g-ic-bars.png" alt="">Mastery · 掌握进度</h4>
          <div class="vp-row c"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${(total ? mastered / total : 0) * 360}deg,#EDE9FE 0)"><span><b>${mastered} / ${total}</b>mastered</span></div></div></div>
      </aside></div></div>`;
  }

  // ----- Grammar Choice (choose the grammar word that completes the sentence) -----
  function quizChoice(q) {
    const done = S.locked; const last = isEnd(); const P = q.point; const L = S.ctx.lessons.find((l) => l.id === S.lessonId) || {};
    const pct = Math.round((S.i + (done ? 1 : 0)) / S.qs.length * 100);
    const sent = q.tokens.map((t, k) => (k === q.blank ? (done ? `<em class="gp-cw ${S.ok ? 'ok' : 'bad'}">${esc(q.word)}</em>` : '<span class="gp-gap">＿＿＿</span>') : esc(t.t)) + esc(t.after)).join('');
    const opts = q.options.map((o, k) => { const right = done && k === q.answer; const wrong = done && k === S.picked && k !== q.answer;
      return `<button type="button" class="gp-opt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-gp="pick" data-k="${k}" ${done ? 'disabled' : ''}><b>${LET[k]}</b><span>${esc(o)}</span>${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const fb = done ? `<div class="gp-cfb ${S.ok ? 'ok' : 'bad'}">${S.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-cft"><b><i class="vp-fbi">${S.ok ? '✓' : '✕'}</i> ${S.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(q.ex.zh)}</span></b>
        <div><span class="gp-pill">Explanation 解析</span> <span class="cp-hz">${esc(q.word)}</span> · ${esc(P.nameEn)}${pyOn() && q.ex.py ? ` · ${esc(q.ex.py)}` : ''}</div>${S.endAt === S.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div>
      <div class="cp-center"><button type="button" class="vp-next wide" data-gp="next">${last ? 'See results' : 'Next question 下一题'} →</button></div>` : '';
    const pat = esc(P.pattern || P.zh); const patHtml = done ? pat.split(esc(q.word)).join(`<em class="gp-hl">${esc(q.word)}</em>`) : pat;
    const other = P.examples.find((x) => x.zh !== q.ex.zh) || q.ex; const doneN = S.i + (done ? 1 : 0);
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / Practice / <a data-gp="hub">Grammar</a> / Grammar Choice</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Grammar Choice · 语法选择</h1><p>Choose the correct word to complete the sentence. 选择正确的词语完成句子。</p></div>
      <div class="vp-bar3"><img class="vp-ic" src="/assets/practice/g-ic-doc.png" alt=""><span class="vp-bq3">Question ${S.i + 1} of ${S.qs.length}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ +${S.xp}XP</span>${pyBoxG()}<button type="button" class="vp-exit sm" data-gp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-gp="exit">⎘ Exit 退出</button></div>
      <div class="vp-grid q"><div>
        <div class="gp-card"><h2 class="gp-h">Choose the correct grammar structure · 选择正确的语法结构</h2>
          <div class="gp-cscene"><img class="gp-cmas" src="/assets/practice/g-mas5.png" alt=""><img class="gp-csr" src="/assets/practice/g-scene-r.png" alt="">
            <div class="gp-cbox"><div class="gp-cs"><button type="button" class="gp-spk2" data-gp="say" aria-label="Play audio">🔊</button><span class="gp-csent">${sent}</span></div>${q.ex.tr ? `<div class="gp-ctr">${esc(q.ex.tr)}</div>` : ''}</div></div>
          <div class="gp-opts c">${opts}</div>${fb}</div>
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-gp="prev" ${S.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-book.png" alt="">Grammar rule · 语法规则</h3><div class="gp-pat l">${patHtml}</div>
          <div class="gp-rl"><span>Example 例句</span></div><div class="gp-egbox"><button type="button" class="gp-spk2 sm" data-gp="say2" data-t="${esc(other.zh)}" aria-label="Play audio">🔊</button><div><span class="cp-hz">${esc(other.zh)}</span>${other.tr ? `<small>${esc(other.tr)}</small>` : ''}</div></div>
          <h4 class="cp-h4"><img class="vp-ic" src="/assets/practice/g-ic-bars.png" alt="">Your progress · 学习进度</h4><div class="gp-pn2"><b>${doneN} / ${S.qs.length}</b></div><div class="vp-mbar"><i style="width:${pct}%"></i></div></div>
      </aside></div></div>`;
  }

  // ----- Dialogue Completion (choose the reply that completes the dialogue) -----
  function quizDialogue(q) {
    const done = S.locked; const last = isEnd(); const L = S.ctx.lessons.find((l) => l.id === S.lessonId) || {};
    const pct = Math.round((S.i + (done ? 1 : 0)) / S.qs.length * 100); const doneN = S.i + (done ? 1 : 0); const py = pyOn();
    const opts = q.options.map((o, k) => { const right = done && k === q.answer; const wrong = done && k === S.picked && k !== q.answer;
      return `<button type="button" class="gp-dopt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-gp="pick" data-k="${k}" ${done ? 'disabled' : ''}><b>${LET[k]}</b><span><i class="cp-hz">${esc(o)}</i>${py && q.optPy[k] ? `<small>${esc(q.optPy[k])}</small>` : ''}</span>${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const fb = done ? `<div class="gp-cfb ${S.ok ? 'ok' : 'bad'}">${S.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-cft"><b><i class="vp-fbi">${S.ok ? '✓' : '✕'}</i> ${S.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(q.ans.hanzi)}</span></b><div>${q.ans.en ? esc(q.ans.en) : ''}${S.endAt === S.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div>
      <button type="button" class="vp-next" data-gp="next">${last ? 'See results' : 'Next question 下一题'} →</button></div>` : '';
    const img = q.conv.image ? `/assets/${q.conv.image}` : '';
    const tip = done ? `<div class="gp-tip"><span class="cp-hz">${esc(q.prompt.hanzi)}</span> → <span class="cp-hz">${esc(q.ans.hanzi)}</span></div>${py && q.ans.pinyin ? `<small>${esc(q.prompt.pinyin || '')} → ${esc(q.ans.pinyin)}</small>` : ''}` : '<div class="cp-ph">Answer the question to see the tip. 答题后显示对话技巧。</div>';
    const av = (n) => `<img class="gp-av" src="/assets/practice/g-av${n}.png" alt="">`;
    const a1 = q.side === 0 ? 1 : 2; const a2 = q.side === 0 ? 2 : 1;
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / Practice / <a data-gp="hub">Grammar</a> / Dialogue Completion</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Dialogue Completion · 对话补全</h1></div>
      <div class="vp-bar3"><span class="vp-bq3 pill">${S.i + 1}/${S.qs.length}</span><b class="vp-pct">${pct}%</b><div class="vp-prog"><i style="width:${pct}%"></i></div>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ XP +${S.xp}</span>${pyBoxG()}<button type="button" class="vp-exit sm" data-gp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-gp="exit">⎘ Exit 退出</button></div>
      <div class="vp-grid q"><div>
        <div class="gp-card"><h2 class="gp-h2"><img class="vp-ic" src="/assets/practice/g-ic-chat.png" alt="">Complete the dialogue · 补全对话</h2>
          <div class="gp-dlg"><div class="gp-trow2">${av(a1)}<div class="gp-bub l"><div><div class="gp-bz">${esc(q.prompt.hanzi)}</div>${py && q.prompt.pinyin ? `<small>${esc(q.prompt.pinyin)}</small>` : ''}${q.prompt.en ? `<div class="gp-bt2">${esc(q.prompt.en)}</div>` : ''}</div>
              <button type="button" class="gp-spk2 sm" data-gp="say2" data-t="${esc(q.prompt.hanzi)}" aria-label="Play audio">🔊</button></div></div>
            <div class="gp-trow2 r"><div class="gp-bub r ${done ? (S.ok ? 'ok' : 'bad') : ''}"><div class="gp-bz">${done ? esc(q.ans.hanzi) : '<span class="gp-gap long">＿＿＿＿＿</span>'}</div></div>${av(a2)}</div></div>
          <div class="gp-dopts">${opts}</div>${fb}</div>
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-gp="prev" ${S.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-bulb.png" alt="">Conversation tip · 对话技巧</h3>${tip}</div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-book.png" alt="">Dialogue context · 对话情境</h3>${img ? `<img class="gp-ctx" src="${esc(img)}" alt="">` : ''}<div class="gp-where"><img class="vp-ic" src="/assets/practice/g-ic-pin.png" alt=""><b>${esc(q.conv.topic || '')}</b></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-bars.png" alt="">Progress · 学习进度 <span class="fm-pn">${doneN}/${S.qs.length}</span></h3><div class="vp-mbar"><i style="width:${pct}%"></i></div></div>
      </aside></div></div>`;
  }

  function result() {
    const n = S.results.length; const ok = S.results.filter((r) => r.ok).length; const r = n ? ok / n : 0; const out = S.endAt >= 0;
    const wrong = [...new Set(S.results.filter((x) => !x.ok).map((x) => x.q.key))]; const cleared = [...new Set(S.cleared)];
    const rows = wrong.map((k) => `<div class="vp-wrow"><b class="gp-zh">${esc(k)}</b><button type="button" class="vp-wp" data-gp="say2" data-t="${esc(k)}">▶</button></div>`).join('');
    return `<div class="vp"><div class="vp-card vp-sum">${mascot(out ? 'too_hard' : r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard', 140)}
      <h2>${ok} / ${n} correct 答对</h2><p>${Math.round(r * 100)}% · ${S.xp} XP</p>${out ? '<p class="vp-outmsg">💔 Out of hearts! 爱心用完了。XP was reset to 0 — start a new attempt to earn XP again. 经验已归零，重新开始练习可再次获得经验。</p>' : ''}
      ${cleared.length ? `<p class="vp-clear">🎉 Cleared from your mistakes 已移出错题: ${cleared.length}</p>` : ''}${S.review ? `<p class="vp-small">${wrongKeys().length} sentence(s) still to review. 还有 ${wrongKeys().length} 个句子待复习。</p>` : ''}
      ${wrong.length ? `<h3>Review your mistakes 错题回顾</h3><div class="vp-wlist">${rows}</div>` : '<p>🌟 Perfect round! 全部答对！</p>'}
      <div class="vp-lbtns">${wrong.length ? `<button type="button" class="vp-btn main" data-gp="redo" data-w="${esc(wrong.join('|'))}">▶ Practise mistakes 练习错题</button>` : ''}
        <button type="button" class="vp-btn ${out ? 'main' : ''}" data-gp="again">↻ ${out ? 'Start again 重新开始' : 'Try again'}</button><button type="button" class="vp-btn" data-gp="hub">‹ Back to modes</button></div></div></div>`;
  }

  const quizOf = () => { const q = S.qs[S.i]; return q.mode === 'building' ? quizBuilding(q) : q.mode === 'error' ? quizError(q) : q.mode === 'translate' ? quizTranslate(q) : q.mode === 'choice' ? quizChoice(q) : q.mode === 'dialogue' ? quizDialogue(q) : quiz(); };
  function explainHook() {
    const q = S.qs[S.i]; if (App.practiceRelated) App.practiceRelated.mark(S.host, S.view === 'quiz' ? q : null); if (S.view !== 'quiz' || !S.locked || !q || !App.practiceExplain) return; const P = q.point; const ex = q.ex || {};
    const extra = P ? `<b>${esc(P.nameEn || P.name || '')}</b>${P.pattern ? `<br>Pattern 句型: <b>${esc(P.pattern)}</b>` : ''}${P.explanation ? `<br>${esc(P.explanation)}` : ''}` : '';
    App.practiceExplain.attach(S.host, { text: ex.zh || q.zh, py: ex.py || q.py, tr: ex.tr || q.tr, showPy: pyOn(), extra, focus: q.word });
  }
  function paint() {
    if (!S.host) return;
    S.host.innerHTML = loc(S.view === 'quiz' ? quizOf() : S.view === 'result' ? result() : hub());
    explainHook();
    if (S.view === 'quiz' && S.qs[S.i].mode === 'translate' && !S.locked && (S.tmode || 'type') === 'type') { try { const el = document.getElementById('gp-in'); if (el && el.focus) { el.focus(); const n = (el.value || '').length; if (el.setSelectionRange) el.setSelectionRange(n, n); } } catch (e) { /* focus is a convenience */ } }
  }

  // ---------- events ----------
  function onClick(e) {
    if (!S.host.querySelector('.vp')) return;
    const el = e.target.closest('[data-gp]'); if (!el || el.disabled || (el.classList && el.classList.contains('dis'))) return;
    switch (el.dataset.gp) {
      case 'start': start(null, false, el.dataset.mode || 'fill'); break;
      case 'again': start(null, false, S.mode); break;
      case 'review': start(wrongKeys(), true, 'fill'); break;
      case 'redo': start(el.dataset.w.split('|'), false, S.mode); break;
      case 'ttile': { const q = S.qs[S.i]; const bi = Number(el.dataset.k); if (S.locked) break; if ((S.tmode || 'type') === 'tiles') { S.tiles = S.tiles || []; if (S.tiles.includes(bi)) S.tiles.splice(S.tiles.indexOf(bi), 1); else S.tiles.push(bi); } else S.text = (S.text || '') + q.bank[bi]; paint(); break; }
      case 'tback': if (!S.locked) { if ((S.tmode || 'type') === 'tiles') (S.tiles || []).pop(); else S.text = Array.from(S.text || '').slice(0, -1).join(''); paint(); } break;
      case 'tmode': if (!S.locked) { S.tmode = el.dataset.m; paint(); } break;
      case 'tfocus': try { const e2 = document.getElementById('gp-in'); if (e2 && e2.focus) e2.focus(); } catch (err) { /* optional */ } break;
      case 'tcheck': checkTranslate(); break;
      case 'edel': if (!S.locked) { editOf(S.qs[S.i]); pushHist(); S.edit.splice(Number(el.dataset.pos), 1); paint(); } break;
      case 'eundo': if (!S.locked && S.hist && S.hist.length) { S.edit = S.hist.pop(); paint(); } break;
      case 'eclear': if (!S.locked) { S.edit = S.qs[S.i].wrong.slice(); S.hist = []; paint(); } break;
      case 'ehint': S.hinted = true; paint(); break;
      case 'echeck': checkError(); break;
      case 'btile': placeAt(Number(el.dataset.k)); break;
      case 'atile': if (!S.locked) { S.placed.splice(Number(el.dataset.pos), 1); paint(); } break;
      case 'bundo': if (!S.locked && S.placed && S.placed.length) { S.placed.pop(); paint(); } break;
      case 'bclear': if (!S.locked) { S.placed = []; paint(); } break;
      case 'hub': S.view = 'hub'; paint(); break;
      case 'overview': S.ctx.onOverview(); break;
      case 'all': S.ctx.onAll(); break;
      case 'exit': exitAsk(() => { S.view = 'hub'; paint(); }); break;
      case 'pick': answer(Number(el.dataset.k)); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'say': try { App.playAudio(S.qs[S.i].ex.zh, 'zh-CN', 0.9); } catch (err) { /* audio optional */ } break;
      case 'say2': try { App.playAudio(el.dataset.t, 'zh-CN', 0.9); } catch (err) { /* audio optional */ } break;
      case 'detail': S.modal = el.dataset.id; paint(); break;
      case 'mclose': S.modal = null; paint(); break;
      case 'sfx': LS.set('vp_sfx', !sfxOn()); if (sfxOn() && App.practiceSfx) App.practiceSfx.play(true); paint(); break;
      case 'pytoggle': { e.preventDefault(); const pm = el.dataset.mode || pyMode(); setPyFor(pm, !pyOnFor(pm)); paint(); break; }
      default: break;
    }
  }
  function onKey(e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !S.host.querySelector('.vp')) return;
    const el = e.target.closest && e.target.closest('.gp-mode'); if (!el || el.classList.contains('dis')) return; e.preventDefault(); start(null, false, el.dataset.mode || 'fill');
  }
  function onChange(e) {
    const t = e.target.dataset && e.target.dataset.gpSel; if (!t || !S.host.querySelector('.vp')) return;
    if (t === 'level') { S.level = e.target.value; const l = S.ctx.lessons.find((x) => x.level === S.level); if (l) S.ctx.onLesson(l.id); } else S.ctx.onLesson(e.target.value);
  }

  // Pause & continue: the set is auto-saved while it is open (practice-resume.js). Opening an exercise that has an unfinished set asks Continue / Start over.
  const resumeTag = (m) => `gp|${S.lessonId}|${m}`;
  // Exit button: "Leave this session?" (Save & Exit / Exit Without Saving / Keep Learning).
  function exitAsk(leave) {
    const P = App.practiceResume; const answered = S.i + (S.locked ? 1 : 0);
    if (!P || !answered) { if (!P && !window.confirm('Leave this practice? 要离开练习吗？')) return; leave(); return; } // nothing answered yet: nothing to save
    const L0 = ((S.ctx && S.ctx.lessons) || []).find((l) => l.id === S.lessonId) || {}; const tag = resumeTag(S.mode);
    P.confirmExit({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Grammar 语法', mode: S.mode, n: S.i + 1, total: S.qs.length, answered },
      { onSave: () => { P.save(tag, S, []); leave(); }, onDiscard: () => { leave(); P.clear(tag); } });
  }
  function resumeHook() {
    if (App.practiceLayout) App.practiceLayout.mobile(S.host);
    const P = App.practiceResume; if (!P || !S.host) return;
    if (S.view === 'quiz') P.save(resumeTag(S.mode), S, []); else if (S.view === 'result') P.clear(resumeTag(S.mode));
  }
  { const _paint = paint; paint = function () { _paint(); try { resumeHook(); } catch (e) { /* optional */ } }; }
  { const _start = start; start = function () {
    const a = arguments; const P = App.practiceResume; const mode = (a[2] || 'fill'); const r = P && !a[1] && mode ? P.load(resumeTag(mode)) : null;
    if (!r) return _start.apply(null, a);
    const L0 = ((S.ctx && S.ctx.lessons) || []).find((l) => l.id === S.lessonId) || {};
    P.ask({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Grammar 语法', mode, answered: r.answered, total: r.data.qs.length, at: r.at },
      { onContinue: async () => { const d = r.data; Object.assign(S, d, { view: 'quiz', modal: null }); if (S.locked) next(); else paint(); }, onRestart: () => { P.clear(resumeTag(mode)); _start.apply(null, a); } });
  }; }
  App.grammarPractice = {
    mount(host, ctx) {
      S.host = host; S.ctx = ctx;
      if (App.practiceRelated && ctx.lesson && !ctx.loading) App.practiceRelated.prefetch(ctx);
      if (!host._gp) {
        host._gp = true; host.addEventListener('click', onClick);
        host.addEventListener('input', (e) => { if (e.target && e.target.id === 'gp-in' && !S.locked) S.text = e.target.value; });
        host.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.id === 'gp-in') { e.preventDefault(); S.text = e.target.value; checkTranslate(); } }); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey);
        // drag words from the bank into the answer box, or reorder them inside it (tapping works too)
        host.addEventListener('dragstart', (e) => { const t = e.target.closest && e.target.closest('[data-gp="btile"],[data-gp="atile"],[data-gp="etile"]'); if (!t) return; S.drag = t.dataset.gp === 'btile' ? { from: 'bank', k: Number(t.dataset.k) } : t.dataset.gp === 'etile' ? { from: 'edit', pos: Number(t.dataset.pos) } : { from: 'ans', pos: Number(t.dataset.pos) }; if (e.dataTransfer) { e.dataTransfer.setData('text/plain', 'w'); e.dataTransfer.effectAllowed = 'move'; } });
        host.addEventListener('dragover', (e) => { if (S.drag && e.target.closest && e.target.closest('[data-gp="area"],[data-gp="earea"]')) e.preventDefault(); });
        host.addEventListener('drop', (e) => {
          if (S.drag && S.drag.from === 'edit') { const ea = e.target.closest && e.target.closest('[data-gp="earea"]'); if (!ea) return; e.preventDefault(); const ov = e.target.closest('[data-gp="etile"]'); const d0 = S.drag; S.drag = null; moveTile(d0.pos, ov ? Number(ov.dataset.pos) : null); return; }
          const area = e.target.closest && e.target.closest('[data-gp="area"]'); if (!area || !S.drag) return; e.preventDefault();
          const over = e.target.closest('[data-gp="atile"]'); const pos = over ? Number(over.dataset.pos) : null; const d = S.drag; S.drag = null;
          if (d.from === 'bank') placeAt(d.k, pos); else if (S.placed && S.placed[d.pos] != null) placeAt(S.placed[d.pos], pos == null ? S.placed.length : pos);
        });
      }
      if (S.lessonId !== ctx.lessonId) { S.lessonId = ctx.lessonId; S.view = 'hub'; S.level = null; S.modal = null; }
      paint();
    },
  };

  const CSS = `
  .gp-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  .gp-mode{position:relative;overflow:hidden;border-radius:20px;padding:14px;cursor:pointer;color:#2D1B4E;box-shadow:0 4px 16px rgba(124,58,237,.12);display:flex;flex-direction:column;gap:2px;background:var(--bg) center 0/100% auto no-repeat,#F5EEFF}
  .gp-mode>*{position:relative}.gp-mode:hover:not(.dis){transform:translateY(-3px)}.gp-mode.dis{cursor:default;filter:saturate(.7);opacity:.85}.gp-desc{font-size:12.5px;color:#4C3A75;min-height:34px;margin-bottom:4px}.gp-prev{width:100%;aspect-ratio:316/100}
  .gp-pts{display:grid;gap:10px}.gp-pt{display:flex;align-items:center;gap:10px}.gp-pn{width:36px;height:36px;border-radius:12px;background:#EDE5FF;color:#5B21B6;font-weight:800;display:grid;place-items:center;flex:none}.gp-pt>div{flex:1;display:flex;flex-direction:column;font-size:14.5px}.gp-pt small{color:#6B5B8E}.gp-pt a{color:#6D28D9;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}
  .gp-review{width:100%;border-color:#7C3AED;color:#5B21B6;font-weight:800}
  .gp-mbox{max-width:560px;text-align:left}.gp-pat{background:#EDE9FE;border-radius:14px;padding:10px 14px;font-size:20px;font-weight:800;color:#2D1B4E;text-align:center}.gp-expl{color:#4C3A75;font-size:14.5px;line-height:1.5}.gp-exs{display:grid;gap:8px;max-height:260px;overflow:auto;margin:8px 0}.gp-ex{background:#FAF5FF;border-radius:12px;padding:8px 12px;display:flex;flex-direction:column}.gp-ex b{font-family:var(--font-chinese,inherit);font-size:20px}.gp-ex small,.gp-ex span{color:#6B5B8E;font-size:13px}
  .gp-card{position:relative;overflow:hidden;border-radius:26px;background:linear-gradient(180deg,#F0E6FF,#F8F2FF);padding:12px 22px 0;box-shadow:0 4px 16px rgba(124,58,237,.10)}.gp-card>*{position:relative}
  .gp-bl{position:absolute!important;left:0;bottom:28%;height:150px;width:auto;opacity:.9;pointer-events:none}.gp-bk{position:absolute!important;right:6px;top:46%;height:86px;width:auto;pointer-events:none;opacity:.95}
  .gp-ask{display:flex;align-items:center;gap:8px}.gp-mas{height:124px;width:auto;margin-left:-8px;-webkit-mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent)}
  .gp-sent{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin:10px 0 6px}.gp-tok{min-width:96px;padding:16px 20px;border-radius:18px;background:#FFF8EE;border:2px solid #FBE9D2;font-family:var(--font-chinese,inherit);font-size:48px;font-weight:700;color:#2D1B4E;text-align:center;box-shadow:0 5px 12px rgba(180,120,80,.14)}
  .gp-tok.blank{background:#EEE6FF;border-color:#C4B5FD;min-width:150px}.gp-tok.blank span{display:inline-block;min-width:92px;border-bottom:4px solid #2D1B4E;color:#2D1B4E;line-height:1.1}.gp-tok.blank.ok span{color:#15803D;border-color:#22C55E}.gp-tok.blank.bad span{color:#B91C1C;border-color:#EF4444}
  .gp-py{text-align:center;font-size:24px;color:#2D1B4E;margin:4px 0 8px;letter-spacing:.5px}.gp-tr{display:flex;justify-content:center;margin:6px 0 12px}
  .gp-tr .vp-snd{display:none}.gp-tr span{display:inline-flex;align-items:center;gap:12px;background:#EDE5FF;border:2px solid #D9CCFA;border-radius:999px;padding:10px 30px;font-size:24px;font-weight:700;color:#4C1D95;cursor:pointer}.gp-tr span::before{content:'🔊';font-size:22px}
  .gp-opts{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:6px 0 10px}@media(max-width:860px){.gp-opts{grid-template-columns:1fr 1fr}}
  .gp-opt{position:relative;display:flex;align-items:center;gap:14px;height:78px;padding:0 16px;border-radius:18px;border:2.5px solid #ECE4FB;background:rgba(255,255,255,.95);cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.10)}.gp-opt b{width:44px;height:44px;border-radius:50%;background:#EDE9FE;color:#6D28D9;display:grid;place-items:center;font-size:19px;flex:none}
  .gp-opt span{font-family:var(--font-chinese,inherit);font-size:38px;font-weight:700;color:#2D1B4E}.gp-opt:hover:not(:disabled){border-color:#A78BFA}.gp-opt.ok{border-color:#7C3AED;background:#F3EBFF}.gp-opt.bad{border-color:#EF4444;background:#FEF2F2}.gp-opt .vp-ick{right:10px;top:50%;transform:translateY(-50%);width:34px;height:34px;background:#22C55E}.gp-opt .vp-ick.x{background:#EF4444}
  .gp-fb{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:6px -22px 0;padding:8px 24px;background:#E3F6E8}.gp-fb.bad{background:#FDEEEE}.gp-fm{height:100px;width:auto;margin:-14px 0 -8px;-webkit-mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent)}
  .gp-fbt{flex:1;min-width:220px;font-size:20px;color:#2D1B4E}.gp-fbt>b{font-size:26px;color:#15803D;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.gp-fb.bad .gp-fbt>b{color:#B91C1C}.gp-fbt small{display:block;font-size:13px;color:#6B5B8E}
  .gp-hl{font-style:normal;background:#FBD5E8;color:#9D174D;border-radius:8px;padding:0 8px}.gp-exh{font-weight:800;margin:12px 0 6px;color:#2D1B4E}.gp-eg{display:flex;align-items:center;gap:8px;margin-bottom:8px}.gp-eg i{width:12px;height:12px;border-radius:50%;background:#C026D3;flex:none}.gp-eg span{flex:1;background:#FFF8EE;border:1.5px solid #FBE9D2;border-radius:12px;padding:8px 14px;font-size:22px}
  .gp-h{margin:0 0 10px;font-size:21px;color:#2D1B4E;border-left:5px solid #F43F8E;padding-left:12px}.gp-tr.left{justify-content:flex-start;margin:0 0 6px}
  .gp-slot{min-width:84px;height:94px;border-radius:18px;border:2.5px dashed #C4B5FD;background:rgba(255,255,255,.55)}
  .gp-area{min-height:150px;display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;border:3px dashed #C4B5FD;border-radius:26px;background:rgba(255,255,255,.7);padding:16px;margin-bottom:12px}.gp-area.ok{border:3px solid #22C55E;background:#EAF8EE}.gp-area.bad{border:3px solid #EF4444;background:#FEF2F2}.gp-hint{color:#8B7BAE;font-size:17px}
  .gp-at{position:relative;min-width:84px;padding:14px 22px;border-radius:18px;background:#fff;border:2.5px solid #C4B5FD;font-family:var(--font-chinese,inherit);font-size:54px;font-weight:700;color:#2D1B4E;text-align:center;cursor:grab;box-shadow:0 4px 10px rgba(124,58,237,.15)}.gp-at.ok{border-color:#22C55E;background:#F0FDF4}.gp-at.bad{border-color:#EF4444;background:#FEF2F2}.gp-at .vp-ick{right:-8px;top:-10px;transform:none;width:30px;height:30px;font-size:16px;background:#22C55E}.gp-at .vp-ick.x{background:#EF4444}
  .gp-bank{background:rgba(255,255,255,.75);border-radius:20px;padding:10px 14px 14px;margin-bottom:10px}.gp-bhead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}.gp-bhead b{display:flex;align-items:center;font-size:20px;color:#2D1B4E}.gp-bhead>span{display:flex;gap:10px}
  .gp-tool{border:1.5px solid #C4B5FD;background:#fff;border-radius:999px;padding:8px 18px;font-size:15px;font-weight:700;color:#5B21B6;cursor:pointer}.gp-tool:disabled{opacity:.45;cursor:default}
  .gp-btiles{display:flex;flex-wrap:wrap;gap:14px;border:2px dashed #D9CCFA;border-radius:16px;padding:14px;min-height:92px}.gp-bt{display:flex;align-items:center;gap:8px;padding:10px 20px 10px 10px;border-radius:14px;background:#fff;border:2px solid #E5DEF7;font-family:var(--font-chinese,inherit);font-size:38px;font-weight:700;color:#2D1B4E;cursor:grab;box-shadow:0 3px 8px rgba(124,58,237,.12)}.gp-bt span{color:#A78BFA;font-size:18px;font-family:inherit}.gp-bt.used{opacity:.3;cursor:default;box-shadow:none}
  .gp-bfoot{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0 -22px;padding:0 22px}.gp-bfb{flex:1;min-width:260px;display:flex;align-items:center;gap:12px;border-radius:18px 0 0 18px;padding:6px 18px;background:#E3F6E8;margin-bottom:12px}.gp-bfb.bad{background:#FDEEEE}.gp-bfoot .vp-next{margin-bottom:12px}
  .gp-pseq{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.gp-seg{display:flex;flex-direction:column;align-items:center;gap:4px;background:#F1ECFF;border-radius:14px;padding:6px 14px;min-width:84px}.gp-seg small{font-size:15px;font-weight:800;color:#4C1D95}.gp-seg b{font-family:var(--font-chinese,inherit);font-size:32px;color:#2D1B4E;min-height:40px}.gp-plus{font-size:22px;font-weight:800;color:#2D1B4E}
  .gp-pag{width:100%;height:auto;border-radius:14px;margin-top:12px}.gp-pp{flex:1}.gp-pp b{font-size:30px;color:#7C3AED;display:block;margin-bottom:6px}
  .gp-ask.err{align-items:flex-end}.gp-ebox{flex:1;min-width:0}.gp-wrong{font-family:var(--font-chinese,inherit);font-size:64px;font-weight:700;color:#2D1B4E;letter-spacing:10px;text-align:center;background:rgba(255,255,255,.75);border-radius:22px;padding:14px 10px 6px;margin-top:10px;cursor:pointer}
  .gp-bad{border:3px solid #EF4444;border-radius:6px;color:#B91C1C;padding:0 4px;margin:0 6px;letter-spacing:0}.gp-wtr{text-align:center;font-size:22px;color:#4C3A75;background:rgba(255,255,255,.75);border-radius:0 0 22px 22px;padding:0 10px 12px;margin-top:-4px}
  .gp-editbox{background:rgba(255,255,255,.75);border-radius:22px;padding:12px 16px 14px;margin:12px 0}.gp-ehead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}.gp-ehead b{display:flex;align-items:center;font-size:20px;color:#2D1B4E}.gp-ehead>span{display:flex;gap:8px;flex-wrap:wrap}
  .gp-edit{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;min-height:100px;align-items:center;border-radius:16px;padding:10px}.gp-edit.ok{background:#EAF8EE}.gp-edit.bad{background:#FEF2F2}
  .gp-et{position:relative;min-width:80px;padding:14px 22px;border-radius:16px;background:#fff;border:2px solid #D9CCFA;font-family:var(--font-chinese,inherit);font-size:44px;font-weight:700;color:#2D1B4E;text-align:center;cursor:grab;box-shadow:0 4px 10px rgba(124,58,237,.14)}.gp-et.ok{border-color:#22C55E}.gp-et.bad{border-color:#EF4444}
  .gp-x{position:absolute;right:-8px;top:-10px;width:26px;height:26px;border-radius:50%;background:#EF4444;color:#fff;font-style:normal;font-family:inherit;font-size:18px;line-height:24px;text-align:center;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.2)}.gp-ehelp{text-align:center;color:#8B7BAE;font-size:14px;margin-top:6px}
  .gp-efoot{padding-bottom:16px;display:grid;gap:10px}.gp-echeck,.gp-enext{height:58px;border:0;border-radius:999px;background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;font-size:21px;font-weight:800;box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer}
  .gp-efb{display:flex;align-items:center;gap:14px;border-radius:16px;padding:6px 18px;background:#E3F6E8;font-size:26px;color:#15803D}.gp-efb.bad{background:#FDEEEE;color:#B91C1C}.gp-efb b{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.gp-einfo{background:#EDE9FE;border-radius:999px;padding:10px 20px;color:#2D1B4E;font-size:17px;text-align:center}.gp-einfo small{color:#6B5B8E}
  .gp-rule{background:linear-gradient(120deg,#FDE7F1,#FFF1F7);border-radius:16px;padding:14px 18px;font-size:30px;font-weight:800;color:#2D1B4E;margin-bottom:12px;font-family:var(--font-chinese,inherit)}.gp-rule small{font-size:22px;font-family:inherit;font-weight:700}
  .gp-rl{margin:10px 0 6px}.gp-rl span{display:inline-block;background:#EDE5FF;border-radius:999px;padding:3px 14px;font-size:14px;font-weight:800;color:#4C1D95}.gp-expl2{background:#fff;border:1.5px solid #E5DEF7;border-radius:14px;padding:10px 16px;font-size:26px}
  .gp-eprog{margin-top:16px;border-top:1px solid #EDE6FB;padding-top:14px}.gp-pill{display:inline-block;background:#EDE5FF;border-radius:999px;padding:2px 12px;font-weight:700;color:#5B21B6;margin-top:4px}
  .gp-tbub{flex:1;display:flex;align-items:center;gap:14px;background:#EADFFF;border:2.5px solid #C4B5FD;border-radius:26px;padding:18px 26px;font-size:36px;font-weight:800;color:#2D1B4E;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.12)}.gp-spk{width:56px;height:56px;border-radius:50%;background:#F5F0FF;display:grid;place-items:center;font-size:26px;flex:none}
  .gp-yhead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:14px 0 8px}.gp-yhead .gp-h{margin:0}.gp-seg2{display:flex;background:#fff;border-radius:999px;padding:4px;box-shadow:0 2px 8px rgba(124,58,237,.12)}.gp-seg2 button{border:0;background:transparent;border-radius:999px;padding:9px 18px;font-size:15px;font-weight:700;color:#4C3A75;cursor:pointer}.gp-seg2 button.on{background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff}
  .gp-input{width:100%;box-sizing:border-box;border:2.5px solid #C4B5FD;border-radius:18px;background:#fff;padding:16px 22px;font-family:var(--font-chinese,inherit);font-size:40px;font-weight:700;color:#2D1B4E;outline:none}.gp-input:focus{border-color:#7C3AED;box-shadow:0 0 0 4px rgba(124,58,237,.15)}.gp-input.ok{border-color:#22C55E;background:#F0FDF4}.gp-input.bad{border-color:#EF4444;background:#FEF2F2}.gp-input::placeholder{font-size:20px;font-weight:500;color:#A79BC4}
  .gp-trow{display:flex;align-items:center;gap:12px;margin:12px 0}.gp-tts{display:flex;gap:10px;flex-wrap:wrap;flex:1}.gp-tt{min-width:64px;padding:10px 18px;border-radius:14px;border:2px solid #E5DEF7;background:#fff;font-family:var(--font-chinese,inherit);font-size:34px;font-weight:700;color:#2D1B4E;cursor:pointer;box-shadow:0 3px 8px rgba(124,58,237,.12)}.gp-tt.used{opacity:.35}.gp-key{width:70px;height:60px;border-radius:14px;border:2px solid #E5DEF7;background:#fff;font-size:26px;cursor:pointer}.gp-key:disabled{opacity:.4}
  .gp-tfb{display:flex;align-items:center;gap:14px;border-radius:16px;padding:6px 18px;background:#E3F6E8;border:1.5px solid #CFE8D6}.gp-tfb.bad{background:#FDEEEE;border-color:#F1CFCF}.gp-tfbt{flex:1;font-size:17px;color:#2D1B4E}.gp-tfbt>b{font-size:26px;color:#15803D;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.gp-tfb.bad .gp-tfbt>b{color:#B91C1C}.gp-tfbt small{display:block;color:#6B5B8E}
  .gp-cscene{position:relative;overflow:hidden;display:flex;align-items:center;gap:14px;border-radius:22px;background:linear-gradient(120deg,#EADFFF,#F6EEFF);min-height:200px;margin-bottom:14px}.gp-cmas{height:208px;width:auto;flex:none;-webkit-mask-image:linear-gradient(to right,#000 85%,transparent);mask-image:linear-gradient(to right,#000 85%,transparent)}
  .gp-csr{position:absolute;right:0;bottom:0;height:100%;width:auto;opacity:.9;-webkit-mask-image:linear-gradient(to right,transparent,#000 40%);mask-image:linear-gradient(to right,transparent,#000 40%);pointer-events:none}.gp-cbox{position:relative;flex:1;text-align:center}
  .gp-cs{display:inline-flex;align-items:center;gap:16px;background:#FFF8EE;border:2px solid #FBE9D2;border-radius:24px;padding:12px 28px 12px 14px;box-shadow:0 6px 16px rgba(180,120,80,.15)}.gp-spk2{width:56px;height:56px;border-radius:50%;border:0;background:#EDE5FF;color:#7C3AED;font-size:24px;cursor:pointer;flex:none}.gp-spk2.sm{width:44px;height:44px;font-size:18px}
  .gp-csent{font-family:var(--font-chinese,inherit);font-size:50px;font-weight:700;color:#2D1B4E;letter-spacing:4px}.gp-gap{display:inline-block;min-width:96px;border-bottom:4px solid #2D1B4E;line-height:.9;color:transparent}.gp-cw{font-style:normal}.gp-cw.ok{color:#15803D}.gp-cw.bad{color:#B91C1C}.gp-ctr{font-size:26px;color:#6B5B8E;margin-top:10px}
  .gp-opts.c .gp-opt span{font-size:44px}.gp-cfb{display:flex;align-items:center;gap:14px;border-radius:18px;padding:8px 18px;background:#E3F6E8;margin:10px 0 4px}.gp-cfb.bad{background:#FDEEEE}.gp-cft{flex:1;font-size:18px;color:#2D1B4E}.gp-cft>b{font-size:28px;color:#15803D;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}.gp-cfb.bad .gp-cft>b{color:#B91C1C}.gp-cft small{display:block;color:#6B5B8E}
  .gp-pat.l{text-align:left;font-size:22px}.gp-egbox{display:flex;align-items:center;gap:12px;background:#FFF8EE;border-radius:16px;padding:12px 14px}.gp-egbox>div{display:flex;flex-direction:column}.gp-egbox .cp-hz{font-size:26px}.gp-egbox small{color:#6B5B8E;font-size:15px}.gp-pn2{text-align:right;font-size:26px;color:#7C3AED;margin-bottom:6px}
  .gp-h2{display:flex;align-items:center;margin:0 0 12px;font-size:24px;color:#2D1B4E}.gp-h2 .vp-ic{height:34px}.vp-bq3.pill{background:#EDE5FF;border-radius:999px;padding:4px 16px;color:#2D1B4E}
  .gp-dlg{display:grid;gap:14px;margin-bottom:14px}.gp-trow2{display:flex;align-items:center;gap:12px}.gp-trow2.r{justify-content:flex-end}.gp-av{width:100px;height:100px;border-radius:50%;object-fit:cover;flex:none;box-shadow:0 4px 12px rgba(124,58,237,.18)}
  .gp-bub{display:flex;align-items:center;gap:14px;max-width:70%;min-width:44%;padding:14px 22px;border-radius:26px;background:#fff;border:2.5px solid #DDD0FA;box-shadow:0 6px 16px rgba(124,58,237,.12)}.gp-bub.r{background:#EEE3FF;border-color:#C4B5FD;justify-content:center;min-height:72px}.gp-bub.r.ok{background:#EAF8EE;border-color:#22C55E}.gp-bub.r.bad{background:#FEF2F2;border-color:#EF4444}
  .gp-bub>div:first-child{flex:1}.gp-bz{font-family:var(--font-chinese,inherit);font-size:38px;font-weight:700;color:#2D1B4E}.gp-bub small{display:block;color:#6B5B8E;font-size:16px}.gp-bt2{color:#6B5B8E;font-size:20px}.gp-gap.long{min-width:240px;color:#2D1B4E}
  .gp-dopts{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:12px}@media(max-width:860px){.gp-dopts{grid-template-columns:1fr}}
  .gp-dopt{position:relative;display:flex;align-items:center;gap:14px;min-height:84px;padding:8px 18px;border-radius:18px;border:2.5px solid #ECE4FB;background:rgba(255,255,255,.95);cursor:pointer;text-align:left;box-shadow:0 4px 12px rgba(124,58,237,.10)}.gp-dopt b{width:44px;height:44px;border-radius:50%;background:#EDE9FE;color:#6D28D9;display:grid;place-items:center;font-size:19px;flex:none}
  .gp-dopt span{display:flex;flex-direction:column;flex:1}.gp-dopt .cp-hz{font-style:normal;font-size:30px;color:#2D1B4E}.gp-dopt small{color:#6B5B8E;font-size:14px}.gp-dopt:hover:not(:disabled){border-color:#A78BFA}.gp-dopt.ok{border-color:#22C55E;background:#EAF8EE}.gp-dopt.bad{border-color:#EF4444;background:#FEF2F2}.gp-dopt .vp-ick{right:12px;top:50%;transform:translateY(-50%);width:34px;height:34px;background:#22C55E}.gp-dopt .vp-ick.x{background:#EF4444}
  .gp-tip{background:linear-gradient(120deg,#FDE7F1,#FFF1F7);border-radius:16px;padding:14px 18px;font-size:26px;color:#2D1B4E;margin-bottom:6px}.gp-ctx{width:100%;height:auto;border-radius:16px;display:block}.gp-where{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:20px}.gp-where .vp-ic{height:28px}
  .gp-zh{font-family:var(--font-chinese,inherit);font-size:20px}`;
  if (!document.getElementById('gp-style')) { const st = document.createElement('style'); st.id = 'gp-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
