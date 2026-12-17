// Exercises 练习 — practice sets generated from the lesson's own content (vocabulary, dialogues and the
// lesson's quiz). Each set has per-question check (✔), "Check all", Reset and a score, like the Workbook.
// Everything comes from the lesson data, so it works for every lesson without extra authoring.
// Adds methods onto window.App (loaded after app.js).
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  App.exs = App.exs || { pick: {}, res: {} };

  // ---- "Done" tracking: an exercise counts as done once every question has been checked; kept in this browser (localStorage) ----
  const STORE = 'hanzii_done_v1';
  const loadDone = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } };
  const saveDone = (o) => { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) { /* storage blocked */ } };
  // results: array of 'ok' | 'bad' | 'empty' | undefined. Records when all are answered+checked; returns badge HTML.
  App.doneTrack = function (key, results) {
    const lid = (App.activeLesson && App.activeLesson.id) || '';
    const k = `${lid}|${key}`, all = loadDone(), total = results.length;
    if (total && results.every(r => r === 'ok' || r === 'bad')) {
      const ok = results.filter(r => r === 'ok').length, old = all[k];
      all[k] = { ok: old ? Math.max(old.ok, ok) : ok, last: ok, total, at: Date.now() };
      saveDone(all);
    }
    const d = all[k];
    return d ? `<span class="done-badge" title="Saved in this browser">✅ Completed · best ${d.ok}/${d.total}</span>` : '';
  };
  App.doneCount = function (prefixKeys) {
    const lid = (App.activeLesson && App.activeLesson.id) || '', all = loadDone();
    return prefixKeys.filter(k => all[`${lid}|${k}`]).length;
  };

  // Deterministic shuffle (same lesson -> same option order on every render)
  function rng(seed) {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, r) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // answer + 3 distractors -> shuffled options and the index of the answer
  function makeOptions(answer, pool, r, n) {
    const uniq = [...new Set(pool.filter(x => x && x !== answer))];
    const opts = shuffle([answer, ...shuffle(uniq, r).slice(0, (n || 4) - 1)], r);
    return { options: opts, answer: opts.indexOf(answer) };
  }
  const shortMeaning = (w) => String(w.meaningEn || w.meaningVi || '').split(/[;；]/)[0].trim();

  const wordLine = (w) => `${w.hanzi} (${w.pinyin}) = ${shortMeaning(w)}`;
  const exampleOf = (w) => (w.exampleZh ? ` Example: ${w.exampleZh}${w.exampleEn ? ' — ' + w.exampleEn : ''}` : '');

  // Chinese text -> {py, en}, from the lesson's dialogue lines and vocabulary (used to translate questions and options)
  const norm = (t) => String(t || '').replace(/[\s，。！？、：；“”"'…,.!?:;（）()_＿-]/g, '');
  function buildTr(lesson) {
    const tr = {};
    (lesson.vocabList || []).forEach((w) => { tr[norm(w.hanzi)] = { py: w.pinyin, en: shortMeaning(w) }; });
    (lesson.conversationsList || []).forEach((c) => (c.lines || []).forEach((l) => { if (l.en) tr[norm(l.hanzi)] = { py: l.pinyin, en: l.en }; }));
    return tr;
  }
  // translate a question that may contain dialogue lines / words: collect every known piece it contains
  function questionTr(text, tr) {
    const t = norm(text), seen = [];
    Object.keys(tr).filter(k => k.length >= 2).sort((a, b) => b.length - a.length).forEach((k) => {
      if (t.includes(k) && !seen.some(x => x.includes(k))) seen.push(k);
    });
    return seen.map(k => tr[k].en).join(' / ');
  }

  function buildSets(lesson) {
    App._exTr = buildTr(lesson);
    const id = lesson.id || 'lesson';
    const words = (lesson.vocabList || []).filter(w => w.hanzi && shortMeaning(w));
    const sets = [];
    const meanings = words.map(shortMeaning);
    const hanzis = words.map(w => w.hanzi);

    if (words.length >= 4) {
      let r = rng(id + ':match');
      // Every new word appears in exactly one matching round (rounds of 4-6 words).
      const all = shuffle(words.filter(w => w.pinyin), r);
      const rounds = Math.max(1, Math.round(all.length / 5));
      const groups = Array.from({ length: rounds }, () => []);
      all.forEach((w, k) => groups[k % rounds].push(w));
      groups.filter(g => g.length >= 2).forEach((g, n) => {
        const items = g.map(w => ({ h: w.hanzi, p: w.pinyin, m: shortMeaning(w) }));
        const idx = items.map((_, k) => k);
        sets.push({
          key: 'match' + n, type: 'match',
          title: `Match ${n + 1}/${groups.length}: Chinese – Pinyin – Meaning`, zh: '连线：汉字－拼音－意思', icon: '🔗',
          items, order: [shuffle(idx, r), shuffle(idx, r), shuffle(idx, r)], qs: items,
        });
      });
      r = rng(id + ':meaning');
      sets.push({
        key: 'meaning', title: 'Vocabulary — choose the meaning', zh: '词汇：选择意思', icon: '🔤',
        qs: words.map((w) => ({ prompt: `<span class="ex-hz">${esc(w.hanzi)}</span> <span class="ex-py">${esc(w.pinyin)}</span>`, speak: w.hanzi, explain: `${wordLine(w)}.${exampleOf(w)}`, ...makeOptions(shortMeaning(w), meanings, r) })),
      });
      r = rng(id + ':listen');
      sets.push({
        key: 'listen', title: 'Listen and choose the word', zh: '听音选词', icon: '🎧',
        qs: shuffle(words, r).slice(0, 8).map((w) => ({ prompt: '<span class="ex-hint">Tap 🔊, listen, then choose the word you heard.</span>', speak: w.hanzi, hide: true, explain: `You heard ${wordLine(w)}.${exampleOf(w)}`, ...makeOptions(w.hanzi, hanzis, r) })),
      });
      r = rng(id + ':zh');
      sets.push({
        key: 'zh', title: 'Meaning → Chinese', zh: '看意思选汉字', icon: '🀄',
        qs: shuffle(words, r).slice(0, 8).map((w) => ({ prompt: `<span class="ex-en">${esc(shortMeaning(w))}</span>`, explain: `“${shortMeaning(w)}” is ${w.hanzi} (${w.pinyin}).${exampleOf(w)}`, ...makeOptions(w.hanzi, hanzis, r) })),
      });
    }

    // Complete the dialogue: line 1 -> choose line 2 (pairs 1-2 and 3-4 of every dialogue, as in the book)
    const pairs = [];
    const replies = [];
    (lesson.conversationsList || []).forEach((c) => {
      const L = c.lines || [];
      for (let i = 0; i + 1 < L.length; i += 2) {
        pairs.push([L[i], L[i + 1]]);
        replies.push(L[i + 1].hanzi);
      }
    });
    if (pairs.length >= 2) {
      const r = rng(id + ':dlg');
      sets.push({
        key: 'dlg', title: 'Complete the dialogue', zh: '补全对话', icon: '💬',
        qs: pairs.map(([a, b]) => ({
          prompt: `<span class="ex-spk">${esc(String(a.speaker || 'A').replace(/\s*\(.*$/, ''))}:</span> <span class="ex-hz">${esc(a.hanzi)}</span> <span class="ex-py">${esc(a.pinyin || '')}</span><br><span class="ex-spk">${esc(String(b.speaker || 'B').replace(/\s*\(.*$/, ''))}:</span> <b>___</b>`,
          speak: a.hanzi, qtr: a.en || '', explain: `${a.hanzi} (${a.pinyin || ''}${a.en ? ' — ' + a.en : ''}) is answered with ${b.hanzi} (${b.pinyin || ''}${b.en ? ' — ' + b.en : ''}), as in the textbook dialogue.`, ...makeOptions(b.hanzi, replies, r),
        })),
      });
    }

    // The lesson's own quiz
    const quiz = (lesson.exercisesList || []).filter(q => (q.options || []).length >= 2);
    if (quiz.length) {
      sets.push({
        key: 'quiz', title: 'Lesson quiz', zh: '课文小测验', icon: '📝',
        qs: quiz.map((q) => {
          const opts = q.options.slice();
          return { prompt: `<span class="ex-q">${esc(q.prompt)}</span>`, qtr: /[一-鿿]/.test(q.prompt) && !/[a-z]{4,}/i.test(q.prompt) ? questionTr(q.prompt, App._exTr) : '', options: opts, answer: Math.max(0, opts.indexOf(q.correctAnswer)), explain: q.explanationVi || '' };
        }),
      });
    }
    if (App.extraExerciseSets) {
      try {
        const extra = App.extraExerciseSets(lesson);
        sets.unshift(...extra.filter(x => x.type === 'flash'));
        sets.push(...extra.filter(x => x.type !== 'flash'));
      } catch (e) { /* extra sets are optional */ }
    }
    return sets;
  }

  // One mascot per kind of exercise set (shown in the set title).
  const SET_MASCOT = { meaning: 'learning', listen: 'listening', zh: 'practice', dlg: 'hello', quiz: 'idea', look: 'idea', readpy: 'learning', pyhz: 'practice', insent: 'thinking', build: 'practice', flash: 'learning' };
  const setMascot = (key) => SET_MASCOT[key] || (String(key).startsWith('match') ? 'thinking' : 'practice');

  function cardHtml(set, q, i) {
    const key = `${set.key}:${i}`;
    const picked = App.exs.pick[key];
    const res = App.exs.res[key];
    const opts = q.options.map((o, k) => {
      const cls = res ? (k === q.answer ? 'ok' : picked === k ? 'bad' : '') : (picked === k ? 'sel' : '');
      return `<button class="wb-opt ex-opt ${cls}" onclick="window.App.exPick('${set.key}', ${i}, ${k})"><i>${picked === k ? '◉' : '○'}</i><span>${esc(o)}</span></button>`;
    }).join('');
    const say = q.speak ? `<button class="ex-spk-btn" title="Listen" onclick="window.App.playAudio('${esc(q.speak)}')">🔊</button>` : '';
    let mark = '';
    if (res === 'ok') mark = '<span class="wb-res ok">✓</span>';
    else if (res) mark = `<span class="wb-res bad">${res === 'empty' ? '…' : '✗'} <small>→ ${esc(q.options[q.answer])}</small></span>`;
    const tr = App._exTr || {};
    const optNotes = q.options.map((o, k) => {
      const t = /[一-鿿]/.test(o) ? tr[norm(o)] : null;
      return t ? `<li class="${k === q.answer ? 'ans' : ''}">${k === q.answer ? '✓ ' : ''}${esc(o)} <i>${esc(t.py || '')}</i> — ${esc(t.en)}</li>` : '';
    }).join('');
    const expl = res && (q.explain || q.qtr || optNotes) ? `<div class="ex-explain">${q.explain ? `💡 ${esc(q.explain)}` : '💡'}${q.qtr ? `<div><b>Question:</b> ${esc(q.qtr)}</div>` : ''}${optNotes ? `<div><b>Options:</b></div><ul class="ex-optnotes">${optNotes}</ul>` : ''}</div>` : '';
    return `<div class="ex-q-card ${res === 'ok' ? 'is-ok' : res === 'bad' ? 'is-bad' : ''}">
      <div class="ex-q-head"><span class="wb-qn ex-n">${i + 1}</span>${say}<div class="ex-q-prompt">${q.prompt}</div></div>
      <div class="ex-opts">${opts}</div>
      <div class="wb-cellrow">${mark}</div>${expl}
    </div>`;
  }

  // ---- Matching: link Chinese -> Pinyin -> Meaning (click one item, then one in the neighbouring column) ----
  App.exs.m = App.exs.m || {};
  const COLS = ['h', 'p', 'm'];
  const fresh = () => ({ sel: null, ab: {}, bc: {}, checked: false });
  const mstate = (key) => (App.exs.m[key] = App.exs.m[key] || fresh());
  function matchBody(set) {
    const M = mstate(set.key), k = set.key;
    const rowOk = (i) => M.ab[i] === i && M.bc[i] === i;
    const done = M.checked ? set.items.filter((_, i) => rowOk(i)).length : 0;
    const col = (c) => `<div class="mt-col mt-c${c}">${set.order[c].map((i) => {
      const it = set.items[i];
      const linked = c === 0 ? M.ab[i] != null : c === 1 ? (Object.values(M.ab).includes(i) || M.bc[i] != null) : Object.values(M.bc).includes(i);
      const sel = M.sel && M.sel.c === c && M.sel.i === i;
      const cls = c === 0 ? 'mt-hz' : c === 1 ? 'mt-py' : 'mt-mn';
      let mark = '';
      if (M.checked && c === 0) mark = rowOk(i) ? '<span class="mt-mark ok">✓</span>' : `<span class="mt-mark bad">✗</span><small class="mt-ans">→ ${esc(it.p)} · ${esc(it.m)}</small>`;
      return `<button id="mt-${k}-${c}-${i}" class="mt-item ${cls} ${linked ? 'linked' : ''} ${sel ? 'sel' : ''}" onclick="window.App.exMatchClick('${k}', ${c}, ${i})">${esc(it[COLS[c]])}${mark}</button>`;
    }).join('')}</div>`;
    const score = M.checked ? `<span class="wb-score">Score: <b>${done}</b> / ${set.items.length}</span>` : '';
    const doneBadge = App.doneTrack('ex-' + k, M.checked ? set.items.map((_, i) => (rowOk(i) ? 'ok' : 'bad')) : []);
    return `<div class="wb-toolbar">${doneBadge}<button class="wb-check" onclick="window.App.exMatchCheck('${k}')">✔ Check all <em>检查全部</em></button>
      <button class="wb-reset" onclick="window.App.exMatchReset('${k}')">↺ Reset <em>重做</em></button>${score}</div>
      <div class="wb-note">Click a Chinese word, then its pinyin; then click that pinyin and its meaning. Click two linked items again to remove the link.</div>
      ${M.checked ? `<div class="ex-explain mt-expl">💡 ${set.items.map(it => `${esc(it.h)} (${esc(it.p)}) = ${esc(it.m)}`).join(' · ')}</div>` : ''}
      <div class="mt-wrap" id="mt-wrap-${k}"><svg class="mt-svg" id="mt-svg-${k}"></svg>${col(0)}${col(1)}${col(2)}</div>`;
  }
  function drawLines(key) {
    const set = setOf(key), wrap = document.getElementById('mt-wrap-' + key), svg = document.getElementById('mt-svg-' + key);
    if (!set || !wrap || !svg) return;
    const M = mstate(key), W = wrap.getBoundingClientRect();
    svg.setAttribute('width', W.width); svg.setAttribute('height', W.height);
    const pt = (c, i, side) => {
      const el = document.getElementById(`mt-${key}-${c}-${i}`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [(side === 'r' ? r.right : r.left) - W.left, r.top + r.height / 2 - W.top];
    };
    let out = '';
    const line = (c, from, to) => {
      const a = pt(c, from, 'r'), b = pt(c + 1, to, 'l');
      if (!a || !b) return;
      const color = M.checked ? (from === to ? '#22C55E' : '#EF4444') : '#7C3AED';
      out += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
    };
    Object.entries(M.ab).forEach(([a, b]) => line(0, +a, b));
    Object.entries(M.bc).forEach(([b, c]) => line(1, +b, c));
    svg.innerHTML = out;
  }
  function drawAll() { (App._exSets || []).filter(s => s.type === 'match').forEach(s => drawLines(s.key)); }
  App.exMatchClick = function (key, c, i) {
    const M = mstate(key), s = M.sel;
    M.checked = false;
    if (!s || s.c === c) {
      M.sel = s && s.c === c && s.i === i ? null : { c, i };
    } else if (Math.abs(s.c - c) === 1) {
      const [lo, hi] = s.c < c ? [s, { c, i }] : [{ c, i }, s];      // lo in the left column, hi in the right one
      const map = lo.c === 0 ? M.ab : M.bc;
      if (map[lo.i] === hi.i) delete map[lo.i];                       // same pair again -> remove the link
      else {
        Object.keys(map).forEach(x => { if (map[x] === hi.i) delete map[x]; });
        map[lo.i] = hi.i;
      }
      M.sel = null;
    } else {
      this.showToast('Link Chinese → Pinyin first, then Pinyin → Meaning.');
      M.sel = { c, i };
    }
    redraw(key);
  };
  App.exMatchCheck = function (key) {
    const M = mstate(key), set = setOf(key);
    if (!set) return;
    if (Object.keys(M.ab).length < set.items.length || Object.keys(M.bc).length < set.items.length) this.showToast('Some words are not fully linked yet.');
    M.checked = true; M.sel = null;
    redraw(key);
  };
  App.exMatchReset = function (key) {
    App.exs.m[key] = fresh();
    redraw(key);
  };
  window.addEventListener('resize', drawAll);

  function setBody(set) {
    if (set.type === 'match') return matchBody(set);
    if (set.type === 'flash') return App.exFlashBody(set);
    if (set.type === 'build') return App.exBuildBody(set);
    const done = set.qs.map((_, i) => App.exs.res[`${set.key}:${i}`]).filter(Boolean);
    const ok = done.filter(r => r === 'ok').length;
    const score = done.length ? `<span class="wb-score">Score: <b>${ok}</b> / ${set.qs.length}</span>` : '';
    const doneBadge = App.doneTrack('ex-' + set.key, set.qs.map((_, i) => App.exs.res[`${set.key}:${i}`]));
    return `<div class="wb-toolbar">${doneBadge}<button class="wb-check" onclick="window.App.exCheckAll('${set.key}')">✔ Check all <em>检查全部</em></button>
      <button class="wb-reset" onclick="window.App.exReset('${set.key}')">↺ Reset <em>重做</em></button>${score}</div>
      <div class="ex-q-grid">${set.qs.map((q, i) => cardHtml(set, q, i)).join('')}</div>`;
  }

  // ---- The lesson's "Exercises" step embeds the REAL Practice screens (same look, hearts/XP, explanations, 20-question sets) for this lesson.
  // Sets that have a Practice twin (match / meaning / listen / Meaning→Chinese / dialogue) are replaced by it; the others stay below as "More exercises".
  const SKILLS = [['vocab', 'vocabPractice', 'Vocabulary', '词汇'], ['chars', 'charPractice', 'Characters', '汉字'], ['grammar', 'grammarPractice', 'Grammar', '语法'],
    ['listening', 'listenPractice', 'Listening', '听力'], ['reading', 'readingPractice', 'Reading', '阅读'], ['speaking', 'speakingPractice', 'Speaking', '口语']];
  const HAS_TWIN = (k) => /^(match|meaning|listen|zh|dlg)/.test(String(k));
  App.lxSkill = App.lxSkill || 'vocab';

  function lessonInfo(lesson) {
    let lv = '';
    (App.curriculum || []).forEach((l) => (l.units || []).forEach((u) => (u.lessons || []).forEach((x) => { if (x && x.id === lesson.id) lv = l.code; })));
    return { id: lesson.id, no: lesson.lessonNo, zh: lesson.titleZh, en: lesson.titleEn, level: lv };
  }
  function mountEmbed() {
    const host = document.getElementById('lx-embed'); const lesson = App._lxLesson; if (!host || !lesson) return;
    const sk = SKILLS.find((x) => x[0] === App.lxSkill && App[x[1]]) || SKILLS.find((x) => App[x[1]]); if (!sk) { host.innerHTML = ''; return; }
    document.querySelectorAll('.lx-tab').forEach((b) => b.classList.toggle('on', b.dataset.sk === sk[0]));
    const back = () => { App.practiceDeepLink = { tab: sk[0], lessonId: lesson.id }; window.location.hash = '#/practice'; };
    App[sk[1]].mount(host, { lessons: [lessonInfo(lesson)], lessonId: lesson.id, lesson, loading: false, error: null, onLesson() {}, onOverview: back, onAll: back });
  }
  App.lxSkillSet = function (k) { App.lxSkill = k; mountEmbed(); };
  App.lxMount = mountEmbed;

  // The lesson "Bài tập / Exercises" step. Set App.SHOW_LESSON_EXERCISES = false to hide it.
  App.SHOW_LESSON_EXERCISES = true;
  // Block 1 (the embedded Practice screens + skill tabs). Hidden: the old sets that have a Practice twin are shown again instead. Set true to bring the embed back.
  App.SHOW_EMBEDDED_PRACTICE = false;
  App.renderLessonExercises = function (lesson) {
    if (!App.SHOW_LESSON_EXERCISES) return '';
    const all = buildSets(lesson); const embed = App.SHOW_EMBEDDED_PRACTICE && SKILLS.some((x) => App[x[1]]);
    if (!all.length && !embed) return '';
    const sets = embed ? all.filter((s) => !HAS_TWIN(s.key)) : all;
    this._exSets = sets;
    if (App.exs.lid !== lesson.id) { App.exs.m = {}; App.exs.lid = lesson.id; }
    setTimeout(drawAll, 80);
    App._lxLesson = lesson; if (embed) setTimeout(mountEmbed, 60);
    if (App.moreEx) setTimeout(() => { const h = document.getElementById('mx-host'); if (h) App.moreEx.mount(h, lesson, all); }, 70);
    const tabs = SKILLS.filter((x) => App[x[1]]).map((x) => `<button type="button" class="lx-tab${App.lxSkill === x[0] ? ' on' : ''}" data-sk="${x[0]}" onclick="window.App.lxSkillSet('${x[0]}')">${x[2]} <em>${x[3]}</em></button>`).join('');
    const body = sets.map((s, n) => `<div class="ex-set"><div class="wb-ptitle ex-title"><span>${n + 1}. <img class="ex-set-mascot" src="/assets/mascot/${setMascot(s.key)}.png" alt=""> ${esc(s.title)} <em>${esc(s.zh)}</em></span></div>
      <div class="wb-content" id="ex-set-${s.key}">${setBody(s)}</div></div>`).join('');
    return `<div id="lesson-section-3">
      <style>.lx-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.lx-tab{border:2px solid #E4D9FA;background:#fff;border-radius:999px;padding:8px 16px;font-weight:800;color:#4C3A75;cursor:pointer}.lx-tab em{font-style:normal;font-weight:600;opacity:.7;margin-left:4px}.lx-tab.on{background:#7C3AED;border-color:#7C3AED;color:#fff}</style>
      ${embed ? `<div class="lx-tabs">${tabs}</div><div id="lx-embed"></div>` : ''}
      ${App.moreEx ? '<div id="mx-host"></div>' : (sets.length ? `<div class="wb-card ex-card" data-no-i18n style="margin-top:${embed ? 18 : 0}px">
      <div class="wb-head"><div class="wb-htitle"><img src="/assets/mascot/practice.png" alt="" style="height:44px;width:auto;vertical-align:middle;margin-right:8px;">${embed ? 'More exercises <em>更多练习</em>' : 'Exercises <em>练习</em>'}</div><div class="wb-hsub">${embed ? 'Flashcards, quiz and character exercises of this lesson <em>本课闪卡、小测验和汉字练习</em>' : 'Practice with the words and dialogues of this lesson <em>用本课词语和对话练习</em>'}</div></div>
      ${body}</div>` : '')}</div>`;
  };

  function setOf(key) { return (App._exSets || []).find(s => s.key === key); }
  function redraw(key) {
    const s = setOf(key), el = document.getElementById('ex-set-' + key);
    if (s && el) el.innerHTML = setBody(s);
    if (s && s.type === 'match') requestAnimationFrame(() => drawLines(key));
  }
  App._exRedraw = redraw;
  App.exPick = function (key, i, k) {   // choosing an option checks it right away (the first answer counts)
    if (App.exs.res[`${key}:${i}`]) return;
    App.exs.pick[`${key}:${i}`] = k;
    const s = setOf(key); App.exs.res[`${key}:${i}`] = s ? grade(s, i) : 'empty';
    redraw(key);
  };
  function grade(s, i) {
    const p = App.exs.pick[`${s.key}:${i}`];
    return p == null ? 'empty' : p === s.qs[i].answer ? 'ok' : 'bad';
  }
  App.exCheck = function (key, i) {
    const s = setOf(key); if (!s) return;
    App.exs.res[`${key}:${i}`] = grade(s, i);
    redraw(key);
  };
  App.exCheckAll = function (key) {
    const s = setOf(key); if (!s) return;
    let empty = 0;
    s.qs.forEach((_, i) => { const r = grade(s, i); App.exs.res[`${key}:${i}`] = r; if (r === 'empty') empty++; });
    if (empty) this.showToast(`${empty} question${empty > 1 ? 's' : ''} not answered yet.`);
    redraw(key);
  };
  App.exReset = function (key) {
    const s = setOf(key); if (!s) return;
    s.qs.forEach((_, i) => { delete App.exs.pick[`${key}:${i}`]; delete App.exs.res[`${key}:${i}`]; });
    redraw(key);
  };
})();
