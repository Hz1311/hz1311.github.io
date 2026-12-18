/* reading-practice-gen.js — questions for Practice › Reading 阅读, built only from the lesson's own sentences and dialogues
 * (grammar examples + dialogue lines + vocabulary). Dialogues are used as the reading passages.
 *  choose   Read & Choose: read a sentence, choose its meaning       match    Sentence Match: Chinese sentences <-> translations
 *  fill     Fill in the Blank (from GrammarPracticeGen)               order    Sentence Order (from GrammarPracticeGen)
 *  passage  Passage Reading: read a dialogue, answer a question        tf       True or False about a passage */
(function (root) {
  'use strict';
  const shuffle = (a, rnd) => { const r = rnd || Math.random; const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const len = (s) => Array.from(String(s || '')).length;

  function content(lesson, lang) {
    const sents = []; const seen = new Set();
    const add = (zh, py, tr) => { zh = String(zh || '').trim(); tr = String(tr || '').trim(); if (len(zh) >= 3 && len(zh) <= 30 && tr && !seen.has(zh)) { seen.add(zh); sents.push({ zh, py: String(py || '').trim(), tr }); } };
    ((lesson && lesson.grammarList) || []).forEach((g) => (g.examples || []).forEach((e) => add(e.zh, e.pinyin, lang === 'VI' ? (e.vi || e.en) : (e.en || e.vi))));
    const passages = [];
    ((lesson && lesson.conversationsList) || []).forEach((c, ci) => {
      const lines = (c.lines || []).filter((l) => l && l.hanzi).map((l) => ({ zh: String(l.hanzi).trim(), py: String(l.pinyin || '').trim(), tr: String(l.en || '').trim(), speaker: String(l.speaker || '').trim() }));
      lines.forEach((l) => add(l.zh, l.py, l.tr));
      if (lines.length >= 2) passages.push({ n: ci + 1, topic: c.topic || '', image: c.image || '', lines: lines.slice(0, 8) });
    });
    return { sents, passages };
  }
  const distinctTr = (list) => { const seen = new Set(); return list.filter((s) => { const k = s.tr.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const cycle = (items, n, make, rnd) => { const out = []; for (let pass = 0; out.length < n && items.length && pass < 3; pass++) for (const it of shuffle(items, rnd)) { if (out.length >= n) break; const q = make(it); if (q) out.push(q); } return out; };

  function chooseQs(c, n, rnd, only) {
    const pool = distinctTr(c.sents); if (pool.length < 4) return [];
    return cycle(pool.filter((s) => !only || !only.length || only.includes(s.zh)), n, (s) => {
      const dec = shuffle(pool.filter((x) => x.zh !== s.zh), rnd).slice(0, 3); const list = shuffle([s, ...dec], rnd);
      return { mode: 'rchoose', rmode: 'choose', key: s.zh, zh: s.zh, py: s.py, options: list.map((x) => ({ text: x.tr })), answer: list.indexOf(s), clip: { h: s.zh, p: s.py, m: s.tr }, title: ['What does the sentence mean?', '句子是什么意思？'] };
    }, rnd);
  }
  // Same word, another context: a sentence / dialogue line of another place of the textbook; choose what the lesson word means there.
  function ctxQs(lesson, sents, k, rnd) {
    const ws = ((lesson && lesson.vocabList) || []).map((v) => ({ h: String(v.hanzi || '').trim(), p: String(v.pinyin || '').trim(), m: String(v.meaningEn || '').split(/[;；]/)[0].trim() })).filter((w) => w.h && w.m);
    const out = []; const used = new Set();
    for (const w of shuffle(ws, rnd)) {
      if (out.length >= k) break;
      const s = shuffle((sents || []).filter((x) => x.zh.includes(w.h) && x.zh.length > w.h.length + 1 && !(x.src === 'vocab' && x.of === w.h) && !used.has(x.zh)), rnd)[0]; if (!s) continue;
      const seen = new Set([w.m.toLowerCase()]); const dec = shuffle(ws, rnd).filter((x) => x.h !== w.h && !seen.has(x.m.toLowerCase()) && seen.add(x.m.toLowerCase())).slice(0, 3); if (dec.length < 3) continue;
      used.add(s.zh); const list = shuffle([w, ...dec], rnd);
      out.push({ mode: 'rchoose', rmode: 'choose', key: `ctx:${s.zh}`, zh: s.zh, py: s.py, options: list.map((x) => ({ text: x.m })), answer: list.indexOf(w), clip: { h: s.zh, p: s.py, m: s.tr },
        title: [`What does ${w.h} (${w.p}) mean in this sentence?`, `这个句子里的「${w.h}」是什么意思？`], related: `Another context · Lesson ${s.no}` });
    }
    return out;
  }
  function matchQs(c, n, rnd, only) {
    const pool = distinctTr(c.sents); if (pool.length < 3) return [];
    const out = []; let deck = [];
    for (let r = 0; r < n; r++) {
      if (deck.length < 3) deck = deck.concat(shuffle(pool.filter((s) => !only || !only.length || only.includes(s.zh)), rnd)); if (deck.length < 3) break;
      const pairs = []; const rest = []; deck.forEach((s) => { if (pairs.length < 3 && !pairs.some((p) => p.zh === s.zh)) pairs.push(s); else rest.push(s); }); deck = rest; if (pairs.length < 3) break;
      out.push({ mode: 'rmatch', rmode: 'match', key: pairs.map((p) => p.zh).join('|'), pairs, right: shuffle(pairs.map((p) => p.tr), rnd), title: ['Match Chinese sentences to their meanings', '句子配对'] });
    }
    return out;
  }
  function passageQs(c, n, rnd, only) {
    const items = []; c.passages.forEach((d) => d.lines.forEach((l, k) => items.push({ d, l, k })));
    const allLines = items.map((x) => x.l.zh); const allSp = [...new Set(items.map((x) => x.l.speaker).filter(Boolean))];
    return cycle(items.filter((x) => !only || !only.length || only.includes(`${x.d.n}:${x.l.zh}`)), n, (x) => {
      const mine = [...new Set(x.d.lines.map((l) => l.speaker).filter(Boolean))]; const who = x.l.speaker && mine.length >= 2 && (rnd || Math.random)() < 0.5; let texts; let answer; let title; let prompt = '';
      if (who) { texts = shuffle([...mine, ...shuffle(allSp.filter((s) => !mine.includes(s)), rnd)].slice(0, 4), rnd); answer = texts.indexOf(x.l.speaker); title = ['Who says this sentence?', '谁说了这句话？']; prompt = x.l.zh; }
      else { const inD = new Set(x.d.lines.map((l) => l.zh)); const dec = shuffle(allLines.filter((h) => !inD.has(h)), rnd).slice(0, 3); if (dec.length < 3) return null; texts = shuffle([x.l.zh, ...dec], rnd); answer = texts.indexOf(x.l.zh); title = ['Which sentence is in the passage?', '短文里有哪句话？']; }
      if (answer < 0) return null;
      return { mode: 'rpassage', rmode: 'passage', key: `${x.d.n}:${x.l.zh}`, passage: x.d, prompt, options: texts.map((t) => ({ text: t })), answer, title, clip: { h: x.l.zh, p: x.l.py, m: x.l.tr } };
    }, rnd);
  }
  function tfQs(c, n, rnd, only) {
    const items = []; c.passages.forEach((d) => d.lines.forEach((l) => items.push({ d, l })));
    return cycle(items.filter((x) => !only || !only.length || only.includes(`${x.d.n}:${x.l.zh}`)), n, (x) => {
      const inD = new Set(x.d.lines.map((l) => l.zh)); const outside = c.sents.filter((s) => !inD.has(s.zh)); const truth = outside.length ? (rnd || Math.random)() < 0.5 : true; const st = truth ? x.l : shuffle(outside, rnd)[0];
      return { mode: 'rtf', rmode: 'tf', key: `${x.d.n}:${x.l.zh}`, passage: x.d, statement: st.zh, stPy: st.py, stTr: st.tr, options: [{ text: 'True · 正确' }, { text: 'False · 错误' }], answer: truth ? 0 : 1, clip: { h: st.zh, p: st.py, m: st.tr },
        title: ['Decide whether the statement is true', '判断下面的句子是否正确'], why: truth ? 'This sentence is in the passage.' : 'This sentence is not in the passage.' };
    }, rnd);
  }

  // HSK 1 bank (hsk1-bank.js): original questions for HSK 1 lessons. qa = question -> answer, fillw = choose the word, numtime = numbers / dates / time.
  const BANK = { qa: 'qa', fillw: 'fill', numtime: 'num', gramw: 'gram', orderw: 'order' }; const BT = { qa: ['Choose the best answer to the question', '选择合适的回答'], fillw: ['Choose the word to fill in the blank', '选词填空'], numtime: ['Choose the correct way to say or write it', '选择正确的读法或写法'], gramw: ['Choose the sentence with correct grammar', '选择语法正确的句子'] };
  const bankOf = (lesson) => { const id = String((lesson && lesson.id) || ''); return /^hsk3c1\b/i.test(id) ? root.Hsk1Bank : /^hsk3c2\b/i.test(id) ? root.Hsk2Bank : /^hsk3c3\b/i.test(id) ? root.Hsk3Bank : null; };
  function bankQs(mode, lesson, n, rnd, only, lang) {
    const B = bankOf(lesson); if (!B) return [];
    const vi = lang === 'VI';
    const items = B[BANK[mode]].map((b, i) => ({ b, key: `bank:${mode}:${i}` })).filter((x) => !only || !only.length || only.includes(x.key));
    if (mode === 'orderw') return shuffle(items, rnd).slice(0, n).map(({ b, key }) => ({ mode: 'building', rmode: 'orderw', key, ex: { zh: b.zh, py: b.py, tr: vi ? b.vi : b.en }, parts: b.parts, bank: shuffle(b.parts.slice(), rnd), say: b.zh, good: b.zh }));
    return shuffle(items, rnd).slice(0, n).map(({ b, key }) => ({ mode: 'rchoose', rmode: mode, key, zh: b.zh, py: b.py, options: b.opts.map((o) => ({ text: o.t })), answer: b.a, clip: { h: b.zh, p: b.opts[b.a].py, m: (mode === 'gramw' && vi ? b.vi : b.e) }, title: BT[mode] }));
  }
  const MIN = { choose: 4, match: 3, fill: 1, order: 1, passage: 1, tf: 1, qa: 1, fillw: 1, numtime: 1, gramw: 1, orderw: 1 };
  function count(mode, lesson, lang) {
    if (BANK[mode]) { const B = bankOf(lesson); return B ? B[BANK[mode]].length : 0; }
    const c = content(lesson, lang); const GG = root.GrammarPracticeGen;
    if (mode === 'choose') return distinctTr(c.sents).length >= 4 ? c.sents.length : 0; if (mode === 'match') return distinctTr(c.sents).length >= 3 ? c.sents.length : 0;
    if (mode === 'fill') return GG ? GG.sentences(lesson, lang, 'fill').length : 0; if (mode === 'order') return GG ? GG.sentences(lesson, lang, 'building').length : 0;
    const lines = c.passages.reduce((a, d) => a + d.lines.length, 0); return mode === 'passage' ? lines : mode === 'tf' ? lines : 0;
  }
  function build(mode, lesson, n, rnd, lang, only, sents) {
    if (BANK[mode]) return bankQs(mode, lesson, n, rnd, only, lang);
    const c = content(lesson, lang); const GG = root.GrammarPracticeGen;
    if (mode === 'choose') {
      const base = chooseQs(c, n, rnd, only); if (!base.length || (only && only.length) || !sents || !sents.length) return base;
      const extra = ctxQs(lesson, sents, 6, rnd).slice(0, Math.max(2, Math.round(base.length * 0.25))); if (!extra.length) return base;
      const out = base.slice(0, Math.max(1, base.length - extra.length)); extra.forEach((q, i) => out.splice(Math.min(out.length, 2 + Math.round(((i + 1) * out.length) / (extra.length + 1))), 0, q)); return out;
    } if (mode === 'match') return matchQs(c, n, rnd, only); if (mode === 'passage') return passageQs(c, n, rnd, only); if (mode === 'tf') return tfQs(c, n, rnd, only);
    if ((mode === 'fill' || mode === 'order') && GG) return GG.build(mode === 'fill' ? 'fill' : 'building', lesson, n, rnd, lang, only, sents && sents.length ? { sents, vocab: sents.vocab, no: sents.no } : null).map((q) => ({ ...q, rmode: mode }));
    return [];
  }
  const api = { content, build, count, MIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ReadingPracticeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
