(function(){var module={exports:{}},exports=module.exports;
"use strict";
// Pure helpers behind the Home dashboard (weekly bars, today's goal, daily challenge, learning-path window).
// They take plain data and return plain data, so they are unit-tested without a database; db_sqlite.js feeds them.

const DAILY_TARGETS = { practice: 3, words: 20, setAnswers: 10 }; // "Today's goal": 3 practice sets, 20 words, 1 practice set (a set = 10 answers)
const CHALLENGE_WORDS = 10; // "Daily Challenge": review 10 words
const LABELS = ["M", "T", "W", "T", "F", "S", "S"];
const EMPTY_BAR = 8; // height (%) of a day without activity: a small stub so the chart still reads as a week

function localDayKey(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d)) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Monday..Sunday of the week containing `now`. counts: Map(dayKey -> number of learning actions that day) decides which days are
// "active"; xpByDay (optional): Map(dayKey -> XP earned that day) decides the bar height (a day with activity but no XP gets a short bar).
function weekBars(counts, now, xpByDay) {
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const dow = (base.getDay() + 6) % 7; // Monday = 0
  const days = LABELS.map((label, i) => {
    const d = new Date(base); d.setDate(d.getDate() + i - dow);
    return { label, key: localDayKey(d), isToday: i === dow };
  });
  const byXp = xpByDay instanceof Map;
  const val = (key) => (byXp ? Math.max(0, xpByDay.get(key) || 0) : counts.get(key) || 0);
  const max = Math.max(0, ...days.map((d) => val(d.key)));
  return days.map((d) => {
    const count = counts.get(d.key) || 0;
    const xp = byXp ? val(d.key) : null;
    const active = count > 0 || (byXp && xp > 0);
    const v = val(d.key);
    const height = v > 0 ? 30 + Math.round((70 * v) / max) : active ? 20 : EMPTY_BAR; // active day without XP: still taller than an empty day
    return { label: d.label, active, isToday: d.isToday, count, xp, height };
  });
}

const pct = (done, target) => Math.round(Math.min(1, Math.max(0, done) / target) * 100);

// today = { words, answers }: distinct words reviewed today, practice answers today (lessons completed are not part of the goal).
function dailyGoals(today) {
  const t = DAILY_TARGETS;
  const goals = [
    { key: "practice", target: t.practice, done: Math.min(t.practice, Math.floor(today.answers / t.setAnswers)), pct: pct(today.answers, t.practice * t.setAnswers) },
    { key: "words", target: t.words, done: Math.min(t.words, today.words), pct: pct(today.words, t.words) },
    { key: "sets", target: 1, done: Math.min(1, Math.floor(today.answers / t.setAnswers)), pct: pct(today.answers, t.setAnswers) },
  ].map((g) => ({ ...g, complete: g.pct >= 100 }));
  const percent = Math.round(goals.reduce((a, g) => a + g.pct, 0) / goals.length);
  return { goals, percent, allDone: goals.every((g) => g.complete) };
}

function dailyChallenge(wordsToday) {
  return { target: CHALLENGE_WORDS, done: Math.min(CHALLENGE_WORDS, wordsToday), complete: wordsToday >= CHALLENGE_WORDS };
}

// Distinct vocabulary words answered, from exercise ids such as "gen:<lesson>:vp:<mode>:<hanzi>" or "gen:<lesson>:vocab:i:j:<answer>".
function wordsReviewed(exerciseIds) {
  const words = new Set();
  for (const id of exerciseIds) {
    if (typeof id !== "string" || !/^gen:[^:]+:(vp|vocab|build|cp|lp|sp):/.test(id)) continue;
    words.add(id.split(":").pop());
  }
  return words.size;
}

// Distinct words the learner knows: the words of lessons they completed + words answered correctly in vocabulary practice.
function wordsKnown(completedLessonHanzi, correctExerciseIds) {
  const set = new Set(completedLessonHanzi.filter(Boolean));
  for (const id of correctExerciseIds) if (typeof id === "string" && /^gen:[^:]+:(vp|build):/.test(id)) set.add(id.split(":").pop());
  return set.size;
}

// Up to 3 lessons for "Your Learning Path": the lessons leading up to (and including) the current one.
function pathWindow(lessons, doneIds, nextId) {
  if (!lessons.length) return [];
  const i = lessons.findIndex((l) => l.id === nextId);
  const start = i < 0 ? Math.max(0, lessons.length - 3) : Math.max(0, i - 2);
  return lessons.slice(start, start + 3).map((l) => ({ ...l, status: doneIds.has(l.id) ? "done" : l.id === nextId ? "current" : "todo" }));
}

module.exports = { DAILY_TARGETS, CHALLENGE_WORDS, localDayKey, weekBars, dailyGoals, dailyChallenge, wordsReviewed, wordsKnown, pathWindow };

window.Hnx_homestats=module.exports;})();
