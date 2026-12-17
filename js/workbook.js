// Workbook (练习册) — merges the old "Pinyin practice" and "Exercises" sections into one wizard,
// using the content of hsk-course-1-workbook.pdf (Lesson 1: 语音 + 听读练) already stored in the lesson data
// (lesson.pronunciation, lesson.readingExercises). Nothing here is invented: where the book has no answer key
// (initials / finals / tones dictation) the page only collects the learner's own writing and never "grades".
// Adds methods onto window.App (loaded after app.js).
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const TONE_MARKS = ['ā', 'á', 'ǎ', 'à'];
  const TONES = [['First Tone', '第一声', '一声', '高平'], ['Second Tone', '第二声', '二声', '上升'], ['Third Tone', '第三声', '三声', '先降后升'], ['Fourth Tone', '第四声', '四声', '下降']];
  const COLORS = ['#2563EB', '#E11D48', '#F59E0B', '#7C3AED'];
  // Pitch contours from the Workbook's 5-level chart: tone 1 = 55, tone 2 = 35, tone 3 = 214, tone 4 = 51.
  const CONTOUR = [[[0, 5], [1, 5]], [[0, 3], [1, 5]], [[0, 2], [0.45, 1], [1, 4]], [[0, 5], [1, 1]]];

  // page -> [top tab, title zh, title en]
  const PAGES = {
    1: { tab: 1, en: 'Chinese Syllables', zh: '汉语音节' },
    4: { tab: 1, en: 'Reading Practice', zh: '朗读练习' },
    5: { tab: 1, en: 'Picture Practice', zh: '图像练习', part: '1 / 2' },
    6: { tab: 1, en: 'Picture Practice', zh: '图像练习', part: '2 / 2' },
    7: { tab: 2, en: '1. Listen and read the syllables aloud', zh: '听录音，朗读音节' },
    8: { tab: 2, en: '2. Listen, write down the initials you hear, then read aloud', zh: '听录音，写出听到的声母并大声朗读' },
    9: { tab: 2, en: '3. Listen, write down the finals you hear, then read aloud', zh: '听录音，写出听到的韵母并大声朗读' },
    10: { tab: 2, en: '4. Listen, mark the tones you hear, then read aloud', zh: '听录音，写出听到的声调并大声朗读' },
    11: { tab: 2, en: '5. Look at the pictures and choose the correct dialogue', zh: '看图片，选择正确的对话' },
  };
  const TAB_FIRST = { 1: 1, 2: 7 };
  const ORDER = [1, 4, 5, 6, 7, 8, 9, 10, 11];   // page order after removing Initials & Finals and Tones
  const TABS = [[1, 'Pronunciation', '语音'], [2, 'Listening, Reading, and Practice', '听读练']];
  const LAST = 11;

  App.wb = App.wb || { page: 1, goal: {}, inputs: {}, picks: {}, tone: {}, res: {}, checked: false, quiz: null };

  App.workbookAvailable = function (lesson) {
    const p = lesson && lesson.pronunciation;
    return !!(p && (p.syllable_examples || []).length && (p.monosyllabic_practice || []).length && (p.reading_practice_table || []).length);
  };

  function P() { return (App.activeLesson && App.activeLesson.pronunciation) || {}; }
  function RE() { return (App.activeLesson && App.activeLesson.readingExercises) || {}; }
  function say(p) { App.sayToned ? App.sayToned(p) : App.playAudio(p); }

  function card(m) {
    const img = m.image ? `<img src="${esc(m.image.startsWith('/') ? m.image : '/assets/' + m.image)}" alt="${esc(m.pinyin)}" loading="lazy">` : '';
    return `<button class="wb-flash" onclick="window.App.playAudio('${esc(m.hanzi)}')"><div class="wb-flash-img">${img}</div>
      <div class="wb-flash-cap"><span>🔊</span><b>${esc(m.pinyin)}</b><i>${esc(m.hanzi)}</i>${m.meaning_vi ? `<small class="wb-flash-mean">${esc(m.meaning_vi)}</small>` : ''}</div></button>`;
  }
  function flashes(from, to, cols) {
    return `<div class="wb-flashes c${cols}">${P().monosyllabic_practice.slice(from, to).map(card).join('')}</div>`;
  }
  function contour(i, w, h) {
    const pts = CONTOUR[i].map(([x, lv]) => `${(6 + x * (w - 12)).toFixed(1)},${(h - 5 - (lv - 1) / 4 * (h - 10)).toFixed(1)}`);
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" stroke="${COLORS[i]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="${pts.join(' ')}"/></svg>`;
  }
  const box = (title, body, extra) => `<div class="wb-box ${extra || ''}"><div class="wb-box-title">${title}</div>${body}</div>`;
  const tip = (en, zh) => box('💡 Study Tip <em>学习建议</em>', `<div class="wb-tip">${en}<br><span class="wb-zh">${zh}</span></div>`);
  function goalBox(items) {
    const rows = items.map(([en, zh], i) => `<label class="wb-goal"><input type="checkbox" ${App.wb.goal[`${App.wb.page}:${i}`] ? 'checked' : ''} onchange="window.App.wbGoal('${App.wb.page}:${i}', this.checked)"><span>${en} <em>${zh}</em></span></label>`).join('');
    return box('🎯 Practice Goal <em>练习目标</em>', rows);
  }

  function toneHeader() {
    return `<div class="wb-thead">${TONES.map((t, i) => `<div style="--tc:${COLORS[i]}"><b>${t[0]}</b><span>${t[1]}</span></div>`).join('')}</div>`;
  }
  function syllableRows(rows) {
    return rows.map(r => {
      const cells = r.length === 3 ? ['—', ...r] : r;
      return `<div class="wb-trow">${cells.map(c => c === '—' ? '<span class="wb-dash">—</span>' : `<button onclick="window.App.wbSay('${esc(c)}')">${esc(c)}</button>`).join('')}</div>`;
    }).join('');
  }

  function pageHtml(n) {
    const p = P();
    let main = '', side = '';
    if (n === 1) {
      const rows = (p.syllable_examples || []).map(e => `<tr><td>${e.initial ? esc(e.initial) : '–'}</td><td>${esc(e.final)}</td><td>${TONE_MARKS[e.tone - 1] || ''}</td><td><button onclick="window.App.playAudio('${esc(e.hanzi)}')">${esc(e.syllable)}</button></td><td class="hz">${esc(e.hanzi)}</td></tr>`).join('');
      main = `<p class="wb-p">In Chinese, each character typically corresponds to one syllable. A Chinese syllable generally consists of an initial, a final, and a tone.<br><span class="wb-zh">汉语中，一个汉字通常对应一个音节，汉语音节一般由声母、韵母和声调组成。</span></p>
        <table class="wb-table"><thead><tr><th>Initials<br>声母</th><th>Finals<br>韵母</th><th>Tones<br>声调</th><th>Syllables<br>音节</th><th>Example Characters<br>例字</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="wb-sec">🎧 Listen &amp; Repeat <em>听一听，跟读</em></div>${flashes(0, 8, 4)}`;
      side = box('🎯 What You\'ll Learn <em>学习内容</em>', ['Initial — 声母', 'Final — 韵母', 'Tone — 声调', 'Syllable — 音节'].map(x => `<div class="wb-learn">${x}</div>`).join(''))
        + tip('Remember: a Chinese syllable usually has three parts — an initial, a final, and a tone.', '记住：汉语音节一般由声母、韵母和声调组成。');
    } else if (n === 4) {
      const rows = p.reading_practice_table.slice(0, 5);
      main = `<div class="wb-sec">🎧 Listen and repeat the syllables <em>听一听，跟读音节</em></div>
        <div class="wb-tbl">${toneHeader()}${syllableRows(rows)}</div>
        <div class="wb-contour"><b>Tone Contour<br>声调提示</b>${[0, 1, 2, 3].map(i => `<div><small>${TONES[i][2]}<br>${TONES[i][0]}</small>${contour(i, 70, 32)}</div>`).join('')}</div>`;
      side = box('🔊 Listening Mode <em>听读模式</em>', `<button class="wb-playall" onclick="window.App.wbPlayRows(0, 5)">▶ Play all syllables</button><div class="wb-note">The Workbook audio is not available offline, so syllables are read by text-to-speech (needs Internet).</div>`)
        + tip('Read aloud after listening to strengthen your tone accuracy.', '听完后，大声跟读，巩固声调的发音。');
    } else if (n === 5 || n === 6) {
      const a = n === 5 ? 8 : 14, b = n === 5 ? 14 : 20;
      main = `<div class="wb-sec">🎧 Listen and repeat the syllables <em>看图片，听一听，跟读</em></div>${flashes(a, b, 3)}`;
      side = goalBox([['Listen to the syllables', '听音节'], ['Repeat the syllables', '跟读音节'], ['Recognize and say the words', '看图说词']]);
    } else if (n === 7) {
      const t = p.reading_practice_table;
      const block = (from) => `<div class="wb-readblock">${[0, 1, 2, 3].map(c => `<div class="wb-readcol">${t.slice(from, from + 4).map(r => `<button onclick="window.App.wbSay('${esc(r[c])}')">${esc(r[c])}</button>`).join('')}</div>`).join('')}</div>`;
      main = `${block(5)}${block(9)}`;
      side = box('🔊 Listening Mode <em>听读模式</em>', `<button class="wb-playall" onclick="window.App.wbPlayRows(5, 13)">▶ Play all syllables</button>`)
        + goalBox([['Listen carefully and recognize the syllables.', '认真听录音，辨认音节。'], ['Read each syllable aloud clearly.', '清晰、准确地朗读每个音节。'], ['Pay attention to the tone and pronunciation.', '注意声调和发音的准确性。']]);
    } else if (n === 8 || n === 9 || n === 10) {
      const it = (RE().no_answer_key_items || []).find(x => x.item_num === n - 6) || { prompts: [] };
      const cells = it.prompts.map((pr, i) => {
        const key = `${n}:${i}`;
        const r = App.wb.res[key] || '';
        const chk = n === 10 ? '' : `<button class="wb-chk" title="Check this answer" onclick="window.App.wbCheckItem(${n}, ${i})">✔</button>`;   // tones: choosing checks at once
        let sp;
        if (n === 10) {
          const t = App.wb.tone[key];
          sp = `<b class="wb-base">${esc(pr)}</b><div class="wb-tonepick">${TONE_MARKS.map((m, k) => `<button class="${t === k + 1 ? 'on' : ''}" onclick="window.App.wbTone(${i}, ${k + 1})">${m}</button>`).join('')}</div>`;
        } else {
          const chosen = App.wb.inputs[key];
          const choices = `<div class="wb-tonepick wb-choices">${choiceOptions(n, i).map(o => `<button class="${chosen === o ? 'on' : ''}" onclick="window.App.wbChoose(${n}, ${i}, '${o}')">${esc(o)}</button>`).join('')}</div>`;
          sp = n === 8 ? `<span class="wb-q"><b class="wb-blank">?</b> <b>${esc(pr)}</b></span>${choices}` : `<span class="wb-q"><b>${esc(pr.replace(/\s*_+/, ''))}</b> <b class="wb-blank">?</b></span>${choices}`;
        }
        return `<div class="wb-cell tone ${r === 'ok' ? 'is-ok' : r ? 'is-bad' : ''}"><div class="wb-cellrow">${sp}${chk}</div>${resultMark(n, i)}</div>`;
      }).join('');
      main = `${toolbar(n, it.prompts.length)}<div class="wb-cells c${n === 10 ? 4 : 3}">${cells}</div>
        <div class="wb-note">${DERIVED_NOTE}</div>`;
      side = '';
    } else if (n === 11) {
      const items = ((RE().parts || [])[0] || {}).photo_items || [];
      const opts = items.map(it => it.dialogue.map(d => d.hanzi).join(' / '));
      const uniq = [...new Set(opts)];
      const blocks = items.map((it, i) => {
        const r = App.wb.res[`11:${i}`];
        const o = uniq.map((u, k) => {
          const picked = App.wb.picks[i] === u;
          const cls = r ? (u === opts[i] ? 'ok' : picked ? 'bad' : '') : (picked ? 'sel' : '');
          const lines = u.split(' / ').map((h, j) => `${'AB'[j]}: ${esc(h)}`).join('<br>');
          return `<button class="wb-opt ${cls}" onclick="window.App.wbPickOpt(${i}, ${k})"><i>${picked ? '◉' : '○'}</i><span>${lines}</span></button>`;
        }).join('');
        return `<div class="wb-qcard"><span class="wb-qn">${it.num}</span><img src="/assets/${esc(it.image)}" alt="Picture ${it.num}">${o}
          <div class="wb-cellrow">${resultMark(11, i)}</div></div>`;
      }).join('');
      main = `${toolbar(11, items.length)}<div class="wb-qcards">${blocks}</div>`;
      App.wb._uniq = uniq;
    }
    if (App.wb._fixSide) { App.wb._fixSide = false; return { main: `${main}<div class="wb-quizfoot">${side}</div>`, side: '' }; }
    return { main, side };
  }


  // ---- Answer keys --------------------------------------------------------------------------
  // Answers for exercises 2-4 (initials / finals / tones): the official answer key of the New HSK Course 1 Workbook (answer-key PDF, p.11);
  // they agree with the earlier keys derived from the recording except finals 2, 9 and 14.
  const KEYS = {
    'hsk3c1-l1': {
      8: { ans: ['d', 'g', 'p', 'b', 'm', 'l', 'f', 'h', 't', 'h', 'b', 'd', 'k', 'n', 'm'] },
      9: {
        ans: [['a'], ['en'], ['ao'], ['i'], ['ang'], ['ong'], ['an'], ['ou'], ['eng'], ['e'], ['ai'], ['ei'], ['u'], ['eng'], ['o']],   // official key (3rd printed line of the answer-key PDF, p.11): 2 ěn, 9 éng, 14 ěng
        tone: [1, 3, 1, 4, 2, 1, 4, 3, 2, 1, 1, 1, 4, 3, 1],
        toneSure: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],   // every tone confirmed by the official key
      },
      10: { ans: [3, 2, 4, 1, 1, 4, 2, 3, 1, 2, 3, 4] },
    },
  };
  const DERIVED_NOTE = 'Answers: official answer key of the New HSK Course 1 Workbook (the answer-key PDF supplied with the book).';
  const BASE = { 'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a', 'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e', 'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i', 'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o', 'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u', 'ǖ': 'ü', 'ǘ': 'ü', 'ǚ': 'ü', 'ǜ': 'ü' };
  const TONE_OF = {};
  Object.keys(BASE).forEach((c, i) => { TONE_OF[c] = (i % 4) + 1; });
  const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
  function markTone(base, t) {
    const v = [...base];
    let k = v.indexOf('a');
    if (k < 0) k = v.indexOf('e');
    if (k < 0) k = v.indexOf('o');
    if (k < 0) { const iu = base.indexOf('iu'), ui = base.indexOf('ui'); k = iu >= 0 ? iu + 1 : ui >= 0 ? ui + 1 : -1; }
    if (k < 0) for (let i = v.length - 1; i >= 0; i--) if (MARKS[v[i]]) { k = i; break; }
    if (k < 0) return base;
    v[k] = MARKS[v[k]][t - 1];
    return v.join('');
  }
  // Multiple-choice options for exercises 2 (initials) and 3 (finals): the answer(s) + look-alike sounds.
  const POOL = {
    8: 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' '),
    9: 'a o e i u ü ai ei ao ou an en in ang eng ing ong'.split(' '),
  };
  const LOOKALIKE = {
    b: 'p', p: 'b', d: 't', t: 'd', g: 'k', k: 'g', j: 'q', q: 'j', z: 'c', c: 'z', zh: 'ch', ch: 'zh', sh: 's', s: 'sh', n: 'l', l: 'n', f: 'h', h: 'f', m: 'n', r: 'l', x: 's',
    an: 'ang', ang: 'en', en: 'eng', eng: 'ang', in: 'ing', ing: 'in', ou: 'ao', ao: 'ou', ai: 'ei', ei: 'ai', a: 'e', e: 'o', o: 'e', i: 'u', u: 'ü', 'ü': 'u', ong: 'eng',
  };
  function seeded(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  }
  function choiceOptions(n, i) {
    const k = keyOf(n);
    const right = n === 8 ? [k.ans[i]] : k.ans[i];
    const r = seeded(`${n}:${i}`);
    const out = [...right];
    const add = (x) => { if (x && !out.includes(x) && POOL[n].includes(x)) out.push(x); };
    right.forEach(a => add(LOOKALIKE[a]));
    const rest = POOL[n].filter(x => !out.includes(x));
    while (out.length < 4 && rest.length) add(rest.splice(Math.floor(r() * rest.length), 1)[0]);
    for (let a = out.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [out[a], out[b]] = [out[b], out[a]]; }
    return out;
  }
  function keyOf(n) { return ((KEYS[(App.activeLesson && App.activeLesson.id) || ''] || {})[n]) || null; }
  function expectedText(n, i) {
    const k = keyOf(n);
    if (!k) return '';
    if (n === 8) return k.ans[i];
    if (n === 9) return k.ans[i].map(a => (k.toneSure[i] ? markTone(a, k.tone[i]) : a)).join(' / ');
    if (n === 10) {
      const syl = ((RE().no_answer_key_items || []).find(x => x.item_num === 4) || { prompts: [] }).prompts[i] || '';
      return markTone(syl, k.ans[i]);
    }
    return '';
  }
  // 'ok' | 'bad' | 'empty'
  function grade(n, i) {
    const w = App.wb;
    if (n === 11) {
      const items = ((RE().parts || [])[0] || {}).photo_items || [];
      const pick = w.picks[i];
      if (pick == null) return 'empty';
      return pick === items[i].dialogue.map(d => d.hanzi).join(' / ') ? 'ok' : 'bad';
    }
    const k = keyOf(n);
    if (!k) return 'empty';
    if (n === 10) { const t = w.tone[`10:${i}`]; return t == null ? 'empty' : t === k.ans[i] ? 'ok' : 'bad'; }
    const raw = String(w.inputs[`${n}:${i}`] || '').trim().toLowerCase().replace(/v/g, 'ü').replace(/\s+/g, '');
    if (!raw) return 'empty';
    if (n === 8) return raw === k.ans[i] ? 'ok' : 'bad';
    // exercise 3: letters must match one accepted final; a typed tone mark is checked only when the tone is certain
    const chars = [...raw];
    const tone = chars.map(c => TONE_OF[c]).find(Boolean);
    const plain = chars.map(c => BASE[c] || c).join('').replace(/[0-9]/g, '');
    if (!k.ans[i].includes(plain)) return 'bad';
    if (tone && k.toneSure[i] && tone !== k.tone[i]) return 'bad';
    return 'ok';
  }
  function toolbar(n, count) {
    const done = Array.from({ length: count }, (_, i) => App.wb.res[`${n}:${i}`]).filter(Boolean);
    const ok = done.filter(r => r === 'ok').length;
    const score = done.length ? `<span class="wb-score">Score: <b>${ok}</b> / ${count}</span>` : '';
    const doneBadge = App.doneTrack('wb-' + n, Array.from({ length: count }, (_, i) => App.wb.res[`${n}:${i}`]));
    return `<div class="wb-toolbar">${doneBadge}<button class="wb-check" onclick="window.App.wbCheckAll(${n})">✔ Check all <em>检查全部</em></button>
      <button class="wb-reset" onclick="window.App.wbReset(${n})">↺ Reset <em>重做</em></button>${score}</div>`;
  }
  function resultMark(n, i) {
    const r = App.wb.res[`${n}:${i}`];
    if (!r) return '';
    if (r === 'ok') return '<span class="wb-res ok">✓</span>';
    const exp = n === 11 ? '' : ` <small>→ ${esc(expectedText(n, i))}</small>`;
    return `<span class="wb-res bad">${r === 'empty' ? '…' : '✗'}${exp}</span>`;
  }

  // Tab 1 (Pronunciation): all its pages stacked on one long page.
  // Tab 2 (Listening, Reading, and Practice): its own tab, one exercise per page (Back / Next).
  const EX_PAGES = ORDER.filter(n => PAGES[n].tab === 2);
  // Pages that have audio: a play button sits in the page title (the right-hand column is hidden).
  // Short recordings cut from the Workbook audio (1-1 = 语音, 1-2 = 听读练), one per page.
  const CLIPS = {
    'hsk3c1-l1': { 1: 'wb-pron-1-syllables', 4: 'wb-pron-2-reading', 5: 'wb-pron-3-picture-1', 6: 'wb-pron-4-picture-2',
      7: 'wb-ex-1-read-syllables', 8: 'wb-ex-2-initials', 9: 'wb-ex-3-finals', 10: 'wb-ex-4-tones', 11: 'wb-ex-5-dialogues' },
  };
  const AUDIO = {};
  App.wbL1 = { KEYS, POOL, CLIPS, DERIVED_NOTE };   // read by workbook-l1.js (Lesson 1 Workbook as lesson.workbook data)
  function pageBlock(n) {
    const pg = PAGES[n], { main } = pageHtml(n);
    const clip = ((CLIPS[(App.activeLesson && App.activeLesson.id) || ''] || {})[n]);
    const au = clip ? `<audio class="wb-audio wb-clip" controls preload="none" src="/assets/lessons/${App.activeLesson.id}/audio/${clip}.mp3" title="Recording for this exercise"></audio>` : '';
    return `<div class="wb-body wb-solo"><div class="wb-main"><div class="wb-ptitle"><span>${pg.en} <em>${pg.zh}</em>${pg.part ? `<b class="wb-part">${pg.part}</b>` : ''}</span>${au}</div><div class="wb-content" id="wb-c-${n}">${main}</div></div></div>`;
  }
  App.workbookHtml = function () {
    const tab = App.wb.tab || 1;
    const keep = App.wb.page;
    const tabs = TABS.map(t => `<button class="wb-tab ${t[0] === tab ? 'active' : ''}" onclick="window.App.wbTab(${t[0]})"><span>${t[0]}</span>${t[1]}<em>${t[2]}</em></button>`).join('');
    const m = /^(hsk3c1)-l(\d+)$/i.exec((App.activeLesson && App.activeLesson.id) || '');
    const src = m ? `/wb-audio/hsk3c1/l${String(m[2]).padStart(2, '0')}/${tab}` : '';
    const ribbon = `<div class="wb-ribbon"><span>${TABS[tab - 1][1]} <em>${TABS[tab - 1][2]}</em></span></div>`;
    let body = '';
    if (tab === 1) {
      ORDER.filter(n => PAGES[n].tab === 1).forEach((n) => { App.wb.page = n; body += pageBlock(n); });
      body += `<div class="wb-nav"><span></span><span></span><button class="wb-next" onclick="window.App.wbTab(2)">Next: ${TABS[1][1]} <em>${TABS[1][2]}</em> ›</button></div>`;
    } else {
      // Tab 2: all exercises stacked on one long page as well (no pagination).
      EX_PAGES.forEach((n) => { App.wb.page = n; body += pageBlock(n); });
    }
    App.wb.page = keep;
    return `<div class="wb-head"><div class="wb-htitle"><img src="/assets/mascot/learning.png" alt="" style="height:44px;width:auto;vertical-align:middle;margin-right:8px;">Workbook <em>练习册</em></div><div class="wb-hsub">${TABS.map(t => `${t[1]} <em>${t[2]}</em>`).join(' · ')}</div></div>
      <div class="wb-tabs">${tabs}</div>${ribbon}${body}`;
  };

  App.renderWorkbook = function (lesson) {
    if (lesson && lesson.workbook && App.renderWorkbook2) return App.renderWorkbook2(lesson);   // generic, data-driven Workbook (lessons 2+)
    if (!this.workbookAvailable(lesson)) {
      // HSK 3.0 lessons without Workbook data yet: an honest empty state instead of the old layout.
      if (!/^hsk3c\d+-l\d+$/i.test((lesson && lesson.id) || '')) return '';
      return `<div class="wb-card" id="lesson-section-2" data-no-i18n>
        <div class="wb-head"><div class="wb-htitle"><img src="/assets/mascot/learning.png" alt="" style="height:44px;width:auto;vertical-align:middle;margin-right:8px;">Workbook <em>练习册</em></div>
        <div class="wb-hsub">${TABS.map(t => `${t[1]} <em>${t[2]}</em>`).join(' · ')}</div></div>
        <div class="wb-empty">📭 The Workbook content for this lesson has not been added yet.</div></div>`;
    }
    return `<div class="wb-card" id="lesson-section-2" data-no-i18n>${this.workbookHtml()}</div>`;
  };
  App.wbRender = function () {
    const host = document.getElementById('lesson-section-2');
    if (host && host.classList.contains('wb-card')) host.innerHTML = this.workbookHtml();
  };
  function toTop() {
    const host = document.getElementById('lesson-section-2');
    if (host) host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  App.wbTab = function (t) {
    this.wb.tab = t;
    this.wbRender();
    toTop();
  };
  App.wbGoal = function (k, on) { this.wb.goal[k] = !!on; };
  App.wbInput = function (k, v) { this.wb.inputs[k] = v; };
  App.wbChoose = function (n, i, opt) {
    this.wb.inputs[`${n}:${i}`] = opt;
    delete this.wb.res[`${n}:${i}`];
    this.wbRenderPage(n);
  };
  App.wbSay = function (s) { say(s); };
  App.wbPlayRows = function (from, to) {
    const rows = P().reading_practice_table.slice(from, to).flat();
    this._wbSeq = (this._wbSeq || 0) + 1;
    const id = this._wbSeq;
    rows.forEach((s, i) => setTimeout(() => { if (id === this._wbSeq) say(s); }, i * 1200));
  };
  // Re-draw only one exercise's content (never its audio player), so a recording keeps playing while you answer.
  App.wbRenderPage = function (n) {
    const el = document.getElementById('wb-c-' + n);
    if (!el) return this.wbRender();
    const keep = this.wb.page;
    this.wb.page = n;
    el.innerHTML = pageHtml(n).main;
    this.wb.page = keep;
  };
  App.wbTone = function (i, t) { if (this.wb.res[`10:${i}`]) return; this.wb.tone[`10:${i}`] = t; this.wb.res[`10:${i}`] = grade(10, i); this.wbRenderPage(10); };   // choosing = checking
  App.wbPickOpt = function (i, k) {
    if (this.wb.res[`11:${i}`]) return;
    this.wb.picks[i] = this.wb._uniq[k];
    this.wb.res[`11:${i}`] = grade(11, i);
    this.wbRenderPage(11);
  };
  function itemCount(n) {
    if (n === 11) return (((RE().parts || [])[0] || {}).photo_items || []).length;
    return ((RE().no_answer_key_items || []).find(x => x.item_num === n - 6) || { prompts: [] }).prompts.length;
  }
  App.wbCheckItem = function (n, i) {
    this.wb.res[`${n}:${i}`] = grade(n, i);
    this.wbRenderPage(n);
  };
  App.wbCheckAll = function (n) {
    const c = itemCount(n);
    let empty = 0;
    for (let i = 0; i < c; i++) { const r = grade(n, i); this.wb.res[`${n}:${i}`] = r; if (r === 'empty') empty++; }
    if (empty) this.showToast(`${empty} question${empty > 1 ? 's' : ''} not answered yet.`);
    this.wbRenderPage(n);
  };
  App.wbReset = function (n) {
    const c = itemCount(n);
    for (let i = 0; i < c; i++) {
      delete this.wb.res[`${n}:${i}`];
      delete this.wb.inputs[`${n}:${i}`];
      delete this.wb.tone[`${n}:${i}`];
      if (n === 11) delete this.wb.picks[i];
    }
    this.wbRenderPage(n);
  };
})();
