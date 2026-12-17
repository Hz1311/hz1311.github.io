// Character analysis card 字形分析 for the Vocabulary page: structure (meaning part + sound part), sound clue,
// origin and an editable memory tip. Data: /data/hanzi-analysis.json (Make Me a Hanzi, built by scripts/build-hanzi-analysis.js).
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const HAN = /[㐀-鿿豈-﫿]/;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let DATA = null, loading = null;
  const load = () => DATA ? Promise.resolve(DATA) : (loading = loading || fetch('/data/hanzi-analysis.json').then((r) => r.json()).then((j) => (DATA = j)).catch(() => (DATA = {})));
  const LS = {
    get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* blocked */ } },
  };
  const short = (d) => String(d || '').split(/[;,]/)[0].trim();
  const LAYOUT = { '⿰': 'left – right', '⿱': 'top – bottom', '⿲': 'left – middle – right', '⿳': 'top – middle – bottom', '⿴': 'enclosed', '⿵': 'surrounded from above', '⿶': 'surrounded from below',
    '⿷': 'surrounded from the left', '⿸': 'surrounded from the top-left', '⿹': 'surrounded from the top-right', '⿺': 'surrounded from the bottom-left', '⿻': 'overlapping' };
  const TYPE = { pictophonetic: 'sound + meaning', ideographic: 'meaning combination', pictographic: 'picture', indicative: 'indicative', 'ideographic-compound': 'meaning combination' };

  // ---- pinyin: split into initial / final / tone to compare the sound part with the whole character ----
  const TONE = { 'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4], 'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4], 'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4],
    'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4], 'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4], 'ǖ': ['ü', 1], 'ǘ': ['ü', 2], 'ǚ': ['ü', 3], 'ǜ': ['ü', 4] };
  const INIT = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
  function parts(py) {
    let tone = 5, base = '';
    Array.from(String(py || '').split(/\s*\/\s*/)[0].trim().toLowerCase()).forEach((c) => { if (TONE[c]) { base += TONE[c][0]; tone = TONE[c][1]; } else base += c; });
    const ini = INIT.find((i) => base.startsWith(i) && base.length > i.length) || '';
    return { ini, fin: base.slice(ini.length), tone, base };
  }
  function soundClue(phPy, chPy) {
    const a = parts(phPy), b = parts(chPy);
    if (!a.base || !b.base) return null;
    let note;
    const finEq = a.fin.replace(/^[iuü]/, '') === b.fin.replace(/^[iuü]/, '') || a.fin === b.fin;
    if (a.base === b.base && a.tone === b.tone) note = 'Same sound — read it just like the sound part.';
    else if (a.base === b.base) note = 'Same syllable, different tone.';
    else if (a.fin === b.fin && a.tone === b.tone) note = 'Same final and tone — only the initial differs.';
    else if (a.fin === b.fin) note = 'Same final — the initial and tone differ.';
    else if (finEq && a.tone === b.tone) note = 'Similar final and the same tone.';
    else if (a.tone === b.tone) note = 'Same tone, but the sound has drifted.';
    else if (a.ini === b.ini) note = 'Same initial — the rest has drifted.';
    else note = 'The sound has drifted a lot — treat it as a loose hint.';
    return { a, b, note };
  }
  // tone contour drawn next to the pinyin (flat / rising / dipping / falling / neutral dot) + underlined initial
  const CONTOUR = { 1: 'M2 4 L26 4', 2: 'M2 14 L26 3', 3: 'M2 5 Q10 17 14 15 T26 3', 4: 'M2 3 L26 15', 5: '' };
  const toneSvg = (t) => `<svg class="hza-tone" viewBox="0 0 28 18" width="28" height="18" aria-hidden="true">${t === 5 ? '<circle cx="14" cy="9" r="2.5" fill="currentColor"/>' : `<path d="${CONTOUR[t]}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`}</svg>`;
  function pyHtml(py) {
    const first = String(py || '').split(/\s*\/\s*/)[0].trim(), p = parts(first);
    const u = first.slice(0, p.ini.length), rest = first.slice(p.ini.length);
    return `<span class="hza-pyw">${u ? `<u>${esc(u)}</u>` : ''}${esc(rest)}${toneSvg(p.tone)}</span>`;
  }
  App.hzaPyHtml = pyHtml;
  const toneName = (t) => (t === 5 ? 'neutral' : ['1st', '2nd', '3rd', '4th'][t - 1]);

  function compCard(role, c, e) {
    const cls = role === 'meaning' ? 'hza-meaning' : role === 'sound' ? 'hza-sound' : 'hza-plain';
    const label = role === 'meaning' ? 'Meaning part' : role === 'sound' ? 'Sound part' : 'Component';
    return `<div class="hza-comp ${cls}"><span class="hza-tag">${label}</span><div class="hza-comp-ch">${esc(c)}</div>
      <div class="hza-comp-py">${e && e.p ? pyHtml(e.p) : ''}</div><div class="hza-comp-def">${esc(short(e && e.d) || (e && e.h) || '')}</div></div>`;
  }

  function story(ch, e, d) {
    const se = e.se && d[e.se], ph = e.ph && d[e.ph];
    let origin;
    if (e.t === 'pictophonetic') {
      origin = `A sound + meaning character: <b>${esc(e.se)}</b>${se ? ` (${esc(short(se.d) || e.h)})` : e.h ? ` (${esc(e.h)})` : ''} hints at the meaning, and <b>${esc(e.ph)}</b>${ph ? ` (${esc(ph.p)})` : ''} hints at the sound.`;
    } else if (e.t === 'pictographic') origin = `A picture of a thing${e.h ? ': ' + esc(e.h) : ''}.`;
    else if (e.t === 'ideographic' || e.t === 'indicative') origin = `${e.t === 'indicative' ? 'An abstract idea shown by a mark' : 'Two ideas combined'}${e.h ? ': ' + esc(e.h) : ''}.`;
    else origin = e.h ? esc(e.h) : 'No origin note in the data for this character.';
    let draft = '';
    if (e.t === 'pictophonetic' && se && ph) draft = `${e.se} (${short(se.d) || e.h}) points to the meaning and ${e.ph} (${ph.p}) points to the sound: ${ch} is read ${e.p || ''} and means “${short(e.d)}”.`;
    else if (e.h) draft = `${ch} (${e.p || ''}) = “${short(e.d)}”. ${e.h}.`;
    return { origin, draft };
  }

  function charCard(ch, d) {
    const e = d[ch];
    if (!e) return `<div class="hza-card"><div class="hza-head"><div class="hza-glyph">${esc(ch)}</div><div><div class="hza-py">${esc(ch)}</div><div class="hza-def">No analysis data for this character.</div></div></div></div>`;
    const comps = Array.from(e.dec || '').filter((c) => HAN.test(c) && c !== '？');
    const layout = LAYOUT[(e.dec || '')[0]] || '';
    const ctype = TYPE[e.t] || '';
    const roles = (c) => (c === e.se ? 'meaning' : c === e.ph ? 'sound' : 'plain');
    const compHtml = comps.length ? comps.map((c) => compCard(roles(c), c, d[c])).join('<span class="hza-plus">+</span>')
      : `<div class="hza-note">This is a basic character; it is not split into smaller parts.</div>`;
    const clue = e.t === 'pictophonetic' && e.ph && d[e.ph] ? soundClue(d[e.ph].p, e.p) : null;
    const clueHtml = clue ? `<div class="hza-clue"><div class="hza-sub">Sound clue <span>${esc(e.ph)} → ${esc(ch)}</span></div>
        <div class="hza-row"><span class="hza-lab">Pinyin</span><span class="hza-pys"><b>${pyHtml(d[e.ph].p)}</b> <i>→</i> <b>${pyHtml(e.p)}</b></span></div>
        <div class="hza-same">${clue.a.tone === clue.b.tone ? 'same tone' : 'tone ' + toneName(clue.a.tone) + ' → ' + toneName(clue.b.tone)}</div>
        <div class="hza-row"><span class="hza-lab">Compare</span><span class="hza-cmp">initial ${esc(clue.a.ini || '∅')} → ${esc(clue.b.ini || '∅')} · final ${esc(clue.a.fin)} → ${esc(clue.b.fin)} · tone ${toneName(clue.a.tone)} → ${toneName(clue.b.tone)}</span></div>
        <div class="hza-note">${esc(clue.note)}</div></div>` : '';
    const s = story(ch, e, d), key = 'hza_note_' + ch, saved = LS.get(key);
    const legend = e.t === 'pictophonetic' ? `<span class="hza-lg m">■ Meaning part ${esc(e.se)}</span><span class="hza-lg s">■ Sound part ${esc(e.ph)}</span>` : '';
    return `<div class="hza-card" data-ch="${esc(ch)}">
      <div class="hza-head">
        <div class="hza-glyphbox"><div class="hza-glyph" id="hza-g-${esc(ch)}">${esc(ch)}</div><button type="button" class="hza-replay" data-act="replay" title="Watch the strokes">⟳</button></div>
        <div class="hza-info"><div class="hza-py">${e.p ? pyHtml(e.p) : ''} <button type="button" class="hza-say" data-act="say" title="Listen">🔊</button></div>
          <div class="hza-def">${esc(e.d)}</div><div class="hza-legend">${legend}</div></div>
      </div>
      <div class="hza-cols">
        <div><div class="hza-sub">Structure <span>${esc(ctype)}${layout ? ' · ' + esc(layout) : ''}</span></div><div class="hza-comps">${compHtml}</div></div>
        ${clueHtml}
      </div>
      <div class="hza-sub">Story <span>origin from the character data · memory tip is your own</span></div>
      <div class="hza-story">
        <div class="hza-box"><div class="hza-boxh">📖 Origin <small>from the data</small></div><div>${s.origin}</div></div>
        <div class="hza-box tip"><div class="hza-boxh">✨ Memory tip <small class="warn">self-made, not history</small></div>
          <textarea rows="3" data-key="${esc(key)}" placeholder="Write your own picture or story to remember this character…">${esc(saved)}</textarea>
          ${s.draft ? `<button type="button" class="hza-use" data-act="use" data-draft="${esc(s.draft)}">↓ Use this draft</button>` : ''}</div>
      </div></div>`;
  }

  // mount the analysis for every Chinese character of a word; tabs when the word has several characters
  App.hzaMount = async function (host, v) {
    if (!host) return;
    const d = await load();
    const chars = [...new Set(Array.from(v.hanzi || '').filter((c) => HAN.test(c)))];
    if (!chars.length) { host.innerHTML = ''; return; }
    const draw = (i) => {
      host.innerHTML = `<div class="hza-wrap"><div class="hza-title">Character analysis <em>字形分析</em></div>
        ${chars.length > 1 ? `<div class="hza-tabs">${chars.map((c, k) => `<button type="button" class="${k === i ? 'on' : ''}" data-act="tab" data-i="${k}">${esc(c)}</button>`).join('')}</div>` : ''}
        ${charCard(chars[i], d)}</div>`;
    };
    draw(0);
    host.onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      e.stopPropagation();
      const card = b.closest('.hza-card'), ch = card && card.dataset.ch;
      if (b.dataset.act === 'tab') draw(Number(b.dataset.i));
      else if (b.dataset.act === 'say') App.playAudio(ch);
      else if (b.dataset.act === 'use') { const ta = card.querySelector('textarea'); ta.value = b.dataset.draft; LS.set(ta.dataset.key, ta.value); }
      else if (b.dataset.act === 'replay') {
        const g = card.querySelector('.hza-glyph'); if (!g || !App.loadHanziWriter) return;
        App.loadHanziWriter().then((HW) => { g.innerHTML = ''; const w = HW.create(g, ch, { width: 110, height: 110, padding: 6, strokeColor: '#334155', outlineColor: '#E2E8F0', highlightColor: '#F43F5E', strokeAnimationSpeed: 1, delayBetweenStrokes: 200 }); w.animateCharacter(); })
          .catch(() => { g.textContent = ch; });
      }
    };
    host.oninput = (e) => { const ta = e.target.closest('textarea[data-key]'); if (ta) LS.set(ta.dataset.key, ta.value); };
  };
})();
