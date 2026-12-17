// Apple Pencil / stylus support for every handwriting pad (Hanzi Writer quiz + the stroke pads).
// 1) the pad never scrolls / selects / opens the magnifier while you draw (touch-action:none)
// 2) palm rejection: while a pen was used in the last few seconds, finger touches on a pad are ignored
// 3) the Vocabulary writing pad is bigger on touch screens (vocab-list.js)
(function () {
  'use strict';
  const App = window.App; if (!App) return;
  const PAD = '#stroke-writer-target,#f2-writer,#vp-writer,#vl-write-grid [id^="vl-hw-"],.vh-wc,.hza-glyph,.cs-pad,.cs-cell,.cs-writer,.pw-pad';
  const PEN_MS = 6000; let penAt = 0;
  const isPad = (t) => !!(t && t.closest && t.closest(PAD));
  const mark = (el) => { if (el && el.style) { el.style.touchAction = 'none'; el.style.webkitUserSelect = 'none'; el.style.userSelect = 'none'; el.style.webkitTouchCallout = 'none'; } };

  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'pen') penAt = Date.now(); }, true);
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'pen' && e.buttons) penAt = Date.now(); }, true);

  // palm rejection (Safari reports touchType: 'stylus' for the Pencil, 'direct' for a finger / palm)
  function reject(e) {
    if (!isPad(e.target)) return;
    const t = e.changedTouches && e.changedTouches[0]; if (!t) return;
    if (t.touchType === 'stylus') { penAt = Date.now(); return; }
    if (Date.now() - penAt < PEN_MS) { e.stopImmediatePropagation(); e.preventDefault(); }
  }
  ['touchstart', 'touchmove', 'touchend'].forEach((n) => document.addEventListener(n, reject, { capture: true, passive: false }));

  // dragging inside a pad is drawing, never page scrolling / pull-to-refresh (belt and braces for iOS Safari besides touch-action:none)
  document.addEventListener('touchmove', (e) => { if (isPad(e.target) && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });

  // Full-screen mode: the full-screen element is itself a scroller (overflow:auto). While a finger / pen is down on a pad, freeze it so the
  // drag can only draw; released again on pen-up / cancel.
  const scroller = () => document.fullscreenElement || document.querySelector('.pr-fs-fake') || document.querySelector('.mx-full');
  function lock(on) { const sc = scroller(); if (!sc) return; sc.classList.toggle('pen-lock', on); }
  ['touchstart', 'pointerdown'].forEach((n) => document.addEventListener(n, (e) => { if (isPad(e.target)) lock(true); }, true));
  ['touchend', 'touchcancel', 'pointerup', 'pointercancel'].forEach((n) => document.addEventListener(n, () => lock(false), true));

  // stop the iPad "long press / scribble" menu on the pad
  document.addEventListener('contextmenu', (e) => { if (isPad(e.target)) e.preventDefault(); }, true);

  // CSS zoom on a parent (90% practice layout, full-screen fit) shifts the drawing: Hanzi Writer reads screen coordinates but draws in layout px.
  // Cancel the inherited zoom on each pad so the character, the grid lines and the pen all share one scale.
  // Product of the CSS zoom values of every ancestor. Read from the styles, NOT from getBoundingClientRect(): Chrome returns screen px there but
  // Safari (iPad) returns layout px, so measuring would only fix one of them.
  function zoomOf(el) {
    let z = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const v = parseFloat(getComputedStyle(n).zoom); if (v > 0 && isFinite(v)) z *= v; }
    return z;
  }
  function unzoom(el) {
    const par = el.parentElement; if (!par) return;
    const z = zoomOf(par); const own = el.dataset.penZ ? parseFloat(el.dataset.penZ) : 1; // zoom this script already put on the element
    const want = Math.abs(z - 1) > 0.01 ? 1 / z : 0;
    if (want) { if (Math.abs(want - own) > 0.005) { el.style.zoom = String(want); el.dataset.penZ = String(want); } }
    else if (el.dataset.penZ) { el.style.zoom = ''; delete el.dataset.penZ; }
  }
  function fix(el) { mark(el); unzoom(el); }
  // mark every pad (and anything Hanzi Writer creates in it)
  function sweep(root) { (root || document).querySelectorAll(PAD).forEach(fix); }
  const mo = new MutationObserver((list) => { for (const m of list) m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (n.tagName === 'svg' && n.querySelector('clipPath') && n.parentElement) { n.parentElement.classList.add('pw-pad'); fix(n.parentElement); } if (n.matches && n.matches(PAD)) fix(n); sweep(n); if (n.closest) { const q = n.closest(PAD); if (q) fix(q); } } }); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  // zoom is changed from outside the pads (full-screen "fit", 90% layout, breakpoints): recompute the correction whenever a style / class changes elsewhere
  let tmr = 0; const later = () => { clearTimeout(tmr); tmr = setTimeout(() => sweep(), 60); };
  new MutationObserver((list) => { if (list.some((m) => !isPad(m.target))) later(); }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
  document.addEventListener('fullscreenchange', () => { later(); setTimeout(() => sweep(), 350); });
  window.addEventListener('orientationchange', () => setTimeout(() => sweep(), 350));
  sweep(); window.addEventListener('resize', () => sweep());

  const st = document.createElement('style');
  st.textContent = PAD.split(',').map((s) => s + ' svg,' + s + ' canvas').join(',') + '{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}';
  st.textContent += '.pen-lock{overflow:hidden!important;touch-action:none!important;overscroll-behavior:contain}.pr-fs-on,.pr-fs-fake,.mx-full{overscroll-behavior:contain}';
  document.head.appendChild(st);
  App.penWriting = { sweep, zoomOf };
})();
