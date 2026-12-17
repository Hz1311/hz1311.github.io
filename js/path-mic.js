/* path-mic.js — tiny wrapper over the browser's speech recognition (Chinese) for "Listen & Repeat" in the learning path.
 * Where the browser has none (or the microphone is refused) the player falls back to "I said it" self-assessment.
 * Nothing is recorded or uploaded: the browser turns the speech into text on the spot and we only compare that text with the target. */
(function () {
  'use strict';
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let cur = null;
  const supported = () => !!Rec && window.isSecureContext !== false;
  // onResult(text) when something was heard, onEnd(err) when listening stopped (err: 'no-speech' | 'not-allowed' | other | null)
  function listen(onResult, onEnd) {
    stop();
    let heard = false;
    try {
      const r = new Rec(); cur = r; r.lang = 'zh-CN'; r.interimResults = false; r.maxAlternatives = 3; r.continuous = false;
      r.onresult = (e) => { heard = true; const alts = Array.from(e.results[0] || []).map((a) => a.transcript); onResult(alts); };
      r.onerror = (e) => { cur = null; onEnd(e && e.error ? e.error : 'error'); };
      r.onend = () => { if (cur === r) { cur = null; onEnd(heard ? null : 'no-speech'); } };
      r.start();
    } catch (e) { cur = null; onEnd('error'); }
  }
  function stop() { if (cur) { try { cur.stop(); } catch (e) { /* already stopped */ } cur = null; } }
  window.PathMic = { supported, listen, stop };
})();
