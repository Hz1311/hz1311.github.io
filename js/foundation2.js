// Foundation · Lesson 2 笔顺练习 (choose a character → stroke practice) and Lesson 3 数字 1-20 (numbers → writing → practice).
// Shares the f1-* look with foundation1.js. Data: lesson.writingExercises / readingExercises from the lesson record.
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.renderLessonDetailScreen) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const say = (t, r) => { if (App.playAudio) App.playAudio(t, 'zh-CN', r || 0.85); };
  const store = (k) => ({
    get() { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
  });
  const steps = (names, cur, fn) => `<div class="f1-steps">${names.map((n, i) => {
    const k = i + 1; const cls = k === cur ? 'on' : (k < cur ? 'done' : '');
    return `<button class="f1-step ${cls}" onclick="window.App.${fn}(${k})"><span class="f1-num">${k < cur ? '✓' : k}</span><span>${n}</span></button>`;
  }).join('<span class="f1-line"></span>')}</div>`;
  const header = (no, zh, en, sub, mascot) => `<div class="f1-top"><div><a class="f1-crumb" href="#/curriculum">← Lessons 课程</a>
    <h1 class="f1-title">Lesson ${no} · ${en} <span class="zh">${zh}</span></h1><p class="f1-sub">${sub}</p></div><img class="f1-mascot" src="/assets/mascot/${mascot}.png" alt=""></div>`;
  const nav = (cur, total, prev, next, prevFn, nextFn) => `<div class="f1-nav">${prev ? `<button class="f1-btn ghost" onclick="${prevFn}">← ${prev}</button>` : '<span></span>'}
    <span class="f1-prog">Progress 进度: <b>${cur} / ${total}</b></span>${next ? `<button class="f1-btn main" onclick="${nextFn}">${next} →</button>` : '<span></span>'}</div>`;

  // ------------------------------------------------------------ shared stroke pad (Hanzi Writer)
  const pad = { writer: null, token: 0, guide: true, n: 0, mistakes: 0, char: '' };
  const padHtml = (char, meta, names) => `<div class="f2-pad">
    <div class="f2-pad-l"><div class="f2-card"><div class="f2-big">${esc(char)}</div><button class="f1-sound" onclick="window.App.f2Say('${esc(char)}')" aria-label="Listen">🔊</button></div>
      <table class="f2-meta"><tr><td>Pinyin</td><td>${esc(meta.pinyin)}</td></tr><tr><td>Meaning</td><td>${esc(meta.en)}</td></tr><tr><td>Strokes</td><td id="f2-count">–</td></tr></table></div>
    <div class="f2-pad-m"><div class="f2-slabel" id="f2-slabel">Watch the strokes 看笔顺</div>
      <div class="f2-grid"><div id="f2-writer" class="f2-writer"></div></div>
      <div class="f2-btns"><button class="f1-btn main sm" onclick="window.App.f2Anim()">▶ Play strokes 播放</button><button class="f1-btn ghost sm" onclick="window.App.f2Quiz()">✍ Trace it 描写</button>
        <button class="f1-btn ghost sm" onclick="window.App.f2Guide()">👁 Show guide 轮廓</button><button class="f1-btn ghost sm" onclick="window.App.f2Quiz()">🗑 Clear 重写</button></div>
      <div class="f2-status" id="f2-status"></div></div>
    <div class="f2-pad-r"><div class="f1-ph">Stroke order 笔顺</div><div id="f2-seq" class="f2-seq">Loading…</div>
      <div class="f2-acc"><span>Accuracy 准确率</span><b id="f2-acc">–</b></div>
      <button class="f1-btn ghost sm" onclick="window.App.f2Print('${esc(char)}')">🖨 Print worksheet 打印字帖</button></div></div>`;
  async function mountPad(char, names) {
    pad.char = char; pad.token += 1; const t = pad.token; pad.writer = null; pad.guide = true;
    const host = document.getElementById('f2-writer'); const st = document.getElementById('f2-status'); if (!host) return;
    try {
      const HW = await App.loadHanziWriter(); if (t !== pad.token) return;
      host.innerHTML = ''; const PADSZ = Math.max(200, Math.min(300, Math.floor(host.clientWidth || 300)));
      pad.writer = HW.create(host, char, { width: PADSZ, height: PADSZ, padding: 14, showOutline: true, strokeColor: '#1E1B4B', outlineColor: '#DDD6FE', highlightColor: '#F43F5E', drawingColor: '#7C3AED', strokeAnimationSpeed: 1, delayBetweenStrokes: 250,
        onLoadCharDataError: () => { if (st) st.textContent = '⚠️ No stroke data for this character.'; } });
      pad.writer.animateCharacter();
    } catch (e) { if (st) st.textContent = '⚠️ Stroke animation needs an Internet connection.'; }
    try {
      const r = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(char)}.json`); if (!r.ok) throw new Error('x');
      const data = await r.json(); if (t !== pad.token) return; const strokes = data.strokes || [];
      const c = document.getElementById('f2-count'); if (c) c.textContent = strokes.length;
      const seq = document.getElementById('f2-seq');
      if (seq) seq.innerHTML = strokes.map((_, k) => `<div class="f2-srow"><span class="f2-sn">${k + 1}</span>
        <svg viewBox="0 0 1024 1024" width="46" height="46"><rect x="8" y="8" width="1008" height="1008" fill="#fff" stroke="#E9D5FF" stroke-width="14" rx="60"/><g transform="scale(1,-1) translate(0,-900)">${strokes.slice(0, k).map((d) => `<path d="${d}" fill="#CBD5E1"/>`).join('')}<path d="${strokes[k]}" fill="#7C3AED"/></g></svg>
        <span class="f2-sname">${esc((names && names[k]) || '')}</span></div>`).join('');
    } catch (e) { const seq = document.getElementById('f2-seq'); if (seq) seq.textContent = 'Stroke details need an Internet connection.'; }
  }
  App.f2Say = (c) => say(c);
  App.f2Anim = () => { if (pad.writer) { pad.writer.cancelQuiz && pad.writer.cancelQuiz(); pad.writer.animateCharacter(); } };
  App.f2Guide = () => { if (!pad.writer) return; pad.guide = !pad.guide; pad.guide ? pad.writer.showOutline() : pad.writer.hideOutline(); };
  App.f2Quiz = () => {
    const w = pad.writer; if (!w) return; const lab = document.getElementById('f2-slabel'), st = document.getElementById('f2-status'), acc = document.getElementById('f2-acc');
    pad.mistakes = 0; if (lab) lab.textContent = 'Trace the highlighted stroke 请描写笔画'; if (st) st.textContent = ''; if (acc) acc.textContent = '–';
    w.quiz({ showHintAfterMisses: 2, highlightOnComplete: true,
      onMistake: (d) => { pad.mistakes += 1; if (st) { st.style.color = '#DC2626'; st.textContent = `✗ Try again — stroke ${d.strokeNum + 1}`; } },
      onCorrectStroke: (d) => { if (st) { st.style.color = '#16A34A'; st.textContent = `✓ Correct! ${d.strokesRemaining} left`; } if (lab) lab.textContent = d.strokesRemaining ? `Stroke ${d.strokeNum + 2} 笔` : 'Done 完成'; },
      onComplete: (s) => { const n = (s && s.totalMistakes != null) ? s.totalMistakes : pad.mistakes; const sc = document.getElementById('f2-count'); const tot = sc ? +sc.textContent || 1 : 1;
        if (acc) acc.textContent = Math.round(tot / (tot + n) * 100) + '%'; if (st) { st.style.color = '#16A34A'; st.textContent = '🎉 Well done! 写对了！'; } if (lab) lab.textContent = 'Done 完成'; } });
  };
  App.f2Print = (c, meta) => { const m = meta || (App._f2meta && App._f2meta[c]) || {}; App.printWritingSheetMulti([{ char: c, pinyin: m.pinyin || '', meaning: m.en || '' }], { annotated: true, title: '' }); };

  // ------------------------------------------------------------ Lesson 2
  const EN2 = { 文: 'writing; culture', 一: 'one', 十: 'ten', 入: 'to enter', 人: 'person', 八: 'eight', 打: 'to hit', 找: 'to look for', 我: 'I, me', 口: 'mouth', 又: 'again', 及: 'and; to reach', 队: 'team', 买: 'to buy', 月: 'moon; month', 九: 'nine', 飞: 'to fly', 记: 'to remember', 朵: 'flower (measure word)', 民: 'people', 小: 'small', 儿: 'child', 山: 'mountain', 医: 'medicine', 马: 'horse', 女: 'woman', 么: '(particle)', 家: 'home', 心: 'heart', 您: 'you (polite)', 三: 'three', 川: 'river', 干: 'dry; to do', 丰: 'abundant', 厂: 'factory', 永: 'forever', 刚: 'just now', 同: 'same', 区: 'area', 凶: 'fierce', 日: 'sun; day', 目: 'eye', 回: 'to return', 王: 'king', 工: 'work', 玉: 'jade', 进: 'to enter', 廷: 'court', 她: 'she', 妈: 'mom', 姐: 'older sister', 妹: 'younger sister', 妻: 'wife', 你: 'you', 他: 'he', 们: '(plural suffix)', 位: '(polite measure word)', 河: 'river', 很: 'very', 每: 'every', 志: 'ambition', 土: 'earth', 已: 'already', 己: 'oneself', 未: 'not yet', 末: 'end', 明: 'bright', 囚: 'prisoner', 谢: 'to thank', 言: 'speech', 意: 'meaning' };
  const S2 = store('hanzii_f2_v1'); let st2 = Object.assign({ step: 1, tab: 0, char: '' }, S2.get() || {}); let box2 = null; let orig2 = null;
  const l2 = () => { const sp = (App.activeLesson.writingExercises || {}).stroke_order_practice || {}; const chars = sp.chars || {}; const order = Object.keys(chars);
    const meta = (c) => ({ pinyin: (chars[c] || {}).pinyin || '', en: EN2[c] || (chars[c] || {}).meaning_vi || '' });
    App._f2meta = {}; order.forEach((c) => { App._f2meta[c] = meta(c); }); return { sp, order, meta, names: sp.stroke_names || {} }; };

  // Per-character explanation: stroke-by-stroke description + the stroke-order rules and radical notes of the handout that mention it.
  function detailHtml(char) {
    const sp = (App.activeLesson.writingExercises || {}).stroke_order_practice || {}; const secs = sp.sections || [];
    const names = (sp.stroke_names || {})[char] || [];
    const sym = {}; secs.filter((x) => x.kind === 'strokes').forEach((x) => (x.items || []).forEach((it) => { sym[String(it.name_vi).toLowerCase().replace(/\s+/g, '-')] = it; }));
    const find = (n) => { const k = String(n).toLowerCase().replace(/\s+/g, '-'); if (sym[k]) return sym[k]; const hit = Object.keys(sym).find((x) => x.startsWith(k + '-')); return hit ? sym[hit] : {}; };
    const strokes = names.length ? `<ol class="f2-dlist">${names.map((n, i) => { const it = find(n); return `<li><span class="f2-sn">${i + 1}</span><span class="f2-dsym">${esc(it.symbol || '')}</span><span><b>${esc(n)}</b>${it.name_py ? ` <em>${esc(it.name_py)}</em>` : ''}</span></li>`; }).join('')}</ol>` : '<p class="f1-small">The handout has no stroke-name list for this character. Open Stroke practice 笔顺练习 to watch every stroke being drawn. 教材未列此字笔画名称，请在“笔顺练习”中观看逐笔演示。</p>';
    const concept = (secs.find((x) => x.kind === 'concept') || {}).paragraphs || [];
    const orderSec = secs.find((x) => x.kind === 'rules') || {};
    const rules = (orderSec.items || []).filter((r) => (r.examples || []).includes(char));
    const rulesHtml = rules.length ? rules.map((r) => `<div class="f2-rule-i"><div class="f2-rz">${esc(r.rule_zh)}</div><div><b>${esc(r.rule_vi)}</b>${r.note ? `<div class="f1-small">${esc(r.note)}</div>` : ''}</div></div>`).join('')
      : `<p class="f1-small">The handout lists no special rule for this character — write the strokes in the order shown, following the general rules below. 教材未单列此字的专门规则，按上面的笔顺书写，并参照通用规则。</p>`;
    const general = (orderSec.items || []).map((r) => `<li>${esc(r.rule_zh)} · ${esc(r.rule_vi)}</li>`).join('');
    const rad = secs.find((x) => x.kind === 'radicals') || {}; const radNotes = [];
    (rad.families || []).forEach((f) => { if ((f.examples || []).includes(char)) radNotes.push(f.title_vi); });
    [rad.own_char, rad.partial].forEach((f) => { if (f && (f.examples || []).includes(char)) radNotes.push(f.title_vi); });
    (rad.positions || []).forEach((q) => { if (q.hanzi === char || (q.extra || []).includes(char)) radNotes.push(`${q.pos_vi}: ${q.detail_vi}`); });
    return `<div class="f1-panel f2-detailp"><div class="f1-ph">✍ Stroke description &amp; writing rules 笔画说明与书写规则 <small>${esc(char)} · ${names.length || '?'} strokes</small></div>
      <div class="f2-dcols"><div><div class="f2-dh">1 · Strokes in writing order 笔画与笔顺</div>${strokes}${concept[0] ? `<p class="f1-small">${esc(concept[0])}</p>` : ''}</div>
      <div><div class="f2-dh">2 · Rules that apply 适用规则</div>${rulesHtml}${radNotes.length ? `<div class="f2-dh" style="margin-top:12px">3 · Radical 部首</div><ul class="f2-ul">${radNotes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <details class="f2-gen"><summary>All stroke-order rules 全部笔顺规则</summary>${orderSec.intro_vi ? `<p class="f1-small">${esc(orderSec.intro_vi)}</p>` : ''}<ul class="f2-ul">${general}</ul></details></div></div></div>`;
  }
  const TABS2 = ['Basic 基础', 'Intermediate 进阶', 'Advanced 提高'];
  function draw2() {
    const { order, meta, names } = l2(); if (!box2) return; if (!order.includes(st2.char)) st2.char = order[0];
    const third = Math.ceil(order.length / 3); const part = order.slice(st2.tab * third, (st2.tab + 1) * third);
    let body;
    if (st2.step === 1) {
      const m = meta(st2.char);
      body = `<div class="f2-two"><div class="f1-panel"><div class="f1-ph">▦ Choose a character 选择汉字 <small>${order.length} characters</small></div>
        <div class="f1-tabs">${TABS2.map((t, i) => `<button class="${st2.tab === i ? 'on' : ''}" onclick="window.App.f2Tab(${i})">${t}</button>`).join('')}</div>
        <div class="f2-chars">${part.map((c) => `<button class="${c === st2.char ? 'on' : ''}" onclick="window.App.f2Pick('${c}')">${c}</button>`).join('')}</div>
        <div class="f1-small">Grouped by the order of the source list (simple → complex). 按教材字表顺序分组。</div></div>
        <div class="f1-panel"><div class="f1-ph">▶ Watch the strokes 看笔顺 <small>${esc(m.pinyin)} · ${esc(m.en)}</small></div>
          <div class="f2-slabel" id="f2-slabel">Watch the strokes 看笔顺</div>
          <div class="f2-grid"><div id="f2-writer" class="f2-writer"></div></div>
          <div class="f2-pvline"><span class="f2-pvpy">${esc(m.pinyin)}</span><span class="f2-pvmean">${esc(m.en)}</span><span class="f2-pvst"><b id="f2-count">${(names[st2.char] || []).length || '?'}</b> strokes 笔画</span></div>
          <div class="f2-status" id="f2-status"></div>
          <div class="f2-btns" style="justify-content:center"><button class="f1-btn main sm" onclick="window.App.f2Anim()">▶ Play 播放</button><button class="f1-btn ghost sm" onclick="window.App.f2Quiz()">✍ Trace it 描写</button><button class="f1-btn ghost sm" onclick="window.App.f2Guide()">👁 Guide 轮廓</button>
          <button class="f1-btn ghost sm" onclick="window.App.f2Say('${esc(st2.char)}')">🔊 Listen</button><button class="f1-btn ghost sm" onclick="window.App.f2Print('${esc(st2.char)}')">🖨 Print</button></div>
          <button class="f1-btn main" style="width:100%;margin-top:12px" onclick="window.App.f2Go(2)">✍ Start tracing 开始描红</button></div></div>
        ${detailHtml(st2.char)}
        ${nav(1, 2, '', 'Next: Stroke Practice 笔顺练习', '', 'window.App.f2Go(2)')}<div class="f1-actions"><button class="f1-btn main sm" onclick="window.App.f2PrintAll('all')">🖨 Print all ${order.length} characters 打印全部</button><button class="f1-btn ghost sm" onclick="window.App.f2PrintAll('tab')">🖨 Print this group (${part.length}) 打印本组</button><button class="f1-btn ghost sm" onclick="window.App.f2Handout()">📄 Handout notes 讲义 (strokes, rules, radicals)</button></div>`;
    } else {
      const i = order.indexOf(st2.char); const m = meta(st2.char);
      body = `<div class="f1-panel"><div class="f2-chead"><b>Character ${i + 1} of ${order.length} 第${i + 1}个</b>
        <span><button class="f1-btn ghost sm" onclick="window.App.f2PrintAll('all')">🖨 Print all 打印全部</button> </span><select onchange="window.App.f2Pick(this.value, true)">${order.map((c) => `<option value="${c}" ${c === st2.char ? 'selected' : ''}>${c} · ${esc(meta(c).pinyin)}</option>`).join('')}</select></div>
        ${padHtml(st2.char, m, names[st2.char])}</div>
        ${detailHtml(st2.char)}
        <div class="f1-nav"><button class="f1-btn ghost" onclick="window.App.f2Go(1)">← Characters 选字</button><span class="f1-prog">Progress 进度: <b>2 / 2</b></span>
        <span><button class="f1-btn ghost" ${i === 0 ? 'disabled' : ''} onclick="window.App.f2Step(-1)">← Prev</button> <button class="f1-btn main" onclick="window.App.f2Step(1)">${i + 1 < order.length ? 'Next character 下一个' : 'Finish 完成'} →</button></span></div>`;
    }
    box2.innerHTML = `<div class="f1-wrap">${header('02', '笔顺练习', 'Stroke Order Practice', 'Learn each character stroke by stroke. 一笔一画学汉字。', st2.step === 1 ? 'hello' : 'practice')}${steps(['Choose 选字', 'Stroke practice 笔顺练习'], st2.step, 'f2Go')}${body}</div>`;
    S2.set(st2); window.scrollTo({ top: 0 }); mountPad(st2.char, names[st2.char]);
  }
  App.f2Go = (n) => { st2.step = n; draw2(); };
  App.f2Tab = (i) => { st2.tab = i; draw2(); };
  App.f2Pick = (c, stay) => { st2.char = c; const { order } = l2(); const third = Math.ceil(order.length / 3); st2.tab = Math.min(2, Math.floor(order.indexOf(c) / third)); draw2(); };
  App.f2Step = (d) => { const { order } = l2(); const i = order.indexOf(st2.char) + d; if (i >= order.length) { App.f2Finish(); return; } st2.char = order[Math.max(0, i)]; draw2(); };
  App.f2Finish = async () => { try { if (App.completeLesson) await App.completeLesson(App.activeLesson.id); if (App.showToast) App.showToast('🎉 Lesson 2 complete! 完成！'); } catch (e) { /* ignore */ } st2.step = 1; draw2(); };
  App.f2PrintAll = (scope) => {
    const { order, meta } = l2(); const third = Math.ceil(order.length / 3);
    const list = scope === 'tab' ? order.slice(st2.tab * third, (st2.tab + 1) * third) : order;
    App.printWritingSheetMulti(list.map((c) => ({ char: c, pinyin: meta(c).pinyin, meaning: meta(c).en })), { annotated: true, title: scope === 'tab' ? TABS2[st2.tab].split(' ')[0] : 'Stroke Order Practice 笔顺练习' });
  };
  App.f2Handout = () => { if (orig2) orig2.call(App, box2); };

  // ------------------------------------------------------------ Lesson 3 · Chinese Numbers
  // Step 1 lives in num-lesson.js, the practice set + answer checking in num-practice.js; this block wires the 3 steps together.
  const Lg = (en, vi) => (App.lang === 'VI' ? vi : en);
  const S3 = store('hanzii_f3_v2');
  const fresh3 = () => ({ step: 1, tab: 0, calc: '', wchar: '一', part: 'A', q: { A: 0, B: 0, C: 0, D: 0 }, text: {}, pick: {}, res: { A: {}, B: {}, C: {}, D: {} } });
  let st3 = Object.assign(fresh3(), S3.get() || {}); let box3 = null; let set3 = null;
  const PARTS = ['A', 'B', 'C', 'D'];
  const items3 = () => set3 || (set3 = window.NumPractice.build());
  const partTitle = (k) => ({ A: Lg('Arabic → Pinyin', 'Số → Pinyin'), B: Lg('Hanzi → Pinyin', 'Chữ Hán → Pinyin'), C: Lg('Arabic → Hanzi', 'Số → Chữ Hán'), D: Lg('Hanzi → Arabic', 'Chữ Hán → Số') }[k]);
  const partTask = (k) => ({ A: Lg('Write the pinyin 写出拼音', 'Viết pinyin 写出拼音'), B: Lg('Write the pinyin 写出拼音', 'Viết pinyin 写出拼音'), C: Lg('Choose the correct Chinese 选出正确的汉字', 'Chọn cách viết đúng 选出正确的汉字'), D: Lg('Write the number in digits 写出阿拉伯数字', 'Viết bằng chữ số 写出阿拉伯数字') }[k]);
  const answerText = (it) => (it.kind === 'num' ? Number(it.answers[0]).toLocaleString('en-US') : it.kind === 'mcq' ? it.hz + ' · ' + it.py : it.answers[0]);
  function draw3() {
    if (!box3) return; let body;
    if (st3.step === 1) {
      body = `${App.numLessonStep1(st3)}
        ${nav(1, 3, '', Lg('Next: Writing', 'Tiếp: Viết') + ' 书写', '', 'window.App.f3Go(2)')}`;
    } else if (st3.step === 2) {
      const chars = App.numChars(); const cur = chars.find((x) => x.c === st3.wchar) || chars[0];
      App._f2meta = {}; chars.forEach((x) => { App._f2meta[x.c] = { pinyin: x.py, en: Lg(x.en, x.vi) }; });
      body = `<div class="f1-panel"><div class="f1-ph">✏️ ${Lg('Character writing', 'Tập viết chữ Hán')} 汉字书写 <small>${Lg('16 characters: 一–十, 零 百 千 万 亿 两', '16 chữ: 一–十, 零 百 千 万 亿 两')}</small></div>
        <div class="f2-btns" style="margin:0 0 10px"><button class="f1-btn main sm" onclick="window.App.f3PrintAll('all')">🖨 ${Lg('Print all 16 characters', 'In cả 16 chữ')} 打印全部</button><button class="f1-btn ghost sm" onclick="window.App.f3PrintAll('basic')">🖨 ${Lg('Print 一–十', 'In 一–十')}</button></div>
        <div class="f2-chars wide">${chars.map((x) => `<button class="${x.c === cur.c ? 'on' : ''}" onclick="window.App.f3W('${x.c}')">${x.c}</button>`).join('')}</div>
        ${padHtml(cur.c, App._f2meta[cur.c], [])}</div>
        <div class="f1-small">${Lg('Every other number is built from these 16 characters, so you never need new ones. 其他数字都由这些汉字组成。', 'Mọi số khác đều ghép từ 16 chữ này nên bạn không cần học thêm chữ mới. 其他数字都由这些汉字组成。')}</div>
        ${nav(2, 3, Lg('Back: Numbers', 'Quay lại: Số') + ' 数字', Lg('Next: Practice', 'Tiếp: Luyện tập') + ' 练习', 'window.App.f3Go(1)', 'window.App.f3Go(3)')}`;
    } else {
      const D = items3(); const p = st3.part; const list = D[p]; const i = Math.min(st3.q[p], list.length - 1); const it = list[i]; const res = st3.res[p][i]; const txt = st3.text[p + i] || '';
      const all = PARTS.flatMap((k) => D[k].map((_, n) => st3.res[k][n])); const total = all.length; const nA = all.filter(Boolean).length; const ok = all.filter((v) => v === 'ok').length; const pct = Math.round(nA / total * 100);
      const picked = st3.pick[p + i];
      const input = it.kind === 'mcq'
        ? `<div class="nl-opts">${it.options.map((o, k) => `<button class="nl-opt ${res && k === it.correct ? 'ok' : ''} ${res && k === picked && k !== it.correct ? 'bad' : ''}" ${res ? 'disabled' : ''} onclick="window.App.f3Pick(${k})">${esc(o)}</button>`).join('')}</div>`
        : `<div class="f2-qin"><input id="f3-in" class="f2-input ${res || ''}" value="${esc(txt)}" ${res ? 'disabled' : ''} placeholder="${it.kind === 'num' ? Lg('digits…', 'chữ số…') : 'pinyin…'}" ${it.kind === 'num' ? 'inputmode="numeric"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" oninput="window.App.f3Type(this.value)" onkeydown="if(event.key==='Enter')window.App.f3Check()">
          ${it.kind === 'py' ? `<div class="f2-tones">${[1, 2, 3, 4].map((t) => `<button ${res ? 'disabled' : ''} onclick="window.App.f3Tone(${t})">${'āáǎà'[t - 1]}</button>`).join('')}</div>` : ''}</div>`;
      const tip = it.kind === 'py' ? Lg('Tip: type <b>shi2wu3</b> or use the tone buttons on the last vowel. 2 before 百/千/万/亿 can be 两 (liǎng) or 二 (èr). 可输入 shi2wu3，或点声调键。', 'Mẹo: gõ <b>shi2wu3</b> hoặc dùng nút thanh điệu ở nguyên âm cuối. Số 2 trước 百/千/万/亿 có thể là 两 (liǎng) hoặc 二 (èr).')
        : it.kind === 'num' ? Lg('Tip: commas and spaces are fine. 逗号和空格都可以。', 'Mẹo: có thể dùng dấu phẩy hoặc khoảng trắng.') : Lg('Watch the 零, the 万 / 亿 and the 一 before 十.', 'Chú ý 零, 万 / 亿 và chữ 一 trước 十.');
      body = `<div class="f1-prac"><div class="f1-panel main"><div class="f1-tabs nl-tabs">${PARTS.map((k) => `<button class="${p === k ? 'on' : ''}" onclick="window.App.f3Part('${k}')">${k} · ${partTitle(k)} (${D[k].length})</button>`).join('')}</div>
        <div class="f1-qh"><b>${partTask(p)}</b><span>${Lg('Question', 'Câu')} ${i + 1} / ${list.length}</span></div>
        <div class="f2-q"><div class="f2-qshow">${esc(it.show)}</div>${input}</div>
        <div class="f1-small">${tip}</div>
        ${res ? `<div class="f1-fb ${res}">${res === 'ok' ? '✅ ' + Lg('Correct!', 'Chính xác!') + ' 答对了！' : '❌ ' + Lg('Not quite.', 'Chưa đúng.') + ' 再想想。'} ${Lg('Answer', 'Đáp án')} 答案: <b>${esc(answerText(it))}</b>${it.kind === 'mcq' ? '' : ` — <span class="zh">${esc(it.kind === 'num' ? it.show : it.hz)}</span>`}</div>` : ''}
        <div class="f1-qa">${it.kind === 'mcq' ? '' : `<button class="f1-btn main" ${res ? 'disabled' : ''} onclick="window.App.f3Check()">✓ ${Lg('Check answer', 'Kiểm tra')} 检查答案</button>`}<button class="f1-btn ghost" ${res ? '' : 'disabled'} onclick="window.App.f3Next()">${i + 1 < list.length ? Lg('Next question', 'Câu tiếp') + ' 下一题' : (p !== 'D' ? Lg('Next part', 'Phần tiếp') : Lg('Finish', 'Hoàn thành') + ' 完成')} →</button></div></div>
        <aside class="f1-side"><div class="f1-panel"><div class="f1-ph">${Lg('Practice progress', 'Tiến độ luyện tập')} 练习进度</div><div class="f1-big">${nA} / ${total}</div><div class="f1-bar"><i style="width:${pct}%"></i></div><div class="f1-small">${Lg('Correct', 'Đúng')} 答对 <b>${ok}</b> · ${pct}%</div></div>
        ${nA === total ? `<div class="f1-fin">🎉 ${Lg('Lesson complete', 'Hoàn thành bài')} 完成！ ${Lg('Score', 'Điểm')} 得分 <b>${ok} / ${total}</b><button class="f1-btn main sm" onclick="window.App.f3Reset()">↻ ${Lg('Start over', 'Làm lại')} 重新开始</button></div>` : ''}
        <div class="f1-tag">✏️ ${Lg('App-created exercises 自编练习 — not from the Workbook. Answers are computed by the same reader that teaches the lesson.', 'Bài tập do ứng dụng tự biên soạn 自编练习 — không lấy từ Workbook. Đáp án do chính bộ đọc số của bài học tính ra.')}</div></aside></div>
        ${nav(3, 3, Lg('Back: Writing', 'Quay lại: Viết') + ' 书写', '', 'window.App.f3Go(2)', '')}`;
    }
    box3.innerHTML = `<div class="f1-wrap">${header('03', '数字', Lg('Chinese Numbers', 'Số đếm tiếng Trung'), Lg('Count in Chinese from 0 to trillions: 十 百 千 万 亿 万亿. 从 0 数到万亿。', 'Đếm bằng tiếng Trung từ 0 đến nghìn tỷ: 十 百 千 万 亿 万亿. 从 0 数到万亿。'), st3.step === 1 ? 'hello' : st3.step === 2 ? 'learning' : 'practice')}${steps([Lg('Numbers', 'Số') + ' 数字', Lg('Writing', 'Viết') + ' 书写', Lg('Practice', 'Luyện tập') + ' 练习'], st3.step, 'f3Go')}${body}</div>`;
    S3.set(st3); if (st3.step === 2) { const names = []; mountPad(st3.wchar, names); }
  }
  App.f3PrintAll = (scope) => {
    const chars = App.numChars(); const list = scope === 'basic' ? chars.slice(0, 10) : chars;
    App.printWritingSheetMulti(list.map((x) => ({ char: x.c, pinyin: x.py, meaning: x.en })), { annotated: true, title: scope === 'basic' ? 'Numbers 一-十 数字' : 'Chinese Numbers 数字' });
  };
  App._f3setCalc = (v) => { st3.calc = v; S3.set(st3); };
  App.f3Tab = (i) => { st3.tab = i; draw3(); };
  App.f3Go = (n) => { st3.step = n; draw3(); window.scrollTo({ top: 0 }); };
  App.f3W = (c) => { st3.wchar = c; draw3(); };
  App.f3Part = (p) => { st3.part = p; draw3(); };
  App.f3Type = (v) => { st3.text[st3.part + st3.q[st3.part]] = v; S3.set(st3); };
  App.f3Tone = (t) => {
    const NP = window.NumPractice; const el = document.getElementById('f3-in'); if (!el) return; const v = NP.fromNumeric(el.value).normalize('NFC');
    const mm = /([bcdfghjklmnpqrstwxyz]*[aeiouüvÀ-ǜ]+[ngr]*)$/i.exec(v); if (!mm) return;
    el.value = v.slice(0, v.length - mm[1].length) + NP.tonify(mm[1], t); App.f3Type(el.value); el.focus();
  };
  const record3 = (p, i, ok) => {
    st3.res[p][i] = ok ? 'ok' : 'bad'; S3.set(st3); const D = items3();
    if (App.doneTrack) App.doneTrack('f3-practice', PARTS.flatMap((k) => D[k].map((_, n) => st3.res[k][n]))); draw3();
  };
  App.f3Check = () => { const p = st3.part, i = st3.q[p]; const it = items3()[p][i]; const v = st3.text[p + i]; if (!v || !v.trim() || st3.res[p][i]) return; record3(p, i, window.NumPractice.check(it, v)); };
  App.f3Pick = (k) => { const p = st3.part, i = st3.q[p]; const it = items3()[p][i]; if (st3.res[p][i]) return; st3.pick[p + i] = k; record3(p, i, k === it.correct); };
  App.f3Next = () => { const D = items3(); const p = st3.part; if (st3.q[p] + 1 < D[p].length) st3.q[p] += 1; else if (p !== 'D') st3.part = PARTS[PARTS.indexOf(p) + 1]; draw3(); };
  App.f3Reset = () => { st3 = Object.assign(fresh3(), { step: 3 }); draw3(); };

  // ------------------------------------------------------------ hooks
  orig2 = App.renderStrokePracticeScreen;
  if (orig2) App.renderStrokePracticeScreen = function (container) {
    if (this.activeLesson && this.activeLesson.id === 'foundation-l2') { box2 = container; st2 = Object.assign({ step: 1, tab: 0, char: '' }, S2.get() || {}); st2.step = 1; draw2(); return; }
    return orig2.apply(this, arguments);
  };
  const origD = App.renderLessonDetailScreen;
  App.renderLessonDetailScreen = function (container) {
    if (this.activeLesson && this.activeLesson.id === 'foundation-l3') { box3 = container; st3 = Object.assign(fresh3(), S3.get() || {}); st3.step = 1; draw3(); return; }
    return origD.apply(this, arguments);
  };
})();
