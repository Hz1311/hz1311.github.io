// Lesson 03 · Chinese Numbers — Step 1 "Numbers 数字": five tabs (0–10, 11–99, 百·千, 万·亿·万亿, converter).
// All readings come from NumZh (num-zh.js), so nothing here is typed by hand and cannot disagree with the answer keys.
// Text is written in English with a Vietnamese twin: L(en, vi) picks one by App.lang.
(function () {
  'use strict';
  const App = window.App;
  const N = window.NumZh;
  if (!App || !N) return;

  const L = (en, vi) => (App.lang === 'VI' ? vi : en);
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const say = (t) => { if (App.playAudio) App.playAudio(t, 'zh-CN', 0.85); };
  const west = (n) => (App.lang === 'VI' ? N.unitsInWestern(n) : N.unitsInEnglish(n));
  const fmt = (n) => n.toLocaleString('en-US');

  const TABS = [
    { zh: '基础', en: '0–10 Basics', vi: '0–10 Cơ bản' },
    { zh: '十位', en: '11–99 Tens', vi: '11–99 Hàng chục' },
    { zh: '百·千', en: '100–9,999', vi: '100–9.999' },
    { zh: '万·亿', en: '万 · 亿 · 万亿', vi: '万 · 亿 · 万亿' },
    { zh: '转换', en: 'Converter', vi: 'Máy đọc số' },
  ];

  const row = (n) => {
    const r = N.read(n);
    return `<tr><td class="nl-arab">${fmt(n)}</td><td class="nl-g">${N.zhGroups(n)}</td><td class="nl-hz">${r.hz}</td><td class="nl-py">${esc(r.py)}</td>
      <td><button class="f1-sound" onclick="window.App.f3Say('${r.hz}')" aria-label="Listen">🔊</button></td></tr>`;
  };
  const table = (list, withGroups) => `<table class="nl-table"><thead><tr><th>${L('Number', 'Số')}</th><th>${withGroups ? L('Chinese grouping (4 digits)', 'Nhóm 4 chữ số (kiểu Trung)') : ''}</th><th>${L('Chinese', 'Tiếng Trung')}</th><th>Pinyin</th><th></th></tr></thead>
    <tbody>${list.map(row).join('')}</tbody></table>`;
  const rule = (title, body) => `<div class="nl-rule"><b>${title}</b><div>${body}</div></div>`;

  function tabBasic() {
    const cells = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => { const r = N.read(n);
      return `<button class="nl-cell" onclick="window.App.f3Say('${r.hz}')"><i>${n}</i><b>${r.hz}</b><span>${esc(r.py)}</span></button>`; }).join('');
    return `<div class="f1-panel"><div class="f1-ph">☰ 0–10 <small>${L('tap to hear', 'bấm để nghe')}</small></div><div class="nl-cells">${cells}</div></div>
      <div class="nl-rules">${rule(L('Ten symbols is all you need', 'Chỉ cần 10 chữ'), L('Every number is built from 零 一 二 三 四 五 六 七 八 九 plus the unit words 十 百 千 万 亿.', 'Mọi số đều ghép từ 零 一 二 三 四 五 六 七 八 九 và các đơn vị 十 百 千 万 亿.'))}
      ${rule(L('Zero is 零', '0 là 零'), L('零 (líng) means zero and also fills an empty place inside a number (e.g. 105).', '零 (líng) nghĩa là số 0 và cũng dùng để lấp chỗ trống trong số (ví dụ 105).'))}</div>`;
  }

  function tabTens() {
    return `<div class="nl-rules">${rule(L('11–19 = 十 + digit', '11–19 = 十 + số lẻ'), L('Say 十 first: 十一 = 11, 十五 = 15. No “一” before 十 here.', 'Đọc 十 trước: 十一 = 11, 十五 = 15. Ở đây không có “一” trước 十.'))}
      ${rule(L('20–99 = digit + 十 + digit', '20–99 = số + 十 + số lẻ'), L('二十 = 2×10 = 20, 三十五 = 35, 九十九 = 99. Tens like 30, 40 end at 十.', '二十 = 2×10 = 20, 三十五 = 35, 九十九 = 99. Các số tròn chục như 30, 40 kết thúc ở 十.'))}</div>
      <div class="f1-panel">${table([10, 11, 12, 15, 19, 20, 21, 30, 48, 99], false)}</div>`;
  }

  function tabHundreds() {
    return `<div class="nl-rules">${rule(L('百 (bǎi) = 100, 千 (qiān) = 1,000', '百 (bǎi) = 100, 千 (qiān) = 1.000'), L('Say the digit, then the unit: 三百 = 300, 五千 = 5,000.', 'Đọc chữ số rồi đến đơn vị: 三百 = 300, 五千 = 5.000.'))}
      ${rule(L('Empty place = 零', 'Trống một hàng = 零'), L('Skip a place and say 零 once: 105 = 一百零五, 1,001 = 一千零一. Two empty places are still one 零.', 'Bỏ trống một hàng thì đọc 零 một lần: 105 = 一百零五, 1.001 = 一千零一. Trống hai hàng vẫn chỉ một 零.'))}
      ${rule(L('Keep 一 before 十 after 百', 'Giữ 一 trước 十 sau 百'), L('110 = 一百一十 (not 一百十). Only 10–19 at the very start drop 一.', '110 = 一百一十 (không phải 一百十). Chỉ 10–19 ở đầu số mới bỏ 一.'))}
      ${rule(L('2 before 百/千 = 两', '2 trước 百/千 = 两'), L('200 = 两百, 2,000 = 两千 (二百 is also understood). 22 is still 二十二.', '200 = 两百, 2.000 = 两千 (二百 cũng được hiểu). 22 vẫn là 二十二.'))}</div>
      <div class="f1-panel">${table([100, 101, 110, 111, 200, 999, 1000, 1001, 1010, 2025, 9999], false)}</div>`;
  }

  function tabBig() {
    const ladder = [1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12];
    const lrows = ladder.map((n) => { const r = N.read(n);
      return `<tr><td class="nl-hz">${r.hz}</td><td class="nl-py">${esc(r.py)}</td><td class="nl-g">${N.zhGroups(n)}</td><td>${west(n)}</td>
        <td><button class="f1-sound" onclick="window.App.f3Say('${r.hz}')" aria-label="Listen">🔊</button></td></tr>`; }).join('');
    return `<div class="nl-rules">${rule(L('Chinese counts in 4s', 'Tiếng Trung đếm theo nhóm 4'), L('A new unit appears every 4 digits: 万 = 10⁴, 亿 = 10⁸, 万亿 = 10¹². English and Vietnamese use groups of 3 (thousand, million, billion).', 'Cứ 4 chữ số lại có đơn vị mới: 万 = 10⁴, 亿 = 10⁸, 万亿 = 10¹². Tiếng Anh/Việt nhóm theo 3 (nghìn, triệu, tỷ).'))}
      ${rule(L('Quick conversion', 'Đổi nhanh'), L('1万 = 10 thousand · 100万 = 1 million · 1亿 = 100 million · 10亿 = 1 billion · 1万亿 = 1 trillion.', '1万 = 10 nghìn · 100万 = 1 triệu · 1亿 = 100 triệu · 10亿 = 1 tỷ · 1万亿 = 1 nghìn tỷ.'))}
      ${rule(L('万亿 = 10,000 × 亿', '万亿 = 10.000 × 亿'), L('There is no separate word for trillion: say “ten-thousand 亿”: 一万亿, 三万亿, 十二万亿.', 'Không có từ riêng cho nghìn tỷ: đọc là “vạn 亿”: 一万亿, 三万亿, 十二万亿.'))}</div>
      <div class="f1-panel"><div class="f1-ph">${L('The unit ladder', 'Thang đơn vị')}</div><table class="nl-table"><thead><tr><th>${L('Chinese', 'Tiếng Trung')}</th><th>Pinyin</th><th>${L('Digits (groups of 4)', 'Chữ số (nhóm 4)')}</th><th>${L('Same amount', 'Tương đương')}</th><th></th></tr></thead><tbody>${lrows}</tbody></table></div>
      <div class="f1-panel">${table([10000, 10005, 123456, 1000000, 1234567, 100000000, 120000000, 100000005, 3000000000000], true)}</div>`;
  }

  function tabConverter(st) {
    const v = st.calc || '';
    return `<div class="f1-panel"><div class="f1-ph">${L('Type any number — see how to say it in Chinese', 'Gõ một số bất kỳ — xem cách đọc bằng tiếng Trung')}</div>
      <input id="nl-in" class="f2-input nl-input" inputmode="numeric" autocomplete="off" placeholder="${L('e.g. 2025 or 3000000000000', 'ví dụ 2025 hoặc 3000000000000')}" value="${esc(v)}" oninput="window.App.f3Calc(this.value)">
      <div class="nl-presets">${[8, 36, 105, 1010, 25000, 1234567, 100000000, 5000000000000].map((n) => `<button class="f1-btn ghost sm" onclick="window.App.f3Pre(${n})">${fmt(n)}</button>`).join('')}</div>
      <div id="nl-out" class="nl-out">${calcHtml(v)}</div></div>`;
  }

  function calcHtml(v) {
    const digits = String(v || '').replace(/[^0-9]/g, '');
    if (!digits) return `<div class="f1-small">${L('Type digits above, or tap an example.', 'Gõ chữ số ở trên hoặc bấm một ví dụ.')}</div>`;
    const n = Number(digits);
    if (!Number.isSafeInteger(n)) return `<div class="f1-fb bad">${L('Too large — keep it under 9,007,199,254,740,991.', 'Quá lớn — hãy nhập nhỏ hơn 9.007.199.254.740.991.')}</div>`;
    const r = N.read(n);
    return `<div class="nl-big zh">${r.hz}</div><div class="nl-bigpy">${esc(r.py)} <button class="f1-sound" onclick="window.App.f3Say('${r.hz}')" aria-label="Listen">🔊</button></div>
      <table class="nl-table nl-mini"><tr><td>${L('Chinese grouping (4)', 'Nhóm kiểu Trung (4)')}</td><td><b>${N.zhGroups(n)}</b></td></tr><tr><td>${L('English / Vietnamese grouping (3)', 'Nhóm kiểu Anh/Việt (3)')}</td><td><b>${N.westGroups(n)}</b></td></tr>
      ${n >= 1000 ? `<tr><td>${L('Same amount', 'Tương đương')}</td><td><b>${west(n)}</b></td></tr>` : ''}
      ${r.alt ? `<tr><td>${L('Also accepted', 'Cũng được chấp nhận')}</td><td><b class="zh">${r.alt.hz}</b> · ${esc(r.alt.py)}</td></tr>` : ''}</table>`;
  }

  App.numLessonStep1 = (st) => {
    const tab = Math.min(Math.max(st.tab | 0, 0), TABS.length - 1);
    const bodies = [tabBasic, tabTens, tabHundreds, tabBig, () => tabConverter(st)];
    return `<div class="f1-tabs nl-tabs">${TABS.map((t, i) => `<button class="${i === tab ? 'on' : ''}" onclick="window.App.f3Tab(${i})">${L(t.en, t.vi)} <span class="zh">${t.zh}</span></button>`).join('')}</div>${bodies[tab]()}`;
  };
  const CHARS = [
    ['一', 'yī', 'one', 'một'], ['二', 'èr', 'two', 'hai'], ['三', 'sān', 'three', 'ba'], ['四', 'sì', 'four', 'bốn'], ['五', 'wǔ', 'five', 'năm'],
    ['六', 'liù', 'six', 'sáu'], ['七', 'qī', 'seven', 'bảy'], ['八', 'bā', 'eight', 'tám'], ['九', 'jiǔ', 'nine', 'chín'], ['十', 'shí', 'ten', 'mười'],
    ['零', 'líng', 'zero; fills an empty place', 'số không; lấp chỗ trống'], ['百', 'bǎi', 'hundred', 'trăm'], ['千', 'qiān', 'thousand', 'nghìn'],
    ['万', 'wàn', 'ten thousand (10⁴)', 'vạn = mười nghìn (10⁴)'], ['亿', 'yì', 'hundred million (10⁸)', 'trăm triệu (10⁸)'], ['两', 'liǎng', 'two, before 百 千 万 亿 or a measure word', 'hai, trước 百 千 万 亿 hoặc lượng từ'],
  ].map(([c, py, en, vi]) => ({ c, py, en, vi }));
  App.numChars = () => CHARS;
  App.f3Say = (hz) => say(hz);
  App.f3Calc = (v) => { const out = document.getElementById('nl-out'); if (out) out.innerHTML = calcHtml(v); if (App._f3setCalc) App._f3setCalc(v); };
  App.f3Pre = (n) => { const el = document.getElementById('nl-in'); if (el) el.value = String(n); App.f3Calc(String(n)); say(N.read(n).hz); };
})();
