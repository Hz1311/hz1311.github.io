/* vocab-practice-gen.js — builds Vocabulary practice questions from ONE lesson's own vocabList (nothing invented).
 * Modes: meaning (Meaning Choice), match (Word Match), listen (Listen & Identify), build (Sentence Building), insights (Character Insights),
 * write (Write the Word), context (word in context: not shown in the UI). The old 'fill' (Fill in the Word) generator is kept but no longer offered.
 * There is no Image Match mode: it was dropped on purpose (the app has no vocabulary pictures).
 * Character Insights uses /data/hanzi-analysis.json (Make Me a Hanzi) — app data, not textbook content. */
(function (root) {
  'use strict';
  const HAN = /[㐀-鿿豈-﫿]/;
  const isHan = (c) => HAN.test(c);
  const shortMeaning = (w) => String(w.meaningEn || '').split(/[;；]/)[0].trim();
  const MODES = ['meaning', 'match', 'listen', 'build', 'insights'];

  const shuffle = (a, rnd) => {
    const r = rnd || Math.random; const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
    return x;
  };

  // Usable words: have hanzi + pinyin + an English meaning; de-duplicated by hanzi.
  function words(lesson) {
    const seen = new Set();
    return ((lesson && lesson.vocabList) || []).map((w) => ({
      h: String(w.hanzi || '').trim(), p: String(w.pinyin || '').trim(), m: shortMeaning(w),
    })).filter((w) => w.h && w.p && w.m && !seen.has(w.h) && seen.add(w.h));
  }

  function distinctMeanings(correct, pool, n, rnd) {
    const out = []; const used = new Set([correct.m.toLowerCase()]);
    for (const w of shuffle(pool, rnd)) {
      if (w.h === correct.h || used.has(w.m.toLowerCase())) continue;
      used.add(w.m.toLowerCase()); out.push(w.m);
      if (out.length >= n) break;
    }
    return out;
  }

  // ---- Counting lessons: extra numbers built from the counting rule (tens + 十 + ones), e.g. 22 = 二十二, 45 = 四十五, 99 = 九十九.
  // These are APP-GENERATED (not textbook entries) and are flagged `synth`; their "meaning" is the Arabic numeral, so it is language-neutral.
  const DIG = '一二三四五六七八九';
  const DIG_PY = ['yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];
  function zhNum(n) {
    if (n < 10) return DIG[n - 1];
    const t = Math.floor(n / 10); const o = n % 10;
    return (t === 1 ? '' : DIG[t - 1]) + '十' + (o ? DIG[o - 1] : '');
  }
  function pyNum(n) {
    const syl = [];
    if (n < 10) syl.push(DIG_PY[n - 1]);
    else { const t = Math.floor(n / 10); const o = n % 10; if (t > 1) syl.push(DIG_PY[t - 1]); syl.push('shí'); if (o) syl.push(DIG_PY[o - 1]); }
    return syl.reduce((a, s, i) => a + (i && /^[aeoāáǎàēéěèōóǒò]/.test(s) ? "'" : '') + s, '');
  }
  const numWord = (n) => ({ h: zhNum(n), p: pyNum(n), m: String(n), num: n, synth: true });
  function parseNum(h) {
    if (h.length === 1 && DIG.includes(h)) return DIG.indexOf(h) + 1;
    if (h === '十') return 10;
    const m = /^([一二三四五六七八九])?十([一二三四五六七八九])?$/.exec(h);
    return m ? (m[1] ? DIG.indexOf(m[1]) + 1 : 1) * 10 + (m[2] ? DIG.indexOf(m[2]) + 1 : 0) : null;
  }
  const isNumeric = (ws) => ws.length >= 5 && ws.filter((w) => parseNum(w.h) != null).length >= 0.7 * ws.length;
  // The numbers 21-99 the lesson does not contain (only for counting lessons).
  function extras(ws) {
    if (!isNumeric(ws)) return [];
    const have = new Set(ws.map((w) => parseNum(w.h)));
    const out = []; for (let n = 21; n <= 99; n++) if (!have.has(n)) out.push(numWord(n));
    return out;
  }
  // Plausible wrong numbers: neighbours, same tens, same ones, swapped digits.
  function nearWords(n, rnd) {
    const t = Math.floor(n / 10); const o = n % 10;
    const c = [n + 1, n - 1, n + 10, n - 10, t * 10 + ((o + 3) % 10), ((t + 1) % 10) * 10 + o, o * 10 + t, n + 2, n - 2, n + 5, n - 5];
    const uniq = [...new Set(c)].filter((x) => x >= 1 && x <= 99 && x !== n);
    for (let k = 1; uniq.length < 6 && k < 99; k++) if (k !== n && !uniq.includes(k)) uniq.push(k);
    return shuffle(uniq, rnd).map(numWord);
  }
  // Wrong choices for subject `w`: counted numbers get near numbers, normal words get the other (non-generated) lesson words.
  const wrongFor = (w, ws, rnd, pred) => (w.synth ? nearWords(w.num, rnd).filter(pred) : shuffle(ws.filter((x) => !x.synth && x.h !== w.h && pred(x)), rnd)).slice(0, 3);

  const sense = (w) => `${w.h} (${w.p}) means ${w.m}.`;

  // Meaning Choice in four directions (the meaning text is the learner's language: English or Vietnamese, supplied by the server):
  //   zh2m  Chinese word  -> choose the meaning        m2zh  meaning -> choose the Chinese word
  //   py2zh pinyin        -> choose the Chinese word   zh2py Chinese word -> choose the pinyin
  const MEANING_DIRS = ['zh2m', 'm2zh', 'zh2m', 'py2zh', 'm2zh', 'zh2py'];
  const LISTEN_DIRS = ['l2zh', 'l2m'];

  function meaning(w, ws, rnd, dir) {
    const others = (pred) => wrongFor(w, ws, rnd, pred);
    if (dir === 'm2zh' || dir === 'py2zh') {
      const pool = others((x) => (dir === 'm2zh' ? x.m.toLowerCase() !== w.m.toLowerCase() : x.p !== w.p));
      if (pool.length >= 1) {
        const opts = shuffle([w, ...pool], rnd);
        return { mode: 'meaning', dir, word: w, options: opts.map((o) => o.h), sub: opts.map((o) => o.p), optType: 'zh', answer: opts.findIndex((o) => o.h === w.h),
          title: dir === 'm2zh' ? ['Choose the matching word', '选择对应的词'] : ['Which word has this pinyin?', '哪个词的拼音是这个？'], say: w.h, good: sense(w), bad: sense(w) };
      }
    }
    if (dir === 'zh2py') {
      const seen = new Set([w.p]); const pool = others((x) => !seen.has(x.p) && seen.add(x.p));
      if (pool.length >= 1) {
        const options = shuffle([w.p, ...pool.map((x) => x.p)], rnd);
        return { mode: 'meaning', dir, word: w, options, optType: 'text', answer: options.indexOf(w.p), title: ['Choose the correct pinyin', '选择正确的拼音'], say: w.h, good: sense(w), bad: sense(w) };
      }
    }
    const options = shuffle([w.m, ...(w.synth ? others(() => true).map((x) => x.m) : distinctMeanings(w, ws, 3, rnd))], rnd);
    return { mode: 'meaning', dir: 'zh2m', word: w, options, optType: 'text', answer: options.indexOf(w.m), title: ['Choose the correct meaning', '选择正确词义'], say: w.h, good: sense(w), bad: sense(w) };
  }


  // ---- Related words: other words of the same HSK level (other lessons) that share a character with the lesson word.
  // `corpus` = [{ h, p, m }] from the app vocabulary; nothing is invented, the learner just meets more of the textbook words.
  const REL_KINDS = ['shared', 'rmean', 'rzh'];
  const CTX_KINDS = ['cloze', 'pair', 'sense'];
  function relatedTo(w, corpus) {
    const cs = Array.from(w.h).filter(isHan);
    return corpus.filter((x) => x.h !== w.h && x.h.length >= 1 && cs.some((c) => x.h.includes(c)));
  }
  // The same word in another context: a sentence / dialogue line of ANOTHER place of the textbook that contains it.
  //   cloze: the word is hidden, choose it   pair: a word next to it is hidden, choose the partner that goes with it
  function ctxQ(w, ws, corpus, sents, rnd, kind) {
    const mine = shuffle(sents.filter((s) => s.src !== 'dialogue' && s.zh.includes(w.h) && !(s.src === 'vocab' && s.of === w.h) && Array.from(s.zh).length > Array.from(w.h).length + 1), rnd); if (!mine.length) return null;
    const pool = corpus.concat(ws).filter((x) => x.h && x.h !== w.h);
    const finish = (s, target, text, ask) => {
      const decoys = []; const used = new Set([target.h, w.h]);
      for (const x of shuffle(pool, rnd)) { if (used.has(x.h) || s.zh.includes(x.h) || x.m.toLowerCase() === target.m.toLowerCase()) continue; used.add(x.h); decoys.push(x); if (decoys.length >= 3) break; }
      if (decoys.length < 2) return null;
      const opts = shuffle([target, ...decoys], rnd);
      const where = s.src === 'dialogue' ? 'dialogue' : 'sentence';
      return { mode: 'meaning', dir: 'rel', rel: true, ctx: true, word: w, core: text, small: true, sent: true, note: `${s.tr || ''}${s.tr ? ' · ' : ''}${where} · Lesson ${s.no}`, py: s.py, options: opts.map((o) => o.h), sub: opts.map((o) => o.p), optType: 'zh',
        answer: opts.findIndex((o) => o.h === target.h), say: s.zh, ask, title: ['Word in context', '语境中的词'],
        good: `${s.zh} (${s.py}) — ${s.tr}`, bad: `${s.zh} (${s.py}) — ${s.tr}` };
    };
    if (kind === 'sense') { // a sentence containing the word: choose its correct translation (textbook sentence, other translations as decoys)
      const s = mine.find((x) => x.tr); if (!s) return null;
      const wrong = shuffle(sents.filter((x) => x.src !== 'dialogue' && x.tr && x.zh !== s.zh && x.tr !== s.tr), rnd).slice(0, 3).map((x) => x.tr); if (wrong.length < 2) return null;
      const options = shuffle([s.tr, ...wrong], rnd);
      return { mode: 'meaning', dir: 'rel', rel: true, ctx: true, word: w, core: s.zh, small: true, sent: true, py: s.py, note: `${w.h} (${w.m}) · ${s.src === 'dialogue' ? 'dialogue' : 'sentence'} · Lesson ${s.no}`,
        options, optType: 'text', answer: options.indexOf(s.tr), say: s.zh, ask: [`What does this sentence mean? (${w.h})`, `这句话是什么意思？（${w.h}）`], title: ['Word in context', '语境中的词'],
        good: `${s.zh} (${s.py}) — ${s.tr}`, bad: `${s.zh} (${s.py}) — ${s.tr}` };
    }
    if (kind === 'pair') {
      for (const s of mine) for (const v of pool) {
        if (!v.h || v.h.length > 3) continue;
        if (s.zh.includes(w.h + v.h)) return finish(s, v, s.zh.replace(w.h + v.h, w.h + '＿＿'), [`Which word goes with ${w.h} here?`, `这里哪个词和「${w.h}」搭配？`]);
        if (s.zh.includes(v.h + w.h)) return finish(s, v, s.zh.replace(v.h + w.h, '＿＿' + w.h), [`Which word goes with ${w.h} here?`, `这里哪个词和「${w.h}」搭配？`]);
      }
      return null;
    }
    const s = mine[0]; return finish(s, w, s.zh.replace(w.h, '＿＿'), ['Which word completes this sentence?', '哪个词能补全这个句子？']);
  }
  function related(w, ws, corpus, rnd, kind) {
    const own = new Set(ws.map((x) => x.h));
    const rel = shuffle(relatedTo(w, corpus), rnd); if (!rel.length) return null;
    const r = rel[0]; const c = Array.from(w.h).find((ch) => isHan(ch) && r.h.includes(ch));
    const note = `Shares ${c} with ${w.h} (${w.m}). 与 ${w.h} 共用「${c}」。`;
    const pool = corpus.filter((x) => x.h !== r.h && x.h !== w.h);
    const wrong = (pred) => shuffle(pool.filter(pred), rnd);
    if (kind === 'shared') { // which word also contains the character?
      const decoys = wrong((x) => !x.h.includes(c)).slice(0, 3); if (decoys.length < 2) return null;
      const opts = shuffle([r, ...decoys], rnd);
      const also = rel.slice(0, 3).map((x) => `${x.h} (${x.m})`).join(', ');
      return { mode: 'meaning', dir: 'rel', rel: true, word: w, core: c, note: `${w.h} (${w.m})`, options: opts.map((o) => o.h), sub: opts.map((o) => o.p), optType: 'zh', answer: opts.findIndex((o) => o.h === r.h), say: w.h,
        ask: ['Which word also contains this character?', '哪个词也含有这个字？'], title: ['Related words', '相关词汇'], good: `${sense(r)} It shares ${c} with ${w.h}. Also: ${also}.`, bad: `${sense(r)} It shares ${c} with ${w.h}.` };
    }
    if (kind === 'rzh') { // meaning -> related word
      const decoys = wrong((x) => x.m.toLowerCase() !== r.m.toLowerCase()).slice(0, 3); if (decoys.length < 2) return null;
      const opts = shuffle([r, ...decoys], rnd);
      return { mode: 'meaning', dir: 'rel', rel: true, word: w, core: r.m, small: true, note, options: opts.map((o) => o.h), sub: opts.map((o) => o.p), optType: 'zh', answer: opts.findIndex((o) => o.h === r.h), say: r.h,
        ask: ['Which related word has this meaning?', '哪个相关词是这个意思？'], title: ['Related words', '相关词汇'], good: sense(r), bad: sense(r) };
    }
    const ms = []; const used = new Set([r.m.toLowerCase()]);
    for (const x of wrong(() => true)) { if (!used.has(x.m.toLowerCase())) { used.add(x.m.toLowerCase()); ms.push(x.m); } if (ms.length >= 3) break; }
    if (ms.length < 2) return null;
    const options = shuffle([r.m, ...ms], rnd);
    return { mode: 'meaning', dir: 'rel', rel: true, word: w, core: r.h, note, options, optType: 'text', answer: options.indexOf(r.m), say: r.h, py: r.p,
      ask: ['What does this related word mean?', '这个相关词是什么意思？'], title: ['Related words', '相关词汇'], good: sense(r), bad: sense(r) };
  }

  function listen(w, ws, rnd, dir) {
    if (dir === 'l2m') {
      const options = shuffle([w.m, ...(w.synth ? wrongFor(w, ws, rnd, () => true).map((x) => x.m) : distinctMeanings(w, ws, 3, rnd))], rnd);
      if (options.length >= 2) return { mode: 'listen', dir, word: w, options, sub: options.map(() => ''), optType: 'text', answer: options.indexOf(w.m), say: w.h,
        title: ['Listen and choose the meaning', '听音选义'], good: sense(w), bad: `You heard ${w.h} (${w.p}), ${w.m}.` };
    }
    const others = wrongFor(w, ws, rnd, () => true);
    const opts = shuffle([w, ...others], rnd);
    return { mode: 'listen', dir: 'l2zh', word: w, options: opts.map((o) => o.h), sub: opts.map((o) => o.p), optType: 'zh', answer: opts.findIndex((o) => o.h === w.h), say: w.h,
      title: ['Listen and choose the correct word', '听音选词'], good: sense(w), bad: `You heard ${w.h} (${w.p}), ${w.m}.` };
  }

  function fill(w, ws, rnd) {
    const chars = Array.from(w.h); if (chars.length < 2 || !chars.every(isHan)) return null;
    const known = new Set(ws.map((x) => x.h));
    const pool = [...new Set(ws.flatMap((x) => Array.from(x.h).filter(isHan)))];
    const blank = Math.floor((rnd || Math.random)() * chars.length);
    const decoys = shuffle(pool.filter((c) => !chars.includes(c) && !known.has(chars.map((d, i) => (i === blank ? c : d)).join(''))), rnd).slice(0, 3);
    if (decoys.length < 1) return null;
    const options = shuffle([chars[blank], ...decoys], rnd);
    return { mode: 'fill', word: w, chars, blank, options, answer: options.indexOf(chars[blank]), say: w.h,
      good: `${chars.join(' + ')} = ${w.h} (${w.m}).`, bad: `${chars.join(' + ')} = ${w.h} (${w.m}).` };
  }

  const dshort = (d) => String(d || '').split(/[;,]/)[0].trim();

  function insights(ch, D, ws, rnd) {
    const e = D[ch];
    if (!e || e.t !== 'pictophonetic' || !e.se || !e.ph || e.se === e.ph || !isHan(e.se) || !isHan(e.ph)) return null;
    const se = D[e.se] || {}; const ph = D[e.ph] || {};
    const inLesson = new Set(ws.flatMap((x) => Array.from(x.h)));
    const related = Object.keys(D).filter((c) => c !== ch && D[c].se === e.se && D[c].t === 'pictophonetic')
      .sort((a, b) => (inLesson.has(b) - inLesson.has(a)) || a.localeCompare(b)).slice(0, 3);
    const asked = (rnd || Math.random)() < 0.5 ? 'meaning' : 'sound';
    const options = shuffle([e.se, e.ph], rnd);
    const target = asked === 'meaning' ? e.se : e.ph;
    return { mode: 'insights', char: ch, py: e.p, def: dshort(e.d), se: e.se, ph: e.ph,
      seDef: dshort(se.d), phPy: ph.p || '', related, asked, options, answer: options.indexOf(target), say: ch,
      good: asked === 'meaning' ? `${e.se} suggests the meaning; ${e.ph} gives a sound clue.` : `${e.ph} gives the sound clue; ${e.se} suggests the meaning.`,
      bad: asked === 'meaning' ? `${e.se} is the meaning part; ${e.ph} is the sound part.` : `${e.ph} is the sound part; ${e.se} is the meaning part.` };
  }

  // One Word Match round = up to 5 pairs (distinct words, distinct meanings).
  function match(ws, rnd, deck) {
    const pool = deck && deck.length >= 3 ? deck : ws;
    const used = new Set(); const pairs = [];
    for (const w of pool) { if (pairs.length >= 5) break; if (!used.has(w.m.toLowerCase())) { used.add(w.m.toLowerCase()); pairs.push(w); } }
    if (pairs.length < 3) return null;
    return { mode: 'match', pairs, right: shuffle(pairs.map((w) => w.m), rnd) };
  }

  // Rounds that walk through the shuffled word list again and again so every word is covered about `items / words` times.
  function matchRounds(ws, items, rnd, extra) {
    const rounds = Math.max(1, Math.ceil(items / 5)); const out = [];
    let deck = [];
    for (let r = 0; r < rounds; r++) {
      if (extra && extra.length >= 5 && r % 2 === 1) { const e = shuffle(extra, rnd).slice(0, 5); const q = match(ws, rnd, e); if (q) out.push(q); continue; }
      if (deck.length < 5) deck = deck.concat(shuffle(ws, rnd));
      const pick = []; const seenH = new Set(); const rest = [];
      deck.forEach((w) => { if (pick.length < 5 && !seenH.has(w.h)) { seenH.add(w.h); pick.push(w); } else rest.push(w); });
      deck = rest;
      const q = match(ws, rnd, pick); if (q) out.push(q);
    }
    return out;
  }

  // ---------- Write the Word: type (or handwrite) a word from its English meaning ----------
  // Accepted answers. A hanzi such as 冬(天) / 下面（下） / 不但……而且…… also accepts the short form and ignores dots and brackets.
  const HANS = /[㐀-鿿]/g;
  const onlyHan = (s) => (String(s || '').match(HANS) || []).join('');
  function variantsOf(str) {
    const out = new Set();
    String(str || '').split('/').forEach((part) => {
      const m = /^(.*?)[(（]([^)）]*)[)）](.*)$/.exec(part);
      if (m) { out.add(m[1] + m[3]); out.add(m[1] + m[2] + m[3]); out.add(m[2]); } else out.add(part);
    });
    return [...out];
  }
  const hanVariants = (h) => variantsOf(h).map(onlyHan).filter(Boolean);
  // Pinyin: letters only, no tones, ü/v = u, no spaces, apostrophes, digits or brackets
  const normPy = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '').replace(/v/g, 'u');
  const pyVariants = (p) => variantsOf(p).map(normPy).filter(Boolean);
  const checkWriteHanzi = (input, w) => { const x = onlyHan(input); return !!x && hanVariants(w.h).includes(x); };
  const checkWritePinyin = (input, w) => { const x = normPy(input); return !!x && pyVariants(w.p).includes(x); };
  // The hanzi shown as the "right" tile in the pinyin → characters step (parentheses kept out of the way).
  const writeLabel = (w) => String(w.h).replace(/[(（][^)）]*[)）]/g, '').replace(/[…·.~～]/g, '') || w.h;

  function writeQ(w, ws, rnd, rc) {
    const len = Array.from(writeLabel(w)).length; const label = writeLabel(w);
    const seen = new Set([label]); const wrong = [];
    const take = (pool, strict) => { for (const x of shuffle(pool, rnd)) { const l = writeLabel(x); if (wrong.length >= 3) break; if (seen.has(l) || !onlyHan(l)) continue; if (strict && Array.from(l).length !== len) continue; seen.add(l); wrong.push(l); } };
    take(ws, true); take(rc || [], true); take(ws, false); take(rc || [], false);
    const options = shuffle([label, ...wrong], rnd);
    return { mode: 'write', word: w, say: w.h, label, options, answer: options.indexOf(label), optType: 'zh', good: `${w.h} (${w.p}) = ${w.m}`, bad: `${w.m} = ${w.h} (${w.p})` };
  }
  function writeRounds(ws, n, rnd, rc) {
    const out = []; let deck = [];
    while (out.length < n) {
      if (!deck.length) deck = shuffle(ws, rnd);
      const w = deck.shift(); const last = out[out.length - 1];
      if (last && last.word.h === w.h && ws.length > 1) { deck.push(w); continue; }
      out.push(writeQ(w, ws, rnd, rc));
    }
    return out;
  }

  // ---------- Sentence Building: arrange the tiles of a textbook sentence that contains the word ----------
  const PUNCT = /^[，。？！、；：“”‘’（）…—,.?!;:"'()]$/;
  // Greedy longest match against the known words; punctuation is its own tile; unknown Chinese characters stay single tiles.
  function tokenizeSentence(zh, dict) {
    const cs = Array.from(zh); const out = []; let i = 0;
    while (i < cs.length) {
      if (/\s/.test(cs[i])) { i++; continue; }
      let hit = null;
      if (!PUNCT.test(cs[i])) for (let n = Math.min(4, cs.length - i); n >= 1; n--) { const w = cs.slice(i, i + n).join(''); if (dict.has(w)) { hit = w; break; } }
      const t = hit || cs[i]; out.push({ t, py: hit ? dict.get(hit) : '' }); i += Array.from(t).length;
    }
    return out;
  }
  // sents: [{ zh, py, tr, no, src, of }] (textbook sentences, see practice-related.js); dialogue lines are used too.
  function buildItems(base, ws, sents, corpus) {
    // A sentence needs its full translation as the clue: textbook dialogue lines have one, and a grammar/vocabulary example without a
    // translation borrows the translation of the same sentence found elsewhere in the textbook.
    const trOf = new Map(); (sents || []).forEach((x) => { if (x.tr && !trOf.has(x.zh)) trOf.set(x.zh, x); });
    const usable = (sents || []).map((x) => (x.tr ? x : trOf.has(x.zh) ? { ...x, tr: trOf.get(x.zh).tr } : x)).filter((x) => x.zh && x.tr && Array.from(x.zh).length <= 24);
    const dict = new Map(); (corpus || []).forEach((x) => { if (x.h && !dict.has(x.h)) dict.set(x.h, x.p); }); ws.forEach((x) => dict.set(x.h, x.p));
    const out = []; const seen = new Set();
    const mk = (s, w) => {
      const toks = tokenizeSentence(s.zh, dict); const words = toks.filter((t) => !PUNCT.test(t.t));
      if (words.length < 3 || words.length > 8 || seen.has(s.zh)) return null;
      return { s, w, toks };
    };
    // 1st: the word's own example, then any other sentence of the textbook that contains it
    base.forEach((w) => {
      const c = usable.filter((s) => s.zh.includes(w.h)).sort((a, b) => ((b.of === w.h) - (a.of === w.h)) || ((b.src === 'vocab') - (a.src === 'vocab')));
      for (const s of c) { const it = mk(s, w); if (it) { seen.add(s.zh); out.push(it); break; } }
    });
    // 2nd pass: a second sentence for the words that have several (a sentence is never asked twice in one set)
    base.forEach((w) => {
      const c = usable.filter((x) => x.zh.includes(w.h) && !seen.has(x.zh));
      for (const x of c) { const it = mk(x, w); if (it) { seen.add(x.zh); out.push(it); break; } }
    });
    return out;
  }
  function buildQ(it, ws, rnd) {
    const parts = it.toks.map((t) => t.t); const used = new Set(parts);
    const pool = shuffle(ws.filter((x) => !used.has(x.h) && !it.s.zh.includes(x.h) && Array.from(x.h).length <= 3 && onlyHan(x.h)), rnd);
    const extra = pool.slice(0, parts.length > 6 ? 1 : 2).map((x) => ({ t: x.h, py: x.p }));
    const tp = {}; it.toks.forEach((t) => { if (t.py && !PUNCT.test(t.t)) tp[t.t] = t.py; }); extra.forEach((x) => { tp[x.t] = x.py; });
    return { mode: 'build', word: it.w, key: it.s.zh, parts, bank: shuffle([...parts, ...extra.map((x) => x.t)], rnd), tp, ex: { zh: it.s.zh, py: it.s.py || '', tr: it.s.tr || '', no: it.s.no },
      say: it.s.zh, good: `${it.s.zh} — ${it.s.tr || ''}`, bad: `${it.s.zh} — ${it.s.tr || ''}` };
  }
  // One question per textbook sentence found for the lesson's words (at most n). Sentences are not repeated; only when fewer than 10 exist
  // (min(n, 10)) are some asked again with new tile order.
  function buildRounds(base, ws, sents, corpus, n, rnd) {
    const items = buildItems(base, ws, sents, corpus); if (!items.length) return [];
    const want = items.length >= n ? n : Math.min(n, Math.max(items.length, 10)); const out = []; let deck = [];
    while (out.length < want) {
      if (!deck.length) deck = shuffle(items, rnd);
      const it = deck.shift(); const last = out[out.length - 1];
      if (last && last.key === it.s.zh && items.length > 1) { deck.push(it); continue; }
      out.push(buildQ(it, ws, rnd));
    }
    return out;
  }

  // A session of about `n` questions (callers use max(20, 2 x words)). mode = one of MODES or 'mixed'.
  // `only` (optional) restricts to those words (mistake review). Words repeat in later passes with new options / a new blank.
  function build(mode, ws, D, n, rnd, only, corpus, sents) {
    const base = only && only.length ? ws.filter((w) => only.includes(w.h)) : ws;
    if (base.length < (only && only.length ? 1 : 2)) return [];
    const extra = only && only.length ? [] : extras(ws);
    if (mode === 'build') return buildRounds(base, ws, sents, (corpus || []).filter((x) => x && x.h && x.p), n, rnd);
    if (mode === 'write') return writeRounds(base, n, rnd, (corpus || []).filter((x) => x && x.h));
    if (mode === 'match') return base.length >= 3 || ws.length >= 3 ? matchRounds(base.length >= 3 ? base : ws, n, rnd, extra) : [];
    const cnt = { meaning: 0, listen: 0, context: 0 };
    let relaxed = false; // once every different variant is used, repeat words (new options) to reach the target size
    const qs = []; const seen = new Set(); const matches = () => qs.filter((q) => q.mode === 'match').length;
    const rc = (corpus || []).filter((x) => x && x.h && x.p && x.m);
    const mk = (m, w) => {
      const sn = sents || [];
      if (m === 'context') { // word in context / related knowledge (not offered in the Meaning Choice screen, which is pure word meaning)
        if (w.synth) return null;
        const sn = sents || []; const order = [...(sn.length ? ['cloze', 'sense', 'pair'] : []), ...REL_KINDS, ...(sn.length ? ['cloze', 'sense'] : [])]; const off = cnt.context++; let q = null;
        for (let t = 0; t < order.length && !q; t++) { const kd = order[(off + t) % order.length]; q = CTX_KINDS.includes(kd) ? ctxQ(w, ws, rc, sn, rnd, kd) : rc.length >= 4 ? related(w, ws, rc, rnd, kd) : null; }
        if (q) { const key = `r|${q.dir}|${q.options[q.answer]}|${q.core}`; if (relaxed || !seen.has(key)) { seen.add(key); return q; } }
        return null;
      }
      if (m === 'meaning') return meaning(w, ws, rnd, MEANING_DIRS[(cnt.meaning++) % MEANING_DIRS.length]);
      if (m === 'listen') return ws.length >= 3 ? listen(w, ws, rnd, LISTEN_DIRS[(cnt.listen++) % LISTEN_DIRS.length]) : null;
      if (m === 'fill') { const q = fill(w, ws, rnd); if (!q) return null; const key = `f|${w.h}|${q.blank}`; if (!relaxed && seen.has(key)) return null; seen.add(key); return q; }
      if (m === 'insights') {
        for (const c of Array.from(w.h)) { const q = insights(c, D, ws, rnd); if (!q) continue; q.wordH = w.h; q.wordM = w.m; const key = `i|${c}|${q.asked}`; if (!relaxed && seen.has(key)) continue; seen.add(key); return q; }
        return null;
      }
      return null;
    };
    const sn0 = sents || [];
    if (mode === 'context' && !(rc.length >= 4 || sn0.length)) return [];
    const avail = mode === 'mixed' ? MODES.filter((m) => available(m, ws, D)) : [mode];
    let k = 0; let pass = 0;
    while (qs.length < n && pass < 40) {
      const before = qs.length;
      // counting lessons: half of the subjects are generated numbers (21-99), the rest the lesson's own words
      const subjects = shuffle(base.concat(shuffle(extra, rnd).slice(0, base.length)), rnd);
      for (const w of subjects) {
        if (qs.length >= n) break;
        if (mode === 'mixed' && avail.includes('match') && matches() < Math.floor(qs.length / 10) + (qs.length ? 0 : 1) && base.length >= 3) {
          const m = matchRounds(base, 5, rnd, qs.length % 20 >= 10 ? extra : [])[0]; if (m) { qs.push(m); continue; }
        }
        const modes = avail.filter((m) => m !== 'match');
        for (let t = 0; t < modes.length; t++) {
          const m = modes[(k + t) % modes.length]; const q = mk(m, w);
          if (q) { qs.push(q); k = (k + t + 1) % modes.length; break; }
        }
      }
      if (qs.length === before) { if (relaxed) break; relaxed = true; }
      pass++;
    }
    return qs;
  }

  // Is a mode possible with this lesson's words?
  function available(mode, ws, D) {
    if (mode === 'meaning') return ws.length >= 2;
    if (mode === 'listen') return ws.length >= 3;
    if (mode === 'match') return ws.length >= 3;
    if (mode === 'write') return ws.length >= 1;
    if (mode === 'build') return ws.length >= 3;
    if (mode === 'fill') return ws.some((w) => fill(w, ws, () => 0.5));
    if (mode === 'insights') return ws.some((w) => Array.from(w.h).some((c) => insights(c, D || {}, ws, () => 0.5)));
    return false;
  }

  const api = { MODES, words, build, available, shuffle, checkWriteHanzi, checkWritePinyin, hanVariants, normPy, writeLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.VocabPracticeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
