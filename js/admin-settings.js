// Admin → Settings 设置: five tabs, unsaved-changes bar, Save / Discard. Values are validated again by the server.
(() => {
  'use strict';
  const A = window.AdminUI;
  if (!A) return;
  const { api, esc, toast, zh, ago } = A;
  const root = () => document.getElementById('view-settings');
  const T = { loaded: false, saved: null, draft: null, tab: 'general', admin: null, lastBackup: null, saving: false };

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const dirty = () => !!T.draft && JSON.stringify(T.draft) !== JSON.stringify(T.saved);
  const changes = () => {
    const out = {};
    for (const g of Object.keys(T.draft)) for (const k of Object.keys(T.draft[g])) {
      if (T.draft[g][k] !== T.saved[g][k]) (out[g] = out[g] || {})[k] = T.draft[g][k];
    }
    return out;
  };

  const TABS = [
    ['general', '⚙️', 'General', '通用'], ['accounts', '👥', 'Accounts & Roles', '账户与权限'], ['security', '🛡️', 'Security', '安全'],
    ['learning', '📖', 'Learning', '学习设置'], ['notifications', '🔔', 'Notifications', '通知'],
  ];
  const ZONES = ['Asia/Ho_Chi_Minh', 'Asia/Shanghai', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Seoul', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'UTC'];
  const OFFSET = (z) => { try { const p = new Intl.DateTimeFormat('en', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(new Date()).find((x) => x.type === 'timeZoneName'); return p ? p.value.replace('GMT', 'UTC') : ''; } catch (e) { return ''; } };

  // ---- field renderers: [group.key, label EN, label ZH, kind, options/extra]
  const row = (label, cn, control, hint) => `<div class="st-row"><div class="st-lab"><b>${label}</b><small lang="zh-CN">${cn}</small>${hint ? `<em>${hint}</em>` : ''}</div><div class="st-ctl">${control}</div></div>`;
  const select = (g, k, opts) => `<select data-set="${g}.${k}" aria-label="${g} ${k}">${opts.map(([v, t]) => `<option value="${esc(String(v))}" ${String(T.draft[g][k]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const toggle = (g, k, disabled) => {
    const on = !!T.draft[g][k];
    return `<button type="button" role="switch" class="st-sw ${on ? 'on' : ''}" aria-checked="${on}" data-toggle="${g}.${k}" ${disabled ? 'disabled' : ''}><i></i></button><span class="st-sw-t">${on ? 'ON ' + zh('开启') : 'OFF ' + zh('关闭')}</span>`;
  };
  const card = (icon, title, cn, body, note) => `<section class="ad-card st-card"><h2><span class="ad-ico" aria-hidden="true">${icon}</span> ${title} ${zh(cn)}</h2><div class="st-rows">${body}</div>${note ? `<p class="ad-note st-note">${note}</p>` : ''}</section>`;
  const SOON = 'Saved now; takes effect in a later update. 已保存，后续版本生效。';

  function panel() {
    const d = T.draft;
    switch (T.tab) {
      case 'general': return card('🖥️', 'Platform Settings', '平台设置',
        row('App Name', '应用名称', `<input type="text" maxlength="40" data-set="general.appName" value="${esc(d.general.appName)}" aria-label="App name" />`) +
        row('Default Interface Language', '默认界面语言', select('general', 'language', [['en-zh', 'English / 中文'], ['en', 'English'], ['zh', '中文']])) +
        row('Time Zone', '时区', select('general', 'timeZone', (ZONES.includes(d.general.timeZone) ? ZONES : [d.general.timeZone, ...ZONES]).map((z) => [z, `${z} (${OFFSET(z)})`]))) +
        row('Default HSK Standard', '默认HSK标准', select('general', 'hskStandard', [['3.0', 'HSK 3.0']])) +
        row('Brand Color', '品牌色', `<div class="st-swatches" role="radiogroup" aria-label="Brand color 品牌色">${['#7C3AED', '#A78BFA', '#C4B5FD', '#D946EF', '#EC4899', '#F9A8D4'].map((c) => `<button type="button" role="radio" aria-checked="${d.general.brandColor === c}" aria-label="${c}" class="${d.general.brandColor === c ? 'on' : ''}" data-color="${c}" style="background:${c}">${d.general.brandColor === c ? '✓' : ''}</button>`).join('')}</div>`),
        SOON);
      case 'accounts': return card('👥', 'Account Policy', '账户策略',
        row('Allow Admin to Create Users', '允许管理员创建用户', toggle('accounts', 'allowAdminCreate'), 'Off = the Add User button is blocked. 关闭后无法添加用户。') +
        row('Allow Self Registration', '允许用户自主注册', toggle('accounts', 'allowSelfRegistration', true), 'There is no sign-up page yet. 暂无注册页面。') +
        row('Default New User Role', '新用户默认角色', select('accounts', 'defaultRole', [['LEARNER', 'Learner 学员'], ['ADMIN', 'Admin 管理员']])) +
        row('Password Reset via Email', '允许通过电子邮件重置密码', toggle('accounts', 'passwordResetEmail', true), 'Email sending is not set up. 尚未配置邮件服务。') +
        row('Inactive User Policy', '用户不活跃策略', select('accounts', 'inactiveDays', [[0, 'Never suspend 从不停用'], [90, 'Suspend after 90 days 停用超过 90 天未活跃的用户'], [180, 'Suspend after 180 days 停用超过 180 天未活跃的用户'], [365, 'Suspend after 365 days 停用超过 365 天未活跃的用户']]), 'Applies to learners only; checked hourly. 仅适用于学习者，每小时检查。'),
        null);
      case 'security': return card('🛡️', 'Security & Access', '安全与访问',
        row('Two-Factor Authentication', '双重身份验证', '<span class="ad-pill pending">Not available yet 暂未提供</span>') +
        row('Session Timeout', '会话超时时间', select('security', 'sessionMinutes', [[0, 'No limit 不限时'], [15, '15 min 15 分钟'], [30, '30 min 30 分钟'], [60, '1 hour 1 小时'], [120, '2 hours 2 小时'], [480, '8 hours 8 小时']]), 'No limit = stay signed in until you log out. Otherwise signed out after this much inactivity. 不限时则一直保持登录；否则无操作超过该时间将自动退出。') +
        row('Last Backup', '最近备份', `<span class="st-val">${backupText()}</span>`),
        'A shorter timeout applies to new sign-ins; people already signed in keep their current window until they are next active. 新的超时时间对之后的登录生效。');
      case 'learning': return card('📖', 'Learning Configuration', '学习配置',
        row('Save Lesson Progress Automatically', '自动保存课程学习进度', toggle('learning', 'autoSave')) +
        row('Enable Game Rewards', '启用游戏奖励', toggle('learning', 'gameRewards')) +
        row('Show Pinyin by Default', '默认显示拼音', toggle('learning', 'pinyinDefault')) +
        row('Allow Practice Retry', '允许重复练习', toggle('learning', 'practiceRetry')), SOON);
      default: return card('🔔', 'Notifications', '通知设置',
        row('Study Reminders', '学习提醒', toggle('notifications', 'reminders')) +
        row('Weekly Progress Digest', '每周学习摘要', toggle('notifications', 'weeklyDigest')) +
        row('New User Alerts', '新用户提醒', toggle('notifications', 'newUserAlert')) +
        row('At-Risk Learner Alerts', '学习风险提醒', toggle('notifications', 'atRiskAlert')), SOON);
    }
  }

  function backupText() {
    if (!T.lastBackup) return 'No backup found 暂无备份';
    const [en, cn] = ago(T.lastBackup);
    return `${esc(en.replace(/^Last active /i, ''))} ${zh(cn.replace(/^最近活跃/, ''))}`;
  }

  function side() {
    const a = T.admin || {};
    const sec = T.saved.security;
    return `<section class="ad-card st-card"><h2><span class="ad-ico" aria-hidden="true">👤</span> Administrator Profile ${zh('管理员资料')}</h2>
        <div class="st-prof"><span class="ad-av big" style="background:${A.colorOf(a.id || 'x')}" aria-hidden="true">${esc(A.initials(a.name || 'A'))}</span>
          <div><b>${esc(a.name || '')}</b><small>${esc(a.email || '@' + (a.username || ''))}</small><span class="ad-pill admin">Admin ${zh('管理员')}</span></div>
          <button type="button" class="ad-btn" data-st="profile">✏️ Edit Profile ${zh('编辑资料')}</button></div></section>
      <section class="ad-card st-card"><h2><span class="ad-ico" aria-hidden="true">🛡️</span> Security &amp; Access ${zh('安全与访问')}</h2>
        <div class="st-rows">
          ${row('Two-Factor Authentication', '双重身份验证', '<span class="ad-pill pending">Not available yet 暂未提供</span>')}
          ${row('Session Timeout', '会话超时时间', `<span class="st-val">${!sec.sessionMinutes ? 'No limit' : sec.sessionMinutes >= 60 ? sec.sessionMinutes / 60 + ' h' : sec.sessionMinutes + ' min'}</span>`)}
          ${row('Last Backup', '最近备份', `<span class="st-val">${backupText()}</span>`)}
        </div><button type="button" class="ad-btn main wide" data-tab="security">🛡️ Manage Security ${zh('管理安全')}</button></section>
      <section class="ad-card st-tip"><img src="/assets/mascot/idea.png" alt="" /><div><b>Admin Tip ${zh('管理提示')}</b><p>Changes to security policies affect all learners.</p><p lang="zh-CN">安全策略的更改将影响所有学员。</p></div></section>`;
  }

  function bar() {
    const d = dirty();
    return `<div class="st-bar ${d ? 'dirty' : ''}" role="status" aria-live="polite">
      <span class="st-state"><i></i>${d ? `Unsaved changes ${zh('有未保存的更改')}` : `All changes saved ${zh('所有更改已保存')}`}</span>
      <span class="st-actions"><button type="button" class="ad-btn" data-st="discard" ${d ? '' : 'disabled'}>Discard Changes ${zh('放弃修改')}</button>
      <button type="button" class="ad-btn main" data-st="save" ${d && !T.saving ? '' : 'disabled'}>✓ ${T.saving ? 'Saving…' : 'Save Settings'} ${zh('保存设置')}</button></span></div>`;
  }

  function render() {
    const el = root(); if (!el || !T.draft) return;
    const keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.set : null;
    el.innerHTML = `<nav class="st-tabs" role="tablist" aria-label="Settings groups 设置分组">${TABS.map(([id, ic, en, cn]) => `<button type="button" role="tab" aria-selected="${T.tab === id}" class="${T.tab === id ? 'on' : ''}" data-tab="${id}"><span aria-hidden="true">${ic}</span> ${en} ${zh(cn)}</button>`).join('')}</nav>
      <div class="st-grid"><div class="st-left" role="tabpanel">${panel()}</div><div class="st-right">${side()}</div></div>${bar()}`;
    if (keep) { const f = el.querySelector(`[data-set="${keep}"]`); if (f && f.tagName === 'INPUT') { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }
  }

  // light update while typing so the input keeps focus
  const refreshBar = () => { const b = root().querySelector('.st-bar'); if (b) b.outerHTML = bar(); };

  function setValue(path, raw) {
    const [g, k] = path.split('.');
    const cur = T.saved[g][k];
    T.draft[g][k] = typeof cur === 'number' ? Number(raw) : raw;
  }

  async function save() {
    if (!dirty() || T.saving) return;
    T.saving = true; render();
    try {
      const d = await api('settings', 'PUT', changes());
      T.saved = d.settings; T.draft = clone(d.settings); T.admin = d.admin || T.admin; T.lastBackup = d.lastBackup;
      toast('Settings saved 设置已保存');
    } catch (e) { toast(e.message, true); }
    T.saving = false; render();
  }

  function discard() { if (T.saved) { T.draft = clone(T.saved); render(); } }

  async function profile() {
    try {
      const d = await api('users?q=' + encodeURIComponent(T.admin.username));
      const me = d.find((u) => u.id === T.admin.id);
      if (me) A.userForm(me);
    } catch (e) { toast(e.message, true); }
  }

  function bind() {
    const el = root();
    el.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-tab]'); if (tab) { T.tab = tab.dataset.tab; render(); return; }
      const tg = e.target.closest('[data-toggle]');
      if (tg && !tg.disabled) { const [g, k] = tg.dataset.toggle.split('.'); T.draft[g][k] = !T.draft[g][k]; render(); return; }
      const col = e.target.closest('[data-color]'); if (col) { T.draft.general.brandColor = col.dataset.color; render(); return; }
      const st = e.target.closest('[data-st]'); if (!st || st.disabled) return;
      if (st.dataset.st === 'save') save(); else if (st.dataset.st === 'discard') discard(); else if (st.dataset.st === 'profile') profile();
    });
    el.addEventListener('input', (e) => { const f = e.target.closest('input[data-set]'); if (f) { setValue(f.dataset.set, f.value); refreshBar(); } });
    el.addEventListener('change', (e) => { const f = e.target.closest('select[data-set]'); if (f) { setValue(f.dataset.set, f.value); refreshBar(); } });
    window.addEventListener('beforeunload', (e) => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
  }

  async function show() {
    if (!T.loaded) { T.loaded = true; bind(); }
    window.scrollTo(0, 0);
    if (dirty()) { render(); return; }
    root().innerHTML = '<p class="ad-state">Loading… 加载中</p>';
    try {
      const d = await api('settings');
      T.saved = d.settings; T.draft = clone(d.settings); T.admin = d.admin; T.lastBackup = d.lastBackup;
      render();
    } catch (e) { root().innerHTML = `<p class="ad-state">${esc(e.message)} <button type="button" class="ad-btn" id="st-retry">Retry 重试</button></p>`; const r = document.getElementById('st-retry'); if (r) r.onclick = show; }
  }

  window.AdminSettings = { show, dirty, discard };
})();
