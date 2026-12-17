// Shared "topic" panel: video on the left; on the right a word card (title, filter pills, progress, selected word)
// and a grid of word cards; below it a writing-sheet bar and Previous / Play all / Next buttons.
// Used by topic-vocab.js (Foundation lessons 4-7) and by the Xiaoyu's Bonus Content card (bonus-topics.js).
//   App.topicPanel.mount(root, topic, o)   o = { known:{hanzi:1}, save(), head:'<html>', prev:fn|null, next:fn|null, nextLabel, prevLabel, onKnownChange(), titleEn, titleVi }
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
  const say = (t) => { if (App.playAudio) App.playAudio(t, 'zh-CN', 0.85); };

  const css = `
.tp-head h1{margin:0;font-size:30px;color:#2E1065}.tp-head h1 .zh{color:#5B21B6}.tp-head p{margin:4px 0 12px;color:#5B4B7E;font-size:14px}
.tp-crumb{font-size:13px;color:#7C3AED;margin-bottom:6px}.tp-crumb a{color:#7C3AED;text-decoration:none;font-weight:700}
.tp-grid{display:grid;grid-template-columns:minmax(240px,340px) minmax(0,1fr);gap:18px;align-items:start}
.tp-vid{position:sticky;top:12px;background:#0F0B1E;border-radius:20px;overflow:hidden;box-shadow:0 10px 28px rgba(46,16,101,.25)}
.tp-vid video{display:block;width:100%;max-height:78vh;background:#000;object-fit:contain}
.tp-card{background:rgba(255,255,255,.92);border:1px solid #E5DEFA;border-radius:20px;padding:14px 16px;box-shadow:0 6px 18px rgba(124,58,237,.07)}
.tp-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.tp-ic{width:34px;height:34px;border-radius:50%;background:#EDE9FE;display:grid;place-items:center;font-size:18px}
.tp-top h2{margin:0;font-size:19px;color:#2E1065;flex:1;min-width:160px}.tp-pill{border:1px solid #DDD6FE;background:#fff;color:#5B21B6;border-radius:999px;padding:5px 14px;font-weight:700;font-size:13px;cursor:pointer}
.tp-pill.on{background:#7C3AED;border-color:#7C3AED;color:#fff}
.tp-mascot{width:64px;height:64px;object-fit:contain}
.tp-prog{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;margin:10px 0}.tp-prog em{font-style:normal;font-weight:800;color:#2E1065}
.tp-bar{height:9px;border-radius:99px;background:#EDE9FE;overflow:hidden;grid-column:1/-1}.tp-bar i{display:block;height:100%;background:linear-gradient(90deg,#8B5CF6,#6D28D9);border-radius:99px}
.tp-feat{display:flex;align-items:center;gap:14px;background:#FAF5FF;border:1px solid #EDE9FE;border-radius:16px;padding:10px 16px;margin-bottom:12px;flex-wrap:wrap}
.tp-feat .hz{font-family:var(--font-chinese);font-size:40px;font-weight:700;color:#DC2626;line-height:1.1}.tp-feat .py{font-weight:700;color:#334155}.tp-feat .mn{color:#475569}
.tp-words{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.tp-w{position:relative;display:flex;align-items:center;gap:10px;border:1px solid #EDE9FE;background:#fff;border-radius:16px;padding:10px 12px;cursor:pointer;text-align:left;font:inherit;min-width:0}
.tp-w:hover{border-color:#C4B5FD}.tp-w.sel{border:2px solid #7C3AED;box-shadow:0 0 0 3px #EDE9FE}.tp-w.known{background:#F0FDF4}
.tp-w .hz{font-family:var(--font-chinese);font-size:26px;font-weight:700;color:#DC2626;white-space:nowrap;flex:none;max-width:100%}.tp-w.ph .hz{font-size:16px;white-space:normal;color:#3B0764}
.tp-w .tx{display:flex;flex-direction:column;min-width:0;flex:1}.tp-w .py{font-size:13px;font-weight:700;color:#334155;overflow-wrap:anywhere}.tp-w .mn{font-size:12.5px;color:#64748B;overflow-wrap:anywhere}
.tp-spk{flex:none;width:30px;height:30px;border-radius:50%;border:0;background:#EDE9FE;color:#6D28D9;cursor:pointer;font-size:13px}
.tp-ck{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid #C4B5FD;background:#fff;color:transparent;cursor:pointer;font-weight:800;font-size:12px;line-height:1;padding:0}
.tp-w.known .tp-ck{background:#16A34A;border-color:#16A34A;color:#fff}
.tp-bar2{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.tp-bar2 button{flex:1 1 180px;border:1px solid #DDD6FE;background:rgba(255,255,255,.9);color:#5B21B6;font-weight:800;border-radius:999px;padding:11px 18px;cursor:pointer;font-size:15px}
.tp-nav{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;flex-wrap:wrap}.tp-nav button{border-radius:999px;padding:11px 20px;font-weight:800;cursor:pointer;font-size:14px;border:1px solid #C4B5FD;background:#fff;color:#5B21B6}
.tp-nav button.main{background:linear-gradient(90deg,#8B5CF6,#6D28D9);border-color:#6D28D9;color:#fff;padding:13px 30px}.tp-nav button:disabled{opacity:.4;cursor:default}
.tp-empty{padding:18px;text-align:center;color:#64748B}
@media(max-width:820px){.tp-grid{grid-template-columns:1fr}.tp-vid{position:static}.tp-vid video{max-height:60vh}}`;
  const injectCss = () => { if (document.getElementById('tp-css')) return; const s = document.createElement('style'); s.id = 'tp-css'; s.textContent = css; document.head.appendChild(s); };

  const mean = (w) => L(w.en, w.vi || w.en);
  function rightHtml(t, o, st) {
    const total = t.words.length, known = t.words.filter((w) => o.known[w.hanzi]).length;
    const list = t.words.map((w, k) => ({ w, k })).filter((x) => st.filter !== 'todo' || !o.known[x.w.hanzi]);
    const cur = t.words[st.sel] || t.words[0];
    const cards = list.map(({ w, k }) => `<div class="tp-w ${w.kind === 'phrase' ? 'ph' : ''} ${k === st.sel ? 'sel' : ''} ${o.known[w.hanzi] ? 'known' : ''}" data-k="${k}" role="button" tabindex="0">
      <span class="hz">${esc(w.hanzi)}</span><span class="tx"><span class="py">${esc(w.pinyin)}</span><span class="mn">${esc(mean(w))}</span></span>
      <button type="button" class="tp-spk" data-say="${k}" aria-label="${esc(L('Listen', 'Nghe'))}">🔊</button><button type="button" class="tp-ck" data-know="${k}" title="${esc(L('I know this word', 'Tôi đã nhớ từ này'))}">✓</button></div>`).join('');
    return `<div class="tp-top"><span class="tp-ic">🎯</span><h2>${total} ${esc(L('Essential Words', 'Từ cần học'))} · ${total}个必学词</h2>
        <button type="button" class="tp-pill ${st.filter === 'all' ? 'on' : ''}" data-f="all">${esc(L('All', 'Tất cả'))} 全部</button><button type="button" class="tp-pill ${st.filter === 'todo' ? 'on' : ''}" data-f="todo">${esc(L('Not learned', 'Chưa nhớ'))} 未学习</button>
        <img class="tp-mascot" src="/assets/mascot/learning.png" alt=""></div>
      <div class="tp-prog"><span></span><em>${known}/${total}</em><div class="tp-bar"><i style="width:${total ? Math.round(100 * known / total) : 0}%"></i></div></div>
      <div class="tp-feat"><span class="hz">${esc(cur.hanzi)}</span><div><div class="py">${esc(cur.pinyin)}</div><div class="mn">${esc(mean(cur))}</div></div><button type="button" class="tp-spk" data-say="${t.words.indexOf(cur)}" aria-label="${esc(L('Listen', 'Nghe'))}">🔊</button></div>
      ${cards ? `<div class="tp-words">${cards}</div>` : `<div class="tp-empty">${esc(L('You know every word here. Great!', 'Bạn đã nhớ hết các từ ở đây. Tuyệt!'))}</div>`}`;
  }

  function mount(root, t, o) {
    injectCss();
    const st = { filter: 'all', sel: 0 };
    const wordsOf = (x) => x.words.filter((w) => w.kind !== 'phrase');
    root.innerHTML = `${o.head || ''}<div class="tp-grid"><div class="tp-vid"><video controls playsinline preload="metadata" poster="/assets/topics/${t.id}.jpg" src="/video/topics/${t.id}"></video></div>
      <div><div class="tp-card" data-right></div>
      <div class="tp-bar2"><button type="button" data-save>🗂 <span data-savet>${esc(L('Save to Flashcards', 'Lưu vào thẻ từ'))} · 加入闪卡</span></button><button type="button" data-all>▶ ${esc(L('Play all', 'Nghe tất cả'))} · 全部播放</button><button type="button" data-print>🖨 ${esc(L('Writing sheet', 'Phiếu tập viết'))} · 练习册</button></div></div></div>
      <div class="tp-nav"><button type="button" data-prev ${o.prev ? '' : 'disabled'}>← ${esc(o.prevLabel || L('Previous Topic', 'Chủ đề trước'))} · 上一主题</button>
        <button type="button" class="main" data-practice>✎ ${esc(L('Practice These Words', 'Luyện tập các từ này'))} · 练习这些词</button>
        <button type="button" data-next ${o.next ? '' : 'disabled'}>${esc(o.nextLabel || L('Next Topic', 'Chủ đề tiếp'))} · 下一主题 →</button></div>`;
    const right = root.querySelector('[data-right]'), v = root.querySelector('video');
    let timers = [];
    const draw = () => {
      right.innerHTML = rightHtml(t, o, st);
      right.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { st.filter = b.dataset.f; draw(); }; });
      right.querySelectorAll('[data-say]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); say(t.words[+b.dataset.say].hanzi); }; });
      right.querySelectorAll('[data-know]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const w = t.words[+b.dataset.know]; if (o.known[w.hanzi]) delete o.known[w.hanzi]; else o.known[w.hanzi] = 1; if (o.save) o.save(); if (o.onKnownChange) o.onKnownChange(); draw(); }; });
      right.querySelectorAll('.tp-w').forEach((c) => { c.onclick = () => { st.sel = +c.dataset.k; say(t.words[st.sel].hanzi); draw(); }; });
    };
    draw();
    root.querySelector('[data-all]').onclick = () => { if (v) v.pause(); timers.forEach(clearTimeout); timers = t.words.map((w, k) => setTimeout(() => say(w.hanzi), k * 1500)); };
    root.querySelector('[data-print]').onclick = () => { if (App.tbStroke) App.tbStroke.print(wordsOf(t).map((w) => ({ hanzi: w.hanzi, pinyin: w.pinyin, meaningEn: w.en, meaningVi: w.vi })), L(t.titleEn, t.titleVi)); };
    // Save to Flashcards = bookmark every word of the topic ("Saved" tab of the Vocabulary page, key vh_bookmarks)
    const lessonOf = (id) => { const n = parseInt(id, 10); return n <= 65 ? 'foundation-l4' : n <= 110 ? 'foundation-l5' : n <= 119 ? 'foundation-l6' : 'foundation-l7'; };
    const lesson = lessonOf(t.id), ids = wordsOf(t).map((w) => 'v-FOUNDATION-' + lesson + '-' + w.hanzi);
    const getMarks = () => { try { return JSON.parse(localStorage.getItem('vh_bookmarks') || '[]') || []; } catch (e) { return []; } };
    const saveBtn = root.querySelector('[data-save]'), saveTxt = () => { const m = new Set(getMarks()); saveBtn.querySelector('[data-savet]').textContent = ids.every((x) => m.has(x)) ? L('Saved to Flashcards ✓', 'Đã lưu vào thẻ từ ✓') + ' · 已加入' : L('Save to Flashcards', 'Lưu vào thẻ từ') + ' · 加入闪卡'; };
    saveTxt();
    saveBtn.onclick = () => {
      const m = new Set(getMarks()), all = ids.every((x) => m.has(x));
      ids.forEach((x) => (all ? m.delete(x) : m.add(x)));
      try { localStorage.setItem('vh_bookmarks', JSON.stringify([...m])); } catch (e) { /* storage blocked */ }
      saveTxt();
      if (!all && App.showToast) App.showToast(L('Saved. Open Vocabulary › Saved to review them.', 'Đã lưu. Vào Từ vựng › Đã lưu để ôn.'));
    };
    root.querySelector('[data-practice]').onclick = () => {
      if (App.vocabPractice) App.vocabPractice.wantMode = 'meaning';
      App.practiceDeepLink = { tab: 'vocab', lessonId: lesson };
      window.location.hash = '#/practice';
    };
    if (o.prev) root.querySelector('[data-prev]').onclick = o.prev;
    if (o.next) root.querySelector('[data-next]').onclick = o.next;
    window.addEventListener('hashchange', () => { timers.forEach(clearTimeout); if (v) v.pause(); }, { once: true });
    return { video: v, stop: () => timers.forEach(clearTimeout) };
  }

  App.topicPanel = { mount };
})();
