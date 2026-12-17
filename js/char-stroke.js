/* char-stroke.js — engine of Practice › Characters › Stroke Order 笔顺练习 (Hanzi Writer; needs Internet).
 *  App.charStroke.names(medians, lang)  -> stroke names derived from each stroke's shape (app-derived, NOT from the textbook)
 *  App.charStroke.mount(opts)           -> draws the 田字格 pad + the sequence list, runs the trace quiz, returns a controller
 * Coordinates: Hanzi Writer data is 1024 wide, y up, the character box spans y -124..900. */
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- naming strokes from their median line ----
  const ang = (dx, dy) => Math.atan2(dy, dx) * 180 / Math.PI;
  function dirOf(dx, dy) {
    const a = ang(dx, dy);
    if (a > -22.5 && a <= 22.5) return 'H'; if (a > 22.5 && a <= 67.5) return 'T'; if (a > 67.5 && a <= 112.5) return 'U'; if (a > 112.5 && a <= 157.5) return 'K';
    if (a > 157.5 || a <= -157.5) return 'L'; if (a > -157.5 && a <= -112.5) return 'P'; if (a > -112.5 && a <= -67.5) return 'S'; return 'N';
  }
  // Douglas-Peucker: keep only the real corners of the median line.
  function simplify(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const a = pts[0]; const b = pts[pts.length - 1]; const dx = b[0] - a[0]; const dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1;
    let idx = -1; let max = 0;
    for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / L; if (d > max) { max = d; idx = i; } }
    if (max <= eps) return [a, b];
    return simplify(pts.slice(0, idx + 1), eps).slice(0, -1).concat(simplify(pts.slice(idx), eps));
  }
  function segments(pts) {
    let corners = simplify(pts, 70); const out = [];
    // a gentle bend (< 55 degrees) is part of the same stroke, only real corners and hooks split it
    for (let changed = true; changed && corners.length > 2;) {
      changed = false;
      for (let i = 1; i < corners.length - 1; i++) {
        const a1 = ang(corners[i][0] - corners[i - 1][0], corners[i][1] - corners[i - 1][1]); const a2 = ang(corners[i + 1][0] - corners[i][0], corners[i + 1][1] - corners[i][1]);
        let d = Math.abs(a1 - a2); if (d > 180) d = 360 - d;
        if (d < 55) { corners = corners.slice(0, i).concat(corners.slice(i + 1)); changed = true; break; }
      }
    }
    for (let k = 0; k < corners.length - 1; k++) { const s = corners[k]; const e = corners[k + 1]; out.push({ dir: dirOf(e[0] - s[0], e[1] - s[1]), len: Math.hypot(e[0] - s[0], e[1] - s[1]) }); }
    return out.length ? out : [{ dir: 'H', len: 0 }];
  }
  const BASE = { H: '横', S: '竖', P: '撇', N: '捺', T: '提', L: '横', U: '竖', K: '撇' };
  const PY = { 横: 'héng', 竖: 'shù', 撇: 'piě', 捺: 'nà', 点: 'diǎn', 提: 'tí', 折: 'zhé', 钩: 'gōu' };
  const EN = { 横: 'Horizontal', 竖: 'Vertical', 撇: 'Left-falling', 捺: 'Right-falling', 点: 'Dot', 提: 'Rising', 折: 'turn', 钩: 'hook' };
  const VI = { 横: 'Ngang', 竖: 'Sổ', 撇: 'Phẩy', 捺: 'Mác', 点: 'Chấm', 提: 'Hất', 折: 'gập', 钩: 'móc' };
  function nameOne(pts) {
    let segs = segments(pts); let hook = false;
    if (segs.length > 1 && segs[segs.length - 1].len < 170 && 'KUTH'.includes(segs[segs.length - 1].dir) && segs[segs.length - 2].dir !== 'T') { hook = true; segs = segs.slice(0, -1); }
    let zh;
    if (segs.length === 1 && segs[0].dir === 'N' && segs[0].len < 300) zh = '点';
    else {
      zh = BASE[segs[0].dir];
      for (let k = 1; k < segs.length; k++) zh += (segs[k].dir === 'T' && segs[k - 1].dir === 'S') ? '提' : (segs[k].dir === 'N' && segs[k].len < 300 ? '点' : '折');
    }
    if (hook) zh += '钩';
    return zh;
  }
  function names(medians, lang) {
    return (medians || []).map((m) => {
      const zh = nameOne(m); const parts = Array.from(zh);
      return { zh, py: parts.map((c) => PY[c] || '').join(''), tr: parts.map((c) => (lang === 'VI' ? VI : EN)[c] || '').join(lang === 'VI' ? ' ' : '-') };
    });
  }

  const dataCache = {};
  function loadData(ch) {
    if (dataCache[ch]) return dataCache[ch];
    return (dataCache[ch] = fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(ch)}.json`).then((r) => { if (!r.ok) throw new Error('no data'); return r.json(); }).catch((e) => { delete dataCache[ch]; throw e; }));
  }

  // ---- the pad ----
  // opts: { ch, size, brush, boxId, seqId, numsId, practiceIds[], lang, onProgress(done,total), onMistake(total), onComplete({accuracy,mistakes,strokes}), onError(msg) }
  function mount(opts) {
    const ctl = { token: Math.random(), writer: null, practice: [], guide: true, cur: 0, total: 0, mistakes: 0, data: null, alive: true };
    const el = (id) => document.getElementById(id);
    // the pad never overflows a narrow screen: the drawing size follows the room the page really has (the pad box is resized to match)
    const padBox = (el(opts.boxId) || {}).parentElement; const stage = padBox && padBox.parentElement;
    // CSS zoom (the 90% practice layout / full-screen fit) makes screen px differ from layout px, and Hanzi Writer reads screen coordinates: cancel it on the pad
    const zf = stage && App.penWriting ? App.penWriting.zoomOf(stage) : (stage && stage.offsetWidth ? stage.getBoundingClientRect().width / stage.offsetWidth : 1);
    if (padBox && zf > 0.2 && Math.abs(zf - 1) > 0.01) padBox.style.zoom = String(1 / zf);
    const room = stage && stage.clientWidth ? stage.clientWidth * (zf > 0.2 ? zf : 1) - 12 : 0;
    const size = Math.max(200, Math.min(opts.size || 360, room || 360)); const pad = 20; const scale = (size - 2 * pad) / 1024;
    if (padBox) { padBox.style.width = size + 'px'; padBox.style.height = size + 'px'; }
    const nums = (cur) => {
      const box = el(opts.numsId); if (!box || !ctl.data) return;
      box.innerHTML = ctl.data.medians.map((m, k) => (k < cur ? '' : `<span class="cs-num ${k === cur ? 'on' : ''}" style="left:${pad + m[0][0] * scale}px;top:${pad + (900 - m[0][1]) * scale}px">${k + 1}</span>`)).join('');
    };
    const seq = (done) => {
      const box = el(opts.seqId); if (!box || !ctl.data) return;
      const nm = names(ctl.data.medians, opts.lang);
      box.innerHTML = ctl.data.medians.map((m, k) => `<div class="cs-row ${k < done ? 'ok' : ''}"><span class="cs-n">${k + 1}</span>
        <svg viewBox="0 0 1024 1024" width="40" height="40" aria-hidden="true"><polyline fill="none" stroke="#2D1B4E" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" points="${m.map((p) => `${p[0]},${900 - p[1]}`).join(' ')}"/></svg>
        <span class="cs-nm"><b>${esc(nm[k].zh)}</b>${nm[k].py ? `<em>${esc(nm[k].py)}</em>` : ''}</span><small>${esc(opts.lang === 'VI' ? nm[k].tr : nm[k].tr)}</small><i class="cs-ck">${k < done ? '✓' : ''}</i></div>`).join('');
    };
    const quizOpts = (start) => ({
      quizStartStrokeNum: start, showHintAfterMisses: 3, highlightOnComplete: true,
      onCorrectStroke: (d) => { ctl.cur = d.strokeNum + 1; nums(ctl.cur); seq(ctl.cur); if (opts.onProgress) opts.onProgress(ctl.cur, ctl.total); },
      onMistake: (d) => { ctl.mistakes = d.totalMistakes != null ? d.totalMistakes : ctl.mistakes + 1; if (opts.onMistake) opts.onMistake(ctl.mistakes); },
      onComplete: (s) => { const n = s && s.totalMistakes != null ? s.totalMistakes : ctl.mistakes; ctl.cur = ctl.total; nums(ctl.total); seq(ctl.total); const acc = Math.round(ctl.total / (ctl.total + n) * 100); if (opts.onComplete) opts.onComplete({ accuracy: acc, mistakes: n, strokes: ctl.total }); },
    });
    const create = (HW) => {
      const box = el(opts.boxId); if (!box) return;
      box.innerHTML = '';
      ctl.writer = HW.create(box, opts.ch, { width: size, height: size, padding: pad, showOutline: ctl.guide, showCharacter: false, strokeColor: '#7C3AED', outlineColor: '#D4D4D8', drawingColor: '#7C3AED', highlightColor: '#F43F8E',
        drawingWidth: opts.brush === false ? 10 : 22, strokeAnimationSpeed: 1, delayBetweenStrokes: 250, showHintAfterMisses: 3 });
    };
    ctl.restart = (start) => { if (!ctl.writer) return; ctl.writer.cancelQuiz(); ctl.cur = start || 0; if (!start) { ctl.mistakes = 0; ctl.writer.hideCharacter(); } nums(ctl.cur); seq(ctl.cur); ctl.writer.quiz(quizOpts(start || 0)); if (opts.onProgress) opts.onProgress(ctl.cur, ctl.total); };
    ctl.animate = () => { if (!ctl.writer) return; ctl.writer.cancelQuiz(); ctl.writer.hideCharacter(); ctl.writer.animateCharacter({ onComplete: () => ctl.restart(0) }); };
    ctl.toggleGuide = () => { if (!ctl.writer) return false; ctl.guide = !ctl.guide; ctl.guide ? ctl.writer.showOutline() : ctl.writer.hideOutline(); return ctl.guide; };
    ctl.undo = () => { if (ctl.cur > 0) ctl.restart(ctl.cur - 1); };
    ctl.destroy = () => { ctl.alive = false; try { if (ctl.writer) ctl.writer.cancelQuiz(); ctl.practice.forEach((w) => w.cancelQuiz()); } catch (e) { /* gone */ } };
    Promise.all([App.loadHanziWriter(), loadData(opts.ch)]).then(([HW, data]) => {
      if (!ctl.alive) return;
      ctl.data = data; ctl.total = (data.strokes || []).length; create(HW);
      if (opts.locked) { ctl.writer.showCharacter(); ctl.cur = ctl.total; nums(ctl.total); seq(ctl.total); } else ctl.restart(0); // an answered question is shown finished
      (opts.practiceIds || []).forEach((id) => {
        const c = el(id); if (!c) return; c.innerHTML = '';
        const w = HW.create(c, opts.ch, { width: 150, height: 150, padding: 12, showOutline: true, showCharacter: false, outlineColor: '#D4D4D8', strokeColor: '#2D1B4E', drawingColor: '#7C3AED', drawingWidth: 12, showHintAfterMisses: 3 });
        w.quiz(); ctl.practice.push(w);
      });
    }).catch(() => { if (opts.onError) opts.onError('Stroke data needs an Internet connection. 需要网络加载笔顺数据。'); });
    return ctl;
  }

  App.charStroke = { names, mount, loadData };
})();
