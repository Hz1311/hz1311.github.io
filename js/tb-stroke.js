/* tb-stroke.js — "Stroke Order 笔顺" card for the Textbook › Vocabulary screen, and printing of writing-practice sheets.
 *   App.tbStroke.html()            the (empty) card; App.tbStroke.mount(root, hanzi) fills it:
 *       a Hanzi Writer stroke-order animation (replay, 0.5x/1x/2x), one tab per character of the word, and the step-by-step
 *       picture strip (stroke 1, 1+2, 1+2+3 …) drawn from the same stroke data. Needs the Hanzi Writer library / data (Internet).
 *   App.tbStroke.print(words, title) opens the existing printable 田字格 worksheet (App.printWritingSheetMulti) for the given
 *       vocabulary items: every character of every word, plus the whole word for compounds (same rule as the old vocabulary panel). */
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);
  const HAN = /[㐀-鿿]/;
  const cjk = (s) => Array.from(String(s || '')).filter((c) => HAN.test(c));
  const dataCache = {};

  async function strokeData(HW, ch) {
    if (!dataCache[ch]) dataCache[ch] = HW.loadCharacterData(ch).catch(() => null);
    return dataCache[ch];
  }
  function stepSvg(strokes, k) {
    const paths = strokes.map((d, i) => `<path d="${d}" fill="${i < k ? '#2D1B4E' : i === k ? '#F43F5E' : '#E5DEF7'}"/>`).join('');
    return `<svg viewBox="0 0 1024 1024" width="100%" height="100%" aria-hidden="true"><g transform="scale(1,-1) translate(0,-900)">${paths}</g></svg>`;
  }

  function html() { return `<section class="ts-card" id="tb-stroke"></section>`; }

  async function mount(root, hanzi) {
    if (!root) return;
    const chars = [...new Set(cjk(hanzi))];
    if (!chars.length) { root.innerHTML = ''; return; }
    const st = root._ts && root._ts.hanzi === hanzi ? root._ts : (root._ts = { hanzi, idx: 0, speed: 1, token: 0 });
    const token = ++st.token, ch = chars[Math.min(st.idx, chars.length - 1)];
    root.innerHTML = `<div class="tb-card-h"><span class="tb-ic">✍</span><b>${esc(L('Stroke Order', 'Thứ tự nét'))} <span class="zh">笔顺</span></b></div>
      ${chars.length > 1 ? `<div class="ts-tabs">${chars.map((c, i) => `<button type="button" class="ts-tab zh ${c === ch ? 'on' : ''}" data-ts="char" data-i="${i}">${esc(c)}</button>`).join('')}</div>` : ''}
      <div class="ts-stage"><div class="ts-box" id="ts-box"><span class="ts-load">…</span></div>
        <div class="ts-ctrl"><button type="button" class="lh-btn solid" data-ts="replay">▶ ${esc(L('Replay', 'Xem lại'))} <span class="zh">重播</span></button>
          <div class="ts-speed" role="group" aria-label="Speed">${[0.5, 1, 2].map((s) => `<button type="button" class="${st.speed === s ? 'on' : ''}" data-ts="speed" data-s="${s}">${s}x</button>`).join('')}</div></div></div>
      <div class="ts-info" id="ts-info">${esc(L('Loading stroke data…', 'Đang tải dữ liệu nét…'))}</div><div class="ts-steps" id="ts-steps"></div>`;
    const box = root.querySelector('#ts-box'), info = root.querySelector('#ts-info'), steps = root.querySelector('#ts-steps');
    root.onclick = (e) => {
      const b = e.target.closest('[data-ts]'); if (!b) return;
      if (b.dataset.ts === 'char') { st.idx = +b.dataset.i; mount(root, hanzi); }
      else if (b.dataset.ts === 'speed') { st.speed = +b.dataset.s; mount(root, hanzi); }
      else if (b.dataset.ts === 'replay' && st.writer) { try { st.writer.cancelQuiz(); st.writer.hideCharacter(); st.writer.animateCharacter(); } catch (er) { /* ignore */ } }
      else if (b.dataset.ts === 'step' && st.writer) { try { st.writer.hideCharacter(); st.writer.animateCharacter(); } catch (er) { /* ignore */ } }
    };
    try {
      const HW = await App.loadHanziWriter(); if (token !== st.token) return;
      const data = await strokeData(HW, ch); if (token !== st.token) return;
      if (!data || !data.strokes) throw new Error('nodata');
      box.innerHTML = '';
      st.writer = HW.create(box, ch, { width: 220, height: 220, padding: 10, showOutline: true, strokeColor: '#2D1B4E', outlineColor: '#E5DEF7', highlightColor: '#7C3AED',
        strokeAnimationSpeed: st.speed, delayBetweenStrokes: 350 / st.speed });
      st.writer.animateCharacter();
      info.innerHTML = `<b class="zh">${esc(ch)}</b> · ${data.strokes.length} ${esc(L('strokes', 'nét'))} <small>${esc(L('Watch the order, then copy it.', 'Xem thứ tự nét rồi viết theo.'))}</small>`;
      steps.innerHTML = data.strokes.map((_, k) => `<figure class="ts-step"><span class="ts-fig">${stepSvg(data.strokes, k)}</span><figcaption>${k + 1}</figcaption></figure>`).join('');
    } catch (e) {
      box.innerHTML = '';
      info.textContent = L('⚠ Stroke animation needs an Internet connection (Hanzi Writer data).', '⚠ Cần Internet để xem hoạt hình nét (dữ liệu Hanzi Writer).');
    }
  }

  // Printable worksheet — reuses the existing 田字格 sheet (settings modal: grid style + rows).
  function print(words, title) {
    const seen = new Set(), chars = [];
    for (const w of words || []) { // one block per word, written as a whole (今天, not 今 + 天)
      const word = cjk(w.hanzi).join('');
      if (!word || seen.has(word)) continue; seen.add(word);
      chars.push({ char: word, pinyin: w.pinyin || '', meaning: App.mean ? App.mean(w) : (w.meaningEn || ''), isWord: word.length > 1, pos: w.pos || '', ex: true });
    }
    if (!chars.length) { if (App.showToast) App.showToast(L('No characters to print.', 'Không có chữ để in.')); return; }
    if (!App.printWritingSheetMulti) return;
    App.printWritingSheetMulti(chars, title ? { title } : null);
  }

  App.tbStroke = { html, mount, print };
})();
