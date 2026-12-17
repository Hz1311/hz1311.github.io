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
  const S = { root: null, lessons: [], stats: null, sheet: false, busy: false };

  const store = () => { const s = lsGet(KEY, {}); s.done = s.done || {}; s.chest = s.chest || {}; return s; };
  const nodeDone = (st, lid, n) => !!(st.done[lid] && st.done[lid][n]);

  function lessons() {
    const out = [];
    (App.curriculum || []).forEach((lvl) => (lvl.units || []).forEach((u) => (u.lessons || []).forEach((l) => { if (l && LEVEL.test(l.id)) out.push({ id: l.id, no: l.lessonNo, zh: l.titleZh, en: l.titleEn, vi: l.titleVi }); })));
    return out.sort((a, b) => a.no - b.no);
  }

  // The flat order of every step on the path: [{ lesson, kind:'node'|'chest', n }]
  function steps(ls) {
    const out = [];
    ls.forEach((l) => PG.NODES.forEach((nd) => { out.push({ lesson: l, kind: 'node', n: nd.id, nd }); if (nd.id === PG.CHEST_AFTER) out.push({ lesson: l, kind: 'chest', n: 0 }); }));
    return out;
  }
  // state of each step: done | current | open (already unlocked, replayable) | locked | ready / opened for chests
  function states(list, st) {
    let current = true; let prevDone = true;
    return list.map((s) => {
      if (s.kind === 'chest') { const ready = prevDone; const opened = !!st.chest[s.lesson.id]; return { ...s, state: opened ? 'opened' : ready ? 'ready' : 'locked' }; }
      const done = nodeDone(st, s.lesson.id, s.n); const unlocked = prevDone;
      const state = done ? 'done' : unlocked && current ? 'current' : 'locked';
      if (state === 'current') current = false;
      prevDone = done;
      return { ...s, state, stars: done ? st.done[s.lesson.id][s.n].stars || 1 : 0 };
    });
  }

  // ---------------------------------------------------------------- views
  const ICO = {
    lock: 'M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM9 8V6a3 3 0 0 1 6 0v2z',
    play: 'M8 5v14l11-7z', check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z', crown: 'M5 16 3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5z',
  };
  const svg = (d, cls) => `<svg class="${cls || 'pa-svg'}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  const CHEST = '<svg class="pa-chest" viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="21" width="36" height="19" rx="3" fill="#A24B9B"/><path d="M6 23a18 13 0 0 1 36 0z" fill="#C45BA3"/><rect x="4" y="21" width="40" height="5" rx="2" fill="#FACC15"/><rect x="4" y="34" width="40" height="3" fill="#F5B800"/><rect x="20" y="22" width="8" height="11" rx="2.5" fill="#FDE047" stroke="#CA8A04" stroke-width="1.5"/><circle cx="24" cy="27" r="1.6" fill="#92400E"/></svg>';
  const STEP_H = 160; const NODE_CY = 73; const PAD = 10;
  const chip = (icon, v, cls) => `<span class="pa-chip ${cls || ''}"><i>${icon}</i><b>${v}</b></span>`;
  function topbar() {
    const s = S.stats || {};
    return `<header class="pa-top"><div class="pa-logo"><img src="/assets/brand/pwa/icon-192.png" alt="" onerror="this.style.display='none'"><span>HanziiNextGen</span></div>
      <div class="pa-chips">${chip('🔥', s.streak != null ? s.streak : 0, 'fire')}${chip('💎', (s.xpBalance != null ? s.xpBalance : s.xp || 0).toLocaleString('en-US'), 'gem')}${chip('❤️', 5, 'heart')}</div></header>`;
  }
  const title = (l) => (App.lang === 'VI' ? l.vi || l.zh : l.zh) || l.zh;
  function nodeHtml(s, idx) {
    const off = OFFS[idx % OFFS.length];
    const done = (S.st.done[s.lesson.id] && Object.keys(S.st.done[s.lesson.id]).length) || 0; const ring = Math.round((done / PG.NODES.length) * 100);
    if (s.kind === 'chest') {
      return `<div class="pa-step" style="--x:${off}px"><button type="button" class="pa-node chest ${s.state}" data-a="chest" data-l="${s.lesson.id}" aria-label="${T('Rương', 'Chest')}">${CHEST}</button></div>`;
    }
    const crown = s.nd.crown; const label = T(s.nd.vi, s.nd.en);
    const PIC = { 1: 'book', 2: 'chat', 3: 'headphones', 4: 'puzzle', 5: 'clipboard' };
    const pic = s.state === 'locked' ? 'lock' : (crown && s.state === 'done') ? 'trophy' : PIC[s.n] || 'book';
    const face = `<img class="pa-pic" src="assets/path/${pic}.png" alt="" draggable="false">`;
    const bubble = s.state === 'current' ? `<div class="pa-bubble">${crown ? svg(ICO.crown, 'pa-svg crown') : T('BẮT ĐẦU', 'START')}</div>` : '';
    const stars = s.state === 'done' ? `<div class="pa-stars">${[1, 2, 3].map((n) => `<i class="${n <= s.stars ? 'on' : ''}">★</i>`).join('')}</div>` : '';
    return `<div class="pa-step" style="--x:${off}px">${bubble}<button type="button" class="pa-node img ${s.state} ${crown ? 'crown' : ''}" ${s.state === 'current' ? `style="--ring:${ring}"` : ''} data-a="node" data-l="${s.lesson.id}" data-n="${s.n}" aria-label="${esc(label)}">${face}</button>${stars}<div class="pa-lab">${esc(label)}</div></div>`;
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
    return byLesson.map((g) => `<section class="pa-sec" id="pa-${g.lesson.id}" data-l="${g.lesson.id}"><div class="pa-ban"><div class="pa-ban-t"><h2>${T('Bài', 'Lesson')} ${g.lesson.no}</h2><p>${esc(title(g.lesson))}</p></div><i class="pa-pagoda"></i><button type="button" class="pa-menu" data-a="menu" aria-label="${T('Danh sách bài', 'Lessons')}"><span></span><span></span><span></span></button></div>
      <div class="pa-nodes" style="height:${g.steps.length * STEP_H + PAD + 24}px">${ribbon(g.steps.length, w)}${g.steps.map((s, i) => nodeHtml(s, i)).join('')}<img class="pa-mascot" src="/assets/mascot/${(g.lesson.no % 2) ? 'hello' : 'like'}.png" alt=""></div></section>`).join('');
  }
  function sheetHtml() {
    if (!S.sheet) return '';
    return `<div class="pa-sheet" data-a="sheetclose"><div class="pa-sheet-in"><h3>${T('Chọn bài', 'Choose a lesson')}</h3>${S.lessons.map((l) => {
      const n = (S.st.done[l.id] && Object.keys(S.st.done[l.id]).length) || 0;
      return `<button type="button" class="pa-row" data-a="goto" data-l="${l.id}"><b>${l.no}</b><span>${esc(title(l))}<small>${esc((App.lang === 'VI' ? l.vi : l.en) || '')}</small></span><em>${n}/${PG.NODES.length}</em></button>`;
    }).join('')}</div></div>`;
  }
  function paint(scroll) {
    if (!S.root) return; S.st = store();
    S.root.innerHTML = `<div class="pa" data-no-i18n>${topbar()}<div class="pa-scroll">${S.lessons.length ? pathHtml() : `<p class="pa-empty">${T('Chưa có bài học.', 'No lessons yet.')}</p>`}</div>${sheetHtml()}</div>`;
    if (scroll) scrollToCurrent();
  }
  function scrollToCurrent() {
    const el = S.root && S.root.querySelector('.pa-node.current'); if (!el) return;
    setTimeout(() => { const y = el.getBoundingClientRect().top + window.scrollY - window.innerHeight / 2; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }, 60);
  }

  // ---------------------------------------------------------------- actions
  async function startNode(lid, n) {
    if (S.busy) return; S.busy = true;
    try {
      const res = await fetch(`/api/lessons/${encodeURIComponent(lid)}`); const json = await res.json();
      if (!json.success || !json.data) throw new Error('lesson');
      const lang = App.lang === 'VI' ? 'VI' : 'EN';
      const items = PG.buildNode(json.data, n, { lang });
      if (items.length < 4) { toast(T('Bài này chưa đủ câu hỏi.', 'Not enough questions for this step yet.')); return; }
      const save = (r) => { const st = store(); st.done[lid] = st.done[lid] || {}; const old = st.done[lid][n]; st.done[lid][n] = { stars: Math.max(r.stars, (old && old.stars) || 0), best: Math.max(r.accuracy, (old && old.best) || 0), at: Date.now() }; lsSet(KEY, st); };
      const open = (set) => PP.open({ lessonId: lid, node: n, items: set, lang, onDone: save, onExit: () => { paint(true); loadStats(); }, onClose: () => paint(), onRetry: () => open(PG.buildNode(json.data, n, { lang })) });
      open(items);
    } catch (e) { toast(T('Không tải được bài. Kiểm tra mạng.', 'Could not load the lesson. Check your connection.')); } finally { S.busy = false; }
  }
  function toast(msg) { if (App.showToast) App.showToast(msg); else alert(msg); }

  function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'sheetclose') { if (e.target === b) { S.sheet = false; paint(); } return; }
    if (a === 'menu') { S.sheet = true; paint(); return; }
    if (a === 'goto') { S.sheet = false; paint(); const el = document.getElementById('pa-' + b.dataset.l); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' }); return; }
    if (a === 'node') {
      if (b.classList.contains('locked')) return toast(T('Hoàn thành bước trước để mở khóa.', 'Finish the previous step to unlock this one.'));
      return startNode(b.dataset.l, Number(b.dataset.n));
    }
    if (a === 'chest') {
      if (b.classList.contains('locked')) return toast(T('Hoàn thành 3 bước đầu để mở rương.', 'Finish the first 3 steps to open the chest.'));
      const st = store(); if (!st.chest[b.dataset.l]) { st.chest[b.dataset.l] = Date.now(); lsSet(KEY, st); }
      toast(T('Rương đã mở! Bạn đã đi được nửa chặng của bài này.', 'Chest opened! You are past the halfway point of this lesson.'));
      paint(); return;
    }
  }

  async function loadStats() {
    try { const r = await fetch('/api/progress'); const j = await r.json(); if (j && j.success && j.data) { S.stats = j.data; if (S.root) { const c = S.root.querySelector('.pa-chips'); if (c) c.outerHTML = topbar().match(/<div class="pa-chips">[\s\S]*?<\/div>/)[0]; } } } catch (e) { /* header numbers are optional */ }
  }

  App.renderPath = function (container) {
    S.root = container; container.onclick = onClick; S.sheet = false; S.lessons = lessons(); S.st = store();
    document.body.classList.add('pa-page');
    paint(true); loadStats();
    window.addEventListener('hashchange', () => { if (!/^#\/path/.test(location.hash)) document.body.classList.remove('pa-page'); }, { once: true });
  };
})();
