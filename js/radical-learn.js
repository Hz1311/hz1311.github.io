// Radical learning page (#/radicals and #/radicals/book/<kangxi number>): a tab strip of the radicals from the study notes,
// and for the selected one the explanation, the illustration, example characters and related words from the app's vocabulary.
// Data: GET /api/radicals/knowledge (text + pictures from the notes), /api/radicals (pinyin, strokes), /api/vocabulary.
// The old 214-radical browser stays available at #/radicals/all.
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.rkLoad) return;

  const L = (en, vi) => (App.lang === 'VI' ? vi : en);
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  let radicals = null;
  let vocab = null;

  async function getRadicals() {
    if (radicals) return radicals;
    const res = await fetch('/api/radicals', { credentials: 'same-origin' });
    const json = await res.json();
    radicals = json.success ? Object.fromEntries(json.data.map((r) => [r.number, r])) : {};
    return radicals;
  }

  async function getVocab() {
    if (vocab) return vocab;
    try {
      const res = await fetch('/api/vocabulary?limit=all', { credentials: 'same-origin' });
      const json = await res.json();
      vocab = json.success ? json.data : [];
    } catch (e) { vocab = []; }
    return vocab;
  }

  const glyphOf = (e) => (e.forms && e.forms[0]) || e.radical;
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  // "Bộ nhân" -> "Nhân" for Vietnamese learners; English learners get the pinyin
  const shortName = (e, r) => (App.lang === 'VI' ? cap(String(e.book_name || '').replace(/^Bộ\s+/i, '')) : (r && r.pinyin) || '');

  function description(e) {
    const t = e[App.lang === 'VI' ? 'vi' : 'en'];
    return [t.origin, t.meaning, t.position].filter(Boolean).join(' ');
  }

  function exampleTile(x) {
    const n = Array.from(x.c).length; // a few examples are two- or three-character words (饭馆, 鸳鸯)
    return `<button type="button" class="rl-ex${n > 1 ? ' long' : ''}" data-say="${esc(x.c)}" title="${L('Tap to hear', 'Bấm để nghe')}">
      <b class="zh">${esc(x.c)}</b><span class="rl-chip" data-no-i18n>${esc(x.py)} · ${esc(App.lang === 'VI' ? x.vi : x.en)}</span></button>`;
  }

  function relatedHtml(words) {
    if (!words.length) return `<div class="rl-empty">${L('No related words in your course yet.', 'Chưa có từ liên quan trong chương trình học.')}</div>`;
    return words.map((w) => `<div class="rl-word"><div><b class="zh">${esc(w.hanzi)}</b><span class="rl-wm" data-no-i18n> · ${esc(w.pinyin)} · ${esc(App.mean(w))}</span></div>
      <button type="button" class="rl-play" data-say="${esc(w.hanzi)}" aria-label="${L('Listen', 'Nghe')}">▶</button></div>`).join('');
  }

  function navBtn(e, r, dir) {
    if (!e) return '<span></span>';
    const label = L('Radical', 'Bộ') + ' ' + shortName(e, r);
    return `<a class="rl-next ${dir}" href="#/radicals/book/${e.book_no}">${dir === 'prev' ? '‹ ' : ''}${esc(label)}${dir === 'next' ? ' ›' : ''}</a>`;
  }

  App.renderRadicalLearn = async function (container, number) {
    container.innerHTML = `<div class="loading-spinner">${L('Loading radicals…', 'Đang tải bộ thủ…')}</div>`;
    try {
      const [k, R] = await Promise.all([App.rkLoad(), getRadicals()]);
      const order = k.list; // the notes' own order (1..60); the URL carries the book number, because 王 and 玉 share a radical number
      let idx = number ? order.findIndex((e) => e.book_no === number) : 0;
      if (idx < 0) idx = 0;
      const e = order[idx];
      const r = R[e.number] || {};
      const glyph = glyphOf(e);
      const name = shortName(e, r);
      const strokes = r.strokes && glyph === r.radical ? ` · ${r.strokes} ${L('strokes', 'nét')}` : '';
      const title = L(`Radical ${name}`, `Bộ ${name}`);
      const notes = e.notes.map((n) => `<li>${esc(App.lang === 'VI' ? n.vi : n.en)}</li>`).join('');
      const src = k.source;

      container.innerHTML = `<div class="rl-page">
        <nav class="rl-crumb" aria-label="breadcrumb"><a href="#/">🏠</a><span>›</span><a href="#/radicals">${L('Radicals', 'Bộ thủ')} <span class="zh">部首</span></a><span>/</span><b>${esc(title)}</b><span>›</span></nav>
        <h1 class="rl-h1"><i></i>${L('Chinese radicals', 'Bộ thủ tiếng Trung')} · <span class="zh">汉字部首</span></h1>
        <div class="rl-tabs" role="tablist">${order.map((o) => `<a role="tab" aria-selected="${o === e}" class="rl-tab${o === e ? ' on' : ''}" href="#/radicals/book/${o.book_no}"><span class="zh">${esc(glyphOf(o))}</span> ${esc(shortName(o, R[o.number]))}</a>`).join('')}</div>
        <section class="rl-card">
          <div class="rl-main">
            <div class="rl-title"><h2>${esc(title)} · <span class="zh">${esc(glyph)}</span></h2><span class="rl-pill" data-no-i18n>${esc(r.pinyin || '')}${strokes}</span></div>
            <p class="rl-desc" data-no-i18n>${esc(description(e)) || `<span class="rl-muted">${L('The notes give no explanation for this radical.', 'Tài liệu không có phần giải thích cho bộ này.')}</span>`}</p>
            <div class="rl-row">
              ${e.picture ? `<button type="button" class="rl-pic" data-full="${esc(e.image || e.picture)}" data-alt="${esc(L('Illustration of the ' + glyph + ' radical', 'Hình minh họa bộ ' + glyph))}" title="${L('Tap to see the full picture from the notes', 'Bấm để xem hình đầy đủ trong tài liệu')}">
                <img src="${esc(e.picture)}" alt="${esc(L('Illustration of the ' + glyph + ' radical', 'Hình minh họa bộ ' + glyph))}"><span class="rl-forms zh">${e.forms.map(esc).join(' · ')}</span></button>` : ''}
              <div class="rl-exs">${e.examples.map(exampleTile).join('')}</div>
            </div>
          </div>
          <aside class="rl-related"><h3>📖 ${L('Related words', 'Từ liên quan')}</h3><div id="rl-words"><div class="rl-empty">…</div></div></aside>
        </section>
        ${notes ? `<ul class="rk-notes rl-notes"><li class="rk-notes-h">⚠ ${L('Corrections to the source notes', 'Chỉnh so với tài liệu gốc')}</li>${notes}</ul>` : ''}
        <div class="rl-nav">${navBtn(order[idx - 1], R[(order[idx - 1] || {}).number], 'prev')}<a class="rl-all" href="#/radicals/all">${L('All 214 radicals', 'Xem tất cả 214 bộ thủ')}</a>${navBtn(order[idx + 1], R[(order[idx + 1] || {}).number], 'next')}</div>
        <p class="rk-src">${esc(App.lang === 'VI' ? src.note_vi : src.note_en)} ${esc(App.lang === 'VI' ? src.image_note_vi || '' : src.image_note_en || '')} — ${esc(App.lang === 'VI' ? src.title : '214 Chinese Radicals – Meanings and Usage (study notes “60 common radicals”)')}</p>
      </div>`;

      container.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', () => { if (App.playAudio) App.playAudio(b.dataset.say, 'zh-CN', 0.85); }));
      const pic = container.querySelector('.rl-pic');
      if (pic && App.rkZoom) pic.addEventListener('click', () => App.rkZoom(pic.dataset.full, pic.dataset.alt));
      const tabs = container.querySelector('.rl-tabs');
      const on = tabs && tabs.querySelector('.rl-tab.on');
      if (on) tabs.scrollLeft = Math.max(0, on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2);

      getVocab().then((v) => {
        const box = container.querySelector('#rl-words');
        if (!box) return;
        box.innerHTML = relatedHtml(window.RadicalWords ? window.RadicalWords.pickRelated(v, e.examples.map((x) => x.c), 4) : []);
        box.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', () => { if (App.playAudio) App.playAudio(b.dataset.say, 'zh-CN', 0.85); }));
      });
    } catch (err) {
      container.innerHTML = `<div class="app-card">${L('Could not load the radicals.', 'Không tải được bộ thủ.')} <a href="#/radicals/all">${L('Open the list of 214 radicals', 'Mở danh sách 214 bộ thủ')}</a></div>`;
    }
  };
})();
