// Warm-Up 热身 of HSK 3.0 Course 1, lessons 4-15 (hsk-course-1.pdf, first page of each lesson):
// match each picture with its word (or time). The book prints no answer key; answers were matched to the pictures.
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const W = (zh, py) => ({ zh, py });
  // o = options A-F, a = answer letter for pictures 1..6
  const D = {
    4: { page: '018', o: [W('五', 'wǔ'), W('哥哥', 'gēge'), W('学生', 'xuésheng'), W('六十岁', 'liùshí suì'), W('妈妈', 'māma'), W('老师', 'lǎoshī')], a: 'DACFEB' },
    5: { page: '027', o: [W('2025年5月', 'èr líng èr wǔ nián wǔ yuè'), W('星期一', 'Xīngqīyī'), W('电脑', 'diànnǎo'), W('做饭', 'zuò fàn'), W('休息', 'xiūxi'), W('饺子', 'jiǎozi')], a: 'AEFCDB' },
    6: { page: '035', o: [W('手机', 'shǒujī'), W('晚饭', 'wǎnfàn'), W('超市', 'chāoshì'), W('牛奶', 'niúnǎi'), W('出租车', 'chūzūchē'), W('米饭', 'mǐfàn')], a: 'CADFEB' },
    7: { page: '045', time: true, o: [W('8:15', ''), W('15:20', ''), W('10:10', ''), W('13:45', ''), W('12:30', ''), W('18:00', '')], a: 'CEDBFA' },
    8: { page: '054', o: [W('小猫', 'xiǎo māo'), W('学校', 'xuéxiào'), W('书店', 'shūdiàn'), W('医生', 'yīshēng'), W('桌子', 'zhuōzi'), W('房间', 'fángjiān')], a: 'CFBADE' },
    9: { page: '061', o: [W('小狗', 'xiǎo gǒu'), W('电视', 'diànshì'), W('学习', 'xuéxí'), W('玩', 'wán'), W('椅子', 'yǐzi'), W('书', 'shū')], a: 'DCABFE' },
    10: { page: '070', o: [W('衣服', 'yīfu'), W('便宜', 'piányi'), W('苹果', 'píngguǒ'), W('穿', 'chuān'), W('杯子', 'bēizi'), W('商店', 'shāngdiàn')], a: 'CAEDFB' },
    11: { page: '078', o: [W('开车', 'kāichē'), W('睡觉', 'shuìjiào'), W('问', 'wèn'), W('饭店', 'fàndiàn'), W('找', 'zhǎo'), W('大学生', 'dàxuéshēng')], a: 'DFAECB' },
    12: { page: '086', o: [W('下雨', 'xià yǔ'), W('冷', 'lěng'), W('生病', 'shēngbìng'), W('看病', 'kànbìng'), W('雪', 'xuě'), W('水', 'shuǐ')], a: 'FDBECA' },
    13: { page: '095', o: [W('面包', 'miànbāo'), W('说', 'shuō'), W('给', 'gěi'), W('茶', 'chá'), W('一半', 'yíbàn'), W('请', 'qǐng')], a: 'CAFBDE' },
    14: { page: '103', o: [W('火车', 'huǒchē'), W('看见', 'kànjiàn'), W('汉字', 'Hànzì'), W('听', 'tīng'), W('小学生', 'xiǎoxuéshēng'), W('说话', 'shuōhuà')], a: 'BCDFEA' },
    15: { page: '112', o: [W('北京', 'Běijīng'), W('好玩儿', 'hǎowánr'), W('飞机', 'fēijī'), W('早饭', 'zǎofàn'), W('早', 'zǎo'), W('男朋友', 'nánpéngyou')], a: 'BADECF' },
  };
  const L = 'ABCDEF';
  const S = {};
  const num = (lid) => +String(lid).replace(/^hsk3c1-l/, '');
  const st = (lid) => (S[lid] = S[lid] || { pick: {}, checked: false });
  App.warmupData = D;
  const inner = (lid) => {
    const n = num(lid), d = D[n], s = st(lid);
    const cells = d.a.split('').map((ans, i) => {
      const p = s.pick[i], ok = s.checked && p === ans, bad = s.checked && p !== ans;
      return `<div class="wu-cell ${ok ? 'ok' : bad ? 'bad' : ''}"><div class="wu-img"><span class="wu-n">${i + 1}</span><img src="/assets/lessons/${lid}/warmup-${i + 1}.jpg" alt="Picture ${i + 1}" loading="lazy"></div>
        <div class="wu-pick">${L.split('').map((k) => `<button class="${p === k ? 'on' : ''}" onclick="window.App.wuPick('${lid}',${i},'${k}')">${k}</button>`).join('')}</div>
        ${s.checked ? `<div class="wu-res">${ok ? '✓' : `✗ → <b>${ans}</b> ${esc(d.o[L.indexOf(ans)].zh)}`}</div>` : ''}</div>`;
    }).join('');
    const results = d.a.split('').map((ans, i) => (s.checked ? (s.pick[i] === ans ? 'ok' : 'bad') : undefined));
    const badge = App.doneTrack ? App.doneTrack('warmup', results) : '';
    const score = s.checked ? `<span class="wu-score">Score: <b>${results.filter((r) => r === 'ok').length}</b> / 6</span>` : '';
    return `<div class="wu-words">${d.o.map((w, i) => `<button class="wu-word" ${d.time ? '' : `onclick="window.App.playAudio('${esc(w.zh)}')" title="Listen"`}><b>${L[i]}</b> ${esc(w.zh)}${w.py ? `<small>${esc(w.py)}</small>` : ''}</button>`).join('')}</div>
      <div class="wu-grid">${cells}</div>
      <div class="wu-bar">${badge}<button class="wu-check" onclick="window.App.wuCheck('${lid}')">✔ Check 检查</button><button class="wu-reset" onclick="window.App.wuReset('${lid}')">↺ Reset 重做</button>${score}</div>
      <div class="wu-note">The book prints no answer key; answers were matched to the pictures (Textbook p. ${d.page}).</div>`;
  };
  const redraw = (lid) => { const el = document.getElementById('wu-' + lid); if (el) el.innerHTML = inner(lid); };
  App.wuPick = (lid, i, k) => { const s = st(lid); s.pick[i] = k; s.checked = false; redraw(lid); };
  App.wuCheck = (lid) => { st(lid).checked = true; redraw(lid); };
  App.wuReset = (lid) => { S[lid] = { pick: {}, checked: false }; redraw(lid); };
  App.warmupHtml = function (lesson) {
    const lid = lesson && lesson.id, n = /^hsk3c1-l\d+$/.test(lid || '') ? num(lid) : 0;
    if (!D[n]) return '';
    const d = D[n];
    return `<div class="wu-card" data-no-i18n><div class="wu-ribbon">Warm-Up <em>热身</em></div>
      <div class="wu-instr"><b>${d.time ? '给下面的时间选择对应的图片。' : '给下面的词语选择对应的图片。'}</b> ${d.time ? 'Match the times with their corresponding pictures.' : 'Match the words with the pictures.'}</div>
      <div id="wu-${lid}">${inner(lid)}</div></div>`;
  };
  const base = App.lessonObjectivesHtml;
  App.lessonObjectivesHtml = function (lesson) { return (base ? base.call(this, lesson) : '') + this.warmupHtml(lesson); };
})();
