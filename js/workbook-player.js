/* workbook-player.js — Workbook exercises played in the look of the Practice screens (vp-/lp-/gp- classes of Listening & Reading).
 * Route: #/lesson/<id>/wb/<sectionNo>.<pageId | "Listening"|"Reading"|"Writing">   (opened from the Workbook overview cards)
 * CONTENT (questions, options, pictures, answers, audio clips, notes) comes ONLY from lesson.workbook; the Practice rules are applied:
 * 3 hearts, wrong = -1 heart and -10 XP, right = +10 XP (max 30 per set), answers are recorded with a session id (PracticeXP),
 * sound effects, Vietnamese UI (PracticeI18n), result screen. Finishing a set marks its Workbook card as done.
 * Kinds: mcq (pictures / text / shared options / word bank), fill (typed), initials, finals, tones, pair, dialogue. */
(function () {
  'use strict';
  const App = window.App, PX = window.PracticeXP;
  if (!App || !App.lh || !PX) return;
  const H = App.lh, L = H.L;
  // Chinese–Vietnamese learners: the server adds a Vietnamese twin of the English wording (title_vi, instr_vi, head_vi, note_vi, vi)
  const wbT = App.wbT = App.wbT || ((o, f) => { const k = { title_en: 'title_vi', instr_en: 'instr_vi', head_en: 'head_vi', note: 'note_vi', en: 'vi', source_note: 'source_note_vi' }[f]; return (o && ((App.lang === 'VI' && k && o[k]) || o[f])) || ''; });
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LET = ['A', 'B', 'C', 'D', 'E', 'F'], TONES = ['ā', 'á', 'ǎ', 'à'];
  const LOOK = { b: 'p', p: 'b', d: 't', t: 'd', g: 'k', k: 'g', j: 'q', q: 'j', z: 'c', c: 'z', zh: 'ch', ch: 'zh', sh: 's', s: 'sh', x: 'sh', n: 'l', l: 'n', f: 'h', h: 'f', ian: 'iang', in: 'ing', ing: 'in', ia: 'ie', ie: 'ia', iao: 'iu', iu: 'iao', iang: 'ian', iong: 'ing', i: 'ü', 'ü': 'i', 'üe': 'ie', 'üan': 'ian', 'ün': 'in' };
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* optional */ } } };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const pyOn = () => LS.get('vp_pinyin_v1', {}).workbook !== false;
  const sfxOn = () => LS.get('vp_sfx', true) !== false;
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const zhy = (s) => /[㐀-鿿]/.test(s || '');

  function seeded(seed) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }; }
  function soundOptions(page, ex, i) { // same recipe as the Workbook page: the right answer(s) + look-alike sounds + others from the pool
    const right = ex.answers[i], r = seeded(`${page.id}:${i}`), out = [...right];
    const add = (x) => { if (x && !out.includes(x) && (ex.pool || []).includes(x)) out.push(x); };
    right.forEach((a) => add(LOOK[a]));
    const rest = (ex.pool || []).filter((x) => !out.includes(x));
    while (out.length < 4 && rest.length) add(rest.splice(Math.floor(r() * rest.length), 1)[0]);
    for (let a = out.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [out[a], out[b]] = [out[b], out[a]]; }
    return out;
  }
  const skillOf = (p) => (p.audio || /^listening/i.test(p.title_en) ? 'listening' : /^reading/i.test(p.title_en) ? 'reading' : /^writing/i.test(p.title_en) ? 'writing' : 'pronunciation');

  const STUDY = ['text', 'table', 'syllables', 'flashcards', 'initials-finals', 'wordcards', 'combine', 'trace', 'image', 'sample'];
  // ------------------------------------------------------------------ page -> question items
  function itemsOfPage(page) {
    const ex = (page.blocks || []).find((b) => b.type === 'exercise');
    const base = { pageId: page.id, title: [page.title_en || '', page.title_zh || ''], vt: wbT(page, 'title_en'), audio: page.audio || null, note: wbT(ex, 'note'), skill: skillOf(page),
      instr: (page.blocks || []).filter((b) => b.type === 'text' && (b.en || b.zh)).map((b) => ({ head: [b.head_zh, wbT(b, 'head_en')].filter(Boolean).join(' '), en: wbT(b, 'en'), zh: b.zh || '' })) };
    if (!ex) { // a content page (Pronunciation rules, tables, syllables, flashcards, characters): played as a "Learn & Repeat" step
      const blocks = (page.blocks || []).filter((b) => STUDY.includes(b.type));
      return blocks.length ? [Object.assign({}, base, { id: `${page.id}:s`, n: '1', kind: 'study', blocks, answers: [], options: [] })] : [];
    }
    const mk = (i, o) => Object.assign({}, base, { id: `${page.id}:${i}`, n: String(i + 1) }, o);
    if (ex.kind === 'mcq') {
      return ex.questions.map((q, i) => mk(i, { kind: 'choice', n: q.n, promptZh: q.text || '', promptPy: q.pinyin || '', qText: q.q_text || '', qPy: q.q_py || '', image: q.image || '',
        shared: { image: ex.shared_image, palette: ex.palette, bank: ex.bank }, optsRow: !!ex.optsRow,
        options: (q.options || ex.options || []).map((o) => ({ key: o.k, t: o.t || '', p: o.p || '', img: o.img || '' })), answers: [ex.answers[i]] }));
    }
    if (ex.kind === 'fill') return ex.questions.map((q, i) => mk(i, { kind: 'fill', n: q.n, promptZh: q.text || '', promptPy: q.pinyin || '', placeholder: ex.placeholder || '✎', answers: [ex.answers[i]] }));
    if (ex.kind === 'dialogue') {
      return ex.pictures.map((src, i) => mk(i, { kind: 'choice', image: src, qText: 'Which dialogue fits the picture? 哪段对话与图片相符？', answers: [String(ex.answers[i])],
        options: ex.dialogues.map((d, di) => ({ key: String(di), t: d.map((l) => `${l.speaker}：${l.hanzi}`).join('\n'), p: d.map((l) => l.pinyin).filter(Boolean).join(' / '), img: '' })) }));
    }
    if (ex.kind === 'pair') {
      return ex.prompts.map((pr, i) => mk(i, { kind: 'choice', qText: 'Listen and choose what you hear. 听录音，选择你听到的音。', optsRow: true, answers: [String(ex.answers[i])], options: pr.map((o, k) => ({ key: String(k), t: o, p: '', img: '' })) }));
    }
    if (ex.kind === 'tones') {
      return ex.prompts.map((pr, i) => mk(i, { kind: 'choice', promptZh: pr, qText: 'Which tone do you hear? 你听到的是哪个声调？', optsRow: true, answers: [String(ex.answers[i])], options: TONES.map((m, k) => ({ key: String(k + 1), t: m, p: '', img: '' })) }));
    }
    if (ex.kind === 'initials' || ex.kind === 'finals') {
      return ex.prompts.map((pr, i) => mk(i, { kind: 'choice', promptZh: ex.kind === 'initials' ? `？ + ${pr}` : `${pr} + ？`, qText: ex.kind === 'initials' ? 'Listen and choose the initial. 听录音，选择声母。' : 'Listen and choose the final. 听录音，选择韵母。', optsRow: true,
        answers: ex.answers[i].slice(), options: soundOptions(page, ex, i).map((o) => ({ key: o, t: o, p: '', img: '' })) }));
    }
    return [];
  }

  // pages of a card: spec = "<sectionNo>.<pageId>" or "<sectionNo>.<Prefix>"
  function pagesOfSpec(lesson, spec) {
    const m = /^(\d+)\.(.+)$/.exec(spec || ''), wb = lesson.workbook; if (!m || !wb) return { pages: [], key: '' };
    const sec = (wb.sections || [])[+m[1] - 1]; if (!sec) return { pages: [], key: '' };
    let pages = m[2] === '*' ? sec.pages.slice() : sec.pages.filter((p) => p.id === m[2]);
    if (!pages.length) pages = sec.pages.filter((p) => String(p.title_en).startsWith(m[2] + ' ·'));
    return { pages, key: `${m[1]}:${m[2]}`, sec };
  }

  // ------------------------------------------------------------------ state
  const W = { host: null, lid: null, spec: null, key: '', back: '', items: [], i: 0, picked: null, val: '', locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, view: 'quiz', speed: 1, plays: 0, au: null, auSrc: '', lesson: null };
  const isEnd = () => W.i >= W.items.length - 1;
  const cur = () => W.items[W.i];
  const stopAudio = () => { if (W.au) { try { W.au.pause(); } catch (e) { /* ignore */ } } };
  const okOf = (it, v) => it.answers.some((a) => String(a).trim().toLowerCase() === String(v).trim().toLowerCase());
  const answerText = (it) => {
    if (it.kind === 'fill') return it.answers[0];
    const key = W.picked != null && it.answers.includes(W.picked) ? W.picked : it.answers[0];   // several readings accepted: name the one chosen
    const o = it.options.find((x) => x.key === key);
    return o ? (o.t || o.key).split('\n')[0] : it.answers[0];
  };
  function start() {
    stopAudio(); W.au = null; W.auSrc = ''; W.study = W.items.every((x) => x.kind === 'study');
    Object.assign(W, { i: 0, picked: null, val: '', locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, view: 'quiz', plays: 0 }); PX.begin(W);
    paint();
  }
  function settle(user) {
    const it = cur(); W.ok = okOf(it, user);
    W.results.push({ it, ok: W.ok });
    if (W.ok) W.xp = PX.add(W.xp, true, W); else { W.hearts = Math.max(0, W.hearts - 1); W.xp = PX.add(W.xp, false, W); if (W.hearts <= 0 && W.endAt < 0) W.endAt = W.i; }
    if (App.practiceSfx) App.practiceSfx.play(W.ok);
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      questionId: `gen:${W.lid}:wb:${it.id}`.slice(0, 190), lessonId: W.lid, skill: it.skill, isCorrect: W.ok, prompt: `${it.title[0]} #${it.n}`.slice(0, 200), options: (it.options || []).map((o) => o.t || o.key).slice(0, 6), correctAnswer: answerText(it), userAnswer: String(user), ...PX.stamp(W) }) })
      .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    paint();
  }
  function pick(key) { if (W.locked) return; W.picked = key; W.locked = true; settle(key); }
  function checkFill() { if (W.locked || !String(W.val).trim()) return; W.locked = true; settle(W.val); }
  const saveQ = () => { W.st[W.i] = cur().kind === 'study' ? { picked: null, val: '', locked: true, ok: true } : { picked: W.picked, val: W.val, locked: W.locked, ok: W.ok }; };
  function next() {
    if (!W.locked && cur().kind !== 'study') return; saveQ();
    if (isEnd()) { stopAudio(); W.view = 'result'; if (W.results.length === W.items.filter((x) => x.kind !== 'study').length && W.endAt < 0) H.add('wbd', W.lid, W.key); paint(); return; }
    W.i += 1; Object.assign(W, W.st[W.i] || { picked: null, val: '', locked: false, ok: false }); syncAudio(); paint();
  }
  function prev() { if (W.i <= 0) return; saveQ(); W.i -= 1; Object.assign(W, W.st[W.i] || { picked: null, val: '', locked: false, ok: false }); syncAudio(); paint(); }
  // One recording often serves several questions: it keeps playing across Next / Previous and only stops when the next
  // question uses a different recording. The speaker button: 1st click = play, 2nd = pause, 3rd = resume, two quick clicks = restart.
  const srcOf = (it) => (it && it.audio ? `/assets/lessons/${W.lid}/audio/${it.audio}.mp3` : '');
  const isPlaying = () => !!(W.au && !W.au.paused && !W.au.ended && W.auSrc === srcOf(cur()));
  function syncAudio() { if (srcOf(cur()) !== W.auSrc) { stopAudio(); W.au = null; W.auSrc = ''; W.plays = 0; } }
  function setBtn() {
    const b = W.host && W.host.querySelector('.lp-bigplay'); if (!b) return;
    const on = isPlaying(); b.textContent = on ? '⏸' : '🔊'; b.classList.toggle('playing', on); b.setAttribute('aria-label', on ? 'Pause audio' : 'Play audio');
  }
  const mmss = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  function seekUi() {            // keep the seek bar + times in step with the recording (not while the learner is dragging it)
    const au = W.au, r = W.host && W.host.querySelector('.wp-seek'); if (!r || !au || W.auSrc !== srcOf(cur())) return;
    const d = isFinite(au.duration) ? au.duration : 0;
    if (!W.seeking) r.value = d ? Math.round((au.currentTime / d) * 1000) : 0;
    r.style.setProperty('--p', `${r.value / 10}%`);
    const t = W.host.querySelector('.wp-tcur'), e = W.host.querySelector('.wp-tdur'); if (t) t.textContent = mmss(au.currentTime); if (e) e.textContent = mmss(d);
  }
  function ensureAudio() {
    const src = srcOf(cur());
    if (!W.au || W.auSrc !== src) {
      stopAudio(); W.au = new Audio(src); W.auSrc = src; W.plays = 0;
      W.au.preload = 'metadata';
      ['play', 'pause', 'ended'].forEach((ev) => W.au.addEventListener(ev, setBtn));
      ['timeupdate', 'loadedmetadata', 'durationchange', 'ended'].forEach((ev) => W.au.addEventListener(ev, seekUi));
    }
    return W.au;
  }
  function playAudio() {
    const it = cur(); if (!it.audio) return;
    const au = ensureAudio(), now = Date.now(), dbl = now - (W.lastClick || 0) < 380; W.lastClick = now;
    const go = () => au.play().then(() => { W.plays += 1; }).catch(() => { if (App.showToast) App.showToast('Audio could not be played.'); });
    au.playbackRate = W.speed;
    if (dbl) { au.currentTime = 0; go(); return; }                 // two quick clicks: listen again from the start
    if (!au.paused && !au.ended) { au.pause(); return; }           // playing -> pause
    if (au.ended) au.currentTime = 0;                              // finished -> play again from the start
    go();                                                          // paused / new -> play (resumes where it stopped)
  }

  // ------------------------------------------------------------------ views
  const hearts = () => `<span class="vp-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < W.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  const audioPanel = () => `<div class="lp-audio2"><img class="lp-mas2" src="/assets/practice/l-mas-q2.png" alt=""><button type="button" class="lp-bigplay ${isPlaying() ? 'playing' : ''}" data-wp="play" aria-label="Play audio">${isPlaying() ? '⏸' : '🔊'}</button>
      <div class="lp-wavebars" aria-hidden="true">${Array.from({ length: 34 }, (_, k) => `<i style="height:${8 + Math.round(Math.abs(Math.sin(k * 0.7) * Math.cos(k * 0.23)) * 56)}px"></i>`).join('')}</div>
      <div class="lp-speed v"><button type="button" class="${W.speed === 0.75 ? 'on' : ''}" data-wp="speed" data-s="0.75">0.75x</button><button type="button" class="${W.speed === 1 ? 'on' : ''}" data-wp="speed" data-s="1">1x</button></div>
      <div class="wp-seekrow"><span class="wp-tcur">0:00</span><input type="range" class="wp-seek" data-wp="seek" min="0" max="1000" step="1" value="0" aria-label="Audio position · 音频进度 · Vị trí phát"><span class="wp-tdur">0:00</span></div></div>`;
  const audioPanelInit = () => { if (cur().audio) { ensureAudio(); setTimeout(seekUi, 0); } };
  // ------------------------------------------------------------------ the task ("đề bài"): what the learner has to DO, in plain words
  // Derived from the shape of the exercise (audio? pictures? word bank? blank in the sentence? typed answer?), so it is right for every lesson.
  const BLANK = /[（(]\s*[）)]|[（(][\s　]+[）)]|_{2,}/;
  function taskOf(it) {
    const opts = it.options || [];
    const sh = it.shared || {}, pics = !!(sh.palette || opts.some((o) => o.img)), bank = !!sh.bank, hasBlank = BLANK.test(it.promptZh || '');
    const letters = opts.length ? `${opts[0].key}–${opts[opts.length - 1].key}` : 'A–C';
    const T3 = (en, zh, vi) => ({ en, zh, vi });
    if (it.kind === 'fill') return T3('Type the ONE missing Chinese character that completes the sentence (the pinyin of the missing character is given above the blank). Then press Check.', '在空格处输入所缺的一个汉字（拼音已给出），然后点击“检查”。', 'Gõ MỘT chữ Hán còn thiếu để hoàn thành câu (đã cho pinyin của chữ cần điền). Sau đó bấm “Kiểm tra”.');
    if (it.audio && pics && !it.qText) return T3(`Listen to the recording. Choose the picture (${letters}) that matches what you hear. Each dialogue is played twice.`, `听录音，选择与所听内容最匹配的图片（${letters}）。每段听两次。`, `Nghe bản ghi âm, chọn bức tranh (${letters}) khớp với nội dung nghe được. Mỗi đoạn được đọc 2 lần.`);
    if (it.audio && it.kind === 'choice' && opts.every((o) => o.t && !o.img) && !hasBlank) return T3(`Listen to the recording, then choose the correct answer (${letters}) to the question. Each passage is played twice.`, `听录音，回答问题，选择正确答案（${letters}）。每段听两次。`, `Nghe bản ghi âm rồi chọn đáp án đúng (${letters}) cho câu hỏi. Mỗi đoạn được đọc 2 lần.`);
    if (it.qText && /listen and choose what you hear|which tone|choose the initial|choose the final|which dialogue/i.test(it.qText)) return T3(it.qText.split(/ (?=[一-鿿])/)[0], '', '');
    if (sh.palette && !it.audio) return T3('Read the sentence. Choose the picture (A–D) that matches it best. Each picture is used once.', '读句子，选择与句子最匹配的图片（A–D）。每张图片只用一次。', 'Đọc câu, chọn bức tranh (A–D) khớp nhất với câu đó. Mỗi bức tranh chỉ dùng một lần.');
    if (bank && opts.every((o) => !o.t)) return T3('Read the sentence below. From the list above, choose the sentence (A–F) that is its best reply or match. Each letter is used once.', '读下面的句子，从上面的选项中选出最合适的回应或对应句子（A–F）。每个选项只用一次。', 'Đọc câu bên dưới. Trong danh sách phía trên, chọn câu (A–F) đáp lại hoặc khớp nhất với câu đó. Mỗi chữ cái chỉ dùng một lần.');
    if (hasBlank && opts.length) return T3('Read the sentence. Choose the word that best fills the blank ( ).', '读句子，选择最合适的词语填入括号（ ）中。', 'Đọc câu, chọn từ thích hợp nhất để điền vào chỗ trống ( ).');
    if (it.qText && it.promptZh) return T3('Read the passage, then choose the correct answer (A–C) to the question marked ★.', '阅读短文，回答带★的问题，选择正确答案。', 'Đọc đoạn văn rồi chọn đáp án đúng (A–C) cho câu hỏi có dấu ★.');
    if (it.image && opts.length) return T3(`Look at the picture. Choose the correct answer (${letters}).`, `看图，选择正确答案（${letters}）。`, `Nhìn hình, chọn đáp án đúng (${letters}).`);
    if (it.promptZh && opts.length) return T3(`Read it and choose the correct answer (${letters}).`, `读一读，选择正确答案（${letters}）。`, `Đọc và chọn đáp án đúng (${letters}).`);
    return null;
  }
  const taskHtml = (it) => {
    const t = taskOf(it); if (!t) return '';
    const vi = App.lang === 'VI' && t.vi ? t.vi : '';
    return `<div class="wp-task" data-no-i18n><b>📝 ${vi ? 'Đề bài' : 'Task'} · 题目要求</b><p>${esc(vi || t.en)}</p>${t.zh ? `<p class="zh">${esc(t.zh)}</p>` : ''}</div>`;
  };

  function promptHtml(it) {
    const sh = it.shared || {};
    const shared = `${sh.image ? `<img class="w2-shared" src="/assets/${esc(sh.image)}" alt="Pictures">` : ''}${sh.palette ? `<div class="w2-palette">${sh.palette.map((o) => `<figure><img src="/assets/${esc(o.img)}" alt="${esc(o.k)}" loading="lazy"><figcaption>${esc(o.k)}</figcaption></figure>`).join('')}</div>` : ''}${sh.bank ? `<div class="w2-bank">${sh.bank.map((o) => `<div><b>${esc(o.k)}</b><span class="zh">${esc(o.t)}</span>${pyOn() && o.p ? `<small>${esc(o.p)}</small>` : ''}</div>`).join('')}</div>` : ''}`;
    const zh = it.promptZh ? `<div class="rp-sentbox"><span class="rp-big">${esc(it.promptZh).split('\n').join('<br>')}</span>${pyOn() && it.promptPy ? `<small>${esc(it.promptPy).split(' / ').join('<br>')}</small>` : ''}</div>` : '';
    const img = it.image ? `<img class="wp-qimg" src="/assets/${esc(it.image)}" alt="Question ${esc(it.n)}">` : '';
    const sub = it.qText ? `<div class="lp-qq rp-c"><span>${esc(it.qText)}</span>${pyOn() && it.qPy ? `<small>${esc(it.qPy)}</small>` : ''}</div>` : '';
    return `${shared}${zh}${img}${sub}`;
  }
  function optionsHtml(it) {
    if (it.kind === 'fill') return `<div class="wp-fillrow"><input class="wp-fill ${W.locked ? (W.ok ? 'ok' : 'bad') : ''}" data-wp="val" type="text" autocomplete="off" placeholder="${esc(it.placeholder)}" value="${esc(W.val)}" ${W.locked ? 'disabled' : ''}>${W.locked ? '' : '<button type="button" class="lp-check" data-wp="check">✔ Check 检查</button>'}</div>`;
    return `<div class="lp-opts2 ${it.optsRow ? 'wp-row' : ''}">${it.options.map((o, k) => {
      const okKey = it.answers.includes(W.picked) ? W.picked : it.answers[0];   // the book accepts several readings: highlight only the one that matters
      const right = W.locked && o.key === okKey, wrong = W.locked && o.key === W.picked && !it.answers.includes(o.key);
      return `<button type="button" class="lp-o2 ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-wp="pick" data-k="${esc(o.key)}" ${W.locked ? 'disabled' : ''}><i class="lp-radio ${right || wrong ? 'on' : ''}"></i><b class="lp-let2">${/^[A-F]$/.test(o.key) ? o.key : LET[k]}.</b>
        ${o.img ? `<img class="mcq-oimg" src="/assets/${esc(o.img)}" alt="${esc(o.key)}" loading="lazy">` : ''}<span class="lp-otw"><span class="lp-ot2 ${zhy(o.t) ? 'zh' : ''}">${esc(o.t).split('\n').join('<br>')}</span>${pyOn() && o.p ? `<small>${esc(o.p)}</small>` : ''}</span>${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`;
    }).join('')}</div>`;
  }
  function frame(body) {
    const it = cur(), N = W.items.length, nn = String(W.i + 1).padStart(2, '0'), pct = Math.round((W.i + (W.locked ? 1 : 0)) / N * 100), L0 = W.lesson;
    const segs = W.items.map((_, k) => { const s = k === W.i ? { locked: W.locked, ok: W.ok } : W.st[k]; if (W.items[k].kind === 'study') return `<i class="lp-seg ${k === W.i ? 'cur' : ''} ${W.st[k] ? 'ok' : ''}"></i>`; return `<i class="lp-seg ${k === W.i ? 'cur' : ''} ${s && s.locked ? (s.ok ? 'ok' : 'bad') : ''}"></i>`; }).join('');
    const wrong = W.results.filter((r) => !r.ok).length, name = `${esc(it.vt || it.title[0])}${it.title[1] ? ' · ' + esc(it.title[1]) : ''}`;
    const instr = it.instr.map((t) => `<div class="wp-ins">${t.head ? `<b>${esc(t.head)}</b>` : ''}<p>${esc(t.en).split('\n').join('<br>')}</p><p class="zh">${esc(t.zh).split('\n').join('<br>')}</p></div>`).join('');
    return `<div class="vp"><div class="lh-topbar" data-no-i18n>${H.backBtn(W.back, 'data-wp="exit"')}<div class="vp-crumb">🏠 › <b>HSK ${esc(W.lid.match(/hsk3c(\d)/)[1])}</b> / <a href="${W.back}">${esc(L('Workbook', 'Sách bài tập'))} 练习册</a></div></div>
      <div class="vp-head q"><h1 class="vp-ptitle">Workbook · 练习册</h1><p>Lesson ${String(L0.lessonNo).padStart(2, '0')} · ${esc(L0.titleZh)} — ${esc(L('exercises from the Workbook.', 'bài tập trong sách bài tập.'))} 来自练习册的练习。</p></div>
      <div class="vp-grid q"><div>
        <div class="lp-top"><span class="vp-pill">📘 Lesson ${String(L0.lessonNo).padStart(2, '0')}</span>${W.study ? '' : `<span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ ${W.xp} pts</span>`}
          <button type="button" class="vp-exit sm" data-wp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-wp="exit">⎘ Exit 退出</button></div>
        <div class="lp-moderow"><span class="lp-spill"><img class="vp-ic" src="/assets/practice/${it.audio ? 'l-ic-head2' : 'c-ic-book'}.png" alt="">${name}</span><span class="lp-qseg">${it.kind === 'study' ? 'Step' : 'Question'} ${nn} / ${N}<span class="lp-segs">${segs}</span></span></div>
        ${body}<div class="vp-navrow"><button type="button" class="vp-prevbtn" data-wp="prev" ${W.i === 0 ? 'disabled' : ''}>‹ ${it.kind === 'study' ? 'Previous step 上一步' : 'Previous question 上一题'}</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">${esc(L('Workbook progress', 'Tiến độ sách bài tập'))} · 练习进度</h3><div class="lp-lpill">Lesson ${String(L0.lessonNo).padStart(2, '0')} · ${esc(L0.titleZh)}</div><div class="lp-qrow"><b>${it.kind === 'study' ? 'Step' : 'Question'} ${nn} / ${N}</b><span>${pct}%</span></div><div class="vp-mbar"><i style="width:${pct}%"></i></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-bulb.png" alt="">${esc(L('Exercise guide', 'Hướng dẫn bài tập'))} · 练习说明</h3>${instr || (it.kind === 'study' ? `<div class="wp-ins"><p>${esc(L('Tap a card or the ▶ button to hear it, then repeat aloud.', 'Chạm vào thẻ hoặc nút ▶ để nghe, rồi đọc theo.'))}</p><p class="zh">点击卡片或 ▶ 收听，然后跟读。</p></div>` : `<div class="wp-ins"><p>${esc(L('Choose an answer and it is checked right away.', 'Chọn đáp án, hệ thống sẽ kiểm tra ngay.'))}</p><p class="zh">选择答案后自动检查。</p></div>`)}${it.note ? `<div class="wp-note">ℹ ${esc(it.note)}</div>` : ''}</div>
        ${W.study ? '' : `<div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-clip.png" alt="">Review · 复习</h3><div class="lp-rv"><b>${wrong}</b> question${wrong === 1 ? '' : 's'} to review</div></div>`}
        <label class="vp-pyt bar lp-py" data-wp="pytoggle"><input type="checkbox" ${pyOn() ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>
      </aside></div></div>`;
  }

  // ---- "Learn & Repeat" content blocks, drawn in the Practice look (pronunciation rules, word lists, syllables, picture cards, characters)
  const sayBtn = (t, cls) => `<button type="button" class="${cls || 'lp-play'}" data-wp="say" data-t="${esc(t)}" aria-label="Listen">${cls === 'wp-tile' ? '' : '▶'}</button>`;
  const hasZh = (t) => /[㐀-鿿]/.test(t || '');
  const study = {
    text: (b) => `<div class="rp-pass wp-rule">${b.head_zh || b.head_en ? `<b>${esc([b.head_zh, wbT(b, 'head_en')].filter(Boolean).join(' '))}</b>` : ''}<p>${esc(b.en || '').split('\n').join('<br>')}</p><p class="zh">${esc(b.zh || '').split('\n').join('<br>')}</p></div>`,
    table: (b) => `${instr(b)}<div class="wp-tbl"><div class="wp-tr head">${b.head.map((h) => `<span>${esc(h)}</span>`).join('')}<span></span></div>${b.rows.map((r) => `<div class="wp-tr"><b class="zh">${esc(r[0])}</b><span>${esc(r.slice(1).join('  '))}</span>${sayBtn(hasZh(r[0]) ? r[0] : r[1])}</div>`).join('')}</div>`,
    syllables: (b) => `${instr(b)}${b.rows.map((r) => `<div class="wp-tiles">${r.map((x) => `<button type="button" class="wp-tile" data-wp="say" data-t="${esc(x)}">${esc(x)}<i>🔊</i></button>`).join('')}</div>`).join('')}`,
    flashcards: (b) => `${instr(b)}<div class="wp-fcs">${b.cards.map((c) => `<button type="button" class="wp-fc" data-wp="say" data-t="${esc(c.hanzi || c.pinyin)}"><span class="wp-fci"><img src="/assets/${esc(c.image)}" alt="${esc(c.pinyin)}" loading="lazy"></span><b>${esc(c.pinyin)}</b><i class="zh">${esc(c.hanzi || '')}</i>${c.meaning ? `<small>${esc(c.meaning)}</small>` : ''}<em>🔊</em></button>`).join('')}</div>`,
    'initials-finals': (b) => `${instr(b)}<div class="wp-if"><div><h4>Initials 声母</h4><div class="wp-chips">${b.initials.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div><div><h4>Finals 韵母</h4>${b.finals.map((r) => `<div class="wp-chips">${r.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`).join('')}</div></div>`,
    sample: (b) => `${instr(b)}<div class="w2-samples">${b.rows.map((r) => `<div class="w2-sample"><span class="w2-sn">${esc(r.n)}</span>${r.img ? `<img src="/assets/${esc(r.img)}" alt="Picture ${esc(r.n)}" loading="lazy">` : ''}<div class="w2-sb">${r.word ? `<div class="w2-sw">Use 用词: <b class="zh">${esc(r.word)}</b></div>` : ''}${r.prompt ? `<div class="zh w2-sp">${esc(r.prompt)}</div>` : ''}<details><summary>${esc(L('Show sample answer', 'Xem đáp án mẫu'))} 参考答案</summary><div class="zh w2-sa">${esc(r.sample)}</div></details></div></div>`).join('')}</div>`,
    wordcards: (b) => `${instr(b)}<div class="wp-tiles">${b.cards.map((c) => `<button type="button" class="wp-tile" data-wp="say" data-t="${esc(c.zh)}"><span class="zh">${esc(c.zh)}</span><small>${esc(c.py || '')}</small><i>🔊</i></button>`).join('')}</div>`,
    combine: (b) => `${instr(b)}<div class="wp-combos">${b.rows.map((r) => `<div class="wp-combo"><span class="zh">${esc(r.a[0])}<small>${esc(r.a[1])}</small></span><i>+</i><span class="zh">${esc(r.b[0])}<small>${esc(r.b[1])}</small></span><i>→</i><button type="button" class="zh res" data-wp="say" data-t="${esc(r.r[0])}">${esc(r.r[0])}<small>${esc(r.r[1])}</small></button></div>`).join('')}</div>`,
    trace: (b) => `${instr(b)}<div class="wp-trace">${b.rows.map((r) => `<div class="wp-trow"><button type="button" class="big zh" data-wp="say" data-t="${esc(r.ch)}">${esc(r.ch)}</button><div><b class="zh">${esc(r.word)}</b><span class="zh">${esc(r.sent)}</span></div></div>`).join('')}</div>`,
    image: (b) => `<figure class="wp-fig"><a href="/assets/${esc(b.src)}" target="_blank" rel="noopener"><img src="/assets/${esc(b.src)}" alt="${esc(b.alt || 'Workbook page')}" loading="lazy" onerror="this.closest('figure').style.display='none'"></a>${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>`,
  };
  function instr(b) { return b.instr_zh || b.instr_en ? `<div class="lp-qq rp-c wp-instr"><span>${esc(wbT(b, 'instr_en'))}</span><small class="zh">${esc(b.instr_zh || '')}</small></div>` : ''; }
  const studyHtml = (it) => it.blocks.map((b) => (study[b.type] ? study[b.type](b) : '')).join('');
  function quiz() {
    const it = cur(), done = W.locked;
    if (it.kind === 'study') {
      const foot = `<button type="button" class="lp-check" data-wp="next">${isEnd() ? 'Finish 完成' : 'Next 下一步'} →</button>`;
      return frame(`<div class="lp-card"><h2 class="lp-h">Learn &amp; Repeat · 学习与跟读</h2>${it.audio ? audioPanel() : ''}${studyHtml(it)}<div class="lp-foot">${foot}</div></div>`);
    }
    const fb = done ? `<div class="lp-fb ${W.ok ? 'ok' : 'bad'}">${W.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
      <div class="gp-cft"><b><i class="vp-fbi">${W.ok ? '✓' : '✕'}</i> ${W.ok ? 'Correct! 回答正确' : 'Not quite! 再接再厉'} <span class="cp-hz">${esc(answerText(it))}</span></b>${W.endAt === W.i ? '<div><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small></div>' : ''}</div></div>` : '';
    const foot = done ? `<button type="button" class="lp-check" data-wp="next">${isEnd() ? 'See results 查看结果' : 'Next question 下一题'} →</button>` : (it.kind === 'fill' ? '' : '<div class="lp-auto">Choose an answer and it is checked right away. 选择答案后自动检查</div>');
    return frame(`<div class="lp-card"><h2 class="lp-h">Question ${esc(it.n)} · 第${esc(it.n)}题</h2>${taskHtml(it)}${it.audio ? audioPanel() : ''}${promptHtml(it)}${optionsHtml(it)}${fb}<div class="lp-foot">${foot}</div></div>`);
  }
  function result() {
    if (W.study) return `<div class="vp"><div class="vp-card vp-sum">${mascot('success', 140)}<h2>Well done! 学完了</h2><p>${W.items.length} ${W.items.length === 1 ? 'step' : 'steps'} completed. 已完成学习。</p><div class="vp-lbtns"><button type="button" class="vp-btn" data-wp="again">↻ Study again</button><a class="vp-btn main" href="${W.back}">‹ Back to Workbook</a></div></div></div>`;
    const n = W.results.length, ok = W.results.filter((r) => r.ok).length, r = n ? ok / n : 0, out = W.endAt >= 0;
    const wrong = W.results.filter((x) => !x.ok).map((x) => x.it);
    const rows = wrong.map((it) => `<div class="vp-wrow"><b class="gp-zh">${esc(it.title[0].split(' (')[0])} #${esc(it.n)} → ${esc(answerText(it))}</b></div>`).join('');
    return `<div class="vp"><div class="vp-card vp-sum">${mascot(out ? 'too_hard' : r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard', 140)}
      <h2>${ok} / ${n} correct 答对</h2><p>${Math.round(r * 100)}% · ${W.xp} XP</p>${out ? '<p class="vp-outmsg">💔 Out of hearts! 爱心用完了。XP was reset to 0 — start a new attempt to earn XP again. 经验已归零，重新开始练习可再次获得经验。</p>' : ''}
      ${wrong.length ? `<h3>Review your mistakes 错题回顾</h3><div class="vp-wlist">${rows}</div>` : '<p>🌟 Perfect round! 全部答对！</p>'}
      <div class="vp-lbtns"><button type="button" class="vp-btn ${out ? 'main' : ''}" data-wp="again">↻ ${out ? 'Start again 重新开始' : 'Try again'}</button><a class="vp-btn main" href="${W.back}">‹ Back to Workbook</a></div></div></div>`;
  }
  function paint() {
    if (!W.host) return;
    W.host.innerHTML = loc(W.view === 'result' ? result() : quiz());
    if (W.view === 'quiz') audioPanelInit();
    if (App.practiceLayout) { try { App.practiceLayout.mobile(W.host); } catch (e) { /* optional */ } }
    const R = App.practiceResume; if (R) { try { if (W.view === 'quiz') R.save(tag(), snap()); else if (W.view === 'result') R.clear(tag()); } catch (e) { /* resuming is optional */ } }
  }


  // ---- Pause & continue, exactly as on the Practice screens (practice-resume.js): the open set is auto-saved in this browser;
  // Exit asks "Save & Exit / Exit Without Saving / Keep Learning"; opening the card again offers "Continue" or "Start Over".
  const tag = () => `wb|${W.lid}|${W.key}`;
  const answeredN = () => (W.study ? W.i : W.results.length);
  const snap = () => ({ view: 'quiz', qs: W.items.map((x) => x.id), i: W.i, picked: W.picked, val: W.val, locked: W.locked, ok: W.ok, hearts: W.hearts, xp: W.xp,
    results: W.results.map((r) => ({ id: r.it.id, ok: r.ok })), st: W.st, endAt: W.endAt, sid: W.sid, seq: W.seq, speed: W.speed, answeredCount: answeredN() });
  function restore(d) {
    const byId = new Map(W.items.map((x) => [x.id, x]));
    if (!d || !Array.isArray(d.qs) || d.qs.length !== W.items.length || !d.qs.every((id) => byId.has(id))) { start(); return; }
    stopAudio(); W.au = null; W.auSrc = '';
    Object.assign(W, { i: d.i || 0, picked: d.picked == null ? null : d.picked, val: d.val || '', locked: !!d.locked, ok: !!d.ok, hearts: d.hearts == null ? PracticeXP.HEARTS : d.hearts, xp: d.xp || 0,
      results: (d.results || []).map((r) => ({ it: byId.get(r.id), ok: r.ok })).filter((r) => r.it), st: d.st || {}, endAt: d.endAt == null ? -1 : d.endAt, sid: d.sid, seq: d.seq || 0, view: 'quiz', plays: 0, study: W.items.every((x) => x.kind === 'study') });
    if (W.locked) next(); else paint();
  }
  const info = () => ({ title: `Lesson ${String(W.lesson.lessonNo).padStart(2, '0')} · ${W.lesson.titleZh || ''}`, skill: 'Workbook 练习册', mode: (cur().title[0] || '').slice(0, 40), n: W.i + 1, total: W.items.length, answered: answeredN() });
  function leave() { stopAudio(); location.hash = W.back.replace(/^#/, ''); }
  function exitAsk() {
    const R = App.practiceResume;
    if (!R || !answeredN()) { leave(); return; }                       // nothing answered yet: nothing to save
    R.confirmExit(info(), { onSave: () => { R.save(tag(), snap()); leave(); }, onDiscard: () => { R.clear(tag()); leave(); } });
  }

  // ------------------------------------------------------------------ events
  function onClick(e) {
    const el = e.target.closest('[data-wp]'); if (!el || el.disabled || !W.host.contains(el)) return;
    switch (el.dataset.wp) {
      case 'pick': pick(el.dataset.k); break;
      case 'check': checkFill(); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'play': playAudio(); break;
      case 'say': { const t = el.dataset.t || ''; if (/[㐀-鿿]/.test(t) || !App.sayToned) { if (App.playAudio) App.playAudio(t); } else App.sayToned(t); break; }
      case 'speed': W.speed = Number(el.dataset.s) || 1; if (W.au) W.au.playbackRate = W.speed; paint(); break;
      case 'again': start(); break;
      case 'sfx': LS.set('vp_sfx', !sfxOn()); if (sfxOn() && App.practiceSfx) App.practiceSfx.play(true); paint(); break;
      case 'pytoggle': { e.preventDefault(); const o = LS.get('vp_pinyin_v1', {}); o.workbook = !pyOn(); LS.set('vp_pinyin_v1', o); paint(); break; }
      case 'exit': e.preventDefault(); exitAsk(); break;
      default: break;
    }
  }
  function onInput(e) {
    const d = e.target.dataset || {};
    if (d.wp === 'val') W.val = e.target.value;
    if (d.wp === 'seek') { const au = ensureAudio(), dur = isFinite(au.duration) ? au.duration : 0; W.seeking = true; if (dur) au.currentTime = (e.target.value / 1000) * dur; seekUi(); }
  }
  function onSeekEnd(e) { if (e.target.dataset && e.target.dataset.wp === 'seek') { W.seeking = false; seekUi(); } }
  function onKey(e) { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.wp === 'val') { W.val = e.target.value; checkFill(); } }

  App.renderWorkbookPlayer = async function (container, id, spec) {
    container.innerHTML = `<div class="loading-spinner">Loading…</div>`;
    let lesson; try { lesson = await H.loadLesson(id); } catch (e) { container.innerHTML = '<div class="app-card">Lesson not found.</div>'; return; }
    App.activeLesson = lesson;
    const { pages, key } = pagesOfSpec(lesson, spec), items = [].concat(...pages.map(itemsOfPage));
    if (!items.length) { location.replace(`#/lesson/${id}/workbook`); return; }
    H.add('wbs', id, key);
    Object.assign(W, { host: container, lid: id, spec, key, items, lesson, back: `#/lesson/${id}/workbook` });
    if (!container._wp) { container._wp = true; container.addEventListener('click', onClick); container.addEventListener('input', onInput); container.addEventListener('change', onSeekEnd); container.addEventListener('keydown', onKey); }
    window.addEventListener('hashchange', stopAudio, { once: true });
    const R = App.practiceResume, saved = R ? R.load(tag()) : null;
    if (!saved) { start(); return; }
    Object.assign(W, { results: [], i: 0, locked: false, study: false, view: 'quiz' });
    container.innerHTML = `<div class="lh-page">${H.backBtn(W.back, 'data-wp="exit"')}</div>`;   // shown behind the dialog (Cancel leaves it here)
    R.ask({ title: `Lesson ${String(lesson.lessonNo).padStart(2, '0')} · ${lesson.titleZh || ''}`, skill: 'Workbook 练习册', mode: (items[0].title[0] || '').slice(0, 40), answered: saved.answered, total: items.length, at: saved.at },
      { onContinue: () => restore(saved.data), onRestart: () => { R.clear(tag()); start(); } });
  };
  App.wbPlayer = { itemsOfPage, pagesOfSpec, hasExercise: (page) => !!(page.blocks || []).some((b) => b.type === 'exercise') };

  const CSS = `.wp-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}.wp-qimg{display:block;max-width:100%;max-height:340px;margin:0 auto 12px;border-radius:16px}
  .wp-qn{display:inline-grid;place-items:center;min-width:28px;height:28px;border-radius:50%;background:#EDE3FF;color:#6D28D9;font-size:14px;margin-left:8px;vertical-align:middle}
  .wp-fillrow{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0}.wp-fill{flex:1;min-width:180px;font-size:30px;font-family:var(--font-chinese,inherit);text-align:center;border:2px solid #DDD0FA;border-radius:16px;padding:10px 14px}.wp-fill.ok{border-color:#22C55E;background:#EAFBF0}.wp-fill.bad{border-color:#F87171;background:#FEF0F0}
  .wp-ins{margin-bottom:8px;font-size:14px;color:#3B2A66}.wp-ins p{margin:2px 0}.wp-note{margin-top:8px;padding:8px 10px;border-radius:12px;background:#FFF7ED;color:#7C2D12;font-size:12.5px;font-weight:600}
  .lp-moderow{flex-wrap:wrap;gap:8px}.lp-spill{white-space:normal;min-width:0;max-width:100%;line-height:1.25}.vp-crumb{white-space:normal}
  .wp-rule{margin-bottom:12px}.wp-rule p{margin:4px 0;font-size:15px;color:#3B2A66}.wp-rule p.zh{font-size:20px;font-weight:700;color:#2D1B4E}.wp-instr{margin:6px 0 12px}
  .wp-tbl{display:grid;gap:8px;margin-bottom:14px}.wp-tr{display:grid;grid-template-columns:minmax(90px,.8fr) minmax(0,2fr) 40px;gap:12px;align-items:center;padding:10px 14px;border-radius:16px;background:#F8F5FF}.wp-tr.head{background:transparent;font-weight:800;color:#6B5B8E;font-size:13px;padding-top:0;padding-bottom:0;grid-template-columns:minmax(90px,.8fr) minmax(0,2fr) 40px}.wp-tr b{font-size:26px;color:#2D1B4E}.wp-tr span{font-size:15px;color:#3B2A66}
  .wp-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;margin-bottom:12px}.wp-tile{position:relative;display:grid;gap:2px;justify-items:center;padding:14px 8px;border-radius:18px;border:2px solid #E5DEF7;background:#fff;cursor:pointer;font-size:22px;font-weight:800;color:#2D1B4E}.wp-tile:hover{border-color:#7C3AED;background:#F6F1FF}.wp-tile i{font-style:normal;font-size:13px;opacity:.6}.wp-tile small{font-size:13px;color:#6B5B8E}
  .wp-fcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-bottom:12px}.wp-fc{display:grid;gap:3px;justify-items:center;text-align:center;padding:10px;border-radius:20px;border:2px solid #E5DEF7;background:linear-gradient(180deg,#fff,#F8F5FF);cursor:pointer}.wp-fc:hover{border-color:#7C3AED}.wp-fci{display:block;width:100%;aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:#F1E8FF}.wp-fci img{width:100%;height:100%;object-fit:cover;display:block}.wp-fc b{font-size:18px;color:#6D28D9}.wp-fc i{font-style:normal;font-size:26px;font-weight:800;color:#2D1B4E}.wp-fc small{color:#6B5B8E;font-size:13px}.wp-fc em{font-style:normal;font-size:13px;opacity:.6}
  .wp-if{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.wp-if h4{margin:0 0 6px;color:#2D1B4E}.wp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.wp-chips span{min-width:38px;text-align:center;padding:6px 10px;border-radius:12px;background:#F1E8FF;color:#4C1D95;font-weight:800}
  .wp-combos,.wp-trace{display:grid;gap:10px}.wp-combo{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 14px;border-radius:16px;background:#F8F5FF;font-size:26px}.wp-combo small{display:block;font-size:12px;color:#6B5B8E}.wp-combo i{font-style:normal;color:#A78BFA}.wp-combo .res{border:0;background:#EDE3FF;border-radius:12px;padding:6px 14px;cursor:pointer;font-size:26px;font-weight:800}
  .wp-trow{display:flex;gap:14px;align-items:center;padding:10px 14px;border-radius:16px;background:#F8F5FF}.wp-trow .big{width:70px;height:70px;border-radius:16px;border:2px solid #DDD0FA;background:#fff;font-size:44px;cursor:pointer}.wp-trow div{display:grid}.wp-trow b{font-size:22px}.wp-fig img{max-width:100%;border-radius:14px}
  @media (max-width:640px){.wp-tr{grid-template-columns:1fr 36px}.wp-tr.head{display:none}.wp-tr span{grid-column:1}.wp-if{grid-template-columns:minmax(0,1fr)}}
  .lp-o2 .mcq-oimg{max-height:120px;border-radius:10px}.lp-o2 .lp-otw{white-space:normal;text-align:left}`;
  if (!document.getElementById('wp-style')) { const st = document.createElement('style'); st.id = 'wp-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
