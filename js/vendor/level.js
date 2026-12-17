(function(){var module={exports:{}},exports=module.exports;
"use strict";
// Learner level from lifetime XP. Each level needs a growing amount: the XP needed to REACH level n is
//   500 × (1 + 2 + … + n) = 500 · n(n+1)/2     → Lv.1 at 500 · Lv.2 at 1,500 · Lv.3 at 3,000 · Lv.4 at 5,000 · Lv.5 at 7,500 · …
// (the step between two levels grows by 500 each time). Below 500 XP the learner is Lv.0.

const STEP = 500;

// XP needed to reach `level` (level >= 0).
const xpForLevel = (level) => (STEP * level * (level + 1)) / 2;

// Level, progress inside it and the next goal, for any XP amount.
function levelFromXp(xp) {
  const x = Math.max(0, Math.floor(Number(xp) || 0));
  // largest n with xpForLevel(n) <= x  (closed form, then fix rounding)
  let n = Math.floor((Math.sqrt(1 + (8 * x) / STEP) - 1) / 2);
  while (xpForLevel(n + 1) <= x) n++;
  while (n > 0 && xpForLevel(n) > x) n--;
  const base = xpForLevel(n); const next = xpForLevel(n + 1);
  return { level: n, base, next, xpInLevel: x - base, xpPerLevel: next - base, xpToNext: next - x };
}

module.exports = { STEP, xpForLevel, levelFromXp };

window.Hnx_level=module.exports;})();
