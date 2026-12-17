// "Từ vựng theo chủ đề" (Foundation Lesson 4 topic videos) placed inside Xiaoyu's Bonus Content 小语的彩蛋
// of the matching HSK 3.0 lessons. Data: /data/topic-vocab.json, videos: /video/topics/NNN.
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const L = (en, vi) => (App.lang === 'VI' && vi ? vi : en);

  // lesson id -> topic ids (by theme of the lesson). Topics not listed here (036 animals, 011 hotel, 022 ID papers, 018 personality, 027 accounting,
  // 028 construction tools, 044 factory, 051 devices) have no fitting lesson and stay only in Foundation Lesson 4.
  const MAP = {
    'hsk3c1-l3': ['038'],
    'hsk3c1-l5': ['050'],
    'hsk3c1-l6': ['024', '064'],
    'hsk3c1-l8': ['007', '049', '045', '030', '012', '031', '040'],
    'hsk3c1-l10': ['001', '003', '009', '017', '060', '033', '034', '048'],
    'hsk3c1-l12': ['013', '057'],
    'hsk3c1-l13': ['023', '032', '037'],
    'hsk3c1-l14': ['015'],
    'hsk3c2-l2': ['021', '042', '061'],
    'hsk3c2-l3': ['035', '043'],
    'hsk3c2-l4': ['006', '041', '020', '014'],
    'hsk3c2-l5': ['005', '025', '010', '063', '058', '019', '046', '052', '059'],
    'hsk3c2-l6': ['016', '029'],
    'hsk3c2-l7': ['056'],
    'hsk3c2-l11': ['002', '004', '008', '055', '047', '054', '065', '053'],
    'hsk3c2-l13': ['026', '039', '062']
  };
  // Foundation Lessons 5-7 (word families, word types, holidays & time) placed by theme too
  const MORE = {
    'hsk3c1-l1': ['067', '095'], 'hsk3c1-l3': ['068', '100', '081'], 'hsk3c1-l4': ['073', '096', '114', '115', '118'],
    'hsk3c1-l5': ['124'], 'hsk3c1-l6': ['098', '116'], 'hsk3c1-l7': ['088', '107', '122'], 'hsk3c1-l9': ['072', '102', '079', '123'],
    'hsk3c1-l10': ['075', '097'], 'hsk3c1-l11': ['083', '106'], 'hsk3c1-l12': ['125'], 'hsk3c1-l13': ['104'],
    'hsk3c1-l14': ['112'], 'hsk3c1-l15': ['080', '113'],
    'hsk3c2-l2': ['085', '094', '089', '090', '119'], 'hsk3c2-l5': ['087', '108'], 'hsk3c2-l6': ['070', '109', '103'],
    'hsk3c2-l7': ['091', '093'], 'hsk3c2-l8': ['071', '099', '074', '111'], 'hsk3c2-l10': ['076', '077', '078'],
    'hsk3c2-l11': ['069', '092', '082', '105'], 'hsk3c2-l12': ['086', '117'], 'hsk3c2-l13': ['066', '101', '110'],
    'hsk3c2-l14': ['084', '120', '121']
  };
  Object.keys(MORE).forEach((k) => { MAP[k] = (MAP[k] || []).concat(MORE[k]); });
  App.bonusTopicMap = MAP;

  let data = null, fam = {};
  const IS_LESSON = /^hsk3c[12]-l\d+$/;
  const load = async () => {
    if (data) return data;
    const files = ['topic-vocab.json', 'topic-vocab5.json', 'topic-vocab6.json', 'topic-vocab7.json'];
    const parts = await Promise.all(files.map((f) => fetch('/data/' + f).then((r) => { if (!r.ok) throw new Error('topic data'); return r.json(); })));
    data = { topics: [].concat(...parts.map((d) => d.topics)) };
    try { fam = (await (await fetch('/data/lesson-families.json')).json()).lessons || {}; } catch (e) { fam = {}; }
    return data;
  };
  const topicsOf = (id) => ((data && data.topics) || []).filter((t) => (MAP[id] || []).includes(t.id)).sort((a, b) => MAP[id].indexOf(a.id) - MAP[id].indexOf(b.id));

  const css = `.bt-card{margin-top:16px}.bt-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
.bt-tab{border:1px solid #DDD6FE;background:#fff;border-radius:999px;padding:6px 12px;font-weight:700;font-size:13px;cursor:pointer;color:#5B21B6}
.bt-tab.on{background:#7C3AED;border-color:#7C3AED;color:#fff}.bt-tab small{opacity:.7;font-weight:600}
.bt-play{border:0;background:#7C3AED;color:#fff;border-radius:999px;padding:3px 10px;font-weight:700;font-size:12px;cursor:pointer;margin-left:6px}.bt-fv video{width:100%;border-radius:12px;background:#000;max-height:50vh;margin-bottom:8px}
.bt-fx{background:linear-gradient(135deg,#F5F3FF,#FDF2F8)}.bt-fxh{display:flex;gap:12px;align-items:center}.bt-fxh h3{margin:0;font-size:22px}.bt-fxh p{margin:2px 0 0;color:#64748B;font-size:13px}.bt-red{color:#DC2626}
.bt-fxg{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,8fr);gap:16px;align-items:start;margin-top:6px}
.bt-fxv video{width:100%;border-radius:16px;background:#000;max-height:60vh;display:block}.bt-novid{padding:30px 14px;text-align:center;color:#64748B;background:#fff;border-radius:16px;border:1px dashed #DDD6FE}
.bt-wr{background:#fff;border:1px solid #EDE9FE;border-radius:18px;padding:12px 16px}.bt-wr h4{margin:0 0 8px;font-size:15px;color:#5B21B6}.bt-wsel{color:#DC2626;font-size:18px;margin-left:6px}
.bt-writers{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px;min-height:60px}.bt-wcell{width:120px;height:120px;border:2px solid #C4B5FD;border-radius:14px;background:#fff}
.bt-wbtns{display:flex;gap:8px;flex-wrap:wrap}.bt-wnote{display:block;color:#94A3B8;margin-top:6px}.bt-wc.sel{border-color:#7C3AED;box-shadow:0 0 0 2px #DDD6FE}
.bt-spot{display:flex;gap:16px;align-items:center;background:#fff;border:1px solid #EDE9FE;border-radius:18px;padding:12px 16px}
.bt-big{font-size:72px;line-height:1;color:#DC2626;border:2px solid #FECACA;background:#FEF2F2;border-radius:14px;padding:8px 18px}.bt-lab{font-weight:800;color:#5B21B6;margin-bottom:4px}
.bt-sp{font-size:28px;font-weight:800}.bt-spk{border:0;background:#EDE9FE;border-radius:999px;padding:4px 10px;cursor:pointer;color:#6D28D9;font-size:13px}.bt-wc .bt-spk{margin-left:auto}
.bt-prog{margin:10px 0;background:#fff;border:1px solid #EDE9FE;border-radius:14px;padding:10px 14px;display:grid;grid-template-columns:1fr auto;gap:6px}.bt-prog em{font-style:normal;font-weight:800}
.bt-bar{grid-column:1/-1;height:10px;border-radius:99px;background:#EDE9FE;overflow:hidden}.bt-bar i{display:block;height:100%;background:linear-gradient(90deg,#8B5CF6,#C084FC);border-radius:99px}
.bt-wcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.bt-wc{display:flex;align-items:center;gap:10px;border:1px solid #EDE9FE;background:#fff;border-radius:14px;padding:10px 12px;cursor:pointer;text-align:left;font:inherit;min-width:0}
.bt-wc b{white-space:nowrap;flex:none;font-size:28px;color:#DC2626;font-weight:600}.bt-wc span{display:flex;flex-direction:column;min-width:0}.bt-wc i{font-style:normal;font-weight:700;color:#334155}.bt-wc em{font-style:normal;font-size:12px;color:#64748B}.bt-wc.on{background:#F0FDF4;border-color:#BBF7D0}
.bt-fxn{display:flex;justify-content:space-between;gap:10px;margin-top:14px}
@media(max-width:900px){.bt-fxg{grid-template-columns:1fr}.bt-wcs{grid-template-columns:1fr 1fr}}@media(max-width:520px){.bt-wcs{grid-template-columns:1fr}.bt-big{font-size:52px}}
.bt-head h3{margin:4px 0 10px;font-size:22px;color:#2E1065}
.bt-view{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:14px;align-items:start}
.bt-view video{width:100%;border-radius:14px;background:#000;max-height:60vh}
.bt-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.bt-row{display:flex;align-items:center;gap:8px;border:1px solid #EDE9FE;border-radius:12px;padding:6px 10px;background:#fff;cursor:pointer;min-width:0;text-align:left;font:inherit}
.bt-hz{font-size:20px;font-weight:700}.bt-py{font-size:12px;color:#7C3AED}.bt-mn{font-size:12px;color:#64748B}
@media(max-width:820px){.bt-view{grid-template-columns:1fr}.bt-rows{grid-template-columns:1fr}}`;

  // Related Words: one "word expansion" panel per character (video, character spotlight, progress, 9 word cards).
  const FKEY = 'hanzii_bfam_v1';
  const fst = {}; // lessonId -> { i: current group, k: selected word }
  let wtok = 0;
  const heardOf = () => { try { return JSON.parse(localStorage.getItem(FKEY) || '{}') || {}; } catch (e) { return {}; } };
  const markHeard = (id, ch, k) => {
    try { const h = heardOf(), key = id + ':' + ch, a = h[key] || []; if (!a.includes(k)) { a.push(k); h[key] = a; localStorage.setItem(FKEY, JSON.stringify(h)); } } catch (e) { /* storage blocked */ }
  };
  function famHtml(id) {
    const gs = fam[id] || [];
    if (!gs.length) return '';
    const i = Math.min((fst[id] && fst[id].i) || 0, gs.length - 1), g = gs[i];
    const heard = heardOf()[id + ':' + g.ch] || [];
    const vid = (g.vids || [])[0];
    const k0 = Math.min((fst[id] && fst[id].k) || 0, g.words.length - 1);
    const meaning = L(g.en, g.vi || g.en);
    const cards = g.words.map((w, k) => `<button type="button" class="bt-wc ${heard.includes(k) ? 'on' : ''} ${k === k0 ? 'sel' : ''}" data-fam="${k}"><b class="zh">${esc(w.hanzi)}</b><span><i>${esc(w.pinyin)}</i><em>${esc(L(w.en, w.vi || w.en))}</em></span><span class="bt-spk">🔊</span></button>`).join('');
    const chips = gs.map((x, j) => `<button type="button" class="bt-tab ${j === i ? 'on' : ''}" data-fi="${j}"><span class="zh">${esc(x.ch)}</span></button>`).join('');
    return `<section class="tb-card bt-card bt-fx" id="bt-fam">
      <div class="bt-fxh"><span class="tb-ic">🔗</span><div><h3>${esc(L('Grow Your Vocabulary with', 'Mở rộng từ vựng với'))} <span class="zh bt-red">${esc(g.ch)}</span> <span class="zh">· ${esc(g.ch)}字拓词</span></h3>
        <p>${esc(L('Related words built around one character in this lesson', 'Các từ liên quan xoay quanh một chữ Hán trong bài này'))} · <span class="zh">相关词语</span></p></div></div>
      <div class="bt-tabs">${chips}</div>
      <div class="bt-fxg">
        <div class="bt-fxv">${vid ? `<video controls playsinline preload="metadata" poster="/assets/topics/${vid}.jpg" src="/video/topics/${vid}"></video>${g.vids.length > 1 ? `<button type="button" class="bt-play" data-vid2="1">▶ ${esc(L('More video', 'Video khác'))}</button>` : ''}` : `<div class="bt-novid">${esc(L('No video for this character yet.', 'Chữ này chưa có video.'))}</div>`}</div>
        <div class="bt-fxr">
          <div class="bt-wr"><h4>✍ ${esc(L('Writing', 'Cách viết'))} · <span class="zh">笔顺书写</span> <span class="bt-wsel zh">${esc(g.words[k0].hanzi)}</span></h4>
            <div class="bt-writers" id="bt-writers">${esc(L('Loading…', 'Đang tải…'))}</div>
            <div class="bt-wbtns"><button type="button" class="bt-play" data-wa="1">▶ ${esc(L('Animate', 'Mô phỏng'))} 演示</button><button type="button" class="bt-play" data-wq="1">✍ ${esc(L('Trace it', 'Viết thử'))} 描写</button></div>
            <small class="bt-wnote">${esc(L('Stroke data needs Internet.', 'Nét viết cần Internet.'))} 笔顺数据需要网络。</small></div>
          <div class="bt-prog"><b>${g.words.length} ${esc(L('New Words', 'Từ mới'))} · ${g.words.length}个新词</b><em>${heard.length}/${g.words.length}</em><div class="bt-bar"><i style="width:${Math.round(100 * heard.length / g.words.length)}%"></i></div></div>
          <div class="bt-wcs">${cards}</div></div></div>
      <div class="bt-fxn"><button type="button" class="lh-btn ghost" data-fnav="-1" ${i === 0 ? 'disabled' : ''}>← ${esc(L('Previous Word', 'Chữ trước'))}</button><button type="button" class="lh-btn solid" data-fnav="1" ${i === gs.length - 1 ? 'disabled' : ''}>${esc(L('Next Word', 'Chữ tiếp'))} →</button></div></section>`;
  }

  // Returns the HTML of the topic-vocabulary card for a lesson ('' when it has none). Await App.bonusTopics.ready() first.
  function html(id, activeNo) {
    const ts = topicsOf(id);
    if (!ts.length) return famHtml(id);
    const t = ts.find((x) => x.id === activeNo) || ts[0];
    const title = (x) => L(x.titleEn, x.titleVi);
    const tabs = ts.map((x) => `<button type="button" class="bt-tab ${x.id === t.id ? 'on' : ''}" data-bt="${x.id}">${esc(title(x))} <small>${esc(x.titleZh)}</small></button>`).join('');
    return `<style>${css}</style><section class="tb-card bt-card" id="bt-card" data-lesson="${esc(id)}">
      <div class="tb-card-h"><span class="tb-ic">🎬</span><b>${esc(L('Vocabulary by Topic', 'Từ vựng theo chủ đề'))} <span class="zh">主题词汇</span></b></div>
      <div class="bt-tabs">${tabs}</div>
      <div class="bt-head"><h3>${esc(title(t))} · <span class="zh">${esc(t.titleZh)}</span></h3></div>
      <div id="bt-panel" data-topic="${t.id}"></div></section>${famHtml(id)}`;
  }

  // Wires tab switching, word audio and the "watched" mark. onWatch() is called when a topic video is mostly watched.
  function wire(container, id, onWatch) {
    const wireFam = () => {
      const box = container.querySelector('#bt-fam');
      if (!box) return;
      const gs = fam[id] || [], i = (fst[id] && fst[id].i) || 0, g = gs[i];
      const redraw = (n) => { fst[id] = { i: n, k: 0 }; const h = document.createElement('div'); h.innerHTML = famHtml(id); box.replaceWith(h.querySelector('#bt-fam')); wireFam(); };
      box.querySelectorAll('[data-fi]').forEach((b) => { b.onclick = () => redraw(+b.dataset.fi); });
      box.querySelectorAll('[data-fnav]').forEach((b) => { b.onclick = () => redraw(Math.max(0, Math.min(gs.length - 1, i + +b.dataset.fnav))); });
      box.querySelectorAll('[data-fam]').forEach((b) => {
        b.onclick = () => {
          const k = +b.dataset.fam, w = g.words[k];
          if (w && App.tb) App.tb.say(w.hanzi);
          markHeard(id, g.ch, k); b.classList.add('on');
          box.querySelectorAll('.bt-wc.sel').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); fst[id] = { i, k }; box.querySelector('.bt-wsel').textContent = g.words[k].hanzi; mountW();
          const n = (heardOf()[id + ':' + g.ch] || []).length, pr = box.querySelector('.bt-prog');
          pr.querySelector('em').textContent = n + '/' + g.words.length; pr.querySelector('.bt-bar i').style.width = Math.round(100 * n / g.words.length) + '%';
        };
      });
      let wl = [];
      const mountW = () => {
        const wb = box.querySelector('#bt-writers');
        if (!wb) return;
        const tok = ++wtok, k = (fst[id] && fst[id].k) || 0, chars = Array.from(g.words[k].hanzi).filter((c) => /[\u3400-\u9fff]/.test(c)).slice(0, 6);
        if (!App.loadHanziWriter) { wb.textContent = L('Stroke animation needs an Internet connection.', 'Cần Internet để xem nét viết.'); return; }
        App.loadHanziWriter().then((HW) => {
          if (tok !== wtok || !wb.isConnected) return;
          wb.innerHTML = '';
          wl = chars.map((c) => { const d = document.createElement('div'); d.className = 'bt-wcell'; wb.appendChild(d); return HW.create(d, c, { width: 120, height: 120, padding: 6, showOutline: true, strokeColor: '#2D1B4E', outlineColor: '#E5DEF7', highlightColor: '#7C3AED', strokeAnimationSpeed: 1, delayBetweenStrokes: 200 }); });
          wl.forEach((w, n) => setTimeout(() => { if (tok === wtok) w.animateCharacter(); }, n * 1200));
        }).catch(() => { wb.textContent = L('Stroke animation needs an Internet connection.', 'Cần Internet để xem nét viết.'); });
      };
      box.querySelectorAll('[data-wa]').forEach((b) => { b.onclick = () => wl.forEach((w) => { try { w.cancelQuiz(); w.animateCharacter(); } catch (e) { /* optional */ } }); });
      box.querySelectorAll('[data-wq]').forEach((b) => { b.onclick = () => wl.forEach((w) => { try { w.quiz(); } catch (e) { /* optional */ } }); });
      mountW();
      const more = box.querySelector('[data-vid2]'), v = box.querySelector('.bt-fxv video');
      if (more && v) more.onclick = () => { const cur = v.getAttribute('src'), nx = g.vids.map((x) => '/video/topics/' + x).find((x) => x !== cur); if (nx) { v.src = nx; v.play().catch(() => {}); } };
      if (v) { if (onWatch) v.addEventListener('ended', onWatch); window.addEventListener('hashchange', () => v.pause(), { once: true }); }
    };
    wireFam();
    const card = container.querySelector('#bt-card');
    if (!card) return;
    const draw = (no) => {
      const holder = document.createElement('div');
      holder.innerHTML = html(id, no);
      card.replaceWith(holder.querySelector('#bt-card'));
      wire(container, id, onWatch);
    };
    card.querySelectorAll('[data-bt]').forEach((b) => { b.onclick = () => draw(b.dataset.bt); });
    const ts = topicsOf(id), cur = card.querySelector('.bt-tab.on');
    const t = ts.find((x) => cur && x.id === cur.dataset.bt) || ts[0];
    const KKEY = 'hanzii_bt_known_v1';
    let known = {};
    try { known = JSON.parse(localStorage.getItem(KKEY) || '{}') || {}; } catch (e) { known = {}; }
    const ts2 = topicsOf(id), ix = ts2.indexOf(t);
    const go = (n) => draw(ts2[n].id);
    const panel = App.topicPanel && App.topicPanel.mount(card.querySelector('#bt-panel'), t, {
      known: known[t.id] || (known[t.id] = {}),
      save: () => { try { localStorage.setItem(KKEY, JSON.stringify(known)); } catch (e) { /* storage blocked */ } },
      prev: ix > 0 ? () => go(ix - 1) : null, next: ix < ts2.length - 1 ? () => go(ix + 1) : null
    });
    const v = panel && panel.video;
    if (v && onWatch) {
      v.addEventListener('ended', onWatch);
      v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime / v.duration > 0.8) onWatch(); });
    }
  }


  // "Extra Words 补充词汇": every word of this lesson's topics and related-word groups, shown under the lesson's own vocabulary list.
  const exCss = `.bx-card{margin-top:16px}.bx-sec{margin-top:12px}.bx-sec h4{margin:0 0 8px;font-size:15px;color:#5B21B6}.bx-sec h4 .zh{color:#DC2626}
.bx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}.bx-w{display:flex;align-items:center;gap:8px;border:1px solid #EDE9FE;background:#fff;border-radius:12px;padding:6px 10px;cursor:pointer;text-align:left;font:inherit;min-width:0}
.bx-w b{font-size:20px;color:#DC2626;white-space:nowrap;flex:none}.bx-w span{display:flex;flex-direction:column;min-width:0}.bx-w i{font-style:normal;font-size:12px;font-weight:700;color:#334155}.bx-w em{font-style:normal;font-size:12px;color:#64748B;overflow-wrap:anywhere}`;
  function exSections(id, own) {
    const seen = new Set(own), secs = [];
    const pick = (ws) => ws.filter((w) => w.hanzi && !seen.has(w.hanzi) && w.kind !== 'phrase' && (seen.add(w.hanzi), true));
    topicsOf(id).forEach((t) => { const ws = pick(t.words); if (ws.length) secs.push({ title: L(t.titleEn, t.titleVi) + ' · ' + t.titleZh, words: ws }); });
    (fam[id] || []).forEach((g) => { const ws = pick(g.words); if (ws.length) secs.push({ title: L('Words with', 'Từ vựng với') + ' ' + g.ch, ch: g.ch, words: ws }); });
    return secs;
  }
  const exOwn = {};
  function extraHtml(id, own) {
    if (!data || !IS_LESSON.test(id)) return '';
    exOwn[id] = exSections(id, own || []);
    const secs = exOwn[id];
    if (!secs.length) return '';
    const n = secs.reduce((a, x) => a + x.words.length, 0);
    return `<style>${exCss}</style><section class="tb-card bx-card" id="bx-card"><div class="tb-card-h"><span class="tb-ic">➕</span><b>${esc(L('Extra Words', 'Từ vựng bổ sung'))} <span class="zh">补充词汇</span> · ${n}</b></div>
      <p class="f1-note" style="margin:6px 0 0">${esc(L('New words from the topic videos and the related words of this lesson. Tap a word to hear it.', 'Từ mới từ các video chủ đề và từ liên quan của bài này. Chạm vào từ để nghe.'))}</p>
      ${secs.map((x, si) => `<div class="bx-sec"><h4>${esc(x.title)}</h4><div class="bx-grid">${x.words.map((w, k) => `<button type="button" class="bx-w" data-bx="${si}:${k}"><b class="zh">${esc(w.hanzi)}</b><span><i>${esc(w.pinyin)}</i><em>${esc(L(w.en, w.vi || w.en))}</em></span></button>`).join('')}</div></div>`).join('')}</section>`;
  }
  function extraWire(container, id) {
    container.querySelectorAll('#bx-card [data-bx]').forEach((b) => {
      b.onclick = () => { const [si, k] = b.dataset.bx.split(':'), w = ((exOwn[id] || [])[+si] || { words: [] }).words[+k]; if (w && App.tb) App.tb.say(w.hanzi); };
    });
  }

  App.bonusTopics = {
    has: (id) => !!MAP[id] || IS_LESSON.test(id),
    ready: () => load().catch(() => null),
    html, wire, extraHtml, extraWire,
    title: (id) => (MAP[id] ? L('Vocabulary by Topic', 'Từ vựng theo chủ đề') + ' · ' + MAP[id].length + ' ' + L('topics', 'chủ đề') + ' · ' : '') + L('Related Words', 'Từ vựng liên quan')
  };
})();
