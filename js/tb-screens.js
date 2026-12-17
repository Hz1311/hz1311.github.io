/* tb-screens.js — Textbook detail screens (mock-up style), part 1: shared shell, Warm-Up, Text n, Vocabulary.
 * Route: #/lesson/<id>/textbook/<warmup|text/<n>|vocab|activity|bonus|summary>   (activity/bonus/summary live in tb-screens2.js)
 * Real data only: App.warmupData, lesson.conversationsList / vocabList, /audio/<course>/lNN/<track>.mp3. */
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.lh) return;
  const H = App.lh;
  const { esc, L, T, pad2, IC, TB } = H;
  const tb = (App.tb = App.tb || { slow: false });
  const zh9 = (n) => '一二三四五六七八九'[n - 1] || n;
  const COLORS = ['#F43F5E', '#8B5CF6', '#0EA5E9', '#10B981', '#F59E0B'];

  const PART = {
    warmup: ['Warm-Up', '热身', 'Khởi động'], text: ['Text', '课文', 'Bài khóa'], vocab: ['Vocabulary', '生词', 'Từ vựng'],
    compex: ['Comprehensive Exercises', '综合练习', 'Bài tập tổng hợp'], activity: ['Classroom Activity', '课堂活动', 'Hoạt động lớp học'], bonus: ['Xiaoyu’s Bonus Content', '小语的彩蛋', 'Nội dung bổ sung'], summary: ['Summary', '总结', 'Tổng kết'],
  };
  const pname = (k) => T(PART[k][0], PART[k][1], PART[k][2]);
  const order = (c) => [c.P.warm && 'warmup', 'text', 'vocab', c.P.ce && 'compex', 'activity', c.P.bonus && 'bonus', 'summary'].filter(Boolean);
  const href = (id, k) => TB(id, k === 'text' ? 'text/1' : k);

  tb.ctx = async function (id) {
    const lesson = await H.loadLesson(id);
    App.activeLesson = lesson;
    const pr = H.progress(id, lesson);
    return { id, lesson, pr, P: pr.p };
  };
  tb.crumb = (c, k, n) => `<div class="lh-topbar" data-no-i18n>${H.backBtn(`#/lesson/${c.id}/textbook`)}<nav class="lh-crumb"><a href="#/curriculum">${T('Learn', '学习', 'Học')}</a><i>›</i><a href="#/curriculum/${H.levelCode(c.id)}">HSK ${c.id.match(/hsk3c(\d)/)[1]}</a><i>›</i><a href="#/lesson/${c.id}">${esc(L('Lesson', 'Bài'))} ${pad2(c.lesson.lessonNo)}</a><i>›</i><a href="#/lesson/${c.id}/textbook">${T('Textbook', '教材', 'Giáo trình')}</a><i>›</i><b>${pname(k)}${n ? ' ' + n : ''}</b></nav></div>`;
  tb.banner = (title, sub, mid, mascot, right) => `<section class="lh-banner tb-banner"><img class="lh-banner-m" src="/assets/mascot/${mascot || 'hello'}.png" alt=""><div class="lh-banner-c"><h1>${title}</h1>${sub ? `<p class="tb-sub">${sub}</p>` : ''}${mid ? `<div class="lh-meta">${mid}</div>` : ''}</div><div class="lh-banner-r">${right || ''}</div></section>`;
  tb.mark = (kind, id, v) => H.add(kind, id, v);
  // The DB "scenario" is sometimes the whole translated dialogue; only show it as a context tag when it is a short setting line.
  tb.shortCtx = (conv) => { const s = String((conv && conv.scenario) || '').trim(); return s && s.length <= 70 && !/\w: /.test(s) ? s : ''; };
  const shortCtx = tb.shortCtx;
  tb.say = (txt, el) => { if (App.playAudio) App.playAudio(txt, 'zh-CN', tb.slow ? 0.55 : 0.9); };
  tb.audioBase = (id) => { const m = H.ID_RE.exec(id); return `/audio/hsk3c${m[1]}/l${pad2(m[2])}`; };

  // Previous / dots / Next bar shared by the part screens
  tb.navBar = (c, k, opts) => {
    const o = opts || {}, ord = order(c), i = ord.indexOf(k);
    const prevK = i > 0 ? ord[i - 1] : null, nextK = i < ord.length - 1 ? ord[i + 1] : null;
    const prevH = o.prevHref || (prevK ? (prevK === 'text' ? TB(c.id, 'text/' + c.P.texts) : href(c.id, prevK)) : `#/lesson/${c.id}/textbook`);
    const nextH = o.nextHref || (nextK ? href(c.id, nextK) : `#/lesson/${c.id}/textbook`);
    const prevL = o.prevLabel || (prevK ? `${esc(L('Previous', 'Trước'))}: ${pname(prevK)}` : T('Back to Textbook', '返回教材', 'Về giáo trình'));
    const nextL = o.nextLabel || (nextK ? `${esc(L('Next', 'Tiếp'))}: ${pname(nextK)}` : T('Back to Textbook', '返回教材', 'Về giáo trình'));
    const dots = (o.dots || ord).map((x, j) => `<i class="${(o.dots ? j === o.cur : x === k) ? 'on' : ''}"></i>`).join('');
    return `<div class="tb-nav"><a class="lh-btn ghost" href="${prevH}">${IC.back} ${prevL}</a><span class="tb-dots">${dots}</span><a class="lh-btn solid" href="${nextH}" ${o.nextMark ? `onclick="App.tb.mark('${o.nextMark[0]}','${c.id}',${JSON.stringify(o.nextMark[1]).replace(/"/g, '&quot;')})"` : ''}>${nextL} ${IC.arrow}</a></div>`;
  };
  tb.audioBtn = (txt, cls) => `<button class="tb-spk ${cls || ''}" onclick="event.stopPropagation();App.tb.say('${esc(txt).replace(/'/g, '&#39;')}')" aria-label="Listen">🔊</button>`;

  // End-of-part quiz card (built only from this lesson's Textbook content by tb-quiz.js).
  tb.quizCard = (id, key, qs, cover, title) => {
    const done = H.rd('tq', id).includes(key);
    return `<section class="tb-card tb-qzcard" id="tb-qz"><div class="tb-card-h"><span class="tb-ic">✅</span><b>${esc(title)} <span class="zh">小测验</span></b>${done ? `<em>✔ ${esc(L('Done', 'Đã làm'))}</em>` : ''}</div>
      <p class="tb-note">${esc(L('Covers', 'Bao gồm'))}: ${esc(App.tbQuiz.coverLine(cover))} · ${qs.length} ${esc(L('questions', 'câu hỏi'))}</p>
      <div class="tb-ctrl"><button class="lh-btn solid" id="tb-qz-go">▶ ${esc(done ? L('Do it again', 'Làm lại') : L('Start quiz', 'Bắt đầu'))}</button></div><div id="tb-qz-host"></div></section>`;
  };
  tb.wireQuiz = (root, id, key, qs, onAnswer) => {
    const go = root.querySelector('#tb-qz-go'); if (!go) return;
    go.onclick = () => { go.style.display = 'none'; App.tbQuiz.mount(root.querySelector('#tb-qz-host'), qs, { onDone: () => H.add('tq', id, key), onAnswer }); };
  };
  const fail = (container) => { container.innerHTML = `<div class="app-card">${esc(L('Lesson not found.', 'Không tìm thấy bài học.'))} <a href="#/curriculum">${esc(L('Back', 'Quay lại'))}</a></div>`; };

  // ---------------------------------------------------------------- Warm-Up
  async function renderWarmup(container, id) {
    let c; try { c = await tb.ctx(id); } catch (e) { return fail(container); }
    const D = c.P.warm ? App.warmupData[c.P.no] : null;
    if (!D) { location.replace(`#/lesson/${id}/textbook`); return; }
    const st = { i: 0, pick: {}, checked: {} }, A = 'ABCDEF';
    const draw = () => {
      const i = st.i, ans = D.a[i], p = st.pick[i], chk = st.checked[i];
      const tops = [...Array(6)].map((_, j) => `<button class="tb-q ${j === i ? 'cur' : ''} ${st.checked[j] ? (st.pick[j] === D.a[j] ? 'ok' : 'bad') : ''}" data-q="${j}">${j + 1}</button>`).join('<b></b>');
      const opts = D.o.map((w, k) => {
        const cls = chk ? (A[k] === ans ? 'ok' : A[k] === p ? 'bad' : '') : (A[k] === p ? 'sel' : '');
        return `<button class="tb-opt ${cls}" data-k="${A[k]}" ${chk ? 'disabled' : ''}>${w.py ? `<small>${esc(w.py)}</small>` : ''}<b class="zh">${esc(w.zh)}</b><span class="tb-radio"></span></button>`;
      }).join('');
      const done = Object.keys(st.checked).length === 6;
      const score = [...Array(6)].filter((_, j) => st.checked[j] && st.pick[j] === D.a[j]).length;
      const last = i === 5;
      container.innerHTML = `<div class="lh-page">${tb.crumb(c, 'warmup')}
        ${tb.banner(`Warm-Up <span class="zh">· 热身</span>`, T('Get ready for today’s lesson', '开始学习前先热身', 'Khởi động trước khi học'), `<span>${Object.keys(st.checked).length} / 6 ${esc(L('Activities', 'câu'))}</span>${H.dots([...Array(6)].map((_, j) => (st.checked[j] ? 'done' : 'todo')))}`, 'hello', `<span class="tb-badge">${esc(L('Warm-Up appears only in lessons that include it', 'Chỉ có ở bài có phần khởi động'))} · 仅部分课程包含热身</span>`)}
        <div class="tb-two">
          <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">?</span><b class="zh">${esc(c.lesson.titleZh)}</b><em>${esc(c.lesson.titleEn || '')}</em></div>
            <div class="tb-wu"><div class="tb-wu-img"><span class="tb-wu-n">${i + 1}</span><img src="/assets/lessons/${id}/warmup-${i + 1}.jpg" alt="Picture ${i + 1}"></div>
              <div><div class="tb-qtag">🖼 ${T('Look at the picture', '看图回答', 'Nhìn hình trả lời')}</div>
                <div class="tb-ask"><span class="tb-ic">?</span><div><b>${esc(D.time ? L('Which time matches picture ' + (i + 1) + '?', 'Giờ nào khớp với hình ' + (i + 1) + '?') : L('Which word matches picture ' + (i + 1) + '?', 'Từ nào khớp với hình ' + (i + 1) + '?'))}</b><br><span class="zh">${D.time ? '给下面的时间选择对应的图片。' : '给下面的词语选择对应的图片。'}</span></div></div>
                <div class="tb-opts">${opts}</div></div></div>
            <div class="tb-ctrl"><button class="lh-btn ghost" data-act="listen" ${p ? '' : 'disabled'}>🔊 ${T('Listen', '听一听', 'Nghe')}</button>
              
              ${chk ? (done && last ? `<a class="lh-btn solid" href="${TB(id, 'text/1')}" onclick="App.tb.mark('warm','${id}',1)">${T('Start Text 1', '开始课文一', 'Vào bài khóa 1')} ${IC.arrow}</a>` : `<button class="lh-btn solid" data-act="next">${T('Next', '下一题', 'Câu tiếp')} ${IC.arrow}</button>`) : ''}</div>
            ${done ? `<p class="tb-score">${esc(L('Score', 'Điểm'))}: <b>${score}</b> / 6 <span class="zh">· 本书未给答案，答案按图片配对。</span></p>` : ''}
          </section>
          <aside class="tb-side">
            <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">⚑</span><b>${T('Warm-Up', '热身进度', 'Tiến độ')}</b></div><div class="tb-steps">${tops}</div><p class="tb-cap">${esc(L('Questions', 'Câu'))} ${i + 1} / 6 <span class="zh">第 ${i + 1} 题 / 共 6 题</span></p></section>
            <div class="tb-mascot"><img src="/assets/mascot/cheer.png" alt=""><span>No pressure! <span class="zh">轻松开始！</span></span></div>
            <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">A</span><b>${T('Vocabulary Preview', '词汇预览', 'Từ vựng')}</b></div>
              <div class="tb-wlist">${D.o.map((w, k) => `<div class="tb-w"><b class="tb-wl">${A[k]}</b><span class="tb-hz"><span class="zh tb-wz">${esc(w.zh)}</span>${w.py ? `<i>${esc(w.py)}</i>` : ''}</span><span></span>${D.time ? '' : tb.audioBtn(w.zh)}</div>`).join('')}</div></section>
          </aside></div>
        ${tb.navBar(c, 'warmup')}</div>`;
      container.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { st.i = +b.dataset.q; draw(); }));
      container.querySelectorAll('.tb-opt').forEach((b) => (b.onclick = () => { if (st.checked[st.i]) return; st.pick[st.i] = b.dataset.k; st.checked[st.i] = true; if (Object.keys(st.checked).length === 6) H.add('warm', id, 1); draw(); }));
      const act = (a) => container.querySelector(`[data-act="${a}"]`);
      if (act('check')) act('check').onclick = () => { st.checked[st.i] = true; if (Object.keys(st.checked).length === 6) H.add('warm', id, 1); draw(); };
      if (act('next')) act('next').onclick = () => { st.i = Math.min(5, st.i + 1); draw(); };
      if (act('listen')) act('listen').onclick = () => { const w = D.o[A.indexOf(st.pick[st.i])]; if (w && !D.time) tb.say(w.zh); };
    };
    draw();
  }

  // ---------------------------------------------------------------- Text n
  const speakerName = (s) => String(s || '').split(' (')[0];
  async function renderText(container, id, nRaw) {
    let c; try { c = await tb.ctx(id); } catch (e) { return fail(container); }
    const N = c.P.texts, n = Math.min(N, Math.max(1, parseInt(nRaw, 10) || 1)), conv = (c.lesson.conversationsList || [])[n - 1];
    if (!conv) { container.innerHTML = `<div class="app-card">${esc(L('No text.', 'Chưa có bài khóa.'))}</div>`; return; }
    const lines = conv.lines || [];
    const names = []; lines.forEach((l) => { const nm = speakerName(l.speaker); if (!names.includes(nm)) names.push(nm); });
    const seen = new Set(H.rd('text', id));
    const words = (c.lesson.vocabList || []).filter((v) => v.dialogueBlockId === `${id}-d${n}`);
    const img = conv.image ? `/assets/${conv.image}` : `/assets/lessons/${id}/dialogue-${n}.jpg`;
    const track = conv.audioTrack;
    const TQ = App.tbQuiz ? (() => { const r = App.tbQuiz.build(c.lesson, { textNo: n }); return r.qs.length ? r : null; })() : null;
    const mm = /^(\d+)-(\d+)$/.exec(track || ''), wtrack = mm ? `${mm[1]}-${parseInt(mm[2], 10) + 1}` : '';
    const vsrc = `/video/hsk3c${c.P.course}/l${pad2(c.P.no)}/${n}`;
    const tabs = [...Array(N)].map((_, i) => `<a class="tb-tab ${i + 1 === n ? 'on' : ''}" href="${TB(id, 'text/' + (i + 1))}">📖 Text ${i + 1} <span class="zh">课文${zh9(i + 1)}</span></a>`).join('<b></b>');
    const bubbles = lines.map((l) => {
      const nm = speakerName(l.speaker), col = COLORS[names.indexOf(nm) % COLORS.length];
      return `<div class="tb-line"><div class="tb-av"><i style="background:${col}">${esc(nm.slice(0, 1))}</i><span style="background:${col}">${esc(nm)}</span></div>
        <div class="tb-bub"><div class="tb-bub-z"><span class="zh">${esc(nm)}：${esc(l.hanzi)}</span>${tb.audioBtn(l.hanzi)}</div><div class="tb-py">${esc(l.pinyin || '')}</div><div class="tb-en">${esc(l.en || l.vi || '')}</div></div></div>`;
    }).join('');
    const wl = words.map((v, i) => `<div class="tb-w"><b class="tb-wl">${i + 1}</b><span class="tb-hz"><span class="zh tb-wz">${esc(v.hanzi)}</span><i>${esc(v.pinyin)}</i></span><span class="tb-wm">${esc(App.mean(v))}</span>${tb.audioBtn(v.hanzi)}</div>`).join('');
    const done = [...Array(N)].map((_, i) => (seen.has(i + 1) ? 'done' : i + 1 === n ? 'cur' : 'todo'));
    container.innerHTML = `<div class="lh-page">${tb.crumb(c, 'text')}
      <section class="lh-banner tb-banner"><img class="lh-banner-m" src="/assets/mascot/learning.png" alt=""><div class="lh-banner-c"><h1>Lesson ${pad2(c.lesson.lessonNo)} · <span class="zh">${esc(c.lesson.titleZh)}</span></h1><p class="lh-py">${esc(c.lesson.titlePinyin || '')}</p><div class="lh-meta"><span>${esc(L('Text', 'Bài khóa'))} ${n} ${esc(L('of', 'trên'))} ${N}</span>${H.dots(done)}</div></div><div class="lh-banner-r"></div></section>
      <div class="tb-tabs">${tabs}</div>
      <div class="tb-two tb-textlay">
        <section class="tb-card"><div class="tb-card-h"><span class="tb-ic">📖</span><b>Text ${n} · <span class="zh">课文${zh9(n)}</span></b>${shortCtx(conv) ? `<em class="tb-ctx">${esc(shortCtx(conv))}</em>` : ''}</div>
          <div class="tb-txt"><div class="tb-media"><div class="tb-txt-img" id="tb-vbox"><video id="tb-vid" class="tb-vid" controls preload="metadata" playsinline poster="${img}" src="${vsrc}"></video></div>
              <div class="tb-aud"><b>🎧 ${T('Textbook audio', '课文录音', 'Âm thanh sách')}${track ? ` <small>${esc(track)}</small>` : ''}</b>${track ? `<audio id="tb-au" controls preload="none" src="${tb.audioBase(id)}/${track}.mp3"></audio>` : `<small>${esc(L('No recording for this text.', 'Bài này chưa có file ghi âm.'))}</small>`}
                ${wtrack && words.length ? `<b>🔤 ${T('New words audio', '生词录音', 'Âm thanh từ mới')} <small>${esc(wtrack)}</small></b><audio id="tb-au2" controls preload="none" src="${tb.audioBase(id)}/${wtrack}.mp3"></audio>` : ''}</div></div>
            <div class="tb-lines">${bubbles}</div></div>
          <div class="tb-ctrl"><button class="lh-btn solid" id="tb-play">▶ ${T('Play Text', '播放课文', 'Nghe cả bài')}</button>
            <label class="tb-slow"><input type="checkbox" id="tb-slow" ${tb.slow ? 'checked' : ''}><u></u>${T('Slowed Playback', '慢速播放', 'Phát chậm')}</label>
            <a class="lh-btn ghost" href="${TB(id, 'activity')}">👥 ${T('Roleplay', '角色扮演', 'Đóng vai')}</a></div>
          ${tb.navBar(c, 'text', { dots: [...Array(N)].map((_, i) => i), cur: n - 1,
            prevHref: n > 1 ? TB(id, 'text/' + (n - 1)) : (c.P.warm ? TB(id, 'warmup') : `#/lesson/${id}/textbook`),
            prevLabel: n > 1 ? `${esc(L('Previous Text', 'Bài trước'))} <span class="zh">上一篇</span>` : (c.P.warm ? `${esc(L('Previous', 'Trước'))}: ${pname('warmup')}` : T('Back to Textbook', '返回教材', 'Về giáo trình')),
            nextHref: n < N ? TB(id, 'text/' + (n + 1)) : TB(id, 'vocab'),
            nextLabel: n < N ? `${esc(L('Next: Text', 'Tiếp: Bài'))} ${n + 1} <span class="zh">下一篇</span>` : `${esc(L('Next', 'Tiếp'))}: ${pname('vocab')}`,
            nextMark: ['text', n] })}
        </section>
        <aside class="tb-side">${words.length ? `<section class="tb-card"><div class="tb-card-h"><span class="tb-ic">📖</span><b>${T('New Words', '生词', 'Từ mới')}</b></div><div class="tb-wlist">${wl}</div></section>` : ''}
          </aside></div>${TQ ? tb.quizCard(id, 'text' + n, TQ.qs, TQ.cover, L('Quick Quiz', 'Kiểm tra nhanh')) : ''}</div>`;
    if (TQ) tb.wireQuiz(container, id, 'text' + n, TQ.qs);
    const play = container.querySelector('#tb-play'), au = container.querySelector('#tb-au'), au2 = container.querySelector('#tb-au2'), vid = container.querySelector('#tb-vid');
    const media = [au, au2, vid].filter(Boolean), rate = () => (tb.slow ? 0.75 : 1);
    const label = (on) => { play.innerHTML = on ? `⏸ ${esc(L('Pause', 'Tạm dừng'))}` : `▶ ${T('Play Text', '播放课文', 'Nghe cả bài')}`; };
    media.forEach((m) => {
      m.addEventListener('play', () => { media.forEach((o) => { if (o !== m) o.pause(); }); m.playbackRate = rate(); if (m === au) label(true); });
      m.addEventListener('pause', () => { if (m === au) label(false); });
      m.addEventListener('ended', () => { if (m !== au2) H.add('text', id, n); if (m === au) label(false); });
    });
    // No video file for this text (only some lessons have one): show the picture instead.
    if (vid) vid.addEventListener('error', () => { const box = container.querySelector('#tb-vbox'); if (box) box.innerHTML = `<img src="${img}" alt="" onerror="this.closest('.tb-media').querySelector('#tb-vbox').style.display='none'">`; media.splice(media.indexOf(vid), 1); }, { once: true });
    container.querySelector('#tb-slow').onchange = (e) => { tb.slow = e.target.checked; media.forEach((m) => { m.playbackRate = rate(); }); };
    play.onclick = () => {
      if (au) { if (au.paused) au.play().catch(() => tb.say(lines.map((l) => l.hanzi).join(' '))); else au.pause(); } else tb.say(lines.map((l) => l.hanzi).join(' '));
    };
    window.addEventListener('hashchange', () => media.forEach((m) => m.pause()), { once: true });
  }

  // ---------------------------------------------------------------- Vocabulary
  const bdCache = {};
  async function breakdown(ch) {
    if (bdCache[ch] !== undefined) return bdCache[ch];
    try { const r = await fetch('/api/hanzi/' + encodeURIComponent(ch)); const j = await r.json(); bdCache[ch] = (j && (j.data || j)) || null; } catch (e) { bdCache[ch] = null; }
    return bdCache[ch];
  }
  async function renderVocab(container, id) {
    let c; try { c = await tb.ctx(id); } catch (e) { return fail(container); }
    if (App.bonusTopics) await App.bonusTopics.ready();
    const vocab = (c.lesson.vocabList || []).map((v, i) => ({ ...v, no: i + 1 }));
    const st = { q: '', sort: 'order', sel: 0, ck: new Set() };   // ck = numbers of the words ticked for printing
    const VQ = App.tbQuiz ? App.tbQuiz.build(c.lesson, { onlyVocab: true }) : null;
    const qhost = document.createElement('div');
    if (VQ && VQ.qs.length) { qhost.innerHTML = tb.quizCard(id, 'vocab', VQ.qs, VQ.cover, L('Vocabulary Quiz', 'Kiểm tra từ vựng')); wireLaunch(); }
    // The quiz is Practice › Vocabulary › Meaning Choice for this lesson (same questions, hearts, XP and feedback); correct answers there count as "learned".
    const toPractice = (review) => { if (App.vocabPractice) { App.vocabPractice[review ? 'wantReview' : 'wantMode'] = review ? true : 'meaning'; if (review) { try { localStorage.setItem('vp_rmode', JSON.stringify('meaning')); } catch (e) { /* ignore */ } } } if (App.vocabPractice) App.vocabPractice.returnTo = { hash: `#/lesson/${id}/textbook/vocab`, lessonId: id, at: Date.now() }; App.practiceDeepLink = { tab: 'vocab', lessonId: id }; window.location.hash = '#/practice'; };
    function wireLaunch() {
      const go = qhost.querySelector('#tb-qz-go'), ctrl = qhost.querySelector('.tb-ctrl'); if (!go || !ctrl) return;
      go.onclick = () => toPractice(false);
      const old = ctrl.querySelector('#tb-qz-retry'); if (old) old.remove();
      const n = H.wrongCount(id); if (!n) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lh-btn ghost'; b.id = 'tb-qz-retry';
      b.textContent = `↻ ${L('Retry wrong words', 'Làm lại câu sai')} (${n})`; b.onclick = () => toPractice(true); ctrl.appendChild(b);
    }
    const learned = () => H.learnedSet(id);   // a word counts as learned once its question in the Vocabulary quiz was answered correctly
    // Extra material from the course slides (lessons.classroom_expressions_json): word combinations 搭配, more example sentences, classroom language, example dialogues.
    const CE = c.lesson.classroomExpressions || {};
    const vi = () => App.lang === 'VI';
    const pickL = (o) => (vi() ? (o.vi || o.en || '') : (o.en || ''));
    const extraHtml = (w) => {
      const combos = (CE.collocations && CE.collocations[w.hanzi]) || [], more = (CE.word_examples && CE.word_examples[w.hanzi]) || [];
      return (combos.length ? `<h4>🔗 ${T('Word Combinations', '搭配', 'Từ ghép thường gặp')}</h4><div class="tb-combos">${combos.map((x) => `<button type="button" class="tb-combo" onclick="App.tb.say('${esc(x.zh)}')"><b class="zh">${esc(x.zh)}</b><i>${esc(x.py)}</i><span>${esc(pickL(x))}</span></button>`).join('')}</div>` : '')
        + (more.length ? `<h4>💬 ${T('More Examples', '更多例句', 'Thêm câu ví dụ')}</h4>${more.map((x) => `<div class="tb-ex"><div class="tb-ex-z"><span class="zh">${esc(x.zh)}</span>${tb.audioBtn(x.zh)}</div><div class="tb-py">${esc(x.py)}</div><div class="tb-en">${esc(pickL(x))}</div></div>`).join('')}` : '');
    };
    const moreHtml = () => {
      const groups = (CE.groups || []).filter((g) => (g.phrases || []).length), dl = CE.example_dialogues || [];
      if (!groups.length && !dl.length) return '';
      const gt = (g) => `${esc(vi() ? g.title_vi || g.title_en : g.title_en)} <span class="zh">${esc(g.title_zh || '')}</span>`;
      const phr = groups.map((g) => `<section class="tb-card"><div class="tb-card-h"><span class="tb-ic">🏫</span><b>${gt(g)}</b></div><div class="tb-wlist">${g.phrases.map((p) => `<div class="tb-w"><span class="tb-hz"><span class="zh tb-wz">${esc(p.hanzi)}</span><i>${esc(p.pinyin)}</i></span><span class="tb-wm">${esc(vi() ? p.meaning_vi || p.meaning_en : p.meaning_en)}</span>${tb.audioBtn(p.hanzi)}</div>`).join('')}</div></section>`).join('');
      const dia = dl.length ? `<section class="tb-card"><div class="tb-card-h"><span class="tb-ic">💬</span><b>${T('Example Dialogues', '对话示例', 'Hội thoại ví dụ')}</b></div><div class="tb-exd">${dl.map((d) => `<div class="tb-exd-i"><h4>${esc(vi() ? d.title_vi || d.title_en : d.title_en)}</h4>${d.lines.map((l) => `<div class="tb-exd-l"><em>${esc(l.speaker)}</em><div><div class="tb-ex-z"><span class="zh">${esc(l.hanzi)}</span>${tb.audioBtn(l.hanzi)}</div><div class="tb-py">${esc(l.pinyin)}</div><div class="tb-en">${esc(pickL(l))}</div></div></div>`).join('')}</div>`).join('')}</div></section>` : '';
      return `<div class="tb-more">${dia}${phr}</div>`;
    };
    const draw = () => {
      const lr = learned(), q = st.q.trim().toLowerCase();
      // Redrawing replaces the DOM: remember the word list's scroll (and the page's) so picking a word doesn't jump back to word 1.
      const gridOld = container.querySelector('.tb-vgrid'), gridTop = gridOld ? gridOld.scrollTop : 0;
      const scroller = document.scrollingElement || document.documentElement, pageTop = scroller.scrollTop;
      const mainEl = container.closest('#main-content, main'), mainTop = mainEl ? mainEl.scrollTop : 0;
      let list = vocab.filter((v) => !q || v.hanzi.includes(q) || (v.pinyin || '').toLowerCase().includes(q) || (App.mean(v) || '').toLowerCase().includes(q));
      if (st.sort === 'pinyin') list = list.slice().sort((a, b) => (a.pinyin || '').localeCompare(b.pinyin || ''));
      const cur = vocab[st.sel] || vocab[0];
      const pct = vocab.length ? Math.round((lr.size / vocab.length) * 100) : 0;
      const tickT = esc(L('Tick to print', 'Tích để in'));
      const cards = list.map((v) => `<div class="tb-vrow"><label class="tb-chk" title="${tickT}"><input type="checkbox" data-ck="${v.no}" ${st.ck.has(v.no) ? 'checked' : ''} aria-label="${tickT}"><u></u></label><button class="tb-vc ${v.no - 1 === st.sel ? 'sel' : ''} ${lr.has(v.hanzi) ? 'ok' : ''}" data-i="${v.no - 1}"><span class="tb-vn">${v.no}</span><span class="tb-hz"><b class="zh tb-vz">${esc(v.hanzi)}</b><i>${esc(v.pinyin)}</i></span><span class="tb-vm">${esc(App.mean(v))}</span>${lr.has(v.hanzi) ? `<em class="tb-lrn">✔ ${esc(L('Learned', 'Đã thuộc'))} <span class="zh">已学会</span></em>` : ''}</button></div>`).join('') || `<p class="tb-note">${esc(L('No words found.', 'Không tìm thấy từ.'))}</p>`;
      const chars = cur ? [...new Set([...cur.hanzi].filter((x) => /[一-鿿]/.test(x)))].slice(0, 4) : [];
      container.innerHTML = `<div class="lh-page">${tb.crumb(c, 'vocab')}
        ${tb.banner(`Vocabulary <span class="zh">· 生词</span>`, `Lesson ${pad2(c.lesson.lessonNo)} · <span class="zh">${esc(c.lesson.titleZh)}</span>`, `<span>${esc(L('Words from Text 1–' + c.P.texts, 'Từ của bài khóa 1–' + c.P.texts))}</span><span class="lh-sep"></span><span>${esc(L('Progress', 'Tiến độ'))} <b>${lr.size} / ${vocab.length}</b> ${esc(L('learned', 'đã thuộc'))}</span><div class="lh-bar"><i style="width:${pct}%"></i></div>`, 'learning')}
        <div class="tb-v3">
          <section class="tb-card tb-vlist"><div class="tb-card-h"><span class="tb-ic">≡</span><b>${T('Word Collection', '生词列表', 'Danh sách từ')}</b></div>
            <div class="tb-vtools"><input class="tb-search" id="tb-q" placeholder="${esc(L('Search words…', 'Tìm từ…'))} 搜索单词…" value="${esc(st.q)}">
              <button type="button" class="lh-btn ghost tb-printall" id="tb-print-all" title="${esc(L('Print writing sheets for all the words', 'In phiếu tập viết cho tất cả từ'))}">🖨 ${esc(L('Print all', 'In tất cả'))} <span class="zh">打印全部</span></button><label class="tb-chkall"><span class="tb-chk"><input type="checkbox" id="tb-ck-all" ${list.length && list.every((v) => st.ck.has(v.no)) ? 'checked' : ''}><u></u></span>${esc(L('Select all', 'Chọn tất cả'))}</label><button type="button" class="lh-btn solid tb-printall" id="tb-print-sel" ${st.ck.size ? '' : 'disabled'}>🖨 ${esc(L('Print selected', 'In các từ đã chọn'))} (${st.ck.size}) <span class="zh">打印所选</span></button><label class="tb-sort">${esc(L('Sort', 'Sắp xếp'))} <select id="tb-sort"><option value="order" ${st.sort === 'order' ? 'selected' : ''}>${esc(L('Text Order', 'Theo bài'))} 课文顺序</option><option value="pinyin" ${st.sort === 'pinyin' ? 'selected' : ''}>Pinyin 拼音</option></select></label></div>
            <div class="tb-vgrid">${cards}</div></section>
          ${cur ? `<div class="tb-card tb-vmerge"><section class="tb-vsel"><div class="tb-card-h"><span class="tb-ic">📖</span><b>${T('Selected Word', '单词详情', 'Chi tiết từ')}</b></div>
            <div class="tb-sel"><div class="tb-selhz"><b class="zh tb-selz">${esc(cur.hanzi)}</b><i class="tb-selp">${esc(cur.pinyin)}</i></div><div class="tb-selm">${esc(App.mean(cur))}${cur.pos ? ` <small>(${esc(cur.pos)})</small>` : ''}</div>${tb.audioBtn(cur.hanzi, 'big')}</div>
            ${cur.exampleZh ? `<h4>💬 ${T('Example Sentence', '例句', 'Câu ví dụ')}</h4><div class="tb-ex"><div class="tb-ex-z"><span class="zh">${esc(cur.exampleZh)}</span>${tb.audioBtn(cur.exampleZh)}</div><div class="tb-py">${esc(cur.examplePinyin || '')}</div><div class="tb-en">${esc(App.mean({ meaningEn: cur.exampleEn, meaningVi: cur.exampleVi }))}</div></div>` : ''}${extraHtml(cur)}
            <h4>🧩 ${T('Character Breakdown', '汉字解析', 'Phân tích chữ Hán')}</h4><div id="tb-bd" class="tb-bd">${chars.map((ch) => `<div class="tb-bd-i" data-ch="${ch}"><b class="zh">${ch}</b><span>…</span></div>`).join('')}</div>
            <div class="tb-ctrl"><span class="tb-lrnnote ${lr.has(cur.hanzi) ? 'ok' : ''}">${lr.has(cur.hanzi) ? '✔ ' + esc(L('Learned — answered correctly in the quiz', 'Đã thuộc — đã trả lời đúng trong phần kiểm tra')) : esc(L('Answer this word correctly in the Vocabulary quiz below to mark it as learned.', 'Trả lời đúng từ này trong phần Kiểm tra từ vựng bên dưới để đánh dấu đã thuộc.'))}</span>
              <a class="lh-btn solid" href="#/hanzi/${encodeURIComponent(chars[0] || cur.hanzi[0])}">▶ ${T('Practice this word', '练习这个词', 'Luyện từ này')}</a>
              <button type="button" class="lh-btn ghost" id="tb-print-one">🖨 ${T('Print writing sheet', '打印练字', 'In phiếu tập viết')}</button></div></section>${App.tbStroke ? App.tbStroke.html() : ''}</div>` : ''}</div>
        ${moreHtml()}
        ${App.bonusTopics ? App.bonusTopics.extraHtml(id, vocab.map((v) => v.hanzi)) : ''}
        ${tb.navBar(c, 'vocab')}</div>`;
      const navEl = container.querySelector('.lh-page > .tb-nav'); if (navEl && qhost.firstChild) navEl.parentNode.insertBefore(qhost, navEl);
      wireLaunch();
      if (App.bonusTopics) App.bonusTopics.extraWire(container, id);
      const gridNew = container.querySelector('.tb-vgrid'); if (gridNew) gridNew.scrollTop = gridTop;
      scroller.scrollTop = pageTop; if (mainEl) mainEl.scrollTop = mainTop;
      container.querySelectorAll('.tb-vc').forEach((b) => (b.onclick = () => { st.sel = +b.dataset.i; draw(); }));
      const qi = container.querySelector('#tb-q'); qi.oninput = () => { st.q = qi.value; const p = qi.selectionStart; draw(); const n2 = container.querySelector('#tb-q'); n2.focus(); n2.setSelectionRange(p, p); };
      container.querySelector('#tb-sort').onchange = (e) => { st.sort = e.target.value; draw(); };
      container.querySelectorAll('[data-ck]').forEach((b) => (b.onchange = () => { const n = +b.dataset.ck; if (b.checked) st.ck.add(n); else st.ck.delete(n); draw(); }));
      const ca = container.querySelector('#tb-ck-all'); if (ca) ca.onchange = () => { list.forEach((v) => (ca.checked ? st.ck.add(v.no) : st.ck.delete(v.no))); draw(); };
      const ps = container.querySelector('#tb-print-sel'); if (ps && App.tbStroke) ps.onclick = () => { const sel = vocab.filter((v) => st.ck.has(v.no)); if (sel.length) App.tbStroke.print(sel, sel.length === 1 ? sel[0].hanzi : `Lesson ${pad2(c.lesson.lessonNo)}`); };
      const pa = container.querySelector('#tb-print-all'); if (pa && App.tbStroke) pa.onclick = () => App.tbStroke.print(vocab, `Lesson ${pad2(c.lesson.lessonNo)}`);
      const po = container.querySelector('#tb-print-one'); if (po && App.tbStroke && cur) po.onclick = () => App.tbStroke.print([cur], `${cur.hanzi}`);
      if (App.tbStroke && cur) App.tbStroke.mount(container.querySelector('#tb-stroke'), cur.hanzi);
      container.querySelectorAll('.tb-bd-i').forEach(async (el) => {
        const d = await breakdown(el.dataset.ch), sp = el.querySelector('span');
        if (!d) { sp.textContent = esc(L('No breakdown yet', 'Chưa có dữ liệu')); return; }
        const decomp = App.lang !== 'VI' && window.RadicalsEn ? window.RadicalsEn.cleanDecomposition(d.decomposition) : d.decomposition;
        const rad = d.radical && d.radical.radical ? `${esc(L('Radical', 'Bộ'))}: <b class="zh">${esc(d.radical.radical)}</b>` : '';
        sp.innerHTML = `${decomp ? esc(decomp) + '<br>' : ''}${rad}${d.strokeCount ? ` · ${d.strokeCount} ${esc(L('strokes', 'nét'))}` : ''}`;
      });
    };
    draw();
  }

  App.renderTextbookPart = function (container, id, part, arg) {
    container.innerHTML = `<div class="loading-spinner">${esc(L('Loading…', 'Đang tải…'))}</div>`;
    const fn = { warmup: () => renderWarmup(container, id), text: () => renderText(container, id, arg), vocab: () => renderVocab(container, id) }[part]
      || (App.tbPart2 && App.tbPart2[part] ? () => App.tbPart2[part](container, id) : null);
    if (!fn) { location.replace(`#/lesson/${id}/textbook`); return; }
    return fn();
  };
  // Previous / Next bar of every Textbook part: always right under the banner (not at the bottom of the page), like the Practice screens.
  const hoistNav = () => {
    document.querySelectorAll('.lh-page .tb-nav').forEach((nav) => {
      const page = nav.closest('.lh-page'), ban = page && page.querySelector(':scope > .lh-banner');
      if (!ban || nav.previousElementSibling === ban) return;
      nav.classList.add('tb-nav-top'); ban.insertAdjacentElement('afterend', nav);
    });
  };
  try { new MutationObserver(hoistNav).observe(document.body, { childList: true, subtree: true }); } catch (e) { /* optional */ }
})();

