// Radicals 部首: stroke-order viewer (animation, stroke by stroke, trace-and-check quiz) and printable writing sheets,
// for each radical, each character of a radical, and a whole radical's character list.
// Adds buttons on top of App.renderRadicals / App.renderRadicalCharacters; the stroke viewer reuses App.vpLoadStrokes (Hanzi Writer).
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.renderRadicals) return;
  const API = (typeof API_BASE !== 'undefined' && API_BASE) || '/api';
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const getJson = async (path) => { const r = await fetch(`${API}${path}`); const j = await r.json(); return j.success ? j.data : []; };
  let cache = { radicals: null, chars: {} };
  const meaningOf = (o) => (o && o.meaningEn) || '';

  // ------------------------------------------------------------------ stroke viewer (modal)
  function closeModal() { const m = document.getElementById('rw-modal'); if (m) m.remove(); document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') closeModal(); }
  App.rwOpen = function (char, pinyin, meaning) {
    closeModal();
    const m = document.createElement('div');
    m.id = 'rw-modal'; m.className = 'rw-overlay';
    m.innerHTML = `<div class="rw-box" role="dialog" aria-label="Writing ${esc(char)}">
      <button class="rw-x" onclick="window.App.rwClose()" aria-label="Close">✕</button>
      <div class="rw-head"><span class="rw-big">${esc(char)}</span><div><div class="rw-py">${esc(pinyin || '')}</div><div class="rw-mean">${esc(meaning || '')}</div></div></div>
      <div class="rw-stage"><div id="vp-writer" class="vp-writer rw-writer"></div></div>
      <div id="vp-stroke-info" class="vp-stroke-info">Loading strokes…</div>
      <div class="rw-btns"><button onclick="window.App.rwReplay()">▶ Replay 重播</button><button onclick="window.App.rwQuiz()">✍ Trace it 描写</button>
        <button onclick="window.App.rwSay('${esc(char)}')">🔊 Listen</button><button onclick="window.App.rwPrint('${esc(char)}')">🖨️ Print writing 打印练字</button></div>
      <div id="rw-status" class="rw-status"></div>
      <div id="vp-stroke-seq" class="vp-stroke-seq"></div></div>`;
    m.addEventListener('click', (e) => { if (e.target === m) closeModal(); });
    document.body.appendChild(m);
    document.addEventListener('keydown', onKey);
    App._rwMeta = { char, pinyin, meaning };
    App.vpLoadStrokes(char);
  };
  App.rwClose = closeModal;
  App.rwReplay = () => { const s = document.getElementById('rw-status'); if (s) s.textContent = ''; if (App._vpWriter) { App._vpWriter.cancelQuiz && App._vpWriter.cancelQuiz(); App._vpWriter.animateCharacter(); } };
  App.rwQuiz = () => {
    const w = App._vpWriter, s = document.getElementById('rw-status'); if (!w) return;
    if (s) s.textContent = 'Draw the strokes in order 请按笔顺描写';
    w.quiz({ onMistake: () => { if (s) { s.style.color = '#DC2626'; s.textContent = '✗ Wrong stroke, try again'; } },
      onCorrectStroke: (d) => { if (s) { s.style.color = '#16A34A'; s.textContent = `✓ Correct! ${d.strokesRemaining} stroke(s) left`; } },
      onComplete: () => { if (s) { s.style.color = '#16A34A'; s.textContent = '🎉 Well done! 写对了！'; } } });
  };
  App.rwSay = (c) => { if (App.playAudio) App.playAudio(c); };
  App.rwPrint = (c) => { const m = App._rwMeta || {}; App.printWritingSheetMulti([{ char: c, pinyin: m.pinyin || '', meaning: m.meaning || '' }], { annotated: true, title: '' }); };
  App.rwPrintList = (list, title) => { if (!list.length) return; App.printWritingSheetMulti(list, { annotated: true, title: title || '' }); };

  // ------------------------------------------------------------------ buttons on the cards
  const btns = (char, py, mean) => `<div class="rw-card-btns"><button type="button" class="rw-mini" title="Watch the stroke order 看笔顺" data-rw="write">✍ Write</button><button type="button" class="rw-mini" title="Print a writing sheet 打印练字" data-rw="print">🖨 Print</button></div>`;
  function attach(card, char, py, mean) {
    if (!card || card.querySelector('.rw-card-btns')) return;
    card.insertAdjacentHTML('beforeend', btns(char, py, mean));
    card.querySelectorAll('[data-rw]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (b.dataset.rw === 'write') App.rwOpen(char, py, mean);
      else App.rwPrintList([{ char, pinyin: py || '', meaning: mean || '' }], '');
    }));
  }

  const origList = App.renderRadicals;
  App.renderRadicals = async function (container) {
    await origList.apply(this, arguments);
    try {
      if (!cache.radicals) cache.radicals = await getJson('/radicals');
      const by = {}; cache.radicals.forEach((r) => { by[r.number] = r; });
      container.querySelectorAll('.app-card[onclick*="#/radicals/"]').forEach((card) => {
        const m = /#\/radicals\/(\d+)/.exec(card.getAttribute('onclick') || ''); const r = m && by[+m[1]];
        if (r) attach(card, r.radical, r.pinyin, meaningOf(r));
      });
    } catch (e) { /* optional */ }
  };

  const origChars = App.renderRadicalCharacters;
  App.renderRadicalCharacters = async function (container, radicalNumber) {
    await origChars.apply(this, arguments);
    try {
      if (!cache.radicals) cache.radicals = await getJson('/radicals');
      const radical = cache.radicals.find((r) => r.number === radicalNumber);
      const chars = cache.chars[radicalNumber] || (cache.chars[radicalNumber] = await getJson(`/radicals/${radicalNumber}/characters`));
      const by = {}; chars.forEach((c) => { by[c.char] = c; });
      container.querySelectorAll('.app-card[onclick*="#/hanzi/"]').forEach((card) => {
        const m = /#\/hanzi\/([^'"]+)/.exec(card.getAttribute('onclick') || ''); const ch = m && decodeURIComponent(m[1]); const c = ch && by[ch];
        if (c) attach(card, c.char, c.pinyin, meaningOf(c));
      });
      // header: write / print the radical itself, and print every character of this radical
      const head = container.querySelector('.app-card');
      if (head && radical && !head.querySelector('.rw-head-btns')) {
        const list = chars.map((c) => ({ char: c.char, pinyin: c.pinyin || '', meaning: meaningOf(c) }));
        const box = document.createElement('div');
        box.className = 'rw-head-btns';
        box.innerHTML = `<button type="button" class="rw-btn" data-h="write">✍ Write the radical 看笔顺</button><button type="button" class="rw-btn" data-h="printr">🖨️ Print radical 打印部首</button>${list.length ? `<button type="button" class="rw-btn main" data-h="printall">🖨️ Print all ${list.length} characters 打印全部</button>` : ''}`;
        head.appendChild(box);
        box.querySelector('[data-h="write"]').onclick = () => App.rwOpen(radical.radical, radical.pinyin, meaningOf(radical));
        box.querySelector('[data-h="printr"]').onclick = () => App.rwPrintList([{ char: radical.radical, pinyin: radical.pinyin || '', meaning: meaningOf(radical) }], '');
        const pa = box.querySelector('[data-h="printall"]'); if (pa) pa.onclick = () => App.rwPrintList(list, `Radical ${radical.radical}`);
      }
    } catch (e) { /* optional */ }
  };
})();
