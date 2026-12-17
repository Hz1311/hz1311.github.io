/* vocab-home.js — Vocabulary 词汇 overview (word collection, search & filter, progress, daily review, links to the 5 practice modes).
 * Wraps App.renderVocabulary (loaded after vocab-list.js): the old dictionary list stays available through "View all words".
 * Word status comes from the learner's Practice results kept in this browser (vp_mastery_v1):
 *   Mastered = answered correctly and not missed since · Review = missed and not cleared yet · Learning = not practised yet.
 * No Image Match (dropped on purpose). The per-word detail screen is not part of this page yet. */
(function () {
  'use strict';
  const App = window.App; if (!App || !App.renderVocabulary) return;
  const orig = App.renderVocabulary.bind(App);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } } };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const PER = 6;
  const H = { detail: null, all: [], host: null, level: 'ALL', lesson: 'ALL', q: '', tab: 'all', page: 1, showAll: false, loaded: false };
  const mean = (v) => (App.mean ? App.mean(v) : (v.meaningEn || v.meaningVi || ''));
  const sortKey = (p) => String(p || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-zü]/g, '');
  const practicable = (id) => /^(hsk3c1|found)/i.test(String(id || ''));

  function statusMap() {
    const all = LS.get('vp_mastery_v1', {}); const out = {};
    H.all.forEach((v) => { const L = all[v.lessonId]; const w = L && L.wrong && L.wrong[v.hanzi]; const ok = L && L.modes && Object.keys(L.modes).some((m) => L.modes[m] && L.modes[m][v.hanzi]);
      out[v.id] = w ? 'review' : ok ? 'mastered' : 'learning'; });
    return out;
  }
  const lessonName = (v) => (v.lessonNo != null ? `Lesson ${v.lessonNo}${v.lessonTitleZh ? ' · ' + v.lessonTitleZh : ''}` : String(v.lessonId || ''));
  const levelsOf = () => [...new Set(H.all.map((v) => v.levelCode).filter(Boolean))];
  const lessonsOf = () => { const m = new Map(); H.all.filter((v) => H.level === 'ALL' || v.levelCode === H.level).forEach((v) => { if (!m.has(v.lessonId)) m.set(v.lessonId, { id: v.lessonId, no: v.lessonNo, name: lessonName(v) }); }); return [...m.values()].sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true })); };

  function filtered(st) {
    const q = H.q.trim().toLowerCase();
    return H.all.filter((v) => (H.level === 'ALL' || v.levelCode === H.level) && (H.lesson === 'ALL' || v.lessonId === H.lesson) && (H.tab === 'all' || (H.tab === 'saved' ? new Set(LS.get('vh_bookmarks', [])).has(v.id) : st[v.id] === H.tab))
      && (!q || [v.hanzi, v.pinyin, sortKey(v.pinyin), v.meaningEn, v.meaningVi].some((f) => String(f || '').toLowerCase().includes(q))));
  }
  function practiceLesson(list) { const v = list.find((x) => practicable(x.lessonId)) || H.all.find((x) => practicable(x.lessonId)) || list[0]; return v && v.lessonId; }
  const go = (g) => { if (g.mode && App.vocabPractice) App.vocabPractice.wantMode = g.mode; App.practiceDeepLink = { tab: g.tab, lessonId: g.lessonId }; window.location.hash = '#/practice'; if (window.location.hash === '#/practice' && App.render) { /* hashchange will render */ } };

  function pager(total) {
    const pages = Math.max(1, Math.ceil(total / PER)); const p = Math.min(H.page, pages); const nums = new Set([1, 2, 3, pages - 1, pages, p - 1, p, p + 1].filter((n) => n >= 1 && n <= pages));
    const arr = [...nums].sort((a, b) => a - b); const out = []; arr.forEach((n, i) => { if (i && n - arr[i - 1] > 1) out.push('<span class="vh-dots">…</span>'); out.push(`<button type="button" class="vh-pn ${n === p ? 'on' : ''}" data-vh="page" data-p="${n}">${n}</button>`); });
    return `<div class="vh-pager"><button type="button" class="vh-pn" data-vh="page" data-p="${Math.max(1, p - 1)}" ${p === 1 ? 'disabled' : ''}>‹</button>${out.join('')}<button type="button" class="vh-pn" data-vh="page" data-p="${Math.min(pages, p + 1)}" ${p === pages ? 'disabled' : ''}>›</button></div>`;
  }
  const BADGE = { mastered: ['✔', 'Mastered', '已掌握'], learning: ['🎓', 'Learning', '学习中'], review: ['↻', 'Review', '待复习'] };

  function home() {
    const st = statusMap(); const list = filtered(st).slice().sort((a, b) => sortKey(a.pinyin).localeCompare(sortKey(b.pinyin)) || a.hanzi.localeCompare(b.hanzi));
    const marks = new Set(LS.get('vh_bookmarks', [])); const pages = Math.max(1, Math.ceil(list.length / PER)); if (H.page > pages) H.page = pages;
    const rows = list.slice((H.page - 1) * PER, H.page * PER).map((v) => { const s = st[v.id]; const b = BADGE[s];
      return `<div class="vh-row"><span class="vh-hz" lang="zh-CN" data-vh="open" data-id="${esc(v.id)}">${esc(v.hanzi)}</span><span class="vh-tx" data-vh="open" data-id="${esc(v.id)}"><b>${esc(v.pinyin)}</b><small>${esc(mean(v))}</small></span>
        <button type="button" class="vh-snd" data-vh="say" data-t="${esc(v.hanzi)}" aria-label="Listen">🔊</button><span class="vh-st ${s}">${b[0]} ${b[1]}<small>${b[2]}</small></span>
        <button type="button" class="vh-bm ${marks.has(v.id) ? 'on' : ''}" data-vh="mark" data-id="${esc(v.id)}" aria-label="Bookmark">${marks.has(v.id) ? '🔖' : '🏷'}</button></div>`; }).join('');
    const scope = H.all.filter((v) => (H.level === 'ALL' || v.levelCode === H.level) && (H.lesson === 'ALL' || v.lessonId === H.lesson)); const tot = scope.length;
    const n = (k) => scope.filter((v) => st[v.id] === k).length; const mast = n('mastered'); const rev = n('review'); const learned = mast + rev; const pct = tot ? Math.round(mast / tot * 100) : 0;
    const due = H.all.filter((v) => st[v.id] === 'review'); const dueLesson = (() => { const c = {}; due.forEach((v) => { c[v.lessonId] = (c[v.lessonId] || 0) + 1; }); return Object.keys(c).filter(practicable).sort((a, b) => c[b] - c[a])[0]; })();
    const pl = practiceLesson(scope.length ? scope : H.all);
    const tabs = [['all', 'All Words 全部', ''], ['learning', 'Learning 学习中', '🎓'], ['mastered', 'Mastered 已掌握', '✔'], ['review', 'Review 待复习', '↻'], ['saved', 'Saved 已收藏', '🔖']].map((t) => `<button type="button" class="vh-tab ${H.tab === t[0] ? 'on' : ''}" data-vh="tab" data-t="${t[0]}">${t[2]} ${t[1]}</button>`).join('');
    const modes = [['meaning', 'Meaning Choice · 词义选择', '🎯'], ['match', 'Word Match · 词语配对', '🧩'], ['listen', 'Listen & Identify · 听音识词', '🎧'], ['build', 'Sentence Building · 组句练习', '📝'], ['insights', 'Character Insights · 汉字解析', '🔍'], ['write', 'Write the Word · 词语书写', '✍️']]
      .map((m) => `<button type="button" class="vh-mode" data-vh="practice" data-mode="${m[0]}"><i>${m[2]}</i>${m[1]}</button>`).join('');
    return `<div class="vh"><div class="vp-crumb">🏠 › Home / <b>Vocabulary</b></div><div class="vp-head"><h1 class="vp-ptitle">Vocabulary · 词汇</h1><p>Learn, explore and remember Chinese words. 学习、探索并记住汉语词汇。</p></div>
      <div class="vp-grid"><div>
        <div class="vh-banner"><img src="/assets/mascot/hello.png" alt=""><div><h2>Build your Chinese vocabulary · 轻松积累词汇</h2><button type="button" class="vp-start" data-vh="practice" data-mode="mixed">▶ Continue Learning · 继续学习 ›</button></div></div>
        <div class="vh-filters"><select data-vh-sel="level" aria-label="HSK level"><option value="ALL">All levels 全部等级</option>${levelsOf().map((l) => `<option value="${esc(l)}" ${H.level === l ? 'selected' : ''}>${esc(String(l).replace('_', ' '))}</option>`).join('')}</select>
          <select data-vh-sel="lesson" aria-label="Lesson"><option value="ALL">All Lessons · 全部课程</option>${lessonsOf().map((l) => `<option value="${esc(l.id)}" ${H.lesson === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
          <input type="search" id="vh-q" value="${esc(H.q)}" placeholder="Search words, pinyin or meaning… 搜索词语、拼音或释义" aria-label="Search"></div>
        <div class="vh-tabs">${tabs}</div>
        <h2 class="vp-h">Your Word Collection · 我的词库</h2><div class="vh-grid">${rows || '<p>No words match. 没有符合条件的词语。</p>'}</div>
        <div class="vh-foot">${pager(list.length)}<button type="button" class="vp-lnk" data-vh="all">View all words · 查看全部词汇 ›</button></div>
        <h2 class="vp-h">Practice Vocabulary · 词汇练习</h2><div class="vh-modes">${modes}</div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3>Vocabulary Progress · 词汇进度</h3><div class="vp-row"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${pct * 3.6}deg,#EDE9FE 0)"><span><b>${pct}%</b></span></div>
          <div class="vh-stats"><div><b>${learned}</b> Learned 已学习</div><div><b>${rev}</b> To review 待复习</div><div><b>${mast}</b> Mastered 已掌握</div></div></div><small class="vp-src">Based on your Practice results in this browser. 基于你在本浏览器中的练习结果。</small></div>
        <div class="vp-card"><h3>Daily Review · 每日复习</h3><div class="vh-due"><b>${due.length}</b> word${due.length === 1 ? '' : 's'} due today<small>今日需复习 ${due.length} 个词汇</small></div>
          <button type="button" class="vp-start sm" data-vh="review" ${dueLesson ? '' : 'disabled'}>▶ Review Now · 立即复习</button></div>
        <div class="vp-card"><h3>Study Tip · 学习提示</h3><div class="gp-tip">Use spaced repetition to remember words more effectively. 使用间隔重复法，能够更高效地记住词汇。</div></div>
      </aside></div>${pl ? '' : ''}</div>`;
  }

  // ---------- word detail screen ----------
  const lang = () => (App.lang === 'VI' ? 'vi' : 'en');
  let KNOW = null;
  const knowledge = () => (KNOW = KNOW || fetch('/api/radicals/knowledge').then((r) => r.json()).then((j) => { const list = (j && j.data && j.data.list) || []; const by = {}; list.forEach((e) => { [...(e.forms || []), window.Simp ? window.Simp.s(e.radical) : e.radical].forEach((f) => { if (f && !by[f]) by[f] = e; }); }); return by; }).catch(() => ({})));
  const sortedList = (st) => filtered(st).slice().sort((a, b) => sortKey(a.pinyin).localeCompare(sortKey(b.pinyin)) || a.hanzi.localeCompare(b.hanzi));
  function detail() {
    const st = statusMap(); const v = H.all.find((x) => x.id === H.detail); if (!v) return home();
    const list = sortedList(st); const idx = list.findIndex((x) => x.id === v.id); const marks = new Set(LS.get('vh_bookmarks', [])); const b = BADGE[st[v.id]];
    const ex = v.exampleZh ? `<div class="vh-ex"><b class="cp-hz">${esc(v.exampleZh)}</b>${v.examplePinyin ? `<small>${esc(v.examplePinyin)}</small>` : ''}<span>${esc((lang() === 'vi' ? v.exampleVi : v.exampleEn) || v.exampleEn || v.exampleVi || '')}</span><button type="button" class="vh-snd" data-vh="say" data-t="${esc(v.exampleZh)}" aria-label="Listen">🔊</button></div>` : '<small>No example sentence for this word in the textbook data. 教材数据中暂无该词例句。</small>';
    const modes = [['meaning', 'Meaning Choice · 词义选择', '🎯'], ['match', 'Word Match · 词语配对', '🧩'], ['listen', 'Listen & Identify · 听音识词', '🎧'], ['build', 'Sentence Building · 组句练习', '📝'], ['insights', 'Character Insights · 汉字解析', '🔍'], ['write', 'Write the Word · 词语书写', '✍️']]
      .map((m) => `<button type="button" class="vh-mode" data-vh="wpractice" data-mode="${m[0]}"><i>${m[2]}</i>${m[1]}</button>`).join('');
    return `<div class="vh"><div class="vp-crumb"><a data-vh="back">Vocabulary</a> › <b>${esc(v.hanzi)}</b></div>
      <div class="vh-dh"><div class="vh-big" lang="zh-CN">${esc(v.hanzi)}</div><div class="vh-di"><div class="vh-dpy">${esc(v.pinyin)}</div><div class="vh-dm">${esc(mean(v))}${v.pos ? ` <em>${esc(v.pos)}</em>` : ''}</div>
        ${App.lang === 'VI' && v.hanviet ? `<div class="vh-dhv">Hán Việt: <b>${esc(v.hanviet)}</b></div>` : ''}<div class="vh-dbtn"><button type="button" class="vp-btn" data-vh="say" data-t="${esc(v.hanzi)}">🔊 Listen 听发音</button><button type="button" class="vp-btn" data-vh="slow" data-t="${esc(v.hanzi)}">🐢 Slow 慢速</button>
          <button type="button" class="vp-btn ${marks.has(v.id) ? 'main' : ''}" data-vh="mark" data-id="${esc(v.id)}">${marks.has(v.id) ? '🔖 Saved 已收藏' : '🏷 Save 收藏'}</button><span class="vh-st ${st[v.id]}">${b[0]} ${b[1]} ${b[2]}</span></div></div></div>
      <div class="vh-dc"><div class="vp-card"><h3>✍ Writing · 笔顺书写</h3><div id="vh-writers" class="vh-writers">Loading… 加载中</div><div class="vh-dbtn"><button type="button" class="vp-btn" data-vh="wanim">▶ Animate 演示</button><button type="button" class="vp-btn" data-vh="wquiz">✍ Trace it 描写</button></div><small class="vp-src">Stroke data needs Internet. 笔顺数据需要网络。</small></div>
        <div class="vp-card"><h3>🔍 Character analysis · 汉字解析</h3><div id="vh-analysis">Loading… 加载中</div></div>
        <div class="vp-card"><h3>🧩 Radicals · 部首（来自“214 部首”笔记）</h3><div id="vh-radical">Loading… 加载中</div></div>
        <div class="vp-card"><h3>💬 Example · 例句</h3>${ex}${v.mnemonicVi ? `<div class="gp-tip">${esc(v.mnemonicVi)}</div>` : ''}<small>${esc(lessonName(v))}</small></div>
        <div class="vp-card"><h3>🎯 Practice this word · 练习本词</h3><div class="vh-modes">${modes}</div></div></div>
      <div class="vh-dnav"><button type="button" class="vp-btn" data-vh="dprev" ${idx > 0 ? '' : 'disabled'}>‹ Previous word 上一词</button><span>${idx >= 0 ? `${idx + 1} / ${list.length}` : ''}</span><button type="button" class="vp-btn main" data-vh="dnext" ${idx >= 0 && idx < list.length - 1 ? '' : 'disabled'}>Next word 下一词 ›</button></div></div>`;
  }
  let W = { list: [], token: 0 };
  async function decorate() {
    const v = H.all.find((x) => x.id === H.detail); if (!v || !H.host) return; const tok = ++W.token; const $ = (id) => document.getElementById(id);
    const chars = Array.from(v.hanzi).filter((c) => HAN.test(c));
    if (App.loadHanziWriter) {
      App.loadHanziWriter().then((HW) => { if (tok !== W.token) return; const box = $('vh-writers'); if (!box) return; box.innerHTML = ''; W.list = chars.slice(0, 6).map((c) => { const d = document.createElement('div'); d.className = 'vh-wc'; box.appendChild(d); return HW.create(d, c, { width: 130, height: 130, padding: 6, showOutline: true, strokeColor: '#2D1B4E', outlineColor: '#E5DEF7', highlightColor: '#7C3AED', strokeAnimationSpeed: 1, delayBetweenStrokes: 200 }); }); W.list.forEach((w, i) => setTimeout(() => w.animateCharacter(), i * 1200)); })
        .catch(() => { const box = $('vh-writers'); if (box) box.textContent = 'Stroke animation needs an Internet connection. 需要网络加载笔顺。'; });
    }
    if (App.practiceExplain) { await App.practiceExplain.load(v.hanzi); if (tok === W.token && $('vh-analysis')) { const h = App.practiceExplain.html({ text: v.hanzi, py: v.pinyin, tr: mean(v), showPy: true }); $('vh-analysis').innerHTML = loc(h || '<small>—</small>').replace('<h4>💡 Detailed explanation · 详细解析</h4>', ''); } }
    const K = await knowledge(); if (tok !== W.token || !$('vh-radical')) return;
    const found = []; for (const c of chars) { let d = null; try { d = App.fetchHanziDetail ? await App.fetchHanziDetail(c) : null; } catch (e) { d = null; } const rad = d && d.radical ? (window.Simp ? window.Simp.s(d.radical.radical) : d.radical.radical) : ''; const e = K[rad]; if (e && !found.some((f) => f.e === e)) found.push({ c, e }); }
    if (tok !== W.token || !$('vh-radical')) return;
    $('vh-radical').innerHTML = loc(found.length ? found.map(({ c, e }) => { const t = e[lang()] || e.vi || {}; return `<div class="vh-rk"><div class="vh-rkt"><span class="cp-radt">${esc(e.forms[0])}</span><div><b>${esc(lang() === 'vi' ? (e.book_name || '') : ((window.RadicalsEn && window.RadicalsEn.radicalEn(e.number)) || ''))}</b><small>in ${esc(c)}</small></div></div>${e.picture ? `<img class="cp-kpic" src="${esc(e.picture)}" alt="">` : ''}${t.meaning ? `<p class="rk-p"><b>Meaning · 意义</b><br>${esc(t.meaning)}</p>` : ''}${t.position ? `<p class="rk-p"><b>Position · 位置</b><br>${esc(t.position)}</p>` : ''}${t.origin ? `<p class="rk-p"><b>Origin · 来源</b><br>${esc(t.origin)}</p>` : ''}</div>`; }).join('') + '<small class="vp-src">Source: “214 Bộ Thủ Tiếng Trung” notes. 来源：214 部首学习笔记。</small>' : '<small>This word has no radical from the 60 radicals of the notes. 该词没有笔记中 60 个部首之一。</small>');
  }
  const HAN = /[㐀-鿿]/;

  function paint() { if (!H.host) return; const keep = document.activeElement && document.activeElement.id === 'vh-q'; H.host.innerHTML = loc(H.detail ? detail() : home()); if (H.detail) decorate(); if (keep) { const el = document.getElementById('vh-q'); if (el) { el.focus(); const n = el.value.length; if (el.setSelectionRange) el.setSelectionRange(n, n); } } }

  function onClick(e) {
    const el = e.target.closest('[data-vh]'); if (!el || el.disabled) return; const st = statusMap();
    switch (el.dataset.vh) {
      case 'say': try { App.playAudio(el.dataset.t, 'zh-CN', 0.9); } catch (err) { /* optional */ } break;
      case 'open': H.detail = el.dataset.id; paint(); try { window.scrollTo(0, 0); } catch (err) { /* optional */ } break;
      case 'back': H.detail = null; W.token++; paint(); break;
      case 'slow': try { App.playAudio(el.dataset.t, 'zh-CN', 0.65); } catch (err) { /* optional */ } break;
      case 'dprev': case 'dnext': { const l = sortedList(st); const i = l.findIndex((x) => x.id === H.detail) + (el.dataset.vh === 'dnext' ? 1 : -1); if (l[i]) { H.detail = l[i].id; paint(); } break; }
      case 'wanim': (W.list || []).forEach((w, i) => { try { w.cancelQuiz(); w.animateCharacter(); } catch (err) { /* optional */ } }); break;
      case 'wquiz': (W.list || []).forEach((w) => { try { w.quiz(); } catch (err) { /* optional */ } }); break;
      case 'wpractice': { const v = H.all.find((x) => x.id === H.detail); if (v) go({ tab: 'vocab', lessonId: practicable(v.lessonId) ? v.lessonId : practiceLesson([v]), mode: el.dataset.mode }); break; }
      case 'tab': H.tab = el.dataset.t; H.page = 1; paint(); break;
      case 'page': H.page = Number(el.dataset.p); paint(); break;
      case 'mark': { const s = new Set(LS.get('vh_bookmarks', [])); const id = el.dataset.id; if (s.has(id)) s.delete(id); else s.add(id); LS.set('vh_bookmarks', [...s]); paint(); break; }
      case 'all': H.showAll = true; orig(H.host).then(() => { H.host.insertAdjacentHTML('afterbegin', '<button type="button" class="vp-btn" id="vh-back" style="margin-bottom:10px">‹ Back to Vocabulary overview 返回词汇总览</button>'); const b = document.getElementById('vh-back'); if (b) b.onclick = () => { H.showAll = false; mount(H.host); }; }); break;
      case 'practice': go({ tab: 'vocab', lessonId: practiceLesson(filtered(st)), mode: el.dataset.mode === 'mixed' ? null : el.dataset.mode }); break;
      case 'review': { const c = {}; H.all.filter((v) => st[v.id] === 'review').forEach((v) => { c[v.lessonId] = (c[v.lessonId] || 0) + 1; }); const id = Object.keys(c).filter(practicable).sort((a, b) => c[b] - c[a])[0]; if (id) { if (App.vocabPractice) App.vocabPractice.wantReview = true; go({ tab: 'vocab', lessonId: id }); } break; }
      default: break;
    }
  }
  function onChange(e) { const t = e.target.dataset && e.target.dataset.vhSel; if (!t) return; if (t === 'level') { H.level = e.target.value; H.lesson = 'ALL'; } else H.lesson = e.target.value; H.page = 1; paint(); }
  function onInput(e) { if (e.target && e.target.id === 'vh-q') { H.q = e.target.value; H.page = 1; paint(); } }

  async function mount(container) {
    H.host = container; if (!container._vh) { container._vh = true; container.addEventListener('click', onClick); container.addEventListener('change', onChange); container.addEventListener('input', onInput); }
    if (H.showAll) { await orig(container); return; }
    if (!H.loaded) { container.innerHTML = '<div class="loading-spinner">Loading vocabulary…</div>'; try { const j = await (await fetch('/api/vocabulary?limit=all')).json(); if (!j.success || !Array.isArray(j.data)) throw new Error(j.error || 'Bad response'); const h3 = j.data.filter((v) => /^HSK3/.test(v.levelCode || '')); H.all = h3.length ? h3 : j.data; H.loaded = true; } catch (err) { container.innerHTML = `<div class="app-card">Could not load vocabulary: ${esc(err.message)}</div>`; return; } }
    paint();
  }
  App.renderVocabulary = function (container) { H.showAll = false; return mount(container); };

  const CSS_D = `.vh-dh{display:flex;gap:20px;align-items:center;flex-wrap:wrap;background:linear-gradient(120deg,#EFE4FF,#FCE7F3);border-radius:24px;padding:16px 24px;margin-bottom:14px}.vh-big{font-family:var(--font-chinese,inherit);font-size:84px;font-weight:700;background:#fff;border-radius:20px;padding:4px 26px;box-shadow:0 6px 18px rgba(124,58,237,.18)}
  .vh-dpy{font-size:34px;font-weight:800;color:#4C1D95}.vh-dm{font-size:22px;color:#2D1B4E;margin:4px 0}.vh-dm em{font-size:14px;color:#6B5B8E}.vh-dhv{color:#4C3A75;margin-bottom:6px}.vh-dbtn{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px}
  .vh-dc{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}.vh-writers{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px}.vh-wc{width:130px;height:130px;border:2px solid #C4B5FD;border-radius:14px;background:#fff}
  .vh-ex{display:flex;flex-direction:column;gap:4px;background:#FFF8EE;border-radius:14px;padding:10px 14px}.vh-ex .cp-hz{font-size:24px}.vh-ex small{color:#6B5B8E}.vh-rk{margin-bottom:10px}.vh-rkt{display:flex;gap:12px;align-items:center}.vh-rkt .cp-radt{width:64px;height:64px;font-size:40px}.vh-rkt small{display:block;color:#6B5B8E}
  .vh-dnav{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:14px 0;flex-wrap:wrap}
  `; const CSS = CSS_D + `.vh{max-width:1180px;margin:0 auto;color:#2D1B4E;font-size:15px}.vh *{box-sizing:border-box;min-width:0}
  .vh .vp-grid{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px}@media(max-width:1350px){.vh .vp-grid{grid-template-columns:minmax(0,1fr)}.vh .vp-side{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}}
  .vh .vp-ptitle{font-size:30px}.vh .vp-h{font-size:19px}.vh .vp-card h3{font-size:15px}.vh .gp-tip{font-size:14px;line-height:1.5;padding:10px 12px;background:#FBF5FF;border-radius:12px}.vh .vp-ring.big{width:130px;height:130px;flex:none}.vh .vp-ring.big span{width:100px;height:100px}.vh .vp-ring.big b{font-size:26px}
  .vh .vp-row{align-items:center;flex-wrap:wrap}.vh .vp-start{font-size:16px;padding:12px 24px;max-width:100%}.vh .vp-start.sm{width:100%}
  .vh-banner{display:flex;align-items:center;gap:20px;border-radius:24px;background:linear-gradient(120deg,#E9D5FF,#F3E8FF 60%,#FCE7F3);padding:12px 26px;margin-bottom:12px;box-shadow:0 4px 18px rgba(124,58,237,.12)}.vh-banner img{height:110px;width:auto;flex:none}.vh-banner h2{margin:0 0 10px;font-size:22px;line-height:1.3;color:#2D1B4E;border-left:4px solid #F43F8E;padding-left:12px}
  .vh-filters{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px}.vh-filters select{flex:1;min-width:150px}.vh-filters select,.vh-filters input{border:1.5px solid #DDD0FA;border-radius:14px;padding:10px 14px;background:#fff;font-size:15px;color:#2D1B4E}.vh-filters input{flex:1;min-width:200px}
  .vh-tabs{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:6px}.vh-tab{border:1.5px solid #E5DEF7;background:#fff;border-radius:999px;padding:8px 16px;font-size:14px;font-weight:700;color:#4C3A75;cursor:pointer}.vh-tab.on{background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;border-color:#7C3AED}
  .vh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}.vh-row{display:flex;align-items:center;gap:8px;overflow:hidden;background:#fff;border:1.5px solid #EDE6FB;border-radius:16px;padding:8px 12px;box-shadow:0 3px 10px rgba(124,58,237,.08)}
  .vh-hz{font-family:var(--font-chinese,inherit);font-size:28px;font-weight:700;color:#2D1B4E;width:104px;flex:none;white-space:nowrap;overflow:hidden;text-overflow:clip;background:linear-gradient(135deg,#FAF5FF,#FCE7F3);border-radius:12px;padding:2px 10px;text-align:center}.vh-tx{flex:1;display:flex;flex-direction:column;min-width:0}.vh-tx b{color:#2D1B4E}.vh-tx small{color:#6B5B8E;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vh-snd{width:36px;height:36px;border-radius:50%;border:0;background:#EDE5FF;cursor:pointer;flex:none}.vh-st{border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:800;white-space:nowrap;flex:none}.vh-st small{display:none}.vh-st.mastered{background:#DCF5E3;color:#166534}.vh-st.learning{background:#EDE5FF;color:#5B21B6}.vh-st.review{background:#FFF1CC;color:#92400E}
  .vh-bm{border:0;background:transparent;font-size:20px;cursor:pointer;opacity:.5}.vh-bm.on{opacity:1}.vh-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:12px 0}.vh-pager{display:flex;gap:6px;align-items:center}.vh-pn{min-width:36px;height:36px;border-radius:50%;border:0;background:#fff;color:#4C3A75;font-weight:700;cursor:pointer}.vh-pn.on{background:#7C3AED;color:#fff}.vh-pn:disabled{opacity:.4}.vh-dots{color:#8B7BAE}
  .vh-modes{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}.vh-mode{display:flex;align-items:center;gap:10px;border:1.5px solid #EDE6FB;background:#fff;border-radius:16px;padding:10px 14px;font-size:14px;font-weight:800;color:#2D1B4E;cursor:pointer;text-align:left}.vh-mode i{font-style:normal;font-size:28px}.vh-mode:hover{border-color:#A78BFA}
  .vh-stats{display:grid;gap:6px;font-size:13px;color:#4C3A75;flex:1}.vh-stats b{font-size:22px;color:#2D1B4E;margin-right:6px}.vh-due{font-size:20px;margin:6px 0 10px}.vh-due b{font-size:36px;color:#7C3AED}.vh-due small{display:block;color:#6B5B8E;font-size:14px}`;
  if (!document.getElementById('vh-style')) { const st = document.createElement('style'); st.id = 'vh-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
