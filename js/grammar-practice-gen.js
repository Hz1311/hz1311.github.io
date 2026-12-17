/* grammar-practice-gen.js — questions for Practice › Grammar 语法, built from the lesson's own grammar points and example sentences
 * (lesson.grammarList, lesson.vocabList). Nothing is invented: every sentence is a textbook example; only the blank and the wrong choices are made here.
 *  fill  Fill in the Blank 选词填空: one word of an example sentence is hidden; choose it among 4 words. */
(function (root) {
  'use strict';
  const PUNCT = /[，。？！、；：“”‘’（）…—,.?!;:"'()]/;
  const shuffle = (a, rnd) => { const r = rnd || Math.random; const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const FUNCTION_WORDS = ['是', '有', '在', '不', '也', '都', '很', '吗', '的', '了', '和', '没', '想', '会'];
  const GOOD_POS = /^(adv\.|prep\.|part\.|conj\.|v\.|mod\.|m\.|num\.|adj\.|aux)/; // pronouns are not blanked (3 pronouns would all fit)
  const firstCjk = (s) => { const i = String(s || '').search(/[　-〿㐀-鿿＀-￯]/); return i < 0 ? [String(s || ''), ''] : [String(s).slice(0, i).trim(), String(s).slice(i).trim()]; };

  // Grammar points with their example sentences. `lang` 'VI' prefers the Vietnamese translation, otherwise English.
  function points(lesson, lang) {
    return ((lesson && lesson.grammarList) || []).map((g, gi) => {
      const [en, zh] = firstCjk(g.name);
      return { id: g.id || `g${gi}`, name: g.name, nameEn: en || g.name, nameZh: zh, pattern: g.pattern || g.pointZh || '', zh: g.pointZh || '', explanation: g.explanationVi || '',
        examples: (g.examples || []).filter((e) => e && e.zh).map((e) => ({ zh: String(e.zh).trim(), py: String(e.pinyin || '').trim(), tr: String((lang === 'VI' ? (e.vi || e.en) : (e.en || e.vi)) || '').trim() })) };
    });
  }

  // Greedy longest match against the lesson vocabulary; punctuation sticks to the word before it.
  function tokenize(zh, vocab) {
    const byH = new Map(vocab.map((v) => [v.hanzi, v])); const max = Math.min(4, Math.max(1, ...vocab.map((v) => Array.from(v.hanzi).length)));
    const cs = Array.from(zh); const out = []; let i = 0;
    while (i < cs.length) {
      if (PUNCT.test(cs[i])) { if (out.length) out[out.length - 1].after += cs[i]; else out.push({ t: cs[i], after: '', v: null }); i++; continue; }
      let hit = null;
      for (let n = Math.min(max, cs.length - i); n >= 1; n--) { const w = cs.slice(i, i + n).join(''); if (byH.has(w)) { hit = { t: w, v: byH.get(w) }; break; } }
      if (hit) { out.push({ t: hit.t, after: '', v: hit.v }); i += Array.from(hit.t).length; }
      else { // unknown characters: digits stay together, Chinese ones in pairs at most
        const prev = out[out.length - 1]; const isNum = (c) => /[0-9A-Za-z./%-]/.test(c); const same = prev && !prev.v && !prev.after && isNum(prev.t[prev.t.length - 1]) === isNum(cs[i]) && (isNum(cs[i]) || Array.from(prev.t).length < 2);
        if (same) prev.t += cs[i]; else out.push({ t: cs[i], after: '', v: null }); i++;
      }
    }
    return out;
  }

  const norm = (s) => String(s || '').toLowerCase().replace(/[.,?!;:'"“”]/g, '');
  // Pinyin line of the sentence with the hidden word shown as ____ (only when its pinyin is found in the example's own pinyin).
  function maskPinyin(py, wordPy) {
    if (!py || !wordPy) return null; const parts = py.split(/\s+/); const target = norm(wordPy).replace(/\s+/g, '');
    for (let k = 0; k < parts.length; k++) { if (norm(parts[k]) === target) { const c = parts.slice(); c[k] = '____'; return c.join(' '); } }
    return null;
  }

  // One question from one example sentence. `avoid` = word already blanked in an earlier question of this sentence.
  function fillQ(point, ex, vocab, rnd, avoid, gram) {
    const toks = tokenize(ex.zh, vocab); if (toks.length < 2 || toks.length > 9) return null;
    const pat = `${point.pattern}${point.zh}`;
    let cand = toks.map((t, i) => ({ t, i })).filter(({ t }) => t.v && Array.from(t.t).length <= 3 && !/proper/i.test(t.v.pos || '') && !PUNCT.test(t.t));
    if (gram) cand = cand.filter((c) => pat.includes(c.t.t) || FUNCTION_WORDS.includes(c.t.t) || /^(adv\.|prep\.|part\.|conj\.|aux|mod\.)/.test(c.t.v.pos || '')); // Grammar Choice: only grammar words
    if (!cand.length) return null;
    const score = (c) => (pat.includes(c.t.t) ? 3 : GOOD_POS.test(c.t.v.pos || '') ? 2 : 1) + (rnd || Math.random)() * 0.9;
    const fresh = cand.filter((c) => c.t.t !== avoid); const pick = (fresh.length ? fresh : cand).slice().sort((a, b) => score(b) - score(a))[0];
    const target = pick.t.v; const inSentence = new Set(toks.map((t) => t.t));
    const samePos = vocab.filter((v) => v.hanzi !== target.hanzi && !inSentence.has(v.hanzi) && (v.pos || '') === (target.pos || '') && !/proper/i.test(v.pos || ''));
    const others = vocab.filter((v) => v.hanzi !== target.hanzi && !inSentence.has(v.hanzi) && !samePos.includes(v) && !/proper/i.test(v.pos || '') && Array.from(v.hanzi).length <= 3);
    // a wrong choice that means the same as the answer (e.g. 元 / 块) would also be correct, so it is left out
    const meaningOf = (v) => String((v && v.meaningEn) || '').split(/[;；(（]/)[0].trim().toLowerCase(); const tm = meaningOf(target);
    const synonym = (h) => { const v = vocab.find((x) => x.hanzi === h); return !!v && !!tm && meaningOf(v) === tm; };
    const decoys = []; const add = (h) => { if (h && h !== target.hanzi && !decoys.includes(h) && !inSentence.has(h) && !synonym(h)) decoys.push(h); };
    if (gram) shuffle(FUNCTION_WORDS, rnd).forEach((h) => { if (decoys.length < 3) add(h); }); // look-alike grammar words first
    shuffle(samePos, rnd).forEach((v) => { if (decoys.length < 3) add(v.hanzi); });
    shuffle(others, rnd).forEach((v) => { if (decoys.length < 3) add(v.hanzi); });
    shuffle(FUNCTION_WORDS, rnd).forEach((h) => { if (decoys.length < 3) add(h); });
    const options = shuffle([target.hanzi, ...decoys.slice(0, 3)], rnd);
    return { mode: gram ? 'choice' : 'fill', key: ex.zh, pid: point.id, point, ex, tokens: toks.map((t) => ({ t: t.t, after: t.after })), blank: pick.i, word: target.hanzi, wordPy: target.pinyin, options, answer: options.indexOf(target.hanzi),
      pyMasked: maskPinyin(ex.py, target.pinyin), say: ex.zh, good: ex.zh };
  }

  // Sentence Building: the tiles of one example sentence (punctuation is its own tile) + 2-3 extra words that do not belong.
  function buildingQ(point, ex, vocab, rnd) {
    const toks = tokenize(ex.zh, vocab); const parts = [];
    toks.forEach((t) => { parts.push(t.t); Array.from(t.after).forEach((c) => parts.push(c)); });
    if (parts.length < 3 || parts.length > 8) return null;
    const used = new Set(parts); const pool = shuffle(vocab.filter((v) => !used.has(v.hanzi) && !/proper/i.test(v.pos || '') && Array.from(v.hanzi).length <= 3), rnd);
    const extra = []; pool.forEach((v) => { if (extra.length < 3 - (parts.length > 5 ? 1 : 0)) extra.push(v.hanzi); });
    FUNCTION_WORDS.forEach((h) => { if (extra.length < 2 && !used.has(h) && !extra.includes(h)) extra.push(h); });
    return { mode: 'building', key: ex.zh, pid: point.id, point, ex, parts, bank: shuffle([...parts, ...extra], rnd), say: ex.zh, good: ex.zh };
  }

  // Error Correction: a textbook sentence with ONE error made here - an extra word (remove it) or two neighbouring words swapped (reorder).
  const EXTRA_WORDS = ['不', '也', '都', '很', '没', '的', '了'];
  function errorQ(point, ex, vocab, rnd, pref) {
    const base = buildingQ(point, ex, vocab, () => 0.5); if (!base) return null;
    const parts = base.parts; const isP = (p) => PUNCT.test(p); const content = parts.map((p, i) => i).filter((i) => !isP(parts[i]));
    if (content.length < 2) return null;
    const extra = () => {
      const have = new Set(parts); const w = shuffle(EXTRA_WORDS.filter((x) => !have.has(x)), rnd)[0]; if (!w) return null;
      const spots = [...content.slice(1), content[content.length - 1] + 1]; const pos = shuffle(spots, rnd)[0];
      const wrong = parts.slice(); wrong.splice(pos, 0, w); return { type: 'extra', wrong, bad: [pos], extra: w };
    };
    const swap = () => {
      const js = content.filter((j) => parts[j + 1] !== undefined && !isP(parts[j + 1]) && parts[j] !== parts[j + 1]); const j = shuffle(js, rnd)[0]; if (j == null) return null;
      const wrong = parts.slice(); [wrong[j], wrong[j + 1]] = [wrong[j + 1], wrong[j]]; return { type: 'swap', wrong, bad: [j, j + 1], a: parts[j], b: parts[j + 1] };
    };
    const e = (pref === 'swap' ? swap() || extra() : extra() || swap()); if (!e || e.wrong.join('') === parts.join('')) return null;
    const pat = `${point.pattern}${point.zh}`; const key = vocab.filter((v) => pat.includes(v.hanzi)).sort((a, b) => b.hanzi.length - a.hanzi.length)[0] || null;
    const other = point.examples.find((x) => x.zh !== ex.zh) || ex;
    return { mode: 'error', key: ex.zh, pid: point.id, point, ex, parts, wrong: e.wrong, badIdx: e.bad, errType: e.type, extra: e.extra, a: e.a, b: e.b, rule: key ? { hanzi: key.hanzi, py: key.pinyin, m: key.meaningEn || '' } : null, otherEx: other.zh, say: ex.zh, good: ex.zh };
  }

  // Sentence Translation: textbook sentences that come with a translation (grammar examples + dialogue lines), shown in the learner's language.
  function translateItems(lesson, lang) {
    const items = new Map();
    points(lesson, lang).forEach((p) => p.examples.forEach((ex) => { if (ex.tr && ex.zh.length <= 30) items.set(ex.zh, { zh: ex.zh, py: ex.py, tr: ex.tr, point: p }); }));
    ((lesson && lesson.conversationsList) || []).forEach((c) => (c.lines || []).forEach((l) => {
      const zh = String(l.hanzi || '').trim(); const tr = String(l.en || '').trim();
      if (zh && tr && zh.length <= 30 && !items.has(zh)) items.set(zh, { zh, py: String(l.pinyin || '').trim(), tr, point: null });
    }));
    return [...items.values()];
  }
  function transQ(item, lesson, vocab, rnd, lang) {
    const toks = tokenize(item.zh, vocab); const parts = [];
    toks.forEach((t) => { parts.push(t.t); Array.from(t.after).forEach((c) => parts.push(c)); });
    const pts = points(lesson, lang); let point = item.point;
    if (!point) point = pts.find((p) => parts.some((w) => w.length && (`${p.pattern}${p.zh}`).includes(w) && !PUNCT.test(w))) || pts[0] || null;
    let bank = null;
    if (parts.length >= 2 && parts.length <= 9) {
      const used = new Set(parts); const extra = shuffle(vocab.filter((v) => !used.has(v.hanzi) && !/proper/i.test(v.pos || '') && Array.from(v.hanzi).length <= 3), rnd).slice(0, 2).map((v) => v.hanzi);
      bank = shuffle([...parts, ...extra], rnd);
    }
    const other = point && (point.examples.find((x) => x.zh !== item.zh) || null);
    return { mode: 'translate', key: item.zh, pid: point ? point.id : null, point, zh: item.zh, py: item.py, tr: item.tr, parts, bank, otherEx: other ? other.zh : '', say: item.zh, good: item.zh };
  }

  // Dialogue Completion: a line of the lesson's own dialogues is hidden and must be chosen among 4 lines (the other three come from other places of the lesson's dialogues).
  function dialogueLines(lesson) {
    const out = [];
    ((lesson && lesson.conversationsList) || []).forEach((c, ci) => { const ls = (c.lines || []).filter((l) => l && l.hanzi); ls.forEach((l, k) => out.push({ conv: c, ci, k, line: l, prev: k > 0 ? ls[k - 1] : null })); });
    return out;
  }
  function dialogueQ(item, all, rnd) {
    const ans = item.line; const prompt = item.prev; if (!prompt) return null;
    const pool = all.filter((x) => x.line.hanzi !== ans.hanzi && x.line.hanzi !== prompt.hanzi && Array.from(x.line.hanzi).length >= 2);
    const other = pool.filter((x) => x.ci !== item.ci); const same = pool.filter((x) => x.ci === item.ci);
    const seen = new Set([ans.hanzi]); const decoys = [];
    [...shuffle(other, rnd), ...shuffle(same, rnd)].forEach((x) => { if (decoys.length < 3 && !seen.has(x.line.hanzi)) { seen.add(x.line.hanzi); decoys.push(x.line); } });
    if (decoys.length < 3) return null;
    const opts = shuffle([ans, ...decoys], rnd);
    const speakers = [...new Set((item.conv.lines || []).map((l) => l.speaker).filter(Boolean))];
    return { mode: 'dialogue', key: `${item.conv.id || item.ci}:${item.k}:${ans.hanzi}`, conv: item.conv, prompt, ans, ex: { zh: ans.hanzi, py: ans.pinyin || '', tr: ans.en || '' }, word: ans.hanzi,
      options: opts.map((o) => o.hanzi), optPy: opts.map((o) => o.pinyin || ''), answer: opts.findIndex((o) => o === ans), side: speakers.indexOf(prompt.speaker) % 2, say: ans.hanzi, good: ans.hanzi };
  }

  // ~n questions over all example sentences, again and again with another hidden word / other wrong choices.
  // Same words, another context: sentences / dialogue lines of OTHER places of the textbook that contain a word of this lesson;
  // a word of the sentence is hidden (Grammar Choice: a grammar word; Fill in the Blank: any word), so the learner meets the lesson word with other partners.
  function ctxQs(mode, lesson, ctx, k, rnd) {
    const own = ((lesson && lesson.vocabList) || []).map((v) => v.hanzi).filter(Boolean); const allV = ctx.vocab || [];
    const pt = { id: 'ctx', name: 'Another context', nameEn: 'Another context', nameZh: '其他语境', pattern: '', zh: '', explanation: '', examples: [] };
    const out = []; const used = new Set();
    for (const s of shuffle(ctx.sents || [], rnd)) {
      if (out.length >= k) break;
      if (used.has(s.zh) || !own.some((h) => s.zh.includes(h)) || s.src === 'vocab') continue;
      const q = fillQ(pt, { zh: s.zh, py: s.py, tr: s.tr }, allV, rnd, undefined, mode === 'choice'); if (!q) continue;
      used.add(s.zh); out.push({ ...q, key: `ctx:${s.zh}`, related: `Another context · Lesson ${s.no}` });
    }
    return out;
  }
  function build(mode, lesson, n, rnd, lang, only, ctx) {
    const vocab = ((lesson && lesson.vocabList) || []).filter((v) => v.hanzi);
    if (mode === 'dialogue') {
      const all = dialogueLines(lesson); const items = all.filter((x) => x.prev && Array.from(x.line.hanzi).length <= 24).filter((x) => !only || !only.length || only.includes(`${x.conv.id || x.ci}:${x.k}:${x.line.hanzi}`)); const out = [];
      for (let pass = 0; out.length < n && items.length && pass < 12; pass++) for (const it of shuffle(items, rnd)) { if (out.length >= n) break; const q = dialogueQ(it, all, rnd); if (q) out.push(q); }
      return out;
    }
    if (mode === 'translate') {
      const items = translateItems(lesson, lang).filter((x) => !only || !only.length || only.includes(x.zh)); const out = [];
      for (let pass = 0; out.length < n && items.length && pass < 12; pass++) for (const it of shuffle(items, rnd)) { if (out.length >= n) break; out.push(transQ(it, lesson, vocab, rnd, lang)); }
      return out;
    }
    const sents = []; points(lesson, lang).forEach((p) => p.examples.forEach((ex) => { if (!only || !only.length || only.includes(ex.zh)) sents.push({ p, ex }); }));
    // Too few sentences of the lesson's own grammar points -> add textbook sentences (vocabulary examples, grammar examples, dialogue lines)
    // of this lesson and EARLIER ones that contain the lesson's words, so a set of 20 is not the same 5 sentences again and again.
    if (ctx && ctx.sents && ctx.sents.length && !(only && only.length) && sents.length < n * (mode === 'choice' ? 3 : 1)) {
      const own = vocab.map((v) => v.hanzi); const have = new Set(sents.map((x) => x.ex.zh)); const pt = { id: 'ctx', name: 'Another context', nameEn: 'Another context', nameZh: '其他语境', pattern: '', zh: '', explanation: '', examples: [] };
      for (const x of shuffle(ctx.sents, rnd)) {
        if (sents.length >= n * (mode === 'choice' ? 3 : 1)) break; // Grammar Choice needs a grammar word in the sentence: many sentences don't have one
        if (have.has(x.zh) || (x.no != null && ctx.no != null && x.no > ctx.no) || (mode !== 'choice' && !own.some((h) => x.zh.includes(h)))) continue;
        have.add(x.zh); sents.push({ p: pt, ex: { zh: x.zh, py: x.py, tr: x.tr }, from: x.no !== ctx.no ? x.no : null });
      }
      if (ctx.vocab) ctx.vocab.forEach((v) => { if (v.hanzi && !vocab.some((u) => u.hanzi === v.hanzi)) vocab.push(v); }); // tokenize/decoys with the words learnt so far
    }
    if (!sents.length) return [];
    const qs = []; const last = {}; const times = {}; const cap = mode === 'building' ? 1 : 2; // a sentence comes back at most once (building: never), with another blank / another mistake
    for (let pass = 0; qs.length < n && pass < 40; pass++) {
      const before = qs.length;
      for (const s of shuffle(sents, rnd)) {
        if (qs.length >= n) break;
        if ((times[s.ex.zh] || 0) >= cap) continue;
        const again = times[s.ex.zh] || 0;
        const q = mode === 'choice' ? fillQ(s.p, s.ex, vocab, rnd, last[s.ex.zh], true) : mode === 'building' ? buildingQ(s.p, s.ex, vocab, rnd) : mode === 'error' ? errorQ(s.p, s.ex, vocab, rnd, (qs.length + again) % 2 ? 'swap' : 'extra') : fillQ(s.p, s.ex, vocab, rnd, last[s.ex.zh]);
        if (q && again && (mode === 'fill' || mode === 'choice') && q.word === last[s.ex.zh]) continue; // same blank again = same question
        if (q) { last[s.ex.zh] = q.word; times[s.ex.zh] = again + 1; qs.push(s.from != null ? { ...q, key: `ctx:${s.ex.zh}`, related: `Another context · Lesson ${s.from}` } : q); } else times[s.ex.zh] = cap;
      }
      if (qs.length === before) break;
    }
    return qs;
  }
  // Sentences that can become a question (used for the progress numbers).
  function sentences(lesson, lang, mode) {
    if (mode === 'dialogue') { const all = dialogueLines(lesson); return all.filter((x) => x.prev && Array.from(x.line.hanzi).length <= 24 && dialogueQ(x, all, () => 0.5)).map((x) => ({ key: `${x.conv.id || x.ci}:${x.k}:${x.line.hanzi}`, pid: null })); }
    if (mode === 'translate') return translateItems(lesson, lang).map((x) => ({ key: x.zh, pid: x.point ? x.point.id : null }));
    const vocab = ((lesson && lesson.vocabList) || []).filter((v) => v.hanzi); const out = [];
    points(lesson, lang).forEach((p) => p.examples.forEach((ex) => { if ((mode === 'choice' ? fillQ(p, ex, vocab, () => 0.5, undefined, true) : mode === 'building' ? buildingQ(p, ex, vocab, () => 0.5) : mode === 'error' ? errorQ(p, ex, vocab, () => 0.5, 'extra') : fillQ(p, ex, vocab, () => 0.5))) out.push({ key: ex.zh, pid: p.id }); }));
    return out;
  }

  const api = { points, tokenize, maskPinyin, build, sentences, firstCjk };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GrammarPracticeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
