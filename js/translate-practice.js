/* translate-practice.js — Practice › Translate 翻译 (HSK 1 translation drills by topic).
 * Data: /data/translate-hsk1.json (6 topics from "Luyện dịch HSK1 theo chủ đề"; built by tools/build-translate-hsk1.py).
 * Question = the learner's-language sentence → build the Chinese sentence from word tiles (+ distractor words of the same topic).
 * Same rules as the other Practice screens: 5 hearts, -10 XP per wrong answer (practice-xp.js), XP paid only when the set is finished.
 * Mounted by practice2.js: App.translatePractice.mount(host, ctx). */
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const VI = () => App.lang === 'VI';
  const L = (en, vi) => (VI() ? vi : en);
  const shuf = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const S = { host: null, ctx: null, data: null, view: 'hub', topic: null, qs: [], i: 0, tiles: [], placed: [], locked: false, ok: false, hearts: 5, xp: 0, right: 0, loadErr: false };
  let loading = null;

  function load() {
    if (S.data || loading) return loading;
    loading = fetch('/data/translate-hsk1.json').then((r) => r.json()).then((j) => { S.data = j; }).catch(() => { S.loadErr = true; }).then(() => { loading = null; paint(); });
    return loading;
  }

  // ---- pure helpers (also used by the tests) ----
  // tiles for one sentence: its words + up to 3 distractor words taken from other sentences of the topic
  function tilesFor(sent, topic) {
    const own = sent.tok; const pool = [];
    topic.sents.forEach((s) => { if (s !== sent) s.tok.forEach((w) => { if (!own.includes(w) && !pool.includes(w)) pool.push(w); }); });
    const extra = shuf(pool).slice(0, Math.min(3, Math.max(2, Math.floor(own.length / 3))));
    return shuf(own.concat(extra).map((w, k) => ({ id: k, w })));
  }
  const checkOrder = (sent, placed) => placed.length === sent.tok.length && placed.every((t, k) => t.w === sent.tok[k]);
  const buildQs = (topic, n) => shuf(topic.sents).slice(0, n || 10);

  function start(topic) {
    const qs = buildQs(topic, 10);
    Object.assign(S, { view: 'quiz', topic, qs, i: 0, hearts: PracticeXP.HEARTS, xp: 0, right: 0 }); PracticeXP.begin(S);
    S.xpTotal = qs.length; load0();
    paint();
  }
  function load0() { const q = S.qs[S.i]; S.tiles = tilesFor(q, S.topic); S.placed = []; S.locked = false; S.ok = false; }

  function check() {
    const q = S.qs[S.i]; if (S.locked || !S.placed.length) return;
    S.locked = true; S.ok = checkOrder(q, S.placed);
    if (S.ok) { S.right += 1; S.xp = PracticeXP.add(S.xp, true, S); } else { S.hearts = Math.max(0, S.hearts - 1); S.xp = PracticeXP.add(S.xp, false, S); }
    if (App.practiceSfx) App.practiceSfx.play(S.ok);
    const lid = S.ctx && (S.ctx.lessonId || (S.ctx.lessons && S.ctx.lessons[0] && S.ctx.lessons[0].id));
    if (lid) {
      fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        questionId: `gen:${lid}:tr:${S.topic.id}:${S.i}`, lessonId: lid, skill: 'translate', isCorrect: S.ok, prompt: q.zh, options: [q.zh], correctAnswer: q.zh,
        userAnswer: S.placed.map((t) => t.w).join(''), ...PracticeXP.stamp(S) }) })
        .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    }
    paint();
  }
  function next() {
    if (!S.locked) return;
    if (S.i >= S.qs.length - 1 || S.hearts <= 0) { S.view = 'result'; paint(); return; }
    S.i += 1; load0(); paint();
  }

  const heartsHtml = () => PracticeXP.heartSlots.map((k) => `<span style="opacity:${k < S.hearts ? 1 : 0.25}">❤️</span>`).join('');
  const tileBtn = (t, act, dis) => `<button type="button" class="tr-tile" data-tr="${act}" data-id="${t.id}" ${dis ? 'disabled' : ''}>${esc(t.w)}</button>`;
  const prompt = (s) => (VI() ? s.vi : s.en);

  function hubHtml() {
    if (S.loadErr) return `<p>${esc(L('Could not load the translation exercises.', 'Không tải được bài luyện dịch.'))}</p>`;
    if (!S.data) return `<p>${esc(L('Loading…', 'Đang tải…'))}</p>`;
    const cards = S.data.topics.map((t) => `<button type="button" class="tr-topic" data-tr="topic" data-id="${t.id}"><b>${esc(t.title.zh)}</b><span>${esc(VI() ? t.title.vi : t.title.en)}</span><small>${t.sents.length} ${esc(L('sentences', 'câu'))}</small></button>`).join('');
    return `<h2>${esc(L('Translate 翻译 · HSK 1 by topic', 'Luyện dịch 翻译 · HSK 1 theo chủ đề'))}</h2>
      <p class="tr-sub">${esc(L('Read the sentence and build it in Chinese from the word tiles.', 'Đọc câu và ghép các từ để dịch sang tiếng Trung.'))}</p><div class="tr-topics">${cards}</div>`;
  }
  function quizHtml() {
    const q = S.qs[S.i];
    const used = new Set(S.placed.map((t) => t.id));
    const bank = S.tiles.filter((t) => !used.has(t.id)).map((t) => tileBtn(t, 'add', S.locked)).join('');
    const line = S.placed.map((t) => tileBtn(t, 'rm', S.locked)).join('');
    let fb = '';
    if (S.locked) fb = `<div class="tr-fb ${S.ok ? 'ok' : 'bad'}"><b>${esc(S.ok ? L('Correct! 太棒了', 'Chính xác! 太棒了') : L('Not quite 再接再厉', 'Chưa đúng 再接再厉'))}</b><div class="tr-zh">${esc(q.zh)}</div><div class="tr-py">${esc(q.py)}</div></div>`;
    const btn = S.locked ? `<button type="button" class="tr-go" data-tr="next">${esc(S.i >= S.qs.length - 1 || S.hearts <= 0 ? L('Finish', 'Hoàn thành') : L('Next', 'Tiếp'))} ›</button>`
      : `<button type="button" class="tr-go" data-tr="check" ${S.placed.length ? '' : 'disabled'}>${esc(L('Check', 'Kiểm tra'))}</button>`;
    return `<div class="tr-bar"><button type="button" class="tr-back" data-tr="hub">‹ ${esc(L('Topics', 'Chủ đề'))}</button><span>${S.i + 1}/${S.qs.length}</span><span>${heartsHtml()}</span><span>⭐ ${S.xp} XP</span></div>
      <div class="tr-card"><div class="tr-q">${esc(prompt(q))}</div><div class="tr-line">${line || `<i>${esc(L('Tap the words in order', 'Chạm các từ theo thứ tự'))}</i>`}</div><div class="tr-bank">${bank}</div>${fb}${btn}</div>`;
  }
  function resultHtml() {
    const full = S.topic.sents.map((s) => `<p><span class="tr-zh">${esc(s.zh)}</span><br><span class="tr-py">${esc(s.py)}</span><br><span class="tr-tr">${esc(prompt(s))}</span></p>`).join('');
    return `<h2>${esc(L('Done!', 'Hoàn thành!'))} ${S.right}/${S.qs.length}</h2><p>⭐ ${S.xp} XP · ${heartsHtml()}</p>
      <h3>${esc(S.topic.title.zh)} · ${esc(VI() ? S.topic.title.vi : S.topic.title.en)}</h3><div class="tr-full">${full}</div>
      <button type="button" class="tr-go" data-tr="again">${esc(L('Practice again', 'Luyện lại'))}</button> <button type="button" class="tr-back" data-tr="hub">‹ ${esc(L('Topics', 'Chủ đề'))}</button>`;
  }

  function paint() {
    if (!S.host || !S.host.isConnected) return;
    const body = S.view === 'quiz' ? quizHtml() : S.view === 'result' ? resultHtml() : hubHtml();
    S.host.innerHTML = `<div class="tr-wrap"><button type="button" class="tr-back" data-tr="overview">‹ ${esc(L('All lessons', 'Tất cả bài học'))}</button>${body}</div>`;
  }
  function onClick(e) {
    const el = e.target.closest('[data-tr]'); if (!el || !S.host || !S.host.contains(el)) return;
    const a = el.dataset.tr; const id = el.dataset.id;
    if (a === 'overview') { if (S.ctx && S.ctx.onOverview) S.ctx.onOverview(); return; }
    if (a === 'hub') { S.view = 'hub'; paint(); return; }
    if (a === 'topic') { const t = S.data.topics.find((x) => x.id === id); if (t) start(t); return; }
    if (a === 'again') { start(S.topic); return; }
    if (a === 'add' && !S.locked) { const t = S.tiles.find((x) => String(x.id) === id); if (t && !S.placed.includes(t)) S.placed = S.placed.concat(t); paint(); return; }
    if (a === 'rm' && !S.locked) { S.placed = S.placed.filter((x) => String(x.id) !== id); paint(); return; }
    if (a === 'check') check(); else if (a === 'next') next();
  }

  function mount(host, ctx) {
    if (S.host && S.host !== host) S.host.removeEventListener('click', onClick);
    S.host = host; S.ctx = ctx; host.removeEventListener('click', onClick); host.addEventListener('click', onClick);
    if (S.view === 'quiz' && !S.qs.length) S.view = 'hub';
    paint(); load();
  }
  App.translatePractice = { mount, _tilesFor: tilesFor, _check: checkOrder, _build: buildQs };

  const st = document.createElement('style');
  st.textContent = `.tr-wrap{max-width:760px;margin:0 auto;padding:12px;font-family:inherit}.tr-sub{color:#64748b}.tr-topics{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.tr-topic{display:flex;flex-direction:column;gap:4px;text-align:left;padding:14px;border:2px solid #e2e8f0;border-radius:14px;background:#fff;cursor:pointer}.tr-topic b{font-size:22px}.tr-topic:hover{border-color:#6366f1}
.tr-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:10px 0}.tr-back{background:none;border:0;color:#4f46e5;font-weight:700;cursor:pointer;padding:6px 0}
.tr-card{background:#fff;border:2px solid #e2e8f0;border-radius:16px;padding:16px}.tr-q{font-size:18px;font-weight:700;margin-bottom:12px}
.tr-line{min-height:56px;border-bottom:2px solid #cbd5e1;display:flex;flex-wrap:wrap;gap:8px;padding:6px 0;margin-bottom:14px}.tr-line i{color:#94a3b8}
.tr-bank{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.tr-tile{font-size:20px;padding:8px 14px;border:2px solid #cbd5e1;border-bottom-width:4px;border-radius:12px;background:#fff;cursor:pointer}.tr-tile:disabled{opacity:.7;cursor:default}
.tr-go{background:#4f46e5;color:#fff;border:0;border-radius:12px;padding:10px 22px;font-weight:700;font-size:16px;cursor:pointer}.tr-go:disabled{opacity:.4;cursor:default}
.tr-fb{border-radius:12px;padding:10px 14px;margin-bottom:12px}.tr-fb.ok{background:#dcfce7}.tr-fb.bad{background:#fee2e2}.tr-zh{font-size:22px}.tr-py{color:#475569}.tr-tr{color:#64748b}.tr-full p{margin:0 0 10px}`;
  document.head.appendChild(st);
})();
