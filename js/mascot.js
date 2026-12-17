/* mascot.js — shared mascot helpers and celebration pop-ups.
 * Mascot images: /assets/mascot/<name>.png (hello, cheer, thinking, idea, learning, listening,
 * practice, done, like, too_hard, wrong, success). Loaded after app.js. */
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  const NAMES = ['hello', 'cheer', 'thinking', 'idea', 'learning', 'listening', 'practice', 'done', 'like', 'too_hard', 'wrong', 'success'];
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const img = (name, h) => `<img src="/assets/mascot/${NAMES.includes(name) ? name : 'hello'}.png" alt="" style="height:${h || 80}px;width:auto;display:block;">`;
  // Pick the mascot pose that best matches the meaning of a word (keyword rules on the English gloss,
  // then a stable fallback so the same word always gets the same pose).
  const WORD_RULES = [
    [/\b(hello|hi|greet|goodbye|bye|welcome|nice to meet|see you)\b/, 'hello'],
    [/(all right|never mind|doesn't matter|does not matter|no problem|you're welcome)/, 'like'],
    [/\b(sorry|pardon|apolog)/, 'too_hard'],
    [/\b(excuse me|may i ask)\b/, 'thinking'],
    [/\b(thank|please|favou?rite|like|love|good|nice|delicious|cheap|beautiful|pretty|gift)\b/, 'like'],
    [/\b(happy|glad|great|very|wonderful|celebrate|party|birthday|festival|new year)\b/, 'cheer'],
    [/\b(teacher|student|school|class|study|learn|book|read|chinese|language|university|college|course|lesson|dictionary)\b/, 'learning'],
    [/\b(listen|hear|music|song|call|phone|telephone|radio|sound)\b/, 'listening'],
    [/\b(write|draw|practi[cs]e|exercise|homework|work|job|do|make|play|sport)\b/, 'practice'],
    [/\b(what|who|whom|whose|where|when|why|how|which|ask|question|\?)\b/, 'thinking'],
    [/\b(know|understand|think|idea|remember|name|call oneself|plan|decide)\b/, 'idea'],
    [/\b(finish|finished|done|complete|already|over|enough)\b/, 'done'],
    [/\b(win|champion|first|best|success|prize|medal)\b/, 'success'],
    [/\b(hard|difficult|tired|busy|sick|ill|hospital|doctor|cold|hot|rain|snow|late|trouble)\b/, 'too_hard'],
    [/\b(no|not|wrong|don't|never|without|mistake)\b/, 'wrong'],
  ];
  const FALLBACK = ['hello', 'cheer', 'practice', 'like', 'idea', 'learning', 'done'];
  function forWord(w) {
    const gloss = String((w && (w.meaningEn || w.meaningVi || w.m)) || '').toLowerCase();
    for (const [re, pose] of WORD_RULES) if (re.test(gloss)) return pose;
    const key = String((w && (w.hanzi || w.h)) || '');
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return FALLBACK[h % FALLBACK.length];
  }
  window.Mascot = { img, NAMES, forWord };

  // Pop-up with a mascot; closes on click, Esc, or after a few seconds.
  function celebrate({ mascot = 'success', title = '', text = '', ms = 4200 } = {}) {
    const old = document.getElementById('mascot-celebrate');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'mascot-celebrate';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(76,29,149,.35);cursor:pointer;';
    el.innerHTML = `<div style="background:#fff;border-radius:28px;padding:24px 32px;text-align:center;max-width:340px;box-shadow:0 20px 60px rgba(76,29,149,.4);animation:mascot-pop .35s ease-out;">
      <div style="display:flex;justify-content:center;">${img(mascot, 150)}</div>
      <div style="font-size:22px;font-weight:800;color:#6D28D9;margin-top:6px;">${esc(title)}</div>
      <div style="font-size:14px;color:#6B5B8E;margin-top:4px;">${esc(text)}</div></div>`;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    function close() { el.remove(); document.removeEventListener('keydown', onKey); }
    el.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    setTimeout(close, ms);
  }
  App.celebrate = celebrate;

  // Finishing a lesson (or levelling up) gets a celebration.
  const originalComplete = App.completeLesson;
  if (typeof originalComplete === 'function') {
    App.completeLesson = async function (lessonId) {
      const before = this.progress && this.progress.level;
      const result = await originalComplete.call(this, lessonId);
      const after = this.progress && this.progress.level;
      if (before != null && after != null && after > before) {
        celebrate({ mascot: 'success', title: `Level up! Lv. ${after} 升级`, text: 'Amazing progress — keep going!' });
      } else if (lessonId) {
        celebrate({ mascot: 'done', title: 'Lesson complete! 课程完成', text: 'You earned XP. See you in the next lesson!' });
      }
      return result;
    };
  }

  // Mascot on loading states and gentle motion on the hero mascots.
  const st = document.createElement('style');
  st.textContent = `
    @keyframes mascot-pop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}
    @keyframes mascot-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
    .loading-spinner{text-align:center;padding:28px 12px;color:#6B5B8E;font-weight:600}
    .loading-spinner::before{content:'';display:block;height:96px;margin-bottom:8px;background:url(/assets/mascot/thinking.png) center/contain no-repeat;animation:mascot-bob 1.4s ease-in-out infinite}
    .mascot-empty{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;color:#6B5B8E;padding:18px}
    .mascot-hero-avatar img,.pr2-mascot img{animation:mascot-bob 3.2s ease-in-out infinite}
    @media (prefers-reduced-motion:reduce){.mascot-hero-avatar img,.pr2-mascot img,.loading-spinner::before{animation:none}}`;
  document.head.appendChild(st);
})();
