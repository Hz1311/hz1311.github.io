/* media-fallback.js — when an <audio> / <video> file cannot be loaded (missing recording or video for a lesson),
 * say so next to the player instead of leaving a silent, broken control. */
(function () {
  'use strict';
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (!el || !el.tagName || !/^(AUDIO|VIDEO)$/.test(el.tagName) || el.dataset.mediaNoted) return;
    el.dataset.mediaNoted = '1';
    const note = document.createElement('div');
    note.setAttribute('role', 'status');
    note.style.cssText = 'font-size:12.5px;color:#92400E;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:6px 10px;margin-top:6px;';
    note.textContent = (el.tagName === 'VIDEO' ? 'Video' : 'Audio') + ' is not available for this part yet. ' + (el.tagName === 'VIDEO' ? '本部分暂无视频。' : '本部分暂无音频。');
    if (el.parentNode) el.parentNode.insertBefore(note, el.nextSibling);
  }, true); // media errors do not bubble, so listen in the capture phase
})();
