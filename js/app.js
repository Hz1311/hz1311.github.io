// ============================================================
// HANZIINEXTGEN — CLIENT APPLICATION CORE
// Matches Design Mockups in "D:\Ngôn ngữ\Ảnh giao diện"
// Dual Learning Mode:
// - MODE_A (Trung – Hán Việt): Hiển thị Trung - Hán - Việt (ẨN Tiếng Anh)
// - MODE_B (Trung – Anh): Hiển thị ĐỦ Trung - Hán - Việt - Anh
// ============================================================

const API_BASE = '/api';

const App = {
  user: {
    name: 'Học viên',
    level: 'Beginner 1',
    levelCode: 'HSK_1',
    streak: 12,
    dailyGoalMinutes: 20
  },
  hanvietEnabled: false, // Hán-Việt trong trang bài học tạm ẩn; true = hiện lại (theo nút bật/tắt)
  englishModeEnabled: false, // chế độ Trung – Anh tạm ẩn: luôn dùng MODE_A. Đặt true + xóa rule ẩn trong app.css để bật lại
  learningMode: 'MODE_A', // 'MODE_A' (Trung-Hán-Việt) or 'MODE_B' (Trung-Anh)
  lang: 'EN', // per-user content language chosen by the admin: 'EN' = Chinese–English, 'VI' = Chinese–Vietnamese
  // meaning of a vocab / character / radical object in the learner's language (falls back to the other one)
  mean(o) {
    if (!o) return '';
    return (this.lang === 'VI' ? (o.meaningVi || o.meaningEn) : (o.meaningEn || o.meaningVi)) || '';
  },
  applyLang(code) {
    this.lang = code === 'VI' ? 'VI' : 'EN';
    const vi = this.lang === 'VI';
    this.toggles.meaningVi = vi;
    this.toggles.meaningEn = !vi;
    this.hanvietEnabled = vi; // Sino-Vietnamese readings only make sense for Vietnamese learners
    document.documentElement.setAttribute('data-content-lang', this.lang.toLowerCase());
    // The interface translator reads the language before the page is drawn (see index.html). If this account's language
    // differs from what the page started with (first visit, or another account signed in), remember it and reload once.
    try { localStorage.setItem('hnx_lang', this.lang); } catch (e) { /* private mode: fall back to a live switch below */ }
    if ((window.I18N_LANG || 'EN') !== this.lang && !sessionStorage.getItem('hnx_lang_reload')) {
      try { sessionStorage.setItem('hnx_lang_reload', '1'); location.reload(); return; } catch (e) { /* ignore */ }
    }
    try { sessionStorage.removeItem('hnx_lang_reload'); } catch (e) { /* ignore */ }
    if (window.I18nVI) window.I18nVI.enable(vi);
  },
  curriculum: [],
  vocabulary: [],
  grammar: [],
  sources: [],
  pinyinMatrix: null,
  activePinyinSyllable: null,
  activePinyinToneIndex: 0,
  activeLesson: null,
  currentBlockIndex: 0,

  async init() {
    console.log('🐼 Initializing HanziiNextGen Web App...');

    // Gate the whole SPA behind login — bounce to /login.html if there's no
    // valid session cookie before fetching any other data.
    const authed = await this.checkAuth();
    if (!authed) {
      window.location.href = '/login.html';
      return;
    }

    window.addEventListener('hashchange', () => this.handleRoute());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('wb-answer-input')) {
        const btn = e.target.parentElement.querySelector('.wb-check-one');
        if (btn) this.checkWorkbookItem(btn);
      }
    });
    document.addEventListener('input', (e) => {
      if (e.target.classList && e.target.classList.contains('wb-answer-input')) {
        e.target.style.borderColor = '#CBD5E1';
        e.target.style.background = '#FFFFFF';
        const fb = e.target.parentElement.querySelector('.wb-answer-feedback');
        if (fb) fb.innerHTML = '';
      }
    });
    this.initGlobalSearch();

    // Fetch initial preference & curriculum
    await this.fetchUserPreferences();
    await this.fetchCurriculum();
    await this.fetchProgress();
    this.updateLearningModeUI();

    // Initial route
    this.handleRoute();
  },

  // ============================================================
  // GLOBAL "TRA CỨU" SEARCH BAR (topbar #global-search-input) — was a
  // non-functional stub; now wired to GET /api/dictionary/search, with a
  // live dropdown (debounced, grouped by từ vựng / Hán tự) and Enter
  // navigating to a full #/search results page.
  // ============================================================
  searchQuery: '',
  searchDebounceTimer: null,

  initGlobalSearch() {
    const input = document.getElementById('global-search-input');
    if (!input) return;

    input.addEventListener('input', () => {
      const q = input.value.trim();
      clearTimeout(this.searchDebounceTimer);
      if (!q) {
        this.hideSearchDropdown();
        return;
      }
      this.searchDebounceTimer = setTimeout(() => this.runGlobalSearchPreview(q), 250);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = input.value.trim();
        if (!q) return;
        this.searchQuery = q;
        this.hideSearchDropdown();
        window.location.hash = '#/search';
      } else if (e.key === 'Escape') {
        this.hideSearchDropdown();
      }
    });

    document.addEventListener('click', (e) => {
      const dropdown = document.getElementById('global-search-dropdown');
      if (dropdown && !dropdown.contains(e.target) && e.target !== input) {
        this.hideSearchDropdown();
      }
    });
  },

  hideSearchDropdown() {
    const dropdown = document.getElementById('global-search-dropdown');
    if (dropdown) dropdown.remove();
  },

  async runGlobalSearchPreview(q) {
    try {
      const res = await fetch(`${API_BASE}/dictionary/search?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      if (!json.success) return;
      this.renderSearchDropdown(json.data, q);
    } catch (e) {
      console.warn('Search preview failed', e);
    }
  },

  renderSearchDropdown(data, q) {
    const input = document.getElementById('global-search-input');
    if (!input) return;
    this.hideSearchDropdown();

    const words = (data.words || []).slice(0, 5);
    const characters = (data.characters || []).slice(0, 5);
    if (!words.length && !characters.length) return;

    const dropdown = document.createElement('div');
    dropdown.id = 'global-search-dropdown';
    dropdown.style.cssText = 'position:absolute; top:calc(100% + 6px); left:0; right:0; background:#FFFFFF; border:1px solid #E2E8F0; border-radius:12px; box-shadow:0 12px 24px rgba(15,23,42,0.12); max-height:360px; overflow-y:auto; z-index:50; padding:8px;';

    let html = '';
    if (characters.length) {
      html += `<div style="font-size:10.5px; font-weight:800; color:#94A3B8; text-transform:uppercase; padding:4px 8px;">Hán tự</div>`;
      characters.forEach((c) => {
        html += `
          <div style="display:flex; align-items:center; gap:10px; padding:6px 8px; border-radius:8px; cursor:pointer;" onmouseover="this.style.background='#F8FAFC'" onmouseout="this.style.background='transparent'" onclick="window.App.goToSearchResult('character','${c.char}')">
            <span style="font-family: var(--font-chinese); font-size:20px; font-weight:800; color:#1E293B;">${c.char}</span>
            <div>
              <div style="font-size:12px; font-weight:700; color:var(--blue-primary);">${c.pinyin || ''} ${c.hanviet ? '· ' + c.hanviet.toUpperCase() : ''}</div>
              <div style="font-size:11px; color:#64748B;">${App.mean(c)}</div>
            </div>
          </div>
        `;
      });
    }
    if (words.length) {
      html += `<div style="font-size:10.5px; font-weight:800; color:#94A3B8; text-transform:uppercase; padding:4px 8px; margin-top:4px;">Từ vựng</div>`;
      words.forEach((w) => {
        html += `
          <div style="display:flex; align-items:center; gap:10px; padding:6px 8px; border-radius:8px; cursor:pointer;" onmouseover="this.style.background='#F8FAFC'" onmouseout="this.style.background='transparent'" onclick="window.App.goToSearchResult('word','${w.hanzi}')">
            <span style="font-family: var(--font-chinese); font-size:18px; font-weight:800; color:#1E293B;">${w.hanzi}</span>
            <div>
              <div style="font-size:12px; font-weight:700; color:var(--blue-primary);">${w.pinyin || ''}</div>
              <div style="font-size:11px; color:#64748B;">${App.mean(w)}</div>
            </div>
          </div>
        `;
      });
    }
    html += `<div style="padding:6px 8px; margin-top:4px; border-top:1px dashed #E2E8F0;"><a href="#/search" style="font-size:11.5px; color:var(--coral-primary); font-weight:700;" onclick="window.App.searchQuery = ${JSON.stringify(q)};">Xem tất cả kết quả cho "${q}" →</a></div>`;

    dropdown.innerHTML = html;
    const parent = input.closest('.topbar-search') || input.parentElement;
    parent.style.position = 'relative';
    parent.appendChild(dropdown);
  },

  goToSearchResult(type, key) {
    this.hideSearchDropdown();
    const input = document.getElementById('global-search-input');
    if (input) input.value = '';
    if (type === 'character') {
      window.location.hash = `#/hanzi/${encodeURIComponent(key)}`;
    } else {
      window.location.hash = '#/vocabulary';
      this.showToast(`Từ vựng: ${key}`);
    }
  },

  // ============================================================
  // DICTIONARY — embeds hanzii.net (Chinese–English, ?hl=en) in an iframe.
  // hanzii.net sends no X-Frame-Options / frame-ancestors header, so it can
  // be framed. If a browser/network still blocks it, the "open in new tab"
  // link is the fallback.
  // ============================================================
  dictionaryQuery: '',

  hanziiUrl(q) {
    const term = (q || '').trim();
    return term
      ? `https://hanzii.net/search/word/${encodeURIComponent(term)}?hl=${this.lang === 'VI' ? 'vi' : 'en'}`
      : `https://hanzii.net/?hl=${this.lang === 'VI' ? 'vi' : 'en'}`;
  },

  renderDictionary(container) {
    const input = document.getElementById('global-search-input');
    const q = this.dictionaryQuery || '';
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    container.innerHTML = `
      <div class="app-card" style="padding:12px;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;"><img src="/assets/mascot/learning.png" alt="" style="height:64px;width:auto;"><div><b>Dictionary 词典</b><div style="font-size:12.5px;color:#64748B;">Look up any word. Tip: select Chinese text anywhere in the app to translate it.</div></div></div>
        <form id="dict-form" style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <input id="dict-input" type="text" value="${esc(q)}" placeholder="Type Chinese, pinyin or English 输入汉字、拼音或英文" aria-label="Dictionary 词典" style="flex:1; min-width:200px; padding:8px 12px; border:1px solid #E2E8F0; border-radius:8px; font-size:15px;">
          <button type="submit" class="btn btn-primary">Look up 查询</button>
          <a id="dict-external" href="${this.hanziiUrl(q)}" target="_blank" rel="noopener noreferrer" style="font-size:13px;">Open in a new tab 新标签页打开 ↗</a>
        </form>
      </div>
      <div class="app-card" style="padding:0; margin-top:12px; overflow:hidden;">
        <iframe id="dict-frame" title="Hanzii" src="${this.hanziiUrl(q)}" referrerpolicy="no-referrer" style="width:100%; height:calc(100vh - 220px); min-height:480px; border:0;"></iframe>
      </div>
      <p style="font-size:11.5px; color:#64748B; margin-top:8px;">Source 来源: <a href="https://hanzii.net/?hl=en" target="_blank" rel="noopener noreferrer">hanzii.net</a>. If the frame stays blank, use “Open in a new tab”. 如果页面无法显示，请使用“新标签页打开”。</p>`;

    document.getElementById('dict-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.dictionaryQuery = document.getElementById('dict-input').value.trim();
      const url = this.hanziiUrl(this.dictionaryQuery);
      document.getElementById('dict-frame').src = url;
      document.getElementById('dict-external').href = url;
    });
    if (input) input.value = '';
  },

  async renderSearchResults(container) {
    const input = document.getElementById('global-search-input');
    const q = this.searchQuery || (input ? input.value.trim() : '');
    if (input) input.value = q;
    if (!q) {
      container.innerHTML = `<div class="app-card">Nhập từ khóa vào ô tìm kiếm phía trên để tra cứu từ vựng hoặc Hán tự.</div>`;
      return;
    }

    container.innerHTML = `<div class="loading-spinner">Đang tra cứu "${q}"...</div>`;
    try {
      const res = await fetch(`${API_BASE}/dictionary/search?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      const data = json.success ? json.data : { words: [], characters: [] };

      let charsHtml = data.characters.map((c) => `
        <div class="related-vocab-card" style="cursor:pointer;" onclick="window.App.goToSearchResult('character','${c.char}')">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-family: var(--font-chinese); font-size: 22px; font-weight: 800; color: var(--coral-primary);">${c.char}</span>
          </div>
          <div style="font-size: 13px; color: var(--blue-primary); font-weight: 700;">${c.pinyin || ''}</div>
          ${c.hanviet ? `<div style="font-size: 11px; color: #BE123C; font-weight: 700;">Hán-Việt: ${c.hanviet.toUpperCase()}</div>` : ''}
          <div style="font-size: 12px; color: #1E293B; font-weight: 600; margin-top: 2px;">${App.mean(c)}</div>
        </div>
      `).join('');

      let wordsHtml = data.words.map((w) => `
        <div class="related-vocab-card" style="cursor:pointer;" onclick="window.App.goToSearchResult('word','${w.hanzi}')">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-family: var(--font-chinese); font-size: 22px; font-weight: 800; color: var(--coral-primary);">${w.hanzi}</span>
          </div>
          <div style="font-size: 13px; color: var(--blue-primary); font-weight: 700;">${w.pinyin || ''}</div>
          ${w.hanviet ? `<div style="font-size: 11px; color: #BE123C; font-weight: 700;">Hán-Việt: ${w.hanviet.toUpperCase()}</div>` : ''}
          <div style="font-size: 12px; color: #1E293B; font-weight: 600; margin-top: 2px;">${App.mean(w)}</div>
        </div>
      `).join('');

      container.innerHTML = `
        <div class="page-banner">
          <div class="banner-inner">
            <div class="banner-content">
              <h1 class="banner-title" style="font-size: 24px; font-weight: 900; color: #1E293B;">Kết quả tra cứu: "${q}"</h1>
              <p class="banner-subtitle" style="font-size: 13px; color: #64748B;">${data.characters.length} Hán tự · ${data.words.length} từ vựng</p>
            </div>
          </div>
        </div>

        <h3 style="font-size: 15px; font-weight: 800; color: #1E293B; margin: 16px 0 10px;">🈷️ Hán tự (${data.characters.length})</h3>
        <div class="related-vocab-grid" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap:12px; margin-bottom: 20px;">
          ${charsHtml || '<div class="app-card mascot-empty"><img src="/assets/mascot/thinking.png" alt="" style="height:80px;width:auto;"><span>Không có kết quả.</span></div>'}
        </div>

        <h3 style="font-size: 15px; font-weight: 800; color: #1E293B; margin: 16px 0 10px;">🔤 Từ vựng (${data.words.length})</h3>
        <div class="related-vocab-grid" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap:12px;">
          ${wordsHtml || '<div class="app-card mascot-empty"><img src="/assets/mascot/thinking.png" alt="" style="height:80px;width:auto;"><span>Không có kết quả.</span></div>'}
        </div>
      `;
    } catch (e) {
      container.innerHTML = `<div class="app-card">Lỗi tra cứu: ${e.message}</div>`;
    }
  },

  async checkAuth() {
    try {
      const res = await fetch(`${API_BASE}/auth/me`);
      if (!res.ok) return false;
      const json = await res.json();
      if (json.success && json.data) {
        this.user.name = json.data.name || json.data.username;
        this.user.username = json.data.username;
        this.user.role = json.data.role;
        this.applyLang(json.data.displayLang);
        this.updateUserChip();
        return true;
      }
      return false;
    } catch (e) {
      console.warn('Auth check failed', e);
      return false;
    }
  },

  updateUserChip() {
    const nameEl = document.getElementById('topbar-user-name');
    if (nameEl) nameEl.textContent = this.user.name;
    // The Admin menu is only for administrators (the server checks the role as well).
    const isAdmin = String(this.user.role || '').toUpperCase() === 'ADMIN';
    document.querySelectorAll('.nav-item-admin').forEach((el) => { el.style.display = isAdmin ? '' : 'none'; });
  },

  // ---- Reminders (bell): built from the learner's real progress, nothing hard-coded ----
  reminders() {
    const p = this.progress;
    const items = [];
    if (!p) return items;
    if (p.nextLesson) items.push({ icon: '📖', text: 'Continue your next lesson 继续下一课', sub: `Lesson ${p.nextLesson.lessonNo} · ${p.nextLesson.titleZh || ''}`, href: `#/lesson/${p.nextLesson.id}` });
    if (!p.streak) items.push({ icon: '🔥', text: 'Study today to start a streak 今天学习，开始连续打卡', sub: '', href: '#/curriculum' });
    if (p.accuracyPercent == null) items.push({ icon: '🎯', text: 'Try a practice set 试试练习', sub: '', href: '#/practice', soft: true });
    items.push({ icon: '🎮', text: 'Play a lesson game 玩一个课堂游戏', sub: '', href: '#/game', soft: true });
    return items;
  },

  renderReminderBadge() {
    const b = document.getElementById('bell-badge');
    if (!b) return;
    const n = this.reminders().filter((r) => !r.soft).length; // suggestions (soft) do not count as alerts
    b.hidden = n === 0;
    b.textContent = String(n);
  },

  toggleReminders(e) {
    if (e) e.stopPropagation();
    const old = document.getElementById('reminders-panel');
    const btn = document.getElementById('bell-btn');
    if (old) { old.remove(); if (btn) btn.setAttribute('aria-expanded', 'false'); return; }
    const items = this.reminders();
    const panel = document.createElement('div');
    panel.id = 'reminders-panel';
    panel.setAttribute('role', 'menu');
    panel.style.cssText = 'position:fixed;top:64px;right:16px;z-index:9500;width:min(340px,calc(100vw - 24px));background:#fff;border:1px solid #E2E8F0;border-radius:16px;box-shadow:0 12px 32px rgba(15,23,42,.18);padding:8px;';
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    panel.innerHTML = `<div style="padding:8px 10px;font-weight:800;color:#1E293B;">Reminders 提醒</div>` + (items.length
      ? items.map((i) => `<a role="menuitem" href="${i.href}" style="display:flex;gap:10px;align-items:center;padding:10px;border-radius:12px;text-decoration:none;color:#1E293B;"><span style="font-size:20px;">${i.icon}</span><span style="font-size:13.5px;"><b>${esc(i.text)}</b>${i.sub ? `<br><span style="color:#64748B;">${esc(i.sub)}</span>` : ''}</span></a>`).join('')
      : '<div style="padding:12px;color:#64748B;font-size:13px;">You are all caught up! 暂无提醒</div>');
    document.body.appendChild(panel);
    if (btn) btn.setAttribute('aria-expanded', 'true');
    const close = (ev) => {
      if (ev && ev.type === 'keydown' && ev.key !== 'Escape') return;
      if (ev && ev.type === 'click' && panel.contains(ev.target) && ev.target.closest('a') == null) return;
      panel.remove(); if (btn) btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('click', close); document.removeEventListener('keydown', close);
    };
    setTimeout(() => { document.addEventListener('click', close); document.addEventListener('keydown', close); }, 0);
  },

  async logout() {
    try {
      await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    } catch (e) {
      console.warn('Logout request failed', e);
    } finally {
      window.location.href = '/login.html';
    }
  },

  async fetchUserPreferences() {
    try {
      const res = await fetch(`${API_BASE}/user/preference`);
      const json = await res.json();
      if (json.success && json.data) {
        this.learningMode = this.englishModeEnabled ? (json.data.learningMode || 'MODE_A') : 'MODE_A';
      }
    } catch (e) {
      console.warn('Could not fetch preferences, using default MODE_A', e);
    }
  },

  // The learner picks their own Learning Language ('VI' = Chinese–Vietnamese, 'EN' = Chinese–English). Saved on the account, then the page reloads
  // once so the interface and every API answer come back in that language.
  async setDisplayLang(code) {
    const msg = document.getElementById('set-lang-msg');
    const say = (t, bad) => { if (msg) { msg.textContent = t; msg.style.color = bad ? '#B91C1C' : '#15803D'; } };
    const radios = document.querySelectorAll('input[name="display_lang_radio"]'); radios.forEach((r) => { r.disabled = true; });
    try {
      const res = await fetch(`${API_BASE}/auth/language`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ displayLang: code }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not save');
      say(code === 'VI' ? 'Đã lưu: Trung – Việt. Đang tải lại… ✓' : 'Saved: Chinese – English. Reloading… ✓');
      try { sessionStorage.removeItem('hnx_lang_reload'); } catch (e) { /* ignore */ }
      this.applyLang(json.data.displayLang); // reloads the page when the interface language changes
      if (this.lang === code && (window.I18N_LANG || 'EN') === code) this.renderSettings(document.getElementById('main-content'));
    } catch (e) {
      say(`${e.message} ✗`, true);
      radios.forEach((r) => { r.disabled = false; r.checked = r.value === this.lang; });
    }
  },

  async setLearningMode(mode) {
    if (!this.englishModeEnabled) mode = 'MODE_A';
    this.learningMode = mode;
    this.updateLearningModeUI();
    try {
      await fetch(`${API_BASE}/user/preference`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ learningMode: mode })
      });
    } catch (e) {
      console.warn('Error saving preference', e);
    }
    const modeName = mode === 'MODE_A' ? 'Chỉ Hán tự (Pure Hanzi)' : 'Trung – Anh (Đủ Hán tự - Pinyin - Nghĩa - Tiếng Anh)';
    this.showToast(`Đã chuyển sang chế độ: ${modeName}`);
    this.handleRoute(); // Re-render current page with new display rules
  },

  updateLearningModeUI() {
    const btnA = document.getElementById('btn-mode-a');
    const btnB = document.getElementById('btn-mode-b');
    if (btnA && btnB) {
      if (this.learningMode === 'MODE_A') {
        btnA.classList.add('active');
        btnB.classList.remove('active');
        document.body.classList.add('mode-a-active');
        document.body.classList.remove('mode-b-active');
      } else {
        btnB.classList.add('active');
        btnA.classList.remove('active');
        document.body.classList.add('mode-b-active');
        document.body.classList.remove('mode-a-active');
      }
    }
  },

  async fetchCurriculum() {
    try {
      const res = await fetch(`${API_BASE}/curriculum`);
      const json = await res.json();
      if (json.success) {
        // Giáo trình chuẩn đang ẩn (đặt standardCurriculumEnabled = true để bật lại).
        this.curriculum = this.standardCurriculumEnabled
          ? json.data
          : json.data.filter(lvl => (lvl.curriculum || 'STANDARD') === 'HSK3');
      }
    } catch (e) {
      console.error('Error loading curriculum', e);
    }
  },

  // Client Routing
  // ============================================================
  // MERGED SECTION: Vocabulary 词汇 + Characters 汉字 + Progress 进度
  // One nav item (Vocabulary) with a tab bar above the content.
  // ============================================================
  studyTabs: [
    { key: 'vocabulary', href: '#/vocabulary', label: 'Từ vựng' },
    { key: 'hanzi', href: '#/hanzi', label: 'Hán tự' },
    { key: 'progress', href: '#/progress', label: 'Tiến độ' },
  ],

  studyTabFor(hash) {
    if (hash === '#/vocabulary') return 'vocabulary';
    if (hash === '#/hanzi' || hash.startsWith('#/hanzi/')) return 'hanzi';
    if (hash === '#/progress' || hash === '#/explore') return 'progress';
    return null;
  },

  renderStudyTabs(active) {
    const bar = document.getElementById('study-tabs');
    if (!bar) return;
    if (!active) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    bar.style.cssText = 'display:flex;gap:8px;padding:12px 24px 0;flex-wrap:wrap;';
    bar.innerHTML = this.studyTabs.map((t) => {
      const on = t.key === active;
      return `<a href="${t.href}" role="tab" aria-selected="${on}" style="padding:8px 16px;border-radius:999px;font-weight:700;font-size:14px;text-decoration:none;` +
        (on ? 'background:#F26B5B;color:#fff;' : 'background:#F1F5F9;color:#475569;') + `">${t.label}</a>`;
    }).join('');
  },

  PAGE_TITLES: [
    ['#/lesson/', 'Lesson 课程'], ['#/curriculum', 'Learn 学习'], ['#/learn', 'Learn 学习'], ['#/practice', 'Practice 练习'], ['#/exam', 'Mock Exam 模拟考试'],
    ['#/vocabulary', 'Vocabulary 词汇'], ['#/hanzi', 'Characters 汉字'], ['#/radicals', 'Radicals 部首'], ['#/progress', 'Progress 进度'],
    ['#/explore', 'Progress 进度'], ['#/dictionary', 'Dictionary 词典'], ['#/game', 'Game 游戏'], ['#/path', 'Path 学习路径'], ['#/settings', 'Settings 设置'],
    ['#/admin', 'Admin 管理'], ['#/search', 'Search 搜索'], ['#/pinyin', 'Pinyin 拼音'],
  ],

  handleRoute() {
    const hash = window.location.hash || '#/';
    const content = document.getElementById('main-content');
    const hit = this.PAGE_TITLES.find(([prefix]) => hash.startsWith(prefix));
    document.title = `${hit ? hit[1] : 'Home 首页'} — HanziiNextGen`;
    
    // Update active nav item
    const studyTab = this.studyTabFor(hash);
    this.renderStudyTabs(studyTab);
    document.querySelectorAll('.nav-item').forEach(el => {
      const route = el.getAttribute('href');
      if (studyTab) {
        // Vocabulary + Characters + Progress are one merged section.
        el.classList.toggle('active', el.getAttribute('data-route') === 'vocabulary');
      } else if (hash.startsWith(route) && route !== '#/' || (hash === '#/' && route === '#/')) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });

    if (hash === '#/' || hash === '') {
      this.renderHome(content);
    } else if (hash === '#/curriculum' || hash === '#/learn' || hash.startsWith('#/curriculum/')) {
      this.fetchProgress().finally(() => this.renderCurriculum(content));
    } else if (hash.startsWith('#/lesson/')) {
      const [lessonId, sub, stepRaw, partArg] = hash.replace('#/lesson/', '').split('?')[0].split('/');
      if (this.renderLessonHub && this.isHubLesson(lessonId) && sub !== 'play') {
        this.fetchProgress().finally(() => this.renderLessonHub(content, lessonId, sub, stepRaw, partArg));
      } else {
        const step = parseInt(stepRaw, 10) || 1;
        const p = this.renderLessonPlayer(content, lessonId);
        if (step > 1 && p && p.then) p.then(() => { this.setLessonStep(step); if (step === 2 && partArg && this.wbJump) setTimeout(() => this.wbJump(partArg), 120); });
      }
    } else if (hash === '#/pinyin') {
      this.renderPinyin(content);
    } else if (hash === '#/vocabulary') {
      this.renderVocabulary(content);
    } else if (hash === '#/hanzi') {
      this.renderHanzi(content);
    } else if (hash.startsWith('#/hanzi/')) {
      const char = decodeURIComponent(hash.replace('#/hanzi/', ''));
      this.renderHanzi(content, char);
    } else if (hash === '#/radicals' && this.renderRadicalLearn) {
      this.renderRadicalLearn(content, null);
    } else if (hash.startsWith('#/radicals/book') && this.renderRadicalLearn) {
      this.renderRadicalLearn(content, parseInt(hash.replace('#/radicals/book/', ''), 10) || null);
    } else if (hash === '#/radicals' || hash === '#/radicals/all') {
      this.renderRadicals(content);
    } else if (hash.startsWith('#/radicals/')) {
      const radicalNumber = parseInt(hash.replace('#/radicals/', ''), 10);
      this.renderRadicalCharacters(content, radicalNumber);
    } else if (hash === '#/path' && this.renderPath) {
      this.renderPath(content);
    } else if (hash === '#/game' || hash.startsWith('#/game/')) {
      this.renderGame(content);
    } else if (hash === '#/dictionary') {
      this.renderDictionary(content);
    } else if (hash === '#/search') {
      this.renderSearchResults(content);
    } else if (hash === '#/grammar' || hash === '#/conversation') {
      // HIDDEN_ROUTES: Ngữ pháp & Hội thoại tạm ẩn — quay về Trang chủ.
      // Bật lại: khôi phục renderGrammar/renderConversation + xóa rule ẩn trong app.css.
      window.location.hash = '#/';
    } else if (hash === '#/practice') {
      this.renderPractice(content);
    } else if (hash === '#/exam') {
      // HSK mock exam is its own main feature: it reuses the Practice shell, opened straight on the exam screen.
      this.practiceDeepLink = { tab: 'exam' };
      this.renderPractice(content);
    } else if (hash === '#/progress' || hash === '#/explore') {
      this.renderProgress(content);
    } else if (hash === '#/settings') {
      this.renderSettings(content);
    } else if (hash === '#/admin') {
      this.renderAdmin(content);
    } else {
      this.renderHome(content);
    }
    window.scrollTo(0, 0);
  },

  // Audio Player with Web Speech API Synthesis
  // Primary: server-side TTS proxy (/tts) — real rendered audio, works
  // regardless of the user's OS/browser voice list. Falls back to
  // window.speechSynthesis only if the server call fails (e.g. offline).
  // Sources tried in order: our own /tts proxy, then Baidu's TTS directly
  // from the browser (the Node server can be blocked from reaching Baidu by a
  // firewall while the browser can), then the OS speechSynthesis voice.
  // Loudness normaliser for the pre-rendered clips: every clip was rendered on its own, so their levels differ.
  // The <audio> element is routed through a gain (set from the clip's measured RMS) and a soft compressor, so all clips
  // come out at about the same level. (audio.volume is ignored on iOS, hence WebAudio.) Any failure -> plain playback.
  _ttsGraph() {
    if (this._tg !== undefined) return this._tg;
    this._tg = null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      const ctx = new AC(); const gain = ctx.createGain(); const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
      gain.connect(comp); comp.connect(ctx.destination);
      this._tg = { ctx, gain, attached: null };
      const wake = () => { if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
      ['pointerdown', 'touchend', 'keydown'].forEach((ev) => document.addEventListener(ev, wake, { passive: true }));
    } catch (e) { this._tg = null; }
    return this._tg;
  },
  async _ttsLevel(blob) {
    const g = this._ttsGraph(); if (!g) return null;
    try {
      const buf = await g.ctx.decodeAudioData(await blob.arrayBuffer());
      const ch = buf.getChannelData(0); let sum = 0; let n = 0; let peak = 0;
      for (let i = 0; i < ch.length; i += 2) { const v = Math.abs(ch[i]); if (v > peak) peak = v; if (v > 0.01) { sum += v * v; n++; } }
      if (!n || !peak) return null;
      const rms = Math.sqrt(sum / n);
      return Math.max(0.35, Math.min(4, Math.min(0.2 / rms, 0.95 / peak * 1.6)));
    } catch (e) { return null; }
  },
  async _ttsRoute(audioEl, blob) {
    const g = this._ttsGraph(); if (!g) return;
    try {
      if (g.ctx.state !== 'running') await Promise.race([g.ctx.resume(), new Promise((r) => setTimeout(r, 400))]);
      if (g.ctx.state !== 'running' && g.attached !== audioEl) return; // never attach to a suspended context: it would mute the clip
      if (g.attached !== audioEl) { g.ctx.createMediaElementSource(audioEl).connect(g.gain); g.attached = audioEl; }
      const lv = await this._ttsLevel(blob);
      g.gain.gain.value = lv || 1;
    } catch (e) { /* plain playback */ }
  },

  playAudio(text, lang = 'zh-CN', rate = 0.9) {
    if (!text) return;
    // A bare toned-pinyin syllable (e.g. "pái") sent to TTS is read as Latin
    // letters, losing the tone. Swap it for a real hanzi with that exact
    // reading (public/js/pinyin-tone-hanzi.js). Syllable+tone combos that no
    // hanzi has (e.g. "pǎi") can't be voiced, so say so instead of faking it.
    if (/^[a-zü]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][a-zü]*$/i.test(text) && window.PINYIN_TONE_HANZI) {
      const hz = window.PINYIN_TONE_HANZI[text.toLowerCase()];
      if (!hz) {
        this.showToast(`ℹ️ "${text}" là tổ hợp âm–thanh không có chữ Hán thực tế nên không có âm thanh chuẩn`);
        return;
      }
      text = hz;
    }
    if (!this._ttsAudioEl) {
      this._ttsAudioEl = new Audio();
      this._ttsAudioEl.referrerPolicy = 'no-referrer';
    }
    const audioEl = this._ttsAudioEl;
    // Static site (GitHub Pages): there is no /tts endpoint, so play the pre-rendered clip public/tts-static/<sha1("zh\n"+text)>.mp3
    // (tools/gen-tts-static.js); if there is none, go straight to the browser's own voice (no slow round trips to Baidu).
    if (window.HNX_CONFIG && window.HNX_CONFIG.supabaseUrl && window.crypto && crypto.subtle) {
      const tk = (this._ttsToken = (this._ttsToken || 0) + 1);
      audioEl.pause();
      const enc = new TextEncoder().encode(`${lang.toLowerCase().startsWith('en') ? 'en' : 'zh'}\n${text}`);
      crypto.subtle.digest('SHA-1', enc)
        .then((h) => fetch(`/tts-static/${Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('')}.mp3`))
        .then((r) => { if (!r.ok) throw new Error('no clip'); return r.blob(); })
        .then((blob) => {
          if (tk !== this._ttsToken) return;
          if (audioEl._blobUrl) URL.revokeObjectURL(audioEl._blobUrl);
          audioEl._blobUrl = URL.createObjectURL(blob);
          audioEl.onplaying = null; audioEl.onerror = null;
          audioEl.src = audioEl._blobUrl; audioEl.playbackRate = rate / 0.9;
          return this._ttsRoute(audioEl, blob).then(() => (tk === this._ttsToken ? audioEl.play() : undefined));
        })
        .catch((err) => { if (tk === this._ttsToken && !(err && err.name === 'AbortError')) this._playAudioFallback(text, lang, rate); });
      return;
    }
    // Each call gets a token so errors from a *previous* request (interrupted
    // by this one, or by a quick second click) can't trigger a fallback or the
    // "không phát được" toast while the new audio is actually playing.
    const token = (this._ttsToken = (this._ttsToken || 0) + 1);
    const baiduLan = lang.toLowerCase().startsWith('en') ? 'en' : 'zh';
    const sources = [
      `/tts?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(lang)}`,
      `https://fanyi.baidu.com/gettts?lan=${baiduLan}&text=${encodeURIComponent(text.slice(0, 200))}&spd=3&source=web`,
    ];
    let idx = -1;
    let started = false;
    const next = (failedIdx) => {
      // play() rejection and the element's error event can both report the
      // same failed source — only advance once per source.
      if (token !== this._ttsToken || started || failedIdx !== idx) return;
      idx++;
      if (idx >= sources.length) {
        this._playAudioFallback(text, lang, rate);
        return;
      }
      audioEl.src = sources[idx];
      audioEl.playbackRate = rate / 0.9; // keep relative speed intent (0.75x/1.0x buttons etc.)
      const cur = idx;
      audioEl.play().catch((err) => {
        if (err && err.name === 'AbortError') return; // superseded by a newer play/load
        next(cur);
      });
    };
    audioEl.pause();
    audioEl.onplaying = () => { started = true; };
    audioEl.onerror = () => next(idx);
    next(-1);
  },

  _playAudioFallback(text, lang, rate) {
    if (!('speechSynthesis' in window)) {
      this.showToast('Trình duyệt chưa hỗ trợ phát âm tự động và máy chủ phát âm cũng không phản hồi');
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    u.volume = 1;
    const voices = window.speechSynthesis.getVoices();
    const hasMatchingVoice = voices.some((v) => v.lang && v.lang.toLowerCase().startsWith(lang.toLowerCase().split('-')[0]));
    if (voices.length > 0 && !hasMatchingVoice) {
      this.showToast(`⚠️ Không phát được âm thanh (cả máy chủ lẫn giọng đọc máy "${lang}" đều không khả dụng)`);
      return;
    }
    u.onerror = () => this.showToast('⚠️ Không phát được âm thanh — thử lại sau');
    window.speechSynthesis.speak(u);
  },

  showToast(msg) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span><img src="/assets/mascot/like.png" alt="" style="height:26px;width:auto;vertical-align:middle;"></span> <span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  },

  // Generic check/reset for Workbook-style fill-in-the-blank exercises
  // (Luyện nghe, and any other section reusing `.wb-answer-input`).
  // Check ONE answer box (the ✓ button under it, or Enter inside the box).
  // Wrong answers stay editable so the learner can retry; the correct answer
  // is only revealed by the whole-section "Kiểm tra đáp án" button.
  checkWorkbookItem(el) {
    const cell = el.closest('div');
    const input = cell && cell.querySelector('.wb-answer-input');
    if (!input) return;
    const feedback = cell.querySelector('.wb-answer-feedback');
    const expected = (input.dataset.answer || '').trim().toLowerCase();
    const given = (input.value || '').trim().toLowerCase();
    if (!given) {
      if (feedback) feedback.innerHTML = `<span style="color:#B45309;">Nhập đáp án</span>`;
      input.focus();
      return;
    }
    const ok = given === expected;
    input.style.borderColor = ok ? '#10B981' : '#EF4444';
    input.style.background = ok ? '#ECFDF5' : '#FEF2F2';
    if (feedback) feedback.innerHTML = ok
      ? `<span style="color:#059669;">✓ Đúng</span>`
      : `<span style="color:#DC2626;">✗ Sai — thử lại</span>`;
  },

  checkWorkbookExercise(partId) {
    const container = document.getElementById(partId);
    if (!container) return;
    const inputs = container.querySelectorAll('.wb-answer-input');
    let correct = 0;
    inputs.forEach((input) => {
      const expected = (input.dataset.answer || '').trim().toLowerCase();
      const given = (input.value || '').trim().toLowerCase();
      const feedback = input.parentElement.querySelector('.wb-answer-feedback');
      input.disabled = true;
      if (given && given === expected) {
        correct++;
        input.style.borderColor = '#10B981';
        input.style.background = '#ECFDF5';
        if (feedback) feedback.innerHTML = `<span style="color:#059669;">✓ Đúng</span>`;
      } else {
        input.style.borderColor = '#EF4444';
        input.style.background = '#FEF2F2';
        if (feedback) feedback.innerHTML = `<span style="color:#DC2626;">✗ Đáp án: ${input.dataset.answerDetail || input.dataset.answer}</span>`;
      }
    });
    this.showToast(`Kết quả: ${correct}/${inputs.length} câu đúng`);
  },

  resetWorkbookExercise(partId) {
    const container = document.getElementById(partId);
    if (!container) return;
    container.querySelectorAll('.wb-answer-input').forEach((input) => {
      input.disabled = false;
      input.value = '';
      input.style.borderColor = '#CBD5E1';
      input.style.background = '#FFFFFF';
    });
    container.querySelectorAll('.wb-answer-feedback').forEach((el) => (el.innerHTML = ''));
  },

  // ============================================================
  // 1. HOME DASHBOARD (Trang chủ.png)
  // ============================================================
  // ---- Real progress (GET /api/progress, derived from the user's DB rows) ----
  progress: null,

  // Level n is reached at 500·n(n+1)/2 XP: Lv.1 = 500, Lv.2 = 1,500, Lv.3 = 3,000, Lv.4 = 5,000 … (mirror of lib/level.js)
  levelFromXp(xpIn) {
    const need = (n) => (500 * n * (n + 1)) / 2;
    const xp = Math.max(0, Math.floor(Number(xpIn) || 0));
    let n = Math.floor((Math.sqrt(1 + (8 * xp) / 500) - 1) / 2);
    while (need(n + 1) <= xp) n++;
    while (n > 0 && need(n) > xp) n--;
    return { xp, level: n, xpInLevel: xp - need(n), xpPerLevel: need(n + 1) - need(n), xpNext: need(n + 1), xpToNext: need(n + 1) - xp };
  },

  async fetchProgress() {
    try {
      const res = await fetch(`${API_BASE}/progress`);
      const json = await res.json();
      // Ignore a response in the wrong shape (e.g. an older server build that
      // still returns the mock payload) so the pages fall back to zeros.
      const d = json.success && json.data;
      this.progress = d && Array.isArray(d.levels) && Array.isArray(d.week) ? d : null;
      if (this.progress) Object.assign(this.progress, this.levelFromXp(this.progress.xp)); // level / next-level goal from the total XP (same rule as the server, so an older server build still shows the right numbers)
    } catch (e) {
      console.warn('Could not fetch progress', e);
    }
    this.renderTopbarStats();
  },

  renderTopbarStats() {
    const p = this.progress;
    if (!p) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const sEl = document.getElementById('topbar-streak');
    if (sEl) sEl.innerHTML = `<b>${p.streak}</b>-day streak <small class="zh">连续${p.streak}天</small>`;
    this.renderReminderBadge();
    set('topbar-level', `Lv. ${p.level}`);
    set('topbar-xp', `${p.xp} / ${p.xpNext} XP`); // total XP / XP needed for the next level
    const bar = document.getElementById('topbar-xp-bar');
    if (bar) bar.style.width = `${Math.round((p.xpInLevel / p.xpPerLevel) * 100)}%`;
  },

  // Record the lesson as completed for the current user, then refresh stats.
  async completeLesson(lessonId) {
    if (!lessonId) return;
    try {
      await fetch(`${API_BASE}/lessons/${encodeURIComponent(lessonId)}/progress`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'COMPLETED', score: 100 }),
      });
    } catch (e) {
      console.warn('Could not save lesson progress', e);
    }
    await this.fetchProgress();
  },

  renderHome(container) {
    const modeBadge = this.learningMode === 'MODE_A' ? 'Trung - Hán Việt (Ẩn Anh)' : 'Trung - Anh (Đủ Hán-Việt-Anh)';
    const pr = this.progress || { streak: 0, week: [], level: 1, completedLessons: 0, totalLessons: 0, lessonPercent: 0, wordPercent: 0, learnedWords: 0, totalWords: 0, accuracyPercent: null, attemptsTotal: 0, levels: [], nextLesson: null };
    const nl = pr.nextLesson;
    
    container.innerHTML = `
      <!-- Panoramic Hero Banner -->
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <div class="banner-title-chinese">
              <span>你好, ${this.user.name}!</span>
              <span>👋</span>
            </div>
            <p class="banner-subtitle">
              Cùng HanziiNextGen học tiếng Trung mỗi ngày, tiến gần hơn với mục tiêu tự tin giao tiếp của bạn.
            </p>
            <div class="banner-badges">
              <span class="banner-badge banner-badge-level">Lv. ${pr.level}</span>
              <span class="banner-badge banner-badge-mode" onclick="window.App.toggleQuickMode()" title="Bấm để đổi chế độ học">
                🔄 ${modeBadge}
              </span>
              <span class="banner-badge banner-badge-goal">Mục tiêu: Giao tiếp</span>
              <span class="banner-badge banner-badge-time">10 phút/ngày</span>
            </div>
          </div>
          <div class="banner-mascot-box">
            <div class="mascot-speech-bubble">Tiến bộ hơn mỗi ngày! ✨</div>
            <div class="mascot-hero-avatar"><img src="/assets/mascot/cheer.png" alt="HanziiNextGen mascot" loading="lazy"></div>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <!-- Left Main Column -->
        <div class="dashboard-left-col">
          <!-- Hero Active Lesson Card -->
          <div class="hero-lesson-card">
            <div class="hero-lesson-info">
              <div class="hero-lesson-tag">
                <span>${nl ? '▶ Bài học tiếp theo' : '🎉 Hoàn thành lộ trình'}</span>
                ${nl ? `<span>• ${nl.unitTitle || ''}</span>` : ''}
              </div>
              <h2 class="hero-lesson-title">${nl ? `Bài ${nl.lessonNo}: ${nl.titleZh}` : 'Bạn đã học xong toàn bộ bài học!'}</h2>
              ${nl ? `<div class="hero-lesson-vi">${nl.titleVi || ''}</div>` : ''}
              <a href="${nl ? `#/lesson/${nl.id}` : '#/curriculum'}" class="btn-primary-cta">
                <span>${pr.completedLessons ? 'Tiếp tục học' : 'Bắt đầu học'}</span>
                <span>→</span>
              </a>
            </div>
            <div class="hero-lesson-illustration">
              <div class="hero-illustration-bubble">你叫什么名字？</div>
              <div class="hero-illustration-mascot"><img src="/assets/mascot/hello.png" alt="" style="height:150px;width:auto;vertical-align:middle;"></div>
            </div>
          </div>

          <!-- Quick Access Cards -->
          <div class="quick-actions-row">
            <a href="#/conversation" class="quick-action-card">
              <div class="quick-action-icon icon-bg-blue">🎧</div>
              <div class="quick-action-meta">
                <h4>Luyện nghe</h4>
                <p>Nghe và hiểu</p>
              </div>
            </a>
            <a href="#/conversation" class="quick-action-card">
              <div class="quick-action-icon icon-bg-green">🎙️</div>
              <div class="quick-action-meta">
                <h4>Luyện nói</h4>
                <p>Phát âm chuẩn</p>
              </div>
            </a>
            <a href="#/practice" class="quick-action-card">
              <div class="quick-action-icon icon-bg-pink">🧠</div>
              <div class="quick-action-meta">
                <h4>Luyện tập trắc nghiệm</h4>
                <p>Củng cố kiến thức</p>
              </div>
            </a>
            <a href="#/vocabulary" class="quick-action-card">
              <div class="quick-action-icon icon-bg-amber">📘</div>
              <div class="quick-action-meta">
                <h4>Từ vựng của tôi</h4>
                <p>${pr.learnedWords} từ đã học</p>
              </div>
            </a>
          </div>

          <!-- Learning Roadmap Track -->
          <div class="app-card" style="margin-bottom: 24px;">
            <div class="card-header-row">
              <h3 class="card-title">📖 Lộ trình học của bạn</h3>
              <a href="#/curriculum" class="card-link-action">Xem toàn bộ lộ trình →</a>
            </div>
            <div class="roadmap-track-container">
              ${pr.levels.map((lv, i) => {
                const isDone = lv.total > 0 && lv.completed === lv.total;
                const isActive = !isDone && (lv.completed > 0 || (nl && nl.levelCode === lv.code));
                return `
              <div class="roadmap-step ${isDone ? 'completed' : isActive ? 'active' : ''}" onclick="window.location.hash='#/curriculum'">
                <div class="roadmap-step-circle">${isDone ? '✓' : isActive ? '📖' : (i + 1)}</div>
                <div class="roadmap-step-title">${/^HSK3_(\d)$/.test(lv.code) ? `HSK ${lv.code.slice(-1)}` : lv.code === 'FOUNDATION' ? 'Foundation 基础' : lv.code.replace('_', ' ')}</div>
                <div class="roadmap-step-desc">${lv.completed}/${lv.total} bài</div>
              </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Right Sidebar Widgets -->
        <div class="dashboard-right-col">
          <!-- Streak Widget -->
          <div class="streak-card-widget">
            <div class="streak-header">
              <div>
                <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase;">Chuỗi ngày học</div>
                <div class="streak-number-hero">${pr.streak} ngày</div>
              </div>
              <div class="streak-big-flame">🔥</div>
            </div>
            <div class="streak-days-row">
              ${pr.week.map(d => `<div class="streak-day-item"><div class="streak-check-circle ${d.active ? 'checked' : ''}">${d.active ? '✓' : (d.isToday ? '...' : '')}</div><span class="streak-day-label">${d.label}</span></div>`).join('')}
            </div>
          </div>

          <!-- Progress Overview Card -->
          <div class="progress-ring-card">
            <div class="card-header-row" style="margin-bottom: 8px;">
              <h3 class="card-title">📊 Tiến độ tổng quan</h3>
              <a href="#/progress" class="card-link-action">Chi tiết →</a>
            </div>
            <div class="progress-overview-box">
              <div class="progress-circle-wrapper">
                <div class="progress-circle-inner">
                  <div class="progress-circle-percent">${pr.lessonPercent}%</div>
                  <div class="progress-circle-icon">🌱</div>
                </div>
              </div>
              <div class="progress-metrics-list">
                <div class="progress-metric-row">
                  <span class="metric-name">Bài học (${pr.completedLessons}/${pr.totalLessons})</span>
                  <div class="metric-bar-bg"><div class="metric-bar-fill" style="width: ${pr.lessonPercent}%; background: #10B981;"></div></div>
                  <span class="metric-percent">${pr.lessonPercent}%</span>
                </div>
                <div class="progress-metric-row">
                  <span class="metric-name">Từ vựng (${pr.learnedWords}/${pr.totalWords})</span>
                  <div class="metric-bar-bg"><div class="metric-bar-fill" style="width: ${pr.wordPercent}%; background: #3B82F6;"></div></div>
                  <span class="metric-percent">${pr.wordPercent}%</span>
                </div>
                <div class="progress-metric-row">
                  <span class="metric-name">Luyện tập (${pr.attemptsTotal} câu)</span>
                  <div class="metric-bar-bg"><div class="metric-bar-fill" style="width: ${pr.accuracyPercent || 0}%; background: #8B5CF6;"></div></div>
                  <span class="metric-percent">${pr.accuracyPercent == null ? '—' : pr.accuracyPercent + '%'}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Daily Plan -->
          <div class="app-card" style="margin-bottom: 20px;">
            <div class="card-header-row">
              <h3 class="card-title">🗓️ Kế hoạch hôm nay</h3>
            </div>
            <div style="display: flex; flex-direction: column; gap: 10px;">
              <a href="#/curriculum" style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #FFF1F1; border-radius: 10px; color: #1E293B;">
                <span style="font-size: 12.5px; font-weight: 600;">${nl ? `▶ Học bài mới: Bài ${nl.lessonNo} ${nl.titleZh}` : '🎉 Bạn đã học xong tất cả bài'}</span>
                <span style="font-size: 11px; color: var(--text-muted);">~10 phút</span>
              </a>
              <a href="#/practice" style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #FFFBEB; border-radius: 10px; color: #1E293B;">
                <span style="font-size: 12.5px; font-weight: 600;">🔁 Luyện tập trắc nghiệm</span>
                <span style="font-size: 11px; color: var(--text-muted);">~5 phút</span>
              </a>
              <a href="#/conversation" style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #EFF6FF; border-radius: 10px; color: #1E293B;">
                <span style="font-size: 12.5px; font-weight: 600;">🎧 Luyện nghe 5 câu</span>
                <span style="font-size: 11px; color: var(--text-muted);">~5 phút</span>
              </a>
            </div>
          </div>

          <!-- Panda Motivational Quote -->
          <div class="panda-quote-box">
            <div class="panda-quote-mascot"><img src="/assets/mascot/idea.png" alt="" style="height:64px;width:auto;vertical-align:middle;"></div>
            <div class="panda-quote-text">
              “Mỗi ngày một chút, bạn sẽ tiến bộ hơn bạn nghĩ!”
            </div>
          </div>
        </div>
      </div>
    `;
  },

  toggleQuickMode() {
    if (!this.englishModeEnabled) return;
    this.setLearningMode(this.learningMode === 'MODE_A' ? 'MODE_B' : 'MODE_A');
  },

  // ============================================================
  // 2. CURRICULUM & LESSON PLAYER (Học.png)
  // ============================================================
  // Which curriculum/edition tab is active on the roadmap screen: "STANDARD"
  // = the original HSK Standard Course (already fully built out), "HSK3" =
  // the newer HSK Standard Course 3.0 books (added as a parallel edition,
  // never merged into the same list). Defaults to STANDARD so existing users
  // land on the content they already know.
  standardCurriculumEnabled: false, // giáo trình chuẩn tạm ẩn; true = hiện lại tab + nội dung
  activeCurriculumTab: 'HSK3',

  setCurriculumTab(tab) {
    this.activeCurriculumTab = tab;
    this.renderCurriculum(document.getElementById('main-content'));
  },

  renderCurriculum(container) {
    if (!this.curriculum || this.curriculum.length === 0) {
      container.innerHTML = `<div class="loading-spinner">Đang tải giáo trình...</div>`;
      return;
    }

    const doneIds = new Set((this.progress && this.progress.completedIds) || []);
    const hasHsk3 = this.standardCurriculumEnabled && this.curriculum.some(lvl => (lvl.curriculum || 'STANDARD') === 'HSK3');
    const visibleLevels = this.curriculum.filter(lvl => (lvl.curriculum || 'STANDARD') === this.activeCurriculumTab);

    const curriculumTabsHtml = hasHsk3 ? `
      <div style="display: flex; gap: 8px; margin-bottom: 18px;">
        <button class="subnav-tab ${this.activeCurriculumTab === 'STANDARD' ? 'active' : ''}" style="padding: 8px 16px; font-size: 13px;" onclick="window.App.setCurriculumTab('STANDARD')">📘 Giáo trình chuẩn</button>
        <button class="subnav-tab ${this.activeCurriculumTab === 'HSK3' ? 'active' : ''}" style="padding: 8px 16px; font-size: 13px;" onclick="window.App.setCurriculumTab('HSK3')">📗 HSK 3.0 (mới)</button>
      </div>
    ` : '';

    let levelsHtml = '';
    for (const lvl of visibleLevels) {
      const units = lvl.units || [];
      let unitsHtml = '';
      for (const u of units) {
        const lessons = u.lessons || [];
        let lessonsList = '';
        for (const l of lessons) {
          const isDone = doneIds.has(l.id);
          const accent = isDone ? '#10B981' : 'var(--coral-primary)';
          lessonsList += `
            <a href="#/lesson/${l.id}" class="app-card" style="display: block; text-decoration: none; margin-bottom: 10px; border-left: 4px solid ${accent}; ${isDone ? 'background: #F0FDF4;' : ''}">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                <div>
                  <div style="font-size: 11px; font-weight: 700; color: ${accent}; text-transform: uppercase;">Bài ${l.lessonNo || 1}${isDone ? ' &nbsp;<span style="background: #10B981; color: #FFFFFF; border-radius: 9999px; padding: 1px 8px; text-transform: none;">✓ Đã hoàn thành</span>' : ''}</div>
                  <h4 style="font-size: 15px; font-weight: 700; color: #1E293B; margin: 2px 0;">${l.titleZh || ''} • ${l.titleVi || l.titleEn || ''}</h4>
                  <div style="font-size: 12px; color: var(--text-muted);">${l.titlePinyin || ''}</div>
                </div>
                <div class="btn-primary-cta" style="padding: 6px 14px; font-size: 12px; white-space: nowrap;${isDone ? ' background: #10B981; box-shadow: none;' : ''}">${isDone ? '↺ Học lại' : 'Vào học →'}</div>
              </div>
            </a>
          `;
        }
        unitsHtml += `
          <div id="unit-${u.id}" style="margin-bottom: 24px; scroll-margin-top: 90px;">
            <h3 hidden style="font-size: 16px; font-weight: 800; color: #1E293B; margin-bottom: 12px; display: none; align-items: center; gap: 8px;">
              <span>📁</span> <span>${u.titleVi || u.titleZh || 'Chủ điểm'}</span>
            </h3>
            ${lessonsList}
          </div>
        `;
      }

      levelsHtml += `
        <div class="app-card" style="margin-bottom: 24px;">
          <div class="card-header-row">
            <h2 style="font-size: 18px; font-weight: 800; color: #1E293B;">🏅 ${lvl.name || lvl.nameVi || lvl.title || ''} (${lvl.code})</h2>
            <span class="banner-badge banner-badge-level">${units.length} Units</span>
          </div>
          ${unitsHtml}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <h1 class="banner-title">Lộ trình học chuẩn quốc tế</h1>
            <p class="banner-subtitle">Học từ Zero → Foundation → HSK 1 → HSK 2 → HSK 3 với phương pháp toàn diện.</p>
          </div>
          <div class="banner-mascot-box">
            <div class="mascot-speech-bubble">Chọn bài để bắt đầu! 🚀</div>
            <div class="mascot-hero-avatar"><img src="/assets/mascot/hello.png" alt="HanziiNextGen mascot" loading="lazy"></div>
          </div>
        </div>
      </div>
      ${curriculumTabsHtml}
      ${levelsHtml || `<div class="app-card" style="text-align: center; color: var(--text-muted); padding: 32px;">Chưa có bài học nào cho bộ giáo trình này.</div>`}
    `;

    // Arrived via a lesson's breadcrumb/back button: jump to that unit.
    const target = this._scrollToUnit;
    this._scrollToUnit = null;
    const el = target && document.getElementById(`unit-${target}`);
    if (el) {
      el.scrollIntoView({ block: 'start' });
      el.animate([{ background: '#FFF1F1' }, { background: 'transparent' }], { duration: 1800 });
    }
  },

  findCurriculumUnit(unitId) {
    for (const lvl of this.curriculum || []) {
      const unit = (lvl.units || []).find((u) => u.id === unitId);
      if (unit) return { level: lvl, unit };
    }
    return null;
  },

  // Back to the curriculum page, scrolled to the unit this lesson belongs to.
  goToUnit(unitId) {
    const found = this.findCurriculumUnit(unitId);
    if (found) {
      this.activeCurriculumTab = found.level.curriculum || 'STANDARD';
      this._scrollToUnit = unitId;
    }
    if (window.location.hash === '#/curriculum') this.renderCurriculum(document.getElementById('main-content'));
    else window.location.hash = '#/curriculum';
  },

  activeLessonStep: 1, // 1 to 6
  toggles: {
    pinyin: true,
    hanviet: true,
    meaningVi: false, // giao diện Anh–Trung: ẩn nghĩa tiếng Việt
    meaningEn: true
  },

  async renderLessonPlayer(container, lessonId) {
    container.innerHTML = `<div class="loading-spinner">Đang tải nội dung chi tiết bài học...</div>`;
    try {
      const res = await fetch(`${API_BASE}/lessons/${lessonId}`);
      const json = await res.json();
      if (!json.success || !json.data) {
        container.innerHTML = `<div class="app-card mascot-empty"><img src="/assets/mascot/thinking.png" alt="" style="height:90px;width:auto;"><span>Không tìm thấy bài học. <a href="#/curriculum">Quay lại</a></span></div>`;
        return;
      }
      this.activeLesson = json.data;
      this.activeLessonStep = 1;
      // Sync English toggle with Dual Learning Mode

      if (this.activeLesson.writingExercises?.stroke_order_practice) {
        this.renderStrokePracticeScreen(container);
        return;
      }
      this.renderLessonDetailScreen(container);
    } catch (e) {
      container.innerHTML = `<div class="app-card">Lỗi tải bài học: ${e.message}</div>`;
    }
  },

  setLessonStep(step) {
    this.activeLessonStep = step;
    this.renderLessonDetailScreen(document.getElementById('main-content'));
    this.scrollToLessonSection(step);
  },

  // All 6 sections render on one continuous page (not tab-switched), so
  // "jumping to a step" means scrolling to its anchor — used by the step
  // pills, the timeline list, and the Next/Prev floating-bar buttons.
  scrollToLessonSection(step) {
    requestAnimationFrame(() => {
      const id = step;
      const el = document.getElementById(`lesson-section-${id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  },

  // Textbook-style side-label chapter tab (课文/拼音/课堂用语/汉字/练习/写字),
  // replicating the vertical margin tabs seen throughout HSK-1-Textbook.pdf
  // (clearest on p.3's "拼音 Pinyin" / "汉字 Characters" column heads, and on
  // every lesson's running side margin, e.g. p.28/29 "课文 Text" / "拼音 Pinyin").
  // Generic (just takes zh/en strings), so it works for any section on any lesson.
  tbLabel(zh, en) {
    return `<div class="tb-section-label"><span class="tb-section-label-zh">${zh}</span><span class="tb-section-label-en">${en}</span></div>`;
  },

  // ---- Shadow the Tongue Twister 跟读绕口令 (textbook p.004; data in lesson.pronunciation.tongue_twister) ----
  tt: { slow: false, rec: null, recUrl: null, stream: null },

  renderTongueTwister(lesson, audioBase) {
    const tw = lesson && lesson.pronunciation && lesson.pronunciation.tongue_twister;
    if (!tw || !(tw.lines || []).length) return '';
    const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const showPy = this.toggles.pinyin;
    const isHan = (ch) => /[\u3400-\u9fff]/.test(ch);
    const linesHtml = tw.lines.map((ln) => {
      const sy = String(ln.pinyin || '').split(/\s+/).map(x => x.replace(/[.,!?，。！？]/g, '')).filter(Boolean);
      const hanCount = Array.from(ln.hanzi || '').filter(isHan).length;
      let k = 0;
      const cells = Array.from(ln.hanzi || '').map((ch) => {
        if (!isHan(ch)) return `<span class="tt-punc">${esc(ch)}</span>`;
        const py = sy.length === hanCount ? sy[k] : '';
        k += 1;
        return `<ruby class="tt-ch">${esc(ch)}${showPy ? `<rp>(</rp><rt>${esc(py)}</rt><rp>)</rp>` : ''}</ruby>`;
      }).join('');
      return `<div class="tt-line">${cells}</div>`;
    }).join('');
    const sentences = String(tw.translation_en || '').split(/(?<=[.!?])\s+/).filter(Boolean);
    const per = sentences.length === tw.lines.length * 2 ? 2 : sentences.length;
    const enLines = [];
    for (let i = 0; i < sentences.length; i += per) enLines.push(sentences.slice(i, i + per).join(' '));
    const src = audioBase && tw.audio_track ? `${audioBase}/${tw.audio_track}.mp3` : '';
    return `
      <div class="tt-card" id="tt-card" data-no-i18n>
        <div class="tt-head">
          <span class="dlg-head-icon"><img src="/assets/mascot/cheer.png" alt=""></span>
          <div class="tt-title">Shadow the Tongue Twister <span>跟读绕口令</span></div>
          <div class="dlg-head-spacer"></div>
          <button class="dlg-switch ${showPy ? 'on' : ''}" onclick="window.App.toggleDisplayOption('pinyin')"><span>Pinyin</span><i></i></button>
        </div>
        <div class="tt-body">
          ${linesHtml}
          <div class="tt-en">${enLines.map(esc).join('<br>')}</div>
        </div>
        ${this.twisterTipHtml ? this.twisterTipHtml(lesson) : ''}
        ${src ? `<audio id="tt-audio" class="tt-audio" controls preload="metadata" src="${src}"></audio>` : ''}
        <div class="tt-controls">
          <button class="vp-btn" onclick="window.App.ttPlay()">▶ Play Audio</button>
          <button class="vp-btn" id="tt-slow" onclick="window.App.ttToggleSlow()">🐢 Slower 0.8×</button>
          <button class="vp-btn" id="tt-rec" onclick="window.App.ttRecord()">🎙 Record</button>
          <button class="vp-btn" onclick="window.App.ttCompare()">📊 Compare</button>
        </div>
        <div class="tt-note">Source: Textbook p.004 · audio ${esc(tw.audio_track || '')}. Listen, then read along with the audio (shadowing), record yourself and compare.</div>
      </div>`;
  },

  ttPlay() {
    const a = document.getElementById('tt-audio');
    if (!a) return this.showToast('No audio for this tongue twister');
    a.playbackRate = this.tt.slow ? 0.8 : 1;
    if (a.paused) { a.currentTime = 0; a.play().catch(() => this.showToast('Cannot play audio')); } else a.pause();
  },
  ttToggleSlow() {
    this.tt.slow = !this.tt.slow;
    const b = document.getElementById('tt-slow');
    if (b) b.classList.toggle('primary', this.tt.slow);
    const a = document.getElementById('tt-audio');
    if (a) a.playbackRate = this.tt.slow ? 0.8 : 1;
  },
  async ttRecord() {
    const btn = document.getElementById('tt-rec');
    if (this.tt.rec && this.tt.rec.state === 'recording') { this.tt.rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) return this.showToast('Recording is not supported in this browser');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (this.tt.recUrl) URL.revokeObjectURL(this.tt.recUrl);
        this.tt.recUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
        if (btn) btn.textContent = '🎙 Record';
        this.showToast('Recorded. Press Compare to hear the original and your voice.');
      };
      this.tt.rec = rec;
      rec.start();
      if (btn) btn.textContent = '⏹ Stop';
    } catch (e) {
      this.showToast('Microphone access was blocked or unavailable');
    }
  },
  ttCompare() {
    const a = document.getElementById('tt-audio');
    if (!this.tt.recUrl) return this.showToast('Record yourself first');
    const mine = new Audio(this.tt.recUrl);
    if (!a) return mine.play();
    a.playbackRate = this.tt.slow ? 0.8 : 1;
    a.currentTime = 0;
    a.onended = () => { a.onended = null; mine.play(); };
    a.play().catch(() => mine.play());
  },

  // Nút ▶ ở đầu thẻ hội thoại: phát/dừng file ghi âm của đoạn; nếu chưa có file thì đọc bằng giọng tổng hợp.
  playDialogue(idx, fallbackText) {
    const el = document.getElementById(`dlg-audio-${idx}`);
    if (!el) return this.playAudio(fallbackText);
    document.querySelectorAll('audio[id^="dlg-audio-"]').forEach(a => { if (a !== el) a.pause(); });
    if (el.paused) el.play().catch(() => this.playAudio(fallbackText)); else el.pause();
  },

  toggleDisplayOption(key) {
    this.toggles[key] = !this.toggles[key];
    if (key === 'meaningEn') {
      this.learningMode = this.toggles[key] ? 'MODE_B' : 'MODE_A';
      this.updateLearningModeUI();
    }
    this.renderLessonDetailScreen(document.getElementById('main-content'));
  },

  activeLessonSelectedChar: null,

  selectLessonHanzi(char) {
    this.activeLessonSelectedChar = char;
    this.renderLessonDetailScreen(document.getElementById('main-content'));
  },

  handleLessonQuizChoice(btnEl, isCorrect, explanation) {
    const parent = btnEl.closest('.lesson-quiz-card') || btnEl.parentElement;
    parent.querySelectorAll('.quiz-option-card').forEach(c => c.classList.remove('correct', 'incorrect'));
    const fb = parent.querySelector('.quiz-feedback-box');
    if (isCorrect) {
      btnEl.classList.add('correct');
      if (fb) {
        fb.style.display = 'block';
        fb.innerHTML = `
          <div style="padding: 12px 16px; background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 10px; color: #065F46; font-size: 13px; font-weight: 600;">
            ✓ <b>Chính xác!</b> ${explanation || 'Bạn đã chọn đáp án hoàn toàn đúng.'}
          </div>
        `;
      }
    } else {
      btnEl.classList.add('incorrect');
      if (fb) {
        fb.style.display = 'block';
        fb.innerHTML = `
          <div style="padding: 12px 16px; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 10px; color: #991B1B; font-size: 13px; font-weight: 600;">
            ✗ <b>Chưa đúng!</b> ${explanation || 'Hãy thử lại với đáp án khác nhé.'}
          </div>
        `;
      }
    }
  },

  markLessonMastered() {
    if (!this.activeLesson || !this.activeLesson.vocabList) return;
    const count = this.activeLesson.vocabList.length;
    this.showToast(`🎉 Đã đánh dấu ${count} từ vựng bài học là đã nắm vững!`);
  },

  // In-memory cache of /api/hanzi/:char responses: undefined = not fetched
  // yet, null = fetched but not in the 616-char DB, object = full detail
  // (+ relatedWords). Populated lazily by getCharAnalysis()/fetchHanziDetail()
  // below as characters are viewed, across both the lesson-player "Hán tự &
  // Luyện viết" section and the standalone Hán tự explorer page.
  hanziDetailCache: {},

  fetchHanziDetail(char) {
    if (this.hanziDetailCache[char] !== undefined) {
      return Promise.resolve(this.hanziDetailCache[char]);
    }
    return fetch(`${API_BASE}/hanzi/${encodeURIComponent(char)}`)
      .then((res) => res.json())
      .then((json) => {
        const data = json && json.success && json.data ? json.data : null;
        this.hanziDetailCache[char] = data;
        return data;
      })
      .catch((e) => {
        console.warn(`Error fetching hanzi detail for "${char}"`, e);
        this.hanziDetailCache[char] = null;
        return null;
      });
  },

  getCharAnalysis(char, lessonVocab = []) {
    // Backed by the real 616-character dictionary (db/schema.sql `hanzi`
    // table, seeded from Nội dung app/hanzi_dict_hsk{1,2,3}.json) via
    // /api/hanzi/:char — this used to be a ~20-entry hardcoded object that
    // silently fell back to fake/generated data for every other character.
    // Rendering here is synchronous (matches this app's re-render-whole-
    // screen pattern), so this reads from a cache and kicks off a background
    // fetch + re-render the first time a character is requested.
    const cached = this.hanziDetailCache[char];
    const matchVocab = lessonVocab.find((v) => v.hanzi.includes(char));

    if (cached) {
      return {
        char: cached.char,
        pinyin: cached.pinyin || (matchVocab ? matchVocab.pinyin : ''),
        hanviet: cached.hanviet ? cached.hanviet.toUpperCase() : 'CHƯA CÓ ÂM HÁN-VIỆT',
        strokes: cached.strokeCount || '?',
        radical: cached.radical
          ? `${cached.radical.radical} (${(cached.radical.hanviet || '').toUpperCase() || cached.radical.meaningVi})`
          : 'Chưa xác định bộ thủ',
        decomposition: (App.lang !== 'VI' && window.RadicalsEn ? window.RadicalsEn.cleanDecomposition(cached.decomposition) : cached.decomposition) || 'Chưa có dữ liệu chiết tự cho chữ này.',
        meaning: App.mean(cached) || (matchVocab ? App.mean(matchVocab) : ''),
        relatedWords: cached.relatedWords || [],
      };
    }

    if (cached === null) {
      // Fetched, genuinely not in the 616-char dictionary — degrade to
      // whatever the lesson's own vocabulary list can tell us.
      return {
        char,
        pinyin: matchVocab ? matchVocab.pinyin : '',
        hanviet: matchVocab && matchVocab.hanviet ? matchVocab.hanviet.toUpperCase() : 'HÁN TỰ',
        strokes: '?',
        radical: 'Chưa có trong từ điển 616 chữ',
        decomposition: matchVocab && matchVocab.mnemonicVi ? (App.lang !== 'VI' && window.RadicalsEn ? window.RadicalsEn.cleanDecomposition(matchVocab.mnemonicVi) || matchVocab.mnemonicVi : matchVocab.mnemonicVi) : `Chưa có dữ liệu chiết tự cho chữ "${char}".`,
        meaning: matchVocab ? matchVocab.meaningVi : 'Hán tự trọng tâm trong bài học',
        relatedWords: [],
      };
    }

    // Not fetched yet: trigger the fetch, re-render once it lands (only if
    // this is still the character on screen), and return a loading stub for
    // this render pass.
    this.fetchHanziDetail(char).then(() => {
      if (this.activeLessonSelectedChar === char) {
        this.renderLessonDetailScreen(document.getElementById('main-content'));
      }
    });
    return {
      char,
      pinyin: matchVocab ? matchVocab.pinyin : '',
      hanviet: '...',
      strokes: '...',
      radical: '...',
      decomposition: 'Đang tải dữ liệu Hán tự...',
      meaning: matchVocab ? matchVocab.meaningVi : 'Đang tải...',
      relatedWords: [],
    };
  },


  // ---------------------------------------------------------------------
  // Stroke-order practice lesson (Foundation Bài 2). Driven entirely by
  // lesson.writingExercises.stroke_order_practice, so any lesson that
  // supplies that block gets this screen. Uses Hanzi Writer (CDN) for
  // animation + quiz mode, which flags a wrong stroke as the user draws.
  // ---------------------------------------------------------------------
  loadHanziWriter() {
    if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
    if (!this._hanziWriterPromise) {
      this._hanziWriterPromise = new Promise((resolve, reject) => {
        const el = document.createElement('script');
        el.src = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5/dist/hanzi-writer.min.js';
        el.onload = () => resolve(window.HanziWriter);
        el.onerror = () => { this._hanziWriterPromise = null; reject(new Error('Không tải được thư viện Hanzi Writer (cần kết nối Internet).')); };
        document.head.appendChild(el);
      });
    }
    return this._hanziWriterPromise;
  },

  renderStrokePracticeScreen(container) {
    const lesson = this.activeLesson;
    const sp = lesson.writingExercises.stroke_order_practice;
    this._strokeChars = sp.chars || {};
    this._strokeWriter = null;

    const printable = (lesson.writingPractice?.characters || []).map(c => c.hanzi);
    const chip = (ch) => this._strokeChars[ch]
      ? `<button class="stroke-chip" data-char="${ch}" onclick="window.App.selectStrokeChar('${ch}')" title="${this._strokeChars[ch].pinyin} — ${this._strokeChars[ch].meaning_vi}"
           style="font-family: var(--font-chinese); font-size: 20px; font-weight: 700; min-width: 42px; height: 42px; border-radius: 10px; border: 1.5px solid #E2E8F0; background: #FFFFFF; cursor: pointer;">${ch}</button>`
      : `<span style="font-family: var(--font-chinese); font-size: 20px; padding: 0 6px;">${ch}</span>`;
    const chips = (arr) => `<span style="display: inline-flex; flex-wrap: wrap; gap: 6px;">${(arr || []).map(chip).join('')}</span>`;
    const h = (t) => `<h3 style="margin: 22px 0 8px; font-size: 15px; font-weight: 800; color: #1E293B; border-left: 4px solid var(--coral-primary); padding-left: 10px;">${t}</h3>`;
    const printBtn = (arr, label) => `<button class="btn-canvas-action" style="font-size: 11px; padding: 4px 10px;" onclick='window.App.printStrokeChars(${JSON.stringify(arr).replace(/'/g, "&apos;")})'>🖨️ ${label}</button>`;
    const rowStyle = 'display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 0; border-bottom: 1px solid #F1F5F9;';
    const glyph = (s) => `<span style="font-family: var(--font-chinese); font-size: 24px; width: 34px; text-align: center; color: var(--coral-primary); font-weight: 800;">${s}</span>`;

    const sectionHtml = (s) => {
      let body = '';
      if (s.kind === 'concept') {
        body = (s.paragraphs || []).map(p => `<p style="font-size: 13px; color: #475569; line-height: 1.6; margin: 0 0 6px;">${p}</p>`).join('');
      } else if (s.kind === 'strokes') {
        body = (s.intro_vi ? `<p style="font-size: 12.5px; color: #475569; line-height: 1.6;">${s.intro_vi}</p>` : '') +
          s.items.map(it => `<div style="${rowStyle}">${glyph(it.symbol)}<span style="font-size: 13px; font-weight: 700; color: #1E293B; flex: 1 1 160px;">${it.name_vi}${it.name_py ? ` <span style="color: var(--blue-primary); font-weight: 600;">(${it.name_py})</span>` : ''}</span><span style="font-size: 11px; color: var(--text-muted);">Ví dụ:</span>${chips(it.examples)}</div>`).join('');
      } else if (s.kind === 'rules') {
        body = (s.intro_vi ? `<p style="font-size: 12.5px; color: #475569;">${s.intro_vi}</p>` : '') +
          s.items.map((it, i) => `<div style="${rowStyle}"><span style="font-size: 12px; font-weight: 800; color: #FFFFFF; background: var(--coral-primary); border-radius: 50%; width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center;">${i + 1}</span><span style="font-size: 13px; font-weight: 700; color: #1E293B; flex: 1 1 200px;">${it.rule_vi} <span style="font-family: var(--font-chinese); color: var(--text-muted); font-weight: 500;">(${it.rule_zh})</span>${it.note ? `<div style="font-size: 11px; color: var(--text-muted); font-weight: 500;">${it.note}</div>` : ''}</span><span style="font-size: 11px; color: var(--text-muted);">VD:</span>${chips(it.examples)}</div>`).join('');
      } else if (s.kind === 'radicals') {
        body = `<p style="font-size: 12.5px; color: #475569; line-height: 1.6;">${s.concept_vi}</p>` +
          s.families.map(f => `<div style="${rowStyle}"><span style="font-size: 13px; font-weight: 700; color: #1E293B; flex: 1 1 200px;">${f.title_vi}</span>${chips(f.examples)}</div>`).join('') +
          [s.own_char, s.partial].map(f => `<div style="${rowStyle}"><span style="font-size: 13px; font-weight: 700; color: #1E293B; flex: 1 1 200px;">${f.title_vi}</span>${chips(f.examples)}</div>`).join('') +
          `<div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 14px 0 4px;">Vị trí của bộ thủ trong kết cấu chữ Hán</div>` +
          s.positions.map(p => `<div style="${rowStyle}"><span style="font-size: 12.5px; font-weight: 700; color: #1E293B; flex: 1 1 140px;">${p.pos_vi}</span>${chips([p.hanzi])}<span style="font-size: 12px; color: #475569; flex: 2 1 220px;">${p.detail_vi}</span>${p.extra.length ? chips(p.extra) : ''}</div>`).join('');
      }
      return h(s.title_vi) + body;
    };

    container.innerHTML = `
      <div class="app-card" style="max-width: 1040px; margin: 0 auto;">
        <a href="javascript:void(0)" onclick="window.App.goToUnit('${lesson.unitId}')" style="font-size: 12.5px; color: var(--blue-primary); text-decoration: none;">← Quay lại lộ trình</a>
        <h2 style="margin: 10px 0 4px; font-size: 20px; font-weight: 800; color: #1E293B;">Bài ${lesson.lessonNo}: Luyện viết thứ tự nét Hán tự${((this.progress && this.progress.completedIds) || []).includes(lesson.id) ? ' <span style="background: #10B981; color: #FFFFFF; border-radius: 9999px; padding: 2px 10px; font-size: 11px; vertical-align: middle;">✓ Đã hoàn thành</span>' : ''}</h2>
        <div style="font-family: var(--font-chinese); font-size: 13px; color: var(--text-muted);">${lesson.titleZh} • ${lesson.titlePinyin}</div>
        <p style="font-size: 13px; color: #475569; line-height: 1.6; margin: 12px 0 8px;">${lesson.intro || ''}</p>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; align-items: center;">
          <span style="font-size: 12px; font-weight: 700; color: #475569;">In phiếu tập viết theo phần:</span>
          ${Object.entries(this.strokePartDefs()).map(([k, d]) => `<button class="btn-canvas-action" style="font-size: 11px; padding: 4px 10px;" onclick="window.App.printStrokePart('${k}')">🖨️ ${d.label} (${this.strokePartChars(k).length} chữ)</button>`).join('')}
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start;">
          <div style="flex: 1 1 380px; min-width: 300px;">${sp.sections.map(sectionHtml).join('')}</div>
          <div class="stroke-side-panel" style="flex: 0 0 auto; width: 300px; max-width: 100%; margin: 0 auto; text-align: center; position: sticky; top: 12px;">
            <div id="stroke-info" style="min-height: 40px; margin-bottom: 8px;"></div>
            <div style="width: 300px; max-width: 100%; border: 2px solid #E2E8F0; border-radius: 16px; background-color: #FFFFFF;
                        background-image: linear-gradient(#F1F5F9 1px, transparent 1px), linear-gradient(90deg, #F1F5F9 1px, transparent 1px);
                        background-size: 50% 50%; background-position: center;">
              <div id="stroke-writer-target" style="width: 100%; aspect-ratio: 1 / 1; touch-action: none;"></div>
            </div>
            <div id="stroke-status" style="font-size: 12.5px; font-weight: 700; min-height: 20px; margin: 10px 0; color: #475569;"></div>
            <div style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
              <button class="btn-canvas-action" onclick="window.App.strokeAnimate()">▶ Mô phỏng</button>
              <button class="btn-canvas-action" onclick="window.App.strokeQuiz(true)">✍️ Tự viết (có gợi ý)</button>
              <button class="btn-canvas-action" onclick="window.App.strokeQuiz(false)">🎯 Không gợi ý</button>
              <button class="btn-canvas-action" onclick="window.App.printStrokeChars([window.App._strokeCurrent])">🖨️ In chữ này</button>
              <button class="btn-canvas-action btn-canvas-primary" onclick="window.App.finishStrokeLesson()">✅ Hoàn thành bài học</button>
            </div>
            <p style="font-size: 11px; color: var(--text-muted); margin-top: 10px;">${sp.instruction_vi || ''}</p>
          </div>
        </div>
      </div>`;

    this.selectStrokeChar(printable[0]);
  },

  async finishStrokeLesson() {
    const l = this.activeLesson || {};
    await this.completeLesson(l.id);
    this.showToast('🎉 Đã ghi nhận hoàn thành bài học!');
    this.goToUnit(l.unitId);
  },

  // The handout's three parts -> the section ids that belong to each.
  strokePartDefs() {
    return {
      I: { label: 'Phần I – Nét chữ Hán', title: 'Phần I: Nét chữ Hán', sections: ['basic', 'complex'] },
      II: { label: 'Phần II – Thứ tự các nét', title: 'Phần II: Thứ tự các nét', sections: ['order'] },
      III: { label: 'Phần III – Bộ thủ', title: 'Phần III: Bộ thủ', sections: ['radical'] },
    };
  },

  strokePartChars(part) {
    const sp = this.activeLesson?.writingExercises?.stroke_order_practice;
    const def = this.strokePartDefs()[part];
    if (!sp || !def) return [];
    const out = [];
    const add = (arr) => (arr || []).forEach((ch) => { if (ch && this._strokeChars?.[ch] && !out.includes(ch)) out.push(ch); });
    (sp.sections || []).filter((sec) => def.sections.includes(sec.id)).forEach((sec) => {
      (sec.items || []).forEach((it) => { add(it.examples); add([it.hanzi]); add(it.extra); });
      (sec.families || []).forEach((f) => add(f.examples));
      if (sec.own_char) add(sec.own_char.examples);
      if (sec.partial) add(sec.partial.examples);
      (sec.positions || []).forEach((pos) => { add([pos.hanzi]); add(pos.extra); });
    });
    return out;
  },

  printStrokePart(part) {
    const def = this.strokePartDefs()[part];
    this.printStrokeChars(this.strokePartChars(part), def && def.title);
  },

  printStrokeChars(list, title) {
    const chars = (list || []).filter(Boolean).map(ch => {
      const m = this._strokeChars?.[ch] || {};
      return { char: ch, pinyin: m.pinyin || '', meaning: m.meaning_vi || '' };
    });
    if (chars.length) this.printWritingSheetMulti(chars, { annotated: true, title: title || '' });
  },

  async selectStrokeChar(char) {
    const item = this._strokeChars?.[char];
    const target = document.getElementById('stroke-writer-target');
    if (!item || !target) return;
    this._strokeCurrent = char;

    document.querySelectorAll('.stroke-chip').forEach(b => {
      const on = b.dataset.char === char;
      b.style.borderColor = on ? 'var(--coral-primary)' : '#E2E8F0';
      b.style.background = on ? '#FFF1F1' : '#FFFFFF';
    });
    document.getElementById('stroke-info').innerHTML = `
      <div style="font-size: 15px; font-weight: 800; color: #1E293B;">${char} <span style="color: var(--blue-primary); font-size: 13px;">${item.pinyin}</span> — ${item.meaning_vi}</div>`;
    this.setStrokeStatus('Đang tải dữ liệu nét...', '#475569');

    const token = (this._strokeToken = (this._strokeToken || 0) + 1);
    try {
      const HW = await this.loadHanziWriter();
      if (token !== this._strokeToken) return;
      target.innerHTML = '';
      const size = target.clientWidth || 296;
      this._strokeWriter = HW.create(target, char, {
        width: size, height: size, padding: 14,
        showOutline: true, strokeColor: '#1E293B', outlineColor: '#CBD5E1',
        highlightColor: '#FF5A5F', drawingColor: '#2563EB', strokeAnimationSpeed: 1, delayBetweenStrokes: 250,
        onLoadCharDataError: () => this.setStrokeStatus('⚠️ Chưa có dữ liệu nét cho chữ này (cần Internet).', '#DC2626'),
      });
      this.setStrokeStatus('Bấm ▶ Mô phỏng để xem, hoặc Tự viết để luyện.', '#475569');
      this.strokeAnimate();
    } catch (e) {
      this.setStrokeStatus('⚠️ ' + e.message, '#DC2626');
    }
  },

  setStrokeStatus(text, color) {
    const el = document.getElementById('stroke-status');
    if (el) { el.textContent = text; el.style.color = color || '#475569'; }
  },

  strokeAnimate() {
    const w = this._strokeWriter;
    if (!w) return;
    w.cancelQuiz();
    w.showCharacter();
    w.showOutline();
    this.setStrokeStatus('Đang mô phỏng thứ tự nét...', '#475569');
    w.animateCharacter({ onComplete: () => this.setStrokeStatus('Xong! Bấm Tự viết để thử.', '#16A34A') });
  },

  strokeQuiz(withHint) {
    const w = this._strokeWriter;
    if (!w) return;
    w.cancelQuiz();
    if (withHint) w.showOutline(); else w.hideOutline();
    this.setStrokeStatus('Hãy vẽ nét đầu tiên...', '#2563EB');
    w.quiz({
      leniency: 1.2, showHintAfterMisses: withHint ? 2 : false,
      onCorrectStroke: d => this.setStrokeStatus(`✅ Đúng! Còn ${d.strokesRemaining} nét.`, '#16A34A'),
      onMistake: d => this.setStrokeStatus(`❌ Sai nét thứ ${d.strokeNum + 1} (tổng ${d.totalMistakes} lỗi) — thử lại.`, '#DC2626'),
      onComplete: d => {
        const msg = d.totalMistakes === 0 ? '🎉 Hoàn hảo! Không sai nét nào.' : `🎉 Hoàn thành với ${d.totalMistakes} lỗi.`;
        this.setStrokeStatus(msg, '#16A34A');
        if (typeof this.showToast === 'function') this.showToast(msg);
      },
    });
  },

  renderLessonDetailScreen(container) {
    const lesson = this.activeLesson || {
      id: 'hsk1-l1',
      titleZh: '你好',
      titleVi: 'Bài 1: 你好 (Nǐ hǎo)',
      titlePinyin: 'Nǐ hǎo',
      unitId: 'unit-hsk1-1',
      vocabList: [],
      grammarList: [],
      conversationsList: [],
      exercisesList: []
    };

    const vocabList = lesson.vocabList || [];
    const grammarList = lesson.grammarList || [];
    const conversationsList = lesson.conversationsList || [];
    const exercisesList = lesson.exercisesList || [];

    // Extract all unique characters for Step 4
    const extractedChars = [];
    vocabList.forEach(v => {
      for (const ch of v.hanzi) {
        if (/[\u4e00-\u9fa5]/.test(ch) && !extractedChars.includes(ch)) {
          extractedChars.push(ch);
        }
      }
    });
    if (extractedChars.length === 0) {
      for (const ch of (lesson.titleZh || '你好')) {
        if (/[\u4e00-\u9fa5]/.test(ch) && !extractedChars.includes(ch)) {
          extractedChars.push(ch);
        }
      }
    }

    if (!this.activeLessonSelectedChar || !extractedChars.includes(this.activeLessonSelectedChar)) {
      this.activeLessonSelectedChar = extractedChars[0] || '你';
    }
    const activeCharData = this.getCharAnalysis(this.activeLessonSelectedChar, vocabList);

    // 6 sections (restructured Oct 2026) — still mapping 1:1 to what's
    // actually in the 2 real source books (Textbook + Workbook), just
    // regrouped for a more natural lesson flow:
    //   1. Bài học           = old "Hội thoại & Từ vựng" + old "Ngữ pháp" merged
    //   2. Phần ghép âm      = old "Ngữ âm" (unchanged content, renamed/moved)
    //   3. Mẫu câu lớp học   = NEW (课堂用语) — see note at classroomExpressions below
    //   4. Chữ Hán           = the character/radical/stroke-order part of old
    //                          "Hán tự & Luyện viết" (canvas + StrokeOrder.com
    //                          GIF + bộ thủ + related words) — WITHOUT the
    //                          writing-practice-sheet/exercise part
    //   5. Bài tập           = old "Luyện nghe" + old "Luyện đọc" merged
    //   6. Luyện viết        = the writing-practice-sheet/exercise part of old
    //                          "Hán tự & Luyện viết" (writingPractice +
    //                          writingExercises — vocabulary writing practice)
    // This mechanism is generic (step names/order, not lesson-specific data),
    // so it keeps working for lessons beyond hsk1-l1.
    // Lessons with Workbook data (HSK 3.0): "Pinyin practice" + "Exercises" are merged into one "Workbook" step (5 steps).
    const wbHtml = this.renderWorkbook ? this.renderWorkbook(lesson) : '';
    const hasWb = !!wbHtml;
    const exHtml = hasWb && this.renderLessonExercises ? this.renderLessonExercises(lesson) : '';
    const steps = hasWb ? [
      { num: 1, name: 'Sách giáo khoa' },
      { num: 2, name: 'Sách bài tập' },
      ...(exHtml ? [{ num: 3, name: 'Bài tập' }] : [])
    ] : [
      { num: 1, name: 'Sách giáo khoa' },
      { num: 2, name: 'Phần ghép âm' },
      { num: 3, name: 'Mẫu câu lớp học' },
      { num: 4, name: 'Chữ Hán' },
      { num: 5, name: 'Bài tập' },
      { num: 6, name: 'Luyện viết' }
    ];
    this._lessonSteps = steps.length;
    this._wbMode = hasWb;

    let stepsStripHtml = '';
    steps.forEach(st => {
      const isActive = st.num === this.activeLessonStep;
      stepsStripHtml += `
        <button class="step-circle-pill ${isActive ? 'active' : ''}" onclick="window.App.setLessonStep(${st.num})">
          <span class="step-num-badge">${st.num}</span>
          <span>${st.name}</span>
        </button>
      `;
    });

    let timelineListHtml = '';
    steps.forEach(st => {
      const isActive = st.num === this.activeLessonStep;
      timelineListHtml += `
        <div class="timeline-step-row ${isActive ? 'active' : ''}" onclick="window.App.setLessonStep(${st.num})">
          <div class="timeline-dot-circle">${st.num}</div>
          <span>${st.name}</span>
        </div>
      `;
    });

    // Content Display Options Visibility
    const showPinyin = this.toggles.pinyin;
    const showHanviet = this.hanvietEnabled && this.toggles.hanviet;
    const showVi = this.toggles.meaningVi;
    const showEn = this.toggles.meaningEn;

    // Determine tone sandhi & phonetic rule for this specific lesson
    let toneRuleTitle = 'Quy tắc ngữ âm & Biến điệu chuẩn';
    let toneRuleContent = 'Luyện tập phát âm chính xác các thanh mẫu, vận mẫu và thanh điệu của từ trọng tâm trong bài.';
    if (lesson.id === 'hsk1-l1' || lesson.titleZh.includes('你好')) {
      toneRuleTitle = 'Biến điệu hai thanh 3 (三声变调: 3 + 3 ➔ 2 + 3)';
      toneRuleContent = 'Khi hai âm tiết mang thanh 3 đi liền nhau (như <b>nǐ</b> và <b>hǎo</b>), âm tiết thứ nhất đọc thành thanh 2: <b>nǐ + hǎo ➔ [ ní hǎo ]</b>.';
    } else if (lesson.id === 'hsk1-l2' || lesson.titleZh.includes('谢谢')) {
      toneRuleTitle = 'Thanh nhẹ (Khinh thanh 轻声) & Biến điệu của "不" (bù ➔ bú)';
      toneRuleContent = '• Trong từ <b>谢谢</b> (xièxie), âm tiết thứ hai đọc nhẹ và ngắn (thanh nhẹ).<br>• Từ <b>不</b> (bù - thanh 4) khi đứng trước âm tiết thanh 4 sẽ biến điệu thành <b>thanh 2 (bú)</b>: <i>bù + kèqi ➔ bú kèqi</i>.';
    } else if (lesson.titleZh.includes('什么') || lesson.titleZh.includes('叫')) {
      toneRuleTitle = 'Trọng âm từ ghép & Ngữ điệu câu hỏi nghi vấn "什么"';
      toneRuleContent = 'Trong đại từ nghi vấn <b>什么</b> (shénme), trọng âm rơi vào <b>shén</b>, âm <b>me</b> đọc nhẹ hạ giọng tự nhiên.';
    } else if (lesson.titleZh.includes('老师') || lesson.titleZh.includes('是')) {
      toneRuleTitle = 'Phân biệt âm uốn lưỡi (zh, ch, sh, r) và âm mặt lưỡi (j, q, x)';
      toneRuleContent = 'Chú ý uốn cong đầu lưỡi khi phát âm <b>shì</b> (是), <b>lǎoshī</b> (老师) và giữ mặt lưỡi áp sát ngạc cứng khi phát âm <b>Hànyǔ</b> (汉语).';
    }

    // Build Syllable Breakdown from lesson title words
    let syllablesHtml = '';
    const titleChars = (lesson.titleZh || '你好').split('').filter(ch => /[一-龥]/.test(ch)).slice(0, 4);
    titleChars.forEach((ch, idx) => {
      const matchVoc = vocabList.find(v => v.hanzi.includes(ch));
      // No hard-coded "nǐ hǎo" guess for titles whose characters aren't in
      // this lesson's own vocabList (e.g. a Foundation lesson titled 声母与韵母
      // or 数字 1-20, where per-character pinyin can't be looked up this way).
      const py = matchVoc ? matchVoc.pinyin : '—';
      syllablesHtml += `
        <div class="syllable-box">
          <div style="font-size: 11px; font-weight: 700; color: var(--text-muted); margin-bottom: 2px;">Âm tiết ${idx + 1}</div>
          <div style="font-family: var(--font-chinese); font-size: 26px; font-weight: 800; color: #1E293B;">${ch}</div>
          <div style="font-size: 13.5px; color: var(--blue-primary); font-weight: 700;">${py}</div>
          <div style="display: flex; gap: 6px; margin-top: 8px;">
            <button class="btn-canvas-action" style="padding: 4px 8px; font-size: 11px;" onclick="window.App.playAudio('${ch}')">🔊 Nghe</button>
          </div>
        </div>
      `;
    });

    // Build Hanzi Tabs for Step 4
    let hanziTabsHtml = '';
    extractedChars.forEach(ch => {
      const isSel = ch === this.activeLessonSelectedChar;
      hanziTabsHtml += `
        <button class="subnav-tab ${isSel ? 'active' : ''}" style="padding: 4px 12px; font-size: 11.5px;" onclick="window.App.selectLessonHanzi('${ch}')">
          Chữ ${ch}
        </button>
      `;
    });

    // Build Step 4 Stroke step preview badges
    let strokeStepsMiniHtml = '';
    (activeCharData.strokeSteps || [activeCharData.char]).forEach((st, idx) => {
      strokeStepsMiniHtml += `
        <span style="font-family: var(--font-chinese); font-size: 18px; padding: 2px 6px; background: #FFF1F1; border-radius: 6px; color: #DC2626; font-weight: 700;">${st}</span>
      `;
    });

    // Shared 3-color accent cycle (blue/green/orange) used throughout the
    // textbook-style content blocks below (dialogues, grammar points,
    // exercises, writing/workbook blocks…) — same palette the HSK textbook
    // itself cycles through for its own numbered content blocks (p.2).
    const dialogueAccentPalette = [
      { bar: '#2563EB', bg: '#EFF6FF', badge: '#2563EB', cls: 'blue' },
      { bar: '#16A34A', bg: '#F0FDF4', badge: '#16A34A', cls: 'green' },
      { bar: '#D97706', bg: '#FFFBEB', badge: '#D97706', cls: 'orange' },
    ];

    // Build Grammar Points for Step 5
    let grammarHtml = '';
    if (grammarList.length > 0) {
      grammarList.forEach((g, idx) => {
        let examplesList = '';
        (g.examples || []).forEach(ex => {
          examplesList += `
            <div style="padding: 8px 12px; background: #FFFFFF; border-radius: 8px; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-family: var(--font-chinese); font-weight: 700; font-size: 15px; color: #1E293B;">${ex.zh}</div>
                ${showPinyin ? `<div style="font-size: 12px; color: var(--blue-primary);">${ex.pinyin}</div>` : ''}
                ${showVi ? `<div style="font-size: 12.5px; color: #475569;">${ex.vi}</div>` : ''}
                ${showEn && ex.en ? `<div style="font-size: 11.5px; color: #2563EB;">(EN: ${ex.en})</div>` : ''}
              </div>
              <button class="audio-play-btn" style="width: 28px; height: 28px; font-size: 12px;" onclick="window.App.playAudio('${ex.zh}')">🔊</button>
            </div>
          `;
        });

        const gAccent = dialogueAccentPalette[idx % dialogueAccentPalette.length];
        grammarHtml += `
          <div class="tb-block tb-block--${gAccent.cls}">
            <div class="tb-block-top-rule"></div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <h4 style="font-size: 15px; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 8px;"><span class="tb-block-badge">${idx + 1}</span> ${g.name}</h4>
              ${g.pattern ? `<span style="background: #EFF6FF; color: #1D4ED8; font-size: 11.5px; font-weight: 700; padding: 3px 10px; border-radius: 6px;">${g.pattern}</span>` : ''}
            </div>
            <p style="font-size: 13px; color: #334155; line-height: 1.6; margin-bottom: 10px;">${g.explanationVi}</p>
            ${examplesList ? `<div style="margin-top: 8px;"><div style="font-size: 11.5px; font-weight: 700; color: var(--text-muted); margin-bottom: 4px;">Ví dụ minh họa:</div>${examplesList}</div>` : ''}
          </div>
        `;
      });
    } else {
      grammarHtml = `
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px;">
          <div style="font-weight: 800; color: #1E293B; margin-bottom: 6px;">ℹ️ Bài học này không có điểm ngữ pháp mới</div>
          <p style="font-size: 13px; color: #475569; line-height: 1.6;">Theo giáo trình gốc, bài học này chưa giới thiệu cấu trúc ngữ pháp mới nào — nội dung trọng tâm nằm ở các mục khác (từ vựng, ngữ âm, chữ Hán...) của bài.</p>
        </div>
      `;
    }

    // lessonAudioBase is derived generically from lesson.id ("hsk1-l1" ->
    // "/audio/hsk1/l01"), so it works for any future lesson whose audio the
    // server has been pointed at — nothing here is hardcoded to lesson 1.
    // Computed here (not just below at Step 8) because Section 1's dialogue
    // blocks now also play the REAL recorded track per block, same as
    // Section 3 "Luyện nghe" — no more browser TTS for this section.
    const lessonIdMatch = /^([a-z0-9]+)-l(\d+)$/i.exec(lesson.id || '');
    const lessonAudioBase = lessonIdMatch
      ? `/audio/${lessonIdMatch[1].toLowerCase()}/l${lessonIdMatch[2].padStart(2, '0')}`
      : null;

    // Build Dialogues for Step 7 — redesigned (Oct 2026) to visually replicate
    // the HSK1 Textbook's own dialogue-block layout (p.2, Lesson 1 "你好"):
    // numbered badge with a cycling accent color, audio icon + track number,
    // pinyin-above/hanzi-below per speaker line, a real photo, an "English
    // Version" box (book's own translation_en, block-level — no per-line EN
    // exists in the source data so none is fabricated here), and a per-block
    // "New Words" list (filtered by the new dialogue_block_id field, numbered
    // 1,2,3... continuously across the whole lesson, matching the book).
    // Vietnamese/Hán-Việt are kept too (the book doesn't have them) as a tag
    // on each New Word, since this app's whole point is the bilingual layer.
    // (dialogueAccentPalette is declared once, above, and shared with the
    // Grammar Points block built earlier in this function.)
    let dialoguesHtml = '';
    let newWordRunningNo = 0;
    const speakerColors = ['#F43F5E', '#8B5CF6', '#0EA5E9', '#10B981', '#F59E0B'];
    const speakerColorMap = {};
    conversationsList.forEach((c, idx) => {
      const expectedBlockId = lessonIdMatch ? `${lesson.id}-d${idx + 1}` : null;
      const blockWords = vocabList.filter(v => v.dialogueBlockId && v.dialogueBlockId === expectedBlockId);
      const videoSrc = lessonIdMatch && /^hsk3c[123]$/i.test(lessonIdMatch[1])
        ? `/video/${lessonIdMatch[1].toLowerCase()}/l${lessonIdMatch[2].padStart(2, '0')}/${idx + 1}` : null;
      // New-words recording: in the HSK 3.0 textbook each dialogue track NN-(2k-1) is followed by its word list NN-(2k).
      const wm = /^(\d+)-(\d+)$/.exec(c.audioTrack || '');
      const wordsAudioSrc = lessonAudioBase && wm && blockWords.length && /^hsk3c[123]$/i.test(lessonIdMatch[1])
        ? `${lessonAudioBase}/${wm[1]}-${parseInt(wm[2], 10) + 1}.mp3` : null;
      const audioSrc = lessonAudioBase && c.audioTrack ? `${lessonAudioBase}/${c.audioTrack}.mp3` : null;
      const allText = (c.lines || []).map(l => l.hanzi).join(' ');

      // Mỗi người nói: tên chữ Hán + avatar tròn màu riêng (cùng người = cùng màu trong cả bài)
      let linesHtml = '';
      (c.lines || []).forEach(l => {
        const name = String(l.speaker || '').split(' (')[0].trim();
        if (!(name in speakerColorMap)) speakerColorMap[name] = speakerColors[Object.keys(speakerColorMap).length % speakerColors.length];
        const color = speakerColorMap[name];
        linesHtml += `
          <div class="dlg-line">
            <div class="dlg-avatar" style="background: ${color};">${name.charAt(0)}</div>
            <div class="dlg-line-main">
              <span class="dlg-speaker" style="background: ${color}1A; color: ${color};">${name}:</span>
              <div class="dlg-bubble">
                <button class="dlg-spk-btn" title="Nghe câu này" onclick="window.App.playAudio('${l.hanzi}')">🔊</button>
                <div>
                  <div class="dlg-hanzi">${l.hanzi}</div>
                  ${showPinyin ? `<div class="dlg-pinyin">${l.pinyin}</div>` : ''}
                </div>
              </div>
            </div>
          </div>
        `;
      });

      // Từ mới của đoạn này — đánh số liên tục trong cả bài, như sách
      let blockWordsHtml = '';
      let properNo = 0;
      blockWords.forEach(v => {
        const isProper = /^proper noun$/i.test(v.pos || '');
        if (isProper) properNo += 1; else newWordRunningNo += 1;
        blockWordsHtml += `
          ${isProper && properNo === 1 ? '<div class="dlg-proper">专有名词 <span>Proper Noun</span></div>' : ''}
          <div class="dlg-word">
            <div class="dlg-word-main">
              <div>
                <div><span class="dlg-word-no">${isProper ? properNo : newWordRunningNo}.</span><span class="dlg-word-hanzi">${v.hanzi}</span></div>
                ${showPinyin ? `<div class="dlg-word-pinyin">${v.pinyin}</div>` : ''}
                ${showVi && v.meaningVi ? `<div class="dlg-word-mean">${v.meaningVi}</div>` : ''}
                ${showEn && v.meaningEn ? `<div class="dlg-word-mean dlg-word-en">${v.meaningEn}</div>` : ''}
                ${showHanviet && v.hanviet ? `<div class="dlg-word-hv">Hán-Việt: ${v.hanviet.toUpperCase()}</div>` : ''}
              </div>
              <button class="dlg-spk-btn" title="Nghe từ này" onclick="window.App.playAudio('${v.hanzi}')">🔊</button>
            </div>
          </div>
        `;
      });

      dialoguesHtml += `
        <div class="dlg-card">
          <div class="dlg-head">
            <span class="dlg-head-icon"><img src="/assets/mascot/${['hello', 'listening', 'idea'][idx % 3]}.png" alt=""></span>
            <div class="dlg-head-title">Hội thoại ${idx + 1} <span class="dlg-head-zh">对话${['一','二','三','四','五','六'][idx] || idx + 1}</span></div>
            <span class="dlg-head-pill">Đoạn ${idx + 1}/${conversationsList.length}</span>
            <div class="dlg-head-spacer"></div>
            ${audioSrc ? `<audio id="dlg-audio-${idx}" preload="none" src="${audioSrc}"></audio>` : ''}
            <button class="dlg-play-btn" title="Nghe cả đoạn hội thoại" onclick="window.App.playDialogue(${idx}, '${allText}')">▶</button>
            <button class="dlg-switch ${showPinyin ? 'on' : ''}" onclick="window.App.toggleDisplayOption('pinyin')"><span>Pinyin</span><i></i></button>
          </div>
          <div class="dlg-body">
            <div class="dlg-col-lines">${linesHtml}</div>
            <div class="dlg-col-img">
              ${videoSrc
                ? `<video class="dlg-video" controls preload="metadata" playsinline ${c.image ? `poster="/assets/${c.image}"` : ''} src="${videoSrc}" onerror="this.outerHTML='${c.image ? `<img src=&quot;/assets/${c.image}&quot; alt=&quot;Dialogue ${idx + 1}&quot;>` : ''}'"></video>`
                : (c.image ? `<img src="/assets/${c.image}" alt="Dialogue ${idx + 1} illustration" loading="lazy">` : '')}
            </div>
            <div class="dlg-col-words">
              <div class="dlg-words-title"><img src="/assets/mascot/learning.png" alt="" style="height:44px;width:auto;vertical-align:middle;margin-right:6px;">Từ mới <span>生词</span></div>
              ${wordsAudioSrc ? `<audio class="dlg-words-audio" controls preload="none" src="${wordsAudioSrc}" title="New words audio"></audio>` : ''}
              ${blockWordsHtml || '<div class="dlg-word-mean">Đoạn này không có từ mới.</div>'}
            </div>
          </div>
          ${(this.lang === 'VI' ? showVi : showEn) && c.scenario ? `<div class="dlg-en"><b>${this.lang === 'VI' ? 'Tiếng Việt' : 'English'}:</b> ${c.scenario}</div>` : ''}
          ${this.dialogueExtrasHtml ? this.dialogueExtrasHtml(lesson, idx) : ''}
        </div>
      `;
    });
    if (!dialoguesHtml) {
      dialoguesHtml = `<div style="padding: 16px; color: var(--text-muted);">Bài học này không có hội thoại — nội dung trọng tâm nằm ở các mục khác của bài (xem Từ vựng / Ngữ âm / Chữ Hán bên dưới).</div>`;
    }

    // Standalone Vocabulary List — for any word NOT already shown attached to
    // a dialogue block above (dialogueBlockId unset/unmatched). Needed for
    // vocab-only lessons like Foundation Bài 3 (số 1-20), whose 20 words have
    // no dialogues to attach to and would otherwise never appear with a play
    // button anywhere in Section 1. Uses browser TTS (no real recorded audio
    // exists for this self-authored content, unlike the HSK Textbook tracks).
    const orphanVocab = vocabList.filter(v => !v.dialogueBlockId);
    let vocabListHtml = '';
    if (orphanVocab.length) {
      vocabListHtml = `
        <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 16px 0 8px;">📋 Danh sách từ vựng (${orphanVocab.length} từ)</div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin-bottom: 10px;">
          ${orphanVocab.map(v => `
            <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 8px 10px; display: flex; align-items: center; justify-content: space-between; gap: 6px;">
              <div>
                <div style="font-family: var(--font-chinese); font-weight: 800; font-size: 17px; color: #1E293B;">${v.hanzi}</div>
                ${showPinyin ? `<div style="font-size: 12px; color: var(--blue-primary); font-weight: 700;">${v.pinyin}</div>` : ''}
                ${showHanviet && v.hanviet ? `<div style="font-size: 10px; color: #BE123C; font-weight: 700;">${v.hanviet.toUpperCase()}</div>` : ''}
                ${showVi && v.meaningVi ? `<div style="font-size: 11px; color: #475569;">${v.meaningVi}</div>` : ''}
              </div>
              <button class="audio-play-btn" style="width: 28px; height: 28px; font-size: 12px; flex-shrink: 0;" onclick="window.App.playAudio('${v.hanzi}')">🔊</button>
            </div>
          `).join('')}
        </div>
      `;
    }

    // Build Vocabulary Examples for Step 6 (reuses vocabList's own example_zh/
    // example_pinyin/example_vi/example_en fields — no new data source needed).
    let examplesSectionHtml = '';
    vocabList.forEach(v => {
      if (!v.exampleZh) return;
      examplesSectionHtml += `
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; gap: 12px;">
          <div>
            <div style="font-size: 11.5px; font-weight: 700; color: var(--text-muted); margin-bottom: 4px;">${v.hanzi} (${v.pinyin})</div>
            <div style="font-family: var(--font-chinese); font-weight: 800; font-size: 17px; color: #1E293B;">${v.exampleZh}</div>
            ${showPinyin && v.examplePinyin ? `<div style="font-size: 12.5px; color: var(--blue-primary); margin-top: 2px;">${v.examplePinyin}</div>` : ''}
            ${showVi && v.exampleVi ? `<div style="font-size: 12.5px; color: #475569; margin-top: 2px;">${v.exampleVi}</div>` : ''}
            ${showEn && v.exampleEn ? `<div style="font-size: 11.5px; color: #2563EB; margin-top: 2px;">(EN: ${v.exampleEn})</div>` : ''}
          </div>
          <button class="audio-play-btn" style="width: 30px; height: 30px; font-size: 13px; flex-shrink: 0;" onclick="window.App.playAudio('${v.exampleZh}')">🔊</button>
        </div>
      `;
    });
    if (vocabList.length) {
      // Bảng từ vựng mới (danh sách + chi tiết + nét viết) — được dựng bởi renderVocabPanel() sau khi trang vẽ xong.
      examplesSectionHtml = `<div id="vocab-panel"></div>${this.renderTongueTwister(lesson, lessonAudioBase)}${this.renderBonusContent ? this.renderBonusContent(lesson) : ''}`;
    } else if (!examplesSectionHtml) {
      examplesSectionHtml = `<div style="padding: 16px; color: var(--text-muted);">Bài học này chưa có câu ví dụ minh họa riêng cho từ vựng.</div>`;
    }

    // Build Listening Practice for Step 8 — a real <audio> element per
    // dialogue, streamed from the server's /audio/:level/:lesson/:track
    // route. lessonIdMatch/lessonAudioBase were already computed above
    // (Section 1 dialogue blocks reuse the same base for their own audio).
    let listeningSectionHtml = '';
    conversationsList.forEach((c, idx) => {
      const fullText = (c.lines || []).map(l => l.hanzi).join(' ');
      const src = lessonAudioBase && c.audioTrack ? `${lessonAudioBase}/${c.audioTrack}.mp3` : null;
      listeningSectionHtml += `
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px; margin-bottom: 12px;">
          <div style="font-size: 12.5px; font-weight: 800; color: var(--blue-primary); margin-bottom: 8px;">Đoạn ${idx + 1}: ${c.scenario || c.topic || 'Hội thoại'}</div>
          ${src
            ? `<audio controls preload="none" style="width: 100%; height: 36px;" src="${src}"></audio>`
            : `<div style="font-size: 12px; color: var(--text-muted);">Chưa có file ghi âm gốc cho đoạn này — dùng nút 🔊 bên dưới để nghe phát âm tổng hợp.</div>
               <button class="btn-canvas-action" style="margin-top: 8px;" onclick="window.App.playAudio('${fullText}')">🔊 Nghe (giọng tổng hợp)</button>`
          }
          <div style="font-size: 13px; color: #334155; margin-top: 8px; font-family: var(--font-chinese);">${fullText}</div>
        </div>
      `;
    });
    if (!listeningSectionHtml) {
      listeningSectionHtml = `<div style="padding: 16px; color: var(--text-muted);">Bài học này không có hội thoại — xem mục 5. Bài tập bên dưới để luyện nghe/điền đáp án theo Workbook (nếu có).</div>`;
    }

    // Build Speaking Practice for Step 9 — honest version: play reference
    // audio/TTS, let the learner record themselves, then ask them to
    // self-assess by listening back. No fake auto-graded score (there is no
    // speech-recognition backend in this app).
    const speakingSentences = conversationsList.length
      ? conversationsList.flatMap(c => (c.lines || []).map(l => l.hanzi))
      : vocabList.map(v => v.hanzi);
    let speakingSectionHtml = '';
    speakingSentences.slice(0, 6).forEach((sentence, idx) => {
      speakingSectionHtml += `
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 12px 16px; margin-bottom: 10px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
          <div style="font-family: var(--font-chinese); font-weight: 700; font-size: 17px; color: #1E293B;">${idx + 1}. ${sentence}</div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <button class="audio-play-btn" style="width: 30px; height: 30px; font-size: 13px;" onclick="window.App.playAudio('${sentence}')" title="Nghe mẫu">🔊</button>
            <button class="btn-mic-record" style="width: 32px; height: 32px; font-size: 14px;" onclick="window.App.toggleSpeakingRecord(this)" title="Ghi âm và tự đánh giá">🎙️</button>
          </div>
        </div>
      `;
    });
    if (!speakingSectionHtml) {
      speakingSectionHtml = `<div style="padding: 16px; color: var(--text-muted);">Bài học này không có câu hội thoại/từ vựng riêng để luyện nói — dùng nút 🔊 ở các mục khác của bài (Ngữ âm, Chữ Hán...) để luyện phát âm.</div>`;
    }

    // Build Writing Practice for Step 10 — replaced the static scanned
    // TẬP VIẾT page images with the real print-A4-worksheet feature, covering
    // this lesson's own vocabulary characters (same chars the old scan
    // showed), so users get a fresh printable sheet instead of a fixed image.
    let writingSectionHtml = '';
    const lessonWritingChars = (lesson.writingPractice?.characters || []).map(c => {
      const v = vocabList.find(v => v.hanzi === c.hanzi) || {};
      return { char: c.hanzi, pinyin: v.pinyin || '', meaning: App.mean(v) };
    });
    if (lessonWritingChars.length) {
      const charsHtml = lessonWritingChars
        .map(c => `<span style="display: inline-flex; align-items: center; gap: 4px; font-family: var(--font-chinese); font-size: 15px; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 4px 10px; margin: 2px;">${c.char}${c.pinyin ? ` <span style="font-size: 10.5px; color: var(--blue-primary); font-family: var(--font-sans, inherit);">${c.pinyin}</span>` : ''}</span>`)
        .join('');
      writingSectionHtml = `
        <div class="tb-block tb-block--red">
          <div class="tb-block-top-rule"></div>
          <div style="font-size: 12.5px; font-weight: 700; color: #1E293B; margin-bottom: 8px;">Các chữ cần luyện viết trong bài này:</div>
          <div style="margin-bottom: 14px;">${charsHtml}</div>
          <button class="btn-canvas-action" onclick='window.App.printWritingSheetMulti(${JSON.stringify(lessonWritingChars).replace(/'/g, "&apos;")})'>🖨️ In trang tập viết (A4, ${lessonWritingChars.length} chữ)</button>
          <p style="font-size: 11px; color: var(--text-muted); margin-top: 10px;">✍️ Hoặc dùng ô luyện viết tương tác ở mục 4 để luyện từng chữ ngay trên màn hình.</p>
        </div>
      `;
    } else {
      writingSectionHtml = `<div style="padding: 16px; color: var(--text-muted);">Bài học chưa có danh sách chữ cần luyện viết riêng — dùng ô luyện viết tương tác ở mục 4 để luyện các chữ Hán trọng tâm.</div>`;
    }

    // Build Exercises for Step 11
    let exercisesHtml = '';
    exercisesList.forEach((ex, idx) => {
      let optionsHtml = '';
      (ex.options || []).forEach((opt, optIdx) => {
        const isCorrect = opt === ex.correctAnswer;
        const letter = String.fromCharCode(65 + optIdx);
        optionsHtml += `
          <div class="quiz-option-card" onclick="window.App.handleLessonQuizChoice(this, ${isCorrect}, '${(ex.explanationVi || '').replace(/'/g, "\\'")}')">
            <div class="quiz-option-letter">${letter}</div>
            <div class="quiz-option-text">${opt}</div>
          </div>
        `;
      });

      const exAccent = dialogueAccentPalette[idx % dialogueAccentPalette.length];
      exercisesHtml += `
        <div class="lesson-quiz-card tb-block tb-block--${exAccent.cls}">
          <div class="tb-block-top-rule"></div>
          <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin-bottom: 6px; display: flex; align-items: center; gap: 8px;"><span class="tb-block-badge">${idx + 1}</span> ${ex.prompt}</div>
          <div class="quiz-options-grid" style="margin-top: 10px;">
            ${optionsHtml}
          </div>
          <div class="quiz-feedback-box" style="display: none; margin-top: 10px;"></div>
        </div>
      `;
    });
    if (!exercisesHtml) {
      exercisesHtml = `<div style="padding: 16px; color: var(--text-muted);">Đang chuẩn bị bài tập tương tác cho bài học này...</div>`;
    }

    // ------------------------------------------------------------------
    // Workbook-derived builders (Section 3 Luyện nghe, Section 4 Luyện đọc,
    // Section 5 Ngữ âm drills, Section 6 writing exercises). All read from
    // lesson.listeningExercises / readingExercises / phoneticsDrills /
    // writingExercises — NULL-safe, degrade to an honest empty state when a
    // lesson hasn't been enriched with real Workbook content yet.
    // ------------------------------------------------------------------
    const le = lesson.listeningExercises;
    const re = lesson.readingExercises;
    const pd = lesson.phoneticsDrills;
    const we = lesson.writingExercises;

    let workbookListeningHtml = '';
    if (le && (le.parts || []).length) {
      workbookListeningHtml += `<p style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 12px;">📎 ${le.source_note}</p>`;
      le.parts.forEach((part, partIdx) => {
        const trackSrc = lessonAudioBase && part.audio_track ? `${lessonAudioBase}/workbook/${part.audio_track}.mp3` : null;
        const partId = `wb-listen-${partIdx}`;
        const wbAccent = dialogueAccentPalette[partIdx % dialogueAccentPalette.length];
        workbookListeningHtml += `
          <div class="wb-exercise-part tb-block tb-block--${wbAccent.cls}" id="${partId}">
            <div class="tb-block-top-rule"></div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">
              <span class="tb-block-badge" style="width: auto; height: auto; padding: 3px 10px; border-radius: 6px; font-size: 12.5px;">${part.part_label}. ${part.title_vi}</span>
              ${trackSrc ? `<audio controls preload="none" style="height: 32px;" src="${trackSrc}"></audio>` : `<span style="font-size: 11px; color: var(--text-muted);">Chưa có file ghi âm workbook cho track ${part.audio_track}</span>`}
            </div>
            <p style="font-size: 11px; color: var(--text-muted); margin-bottom: 8px; font-style: italic;">${part.title_en || ''}</p>
            ${part.table ? `
              <div style="display: flex; flex-direction: column; gap: 6px;">
                ${part.table.map(row => `
                  <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                    ${row.map(w => `<span style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 6px; padding: 4px 10px; font-weight: 700; color: #1E293B; font-size: 13px;">${w}</span>`).join('')}
                  </div>
                `).join('')}
              </div>
            ` : `
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(90px, 1fr)); gap: 8px;">
              ${(part.items || []).map(it => `
                <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 6px 8px; text-align: center;">
                  <div style="font-size: 10.5px; color: var(--text-muted);">${it.num}.${it.given ? ' ' + it.given : ''}</div>
                  <input type="text" class="wb-answer-input" data-answer="${(it.answer_full || '').replace(/"/g, '&quot;')}" placeholder="?"
                    style="width: 100%; margin-top: 4px; text-align: center; font-size: 13px; font-weight: 800; color: #1E293B; border: 1px solid #CBD5E1; border-radius: 6px; padding: 3px 2px;" />
                  <button type="button" class="wb-check-one" style="margin-top: 4px; font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #1E293B; cursor: pointer;" onclick="window.App.checkWorkbookItem(this)">✓ Kiểm tra</button>
                  <div class="wb-answer-feedback" style="font-size: 10.5px; margin-top: 2px; min-height: 13px;"></div>
                </div>
              `).join('')}
            </div>
            <div style="display: flex; gap: 8px; margin-top: 12px;">
              <button class="btn-canvas-action" onclick="window.App.checkWorkbookExercise('${partId}')">✅ Kiểm tra đáp án</button>
              <button class="btn-canvas-action" onclick="window.App.resetWorkbookExercise('${partId}')">↺ Làm lại</button>
            </div>
            `}
          </div>
        `;
      });
    } else {
      workbookListeningHtml = `<div style="padding: 16px; color: var(--text-muted);">Sách bài tập (Workbook) chưa có mục 听力 (Listening) riêng cho bài này.</div>`;
    }

    let workbookReadingHtml = '';
    if (re && (re.parts || []).length) {
      workbookReadingHtml += `<p style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 12px;">📎 ${re.source_note}</p>`;
      re.parts.forEach((part, partIdx) => {
        const wbrAccent = dialogueAccentPalette[partIdx % dialogueAccentPalette.length];
        const wbrPartId = `wb-read-${partIdx}`;
        workbookReadingHtml += `<div class="tb-block tb-block--${wbrAccent.cls}" id="${wbrPartId}"><div class="tb-block-top-rule"></div>`;
        workbookReadingHtml += `<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;"><span class="tb-block-badge" style="width: auto; height: auto; padding: 3px 10px; border-radius: 6px; font-size: 12.5px;">${part.part_label}</span><span style="font-size: 12.5px; font-weight: 800; color: #1E293B;">${part.title_vi}</span></div>`;
        workbookReadingHtml += `<p style="font-size: 11px; color: var(--text-muted); margin-bottom: 8px; font-style: italic;">${part.title_en || ''}</p>`;
        if (part.items) {
          if (part.options) {
            workbookReadingHtml += `<div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;">`;
            part.options.forEach(opt => {
              workbookReadingHtml += `<span style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 6px; padding: 4px 10px; font-size: 12px; color: #1E293B;"><b>${opt.letter}</b>. ${opt.pinyin} — ${opt.meaning_vi}</span>`;
            });
            workbookReadingHtml += `</div>`;
          }
          workbookReadingHtml += `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px;">`;
          part.items.forEach(it => {
            workbookReadingHtml += `
              <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px 10px;">
                ${it.image ? `<img src="/assets/${it.image}" alt="${it.image_desc_vi || 'Picture ' + it.num}" style="width: 100%; max-width: 160px; height: 120px; object-fit: contain; background: #F8FAFC; border-radius: 8px; display: block; margin-bottom: 6px;" loading="lazy">` : ''}
                <div style="font-size: 11.5px; color: #475569;">${it.num}.${it.image_desc_vi ? ' ' + it.image_desc_vi : ''}</div>
                <input type="text" class="wb-answer-input" data-answer="${it.answer}" data-answer-detail="${it.answer}${it.answer_pinyin ? ' (' + it.answer_pinyin + ')' : ''}" placeholder="${part.options ? 'Chọn A-E' : 'Nhập pinyin'}"
                  style="width: 100%; margin-top: 6px; text-align: center; font-size: 13px; font-weight: 800; color: #1E293B; border: 1px solid #CBD5E1; border-radius: 6px; padding: 4px 2px;${part.options ? ' text-transform: uppercase;' : ''}" />
                <button type="button" class="wb-check-one" style="margin-top: 4px; font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #1E293B; cursor: pointer;" onclick="window.App.checkWorkbookItem(this)">✓ Kiểm tra</button>
                  <div class="wb-answer-feedback" style="font-size: 10.5px; margin-top: 2px; min-height: 13px;"></div>
              </div>
            `;
          });
          workbookReadingHtml += `</div>`;
          workbookReadingHtml += `<div style="display: flex; gap: 8px; margin-top: 12px;">
              <button class="btn-canvas-action" onclick="window.App.checkWorkbookExercise('${wbrPartId}')">✅ Kiểm tra đáp án</button>
              <button class="btn-canvas-action" onclick="window.App.resetWorkbookExercise('${wbrPartId}')">↺ Làm lại</button>
            </div>`;
        }
        if (part.dialogues && part.photo_items) {
          workbookReadingHtml += `<div style="font-size: 11.5px; font-weight: 700; color: #1E293B; margin: 8px 0 6px;">Các đoạn hội thoại cần ghép:</div>`;
          part.dialogues.forEach(d => {
            const txt = d.lines.map(l => `${l.speaker}: ${l.hanzi} (${l.pinyin})`).join(' — ');
            workbookReadingHtml += `<div style="font-size: 12px; color: #334155; margin-bottom: 4px;">(${d.num}) ${txt}</div>`;
          });
          workbookReadingHtml += `<div style="font-size: 11.5px; font-weight: 700; color: #1E293B; margin: 10px 0 6px;">Tranh cần ghép với hội thoại:</div>`;
          workbookReadingHtml += `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px;">`;
          part.photo_items.forEach(p => {
            workbookReadingHtml += `
              <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px 10px;">
                ${p.image ? `<img src="/assets/${p.image}" alt="${p.image_desc_vi}" style="width: 100%; max-width: 200px; height: 140px; object-fit: contain; background: #F8FAFC; border-radius: 8px; display: block; margin-bottom: 6px;" loading="lazy">` : ''}
                <div style="font-size: 11.5px; color: #475569;">Tranh ${p.num}: ${p.image_desc_vi}</div>
                ${p.answer_confirmed ? `
                  <input type="text" class="wb-answer-input" data-answer="${p.answer_dialogue_num}" data-answer-detail="hội thoại (${p.answer_dialogue_num})" placeholder="Số hội thoại"
                    style="width: 100%; margin-top: 6px; text-align: center; font-size: 13px; font-weight: 800; color: #1E293B; border: 1px solid #CBD5E1; border-radius: 6px; padding: 4px 2px;" />
                  <button type="button" class="wb-check-one" style="margin-top: 4px; font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 6px; border: 1px solid #CBD5E1; background: #FFFFFF; color: #1E293B; cursor: pointer;" onclick="window.App.checkWorkbookItem(this)">✓ Kiểm tra</button>
                  <div class="wb-answer-feedback" style="font-size: 10.5px; margin-top: 2px; min-height: 13px;"></div>
                ` : `<div style="font-size: 12px; font-weight: 700; color: #B45309; margin-top: 6px;">→ chưa xác định rõ từ answer key (xem ghi chú)</div>`}
              </div>
            `;
          });
          workbookReadingHtml += `</div>`;
          workbookReadingHtml += `<div style="display: flex; gap: 8px; margin-top: 12px;">
              <button class="btn-canvas-action" onclick="window.App.checkWorkbookExercise('${wbrPartId}')">✅ Kiểm tra đáp án</button>
              <button class="btn-canvas-action" onclick="window.App.resetWorkbookExercise('${wbrPartId}')">↺ Làm lại</button>
            </div>`;
          if (part.answer_note_vi) {
            workbookReadingHtml += `<p style="font-size: 11px; color: #B45309; margin-top: 8px; line-height: 1.5;">⚠️ ${part.answer_note_vi}</p>`;
          }
        }
        workbookReadingHtml += `</div>`;
      });
    } else {
      workbookReadingHtml = `<div style="padding: 16px; color: var(--text-muted);">Sách bài tập (Workbook) chưa có mục 阅读 (Reading) riêng cho bài này.</div>`;
    }

    let phoneticsDrillsHtml = '';
    if (pd) {
      phoneticsDrillsHtml += `<p style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 12px;">📎 ${pd.source_note}</p>`;
      if (pd.monosyllabic_drill) {
        const md = pd.monosyllabic_drill;
        const trackSrc = lessonAudioBase && md.audio_track ? `${lessonAudioBase}/workbook/${md.audio_track}.mp3` : null;
        phoneticsDrillsHtml += `
          <div class="tb-block tb-block--blue">
            <div class="tb-block-top-rule"></div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">
              <span style="font-size: 12.5px; font-weight: 800; color: #1E293B;">${md.instruction_vi}</span>
              ${trackSrc ? `<audio controls preload="none" style="height: 32px;" src="${trackSrc}"></audio>` : ''}
            </div>
            ${md.rows.map(row => `
              <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px;">
                ${row.map(s => `<span style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 6px; padding: 4px 10px; font-weight: 700; color: #1E293B; font-size: 13px;">${s}</span>`).join('')}
              </div>
            `).join('')}
          </div>
        `;
      }
      if (pd.disyllabic_drill) {
        const dd = pd.disyllabic_drill;
        const trackSrc = lessonAudioBase && dd.audio_track ? `${lessonAudioBase}/workbook/${dd.audio_track}.mp3` : null;
        phoneticsDrillsHtml += `
          <div class="tb-block tb-block--green">
            <div class="tb-block-top-rule"></div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">
              <span style="font-size: 12.5px; font-weight: 800; color: #1E293B;">${dd.instruction_vi}</span>
              ${trackSrc ? `<audio controls preload="none" style="height: 32px;" src="${trackSrc}"></audio>` : ''}
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 8px;">
              ${dd.words.map(w => `<span style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 6px; padding: 4px 10px; font-weight: 700; color: #1E293B; font-size: 13px;">${w}</span>`).join('')}
            </div>
          </div>
        `;
      }
    }

    // Vietnamese names for the basic Hanzi stroke types (笔画), used to
    // annotate Section 6's stroke-tracing and stroke-order cards.
    const strokeNameViMap = {
      héng: 'nét ngang', shù: 'nét sổ', piě: 'nét phẩy', diǎn: 'nét chấm',
      nà: 'nét mác', tí: 'nét hất', gōu: 'nét móc', zhé: 'nét gãy',
      wān: 'nét cong', hénggōu: 'nét ngang móc', shùgōu: 'nét sổ móc',
      héngzhé: 'nét ngang gãy', shùzhé: 'nét sổ gãy',
    };

    let workbookWritingHtml = '';
    if (we) {
      workbookWritingHtml += `<p style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 12px;">📎 ${we.source_note}</p>`;
      if (we.stroke_tracing) {
        workbookWritingHtml += `
          <div class="tb-block tb-block--navy">
            <div class="tb-block-top-rule"></div>
            <div style="font-size: 12.5px; font-weight: 800; color: #1E293B; margin-bottom: 8px;">${we.stroke_tracing.instruction_vi}</div>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px;">
              ${we.stroke_tracing.items.map(it => `
                <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                  <div style="font-size: 16px; color: #1E293B; font-weight: 800;">${it.stroke_symbol}</div>
                  <div style="font-size: 10.5px; color: var(--blue-primary); font-weight: 700;">${it.stroke_name_pinyin}</div>
                  <div style="font-size: 10px; color: var(--text-muted); margin-bottom: 4px;">${strokeNameViMap[it.stroke_name_pinyin] || ''}</div>
                  <div style="font-family: var(--font-chinese); font-size: 18px; font-weight: 800; color: #1E293B;">
                    ${it.characters.map(ch => `<span style="cursor: pointer; border-bottom: 1px dashed var(--blue-primary);" title="Xem mô phỏng nét vẽ" onclick="window.App.showStrokeOrderModal('${ch}')">${ch}</span>`).join(' · ')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
      if (we.single_component_characters) {
        workbookWritingHtml += `
          <div class="tb-block tb-block--purple">
            <div class="tb-block-top-rule"></div>
            <div style="font-size: 12.5px; font-weight: 800; color: #1E293B; margin-bottom: 8px;">${we.single_component_characters.instruction_vi}</div>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 8px;">
              ${we.single_component_characters.items.map(it => `
                <div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px 10px; text-align: center;">
                  <button class="audio-play-btn" style="width: 20px; height: 20px; font-size: 9px; float: right;" onclick="window.App.playAudio('${it.hanzi}')">🔊</button>
                  <div style="font-family: var(--font-chinese); font-size: 24px; font-weight: 800; color: var(--coral-primary); cursor: pointer;" title="Xem mô phỏng nét vẽ" onclick="window.App.showStrokeOrderModal('${it.hanzi}')">${it.hanzi}</div>
                  <div style="font-size: 12px; color: var(--blue-primary); font-weight: 700;">${it.pinyin}</div>
                  <div style="font-size: 10.5px; color: var(--text-muted);">${it.meaning_vi}</div>
                  <button class="btn-canvas-action" style="font-size: 10px; padding: 3px 8px; margin-top: 4px;" onclick="window.App.showStrokeOrderModal('${it.hanzi}')">▶ Mô phỏng nét vẽ</button>
                  ${(it.stroke_order || []).length ? `
                    <div style="display: flex; justify-content: center; align-items: center; gap: 3px; margin-top: 6px; flex-wrap: wrap;">
                      ${it.stroke_order.map((s, i) => `
                        ${i > 0 ? '<span style="font-size: 9px; color: #CBD5E1;">→</span>' : ''}
                        <span style="font-family: var(--font-chinese); font-size: 13px; font-weight: 700; color: #475569; background: #F1F5F9; border-radius: 4px; padding: 1px 4px;">${s}</span>
                      `).join('')}
                    </div>
                    <div style="font-size: 9.5px; color: var(--text-muted); margin-top: 2px;">Thứ tự nét: ${it.stroke_order.length} bước</div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
    } else {
      workbookWritingHtml = `<div style="padding: 16px; color: var(--text-muted);">Sách bài tập (Workbook) chưa có mục 汉字 (Characters) riêng cho bài này.</div>`;
    }

    // Flat list of every character in the Workbook writing section, for the
    // "in cả danh sách" button below — dedupe since stroke_tracing items can
    // repeat a character already listed in single_component_characters.
    const workbookWritingChars = [];
    if (we) {
      (we.stroke_tracing?.items || []).forEach((it) => {
        (it.characters || []).forEach((ch) => {
          const v = vocabList.find(v => v.hanzi === ch) || {};
          workbookWritingChars.push({ char: ch, pinyin: v.pinyin || '', meaning: App.mean(v) });
        });
      });
      (we.single_component_characters?.items || []).forEach((it) => {
        workbookWritingChars.push({ char: it.hanzi, pinyin: it.pinyin || '', meaning: it.meaning_vi || '' });
      });
    }
    const uniqueWorkbookWritingChars = workbookWritingChars.filter(
      (c, idx) => workbookWritingChars.findIndex((c2) => c2.char === c.char) === idx
    );

    // Section 3 "Mẫu câu thường dùng trong lớp" (课堂用语 / Classroom
    // Expressions) — real content found on Textbook p.6 (right after Lesson
    // 1's Pinyin chapter), a single fixed box with ONE audio track (01-9)
    // covering all 5 phrases (book doesn't give each phrase its own track).
    // `lesson.classroomExpressions` shape: {source_note, audio_track, phrases:
    // [{hanzi, pinyin, meaning_en, meaning_vi}]}. Honest empty state kept as
    // fallback for any lesson where this hasn't been wired yet.
    const classroomExpr = lesson.classroomExpressions || null;
    let classroomExpressionsHtml = '';
    if (classroomExpr && (classroomExpr.phrases || []).length) {
      const ceAudioSrc = lessonAudioBase && classroomExpr.audio_track
        ? `${lessonAudioBase}/${classroomExpr.audio_track}.mp3` : null;
      classroomExpressionsHtml += `
        <p style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 10px;">📎 ${classroomExpr.source_note || ''}</p>
        <div class="tb-note-card">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
          ${ceAudioSrc
            ? `<audio controls preload="none" style="height: 32px;" src="${ceAudioSrc}"></audio><span style="font-size: 11px; color: var(--text-muted); font-weight: 700;">${classroomExpr.audio_track}</span>`
            : ''}
        </div>
      `;
      classroomExpr.phrases.forEach((p) => {
        classroomExpressionsHtml += `
          <div class="tb-note-row" style="display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap;">
            <div style="font-family: var(--font-chinese); font-weight: 800; font-size: 16px; color: #1E293B; min-width: 90px;">${p.hanzi}</div>
            ${showPinyin && p.pinyin ? `<div style="font-size: 12px; color: var(--blue-primary); font-weight: 600; min-width: 90px;">${p.pinyin}</div>` : ''}
            ${showEn && p.meaning_en ? `<div style="font-size: 12px; color: #2563EB;">${p.meaning_en}</div>` : ''}
            ${showVi && p.meaning_vi ? `<div style="font-size: 12px; color: #475569;">${p.meaning_vi}</div>` : ''}
          </div>
        `;
      });
      classroomExpressionsHtml += `</div>`;
    } else {
      classroomExpressionsHtml = `
        <div style="padding: 16px; color: var(--text-muted); background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 12px;">
          ⚠️ Bài học này không có mẫu câu lớp học riêng (课堂用语 chỉ xuất hiện ở các bài hội thoại của giáo trình HSK).
        </div>
      `;
    }

    // Build Main Body HTML with the 6 restructured sections — each one still
    // maps to a real part of the 2 source books (Textbook + Workbook), just
    // regrouped; no section here was invented without a book source behind
    // it (Section 3 is the one honest exception, and it says so above).
    let mainBodyHtml = `
      <!-- Section 1: Bài học (Textbook: dialogues[] + new_words[] + grammar_notes[],
           merging the old "Hội thoại & Từ vựng" and "Ngữ pháp" sections) -->
      ${this.tbLabel('课文', 'Text')}
      <div class="app-card" id="lesson-section-1" style="margin-bottom: 20px; scroll-margin-top: 90px;">
        <div class="lesson-sec-title">
          <img src="/assets/mascot/cheer.png" alt="" style="height:64px;width:auto;"> <span>1. Sách giáo khoa (${conversationsList.length} đoạn hội thoại · ${vocabList.length} từ mới)</span>
        </div>

        ${this.lessonObjectivesHtml ? this.lessonObjectivesHtml(lesson) : ''}
        <div class="lesson-sub-title"><img src="/assets/mascot/listening.png" alt="" style="height:46px;width:auto;"> <span>Hội thoại</span></div>
        ${dialoguesHtml}
        ${vocabListHtml}
        <a href="#/vocabulary" class="card-link-action" style="display: inline-block; margin-top: 4px;">Xem kho từ vựng →</a>

        ${vocabList.length ? '' : `<div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 16px 0 8px;">Ví dụ minh họa cho từ vựng</div>`}
        ${examplesSectionHtml}

        <div class="lesson-sub-title" style="margin-top: 22px; padding-top: 14px; border-top: 1px dashed #E2E8F0;"><img src="/assets/mascot/thinking.png" alt="" style="height:56px;width:auto;"> <span>Ngữ pháp trọng điểm</span></div>
        ${grammarHtml}
      </div>

      ${hasWb ? wbHtml : `
      <!-- Section 2: Phần ghép âm (Textbook pronunciation chapter + Workbook 语音 drills —
           unchanged content from the old "Ngữ âm" section, just renamed/moved) -->
      ${this.tbLabel('拼音', 'Pinyin')}
      <div class="lesson-pronounce-card" id="lesson-section-2" style="scroll-margin-top: 90px;">
        <div style="font-size: 16px; font-weight: 800; color: #1E293B; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
          <span>🔤</span> <span>2. Phần ghép âm</span>
        </div>
        <p style="font-size: 12.5px; color: var(--text-muted); margin-bottom: 14px;">Phân tích thanh mẫu, vận mẫu, thanh điệu và quy tắc biến âm thực tế.</p>

        <!-- Main Audio Bar -->
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 14px; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
          <div style="display: flex; align-items: center; gap: 14px;">
            <button class="audio-play-btn" onclick="window.App.playAudio('${lesson.titleZh}')">🔊</button>
            <div>
              <div style="font-family: var(--font-chinese); font-size: 20px; font-weight: 800; color: #1E293B;">${lesson.titleZh}</div>
              <div style="font-size: 13px; color: var(--blue-primary); font-weight: 700;">
                ${showPinyin ? lesson.titlePinyin : ''} • ${showVi ? lesson.titleVi : ''}
              </div>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 10px;">
            <button class="btn-canvas-action" onclick="window.App.playAudio('${lesson.titleZh}', 'zh-CN', 0.75)" title="Nghe tốc độ chậm">▶ 0.75x</button>
            <button class="btn-canvas-action" onclick="window.App.playAudio('${lesson.titleZh}', 'zh-CN', 1.0)" title="Nghe tốc độ chuẩn">▶ 1.0x</button>
            <button class="btn-mic-record" style="width: 36px; height: 36px; font-size: 16px;" onclick="window.App.togglePinyinRecord()" title="Thu âm luyện phát âm">🎙️</button>
          </div>
        </div>

        <!-- Tone Rule Explanation Box -->
        <div style="background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 12px; padding: 14px; margin-bottom: 14px;">
          <div style="font-size: 13.5px; font-weight: 800; color: #1D4ED8; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
            <span>⚠️</span> <span>${toneRuleTitle}</span>
          </div>
          <div style="font-size: 12.5px; color: #1E3A8A; line-height: 1.6;">
            ${toneRuleContent}
          </div>
        </div>

        <!-- Syllables Breakdown -->
        <div class="syllables-subgrid">
          ${syllablesHtml}
          <div class="syllable-box" style="background: #F0FDF4; border-color: #BBF7D0;">
            <div style="font-size: 11px; font-weight: 700; color: #166534; margin-bottom: 2px;">Luyện phát âm câu</div>
            <button class="btn-mic-record" style="width: 40px; height: 40px; font-size: 18px; margin: 4px 0; background: #16A34A;" onclick="window.App.togglePinyinRecord()">🎙️</button>
            <div style="font-size: 10.5px; color: #15803D; font-weight: 600;">Nhấn để nói "${lesson.titlePinyin}"</div>
          </div>
        </div>

        ${lesson.pronunciation ? `
        <!-- Real textbook pronunciation content (Chinese Syllables chapter) -->
        <div style="margin-top: 16px; padding-top: 14px; border-top: 1px dashed #E2E8F0;">
          ${(lesson.pronunciation.initials_table || []).length ? `
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <div style="font-size: 13px; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 8px;"><span class="tb-block-badge">1</span> 🔤 Bảng Thanh mẫu (Initials) &amp; Vận mẫu (Finals) — trích sách</div>
              ${lessonAudioBase && lesson.pronunciation.initials_finals_audio_track
                ? `<audio controls preload="none" style="height: 28px;" src="${lessonAudioBase}/${lesson.pronunciation.initials_finals_audio_track}.mp3"></audio>` : ''}
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px;">
              <div>
                <div style="font-size: 11.5px; font-weight: 700; color: #1D4ED8; margin-bottom: 4px;">声母 Initials (1)</div>
                <table class="tb-table">
                  ${lesson.pronunciation.initials_table.map(row => `
                    <tr>
                      ${row.map(c => `<td>${c}</td>`).join('')}
                    </tr>
                  `).join('')}
                </table>
              </div>
              <div>
                <div style="font-size: 11.5px; font-weight: 700; color: #1D4ED8; margin-bottom: 4px;">韵母 Finals (1)</div>
                <table class="tb-table">
                  ${lesson.pronunciation.finals_table.map(row => `
                    <tr>
                      ${row.map(c => `<td>${c}</td>`).join('')}
                    </tr>
                  `).join('')}
                </table>
              </div>
            </div>
          ` : ''}
          ${(lesson.pronunciation.tone_diagrams || []).length ? `
            <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin-bottom: 6px; display: flex; align-items: center; gap: 8px;"><span class="tb-block-badge">2</span> 🎵 汉语的声调 — 4 Thanh điệu cơ bản (trích sách)</div>
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px;">
              ${lesson.pronunciation.tone_diagrams.map(t => `
                <div class="tb-tone-card">
                  <img src="${t.image}" alt="Thanh ${t.tone} - ${t.contour}" />
                  <div style="font-weight: 800; color: var(--blue-primary); font-size: 14px;">${t.syllable} <span style="font-family: var(--font-chinese);">${t.hanzi}</span></div>
                  <div style="font-size: 10.5px; color: var(--text-muted);">${t.meaning_vi}</div>
                  <div style="font-size: 10px; color: #94A3B8; margin-top: 2px;">Thanh ${t.tone} (${t.contour})</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${(lesson.pronunciation.reading_practice_table || []).length ? `
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <div style="font-size: 13px; font-weight: 800; color: #1E293B;">📣 朗读下列音节 — Đọc và chú ý sự khác biệt thanh điệu (trích sách)</div>
              ${lessonAudioBase && lesson.pronunciation.reading_practice_table_audio_track
                ? `<audio controls preload="none" style="height: 28px;" src="${lessonAudioBase}/${lesson.pronunciation.reading_practice_table_audio_track}.mp3"></audio>` : ''}
            </div>
            <table class="tb-table">
              ${lesson.pronunciation.reading_practice_table.map(row => `
                <tr>
                  ${row.map(s => `<td>${s}</td>`).join('')}
                </tr>
              `).join('')}
            </table>
          ` : ''}
          <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin-bottom: 6px; display: flex; align-items: center; gap: 8px;">${lesson.pronunciation.syllable_structure || lesson.pronunciation.syllable_table_image ? '<span class="tb-block-badge">3</span>' : ''} 📘 ${lesson.pronunciation.syllable_structure ? '汉语的音节 — Cấu trúc âm tiết' : ''}</div>
          ${lesson.pronunciation.syllable_table_image ? `<img src="${lesson.pronunciation.syllable_table_image}" alt="Bảng cấu trúc âm tiết (trích sách)" style="max-width: 100%; display: block; margin-bottom: 10px; border-radius: 8px;" />` : ''}
          ${lesson.pronunciation.syllable_structure ? `<p style="font-size: 12.5px; color: #475569; line-height: 1.6; margin-bottom: 12px;">${lesson.pronunciation.syllable_structure}</p>` : ''}
          ${(lesson.pronunciation.monosyllabic_practice || []).length ? (() => {
            const src = lessonAudioBase && lesson.pronunciation.monosyllabic_practice_audio_track
              ? `${lessonAudioBase}/${lesson.pronunciation.monosyllabic_practice_audio_track}.mp3` : null;
            return `
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <div style="font-size: 12px; font-weight: 700; color: #1E293B;">看图片，朗读下列单音节词语 — Luyện đọc âm tiết đơn (trích sách):</div>
              ${src ? `<audio controls preload="none" style="height: 28px;" src="${src}"></audio>` : ''}
            </div>
            <div class="tb-syllable-grid">
              ${lesson.pronunciation.monosyllabic_practice.map(s => `
                <div class="tb-tone-card clickable" style="position: relative;" onclick="window.App.playAudio('${s.hanzi || s.pinyin}')" title="Bấm để nghe phát âm">
                  ${s.image ? `<img src="${s.image}" alt="${s.meaning_vi}" loading="lazy">` : ''}
                  <div style="font-family: var(--font-chinese); font-weight: 700; font-size: 13px; color: #1E293B;">${s.hanzi || ''}</div>
                  <div style="font-weight: 800; color: var(--blue-primary); font-size: 14px;">${s.pinyin}</div>
                  <div style="font-size: 10.5px; color: var(--text-muted);">${s.meaning_vi}</div>
                  <span style="position: absolute; top: 4px; right: 4px; font-size: 11px;">🔊</span>
                </div>
              `).join('')}
            </div>`;
          })() : ''}
          ${(lesson.pronunciation.disyllabic_practice || []).length ? (() => {
            const src = lessonAudioBase && lesson.pronunciation.disyllabic_practice_audio_track
              ? `${lessonAudioBase}/${lesson.pronunciation.disyllabic_practice_audio_track}.mp3` : null;
            return `
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <div style="font-size: 12px; font-weight: 700; color: #1E293B;">看图片，朗读下列双音节词语 — Luyện đọc âm tiết đôi (trích sách):</div>
              ${src ? `<audio controls preload="none" style="height: 28px;" src="${src}"></audio>` : ''}
            </div>
            <div class="tb-syllable-grid">
              ${lesson.pronunciation.disyllabic_practice.map(s => `
                <div class="tb-tone-card clickable" style="position: relative;" onclick="window.App.playAudio('${s.hanzi || s.pinyin}')" title="Bấm để nghe phát âm">
                  ${s.image ? `<img src="${s.image}" alt="${s.meaning_vi}" loading="lazy">` : ''}
                  <div style="font-family: var(--font-chinese); font-weight: 700; font-size: 13px; color: #1E293B;">${s.hanzi || ''}</div>
                  <div style="font-weight: 800; color: var(--blue-primary); font-size: 14px;">${s.pinyin}</div>
                  <div style="font-size: 10.5px; color: var(--text-muted);">${s.meaning_vi}</div>
                  <span style="position: absolute; top: 4px; right: 4px; font-size: 11px;">🔊</span>
                </div>
              `).join('')}
            </div>`;
          })() : ''}
          ${lesson.pronunciation.tone_sandhi_note ? `
            <div style="background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px;">
              <div style="font-size: 12px; font-weight: 800; color: #92400E; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;"><span class="tb-block-badge">4</span> 两个三声音节的连读变调 — Quy tắc biến điệu (trích sách)</div>
              ${lesson.pronunciation.tone_sandhi_table_image ? `<img src="${lesson.pronunciation.tone_sandhi_table_image}" alt="Bảng biến điệu thanh 3 + thanh 3 (trích sách)" style="max-width: 100%; display: block; margin-bottom: 8px; border-radius: 8px;" />` : ''}
              <p style="font-size: 12px; color: #78350F; line-height: 1.6;">${lesson.pronunciation.tone_sandhi_note}</p>
              ${(lesson.pronunciation.tone_sandhi_examples || []).map(e => `
                <div style="font-size: 12px; color: #92400E; margin-top: 4px;">• ${e.pair} → <b>${e.read_as}</b></div>
              `).join('')}
              ${(lesson.pronunciation.tone_sandhi_reading_practice || []).length ? (() => {
                const src = lessonAudioBase && lesson.pronunciation.tone_sandhi_reading_practice_audio_track
                  ? `${lessonAudioBase}/${lesson.pronunciation.tone_sandhi_reading_practice_audio_track}.mp3` : null;
                return `
                <div style="display: flex; align-items: center; justify-content: space-between; margin: 10px 0 6px;">
                  <div style="font-size: 11.5px; font-weight: 700; color: #92400E;">朗读下列词语 — Luyện đọc (trích sách):</div>
                  ${src ? `<audio controls preload="none" style="height: 26px;" src="${src}"></audio>` : ''}
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                  ${lesson.pronunciation.tone_sandhi_reading_practice.map(w => `
                    <span style="background: #fff; border: 1px solid #FDE68A; border-radius: 6px; padding: 3px 9px; font-weight: 700; color: #92400E; font-size: 12.5px;">${w}</span>
                  `).join('')}
                </div>`;
              })() : ''}
            </div>
          ` : ''}
          ${lesson.pronunciation.source_note ? `<p style="font-size: 10.5px; color: var(--text-muted); margin-top: 10px;">📎 ${lesson.pronunciation.source_note}</p>` : ''}
        </div>
        ` : ''}

        ${pd ? `
        <div style="margin-top: 16px; padding-top: 14px; border-top: 1px dashed #E2E8F0;">
          <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin-bottom: 6px;">📗 Bài tập ngữ âm trích từ sách Bài tập (Workbook)</div>
          ${phoneticsDrillsHtml}
        </div>
        ` : ''}
      </div>

`}

      ${exHtml}

      ${hasWb ? '' : `
      <!-- Section 3: Mẫu câu thường dùng trong lớp (NEW — see classroomExpressionsHtml
           note above: genuinely searched, not found in either source book, honest
           empty state shown instead of fabricated content) -->
      ${this.tbLabel('课堂用语', 'Classroom Expressions')}
      <div class="app-card" id="lesson-section-3" style="margin-bottom: 20px; scroll-margin-top: 90px;">
        <div style="font-size: 16px; font-weight: 800; color: #1E293B; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
          <span>🗣️</span> <span>3. Mẫu câu thường dùng trong lớp</span>
        </div>
        <p style="font-size: 12px; color: var(--text-muted); margin-bottom: 12px;">课堂用语 — Các câu giao tiếp thường dùng giữa giáo viên và học viên trong lớp học (áp dụng chung cho mọi bài học, không riêng bài này).</p>
        ${classroomExpressionsHtml}
      </div>

      <!-- Section 4: Chữ Hán (interactive canvas + StrokeOrder.com GIF + bộ thủ +
           related words — the character/radical/stroke-order part of the old
           "Hán tự & Luyện viết" section, WITHOUT the writing-practice-sheet part,
           which moved to Section 6) -->
      ${this.tbLabel('汉字', 'Characters')}
      <div class="app-card" id="lesson-section-4" style="margin-bottom: 20px; scroll-margin-top: 90px;">
        <div class="card-header-row">
          <div>
            <div style="font-size: 16px; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 8px;">
              <span>🈷️</span> <span>4. Chữ Hán (Chữ ${activeCharData.char} - ${activeCharData.strokes} nét)</span>
            </div>
            <p style="font-size: 12px; color: var(--text-muted);">Chuẩn nét bút StrokeOrder.com & Chiết tự phân tích Pleco: ${activeCharData.decomposition}</p>
          </div>
          <div class="subnav-tabs" style="margin-bottom: 0;">
            ${hanziTabsHtml}
          </div>
        </div>

        <div style="display: flex; gap: 24px; align-items: center; margin-top: 14px; flex-wrap: wrap;">
          <!-- Left: Big Mizige Animation -->
          <div class="canvas-wrapper" style="width: 170px; height: 170px;">
            <div class="mizige-background"></div>
            <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: var(--font-chinese); font-size: 110px; font-weight: 900; color: #94A3B8;">${activeCharData.char}</div>
            <canvas id="hanzi-writing-canvas" width="170" height="170" class="interactive-canvas"></canvas>
          </div>

          <!-- Right: Stroke Controller -->
          <div style="flex: 1; min-width: 260px; display: flex; flex-direction: column; gap: 10px;">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <span style="font-size: 12.5px; font-weight: 700; color: #1E293B;">Nét bút:</span>
              ${strokeStepsMiniHtml}
            </div>

            <div style="font-size: 12px; color: #475569; background: #F8FAFC; padding: 8px 12px; border-radius: 8px;">
              <b>Bộ thủ:</b> ${activeCharData.radical} &nbsp;•&nbsp; <b>Hán-Việt:</b> ${activeCharData.hanviet}
            </div>

            <button class="btn-primary-cta" style="padding: 8px 16px; font-size: 13px; justify-content: center; background: var(--blue-primary);" onclick="window.App.animateStrokeOrder('${activeCharData.char}')">▶ Phát mô phỏng nét vẽ</button>

            <div style="display: flex; gap: 10px; margin-top: 4px;">
              <button class="btn-canvas-action btn-canvas-primary" style="flex: 1; justify-content: center;" onclick="window.App.initWritingCanvas()">✏️ Tự luyện viết trên ô</button>
              <button class="btn-canvas-action" style="flex: 1; justify-content: center;" onclick="window.App.clearWritingCanvas()">🗑️ Xóa nét</button>
            </div>
            <button class="btn-canvas-action" style="justify-content: center;" onclick="window.App.printWritingSheet('${activeCharData.char}', '${activeCharData.pinyin || ''}', '${(activeCharData.meaning || '').replace(/'/g, "&apos;")}')">🖨️ In phiếu tập viết (A4)</button>
          </div>
        </div>

        <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 18px 0 8px; padding-top: 14px; border-top: 1px dashed #E2E8F0; display: flex; align-items: center; justify-content: space-between;">
          <span>🌐 Video mô phỏng nét vẽ — StrokeOrder.com</span>
        </div>
        <div style="border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; background: #FFFFFF; display: flex; justify-content: center; padding: 10px;">
          <img
            id="strokeorder-gif"
            data-char="${activeCharData.char}"
            src="https://www.strokeorder.com/assets/bishun/animation/${activeCharData.char.codePointAt(0)}.gif"
            alt="Video mô phỏng nét vẽ chữ ${activeCharData.char}"
            style="width: 220px; height: 220px; display: block; border-radius: 8px;"
            loading="lazy"
          />
        </div>
        <p style="font-size: 10.5px; color: var(--text-muted); margin: 6px 0 0;">Nguồn ngoài: strokeorder.com — chỉ để minh họa tham khảo, không phải nội dung do HanziiNextGen biên soạn.</p>

        <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 18px 0 8px; padding-top: 14px; border-top: 1px dashed #E2E8F0;">🔗 Từ vựng dùng chữ ${activeCharData.char}</div>
        ${
          (activeCharData.relatedWords || []).length
            ? `<div style="display: flex; flex-wrap: wrap; gap: 8px;">${activeCharData.relatedWords.map((w) => `
                <div style="padding: 8px 12px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; min-width: 100px;">
                  <div style="font-family: var(--font-chinese); font-size: 16px; font-weight: 800; color: #1E293B;">${w.hanzi}</div>
                  <div style="font-size: 11px; color: var(--blue-primary); font-weight: 700;">${w.pinyin || ''}</div>
                  <div style="font-size: 11px; color: #475569;">${App.mean(w)}</div>
                </div>
              `).join('')}</div>`
            : `<p style="font-size: 12px; color: var(--text-muted);">Chưa tìm thấy từ vựng nào khác dùng chữ này trong chương trình học.</p>`
        }
      </div>

`}

      ${hasWb ? '' : `
      <!-- Section 5: Bài tập (Workbook: 听力 + 阅读 parts, merging the old
           "Luyện nghe" and "Luyện đọc" sections) -->
      ${this.tbLabel('练习', 'Exercises')}
      <div class="app-card" id="lesson-section-5" style="margin-bottom: 20px; scroll-margin-top: 90px;">
        <div style="font-size: 16px; font-weight: 800; color: #1E293B; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
          <span>📝</span> <span>5. Bài tập</span>
        </div>

        <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 10px 0 8px;">🎧 Luyện nghe</div>
        <p style="font-size: 12px; color: var(--text-muted); margin-bottom: 4px;">Trước tiên, nghe lại các đoạn hội thoại gốc của bài:</p>
        ${listeningSectionHtml}
        <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 16px 0 8px;">Bài tập nghe trích từ sách Bài tập (Workbook)</div>
        ${workbookListeningHtml}

        <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 18px 0 8px; padding-top: 14px; border-top: 1px dashed #E2E8F0;">📖 Luyện đọc</div>
        <p style="font-size: 12px; color: var(--text-muted); margin-bottom: 12px;">Bài tập đọc hiểu trích từ sách Bài tập (Workbook).</p>
        ${workbookReadingHtml}
      </div>

`}

      ${hasWb ? '' : `
      <!-- Section 6: Luyện viết (stroke-order practice sheets from
           writingPractice + writingExercises — the writing-practice-sheet part
           of the old "Hán tự & Luyện viết" section) -->
      ${this.tbLabel('写字', 'Writing')}
      <div class="app-card" id="lesson-section-6" style="margin-bottom: 20px; scroll-margin-top: 90px;">
        <div style="font-size: 16px; font-weight: 800; color: #1E293B; margin-bottom: 4px; display: flex; align-items: center; gap: 8px;">
          <span>✍️</span> <span>${hasWb ? 5 : 6}. Luyện viết</span>
        </div>
        <p style="font-size: 12px; color: var(--text-muted); margin-bottom: 12px;">Trang tập viết và bài tập viết chữ Hán — dùng kèm ô luyện viết tương tác và video StrokeOrder.com ở mục 4 cho mọi chữ chưa có trang tập viết riêng.</p>

        <div style="font-size: 13px; font-weight: 800; color: #1E293B; margin: 10px 0 8px;">📝 Trang tập viết (trích TẬP VIẾT - Giáo trình chuẩn HSK1)</div>
        ${writingSectionHtml}

        <div style="display: flex; align-items: center; justify-content: space-between; margin: 18px 0 8px; padding-top: 14px; border-top: 1px dashed #E2E8F0; flex-wrap: wrap; gap: 8px;">
          <span style="font-size: 13px; font-weight: 800; color: #1E293B;">📗 Bài tập chữ Hán trích từ sách Bài tập (Workbook)</span>
          ${uniqueWorkbookWritingChars.length ? `
            <button class="btn-canvas-action" onclick='window.App.printWritingSheetMulti(${JSON.stringify(uniqueWorkbookWritingChars).replace(/'/g, "&apos;")})'>🖨️ In cả danh sách (${uniqueWorkbookWritingChars.length} chữ, A4)</button>
          ` : ''}
        </div>
        ${workbookWritingHtml}
      </div>
`}
    `;

    // Persistent lesson-identity "page chrome" + orange lesson-header block
    // (textbook p.2/p.28: huge white lesson number on an orange rectangle,
    // Pinyin/Chinese/English title stacked beside it, dashed orange rule
    // underneath) — the web-page analogue of the book's running header +
    // page furniture. Generic: driven entirely by lesson.id/titlePinyin/
    // titleZh/titleEn, so it works for any lesson, not just hsk1-l1.
    const tbLessonNum = lessonIdMatch ? lessonIdMatch[2] : (lesson.lessonNo || (/-l(\d+)$/i.exec(lesson.id || '') || [])[1] || '?');
    const tbHeaderEn = lesson.titleEn || (lesson.titleVi || '').replace(/^Bài\s*\d+\s*:\s*/i, '').replace(/\(.*?\)/g, '').trim();

    container.innerHTML = `
      <!-- Breadcrumb -->
      <div style="font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 12px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
        <button type="button" class="btn-canvas-action" style="font-size: 12px; padding: 4px 12px; cursor: pointer;" onclick="window.App.goToUnit('${lesson.unitId}')">← Quay lại</button>
        <a href="#/curriculum" style="cursor: pointer; position: relative; z-index: 2;">🏠 Học</a>
        <span>></span>
        <a href="javascript:void(0)" style="cursor: pointer; position: relative; z-index: 2; color: var(--blue-primary); text-decoration: underline;" onclick="window.App.goToUnit('${lesson.unitId}')" title="Về phần tương ứng trong lộ trình học">${(window.App.findCurriculumUnit(lesson.unitId) || {}).unit?.titleVi || lesson.unitId || 'Giáo trình'}</a>
        <span>></span>
        <span style="color: var(--blue-primary);">${lesson.titleVi || lesson.titleZh}</span>
        ${((this.progress && this.progress.completedIds) || []).includes(lesson.id) ? '<span style="background: #10B981; color: #FFFFFF; border-radius: 9999px; padding: 2px 10px; font-size: 11px;">✓ Đã hoàn thành — đang học lại</span>' : ''}
      </div>

      <!-- Textbook-style page chrome + orange lesson-header block -->
      <div class="tb-page-chrome">
        <span class="tb-logo-mark">HSK</span>
        <span>${(lesson.id || '').toUpperCase().split('-')[0] || 'HSK'} · Bài ${tbLessonNum}: ${lesson.titleZh}</span>
      </div>
      <div class="tb-header">
        <div class="tb-header-numwrap">
          <span class="tb-header-tag">${(lesson.id || '').toUpperCase().split('-')[0] || 'HSK'}</span>
          <div class="tb-header-num">${tbLessonNum}</div>
        </div>
        <div class="tb-header-divider"></div>
        <div class="tb-header-meta">
          <div class="tb-header-pinyin">${lesson.titlePinyin || ''}</div>
          <div class="tb-header-zh">${lesson.titleZh}</div>
          ${tbHeaderEn ? `<div class="tb-header-en">${tbHeaderEn}</div>` : ''}
        </div>
        <img class="tb-header-mascot" src="/assets/mascot/learning.png" alt="">
      </div>
      <div class="tb-header-rule"></div>

      <!-- Top Header Card -->
      <div class="lesson-detail-header-card">
        <div style="display: flex; align-items: center; gap: 16px;">
          <img src="/assets/mascot/learning.png" alt="" style="height:56px;width:auto;">
          <div>
            <h1 style="font-size: 22px; font-weight: 800; color: #1E293B;">${lesson.titleVi || lesson.titleZh}</h1>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 20px;">
          <div>
            <div style="display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 700; color: var(--text-muted); margin-bottom: 4px;">
              <span>Tiến độ bài học</span>
              <span style="color: var(--blue-primary);">${Math.round((this.activeLessonStep / (this._lessonSteps || 6)) * 100)}%</span>
            </div>
            <div style="width: 140px; height: 6px; background: #E2E8F0; border-radius: 9999px; overflow: hidden;">
              <div style="width: ${(this.activeLessonStep / (this._lessonSteps || 6)) * 100}%; height: 100%; background: #10B981; border-radius: 9999px;"></div>
            </div>
          </div>

          <div style="display: flex; gap: 6px;">
            <button class="btn-canvas-action" style="padding: 6px 10px;" onclick="window.App.prevLessonBlock()">←</button>
            <button class="btn-canvas-action" style="padding: 6px 10px;" onclick="window.App.nextLessonBlock()">→</button>
          </div>

          <div style="font-size: 12px; color: var(--text-muted);">
            ⏱️ Thời lượng: <b>~ 25 phút</b>
          </div>
        </div>
      </div>

      <!-- 6-Section Top Navigation Strip -->
      <div class="lesson-12steps-strip">
        ${stepsStripHtml}
      </div>

      <!-- Lesson Layout (sidebar panel hidden per user request) -->
      <div class="lesson-layout-grid lesson-layout-grid--single">
        <div>
          ${mainBodyHtml}
        </div>
      </div>

      <!-- Fixed Bottom Floating Bar -->
      <div class="bottom-floating-bar">
        <button class="btn-canvas-action" onclick="window.App.prevLessonBlock()">← Bước trước</button>
        <div style="display: flex; align-items: center; gap: 12px;">
          <img src="/assets/mascot/${this.activeLessonStep >= (this._lessonSteps || 6) ? 'success' : this.activeLessonStep * 2 >= (this._lessonSteps || 6) ? 'cheer' : 'practice'}.png" alt="" style="height:44px;width:auto;">
          <span style="font-size: 13px; font-weight: 700; color: #1E293B;">${this.activeLessonStep} / ${this._lessonSteps || 6}</span>
          <div style="width: 160px; height: 6px; background: #E2E8F0; border-radius: 9999px; overflow: hidden;">
            <div style="width: ${(this.activeLessonStep / (this._lessonSteps || 6)) * 100}%; height: 100%; background: var(--blue-primary); border-radius: 9999px;"></div>
          </div>
        </div>
        <button class="btn-primary-cta" style="background: var(--blue-primary);" onclick="window.App.nextLessonBlock()">Tiếp tục →</button>
      </div>
    `;

    this.renderVocabPanel();
    setTimeout(() => this.initWritingCanvas(), 100);
  },


  // ============================================================
  // VOCABULARY PANEL (danh sách từ + chi tiết + nét viết) — bài học, bước 1
  // ============================================================
  _vpKey(suffix) {
    const l = this.activeLesson || {};
    return `hx-vp-${suffix}-${(this.user && this.user.username) || 'u'}-${l.id}`;
  },
  _vpLoad(suffix, fallback) {
    try { const v = localStorage.getItem(this._vpKey(suffix)); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  },
  _vpSave(suffix, value) {
    try { localStorage.setItem(this._vpKey(suffix), JSON.stringify(value)); } catch (e) { /* bộ nhớ trình duyệt bị chặn: bỏ qua */ }
  },

  vp: { filter: 'all', tab: 'examples', sel: 0, lessonId: null, charIdx: 0 },

  renderVocabPanel() {
    const host = document.getElementById('vocab-panel');
    const lesson = this.activeLesson;
    if (!host || !lesson) return;
    const words = lesson.vocabList || [];
    if (!words.length) return;
    if (this.vp.lessonId !== lesson.id) this.vp = { filter: 'all', tab: 'examples', sel: 0, lessonId: lesson.id, charIdx: 0 };

    const learned = new Set(this._vpLoad('learned', []));
    const favs = new Set(this._vpLoad('fav', []));
    const notes = this._vpLoad('notes', {});
    const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const meaningOf = (w) => App.mean(w);
    const isLearned = (w) => learned.has(w.id);

    const counts = { all: words.length, learn: words.filter(w => !isLearned(w)).length, review: words.filter(isLearned).length };
    const shown = words
      .map((w, i) => ({ w, i }))
      .filter(({ w }) => this.vp.filter === 'all' || (this.vp.filter === 'learn' ? !isLearned(w) : isLearned(w)));
    if (!shown.some(x => x.i === this.vp.sel) && shown.length) this.vp.sel = shown[0].i;
    const cur = words[this.vp.sel] || words[0];
    const pct = Math.round((counts.review / words.length) * 100);
    const levelLabel = (lesson.id || '').split('-')[0].toUpperCase();

    const listHtml = shown.map(({ w, i }) => `
      <div class="vp-item ${i === this.vp.sel ? 'active' : ''} ${isLearned(w) ? 'learned' : ''}" onclick="window.App.vpSelect(${i})">
        <span class="vp-no">${i + 1}</span>
        <span class="vp-item-hanzi">${esc(w.hanzi)}</span>
        <span class="vp-item-pinyin">${esc(w.pinyin)}</span>
        <span class="vp-item-meaning" title="${esc(meaningOf(w))}">${esc(meaningOf(w))}</span>
        <button class="vp-spk" title="Play" onclick="event.stopPropagation(); window.App.playAudio('${esc(w.hanzi)}')">🔊</button>
      </div>`).join('') || `<div class="vp-empty">No words in this list.</div>`;

    const chars = Array.from(cur.hanzi || '').filter(ch => /[\u3400-\u9fff]/.test(ch));
    const tags = [levelLabel, cur.pos ? cur.pos : null].filter(Boolean).map(t => `<span class="vp-tag">${esc(t)}</span>`).join('');
    const exampleHtml = cur.exampleZh ? `
      <div class="vp-example">
        <button class="vp-spk" onclick="window.App.playAudio('${esc(cur.exampleZh)}')">🔊</button>
        <div>
          <div class="vp-ex-zh">${esc(cur.exampleZh)}</div>
          ${this.toggles.pinyin && cur.examplePinyin ? `<div class="vp-ex-py">${esc(cur.examplePinyin)}</div>` : ''}
          ${cur.exampleEn ? `<div class="vp-ex-en">${esc(cur.exampleEn)}</div>` : ''}
        </div>
      </div>` : `<div class="vp-empty">No example sentence for this word yet.</div>`;
    const notesHtml = `
      <div class="vp-notes">
        <div class="vp-note-meta">${cur.pos ? `Part of speech: <b>${esc(cur.pos)}</b> · ` : ''}Lesson: <b>${esc(levelLabel)} · ${esc(lesson.titleEn || lesson.titleZh || '')}</b></div>
        <textarea class="vp-note-input" placeholder="Write your own notes for this word..." oninput="window.App.vpSaveNote('${esc(cur.id)}', this.value)">${esc(notes[cur.id] || '')}</textarea>
      </div>`;

    host.innerHTML = `
      <div class="vp-card">
        <div class="vp-head">
          <div class="vp-head-icon">📖</div>
          <div>
            <div class="vp-head-title">Vocabulary <span>词汇</span></div>
            <div class="vp-head-sub">${esc(levelLabel)} · Lesson ${esc(lesson.lessonNo || (lesson.id.match(/l(\d+)$/) || [, ''])[1])}</div>
          </div>
          <div class="vp-head-spacer"></div>
          <span class="vp-pill">${words.length} words</span>
          <div class="vp-progress"><div class="vp-progress-label">Learning Progress</div>
            <div class="vp-progress-row"><div class="vp-bar"><i style="width:${pct}%"></i></div><b>${counts.review} / ${words.length} (${pct}%)</b></div></div>
        </div>
        <div class="vp-body">
          <div class="vp-left">
            <div class="vp-filters">
              <button class="vp-filter ${this.vp.filter === 'all' ? 'active' : ''}" onclick="window.App.vpFilter('all')">All (${counts.all})</button>
              <button class="vp-filter ${this.vp.filter === 'learn' ? 'active' : ''}" onclick="window.App.vpFilter('learn')">◔ Learn (${counts.learn})</button>
              <button class="vp-filter ${this.vp.filter === 'review' ? 'active' : ''}" onclick="window.App.vpFilter('review')">↻ Review (${counts.review})</button>
            </div>
            <div class="vp-list">${listHtml}</div>
          </div>
          <div class="vp-right">
            <div class="vp-detail">
              <div class="vp-bigbox"><span>${esc(cur.hanzi)}</span></div>
              <div class="vp-detail-main">
                ${this.toggles.pinyin ? `<div class="vp-pinyin">${esc(cur.pinyin)}</div>` : ''}
                <button class="vp-spk vp-spk-lg" onclick="window.App.playAudio('${esc(cur.hanzi)}')">🔊</button>
                <div class="vp-meaning">${esc(meaningOf(cur))}</div>
                <div class="vp-tags">${tags}</div>
              </div>
              <div class="vp-stroke-card">
                <button class="vp-star ${favs.has(cur.id) ? 'on' : ''}" title="Favorite" onclick="window.App.vpToggleFav('${esc(cur.id)}')">${favs.has(cur.id) ? '★' : '☆'}</button>
                <div class="vp-stroke-title">Stroke order <span>笔顺</span></div>
                ${chars.length > 1 ? `<div class="vp-char-tabs">${chars.map((ch, ci) => `<button class="${ci === this.vp.charIdx ? 'active' : ''}" onclick="window.App.vpPickChar(${ci})">${ch}</button>`).join('')}</div>` : ''}
                <div id="vp-writer" class="vp-writer"></div>
                <div id="vp-stroke-info" class="vp-stroke-info">Loading strokes…</div>
                <button class="vp-replay" onclick="window.App.vpReplayStrokes()">▶ Replay</button>
              </div>
            </div>
            <div id="vp-stroke-seq" class="vp-stroke-seq"></div>
            <div class="vp-tabs">
              <button class="${this.vp.tab === 'examples' ? 'active' : ''}" onclick="window.App.vpTab('examples')">💬 Examples <span>例句</span></button>
              <button class="${this.vp.tab === 'notes' ? 'active' : ''}" onclick="window.App.vpTab('notes')">📝 Notes <span>笔记</span></button>
              <button class="vp-print" onclick="window.App.vpPrint('word')" title="Print a writing practice sheet for this word">🖨️ Print writing <span>打印练字</span></button>
              <button class="vp-print" onclick="window.App.vpPrint('all')" title="Print a writing practice sheet for every word in this lesson">🖨️ Print all <span>全部</span></button>
            </div>
            <div class="vp-tab-body">${this.vp.tab === 'examples' ? exampleHtml : notesHtml}</div>
          </div>
        </div>
        <div class="vp-actions">
          <a class="vp-btn" href="#/vocabulary">🗂 Flashcard</a>
          <a class="vp-btn" href="#/practice">🎯 Practice</a>
          <button class="vp-btn primary ${isLearned(cur) ? 'done' : ''}" onclick="window.App.vpToggleLearned('${esc(cur.id)}')">${isLearned(cur) ? '✓ Learned' : '✓ Mark as learned'}</button>
        </div>
      </div>`;

    this.vpLoadStrokes(chars[Math.min(this.vp.charIdx, chars.length - 1)] || null);
  },

  vpSelect(i) { this.vp.sel = i; this.vp.charIdx = 0; this.renderVocabPanel(); },
  vpFilter(f) { this.vp.filter = f; this.renderVocabPanel(); },
  // Print writing-practice sheet: current word's characters, or every distinct character of the lesson.
  vpPrint(scope) {
    const words = (this.activeLesson && this.activeLesson.vocabList) || [];
    const list = scope === 'all' ? words : [words[this.vp.sel]].filter(Boolean);
    const seen = new Set();
    const chars = [];
    for (const w of list) { // one block per word, written as a whole (今天, not 今 + 天)
      const word = Array.from(w.hanzi || '').filter(ch => /[㐀-鿿]/.test(ch)).join('');
      if (!word || seen.has(word)) continue;
      seen.add(word);
      chars.push({ char: word, pinyin: w.pinyin || '', meaning: App.mean(w), isWord: word.length > 1, pos: w.pos || '', ex: true });
    }
    if (!chars.length) { this.showToast('No characters to print for this selection'); return; }
    this.printWritingSheetMulti(chars);
  },
  vpTab(t) { this.vp.tab = t; this.renderVocabPanel(); },
  vpPickChar(i) { this.vp.charIdx = i; this.renderVocabPanel(); },
  vpToggleLearned(id) {
    const set = new Set(this._vpLoad('learned', []));
    if (set.has(id)) set.delete(id); else set.add(id);
    this._vpSave('learned', Array.from(set));
    this.renderVocabPanel();
  },
  vpToggleFav(id) {
    const set = new Set(this._vpLoad('fav', []));
    if (set.has(id)) set.delete(id); else set.add(id);
    this._vpSave('fav', Array.from(set));
    this.renderVocabPanel();
  },
  vpSaveNote(id, text) {
    const notes = this._vpLoad('notes', {});
    notes[id] = text;
    this._vpSave('notes', notes);
  },

  // Nét viết: ô hoạt hình (Hanzi Writer) + dãy hình từng nét (dữ liệu hanzi-writer-data, vẽ SVG)
  async vpLoadStrokes(char) {
    const info = document.getElementById('vp-stroke-info');
    const target = document.getElementById('vp-writer');
    const seq = document.getElementById('vp-stroke-seq');
    if (!info || !target) return;
    if (!char) { info.textContent = 'No Chinese character to show.'; if (seq) seq.innerHTML = ''; return; }
    const token = (this._vpToken = (this._vpToken || 0) + 1);
    try {
      const HW = await this.loadHanziWriter();
      if (token !== this._vpToken) return;
      target.innerHTML = '';
      this._vpWriter = HW.create(target, char, {
        width: 150, height: 150, padding: 8, showOutline: true,
        strokeColor: '#1E1B4B', outlineColor: '#DDD6FE', highlightColor: '#F43F5E',
        strokeAnimationSpeed: 1, delayBetweenStrokes: 220,
        onLoadCharDataError: () => { info.textContent = '⚠️ No stroke data for this character.'; },
      });
      this._vpWriter.animateCharacter();
    } catch (e) {
      info.textContent = '⚠️ Stroke animation needs an Internet connection.';
    }
    try {
      const r = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(char)}.json`);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      if (token !== this._vpToken) return;
      const strokes = data.strokes || [];
      info.innerHTML = `<b>${char}</b> · ${strokes.length} stroke${strokes.length === 1 ? '' : 's'}${data.radStrokes ? ` · radical: ${data.radStrokes.length} strokes` : ''}`;
      const thumb = (k) => `
        <figure class="vp-step">
          <svg viewBox="0 0 1024 1024" width="54" height="54" aria-label="Stroke ${k + 1}">
            <rect x="8" y="8" width="1008" height="1008" fill="#FFFFFF" stroke="#E9D5FF" stroke-width="12" rx="60"/>
            <g transform="scale(1,-1) translate(0,-900)">
              ${strokes.slice(0, k).map(d => `<path d="${d}" fill="#94A3B8"/>`).join('')}
              <path d="${strokes[k]}" fill="#F43F5E"/>
            </g>
          </svg>
          <figcaption>${k + 1}</figcaption>
        </figure>`;
      if (seq) seq.innerHTML = `<div class="vp-seq-title">Stroke by stroke</div><div class="vp-seq-row">${strokes.map((_, k) => thumb(k)).join('')}</div>`;
    } catch (e) {
      info.textContent = '⚠️ Stroke details need an Internet connection.';
      if (seq) seq.innerHTML = '';
    }
  },
  vpReplayStrokes() { if (this._vpWriter) { this._vpWriter.cancelQuiz && this._vpWriter.cancelQuiz(); this._vpWriter.animateCharacter(); } },

  nextLessonBlock() {
    if (this.activeLessonStep < (this._lessonSteps || 6)) {
      this.activeLessonStep++;
      this.renderLessonDetailScreen(document.getElementById('main-content'));
      this.scrollToLessonSection(this.activeLessonStep);
    } else {
      const done = this.activeLesson || {};
      const again = ((this.progress && this.progress.completedIds) || []).includes(done.id);
      this.showToast(again ? '🔁 Đã học lại xong bài này!' : '🎉 Chúc mừng bạn đã hoàn thành trọn vẹn các phần của bài học!');
      this.completeLesson(done.id).then(() => this.goToUnit(done.unitId));
    }
  },

  prevLessonBlock() {
    if (this.activeLessonStep > 1) {
      this.activeLessonStep--;
      this.renderLessonDetailScreen(document.getElementById('main-content'));
      this.scrollToLessonSection(this.activeLessonStep);
    }
  },

  // ============================================================
  // 3. PINYIN MODULE (Pinyin.png & Bảng chữ cái.png)
  // ============================================================
  pinyinSubtab: 'learn', // 'learn' (Học Pinyin) or 'chart' (Bảng Pinyin 2D)
  activePinyinLessonIndex: 0,
  pinyinLessons: [
    {
      id: 'p-lesson-1',
      title: 'Phụ âm (Thanh mẫu) b - p - m - f',
      symbol: 'b',
      ipa: 'p',
      desc: 'Môi khép lại, bật hơi nhẹ. Âm không rung, không bật thanh. Giống âm "p" trong tiếng Việt nhưng nhẹ hơn.',
      examples: [
        { zh: '爸', pinyin: 'bà', vi: 'bố' },
        { zh: '八', pinyin: 'bā', vi: 'số 8' },
        { zh: '白', pinyin: 'bái', vi: 'trắng' },
        { zh: '杯', pinyin: 'bēi', vi: 'cốc, ly' }
      ],
      minimalPair: {
        symbolA: 'b',
        ipaA: 'p',
        descA: 'Bật hơi nhẹ',
        symbolB: 'p',
        ipaB: 'pʰ',
        descB: 'Bật hơi mạnh hơn'
      },
      quiz: {
        correct: 'b',
        options: ['b', 'p', 'm']
      }
    },
    {
      id: 'p-lesson-2',
      title: 'Phụ âm (Thanh mẫu) d - t - n - l',
      symbol: 'd',
      ipa: 't',
      desc: 'Đầu lưỡi chạm ngạc răng trên, không bật hơi, tương đương âm "t" tiếng Việt.',
      examples: [
        { zh: '大', pinyin: 'dà', vi: 'to, lớn' },
        { zh: '弟', pinyin: 'dì', vi: 'em trai' },
        { zh: '多', pinyin: 'duō', vi: 'nhiều' },
        { zh: '对', pinyin: 'duì', vi: 'đúng' }
      ],
      minimalPair: {
        symbolA: 'd',
        ipaA: 't',
        descA: 'Không bật hơi',
        symbolB: 't',
        ipaB: 'tʰ',
        descB: 'Bật hơi mạnh (th)'
      },
      quiz: {
        correct: 'd',
        options: ['d', 't', 'l']
      }
    },
    {
      id: 'p-lesson-3',
      title: 'Phụ âm (Thanh mẫu) g - k - h',
      symbol: 'g',
      ipa: 'k',
      desc: 'Cuống lưỡi nâng cao chạm ngạc mềm, không bật hơi, giống âm "c/k" tiếng Việt.',
      examples: [
        { zh: '哥', pinyin: 'gē', vi: 'anh trai' },
        { zh: '高', pinyin: 'gāo', vi: 'cao' },
        { zh: '国', pinyin: 'guó', vi: 'quốc gia' },
        { zh: '狗', pinyin: 'gǒu', vi: 'con chó' }
      ],
      minimalPair: {
        symbolA: 'g',
        ipaA: 'k',
        descA: 'Không bật hơi',
        symbolB: 'k',
        ipaB: 'kʰ',
        descB: 'Bật hơi cuống họng'
      },
      quiz: {
        correct: 'g',
        options: ['g', 'k', 'h']
      }
    },
    {
      id: 'p-lesson-4',
      title: 'Vận mẫu đơn a - o - e - i - u - ü',
      symbol: 'a',
      ipa: 'a',
      desc: 'Miệng mở rộng, lưỡi để tự nhiên, phát âm như âm "a" trong tiếng Việt.',
      examples: [
        { zh: '阿', pinyin: 'ā', vi: 'a (thán từ)' },
        { zh: '啊', pinyin: 'a', vi: 'à, nhé' }
      ],
      minimalPair: {
        symbolA: 'e',
        ipaA: 'ɤ',
        descA: 'Âm ơ/ưa sâu họng',
        symbolB: 'o',
        ipaB: 'o',
        descB: 'Môi tròn gần ô'
      },
      quiz: {
        correct: 'a',
        options: ['a', 'o', 'e']
      }
    }
  ],

  async renderPinyin(container) {
    container.innerHTML = `<div class="loading-spinner">Đang tải học liệu Pinyin...</div>`;
    try {
      const res = await fetch(`${API_BASE}/pinyin/matrix`);
      const json = await res.json();
      if (!json.success || !json.data) return;
      this.pinyinMatrix = json.data;

      const subtabHtml = `
        <div class="subnav-tabs">
          <button class="subnav-tab ${this.pinyinSubtab === 'learn' ? 'active' : ''}" onclick="window.App.setPinyinSubtab('learn')">🎧 Học Pinyin</button>
          <button class="subnav-tab ${this.pinyinSubtab === 'chart' ? 'active' : ''}" onclick="window.App.setPinyinSubtab('chart')">🔤 Bảng Pinyin (2D Matrix)</button>
          <button class="subnav-tab" onclick="window.App.showToast('Chế độ luyện phát âm theo danh sách')">🎙️ Luyện phát âm</button>
          <button class="subnav-tab" onclick="window.App.showToast('Bài tập trắc nghiệm Pinyin')">📝 Bài tập</button>
          <button class="subnav-tab" onclick="window.App.showToast('Danh sách Pinyin đã đánh dấu')">⭐ Pinyin yêu thích</button>
        </div>
      `;

      if (this.pinyinSubtab === 'learn') {
        const curLesson = this.pinyinLessons[this.activePinyinLessonIndex] || this.pinyinLessons[0];
        
        let exHtml = '';
        for (const ex of curLesson.examples) {
          exHtml += `
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 10px; margin-bottom: 8px;">
              <div style="display: flex; align-items: center; gap: 14px;">
                <span style="font-family: var(--font-chinese); font-size: 22px; font-weight: 800; color: var(--coral-primary);">${ex.zh}</span>
                <span style="font-size: 15px; font-weight: 700; color: var(--blue-primary);">${ex.pinyin}</span>
                <span style="font-size: 13px; color: var(--text-secondary);">${ex.vi}</span>
              </div>
              <button class="audio-play-btn" style="width: 32px; height: 32px; font-size: 14px;" onclick="window.App.playAudio('${ex.zh}')">🔊</button>
            </div>
          `;
        }

        let lessonPills = '';
        this.pinyinLessons.forEach((lsn, idx) => {
          const isActive = idx === this.activePinyinLessonIndex;
          lessonPills += `
            <div class="app-card" style="padding: 12px 16px; border-left: 4px solid ${isActive ? 'var(--coral-primary)' : '#CBD5E1'}; background: ${isActive ? '#FFF1F1' : '#FFFFFF'}; cursor: pointer; flex: 1; min-width: 160px;" onclick="window.App.selectPinyinLesson(${idx})">
              <div style="font-size: 11px; font-weight: 700; color: ${isActive ? 'var(--coral-primary)' : 'var(--text-muted)'};">Bài ${idx + 1}</div>
              <div style="font-size: 13px; font-weight: 700; color: #1E293B; margin-top: 2px;">${lsn.title}</div>
            </div>
          `;
        });

        container.innerHTML = `
          <div class="page-banner">
            <div class="banner-inner">
              <div class="banner-content">
                <h1 class="banner-title">Pinyin & Phát âm chuẩn</h1>
                <p class="banner-subtitle">Học cách phát âm chuẩn, đọc đúng và nói tự nhiên như người bản xứ.</p>
              </div>
              <div class="banner-mascot-box">
                <div class="mascot-speech-bubble">Phát âm chuẩn, tự tin nói! 🎙️</div>
                <div class="mascot-hero-avatar"><img src="/assets/mascot/listening.png" alt="HanziiNextGen mascot" loading="lazy"></div>
              </div>
            </div>
          </div>

          ${subtabHtml}

          <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 12px;">
            Chủ đề: <span style="color: var(--coral-primary);">${curLesson.title}</span> (${this.activePinyinLessonIndex + 1} / ${this.pinyinLessons.length})
          </div>

          <div class="dashboard-grid">
            <!-- Left: Mouth Diagram & Pronunciation Guide -->
            <div>
              <div class="app-card" style="margin-bottom: 20px;">
                <div style="display: flex; gap: 24px; align-items: center; margin-bottom: 16px;">
                  <div style="font-size: 64px; font-weight: 900; color: var(--blue-primary); line-height: 1;">${curLesson.symbol}</div>
                  <div>
                    <div style="font-size: 24px; font-weight: 700; color: var(--text-muted);">[${curLesson.ipa}]</div>
                    <button class="audio-play-btn" style="width: 36px; height: 36px; margin-top: 6px;" onclick="window.App.playAudio('${curLesson.symbol}')">🔊</button>
                  </div>
                </div>

                <!-- Animated Mouth Diagram Box (Matching Pinyin.png) -->
                <div class="mouth-illustration-box">
                  <svg viewBox="0 0 240 140" style="width: 100%; height: 100%; max-height: 160px;">
                    <!-- Head Profile Silhouette -->
                    <path d="M 40 20 Q 80 10 110 30 Q 130 50 130 70 Q 125 85 110 95 Q 100 115 80 125 L 40 125 Z" fill="#FED7AA" stroke="#FB923C" stroke-width="2" />
                    <!-- Upper Lip -->
                    <path d="M 125 65 Q 140 68 145 74" stroke="#DC2626" stroke-width="4" stroke-linecap="round" fill="none" />
                    <!-- Lower Lip -->
                    <path d="M 125 85 Q 140 82 145 76" stroke="#DC2626" stroke-width="4" stroke-linecap="round" fill="none" />
                    <!-- Tongue Position -->
                    <path d="M 70 85 Q 95 85 115 80 Q 105 95 85 95 Z" fill="#F87171" stroke="#DC2626" stroke-width="1.5" />
                    <!-- Airflow Wind Burst Effect (Light Blue Arrows) -->
                    <path d="M 150 72 L 180 65 M 150 75 L 190 75 M 150 78 L 180 85" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" />
                    <circle cx="195" cy="75" r="4" fill="#38BDF8" />
                  </svg>
                  <button class="mouth-play-btn" onclick="window.App.playAudio('${curLesson.symbol}')">▶</button>
                </div>

                <div style="margin-top: 16px;">
                  <div style="font-weight: 800; color: #1E293B; margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
                    <span>💡</span> <span>Cách phát âm:</span>
                  </div>
                  <p style="font-size: 13.5px; color: var(--text-secondary); line-height: 1.6;">${curLesson.desc}</p>
                </div>
              </div>

              <!-- Real-world Examples -->
              <div class="app-card">
                <h3 class="card-title" style="margin-bottom: 12px;">📖 Ví dụ từ vựng thực tế</h3>
                ${exHtml}
              </div>
            </div>

            <!-- Right: Minimal Pairs Comparison & Pronunciation Recording -->
            <div>
              <!-- Minimal Pairs Box -->
              <div class="app-card" style="margin-bottom: 20px;">
                <div class="card-header-row">
                  <h3 class="card-title">🔀 So sánh dễ nhầm</h3>
                </div>
                <div class="minimal-pairs-grid">
                  <div class="minimal-pair-card active" onclick="window.App.playAudio('${curLesson.minimalPair.symbolA}')">
                    <div class="minimal-pair-symbol">${curLesson.minimalPair.symbolA}</div>
                    <div class="minimal-pair-ipa">[${curLesson.minimalPair.ipaA}]</div>
                    <div class="minimal-pair-desc">${curLesson.minimalPair.descA}</div>
                    <button class="audio-play-btn" style="width: 28px; height: 28px; font-size: 12px; margin: 8px auto 0 auto;">🔊</button>
                  </div>
                  <div class="minimal-pair-card" onclick="window.App.playAudio('${curLesson.minimalPair.symbolB}')">
                    <div class="minimal-pair-symbol">${curLesson.minimalPair.symbolB}</div>
                    <div class="minimal-pair-ipa">[${curLesson.minimalPair.ipaB}]</div>
                    <div class="minimal-pair-desc">${curLesson.minimalPair.descB}</div>
                    <button class="audio-play-btn" style="width: 28px; height: 28px; font-size: 12px; margin: 8px auto 0 auto;">🔊</button>
                  </div>
                </div>
              </div>

              <!-- Listening Practice -->
              <div class="app-card" style="margin-bottom: 20px;">
                <div class="card-header-row">
                  <h3 class="card-title">🎧 Luyện nghe - chọn đúng âm</h3>
                </div>
                <div style="display: flex; align-items: center; justify-content: space-around; margin: 16px 0;">
                  <button class="audio-play-btn" onclick="window.App.playAudio('${curLesson.quiz.correct}')">🔊</button>
                  ${curLesson.quiz.options.map(opt => `
                    <button class="subnav-tab" onclick="window.App.handlePinyinQuiz(this, '${opt}', '${curLesson.quiz.correct}')">${opt}</button>
                  `).join('')}
                </div>
                <div id="pinyin-quiz-feedback" style="display: none; text-align: center;"></div>
              </div>

              <!-- Voice Recording & Waveform (Matching Mockups) -->
              <div class="app-card">
                <div class="card-header-row">
                  <h3 class="card-title">🎙️ Ghi âm & so sánh</h3>
                </div>
                <div style="display: flex; flex-direction: column; align-items: center; gap: 14px; margin: 12px 0;">
                  <button id="btn-pinyin-record" class="btn-mic-record" onclick="window.App.togglePinyinRecord()">🎙️</button>
                  <div style="font-size: 12px; color: var(--text-muted);" id="pinyin-record-status">Bấm mic để bắt đầu nói</div>
                  
                  <div style="display: flex; gap: 12px;">
                    <button class="btn-canvas-action" onclick="window.App.playAudio('${curLesson.symbol}')">▶ Nghe mẫu</button>
                    <button class="btn-canvas-action" onclick="window.App.showToast('Đang phát lại giọng của bạn...')">🎧 Nghe giọng bạn</button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Bottom Lesson Selector Strip -->
          <div class="app-card" style="margin-top: 24px;">
            <h3 class="card-title" style="margin-bottom: 12px;">📑 Danh sách bài học Pinyin</h3>
            <div style="display: flex; gap: 12px; overflow-x: auto; padding-bottom: 6px;">
              ${lessonPills}
            </div>
          </div>
        `;
      } else {
        // 2D Chart View
        const { initials, finals, syllables } = this.pinyinMatrix;
        this.activePinyinSyllable = this.activePinyinSyllable || syllables[0];

        let theadHtml = `<th>Thanh mẫu</th>`;
        for (const f of finals) {
          theadHtml += `<th>${f.symbol}</th>`;
        }

        let tbodyHtml = '';
        for (const ini of initials) {
          tbodyHtml += `<tr><th class="sticky-initial">${ini.symbol}</th>`;
          for (const f of finals) {
            const match = syllables.find(s => s.initial === ini.symbol && s.final === f.symbol);
            if (match) {
              const isActive = this.activePinyinSyllable && this.activePinyinSyllable.syllable === match.syllable;
              tbodyHtml += `<td class="pinyin-cell-valid ${isActive ? 'pinyin-cell-active' : ''}" onclick="window.App.selectPinyinSyllable('${match.syllable}')">${match.syllable}</td>`;
            } else {
              tbodyHtml += `<td class="pinyin-cell-empty">·</td>`;
            }
          }
          tbodyHtml += `</tr>`;
        }

        const activeSyl = this.activePinyinSyllable || { syllable: 'ba', tones: ['bā', 'bá', 'bǎ', 'bà'] };
        const tones = activeSyl.tones || ['bā', 'bá', 'bǎ', 'bà'];
        const currentTone = tones[this.activePinyinToneIndex] || tones[0];

        let tonesBtnHtml = '';
        tones.forEach((t, idx) => {
          tonesBtnHtml += `
            <button class="tone-btn ${idx === this.activePinyinToneIndex ? 'active' : ''}" onclick="window.App.setPinyinTone(${idx}, '${t}')">${t}</button>
          `;
        });

        container.innerHTML = `
          <div class="page-banner">
            <div class="banner-inner">
              <div class="banner-content">
                <h1 class="banner-title">Bảng ghép âm Pinyin 2D</h1>
                <p class="banner-subtitle">Ma trận kết hợp 23 Thanh mẫu & 36 Vận mẫu có âm thanh 4 thanh điệu chuẩn.</p>
              </div>
              <div class="banner-mascot-box">
                <div class="mascot-speech-bubble">Bấm ô để nghe phát âm! 🎧</div>
                <div class="mascot-hero-avatar"><img src="/assets/mascot/listening.png" alt="HanziiNextGen mascot" loading="lazy"></div>
              </div>
            </div>
          </div>

          ${subtabHtml}

          <div class="dashboard-grid">
            <div class="pinyin-chart-wrapper">
              <div class="card-header-row">
                <h3 class="card-title">🔤 Ma trận Thanh mẫu & Vận mẫu</h3>
                <span style="font-size: 12px; color: var(--text-muted);">Ô màu xanh là âm tiết hợp lệ</span>
              </div>
              <div class="pinyin-matrix-scroll">
                <table class="pinyin-table">
                  <thead><tr>${theadHtml}</tr></thead>
                  <tbody>${tbodyHtml}</tbody>
                </table>
              </div>
            </div>

            <div class="app-card">
              <div style="text-align: center; margin-bottom: 16px;">
                <div style="font-size: 42px; font-weight: 900; color: var(--coral-primary); font-family: var(--font-chinese);">${currentTone}</div>
                <div style="font-size: 13px; color: var(--text-muted);">Âm tiết: <b>${activeSyl.syllable}</b></div>
              </div>

              <div class="tone-buttons-row">
                ${tonesBtnHtml}
              </div>

              <div class="audio-waveform-box" style="justify-content: center;">
                <button class="audio-play-btn" onclick="window.App.playAudio('${currentTone}')">🔊</button>
                <div class="audio-waves-bars">
                  <div class="wave-bar"></div><div class="wave-bar"></div><div class="wave-bar"></div><div class="wave-bar"></div><div class="wave-bar"></div>
                </div>
              </div>

              <div style="margin-top: 20px; padding: 12px; background: var(--bg-subtle); border-radius: 12px;">
                <div style="font-size: 12px; font-weight: 700; color: #1E293B; margin-bottom: 6px;">💡 Ví dụ từ vựng:</div>
                <div style="display: flex; align-items: center; justify-content: space-between; font-size: 13px;">
                  <span style="font-family: var(--font-chinese); font-weight: 700; font-size: 18px; color: var(--blue-primary);">妈妈</span>
                  <span>māma</span>
                  <span style="color: var(--text-muted);">Mẹ</span>
                  <button onclick="window.App.playAudio('妈妈')">🔊</button>
                </div>
              </div>
            </div>
          </div>
        `;
      }
    } catch (e) {
      container.innerHTML = `<div class="app-card">Lỗi tải Pinyin: ${e.message}</div>`;
    }
  },

  setPinyinSubtab(subtab) {
    this.pinyinSubtab = subtab;
    this.renderPinyin(document.getElementById('main-content'));
  },

  selectPinyinLesson(idx) {
    this.activePinyinLessonIndex = idx;
    this.renderPinyin(document.getElementById('main-content'));
  },

  handlePinyinQuiz(btn, chosen, correct) {
    const fb = document.getElementById('pinyin-quiz-feedback');
    if (fb) {
      fb.style.display = 'block';
      if (chosen === correct) {
        fb.innerHTML = `<span style="color: #059669; font-weight: 700;">✓ Chính xác! Âm bạn nghe là '${correct}'</span>`;
        btn.style.background = '#ECFDF5';
        btn.style.borderColor = '#10B981';
      } else {
        fb.innerHTML = `<span style="color: #DC2626; font-weight: 700;">✗ Chưa đúng rồi, hãy nghe lại nhé!</span>`;
      }
    }
  },

  togglePinyinRecord() {
    // NOTE: this app has no speech-recognition backend, so recording can
    // only ever be simulated timing-wise — it must NEVER claim a graded
    // score. Previously this showed a fake "Phát âm đạt 95/100", which was
    // dishonest (always 95, regardless of what was actually said). Fixed to
    // just prompt the learner to self-assess by listening back.
    const btn = document.getElementById('btn-pinyin-record');
    const status = document.getElementById('pinyin-record-status');
    if (btn) {
      btn.classList.toggle('recording');
      if (btn.classList.contains('recording')) {
        if (status) status.innerText = 'Đang nghe giọng của bạn...';
        setTimeout(() => {
          btn.classList.remove('recording');
          if (status) status.innerHTML = `<span style="color: #059669; font-weight: 700;">✓ Đã ghi âm xong! Hãy nghe lại và tự đánh giá nhé.</span>`;
        }, 2200);
      } else {
        if (status) status.innerText = 'Bấm mic để bắt đầu nói';
      }
    }
  },

  // Step 9 "Luyện nói" recording button — same honesty rule as
  // togglePinyinRecord: no speech-recognition backend exists, so this never
  // fabricates a score. It just times a short "recording" state and then
  // tells the learner to self-assess.
  toggleSpeakingRecord(btnEl) {
    const card = btnEl.closest('div');
    let statusEl = card ? card.parentElement.querySelector('.speaking-record-status') : null;
    btnEl.classList.toggle('recording');
    if (btnEl.classList.contains('recording')) {
      this.showToast('🎙️ Đang ghi âm... nói câu mẫu đi nào!');
      setTimeout(() => {
        btnEl.classList.remove('recording');
        this.showToast('✓ Đã ghi âm xong — nghe lại và tự đánh giá phát âm của bạn nhé, chưa có chấm điểm tự động.');
      }, 2200);
    }
  },

  selectPinyinSyllable(syl) {
    if (!this.pinyinMatrix) return;
    const match = this.pinyinMatrix.syllables.find(s => s.syllable === syl);
    if (match) {
      this.activePinyinSyllable = match;
      this.activePinyinToneIndex = 0;
      this.renderPinyin(document.getElementById('main-content'));
      this.playAudio(match.tones[0]);
    }
  },

  setPinyinTone(index, toneText) {
    this.activePinyinToneIndex = index;
    this.renderPinyin(document.getElementById('main-content'));
    this.playAudio(toneText);
  },

  // ============================================================
  // 4. VOCABULARY MODULE (Từ vựng.png)
  // ============================================================
  async renderVocabulary(container) {
    container.innerHTML = `<div class="loading-spinner">Đang tải kho từ vựng...</div>`;
    try {
      const res = await fetch(`${API_BASE}/vocabulary`);
      const json = await res.json();
      if (!json.success || !json.data) return;
      const vocabList = json.data;

      let cardsHtml = '';
      for (const v of vocabList.slice(0, 30)) {
        // Dual Mode Presentation
        const englishPill = this.learningMode === 'MODE_B' && v.meaningEn
          ? `<span class="pill-english">English: ${v.meaningEn}</span>`
          : '';

        cardsHtml += `
          <div class="app-card" style="display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span class="banner-badge banner-badge-level" style="font-size: 10px;">${v.levelCode || 'HSK 1'}</span>
                <button class="audio-play-btn" style="width: 32px; height: 32px; font-size: 14px;" onclick="window.App.playAudio('${v.hanzi}')">🔊</button>
              </div>
              <div style="font-family: var(--font-chinese); font-size: 32px; font-weight: 800; color: #1E293B;">${v.hanzi}</div>
              <div style="font-size: 16px; font-weight: 600; color: var(--blue-primary); margin-bottom: 8px;">${v.pinyin}</div>
              
              <div class="vocab-pills-row">
                <span class="pill-hanviet">${v.hanviet ? 'HV: ' + v.hanviet : 'Hán-Việt'}</span>
                <span class="pill-vietnamese">${v.meaningVi}</span>
                ${englishPill}
              </div>
            </div>
          </div>
        `;
      }

      container.innerHTML = `
        <div class="page-banner">
          <div class="banner-inner">
            <div class="banner-content">
              <h1 class="banner-title">Từ vựng tiếng Trung</h1>
              <p class="banner-subtitle">Kho 658+ từ vựng chuẩn HSK với âm Hán-Việt, phát âm và nghĩa đầy đủ.</p>
            </div>
            <div class="banner-mascot-box">
              <div class="mascot-speech-bubble">Học từ mới mỗi ngày nhé! 📖</div>
              <div class="mascot-hero-avatar"><img src="/assets/mascot/learning.png" alt="HanziiNextGen mascot" loading="lazy"></div>
            </div>
          </div>
        </div>

        <div class="subnav-tabs">
          <button class="subnav-tab active">📑 Học từ vựng</button>
          <button class="subnav-tab">📋 Danh sách từ</button>
          <button class="subnav-tab">🗂️ Bộ sưu tập</button>
          <button class="subnav-tab">💾 Từ đã học</button>
          <button class="subnav-tab">⭐ Từ yêu thích</button>
        </div>

        <div class="grid-3col">
          ${cardsHtml}
        </div>
      `;
    } catch (e) {
      container.innerHTML = `<div class="app-card">Lỗi tải từ vựng: ${e.message}</div>`;
    }
  },

  // ============================================================
  // 6. PRACTICE ENGINE (Luyện tập.png)
  // ============================================================
  PRACTICE_TABS: [
    { key: 'VOCAB', label: 'Từ vựng', icon: '📘' },
    { key: 'HANZI', label: 'Hán tự', icon: '🈷️' },
    { key: 'GRAMMAR', label: 'Ngữ pháp', icon: '📑' },
    { key: 'LISTENING', label: 'Nghe', icon: '🎧' },
    { key: 'SPEAKING', label: 'Nói', icon: '🎙️' },
    { key: 'READING', label: 'Đọc hiểu', icon: '📖' },
    { key: 'CONVERSATION', label: 'Hội thoại', icon: '💬' },
  ],

  // Types with no real backing content/capability yet (no STT for speaking,
  // no graded conversation exercises) — shown as an honest "coming soon"
  // state instead of fabricated questions.
  PRACTICE_UNSUPPORTED: ['SPEAKING', 'CONVERSATION'],

  practice: {
    type: 'VOCAB',
    questions: [],
    index: 0,
    answered: false,
    bookmarks: {},
    timerHandle: null,
    timerStartedAt: 0,
    vocabPool: [],
    grammarPool: [],
    exercisePool: [],
    history: [],
    poolsLoaded: false,
    session: { done: 0, correct: 0, wrong: 0 },
  },

  shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  // Simple keyword→emoji lookup for MCQ option icons. No image assets in
  // this project, so a relevant emoji stands in for illustration art.
  pickEmojiForMeaning(text) {
    const t = (text || '').toLowerCase();
    const map = [
      [['trường', 'học', 'lớp', 'sách', 'giáo viên', 'thầy', 'cô'], '🏫'],
      [['nhà', 'gia đình', 'phòng'], '🏠'],
      [['ăn', 'cơm', 'món', 'đồ ăn', 'thức ăn'], '🍚'],
      [['uống', 'nước', 'trà', 'cà phê'], '🥤'],
      [['công việc', 'làm việc', 'nghề'], '💼'],
      [['bạn', 'người', 'anh', 'chị', 'em', 'bố', 'mẹ', 'ông', 'bà'], '👤'],
      [['đi', 'xe', 'đường', 'du lịch'], '🚗'],
      [['thời gian', 'giờ', 'ngày', 'tháng', 'năm'], '⏰'],
      [['tiền', 'mua', 'bán', 'giá'], '💰'],
      [['đẹp', 'xinh'], '🌸'],
      [['to', 'lớn'], '📏'],
      [['nhỏ'], '🤏'],
      [['vui', 'hạnh phúc', 'thích'], '😊'],
      [['buồn'], '😢'],
      [['nói', 'nghe', 'hỏi', 'trả lời'], '💬'],
      [['viết', 'chữ'], '✍️'],
      [['thể thao', 'chơi'], '⚽'],
      [['bệnh', 'ốm', 'sức khỏe', 'bác sĩ'], '🏥'],
      [['thời tiết', 'mưa', 'nắng', 'gió'], '☀️'],
      [['động vật', 'con'], '🐾'],
    ];
    for (const [keywords, emoji] of map) {
      if (keywords.some((k) => t.includes(k))) return emoji;
    }
    return '📘';
  },

  async ensurePracticePoolsLoaded() {
    if (this.practice.poolsLoaded) return;
    try {
      const [vocabRes, grammarRes, exRes, histRes] = await Promise.all([
        fetch(`${API_BASE}/vocabulary`).then((r) => r.json()),
        fetch(`${API_BASE}/grammar`).then((r) => r.json()),
        fetch(`${API_BASE}/practice?count=10`).then((r) => r.json()),
        fetch(`${API_BASE}/practice/history?limit=5`).then((r) => r.json()),
      ]);
      this.practice.vocabPool = vocabRes.success ? vocabRes.data : [];
      this.practice.grammarPool = grammarRes.success ? grammarRes.data : [];
      this.practice.exercisePool = exRes.success ? exRes.data : [];
      this.practice.history = histRes.success ? histRes.data : [];
      this.practice.poolsLoaded = true;
    } catch (e) {
      console.error('Error loading practice pools', e);
    }
  },

  buildVocabQuestions(count = 10) {
    const pool = this.practice.vocabPool.filter((v) => v.hanzi && v.meaningVi);
    const picked = this.shuffleArr(pool).slice(0, count);
    return picked.map((v) => {
      const distractors = this.shuffleArr(
        pool.filter((o) => o.meaningVi && o.meaningVi !== v.meaningVi)
      ).slice(0, 3).map((o) => o.meaningVi);
      const options = this.shuffleArr([v.meaningVi, ...distractors]).map((text) => ({
        text,
        emoji: this.pickEmojiForMeaning(text),
        correct: text === v.meaningVi,
      }));
      return {
        hanzi: v.hanzi,
        pinyin: v.pinyin,
        hanviet: v.hanviet,
        prompt: 'Chọn nghĩa đúng của từ',
        options,
        explanation: `${v.hanzi} (${v.pinyin || ''}) có nghĩa là "${v.meaningVi}".`,
      };
    });
  },

  buildHanziQuestions(count = 10) {
    const pool = this.practice.vocabPool.filter((v) => v.hanzi && v.meaningVi);
    const picked = this.shuffleArr(pool).slice(0, count);
    return picked.map((v) => {
      const distractors = this.shuffleArr(
        pool.filter((o) => o.meaningVi && o.meaningVi !== v.meaningVi)
      ).slice(0, 3).map((o) => o.meaningVi);
      const options = this.shuffleArr([v.meaningVi, ...distractors]).map((text) => ({
        text,
        emoji: '🈷️',
        correct: text === v.meaningVi,
      }));
      return {
        hanzi: v.hanzi,
        pinyin: v.pinyin,
        hanviet: null,
        prompt: 'Chọn nghĩa đúng của Hán tự này',
        options,
        explanation: `Hán tự "${v.hanzi}" (${v.pinyin || ''}) có nghĩa là "${v.meaningVi}".`,
      };
    });
  },

  buildGrammarQuestions(count = 10) {
    const pool = this.practice.grammarPool.filter((g) => (g.pointZh || g.pattern || g.name) && g.explanationVi);
    const picked = this.shuffleArr(pool).slice(0, count);
    return picked.map((g) => {
      const label = g.pointZh || g.pattern || g.name;
      const distractors = this.shuffleArr(
        pool.filter((o) => o.explanationVi && o.explanationVi !== g.explanationVi)
      ).slice(0, 3).map((o) => o.explanationVi);
      const options = this.shuffleArr([g.explanationVi, ...distractors]).map((text) => ({
        text,
        emoji: '📑',
        correct: text === g.explanationVi,
      }));
      return {
        hanzi: label,
        pinyin: g.pattern && g.pattern !== label ? g.pattern : '',
        hanviet: null,
        prompt: 'Chọn cách giải thích đúng của cấu trúc ngữ pháp',
        options,
        explanation: `"${label}" — ${g.explanationVi}`,
      };
    });
  },

  buildListeningQuestions(count = 10) {
    // Same mechanic as vocabulary, but the hanzi text is hidden until the
    // learner answers — they must rely on the spoken audio (Web Speech API).
    return this.buildVocabQuestions(count).map((q) => ({ ...q, listeningOnly: true, prompt: 'Nghe và chọn nghĩa đúng' }));
  },

  buildReadingQuestions() {
    // Real exercises table content — curated prompts/options/correctAnswer,
    // not generated client-side.
    return this.practice.exercisePool.map((ex) => ({
      hanzi: ex.prompt,
      pinyin: '',
      hanviet: null,
      prompt: 'Đọc và chọn đáp án đúng',
      isReadingCard: true,
      exerciseId: ex.id,
      options: this.shuffleArr((ex.options || []).map((text) => ({
        text,
        emoji: this.pickEmojiForMeaning(text),
        correct: text === ex.correctAnswer,
      }))),
      explanation: ex.explanationVi || 'Dựa vào ngữ cảnh của câu để chọn đáp án đúng.',
    }));
  },

  buildQuestionsForType(type) {
    if (type === 'VOCAB') return this.buildVocabQuestions();
    if (type === 'HANZI') return this.buildHanziQuestions();
    if (type === 'GRAMMAR') return this.buildGrammarQuestions();
    if (type === 'LISTENING') return this.buildListeningQuestions();
    if (type === 'READING') return this.buildReadingQuestions();
    return [];
  },

  async renderPractice(container) {
    container.innerHTML = `<div class="loading-spinner">Đang tải bài luyện tập...</div>`;
    await this.ensurePracticePoolsLoaded();

    this.practice.type = this.practice.type || 'VOCAB';
    this.practice.questions = this.buildQuestionsForType(this.practice.type);
    this.practice.index = 0;
    this.practice.answered = false;

    this.paintPracticePage(container);
  },

  async switchPracticeTab(type) {
    this.stopPracticeTimer();
    this.practice.type = type;
    this.practice.index = 0;
    this.practice.answered = false;
    this.practice.questions = this.PRACTICE_UNSUPPORTED.includes(type) ? [] : this.buildQuestionsForType(type);
    this.paintPracticePage(document.getElementById('main-content'));
  },

  startPracticeTimer() {
    this.stopPracticeTimer();
    this.practice.timerStartedAt = Date.now();
    this.practice.timerHandle = setInterval(() => {
      const el = document.getElementById('practice-timer');
      if (!el) return;
      const secs = Math.floor((Date.now() - this.practice.timerStartedAt) / 1000);
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      el.textContent = `⏱️ ${mm}:${ss}`;
    }, 1000);
  },

  stopPracticeTimer() {
    if (this.practice.timerHandle) {
      clearInterval(this.practice.timerHandle);
      this.practice.timerHandle = null;
    }
  },

  togglePracticeBookmark() {
    const key = `${this.practice.type}-${this.practice.index}`;
    this.practice.bookmarks[key] = !this.practice.bookmarks[key];
    const btn = document.getElementById('practice-bookmark-btn');
    if (btn) btn.classList.toggle('active', !!this.practice.bookmarks[key]);
    this.showToast(this.practice.bookmarks[key] ? '🔖 Đã lưu câu hỏi' : 'Đã bỏ lưu câu hỏi');
  },

  paintPracticePage(container) {
    const tabsHtml = this.PRACTICE_TABS.map((t) => `
      <button class="subnav-tab ${t.key === this.practice.type ? 'active' : ''}" onclick="window.App.switchPracticeTab('${t.key}')">${t.icon} ${t.label}</button>
    `).join('');

    const isUnsupported = this.PRACTICE_UNSUPPORTED.includes(this.practice.type);
    const q = this.practice.questions[this.practice.index];
    const total = this.practice.questions.length;
    const progressPct = total ? Math.round(((this.practice.index) / total) * 100) : 0;
    const bookmarkKey = `${this.practice.type}-${this.practice.index}`;
    const isBookmarked = !!this.practice.bookmarks[bookmarkKey];
    const speechSupported = 'speechSynthesis' in window;

    let mainCardHtml;
    if (isUnsupported) {
      mainCardHtml = `
        <div class="app-card" style="text-align: center; padding: 48px 24px;">
          <div style="font-size: 44px; margin-bottom: 12px;">🚧</div>
          <h3 style="font-size: 18px; font-weight: 800; margin-bottom: 8px;">Đang phát triển</h3>
          <p style="font-size: 13.5px; color: var(--text-muted); max-width: 420px; margin: 0 auto;">
            Dạng bài luyện tập này cần dữ liệu/khả năng chưa sẵn có trong ứng dụng (ví dụ: nhận diện giọng nói hoặc bài hội thoại có chấm điểm thật). Chúng tôi sẽ bổ sung khi có nội dung chuẩn.
          </p>
        </div>
      `;
    } else if (!q) {
      mainCardHtml = `
        <div class="app-card" style="text-align: center; padding: 48px 24px;">
          <div style="font-size: 44px; margin-bottom: 12px;">📭</div>
          <h3 style="font-size: 18px; font-weight: 800; margin-bottom: 8px;">Chưa có dữ liệu cho dạng bài này</h3>
          <p style="font-size: 13.5px; color: var(--text-muted);">Hãy thử một dạng bài luyện tập khác ở trên.</p>
        </div>
      `;
    } else {
      const showHanziText = !q.listeningOnly || this.practice.answered;
      const audioSource = q.isReadingCard ? q.hanzi : q.hanzi;
      const optionsHtml = q.options.map((opt, i) => `
        <div class="quiz-option-card" data-opt-index="${i}" onclick="window.App.handlePracticeAnswer(${i})">
          <div class="quiz-option-letter">${String.fromCharCode(65 + i)}</div>
          <div class="quiz-option-text">${opt.emoji} ${opt.text}</div>
        </div>
      `).join('');

      mainCardHtml = `
        <div class="app-card" style="margin-bottom: 20px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <span style="font-weight: 700; color: var(--coral-primary);">Bài ${this.practice.index + 1}/${total} • ${q.prompt}</span>
            <div style="display: flex; align-items: center; gap: 12px;">
              <span id="practice-timer" style="font-size: 13px; color: var(--text-muted);">⏱️ 00:00</span>
              <button id="practice-bookmark-btn" class="practice-bookmark-btn ${isBookmarked ? 'active' : ''}" onclick="window.App.togglePracticeBookmark()" title="Đánh dấu câu hỏi">🔖</button>
            </div>
          </div>

          <div class="practice-progress-bar-bg"><div class="practice-progress-bar-fill" style="width: ${progressPct}%;"></div></div>

          <div style="text-align: center; margin: 24px 0;">
            <button class="audio-play-btn" style="margin: 0 auto 12px auto; ${speechSupported ? '' : 'opacity:0.4; cursor:not-allowed;'}"
              ${speechSupported ? `onclick="window.App.playAudio(${JSON.stringify(audioSource)})"` : 'disabled title="Trình duyệt không hỗ trợ phát âm"'}>🔊</button>
            <div class="big-hanzi-display" style="${q.isReadingCard ? 'font-size: 26px; font-family: var(--font-chinese);' : ''}">
              ${showHanziText ? q.hanzi : '🔈 Nghe và đoán'}
            </div>
            ${q.pinyin ? `<div class="big-pinyin-display">${q.pinyin}</div>` : ''}
            ${q.hanviet ? `<div class="vocab-pills-row" style="justify-content: center;"><span class="pill-hanviet">Hán Việt: ${q.hanviet}</span></div>` : ''}
          </div>

          <div class="quiz-options-grid">${optionsHtml}</div>

          <div id="practice-feedback" style="display: none; margin-top: 16px;"></div>
        </div>
      `;
    }

    const historyHtml = this.practice.history.length
      ? this.practice.history.map((h) => `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--border-light);">
            <span style="font-size: 12.5px; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 190px;" title="${h.prompt || ''}">${h.prompt || '(bài luyện tập)'}</span>
            <span style="font-size: 12px; font-weight: 700; color: ${h.isCorrect ? 'var(--green-primary)' : '#DC2626'};">${h.isCorrect ? '✓ Đúng' : '✗ Sai'}</span>
          </div>
        `).join('')
      : `<p style="font-size: 12.5px; color: var(--text-muted);">Chưa có lịch sử luyện tập nào (bài ở dạng Đọc hiểu sẽ được lưu lại).</p>`;

    const shortcutsHtml = this.PRACTICE_TABS.map((t) => `
      <div class="app-card practice-shortcut-card" onclick="window.App.switchPracticeTab('${t.key}')">
        <div style="font-size: 26px;">${t.icon}</div>
        <div style="font-size: 12.5px; font-weight: 700; margin-top: 6px;">${t.label}</div>
      </div>
    `).join('');

    container.innerHTML = `
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <h1 class="banner-title">Luyện tập tổng hợp</h1>
            <p class="banner-subtitle">Củng cố kiến thức qua bài tập trắc nghiệm, nghe và nhận diện chữ Hán.</p>
          </div>
          <div class="banner-mascot-box">
            <div class="mascot-speech-bubble">Luyện tập mỗi ngày! 🎯</div>
            <div class="mascot-hero-avatar"><img src="/assets/mascot/practice.png" alt="HanziiNextGen mascot" loading="lazy"></div>
          </div>
        </div>
      </div>

      <div class="subnav-tabs">${tabsHtml}</div>

      <div class="dashboard-grid">
        <div>
          ${mainCardHtml}
        </div>

        <div class="dashboard-right-col" style="display: flex; flex-direction: column; gap: 20px;">
          <div class="app-card">
            <h3 class="card-title" style="margin-bottom: 12px;">📊 Tiến độ luyện tập hôm nay</h3>
            <div style="display: flex; flex-direction: column; gap: 10px;">
              <div style="display: flex; justify-content: space-between; font-size: 13px;"><span>Câu đã làm:</span><b>${this.practice.session.done}</b></div>
              <div style="display: flex; justify-content: space-between; font-size: 13px;"><span>Trả lời đúng:</span><b style="color: var(--green-primary);">${this.practice.session.correct}</b></div>
              <div style="display: flex; justify-content: space-between; font-size: 13px;"><span>Trả lời sai:</span><b style="color: #DC2626;">${this.practice.session.wrong}</b></div>
              <div style="display: flex; justify-content: space-between; font-size: 13px;"><span>Thời gian:</span><b id="practice-session-elapsed">${this.formatSessionElapsed()}</b></div>
            </div>
          </div>

          <div class="app-card">
            <h3 class="card-title" style="margin-bottom: 8px;">🕘 Lịch sử luyện tập gần đây</h3>
            ${historyHtml}
          </div>
        </div>
      </div>

      <h3 class="card-title" style="margin: 24px 0 12px 0;">🧩 Các dạng bài luyện tập khác</h3>
      <div class="grid-4col">${shortcutsHtml}</div>
    `;

    if (!this.practice.sessionStartedAt) this.practice.sessionStartedAt = Date.now();
    if (!isUnsupported && q) this.startPracticeTimer();
  },

  formatSessionElapsed() {
    if (!this.practice.sessionStartedAt) return '00:00';
    const secs = Math.floor((Date.now() - this.practice.sessionStartedAt) / 1000);
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  },

  async handlePracticeAnswer(optIndex) {
    if (this.practice.answered) return;
    const q = this.practice.questions[this.practice.index];
    if (!q) return;
    this.practice.answered = true;
    this.stopPracticeTimer();

    const opt = q.options[optIndex];
    const isCorrect = !!opt.correct;

    this.practice.session.done++;
    if (isCorrect) this.practice.session.correct++; else this.practice.session.wrong++;
    const elapsedEl = document.getElementById('practice-session-elapsed');
    if (elapsedEl) elapsedEl.textContent = this.formatSessionElapsed();

    document.querySelectorAll('.quiz-option-card').forEach((c, i) => {
      c.classList.remove('correct', 'incorrect');
      if (q.options[i].correct) c.classList.add('correct');
      else if (i === optIndex) c.classList.add('incorrect');
    });

    // Reveal hanzi for listening-only questions once answered.
    if (q.listeningOnly) {
      const hanziEl = document.querySelector('.big-hanzi-display');
      if (hanziEl) hanziEl.textContent = q.hanzi;
    }

    const f = document.getElementById('practice-feedback');
    if (f) {
      f.style.display = 'block';
      if (isCorrect) {
        f.innerHTML = `
          <div style="padding: 14px; background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
            <span style="color: #065F46; font-weight: 700;">✓ Chính xác! ${q.explanation}</span>
            <button class="btn-primary-cta" style="padding: 6px 14px; font-size: 12px;" onclick="window.App.advancePractice()">Tiếp tục →</button>
          </div>
        `;
      } else {
        f.innerHTML = `
          <div style="padding: 14px; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
            <span style="color: #991B1B; font-weight: 700;">✗ Chưa đúng. ${q.explanation}</span>
            <button class="btn-primary-cta" style="padding: 6px 14px; font-size: 12px;" onclick="window.App.advancePractice()">Tiếp tục →</button>
          </div>
        `;
      }
    }

    // Only persist attempts that map to a real exercises-table row (Đọc
    // hiểu tab) — self-generated vocab/grammar/hanzi/listening questions
    // have no corresponding exercises.id, so recording them would corrupt
    // the recent-history join with fake prompts.
    if (q.isReadingCard && q.exerciseId) {
      try {
        await fetch(`${API_BASE}/practice`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ exerciseId: q.exerciseId, isCorrect, userAnswer: opt.text }),
        });
        const histRes = await fetch(`${API_BASE}/practice/history?limit=5`).then((r) => r.json());
        if (histRes.success) this.practice.history = histRes.data;
        this.fetchProgress();
      } catch (e) {
        console.warn('Could not save practice attempt', e);
      }
    }
  },

  advancePractice() {
    if (this.practice.index < this.practice.questions.length - 1) {
      this.practice.index++;
      this.practice.answered = false;
    } else {
      // Finished the set — reshuffle a fresh batch of the same type.
      this.practice.questions = this.buildQuestionsForType(this.practice.type);
      this.practice.index = 0;
      this.practice.answered = false;
    }
    this.paintPracticePage(document.getElementById('main-content'));
  },

  // ============================================================
  // 7. HANZI EXPLORER (standalone "Hán tự" page) — backed by the real
  // 616-character dictionary (/api/hanzi/:char) + radical cross-reference
  // (/api/radicals/:number/characters), via the shared hanziDetailCache /
  // fetchHanziDetail() defined above. Replaces the old 5-entry hardcoded
  // hanziList (写/你/好/妈/学 with fabricated synonyms/examples) — every one
  // of the 616 dictionary characters now works here, not just those 5.
  // ============================================================
  activeHanziChar: '你',
  activeHanziSiblings: [], // same-radical characters, used for Prev/Next browsing

  async renderHanzi(container, charParam) {
    const targetChar = charParam || this.activeHanziChar || '你';
    this.activeHanziChar = targetChar;
    container.innerHTML = `<div class="loading-spinner">Đang tải dữ liệu Hán tự...</div>`;

    const rawDetail = await this.fetchHanziDetail(targetChar);
    const detail = rawDetail ? window.RadicalsEn.localizeChar(rawDetail) : rawDetail;
    if (!detail) {
      container.innerHTML = `
        <div class="app-card">
          Không tìm thấy chữ "${targetChar}" trong từ điển ${`616`} chữ Hán hiện có.
          <a href="#/vocabulary">← Quay lại Từ vựng</a> · <a href="#/radicals">Duyệt theo Bộ thủ</a>
        </div>
      `;
      return;
    }

    // Same-radical siblings power both Prev/Next browsing and the "Cùng bộ
    // thủ" sidebar card — a real cross-reference instead of a hand-picked list.
    let siblings = [detail];
    if (detail.radicalNumber != null) {
      try {
        const res = await fetch(`${API_BASE}/radicals/${detail.radicalNumber}/characters`);
        const json = await res.json();
        if (json.success && json.data.length) siblings = json.data.map(window.RadicalsEn.localizeChar);
      } catch (e) {
        console.warn('Error fetching radical siblings', e);
      }
    }
    this.activeHanziSiblings = siblings;
    const siblingIndex = siblings.findIndex((s) => s.char === targetChar);
    const currentIndex = (siblingIndex >= 0 ? siblingIndex : 0) + 1;
    const totalCount = siblings.length;

    // Build Examples from related vocabulary that carries an example sentence.
    const examplesSource = (detail.relatedWords || []).filter((w) => w.exampleZh);
    let examplesHtml = '';
    examplesSource.slice(0, 4).forEach((ex) => {
      const zhDisplay = ex.exampleZh.includes(detail.char)
        ? ex.exampleZh.replace(detail.char, `<span style="color: var(--coral-primary); font-weight: 800;">${detail.char}</span>`)
        : ex.exampleZh;
      examplesHtml += `
        <div class="hanzi-example-card">
          <button class="audio-play-btn" style="width: 36px; height: 36px; font-size: 15px; flex-shrink: 0;" onclick="window.App.playAudio('${ex.exampleZh}')">🔊</button>
          <div style="flex: 1;">
            <div style="font-family: var(--font-chinese); font-size: 17px; font-weight: 700; color: #1E293B; margin-bottom: 2px;">${zhDisplay}</div>
            <div style="font-size: 12.5px; color: var(--blue-primary); font-weight: 600;">${ex.examplePinyin || ''}</div>
            <div style="font-size: 12.5px; color: var(--text-secondary); margin-top: 2px;">${ex.exampleVi || ''}</div>
          </div>
        </div>
      `;
    });
    if (!examplesHtml) {
      examplesHtml = `<div style="padding: 16px; color: var(--text-muted); font-size: 12.5px;">Chưa có câu ví dụ nào trong chương trình học cho chữ này.</div>`;
    }

    // Build "Cùng bộ thủ" sidebar strip (siblings minus the current char).
    let radicalFamilyHtml = '';
    siblings.filter((s) => s.char !== targetChar).slice(0, 8).forEach((rf) => {
      radicalFamilyHtml += `
        <div class="radical-family-card" onclick="window.location.hash = '#/hanzi/${encodeURIComponent(rf.char)}'">
          <div style="font-family: var(--font-chinese); font-size: 24px; font-weight: 800; color: #1E293B;">${rf.char}</div>
          <div style="font-size: 11.5px; color: var(--blue-primary); font-weight: 600;">${rf.pinyin || ''}</div>
          <div style="font-size: 10.5px; color: var(--text-muted);">${App.mean(rf)}</div>
        </div>
      `;
    });
    if (!radicalFamilyHtml) {
      radicalFamilyHtml = `<div style="padding: 10px; color: var(--text-muted); font-size: 12px;">Chưa xác định bộ thủ cho chữ này.</div>`;
    }

    // Build "Từ vựng liên quan" sidebar rows (real vocabulary cross-reference).
    let relatedVocabHtml = '';
    (detail.relatedWords || []).slice(0, 10).forEach((rv) => {
      relatedVocabHtml += `
        <div class="related-vocab-row-item" onclick="window.App.playAudio('${rv.hanzi}')">
          <div style="display: flex; align-items: center; gap: 10px;">
            <button class="audio-play-btn" style="width: 28px; height: 28px; font-size: 12px;" onclick="event.stopPropagation(); window.App.playAudio('${rv.hanzi}')">🔊</button>
            <div>
              <div style="font-family: var(--font-chinese); font-size: 15px; font-weight: 700; color: #1E293B;">${rv.hanzi}</div>
              <div style="font-size: 11.5px; color: var(--blue-primary); font-weight: 600;">${rv.pinyin || ''}</div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 12px; color: var(--text-secondary); font-weight: 500;">${App.mean(rv)}</span>
            <span style="font-size: 12px; color: var(--text-muted);">›</span>
          </div>
        </div>
      `;
    });
    if (!relatedVocabHtml) {
      relatedVocabHtml = `<div style="padding: 10px; color: var(--text-muted); font-size: 12px;">Chưa có từ vựng nào trong chương trình học dùng chữ này.</div>`;
    }

    const radicalLabel = detail.radical
      ? `${detail.radical.radical} (${App.mean(detail.radical)})`
      : 'Chưa xác định';
    const hanvietLabel = detail.hanviet ? detail.hanviet.toUpperCase() : 'Chưa có';

    container.innerHTML = `
      <!-- Panoramic Hero Banner -->
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <h1 class="banner-title" style="font-size: 28px; font-weight: 900; color: #1E293B;">Hán tự</h1>
            <p class="banner-subtitle" style="font-size: 14px; color: #64748B;">
              Khám phá và chinh phục Hán tự qua hình ảnh, nét vẽ và ví dụ thực tế — từ điển ${`616`} chữ Hán thật.
            </p>
          </div>
          <div class="banner-mascot-box"><img src="/assets/mascot/learning.png" alt="" style="height:110px;width:auto;vertical-align:middle;"></div>
        </div>
      </div>

      <!-- Sub-navigation -->
      <div class="subnav-tabs" style="margin-bottom: 16px;">
        <button class="subnav-tab active" style="background: var(--coral-primary); color: #FFFFFF; font-weight: 700;">🏮 Học Hán tự</button>
        <button class="subnav-tab" onclick="window.location.hash = '#/radicals'">🀄 Bộ thủ</button>
        <button class="subnav-tab" onclick="window.location.hash = '#/vocabulary'">📋 Danh sách Hán tự</button>
        <button class="subnav-tab" onclick="window.App.printHanziSiblings()">🖨️ In phiếu tập viết${siblings.length > 1 ? ` (${siblings.length} chữ cùng bộ)` : ''}</button>
      </div>

      <!-- Breadcrumb & Pagination Bar -->
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; padding: 4px 6px; flex-wrap: wrap; gap: 8px;">
        <div style="font-size: 13px; font-weight: 600; color: var(--text-muted); display: flex; align-items: center; gap: 6px;">
          <span>Bộ: <b>${radicalLabel}</b></span>
          <span>></span>
          <span style="color: var(--coral-primary); font-weight: 800;">${detail.char}</span>
        </div>

        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="font-size: 13px; font-weight: 800; color: #1E293B;">${currentIndex} / ${totalCount} (cùng bộ thủ)</span>
          <div style="display: flex; gap: 6px;">
            <button class="btn-canvas-action" style="padding: 4px 10px; border-radius: 9999px;" onclick="window.App.prevHanzi()">‹</button>
            <button class="btn-canvas-action" style="padding: 4px 10px; border-radius: 9999px;" onclick="window.App.nextHanzi()">›</button>
          </div>
        </div>
      </div>

      <!-- Main Dashboard Grid (Left 2/3 and Right 1/3) -->
      <div class="dashboard-grid">
        <!-- Left Column -->
        <div>
          <!-- Top 3-Column Showcase Card Row -->
          <div class="hanzi-showcase-3col">
            <!-- Card 1: Canvas / Video Box -->
            <div class="hanzi-canvas-card">
              <button class="audio-play-btn" style="position: absolute; top: 10px; right: 10px; width: 32px; height: 32px; font-size: 14px;" onclick="window.App.playAudio('${detail.char}')">🔊</button>
              <div class="canvas-wrapper" style="width: 140px; height: 140px; border: none; margin: 10px auto;">
                <div class="mizige-background"></div>
                <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: var(--font-chinese); font-size: 100px; font-weight: 900; color: #1E293B;">${detail.char}</div>
              </div>
              <button class="btn-primary-cta" style="width: 100%; justify-content: center; font-size: 12px; padding: 7px 12px; background: var(--coral-primary);" onclick="window.App.playHanziStrokeVideo('${detail.char}')">
                ▶ Xem video nét vẽ
              </button>
            </div>

            <!-- Card 2: Meta, Meaning & Decomposition (Pleco Style) -->
            <div class="hanzi-meta-card">
              <div>
                <div style="display: flex; align-items: baseline; gap: 8px;">
                  <span style="font-family: var(--font-chinese); font-size: 42px; font-weight: 900; color: var(--coral-primary); line-height: 1;">${detail.char}</span>
                  <span style="font-size: 20px; font-weight: 700; color: #1E293B;">${detail.pinyin || ''}</span>
                  <button style="font-size: 14px; color: var(--text-muted); cursor: pointer;" title="Sao chép chữ Hán" onclick="window.App.copyHanzi('${detail.char}')">❐</button>
                  ${detail.frequencyHint ? `<span class="banner-badge banner-badge-level" style="margin-left: auto; font-size: 11px;">${({ very_common: ['Rất thường gặp', 'Very common'], common: ['Thường gặp', 'Common'], less_common: ['Ít gặp', 'Less common'], uncommon: ['Ít gặp', 'Uncommon'], rare: ['Hiếm gặp', 'Rare'] }[detail.frequencyHint] || [String(detail.frequencyHint).replace(/_/g, ' '), String(detail.frequencyHint).replace(/_/g, ' ')])[App.lang === 'VI' ? 0 : 1]}</span>` : ''}
                </div>

                <!-- 4-Grid Meta Box -->
                <div class="hanzi-meta-grid-4">
                  <div>Bộ thủ: <b>${detail.radical ? detail.radical.radical : '—'}</b></div>
                  <div>Số nét: <b>${detail.strokeCount ?? '—'}</b></div>
                  <div>Pinyin phụ: <b>${detail.pinyinAlt || '—'}</b></div>
                </div>

                <!-- Decomposition / Chiết tự (Pleco Standard) -->
                <div style="font-size: 11.5px; color: #475569; background: #F1F5F9; padding: 6px 10px; border-radius: 8px; margin-bottom: 10px; border-left: 3px solid var(--blue-primary);">
                  🧩 <b>Chiết tự:</b> ${detail.decomposition || 'Chưa có dữ liệu chiết tự.'}
                </div>
              </div>

              <div>
                <div style="font-size: 11.5px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-bottom: 2px;">Ý nghĩa</div>
                <div style="font-size: 14.5px; font-weight: 800; color: #1E293B;">${App.mean(detail)}</div>
                ${detail.meaningEn && detail.meaningVi && this.learningMode === 'MODE_B' && this.lang !== 'VI' && detail.meaningEn !== detail.meaningVi ? `<div style="font-size: 12px; color: #2563EB; margin-top: 2px;">(EN: ${detail.meaningEn})</div>` : ''}
              </div>
            </div>

            <!-- Card 3: Video mô phỏng nét vẽ (StrokeOrder.com) -->
            <div class="hanzi-strokes-card">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <div style="font-size: 13.5px; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 6px;">
                  <span>📖</span> <span>Thứ tự nét (${detail.strokeCount ?? '?'} nét)</span>
                </div>
                <button class="audio-play-btn" style="width: 26px; height: 26px; font-size: 11px; background: var(--coral-primary); color: #FFFFFF;" onclick="window.App.animateStrokeOrder('${detail.char}')" title="Phát lại bút thuận">▶</button>
              </div>
              <div style="display: flex; justify-content: center; padding: 8px;">
                <img
                  id="strokeorder-gif"
                  data-char="${detail.char}"
                  src="https://www.strokeorder.com/assets/bishun/animation/${detail.char.codePointAt(0)}.gif"
                  alt="Video mô phỏng nét vẽ chữ ${detail.char}"
                  style="width: 120px; height: 120px; display: block; border-radius: 8px;"
                  loading="lazy"
                />
              </div>
              <p style="font-size: 9.5px; color: var(--text-muted); margin: 2px 0 0; text-align: center;">Nguồn: strokeorder.com</p>
            </div>
          </div>

          <!-- Examples Section (Ví dụ) -->
          <div style="margin-bottom: 20px;">
            <h3 style="font-size: 15px; font-weight: 800; color: #1E293B; margin-bottom: 10px;">Ví dụ</h3>
            <div class="hanzi-examples-grid">
              ${examplesHtml}
            </div>
          </div>

          <!-- Bottom Row: Luyện viết Hán tự -->
          <div class="hanzi-bottom-row-grid">
            <div class="app-card">
              <div style="font-size: 14.5px; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 6px; margin-bottom: 10px;">
                <span>📖</span> <span>Thông tin từ điển</span>
              </div>
              <div style="font-size: 12.5px; color: #475569; line-height: 1.7;">
                ${detail.radical ? `<div>🔸 Bộ <b>${detail.radical.radical}</b> — ${App.mean(detail.radical)}</div>` : ''}
                <div>🔸 Mức độ phổ biến: <b>${detail.frequencyHint || 'chưa xác định'}</b></div>
                <div>🔸 Số từ vựng liên quan trong chương trình: <b>${(detail.relatedWords || []).length}</b></div>
              </div>
            </div>

            <!-- Card Right: Luyện viết Hán tự -->
            <div class="app-card">
              <div style="font-size: 14.5px; font-weight: 800; color: #1E293B; display: flex; align-items: center; gap: 6px; margin-bottom: 10px;">
                <span>✍️</span> <span>Luyện viết Hán tự</span>
              </div>

              <div style="display: flex; gap: 14px; align-items: center;">
                <!-- Mizige Writing Canvas -->
                <div class="canvas-wrapper" style="width: 100px; height: 100px; flex-shrink: 0;">
                  <div class="mizige-background"></div>
                  <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: var(--font-chinese); font-size: 64px; font-weight: 900; color: #CBD5E1;">${detail.char}</div>
                  <canvas id="hanzi-writing-canvas" width="100" height="100" class="interactive-canvas"></canvas>
                </div>

                <div style="flex: 1; display: flex; flex-direction: column; gap: 8px;">
                  <div style="display: flex; gap: 8px; margin-top: 4px;">
                    <button class="btn-canvas-action btn-canvas-primary" style="flex: 1; justify-content: center; font-size: 11.5px; padding: 6px;" onclick="window.App.initWritingCanvas()">✍️ Viết tay</button>
                    <button class="btn-canvas-action" style="flex: 1; justify-content: center; font-size: 11.5px; padding: 6px;" onclick="window.App.animateStrokeOrder('${detail.char}')">✏️ Xem nét bút</button>
                  </div>
                  <button class="btn-canvas-action" style="justify-content: center; font-size: 11.5px; padding: 6px;" onclick="window.App.printCurrentHanzi()">🖨️ In phiếu tập viết (A4)</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: Sidebar (Radical Family, Related Vocab, Challenges) -->
        <div>
          <!-- Card 1: Cùng bộ thủ -->
          <div class="app-card" style="margin-bottom: 16px;">
            <div class="card-header-row">
              <h3 class="card-title" style="font-size: 14px; font-weight: 800; display: flex; align-items: center; gap: 6px;">
                <span>⭐</span> <span>Cùng bộ thủ ${detail.radical ? detail.radical.radical : ''}</span>
              </h3>
              <a href="#/radicals" class="card-link-action" style="font-size: 12px;">Xem tất cả bộ thủ →</a>
            </div>

            <div class="radical-family-strip">
              ${radicalFamilyHtml}
            </div>
          </div>

          <!-- Card 2: Từ vựng liên quan -->
          <div class="app-card" style="margin-bottom: 16px;">
            <div class="card-header-row">
              <h3 class="card-title" style="font-size: 14px; font-weight: 800; display: flex; align-items: center; gap: 6px;">
                <span>📖</span> <span>Từ vựng liên quan</span>
              </h3>
              <a href="#/vocabulary" class="card-link-action" style="font-size: 12px;">Xem thêm →</a>
            </div>

            <div class="related-vocab-list-rows">
              ${relatedVocabHtml}
            </div>
          </div>

          <!-- Card 3: Thử thách Hán tự -->
          <div class="app-card">
            <div class="card-header-row">
              <h3 class="card-title" style="font-size: 14px; font-weight: 800; display: flex; align-items: center; gap: 6px;">
                <span>🏆</span> <span>Thử thách Hán tự</span>
              </h3>
              <a href="#/practice" class="card-link-action" style="font-size: 12px;">Làm bài ngay →</a>
            </div>

            <div class="challenges-3cards-grid">
              <div class="challenge-mini-card challenge-card-green" onclick="window.App.openHanziChallenge('recognize')">
                <span style="font-size: 20px;">🎮</span>
                <b style="font-size: 12px;">Nhận diện</b>
                <span style="font-size: 10px; opacity: 0.85;">Chọn Hán tự đúng</span>
              </div>

              <div class="challenge-mini-card challenge-card-blue" onclick="window.App.openHanziChallenge('write')">
                <span style="font-size: 20px;">✏️</span>
                <b style="font-size: 12px;">Viết theo</b>
                <span style="font-size: 10px; opacity: 0.85;">Luyện viết nét</span>
              </div>

              <div class="challenge-mini-card challenge-card-orange" onclick="window.App.openHanziChallenge('match')">
                <span style="font-size: 20px;">🧩</span>
                <b style="font-size: 12px;">Ghép nghĩa</b>
                <span style="font-size: 10px; opacity: 0.85;">Nối Hán tự với nghĩa</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    setTimeout(() => this.initWritingCanvas(), 100);
  },

  nextHanzi() {
    const siblings = this.activeHanziSiblings;
    if (!siblings || siblings.length < 2) return;
    const idx = siblings.findIndex((s) => s.char === this.activeHanziChar);
    const nextIdx = idx >= 0 && idx < siblings.length - 1 ? idx + 1 : 0;
    window.location.hash = `#/hanzi/${encodeURIComponent(siblings[nextIdx].char)}`;
  },

  // Print helpers for the Hán tự / Tập viết page. Chars come from the
  // currently loaded detail / same-radical list (activeHanziSiblings).
  printCurrentHanzi() {
    const c = (this.activeHanziSiblings || []).find((x) => x.char === this.activeHanziChar);
    this.printWritingSheet(this.activeHanziChar, c?.pinyin || '', App.mean(c));
  },

  printHanziSiblings() {
    const list = (this.activeHanziSiblings || []).map((x) => ({ char: x.char, pinyin: x.pinyin || '', meaning: App.mean(x) }));
    if (list.length) this.printWritingSheetMulti(list);
  },

  prevHanzi() {
    const siblings = this.activeHanziSiblings;
    if (!siblings || siblings.length < 2) return;
    const idx = siblings.findIndex((s) => s.char === this.activeHanziChar);
    const prevIdx = idx > 0 ? idx - 1 : siblings.length - 1;
    window.location.hash = `#/hanzi/${encodeURIComponent(siblings[prevIdx].char)}`;
  },

  copyHanzi(text) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      this.showToast(`Đã sao chép chữ Hán: ${text}`);
    } else {
      this.showToast(`Chữ Hán: ${text}`);
    }
  },

  playHanziStrokeVideo(char) {
    this.showToast(`Đang phát video mô phỏng thứ tự nét cho chữ: ${char} 🎬`);
    this.animateStrokeOrder(char);
  },

  openHanziChallenge(type) {
    const titles = {
      recognize: 'Thử thách Nhận diện chữ Hán 🎮',
      write: 'Thử thách Luyện viết nét chữ ✏️',
      match: 'Thử thách Nối Hán tự với nghĩa 🧩'
    };
    this.showToast(`Đang mở: ${titles[type] || 'Thử thách Hán tự'}`);
    window.location.hash = '#/practice';
  },

  // ============================================================
  // "BỘ THỦ" (RADICALS) BROWSER — new pages: a 214-radical grid
  // (GET /api/radicals) and, per radical, its character list
  // (GET /api/radicals/:number/characters), reusing the same visual
  // language as the Hán tự explorer above.
  // ============================================================
  async renderRadicals(container) {
    container.innerHTML = `<div class="loading-spinner">Đang tải 214 bộ thủ...</div>`;
    try {
      const res = await fetch(`${API_BASE}/radicals`);
      const json = await res.json();
      const radicals = json.success ? json.data.map(window.RadicalsEn.localizeRadical) : [];

      const cardsHtml = radicals.map((r) => `
        <div class="app-card" style="text-align:center; padding:14px 8px; cursor:pointer;" onclick="window.location.hash = '#/radicals/${r.number}'">
          <div style="font-size:10px; color:var(--text-muted); font-weight:700;">#${r.number}</div>
          <div style="font-family: var(--font-chinese); font-size: 30px; font-weight: 900; color: #1E293B; margin: 4px 0;">${r.radical}</div>
          <div style="font-size: 11.5px; color: var(--blue-primary); font-weight: 700;">${r.pinyin || ''}</div>
          <div style="font-size: 10.5px; color: #475569; margin-top: 2px; min-height: 28px;">${App.mean(r)}</div>
          <div style="font-size: 10px; color: var(--text-muted); margin-top: 4px; background:#F1F5F9; border-radius:9999px; padding:2px 8px; display:inline-block;">${r.characterCount} chữ</div>
        </div>
      `).join('');

      container.innerHTML = `
        <div class="page-banner">
          <div class="banner-inner">
            <div class="banner-content">
              <h1 class="banner-title" style="font-size: 28px; font-weight: 900; color: #1E293B;">214 Bộ thủ Khang Hy</h1>
              <p class="banner-subtitle" style="font-size: 14px; color: #64748B;">Chọn một bộ thủ để xem toàn bộ Hán tự thuộc bộ đó trong chương trình học.</p>
            </div>
            <div class="banner-mascot-box">🀄</div>
          </div>
        </div>

        <div class="subnav-tabs" style="margin-bottom: 16px;">
          <button class="subnav-tab" onclick="window.location.hash = '#/hanzi'">🏮 Học Hán tự</button>
          <button class="subnav-tab active" style="background: var(--coral-primary); color: #FFFFFF; font-weight: 700;">🀄 Bộ thủ</button>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap:10px;">
          ${cardsHtml}
        </div>
      `;
    } catch (e) {
      container.innerHTML = `<div class="app-card">Lỗi tải danh sách bộ thủ: ${e.message}</div>`;
    }
  },

  async renderRadicalCharacters(container, radicalNumber) {
    container.innerHTML = `<div class="loading-spinner">Đang tải danh sách chữ Hán...</div>`;
    try {
      const [radicalsRes, charsRes] = await Promise.all([
        fetch(`${API_BASE}/radicals`),
        fetch(`${API_BASE}/radicals/${radicalNumber}/characters`),
      ]);
      const radicalsJson = await radicalsRes.json();
      const charsJson = await charsRes.json();
      const radical = radicalsJson.success ? window.RadicalsEn.localizeRadical(radicalsJson.data.find((r) => r.number === radicalNumber)) : null;
      const characters = charsJson.success ? charsJson.data.map(window.RadicalsEn.localizeChar) : [];

      if (!radical) {
        container.innerHTML = `<div class="app-card mascot-empty"><img src="/assets/mascot/thinking.png" alt="" style="height:90px;width:auto;"><span>Không tìm thấy bộ thủ #${radicalNumber}. <a href="#/radicals">← Quay lại</a></span></div>`;
        return;
      }

      const cardsHtml = characters.map((c) => `
        <div class="app-card" style="text-align:center; padding:14px 8px; cursor:pointer;" onclick="window.location.hash = '#/hanzi/${encodeURIComponent(c.char)}'">
          <div style="font-family: var(--font-chinese); font-size: 32px; font-weight: 900; color: #1E293B;">${c.char}</div>
          <div style="font-size: 12px; color: var(--blue-primary); font-weight: 700; margin-top: 4px;">${c.pinyin || ''}</div>
          ${c.hanviet ? `<div style="font-size: 11px; color: #BE123C; font-weight: 700;">${c.hanviet.toUpperCase()}</div>` : ''}
          <div style="font-size: 10.5px; color: #475569; margin-top: 2px;">${App.mean(c)}</div>
          <div style="font-size: 10px; color: var(--text-muted); margin-top: 4px;">${c.strokeCount ?? '?'} nét</div>
        </div>
      `).join('');

      container.innerHTML = `
        <div style="font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
          <a href="#/radicals">🀄 Bộ thủ</a>
          <span>></span>
          <span style="color: var(--coral-primary); font-weight: 800;">${radical.radical} (${radical.meaningVi})</span>
        </div>

        <div class="app-card" style="margin-bottom: 16px; display:flex; align-items:center; gap: 16px;">
          <div style="font-family: var(--font-chinese); font-size: 52px; font-weight: 900; color: var(--coral-primary);">${radical.radical}</div>
          <div>
            <div style="font-size: 16px; font-weight: 800; color: #1E293B;">${radical.pinyin || ''}</div>
            <div style="font-size: 13px; color: #475569; margin-top: 2px;">${App.mean(radical)}</div>
            <div style="font-size: 11.5px; color: var(--text-muted); margin-top: 4px;">${radical.strokes} nét · ${radical.characterCount} chữ Hán trong chương trình${(radical.variantForms || []).length ? ` · Biến thể: ${radical.variantForms.join(', ')}` : ''}</div>
          </div>
        </div>

        <h3 style="font-size: 15px; font-weight: 800; color: #1E293B; margin-bottom: 10px;">Chữ Hán thuộc bộ ${radical.radical} (${characters.length})</h3>
        <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap:10px;">
          ${cardsHtml || '<div class="app-card">Chưa có chữ Hán nào trong chương trình học thuộc bộ thủ này.</div>'}
        </div>
      `;
    } catch (e) {
      container.innerHTML = `<div class="app-card">Lỗi tải chữ Hán theo bộ thủ: ${e.message}</div>`;
    }
  },

  initWritingCanvas() {
    const canvas = document.getElementById('hanzi-writing-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#BE123C';

    let isDrawing = false;

    const startDraw = (e) => {
      isDrawing = true;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
      const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;
      ctx.beginPath();
      ctx.moveTo(x, y);
    };

    const draw = (e) => {
      if (!isDrawing) return;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX || (e.touches && e.touches[0].clientX)) - rect.left;
      const y = (e.clientY || (e.touches && e.touches[0].clientY)) - rect.top;
      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const stopDraw = () => {
      isDrawing = false;
    };

    canvas.onmousedown = startDraw;
    canvas.onmousemove = draw;
    canvas.onmouseup = stopDraw;
    canvas.onmouseleave = stopDraw;

    canvas.ontouchstart = startDraw;
    canvas.ontouchmove = draw;
    canvas.ontouchend = stopDraw;
  },

  clearWritingCanvas() {
    const canvas = document.getElementById('hanzi-writing-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      this.showToast('Đã xóa bảng viết');
    }
  },

  highlightStrokeStep(step) {
    document.querySelectorAll('.stroke-step-card').forEach((c, idx) => {
      if (idx === step - 1) c.classList.add('active');
      else c.classList.remove('active');
    });
    this.showToast(`Nét ${step}: Tô màu đỏ thể hiện hướng vẽ chuẩn`);
  },

  animateStrokeOrder(char) {
    const img = document.getElementById('strokeorder-gif');
    if (img) {
      // GIFs only play once per load; re-set the src (with a cache-busting
      // query so the browser doesn't just reuse the already-decoded frame
      // sequence) to replay the animation from the first stroke.
      const target = char || img.dataset.char;
      const codePoint = target.codePointAt(0);
      img.src = `https://www.strokeorder.com/assets/bishun/animation/${codePoint}.gif?t=${Date.now()}`;
      img.scrollIntoView({ behavior: 'smooth', block: 'center' });
      this.showToast(`▶ Đang phát mô phỏng nét vẽ chữ ${target}`);
      return;
    }
    // No inline placeholder on this page (e.g. the standalone Hán tự
    // explorer / Tập viết page) — show the real animation in a popup modal
    // instead of a fake local highlight loop.
    this.showStrokeOrderModal(char);
  },

  showStrokeOrderModal(char) {
    if (!char) return;
    const codePoint = char.codePointAt(0);
    const src = `https://www.strokeorder.com/assets/bishun/animation/${codePoint}.gif?t=${Date.now()}`;

    let overlay = document.getElementById('stroke-modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'stroke-modal-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.6);display:flex;align-items:center;justify-content:center;z-index:9999;';
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
      });
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = `
      <div style="background:#FFFFFF;border-radius:16px;padding:20px;max-width:90vw;text-align:center;position:relative;box-shadow:0 20px 50px rgba(0,0,0,0.25);">
        <button onclick="document.getElementById('stroke-modal-overlay').remove()" style="position:absolute;top:8px;right:8px;background:#F1F5F9;border:none;border-radius:50%;width:30px;height:30px;cursor:pointer;font-size:14px;line-height:1;">✕</button>
        <h3 style="margin:0 0 12px;font-size:15px;font-weight:800;color:#1E293B;">Video mô phỏng nét vẽ: ${char}</h3>
        <img src="${src}" alt="Video mô phỏng nét vẽ chữ ${char}" style="width:260px;height:260px;border-radius:12px;display:block;" />
        <p style="font-size:10px;color:#94A3B8;margin-top:8px;">Nguồn ngoài: strokeorder.com</p>
      </div>
    `;
    this.showToast(`▶ Đang phát mô phỏng nét vẽ chữ ${char}`);
  },

  // Printable A4 character-writing practice sheet (田字格 grid), similar in
  // spirit to an2.net's template generator but scoped to what was asked:
  // one character, user-chosen number of practice rows, A4, print-ready.
  printWritingSheet(char, pinyin, meaning) {
    if (!char) return;
    this.printWritingSheetMulti([{ char, pinyin, meaning }], null);
  },

  // Multi-character version — shows a settings modal (grid style + row
  // count) first, then generates one labeled block per character into the
  // print window. Used by both the single-character button (Section 4) and
  // Section 6's "in cả danh sách" button.
  // Part of speech label for the worksheet header (data uses n. / v. / adj. / adv. ...; "a/b" = both).
  posLabel(pos) {
    const VI = this.lang === 'VI';
    const M = { 'n.': ['Noun', 'Danh từ', '名词'], 'v.': ['Verb', 'Động từ', '动词'], 'adj.': ['Adjective', 'Tính từ', '形容词'], 'adv.': ['Adverb', 'Phó từ / Trạng từ', '副词'],
      'pron.': ['Pronoun', 'Đại từ', '代词'], 'num.': ['Numeral', 'Số từ', '数词'], 'm.': ['Measure word', 'Lượng từ', '量词'], 'part.': ['Particle', 'Trợ từ', '助词'],
      'conj.': ['Conjunction', 'Liên từ', '连词'], 'prep.': ['Preposition', 'Giới từ', '介词'], 'mod.': ['Modal verb', 'Động từ năng nguyện', '能愿动词'], 'aux.': ['Auxiliary', 'Trợ động từ', '助动词'],
      'int.': ['Interjection', 'Thán từ', '叹词'], 'suf.': ['Suffix', 'Hậu tố', '后缀'], 'pref.': ['Prefix', 'Tiền tố', '前缀'], 'proper noun': ['Proper noun', 'Danh từ riêng', '专有名词'], 'proper n.': ['Proper noun', 'Danh từ riêng', '专有名词'] };
    const one = (p) => { const k = String(p).trim().toLowerCase().replace(/^n$/, 'n.'); const m = M[k] || M[k.replace(/\.?$/, '.')]; return m ? `${VI ? m[1] : m[0]} ${m[2]}` : ''; };
    return String(pos || '').split('/').map(one).filter(Boolean).join(' / ');
  },

  printWritingSheetMulti(chars, opts) {
    // opts.annotated (stroke-order lesson): each char gets its stroke names and a note,
    // the 9 order rules, per-step stroke names and the rule each char shows.
    this._printOpts = opts || null;
    if (!chars || !chars.length) return;

    let overlay = document.getElementById('print-sheet-modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'print-sheet-modal-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.6);display:flex;align-items:center;justify-content:center;z-index:9999;';
      overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
      document.body.appendChild(overlay);
    }

    const gridOptions = [
      { value: 'tian', label: '田字格 (Tian Zi Ge) — cross grid, standard for basic practice' },
      { value: 'mi', label: '米字格 (Mi Zi Ge) — cross + diagonals, finer stroke alignment' },
      { value: 'hui', label: '回宫格 (Hui Gong Ge) — inner frame, for spacing' },
      { value: 'plain', label: 'Blank box — no guide lines' },
    ];

    overlay.innerHTML = `
      <div style="background:#FFFFFF;border-radius:16px;padding:22px;max-width:360px;width:90vw;position:relative;box-shadow:0 20px 50px rgba(0,0,0,0.25);">
        <button onclick="document.getElementById('print-sheet-modal-overlay').remove()" style="position:absolute;top:8px;right:8px;background:#F1F5F9;border:none;border-radius:50%;width:30px;height:30px;cursor:pointer;font-size:14px;line-height:1;">✕</button>
        <h3 style="margin:0 0 14px;font-size:15px;font-weight:800;color:#1E293B;">Print writing sheet (${chars.length} items)</h3>

        <label style="display:block;font-size:12.5px;font-weight:700;color:#1E293B;margin-bottom:6px;">Grid style</label>
        <select id="print-sheet-grid-style" style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:8px;font-size:12.5px;margin-bottom:14px;">
          ${gridOptions.map((o, i) => `<option value="${o.value}" ${i === 0 ? 'selected' : ''}>${o.label}</option>`).join('')}
        </select>

        <label style="display:block;font-size:12.5px;font-weight:700;color:#1E293B;margin-bottom:6px;">Rows per character (15 boxes/row)</label>
        <input id="print-sheet-rows" type="number" value="5" min="1" max="30" style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:8px;font-size:12.5px;margin-bottom:18px;" />

        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:#1E293B;margin:-6px 0 18px;cursor:pointer;">
          <input id="print-sheet-steps" type="checkbox" ${opts && opts.annotated ? 'checked' : ''} style="width:16px;height:16px;" />
          ${this.lang === 'VI' ? 'In thứ tự viết (các nét)' : 'Include stroke order'} 笔顺
        </label>

        <button class="btn-primary-cta" style="width:100%;justify-content:center;background:var(--blue-primary);" onclick='window.App._confirmPrintWritingSheet(${JSON.stringify(chars).replace(/'/g, "&apos;")})'>🖨️ Create &amp; Print</button>
      </div>
    `;
  },

  async _confirmPrintWritingSheet(chars) {
    const gridStyle = document.getElementById('print-sheet-grid-style')?.value || 'tian';
    const rowsInput = document.getElementById('print-sheet-rows')?.value;
    const rows = Math.max(1, Math.min(30, parseInt(rowsInput, 10) || 5));
    const withSteps = !!document.getElementById('print-sheet-steps')?.checked; // learner's choice: print the stroke-order guide or not
    document.getElementById('print-sheet-modal-overlay')?.remove();

    const boxesPerRow = 15;
    const win = window.open('', '_blank');
    if (!win) {
      this.showToast('⚠️ Pop-up blocked — please allow pop-ups to print the writing sheet');
      return;
    }
    win.document.write('<p style="font-family:Inter,sans-serif;padding:24px;">Loading stroke order... 正在加载笔顺…</p>');

    // Stroke-order guide: one small figure per step (strokes so far in grey,
    // the stroke being added in red), from Hanzi Writer's open data. A char
    // whose data can't be fetched (offline / not in the dataset) just gets
    // no guide row; the practice grid is unaffected.
    const strokeData = {};
    // every single character, plus each character inside a compound word (for the brush-style tracing guide)
    const needChars = [...new Set(chars.flatMap(c => Array.from(c.char)).filter(ch => /[㐀-鿿]/.test(ch)))];
    await Promise.all(needChars.map(async (char) => {
      try {
        const r = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(char)}.json`);
        if (r.ok) strokeData[char] = (await r.json()).strokes;
      } catch (e) { /* guide omitted for this char */ }
    }));
    const sp = this._printOpts && this._printOpts.annotated
      ? this.activeLesson?.writingExercises?.stroke_order_practice : null;
    const strokeNames = (sp && sp.stroke_names) || {};
    // Per-character explanation: why this char is in the sheet / what to notice.
    const noteOf = {};
    const addNote = (ch, t) => { (noteOf[ch] = noteOf[ch] || []).push(t); };
    ((sp && sp.sections) || []).forEach((sec) => {
      if (sec.kind === 'strokes') {
        sec.items.forEach((it) => it.examples.forEach((ch) => addNote(ch, `Có nét <b>${it.name_vi}</b> (${it.symbol})`)));
      } else if (sec.kind === 'rules') {
        sec.items.forEach((it) => it.examples.forEach((ch) => addNote(ch, `Quy tắc: <b>${it.rule_vi}</b> (${it.rule_zh})${it.note && it.examples.length === 1 ? ' — ' + it.note : ''}`)));
      } else if (sec.kind === 'radicals') {
        sec.families.forEach((f) => f.examples.forEach((ch) => addNote(ch, f.title_vi)));
        sec.own_char.examples.forEach((ch) => addNote(ch, `${sec.own_char.title_vi}`));
        sec.partial.examples.forEach((ch) => addNote(ch, `${sec.partial.title_vi}`));
        sec.positions.forEach((pos) => {
          addNote(pos.hanzi, `${pos.pos_vi}: ${pos.detail_vi}`);
          pos.extra.forEach((ch) => addNote(ch, `Cùng kiểu vị trí bộ thủ với ${pos.hanzi} (${pos.pos_vi})`));
        });
      }
    });
    // Tracing guide drawn from the stroke outlines (thin-to-thick brush strokes) instead of a plain font glyph
    const guideGlyph = (c) => {
      const st = strokeData[c];
      if (!st || !st.length) return `<span class="tzg-guide">${c}</span>`;
      return `<svg class="tzg-guide tzg-brush" viewBox="0 0 1024 1024"><g transform="scale(1,-1) translate(0,-900)">${st.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
    };
    // Stroke-order figures of one character (array of html figures); `base` = number of strokes already numbered before it.
    const stepFigs = (char, base, withNames) => {
      const strokes = strokeData[char];
      if (!strokes || !strokes.length) return [];
      const names = withNames && strokeNames[char] && strokeNames[char].length === strokes.length ? strokeNames[char] : null;
      return strokes.map((_, i) => {
        const paths = strokes.slice(0, i + 1).map((d, j) =>
          `<path d="${d}" fill="${j === i ? '#E11D48' : '#475569'}"/>`).join('');
        return `<div class="step-fig"><svg viewBox="0 0 1024 1024" width="100%" height="100%"><g transform="scale(1,-1) translate(0,-900)">${paths}</g></svg><span class="step-num">${base + i + 1}${names ? ` <span class="step-name">${names[i]}</span>` : ''}</span></div>`;
      });
    };
    // all strokes of a word on ONE line: figures shrink to fit the 182 mm text width (max 13 mm each)
    const oneLine = (figs) => { const w = Math.min(13, Math.floor(((182 - (figs.length - 1)) / figs.length) * 10) / 10); return `<div class="steps one" style="--fw:${w}mm;--fs:${w < 9 ? 6 : 9}px">${figs.join('')}</div>`; };
    const buildSteps = (char) => {
      const parts = Array.from(char);
      if (parts.length > 1) { // compound word: ONE continuous strip (今 then 天), no per-character split
        let n = 0; const figs = [];
        parts.forEach((c) => { const f = stepFigs(c, 0, false); n += f.length; figs.push(...f); });
        return figs.length ? `<div class="steps-label">Thứ tự nét (${n} nét):</div>${oneLine(figs)}` : '';
      }
      const figs = stepFigs(char, 0, true);
      if (!figs.length) return '';
      const names = strokeNames[char] && strokeNames[char].length === figs.length ? strokeNames[char] : null;
      const rule = noteOf[char] ? `<div class="rule-line">${noteOf[char].join('<br>')}</div>` : '';
      return `<div class="steps-label">Thứ tự nét (${figs.length} nét):</div>${names ? `<div class="steps steps-named">${figs.join('')}</div>` : oneLine(figs)}${rule}`;
    };

    // Guide-line background per grid style, drawn as an inline SVG data-URI
    // so diagonals (米字格) and the inset frame (回宫格) are possible — plain
    // CSS gradients can only do the 田字格 cross cleanly.
    const GRID_SVG = {
      tian: '<line x1="50" y1="2" x2="50" y2="98"/><line x1="2" y1="50" x2="98" y2="50"/>',
      mi: '<line x1="50" y1="2" x2="50" y2="98"/><line x1="2" y1="50" x2="98" y2="50"/><line x1="4" y1="4" x2="96" y2="96"/><line x1="96" y1="4" x2="4" y2="96"/>',
      hui: '<rect x="18" y="18" width="64" height="64" fill="none"/>',
      plain: '',
    };
    const svgLines = GRID_SVG[gridStyle] || GRID_SVG.tian;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' stroke='#94A3B8' stroke-width='1' stroke-dasharray='3,2'>${svgLines}</svg>`;
    const boxBackgroundCss = svgLines ? `background-image: url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}"); background-size: 100% 100%;` : '';

    const buildRows = (char) => {
      let rowsHtml = '';
      const wch = Array.from(char);
      if (wch.length > 1) {
        // Compound word: one box per character, repeated across the row; first copy in each row is the faint guide.
        const reps = Math.max(1, Math.floor(boxesPerRow / wch.length));
        for (let r = 0; r < rows; r++) {
          let rowBoxes = '';
          for (let k = 0; k < reps; k++) {
            wch.forEach((c) => { rowBoxes += `<div class="tzg-box">${k === 0 ? guideGlyph(c) : ''}</div>`; });
            if (k < reps - 1) rowBoxes += '<div class="tzg-gap"></div>'; // small gap between two copies of the word
          }
          rowsHtml += `<div class="tzg-row word">${rowBoxes}</div>`;
        }
        return rowsHtml;
      }
      for (let r = 0; r < rows; r++) {
        let boxesHtml = '';
        for (let b = 0; b < boxesPerRow; b++) {
          boxesHtml += `<div class="tzg-box">${b === 0 ? guideGlyph(char) : ''}</div>`;
        }
        rowsHtml += `<div class="tzg-row">${boxesHtml}</div>`;
      }
      return rowsHtml;
    };

    const VIs = this.lang === 'VI';
    const showSteps = withSteps;
    const sectionsHtml = chars.map(({ char, pinyin, meaning, pos, ex }) => {
      const pl = pos ? this.posLabel(pos) : '';
      return `
      <div class="char-section">
        <div class="char-section-label">
          ${char}${pinyin ? ` <span class="char-section-pinyin">(${pinyin})</span>` : ''}
          ${pl ? ` <span class="char-section-pos">[${pl}]</span>` : ''}
          ${meaning ? ` <span class="char-section-meaning">— ${meaning}</span>` : ''}
        </div>
        ${showSteps ? buildSteps(char) : ''}
        ${buildRows(char)}
        ${ex ? `<div class="ex-line"><span>${VIs ? 'Ví dụ' : 'Example'} 例句:</span></div>` : ''}
      </div>
    `; }).join('');

    win.document.open();
    win.document.write(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>Writing practice sheet 书写练习纸 — ${chars.map(c => c.char).join('')}</title>
        <!-- same self-hosted fonts as the app (absolute URL: this window is written by script) -->
        <link rel="stylesheet" href="${window.location.origin}/styles/fonts.css" />
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; }
          body { font-family: 'Inter', 'Noto Sans SC', sans-serif; font-synthesis: none; margin: 0; padding: 0; }
          .sheet-header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 14px; border-bottom: 2px solid #1E293B; padding-bottom: 8px; }
          .sheet-title { font-size: 20px; font-weight: 800; color: #1E293B; }
          .sheet-char { font-size: 15px; color: #475569; }
          .sheet-meta { font-size: 11px; color: #94A3B8; }
          .char-section { margin-bottom: 10mm; page-break-inside: avoid; }
          .char-section-label { font-family: 'Noto Sans SC', 'Inter', sans-serif; font-size: 14px; font-weight: 700; color: #1E293B; margin-bottom: 4mm; }
          .char-section-pinyin { font-family: 'Inter', sans-serif; font-size: 12px; font-weight: 600; color: var(--blue-primary, #2563EB); }
          .char-section-meaning { font-size: 12px; font-weight: 500; color: #475569; font-family: 'Inter', sans-serif; }
          .char-section-pos { font-size: 11px; font-weight: 700; color: #7C3AED; background: #EDE9FE; border-radius: 3px; padding: 0 4px; font-family: 'Noto Sans SC', 'Inter', sans-serif; }
          .ex-line { margin-top: 3mm; height: 9mm; border-bottom: 1px solid #1E293B; font-size: 10px; color: #64748B; display: flex; align-items: flex-end; font-family: 'Noto Sans SC', 'Inter', sans-serif; }
          .steps { display: flex; flex-wrap: wrap; gap: 2mm; margin-bottom: 4mm; }
          .steps-named .step-fig { width: 19mm; }
          .steps-named .step-fig svg { height: 19mm; }
          .steps-named .step-fig { padding-bottom: 7mm; }
          .step-name { display: block; font-size: 9px; font-weight: 600; color: #334155; line-height: 1.1; padding: 0 1px; }
          .rule-line { font-size: 11px; color: #92400E; background: #FEF3C7; border-radius: 2mm; padding: 1mm 2.5mm; margin: -1mm 0 3mm; line-height: 1.5; }
          .steps.one { flex-wrap: nowrap; gap: 1mm; }
          .steps.one .step-fig { width: var(--fw); flex: none; padding-bottom: 3.5mm; }
          .steps.one .step-fig svg { height: var(--fw); }
          .steps.one .step-num { font-size: var(--fs); }
          .steps-label { font-size: 11px; color: #475569; margin-bottom: 2mm; }
          .step-fig { width: 13mm; position: relative; border: 1px solid #CBD5E1; text-align: center; padding-bottom: 4mm; }
          .step-fig svg { display: block; height: 13mm; }
          .step-num { position: absolute; bottom: 0; left: 0; right: 0; font-size: 9px; color: #E11D48; font-weight: 700; }
          .step-fig, .step-fig svg { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .tzg-row { display: flex; gap: 2mm; margin-bottom: 2mm; }
          .tzg-row.word { gap: 0; }
          .tzg-row.word .tzg-box + .tzg-box { margin-left: -1px; }
          .tzg-gap { width: 3mm; flex-shrink: 0; }
          .tzg-box {
            width: 10mm; height: 10mm; border: 1px solid #1E293B; position: relative;
            flex-shrink: 0; ${boxBackgroundCss}
            /* Chrome/Edge skip background-image on print unless the user
               manually ticks "Background graphics" in the print dialog —
               these two properties force it to print regardless. */
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .tzg-guide { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 8.5mm; color: #CBD5E1; font-family: 'Noto Sans SC', 'Inter', sans-serif; font-weight: 500; }
          .tzg-brush { padding: 0.8mm; width: 100%; height: 100%; left: 0; top: 0; }
          .tzg-brush path { fill: #CBD5E1; }
          .tzg-brush, .tzg-brush path { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @media print {
            .no-print { display: none; }
            .tzg-box { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="sheet-header">
          <div>
            <div class="sheet-title">Chinese character writing worksheet 汉字练字纸${this._printOpts && this._printOpts.title ? ' — ' + this._printOpts.title : ''}</div>
            <div class="sheet-char">${chars.length} items (characters &amp; words) — HanziiNextGen</div>
          </div>
          <div class="sheet-meta">Name: ______________________ &nbsp; Date: ___/___/______</div>
        </div>
        <button class="no-print" onclick="document.fonts.ready.then(function(){window.print()})" style="margin-bottom:12px;padding:8px 16px;font-weight:600;font-family:inherit;cursor:pointer;">🖨️ Print this sheet 打印</button>
        <script>
          // make sure the Chinese guide glyphs (lazy subsets) and Inter are loaded before the sheet is printed
          document.fonts.load('500 30px "Noto Sans SC"', ${JSON.stringify(Array.from(new Set(chars.map((c) => c.char).join(''))).join(''))});
          document.fonts.load('400 14px "Inter"', 'nǐ hǎo');
          document.fonts.load('600 14px "Inter"', 'Name Date');
        <\/script>
        ${sectionsHtml}
      </body>
      </html>
    `);
    win.document.close();
  },

  // ============================================================
  // 8. GRAMMAR MODULE (Ngữ pháp.png)
  // ============================================================
  async renderGrammar(container) {
    container.innerHTML = `
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <h1 class="banner-title">Ngữ pháp trọng điểm</h1>
            <p class="banner-subtitle">Học ngữ pháp theo chủ đề, dễ hiểu, có công thức và nhiều câu ví dụ thực tế.</p>
          </div>
          <div class="banner-mascot-box">
            <div class="mascot-speech-bubble">Hiểu ngữ pháp, tự tin nói! 💬</div>
            <div class="mascot-hero-avatar"><img src="/assets/mascot/idea.png" alt="HanziiNextGen mascot" loading="lazy"></div>
          </div>
        </div>
      </div>

      <div class="app-card">
        <h3 style="font-size: 18px; font-weight: 800; color: #1E293B; margin-bottom: 12px;">1. Đại từ nhân xưng (我, 你, 他/她, 我们, 你们, 他们)</h3>
        <p style="color: var(--text-secondary); margin-bottom: 16px;">Dùng để chỉ người trong giao tiếp. Thêm 们 (men) để tạo thành số nhiều.</p>

        <div style="background: var(--bg-subtle); border-radius: 12px; padding: 16px; margin-bottom: 16px;">
          <div style="font-weight: 700; color: #1E293B; margin-bottom: 6px;">💡 Cấu trúc & Lưu ý:</div>
          <div style="font-size: 13.5px; color: var(--text-secondary); line-height: 1.6;">
            • Đại từ nhân xưng thường đứng trước động từ làm chủ ngữ.<br />
            • Không có biến đổi hình thái theo ngôi như tiếng Anh.<br />
            • Trong văn nói, có thể dùng cách xưng hô thân mật hoặc lịch sự (您 nín).
          </div>
        </div>

        <div class="grid-2col">
          <div style="padding: 12px; border: 1px solid var(--border-color); border-radius: 10px;">
            <div style="font-family: var(--font-chinese); font-weight: 700; font-size: 16px;">我是学生。</div>
            <div style="font-size: 12px; color: var(--blue-primary);">Wǒ shì xuésheng.</div>
            <div style="font-size: 12.5px; color: var(--text-primary);">Tôi là học sinh.</div>
          </div>
          <div style="padding: 12px; border: 1px solid var(--border-color); border-radius: 10px;">
            <div style="font-family: var(--font-chinese); font-weight: 700; font-size: 16px;">她是我的妈妈。</div>
            <div style="font-size: 12px; color: var(--blue-primary);">Tā shì wǒ de māma.</div>
            <div style="font-size: 12.5px; color: var(--text-primary);">Cô ấy là mẹ của tôi.</div>
          </div>
        </div>
      </div>
    `;
  },

  // ============================================================
  // 9. CONVERSATION MODULE (Hội thoại.png)
  // ============================================================
  async renderConversation(container) {
    const enLine = this.learningMode === 'MODE_B'
      ? `<div style="color: #2563EB; font-size: 12px;">(EN: Hello! Welcome! What would you like to buy?)</div>`
      : '';

    container.innerHTML = `
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <h1 class="banner-title">Luyện Hội thoại ngữ cảnh</h1>
            <p class="banner-subtitle">Luyện hội thoại qua các tình huống thực tế, phản xạ tự nhiên như người bản xứ.</p>
          </div>
          <div class="banner-mascot-box">
            <div class="mascot-speech-bubble">Cùng nói tiếng Trung nhé! 🗣️</div>
            <div class="mascot-hero-avatar"><img src="/assets/mascot/hello.png" alt="HanziiNextGen mascot" loading="lazy"></div>
          </div>
        </div>
      </div>

      <div class="app-card" style="margin-bottom: 20px;">
        <div style="font-size: 12px; font-weight: 700; color: var(--coral-primary); text-transform: uppercase; margin-bottom: 12px;">🛍️ Chủ đề: Đi mua sắm • Tại cửa hàng</div>
        
        <div style="display: flex; flex-direction: column; gap: 16px;">
          <!-- Dialogue Line 1 -->
          <div style="display: flex; gap: 14px; align-items: flex-start;">
            <div style="font-size: 32px;">👩‍💼</div>
            <div style="background: #FFF1F1; padding: 14px 18px; border-radius: 16px; flex: 1;">
              <div style="font-family: var(--font-chinese); font-size: 18px; font-weight: 800; color: #1E293B;">你好！欢迎光临！请问你想买什么？</div>
              <div style="font-size: 13px; color: var(--blue-primary); font-weight: 600;">Nǐ hǎo! Huānyíng guānglín! Qǐngwèn nǐ xiǎng mǎi shénme?</div>
              <div style="font-size: 13px; color: var(--text-primary);">Xin chào! Chào mừng bạn! Bạn muốn mua gì ạ?</div>
              ${enLine}
            </div>
            <button class="audio-play-btn" style="width: 36px; height: 36px;" onclick="window.App.playAudio('你好！欢迎光临！请问你想买什么？')">🔊</button>
          </div>

          <!-- Dialogue Line 2 -->
          <div style="display: flex; gap: 14px; align-items: flex-start; justify-content: flex-end;">
            <button class="audio-play-btn" style="width: 36px; height: 36px;" onclick="window.App.playAudio('我想买一件外套。')">🔊</button>
            <div style="background: #EFF6FF; padding: 14px 18px; border-radius: 16px; max-width: 75%;">
              <div style="font-family: var(--font-chinese); font-size: 18px; font-weight: 800; color: #1E293B;">我想买一件外套。</div>
              <div style="font-size: 13px; color: var(--blue-primary); font-weight: 600;">Wǒ xiǎng mǎi yí jiàn wàitào.</div>
              <div style="font-size: 13px; color: var(--text-primary);">Tôi muốn mua một chiếc áo khoác.</div>
            </div>
            <div><img src="/assets/mascot/hello.png" alt="" style="height:44px;width:auto;vertical-align:middle;"></div>
          </div>
        </div>
      </div>
    `;
  },

  // ============================================================
  // 10. PROGRESS TRACKING (Tiến độ học tập.png)
  // ============================================================
  async renderProgress(container) {
    await this.fetchProgress();
    const pr = this.progress || { streak: 0, bestStreak: 0, level: 0, xp: 0, xpNext: 500, xpToNext: 500, xpInLevel: 0, xpPerLevel: 500, completedLessons: 0, totalLessons: 0, lessonPercent: 0, attemptsTotal: 0, attemptsCorrect: 0, accuracyPercent: null, levels: [] };
    container.innerHTML = `
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <h1 class="banner-title">Tiến độ học tập</h1>
            <p class="banner-subtitle">Theo dõi hành trình của bạn, duy trì thói quen và chinh phục mục tiêu!</p>
          </div>
          <div class="banner-mascot-box">
            <div class="mascot-speech-bubble">Cố lên! Bạn đang tiến bộ rất tốt! 🚀</div>
            <div class="mascot-hero-avatar"><img src="/assets/mascot/cheer.png" alt="HanziiNextGen mascot" loading="lazy"></div>
          </div>
        </div>
      </div>

      <div class="grid-4col" style="margin-bottom: 24px;">
        <div class="app-card">
          <div style="font-size: 11px; font-weight: 700; color: var(--text-muted);">ĐỘ CHÍNH XÁC LUYỆN TẬP</div>
          <div style="font-size: 22px; font-weight: 800; color: #1E293B; margin: 4px 0;">${pr.accuracyPercent == null ? 'Chưa có' : pr.accuracyPercent + '%'}</div>
          <div style="font-size: 11px; color: var(--text-muted); font-weight: 600;">${pr.attemptsCorrect}/${pr.attemptsTotal} câu đúng</div>
        </div>
        <div class="app-card">
          <div style="font-size: 11px; font-weight: 700; color: var(--text-muted);">SỐ BÀI ĐÃ HOÀN THÀNH</div>
          <div style="font-size: 22px; font-weight: 800; color: #1E293B; margin: 4px 0;">${pr.completedLessons} / ${pr.totalLessons} bài</div>
          <div style="font-size: 11px; color: var(--blue-primary); font-weight: 600;">Đạt ${pr.lessonPercent}% lộ trình</div>
        </div>
        <div class="app-card">
          <div style="font-size: 11px; font-weight: 700; color: var(--text-muted);">CHUỖI HỌC LIÊN TIẾP</div>
          <div style="font-size: 22px; font-weight: 800; color: #EA580C; margin: 4px 0;">${pr.streak} ngày 🔥</div>
          <div style="font-size: 11px; color: var(--text-muted); font-weight: 600;">Kỷ lục: ${pr.bestStreak} ngày</div>
        </div>
        <div class="app-card">
          <div style="font-size: 11px; font-weight: 700; color: var(--text-muted);">CẤP ĐỘ HIỆN TẠI</div>
          <div style="font-size: 22px; font-weight: 800; color: var(--coral-primary); margin: 4px 0;">Lv. ${pr.level}</div>
          <div style="font-size: 11px; color: var(--text-muted); font-weight: 600;">${pr.xp} / ${pr.xpNext} XP — còn ${pr.xpToNext} XP để lên Lv. ${pr.level + 1}</div>
        </div>
      </div>

      <div class="app-card">
        <h3 class="card-title" style="margin-bottom: 12px;">📚 Tiến độ theo cấp độ</h3>
        ${pr.levels.map(lv => `
          <div class="progress-metric-row" style="margin-bottom: 10px;">
            <span class="metric-name" style="min-width: 190px;">${lv.name || lv.code} (${lv.completed}/${lv.total})</span>
            <div class="metric-bar-bg"><div class="metric-bar-fill" style="width: ${lv.percent}%; background: #10B981;"></div></div>
            <span class="metric-percent">${lv.percent}%</span>
          </div>`).join('')}
        <p style="font-size: 11px; color: var(--text-muted); margin-top: 10px;">XP = 20 mỗi bài hoàn thành + 5 mỗi câu luyện tập đúng. Cấp độ tăng sau mỗi 500 XP.</p>
      </div>
    `;
  },

  // ============================================================
  // 11. SETTINGS & DUAL LEARNING MODE CONFIG (Cài đặt.png)
  // ============================================================
  async renderSettings(container) {
    const isModeA = this.learningMode === 'MODE_A';

    container.innerHTML = `
      <div class="page-banner">
        <div class="banner-inner">
          <div class="banner-content">
            <h1 class="banner-title">Cài đặt</h1>
            <p class="banner-subtitle">Tùy chỉnh trải nghiệm học tập và chế độ hiển thị theo nhu cầu của bạn.</p>
          </div>
          <div class="banner-mascot-box">
            <div class="mascot-speech-bubble">Cài đặt theo cách của bạn! ⚙️</div>
            <div class="mascot-hero-avatar"><img src="/assets/mascot/idea.png" alt="HanziiNextGen mascot" loading="lazy"></div>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div>
          <!-- Learning language: the learner chooses Chinese–Vietnamese or Chinese–English -->
          <div class="app-card" id="set-lang-card" data-no-i18n style="margin-bottom: 24px; border: 2px solid var(--coral-border);">
            <div class="card-header-row">
              <h3 class="card-title">🌐 ${this.lang === 'VI' ? 'Ngôn ngữ học tập' : 'Learning language'} 学习语言</h3>
            </div>
            <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px;">
              ${this.lang === 'VI' ? 'Chọn ngôn ngữ dùng cho nghĩa từ, câu ví dụ, giải thích và giao diện.' : 'Choose the language for meanings, examples, explanations and the interface.'} 选择词义、例句、讲解和界面使用的语言。
            </p>
            <div style="display: flex; flex-direction: column; gap: 12px;">
              ${(this.lang === 'VI'
                ? [['VI', '🇻🇳', 'Trung – Việt', '中文–越南语', 'Hiển thị: Hán tự + Pinyin + Hán-Việt + tiếng Việt, giao diện tiếng Việt.'],
                   ['EN', '🇬🇧', 'Trung – Anh', '中文–英语', 'Hiển thị: Hán tự + Pinyin + nghĩa tiếng Anh, giao diện tiếng Anh.']]
                : [['VI', '🇻🇳', 'Chinese – Vietnamese', '中文–越南语', 'Shows: Hanzi + Pinyin + Sino-Vietnamese + Vietnamese meanings, Vietnamese interface.'],
                   ['EN', '🇬🇧', 'Chinese – English', '中文–英语', 'Shows: Hanzi + Pinyin + English meanings, English interface.']]).map(([code, flag, name, sub, desc]) => {
                const on = this.lang === code;
                return `<label style="display: flex; align-items: flex-start; gap: 14px; padding: 16px; border: 2px solid ${on ? 'var(--coral-primary)' : 'var(--border-color)'}; background: ${on ? '#FFF1F2' : '#fff'}; border-radius: 14px; cursor: pointer;">
                  <input type="radio" name="display_lang_radio" value="${code}" ${on ? 'checked' : ''} onchange="window.App.setDisplayLang('${code}')" style="margin-top: 4px;" />
                  <div><div style="font-weight: 800; font-size: 15px; color: #1E293B;">${flag} ${name} <span style="font-weight:600;color:#64748B;font-size:13px;">· ${sub}</span></div>
                  <div style="font-size: 12.5px; color: var(--text-secondary); margin-top: 2px;">${desc}</div></div></label>`;
              }).join('')}
            </div>
            <div id="set-lang-msg" style="font-size:13px;margin-top:12px;min-height:18px;color:var(--text-secondary);"></div>
          </div>

          <!-- Other Settings -->
          <div class="app-card">
            <h3 class="card-title" style="margin-bottom: 16px;">⚙️ Tùy chọn học tập</h3>
            <div style="display: flex; flex-direction: column; gap: 14px; font-size: 13.5px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>Giọng phát âm:</span>
                <b>Giọng chuẩn Bắc Kinh 🇨🇳</b>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>Tốc độ phát âm:</span>
                <b>Bình thường (1.0x)</b>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>Chế độ chữ Hán:</span>
                <b>Giản thể (简体)</b>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>Tự động phát âm khi lật từ:</span>
                <span style="color: var(--green-primary); font-weight: 700;">Đang bật ✓</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Profile Box -->
        <div class="app-card">
          <div style="text-align: center; margin-bottom: 20px;">
            <div style="margin-bottom: 8px;"><img src="/assets/mascot/thinking.png" alt="" style="height:96px;width:auto;vertical-align:middle;"></div>
            <h3 style="font-size: 18px; font-weight: 800; color: #1E293B;">${this.user.name}</h3>
            <div style="font-size: 12px; color: var(--text-muted);">@${this.user.username || ''}</div>
            <div class="badge-pro" style="display: inline-flex; margin-top: 10px;">👑 Thành viên Pro</div>
          </div>
        </div>
      </div>
    `;
  },

  // ============================================================
  // 12. ADMIN PORTAL & TRACEABILITY (Quản trị)
  // ============================================================
  async renderAdmin(container) {
    container.innerHTML = `<div class="loading-spinner">Đang tải trung tâm quản trị...</div>`;
    try {
      const res = await fetch(`${API_BASE}/sources`);
      const json = await res.json();
      const sources = json.success ? json.data : [];

      let srcHtml = '';
      for (const s of sources) {
        srcHtml += `
          <div class="app-card" style="margin-bottom: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div>
                <span class="banner-badge banner-badge-level">${s.code}</span>
                <b style="margin-left: 8px; font-size: 15px;">${s.title}</b>
                <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">Loại: <b>${s.type}</b> • Tác giả: ${s.author || 'HanziNextGen Team'}</div>
              </div>
              <div style="font-weight: 700; color: var(--blue-primary); font-size: 13px;">${s.mappingCount || 0} mục liên kết</div>
            </div>
          </div>
        `;
      }

      container.innerHTML = `
        <div class="page-banner">
          <div class="banner-inner">
            <div class="banner-content">
              <h1 class="banner-title">Trung tâm Quản trị & Truy xuất Nguồn gốc</h1>
              <p class="banner-subtitle">Source Traceability: [SOURCE], [DERIVED], [PROPOSED] theo chuẩn HanziiNextGen.</p>
            </div>
            <div class="banner-mascot-box">
              <div class="mascot-speech-bubble">Nguồn nội dung chuẩn mực 🛡️</div>
              <div class="mascot-hero-avatar"><img src="/assets/mascot/done.png" alt="HanziiNextGen mascot" loading="lazy"></div>
            </div>
          </div>
        </div>

        <div class="dashboard-grid">
          <div>
            <h3 style="font-size: 18px; font-weight: 800; color: #1E293B; margin-bottom: 14px;">📚 Danh mục Nguồn Giáo trình</h3>
            ${srcHtml}
          </div>

          <div class="app-card">
            <h3 class="card-title" style="margin-bottom: 14px;">Thống kê hệ thống</h3>
            <div style="display: flex; flex-direction: column; gap: 10px; font-size: 13px;">
              <div style="display: flex; justify-content: space-between;"><span>Bài học:</span> <b>52 bài</b></div>
              <div style="display: flex; justify-content: space-between;"><span>Từ vựng:</span> <b>658 từ</b></div>
              <div style="display: flex; justify-content: space-between;"><span>Ngữ pháp:</span> <b>136 điểm</b></div>
              <div style="display: flex; justify-content: space-between;"><span>Bộ thủ:</span> <b>214 bộ</b></div>
              <div style="display: flex; justify-content: space-between;"><span>Khả năng mở rộng:</span> <b style="color: var(--green-primary);">Sẵn sàng HSK 4-6</b></div>
            </div>
          </div>
        </div>
      `;
    } catch (e) {
      container.innerHTML = `<div class="app-card">Lỗi tải dữ liệu quản trị: ${e.message}</div>`;
    }
  }
};

window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
