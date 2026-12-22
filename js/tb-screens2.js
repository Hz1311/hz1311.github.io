/* tb-screens2.js — Textbook detail screens, part 2: Classroom Activity, Xiaoyu's Bonus Content, Summary.
 * Data: lesson dialogues (roleplay), App.bonusNotesData + /video/hsk3cN/bonus/<n>, progress kept in localStorage (see lesson-hub.js). */
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.lh || !App.tb) return;
  const H = App.lh, tb = App.tb;
  const { esc, L, T, pad2, IC, TB } = H;
  const fail = (container) => { container.innerHTML = `<div class="app-card">${esc(L('Lesson not found.', 'Không tìm thấy bài học.'))} <a href="#/curriculum">${esc(L('Back', 'Quay lại'))}</a></div>`; };
  const nameOf = (s) => String(s || '').split(' (')[0];
  const COLORS = ['#8B5CF6', '#F43F5E'];
  const stopOnLeave = (fn) => window.addEventListener('hashchange', fn, { once: true });

  // ---------------------------------------------------------------- Classroom Activity
  async function renderActivity(container, id) {
    let c; try { c = await tb.ctx(id); } catch (e) { return fail(container); }
    const convs = c.lesson.conversationsList || [];
    if (!convs.length) { container.innerHTML = `<div class="app-card">${esc(L('No dialogue in this lesson.', 'Bài này chưa có hội thoại.'))}</div>`; return; }
    const st = { t: 0, role: 0, hide: false, steps: { 1: false, 2: false, 3: false }, shown: {} };
    let au = null;
    const draw = () => {
      const conv = convs[st.t], lines = conv.lines || [], names = [];
      lines.forEach((l) => { const nm = nameOf(l.speaker); if (!names.includes(nm)) names.push(nm); });
      const roleOf = (l) => names.indexOf(nameOf(l.speaker)) % 2;
      const tabs = convs.map((_, i) => `<button class="tb-tab ${i === st.t ? 'on' : ''}" data-t="${i}">💬 ${esc(L('Roleplay', 'Đóng vai'))} ${i + 1} <span class="zh">对话${'一二三四五六七八九'[i] || i + 1}</span></button>`).join('<b></b>');
      const img = conv.image ? `/assets/${conv.image}` : `/assets/lessons/${id}/dialogue-${st.t + 1}.jpg`;
      const bub = lines.map((l, k) => {
        const r = roleOf(l), mine = st.hide && r === st.role, key = st.t + ':' + k, masked = st.hide && !st.shown[key]; // roleplay: only the pinyin is hidden, the Chinese stays readable
        return `<div class="tb-rp ${r ? 'b' : 'a'} ${mine ? 'mine' : ''}"><i style="background:${COLORS[r]}">${r ? 'B' : 'A'}</i>
          <div class="tb-bub" ${st.hide ? `data-show="${key}"` : ''}><div class="tb-bub-z"><span class="zh">${r ? 'B' : 'A'}：${esc(l.hanzi)}</span>${tb.audioBtn(l.hanzi)}</div><div class="tb-py ${masked ? 'mask' : ''}">${esc(l.pinyin || '')}</div>${masked && mine ? `<small class="tb-hint">${esc(L('Your line — read the Chinese aloud, tap to see the pinyin', 'Lời của bạn — đọc to chữ Hán, chạm để xem pinyin'))}</small>` : ''}</div></div>`;
      }).join('');
      const stepRows = [[1, 'Listen', '听示范', 'Nghe mẫu'], [2, 'Practice', '开口练习', 'Luyện nói'], [3, 'Switch Roles', '交换角色', 'Đổi vai']]
        .map((s) => `<div class="tb-step ${st.steps[s[0]] ? 'ok' : ''}"><b>${s[0]}</b><span>${esc(L(s[1], s[3]))} <span class="zh">${s[2]}</span></span><i>${st.steps[s[0]] ? '✔' : ''}</i></div>`).join('');
      const doneN = Object.values(st.steps).filter(Boolean).length;
      container.innerHTML = `<div class="lh-page">${tb.crumb(c, 'activity')}
        ${tb.banner(`Classroom Activity <span class="zh">· 课堂活动</span>`, T('Speak Chinese together', '一起开口说中文', 'Cùng nói tiếng Trung'), `<span>${esc(L('Activity', 'Hoạt động'))} ${st.t + 1} ${esc(L('of', 'trên'))} ${convs.length}</span>${H.dots(convs.map((_, i) => (i < st.t ? 'done' : 'todo')))}`, 'hello')}
        <div class="tb-tabs">${tabs}</div>
        <div class="tb-two tb-act">
          <section class="tb-card tb-actmain"><div class="tb-actimg"><img src="${img}" alt="" onerror="this.style.display='none'"></div>
            <div class="tb-actc"><div class="tb-card-h"><span class="tb-ic">💬</span><b>${T('Practice with a partner', '两人一组练习对话', 'Luyện cùng bạn')}</b></div>
              <p class="tb-note">${esc(L('Take turns reading the lines of the dialogue.', 'Luân phiên đọc các câu trong hội thoại.'))}${tb.shortCtx(conv) ? ' · ' + esc(tb.shortCtx(conv)) : ''}</p>
              <div class="tb-rps">${bub}</div>
              <div class="tb-ctrl"><button class="lh-btn ${st.role === 0 ? 'solid' : 'ghost'}" data-role="0">${st.role === 0 ? '✔ ' : ''}${esc(L('Role A', 'Vai A'))} <span class="zh">角色A</span></button><button class="lh-btn ${st.role === 1 ? 'solid' : 'ghost'}" data-role="1">${st.role === 1 ? '✔ ' : ''}${esc(L('Role B', 'Vai B'))} <span class="zh">角色B</span></button></div>
              <div class="tb-ctrl"><button class="lh-btn solid" data-act="start">🎤 ${st.hide ? esc(L('Show all lines', 'Hiện tất cả')) : T('Start Roleplay', '开始角色扮演', 'Bắt đầu đóng vai')}</button><button class="lh-btn ghost" data-act="listen">🔊 ${T('Listen Example', '听示范', 'Nghe mẫu')}</button></div></div></section>
          <aside class="tb-side"><section class="tb-card"><div class="tb-card-h"><span class="tb-ic">📖</span><b>${T('Activity Guide', '活动指南', 'Hướng dẫn')}</b></div><div class="tb-steplist">${stepRows}</div></section>
            <div class="tb-mascot"><img src="/assets/mascot/practice.png" alt=""><span>${esc(L('Say it out loud!', 'Hãy nói thành tiếng!'))} <span class="zh">大声说出来！</span></span></div>
            <button class="lh-btn ghost wide" data-act="again">⟳ ${T('Try again', '再试一次', 'Làm lại')}</button></aside></div>
        ${tb.navBar(c, 'activity', { nextMark: ['act', 1] })}</div>`;
      const q = (s) => container.querySelector(s);
      container.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { if (au) au.pause(); st.t = +b.dataset.t; st.hide = false; st.shown = {}; draw(); }));
      container.querySelectorAll('[data-role]').forEach((b) => (b.onclick = () => { const r = +b.dataset.role; if (r !== st.role && st.steps[2]) st.steps[3] = true; st.role = r; st.shown = {}; fin(); draw(); }));
      q('[data-act="start"]').onclick = () => { st.hide = !st.hide; if (st.hide) st.steps[2] = true; st.shown = {}; fin(); draw(); };
      q('[data-act="again"]').onclick = () => { st.hide = false; st.shown = {}; st.steps = { 1: false, 2: false, 3: false }; draw(); };
      q('[data-act="listen"]').onclick = () => {
        st.steps[1] = true; fin();
        if (au) au.pause();
        if (conv.audioTrack) { au = new Audio(`${tb.audioBase(id)}/${conv.audioTrack}.mp3`); au.play().catch(() => tb.say(lines.map((l) => l.hanzi).join(' '))); } else tb.say(lines.map((l) => l.hanzi).join(' '));
        draw();
      };
      container.querySelectorAll('[data-show]').forEach((b) => (b.onclick = () => { st.shown[b.dataset.show] = true; draw(); }));
    };
    const fin = () => { if (st.steps[1] && st.steps[2] && st.steps[3]) H.add('act', id, 1); };
    stopOnLeave(() => { if (au) au.pause(); });
    draw();
  }

  // ---------------------------------------------------------------- Xiaoyu's Bonus Content
  async function renderBonus(container, id) {
    let c; try { c = await tb.ctx(id); } catch (e) { return fail(container); }
    const N = App.bonusNotesData && App.bonusNotesData[id];
    const BT = App.bonusTopics && App.bonusTopics.has(id) ? App.bonusTopics : null;
    if (!N && !BT) { location.replace(`#/lesson/${id}/textbook`); return; }
    if (BT) await BT.ready();
    const m = H.ID_RE.exec(id), src = N ? `/video/hsk3c${m[1]}/bonus/${N.video}` : '';
    const picks = {};
    const note = String(H.rd('note', id)[0] || '');
    const watched = () => H.rd('bonus', id).length > 0;
    const quiz = () => (N ? N.quiz : []).map((q, qi) => {
      const p = picks[qi], done = p != null;
      return `<div class="tb-qz"><b><span>${qi + 1}.</span> ${esc(q.q)}</b><div class="tb-qopts">${q.opts.map((o, k) => `<button class="tb-qo ${done ? (k === q.a ? 'ok' : k === p ? 'bad' : '') : ''}" data-qi="${qi}" data-k="${k}" ${done ? 'disabled' : ''}><i>${'ABCD'[k]}</i> ${esc(o)}</button>`).join('')}</div>${done ? `<div class="tb-why">${p === q.a ? '✓ ' : '✗ '}${esc(q.why)}</div>` : ''}</div>`;
    }).join('');
    container.innerHTML = `<div class="lh-page">${tb.crumb(c, 'bonus')}
      <section class="lh-banner tb-banner"><img class="lh-banner-m" src="/assets/mascot/like.png" alt=""><div class="lh-banner-c"><h1>Xiaoyu’s Bonus Content <span class="zh">· 小语的彩蛋</span></h1><p class="tb-sub">${T('Discover something extra', '解锁更多中文知识', 'Khám phá thêm kiến thức')}</p></div><div class="lh-banner-r"></div></section>
      ${N ? `      <div class="tb-two tb-bonus">
        <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">▶</span><b>${T('Bonus Video', '视频', 'Video bổ sung')} ${pad2(N.video)}</b><em class="tb-ctx" id="tb-watched">${watched() ? '✔ ' + esc(L('Watched', 'Đã xem')) + ' 已观看' : '○ ' + esc(L('Not watched', 'Chưa xem')) + ' 未观看'}</em></div>
          <h3 class="tb-vt">${esc(N.title)}</h3>
          <video id="tb-video" class="tb-video" controls preload="metadata" playsinline src="${src}"></video>
          <div class="tb-two2"><section class="tb-mini"><h4>🎯 ${T('What the video teaches', '视频知识', 'Video dạy gì')}</h4><ul class="tb-points">${N.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></section>
            <section class="tb-mini" id="tb-quiz"><h4>✅ ${T('Quick Check', '小测验', 'Kiểm tra nhanh')}</h4>${quiz()}</section></div></section>
        <aside class="tb-side"><section class="tb-card"><div class="tb-card-h"><span class="tb-ic">≡</span><b>${T('Key Words', '关键词', 'Từ khóa')}</b></div>
            <div class="tb-terms">${N.terms.map((t) => `<button class="tb-term" onclick="App.tb.say('${esc(t.zh).replace(/'/g, '&#39;')}')"><span class="tb-hz"><b class="zh">${esc(t.zh)}</b><i>${esc(t.py)}</i></span><span>${esc(t.en)}</span></button>`).join('')}</div></section>
          <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">✎</span><b>${T('Learning Notes', '学习笔记', 'Ghi chú')}</b></div>
            <textarea id="tb-note" class="tb-note-ta" placeholder="${esc(L('Write your notes here…', 'Viết ghi chú ở đây…'))} 在这里记录你的学习笔记…">${esc(note)}</textarea>
            <button class="lh-btn ghost wide" id="tb-save">💾 ${T('Save Note', '保存笔记', 'Lưu ghi chú')}</button><small id="tb-saved" class="tb-note"></small></section></aside></div>` : ''}
      <label class="tb-done" id="tb-done-l"><input type="checkbox" id="tb-done" ${watched() ? 'checked' : ''}> <span>${T('Mark this section as completed', '标记为已完成', 'Đánh dấu đã hoàn thành phần này')}</span></label>
      ${BT ? BT.html(id) : ''}
      ${tb.navBar(c, 'bonus')}</div>`;
    const v = container.querySelector('#tb-video');
    const setWatched = (on) => { const w = container.querySelector('#tb-watched'); if (w) w.textContent = on ? '✔ ' + L('Watched', 'Đã xem') + ' 已观看' : '○ ' + L('Not watched', 'Chưa xem') + ' 未观看'; const k = container.querySelector('#tb-done'); if (k) k.checked = on; };
    const mark = () => { H.add('bonus', id, 1); setWatched(true); };
    const doneBox = container.querySelector('#tb-done');
    if (doneBox) doneBox.onchange = () => { if (doneBox.checked) mark(); else { H.wr('bonus', id, []); setWatched(false); } };
    if (BT) BT.wire(container, id, mark);
    if (v) {
      v.addEventListener('ended', mark);
      v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime / v.duration > 0.8) mark(); });
    }
    if (N) container.querySelector('#tb-quiz').addEventListener('click', (e) => {
      const b = e.target.closest('[data-qi]'); if (!b) return;
      picks[+b.dataset.qi] = +b.dataset.k;
      container.querySelector('#tb-quiz').innerHTML = `<h4>✅ ${T('Quick Check', '小测验', 'Kiểm tra nhanh')}</h4>${quiz()}`;
    });
    if (N) container.querySelector('#tb-save').onclick = () => {
      H.wr('note', id, [container.querySelector('#tb-note').value.slice(0, 4000)]);
      container.querySelector('#tb-saved').textContent = L('Saved to your account.', 'Đã lưu vào tài khoản của bạn.');
    };
    stopOnLeave(() => { if (v) v.pause(); });
  }

  // ---------------------------------------------------------------- Summary
  async function renderSummary(container, id) {
    let c; try { c = await tb.ctx(id); } catch (e) { return fail(container); }
    const pr = H.progress(id, c.lesson), P = pr.p, F = pr.flags;
    H.add('sum', id, 1);
    const hasWb = !!(App.renderWorkbook && App.renderWorkbook(c.lesson));
    const convs = c.lesson.conversationsList || [], seen = new Set(H.rd('text', id));
    const vocab = (c.lesson.vocabList || []);
    const key = vocab.slice(0, 4).map((v) => `<div class="tb-learn"><span class="tb-hz"><b class="zh tb-lz">${esc(v.hanzi)}</b><i>${esc(v.pinyin)}</i></span><span>${esc(App.mean(v))}</span>${tb.audioBtn(v.hanzi)}</div>`).join('');
    const tx = convs.map((cv, i) => `<div class="tb-tx ${seen.has(i + 1) ? 'ok' : ''}"><span>${esc(L('Text', 'Bài khóa'))} ${i + 1}${cv.scenario ? ': <em>' + esc(cv.scenario) + '</em>' : ''}</span><i>${seen.has(i + 1) ? '✔' : ''}</i></div>`).join('');
    const rows = [
      ['📖', 'Texts', '课文', 'Bài khóa', `${pr.seen}/${P.texts}`, F.text, TB(id, 'text/' + ([...Array(P.texts)].map((_, i) => i + 1).find((n) => !seen.has(n)) || 1))],
      ['A', 'Vocabulary', '词汇', 'Từ vựng', `${pr.learned}/${P.vocab}`, F.vocab, TB(id, 'vocab')],
      ...(P.warm ? [['⚑', 'Warm-Up', '热身', 'Khởi động', F.warm ? L('Done', 'Xong') + ' 已完成' : L('Not yet', 'Chưa'), F.warm, TB(id, 'warmup')]] : []),
      ...(P.ce ? [['✏️', 'Comprehensive Exercises', '综合练习', 'Bài tập tổng hợp', F.ce ? L('Done', 'Xong') + ' 已完成' : L('Not yet', 'Chưa'), F.ce, TB(id, 'compex')]] : []),
      ['👥', 'Classroom Activity', '课堂活动', 'Hoạt động lớp học', F.act ? L('Done', 'Xong') + ' 已完成' : L('Not yet', 'Chưa'), F.act, TB(id, 'activity')],
      ...(P.bonus ? [['▶', 'Bonus Video', '拓展视频', 'Video bổ sung', F.bonus ? L('Watched', 'Đã xem') + ' 已观看' : L('Not yet', 'Chưa'), F.bonus, TB(id, 'bonus')]] : []),
    ].map((r) => `<a class="tb-pr ${r[5] ? 'ok' : ''}" href="${r[6]}" title="${esc(L('Open this part', 'Mở phần này'))}"><span class="tb-pri">${r[0]}</span><span>${esc(L(r[1], r[3]))} <span class="zh">${r[2]}</span></span><b>${esc(r[4])}</b><i>${r[5] ? '✔' : '›'}</i></a>`).join('');
    const master = pr.pct >= 100;
    const flagList = [F.text, F.vocab, F.act, ...(P.ce ? [F.ce] : []), ...(P.bonus ? [F.bonus] : []), ...(P.warm ? [F.warm] : [])];
    container.innerHTML = `<div class="lh-page">${tb.crumb(c, 'summary')}
      ${tb.banner(`${esc(L('Lesson Summary', 'Tổng kết bài học'))} <span class="zh">· 学习总结</span>`, `<span class="zh">${esc(c.lesson.titleZh)}</span> · ${esc(c.lesson.titleEn || '')}`, `<span>${esc(L('Textbook', 'Giáo trình'))} <b>${pr.pct}%</b> ${esc(L('complete', 'hoàn thành'))}</span><span class="lh-sep"></span>${H.dots(flagList.map((f) => (f ? 'done' : 'todo')))}`, master ? 'success' : 'cheer')}
      <div class="tb-two tb-sum">
        <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">🎓</span><b>${T('What You Learned', '本课收获', 'Bạn đã học')}</b></div>
          <div class="tb-sumgrid"><div>${key}</div><div class="tb-txs"><h4>📖 ${pr.seen} ${esc(L('Texts Completed', 'bài khóa đã xong'))} <span class="zh">已完成${pr.seen}篇课文</span></h4>${tx}</div></div></section>
        <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">▮</span><b>${T('Your Learning Progress', '学习进度', 'Tiến độ của bạn')}</b></div>
          <div class="tb-pct"><div class="lh-bar"><i style="width:${pr.pct}%"></i></div><b>${pr.pct}%</b></div>
          <div class="tb-prs">${rows}</div>
          <div class="tb-master ${master ? 'on' : ''}"><img src="/assets/mascot/${master ? 'success' : 'cheer'}.png" alt=""><span><b>${master ? 'Textbook Master' : esc(L('Keep going!', 'Cố lên!'))}</b><span class="zh">${master ? '课文学成' : '继续加油'}</span></span></div></section></div>
      <div class="tb-nav"><a class="lh-btn ghost" href="#/lesson/${id}/textbook">${IC.back} ${T('Back to Textbook', '返回教材', 'Về giáo trình')}</a>
        <button class="lh-btn ghost" id="tb-again">⟳ ${T('Practice Again', '再练一次', 'Học lại')}</button>
        <a class="lh-btn solid" href="${hasWb ? `#/lesson/${id}/workbook` : `#/lesson/${id}`}">${hasWb ? T('Continue to Workbook', '进入练习册', 'Sang sách bài tập') : T('Back to Lesson', '返回课程', 'Về bài học')} ${IC.arrow}</a></div></div>`;
    container.querySelector('#tb-again').onclick = () => {
      if (!confirm(L('Reset your Textbook progress for this lesson?', 'Đặt lại tiến độ giáo trình của bài này?'))) return;
      ['text', 'vocab', 'act', 'bonus', 'warm', 'sum', 'ce'].forEach((k) => H.wr(k, id, []));
      location.hash = `#/lesson/${id}/textbook`;
    };
  }

  App.tbPart2 = { activity: renderActivity, bonus: renderBonus, summary: renderSummary };
})();
