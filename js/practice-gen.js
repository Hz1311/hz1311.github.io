/* practice-gen.js — builds Practice questions for ONE lesson from the lesson's own data
 * (vocabList, conversationsList, exercisesList, grammarList). Nothing is invented:
 * every question and answer comes from the textbook content already in the app.
 * Works in the browser (window.PracticeGen) and in Node (module.exports) for tests. */
(function (root) {
  'use strict';

  const HAN = /[㐀-鿿豈-﫿]/;
  const MAX_Q = 10;

  const shortMeaning = (w) => String(w.meaningEn || w.meaningVi || '').split(/[;；]/)[0].trim();

  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // answer + up to 3 distractors -> shuffled options and the answer index; null if fewer than 2 options.
  function makeOptions(answer, pool, rnd) {
    const distractors = shuffle([...new Set(pool.filter((x) => x && x !== answer))], rnd).slice(0, 3);
    if (distractors.length < 1) return null;
    const options = shuffle([answer, ...distractors], rnd);
    return { options, answer: options.indexOf(answer) };
  }

  const usableWords = (lesson) =>
    (lesson.vocabList || []).filter((w) => w.hanzi && w.pinyin && shortMeaning(w));

  function vocabQuestions(lesson, rnd) {
    const words = usableWords(lesson);
    const meanings = words.map(shortMeaning);
    return shuffle(words, rnd).map((w) => {
      const o = makeOptions(shortMeaning(w), meanings, rnd);
      return o && {
        tab: 'vocab', instruction: ['Choose the correct meaning of the word.', '选择下列词语的正确意思。'],
        hanzi: w.hanzi, pinyin: w.pinyin, speak: w.hanzi, ...o,
        explain: `${w.hanzi} (${w.pinyin}) = ${shortMeaning(w)}.` + (w.exampleZh ? ` Example: ${w.exampleZh}` : ''),
        translation: shortMeaning(w), hint: w.exampleZh ? `Example: ${w.exampleZh}` : '',
      };
    }).filter(Boolean);
  }

  function characterQuestions(lesson, rnd) {
    const words = usableWords(lesson);
    const hanzis = words.map((w) => w.hanzi);
    return shuffle(words, rnd).map((w) => {
      const o = makeOptions(w.hanzi, hanzis, rnd);
      return o && {
        tab: 'chars', instruction: ['Choose the correct Chinese characters.', '选择正确的汉字。'],
        pinyin: w.pinyin, meaning: shortMeaning(w), speak: w.hanzi, ...o,
        explain: `${shortMeaning(w)} = ${w.hanzi} (${w.pinyin}).`, translation: shortMeaning(w),
        hint: `${Array.from(w.hanzi).length} character(s).`,
      };
    }).filter(Boolean);
  }

  // Cloze on the textbook's own example sentences: blank the new word, choose it back.
  function grammarQuestions(lesson, rnd) {
    const words = usableWords(lesson).filter((w) => w.exampleZh && w.exampleZh.includes(w.hanzi));
    const hanzis = usableWords(lesson).map((w) => w.hanzi);
    const patterns = (lesson.grammarList || []).map((g) => g.name).filter(Boolean);
    return shuffle(words, rnd).map((w) => {
      const o = makeOptions(w.hanzi, hanzis, rnd);
      return o && {
        tab: 'grammar', instruction: ['Choose the word that completes the sentence.', '选择合适的词语完成句子。'],
        sentence: w.exampleZh.replace(w.hanzi, '＿＿'), sentencePinyin: w.examplePinyin || '',
        translation: w.exampleEn || '', speak: w.exampleZh, ...o,
        explain: `${w.exampleZh} — ${w.exampleEn || ''}`.trim() + (patterns.length ? ` Grammar in this lesson: ${patterns.join('; ')}.` : ''),
        hint: shortMeaning(w) ? `The missing word means “${shortMeaning(w)}”.` : '',
      };
    }).filter(Boolean);
  }

  const dialogueLines = (lesson) =>
    (lesson.conversationsList || []).flatMap((c) => (c.lines || []).filter((l) => l.hanzi));

  function listeningQuestions(lesson, rnd) {
    const words = usableWords(lesson);
    const hanzis = words.map((w) => w.hanzi);
    const heard = shuffle(words, rnd).slice(0, 6).map((w) => {
      const o = makeOptions(w.hanzi, hanzis, rnd);
      return o && {
        tab: 'listening', instruction: ['Listen to the audio and choose the word you heard.', '听录音，选择听到的词语。'],
        speak: w.hanzi, hideText: true, ...o,
        explain: `You heard ${w.hanzi} (${w.pinyin}) = ${shortMeaning(w)}.`, hint: `It means “${shortMeaning(w)}”.`,
      };
    });
    const lines = dialogueLines(lesson).filter((l) => l.en);
    const ens = lines.map((l) => l.en);
    const meaning = shuffle(lines, rnd).slice(0, 6).map((l) => {
      const o = makeOptions(l.en, ens, rnd);
      return o && {
        tab: 'listening', instruction: ['Listen to the sentence and choose its meaning.', '听句子，选择正确的意思。'],
        speak: l.hanzi, hideText: true, ...o,
        explain: `${l.hanzi} (${l.pinyin || ''}) — ${l.en}`, hint: '',
      };
    });
    return shuffle([...heard, ...meaning].filter(Boolean), rnd);
  }

  // Reading: complete the textbook dialogue (line 1 -> its reply), then the lesson's own quiz.
  function readingQuestions(lesson, rnd) {
    const out = [];
    const replies = dialogueLines(lesson).map((l) => l.hanzi);
    (lesson.conversationsList || []).forEach((c) => {
      const L = (c.lines || []).filter((l) => l.hanzi);
      for (let i = 0; i + 1 < L.length; i += 2) {
        const o = makeOptions(L[i + 1].hanzi, replies, rnd);
        if (!o) continue;
        out.push({
          tab: 'reading', instruction: ['Read the dialogue and choose the best reply.', '阅读对话，选择最合适的回答。'],
          passage: L.map((l, k) => ({ speaker: String(l.speaker || '').replace(/\s*\(.*$/, ''), hanzi: l.hanzi, pinyin: l.pinyin || '', en: l.en || '', blank: k === i + 1 })),
          scene: { topic: c.topic || '', text: c.scenario || '' },
          prompt: L[i].hanzi, speak: L[i].hanzi, ...o,
          explain: `${L[i].hanzi} is answered with ${L[i + 1].hanzi}${L[i + 1].en ? ' — ' + L[i + 1].en : ''}, as in the textbook dialogue.`,
          translation: L[i].en || '', hint: '',
        });
      }
    });
    (lesson.exercisesList || []).filter((q) => (q.options || []).length >= 2).forEach((q) => {
      const idx = q.options.indexOf(q.correctAnswer);
      if (idx < 0) return;
      out.push({
        tab: 'reading', instruction: ['Read the question and choose the correct answer.', '阅读题目，选择正确答案。'],
        prompt: q.prompt, options: q.options.slice(), answer: idx, explain: '', hint: '',
      });
    });
    return shuffle(out, rnd);
  }


  // ---- Character recognition: look-alike characters, pinyin <-> characters, find the word in a sentence ----
  const G = (chars, safe) => ({ chars: Array.from(chars), safe: !!safe });
  // safe = fine inside multi-character words (the swapped word is not a real word)
  const GROUPS = [
    G('大太天犬'), G('人入八'), G('日目自白田由'), G('土士'), G('己已'), G('午牛千'), G('未末来本木', 1), G('请清情晴青', 1), G('吗妈马骂码', 1),
    G('问间们闻门', 1), G('住注主往', 1), G('没设投', 1), G('同用月周', 1), G('做作坐座', 1), G('水小少'), G('他她它也'), G('哪那'), G('休体林', 1), G('候侯猴', 1),
    G('说脱悦税', 1), G('钱线浅', 1), G('先洗选', 1), G('药约要', 1), G('学字子', 1), G('听斤近', 1), G('看着者', 1), G('开关升', 1), G('左右在有'), G('块快'),
    G('再冉'), G('时村材', 1), G('想相箱', 1), G('朋明服', 1), G('玩完园院', 1), G('校较交', 1), G('影景京', 1), G('医区匹', 1), G('鸡鸭鸟', 1), G('饭饮饺', 1), G('冷冰', 1), G('雨雪云', 1),
  ];
  const GROUP_OF = {};
  GROUPS.forEach((g) => g.chars.forEach((c) => { if (!GROUP_OF[c]) GROUP_OF[c] = g; }));
  const REAL = new Set(['大气', '天学', '大天']);
  const TONES = { a: 'aāáǎà', e: 'eēéěè', i: 'iīíǐì', o: 'oōóǒò', u: 'uūúǔù', 'ü': 'üǖǘǚǜ' };
  function toneVariants(py) {
    const chars = Array.from(py); let at = -1, base = '', tone = 0;
    chars.forEach((c, i) => { if (at >= 0) return; for (const b in TONES) { const k = TONES[b].indexOf(c); if (k > 0) { at = i; base = b; tone = k; } } });
    if (at < 0) return [];
    return [1, 2, 3, 4].filter((t) => t !== tone).map((t) => { const cc = chars.slice(); cc[at] = TONES[base][t]; return cc.join(''); });
  }

  function lookQuestions(lesson, rnd) {
    const words = usableWords(lesson), out = [];
    shuffle(words, rnd).forEach((w) => {
      const chars = Array.from(w.hanzi), multi = chars.length > 1;
      if (!chars.every((c) => HAN.test(c))) return;
      const idxs = chars.map((c, i) => i).filter((i) => GROUP_OF[chars[i]] && (!multi || GROUP_OF[chars[i]].safe));
      if (!idxs.length) return;
      const vars = new Set();
      for (let t = 0; t < 12 && vars.size < 3; t++) {
        const i = idxs[Math.floor(rnd() * idxs.length)], alt = GROUP_OF[chars[i]].chars.filter((c) => c !== chars[i]);
        const c2 = chars.slice(); c2[i] = alt[Math.floor(rnd() * alt.length)];
        const str = c2.join('');
        if (str !== w.hanzi && !REAL.has(str) && !words.some((x) => x.hanzi === str)) vars.add(str);
      }
      if (vars.size < 2) return;
      const o = makeOptions(w.hanzi, [...vars], rnd);
      if (o) out.push({
        tab: 'look', instruction: ['Choose the character that is written correctly.', '选择写得正确的汉字。'],
        stim: { big: w.pinyin, sub: shortMeaning(w) }, speak: w.hanzi, ...o,
        explain: `${w.hanzi} (${w.pinyin}) = ${shortMeaning(w)}. The other choices use a similar-looking character.`, hint: 'Look closely at the strokes of each character.',
      });
    });
    return out;
  }

  function pinyinQuestions(lesson, rnd) {
    const words = usableWords(lesson).filter((w) => HAN.test(w.hanzi)), pys = words.map((w) => w.pinyin), hz = words.map((w) => w.hanzi);
    return shuffle(words, rnd).map((w, i) => {
      if (i % 2 === 0) {
        const v = toneVariants(w.pinyin), o = makeOptions(w.pinyin, v.length >= 3 ? v : v.concat(pys), rnd);
        return o && { tab: 'pinyin', instruction: ['Choose the correct pinyin (the tones count!).', '选择正确的拼音（注意声调）。'],
          stim: { big: w.hanzi, sub: '' }, speak: w.hanzi, ...o, explain: `${w.hanzi} is read ${w.pinyin} (${shortMeaning(w)}).`, hint: `It means “${shortMeaning(w)}”.` };
      }
      const o = makeOptions(w.hanzi, hz, rnd);
      return o && { tab: 'pinyin', instruction: ['Choose the Chinese characters for this pinyin.', '根据拼音选择汉字。'],
        stim: { big: w.pinyin, sub: '' }, ...o, explain: `${w.pinyin} is ${w.hanzi} (${shortMeaning(w)}).`, hint: `It means “${shortMeaning(w)}”.` };
    }).filter(Boolean);
  }

  function findQuestions(lesson, rnd) {
    const words = usableWords(lesson).filter((w) => HAN.test(w.hanzi)), out = [], used = new Set();
    shuffle(dialogueLines(lesson).filter((l) => l.pinyin), rnd).forEach((l) => {
      const inLine = words.filter((w) => Array.from(w.hanzi).length >= 2 && l.hanzi.includes(w.hanzi) && !used.has(w.hanzi));
      if (!inLine.length) return;
      const w = inLine[Math.floor(rnd() * inLine.length)], others = words.filter((x) => !l.hanzi.includes(x.hanzi)).map((x) => x.hanzi);
      const o = makeOptions(w.hanzi, others, rnd);
      if (!o) return;
      used.add(w.hanzi);
      out.push({ tab: 'find', instruction: [`Which word in the sentence means “${shortMeaning(w)}”?`, '句子里哪个词的意思是……？'],
        stim: { big: l.hanzi, sub: l.pinyin, small: true }, speak: l.hanzi, ...o, translation: l.en || '',
        explain: `${w.hanzi} (${w.pinyin}) = ${shortMeaning(w)} appears in this line.`, hint: '' });
    });
    return out;
  }

  const BUILDERS = { vocab: vocabQuestions, chars: characterQuestions, look: lookQuestions, pinyin: pinyinQuestions, find: findQuestions, grammar: grammarQuestions, listening: listeningQuestions, reading: readingQuestions };
  const TABS = Object.keys(BUILDERS);

  // tab: one of TABS or 'mixed' (2 from each tab). Returns up to MAX_Q questions with stable ids.
  function build(lesson, tab, rnd) {
    const random = rnd || Math.random;
    const base = String((lesson && lesson.id) || 'lesson');
    let qs;
    if (tab === 'mixed') {
      qs = shuffle(TABS.flatMap((t) => BUILDERS[t](lesson, random).slice(0, 1)), random);
    } else if (BUILDERS[tab]) {
      qs = BUILDERS[tab](lesson, random);
    } else {
      qs = [];
    }
    return qs.slice(0, MAX_Q).map((q, i) => ({ ...q, id: `gen:${base}:${q.tab}:${i}:${q.answer}:${String(q.options[q.answer]).slice(0, 24)}` }));
  }

  const api = { build, makeOptions, shortMeaning, TABS, MAX_Q, HAN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PracticeGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
