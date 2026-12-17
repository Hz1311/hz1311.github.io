// Radical knowledge: adds a "Radical knowledge" card to each radical's page (#/radicals/N) and a 📖 mark + filter to the
// radical list (#/radicals). Data: GET /api/radicals/knowledge (from "Nội dung app/radical_knowledge.json").
// Wraps App.renderRadicals / App.renderRadicalCharacters the same way radical-writing.js does.
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.renderRadicals || !App.renderRadicalCharacters) return;

  const L = (en, vi) => (App.lang === 'VI' ? vi : en);
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  let cache = null;
  let only = false; // list filter: only radicals that have knowledge

  async function load() {
    if (cache) return cache;
    const res = await fetch('/api/radicals/knowledge', { credentials: 'same-origin' });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'radical knowledge unavailable');
    cache = json.data;
    return cache;
  }

  function figureHtml(e) {
    const shown = e.forms[0]; // simplified form (e.radical is the stored Kangxi glyph and is never displayed)
    const alt = L('Illustration of the ' + shown + ' radical', 'Hình minh họa bộ ' + shown);
    return `<figure class="rk-fig"><button type="button" class="rk-zoom" data-zoom="${esc(e.image)}" data-alt="${esc(alt)}" title="${L('Tap to enlarge', 'Bấm để phóng to')}">
        <img src="${esc(e.image)}" alt="${esc(alt)}" loading="lazy"></button>
      <figcaption>${L('Illustration from the study notes', 'Hình minh họa trong tài liệu')} · ${L('tap to enlarge', 'bấm để phóng to')}</figcaption></figure>`;
  }

  function openZoom(src, alt) {
    const old = document.getElementById('rk-lightbox'); if (old) old.remove();
    const box = document.createElement('div');
    box.id = 'rk-lightbox'; box.className = 'rk-lightbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', alt);
    box.innerHTML = `<img src="${esc(src)}" alt="${esc(alt)}"><button type="button" class="rk-close" aria-label="${L('Close', 'Đóng')}">✕</button>`;
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (ev) => { if (ev.key === 'Escape') close(); };
    box.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
  }

  function cardHtml(e, source) {
    const t = e[App.lang === 'VI' ? 'vi' : 'en'];
    const rows = [
      ['🖼️', L('Shape & origin', 'Hình dạng & nguồn gốc'), t.origin],
      ['💡', L('Meaning', 'Ý nghĩa'), t.meaning],
      ['📍', L('Position in a character', 'Vị trí trong chữ'), t.position],
    ].filter((r) => r[2]);
    const examples = e.examples.map((x) => `<button type="button" class="rk-ex" data-say="${esc(x.c)}" title="${L('Tap to hear', 'Bấm để nghe')}">
        <b class="zh">${esc(x.c)}</b><span class="rk-py">${esc(x.py)}</span><span class="rk-mean">${esc(App.lang === 'VI' ? x.vi : x.en)}</span></button>`).join('');
    const notes = e.notes.map((n) => `<li>${esc(App.lang === 'VI' ? n.vi : n.en)}</li>`).join('');
    return `<div class="app-card rk-card">
      <div class="rk-head"><span class="rk-title">📖 ${L('Radical knowledge', 'Kiến thức bộ thủ')} <span class="zh">部首知识</span></span>
        <span class="rk-forms">${e.forms.map((f) => `<i class="zh">${esc(f)}</i>`).join('')}</span></div>
      <div class="rk-body${e.image ? ' has-fig' : ''}">
        ${rows.length ? `<dl class="rk-rows">${rows.map((r) => `<div><dt>${r[0]} ${r[1]}</dt><dd>${esc(r[2])}</dd></div>`).join('')}</dl>` : '<div></div>'}
        ${e.image ? figureHtml(e) : ''}
      </div>
      <div class="rk-sub">${L('Characters that contain it', 'Chữ có chứa bộ này')}</div>
      <div class="rk-exs">${examples}</div>
      ${notes ? `<ul class="rk-notes"><li class="rk-notes-h">⚠ ${L('Corrections to the source notes', 'Chỉnh so với tài liệu gốc')}</li>${notes}</ul>` : ''}
      <div class="rk-src">${esc(App.lang === 'VI' ? source.note_vi : source.note_en)} ${esc(App.lang === 'VI' ? source.image_note_vi || '' : source.image_note_en || '')} — ${esc(source.title)}</div>
    </div>`;
  }

  // shared with the radical learning page (radical-learn.js)
  App.rkLoad = load;
  App.rkZoom = openZoom;

  const origChars = App.renderRadicalCharacters;
  App.renderRadicalCharacters = async function (container, radicalNumber) {
    await origChars.apply(this, arguments);
    try {
      const k = await load();
      const e = k.entries[radicalNumber];
      const head = container.querySelector('.app-card');
      if (!e || !head || container.querySelector('.rk-card')) return;
      head.insertAdjacentHTML('afterend', cardHtml(e, k.source));
      container.querySelectorAll('.rk-zoom').forEach((b) => b.addEventListener('click', () => openZoom(b.dataset.zoom, b.dataset.alt)));
      container.querySelectorAll('.rk-ex').forEach((b) => b.addEventListener('click', () => { if (App.playAudio) App.playAudio(b.dataset.say, 'zh-CN', 0.85); }));
    } catch (err) { /* optional */ }
  };

  const origList = App.renderRadicals;
  App.renderRadicals = async function (container) {
    await origList.apply(this, arguments);
    try {
      const k = await load();
      const cards = [...container.querySelectorAll('.app-card[onclick*="#/radicals/"]')];
      if (!cards.length || container.querySelector('.rk-filter')) return;
      let have = 0;
      cards.forEach((card) => {
        const m = /#\/radicals\/(\d+)/.exec(card.getAttribute('onclick') || '');
        if (m && k.entries[+m[1]]) { card.dataset.rk = '1'; have += 1; card.insertAdjacentHTML('beforeend', '<div class="rk-mark" title="' + L('Has radical knowledge', 'Có kiến thức bộ thủ') + '">📖</div>'); card.style.position = 'relative'; }
      });
      const grid = cards[0].parentElement;
      const bar = document.createElement('div');
      bar.className = 'rk-filter';
      const apply = () => {
        cards.forEach((c) => { c.style.display = only && !c.dataset.rk ? 'none' : ''; });
        bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.f === 'rk') === only));
      };
      bar.innerHTML = `<button type="button" data-f="all">${L('All radicals', 'Tất cả')} (${cards.length})</button><button type="button" data-f="rk">📖 ${L('With knowledge', 'Có kiến thức')} (${have})</button>`;
      bar.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { only = b.dataset.f === 'rk'; apply(); }));
      grid.parentElement.insertBefore(bar, grid);
      apply();
    } catch (err) { /* optional */ }
  };
})();
