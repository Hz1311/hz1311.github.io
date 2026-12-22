/* path-views.js — HTML of one question of the learning-path player, drawn after the "giao diện mobile app" mock-ups:
 * a hero strip (the web mascot + a speech bubble with the task title, hills and a pagoda), then the question body for each item type
 * (choice / tiles / pairs / type / speak). Pure string builders: path-player.js keeps the state and the events (data-a attributes). */
(function () {
  'use strict';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (d, cls) => `<svg class="${cls || 'pv-i'}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  const ICON = {
    spk: 'M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z',
    mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z',
    head: 'M12 3a9 9 0 0 0-9 9v7a3 3 0 0 0 3 3h1v-8H5v-2a7 7 0 0 1 14 0v2h-2v8h1a3 3 0 0 0 3-3v-7a9 9 0 0 0-9-9z',
    book: 'M21 5c-1.1-.35-2.3-.5-3.5-.5-1.9 0-4.1.4-5.5 1.5-1.4-1.1-3.6-1.5-5.5-1.5S2.9 4.9 2 5.5v14.6c0 .3.3.6.6.6.1 0 .2 0 .3-.1 1.1-.5 2.9-1 4.6-1 1.9 0 4.1.4 5.5 1.5 1.3-.9 3.8-1.5 5.5-1.5 1.7 0 3.5.5 4.6 1 .1.1.2.1.3.1.3 0 .6-.3.6-.6V5.5C22.4 5.4 21.7 5.2 21 5zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.1.6-5.5 1.5V8c1.4-.9 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z',
    pen: 'M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    chat: 'M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z',
    check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
    redo: 'M17.65 6.35A8 8 0 1 0 19.73 14h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z',
    bulb: 'M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19a7 7 0 0 0-4 12.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26A7 7 0 0 0 12 2z',
  };
  const SKILL_ICON = { listen: 'head', speak: 'mic', read: 'book', write: 'pen' };
  const POSE = { listen: 'listening', speak: 'hello', read: 'learning', write: 'practice' };
  const speakerBtn = (cls, a) => `<button type="button" class="${cls}" data-a="${a || 'play'}" aria-label="Listen">${svg(ICON.spk)}</button>`;

  // title of the task (left aligned, like the reference); the mascot now sits next to the sentence in `stage`
  function hero(q, T, loc) {
    return `<h2 class="pq-title">${esc(q.titleVi && T('v', 'e') === 'v' ? q.titleVi : loc(q.title[0]))}</h2>`;
  }
  // mascot + speech bubble that carries the sentence / sound to work with
  const stage = (q, inner, cls) => `<div class="pq-stage ${cls || ''}"><img class="pq-mascot" src="/assets/mascot/${POSE[q.skill] || 'hello'}.png" alt=""><div class="pq-bubble">${inner}</div></div>`;
  const py = (S, t) => (S.pinyin && t ? `<div class="pv-py">${esc(t)}</div>` : '');
  const blankify = (zh) => esc(zh).replace(/＿＿＿/g, '<span class="pv-blank"></span>');

  // ---------------------------------------------------------------- prompts
  function prompt(S, q) {
    const p = q.prompt || {};
    if (p.bigch) return `<div class="pv-bigcard"><div class="pv-bigchar">${esc(p.bigch)}</div>${py(S, p.py)}</div>`;
    if (p.bubbles) {
      return `<div class="pv-chat">${p.bubbles.map((b) => `<div class="pv-msg ${b.right ? 'me' : ''}"><span class="pv-av">${esc(Array.from(b.who || '?')[0])}</span><button type="button" class="pv-say" data-a="sayline" data-t="${esc(b.zh)}"><span class="pv-sp">${svg(ICON.spk)}</span><span>${esc(b.zh)}${py(S, b.py)}</span></button></div>`).join('')}<div class="pv-msg me pv-ask"><span class="pv-av">?</span><div class="pv-say pv-empty">＿＿＿</div></div></div>`;
    }
    if (p.passage) {
      return `<div class="pv-passage">${p.passage.map((l) => `<button type="button" class="pv-pl" data-a="sayline" data-t="${esc(l.zh)}"><b>${esc(l.who)}</b><span>${esc(l.zh)}</span>${py(S, l.py)}</button>`).join('')}</div>
        <div class="pv-q"><span class="pv-qm">?</span><span>${esc(S.loc(p.question))}${p.quote ? `<b class="pv-quote">${esc(p.quote)}</b>` : ''}</span></div>`;
    }
    if (p.card) return `<div class="pv-card"><div class="pv-zh big">${esc(p.zh)}</div>${py(S, p.py)}${speakerBtn('pv-pill-spk')}</div>`;
    if (p.pill) return `<div class="pv-pillbox">${speakerBtn('pv-round-spk')}<span class="pv-pillt">${esc(p.text)}</span></div>`;
    if (p.blank) return stage(q, `<div class="pv-blankwrap">${p.audio ? speakerBtn('pv-pill-spk small') : ''}<div class="pv-zh big">${blankify(p.zh)}</div>${py(S, p.py)}${p.text ? `<div class="pv-tr">${esc(p.text)}</div>` : ''}${p.hint ? `<div class="pv-hintpill">🎓 <b>${esc(p.hint)}</b></div>` : ''}</div>`);
    if (p.zh) return stage(q, `<div class="pv-line">${speakerBtn(p.speaker ? 'pv-sq-spk' : 'pv-pill-spk small')}<div><div class="pv-zh">${esc(p.zh)}</div>${py(S, p.py)}${p.text ? `<div class="pv-tr">${esc(p.text)}</div>` : ''}</div></div>`);
    if (p.audio) return stage(q, `<div class="pv-audio">${speakerBtn('pv-big-spk')}<button type="button" class="pv-slow" data-a="slow">🐢</button></div>`, 'audio');
    if (p.text !== undefined || p.py) return stage(q, `<div class="pv-line">${p.speaker ? speakerBtn('pv-round-spk') : '<span class="pv-chatic">' + svg(ICON.chat) + '</span>'}<div class="pv-textq">${esc(p.text || p.py)}</div></div>${q.skill === 'write' && p.text ? py(S, p.py) : ''}`);
    return '';
  }

  // ---------------------------------------------------------------- bodies
  function choice(S, q) {
    const grid = q.grid && q.options.length === 4;
    return `<div class="pv-opts ${grid ? 'grid' : ''}">${q.options.map((o, i) => {
      const st = S.checked ? (i === q.answer ? ' ok' : i === S.sel ? ' bad' : '') : i === S.sel ? ' sel' : '';
      return `<button type="button" class="pv-opt${st}" data-a="opt" data-i="${i}" ${S.checked ? 'disabled' : ''}><span class="pv-ot">${esc(o.text)}</span>${S.pinyin && o.sub ? `<small>${esc(o.sub)}</small>` : ''}${st === ' ok' || (st === ' sel' && false) ? `<i class="pv-tick">${svg(ICON.check)}</i>` : ''}</button>`;
    }).join('')}</div>`;
  }
  // pick exactly q.k of the characters (e.g. the 3 characters that contain a radical)
  function multi(S, q) {
    return `<div class="pv-mgrid">${q.options.map((o, i) => {
      const on = S.multi.includes(i); const right = q.answers.includes(i);
      const st = S.checked ? (right ? ' ok' : on ? ' bad' : '') : on ? ' sel' : '';
      return `<button type="button" class="pv-mopt${st}" data-a="mopt" data-i="${i}" ${S.checked ? 'disabled' : ''}><span class="pv-mch">${esc(o.text)}</span>${S.pinyin && o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`;
    }).join('')}</div><div class="pv-mcount">${S.multi.length}/${q.k}</div>`;
  }
  const tileBody = (S, t) => { const p = S.pinyin && S.pyOf ? S.pyOf(t) : ''; return `${p ? `<small class="pv-tpy">${esc(p)}</small>` : ''}<span>${esc(t)}</span>`; };
  function tiles(S, q) {
    const used = new Set(S.tiles.map((t) => t.i));
    return `<div class="pv-zone ${S.checked ? (S.ok ? 'ok' : 'bad') : ''}"><div class="pv-placed">${S.tiles.map((t, k) => `<button type="button" class="pv-tile on" data-a="untile" data-k="${k}" ${S.checked ? 'disabled' : ''}>${tileBody(S, t.t)}</button>`).join('')}</div>${S.tiles.length && !S.checked ? `<button type="button" class="pv-reset" data-a="reset" aria-label="Reset">${svg(ICON.redo)}</button>` : ''}</div>
      <div class="pv-bank">${q.bank.map((t, i) => (used.has(i) ? `<i class="pv-slot"></i>` : `<button type="button" class="pv-tile" data-a="tile" data-i="${i}" ${S.checked ? 'disabled' : ''}>${tileBody(S, t)}</button>`)).join('')}</div>`;
  }
  function pairs(S, q) {
    const P = S.pairs; const cell = (side, it) => {
      const done = P.done.has(it.id); const sel = P.sel && P.sel.side === side && P.sel.id === it.id; const bad = P.bad && P.bad.side === side && P.bad.id === it.id;
      const inner = side === 'l' && q.audioLeft ? svg(ICON.spk, 'pv-i blue') : `<span class="pv-ot">${esc(it.text)}</span>${side === 'l' && S.pinyin && it.sub ? `<small>${esc(it.sub)}</small>` : ''}`;
      return `<button type="button" class="pv-pair ${done ? 'done' : ''} ${sel ? 'sel' : ''} ${bad ? 'bad' : ''}" data-a="pair" data-s="${side}" data-id="${it.id}" ${done ? 'disabled' : ''}>${inner}${done ? `<i class="pv-tick">${svg(ICON.check)}</i>` : ''}</button>`;
    };
    return `<div class="pv-pairs"><div class="pv-col">${q.left.map((it) => cell('l', it)).join('')}</div><div class="pv-col">${q.right.map((it) => cell('r', it)).join('')}</div></div>`;
  }
  function typed(S, q) {
    const p = q.prompt || {}; const chips = S.hint && q.hints && q.hints.length ? `<div class="pv-chips">${q.hints.map((h) => `<span>${esc(h)}</span>`).join('')}</div>` : '';
    return `<textarea class="pv-input ${S.checked ? (S.ok ? 'ok' : 'bad') : ''}" rows="2" lang="zh-CN" inputmode="text" enterkeyhint="done" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(S.T('Gõ bằng tiếng Trung…', 'Type in Chinese…'))}" ${S.checked ? 'disabled' : ''}>${esc(S.typed)}</textarea>
      <div class="pv-typebar">${q.hints && q.hints.length && !S.checked ? `<button type="button" class="pv-hintbtn" data-a="hint">${svg(ICON.bulb, 'pv-i amber')} ${S.T('Gợi ý', 'Hint')}</button>` : '<span></span>'}<span class="pv-tip">${S.T('Gõ bằng bàn phím pinyin', 'Type with the pinyin keyboard')}</span></div>${chips}`;
  }
  function speak(S, q) {
    const p = q.prompt; const M = S.mic; const state = M.state;
    const label = !M.supported ? S.T('Đọc to rồi bấm “Tôi đã đọc”', 'Say it out loud, then tap “I said it”') : state === 'listening' ? S.T('Đang nghe…', 'Listening…') : state === 'bad' ? S.T('Chưa khớp, thử lại', 'Not quite. Try again') : state === 'ok' ? S.T('Rất tốt!', 'Great!') : S.T('Chạm để ghi âm', 'Tap to record');
    return `<div class="pv-sentence">${speakerBtn('pv-round-spk lilac')}<span class="pv-sep"></span><div><div class="pv-zh big">${esc(p.zh)}</div>${py(S, p.py)}${p.text ? `<div class="pv-tr">${esc(p.text)}</div>` : ''}</div></div>
      ${M.supported ? `<div class="pv-micwrap"><button type="button" class="pv-mic ${state}" data-a="mic" aria-label="Record">${svg(ICON.mic, 'pv-mi')}</button></div>` : ''}
      <div class="pv-wave ${state === 'listening' ? 'live' : ''}">${Array.from({ length: 24 }, (_, i) => `<i style="--h:${6 + ((i * 7) % 17)}px;--d:${(i % 6) * 0.08}s"></i>`).join('')}</div>
      <div class="pv-miclabel">${esc(label)}${M.heard ? `<div class="pv-heard">${esc(S.T('Nghe được', 'Heard'))}: ${esc(M.heard)}</div>` : ''}</div>
      <div class="pv-pbtns"><button type="button" class="pv-pbtn" data-a="play">▶ ${S.T('Nghe', 'Play')}</button><button type="button" class="pv-pbtn" data-a="slow">🐢 ${S.T('Chậm', 'Slow')}</button></div>`;
  }

  function body(S, q) {
    const pr = q.type === 'speak' ? '' : prompt(S, q);
    const main = q.type === 'choice' ? choice(S, q) : q.type === 'multi' ? multi(S, q) : q.type === 'tiles' ? tiles(S, q) : q.type === 'pairs' ? pairs(S, q) : q.type === 'type' ? typed(S, q) : speak(S, q);
    return `${pr}${main}`;
  }
  // ---------------------------------------------------------------- result sheet, explanation, summary
  const PRAISE = [['Tuyệt vời!', 'Great!'], ['Tuyệt quá!', 'Awesome!'], ['Làm tốt lắm!', 'Well done!']];
  function sheet(S, q, info) {
    const T = S.T; const pr = PRAISE[S.i % PRAISE.length];
    return `<div class="pp-sh-h"><span class="pp-sh-ic">${S.ok ? svg(ICON.check, 'pp-sh-svg') : '✕'}</span><b>${S.ok ? T(pr[0], pr[1]) : T('Chưa đúng', 'Not quite')}</b></div>
      ${!S.ok && info.right ? `<div class="pp-sh-a">${T('Đáp án đúng', 'Correct answer')}: <b>${esc(info.right)}</b></div>` : ''}
      ${info.mean ? `<div class="pp-sh-m">${T('Nghĩa là', 'Meaning')}: ${esc(info.mean)}</div>` : ''}
      ${info.hasExplain ? `<button type="button" class="pp-btn out" data-a="explain">${T('GIẢI THÍCH ĐÁP ÁN', 'EXPLAIN ANSWER')}</button>` : ''}
      <button type="button" class="pp-btn ${S.ok ? '' : 'bad'}" data-a="next">${T('TIẾP TỤC', 'CONTINUE')}</button>`;
  }
  const shortM = (m) => String(m || '').split(/[;；,，(（/]/)[0].trim();
  const tok = (t, i, sel) => `<button type="button" class="px-tok ${i === sel ? 'on' : ''}" data-a="extok" data-i="${i}"><small>${esc((t.w && t.w.py) || '')}</small><b>${esc(t.t)}</b>${t.w && t.w.m ? `<em>${esc(shortM(t.w.m))}</em>` : ''}</button>`;
  // detail of the chosen word: reading, part of speech, full meaning, each character, another sentence of the lesson that uses it
  function wordCard(S, t) {
    if (!t) return '';
    const T = S.T; const w = t.w; const pos = w && w.pos ? `<span class="px-pos">${esc(w.pos)}</span>` : '';
    const chars = t.chars && t.chars.length > 1 ? `<div class="px-chars">${t.chars.map((c) => `<span><b class="px-zh">${esc(c.zh)}</b> <i>${esc(c.py)}</i> ${esc(shortM(c.m))}</span>`).join('')}</div>` : '';
    const ex = t.ex ? `<div class="px-ex"><small>${T('Ví dụ trong bài', 'Example from this lesson')}</small><p class="px-zh">${esc(t.ex.zh)}</p>${t.ex.py ? `<i>${esc(t.ex.py)}</i>` : ''}${t.ex.m ? `<p>${esc(t.ex.m)}</p>` : ''}</div>` : '';
    return `<div class="px-card px-word"><p><b class="px-zh px-wz">${esc(t.t)}</b> ${w && w.py ? `<i>${esc(w.py)}</i>` : ''} ${pos}</p>
      <p class="px-mean">${w && w.m ? esc(w.m) : esc(T('Chưa có nghĩa của từ này trong bài.', 'No meaning for this word in the lesson yet.'))}</p>${chars}${ex}</div>`;
  }
  function explain(S, x) {
    const T = S.T; let inner = '';
    if (x && x.radical) {
      const e = x.radical; const r = e.rad;
      inner = `${e.char ? `<div class="px-big">${esc(e.char[0])}<small>${esc(e.char[1])}</small></div><p>${esc(S.vi ? e.char[3] : e.char[2])}</p>` : ''}
        <div class="px-card"><p>${T('Bộ thủ', 'Radical')}: <b class="px-zh">${esc(r[0])}</b> <i>${esc(r[1])}</i>${r[2] ? ` · ${esc(r[2])}` : ''}${r[3] && S.vi ? ` — ${esc(r[3])}` : ''}</p></div>
        ${e.chars ? `<div class="px-toks">${e.chars.map((c) => `<span class="px-tok"><small>${esc(c[1])}</small><b>${esc(c[0])}</b></span>`).join('')}</div>` : ''}`;
    } else if (x) {
      const sel = Math.min(S.exTok || 0, x.tokens.length - 1);
      const multi = x.tokens.length > 1 || x.isSentence; const solo = !multi && x.tokens[0] && (x.tokens[0].chars || x.tokens[0].ex);
      inner = `<div class="px-toks">${x.tokens.map((t, i) => tok(t, i, sel)).join('')}</div>
        ${multi ? wordCard(S, x.tokens[sel]) : solo ? wordCard(S, x.tokens[0]) : ''}
        ${x.m && !solo ? `<div class="px-card px-main"><p><b>${esc(x.zh)}</b>${x.py ? ` <i>${esc(x.py)}</i>` : ''}</p><p class="px-mean">${esc(x.m)}</p></div>` : ''}
        ${x.grammar ? `<div class="px-card px-gr"><b>${esc(x.grammar.name)}</b>${x.grammar.pattern ? `<i>${esc(x.grammar.pattern)}</i>` : ''}<p>${esc(x.grammar.text)}</p></div>` : ''}`;
    } else inner = `<p>${T('Chưa có giải thích cho câu này.', 'No explanation for this one yet.')}</p>`;
    return `<div class="pp-in green"><header class="pp-top"><button type="button" class="pp-x" data-a="unexplain" aria-label="Back">←</button><b class="pp-extitle">${T('Giải thích đáp án', 'Explain the answer')}</b></header><main class="pp-exmain">${inner}</main>
      <footer class="pp-foot"><button type="button" class="pp-btn" data-a="next">${T('TIẾP TỤC BÀI HỌC', 'CONTINUE LESSON')}</button></footer></div>`;
  }
  window.PathViews = { hero, body, sheet, explain, svg, ICON, esc };
})();
