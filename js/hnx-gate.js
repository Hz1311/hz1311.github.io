/* hnx-gate.js — runs first, synchronously, before user-sync.js.
 * user-sync.js needs the learner's saved progress BEFORE any other script runs (it merges it into localStorage on load), and
 * supabase-js is async. So this gate does the two small reads that must be synchronous with plain XHR, using the session
 * supabase-js keeps in localStorage:   window.HNX_BOOT = { me, kv }   (me = profile, kv = the /api/user-kv payload).
 * No session / any error  ->  me = null; the page then shows the login screen exactly like an expired cookie did. */
(function () {
  'use strict';
  const C = window.HNX_CONFIG || {};
  const boot = (window.HNX_BOOT = { me: null, kv: null });
  if (!C.supabaseUrl || !C.supabaseAnonKey) return;
  const KEY = C.storageKey || 'hnx-auth';

  function read() {
    try {
      let s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.currentSession) s = s.currentSession;
      return s && s.access_token && s.refresh_token ? s : null;
    } catch (e) { return null; }
  }
  function call(method, url, headers, body) {
    const x = new XMLHttpRequest();
    x.open(method, url, false);
    Object.keys(headers).forEach((k) => x.setRequestHeader(k, headers[k]));
    x.send(body || null);
    return x;
  }

  try {
    let s = read();
    if (!s) return;
    if (s.expires_at && s.expires_at - 30 < Math.floor(Date.now() / 1000)) {      // expired: refresh once, synchronously
      const r = call('POST', C.supabaseUrl + '/auth/v1/token?grant_type=refresh_token',
        { apikey: C.supabaseAnonKey, 'Content-Type': 'application/json' }, JSON.stringify({ refresh_token: s.refresh_token }));
      if (r.status !== 200) return;
      s = JSON.parse(r.responseText);
      if (!s.expires_at) s.expires_at = Math.floor(Date.now() / 1000) + (s.expires_in || 3600);
      localStorage.setItem(KEY, JSON.stringify(s));
    }
    const h = { apikey: C.supabaseAnonKey, Authorization: 'Bearer ' + s.access_token };
    const uid = encodeURIComponent((s.user && s.user.id) || '');
    const p = call('GET', C.supabaseUrl + '/rest/v1/profiles?select=id,username,name,role,status,display_lang,active_from,active_until&id=eq.' + uid, h);
    if (p.status !== 200) return;
    const row = JSON.parse(p.responseText)[0];
    if (!row || row.status !== 'ACTIVE') return;
    boot.me = { id: row.id, username: row.username, name: row.name, role: row.role, displayLang: row.display_lang === 'VI' ? 'VI' : 'EN' };
    const k = call('GET', C.supabaseUrl + '/rest/v1/user_kv?select=key,value,updated_at', h);
    if (k.status === 200) {
      const items = {};
      JSON.parse(k.responseText).forEach((r) => { items[r.key] = { value: r.value, updatedAt: r.updated_at }; });
      boot.kv = { userId: row.id, items };
    }
  } catch (e) { /* offline or blocked: fall back to the async path */ }
})();
