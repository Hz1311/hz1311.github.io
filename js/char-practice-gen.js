/* char-practice-gen.js — questions for Practice › Characters 汉字, built from the lesson's own characters.
 *  radical    Radical Recognition: show a character, choose its radical. The radical comes from the app's own dictionary
 *             (the `hanzi` table via /api/hanzi/:char, filled into `info` by the UI) with Make Me a Hanzi as a fallback.
 *  breakdown  Character Breakdown: for a sound + meaning character (形声字), choose the component that hints at the
 *             meaning or at the sound. Component roles come from Make Me a Hanzi (app data, not the textbook). */
(function (root) {
  'use strict';
  const HAN = /[㐀-鿿豈-﫿]/;
  const shuffle = (a, rnd) => { const r = rnd || Math.random; const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  // Radicals that look plausible as wrong answers.
  const COMMON = ['口', '木', '水', '火', '土', '人', '心', '日', '月', '手', '女', '言', '金', '门', '食', '虫', '竹', '车', '山', '刀', '石', '田', '目', '耳', '足', '宀', '艹', '氵', '亻', '扌', '讠', '辶'];
  const MODES = ['radical', 'breakdown', 'stroke', 'building', 'pictograph', 'family'];
  const MIXED = ['radical', 'breakdown']; // Stroke Order needs Internet and time, so it is not part of the mixed practice

  // Unique Han characters of the lesson's words, in the order they appear.
  function chars(lesson) {
    const seen = new Set(); const out = [];
    ((lesson && lesson.vocabList) || []).forEach((w) => Array.from(String(w.hanzi || '')).forEach((c) => { if (HAN.test(c) && !seen.has(c)) { seen.add(c); out.push(c); } }));
    return out;
  }
  // Radical knowledge from the user's "214 Bộ Thủ" notes (60 radicals): when loaded, the radical exercises use ONLY these radicals.
  let KB = null; const setKnowledge = (k) => { KB = k; };
  const eligible = (cs, info) => cs.filter((c) => info[c] && info[c].rad && info[c].rad !== c && (!KB || KB.byForm[info[c].rad]));
  // A sound + meaning character with both components known.
  const phonetic = (c, D) => { const e = D && D[c]; return e && e.t === 'pictophonetic' && e.se && e.ph && e.se !== e.ph && HAN.test(e.se) && HAN.test(e.ph) ? e : null; };
  // Characters made of 2-3 simple components laid out left-right or top-bottom (from the Make Me a Hanzi decomposition).
  const BANK_EXTRA = ['女', '口', '日', '木', '水', '火', '土', '人', '心', '手', '言', '金', '门', '月', '田', '目', '石', '刀', '力', '宀', '子', '寸', '大', '小'];
  function layoutOf(c, D) {
    const dec = D && D[c] && D[c].dec; if (!dec) return null; const a = Array.from(dec); const op = a[0]; const parts = a.slice(1);
    const want = op === '⿰' || op === '⿱' ? 2 : op === '⿲' || op === '⿳' ? 3 : 0;
    if (!want || parts.length !== want || !parts.every((x) => HAN.test(x))) return null;
    return { layout: op === '⿰' || op === '⿲' ? 'h' : 'v', parts };
  }
  // Pictograph Match: a picture for characters that really are pictographs (Make Me a Hanzi type "pictographic").
  // Pictures: a real illustration file when the app has one (assets/pictographs/<char>.png), otherwise an emoji added by the app.
  const PICT = { 山: '⛰️', 水: '💧', 日: '☀️', 月: '🌙', 木: '🌳', 火: '🔥', 人: '🧍', 口: '👄', 目: '👁️', 手: '✋', 耳: '👂', 足: '🦶', 心: '❤️', 马: '🐴', 牛: '🐮', 羊: '🐑', 鸟: '🐦', 鱼: '🐟', 门: '🚪', 车: '🚗', 雨: '🌧️', 云: '☁️', 竹: '🎋', 子: '👶', 米: '🌾', 女: '👩' };
  const PICT_IMG = new Set(['山']);
  const pictorial = (c, D) => !!PICT[c] && !!(D && D[c] && D[c].t === 'pictographic');
  // Character Family: pick the characters of a radical's family among look-alike distractors (families come from the app dictionary,
  // prepared by the UI: ctx = { families: [{ radNum, rad, info, list: [{c,p,m}] }], pool: [{c,p,m,radNum}] }).
  const VARIANT = { 水: '氵', 人: '亻', 心: '忄', 手: '扌', 言: '讠', 金: '钅', 食: '饣', 竹: '⺮', 艸: '艹', 辵: '辶', 糸: '纟', 肉: '⺼', 火: '灬', 犬: '犭', 衣: '衤', 示: '礻' };
  const contains = (c, x, D) => { const e = D && D[c]; if (!e) return false; const xs = [x, VARIANT[x]].filter(Boolean); return xs.includes(e.r) || Array.from(e.dec || '').some((k) => xs.includes(k)); };
  function familyQ(fam, ctx, D, rnd, lessonSet) {
    const mine = fam.list.filter((x) => lessonSet.has(x.c)); const rest = fam.list.filter((x) => !lessonSet.has(x.c));
    const corr = [...shuffle(mine, rnd), ...shuffle(rest, rnd)].slice(0, 3); if (corr.length < 3) return null;
    const bad = ctx.pool.filter((x) => x.radNum !== fam.radNum && !(fam.forms || [fam.rad]).some((f) => contains(x.c, f, D)) && !fam.list.some((y) => y.c === x.c) && !corr.some((y) => y.c === x.c));
    const wrong = [...shuffle(bad.filter((x) => lessonSet.has(x.c)), rnd), ...shuffle(bad.filter((x) => !lessonSet.has(x.c)), rnd)].slice(0, 3); if (wrong.length < 3) return null;
    const items = shuffle([...corr.map((x) => ({ c: x.c, p: x.p, m: x.m, yes: true })), ...wrong.map((x) => ({ c: x.c, p: x.p, m: x.m, yes: false }))], rnd);
    return { mode: 'family', ch: corr[0].c, rad: fam.rad, radNum: fam.radNum, kb: fam.kb, radInfo: fam.info, items, correct: corr.map((x) => x.c), say: fam.rad, good: `${corr.map((x) => x.c).join(', ')} all contain ${fam.rad}.` };
  }
  const writable = (c, info) => !(info[c] && info[c].strokes > 14); // keep the writing practice to characters with up to 14 strokes
  const poolFor = (mode, cs, info, D) => (mode === 'radical' ? eligible(cs, info) : mode === 'stroke' ? cs.filter((c) => HAN.test(c) && writable(c, info)) : mode === 'building' ? cs.filter((c) => layoutOf(c, D)) : mode === 'pictograph' ? cs.filter((c) => pictorial(c, D)) : mode === 'family' ? [] : cs.filter((c) => phonetic(c, D)));

  function radicalQ(c, info, D, cs, rnd) {
    const i = info[c]; if (!i || !i.rad || i.rad === c) return null;
    if (KB) {
      const kb = KB.byForm[i.rad]; if (!kb) return null; const dec = Array.from((D && D[c] && D[c].dec) || '');
      const disp = kb.forms.find((f) => dec.includes(f)) || kb.forms[0]; const decoys = []; const add = (e) => { if (e && e !== kb && !decoys.includes(e)) decoys.push(e); };
      shuffle(dec.map((x) => KB.byForm[x]).filter(Boolean), rnd).forEach((e) => { if (decoys.length < 1) add(e); }); // a real component that is a radical of the notes but not the answer
      shuffle(cs.map((x) => info[x] && KB.byForm[info[x].rad]).filter(Boolean), rnd).forEach((e) => { if (decoys.length < 3) add(e); });
      shuffle(KB.list, rnd).forEach((e) => { if (decoys.length < 3) add(e); });
      const labels = [disp, ...decoys.slice(0, 3).map((e) => e.forms[0])]; const options = shuffle(labels, rnd);
      return { mode: 'radical', ch: c, p: i.p, m: i.m, radical: disp, kb, radNum: kb.book_no, options, answer: options.indexOf(disp), say: c, good: `${disp} is the radical in ${c}.`, bad: `${disp} is the radical in ${c}.` };
    }
    const comps = Array.from((D && D[c] && D[c].dec) || '').filter((x) => HAN.test(x) && x !== i.rad);
    const decoys = [];
    const add = (x) => { if (x && x !== i.rad && x !== c && !decoys.includes(x)) decoys.push(x); };
    add(shuffle(comps, rnd)[0]); // a real component that is not the radical (e.g. 马 in 妈): the classic confusion
    shuffle(cs.map((x) => info[x] && info[x].rad).filter(Boolean), rnd).forEach((x) => { if (decoys.length < 3) add(x); });
    shuffle(COMMON, rnd).forEach((x) => { if (decoys.length < 3) add(x); });
    const options = shuffle([i.rad, ...decoys.slice(0, 3)], rnd);
    return { mode: 'radical', ch: c, p: i.p, m: i.m, radical: i.rad, radNum: i.radNum, options, answer: options.indexOf(i.rad), say: c,
      good: `${i.rad} is the radical in ${c}.`, bad: `${i.rad} is the radical in ${c}.` };
  }

  function breakdownQ(c, info, D, rnd) {
    const e = phonetic(c, D); if (!e) return null;
    const asked = (rnd || Math.random)() < 0.5 ? 'meaning' : 'sound';
    const options = shuffle([e.se, e.ph], rnd); const target = asked === 'meaning' ? e.se : e.ph;
    const msg = asked === 'sound' ? `${e.ph} is the sound component.` : `${e.se} is the meaning component.`;
    return { mode: 'breakdown', ch: c, p: (info[c] && info[c].p) || e.p, m: (info[c] && info[c].m) || '', se: e.se, ph: e.ph, asked, options, answer: options.indexOf(target), say: c, good: msg, bad: msg };
  }

  const strokeQ = (c, info) => ({ mode: 'stroke', ch: c, p: (info[c] && info[c].p) || '', m: (info[c] && info[c].m) || '', strokes: info[c] && info[c].strokes, say: c });

  function buildingQ(c, info, D, cs, rnd) {
    const L = layoutOf(c, D); if (!L) return null;
    const others = cs.flatMap((x) => { const o = layoutOf(x, D); return o && x !== c ? o.parts : []; });
    const decoys = []; const add = (x) => { if (x && !L.parts.includes(x) && !decoys.includes(x)) decoys.push(x); };
    shuffle(others, rnd).forEach((x) => { if (decoys.length < 2) add(x); });
    shuffle(BANK_EXTRA, rnd).forEach((x) => { if (decoys.length < 2 + (L.parts.length > 2 ? 1 : 0)) add(x); });
    return { mode: 'building', ch: c, p: (info[c] && info[c].p) || '', m: (info[c] && info[c].m) || '', layout: L.layout, parts: L.parts, bank: shuffle([...L.parts, ...decoys], rnd), say: c };
  }

  function pictographQ(c, info, D, cs, rnd) {
    if (!pictorial(c, D)) return null;
    const near = cs.filter((x) => x !== c && pictorial(x, D)); // other pictographs of the lesson first
    const rest = shuffle(Object.keys(PICT).filter((x) => x !== c && !near.includes(x) && D && D[x] && D[x].t === 'pictographic'), rnd);
    const decoys = [...shuffle(near, rnd), ...rest].slice(0, 3);
    const options = shuffle([c, ...decoys], rnd);
    return { mode: 'pictograph', ch: c, p: (info[c] && info[c].p) || (D[c] && D[c].p) || '', m: (info[c] && info[c].m) || '', pic: { img: PICT_IMG.has(c) ? `/assets/pictographs/${c}.png` : null, emoji: PICT[c] }, note: D[c].h || '',
      options, answer: options.indexOf(c), say: c, good: `${c} means ${(info[c] && info[c].m) || ''}.`, bad: `${c} means ${(info[c] && info[c].m) || ''}.` };
  }

  // ~n questions: every eligible character again and again (new wrong choices / asked role each time).
  // mode = 'radical' | 'breakdown' | 'mixed' (alternates the available kinds).
  function build(cs, info, D, n, rnd, only, mode, ctx) {
    if (mode === 'family') {
      const fams = (ctx && ctx.families) || []; const set = new Set(cs); const out = [];
      for (let pass = 0; out.length < n && fams.length && pass < 12; pass++) for (const f of shuffle(fams, rnd)) { if (out.length >= n) break; const q = familyQ(f, ctx, D, rnd, set); if (q) out.push(q); }
      return out;
    }
    const base = only && only.length ? cs.filter((c) => only.includes(c)) : cs;
    const kinds = (mode === 'mixed' ? MIXED : [mode || 'radical']).filter((k) => poolFor(k, base, info, D).length);
    if (!kinds.length) return [];
    const lists = kinds.map((k) => {
      const pool = poolFor(k, base, info, D); const out = [];
      if (k === 'stroke') return shuffle(pool, rnd).slice(0, n).map((c) => strokeQ(c, info)); // every character once
      if (k === 'building') return shuffle(pool, rnd).slice(0, n).map((c) => buildingQ(c, info, D, cs, rnd)).filter(Boolean);
      for (let pass = 0; out.length < n && pass < 40; pass++) {
        for (const c of shuffle(pool, rnd)) { if (out.length >= n) break; const q = k === 'radical' ? radicalQ(c, info, D, cs, rnd) : k === 'pictograph' ? pictographQ(c, info, D, cs, rnd) : breakdownQ(c, info, D, rnd); if (q) out.push(q); }
      }
      return out;
    });
    const qs = []; for (let i = 0; qs.length < n && lists.some((l) => i < l.length); i++) lists.forEach((l) => { if (i < l.length && qs.length < n) qs.push(l[i]); });
    return qs;
  }
  const available = (mode, cs, info, D) => poolFor(mode, cs, info, D).length > 0;

  const api = { getKnowledge: () => KB, setKnowledge, chars, eligible, phonetic, layoutOf, build, available, MODES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CharPracticeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
