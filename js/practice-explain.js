/* practice-explain.js — shared "detailed explanation" shown under the feedback of every Practice exercise.
 * Like a language-app answer explanation: the sentence is cut into WORD chips (pinyin above each word); tap a chip to read about that word:
 *   pinyin + hanzi + "means …" (learner's language), part of speech, Hán-Việt (Vietnamese learners), the textbook example sentence of that word,
 *   and for every character of the word: pinyin, meaning, radical, strokes and structure.
 * Word data = the app vocabulary (/api/vocabulary), character data = app dictionary (/api/hanzi/:char), 214 radicals, Make Me a Hanzi (structure).
 * Nothing is invented: a word that is not in the vocabulary falls back to its characters.
 * API: PracticeExplain.attach(host, { text, py, tr, extra, showPy, focus, sel }) / .html(o) / .load(text). */
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const HAN = /[㐀-鿿]/;
  const PUNCT = /[，。？！、；：“”‘’（）…—,.?!;:"'()\s]/;
  const FB = '.lp-fb,.cp-fb,.cp-bfb,.cb-fb,.pm-fb,.fm-fb,.gp-fb,.gp-cfb,.gp-bfb,.gp-efb,.gp-tfb,.vp-ifb,.vp-ffb,.sp-advice';
  const CI = {}; let RAD = null; let DATA = null; let VMAP = null;
  const isVI = () => App.lang === 'VI';
  async function loadStatic() {
    if (!DATA) DATA = await fetch('/data/hanzi-analysis.json').then((r) => r.json()).then((j) => (window.Simp ? window.Simp.clean(j) : j)).catch(() => ({}));
    if (!RAD) { RAD = {}; try { const j = await (await fetch('/api/radicals')).json(); (j.data || []).forEach((r) => { const o = { hv: r.hanviet, m: r.meaningVi, n: r.number }; RAD[r.radical] = o; if (window.Simp) RAD[window.Simp.s(r.radical)] = o; (r.variantForms || []).forEach((v) => { RAD[v] = o; }); }); } catch (e) { /* optional */ } }
    if (!VMAP) { VMAP = new Map(); try { const j = await (await fetch('/api/vocabulary?limit=all')).json(); (j.data || []).forEach((v) => { if (v.hanzi && !VMAP.has(v.hanzi)) VMAP.set(v.hanzi, v); }); } catch (e) { /* optional */ } }
  }
  const charsOf = (t) => [...new Set(Array.from(String(t || '')).filter((c) => HAN.test(c)))].slice(0, 40);
  async function load(text) {
    await loadStatic();
    const need = charsOf(text).flatMap((c) => { const e = DATA[c] || {}; return [c, e.r, e.se, e.ph].filter((x) => x && HAN.test(x)); }).filter((c, i, a) => a.indexOf(c) === i && !(c in CI));
    await Promise.all(need.map((c) => (App.fetchHanziDetail ? App.fetchHanziDetail(c).then((d) => { CI[c] = d || null; }).catch(() => { CI[c] = null; }) : Promise.resolve())));
  }
  const vmean = (v) => (App.mean ? App.mean(v) : (v.meaningVi || v.meaningEn || ''));
  const mean = (ch) => { const r = RAD && RAD[ch]; if (r) return isVI() ? [r.hv, r.m].filter(Boolean).join(' · ') : ((window.RadicalsEn && window.RadicalsEn.radicalEn(r.n)) || ''); const d = CI[ch]; if (d && d.meaningVi) return [isVI() ? d.hanviet : '', d.meaningVi].filter(Boolean).join(' · '); const e = DATA && DATA[ch]; return !isVI() && e ? String(e.d || '').split(/[;,]/)[0].trim() : ''; };
  const TYPE = { pictophonetic: 'Sound + meaning 形声字', pictographic: 'Picture 象形字', ideographic: 'Ideas combined 会意字', indicative: 'Indicative 指事字' };
  const POS = { vi: { 'n.': 'danh từ', 'v.': 'động từ', 'adj.': 'tính từ', 'adv.': 'phó từ', 'pron.': 'đại từ', 'm.': 'lượng từ', 'num.': 'số từ', 'prep.': 'giới từ', 'conj.': 'liên từ', 'part.': 'trợ từ', 'mod.': 'động từ năng nguyện', 'proper noun': 'danh từ riêng', 'num.-m.': 'số lượng từ', 'interj.': 'thán từ' },
    en: { 'n.': 'noun', 'v.': 'verb', 'adj.': 'adjective', 'adv.': 'adverb', 'pron.': 'pronoun', 'm.': 'measure word', 'num.': 'numeral', 'prep.': 'preposition', 'conj.': 'conjunction', 'part.': 'particle', 'mod.': 'modal verb', 'proper noun': 'proper noun', 'num.-m.': 'numeral-measure word', 'interj.': 'interjection' } };
  const T = () => (isVI() ? { means: 'có nghĩa là', pos: 'Từ loại', hv: 'Hán Việt', ex: 'Ví dụ', not: 'Từ này chưa có trong từ vựng của app; xem từng chữ bên dưới.' } : { means: 'means', pos: 'Part of speech', hv: 'Han-Viet', ex: 'Example', not: 'This word is not in the app vocabulary; see its characters below.' });

  function charRow(c, py) {
    const d = CI[c] || {}; const e = (DATA && DATA[c]) || {}; const p = d.pinyin || e.p || ''; const rad = window.Simp ? window.Simp.s((d.radical && d.radical.radical) || e.r || '') : ((d.radical && d.radical.radical) || e.r || '');
    const how = e.t === 'pictophonetic' && e.se && e.ph ? `${esc(TYPE.pictophonetic)}: <span class="pe-m">${esc(e.se)}</span> ${esc(mean(e.se))} + <span class="pe-s">${esc(e.ph)}</span>${CI[e.ph] && CI[e.ph].pinyin ? ` (${esc(CI[e.ph].pinyin)})` : ''}` : e.t && TYPE[e.t] ? esc(TYPE[e.t]) : '';
    return `<div class="pe-c"><b class="pe-h">${esc(c)}</b><div><div>${py && p ? `<i>${esc(p)}</i> ` : ''}${esc(mean(c))}</div><small>${rad && rad !== c ? `Radical 部首: ${esc(rad)}${mean(rad) ? ` (${esc(mean(rad))})` : ''}` : ''}${d.strokeCount ? ` · ${d.strokeCount} strokes 笔画` : ''}</small>${how ? `<small>${how}</small>` : ''}</div></div>`;
  }
  // Cut a text into words (longest match in the app vocabulary); punctuation sticks to the word before it.
  function segment(text) {
    const cs = Array.from(String(text || '')); const out = []; let i = 0;
    while (i < cs.length) {
      if (PUNCT.test(cs[i])) { if (out.length) out[out.length - 1].after += cs[i]; i++; continue; }
      if (!HAN.test(cs[i])) { let j = i; while (j < cs.length && !HAN.test(cs[j]) && !PUNCT.test(cs[j])) j++; out.push({ t: cs.slice(i, j).join(''), v: null, after: '', plain: true }); i = j; continue; }
      let hit = null; for (let n = Math.min(5, cs.length - i); n >= 1; n--) { const w = cs.slice(i, i + n).join(''); if (VMAP && VMAP.has(w)) { hit = { t: w, v: VMAP.get(w) }; break; } }
      if (hit) { out.push({ t: hit.t, v: hit.v, after: '' }); i += Array.from(hit.t).length; } else { out.push({ t: cs[i], v: null, after: '' }); i++; }
    }
    return out.slice(0, 24);
  }
  function card(tok, py, i, on) {
    const L = T(); const v = tok.v; const d = CI[tok.t] || {}; const p = v ? v.pinyin : d.pinyin || (DATA && DATA[tok.t] && DATA[tok.t].p) || '';
    const m = v ? vmean(v) : mean(tok.t); const pos = v && v.pos ? (POS[isVI() ? 'vi' : 'en'][v.pos] || v.pos) : '';
    const exTr = v && v.exampleZh ? (isVI() ? (v.exampleVi || v.exampleEn) : (v.exampleEn || v.exampleVi)) : '';
    const chars = Array.from(tok.t).filter((c) => HAN.test(c));
    return `<div class="pe-card ${on ? 'on' : ''}" data-i="${i}"><div class="pe-ch">${py && p ? `<small>${esc(p)}</small>` : ''}<span><b class="pe-big">${esc(tok.t)}</b> ${m ? `${L.means} <b>${esc(m)}</b>.` : (tok.plain ? '' : esc(L.not))}</span></div>
      ${pos ? `<p><b>${L.pos}:</b> ${esc(pos)}</p>` : ''}${isVI() && v && v.hanviet ? `<p><b>${L.hv}:</b> ${esc(v.hanviet)}</p>` : ''}
      ${v && v.exampleZh ? `<p class="pe-ex"><b>${L.ex}:</b> <span class="cp-hz">${esc(v.exampleZh)}</span>${py && v.examplePinyin ? `<small>${esc(v.examplePinyin)}</small>` : ''}${exTr ? `<small>${esc(exTr)}</small>` : ''}</p>` : ''}
      ${chars.length ? `<div class="pe-g">${chars.map((c) => charRow(c, py)).join('')}</div>` : ''}</div>`;
  }
  function html(o) {
    const toks = segment(o.text); if (!toks.length && !o.extra) return ''; const py = o.showPy !== false;
    let on = o.focus ? toks.findIndex((t) => t.t === o.focus || o.focus.includes(t.t)) : -1; if (on < 0) on = Math.max(0, toks.findIndex((t) => t.v)); if (on < 0) on = 0;
    const head = o.text && (o.text.length > 1 || o.tr) ? `<div class="pe-t"><b class="cp-hz">${esc(String(o.text).slice(0, 80))}</b>${o.py && py ? `<small>${esc(o.py)}</small>` : ''}${o.tr ? `<small>${esc(o.tr)}</small>` : ''}</div>` : '';
    const chips = toks.map((t, i) => { const p = t.v ? t.v.pinyin : (CI[t.t] && CI[t.t].pinyin) || (DATA && DATA[t.t] && DATA[t.t].p) || ''; return `<button type="button" class="pe-chip ${i === on ? 'on' : ''}" data-i="${i}">${py && p ? `<small>${esc(p)}</small>` : ''}<b>${esc(t.t)}${esc(t.after)}</b></button>`; }).join('');
    return `<div class="pe"><h4>💡 Detailed explanation · 详细解析</h4>${head}<div class="pe-chips">${chips}</div><div class="pe-cards">${toks.map((t, i) => card(t, py, i, i === on)).join('')}</div>${o.extra ? `<div class="pe-x">${o.extra}</div>` : ''}</div>`;
  }
  async function attach(host, o) {
    if (!host || !o || !o.text) return; const el = host.querySelector(o.sel || FB); if (!el || el.nextElementSibling && el.nextElementSibling.classList.contains('pe')) return;
    const mark = `${o.text}|${host.innerHTML.length}`; el.dataset.pe = mark;
    await load(o.text);
    const cur = host.querySelector(o.sel || FB); if (!cur || cur.dataset.pe !== mark || (cur.nextElementSibling && cur.nextElementSibling.classList.contains('pe'))) return;
    let h = html(o); if (!h) return; if (window.PracticeI18n) h = window.PracticeI18n.loc(h); cur.insertAdjacentHTML('afterend', h);
  }
  // tap a word chip -> show that word's explanation
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.pe-chip'); if (!b) return; const box = b.closest('.pe'); if (!box) return; const i = b.dataset.i;
    box.querySelectorAll('.pe-chip').forEach((x) => x.classList.toggle('on', x === b)); box.querySelectorAll('.pe-card').forEach((x) => x.classList.toggle('on', x.dataset.i === i));
  });
  App.practiceExplain = { attach, html, load, segment };

  const CSS = `.pe{background:#FBF8FF;border:1.5px solid #E5DEFA;border-radius:18px;padding:12px 14px;margin:10px 0;text-align:left;color:#2D1B4E}.pe h4{margin:0 0 8px;font-size:16px;color:#4C1D95}
  .pe-t{display:flex;flex-direction:column;margin-bottom:8px}.pe-t .cp-hz{font-size:22px}.pe-t small{color:#6B5B8E;font-size:14px}
  .pe-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.pe-chip{display:flex;flex-direction:column;align-items:center;border:2px solid #DDD0FA;border-bottom-width:4px;border-radius:14px;background:#fff;padding:2px 10px 4px;cursor:pointer;color:#2D1B4E}
  .pe-chip small{font-size:11.5px;color:#7C6BA8}.pe-chip b{font-family:var(--font-chinese,inherit);font-size:22px;font-weight:600}.pe-chip.on{border-color:#7C3AED;background:#F1E9FF}.pe-chip.on small{color:#7C3AED}
  .pe-card{display:none;background:#fff;border:1.5px solid #E5DEFA;border-radius:14px;padding:10px 14px}.pe-card.on{display:block}.pe-ch{display:flex;flex-direction:column;margin-bottom:6px}.pe-ch small{color:#7C3AED;font-weight:700;font-size:15px}.pe-big{font-family:var(--font-chinese,inherit);font-size:30px;color:#7C3AED;margin-right:6px}
  .pe-card p{margin:6px 0;font-size:15px;line-height:1.5}.pe-ex small{display:block;color:#6B5B8E}.pe-x{background:#FFF7E6;border-radius:12px;padding:8px 12px;margin-top:10px;font-size:15px;line-height:1.5}
  .pe-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px;margin-top:8px}.pe-c{display:flex;gap:10px;align-items:flex-start;background:#FBF8FF;border-radius:12px;padding:6px 10px}.pe-h{font-family:var(--font-chinese,inherit);font-size:30px;line-height:1.1;color:#2D1B4E}
  .pe-c small{display:block;color:#6B5B8E;font-size:12.5px}.pe-c i{font-style:normal;font-weight:800;color:#7C3AED}.pe-m{background:#FCE7F3;border-radius:6px;padding:0 5px;font-family:var(--font-chinese,inherit)}.pe-s{background:#DBEAFE;border-radius:6px;padding:0 5px;font-family:var(--font-chinese,inherit)}`;
  if (!document.getElementById('pe-style')) { const st = document.createElement('style'); st.id = 'pe-style'; st.textContent = CSS; document.head.appendChild(st); }
})();
