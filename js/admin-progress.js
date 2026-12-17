// Admin → Learning Progress 学习进度: analytics chart, learner table, detail panel, CSV export.
// All numbers come from /api/admin/analytics and /api/admin/progress (real attempts, lessons and games).
(() => {
  'use strict';
  const A = window.AdminUI;
  if (!A) return;
  const { api, esc, toast, avatar, zh, ago, when } = A;
  const $ = (id) => document.getElementById(id);
  const P = { ready: false, q: '', level: '', lesson: '', activity: '', page: 1, chartLevel: '', selected: null, timer: null, report: null };

  const bar = (v, cls = '') => `<div class="ad-bar ${cls}"><i><b style="width:${v == null ? 0 : v}%"></b></i><span>${v == null ? '—' : v + '%'}</span></div>`;
  const starsHtml = (n) => {
    if (n == null) return '<span class="lp-nostars">—</span>';
    const full = Math.round(n);
    return `<span class="lp-stars" title="${n} / 3">${'★'.repeat(full)}${'☆'.repeat(3 - full)}</span>`;
  };

  // ---------------------------------------------------------------- analytics
  async function loadAnalytics() {
    try {
      const a = await api('analytics?level=' + encodeURIComponent(P.chartLevel));
      P.chartLevel = a.chart.level;
      $('lp-active').textContent = a.stats.activeLearners.toLocaleString();
      $('lp-completion').textContent = a.stats.averageCompletion + '%';
      $('lp-practice').textContent = a.stats.averagePractice == null ? '—' : a.stats.averagePractice + '%';
      $('lp-risk').textContent = a.stats.atRisk.toLocaleString();
      $('lp-stats').setAttribute('aria-busy', 'false');
      const sel = $('lp-chart-level');
      sel.innerHTML = a.levelOptions.map((o) => `<option value="${esc(o.code)}" ${o.code === a.chart.level ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
      fillOptions(a);
      drawChart(a.chart);
      $('lp-levels').innerHTML = a.levels.map((l) => `<div class="ad-lv"><b>${esc(l.label)}</b><i><b style="width:${l.avgCompletion}%"></b></i><span>${l.avgCompletion}%</span></div>`).join('') || '<p class="ad-state">No data. 暂无数据。</p>';
    } catch (e) {
      $('lp-chart').innerHTML = `<p class="ad-state">${esc(e.message)} <button type="button" class="ad-btn" data-lp="retry">Retry 重试</button></p>`;
    }
  }

  function fillOptions(a) {
    const lv = $('lp-level');
    if (lv.options.length <= 1) lv.innerHTML = '<option value="">HSK Level 所有等级</option>' + a.levelOptions.map((o) => `<option value="${esc(o.code)}">${esc(o.label)}</option>`).join('');
    const ls = $('lp-lesson');
    if (ls.options.length <= 1) ls.innerHTML = '<option value="">Lesson 所有课程</option>' + a.lessonOptions.map((o) => `<option value="${esc(o.id)}">Completed: ${esc(o.level)} · Lesson ${o.no}</option>`).join('');
  }

  // grouped bars: purple = share of learners who completed the lesson, pink = practice accuracy on that lesson
  function drawChart(chart) {
    const el = $('lp-chart');
    if (!chart.lessons.length) { el.innerHTML = '<p class="ad-state">No lessons in this level. 该等级暂无课程。</p>'; return; }
    const ticks = [100, 80, 60, 40, 20, 0];
    el.innerHTML = `<div class="lp-axis">${ticks.map((t) => `<span>${t}%</span>`).join('')}</div>
      <div class="lp-plot"><div class="lp-grid-lines">${ticks.map(() => '<i></i>').join('')}</div>
        <div class="lp-bars">${chart.lessons.map((l) => `
          <div class="lp-group" title="${esc(`Lesson ${l.no}: ${l.titleEn || l.titleZh || ''} — completion ${l.completion}%, practice ${l.accuracy == null ? 'no data' : l.accuracy + '%'} (${l.attempts} answers)`)}">
            <div class="lp-pair">
              <div class="lp-b c1" style="height:${l.completion}%"><em>${l.completion}%</em></div>
              <div class="lp-b c2 ${l.accuracy == null ? 'none' : ''}" style="height:${l.accuracy == null ? 0 : l.accuracy}%">${l.accuracy == null ? '' : `<em>${l.accuracy}%</em>`}</div>
            </div>
            <div class="lp-x">Lesson ${l.no}<small lang="zh-CN">第${l.no}课</small></div>
          </div>`).join('')}</div></div>`;
  }

  // ---------------------------------------------------------------- report table
  const filters = () => new URLSearchParams({ q: P.q, level: P.level, lesson: P.lesson, activity: P.activity }).toString();

  async function loadReport() {
    $('lp-rows').innerHTML = '<tr><td colspan="7" class="ad-state">Loading… 加载中</td></tr>';
    try {
      P.report = await api(`progress?${filters()}&page=${P.page}&pageSize=8`);
      P.page = P.report.page;
      renderRows();
    } catch (e) {
      $('lp-rows').innerHTML = `<tr><td colspan="7" class="ad-state">${esc(e.message)} <button type="button" class="ad-btn" data-lp="retry">Retry 重试</button></td></tr>`;
    }
  }

  function renderRows() {
    const r = P.report;
    if (!r.rows.length) {
      $('lp-rows').innerHTML = '<tr><td colspan="7" class="ad-state">No learners match your filters. 没有符合条件的学员。</td></tr>';
      $('lp-showing').textContent = ''; $('lp-pager').innerHTML = '';
      return;
    }
    $('lp-rows').innerHTML = r.rows.map((u) => {
      const [en, cn] = ago(u.lastActive);
      return `<tr data-id="${esc(u.id)}" class="${u.id === P.selected ? 'sel' : ''}">
        <td><div class="ad-user">${avatar(u)}<div><b>${esc(u.name)}</b><small>@${esc(u.username)}</small></div></div></td>
        <td><span class="ad-pill learner">${esc(u.levelLabel || '—')}</span></td>
        <td><div class="lp-frac">${u.textbook.done}/${u.textbook.total}</div>${bar(u.textbook.percent)}</td>
        <td>${u.practice.percent == null ? '<span class="ad-note">No attempts 暂无</span>' : `<b>${u.practice.percent}%</b> <small class="ad-note">(${u.practice.attempts})</small>`}</td>
        <td>${starsHtml(u.games.avgStars)}<small class="ad-note"> ${u.games.plays ? u.games.plays + ' plays' : ''}</small></td>
        <td>${esc(u.lastActive ? when(u.lastActive) : 'Never')}<small class="ad-note" style="display:block">${esc(en)} · ${zh(cn)}</small></td>
        <td class="r"><button type="button" class="ad-btn" data-lp="view" data-id="${esc(u.id)}">View Details ${zh('查看详情')}</button></td></tr>`;
    }).join('');
    const from = (r.page - 1) * r.pageSize + 1, to = from + r.rows.length - 1;
    $('lp-showing').innerHTML = `Showing ${from}–${to} of ${r.total} ${zh(`显示第 ${from}–${to} 条，共 ${r.total} 条`)}`;
    $('lp-pager').innerHTML = pager(r.page, r.pages);
  }

  function pager(cur, total) {
    if (total <= 1) return '';
    const set = new Set([1, total, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= total));
    const nums = [...set].sort((a, b) => a - b);
    let out = `<button type="button" data-lp="page" data-p="${cur - 1}" ${cur === 1 ? 'disabled' : ''} aria-label="Previous page 上一页">‹</button>`;
    nums.forEach((n, i) => {
      if (i && n - nums[i - 1] > 1) out += '<span class="gap">…</span>';
      out += `<button type="button" data-lp="page" data-p="${n}" class="${n === cur ? 'on' : ''}" ${n === cur ? 'aria-current="page"' : ''}>${n}</button>`;
    });
    return out + `<button type="button" data-lp="page" data-p="${cur + 1}" ${cur === total ? 'disabled' : ''} aria-label="Next page 下一页">›</button>`;
  }

  // ---------------------------------------------------------------- detail panel
  async function showDetail(id) {
    P.selected = id;
    document.querySelectorAll('#lp-rows tr').forEach((tr) => tr.classList.toggle('sel', tr.dataset.id === id));
    const box = $('lp-detail');
    box.innerHTML = '<p class="ad-state">Loading… 加载中</p>';
    try {
      const d = await api(`users/${encodeURIComponent(id)}/progress`);
      P.detail = d;
      const u = d.user;
      const rec = d.recent.length ? d.recent.map((e) => `<li><div>${esc(e.en)}<small lang="zh-CN">${esc(e.zh)}</small></div><time>${esc(when(e.at))}</time></li>`).join('') : '<li class="ad-note">No activity yet. 暂无学习活动。</li>';
      box.innerHTML = `
        <div class="lp-who">${avatar(u)}<div><b>${esc(u.name)}</b> <span class="ad-pill learner">${esc(u.levelLabel || '—')}</span><div class="ad-note">Learning Progress ${zh('学习进度')}</div></div>
          <button type="button" class="lp-x-btn" data-lp="close" aria-label="Close 关闭">✕</button></div>
        <div class="lp-total">${bar(u.percent)}</div>
        <ul class="lp-metrics">
          <li><span>📘 Textbook ${zh('教材进度')}</span><b>${u.completedLessons}/${u.totalLessons}</b>${bar(u.percent)}</li>
          <li><span>🎯 Practice ${zh('练习得分')}</span><b>${d.practice.percent == null ? '—' : d.practice.percent + '%'}</b>${bar(d.practice.percent)}</li>
          <li><span>🎮 Games ${zh('游戏进度')}</span><b>${d.games.plays}</b><div class="lp-gm">${starsHtml(d.games.avgStars)} <small class="ad-note">${d.games.combos} game${d.games.combos === 1 ? '' : 's'} played</small></div></li>
        </ul>
        <h3>🕘 Recent Activity ${zh('最近学习活动')}</h3><ul class="lp-recent">${rec}</ul>
        <div class="lp-tip"><img src="/assets/mascot/${d.recent.length ? 'idea' : 'thinking'}.png" alt="" /><div><b>Coach Tip ${zh('学习建议')}</b><p>${esc(d.tip.en)}</p><p lang="zh-CN">${esc(d.tip.zh)}</p></div></div>
        <button type="button" class="ad-btn main wide" data-lp="report">⬇ Full Report ${zh('完整报告')}</button>`;
    } catch (e) { box.innerHTML = `<p class="ad-state">${esc(e.message)}</p>`; }
  }

  // ---------------------------------------------------------------- CSV export (spreadsheet-safe)
  const cell = (v) => {
    let t = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; // never let a name turn into a spreadsheet formula
    return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  function download(name, rows) {
    const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const stamp = () => new Date().toISOString().slice(0, 10);

  async function exportAll() {
    try {
      const all = await api(`progress?${filters()}&pageSize=all`);
      const rows = [['Name', 'Username', 'Email', 'Level', 'Lessons completed', 'Lessons total', 'Completion %', 'Practice answers', 'Practice accuracy %', 'Game plays', 'Avg stars (best per game)', 'Last active']];
      all.rows.forEach((u) => rows.push([u.name, u.username, u.email, u.levelLabel, u.textbook.done, u.textbook.total, u.textbook.percent, u.practice.attempts, u.practice.percent == null ? '' : u.practice.percent, u.games.plays, u.games.avgStars == null ? '' : u.games.avgStars, u.lastActive || '']));
      download(`learning-progress-${stamp()}.csv`, rows);
      toast(`Report exported (${all.rows.length} learners) 已导出`);
    } catch (e) { toast(e.message, true); }
  }

  function exportLearner() {
    const d = P.detail; if (!d) return;
    const rows = [['Lesson', 'Title', 'Level', 'Completed', 'Completed at']];
    d.lessons.forEach((l) => rows.push([`Lesson ${l.no}`, l.titleEn || l.titleZh || '', l.level, l.done ? 'Yes' : 'No', l.completedAt || '']));
    rows.push([], ['Practice accuracy %', d.practice.percent == null ? '' : d.practice.percent], ['Game plays', d.games.plays]);
    download(`progress-${d.user.username}-${stamp()}.csv`, rows);
    toast('Report exported 已导出');
  }

  // ---------------------------------------------------------------- events
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-lp]');
    if (el) {
      const act = el.dataset.lp;
      if (act === 'view') showDetail(el.dataset.id);
      else if (act === 'page') { P.page = Number(el.dataset.p); loadReport(); }
      else if (act === 'close') { P.selected = null; $('lp-detail').innerHTML = '<p class="ad-state">Select a learner to see details. 请选择学员查看详情。</p>'; document.querySelectorAll('#lp-rows tr.sel').forEach((t) => t.classList.remove('sel')); }
      else if (act === 'report') exportLearner();
      else if (act === 'retry') { loadAnalytics(); loadReport(); }
      return;
    }
    const row = e.target.closest('#lp-rows tr[data-id]');
    if (row && !e.target.closest('button')) showDetail(row.dataset.id);
  });
  const refilter = () => { P.page = 1; loadReport(); };
  $('lp-q').addEventListener('input', (e) => { P.q = e.target.value.trim(); clearTimeout(P.timer); P.timer = setTimeout(refilter, 250); });
  $('lp-level').addEventListener('change', (e) => { P.level = e.target.value; refilter(); });
  $('lp-lesson').addEventListener('change', (e) => { P.lesson = e.target.value; refilter(); });
  $('lp-activity').addEventListener('change', (e) => { P.activity = e.target.value; refilter(); });
  $('lp-chart-level').addEventListener('change', (e) => { P.chartLevel = e.target.value; loadAnalytics(); });
  $('lp-export').addEventListener('click', exportAll);

  window.AdminProgress = {
    // data is loaded the first time the screen opens (and refreshed on every later visit)
    async show() {
      window.scrollTo(0, 0);
      await Promise.all([loadAnalytics(), loadReport()]);
      if (P.selected) showDetail(P.selected);
      P.ready = true;
    },
  };
})();
