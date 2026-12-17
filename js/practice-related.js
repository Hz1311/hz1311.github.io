/* practice-related.js — "related knowledge" for the Practice screens (Grammar, Listening, Reading).
 * Besides the chosen lesson's own content, about a quarter of every session is built from OTHER lessons of the same HSK level
 * (their grammar examples, dialogues and words — textbook content, nothing invented) and flagged "Review · Lesson N".
 * API: App.practiceRelated.prefetch(ctx) · .blend(ctx, gen, n, only) · .mark(host, q) */
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const CACHE = new Map(); // lessonId -> lesson | 'loading' | 'fail'
  const MAX_REL = 3;

  const siblings = (ctx) => {
    const cur = (ctx.lessons || []).find((l) => l.id === ctx.lessonId); if (!cur || /^found/i.test(cur.id)) return [];
    const same = (ctx.lessons || []).filter((l) => l.level === cur.level && l.id !== cur.id && !/^found/i.test(l.id));
    const before = same.filter((l) => l.no < cur.no).sort((a, b) => b.no - a.no); // nearest earlier lessons first (spaced review)
    return before.slice(0, MAX_REL); // review only lessons the learner has already reached
  };

  function fetchOne(l) {
    if (CACHE.has(l.id)) return Promise.resolve();
    CACHE.set(l.id, 'loading');
    return fetch(`/api/lessons/${encodeURIComponent(l.id)}`).then((r) => r.json())
      .then((j) => CACHE.set(l.id, j && j.success && j.data ? { ...j.data, _no: l.no } : 'fail'))
      .catch(() => CACHE.set(l.id, 'fail'));
  }
  // ---- sentence index: the same words in OTHER contexts (vocabulary examples, grammar examples, dialogue lines of every lesson of the level)
  const levelLessons = (ctx) => { const cur = (ctx.lessons || []).find((x) => x.id === ctx.lessonId); return (ctx.lessons || []).filter((l) => cur && l.level === cur.level && !/^found/i.test(l.id)); };
  // lessons the learner has reached: this one and the earlier ones of the level (sentences / words of later lessons are never used)
  const reached = (ctx) => { const cur = (ctx.lessons || []).find((x) => x.id === ctx.lessonId); return levelLessons(ctx).filter((l) => !cur || l.no <= cur.no); };
  const curNo = (ctx) => { const cur = (ctx.lessons || []).find((x) => x.id === ctx.lessonId); return cur ? cur.no : null; };
  function loadSentences(ctx) {
    return Promise.all(levelLessons(ctx).map((l) => (l.id === ctx.lessonId && ctx.lesson ? Promise.resolve(CACHE.set(l.id, { ...ctx.lesson, _no: l.no })) : fetchOne(l)))).then(() => sentences(ctx));
  }
  // Some grammar examples carry a label ("purpose", "have") or a note in Chinese instead of a translation: those are not usable as a clue.
  const realTr = (t) => { t = String(t || '').trim(); return !t || /[㐀-鿿]/.test(t) || !/\s/.test(t) ? '' : t; };
  function sentences(ctx) {
    const VI = App.lang === 'VI'; const seen = new Set(); const out = []; const HAN = /[㐀-鿿]/g;
    const add = (zh, py, tr, no, src, of) => { zh = String(zh || '').trim(); const n = (zh.match(HAN) || []).length; if (n < 3 || n > 26 || seen.has(zh)) return; seen.add(zh); out.push({ zh, py: String(py || '').trim(), tr: realTr(tr), no, src, of }); };
    reached(ctx).forEach((l) => {
      const x = CACHE.get(l.id); if (!x || typeof x !== 'object') return;
      (x.vocabList || []).forEach((v) => add(v.exampleZh, v.examplePinyin, VI ? (v.exampleVi || v.exampleEn) : (v.exampleEn || v.exampleVi), l.no, 'vocab', v.hanzi));
      (x.grammarList || []).forEach((g) => (g.examples || []).forEach((e) => add(e.zh, e.pinyin, VI ? (e.vi || e.en) : (e.en || e.vi), l.no, 'grammar')));
      (x.conversationsList || []).forEach((c) => (c.lines || []).forEach((ln) => add(ln.hanzi, ln.pinyin, ln.en || ln.vi, l.no, 'dialogue')));
    });
    return out;
  }
  // All vocabulary of the level (needed to split sentences of other lessons into words).
  function levelVocab(ctx) {
    const seen = new Set(); const out = [];
    reached(ctx).forEach((l) => { const x = CACHE.get(l.id); if (x && typeof x === 'object') (x.vocabList || []).forEach((v) => { if (v.hanzi && !seen.has(v.hanzi)) { seen.add(v.hanzi); out.push(v); } }); });
    return out;
  }
  const prefetch = (ctx) => Promise.all(siblings(ctx).map(fetchOne)).then(() => loadSentences(ctx)).catch(() => []);

  // A lesson-shaped object made only of the related lessons' content (ids prefixed so keys never clash with the lesson's own).
  function relLesson(ctx) {
    const ls = siblings(ctx).map((l) => CACHE.get(l.id)).filter((x) => x && typeof x === 'object'); if (!ls.length) return null;
    const seen = new Set(); const vocabList = [];
    ls.forEach((l) => (l.vocabList || []).forEach((v) => { if (v.hanzi && !seen.has(v.hanzi)) { seen.add(v.hanzi); vocabList.push(v); } }));
    const tag = (arr, f) => ls.flatMap((l) => (l[arr] || []).map((x) => f(x, l)));
    return {
      id: `${ctx.lessonId}+rel`, vocabList,
      grammarList: tag('grammarList', (g, l) => ({ ...g, id: `r${l._no}-${g.id || g.name}`, _no: l._no })),
      conversationsList: tag('conversationsList', (c, l) => ({ ...c, id: `r${l._no}-${c.id || ''}`, _no: l._no })),
      _nos: ls.map((l) => l._no),
    };
  }

  // gen(lesson, n) -> questions. Own questions first-class; ~25% (min 2) extra ones from related lessons, spread through the session.
  function blend(ctx, gen, n, only) {
    const own = gen(ctx.lesson, n);
    if (only && only.length) return own;
    const rel = relLesson(ctx); if (!rel || !own.length) return own;
    const k = Math.max(2, Math.round(own.length * 0.25));
    let extra = []; try { extra = gen(rel, k); } catch (e) { extra = []; }
    extra = extra.filter(Boolean).slice(0, k).map((q) => ({ ...q, related: rel._nos.length ? `Review · Lesson ${rel._nos[0]}` : 'Review' }));
    if (!extra.length) return own;
    const base = own.slice(0, Math.max(1, own.length - extra.length)); const out = base.slice();
    extra.forEach((q, i) => out.splice(Math.min(out.length, 2 + Math.round(((i + 1) * out.length) / (extra.length + 1))), 0, q));
    return out;
  }

  // Every practice set = 20 questions (match-type rounds: 10), different each time: top up with fresh questions when a generator gives fewer,
  // shuffle, and put questions the learner did NOT see in their previous set of this exercise first.
  const FIXED = 20; const SEEN = 'pr_seen_v1';
  const rd = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch (e) { return {}; } };
  const wr = (v) => { try { localStorage.setItem(SEEN, JSON.stringify(v)); } catch (e) { /* optional */ } };
  const shuf = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const pairSig = (q) => (Array.isArray(q.pairs) ? q.pairs.map((w) => (w && (w.h || w.hanzi || w.zh)) || '').join(',') : '');
  const sig = (q) => `${q.mode}|${q.key || q.id || pairSig(q)}|${q.blank == null ? '' : q.blank}|${q.errType || ''}${q.extra || ''}|${q.options ? String(q.options[q.answer] && (q.options[q.answer].text || q.options[q.answer])) : ''}`;
  function finalize(qs, regen, tag, N) {
    N = N || FIXED; const uniq = (arr) => { const u = new Set(); return arr.filter((q) => { const k = sig(q); if (u.has(k)) return false; u.add(k); return true; }); };
    let out = uniq(qs);
    for (let t = 0; out.length < N && t < 6; t++) { const more = (regen && regen(N)) || []; if (!more.length) break; const n0 = out.length; out = uniq(out.concat(more)); if (out.length === n0) break; } // never the same question twice in one set
    const all = rd(); const last = new Set(all[tag] || []);
    const fresh = shuf(out.filter((q) => !last.has(sig(q)))); const old = shuf(out.filter((q) => last.has(sig(q))));
    let pick = fresh.concat(old).slice(0, N);
    pick = shuf(pick);
    for (let i = 1; i < pick.length; i++) { // no identical question twice in a row
      if (sig(pick[i]) === sig(pick[i - 1])) { const j = pick.findIndex((q, k) => k > i && sig(q) !== sig(pick[i - 1])); if (j > 0) { const x = pick[i]; pick[i] = pick[j]; pick[j] = x; } }
    }
    all[tag] = pick.map(sig).slice(0, 80); wr(all);
    return pick;
  }

  function mark(host, q) {
    if (!host) return; host.querySelectorAll('.pr-rel').forEach((e) => e.remove());
    if (!q || !q.related) return;
    const tgt = host.querySelector('[class*="qcard"]') || host.querySelector('h2'); if (!tgt) return;
    const s = document.createElement('span'); s.className = 'pr-rel'; s.textContent = `🔗 ${q.related} · 相关复习`;
    tgt.insertBefore(s, tgt.firstChild);
    // translated like the rest of the screen (Chinese–Vietnamese learners)
    if (window.PracticeI18n && window.PracticeI18n.loc && App.lang === 'VI') s.textContent = window.PracticeI18n.loc(s.textContent);
  }

  const st = document.createElement('style');
  st.textContent = '.pr-rel{display:inline-block;background:#FEF3C7;color:#92400E;border-radius:999px;padding:3px 12px;font-size:12px;font-weight:700;margin:0 8px 8px 0}';
  document.head.appendChild(st);
  App.practiceRelated = { curNo, finalize, FIXED, levelVocab, loadSentences, sentences, prefetch, blend, mark, _siblings: siblings, _rel: relLesson };
})();
