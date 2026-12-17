/* speaking-call.js — Practice › Speaking › Speaking Call · 情景口语 (replaces the old "Tone Speaking" mode).
 * A simulated phone call with the AI tutor (the bear): the tutor speaks the lesson dialogue's lines out loud, the learner answers the other lines
 * by holding the talk button. Each answer is scored for pronunciation, tones and fluency (speaking-practice.js analyze + speaking-tones.js).
 * Screens: lobby (pick a dialogue, call history) -> call (live) -> Conversation Review · 对话复盘 (transcript, scores, weak lines to practise again).
 * The tutor is NOT a language model: it plays the lesson's own dialogue, so the conversation is scripted — said honestly in the lobby.
 * Calls are saved in this browser (localStorage for the text and scores, IndexedDB for the learner's recordings). */
(function () {
  'use strict';
  const App = window.App; const T = window.SpeakingTones; const F = window.SpeakingFlow;
  if (!App || !T || !F || !window.PracticeXP) return;
  let K = null; // what speaking-practice.js lends us (see `core` there)
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const vi = () => K && K.lang() === 'VI';
  const t = (en, v) => (vi() && v ? v : en);
  const zhOf = (s) => Array.from(String(s || '')).filter((c) => /[㐀-鿿]/.test(c));
  const mmss = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  const SIDE_OPEN = () => window.innerWidth >= 1000;

  // ------------------------------------------------------------------ state
  const C = {
    view: 'lobby', lessonId: null, dlgN: null, seedN: null, seedTopic: '', flex: true, index: null, group: null, used: null, replies: [], learnerDone: 0, max: 0, n: 0, youNo: 0, turns: [], status: 'idle', sec: 0, timer: null, token: 0,
    talk: { on: false }, mute: false, spk: true, subs: true, showAll: false, fold: {}, attempts: 0, sess: null, sessId: null, player: null,
  };
  const alive = () => !!(K && K.S.host && K.S.host.isConnected && K.S.host.querySelector('.sc'));
  const $ = (sel) => (K && K.S.host ? K.S.host.querySelector(sel) : null);

  // ------------------------------------------------------------------ storage (history)
  const STORE = 'sp_calls_v1'; const KEEP = 30;
  const loadAll = () => K.LS.get(STORE, {});
  const history = () => (loadAll()[C.lessonId] || []);
  function saveSession(sess) {
    const all = loadAll(); const list = (all[C.lessonId] || []).filter((x) => x.id !== sess.id); list.unshift(sess);
    all[C.lessonId] = list.slice(0, KEEP); K.LS.set(STORE, all);
  }
  function deleteSession(id) { const all = loadAll(); all[C.lessonId] = (all[C.lessonId] || []).filter((x) => x.id !== id); K.LS.set(STORE, all); idbDelete(id); }
  const idb = { db: null };
  function idbOpen() {
    if (idb.db) return Promise.resolve(idb.db);
    return new Promise((res) => { try { const rq = indexedDB.open('hanzii_sp_calls', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('a'); rq.onsuccess = () => { idb.db = rq.result; res(idb.db); }; rq.onerror = () => res(null); } catch (e) { res(null); } });
  }
  async function idbPut(key, blob) { const db = await idbOpen(); if (!db || !blob) return; try { db.transaction('a', 'readwrite').objectStore('a').put(blob, key); } catch (e) { /* recordings are optional */ } }
  async function idbGet(key) { const db = await idbOpen(); if (!db) return null; return new Promise((res) => { try { const rq = db.transaction('a').objectStore('a').get(key); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); } catch (e) { res(null); } }); }
  async function idbDelete(id) {
    const db = await idbOpen(); if (!db) return;
    try { const st = db.transaction('a', 'readwrite').objectStore('a'); const rq = st.getAllKeys(); rq.onsuccess = () => (rq.result || []).filter((k) => String(k).startsWith(id + ':')).forEach((k) => st.delete(k)); } catch (e) { /* nothing to delete */ }
  }

  // ------------------------------------------------------------------ voice out
  // Resolves when the tutor has finished speaking (the shared TTS element's "ended", or a timeout if nothing plays).
  function speakAsync(text, token) {
    return new Promise((resolve) => {
      const est = Math.min(6000, 900 + Array.from(text).length * 260);
      if (!C.spk) { setTimeout(resolve, est); return; }
      let done = false; let started = false; let poll = null; const t0 = Date.now(); let el = null;
      const fin = () => { if (done) return; done = true; clearInterval(poll); if (el) el.removeEventListener('ended', fin); resolve(); };
      try { App.playAudio(text, 'zh-CN', 0.9); } catch (e) { setTimeout(resolve, est); return; }
      el = App._ttsAudioEl || null;
      if (el) { el.addEventListener('ended', fin); el.addEventListener('playing', () => { started = true; }, { once: true }); }
      poll = setInterval(() => {
        if (token !== C.token) { fin(); return; }
        const speaking = !!(window.speechSynthesis && window.speechSynthesis.speaking);
        if (Date.now() - t0 > 20000) fin(); else if (!started && !speaking && Date.now() - t0 > 4500) fin(); else if (!el && !speaking && Date.now() - t0 > est) fin();
      }, 300);
    });
  }
  function stopVoices() { try { if (App._ttsAudioEl) App._ttsAudioEl.pause(); if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* already silent */ } if (C.player) { try { C.player.pause(); } catch (e) { /* stopped */ } } }

  // ------------------------------------------------------------------ pieces of markup
  const crumb = (last) => `<div class="vp-crumb">🏠 › <b>${esc(String((K.S.ctx.lessons.find((l) => l.id === C.lessonId) || {}).level || '').toUpperCase())}</b> / ${t('Practice', 'Luyện tập')} / <a data-sc="hub">${t('Speaking', 'Nói')}</a> / ${last}</div>`;
  const head = () => {
    const L0 = K.S.ctx.lessons.find((l) => l.id === C.lessonId) || {};
    return `<header class="sc-head"><img class="sc-hmas" src="/assets/mascot/listening.png" alt="">
      <div><h1>${t('Speaking Call', 'Cuộc gọi hội thoại')} · <span class="zh">情景口语</span></h1>
      <div class="sc-hrow"><span class="sc-chip">${esc(`${/^found/i.test(L0.id || '') ? t('Foundation', 'Nền tảng') : t('Lesson', 'Bài')} ${String(L0.no || '').padStart(2, '0')} · ${L0.zh || ''}`)}</span><span class="sc-sub">${t('Practise a real conversation with your AI tutor.', 'Luyện hội thoại thật với gia sư AI của bạn.')}</span></div></div></header>`;
  };
  const scenarios = () => K.material(K.S.ctx.lesson).dlg;
  // every dialogue the tutor may draw on: the lesson's own, plus (flexible mode) the nearest lessons of the same level
  function allDialogues(flex) {
    const own = scenarios().map((d) => ({ n: d.n, topic: d.topic, lines: d.lines, src: 'own' }));
    if (!flex) return own;
    let rel = [];
    try { const R = App.practiceRelated && App.practiceRelated._rel && App.practiceRelated._rel(K.S.ctx); rel = R ? (R.conversationsList || []).map((c, i) => ({ n: `r${c._no || ''}-${i + 1}`, lines: (c.lines || []).filter((l) => l && l.hanzi), src: 'rel', no: c._no })) : []; } catch (e) { rel = []; }
    return own.concat(rel);
  }
  const avg = (a) => { const v = a.filter((x) => x != null); return v.length ? Math.round(v.reduce((p, c) => p + c, 0) / v.length) : null; };
  const learnerTurns = (turns) => turns.filter((x) => x.who === 'you');
  const bar = (label, v) => `<div class="sc-bar"><span>${label}</span><i><u style="width:${v == null ? 0 : v}%"></u></i><b>${v == null ? '—' : v + '%'}</b></div>`;
  const ring = (v, size) => `<div class="sc-ring ${size || ''}" style="background:conic-gradient(#7C3AED ${(v || 0) * 3.6}deg,#EDE9FE 0)"><span><b>${v == null ? '—' : v}</b>${v == null ? '' : '<em>/100</em>'}<small>${t('Overall', 'Tổng')} · <span class="zh">总分</span></small></span></div>`;
  const wave = (n) => `<i class="sc-wv" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<u style="animation-delay:${(k * 0.09).toFixed(2)}s;--h:${10 + ((k * 7) % 5) * 7}px"></u>`).join('')}</i>`;
  const chipsHtml = (turn) => (turn.chips && turn.chips.length ? `<div class="sc-chars">${turn.chips.map((c) => `<span class="${c.ok ? 'ok' : 'bad'}">${esc(c.c)}</span>`).join('')}</div>` : '');
  function lineBlock(zh, py, en, withSubs) {
    return `<div class="sc-zh zh">${esc(zh)}</div>${withSubs ? `<div class="sc-py">${esc(py)}</div><div class="sc-en">${esc(en)}</div>` : ''}`;
  }

  // ------------------------------------------------------------------ lobby
  function lobby() {
    const list = scenarios(); const hist = history();
    const opts = `<option value="random" ${C.dlgN === 'random' ? 'selected' : ''}>🎲 ${t('Surprise me', 'Bất ngờ')} · 随机开场</option>` + list.map((d) => `<option value="${d.n}" ${String(d.n) === String(C.dlgN) ? 'selected' : ''}>${t('Dialogue', 'Hội thoại')} ${d.n} · ${esc(d.topic || d.lines[0].hanzi)}</option>`).join('');
    const d = C.dlgN === 'random' ? null : (list.find((x) => String(x.n) === String(C.dlgN)) || list[0]);
    const prev = C.dlgN === 'random' ? `<div class="sc-pv"><span>${t('The tutor starts with a question picked at random from your lesson.', 'Gia sư mở đầu bằng một câu hỏi chọn ngẫu nhiên trong bài của bạn.')}</span></div>` : d ? d.lines.slice(0, 4).map((l, i) => `<div class="sc-pv ${i % 2 ? 'you' : 'ai'}"><b>${i % 2 ? t('You · 我', 'Bạn · 我') : t('AI Tutor · AI', 'Gia sư AI · AI')}</b><span class="zh">${esc(l.hanzi)}</span><small>${esc(l.pinyin || '')}</small></div>`).join('') : '';
    const histHtml = hist.length ? hist.map((s) => `<li><div><b>${esc(new Date(s.at).toLocaleString(vi() ? 'vi-VN' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</b><span>${s.flex ? t('Flexible', 'Linh hoạt') : `${t('Dialogue', 'Hội thoại')} ${esc(s.dlgN)}`} · ${mmss(s.dur)} · <em>${s.overall == null ? '—' : s.overall + '/100'}</em></span></div>
      <button type="button" class="sc-mini" data-sc="open" data-id="${esc(s.id)}">${t('Open', 'Mở')} · 打开</button><button type="button" class="sc-mini ghost" data-sc="del" data-id="${esc(s.id)}" aria-label="${t('Delete', 'Xoá')}">✕</button></li>`).join('') : `<li class="sc-empty">${t('No calls yet. Your calls are saved here automatically.', 'Chưa có cuộc gọi nào. Các cuộc gọi sẽ tự động được lưu ở đây.')}</li>`;
    const noMic = !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); const loading = !!K.S.ctx.loading;
    return `<div class="vp sc sc-lobby" data-no-i18n>${crumb(t('AI Conversation', 'Hội thoại AI'))}${head()}
      <div class="lp-top sc-pick">${K.levelSelect()}${K.lessonSelect('lp-lsel wide')}<button type="button" class="vp-exit" data-sc="hub">‹ ${t('Back to modes', 'Về các dạng luyện')}</button></div>
      <div class="sc-grid"><div class="sc-main">
        <section class="sc-card sc-start"><div class="sc-startmas"><img src="/assets/mascot/listening.png" alt=""></div>
          <div class="sc-startbody"><h2>${t('Call your AI tutor', 'Gọi cho gia sư AI')} · <span class="zh">开始通话</span></h2>
          <p>${t('The tutor says the first line, you answer by holding the talk button. You get scores for pronunciation, tones and fluency, and a full review when the call ends.', 'Gia sư nói câu đầu, bạn trả lời bằng cách giữ nút nói. Bạn nhận điểm phát âm, thanh điệu, độ trôi chảy và bản nhận xét đầy đủ khi kết thúc cuộc gọi.')}</p>
          ${loading ? `<p class="sc-note">${t('Loading…', 'Đang tải…')}</p>` : list.length ? `<label class="sc-lab">${t('Conversation', 'Hội thoại')}<select class="lp-lsel wide" data-sc-sel="dlg">${opts}</select></label><div class="sc-prev">${prev}</div>
          <label class="sc-flex"><input type="checkbox" data-sc-sel="flex" ${C.flex ? 'checked' : ''}><span><b>${t('Flexible conversation', 'Hội thoại linh hoạt')} · <span class="zh">灵活对话</span></b><small>${C.flex ? t('The tutor accepts several correct answers, follows up on what you said and may ask other questions from your lessons, so every call can go differently.', 'Gia sư chấp nhận nhiều câu trả lời đúng, hỏi tiếp theo câu bạn vừa nói và có thể hỏi thêm các câu khác trong bài, nên mỗi cuộc gọi có thể khác nhau.') : t('Off: the tutor follows the dialogue exactly, line by line.', 'Tắt: gia sư đi đúng theo hội thoại, từng câu một.')}</small></span></label>
          <button type="button" class="sc-call" data-sc="start">📞 ${t('Start Call', 'Bắt đầu gọi')} · <span class="zh">开始通话</span></button>` : `<p class="sc-note">${t('This lesson has no dialogue to practise yet.', 'Bài này chưa có hội thoại để luyện.')}</p>`}
          <p class="sc-fine">ℹ ${t('The tutor is not a free-chat AI: it rebuilds your lessons’ own dialogues, so every line is textbook content. Scores are estimates made in your browser; nothing is uploaded.', 'Gia sư không phải AI trò chuyện tự do: nó ghép lại các hội thoại trong bài học của bạn, nên mọi câu đều là nội dung giáo trình. Điểm là ước tính ngay trên trình duyệt của bạn, không có gì được tải lên.')}</p>
          ${noMic ? `<p class="sc-note">⚠ ${t('This browser cannot record audio.', 'Trình duyệt này không ghi âm được.')}</p>` : ''}${K.SR ? '' : `<p class="sc-note">⚠ ${t('No speech recognition in this browser (use Chrome or Edge): pronunciation scores need it.', 'Trình duyệt này không có nhận dạng giọng nói (hãy dùng Chrome hoặc Edge): điểm phát âm cần tính năng này.')}</p>`}</div></section>
      </div><aside class="sc-side"><section class="sc-card"><h3>🗂 ${t('Conversation History', 'Lịch sử hội thoại')} · <span class="zh">对话记录</span></h3><ul class="sc-hist">${histHtml}</ul></section></aside></div></div>`;
  }

  // ------------------------------------------------------------------ live call: regions
  const lastYou = () => { for (let i = C.turns.length - 1; i >= 0; i--) if (C.turns[i].who === 'you' && C.turns[i].overall !== undefined) return C.turns[i]; return null; };
  const statusText = () => ({
    ringing: [t('Calling…', 'Đang gọi…'), '正在接通'], ai: [t('Connected', 'Đã kết nối'), '通话中'], you: [t('Your turn', 'Đến lượt bạn'), '轮到你了'],
    rec: [t('Listening…', 'Đang nghe…'), '正在聆听'], busy: [t('Analysing…', 'Đang phân tích…'), '分析中'], fb: [t('Connected', 'Đã kết nối'), '通话中'], done: [t('Call ended', 'Kết thúc'), '通话结束'],
  }[C.status] || ['', '']);
  function uStatus() { const el = $('#sc-status'); if (!el) return; const [a, b] = statusText(); el.innerHTML = `<span class="sc-dot ${C.status === 'done' ? 'off' : ''}"></span><b>${a}</b> · <span class="zh">${b}</span><i></i><time id="sc-time">${mmss(C.sec)}</time>`; el.className = `sc-status st-${C.status}`; }
  function uStage() {
    const el = $('#sc-stage'); if (!el) return;
    const ai = [...C.turns].reverse().find((x) => x.who === 'ai'); const myTurn = !!C.group && (C.status === 'you' || C.status === 'rec' || C.status === 'busy' || C.status === 'fb');
    const you = C.turns.find((x) => x.who === 'you' && x.i === C.youNo);
    const talking = C.status === 'ai' || C.status === 'ringing';
    const aiBubble = C.status === 'ringing' ? `<div class="sc-bub ai"><div class="sc-zh zh">…</div><div class="sc-py">${t('Calling your tutor…', 'Đang gọi gia sư…')}</div></div>`
      : ai ? `<div class="sc-bub ai"><button type="button" class="sc-spk" data-sc="play" data-i="${ai.i}" data-live="1" aria-label="${t('Play', 'Phát')}">🔊</button><div>${ai.src === 'rel' ? `<span class="sc-rel">${t('Review', 'Ôn tập')} · ${t('Lesson', 'Bài')} ${esc(ai.no)}</span>` : ''}${lineBlock(ai.zh, ai.py, ai.en, C.subs)}</div></div>` : '';
    const prompt = myTurn ? (you && you.overall !== undefined && C.status === 'fb' ? `<div class="sc-bub me done"><div>${chipsHtml(you).replace('sc-chars', 'sc-chars zh') || `<div class="sc-zh zh">${esc(you.zh)}</div>`}${C.subs ? `<div class="sc-py">${esc(you.py)}</div><div class="sc-en">${esc(you.en)}</div>` : ''}${you.noSR ? `<div class="sc-fine">${t('No speech recognition: no pronunciation score for this line.', 'Không có nhận dạng giọng nói: dòng này không có điểm phát âm.')}</div>` : ''}</div></div>`
        : `<div class="sc-bub me"><div class="sc-yturn">${C.replies.length > 1 ? t('Your turn · hold the button and say any one of these:', 'Đến lượt bạn · giữ nút và nói một trong các câu sau:') : t('Your turn · hold the button and say:', 'Đến lượt bạn · giữ nút và nói:')}</div>${C.replies.map((r) => `<div class="sc-opt">${C.subs ? lineBlock(r.hanzi, r.pinyin, r.en, true) : `<div class="sc-zh zh">${esc(r.hanzi)}</div>`}</div>`).join('')}</div>`) : '';
    el.className = `sc-stage ${talking ? 'ai-talk' : ''} ${C.status === 'rec' ? 'you-talk' : ''}`;
    el.innerHTML = `<div class="sc-avatar"><span class="sc-wvl">${wave(7)}</span><div class="sc-ava"><img src="/assets/mascot/listening.png" alt=""></div><span class="sc-wvr">${wave(7)}</span><div class="sc-name">Hanzii AI Tutor · <span class="zh">AI口语伙伴</span></div></div>
      <div class="sc-bubs">${aiBubble}<div class="sc-youwrap"><span class="sc-you"><b>${t('You', 'Bạn')} · <span class="zh">我</span></b><i class="sc-uava">${esc(((App.user && App.user.name) || 'U').trim().charAt(0).toUpperCase())}</i></span>${prompt || `<div class="sc-bub me idle"><div class="sc-py">${C.status === 'ai' || C.status === 'ringing' ? t('The tutor is speaking…', 'Gia sư đang nói…') : '…'}</div></div>`}</div></div>`;
  }
  const CTL = (cls, icon, en, zh, act, extra) => `<button type="button" class="sc-cb ${cls || ''}" data-sc="${act}" ${extra || ''}><i>${icon}</i><span>${en}<small class="zh">${zh}</small></span></button>`;
  function ctlHtml() {
    return `${CTL(C.mute ? 'on' : '', C.mute ? '🔇' : '🎤', C.mute ? t('Unmute', 'Bật mic') : t('Mute', 'Tắt mic'), '静音', 'mute', `aria-pressed="${C.mute}"`)}
      ${CTL(C.spk ? '' : 'on', C.spk ? '🔊' : '🔈', t('Speaker', 'Loa'), '扬声器', 'spk', `aria-pressed="${!C.spk}"`)}
      <div class="sc-talkwrap"><button type="button" class="sc-talk" data-sc="talk" aria-pressed="false"><i>🎙</i></button><span class="sc-talklab" id="sc-talklab"></span></div>
      ${CTL(C.subs ? 'on' : '', '⌨', t('Subtitles', 'Phụ đề'), '字幕', 'subs', `aria-pressed="${C.subs}"`)}
      ${CTL('end', '📞', t('End Call', 'Kết thúc'), '结束通话', 'end')}`;
  }
  function uCtl() {
    const talk = $('.sc-talk'); const lab = $('#sc-talklab'); if (!talk || !lab) return;
    const can = C.status === 'you' && !C.mute; talk.disabled = !(can || C.status === 'rec'); talk.classList.toggle('rec', C.status === 'rec'); talk.setAttribute('aria-pressed', String(C.status === 'rec'));
    lab.innerHTML = C.status === 'rec' ? `${t('Release to send', 'Thả để gửi')} · <span class="zh">松开发送</span>` : C.status === 'busy' ? `${t('Analysing…', 'Đang phân tích…')}` : C.mute && C.status === 'you' ? `${t('Microphone is muted', 'Mic đang tắt')}` : C.status === 'you' ? `${t('Hold to Talk', 'Giữ để nói')} · <span class="zh">按住说话</span>` : t('Listen to your tutor', 'Hãy nghe gia sư');
  }
  function uLive() {
    const el = $('#sc-live'); if (!el) return;
    const shown = C.showAll ? C.turns : C.turns.slice(-3);
    const cards = shown.map((x) => `<article class="sc-tc ${x.who}"><i class="sc-tava">${x.who === 'ai' ? '<img src="/assets/mascot/listening.png" alt="">' : esc(((App.user && App.user.name) || 'U').trim().charAt(0).toUpperCase())}</i>
      <div><span class="sc-tag">${x.who === 'ai' ? t('AI Tutor · AI', 'Gia sư AI · AI') : t('You · 我', 'Bạn · 我')}${x.overall != null ? `<em class="${x.overall >= K.PASS ? 'ok' : 'low'}">${x.overall}</em>` : ''}</span>
      <div class="sc-tbub"><button type="button" class="sc-spk sm" data-sc="play" data-i="${x.i}" data-live="1" aria-label="${t('Play', 'Phát')}">🔊</button><div>${C.subs ? lineBlock(x.zh, x.py, x.en, true) : `<div class="sc-zh zh">${esc(x.zh)}</div>`}</div></div></div></article>`).join('');
    el.innerHTML = `<header><h3>💬 ${t('Live Transcript', 'Phiên âm trực tiếp')} · <span class="zh">实时对话记录</span></h3><span class="sc-auto">✔ ${t('Auto-save on', 'Tự động lưu')} · <span class="zh">自动保存</span></span></header>
      <div class="sc-tcs">${cards || `<p class="sc-empty">${t('The conversation will appear here.', 'Hội thoại sẽ hiện ở đây.')}</p>`}</div>`;
  }
  function toneChart(item) {
    const w = 300; const h = 110; const px = (p) => `${22 + p[0] * (w - 32)},${h / 2 - p[1] * 7}`;
    const tgt = (T.TARGET[item.exp] || []).map(px).join(' '); const usr = T.contour(item.piece || []).filter((_, i) => i % 2 === 0).map(px).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" class="sc-pitch" role="img" aria-label="${t('Target tone and your tone', 'Thanh điệu chuẩn và thanh điệu của bạn')}"><line x1="22" y1="${h / 2}" x2="${w - 8}" y2="${h / 2}" stroke="#E5DEFA" stroke-dasharray="4"/>
      <polyline fill="none" stroke="#7C3AED" stroke-width="3.5" stroke-linecap="round" points="${tgt}"/>${usr ? `<polyline fill="none" stroke="#F43F8E" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round" points="${usr}"/>` : ''}</svg>
      <div class="sc-legend"><span><u class="a"></u>${t('Target', 'Chuẩn')} · <span class="zh">标准声调</span></span><span><u class="b"></u>${t('Your tone', 'Của bạn')} · <span class="zh">你的声调</span></span></div>`;
  }
  const fold = (id, title, body, open) => `<details class="sc-card sc-fold" data-fold="${id}" ${(C.fold[id] != null ? C.fold[id] : open) ? 'open' : ''}><summary><span class="sc-st">${title}</span></summary>${body}</details>`;
  function toneTip(y) {
    const ts = y && y.tone; if (!ts) return `<p class="sc-empty">${t('Say a longer line to see your tone curve.', 'Hãy nói câu dài hơn để xem đường thanh điệu.')}</p>`;
    const it = ts.worst || ts.items.find((x) => x.exp) || null; if (!it) return '';
    const han = zhOf(y.zh); const ch = han.length === ts.items.length ? han[it.i] : '';
    const shape = T.SHAPE[it.exp] || {}; const adv = ts.worst
      ? `${t('Try a clearer', 'Hãy thử thanh')} ${t(shape.en, shape.vi)} <span class="zh">${shape.zh}</span> ${t('tone on', 'ở')} <b class="zh">${esc(ch || it.text)}</b> (${esc(it.text)}).`
      : `${t('Your tones sound clear!', 'Thanh điệu của bạn rất rõ!')} <span class="zh">声调很准</span>`;
    return `<div class="sc-tonebox"><div class="sc-syl"><b class="zh">${esc(ch || '·')}</b><span>${esc(it.text)}</span></div><div class="sc-chart">${toneChart(it)}</div></div><div class="sc-tip ${ts.worst ? '' : 'good'}">${ts.worst ? '💡' : '✔'} ${adv}</div>`;
  }
  function uSide() {
    const el = $('#sc-side'); if (!el) return; const y = lastYou();
    const fb = y ? `<div class="sc-fbrow">${ring(y.overall)}<div class="sc-bars">${bar(`${t('Pronunciation', 'Phát âm')} · <span class="zh">发音</span>`, y.pron)}${bar(`${t('Tones', 'Thanh điệu')} · <span class="zh">声调</span>`, y.tones)}${bar(`${t('Fluency', 'Trôi chảy')} · <span class="zh">流利度</span>`, y.fluency)}</div></div>${y.advice ? `<p class="sc-adv">📣 ${esc(y.advice)}</p>` : ''}`
      : `<p class="sc-empty">${t('Your scores appear after your first answer.', 'Điểm số sẽ hiện sau câu trả lời đầu tiên.')}</p>`;
    const saved = C.turns.length ? `<ul class="sc-saved">${C.turns.map((x) => `<li><button type="button" class="sc-pl" data-sc="play" data-i="${x.i}" data-live="1" aria-label="${t('Play', 'Phát')}">▶</button><time>${mmss(x.t)}</time><div><b class="zh">${esc(x.zh)}</b><small>${esc(x.py)}</small></div><span class="sc-who ${x.who}">${x.who === 'ai' ? t('AI Tutor · AI', 'Gia sư AI') : t('You · 我', 'Bạn · 我')}</span></li>`).join('')}</ul>` : `<p class="sc-empty">${t('Nothing saved yet.', 'Chưa có gì được lưu.')}</p>`;
    el.innerHTML = `${fold('fb', `${t('Pronunciation Feedback', 'Nhận xét phát âm')} · <span class="zh">发音反馈</span>`, fb, SIDE_OPEN())}
      ${fold('tone', `${t('Tone tip', 'Gợi ý thanh điệu')} · <span class="zh">声调提示</span>`, toneTip(y), SIDE_OPEN())}
      ${fold('saved', `☁ ${t('Conversation Saved', 'Hội thoại đã lưu')} · <span class="zh">对话已保存</span>`, `${saved}<button type="button" class="sc-wide" data-sc="all">${C.showAll ? t('Show last 3 lines', 'Chỉ hiện 3 dòng cuối') : t('View Full Transcript', 'Xem toàn bộ')} · <span class="zh">查看完整记录</span> ›</button>`, SIDE_OPEN())}`;
  }
  function uFb() {
    const el = $('#sc-fbbar'); if (!el) return;
    const y = lastYou(); const need = y && y.overall != null && y.overall < K.PASS && C.status === 'fb';
    el.hidden = !(C.status === 'fb');
    el.innerHTML = C.status === 'fb' && y ? `<span>${y.overall == null ? t('Answer saved.', 'Đã lưu câu trả lời.') : y.overall >= K.PASS ? `🎉 ${t('Nice!', 'Tốt lắm!')} ${y.overall}/100` : `${t('Score', 'Điểm')} ${y.overall}/100 · ${t('worth another try', 'đáng thử lại')}`}</span>
      <span class="sc-fbb">${need && C.attempts < 3 ? `<button type="button" class="sc-mini" data-sc="retry">↻ ${t('Say it again', 'Nói lại')}</button>` : ''}<button type="button" class="sc-mini main" data-sc="cont">${t('Continue', 'Tiếp tục')} ›</button></span>` : '';
  }
  const uAll = () => { uStatus(); uStage(); uLive(); uSide(); uFb(); uCtl(); };

  function callHtml() {
    return `<div class="sc sc-callv" data-no-i18n>${crumb(t('AI Conversation', 'Hội thoại AI'))}${head()}
      <div class="sc-grid"><div class="sc-main">
        <section class="sc-phone"><div class="sc-status" id="sc-status"></div><div class="sc-stage" id="sc-stage"></div><div class="sc-fbbar" id="sc-fbbar" hidden></div><div class="sc-ctl" id="sc-ctl">${ctlHtml()}</div></section>
        <section class="sc-card sc-live" id="sc-live"></section></div>
        <aside class="sc-side" id="sc-side"></aside></div></div>`;
  }

  // ------------------------------------------------------------------ the call itself
  function tick() { if (!alive()) { destroy(); return; } C.sec += 1; const el = $('#sc-time'); if (el) el.textContent = mmss(C.sec); }
  function destroy() { C.token += 1; clearInterval(C.timer); C.timer = null; stopVoices(); if (C.talk.rec) { K.closeRecorder(C.talk.rec).catch(() => {}); } C.talk = { on: false }; }
  function begin() {
    destroy(); const own = scenarios(); if (!own.length) return;
    const index = F.buildIndex(allDialogues(C.flex)); let first = null; let seed = null;
    if (C.dlgN === 'random' && C.flex) { const pool = index.list.filter((g) => g.src === 'own'); first = pool[Math.floor(Math.random() * pool.length)] || index.list[0]; seed = first && own.find((d) => d.n === first.dn); }
    else { seed = own.find((d) => String(d.n) === String(C.dlgN)) || own[0]; C.dlgN = seed.n; first = F.groupOf(index, seed.lines[0].hanzi) || index.list[0]; }
    if (!first) return;
    Object.assign(C, { view: 'call', index, group: first, used: new Set(), replies: [], learnerDone: 0, max: F.callLength(index, first, !C.flex), seedN: seed ? seed.n : first.dn, seedTopic: seed ? (seed.topic || '') : '',
      turns: [], status: 'ringing', sec: 0, attempts: 0, showAll: false, sessId: Date.now().toString(36), sess: null, n: 0, youNo: 0 });
    PracticeXP.begin(C); C.xpTotal = C.max; // a call is one practice session: max 50 XP, a line below the pass mark costs 10
    K.S.host.innerHTML = callHtml(); uAll(); C.timer = setInterval(tick, 1000);
    const tok = C.token; setTimeout(() => { if (tok === C.token) nextStep(); }, 1200);
  }
  const aiTurn = (l, extra) => ({ i: ++C.n, who: 'ai', zh: l.hanzi || l.zh, py: l.pinyin || l.py || '', en: l.en || '', t: C.sec, ...extra });
  async function nextStep() {
    const tok = C.token; const g = C.group; if (!g) { finish(); return; }
    C.replies = F.replyOptions(g); C.status = 'ai'; C.turns.push(aiTurn(g.prompt, { src: g.src, no: g.no })); uAll();
    await speakAsync(g.prompt.hanzi, tok); if (tok !== C.token) return;
    await new Promise((r) => setTimeout(r, 350)); if (tok !== C.token) return;
    C.youNo = ++C.n; C.status = 'you'; C.attempts = 0; uAll();
  }
  async function sayAi(line, extra) { const tok = C.token; C.status = 'ai'; C.turns.push(aiTurn(line, extra)); uAll(); await speakAsync(line.hanzi || line.zh, tok); return tok === C.token; }
  // after the feedback: acknowledge, then follow up on the answer that was given (or ask something new, or say goodbye)
  async function advance() {
    if (C.status !== 'fb') return; clearTimeout(C.auto);
    const you = C.turns.find((x) => x.who === 'you' && x.i === C.youNo); const matched = you && you.matched;
    C.used.add(C.group.key); C.learnerDone += 1;
    let nxt = F.pickNext({ index: C.index, used: C.used, matched, strict: !C.flex });
    if (nxt.kind === 'group' && C.learnerDone >= C.max) nxt = { kind: 'none' };
    if (nxt.kind === 'group' && you && you.overall != null && you.overall >= K.PASS) {
      const a = F.ACK[Math.floor(Math.random() * F.ACK.length)];
      if (!(await sayAi({ zh: a.zh, py: a.py, en: vi() ? a.vi : a.en }, { ack: true }))) return;
    }
    if (nxt.kind === 'group') { C.group = nxt.group; nextStep(); return; }
    if (nxt.kind === 'closing') { if (!(await sayAi(nxt.line, { closing: true }))) return; }
    finish();
  }
  async function talkStart() {
    if (C.status !== 'you' || C.mute || C.talk.on) return;
    const T0 = { on: true, released: false, t0: performance.now(), rec: null }; C.talk = T0; C.status = 'rec'; uStatus(); uStage(); uCtl();
    const a = await K.openRecorder();
    if (!a) { C.talk = { on: false }; C.status = 'you'; uAll(); return; }
    T0.rec = a; if (T0.released) talkStop();
  }
  async function talkStop() {
    const T0 = C.talk; if (!T0.on || C.status !== 'rec') return; T0.released = true; if (!T0.rec) return;
    const tok = C.token; const held = performance.now() - T0.t0; C.talk = { on: false }; C.status = 'busy'; uStatus(); uStage(); uCtl();
    const r = await K.closeRecorder(T0.rec); if (tok !== C.token) return;
    if (held < 600 || r.pitch.filter(Boolean).length < 4) { if (App.showToast) App.showToast(t('Hold the button while you speak. 请按住说话', 'Hãy giữ nút trong lúc nói. 请按住说话')); C.status = 'you'; uAll(); return; }
    answered(judge(C.replies, r, C.youNo));
  }
  // the accepted answer that best matches what was recognised (or, without recognition, whose tone pattern fits the voice best)
  function bestReply(replies, r) {
    if (replies.length === 1) return replies[0];
    const alts = (r.alts || []).map(K.clean).filter(Boolean); let best = replies[0]; let bs = -1;
    if (alts.length) replies.forEach((x) => { const tg = K.clean(x.hanzi); alts.forEach((h) => { const sc = 1 - K.lev(h, tg) / Math.max(Array.from(h).length, Array.from(tg).length, 1); if (sc > bs) { bs = sc; best = x; } }); });
    else replies.forEach((x) => { const ts = T.toneScore(x.pinyin, r.pitch); const sc = ts ? ts.score : 0; if (sc > bs) { bs = sc; best = x; } });
    return best;
  }
  function judge(replies, r, i) {
    const line = bestReply(replies, r); const a = K.analyze({ zh: line.hanzi, mode: 'call' }, r); const ts = T.toneScore(line.pinyin || '', r.pitch);
    let overall = avg([a.pron, ts && ts.score, a.fluency]); if (!a.noSR && !r.alts.length) overall = 0;
    // one piece of advice that agrees with the overall score (analyze()'s own advice is based on its own weighting)
    const advice = (!a.noSR && !r.alts.length) ? a.advice : overall == null ? '' : overall >= 85 ? 'Clear and natural! 发音清晰自然' : (a.pron != null && a.pron < 75 && /^Try /.test(a.advice)) ? a.advice : (ts && ts.score < 60) ? t('Watch your tones — see the tone tip. 注意声调，看看声调提示', 'Chú ý thanh điệu — xem gợi ý thanh điệu. 注意声调') : t('Say it again a little more smoothly. 再说得流畅一些', 'Hãy nói lại trôi chảy hơn một chút. 再说得流畅一些');
    const worst = ts && ts.worst ? { ...ts.worst } : null;
    return { i, who: 'you', zh: line.hanzi, py: line.pinyin || '', en: line.en || '', t: C.sec, dn: line.dn, src: line.src, no: line.no, matched: line, pron: a.pron, tones: ts ? ts.score : null, fluency: a.fluency, comp: a.comp, overall, heard: a.heard, chips: a.chips, advice, noSR: !!a.noSR,
      tone: ts ? { score: ts.score, items: ts.items.map((x) => ({ i: x.i, text: x.text, exp: x.exp, got: x.got, ok: x.ok, piece: x.piece })), worst, count: ts.count } : null, url: r.url, blob: r.blob, attempts: C.attempts + 1 };
  }
  function answered(turn) {
    C.attempts = turn.attempts; const k = C.turns.findIndex((x) => x.who === 'you' && x.i === turn.i);
    if (k >= 0) { if ((C.turns[k].overall || 0) <= (turn.overall || 0)) C.turns[k] = turn; else C.turns[k].attempts = turn.attempts; } else C.turns.push(turn);
    if (K.S && App.practiceSfx && turn.overall != null) App.practiceSfx.play(turn.overall >= K.PASS);
    C.status = 'fb'; uAll();
    if (turn.overall == null || turn.overall >= K.PASS) { clearTimeout(C.auto); C.auto = setTimeout(advance, 2000); }
  }
  function endCall() { if (C.view !== 'call') return; const mine = learnerTurns(C.turns).filter((x) => x.overall !== undefined); destroy(); if (!mine.length) { C.status = 'done'; C.view = 'lobby'; paint(); return; } finish(true); }
  async function finish() {
    destroy(); C.status = 'done'; uStatus(); uCtl();
    const mine = learnerTurns(C.turns); const overall = avg(mine.map((x) => x.overall));
    const sess = { id: C.sessId, at: new Date().toISOString(), lessonId: C.lessonId, dlgN: C.seedN, topic: C.seedTopic, flex: C.flex, random: C.dlgN === 'random', dur: C.sec, overall,
      turns: C.turns.map((x) => ({ i: x.i, who: x.who, src: x.src, no: x.no, dn: x.dn, ack: x.ack, zh: x.zh, py: x.py, en: x.en, t: x.t, pron: x.pron, tones: x.tones, fluency: x.fluency, overall: x.overall, heard: x.heard, chips: x.chips, advice: x.advice, noSR: x.noSR, tone: x.tone ? { score: x.tone.score, worst: x.tone.worst ? { text: x.tone.worst.text, exp: x.tone.worst.exp, got: x.tone.worst.got } : null } : null })) };
    C.sess = sess; record(mine, overall); sess.xp = C.xp; saveSession(sess);
    C.turns.forEach((x) => { if (x.blob) idbPut(`${sess.id}:${x.i}`, x.blob); });
    setTimeout(() => { if (C.sess === sess && C.view === 'call') { C.view = 'review'; paint(); } }, 900);
  }
  function record(mine, overall) {
    const lid = C.lessonId;
    if (overall != null && C.seedN != null) K.remember('call', `${C.seedN}:call`, overall, true);
    mine.forEach((x) => {
      if (x.overall == null) return; const ok = x.overall >= K.PASS; C.xp = PracticeXP.add(C.xp, ok, C);
      if (x.src === 'own' && x.dn != null) K.remember('roleplay', `${x.dn}:${x.zh}`, x.overall, ok); // the weak-line list reuses the Dialogue Roleplay keys
      fetch('/api/practice/generated', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ questionId: `gen:${lid}:sp:call:${x.src === 'own' ? x.dn : 'r'}:${x.i}`, lessonId: lid, skill: 'speaking', isCorrect: ok, prompt: x.zh, options: [x.zh], correctAnswer: x.zh, userAnswer: String(x.overall), ...PracticeXP.stamp(C) }) })
        .then(() => { if (App.fetchProgress) App.fetchProgress(); }).catch(() => {});
    });
  }

  // ------------------------------------------------------------------ review
  function review() {
    const s = C.sess; const mine = s.turns.filter((x) => x.who === 'you'); const weak = mine.filter((x) => x.overall != null && x.overall < K.PASS); const weakOwn = weak.filter((x) => x.src === 'own' && x.dn != null);
    const rows = s.turns.map((x) => `<article class="sc-rv ${x.who}"><div class="sc-rvh"><span class="sc-tag">${x.who === 'ai' ? t('AI Tutor · AI', 'Gia sư AI · AI') : t('You · 我', 'Bạn · 我')}</span>${x.src === 'rel' ? `<span class="sc-rel">${t('Review', 'Ôn tập')} · ${t('Lesson', 'Bài')} ${esc(x.no)}</span>` : ''}<time>${mmss(x.t)}</time>${x.who === 'you' ? `<span class="sc-score ${x.overall == null ? '' : x.overall >= K.PASS ? 'ok' : 'low'}">${x.overall == null ? '—' : x.overall + '/100'}</span>` : ''}</div>
      <div class="sc-rvb"><button type="button" class="sc-spk" data-sc="play" data-i="${x.i}" data-sess="${esc(s.id)}" aria-label="${t('Play', 'Phát')}">${x.who === 'ai' ? '🔊' : '🎙'}</button><div>${x.who === 'you' && x.chips && x.chips.length ? `<div class="sc-chars zh">${x.chips.map((c) => `<span class="${c.ok ? 'ok' : 'bad'}">${esc(c.c)}</span>`).join('')}</div>` : `<div class="sc-zh zh">${esc(x.zh)}</div>`}<div class="sc-py">${esc(x.py)}</div><div class="sc-en">${esc(x.en)}</div>
        ${x.who === 'you' ? `<div class="sc-mets">${x.pron != null ? `<span>${t('Pron.', 'Phát âm')} ${x.pron}</span>` : ''}${x.tones != null ? `<span>${t('Tones', 'Thanh')} ${x.tones}</span>` : ''}${x.fluency != null ? `<span>${t('Fluency', 'Trôi chảy')} ${x.fluency}</span>` : ''}</div>${x.heard ? `<div class="sc-heard">${t('Recognised', 'Nhận dạng')}: <b class="zh">${esc(x.heard)}</b></div>` : ''}${x.tone && x.tone.worst ? `<div class="sc-tip">💡 ${t('Tone check', 'Thanh điệu')}: <b>${esc(x.tone.worst.text)}</b> — ${t('expected', 'cần')} ${t(T.SHAPE[x.tone.worst.exp].en, T.SHAPE[x.tone.worst.exp].vi)}</div>` : ''}${x.advice && x.overall != null && x.overall < K.PASS ? `<div class="sc-adv">📣 ${esc(x.advice)}</div>` : ''}` : ''}</div></div></article>`).join('');
    return `<div class="sc sc-review" data-no-i18n>${crumb(t('Conversation Review', 'Xem lại hội thoại'))}
      <header class="sc-head"><img class="sc-hmas" src="/assets/mascot/${s.overall != null && s.overall >= K.PASS ? 'success' : 'done'}.png" alt=""><div><h1>${t('Conversation Review', 'Xem lại hội thoại')} · <span class="zh">对话复盘</span></h1>
      <div class="sc-hrow"><span class="sc-chip">${s.flex ? `${t('Flexible call', 'Cuộc gọi linh hoạt')} · 灵活对话` : `${t('Dialogue', 'Hội thoại')} ${esc(s.dlgN)}${s.topic ? ' · ' + esc(s.topic) : ''}`}</span><span class="sc-sub">${new Date(s.at).toLocaleString(vi() ? 'vi-VN' : 'en-GB')} · ${mmss(s.dur)}</span></div></div></header>
      <div class="sc-grid"><div class="sc-main"><section class="sc-card sc-sum">${ring(s.overall, 'big')}<div class="sc-bars">${bar(`${t('Pronunciation', 'Phát âm')} · <span class="zh">发音</span>`, avg(mine.map((x) => x.pron)))}${bar(`${t('Tones', 'Thanh điệu')} · <span class="zh">声调</span>`, avg(mine.map((x) => x.tones)))}${bar(`${t('Fluency', 'Trôi chảy')} · <span class="zh">流利度</span>`, avg(mine.map((x) => x.fluency)))}
        <p class="sc-sumline">${mine.length - weak.length} / ${mine.length} ${t('lines passed', 'câu đạt')} · +${s.xp || 0} XP · ${weak.length ? `${weak.length} ${t('to practise again', 'câu cần luyện lại')}` : t('great call!', 'cuộc gọi rất tốt!')}</p></div></section>
        <section class="sc-card"><h3>💬 ${t('Full Transcript', 'Toàn bộ hội thoại')} · <span class="zh">完整记录</span></h3><div class="sc-rvs">${rows}</div></section></div>
        <aside class="sc-side"><section class="sc-card sc-acts"><h3>${t('What next?', 'Tiếp theo?')} · <span class="zh">下一步</span></h3>
          <button type="button" class="sc-call" data-sc="weak" ${weakOwn.length ? '' : 'disabled'}>▶ ${t('Practise weak lines', 'Luyện lại các câu chưa đạt')} · <span class="zh">再练一次</span></button>
          <button type="button" class="sc-wide" data-sc="again">📞 ${t('Call again', 'Gọi lại')} · <span class="zh">再通一次</span></button>
          <button type="button" class="sc-wide" data-sc="lobby">🗂 ${t('Call history', 'Lịch sử cuộc gọi')} · <span class="zh">对话记录</span></button>
          <button type="button" class="sc-wide" data-sc="hub">‹ ${t('Back to modes', 'Về các dạng luyện')}</button>
          <p class="sc-fine">${t('Your own recordings are kept in this browser; tap 🎙 on a line to hear yourself.', 'Bản ghi âm của bạn được lưu trên trình duyệt này; bấm 🎙 ở một câu để nghe lại.')}</p></section></aside></div></div>`;
  }
  async function playTurn(i, sessId, live) {
    stopVoices(); const turns = live ? C.turns : (C.sess && C.sess.id === sessId ? C.sess.turns : ((history().find((x) => x.id === sessId) || {}).turns || []));
    const x = turns.find((u) => u.i === i); if (!x) return;
    if (x.who === 'ai') { K.speak(x.zh); return; }
    let url = live ? x.url : null;
    if (!url) { const blob = await idbGet(`${sessId || C.sessId}:${i}`); if (blob) url = URL.createObjectURL(blob); }
    if (!url) { if (App.showToast) App.showToast(t('That recording is no longer stored. Playing the model voice. 录音已不存在，播放示范', 'Bản ghi không còn được lưu. Đang phát giọng mẫu. 录音已不存在')); K.speak(x.zh); return; }
    C.player = new Audio(url); C.player.play().catch(() => {});
  }

  // ------------------------------------------------------------------ view switching + events
  function paint() {
    if (!K || !K.S.host) return;
    if (C.view === 'call' && alive()) { uAll(); return; }
    if (C.view === 'call') { K.S.host.innerHTML = callHtml(); uAll(); return; }
    K.S.host.innerHTML = C.view === 'review' && C.sess ? review() : lobby();
  }
  function wire(host) {
    if (host._sc) return; host._sc = true;
    host.addEventListener('click', (e) => {
      const el = e.target.closest('[data-sc]'); if (!K || !el || el.disabled || !host.querySelector('.sc')) return; const a = el.dataset.sc;
      if (a === 'talk') return;
      switch (a) {
        case 'hub': destroy(); C.view = 'lobby'; K.toHub(); break;
        case 'start': begin(); break;
        case 'end': endCall(); break;
        case 'mute': C.mute = !C.mute; $('#sc-ctl').innerHTML = ctlHtml(); uCtl(); break;
        case 'spk': C.spk = !C.spk; if (!C.spk) stopVoices(); $('#sc-ctl').innerHTML = ctlHtml(); uCtl(); break;
        case 'subs': C.subs = !C.subs; $('#sc-ctl').innerHTML = ctlHtml(); uStage(); uLive(); uCtl(); break;
        case 'all': C.showAll = !C.showAll; uLive(); uSide(); break;
        case 'play': playTurn(Number(el.dataset.i), el.dataset.sess || C.sessId, !!el.dataset.live); break;
        case 'retry': if (C.status === 'fb') { clearTimeout(C.auto); C.status = 'you'; uAll(); } break;
        case 'cont': advance(); break;
        case 'open': { const s = history().find((x) => x.id === el.dataset.id); if (s) { C.sess = s; C.view = 'review'; paint(); } break; }
        case 'del': deleteSession(el.dataset.id); paint(); break;
        case 'again': C.view = 'lobby'; paint(); begin(); break;
        case 'lobby': C.view = 'lobby'; paint(); break;
        case 'weak': { const keys = C.sess.turns.filter((x) => x.who === 'you' && x.overall != null && x.overall < K.PASS && x.src === 'own' && x.dn != null).map((x) => `${x.dn}:${x.zh}`); if (keys.length) K.practiseWeak(keys); break; }
        default: break;
      }
    });
    host.addEventListener('change', (e) => { const k = K && e.target.dataset && e.target.dataset.scSel; if (k === 'dlg') { C.dlgN = e.target.value === 'random' ? 'random' : e.target.value; paint(); } else if (k === 'flex') { C.flex = e.target.checked; K.LS.set('sp_call_flex', C.flex); paint(); } });
    host.addEventListener('toggle', (e) => { const d = e.target; if (d && d.dataset && d.dataset.fold) C.fold[d.dataset.fold] = d.open; }, true);
    const down = (e) => { if (K && e.target.closest && e.target.closest('.sc-talk')) { e.preventDefault(); talkStart(); } };
    host.addEventListener('pointerdown', down);
    if (!wire.win) { wire.win = true; ['pointerup', 'pointercancel'].forEach((ev) => window.addEventListener(ev, () => { if (C.talk.on) talkStop(); })); }
    host.addEventListener('keydown', (e) => { if (K && (e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('.sc-talk') && !e.repeat) { e.preventDefault(); talkStart(); } });
    host.addEventListener('keyup', (e) => { if (K && (e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('.sc-talk')) { e.preventDefault(); talkStop(); } });
    host.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.sc-talk')) e.preventDefault(); });
  }

  App.speakingCall = {
    open(core) {
      K = core; wire(K.S.host); C.lessonId = K.S.lessonId; C.flex = K.LS.get('sp_call_flex', true) !== false; const list = scenarios(); C.dlgN = list.length ? list[0].n : null; C.view = 'lobby'; C.sess = null; K.repaint();
    },
    paint, attach: wire, leave() { destroy(); C.view = 'lobby'; },
    _test: { state: C },
  };
})();
