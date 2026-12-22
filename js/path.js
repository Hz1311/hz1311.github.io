/* path.js — "Path" #/path: the Duolingo-style learning path for phones (HSK 3.0 Level 1 first).
 * One continuous winding path of nodes per lesson (Words, Sentences, Listen & Speak, [chest], Grammar, Lesson test). Tapping an unlocked node opens
 * the player (path-player.js) with questions mixed from listening / speaking / reading / writing of that lesson, made by path-gen.js from the
 * system's own question generators. Progress per node is kept in localStorage key `path_v1` and synced to the account like the other practice keys. */
(function () {
  'use strict';
  const App = window.App; const PG = window.PathGen; const PP = window.PathPlayer;
  if (!App || !PG || !PP) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const T = (v, e) => (App.lang === 'VI' ? v : e);
  const KEY = 'path_v1';
  const OFFS = [0, -42, -68, -42, 0, 42, 68, 42]; // horizontal wiggle (px) of the nodes, Duolingo-like
  const LEVEL = /^hsk3c1-l\d+$/;                  // HSK 3.0 Level 1 ("HSK1"); other levels join later
  const S = { root: null, lessons: [], stats: null, sheet: false, busy: false, parts: {}, lessonData: {} };

  const store = () => { const s = lsGet(KEY, {}); s.done = s.done || {}; s.chest = s.chest || {}; return s; };
  const entry = (st, lid, n) => (st.done[lid] && st.done[lid][n]) || null;
  // a node is finished when all its parts (sessions) are played; entries from before the parts existed count as finished
  const nodeDone = (st, lid, n) => { const e = entry(st, lid, n); return !!e && (e.total == null || (e.part || 0) >= e.total); };
  const keyOf = (n, k) => (k ? `${n}.${k}` : `${n}`);
  const stagesOf = (n) => (PG.NODES.find((x) => x.id === n) || {}).stages || 1;
  // the parts (sessions) a stop covers: { from, to } once the lesson's number of parts for this node is known
  const rangeOf = (lid, n, k) => { const P = S.parts[lid] && S.parts[lid][n]; return P ? PG.stageRange(P, stagesOf(n), k) : null; };
  const partsFor = (st, lid, n, k) => { const e = entry(st, lid, keyOf(n, k)); const r = rangeOf(lid, n, k); return { part: (e && e.part) || 0, total: (e && e.total) || (r ? r.to - r.from : 0) }; };

  function lessons() {
    const out = [];
    (App.curriculum || []).forEach((lvl) => (lvl.units || []).forEach((u) => (u.lessons || []).forEach((l) => { if (l && LEVEL.test(l.id)) out.push({ id: l.id, no: l.lessonNo, zh: l.titleZh, en: l.titleEn, vi: l.titleVi }); })));
    return out.sort((a, b) => a.no - b.no);
  }

  // The flat order of every step on the path: [{ lesson, kind:'node'|'chest', n }]
  function steps(ls) {
    const out = [];
    ls.forEach((l) => PG.NODES.forEach((nd) => { for (let k = 0; k < (nd.stages || 1); k++) out.push({ lesson: l, kind: 'node', n: nd.id, k, key: keyOf(nd.id, k), nd }); if (nd.id === PG.CHEST_AFTER) out.push({ lesson: l, kind: 'chest', n: 0 }); }));
    return out;
  }
  // state of each step: done | current | open (already unlocked, replayable) | locked | ready / opened for chests
  function states(list, st) {
    let current = true; let prevDone = true;
    return list.map((s) => {
      if (s.kind === 'chest') { const ready = prevDone; const opened = !!st.chest[s.lesson.id]; return { ...s, state: opened ? 'opened' : ready ? 'ready' : 'locked' }; }
      const done = nodeDone(st, s.lesson.id, s.key); const unlocked = prevDone;
      const state = done ? 'done' : unlocked && current ? 'current' : 'locked';
      if (state === 'current') current = false;
      prevDone = done;
      return { ...s, state, stars: done ? st.done[s.lesson.id][s.key].stars || 1 : 0, ...partsFor(st, s.lesson.id, s.n, s.k) };
    });
  }

  // ---------------------------------------------------------------- views
  const ICO = {
    lock: 'M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM9 8V6a3 3 0 0 1 6 0v2z',
    play: 'M8 5v14l11-7z', check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z', crown: 'M5 16 3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5z',
  };
  const svg = (d, cls) => `<svg class="${cls || 'pa-svg'}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  const CHEST = '<svg class="pa-chest" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="21" width="36" height="19" rx="3" fill="#A24B9B"/><path d="M6 23a18 13 0 0 1 36 0z" fill="#C45BA3"/><rect x="4" y="21" width="40" height="5" rx="2" fill="#FACC15"/><rect x="4" y="34" width="40" height="3" fill="#F5B800"/><rect x="20" y="22" width="8" height="11" rx="2.5" fill="#FDE047" stroke="#CA8A04" stroke-width="1.5"/><circle cx="24" cy="27" r="1.6" fill="#92400E"/></svg>';
  const STEP_H = 150; const NODE_CY = 73; const PAD = 10;
  // light / dark theme of the path screens (kept on this device; light until the learner picks dark)
  const THEME_KEY = 'path_theme';
  const isDark = () => lsGet(THEME_KEY, null) === 'dark';
  const applyTheme = () => document.documentElement.classList.toggle('pa-dark', isDark());
  const ICO_THEME = { moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z' };
  const CUBE = '<svg class="pa-cube" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 3.5 6.9v10.2L12 22l8.5-4.9V6.9z" fill="#38B6FF"/><path d="M12 2 3.5 6.9 12 12l8.5-5.1z" fill="#8AD8FF"/><path d="M12 12v10l8.5-4.9V6.9z" fill="#1B8EE6"/></svg>';
  const chip = (icon, v, cls) => `<span class="pa-chip ${cls || ''}"><i>${icon}</i><b>${v}</b></span>`;
  function topbar() {
    const s = S.stats || (window.App && App.progress) || {};
    return `<header class="pa-top"><div class="pa-logo"><img src="/assets/brand/pwa/icon-192.png" alt="" onerror="this.style.display='none'"><span>HanziiNextGen</span></div>
      <div class="pa-chips"><button type="button" class="pa-theme" data-a="theme" aria-label="${T('Đổi nền sáng / tối', 'Switch light / dark')}">${svg(isDark() ? ICO_THEME.sun : ICO_THEME.moon, 'pa-svg')}</button>${chip('🔥', s.streak != null ? s.streak : 0, 'fire')}${chip(CUBE, (s.xp || 0).toLocaleString('en-US'), 'xp')}</div></header>`;
  }
  const clean = (t) => String(t || '').replace(/^\s*(Lesson|Bài)\s*\d+\s*[:：]\s*/i, '').replace(/\s*[(（][^)）]*[)）]\s*$/, '').trim();
  const title = (l) => clean((App.lang === 'VI' ? l.vi || l.zh : l.zh) || l.zh);
  // ring around the current node: one arc per part (session); the played parts are filled
  function ringSvg(part, total) {
    const n = Math.max(1, total); const R = 60; const C = 66; const gap = n > 1 ? 14 : 0; const pt = (a) => [C + R * Math.cos((a - 90) * Math.PI / 180), C + R * Math.sin((a - 90) * Math.PI / 180)];
    const arcs = []; for (let i = 0; i < n; i++) {
      const a0 = (360 / n) * i + gap / 2; const a1 = (360 / n) * (i + 1) - gap / 2; const [x0, y0] = pt(a0); const [x1, y1] = n === 1 ? pt(a0 + 359.9) : pt(a1);
      arcs.push(`<path d="M${x0.toFixed(1)},${y0.toFixed(1)} A${R},${R} 0 ${(a1 - a0) > 180 || n === 1 ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}" fill="none" stroke="${i < part ? '#7C3AED' : '#CDBBF0'}" stroke-width="10" stroke-linecap="round"/>`);
    }
    return `<svg class="pa-ring" viewBox="0 0 132 132" aria-hidden="true">${arcs.join('')}</svg>`;
  }
  function nodeHtml(s, idx) {
    const off = OFFS[idx % OFFS.length];
        if (s.kind === 'chest') {
      return `<div class="pa-step" style="--x:${off}px"><button type="button" class="pa-node chest ${s.state}" data-a="chest" data-l="${s.lesson.id}" aria-label="${T('Rương', 'Chest')}">${CHEST}</button></div>`;
    }
    const crown = s.nd.crown; const label = T(s.nd.vi, s.nd.en);
    const PIC = { 1: 'book', 2: 'chat', 3: 'headphones', 4: 'puzzle', 5: 'clipboard', 6: 'card' };
    const pic = s.state === 'locked' ? 'lock' : (crown && s.state === 'done') ? 'trophy' : PIC[s.n] || 'book';
    const face = `<img class="pa-pic" src="assets/path/${pic}.png" alt="" draggable="false">`;
    const bubble = '';
    const stars = s.state === 'done' ? `<div class="pa-stars">${[1, 2, 3].map((n) => `<i class="${n <= s.stars ? 'on' : ''}">★</i>`).join('')}</div>` : '';
    const ring = s.state === 'current' ? ringSvg(s.part, s.total || 1) : '';
    const sub = '';
    return `<div class="pa-step" style="--x:${off}px">${bubble}<button type="button" class="pa-node img ${s.state} ${crown ? 'crown' : ''}" data-a="node" data-l="${s.lesson.id}" data-n="${s.n}" data-k="${s.k}" aria-label="${esc(label)}">${ring}${face}</button>${stars}</div>`;
  }
  // the soft winding ribbon behind the nodes of one lesson
  function ribbon(count, w) {
    let d = ''; const pt = (i) => [w / 2 + OFFS[i % OFFS.length], PAD + i * STEP_H + NODE_CY];
    for (let i = 0; i < count; i++) { const [x, y] = pt(i); if (!i) d += `M${x},${y}`; else { const [px, py] = pt(i - 1); d += ` C${px},${py + STEP_H / 2} ${x},${y - STEP_H / 2} ${x},${y}`; } }
    return `<svg class="pa-rib" width="${w}" height="${count * STEP_H + PAD}" viewBox="0 0 ${w} ${count * STEP_H + PAD}" aria-hidden="true"><path d="${d}" fill="none" stroke="#EEE7FB" stroke-width="26" stroke-linecap="round"/></svg>`;
  }
  function pathHtml() {
    const list = states(steps(S.lessons), S.st); const w = Math.min(480, (S.root && S.root.clientWidth) || window.innerWidth || 390);
    const byLesson = []; list.forEach((s) => { const g = byLesson[byLesson.length - 1]; if (g && g.lesson.id === s.lesson.id) g.steps.push(s); else byLesson.push({ lesson: s.lesson, steps: [s] }); });
    const ROCKET = '<svg class="pa-rocket" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c3.5 2 5.5 6 5 11l-2.5 2.5h-5L7 13c-.5-5 1.5-9 5-11z" fill="#8B5CF6"/><circle cx="12" cy="9" r="2" fill="#fff"/><path d="M7 13l-3 3 1 3 3-1zM17 13l3 3-1 3-3-1z" fill="#F472B6"/><path d="M10 17h4l-2 5z" fill="#FBBF24"/></svg>';
    return byLesson.map((g, gi) => { const next = byLesson[gi + 1]; const nodes = g.steps.filter((x) => x.kind === 'node'); const doneN = nodes.filter((x) => x.state === 'done').length; const stars3 = doneN >= nodes.length ? 3 : doneN >= 4 ? 2 : doneN >= 2 ? 1 : 0;
      return `<section class="pa-sec" id="pa-${g.lesson.id}" data-l="${g.lesson.id}"><div class="pa-ban"><div class="pa-ban-t"><small>HSK 1 · ${T('BÀI', 'LESSON')} ${g.lesson.no}</small><h2>${esc(title(g.lesson))}</h2></div><button type="button" class="pa-menu" data-a="menu" aria-label="${T('Danh sách bài', 'Lessons')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm1 4v2h2V7zm4 0v2h6V7zM6 11v2h2v-2zm4 0v2h6v-2zM6 15v2h2v-2zm4 0v2h6v-2z"/></svg></button></div>
      <div class="pa-nodes" style="height:${g.steps.length * STEP_H + PAD + 24}px">${ribbon(g.steps.length, w)}${g.steps.map((s, i) => nodeHtml(s, i)).join('')}<div class="pa-mascot"><img src="/assets/mascot/${(g.lesson.no % 2) ? 'hello' : 'like'}.png" alt=""><div class="pa-mst">${[1, 2, 3].map((n) => `<i class="${n <= stars3 ? 'on' : ''}">★</i>`).join('')}</div></div></div>
      ${next ? `<div class="pa-foot"><div class="pa-next"><span></span><b>${esc(title(next.lesson))}</b><span></span></div><button type="button" class="pa-skip" data-a="skip" data-l="${next.lesson.id}">${ROCKET}${T('HỌC VƯỢT?', 'SKIP AHEAD?')}</button></div>` : ''}</section>`; }).join('');
  }
  function sheetHtml() {
    if (!S.sheet) return '';
    return `<div class="pa-sheet" data-a="sheetclose"><div class="pa-sheet-in"><h3>${T('Chọn bài', 'Choose a lesson')}</h3>${S.lessons.map((l) => {
      const all = steps([l]).filter((x) => x.kind === 'node'); const n = all.filter((x) => nodeDone(S.st, l.id, x.key)).length;
      return `<button type="button" class="pa-row" data-a="goto" data-l="${l.id}"><b>${l.no}</b><span>${esc(title(l))}<small>${esc((App.lang === 'VI' ? l.vi : l.en) || '')}</small></span><em>${n}/${all.length}</em></button>`;
    }).join('')}</div></div>`;
  }
  function paint(scroll) {
    if (!S.root) return; S.st = store();
    S.root.innerHTML = `<div class="pa" data-no-i18n>${topbar()}<div class="pa-scroll">${S.lessons.length ? pathHtml() : `<p class="pa-empty">${T('Chưa có bài học.', 'No lessons yet.')}</p>`}</div>${sheetHtml()}</div>`;
    if (scroll) scrollToCurrent();
    const cur = S.root.querySelector('.pa-node.current'); if (cur) ensureParts(cur.dataset.l);
  }
  function scrollToCurrent() {
    const el = S.root && S.root.querySelector('.pa-node.current'); if (!el) return;
    setTimeout(() => { const y = el.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }, 60);
  }

  // ---------------------------------------------------------------- actions
  async function lessonData(lid) {
    if (S.lessonData[lid]) return S.lessonData[lid];
    const res = await fetch(`/api/lessons/${encodeURIComponent(lid)}`); const json = await res.json();
    if (!json.success || !json.data) throw new Error('lesson');
    return (S.lessonData[lid] = json.data);
  }
  // characters + radicals data of the radical questions (small static file; the questions simply fall back to word questions without it)
  async function radData() {
    if (S.rad) return S.rad;
    try { const r = await fetch('assets/path/radical-data.json'); S.rad = r.ok ? await r.json() : {}; } catch (e) { S.rad = {}; }
    return S.rad;
  }
  const langNow = () => (App.lang === 'VI' ? 'VI' : 'EN');
  // number of parts of every node of a lesson (needs the lesson itself, so it is fetched once for the lesson the learner is on)
  async function ensureParts(lid) {
    if (S.parts[lid] || S.pending === lid) return; S.pending = lid;
    try { const les = await lessonData(lid); const rad = await radData(); S.parts[lid] = {}; PG.NODES.forEach((nd) => { S.parts[lid][nd.id] = PG.partsOf(les, nd.id, { lang: langNow(), rad }); }); paint(); } catch (e) { /* the ring stays whole until the lesson loads */ } finally { S.pending = null; }
  }
  function markAll(lid, r) { const st = store(); st.done[lid] = st.done[lid] || {}; steps([{ id: lid }]).filter((x) => x.kind === 'node').forEach((x) => { const old = st.done[lid][x.key] || {}; st.done[lid][x.key] = { stars: Math.max(r.stars || 1, old.stars || 0), best: Math.max(r.accuracy || 0, old.best || 0), at: Date.now(), part: 1, total: 1 }; }); lsSet(KEY, st); }
  // one stop of the path = a few parts (sessions) of a node; a session = the next unplayed part of the stop
  async function startNode(lid, n, k, skip) {
    if (S.busy) return; S.busy = true;
    try {
      const data = await lessonData(lid); const rad = await radData(); const lang = langNow(); const key = keyOf(n, k);
      if (!S.parts[lid]) { S.parts[lid] = {}; PG.NODES.forEach((nd) => { S.parts[lid][nd.id] = PG.partsOf(data, nd.id, { lang, rad }); }); }
      const range = PG.stageRange(S.parts[lid][n], stagesOf(n), k); const total = range.to - range.from;
      const st0 = store(); const done0 = nodeDone(st0, lid, key);
      const played = skip || done0 ? 0 : Math.min(partsFor(st0, lid, n, k).part, total - 1);
      const make = () => PG.buildNode(data, n, { lang, rad, part: range.from + played });
      const items = make();
      if (items.length < 4) { toast(T('Bài này chưa đủ câu hỏi.', 'Not enough questions for this step yet.')); return; }
      const save = (r) => {
        if (skip) { if (r.accuracy >= 0.8) { markAll(lid, r); toast(T('Giỏi lắm! Bạn đã học vượt bài này.', 'Great! You skipped ahead past this lesson.')); } else toast(T('Cần đúng từ 80% để học vượt. Thử lại nhé!', 'You need 80% to skip ahead. Try again!')); return; }
        const st = store(); st.done[lid] = st.done[lid] || {}; const old = st.done[lid][key] || {}; const wasDone = nodeDone(st, lid, key);
        st.done[lid][key] = { stars: Math.max(r.stars, old.stars || 0), best: Math.max(r.accuracy, old.best || 0), at: Date.now(), total, part: wasDone ? total : Math.min(total, (old.part || 0) + 1) }; lsSet(KEY, st);
      };
      const open = (set) => PP.open({ lessonId: lid, node: n, items: set, lang, dict: PG.dictOf(data, rad), onDone: save, onExit: () => { paint(true); loadStats(); }, onClose: () => paint(), onRetry: () => open(make()) });
      open(items);
    } catch (e) { toast(T('Không tải được bài. Kiểm tra mạng.', 'Could not load the lesson. Check your connection.')); } finally { S.busy = false; }
  }
  function toast(msg) { if (App.showToast) App.showToast(msg); else alert(msg); }

  function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'sheetclose') { if (e.target === b) { S.sheet = false; paint(); } return; }
    if (a === 'theme') { lsSet(THEME_KEY, isDark() ? 'light' : 'dark'); applyTheme(); paint(); return; }
    if (a === 'menu') { S.sheet = true; paint(); return; }
    if (a === 'goto') { S.sheet = false; paint(); const el = document.getElementById('pa-' + b.dataset.l); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' }); return; }
    if (a === 'skip') return startNode(b.dataset.l, PG.NODES[PG.NODES.length - 1].id, 0, true);
    if (a === 'node') {
      if (b.classList.contains('locked')) return toast(T('Hoàn thành bước trước để mở khóa.', 'Finish the previous step to unlock this one.'));
      return startNode(b.dataset.l, Number(b.dataset.n), Number(b.dataset.k) || 0);
    }
    if (a === 'chest') {
      if (b.classList.contains('locked')) return toast(T('Hoàn thành 3 bước đầu để mở rương.', 'Finish the first 3 steps to open the chest.'));
      const st = store(); if (!st.chest[b.dataset.l]) { st.chest[b.dataset.l] = Date.now(); lsSet(KEY, st); }
      toast(T('Rương đã mở! Bạn đã đi được nửa chặng của bài này.', 'Chest opened! You are past the halfway point of this lesson.'));
      paint(); return;
    }
  }

  async function loadStats() {
    try {
      // refresh the app-wide progress (same object the home page reads) so the streak / XP match everywhere
      if (window.App && typeof App.fetchProgress === 'function') await App.fetchProgress(); else { const r = await fetch('/api/progress'); const j = await r.json(); if (j && j.success && j.data) S.stats = j.data; }
      if (window.App && App.progress) S.stats = App.progress;
      if (S.root) { const c = S.root.querySelector('.pa-chips'); if (c) c.outerHTML = topbar().match(/<div class="pa-chips">[\s\S]*?<\/div>/)[0]; }
    } catch (e) { /* header numbers are optional */ }
  }

  App.renderPath = function (container) {
    S.root = container; container.onclick = onClick; S.sheet = false; S.lessons = lessons(); S.st = store();
    document.body.classList.add('pa-page'); applyTheme();
    paint(true); loadStats();
    window.addEventListener('hashchange', () => { if (!/^#\/path/.test(location.hash)) { document.body.classList.remove('pa-page'); document.documentElement.classList.remove('pa-dark'); } }, { once: true });
  };
})();
