/* speaking-tones.js — pure helpers for judging Mandarin tones from a pitch track (no DOM, unit-tested in test/speaking-tones.test.js).
 * Used by speaking-practice.js (Pronunciation Check etc.) and speaking-call.js (Speaking Call · 情景口语).
 * HOW IT WORKS (an honest approximation, all in the browser):
 *  - the pinyin of the target sentence is split into syllables and the tone of each is read from its tone mark (no mark = neutral tone);
 *  - the voiced part of the recording is cut into as many equal pieces as there are syllables, and each piece's pitch shape is classified as tone 1-4;
 *  - a syllable is "right" when the shape matches (with the usual sandhi allowances: 3+3 -> 2+3, half-third tone before another syllable).
 * Cutting into equal pieces is only an estimate of where each syllable is, so the tone score is a guide, not an exam mark. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SpeakingTones = api;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const TM = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
  const V = 'aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
  const SYL = new RegExp(`(?:[zcs]h|[bpmfdtnlgkhjqxrzcsyw])?[${V}]+(?:ng|n|r)?(?![${V}])`, 'gi');

  function toneOf(s) {
    for (const ch of String(s).toLowerCase()) for (const v in TM) { const t = TM[v].indexOf(ch); if (t >= 0) return t + 1; }
    return 0;
  }
  // "Nǐ shì xuésheng ma?" -> [{text:'Nǐ',tone:3},{text:'shì',tone:4},{text:'xué',tone:2},{text:'sheng',tone:0},{text:'ma',tone:0}]
  function syllables(pinyin) {
    const out = [];
    String(pinyin || '').toLowerCase().replace(/[^a-zü\sāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ']/g, ' ').split(/[\s']+/).filter(Boolean).forEach((tok) => {
      const m = tok.match(SYL); if (m) m.forEach((s) => out.push({ text: s, tone: toneOf(s) }));
    });
    return out;
  }

  // semitone shape of a pitch track (Hz values, null = unvoiced) -> 1 high level, 2 rising, 3 dipping, 4 falling, 0 = not enough voice
  function classifyTone(pitch) {
    const v = pitch.filter((x) => x); if (v.length < 4) return 0;
    const st = v.map((x) => 12 * Math.log2(x / v[Math.floor(v.length / 2)])); const n = st.length; const a = Math.floor(n * 0.1); const seg = st.slice(a, n - a || n);
    const sm = seg.map((_, i) => { const w = seg.slice(Math.max(0, i - 1), i + 2); return w.reduce((p, c) => p + c, 0) / w.length; });
    const start = sm[0]; const end = sm[sm.length - 1]; const mn = Math.min(...sm); const mx = Math.max(...sm); const mi = sm.indexOf(mn) / Math.max(1, sm.length - 1); const delta = end - start; const range = mx - mn;
    if (mi > 0.2 && mi < 0.85 && start - mn > 1.2 && end - mn > 1) return 3; if (delta < -2) return 4; if (delta > 2) return 2; if (range < 3.5) return 1; return delta > 0 ? 2 : 4;
  }
  // [[0..1 position, semitones from the median], ...] for drawing
  function contour(pitch) {
    const v = pitch.map((x, i) => [i, x]).filter((p) => p[1]); if (v.length < 2) return [];
    const med = [...v.map((p) => p[1])].sort((a, b) => a - b)[Math.floor(v.length / 2)]; const t0 = v[0][0]; const span = Math.max(1, v[v.length - 1][0] - t0);
    return v.map((p) => [(p[0] - t0) / span, 12 * Math.log2(p[1] / med)]);
  }

  // the voiced frames split into n consecutive, equally long pieces
  function segment(pitch, n) {
    const v = pitch.filter((x) => x); const out = []; for (let k = 0; k < n; k++) out.push(v.slice(Math.floor(k * v.length / n), Math.floor((k + 1) * v.length / n)));
    return out;
  }
  // tones accepted for syllable i: its own tone, plus the ordinary sandhi / half-third-tone allowances
  function accepted(tone, next, isLast) {
    if (tone === 3) return next === 3 ? [2, 3] : isLast ? [3] : [3, 4, 1];
    return [tone];
  }
  // -> { score 0-100, items:[{i, text, exp, got, ok|null}], worst:item|null, count } or null when there is too little voice / no toned syllable to judge
  function toneScore(pinyin, pitch) {
    const syl = syllables(pinyin); const n = syl.length; if (!n) return null;
    if (pitch.filter((x) => x).length < n * 3) return null;
    const pieces = segment(pitch, n);
    const items = syl.map((s, i) => {
      const got = classifyTone(pieces[i]);
      if (!s.tone) return { i, text: s.text, exp: 0, got, ok: null };
      const next = i + 1 < n ? syl[i + 1].tone : 0;
      return { i, text: s.text, exp: s.tone, got, ok: got === 0 ? null : accepted(s.tone, next, i === n - 1).includes(got), piece: pieces[i] };
    });
    const scored = items.filter((x) => x.ok !== null); if (!scored.length) return null;
    const right = scored.filter((x) => x.ok).length;
    return { score: Math.round(100 * right / scored.length), items, worst: scored.find((x) => !x.ok) || null, count: scored.length };
  }
  const SHAPE = { 1: { en: 'high level', vi: 'cao và bằng', zh: '高平' }, 2: { en: 'rising', vi: 'đi lên', zh: '上升' }, 3: { en: 'dipping', vi: 'xuống rồi lên', zh: '降升' }, 4: { en: 'falling', vi: 'đi xuống', zh: '下降' } };
  // the target shape of each tone as [[x 0..1, semitones]] (drawing)
  const TARGET = { 1: [[0, 0], [1, 0]], 2: [[0, -3], [1, 4]], 3: [[0, 0], [0.45, -4], [1, 3]], 4: [[0, 4], [1, -4]] };

  return { toneOf, syllables, classifyTone, contour, segment, toneScore, accepted, SHAPE, TARGET };
}));
