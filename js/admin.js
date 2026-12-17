// Admin Dashboard 管理后台 — administrators only.
// All data comes from /api/admin/* (the server re-checks the ADMIN role on every call).
// UI language: English + Chinese.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = { me: null, users: [], q: '', role: '', status: '', selected: null, menuFor: null, timer: null };

  // ---------------------------------------------------------------- helpers
  async function api(path, method = 'GET', body) {
    const opts = { method, headers: {} };
    if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    let res;
    try { res = await fetch('/api/admin/' + path, opts); } catch (e) { throw new Error('Network error. Please try again. 网络错误，请重试。'); }
    let json = null;
    try { json = await res.json(); } catch (e) { /* not JSON */ }
    if (res.status === 401) { location.href = '/login.html'; throw new Error('Signed out'); }
    if (!res.ok || !json || !json.success) { const err = new Error((json && json.error) || `Request failed (${res.status})`); err.code = json && json.code; throw err; }
    return json.data;
  }

  function toast(msg, isErr) {
    const el = document.createElement('div');
    el.className = 'ad-toast' + (isErr ? ' err' : '');
    el.textContent = msg;
    $('ad-toasts').appendChild(el);
    setTimeout(() => el.remove(), isErr ? 5000 : 3000);
  }

  const COLORS = ['#7C3AED', '#EC4899', '#0EA5E9', '#10B981', '#F59E0B', '#6366F1', '#EF4444'];
  const colorOf = (s) => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  const initials = (name) => (String(name).trim().match(/[\p{L}\p{N}]/gu) || ['?']).slice(0, 2).join('').toUpperCase();
  const avatar = (u) => `<span class="ad-av" style="background:${colorOf(u.id)}" aria-hidden="true">${esc(initials(u.name))}</span>`;
  const ago = (iso) => {
    if (!iso) return ['Never active', '从未学习'];
    const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (d <= 0) return ['Active today', '今天活跃'];
    return [`Last active ${d} day${d === 1 ? '' : 's'} ago`, `${d} 天前活跃`];
  };
  const statusPill = (st, schedule) => (st === 'ACTIVE' && schedule === 'scheduled' ? `<span class="ad-pill pending">🕒 Inactive · starts later ${zh('未生效')}</span>` : st === 'ACTIVE' && schedule === 'expired' ? `<span class="ad-pill suspended">⌛ Inactive · expired ${zh('已到期')}</span>` : st === 'ACTIVE' ? `<span class="ad-pill active">● Active ${zh('活跃')}</span>` : st === 'PENDING' ? `<span class="ad-pill pending">◔ Pending ${zh('待审核')}</span>` : `<span class="ad-pill suspended">⏸ Suspended ${zh('已停用')}</span>`);
  const when = (iso) => {
    const d = new Date(iso); if (isNaN(d)) return '';
    const days = Math.floor((Date.now() - d.getTime()) / 86400000);
    const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return days <= 0 ? `Today ${t}` : days === 1 ? `Yesterday ${t}` : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };
  const zh = (t) => `<span lang="zh-CN">${t}</span>`;

  // ---------------------------------------------------------------- overview
  async function loadOverview() {
    try {
      const o = await api('overview');
      $('st-learners').textContent = o.stats.totalLearners.toLocaleString();
      $('st-active').textContent = o.stats.activeThisWeek.toLocaleString();
      $('st-lessons').textContent = o.stats.lessonsCompleted.toLocaleString();
      $('st-avg').textContent = o.stats.averageProgress + '%';
      $('ad-stats').setAttribute('aria-busy', 'false');
      $('ad-levels').innerHTML = o.levels.length ? o.levels.map((l) =>
        `<div class="ad-lv"><b>${esc(l.label)}</b><i><b style="width:${l.percent}%"></b></i><span>${l.learners} (${l.percent}%)</span></div>`).join('')
        : '<p class="ad-state">No data yet. 暂无数据。</p>';
      $('ad-attn').innerHTML = o.needsAttention.length ? o.needsAttention.map((u) => {
        const [en, cn] = ago(u.lastActive);
        return `<div class="ad-attn-row">${avatar(u)}<div><b>${esc(u.name)}</b><small>${en} · ${zh(cn)}</small></div>
          <button type="button" class="ad-btn" data-act="view" data-id="${esc(u.id)}">View ${zh('查看')}</button></div>`;
      }).join('') : '<p class="ad-state">🎉 Everyone has been active this week. 本周所有人都很活跃。</p>';
    } catch (e) {
      $('ad-levels').innerHTML = `<p class="ad-state">${esc(e.message)} <button type="button" class="ad-btn" data-act="retry">Retry 重试</button></p>`;
    }
  }

  // ---------------------------------------------------------------- users table
  async function loadUsers() {
    const qs = new URLSearchParams({ q: S.q, role: S.role, status: S.status }).toString();
    $('ad-rows').innerHTML = '<tr><td colspan="7" class="ad-state">Loading… 加载中</td></tr>';
    try {
      S.users = await api('users?' + qs);
      renderUsers();
    } catch (e) {
      $('ad-rows').innerHTML = `<tr><td colspan="7" class="ad-state">${esc(e.message)} <button type="button" class="ad-btn" data-act="retry">Retry 重试</button></td></tr>`;
    }
  }

  function renderUsers() {
    if (!S.users.length) { $('ad-rows').innerHTML = '<tr><td colspan="7" class="ad-state">No users match your filters. 没有符合条件的用户。</td></tr>'; return; }
    $('ad-rows').innerHTML = S.users.map((u) => {
      const learner = u.role === 'LEARNER';
      return `<tr data-id="${esc(u.id)}" class="${u.id === S.selected ? 'sel' : ''}">
        <td><div class="ad-user">${avatar(u)}<div><b>${esc(u.name)}</b><small>@${esc(u.username)}</small></div></div></td>
        <td>${esc(u.email) || '—'}</td>
        <td><span class="ad-pill ${learner ? 'learner' : 'admin'}">${learner ? `Learner ${zh('学习者')}` : `Admin ${zh('管理员')}`}</span></td>
        <td>${learner ? esc(u.levelLabel) : '—'}</td>
        <td>${learner ? `<div class="ad-bar"><i><b style="width:${u.percent}%"></b></i><span>${u.percent}%</span></div>` : '—'}</td>
        <td>${statusPill(u.status, u.schedule)}</td>
        <td class="r"><button type="button" class="ad-menu-btn" data-act="menu" data-id="${esc(u.id)}" aria-haspopup="menu" aria-label="Actions for ${esc(u.name)} 操作">⋯</button></td></tr>`;
    }).join('');
  }

  const findUser = (id) => S.users.find((x) => x.id === id) || (window.AdminUsers && window.AdminUsers.find(id));

  function closeMenu() { const m = document.querySelector('.ad-menu'); if (m) m.remove(); S.menuFor = null; }

  function openMenu(btn, id, confirming) {
    closeMenu();
    const u = findUser(id); if (!u) return;
    S.menuFor = id;
    const m = document.createElement('div');
    m.className = 'ad-menu'; m.setAttribute('role', 'menu');
    const inactive = u.status !== 'ACTIVE';
    m.innerHTML = confirming
      ? `<div class="ad-confirm"><b>Delete ${esc(u.name)}? ${zh('删除该用户？')}</b><br>Are you sure you want to delete this user? This also removes their progress. ${zh('确定要删除该用户吗？其学习记录也会被删除。')}
          <div class="row"><button type="button" class="ad-btn" data-act="menu-cancel">Cancel ${zh('取消')}</button><button type="button" class="ad-btn danger" data-act="delete" data-id="${esc(id)}">Delete ${zh('删除')}</button></div></div>`
      : `<button type="button" role="menuitem" data-act="profile" data-id="${esc(id)}">👤 View Profile ${zh('查看资料')}</button>
         <button type="button" role="menuitem" data-act="edit" data-id="${esc(id)}">✏️ Edit User ${zh('编辑用户')}</button>
         <button type="button" role="menuitem" data-act="reset" data-id="${esc(id)}">🔒 Reset Password ${zh('重置密码')}</button>
         <button type="button" role="menuitem" data-act="status" data-id="${esc(id)}" data-to="${inactive ? 'ACTIVE' : 'SUSPENDED'}">${inactive ? `▶ Activate Account ${zh('启用账户')}` : `⏸ Suspend Account ${zh('停用账户')}`}</button>
         <button type="button" role="menuitem" class="del" data-act="confirm-delete" data-id="${esc(id)}">🗑 Delete User ${zh('删除')}</button>`;
    document.body.appendChild(m);
    const r = btn.getBoundingClientRect();
    m.style.top = Math.min(r.bottom + 6, window.innerHeight - m.offsetHeight - 8) + 'px';
    m.style.left = Math.max(8, Math.min(r.right - m.offsetWidth, window.innerWidth - m.offsetWidth - 8)) + 'px';
    const first = m.querySelector('button'); if (first) first.focus();
  }

  // ---------------------------------------------------------------- learner progress
  async function showProgress(id) {
    S.selected = id; renderUsers();
    const body = $('ad-pg-body');
    body.innerHTML = '<p class="ad-state">Loading… 加载中</p>';
    try {
      const p = await api(`users/${encodeURIComponent(id)}/progress`);
      const u = p.user, learner = u.role === 'LEARNER';
      const cur = p.currentLesson;
      const chips = p.lessons.map((l) => `<div class="${l.done ? 'done' : cur && cur.id === l.id ? 'cur' : ''}" title="${esc(l.titleEn || '')}"><span>${l.done ? '✓' : 'L' + l.no}</span>L${l.no}</div>`).join('');
      body.innerHTML = `
        <div><div class="ad-person">${avatar(u)}<div><b style="font-size:18px">${esc(u.name)}</b><div><span class="ad-pill learner">${esc(u.levelLabel || (learner ? '' : 'Admin 管理员'))}</span></div>
          <p style="margin:8px 0 0">${learner ? `${u.completedLessons} / ${u.totalLessons} lessons ${zh(`已完成 ${u.completedLessons} / ${u.totalLessons} 课`)}` : 'Administrator accounts have no lessons. 管理员账号没有课程进度。'}</p></div></div>
          ${learner ? `<div class="ad-bar" style="margin-top:12px"><i><b style="width:${u.percent}%"></b></i><span>${u.percent}%</span></div>` : ''}</div>
        <div><h3>✅ Completed Lessons ${zh('已完成课程')}</h3>${learner ? `<div class="ad-lessons">${chips}</div>` : '<p class="ad-state">—</p>'}
          ${cur && learner ? `<p style="margin-top:10px;color:#6B5B8E">Next: Lesson ${cur.no} · ${esc(cur.titleEn || cur.titleZh)} ${zh(`下一课：第 ${cur.no} 课`)}</p>` : ''}</div>
        <div><h3>🕘 Recent Activity ${zh('最近活动')}</h3>${p.recent.length ? `<ul class="ad-tl">${p.recent.map((e) => `<li>${esc(e.en)} ${zh(esc(e.zh))}<small>${esc(when(e.at))}</small></li>`).join('')}</ul>` : '<p class="ad-state">No activity yet. 暂无学习活动。</p>'}</div>`;
    } catch (e) { body.innerHTML = `<p class="ad-state">${esc(e.message)}</p>`; }
    if (window.matchMedia('(max-width: 1200px)').matches) $('ad-progress').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------------------------------------------------------------- modals
  function modal(html) {
    const root = $('ad-modal-root');
    root.innerHTML = `<div class="ad-overlay" data-act="overlay"><div class="ad-modal" role="dialog" aria-modal="true">${html}</div></div>`;
    const first = root.querySelector('input,select,button'); if (first) first.focus();
  }
  const closeModal = () => { $('ad-modal-root').innerHTML = ''; };

  function drawer(html) {
    const root = $('ad-drawer-root');
    root.innerHTML = `<div class="ad-overlay drawer" data-act="overlay-drawer"><aside class="ad-drawer" role="dialog" aria-modal="true">${html}</aside></div>`;
    const first = root.querySelector('input,select,button'); if (first) first.focus();
  }
  const closeDrawer = () => { $('ad-drawer-root').innerHTML = ''; };
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  const randomPassword = () => Array.from(crypto.getRandomValues(new Uint8Array(14)), (n) => ALPHABET[n % ALPHABET.length]).join('');
  const refreshAll = async () => { if (window.AdminUsers && !$('view-users').hidden) await window.AdminUsers.reload(); else await Promise.all([loadUsers(), loadOverview()]); };

  function userForm(u) {
    const edit = !!u;
    drawer(`<div class="dr-head"><span class="ad-ico" aria-hidden="true">👤</span><div><h3>${edit ? `Edit User ${zh('编辑用户')}` : `Add New User ${zh('添加用户')}`}</h3>
        <p>${edit ? 'Update this account.' : 'Create a new learner or admin account.'} ${zh(edit ? '修改该账号信息。' : '创建新的学习者或管理员账号。')}</p></div>
        <button type="button" class="lp-x-btn" data-act="close-drawer" aria-label="Close 关闭">✕</button></div>
      <form class="ad-form" id="ad-user-form" novalidate>
        <div class="ad-err" id="ad-form-err" hidden></div>
        <label>Full Name ${zh('姓名')} <b class="req">*</b><input name="name" required maxlength="60" placeholder="Enter full name 输入姓名" value="${esc(u ? u.name : '')}" /></label>
        <label>Email ${zh('邮箱')} <b class="req">*</b><input name="email" type="email" required maxlength="120" placeholder="Enter email address 输入邮箱地址" value="${esc(u ? u.email : '')}" /></label>
        <label>Role ${zh('角色')} <b class="req">*</b><select name="role"><option value="LEARNER">Learner 学习者</option><option value="ADMIN">Admin 管理员</option></select></label>
        ${edit ? '' : `<label>Initial Password ${zh('初始密码')} <b class="req">*</b>
          <span class="pw"><input name="password" id="ad-pw" type="password" autocomplete="new-password" required minlength="8" placeholder="••••••••" />
            <button type="button" class="ad-icon-btn" data-act="pw-toggle" aria-label="Show or hide password 显示/隐藏密码">👁</button>
            <button type="button" class="ad-icon-btn" data-act="pw-gen" aria-label="Generate a password 生成密码" title="Generate 生成">⟳</button></span>
          <small class="ad-note">Use at least 8 characters. Share it securely. ${zh('至少 8 个字符，并通过安全方式告知用户。')}</small></label>`}
        <label>Account Status ${zh('账户状态')} <b class="req">*</b><select name="status"><option value="ACTIVE">● Active 活跃</option><option value="PENDING">◔ Pending 待审核</option>${edit ? '<option value="SUSPENDED">⏸ Suspended 已停用</option>' : ''}</select>
          <small class="ad-note">Pending accounts cannot sign in until activated. ${zh('待审核账号激活前无法登录。')}</small></label>
        <label id="ad-lang">Learning Language ${zh('学习语言')}<select name="displayLang"><option value="EN">Chinese – English 中文–英语</option><option value="VI">Chinese – Vietnamese 中文–越南语</option></select>
          <small class="ad-note">Meanings and translations this learner sees in the app. ${zh('决定学习者在应用中看到的释义和翻译语言。')}</small></label>
        <fieldset class="ad-window" id="ad-window"><legend>Access Period ${zh('访问时段')} <small>(optional 可选)</small></legend>
          <label>Active from ${zh('开始日期')}<input type="date" name="activeFrom" /></label>
          <label>Active until (inclusive) ${zh('结束日期（含当天）')}<input type="date" name="activeUntil" /></label>
          <small class="ad-note">After the end date the account becomes Inactive automatically and the user is signed out; change the end date to reactivate. Leave empty for no limit. Learners only. ${zh('结束日期之后账号自动变为未激活并退出登录；修改结束日期即可重新启用。留空表示不限制，仅适用于学习者。')}</small></fieldset>
        <div class="dr-foot"><button type="button" class="ad-btn" data-act="close-drawer">Cancel ${zh('取消')}</button><button type="submit" class="ad-btn main">${edit ? `Save ${zh('保存')}` : `Create User ${zh('创建用户')}`}</button></div>
      </form>`);
    const f = $('ad-user-form');
    if (u) { f.role.value = u.role; f.status.value = u.status; f.displayLang.value = u.displayLang || 'EN'; }
    const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
    if (u) { f.activeFrom.value = toLocal(u.activeFrom); f.activeUntil.value = toLocal(u.activeUntil); }
    const syncWindow = () => { $('ad-window').hidden = f.role.value === 'ADMIN'; $('ad-lang').hidden = f.role.value === 'ADMIN'; };
    f.role.addEventListener('change', syncWindow); syncWindow();
    const startOfDay = (v) => (v ? new Date(v + 'T00:00:00').toISOString() : '');
    const endOfDay = (v) => (v ? new Date(v + 'T23:59:59.999').toISOString() : ''); // the end date itself is still usable
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(f).entries());
      const btn = f.querySelector('[type=submit]'); btn.disabled = true;
      try {
        if (edit) {
          await api(`users/${encodeURIComponent(u.id)}`, 'PUT', { name: data.name, email: data.email, role: data.role, displayLang: data.displayLang, activeFrom: data.role === 'ADMIN' ? '' : startOfDay(data.activeFrom), activeUntil: data.role === 'ADMIN' ? '' : endOfDay(data.activeUntil) });
          if (data.status !== u.status) await api(`users/${encodeURIComponent(u.id)}/status`, 'POST', { status: data.status });
          toast('User updated 已更新');
        } else {
          const created = await api('users', 'POST', { ...data, activeFrom: data.role === 'ADMIN' ? '' : startOfDay(data.activeFrom), activeUntil: data.role === 'ADMIN' ? '' : endOfDay(data.activeUntil) });
          toast(`User created 已创建 — sign in with ${created.username} or the email 用户名：${created.username}`);
        }
        closeDrawer();
        await refreshAll();
        if (S.selected) showProgress(S.selected);
      } catch (err) { const box = $('ad-form-err'); box.hidden = false; box.textContent = err.message; btn.disabled = false; }
    });
  }

  async function resetPassword(id) {
    const u = S.users.find((x) => x.id === id);
    try {
      const r = await api(`users/${encodeURIComponent(id)}/reset-password`, 'POST');
      modal(`<h3>Password reset ${zh('密码已重置')}</h3><p>Temporary password for <b>${esc(u ? u.name : '')}</b>. Share it securely — it is shown only once, and they are signed out everywhere. ${zh('这是临时密码，仅显示一次，请安全地转交给用户；该用户已在所有设备退出登录。')}</p>
        <div class="ad-temp" id="ad-temp">${esc(r.temporaryPassword)}</div>
        <div class="row"><button type="button" class="ad-btn" data-act="copy">Copy ${zh('复制')}</button><button type="button" class="ad-btn main" data-act="close">Done ${zh('完成')}</button></div>`);
    } catch (e) { toast(e.message, true); }
  }

  // ---------------------------------------------------------------- events
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) {
      if (!e.target.closest('.ad-menu')) closeMenu();
      const row = e.target.closest('#ad-rows tr[data-id]');
      if (row && !e.target.closest('button')) showProgress(row.dataset.id);
      return;
    }
    const act = el.dataset.act, id = el.dataset.id;
    if (act === 'overlay') { if (e.target === el) closeModal(); return; }
    if (act === 'overlay-drawer') { if (e.target === el) closeDrawer(); return; }
    if (act !== 'menu') { if (act !== 'confirm-delete') closeMenu(); }
    switch (act) {
      case 'menu': if (S.menuFor === id) closeMenu(); else openMenu(el, id, false); break;
      case 'menu-cancel': closeMenu(); break;
      case 'confirm-delete': { const btn = document.querySelector(`[data-act=menu][data-id="${CSS.escape(id)}"]`); openMenu(btn || el, id, true); break; }
      case 'edit': userForm(findUser(id)); break;
      case 'profile': if (window.AdminUsers) window.AdminUsers.profile(id); break;
      case 'close-drawer': closeDrawer(); break;
      case 'pw-toggle': { const i = $('ad-pw'); i.type = i.type === 'password' ? 'text' : 'password'; break; }
      case 'pw-gen': { const i = $('ad-pw'); i.value = randomPassword(); i.type = 'text'; break; }
      case 'reset': resetPassword(id); break;
      case 'status':
        try { await api(`users/${encodeURIComponent(id)}/status`, 'POST', { status: el.dataset.to }); toast(el.dataset.to === 'ACTIVE' ? 'Account activated 已启用' : 'Account suspended 已停用'); await refreshAll(); } catch (err) { toast(err.message, true); }
        break;
      case 'delete':
        try { await api(`users/${encodeURIComponent(id)}`, 'DELETE'); toast('User deleted 已删除'); if (S.selected === id) { S.selected = null; $('ad-pg-body').innerHTML = '<p class="ad-state">Select a learner to see their progress. 请选择学习者查看进度。</p>'; } await refreshAll(); } catch (err) { toast(err.message, true); }
        break;
      case 'view': showProgress(id); break;
      case 'retry': loadOverview(); loadUsers(); break;
      case 'close': closeModal(); break;
      case 'copy': try { await navigator.clipboard.writeText($('ad-temp').textContent); toast('Copied 已复制'); } catch (err) { toast('Select the password and copy it manually. 请手动复制。', true); } break;
      default: break;
    }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenu(); closeModal(); closeDrawer(); document.body.classList.remove('ad-open'); } });
  window.addEventListener('scroll', closeMenu, true);

  const setQuery = (v) => { S.q = v.trim(); clearTimeout(S.timer); S.timer = setTimeout(loadUsers, 250); };
  $('ad-q').addEventListener('input', (e) => { $('ad-global-search').value = e.target.value; setQuery(e.target.value); });
  $('ad-global-search').addEventListener('input', (e) => { $('ad-q').value = e.target.value; setQuery(e.target.value); });
  $('ad-role').addEventListener('change', (e) => { S.role = e.target.value; loadUsers(); });
  $('ad-status').addEventListener('change', (e) => { S.status = e.target.value; loadUsers(); });
  $('ad-add').addEventListener('click', () => userForm(null));
  $('ad-burger').addEventListener('click', () => document.body.classList.toggle('ad-open'));
  $('ad-logout').addEventListener('click', async () => { try { await fetch('/api/auth/logout', { method: 'POST' }); } finally { location.href = '/login.html'; } });

  // ---------------------------------------------------------------- screens (Dashboard / Learning Progress)
  window.AdminUI = { api, esc, toast, avatar, zh, ago, when, statusPill, colorOf, initials, S, userForm, drawer, closeDrawer, openMenu, closeMenu };
  const TITLES = {
    dashboard: ['Admin Dashboard <span lang="zh-CN">管理后台</span>', 'Manage learners and track their learning journey.'],
    progress: ['Learning Progress <span lang="zh-CN">学习进度</span>', 'Track learner achievements across lessons and activities.'],
    settings: ['Settings <span lang="zh-CN">设置</span>', 'Configure your learning platform and admin preferences.'],
    users: ['User Management <span lang="zh-CN">用户管理</span>', 'Manage learners and track their learning journey.'],
  };
  let lastScreen = null;
  function route() {
    const screen = location.hash === '#/progress' ? 'progress' : location.hash === '#/users' ? 'users' : location.hash === '#/settings' ? 'settings' : 'dashboard';
    // leaving Settings with unsaved edits: ask first
    if (lastScreen === 'settings' && screen !== 'settings' && window.AdminSettings && window.AdminSettings.dirty()) {
      if (!confirm('You have unsaved changes. Leave without saving? 有未保存的更改，确定离开吗？')) { history.replaceState(null, '', '#/settings'); return; }
      window.AdminSettings.discard();
    }
    lastScreen = screen;
    $('view-dashboard').hidden = screen !== 'dashboard';
    $('view-progress').hidden = screen !== 'progress';
    $('view-users').hidden = screen !== 'users';
    $('view-settings').hidden = screen !== 'settings';
    $('ad-h1').innerHTML = TITLES[screen][0];
    $('ad-sub').textContent = TITLES[screen][1];
    document.querySelectorAll('[data-nav]').forEach((x) => x.classList.toggle('active', x.dataset.nav === screen));
    document.title = ({ progress: 'Learning Progress 学习进度', users: 'User Management 用户管理', settings: 'Settings 设置' }[screen] || 'Admin Dashboard 管理后台') + ' — HanziiNextGen';
    document.body.classList.remove('ad-open');
    if (screen === 'progress' && window.AdminProgress) window.AdminProgress.show();
    else if (screen === 'users' && window.AdminUsers) window.AdminUsers.show();
    else if (screen === 'settings' && window.AdminSettings) window.AdminSettings.show();
    else window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  // ---------------------------------------------------------------- boot
  (async () => {
    try {
      const res = await fetch('/api/auth/me');
      const json = res.ok ? await res.json() : null;
      if (!json || !json.success || !json.data) { location.href = '/login.html'; return; }
      if (json.data.role !== 'ADMIN') { location.href = '/'; return; } // a learner is not an error: send them to the app
      S.me = json.data;
      $('ad-me-name').textContent = S.me.name || S.me.username;
      $('ad-welcome-name').textContent = S.me.name || S.me.username;
      $('ad-shell').hidden = false; $('ad-boot').hidden = true;
      route();
      await Promise.all([loadOverview(), loadUsers()]);
    } catch (e) { $('ad-boot').textContent = 'Could not load the dashboard. Please refresh. 无法加载，请刷新页面。'; }
  })();
})();
