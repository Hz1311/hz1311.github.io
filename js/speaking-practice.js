/* speaking-practice.js — Practice › Speaking 口语 (hub + 6 modes). Mounted by practice2.js: App.speakingPractice.mount(host, ctx).
 * Flow: listen / view -> record -> analyze -> feedback -> retry / next. Phrases come from the lesson's own words, sentences and dialogues
 * (ListenPracticeGen.clips). The model voice is the browser's Chinese voice.
 * HOW THE SCORE IS MADE (honest approximations, all in the browser, nothing is uploaded by this app):
 *  - Pronunciation / Completeness: the browser's speech recognition (Chrome / Edge, zh-CN) turns what you said into text; text similarity to the target gives the score.
 *  - Fluency: from the recording itself (how continuous the voiced part is and whether the speed fits the length of the phrase).
 *  - Tones (Speaking Call only, see speaking-call.js / speaking-tones.js): pitch is tracked from the microphone and each syllable's contour is classified as tone 1-4.
 * Without speech recognition (e.g. Firefox) there is no automatic score: you listen to your recording and mark yourself. */
(function () {
  'use strict';
  const App = window.App; const LG = window.ListenPracticeGen;
  if (!App || !LG || !window.SpeakingTones || !window.PracticeXP) return;
  const { classifyTone, contour } = window.SpeakingTones;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const loc = (h) => (window.PracticeI18n ? window.PracticeI18n.loc(h) : h);
  const lang = () => (App.lang === 'VI' ? 'VI' : 'EN');
  // Pinyin next to the Chinese is switched per practice mode (checkbox on each mode card and on the question screen).
  const pyMode = () => (S.view === 'quiz' && S.qs[S.i] ? S.qs[S.i].mode : 'all');
  const pyOnFor = (m) => LS.get('vp_pinyin_v1', {})['speaking_' + m] !== false;
  const setPyFor = (m, v) => { const o = LS.get('vp_pinyin_v1', {}); o['speaking_' + m] = v; LS.set('vp_pinyin_v1', o); };
  const pyOn = () => pyOnFor(pyMode());
  const sfxOn = () => LS.get('vp_sfx', true) !== false;
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const PASS = 60; const MAXTRY = 3; const GOOD = 70;
  const S = { host: null, ctx: null, lessonId: null, level: null, view: 'hub', mode: 'repeat', qs: [], i: 0, cur: null, hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, review: false, busy: false };
  const newCur = () => ({ attempts: 0, best: null, analysis: null, url: null, settled: false, recording: false, selfMark: null });

  // ---------- phrases ----------
  const han = (s) => /[㐀-鿿]/.test(s);
  function material(lesson) {
    const c = LG.clips(lesson, lang()); const words = c.words.filter((w) => han(w.h)); const sents = c.sents.filter((s) => han(s.zh));
    const tones = words.filter((w) => Array.from(w.h).length === 1 && LG.sylTone(w.p));
    const dlg = c.dialogues.filter((d) => d.lines.length >= 2);
    return { words, sents, tones, dlg };
  }
  const MIN = { repeat: 1, check: 1, call: 1, aloud: 1, roleplay: 1, picture: 1 };
  function pool(mode, M) {
    if (mode === 'repeat') return [...M.words.map((w) => ({ key: w.h, zh: w.h, py: w.p, m: w.m })), ...M.sents.filter((s) => Array.from(s.zh).length <= 8).map((s) => ({ key: s.zh, zh: s.zh, py: s.py, m: s.tr }))];
    if (mode === 'check') return M.sents.filter((s) => Array.from(s.zh).length <= 14).map((s) => ({ key: s.zh, zh: s.zh, py: s.py, m: s.tr }));
    if (mode === 'aloud') return M.sents.filter((s) => Array.from(s.zh).length <= 24).map((s) => ({ key: s.zh, zh: s.zh, py: s.py, m: s.tr }));
    if (mode === 'call') return M.dlg.map((d) => ({ key: `${d.n}:call`, zh: d.lines[0].hanzi, py: d.lines[0].pinyin || '', m: d.topic || '', dlg: d }));
    if (mode === 'roleplay') return M.dlg.flatMap((d) => d.lines.slice(1).map((l, k) => ({ key: `${d.n}:${l.hanzi}`, zh: l.hanzi, py: l.pinyin || '', m: l.en || '', prompt: d.lines[k], dlg: d })));
    if (mode === 'picture') return M.dlg.filter((d) => d.image).map((d) => ({ key: `${d.n}:pic`, zh: d.lines[0].hanzi, py: d.lines[0].pinyin || '', m: d.lines[0].en || '', alts: d.lines.map((l) => l.hanzi), dlg: d, image: d.image }));
    return [];
  }
  const count = (mode) => pool(mode, material(S.ctx.lesson)).length;
  function build(mode, only) {
    const sh = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
    const gen = (les, n) => {
      const items = pool(mode, material(les)).filter((x) => !only || !only.length || only.includes(x.key)); const out = [];
      for (let pass = 0; out.length < n && items.length && pass < 3; pass++) for (const it of sh(items)) { if (out.length >= n) break; out.push({ ...it, mode }); }
      return out;
    };
    const N = only && only.length ? 10 : 20;
    // roleplay / picture depend on the lesson's own dialogue and picture, so only the other modes get related-lesson phrases
    const out = App.practiceRelated && mode !== 'picture' && mode !== 'roleplay' ? App.practiceRelated.blend(S.ctx, gen, N, only) : gen(S.ctx.lesson, N);
    // + 2 phrases from OTHER contexts that contain a word of this lesson (say the same word in a new sentence)
    if (App.practiceRelated && (mode === 'repeat' || mode === 'check' || mode === 'aloud') && !(only && only.length) && out.length >= 4) {
      const les = (S.ctx.lesson && S.ctx.lesson.vocabList) || []; const have = new Set(out.map((x) => x.key)); const maxLen = mode === 'repeat' ? 8 : mode === 'check' ? 14 : 24;
      const extra = sh(App.practiceRelated.sentences(S.ctx).filter((x) => x.src !== 'vocab' && x.tr && !have.has(x.zh) && Array.from(x.zh).length <= maxLen && les.some((v) => v.hanzi && x.zh.includes(v.hanzi)))).slice(0, 2)
        .map((x) => ({ key: x.zh, zh: x.zh, py: x.py, m: x.tr, mode, related: `Another context · Lesson ${x.no}` }));
      extra.forEach((q, i) => out.splice(Math.max(1, out.length - 1 - i * 3), 1, q));
    }
    return out;
  }

  // ---------- progress (per lesson, this browser) ----------
  const store = () => LS.get('sp_mastery_v1', {});
  const lstore = (all) => { const x = (all[S.lessonId] = all[S.lessonId] || {}); x.best = x.best || {}; return x; };
  function remember(mode, key, score, ok) {
    const all = store(); const x = lstore(all); const k = `${mode}|${key}`; x.best[k] = Math.max(x.best[k] || 0, score || 0); if (!ok) x.weak = Object.assign(x.weak || {}, { [key]: score || 0 }); else if (x.weak) delete x.weak[key];
    LS.set('sp_mastery_v1', all);
    const t = new Date(); const day = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const log = LS.get('pr_daily_v1', {}); const d = log[day] || { ok: 0, n: 0 }; d.n += 1; if (ok) d.ok += 1; log[day] = d; LS.set('pr_daily_v1', log);
  }
  const modeDone = (mode) => { const x = lstore(store()); return Object.keys(x.best).filter((k) => k.startsWith(mode + '|') && x.best[k] >= GOOD).length; };
  const weakKeys = () => Object.keys(lstore(store()).weak || {});
  const masteredAll = () => { const x = lstore(store()); const s = new Set(); Object.keys(x.best).forEach((k) => { if (x.best[k] >= GOOD) s.add(k.split('|').slice(1).join('|')); }); return s.size; };
  const speak = (t, slow) => { try { App.playAudio(t, 'zh-CN', slow ? 0.68 : 0.9); } catch (e) { /* audio optional */ } };

  // ---------- recording + analysis ----------
  const rec = { a: null };
  function f0(buf, sr) {
    let rms = 0; for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / buf.length); if (rms < 0.015) return null;
    const lo = Math.floor(sr / 400); const hi = Math.floor(sr / 70); let best = 0; let bl = 0;
    for (let lag = lo; lag <= hi; lag++) { let s = 0; let e1 = 0; let e2 = 0; for (let i = 0; i < buf.length - lag; i += 2) { s += buf[i] * buf[i + lag]; e1 += buf[i] * buf[i]; e2 += buf[i + lag] * buf[i + lag]; } const c = s / Math.sqrt(e1 * e2 + 1e-9); if (c > best) { best = c; bl = lag; } }
    return best > 0.6 ? sr / bl : null;
  }
  async function openRecorder() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (App.showToast) App.showToast(loc('This browser cannot record audio. 此浏览器无法录音')); return null; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { if (App.showToast) App.showToast(loc('Microphone permission is needed. 需要麦克风权限')); return null; }
    const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC(); const an = ac.createAnalyser(); an.fftSize = 2048; ac.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize); const a = { stream, ac, pitch: [], alts: [], chunks: [], t0: performance.now(), timer: null, mr: null, r: null };
    a.timer = setInterval(() => { an.getFloatTimeDomainData(buf); a.pitch.push(f0(buf, ac.sampleRate)); }, 40);
    try { a.mr = new MediaRecorder(stream); a.mr.ondataavailable = (e) => { if (e.data && e.data.size) a.chunks.push(e.data); }; a.mr.start(); } catch (e) { a.mr = null; }
    if (SR) { try { a.r = new SR(); a.r.lang = 'zh-CN'; a.r.interimResults = false; a.r.maxAlternatives = 4; a.r.continuous = true;
      a.r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) { const res = e.results[i]; for (let j = 0; j < res.length; j++) a.alts.push(res[j].transcript); } }; a.r.onerror = () => {}; a.r.start(); } catch (e) { a.r = null; } }
    return a;
  }
  async function beginRec() {
    if (rec.a || S.busy) return;
    const a = await openRecorder(); if (!a) return;
    rec.a = a; S.cur.recording = true; paint();
  }
  function closeRecorder(a) {
    clearInterval(a.timer);
    return new Promise((resolve) => {
      const done = () => { try { a.stream.getTracks().forEach((t) => t.stop()); a.ac.close(); } catch (e) { /* closed */ } const blob = a.chunks.length ? new Blob(a.chunks, { type: (a.mr && a.mr.mimeType) || 'audio/webm' }) : null; const url = blob ? URL.createObjectURL(blob) : null; resolve({ url, blob, alts: a.alts, pitch: a.pitch, dur: (performance.now() - a.t0) / 1000 }); };
      let fin = false; const once = () => { if (!fin) { fin = true; setTimeout(done, a.r ? 700 : 50); } };
      try { if (a.r) a.r.stop(); } catch (e) { /* stopped */ }
      if (a.mr && a.mr.state !== 'inactive') { a.mr.onstop = once; try { a.mr.stop(); } catch (e) { once(); } } else once();
    });
  }
  function endRec() {
    const a = rec.a; if (!a) return Promise.resolve(null); rec.a = null; S.busy = true; S.cur.recording = false; paint();
    return closeRecorder(a);
  }
  const clean = (t) => String(t || '').replace(/[\s，。？！、；：“”‘’（）…—,.?!;:"'()]/g, '');
  function lev(a, b) { const A = Array.from(a); const B = Array.from(b); const d = Array.from({ length: A.length + 1 }, (_, i) => [i, ...Array(B.length).fill(0)]); for (let j = 1; j <= B.length; j++) d[0][j] = j; for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)); return d[A.length][B.length]; }
  function analyze(q, r) {
    const targets = (q.alts || [q.zh]).map(clean); const frames = r.pitch.length; const voiced = r.pitch.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    const span = voiced.length ? (voiced[voiced.length - 1] - voiced[0] + 1) : 0; const spanSec = span * 0.04; const cont = voiced.length ? voiced.length / span : 0;
    const expected = Math.max(0.5, Array.from(targets[0]).length * 0.34); const pace = Math.max(0, 100 - Math.min(70, Math.abs(1 - spanSec / expected) * 75));
    const fluency = voiced.length < 5 ? 0 : Math.round(Math.max(0, Math.min(100, 0.6 * pace + 0.4 * Math.min(100, cont * 140))));
    const a = { dur: r.dur, fluency, heard: '', pron: null, comp: null, tones: null, overall: null, chips: [], advice: '', contour: contour(r.pitch), frames };
    if (!SR) { a.noSR = true; return a; }
    const alts = r.alts.map(clean).filter(Boolean); a.heard = (r.alts[0] || '').trim();
    let bestSim = 0; let bestAlt = ''; let tgtBest = targets[0];
    targets.forEach((t) => alts.forEach((h) => { const sim = 1 - lev(h, t) / Math.max(Array.from(h).length, Array.from(t).length, 1); if (sim > bestSim) { bestSim = sim; bestAlt = h; tgtBest = t; } }));
    a.pron = Math.round(bestSim * 100); const pool = Array.from(bestAlt); a.chips = Array.from(tgtBest).map((c) => { const k = pool.indexOf(c); if (k >= 0) { pool.splice(k, 1); return { c, ok: true }; } return { c, ok: false }; });
    a.comp = a.chips.length ? Math.round(a.chips.filter((x) => x.ok).length / a.chips.length * 100) : 0; a.overall = Math.round(0.5 * a.pron + 0.3 * a.comp + 0.2 * fluency); if (!alts.length) a.overall = 0;
    const bad = a.chips.find((x) => !x.ok); a.advice = !alts.length ? 'No speech recognised. Speak closer to the microphone. 没有识别到语音' : a.overall >= 85 ? 'Clear and natural! 发音清晰自然' : bad ? `Try “${bad.c}” again. 再练习“${bad.c}”` : 'Say it again a little more smoothly. 再说得流畅一些';
    return a;
  }
  async function stopAndAnalyze() {
    const q = S.qs[S.i]; const r = await endRec(); S.busy = false; if (!r) { paint(); return; }
    const a = analyze(q, r); S.cur.attempts += 1; S.cur.analysis = a; S.cur.url = r.url; S.cur.selfMark = null;
    if (a.overall != null) { S.cur.best = Math.max(S.cur.best || 0, a.overall); if (App.practiceSfx) App.practiceSfx.play(a.overall >= PASS); }
    paint();
  }
  function settle() {
    const q = S.qs[S.i]; const c = S.cur; if (c.settled || !c.attempts) return; c.settled = true; const score = c.best != null ? c.best : (c.selfMark === 'ok' ? 85 : 50); const ok = score >= PASS;
    S.results.push({ q, ok, score }); remember(q.mode, q.key, score, ok);
    if (ok) S.xp = PracticeXP.add(S.xp, true, S); else { S.hearts = Math.max(0, S.hearts - 1); S.xp = PracticeXP.add(S.xp, false, S); if (S.hearts <= 0 && S.endAt < 0) S.endAt = S.i; }
    fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: `gen:${S.lessonId}:sp:${q.mode}:${q.key}`, lessonId: S.lessonId, skill: 'speaking', isCorrect: ok, prompt: q.zh, options: [q.zh], correctAnswer: q.zh, userAnswer: String(score), ...PracticeXP.stamp(S) }) }).then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
  }

  // ---------- session ----------
  function start(only, review, mode) {
    mode = mode || 'repeat'; const reviewing = !!(only && only.length); let qs = build(mode, only);
    if (App.practiceRelated && !reviewing) qs = App.practiceRelated.finalize(qs, () => build(mode, only), `sp|${S.lessonId}|${mode}`, 20);
    if (!qs.length) { if (App.showToast) App.showToast('Not enough phrases for this practice yet.'); return; }
    Object.assign(S, { view: 'quiz', mode, qs, i: 0, cur: newCur(), hearts: PracticeXP.HEARTS, xp: 0, results: [], st: {}, endAt: -1, review: !!review, busy: false }); PracticeXP.begin(S); paint();
  }
  const isEnd = () => S.i >= S.qs.length - 1;
  function next() { if (!S.cur.attempts || S.busy) return; settle(); S.st[S.i] = S.cur; if (isEnd()) { S.view = 'result'; paint(); return; } S.i += 1; S.cur = S.st[S.i] || newCur(); paint(); }
  function prev() { if (S.i <= 0 || S.busy || rec.a) return; S.st[S.i] = S.cur; S.i -= 1; S.cur = S.st[S.i] || newCur(); paint(); }

  // ---------- views ----------
  const lessonLabel = (l) => `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${String(l.no).padStart(2, '0')} · ${l.zh || ''}`;
  const MODES = [
    { k: 'repeat', en: 'Listen & Repeat', zh: '跟读练习', desc: 'Listen and say the word or sentence.' },
    { k: 'check', en: 'Pronunciation Check', zh: '发音检测', desc: 'Record and get feedback on your pronunciation.' },
    { k: 'call', en: 'Speaking Call', zh: '情景口语', desc: 'Practise a real conversation with your AI tutor.' },
    { k: 'aloud', en: 'Read Aloud', zh: '朗读练习', desc: 'Read the Chinese sentence aloud.' },
    { k: 'roleplay', en: 'Dialogue Roleplay', zh: '情景对话', desc: 'Play your part in the conversation.' },
    { k: 'picture', en: 'Picture Speaking', zh: '看图说话', desc: 'Look at the picture and say a sentence.' },
  ];
  const hearts = () => `<span class="vp-hearts">${PracticeXP.heartSlots.map((n) => `<i class="${n < S.hearts ? 'on' : ''}">♥</i>`).join('')}</span>`;
  const lessonSelect = (cls) => { const lv = S.level || (S.ctx.lessons.find((l) => l.id === S.lessonId) || {}).level; return `<select class="${cls || ''}" data-sp-sel="lesson" aria-label="Lesson">${S.ctx.lessons.filter((l) => l.level === lv).map((l) => `<option value="${esc(l.id)}" ${l.id === S.lessonId ? 'selected' : ''}>${esc(lessonLabel(l))}</option>`).join('')}</select>`; };
  const levelSelect = () => { const lv = S.level || (S.ctx.lessons.find((l) => l.id === S.lessonId) || {}).level; return `<select class="lp-lsel" data-sp-sel="level" aria-label="HSK level">${[...new Set(S.ctx.lessons.map((x) => x.level))].map((x) => `<option value="${esc(x)}" ${x === lv ? 'selected' : ''}>${esc(String(x).toUpperCase())}</option>`).join('')}</select>`; };

  function recBlock(q, label) {
    const c = S.cur;
    if (S.busy) return '<div class="sp-rec"><div class="lp-auto">Analyzing your voice… 正在分析</div></div>';
    if (c.recording) return `<div class="sp-rec"><div class="sp-wave live" aria-hidden="true">${Array.from({ length: 26 }, (_, k) => `<i style="animation-delay:${k * 0.05}s"></i>`).join('')}</div><button type="button" class="sp-mic on" data-sp="stop" aria-label="Stop">■</button><div class="sp-lab">Recording… tap to stop 录音中，点击停止</div></div>`;
    if (c.attempts >= MAXTRY && c.analysis) return '';
    return `<div class="sp-rec"><button type="button" class="sp-mic" data-sp="rec" aria-label="Record">🎤</button><div class="sp-lab">${label || 'Tap to record 点击录音'}${c.attempts ? ` · Attempt ${c.attempts + 1} / ${MAXTRY}` : ''}</div></div>`;
  }
  function scoreHtml(q) {
    const c = S.cur; const a = c.analysis; if (!a || S.busy || c.recording) return '';
    const audio = c.url ? `<div class="sp-play"><span>🎙 Your recording · 你的录音</span><audio controls src="${esc(c.url)}"></audio></div>` : '';
    if (a.noSR) return `${audio}<div class="sp-score"><p class="sp-note">This browser has no speech recognition, so there is no automatic score. Listen to your recording and compare it with the model. 此浏览器不支持语音识别，请对照示范自评。</p>
      <div class="sp-btns"><button type="button" class="lp-reset" data-sp="self" data-v="no">Need more practice 再练练</button><button type="button" class="lp-check" data-sp="self" data-v="ok">I said it well 说得不错</button></div></div>`;
    const bars = [['Pronunciation · 发音', a.pron], ['Fluency · 流利度', a.fluency], ['Completeness · 完整度', a.comp], ['Tones · 声调', a.tones]].filter((b) => b[1] != null)
      .map((b) => `<div class="sp-bar"><span>${b[0]}</span><i><u style="width:${b[1]}%"></u></i><b>${b[1]} / 100</b></div>`).join('');
    const chips = a.chips.length ? `<div class="sp-chips">${a.chips.map((x) => `<span class="${x.ok ? 'ok' : 'bad'}">${esc(x.c)}<i>${x.ok ? '✓' : '!'}</i></span>`).join('')}</div>` : '';
    const heard = a.heard ? `<div class="sp-heard">Recognized · 识别结果: <b class="cp-hz">${esc(a.heard)}</b></div>` : '';
    const more = c.attempts < MAXTRY;
    return `${audio}<div class="sp-score"><div class="sp-ring vp-ring big" style="background:conic-gradient(#7C3AED ${(a.overall || 0) * 3.6}deg,#EDE9FE 0)"><span><b>${a.overall}</b>/ 100<small>Score 得分</small></span></div>
      <div class="sp-bars">${bars}${chips}${heard}</div></div><div class="sp-advice">📣 ${esc(a.advice)}${S.endAt === S.i ? '<br><small>Out of hearts: XP is reset to 0. Keep practising — no more XP this time. 爱心用完了：经验归零，可继续练习，但不再获得经验。</small>' : ''}</div>
      <div class="sp-btns">${more ? '<button type="button" class="lp-reset" data-sp="retry">↻ Try again 再试一次</button>' : ''}<button type="button" class="lp-check" data-sp="next">${isEnd() ? 'See results 查看结果' : 'Next question 下一题'} →</button></div>`;
  }
  const side = (q) => {
    const wk = weakKeys().length; const m = masteredAll(); const tot = Math.max(1, ...MODES.map((x) => count(x.k)));
    return `<div class="vp-card"><h3>🎤 Speaking warm-up · 口语热身</h3><div class="sp-warm"><span class="cp-hz">${esc(q.zh)}</span>${pyOn() && q.py ? `<small>${esc(q.py)}</small>` : ''}${q.m ? `<small>${esc(q.m)}</small>` : ''}<button type="button" class="sp-listen" data-sp="model">▶ Listen 听示范</button></div></div>
      <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Pronunciation progress · 发音进度</h3><div class="vp-row"><div class="vp-ring" style="background:conic-gradient(#7C3AED ${Math.min(1, m / tot) * 360}deg,#EDE9FE 0)"><span><b>${m}/${tot}</b>mastered</span></div></div></div>
      <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-clip.png" alt="">Speaking review · 口语复习</h3><div class="lp-rv"><b>${wk}</b> phrase${wk === 1 ? '' : 's'} to improve</div></div>`;
  };
  function frame(name, title, sub, body, q) {
    const L0 = S.ctx.lessons.find((l) => l.id === S.lessonId) || {}; const N = S.qs.length; const nn = String(S.i + 1).padStart(2, '0'); const pct = Math.round((S.i + (S.cur.settled || S.cur.attempts ? 1 : 0)) / N * 100);
    const segs = S.qs.map((_, k) => { const r = S.results.find((x) => x.q === S.qs[k]); return `<i class="lp-seg ${k === S.i ? 'cur' : ''} ${r ? (r.ok ? 'ok' : 'bad') : ''}"></i>`; }).join('');
    return `<div class="vp"><div class="vp-crumb">🏠 › <b>${esc(String(L0.level || '').toUpperCase())}</b> / Practice / <a data-sp="hub">Speaking</a> / ${name}</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Speaking · 口语</h1><p>Speak Chinese confidently, one phrase at a time. 自信开口，一句一句来。</p></div>
      <div class="vp-grid q"><div>
        <div class="lp-top"><label class="vp-pyt bar lp-py" data-sp="pytoggle"><input type="checkbox" ${pyOn() ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label><span class="vp-sep"></span>${hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ ${S.xp} pts</span>
          <button type="button" class="vp-exit sm" data-sp="sfx" title="Sound effects" aria-label="Sound effects">${sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-sp="exit">⎘ Exit 退出</button></div>
        <div class="lp-moderow"><span class="lp-spill">🎤 ${name}</span><span class="lp-qseg">Question ${nn} / ${N}<span class="lp-segs">${segs}</span></span></div>
        <div class="lp-card"><h2 class="lp-h">${title}</h2><p class="sp-sub">${sub}</p>${body}</div>
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-sp="prev" ${S.i === 0 ? 'disabled' : ''}>‹ Previous question 上一题</button></div>
      </div><aside class="vp-side">${side(q)}</aside></div></div>`;
  }
  const phrase = (q, big) => `<div class="sp-phrase"><div class="sp-zh ${big ? 'big' : ''}" data-sp="model" role="button">${esc(q.zh)}</div>${pyOn() && q.py ? `<div class="sp-py">${esc(q.py)}</div>` : ''}${q.m ? `<div class="sp-m">${esc(q.m)}</div>` : ''}</div>`;
  const modelBar = `<div class="sp-model"><button type="button" class="lp-bigplay" data-sp="model" aria-label="Play model">▶</button><div class="lp-wavebars" aria-hidden="true">${Array.from({ length: 30 }, (_, k) => `<i style="height:${8 + Math.round(Math.abs(Math.sin(k * 0.8) * Math.cos(k * 0.2)) * 40)}px"></i>`).join('')}</div><button type="button" class="lp-reset" data-sp="slow">🐢 0.75x</button></div>`;
  function quiz() {
    const q = S.qs[S.i]; const c = S.cur; const sc = scoreHtml(q);
    if (q.mode === 'roleplay') {
      const img = q.dlg.image ? `style="background-image:url('/assets/${esc(q.dlg.image)}')"` : '';
      return frame('Dialogue Roleplay · 情景对话', 'Dialogue Roleplay · 情景对话', 'Play your part in the conversation · 参与情景对话', `<div class="sp-scene" ${img}><div class="sp-bub">${esc(q.prompt.hanzi)}</div></div><div class="sp-turn">Your turn · 轮到你了</div><div class="sp-reply">Reply to: <b class="cp-hz" data-sp="modelp" role="button">${esc(q.prompt.hanzi)}</b></div>${c.attempts && !c.recording ? '' : recBlock(q, 'Record your reply 录制回答')}${sc}<div class="sp-hint">Hint · 提示: <span class="cp-hz">${esc(q.zh)}</span></div>`, q);
    }
    if (q.mode === 'picture') {
      return frame('Picture Speaking · 看图说话', 'Picture Speaking · 看图说话', 'Look at the picture and say a sentence · 看图说一句话', `<div class="sp-pic" style="background-image:url('/assets/${esc(q.image)}')"></div><div class="sp-ask">❓ What do you see? · 你看到了什么？</div>${c.attempts && !c.recording ? '' : recBlock(q)}${sc}${c.analysis ? `<div class="sp-target">Target model · 参考句子<br>${q.alts.map((z) => `<span class="cp-hz">${esc(z)}</span>`).join(' ')}</div>` : ''}`, q);
    }
    const aloud = q.mode === 'aloud';
    return frame(aloud ? 'Read Aloud · 朗读练习' : q.mode === 'check' ? 'Pronunciation Check · 发音检测' : 'Listen & Repeat · 跟读练习', aloud ? 'Read Aloud · 朗读练习' : q.mode === 'check' ? 'Pronunciation Check · 发音检测' : 'Listen & Repeat · 跟读练习',
      aloud ? 'Read the sentence aloud · 大声朗读句子' : q.mode === 'check' ? 'Say the sentence, then get your score · 说出句子并查看得分' : 'Task: Listen first, then repeat · 先听后跟读', `${modelBar}${phrase(q, true)}${c.attempts && !c.recording ? '' : recBlock(q, aloud ? 'Tap to record 点击录音' : 'Hold… tap to record 点击录音')}${sc}`, q);
  }

  function result() {
    const n = S.results.length; const ok = S.results.filter((r) => r.ok).length; const r = n ? ok / n : 0; const out = S.endAt >= 0; const avg = n ? Math.round(S.results.reduce((a, x) => a + x.score, 0) / n) : 0;
    const weak = S.results.filter((x) => !x.ok).map((x) => x.q.key); const rows = S.results.map((x) => `<div class="vp-wrow"><b class="gp-zh">${esc(x.q.zh)}</b><span>${x.score} / 100</span><button type="button" class="vp-wp" data-sp="say2" data-t="${esc(x.q.zh)}">▶</button></div>`).join('');
    return `<div class="vp"><div class="vp-card vp-sum">${mascot(out ? 'too_hard' : r === 1 ? 'success' : r >= 0.6 ? 'done' : 'too_hard', 140)}
      <h2>${ok} / ${n} passed 达标</h2><p>Average score 平均分 ${avg} / 100 · ${S.xp} XP</p>${out ? '<p class="vp-outmsg">💔 Out of hearts! 爱心用完了。XP was reset to 0 — start a new attempt to earn XP again. 经验已归零，重新开始练习可再次获得经验。</p>' : ''}
      <h3>Your scores 你的得分</h3><div class="vp-wlist">${rows}</div>
      <div class="vp-lbtns">${weak.length ? `<button type="button" class="vp-btn main" data-sp="redo" data-w="${esc(weak.join('|'))}">▶ Practise again 再练一次</button>` : ''}<button type="button" class="vp-btn ${out ? 'main' : ''}" data-sp="again">↻ ${out ? 'Start again 重新开始' : 'Try again'}</button><button type="button" class="vp-btn" data-sp="hub">‹ Back to modes</button></div></div></div>`;
  }

  function hub() {
    const lessons = S.ctx.lessons; const cur = lessons.find((l) => l.id === S.lessonId) || {}; const M = material(S.ctx.lesson); const first = M.sents[0] || (M.words[0] && { zh: M.words[0].h, py: M.words[0].p, tr: M.words[0].m }) || null;
    const counts = {}; MODES.forEach((x) => { counts[x.k] = count(x.k); }); const tot = Math.max(0, ...Object.values(counts)); const m = masteredAll(); const wk = weakKeys().length;
    const modes = MODES.map((x) => { const t = counts[x.k]; const ok = t >= 1; const d = modeDone(x.k);
      return `<div class="rp-mode ${ok ? '' : 'dis'}" ${ok ? `role="button" tabindex="0" data-sp="start" data-mode="${x.k}"` : ''} style="--bg:${x.k === 'call' ? 'linear-gradient(160deg,#EDE4FF,#FBD9EE)' : `url('/assets/practice/bgs-${x.k}.png')`}"><b>${x.en} · ${x.zh}</b>${x.k === 'call' ? '<div class="rp-prev sc-cardart"><img src="/assets/mascot/listening.png" alt=""><span class="sc-ca-b1">你好！</span><span class="sc-ca-b2">你好吗？</span><i class="sc-ca-w"><u></u><u></u><u></u><u></u><u></u></i></div>' : '<div class="rp-prev"></div>'}<span class="lp-desc">${ok ? x.desc : 'Not enough material in this lesson yet.'}</span>
        ${ok ? `<label class="vp-pyt" data-sp="pytoggle" data-mode="${x.k}"><input type="checkbox" ${pyOnFor(x.k) ? 'checked' : ''} tabindex="-1" aria-label="Show pinyin"><span>Pinyin 拼音</span></label>` : ''}<div class="cp-mfoot"><em>${d} / ${t} mastered</em>${ok ? '<span class="vp-go">→</span>' : ''}</div><div class="vp-mbar"><i style="width:${t ? Math.round(d / t * 100) : 0}%"></i></div></div>`; }).join('');
    return `<div class="vp"><div class="vp-crumb"><a data-sp="overview">Practice 练习</a> › Speaking 口语</div>
      <div class="vp-head"><h1 class="vp-ptitle">Speaking · 口语</h1><p>Speak Chinese confidently, one phrase at a time. 自信开口，一句一句来。</p></div>
      <div class="vp-grid"><div>
        <div class="lp-banner rp-banner"><img class="lp-bimg" src="/assets/practice/s-banner.png" alt=""><div class="cp-bt"><h1>Speaking Practice · 口语练习</h1><p class="rp-sub">Listen, repeat and improve your pronunciation.</p>
          <span class="vp-pill">📖 ${esc(lessonLabel(cur))}</span><button type="button" class="vp-start" data-sp="start" data-mode="repeat" ${counts.repeat ? '' : 'disabled'}>▶ Start Speaking 开始口语</button></div></div>
        <div class="vp-sel">${levelSelect()}${lessonSelect()}<button type="button" class="vp-lnk" data-sp="all">⇄ More practice types 更多练习</button></div>
        <h2 class="vp-h">Choose practice mode · 选择练习方式</h2>
        ${S.ctx.loading ? '<p>Loading…</p>' : S.ctx.error ? `<p>Could not load this lesson: ${esc(S.ctx.error)}</p>` : `<div class="lp-modes">${modes}</div>`}
        ${SR ? '' : '<p class="sp-note">⚠ This browser has no speech recognition (use Chrome or Edge for automatic scores). 此浏览器不支持语音识别，请使用 Chrome 或 Edge 获得自动评分。</p>'}
      </div><aside class="vp-side">
        <div class="vp-card"><h3>🎤 Speaking warm-up · 口语热身</h3>${first ? `<div class="sp-warm"><span class="cp-hz">${esc(first.zh)}</span>${first.py ? `<small>${esc(first.py)}</small>` : ''}${first.tr ? `<small>${esc(first.tr)}</small>` : ''}<button type="button" class="sp-listen" data-sp="say2" data-t="${esc(first.zh)}">▶ Listen 听示范</button></div>` : '<small>No phrase in this lesson.</small>'}</div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/c-ic-bars.png" alt="">Pronunciation progress · 发音进度</h3><div class="vp-row"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${(tot ? Math.min(1, m / tot) : 0) * 360}deg,#EDE9FE 0)"><span><b>${m} / ${tot}</b>mastered</span></div></div></div>
        <div class="vp-card"><h3><img class="vp-ic" src="/assets/practice/l-ic-clip.png" alt="">Speaking review · 口语复习</h3><div class="lp-rv"><span class="vp-num">${wk}</span> <b>phrase${wk === 1 ? '' : 's'} to improve</b></div><button type="button" class="vp-btn ghost gp-review" data-sp="review" ${wk ? '' : 'disabled'}>▶ Practice again 再练一次</button></div>
      </aside></div></div>`;
  }

  function paint() {
    if (!S.host) return; if (S.view === 'call' && App.speakingCall) { App.speakingCall.paint(); return; }
    S.host.innerHTML = loc(S.view === 'quiz' ? quiz() : S.view === 'result' ? result() : hub());
    const q = S.qs[S.i]; if (App.practiceRelated) App.practiceRelated.mark(S.host, S.view === 'quiz' ? q : null);
    if (S.view === 'quiz' && q && S.cur && S.cur.analysis && !S.busy && App.practiceExplain) App.practiceExplain.attach(S.host, { text: q.zh, py: q.py, tr: q.m, showPy: pyOn() });
  }

  function onClick(e) {
    if (!S.host.querySelector('.vp')) return;
    const el = e.target.closest('[data-sp]'); if (!el || el.disabled || (el.classList && el.classList.contains('dis'))) return;
    const q = S.qs[S.i];
    switch (el.dataset.sp) {
      case 'start': if (el.dataset.mode === 'call') { openCall(); break; } start(null, false, el.dataset.mode || 'repeat'); break;
      case 'again': start(null, false, S.mode); break;
      case 'redo': start(el.dataset.w.split('|'), true, S.mode); break;
      case 'review': { const x = lstore(store()); const w = Object.keys(x.weak || {}); const k = Object.keys(x.best).find((b) => w.includes(b.split('|').slice(1).join('|'))); const km = k ? k.split('|')[0] : 'repeat'; start(w, true, km === 'tone' ? 'repeat' : km === 'call' ? 'roleplay' : km); break; }
      case 'hub': if (rec.a) endRec(); S.busy = false; S.view = 'hub'; paint(); break;
      case 'overview': S.ctx.onOverview(); break;
      case 'all': S.ctx.onAll(); break;
      case 'exit': exitAsk(() => { if (rec.a) endRec(); S.busy = false; S.view = 'hub'; paint(); }); break;
      case 'model': speak(q.zh); break;
      case 'modep': speak(q.prompt.hanzi); break;
      case 'slow': speak(q.zh, true); break;
      case 'say2': speak(el.dataset.t); break;
      case 'rec': beginRec(); break;
      case 'stop': stopAndAnalyze(); break;
      case 'retry': S.cur.analysis = null; S.cur.url = null; paint(); break;
      case 'self': S.cur.selfMark = el.dataset.v; S.cur.best = el.dataset.v === 'ok' ? 85 : 50; if (App.practiceSfx) App.practiceSfx.play(el.dataset.v === 'ok'); next(); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'sfx': LS.set('vp_sfx', !sfxOn()); if (sfxOn() && App.practiceSfx) App.practiceSfx.play(true); paint(); break;
      case 'pytoggle': { e.preventDefault(); const pm = el.dataset.mode || pyMode(); setPyFor(pm, !pyOnFor(pm)); paint(); break; }
      default: break;
    }
  }
  function onKey(e) { if ((e.key !== 'Enter' && e.key !== ' ') || !S.host.querySelector('.vp')) return; const el = e.target.closest && e.target.closest('.rp-mode'); if (!el || el.classList.contains('dis')) return; e.preventDefault(); if (el.dataset.mode === 'call') openCall(); else start(null, false, el.dataset.mode || 'repeat'); }
  function onChange(e) { const t = e.target.dataset && e.target.dataset.spSel; if (!t || !S.host.querySelector('.vp')) return; if (t === 'level') { S.level = e.target.value; const l = S.ctx.lessons.find((x) => x.level === S.level); if (l) S.ctx.onLesson(l.id); } else S.ctx.onLesson(e.target.value); }

  // Pause & continue: the set is auto-saved while it is open (practice-resume.js). Opening an exercise that has an unfinished set asks Continue / Start over.
  const resumeTag = (m) => `sp|${S.lessonId}|${m}`;
  // Exit button: "Leave this session?" (Save & Exit / Exit Without Saving / Keep Learning).
  function exitAsk(leave) {
    const P = App.practiceResume; const answered = S.i + (S.locked ? 1 : 0);
    if (!P || !answered) { if (!P && !window.confirm('Leave this practice? 要离开练习吗？')) return; leave(); return; } // nothing answered yet: nothing to save
    const L0 = ((S.ctx && S.ctx.lessons) || []).find((l) => l.id === S.lessonId) || {}; const tag = resumeTag(S.mode);
    P.confirmExit({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Speaking 口语', mode: S.mode, n: S.i + 1, total: S.qs.length, answered },
      { onSave: () => { P.save(tag, S, []); leave(); }, onDiscard: () => { leave(); P.clear(tag); } });
  }
  function resumeHook() {
    if (App.practiceLayout) App.practiceLayout.mobile(S.host);
    const P = App.practiceResume; if (!P || !S.host) return;
    if (S.view === 'quiz') P.save(resumeTag(S.mode), S, []); else if (S.view === 'result') P.clear(resumeTag(S.mode));
  }
  { const _paint = paint; paint = function () { _paint(); try { resumeHook(); } catch (e) { /* optional */ } }; }
  { const _start = start; start = function () {
    const a = arguments; const P = App.practiceResume; const mode = (a[2] || 'repeat'); const r = P && !a[1] && mode ? P.load(resumeTag(mode)) : null;
    if (!r) return _start.apply(null, a);
    const L0 = ((S.ctx && S.ctx.lessons) || []).find((l) => l.id === S.lessonId) || {};
    P.ask({ title: L0.no ? `Lesson ${L0.no} · ${L0.zh || ''}` : '', skill: 'Speaking 口语', mode, answered: r.answered, total: r.data.qs.length, at: r.at },
      { onContinue: async () => { const d = r.data; Object.assign(S, d, { view: 'quiz', cur: newCur(), busy: false }); paint(); }, onRestart: () => { P.clear(resumeTag(mode)); _start.apply(null, a); } });
  }; }
  // what the Speaking Call screen (speaking-call.js) borrows from this file
  const core = {
    S, LS, esc, lang, loc, speak, SR, PASS, GOOD, analyze, clean, lev, openRecorder, closeRecorder, remember, mascot, lessonLabel, material, levelSelect, lessonSelect,
    repaint: () => paint(), toHub: () => { S.view = 'hub'; paint(); }, practiseWeak: (keys) => { S.view = 'hub'; start(keys, true, 'roleplay'); },
  };
  function openCall() { if (!App.speakingCall) return; S.view = 'call'; App.speakingCall.open(core); }
  App.speakingPractice = {
    mount(host, ctx) {
      S.host = host; S.ctx = ctx;
      if (App.practiceRelated && ctx.lesson && !ctx.loading) App.practiceRelated.prefetch(ctx);
      if (!host._sp) { host._sp = true; host.addEventListener('click', onClick); host.addEventListener('change', onChange); host.addEventListener('keydown', onKey); }
      if (App.speakingCall) App.speakingCall.attach(host);
      if (S.lessonId !== ctx.lessonId) {
        const inCall = S.view === 'call' && App.speakingCall; if (inCall) App.speakingCall.leave();
        S.lessonId = ctx.lessonId; S.level = null; S.view = inCall ? 'call' : 'hub';
        if (inCall) App.speakingCall.open(core); // changing the lesson in the call lobby keeps you in the lobby
      }
      paint();
    },
    _test: { analyze, classifyTone, clean, lev },
  };

  const CSS = `
  .sp-sub{margin:-6px 0 10px 14px;color:#4C3A75;font-size:18px}.sp-note{background:#FFF7E6;border-radius:12px;padding:10px 14px;color:#8A5A00;font-size:15px}
  .sp-model{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.85);border-radius:20px;padding:10px 16px;margin-bottom:12px}.sp-model .lp-bigplay{width:64px;height:64px;font-size:26px}.sp-model .lp-wavebars{flex:1}
  .sp-phrase{text-align:center;background:linear-gradient(120deg,#F3EBFF,#FDF1FA);border-radius:22px;padding:18px 12px;margin-bottom:12px}.sp-zh{font-family:var(--font-chinese,inherit);font-size:44px;font-weight:700;color:#2D1B4E;cursor:pointer}.sp-zh.big{font-size:70px}.sp-py{display:inline-block;background:#EDE5FF;border-radius:999px;padding:4px 20px;font-size:26px;font-weight:800;color:#4C1D95;margin:4px 0}.sp-m{font-size:24px;color:#4C3A75}
  .sp-rec{display:flex;flex-direction:column;align-items:center;gap:8px;margin:10px 0}.sp-mic{width:110px;height:110px;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#C084FC,#7C3AED 70%);color:#fff;font-size:44px;cursor:pointer;box-shadow:0 0 0 10px rgba(167,139,250,.25),0 12px 26px rgba(124,58,237,.45)}.sp-mic.on{background:radial-gradient(circle at 35% 30%,#FB7185,#E11D48 70%);box-shadow:0 0 0 12px rgba(251,113,133,.3);animation:spp 1s infinite}
  @keyframes spp{50%{transform:scale(1.07)}}.sp-lab{color:#4C1D95;font-weight:800;font-size:17px;text-align:center}.sp-wave{display:flex;gap:4px;align-items:center;height:44px}.sp-wave i{width:5px;height:12px;background:#A78BFA;border-radius:3px}.sp-wave.live i{animation:spw .8s ease-in-out infinite}@keyframes spw{50%{height:38px}}
  .sp-play{display:flex;align-items:center;gap:12px;background:#F6F2FF;border-radius:16px;padding:8px 14px;margin:8px 0;flex-wrap:wrap}.sp-play audio{flex:1;min-width:200px;height:36px}
  .sp-score{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin:8px 0}.sp-ring{width:190px;height:190px;flex:none}.sp-ring span{width:150px;height:150px;font-size:18px;text-align:center}.sp-ring b{font-size:48px;display:block;color:#2D1B4E}.sp-ring small{display:block;font-size:13px}.sp-bars{flex:1;min-width:260px}
  .sp-bar{display:flex;align-items:center;gap:10px;background:#F8F5FF;border-radius:12px;padding:6px 12px;margin-bottom:6px;font-weight:700;color:#2D1B4E}.sp-bar span{width:170px;font-size:15px}.sp-bar i{flex:1;height:10px;background:#E4DAFA;border-radius:6px;overflow:hidden}.sp-bar u{display:block;height:100%;background:linear-gradient(90deg,#7C3AED,#C084FC)}.sp-bar b{font-size:15px;min-width:70px;text-align:right}
  .sp-chips{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}.sp-chips span{position:relative;min-width:60px;text-align:center;padding:8px 14px;border-radius:14px;font-family:var(--font-chinese,inherit);font-size:30px;font-weight:700}.sp-chips .ok{background:#DCF5E3;color:#14532D}.sp-chips .bad{background:#FFF1CC;color:#7A4B00}.sp-chips i{position:absolute;right:-6px;top:-8px;width:22px;height:22px;border-radius:50%;color:#fff;font-style:normal;font-size:13px;display:grid;place-items:center}.sp-chips .ok i{background:#22C55E}.sp-chips .bad i{background:#F59E0B}
  .sp-heard{margin-top:6px;color:#4C3A75}.sp-advice{background:#FFF1E6;border-radius:14px;padding:10px 16px;font-weight:800;color:#7A3A00;text-align:center;margin:8px 0}.sp-btns{display:flex;gap:12px;flex-wrap:wrap}.sp-btns .lp-check,.sp-btns .lp-reset{flex:1;min-width:220px;margin:0;height:58px}
  .sp-scene{position:relative;min-height:250px;border-radius:22px;background:#EDE9FE center/cover no-repeat;margin-bottom:10px;display:flex;align-items:flex-start;justify-content:center;padding:14px}.sp-bub{background:#fff;border:2.5px solid #2D1B4E;border-radius:26px;padding:10px 24px;font-family:var(--font-chinese,inherit);font-size:34px;font-weight:700;color:#2D1B4E}
  .sp-turn{width:fit-content;margin:0 auto;background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;font-weight:800;font-size:22px;border-radius:999px;padding:8px 36px}.sp-reply{text-align:center;margin:8px 0;font-size:20px;color:#4C3A75}.sp-reply .cp-hz{font-size:28px;color:#2D1B4E;cursor:pointer}.sp-hint{text-align:center;margin-top:8px;color:#6B5B8E}.sp-hint .cp-hz{background:#FDE7F1;border-radius:12px;padding:4px 14px;font-size:26px;color:#2D1B4E}
  .sp-pic{height:300px;border-radius:22px;background:#EDE9FE center/cover no-repeat;margin-bottom:10px}.sp-ask{width:fit-content;margin:0 auto 6px;background:#F1ECFF;border-radius:999px;padding:8px 22px;font-weight:800;color:#2D1B4E}.sp-target{background:#E9F8EE;border-radius:16px;padding:10px 16px;margin-top:8px;font-weight:700;color:#14532D}.sp-target .cp-hz{font-size:26px;margin-right:10px}
  .sp-warm{text-align:center;display:flex;flex-direction:column;gap:4px;background:linear-gradient(120deg,#F3EBFF,#FDF1FA);border-radius:16px;padding:12px}.sp-warm .cp-hz{font-size:36px;color:#2D1B4E}.sp-warm small{color:#4C3A75;font-size:15px}.sp-listen{margin-top:6px;border:2px solid #C4B5FD;background:#fff;border-radius:999px;padding:9px;font-weight:800;color:#5B21B6;cursor:pointer}`;
  if (!document.getElementById('sp-style')) { const st = document.createElement('style'); st.id = 'sp-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
