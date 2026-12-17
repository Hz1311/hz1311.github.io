/* speaking-flow.js — the "flexible conversation" brain of Speaking Call · 情景口语 (pure functions, unit-tested in test/speaking-flow.test.js).
 * The tutor is not a language model. It rebuilds the lesson's own dialogues (and the dialogues of the nearest lessons of the same level) into
 * question -> accepted-answers groups, so that:
 *  - the same question can be answered in several correct ways (any answer of any dialogue that asks it is accepted);
 *  - the follow-up depends on the answer you gave (the line that came after it in its dialogue), and when there is none the tutor asks a question
 *    it has not asked yet, so no two calls need to be the same;
 *  - a call ends after a few exchanges or when the dialogue says goodbye.
 * Nothing is invented: every line is textbook content; only the short acknowledgements in ACK ("好的。" ...) are added by the tutor. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SpeakingFlow = api;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const norm = (s) => String(s || '').replace(/[\s，。？！、；：“”‘’（）…—,.?!;:"'()~·-]/g, '');
  const han = (s) => /[㐀-鿿]/.test(String(s || ''));
  const line = (l) => ({ hanzi: String(l.hanzi || '').trim(), pinyin: String(l.pinyin || '').trim(), en: String(l.en || l.vi || '').trim() });

  // dialogues: [{ n, lines:[{hanzi,pinyin,en}], src:'own'|'rel', no }] -> { groups:Map(key -> group), list:[group] }
  // group = { key, prompt:{hanzi,pinyin,en}, replies:[{hanzi,pinyin,en,follow|null,dn,src,no}], src, no, dn }
  function buildIndex(dialogues) {
    const groups = new Map();
    (dialogues || []).forEach((d) => {
      const ls = (d.lines || []).filter((l) => l && han(l.hanzi)).map(line);
      for (let i = 0; i + 1 < ls.length; i += 2) {
        const key = norm(ls[i].hanzi); if (!key) continue;
        let g = groups.get(key);
        if (!g) { g = { key, prompt: ls[i], replies: [], src: d.src || 'own', no: d.no || null, dn: d.n }; groups.set(key, g); }
        else if (g.src === 'rel' && (d.src || 'own') === 'own') { g.src = 'own'; g.no = null; g.dn = d.n; g.prompt = ls[i]; } // the lesson's own wording wins
        const rk = norm(ls[i + 1].hanzi); if (!rk || g.replies.some((r) => norm(r.hanzi) === rk)) continue;
        g.replies.push({ ...ls[i + 1], follow: ls[i + 2] || null, dn: d.n, src: d.src || 'own', no: d.no || null });
      }
    });
    return { groups, list: [...groups.values()] };
  }
  const groupOf = (index, hanzi) => index.groups.get(norm(hanzi)) || null;
  // the answers offered to the learner: own-lesson answers first, at most `max`
  const replyOptions = (group, max = 3) => group.replies.slice().sort((a, b) => (a.src === 'own' ? 0 : 1) - (b.src === 'own' ? 0 : 1)).slice(0, max);

  // What does the tutor say after the learner's answer `matched` (one of the replies of the current group)?
  //  { kind:'group', group } ask the next question | { kind:'closing', line } say the last line and hang up | { kind:'none' } nothing left
  // strict = follow the dialogue exactly (no random questions).
  function pickNext({ index, used, matched, strict, rnd }) {
    const r = rnd || Math.random; const free = (g) => !used.has(g.key);
    if (matched && matched.follow) {
      const g = groupOf(index, matched.follow.hanzi);
      if (g && free(g)) return { kind: 'group', group: g };
      if (!g) return { kind: 'closing', line: matched.follow };
    }
    if (strict) return { kind: 'none' };
    const own = index.list.filter((g) => free(g) && g.src === 'own'); const rel = index.list.filter((g) => free(g) && g.src !== 'own');
    const pool = own.length ? own : rel; if (!pool.length) return { kind: 'none' };
    return { kind: 'group', group: pool[Math.floor(r() * pool.length)] };
  }
  // how many exchanges a call has: the whole dialogue when strict, up to `cap` when flexible (never more than there are questions)
  const callLength = (index, firstGroup, strict, cap = 5) => (strict ? Math.max(1, firstGroup ? chainLength(index, firstGroup) : 1) : Math.max(1, Math.min(cap, index.list.length)));
  function chainLength(index, g) { let n = 0; const seen = new Set(); let cur = g; while (cur && !seen.has(cur.key)) { seen.add(cur.key); n += 1; const f = cur.replies[0] && cur.replies[0].follow; cur = f ? groupOf(index, f.hanzi) : null; } return n; }

  // short acknowledgements the tutor adds between exchanges (not lesson content; basic HSK 1 words)
  const ACK = [
    { zh: '好的。', py: 'Hǎo de.', en: 'OK.', vi: 'Được rồi.' },
    { zh: '很好！', py: 'Hěn hǎo!', en: 'Very good!', vi: 'Rất tốt!' },
    { zh: '不错！', py: 'Búcuò!', en: 'Not bad!', vi: 'Không tệ!' },
  ];
  const ASK_AGAIN = { zh: '请再说一遍。', py: 'Qǐng zài shuō yí biàn.', en: 'Please say it again.', vi: 'Xin hãy nói lại một lần nữa.' };

  return { norm, buildIndex, groupOf, replyOptions, pickNext, callLength, chainLength, ACK, ASK_AGAIN };
}));
