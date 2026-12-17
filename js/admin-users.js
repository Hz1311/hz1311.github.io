// Admin → User Management 用户管理: stats, filters, paged table, add/edit drawer (in admin.js), profile, CSV export.
(() => {
  'use strict';
  const A = window.AdminUI;
  if (!A) return;
  const { api, esc, toast, avatar, zh, ago, statusPill } = A;
  const $ = (id) => document.getElementById(id);
  const PAGE = 10;
  const U = { ready: false, q: '', role: '', status: '', level: '', page: 1, rows: [], timer: null, seq: 0 };

  const fmt = (iso) => esc(new Date(iso).toLocaleDateString([], { dateStyle: 'medium' }));
  const find = (id) => U.rows.find((r) => r.id === id);
  const bar = (v) => `<div class="ad-bar"><i><b style="width:${v}%"></b></i><span>${v}%</span></div>`;

  async function load() {
    const seq = ++U.seq;
    $('um-rows').innerHTML = '<tr><td colspan="9" class="ad-state">Loading… 加载中</td></tr>';
    try {
      const qs = new URLSearchParams({ q: U.q, role: U.role, status: U.status, level: U.level, page: U.page, pageSize: PAGE });
      const d = await api('users?' + qs);
      if (seq !== U.seq) return; // a newer request superseded this one
      U.rows = d.rows; U.page = d.page;
      $('um-total').textContent = d.counts.total.toLocaleString();
      $('um-active').textContent = d.counts.active.toLocaleString();
      $('um-suspended').textContent = d.counts.suspended.toLocaleString();
      $('um-pending').textContent = d.counts.pending.toLocaleString();
      $('um-stats').setAttribute('aria-busy', 'false');
      const lv = $('um-level');
      if (lv.options.length <= 1) lv.insertAdjacentHTML('beforeend', d.levelOptions.map((o) => `<option value="${esc(o.code)}">${esc(o.label)}</option>`).join(''));
      render(d);
    } catch (e) {
      if (seq !== U.seq) return;
      $('um-rows').innerHTML = `<tr><td colspan="9" class="ad-state">${esc(e.message)} <button type="button" class="ad-btn" data-um="retry">Retry 重试</button></td></tr>`;
    }
  }

  function render(d) {
    $('um-all').checked = false;
    if (!d.rows.length) {
      $('um-rows').innerHTML = '<tr><td colspan="9" class="ad-state">No users match your filters. 没有符合条件的用户。</td></tr>';
      $('um-showing').textContent = ''; $('um-pager').innerHTML = ''; return;
    }
    $('um-rows').innerHTML = d.rows.map((u) => {
      const learner = u.role === 'LEARNER';
      const [en0, cn] = ago(u.lastActive);
      const en = en0.replace(/^Last active /i, '').replace(/^./, (c) => c.toUpperCase());
      return `<tr data-id="${esc(u.id)}">
        <td class="chk"><input type="checkbox" class="um-pick" data-id="${esc(u.id)}" aria-label="Select ${esc(u.name)} 选择" /></td>
        <td><div class="ad-user">${avatar(u)}<div><b>${esc(u.name)}</b><small>@${esc(u.username)}</small></div></div></td>
        <td>${esc(u.email) || '—'}</td>
        <td><span class="ad-pill ${learner ? 'learner' : 'admin'}">${learner ? `Learner ${zh('学习者')}` : `Admin ${zh('管理员')}`}</span></td>
        <td>${learner ? esc(u.levelLabel) : '—'}</td>
        <td>${u.lastActive ? `${en}<small class="ad-sub">${zh(cn)}</small>` : '—'}</td>
        <td>${learner ? bar(u.percent) : '—'}</td>
        <td>${statusPill(u.status, u.schedule)}</td>
        <td class="r"><button type="button" class="ad-menu-btn" data-act="menu" data-id="${esc(u.id)}" aria-haspopup="menu" aria-label="Actions for ${esc(u.name)} 操作">⋯</button></td></tr>`;
    }).join('');
    const from = (d.page - 1) * d.pageSize + 1, to = from + d.rows.length - 1;
    $('um-showing').textContent = `Showing ${from}–${to} of ${d.total} users 显示第 ${from}–${to} 条，共 ${d.total} 条`;
    const pages = [];
    for (let p = 1; p <= d.pages; p++) if (p === 1 || p === d.pages || Math.abs(p - d.page) <= 1) pages.push(p);
    let html = `<button type="button" data-um-page="${d.page - 1}" ${d.page <= 1 ? 'disabled' : ''} aria-label="Previous page 上一页">‹</button>`;
    pages.forEach((p, i) => {
      if (i && p - pages[i - 1] > 1) html += '<span class="gap">…</span>';
      html += `<button type="button" data-um-page="${p}" class="${p === d.page ? 'on' : ''}" ${p === d.page ? 'aria-current="page"' : ''}>${p}</button>`;
    });
    $('um-pager').innerHTML = html + `<button type="button" data-um-page="${d.page + 1}" ${d.page >= d.pages ? 'disabled' : ''} aria-label="Next page 下一页">›</button>`;
  }

  // ------------------------------------------------------------ profile (read-only drawer)
  async function profile(id) {
    A.closeMenu();
    A.drawer('<div class="dr-head"><div><h3>Loading… 加载中</h3></div></div>');
    try {
      const d = await api(`users/${encodeURIComponent(id)}/progress`);
      const u = d.user;
      const learner = u.role === 'LEARNER';
      const [en, cn] = ago(u.lastActive);
      const row = (k, v) => `<li><span>${k}</span><b>${v}</b></li>`;
      A.drawer(`<div class="dr-head">${avatar(u)}<div><h3>${esc(u.name)}</h3><p>${esc(u.email) || '@' + esc(u.username)}</p></div>
          <button type="button" class="lp-x-btn" data-act="close-drawer" aria-label="Close 关闭">✕</button></div>
        <ul class="dr-facts">
          ${row(`Username ${zh('用户名')}`, '@' + esc(u.username))}
          ${row(`Role ${zh('角色')}`, learner ? `Learner ${zh('学习者')}` : `Admin ${zh('管理员')}`)}
          ${row(`Status ${zh('状态')}`, statusPill(u.status, u.schedule))}
          ${learner ? row(`Learning Language ${zh('学习语言')}`, u.displayLang === 'VI' ? `Chinese – Vietnamese ${zh('中文–越南语')}` : `Chinese – English ${zh('中文–英语')}`) : ''}
          ${learner ? row(`Access Period ${zh('访问时段')}`, u.activeFrom || u.activeUntil ? `${u.activeFrom ? fmt(u.activeFrom) : '—'} → ${u.activeUntil ? fmt(u.activeUntil) : '—'}` : `No limit ${zh('不限制')}`) : ''}
          ${row(`HSK Level ${zh('HSK 等级')}`, learner ? esc(u.levelLabel || '—') : '—')}
          ${row(`Last Active ${zh('最近活跃')}`, u.lastActive ? `${en} · ${zh(cn)}` : '—')}
          ${row(`Joined ${zh('注册时间')}`, u.createdAt ? esc(String(u.createdAt).slice(0, 10)) : '—')}
          ${learner ? row(`Lesson Progress ${zh('课程进度')}`, `${u.completedLessons}/${u.totalLessons} (${u.percent}%)`) : ''}
          ${learner ? row(`Practice ${zh('练习得分')}`, d.practice.percent == null ? '—' : d.practice.percent + '%') : ''}
        </ul>
        ${learner ? `<div class="lp-tip"><img src="/assets/mascot/${d.recent.length ? 'idea' : 'thinking'}.png" alt="" /><div><b>Coach Tip ${zh('学习建议')}</b><p>${esc(d.tip.en)}</p><p lang="zh-CN">${esc(d.tip.zh)}</p></div></div>` : ''}
        <div class="dr-foot"><button type="button" class="ad-btn" data-act="close-drawer">Close ${zh('关闭')}</button><button type="button" class="ad-btn main" data-act="edit" data-id="${esc(u.id)}">✏️ Edit User ${zh('编辑用户')}</button></div>`);
    } catch (e) { A.drawer(`<div class="dr-head"><div><h3>Error</h3><p>${esc(e.message)}</p></div><button type="button" class="lp-x-btn" data-act="close-drawer" aria-label="Close 关闭">✕</button></div>`); }
  }

  // ------------------------------------------------------------ export (spreadsheet-safe CSV of current filters)
  const cell = (v) => {
    let t = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  async function exportCsv() {
    const btn = $('um-export'); btn.disabled = true;
    try {
      const qs = new URLSearchParams({ q: U.q, role: U.role, status: U.status, level: U.level, page: 1, pageSize: 'all' });
      const d = await api('users?' + qs);
      const rows = [['Name', 'Username', 'Email', 'Role', 'HSK Level', 'Last Active', 'Lesson Progress %', 'Status']]
        .concat(d.rows.map((u) => [u.name, u.username, u.email, u.role, u.levelLabel || '', u.lastActive || '', u.role === 'LEARNER' ? u.percent : '', u.status]));
      const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `users-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast(`Exported ${d.rows.length} users 已导出`);
    } catch (e) { toast(e.message, true); } finally { btn.disabled = false; }
  }

  // ------------------------------------------------------------ events
  function bind() {
    const refilter = () => { U.page = 1; load(); };
    $('um-q').addEventListener('input', (e) => { U.q = e.target.value; clearTimeout(U.timer); U.timer = setTimeout(refilter, 250); });
    [['um-role', 'role'], ['um-status', 'status'], ['um-level', 'level']].forEach(([id, k]) => $(id).addEventListener('change', (e) => { U[k] = e.target.value; refilter(); }));
    $('um-add').addEventListener('click', () => A.userForm(null));
    $('um-export').addEventListener('click', exportCsv);
    $('um-all').addEventListener('change', (e) => document.querySelectorAll('.um-pick').forEach((c) => { c.checked = e.target.checked; }));
    $('view-users').addEventListener('click', (e) => {
      const pg = e.target.closest('[data-um-page]');
      if (pg && !pg.disabled) { U.page = parseInt(pg.dataset.umPage, 10); load(); return; }
      if (e.target.closest('[data-um="retry"]')) load();
    });
    // a click on a row (outside controls) opens the profile
    $('um-rows').addEventListener('click', (e) => {
      if (e.target.closest('button,input,a')) return;
      const tr = e.target.closest('tr[data-id]'); if (tr) profile(tr.dataset.id);
    });
  }

  window.AdminUsers = {
    find, profile,
    reload: () => load(),
    show() { if (!U.ready) { U.ready = true; bind(); } window.scrollTo(0, 0); load(); },
  };
})();
