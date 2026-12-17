/* practice-resume.js — pause & continue for the Practice screens.
 * While a set is open the screen's state is saved in this browser (localStorage, per tab + lesson). "Pause & exit" just leaves it; when the learner
 * opens that exercise again a dialog offers "Continue" (same questions, same position, same hearts/XP) or "Start over" (a fresh set). A finished set clears it.
 * API: App.practiceResume.save(tag, state, skipKeys) · .clear(tag) · .load(tag) · .ask(info, { onContinue, onRestart }) · .exitMsg() */
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const KEY = 'pr_resume_v1'; const MAX_AGE = 30 * 24 * 3600 * 1000;
  const rd = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  const wr = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage full or blocked: resuming is optional */ } };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = (h) => (App.lang === 'VI' && window.PracticeI18n && window.PracticeI18n.loc ? window.PracticeI18n.loc(h) : h);

  function save(tag, state, skip) {
    if (!state || state.view !== 'quiz' || !state.qs || !state.qs.length) return;
    const drop = new Set(['host', 'ctx', 'cur', 'modal'].concat(skip || []));
    let data; try { data = JSON.parse(JSON.stringify(state, (k, v) => (drop.has(k) || typeof v === 'function' ? undefined : v))); } catch (e) { return; }
    const all = rd(); all[tag] = { at: Date.now(), lang: App.lang || 'EN', data }; wr(all);
  }
  function clear(tag) { const all = rd(); if (all[tag]) { delete all[tag]; wr(all); } }
  function load(tag) {
    const e = rd()[tag]; if (!e || !e.data || Date.now() - e.at > MAX_AGE) return null;
    if ((e.lang || 'EN') !== (App.lang || 'EN')) { clear(tag); return null; } // saved questions carry text in the language they were made in
    const d = e.data; const answered = d.answeredCount != null ? d.answeredCount : (d.i || 0) + (d.locked ? 1 : 0);
    return answered > 0 && d.qs && d.i < d.qs.length ? { data: d, answered, at: e.at } : null; // nothing answered yet = nothing worth resuming
  }
  const exitMsg = () => (App.lang === 'VI'
    ? 'Dừng và thoát? Tiến độ được lưu, lần sau bạn có thể làm tiếp hoặc làm lại từ đầu. 暂停并退出？进度已保存。'
    : 'Pause and exit? Your progress is saved — next time you can continue or start over. 暂停并退出？进度已保存，下次可继续或重新开始。');

  // "Continue where you left off?" dialog, shown when the learner opens an exercise that has an unfinished set.
  // info = { title, skill, mode, answered, total, leftMs, at }; hooks = { onContinue(), onRestart() }
  function ago(at) {
    const m = Math.round((Date.now() - at) / 60000);
    return m < 1 ? 'Last saved just now · 刚刚保存' : m < 60 ? `Last saved ${m} min ago · ${m}分钟前保存` : m < 1440 ? `Last saved ${Math.round(m / 60)} h ago · ${Math.round(m / 60)}小时前保存` : `Last saved ${Math.round(m / 1440)} day(s) ago · ${Math.round(m / 1440)}天前保存`;
  }
  function ask(info, hooks) {
    document.querySelectorAll('.pr-md').forEach((e) => e.remove());
    const total = info.total || 0; const n = Math.min(total, info.answered || 0); const pct = total ? Math.round((n / total) * 100) : 0; const resumeAt = Math.min(total, n + 1);
    const m = document.createElement('div'); m.className = 'pr-md'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = loc(`<div class="pr-mc"><button type="button" class="pr-x" data-pr="cancel" aria-label="Close">✕</button>
      <div class="pr-mh"><img src="/assets/mascot/practice.png" alt=""><div><h2>Continue where you left off? <span>继续上次的学习吗？</span></h2><p>You have an unfinished session. Choose how you want to begin.</p></div></div>
      <div class="pr-mi"><div class="pr-mt"><b>${esc(info.title || '')}</b><span>${esc(info.skill || '')}${info.mode ? ' · ' + esc(info.mode) : ''}</span>
        <span class="pr-q">Question ${resumeAt} of ${total}${info.leftMs != null ? ` · ⏱ ${Math.ceil(info.leftMs / 60000)} min left` : ''}</span><small>${esc(ago(info.at || Date.now()))}</small></div>
        <div class="pr-mb"><div class="pr-bar"><i style="width:${pct}%"></i></div><b>${pct}%</b></div></div>
      <button type="button" class="pr-big" data-pr="continue"><i>▶</i><span><b>Continue · 继续</b><small>Resume at question ${resumeAt}</small></span></button>
      <button type="button" class="pr-big alt" data-pr="restart"><i>↻</i><span><b>Start Over · 重新开始</b><small>Restart from question 1</small></span></button>
      <div class="pr-warn">ⓘ Starting over will replace the saved attempt. · 重新开始将覆盖已保存的进度。</div>
      <button type="button" class="pr-cancel" data-pr="cancel">Cancel · 取消</button></div>`);
    const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    m.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-pr]');
      if (e.target === m || (b && b.dataset.pr === 'cancel')) { close(); return; }
      if (!b) return; close();
      if (b.dataset.pr === 'continue') hooks.onContinue(); else hooks.onRestart();
    });
    document.addEventListener('keydown', onKey); (document.fullscreenElement || document.querySelector('.pr-fs-fake') || document.body).appendChild(m);
    const f = m.querySelector('[data-pr="continue"]'); if (f) f.focus();
  }

  // "Leave this session?" dialog (the exit button of a running set). info = { title, skill, mode, n (current question), total, answered };
  // hooks = { onSave(), onDiscard() }. "Keep learning" just closes it.
  function confirmExit(info, hooks) {
    document.querySelectorAll('.pr-md').forEach((e) => e.remove());
    const total = info.total || 0; const pct = total ? Math.round(((info.answered || 0) / total) * 100) : 0;
    const m = document.createElement('div'); m.className = 'pr-md'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = loc(`<div class="pr-mc"><button type="button" class="pr-x" data-pr="keep" aria-label="Close">✕</button>
      <div class="pr-mh"><img src="/assets/mascot/thinking.png" alt=""><div><h2>Leave this session? <span>确定退出当前学习吗？</span></h2><p>You have unfinished work. Would you like to save your progress before leaving?</p></div></div>
      <div class="pr-mi"><div class="pr-mt"><b>${esc(info.title || '')}</b><span>${esc(info.skill || '')}${info.mode ? ' · ' + esc(info.mode) : ''}</span><span class="pr-q">Question ${Math.min(total, info.n || 1)} of ${total}</span></div>
        <div class="pr-mb"><div class="pr-bar"><i style="width:${pct}%"></i></div><b>${pct}% complete</b></div></div>
      <button type="button" class="pr-big" data-pr="save"><i>☁</i><span><b>Save & Exit · 保存并退出</b><small>Resume from this point next time.</small></span></button>
      <button type="button" class="pr-big alt" data-pr="discard"><i>⎋</i><span><b>Exit Without Saving · 不保存并退出</b><small>Unsaved answers from this session will be lost.</small></span></button>
      <div class="pr-warn">ⓘ Leaving without saving will discard unsaved changes. · 不保存将丢失未保存的进度。</div>
      <button type="button" class="pr-cancel" data-pr="keep">← Keep Learning · 继续学习</button></div>`);
    const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    m.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-pr]');
      if (e.target === m || (b && b.dataset.pr === 'keep')) { close(); return; }
      if (!b) return; close();
      if (b.dataset.pr === 'save') hooks.onSave(); else hooks.onDiscard();
    });
    document.addEventListener('keydown', onKey); (document.fullscreenElement || document.querySelector('.pr-fs-fake') || document.body).appendChild(m);
    const f = m.querySelector('[data-pr="save"]'); if (f) f.focus();
  }

  // ---- Full-screen mode for the exercise screens: a button next to "Exit" fills the whole screen with the exercise (Esc or the same button leaves it).
  // Browsers without the Fullscreen API (iPhone Safari) get a CSS fallback that covers the page.
  const fsEl = () => document.fullscreenElement || document.querySelector('.pr-fs-fake');
  const fsHtml = (on) => `⛶<span class="t"> ${esc(loc(on ? 'Exit full screen · 退出全屏' : 'Full screen · 全屏'))}</span>`;
  // Full screen shows the exercise at ONE steady scale: the zoom is worked out once per screen / window size (0.8 at most, down to 0.55) with room
  // reserved for the answer explanation, and is then kept for every question and after "Check" — so the question never jumps or changes size when the
  // explanation appears. If a long question + explanation is still taller than the window, the full-screen area simply scrolls.
  const FB_SEL = '.mx-fb, .lp-fb, .cp-fb, .cp-bfb, .cb-fb, .pm-fb, .fm-fb, .gp-fb, .gp-cfb, .gp-bfb, .gp-efb, .gp-tfb, .vp-ifb, .vp-ffb, .vp-fb, .vp-fb2, .sp-advice';
  function fit(host) {
    const el = fsEl(); const root = host && host.querySelector ? host.querySelector('.vp, .mx-fin') : null; if (!root) return;
    if (!el || !(el === host || el.contains(host))) { root.style.zoom = ''; root.style.maxWidth = ''; host._prFitMem = null; return; }
    const before = root.style.zoom; root.style.maxWidth = 'none';
    const title = (root.querySelector('.vp-ptitle') || {}).textContent || '';
    const key = `${el.clientWidth}x${el.clientHeight}|${title}`; const mem = host._prFitMem || (host._prFitMem = {});
    let z = mem.key === key ? mem.z : null;
    if (z == null) {
      z = 0.8; root.style.zoom = String(z);
      const spacer = root.querySelector(FB_SEL) ? null : document.createElement('div');   // no explanation on screen yet: reserve its height
      if (spacer) { spacer.style.height = '150px'; root.appendChild(spacer); }
      let n = 0;
      while (el.scrollHeight > el.clientHeight + 2 && z > 0.55 && n < 8) { z = Math.round((z - 0.05) * 100) / 100; root.style.zoom = String(z); n++; }
      if (spacer) spacer.remove();
      mem.key = key; mem.z = z;
    }
    root.style.zoom = String(z);
    if (before !== root.style.zoom) { window._prFit = true; try { window.dispatchEvent(new Event('resize')); } finally { window._prFit = false; } } // matching lines are redrawn for the new zoom
  }
  let fsLast = null;
  function fsSync() {
    const cur = fsEl();
    document.querySelectorAll('.pr-fs-on').forEach((e) => { if (e !== cur) e.classList.remove('pr-fs-on'); });
    if (cur) cur.classList.add('pr-fs-on');
    document.querySelectorAll('.pr-fsb').forEach((b) => { b.innerHTML = fsHtml(!!cur); b.setAttribute('aria-pressed', cur ? 'true' : 'false'); });
    if (!cur) document.body.style.overflow = document.querySelector('.mx-full') ? 'hidden' : '';
    document.querySelectorAll('.vp, .mx-fin').forEach((root) => { if (!cur) { root.style.zoom = ''; root.style.maxWidth = ''; } });
    const target = cur || fsLast; fsLast = cur; if (target) mobile(target); // re-lay the screen out for the new mode (info column right / bottom, zoom)
  }
  let fsLeaving = false;
  function fsLeave() {
    if (fsLeaving) return; fsLeaving = true; setTimeout(() => { fsLeaving = false; }, 800); // exiting is asynchronous: never re-enter while it is under way
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    document.querySelectorAll('.pr-fs-fake').forEach((e) => e.classList.remove('pr-fs-fake'));
    fsSync();
  }
  function fsToggle(el) {
    if (fsEl()) { fsLeave(); return; }
    const fake = () => { el.classList.add('pr-fs-fake'); document.body.style.overflow = 'hidden'; fsSync(); };
    // Touch screens (iPad / phone) use the in-page full screen: the browser's own full screen can be left by an OS swipe gesture mid-writing.
    const touch = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    if (!touch && el.requestFullscreen) el.requestFullscreen().then(fsSync).catch(fake); else fake();
  }
  function addFullButton(host) {
    if (!host) return; host.querySelectorAll('.pr-fsb').forEach((b) => b.remove());
    const exit = host.querySelector('.vp-exit:not(.sm), .mx-exit'); if (!exit || !exit.parentNode) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pr-fsb'; b.innerHTML = fsHtml(!!fsEl()); b.setAttribute('aria-pressed', fsEl() ? 'true' : 'false');
    b.addEventListener('click', (e) => { e.stopPropagation(); fsToggle(host); });
    exit.parentNode.insertBefore(b, exit);
    // tools group: [sound bell] [full screen] [Exit] stay together on one line, next to the bell
    host.querySelectorAll('.pr-tools').forEach((w) => { while (w.firstChild) w.parentNode.insertBefore(w.firstChild, w); w.remove(); });
    const bell = host.querySelector('.vp-exit.sm'); const bar = exit.parentNode; const tools = document.createElement('span'); tools.className = 'pr-tools';
    bar.insertBefore(tools, bell && bell.parentNode === bar ? bell : b); if (bell && bell.parentNode === bar) tools.appendChild(bell); tools.appendChild(b); tools.appendChild(exit);
    addTopNav(host, bar);
  }
  // ---- spoken audio (App.playAudio): "Next question" stays dimmed until the word / sentence has finished playing
  const AU = { busy: false, t: 0, poll: null, hooked: null };
  const audioBusy = () => AU.busy;
  function auNotify() { document.querySelectorAll('.pr-next').forEach((b) => { b.disabled = !!b._base || (AU.busy && !b._noGate); }); }
  function auFree() { if (AU.busy) { AU.busy = false; auNotify(); } if (AU.poll) { clearInterval(AU.poll); AU.poll = null; } }
  function auHook() {
    const el = App._ttsAudioEl; if (!el || AU.hooked === el) return; AU.hooked = el;
    ['ended', 'error', 'emptied', 'abort'].forEach((ev) => el.addEventListener(ev, () => { if (Date.now() - AU.t > 300) auFree(); }));
    el.addEventListener('playing', () => { AU.busy = true; auNotify(); });
  }
  if (typeof App.playAudio === 'function') {
    const orig = App.playAudio;
    App.playAudio = function () {
      const r = orig.apply(this, arguments);
      try {
        auHook(); AU.busy = true; AU.t = Date.now(); auNotify();
        if (!AU.poll) AU.poll = setInterval(() => { // also covers the speech-synthesis fallback and sources that never start
          const el = App._ttsAudioEl; const playing = el && !el.paused && !el.ended; const speaking = window.speechSynthesis && window.speechSynthesis.speaking;
          if (!playing && !speaking && Date.now() - AU.t > 1800) auFree();
          if (Date.now() - AU.t > 20000) auFree();
        }, 250);
      } catch (e) { /* optional */ }
      return r;
    };
  }

  // Previous / Next question: a row right under the top bar (Previous on the left, Next on the right). They press the real buttons of the screen
  // (which are hidden), so they work for every kind of exercise and also in full-screen mode, without scrolling down.
  const SEL = (w) => ['vp', 'cp', 'gp', 'lp', 'rp', 'sp', 'ex', 'mx', 'wp'].map((k) => `[data-${k}="${w}"]`).join(',');
  const PREV = SEL('prev') + ',[data-mx="back"],[data-mx="fprev"]'; const NEXT = SEL('next') + ',[data-mx="fnext"]';
  function addTopNav(host, bar) {
    host.querySelectorAll('.pr-navtop').forEach((n) => n.remove());
    const prevs = Array.from(host.querySelectorAll(PREV)); const nexts = Array.from(host.querySelectorAll(NEXT));
    if (!prevs.length && !nexts.length) return;
    const lab = (els, d) => { const e = els[0]; return e ? e.textContent.replace(/\s+/g, ' ').trim() : d; };
    const row = document.createElement('div'); row.className = 'pr-navtop';
    const pb = document.createElement('button'); pb.type = 'button'; pb.className = 'pr-prev'; pb.textContent = lab(prevs, '‹ Previous 上一题');
    const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'pr-next'; nb.textContent = lab(nexts, 'Next 下一题 →');
    const live = (els) => els.find((e) => !e.disabled);
    pb.disabled = !live(prevs); nb._base = !live(nexts); nb._noGate = nexts.some((e) => e.matches('[data-ex]')); // the exam lets you move freely
    nb.disabled = nb._base || (AU.busy && !nb._noGate);
    pb.addEventListener('click', (e) => { e.stopPropagation(); const t = live(prevs); if (t) t.click(); });
    nb.addEventListener('click', (e) => { e.stopPropagation(); const t = live(nexts); if (t) t.click(); });
    row.appendChild(pb); row.appendChild(nb); bar.parentNode.insertBefore(row, bar.nextSibling);
    prevs.concat(nexts).forEach((e) => e.classList.add('pr-real')); // the originals stay in the DOM (hidden) and do the work
  }
  document.addEventListener('fullscreenchange', fsSync);
  window.addEventListener('resize', () => { if (window._prFit) return; const el = fsEl(); if (el) mobile(el); });
  window.addEventListener('hashchange', fsLeave);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.querySelector('.pr-fs-fake') && !document.querySelector('.pr-md')) fsLeave(); });

  // Typing exercises: Enter checks (each screen does that itself), Enter again = next question, Ctrl+Enter = previous question.
  // Runs in the capture phase so a second Enter inside the (checked) input never re-checks.
  const TYPING = '#lp-in, #gp-in, .vw-input, [data-wp="val"]';
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat || e.isComposing || e.keyCode === 229 || e.altKey || e.shiftKey) return;
    if (document.querySelector('.pr-md')) return;
    // Where the Previous / Next buttons live: the proxy row on top (.pr-navtop) or, for screens without it (vocabulary Write the Word), the screen's own data-vp buttons.
    const row = document.querySelector('.pr-navtop'); if (!document.querySelector(TYPING)) return;
    const pick = (proxy, vp) => (row && row.querySelector(proxy)) || document.querySelector(`[data-vp="${vp}"]`);
    const t = e.target; const inInput = !!(t && t.matches && t.matches(TYPING));
    if (e.ctrlKey || e.metaKey) { const pb = pick('.pr-prev', 'prev'); if (pb && !pb.disabled) { e.preventDefault(); e.stopPropagation(); pb.click(); } return; }
    if (t && !inInput && t.closest && t.closest('button, a, textarea, select, input:not([disabled]), [role="button"]')) return;
    const nb = pick('.pr-next', 'next'); if (!nb || nb.disabled) return; // the real Next only exists once the answer is checked
    e.preventDefault(); e.stopPropagation(); nb.click();
  }, true);

  // Phone / narrow layout: the explanation + progress column (tips, mini lessons, lesson progress…) goes to the very BOTTOM of the screen,
  // under the question AND its Check / Next buttons. Wide layout: unchanged (column on the right).
  const MQ = window.matchMedia ? window.matchMedia('(max-width:1350px)') : null;
  function restoreAsides(root) {
    root.querySelectorAll('.vp-side, .mx-side').forEach((a) => { if (a._home && a._home.p.isConnected) { a._home.p.insertBefore(a, a._home.n && a._home.n.parentNode === a._home.p ? a._home.n : null); a._home = null; } });
  }
  function mobile(host) {
    if (!host) return; try { addFullButton(host); } catch (e) { /* optional */ }
    // leaving the exercise (Exit, back to the list) or finishing the set (result screen) = no exit button on screen: leave full screen automatically
    try { const fe = fsEl(); if (fe && (fe === host || fe.contains(host)) && !host.querySelector('.vp-exit:not(.sm), .mx-exit')) { fsLeave(); return; } } catch (e) { /* optional */ }
    // full screen: when the result panel appears after an answer, bring it into view (the learner never has to leave full screen to read it)
    try {
      const fb = host.querySelector('.mx-fb, .lp-fb, .cp-fb, .cp-bfb, .cb-fb, .pm-fb, .fm-fb, .gp-fb, .gp-cfb, .gp-bfb, .gp-efb, .gp-tfb, .vp-ifb, .vp-ffb, .vp-fb, .sp-advice');
      if (fb && !host._fbShown && fsEl()) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      host._fbShown = !!fb;
    } catch (e) { /* optional */ } const root = host.querySelector('.vp, .mx-wrap'); if (!root) return;
    const asides = Array.from(root.querySelectorAll('.vp-side, .mx-side')).filter((a) => !a._home);
    const wideFs = !!fsEl() && window.innerWidth >= 1000; // full screen on a wide screen: keep the info column on the right
    if (wideFs) restoreAsides(root);
    else if (MQ && MQ.matches) asides.forEach((a) => { if (a.parentElement && a.parentElement !== root) { a._home = { p: a.parentElement, n: a.nextSibling }; root.appendChild(a); } });
    if (fsEl()) fit(host);
  }
  if (MQ && MQ.addEventListener) MQ.addEventListener('change', () => { // crossing the breakpoint: put the columns back / move them down
    document.querySelectorAll('.vp, .mx-wrap').forEach((root) => {
      if (!MQ.matches) root.querySelectorAll('.vp-side, .mx-side').forEach((a) => { if (a._home && a._home.p.isConnected) { a._home.p.insertBefore(a, a._home.n && a._home.n.parentNode === a._home.p ? a._home.n : null); a._home = null; } });
      else mobile(root.parentElement || root);
    });
  });
  App.practiceLayout = { mobile, fullToggle: fsToggle };

  const st = document.createElement('style');
  st.textContent = '.pr-md{position:fixed;inset:0;z-index:9999;background:rgba(45,27,78,.45);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}'
    + '.pr-mc{position:relative;width:min(640px,100%);background:linear-gradient(180deg,#F6EEFF,#fff 40%);border-radius:28px;padding:22px 24px 16px;box-shadow:0 24px 70px rgba(76,29,149,.35);color:#2D1B4E}'
    + '.pr-x{position:absolute;right:16px;top:16px;width:36px;height:36px;border-radius:50%;border:0;background:#fff;box-shadow:0 2px 8px rgba(124,58,237,.2);font-size:16px;cursor:pointer;color:#4C3A75}'
    + '.pr-mh{display:flex;gap:14px;align-items:center;padding-right:40px}.pr-mh img{width:110px;height:auto;flex:none}.pr-mh h2{font-size:24px;line-height:1.2;margin:0 0 4px;color:#2D1B4E}.pr-mh h2 span{display:block;font-size:20px}.pr-mh p{margin:0;color:#4C3A75;font-size:14px}'
    + '.pr-mi{display:flex;flex-direction:column;gap:10px;background:#F3EAFE;border:1.5px solid #E4D9FA;border-radius:18px;padding:14px 16px;margin:14px 0}.pr-mt{display:flex;flex-direction:column;gap:3px}.pr-mt b{font-size:20px}.pr-mt span{font-size:14px;color:#4C3A75;font-weight:600;text-transform:capitalize}.pr-mt span.pr-q{text-transform:none}.pr-mt small{color:#6B5A91}'
    + '.pr-mb{display:flex;align-items:center;gap:12px}.pr-bar{flex:1;height:12px;border-radius:99px;background:#E4D9FA;overflow:hidden}.pr-bar i{display:block;height:100%;background:linear-gradient(90deg,#7C3AED,#A855F7);border-radius:99px}.pr-mb b{color:#7C3AED}'
    + '.pr-big{display:flex;align-items:center;gap:16px;width:100%;border:2.5px solid #7C3AED;border-radius:18px;padding:12px 18px;margin-bottom:10px;cursor:pointer;background:linear-gradient(135deg,#7C3AED,#9333EA);color:#fff;text-align:left}'
    + '.pr-big i{font-style:normal;font-size:26px;width:44px;text-align:center;border-right:1.5px solid rgba(255,255,255,.4);padding-right:14px}.pr-big span{display:flex;flex-direction:column}.pr-big b{font-size:20px}.pr-big small{font-size:14px;opacity:.9}'
    + '.pr-big.alt{background:#fff;color:#7C3AED}.pr-big.alt i{border-color:#C4B5FD}.pr-big.alt small{color:#4C3A75}.pr-big:hover{filter:brightness(1.05)}'
    + '.pr-warn{background:#FFEDD5;color:#7C2D12;border-radius:14px;padding:10px 14px;font-size:14px;margin:2px 0 8px}.pr-cancel{display:block;margin:0 auto;border:0;background:none;color:#4C3A75;font-size:16px;cursor:pointer;padding:6px 14px}'
    + '@media(max-width:520px){.pr-mh img{width:72px}.pr-mh h2{font-size:19px}.pr-mh h2 span{font-size:16px}}';
  // Fill in the Word / Fill in the Blank: the characters scale with their cells (never bigger than the tile / answer box) on every screen size.
  st.textContent += '.vp .vp-ftiles{gap:clamp(10px,2.5vw,18px)}.vp .vp-ftile{width:clamp(64px,16vw,120px);height:clamp(72px,17vw,108px);font-size:clamp(34px,8vw,64px);line-height:1;overflow:hidden;padding:0}'
    + '.vp .vp-fopt{width:clamp(92px,24vw,150px);height:clamp(72px,18vw,100px);font-size:clamp(32px,7.5vw,54px);line-height:1;overflow:hidden;padding:0}'
    + '.gp-sent{gap:clamp(8px,2vw,14px)}.gp-tok{min-width:0;padding:12px clamp(8px,2vw,16px);font-size:clamp(24px,6vw,38px);line-height:1.15;overflow-wrap:anywhere}.gp-tok.blank{min-width:clamp(86px,22vw,130px)}.gp-tok.blank span{min-width:clamp(52px,14vw,80px)}';
  // Everything in the practice screens is one size smaller (90%). Full screen sets its own zoom (fit()).
  st.textContent += '.vp,.mx-fin{zoom:.9}';
  st.textContent += '@keyframes prGlow{0%,100%{box-shadow:0 0 0 0 rgba(124,58,237,.55);transform:scale(1)}50%{box-shadow:0 0 0 12px rgba(124,58,237,0);transform:scale(1.06)}}.pr-glow:not(:disabled){animation:prGlow 1s ease-in-out 4}';
  // Matching exercises (Word Match, Listen & Match, Sentence Match): left column flush left, right column flush right, with a clear gap in the
  // middle so the connecting lines / arrows can be seen on every screen size.
  st.textContent += '.vp .vp-mcols.m,div.lp-mcols{display:grid;grid-template-columns:minmax(0,41%) minmax(0,41%);justify-content:space-between;column-gap:0;max-width:none;width:100%}'
    + '.vp .vp-mcols.m>div:nth-of-type(1),div.lp-mcols>div:nth-of-type(1){justify-self:start;width:100%}.vp .vp-mcols.m>div:nth-of-type(2),div.lp-mcols>div:nth-of-type(2){justify-self:end;width:100%}'
    + '@media(max-width:560px){.vp .vp-mcols.m,div.lp-mcols{grid-template-columns:minmax(0,44%) minmax(0,44%)}.vp-mr,.lp-mr{font-size:15px;gap:6px;padding:0 8px 0 6px;height:58px}.vp-mr b,.lp-mr b{font-size:17px;min-width:0}.vp-mr.r b,.lp-mr.w b,.vp-mr.r{font-size:14px!important;line-height:1.15;overflow-wrap:anywhere}.vp-mr,.lp-mr{overflow:hidden}.vp-mr small,.lp-mr small{font-size:11px}.vp-mi,.lp-mn,.lp-dotc{width:24px;height:24px;font-size:13px}.lp-mplay{width:34px;height:34px}.lp-mw{display:none}}';
  // phone in full screen: only the exercise (question, answers, result) — no progress / tips / mini-lesson column
  st.textContent += '@media(max-width:999px){.pr-fs-on .vp-side,.pr-fs-fake .vp-side,.pr-fs-on .mx-side,.pr-fs-fake .mx-side{display:none!important}}';
  st.textContent += '@media(min-width:1000px){.pr-fs-on .vp-grid,.pr-fs-on .vp-grid.q,.pr-fs-fake .vp-grid,.pr-fs-fake .vp-grid.q,.pr-fs-on .ov-grid,.pr-fs-fake .ov-grid{grid-template-columns:minmax(0,1fr) 320px}.pr-fs-on .mx-grid,.pr-fs-fake .mx-grid{grid-template-columns:minmax(0,1fr) 320px}.pr-fs-on .vp-side,.pr-fs-fake .vp-side{display:block}.pr-fs-on .vp-mgrid,.pr-fs-fake .vp-mgrid{grid-template-columns:minmax(0,1fr) 270px}}';
  st.textContent += '.pr-tools{display:inline-flex;align-items:center;gap:8px;flex-wrap:nowrap;margin-left:auto}.pr-real{display:none!important}'
    + '.pr-navtop{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px 0 12px}'
    + '.pr-prev,.pr-next{border-radius:999px;padding:12px 26px;font-size:16px;font-weight:800;cursor:pointer;min-height:48px;max-width:48%}'
    + '.pr-prev{border:2px solid #C4B5FD;background:#fff;color:#5B21B6}.pr-next{margin-left:auto;border:0;background:linear-gradient(135deg,#7C3AED,#9333EA);color:#fff;box-shadow:0 6px 16px rgba(124,58,237,.3)}'
    + '.pr-prev:disabled,.pr-next:disabled{opacity:.4;cursor:not-allowed;box-shadow:none}'
    + '@media(max-width:700px){.pr-fsb .t{display:none}.pr-fsb{padding:11px 14px}.pr-prev,.pr-next{padding:11px 16px;font-size:14px}}';
  st.textContent += '.pr-fsb{border:2px solid #C4B5FD;background:#fff;color:#7C3AED;border-radius:14px;padding:11px 18px;font-size:15px;font-weight:800;cursor:pointer;min-height:48px;white-space:nowrap}.pr-fsb:hover{background:#F6F1FF}'
    + '.pr-fs-on,.pr-fs-fake{background:linear-gradient(160deg,#EFE4FF,#F7EEFF 45%,#FDEBF5);overflow:auto;padding:16px 20px 40px;box-sizing:border-box}'
    + '.pr-fs-fake{position:fixed;inset:0;z-index:9500;width:auto;height:auto}.pr-fs-on:fullscreen{width:100vw;height:100vh}'
    + '@media(max-width:520px){.pr-fsb{padding:11px 14px;font-size:14px}}';
  // The exit button of every practice screen: bigger, purple.
  st.textContent += '.vp-exit:not(.sm){background:linear-gradient(135deg,#7C3AED,#9333EA);color:#fff;border:2px solid #7C3AED;border-radius:16px;padding:13px 26px;font-size:17px;font-weight:800;letter-spacing:.2px;min-height:48px;box-shadow:0 6px 16px rgba(124,58,237,.35)}'
    + '.vp-exit:not(.sm):hover{filter:brightness(1.08);transform:translateY(-1px)}.vp-exit:not(.sm):focus-visible{outline:3px solid #C4B5FD;outline-offset:2px}'
    + '@media(max-width:520px){.vp-exit:not(.sm){padding:11px 18px;font-size:15px}}';
  document.head.appendChild(st);
  App.practiceResume = { save, clear, ask, confirmExit, exitMsg, load };
})();
