/* hsk1-bank-extra.js — more original HSK 1 questions, appended to Hsk1Bank (hsk1-bank.js must load first).
 * Appending keeps the existing "bank:<mode>:<index>" keys valid. Everything here is deterministic (no Math.random at load),
 * because question keys are array indexes. Numbers / prices / times / dates are generated from small tables. */
(function (root) {
  'use strict';
  const B = root.Hsk1Bank; if (!B) return;

  /* ---------- Chinese number helpers (1–99) ---------- */
  const D = '零一二三四五六七八九', P = ['líng', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];
  const hz = (n) => (n < 10 ? D[n] : n === 10 ? '十' : n < 20 ? '十' + D[n - 10] : D[Math.floor(n / 10)] + '十' + (n % 10 ? D[n % 10] : ''));
  const py = (n) => (n < 10 ? P[n] : n === 10 ? 'shí' : n < 20 ? 'shí' + P[n - 10] : P[Math.floor(n / 10)] + 'shí' + (n % 10 ? P[n % 10] : ''));
  const clock = (h, m) => {
    const hh = h === 2 ? '两' : hz(h), hp = h === 2 ? 'liǎng' : py(h);
    if (m === 0) return { t: hh + '点', py: hp + ' diǎn' };
    if (m === 30) return { t: hh + '点半', py: hp + ' diǎn bàn' };
    return m < 10 ? { t: hh + '点零' + D[m] + '分', py: hp + ' diǎn líng ' + P[m] + ' fēn' } : { t: hh + '点' + hz(m) + '分', py: hp + ' diǎn ' + py(m) + ' fēn' };
  };
  const month = (m) => ({ t: hz(m) + '月', py: py(m) + ' yuè' });
  const date = (m, d) => ({ t: hz(m) + '月' + hz(d) + '号', py: py(m) + ' yuè ' + py(d) + ' hào' });

  /* correct answer goes to slot i%3 so it is not always first */
  const place = (right, wrong, i) => { const o = wrong.slice(); o.splice(i % 3, 0, right); return { opts: o, a: i % 3 }; };

  /* ---------- num: read numbers, prices, times, dates, weekdays ---------- */
  const swap = (n) => (n >= 10 && n % 10 && Math.floor(n / 10) !== n % 10 ? (n % 10) * 10 + Math.floor(n / 10) : 0);
  const near = (n) => [swap(n), n + 10, n - 10, n + 2, n - 2, n + 20].filter((x, i, a) => x >= 1 && x <= 99 && x !== n && a.indexOf(x) === i).slice(0, 2);
  const num = [];
  [7, 12, 18, 21, 29, 33, 41, 48, 52, 55, 59, 67, 72, 78, 84, 91, 96, 99, 14, 63].forEach((n, i) => {
    const w = near(n).map((x) => ({ t: hz(x), py: py(x) })); const p = place({ t: hz(n), py: py(n) }, w, i);
    num.push({ zh: String(n), py: '', opts: p.opts, a: p.a, e: `${n} = ${hz(n)} (${py(n)}).` });
  });
  [5, 9, 12, 16, 23, 38, 45, 56, 68, 79, 88, 99].forEach((n, i) => {
    const w = near(n).map((x) => ({ t: hz(x) + '块', py: py(x) + ' kuài' })); const p = place({ t: hz(n) + '块', py: py(n) + ' kuài' }, w, i + 1);
    num.push({ zh: `${n} 块 (¥${n})`, py: '', opts: p.opts, a: p.a, e: `¥${n} = ${hz(n)}块 (${py(n)} kuài).` });
  });
  [[3, 0], [7, 30], [9, 15], [2, 45], [6, 10], [11, 30], [8, 5], [12, 20], [4, 50], [10, 40]].forEach(([h, m], i) => {
    const w = [clock(h, m === 30 ? 0 : 30), clock(h % 12 + 1, m)]; const p = place(clock(h, m), w, i + 2);
    const sh = `${h}:${String(m).padStart(2, '0')}`;
    num.push({ zh: sh, py: '', opts: p.opts, a: p.a, e: `${sh} = ${clock(h, m).t} (${clock(h, m).py}).` });
  });
  [[1, 1], [2, 14], [3, 8], [4, 23], [5, 20], [6, 1], [7, 7], [10, 1], [11, 11], [12, 31]].forEach(([m, d], i) => {
    const w = [date(m, d < 28 ? d + 1 : d - 1), date(m % 12 + 1, d)]; const p = place(date(m, d), w, i);
    num.push({ zh: `${m}月${d}号`, py: '', opts: p.opts, a: p.a, e: `${m}月${d}号 = ${date(m, d).t} (${date(m, d).py}).` });
  });
  [['Thứ Ba / Tuesday', '星期二', 'xīngqī èr', 'Tuesday'], ['Thứ Năm / Thursday', '星期四', 'xīngqī sì', 'Thursday'], ['Thứ Sáu / Friday', '星期五', 'xīngqī wǔ', 'Friday'], ['Chủ nhật / Sunday', '星期天', 'xīngqī tiān', 'Sunday']].forEach(([zh, t, p, en], i) => {
    const pool = [['星期一', 'xīngqī yī'], ['星期三', 'xīngqī sān'], ['星期六', 'xīngqī liù'], ['星期二', 'xīngqī èr'], ['星期四', 'xīngqī sì']].filter((x) => x[0] !== t).slice(i % 2, (i % 2) + 2);
    const r = place({ t, py: p }, pool.map((x) => ({ t: x[0], py: x[1] })), i + 1);
    num.push({ zh, py: '', opts: r.opts, a: r.a, e: `${en} = ${t}.` });
  });

  /* ---------- hand-written items ---------- */
  const o = (a) => a.map((x) => ({ t: x[0], py: x[1] }));
  const mk = (list, shape) => list.map((x, i) => { const r = place(x.right, x.wrong, i); return shape(x, r); });

  const fill = mk([
    { zh: '我有两（　　）狗。', py: 'Wǒ yǒu liǎng (　) gǒu.', right: ['只', 'zhī'], wrong: [['本', 'běn'], ['杯', 'bēi']], e: '两只狗 — 只 (zhī) is the measure word for animals.' },
    { zh: '桌子上有三（　　）书。', py: 'Zhuōzi shang yǒu sān (　) shū.', right: ['本', 'běn'], wrong: [['只', 'zhī'], ['杯', 'bēi']], e: '三本书 — 本 (běn) is the measure word for books.' },
    { zh: '今天天气很好，我们（　　）公园吧。', py: 'Jīntiān tiānqì hěn hǎo, wǒmen (　) gōngyuán ba.', right: ['去', 'qù'], wrong: [['吃', 'chī'], ['喝', 'hē']], e: '去公园 — go to the park.' },
    { zh: '你（　　）什么名字？', py: 'Nǐ (　) shénme míngzi?', right: ['叫', 'jiào'], wrong: [['是', 'shì'], ['有', 'yǒu']], e: '你叫什么名字？ — What is your name?' },
    { zh: '他在商店（　　）东西。', py: 'Tā zài shāngdiàn (　) dōngxi.', right: ['买', 'mǎi'], wrong: [['坐', 'zuò'], ['说', 'shuō']], e: '买东西 — to buy things.' },
    { zh: '我（　　）中国人，不是美国人。', py: 'Wǒ (　) Zhōngguó rén, bú shì Měiguó rén.', right: ['是', 'shì'], wrong: [['有', 'yǒu'], ['在', 'zài']], e: '我是中国人 — 是 (shì) links two nouns.' },
    { zh: '现在几（　　）了？', py: 'Xiànzài jǐ (　) le?', right: ['点', 'diǎn'], wrong: [['个', 'ge'], ['号', 'hào']], e: '几点 — asking the time.' },
    { zh: '这个杯子（　　）钱？', py: 'Zhège bēizi (　) qián?', right: ['多少', 'duōshao'], wrong: [['什么', 'shénme'], ['谁', 'shéi']], e: '多少钱 — how much money.' },
    { zh: '我（　　）说汉语，不会说英语。', py: 'Wǒ (　) shuō Hànyǔ, bú huì shuō Yīngyǔ.', right: ['会', 'huì'], wrong: [['在', 'zài'], ['有', 'yǒu']], e: '会说 — can speak (a skill).' },
    { zh: '他家（　　）北京。', py: 'Tā jiā (　) Běijīng.', right: ['在', 'zài'], wrong: [['有', 'yǒu'], ['去', 'qù']], e: '他家在北京 — 在 (zài) shows where something is.' },
    { zh: '我喜欢（　　）电影。', py: 'Wǒ xǐhuan (　) diànyǐng.', right: ['看', 'kàn'], wrong: [['吃', 'chī'], ['喝', 'hē']], e: '看电影 — watch a film.' },
    { zh: '谢谢你！——不（　　）气。', py: 'Xièxie nǐ! — Bú (　) qì.', right: ['客', 'kè'], wrong: [['对', 'duì'], ['会', 'huì']], e: '不客气 — you are welcome.' },
  ], (x, r) => ({ zh: x.zh, py: x.py, opts: o(r.opts.map((q) => (Array.isArray(q) ? q : [q[0], q[1]]))), a: r.a, e: x.e }));

  const qa = mk([
    { zh: '你几岁了？', py: 'Nǐ jǐ suì le?', right: ['我六岁了。', 'Wǒ liù suì le.'], wrong: [['我在北京。', 'Wǒ zài Běijīng.'], ['很贵。', 'Hěn guì.']] },
    { zh: '现在几点？', py: 'Xiànzài jǐ diǎn?', right: ['现在三点。', 'Xiànzài sān diǎn.'], wrong: [['我很忙。', 'Wǒ hěn máng.'], ['是我的。', 'Shì wǒ de.']] },
    { zh: '你喜欢什么？', py: 'Nǐ xǐhuan shénme?', right: ['我喜欢苹果。', 'Wǒ xǐhuan píngguǒ.'], wrong: [['我在学校。', 'Wǒ zài xuéxiào.'], ['他是我朋友。', 'Tā shì wǒ péngyou.']] },
    { zh: '这是谁的书？', py: 'Zhè shì shéi de shū?', right: ['这是我的书。', 'Zhè shì wǒ de shū.'], wrong: [['我不想吃。', 'Wǒ bù xiǎng chī.'], ['明天下午。', 'Míngtiān xiàwǔ.']] },
    { zh: '你吃饭了吗？', py: 'Nǐ chī fàn le ma?', right: ['吃了。', 'Chī le.'], wrong: [['不客气。', 'Bú kèqi.'], ['在家里。', 'Zài jiālǐ.']] },
    { zh: '今天天气怎么样？', py: 'Jīntiān tiānqì zěnmeyàng?', right: ['今天很热。', 'Jīntiān hěn rè.'], wrong: [['我叫小明。', 'Wǒ jiào Xiǎo Míng.'], ['五块钱。', 'Wǔ kuài qián.']] },
    { zh: '你会说汉语吗？', py: 'Nǐ huì shuō Hànyǔ ma?', right: ['会，我会说一点儿。', 'Huì, wǒ huì shuō yìdiǎnr.'], wrong: [['不是，他是医生。', 'Bú shì, tā shì yīshēng.'], ['在桌子上。', 'Zài zhuōzi shang.']] },
    { zh: '你家有几口人？', py: 'Nǐ jiā yǒu jǐ kǒu rén?', right: ['我家有五口人。', 'Wǒ jiā yǒu wǔ kǒu rén.'], wrong: [['我家在北京。', 'Wǒ jiā zài Běijīng.'], ['我很喜欢。', 'Wǒ hěn xǐhuan.']] },
    { zh: '他在做什么？', py: 'Tā zài zuò shénme?', right: ['他在看电视。', 'Tā zài kàn diànshì.'], wrong: [['他是老师。', 'Tā shì lǎoshī.'], ['很好看。', 'Hěn hǎokàn.']] },
    { zh: '你怎么去学校？', py: 'Nǐ zěnme qù xuéxiào?', right: ['我坐车去。', 'Wǒ zuò chē qù.'], wrong: [['我是学生。', 'Wǒ shì xuésheng.'], ['我很高兴。', 'Wǒ hěn gāoxìng.']] },
    { zh: '你什么时候回家？', py: 'Nǐ shénme shíhou huí jiā?', right: ['下午五点。', 'Xiàwǔ wǔ diǎn.'], wrong: [['在学校。', 'Zài xuéxiào.'], ['五个人。', 'Wǔ ge rén.']] },
    { zh: '你想喝什么？', py: 'Nǐ xiǎng hē shénme?', right: ['我想喝茶。', 'Wǒ xiǎng hē chá.'], wrong: [['我想去北京。', 'Wǒ xiǎng qù Běijīng.'], ['我不会。', 'Wǒ bú huì.']] },
  ], (x, r) => ({ zh: x.zh, py: x.py, opts: o(r.opts.map((q) => (Array.isArray(q) ? q : [q.t, q.py]))), a: r.a, e: `${x.zh} → ${x.right[0]}` }));

  const listen = mk([
    { say: '你今天去哪儿？', right: ['我去商店。', 'wǒ qù shāngdiàn'], wrong: [['我是学生。', 'wǒ shì xuésheng'], ['很高兴。', 'hěn gāoxìng']] },
    { say: '你爸爸做什么工作？', right: ['他是医生。', 'tā shì yīshēng'], wrong: [['我五岁。', 'wǒ wǔ suì'], ['不太冷。', 'bú tài lěng']] },
    { say: '你喜欢吃什么？', right: ['我喜欢吃米饭。', 'wǒ xǐhuan chī mǐfàn'], wrong: [['谢谢你。', 'xièxie nǐ'], ['在饭店。', 'zài fàndiàn']] },
    { say: '请问，医院在哪儿？', right: ['在那儿。', 'zài nàr'], wrong: [['三点半。', 'sān diǎn bàn'], ['我是老师。', 'wǒ shì lǎoshī']] },
    { say: '明天星期几？', right: ['星期五。', 'xīngqī wǔ'], wrong: [['很好看。', 'hěn hǎokàn'], ['十块钱。', 'shí kuài qián']] },
    { say: '你看见我的手机了吗？', right: ['没有。', 'méiyǒu'], wrong: [['我叫小王。', 'wǒ jiào Xiǎo Wáng'], ['太贵了。', 'tài guì le']] },
    { say: '谢谢你！', right: ['不客气。', 'bú kèqi'], wrong: [['对不起。', 'duìbuqǐ'], ['我不会。', 'wǒ bú huì']] },
    { say: '你今年多大？', right: ['我二十岁。', 'wǒ èrshí suì'], wrong: [['在北京。', 'zài Běijīng'], ['我喜欢猫。', 'wǒ xǐhuan māo']] },
    { say: '这是什么？', right: ['这是苹果。', 'zhè shì píngguǒ'], wrong: [['我是老师。', 'wǒ shì lǎoshī'], ['不太好。', 'bú tài hǎo']] },
    { say: '你想吃什么水果？', right: ['我想吃苹果。', 'wǒ xiǎng chī píngguǒ'], wrong: [['我想去学校。', 'wǒ xiǎng qù xuéxiào'], ['我不是医生。', 'wǒ bú shì yīshēng']] },
    { say: '你的朋友是哪国人？', right: ['他是美国人。', 'tā shì Měiguó rén'], wrong: [['他很高。', 'tā hěn gāo'], ['在家里。', 'zài jiālǐ']] },
    { say: '你几点回家？', right: ['六点。', 'liù diǎn'], wrong: [['在家里。', 'zài jiālǐ'], ['我喜欢。', 'wǒ xǐhuan']] },
    // listen for numbers / times — the clip says the answer, pick what you heard
    { say: '这本书三十五块。', right: ['35 块', 'sānshíwǔ kuài'], wrong: [['53 块', 'wǔshísān kuài'], ['25 块', 'èrshíwǔ kuài']], num: 1 },
    { say: '现在是八点半。', right: ['8:30', 'bā diǎn bàn'], wrong: [['9:30', 'jiǔ diǎn bàn'], ['8:00', 'bā diǎn']], num: 1 },
    { say: '今天是十月一号。', right: ['10月1号', 'shí yuè yī hào'], wrong: [['11月1号', 'shíyī yuè yī hào'], ['10月11号', 'shí yuè shíyī hào']], num: 1 },
    { say: '我家有四口人。', right: ['4 口人', 'sì kǒu rén'], wrong: [['3 口人', 'sān kǒu rén'], ['5 口人', 'wǔ kǒu rén']], num: 1 },
  ], (x, r) => ({ say: x.say, opts: o(r.opts.map((q) => (Array.isArray(q) ? q : [q.t, q.py]))), a: r.a, e: `${x.say} → ${x.right[0]}` }));

  const gram = mk([
    { zh: '吗', right: ['你是学生吗？', ''], wrong: [['你吗是学生？', ''], ['你是吗学生？', '']], en: '吗 (ma) goes at the end of a yes/no question.', vi: '吗 đặt ở cuối câu hỏi có/không.' },
    { zh: '在', right: ['我在学校学习汉语。', ''], wrong: [['我学习汉语在学校。', ''], ['我在学习汉语学校。', '']], en: 'Place words (在 + place) come before the verb.', vi: 'Nơi chốn (在 + địa điểm) đứng trước động từ.' },
    { zh: '很 / 是', right: ['今天很冷。', ''], wrong: [['今天是冷。', ''], ['今天有冷。', '']], en: 'Adjectives take 很 (hěn), not 是.', vi: 'Tính từ đi với 很, không dùng 是.' },
    { zh: '没有', right: ['我没有哥哥。', ''], wrong: [['我不有哥哥。', ''], ['我没是哥哥。', '']], en: 'The negative of 有 is 没有, never 不有.', vi: 'Phủ định của 有 là 没有, không bao giờ là 不有.' },
    { zh: '的', right: ['这是我的书。', ''], wrong: [['这是的我书。', ''], ['这是我书的。', '']], en: 'Possessor + 的 + thing: 我的书.', vi: 'Người sở hữu + 的 + vật: 我的书.' },
    { zh: '想', right: ['我想喝茶。', ''], wrong: [['我喝想茶。', ''], ['我想茶喝。', '']], en: '想 (xiǎng, want to) comes right before the verb.', vi: '想 (muốn) đứng ngay trước động từ.' },
    { zh: '会', right: ['他会说汉语。', ''], wrong: [['他说会汉语。', ''], ['他会汉语说。', '']], en: '会 (huì, can) comes before the verb: 会 + verb + object.', vi: '会 (biết) đứng trước động từ: 会 + động từ + tân ngữ.' },
    { zh: '在 + verb', right: ['他在看书。', ''], wrong: [['他看在书。', ''], ['他在书看。', '']], en: '在 + verb shows an action in progress.', vi: '在 + động từ diễn tả hành động đang diễn ra.' },
    { zh: '哪儿', right: ['你去哪儿？', ''], wrong: [['你哪儿去？', ''], ['哪儿你去？', '']], en: 'Question words stay where the answer would be: 你去哪儿？', vi: 'Từ để hỏi đứng đúng vị trí của câu trả lời: 你去哪儿？' },
  ], (x, r) => ({ zh: x.zh, py: '', opts: o(r.opts.map((q) => (Array.isArray(q) ? q : [q.t, q.py]))), a: r.a, en: x.en, vi: x.vi, e: x.en }));

  const order = [
    ['我们都是学生。', 'Wǒmen dōu shì xuésheng.', ['我们', '都', '是', '学生'], 'We are all students.', 'Chúng tôi đều là học sinh.'],
    ['他今天不在家。', 'Tā jīntiān bú zài jiā.', ['他', '今天', '不', '在', '家'], 'He is not at home today.', 'Hôm nay anh ấy không ở nhà.'],
    ['我想买一本书。', 'Wǒ xiǎng mǎi yì běn shū.', ['我', '想', '买', '一', '本', '书'], 'I want to buy a book.', 'Tôi muốn mua một quyển sách.'],
    ['你家有几口人？', 'Nǐ jiā yǒu jǐ kǒu rén?', ['你', '家', '有', '几', '口', '人'], 'How many people are in your family?', 'Gia đình bạn có mấy người?'],
    ['明天天气怎么样？', 'Míngtiān tiānqì zěnmeyàng?', ['明天', '天气', '怎么样'], 'How will the weather be tomorrow?', 'Ngày mai thời tiết thế nào?'],
    ['她在商店买东西。', 'Tā zài shāngdiàn mǎi dōngxi.', ['她', '在', '商店', '买', '东西'], 'She is shopping at the store.', 'Cô ấy đang mua đồ ở cửa hàng.'],
    ['我的朋友会说汉语。', 'Wǒ de péngyou huì shuō Hànyǔ.', ['我', '的', '朋友', '会', '说', '汉语'], 'My friend can speak Chinese.', 'Bạn tôi biết nói tiếng Trung.'],
    ['现在几点了？', 'Xiànzài jǐ diǎn le?', ['现在', '几', '点', '了'], 'What time is it now?', 'Bây giờ mấy giờ rồi?'],
    ['这个杯子多少钱？', 'Zhège bēizi duōshao qián?', ['这个', '杯子', '多少', '钱'], 'How much is this cup?', 'Cái cốc này bao nhiêu tiền?'],
    ['我昨天没去学校。', 'Wǒ zuótiān méi qù xuéxiào.', ['我', '昨天', '没', '去', '学校'], 'I did not go to school yesterday.', 'Hôm qua tôi không đi học.'],
  ].map(([zh, p, parts, en, vi]) => ({ zh, py: p, parts, en, vi }));

  B.num.push(...num); B.fill.push(...fill); B.qa.push(...qa); B.listen.push(...listen); B.gram.push(...gram); B.order.push(...order);
})(typeof window !== 'undefined' ? window : globalThis);
