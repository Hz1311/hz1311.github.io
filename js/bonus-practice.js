// Practice activities for the Xiaoyu's Bonus Content words (flashcards, match, listen, meaning, pinyin, true/false, fill-in, order).
// Built from App.bonusNotesData (bonus-notes.js). Content comes from the bonus video narration; see bonus-notes.js.
(function () {
  'use strict';
  const App = window.App;
  if (!App || !App.bonusNotesData) return;
  const NOTES = App.bonusNotesData;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ------------------------------------------------------------------ lesson-specific content (from the video narration)
  const TF = (s, a, why) => ({ s, a, why });
  const CL = (s, opts, a, en) => ({ s, opts, a, en });
  const EXTRA = {
    'hsk3c1-l1': {
      tf: [TF('Mandarin has 21 initials.', true, 'The video says there are 21 initials.'), TF('Mandarin has 5 basic tones.', false, 'There are 4 basic tones, plus the neutral tone.'),
           TF('In “hǎo”, the letter h is the final.', false, 'h is the initial; ao is the final.'), TF('The second syllable of 谢谢 is read in the neutral tone.', true, 'Both 你们 and 谢谢 end in a neutral-tone syllable.'),
           TF('Pinyin is also used to type Chinese characters.', true, 'It helps computers and phones input characters.')],
      cloze: [CL('汉语音节一般由声母、韵母和＿＿三部分组成。', ['声调', '轻声', '拼音'], 0, 'A syllable = initial + final + tone.'), CL('“谢谢”的第二个音节是＿＿。', ['第三声', '轻声', '第一声'], 1, 'The second syllable of 谢谢 is the neutral tone.')]
    },
    'hsk3c1-l2': {
      tf: [TF('The video reads 27 country names.', true, 'It names 27 countries one by one.'), TF('韩国 (Hánguó) means Japan.', false, '韩国 is South Korea; Japan is 日本.'), TF('老挝 (Lǎowō) is Laos.', true, 'Yes, 老挝 = Laos.'),
           TF('泰国 (Tàiguó) means Vietnam.', false, '泰国 is Thailand; Vietnam is 越南.'), TF('德国 (Déguó) is Germany.', true, 'Yes, 德国 = Germany.')],
      cloze: [CL('我是德国人。 (I’m from Germany.) → 我是＿＿人。', ['德国', '法国', '英国'], 0, '德国 = Germany.'), CL('她是泰国人。 (She’s from Thailand.) → 她是＿＿人。', ['越南', '泰国', '老挝'], 1, '泰国 = Thailand.'), CL('他是加拿大人。 (He’s from Canada.) → 他是＿＿人。', ['加拿大', '澳大利亚', '美国'], 0, '加拿大 = Canada.')]
    },
    'hsk3c1-l4': {
      tf: [TF('Asking about age in China is meant to pry into privacy.', false, 'The video says it is for better communication, not prying.'), TF('You ask a six-year-old: 你几岁了？', true, 'Use 几岁 for very young children.'),
           TF('You ask a 24-year-old adult: 你几岁了？', false, 'Use 多大 for young and middle-aged people.'), TF('贵庚 shows respect when asking an elder’s age.', true, '贵庚 expresses respect and courtesy.')],
      cloze: [CL('小朋友，你＿＿了？', ['几岁', '多大', '贵庚'], 0, 'For a young child.'), CL('你今年＿＿了？ — 24。', ['几岁', '多大', '贵庚'], 1, 'For a young adult.'), CL('王奶奶，您今年＿＿啊？', ['几岁', '多大', '贵庚'], 2, 'For an elder.')]
    },
    'hsk3c1-l5': {
      tf: [TF('The shape of jiaozi resembles the ancient currency 元宝.', true, 'Yes, like a 元宝.'), TF('Jiaozi can only have a meat filling.', false, 'Meat, vegetable or mixed fillings.'),
           TF('Cold water is added two or three times when boiling jiaozi.', true, 'Add cold water and bring to the boil again 2–3 times.'), TF('Jiaozi are a typical food for family gatherings at the Spring Festival.', true, 'They are an essential food when the family gets together.'),
           TF('Vinegar is a common dipping sauce for jiaozi.', true, 'Vinegar, mashed garlic, chili oil and soy sauce.')],
      cloze: [CL('饺子的形状像古代的＿＿。', ['元宝', '茶杯', '书'], 0, 'Like the ancient currency 元宝.'), CL('常见的蘸料有醋、蒜泥、辣椒油和＿＿。', ['酱油', '牛奶', '茶'], 0, 'Soy sauce is the fourth one named.'), CL('饺子象征团圆、幸福和＿＿。', ['好运', '下雨', '生病'], 0, 'Reunion, happiness and good luck.')],
      order: { title: 'Put the steps of making jiaozi in order', items: ['Make the dough and the filling 和面、准备馅', 'Roll out a round wrapper 擀皮', 'Put the filling in the wrapper 放馅', 'Pinch it into a crescent shape 捏成弯月形', 'Boil water and add the jiaozi 水开下饺子', 'Add cold water 2–3 times until cooked 加凉水煮熟', 'Serve with a dipping sauce 蘸料吃'] }
    },
    'hsk3c1-l7': {
      tf: [TF('The Great Dictionary of Chinese Characters collects over 60,000 characters.', true, 'Over 60,000.'), TF('1,000 common characters cover 99% of written material.', false, '1,000 cover 92%; 3,000 cover 99%.'),
           TF('Chinese characters began as pictures.', true, 'Pictures became simpler line symbols.'), TF('The stroke is the smallest structural unit of a character.', true, 'Strokes make components; components make characters.'),
           TF('You must memorise stroke order hard from the very first day.', false, 'At first imitate; it becomes a habit with practice.')],
      cloze: [CL('汉字最小的结构单位是＿＿。', ['笔画', '部件', '拼音'], 0, 'The stroke.'), CL('汉字书写的顺序叫＿＿。', ['笔顺', '笔画', '部件'], 0, 'Stroke order.'), CL('用手机写汉字可以用＿＿。', ['拼音输入法', '笔顺', '横'], 0, 'Pinyin input method.')],
      order: { title: 'Order from the smallest to the largest unit', items: ['笔画 stroke', '部件 component', '汉字 character'] }
    },
    'hsk3c1-l10': {
      tf: [TF('1 元 = 10 角.', true, '1 元 equals 10 角.'), TF('角 is colloquially called 块.', false, '角 is colloquially 毛; 元 is colloquially 块.'), TF('1 角 = 10 分.', true, 'Yes.'),
           TF('RMB coins include a 5 jiao coin.', true, 'Coins: 1 yuan, 5 jiao, 1 jiao.'), TF('There is a 200-yuan note in the list.', false, 'Notes: 100, 50, 20, 10, 5, 1 yuan.')],
      cloze: [CL('一元等于十＿＿。', ['角', '分', '块'], 0, '1 元 = 10 角.'), CL('口语里，“元”也叫＿＿。', ['块', '毛', '分'], 0, '元 = 块 in speech.'), CL('口语里，“角”也叫＿＿。', ['块', '毛', '元'], 1, '角 = 毛 in speech.')],
      order: { title: 'Order the RMB units from the smallest to the largest', items: ['分 fēn', '角 / 毛 jiǎo / máo', '元 / 块 yuán / kuài'] }
    },
    'hsk3c1-l13': {
      tf: [TF('China is the homeland of tea.', true, 'Yes.'), TF('When serving a guest, you fill the cup to the brim.', false, 'Pour it seven-tenths full.'), TF('You offer tea to a guest with both hands.', true, 'To show respect.'),
           TF('Chinese tea falls into six main categories.', true, 'Red, green, white, yellow, oolong and dark.'), TF('Chinese tea-making skills are listed by UNESCO as intangible cultural heritage.', true, 'Yes.')],
      cloze: [CL('倒茶要倒＿＿满。', ['七分', '十分', '三分'], 0, 'Seven-tenths full.'), CL('中国茶有红茶、绿茶、白茶、黄茶、青茶和＿＿。', ['黑茶', '牛奶', '水果'], 0, 'Dark tea 黑茶.'), CL('招待客人时要＿＿茶。', ['敬', '洗', '卖'], 0, '敬茶 = serve tea respectfully.')],
      order: { title: 'Put the steps of serving tea politely in order', items: ['Pour the tea only seven-tenths full 倒七分满', 'Hold the cup with both hands 双手托举', 'Offer it to the guest to show respect 敬给客人'] }
    },
    'hsk3c1-l15': {
      tf: [TF('Beijing is the capital of China.', true, 'Yes.'), TF('Beijing has a history of more than 3,000 years.', true, 'Yes.'), TF('The Forbidden City is the largest surviving ancient imperial palace complex.', true, 'Yes, 故宫.'),
           TF('Beijing has only one international airport.', false, 'Daxing and Capital airports.'), TF('Peking Opera is called the “quintessence of China”.', true, '京剧 is China’s 国粹.')],
      cloze: [CL('＿＿是世界上现存规模最大的古代皇家建筑群。', ['故宫', '鸟巢', '三里屯'], 0, 'The Forbidden City.'), CL('北京有两个机场：首都机场和＿＿。', ['大兴机场', '西安机场', '上海机场'], 0, 'Daxing Airport.'), CL('北京是中国的＿＿。', ['首都', '小学', '商店'], 0, 'The capital.')]
    }
  };

  // ------------------------------------------------------------------ helpers
  function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const opts4 = (ans, pool, r) => { const u = [...new Set(pool.filter(x => x && x !== ans))]; const o = shuffle([ans, ...shuffle(u, r).slice(0, 3)], r); return { opts: o, a: o.indexOf(ans) }; };
  const short = (t) => String(t.en).split(/[;(]/)[0].trim();
  // tone variants of a pinyin string: change the tone of the first marked vowel
  const TONES = { a: 'aāáǎà', e: 'eēéěè', i: 'iīíǐì', o: 'oōóǒò', u: 'uūúǔù', ü: 'üǖǘǚǜ' };
  function variants(py) {
    const chars = [...py]; let at = -1, base = '', tone = 0;
    chars.forEach((c, i) => { if (at >= 0) return; for (const b in TONES) { const k = TONES[b].indexOf(c); if (k > 0) { at = i; base = b; tone = k; } } });
    if (at < 0) return [];
    return [1, 2, 3, 4].filter(t => t !== tone).map(t => { const cc = chars.slice(); cc[at] = TONES[base][t]; return cc.join(''); });
  }

  const S = {};  // state per lesson
  const st = (lid) => (S[lid] = S[lid] || { tab: 'cards', card: { i: 0, flip: false, known: {} }, match: { round: 0, sel: null, done: {}, wrong: null }, pick: {}, order: { seq: [], bad: 0 } });
  const TABS = [['cards', 'Flashcards 闪卡'], ['match', 'Match 连线'], ['listen', 'Listen 听音'], ['mean', 'Meaning 词义'], ['pin', 'Pinyin 拼音'], ['tf', 'True/False 判断'], ['cloze', 'Fill-in 填空'], ['order', 'Order 排序']];

  // question sets (deterministic per lesson)
  function questions(lid, type) {
    const n = NOTES[lid], ex = EXTRA[lid] || {}, terms = n.terms, r = rng(lid + type);
    const hz = terms.map(t => t.zh), pys = terms.map(t => t.py), ens = terms.map(t => short(t));
    const pick = shuffle(terms, r).slice(0, Math.min(8, terms.length));
    if (type === 'listen') return pick.map((t, i) => { const o = opts4(t.zh, hz, r); return { audio: t.zh, prompt: 'Listen, then choose the word you hear.', ...o, why: `${t.zh} (${t.py}) = ${t.en}` }; });
    if (type === 'mean') return pick.map((t, i) => { if (i % 2 === 0) { const o = opts4(short(t), ens, r); return { prompt: `What does <b class="bp-zh">${esc(t.zh)}</b> (${esc(t.py)}) mean?`, ...o, why: `${t.zh} (${t.py}) = ${t.en}` }; }
      const o = opts4(t.zh, hz, r); return { prompt: `Which word means “${esc(short(t))}”?`, ...o, why: `${t.zh} (${t.py}) = ${t.en}` }; });
    if (type === 'pin') return pick.map(t => { const v = variants(t.py); const pool = v.length >= 3 ? v : v.concat(pys); const o = opts4(t.py, pool, r); return { prompt: `Choose the correct pinyin for <b class="bp-zh">${esc(t.zh)}</b>.`, ...o, why: `${t.zh} = ${t.py} (${t.en})` }; });
    if (type === 'tf') return (ex.tf || []).map(x => ({ prompt: esc(x.s), opts: ['True ✓', 'False ✗'], a: x.a ? 0 : 1, why: x.why }));
    if (type === 'cloze') return (ex.cloze || []).map(x => ({ prompt: `<span class="bp-zh">${esc(x.s)}</span>`, opts: x.opts, a: x.a, why: x.en }));
    return [];
  }

  function qBlock(lid, type) {
    const qs = questions(lid, type), s = st(lid), res = [];
    if (!qs.length) return '<div class="bp-empty">No activity of this type for this video.</div>';
    const html = qs.map((q, i) => {
      const k = `${type}:${i}`, p = s.pick[lid + k], done = p != null; res.push(done ? (p === q.a ? 'ok' : 'bad') : undefined);
      return `<div class="bp-q"><div class="bp-qt"><b>${i + 1}.</b> ${q.audio ? `<button class="bp-play" onclick="window.App.playAudio('${esc(q.audio)}')">🔊 Play</button> ` : ''}${q.prompt}</div>
        <div class="bp-opts">${q.opts.map((o, j) => `<button class="bp-opt ${done ? (j === q.a ? 'ok' : p === j ? 'bad' : '') : ''}" ${done ? 'disabled' : ''} onclick="window.App.bpPick('${lid}','${type}',${i},${j})">${esc(o)}</button>`).join('')}</div>
        ${done ? `<div class="bp-why">${p === q.a ? '✓ Correct. ' : '✗ Not quite. '}${esc(q.why)}</div>` : ''}</div>`;
    }).join('');
    const score = res.filter(x => x === 'ok').length, answered = res.filter(Boolean).length;
    const badge = App.doneTrack ? App.doneTrack(`bp-${type}`, res) : '';
    return `<div class="bp-bar">${badge}<span>${answered}/${qs.length} answered · score <b>${score}</b></span><button class="bp-reset" onclick="window.App.bpReset('${lid}','${type}')">↺ Reset 重做</button></div>${html}`;
  }

  function cardsBlock(lid) {
    const n = NOTES[lid], s = st(lid), c = s.card, t = n.terms[c.i % n.terms.length], known = Object.keys(c.known).length;
    return `<div class="bp-bar"><span>Card ${c.i + 1} / ${n.terms.length} · known <b>${known}</b></span><button class="bp-reset" onclick="window.App.bpReset('${lid}','cards')">↺ Reset 重做</button></div>
      <div class="bp-card ${c.flip ? 'flip' : ''}" onclick="window.App.bpFlip('${lid}')"><div class="bp-card-zh">${esc(t.zh)}</div>${c.flip ? `<div class="bp-card-py">${esc(t.py)}</div><div class="bp-card-en">${esc(t.en)}</div>` : '<div class="bp-card-hint">Tap to see pinyin and meaning · 点击翻面</div>'}</div>
      <div class="bp-card-btns"><button onclick="window.App.playAudio('${esc(t.zh)}')">🔊 Listen</button><button onclick="window.App.bpCard('${lid}',-1)">‹ Prev</button><button class="again" onclick="window.App.bpCard('${lid}',1,false)">Again ↻</button><button class="know" onclick="window.App.bpCard('${lid}',1,true)">I know it ✓</button></div>`;
  }

  function matchBlock(lid) {
    const n = NOTES[lid], s = st(lid), m = s.match, size = 6, start = m.round * size, group = n.terms.slice(start, start + size);
    if (!group.length) { m.round = 0; return matchBlock(lid); }
    const r = rng(lid + 'm' + m.round), right = shuffle(group.map((t, i) => i), r);
    const doneN = group.filter((t, i) => m.done[start + i]).length, all = doneN === group.length, rounds = Math.ceil(n.terms.length / size);
    return `<div class="bp-bar"><span>Round ${m.round + 1} / ${rounds} · matched <b>${doneN}</b> / ${group.length}</span><button class="bp-reset" onclick="window.App.bpReset('${lid}','match')">↺ Reset 重做</button></div>
      <div class="bp-match"><div class="bp-col">${group.map((t, i) => `<button class="bp-m ${m.done[start + i] ? 'ok' : m.sel === i ? 'sel' : ''}" ${m.done[start + i] ? 'disabled' : ''} onclick="window.App.bpMatchL('${lid}',${i})"><b>${esc(t.zh)}</b><small>${esc(t.py)}</small></button>`).join('')}</div>
      <div class="bp-col">${right.map(i => `<button class="bp-m ${m.done[start + i] ? 'ok' : m.wrong === i ? 'bad' : ''}" ${m.done[start + i] ? 'disabled' : ''} onclick="window.App.bpMatchR('${lid}',${i})">${esc(short(group[i]))}</button>`).join('')}</div></div>
      <div class="bp-hint">Click a Chinese word, then its English meaning.</div>
      ${all ? `<div class="bp-why">✓ Round complete! ${m.round + 1 < rounds ? `<button class="bp-next" onclick="window.App.bpNextRound('${lid}')">Next round ›</button>` : 'All words matched 🎉'}</div>` : ''}`;
  }

  function orderBlock(lid) {
    const ex = (EXTRA[lid] || {}).order; if (!ex) return '<div class="bp-empty">No ordering activity for this video.</div>';
    const s = st(lid), o = s.order, r = rng(lid + 'o'), idx = shuffle(ex.items.map((_, i) => i), r), done = o.seq.length === ex.items.length;
    if (done && App.doneTrack) App.doneTrack('bp-order', [o.bad === 0 ? 'ok' : 'bad']);
    return `<div class="bp-bar"><span>${esc(ex.title)}</span><button class="bp-reset" onclick="window.App.bpReset('${lid}','order')">↺ Reset 重做</button></div>
      <div class="bp-order-placed">${o.seq.map((i, k) => `<div class="bp-step ok"><b>${k + 1}</b> ${esc(ex.items[i])}</div>`).join('') || '<div class="bp-hint">Click the steps below in the correct order.</div>'}</div>
      <div class="bp-order-pool">${idx.filter(i => !o.seq.includes(i)).map(i => `<button class="bp-step" onclick="window.App.bpOrder('${lid}',${i})">${esc(ex.items[i])}</button>`).join('')}</div>
      ${o.bad ? `<div class="bp-hint">Wrong clicks: ${o.bad}</div>` : ''}${done ? `<div class="bp-why">✓ Done${o.bad ? '' : ' — perfect order!'}</div>` : ''}`;
  }

  function body(lid) {
    const t = st(lid).tab;
    if (t === 'cards') return cardsBlock(lid); if (t === 'match') return matchBlock(lid); if (t === 'order') return orderBlock(lid);
    return qBlock(lid, t);
  }
  function inner(lid) {
    const s = st(lid), ex = EXTRA[lid] || {};
    const tabs = TABS.filter(([k]) => k !== 'order' || ex.order).map(([k, l]) => `<button class="bp-tab ${s.tab === k ? 'on' : ''}" onclick="window.App.bpTab('${lid}','${k}')">${l}</button>`).join('');
    return `<div class="bp-tabs">${tabs}</div><div class="bp-body">${body(lid)}</div>`;
  }
  const redraw = (lid) => { const el = document.getElementById('bp-' + lid); if (el) el.innerHTML = inner(lid); };

  App.bpTab = (lid, t) => { st(lid).tab = t; redraw(lid); };
  App.bpPick = (lid, type, i, j) => { st(lid).pick[lid + `${type}:${i}`] = j; redraw(lid); };
  App.bpFlip = (lid) => { const c = st(lid).card; c.flip = !c.flip; redraw(lid); };
  App.bpCard = (lid, d, known) => { const c = st(lid).card, n = NOTES[lid].terms.length; if (known === true) c.known[c.i] = 1; if (known === false) delete c.known[c.i]; c.i = (c.i + d + n) % n; c.flip = false; redraw(lid); };
  App.bpMatchL = (lid, i) => { const m = st(lid).match; m.sel = i; m.wrong = null; redraw(lid); };
  App.bpMatchR = (lid, i) => { const m = st(lid).match; if (m.sel == null) return; if (m.sel === i) { m.done[m.round * 6 + i] = 1; m.sel = null; m.wrong = null; } else m.wrong = i; redraw(lid); };
  App.bpNextRound = (lid) => { const m = st(lid).match; m.round++; m.sel = null; m.wrong = null; redraw(lid); };
  App.bpOrder = (lid, i) => { const o = st(lid).order, ex = EXTRA[lid].order; if (i === o.seq.length) o.seq.push(i); else o.bad++; redraw(lid); };
  App.bpReset = (lid, type) => {
    const s = st(lid);
    if (type === 'cards') s.card = { i: 0, flip: false, known: {} };
    else if (type === 'match') s.match = { round: 0, sel: null, done: {}, wrong: null };
    else if (type === 'order') s.order = { seq: [], bad: 0 };
    else Object.keys(s.pick).filter(k => k.startsWith(lid + type + ':')).forEach(k => delete s.pick[k]);
    redraw(lid);
  };

  App.bonusPracticeHtml = function (lesson) {
    const lid = lesson && lesson.id; if (!NOTES[lid]) return '';
    return `<div class="bp-card-wrap" data-no-i18n><div class="bp-ribbon">Practice the Bonus words <em>练一练</em></div><div id="bp-${lid}">${inner(lid)}</div></div>`;
  };
  const base = App.renderBonusContent;
  App.renderBonusContent = function (lesson) { return (base ? base.call(this, lesson) : '') + this.bonusPracticeHtml(lesson); };
})();
