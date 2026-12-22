/* tb-quiz.js — quizzes built ONLY from a lesson's own Textbook content (nothing invented):
 *   every new word  -> 1 question (meaning / word / pinyin, rotating)
 *   every dialogue line -> 1 question (fill the missing word, or pick the meaning)
 *   every grammar point  -> up to 2 questions (sentence -> pattern, pattern -> sentence)
 * App.tbQuiz.build(lesson, {textNo}) returns {qs, cover}; App.tbQuiz.mount(host, qs, opts) draws the player.
 * Wrong options are taken from the same lesson. Used by: Exercises "Textbook Review", end-of-Text and end-of-Vocabulary quizzes. */
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
  const HAN = /[一-鿿]/;
  const mean = (v) => String((App.mean ? App.mean(v) : v.meaningEn || v.meaningVi) || '').trim();

  // deterministic shuffle so a question keeps the same option order on every redraw
  function rng(seed) { let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
  function shuffle(arr, seed) { const a = arr.slice(), r = rng(seed); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const uniq = (arr) => { const seen = new Set(); return arr.filter((x) => { const k = String(x).toLowerCase(); if (!x || seen.has(k)) return false; seen.add(k); return true; }); };
  function mcq(id, kind, ref, prompt, correct, pool, seed, extra) {
    const dec = shuffle(uniq(pool.filter((x) => x && String(x).toLowerCase() !== String(correct).toLowerCase())), seed + 'd').slice(0, 3);
    if (!dec.length) return null;
    const options = shuffle([correct, ...dec], seed + 'o');
    return Object.assign({ id, kind, ref, prompt, options, answer: options.indexOf(correct) }, extra || {});
  }

  function build(lesson, opts) {
    const o = opts || {}, id = lesson.id;
    const allVocab = (lesson.vocabList || []).filter((v) => v.hanzi && v.pinyin);
    const convs = lesson.conversationsList || [];
    const vocab = o.textNo ? allVocab.filter((v) => v.dialogueBlockId === `${id}-d${o.textNo}`) : allVocab;
    const convList = o.textNo ? convs.slice(o.textNo - 1, o.textNo) : convs;
    const qs = [], cover = { vocab: [0, vocab.length], line: [0, 0], grammar: [0, 0] };

    vocab.forEach((v, i) => {
      const t = i % 3, others = allVocab.filter((x) => x.hanzi !== v.hanzi), seed = `${id}:v:${v.hanzi}`;
      let q = null;
      if (t === 0 && mean(v)) q = mcq(`v${i}`, 'vocab', v.hanzi, `${esc(L('What does this word mean?', 'Từ này nghĩa là gì?'))} <span class="tbq-hz"><b class="zh tbq-big">${esc(v.hanzi)}</b><i>${esc(v.pinyin)}</i></span>`, mean(v), others.map(mean), seed);
      else if (t === 1 && mean(v)) q = mcq(`v${i}`, 'vocab', v.hanzi, `${esc(L('Which word means', 'Từ nào có nghĩa là'))} “<b>${esc(mean(v))}</b>”?`, v.hanzi, others.map((x) => x.hanzi), seed, { zhOptions: true });
      if (!q) q = mcq(`v${i}`, 'vocab', v.hanzi, `${esc(L('How do you read', 'Đọc thế nào'))} <b class="zh tbq-big">${esc(v.hanzi)}</b>?`, v.pinyin, others.map((x) => x.pinyin), seed);
      if (q) { q.explain = `${v.hanzi} · ${v.pinyin} · ${mean(v)}`; q.say = v.hanzi; qs.push(q); cover.vocab[0]++; }
    });

    const byLen = allVocab.slice().sort((a, b) => b.hanzi.length - a.hanzi.length);
    (o.onlyVocab ? [] : convList).forEach((c, ci) => {
      const no = o.textNo || ci + 1, lines = c.lines || [];
      lines.forEach((l, li) => {
        cover.line[1]++;
        if (!l.hanzi) return;
        const seed = `${id}:l:${no}:${li}`, tr = l.en || l.vi || '';
        const hit = byLen.find((v) => l.hanzi.includes(v.hanzi));
        let q = null;
        if (hit) {
          const blank = l.hanzi.replace(hit.hanzi, '＿＿＿');
          const pool = allVocab.filter((x) => x.hanzi !== hit.hanzi && !l.hanzi.includes(x.hanzi)).sort((a, b) => Math.abs(a.hanzi.length - hit.hanzi.length) - Math.abs(b.hanzi.length - hit.hanzi.length)).slice(0, 8).map((x) => x.hanzi);
          q = mcq(`l${no}-${li}`, 'line', `${no}:${li}`, `${esc(L('Fill in the blank', 'Điền vào chỗ trống'))}<div class="tbq-line zh">${esc(blank)}</div>${tr ? `<div class="tbq-hint">${esc(tr)}</div>` : ''}`, hit.hanzi, pool, seed, { zhOptions: true });
        }
        if (!q && tr) {
          const pool = convs.flatMap((cc) => (cc.lines || []).map((x) => x.en || x.vi)).filter((x) => x && x !== tr);
          q = mcq(`l${no}-${li}`, 'line', `${no}:${li}`, `${esc(L('What does this sentence mean?', 'Câu này nghĩa là gì?'))}<div class="tbq-line zh">${esc(l.hanzi)}</div><div class="tbq-hint">${esc(l.pinyin || '')}</div>`, tr, pool, seed);
        }
        if (q) { q.explain = `${l.hanzi} · ${l.pinyin || ''} · ${tr}`; q.say = l.hanzi; qs.push(q); cover.line[0]++; }
      });
    });

    if (!o.textNo && !o.noGrammar && !o.onlyVocab) {
      const pts = (lesson.grammarList || []).filter((g) => (g.pointZh || g.pattern));
      cover.grammar[1] = pts.length;
      const pat = (g) => g.pointZh || g.pattern;
      const lineZh = convs.flatMap((cc) => (cc.lines || []).map((x) => x.hanzi)).filter(Boolean);
      pts.forEach((g, gi) => {
        const ex = (g.examples || []).filter((e) => e.zh), seed = `${id}:g:${gi}`;
        let got = false;
        if (ex.length && pts.length >= 2) {
          const q = mcq(`g${gi}a`, 'grammar', g.id, `${esc(L('Which pattern does this sentence use?', 'Câu này dùng mẫu câu nào?'))}<div class="tbq-line zh">${esc(ex[0].zh)}</div>`, pat(g), pts.map(pat), seed + 'a');
          if (q) { q.explain = `${g.name || ''} — ${pat(g)}`; q.say = ex[0].zh; qs.push(q); got = true; }
        }
        if (ex.length) {
          const right = ex[ex.length > 1 ? 1 : 0].zh;
          const keys = [...new Set((pat(g).match(/[一-鿿]/g) || []))].filter((ch) => right.includes(ch));
          if (keys.length) {
            const pool = [...pts.filter((x) => x !== g).flatMap((x) => (x.examples || []).map((e) => e.zh)), ...lineZh].filter((s) => s && s !== right && !keys.some((k) => s.includes(k)));
            const q = mcq(`g${gi}b`, 'grammar', g.id, `${esc(L('Which sentence follows the pattern', 'Câu nào đúng mẫu câu'))} <b class="zh">${esc(pat(g))}</b>?`, right, pool, seed + 'b', { zhOptions: true });
            if (q) { q.explain = `${g.name || ''} — ${pat(g)} · ${right}`; q.say = right; qs.push(q); got = true; }
          }
        }
        if (!got) { // pure slot pattern such as 主语+谓语+宾语: ask for the book's order, wrong options are re-orderings of the same parts
          const parts = pat(g).split(/\s*\+\s*/).map((x) => x.trim()).filter(Boolean);
          if (parts.length >= 3) {
            const perms = uniq([parts.slice().reverse(), [...parts.slice(1), parts[0]], [parts[parts.length - 1], ...parts.slice(0, -1)], [parts[1], parts[0], ...parts.slice(2)]].map((p) => p.join('+')).filter((p) => p !== parts.join('+')));
            const q = mcq(`g${gi}c`, 'grammar', g.id, `${esc(L('Which is the correct word order in the Textbook?', 'Trật tự từ nào đúng theo giáo trình?'))}${ex.length ? `<div class="tbq-line zh">${esc(ex[0].zh)}</div>` : ''}`, parts.join('+'), perms, seed + 'c', { zhOptions: true });
            if (q) { q.explain = `${g.name || ''} — ${pat(g)}`; if (ex.length) q.say = ex[0].zh; qs.push(q); got = true; }
          }
        }
        if (got) cover.grammar[0]++;
      });
    }
    return { qs, cover };
  }

  // ---------------------------------------------------------------- XP: a finished set is one practice session (practice-xp.js rules)
  // rows: [{ key, ok, prompt, correct, user, options }] of a completed set. Sent one after the other (the server counts the right answers
  // of the session when it stores the last row, which carries the XP: MAX - STEP per wrong answer, 0 when 5 or more were wrong).
  const hash = (t) => { let h = 5381; const x = String(t); for (let i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const lidOf = () => { const m = /#\/lesson\/([\w.-]+)/.exec(location.hash || ''); return m ? m[1] : ''; };
  App.tbSend = async function (lid, kind, rows) {
    const X = window.PracticeXP; if (!X || !lid || !rows || !rows.length) return null;
    const wrong = rows.filter((r) => !r.ok).length; const right = rows.length - wrong;
    const xp = right > 0 && wrong < X.HEARTS ? X.clamp(X.MAX - X.STEP * wrong) : 0; const sid = X.newSession();
    for (let k = 0; k < rows.length; k++) {
      const r = rows[k];
      try {
        await fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          questionId: `gen:${lid}:${kind}:${r.key}`.slice(0, 190), lessonId: lid, skill: 'reading', isCorrect: !!r.ok, prompt: String(r.prompt || '').slice(0, 200),
          options: (r.options || []).slice(0, 6), correctAnswer: String(r.correct || '').slice(0, 200), userAnswer: String(r.user || '').slice(0, 200),
          sessionId: sid, sessionXp: k === rows.length - 1 ? xp : 0, sessionSeq: k + 1 }) });
      } catch (e) { /* best effort */ }
    }
    try { if (App.fetchProgress) await App.fetchProgress(); } catch (e) { /* optional */ }
    return xp;
  };

  // ---------------------------------------------------------------- player
  function mount(host, qs, opts) {
    const o = opts || {}, st = { i: 0, pick: {}, res: {}, done: false, rows: {}, paid: false };
    const total = qs.length;
    const draw = () => {
      if (!total) { host.innerHTML = `<p class="tbq-note">${esc(L('No questions for this part yet.', 'Phần này chưa có câu hỏi.'))}</p>`; return; }
      if (st.done) return summary();
      const q = qs[st.i], chk = st.res[st.i] != null, p = st.pick[st.i];
      const bar = Math.round((Object.keys(st.res).length / total) * 100);
      host.innerHTML = `<div class="tbq">
        <div class="pr-navtop"><button type="button" class="pr-prev" data-prev ${st.i === 0 ? 'disabled' : ''}>‹ ${esc(L('Previous question', 'Câu trước'))} 上一题</button><button type="button" class="pr-next" data-next ${chk ? '' : 'disabled'}>${st.i === total - 1 ? esc(L('See result', 'Xem kết quả')) : esc(L('Next question', 'Câu tiếp theo'))} 下一题 →</button></div>
        <div class="tbq-top"><span>${esc(L('Question', 'Câu'))} <b>${st.i + 1}</b> / ${total}</span><div class="tbq-bar"><i style="width:${bar}%"></i></div>${q.say ? `<button type="button" class="tb-spk" data-say aria-label="Listen">🔊</button>` : ''}</div>
        <div class="tbq-q">${q.prompt}</div>
        <div class="tbq-opts">${q.options.map((x, k) => `<button type="button" class="tbq-o ${q.zhOptions ? 'zh' : ''} ${chk ? (k === q.answer ? 'ok' : k === p ? 'bad' : '') : (k === p ? 'sel' : '')}" data-k="${k}" ${chk ? 'disabled' : ''}><i>${'ABCD'[k]}</i><span>${esc(x)}</span></button>`).join('')}</div>
        ${chk ? `<div class="tbq-why ${st.res[st.i] === 'ok' ? 'ok' : 'bad'}">${st.res[st.i] === 'ok' ? '✓ ' + esc(L('Correct', 'Chính xác')) : '✗ ' + esc(L('Not quite', 'Chưa đúng'))} — <span class="zh">${esc(q.explain || '')}</span></div>` : ''}
        <div class="tbq-act">${chk ? '' : `<button type="button" class="lh-btn solid" data-check ${p == null ? 'disabled' : ''}>✔ ${esc(L('Check', 'Kiểm tra'))}</button>`}</div></div>`;
      host.querySelectorAll('.tbq-o').forEach((b) => (b.onclick = () => { st.pick[st.i] = +b.dataset.k; draw(); }));
      const ck = host.querySelector('[data-check]'); if (ck) ck.onclick = () => { st.res[st.i] = st.pick[st.i] === q.answer ? 'ok' : 'bad'; if (o.onAnswer) o.onAnswer(q, st.res[st.i] === 'ok');
        st.rows[st.i] = { key: `${q.kind || 'q'}:${hash(q.prompt)}`, ok: st.res[st.i] === 'ok', prompt: String(q.prompt).replace(/<[^>]*>/g, ''), correct: q.options[q.answer], user: q.options[st.pick[st.i]], options: q.options };
        if (!o.noXp && !st.paid && Object.keys(st.rows).length === total) { st.paid = true; st.xp = null; App.tbSend(o.lid || lidOf(), 'tbq', qs.map((_, k) => st.rows[k])).then((xp) => { st.xp = xp; if (st.done) draw(); }); }
        draw(); };
      const pv = host.querySelector('[data-prev]'); if (pv) pv.onclick = () => { if (st.i > 0) { st.i--; draw(); } };
      const nx = host.querySelector('[data-next]'); if (nx) nx.onclick = () => { if (st.i === total - 1) { st.done = true; if (o.onDone) o.onDone(Object.values(st.res).filter((r) => r === 'ok').length, total); } else st.i++; draw(); };
      const sp = host.querySelector('[data-say]'); if (sp) sp.onclick = () => { if (App.playAudio) App.playAudio(q.say); };
    };
    const summary = () => {
      const ok = Object.values(st.res).filter((r) => r === 'ok').length, wrong = qs.map((q, i) => (st.res[i] === 'bad' ? i : -1)).filter((i) => i >= 0);
      host.innerHTML = `<div class="tbq tbq-sum"><h3>${ok} / ${total} ${esc(L('correct', 'đúng'))} <span class="zh">答对</span></h3>
        ${st.paid ? `<p class="tbq-xp">⚡ ${st.xp == null ? '…' : `+${st.xp} XP`}</p>` : ''}
        ${wrong.length ? `<div class="tbq-wrong"><b>${esc(L('Review these', 'Cần xem lại'))}:</b>${wrong.map((i) => `<div class="zh">${esc(qs[i].explain || '')}</div>`).join('')}</div>` : `<p class="tbq-note">🎉 ${esc(L('Perfect!', 'Hoàn hảo!'))}</p>`}
        <div class="tbq-act"><button type="button" class="lh-btn ghost" data-again>⟳ ${esc(L('Try again', 'Làm lại'))}</button>${wrong.length ? `<button type="button" class="lh-btn solid" data-wrong>${esc(L('Retry wrong ones', 'Làm lại câu sai'))}</button>` : ''}</div></div>`;
      host.querySelector('[data-again]').onclick = () => mount(host, qs, o);
      const w = host.querySelector('[data-wrong]'); if (w) w.onclick = () => mount(host, wrong.map((i) => qs[i]), Object.assign({}, o, { noXp: true }));
    };
    draw();
  }

  const coverLine = (c) => [[c.vocab, L('words', 'từ')], [c.line, L('dialogue lines', 'câu hội thoại')], [c.grammar, L('grammar points', 'điểm ngữ pháp')]].filter((x) => x[0][1] > 0).map((x) => `${x[0][0]}/${x[0][1]} ${x[1]}`).join(' · ');
  App.tbQuiz = { build, mount, coverLine };

  // ---------------------------------------------------------------- Exercises: "Textbook Review"
  const ID_RE = /^hsk3c\d+-l\d+$/;
  const base = App.renderLessonExercises;
  App.renderLessonExercises = function (lesson) {
    const html = base ? base.call(this, lesson) : '';
    if (!lesson || !ID_RE.test(lesson.id || '')) return html;
    const card = `<section class="tb-card tbr-card" id="tbr-host" data-lid="${esc(lesson.id)}"><div class="tb-card-h"><span class="tb-ic">✔</span><b>${esc(L('Textbook Review', 'Ôn tập giáo trình'))} <span class="zh">课文复习</span></b></div><div class="tbr-body"></div></section>`;
    setTimeout(() => {
      const host = document.querySelector(`#tbr-host[data-lid="${lesson.id}"]`); if (!host) return;
      const body = host.querySelector('.tbr-body'), { qs, cover } = build(lesson);
      const secs = [['all', L('All', 'Tất cả'), () => true], ['vocab', L('Words', 'Từ vựng'), (q) => q.kind === 'vocab'], ['line', L('Dialogue', 'Hội thoại'), (q) => q.kind === 'line'], ['grammar', L('Grammar', 'Ngữ pháp'), (q) => q.kind === 'grammar']].filter((s) => s[0] === 'all' || qs.some(s[2]));
      body.innerHTML = `<p class="tbq-note">${esc(L('Covers the whole Textbook of this lesson', 'Phủ toàn bộ nội dung giáo trình của bài'))}: <b>${esc(coverLine(cover))}</b></p><div class="tbq-tabs">${secs.map((s, i) => `<button type="button" class="tbq-tab ${i ? '' : 'on'}" data-s="${s[0]}">${esc(s[1])} (${qs.filter(s[2]).length})</button>`).join('')}</div><div class="tbq-host"></div>`;
      const run = (key) => { const f = secs.find((s) => s[0] === key)[2]; mount(body.querySelector('.tbq-host'), qs.filter(f), { onDone: (ok, n) => { try { if (App.doneTrack) App.doneTrack('tbr-' + key, qs.filter(f).map((_, i) => (i < ok ? 'ok' : 'bad'))); } catch (e) { /* optional */ } } }); };
      body.querySelectorAll('.tbq-tab').forEach((b) => (b.onclick = () => { body.querySelectorAll('.tbq-tab').forEach((x) => x.classList.toggle('on', x === b)); run(b.dataset.s); }));
      run('all');
    }, 90);
    const anchor = '<div id="lesson-section-3">';
    if (!html) return `${anchor}${card}</div>`;
    return html.includes(anchor) ? html.replace(anchor, anchor + card) : card + html;
  };
})();
