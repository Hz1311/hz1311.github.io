// Extra practice sets for the Exercises tab: flashcards and character-recognition (look-alike characters, build the word,
// Chinese ↔ pinyin, find the word in a sentence). Plugs into exercises.js through App.extraExerciseSets.
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ---------------------------------------------------------------- look-alike characters (safe = fine inside multi-character words)
  const G = (chars, safe) => ({ chars: [...chars], safe: !!safe });
  const GROUPS = [
    G('大太天犬'), G('人入八'), G('日目自白田由'), G('土士'), G('己已'), G('午牛千'), G('未末来本木', 1), G('请清情晴青', 1), G('吗妈马骂码', 1),
    G('问间们闻门', 1), G('住注主往', 1), G('没设投', 1), G('同用月周', 1), G('做作坐座', 1), G('水小少'), G('他她它也'), G('哪那'), G('休体林', 1), G('候侯猴', 1),
    G('说脱悦税', 1), G('钱线浅', 1), G('先洗选', 1), G('药约要', 1), G('学字子', 1), G('听斤近', 1), G('看着者', 1), G('开关升', 1), G('左右在有'), G('字宇'), G('块快'),
    G('再冉'), G('时村材', 1), G('想相箱', 1), G('朋明服', 1), G('玩完园院', 1), G('校较交', 1), G('影景京', 1), G('医区匹', 1), G('鸡鸭鸟', 1), G('饭饮饺', 1), G('冷冰', 1), G('雨雪云', 1)
  ];
  const GROUP_OF = {};
  GROUPS.forEach((g) => g.chars.forEach((c) => { if (!GROUP_OF[c]) GROUP_OF[c] = g; }));
  // pairs that are both real words, so a swap could create a correct-looking distractor
  const REAL = new Set(['大气', '天学', '大天']);

  // ---------------------------------------------------------------- helpers
  function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const short = (w) => String(w.meaningEn || w.meaningVi || '').split(/[;；]/)[0].trim();
  const hasHan = (s) => /[一-鿿]/.test(s);
  const TONES = { a: 'aāáǎà', e: 'eēéěè', i: 'iīíǐì', o: 'oōóǒò', u: 'uūúǔù', ü: 'üǖǘǚǜ' };
  function toneVariants(py) {
    const chars = [...py]; let at = -1, base = '', tone = 0;
    chars.forEach((c, i) => { if (at >= 0) return; for (const b in TONES) { const k = TONES[b].indexOf(c); if (k > 0) { at = i; base = b; tone = k; } } });
    if (at < 0) return [];
    return [1, 2, 3, 4].filter(t => t !== tone).map((t) => { const cc = chars.slice(); cc[at] = TONES[base][t]; return cc.join(''); });
  }
  const options = (answer, pool, r, n) => {
    const uniq = [...new Set(pool.filter(x => x && x !== answer))];
    const o = shuffle([answer, ...shuffle(uniq, r).slice(0, (n || 4) - 1)], r);
    return { options: o, answer: o.indexOf(answer) };
  };

  // ---------------------------------------------------------------- the sets
  function lookAlike(words, id) {
    const r = rng(id + ':look'), qs = [], seen = new Set();
    shuffle(words, r).forEach((w) => {
      if (qs.length >= 10 || !w.pinyin) return;
      const chars = [...w.hanzi], multi = chars.length > 1;
      if (chars.some(c => !hasHan(c))) return;
      const idxs = chars.map((c, i) => i).filter(i => GROUP_OF[chars[i]] && (!multi || GROUP_OF[chars[i]].safe));
      if (!idxs.length) return;
      const vars = new Set();
      for (let t = 0; t < 12 && vars.size < 3; t++) {
        const i = idxs[Math.floor(r() * idxs.length)], g = GROUP_OF[chars[i]], alt = g.chars.filter(c => c !== chars[i]);
        const c2 = chars.slice(); c2[i] = alt[Math.floor(r() * alt.length)];
        const s = c2.join(''); if (s !== w.hanzi && !REAL.has(s) && !words.some(x => x.hanzi === s)) vars.add(s);
      }
      if (vars.size < 2 || seen.has(w.hanzi)) return;
      seen.add(w.hanzi);
      const o = options(w.hanzi, [...vars], r, 4);
      qs.push({ prompt: `Which one is written correctly?<br><span class="ex-py">${esc(w.pinyin)}</span> <span class="ex-en">${esc(short(w))}</span>`, speak: w.hanzi,
        explain: `${w.hanzi} (${w.pinyin}) = ${short(w)}. Look closely at the strokes: the other choices use a similar-looking character.`, ...o });
    });
    return qs.length >= 3 ? { key: 'look', title: 'Spot the right character (look-alikes)', zh: '辨字：找出正确的字', icon: '🔍', qs } : null;
  }
  function readPinyin(words, id) {
    const r = rng(id + ':readpy'), pys = words.map(w => w.pinyin).filter(Boolean);
    const qs = shuffle(words.filter(w => w.pinyin && hasHan(w.hanzi)), r).slice(0, 10).map((w) => {
      const v = toneVariants(w.pinyin);
      const o = options(w.pinyin, v.length >= 3 ? v : v.concat(pys), r, 4);
      return { prompt: `<span class="ex-hz">${esc(w.hanzi)}</span> <span class="ex-hint">Choose the correct pinyin (tones count!)</span>`, speak: w.hanzi, explain: `${w.hanzi} is read ${w.pinyin} (${short(w)}).`, ...o };
    });
    return qs.length >= 3 ? { key: 'readpy', title: 'Read the character → pinyin', zh: '看汉字选拼音', icon: '📖', qs } : null;
  }
  function pinyinToHanzi(words, id) {
    const r = rng(id + ':pyhz'), hz = words.map(w => w.hanzi);
    const qs = shuffle(words.filter(w => w.pinyin && hasHan(w.hanzi)), r).slice(0, 10).map((w) => ({ prompt: `<span class="ex-py">${esc(w.pinyin)}</span> <span class="ex-hint">Choose the Chinese word.</span>`, explain: `${w.pinyin} is ${w.hanzi} (${short(w)}).`, ...options(w.hanzi, hz, r, 4) }));
    return qs.length >= 3 ? { key: 'pyhz', title: 'Pinyin → Chinese characters', zh: '看拼音选汉字', icon: '✍️', qs } : null;
  }
  function inSentence(words, lesson, id) {
    const r = rng(id + ':sent'), qs = [], used = new Set();
    const lines = [];
    (lesson.conversationsList || []).forEach((c) => (c.lines || []).forEach((l) => { if (l.hanzi && l.pinyin) lines.push(l); }));
    shuffle(lines, r).forEach((l) => {
      if (qs.length >= 8) return;
      const inLine = words.filter(w => hasHan(w.hanzi) && l.hanzi.includes(w.hanzi) && w.hanzi.length >= 2 && !used.has(w.hanzi));
      if (!inLine.length) return;
      const w = inLine[Math.floor(r() * inLine.length)], others = words.filter(x => hasHan(x.hanzi) && !l.hanzi.includes(x.hanzi)).map(x => x.hanzi);
      if (others.length < 3) return;
      used.add(w.hanzi);
      qs.push({ prompt: `<span class="ex-hz">${esc(l.hanzi)}</span> <span class="ex-py">${esc(l.pinyin)}</span><br><span class="ex-hint">Which of these words is in the sentence?</span> <span class="ex-en">“${esc(short(w))}”</span>`, speak: l.hanzi, qtr: l.en || '',
        explain: `${w.hanzi} (${w.pinyin}) = ${short(w)} appears in this line.`, ...options(w.hanzi, others, r, 4) });
    });
    return qs.length >= 3 ? { key: 'insent', title: 'Find the word in the sentence', zh: '在句子中找词', icon: '🔎', qs } : null;
  }
  function buildWord(words, id) {
    const r = rng(id + ':build'), pool = [...new Set(words.flatMap(w => [...w.hanzi].filter(hasHan)))];
    const items = shuffle(words.filter(w => w.pinyin && hasHan(w.hanzi) && [...w.hanzi].length >= 2 && [...w.hanzi].length <= 4), r).slice(0, 8).map((w) => {
      const chars = [...w.hanzi], decoys = shuffle(pool.filter(c => !chars.includes(c)), r).slice(0, 2);
      return { h: w.hanzi, p: w.pinyin, m: short(w), tiles: shuffle([...chars, ...decoys], r) };
    });
    return items.length >= 3 ? { key: 'build', type: 'build', title: 'Build the word from characters', zh: '用汉字拼词', icon: '🧩', items, qs: items } : null;
  }
  function flash(words, id) {
    const cards = words.filter(w => w.hanzi && w.pinyin);
    return cards.length >= 4 ? { key: 'flash', type: 'flash', title: 'Flashcards — learn the words', zh: '闪卡：学习生词', icon: '🗂️', cards, qs: cards } : null;
  }

  App.extraExerciseSets = function (lesson) {
    const id = lesson.id || 'lesson';
    const words = (lesson.vocabList || []).filter(w => w.hanzi && w.pinyin && short(w));
    const mk = [flash(words, id), lookAlike(words, id), readPinyin(words, id), pinyinToHanzi(words, id), buildWord(words, id), inSentence(words, lesson, id)];
    return mk.filter(Boolean);
  };

  // ---------------------------------------------------------------- flashcard deck
  const ex = () => (App.exs = App.exs || { pick: {}, res: {} });
  const fcs = (set) => { const e = ex(); e.fc = e.fc || {}; return (e.fc[set.key] = e.fc[set.key] || { i: 0, flip: false, known: {}, only: false, front: 'zh' }); };
  const deck = (set, f) => set.cards.map((c, i) => i).filter(i => !f.only || !f.known[i]);
  App.exFlashBody = function (set) {
    const f = fcs(set), d = deck(set, f), k = set.key;
    const known = Object.keys(f.known).length;
    if (!d.length) return `<div class="wb-toolbar"><span class="done-badge">✅ All ${set.cards.length} cards known</span><button class="wb-reset" onclick="window.App.exFlashReset('${k}')">↺ Start again <em>重来</em></button></div>`;
    if (f.i >= d.length) f.i = 0;
    const c = set.cards[d[f.i]], front = f.front === 'zh';
    const face = front
      ? `<div class="fc-zh">${esc(c.hanzi)}</div>`
      : `<div class="fc-en">${esc(short(c))}</div>`;
    const back = `<div class="fc-py">${esc(c.pinyin)}</div>${front ? `<div class="fc-en">${esc(short(c))}</div>` : `<div class="fc-zh">${esc(c.hanzi)}</div>`}`;
    // The mascot "describes" the word: its pose matches the meaning, and it says the textbook example sentence once the card is flipped.
    const pose = window.Mascot && window.Mascot.forWord ? window.Mascot.forWord({ hanzi: c.hanzi, meaningEn: short(c) }) : 'learning';
    const say = f.flip
      ? (c.exampleZh ? `<b>${esc(c.exampleZh)}</b>${c.exampleEn ? `<small>${esc(c.exampleEn)}</small>` : ''}` : `<b>${esc(c.hanzi)}</b><small>${esc(short(c))}</small>`)
      : `<b>Can you guess it? 猜猜看</b>${c.pos ? `<small>${esc(c.pos)}</small>` : ''}`;
    const mascot = `<div class="fc-mascot"><div class="fc-bubble">${say}</div><img src="/assets/mascot/${pose}.png" alt=""></div>`;
    return `<div class="wb-toolbar"><span>Card <b>${f.i + 1}</b> / ${d.length} · known <b>${known}</b> / ${set.cards.length}</span>
      <button class="wb-reset" onclick="window.App.exFlashMode('${k}','front')">⇄ Front: ${front ? 'Chinese' : 'English'}</button>
      <button class="wb-reset" onclick="window.App.exFlashMode('${k}','only')">${f.only ? '☑' : '☐'} Only unknown</button>
      <button class="wb-reset" onclick="window.App.exFlashReset('${k}')">↺ Reset <em>重做</em></button></div>
      <div class="fc-card ${f.flip ? 'flip' : ''}" onclick="window.App.exFlashFlip('${k}')"><div class="fc-main">${face}${f.flip ? back : '<div class="fc-hint">Tap the card to flip · 点击翻面</div>'}</div>${mascot}</div>
      <div class="fc-btns"><button onclick="window.App.playAudio('${esc(c.hanzi)}')">🔊 Listen</button><button onclick="window.App.exFlashGo('${k}',-1)">‹ Prev</button>
        <button class="again" onclick="window.App.exFlashGo('${k}',1,false)">Again ↻</button><button class="know" onclick="window.App.exFlashGo('${k}',1,true)">I know it ✓</button></div>`;
  };
  const sk = (key) => (App._exSets || []).find(s => s.key === key);
  const redraw = (key) => App._exRedraw && App._exRedraw(key);
  App.exFlashFlip = (key) => { const s = sk(key), f = fcs(s); f.flip = !f.flip; redraw(key); };
  App.exFlashGo = (key, dir, known) => { const s = sk(key), f = fcs(s), d = deck(s, f); const cur = d[f.i];
    if (known === true) f.known[cur] = 1; if (known === false) delete f.known[cur];
    const nd = deck(s, f); f.i = nd.length ? ((known === true && f.only ? f.i : f.i + dir) + nd.length) % nd.length : 0; f.flip = false; redraw(key); };
  App.exFlashMode = (key, what) => { const s = sk(key), f = fcs(s); if (what === 'front') f.front = f.front === 'zh' ? 'en' : 'zh'; else { f.only = !f.only; f.i = 0; } f.flip = false; redraw(key); };
  App.exFlashReset = (key) => { const s = sk(key); ex().fc[key] = { i: 0, flip: false, known: {}, only: false, front: 'zh' }; redraw(key); };

  // ---------------------------------------------------------------- build the word
  const bs = (set) => { const e = ex(); e.b = e.b || {}; return (e.b[set.key] = e.b[set.key] || {}); };
  App.exBuildBody = function (set) {
    const st = bs(set), k = set.key;
    const results = set.items.map((it, i) => (st[i] && st[i].res) || undefined);
    const ok = results.filter(x => x === 'ok').length, answered = results.filter(Boolean).length;
    const badge = App.doneTrack ? App.doneTrack('ex-' + k, results) : '';
    const cards = set.items.map((it, i) => {
      const s = st[i] || (st[i] = { seq: [], res: null }), built = s.seq.map(t => it.tiles[t]).join('');
      return `<div class="ex-q-card ${s.res === 'ok' ? 'is-ok' : s.res === 'bad' ? 'is-bad' : ''}">
        <div class="ex-q-head"><span class="wb-qn ex-n">${i + 1}</span><button class="ex-spk-btn" onclick="window.App.playAudio('${esc(it.h)}')">🔊</button>
          <div class="ex-q-prompt"><span class="ex-py">${esc(it.p)}</span> <span class="ex-en">${esc(it.m)}</span></div></div>
        <div class="bw-built">${built ? esc(built) : '<span class="bw-ph">tap the characters in order</span>'}${s.res === 'bad' ? `<span class="wb-res bad"> ✗ <small>→ ${esc(it.h)}</small></span>` : s.res === 'ok' ? '<span class="wb-res ok"> ✓</span>' : ''}</div>
        <div class="bw-tiles">${it.tiles.map((t, ti) => `<button class="bw-tile" ${s.seq.includes(ti) || s.res ? 'disabled' : ''} onclick="window.App.exBuildTile('${k}',${i},${ti})">${esc(t)}</button>`).join('')}<button class="bw-undo" onclick="window.App.exBuildUndo('${k}',${i})">⌫</button></div></div>`;
    }).join('');
    return `<div class="wb-toolbar">${badge}<span>${answered}/${set.items.length} built · score <b>${ok}</b></span><button class="wb-reset" onclick="window.App.exBuildReset('${k}')">↺ Reset <em>重做</em></button></div><div class="ex-q-grid">${cards}</div>`;
  };
  App.exBuildTile = (key, i, t) => { const s = sk(key), st = bs(s), cur = st[i] || (st[i] = { seq: [], res: null }), it = s.items[i];
    if (cur.res || cur.seq.includes(t)) return; cur.seq.push(t);
    if (cur.seq.length === [...it.h].length) cur.res = cur.seq.map(x => it.tiles[x]).join('') === it.h ? 'ok' : 'bad';
    redraw(key); };
  App.exBuildUndo = (key, i) => { const s = sk(key), st = bs(s); if (st[i]) { st[i].seq.pop(); st[i].res = null; } redraw(key); };
  App.exBuildReset = (key) => { const s = sk(key); ex().b[key] = {}; redraw(key); };
})();
