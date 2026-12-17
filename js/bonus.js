// Xiaoyu's Bonus Content 小语的彩蛋 — Pinyin mini-lesson (HSK 3.0 Course 1, Lesson 1).
// Intro screen (video + what you'll learn) → "Start Learning" → 3 steps: Initials, Finals, Tones.
// All letters/tables/tone facts come from lesson.pronunciation (Workbook, via the lesson JSON); nothing is invented.
// Adds methods onto window.App (loaded after app.js).
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;

  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const TONE_MARKS = ['ā', 'á', 'ǎ', 'à'];
  const TONE_INFO = [
    { zh: '第一声', en: 'High Level', pitch: '55', pts: [[5, 5], [5, 5]] },
    { zh: '第二声', en: 'Rising', pitch: '35', pts: [[3, 5]] },
    { zh: '第三声', en: 'Falling-Rising', pitch: '214', pts: [[2, 1, 4]] },
    { zh: '第四声', en: 'Falling', pitch: '51', pts: [[5, 1]] },
  ];
  // 5-level pitch chart points (x 0..1, level 1..5) per tone, as printed in the Workbook (p.003).
  const CONTOUR = [[[0, 5], [1, 5]], [[0, 3], [1, 5]], [[0, 2], [0.45, 1], [1, 4]], [[0, 5], [1, 1]]];
  const TONE_COLORS = ['#2563EB', '#E11D48', '#F59E0B', '#7C3AED'];

  App.bc = App.bc || { ini: 'b', fin: 'a', step: 0, ticks: {}, quiz: null, order: [], shuffled: null, done: false, recUrl: null };

  function pron(lesson) { return lesson && lesson.pronunciation; }
  function hasBonus(lesson) { const p = pron(lesson); return !!(p && (p.initials_table || []).length && (p.finals_table || []).length); }

  function contourSvg(i, w, h) {
    const pts = CONTOUR[i].map(([x, lv]) => `${(6 + x * (w - 12)).toFixed(1)},${(h - 4 - (lv - 1) / 4 * (h - 8)).toFixed(1)}`);
    const last = pts[pts.length - 1].split(',');
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" stroke="${TONE_COLORS[i]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="${pts.join(' ')}"/><circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="${TONE_COLORS[i]}" stroke="none"/></svg>`;
  }

  function stepper(step) {
    const items = [['Initials', '声母'], ['Finals', '韵母'], ['Tones', '声调']];
    return `<div class="bc-stepper">${items.map((it, i) => {
      const n = i + 1;
      const cls = n === step ? 'active' : n < step ? 'done' : '';
      return `<button class="bc-step ${cls}" onclick="window.App.bcGo(${n})"><b>${n < step ? '✓' : n}</b>${n < step ? `Step ${n} · ` : ''}${it[0]} ${it[1]}</button>`;
    }).join('<i class="bc-step-line"></i>')}</div>`;
  }

  function header(title, step) {
    return `<div class="bc-ribbon"><span>Xiaoyu's Bonus Content <em>小语的彩蛋</em></span><button type="button" class="bc-pill" onclick="window.App.bcWatchVideo()" title="Watch the video again">▶ Video 1-1</button></div>
      <div class="bc-title">Pinyin Basics <em>拼音基础</em></div>
      <div class="bc-sub">Step ${step} · ${title}</div>`;
  }

  function introHtml(lesson, videoSrc) {
    const p = pron(lesson);
    const ini = p.initials_table.flat().slice(0, 3).join(' ');
    const fin = ['a', 'o', 'e'].join(' ');
    return `
      <div class="bc-ribbon"><span>Xiaoyu's Bonus Content <em>小语的彩蛋</em></span><button type="button" class="bc-pill" onclick="window.App.bcWatchVideo()" title="Watch the video again">▶ Video 1-1</button></div>
      <div class="bc-intro">
        <div class="bc-video-col">
          <video id="bc-video" class="bc-video" controls preload="metadata" src="${videoSrc}"></video>
          <div class="bc-tip">
            <div class="bc-tip-title">💡 Study Tip <em>学习建议</em></div>
            <div class="bc-tip-text">Want to learn more about Pinyin? Start with initials, finals, and tones.<br><span class="bc-zh">想学好拼音，先掌握声母、韵母和声调。</span></div>
          </div>
        </div>
        <div class="bc-side">
          <div class="bc-box">
            <div class="bc-box-title">🎯 What You'll Learn <em>学习内容</em></div>
            <div class="bc-learn">
              <div><span class="bc-chip c1">${esc(ini)}</span><small>Initials<br>声母</small></div>
              <div><span class="bc-chip c2">${esc(fin)}</span><small>Finals<br>韵母</small></div>
              <div><span class="bc-chip c3">${TONE_MARKS.join(' ')}</span><small>Tones<br>声调</small></div>
            </div>
          </div>
          <div class="bc-box">
            <div class="bc-box-title">📖 Key Example <em>示例</em></div>
            <div class="bc-example"><b>你好</b> · nǐ hǎo · hello</div>
          </div>
          <button class="bc-start" onclick="window.App.bcGo(1)">▶ Start Learning <em>开始学习</em> ›</button>
          <button class="bc-open" onclick="window.App.bcOpenVideo()">🎬 Open Video <em>打开视频</em></button>
        </div>
      </div>`;
  }

  // Full syllable chart (initial -> every syllable it forms with the finals), as in the standard Pinyin table.
  const SYL = {
    b: 'ba bo bi bu bai bei bao bie ban ben bin bang beng bing bian biao',
    p: 'pa po pi pu pai pei pao pou pie pan pen pin pang peng ping pian piao',
    m: 'ma mo me mi mu mai mei mao mou miu mie man men min mang meng ming mian miao',
    f: 'fa fo fu fei fou fan fen fang feng',
    d: 'da de di du dai dei dui dao dou diu die dan den dun dang deng ding dong dia dian diao duan duo',
    t: 'ta te ti tu tai tui tao tou tie tan tun tang teng ting tong tian tiao tuan tuo',
    n: 'na ne ni nu nü nai nei nao nou niu nie nüe nan nen nin nang neng ning nong niang nian niao nuan nuo',
    l: 'la lo le li lu lü lai lei lao lou liu lie lüe lan lin lun lang leng ling long lia lian liang liao luan luo',
    g: 'ga ge gu gai gei gui gao gou gan gen gun gang geng gong gua guai guan guang guo',
    k: 'ka ke ku kai kei kui kao kou kan ken kun kang keng kong kua kuai kuan kuang kuo',
    h: 'ha he hu hai hei hui hao hou han hen hun hang heng hong hua huai huan huang huo',
    j: 'ji ju jiu jie jue jin jun jing jia jian jiang jiao jiong juan',
    q: 'qi qu qiu qie que qin qun qing qia qian qiang qiao qiong quan',
    x: 'xi xu xiu xie xue xin xun xing xia xian xiang xiao xiong xuan',
    zh: 'zha zhe zhi zhu zhai zhei zhui zhao zhou zhan zhen zhun zhang zheng zhong zhua zhuai zhuan zhuang zhuo',
    ch: 'cha che chi chu chai chui chao chou chan chen chun chang cheng chong chuai chuan chuang chuo',
    sh: 'sha she shi shu shai shei shui shao shou shan shen shun shang sheng shua shuai shuan shuang shuo',
    r: 're ri ru rui rao rou ran ren run rang reng rong rua ruan ruo',
    z: 'za ze zi zu zai zei zui zao zou zan zen zun zang zeng zong zuan zuo',
    c: 'ca ce ci cu cai cui cao cou can cen cun cang ceng cong cuan cuo',
    s: 'sa se si su sai sui sao sou san sen sun sang seng song suan suo',
    y: 'ya ye yi yu yao you yan yin yun yang ying yong yuan yue',
    w: 'wa wo wu wai wei wan wen wang weng',
  };
  // The sound of an initial is taught with a helper vowel (bo po mo fo de te ne le ge ke he ji qi xi zhi chi shi ri zi ci si yi wu).
  const HELPER = { b: 'bo', p: 'po', m: 'mo', f: 'fo', d: 'de', t: 'te', n: 'ne', l: 'le', g: 'ge', k: 'ke', h: 'he', j: 'ji', q: 'qi', x: 'xi', zh: 'zhi', ch: 'chi', sh: 'shi', r: 'ri', z: 'zi', c: 'ci', s: 'si', y: 'yi', w: 'wu' };
  const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' };
  function markTone(syl, t) {
    const v = [...syl];
    let k = v.findIndex(c => c === 'a');
    if (k < 0) k = v.findIndex(c => c === 'e');
    if (k < 0) k = v.findIndex(c => c === 'o');
    if (k < 0) { const iu = syl.indexOf('iu'), ui = syl.indexOf('ui'); k = iu >= 0 ? iu + 1 : ui >= 0 ? ui + 1 : -1; }
    if (k < 0) { for (let i = v.length - 1; i >= 0; i--) if (MARKS[v[i]]) { k = i; break; } }
    if (k < 0) return syl;
    v[k] = MARKS[v[k]][t - 1];
    return v.join('');
  }
  // One common hanzi per toneless syllable, so the TTS reads the syllable (raw pinyin letters would be read as English).
  const HZ = Object.fromEntries(`ba:八 bo:波 bi:逼 bu:不 bai:白 bei:杯 bao:包 bie:别 ban:班 ben:本 bin:宾 bang:帮 beng:崩 bing:冰 bian:边 biao:标
pa:怕 po:坡 pi:批 pu:铺 pai:拍 pei:配 pao:跑 pou:剖 pie:撇 pan:盘 pen:盆 pin:拼 pang:旁 peng:朋 ping:平 pian:片 piao:票
ma:妈 mo:摸 me:么 mi:米 mu:木 mai:买 mei:没 mao:猫 mou:谋 miu:谬 mie:灭 man:慢 men:门 min:民 mang:忙 meng:梦 ming:明 mian:面 miao:苗
fa:发 fo:佛 fu:夫 fei:飞 fou:否 fan:饭 fen:分 fang:方 feng:风
da:大 de:的 di:地 du:读 dai:带 dei:得 dui:对 dao:到 dou:豆 diu:丢 die:爹 dan:单 den:扽 dun:吨 dang:当 deng:灯 ding:定 dong:东 dia:嗲 dian:点 diao:掉 duan:短 duo:多
ta:他 te:特 ti:提 tu:土 tai:太 tui:推 tao:桃 tou:头 tie:铁 tan:谈 tun:吞 tang:汤 teng:疼 ting:听 tong:同 tian:天 tiao:条 tuan:团 tuo:拖
na:那 ne:呢 ni:你 nu:努 nü:女 nai:奶 nei:内 nao:脑 nou:耨 niu:牛 nie:捏 nüe:虐 nan:难 nen:嫩 nin:您 nang:囊 neng:能 ning:宁 nong:农 niang:娘 nian:年 niao:鸟 nuan:暖 nuo:挪
la:拉 lo:咯 le:了 li:里 lu:路 lü:绿 lai:来 lei:累 lao:老 lou:楼 liu:六 lie:列 lüe:略 lan:蓝 lin:林 lun:轮 lang:狼 leng:冷 ling:零 long:龙 lia:俩 lian:连 liang:两 liao:聊 luan:乱 luo:落
ga:嘎 ge:哥 gu:古 gai:该 gei:给 gui:贵 gao:高 gou:狗 gan:干 gen:跟 gun:滚 gang:刚 geng:更 gong:工 gua:瓜 guai:怪 guan:关 guang:光 guo:国
ka:卡 ke:可 ku:苦 kai:开 kei:剋 kui:亏 kao:考 kou:口 kan:看 ken:肯 kun:困 kang:康 keng:坑 kong:空 kua:夸 kuai:快 kuan:宽 kuang:狂 kuo:阔
ha:哈 he:喝 hu:湖 hai:海 hei:黑 hui:会 hao:好 hou:后 han:汉 hen:很 hun:婚 hang:航 heng:横 hong:红 hua:花 huai:坏 huan:欢 huang:黄 huo:火
ji:鸡 ju:句 jiu:九 jie:姐 jue:觉 jin:今 jun:军 jing:京 jia:家 jian:见 jiang:讲 jiao:叫 jiong:窘 juan:卷
qi:七 qu:去 qiu:秋 qie:切 que:却 qin:亲 qun:群 qing:请 qia:恰 qian:钱 qiang:墙 qiao:桥 qiong:穷 quan:全
xi:西 xu:需 xiu:休 xie:写 xue:学 xin:新 xun:寻 xing:星 xia:下 xian:先 xiang:想 xiao:小 xiong:熊 xuan:选
zha:炸 zhe:这 zhi:知 zhu:住 zhai:摘 zhei:这 zhui:追 zhao:找 zhou:周 zhan:站 zhen:真 zhun:准 zhang:张 zheng:正 zhong:中 zhua:抓 zhuai:拽 zhuan:转 zhuang:装 zhuo:桌
cha:茶 che:车 chi:吃 chu:出 chai:拆 chui:吹 chao:超 chou:抽 chan:产 chen:陈 chun:春 chang:长 cheng:成 chong:虫 chuai:揣 chuan:船 chuang:窗 chuo:戳
sha:沙 she:蛇 shi:十 shu:书 shai:晒 shei:谁 shui:水 shao:少 shou:手 shan:山 shen:身 shun:顺 shang:上 sheng:生 shua:刷 shuai:摔 shuan:拴 shuang:双 shuo:说
re:热 ri:日 ru:如 rui:瑞 rao:绕 rou:肉 ran:然 ren:人 run:润 rang:让 reng:扔 rong:容 rua:挼 ruan:软 ruo:弱
za:杂 ze:则 zi:子 zu:租 zai:在 zei:贼 zui:最 zao:早 zou:走 zan:咱 zen:怎 zun:尊 zang:脏 zeng:增 zong:总 zuan:钻 zuo:做
ca:擦 ce:册 ci:次 cu:粗 cai:菜 cui:脆 cao:草 cou:凑 can:参 cen:岑 cun:村 cang:藏 ceng:层 cong:从 cuan:窜 cuo:错
sa:撒 se:色 si:四 su:苏 sai:赛 sui:岁 sao:扫 sou:搜 san:三 sen:森 sun:孙 sang:桑 seng:僧 song:送 suan:算 suo:所
ya:呀 ye:也 yi:一 yu:鱼 yao:要 you:有 yan:眼 yin:音 yun:云 yang:羊 ying:英 yong:用 yuan:远 yue:月
wa:瓦 wo:我 wu:五 wai:外 wei:为 wan:万 wen:问 wang:王 weng:翁`.split(/\s+/).map(x => x.split(':')));
  function speakSyl(syl) {
    const hz = HZ[syl];
    if (hz) return App.playAudio(hz);
    const map = window.PINYIN_TONE_HANZI || {};
    for (let t = 1; t <= 4; t++) { const m = markTone(syl, t); if (map[m]) return App.playAudio(m); }
    App.playAudio(markTone(syl, 1));
  }

  // ---- Finals: every final of the chart, and every syllable it forms with the initials (derived from SYL) ----
  const FINALS = 'a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong ia ian iang iao iong ua uai uan uang uo üan'.split(' ');
  const INI_ORDER = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
  const NO_INITIAL = { a: 'a', o: 'o', e: 'e', ai: 'ai', ei: 'ei', ao: 'ao', ou: 'ou', an: 'an', en: 'en', ang: 'ang', eng: 'eng', er: 'er' };
  const Y_FINAL = { yi: 'i', ya: 'ia', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong', yu: 'ü', yue: 'üe', yuan: 'üan', yun: 'ün' };
  const W_FINAL = { wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang' };
  function finalOf(ini, syl) {
    if (ini === 'y') return Y_FINAL[syl] || '';
    if (ini === 'w') return W_FINAL[syl] || '';
    let rest = syl.slice(ini.length);
    if ('jqx'.includes(ini)) rest = rest.replace(/^u/, 'ü');       // ju qu xu = j/q/x + ü
    return rest;
  }
  const BY_FINAL = (() => {
    const m = {};
    FINALS.forEach(f => { m[f] = []; });
    INI_ORDER.forEach((ini) => (SYL[ini] || '').split(' ').filter(Boolean).forEach((syl) => {
      const f = finalOf(ini, syl);
      if (m[f]) m[f].push(syl);
    }));
    FINALS.forEach(f => { if (NO_INITIAL[f]) m[f].unshift(NO_INITIAL[f]); });
    return m;
  })();
  // Sound of a final = its stand-alone spelling (i→yi, u→wu, ü→yu, ui→wei, iu→you, in→yin, un→wen …).
  const FINAL_SOUND = { a: 'a', o: 'o', e: 'e', i: 'yi', u: 'wu', 'ü': 'yu', ai: 'ai', ei: 'ei', ui: 'wei', ao: 'ao', ou: 'ou', iu: 'you', ie: 'ye', 'üe': 'yue', er: 'er', an: 'an', en: 'en', in: 'yin', un: 'wen', 'ün': 'yun', ang: 'ang', eng: 'deng', ing: 'ying', ong: 'dong', ia: 'ya', ian: 'yan', iang: 'yang', iao: 'yao', iong: 'yong', ua: 'wa', uai: 'wai', uan: 'wan', uang: 'wang', uo: 'wo', 'üan': 'yuan' };
  Object.assign(HZ, { a: '啊', o: '哦', e: '鹅', ai: '爱', ei: '诶', ao: '奥', ou: '欧', an: '安', en: '恩', ang: '昂', er: '二' });

  function letterGrid(list, clickable) {
    if (clickable) {
      const kind = clickable === 'final' ? 'Final' : 'Initial';
      const cur = clickable === 'final' ? App.bc.fin : App.bc.ini;
      return `<div class="bc-grid">${list.map((l) => `<button class="bc-letter bc-tile-ini ${cur === l ? 'active' : ''}" onclick="window.App.bcPick${kind}('${esc(l)}')"><b>${esc(l)}</b><span>🔊</span></button>`).join('')}</div>`;
    }
    return `<div class="bc-grid">${list.map((l) => `<button class="bc-letter" onclick="window.App.bcSay('${esc(l)}')">${esc(l)}</button>`).join('')}</div>`;
  }

  function finalExamples(fin) {
    const list = BY_FINAL[fin] || [];
    const chips = list.map((sy) => `<button class="bc-chip-btn" onclick="window.App.bcSpeakSyl('${esc(sy)}')">${esc(sy)}</button>`).join('');
    return `<div class="bc-ini-ex">
      <div class="bc-sec">📖 Examples <em>示例</em> — initials + <b>${esc(fin)}</b> <span class="bc-count">${list.length} syllables</span></div>
      <div class="bc-chips">${chips || '<span class="bc-lr-hint">No syllables listed.</span>'}</div>
      <div class="bc-lr" style="margin-top:12px"><button class="bc-play" onclick="window.App.bcPlayFinal()">▶</button>
        <span class="bc-lr-hint">Listen &amp; Repeat 听一听，跟读 — plays every syllable with “${esc(fin)}”, then repeat.</span>
        <button class="bc-mic" id="bc-mic" onclick="window.App.bcRecord()" title="Record yourself">🎙</button></div>
    </div>`;
  }

  function initialExamples(ini) {
    const list = (SYL[ini] || '').split(' ').filter(Boolean);
    const chips = list.map((sy) => `<button class="bc-chip-btn" onclick="window.App.bcSpeakSyl('${esc(sy)}')">${esc(sy)}</button>`).join('');
    return `<div class="bc-ini-ex">
      <div class="bc-sec">📖 Examples <em>示例</em> — <b>${esc(ini)}</b> + finals <span class="bc-count">${list.length} syllables</span></div>
      <div class="bc-chips">${chips || '<span class="bc-lr-hint">No syllables listed.</span>'}</div>
      <div class="bc-lr" style="margin-top:12px"><button class="bc-play" onclick="window.App.bcPlayInitial()">▶</button>
        <span class="bc-lr-hint">Listen &amp; Repeat 听一听，跟读 — plays every syllable of “${esc(ini)}”, then repeat.</span>
        <button class="bc-mic" id="bc-mic" onclick="window.App.bcRecord()" title="Record yourself">🎙</button></div>
    </div>`;
  }

  function examplesBlock(lesson) {
    const ex = (pron(lesson).syllable_examples || []).filter(e => e.initial);
    const chips = ex.map((e) => `<button class="bc-chip-btn" title="${esc(e.hanzi)} · ${esc(e.meaning_vi)}" onclick="window.App.playAudio('${esc(e.hanzi)}')">${esc(e.syllable)}</button>`).join('');
    return `<div class="bc-examples">
      <div class="bc-ex-col"><div class="bc-sec">📖 Examples <em>示例</em></div><div class="bc-chips">${chips}</div></div>
      <div class="bc-ex-col"><div class="bc-sec">🎧 Listen &amp; Repeat <em>听一听，跟读</em></div>
        <div class="bc-lr"><button class="bc-play" onclick="window.App.bcPlayAll()">▶</button>
        <span class="bc-lr-hint">Tap ▶ to hear the examples, then repeat.</span>
        <button class="bc-mic" id="bc-mic" onclick="window.App.bcRecord()" title="Record yourself">🎙</button></div>
      </div></div>`;
  }

  function practiceBox(list, step) {
    const rows = list.map((l) => `<label class="bc-prow"><span>${esc(l)}</span><input type="checkbox" ${App.bc.ticks[step + ':' + l] ? 'checked' : ''} onchange="window.App.bcTick('${step}:${esc(l)}', this.checked)"></label>`).join('');
    return `<div class="bc-box"><div class="bc-box-title">🎯 Quick Practice <em>快速练习</em></div>
      <div class="bc-plist">${rows}</div>
      <button class="bc-check" onclick="window.App.bcCheck(${step})">✔ Check <em>检查</em></button></div>`;
  }

  function tipBox(en, zh) {
    return `<div class="bc-box"><div class="bc-box-title">💡 Tip <em>提示</em></div><div class="bc-tip-text">${en}<br><span class="bc-zh">${zh}</span></div></div>`;
  }

  function stepHtml(lesson, step) {
    const p = pron(lesson);
    let main = '', side = '', nextLabel = '', titleLbl = '';
    if (step === 1) {
      titleLbl = 'Initials <em>声母</em>';
      const ORDER = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
      const rank = (x) => { const i = ORDER.indexOf(x); return i < 0 ? 99 : i; };
      const all = (App.pinyinMatrix && App.pinyinMatrix.initials || []).map(i => i.symbol).sort((a, b) => rank(a) - rank(b));
      const list = all.length ? all : p.initials_table.flat();
      if (!all.length) App.bcLoadMatrix();
      main = `<div class="bc-h">Initials <em>声母</em></div>
        <p class="bc-p">Initials are the beginning consonant sounds of a syllable.<br><span class="bc-zh">声母是音节开头的辅音部分。</span></p>
        ${letterGrid(list, true)}${initialExamples(App.bc.ini)}`;
      nextLabel = 'Next: Finals <em>下一步：韵母</em> →';
    } else if (step === 2) {
      titleLbl = 'Finals <em>韵母</em>';
      const list = FINALS;
      main = `<div class="bc-h">Finals <em>韵母</em></div>
        <p class="bc-p">Finals are the vowel or ending sounds of a syllable.<br><span class="bc-zh">韵母是音节中的韵母部分。</span></p>
        ${letterGrid(list, 'final')}
        ${p.finals_combination_rules_vi ? `<div class="bc-rule"><b>From the Workbook (p. 002):</b> ${esc(p.finals_combination_rules_vi.replace(/^As stated in the Workbook \(p\. 002\):\s*/, ''))}</div>` : ''}
        ${finalExamples(App.bc.fin)}`;
      nextLabel = 'Next: Tones <em>下一步：声调</em> →';
    } else {
      titleLbl = 'Tones <em>声调</em>';
      const ba = (p.syllable_examples || []).filter(e => e.initial === 'b');
      const cards = [0, 1, 2, 3].map((i) => {
        const e = ba[i];
        return `<div class="bc-tone" style="--tc:${TONE_COLORS[i]}">
          <div class="bc-tone-mark">${TONE_MARKS[i]}</div>
          <div class="bc-tone-name">${TONE_INFO[i].zh}<br><small>(${TONE_INFO[i].en})</small></div>
          <div class="bc-tone-line">${contourSvg(i, 90, 40)}</div>
          ${e ? `<div class="bc-tone-ex"><b>${esc(e.syllable)}</b> ${esc(e.hanzi)}<br><small>(${esc(e.meaning_vi)})</small></div>
          <button class="bc-spk" onclick="window.App.playAudio('${esc(e.hanzi)}')">🔊</button>` : ''}
        </div>`;
      }).join('');
      const levels = [5, 4, 3, 2, 1].map(n => `<span>${n}</span>`).join('');
      const chart = `<div class="bc-chart"><div class="bc-levels">${levels}</div><svg viewBox="0 0 220 90" width="220" height="90" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        ${[0, 1, 2, 3, 4].map(k => `<line x1="0" x2="220" y1="${6 + k * 19.5}" y2="${6 + k * 19.5}" stroke="#E2E8F0" stroke-width="1"/>`).join('')}
        ${CONTOUR.map((c, i) => `<polyline stroke="${TONE_COLORS[i]}" points="${c.map(([x, lv]) => `${(i * 55 + 4 + x * 42).toFixed(1)},${(84 - (lv - 1) / 4 * 78).toFixed(1)}`).join(' ')}"/>`).join('')}
      </svg><div class="bc-chart-labels">${TONE_MARKS.map((m, i) => `<b style="color:${TONE_COLORS[i]}">${m}</b>`).join('')}</div></div>`;
      main = `<div class="bc-h">Tones <em>声调</em></div>
        <p class="bc-p">Chinese has 4 basic tones. The same syllable with different tones has different meanings.<br><span class="bc-zh">汉语有四个基本声调。同一个音节，声调不同，意思也不同。</span></p>
        <div class="bc-tones">${cards}</div>
        <div class="bc-examples"><div class="bc-ex-col"><div class="bc-sec">📈 Tone Contour <em>声调曲线</em></div>${chart}</div>
        <div class="bc-ex-col">${tipBox('The tone mark goes above the main vowel of the final.', '声调标在韵母的主要元音上。')}</div></div>`;
      side = toneQuiz(ba);
      nextLabel = 'Complete <em>完成</em> ✔';
    }
    return `${header(titleLbl, step)}${stepper(step)}
      <div class="bc-stepbody${side ? '' : ' bc-solo'}"><div class="bc-main">${main}</div>${side ? `<div class="bc-aside">${side}</div>` : ''}</div>
      <div class="bc-nav"><button class="bc-back" onclick="window.App.bcGo(${step - 1})">← Back <em>返回</em></button>
        <span class="bc-dots">${[1, 2, 3].map(n => `<i class="${n === step ? 'on' : ''}"></i>`).join('')}<b>${step} / 3</b></span>
        <button class="bc-next" onclick="window.App.bcGo(${step === 3 ? 4 : step + 1})">${nextLabel}</button></div>`;
  }

  function toneQuiz(ba) {
    const q = App.bc.quiz;
    if (!ba.length) return '';
    const opts = TONE_MARKS.map((m, i) => `<button class="bc-opt ${q && q.picked === i ? (q.picked === q.answer ? 'ok' : 'bad') : ''}" onclick="window.App.bcPick(${i})">${m}</button>`).join('');
    const order = App.bc.order;
    const shuf = App.bc.shuffled || [0, 1, 2, 3];
    const tiles = shuf.map((t) => `<button class="bc-tile ${order.includes(t) ? 'used' : ''}" onclick="window.App.bcArrange(${t})">${TONE_MARKS[t]}</button>`).join('');
    const slots = [0, 1, 2, 3].map(i => `<span class="bc-slot">${order[i] != null ? TONE_MARKS[order[i]] : i + 1}</span>`).join('');
    return `<div class="bc-box"><div class="bc-box-title">🎯 Quick Practice <em>快速练习</em></div>
      <div class="bc-qtext">Listen and choose the correct tone. <span class="bc-zh">听一听，选择正确的声调。</span></div>
      <div class="bc-qlisten"><button class="bc-play" onclick="window.App.bcQuizPlay()">🔊</button><b>${q ? 'ba ?' : 'Tap to listen'}</b></div>
      <div class="bc-opts">${opts}</div>
      <div class="bc-qfb">${q && q.picked != null ? (q.picked === q.answer ? '✅ Correct!' : `❌ It was ${TONE_MARKS[q.answer]} (tone ${q.answer + 1}). Try another one.`) : ''}</div>
      <div class="bc-qtext" style="margin-top:12px">Arrange the tones in order. <span class="bc-zh">按声调顺序排列。</span></div>
      <div class="bc-tiles">${tiles}</div><div class="bc-slots">${slots}</div>
      <div class="bc-qfb">${order.length === 4 ? (order.join('') === '0123' ? '✅ 1-2-3-4, well done!' : '❌ Not quite. Press Reset and try again.') : ''}</div>
      <button class="bc-check" onclick="window.App.bcResetArrange()">↺ Reset</button></div>`;
  }

  App.renderBonusContent = function (lesson) {
    if (!hasBonus(lesson)) return this.lessonBonusVideoHtml ? this.lessonBonusVideoHtml(lesson) : '';
    return `<div class="bc-card" id="bonus-content" data-no-i18n>${this.bcInner(lesson)}</div>`;
  };

  App.bcInner = function (lesson) {
    const s = this.bc.step;
    if (s >= 1 && s <= 3) return stepHtml(lesson, s);
    const course = ((lesson.id || '').match(/^(hsk3c[123])-l(\d+)$/i) || []);
    const videoSrc = course[1] ? `/video/${course[1].toLowerCase()}/bonus/${parseInt(course[2], 10)}` : '';
    return introHtml(lesson, videoSrc);
  };

  // The full initials chart lives in the app's Pinyin data; load it once, then redraw.
  App.bcLoadMatrix = async function () {
    if (this.pinyinMatrix || this._bcLoading) return;
    this._bcLoading = true;
    try {
      const r = await fetch('/api/pinyin/matrix');
      const j = await r.json();
      if (j.success && j.data) { this.pinyinMatrix = j.data; this.bcRender(); }
    } catch (e) { /* falls back to the 11 initials printed in the book */ }
    this._bcLoading = false;
  };

  App.bcRender = function () {
    const host = document.getElementById('bonus-content');
    if (host && this.activeLesson) host.innerHTML = this.bcInner(this.activeLesson);
  };

  App.bcGo = function (n) {
    if (n >= 4) { this.bc.step = 0; this.bc.done = true; this.bcRender(); this.showToast('🎉 Pinyin basics complete!'); }
    else { this.bc.step = Math.max(0, n); this.bcRender(); }
    const host = document.getElementById('bonus-content');
    if (host) host.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // The "Video 1-1" pill: from any step, return to the intro screen and play the video.
  App.bcWatchVideo = function () {
    if (this.bc.step !== 0) { this.bc.step = 0; this.bcRender(); }
    const v = document.getElementById('bc-video');
    if (!v) return;
    v.scrollIntoView({ behavior: 'smooth', block: 'center' });
    v.currentTime = 0;
    v.play().catch(() => {});
  };
  App.bcOpenVideo = function () {
    const v = document.getElementById('bc-video');
    if (!v) return;
    v.scrollIntoView({ behavior: 'smooth', block: 'center' });
    (v.requestFullscreen ? v.requestFullscreen() : Promise.resolve()).catch(() => {});
    v.play().catch(() => {});
  };
  App.bcPickInitial = function (ini) {
    this.bc.ini = ini;
    this.bcRender();
    speakSyl(HELPER[ini] || ini);
  };
  App.bcPickFinal = function (fin) {
    this.bc.fin = fin;
    this.bcRender();
    speakSyl(FINAL_SOUND[fin] || fin);
  };
  App.bcPlayFinal = function () {
    const list = BY_FINAL[this.bc.fin] || [];
    this._bcSeq = (this._bcSeq || 0) + 1;
    const id = this._bcSeq;
    list.forEach((sy, i) => setTimeout(() => { if (id === this._bcSeq) speakSyl(sy); }, i * 1300));
  };
  App.bcSpeakSyl = function (sy) { speakSyl(sy); };
  App.bcPlayInitial = function () {
    const list = (SYL[this.bc.ini] || '').split(' ').filter(Boolean);
    this._bcSeq = (this._bcSeq || 0) + 1;
    const id = this._bcSeq;
    list.forEach((sy, i) => setTimeout(() => { if (id === this._bcSeq) speakSyl(sy); }, i * 1300));
  };
  App.bcSay = function () { /* letters have no recorded audio in the book; tiles are for study only */ };
  App.bcTick = function (key, on) { this.bc.ticks[key] = !!on; };
  App.bcCheck = function (step) {
    const keys = Object.keys(this.bc.ticks).filter(k => k.startsWith(step + ':'));
    const n = keys.filter(k => this.bc.ticks[k]).length;
    this.showToast(n >= 3 ? `✅ ${n} sounds ticked — great practice!` : `Tick each sound once you can say it clearly (${n} ticked).`);
  };
  App.bcPlayAll = function () {
    const ex = ((this.activeLesson.pronunciation || {}).syllable_examples || []).filter(e => e.initial);
    ex.forEach((e, i) => setTimeout(() => this.playAudio(e.hanzi), i * 1400));
  };
  App.bcRecord = async function () {
    const btn = document.getElementById('bc-mic');
    if (this._bcRec && this._bcRec.state === 'recording') { this._bcRec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) return this.showToast('Recording is not supported in this browser');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (this.bc.recUrl) URL.revokeObjectURL(this.bc.recUrl);
        this.bc.recUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }));
        if (btn) btn.textContent = '🎙';
        new Audio(this.bc.recUrl).play().catch(() => {});
      };
      this._bcRec = rec; rec.start();
      if (btn) btn.textContent = '⏹';
    } catch (e) { this.showToast('Microphone access was blocked or unavailable'); }
  };
  App.bcQuizPlay = function () {
    const ba = ((this.activeLesson.pronunciation || {}).syllable_examples || []).filter(e => e.initial === 'b');
    if (ba.length < 4) return;
    const answer = Math.floor(Math.random() * 4);
    this.bc.quiz = { answer, picked: null };
    this.playAudio(ba[answer].hanzi);
    this.bcRender();
  };
  App.bcPick = function (i) {
    if (!this.bc.quiz) return this.showToast('Tap 🔊 first to listen');
    this.bc.quiz.picked = i;
    this.bcRender();
  };
  App.bcArrange = function (t) {
    if (!this.bc.shuffled) this.bc.shuffled = [2, 0, 3, 1];
    if (this.bc.order.includes(t) || this.bc.order.length >= 4) return;
    this.bc.order = [...this.bc.order, t];
    this.bcRender();
  };
  App.bcResetArrange = function () { this.bc.order = []; this.bc.quiz = null; this.bcRender(); };

  // fixed shuffle so the "arrange" tiles don't start in answer order
  App.bc.shuffled = App.bc.shuffled || [2, 0, 3, 1];

  // Speak a tone-marked syllable (e.g. "mǒ"): exact-tone hanzi from the app's map, else the toneless hanzi.
  const PLAIN = { 'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a', 'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e', 'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i', 'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o', 'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u', 'ǖ': 'ü', 'ǘ': 'ü', 'ǚ': 'ü', 'ǜ': 'ü' };
  // Hanzi whose reading is exactly the printed syllable (tone included) — used before any fallback.
  const EXACT = {
    'ā': '阿', 'á': '啊', 'ǎ': '啊', 'à': '啊', 'ē': '屙', 'é': '鹅', 'ě': '恶', 'è': '饿', 'ér': '儿', 'ěr': '耳', 'èr': '二',
    'dā': '搭', 'dá': '达', 'dǎ': '打', 'dà': '大', 'kē': '科', 'ké': '咳', 'kě': '可', 'kè': '课',
    'mō': '摸', 'mó': '磨', 'mǒ': '抹', 'mò': '末', 'fū': '夫', 'fú': '福', 'fǔ': '府', 'fù': '父',
    'dī': '低', 'dí': '敌', 'dǐ': '底', 'dì': '地', 'tāo': '涛', 'táo': '桃', 'tǎo': '讨', 'tào': '套',
    'lōu': '搂', 'lóu': '楼', 'lǒu': '篓', 'lòu': '漏', 'hān': '憨', 'hán': '寒', 'hǎn': '喊', 'hàn': '汉',
    'pāng': '乓', 'páng': '旁', 'pǎng': '耪', 'pàng': '胖', 'gēn': '跟', 'gén': '哏', 'gěn': '艮', 'gèn': '亘',
    'bā': '八', 'bá': '拔', 'bǎ': '把', 'bà': '爸', 'mā': '妈', 'má': '麻', 'mǎ': '马', 'mà': '骂',
  };
  App.sayToned = function (py) {
    const map = window.PINYIN_TONE_HANZI || {};
    const key = String(py || '').toLowerCase();
    if (EXACT[key]) return App.playAudio(EXACT[key]);
    if (map[key]) return App.playAudio(map[key]);
    const base = [...key].map(c => PLAIN[c] || c).join('');
    if (HZ[base]) return App.playAudio(HZ[base]);
    App.playAudio(key);
  };
})();
