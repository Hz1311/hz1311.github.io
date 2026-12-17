/* pwa.js — registers the service worker and keeps the "install app" prompt available.
 * Only runs on the static build (hnx-config.js has a Supabase URL) over HTTPS/localhost, so the Node dev server is
 * never affected by a cached app shell. */
(function () {
  'use strict';
  const cfg = window.HNX_CONFIG || {};
  if (!cfg.supabaseUrl || !('serviceWorker' in navigator)) return;
  if (!(location.protocol === 'https:' || location.hostname === 'localhost')) return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function (e) { console.warn('SW registration failed', e); });
  });

  // Chrome / Edge / Android: keep the install event so a page can offer an "Install app" button:
  //   if (window.Hnx_pwa.canInstall()) window.Hnx_pwa.install();
  let deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; document.dispatchEvent(new CustomEvent('hnx:installable')); });
  window.addEventListener('appinstalled', function () { deferred = null; });
  window.Hnx_pwa = {
    canInstall: function () { return !!deferred; },
    install: function () { if (!deferred) return Promise.resolve(false); const p = deferred; deferred = null; p.prompt(); return p.userChoice.then(function (c) { return c.outcome === 'accepted'; }); },
    isStandalone: function () { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  };
})();
