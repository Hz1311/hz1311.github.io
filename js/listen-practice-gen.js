/* listen-practice-gen.js — questions for Practice › Listening 听力, built from the lesson's own words and sentences
 * (lesson.vocabList, lesson.grammarList examples, lesson.conversationsList lines). Audio is the browser's Chinese voice (App.playAudio).
 *  choose  Listen & Choose 听音选择: hear a word or a sentence, choose the right written word / sentence / meaning among 4. */
(function (root) {
  'use strict';
  const shuffle = (a, rnd) => { const r = rnd || Math.random; const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const short = (m) => String(m || '').split(/[;；]/)[0].trim();

  // Everything of the lesson that can be listened to: words, sentences, dialogues.
  function clips(lesson, lang) {
    const words = []; const seenW = new Set();
    ((lesson && lesson.vocabList) || []).forEach((w) => { const h = String(w.hanzi || '').trim(); const m = short(w.meaningEn); if (h && m && !seenW.has(h)) { seenW.add(h); words.push({ h, p: String(w.pinyin || '').trim(), m }); } });
    const sents = []; const seenS = new Set();
    const add = (zh, py, tr) => { zh = String(zh || '').trim(); if (Array.from(zh).length >= 3 && Array.from(zh).length <= 28 && !seenS.has(zh)) { seenS.add(zh); sents.push({ zh, py: String(py || '').trim(), tr: String(tr || '').trim() }); } };
    ((lesson && lesson.grammarList) || []).forEach((g) => (g.examples || []).forEach((e) => add(e.zh, e.pinyin, lang === 'VI' ? (e.vi || e.en) : (e.en || e.vi))));
    const dialogues = [];
    ((lesson && lesson.conversationsList) || []).forEach((c, ci) => {
      const ls = (c.lines || []).filter((l) => l && l.hanzi); ls.forEach((l) => add(l.hanzi, l.pinyin, l.en));
      if (ls.length) dialogues.push({ n: ci + 1, topic: c.topic || '', image: c.image || '', lines: ls, text: ls.map((l) => l.hanzi).join(' ') });
    });
    return { words, sents, dialogues };
  }

  const opt = (text, sub) => ({ text, sub: sub || '' });

  // kind: w2h word -> written word, w2m word -> meaning, s2h sentence -> written sentence, s2m sentence -> translation.
  function mkWord(kind, w, pool, rnd) {
    const decoys = []; const seen = new Set([kind === 'w2h' ? w.h : w.m.toLowerCase()]);
    // a wrong choice that sounds exactly like the word (same pinyin) could not be told apart by listening, so it is left out
    shuffle(pool, rnd).forEach((x) => { const k = kind === 'w2h' ? x.h : x.m.toLowerCase(); if (decoys.length < 3 && !seen.has(k) && !(kind === 'w2h' && x.p && x.p === w.p)) { seen.add(k); decoys.push(x); } });
    if (decoys.length < 3) return null;
    const list = shuffle([w, ...decoys], rnd);
    const options = kind === 'w2h' ? list.map((x) => opt(x.h, x.p)) : list.map((x) => opt(x.m, ''));
    return { mode: 'lchoice', kind, key: w.h, say: w.h, options, answer: list.indexOf(w), clip: { type: 'word', h: w.h, p: w.p, m: w.m },
      title: kind === 'w2h' ? ['Listen and choose the correct word', '听音选词'] : ['Listen and choose the correct meaning', '听音选义'], good: `${w.h} (${w.p}) = ${w.m}` };
  }
  function mkSent(kind, s, pool, rnd) {
    const decoys = []; const seen = new Set([kind === 's2h' ? s.zh : s.tr.toLowerCase()]);
    shuffle(pool, rnd).forEach((x) => { const k = kind === 's2h' ? x.zh : x.tr.toLowerCase(); if (k && decoys.length < 3 && !seen.has(k)) { seen.add(k); decoys.push(x); } });
    if (decoys.length < 3) return null;
    const list = shuffle([s, ...decoys], rnd);
    const options = kind === 's2h' ? list.map((x) => opt(x.zh, x.py)) : list.map((x) => opt(x.tr, ''));
    return { mode: 'lchoice', kind, key: s.zh, say: s.zh, options, answer: list.indexOf(s), clip: { type: 'sentence', h: s.zh, p: s.py, m: s.tr },
      title: kind === 's2h' ? ['Listen and choose the correct sentence', '听音选句'] : ['Listen and choose the correct meaning', '听音选义'], good: `${s.zh}${s.tr ? ` = ${s.tr}` : ''}` };
  }

  // ---- Tone Recognition: hear one syllable (a one-character word), choose its tone (the four forms of the same syllable) ----
  const TM = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
  function sylTone(py) {
    py = String(py || '').trim(); if (!/^[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]{1,7}$/.test(py)) return null;
    let base = ''; let tone = 0;
    for (const ch of py.toLowerCase()) { let hit = false; for (const v in TM) { const t = TM[v].indexOf(ch); if (t >= 0) { base += v; tone = t + 1; hit = true; break; } } if (!hit) base += ch; }
    return tone ? { base, tone } : null;
  }
  function addTone(base, t) {
    let i = base.indexOf('a'); if (i < 0) i = base.indexOf('e'); if (i < 0 && base.includes('ou')) i = base.indexOf('o');
    if (i < 0) { for (let k = base.length - 1; k >= 0; k--) if ('aeiouü'.includes(base[k])) { i = k; break; } }
    if (i < 0) return base; const v = base[i]; return base.slice(0, i) + TM[v][t - 1] + base.slice(i + 1);
  }
  const ORD = ['1st Tone · 第一声', '2nd Tone · 第二声', '3rd Tone · 第三声', '4th Tone · 第四声'];
  const isHan1 = (h) => /^[㐀-鿿]$/.test(h);
  const tonePool = (c) => c.words.filter((w) => isHan1(w.h) && sylTone(w.p));
  const cycle = (items, n, make, rnd) => { const out = []; for (let pass = 0; out.length < n && items.length && pass < 3; pass++) for (const it of shuffle(items, rnd)) { if (out.length >= n) break; const q = make(it); if (q) out.push(q); } return out; };
  function toneQs(c, n, rnd, only) {
    return cycle(tonePool(c).filter((w) => !only || !only.length || only.includes(w.h)), n, (w) => {
      const st = sylTone(w.p); return { mode: 'ltone', lmode: 'tone', kind: 'tone', key: w.h, say: w.h, answer: st.tone - 1, options: [1, 2, 3, 4].map((t) => ({ text: addTone(st.base, t), sub: ORD[t - 1] })),
        clip: { type: 'word', h: w.h, p: w.p, m: w.m }, title: ['Which tone do you hear?', '听辨声调'] };
    }, rnd);
  }
  // ---- Listen & Type: hear a word or short sentence, type it (character chips help) ----
  const typeItems = (c) => [...c.words.filter((w) => Array.from(w.h).length <= 4 && /^[㐀-鿿]+$/.test(w.h)).map((w) => ({ zh: w.h, py: w.p, m: w.m })), ...c.sents.filter((s) => Array.from(s.zh).length <= 8).map((s) => ({ zh: s.zh, py: s.py, m: s.tr }))];
  function typeQs(c, n, rnd, only) {
    const items = typeItems(c).filter((x) => !only || !only.length || only.includes(x.zh)); const all = typeItems(c);
    return cycle(items, n, (x) => {
      const own = Array.from(new Set(Array.from(x.zh).filter((ch) => /[㐀-鿿]/.test(ch))));
      const decoy = shuffle(Array.from(new Set(all.flatMap((y) => Array.from(y.zh)).filter((ch) => /[㐀-鿿]/.test(ch) && !own.includes(ch)))), rnd).slice(0, Math.max(2, 7 - own.length));
      return { mode: 'ltype', lmode: 'type', kind: 'type', key: x.zh, say: x.zh, zh: x.zh, bank: shuffle([...own, ...decoy], rnd), clip: { type: 'sentence', h: x.zh, p: x.py, m: x.m }, title: ['Listen and type what you hear', '听音输入'] };
    }, rnd);
  }
  // ---- True or False: the statement on screen is either the sentence you hear or a different one ----
  function tfQs(c, n, rnd, only) {
    const pool = c.sents.filter((s) => s.tr); if (pool.length < 2) return [];
    return cycle(pool.filter((s) => !only || !only.length || only.includes(s.zh)), n, (s) => {
      const truth = (rnd || Math.random)() < 0.5; const other = shuffle(pool.filter((x) => x.zh !== s.zh), rnd)[0]; const st = truth ? s : other;
      return { mode: 'ltf', lmode: 'tf', kind: 'tf', key: s.zh, say: s.zh, statement: st.zh, stTr: st.tr, stPy: st.py, options: [{ text: 'True · 正确' }, { text: 'False · 错误' }], answer: truth ? 0 : 1,
        clip: { type: 'sentence', h: s.zh, p: s.py, m: s.tr }, title: ['Listen and decide if the statement is true', '听音判断'] };
    }, rnd);
  }
  // ---- Dialogue Listening: hear a whole dialogue, then "who says this?" or "which sentence is in it?" ----
  function dlgQs(c, n, rnd, only) {
    const items = []; c.dialogues.forEach((d) => d.lines.forEach((l, k) => items.push({ d, l, k })));
    const allLines = items.map((x) => x.l.hanzi); const allSp = [...new Set(items.map((x) => String(x.l.speaker || '').trim()).filter(Boolean))];
    return cycle(items.filter((x) => !only || !only.length || only.includes(`${x.d.n}:${x.l.hanzi}`)), n, (x) => {
      const sp = String(x.l.speaker || '').trim(); const mine = [...new Set(x.d.lines.map((l) => String(l.speaker || '').trim()).filter(Boolean))];
      const who = sp && mine.length >= 2 && (rnd || Math.random)() < 0.5; let texts; let answer; let title; let prompt;
      if (who) { texts = [...mine, ...shuffle(allSp.filter((s) => !mine.includes(s)), rnd)].slice(0, 4); texts = shuffle(texts, rnd); answer = texts.indexOf(sp); title = ['Who says this sentence?', '谁说了这句话？']; prompt = x.l.hanzi; }
      else {
        const inD = new Set(x.d.lines.map((l) => l.hanzi)); const dec = shuffle(allLines.filter((h) => !inD.has(h)), rnd).slice(0, 3); if (dec.length < 3) return null;
        texts = shuffle([x.l.hanzi, ...dec], rnd); answer = texts.indexOf(x.l.hanzi); title = ['Which sentence is in the dialogue?', '对话里有哪句话？']; prompt = '';
      }
      if (answer < 0) return null;
      return { mode: 'ldlg', lmode: 'dialogue', kind: 'dlg', key: `${x.d.n}:${x.l.hanzi}`, say: x.d.text, options: texts.map((t) => ({ text: t })), answer, dlg: { n: x.d.n, topic: x.d.topic, image: x.d.image, total: c.dialogues.length }, prompt, title,
        clip: { type: 'sentence', h: x.l.hanzi, p: x.l.pinyin || '', m: x.l.en || '' } };
    }, rnd);
  }
  // HSK 1 bank (hsk1-bank.js): hear a question, choose the reply.
  const bankOf = (lesson) => { const id = String((lesson && lesson.id) || ''); return /^hsk3c1\b/i.test(id) ? root.Hsk1Bank : /^hsk3c2\b/i.test(id) ? root.Hsk2Bank : /^hsk3c3\b/i.test(id) ? root.Hsk3Bank : null; };
  function replyQs(lesson, n, rnd, only) {
    const B = bankOf(lesson); if (!B) return [];
    return shuffle(B.listen.map((b, i) => ({ b, key: `bank:reply:${i}` })).filter((x) => !only || !only.length || only.includes(x.key)), rnd).slice(0, n).map(({ b, key }) => ({
      mode: 'lchoice', kind: 'reply', key, say: b.say, options: b.opts.map((o) => opt(o.t, o.py)), answer: b.a, clip: { type: 'sentence', h: b.say, p: '', m: b.e }, title: ['Listen to the question and choose the reply', '听问句，选择合适的回答'] }));
  }
  const MIN = { choose: 4, match: 4, tone: 2, type: 1, tf: 2, dialogue: 1, reply: 1 };
  function count(mode, lesson, lang) {
    if (mode === 'reply') { const B = bankOf(lesson); return B ? B.listen.length : 0; }
    const c = clips(lesson, lang);
    if (mode === 'choose') return keys(lesson, lang).length; if (mode === 'match') return c.words.length; if (mode === 'tone') return tonePool(c).length; if (mode === 'type') return typeItems(c).length;
    if (mode === 'tf') return c.sents.filter((s) => s.tr).length; if (mode === 'dialogue') return c.dialogues.reduce((a, d) => a + d.lines.length, 0); return 0;
  }

  // Listen & Match: one round = 4 words; each audio must be matched with its written word.
  function matchRounds(c, n, rnd, only) {
    const out = []; const used = new Set(); const want = (h) => !only || !only.length || only.includes(h);
    for (let r = 0; r < n; r++) {
      let pool = shuffle(c.words.filter((w) => !used.has(w.h) && want(w.h)), rnd); if (pool.length < 4) { used.clear(); pool = shuffle(c.words.filter((w) => want(w.h)), rnd); }
      const pairs = []; const seenP = new Set();
      pool.forEach((w) => { if (pairs.length < 4 && !seenP.has(w.p)) { seenP.add(w.p); pairs.push(w); } });
      if (pairs.length < 3) break;
      pairs.forEach((w) => used.add(w.h));
      out.push({ mode: 'lmatch', kind: 'match', key: pairs.map((w) => w.h).join('|'), pairs, right: shuffle(pairs.map((w) => w.h), rnd), title: ['Listen and match each audio with its word', '听音配对'], say: pairs[0].h });
    }
    return out;
  }

  // Same word, another context: hear a sentence / dialogue line from ANOTHER place of the textbook, choose the lesson word it contains.
  function ctxChoose(words, sents, k, rnd) {
    const out = []; const used = new Set();
    for (const w of shuffle(words, rnd)) {
      if (out.length >= k) break;
      const s = shuffle((sents || []).filter((x) => x.zh.includes(w.h) && x.zh.length > w.h.length + 1 && !(x.src === 'vocab' && x.of === w.h) && !used.has(x.zh)), rnd)[0]; if (!s) continue;
      const decoys = shuffle(words.filter((x) => x.h !== w.h && !s.zh.includes(x.h) && x.p !== w.p), rnd).slice(0, 3); if (decoys.length < 3) continue;
      used.add(s.zh); const list = shuffle([w, ...decoys], rnd);
      out.push({ mode: 'lchoice', kind: 'ctx', key: `ctx:${s.zh}`, say: s.zh, options: list.map((x) => opt(x.h, x.p)), answer: list.indexOf(w), clip: { type: 'sentence', h: s.zh, p: s.py, m: s.tr },
        title: ['Listen and choose the word you hear in the sentence', '听句子，选出句中的词'], good: `${s.zh}${s.tr ? ` = ${s.tr}` : ''} — ${w.h} (${w.p}) ${w.m}`, related: `Another context · Lesson ${s.no}` });
    }
    return out;
  }
  const withCtx = (out, extra, n) => {
    if (!extra.length) return out; const k = Math.min(extra.length, Math.max(2, Math.round(out.length * 0.25)));
    const base = out.slice(0, Math.max(1, out.length - k)); extra.slice(0, k).forEach((q, i) => base.splice(Math.min(base.length, 2 + Math.round(((i + 1) * base.length) / (k + 1))), 0, q)); return base;
  };

  // ~n questions, every clip at most once while there are enough clips. mode 'match' = Listen & Match rounds.
  function build(lesson, n, rnd, lang, only, mode, ctxSents) {
    if (mode === 'reply') return replyQs(lesson, n, rnd, only);
    const c = clips(lesson, lang); const out = []; const used = new Set();
    if (mode === 'match') return c.words.length >= 4 ? matchRounds(c, n, rnd, only) : [];
    if (mode === 'tone') return toneQs(c, n, rnd, only);
    if (mode === 'type') return typeQs(c, n, rnd, only);
    if (mode === 'tf') return tfQs(c, n, rnd, only);
    if (mode === 'dialogue') return dlgQs(c, n, rnd, only);
    const want = (k) => !only || !only.length || only.includes(k);
    const kinds = ['w2h', 's2h', 'w2m', 's2m']; let ki = 0; let guard = 0;
    const words = shuffle(c.words, rnd); const sents = shuffle(c.sents, rnd); const sentsTr = sents.filter((s) => s.tr);
    const wi = { w2h: 0, w2m: 0 }; const si = { s2h: 0, s2m: 0 };
    while (out.length < n && guard++ < n * 12) {
      const kind = kinds[ki++ % kinds.length]; let q = null;
      if (kind === 'w2h' || kind === 'w2m') {
        while (wi[kind] < words.length && (used.has(words[wi[kind]].h) || !want(words[wi[kind]].h))) wi[kind]++;
        const w = words[wi[kind]]; if (w) { wi[kind]++; q = mkWord(kind, w, words.filter((x) => x.h !== w.h), rnd); }
      } else {
        const list = kind === 's2m' ? sentsTr : sents;
        while (si[kind] < list.length && (used.has(list[si[kind]].zh) || !want(list[si[kind]].zh))) si[kind]++;
        const s = list[si[kind]]; if (s) { si[kind]++; q = mkSent(kind, s, kind === 's2m' ? sentsTr.filter((x) => x.zh !== s.zh) : sents.filter((x) => x.zh !== s.zh), rnd); }
      }
      if (q) { used.add(q.key); out.push(q); }
      if (!q && ki > kinds.length * 4 && out.length === 0) break;
    }
    return (!only || !only.length) && ctxSents && ctxSents.length && c.words.length >= 4 ? withCtx(out, ctxChoose(c.words, ctxSents, 6, rnd), n) : out;
  }
  // Clips that can become a question (for the progress numbers).
  function keys(lesson, lang) {
    const c = clips(lesson, lang); const k = [];
    if (c.words.length >= 4) c.words.forEach((w) => k.push(w.h));
    if (c.sents.length >= 4) c.sents.forEach((s) => k.push(s.zh));
    return k;
  }

  const api = { clips, build, keys, count, MIN, sylTone, addTone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ListenPracticeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
