// Foundation · Lesson 1 声母与韵母 — 3-step guided flow (1 Initials & Finals → 2 Four Tones → 3 Practice).
// Replaces the generic lesson page for foundation-l1 only; all data comes from the lesson record
// (pronunciation.initials_table / finals_table / tone_diagrams / reading_practice_table, readingExercises).
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.renderLessonDetailScreen) return;
  const ID = 'foundation-l1';
  const KEY = 'hanzii_f1_v1';
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const say = (t, rate) => { if (App.playAudio) App.playAudio(t, 'zh-CN', rate || 0.85); };

  // Audio helper only: a common syllable that sounds the initial (TTS cannot read a bare letter reliably).
  const SOUND = { b: '波', p: '坡', m: '摸', f: '佛', d: '得', t: '特', n: '讷', l: '勒', g: '哥', k: '科', h: '喝', j: '基', q: '欺', x: '希', zh: '知', ch: '吃', sh: '诗', r: '日', z: '资', c: '雌', s: '思', y: '衣', w: '乌' };
  // Same idea for finals: a zero-initial syllable that is exactly that final (yi, wu, yu, ...).
  Object.assign(SOUND, { i: '衣', u: '乌', 'ü': '鱼', er: '二', a: '啊', ia: '呀', ua: '蛙', o: '哦', uo: '窝', e: '鹅', ie: '耶', 'üe': '约', ai: '爱', uai: '歪', ei: '诶', uei: '威', ui: '威', ao: '熬', iao: '腰', ou: '欧', iou: '优', iu: '优', an: '安', ian: '烟', uan: '弯', 'üan': '冤', en: '恩', in: '因', uen: '温', un: '温', 'ün': '晕', ang: '昂', iang: '央', uang: '汪', eng: '鞥', ing: '英', ueng: '翁', ong: '嗡', iong: '拥' });
  // Toned single vowels (reading table): one real character per sound, because TTS cannot read a bare toned letter.
  // a / o rows have few unambiguous characters, so tones 2-4 there depend on the voice's default reading.
  Object.assign(SOUND, { 'ā': '阿', 'á': '啊', 'ǎ': '啊', 'à': '啊', 'ō': '喔', 'ó': '哦', 'ǒ': '哦', 'ò': '哦', 'ē': '婀', 'é': '鹅', 'ě': '恶', 'è': '饿', 'ī': '衣', 'í': '移', 'ǐ': '椅', 'ì': '易', 'ū': '乌', 'ú': '无', 'ǔ': '五', 'ù': '务', 'ǖ': '迂', 'ǘ': '鱼', 'ǚ': '雨', 'ǜ': '玉' });
  const GROUP = { b: 1, p: 1, m: 1, f: 1, d: 2, t: 2, n: 2, l: 2, g: 3, k: 3, h: 3, j: 4, q: 4, x: 4, zh: 5, ch: 5, sh: 5, r: 5, z: 6, c: 6, s: 6, y: 7, w: 7 };
  const EN = { 'māo': 'cat', 'bà': 'dad', 'dì': 'ground, earth', 'kè': 'lesson, class', 'fēi': 'to fly', 'lǎo': 'old', 'nǐ': 'you', 'hǎo': 'good', 'mā': 'mom', 'pó': 'grandmother', 'é': 'goose', 'bǐ': 'pen', 'shū': 'book', 'yú': 'fish' };
  const TONE_MARK = { '̄': 1, '́': 2, '̌': 3, '̀': 4 };
  const CONTOUR = { 1: [5, 5], 2: [3, 5], 3: [2, 1, 4], 4: [5, 1] };
  const COLOR = { 1: '#F43F5E', 2: '#3B82F6', 3: '#8B5CF6', 4: '#22C55E' };
  const TONE_NAME = { 1: 'Tone 1 第一声 (flat 平)', 2: 'Tone 2 第二声 (rising 升)', 3: 'Tone 3 第三声 (dip-rise 先降后升)', 4: 'Tone 4 第四声 (falling 降)' };

  let S = load();
  let box = null;
  function fresh() { return { v: 2, step: 1, gs: 1, gsec: 'finals', part: 'A', q: { A: 0, B: 0 }, pick: { A: {}, B: {} }, res: { A: {}, B: {} } }; }
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.pick && o.res) { const m = Object.assign(fresh(), o); if (o.v !== 2) { m.v = 2; if (m.step >= 2) m.step += 1; } return m; } } catch (e) { /* ignore */ } return fresh(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  // ---------------------------------------------------------------- practice data
  function items(lesson) {
    const parts = (lesson.readingExercises && lesson.readingExercises.parts) || [];
    const mk = (part, p, kind) => ((p && p.items) || []).map((it) => {
      const py = it.answer_pinyin || ''; const hz = (String(it.image_desc_vi || '').match(/[㐀-鿿]/) || [''])[0];
      return { kind, num: it.num, answer: it.answer, pinyin: py, hanzi: hz, en: EN[py] || '' };
    });
    return { A: mk('A', parts[0], 'initial'), B: mk('B', parts[1], 'final') };
  }
  function toneOf(py) { for (const ch of py.normalize('NFD')) if (TONE_MARK[ch]) return TONE_MARK[ch]; return 5; }
  function stem(it) {
    if (it.kind === 'initial') return { left: '_', right: it.pinyin.slice(it.answer.length) };
    // drop only the tone marks (keep ü); after y/j/q/x the book writes ü as plain u (yú)
    const plain = it.pinyin.normalize('NFD').replace(/[̀́̄̌]/g, '').normalize('NFC');
    let at = plain.indexOf(it.answer); if (at < 0 && it.answer === 'ü') at = plain.indexOf('u');
    return { left: plain.slice(0, at), right: '_' + plain.slice(at + 1), tone: toneOf(it.pinyin) };
  }
  const POOL = { initial: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's'], final: ['a', 'o', 'e', 'i', 'u', 'ü'] };
  function options(it, idx) {
    const pool = POOL[it.kind]; const same = pool.filter((x) => x !== it.answer && (it.kind === 'final' || GROUP[x] === GROUP[it.answer]));
    const rest = pool.filter((x) => x !== it.answer && !same.includes(x));
    const wrong = same.concat(rest).slice(0, 3);
    const all = [it.answer].concat(wrong); const r = idx % 4;
    return all.slice(r).concat(all.slice(0, r));
  }

  // ---------------------------------------------------------------- pieces
  function head(lesson) {
    const names = ['Initials & Finals 声母与韵母', 'Sound Guide 发音指南', 'Four Tones 声调', 'Practice 练习'];
    return `<div class="f1-top">
      <div><a class="f1-crumb" href="#/curriculum">← Lessons 课程</a>
      <h1 class="f1-title">Lesson 1 · Initials &amp; Finals <span class="zh">声母与韵母</span></h1>
      <p class="f1-sub">Build Chinese syllables from initials, finals and tones. 用声母、韵母和声调拼出音节。</p></div>
      <img class="f1-mascot" src="/assets/mascot/${S.step === 4 ? 'practice' : S.step === 3 ? 'listening' : S.step === 2 ? 'learning' : 'hello'}.png" alt="">
    </div>
    <div class="f1-steps">${names.map((n, i) => {
      const k = i + 1; const cls = k === S.step ? 'on' : (k < S.step ? 'done' : '');
      return `<button class="f1-step ${cls}" onclick="window.App.f1Go(${k})"><span class="f1-num">${k < S.step ? '✓' : k}</span><span>${n}</span></button>`;
    }).join('<span class="f1-line"></span>')}</div>`;
  }
  const navBar = (prev, next) => `<div class="f1-nav">${prev ? `<button class="f1-btn ghost" onclick="window.App.f1Go(${S.step - 1})">← ${prev}</button>` : '<span></span>'}
    <span class="f1-prog">Progress 进度: <b>${S.step} / 4</b></span>${next ? `<button class="f1-btn main" onclick="window.App.f1Go(${S.step + 1})">${next} →</button>` : '<span></span>'}</div>`;

  function step1(lesson) {
    const p = lesson.pronunciation || {};
    const ini = (p.initials_table || []).map((row) => row.map((c) => {
      const k = String(c).split(' ')[0]; const g = GROUP[k] || 7;
      return `<button class="f1-ini g${g}" onclick="window.App.f1Say('${k}')"><b>${esc(k)}</b><span>🔊</span></button>`;
    }).join('')).join('');
    const rows = (p.finals_table || []).map((row, i) => {
      const cat = i === 0 ? 'Simple finals 单韵母' : `${String(row[0]).split(' ')[0]} series ${String(row[0]).split(' ')[0]}系列`;
      return `<tr><td><span class="f1-no">${i + 1}</span></td><td class="cat">${esc(cat)}</td><td class="fin">${row.map((c) => { const k = String(c).split(' ')[0]; return `<button type="button" class="f1-fbtn" title="Listen 听音" onclick="window.App.f1Say('${esc(k)}')">${esc(c)}<i>🔊</i></button>`; }).join('')}</td></tr>`;
    }).join('');
    const audio = '';
    return `<div class="f1-formula"><span class="b1">Initial 声母<small>(optional)</small></span><i>+</i><span class="b2">Final 韵母<small>(required)</small></span><i>+</i><span class="b3">Tone 声调<small>(required)</small></span><i>=</i><span class="b4">Syllable 音节</span></div>
    <p class="f1-note">${esc(p.syllable_structure || '')}</p>
    <div class="f1-cols"><div class="f1-panel"><div class="f1-ph">🔊 Initials 声母 <small>tap to listen 点击听音</small></div><div class="f1-inigrid">${ini}</div></div>
    <div class="f1-panel"><div class="f1-ph">📖 Finals 韵母</div><table class="f1-tbl"><thead><tr><th>No.</th><th>Category 类别</th><th>Finals 韵母</th></tr></thead><tbody>${rows}</tbody></table></div></div>
    <div class="f1-src">Rows 1–7 of both tables are quoted from HSK Standard Course 1 (pp. 4–5); the remaining finals follow the national standard 汉语拼音方案 (1958). 前7行引自教材，其余依据《汉语拼音方案》。${audio}</div>
    ${navBar('', 'Next: Sound Guide 发音指南')}`;
  }

  function chart(tones) {
    const W = 640, H = 210, colW = W / 4, y = (l) => 175 - (l - 1) * 38;
    const lines = tones.map((t, i) => {
      const c = CONTOUR[t.tone] || [3, 3]; const x0 = i * colW + 34, x1 = (i + 1) * colW - 34;
      const pts = c.map((l, j) => [x0 + (x1 - x0) * (c.length === 1 ? 0 : j / (c.length - 1)), y(l)]);
      const d = t.tone === 3 ? `M${pts[0][0]},${pts[0][1]} Q${pts[1][0]},${y(0.2)} ${pts[2][0]},${pts[2][1]}` : `M${pts.map((q) => q.join(',')).join(' L')}`;
      return `<path d="${d}" fill="none" stroke="${COLOR[t.tone]}" stroke-width="4" stroke-linecap="round"/><circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="5" fill="${COLOR[t.tone]}"/><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="5" fill="${COLOR[t.tone]}"/>
        <text x="${(x0 + x1) / 2}" y="${H - 6}" text-anchor="middle" class="f1-cn" fill="${COLOR[t.tone]}">${String(t.contour).split(' ')[0]}</text>`;
    }).join('');
    const grid = [1, 2, 3, 4, 5].map((l) => `<line x1="30" x2="${W}" y1="${y(l)}" y2="${y(l)}" stroke="#E9E3F7" stroke-dasharray="4 4"/><text x="18" y="${y(l) + 4}" class="f1-lv">${l}</text>`).join('');
    const seps = [1, 2, 3].map((i) => `<line x1="${i * colW}" x2="${i * colW}" y1="10" y2="${H - 28}" stroke="#E9E3F7" stroke-dasharray="3 5"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="f1-chart" role="img" aria-label="Four-tone pitch chart">${grid}${seps}${lines}</svg>`;
  }

  function step2(lesson) {
    const p = lesson.pronunciation || {}; const tones = p.tone_diagrams || [];
    const cards = tones.map((t) => `<div class="f1-tone t${t.tone}"><div class="f1-tn">${TONE_NAME[t.tone] || ''}</div>
      <div class="f1-timg">${t.image ? `<img src="${esc(t.image)}" alt="${esc(t.meaning_en)}">` : ''}</div>
      <div class="f1-tsyl"><b class="py">${esc(t.syllable)}</b><b class="hz">${esc(t.hanzi)}</b></div><div class="f1-tm">${esc(t.meaning_en || t.meaning_vi)}</div>
      <button class="f1-play" onclick="window.App.f1Say('${esc(t.hanzi)}')">🔊 Play 播放</button></div>`).join('');
    const tbl = (p.reading_practice_table || []).length ? `<div class="f1-panel"><div class="f1-ph">📣 朗读下列音节 · Read and hear the tone differences</div>
      <table class="f1-tbl read"><tbody>${p.reading_practice_table.map((r) => `<tr>${r.map((c) => `<td tabindex="0" title="Listen 听音" onclick="window.App.f1Say('${esc(c)}')" onkeydown="if(event.key==='Enter')window.App.f1Say('${esc(c)}')">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    return `<div class="f1-panel"><div class="f1-ph">📈 Four-Tone Pitch Chart 四个声调的音高曲线 <small>Pitch level 音高 1–5</small></div>${chart(tones)}</div>
      <div class="f1-tones">${cards}</div>
      <div class="f1-actions"><button class="f1-btn ghost" onclick="window.App.f1PlayAll()">▶ Play all four 依次播放</button><button class="f1-btn ghost" onclick="window.App.togglePinyinRecord && window.App.togglePinyinRecord()">🎙 Record yourself 录音跟读</button></div>
      ${tbl}${navBar('Back: Sound Guide 发音指南', 'Next: Practice 练习')}`;
  }

  function step3(lesson) {
    const D = items(lesson); const part = S.part; const list = D[part]; const i = Math.min(S.q[part], Math.max(0, list.length - 1)); const it = list[i];
    const done = (k) => Object.keys(S.res[k]).length; const total = D.A.length + D.B.length; const answered = done('A') + done('B');
    const ok = ['A', 'B'].reduce((n, k) => n + Object.values(S.res[k]).filter((v) => v === 'ok').length, 0);
    if (!it) return `<div class="f1-panel">No exercises found.</div>`;
    const pick = S.pick[part][i]; const res = S.res[part][i]; const st = stem(it); const opts = options(it, i);
    const blank = `<span class="f1-blank ${res || ''}">${pick ? esc(pick) : '&nbsp;'}</span>`;
    const word = it.kind === 'initial'
      ? `${blank}<span class="f1-py">${esc(st.right)}</span>`
      : `<span class="f1-py">${esc(st.left)}</span>${blank}<span class="f1-py">${esc(st.right.slice(1))}</span><span class="f1-tone-chip">Tone ${st.tone === 5 ? 'neutral' : st.tone}</span>`;
    const optHtml = opts.map((o) => `<button class="f1-opt ${pick === o ? 'sel' : ''} ${res && o === it.answer ? 'right' : ''} ${res === 'bad' && pick === o ? 'wrong' : ''}" ${res ? 'disabled' : ''} onclick="window.App.f1Pick('${o}')">${o}</button>`).join('');
    const fb = res ? `<div class="f1-fb ${res}">${res === 'ok' ? '✅ Correct! 答对了！' : '❌ Not quite. 再想想。'} The ${it.kind} is <b>${esc(it.answer)}</b> — <span class="zh">${esc(it.hanzi)}</span> ${esc(it.pinyin)}${it.en ? ` (${esc(it.en)})` : ''}.</div>` : '';
    const wrong = ['A', 'B'].flatMap((k) => D[k].map((x, n) => ({ x, n, k })).filter((o) => S.res[k][o.n] === 'bad'));
    const review = wrong.length ? `<details class="f1-rev" open><summary>Review & answers 答案解析 (${wrong.length})</summary>${wrong.map((o) => `<div>${esc(o.x.hanzi)} ${esc(o.x.pinyin)} → <b>${esc(o.x.answer)}</b> <span>(you chose ${esc(S.pick[o.k][o.n] || '–')})</span></div>`).join('')}<button class="f1-btn ghost sm" onclick="window.App.f1Retry()">↻ Retry wrong 重做错题</button></details>` : '';
    const fin = answered === total ? `<div class="f1-fin">🎉 Lesson complete 完成！ Score 得分 <b>${ok} / ${total}</b><button class="f1-btn main sm" onclick="window.App.f1Reset()">↻ Start over 重新开始</button></div>` : '';
    const nextTxt = i + 1 < list.length ? 'Next question 下一题' : (part === 'A' ? 'Go to Part B 去第二部分' : 'Finish 完成');
    return `<div class="f1-prac"><div class="f1-panel main">
      <div class="f1-tabs"><button class="${part === 'A' ? 'on' : ''}" onclick="window.App.f1Part('A')">Part A · Initials 声母 (${D.A.length})</button><button class="${part === 'B' ? 'on' : ''}" onclick="window.App.f1Part('B')">Part B · Finals 韵母 (${D.B.length})</button></div>
      <div class="pr-navtop"><button type="button" class="pr-prev" ${i === 0 ? 'disabled' : ''} onclick="window.App.f1Prev()">‹ Previous question 上一题</button><button type="button" class="pr-next" ${res ? '' : 'disabled'} onclick="window.App.f1Next()">${nextTxt} →</button></div>
      <div class="f1-qh"><b>${it.kind === 'initial' ? 'Fill in the missing initial 填写声母' : 'Fill in the missing final 填写韵母'}</b><span>Question ${i + 1} / ${list.length}</span></div>
      <div class="f1-stem"><div class="f1-word">${word}<button class="f1-sound" onclick="window.App.f1Say('${esc(it.hanzi)}')" aria-label="Listen">🔊</button></div>
        ${it.hanzi ? `<div class="f1-hz">${esc(it.hanzi)}</div>` : ''}${it.en ? `<div class="f1-en">${esc(it.en)}</div>` : ''}</div>
      <div class="f1-opts">${optHtml}</div>${fb}
      <div class="f1-qa"><button class="f1-btn main" ${!pick || res ? 'disabled' : ''} onclick="window.App.f1Check()">✓ Check answer 检查答案</button>
        </div></div>
      <aside class="f1-side"><div class="f1-panel"><div class="f1-ph">Practice progress 练习进度</div><div class="f1-big">${answered} / ${total}</div>
        <div class="f1-bar"><i style="width:${total ? Math.round(answered / total * 100) : 0}%"></i></div><div class="f1-small">Correct 答对 <b>${ok}</b></div></div>
        ${fin}${review}<div class="f1-tag">✏️ App-created exercises 自编练习 — not from the textbook.</div></aside></div>
      ${navBar('Back: Four Tones 声调', '')}`;
  }

  // ---------------------------------------------------------------- step 2: Sound Guide (3-session pronunciation course)
  // Data: /data/pinyin-guide.json (built from the teacher's B1–B3 decks: page per sound, lip/tongue placement, rules, teacher audio + video).
  const LV = (en, vi) => (App.lang === 'VI' ? vi : en);
  let GUIDE = null, guideState = 'idle';
  function loadGuide() {
    if (GUIDE || guideState === 'loading') return;
    guideState = 'loading';
    fetch('/data/pinyin-guide.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then((j) => { GUIDE = j; guideState = 'ok'; if (S.step === 2) draw(); })
      .catch(() => { guideState = 'error'; if (S.step === 2) draw(); });
  }
  const gl = (o, k) => (App.lang === 'VI' ? o[k + '_vi'] : (o[k + '_en'] || o[k + '_vi'])) || '';
  const gKind = { final: ['Final', 'Vận mẫu', '韵母'], initial: ['Initial', 'Thanh mẫu', '声母'] };

  function gTiles(it) {
    const toneGrid = /^Bảng bốn thanh/.test(it.title_vi);
    const head = toneGrid ? `<div class="f1g-row f1g-toneh"><span></span>${[1, 2, 3, 4].map((n) => `<b class="t${n}">${LV('Tone ' + n, 'Thanh ' + n)}</b>`).join('')}</div>` : '';
    const groups = it.groups.map((g) => `<div class="${toneGrid ? 'f1g-row' : 'f1g-grp'}">${g.label_vi ? (toneGrid ? `<b class="f1g-lbl">${esc(g.label_vi)}</b>` : `<div class="f1g-glabel">${esc(gl(g, 'label'))}</div>`) : ''}
      <div class="f1g-cells">${g.cells.map((c) => `<button type="button" class="f1g-tile" onclick="window.App.f1Mp3('${esc(c.audio)}')" title="${esc(LV('Listen', 'Nghe'))}">${esc(c.s)}<i>🔊</i></button>`).join('')}</div></div>`).join('');
    const note = gl(it, 'note');
    return `<section class="f1g-card tiles"><h3>${esc(gl(it, 'title'))}</h3><p class="f1g-ins">${esc(gl(it, 'instr'))}</p>${head}${groups}${note ? `<p class="f1g-note">${esc(note)}</p>` : ''}</section>`;
  }
  function gSound(it) {
    const k = gKind[it.kind]; const steps = (App.lang === 'VI' ? it.steps_vi : it.steps_en);
    const drill = it.drill.split(/\s{2,}/).filter(Boolean).map((d) => `<span>${esc(d)}</span>`).join('');
    return `<section class="f1g-card sound ${it.kind}" id="${esc(it.id)}"><div class="f1g-sym">${esc(it.sym)}</div>
      <div class="f1g-sbody"><h3>${esc(gl(it, 'title'))} <span class="zh">${k[2]}</span></h3>
        ${App.lang === 'VI' && it.cue_vi ? `<div class="f1g-cue"><b>Gợi âm tiếng Việt</b>${esc(it.cue_vi)}</div>` : ''}
        <div class="f1g-how"><b>${LV('Lips and tongue', 'Cách đặt môi và lưỡi')}</b><ol>${steps.map((s) => `<li>${esc(s.replace(/^\d+\.\s*/, ''))}</li>`).join('')}</ol></div>
        <div class="f1g-drill"><b>${LV('Repeat', 'Đọc theo')}</b>${drill}</div>
        ${gl(it, 'tip') ? `<div class="f1g-tip">💡 ${esc(gl(it, 'tip'))}</div>` : ''}
        <div class="f1g-vslot" id="v-${esc(it.id)}"><button type="button" class="f1-btn ghost sm" onclick="window.App.f1Vid('${esc(it.id)}','${esc(it.video)}','${esc(it.poster || '')}')">▶ ${LV('Watch the teacher’s video', 'Xem video giáo viên')}</button></div></div></section>`;
  }
  function gRule(it) {
    const blocks = it.blocks.map((b) => `<div class="f1g-rb">${gl(b, 'h') ? `<h4>${esc(gl(b, 'h'))}</h4>` : ''}<ul>${(App.lang === 'VI' ? b.vi : b.en).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('');
    return `<section class="f1g-card rule"><h3>${esc(gl(it, 'title'))}</h3>${it.ex ? `<div class="f1g-ex">${esc(it.ex)}</div>` : ''}<div class="f1g-rbs">${blocks}</div></section>`;
  }
  function gVideo(it) {
    const lines = (App.lang === 'VI' ? it.lines_vi : it.lines_en).map((l) => `<li>${esc(l)}</li>`).join('');
    return `<section class="f1g-card rule"><h3>🎵 ${esc(gl(it, 'title'))}</h3><video class="f1g-video" controls preload="none" playsinline ${it.poster ? `poster="${esc(it.poster)}"` : ''} src="${esc(it.video)}"></video><ul class="f1g-lines">${lines}</ul></section>`;
  }
  function stepGuide() {
    loadGuide();
    if (!GUIDE) return `<div class="f1-panel">${guideState === 'error' ? esc(LV('Could not load the guide. Check your connection and reload.', 'Không tải được phần hướng dẫn. Kiểm tra kết nối rồi tải lại trang.')) : esc(LV('Loading the guide…', 'Đang tải hướng dẫn…'))}</div>${navBar('Back: Initials & Finals 声母与韵母', 'Next: Four Tones 声调')}`;
    const ses = GUIDE.sessions.find((s) => s.id === S.gs) || GUIDE.sessions[0];
    const sec = ses.sections.find((s) => s.id === S.gsec) || ses.sections[0];
    const tabs = GUIDE.sessions.map((s) => `<button class="${s.id === ses.id ? 'on' : ''}" onclick="window.App.f1GS(${s.id})">${esc(LV('Session ' + s.id, 'Buổi ' + s.id))}</button>`).join('');
    const secs = ses.sections.map((s) => `<button class="${s.id === sec.id ? 'on' : ''}" onclick="window.App.f1GSec('${s.id}')">${esc(gl(s, 'title'))} <span class="zh">${s.zh}</span></button>`).join('');
    const body = sec.items.map((it) => (it.t === 'sound' ? gSound(it) : it.t === 'tiles' ? gTiles(it) : it.t === 'video' ? gVideo(it) : gRule(it))).join('');
    return `<div class="f1g-top"><div><h2 class="f1g-h">${esc(LV('Sound Guide', 'Hướng dẫn phát âm'))} <span class="zh">发音指南</span></h2>
      <p class="f1-note">${esc(LV('A page for every sound: how to place the lips and tongue, with the teacher’s audio and video. Based on the 3-session pronunciation course.', 'Mỗi âm một trang: cách đặt môi và lưỡi, kèm âm thanh và video của giáo viên. Theo giáo án phát âm 3 buổi.'))}</p></div></div>
      <div class="f1-tabs f1g-tabs">${tabs}</div>
      <p class="f1g-sess"><b>${esc(gl(ses, 'title'))}</b> — ${esc(gl(ses, 'sub'))}</p>
      <div class="f1-tabs f1g-secs">${secs}</div>
      <div class="f1g-list">${body}</div>
      <div class="f1-src">${esc(LV('Source: the teacher’s pronunciation course, sessions 1–3 (audio and video from the teacher). English wording written for this app.', 'Nguồn: giáo án phát âm 3 buổi của giáo viên (âm thanh và video của giáo viên).'))}</div>
      ${navBar('Back: Initials & Finals 声母与韵母', 'Next: Four Tones 声调')}`;
  }
  let gAudio = null;
  App.f1Mp3 = (url) => { try { if (gAudio) gAudio.pause(); gAudio = new Audio(url); gAudio.play().catch(() => {}); } catch (e) { /* ignore */ } };
  App.f1Vid = (id, src, poster) => {
    const slot = document.getElementById('v-' + id); if (!slot) return;
    if (gAudio) { try { gAudio.pause(); } catch (e) { /* ignore */ } }
    slot.innerHTML = `<video class="f1g-video" controls autoplay playsinline ${poster ? `poster="${esc(poster)}"` : ''} src="${esc(src)}"></video>`;
  };
  App.f1GS = (n) => { S.gs = n; save(); draw(); };
  App.f1GSec = (k) => { S.gsec = k; save(); draw(); };

  // ---------------------------------------------------------------- render + actions
  function draw() {
    if (!box || !App.activeLesson) return;
    const lesson = App.activeLesson;
    box.innerHTML = `<div class="f1-wrap">${head(lesson)}<div class="f1-body">${S.step === 1 ? step1(lesson) : S.step === 2 ? stepGuide(lesson) : S.step === 3 ? step2(lesson) : step3(lesson)}</div></div>`;
    window.scrollTo({ top: 0 });
  }
  App.f1Go = (n) => { S.step = Math.max(1, Math.min(4, n)); save(); draw(); };
  App.f1Say = (t) => say(SOUND[t] || t);
  App.f1PlayAll = () => { const t = (App.activeLesson.pronunciation.tone_diagrams || []).map((x) => x.hanzi); t.forEach((h, i) => setTimeout(() => say(h, 0.8), i * 1400)); };
  App.f1Part = (p) => { S.part = p; save(); draw(); };
  App.f1Pick = (o) => { if (S.res[S.part][S.q[S.part]]) return; S.pick[S.part][S.q[S.part]] = o; save(); App.f1Check(); };
  App.f1Check = () => {
    const D = items(App.activeLesson); const p = S.part, i = S.q[p]; const it = D[p][i]; if (!S.pick[p][i]) return;
    S.res[p][i] = S.pick[p][i] === it.answer ? 'ok' : 'bad'; save();
    if (App.doneTrack) { const flat = ['A', 'B'].flatMap((k) => D[k].map((_, n) => S.res[k][n])); App.doneTrack('f1-practice', flat); }
    draw();
  };
  App.f1Prev = () => { if (S.q[S.part] > 0) { S.q[S.part] -= 1; save(); draw(); } };
  App.f1Next = () => {
    const D = items(App.activeLesson); const p = S.part;
    if (S.q[p] + 1 < D[p].length) S.q[p] += 1; else if (p === 'A') S.part = 'B';
    save(); draw();
  };
  App.f1Retry = () => {
    const D = items(App.activeLesson);
    ['A', 'B'].forEach((k) => D[k].forEach((_, n) => { if (S.res[k][n] === 'bad') { delete S.res[k][n]; delete S.pick[k][n]; } }));
    const first = ['A', 'B'].find((k) => D[k].some((_, n) => !S.res[k][n])); if (first) { S.part = first; S.q[first] = D[first].findIndex((_, n) => !S.res[first][n]); }
    save(); draw();
  };
  App.f1Reset = () => { S = Object.assign(fresh(), { step: 4 }); save(); draw(); };

  const orig = App.renderLessonDetailScreen;
  App.renderLessonDetailScreen = function (container) {
    if (this.activeLesson && this.activeLesson.id === ID) { box = container; S = load(); draw(); return; }
    return orig.apply(this, arguments);
  };
})();
