/* hnx-backend.js — replaces the Node server for the static (GitHub Pages + Supabase) build.
 * It wraps window.fetch: every request to /api/... is answered here, with exactly the JSON shape server.js used to return
 * ({ success, data }), so the ~90 existing scripts keep working unchanged.
 *   content   -> static JSON in <staticBase>/<lang>/...   (tools/export-static.js)
 *   user data -> Supabase tables / RPC under Row Level Security
 *   game      -> Edge Function `game` (scores and XP are decided there)
 *   admin     -> Edge Function `admin`
 * Load order: hnx-config.js, vendor/supabase.js, vendor/home-stats.js, vendor/level.js, hnx-progress.js, hnx-gate.js, then this file. */
(function () {
  'use strict';
  const C = window.HNX_CONFIG || {};
  if (!C.supabaseUrl || !C.supabaseAnonKey || !window.supabase) { console.warn('[hnx] Supabase is not configured; /api calls fall through to the network.'); return; }

  const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, {
    auth: { storageKey: C.storageKey || 'hnx-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  window.hnxSupabase = sb;
  const realFetch = window.fetch.bind(window);
  const STATIC = C.staticBase || '/site-data';
  const TZ = C.timeZone || 'Asia/Ho_Chi_Minh';
  let ME = (window.HNX_BOOT && window.HNX_BOOT.me) || null;

  // ------------------------------------------------------------------ helpers
  const respond = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  const ok = (data, extra) => respond(200, { success: true, data, ...(extra || {}) });
  const fail = (status, error, code) => respond(status, { success: false, error, ...(code ? { code } : {}) });
  const unauth = () => fail(401, 'Unauthorized');
  const lang = () => (ME && ME.displayLang === 'VI' ? 'vi' : 'en');

  class HttpError extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }
  function dbError(error) {
    if (!error) return null;
    const status = error.code === '28000' || /JWT|not signed in/i.test(error.message) ? 401 : error.code === '22023' ? 400 : error.code === '42501' ? 403 : 500;
    return new HttpError(status, error.message || 'Database error', error.code);
  }
  const must = (res) => { if (res.error) throw dbError(res.error); return res.data; };

  const staticCache = new Map();
  function S(path, { l } = {}) {
    const url = `${STATIC}/${path.startsWith('game-') ? '' : (l || lang()) + '/'}${path}`;
    if (!staticCache.has(url)) {
      staticCache.set(url, realFetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    }
    return staticCache.get(url);
  }

  async function profile() {
    if (ME) return ME;
    const { data } = await sb.auth.getSession();
    const s = data && data.session;
    if (!s) return null;
    const { data: row } = await sb.from('profiles').select('id,username,name,role,status,display_lang').eq('id', s.user.id).maybeSingle();
    if (row && row.status === 'ACTIVE') ME = { id: row.id, username: row.username, name: row.name, role: row.role, displayLang: row.display_lang === 'VI' ? 'VI' : 'EN' };
    return ME;
  }

  async function callFn(name, payload) {
    const { data } = await sb.auth.getSession();
    if (!data || !data.session) return unauth();
    const res = await realFetch(`${C.supabaseUrl}/functions/v1/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: C.supabaseAnonKey, Authorization: `Bearer ${data.session.access_token}` },
      body: JSON.stringify({ tz: TZ, ...payload }),
    });
    const text = await res.text();
    return new Response(text, { status: res.status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  }

  // ------------------------------------------------------------------ auth
  async function login(body) {
    const { username, password, expectedRole } = body || {};
    if (!username || !password) return fail(400, 'Enter your username and password 请输入用户名和密码');
    let handle = String(username).trim().toLowerCase();
    if (handle.includes('@')) {
      const { data } = await sb.rpc('login_email_for', { p_email: handle });
      handle = data || handle;
    } else handle = `${handle}@${C.emailDomain || 'hanzii-app.invalid'}`;
    const { data, error } = await sb.auth.signInWithPassword({ email: handle, password: String(password) });
    if (error || !data.session) return fail(401, 'Wrong username or password 用户名或密码错误');
    const { data: row } = await sb.from('profiles').select('id,username,name,role,status,display_lang,active_from,active_until').eq('id', data.user.id).maybeSingle();
    const deny = async (status, msg) => { await sb.auth.signOut(); ME = null; return fail(status, msg); };
    if (!row) return deny(401, 'Wrong username or password 用户名或密码错误');
    if (row.status === 'SUSPENDED') return deny(403, 'This account is suspended. Please contact an administrator. 该账号已被停用，请联系管理员。');
    if (row.status === 'PENDING') return deny(403, 'This account is waiting for activation by an administrator. 该账号正在等待管理员激活。');
    if (row.role !== 'ADMIN') {
      const t = Date.now();
      if (row.active_from && new Date(row.active_from).getTime() > t) return deny(403, 'This account is not active yet. Please try again later. 该账号尚未到生效时间，请稍后再试。');
      if (row.active_until && new Date(row.active_until).getTime() <= t) return deny(403, 'This account has expired. Please contact an administrator. 该账号已过期，请联系管理员。');
    }
    if (expectedRole && row.role !== expectedRole) {
      return deny(401, expectedRole === 'ADMIN' ? 'This account is not an administrator 该账号不是管理员' : 'This is an administrator account — use the Admin login tab 这是管理员账号，请使用管理员登录');
    }
    ME = { id: row.id, username: row.username, name: row.name, role: row.role, displayLang: row.display_lang === 'VI' ? 'VI' : 'EN' };
    return ok(ME);
  }

  // ------------------------------------------------------------------ content search (client side)
  const hay = (v, n) => [v.hanzi, v.pinyin, v.hanviet, v.meaningVi, v.meaningEn].some((f) => f && String(f).toLowerCase().includes(n));
  async function vocabulary(q) {
    const all = (await S('vocabulary.json')) || [];
    const needle = String(q.get('q') || '').toLowerCase().trim();
    const level = q.get('level') || 'ALL';
    let rows = all;
    if (level !== 'ALL') rows = rows.filter((v) => v.levelCode === level);
    if (needle) rows = rows.filter((v) => hay(v, needle));
    const limit = q.get('limit') === 'all' ? rows.length : Number(q.get('limit')) || 100;
    return respond(200, { success: true, total: rows.length, data: rows.slice(0, limit) });
  }
  async function dictionary(q) {
    const needle = String(q.get('q') || '').toLowerCase().trim();
    if (!needle) return ok({ words: [], characters: [] });
    const [vocab, hanzi] = await Promise.all([S('vocabulary.json'), S('hanzi-all.json')]);
    const words = (vocab || []).filter((v) => hay(v, needle)).slice(0, 50).map((v) => ({ type: 'word', ...v }));
    const characters = (hanzi || []).filter((h) => [h.char, h.pinyin, h.pinyinAlt, h.hanviet, h.meaningVi, h.meaningEn].some((f) => f && String(f).toLowerCase().includes(needle)))
      .slice(0, 50).map((h) => ({ type: 'character', ...h }));
    return ok({ words, characters });
  }
  // The server used a 235 MB CC-CEDICT database. Static build: greedy longest match over the app's own vocabulary + character table.
  async function translate(q) {
    const text = String(q.get('text') || '').slice(0, 300);
    const [vocab, hanzi] = await Promise.all([S('vocabulary.json'), S('hanzi-all.json')]);
    const byWord = new Map();
    for (const v of vocab || []) if (!byWord.has(v.hanzi)) byWord.set(v.hanzi, v);
    const byChar = new Map((hanzi || []).map((h) => [h.char, h]));
    const vi = lang() === 'vi';
    const entryOf = (w) => {
      const v = byWord.get(w) || byChar.get(w);
      if (!v) return [];
      const meaning = (vi ? v.meaningVi : v.meaningEn) || v.meaningEn || v.meaningVi || '';
      const e = { pinyin: v.pinyin, defs: String(meaning).split(/[;；]/).map((s) => s.trim()).filter(Boolean).slice(0, 4) };
      if (vi && v.hanviet) e.hanviet = v.hanviet;
      return [e];
    };
    const chars = Array.from(text); const words = []; let i = 0;
    while (i < chars.length) {
      let n = Math.min(8, chars.length - i); let hit = null;
      for (; n >= 1; n--) { const w = chars.slice(i, i + n).join(''); if (byWord.has(w) || (n === 1 && byChar.has(w))) { hit = w; break; } }
      const w = hit || chars[i]; words.push({ text: w, entries: hit ? entryOf(w) : [] }); i += w.length ? Array.from(w).length : 1;
    }
    return ok({ text, words, grammar: [], dictionaryReady: true });
  }

  // ------------------------------------------------------------------ user data
  const prefOut = (r) => (r ? { userId: r.user_id, learningMode: r.learning_mode, pinyinDisplay: r.pinyin_display, showHanviet: !!r.show_hanviet, showVietnamese: !!r.show_vietnamese, showEnglish: !!r.show_english, audioSpeed: r.audio_speed, dailyGoalMinutes: r.daily_goal_minutes, currentLevelCode: r.current_level_code } : {});
  async function preference(method, body) {
    const me = await profile(); if (!me) return unauth();
    const cur = must(await sb.from('preferences').select('*').eq('user_id', me.id).maybeSingle());
    if (method === 'GET') return ok(prefOut(cur));
    const m = { ...prefOut(cur), ...(body || {}) };
    const row = must(await sb.from('preferences').upsert({
      user_id: me.id, learning_mode: m.learningMode ?? 'MODE_A', pinyin_display: m.pinyinDisplay ?? 'ALWAYS', show_hanviet: !!m.showHanviet,
      show_vietnamese: !!m.showVietnamese, show_english: !!m.showEnglish, audio_speed: m.audioSpeed ?? 1, daily_goal_minutes: m.dailyGoalMinutes ?? 20,
      current_level_code: m.currentLevelCode ?? null,
    }).select().single());
    return ok(prefOut(row));
  }

  async function progress() {
    const [curriculum, vocabulary, raw] = await Promise.all([S('curriculum.json'), S('vocabulary.json'), sb.rpc('my_progress_raw')]);
    const deps = { PracticeXP: window.PracticeXP, homeStats: window.Hnx_homestats, levelFromXp: window.Hnx_level.levelFromXp };
    return ok(window.HnxProgress.compute({ curriculum: curriculum || [], vocabulary: vocabulary || [], raw: must(raw), deps, now: new Date() }));
  }

  // The database only accepts ids of [A-Za-z0-9:._-]; generated question ids carry the Chinese word itself (gen:<lesson>:vp:mixed:你好),
  // so every other character becomes _x<hex>_ (stable, so the same question keeps the same id). Without this every such answer was rejected.
  const safeId = (id) => String(id).replace(/[^A-Za-z0-9:._-]/g, (c) => `_x${c.codePointAt(0).toString(16)}_`).slice(0, 200);
  let lastWarn = 0;
  async function recordAttempt(args) {
    try {
      return must(await sb.rpc('record_practice_attempt', Object.assign({}, args, { p_exercise_id: safeId(args.p_exercise_id) })));
    } catch (e) {
      // a lost answer means lost XP: never fail silently (the pages ignore the response of this request)
      try { console.error('record_practice_attempt failed', e); const now = Date.now(); if (now - lastWarn > 20000 && window.App && App.showToast) { lastWarn = now; App.showToast('⚠️ Không lưu được kết quả (' + String((e && (e.message || e.code)) || e).slice(0, 90) + ')'); } } catch (e2) { /* ignore */ }
      throw e;
    }
  }
  const attemptOut = (r) => ({ id: r.id, userId: r.user_id, exerciseId: r.exercise_id, isCorrect: !!r.is_correct, userAnswer: r.user_answer, createdAt: r.created_at });

  async function gameLessons(q) {
    const g = String(q.get('game') || '');
    const all = await S('game-lessons.json');
    if (!all || !all[g]) return fail(400, 'Unknown game type', 'BAD_GAME');
    const me = await profile(); if (!me) return unauth();
    const rows = must(await sb.from('game_attempts').select('lesson_id,score,accuracy,stars,best_combo').eq('game_type', g).eq('status', 'finished'));
    const best = new Map();
    for (const r of rows) {
      const b = best.get(r.lesson_id) || { attempts: 0, bestScore: 0, bestAccuracy: 0, bestStars: 0, bestCombo: 0 };
      b.attempts++; b.bestScore = Math.max(b.bestScore, r.score); b.bestAccuracy = Math.max(b.bestAccuracy, r.accuracy);
      b.bestStars = Math.max(b.bestStars, r.stars); b.bestCombo = Math.max(b.bestCombo, r.best_combo);
      best.set(r.lesson_id, b);
    }
    const zero = { attempts: 0, bestScore: 0, bestAccuracy: 0, bestStars: 0, bestCombo: 0 };
    return ok(all[g].map((l) => ({ ...l, best: best.get(l.id) || zero })));
  }

  // ------------------------------------------------------------------ router
  async function route(path, method, query, body) {
    const seg = path.split('/').filter(Boolean).map(decodeURIComponent);
    const k = seg[0];

    if (path === 'auth/login' && method === 'POST') return login(body);
    if (path === 'auth/logout') { await sb.auth.signOut(); ME = null; return ok(null); }
    if (path === 'auth/me') { const me = await profile(); return me ? ok(me) : unauth(); }
    if (path === 'auth/language' && method === 'PUT') {
      const me = await profile(); if (!me) return unauth();
      const code = must(await sb.rpc('set_display_lang', { p_lang: body && body.displayLang }));
      ME = { ...me, displayLang: code };
      return ok({ displayLang: code });
    }
    if (path === 'settings/public') {
      const me = await profile(); if (!me) return unauth();
      return ok(must(await sb.rpc('public_settings')));
    }

    // everything below needs a signed-in user (the server answered 401 otherwise)
    const me = await profile();
    if (!me) return unauth();

    // static content
    if (path === 'curriculum') return ok(await S('curriculum.json'));
    if (path === 'pinyin/matrix') return ok(await S('pinyin-matrix.json'));
    if (path === 'grammar') return ok(await S('grammar.json'));
    if (path === 'conversation') return ok(await S('conversations.json'));
    if (path === 'sources') return ok(await S('sources.json'));
    if (path === 'radicals/knowledge') return ok(await S('radical-knowledge.json'));
    if (path === 'radicals') return ok(await S('radicals.json'));
    if (path === 'hanzi') { const r = await S('hanzi-radicals.json'); return respond(200, { success: true, ...r }); }
    if (k === 'radicals' && seg[2] === 'characters') return ok(await S(`radicals/${Number(seg[1])}.json`));
    if (k === 'hanzi' && seg[1]) {
      const d = await S(`hanzi/${seg[1].codePointAt(0).toString(16)}.json`);
      return d ? ok(d) : fail(404, 'Hanzi not found');
    }
    if (path === 'vocabulary') return vocabulary(query);
    if (path === 'dictionary/search') return dictionary(query);
    if (path === 'translate') return translate(query);

    if (k === 'lessons' && seg[1]) {
      const id = seg[1];
      if (seg[2] === 'progress' && method === 'POST') {
        const r = must(await sb.rpc('save_lesson_progress', { p_lesson_id: id, p_status: body && body.status, p_score: body && body.score }));
        return ok({ userId: r.user_id, lessonId: r.lesson_id, status: r.status, score: r.score, completedAt: r.completed_at });
      }
      if (seg[2] === 'textbook-progress') {
        if (method === 'PUT') {
          must(await sb.rpc('save_textbook_progress', { p_lesson_id: id, p_kind: body && body.kind, p_data: body && body.data }));
          return ok(null, {});
        }
        const rows = must(await sb.from('textbook_progress').select('kind,data').eq('lesson_id', id));
        return ok(Object.fromEntries(rows.map((r) => [r.kind, r.data])));
      }
      if (!seg[2] && method === 'GET') { const l = await S(`lessons/${id}.json`); return l ? ok(l) : fail(404, 'Lesson not found'); }
    }

    if (path === 'user-kv' && method === 'GET') {
      if (window.HNX_BOOT && window.HNX_BOOT.kv) { const kv = window.HNX_BOOT.kv; window.HNX_BOOT.kv = null; return ok(kv); }
      const rows = must(await sb.from('user_kv').select('key,value,updated_at'));
      return ok({ userId: me.id, items: Object.fromEntries(rows.map((r) => [r.key, { value: r.value, updatedAt: r.updated_at }])) });
    }
    if (k === 'user-kv' && seg[1] && method === 'PUT') {
      const r = await sb.rpc('save_user_kv', { p_key: seg[1], p_value: body ? body.value : null });
      if (r.error) return fail(400, 'Invalid progress key or value');
      return ok(null);
    }

    if (path === 'user/preference') return preference(method, body);
    if (path === 'progress' && method === 'GET') return progress();

    if (path === 'practice' && method === 'GET') {
      const all = (await S('practice.json')) || [];
      const n = Math.max(1, Math.min(200, parseInt(query.get('count') || '10', 10) || 10));
      const pool = all.slice();
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      return ok(pool.slice(0, n));
    }
    if (path === 'practice' && method === 'POST') {
      const all = (await S('practice.json')) || [];
      const ex = all.find((e) => e.id === (body && body.exerciseId));
      if (!ex) return fail(404, 'Exercise not found');
      const r = await recordAttempt({
        p_exercise_id: ex.id, p_is_correct: !!body.isCorrect, p_user_answer: body.userAnswer == null ? null : String(body.userAnswer),
        p_lesson_id: ex.lessonId || null, p_skill: ex.skill || null, p_prompt: ex.prompt || null, p_correct_answer: ex.correctAnswer || null,
        p_session_id: body.session ? body.session.id : null, p_session_xp: body.session ? body.session.xp : null, p_session_seq: body.session ? body.session.seq : null,
      });
      return ok(attemptOut(r));
    }
    if (path === 'practice/generated' && method === 'POST') {
      const b = body || {};
      if (typeof b.questionId !== 'string' || !/^gen:[\w.-]+:/.test(b.questionId)) return fail(400, 'Invalid practice attempt');
      const r = await recordAttempt({
        p_exercise_id: b.questionId, p_is_correct: !!b.isCorrect, p_user_answer: b.userAnswer == null ? null : String(b.userAnswer),
        p_lesson_id: b.lessonId || null, p_skill: b.skill || null, p_prompt: b.prompt || null, p_correct_answer: b.correctAnswer || null,
        p_session_id: b.sessionId || null, p_session_xp: b.sessionXp == null ? null : b.sessionXp, p_session_seq: b.sessionSeq == null ? null : b.sessionSeq,
      });
      return ok(attemptOut(r));
    }
    if (path === 'practice/history' && method === 'GET') {
      const rows = must(await sb.rpc('my_practice_history', { p_limit: parseInt(query.get('limit') || '5', 10) || 5 }));
      return ok(rows.map((r) => ({ id: r.id, exerciseId: r.exercise_id, prompt: r.prompt, correctAnswer: r.correct_answer, userAnswer: r.user_answer, isCorrect: !!r.is_correct, skill: r.skill, masteryDimension: 'recognition', createdAt: r.created_at })));
    }

    if (k === 'game') {
      const name = seg[1];
      if (name === 'lessons' && method === 'GET') return gameLessons(query);
      const payload = method === 'GET' ? { route: name, query: Object.fromEntries(query) } : { route: name, ...(body || {}) };
      return callFn('game', payload);
    }
    if (k === 'admin') return callFn('admin', { path: seg.slice(1).join('/'), method, query: Object.fromEntries(query), body: body || null });

    return fail(404, 'Not found');
  }

  async function handle(url, init) {
    const u = new URL(url, location.origin);
    const path = u.pathname.replace(/^\/api\//, '');
    const method = ((init && init.method) || 'GET').toUpperCase();
    let body = null;
    if (init && init.body && typeof init.body === 'string') { try { body = JSON.parse(init.body); } catch (e) { body = null; } }
    try {
      return await route(path, method, u.searchParams, body);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.status, e.message, e.code);
      console.error('[hnx] ' + method + ' /api/' + path, e);
      return fail(500, 'Service error');
    }
  }


  // ------------------------------------------------------------------ media URLs
  // server.js accepted /audio/<lvl>/<lesson>/<track> without ".mp3" and mapped it to a folder on disk; the static site has real
  // files named <track>.mp3. Add the extension wherever a media element is given such a URL (property, attribute, Audio(), innerHTML).
  const fixMedia = (u) => (typeof u === 'string' && /^\/(?:audio|wb-audio|exam-audio)\/[^?#]+$/.test(u) && !/\.mp3$/i.test(u) ? u + '.mp3' : u);
  [HTMLMediaElement, HTMLSourceElement].forEach((Ctor) => {
    const d = Object.getOwnPropertyDescriptor(Ctor.prototype, 'src');
    if (d && d.set) Object.defineProperty(Ctor.prototype, 'src', { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, fixMedia(v)); } });
  });
  const origSetAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    return origSetAttr.call(this, name, (name === 'src' && /^(AUDIO|SOURCE|VIDEO)$/.test(this.tagName)) ? fixMedia(value) : value);
  };
  const NativeAudio = window.Audio;
  window.Audio = function (src) { const a = new NativeAudio(); if (src !== undefined) a.src = fixMedia(src); return a; };
  window.Audio.prototype = NativeAudio.prototype;
  const fixTree = (root) => { if (root.querySelectorAll) root.querySelectorAll('audio[src],source[src]').forEach((el) => { const v = el.getAttribute('src'); if (fixMedia(v) !== v) origSetAttr.call(el, 'src', fixMedia(v)); }); };
  new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (/^(AUDIO|SOURCE)$/.test(n.tagName)) { const v = n.getAttribute('src'); if (fixMedia(v) !== v) origSetAttr.call(n, 'src', fixMedia(v)); } else fixTree(n); } })))
    .observe(document.documentElement, { childList: true, subtree: true });

  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (/^(https?:\/\/[^/]+)?\/api\//.test(url)) return handle(url, init || (typeof input === 'object' ? { method: input.method } : undefined));
    return realFetch(input, init);
  };
})();
