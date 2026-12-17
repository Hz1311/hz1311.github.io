/* workbook-hub.js — Workbook 练习册 overview (mock-up style).   Route: #/lesson/<id>/workbook
 * Built from the lesson's REAL Workbook data (lesson.workbook.sections / pages, or the Lesson 1 two-tab Workbook):
 * one numbered group per Workbook section; inside it one card per activity. Simulated Practice pages are grouped
 * by their "Listening · / Reading · / Writing ·" prefix. A card opens the existing Workbook at that section/page
 * (#/lesson/<id>/play/2/<sec>.<pageId>). Progress (started / marked done) is saved per account (kinds wbs / wbd). */
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.lh) return;
  const H = App.lh;
  const { esc, L, T, pad2, IC } = H;
  const OLD_TABS = [[1, 'Pronunciation', '语音'], [2, 'Listening, Reading, and Practice', '听读练']];
  const DESC = {
    "xiaoyu's classroom": ['Build a solid foundation with key language skills for this lesson.', '掌握本课核心语言知识，打好基础。'],
    'simulated practice': ["Apply what you've learned with lesson-based practice in real test formats.", '通过贴近真实考试的练习，巩固并检验学习成果。'],
  };
  const ART = { pron: 'wb-pron', lrp: 'wb-lrp', listening: 'wb-listen', reading: 'wb-read' };
  const MASCOT = { listening: 'listening', reading: 'learning', writing: 'practice', pron: 'hello', char: 'idea', default: 'practice' };
  const kindOf = (s) => (/listening, reading, and practice|听读练/i.test(s) ? 'lrp' : /^listening/i.test(s) ? 'listening' : /^reading/i.test(s) ? 'reading' : /^writing/i.test(s) ? 'writing' : /pronunc|语音/i.test(s) ? 'pron' : /character|汉字/i.test(s) ? 'char' : 'default');

  // a card opens the Practice-style player when any of its pages can be played (exercises, or Learn & Repeat content)
  const hasEx = (ps) => ps.some((p) => (App.wbPlayer ? App.wbPlayer.itemsOfPage(p).length > 0 : (p.blocks || []).some((b) => b.type === 'exercise')));
  // Card descriptions (bilingual) for the standard Workbook sections, as in the approved mock-up.
  const CARD_DESC = {
    pronunciation: ['Learn initials, finals, and tone marks in this lesson.', '学习本课的声母、韵母和声调。'],
    'listening, reading, and practice': ['Listen, read, and do practice exercises to use the key sentences.', '听音、朗读并完成练习，运用本课重点句子。'],
    listening: ['Practice listening comprehension with lesson-based questions.', '通过本课相关的听力题，提升听力理解。'],
    reading: ['Read short texts and answer lesson-based questions.', '阅读本课相关的短文，并完成练习题。'],
  };
  const wbT = App.wbT || ((o, f) => (o && o[f]) || '');
  const DESC_VI = {
    'Build a solid foundation with key language skills for this lesson.': 'Xây nền tảng vững chắc với các kỹ năng ngôn ngữ chính của bài.',
    "Apply what you've learned with lesson-based practice in real test formats.": 'Vận dụng điều đã học qua bài luyện tập theo dạng đề thi thật.',
    'Learn initials, finals, and tone marks in this lesson.': 'Học thanh mẫu, vận mẫu và dấu thanh trong bài.',
    'Listen, read, and do practice exercises to use the key sentences.': 'Nghe, đọc và làm bài tập để vận dụng các câu trọng điểm.',
    'Practice listening comprehension with lesson-based questions.': 'Luyện kỹ năng nghe hiểu với các câu hỏi theo bài.',
    'Read short texts and answer lesson-based questions.': 'Đọc đoạn văn ngắn và trả lời các câu hỏi theo bài.',
  };
  const VI_SKILL = { Listening: 'Nghe', Reading: 'Đọc', Writing: 'Viết' };
  const VI_OLD = { 'Pronunciation': 'Ngữ âm', 'Listening, Reading, and Practice': 'Nghe, đọc và luyện tập' };
  const dTxt = (d) => (App.lang === 'VI' && DESC_VI[d[0]]) || d[0];
  const eTxt = (c) => (App.lang === 'VI' && c.vi) || c.en;
  const descOf = (en) => CARD_DESC[String(en || '').toLowerCase()] || null;
  const isSim = (sec) => /simulated|模拟/i.test(`${sec.title_en || ''} ${sec.title_zh || ''}`);
  const isClassroom = (sec) => /xiaoyu|小语/i.test(`${sec.title_en || ''} ${sec.title_zh || ''}`);
  const prefixOf = (p) => (/^([A-Za-z]+) ·/.exec(p.title_en) || [])[1];

  // groups -> [{no, en, zh, desc, cards:[{key, en, zh, sub, desc, kind, href}]}]
  //   01 "Xiaoyu's Classroom": one card per Workbook section (Pronunciation, Listening/Reading/Practice, Chinese Characters…),
  //      or one card per page when the book itself has a "Xiaoyu's Classroom" section;   02 "Simulated Practice": Listening / Reading / Writing.
  function groupsOf(id, lesson) {
    const wb = lesson.workbook;
    const play = (no, key, pages) => (hasEx(pages) ? `#/lesson/${id}/wb/${no}.${key}` : `#/lesson/${id}/play/2/${no}.${pages[0] ? pages[0].id : ''}`);
    if (wb && wb.sections && wb.sections.length) {
      const classroom = { en: "Xiaoyu's Classroom", vi: 'Lớp học của Tiểu Ngữ', zh: '小语课堂', desc: DESC["xiaoyu's classroom"], cards: [] }, groups = [];
      wb.sections.forEach((sec, si) => {
        const no = si + 1, pages = sec.pages || [];
        if (isSim(sec)) return;
        if (isClassroom(sec)) {
          classroom.en = sec.title_en; classroom.vi = wbT(sec, 'title_en'); classroom.zh = sec.title_zh || classroom.zh;
          pages.forEach((p) => classroom.cards.push({ key: `${no}:${p.id}`, en: p.title_en, vi: wbT(p, 'title_en'), zh: p.title_zh || '', sub: '', desc: null, kind: kindOf(`${sec.title_en} ${p.title_en}`), href: play(no, p.id, [p]) }));
        } else {
          classroom.cards.push({ key: `${no}:*`, en: sec.title_en, vi: wbT(sec, 'title_en'), zh: sec.title_zh || '', sub: descOf(sec.title_en) ? '' : `${pages.length} ${L('pages', 'trang')}`, desc: descOf(sec.title_en), kind: kindOf(`${sec.title_en} ${sec.title_zh}`), href: play(no, '*', pages) });
        }
      });
      if (classroom.cards.length) groups.push(classroom);
      wb.sections.forEach((sec, si) => {
        if (!isSim(sec)) return;
        const no = si + 1, pages = sec.pages || [], pre = pages.map(prefixOf), grouped = pages.length > 1 && pre.every(Boolean);
        let cards;
        if (grouped) {
          const order = []; pre.forEach((x) => { if (!order.includes(x)) order.push(x); });
          cards = order.map((x) => {
            const ps = pages.filter((_, i) => pre[i] === x), qs = ps.map((p) => (/Questions ([\d–-]+)/.exec(p.title_en) || [])[1]).filter(Boolean).join(', ');
            return { key: `${no}:${x}`, en: x, vi: VI_SKILL[x], zh: ({ Listening: '听力', Reading: '阅读', Writing: '写作' })[x] || '', sub: descOf(x) ? '' : `${ps.length} ${L('parts', 'phần')}${qs ? ' · ' + qs : ''}`, desc: descOf(x), kind: kindOf(x), href: play(no, x, ps) };
          });
        } else cards = pages.map((p) => ({ key: `${no}:${p.id}`, en: p.title_en, vi: wbT(p, 'title_en'), zh: p.title_zh || '', sub: '', desc: null, kind: kindOf(p.title_en), href: play(no, p.id, [p]) }));
        groups.push({ en: sec.title_en, vi: wbT(sec, 'title_en'), zh: sec.title_zh || '', desc: DESC[String(sec.title_en || '').toLowerCase()] || DESC['simulated practice'], cards });
      });
      return groups.map((g, i) => Object.assign({ no: i + 1 }, g));
    }
    // Lesson 1 keeps the original two-tab Workbook
    return [{ no: 1, en: "Xiaoyu's Classroom", vi: 'Lớp học của Tiểu Ngữ', zh: '小语课堂', desc: DESC["xiaoyu's classroom"], cards: OLD_TABS.map((t) => ({ key: `1:t${t[0]}`, en: t[1], vi: VI_OLD[t[1]], zh: t[2], sub: '', desc: descOf(t[1]), kind: kindOf(t[1]), href: `#/lesson/${id}/play/2/t${t[0]}` })) }];
  }

  async function render(container, id) {
    container.innerHTML = `<div class="loading-spinner">${esc(L('Loading…', 'Đang tải…'))}</div>`;
    let lesson; try { lesson = await H.loadLesson(id); } catch (e) { container.innerHTML = `<div class="app-card">${esc(L('Lesson not found.', 'Không tìm thấy bài học.'))}</div>`; return; }
    App.activeLesson = lesson;
    const has = !!((lesson.workbook && lesson.workbook.sections) || (App.workbookAvailable && App.workbookAvailable(lesson)));
    const crumb = `<div class="lh-topbar" data-no-i18n>${H.backBtn(`#/lesson/${id}`)}<nav class="lh-crumb"><a href="#/curriculum">${T('Learn', '学习', 'Học')}</a><i>›</i><a href="#/curriculum/${H.levelCode(id)}">HSK ${id.match(/hsk3c(\d)/)[1]}</a><i>›</i><a href="#/lesson/${id}">${esc(L('Lesson', 'Bài'))} ${pad2(lesson.lessonNo)}</a><i>›</i><b>${T('Workbook', '练习册', 'Sách bài tập')}</b></nav></div>`;
    if (!has) { container.innerHTML = `<div class="lh-page">${crumb}<div class="app-card">📭 ${esc(L('The Workbook content for this lesson has not been added yet.', 'Bài này chưa có nội dung sách bài tập.'))}</div><div class="lh-foot"><a class="lh-btn ghost" href="#/lesson/${id}">${IC.back} ${T('Back to Lesson', '返回课程', 'Về bài học')}</a></div></div>`; return; }
    const groups = groupsOf(id, lesson), started = new Set(H.rd('wbs', id)), done = new Set(H.rd('wbd', id));
    const all = groups.flatMap((g) => g.cards), total = all.length, nDone = all.filter((c) => done.has(c.key)).length, pct = total ? Math.round((nDone / total) * 100) : 0;
    const card = (c) => {
      const st = done.has(c.key) ? 'done' : started.has(c.key) ? 'cont' : 'new';
      const label = st === 'done' ? T('Review', '复习', 'Xem lại') : st === 'cont' ? T('Continue', '继续', 'Tiếp tục') : T('Start Learning', '开始学习', 'Bắt đầu');
      return `<article class="wh-card k-${c.kind} ${st}"><div class="wh-art ${ART[c.kind] ? 'has-art' : ''}"><img src="${ART[c.kind] ? `/assets/lh/${ART[c.kind]}.png` : `/assets/mascot/${MASCOT[c.kind] || MASCOT.default}.png`}" alt="" loading="lazy"></div>
        <div class="wh-b"><h3>${esc(eTxt(c))} ${c.zh ? `<span class="zh">· ${esc(c.zh)}</span>` : ''}</h3>${c.desc ? `<p>${esc(dTxt(c.desc))}<br><span class="zh">${esc(c.desc[1])}</span></p>` : (c.sub ? `<p>${esc(c.sub)}</p>` : '')}
          <div class="wh-act"><a class="lh-btn solid" href="${c.href}" data-wbk="${esc(c.key)}">${label} ${IC.arrow}</a>
            <label class="wh-done"><input type="checkbox" data-wbd="${esc(c.key)}" ${st === 'done' ? 'checked' : ''}> ${esc(L('Done', 'Đã xong'))} <span class="zh">已完成</span></label></div></div></article>`;
    };
    container.innerHTML = `<div class="lh-page">${crumb}
      <section class="lh-banner tb-banner art wb"><img class="lh-banner-m" src="/assets/mascot/practice.png" alt=""><div class="lh-banner-c"><h1>Workbook <span class="zh">· 练习册</span></h1><p class="tb-sub">Lesson ${pad2(lesson.lessonNo)} · <span class="zh">${esc(lesson.titleZh)}</span></p>
          <div class="lh-meta"><span>${nDone} ${esc(L('of', 'trên'))} ${total} ${esc(L('activities completed', 'hoạt động đã xong'))}</span><div class="lh-bar"><i style="width:${pct}%"></i></div><b>${pct}%</b></div></div>
        <div class="lh-banner-r"><a class="lh-btn ghost" href="#/lesson/${id}">⎋ ${T('Save & Exit', '保存并退出', 'Lưu & thoát')}</a></div></section>
      ${groups.map((g) => { const gd = g.cards.filter((c) => done.has(c.key)).length, gp = g.cards.length ? Math.round((gd / g.cards.length) * 100) : 0;
        return `<section class="wh-group"><div class="wh-gh"><span class="lh-n wh-no">${pad2(g.no)}</span><div class="wh-gt"><h2>${esc(eTxt(g))} <span class="zh">· ${esc(g.zh)}</span></h2>${g.desc ? `<p>${esc(dTxt(g.desc))} <span class="zh">${esc(g.desc[1])}</span></p>` : ''}</div>
          <div class="wh-gp"><b>${gd}/${g.cards.length} ${esc(L('completed', 'đã xong'))}</b><div class="lh-bar"><i style="width:${gp}%"></i></div></div></div>
          <div class="wh-cards">${g.cards.map(card).join('')}</div></section>`; }).join('')}
      <div class="lh-foot"><a class="lh-btn ghost" href="#/lesson/${id}">${IC.back} ${T('Back to Lesson', '返回课程', 'Về bài học')}</a><span class="wh-tag">${esc(L('Learn · Practice · Improve', 'Học · Luyện · Tiến bộ'))} <span class="zh">学习 · 练习 · 进步</span></span></div></div>`;
    container.querySelectorAll('[data-wbk]').forEach((a) => a.addEventListener('click', () => H.add('wbs', id, a.dataset.wbk)));
    container.querySelectorAll('[data-wbd]').forEach((cb) => cb.addEventListener('change', () => {
      const k = cb.dataset.wbd, cur = H.rd('wbd', id).filter((x) => x !== k); if (cb.checked) cur.push(k);
      H.wr('wbd', id, cur); if (cb.checked) H.add('wbs', id, k); render(container, id);
    }));
  }

  // How many Workbook activities the learner has finished (used by the lesson hub's progress bar)
  App.wbCounts = function (id, lesson) {
    try { const all = groupsOf(id, lesson).flatMap((g) => g.cards), done = new Set(H.rd('wbd', id)); return { total: all.length, done: all.filter((c) => done.has(c.key)).length }; } catch (e) { return { total: 0, done: 0 }; }
  };

  // open the Workbook at a given section / page:  t1|t2 (Lesson 1)   or   <sectionNo>.<pageId>
  App.wbJump = function (spec) {
    const m = /^t(\d)$/.exec(spec || '');
    if (m && App.wbTab) { App.wbTab(+m[1]); return; }
    const n = /^(\d+)\.(.+)$/.exec(spec || ''); if (!n) return;
    if (App.w2Tab) App.w2Tab(+n[1]);
    setTimeout(() => { const el = document.getElementById('w2c-' + n[2]); const box = el && (el.closest('.wb-body') || el); if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150);
  };
  App.renderWorkbookHub = render;
})();
