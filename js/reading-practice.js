/* reading-practice.js — Practice › Reading 阅读 (hub + 6 modes). Mounted by practice2.js: App.readingPractice.mount(host, ctx).
 * Everything comes from the lesson's own sentences and dialogues (reading-practice-gen.js). Rules as on the other Practice screens:
 * 3 hearts, -10 XP per heart, choosing an answer checks it right away, back button, sound effects, Vietnamese UI (PracticeI18n).
 * It reuses the look of the Grammar / Listening screens (gp-*, lp-* classes). */
(function () {
  'use strict';
  const App = window.App; const G = window.ReadingPracticeGen;
  if (!App || !G) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const lang = () => (App.lang === 'VI' ? 'VI' : 'EN');
  // Pinyin next to the Chinese is switched per practice mode (checkbox on each mode card and on the question screen).
  const pyMode = () => (R.view === 'quiz' && R.qs[R.i] ? R.qs[R.i].rmode : 'all');
  const pyOnFor = (m) => LS.get('vp_pinyin_v1', {})['reading_' + m] !== false;
  const setPyFor = (m, v) => { const o = LS.get('vp_pinyin_v1', {}); o['reading_' + m] = v; LS.set('vp_pinyin_v1', o); };
  const pyOn = () => pyOnFor(pyMode());
  const sfxOn = () => LS.get('vp_sfx', true) !== false;
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const LET = ['A', 'B', 'C', 'D']; const CLEAR = 2;
  const R = { host: null, ctx: null, lessonId: null, level: null, view: 'hub', mode: 'choose', qs: [], i: 0, sel: null, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: false, placed: null, mm: null, hinted: false };
  const txt = (o) => (typeof o === 'string' ? o : o.text);

  // ---------- progress ----------
  const nw = (v) => (v && typeof v === 'object' ? { n: v.n || 1, t: v.t || 0, c: v.c || 0 } : { n: 1, t: 0, c: 0 });
  const store = () => LS.get('rp_mastery_v1', {});
  const lstore = (all) => { const x = (all[R.lessonId] = all[R.lessonId] || {}); x.ok = x.ok || {}; x.wrong = x.wrong || {}; return x; };
  function remember(key, ok, mode) {
    const all = store(); const x = lstore(all); let cleared = false;
    if (ok) { (x.ok[mode] = x.ok[mode] || {})[key] = 1; if (x.wrong[key]) { const w = nw(x.wrong[key]); w.c += 1; if (w.c >= CLEAR) { delete x.wrong[key]; cleared = true; } else x.wrong[key] = w; } }
    else { const had = !!x.wrong[key]; const w = nw(x.wrong[key]); w.n = had ? w.n + 1 : 1; w.t = Date.now(); w.c = 0; x.wrong[key] = w; }
    LS.set('rp_mastery_v1', all);
    const t = new Date(); const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const log = LS.get('pr_daily_v1', {}); const d = log[day] || { ok: 0, n: 0 }; d.n += 1; if (ok) d.ok += 1; log[day] = d; LS.set('pr_daily_v1', log);
    return cleared;
  }
  const wrongKeys = () => Object.keys(lstore(store()).wrong);
  const modeDone = (m) => { const x = lstore(store()); return Object.keys(x.ok[m] || {}).filter((k) => !x.wrong[k]).length; };
  const masteredAll = () => { const x = lstore(store()); const s = new Set(); Object.keys(x.ok).forEach((m) => Object.keys(x.ok[m]).forEach((k) => { if (!x.wrong[k]) s.add(k); })); return s.size; };
  const speak = (t) => { try { App.playAudio(t, 'zh-CN', 0.9); } catch (e) { /* audio optional */ } };

  // ---------- session ----------
  function start(only, review, mode) {
    mode = mode || 'choose';
    const reviewing = !!(only && only.length); const qn = reviewing ? 10 : mode === 'match' ? 10 : 20; const gen = () => App.practiceRelated ? App.practiceRelated.blend(R.ctx, (les, k) => G.build(mode, les, k, null, lang(), only, les === R.ctx.lesson && App.practiceRelated ? Object.assign(App.practiceRelated.sentences(R.ctx), { vocab: App.practiceRelated.levelVocab(R.ctx), no: App.practiceRelated.curNo(R.ctx) }) : null), qn, only) : G.build(mode, R.ctx.lesson, qn, null, lang(), only);
    let qs = gen(); if (App.practiceRelated && !reviewing) qs = App.practiceRelated.finalize(qs, gen, `rp|${R.lessonId}|${mode}`, qn);
    if (!qs.length) { if (App.showToast) App.showToast('Not enough reading exercises for this practice yet.'); return; }
    Object.assign(R, { view: 'quiz', mode, qs, i: 0, sel: null, picked: null, locked: false, ok: false, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, cleared: [], review: !!review, placed: null, mm: null, hinted: false }); PracticeXP.begin(R);
    paint();
  }
  const isEnd = () => R.i >= R.qs.length - 1;
  const saveQ = () => { R.st[R.i] = { sel: R.sel, picked: R.picked, locked: R.locked, ok: R.ok, placed: R.placed, mm: R.mm, hinted: R.hinted }; };
  function loadQ() { Object.assign(R, R.st[R.i] || { sel: null, picked: null, locked: false, ok: false, placed: null, mm: null, hinted: false }); }
  function settle(q, correct, user) {
    if (remember(q.key, R.ok, q.rmode)) R.cleared.push(q.key);
    R.results.push({ q, ok: R.ok });
    if (R.ok) R.xp = PracticeXP.add(R.xp, true, R); else { R.hearts = Math.max(0, R.hearts - 1); R.xp = PracticeXP.add(R.xp, false, R); if (R.hearts <= 0 && R.endAt < 0) R.endAt = R.i; }
    if (App.practiceSfx) App.practiceSfx.play(R.ok);
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      questionId: `gen:${R.lessonId}:rp:${q.rmode}:${q.key}`, lessonId: R.lessonId, skill: 'reading', isCorrect: R.ok, prompt: q.key, options: [correct], correctAnswer: correct, userAnswer: user, ...PracticeXP.stamp(R) }) })
      .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    paint();
  }
  function pick(k) {
    const q = R.qs[R.i]; if (R.locked) return; R.sel = k; R.picked = k; R.locked = true; R.ok = k === q.answer; settle(q, q.mode === 'fill' ? q.word : txt(q.options[q.answer]), txt(q.options[k]));
  }
  function placeAt(bi, pos) {
    const q = R.qs[R.i]; if (R.locked) return; R.placed = R.placed || []; const at = R.placed.indexOf(bi); if (at >= 0) { R.placed.splice(at, 1); if (pos != null && pos > at) pos -= 1; }
    if (R.placed.length >= q.parts.length) { paint(); return; }
    R.placed.splice(pos == null ? R.placed.length : Math.min(pos, R.placed.length), 0, bi);
    if (R.placed.length === q.parts.length) { const built = R.placed.map((b) => q.bank[b]); R.picked = built.join(''); R.locked = true; R.ok = built.join('') === q.parts.join(''); settle(q, q.parts.join(''), built.join('')); } else paint();
  }
  function mmState() { if (!R.mm) R.mm = { sel: null, pairs: {}, n: 0, num: {}, checked: false, res: {} }; return R.mm; }
  function checkMatch() {
    const q = R.qs[R.i]; const mm = mmState(); if (R.locked || Object.keys(mm.pairs).length < q.pairs.length) return; let bad = 0;
    q.pairs.forEach((p, i) => { const ok = q.right[mm.pairs[i]] === p.tr; mm.res[i] = ok; if (!ok) bad += 1; });
    mm.checked = true; R.locked = true; R.ok = bad === 0; R.picked = 'm';
    q.pairs.forEach((p, i) => { if (remember(p.zh, mm.res[i], 'match')) R.cleared.push(p.zh); R.results.push({ q: { key: p.zh }, ok: mm.res[i] }); });
    if (!bad) R.xp = PracticeXP.add(R.xp, true, R); else { R.hearts = Math.max(0, R.hearts - 1); R.xp = PracticeXP.add(R.xp, false, R); if (R.hearts <= 0 && R.endAt < 0) R.endAt = R.i; }
    if (App.practiceSfx) App.practiceSfx.play(R.ok);
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: `gen:${R.lessonId}:rp:match:${q.key}`, lessonId: R.lessonId, skill: 'reading', isCorrect: R.ok, prompt: q.key, options: [q.key], correctAnswer: q.key, userAnswer: R.ok ? q.key : 'wrong', ...PracticeXP.stamp(R) }) }).then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    paint();
  }
  function next() { if (!R.locked) return; saveQ(); if (isEnd()) { R.view = 'result'; paint(); return; } R.i += 1; loadQ(); paint(); }
  function prev() { if (R.i <= 0) return; saveQ(); R.i -= 1; loadQ(); paint(); }

  // ---------- shared view pieces ----------
  const lessonLabel = (l) => `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${String(l.no).padStart(2, '0')} · ${l.zh || ''}`;
  const MODES = [
    { k: 'choose', en: 'Read & Choose', zh: '阅读选择', desc: 'Read the sentence and choose the correct answer.' },
    { k: 'match', en: 'Sentence Match', zh: '句子配对', desc: 'Match Chinese sentences to their meanings.' },
    { k: 'fill', en: 'Fill in the Blank', zh: '阅读填空', desc: 'Fill in the missing word of the sentence.' },
    { k: 'order', en: 'Sentence Order', zh: '句子排序', desc: 'Arrange the words to form a correct sentence.' },
    { k: 'passage', en: 'Passage Reading', zh: '短文阅读', desc: 'Read a short dialogue and answer the question.' },
    { k: 'tf', en: 'True or False', zh: '阅读判断', desc: 'Read the passage and decide if the statement is true.' },
    { k: 'fillw', en: 'Choose the Word', zh: '选词填空', desc: 'Choose the word that fills the blank (HSK 1).' },
    { k: 'qa', en: 'Question & Answer', zh: '问答配对', desc: 'Read a question and choose the right reply (HSK 1).' },
    { k: 'numtime', en: 'Numbers, Dates & Time', zh: '数字日期时间', desc: 'Say and write numbers, dates, time and money (HSK 1).' },
    { k: 'orderw', en: 'Sentence Order (HSK 1)', zh: '句子排序·HSK1', desc: 'Put the words in the right order (HSK 1).' },
    { k: 'gramw', en: 'Correct Sentence', zh: '选择正确句子', desc: 'Choose the sentence with correct grammar (HSK 1).' },
  ];
  const TIPS = { choose: 'Tap a character to explore.', match: 'Click a sentence, then click its meaning.', fill: 'Look at the words around the blank.', order: 'Drag or tap the words in the right order.', passage: 'Read the whole passage before you answer.', tf: 'Check the statement against the passage.', fillw: 'Read the whole sentence, then pick the word that fits.', qa: 'Think about what the question asks: who, what, where, how much?', numtime: 'Say the number in your head first, then match it.', orderw: 'Subject + time + place + verb + object.', gramw: 'Check the word order and the small words 的, 了, 吗, 在.' };
  const hearts = () => `<span class="vp-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < R.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  const lessonSelect = (cls) => { const lv = R.level || (R.ctx.lessons.find((l) => l.id === R.lessonId) || {}).level; return `<select class="${cls || ''}" data-rp-sel="lesson" aria-label="Lesson">${R.ctx.lessons.filter((l) => l.level === lv).map((l) => `<option value="${esc(l.id)}" ${l.id === R.lessonId ? 'selected' : ''}>${esc(lessonLabel(l))}</option>`).join('')}</select>`; };
  const levelSelect = () => { const lv = R.level || (R.ctx.lessons.find((l) => l.id === R.lessonId) || {}).level; return `<select class="lp-lsel" data-rp-sel="level" aria-label="HSK level">${[...new Set(R.ctx.lessons.map((x) => x.level))].map((x) => `<option value="${esc(x)}" ${x === lv ? 'selected' : ''}>${esc(String(x).toUpperCase())}</option>`).join('')}</select>`; };
  const fbBox = (q, ansText) => (R.locked ? `<div class="lp-fb ${R.ok ? 'ok' : 'bad'}">${R.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span>
    <div class="gp-cft"><b><i class="vp-fbi">${R.ok ? '✓' : '✕'}</i> ${R.ok ? 'Correct! 回答正确' : 'Not quite! 再接再厉'} <span class="cp-hz">${esc(ansText)}</span></b><div>${pyOn() && q.clip && q.clip.p ? `${esc(q.clip.p)}<br>` : ''}${q.clip && q.clip.m ? esc(q.clip.m) : ''}${q.why ? `<br>${esc(q.why)}` : ''}${R.endAt === R.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div></div>` : '');
  const foot = (auto) => (R.locked ? `<button type="button" class="lp-check" data-rp="next">${isEnd() ? 'See results 查看结果' : 'Next question 下一题'} →</button>` : auto || '<div class="lp-auto">Choose an answer and it is checked right away. 选择答案后自动检查</div>');
  function frame(name, body, extraSide) {
    const L0 = R.ctx.lessons.find((l) => l.id === R.lessonId) || {}; const N = R.qs.length; const nn = String(R.i + 1).padStart(2, '0'); const pct = Math.round((R.i + (R.locked ? 1 : 0)) / N * 100);
    const segs = R.qs.map((_, k) => { const s = k === R.i ? { locked: R.locked, ok: R.ok } : R.st[k]; return `<i class="lp-seg ${k === R.i ? 'cur' : ''} ${s && s.locked ? (s.ok ? 'ok' : 'bad') : ''}"></i>`; }).join('');
    const wrong = wrongKeys().length;
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L0.level || '').toUpperCase())}</b> / Practice / <a data-rp="hub">Reading</a> / ${name}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Reading · 阅读</h1><p>Read Chinese with confidence, one sentence at a time. 自信阅读，一句一句来。</p></div>
      <div class="vp-grid q"><div>
        <div class="lp-top"><label class="vp-pyt bar lp-py" data-rp="pytoggle"><input type="checkbox" ${pyOn() ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label><span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ ${R.xp} pts</span>
          <button type="button" class="vp-exit sm" data-rp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-rp="exit">⎘ Exit 退出</button></div>
        <div class="lp-moderow"><span class="lp-spill"><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">${name}</span><span class="lp-qseg">Question ${nn} / ${N}<span class="lp-segs">${segs}</span></span></div>
        ${body}<div class="vp-navrow"><button type="button" class="vp-prevbtn" data-rp="prev" ${R.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Lesson progress · 课程进度</h3><div class="lp-lpill">${esc(lessonLabel(L0))}</div><div class="lp-qrow"><b>Question ${nn} / ${N}</b><span>${pct}%</span></div><div class="vp-mbar"><i style="width:${pct}%"></i></div></div>
        ${extraSide || `<div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/g-ic-bulb.png" alt="">Reading tip · 阅读提示</h3><div class="gp-tip">${TIPS[R.qs[R.i].rmode] || ''}</div></div>`}
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-clip.png" alt="">Reading review · 阅读复习</h3><div class="lp-rv"><b>${wrong}</b> question${wrong === 1 ? '' : 's'} to review</div></div>
      </aside></div></div>`;
  }
  const optHtml = (q, withLetters) => q.options.map((o, k) => { const d = R.locked; const right = d && k === q.answer; const wrong = d && k === R.picked && k !== q.answer;
    return `<button type="button" class="lp-o2 ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-rp="pick" data-k="${k}" ${d ? 'disabled' : ''}><i class="lp-radio ${right || wrong || (!d && R.sel === k) ? 'on' : ''}"></i>${withLetters ? `<b class="lp-let2">${LET[k]}.</b>` : ''}<span class="lp-ot2 ${/[㐀-鿿]/.test(txt(o)) ? 'zh' : ''}">${esc(txt(o))}</span>${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
  const passageHtml = (p) => `<div class="rp-pass">${p.lines.map((l) => `<div class="rp-line"><span class="rp-zh">${esc(l.zh)}</span>${pyOn() && l.py ? `<small>${esc(l.py)}</small>` : ''}</div>`).join('')}</div>`;

  // ---------- the six screens ----------
  function quizChoose(q) {
    const body = `<div class="lp-card"><div class="rp-sentbox"><span class="rp-big" data-rp="say" role="button">${esc(q.zh)}</span>${pyOn() && q.py ? `<small>${esc(q.py)}</small>` : ''}</div>
      <div class="lp-qq rp-c"><span>${esc(q.title[0])} · ${esc(q.title[1])}</span></div><div class="lp-opts2">${optHtml(q, true)}</div>${fbBox(q, txt(q.options[q.answer]))}<div class="lp-foot">${foot()}</div></div>`;
    return frame('Read &amp; Choose · 阅读选择', body);
  }
  function quizMatch(q) {
    const mm = mmState(); const inv = {}; Object.keys(mm.pairs).forEach((i) => { inv[mm.pairs[i]] = Number(i); }); const n = Object.keys(mm.pairs).length;
    const left = q.pairs.map((p, i) => { const st = mm.checked ? (mm.res[i] ? 'ok' : 'bad') : mm.sel === i ? 'sel' : mm.pairs[i] != null ? 'paired' : '';
      return `<button type="button" class="lp-mr a rp-s ${st}" data-rp="mleft" data-i="${i}" ${mm.checked ? 'disabled' : ''}><span class="lp-mn">${i + 1}</span><span class="rp-mz"><b class="cp-hz">${esc(p.zh)}</b>${pyOn() && p.py ? `<small>${esc(p.py)}</small>` : ''}</span><span class="lp-dotc"></span></button>`; }).join('');
    const right = q.right.map((t, j) => { const li = inv[j]; const st = mm.checked ? (li != null && mm.res[li] ? 'ok' : 'bad') : mm.selR === j ? 'sel' : li != null ? 'paired' : '';
      return `<button type="button" class="lp-mr w rp-t ${st}" data-rp="mright" data-j="${j}" ${mm.checked ? 'disabled' : ''}><span class="lp-dotc l"></span><span>${esc(t)}</span></button>`; }).join('');
    const fb = R.locked ? `<div class="lp-fb ${R.ok ? 'ok' : 'bad'}">${R.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="">' : mascot('wrong', 84)}<span class="vp-vl"></span><div class="gp-cft"><b><i class="vp-fbi">${R.ok ? '✓' : '✕'}</i> ${R.ok ? 'All matched! 全部配对' : 'Not quite! 再接再厉'}</b><div class="lp-pl">${q.pairs.map((p) => `<span><span class="cp-hz">${esc(p.zh)}</span> · ${esc(p.tr)}</span>`).join('')}${R.endAt === R.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div></div></div>` : '';
    const body = `<div class="lp-card"><h2 class="lp-h">${esc(q.title[0])} · ${esc(q.title[1])}</h2><div class="lp-mcols"><svg class="lp-lines" aria-hidden="true"></svg><div>${left}</div><div>${right}</div></div>${fb}
      <div class="lp-foot lp-three">${R.locked ? `<button type="button" class="lp-check" data-rp="next">${isEnd() ? 'See results 查看结果' : 'Next question 下一题'} →</button>` : `<button type="button" class="lp-check" data-rp="mcheck" ${n === q.pairs.length ? '' : 'disabled'}>▶ Check answer 检查答案</button><button type="button" class="lp-reset" data-rp="mreset">↻ Reset 重置</button>`}</div></div>`;
    const side = `<div class="vp-card lp-pm"><h3><img class="vp-ic" src="/assets/practice/l-ic-grid.png" alt="">Pairs matched · 已配对</h3><div class="lp-big">${n} / ${q.pairs.length}</div><img class="lp-side" src="/assets/practice/r-mas.png" alt=""></div>`;
    return frame('Sentence Match · 句子配对', body, side);
  }
  // Position of an element inside the matching area in layout units (offset chain) — the arrows are drawn in the same units, so they hit the exact cell edges at any zoom.
  function relBox(el, box) {
    let x = 0; let y = 0; let n = el; while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    if (n !== box) { const bb = box.getBoundingClientRect(); const r = el.getBoundingClientRect(); const k = (box.offsetWidth ? bb.width / box.offsetWidth : 1) || 1; x = (r.left - bb.left) / k; y = (r.top - bb.top) / k; }
    return { left: x, top: y, right: x + el.offsetWidth, h: el.offsetHeight };
  }
  function drawLines() {
    try {
      const box = R.host.querySelector('.lp-mcols'); const svg = box && box.querySelector('.lp-lines'); const q = R.qs[R.i]; if (!svg || !q || q.mode !== 'rmatch') return; const mm = mmState(); const bb = box.getBoundingClientRect(); const zk = (box.offsetWidth ? bb.width / box.offsetWidth : 1) || 1; /* CSS zoom: rects are on screen, the svg lives in layout units */ const parts = [];
      Object.keys(mm.pairs).forEach((i) => { const a = box.querySelector(`[data-rp="mleft"][data-i="${i}"]`); const b = box.querySelector(`[data-rp="mright"][data-j="${mm.pairs[i]}"]`); if (!a || !b) return;
        const ra = relBox(a, box); const rb = relBox(b, box); /* layout units, relative to the matching area: independent of page zoom */ const x1 = ra.right; const y1 = ra.top + ra.h / 2; const x2 = rb.left; const y2 = rb.top + rb.h / 2; const mx = (x1 + x2) / 2; const col = mm.checked ? (mm.res[i] ? '#22C55E' : '#EF4444') : '#7C3AED';
        parts.push(`<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="5" fill="${col}"/>`); });
      svg.setAttribute('width', box.offsetWidth); svg.setAttribute('height', box.offsetHeight); svg.innerHTML = parts.join('');
    } catch (e) { /* lines are decorative */ }
  }
  if (typeof window.addEventListener === 'function') window.addEventListener('resize', () => { if (R.view === 'quiz') drawLines(); });
  function quizFill(q) {
    const done = R.locked; const tiles = q.tokens.map((t, k) => (k === q.blank ? `<div class="gp-tok blank ${done ? (R.ok ? 'ok' : 'bad') : ''}"><span>${done ? esc(q.word) : '＿＿＿'}</span>${esc(t.after)}</div>` : `<div class="gp-tok">${esc(t.t)}${esc(t.after)}</div>`)).join('');
    const opts = q.options.map((o, k) => { const right = done && k === q.answer; const wrong = done && k === R.picked && k !== q.answer; return `<button type="button" class="gp-opt ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-rp="pick" data-k="${k}" ${done ? 'disabled' : ''}><b>${LET[k]}</b><span>${esc(o)}</span>${right ? '<i class="vp-ick">✓</i>' : wrong ? '<i class="vp-ick x">✕</i>' : ''}</button>`; }).join('');
    const c2 = { ...q, clip: { p: q.ex.py, m: q.ex.tr }, key: q.key };
    const body = `<div class="lp-card"><h2 class="lp-h">Choose the missing word · 选择合适的词</h2><div class="gp-sent rp-fs">${tiles}</div>${pyOn() && q.ex.py ? `<div class="gp-py">${esc(q.ex.py)}</div>` : ''}<div class="gp-opts">${opts}</div>${fbBox(c2, q.ex.zh)}<div class="lp-foot">${foot()}</div></div>`;
    return frame('Fill in the Blank · 阅读填空', body);
  }
  function quizOrder(q) {
    const done = R.locked; const placed = R.placed || [];
    const ans = placed.map((bi, pos) => { const w = q.bank[bi]; const st = done ? (w === q.parts[pos] ? 'ok' : 'bad') : ''; return `<div class="gp-at ${st}" ${done ? '' : 'draggable="true"'} data-rp="atile" data-pos="${pos}">${esc(w)}</div>`; }).join('');
    const bank = q.bank.map((w, bi) => { const used = placed.includes(bi); return `<div class="gp-bt ${used ? 'used' : ''}" ${used || done ? '' : 'draggable="true"'} data-rp="${used || done ? 'none' : 'btile'}" data-k="${bi}"><span>⠿</span>${esc(w)}</div>`; }).join('');
    const c2 = { ...q, clip: { p: q.ex.py, m: q.ex.tr } };
    const body = `<div class="lp-card"><h2 class="lp-h">Arrange the words to form a correct sentence · 排列词语组成句子</h2>${q.ex.tr ? `<div class="gp-tr left"><span>${esc(q.ex.tr)}</span></div>` : ''}
      <div class="gp-area ${done ? (R.ok ? 'ok' : 'bad') : ''}" data-rp="area">${ans}${Array.from({ length: Math.max(0, q.parts.length - placed.length) }, () => '<div class="gp-slot"></div>').join('')}</div>
      <div class="gp-bank"><div class="gp-btiles">${bank}</div></div>${fbBox(c2, q.parts.join(''))}
      <div class="lp-foot lp-three">${done ? `<button type="button" class="lp-check" data-rp="next">${isEnd() ? 'See results 查看结果' : 'Next question 下一题'} →</button>` : `<button type="button" class="lp-reset" data-rp="oclear">↻ Clear 清空</button><button type="button" class="lp-reset" data-rp="ohint">💡 Hint 提示</button>`}</div></div>`;
    return frame('Sentence Order · 句子排序', body);
  }
  function quizPassage(q) {
    const body = `<div class="lp-card"><h2 class="lp-h">Read the passage and answer · 阅读短文并回答</h2>${passageHtml(q.passage)}
      <div class="lp-qbox"><div class="lp-qq"><b>Q</b>${esc(q.title[0])} · ${esc(q.title[1])}</div>${q.prompt ? `<div class="lp-qsent cp-hz">“${esc(q.prompt)}”</div>` : ''}<div class="lp-dopts">${optHtml(q, false).replace(/lp-o2 /g, 'lp-o2 d ')}</div></div>${fbBox(q, txt(q.options[q.answer]))}<div class="lp-foot">${foot()}</div></div>`;
    const side = `<div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">Reading progress · 阅读进度</h3><div class="lp-tx">${esc(q.passage.topic)}</div><img class="lp-side" src="/assets/practice/r-mas.png" alt=""></div>`;
    return frame('Passage Reading · 短文阅读', body, side);
  }
  function quizTf(q) {
    const btns = q.options.map((o, k) => { const d = R.locked; const right = d && k === q.answer; const wrong = d && k === R.picked && k !== q.answer; return `<button type="button" class="lp-tfb ${k ? 'f' : 't'} ${right ? 'ok' : ''} ${wrong ? 'bad' : ''}" data-rp="pick" data-k="${k}" ${d ? 'disabled' : ''}><i>${k ? '✕' : '✔'}</i> ${esc(o.text)}</button>`; }).join('');
    const body = `<div class="lp-card"><h2 class="lp-h">${esc(q.title[0])} · ${esc(q.title[1])}</h2>${passageHtml(q.passage)}<div class="lp-stmt"><span class="lp-stag">📄 Statement · 句子</span><div class="lp-sz">${esc(q.statement)}</div>${pyOn() && q.stPy && R.locked ? `<small>${esc(q.stPy)}</small>` : ''}</div>
      <div class="lp-tfs">${btns}</div>${fbBox(q, q.options[q.answer].text)}<div class="lp-foot">${foot()}</div></div>`;
    return frame('True or False · 阅读判断', body);
  }
  function quiz() { const q = R.qs[R.i]; return ({ rchoose: quizChoose, rmatch: quizMatch, fill: quizFill, building: quizOrder, rpassage: quizPassage, rtf: quizTf }[q.mode] || quizChoose)(q); }

  function result() {
    const n = R.results.length; const ok = R.results.filter((r) => r.ok).length; const r = n ? ok / n : 0; const out = R.endAt >= 0;
    const wrong = [...new Set(R.results.filter((x) => !x.ok).map((x) => x.q.key))]; const cleared = [...new Set(R.cleared)];
    const rows = wrong.map((k) => `<div class="vp-wrow"><b class="gp-zh">${esc(k.split(':').pop())}</b><button type="button" class="vp-wp" data-rp="say2" data-t="${esc(k.split(':').pop())}">▶</button></div>`).join('');
    return `<div class="vp"><div class="vp-card vp-sum">${mascot(out ? 'too_hard' : r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard', 140)}
      <h2>${ok} / ${n} correct 答对</h2><p>${Math.round(r * 100)}% · ${R.xp} XP</p>${out ? '<p class="vp-outmsg">💔 Out of hearts! 爱心用完了。XP was reset to 0 — start a new attempt to earn XP again. 经验已归零，重新开始练习可再次获得经验。</p>' : ''}
      ${cleared.length ? `<p class="vp-clear">🎉 Cleared from your mistakes 已移出错题: ${cleared.length}</p>` : ''}${wrong.length ? `<h3>Review your mistakes 错题回顾</h3><div class="vp-wlist">${rows}</div>` : '<p>🌟 Perfect round! 全部答对！</p>'}
      <div class="vp-lbtns">${wrong.length && R.mode !== 'match' ? `<button type="button" class="vp-btn main" data-rp="redo" data-w="${esc(wrong.join('|'))}">▶ Practise mistakes 练习错题</button>` : ''}
        <button type="button" class="vp-btn ${out ? 'main' : ''}" data-rp="again">↻ ${out ? 'Start again 重新开始' : 'Try again'}</button><button type="button" class="vp-btn" data-rp="hub">‹ Back to modes</button></div></div></div>`;
  }

  function hub() {
    const lessons = R.ctx.lessons; const cur = lessons.find((l) => l.id === R.lessonId) || {}; const lv = R.level || cur.level; const c = G.content(R.ctx.lesson, lang());
    const counts = {}; MODES.forEach((x) => { counts[x.k] = G.count(x.k, R.ctx.lesson, lang()); });
    const total = Math.max(...Object.values(counts), 0); const m = masteredAll(); const wrong = wrongKeys().length;
    const modes = MODES.map((x) => { const t = counts[x.k]; const ok = t >= (G.MIN[x.k] || 1); const d = modeDone(x.k);
      return `<div class="rp-mode ${ok ? '' : 'dis'}" ${ok ? `role="button" tabindex="0" data-rp="start" data-mode="${x.k}"` : ''} style="--bg:url('/assets/practice/bgr-${({ fillw: 'fill', qa: 'match', numtime: 'choose', orderw: 'order', gramw: 'choose' })[x.k] || x.k}.png')"><b>${x.en} · ${x.zh}</b><div class="rp-prev"></div><span class="lp-desc">${ok ? x.desc : 'Not enough sentences in this lesson yet.'}</span>
        ${ok ? `<label class="vp-pyt" data-rp="pytoggle" data-mode="${x.k}"><input type="checkbox" ${pyOnFor(x.k) ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>` : ''}<div class="cp-mfoot"><em>${d} / ${t} mastered</em>${ok ? '<span class="vp-go">→</span>' : ''}</div><div class="vp-mbar"><i style="width:${t ? Math.round(d / t * 100) : 0}%"></i></div></div>`; }).join('');
    const p = c.passages[0];
    return `<div class="vp"><div class="vp-crumb"><a data-rp="overview">Practice 练习</a> › Reading 阅读</div>
      <div class="vp-head"><h1 class="vp-ptitle">Reading · 阅读</h1><p>Read Chinese with confidence, one sentence at a time. 自信阅读，一句一句来。</p></div>
      <div class="vp-grid"><div>
        <div class="lp-banner rp-banner"><img class="lp-bimg" src="/assets/practice/r-banner.png" alt=""><div class="cp-bt"><h1>Reading Practice · 阅读练习</h1><p class="rp-sub">Understand words, sentences and short stories.</p>
          <span class="vp-pill">📖 ${esc(lessonLabel(cur))}</span><button type="button" class="vp-start" data-rp="start" data-mode="choose" ${counts.choose >= 4 ? '' : 'disabled'}>▶ Start Reading 开始阅读</button></div></div>
        <div class="vp-sel">${levelSelect()}${lessonSelect()}<button type="button" class="vp-lnk" data-rp="all">⇄ More practice types 更多练习</button></div>
        <h2 class="vp-h">Choose practice mode · 选择练习方式</h2>
        ${R.ctx.loading ? '<p>Loading…</p>' : R.ctx.error ? `<p>Could not load this lesson: ${esc(R.ctx.error)}</p>` : `<div class="lp-modes">${modes}</div>`}
      </div><aside class="vp-side">
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-book.png" alt="">Reading passage · 阅读短文</h3>${p ? `${passageHtml({ lines: p.lines.slice(0, 4) })}<button type="button" class="vp-start sm" data-rp="readall">▶ Read passage 阅读文章</button>` : '<small>No passage in this lesson.</small>'}</div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Your Progress · 学习进度</h3><div class="vp-row"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${(total ? Math.min(1, m / total) : 0) * 360}deg,#EDE9FE 0)"><span><b>${m} / ${total}</b>mastered</span></div></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-clip.png" alt="">Reading review · 阅读复习</h3><div class="lp-rv"><span class="vp-num">${wrong}</span> <b>question${wrong === 1 ? '' : 's'} to review</b></div><button type="button" class="vp-btn ghost gp-review" data-rp="review" ${wrong ? '' : 'disabled'}>Review now</button></div>
      </aside></div></div>`;
  }

  function explainHook() {
    const q = R.qs[R.i]; if (App.practiceRelated) App.practiceRelated.mark(R.host, R.view === 'quiz' ? q : null); if (R.view !== 'quiz' || !R.locked || !q || !App.practiceExplain) return; const c = q.clip || {}; const ex = q.ex || {};
    App.practiceExplain.attach(R.host, { text: q.mode === 'rmatch' ? q.pairs.map((p) => p.zh).join('') : (c.h || ex.zh || q.zh), py: c.p || ex.py || q.py, tr: c.m || ex.tr, showPy: pyOn() });
  }
  function paint() { if (!R.host) return; R.host.innerHTML = loc(R.view === 'quiz' ? quiz() : R.view === 'result' ? result() : hub()); if (R.view === 'quiz') drawLines(); explainHook(); }

  // ---------- events ----------
  function onClick(e) {
    if (!R.host.querySelector('.vp')) return;
    const el = e.target.closest('[data-rp]'); if (!el || el.disabled || (el.classList && el.classList.contains('dis'))) return;
    switch (el.dataset.rp) {
      case 'start': start(null, false, el.dataset.mode || 'choose'); break;
      case 'again': start(null, false, R.mode); break;
      case 'review': { const ks = wrongKeys(); const mode = MODES.map((x) => x.k).find((m) => ks.some((k) => (lstore(store()).ok[m] || {})[k])) || 'choose'; start(ks, true, mode === 'match' ? 'choose' : mode); break; }
      case 'redo': start(el.dataset.w.split('|'), false, R.mode); break;
      case 'hub': R.view = 'hub'; paint(); break;
      case 'overview': R.ctx.onOverview(); break;
      case 'all': R.ctx.onAll(); break;
      case 'exit': exitAsk(() => { R.view = 'hub'; paint(); }); break;
      case 'say': speak(R.qs[R.i].zh); break;
      case 'say2': speak(el.dataset.t); break;
      case 'readall': { const p = G.content(R.ctx.lesson, lang()).passages[0]; if (p) speak(p.lines.map((l) => l.zh).join(' ')); break; }
      case 'pick': pick(Number(el.dataset.k)); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'btile': placeAt(Number(el.dataset.k)); break;
      case 'atile': if (!R.locked) { R.placed.splice(Number(el.dataset.pos), 1); paint(); } break;
      case 'oclear': if (!R.locked) { R.placed = []; paint(); } break;
      case 'ohint': { const q = R.qs[R.i]; if (R.locked) break; R.placed = R.placed || []; const pos = R.placed.length; const w = q.parts[pos]; const bi = q.bank.findIndex((x, k) => x === w && !R.placed.includes(k)); if (bi >= 0) placeAt(bi); break; }
      case 'mleft': { const mm = mmState(); const i = Number(el.dataset.i); if (R.locked) break; if (mm.selR != null) { delete mm.pairs[i]; mm.pairs[i] = mm.selR; mm.num[i] = ++mm.n; mm.selR = null; mm.sel = null; paint(); break; } if (mm.pairs[i] != null) delete mm.pairs[i]; mm.sel = i; speak(R.qs[R.i].pairs[i].zh); paint(); break; }
      case 'mright': { const mm = mmState(); const j = Number(el.dataset.j); if (R.locked) break; const li = Object.keys(mm.pairs).find((x) => mm.pairs[x] === j); if (li != null) { delete mm.pairs[li]; mm.sel = null; mm.selR = null; } else if (mm.sel != null) { mm.pairs[mm.sel] = j; mm.num[mm.sel] = ++mm.n; mm.sel = null; mm.selR = null; } else { mm.selR = mm.selR === j ? null : j; } paint(); break; }
      case 'mreset': if (!R.locked) { R.mm = null; paint(); } break;
      case 'mcheck': checkMatch(); break;
      case 'sfx': LS.set('vp_sfx', !sfxOn()); if (sfxOn() && App.practiceSfx) App.practiceSfx.play(true); paint(); break;
      case 'pytoggle': { e.preventDefault(); const pm = el.dataset.mode || pyMode(); setPyFor(pm, !pyOnFor(pm)); paint(); break; }
      default: break;
    }
  }
  function onKey(e) { if ((e.key !== 'Enter' && e.key !== ' ') || !R.host.querySelector('.vp')) return; const el = e.target.closest && e.target.closest('.rp-mode'); if (!el || el.classList.contains('dis')) return; e.preventDefault(); start(null, false, el.dataset.mode || 'choose'); }
  function onChange(e) { const t = e.target.dataset && e.target.dataset.rpSel; if (!t || !R.host.querySelector('.vp')) return; if (t === 'level') { R.level = e.target.value; const l = R.ctx.lessons.find((x) => x.level === R.level); if (l) R.ctx.onLesson(l.id); } else R.ctx.onLesson(e.target.value); }

  // Pause & continue: the set is auto-saved while it is open (practice-resume.js). Opening an exercise that has an unfinished set asks Continue / Start over.
  const resumeTag = (m) => `rp|${R.lessonId}|${m}`;
  // Exit button: "Leave this session?" (Save & Exit / Exit Without Saving / Keep Learning).
  function exitAsk(leave) {
    const P = App.practiceResume; const answered = R.i + (R.locked ? 1 : 0);
    if (!P || !answered) { if (!P && !window.confirm('Leave this practice? 要离开练习吗？')) return; leave(); return; } // nothing answered yet: nothing to save
    const L0 = ((R.ctx && R.ctx.lessons) || []).find((l) => l.id === R.lessonId) || {}; const tag = resumeTag(R.mode);
    P.confirmExit({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Reading 阅读', mode: R.mode, n: R.i + 1, total: R.qs.length, answered },
      { onSave: () => { P.save(tag, R, []); leave(); }, onDiscard: () => { leave(); P.clear(tag); } });
  }
  function resumeHook() {
    if (App.practiceLayout) App.practiceLayout.mobile(R.host);
    const P = App.practiceResume; if (!P || !R.host) return;
    if (R.view === 'quiz') P.save(resumeTag(R.mode), R, []); else if (R.view === 'result') P.clear(resumeTag(R.mode));
  }
  { const _paint = paint; paint = function () { _paint(); try { resumeHook(); } catch (e) { /* optional */ } }; }
  { const _start = start; start = function () {
    const a = arguments; const P = App.practiceResume; const mode = (a[2] || 'choose'); const r = P && !a[1] && mode ? P.load(resumeTag(mode)) : null;
    if (!r) return _start.apply(null, a);
    const L0 = ((R.ctx && R.ctx.lessons) || []).find((l) => l.id === R.lessonId) || {};
    P.ask({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Reading 阅读', mode, answered: r.answered, total: r.data.qs.length, at: r.at },
      { onContinue: async () => { const d = r.data; Object.assign(R, d, { view: 'quiz' }); if (R.locked) next(); else paint(); }, onRestart: () => { P.clear(resumeTag(mode)); _start.apply(null, a); } });
  }; }
  App.readingPractice = {
    mount(host, ctx) {
      R.host = host; R.ctx = ctx;
      if (App.practiceRelated && ctx.lesson && !ctx.loading) App.practiceRelated.prefetch(ctx);
      if (!host._rp) {
        host._rp = true; host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey);
        host.addEventListener('dragstart', (e) => { const t = e.target.closest && e.target.closest('[data-rp="btile"],[data-rp="atile"]'); if (!t) return; R.drag = t.dataset.rp === 'btile' ? { from: 'bank', k: Number(t.dataset.k) } : { from: 'ans', pos: Number(t.dataset.pos) }; if (e.dataTransfer) { e.dataTransfer.setData('text/plain', 'w'); e.dataTransfer.effectAllowed = 'move'; } });
        host.addEventListener('dragover', (e) => { if (R.drag && e.target.closest && e.target.closest('[data-rp="area"]')) e.preventDefault(); });
        host.addEventListener('drop', (e) => { const area = e.target.closest && e.target.closest('[data-rp="area"]'); if (!area || !R.drag) return; e.preventDefault(); const over = e.target.closest('[data-rp="atile"]'); const pos = over ? Number(over.dataset.pos) : null; const d = R.drag; R.drag = null; if (d.from === 'bank') placeAt(d.k, pos); else if (R.placed && R.placed[d.pos] != null) placeAt(R.placed[d.pos], pos == null ? R.placed.length : pos); });
      }
      if (R.lessonId !== ctx.lessonId) { R.lessonId = ctx.lessonId; R.view = 'hub'; R.level = null; }
      paint();
    },
  };

  const CSS = `
  .rp-banner{background:linear-gradient(120deg,#FFE4EF,#F6E7FF 60%,#F3ECFF)}.rp-sub{margin:-4px 0 4px;color:#4C3A75;font-size:18px}
  .rp-mode{position:relative;overflow:hidden;border-radius:20px;padding:14px;cursor:pointer;color:#2D1B4E;box-shadow:0 4px 16px rgba(124,58,237,.12);display:flex;flex-direction:column;gap:2px;background:var(--bg) center 0/100% auto no-repeat,#F5EEFF}
  .rp-mode>*{position:relative}.rp-mode:hover:not(.dis){transform:translateY(-3px)}.rp-mode.dis{cursor:default;filter:saturate(.7);opacity:.85}.rp-prev{width:100%;aspect-ratio:322/104}
  .rp-sentbox{text-align:center;background:linear-gradient(120deg,#FFF0F6,#F3EBFF);border-radius:22px;padding:22px 12px;margin-bottom:12px}.rp-big{font-family:var(--font-chinese,inherit);font-size:60px;font-weight:700;color:#2D1B4E;cursor:pointer}.rp-sentbox small{display:block;color:#6B5B8E;font-size:20px;margin-top:4px}.lp-qq.rp-c{justify-content:center}
  .rp-pass{background:linear-gradient(120deg,#FFF7ED,#FDF1FA);border-radius:20px;padding:14px 22px;margin-bottom:12px}.rp-line{margin:4px 0}.rp-zh{font-family:var(--font-chinese,inherit);font-size:32px;font-weight:700;color:#2D1B4E;letter-spacing:3px}.rp-line small{display:block;color:#6B5B8E;font-size:15px}
  .rp-fs .gp-tok{font-size:44px}.lp-mr.rp-s,.lp-mr.rp-t{height:auto;min-height:74px;padding:8px 14px;border-radius:18px}.rp-mz{display:flex;flex-direction:column;flex:1}.rp-mz b{font-size:30px}.rp-mz small{color:#6B5B8E;font-size:14px}.lp-mr.rp-t span:not(.lp-dotc){font-size:22px;font-weight:700}
  .rp-pass+.lp-stmt,.lp-card .rp-pass+.lp-qbox{margin-top:0}`;
  if (!document.getElementById('rp-style')) { const st = document.createElement('style'); st.id = 'rp-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
