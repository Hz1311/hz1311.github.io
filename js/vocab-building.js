/* vocab-building.js — Practice › Vocabulary › "Sentence Building · 组句练习".
 * The learner sees the meaning (English or Vietnamese) of a textbook sentence that contains a word of the lesson and arranges the
 * word tiles into the sentence (tap a tile, or drag it). Word bank = the sentence's tiles + 1-2 extra words that do not belong.
 * Buttons: Reset · Shuffle · Hint (puts the next correct tile in place) · Check Answer. Same rules as the other modes (hearts, XP, record).
 * Questions are built in vocab-practice-gen.js (build('build')); this file is only the screen, plugged in through App.vocabPractice.api / App.vpBuild. */
(function () {
  'use strict';
  const App = window.App;
  const AP = App && App.vocabPractice && App.vocabPractice.api;
  if (!App || !AP) return;
  const { V, esc } = AP; const PX = window.PracticeXP;
  const PUNCT = /^[，。？！、；：“”‘’（）…—,.?!;:"'()]$/;
  const isVI = () => App.lang === 'VI';

  const st = () => V.wr || (V.wr = fresh());
  function fresh() { return { placed: [], order: null, hints: 0 }; }
  const init = () => { V.wr = fresh(); };
  const order = (q) => { const W = st(); if (!W.order || W.order.length !== q.bank.length) W.order = q.bank.map((_, i) => i); return W.order; };

  // ---------- actions ----------
  const place = (q, bi, pos) => {
    const W = st(); if (V.locked) return; const at = W.placed.indexOf(bi);
    if (at >= 0) { W.placed.splice(at, 1); if (pos != null && pos > at) pos -= 1; }
    if (W.placed.length >= q.parts.length) { AP.paint(); return; }
    W.placed.splice(pos == null ? W.placed.length : Math.min(pos, W.placed.length), 0, bi); AP.paint();
    if (at < 0 && !PUNCT.test(q.bank[bi])) AP.say(q.bank[bi]); // the chosen word is read aloud
  };
  function check() {
    const q = V.qs[V.i]; const W = st(); if (V.locked || W.placed.length < q.parts.length) return;
    const built = W.placed.map((bi) => q.bank[bi]); const ok = built.join('') === q.parts.join('');
    V.locked = true; V.ok = ok; V.picked = null;
    if (ok) V.xp = PX.add(V.xp, true, V); else AP.loseHeart();
    AP.record(q, q.word, ok, built.join(''), q.parts.join(''));
    AP.sfx(ok);
    if (ok) setTimeout(() => { if (V.view === 'quiz' && V.qs[V.i] === q) AP.say(q.say); }, 500);
    AP.paint();
  }
  function hint(q) {
    const W = st(); if (V.locked) return;
    let k = 0; while (k < W.placed.length && q.bank[W.placed[k]] === q.parts[k]) k++;
    W.placed.length = k; if (k >= q.parts.length) { AP.paint(); return; }
    const bi = q.bank.findIndex((w, i) => w === q.parts[k] && !W.placed.includes(i)); if (bi < 0) return;
    W.placed.push(bi); W.hints += 1; AP.paint();
  }
  function click(a, el) {
    const q = V.qs[V.i]; const W = st();
    switch (a) {
      case 'bbank': place(q, Number(el.dataset.k)); break;
      case 'bslot': if (!V.locked) { W.placed.splice(Number(el.dataset.pos), 1); AP.paint(); } break;
      case 'breset': if (!V.locked) { W.placed = []; AP.paint(); } break;
      case 'bshuffle': if (!V.locked) { W.order = AP.shuffle ? AP.shuffle(q.bank.map((_, i) => i)) : q.bank.map((_, i) => i).sort(() => Math.random() - 0.5); AP.paint(); } break;
      case 'bhint': hint(q); break;
      case 'bcheck': check(); break;
      default: break;
    }
  }
  // drag & drop (bound once per host)
  let drag = null;
  function bind(host) {
    if (!host || host._vpb) return; host._vpb = true;
    host.addEventListener('dragstart', (e) => {
      const t = e.target.closest && e.target.closest('[data-vp="bbank"],[data-vp="bslot"]'); if (!t) return;
      drag = t.dataset.vp === 'bbank' ? { k: Number(t.dataset.k) } : { k: (st().placed || [])[Number(t.dataset.pos)] };
      if (e.dataTransfer) { e.dataTransfer.setData('text/plain', 'w'); e.dataTransfer.effectAllowed = 'move'; }
    });
    host.addEventListener('dragover', (e) => { if (drag && e.target.closest && e.target.closest('[data-vb="area"]')) e.preventDefault(); });
    host.addEventListener('drop', (e) => {
      if (!drag || !(e.target.closest && e.target.closest('[data-vb="area"]'))) return; e.preventDefault();
      const over = e.target.closest('[data-vp="bslot"]'); const d = drag; drag = null; const q = V.qs[V.i];
      if (d.k != null && q && q.mode === 'build') place(q, d.k, over ? Number(over.dataset.pos) : null);
    });
    host.addEventListener('dragend', () => { drag = null; });
  }

  // ---------- screen ----------
  const mas = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block">`;
  function chips() {
    return V.qs.map((_, j) => {
      let cls = ''; let mark = j + 1;
      if (j === V.i) { cls = V.locked ? (V.ok ? 'ok' : 'bad') : 'cur'; if (V.locked) mark = V.ok ? '✓' : '✕'; } else { const s = V.st[j]; if (s && s.locked) { cls = s.ok ? 'ok' : 'bad'; mark = s.ok ? '✓' : '✕'; } }
      return `<span class="vb-chip ${cls}">${mark}</span>`;
    }).join('');
  }
  function quiz() {
    const q = V.qs[V.i]; const W = st(); const done = V.locked; const py = AP.pyOn('build'); const last = AP.isEnd();
    const L = V.ctx.lessons.find((l) => l.id === V.lessonId) || {};
    const lno = `${/^found/i.test(String(L.id)) ? 'Foundation' : 'Lesson'} ${String(L.no == null ? '' : L.no).padStart(2, '0')}`;
    const n = V.qs.length; const doneN = V.i + (done ? 1 : 0); const pct = Math.round(doneN / n * 100); const pad = (x) => String(x).padStart(2, '0');
    const tile = (w, cls, attrs) => `<div class="vb-t ${cls}" ${attrs}><b class="zh">${esc(w)}</b>${py && q.tp[w] ? `<small>${esc(q.tp[w])}</small>` : ''}</div>`;
    const slots = q.parts.map((_, pos) => {
      const bi = W.placed[pos];
      if (bi == null) return '<div class="vb-slot"></div>';
      const w = q.bank[bi]; const cls = done ? (w === q.parts[pos] ? 'ok' : 'bad') : 'on';
      return tile(w, cls, `${done ? '' : 'draggable="true"'} data-vp="bslot" data-pos="${pos}"`);
    }).join('');
    const ord = order(q);
    const bank = ord.map((bi) => { const used = W.placed.includes(bi); return tile(q.bank[bi], used ? 'used' : '', used || done ? '' : `draggable="true" data-vp="bbank" data-k="${bi}"`); }).join('');
    const meaningLbl = isVI() ? 'NGHĨA · 越文提示' : 'MEANING · 英文提示';
    const full = W.placed.length >= q.parts.length;
    const fb = done ? `<div class="vb-fb ${V.ok ? 'ok' : 'bad'}">${V.ok ? '<img class="gp-fm" src="/assets/practice/f-fbmas.png" alt="" style="height:70px">' : mas('wrong', 70)}
        <div><b><i class="vp-fbi">${V.ok ? '✓' : '✕'}</i> ${V.ok ? 'Correct! 回答正确' : 'Not quite. 再接再厉'}</b><div class="vb-ans zh">${esc(q.ex.zh)}</div>${py && q.ex.py ? `<small>${esc(q.ex.py)}</small>` : ''}
        <button type="button" class="vw-ghost vb-say" data-vp="say" data-t="${esc(q.ex.zh)}">🔊 Listen 听一听</button></div></div>
      <div class="vp-ffoot"><span></span><button type="button" class="vp-next wide" data-vp="next">${last ? 'See results' : 'Next question'} →</button></div>` : '';
    return `<div class="vp vb"><div class="vp-crumb">🏠 › <b>${esc(String(L.level || '').toUpperCase())}</b> / ${esc(lno)} / <a data-vp="hub">Vocabulary</a> / Sentence Building</div>
      <div class="vp-head q"><h1 class="vp-ptitle">Sentence Building · 组句练习</h1><p>Arrange the words to make a meaningful sentence · 将词语排列成通顺的句子</p></div>
      <div class="vp-bar3"><span class="vp-bq3">Question <b>${pad(V.i + 1)}</b> / ${n}</span><div class="vp-prog"><i style="width:${pct}%"></i></div><b class="vp-pct">${pct}%</b>
        <span class="vp-sep"></span>${AP.hearts()}<span class="vp-sep"></span><span class="vp-xp">⭐ +${V.xp} XP</span>${AP.pyBox('build', 'bar')}<button type="button" class="vp-exit sm" data-vp="sfx" title="Sound effects" aria-label="Sound effects">${AP.sfxOn() ? '🔔' : '🔕'}</button><button type="button" class="vp-exit" data-vp="exit">⎘ Save &amp; Exit 保存退出</button></div>
      <div class="vp-grid q"><div>
        <div class="vb-card vb-mean"><span class="vb-pill">${meaningLbl}</span><div class="vb-tr">${esc(q.ex.tr || q.word.m)}</div><div class="vb-mas">${mas('practice', 110)}</div></div>
        <div class="vb-card"><div class="vb-h"><b>✏ Your Sentence · 你的句子</b><small>Drag or tap to arrange · 拖动或点击排序</small></div>
          <div class="vb-area ${done ? (V.ok ? 'ok' : 'bad') : ''}" data-vb="area">${slots}</div></div>
        <div class="vb-card"><div class="vb-h"><b>▤ Word Bank · 词语卡片</b></div><div class="vb-bank">${bank}</div></div>
        <div class="vb-btns"><button type="button" class="vb-b" data-vp="breset" ${done || !W.placed.length ? 'disabled' : ''}>↺ Reset 重置</button><button type="button" class="vb-b" data-vp="bshuffle" ${done ? 'disabled' : ''}>⇄ Shuffle 打乱</button>
          <button type="button" class="vb-b" data-vp="bhint" ${done ? 'disabled' : ''}>💡 Hint 提示</button><button type="button" class="vb-b main" data-vp="bcheck" ${done || !full ? 'disabled' : ''}>✔ Check Answer 检查答案</button></div>
        <div class="vb-foot">⌨ Click a placed tile to return it · 点击已放置词语可撤回</div>${fb}
        <div class="vp-navrow"><button type="button" class="vp-prevbtn" data-vp="prev" ${V.i === 0 ? 'disabled' : ''}>‹ Previous 上一题</button></div>
      </div><aside class="vp-side">
        <div class="vp-card"><h3>📊 Learning Progress 学习进度</h3><div class="vp-row c"><div class="vp-ring big" style="background:conic-gradient(#7C3AED ${Math.round(doneN / n * 360)}deg,#EDE9FE 0)"><span><b>${doneN} / ${n}</b>completed</span></div></div><div class="vb-chips">${chips()}</div></div>
        <div class="vp-card"><h3>💡 Word tip · 词语提示</h3><div class="vb-tip"><b class="zh">${esc(q.word.h)}</b> <span>${esc(q.word.p)}</span><div>${esc(q.word.m)}</div></div>
          <div class="vb-order">${q.parts.filter((p) => !PUNCT.test(p)).map((p) => `<span class="zh">${done ? esc(p) : '＿'}</span>`).join('<i>+</i>')}</div>
          <small class="vp-src">Sentence from Lesson ${esc(String(q.ex.no == null ? '' : q.ex.no))} of the textbook · 句子来自课本</small></div>
      </aside></div></div>`;
  }

  const CSS = `
  .vb-card{background:#fff;border-radius:20px;padding:14px 18px;margin-bottom:12px;box-shadow:0 4px 16px rgba(124,58,237,.1)}
  .vb-mean{position:relative;min-height:120px;background:linear-gradient(120deg,#FFF1E6,#FCE7F3 70%,#fff)}.vb-pill{display:inline-block;background:#fff;border-radius:999px;padding:4px 14px;font-size:13px;font-weight:700;color:#5B21B6;box-shadow:0 2px 8px rgba(124,58,237,.15)}
  .vb-tr{font-size:26px;font-weight:800;color:#3B1F6B;margin:12px 130px 4px 8px;line-height:1.3}.vb-mas{position:absolute;right:14px;bottom:0}
  .vb-h{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;color:#5B21B6}.vb-h small{color:#6B5B8E}
  .vb-area,.vb-bank{display:flex;flex-wrap:wrap;gap:10px;min-height:84px;align-items:center;padding:10px;border-radius:16px;background:#FBF8FF}
  .vb-area{border:2px dashed #DDD0F7}.vb-area.ok{border-color:#22C55E;background:#F0FDF4}.vb-area.bad{border-color:#F43F5E;background:#FFF1F2}
  .vb-slot{width:84px;height:70px;border:2px dashed #B79CEB;border-radius:14px;background:#fff}
  .vb-t{min-width:64px;padding:8px 14px;border-radius:14px;text-align:center;cursor:pointer;user-select:none;border:2px solid #D8C8F8;background:#F3EBFF;color:#2D1B4E;box-shadow:0 3px 0 #D8C8F8}
  .vb-t b{display:block;font-size:26px;font-weight:700;line-height:1.2}.vb-t small{display:block;font-size:12px;color:#6B5B8E}
  .vb-t.on{background:linear-gradient(180deg,#8B5CF6,#6D28D9);border-color:#6D28D9;color:#fff;box-shadow:0 3px 0 #4C1D95}.vb-t.on small{color:#EDE9FE}
  .vb-t.ok{background:#22C55E;border-color:#16A34A;color:#fff;box-shadow:0 3px 0 #15803D;cursor:default}.vb-t.bad{background:#F43F5E;border-color:#E11D48;color:#fff;box-shadow:0 3px 0 #BE123C;cursor:default}.vb-t.ok small,.vb-t.bad small{color:#fff}
  .vb-t.used{opacity:.35;cursor:default;box-shadow:none}
  .vb-btns{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0}.vb-b{border:2px solid #E4D9FA;background:#fff;color:#4C1D95;border-radius:999px;padding:10px 20px;font-weight:700;font-size:15px;cursor:pointer}.vb-b:disabled{opacity:.45;cursor:default}
  .vb-b.main{flex:1;min-width:200px;background:linear-gradient(90deg,#7C3AED,#A855F7);color:#fff;border-color:transparent}
  .vb-foot{text-align:center;color:#6B5B8E;font-size:13px;margin:6px 0}
  .vb-fb{display:flex;gap:14px;align-items:center;border-radius:18px;padding:12px 16px;margin:8px 0}.vb-fb.ok{background:#F0FDF4}.vb-fb.bad{background:#FFF1F2}.vb-ans{font-size:26px;font-weight:700;margin:4px 0}.vb-say{margin-top:6px}
  .vb-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}.vb-chip{width:28px;height:28px;border-radius:50%;background:#F3EEFB;color:#6B5B8E;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
  .vb-chip.cur{background:#7C3AED;color:#fff}.vb-chip.ok{background:#DCFCE7;color:#15803D}.vb-chip.bad{background:#FFE4E6;color:#BE123C}
  .vb-tip{font-size:16px}.vb-tip b{font-size:30px}.vb-order{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0;background:#F3EBFF;border-radius:12px;padding:8px 12px;font-size:20px;color:#4C1D95}.vb-order i{font-style:normal;color:#A78BFA}
  @media(max-width:600px){.vb-tr{margin-right:8px;font-size:21px}.vb-mas{display:none}.vb-t b{font-size:22px}.vb-slot{width:64px}}`;
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

  App.vpBuild = { init, quiz, click, bind };
})();
