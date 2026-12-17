/* mobile-nav.js — bottom tab bar for phones (shown by styles/mobile.css at <= 760px only), after the "giao diện mobile app" mock-up:
 * four icon tabs — Path (home), Practice (book), Games (trophy), Progress (profile) — the active one sits in a soft purple pill.
 * Log-out stays reachable from the top bar of the Progress page and from the drawer. */
(function () {
  'use strict';
  if (window.__hnxMobileNav) return;
  window.__hnxMobileNav = true;

  var ENTRY = /^#?\/?(curriculum)?$/; // routes that bounce to the Path on phones
  var vi = function () { return window.I18N_LANG === 'VI'; };
  var T = function (v, e) { return vi() ? v : e; };
  var SVG = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var TABS = [
    { id: 'path', href: '#/path', match: /^#\/path/, vi: 'Lộ trình', en: 'Path', d: 'M12 3 2 12h3v8h5v-5h4v5h5v-8h3z' },
    { id: 'practice', href: '#/practice', match: /^#\/(practice|exam|vocabulary|hanzi|radicals|lesson|curriculum|learn)/, vi: 'Luyện tập', en: 'Practice', d: 'M21 5c-1.1-.35-2.3-.5-3.5-.5-1.9 0-4.1.4-5.5 1.5-1.4-1.1-3.6-1.5-5.5-1.5S2.9 4.9 2 5.5v14.6c0 .3.3.6.6.6.1 0 .2 0 .3-.1 1.1-.5 2.9-1 4.6-1 1.9 0 4.1.4 5.5 1.5 1.3-.9 3.8-1.5 5.5-1.5 1.7 0 3.5.5 4.6 1 .1.1.2.1.3.1.3 0 .6-.3.6-.6V5.5C22.4 5.4 21.7 5.2 21 5zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.1.6-5.5 1.5V8c1.4-.9 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z' },
    { id: 'game', href: '#/game', match: /^#\/game/, vi: 'Trò chơi', en: 'Games', d: 'M19 5h-2V3H7v2H5a2 2 0 0 0-2 2v1a5 5 0 0 0 4.1 4.9A5 5 0 0 0 11 16.9V19H8v2h8v-2h-3v-2.1a5 5 0 0 0 3.9-3A5 5 0 0 0 21 8V7a2 2 0 0 0-2-2zM5 8V7h2v3.8A3 3 0 0 1 5 8zm14 0a3 3 0 0 1-2 2.8V7h2v1z' },
    { id: 'progress', href: '#/progress', match: /^#\/(progress|explore|settings|dictionary)/, vi: 'Hồ sơ', en: 'Profile', d: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4 0-8 2-8 5v2h16v-2c0-3-4-5-8-5z' },
  ];

  function build() {
    var menu = document.getElementById('nav-menu');
    if (!menu || document.getElementById('mobile-tabbar')) return;
    var bar = document.createElement('nav');
    bar.id = 'mobile-tabbar';
    bar.setAttribute('aria-label', T('Điều hướng chính', 'Main navigation'));
    TABS.forEach(function (t) {
      var a = document.createElement('a');
      a.className = 'mt-item';
      a.setAttribute('data-route', t.id);
      a.href = t.href;
      a.setAttribute('aria-label', T(t.vi, t.en));
      a.innerHTML = '<span class="mt-pill">' + SVG(t.d) + '</span>';
      bar.appendChild(a);
    });
    document.body.appendChild(bar);

    // log-out lives in the drawer on phones (the top bar no longer has room for it)
    if (!document.getElementById('mobile-logout')) {
      var out = document.createElement('a');
      out.id = 'mobile-logout';
      out.className = 'nav-item';
      out.href = '#';
      out.innerHTML = '<span class="nav-icon">🚪</span><span class="nav-label">' + T('Đăng xuất', 'Log out') + '</span>';
      out.addEventListener('click', function (e) { e.preventDefault(); if (window.App && window.App.logout) window.App.logout(); });
      menu.appendChild(out);
    }
    sync();
  }

  // Only classes are touched here (never text), so this can never fight the app's own translator.
  function sync() {
    var bar = document.getElementById('mobile-tabbar');
    if (!bar) return;
    var hash = location.hash || '#/';
    var current = null;
    TABS.forEach(function (t) { if (!current && t.match.test(hash)) current = t.id; });
    bar.querySelectorAll('.mt-item[data-route]').forEach(function (a) {
      var on = a.getAttribute('data-route') === current;
      if (a.classList.contains('active') !== on) a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function goPath() {
    if (window.innerWidth <= 760 && ENTRY.test(location.hash)) location.replace('#/path');
  }

  function init() {
    goPath();
    build();
    window.addEventListener('hashchange', function () { goPath(); sync(); });
    // hide the bar while the on-screen keyboard is open (it would sit on top of the input)
    if (window.visualViewport) {
      var vv = window.visualViewport;
      var chk = function () { document.body.classList.toggle('kb-open', window.innerHeight - vv.height > 140); };
      vv.addEventListener('resize', chk);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
