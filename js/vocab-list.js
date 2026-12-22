/* vocab-list.js — Vocabulary page as a dictionary-style list.
 * - A→Z by pinyin (or by lesson), search, level filter (HSK 3.0 only)
 * - expand a word: example sentence, note, related grammar (/api/translate), lesson link
 * - per-word stroke practice (Hanzi Writer) and multi-word printable writing sheets
 * Replaces App.renderVocabulary (loaded after app.js). */
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  const VI_CHARS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữự]/i;
  const HAN = /[㐀-鿿豈-﫿]/;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sortKey = (py) => String(py || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-zü]/g, '');

  const PAGE = 60; // rows drawn at a time: keeps the page light on phones
  const state = { all: [], q: '', level: 'ALL', sort: 'az', selected: new Set(), open: new Set(), container: null, limit: PAGE };

  function lessonLabel(v) {
    if (v.lessonNo == null) return String(v.lessonId || 'Other');
    return `Lesson ${v.lessonNo}` + (v.lessonTitleZh ? ` · ${v.lessonTitleZh}` : '') + (v.lessonTitleEn ? ` — ${v.lessonTitleEn}` : '');
  }

  function meaning(v) { return (window.App && window.App.mean) ? window.App.mean(v) : (v.meaningEn || v.meaningVi || ''); }

  function visibleWords() {
    const q = state.q.toLowerCase();
    const list = state.all.filter((v) =>
      (state.level === 'ALL' || v.levelCode === state.level) &&
      (!q || [v.hanzi, v.pinyin, sortKey(v.pinyin), v.meaningEn, v.meaningVi].some((f) => String(f || '').toLowerCase().includes(q))));
    return state.sort === 'az'
      ? list.slice().sort((a, b) => sortKey(a.pinyin).localeCompare(sortKey(b.pinyin)) || a.hanzi.localeCompare(b.hanzi))
      : list.slice().sort((a, b) => String(a.lessonId).localeCompare(String(b.lessonId), undefined, { numeric: true }));
  }

  function rowHtml(v) {
    const open = state.open.has(v.id);
    const checked = state.selected.has(v.id) ? 'checked' : '';
    return `<div class="app-card vl-row" data-id="${esc(v.id)}" style="padding:10px 14px;margin-bottom:8px;cursor:pointer;">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <input type="checkbox" class="vl-check" data-id="${esc(v.id)}" ${checked} aria-label="Select ${esc(v.hanzi)}">
        <span class="vl-hz chinese-text" lang="zh-CN" style="min-width:70px;">${esc(v.hanzi)}</span>
        <span style="color:var(--blue-primary);font-weight:600;min-width:90px;">${esc(v.pinyin)}</span>
        <span style="flex:1;min-width:140px;">${esc(meaning(v))}${v.pos ? ` <em style="color:#64748B;font-size:12px;">${esc(v.pos)}</em>` : ''}</span>
        ${v.lessonNo != null ? `<span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:#F1F5F9;color:#475569;" title="${esc(lessonLabel(v))}">L${esc(v.lessonNo)}</span>` : ''}
        <button type="button" class="vl-audio" data-id="${esc(v.id)}" title="Listen" aria-label="Listen">🔊</button>
        <button type="button" class="vl-toggle" data-id="${esc(v.id)}" aria-expanded="${open}">Details ›</button>
      </div>
    </div>`;
  }

  function listHtml(words) {
    if (!words.length) return '<div class="app-card mascot-empty">' + window.Mascot.img('thinking', 90) + '<span>No words match your search.</span></div>';
    let out = '';
    let last = '';
    const heading = (t) => `<h3 style="margin:16px 0 6px;font-size:18px;font-weight:800;color:var(--coral-primary);">${esc(t)}</h3>`;
    const shown = words.slice(0, state.limit);
    for (const v of shown) {
      const group = state.sort === 'az' ? (sortKey(v.pinyin)[0] || '#').toUpperCase() : lessonLabel(v);
      if (group !== last) {
        if (state.sort === 'lesson') {
          const n = words.filter((w) => lessonLabel(w) === group).length;
          out += heading(`${group}`) + `<div style="margin:-4px 0 6px;color:#64748B;font-size:12px;">${n} word${n === 1 ? '' : 's'}</div>`;
        } else {
          out += heading(group);
        }
        last = group;
      }
      out += rowHtml(v);
    }
    if (words.length > shown.length) {
      out += `<div style="text-align:center;margin:14px 0;"><button type="button" class="btn-canvas-action vl-more">Show more 显示更多 (${shown.length} / ${words.length})</button></div>`;
    }
    return out;
  }

  function levels() {
    return Array.from(new Set(state.all.map((v) => v.levelCode).filter(Boolean))).sort();
  }

  function paint() {
    const words = visibleWords();
    state.container.innerHTML = `
      <div class="page-banner"><div class="banner-inner"><div class="banner-content">
        <h1 class="banner-title">Vocabulary 词汇</h1>
        <p class="banner-subtitle">${state.all.length} words. Open a word for its sentence, grammar and writing practice.</p>
      </div><div class="mascot-hero-avatar"><img src="/assets/mascot/learning.png" alt=""></div></div></div>
      <div class="app-card" style="padding:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;position:sticky;top:0;z-index:5;">
        <input id="vl-search" type="search" value="${esc(state.q)}" placeholder="Search hanzi, pinyin or English" aria-label="Search" style="flex:1;min-width:180px;padding:8px 12px;border:1px solid #E2E8F0;border-radius:8px;">
        <select id="vl-level" aria-label="Level" style="padding:8px;border:1px solid #E2E8F0;border-radius:8px;">
          <option value="ALL">All levels</option>${levels().map((l) => `<option value="${esc(l)}" ${l === state.level ? 'selected' : ''}>${esc(l)}</option>`).join('')}
        </select>
        <select id="vl-sort" aria-label="Sort" style="padding:8px;border:1px solid #E2E8F0;border-radius:8px;">
          <option value="az" ${state.sort === 'az' ? 'selected' : ''}>A → Z (pinyin)</option>
          <option value="lesson" ${state.sort === 'lesson' ? 'selected' : ''}>By lesson</option>
        </select>
        <button type="button" id="vl-selall" class="btn-canvas-action">Select shown</button>
        <button type="button" id="vl-clear" class="btn-canvas-action">Clear</button>
        <button type="button" id="vl-print" class="btn-canvas-action btn-canvas-primary"></button>
        <div id="vl-tip" style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:#6B5B8E;"></div>
      </div>
      <div id="vl-list">${listHtml(words)}</div>`;
    bindToolbar();
    updatePrintButton();
    state.open.forEach((id) => fillDetail(id));
  }

  function repaintList() {
    document.getElementById('vl-list').innerHTML = listHtml(visibleWords());
    state.open.forEach((id) => fillDetail(id));
    updatePrintButton();
  }

  function updatePrintButton() {
    const btn = document.getElementById('vl-print');
    if (!btn) return;
    btn.disabled = state.selected.size === 0;
    btn.textContent = `🖨️ Print writing sheet (${state.selected.size})`;
    const tip = document.getElementById('vl-tip');
    if (tip) tip.innerHTML = state.selected.size ? window.Mascot.img('practice', 44) + `<span>Nice! ${state.selected.size} word(s) ready to practise writing.</span>` : '';
  }

  async function fillDetail(id) {
    const v = state.all.find((x) => x.id === id);
    const box = document.getElementById('vl-detail-' + id);
    if (!v || !box) return;
    let grammar = [];
    try {
      const res = await fetch('/api/translate?text=' + encodeURIComponent(v.exampleZh || v.hanzi));
      if ((res.headers.get('content-type') || '').includes('json')) grammar = (await res.json()).data.grammar || [];
    } catch (e) { /* grammar section stays empty */ }
    const note = v.mnemonicVi && !VI_CHARS.test(v.mnemonicVi) ? v.mnemonicVi : '';
    const exEn = v.exampleEn || (VI_CHARS.test(v.exampleVi || '') ? '' : v.exampleVi);
    const g = grammar.map((x) => `<div style="margin-top:6px;"><strong>${esc(x.pattern)}</strong>
      <span style="font-size:11px;color:#64748B;margin-left:6px;">${esc(x.level || '')}</span>
      ${x.examples.slice(0, 2).map((e) => `<div style="font-size:13px;">${esc(e.zh)} <span style="color:#64748B;">${esc(e.pinyin)}</span></div>`).join('')}</div>`).join('');
    box.innerHTML = `
      <div class="hza-host"></div>
      ${v.exampleZh ? `<div><div style="font-weight:700;font-size:12px;color:#F26B5B;">SENTENCE 例句</div>
        <div style="font-size:16px;">${esc(v.exampleZh)}</div>
        <div style="color:#64748B;font-size:13px;">${esc(v.examplePinyin)}</div>
        ${exEn ? `<div style="font-size:13px;">${esc(exEn)}</div>` : ''}</div>` : ''}
      ${note ? `<div style="margin-top:8px;font-size:13px;"><strong style="color:#F26B5B;font-size:12px;">NOTE</strong><br>${esc(note)}</div>` : ''}
      <div style="margin-top:8px;"><strong style="color:#F26B5B;font-size:12px;">GRAMMAR 相关语法</strong>
        ${g || '<div style="color:#64748B;font-size:13px;">No related grammar point found.</div>'}</div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn-canvas-action vl-write" data-id="${esc(id)}">✍️ Practice writing</button>
        <button type="button" class="btn-canvas-action vl-print-one" data-id="${esc(id)}">🖨️ Print this word</button>
        ${v.lessonId && !/-extra-/.test(v.lessonId) ? `<a class="btn-canvas-action" href="#/lesson/${encodeURIComponent(v.lessonId)}" style="text-decoration:none;">📖 Open lesson</a>` : ''}
      </div>`;
    if (App.hzaMount) App.hzaMount(box.querySelector('.hza-host'), v);
  }

  // Full detail screen for one word (opens when a word row is clicked)
  let screenEl = null, screenPushed = false, popBound = false;
  function closeScreenDom() {
    if (screenEl) { screenEl.remove(); screenEl = null; }
    const stray = document.getElementById('vl-screen'); if (stray) stray.remove();
    document.body.classList.remove('vl-screen-open');
    document.removeEventListener('keydown', onScreenKey);
  }
  function onScreenKey(e) { if (e.key === 'Escape') closeScreen(); }
  // Back button / Esc: close the screen; if we pushed a history entry, go back so the browser Back button stays in sync
  function closeScreen() {
    if (screenPushed) { screenPushed = false; try { history.back(); } catch (e) { /* ignore */ } }
    closeScreenDom();
  }
  function openScreen(v, replace) {
    closeScreenDom();
    const list = visibleWords(), idx = list.findIndex((x) => x.id === v.id);
    const scr = document.createElement('div');
    scr.id = 'vl-screen'; scr.className = 'vl-screen'; scr.setAttribute('data-no-i18n', '');
    scr.innerHTML = `<div class="vl-screen-bar"><button type="button" class="btn-canvas-action" data-vl="back">‹ Back to list</button>
        <span class="vl-screen-nav"><button type="button" class="btn-canvas-action" data-vl="prev" ${idx <= 0 ? 'disabled' : ''}>‹ Prev</button><button type="button" class="btn-canvas-action" data-vl="next" ${idx < 0 || idx >= list.length - 1 ? 'disabled' : ''}>Next ›</button></span></div>
      <div class="vl-screen-body"><div class="app-card vl-screen-head">
        <div class="vl-screen-hz">${esc(v.hanzi)}</div>
        <div><div class="vl-screen-py">${App.hzaPyHtml ? App.hzaPyHtml(v.pinyin) : esc(v.pinyin)} <button type="button" class="vl-audio" data-vl="say" title="Listen">🔊</button></div>
          <div class="vl-screen-mean">${esc(meaning(v))}${v.pos ? ` <em>${esc(v.pos)}</em>` : ''}</div>
          ${v.lessonNo != null ? `<div class="vl-screen-less">${esc(lessonLabel(v))}</div>` : ''}</div></div>
        <div class="app-card" id="vl-detail-${esc(v.id)}" style="padding:16px;">Loading…</div></div>`;
    document.body.appendChild(scr);
    screenEl = scr;
    document.body.classList.add('vl-screen-open');
    document.addEventListener('keydown', onScreenKey);
    scr.addEventListener('click', (e) => {
      const b = e.target.closest('[data-vl]'); if (!b || b.disabled) return;
      const act = b.dataset.vl;
      if (act === 'back') closeScreen();
      else if (act === 'say') App.playAudio(v.hanzi);
      else { const n = list[idx + (act === 'next' ? 1 : -1)]; if (n) openScreen(n, true); }
    });
    if (!screenPushed && !replace) { try { history.pushState({ vlScreen: 1 }, ''); screenPushed = true; } catch (e) { /* ignore */ } }
    if (!popBound) { popBound = true; window.addEventListener('popstate', () => { if (screenEl) { screenPushed = false; closeScreenDom(); } }); }
    scr.scrollTop = 0;
    fillDetail(v.id);
  }

  function toPrintItem(v) { return { char: v.hanzi, pinyin: v.pinyin || '', meaning: meaning(v), pos: v.pos || '', ex: true }; }

  function openWriting(v) {
    const old = document.getElementById('vl-write-modal');
    if (old) old.remove();
    const chars = Array.from(v.hanzi).filter((c) => HAN.test(c));
    const SZ = window.matchMedia && matchMedia('(pointer:coarse)').matches ? 260 : 180; // bigger pad for finger / Apple Pencil
    const overlay = document.createElement('div');
    overlay.id = 'vl-write-modal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:9999;display:flex;align-items:center;justify-content:center;';
    overlay.innerHTML = `<div style="background:#fff;border-radius:16px;padding:20px;max-width:760px;width:94vw;max-height:90vh;overflow:auto;position:relative;">
      <button type="button" id="vl-write-close" aria-label="Close" style="position:absolute;top:8px;right:10px;border:0;background:#F1F5F9;border-radius:50%;width:30px;height:30px;cursor:pointer;">✕</button>
      <h3 style="margin:0 0 4px;">${esc(v.hanzi)} <span style="color:var(--blue-primary);font-size:14px;">${esc(v.pinyin)}</span></h3>
      <div style="color:#64748B;font-size:13px;margin-bottom:12px;">${esc(meaning(v))} — watch the strokes, then press “Write it” and draw each stroke.</div>
      <div id="vl-write-grid" style="display:flex;gap:14px;flex-wrap:wrap;">${chars.map((c, i) => `
        <div style="text-align:center;"><div id="vl-hw-${i}" style="width:${SZ}px;height:${SZ}px;border:1px solid #E2E8F0;border-radius:10px;touch-action:none;"></div>
          <div style="margin-top:6px;display:flex;gap:6px;justify-content:center;">
            <button type="button" class="btn-canvas-action" data-act="anim" data-i="${i}">▶ Watch</button>
            <button type="button" class="btn-canvas-action btn-canvas-primary" data-act="quiz" data-i="${i}">✏️ Write it</button></div></div>`).join('')}</div>
      <div id="vl-write-status" style="margin-top:10px;font-size:13px;color:#475569;">Loading stroke data (needs Internet)…</div></div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.getElementById('vl-write-close').addEventListener('click', () => overlay.remove());
    const status = (t) => { const el = document.getElementById('vl-write-status'); if (el) el.textContent = t; };

    App.loadHanziWriter().then((HW) => {
      const writers = chars.map((c, i) => HW.create(document.getElementById('vl-hw-' + i), c, {
        width: SZ, height: SZ, padding: 10, showOutline: true, strokeColor: '#1E293B', outlineColor: '#CBD5E1',
        highlightColor: '#FF5A5F', drawingColor: '#2563EB',
        onLoadCharDataError: () => status('No stroke data for ' + c + '.'),
      }));
      status('Ready.');
      const grid = document.getElementById('vl-write-grid');
      if (!grid) return;
      grid.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-act]');
        if (!b) return;
        const w = writers[Number(b.dataset.i)];
        if (b.dataset.act === 'anim') w.animateCharacter();
        else w.quiz({ onComplete: () => status('Nice! Stroke order complete ✔') });
      });
    }).catch((err) => status('⚠️ ' + err.message));
  }

  function bindToolbar() {
    const root = state.container;
    root.querySelector('#vl-search').addEventListener('input', (e) => { state.q = e.target.value.trim(); state.limit = PAGE; repaintList(); });
    root.querySelector('#vl-level').addEventListener('change', (e) => { state.level = e.target.value; state.limit = PAGE; repaintList(); });
    root.querySelector('#vl-sort').addEventListener('change', (e) => { state.sort = e.target.value; state.limit = PAGE; repaintList(); });
    root.querySelector('#vl-selall').addEventListener('click', () => { visibleWords().forEach((v) => state.selected.add(v.id)); repaintList(); });
    root.querySelector('#vl-clear').addEventListener('click', () => { state.selected.clear(); repaintList(); });
    root.querySelector('#vl-print').addEventListener('click', () => {
      const items = state.all.filter((v) => state.selected.has(v.id)).map(toPrintItem);
      if (items.length) App.printWritingSheetMulti(items, {});
    });
    const list = root.querySelector('#vl-list');
    list.addEventListener('click', (e) => {
      if (e.target.closest('.vl-more')) { state.limit += PAGE; repaintList(); return; }
      const el = e.target.closest('[data-id]');
      const v = el && state.all.find((x) => x.id === el.dataset.id);
      if (!v) return;
      if (e.target.closest('.vl-check')) return;
      if (e.target.closest('.vl-audio')) App.playAudio(v.hanzi);
      else if (e.target.closest('.vl-write')) openWriting(v);
      else if (e.target.closest('.vl-print-one')) App.printWritingSheetMulti([toPrintItem(v)], {});
      else openScreen(v);
      return;
    });
    list.addEventListener('change', (e) => {
      if (!e.target.classList.contains('vl-check')) return;
      if (e.target.checked) state.selected.add(e.target.dataset.id); else state.selected.delete(e.target.dataset.id);
      updatePrintButton();
    });
  }

  App.renderVocabulary = async function (container) {
    closeScreenDom(); screenPushed = false;
    state.container = container;
    container.innerHTML = '<div class="loading-spinner">Loading vocabulary…</div>';
    try {
      const res = await fetch('/api/vocabulary?limit=all');
      const json = await res.json();
      if (!json.success || !Array.isArray(json.data)) throw new Error(json.error || 'Bad response');
      // HSK 3.0 only (the Standard curriculum is hidden); fall back to all if none are tagged HSK3.
      const hsk3 = json.data.filter((v) => /^HSK3/.test(v.levelCode || ''));
      state.all = hsk3.length ? hsk3 : json.data;
      if (state.level !== 'ALL' && !levels().includes(state.level)) state.level = 'ALL';
      paint();
    } catch (e) {
      container.innerHTML = `<div class="app-card">Could not load vocabulary: ${esc(e.message)}</div>`;
    }
  };
})();
