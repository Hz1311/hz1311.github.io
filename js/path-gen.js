/* path-gen.js — builds the questions of ONE node of the learning path (#/path, Duolingo-style) from ONE lesson.
 * Nothing is invented: every item is made from the lesson's own vocabulary, example sentences and dialogues, using the system's existing
 * generators (vocab / listening / reading / grammar practice-gen). This file mixes listening / speaking / reading / writing of words,
 * sentences and grammar for a node and turns the generators' different shapes into a few item types:
 *   choice  prompt + 2..4 options, one answer (optional passage / dialogue bubbles above the options)
 *   tiles   put tiles in order (Chinese or English words)       pairs  match 3-4 pairs (word-meaning or sound-word)
 *   type    type the Chinese answer                              speak  listen and repeat (microphone when the browser has it)
 * Item: { type, skill: listen|speak|read|write, focus: word|sentence|grammar, key, title:[en,zh], theme?: 'green'|'purple', prompt:{...}, say, ... }
 * Works in the browser (window.PathGen) and in Node (tests). */
(function (root) {
  'use strict';
  const need = (n) => (typeof module !== 'undefined' && module.exports ? require('./' + n) : null);
  const VG = () => root.VocabPracticeGen || need('vocab-practice-gen.js');
  const LG = () => root.ListenPracticeGen || need('listen-practice-gen.js');
  const RG = () => root.ReadingPracticeGen || need('reading-practice-gen.js');
  const GG = () => root.GrammarPracticeGen || need('grammar-practice-gen.js');

  const HAN = /[㐀-鿿豈-﫿]/g;
  const han = (s) => (String(s || '').match(HAN) || []).join('');
  const plain = (s) => String(s || '').replace(/\s*[(（][^)）]*[)）]\s*/g, '').trim(); // "陈天中 (Chén Tiānzhōng)" -> "陈天中"
  const shuffle = (a, rnd) => { const r = rnd || Math.random; const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const opt = (text, sub) => ({ text: String(text == null ? '' : text), sub: sub ? String(sub) : '' });
  const strOpts = (q) => (q.options || []).map((o, i) => (o && typeof o === 'object' ? opt(o.text, o.sub) : opt(o, q.sub && q.sub[i])));
  const okChoice = (it) => it.options.length >= 2 && it.answer >= 0 && it.answer < it.options.length && it.options.every((o) => o.text) && new Set(it.options.map((o) => o.text)).size === it.options.length;

  // ---------------------------------------------------------------- normalizers (generator question -> path item)
  function fromVocab(q) {
    const w = q.word || {}; const base = { type: 'choice', focus: 'word', key: 'w:' + w.h, title: q.title, options: strOpts(q), answer: q.answer, say: q.say, good: q.good };
    if (q.mode === 'listen') return { ...base, skill: 'listen', prompt: { audio: true }, grid: true };
    if (q.mode === 'write') return { ...base, skill: 'write', title: ['Choose the Chinese word', '选择汉字'], prompt: { text: w.m, py: w.p } };
    if (q.mode !== 'meaning' || q.rel || q.ctx) return null;
    const prompt = q.dir === 'm2zh' ? { text: w.m } : q.dir === 'py2zh' ? { text: w.p, audio: true, pill: true } : { zh: w.h, py: w.p, audio: true, card: true };
    return { ...base, skill: 'read', prompt, say: q.say };
  }
  function fromListen(q) {
    if (q.mode === 'lchoice') return { type: 'choice', skill: 'listen', focus: q.kind && q.kind[0] === 'w' ? 'word' : 'sentence', key: 'l:' + q.key, title: q.title, prompt: { audio: true }, grid: q.options.length === 4 && q.kind === 'w2h', say: q.say, options: strOpts(q), answer: q.answer, good: q.good };
    if (q.mode === 'ltype') {
      const parts = Array.from(han(q.zh));
      if (parts.length < 2) return null;
      return { type: 'tiles', skill: 'write', focus: 'sentence', key: 't:' + q.key, title: ['Tap what you hear', '听写'], prompt: { audio: true }, say: q.say, parts, bank: q.bank, good: q.zh };
    }
    return null;
  }
  function fromRead(q) {
    if (q.mode === 'rchoose') return { type: 'choice', skill: 'read', focus: 'sentence', key: 'r:' + q.key, title: q.title, prompt: { zh: q.zh, py: q.py, audio: true }, say: q.zh, options: strOpts(q), answer: q.answer, good: q.clip && q.clip.m };
    if (q.mode === 'rpassage' && q.passage && q.passage.lines.length >= 3) {
      const options = strOpts(q).map((o) => opt(plain(o.text))); const lines = q.passage.lines.slice(0, 6).map((l) => ({ zh: l.zh, py: l.py, who: plain(l.speaker) }));
      return { type: 'choice', skill: 'read', focus: 'sentence', key: 'p:' + q.key, title: ['Read & Answer', '阅读理解'], prompt: { passage: lines, quote: q.prompt, question: q.title[0] }, say: q.prompt, options, answer: q.answer, good: q.clip && `${q.clip.h} — ${q.clip.m}` };
    }
    return null;
  }
  function fromGrammar(q, vocab) {
    const ex = q.ex || {};
    if (q.mode === 'fill') {
      const blanked = (q.tokens || []).map((t, i) => (i === q.blank ? '＿＿＿' : t.t) + t.after).join('').replace(/\s+/g, ' ').trim();
      return { type: 'choice', skill: 'read', focus: 'grammar', key: 'g:' + q.key, title: ['Fill in the blank', '选词填空'], prompt: { zh: blanked, py: q.pyMasked || '', text: ex.tr, audio: true, blank: true }, say: q.say, options: strOpts(q), answer: q.answer, good: ex.zh };
    }
    if (q.mode === 'building') {
      if (!ex.tr && !ex.py) return null;
      return { type: 'tiles', skill: 'write', focus: 'grammar', key: 'b:' + q.key, title: ['Word Order', '连词成句'], prompt: { text: ex.tr || '', py: ex.tr ? '' : ex.py, speaker: true }, say: q.say, parts: q.parts, bank: q.bank, good: ex.zh };
    }
    return null;
  }
  // HSK 1 question bank (hsk1-bank.js): Q&A, choose-the-word, numbers/dates/time, grammar, sentence order. Spoken only when the prompt is a real sentence.
  function fromBank(q) {
    if (q.mode === 'building') return q.parts && q.parts.length >= 2 ? { free: true, type: 'tiles', skill: 'write', focus: 'grammar', key: 'bo:' + q.key, title: ['Word Order', '连词成句'], prompt: { text: (q.ex && q.ex.tr) || '', py: '', speaker: true }, say: q.say, parts: q.parts, bank: q.bank, good: q.good || (q.ex && q.ex.zh) } : null;
    if (q.mode !== 'rchoose') return null;
    const spoken = q.rmode === 'qa'; // fill-in sentences have a gap, so they are not read aloud
    return { free: true, type: 'choice', skill: 'read', focus: q.rmode === 'gramw' ? 'grammar' : 'sentence', key: 'b:' + q.key, title: q.title, prompt: { zh: q.zh, py: q.py, audio: spoken }, say: spoken ? q.zh.replace(/（[\s　]*）/g, '') : '', options: strOpts(q), answer: q.answer, good: q.clip && q.clip.m };
  }
  const speakItem = (zh, py, tr, focus) => ({ type: 'speak', skill: 'speak', focus, key: 's:' + zh, title: ['Listen & Repeat', '听后跟读'], theme: 'purple', prompt: { zh, py, text: tr }, say: zh, good: zh });

  // matching rounds: word <-> meaning (read) or audio <-> word (listen)
  function pairsItem(q, audio, rnd) {
    const ps = (q.pairs || []).slice(0, 4); if (ps.length < 3 || new Set(ps.map((p) => p.m.toLowerCase())).size < ps.length) return null;
    return { type: 'pairs', skill: audio ? 'listen' : 'read', focus: 'word', key: (audio ? 'sp:' : 'pm:') + ps.map((w) => w.h).join('|'), title: audio ? ['Match the sounds', '听音配对'] : ['Match the Pairs', '配对'],
      audioLeft: !!audio, left: ps.map((w, i) => ({ id: i, text: audio ? '' : w.h, sub: audio ? '' : w.p, say: w.h })), right: shuffle(ps.map((w, i) => ({ id: i, text: audio ? w.h : w.m })), rnd), good: ps.map((w) => `${w.h} (${w.p}) = ${w.m}`).join(' · ') };
  }

  // sentences usable for typing / translating
  const wordsOf = (tr) => String(tr || '').replace(/[.,!?;:"“”]/g, '').split(/\s+/).filter(Boolean);
  function sentenceItems(sents, rnd) {
    const type = []; const trans = []; const tr2zh = [];
    const pool = sents.filter((s) => s.tr && wordsOf(s.tr).length >= 2 && wordsOf(s.tr).length <= 8);
    const allWords = [...new Set(pool.flatMap((s) => wordsOf(s.tr)))];
    sents.forEach((s) => {
      const n = han(s.zh).length; if (n < 2 || n > 14) return;
      type.push({ type: 'type', skill: 'write', focus: 'sentence', key: 'ty:' + s.zh, title: ['Type what you hear', '听写输入'], theme: 'green', prompt: { audio: true }, say: s.zh, answer: han(s.zh), hints: String(s.py || '').replace(/[.,!?，。！？]/g, '').split(/\s+/).filter(Boolean), good: s.zh });
      if (s.tr) tr2zh.push({ type: 'type', skill: 'write', focus: 'sentence', key: 'tz:' + s.zh, title: ['Type the Translation', '输入翻译'], theme: 'purple', prompt: { text: s.tr }, say: s.zh, answer: han(s.zh), hints: String(s.py || '').replace(/[.,!?，。！？]/g, '').split(/\s+/).filter(Boolean), good: s.zh });
    });
    pool.forEach((s) => {
      const parts = wordsOf(s.tr); const extra = shuffle(allWords.filter((w) => !parts.includes(w)), rnd).slice(0, 2);
      trans.push({ type: 'tiles', skill: 'read', focus: 'sentence', key: 'tr:' + s.zh, title: ['Translate the sentence', '翻译句子'], theme: 'green', prompt: { zh: s.zh, py: s.py, speaker: true, big: true }, say: s.zh, parts, bank: shuffle([...parts, ...extra], rnd), good: s.tr, en: true });
    });
    return { type, trans, tr2zh };
  }
  // "Type the missing word": a grammar-fill sentence, the hidden word is typed (its meaning is shown as the hint)
  function missingItem(q, vocab) {
    const ex = q.ex || {}; const w = vocab.find((v) => v.hanzi === q.word); const m = w ? String(w.meaningEn || '').split(/[;；]/)[0].trim() : '';
    if (!m || han(q.word).length < 1) return null;
    const blanked = (q.tokens || []).map((t, i) => (i === q.blank ? '＿＿＿' : t.t) + t.after).join('').replace(/\s+/g, ' ').trim();
    return { type: 'type', skill: 'write', focus: 'grammar', key: 'tm:' + q.key, title: ['Type the Missing Word', '输入缺少的词'], theme: 'purple', prompt: { zh: blanked, hint: m, blank: true }, say: q.say, answer: han(q.word), shown: q.word, hints: [], good: ex.zh };
  }
  // "Complete the dialogue": the lines before a reply are shown as chat bubbles, the learner chooses the reply
  function dialogueItems(lesson, rnd) {
    const convs = ((lesson && lesson.conversationsList) || []).map((c) => (c.lines || []).filter((l) => l && l.hanzi)).filter((ls) => ls.length >= 3);
    const all = [...new Set(convs.flatMap((ls) => ls.map((l) => l.hanzi)))]; const out = [];
    convs.forEach((ls, ci) => {
      for (let k = 2; k < ls.length && k <= 5; k++) {
        const ans = ls[k].hanzi; const dec = shuffle(all.filter((h) => h !== ans && !ls.slice(0, k).some((l) => l.hanzi === h)), rnd).slice(0, 2); if (dec.length < 2) continue;
        const opts = shuffle([ans, ...dec], rnd); const who = []; const side = (name) => { const n = plain(name); if (!who.includes(n)) who.push(n); return who.indexOf(n) % 2; };
        out.push({ type: 'choice', skill: 'read', focus: 'sentence', key: 'd:' + ci + ':' + k, title: ['Complete the dialogue', '完成对话'], theme: 'green', prompt: { bubbles: ls.slice(0, k).map((l) => ({ zh: l.hanzi, py: l.pinyin || '', who: plain(l.speaker), right: side(l.speaker) === 1 })) },
          say: ans, options: opts.map((o) => opt(o)), answer: opts.indexOf(ans), good: ls[k].en ? `${ans} — ${ls[k].en}` : ans });
      }
    });
    return out;
  }

  // ---------------------------------------------------------------- dictionary of a lesson (explanations: word / sentence meanings, grammar notes)
  // The lesson data is already in the learner's language (en / vi copies), so meaningEn / exampleEn / line.en are the learner's own words.
  function dictOf(lesson, rad) {
    const w = {}; const s = {}; const gr = []; const ch = {};
    ((rad && rad.chars) || []).forEach((c) => { ch[c[0]] = { py: c[1], en: c[2], vi: c[3] }; }); const t = (x) => String(x == null ? '' : x).trim(); const L = lesson || {};
    (L.vocabList || []).forEach((v) => {
      const h = han(v.hanzi); if (h && !w[h]) w[h] = { zh: v.hanzi, py: t(v.pinyin), m: t(v.meaningEn || v.meaningVi), pos: t(v.pos) };
      const e = han(v.exampleZh); if (e && !s[e]) s[e] = { zh: v.exampleZh, py: t(v.examplePinyin), m: t(v.exampleEn || v.exampleVi) };
    });
    (L.conversationsList || []).forEach((c) => (c.lines || []).forEach((l) => { const k = han(l && l.hanzi); if (k && !s[k]) s[k] = { zh: l.hanzi, py: t(l.pinyin), m: t(l.en || l.vi) }; }));
    (L.grammarList || []).forEach((g, gi) => {
      gr.push({ name: t(g.name), pattern: t(g.pattern || g.pointZh), text: t(g.explanationVi || g.equivalentEn) });
      (g.examples || []).forEach((e) => { const k = han(e && e.zh); if (!k) return; s[k] = s[k] || { zh: e.zh, py: t(e.pinyin), m: t(e.en || e.vi) }; if (s[k].g == null) s[k].g = gi; });
    });
    return { w, s, gr, ch };
  }
  // split a Chinese sentence into the lesson's words (longest match first); anything else stays a single character
  function segment(d, zh) {
    const text = han(zh); const out = []; const keys = Object.keys((d && d.w) || {}).sort((a, b) => b.length - a.length); let i = 0;
    while (i < text.length) { const k = keys.find((x) => text.startsWith(x, i)); if (k) { out.push({ t: k, w: d.w[k] }); i += k.length; } else { out.push({ t: text[i], w: d && d.w && d.w[text[i]] }); i++; } }
    return out;
  }
  // what to explain for an item: its Chinese text, the meaning, the words in it and the grammar point it uses
  function explainOf(d, q, vi) {
    if (q.explain) return { radical: q.explain };
    const zh = q.say || (q.type === 'tiles' && !q.en ? (q.parts || []).join('') : '') || (q.type === 'type' ? q.good : '') || (q.good && han(q.good) ? q.good : '');
    const key = han(zh); if (!key || !d) return null;
    const sen = d.s[key]; const word = d.w[key];
    const tokens = key.length > 1 || sen ? segment(d, key) : [{ t: key, w: word }];
    const sentences = Object.values(d.s);
    tokens.forEach((t) => {
      const c = d.ch || {}; const single = (h) => { const e = c[h]; return e ? { zh: h, py: e.py, m: vi ? e.vi : e.en } : null; };
      if (!t.w && t.t.length === 1 && single(t.t)) t.w = Object.assign(single(t.t), { fromChar: true });
      // meaning of each character of a multi-character word
      if (t.t.length > 1) t.chars = Array.from(t.t).map(single).filter(Boolean);
      // one more sentence of this lesson that uses the word (not the one being explained)
      const e = sentences.find((x) => han(x.zh) !== key && han(x.zh).includes(t.t)); if (e) t.ex = e;
    });
    const words = tokens.filter((x) => x.w).map((x) => x.w).filter((x, i, a) => a.findIndex((y) => y.zh === x.zh) === i);
    return { zh: (sen && sen.zh) || (word && word.zh) || zh, py: (sen && sen.py) || (word && word.py) || '', m: (sen && sen.m) || (word && word.m) || '', tokens, words, grammar: sen && sen.g != null ? d.gr[sen.g] : null, isSentence: !!sen || key.length > 3 };
  }

  // ---------------------------------------------------------------- characters & radicals (data: assets/path/radical-data.json, see tools/make-path-radicals.js)
  // rad = { chars: [[char, pinyin, meaning EN, meaning VI, radical number]], radicals: { number: [glyph, pinyin, Han-Viet, meaning VI] } }
  function radicalPools(lesson, rad, lang, rnd) {
    const P = { rdwhich: [], rdguess: [], rdmean: [], rdchars: [], rdpairs: [] };
    if (!rad || !rad.chars || !rad.radicals) return P;
    const vi = lang === 'VI'; const idx = new Map(rad.chars.map((c) => [c[0], c])); const R = (n) => rad.radicals[n];
    const seen = new Set(); const lc = [];
    ((lesson && lesson.vocabList) || []).forEach((v) => Array.from(v.hanzi || '').forEach((ch) => { if (!seen.has(ch) && idx.has(ch) && R(idx.get(ch)[4])) { seen.add(ch); lc.push(idx.get(ch)); } }));
    const short = (t) => String(t || '').split(/[;；,，(（]/)[0].trim();
    const meaning = (c) => short(vi ? c[3] : c[2]);
    const pickOther = (list, not, n) => shuffle(list.filter((x) => !not.includes(x)), rnd).slice(0, n);
    const allRad = Object.keys(rad.radicals).map(Number);
    const title = (en, zh, viText) => ({ title: [en, zh], titleVi: viText });
    const lessonRads = [...new Set(lc.map((c) => c[4]))];
    // which radical is in this character? (3 radicals)
    shuffle(lc, rnd).forEach((c) => {
      const r = R(c[4]); if (r[0] === c[0]) return;
      const dist = pickOther(lessonRads, [c[4]], 2); const more = pickOther(allRad, [c[4], ...dist], 2 - dist.length); const ids = shuffle([c[4], ...dist, ...more], rnd);
      if (ids.length < 3) return;
      P.rdwhich.push({ type: 'choice', skill: 'read', focus: 'word', key: 'rw:' + c[0], unit: r[0], ...title('Which radical is in this character?', '这个字的部首是什么？', 'Chữ này có bộ thủ nào?'), prompt: { bigch: c[0], py: c[1] }, say: c[0],
        options: ids.map((n) => opt(R(n)[0], `${R(n)[1]}`)), answer: ids.indexOf(c[4]), good: `${r[0]} (${r[1]}${vi && r[3] ? ' · ' + r[3] : ''})`, explain: { char: c, rad: r } });
    });
    // guess the meaning of the character
    shuffle(lc, rnd).forEach((c) => {
      const m = meaning(c); if (!m || m.length > 24) return;
      const dist = pickOther(lc.filter((x) => meaning(x) && meaning(x).length <= 24 && meaning(x) !== m && !(vi ? false : false)), [c], 6).map(meaning); const uniq = [...new Set(dist)].filter((x) => x !== m).slice(0, 2);
      if (uniq.length < 2) return; const opts = shuffle([m, ...uniq], rnd);
      P.rdguess.push({ type: 'choice', skill: 'read', focus: 'word', key: 'rg:' + c[0], unit: R(c[4])[0], ...title('Guess the meaning of the character', '猜字义', 'Đoán nghĩa của chữ'), prompt: { bigch: c[0], py: c[1] }, say: c[0], options: opts.map((o) => opt(o)), answer: opts.indexOf(m), good: `${c[0]} — ${vi ? c[3] : c[2]}`, explain: { char: c, rad: R(c[4]) } });
    });
    if (vi) {
      // what does this radical mean? / pick the 3 characters that contain the radical / match radicals with their meaning
      const glossOf = (n) => short(R(n)[3]);
      shuffle(lessonRads, rnd).forEach((n) => {
        const r = R(n); const g = glossOf(n); if (!g) return;
        const dist = [...new Set(pickOther([...lessonRads, ...shuffle(allRad, rnd).slice(0, 8)], [n], 8).map(glossOf).filter((x) => x && x !== g))].slice(0, 2); if (dist.length < 2) return;
        const opts = shuffle([g, ...dist], rnd);
        P.rdmean.push({ type: 'choice', skill: 'read', focus: 'word', key: 'rm:' + r[0], unit: r[0], ...title('What does this radical mean?', '这个部首是什么意思？', 'Bộ này nghĩa là gì?'), prompt: { bigch: r[0], py: r[1] }, say: r[0], options: opts.map((o) => opt(o)), answer: opts.indexOf(g), good: `${r[0]} — ${r[3]} (${r[2]})`, explain: { rad: r, radOnly: true } });
        const withIt = rad.chars.filter((c) => c[4] === n && c[0] !== r[0]); const lessonWith = withIt.filter((c) => seen.has(c[0]));
        const pool3 = [...shuffle(lessonWith, rnd), ...shuffle(withIt.filter((c) => !seen.has(c[0])), rnd)].slice(0, 3);
        const without = shuffle(lc.filter((c) => c[4] !== n && c[0] !== r[0]), rnd).slice(0, 3); const fill = shuffle(rad.chars.filter((c) => c[4] !== n), rnd).slice(0, 3 - without.length);
        const six = [...without, ...fill].slice(0, 3);
        if (pool3.length === 3 && six.length === 3) {
          const all = shuffle([...pool3, ...six], rnd);
          P.rdchars.push({ type: 'multi', skill: 'read', focus: 'word', key: 'rc:' + r[0], unit: r[0], ...title(`Choose the 3 characters that contain the radical meaning "${g}"`, `选出含有“${g}”部首的3个字`, `Chọn 3 chữ có chứa bộ mang nghĩa "${g.toLowerCase()}"`), prompt: {},
            options: all.map((c) => opt(c[0], c[1])), answers: all.map((c, i) => (c[4] === n ? i : -1)).filter((i) => i >= 0), k: 3, good: pool3.map((c) => c[0]).join(' '), explain: { rad: r, radOnly: true, chars: pool3 } });
        }
      });
      for (let i = 0; i + 3 < lessonRads.length + 1 && i < 3; i++) {
        const ids = shuffle(lessonRads, rnd).slice(0, 4); if (ids.length < 3) break; const gl = ids.map(glossOf); if (gl.some((x) => !x) || new Set(gl).size < gl.length) continue;
        const q = { pairs: ids.map((n) => ({ h: R(n)[0], p: R(n)[1], m: glossOf(n) })) }; const it = pairsItem(q, false, rnd); if (it) { it.unit = R(ids[0])[0]; it.key = 'rp:' + ids.join('-') + ':' + i; P.rdpairs.push(it); }
      }
    }
    return P;
  }

  // ---------------------------------------------------------------- pools: every kind of item the lesson can give
  const valid = (it) => !!it && (it.type === 'tiles' ? it.parts && it.parts.length >= 2 && it.parts.length <= 9 && (() => { const b = it.bank.slice(); return it.parts.every((p) => { const k = b.indexOf(p); if (k < 0) return false; b.splice(k, 1); return true; }); })()
    : it.type === 'choice' ? okChoice(it) : true);
  function pools(lesson, lang, rnd, rad) {
    const V = VG(); const L = LG(); const R = RG(); const Gm = GG(); const P = {};
    const ws = V && V.words ? V.words(lesson) : []; const vocab = (lesson && lesson.vocabList) || [];
    const safe = (fn) => { try { return fn() || []; } catch (e) { return []; } };
    const norm = (list, f) => list.map(f).filter(valid);
    P.wmeaning = V ? norm(safe(() => V.build('meaning', ws, {}, 24, rnd, null, [], [])), fromVocab).filter((i) => i.skill === 'read') : [];
    P.wlisten = V ? norm(safe(() => V.build('listen', ws, {}, 16, rnd, null, [], [])), fromVocab) : [];
    P.wwrite = V ? norm(safe(() => V.build('write', ws, {}, 16, rnd, null, [], [])), fromVocab) : [];
    P.pairs = V ? safe(() => V.build('match', ws, {}, 8, rnd, null, [], [])).map((q) => pairsItem(q, false, rnd)).filter(Boolean) : [];
    P.spairs = L ? safe(() => L.build(lesson, 8, rnd, lang, null, 'match', null)).map((q) => pairsItem(q, true, rnd)).filter(Boolean) : [];
    P.llisten = L ? norm(safe(() => L.build(lesson, 24, rnd, lang, null, 'choose', null)), fromListen) : [];
    P.ltype = L ? norm(safe(() => L.build(lesson, 12, rnd, lang, null, 'type', null)), fromListen) : [];
    P.rchoose = R ? norm(safe(() => R.build('choose', lesson, 16, rnd, lang, null, null)), fromRead) : [];
    P.passage = R ? norm(safe(() => R.build('passage', lesson, 10, rnd, lang, null, null)), fromRead) : [];
    const gfill = Gm ? safe(() => Gm.build('fill', lesson, 12, rnd, lang, null, null)) : [];
    P.gfill = norm(gfill, (q) => fromGrammar(q, vocab));
    P.tmiss = gfill.map((q) => missingItem(q, vocab)).filter(Boolean);
    P.gbuild = Gm ? norm(safe(() => Gm.build('building', lesson, 12, rnd, lang, null, null)), (q) => fromGrammar(q, vocab)) : [];
    const bank = (m) => (R ? norm(safe(() => R.build(m, lesson, 30, rnd, lang, null, null)), fromBank) : []); // [] unless the lesson is HSK 1
    P.bqa = bank('qa'); P.bfill = bank('fillw'); P.bnum = bank('numtime'); P.bgram = bank('gramw'); P.border = bank('orderw');
    P.breply = L ? norm(safe(() => L.build(lesson, 30, rnd, lang, null, 'reply', null)), fromListen).map((it) => ({ ...it, free: true })) : [];
    const clips = L && L.clips ? L.clips(lesson, lang) : { words: [], sents: [] };
    const si = sentenceItems(shuffle(clips.sents, rnd), rnd);
    P.ttype = si.type.filter(valid); P.ttrans = si.tr2zh.filter(valid); P.tran = si.trans.filter(valid);
    P.dlg = dialogueItems(lesson, rnd).filter(valid);
    P.speakw = shuffle(ws, rnd).map((w) => speakItem(w.h, w.p, w.m, 'word'));
    P.speaks = shuffle(clips.sents, rnd).map((s) => speakItem(s.zh, s.py, s.tr, 'sentence'));
    Object.assign(P, radicalPools(lesson, rad, lang, rnd));
    return P;
  }

  // ---------------------------------------------------------------- nodes of a lesson
  // Each node = a recipe: the kinds of items in order, chosen so the four skills alternate. A kind with no items falls back to the next kind of FALLBACK.
  const NODES = [
    { id: 1, key: 'words', en: 'Words', vi: 'Từ vựng', zh: '词语', n: 20, stages: 3,
      plan: ['wmeaning', 'wlisten', 'pairs', 'speakw', 'wwrite', 'spairs', 'wmeaning', 'wlisten', 'speakw', 'wwrite'] },
    { id: 2, key: 'sentences', en: 'Sentences', vi: 'Câu', zh: '句子', n: 20, stages: 2,
      plan: ['llisten', 'bqa', 'ltype', 'speaks', 'tran', 'breply', 'rchoose', 'bfill', 'speaks', 'ttrans'] },
    { id: 3, key: 'mix', en: 'Listen & Speak', vi: 'Nghe & nói', zh: '听说', n: 20, stages: 2,
      plan: ['wlisten', 'dlg', 'speaks', 'bnum', 'ttype', 'passage', 'speakw', 'breply', 'tran', 'bnum'] },
    { id: 4, key: 'grammar', en: 'Grammar', vi: 'Ngữ pháp', zh: '语法', n: 20, stages: 2,
      plan: ['gfill', 'bgram', 'dlg', 'tmiss', 'border', 'gbuild', 'bgram', 'tran', 'tmiss', 'border'] },
    { id: 6, key: 'radicals', en: 'Characters', vi: 'Chữ & bộ thủ', zh: '汉字', n: 20, stages: 1,
      plan: ['rdwhich', 'rdguess', 'rdmean', 'rdchars', 'rdpairs', 'rdguess', 'rdwhich', 'rdchars', 'rdmean', 'rdguess'] },
    { id: 5, key: 'review', en: 'Lesson test', vi: 'Kiểm tra bài', zh: '测验', n: 20, crown: true,
      plan: ['wmeaning', 'llisten', 'gfill', 'pairs', 'passage', 'gbuild', 'ttype', 'dlg', 'bqa', 'speaks', 'ttrans', 'breply'] },
  ];
  const FALLBACK = ['wmeaning', 'llisten', 'rchoose', 'wlisten', 'wwrite', 'ltype', 'pairs', 'dlg', 'gfill', 'gbuild', 'tran', 'speakw', 'speaks'];
  const CHEST_AFTER = 3; // a reward chest sits on the path after node 3

  function availableNodes(lesson, lang) {
    const P = pools(lesson, lang || 'EN', () => 0.5);
    return NODES.filter((nd) => nd.key !== 'grammar' || P.gfill.length + P.gbuild.length >= 4).map((nd) => nd.id);
  }
  // seeded random: the pools of a node are the same on every visit, so the sessions of a node cover its items one after the other
  function seeded(str) { let h = 1779033703 ^ String(str).length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } let a = h >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const MIN_SESSION = 6; const MAX_PARTS = 6;
  const UNITS = { 1: 5, 2: 4, 3: 4, 4: 3, 6: 3 }; // how many words / sentences / grammar examples a session teaches, per node
  // the word or sentence an item is about: items of one unit go into the same session
  const unitOf = (it) => it.unit || han(it.say || (it.left && it.left[0] && it.left[0].say) || (it.prompt && it.prompt.zh) || '') || it.key;
  const dedupe = (it) => `${it.key}|${it.type}|${(it.title && it.title[0]) || ''}`;
  function unitsOf(P, nd) { const out = []; nd.plan.forEach((k) => (P[k] || []).forEach((it) => { if (it.free) return; const u = unitOf(it); if (u && !out.includes(u)) out.push(u); })); return out; }
  // one session of a node from ready pools: the questions about the units of part `part` (0-based); a short last part is filled up with other questions of the node
  function build(P, nd, n, part) {
    const per = UNITS[nd.id]; const used = new Set(); const out = []; const taken = {};
    let chunk = null;
    if (per && !nd.crown) { const units = unitsOf(P, nd); chunk = new Set(units.slice(part * per, (part + 1) * per)); if (!chunk.size) chunk = new Set(units.slice(0, per)); }
    // bank questions (free: true) belong to no word unit: they are taken in any session, rotated by `part` so sessions do not repeat them
    const rotated = {}; const listOf = (kind) => { const l = P[kind] || []; if (!l.length || !l[0].free) return l; if (!rotated[kind]) { const c = nd.plan.filter((x) => x === kind).length * Math.ceil(n / nd.plan.length); const r = (part * c) % l.length; rotated[kind] = l.slice(r).concat(l.slice(0, r)); } return rotated[kind]; };
    const take = (kind, restrict) => { const list = listOf(kind); for (let i = taken[kind + restrict] || 0; i < list.length; i++) { const it = list[i]; if (used.has(dedupe(it)) || (restrict && chunk && !it.free && !chunk.has(unitOf(it)))) continue; taken[kind + restrict] = i + 1; used.add(dedupe(it)); return it; } return null; };
    const kinds = Array.from({ length: n }, (_, i) => nd.plan[i % nd.plan.length]); // the plan repeats when a session has more questions than the plan
    for (const restrict of chunk ? [true, false] : [false]) {
      for (const kind of kinds) {
        if (out.length >= n) break;
        let it = take(kind, restrict);
        for (let k = 0; !it && k < FALLBACK.length; k++) it = take(FALLBACK[k], restrict);
        if (it) out.push(it);
      }
      if (out.length >= n) break;
    }
    return out;
  }
  const seedOf = (lesson, nodeId) => `${(lesson && lesson.id) || ''}:${nodeId}`;
  // a node: one session (about n questions) = one part of the lesson's words / sentences. Options: { lang, part (0-based), rnd, n }
  function buildNode(lesson, nodeId, opts) {
    const o = opts || {}; const nd = NODES.find((x) => x.id === nodeId); if (!nd) return [];
    const rnd = o.rnd || seeded(seedOf(lesson, nodeId));
    return build(pools(lesson, o.lang || 'EN', rnd, o.rad), nd, o.n || nd.n, o.part || 0);
  }
  // a node is shown on the path as `stages` small stops; stop k covers the parts [from, to) of the node (never empty: with few parts the stops repeat the last ones)
  function stageRange(parts, stages, k) { const P = Math.max(1, parts); const S = Math.max(1, stages); const from = Math.min(P - 1, Math.floor((k * P) / S)); const to = Math.min(P, Math.max(from + 1, Math.floor(((k + 1) * P) / S))); return { from, to }; }
  // how many sessions the node has: the ring around a node is split in this many parts (20 words, 5 per session -> 4 parts)
  function partsOf(lesson, nodeId, opts) {
    const o = opts || {}; const nd = NODES.find((x) => x.id === nodeId); if (!nd || nd.crown) return 1;
    const P = pools(lesson, o.lang || 'EN', seeded(seedOf(lesson, nodeId)), o.rad);
    return Math.max(1, Math.min(MAX_PARTS, Math.ceil(unitsOf(P, nd).length / UNITS[nd.id])));
  }
  const skillsOf = (items) => items.reduce((m, i) => { m[i.skill] = (m[i.skill] || 0) + 1; return m; }, {});
  const tilesOk = (item, chosen) => chosen.length === item.parts.length && chosen.every((c, i) => c === item.parts[i]);
  const typedOk = (item, text) => { const t = han(text); return !!t && t === item.answer; };
  // speech check: how much of the target the recognizer heard (0..1), by Chinese characters in order
  const heardScore = (target, heard) => {
    const a = Array.from(han(target)); const b = Array.from(han(heard)); if (!a.length || !b.length) return 0;
    const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    return dp[a.length][b.length] / a.length;
  };

  const api = { NODES, CHEST_AFTER, buildNode, partsOf, stageRange, seeded, dictOf, segment, explainOf, availableNodes, pools, skillsOf, tilesOk, typedOk, heardScore, han, plain, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PathGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
