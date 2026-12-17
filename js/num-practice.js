/* num-practice.js — Practice set + answer checking for Lesson 03 (Chinese Numbers).
 * Every question and answer key is computed with NumZh, so the keys cannot drift from the lesson text.
 *   A  Arabic numeral  -> type the pinyin        (typed)
 *   B  Chinese numeral -> type the pinyin        (typed)
 *   C  Arabic numeral  -> pick the Chinese       (multiple choice, plausible mistakes as distractors)
 *   D  Chinese numeral -> type the digits        (typed)
 * Works in the browser (window.NumPractice) and in Node (module.exports). */
(function (root) {
  'use strict';
  const N = typeof require === 'function' && typeof module !== 'undefined' ? require('./num-zh') : root.NumZh;

  const A_NUMS = [6, 14, 20, 37, 100, 105, 360, 1010];
  const B_NUMS = [8, 12, 19, 55, 101, 230, 4000, 5008];
  const C_NUMS = [105, 110, 2000, 10005, 120000, 5000000, 100000000, 3000000000000];
  const D_NUMS = [300, 10000, 120000, 1005, 30000000, 100000000, 250000000, 5000000000000];

  const answersOf = (n) => { const r = N.read(n); return r.alt ? [r.py, r.alt.py] : [r.py]; };
  const comma = (n) => n.toLocaleString('en-US');

  // ---- pinyin normalisation: numeric tones (shi2wu3) -> tone marks, then drop spaces/apostrophes, lower-case
  const VOW = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
  const plainV = (s) => s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030C]/g, '').normalize('NFC');
  function tonify(s, t) {
    const m = /([aeiouüv]+)([^aeiouüv]*)$/i.exec(plainV(s).replace(/v/g, 'ü')); if (!m) return s;
    const run = m[1].toLowerCase(); let k = run.indexOf('a'); if (k < 0) k = run.indexOf('e'); if (k < 0 && run.includes('ou')) k = run.indexOf('o'); if (k < 0) k = run.length - 1;
    const base = plainV(s).replace(/v/g, 'ü'); const at = base.length - m[2].length - run.length + k;
    return t === 5 ? base : base.slice(0, at) + VOW[run[k]][t - 1] + base.slice(at + 1);
  }
  const fromNumeric = (s) => String(s).replace(/([a-zü:v]+)([1-5])/gi, (_, w, t) => tonify(w.replace(/u:/g, 'ü'), +t));
  const normPy = (s) => fromNumeric(String(s || '')).normalize('NFC').toLowerCase().replace(/[\s'\u2019]/g, '');
  const normDigits = (s) => String(s || '').replace(/[^0-9]/g, '');

  // ---- distractors for part C: the mistakes learners really make
  function distractors(n, hz) {
    const out = [];
    const add = (s) => { if (s && s !== hz && !out.includes(s)) out.push(s); };
    const tryRead = (m) => (Number.isSafeInteger(m) && m >= 0 && m <= N.MAX ? N.read(m).hz : null);
    add(tryRead(n * 10));                                              // one place too many
    add(n % 10 === 0 ? tryRead(n / 10) : null);                        // one place too few
    add(hz.indexOf('零') >= 0 ? hz.replace(/零/g, '') : null);          // forgot 零
    add(hz.replace(/^一十/, '十').replace(/一十/, '十'));               // dropped 一 before 十
    add(hz.replace(/万/, '亿').replace(/^(.*)亿(.*)亿/, '$1万$2亿'));    // 万 / 亿 mixed up
    add(hz.replace(/百/, '千'));
    add(tryRead(n * 100));
    add(tryRead(n + 1)); add(tryRead(n + 10)); add(tryRead(n + 100));
    return out;
  }

  function build() {
    const A = A_NUMS.map((n) => { const r = N.read(n); return { kind: 'py', show: comma(n), hz: r.hz, py: r.py, answers: answersOf(n) }; });
    const B = B_NUMS.map((n) => { const r = N.read(n); return { kind: 'py', show: r.hz, hz: r.hz, py: r.py, answers: answersOf(n) }; });
    const C = C_NUMS.map((n, i) => {
      const hz = N.read(n).hz; const wrong = distractors(n, hz).slice(0, 3); const correct = (i * 3 + 1) % 4;
      const options = wrong.slice(); options.splice(correct, 0, hz);
      return { kind: 'mcq', show: comma(n), hz, py: N.read(n).py, options, correct };
    });
    const D = D_NUMS.map((n) => ({ kind: 'num', show: N.read(n).hz, hz: N.read(n).hz, py: N.read(n).py, answers: [String(n)] }));
    return { A, B, C, D };
  }

  // item.kind 'py' | 'num' (typed); 'mcq' is checked by the caller by index.
  function check(item, value) {
    if (item.kind === 'num') { const v = normDigits(value); return v !== '' && item.answers.some((a) => normDigits(a) === v); }
    const v = normPy(value);
    return v !== '' && item.answers.some((a) => normPy(a) === v);
  }

  const api = { build, check, normPy, fromNumeric, tonify };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NumPractice = api;
})(typeof window !== 'undefined' ? window : globalThis);
