/* tb-compex.js — Textbook part "Comprehensive Exercises 综合练习" (HSK 3.0 Course 1, lessons 3-15).
 * Route: #/lesson/<id>/textbook/compex. Data: App.compExData (tb-compex-data.js), pictures /assets/lessons/<id>/ce/pK.jpg.
 *   Part 1 选词填空  choose the words to fill the blanks (graded, answers from the book's exercise)
 *   Part 2 描述图片  describe the pictures with the sentence frames (open answer: type yours, then see a suggested one) */
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.lh || !App.tb) return;
  const H = App.lh, tb = App.tb;
  const { esc, L, T, IC } = H;
  const LET = ['A', 'B', 'C', 'D', 'E'];
  const parts = (t) => String(t).split('\n').map((ln) => ln.split('__'));

  async function render(container, id) {
    let c; try { c = await tb.ctx(id); } catch (e) { c = null; }
    const D = App.compExData && App.compExData[id];
    if (!c || !D) { container.innerHTML = `<div class="app-card">${esc(L('This lesson has no Comprehensive Exercises.', 'Bài này chưa có phần Bài tập tổng hợp.'))} <a href="#/lesson/${id}/textbook">${esc(L('Back', 'Quay lại'))}</a></div>`; return; }
    const st = { pick: {}, checked: false, typed: {}, shown: {} };
    const blanks = []; D.items.forEach((it, i) => { let n = 0; parts(it.t).forEach((ln) => { for (let k = 1; k < ln.length; k++) blanks.push(`${i}.${n++}`); }); });
    const key = (i, n) => `${i}.${n}`;
    const right = (i, n) => D.items[i].ans[n];

    const sentence = (it, i, check) => { let n = 0; return parts(it.t).map((ln) => ln.map((seg, k) => {
      if (k === ln.length - 1) return `<span class="zh">${esc(seg)}</span>`;
      const kk = key(i, n), v = st.pick[kk] || '', ok = check && v === right(i, n); const cls = check ? (ok ? 'ok' : 'bad') : '';
      const sel = `<select class="ce-sel ${cls}" data-k="${kk}" ${check ? 'disabled' : ''}><option value="">—</option>${D.words.map((w, j) => `<option value="${LET[j]}" ${v === LET[j] ? 'selected' : ''}>${LET[j]} ${esc(w)}</option>`).join('')}</select>`;
      const fix = check && !ok ? `<em class="ce-fix zh">${esc(D.words[LET.indexOf(right(i, n))])}</em>` : '';
      n++; return `<span class="zh">${esc(seg)}</span>${sel}${fix}`;
    }).join('')).join('<br>'); };

    const picCard = (p, k) => {
      const shown = !!st.shown[k]; let n = 0;
      const line = parts(p.t).map((ln) => ln.map((seg, j) => {
        if (j === ln.length - 1) return `<span class="zh">${esc(seg)}</span>`;
        const nn = n++, v = (st.typed[k] || [])[nn] || '';
        return `<span class="zh">${esc(seg)}</span>${shown ? `<b class="ce-ans zh">${esc(v || '…')}</b>` : `<input class="ce-in zh" data-pk="${k}" data-n="${nn}" value="${esc(v)}" size="6" autocomplete="off" aria-label="blank">`}`;
      }).join('')).join('<br>');
      const full = () => { let m = 0; return parts(p.t).map((ln) => ln.map((seg, j) => (j === ln.length - 1 ? seg : seg + (p.sug[m++] || ''))).join('')).join(''); };
      const sug = shown ? `<div class="ce-sug">💡 ${esc(L('Suggested answer', 'Gợi ý đáp án'))}: <b class="zh">${esc(full())}</b> ${tb.audioBtn(full())}</div>` : '';
      return `<figure class="ce-pic"><img src="/assets/lessons/${id}/ce/p${k + 1}.jpg" alt="" loading="lazy"><figcaption><div class="ce-line">${line}</div>
        ${shown ? sug : `<button class="lh-btn ghost ce-show" data-show="${k}">${esc(L('Show suggestion', 'Xem gợi ý'))}</button>`}</figcaption></figure>`;
    };

    const score = () => blanks.filter((b) => { const [i, n] = b.split('.').map(Number); return st.pick[b] === right(i, n); }).length;
    const draw = () => {
      const done = st.checked, sc = done ? score() : 0, all = blanks.length;
      container.innerHTML = `<div class="lh-page">${tb.crumb(c, 'compex')}
        ${tb.banner(`Comprehensive Exercises <span class="zh">· 综合练习</span>`, T('Use what you learned in this lesson', '用本课所学完成练习', 'Vận dụng những gì đã học'), '', 'practice')}
        <section class="tb-card ce-card"><div class="tb-card-h"><span class="tb-ic">✏️</span><b>${esc(L('Choose the proper words to fill in the blanks', 'Chọn từ thích hợp điền vào chỗ trống'))} <span class="zh">选词填空</span></b></div>
          <div class="ce-bank">${D.words.map((w, j) => `<span><i>${LET[j]}</i><b class="zh">${esc(w)}</b></span>`).join('')}</div>
          <ol class="ce-list">${D.items.map((it, i) => `<li>${sentence(it, i, done)}</li>`).join('')}</ol>
          <div class="tb-ctrl">${done ? `<span class="ce-score ${sc === all ? 'ok' : ''}">${sc === all ? '🎉 ' : ''}${sc} / ${all} ${esc(L('correct', 'đúng'))} <span class="zh">答对</span></span>${st.xp ? `<span class="ce-score ok">⚡ +${st.xp} XP</span>` : ''}<button class="lh-btn ghost" data-act="retry">⟳ ${esc(L('Try again', 'Làm lại'))}</button>` : `<button class="lh-btn solid" data-act="check" ${Object.keys(st.pick).filter((k) => st.pick[k]).length < all ? 'disabled' : ''}>${esc(L('Check', 'Kiểm tra'))} <span class="zh">检查</span></button>`}</div></section>
        <section class="tb-card ce-card"><div class="tb-card-h"><span class="tb-ic">🖼️</span><b>${esc(L('Describe the pictures using the newly-learned words and language points', 'Miêu tả tranh bằng từ ngữ và điểm ngữ pháp mới học'))} <span class="zh">描述图片</span></b></div>
          <p class="tb-note">${esc(L('Fill the blanks with your own words, then open the suggestion. The book gives no key for this part, so the suggestion is only one possible answer.', 'Tự điền vào chỗ trống, rồi xem gợi ý. Sách không có đáp án cho phần này nên gợi ý chỉ là một cách trả lời.'))}</p>
          <div class="ce-pics">${D.pics.map((p, k) => picCard(p, k)).join('')}</div></section>
        ${tb.navBar(c, 'compex', { nextMark: ['ce', 1] })}</div>`;
      container.querySelectorAll('.ce-sel').forEach((s) => (s.onchange = () => { st.pick[s.dataset.k] = s.value; const b = container.querySelector('[data-act="check"]'); if (b) b.disabled = Object.keys(st.pick).filter((x) => st.pick[x]).length < all; }));
      container.querySelectorAll('.ce-in').forEach((el) => (el.oninput = () => { const k = el.dataset.pk; (st.typed[k] = st.typed[k] || [])[+el.dataset.n] = el.value; }));
      container.querySelectorAll('[data-show]').forEach((b) => (b.onclick = () => { st.shown[+b.dataset.show] = true; draw(); }));
      const chk = container.querySelector('[data-act="check"]'); if (chk) chk.onclick = () => {
        st.checked = true; if (score() === all) tb.mark('ce', id, 1);
        // the graded blanks are one practice session: XP is paid with the last one (see App.tbSend in tb-quiz.js)
        if (App.tbSend) { const words = (j) => D.words[LET.indexOf(j)] || j; st.xp = null; App.tbSend(id, 'tbc', blanks.map((b) => { const [i, n] = b.split('.').map(Number); const v = st.pick[b] || ''; return { key: b, ok: v === right(i, n), prompt: String(D.items[i].t).replace(/\n/g, ' ').slice(0, 200), correct: words(right(i, n)), user: v ? words(v) : '', options: D.words }; })).then((xp) => { st.xp = xp; draw(); }); }
        draw(); };
      const rt = container.querySelector('[data-act="retry"]'); if (rt) rt.onclick = () => { st.pick = {}; st.checked = false; draw(); };
    };
    draw();
  }
  App.tbPart2 = Object.assign(App.tbPart2 || {}, { compex: render });
})();
