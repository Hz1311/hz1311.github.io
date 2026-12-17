/* hnx-progress.js — browser/Node port of db_sqlite.js getProgressSummary().
 * The server version read SQLite; this one takes the static curriculum + vocabulary (site-data) and the user's raw rows
 * (Supabase RPC my_progress_raw), and returns exactly the same object the /api/progress endpoint used to return.
 *
 *   HnxProgress.compute({ curriculum, vocabulary, raw, deps, now })
 *     curriculum : site-data/<lang>/curriculum.json            vocabulary : site-data/<lang>/vocabulary.json
 *     raw        : { done:[[lessonId, completedAt]], attempts:[[isCorrect, createdAt, exerciseId, sessionId, sessionXp, sessionSeq]],
 *                    games:[[status, finishedAt, startedAt, xpAwarded]], ledger:[[delta, day, createdAt]] }
 *     deps       : { PracticeXP, homeStats, levelFromXp }  (the same modules the server used)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HnxProgress = api;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const XP_PER_LESSON = 20;
  const XP_PER_CORRECT = 5;

  function localDayKey(value) {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d)) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Ordered, published lessons (level -> unit -> lesson), shaped like the SQL the server used.
  function flattenLessons(curriculum) {
    const out = [];
    for (const lv of curriculum) {
      if (lv.isPublished === false || lv.isPublished === 0) continue;
      for (const u of lv.units || []) {
        for (const l of u.lessons || []) {
          if (l.isPublished === false || l.isPublished === 0) continue;
          out.push({ id: l.id, lesson_no: l.lessonNo, title_zh: l.titleZh, title_vi: l.titleVi, title_en: l.titleEn, unit_id: u.id, unit_title: u.titleVi, level_code: lv.code, level_name: lv.nameVi });
        }
      }
    }
    return out;
  }

  function compute({ curriculum, vocabulary, raw, deps, now }) {
    const { PracticeXP, homeStats, levelFromXp } = deps;
    const lessons = flattenLessons(curriculum);
    const done = new Map((raw.done || []).map((r) => [r[0], r[1]]));
    const attempts = (raw.attempts || []).map((r) => ({ is_correct: !!r[0], created_at: r[1], exercise_id: r[2], session_id: r[3], session_xp: r[4], session_seq: r[5] }));
    const games = raw.games || [];
    const ledger = (raw.ledger || []).map((r) => ({ delta: r[0], day: r[1], created_at: r[2] }));
    const vocabCounts = new Map();
    for (const v of vocabulary) vocabCounts.set(v.lessonId, (vocabCounts.get(v.lessonId) || 0) + 1);

    const levelMap = new Map();
    let totalWords = 0; let learnedWords = 0; let completedLessons = 0;
    for (const l of lessons) {
      const lv = levelMap.get(l.level_code) || { code: l.level_code, name: l.level_name, total: 0, completed: 0 };
      lv.total++;
      const words = vocabCounts.get(l.id) || 0;
      totalWords += words;
      if (done.has(l.id)) { lv.completed++; completedLessons++; learnedWords += words; }
      levelMap.set(l.level_code, lv);
    }
    const next = lessons.find((l) => !done.has(l.id)) || null;

    const correct = attempts.filter((a) => a.is_correct).length;
    const gameXp = games.reduce((s, g) => s + (Number(g[3]) || 0), 0);
    const earned = ledger.reduce((s, r) => s + (r.delta > 0 ? r.delta : 0), 0);
    const spent = ledger.reduce((s, r) => s + (r.delta < 0 ? -r.delta : 0), 0);
    const legacyCorrect = attempts.filter((a) => a.is_correct && !a.session_id).length;
    const practiceXp = PracticeXP.sessionsTotal(attempts);
    const xp = completedLessons * XP_PER_LESSON + legacyCorrect * XP_PER_CORRECT + practiceXp + gameXp + earned;
    const xpSpent = spent;

    const days = new Set();
    for (const at of done.values()) { const k = localDayKey(at); if (k) days.add(k); }
    for (const a of attempts) { const k = localDayKey(a.created_at); if (k) days.add(k); }
    const keyOf = (d) => localDayKey(d.toISOString());
    const today = new Date(now); today.setHours(12, 0, 0, 0);
    const shift = (d, n) => { const c = new Date(d); c.setDate(c.getDate() + n); return c; };

    let streak = 0;
    let cursor = days.has(keyOf(today)) ? today : shift(today, -1);
    while (days.has(keyOf(cursor))) { streak++; cursor = shift(cursor, -1); }

    let best = 0; let run = 0; let prev = null;
    for (const k of [...days].sort()) {
      const d = new Date(k + 'T12:00:00');
      run = prev && keyOf(shift(prev, 1)) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    }

    const dow = (today.getDay() + 6) % 7;
    const week = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label, i) => ({ label, active: days.has(keyOf(shift(today, i - dow))), isToday: i === dow }));

    const counts = new Map();
    const bump = (k) => { if (k) counts.set(k, (counts.get(k) || 0) + 1); };
    for (const at of done.values()) bump(localDayKey(at));
    for (const a of attempts) bump(localDayKey(a.created_at));
    for (const g of games) if (g[0] === 'finished') bump(localDayKey(g[1]));
    const xpByDay = new Map();
    const addXp = (k, n) => { if (k && n) xpByDay.set(k, (xpByDay.get(k) || 0) + n); };
    for (const at of done.values()) addXp(localDayKey(at), XP_PER_LESSON);
    const lastOfSession = new Map();
    for (const a of attempts) {
      if (a.session_id) { const seq = Number(a.session_seq) || 0; const cur = lastOfSession.get(a.session_id); if (!cur || seq >= cur.seq) lastOfSession.set(a.session_id, { seq, xp: PracticeXP.clamp(a.session_xp), day: localDayKey(a.created_at) }); }
      else if (a.is_correct) addXp(localDayKey(a.created_at), XP_PER_CORRECT);
    }
    for (const v of lastOfSession.values()) addXp(v.day, v.xp);
    for (const g of games) if ((Number(g[3]) || 0) > 0) addXp(localDayKey(g[1] || g[2]), Number(g[3]));
    for (const r of ledger) if (r.delta > 0) addXp(r.day || localDayKey(r.created_at), r.delta);

    const todayKey = localDayKey(new Date(now));
    const todayAttempts = attempts.filter((a) => localDayKey(a.created_at) === todayKey);
    const todayInfo = {
      lessons: [...done.values()].filter((at) => localDayKey(at) === todayKey).length,
      words: homeStats.wordsReviewed(todayAttempts.map((a) => a.exercise_id)),
      answers: todayAttempts.length,
    };
    const pathLevel = next ? next.level_code : lessons.length ? lessons[lessons.length - 1].level_code : null;
    const titleOf = (l) => l.title_en; // the exported curriculum is already in the learner's language
    const learningPath = homeStats.pathWindow(
      lessons.filter((l) => l.level_code === pathLevel).map((l) => ({ id: l.id, lessonNo: l.lesson_no, titleZh: l.title_zh, titleEn: titleOf(l) })),
      new Set(done.keys()),
      next ? next.id : null
    );
    const curLevel = levelMap.get(pathLevel);
    const doneLessons = new Set(done.keys());
    const wordsKnown = homeStats.wordsKnown(vocabulary.filter((v) => doneLessons.has(v.lessonId)).map((v) => v.hanzi), attempts.filter((x) => x.is_correct).map((x) => x.exercise_id));

    const lv = levelFromXp(xp);
    return {
      streak, bestStreak: best, week,
      weekBars: homeStats.weekBars(counts, new Date(now), xpByDay),
      today: todayInfo,
      goals: homeStats.dailyGoals(todayInfo),
      challenge: homeStats.dailyChallenge(todayInfo.words),
      currentLevel: curLevel ? { code: curLevel.code, total: curLevel.total, completed: curLevel.completed, percent: curLevel.total ? Math.round((curLevel.completed / curLevel.total) * 100) : 0 } : null,
      learningPath, wordsKnown, xp, xpSpent,
      xpBalance: Math.max(0, xp - xpSpent),
      level: lv.level, xpInLevel: lv.xpInLevel, xpPerLevel: lv.xpPerLevel, xpNext: lv.next, xpToNext: lv.xpToNext,
      totalLessons: lessons.length, completedLessons,
      completedIds: lessons.filter((l) => done.has(l.id)).map((l) => l.id),
      lessonPercent: lessons.length ? Math.round((completedLessons / lessons.length) * 100) : 0,
      totalWords, learnedWords,
      wordPercent: totalWords ? Math.round((learnedWords / totalWords) * 100) : 0,
      attemptsTotal: attempts.length, attemptsCorrect: correct,
      accuracyPercent: attempts.length ? Math.round((correct / attempts.length) * 100) : null,
      levels: [...levelMap.values()].map((l) => ({ ...l, percent: l.total ? Math.round((l.completed / l.total) * 100) : 0 })),
      nextLesson: next && { id: next.id, lessonNo: next.lesson_no, titleZh: next.title_zh, titleVi: next.title_vi, titleEn: titleOf(next), unitTitle: next.unit_title, levelCode: next.level_code },
    };
  }

  return { compute, flattenLessons, localDayKey };
}));
