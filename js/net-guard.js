/* net-guard.js — makes the app work through a free ngrok tunnel and keeps pages from failing silently.
 * 1. ngrok's free plan can answer API calls with its "You are about to visit…" HTML page, which breaks every
 *    fetch(...).json(). Sending this header on same-origin requests tells ngrok to skip that page (it is ignored
 *    everywhere else).
 * 2. If a script error or a failed script/stylesheet leaves the page stuck, show a readable message instead of a
 *    blank screen. */
(function () {
  'use strict';
  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const sameOrigin = url.startsWith('/') || url.startsWith(location.origin);
        if (sameOrigin) {
          const headers = new Headers((init && init.headers) || (typeof input !== 'string' && input.headers) || undefined);
          if (!headers.has('ngrok-skip-browser-warning')) headers.set('ngrok-skip-browser-warning', '1');
          init = Object.assign({}, init, { headers });
        }
      } catch (e) { /* never block a request because of this helper */ }
      return origFetch.call(this, input, init);
    };
  }

  function show(msg) {
    let box = document.getElementById('ng-error');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ng-error';
      box.setAttribute('role', 'alert');
      box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;background:#FEF2F2;color:#991B1B;border:1px solid #FCA5A5;border-radius:12px;padding:10px 14px;font:14px/1.4 Inter,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.15)';
      (document.body || document.documentElement).appendChild(box);
    }
    box.innerHTML = 'Something went wrong while loading this page. 页面加载出错。<br><small></small><br><button type="button" style="margin-top:6px;padding:6px 12px;border-radius:8px;border:1px solid #FCA5A5;background:#fff;cursor:pointer" onclick="location.reload()">Reload 重新加载</button>';
    box.querySelector('small').textContent = msg;
  }
  window.addEventListener('error', (e) => {
    if (e.target && e.target !== window && /^(SCRIPT|LINK)$/.test(e.target.tagName || '')) show('Could not load ' + (e.target.src || e.target.href || 'a file') + ' (check the connection or the ngrok warning page).');
    else if (e.message) show(e.message);
  }, true);
  window.addEventListener('unhandledrejection', (e) => show((e.reason && e.reason.message) || String(e.reason || 'Unknown error')));

  // A page that is still on its "Loading…" screen after 12 s is stuck: tell the user instead of leaving a blank page.
  window.addEventListener('load', () => setTimeout(() => {
    const boot = document.getElementById('ad-boot');
    if (boot && !boot.hidden && !document.getElementById('ng-error')) {
      show('The dashboard did not start. A script may have failed to load — press Reload, or open the site once and click “Visit Site” on the ngrok page.');
    }
  }, 12000));
})();
