/* radical-words.js — picks the "related words" shown on the radical learning page.
 * For each example character of a radical it takes ONE word from the app's own vocabulary that contains that
 * character (a two-character word is preferred over the bare character, the earliest entry wins on duplicates).
 * Pure function: works in the browser (window.RadicalWords) and in Node (module.exports) for tests. */
(function (root) {
  'use strict';

  function pickRelated(vocab, chars, max) {
    const limit = max == null ? 4 : max;
    if (!Array.isArray(vocab) || !Array.isArray(chars)) return [];
    const out = [];
    const used = new Set();
    for (const c of chars) {
      if (out.length >= limit) break;
      let best = null;
      for (const w of vocab) {
        if (!w || typeof w.hanzi !== 'string' || !w.hanzi.includes(c) || used.has(w.hanzi)) continue;
        const rank = w.hanzi === c ? 99 : Array.from(w.hanzi).length; // bare character only as a last resort
        if (!best || rank < best.rank) best = { rank, w };
      }
      if (best) { used.add(best.w.hanzi); out.push(best.w); }
    }
    return out;
  }

  const api = { pickRelated };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RadicalWords = api;
})(typeof window !== 'undefined' ? window : globalThis);
