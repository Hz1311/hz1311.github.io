/* exercises-hub.js — the lesson's "03 Exercises 练习" in the Learn section, played with the REAL Practice screens (same question UI,
 * hearts / XP, explanations, resume dialogs) for this lesson.
 *   #/lesson/<id>/exercises       overview: one card per skill (Vocabulary, Characters, Grammar, Listening, Reading, Speaking) + Textbook Review
 *   #/lesson/<id>/ex/<skill>      the Practice screen of that skill, limited to this lesson   (skill = vocab|chars|grammar|listening|reading|speaking|review)
 * Practice modules come from exercises.js (SKILLS); nothing is re-implemented here. */
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.lh) return;
  const H = App.lh, { esc, L, T, pad2, IC } = H;
  const SK = [
    ['vocab', 'vocabPractice', 'Vocabulary', '词汇', 'learning', ['Learn and review the new words.', 'Học và ôn từ mới.'], '学习并复习生词。'],
    ['chars', 'charPractice', 'Characters', '汉字', 'idea', ['Recognise and write the characters.', 'Nhận biết và viết chữ Hán.'], '认读并书写汉字。'],
    ['grammar', 'grammarPractice', 'Grammar', '语法', 'thinking', ['Practise the grammar points.', 'Luyện các điểm ngữ pháp.'], '练习本课语法点。'],
    ['listening', 'listenPractice', 'Listening', '听力', 'listening', ['Train your ears with lesson audio.', 'Luyện nghe với âm thanh bài học.'], '用本课录音训练听力。'],
    ['reading', 'readingPractice', 'Reading', '阅读', 'practice', ['Read sentences and short dialogues.', 'Đọc câu và hội thoại ngắn.'], '阅读句子和短对话。'],
    ['speaking', 'speakingPractice', 'Speaking', '口语', 'hello', ['Speak and get tone feedback.', 'Luyện nói và nhận phản hồi về thanh điệu.'], '开口说并获得声调反馈。'],
  ];
  const crumb = (id, lesson, tail, back) => `<div class="lh-topbar" data-no-i18n>${H.backBtn(back)}<nav class="lh-crumb"><a href="#/curriculum">${T('Learn', '学习', 'Học')}</a><i>›</i><a href="#/curriculum/${H.levelCode(id)}">HSK ${id.match(/hsk3c(\d)/)[1]}</a><i>›</i><a href="#/lesson/${id}">${esc(L('Lesson', 'Bài'))} ${pad2(lesson.lessonNo)}</a><i>›</i>${tail}</nav></div>`;
  const info = (lesson) => { let lv = ''; (App.curriculum || []).forEach((l) => (l.units || []).forEach((u) => (u.lessons || []).forEach((x) => { if (x && x.id === lesson.id) lv = l.code; }))); return { id: lesson.id, no: lesson.lessonNo, zh: lesson.titleZh, en: lesson.titleEn, level: lv }; };

  async function overview(container, id) {
    container.innerHTML = `<div class="loading-spinner">${esc(L('Loading…', 'Đang tải…'))}</div>`;
    let lesson; try { lesson = await H.loadLesson(id); await H.ensureCurriculum(); } catch (e) { container.innerHTML = '<div class="app-card">Lesson not found.</div>'; return; }
    App.activeLesson = lesson;
    const cards = SK.filter((s) => App[s[1]]).map((s) => `<article class="wh-card"><div class="wh-art"><img src="/assets/mascot/${s[4]}.png" alt="" loading="lazy"></div><div class="wh-b"><h3>${esc(s[2])} <span class="zh">· ${s[3]}</span></h3><p>${esc(L(s[5][0], s[5][1]))}<br><span class="zh">${s[6]}</span></p><div class="wh-act"><a class="lh-btn solid" href="#/lesson/${id}/ex/${s[0]}">${T('Start', '开始', 'Bắt đầu')} ${IC.arrow}</a></div></div></article>`);
    if (App.tbQuiz) cards.push(`<article class="wh-card"><div class="wh-art"><img src="/assets/mascot/cheer.png" alt="" loading="lazy"></div><div class="wh-b"><h3>${esc(L('Textbook Review', 'Ôn tập giáo trình'))} <span class="zh">· 课文复习</span></h3><p>${esc(L('Questions on every word, line and grammar point of the Textbook.', 'Câu hỏi cho mọi từ, câu và điểm ngữ pháp của giáo trình.'))}</p><div class="wh-act"><a class="lh-btn solid" href="#/lesson/${id}/ex/review">${T('Start', '开始', 'Bắt đầu')} ${IC.arrow}</a></div></div></article>`);
    container.innerHTML = `<div class="lh-page">${crumb(id, lesson, `<b>${T('Exercises', '练习', 'Luyện tập')}</b>`, `#/lesson/${id}`)}
      <section class="lh-banner tb-banner art ex"><div class="lh-banner-c"><h1>Exercises <span class="zh">· 练习</span></h1><p class="tb-sub">Lesson ${pad2(lesson.lessonNo)} · <span class="zh">${esc(lesson.titleZh)}</span></p><p class="lh-en">${esc(L('Practice with the same questions as the Practice section.', 'Luyện tập với bộ câu hỏi giống phần Practice.'))}</p></div><div class="lh-banner-r"></div></section>
      <section class="wh-group"><div class="wh-cards">${cards.join('')}</div></section>
      <div class="lh-foot"><a class="lh-btn ghost" href="#/lesson/${id}">${IC.back} ${T('Back to Lesson', '返回课程', 'Về bài học')}</a></div></div>`;
  }

  async function play(container, id, skill) {
    container.innerHTML = `<div class="loading-spinner">${esc(L('Loading…', 'Đang tải…'))}</div>`;
    let lesson; try { lesson = await H.loadLesson(id); await H.ensureCurriculum(); } catch (e) { container.innerHTML = '<div class="app-card">Lesson not found.</div>'; return; }
    App.activeLesson = lesson;
    const back = `#/lesson/${id}/exercises`, s = SK.find((x) => x[0] === skill);
    if (skill === 'review' && App.tbQuiz) {
      container.innerHTML = `<div class="lh-page">${crumb(id, lesson, '<a href="' + back + '">' + T('Exercises', '练习', 'Luyện tập') + '</a><i>›</i><b>' + esc(L('Textbook Review', 'Ôn tập giáo trình')) + '</b>', back)}<section class="tb-card"><div class="tb-card-h"><span class="tb-ic">✔</span><b>${esc(L('Textbook Review', 'Ôn tập giáo trình'))} <span class="zh">课文复习</span></b></div><p class="tbq-note">${esc(App.tbQuiz.coverLine(App.tbQuiz.build(lesson).cover))}</p><div id="ex-rev"></div></section></div>`;
      App.tbQuiz.mount(container.querySelector('#ex-rev'), App.tbQuiz.build(lesson).qs, {}); return;
    }
    if (!s || !App[s[1]]) { location.replace(back); return; }
    container.innerHTML = `<div class="lh-page">${crumb(id, lesson, '<a href="' + back + '">' + T('Exercises', '练习', 'Luyện tập') + '</a><i>›</i><b>' + esc(s[2]) + ' ' + s[3] + '</b>', back)}<div id="ex-embed"></div></div>`;
    const go = () => { location.hash = back; };
    App[s[1]].mount(container.querySelector('#ex-embed'), { lessons: [info(lesson)], lessonId: lesson.id, lesson, loading: false, error: null, onLesson() {}, onOverview: go, onAll: go });
  }
  App.renderExercisesHub = (container, id, sub, skill) => (sub === 'ex' ? play(container, id, skill) : overview(container, id));
})();
