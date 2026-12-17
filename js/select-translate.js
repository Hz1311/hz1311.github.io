/* select-translate.js — select Chinese text anywhere -> "Translate" button ->
 * panel with word-by-word English meanings (CC-CEDICT, offline, via
 * GET /api/translate) and related grammar points from the app's grammar table.
 * Data: CC-CEDICT, CC BY-SA 4.0 (https://cc-cedict.org). */
(function () {
  'use strict';
  const HAN = /[\u3400-\u9fff\uf900-\ufaff]/;
  const BTN_ID = 'st-button';
  const PANEL_ID = 'st-panel';
  const LEVEL_LABEL = { HSK3_1: 'HSK 1', HSK3_2: 'HSK 2', HSK3_3: 'HSK 3', HSK_1: 'HSK 1', HSK_2: 'HSK 2', HSK_3: 'HSK 3' };

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function selectedText() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
    const node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (node && node.closest && node.closest('input, textarea, [contenteditable="true"], #' + PANEL_ID + ', #' + BTN_ID + ', #dict-frame')) return null;
    const text = sel.toString().replace(/\s+/g, ' ').trim();
    return text && HAN.test(text) ? text : null;
  }

  function removeEl(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function showButton(text) {
    removeEl(BTN_ID);
    const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
    const btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.textContent = 'Translate 翻译';
    btn.style.cssText = 'position:fixed;z-index:9999;padding:6px 12px;border:0;border-radius:8px;' +
      'background:#F26B5B;color:#fff;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);';
    const top = Math.max(8, rect.top - 42);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - 150);
    btn.style.top = top + 'px';
    btn.style.left = left + 'px';
    // Keep the text selection alive when the button is pressed.
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => { removeEl(BTN_ID); openPanel(text); });
    document.body.appendChild(btn);
  }

  function renderWords(words) {
    const rows = words.filter((w) => w.entries.length > 0).map((w) => {
      const meanings = w.entries.map((e) =>
        `<div style="margin-top:2px;"><span style="color:#64748B;">${esc(e.pinyin)}</span>${e.hanviet ? ` <i style="color:#F26B5B;">${esc(e.hanviet)}</i>` : ''} — ${esc(e.defs.join('; '))}</div>`).join('');
      return `<div style="padding:8px 0;border-bottom:1px solid #EEF2F7;"><div style="font-size:20px;font-weight:700;">${esc(w.text)}</div>${meanings}</div>`;
    }).join('');
    return rows || '<div style="color:#64748B;">No dictionary entries found for this selection.</div>';
  }

  function renderGrammar(grammar) {
    if (!grammar.length) return '<div style="color:#64748B;">No related grammar point found in the app.</div>';
    return grammar.map((g) => {
      const ex = g.examples.map((e) =>
        `<div style="margin-top:3px;">${esc(e.zh)}<div style="color:#64748B;font-size:12px;">${esc(e.pinyin)}</div></div>`).join('');
      return `<div style="padding:8px 0;border-bottom:1px solid #EEF2F7;">
        <div><strong style="font-size:16px;">${esc(g.pattern)}</strong>
        <span style="margin-left:6px;font-size:11px;color:#64748B;">${esc(LEVEL_LABEL[g.level] || g.level || '')}</span></div>${ex}</div>`;
    }).join('');
  }

  async function openPanel(text) {
    removeEl(PANEL_ID);
    const panel = document.createElement('aside');
    panel.id = PANEL_ID;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Translation');
    panel.style.cssText = 'position:fixed;z-index:9998;top:0;right:0;height:100vh;width:min(380px,100vw);overflow:auto;' +
      'background:#fff;color:#1E293B;box-shadow:-8px 0 24px rgba(0,0,0,.18);padding:16px;font-size:14px;line-height:1.45;';
    panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <img id="st-mascot" src="/assets/mascot/thinking.png" alt="" style="height:54px;width:auto;flex:none;">
        <div style="font-size:18px;font-weight:700;word-break:break-all;flex:1;">${esc(text)}</div>
        <button type="button" id="st-close" aria-label="Close" style="border:0;background:none;font-size:22px;cursor:pointer;">×</button></div>
      <div id="st-body" style="margin-top:10px;">Translating…</div>`;
    document.body.appendChild(panel);
    const setMascot = (n) => { const m = document.getElementById('st-mascot'); if (m) m.src = '/assets/mascot/' + n + '.png'; };
    document.getElementById('st-close').addEventListener('click', () => removeEl(PANEL_ID));

    const body = document.getElementById('st-body');
    try {
      const res = await fetch('/api/translate?text=' + encodeURIComponent(text));
      const isJson = (res.headers.get('content-type') || '').includes('json');
      if (res.status === 401) { body.textContent = 'Please sign in again, then retry.'; return; }
      if (!isJson) {
        body.textContent = 'Translate service not found (HTTP ' + res.status + '). Restart the server to load the new /api/translate endpoint.';
        return;
      }
      const json = await res.json();
      if (!json.success) throw new Error(json.error || 'Request failed');
      const d = json.data;
      setMascot(d.words.some((w) => w.entries.length) ? 'idea' : 'too_hard');
      if (!d.dictionaryReady) {
        body.textContent = 'Dictionary data is not installed. Run: node --experimental-sqlite db/import-cedict.js';
        return;
      }
      body.innerHTML = `
        <h3 style="margin:8px 0 2px;font-size:13px;text-transform:uppercase;color:#F26B5B;">Meaning 释义</h3>${renderWords(d.words)}
        <h3 style="margin:16px 0 2px;font-size:13px;text-transform:uppercase;color:#F26B5B;">Related grammar 相关语法</h3>${renderGrammar(d.grammar)}
        <p style="margin-top:14px;font-size:11px;color:#64748B;">Word-by-word meanings from
          <a href="https://cc-cedict.org" target="_blank" rel="noopener noreferrer">CC-CEDICT</a> (CC BY-SA 4.0). Not a full-sentence translation.
          <a href="#/dictionary" id="st-hanzii">Look up on Hanzii</a></p>`;
      const link = document.getElementById('st-hanzii');
      if (link) link.addEventListener('click', () => {
        if (window.App) window.App.dictionaryQuery = text;
        removeEl(PANEL_ID);
      });
    } catch (err) {
      console.warn('Translate failed', err);
      body.textContent = 'Could not translate. Please try again.';
    }
  }

  let timer = null;
  function onSelectionChange() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const text = selectedText();
      if (text) showButton(text); else removeEl(BTN_ID);
    }, 250);
  }

  document.addEventListener('selectionchange', onSelectionChange);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { removeEl(PANEL_ID); removeEl(BTN_ID); } });
})();
