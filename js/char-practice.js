/* char-practice.js — Practice › Characters 汉字 (hub + Radical Recognition 部首识别 + Character Breakdown 汉字拆解).
 * Mounted by practice2.js when the Characters tab is open: App.charPractice.mount(host, ctx).
 * Character data comes from the app's own dictionary (/api/hanzi/:char, /api/radicals/:n/characters); Make Me a Hanzi gives the
 * sound / meaning role of components (app data, not the textbook). The other four modes of the design are "Coming soon".
 * Shares the look and the rules (3 hearts, -10 XP per heart, min. 20 questions, back button, sound effects) with Vocabulary practice. */
(function () {
  'use strict';
  const App = window.App; const G = window.CharPracticeGen;
  if (!App || !G) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const isVI = () => App.lang === 'VI';
  const dshort = (d) => String(d || '').split(/[;,]/)[0].trim();
  // Pinyin next to the Chinese is switched per practice mode (checkbox on each mode card and on the question screen).
  const pyMode = () => (C.view === 'quiz' && C.qs[C.i] ? C.qs[C.i].mode : 'all');
  const pyOnFor = (m) => LS.get('vp_pinyin_v1', {})['chars_' + m] !== false;
  const setPyFor = (m, v) => { const o = LS.get('vp_pinyin_v1', {}); o['chars_' + m] = v; LS.set('vp_pinyin_v1', o); };
  const pyOn = () => pyOnFor(pyMode());
  const sfxOn = () => LS.get('vp_sfx', true) !== false;
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const CLEAR = 2;

  // Radical knowledge from the user's "214 Bộ Thủ" notes (60 radicals + their pictures): the radical exercises are built from it.
  let KBLOAD = null;
  function loadKnowledge() {
    return (KBLOAD = KBLOAD || fetch('/api/radicals/knowledge').then((r) => r.json()).then((j) => {
      const list = ((j && j.data && j.data.list) || []).filter((e) => e && e.forms && e.forms.length); const byForm = {};
      list.forEach((e) => { [...e.forms, window.Simp ? window.Simp.s(e.radical) : e.radical].forEach((f) => { if (f && !byForm[f]) byForm[f] = e; }); });
      const K = list.length ? { list, byForm } : null; G.setKnowledge(K); return K;
    }).catch(() => { G.setKnowledge(null); return null; }));
  }
  let DATA = null; let loadingData = null;
  const loadData = () => (DATA ? Promise.resolve(DATA) : (loadingData = loadingData || fetch('/data/hanzi-analysis.json').then((r) => r.json()).then((j) => (DATA = window.Simp ? window.Simp.clean(j) : j)).catch(() => (DATA = {}))));

  const C = { host: null, ctx: null, lessonId: null, chars: [], info: {}, comp: {}, cmp: {}, rel: {}, level: null, famList: {}, sel: null, view: 'hub', mode: 'mixed', qs: [], i: 0, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: false, modal: null };

  // ---------- progress (per lesson, this browser) ----------
  // ok[mode][char] = answered right in that mode; wrong[char] = {n missed, t last, c correct in a row since}
  const nw = (v) => (v && typeof v === 'object' ? { n: v.n || 1, t: v.t || 0, c: v.c || 0 } : { n: 1, t: 0, c: 0 });
  const store = () => LS.get('cp_mastery_v2', {});
  const lstore = (all) => { const L = (all[C.lessonId] = all[C.lessonId] || {}); L.ok = L.ok || {}; L.wrong = L.wrong || {}; return L; };
  const pool = (mode) => (mode === 'family' ? C.chars.filter((c) => (G.getKnowledge() ? C.info[c] && G.getKnowledge().byForm[C.info[c].rad] : C.info[c] && C.info[c].radNum && (C.famList[C.info[c].radNum] || []).length >= 3)) : C.chars.filter((c) => G.available(mode, [c], C.info, DATA || {})));
  const practicable = () => C.chars.filter((c) => G.MODES.some((m) => G.available(m, [c], C.info, DATA || {})));
  function remember(ch, ok, mode) {
    const all = store(); const L = lstore(all); let cleared = false;
    if (ok) { (L.ok[mode] = L.ok[mode] || {})[ch] = 1; if (L.wrong[ch]) { const w = nw(L.wrong[ch]); w.c += 1; if (w.c >= CLEAR) { delete L.wrong[ch]; cleared = true; } else L.wrong[ch] = w; } }
    else { const had = !!L.wrong[ch]; const w = nw(L.wrong[ch]); w.n = had ? w.n + 1 : 1; w.t = Date.now(); w.c = 0; L.wrong[ch] = w; }
    LS.set('cp_mastery_v2', all);
    const t = new Date(); const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const log = LS.get('pr_daily_v1', {}); const d = log[day] || { ok: 0, n: 0 }; d.n += 1; if (ok) d.ok += 1; log[day] = d; LS.set('pr_daily_v1', log);
    return cleared;
  }
  const wrongList = () => { const L = lstore(store()); return C.chars.filter((c) => L.wrong[c]).sort((a, b) => nw(L.wrong[b]).n - nw(L.wrong[a]).n); };
  const modeDone = (mode) => { const L = lstore(store()); return pool(mode).filter((c) => (L.ok[mode] || {})[c] && !L.wrong[c]).length; };
  const mastered = () => { const L = lstore(store()); return practicable().filter((c) => G.MODES.some((m) => (L.ok[m] || {})[c]) && !L.wrong[c]).length; };

  // ---------- character info ----------
  async function loadInfo(list, vocabExtra) {
    list = list || C.chars;
    const need = list.filter((c) => !C.info[c]); if (!need.length) return;
    const D = await loadData();
    const det = await Promise.all(need.map((c) => (App.fetchHanziDetail ? App.fetchHanziDetail(c) : null)));
    const vocab = ((C.ctx.lesson && C.ctx.lesson.vocabList) || []).concat(vocabExtra || []);
    need.forEach((c, k) => {
      const d = det[k]; const e = D[c] || {}; const r = d && d.radical; const rad = window.Simp ? window.Simp.s((r && r.radical) || e.r || '') : ((r && r.radical) || e.r || '');
      const single = vocab.find((w) => w.hanzi === c);
      let m = (d && d.meaningVi) || ''; if (!m && single) m = String(single.meaningEn || '').split(/[;；]/)[0].trim(); if (!m && !isVI()) m = dshort(e.d);
      C.info[c] = { c, p: (d && d.pinyin) || e.p || '', m, strokes: d ? d.strokeCount : null, rad, radNum: d ? d.radicalNumber : null, rp: (r && r.pinyin) || (D[rad] && D[rad].p) || '', rh: r && r.hanviet, rmv: r && r.meaningVi, reg: dshort(D[rad] && D[rad].d) };
    });
    // components of the sound + meaning characters (for the Breakdown cards)
    const comps = [...new Set([...list.map((c) => G.phonetic(c, D)).filter(Boolean).flatMap((e) => [e.se, e.ph]), ...list.map((c) => G.layoutOf(c, D)).filter(Boolean).flatMap((l) => l.parts)])].filter((x) => !C.comp[x]);
    const cd = await Promise.all(comps.map((c) => (App.fetchHanziDetail ? App.fetchHanziDetail(c) : null)));
    comps.forEach((c, k) => { const e = D[c] || {}; C.comp[c] = { p: (cd[k] && cd[k].pinyin) || e.p || '', m: (cd[k] && cd[k].meaningVi) || (isVI() ? '' : dshort(e.d)) }; });
  }
  // name of a radical of the notes in the learner's language (Vietnamese 'Bộ tâm' / English 'heart')
  const kbName = (k) => (!k ? '' : isVI() ? (k.book_name || '') : ((window.RadicalsEn && window.RadicalsEn.radicalEn(k.number)) || ''));
  const radMeaning = (i) => (isVI() ? [i.rh, i.rmv].filter(Boolean).join(' · ') : (i.reg || ''));

  // ~25% extra questions on characters of OTHER lessons of the same level (Review · Related characters).
  async function withRelated(qs, mode, only) {
    try {
      const rel = App.practiceRelated && App.practiceRelated._rel(C.ctx); if (!rel || (only && only.length) || mode === 'family' || !qs.length) return qs;
      const own = new Set(C.chars);
      // Character Building only works for characters that split cleanly into 2-3 parts, so a lesson may have very few: top up from the related lessons.
      const short = mode === 'building' && qs.length < 8;
      const ex = G.chars(rel).filter((c) => !own.has(c) && (!short || G.layoutOf(c, DATA))).slice(0, short ? 40 : 14); if (ex.length < 2) return qs;
      await loadInfo(ex, rel.vocabList);
      const k = short ? Math.min(ex.length, 8 - qs.length) : Math.max(2, Math.round(qs.length * 0.25));
      const eq = G.build(ex, C.info, DATA, k, null, null, mode, null).slice(0, k).map((q) => ({ ...q, related: 'Review · Related characters' }));
      if (!eq.length) return qs;
      const out = short ? qs.slice() : qs.slice(0, Math.max(1, qs.length - eq.length));
      eq.forEach((q, i) => out.splice(Math.min(out.length, 2 + Math.round(((i + 1) * out.length) / (eq.length + 1))), 0, q));
      return out;
    } catch (e) { return qs; }
  }

  // ---------- session ----------
  async function start(mode, only, review) {
    await loadData(); await loadKnowledge(); await loadInfo(); if (mode === 'family') await loadFamilies();
    const base = only && only.length ? C.chars.filter((c) => only.includes(c)) : C.chars;
    const cnt = (mode === 'mixed' ? G.MODES : [mode]).reduce((n, m) => Math.max(n, base.filter((c) => G.available(m, [c], C.info, DATA)).length), 0);
    const reviewing = !!(only && only.length); const n = reviewing ? Math.max(10, 2 * only.length) : 20;
    let qs = G.build(C.chars, C.info, DATA, n, null, only, mode, mode === 'family' ? familyCtx() : null);
    qs = await withRelated(qs, mode, only);
    if (App.practiceRelated && !reviewing) qs = App.practiceRelated.finalize(qs, () => G.build(C.chars, C.info, DATA, n, null, only, mode, mode === 'family' ? familyCtx() : null), `cp|${C.lessonId}|${mode}`);
    if (!qs.length) { if (App.showToast) App.showToast('Not enough characters for this practice yet.'); return; }
    Object.assign(C, { view: 'quiz', mode, qs, i: 0, picked: null, locked: false, ok: false, slots: null, sel: null, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: !!review, modal: null }); PracticeXP.begin(C);
    paint();
  }
  const isEnd = () => C.i >= C.qs.length - 1;
  const saveQ = () => { C.st[C.i] = { picked: C.picked, locked: C.locked, ok: C.ok, slots: C.slots, sel: C.sel }; };
  function loadQ() { const s = C.st[C.i]; Object.assign(C, s || { picked: null, locked: false, ok: false, slots: null, sel: null }); if (s && s.locked) ensureExtras(C.qs[C.i]); }
  const j = (u) => fetch(u).then((r) => r.json());
  // data shown after answering: characters of the same radical (Radical Recognition) / with the same component (Breakdown)
  function ensureExtras(q) {
    if (q.mode === 'radical') {
      if (!q.radNum || C.rel[q.radNum] !== undefined) return;
      C.rel[q.radNum] = null;
      j(`/api/radicals/${q.radNum}/characters`).then((x) => { C.rel[q.radNum] = (x && x.data) || []; if (C.view === 'quiz' && C.locked) paint(); }).catch(() => { C.rel[q.radNum] = []; });
      return;
    }
    const role = q.asked === 'sound' ? 'ph' : 'se'; const comp = q[role]; const key = `${role}:${comp}`;
    if (C.cmp[key] !== undefined) return;
    C.cmp[key] = null;
    const D = DATA || {}; const lessonSet = new Set(C.chars);
    const cand = Object.keys(D).filter((c) => D[c].t === 'pictophonetic' && D[c][role] === comp && c !== q.ch).sort((a, b) => (lessonSet.has(b) - lessonSet.has(a)) || a.localeCompare(b)).slice(0, 9);
    Promise.all(cand.map((c) => (App.fetchHanziDetail ? App.fetchHanziDetail(c) : null))).then((det) => {
      const known = cand.map((c, k) => ({ c, d: det[k] })).sort((a, b) => (!!b.d - !!a.d));
      C.cmp[key] = [q.ch, ...known.map((x) => x.c)].slice(0, 3).map((c) => { const d = c === q.ch ? C.info[c] : (known.find((x) => x.c === c) || {}).d; const e = D[c] || {};
        return { c, p: (d && d.pinyin) || (d && d.p) || e.p || '', m: (d && (d.meaningVi || d.m)) || (isVI() ? '' : dshort(e.d)) }; });
      if (C.view === 'quiz' && C.locked) paint();
    }).catch(() => { C.cmp[key] = []; });
  }
  function answer(k) {
    const q = C.qs[C.i]; if (C.locked) return;
    C.picked = k; C.locked = true; C.ok = k === q.answer;
    settle(q, q.options[k], q.mode === 'radical' ? q.radical : q.options[q.answer]); paint();
  }
  // Scores a finished question (right/wrong already in C.ok): progress, XP, hearts, sound, server record.
  function settle(q, userAnswer, correct) {
    if (remember(q.ch, C.ok, q.mode)) C.cleared.push(q.ch);
    C.results.push({ q, ok: C.ok });
    if (C.ok) C.xp = PracticeXP.add(C.xp, true, C); else { C.hearts = Math.max(0, C.hearts - 1); C.xp = PracticeXP.add(C.xp, false, C); if (C.hearts <= 0 && C.endAt < 0) C.endAt = C.i; }
    if (App.practiceSfx) App.practiceSfx.play(C.ok);
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      questionId: `gen:${C.lessonId}:cp:${q.mode}:${q.ch}`, lessonId: C.lessonId, skill: 'chars', isCorrect: C.ok, prompt: `${q.ch} (${q.p})`, options: [correct], correctAnswer: correct, userAnswer, ...PracticeXP.stamp(C) }) })
      .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    ensureExtras(q);
  }
  function next() { if (!C.locked) return; saveQ(); if (isEnd()) { C.view = 'result'; paint(); return; } C.i += 1; loadQ(); paint(); }
  function prev() { if (C.i <= 0) return; saveQ(); C.i -= 1; loadQ(); paint(); }

  // ---------- views ----------
  const lessonLabel = (l) => `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${String(l.no).padStart(2, '0')} · ${l.zh || ''}`;
  const MODES = [
    { k: 'radical', en: 'Radical Recognition', zh: '部首识别', desc: 'Recognize the radicals in a character.', on: true },
    { k: 'breakdown', en: 'Character Breakdown', zh: '汉字拆解', desc: 'Break a character into its components.', on: true },
    { k: 'stroke', en: 'Stroke Order', zh: '笔顺练习', desc: 'Practice the correct stroke order.', on: true },
    { k: 'building', en: 'Character Building', zh: '汉字拼搭', desc: 'Build characters by combining components.', on: true },
    { k: 'pictograph', en: 'Pictograph Match', zh: '象形配对', desc: 'Match pictographs with their characters.', on: true },
    { k: 'family', en: 'Character Family', zh: '同部件识字', desc: 'Learn characters with the same component.', on: true },
  ];
  const sndBtn = (t, cls) => `<button type="button" class="vp-snd ${cls || ''}" data-cp="say" data-t="${esc(t)}" aria-label="Play audio">🔊</button>`;
  const hearts = () => `<span class="vp-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < C.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  const barTools = () => `<label class="vp-pyt bar" data-cp="pytoggle"><input type="checkbox" ${pyOn() ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>
    <button type="button" class="vp-exit sm" data-cp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-cp="exit">⎘ Exit 退出</button>`;

  function hub() {
    const lessons = C.ctx.lessons; const L = lessons.find((l) => l.id === C.lessonId) || {}; const lv = C.level || L.level;
    const tot = practicable().length; const m = mastered(); const wrong = wrongList();
    const list = C.chars.map((c) => { const i = C.info[c] || {}; return `<div class="cp-lc"><span class="cp-lch">${esc(c)}</span><span class="cp-lcp">${esc(i.p || '')}</span><span class="cp-lcm">${esc(i.m || '')}</span>
      <button type="button" class="vp-wp" data-cp="say" data-t="${esc(c)}" aria-label="Play ${esc(c)}">▶</button></div>`; }).join('');
    const modes = MODES.map((x) => { const n = x.on ? pool(x.k).length : 0; const d = x.on ? modeDone(x.k) : 0; const ok = x.on && n > 0;
      return `<div class="cp-mode ${ok ? '' : 'dis'}" ${ok ? `role="button" tabindex="0" data-cp="start" data-mode="${x.k}"` : ''} style="--bg:url('/assets/practice/bgc-${x.k}.png')"><b>${x.en} · ${x.zh}</b><div class="cp-prev"></div>
      <p>${x.on && !n ? 'Not enough characters in this lesson for this practice yet.' : x.desc}</p>
      ${ok ? `<label class="vp-pyt" data-cp="pytoggle" data-mode="${x.k}"><input type="checkbox" ${pyOnFor(x.k) ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>` : ''}<div class="cp-mfoot">${x.on ? `<em>${d} / ${n} mastered</em>${ok ? '<span class="vp-go">→</span>' : ''}` : '<em>Coming soon · 敬请期待</em>'}</div>${x.on ? `<div class="vp-mbar"><i style="width:${n ? Math.round(d / n * 100) : 0}%"></i></div>` : ''}</div>`; }).join('');
    return `<div class="vp"><div class="vp-crumb"><a data-cp="overview">Practice 练习</a> › Characters 汉字</div>
      <div class="vp-head"><h1 class="vp-ptitle">Characters · 汉字</h1><p>Discover how Chinese characters are built and written. 了解汉字的构造与书写。</p></div>
      <div class="vp-grid"><div>
        <div class="cp-banner"><img class="cp-bimg" src="/assets/practice/c-banner.png" alt=""><div class="cp-bt"><h1>Characters Practice · 汉字练习</h1><span class="vp-pill">📖 ${esc(lessonLabel(L))} · ${C.chars.length} characters</span>
          <button type="button" class="vp-start" data-cp="start" data-mode="mixed" ${tot ? '' : 'disabled'}>▶ Start Practice 开始练习</button></div><img class="cp-brt" src="/assets/practice/c-banner-r.png" alt=""></div>
        <div class="vp-sel"><select data-cp-sel="level" aria-label="HSK level">${[...new Set(lessons.map((l) => l.level))].map((c) => `<option value="${esc(c)}" ${c === lv ? 'selected' : ''}>${esc(String(c).toUpperCase())}</option>`).join('')}</select>
          <select data-cp-sel="lesson" aria-label="Lesson">${lessons.filter((l) => l.level === lv).map((l) => `<option value="${esc(l.id)}" ${l.id === C.lessonId ? 'selected' : ''}>${esc(lessonLabel(l))}</option>`).join('')}</select>
          <button type="button" class="vp-lnk" data-cp="all">⇄ More practice types 更多练习</button></div>
        <h2 class="vp-h">Choose practice mode · 选择练习方式</h2>
        ${C.ctx.loading ? '<p>Loading…</p>' : C.ctx.error ? `<p>Could not load this lesson: ${esc(C.ctx.error)}</p>` : `<div class="cp-modes">${modes}</div>`}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">Lesson characters · 本课汉字</h3><div class="vp-wlist">${list || '<small>No characters.</small>'}</div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Your progress · 学习进度</h3><div class="vp-row"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${(tot ? m / tot : 0) * 360}deg,#EDE9FE 0)"><span><b>${m} / ${tot}</b>mastered</span></div>
          <div class="cp-leg"><div><i class="a"></i>Mastered 已掌握 <b>${m}</b></div><div><i class="b"></i>Not mastered 未掌握 <b>${Math.max(0, tot - m)}</b></div></div></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-write.png" alt="">Review writing · 复习汉字</h3><div class="vp-row"><img class="cp-wart" src="/assets/practice/c-write-art.png" alt=""><div><span class="vp-num">${wrong.length}</span> <b>${wrong.length === 1 ? 'character' : 'characters'}</b><br><small>to review</small></div></div>
          <button type="button" class="vp-start sm" data-cp="review" ${wrong.length ? '' : 'disabled'}>▶ Review now</button></div>
      </aside></div></div>`;
  }

  // ----- shared pieces of the question screens -----
  const crumb = (name) => { const L = C.ctx.lessons.find((l) => l.id === C.lessonId) || {}; return `<div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / Practice / <a data-cp="hub">Characters</a> / ${name}</div>`; };
  const pct = () => Math.round((C.i + (C.locked ? 1 : 0)) / C.qs.length * 100);
  const prevRow = () => `<div class="vp-navrow"><button type="button" class="vp-prevbtn" data-cp="prev" ${C.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>`;
  const masteryCard = () => { const m = mastered(); const tot = practicable().length;
    return `<h4 class="cp-h4"><img class="vp-ic" src="/assets/practice/c-ic-mast.png" alt="">Mastery · 掌握程度</h4><div class="vp-row"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${(tot ? m / tot : 0) * 360}deg,#EDE9FE 0)"><span><b>${m} / ${tot}</b>mastered</span></div>
      <div class="cp-leg"><div><i class="a"></i>Mastered 已掌握 <b>${m}</b></div><div><i class="b"></i>Not mastered 未掌握 <b>${Math.max(0, tot - m)}</b></div></div></div>`; };
  const outNote = () => (C.endAt === C.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : '');

  // ----- Radical Recognition -----
  function radicalDetails(q) {
    const i = C.info[q.ch] || {};
    if (!C.locked) return '<div class="cp-ph">Answer the question to see the radical details. 答题后显示部首知识。</div>';
    if (q.kb) {
      const k = q.kb; const t = k[isVI() ? 'vi' : 'en'] || k.vi; const ex = (k.examples || []).slice(0, 4);
      const rows = [['Meaning · 意义', t.meaning], ['Position · 位置', t.position], ['Origin · 来源', t.origin]].filter((r) => r[1]).map((r) => `<p class="rk-p"><b>${r[0]}</b><br>${esc(r[1])}</p>`).join('');
      return `<div class="cp-rad"><span class="cp-radt">${esc(q.radical)}</span><div class="cp-radi"><b>${esc(kbName(k) || q.radical)}</b>${pyOn() && i.rp ? `<b class="p">${esc(i.rp)}</b>` : ''}</div></div>
        ${k.picture || k.image ? `<img class="cp-kpic" src="${esc(k.picture || k.image)}" alt="">` : ''}${rows}
        <h4 class="cp-h4"><img class="vp-ic" src="/assets/practice/c-ic-rel.png" alt="">Related characters · 相关汉字</h4>
        <div class="cp-rels">${ex.map((x) => `<div><span>${esc(x.c)}</span>${pyOn() ? `<small>${esc(x.py)}</small>` : ''}<small>${esc(isVI() ? x.vi : x.en)}</small></div>`).join('')}</div>
        <small class="vp-src">${isVI() ? 'Nguồn: ghi chú “214 Bộ Thủ Tiếng Trung”.' : 'Source: “214 Chinese Radicals” study notes.'} 来源：214 部首学习笔记。</small>`;
    }
    const list = (C.rel[q.radNum] || []).filter((x) => x.char !== q.ch).map((x) => ({ c: x.char, p: x.pinyin }));
    const inLesson = new Set(C.chars); list.sort((a, b) => (inLesson.has(b.c) - inLesson.has(a.c)));
    const own = C.chars.filter((c) => C.info[c] && C.info[c].rad === q.radical && c !== q.ch).map((c) => ({ c, p: C.info[c].p }));
    const rel = [{ c: q.ch, p: i.p }, ...(list.length ? list : own)].slice(0, 3);
    return `<div class="cp-rad"><span class="cp-radt">${esc(q.radical)}</span><div class="cp-radi"><b>${esc(q.radical)}</b>${pyOn() && i.rp ? `<b class="p">${esc(i.rp)}</b>` : ''}<span>${esc(radMeaning(i))}</span></div></div>
      <h4 class="cp-h4"><img class="vp-ic" src="/assets/practice/c-ic-rel.png" alt="">Related characters · 相关汉字</h4>
      <div class="cp-rels">${rel.map((x) => `<div><span>${esc(x.c)}</span>${pyOn() ? `<small>${esc(x.p || '')}</small>` : ''}</div>`).join('')}</div>`;
  }

  function quizRadical(q) {
    const i = C.info[q.ch] || {}; const done = C.locked; const last = isEnd();
    const opts = q.options.map((o, k) => { const right = done && k === q.answer; const wrong = done && k === C.picked && k !== q.answer;
      return `<button type="button" class="cp-opt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-cp="pick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const fb = done ? `<div class="cp-fb ${C.ok ? 'ok' : 'bad'}">${C.ok ? '<img class="vp-ffm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 78)}<i class="vp-fbi">${C.ok ? '✓' : '✕'}</i>
      <div class="cp-fbt"><b>${C.ok ? 'Correct! ' : 'Not quite! '}</b><span class="cp-hz">${esc(q.radical)}</span> is the radical in <span class="cp-hz">${esc(q.ch)}</span>.${outNote()}</div>
      <button type="button" class="vp-next" data-cp="next">${last ? 'See results' : 'Next question'} →</button></div>` : '';
    return `<div class="vp">${crumb('Radical Recognition')}
      <div class="vp-head q"><h1 class="vp-ptitle">Radical Recognition · 部首识别</h1></div>
      <div class="vp-bar3"><span class="vp-bq3">Question ${C.i + 1} of ${C.qs.length}</span><div class="vp-prog"><i style="width:${pct()}%"></i></div><b class="vp-pct">${pct()}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp"><i class="vp-coin">XP</i> +${C.xp}</span>${barTools()}</div>
      <div class="vp-grid q"><div>
        <div class="cp-qcard"><div class="cp-ask"><img class="cp-qm" src="/assets/practice/c-q-mas.png" alt=""><div class="cp-bubble">Which radical does this character contain? · 找出汉字的部首</div></div>
          <div class="cp-qbody"><div class="cp-left"><div class="cp-big">${esc(q.ch)}</div><div class="cp-meta">${sndBtn(q.say, 'out')}${pyOn() ? `<b>${esc(i.p || q.p)}</b><span class="vl"></span>` : ''}<span>${esc(i.m || q.m)}</span></div></div>
            <div class="cp-opts">${opts}</div></div>${fb}</div>${prevRow()}
      </div><aside class="vp-side"><div class="vp-card cp-detail"><h3><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">Radical details · 部首知识</h3>${radicalDetails(q)}${masteryCard()}</div></aside></div></div>`;
  }

  // ----- Character Breakdown -----
  function quizBreakdown(q) {
    const i = C.info[q.ch] || {}; const done = C.locked; const last = isEnd(); const sc = C.comp[q.se] || {}; const pc = C.comp[q.ph] || {};
    const neutral = (ch) => `<div class="cp-comp n"><span class="cp-ctile">${esc(ch)}</span><div class="cp-cq">?</div></div>`;
    const part = (ch, role) => `<div class="cp-comp ${role}"><em class="cp-tag ${role}">${role === 'm' ? 'Meaning · 表义' : 'Sound · 表音'}</em><span class="cp-ctile">${esc(ch)}</span>
      <b>${role === 'm' ? esc(sc.m || '') : (pyOn() ? esc(pc.p || '') : '')}</b></div>`;
    const parts = done ? [part(q.se, 'm'), part(q.ph, 's')] : q.options.map(neutral);
    const askT = q.asked === 'sound' ? ['Which component hints at pronunciation?', '哪个部件提示读音？'] : ['Which component hints at meaning?', '哪个部件提示字义？'];
    const opts = q.options.map((o, k) => { const right = done && k === q.answer; const wrong = done && k === C.picked && k !== q.answer;
      const role = done ? (o === q.se ? 'm' : 's') : 'n';
      return `<button type="button" class="cp-bopt ${role} ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-cp="pick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const fb = done ? `<div class="cp-bfb ${C.ok ? 'ok' : 'bad'}">${C.ok ? '<img class="cp-bfm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 80)}<i class="vp-fbi">${C.ok ? '✓' : '✕'}</i>
      <div class="cp-fbt"><b>${C.ok ? 'Correct! ' : 'Not quite! '}</b><span class="cp-hz">${esc(q.options[q.answer])}</span> is the ${q.asked === 'sound' ? 'sound' : 'meaning'} component.${outNote()}</div></div>
      <div class="cp-center"><button type="button" class="vp-next wide" data-cp="next">${last ? 'See results' : 'Next question'} →</button></div>` : '';
    const role = q.asked === 'sound' ? 'ph' : 'se'; const cmp = C.cmp[`${role}:${q[role]}`] || [];
    const tip = q.asked === 'sound' ? 'The phonetic component gives a clue to the pronunciation, but it may not have an identical tone.' : 'The meaning component hints at what the character is about.';
    const side = done ? `<p class="cp-cmpt">These characters all use <b class="cp-hz">${esc(q[role])}</b> as a common component.</p>
      <div class="cp-cmp">${cmp.map((x) => `<div><span>${esc(x.c)}</span>${pyOn() ? `<b>${esc(x.p)}</b>` : ''}<small>${esc(x.m)}</small></div>`).join('')}</div>` : '<div class="cp-ph">Answer the question to compare characters. 答题后显示对比。</div>';
    return `<div class="vp">${crumb('Character Breakdown')}
      <div class="vp-head q"><h1 class="vp-ptitle">Character Breakdown · 汉字拆解</h1><p>Discover how a character is built from meaning and sound components. 了解形声字的构成。</p></div>
      <div class="vp-bar3"><span class="vp-bq3">${C.i + 1}/${C.qs.length}</span><b class="vp-pct">${pct()}%</b><div class="vp-prog"><i style="width:${pct()}%"></i></div>
        <span class="vp-sep"></span><span class="vp-xp"><i class="vp-coin">XP</i>+${C.xp}</span>${hearts()}${barTools()}</div>
      <div class="vp-grid q"><div>
        <div class="cp-bhero"><img class="cp-bmas" src="/assets/practice/b-mas.png" alt=""><div class="cp-bchar"><div class="cp-bbig">${esc(q.ch)}</div>${pyOn() ? `<b>${esc(i.p || q.p)}</b>` : ''}<span>${esc(i.m || q.m)}</span></div>
          <span class="cp-op">=</span>${parts[0]}<span class="cp-op">+</span>${parts[1]}<span class="cp-op">→</span><span class="cp-btiny">${esc(q.ch)}</span></div>
        <div class="cp-bq"><h2 class="vp-qh2"><img class="vp-ic" src="/assets/practice/b-ic-q.png" alt="">${askT[0]} · ${askT[1]}</h2><div class="cp-bopts">${opts}</div>${fb}</div>${prevRow()}
      </div><aside class="vp-side"><div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/b-ic-bulb.png" alt="">Remember · 记忆方法</h3><div class="cp-note">${tip}</div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/b-ic-layers.png" alt="">Compare characters · 对比识字</h3>${side}</div>
        <button type="button" class="vp-strokebtn pur" data-cp="strokes"><img class="vp-ic" src="/assets/practice/i-ic-pen.png" alt="">Stroke practice · 笔顺练习</button></aside></div>${modalHtml()}</div>`;
  }

  // ----- Stroke Order (needs Internet for Hanzi Writer + stroke data) -----
  let sctl = null;
  const sid = (id) => document.getElementById(id);
  function setStatus(t, color) { const e = sid('cs-status'); if (e) { e.textContent = loc(t); e.style.color = color || ''; } }
  function updateStrokeUI() {
    const acc = C.picked; const ring = sid('cs-ring'); if (ring) ring.style.background = `conic-gradient(#7C3AED ${acc * 3.6}deg,#EDE9FE 0)`;
    const a = sid('cs-acc'); if (a) a.textContent = `${acc}%`;
    setStatus(C.ok ? 'Well done!' : 'Keep practising', C.ok ? '#16A34A' : '#B45309');
    const nb = C.host.querySelector('[data-cp="next"]'); if (nb) { nb.disabled = false; nb.textContent = loc(`${isEnd() ? 'See results' : 'Next character'} →`); }
    if (App.practiceLayout) App.practiceLayout.mobile(C.host); // rebuild the top Prev/Next row so its Next button lights up too
    C.host.querySelectorAll('.pr-next, [data-cp="next"]').forEach((b) => { if (!b.disabled) b.classList.add('pr-glow'); });
    const h = sid('cp-hearts'); if (h) h.innerHTML = hearts(); const x = sid('cp-xp'); if (x) x.innerHTML = `<i class="vp-coin">XP</i> +${C.xp}`;
  }
  // a traced character counts as right from 70 % accuracy (strokes / (strokes + mistakes))
  function strokeDone(acc) {
    const q = C.qs[C.i]; if (!q || q.mode !== 'stroke') return;
    if (C.locked) { setStatus(`Practice round: ${acc}%`, '#16A34A'); return; }
    C.picked = acc; C.locked = true; C.ok = acc >= 70; settle(q, `${acc}%`, '70%+'); updateStrokeUI();
  }
  function mountStroke(q) {
    if (!App.charStroke) return;
    sctl = App.charStroke.mount({ ch: q.ch, boxId: 'cs-writer', seqId: 'cs-seq', numsId: 'cs-nums', practiceIds: [0, 1, 2, 3, 4].map((k) => `cs-p${k}`), lang: App.lang, brush: C.brush !== false, locked: C.locked,
      onProgress: (cur, total) => { if (!C.locked) setStatus(`Stroke ${Math.min(cur + 1, total)} of ${total}`, ''); },
      onMistake: () => { if (!C.locked) setStatus('Not that stroke. Try again. 再试一次', '#DC2626'); },
      onComplete: (r) => strokeDone(r.accuracy), onError: (m) => setStatus(m, '#DC2626') });
  }
  function quizStroke(q) {
    const done = C.locked; const last = isEnd(); const acc = done ? C.picked : null; const i = C.info[q.ch] || {};
    const cells = [0, 1, 2, 3, 4].map((k) => `<div id="cs-p${k}" class="cs-cell"></div>`).join('');
    return `<div class="vp">${crumb('Stroke Order')}
      <div class="vp-head q"><h1 class="vp-ptitle">Stroke Order · 笔顺练习</h1></div>
      <div class="vp-bar3"><span class="vp-bq3">Question ${C.i + 1} of ${C.qs.length}</span><div class="vp-prog"><i style="width:${pct()}%"></i></div><b class="vp-pct">${pct()}%</b>
        <span class="vp-sep"></span><span id="cp-hearts">${hearts()}</span><span class="vp-sep"></span><span class="vp-xp" id="cp-xp"><i class="vp-coin">XP</i> +${C.xp}</span>${barTools()}</div>
      <div class="vp-grid q"><div>
        <div class="cs-card"><div class="cs-pill"><img class="vp-ic" src="/assets/practice/i-ic-pen.png" alt="">Trace each stroke in the correct order · 按笔顺描写</div>
          <div class="cs-info">${sndBtn(q.say, 'out')}${pyOn() ? `<b>${esc(i.p || q.p)}</b>` : ''}<span>${esc(i.m || q.m)}</span></div>
          <div class="cs-stage"><div class="cs-acc"><h3>Trace accuracy</h3><div class="vp-ring" id="cs-ring" style="background:conic-gradient(#7C3AED ${(acc || 0) * 3.6}deg,#EDE9FE 0)"><span><b id="cs-acc">${acc == null ? '–' : `${acc}%`}</b></span></div>
            <img class="cs-cheer" src="/assets/practice/s-cheer.png" alt="">
            <div class="cs-status" id="cs-status"></div>
            <div class="cs-btns"><button type="button" class="cs-try" data-cp="stry">↻ Try again</button><button type="button" class="vp-next" data-cp="next" ${done ? '' : 'disabled'}>${last ? 'See results' : 'Next character'} →</button></div></div>
            <div class="cs-pad"><div id="cs-writer" class="cs-writer"></div><div id="cs-nums" class="cs-nums"></div></div></div>
          <div class="cs-tools"><button type="button" class="cs-tb" data-cp="sanim">▶ Play animation</button><button type="button" class="cs-tb on" data-cp="sguide">👁 Show guide</button>
            <button type="button" class="cs-tb" data-cp="sundo">↶ Undo</button><button type="button" class="cs-tb" data-cp="sclear">🗑 Clear</button>
            <button type="button" class="cs-tb brush ${C.brush === false ? '' : 'on'}" data-cp="sbrush"><i class="cs-sw"></i>Brush style · 笔锋</button></div></div>
        <div class="cs-card"><h2 class="vp-qh2"><img class="vp-ic" src="/assets/practice/i-ic-pen.png" alt="">Writing practice · 书写练习</h2><div class="cs-cells">${cells}</div></div>${prevRow()}
      </div><aside class="vp-side">
        <div class="vp-card"><h3>Stroke sequence · 笔顺</h3><div id="cs-seq" class="cs-seq"><small>Loading…</small></div><small class="vp-src">Stroke names are worked out by the app from the stroke shapes and may differ from the textbook. 笔画名称由应用根据形状推断，可能与教材不同。</small></div>
      </aside></div></div>`;
  }

  // ----- Character Building (drag or tap components into the boxes) -----
  function place(bi, slot) {
    if (C.locked) return; const q = C.qs[C.i]; C.slots = C.slots || q.parts.map(() => null);
    const prevAt = C.slots.indexOf(bi); if (prevAt >= 0) C.slots[prevAt] = null;
    const to = slot == null ? C.slots.indexOf(null) : slot; if (to < 0) return;
    C.slots[to] = bi; paint();
  }
  function checkBuild() {
    const q = C.qs[C.i]; if (C.locked) return;
    const slots = C.slots || q.parts.map(() => null);
    if (slots.some((x) => x == null)) { if (App.showToast) App.showToast(loc('Fill every box first. 先把每个格子填满')); return; }
    const built = slots.map((bi) => q.bank[bi]); C.picked = built.join(''); C.locked = true; C.ok = built.join('') === q.parts.join('');
    settle(q, built.join(' + '), q.parts.join(' + ')); paint();
  }
  const compCard = (x) => { const c = C.comp[x] || {}; return `<div class="cb-comp"><span class="cb-ct">${esc(x)}</span><div>${c.m ? `<div><em class="cb-tag">Meaning</em> ${esc(c.m)}</div>` : ''}${pyOn() && c.p ? `<div><em class="cb-tag">Pinyin</em> ${esc(c.p)}</div>` : ''}</div></div>`; };
  function quizBuilding(q) {
    const done = C.locked; const last = isEnd(); const i = C.info[q.ch] || {}; const slots = C.slots || q.parts.map(() => null);
    const slotHtml = slots.map((bi, k) => { const ch = bi == null ? '' : q.bank[bi]; const st = done ? (ch === q.parts[k] ? 'ok' : 'bad') : '';
      return `<div class="cb-slot ${ch ? 'on' : ''} ${st}" data-cp="slot" data-k="${k}">${esc(ch)}</div>`; }).join('');
    const bank = q.bank.map((b, k) => { const used = slots.includes(k);
      return `<button type="button" class="cb-tile ${used ? 'used' : ''}" draggable="${done ? 'false' : 'true'}" data-cp="bank" data-k="${k}" ${done ? 'disabled' : ''}>${esc(b)}${used ? '<i class="vp-ick cb-ck">✓</i>' : ''}</button>`; }).join('');
    const eq = `${q.parts.join(' + ')} = ${q.ch}${pyOn() && i.p ? ` (${i.p})` : ''}${i.m ? `, ${i.m}` : ''}.`;
    const fb = done ? `<div class="cb-fb ${C.ok ? 'ok' : 'bad'}">${C.ok ? '<img class="cb-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 70)}<div class="cb-fbt"><b>${C.ok ? 'Correct! ' : 'Not quite! '}</b><span class="cp-hz">${esc(eq)}</span>${C.endAt === C.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div>` : '';
    const doneN = C.i + (done ? 1 : 0);
    return `<div class="vp">${crumb('Character Building')}
      <div class="vp-head q"><h1 class="vp-ptitle">Character Building · 汉字拼搭</h1></div>
      <div class="vp-bar3"><img class="vp-ic" src="/assets/practice/w-ic-clip.png" alt=""><span class="vp-bq3">Question ${C.i + 1} of ${C.qs.length}</span><div class="vp-prog"><i style="width:${pct()}%"></i></div><b class="vp-pct">${pct()}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp"><i class="vp-coin">XP</i> +${C.xp}</span>${barTools()}</div>
      <div class="vp-grid q"><div>
        <div class="cb-card"><div class="cp-ask"><img class="cp-qm" src="/assets/practice/u-mas.png" alt=""><div class="cp-bubble">Build the character from its components · 组合部件成字</div></div>
          <div class="cb-hint"><div class="cb-scene"></div><div class="cb-info"><div><em class="cb-tag">Meaning</em> <b>${esc(i.m || q.m)}</b></div>${pyOn() ? `<div><em class="cb-tag">Pinyin</em> <b class="py">${esc(i.p || q.p)}</b></div>` : ''}</div></div>
          <div class="cb-area"><div class="cb-board ${q.layout}">${slotHtml}</div><span class="cb-arrow">➜</span><div class="cb-result ${done ? (C.ok ? 'ok' : 'bad') : ''}">${done ? esc(q.ch) : '?'}</div></div>
          <div class="cb-bank"><div class="cb-bl">Component Bank<br><small>部件库</small></div>${bank}</div>
          <div class="cb-foot"><button type="button" class="cb-check" data-cp="bcheck" ${done ? 'disabled' : ''}>✔ Check character</button>${fb}</div>
          ${done ? `<div class="cp-center"><button type="button" class="vp-next wide" data-cp="next">${last ? 'See results' : 'Next question'} →</button></div>` : ''}</div>${prevRow()}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">Components · 部件</h3>${done ? [...new Set(q.parts)].map(compCard).join('') : '<div class="cp-ph">Answer the question to see the components. 答题后显示部件。</div>'}</div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Build progress · 拼搭进度</h3><div class="cb-prog"><b>${doneN} / ${C.qs.length}</b><div class="vp-mbar"><i style="width:${Math.round(doneN / C.qs.length * 100)}%"></i></div></div></div>
      </aside></div></div>`;
  }

  // ----- Pictograph Match (look at the picture, choose the character) -----
  function quizPictograph(q) {
    const done = C.locked; const last = isEnd(); const i = C.info[q.ch] || {};
    const pic = q.pic.img ? `<img class="pm-img" src="${q.pic.img}" alt="">` : `<div class="pm-emoji" role="img" aria-label="Picture">${q.pic.emoji}</div>`;
    const opts = q.options.map((o, k) => { const right = done && k === q.answer; const wrong = done && k === C.picked && k !== q.answer;
      return `<button type="button" class="pm-opt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-cp="pick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const mean = i.m || q.m;
    const fb = done ? `<div class="pm-fb ${C.ok ? 'ok' : 'bad'}">${C.ok ? '<img class="cb-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 70)}<i class="vp-fbi">${C.ok ? '✓' : '✕'}</i>
      <div class="cp-fbt"><b>${C.ok ? 'Correct! ' : 'Not quite! '}</b><span class="cp-hz">${esc(q.ch)}</span>${pyOn() && (i.p || q.p) ? ` (${esc(i.p || q.p)})` : ''} means ${esc(mean)}.${C.endAt === C.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div>
      <button type="button" class="vp-next" data-cp="next">${last ? 'See results' : 'Next question'} →</button></div>` : '';
    const memo = done ? `<div class="pm-big ${q.pic.img ? 'img' : ''}" ${q.pic.img ? `style="--pic:url('${q.pic.img}')"` : ''}><span>${esc(q.ch)}</span>${q.pic.img ? '' : `<em>${q.pic.emoji}</em>`}</div>
      <div class="pm-note">${q.note && !isVI() ? `${esc(q.note)}. ` : ''}The picture helps you remember <span class="cp-hz">${esc(q.ch)}</span>.</div>${q.pic.img ? '' : '<small class="vp-src">Illustration is an emoji added by the app. 插图为应用添加的表情符号。</small>'}`
      : '<div class="cp-ph">Answer the question to see the visual memory aid. 答题后显示图形记忆。</div>';
    const doneN = C.i + (done ? 1 : 0);
    return `<div class="vp">${crumb('Pictograph Match')}
      <div class="vp-head q"><h1 class="vp-ptitle">Pictograph Match · 象形配对</h1><p>Match pictographs with their characters. 把象形图与汉字配对。</p></div>
      <div class="vp-bar3 pm-bar"><img class="pm-bm" src="/assets/practice/p-bar-mas.png" alt=""><div class="pm-q"><span class="vp-bq3">Question ${C.i + 1}/${C.qs.length}</span><div class="pm-pr"><div class="vp-prog"><i style="width:${pct()}%"></i></div><b class="vp-pct">${pct()}%</b></div></div>
        <span class="vp-sep"></span><span class="vp-xp"><i class="vp-coin">XP</i> +${C.xp}</span><span class="vp-sep"></span>${hearts()}${barTools()}</div>
      <div class="vp-grid q"><div>
        <div class="pm-card"><h2 class="pm-h">Which Chinese character matches the picture? · 选择与图片对应的汉字</h2>
          <div class="pm-row"><div class="pm-pic">${pic}</div><span class="pm-arrow">➜</span><div class="pm-q2 ${done ? (C.ok ? 'ok' : 'bad') : ''}">${done ? esc(q.ch) : '?'}</div></div>
          <div class="pm-opts">${opts}</div>${fb}</div>${prevRow()}
      </div><aside class="vp-side"><div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">Visual memory · 图形记忆</h3>${memo}
        <div class="vp-row pm-prog"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${doneN / C.qs.length * 360}deg,#EDE9FE 0)"><span><b>${doneN}/${C.qs.length}</b></span></div><div><b>Progress · 进度</b><br><span class="pm-comp"><b>${doneN} / ${C.qs.length}</b> completed</span></div></div></div></aside></div></div>`;
  }

  // ----- Character Family (select every character that shares the component) -----
  async function loadFamilies() {
    const nums = [...new Set(C.chars.map((c) => C.info[c] && C.info[c].radNum).filter(Boolean))];
    await Promise.all(nums.filter((n) => C.famList[n] === undefined).map((n) => j(`/api/radicals/${n}/characters`)
      .then((x) => { C.famList[n] = ((x && x.data) || []).map((h) => ({ c: h.char, p: h.pinyin, m: h.meaningVi || '' })); }).catch(() => { C.famList[n] = []; })));
  }
  function familyCtxKB() {
    const K = G.getKnowledge(); const seen = new Set(); const pool = []; const add = (x) => { if (x && x.c && !seen.has(x.c)) { seen.add(x.c); pool.push(x); } };
    const lang = isVI() ? 'vi' : 'en'; const fams = {}; const sp = (x) => (window.Simp ? window.Simp.s(x) : x); const simpForm = (kb) => kb.forms.find((f) => sp(f) === f) || sp(kb.forms[0]);
    C.chars.forEach((c) => { const i = C.info[c]; const kb = i && K.byForm[i.rad]; if (kb) { (fams[kb.book_no] = fams[kb.book_no] || { kb, mine: [] }).mine.push({ c, p: i.p, m: i.m }); add({ c, p: i.p, m: i.m, radNum: kb.book_no }); } });
    K.list.forEach((kb) => (kb.examples || []).forEach((x) => add({ c: sp(x.c), p: x.py, m: x[lang] || x.vi, radNum: kb.book_no })));
    const families = Object.values(fams).map(({ kb, mine }) => { const list = [...mine]; (kb.examples || []).forEach((x) => { if (!list.some((y) => y.c === sp(x.c))) list.push({ c: sp(x.c), p: x.py, m: x[lang] || x.vi }); });
      return { radNum: kb.book_no, rad: simpForm(kb), forms: kb.forms.map(sp).concat(kb.forms), kb, info: C.info[mine[0].c], list }; }).filter((f) => f.list.length >= 3);
    return { families, pool };
  }
  function familyCtx() {
    if (G.getKnowledge()) return familyCtxKB();
    const D = DATA || {}; const seen = new Set(); const pool = [];
    const add = (x) => { if (x && x.c && !seen.has(x.c)) { seen.add(x.c); pool.push(x); } };
    C.chars.forEach((c) => { const i = C.info[c]; if (i && i.radNum) add({ c, p: i.p, m: i.m, radNum: i.radNum }); });
    Object.keys(C.famList).forEach((n) => (C.famList[n] || []).forEach((x) => add({ ...x, radNum: Number(n) })));
    const families = [...new Set(C.chars.map((c) => C.info[c] && C.info[c].radNum).filter(Boolean))].map((n) => {
      const lc = C.chars.find((c) => C.info[c] && C.info[c].radNum === n); const info = C.info[lc]; return { radNum: n, rad: info.rad, info, list: C.famList[n] || [] };
    }).filter((f) => f.list.length >= 3 && f.rad && D);
    return { families, pool };
  }
  function pickFamily(k) {
    const q = C.qs[C.i]; if (C.locked) return; C.sel = C.sel || [];
    const at = C.sel.indexOf(k); if (at >= 0) C.sel.splice(at, 1); else C.sel.push(k);
    if (C.sel.length < 3) { paint(); return; }
    const chosen = C.sel.map((x) => q.items[x]); C.picked = chosen.map((x) => x.c).join(''); C.locked = true; C.ok = chosen.every((x) => x.yes);
    settle(q, chosen.map((x) => x.c).join(','), q.correct.join(',')); paint();
  }
  function quizFamily(q) {
    const done = C.locked; const last = isEnd(); const sel = C.sel || []; const ri = q.radInfo || {};
    const tiles = q.items.map((it, k) => { const on = sel.includes(k);
      const cls = done ? (it.yes ? 'ok' : on ? 'bad' : '') : on ? 'on' : '';
      return `<button type="button" class="fm-tile ${cls}" data-cp="fpick" data-k="${k}" ${done ? 'disabled' : ''}>${esc(it.c)}${done ? (it.yes && on ? '<i class="vp-ick">✓</i>' : !it.yes && on ? '<i class="vp-ick x">✕</i>' : '') : on ? '<i class="vp-ick">✓</i>' : ''}</button>`; }).join('');
    const fb = done ? `<div class="fm-fb ${C.ok ? 'ok' : 'bad'}">${C.ok ? '<img class="fm-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<div class="fm-fbt"><b><i class="vp-fbi">${C.ok ? '✓' : '✕'}</i> ${C.ok ? 'Correct! 正确！' : 'Not quite! 再接再厉！'}</b><div><span class="cp-hz">${q.correct.map(esc).join(', ')}</span> all contain <span class="cp-hz">${esc(q.rad)}</span>.${C.endAt === C.i ? '<small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div>
      <button type="button" class="vp-next" data-cp="next">${last ? 'See results' : 'Next question'} →</button></div>` : '';
    const fam = done ? q.items.filter((x) => x.yes).map((x) => `<div class="fm-row"><span class="fm-rt">${esc(x.c)}</span><div>${pyOn() ? `<b>${esc(x.p)}</b>` : ''}<span>${esc(x.m)}</span></div></div>`).join('') : '<div class="cp-ph">Answer the question to see the family. 答题后显示汉字家族。</div>';
    const doneN = C.i + (done ? 1 : 0);
    return `<div class="vp">${crumb('Character Family')}
      <div class="vp-head q"><h1 class="vp-ptitle">Character Family · 同部件识字</h1><p>Learn characters with the same component. 认识有相同部件的汉字。</p></div>
      <div class="vp-bar3"><span class="vp-bq3">Question ${C.i + 1} / ${C.qs.length}</span><div class="vp-prog"><i style="width:${pct()}%"></i></div><b class="vp-pct">${pct()}%</b>
        <span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp"><i class="vp-coin">XP</i>+${C.xp}</span>${barTools()}</div>
      <div class="vp-grid q"><div>
        <div class="fm-card"><h2 class="fm-h">${isVI() ? 'Chọn 3 chữ có chung bộ phận' : 'Select the 3 characters that share the'} <span class="cp-hz">${esc(q.rad)}</span>${isVI() ? '' : ' component'} · 选出含有${esc(q.rad)}部件的三个汉字</h2>
          <div class="fm-body"><div class="fm-shared"><b>Shared component · 共同部件</b><div class="fm-big">${esc(q.rad)}</div><span class="fm-m">${esc(q.kb ? kbName(q.kb) : radMeaning(ri)) || '&nbsp;'}</span></div>
            <div class="fm-grid">${tiles}</div></div>${fb}</div>${prevRow()}
      </div><aside class="vp-side"><div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">Character Family · 汉字家族</h3>${fam}
          <div class="fm-tip"><img class="vp-ic" src="/assets/practice/b-ic-bulb.png" alt=""><span>A shared component can help you spot patterns.</span></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Progress · 进度 <span class="fm-pn">${doneN} / ${C.qs.length}</span></h3><div class="vp-mbar"><i style="width:${Math.round(doneN / C.qs.length * 100)}%"></i></div></div></aside></div></div>`;
  }

  // ----- stroke practice pop-up (Hanzi Writer, needs Internet) -----
  let wtok = 0; let wrt = null;
  const modalHtml = () => (C.modal ? `<div class="vp-modal"><div class="vp-mbox"><h3>Practice strokes · 笔顺练习</h3><div id="vp-writer" class="vp-writer"></div>
      <div class="vp-lbtns"><button type="button" class="vp-pillbtn" data-cp="wanim">▶ Animate</button><button type="button" class="vp-pillbtn" data-cp="wquiz">✍ Trace it</button><button type="button" class="vp-pillbtn" data-cp="mclose">✕ Close</button></div></div></div>` : '');
  function mountWriter() {
    if (!C.modal) return; const box = C.host.querySelector('#vp-writer'); if (!box || !App.loadHanziWriter) return; const tok = ++wtok;
    App.loadHanziWriter().then((HW) => { if (tok !== wtok || !C.modal) return; box.innerHTML = '';
      wrt = HW.create(box, C.modal, { width: 260, height: 260, padding: 10, showOutline: true, strokeColor: '#2D1B4E', outlineColor: '#E5DEF7', highlightColor: '#7C3AED', strokeAnimationSpeed: 1, delayBetweenStrokes: 250 }); wrt.animateCharacter(); })
      .catch(() => { box.textContent = 'Stroke data needs an Internet connection. 需要网络加载笔顺数据。'; });
  }

  function quiz() { const q = C.qs[C.i]; return q.mode === 'stroke' ? quizStroke(q) : q.mode === 'building' ? quizBuilding(q) : q.mode === 'pictograph' ? quizPictograph(q) : q.mode === 'family' ? quizFamily(q) : q.mode === 'breakdown' ? quizBreakdown(q) : quizRadical(q); }

  function result() {
    const n = C.results.length; const ok = C.results.filter((r) => r.ok).length; const r = n ? ok / n : 0; const out = C.endAt >= 0;
    const wrong = [...new Set(C.results.filter((x) => !x.ok).map((x) => x.q.ch))]; const cleared = [...new Set(C.cleared)];
    const rows = wrong.map((c) => { const i = C.info[c] || {}; return `<div class="vp-wrow"><b>${esc(c)}</b><span>${esc(i.p || '')}</span><span>${esc(i.m || '')}</span><small>${esc(i.rad || '')}</small><button type="button" class="vp-wp" data-cp="say" data-t="${esc(c)}">▶</button></div>`; }).join('');
    return `<div class="vp"><div class="vp-card vp-sum">${mascot(out ? 'too_hard' : r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard', 140)}
      <h2>${ok} / ${n} correct 答对</h2><p>${Math.round(r * 100)}% · ${C.xp} XP</p>${out ? '<p class="vp-outmsg">💔 Out of hearts! 爱心用完了。XP was reset to 0 — start a new attempt to earn XP again. 经验已归零，重新开始练习可再次获得经验。</p>' : ''}
      ${cleared.length ? `<p class="vp-clear">🎉 Cleared from your mistakes 已移出错题: ${cleared.map(esc).join(' · ')}</p>` : ''}${C.review ? `<p class="vp-small">${wrongList().length} character(s) still to review. 还有 ${wrongList().length} 个字待复习。</p>` : ''}
      ${wrong.length ? `<h3>Review your mistakes 错题回顾</h3><div class="vp-wlist">${rows}</div>` : '<p>🌟 Perfect round! 全部答对！</p>'}
      <div class="vp-lbtns">${wrong.length ? `<button type="button" class="vp-btn main" data-cp="redo" data-w="${esc(wrong.join('|'))}">▶ Practise mistakes 练习错题</button>` : ''}
        <button type="button" class="vp-btn ${out ? 'main' : ''}" data-cp="again">↻ ${out ? 'Start again 重新开始' : 'Try again'}</button><button type="button" class="vp-btn" data-cp="hub">‹ Back to modes</button></div></div></div>`;
  }

  function explainHook() {
    const q = C.qs[C.i]; if (App.practiceRelated) App.practiceRelated.mark(C.host, C.view === 'quiz' ? q : null); if (C.view !== 'quiz' || !C.locked || !q || !App.practiceExplain) return;
    App.practiceExplain.attach(C.host, { text: q.mode === 'family' ? q.correct.join('') : q.ch, py: (C.info[q.ch] || {}).p, showPy: pyOn() });
  }
  function paint() {
    if (!C.host) return;
    if (sctl) { sctl.destroy(); sctl = null; }
    C.host.innerHTML = loc(C.view === 'quiz' ? quiz() : C.view === 'result' ? result() : hub());
    if (C.view === 'quiz' && C.modal) mountWriter();
    explainHook();
    if (C.view === 'quiz' && C.qs[C.i] && C.qs[C.i].mode === 'stroke') mountStroke(C.qs[C.i]);
  }

  // ---------- events ----------
  function onClick(e) {
    if (!C.host.querySelector('.vp')) return;
    const el = e.target.closest('[data-cp]'); if (!el || el.disabled || (el.classList && el.classList.contains('dis'))) return;
    switch (el.dataset.cp) {
      case 'say': try { App.playAudio(el.dataset.t, 'zh-CN', 0.9); } catch (err) { /* audio optional */ } break;
      case 'start': start(el.dataset.mode || 'mixed'); break;
      case 'review': start('mixed', wrongList(), true); break;
      case 'redo': start(C.mode, el.dataset.w.split('|')); break;
      case 'again': start(C.mode); break;
      case 'hub': C.view = 'hub'; C.modal = null; paint(); break;
      case 'overview': C.ctx.onOverview(); break;
      case 'all': C.ctx.onAll(); break;
      case 'exit': exitAsk(() => { C.view = 'hub'; paint(); }); break;
      case 'pick': answer(Number(el.dataset.k)); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'strokes': C.modal = C.qs[C.i].ch; paint(); break;
      case 'mclose': C.modal = null; wtok++; paint(); break;
      case 'wanim': if (wrt) wrt.animateCharacter(); break;
      case 'wquiz': if (wrt) wrt.quiz(); break;
      case 'fpick': pickFamily(Number(el.dataset.k)); break;
      case 'bank': { const bi = Number(el.dataset.k); if ((C.slots || []).includes(bi)) { C.slots[C.slots.indexOf(bi)] = null; paint(); } else place(bi); break; }
      case 'slot': { const k = Number(el.dataset.k); if (!C.locked && C.slots && C.slots[k] != null) { C.slots[k] = null; paint(); } break; }
      case 'bcheck': checkBuild(); break;
      case 'sanim': if (sctl) sctl.animate(); break;
      case 'sguide': if (sctl) { const on = sctl.toggleGuide(); if (el.classList && el.classList.toggle) el.classList.toggle('on', on); } break;
      case 'sundo': if (sctl && !C.locked) sctl.undo(); break;
      case 'sclear': case 'stry': if (sctl) sctl.restart(0); break;
      case 'sbrush': C.brush = C.brush === false; paint(); break;
      case 'sfx': LS.set('vp_sfx', !sfxOn()); if (sfxOn() && App.practiceSfx) App.practiceSfx.play(true); paint(); break;
      case 'pytoggle': { e.preventDefault(); const pm = el.dataset.mode || pyMode(); setPyFor(pm, !pyOnFor(pm)); paint(); break; }
      default: break;
    }
  }
  function onKey(e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !C.host.querySelector('.vp')) return;
    const el = e.target.closest && e.target.closest('.cp-mode'); if (!el || el.classList.contains('dis')) return; e.preventDefault(); start(el.dataset.mode || 'mixed');
  }
  function onChange(e) {
    const t = e.target.dataset && e.target.dataset.cpSel; if (!t || !C.host.querySelector('.vp')) return;
    if (t === 'level') { C.level = e.target.value; const l = C.ctx.lessons.find((x) => x.level === C.level); if (l) C.ctx.onLesson(l.id); } else C.ctx.onLesson(e.target.value);
  }

  // Pause & continue: the set is auto-saved while it is open (practice-resume.js). Opening an exercise that has an unfinished set asks Continue / Start over.
  const resumeTag = (m) => `cp|${C.lessonId}|${m}`;
  // Exit button: "Leave this session?" (Save & Exit / Exit Without Saving / Keep Learning).
  function exitAsk(leave) {
    const P = App.practiceResume; const answered = C.i + (C.locked ? 1 : 0);
    if (!P || !answered) { if (!P && !window.confirm('Leave this practice? 要离开练习吗？')) return; leave(); return; } // nothing answered yet: nothing to save
    const L0 = ((C.ctx && C.ctx.lessons) || []).find((l) => l.id === C.lessonId) || {}; const tag = resumeTag(C.mode);
    P.confirmExit({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Characters 汉字', mode: C.mode, n: C.i + 1, total: C.qs.length, answered },
      { onSave: () => { P.save(tag, C, ['info', 'comp', 'cmp', 'rel', 'famList', 'chars']); leave(); }, onDiscard: () => { leave(); P.clear(tag); } });
  }
  function resumeHook() {
    if (App.practiceLayout) App.practiceLayout.mobile(C.host);
    const P = App.practiceResume; if (!P || !C.host) return;
    if (C.view === 'quiz') P.save(resumeTag(C.mode), C, ['info', 'comp', 'cmp', 'rel', 'famList', 'chars']); else if (C.view === 'result') P.clear(resumeTag(C.mode));
  }
  { const _paint = paint; paint = function () { _paint(); try { resumeHook(); } catch (e) { /* optional */ } }; }
  { const _start = start; start = function () {
    const a = arguments; const P = App.practiceResume; const mode = a[0]; const r = P && !a[2] && mode ? P.load(resumeTag(mode)) : null;
    if (!r) return _start.apply(null, a);
    const L0 = ((C.ctx && C.ctx.lessons) || []).find((l) => l.id === C.lessonId) || {};
    P.ask({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Characters 汉字', mode, answered: r.answered, total: r.data.qs.length, at: r.at },
      { onContinue: async () => { const d = r.data; await loadData(); await loadKnowledge(); await loadInfo(); if (d.mode === 'family') await loadFamilies(); Object.assign(C, d, { view: 'quiz', modal: null }); if (C.locked) next(); else paint(); }, onRestart: () => { P.clear(resumeTag(mode)); _start.apply(null, a); } });
  }; }
  App.charPractice = {
    mount(host, ctx) {
      C.host = host; C.ctx = ctx;
      if (!host._cp) {
        host._cp = true; host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey);
        // drag a component from the bank into a box (tapping works too)
        host.addEventListener('dragstart', (e) => { const t = e.target.closest && e.target.closest('[data-cp="bank"]'); if (t) { C.drag = Number(t.dataset.k); if (e.dataTransfer) { e.dataTransfer.setData('text/plain', String(C.drag)); e.dataTransfer.effectAllowed = 'move'; } } });
        host.addEventListener('dragover', (e) => { if (e.target.closest && e.target.closest('[data-cp="slot"]')) e.preventDefault(); });
        host.addEventListener('drop', (e) => { const s = e.target.closest && e.target.closest('[data-cp="slot"]'); if (!s || C.drag == null) return; e.preventDefault(); place(C.drag, Number(s.dataset.k)); C.drag = null; });
      }
      if (C.lessonId !== ctx.lessonId) { C.lessonId = ctx.lessonId; C.view = 'hub'; C.level = null; C.info = {}; C.comp = {}; C.cmp = {}; C.rel = {}; }
      C.chars = G.chars(ctx.lesson);
      if (App.practiceRelated && ctx.lesson && !ctx.loading) App.practiceRelated.prefetch(ctx);
      paint();
      if (ctx.lesson && !ctx.loading) loadKnowledge().then(() => loadInfo()).then(() => loadFamilies()).then(() => { if (C.view === 'hub') paint(); }).catch(() => {});
    },
  };

  const CSS = `
  .cp-banner{position:relative;overflow:hidden;display:flex;align-items:center;gap:18px;min-height:212px;border-radius:26px;background:linear-gradient(120deg,#E4D7FF,#F3EBFF 70%,#FBF3FF);margin-bottom:12px;box-shadow:0 4px 18px rgba(124,58,237,.12)}
  .cp-bimg{height:212px;width:auto;flex:none;-webkit-mask-image:linear-gradient(to right,#000 85%,transparent);mask-image:linear-gradient(to right,#000 85%,transparent)}.cp-bt{display:flex;flex-direction:column;align-items:flex-start;gap:10px;position:relative;z-index:1}.cp-bt h1{margin:0;font-size:30px;color:#2D1B4E}
  .cp-brt{position:absolute;right:0;bottom:0;height:72%;width:auto;-webkit-mask-image:linear-gradient(to right,transparent,#000 40%);mask-image:linear-gradient(to right,transparent,#000 40%);pointer-events:none}
  .vp-start.sm{padding:10px 26px;font-size:16px;width:100%}
  .cp-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
  .cp-mode{position:relative;overflow:hidden;border-radius:20px;padding:14px;cursor:pointer;color:#2D1B4E;box-shadow:0 4px 16px rgba(124,58,237,.12);display:flex;flex-direction:column;gap:6px;background:var(--bg) center 10px/100% auto no-repeat,#F5EEFF}
  .cp-mode>*{position:relative}.cp-mode:hover:not(.dis){transform:translateY(-3px)}.cp-mode.dis{cursor:default;filter:saturate(.7);opacity:.85}.cp-mode p{margin:2px 0 4px;font-size:13px;color:#4C3A75;min-height:36px}.cp-prev{width:100%;aspect-ratio:326/118}
  .cp-mfoot{display:flex;align-items:center;gap:8px}.cp-mfoot em{font-style:normal;font-size:12.5px;font-weight:700;margin-left:auto}
  .cp-lc{display:flex;align-items:center;gap:10px;background:#FAF5FF;border-radius:14px;padding:6px 10px}.cp-lch{width:46px;height:46px;border-radius:12px;background:#fff;border:1.5px solid #E5DEF7;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:28px;font-weight:700;color:#2D1B4E;flex:none}
  .cp-lcp{font-weight:800;color:#6D28D9;min-width:54px}.cp-lcm{flex:1;color:#4C3A75;border-left:1px solid #E5DEF7;padding-left:10px;font-size:14px}
  .cp-leg{display:grid;gap:10px;font-size:13px;color:#4C3A75}.cp-leg i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:6px;background:#7C3AED}.cp-leg i.b{background:#D9CCFA}.cp-leg b{margin-left:8px}.cp-wart{height:84px;width:auto}
  .cp-qcard{position:relative;overflow:hidden;border-radius:26px;background:linear-gradient(180deg,#F0E6FF,#F8F2FF);padding:12px 18px 0;box-shadow:0 4px 16px rgba(124,58,237,.10)}
  .cp-ask{display:flex;align-items:center;gap:8px}.cp-qm{height:110px;width:auto;margin-left:-8px;-webkit-mask-image:linear-gradient(to right,transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(to right,transparent,#000 14%,#000 86%,transparent)}
  .cp-bubble{flex:1;background:#E9DDFF;border-radius:999px;padding:14px 26px;font-size:22px;font-weight:800;color:#2D1B4E;box-shadow:0 3px 10px rgba(124,58,237,.12)}
  .cp-qbody{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:22px;align-items:center;padding:16px 4px 14px}@media(max-width:800px){.cp-qbody{grid-template-columns:1fr}}
  .cp-big{aspect-ratio:1;border:3px solid #C4B5FD;border-radius:22px;background:linear-gradient(135deg,transparent 49.6%,#D9CCFA 49.6%,#D9CCFA 50.4%,transparent 50.4%),linear-gradient(45deg,transparent 49.6%,#D9CCFA 49.6%,#D9CCFA 50.4%,transparent 50.4%),linear-gradient(#D9CCFA 1px,transparent 1px) center/100% 50%,linear-gradient(90deg,#D9CCFA 1px,transparent 1px) center/50% 100%,#fff;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:150px;font-weight:700;color:#2D1B4E;box-shadow:0 8px 20px rgba(124,58,237,.15)}
  .cp-meta{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:12px;font-size:20px;color:#4C3A75;flex-wrap:wrap}.cp-meta b{font-size:26px;color:#2D1B4E}.cp-meta .vl{width:1px;height:26px;background:#CFC3EE}
  .cp-opts{display:grid;grid-template-columns:1fr 1fr;gap:16px}.cp-opt{position:relative;aspect-ratio:1.45;border-radius:22px;border:3px solid #ECE4FB;background:rgba(255,255,255,.95);font-family:var(--font-chinese,inherit);font-size:74px;font-weight:700;color:#2D1B4E;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.10)}
  .cp-opt:hover:not(:disabled){border-color:#A78BFA}.cp-opt.ok{border-color:#22C55E;background:#EAF8EE}.cp-opt.bad{border-color:#EF4444;background:#FEF2F2}.cp-opt .vp-ick{right:10px;top:10px;transform:none}
  .cp-fb{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:6px -18px 0;padding:8px 24px;background:#E3F6E8}.cp-fb.bad{background:#FDEEEE}.cp-fbt{flex:1;min-width:200px;font-size:24px}.cp-fbt b{color:#1F2937}.cp-fbt small{display:block;font-size:13px;color:#6B5B8E}.cp-hz{font-family:var(--font-chinese,inherit);font-weight:800}
  .cp-detail h3{margin-bottom:12px}.cp-ph{background:#F7F3FF;border-radius:14px;padding:14px;color:#6B5B8E;margin-bottom:12px;font-size:15px}
  .cp-rad{display:flex;align-items:center;gap:14px;padding-bottom:12px;border-bottom:1px solid #EDE6FB;margin-bottom:12px}.cp-radt{width:88px;height:88px;border-radius:18px;background:linear-gradient(135deg,#FDE7F1,#FFF1F7);display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:56px;font-weight:700;color:#9F1239;box-shadow:0 4px 10px rgba(190,24,93,.15);flex:none}
  .cp-radi{display:flex;flex-direction:column;gap:2px;border-left:1px solid #E5DEF7;padding-left:12px}.cp-radi b{font-family:var(--font-chinese,inherit);font-size:24px}.cp-radi b.p{font-family:inherit;font-size:20px;color:#2D1B4E}.cp-radi span{color:#4C3A75}
  .cp-kpic{width:100%;max-height:200px;object-fit:contain;border-radius:14px;background:#fff;margin:6px 0}.rk-p{font-size:14px;color:#2D1B4E;margin:6px 0;line-height:1.45}
  .cp-h4{display:flex;align-items:center;margin:12px 0 8px;font-size:16px;color:#4C1D95}.cp-h4 .vp-ic{height:26px}
  .cp-rels{display:flex;gap:12px;margin-bottom:12px}.cp-rels div{text-align:center}.cp-rels span{display:grid;place-items:center;width:68px;height:68px;border-radius:16px;background:linear-gradient(135deg,#FDE7F1,#FFF1F7);font-family:var(--font-chinese,inherit);font-size:40px;font-weight:700;color:#2D1B4E;box-shadow:0 3px 8px rgba(190,24,93,.12)}.cp-rels small{font-weight:700;color:#2D1B4E}
  .cp-bhero{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;border-radius:24px;background:linear-gradient(120deg,#EADFFF,#F7F0FF);padding:14px 18px 14px 150px;margin-bottom:14px;min-height:232px}
  .cp-bmas{position:absolute;left:0;bottom:0;height:224px;width:auto;-webkit-mask-image:linear-gradient(to right,#000 80%,transparent);mask-image:linear-gradient(to right,#000 80%,transparent)}
  .cp-bchar{width:190px;text-align:center;background:linear-gradient(160deg,#F1E8FF,#E6D8FF);border-radius:22px;padding:6px 8px 10px;box-shadow:0 6px 16px rgba(124,58,237,.18)}.cp-bchar b{display:block;font-size:26px;color:#2D1B4E}.cp-bchar span{font-size:22px;color:#4C3A75}
  .cp-bbig{font-family:var(--font-chinese,inherit);font-size:112px;font-weight:700;color:#2D1B4E;line-height:1.15}.cp-op{font-size:34px;font-weight:800;color:#7C3AED}
  .cp-comp{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;border-radius:18px;padding:30px 18px 10px;min-width:150px;box-shadow:0 4px 12px rgba(124,58,237,.12)}
  .cp-comp.m{background:linear-gradient(180deg,#FDE7F1,#FFF1F7)}.cp-comp.s{background:linear-gradient(180deg,#E3EEFF,#F1F6FF)}.cp-comp.n{background:linear-gradient(180deg,#F1E8FF,#F8F2FF);padding-top:14px}
  .cp-tag{position:absolute;top:-4px;left:50%;transform:translateX(-50%);font-style:normal;font-size:14px;font-weight:800;border-radius:12px 12px 0 0;padding:4px 14px;white-space:nowrap}.cp-tag.m{background:#FBD5E8;color:#9D174D}.cp-tag.s{background:#CFE0FF;color:#1D4ED8}
  .cp-ctile{font-family:var(--font-chinese,inherit);font-size:72px;font-weight:700;color:#2D1B4E;line-height:1.1}.cp-comp b{font-size:20px;color:#2D1B4E;min-height:24px}.cp-cq{font-size:30px;font-weight:800;color:#A78BFA}
  .cp-btiny{width:84px;height:84px;border-radius:16px;background:#fff;border:2px solid #D9CCFA;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:52px;font-weight:700;color:#2D1B4E}
  .cp-bq{background:rgba(255,255,255,.95);border-radius:24px;padding:14px 22px 18px;margin-bottom:14px;box-shadow:0 4px 16px rgba(124,58,237,.10)}
  .cp-bopts{display:flex;gap:40px;justify-content:center;margin:10px 0 16px;flex-wrap:wrap}.cp-bopt{position:relative;width:190px;height:150px;border-radius:20px;border:3px solid #E5DEF7;background:#fff;font-family:var(--font-chinese,inherit);font-size:92px;font-weight:700;color:#2D1B4E;cursor:pointer}
  .cp-bopt.m{background:#FFEAF3;border-color:#F8B4D4}.cp-bopt.s{background:#E6F0FF;border-color:#B6CFFA}.cp-bopt.ok{border-color:#22C55E;box-shadow:0 0 0 3px rgba(34,197,94,.25)}.cp-bopt.bad{border-color:#EF4444}.cp-bopt:hover:not(:disabled){border-color:#A78BFA}.cp-bopt .vp-ick{right:-12px;top:-12px;transform:none}
  .cp-bfb{display:flex;align-items:center;gap:14px;border-radius:18px;padding:6px 18px;background:#E3F6E8}.cp-bfb.bad{background:#FDEEEE}.cp-bfm{height:92px;width:auto;margin:-26px 0 -8px;-webkit-mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent)}
  .cp-center{text-align:center;margin-top:14px}.cp-note{background:#F5EFFF;border-left:5px solid #A78BFA;border-radius:12px;padding:14px 16px;font-size:17px;line-height:1.5;color:#2D1B4E}
  .cp-cmpt{font-size:16px;color:#4C3A75;margin:0 0 10px}.cp-cmp{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.cp-cmp div{background:#F8F4FF;border:1.5px solid #E5DEF7;border-radius:14px;text-align:center;padding:6px 4px;display:flex;flex-direction:column;gap:2px}
  .cp-cmp span{font-family:var(--font-chinese,inherit);font-size:44px;font-weight:700;color:#2D1B4E;line-height:1.1}.cp-cmp b{font-size:17px}.cp-cmp small{font-size:12.5px;color:#6B5B8E}
  .pm-bar{padding-left:130px;position:relative;min-height:84px}.pm-bm{position:absolute;left:6px;bottom:0;height:112px;width:auto;-webkit-mask-image:linear-gradient(to right,transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(to right,transparent,#000 14%,#000 86%,transparent)}
  .pm-q{flex:1;min-width:200px}.pm-pr{display:flex;align-items:center;gap:12px}.pm-pr .vp-prog{flex:1}
  .pm-card{position:relative;overflow:hidden;border-radius:26px;background:linear-gradient(180deg,#F0E6FF,#F8F2FF);padding:16px 22px 0;box-shadow:0 4px 16px rgba(124,58,237,.10)}.pm-h{margin:0 0 12px;font-size:22px;text-align:center;color:#2D1B4E}
  .pm-row{display:flex;align-items:center;justify-content:center;gap:22px;margin:6px 0 18px;flex-wrap:wrap}.pm-pic{width:min(420px,100%);height:206px;border-radius:20px;overflow:hidden;background:#fff;border:3px solid #DDD0FA;box-shadow:0 8px 22px rgba(124,58,237,.18);display:grid;place-items:center}
  .pm-img{width:100%;height:100%;object-fit:cover}.pm-emoji{font-size:130px;line-height:1}.pm-arrow{font-size:34px;color:#7C3AED;font-weight:800}
  .pm-q2{width:130px;height:130px;border-radius:20px;background:linear-gradient(135deg,#F1E8FF,#E6D8FF);border:3px solid #D9CCFA;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:84px;font-weight:700;color:#A78BFA}.pm-q2.ok{color:#2D1B4E;border-color:#22C55E;background:#EAF8EE}.pm-q2.bad{color:#B91C1C;border-color:#EF4444}
  .pm-opts{display:grid;grid-template-columns:1fr 1fr;gap:16px;max-width:760px;margin:0 auto 16px}.pm-opt{position:relative;height:92px;border-radius:20px;border:3px solid #ECE4FB;background:rgba(255,255,255,.95);font-family:var(--font-chinese,inherit);font-size:62px;font-weight:700;color:#2D1B4E;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.10)}
  .pm-opt:hover:not(:disabled){border-color:#A78BFA}.pm-opt.ok{border-color:#22C55E;background:#EAF8EE}.pm-opt.bad{border-color:#EF4444;background:#FEF2F2}
  .pm-fb{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:6px -22px 0;padding:8px 26px;background:#E3F6E8}.pm-fb.bad{background:#FDEEEE}
  .pm-big{position:relative;height:190px;border-radius:18px;margin-bottom:10px;background:radial-gradient(circle at 50% 60%,#E5F5EE,#F3EEFF);display:grid;place-items:center;overflow:hidden}.pm-big.img{background:linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,.35)),var(--pic) center/cover}
  .pm-big span{position:relative;z-index:1;font-family:var(--font-chinese,inherit);font-size:120px;font-weight:700;color:#1E1B4B}.pm-big em{position:absolute;font-style:normal;font-size:130px;opacity:.18}
  .pm-note{background:#F5EFFF;border-left:5px solid #A78BFA;border-radius:12px;padding:12px 14px;font-size:17px;line-height:1.5;color:#2D1B4E}.pm-prog{margin-top:14px;border-top:1px solid #EDE6FB;padding-top:12px}.pm-comp b{color:#7C3AED}
  .fm-card{position:relative;overflow:hidden;border-radius:26px;background:linear-gradient(180deg,#F0E6FF,#F8F2FF);padding:16px 20px 0;box-shadow:0 4px 16px rgba(124,58,237,.10)}.fm-h{margin:0 0 14px;font-size:21px;color:#2D1B4E;border-left:5px solid #F43F8E;padding-left:12px}
  .fm-body{display:grid;grid-template-columns:230px minmax(0,1fr);gap:18px;align-items:start}@media(max-width:800px){.fm-body{grid-template-columns:1fr}}
  .fm-shared{background:linear-gradient(180deg,#FDE7F1,#FFF1F7);border-radius:20px;padding:14px;text-align:center;box-shadow:0 4px 12px rgba(190,24,93,.12)}.fm-shared b{display:block;font-size:19px;color:#2D1B4E;line-height:1.3}
  .fm-big{margin:10px auto 8px;width:160px;height:170px;border-radius:20px;background:#fff;border:2.5px solid #F9A8D4;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:118px;font-weight:700;color:#BE185D;box-shadow:0 6px 16px rgba(190,24,93,.15)}.fm-m{display:inline-block;background:rgba(255,255,255,.85);border-radius:999px;padding:4px 20px;font-size:18px;color:#4C1D95}
  .fm-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.fm-tile{position:relative;aspect-ratio:1.05;border-radius:20px;border:3px solid #ECE4FB;background:rgba(255,255,255,.95);font-family:var(--font-chinese,inherit);font-size:80px;font-weight:700;color:#2D1B4E;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,.10)}
  .fm-tile:hover:not(:disabled){border-color:#A78BFA}.fm-tile.on{background:#EEE3FF;border-color:#A78BFA}.fm-tile.ok{background:#EAF8EE;border-color:#22C55E}.fm-tile.bad{background:#FEF2F2;border-color:#EF4444}.fm-tile .vp-ick{right:-8px;top:-8px;transform:none;width:34px;height:34px}
  .fm-fb{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:14px -20px 0;padding:8px 26px;background:#E3F6E8}.fm-fb.bad{background:#FDEEEE}.fm-fm{height:104px;width:auto;margin:-18px 0 -8px;-webkit-mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent)}
  .fm-fbt{flex:1;min-width:220px;font-size:22px}.fm-fbt>b{font-size:28px;color:#15803D;display:flex;align-items:center;gap:8px}.fm-fb.bad .fm-fbt>b{color:#B91C1C}.fm-fbt small{display:block;font-size:13px;color:#6B5B8E}
  .fm-row{display:flex;align-items:center;gap:14px;background:#FAF5FF;border-radius:16px;padding:8px 12px;margin-bottom:10px}.fm-rt{width:76px;height:76px;border-radius:14px;background:#fff;border:1.5px solid #E5DEF7;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:48px;font-weight:700;color:#BE185D;flex:none}
  .fm-row>div{display:flex;flex-direction:column;border-left:1px solid #E5DEF7;padding-left:14px;font-size:18px}.fm-row b{font-size:20px}
  .fm-tip{display:flex;align-items:center;gap:10px;background:#F5EFFF;border-radius:14px;padding:10px 12px;margin-top:6px;font-size:16px;color:#2D1B4E}.fm-pn{float:right;color:#2D1B4E}
  .cb-card{position:relative;overflow:hidden;border-radius:26px;background:linear-gradient(180deg,#F0E6FF,#F8F2FF);padding:12px 18px 16px;box-shadow:0 4px 16px rgba(124,58,237,.10)}
  .cb-hint{display:flex;align-items:stretch;gap:14px;border-radius:18px;background:rgba(255,255,255,.7);margin-top:8px;overflow:hidden;min-height:96px}.cb-scene{flex:1;background:url('/assets/practice/f-mtn-l.png') left center/cover no-repeat,linear-gradient(120deg,#DCEBFF,#FDE7F1)}
  .cb-info{display:flex;flex-direction:column;justify-content:center;gap:8px;padding:8px 26px;min-width:260px;border-left:1px solid #E5DEF7;font-size:22px}.cb-info b{font-size:26px;color:#2D1B4E}.cb-info b.py{color:#6D28D9}
  .cb-tag{font-style:normal;background:#EDE5FF;color:#5B21B6;font-weight:800;font-size:16px;border-radius:999px;padding:4px 16px;margin-right:10px;display:inline-block}
  .cb-area{display:flex;align-items:center;justify-content:center;gap:30px;margin:14px 0;flex-wrap:wrap}
  .cb-board{display:flex;gap:18px;padding:16px;border:2px solid #A78BFA;border-radius:14px;background:repeating-linear-gradient(to bottom,#D4C6F7 0 6px,transparent 6px 12px) center/1px 100% no-repeat,repeating-linear-gradient(to right,#D4C6F7 0 6px,transparent 6px 12px) center/100% 1px no-repeat,rgba(255,255,255,.7)}.cb-board.v{flex-direction:column}
  .cb-slot{width:112px;height:112px;border:2.5px dashed #A78BFA;border-radius:18px;background:#F6F0FF;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:68px;font-weight:700;color:#2D1B4E;cursor:pointer}
  .cb-slot.on{background:#EEE3FF;border-style:solid;box-shadow:0 4px 12px rgba(124,58,237,.2)}.cb-slot.ok{border-color:#22C55E;background:#EAF8EE}.cb-slot.bad{border-color:#EF4444;background:#FEF2F2}
  .cb-arrow{font-size:44px;color:#7C3AED}.cb-result{width:170px;height:170px;border-radius:24px;background:linear-gradient(135deg,#FFE9F4,#FFF5FA);border:3px solid #FBCFE8;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:110px;font-weight:700;color:#C4B5FD;box-shadow:0 0 24px rgba(244,114,182,.25)}.cb-result.ok{color:#2D1B4E;border-color:#F9A8D4}.cb-result.bad{color:#B91C1C;border-color:#FCA5A5}
  .cb-bank{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:rgba(255,255,255,.75);border-radius:18px;padding:12px 16px}.cb-bl{font-weight:800;color:#2D1B4E;font-size:17px;padding-right:16px;border-right:1px solid #E5DEF7;line-height:1.3}.cb-bl small{font-size:15px}
  .cb-tile{position:relative;width:92px;height:84px;border-radius:16px;border:2px solid #DDD0FA;background:#fff;font-family:var(--font-chinese,inherit);font-size:52px;font-weight:700;color:#2D1B4E;cursor:grab;box-shadow:0 3px 8px rgba(124,58,237,.12)}
  .cb-tile.used{background:#EDE3FF;border-color:#A78BFA}.cb-tile .cb-ck{right:-8px;top:-8px;width:26px;height:26px;font-size:15px;transform:none;background:#7C3AED}
  .cb-foot{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:14px}.cb-check{height:60px;padding:0 44px;border:0;border-radius:999px;background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;font-size:21px;font-weight:800;box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer}.cb-check:disabled{background:linear-gradient(135deg,#C4B5FD,#DDD0FA);box-shadow:none;cursor:default}
  .cb-fb{flex:1;min-width:240px;display:flex;align-items:center;gap:12px;border-radius:18px;padding:6px 16px;background:#E3F6E8}.cb-fb.bad{background:#FDEEEE}.cb-fm{height:70px;width:auto;margin:-8px 0;-webkit-mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(to right,transparent,#000 12%,#000 88%,transparent)}
  .cb-fbt{font-size:21px}.cb-fbt small{display:block;font-size:13px;color:#6B5B8E}
  .cb-comp{display:flex;align-items:center;gap:14px;padding:8px 0;border-bottom:1px solid #EDE6FB}.cb-comp:last-child{border-bottom:0}.cb-ct{width:84px;height:84px;border-radius:16px;background:#fff;border:1.5px solid #E5DEF7;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:52px;font-weight:700;color:#2D1B4E;box-shadow:0 3px 8px rgba(124,58,237,.12);flex:none}.cb-comp .cb-tag{font-size:14px;padding:3px 12px}.cb-comp>div div{margin:4px 0;font-size:17px}
  .cb-prog{text-align:center}.cb-prog b{font-size:34px;color:#2D1B4E;display:block;margin-bottom:8px}
  .cs-card{background:rgba(255,255,255,.95);border-radius:24px;padding:14px 18px 16px;margin-bottom:14px;box-shadow:0 4px 16px rgba(124,58,237,.10)}
  .cs-pill{display:flex;align-items:center;gap:10px;background:#F0E8FF;border-radius:16px;padding:10px 16px;font-size:21px;font-weight:800;color:#2D1B4E;margin-bottom:8px}.cs-pill .vp-ic{height:30px}
  .cs-info{display:flex;align-items:center;gap:12px;color:#4C3A75;font-size:18px;margin:0 0 6px 6px}.cs-info b{font-size:24px;color:#2D1B4E}
  .cs-acc{flex:none;width:210px;display:flex;flex-direction:column;align-items:center;gap:10px;background:#FAF7FF;border:1.5px solid #EDE6FB;border-radius:20px;padding:14px}.cs-acc h3{margin:0;font-size:15px;color:#2D1B4E}.cs-acc .cs-cheer{height:110px;width:auto;margin:0}.cs-acc .cs-btns{display:flex;flex-direction:column;gap:8px;width:100%}
  .cs-stage{position:relative;display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center}.cs-bl{position:absolute;left:0;top:0;height:150px;width:auto;opacity:.9;pointer-events:none}.cs-mas{height:222px;width:auto;position:relative;z-index:1}
  .cs-pad{position:relative;width:360px;height:360px;flex:none;border:3px solid #7C3AED;border-radius:18px;background:repeating-linear-gradient(to bottom,#BFA8F2 0 6px,transparent 6px 12px) center/1px 100% no-repeat,repeating-linear-gradient(to right,#BFA8F2 0 6px,transparent 6px 12px) center/100% 1px no-repeat,#fff;box-sizing:content-box;touch-action:none}
  .cs-writer{position:absolute;inset:0}.cs-nums{position:absolute;inset:0;pointer-events:none}.cs-num{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;border:2px solid #6B5B8E;background:rgba(255,255,255,.9);color:#4C3A75;font-size:14px;font-weight:800;display:grid;place-items:center}.cs-num.on{border-color:#7C3AED;color:#7C3AED}
  .cs-tools{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.cs-tb{border:1.5px solid #DDD0FA;background:#fff;border-radius:14px;padding:11px 18px;font-size:16px;font-weight:700;color:#2D1B4E;cursor:pointer;box-shadow:0 2px 6px rgba(124,58,237,.08)}.cs-tb:hover{border-color:#A78BFA}
  .cs-tb.brush{margin-left:auto;display:inline-flex;align-items:center;gap:8px}.cs-sw{width:42px;height:24px;border-radius:999px;background:#CBD5E1;position:relative;display:inline-block}.cs-sw::after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.15s}.cs-tb.brush.on .cs-sw{background:#7C3AED}.cs-tb.brush.on .cs-sw::after{left:21px}
  .cs-cells{display:flex;gap:14px;flex-wrap:wrap}.cs-cell{position:relative;width:150px;height:150px;border:2px solid #C4B5FD;border-radius:14px;background:repeating-linear-gradient(to bottom,#D9CCFA 0 5px,transparent 5px 10px) center/1px 100% no-repeat,repeating-linear-gradient(to right,#D9CCFA 0 5px,transparent 5px 10px) center/100% 1px no-repeat,#fff;box-sizing:content-box;touch-action:none}
  .cs-seq{display:grid;gap:8px;max-height:300px;overflow:auto}.cs-row{display:flex;align-items:center;gap:10px;background:#F7F3FF;border-radius:14px;padding:6px 10px}.cs-row.ok{background:#E3F6E8}
  .cs-n{width:30px;height:30px;border-radius:50%;background:#C4B5FD;color:#fff;display:grid;place-items:center;font-weight:800;flex:none}.cs-row.ok .cs-n{background:#22C55E}.cs-row b{font-family:var(--font-chinese,inherit);font-size:20px;min-width:70px}.cs-row small{flex:1;color:#6B5B8E;font-size:12.5px}.cs-ck{font-style:normal;color:#22C55E;font-weight:900;font-size:20px;width:22px;text-align:center}
  .cs-cheer{height:120px;width:auto;margin-left:auto}.cs-status{min-height:22px;margin-top:6px;font-weight:700;color:#5B4B7E}.cs-btns{display:grid;grid-template-columns:1fr 1.4fr;gap:10px}.cs-btns .vp-next{height:56px;font-size:18px;padding:0 10px}
  .cs-try{height:56px;border-radius:999px;border:2px solid #DDD0FA;background:#fff;font-size:18px;font-weight:800;color:#5B21B6;cursor:pointer}
  .vp-strokebtn.pur{background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;border:0;box-shadow:0 8px 20px rgba(124,58,237,.35)}.vp-strokebtn.pur .vp-ic{filter:brightness(0) invert(1)}`;
  if (!document.getElementById('cp-style')) { const st = document.createElement('style'); st.id = 'cp-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
