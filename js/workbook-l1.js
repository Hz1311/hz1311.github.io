/* workbook-l1.js — Lesson 1's Workbook, re-expressed in the same data shape as every other lesson (lesson.workbook = sections → pages → blocks),
 * so the Workbook overview and the Practice-style player work for Lesson 1 too.
 * Nothing is invented: every page is the one the hand-built Lesson 1 Workbook (workbook.js) already shows, from lesson.pronunciation,
 * lesson.readingExercises and the answer keys derived from the book's own recording (App.wbL1 = KEYS / POOL / CLIPS exported by workbook.js). */
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const TONE_MARKS = ['ā', 'á', 'ǎ', 'à'];

  App.wbBuildL1 = function (lesson) {
    const X = App.wbL1;
    if (!X || !lesson || lesson.id !== 'hsk3c1-l1' || lesson.workbook) return null;
    if (App.workbookAvailable && !App.workbookAvailable(lesson)) return null;
    const p = lesson.pronunciation || {}, re = lesson.readingExercises || {}, items = re.no_answer_key_items || [];
    const item = (n) => items.find((x) => x.item_num === n) || { prompts: [] };
    const cards = (a, b) => (p.monosyllabic_practice || []).slice(a, b).map((m) => ({ pinyin: m.pinyin, hanzi: m.hanzi, image: String(m.image || '').replace(/^\/assets\//, ''), meaning: m.meaning_vi || '' }));
    const clip = (n) => (X.CLIPS['hsk3c1-l1'] || {})[n] || null;
    const note = X.DERIVED_NOTE;
    const rows = (p.reading_practice_table || []).map((r) => (r.length === 3 ? ['—', ...r] : r));
    const syl = (from, to) => ({ type: 'syllables', instr_zh: '听一听，跟读音节。', instr_en: 'Listen and repeat the syllables.', rows: (p.reading_practice_table || []).slice(from, to) });
    void rows;

    const pron = { id: 'pron', title_en: 'Pronunciation', title_zh: '语音', pages: [
      { id: 'syllables', audio: clip(1), title_en: 'Chinese Syllables', title_zh: '汉语音节', blocks: [
        { type: 'text', head_zh: null, head_en: null, zh: '汉语中，一个汉字通常对应一个音节。汉语音节一般由声母、韵母和声调组成。', en: 'In Chinese, each character typically corresponds to one syllable. A Chinese syllable generally consists of an initial, a final, and a tone.' },
        { type: 'table', instr_zh: '听一听，跟读。', instr_en: 'Syllable, initial, final, tone and an example character:', head: ['Example 例字', 'Syllable · initial + final + tone'],
          rows: (p.syllable_examples || []).map((e) => [e.hanzi, `${e.syllable} · ${e.initial || '–'} + ${e.final} + ${TONE_MARKS[e.tone - 1] || ''}`]) },
        { type: 'flashcards', instr_zh: '看图片，先跟读，再大声朗读。', instr_en: 'Look at the pictures, listen and repeat, then read aloud.', cards: cards(0, 8) },
      ] },
      { id: 'reading', audio: clip(4), title_en: 'Reading Practice', title_zh: '朗读练习', blocks: [syl(0, 5)] },
      { id: 'pictures-1', audio: clip(5), title_en: 'Picture Practice (1 / 2)', title_zh: '图像练习', blocks: [{ type: 'flashcards', instr_zh: '看图片，听一听，跟读。', instr_en: 'Look at the pictures, listen and repeat.', cards: cards(8, 14) }] },
      { id: 'pictures-2', audio: clip(6), title_en: 'Picture Practice (2 / 2)', title_zh: '图像练习', blocks: [{ type: 'flashcards', instr_zh: '看图片，听一听，跟读。', instr_en: 'Look at the pictures, listen and repeat.', cards: cards(14, 20) }] },
    ] };

    const photo = ((re.parts || [])[0] || {}).photo_items || [];
    const uniqKeys = [...new Set(photo.map((it) => it.dialogue.map((d) => d.hanzi).join(' / ')))];
    const dialogues = uniqKeys.map((k) => photo.find((it) => it.dialogue.map((d) => d.hanzi).join(' / ') === k).dialogue.map((d, j) => ({ speaker: d.speaker || 'AB'[j], hanzi: d.hanzi, pinyin: d.pinyin || '' })));
    const K = X.KEYS['hsk3c1-l1'] || {};
    const lrp = { id: 'lrp', title_en: 'Listening, Reading, and Practice', title_zh: '听读练', pages: [
      { id: 'ex1', audio: clip(7), title_en: '1. Listen and read the syllables aloud', title_zh: '听录音，朗读音节', blocks: [syl(5, 13)] },
      { id: 'ex2', audio: clip(8), title_en: '2. Listen, write down the initials you hear, then read aloud', title_zh: '听录音，写出听到的声母并大声朗读', blocks: [
        { type: 'exercise', kind: 'initials', note, prompts: item(2).prompts, answers: (K[8] ? K[8].ans : []).map((a) => [a]), pool: X.POOL[8] }] },
      { id: 'ex3', audio: clip(9), title_en: '3. Listen, write down the finals you hear, then read aloud', title_zh: '听录音，写出听到的韵母并大声朗读', blocks: [
        { type: 'exercise', kind: 'finals', note, prompts: item(3).prompts.map((x) => x.replace(/\s*_+/, '')), answers: (K[9] ? K[9].ans : []), pool: X.POOL[9] }] },
      { id: 'ex4', audio: clip(10), title_en: '4. Listen, mark the tones you hear, then read aloud', title_zh: '听录音，写出听到的声调并大声朗读', blocks: [
        { type: 'exercise', kind: 'tones', note, prompts: item(4).prompts, answers: (K[10] ? K[10].ans : []) }] },
      { id: 'ex5', audio: clip(11), title_en: '5. Look at the pictures and choose the correct dialogue', title_zh: '看图片，选择正确的对话', blocks: [
        { type: 'exercise', kind: 'dialogue', note: 'Each picture was matched to the dialogue printed with it in the book.', pictures: photo.map((it) => it.image), dialogues, answers: photo.map((it) => uniqKeys.indexOf(it.dialogue.map((d) => d.hanzi).join(' / '))) }] },
    ] };
    return { source_note: 'Lesson 1 Workbook (语音 + 听读练)', sections: [pron, lrp] };
  };
})();
