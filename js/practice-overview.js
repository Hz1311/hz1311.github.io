/* practice-overview.js — Practice 练习 overview: choose a lesson, 6 skill cards, Smart Review, HSK Exam, weekly progress.
 * Mounted by practice2.js (App.practiceOverview.mount). Numbers come only from this browser's own practice records
 * (vp_mastery_v1 / pr_daily_v1 written by vocab-practice.js). Speaking and HSK Exam have no content yet → shown as "Coming soon". */
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } } };
  const SKILLS = [
    { tab: 'vocab', en: 'Vocabulary', zh: '词汇', cls: 'v', pv: '<img src="/assets/practice/art-vocab.png" alt="">', desc: '5 practice modes' },
    { tab: 'chars', en: 'Characters', zh: '汉字', cls: 'c', pv: '<img src="/assets/practice/art-chars.png" alt="">', desc: 'Characters, pinyin, look-alikes' },
    { tab: 'grammar', en: 'Grammar', zh: '语法', cls: 'g', pv: '<img src="/assets/practice/art-grammar.png" alt="">', desc: 'Sentence patterns' },
    { tab: 'listening', en: 'Listening', zh: '听力', cls: 'l', pv: '<img src="/assets/practice/art-listen.png" alt="">', desc: 'Listen and choose' },
    { tab: 'reading', en: 'Reading', zh: '阅读', cls: 'r', pv: '<img src="/assets/practice/art-read.png" alt="">', desc: 'Read dialogues and answer' },
    { tab: 'speaking', en: 'Speaking', zh: '口语', cls: 's', pv: '<img src="/assets/practice/art-speak.png" alt="">', desc: 'Listen, repeat, record' },
    { tab: 'translate', en: 'Translate', zh: '翻译', cls: 't', pv: '<span class="ov-emo">🔤</span>', desc: 'HSK 1 translation by topic' },
  ];
  const st = { host: null, ctx: null, level: null, lessonId: null };
  const mascot = (n, h) => `<img src="/assets/mascot/${n}.png" alt="" style="height:${h}px;width:auto;display:block;">`;
  const lessonLabel = (l) => `${/^found/i.test(l.id) ? 'Foundation' : 'Lesson'} ${String(l.no).padStart(2, '0')} · ${l.zh || ''}`;

  function stats() {
    const all = LS.get('vp_mastery_v1', {}); let due = 0; let best = null;
    Object.keys(all).forEach((id) => { const n = Object.keys(all[id].wrong || {}).length; due += n; if (n && (!best || n > best.n)) best = { id, n }; });
    const L = all[st.lessonId] || { modes: {}, total: 0 };
    const ids = new Set(); Object.values(L.modes || {}).forEach((m) => Object.keys(m).forEach((h) => ids.add(h)));
    const mastered = Math.min([...ids].filter((h) => !(L.wrong || {})[h]).length, L.total || 0);
    return { due, best, mastered, total: L.total || 0 };
  }
  function week() {
    const log = LS.get('pr_daily_v1', {}); const now = new Date(); const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n, i) => {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      const e = log[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`] || log[d.toISOString().slice(0, 10)];
      return { n, pct: e && e.n ? Math.round(e.ok / e.n * 100) : null };
    });
  }

  function html() {
    const lessons = st.ctx.lessons; const cur = lessons.find((l) => l.id === st.lessonId) || lessons[0];
    const lv = st.level || cur.level; const s = stats(); const wk = week();
    const levels = [...new Set(lessons.map((l) => l.level))];
    const cards = SKILLS.map((k) => {
      const extra = k.tab === 'vocab' && s.total ? `<em>${s.mastered} / ${s.total} mastered</em>` : '';
      const bar = k.tab === 'vocab' && s.total ? `<div class="ov-bar"><i style="width:${Math.round(s.mastered / s.total * 100)}%"></i></div>` : '';
      return `<button type="button" class="ov-skill ${k.cls}" data-ov="skill" data-tab="${k.tab || ''}" ${k.tab ? '' : 'disabled'}><b>${k.en} · ${k.zh}</b><div class="ov-art">${k.pv}</div>
        <div class="ov-sf"><span>${k.desc}</span>${extra}<i class="ov-go">→</i></div>${bar}</button>`;
    }).join('');
    const bars = wk.map((d) => `<div class="ov-col"><div class="ov-bv"><i style="height:${d.pct == null ? 0 : Math.max(d.pct, 4)}%"></i></div><small>${d.pct == null ? '–' : d.pct + '%'}</small><small>${d.n}</small></div>`).join('');
    const none = wk.every((d) => d.pct == null);
    return `<div class="ov"><div class="ov-crumb">🏠 › <b>Practice</b> 练习</div>
      <div class="ov-grid"><div>
        <div class="ov-head"><h1 class="ov-title">Practice · 练习</h1><p class="ov-sub">Train what you've learned, one step at a time. 一步一步，巩固所学。</p></div>
        <div class="ov-hero">${mascot('practice', 170)}<div><h2>Ready to practice?</h2><p>Choose a lesson and build your skills.</p>
          <button type="button" class="ov-start" data-ov="skill" data-tab="vocab">▶ Start Practice 开始练习</button></div><img class="ov-deco" src="/assets/practice/hero-deco.png" alt=""></div>
        <h2 class="ov-h">Choose your lesson · 选择课程</h2>
        <div class="ov-sel"><select data-ov-sel="level" aria-label="HSK level">${levels.map((c) => `<option value="${esc(c)}" ${c === lv ? 'selected' : ''}>${esc(String(c).toUpperCase())}</option>`).join('')}</select>
          <select data-ov-sel="lesson" aria-label="Lesson">${lessons.filter((l) => l.level === lv).map((l) => `<option value="${esc(l.id)}" ${l.id === cur.id ? 'selected' : ''}>${esc(lessonLabel(l))}</option>`).join('')}</select></div>
        <h2 class="ov-h">Practice by skill · 专项练习</h2><div class="ov-skills">${cards}</div>
      </div></div></div>`;
  }

  function paint() { if (st.host) st.host.innerHTML = window.PracticeI18n ? window.PracticeI18n.loc(html()) : html(); }

  App.practiceOverview = {
    mount(host, ctx) {
      st.host = host; st.ctx = ctx;
      if (!ctx.lessons.some((l) => l.id === st.lessonId)) st.lessonId = ctx.lessonId;
      if (!host._ov) {
        host._ov = true;
        host.addEventListener('click', (e) => {
          if (!host.querySelector('.ov')) return;
          const el = e.target.closest('[data-ov]'); if (!el || el.disabled) return;
          if (el.dataset.ov === 'skill' && el.dataset.tab) st.ctx.onOpen(el.dataset.tab, st.lessonId);
          else if (el.dataset.ov === 'review') { const b = stats().best; if (b) { if (App.vocabPractice) App.vocabPractice.wantReview = true; st.ctx.onOpen('vocab', b.id); } }
        });
        host.addEventListener('change', (e) => {
          const t = e.target.dataset && e.target.dataset.ovSel; if (!t || !host.querySelector('.ov')) return;
          if (t === 'level') { st.level = e.target.value; const l = st.ctx.lessons.find((x) => x.level === st.level); if (l) st.lessonId = l.id; } else st.lessonId = e.target.value;
          paint();
        });
      }
      paint();
    },
  };

  const CSS = `
  .ov{max-width:1180px;margin:0 auto;color:#2D1B4E}.ov *{box-sizing:border-box}
  .ov-crumb{display:inline-block;background:#fff;border-radius:999px;padding:6px 16px;font-size:13px;margin-bottom:6px;box-shadow:0 2px 8px rgba(124,58,237,.12)}
  .ov-grid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px}@media(max-width:1350px){.ov-grid{grid-template-columns:1fr}.ov-grid>aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;align-items:start}}
  .ov-title{margin:6px 0 0;font-size:32px;border-left:4px solid #F43F8E;padding-left:12px}.ov-sub{margin:2px 0 12px 16px;color:#6B5B8E}
  .ov-hero{display:flex;align-items:center;gap:20px;padding:12px 30px;border-radius:26px;background:linear-gradient(120deg,#E9D5FF,#F3E8FF 60%,#FCE7F3);box-shadow:0 4px 18px rgba(124,58,237,.12)}
  .ov-hero h2{margin:0;font-size:34px;color:#2D1B4E}.ov-hero p{margin:4px 0 14px;color:#5B4B7E;font-size:17px}
  .ov-start{border:0;border-radius:999px;padding:14px 38px;font-size:18px;font-weight:800;color:#fff;background:linear-gradient(135deg,#7C3AED,#9F67FF);box-shadow:0 8px 20px rgba(124,58,237,.35);cursor:pointer}
  .ov-h{font-size:20px;margin:18px 0 10px;border-left:4px solid #F43F8E;padding-left:10px}
  .ov-sel{display:flex;gap:10px;flex-wrap:wrap;background:rgba(255,255,255,.75);border-radius:18px;padding:10px 14px}.ov-sel select{border:1.5px solid #DDD0FA;border-radius:12px;padding:9px 12px;font-weight:700;background:#fff;color:#2D1B4E;max-width:100%}.ov-sel select:nth-child(2){flex:1;min-width:160px}
  .ov-skills{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
  .ov-skill{text-align:left;border:0;border-radius:20px;padding:14px;cursor:pointer;color:#2D1B4E;display:flex;flex-direction:column;gap:8px;box-shadow:0 4px 16px rgba(124,58,237,.12)}
  .ov-skill:hover:not(:disabled){transform:translateY(-3px)}.ov-skill:disabled{opacity:.6;cursor:default}
  .ov-skill b{font-size:17px}.ov-art{display:flex;align-items:center;justify-content:center;gap:8px;min-height:84px;flex-direction:row;flex-wrap:wrap}.ov-art small{font-size:14px;width:100%;text-align:center}
  .ov-pv{background:#fff;border-radius:12px;padding:6px 18px;font-family:var(--font-chinese,inherit);font-size:34px;font-weight:800;box-shadow:0 2px 8px rgba(0,0,0,.08)}.ov-pv.sm{font-size:22px;padding:4px 10px}.ov-big{font-size:52px}
  .ov-sf{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#5B4B7E}.ov-sf em{font-style:normal;font-weight:700;margin-left:auto}.ov-sf .ov-go{margin-left:auto;width:28px;height:28px;border-radius:50%;background:#fff;display:grid;place-items:center;color:#7C3AED;font-style:normal;font-weight:800}.ov-sf em+.ov-go{margin-left:0}
  .ov-bar{height:6px;border-radius:9px;background:#fff;overflow:hidden}.ov-bar i{display:block;height:100%;background:linear-gradient(90deg,#7C3AED,#C084FC)}
  .ov-card{background:#fff;border-radius:22px;padding:16px;margin-bottom:14px;box-shadow:0 4px 18px rgba(124,58,237,.10);display:flex;flex-direction:column;gap:8px}.ov-card h3{margin:0;font-size:17px;color:#4C1D95}.ov-card small{color:#6B5B8E}
  .ov-due{font-size:20px}.ov-due b{font-size:34px;color:#BE185D;margin-right:4px}.ov-tag{width:fit-content;background:#FCE7F3;color:#BE185D;font-weight:700;border-radius:999px;padding:2px 12px;font-size:12px}
  .ov-btn{border:1.5px solid #7C3AED;background:#fff;color:#5B21B6;border-radius:999px;padding:11px;font-weight:800;cursor:pointer}.ov-btn:not(:disabled){background:linear-gradient(135deg,#7C3AED,#9F67FF);color:#fff;border:0}.ov-btn:disabled{opacity:.5;cursor:default}

  .ov-skill{position:relative;overflow:hidden;background:var(--bg) center/cover no-repeat,linear-gradient(180deg,var(--t),var(--b));min-height:210px}
  .ov-skill>*{position:relative}.ov-skill .ov-art{flex:1;min-height:100px}.ov-skill .ov-art img{display:none}
  .ov-skill.v{--t:#fde6f3;--b:#fadeef;--bg:url('/assets/practice/bg-vocab.png')}.ov-skill.c{--t:#f2e3fb;--b:#f4e8fd;--bg:url('/assets/practice/bg-chars.png')}
  .ov-skill.g{--t:#e3f5e9;--b:#e3f3e8;--bg:url('/assets/practice/bg-grammar.png')}.ov-skill.l{--t:#e4ecfd;--b:#dbd6fa;--bg:url('/assets/practice/bg-listen.png')}
  .ov-skill.t{--t:#fff3d6;--b:#f6e6bd}.ov-emo{font-size:64px;line-height:1}
  .ov-skill.r{--t:#fceae2;--b:#f5dfdf;--bg:url('/assets/practice/bg-read.png')}.ov-skill.s{--t:#fde2f7;--b:#eacdf6;--bg:url('/assets/practice/bg-speak.png')}
  .ov-head{position:relative;min-height:92px;padding-top:2px}.ov-head::before{content:'';position:absolute;right:-8px;top:-48px;width:360px;height:140px;background:url('/assets/practice/hdr-bg.png') right top/auto 100% no-repeat;-webkit-mask-image:linear-gradient(to left,#000 55%,transparent);mask-image:linear-gradient(to left,#000 55%,transparent);pointer-events:none}
  .ov-head>*{position:relative}
  .ov-hero{position:relative;overflow:hidden}.ov-deco{position:absolute;right:0;top:0;height:100%;width:auto;-webkit-mask-image:linear-gradient(to right,transparent,#000 22%);mask-image:linear-gradient(to right,transparent,#000 22%);pointer-events:none}
  .ov-art img{width:100%;height:auto;border-radius:14px;display:block}.ov-art{min-height:0}
  .ov-ic{height:30px;width:auto;vertical-align:middle;margin-right:8px;border-radius:8px}.ov-card h3{display:flex;align-items:center}
  .ov-card{position:relative}.ov-examart{position:absolute;right:8px;top:36px;height:70px;width:auto;border-radius:10px;opacity:.95}
  .ov-chart{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end}.ov-col{display:flex;flex-direction:column;align-items:center;gap:2px}.ov-bv{height:110px;width:100%;display:flex;align-items:flex-end;justify-content:center}.ov-bv i{display:block;width:70%;border-radius:8px 8px 0 0;background:linear-gradient(180deg,#C084FC,#7C3AED)}`;
  if (!document.getElementById('ov-style')) { const el = document.createElement('style'); el.id = 'ov-style'; el.textContent = CSS; document.head.appendChild(el); }
})();
