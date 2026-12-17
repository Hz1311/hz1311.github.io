// Foundation · Lesson 4 "Vocabulary by Topic 主题词汇": 65 short videos, each one a topic (fruit, meat, money, cooking, colours, body …)
// with its word list. Data: /data/topic-vocab.json (words read off the videos); videos: /video/topics/<nnn>; posters: /assets/topics/<nnn>.jpg.
// Also Lessons 5-7 (same screen, other data): 5 = word families from one character (g2), 6 = word types & combinations (g3), 7 = holidays & time (g4).
// Hooks App.renderLessonDetailScreen for the lesson ids in CFGS (same pattern as foundation2.js).
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.renderLessonDetailScreen) return;
  const CFGS = {
    'foundation-l4': { num: 4, file: '/data/topic-vocab.json', key: 'hanzii_f4_v1', zh: '主题词汇', en: 'Vocabulary by Topic', vi: 'Từ vựng theo chủ đề' },
    'foundation-l5': { num: 5, file: '/data/topic-vocab5.json', key: 'hanzii_f5_v1', zh: '字族词汇', en: 'Word Families', vi: 'Mở rộng từ vựng từ một chữ Hán' },
    'foundation-l6': { num: 6, file: '/data/topic-vocab6.json', key: 'hanzii_f6_v1', zh: '词类与搭配', en: 'Word Types & Combinations', vi: 'Từ loại và cách kết hợp từ' },
    'foundation-l7': { num: 7, file: '/data/topic-vocab7.json', key: 'hanzii_f7_v1', zh: '节日与时间', en: 'Holidays & Time', vi: 'Ngày lễ và thời gian' },
  };
  let cfg = CFGS['foundation-l4'];
  const cache = {};
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
    const load = () => { try { return JSON.parse(localStorage.getItem(cfg.key) || 'null') || {}; } catch (e) { return {}; } };
  const save = (s) => { try { localStorage.setItem(cfg.key, JSON.stringify({ seen: s.seen, known: s.known })); } catch (e) { /* storage blocked */ } };
  const strip = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();

  let box = null, data = null, st = null, loading = false;

  const css = `
.tv-wrap{max-width:1180px;margin:0 auto;padding:8px 4px 40px}
.tv-tools{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:6px 0 16px}
.tv-search{flex:1;min-width:220px;max-width:420px;border:2px solid #DDD6FE;border-radius:999px;padding:10px 16px;font-size:14px;background:#fff;color:#2E1065}
.tv-prog{font-size:13px;color:#5B4B7E;font-weight:700}
.tv-bar{height:8px;border-radius:99px;background:#EDE9FE;overflow:hidden;min-width:140px;flex:0 0 160px}.tv-bar i{display:block;height:100%;background:linear-gradient(90deg,#8B5CF6,#6D28D9)}
.tv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}
.tv-card{position:relative;display:flex;flex-direction:column;text-align:left;border:1px solid #E5DEFA;background:rgba(255,255,255,.92);border-radius:18px;overflow:hidden;cursor:pointer;padding:0;box-shadow:0 6px 18px rgba(124,58,237,.07);transition:transform .12s,box-shadow .12s}
.tv-card:hover{transform:translateY(-3px);box-shadow:0 10px 24px rgba(124,58,237,.16)}
.tv-card img{width:100%;aspect-ratio:4/3;object-fit:cover;object-position:top;display:block;background:#F5F3FF}
.tv-card .tv-b{padding:10px 12px 12px}
.tv-card h4{margin:0;font-size:14.5px;color:#2E1065;line-height:1.3}
.tv-card h4 .no{color:#7C3AED;font-weight:800;margin-right:4px}
.tv-card .zh{font-family:var(--font-chinese);font-size:15px;color:#5B21B6}
.tv-card small{display:block;margin-top:4px;color:#6B5B8E;font-size:12px}
.tv-tick{position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:50%;background:#16A34A;color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px;box-shadow:0 2px 6px rgba(0,0,0,.2)}
.tv-foot{display:flex;justify-content:center;margin-top:22px}
.tv-view{display:grid;grid-template-columns:minmax(260px,380px) 1fr;gap:20px;align-items:start}
.tv-vid{position:sticky;top:12px;background:#0F0B1E;border-radius:20px;overflow:hidden;box-shadow:0 10px 28px rgba(46,16,101,.25)}
.tv-vid video{display:block;width:100%;max-height:78vh;background:#000;object-fit:contain}
.tv-panel{background:rgba(255,255,255,.9);border:1px solid #E5DEFA;border-radius:18px;padding:14px 16px}
.tv-ptop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.tv-ptop h2{margin:0;font-size:22px;color:#2E1065;flex:1;min-width:180px}.tv-ptop h2 .zh{font-family:var(--font-chinese);color:#5B21B6;margin-left:6px}
.tv-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tv-row{display:flex;align-items:center;gap:10px;border:1px solid #EDE9FE;border-radius:14px;padding:8px 10px;background:#fff;min-width:0}
.tv-row.known{background:#F0FDF4;border-color:#BBF7D0}
.tv-snd{flex:0 0 auto;width:34px;height:34px;border-radius:50%;border:0;background:#EDE9FE;cursor:pointer;font-size:15px}
.tv-snd:hover{background:#DDD6FE}
.tv-t{flex:1;min-width:0;cursor:pointer}
.tv-hz{font-family:var(--font-chinese);font-size:20px;font-weight:700;color:#3B0764;overflow-wrap:anywhere}
.tv-hz.ph{font-size:16px}
.tv-py{font-size:13px;color:#7C3AED;font-weight:600}
.tv-mn{font-size:13px;color:#4B3F72;overflow-wrap:anywhere}
.tv-ck{flex:0 0 auto;width:28px;height:28px;border-radius:50%;border:2px solid #C4B5FD;background:#fff;cursor:pointer;color:transparent;font-weight:800;font-size:14px;line-height:1}
.tv-row.known .tv-ck{background:#16A34A;border-color:#16A34A;color:#fff}
.tv-nav{display:flex;justify-content:space-between;gap:10px;margin-top:14px;flex-wrap:wrap}
@media(max-width:820px){.tv-view{grid-template-columns:1fr}.tv-vid{position:static}.tv-vid video{max-height:60vh}.tv-rows{grid-template-columns:1fr}}`;
  const injectCss = () => { if (document.getElementById('tv-css')) return; const s = document.createElement('style'); s.id = 'tv-css'; s.textContent = css; document.head.appendChild(s); };

  const title = (t) => L(t.titleEn, t.titleVi);
  const mean = (w) => L(w.en, w.vi);
  const header = (sub) => `<div class="f1-top"><div><a class="f1-crumb" href="#/curriculum">← ${L('Lessons', 'Bài học')} 课程</a>
    <h1 class="f1-title">${L('Lesson', 'Bài')} ${cfg.num} · ${L(cfg.en, cfg.vi)} <span class="zh">${cfg.zh}</span></h1><p class="f1-sub">${sub}</p></div>
    <img class="f1-mascot" src="/assets/mascot/learning.png" alt=""></div>`;

  function listView() {
    const T = data.topics, q = strip(st.q.trim());
    const shown = !q ? T : T.filter((t) => strip(t.titleVi + ' ' + t.titleEn).includes(q) || t.titleZh.includes(st.q.trim()) || t.words.some((w) => w.hanzi.includes(st.q.trim()) || strip(w.vi + ' ' + w.en + ' ' + w.pinyin).includes(q)));
    const seenN = T.filter((t) => st.seen[t.no]).length;
    const cards = shown.map((t) => `<button class="tv-card" data-no="${t.no}"><img src="/assets/topics/${t.id}.jpg" alt="" loading="lazy">${st.seen[t.no] ? '<span class="tv-tick">✓</span>' : ''}
      <div class="tv-b"><h4><span class="no">${String(t.no).padStart(2, '0')}</span>${esc(title(t))}</h4><span class="zh">${esc(t.titleZh)}</span>
      <small>${t.words.length} ${L('items', 'mục')} · ${Math.floor(t.sec / 60)}:${String(t.sec % 60).padStart(2, '0')}</small></div></button>`).join('');
    return `${header(L(`${T.length} short videos, one topic each. Watch, listen and repeat.`, `${T.length} video ngắn, mỗi video một chủ đề. Xem, nghe và đọc theo.`))}
      <div class="tv-tools"><input class="tv-search" id="tv-q" type="search" value="${esc(st.q)}" placeholder="${esc(L('Search a topic or a word…', 'Tìm chủ đề hoặc từ…'))}">
        <span class="tv-prog">${L('Watched', 'Đã xem')}: ${seenN} / ${T.length}</span><span class="tv-bar"><i style="width:${Math.round(seenN / T.length * 100)}%"></i></span></div>
      ${shown.length ? `<div class="tv-grid">${cards}</div>` : `<p class="f1-note">${L('No topic matches.', 'Không có chủ đề phù hợp.')}</p>`}
      <div class="tv-foot"><button class="f1-btn main" id="tv-finish">🎉 ${L('Finish lesson', 'Hoàn thành bài học')} 完成</button></div>`;
  }

  const wordsOf = (t) => t.words.filter((w) => w.kind !== 'phrase');
  function topicView() { return '<div id="tv-mount"></div>'; }

  const say = (t) => { if (App.playAudio) App.playAudio(t, 'zh-CN', 0.85); };
  function open(no) {
    st.view = 'topic'; st.no = no; st.seen[no] = 1; save(st); draw(); window.scrollTo({ top: 0 });
  }
  let allTimer = [];
  function draw() {
    if (!box) return;
    allTimer.forEach(clearTimeout); allTimer = [];
    const keepQ = document.activeElement && document.activeElement.id === 'tv-q';
    box.innerHTML = `<div class="f1-wrap tv-wrap">${st.view === 'topic' ? topicView() : listView()}</div>`;
    const $ = (s) => box.querySelector(s), $$ = (s) => box.querySelectorAll(s);
    if (st.view === 'topic') {
      const T = data.topics, i = T.findIndex((x) => x.no === st.no), t = T[i];
      const SUB = { 4: ['Learn everyday Chinese through real objects', 'Học tiếng Trung qua đồ vật thật', '从生活物品学习中文'], 5: ['Grow your vocabulary from one character', 'Mở rộng từ vựng từ một chữ Hán', '从一个汉字拓展词汇'],
        6: ['Learn word types and how words combine', 'Học từ loại và cách kết hợp từ', '学习词类与词语搭配'], 7: ['Learn festival names and expressions of time', 'Học tên ngày lễ và cách nói thời gian', '学习节日名称与时间表达'] }[cfg.num];
      const head = `<div class="tp-head"><div class="tp-crumb"><a href="#/curriculum">${L('Lessons', 'Bài học')} 课程</a> › <a href="#" data-back>${L(cfg.en, cfg.vi)} ${cfg.zh}</a> › <b>${esc(title(t))}</b></div>
        <h1>${esc(title(t))} · <span class="zh">${esc(t.titleZh)}</span></h1><p>${esc(L(SUB[0], SUB[1]))} · ${SUB[2]} · ${L('Topic', 'Chủ đề')} ${t.no}/${T.length}</p></div>`;
      App.topicPanel.mount($('#tv-mount'), t, { head, known: st.known, save: () => save(st), prev: i > 0 ? () => open(t.no - 1) : null, next: i < T.length - 1 ? () => open(t.no + 1) : null });
      const bk = $('[data-back]'); if (bk) bk.onclick = (e) => { e.preventDefault(); st.view = 'list'; draw(); window.scrollTo({ top: 0 }); };
    } else {
      $$('.tv-card').forEach((b) => (b.onclick = () => open(+b.dataset.no)));
      const q = $('#tv-q');
      q.oninput = () => { st.q = q.value; const pos = q.selectionStart; draw(); const nq = box.querySelector('#tv-q'); if (nq) { nq.focus(); nq.setSelectionRange(pos, pos); } };
      if (keepQ) q.focus();
      $('#tv-finish').onclick = async () => { try { if (App.completeLesson) await App.completeLesson(cfg.id); if (App.showToast) App.showToast(L(`🎉 Lesson ${cfg.num} complete! 完成！`, `🎉 Đã hoàn thành Bài ${cfg.num}! 完成！`)); } catch (e) { /* ignore */ } };
    }
  }

  async function start(container, lessonId) {
    box = container; injectCss(); cfg = Object.assign({ id: lessonId }, CFGS[lessonId]); data = cache[cfg.file] || null;
    const saved = load(); st = { view: 'list', no: 0, q: '', seen: saved.seen || {}, known: saved.known || {} };
    if (!data) {
      if (loading) return; loading = true;
      container.innerHTML = '<div class="loading-spinner">…</div>';
      try { const r = await fetch(cfg.file); data = cache[cfg.file] = await r.json(); }
      catch (e) { container.innerHTML = `<div class="app-card">${L('Could not load the lesson.', 'Không tải được bài học.')}</div>`; loading = false; return; }
      loading = false;
    }
    if (box === container) draw();
  }

  const origD = App.renderLessonDetailScreen;
  App.renderLessonDetailScreen = function (container) {
    if (this.activeLesson && CFGS[this.activeLesson.id]) { start(container, this.activeLesson.id); return; }
    return origD.apply(this, arguments);
  };
})();
