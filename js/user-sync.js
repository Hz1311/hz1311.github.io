/* user-sync.js — keeps the learner's Practice / Vocabulary progress on the SERVER (per account), not only in this browser.
 *
 * Practice screens store progress in localStorage (mastery, mistakes, daily log, bookmarks…). Browser storage can be cleared,
 * differs per device / address (localhost vs the ngrok link) and was shared between accounts on one browser — so progress
 * "disappeared". This script, loaded before every other script:
 *   1. on page load (synchronously, one small request) copies the account's saved progress from the server into localStorage;
 *   2. if the browser holds progress the server has not seen yet (older data / unsaved changes) it MERGES it in and uploads it;
 *   3. if the stored progress belongs to another account it is replaced by this account's;
 *   4. every later write to one of the progress keys is uploaded a moment later (and when the tab closes).
 * Merge rule (only when both sides have data): objects are united key by key, numbers keep the larger value, lists are united.
 * Server endpoints: GET /api/user-kv, PUT /api/user-kv/<key>.  Not logged in → nothing happens. */
(function () {
  'use strict';
  const KEYS = ['vp_mastery_v1', 'cp_mastery_v2', 'gp_mastery_v1', 'lp_mastery_v1', 'rp_mastery_v1', 'sp_mastery_v1', 'pr_daily_v1', 'vh_bookmarks', 'mx_best_v1', 'mx_flash_v1', 'pr2_best', 'hsk_exam_v1', 'vp_rmode', 'vp_pinyin_v1', 'path_v1'];
  const OWNER = 'hnx_kv_owner', DIRTY = 'hnx_kv_dirty';
  let ls; try { ls = window.localStorage; ls.getItem('x'); } catch (e) { return; }   // storage blocked: nothing to sync
  const rawGet = ls.getItem.bind(ls), rawSet = ls.setItem.bind(ls), rawRemove = ls.removeItem.bind(ls);
  const parse = (s) => { try { return s == null ? undefined : JSON.parse(s); } catch (e) { return undefined; } };
  const dirty = () => parse(rawGet(DIRTY)) || {};
  const setDirty = (d) => { try { rawSet(DIRTY, JSON.stringify(d)); } catch (e) { /* ignore */ } };

  function merge(a, b) {            // a = local, b = server
    if (a === undefined) return b; if (b === undefined) return a;
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (Array.isArray(a) && Array.isArray(b)) { const out = a.slice(); b.forEach((x) => { if (!out.some((y) => JSON.stringify(y) === JSON.stringify(x))) out.push(x); }); return out; }
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) { const out = {}; new Set([...Object.keys(a), ...Object.keys(b)]).forEach((k) => { out[k] = merge(a[k], b[k]); }); return out; }
    return a;
  }

  let state = { sync: false, userId: null };
  function upload(key, keepalive) {
    if (!state.sync) return;
    const v = parse(rawGet(key));
    try {
      fetch('/api/user-kv/' + key, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: v === undefined ? null : v }), keepalive: !!keepalive })
        .then((r) => { if (r.ok) { const d = dirty(); if (d[key]) { delete d[key]; setDirty(d); } } }).catch(() => { /* stays dirty, retried on next change / load */ });
    } catch (e) { /* ignore */ }
  }
  const timers = {};
  function schedule(key) { clearTimeout(timers[key]); timers[key] = setTimeout(() => upload(key), 700); }

  // ---- 1-3: pull at load
  try {
    // Static build (hnx-gate.js): the payload was already fetched synchronously from Supabase. Node server: ask /api/user-kv.
    let info = null;
    if (window.HNX_BOOT && window.HNX_BOOT.me) info = window.HNX_BOOT.kv || { userId: window.HNX_BOOT.me.id, items: {} };
    else { const x = new XMLHttpRequest(); x.open('GET', '/api/user-kv', false); x.setRequestHeader('ngrok-skip-browser-warning', '1'); x.send(); if (x.status === 200) info = (JSON.parse(x.responseText) || {}).data; }
    {
      if (info && info.userId) {
        state = { sync: true, userId: info.userId };
        const owner = rawGet(OWNER); const items = info.items || {}; const d = dirty();
        if (owner && owner !== info.userId) { KEYS.forEach((k) => rawRemove(k)); setDirty({}); Object.keys(d).forEach((k) => delete d[k]); }
        const adopt = !owner || owner === info.userId ? !owner : false;            // first run: the browser's older data belongs to this account
        KEYS.forEach((k) => {
          const loc = parse(rawGet(k)); const srv = items[k] ? items[k].value : undefined;
          if (srv === undefined || srv === null) { if (loc !== undefined) { d[k] = 1; } return; }
          if (loc === undefined) { rawSet(k, JSON.stringify(srv)); return; }
          if (adopt || d[k]) { const m = merge(loc, srv); rawSet(k, JSON.stringify(m)); d[k] = 1; } else rawSet(k, JSON.stringify(srv));
        });
        rawSet(OWNER, info.userId); setDirty(d);
        Object.keys(d).forEach((k) => { if (KEYS.includes(k)) upload(k); });
      }
    }
  } catch (e) { /* offline / not logged in: the page just works from local data */ }

  // ---- 4: push later writes
  const proto = Object.getPrototypeOf(ls);
  const origSet = proto.setItem, origRemove = proto.removeItem;
  proto.setItem = function (k, v) {
    origSet.call(this, k, v);
    if (this === ls && state.sync && KEYS.indexOf(k) >= 0) { const d = dirty(); d[k] = 1; setDirty(d); schedule(k); }
  };
  proto.removeItem = function (k) {
    origRemove.call(this, k);
    if (this === ls && state.sync && KEYS.indexOf(k) >= 0) { const d = dirty(); d[k] = 1; setDirty(d); schedule(k); }
  };
  const flush = () => { const d = dirty(); Object.keys(d).forEach((k) => { if (KEYS.includes(k)) upload(k, true); }); };
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  window.HnxUserSync = { flush, merge, keys: KEYS.slice() };
})();
