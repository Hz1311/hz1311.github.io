/* practice2.js — per-lesson Practice page (replaces App.renderPractice).
 * Tabs: Vocabulary / Characters / Grammar / Listening / Reading (+ Mixed, Retry mistakes).
 * Questions are generated from the lesson's own data by practice-gen.js.
 * Answers are stored via POST /api/practice/generated (same XP/accuracy rules as other exercises). */
(function () {
  'use strict';
  const App = window.App;
  const PG = window.PracticeGen;
  if (!App || !PG) return;

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };

  const TABS = [
    { key: 'vocab', en: 'Vocabulary', zh: '词汇', icon: 'A', title: 'Vocabulary Practice · 词汇练习' },
    { key: 'flash', en: 'Flashcards', zh: '闪卡', icon: '🗂', title: 'Flashcards · 闪卡' },
    { key: 'chars', en: 'Characters', zh: '汉字', icon: '字', title: 'Characters Practice · 汉字练习' },
    { key: 'look', en: 'Look-alikes', zh: '辨字', icon: '🔍', title: 'Spot the Right Character · 辨字' },
    { key: 'build', en: 'Build the word', zh: '拼词', icon: '🧩', title: 'Build the Word · 用汉字拼词' },
    { key: 'pinyin', en: 'Pinyin', zh: '拼音', icon: 'ā', title: 'Characters & Pinyin · 汉字与拼音' },
    { key: 'find', en: 'Find the word', zh: '找词', icon: '🔎', title: 'Find the Word in the Sentence · 句中找词' },
    { key: 'grammar', en: 'Grammar', zh: '语法', icon: '☰', title: 'Grammar Practice · 语法练习' },
    { key: 'listening', en: 'Listening', zh: '听力', icon: '🎧', title: 'Listening Practice · 听力练习' },
    { key: 'reading', en: 'Reading', zh: '阅读', icon: '📖', title: 'Reading Practice · 阅读理解' },
    { key: 'speaking', en: 'Speaking', zh: '口语', icon: '🎤', title: 'Speaking Practice · 口语练习' },
    { key: 'translate', en: 'Translate', zh: '翻译', icon: '🔤', title: 'Translate · HSK 1 翻译练习' },
  ];
  const LETTERS = ['A', 'B', 'C', 'D'];
  const TAB_MASCOT = { vocab: 'learning', flash: 'learning', build: 'practice', look: 'idea', pinyin: 'practice', find: 'thinking', chars: 'practice', grammar: 'idea', translate: 'learning', listening: 'listening', reading: 'learning', mixed: 'practice', retry: 'thinking' };
  const mascotImg = (name, h) => `<img src="/assets/mascot/${name}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  // Mascot reacts to the learner: cheers a right answer, sympathises with a wrong one.
  function cheerText() {
    const q = S.qs[S.idx];
    const picked = S.picked[S.idx];
    if (S.finished) return 'Well done! 做得好！';
    if (q && picked != null) return picked === q.answer ? 'Great job! 太棒了！' : 'Almost! Check the answer 再接再厉！';
    if (S.hinted[S.idx] != null) return 'One wrong answer is gone! 少了一个错误选项';
    return 'You can do it! 加油！';
  }

  function currentMascot() {
    const q = S.qs[S.idx];
    const picked = S.picked[S.idx];
    if (S.finished) {
      const { ok } = score();
      const r = S.qs.length ? ok / S.qs.length : 0;
      return r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard';
    }
    if (q && picked != null) return picked === q.answer ? 'like' : 'wrong';
    if (S.hinted[S.idx] != null) return 'idea';
    return TAB_MASCOT[S.tab] || 'practice';
  }

  const S = {
    lessons: [], lessonId: LS.get('pr2_lesson', null), lesson: null, tab: LS.get('pr2_tab', 'vocab'),
    qs: [], idx: 0, picked: {}, hinted: {}, wrong: [],
    view: 'pick', best: LS.get('pr2_best', {}), showPinyin: LS.get('pr2_pinyin', true), showTrans: LS.get('pr2_trans', false), root: null, finished: false, loading: false,
  };

  const CSS = `
  .pr2{--p1:#7C3AED;--p2:#A78BFA;--pk:#F43F8E;color:#2D1B4E}
  .pr2-banner{display:flex;align-items:center;gap:16px;padding:16px 22px;border-radius:22px;background:linear-gradient(120deg,#FCE7F3,#EDE9FE);margin-bottom:14px}
  .pr2-banner h1{margin:0;font-size:30px;color:#6D28D9}.pr2-banner p{margin:2px 0 0;font-size:14px;color:#6B5B8E}.pr2-mascot{flex:none}
  .pr2-bubble{background:#fff;border-radius:16px 16px 16px 4px;padding:8px 14px;font-weight:700;color:#6D28D9;box-shadow:0 3px 10px rgba(124,58,237,.15);max-width:220px;font-size:14px}
  .pr2-tabs{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}
  .pr2-tab{display:flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;border:0;background:#fff;color:#4C3A75;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(124,58,237,.12)}
  .pr2-tab.on{background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;box-shadow:0 6px 16px rgba(124,58,237,.35)}
  .pr2-grid{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px}
  @media(max-width:1350px){.pr2-grid{grid-template-columns:1fr}}
  .pr2-card{background:#fff;border-radius:22px;padding:18px;box-shadow:0 4px 18px rgba(124,58,237,.10)}
  .pr2-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
  .pr2-lesson{padding:9px 14px;border-radius:999px;border:1.5px solid #F9A8D4;background:#FFF1F7;color:#BE185D;font-weight:700;max-width:100%}
  .pr2-bar{flex:1;min-width:120px;height:8px;border-radius:99px;background:#EDE9FE;overflow:hidden}.pr2-bar i{display:block;height:100%;background:linear-gradient(90deg,#7C3AED,#C084FC)}
  .pr2-qhead{display:flex;gap:12px;align-items:flex-start;margin-bottom:10px}
  .pr2-ico{width:44px;height:44px;border-radius:12px;background:#EDE9FE;color:#6D28D9;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;flex:none}
  .pr2-qhead h2{margin:0;font-size:19px}.pr2-qhead p{margin:2px 0 0;font-size:13.5px;color:#6B5B8E}
  .pr2-ico-m{width:68px;height:68px;background:none;border-radius:0;font-size:0}
  .pr2-ico-m img{height:60px;width:auto}
  .pr2-stage{display:flex;gap:14px;align-items:stretch;margin-bottom:12px}
  .pr2-stage-main{flex:1;min-width:0}.pr2-stage-main .pr2-stim,.pr2-stage-main .pr2-pass{margin-bottom:0;height:100%;box-sizing:border-box}
  .pr2-scene{flex:0 0 250px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;background:linear-gradient(160deg,#FDF2F8,#EDE9FE);border-radius:18px;padding:12px}
  .pr2-scene-bubble{position:relative;background:#fff;border-radius:14px;padding:9px 12px;font-size:13px;color:#4C3A75;box-shadow:0 3px 10px rgba(124,58,237,.12);width:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:3px}
  .pr2-scene-bubble:after{content:'';position:absolute;bottom:-8px;left:50%;margin-left:-8px;border:8px solid transparent;border-bottom:0;border-top-color:#fff}
  .pr2-scene-bubble em{font-style:normal;font-size:11px;font-weight:800;color:#F43F8E;text-transform:uppercase;letter-spacing:.4px}
  .pr2-scene-bubble .zh{font-family:var(--font-chinese,inherit);font-size:16px;color:#4C1D95}
  .pr2-clamp{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;color:#6B5B8E}
  @media(max-width:760px){.pr2-stage{flex-direction:column}.pr2-scene{flex:none;flex-direction:row-reverse;align-items:center}.pr2-scene-bubble:after{display:none}}
  .pr2-stim{background:linear-gradient(120deg,#F3E8FF,#FCE7F3);border-radius:18px;padding:18px;display:flex;align-items:center;gap:16px;margin-bottom:12px;flex-wrap:wrap}
  .pr2-play{width:56px;height:56px;border-radius:50%;border:0;background:#C4B5FD;color:#5B21B6;font-size:22px;cursor:pointer;flex:none}
  .pr2-hz{font-family:var(--font-chinese,inherit);font-size:44px;font-weight:800;line-height:1.1}.pr2-py{font-size:17px;color:#6B5B8E}
  .pr2-sent{font-family:var(--font-chinese,inherit);font-size:24px;font-weight:700}
  .pr2-pass{background:#FAF5FF;border-radius:16px;padding:12px 14px;margin-bottom:12px}
  .pr2-pass div{margin:4px 0}.pr2-pass .hz{font-family:var(--font-chinese,inherit);font-size:20px}.pr2-pass small{display:block;color:#6B5B8E}
  .pr2-opt{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:11px 14px;margin-bottom:9px;border-radius:14px;border:1.5px solid #E5DEF7;background:#fff;cursor:pointer;font-size:17px;color:#2D1B4E}
  .pr2-opt b{width:30px;height:30px;border-radius:50%;background:#EDE9FE;color:#6D28D9;display:flex;align-items:center;justify-content:center;flex:none;font-size:14px}
  .pr2-opt:hover:not(:disabled){border-color:#A78BFA;background:#FAF5FF}
  .pr2-opt.sel{border-color:#7C3AED;background:#F3E8FF}.pr2-opt.ok{border-color:#22C55E;background:#F0FDF4}.pr2-opt.bad{border-color:#EF4444;background:#FEF2F2}.pr2-opt.gone{opacity:.35}
  .pr2-expl{background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;padding:10px 12px;font-size:14px;margin:4px 0 8px}
  .pr2-nav{display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap;margin-top:6px}
  .pr2-btn{padding:11px 22px;border-radius:999px;border:1.5px solid #DDD0FA;background:#fff;color:#4C3A75;font-weight:700;cursor:pointer}.pr2-btn:disabled{opacity:.45;cursor:default}
  .pr2-btn.main{background:linear-gradient(135deg,#F43F8E,#FB6FA7);border:0;color:#fff;box-shadow:0 6px 16px rgba(244,63,142,.35)}
  .pr2-side .pr2-card{margin-bottom:14px}.pr2-side h3{margin:0 0 10px;font-size:15px;color:#4C1D95}
  .pr2-ring{width:84px;height:84px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;color:#5B21B6;flex:none}
  .pr2-ring span{background:#fff;width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center}
  .pr2-row{display:flex;gap:12px;align-items:center}.pr2-small{font-size:13px;color:#6B5B8E}
  .pr2-mode{display:block;width:100%;text-align:left;padding:10px 12px;margin-bottom:8px;border-radius:14px;border:1.5px solid #E5DEF7;background:#FAF5FF;cursor:pointer;color:#2D1B4E}
  .pr2-mode b{display:block}.pr2-mode span{font-size:12.5px;color:#6B5B8E}
  .pr2-qn{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
  .pr2-qn button{height:36px;border-radius:50%;border:1.5px solid #DDD0FA;background:#fff;font-weight:700;cursor:pointer;color:#4C3A75}
  .pr2-qn button.cur{background:#7C3AED;color:#fff;border-color:#7C3AED}.pr2-qn button.ok{background:#DCFCE7;border-color:#22C55E}.pr2-qn button.bad{background:#FEE2E2;border-color:#EF4444}
  .pr2-tg{display:flex;justify-content:space-between;align-items:center;margin:6px 0;font-size:13.5px}
  .pr2-tg input{width:40px;height:22px;accent-color:#7C3AED}
  .pr2-lgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
  .pr2-lcard{display:flex;align-items:center;gap:12px;text-align:left;padding:14px;border-radius:20px;border:1.5px solid #E5DEF7;background:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(124,58,237,.08);color:#2D1B4E}
  .pr2-lcard:hover{border-color:#A78BFA;transform:translateY(-2px)}
  .pr2-lno{width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#7C3AED,#A78BFA);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;flex:none}
  .pr2-ltxt{flex:1;min-width:0;display:flex;flex-direction:column}.pr2-ltxt small{color:#7C3AED;font-weight:700}.pr2-ltxt b{font-size:17px;font-family:var(--font-chinese,inherit)}.pr2-ltxt span{font-size:12.5px;color:#6B5B8E}
  .pr2-lbest{font-size:12px;font-weight:700;color:#15803D;flex:none}.pr2-lbest.muted{color:#9CA3AF}
  .pr2-back{margin-bottom:12px}
  .pr2-sum{text-align:center;padding:26px 10px}.pr2-sum h2{font-size:28px;margin:8px 0}`;

  function injectCss() {
    if (document.getElementById('pr2-style')) return;
    const st = document.createElement('style');
    st.id = 'pr2-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function collectLessons() {
    const out = [];
    (App.curriculum || []).forEach((lvl) => (lvl.units || []).forEach((u) => (u.lessons || []).forEach((l) => {
      if (l && l.id) out.push({ id: l.id, no: l.lessonNo, zh: l.titleZh, en: l.titleEn, level: lvl.code });
    })));
    return out;
  }
  const lessonName = (l) => (l ? `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${l.no} · ${l.zh || ''}${l.en ? ' — ' + l.en : ''}` : '');

  async function loadLesson(id) {
    const res = await fetch(`/api/lessons/${encodeURIComponent(id)}`);
    const json = await res.json();
    if (!json.success || !json.data) throw new Error(json.error || 'Lesson not found');
    return json.data;
  }

  function newSession(tab) {
    S.tab = tab;
    LS.set('pr2_tab', tab);
    S.qs = PG.build(S.lesson, tab);
    S.idx = 0; S.picked = {}; S.hinted = {}; S.finished = false; S.fcI = 0; S.fcFlip = false;
    PracticeXP.begin(S);
    if (tab === 'build') bwStart();
  }

  async function selectLesson(id) {
    S.view = 'practice'; S.error = null; S.loading = true; paint();
    try {
      S.lessonId = id; LS.set('pr2_lesson', id);
      S.lesson = await loadLesson(id);
      S.wrong = [];
      newSession(S.tab === 'mixed' || S.tab === 'retry' ? 'vocab' : S.tab);
      if (S.limit && S.qs.length > S.limit) S.qs = S.qs.slice(0, S.limit); // Home "Daily Challenge": just 10 questions
      S.limit = 0;
    } catch (e) {
      S.lesson = null; S.qs = [];
      S.error = e.message;
    }
    S.loading = false; paint();
  }

  // Tab icon box: the mascot (reacting to the answer when a question is on screen).
  function tabIcon(t, live) {
    const name = live ? currentMascot() : (TAB_MASCOT[t.key] || 'practice');
    return `<div class="pr2-ico pr2-ico-m">${mascotImg(name, 60)}</div>`;
  }

  // Context panel beside the question: mascot + a short description of the lesson / dialogue scene.
  function sceneHtml(q) {
    const L = S.lesson || {};
    const clamp = (t, n) => { const x = String(t || '').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x; };
    let title = 'Lesson context 课文情境';
    const lines = [];
    if (q.scene && (q.scene.topic || q.scene.text)) {
      title = 'Scene 场景';
      if (q.scene.topic) lines.push(`<b class="zh">${esc(q.scene.topic)}</b>`);
      const who = [...new Set((q.passage || []).map((l) => l.speaker).filter(Boolean))];
      if (who.length) lines.push(`<span>Speakers: ${esc(who.join(' · '))}</span>`);
      if (q.scene.text) lines.push(`<span class="pr2-clamp">${esc(clamp(q.scene.text, 150))}</span>`);
    } else {
      if (L.titleZh) lines.push(`<b class="zh">${esc(`${L.lessonNo != null ? 'L' + L.lessonNo + ' · ' : ''}${L.titleZh}`)}</b>`);
      if (L.titleEn) lines.push(`<span>${esc(L.titleEn)}</span>`);
      if (L.summary) lines.push(`<span class="pr2-clamp">${esc(clamp(L.summary, 150))}</span>`);
    }
    if (!lines.length) return '';
    return `<div class="pr2-scene"><div class="pr2-scene-bubble"><em>${title}</em>${lines.join('')}</div>${mascotImg(currentMascot(), 124)}</div>`;
  }

  function stimulus(q) {
    if (q.stim) {
      const say = q.speak ? `<button type="button" class="pr2-play" data-act="say" aria-label="Play audio">🔊</button>` : '';
      const latin = !q.stim.small && !/[㐀-鿿]/.test(q.stim.big);
      const big = q.stim.small ? `<div class="pr2-sent">${esc(q.stim.big)}</div>` : `<div class="pr2-hz" ${latin ? 'style="font-size:32px;"' : ''}>${esc(q.stim.big)}</div>`;
      const sub = q.stim.sub && (!q.stim.small || S.showPinyin) ? `<div class="pr2-py">${esc(q.stim.sub)}</div>` : '';
      const trans = q.stim.small && S.showTrans && q.translation ? `<div class="pr2-py">${esc(q.translation)}</div>` : '';
      return `<div class="pr2-stim">${say}<div>${big}${sub}${trans}</div></div>`;
    }
    const say = q.speak ? `<button type="button" class="pr2-play" data-act="say" aria-label="Play audio">🔊</button>` : '';
    const trans = S.showTrans && q.translation ? `<div class="pr2-py">${esc(q.translation)}</div>` : '';
    if (q.tab === 'vocab') {
      return `<div class="pr2-stim">${say}<div>${S.showPinyin ? `<div class="pr2-py">${esc(q.pinyin)}</div>` : ''}<div class="pr2-hz">${esc(q.hanzi)}</div></div></div>`;
    }
    if (q.tab === 'chars') {
      return `<div class="pr2-stim">${say}<div><div class="pr2-hz" style="font-size:30px;">${esc(q.pinyin)}</div><div class="pr2-py">${esc(q.meaning)}</div></div></div>`;
    }
    if (q.tab === 'grammar') {
      return `<div class="pr2-stim">${say}<div><div class="pr2-sent">${esc(q.sentence)}</div>${S.showPinyin && q.sentencePinyin ? `<div class="pr2-py">${esc(q.sentencePinyin)}</div>` : ''}${trans}</div></div>`;
    }
    if (q.tab === 'listening') {
      return `<div class="pr2-stim">${say}<div class="pr2-py">Tap to listen. You can replay as often as you like.</div></div>`;
    }
    const passage = (q.passage || []).map((l) => `<div><b>${esc(l.speaker)}${l.speaker ? ':' : ''}</b>
      <span class="hz">${l.blank ? '＿＿＿＿' : esc(l.hanzi)}</span>${S.showPinyin && !l.blank ? `<small>${esc(l.pinyin)}</small>` : ''}${S.showTrans && !l.blank && l.en ? `<small>${esc(l.en)}</small>` : ''}</div>`).join('');
    const prompt = q.prompt && !q.passage ? `<div class="pr2-sent" style="margin-bottom:12px;">${esc(q.prompt)}</div>` : '';
    return (passage ? `<div class="pr2-pass">${passage}</div>` : '') + prompt;
  }

  function optionsHtml(q) {
    const picked = S.picked[S.idx];
    const gone = S.hinted[S.idx];
    return q.options.map((o, k) => {
      let cls = '';
      if (picked != null) cls = k === q.answer ? 'ok' : k === picked ? 'bad' : '';
      else if (gone === k) cls = 'gone';
      return `<button type="button" class="pr2-opt ${cls}" data-act="pick" data-k="${k}" ${picked != null || gone === k ? 'disabled' : ''}><b>${LETTERS[k]}</b><span>${esc(o)}</span></button>`;
    }).join('');
  }

  // ---- Flashcards tab: the lesson's words as flip cards (known cards are remembered in this browser) ----
  const fcAll = () => LS.get('pr2_fc', {});
  const fcState = () => { const all = fcAll(); const st = all[S.lessonId] || { known: {}, only: false, front: 'zh' }; return st; };
  const fcSave = (st) => { const all = fcAll(); all[S.lessonId] = { known: st.known, only: st.only, front: st.front }; LS.set('pr2_fc', all); };
  const fcWords = () => ((S.lesson && S.lesson.vocabList) || []).filter((w) => w.hanzi && w.pinyin);
  const fcShort = (w) => String(w.meaningEn || w.meaningVi || '').split(/[;；]/)[0].trim();
  const fcDeck = (st, ws) => ws.map((w, i) => i).filter((i) => !st.only || !st.known[i]);
  function flashPanel() {
    const ws = fcWords(), st = fcState(), t = TABS.find((x) => x.key === 'flash');
    const head = `<div class="pr2-qhead">${tabIcon(t)}<div><h2>${t.title}</h2><p>Flip each card, say the word, then mark whether you know it.<br>翻卡、朗读，再标记是否已经记住。</p></div></div>`;
    if (ws.length < 1) return `<div class="pr2-card">${head}<p>This lesson has no words yet.</p></div>`;
    const deck = fcDeck(st, ws), known = Object.keys(st.known).length;
    const opts = `<div class="pr2-nav" style="justify-content:flex-start;margin:0 0 10px;"><button type="button" class="pr2-btn" data-act="fc-front">⇄ Front: ${st.front === 'zh' ? 'Chinese' : 'English'}</button>
      <button type="button" class="pr2-btn" data-act="fc-only">${st.only ? '☑' : '☐'} Only unknown 只练没记住的</button><button type="button" class="pr2-btn" data-act="fc-reset">↺ Reset 重置</button></div>`;
    if (!deck.length) return `<div class="pr2-card">${head}${opts}<div class="pr2-sum"><h2>All ${ws.length} words known! 🌟</h2><p class="pr2-small">Press “Reset” to start again.</p></div></div>`;
    const i = Math.min(S.fcI || 0, deck.length - 1), w = ws[deck[i]], zhFront = st.front === 'zh';
    const front = zhFront ? `<div class="pr2-hz">${esc(w.hanzi)}</div>` : `<div class="pr2-sent">${esc(fcShort(w))}</div>`;
    const back = `<div class="pr2-py" style="font-size:24px;">${esc(w.pinyin)}</div>${zhFront ? `<div class="pr2-sent">${esc(fcShort(w))}</div>` : `<div class="pr2-hz">${esc(w.hanzi)}</div>`}
      ${w.exampleZh ? `<div class="pr2-small" style="margin-top:6px;">${esc(w.exampleZh)}${w.exampleEn ? '<br>' + esc(w.exampleEn) : ''}</div>` : ''}`;
    return `<div class="pr2-card">${head}${opts}
      <div class="pr2-stim" data-act="fc-flip" style="min-height:200px;justify-content:center;flex-direction:column;text-align:center;cursor:pointer;gap:8px;">${front}${S.fcFlip ? back : '<div class="pr2-small">Tap to flip · 点击翻面</div>'}</div>
      <div class="pr2-nav" style="justify-content:center;gap:10px;"><button type="button" class="pr2-btn" data-act="fc-say">🔊 Listen</button><button type="button" class="pr2-btn" data-act="fc-prev">‹ Prev</button>
        <button type="button" class="pr2-btn" data-act="fc-again">Again ↻</button><button type="button" class="pr2-btn main" data-act="fc-know">I know it ✓</button></div>
      <p class="pr2-small" style="text-align:center;">Card ${i + 1} / ${deck.length} · known ${known} / ${ws.length}</p></div>`;
  }
  function flashAct(act) {
    const ws = fcWords(), st = fcState(); if (!ws.length) return;
    const deck = fcDeck(st, ws); const i = Math.min(S.fcI || 0, Math.max(deck.length - 1, 0)); const cur = deck[i];
    if (act === 'fc-flip') S.fcFlip = !S.fcFlip;
    else if (act === 'fc-say') { const w = ws[cur]; if (w) App.playAudio(w.hanzi); return; }
    else if (act === 'fc-front') { st.front = st.front === 'zh' ? 'en' : 'zh'; S.fcFlip = false; }
    else if (act === 'fc-only') { st.only = !st.only; S.fcI = 0; S.fcFlip = false; }
    else if (act === 'fc-reset') { st.known = {}; st.only = false; S.fcI = 0; S.fcFlip = false; }
    else if (act === 'fc-prev' && deck.length) { S.fcI = (i - 1 + deck.length) % deck.length; S.fcFlip = false; }
    else if (act === 'fc-know' || act === 'fc-again') {
      if (act === 'fc-know') st.known[cur] = 1; else delete st.known[cur];
      const nd = fcDeck(st, ws); S.fcI = nd.length ? ((act === 'fc-know' && st.only ? i : i + 1) % nd.length) : 0; S.fcFlip = false;
    }
    fcSave(st); paint();
  }

  // ---- Build the word: tap characters in order to spell the word shown as pinyin + meaning ----
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const HANCH = /[㐀-鿿]/;
  function bwStart() {
    const ws = ((S.lesson && S.lesson.vocabList) || []).filter((w) => w.hanzi && w.pinyin && HANCH.test(w.hanzi));
    const pool = [...new Set(ws.flatMap((w) => Array.from(w.hanzi).filter((c) => HANCH.test(c))))];
    const items = shuf(ws.filter((w) => { const n = Array.from(w.hanzi).length; return n >= 2 && n <= 4; })).slice(0, 10).map((w) => {
      const chars = Array.from(w.hanzi), decoys = shuf(pool.filter((c) => !chars.includes(c))).slice(0, 2);
      return { h: w.hanzi, p: w.pinyin, m: String(w.meaningEn || w.meaningVi || '').split(/[;；]/)[0].trim(), tiles: shuf(chars.concat(decoys)) };
    });
    S.bw = { items, i: 0, seq: [], res: {} };
  }
  const bwBuilt = () => S.bw.seq.map((t) => S.bw.items[S.bw.i].tiles[t]).join('');
  function bwPanel() {
    const t = TABS.find((x) => x.key === 'build'), B = S.bw;
    const head = `<div class="pr2-qhead">${tabIcon(t)}<div><h2>${t.title}</h2><p>Tap the characters in the right order to write the word.<br>按正确顺序点选汉字，拼出这个词。</p></div></div>`;
    if (!B || B.items.length < 2) return `<div class="pr2-card">${head}<p>This lesson does not have enough multi-character words yet.</p></div>`;
    if (B.done) { const ok = Object.values(B.res).filter((r) => r === 'ok').length;
      return `<div class="pr2-card pr2-sum"><h2>${ok} / ${B.items.length} correct 答对</h2><p class="pr2-small">+${S.xp} XP · max ${PracticeXP.MAX} per set 每组最多${PracticeXP.MAX}</p><div class="pr2-nav" style="justify-content:center;"><button type="button" class="pr2-btn main" data-act="bw-reset">↺ Try again</button></div></div>`; }
    const it = B.items[B.i], res = B.res[B.i], built = bwBuilt(), pct = Math.round((B.i / B.items.length) * 100);
    const tiles = it.tiles.map((c, k) => `<button type="button" class="pr2-opt" style="width:auto;display:inline-flex;font-size:30px;margin:4px;" data-act="bw-tile" data-k="${k}" ${B.seq.includes(k) || res ? 'disabled' : ''}>${esc(c)}</button>`).join('');
    return `<div class="pr2-card"><div class="pr2-top"><span class="pr2-small">Word ${B.i + 1} / ${B.items.length}</span><div class="pr2-bar"><i style="width:${pct}%"></i></div><b>${pct}%</b></div>${head}
      <div class="pr2-stim"><button type="button" class="pr2-play" data-act="bw-say" aria-label="Play audio">🔊</button><div><div class="pr2-hz" style="font-size:26px;">${esc(it.p)}</div><div class="pr2-py">${esc(it.m)}</div></div></div>
      <div class="pr2-stim" style="min-height:64px;justify-content:center;"><span class="pr2-hz">${built ? esc(built) : '<span class="pr2-small">…</span>'}</span>${res === 'ok' ? '<b style="color:#16A34A;font-size:24px;"> ✓</b>' : res === 'bad' ? `<b style="color:#DC2626;font-size:18px;"> ✗ → ${esc(it.h)}</b>` : ''}</div>
      <div>${tiles}</div>
      <div class="pr2-nav"><button type="button" class="pr2-btn" data-act="bw-undo" ${B.seq.length && !res ? '' : 'disabled'}>⌫ Undo</button>
        <button type="button" class="pr2-btn main" data-act="bw-next" ${res ? '' : 'disabled'}>${B.i === B.items.length - 1 ? 'Finish 完成' : 'Next 下一个'} ›</button></div></div>`;
  }
  function bwAct(act, k) {
    const B = S.bw; if (!B) return;
    const it = B.items[B.i];
    if (act === 'bw-say') { if (it) App.playAudio(it.h); return; }
    if (act === 'bw-reset') { PracticeXP.begin(S); bwStart(); paint(); return; }
    if (act === 'bw-undo') { if (!B.res[B.i]) B.seq.pop(); }
    else if (act === 'bw-tile' && !B.res[B.i] && !B.seq.includes(k)) {
      B.seq.push(k);
      if (B.seq.length === Array.from(it.h).length) {
        const ok = bwBuilt() === it.h; B.res[B.i] = ok ? 'ok' : 'bad'; S.xp = PracticeXP.add(S.xp, ok, S);
        fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          questionId: `gen:${S.lessonId}:build:${it.h}`, lessonId: S.lessonId, skill: 'chars', isCorrect: ok, prompt: `${it.p} (${it.m})`, options: [it.h], correctAnswer: it.h, userAnswer: bwBuilt(), ...PracticeXP.stamp(S) }) })
          .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
      }
    } else if (act === 'bw-next' && B.res[B.i]) { if (B.i < B.items.length - 1) { B.i++; B.seq = []; } else B.done = true; }
    paint();
  }

  function questionPanel() {
    if (S.tab === 'flash' && S.lesson && !S.loading && !S.error) return flashPanel();
    if (S.tab === 'build' && S.lesson && !S.loading && !S.error) return bwPanel();
    const t = TABS.find((x) => x.key === S.qs[S.idx]?.tab) || TABS.find((x) => x.key === S.tab) || TABS[0];
    if (S.loading) return '<div class="pr2-card">Loading questions…</div>';
    if (S.error) return `<div class="pr2-card">Could not load this lesson: ${esc(S.error)}</div>`;
    if (!S.qs.length) return `<div class="pr2-card"><div class="pr2-qhead">${tabIcon(t)}<div><h2>${t.title}</h2></div></div>
      <p>This lesson does not have enough content for this kind of question yet. Try another tab or another lesson.</p></div>`;
    if (S.finished) return summaryPanel();
    const q = S.qs[S.idx];
    const picked = S.picked[S.idx];
    const pct = Math.round(((S.idx + (picked != null ? 1 : 0)) / S.qs.length) * 100);
    const expl = picked != null && q.explain ? `<div class="pr2-expl">💡 ${esc(q.explain)}</div>` : '';
    const last = S.idx === S.qs.length - 1;
    return `<div class="pr2-card">
      <div class="pr2-top">
        <select class="pr2-lesson" data-act="lesson" aria-label="Lesson">${S.lessons.map((l) => `<option value="${esc(l.id)}" ${l.id === S.lessonId ? 'selected' : ''}>${esc(lessonName(l))}</option>`).join('')}</select>
        <span class="pr2-small">Question ${S.idx + 1} / ${S.qs.length}</span><div class="pr2-bar"><i style="width:${pct}%"></i></div><b>${pct}%</b>
      </div>
      <div class="pr2-qhead">${tabIcon(t, true)}<div><h2>${t.title}</h2><p>${esc(q.instruction[0])}<br>${esc(q.instruction[1])}</p></div></div>
      <div class="pr2-stage"><div class="pr2-stage-main">${stimulus(q)}</div>${sceneHtml(q)}</div>
      ${optionsHtml(q)}${expl}
      <div class="pr2-nav">
        <button type="button" class="pr2-btn" data-act="prev" ${S.idx === 0 ? 'disabled' : ''}>‹ Previous 上一题</button>
        <button type="button" class="pr2-btn" data-act="hint" ${picked != null ? 'disabled' : ''}>💡 Hint 提示</button>
        <button type="button" class="pr2-btn main" data-act="next">${last ? 'Finish 完成' : 'Next 下一题'} ›</button>
      </div></div>`;
  }

  function score() {
    const done = Object.keys(S.picked).length;
    const ok = S.qs.filter((q, i) => S.picked[i] === q.answer).length;
    return { done, ok };
  }

  function summaryPanel() {
    const { ok } = score();
    const next = S.lessons[S.lessons.findIndex((l) => l.id === S.lessonId) + 1];
    return `<div class="pr2-card pr2-sum"><div style="display:flex;justify-content:center;">${mascotImg(currentMascot(), 130)}</div>
      <h2>${ok} / ${S.qs.length} correct 答对</h2><p class="pr2-small">+${S.xp} XP · ${S.qs.length - ok} to review</p>
      <div class="pr2-nav" style="justify-content:center;gap:12px;">
        <button type="button" class="pr2-btn" data-act="again">↺ Try again</button>
        ${S.wrong.length ? '<button type="button" class="pr2-btn" data-act="retry">Retry mistakes</button>' : ''}
        ${next ? `<button type="button" class="pr2-btn main" data-act="nextlesson" data-id="${esc(next.id)}">Next lesson ›</button>` : ''}
      </div></div>`;
  }

  function sidePanel() {
    if (S.tab === 'build' && S.bw) {
      const B = S.bw, ok = Object.values(B.res).filter((r) => r === 'ok').length, done = Object.keys(B.res).length, pct = B.items.length ? Math.round(done / B.items.length * 100) : 0;
      const cur = S.lessons.find((l) => l.id === S.lessonId);
      return `<div class="pr2-side"><div class="pr2-card"><h3>Practice Progress 练习进度</h3><div class="pr2-row"><div class="pr2-ring" style="background:conic-gradient(#7C3AED ${pct * 3.6}deg,#EDE9FE 0)"><span>${pct}%</span></div>
        <div><b style="font-size:20px;">${done} / ${B.items.length}</b><div class="pr2-small">Words built 已完成</div><div class="pr2-small">${ok} correct</div></div></div></div>
        <div class="pr2-card"><h3>Current Practice 本次练习</h3><div class="pr2-small"><b>${esc(cur ? lessonName(cur) : '')}</b><br>Build the word 拼词</div></div></div>`;
    }
    if (S.tab === 'flash') {
      const ws = fcWords(), known = Object.keys(fcState().known).length, pct = ws.length ? Math.round(known / ws.length * 100) : 0;
      const cur = S.lessons.find((l) => l.id === S.lessonId);
      return `<div class="pr2-side"><div class="pr2-card"><h3>Words known 已记住</h3><div class="pr2-row"><div class="pr2-ring" style="background:conic-gradient(#7C3AED ${pct * 3.6}deg,#EDE9FE 0)"><span>${pct}%</span></div>
        <div><b style="font-size:20px;">${known} / ${ws.length}</b><div class="pr2-small">Saved in this browser</div></div></div></div>
        <div class="pr2-card"><h3>Current Practice 本次练习</h3><div class="pr2-small"><b>${esc(cur ? lessonName(cur) : '')}</b><br>Flashcards 闪卡</div></div></div>`;
    }
    const { done, ok } = score();
    const total = S.qs.length || 1;
    const pct = Math.round((done / total) * 100);
    const cur = S.lessons.find((l) => l.id === S.lessonId);
    const t = TABS.find((x) => x.key === S.tab);
    const nav = S.qs.map((q, i) => `<button type="button" data-act="goto" data-i="${i}" class="${i === S.idx ? 'cur' : S.picked[i] == null ? '' : S.picked[i] === q.answer ? 'ok' : 'bad'}">${i + 1}</button>`).join('');
    return `<div class="pr2-side">
      <div class="pr2-card"><h3>Practice Progress 练习进度</h3><div class="pr2-row">
        <div class="pr2-ring" style="background:conic-gradient(#7C3AED ${pct * 3.6}deg,#EDE9FE 0)"><span>${pct}%</span></div>
        <div><b style="font-size:20px;">${done} / ${S.qs.length}</b><div class="pr2-small">Questions completed 已完成题目</div><div class="pr2-small">${ok} correct</div></div></div></div>
      <div class="pr2-card"><h3>Current Practice 本次练习</h3><div class="pr2-small"><b>${esc(cur ? lessonName(cur) : '')}</b><br>${t ? `${t.en} ${t.zh}` : S.tab === 'mixed' ? 'Mixed 综合练习' : 'Retry 错题重做'} · ${S.qs.length} questions</div></div>
      <div class="pr2-card"><h3>Other Practice Modes 更多练习</h3>
        <button type="button" class="pr2-mode" data-act="mixed"><b>Mixed Practice 综合练习</b><span>All topics from this lesson 本课所有题型</span></button>
        <button type="button" class="pr2-mode" data-act="retry" ${S.wrong.length ? '' : 'disabled'}><b>Retry mistakes 错题重做</b><span>${S.wrong.length} question(s) answered wrong this session</span></button></div>
      <div class="pr2-card"><h3>Question Navigation 题目导航</h3><div class="pr2-qn">${nav}</div></div>
      <div class="pr2-card"><h3>Settings 设置</h3>
        <label class="pr2-tg">Show Pinyin 显示拼音<input type="checkbox" data-act="tg-pinyin" ${S.showPinyin ? 'checked' : ''}></label>
        <label class="pr2-tg">Show Translation 显示翻译<input type="checkbox" data-act="tg-trans" ${S.showTrans ? 'checked' : ''}></label></div></div>`;
  }

  function pickerHtml() {
    const cards = S.lessons.map((l) => {
      const b = S.best[l.id];
      const label = /^found/i.test(l.id) ? 'Foundation' : 'Lesson';
      return `<button type="button" class="pr2-lcard" data-act="open" data-id="${esc(l.id)}">
        <span class="pr2-lno">${esc(l.no)}</span>
        <span class="pr2-ltxt"><small>${label} ${esc(l.no)}</small><b>${esc(l.zh || '')}</b><span>${esc(l.en || '')}</span></span>
        ${b ? `<span class="pr2-lbest" title="Best score">${b.ok === b.total ? '🌟' : '✅'} ${b.ok}/${b.total}</span>` : '<span class="pr2-lbest muted">New</span>'}</button>`;
    }).join('');
    return `<div class="pr2"><div class="pr2-banner"><div class="pr2-mascot">${mascotImg('hello', 96)}</div><div><h1>Practice 练习</h1>
      <p>Choose a lesson to practise. Each lesson has Flashcards, Vocabulary, Characters, Look-alikes, Build-the-word, Pinyin, Find-the-word, Grammar, Listening and Reading practice.<br>选择一课，开始该课的练习。</p></div></div>
      <div class="pr2-lgrid">${cards}</div></div>`;
  }

  function paint() {
    if (!S.root) return;
    if (S.view === 'pick') {
      if (App.practiceOverview) {
        App.practiceOverview.mount(S.root, { lessons: S.lessons, lessonId: S.lessonId,
          onOpen: (tab, id) => { S.tab = tab; LS.set('pr2_tab', tab); selectLesson(id); } });
      } else S.root.innerHTML = pickerHtml();
      return;
    }
    // Vocabulary tab = the dedicated screen in vocab-practice.js (5 modes, one question per screen).
    if (S.tab === 'vocab' && App.vocabPractice) {
      App.vocabPractice.mount(S.root, {
        lessons: S.lessons, lessonId: S.lessonId, lesson: S.lesson, loading: S.loading, error: S.error,
        onLesson: selectLesson,
        onOverview: () => { S.view = 'pick'; paint(); },
        onAll: () => { S.tab = 'flash'; if (S.lesson) newSession('flash'); paint(); },
      });
      return;
    }
    // HSK Exam = mock tests built from the level's lessons (exam-practice.js).
    if (S.tab === 'exam' && App.examPractice) {
      App.examPractice.mount(S.root, { lessons: S.lessons, lessonId: S.lessonId, onOverview: () => { S.view = 'pick'; paint(); } });
      return;
    }
    // Translate tab = HSK 1 translation drills by topic (translate-practice.js).
    if (S.tab === 'translate' && App.translatePractice) {
      App.translatePractice.mount(S.root, { lessons: S.lessons, lessonId: S.lessonId, onOverview: () => { S.view = 'pick'; paint(); } });
      return;
    }
    // Speaking tab = the dedicated screen in speaking-practice.js (6 modes, microphone).
    if (S.tab === 'speaking' && App.speakingPractice) {
      App.speakingPractice.mount(S.root, {
        lessons: S.lessons, lessonId: S.lessonId, lesson: S.lesson, loading: S.loading, error: S.error,
        onLesson: selectLesson,
        onOverview: () => { S.view = 'pick'; paint(); },
        onAll: () => { S.tab = 'vocab'; if (S.lesson) newSession('vocab'); paint(); },
      });
      return;
    }
    // Reading tab = the dedicated screen in reading-practice.js (6 modes).
    if (S.tab === 'reading' && App.readingPractice) {
      App.readingPractice.mount(S.root, {
        lessons: S.lessons, lessonId: S.lessonId, lesson: S.lesson, loading: S.loading, error: S.error,
        onLesson: selectLesson,
        onOverview: () => { S.view = 'pick'; paint(); },
        onAll: () => { S.tab = 'vocab'; if (S.lesson) newSession('vocab'); paint(); },
      });
      return;
    }
    // Listening tab = the dedicated screen in listen-practice.js (Listen & Choose first).
    if (S.tab === 'listening' && App.listenPractice) {
      App.listenPractice.mount(S.root, {
        lessons: S.lessons, lessonId: S.lessonId, lesson: S.lesson, loading: S.loading, error: S.error,
        onLesson: selectLesson,
        onOverview: () => { S.view = 'pick'; paint(); },
        onAll: () => { S.tab = 'reading'; if (S.lesson) newSession('reading'); paint(); },
      });
      return;
    }
    // Grammar tab = the dedicated screen in grammar-practice.js (Fill in the Blank first).
    if (S.tab === 'grammar' && App.grammarPractice) {
      App.grammarPractice.mount(S.root, {
        lessons: S.lessons, lessonId: S.lessonId, lesson: S.lesson, loading: S.loading, error: S.error,
        onLesson: selectLesson,
        onOverview: () => { S.view = 'pick'; paint(); },
        onAll: () => { S.tab = 'listening'; if (S.lesson) newSession('listening'); paint(); },
      });
      return;
    }
    // Characters tab = the dedicated screen in char-practice.js (Radical Recognition first).
    if (S.tab === 'chars' && App.charPractice) {
      App.charPractice.mount(S.root, {
        lessons: S.lessons, lessonId: S.lessonId, lesson: S.lesson, loading: S.loading, error: S.error,
        onLesson: selectLesson,
        onOverview: () => { S.view = 'pick'; paint(); },
        onAll: () => { S.tab = 'look'; if (S.lesson) newSession('look'); paint(); },
      });
      return;
    }
    const tabs = TABS.map((t) => `<button type="button" class="pr2-tab ${t.key === S.tab ? 'on' : ''}" data-act="tab" data-tab="${t.key}"><span>${t.icon}</span>${t.en} ${t.zh}</button>`).join('');
    S.root.innerHTML = `<div class="pr2">
      <div class="pr2-banner"><div class="pr2-mascot">${mascotImg(currentMascot(), 96)}</div><div class="pr2-bubble">${esc(cheerText())}</div><div><h1>Practice 练习</h1>
        <p>Check your learning with interactive exercises.<br>通过多种题型自测所学内容，巩固知识。</p></div></div>
      <button type="button" class="pr2-btn pr2-back" data-act="back">‹ All lessons 全部课程</button>
      <div class="pr2-tabs">${tabs}</div>
      <div class="pr2-grid"><div>${questionPanel()}</div>${sidePanel()}</div></div>`;
  }

  async function record(q, k) {
    S.xp = PracticeXP.add(S.xp, k === q.answer, S);
    try {
      await fetch('/api/practice/generated', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: q.id, lessonId: S.lessonId, skill: q.tab, isCorrect: k === q.answer,
          prompt: q.hanzi || q.sentence || q.pinyin || q.prompt || (q.speak ? '(audio)' : ''),
          options: q.options, correctAnswer: q.options[q.answer], userAnswer: q.options[k], ...PracticeXP.stamp(S),
        }),
      });
      if (App.fetchProgress) App.fetchProgress();
    } catch (e) { console.warn('Could not save practice answer', e); }
  }

  const active = () => S.root && S.root.querySelector('.pr2');

  function onClick(e) {
    if (!active()) return;
    const el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
    if (el.dataset.act.indexOf('fc-') === 0) { flashAct(el.dataset.act); return; }
    if (el.dataset.act.indexOf('bw-') === 0) { bwAct(el.dataset.act, Number(el.dataset.k)); return; }
    const q = S.qs[S.idx];
    switch (el.dataset.act) {
      case 'open': selectLesson(el.dataset.id); break;
      case 'back': S.view = 'pick'; paint(); break;
      case 'tab': if (S.lesson) { newSession(el.dataset.tab); paint(); } break;
      case 'say': if (q && q.speak) App.playAudio(q.speak); break;
      case 'pick': {
        const k = Number(el.dataset.k);
        if (!q || S.picked[S.idx] != null) break;
        S.picked[S.idx] = k;
        if (k !== q.answer && !S.wrong.some((w) => w.id === q.id)) S.wrong.push(q);
        record(q, k);
        paint();
        break;
      }
      case 'hint': {
        if (!q || S.picked[S.idx] != null || S.hinted[S.idx] != null) break;
        const wrongIdx = q.options.map((_, k) => k).filter((k) => k !== q.answer);
        S.hinted[S.idx] = wrongIdx[Math.floor(Math.random() * wrongIdx.length)];
        paint();
        if (q.hint) App.showToast && App.showToast('💡 ' + q.hint);
        break;
      }
      case 'prev': if (S.idx > 0) { S.idx--; paint(); } break;
      case 'next':
        if (S.idx < S.qs.length - 1) S.idx++;
        else {
          S.finished = true;
          if (S.tab !== 'retry') {
            const { ok } = score();
            const prev = S.best[S.lessonId];
            if (!prev || ok / S.qs.length >= prev.ok / prev.total) { S.best[S.lessonId] = { ok, total: S.qs.length }; LS.set('pr2_best', S.best); }
          }
        }
        paint();
        break;
      case 'goto': S.idx = Number(el.dataset.i); paint(); break;
      case 'again': newSession(S.tab === 'retry' ? 'vocab' : S.tab); paint(); break;
      case 'mixed': if (S.lesson) { newSession('mixed'); S.tab = 'mixed'; paint(); } break;
      case 'retry': if (S.wrong.length) {
        S.qs = S.wrong.slice(); S.wrong = []; S.tab = 'retry'; S.idx = 0; S.picked = {}; S.hinted = {}; S.finished = false; paint();
      } break;
      case 'nextlesson': selectLesson(el.dataset.id); break;
      default: break;
    }
  }

  function onChange(e) {
    if (!active()) return;
    const act = e.target.dataset && e.target.dataset.act;
    if (act === 'lesson') selectLesson(e.target.value);
    else if (act === 'tg-pinyin') { S.showPinyin = e.target.checked; LS.set('pr2_pinyin', S.showPinyin); paint(); }
    else if (act === 'tg-trans') { S.showTrans = e.target.checked; LS.set('pr2_trans', S.showTrans); paint(); }
  }

  App.renderPractice = async function (container) {
    injectCss();
    if (App.stopPracticeTimer) App.stopPracticeTimer();
    S.root = container;
    container.onclick = onClick;
    container.onchange = onChange;
    // Foundation 1 (Initials & Finals) and 2 (Stroke Order) are hidden from Practice; they have no word/sentence content to quiz.
    const HIDDEN_LESSONS = new Set(['foundation-l1', 'foundation-l2']);
    S.lessons = collectLessons().filter((l) => (/^hsk3c1/i.test(l.id) || /^found/i.test(l.id)) && !HIDDEN_LESSONS.has(l.id));
    if (!S.lessons.length) { container.innerHTML = '<div class="app-card">No lessons available yet.</div>'; return; }
    if (!S.lessons.some((l) => l.id === S.lessonId)) S.lessonId = (S.lessons.find((l) => /^hsk3c1/i.test(l.id)) || S.lessons[0]).id;
    if (!TABS.some((t) => t.key === S.tab)) S.tab = 'vocab';
    S.error = null;
    S.view = 'pick';
    // Home screen shortcuts (Quick Practice tiles, Daily Challenge) ask for a tab directly: App.practiceDeepLink = { tab, lessonId }
    const dl = App.practiceDeepLink; App.practiceDeepLink = null;
    if (dl && (dl.tab === 'exam' || TABS.some((t) => t.key === dl.tab))) {
      S.tab = dl.tab; LS.set('pr2_tab', dl.tab);
      S.limit = Number(dl.limit) > 0 ? Number(dl.limit) : 0;
      selectLesson(S.lessons.some((l) => l.id === dl.lessonId) ? dl.lessonId : S.lessonId);
      return;
    }
    paint();
  };
})();
