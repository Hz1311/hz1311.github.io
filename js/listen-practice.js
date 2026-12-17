/* listen-practice.js — Practice › Listening 听力 (hub + Listen & Choose 听音选择).
 * Mounted by practice2.js when the Listening tab is open: App.listenPractice.mount(host, ctx).
 * Clips are the lesson's own words, sentences and dialogue lines (listen-practice-gen.js); the voice is the browser's Chinese voice.
 * The other five modes of the design are "Coming soon". Same rules as the other Practice screens (3 hearts, -10 XP per heart, back button, sound effects, Vietnamese UI). */
(function () {
  'use strict';
  const App = window.App; const G = window.ListenPracticeGen;
  if (!App || !G) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const lang = () => (App.lang === 'VI' ? 'VI' : 'EN');
  // Pinyin next to the Chinese is switched per practice mode (checkbox on each mode card and on the question screen).
  const pyMode = () => (L.view === 'quiz' && L.qs[L.i] ? (L.qs[L.i].lmode || (L.qs[L.i].mode === 'lmatch' ? 'match' : 'choose')) : 'all');
  const pyOnFor = (m) => LS.get('vp_pinyin_v1', {})['listening_' + m] !== false;
  const setPyFor = (m, v) => { const o = LS.get('vp_pinyin_v1', {}); o['listening_' + m] = v; LS.set('vp_pinyin_v1', o); };
  const pyOn = () => pyOnFor(pyMode());
  const sfxOn = () => LS.get('vp_sfx', true) !== false;
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const LET = ['A', 'B', 'C', 'D']; const CLEAR = 2;

  const L = { host: null, ctx: null, lessonId: null, level: null, view: 'hub', speed: 1, qs: [], i: 0, sel: null, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: false, plays: 0 };

  // ---------- progress (per lesson, this browser) ----------
  const nw = (v) => (v && typeof v === 'object' ? { n: v.n || 1, t: v.t || 0, c: v.c || 0 } : { n: 1, t: 0, c: 0 });
  const store = () => LS.get('lp_mastery_v1', {});
  const lstore = (all) => { const x = (all[L.lessonId] = all[L.lessonId] || {}); x.ok = x.ok || {}; x.wrong = x.wrong || {}; return x; };
  const allKeys = () => G.keys(L.ctx.lesson, lang());
  function remember(key, ok, mode) {
    const all = store(); const x = lstore(all); let cleared = false;
    if (ok) { (x.ok[mode] = x.ok[mode] || {})[key] = 1; if (x.wrong[key]) { const w = nw(x.wrong[key]); w.c += 1; if (w.c >= CLEAR) { delete x.wrong[key]; cleared = true; } else x.wrong[key] = w; } }
    else { const had = !!x.wrong[key]; const w = nw(x.wrong[key]); w.n = had ? w.n + 1 : 1; w.t = Date.now(); w.c = 0; x.wrong[key] = w; }
    LS.set('lp_mastery_v1', all);
    const t = new Date(); const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const log = LS.get('pr_daily_v1', {}); const d = log[day] || { ok: 0, n: 0 }; d.n += 1; if (ok) d.ok += 1; log[day] = d; LS.set('pr_daily_v1', log);
    return cleared;
  }
  const wrongKeys = () => { const x = lstore(store()); const have = new Set(allKeys()); return Object.keys(x.wrong).filter((k) => have.has(k)); };
  const modeDone = (mode) => { const x = lstore(store()); return Object.keys(x.ok[mode] || {}).filter((k) => !x.wrong[k]).length; };
  const masteredAny = () => { const x = lstore(store()); return allKeys().filter((k) => Object.keys(x.ok).some((m) => x.ok[m][k]) && !x.wrong[k]).length; };

  // ---------- audio ----------
  const rate = () => (L.speed === 0.75 ? 0.68 : 0.9);
  const speak = (text) => { try { App.playAudio(text, 'zh-CN', rate()); } catch (e) { /* audio optional */ } };

  // ---------- session ----------
  function start(only, review, mode) {
    mode = mode || 'choose';
    const reviewing = !!(only && only.length); const qn = reviewing ? 10 : mode === 'match' ? 10 : 20; const gen = () => App.practiceRelated ? App.practiceRelated.blend(L.ctx, (les, k) => G.build(les, k, null, lang(), only, mode, les === L.ctx.lesson && App.practiceRelated ? App.practiceRelated.sentences(L.ctx) : null), qn, only) : G.build(L.ctx.lesson, qn, null, lang(), only, mode);
    let qs = gen(); if (App.practiceRelated && !reviewing) qs = App.practiceRelated.finalize(qs, gen, `lp|${L.lessonId}|${mode}`, qn);
    if (!qs.length) { if (App.showToast) App.showToast('Not enough audio exercises for this practice yet.'); return; }
    Object.assign(L, { view: 'quiz', mode, mm: null, text: '', qs, i: 0, sel: null, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: !!review, plays: 0 }); PracticeXP.begin(L);
    paint(); if (mode !== 'match') autoplay();
  }
  function autoplay() { const q = L.qs[L.i]; L.plays = 0; if (q.mode === 'lmatch') return; setTimeout(() => { if (L.view === 'quiz' && L.qs[L.i] === q && !L.locked) { L.plays = 1; speak(q.say); paint(); } }, 350); }
  const isEnd = () => L.i >= L.qs.length - 1;
  const saveQ = () => { L.st[L.i] = { sel: L.sel, picked: L.picked, locked: L.locked, ok: L.ok, plays: L.plays, mm: L.mm, text: L.text }; };
  function loadQ() { const s = L.st[L.i]; Object.assign(L, s || { sel: null, picked: null, locked: false, ok: false, plays: 0, mm: null, text: '' }); if (!s) autoplay(); }
  const strip = (t) => String(t || '').replace(/[\s，。？！、；：“”‘’（）…—,.?!;:"'()]/g, '');
  function settleQ(q, correct, user) {
    const lm = q.lmode || 'choose';
    if (remember(q.key, L.ok, lm)) L.cleared.push(q.key);
    L.results.push({ q, ok: L.ok });
    if (L.ok) L.xp = PracticeXP.add(L.xp, true, L); else { L.hearts = Math.max(0, L.hearts - 1); L.xp = PracticeXP.add(L.xp, false, L); if (L.hearts <= 0 && L.endAt < 0) L.endAt = L.i; }
    if (App.practiceSfx) App.practiceSfx.play(L.ok);
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      questionId: `gen:${L.lessonId}:lp:${lm}:${q.key}`, lessonId: L.lessonId, skill: 'listening', isCorrect: L.ok, prompt: '(audio)', options: [correct], correctAnswer: correct, userAnswer: user, ...PracticeXP.stamp(L) }) })
      .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    paint();
  }
  function check() {
    const q = L.qs[L.i]; if (L.locked || L.sel == null) return;
    L.picked = L.sel; L.locked = true; L.ok = L.sel === q.answer; settleQ(q, q.options[q.answer].text, q.options[L.picked].text);
  }
  function checkType() {
    const q = L.qs[L.i]; if (L.locked) return; const t = L.text || '';
    if (!strip(t)) { if (App.showToast) App.showToast(loc('Type what you hear first. 请先输入听到的内容')); return; }
    L.picked = t; L.locked = true; L.ok = strip(t) === strip(q.zh); settleQ(q, q.zh, t);
  }
  function next() { if (!L.locked) return; saveQ(); if (isEnd()) { L.view = 'result'; paint(); return; } L.i += 1; loadQ(); paint(); }
  function prev() { if (L.i <= 0) return; saveQ(); L.i -= 1; loadQ(); paint(); }

  // ---------- views ----------
  const lessonLabel = (l) => `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${String(l.no).padStart(2, '0')} · ${l.zh || ''}`;
  const MODES = [
    { k: 'choose', en: 'Listen & Choose', zh: '听音选择', desc: 'Listen to the audio and choose the correct answer.', on: true },
    { k: 'match', en: 'Listen & Match', zh: '听音配对', desc: 'Listen to the audio and match with the correct word.', on: true },
    { k: 'tone', en: 'Tone Recognition', zh: '声调辨认', desc: 'Listen and identify the correct tone.', on: true },
    { k: 'type', en: 'Listen & Type', zh: '听写练习', desc: 'Listen to the audio and type what you hear.', on: true },
    { k: 'dialogue', en: 'Dialogue Listening', zh: '对话听力', desc: 'Listen to a short dialogue and understand the main idea.', on: true },
    { k: 'tf', en: 'True or False', zh: '听力判断', desc: 'Listen to the audio and decide whether the statement is true or false.', on: true },
    { k: 'reply', en: 'Listen & Reply', zh: '听问句选回答', desc: 'Listen to a question and choose the right reply (HSK 1).', on: true },
  ];
  const hearts = () => `<span class="vp-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < L.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  const lessonSelect = (cls) => { const lv = L.level || (L.ctx.lessons.find((l) => l.id === L.lessonId) || {}).level;
    return `<select class="${cls || ''}" data-lp-sel="lesson" aria-label="Lesson">${L.ctx.lessons.filter((l) => l.level === lv).map((l) => `<option value="${esc(l.id)}" ${l.id === L.lessonId ? 'selected' : ''}>${esc(lessonLabel(l))}</option>`).join('')}</select>`; };

  function hub() {
    const lessons = L.ctx.lessons; const cur = lessons.find((l) => l.id === L.lessonId) || {}; const lv = L.level || cur.level;
    const c = G.clips(L.ctx.lesson, lang()); const keys = allKeys(); const total = keys.length; const m = masteredAny(); const wrong = wrongKeys();
    const modes = MODES.map((x) => { const tot = x.on ? G.count(x.k, L.ctx.lesson, lang()) : 0; const ok = x.on && tot >= (G.MIN[x.k] || 1); const d = x.on ? modeDone(x.k) : 0;
      return `<div class="lp-mode ${ok ? '' : 'dis'}" ${ok ? `role="button" tabindex="0" data-lp="start" data-mode="${x.k}"` : ''} style="--bg:url('/assets/practice/bgl-${x.k === 'reply' ? 'choose' : x.k}.png')"><b>${x.en} · ${x.zh}</b><span class="lp-desc">${x.on && !ok ? 'Not enough words or sentences in this lesson yet.' : x.desc}</span><div class="lp-prev"></div>
      ${ok ? `<label class="vp-pyt" data-lp="pytoggle" data-mode="${x.k}"><input type="checkbox" ${pyOnFor(x.k) ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>` : ''}<div class="cp-mfoot">${x.on ? `<em>${d} / ${tot} mastered</em>${ok ? '<span class="vp-go">→</span>' : ''}` : '<em>Coming soon · 敬请期待</em>'}</div>${x.on ? `<div class="vp-mbar"><i style="width:${tot ? Math.round(d / tot * 100) : 0}%"></i></div>` : ''}</div>`; }).join('');
    const rows = [];
    c.words.forEach((w, k) => rows.push({ t: `Vocabulary ${String(k + 1).padStart(2, '0')}: ${w.h}`, say: w.h }));
    c.sents.forEach((s) => rows.push({ t: `Sentence: ${s.zh}`, say: s.zh }));
    c.dialogues.forEach((d) => rows.push({ t: `Dialogue ${String(d.n).padStart(2, '0')}: ${d.topic}`, say: d.text }));
    const list = rows.slice(0, 60).map((r) => `<div class="lp-au"><span class="lp-bars">▮▯▮▮▯▮</span><span class="lp-aut">${esc(r.t)}</span><button type="button" class="lp-play" data-lp="say" data-t="${esc(r.say)}" aria-label="Play">▶</button></div>`).join('');
    return `<div class="vp"><div class="vp-crumb"><a data-lp="overview">Practice 练习</a> › Listening 听力</div>
      <div class="vp-head"><h1 class="vp-ptitle">Listening · 听力</h1><p>Train your ears to understand real Chinese. 训练耳朵，听懂真实的中文。</p></div>
      <div class="vp-grid"><div>
        <div class="lp-banner"><img class="lp-bimg" src="/assets/practice/l-banner.png" alt=""><div class="cp-bt"><h1>Listening Practice · 听力练习</h1><span class="vp-pill">🎧 ${esc(lessonLabel(cur))} · ${total} audio exercises</span>
          <button type="button" class="vp-start" data-lp="start" ${total >= 4 ? '' : 'disabled'}>▶ Start Listening 开始听力</button></div><img class="lp-wave" src="/assets/practice/l-wave-big.png" alt=""></div>
        <div class="vp-sel"><select data-lp-sel="level" aria-label="HSK level">${[...new Set(lessons.map((l) => l.level))].map((x) => `<option value="${esc(x)}" ${x === lv ? 'selected' : ''}>${esc(String(x).toUpperCase())}</option>`).join('')}</select>
          ${lessonSelect()}<button type="button" class="vp-lnk" data-lp="all">⇄ More practice types 更多练习</button></div>
        <h2 class="vp-h">Choose practice mode · 选择练习方式</h2>
        ${L.ctx.loading ? '<p>Loading…</p>' : L.ctx.error ? `<p>Could not load this lesson: ${esc(L.ctx.error)}</p>` : `<div class="lp-modes">${modes}</div>`}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-head2.png" alt="">Lesson audio · 本课音频</h3><div class="lp-aul">${list || '<small>No audio in this lesson.</small>'}</div><small class="vp-src">Voice: your browser's Chinese voice. 语音由浏览器的中文语音朗读。</small></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Your progress · 学习进度</h3><div class="vp-row"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${(total ? m / total : 0) * 360}deg,#EDE9FE 0)"><span><b>${m} / ${total}</b>mastered</span></div></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-clip.png" alt="">Listening review · 听力复习</h3><div class="lp-rv"><span class="vp-num">${wrong.length}</span> <b>${wrong.length === 1 ? 'clip needs' : 'clips need'} review</b></div>
          <button type="button" class="vp-btn ghost gp-review" data-lp="review" ${wrong.length >= 4 || (wrong.length && total >= 4) ? '' : 'disabled'}>▶ Review now</button></div>
      </aside></div></div>`;
  }

  // ----- shared frame of the two question screens (top bar, mode row, side cards) -----
  const levelSelect = () => { const lv = L.level || (L.ctx.lessons.find((l) => l.id === L.lessonId) || {}).level;
    return `<select class="lp-lsel" data-lp-sel="level" aria-label="HSK level">${[...new Set(L.ctx.lessons.map((x) => x.level))].map((x) => `<option value="${esc(x)}" ${x === lv ? 'selected' : ''}>${esc(String(x).toUpperCase())}</option>`).join('')}</select>`; };
  const dotState = (k) => (k === L.i ? { locked: L.locked, ok: L.ok } : L.st[k]);
  function frame(modeName, body, steps, extra) {
    const L0 = L.ctx.lessons.find((l) => l.id === L.lessonId) || {}; const N = L.qs.length; const nn = String(L.i + 1).padStart(2, '0'); const pct = Math.round((L.i + (L.locked ? 1 : 0)) / N * 100);
    const segs = L.qs.map((_, k) => { const s = dotState(k); return `<i class="lp-seg ${k === L.i ? 'cur' : ''} ${s && s.locked ? (s.ok ? 'ok' : 'bad') : ''}"></i>`; }).join('');
    const how = steps.map((st, k) => `<div class="lp-step"><b>${k + 1}</b><img class="lp-sic" src="/assets/practice/${st[2]}.png" alt=""><div>${st[0]}<small>${st[1]}</small></div></div>`).join('');
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L0.level || '').toUpperCase())}</b> / Practice / <a data-lp="hub">Listening</a> / ${modeName}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Listening Practice · 听力练习</h1><p>Train your ears to understand real Chinese. 训练耳朵，听懂真实的中文。</p></div>
      <div class="vp-grid q"><div>
        <div class="lp-top"><label class="vp-pyt bar lp-py" data-lp="pytoggle"><input type="checkbox" ${pyOn() ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label><span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ Points: ${L.xp}</span>
          <button type="button" class="vp-exit sm" data-lp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-lp="exit">⎘ Exit 退出</button></div>
        <div class="lp-moderow"><span class="lp-spill"><img class="vp-ic" src="/assets/practice/l-ic-head2.png" alt="">${modeName}</span><span class="lp-qseg">Question ${nn} / ${N}<span class="lp-segs">${segs}</span></span></div>
        ${body}
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-lp="prev" ${L.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Lesson progress · 学习进度</h3><div class="lp-lpill">${esc(lessonLabel(L0))}</div>
          <div class="lp-qrow"><b>Question ${nn} / ${N}</b><span>${pct}%</span></div><div class="vp-mbar"><i style="width:${pct}%"></i></div></div>
        ${extra != null ? extra : `<div class="vp-card lp-how"><h3><img class="vp-ic" src="/assets/practice/l-ic-grid.png" alt="">${steps.title || 'How to play · 玩法说明'}</h3>${how}<img class="lp-books" src="/assets/practice/l-books.png" alt=""></div>`}
      </aside></div></div>`;
  }
  const audioPanel = (q) => `<div class="lp-audio2"><img class="lp-mas2" src="/assets/practice/l-mas-q2.png" alt=""><button type="button" class="lp-bigplay" data-lp="play" aria-label="Play audio">🔊</button>
      <div class="lp-wavebars" aria-hidden="true">${Array.from({ length: 34 }, (_, k) => `<i style="height:${8 + Math.round(Math.abs(Math.sin(k * 0.7) * Math.cos(k * 0.23)) * 56)}px"></i>`).join('')}</div>
      <div class="lp-speed v"><button type="button" class="${L.speed === 0.75 ? 'on' : ''}" data-lp="speed" data-s="0.75">0.75x</button><button type="button" class="${L.speed === 1 ? 'on' : ''}" data-lp="speed" data-s="1">1x</button></div>
      <div class="lp-tipb">💡 Listen carefully before answering. 请认真听后再作答。<small>${L.plays ? `🔊 ${L.plays}×` : ''}</small></div></div>`;
  const HOW_CHOOSE = [['Click the play button to listen to the audio.', '点击播放按钮，听取录音。', 'l-ic-play'], ['Choose the correct answer from A, B, C or D.', '从 A、B、C、D 中选择正确的答案。', 'l-ic-grid'], ['Click “Check answer” to submit.', '点击“检查答案”提交。', 'l-ic-ck']];
  const HOW_MATCH = [['Click an audio to hear it and select it.', '点击音频收听并选中。', 'l-ic-play'], ['Then click the Chinese word that matches it.', '再点击与之对应的汉字。', 'l-ic-grid'], ['Click “Check matches” to submit.', '点击“检查配对”提交。', 'l-ic-ck']];

  function quizChoose(q) {
    const done = L.locked; const last = isEnd(); const showSub = pyOn() && (q.kind === 'w2h' || q.kind === 's2h' || q.kind === 'reply'); const clip = q.clip;
    const opts = q.options.map((o, k) => { const sel = !done && L.sel === k; const right = done && k === q.answer; const wrong = done && k === L.picked && k !== q.answer;
      return `<button type="button" class="lp-o2 ${sel ? 'sel' : ''} ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-lp="pick" data-k="${k}" ${done ? 'disabled' : ''}><i class="lp-radio ${sel || right || wrong ? 'on' : ''}"></i>
        <b class="lp-let2">${LET[k]}.</b><span class="lp-otw"><span class="lp-ot2 ${q.kind === 'w2m' || q.kind === 's2m' ? '' : 'zh'}">${esc(o.text)}</span>${showSub && o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span>${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const fb = done ? `<div class="lp-fb ${L.ok ? 'ok' : 'bad'}">${L.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-cft"><b><i class="vp-fbi">${L.ok ? '✓' : '✕'}</i> ${L.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(clip.h)}</span></b>
        <div>${pyOn() && clip.p ? esc(clip.p) : ''}${clip.m ? ` · ${esc(clip.m)}` : ''}${L.endAt === L.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div></div>` : '';
    const body = `<div class="lp-card"><h2 class="lp-h">${esc(q.title[0])} · ${esc(q.title[1])}</h2>${audioPanel(q)}<div class="lp-opts2">${opts}</div>${fb}
      <div class="lp-foot">${done ? `<button type="button" class="lp-check" data-lp="next">${last ? 'See results 查看结果' : 'Next question 下一题'} →</button>` : '<div class="lp-auto">Choose an answer and it is checked right away. 选择答案后自动检查</div>'}</div></div>`;
    return frame('Listen &amp; Choose · 听音选择', body, HOW_CHOOSE);
  }

  // ----- Listen & Match -----
  function mmState() { if (!L.mm) L.mm = { sel: null, pairs: {}, num: {}, n: 0, checked: false, res: {} }; return L.mm; }
  function checkMatch() {
    const q = L.qs[L.i]; const mm = mmState(); if (L.locked || Object.keys(mm.pairs).length < q.pairs.length) return;
    let bad = 0;
    q.pairs.forEach((w, i) => { const ok = q.right[mm.pairs[i]] === w.h; mm.res[i] = ok; if (!ok) bad += 1; else L.xp = PracticeXP.add(L.xp, true, L, 1 / q.pairs.length); });
    if (bad) { L.hearts = Math.max(0, L.hearts - 1); L.xp = PracticeXP.add(L.xp, false, L); if (L.hearts <= 0 && L.endAt < 0) L.endAt = L.i; }
    q.pairs.forEach((w, i) => {
      const ok = mm.res[i];
      if (remember(w.h, ok, 'match')) L.cleared.push(w.h);
      L.results.push({ q: { key: w.h }, ok });
      fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        questionId: `gen:${L.lessonId}:lp:match:${w.h}`, lessonId: L.lessonId, skill: 'listening', isCorrect: ok, prompt: '(audio)', options: [w.h], correctAnswer: w.h, userAnswer: q.right[mm.pairs[i]], ...PracticeXP.stamp(L) }) }).catch(() => {});
    });
    mm.checked = true; L.locked = true; L.ok = bad === 0;
    if (App.practiceSfx) App.practiceSfx.play(L.ok);
    if (App.fetchProgress) App.fetchProgress();
    paint();
  }
  function sideMatch(q) {
    const n = Object.keys(mmState().pairs).length;
    return `<div class="vp-card lp-pm"><h3><img class="vp-ic" src="/assets/practice/l-ic-grid.png" alt="">Pairs matched · 已配对</h3><div class="lp-big">${n} / ${q.pairs.length}</div><div class="vp-mbar"><i style="width:${Math.round(n / q.pairs.length * 100)}%"></i></div>
      <img class="lp-side" src="/assets/practice/l-mas-side.png" alt=""><div class="lp-bub">${n ? `Great! ${n} pair${n === 1 ? '' : 's'} matched! 继续加油！` : 'Match each sound with its word. 听音配对'}</div></div>`;
  }
  function quizMatch(q) {
    const done = L.locked; const last = isEnd(); const mm = mmState(); const inv = {}; Object.keys(mm.pairs).forEach((i) => { inv[mm.pairs[i]] = Number(i); });
    const stOf = (paired, i, sel) => (mm.checked ? (mm.res[i] ? 'ok' : 'bad') : sel ? 'sel' : paired ? 'paired' : '');
    const left = q.pairs.map((w, i) => { const paired = mm.pairs[i] != null; const st = stOf(paired, i, mm.sel === i);
      return `<div class="lp-mr a ${st}" role="button" tabindex="0" data-lp="mleft" data-i="${i}" data-n="${i}"><span class="lp-mn">${i + 1}</span><button type="button" class="lp-mplay" data-lp="mplay" data-i="${i}" aria-label="Play audio">▶</button><span class="lp-mw" aria-hidden="true">▁▃▅▇▅▃▂▄▆▄▂</span><span class="lp-dotc"></span></div>`; }).join('');
    const right = q.right.map((h, j) => { const li = inv[j]; const paired = li != null; const st = mm.checked ? (paired && mm.res[li] ? 'ok' : 'bad') : mm.selR === j ? 'sel' : paired ? 'paired' : ''; const w = q.pairs.find((x) => x.h === h);
      return `<button type="button" class="lp-mr w ${st}" data-lp="mright" data-j="${j}" data-n="${j}" ${mm.checked ? 'disabled' : ''}><span class="lp-dotc l"></span><b class="cp-hz">${esc(h)}</b>${pyOn() && w ? `<small>${esc(w.p)}</small>` : ''}</button>`; }).join('');
    const n = Object.keys(mm.pairs).length;
    const fb = done ? `<div class="lp-fb ${L.ok ? 'ok' : 'bad'}">${L.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-cft"><b><i class="vp-fbi">${L.ok ? '✓' : '✕'}</i> ${L.ok ? 'All matched!' : 'Not quite!'}</b><div class="lp-pl">${q.pairs.map((w) => `<span><span class="cp-hz">${esc(w.h)}</span> ${pyOn() ? esc(w.p) : ''} · ${esc(w.m)}</span>`).join('')}${L.endAt === L.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div></div>` : '';
    const body = `<div class="lp-card"><h2 class="lp-h">${esc(q.title[0])} · ${esc(q.title[1])}</h2>
      <div class="lp-mhead"><div class="lp-tipb">💡 Click ▶ to listen, click an audio row, then click its word. 点 ▶ 听音，选中音频，再点对应的词。</div>
        <div class="lp-speed v"><button type="button" class="${L.speed === 0.75 ? 'on' : ''}" data-lp="speed" data-s="0.75">0.75x</button><button type="button" class="${L.speed === 1 ? 'on' : ''}" data-lp="speed" data-s="1">1x</button></div></div>
      <div class="lp-mcols"><svg class="lp-lines" aria-hidden="true"></svg><div>${left}</div><div>${right}</div></div>${fb}
      <div class="lp-foot lp-three">${done ? `<button type="button" class="lp-check" data-lp="next">${last ? 'See results 查看结果' : 'Next question 下一题'} →</button>`
        : `<button type="button" class="lp-reset" data-lp="mreset">↻ Reset 重置</button><button type="button" class="lp-check" data-lp="mcheck" ${n === q.pairs.length ? '' : 'disabled'}>✔ Check answer 检查答案</button><button type="button" class="lp-reset" data-lp="mhint">💡 Hint 提示</button>`}</div></div>`;
    return frame('Listen &amp; Match · 听音配对', body, HOW_MATCH, sideMatch(q));
  }
  // Position of an element inside the matching area in layout units (offset chain) — the arrows are drawn in the same units, so they hit the exact cell edges at any zoom.
  function relBox(el, box) {
    let x = 0; let y = 0; let n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    if (n !== box) { const bb = box.getBoundingClientRect(); const r = el.getBoundingClientRect(); const k = (box.offsetWidth ? bb.width / box.offsetWidth : 1) || 1; x = (r.left - bb.left) / k; y = (r.top - bb.top) / k; }
    return { left: x, top: y, right: x + el.offsetWidth, h: el.offsetHeight };
  }
  function drawLines() {
    try {
      const box = L.host.querySelector('.lp-mcols'); const svg = box && box.querySelector('.lp-lines'); const q = L.qs[L.i]; if (!svg || !q || q.mode !== 'lmatch') return; const mm = mmState();
      const bb = box.getBoundingClientRect(); const zk = (box.offsetWidth ? bb.width / box.offsetWidth : 1) || 1; /* CSS zoom: rects are on screen, the svg lives in layout units */ const parts = [];
      Object.keys(mm.pairs).forEach((i) => {
        const a = box.querySelector(`[data-lp="mleft"][data-i="${i}"]`); const b = box.querySelector(`[data-lp="mright"][data-j="${mm.pairs[i]}"]`); if (!a || !b) return;
        const ra = relBox(a, box); const rb = relBox(b, box); /* layout units, relative to the matching area: independent of page zoom */ const x1 = ra.right; const y1 = ra.top + ra.h / 2; const x2 = rb.left; const y2 = rb.top + rb.h / 2; const mx = (x1 + x2) / 2;
        const col = mm.checked ? (mm.res[i] ? '#22C55E' : '#EF4444') : '#7C3AED';
        parts.push(`<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="5" fill="${col}"/>`);
      });
      svg.setAttribute('width', box.offsetWidth); svg.setAttribute('height', box.offsetHeight); svg.innerHTML = parts.join('');
    } catch (e) { /* lines are decorative */ }
  }
  if (typeof window.addEventListener === 'function') window.addEventListener('resize', () => { if (L.view === 'quiz') drawLines(); });

  // ----- shared pieces of the other four screens -----
  const footBtn = (ready) => (L.locked ? `<button type="button" class="lp-check" data-lp="next">${isEnd() ? 'See results 查看结果' : 'Next question 下一题'} →</button>` : (ready.act === 'check' ? '<div class="lp-auto">Choose an answer and it is checked right away. 选择答案后自动检查</div>' : `<button type="button" class="lp-check" data-lp="${ready.act}" ${ready.ok ? '' : 'disabled'}>▶ Check answer 检查答案</button>`));
  const fbBox = (q, ansText) => (L.locked ? `<div class="lp-fb ${L.ok ? 'ok' : 'bad'}">${L.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-cft"><b><i class="vp-fbi">${L.ok ? '✓' : '✕'}</i> ${L.ok ? 'Correct!' : 'Not quite!'} <span class="cp-hz">${esc(ansText)}</span></b><div>${pyOn() && q.clip.p ? `${esc(q.clip.p)} · ` : ''}${esc(q.clip.h)}${q.clip.m ? ` · ${esc(q.clip.m)}` : ''}${L.endAt === L.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div></div>` : '');
  const radioCls = (k, q) => { const d = L.locked; return { sel: !d && L.sel === k, right: d && k === q.answer, wrong: d && k === L.picked && k !== q.answer }; };

  // ----- Tone Recognition -----
  const TCOL = ['#2563EB', '#E11D48', '#16A34A', '#F97316'];
  const TPATH = ['M8 25 L92 25', 'M8 40 L92 10', 'M8 12 Q50 54 92 12', 'M8 10 Q50 12 92 42'];
  const toneSvg = (t, w) => `<svg viewBox="0 0 100 50" width="${w}" height="${w / 2}" aria-hidden="true"><path d="${TPATH[t]}" fill="none" stroke="${TCOL[t]}" stroke-width="7" stroke-linecap="round"/></svg>`;
  function quizTone(q) {
    const cards = q.options.map((o, k) => { const c = radioCls(k, q);
      return `<button type="button" class="lp-tc t${k} ${c.sel ? 'sel' : ''} ${c.right ? 'ok' : ''} ${c.wrong ? 'bad' : ''}" data-lp="pick" data-k="${k}" ${L.locked ? 'disabled' : ''}>${toneSvg(k, 120)}<b>${esc(o.text)}</b><span>${esc(o.sub)}</span><i class="lp-radio ${c.sel || c.right || c.wrong ? 'on' : ''}"></i></button>`; }).join('');
    const four = `<div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-four.png" alt="">Four tones · 四声</h3>${[0, 1, 2, 3].map((k) => { const st = q.options[k].text; return `<div class="lp-fr">${toneSvg(k, 54)}<b>${esc(st)}</b><span>${esc(q.options[k].sub)}</span></div>`; }).join('')}</div>`;
    const body = `<div class="lp-card"><h2 class="lp-h">${esc(q.title[0])} · ${esc(q.title[1])}</h2>${audioPanel(q)}<div class="lp-tones">${cards}</div>${fbBox(q, q.options[q.answer].text)}<div class="lp-foot">${footBtn({ act: 'check', ok: L.sel != null })}</div></div>`;
    return frame('Tone Recognition · 声调辨认', body, HOW_CHOOSE, four);
  }

  // ----- Listen & Type -----
  const HOW_TYPE = Object.assign([['Listen carefully · 仔细听音', 'Play the audio and focus on what you hear.', 'l-ic-play'], ['Type the Chinese characters · 输入汉字', 'Use Pinyin input or choose characters from the list.', 'l-ic-grid'], ['Check and confirm · 检查确认', 'Review the characters you typed, then click “Check answer”.', 'l-ic-ck']], { title: 'Typing tips · 听写提示' });
  function quizType(q) {
    const done = L.locked; const chips = q.bank.map((ch) => `<button type="button" class="lp-chip" data-lp="tchip" data-c="${esc(ch)}" ${done ? 'disabled' : ''}>${esc(ch)}</button>`).join('');
    const body = `<div class="lp-card"><h2 class="lp-h">${esc(q.title[0])} · ${esc(q.title[1])}</h2>${audioPanel(q)}
      <input id="lp-in" class="lp-in ${done ? (L.ok ? 'ok' : 'bad') : ''}" value="${esc(L.text || '')}" placeholder="Type the Chinese here 在这里输入汉字" ${done ? 'readonly' : ''} autocomplete="off" spellcheck="false">
      <div class="lp-chips"><button type="button" class="lp-key" data-lp="tfocus" aria-label="Keyboard" ${done ? 'disabled' : ''}>⌨</button><div class="lp-chiprow">${chips}</div><button type="button" class="lp-key" data-lp="tback" aria-label="Backspace" ${done ? 'disabled' : ''}>✕</button><button type="button" class="lp-key" data-lp="treset" aria-label="Reset" ${done ? 'disabled' : ''}>↻</button></div>
      ${fbBox(q, q.zh)}<div class="lp-foot">${footBtn({ act: 'tcheck', ok: true })}</div></div>`;
    return frame('Listen &amp; Type · 听写练习', body, HOW_TYPE);
  }

  // ----- True or False -----
  const HOW_TF = Object.assign([['Listen to the audio.', '听录音。', 'l-ic-play'], ['Understand the statement.', '理解句子。', 'l-ic-grid'], ['Choose True or False.', '选择正确或错误。', 'l-ic-ck']], { title: 'Quick listening · 快速听力' });
  function quizTf(q) {
    const btns = q.options.map((o, k) => { const c = radioCls(k, q);
      return `<button type="button" class="lp-tfb ${k ? 'f' : 't'} ${c.sel ? 'sel' : ''} ${c.right ? 'ok' : ''} ${c.wrong ? 'bad' : ''}" data-lp="pick" data-k="${k}" ${L.locked ? 'disabled' : ''}><i>${k ? '✕' : '✔'}</i> ${esc(o.text)}</button>`; }).join('');
    const body = `<div class="lp-card">${audioPanel(q)}<div class="lp-stmt"><span class="lp-stag">📄 Statement · 句子</span><div class="lp-sz">${esc(q.statement)}</div>${pyOn() && q.stPy ? `<small>${esc(q.stPy)}</small>` : ''}<div class="lp-str">${esc(q.stTr)}</div></div>
      <div class="lp-tfs">${btns}</div>${fbBox(q, q.options[q.answer].text)}<div class="lp-foot">${footBtn({ act: 'check', ok: L.sel != null })}</div></div>`;
    return frame('True or False · 听力判断', body, HOW_TF);
  }

  // ----- Dialogue Listening -----
  function quizDlg(q) {
    const opts = q.options.map((o, k) => { const c = radioCls(k, q);
      return `<button type="button" class="lp-o2 d ${c.sel ? 'sel' : ''} ${c.right ? 'ok' : ''} ${c.wrong ? 'bad' : ''}" data-lp="pick" data-k="${k}" ${L.locked ? 'disabled' : ''}><i class="lp-radio ${c.sel || c.right || c.wrong ? 'on' : ''}"></i><span class="lp-ot2 ${q.prompt ? '' : 'zh'}">${esc(o.text)}</span></button>`; }).join('');
    const hero = q.dlg.image ? `<div class="lp-dhero" style="background-image:url('/assets/${esc(q.dlg.image)}')"><button type="button" class="lp-bigplay" data-lp="play" aria-label="Play dialogue">▶</button>
      <div class="lp-speed"><button type="button" class="${L.speed === 0.75 ? 'on' : ''}" data-lp="speed" data-s="0.75">0.75x</button><button type="button" class="${L.speed === 1 ? 'on' : ''}" data-lp="speed" data-s="1">1x</button></div></div>` : audioPanel(q);
    const side = `<div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-head2.png" alt="">Dialogue ${String(q.dlg.n).padStart(2, '0')} · 对话${q.dlg.n}</h3><div class="lp-lpill">▶ ${q.dlg.n} / ${q.dlg.total}</div><div class="lp-tx">${esc(q.dlg.topic)}</div>
      <img class="lp-side" src="/assets/practice/l-mas-side.png" alt=""><div class="lp-bub">Listen first, answer next. 先听，再答。</div></div>`;
    const body = `<div class="lp-card"><h2 class="lp-h">Listen to the dialogue and answer · 听对话回答</h2>${hero}
      <div class="lp-qbox"><div class="lp-qq"><b>?</b>${esc(q.title[0])} · ${esc(q.title[1])}</div>${q.prompt ? `<div class="lp-qsent cp-hz">“${esc(q.prompt)}”</div>` : ''}<div class="lp-dopts">${opts}</div></div>
      ${fbBox(q, q.options[q.answer].text)}<div class="lp-foot">${footBtn({ act: 'check', ok: L.sel != null })}</div></div>`;
    return frame('Dialogue Listening · 对话听力', body, HOW_CHOOSE, side);
  }

  function quiz() {
    const q = L.qs[L.i];
    return q.mode === 'lmatch' ? quizMatch(q) : q.mode === 'ltone' ? quizTone(q) : q.mode === 'ltype' ? quizType(q) : q.mode === 'ltf' ? quizTf(q) : q.mode === 'ldlg' ? quizDlg(q) : quizChoose(q);
  }

  function result() {
    const n = L.results.length; const ok = L.results.filter((r) => r.ok).length; const r = n ? ok / n : 0; const out = L.endAt >= 0;
    const wrong = [...new Set(L.results.filter((x) => !x.ok).map((x) => x.q.key))]; const cleared = [...new Set(L.cleared)];
    const rows = wrong.map((k) => `<div class="vp-wrow"><b class="gp-zh">${esc(k)}</b><button type="button" class="vp-wp" data-lp="say" data-t="${esc(k)}">▶</button></div>`).join('');
    return `<div class="vp"><div class="vp-card vp-sum">${mascot(out ? 'too_hard' : r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard', 140)}
      <h2>${ok} / ${n} correct 答对</h2><p>${Math.round(r * 100)}% · ${L.xp} XP</p>${out ? '<p class="vp-outmsg">💔 Out of hearts! 爱心用完了。XP was reset to 0 — start a new attempt to earn XP again. 经验已归零，重新开始练习可再次获得经验。</p>' : ''}
      ${cleared.length ? `<p class="vp-clear">🎉 Cleared from your mistakes 已移出错题: ${cleared.length}</p>` : ''}${L.review ? `<p class="vp-small">${wrongKeys().length} clip(s) still to review. 还有 ${wrongKeys().length} 个音频待复习。</p>` : ''}
      ${wrong.length ? `<h3>Review your mistakes 错题回顾</h3><div class="vp-wlist">${rows}</div>` : '<p>🌟 Perfect round! 全部答对！</p>'}
      <div class="vp-lbtns">${wrong.length ? `<button type="button" class="vp-btn main" data-lp="redo" data-w="${esc(wrong.join('|'))}">▶ Practise mistakes 练习错题</button>` : ''}
        <button type="button" class="vp-btn ${out ? 'main' : ''}" data-lp="again">↻ ${out ? 'Start again 重新开始' : 'Try again'}</button><button type="button" class="vp-btn" data-lp="hub">‹ Back to modes</button></div></div></div>`;
  }

  function explainHook() {
    const q = L.qs[L.i]; if (App.practiceRelated) App.practiceRelated.mark(L.host, L.view === 'quiz' ? q : null); if (L.view !== 'quiz' || !L.locked || !q || !App.practiceExplain) return;
    const c = q.clip || {}; App.practiceExplain.attach(L.host, { text: q.mode === 'lmatch' ? q.pairs.map((w) => w.h).join('') : (c.h || q.zh), py: c.p, tr: c.m, showPy: pyOn() });
  }
  function paint() {
    if (!L.host) return;
    L.host.innerHTML = loc(L.view === 'quiz' ? quiz() : L.view === 'result' ? result() : hub());
    explainHook();
    if (L.view === 'quiz') {
      drawLines();
      if (L.qs[L.i].mode === 'ltype' && !L.locked) { try { const el = document.getElementById('lp-in'); if (el && el.focus) { el.focus(); const n = (el.value || '').length; if (el.setSelectionRange) el.setSelectionRange(n, n); } } catch (e) { /* focus is a convenience */ } }
    }
  }

  // ---------- events ----------
  function onClick(e) {
    if (!L.host.querySelector('.vp')) return;
    const el = e.target.closest('[data-lp]'); if (!el || el.disabled || (el.classList && el.classList.contains('dis'))) return;
    switch (el.dataset.lp) {
      case 'start': start(null, false, el.dataset.mode || 'choose'); break;
      case 'again': start(null, false, L.mode); break;
      case 'review': start(wrongKeys(), true, 'choose'); break;
      case 'redo': start(el.dataset.w.split('|'), false, L.mode); break;
      case 'mleft': { const mm = mmState(); const i = Number(el.dataset.i); if (L.locked) break; if (mm.selR != null) { delete mm.pairs[i]; mm.pairs[i] = mm.selR; mm.num[i] = ++mm.n; mm.selR = null; mm.sel = null; paint(); break; } if (mm.pairs[i] != null) delete mm.pairs[i]; mm.sel = i; speak(L.qs[L.i].pairs[i].h); paint(); break; }
      case 'mright': { const mm = mmState(); const j = Number(el.dataset.j); if (L.locked) break; const li = Object.keys(mm.pairs).find((x) => mm.pairs[x] === j); if (li != null) { delete mm.pairs[li]; mm.sel = null; mm.selR = null; } else if (mm.sel != null) { mm.pairs[mm.sel] = j; mm.num[mm.sel] = ++mm.n; mm.sel = null; mm.selR = null; } else { mm.selR = mm.selR === j ? null : j; } paint(); break; }
      case 'mplay': speak(L.qs[L.i].pairs[Number(el.dataset.i)].h); break;
      case 'mhint': { const q = L.qs[L.i]; const mm = mmState(); if (L.locked) break; const i = q.pairs.findIndex((w, k) => q.right[mm.pairs[k]] !== w.h); if (i < 0) break; const j = q.right.indexOf(q.pairs[i].h); const li = Object.keys(mm.pairs).find((x) => mm.pairs[x] === j); if (li != null) delete mm.pairs[li]; mm.pairs[i] = j; mm.num[i] = ++mm.n; mm.sel = null; paint(); break; }
      case 'tchip': if (!L.locked) { L.text = (L.text || '') + el.dataset.c; paint(); } break;
      case 'tback': if (!L.locked) { L.text = Array.from(L.text || '').slice(0, -1).join(''); paint(); } break;
      case 'treset': if (!L.locked) { L.text = ''; paint(); } break;
      case 'tfocus': try { const e2 = document.getElementById('lp-in'); if (e2 && e2.focus) e2.focus(); } catch (err) { /* optional */ } break;
      case 'tcheck': checkType(); break;
      case 'mreset': if (!L.locked) { L.mm = null; paint(); } break;
      case 'mcheck': checkMatch(); break;
      case 'hub': L.view = 'hub'; paint(); break;
      case 'overview': L.ctx.onOverview(); break;
      case 'all': L.ctx.onAll(); break;
      case 'exit': exitAsk(() => { L.view = 'hub'; paint(); }); break;
      case 'say': speak(el.dataset.t); break;
      case 'play': L.plays += 1; speak(L.qs[L.i].say); paint(); break;
      case 'speed': L.speed = Number(el.dataset.s) === 0.75 ? 0.75 : 1; paint(); break;
      case 'pick': if (!L.locked) { L.sel = Number(el.dataset.k); check(); } break; // choosing an answer checks it right away
      case 'check': check(); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'sfx': LS.set('vp_sfx', !sfxOn()); if (sfxOn() && App.practiceSfx) App.practiceSfx.play(true); paint(); break;
      case 'pytoggle': { e.preventDefault(); const pm = el.dataset.mode || pyMode(); setPyFor(pm, !pyOnFor(pm)); paint(); break; }
      default: break;
    }
  }
  function onKey(e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !L.host.querySelector('.vp')) return;
    const el = e.target.closest && e.target.closest('.lp-mode'); if (!el || el.classList.contains('dis')) return; e.preventDefault(); start(null, false, el.dataset.mode || 'choose');
  }
  function onChange(e) {
    const t = e.target.dataset && e.target.dataset.lpSel; if (!t || !L.host.querySelector('.vp')) return;
    if (t === 'level') { L.level = e.target.value; const l = L.ctx.lessons.find((x) => x.level === L.level); if (l) L.ctx.onLesson(l.id); } else L.ctx.onLesson(e.target.value);
  }

  // Pause & continue: the set is auto-saved while it is open (practice-resume.js). Opening an exercise that has an unfinished set asks Continue / Start over.
  const resumeTag = (m) => `lp|${L.lessonId}|${m}`;
  // Exit button: "Leave this session?" (Save & Exit / Exit Without Saving / Keep Learning).
  function exitAsk(leave) {
    const P = App.practiceResume; const answered = L.i + (L.locked ? 1 : 0);
    if (!P || !answered) { if (!P && !window.confirm('Leave this practice? 要离开练习吗？')) return; leave(); return; } // nothing answered yet: nothing to save
    const L0 = ((L.ctx && L.ctx.lessons) || []).find((l) => l.id === L.lessonId) || {}; const tag = resumeTag(L.mode);
    P.confirmExit({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Listening 听力', mode: L.mode, n: L.i + 1, total: L.qs.length, answered },
      { onSave: () => { P.save(tag, L, []); leave(); }, onDiscard: () => { leave(); P.clear(tag); } });
  }
  function resumeHook() {
    if (App.practiceLayout) App.practiceLayout.mobile(L.host);
    const P = App.practiceResume; if (!P || !L.host) return;
    if (L.view === 'quiz') P.save(resumeTag(L.mode), L, []); else if (L.view === 'result') P.clear(resumeTag(L.mode));
  }
  { const _paint = paint; paint = function () { _paint(); try { resumeHook(); } catch (e) { /* optional */ } }; }
  { const _start = start; start = function () {
    const a = arguments; const P = App.practiceResume; const mode = (a[2] || 'choose'); const r = P && !a[1] && mode ? P.load(resumeTag(mode)) : null;
    if (!r) return _start.apply(null, a);
    const L0 = ((L.ctx && L.ctx.lessons) || []).find((l) => l.id === L.lessonId) || {};
    P.ask({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Listening 听力', mode, answered: r.answered, total: r.data.qs.length, at: r.at },
      { onContinue: async () => { const d = r.data; Object.assign(L, d, { view: 'quiz' }); if (L.locked) next(); else paint(); }, onRestart: () => { P.clear(resumeTag(mode)); _start.apply(null, a); } });
  }; }
  App.listenPractice = {
    mount(host, ctx) {
      L.host = host; L.ctx = ctx;
      if (App.practiceRelated && ctx.lesson && !ctx.loading) App.practiceRelated.prefetch(ctx);
      if (!host._lp) { host._lp = true; host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey);
        host.addEventListener('input', (e) => { if (e.target && e.target.id === 'lp-in' && !L.locked) L.text = e.target.value; });
        host.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target && e.target.id === 'lp-in') { e.preventDefault(); L.text = e.target.value; checkType(); } });
      }
      if (L.lessonId !== ctx.lessonId) { L.lessonId = ctx.lessonId; L.view = 'hub'; L.level = null; }
      paint();
    },
  };

  const CSS = `
  .lp-banner{position:relative;overflow:hidden;display:flex;align-items:center;gap:18px;min-height:204px;border-radius:26px;background:linear-gradient(120deg,#D9E6FF,#E9E3FF 60%,#F3ECFF);margin-bottom:12px;box-shadow:0 4px 18px rgba(124,58,237,.12)}
  .lp-bimg{height:204px;width:auto;flex:none;-webkit-mask-image:linear-gradient(to right,#000 88%,transparent);mask-image:linear-gradient(to right,#000 88%,transparent)}.lp-wave{position:absolute;right:10px;top:50%;transform:translateY(-50%);height:110px;width:auto;opacity:.9;-webkit-mask-image:linear-gradient(to right,transparent,#000 25%,#000 75%,transparent);mask-image:linear-gradient(to right,transparent,#000 25%,#000 75%,transparent);pointer-events:none}
  .lp-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  .lp-mode{position:relative;overflow:hidden;border-radius:20px;padding:14px;cursor:pointer;color:#2D1B4E;box-shadow:0 4px 16px rgba(124,58,237,.12);display:flex;flex-direction:column;gap:2px;background:var(--bg) center 0/100% auto no-repeat,#F5EEFF}
  .lp-mode>*{position:relative}.lp-mode:hover:not(.dis){transform:translateY(-3px)}.lp-mode.dis{cursor:default;filter:saturate(.7);opacity:.85}.lp-desc{font-size:12.5px;color:#4C3A75;min-height:34px;margin-bottom:4px}.lp-prev{width:100%;aspect-ratio:322/84}
  .lp-aul{display:grid;gap:8px;max-height:280px;overflow:auto;margin-bottom:6px}.lp-au{display:flex;align-items:center;gap:10px;background:#FAF5FF;border:1.5px solid #EDE6FB;border-radius:14px;padding:6px 10px}.lp-bars{color:#7C3AED;letter-spacing:-1px;font-size:14px}.lp-aut{flex:1;font-size:14.5px;color:#2D1B4E;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lp-play{width:34px;height:34px;border-radius:50%;border:0;background:#EDE5FF;color:#7C3AED;cursor:pointer;flex:none}.lp-rv{font-size:20px;margin:6px 0}
  .lp-strip{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:rgba(255,255,255,.85);border-radius:20px;padding:10px 16px;margin-bottom:14px;box-shadow:0 4px 14px rgba(124,58,237,.12)}.lp-spill{display:inline-flex;align-items:center;gap:8px;background:#F0E8FF;border-radius:14px;padding:8px 16px;font-size:21px;font-weight:800;color:#2D1B4E;flex:1;min-width:230px}.lp-spill .vp-ic{height:26px}
  .lp-lsel{border:1.5px solid #DDD0FA;border-radius:999px;padding:9px 16px;font-weight:700;background:#fff;color:#2D1B4E;max-width:260px}
  .lp-card{border-radius:26px;background:rgba(255,255,255,.9);padding:12px 20px 18px;box-shadow:0 4px 16px rgba(124,58,237,.10)}.lp-h{margin:4px 0 8px;font-size:26px;color:#2D1B4E;text-align:center;border-left:0}
  .lp-audio{position:relative;display:flex;align-items:center;gap:6px;border-radius:22px;background:linear-gradient(120deg,#E6EDFF,#EFE8FF);overflow:hidden;margin-bottom:14px;padding-right:16px}.lp-mas{height:214px;width:auto;flex:none;-webkit-mask-image:linear-gradient(to right,transparent,#000 10%,#000 85%,transparent);mask-image:linear-gradient(to right,transparent,#000 10%,#000 85%,transparent)}
  .lp-abox{flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;padding:8px 0}.lp-say{background:#fff;border-radius:999px;padding:8px 22px;font-size:20px;font-weight:800;color:#4C1D95;box-shadow:0 3px 10px rgba(124,58,237,.14)}
  .lp-player{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.85);border-radius:999px;padding:10px 18px;width:100%;box-sizing:border-box;flex-wrap:wrap;justify-content:center}.lp-bigplay{width:84px;height:84px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#A78BFA,#7C3AED 70%);color:#fff;font-size:34px;box-shadow:0 0 0 8px rgba(167,139,250,.25),0 10px 22px rgba(124,58,237,.4);cursor:pointer;flex:none}
  .lp-wavebars{display:flex;align-items:center;gap:5px;flex:1;min-width:140px;justify-content:center}.lp-wavebars i{width:6px;border-radius:4px;background:#8B5CF6;opacity:.85}.lp-speed{display:flex;background:#fff;border-radius:999px;padding:4px;box-shadow:0 2px 8px rgba(124,58,237,.12)}.lp-speed button{border:0;background:transparent;border-radius:999px;padding:8px 16px;font-size:16px;font-weight:700;color:#4C3A75;cursor:pointer}.lp-speed button.on{background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff}.lp-plays{color:#6B5B8E;font-size:15px}
  .lp-opts{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:6px 0 10px}@media(max-width:900px){.lp-opts{grid-template-columns:1fr 1fr}}
  .lp-opt{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:200px;padding:42px 10px 16px;border-radius:22px;border:3px solid #EDE6FB;background:#F8F5FF;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.10);text-align:center}.lp-opt:hover:not(:disabled){border-color:#A78BFA}
  .lp-let{position:absolute;left:10px;top:10px;width:34px;height:34px;border-radius:50%;background:#EDE9FE;color:#6D28D9;display:grid;place-items:center;font-size:16px}.lp-ot{font-family:var(--font-chinese,inherit);font-size:46px;font-weight:700;color:#2D1B4E;line-height:1.15;word-break:break-word}.lp-ot.tx{font-family:inherit;font-size:22px;font-weight:700}.lp-opt small{color:#6B5B8E;font-size:16px}
  .lp-radio{width:26px;height:26px;border-radius:50%;border:2.5px solid #C4B5FD;background:#fff;margin-top:auto;position:relative}.lp-radio.on::after{content:'';position:absolute;inset:4px;border-radius:50%;background:#7C3AED}
  .lp-opt.sel{border-color:#7C3AED;background:#F1E9FF;box-shadow:0 0 0 3px rgba(124,58,237,.18)}.lp-opt.ok{border-color:#22C55E;background:#EAF8EE}.lp-opt.ok .lp-radio.on::after{background:#22C55E}.lp-opt.bad{border-color:#EF4444;background:#FEF2F2}.lp-opt.bad .lp-radio.on::after{background:#EF4444}.lp-opt .vp-ick{right:10px;top:10px;transform:none;width:30px;height:30px;font-size:16px;background:#22C55E}.lp-opt .vp-ick.x{background:#EF4444}
  .lp-fb{display:flex;align-items:center;gap:14px;border-radius:18px;padding:8px 18px;background:#E3F6E8;margin-top:6px}.lp-fb.bad{background:#FDEEEE}.lp-foot{margin:14px 0 4px}.lp-check{width:100%;height:62px;border:0;border-radius:999px;background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;font-size:23px;font-weight:800;box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer}.lp-check:disabled{background:linear-gradient(135deg,#C4B5FD,#DDD0FA);box-shadow:none;cursor:default}
  .lp-qn{font-size:22px;text-align:center;margin:6px 0 10px;color:#2D1B4E}.lp-qn b{color:#7C3AED;font-size:30px}.lp-dots{display:flex;gap:6px;justify-content:center;margin-bottom:10px}.lp-dot{width:20px;height:20px;border-radius:50%;background:#EDE9FE;border:2px solid #E1D8FA}.lp-dot.ok{background:#7C3AED;border-color:#7C3AED}.lp-dot.bad{background:#EF4444;border-color:#EF4444}.lp-dot.cur{border-color:#7C3AED;box-shadow:0 0 0 3px rgba(124,58,237,.25)}
  .lp-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:rgba(255,255,255,.85);border-radius:20px;padding:10px 16px;margin-bottom:10px;box-shadow:0 4px 14px rgba(124,58,237,.12)}.lp-lsel.wide{flex:1;min-width:200px}
  .lp-moderow{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:rgba(255,255,255,.85);border-radius:18px;padding:8px 16px;margin-bottom:10px}.lp-moderow .lp-spill{flex:none;background:transparent;padding:0;font-size:22px}
  .lp-qseg{display:flex;align-items:center;gap:12px;background:#F6F2FF;border-radius:999px;padding:6px 16px;font-size:16px;color:#2D1B4E}.lp-segs{display:flex;gap:5px}.lp-seg{width:28px;height:9px;border-radius:5px;background:#E4DAFA}.lp-seg.cur{background:#C4B5FD}.lp-seg.ok{background:#7C3AED}.lp-seg.bad{background:#EF4444}
  .lp-audio2{position:relative;display:flex;align-items:center;gap:14px;border-radius:24px;background:linear-gradient(120deg,#EEF1FF,#F2E9FF);padding:14px 18px 40px 6px;margin-bottom:14px;overflow:hidden;flex-wrap:wrap}.lp-mas2{height:190px;width:auto;flex:none}
  .lp-audio2 .lp-bigplay{width:116px;height:116px;font-size:46px}.lp-audio2 .lp-wavebars{flex:1;min-width:180px;gap:6px}.lp-audio2 .lp-wavebars i{width:7px}
  .lp-speed.v{flex-direction:column;gap:8px;background:transparent;box-shadow:none;padding:0 0 0 16px;border-left:1px solid #DCD2F7}.lp-speed.v button{background:#fff;border:1.5px solid #DDD0FA;min-width:92px;padding:10px 12px}.lp-speed.v button.on{background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff}
  .lp-tipb{position:absolute;left:150px;bottom:8px;background:#fff;border:1.5px solid #E5DEF7;border-radius:999px;padding:6px 18px;font-size:15px;color:#2D1B4E;box-shadow:0 3px 10px rgba(124,58,237,.12)}.lp-tipb small{margin-left:10px;color:#7C3AED;font-weight:700}
  .lp-opts2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:12px}@media(max-width:860px){.lp-opts2{grid-template-columns:1fr}}
  .lp-o2{position:relative;display:flex;align-items:center;gap:12px;min-height:78px;padding:10px 18px;border-radius:18px;border:2.5px solid #EDE6FB;background:rgba(255,255,255,.95);cursor:pointer;text-align:left;box-shadow:0 4px 12px rgba(124,58,237,.10)}.lp-o2:hover:not(:disabled){border-color:#A78BFA}
  .lp-o2 .lp-radio{margin:0;flex:none}.lp-let2{font-size:26px;color:#2D1B4E}.lp-ot2{font-size:26px;font-weight:700;color:#2D1B4E}.lp-ot2.zh{font-family:var(--font-chinese,inherit);font-size:34px}.lp-o2 small{color:#6B5B8E;font-size:15px}
  .lp-o2.sel{border-color:#7C3AED;background:#F1E9FF;box-shadow:0 0 0 3px rgba(124,58,237,.15)}.lp-o2.ok{border-color:#22C55E;background:#EAF8EE}.lp-o2.ok .lp-radio.on::after{background:#22C55E}.lp-o2.bad{border-color:#EF4444;background:#FEF2F2}.lp-o2.bad .lp-radio.on::after{background:#EF4444}.lp-o2 .vp-ick{right:12px;top:50%;transform:translateY(-50%);width:32px;height:32px;background:#22C55E}.lp-o2 .vp-ick.x{background:#EF4444}
  .lp-check{max-width:520px;display:block;margin:0 auto}.lp-foot.lp-two{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}.lp-foot.lp-two .lp-check{margin:0;flex:1;min-width:240px}.lp-reset{height:62px;padding:0 28px;border-radius:999px;border:2px solid #DDD0FA;background:#fff;font-size:18px;font-weight:700;color:#5B21B6;cursor:pointer}
  .lp-lpill{background:#F1ECFF;border-radius:14px;padding:12px 16px;font-size:20px;font-weight:700;color:#2D1B4E;margin-bottom:12px}.lp-qrow{display:flex;justify-content:space-between;font-size:20px;color:#2D1B4E;margin-bottom:8px}.lp-qrow span{color:#7C3AED;font-weight:800}
  .lp-how{position:relative;overflow:hidden;min-height:320px}.lp-step{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px dashed #E5DEF7}.lp-step b{width:32px;height:32px;border-radius:50%;background:#EDE5FF;color:#5B21B6;display:grid;place-items:center;flex:none}.lp-sic{height:40px;width:auto;flex:none}.lp-step div{font-size:15px;color:#2D1B4E}.lp-step small{display:block;color:#6B5B8E;font-size:13px}.lp-books{position:absolute;left:14px;bottom:10px;height:70px;width:auto}
  .lp-mhead{display:flex;align-items:center;gap:14px;border-radius:22px;background:linear-gradient(120deg,#EEF1FF,#F2E9FF);padding:8px 16px 8px 4px;margin-bottom:12px;position:relative;min-height:120px}.lp-mas3{height:112px;width:auto}.lp-mhead .lp-tipb{position:static;flex:1;text-align:center}
  .lp-mcols{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:8px}.lp-mr{display:flex;align-items:center;gap:12px;width:100%;height:64px;border:2.5px solid #EDE6FB;border-radius:999px;background:#fff;padding:0 18px 0 10px;margin-bottom:10px;cursor:pointer;font-size:20px;color:#2D1B4E;text-align:left;box-shadow:0 3px 10px rgba(124,58,237,.10)}.lp-mr b{font-size:20px}.lp-mr.w b{font-size:30px}.lp-mr small{margin-left:auto;color:#6B5B8E;font-size:15px}
  .lp-mn{width:34px;height:34px;border-radius:50%;border:2.5px solid #C9BDEB;display:grid;place-items:center;font-weight:800;color:#fff;background:#fff;flex:none}.lp-aud{font-size:20px}.lp-mr.sel{background:linear-gradient(135deg,#8B5CF6,#A78BFA);border-color:#8B5CF6;color:#fff}.lp-mr.sel .lp-mn{background:transparent;border-color:#fff}
  .lp-mr.paired{background:#FFF6CC;border-color:#F3D56B}.lp-mr.paired .lp-mn{background:#F5B301;border-color:#F5B301}.lp-mr.ok{background:#E6F7EA;border-color:#8FD6A5}.lp-mr.ok .lp-mn{background:#22C55E;border-color:#22C55E}.lp-mr.bad{background:#FDEEEE;border-color:#F1B7B7}.lp-mr.bad .lp-mn{background:#EF4444;border-color:#EF4444}
  .lp-mst{text-align:center;font-size:18px;color:#2D1B4E;margin:4px 0 8px}.lp-mst b{color:#7C3AED;font-size:22px}.lp-pl{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:15px}.lp-pl .cp-hz{font-size:22px}
  .lp-auto{text-align:center;color:#8B7BAE;font-size:15px;padding:8px}.lp-three{display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}.lp-three .lp-check{margin:0;flex:1;min-width:220px}.lp-three .lp-reset{height:62px}
  .lp-mcols{position:relative}.lp-lines{position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:0}.lp-mcols>div{position:relative;z-index:1}
  .lp-mr.a{cursor:pointer;height:74px;border-radius:24px;padding:0 14px}.lp-mplay{width:46px;height:46px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#A78BFA,#7C3AED 70%);color:#fff;font-size:18px;cursor:pointer;flex:none}.lp-mw{flex:1;color:#8B5CF6;letter-spacing:1px;font-size:20px;overflow:hidden;white-space:nowrap}
  .lp-dotc{width:22px;height:22px;border-radius:50%;border:2.5px solid #7C3AED;background:#fff;flex:none}.lp-dotc.l{margin-right:6px}.lp-mr.paired .lp-dotc,.lp-mr.sel .lp-dotc{background:#7C3AED}.lp-mr.w b{margin:0 auto}
  .lp-pm .lp-big{font-size:46px;font-weight:800;color:#7C3AED;text-align:center;margin:4px 0 6px}.lp-bub{background:#fff;border:2px solid #E5DEF7;border-radius:24px;padding:10px 14px;text-align:center;font-weight:800;color:#2D1B4E;margin-top:-18px;position:relative}
  .lp-tones{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:10px 0}@media(max-width:860px){.lp-tones{grid-template-columns:1fr 1fr}}
  .lp-tc{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:20px 8px 14px;border-radius:22px;border:3px solid transparent;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.10)}.lp-tc.t0{background:#E3F0FF}.lp-tc.t1{background:#FFE9F0}.lp-tc.t2{background:#E5F8EA}.lp-tc.t3{background:#FFF1E3}
  .lp-tc b{font-size:44px;color:#1F1235}.lp-tc span{background:rgba(255,255,255,.8);border-radius:999px;padding:4px 14px;font-size:16px;font-weight:700;color:#2D1B4E}.lp-tc .lp-radio{margin-top:6px}.lp-tc.sel{border-color:#7C3AED;box-shadow:0 0 0 3px rgba(124,58,237,.2)}.lp-tc.ok{border-color:#22C55E}.lp-tc.bad{border-color:#EF4444}.lp-tc:hover:not(:disabled){border-color:#A78BFA}
  .lp-fr{display:flex;align-items:center;gap:10px;border:1.5px solid #EDE6FB;border-radius:14px;padding:6px 12px;margin-bottom:8px;background:#fff}.lp-fr b{font-size:22px;min-width:50px}.lp-fr span{font-size:13px;color:#4C3A75}
  .lp-in{width:100%;box-sizing:border-box;border:3px solid #7C3AED;border-radius:18px;background:#fff;padding:16px 22px;font-family:var(--font-chinese,inherit);font-size:44px;font-weight:700;color:#2D1B4E;outline:none;margin-bottom:10px}.lp-in.ok{border-color:#22C55E;background:#F0FDF4}.lp-in.bad{border-color:#EF4444;background:#FEF2F2}.lp-in::placeholder{font-size:20px;font-weight:500;color:#A79BC4}
  .lp-chips{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.8);border-radius:18px;padding:10px 12px;margin-bottom:12px}.lp-chiprow{display:flex;gap:10px;flex-wrap:wrap;flex:1}.lp-chip{min-width:62px;height:58px;border-radius:14px;border:2px solid #E5DEF7;background:#fff;font-family:var(--font-chinese,inherit);font-size:34px;font-weight:700;color:#2D1B4E;cursor:pointer;box-shadow:0 3px 8px rgba(124,58,237,.12)}.lp-key{width:58px;height:58px;border-radius:14px;border:2px solid #E5DEF7;background:#fff;font-size:24px;color:#5B21B6;cursor:pointer}
  .lp-stmt{position:relative;text-align:center;background:linear-gradient(120deg,#F6F0FF,#FDF1FA);border-radius:22px;padding:30px 16px 14px;margin:0 0 14px}.lp-stag{position:absolute;left:16px;top:-12px;background:#fff;border:1.5px solid #E5DEF7;border-radius:999px;padding:5px 16px;font-weight:800;color:#2D1B4E}.lp-sz{font-family:var(--font-chinese,inherit);font-size:56px;font-weight:700;color:#2D1B4E}.lp-stmt small{display:block;color:#6B5B8E;font-size:18px}.lp-str{font-size:26px;color:#4C3A75}
  .lp-tfs{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:12px}.lp-tfb{display:flex;align-items:center;justify-content:center;gap:14px;height:86px;border-radius:22px;border:3px solid;font-size:32px;font-weight:800;cursor:pointer}.lp-tfb i{font-style:normal;font-size:38px}.lp-tfb.t{border-color:#86E0A0;background:#EFFBF2;color:#14532D}.lp-tfb.f{border-color:#F9A8C6;background:#FFF0F6;color:#831843}.lp-tfb.sel{box-shadow:0 0 0 4px rgba(124,58,237,.25);transform:translateY(-2px)}.lp-tfb.ok{border-color:#22C55E;box-shadow:0 0 0 4px rgba(34,197,94,.25)}.lp-tfb.bad{border-color:#EF4444;box-shadow:0 0 0 4px rgba(239,68,68,.2)}
  .lp-dhero{position:relative;display:flex;align-items:center;justify-content:center;min-height:300px;border-radius:22px;background:#EFE9FF center/cover no-repeat;margin-bottom:12px}.lp-dhero .lp-speed{position:absolute;bottom:12px;left:50%;transform:translateX(-50%)}.lp-dhero .lp-bigplay{width:110px;height:110px;font-size:44px}
  .lp-qbox{background:rgba(255,255,255,.85);border-radius:20px;padding:12px 16px;margin-bottom:12px}.lp-qq{display:flex;align-items:center;gap:10px;font-size:24px;font-weight:800;color:#2D1B4E;margin-bottom:8px}.lp-qq b{width:44px;height:44px;border-radius:50%;background:#EDE5FF;color:#7C3AED;display:grid;place-items:center}.lp-qsent{font-size:34px;margin:0 0 8px 54px}.lp-tx{text-align:center;font-size:18px;color:#4C3A75;margin-bottom:6px}
  .lp-dopts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.lp-o2.d{min-height:64px}
  .lp-side{width:100%;height:auto;border-radius:16px;margin-top:10px}.lp-py{align-self:flex-start;margin-top:10px}`;
  if (!document.getElementById('lp-style')) { const st = document.createElement('style'); st.id = 'lp-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
