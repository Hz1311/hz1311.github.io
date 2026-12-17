// Interface translator for learners whose Learning Language is Vietnamese.
// Rewrites the English part of bilingual labels ("Home 首页" -> "Trang chủ 首页") in text nodes and in
// placeholder / title / aria-label attributes, and keeps doing so as the SPA re-renders.
(function () {
  'use strict';
  const CJK = /[　-〿㐀-鿿＀-￯]/;
  let observer = null;
  let enabled = false;
  let applying = false;

  function lookup(core) {
    const d = window.I18N_VI;
    if (!d || !core) return null;
    if (Object.prototype.hasOwnProperty.call(d.EXACT, core)) return d.EXACT[core];
    for (const [re, to] of d.PATTERNS) if (re.test(core)) return core.replace(re, to);
    return null;
  }

  // "▶ Next lesson 下一课" -> lead "▶ ", core "Next lesson", tail " 下一课"
  function translateString(raw) {
    if (!raw || !/[A-Za-z]/.test(raw)) return raw;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw);
    const lead = m[1], body = m[2], trail = m[3];
    const whole = lookup(body.replace(/\s+/g, ' ')); // the whole text node, e.g. an English sentence that quotes Chinese words
    if (whole != null) return lead + whole + trail;
    const cut = body.search(CJK);
    let head = cut >= 0 ? body.slice(0, cut) : body;
    let tail = cut >= 0 ? body.slice(cut) : '';
    const open = /[\s(（“"\-]+$/.exec(head); // opening bracket / space that belongs to the Chinese part
    if (open) { tail = open[0] + tail; head = head.slice(0, head.length - open[0].length); }
    const sym = /^[^A-Za-z0-9]+/.exec(head); // emoji / arrow prefix
    const prefix = sym ? sym[0] : '';
    let core = head.slice(prefix.length).replace(/\s+/g, ' ').trim();
    if (!core) { const t3 = tailVi(tail); return t3 === tail ? raw : lead + head + t3 + trail; }
    let to = lookup(core), suffix = '';
    if (to == null) { // retry without trailing emoji / punctuation (kept as is)
      const t = /[^A-Za-z0-9)]+$/.exec(core);
      if (t) { const c2 = core.slice(0, core.length - t[0].length); const r2 = lookup(c2); if (r2 != null) { to = r2; suffix = t[0]; } }
    }
    if (to == null) { const t2 = tailVi(tail); return t2 === tail ? raw : lead + head + t2 + trail; }
    return lead + prefix + to + suffix + tailVi(tail) + trail;
  }

  // English words that follow the Chinese part ("辨字 · 6 questions", "10画 · radical: 2 strokes"): translate each English run on its own.
  function tailVi(tail) {
    if (!tail || !/[A-Za-z]{2}/.test(tail)) return tail;
    return tail.replace(/[A-Za-z0-9][^　-〿㐀-鿿＀-￯]*/g, (run) => {
      const m = /^(.*?)([\s·.,;:!?)\-]*)$/.exec(run); const core = m[1].trim(); if (!core || !/[A-Za-z]/.test(core)) return run;
      const to = lookup(core); return to == null ? run : run.replace(core, to);
    });
  }

  const ATTRS = ['placeholder', 'title', 'aria-label'];
  // data-no-i18n only guards the Vietnamese->English dictionary; this translator matches whole labels exactly, so it may enter those cards.
  const skip = (el) => !el || el.closest('script, style, textarea, [contenteditable="true"]');

  function walk(root) {
    if (!root) return;
    applying = true;
    try {
      if (root.nodeType === 3) {
        if (!skip(root.parentElement)) { const v = translateString(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; }
        return;
      }
      if (root.nodeType !== 1 || skip(root)) return;
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        if (skip(n.parentElement)) continue;
        const v = translateString(n.nodeValue);
        if (v !== n.nodeValue) n.nodeValue = v;
      }
      const els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
      [root, ...els].forEach((el) => ATTRS.forEach((a) => {
        const cur = el.getAttribute && el.getAttribute(a);
        if (cur) { const v = translateString(cur); if (v !== cur) el.setAttribute(a, v); }
      }));
    } finally { applying = false; }
  }

  function enable(on) {
    if (on === enabled) return;
    enabled = on;
    if (!on) { if (observer) { observer.disconnect(); observer = null; } return; }
    document.documentElement.setAttribute('lang', 'vi');
    walk(document.body);
    observer = new MutationObserver((muts) => {
      if (applying) return;
      for (const m of muts) {
        if (m.type === 'childList') m.addedNodes.forEach((n) => walk(n));
        else if (m.type === 'characterData') walk(m.target);
        else if (m.type === 'attributes') walk(m.target);
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  window.I18nVI = { enable, translateString, walk };
})();
