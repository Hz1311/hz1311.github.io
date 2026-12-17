/* num-zh.js — reads whole numbers in Mandarin (simplified characters + pinyin), 0 .. 9,007,199,254,740,991 (safe integers).
 * Pure functions, no DOM: used by Lesson 03 (Chinese Numbers) to build examples and answer keys, and by unit tests.
 * Works in the browser (window.NumZh) and in Node (module.exports).
 *
 * Rules implemented (standard Mandarin):
 *  - 10–19 start with 十 (not 一十), but 一十 appears inside bigger numbers: 110 = 一百一十.
 *  - A run of zeros inside a number is read as a single 零; trailing zeros are not read.
 *  - 2 before 百 千 万 亿 is read 两 (二 is accepted as an alternative, exposed as `alt`).
 *  - Numbers are grouped by 4 digits (万 = 10^4, 亿 = 10^8, 万亿 = 10^12), not by 3 as in Vietnamese/English.
 *  - Tone sandhi (一, 不) is NOT marked: pinyin shows the dictionary tone, like the rest of the course. */
(function (root) {
  'use strict';

  const DIGIT = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const PINYIN = {
    '零': 'líng', '一': 'yī', '二': 'èr', '两': 'liǎng', '三': 'sān', '四': 'sì', '五': 'wǔ', '六': 'liù', '七': 'qī', '八': 'bā', '九': 'jiǔ',
    '十': 'shí', '百': 'bǎi', '千': 'qiān', '万': 'wàn', '亿': 'yì',
  };
  const MAX = Number.MAX_SAFE_INTEGER; // 9,007,199,254,740,991 — far beyond 万亿 (10^12), the largest unit taught

  // 4-digit block (1..9999) -> characters. `leading` = nothing is read before it in the whole number.
  // `unitFollows` = a 万/亿 comes right after it, so a lone 2 is read 两.
  function block(v, leading, unitFollows) {
    const d = [Math.floor(v / 1000) % 10, Math.floor(v / 100) % 10, Math.floor(v / 10) % 10, v % 10];
    const unit = ['千', '百', '十', ''];
    let out = '';
    let zero = false;
    for (let i = 0; i < 4; i++) {
      const x = d[i];
      if (x === 0) { if (out) zero = true; continue; }
      if (zero) { out += '零'; zero = false; }
      if (i === 2 && x === 1 && !out && leading) { out += '十'; continue; }
      if (i === 3 && x === 2 && !out && unitFollows) { out += '两'; continue; }
      out += (x === 2 && i < 2 ? '两' : DIGIT[x]) + unit[i];
    }
    return out;
  }

  // 1..99,999,999 -> characters. `hasHigher` = a 亿 part was already read before it.
  function below1e8(n, hasHigher, unitFollows) {
    const wan = Math.floor(n / 10000);
    const ge = n % 10000;
    let out = '';
    if (wan > 0) {
      out += (hasHigher && wan < 1000 ? '零' : '') + block(wan, !hasHigher, true) + '万';
    }
    if (ge > 0) {
      const needZero = (out || hasHigher) && ge < 1000;
      out += (needZero ? '零' : '') + block(ge, !out && !hasHigher, unitFollows && !out && !hasHigher);
    }
    return out;
  }

  function toPinyin(hz) {
    let out = '';
    for (const c of hz) out += (c === '二' && out ? "'" : '') + PINYIN[c];
    return out;
  }

  function read(n) {
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > MAX) throw new RangeError('NumZh.read: integer 0..' + MAX + ' expected');
    let hz;
    if (n === 0) hz = '零';
    else {
      const yi = Math.floor(n / 100000000);
      const rest = n % 100000000;
      hz = '';
      if (yi > 0) hz += below1e8(yi, false, true) + '亿';
      if (rest > 0) hz += (yi > 0 ? below1e8(rest, true, false) : below1e8(rest, false, false));
    }
    const altHz = hz.indexOf('两') >= 0 ? hz.replace(/两/g, '二') : null;
    return { hz, py: toPinyin(hz), alt: altHz ? { hz: altHz, py: toPinyin(altHz) } : null };
  }

  const groups = (n, size, sep) => String(n).replace(new RegExp('\\B(?=(\\d{' + size + '})+$)', 'g'), sep);
  const zhGroups = (n) => groups(n, 4, ',');
  const westGroups = (n) => groups(n, 3, ',');

  // "10 nghìn", "1 triệu", "1 nghìn tỷ" — the same quantity said the Vietnamese way (for the 万/亿 comparison table).
  function unitsInWestern(n) {
    const U = [[1e12, 'nghìn tỷ'], [1e9, 'tỷ'], [1e6, 'triệu'], [1e3, 'nghìn']];
    for (const [v, name] of U) if (n >= v) return (n / v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + name;
    return String(n);
  }

  function unitsInEnglish(n) {
    const U = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
    for (const [v, name] of U) if (n >= v) return (n / v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + name;
    return String(n);
  }

  const api = { read, zhGroups, westGroups, unitsInWestern, unitsInEnglish, MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NumZh = api;
})(typeof window !== 'undefined' ? window : globalThis);
