/* practice-xp.js — the XP rule of every practice exercise ("bài luyện tập"), shared by the browser and the server (lib via require).
 *   • one exercise set = one session. It STARTS with 50 XP and 5 hearts; a right answer changes nothing;
 *   • a wrong answer costs 1 heart and takes 10 XP away (never below 0); with no heart left the XP of the set is 0;
 *   • what is awarded at the end is the XP left. To stop "answer one question and leave with 50 XP", XP is only sent to the server with the LAST answer of the set (earlier answers send 0, see paid) — leaving midway earns nothing.
 * The browser plays the rule question by question and sends the running total with every answer: { sessionId, sessionXp, sessionSeq }.
 * The server keeps, per session, the total of the answer with the highest sequence number (never above 50, and 0 until it has really
 * received a right answer) — see sessionsTotal / capByRightAnswers.
 * Attempts without a session id (older ones, lesson exercises) keep the old rule: 5 XP per right answer. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PracticeXP = api;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const MAX = 50; const STEP = 10; const HEARTS = 5; const heartSlots = Array.from({ length: HEARTS }, (_, i) => i);
  const clamp = (n) => Math.max(0, Math.min(MAX, Math.round(Number(n) || 0)));
  // number of scored questions of a set (study cards of the Workbook don't count); 0 = unknown
  const totalOf = (st) => Number(st && st.xpTotal) || (st && Array.isArray(st.items) ? st.items.filter((x) => x && x.kind !== 'study').length : 0) || (st && Array.isArray(st.qs) ? st.qs.length : 0);
  // xp: running XP of the set; st: the screen's state (hearts, qs/items); weight: share of a question (e.g. 1/pairs for one pair of a matching question).
  // Call it AFTER the screen took the heart of a wrong answer: no hearts left -> no XP (and none is earned any more).
  function add(xp, ok, st, weight) {
    const cur = Number(xp) || 0;
    if (!st) return clamp(cur + (ok ? 0 : -STEP));
    if (st.hearts != null && st.hearts <= 0) return 0;
    const base = st.xpF != null && Math.round(st.xpF) === cur ? st.xpF : cur;            // re-sync after a resume
    st.xpF = Math.max(0, Math.min(MAX, base - (ok ? 0 : STEP)));
    return clamp(st.xpF);
  }
  const newSession = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const validSession = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{6,40}$/.test(s);
  // start a session on a screen's state object / the fields to send with each answer (call after the XP of this answer was applied)
  function begin(state) { state.sid = newSession(); state.seq = 0; state.xp = MAX; state.xpF = MAX; return state; }
  function stamp(state, xpKey) { return state && state.sid ? { sessionId: state.sid, sessionXp: paid(state, clamp(state[xpKey || 'xp']), state.seq + 1), sessionSeq: (state.seq = (state.seq || 0) + 1) } : {}; }
  // XP is only paid when the set is COMPLETED: every answer before the last one sends 0, the last one sends what is left on the screen.
  // last answer = current question index is the last one (screens with an index `i`), else answer number k reached the question count.
  const paid = (state, xp, k) => {
    const t = totalOf(state); if (!t) return xp;
    const len = (Array.isArray(state.items) && state.items.length) || (Array.isArray(state.qs) && state.qs.length) || 0;
    const done = typeof state.i === 'number' && len ? state.i >= len - 1 : k >= t;
    return done ? Math.min(xp, MAX) : 0;
  };

  // server side: the XP a session may be worth after one more answer
  const capByRightAnswers = (claimedXp, rightAnswers) => (rightAnswers > 0 ? clamp(claimedXp) : 0);
  // rows: [{ session_id, session_xp, session_seq }] (any order) -> XP of all sessions together (each session: its highest-seq answer)
  function sessionsTotal(rows) {
    const best = new Map();
    for (const r of rows) {
      if (!r || !r.session_id) continue; const seq = Number(r.session_seq) || 0; const cur = best.get(r.session_id);
      if (!cur || seq >= cur.seq) best.set(r.session_id, { seq, xp: clamp(r.session_xp) });
    }
    let total = 0; for (const v of best.values()) total += v.xp; return total;
  }
  return { MAX, STEP, HEARTS, heartSlots, clamp, add, newSession, validSession, begin, stamp, capByRightAnswers, sessionsTotal };
}));
