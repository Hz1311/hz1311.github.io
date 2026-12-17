/* vocab-write.js — Practice › Vocabulary › "Write the Word · 词语书写".
 * The learner sees the ENGLISH meaning of a word of the lesson and writes it:
 *   · answer type  汉字 Chinese characters (type with a Chinese IME, or handwrite stroke by stroke with Hanzi Writer), or
 *   · answer type  拼音 Pinyin (type the pinyin — tones optional — then choose the right Chinese characters).
 * Pure checking / question building lives in vocab-practice-gen.js (checkWriteHanzi, checkWritePinyin, build('write')).
 * This file is only the screen; it plugs into vocab-practice.js through App.vocabPractice.api and App.vpWrite. */
(function () {
  'use strict';
  const App = window.App; const G = window.VocabPracticeGen;
  const AP = App && App.vocabPractice && App.vocabPractice.api;
  if (!App || !G || !AP) return;
  const { V, esc, LS } = AP; const PX = window.PracticeXP;
  const ONLY_HAN = /^[㐀-鿿]+$/;
  const SZ = 150;

  const state = () => V.wr || (V.wr = fresh());
  const canHand = (q) => ONLY_HAN.test(q.word.h) && Array.from(q.word.h).length <= 4;
  function fresh() { return { type: LS.get('vp_wtype', 'hanzi'), method: LS.get('vp_wmethod', 'kb'), text: '', stage: 'type', mistakes: 0 }; }

  function init(q) {
    V.wr = fresh();
    if (V.wr.type === 'pinyin' || !canHand(q)) V.wr.method = 'kb';
  }

  // ---------- finishing a question (same rules as the other modes: hearts, XP, record) ----------
  function finish(ok, user, correct) {
    const q = V.qs[V.i]; if (V.locked) return;
    V.locked = true; V.ok = ok; V.picked = null; hwStop();
    if (ok) V.xp = PX.add(V.xp, true, V); else AP.loseHeart();
    AP.record(q, q.word, ok, user, correct);
    AP.sfx(ok);
    if (ok) setTimeout(() => { if (V.view === 'quiz' && V.qs[V.i] === q) AP.say(q.word.h); }, 600);
    AP.paint();
  }
  function check() {
    const q = V.qs[V.i]; const W = state(); if (V.locked || W.method === 'hand') return;
    const txt = String(W.text || '').trim();
    if (!txt) { if (App.showToast) App.showToast('Type your answer first. 请先输入答案'); return; }
    if (W.type === 'hanzi') { finish(G.checkWriteHanzi(txt, q.word), txt, q.word.h); return; }
    if (W.stage === 'type') {
      if (G.checkWritePinyin(txt, q.word)) { W.stage = 'choose'; AP.paint(); } else finish(false, txt, q.word.p);
    }
  }
  const choose = (k) => { const q = V.qs[V.i]; const W = state(); if (V.locked || W.stage !== 'choose') return; finish(k === q.answer, `${W.text.trim()} → ${q.options[k]}`, `${q.word.p} → ${q.label}`); };

  // ---------- handwriting (Hanzi Writer quiz, one pad per character, in order) ----------
  let tok = 0; let writers = [];
  function hwStop() { tok++; writers.forEach((w) => { try { w.cancelQuiz(); } catch (e) { /* idle */ } }); writers = []; }
  function mountHand() {
    const q = V.qs[V.i]; const W = state(); const box = V.host.querySelector('.vw-hand'); if (!box || V.locked) return;
    const my = ++tok; const chars = Array.from(q.word.h); W.mistakes = 0;
    if (!App.loadHanziWriter) { box.innerHTML = '<p class="vw-warn">Handwriting is not available here. Use the keyboard. 请改用键盘。</p>'; return; }
    App.loadHanziWriter().then((HW) => {
      if (my !== tok || V.locked) return;
      const cells = Array.from(box.querySelectorAll('.vw-hc')); if (cells.length !== chars.length) return;
      writers = chars.map((c, i) => HW.create(cells[i], c, { width: SZ, height: SZ, padding: 10, showCharacter: false, showOutline: false, strokeColor: '#2D1B4E', drawingColor: '#7C3AED', drawingWidth: 16, highlightColor: '#F472B6', strokeAnimationSpeed: 1 }));
      const run = (i) => {
        if (my !== tok) return;
        if (i >= writers.length) { finish(W.mistakes <= chars.length + 1, '✍', q.word.h); return; }
        cells[i].classList.add('active');
        writers[i].quiz({ leniency: 1.2, showHintAfterMisses: 3, onMistake: () => { W.mistakes += 1; }, onComplete: () => { cells[i].classList.remove('active'); cells[i].classList.add('done'); run(i + 1); } });
      };
      run(0);
    }).catch(() => { box.innerHTML = '<p class="vw-warn">Stroke data needs an Internet connection. Use the keyboard instead. 需要网络加载笔顺数据，请改用键盘。</p>'; });
  }

  // ---------- screen ----------
  const mas = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block">`;
  function chips() {
    return V.qs.map((_, j) => {
      let cls = ''; let mark = j + 1;
      if (j === V.i) { cls = V.locked ? (V.ok ? 'ok' : 'bad') : 'cur'; if (V.locked) mark = V.ok ? '✓' : '✕'; } else if (j < V.i) { const s = V.st[j]; if (s && s.locked) { cls = s.ok ? 'ok' : 'bad'; mark = s.ok ? '✓' : '✕'; } }
      return `<span class="vw-chip ${cls}">${mark}</span>`;
    }).join('');
  }
  function inputArea(q, W) {
    const done = V.locked;
    if (W.method === 'hand' && W.type === 'hanzi') {
      const cells = Array.from(q.word.h).map((c, i) => `<div class="vw-hc pw-pad ${done ? (V.ok ? 'done' : 'show') : ''}" data-i="${i}" style="width:${SZ}px;height:${SZ}px">${done ? `<span class="vw-hans">${esc(c)}</span>` : ''}</div>`).join('');
      return `<div class="vw-hand">${cells}</div>${done ? '' : '<div class="vw-hrow"><button type="button" class="vw-ghost" data-vp="wclear">↺ Start over 重写</button></div>'}`;
    }
    if (W.type === 'pinyin' && W.stage === 'choose') {
      const right = (k) => done && k === q.answer; const wrong = (k) => done && !V.ok && W.pick === k;
      return `<div class="vw-pyok">✓ ${esc(W.text.trim())}</div><div class="vw-opts">${q.options.map((o, k) => `<button type="button" class="vw-opt ${right(k) ? 'ok' : ''} ${wrong(k) ? 'bad' : ''}" data-vp="wchoose" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}${right(k) ? '<i class="vw-badge">✓</i>' : wrong(k) ? '<i class="vw-badge x">✕</i>' : ''}</button>`).join('')}</div>`;
    }
    const ph = W.type === 'hanzi' ? '你好' : 'nǐ hǎo';
    return `<div class="vw-inputbox ${done ? (V.ok ? 'ok' : 'bad') : ''}"><input class="vw-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="${W.type === 'hanzi' ? 'zh-CN' : 'en'}" placeholder="${ph}" value="${esc(W.text)}" ${done ? 'disabled' : ''} aria-label="Your answer"><span class="vw-ime">中 / EN</span></div>
      ${done ? '' : '<div class="vw-press"><i></i><span>Press Enter to check, Enter again for the next question · 按 Enter 检查，再按 Enter 进入下一题</span><i></i></div>'}`;
  }
  function explain(q) {
    if (!V.locked) return `<div class="vw-lock"><span class="vw-padlock">🔒</span><div>Check the answer to see the explanation.<br>检查答案后查看解析。</div></div>`;
    const w = q.word;
    return `<div class="vw-exp ${V.ok ? 'ok' : 'bad'}"><div class="vw-expt">${V.ok ? '✓ Correct! 回答正确' : '✕ Not quite. 再接再厉'}</div>
      <div class="vw-expw"><b>${esc(w.h)}</b><span>${esc(w.p)}</span></div><div class="vw-expm">${esc(w.m)}</div>
      <button type="button" class="vw-ghost" data-vp="say" data-t="${esc(w.h)}">🔊 Listen 听一听</button>${AP.explainWord(w)}</div>`;
  }
  function tips(W, q) {
    const s = W.method === 'hand' ? ['Write the first character', 'Follow the stroke order', 'Finish every character'] : ['Select Chinese Characters or Pinyin', 'Type your answer', 'Click Check Answer'];
    const z = W.method === 'hand' ? ['写第一个字', '注意笔顺', '写完每个字'] : ['选择汉字或拼音', '输入你的答案', '点击检查答案'];
    return `<div class="vw-tips"><div class="vw-tipsh">💡 学习提示 <b>Learning Tips</b></div><div class="vw-tipl">${s.map((t, i) => `<div><i>${i + 1}</i><span><b>${z[i]}</b><small>${t}</small></span></div>`).join('')}</div></div>`;
  }
  function quiz() {
    const q = V.qs[V.i]; const W = state(); const done = V.locked;
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lno = `${/^found/i.test(String(L.id)) ? 'Foundation' : 'Lesson'} ${String(L.no == null ? '' : L.no).padStart(2, '0')}`;
    const n = V.qs.length; const doneN = V.i + (done ? 1 : 0); const pct = Math.round(doneN / n * 100); const pad = (x) => String(x).padStart(2, '0');
    const hand = W.method === 'hand' && W.type === 'hanzi'; const pyChoose = W.type === 'pinyin' && W.stage === 'choose';
    const instr = done ? '' : pyChoose ? 'Now choose the correct Chinese characters · 现在选择正确的汉字' : hand ? 'Write each character stroke by stroke with your finger, mouse or pen · 用手指或笔逐笔书写' : W.type === 'hanzi' ? 'Type Chinese characters using your computer keyboard · 使用电脑键盘输入汉字' : 'Type the pinyin; tones are optional · 输入拼音，声调可省略';
    const bubble = W.type === 'pinyin' ? 'Type Pinyin, then<br>choose the Chinese characters<br>输入拼音后选择汉字' : hand ? 'Write it stroke by stroke!<br>按笔顺一笔一笔写！' : 'Type the Chinese characters directly.<br>直接输入汉字。';
    const guide = W.type === 'pinyin' ? [['Choose answer type', '选择答题类型 (汉字 或 拼音)'], ['Keyboard input', '使用键盘输入拼音 (如: nihao)'], ['Choose the correct Chinese characters', '从候选词中选择正确的汉字']]
      : [['Choose answer type', '选择答题类型 (汉字 或 拼音)'], ['Keyboard input', '使用键盘输入汉字 (如: 你好)'], ['Press Enter or click Check Answer', '按 Enter 或点击检查答案']];
    const last = AP.isEnd();
    const canCheck = !done && !hand && !pyChoose;
    return `<div class="vp vw"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / ${esc(lno)} / <a data-vp="hub">Vocabulary</a> / Write the Word</div>
      <section class="vw-banner"><div class="vw-bm">${mas('practice', 150)}</div>
        <div class="vw-bt"><h1>Write the Word · 词语书写</h1><p>Meaning → Chinese / Pinyin · 看英文写汉字或拼音</p></div><span class="vw-sep"></span>
        <div class="vw-bq"><div class="vw-qn">Question <b>${pad(V.i + 1)}</b> / ${n}</div><div class="vw-prog"><i style="width:${pct}%"></i></div></div><b class="vw-pct">${pct}%</b>
        <div class="vw-bstat">${AP.hearts()}<span class="vw-xp">⭐ +${V.xp} XP</span></div>
        <button type="button" class="vw-exit" data-vp="exit">⎘ Save &amp; Exit 保存并退出</button></section>
      <div class="vp-grid q"><div>
        <div class="vw-card"><h2 class="vw-h"><span class="vw-hi">✎</span>Write the word for this meaning · 根据英文写出对应词语</h2>
          <div class="vw-prompt">${mas('learning', 130)}<div class="vw-mean ${String(q.word.m).length > 22 ? 'long' : ''}">${esc(q.word.m)}</div></div>
          <div class="vw-seg"><button type="button" class="${W.type === 'hanzi' ? 'on' : ''}" data-vp="wtype" data-v="hanzi" ${done || W.stage === 'choose' ? 'disabled' : ''}><i>${W.type === 'hanzi' ? '✔' : ''}</i>Chinese Characters 汉字</button><button type="button" class="${W.type === 'pinyin' ? 'on' : ''}" data-vp="wtype" data-v="pinyin" ${done || W.stage === 'choose' ? 'disabled' : ''}><i>${W.type === 'pinyin' ? '✔' : ''}</i>Pinyin 拼音</button></div>
          <div class="vw-mrow"><div class="vw-mm"><button type="button" class="${W.method === 'hand' ? 'on' : ''}" data-vp="wmethod" data-v="hand" ${done || W.type === 'pinyin' || !canHand(q) ? 'disabled' : ''}>✍ Handwriting 手写</button><button type="button" class="${W.method === 'kb' ? 'on' : ''}" data-vp="wmethod" data-v="kb" ${done ? 'disabled' : ''}>⌨ Keyboard 键盘</button></div>
            <span class="vw-imehint">Chinese IME · 中文输入法 <b>中 / EN</b></span></div>
          ${instr ? `<div class="vw-instr">${instr}</div>` : ''}
          ${inputArea(q, W)}
          ${done ? `<div class="vw-result ${V.ok ? 'ok' : 'bad'}"><i>${V.ok ? '✓' : '✕'}</i><span>${V.ok ? 'Correct! 回答正确' : 'Correct answer 正确答案'}: <b>${esc(q.word.h)}</b> <em>${esc(q.word.p)}</em></span></div>` : ''}
          ${tips(W, q)}
          <div class="vw-foot"><button type="button" class="vp-prevbtn" data-vp="prev" ${V.i === 0 ? 'disabled' : ''}>← Previous 上一题</button>
            <button type="button" class="vw-check" data-vp="wcheck" ${canCheck ? '' : 'disabled'}>Check Answer 检查答案</button>
            ${done ? `<button type="button" class="vw-next" data-vp="next">${last ? 'See results 查看结果' : 'Next 下一题'} →</button>` : `<button type="button" class="vw-skip" data-vp="wgive">Show answer 看答案</button>`}</div>
        </div></div>
      <aside class="vp-side">
        <div class="vw-card side"><div class="vw-ph"><b>📊 Your Progress 学习进度</b><span class="vw-pill">${doneN}/${n}</span></div><small>${doneN} completed / question ${V.i + 1}</small><div class="vw-chips">${chips()}</div></div>
        <div class="vw-card side vw-say">${mas('thinking', 78)}<div class="vw-bubble">${bubble}</div></div>
        <div class="vw-card side"><div class="vw-ph"><b>📖 Input Guide 输入说明</b></div><ol class="vw-guide">${guide.map((g) => `<li><i></i><span><b>${g[0]}</b><small>${g[1]}</small></span></li>`).join('')}</ol></div>
        <div class="vw-card side"><div class="vw-ph"><b>💡 Answer Explanation 答案解析</b></div>${explain(q)}</div>
      </aside></div></div>`;
  }

  // ---------- events ----------
  function click(a, el) {
    const q = V.qs[V.i]; if (!q || q.mode !== 'write') return false;
    const W = state();
    switch (a) {
      case 'wtype': if (V.locked || W.stage !== 'type') return true; W.type = el.dataset.v; LS.set('vp_wtype', W.type); W.text = ''; if (W.type === 'pinyin') W.method = 'kb'; hwStop(); AP.paint(); return true;
      case 'wmethod': if (V.locked) return true; if (el.dataset.v === 'hand' && !canHand(q)) return true; W.method = el.dataset.v; LS.set('vp_wmethod', W.method); hwStop(); AP.paint(); return true;
      case 'wcheck': check(); return true;
      case 'wchoose': if (!V.locked) { W.pick = Number(el.dataset.k); choose(W.pick); } return true;
      case 'wclear': W.text = ''; hwStop(); AP.paint(); return true;
      case 'wgive': finish(false, '—', q.word.h); return true;
      default: return false;
    }
  }
  function bind(host) {
    if (host._vw) return; host._vw = true;
    host.addEventListener('input', (e) => { if (e.target && e.target.classList && e.target.classList.contains('vw-input')) { state().text = e.target.value; } });
    host.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && e.target && e.target.classList && e.target.classList.contains('vw-input')) { e.preventDefault(); check(); } });
  }
  // After checking, Enter goes to the next question (the input is disabled by then, so listen on the document).
  // (handled for all typing exercises by practice-resume.js: Enter = next after checking, Ctrl+Enter = previous)
  function after() {
    const q = V.qs[V.i]; if (V.view !== 'quiz' || !q || q.mode !== 'write') { hwStop(); return; }
    const W = state();
    if (W.method === 'hand' && W.type === 'hanzi' && !V.locked) { mountHand(); return; }
    hwStop();
    const inp = V.host.querySelector('.vw-input');
    if (inp && !V.locked) { try { inp.focus({ preventScroll: true }); const n = inp.value.length; inp.setSelectionRange(n, n); } catch (e) { /* focus is a convenience */ } }
  }
  App.vpWrite = { init, quiz, click, bind, after, hwStop };

  const CSS = `
  .vp-mode.write{--t:#e6f6ec;--b:#f3fbf6;--bg:url('/assets/practice/bgm-fill.png')}
  .vw-banner{position:relative;display:flex;align-items:center;gap:16px;flex-wrap:wrap;border-radius:24px;padding:10px 20px 10px 190px;margin:0 0 14px;min-height:112px;background:linear-gradient(110deg,#EFE6FF,#FCE7F3 60%,#FFF1F7);box-shadow:0 4px 18px rgba(124,58,237,.14);overflow:hidden}
  .vw-bm{position:absolute;left:12px;bottom:0}.vw-bt h1{margin:0;font-size:30px;color:#3B1C7A}.vw-bt p{margin:2px 0 0;font-style:italic;color:#6B5B8E;font-size:17px}
  .vw-sep{width:1px;align-self:stretch;background:#D9C9F7}.vw-bq{min-width:190px;flex:1}.vw-qn{font-size:21px;font-weight:700}.vw-qn b{color:#7C3AED}.vw-prog{height:10px;border-radius:9px;background:#fff;overflow:hidden;margin-top:6px}.vw-prog i{display:block;height:100%;background:linear-gradient(90deg,#7C3AED,#C084FC)}.vw-pct{color:#BE185D;font-size:22px}
  .vw-bstat{display:flex;align-items:center;gap:10px}.vw-xp{background:#FFF7ED;border-radius:999px;padding:5px 12px;font-weight:700}
  .vw-exit{border:2px solid #C4B5FD;background:#fff;color:#5B21B6;border-radius:999px;padding:11px 20px;font-weight:800;cursor:pointer}
  .vw-card{background:#fff;border-radius:24px;padding:18px 22px 20px;box-shadow:0 4px 18px rgba(124,58,237,.10)}.vw-card.side{margin-bottom:14px;padding:14px 16px}
  .vw-h{display:flex;align-items:center;gap:12px;margin:0 0 12px;font-size:21px;color:#3B1C7A}.vw-hi{width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,#7C3AED,#A78BFA);color:#fff;display:grid;place-items:center;font-size:22px;flex:none}
  .vw-prompt{display:flex;align-items:center;justify-content:center;gap:18px;min-height:150px;border-radius:22px;background:linear-gradient(110deg,#FDE7D9,#FFF4E6 55%,#FDECEA);padding:6px 24px;margin-bottom:14px;overflow:hidden}
  .vw-mean{font-size:76px;font-weight:800;color:#3B1C7A;line-height:1.1;text-align:center;overflow-wrap:anywhere}.vw-mean.long{font-size:40px}
  .vw-seg{display:grid;grid-template-columns:1fr 1fr;border:2px solid #C4B5FD;border-radius:999px;overflow:hidden;margin-bottom:12px}.vw-seg button{display:flex;align-items:center;justify-content:center;gap:10px;border:0;background:#fff;padding:13px 10px;font-size:19px;font-weight:700;color:#5B21B6;cursor:pointer}
  .vw-seg button.on{background:linear-gradient(135deg,#7C3AED,#8B5CF6);color:#fff}.vw-seg button i{font-style:normal;width:22px;height:22px;border-radius:50%;border:2px solid currentColor;display:grid;place-items:center;font-size:13px}.vw-seg button:disabled{cursor:default;opacity:.85}
  .vw-mrow{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}.vw-mm{display:flex;gap:10px;flex-wrap:wrap}.vw-mm button{border:2px solid #DDD0FA;background:#fff;color:#5B21B6;border-radius:999px;padding:10px 20px;font-weight:700;font-size:16px;cursor:pointer}
  .vw-mm button.on{background:#7C3AED;border-color:#7C3AED;color:#fff}.vw-mm button:disabled{opacity:.45;cursor:default}.vw-imehint{color:#6B5B8E;font-size:15px}.vw-imehint b{border:1.5px solid #DDD0FA;border-radius:999px;padding:3px 12px;margin-left:6px;color:#5B21B6}
  .vw-instr{color:#5B21B6;font-weight:800;font-size:18px;margin:8px 0}
  .vw-inputbox{position:relative;border:3px solid #7C3AED;border-radius:20px;background:#fff;padding:6px 14px;box-shadow:0 0 0 5px rgba(124,58,237,.10)}.vw-inputbox.ok{border-color:#22C55E;box-shadow:0 0 0 5px rgba(34,197,94,.14);background:#F2FCF5}.vw-inputbox.bad{border-color:#EF4444;box-shadow:0 0 0 5px rgba(239,68,68,.12);background:#FEF4F4}
  .vw-input{width:100%;border:0;outline:0;background:transparent;font-size:44px;font-weight:700;padding:6px 90px 6px 8px;color:#2D1B4E;font-family:var(--font-chinese,inherit)}.vw-input::placeholder{color:#C9BDEB}
  .vw-ime{position:absolute;right:14px;top:50%;transform:translateY(-50%);border:1.5px solid #DDD0FA;border-radius:999px;padding:3px 12px;font-size:14px;color:#5B21B6;background:#fff}
  .vw-result{display:flex;align-items:center;gap:12px;border-radius:16px;padding:10px 16px;margin:12px 0;font-size:20px;background:#E6F7EA;color:#14532D}.vw-result.bad{background:#FDEEEE;color:#7F1D1D}.vw-result i{width:34px;height:34px;border-radius:50%;background:#22C55E;color:#fff;font-style:normal;display:grid;place-items:center;flex:none}.vw-result.bad i{background:#EF4444}.vw-result b{font-family:var(--font-chinese,inherit);font-size:28px}.vw-result em{font-style:normal;font-weight:700;color:#5B21B6}
  .vw-press{display:flex;align-items:center;gap:14px;color:#6B5B8E;margin:12px 0}.vw-press i{flex:1;height:1px;background:#E5DEF7}
  .vw-opts{display:flex;gap:18px;flex-wrap:wrap;justify-content:center;margin:10px 0 6px}.vw-opt{position:relative;min-width:150px;height:100px;padding:0 20px;border-radius:20px;border:3px solid #EADCFB;background:#FFF8F2;font-family:var(--font-chinese,inherit);font-size:48px;font-weight:800;color:#2D1B4E;cursor:pointer}
  .vw-opt:hover:not(:disabled){border-color:#A78BFA}.vw-opt.ok{border-color:#22C55E;background:#F0FDF4}.vw-opt.bad{border-color:#EF4444;background:#FEF2F2}.vw-badge{position:absolute;right:-10px;top:-12px;width:34px;height:34px;border-radius:50%;background:#22C55E;color:#fff;font-style:normal;font-size:19px;display:grid;place-items:center}.vw-badge.x{background:#EF4444}
  .vw-pyok{text-align:center;font-size:26px;font-weight:800;color:#15803D;background:#F0FDF4;border-radius:14px;padding:6px;margin:4px 0}
  .vw-hand{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin:8px 0}.vw-hc{position:relative;border:2px solid #C4B5FD;border-radius:16px;background:linear-gradient(#EDE9FE 1px,transparent 1px) center/50% 50%,linear-gradient(90deg,#EDE9FE 1px,transparent 1px) center/50% 50%,#fff;touch-action:none}.vw-hc.active{border-color:#7C3AED;box-shadow:0 0 0 4px rgba(124,58,237,.18)}.vw-hc.done{border-color:#22C55E}.vw-hc.show{border-color:#EF4444}
  .vw-hans{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--font-chinese,inherit);font-size:104px;font-weight:700;color:#2D1B4E}.vw-hrow{text-align:center;margin-bottom:6px}.vw-warn{color:#B45309;background:#FFFBEB;border-radius:12px;padding:10px 14px}
  .vw-ghost{border:2px solid #DDD0FA;background:#fff;color:#5B21B6;border-radius:999px;padding:8px 18px;font-weight:700;cursor:pointer}
  .vw-tips{display:flex;align-items:center;gap:16px;flex-wrap:wrap;background:linear-gradient(110deg,#F3E8FF,#FBF5FF);border-radius:18px;padding:12px 16px;margin:12px 0}.vw-tipsh{font-weight:800;color:#5B21B6;font-size:17px}.vw-tipl{display:flex;gap:18px;flex-wrap:wrap;flex:1}.vw-tipl>div{display:flex;align-items:center;gap:8px}.vw-tipl i{width:28px;height:28px;border-radius:50%;background:#7C3AED;color:#fff;display:grid;place-items:center;font-style:normal;font-weight:800;flex:none}.vw-tipl span{display:flex;flex-direction:column;line-height:1.25}.vw-tipl small{color:#6B5B8E}
  .vw-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between}.vw-check,.vw-next{height:60px;border:0;border-radius:999px;padding:0 34px;font-size:21px;font-weight:800;color:#fff;background:linear-gradient(135deg,#7C3AED,#9F67FF);box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer;flex:1;min-width:210px}
  .vw-check:disabled{background:linear-gradient(135deg,#C4B5FD,#DDD0FA);box-shadow:none;cursor:default}.vw-next{background:linear-gradient(135deg,#16A34A,#22C55E);box-shadow:0 8px 20px rgba(34,197,94,.3)}.vw-skip{border:0;background:none;color:#7C3AED;text-decoration:underline;font-weight:700;cursor:pointer;padding:8px}
  .vw-ph{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}.vw-ph b{color:#3B1C7A;font-size:17px}.vw-pill{background:#EDE9FE;color:#5B21B6;border-radius:999px;padding:6px 18px;font-weight:800;font-size:20px}
  .vw-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.vw-chip{width:38px;height:38px;border-radius:12px;border:2px solid #E5DEF7;background:#FAF8FF;display:grid;place-items:center;font-weight:800;color:#8B7BAE}.vw-chip.cur{background:#7C3AED;border-color:#7C3AED;color:#fff;box-shadow:0 4px 10px rgba(124,58,237,.35)}.vw-chip.ok{background:#E6F7EA;border-color:#22C55E;color:#15803D}.vw-chip.bad{background:#FEEEEE;border-color:#EF4444;color:#B91C1C}
  .vw-say{display:flex;align-items:center;gap:10px}.vw-bubble{flex:1;background:#fff;border:2px solid #E5DEF7;border-radius:18px;padding:10px 14px;font-weight:800;color:#3B1C7A;font-size:16px;line-height:1.45}
  .vw-guide{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:8px}.vw-guide li{display:flex;align-items:center;gap:10px;background:#FAF5FF;border-radius:14px;padding:8px 10px}.vw-guide li i{counter-increment:g;width:30px;height:30px;border-radius:50%;background:#7C3AED;color:#fff;display:grid;place-items:center;font-style:normal;font-weight:800;flex:none}.vw-guide{counter-reset:g}.vw-guide li i::before{content:counter(g)}.vw-guide span{display:flex;flex-direction:column;line-height:1.3}.vw-guide small{color:#6B5B8E}
  .vw-lock{display:flex;align-items:center;gap:12px;background:#FAF5FF;border-radius:16px;padding:12px;color:#4C3A75}.vw-padlock{font-size:34px}
  .vw-exp{border-radius:16px;padding:10px 12px}.vw-exp.ok{background:#F0FDF4}.vw-exp.bad{background:#FEF2F2}.vw-expt{font-weight:800;margin-bottom:6px}.vw-expw{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.vw-expw b{font-family:var(--font-chinese,inherit);font-size:40px;color:#2D1B4E}.vw-expw span{font-size:22px;font-weight:700;color:#5B21B6}.vw-expm{font-size:18px;margin:2px 0 8px}
  @media(max-width:700px){.vw-banner{padding:10px 14px 12px}.vw-bm{display:none}.vw-mean{font-size:48px}.vw-input{font-size:32px}.vw-seg button{font-size:15px}}`;
  if (!document.getElementById('vw-style')) { const st = document.createElement('style'); st.id = 'vw-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
