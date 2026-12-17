// Workbook 练习册 — generic renderer driven by lesson.workbook (sections → pages → blocks), used by every HSK 3.0
// lesson added after Lesson 1 (Lesson 1 keeps its original, hand-built renderer in workbook.js).
//
//   lesson.workbook = { sections: [ { id, title_en, title_zh, pages: [ { id, audio, title_en, title_zh, blocks: [...] } ] } ] }
//   block types: text · image · initials-finals · syllables · flashcards · exercise (kind: initials | finals | tones | dialogue)
//
// Exercises are multiple choice with per-question ✔, Check all, Reset and a score. Audio clips live in
// /assets/lessons/<lesson id>/audio/<page.audio>.mp3 (one per page). Adds methods onto window.App (loaded after app.js).
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  // Chinese–Vietnamese learners: the server adds a Vietnamese twin of the English wording (title_vi, instr_vi, head_vi, note_vi, vi)
  const wbT = App.wbT = App.wbT || ((o, f) => { const k = { title_en: 'title_vi', instr_en: 'instr_vi', head_en: 'head_vi', note: 'note_vi', en: 'vi', source_note: 'source_note_vi' }[f]; return (o && ((App.lang === 'VI' && k && o[k]) || o[f])) || ''; });
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const TONE_MARKS = ['ā', 'á', 'ǎ', 'à'];
  const LOOKALIKE = {
    b: 'p', p: 'b', d: 't', t: 'd', g: 'k', k: 'g', j: 'q', q: 'j', z: 'c', c: 'z', zh: 'ch', ch: 'zh', sh: 's', s: 'sh', x: 'sh', n: 'l', l: 'n', f: 'h', h: 'f',
    ian: 'iang', in: 'ing', ing: 'in', ia: 'ie', ie: 'ia', iao: 'iu', iu: 'iao', iang: 'ian', iong: 'ing', i: 'ü', 'ü': 'i', 'üe': 'ie', 'üan': 'ian', 'ün': 'in',
  };

  App.wb2 = App.wb2 || { tab: 1, inputs: {}, tone: {}, picks: {}, res: {}, lid: null };

  function seeded(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  }
  const key = (page, i) => `${page.id}:${i}`;
  const lessonOf = () => App.activeLesson;
  const pageOf = (id) => {
    const wb = lessonOf() && lessonOf().workbook;
    for (const s of (wb && wb.sections) || []) for (const p of s.pages) if (p.id === id) return p;
    return null;
  };
  const exOf = (page) => (page.blocks || []).find(b => b.type === 'exercise');

  // ---------------------------------------------------------------- content blocks
  function say(py) { App.sayToned ? App.sayToned(py) : App.playAudio(py); }
  const blocks = {
    text: (b) => `<div class="w2-text">${b.head_zh ? `<div class="w2-head"><b>${esc(b.head_zh)}</b> ${esc(wbT(b, 'head_en'))}</div>` : ''}
      <p class="wb-p">${esc(wbT(b, 'en')).split('\n').join('<br><br>')}<br><span class="wb-zh">${esc(b.zh).split('\n').join('<br><br>')}</span></p></div>`,
    // a scanned page of the printed workbook (tap to open full size)
    image: (b) => `<figure class="w2-fig"><a href="/assets/${esc(b.src)}" target="_blank" rel="noopener"><img src="/assets/${esc(b.src)}" alt="${esc(b.alt || 'Workbook page')}" loading="lazy"></a>${b.caption ? `<figcaption>${esc(b.caption)}</figcaption>` : ''}</figure>`,
    // writing prompt: optional picture + the word to use; the sample answer stays hidden until asked for
    sample: (b) => `<div class="w2-instr"><b>${esc(b.instr_zh || '')}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <div class="w2-samples">${b.rows.map((r) => `<div class="w2-sample"><span class="w2-sn">${esc(r.n)}</span>${r.img ? `<img src="/assets/${esc(r.img)}" alt="Picture ${esc(r.n)}" loading="lazy">` : ''}<div class="w2-sb">${r.word ? `<div class="w2-sw">Use 用词: <b class="zh">${esc(r.word)}</b></div>` : ''}${r.prompt ? `<div class="zh w2-sp">${esc(r.prompt)}</div>` : ''}<details><summary>${App.lang === 'VI' ? 'Xem đáp án mẫu' : 'Show sample answer'} 参考答案</summary><div class="zh w2-sa">${esc(r.sample)}</div></details></div></div>`).join('')}</div>`,
    // tap-to-hear word cards: [{zh, py}]
    wordcards: (b) => `<div class="w2-instr"><b>${esc(b.instr_zh || '')}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <div class="w2-wcards">${b.cards.map(c => `<button onclick="window.App.playAudio('${esc(c.zh)}')"><span class="zh">${esc(c.zh)}</span><small>${esc(c.py || '')}</small></button>`).join('')}</div>`,
    // word-building cards: a + b → result
    combine: (b) => `<div class="w2-instr"><b>${esc(b.instr_zh || '')}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <div class="w2-combos">${b.rows.map(r => `<div class="w2-combo"><span class="zh">${esc(r.a[0])}<small>${esc(r.a[1])}</small></span><i>+</i><span class="zh">${esc(r.b[0])}<small>${esc(r.b[1])}</small></span><i>→</i><button class="zh res" onclick="window.App.playAudio('${esc(r.r[0])}')">${esc(r.r[0])}<small>${esc(r.r[1])}</small></button></div>`).join('')}</div>`,
    // characters to write: [{ch, word, sent}]
    trace: (b) => `<div class="w2-instr"><b>${esc(b.instr_zh || '')}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <div class="w2-trace">${b.rows.map(r => `<div class="w2-trace-row"><button class="big zh" onclick="window.App.playAudio('${esc(r.ch)}')">${esc(r.ch)}</button><div><b class="zh">${esc(r.word)}</b><span class="zh">${esc(r.sent)}</span></div></div>`).join('')}</div>`,
    'initials-finals': (b) => `<div class="w2-instr"><b>${esc(b.instr_zh)}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <div class="wb-itable"><div class="wb-ihead"><b>Initials 声母</b><b>Finals 韵母</b></div><div class="wb-ibody">
      <div class="wb-icol"><div>${b.initials.map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
      <div class="wb-icol">${b.finals.map(r => `<div>${r.map(x => `<span>${esc(x)}</span>`).join('')}</div>`).join('')}</div></div></div>`,
    table: (b) => `<div class="w2-instr"><b>${esc(b.instr_zh || '')}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <table class="w2-table"><thead><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${b.rows.map(r => `<tr>${r.map((c, n) => n === 0 ? `<td class="zh">${esc(c)}</td>` : `<td><button class="w2-say" onclick="window.App.playAudio('${esc(r[0])}')">🔊</button> ${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
    syllables: (b) => `<div class="w2-instr"><b>${esc(b.instr_zh)}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <div class="w2-syl">${b.rows.map(r => `<div class="w2-syl-row">${r.map(s => `<button onclick="window.App.w2Say('${esc(s)}')">${esc(s)}</button>`).join('')}</div>`).join('')}</div>`,
    flashcards: (b) => `<div class="w2-instr"><b>${esc(b.instr_zh)}</b> <span>${esc(wbT(b, 'instr_en'))}</span></div>
      <div class="wb-flashes c4">${b.cards.map(c => `<button class="wb-flash" onclick="window.App.playAudio('${esc(c.hanzi)}')"><div class="wb-flash-img"><img src="/assets/${esc(c.image)}" alt="${esc(c.pinyin)}" loading="lazy"></div>
        <div class="wb-flash-cap"><span>🔊</span><b>${esc(c.pinyin)}</b><i>${esc(c.hanzi)}</i>${c.meaning ? `<small class="wb-flash-mean">${esc(c.meaning)}</small>` : ''}</div></button>`).join('')}</div>`,
  };
  App.w2Say = function (s) { say(s); };

  // ---------------------------------------------------------------- exercises
  function options(page, ex, i) {
    const right = ex.answers[i];
    const r = seeded(`${page.id}:${i}`);
    const out = [...right];
    const add = (x) => { if (x && !out.includes(x) && (ex.pool || []).includes(x)) out.push(x); };
    right.forEach(a => add(LOOKALIKE[a]));
    const rest = (ex.pool || []).filter(x => !out.includes(x));
    while (out.length < 4 && rest.length) add(rest.splice(Math.floor(r() * rest.length), 1)[0]);
    for (let a = out.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [out[a], out[b]] = [out[b], out[a]]; }
    return out;
  }
  function grade(page, ex, i) {
    const w = App.wb2, k = key(page, i);
    if (ex.kind === 'tones') { const t = w.tone[k]; return t == null ? 'empty' : t === ex.answers[i] ? 'ok' : 'bad'; }
    if (ex.kind === 'fill') { const v = (w.inputs[k] || '').trim(); return !v ? 'empty' : v === ex.answers[i] ? 'ok' : 'bad'; }
    if (ex.kind === 'dialogue' || ex.kind === 'pair' || ex.kind === 'mcq') { const p = w.picks[k]; return p == null ? 'empty' : p === ex.answers[i] ? 'ok' : 'bad'; }
    const v = w.inputs[k];
    return !v ? 'empty' : ex.answers[i].includes(v) ? 'ok' : 'bad';
  }
  function expected(ex, i) {
    if (ex.kind === 'tones') return TONE_MARKS[ex.answers[i] - 1];
    if (ex.kind === 'dialogue') return `dialogue ${ex.answers[i] + 1}`;
    if (ex.kind === 'pair') return ex.prompts[i][ex.answers[i]];
    if (ex.kind === 'mcq' || ex.kind === 'fill') return ex.answers[i];
    return ex.answers[i][0];
  }
  function count(ex) { return ex.kind === 'dialogue' ? ex.pictures.length : (ex.kind === 'mcq' || ex.kind === 'fill') ? ex.questions.length : ex.prompts.length; }
  function mark(page, ex, i) {
    const r = App.wb2.res[key(page, i)];
    if (!r) return '';
    if (r === 'ok') return '<span class="wb-res ok">✓</span>';
    return `<span class="wb-res bad">${r === 'empty' ? '…' : '✗'} <small>→ ${esc(expected(ex, i))}</small></span>`;
  }
  function toolbar(page, ex) {
    const n = count(ex);
    const done = Array.from({ length: n }, (_, i) => App.wb2.res[key(page, i)]).filter(Boolean);
    const ok = done.filter(r => r === 'ok').length;
    const doneBadge = App.doneTrack('wb2-' + page.id, Array.from({ length: n }, (_, i) => App.wb2.res[key(page, i)]));
    return `<div class="wb-toolbar">${doneBadge}<button class="wb-check" onclick="window.App.w2CheckAll('${page.id}')">✔ Check all <em>检查全部</em></button>
      <button class="wb-reset" onclick="window.App.w2Reset('${page.id}')">↺ Reset <em>重做</em></button>${done.length ? `<span class="wb-score">Score: <b>${ok}</b> / ${n}</span>` : ''}</div>`;
  }
  function exerciseHtml(page, ex) {
    const w = App.wb2;
    let body = '';
    if (ex.kind === 'mcq' || ex.kind === 'fill') {
      const shared = ex.shared_image ? `<img class="w2-shared" src="/assets/${esc(ex.shared_image)}" alt="Pictures">` : '';
      const palette = ex.palette ? `<div class="w2-palette">${ex.palette.map(o => `<figure><img src="/assets/${esc(o.img)}" alt="${esc(o.k)}" loading="lazy"><figcaption>${esc(o.k)}</figcaption></figure>`).join('')}</div>` : '';
      const bank = ex.bank ? `<div class="w2-bank">${ex.bank.map(o => `<div><b>${esc(o.k)}</b><span class="zh">${esc(o.t)}</span>${o.p ? `<small>${esc(o.p)}</small>` : ''}</div>`).join('')}</div>` : '';
      body = `${shared}${palette}${bank}<div class="wb-qcards mcq">${ex.questions.map((q, i) => {
        const k = key(page, i), r = w.res[k], picked = w.picks[k];
        const field = ex.kind === 'fill';
        const opts = field ? `<input class="w2-fill ${r === 'ok' ? 'ok' : r ? 'bad' : ''}" type="text" autocomplete="off" placeholder="${esc(ex.placeholder || '✎')}" value="${esc(w.inputs[k] || '')}" oninput="window.App.w2Type('${page.id}', ${i}, this.value)" onkeydown="if(event.key==='Enter')window.App.w2Check('${page.id}', ${i})">` : (q.options || ex.options || []).map(o => {
          const cls = r ? (o.k === ex.answers[i] ? 'ok' : picked === o.k ? 'bad' : '') : (picked === o.k ? 'sel' : '');
          return `<button class="wb-opt ${cls} ${o.img ? 'has-img' : ''}" onclick="window.App.w2Pick('${page.id}', ${i}, '${esc(o.k)}')"><i>${picked === o.k ? '◉' : '○'}</i><b class="mcq-k">${esc(o.k)}</b>${o.img ? `<img class="mcq-oimg" src="/assets/${esc(o.img)}" alt="${esc(o.k)}" loading="lazy">` : ''}<span>${esc(o.t || '')}${o.p ? `<small>${esc(o.p)}</small>` : ''}</span></button>`;
        }).join('');
        const zh = (q.text || '').split('\n').map(t => `<div class="mcq-zh">${esc(t)}</div>`).join('');
        const py = q.pinyin ? `<div class="mcq-py">${esc(q.pinyin).split(' / ').join('<br>')}</div>` : '';
        const sub = q.q_text ? `<div class="mcq-sub"><b>★ ${esc(q.q_text)}</b>${q.q_py ? `<div class="mcq-py">${esc(q.q_py)}</div>` : ''}</div>` : '';
        return `<div class="wb-qcard mcq-q"><span class="wb-qn">${esc(q.n)}</span>${zh}${py}${q.image ? `<img src="/assets/${esc(q.image)}" alt="Question ${esc(q.n)}">` : ''}${sub}
          <div class="mcq-opts ${ex.optsRow ? 'row' : ''}">${opts}</div><div class="wb-cellrow">${field ? `<button class="wb-chk wide" onclick="window.App.w2Check('${page.id}', ${i})">✔ Check</button>` : ''}${mark(page, ex, i)}</div></div>`;
      }).join('')}</div>`;
    } else if (ex.kind === 'dialogue') {
      body = `<div class="wb-qcards">${ex.pictures.map((src, i) => {
        const k = key(page, i), r = w.res[k], picked = w.picks[k];
        const opts = ex.dialogues.map((d, di) => {
          const cls = r ? (di === ex.answers[i] ? 'ok' : picked === di ? 'bad' : '') : (picked === di ? 'sel' : '');
          return `<button class="wb-opt ${cls}" onclick="window.App.w2Pick('${page.id}', ${i}, ${di})"><i>${picked === di ? '◉' : '○'}</i><span>${d.map(l => `${esc(l.speaker)}: ${esc(l.hanzi)}`).join('<br>')}</span></button>`;
        }).join('');
        return `<div class="wb-qcard"><span class="wb-qn">${i + 1}</span><img src="/assets/${esc(src)}" alt="Picture ${i + 1}">${opts}
          <div class="wb-cellrow">${mark(page, ex, i)}</div></div>`;
      }).join('')}</div>`;
    } else {
      const cells = ex.prompts.map((pr, i) => {
        const k = key(page, i), r = w.res[k];
        let q, choices;
        if (ex.kind === 'pair') {
          const p = w.picks[k];
          q = `<b class="wb-base">${i + 1}.</b>`;
          choices = `<div class="wb-tonepick wb-choices">${pr.map((o, n) => `<button class="${p === n ? 'on' : ''}" onclick="window.App.w2Pick('${page.id}', ${i}, ${n})">${esc(o)}</button>`).join('')}</div>`;
        } else if (ex.kind === 'tones') {
          const t = w.tone[k];
          q = `<b class="wb-base">${esc(pr)}</b>`;
          choices = `<div class="wb-tonepick">${TONE_MARKS.map((m, n) => `<button class="${t === n + 1 ? 'on' : ''}" onclick="window.App.w2Tone('${page.id}', ${i}, ${n + 1})">${m}</button>`).join('')}</div>`;
        } else {
          const chosen = w.inputs[k];
          q = ex.kind === 'initials' ? `<span class="wb-q"><b class="wb-blank">?</b> <b>${esc(pr)}</b></span>` : `<span class="wb-q"><b>${esc(pr)}</b> <b class="wb-blank">?</b></span>`;
          choices = `<div class="wb-tonepick wb-choices">${options(page, ex, i).map(o => `<button class="${chosen === o ? 'on' : ''}" onclick="window.App.w2Choose('${page.id}', ${i}, '${esc(o)}')">${esc(o)}</button>`).join('')}</div>`;
        }
        return `<div class="wb-cell tone ${r === 'ok' ? 'is-ok' : r ? 'is-bad' : ''}"><div class="wb-cellrow">${q}${ex.kind === 'pair' || ex.kind === 'tones' ? '' : `<button class="wb-chk" title="Check this answer" onclick="window.App.w2Check('${page.id}', ${i})">✔</button>`}</div>${choices}${mark(page, ex, i)}</div>`;
      }).join('');
      body = `<div class="wb-cells c${ex.kind === 'tones' ? 4 : 3}">${cells}</div>`;
    }
    return `${toolbar(page, ex)}${body}${ex.note ? `<div class="wb-note">${esc(wbT(ex, 'note'))}</div>` : ''}`;
  }
  function pageContent(page) {
    return (page.blocks || []).map(b => (b.type === 'exercise' ? exerciseHtml(page, b) : (blocks[b.type] ? blocks[b.type](b) : ''))).join('');
  }

  // ---------------------------------------------------------------- page / tab chrome
  function audioOf(page) {
    return page.audio ? `<audio class="wb-audio wb-clip" controls preload="none" src="/assets/lessons/${esc(lessonOf().id)}/audio/${esc(page.audio)}.mp3" title="Recording for this page"></audio>` : '';
  }
  function pageHtml(page) {
    return `<div class="wb-body wb-solo"><div class="wb-main"><div class="wb-ptitle"><span>${esc(wbT(page, 'title_en'))} <em>${esc(page.title_zh)}</em></span>${audioOf(page)}</div>
      <div class="wb-content" id="w2c-${esc(page.id)}">${pageContent(page)}</div></div></div>`;
  }
  function cardHtml(lesson) {
    const secs = lesson.workbook.sections;
    const tab = Math.min(Math.max(App.wb2.tab || 1, 1), secs.length);
    const sec = secs[tab - 1];
    const tabs = secs.map((s, i) => `<button class="wb-tab ${i + 1 === tab ? 'active' : ''}" onclick="window.App.w2Tab(${i + 1})"><span>${i + 1}</span>${esc(wbT(s, 'title_en'))}<em>${esc(s.title_zh)}</em></button>`).join('');
    const next = tab < secs.length ? `<div class="wb-nav"><span></span><span></span><button class="wb-next" onclick="window.App.w2Tab(${tab + 1})">Next: ${esc(wbT(secs[tab], 'title_en'))} <em>${esc(secs[tab].title_zh)}</em> ›</button></div>` : '';
    return `<div class="wb-head"><div class="wb-htitle"><img src="/assets/mascot/learning.png" alt="" style="height:44px;width:auto;vertical-align:middle;margin-right:8px;">Workbook <em>练习册</em></div><div class="wb-hsub">${secs.map(s => `${esc(wbT(s, 'title_en'))} <em>${esc(s.title_zh)}</em>`).join(' · ')}</div></div>
      <div class="wb-tabs">${tabs}</div>
      <div class="wb-ribbon"><span>${esc(wbT(sec, 'title_en'))} <em>${esc(sec.title_zh)}</em></span></div>
      ${sec.pages.map(pageHtml).join('')}${next}`;
  }

  App.renderWorkbook2 = function (lesson) {
    if (App.wb2.lid !== lesson.id) App.wb2 = { tab: 1, inputs: {}, tone: {}, picks: {}, res: {}, lid: lesson.id };
    return `<div class="wb-card" id="lesson-section-2" data-no-i18n>${cardHtml(lesson)}</div>`;
  };
  function redrawPage(pageId) {
    const page = pageOf(pageId), el = document.getElementById('w2c-' + pageId);
    if (page && el) el.innerHTML = pageContent(page);   // only the content: the audio player is never re-created
  }

  App.w2Tab = function (t) {
    this.wb2.tab = t;
    const host = document.getElementById('lesson-section-2');
    if (host) { host.innerHTML = cardHtml(lessonOf()); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  };
  App.w2Choose = function (pageId, i, opt) { const p = pageOf(pageId); this.wb2.inputs[key(p, i)] = opt; delete this.wb2.res[key(p, i)]; redrawPage(pageId); };
  App.w2Tone = function (pageId, i, t) { const p = pageOf(pageId); if (this.wb2.res[key(p, i)]) return; this.wb2.tone[key(p, i)] = t; this.wb2.res[key(p, i)] = grade(p, exOf(p), i); redrawPage(pageId); };   // choosing = checking
  App.w2Type = function (pageId, i, v) { const p = pageOf(pageId); this.wb2.inputs[key(p, i)] = v; };   // no redraw: keeps the caret
  App.w2Pick = function (pageId, i, d) { const p = pageOf(pageId); if (this.wb2.res[key(p, i)]) return; this.wb2.picks[key(p, i)] = d; this.wb2.res[key(p, i)] = grade(p, exOf(p), i); redrawPage(pageId); };   // first answer counts
  App.w2Check = function (pageId, i) { const p = pageOf(pageId); this.wb2.res[key(p, i)] = grade(p, exOf(p), i); redrawPage(pageId); };
  App.w2CheckAll = function (pageId) {
    const p = pageOf(pageId), ex = exOf(p);
    let empty = 0;
    for (let i = 0; i < count(ex); i++) { const r = grade(p, ex, i); this.wb2.res[key(p, i)] = r; if (r === 'empty') empty++; }
    if (empty) this.showToast(`${empty} question${empty > 1 ? 's' : ''} not answered yet.`);
    redrawPage(pageId);
  };
  App.w2Reset = function (pageId) {
    const p = pageOf(pageId), ex = exOf(p);
    for (let i = 0; i < count(ex); i++) { const k = key(p, i); delete this.wb2.res[k]; delete this.wb2.inputs[k]; delete this.wb2.tone[k]; delete this.wb2.picks[k]; }
    redrawPage(pageId);
  };
})();
