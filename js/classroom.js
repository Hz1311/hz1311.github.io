// Classroom Activity 课堂活动 (lessons 3-15) and Learning Summary 学习小结 (after lessons 3, 6, 9, 12, 15) of HSK 3.0 Course 1.
// Content is taken from hsk-course-1.pdf. These are speaking / self-assessment pages, so the app gives you the task,
// Xiaoyu's example, a notepad and checklists (kept in this browser only).
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
  };
  const num = (lid) => { const m = /^hsk3c1-l(\d+)$/.exec(lid || ''); return m ? +m[1] : 0; };

  // ------------------------------------------------------------------ Classroom Activity
  const CA = {
    3: { kind: 'Group Work', zh: '多人活动', task: ['3~4人一组，互相介绍，然后请一组同学展示。', 'Work in groups of 3–4 to introduce yourselves and your group members. Then, one group will present to the class.'], ex: ['我叫白家月，我是法国人。陈天中是我同学，他是……。……'], page: '016' },
    4: { kind: 'Pair Work', zh: '双人活动', task: ['两人一组，互相询问个人和家庭情况（年龄、家庭人口等），可虚拟。', 'Work in pairs and ask each other about personal and family information (age, number of family members, etc.). Feel free to invent details.'], ex: ['A：你是哪国人？', 'B：我是中国人。', 'A：你家有几口人？', '……'], page: '026' },
    5: { kind: 'Group Game', zh: '小组游戏', task: ['一个人拿着词语卡片，询问其他人会不会做这件事，其他人抢答。抢答最少者成为下一轮的提问者。', 'A student holds word cards and asks others whether they can do the actions on the cards. The others race to answer, and the one who gives the fewest answers becomes the next questioner.'], ex: ['A：你们会做饭吗？', 'B：我会。', 'A：你们会做这个菜吗？', 'C：我不会做。', '……'], page: '034' },
    6: { kind: 'Fill in the Table', zh: '填写表格', task: ['两人一组，填写星期一、星期二和星期六早饭吃什么，填好后分享。', 'Work in pairs to choose what you would have for breakfast on Monday, Tuesday, and Saturday, and then share your answers.'],
      table: { type: 'choice', opts: [['A', '包子', 'bāozi'], ['B', '面条儿', 'miàntiáor'], ['C', '饺子', 'jiǎozi'], ['D', '米饭', 'mǐfàn']], cols: [['星期一', 'Xīngqīyī'], ['星期二', 'Xīngqī’èr'], ['星期六', 'Xīngqīliù']], example: { who: '小语', ans: ['C', 'A', 'B'] } }, page: '042' },
    7: { kind: 'Fill in the Table', zh: '填写表格', task: ['三人一组，每人根据自己的情况填写时间，填好后分享。', 'Work in groups of three. Each member fills in the time slots according to your own schedule, and then share your answers.'],
      table: { type: 'text', cols: [['午饭', 'wǔfàn, lunch'], ['休息', ''], ['下课', '']], rowLabel: '时间 (shíjiān, time)', example: { who: '小语', ans: ['12:00–13:00', '13:00–14:00', '16:00'] } }, page: '053' },
    8: { kind: 'Pair Work', zh: '双人活动', task: ['两人一组，使用以下词语对话。', 'Work in pairs and use the following words/phrases to create a dialogue.'], words: ['哪儿', '东西', '呢', '下', '小猫', '吃', '在'], ex: ['A：你的手机在哪儿？', 'B：我的手机在桌子上。你的手机呢？', 'A：我的手机在家里。', '……'], page: '060' },
    9: { kind: 'Role-Play', zh: '角色扮演', task: ['两人一组，一个人扮演白家月，另一个人扮演陈天中，仿照本课三篇课文的内容对话。', 'Work in pairs. One student plays Bai Jiayue, and the other plays Chen Tianzhong. Refer to the three texts in this lesson and create a dialogue.'], page: '068' },
    10: { kind: 'Role-Play', zh: '角色扮演', task: ['三人一组，一个人扮演售货员，两个人扮演顾客，仿照本课三篇课文的内容对话。', 'Work in groups of three. One student plays the shop assistant and the other two play the customers. Refer to the three texts in this lesson and create a dialogue.'], page: '077' },
    11: { kind: 'Pair Work', zh: '双人活动', task: ['两人一组，互相问答做不做某事。', 'Work in pairs and take turns asking and answering whether you are going to do something.'], ex: ['A：你去不去吃午饭？', 'B：我不去。', 'A：你在做什么？', 'B：我在学中文呢。你学不学？', '……'], page: '085' },
    12: { kind: 'Role-Play', zh: '角色扮演', task: ['两人一组，一个人扮演医生，另一个人扮演病人，病人来看病。', 'Work in pairs. One student plays the doctor, and the other plays the patient who sees the doctor.'], ex: ['病人：医生，我病了。', '医生：我看看。你觉得冷不冷？', '病人：有点儿冷。', '医生：好的，吃一点儿药吧。', '……'], page: '093' },
    13: { kind: 'Role-Play', zh: '角色扮演', task: ['三人一组，一个人扮演服务员，两个人扮演顾客，表演在咖啡馆点餐。', 'Work in groups of three. One student plays the waiter/waitress and the other two play the customers. Role-play ordering food/drinks in a café.'], ex: ['服务员：请坐！你们要喝什么？', '顾客1：我要一杯茶。', '顾客2：我要一杯牛奶。', '服务员：你们要吃什么？', '……'], page: '102' },
    14: { kind: 'Pair Work', zh: '双人活动', task: ['两人一组，说一说上星期六或星期日你都做了什么。', 'Work in pairs and talk about what you did last Saturday or Sunday.'], ex: ['我星期六上午上了中文课，中午吃了饭后休息了一下，下午去商店买了一些东西，晚上和朋友吃了晚饭。……'], page: '111' },
    15: { kind: 'Role-Play', zh: '角色扮演', task: ['三个人分别扮演李文、陈天中和白家月，李文邀请陈天中和白家月做客，一起做中国菜。', 'Three students play the roles of Li Wen, Chen Tianzhong, and Bai Jiayue respectively. Li Wen invites Chen Tianzhong and Bai Jiayue to his home and cook Chinese food together.'], ex: ['李文：天中、家月，你们星期六有时间吗？', '陈天中：我有时间。', '白家月：我也有时间。', '李文：太好了！你们都来我家吧，我们做中国菜吃，怎么样？', '……'], page: '119' },
  };

  // ------------------------------------------------------------------ Learning Summary
  const G = (zh, en) => ({ zh, en });
  const LSUM = {
    3: { range: [1, 3], page: '016-017', items: [
      G('汉语的基本语序，例如：我叫白家月。', 'The basic word order in Chinese, for example: 我叫白家月。'), G('招呼语，例如：你好！', 'Greetings, for example: 你好！'),
      G('致谢语，例如：谢谢！', 'Expressions of gratitude, for example: 谢谢！'), G('告别语，例如：再见！', 'Expressions of farewell, for example: 再见！'),
      G('致歉语，例如：对不起。', 'Expressions of apology, for example: 对不起。'), G('自我介绍、互相介绍，例如：我叫李文。', 'Self-introduction and mutual introduction, for example: 我叫李文。'),
      G('“是”字句，例如：我是学生。', 'The “是” sentence, for example: 我是学生。'), G('结构助词“的”，例如：我的中文老师', 'The structural particle “的”, for example: 我的中文老师'),
      G('用“吗”的是非问句，例如：你是学生吗？', 'The yes-no question with “吗”, for example: 你是学生吗？')] },
    6: { range: [4, 6], page: '043-044', items: [
      G('“有”字句（1），例如：她有十个学生。', 'The “有” sentence (1), for example: 她有十个学生。'), G('数字的表达，例如：二十二，九百九十九', 'The expression of numbers, for example: 二十二，九百九十九'),
      G('语气助词“呢”（1），例如：我是学生，你呢？', 'The modal particle “呢” (1), for example: 我是学生，你呢？'), G('名量词和名量结构，例如：一个，五口人', 'Nominal measure words and the [Num+M+(N)] structure, for example: 一个，五口人'),
      G('问年龄时，对不同年龄的人使用不同的询问方式。', 'When asking about age, use different ways depending on the age of the person.'), G('时间的表达（1），例如：2025年1月1日，星期三', 'The expression of time (1), for example: 2025年1月1日，星期三'),
      G('名词谓语句，例如：今天星期四。', 'Nominal-predicate sentences, for example: 今天星期四。'), G('能愿动词“会”，例如：我会做饭。', 'The modal verb “会”, for example: 我会做饭。'),
      G('能愿动词“想”，例如：我想去超市。', 'The modal verb “想”, for example: 我想去超市。'), G('连动句（1），例如：我去超市买东西。', 'Serial verb sentences (1), for example: 我去超市买东西。'),
      G('疑问代词“怎么”，例如：你怎么去超市？', 'The interrogative pronoun “怎么”, for example: 你怎么去超市？')] },
    9: { range: [7, 9], page: '068-069', items: [
      G('时间的表达（2），例如：上午十点', 'The expression of time (2), for example: 上午十点'), G('方位词，例如：在桌子上', 'Positional words, for example: 在桌子上'),
      G('语气助词“吧”（1），例如：我们上课吧。', 'The modal particle “吧” (1), for example: 我们上课吧。'), G('副词、时间词语作状语的位置，例如：我下午不去学校。', 'The position of adverbs and time expressions as adverbials, for example: 我下午不去学校。'),
      G('语气助词“呢”（2），例如：我下午还有课呢。', 'The modal particle “呢” (2), for example: 我下午还有课呢。'), G('介词“在”，例如：我在学校学习。', 'The preposition “在”, for example: 我在学校学习。'),
      G('能愿动词“能”，例如：我能去。', 'The modal verb “能”, for example: 我能去。'), G('存现句（1），例如：桌子上有/是一本书。', 'Existential sentences (1), for example: 桌子上有/是一本书。'),
      G('时间词语和处所词语同时作状语的顺序，例如：我们上午十点在书店见吧。', 'The sequence of time and location expressions when used as adverbials simultaneously, for example: 我们上午十点在书店见吧。'),
      G('表示序数的“第”，例如：第一，第一个，第一个学生', 'The “第” indicating ordinal numbers, for example: 第一，第一个，第一个学生')] },
    12: { range: [10, 12], page: '093-094', items: [
      G('询问商品价格，例如：苹果多少钱？', 'Ask about product prices, for example: 苹果多少钱？'), G('钱数的表达，例如：三块二，六块零两分', 'The expression of amount of money, for example: 三块二，六块零两分'),
      G('形容词谓语句，例如：这个苹果很好吃。', 'Adjectival-predicate sentences, for example: 这个苹果很好吃。'), G('疑问代词“怎么样”，例如：这件衣服怎么样？', 'The interrogative pronoun “怎么样”, for example: 这件衣服怎么样？'),
      G('正反问，例如：好不好？', 'Affirmative-negative questions, for example: 好不好？'), G('时间副词“在/正在”，例如：他在休息呢。', 'Temporal adverbs “在/正在”, for example: 他在休息呢。'),
      G('能愿动词“要”，例如：我要睡觉。', 'The modal verb “要”, for example: 我要睡觉。'), G('非主谓句，例如：下雨了。', 'Non-subject-predicate sentences, for example: 下雨了。'),
      G('语气助词“了（1）”，例如：我去上课了。', 'The modal particle “了 (1)”, for example: 我去上课了。'), G('“太……了”格式，例如：太冷了！', 'The “太……了” pattern, for example: 太冷了！'),
      G('描述天气情况，例如：今天下雨了。', 'Describe weather conditions, for example: 今天下雨了。'), G('简单描述病情，例如：我病了，觉得很冷。', 'Briefly describe the medical condition, for example: 我病了，觉得很冷。')] },
    15: { range: [13, 15], page: '120-121', items: [
      G('能愿动词“可以”，例如：我可以吃吗？', 'The modal verb “可以”, for example: 我可以吃吗？'), G('“动词+一下”结构，例如：看一下', 'The “Verb+一下” structure, for example: 看一下'),
      G('双宾语句（1），例如：给我一杯水。', 'Double-object sentences (1), for example: 给我一杯水。'), G('动态助词“了（2）”，例如：读了一本书', 'The aspect particle “了 (2)”, for example: 读了一本书'),
      G('离合词（1），例如：吃了饭，睡一觉', 'Separable words (1), for example: 吃了饭，睡一觉'), G('范围副词“都”，例如：我们都来了。', 'The scope adverb “都”, for example: 我们都来了。'),
      G('并列复句“……，还/也……”，例如：我喜欢看书，也喜欢看电影。', 'Coordinate compound sentence “……，还/也……”, for example: 我喜欢看书，也喜欢看电影。'),
      G('了解中国餐桌文化、待客礼仪。', 'Understand Chinese dining culture and hospitality etiquette.')] },
  };

  // ------------------------------------------------------------------ rendering: Classroom Activity
  const caKey = (lid) => 'ca:' + lid;
  const caState = (lid) => LS.get(caKey(lid), { cells: {}, notes: '' });
  function caHtml(lid) {
    const n = num(lid), d = CA[n]; if (!d) return '';
    const s = caState(lid), t = d.table;
    const ex = d.ex ? `<div class="ca-ex"><div class="ca-ex-h">Xiaoyu’s Example 小语的例子</div>${d.ex.map((l) => `<div>${esc(l)}</div>`).join('')}</div>` : '';
    const words = d.words ? `<div class="ca-words">${d.words.map((w) => `<button onclick="window.App.playAudio('${esc(w)}')">${esc(w)}</button>`).join('')}</div>` : '';
    let table = '';
    if (t && t.type === 'choice') {
      table = `<div class="ca-opts">${t.opts.map((o) => `<span><b>${o[0]}</b> ${esc(o[1])} <small>${esc(o[2])}</small></span>`).join('')}</div>
        <table class="ca-table"><tr><th></th>${t.cols.map((c) => `<th>${esc(c[0])}<small>${esc(c[1])}</small></th>`).join('')}</tr>
        <tr><td>You 你</td>${t.cols.map((c, i) => `<td><select onchange="window.App.caSet('${lid}','c${i}',this.value)"><option value="">–</option>${t.opts.map((o) => `<option value="${o[0]}" ${s.cells['c' + i] === o[0] ? 'selected' : ''}>${o[0]} ${esc(o[1])}</option>`).join('')}</select></td>`).join('')}</tr>
        <tr class="ca-example"><td>${esc(t.example.who)} (example)</td>${t.example.ans.map((a) => `<td>${a}</td>`).join('')}</tr></table>`;
    } else if (t) {
      table = `<table class="ca-table"><tr><th></th>${t.cols.map((c) => `<th>${esc(c[0])}<small>${esc(c[1])}</small></th>`).join('')}</tr>
        <tr><td>${esc(t.rowLabel)}</td>${t.cols.map((c, i) => `<td><input type="text" value="${esc(s.cells['c' + i] || '')}" placeholder="hh:mm" oninput="window.App.caSet('${lid}','c${i}',this.value)"></td>`).join('')}</tr>
        <tr class="ca-example"><td>${esc(t.example.who)} (example)</td>${t.example.ans.map((a) => `<td>${esc(a)}</td>`).join('')}</tr></table>`;
    }
    return `<div class="ca-card" data-no-i18n><div class="ca-ribbon">Classroom Activity <em>课堂活动</em></div>
      <div class="ca-body"><div class="ca-kind"><b>${esc(d.zh)}</b> ${esc(d.kind)}</div>
      <div class="ca-task"><div>${esc(d.task[0])}</div><div class="ca-en">${esc(d.task[1])}</div></div>${words}${table}${ex}
      <div class="ca-notes"><label>Your notes / dialogue 你的笔记：</label><textarea rows="4" placeholder="Write your dialogue or plan here…" oninput="window.App.caSet('${lid}','notes',this.value,true)">${esc(s.notes || '')}</textarea></div>
      <div class="ca-src">Textbook p. ${d.page} · This is a speaking activity: practise it with a partner or by recording yourself.</div></div></div>`;
  }
  App.caSet = (lid, k, v, top) => { const s = caState(lid); if (top) s[k] = v; else s.cells[k] = v; LS.set(caKey(lid), s); };

  // ------------------------------------------------------------------ rendering: Learning Summary
  const lsKey = (n) => 'ls:' + n;
  const lsState = (n) => LS.get(lsKey(n), { known: {}, und: {}, use: {}, improve: '' });
  const lsWords = {};  // lesson no -> [{hanzi,pinyin}] (loaded from the API)
  function lsHtml(lid) {
    const n = num(lid), d = LSUM[n]; if (!d) return '';
    const s = lsState(n), [a, b] = d.range;
    const ws = []; for (let k = a; k <= b; k++) (lsWords[k] || []).forEach((w) => { if (!ws.some((x) => x.hanzi === w.hanzi)) ws.push(w); });
    const known = ws.filter((w) => s.known[w.hanzi]).length;
    const chips = ws.length ? ws.map((w) => `<button class="ls-w ${s.known[w.hanzi] ? 'on' : ''}" onclick="window.App.lsWord(${n},'${esc(w.hanzi)}')"><b>${esc(w.hanzi)}</b><small>${esc(w.pinyin)}</small></button>`).join('')
      : '<span class="ls-load">Loading the words of these lessons…</span>';
    const rows = d.items.map((it, i) => `<tr><td><div>${esc(it.zh)}</div><small>${esc(it.en)}</small></td>
      <td><input type="checkbox" ${s.und[i] ? 'checked' : ''} onchange="window.App.lsTick(${n},'und',${i},this.checked)"></td><td><input type="checkbox" ${s.use[i] ? 'checked' : ''} onchange="window.App.lsTick(${n},'use',${i},this.checked)"></td></tr>`).join('');
    const nu = d.items.filter((_, i) => s.und[i]).length, nuse = d.items.filter((_, i) => s.use[i]).length;
    return `<div class="ls-card" id="ls-${n}" data-no-i18n><div class="ls-ribbon">Learning Summary <em>学习小结</em></div>
      <div class="ls-body"><div class="ls-sub">${a}~${b}课我的学习情况：My learning performance from Lessons ${a}–${b}:</div>
      <div class="ls-h">词语学习 Vocabulary Learning <span class="ls-count">Remembered ${known} / ${ws.length} · tap a word you can remember and use 点击已经记住的词</span></div><div class="ls-words">${chips}</div>
      <div class="ls-h">我理解并会用 I Understand and Can Use <span class="ls-count">Understand ${nu} / ${d.items.length} · Can use ${nuse} / ${d.items.length}</span></div>
      <table class="ls-table"><tr><th></th><th>理解<small>I understand</small></th><th>会用<small>I can use</small></th></tr>${rows}</table>
      <div class="ls-h">我需要努力的 Points I Need to Improve</div><textarea rows="4" oninput="window.App.lsNote(${n},this.value)" placeholder="Write what you want to improve…">${esc(s.improve || '')}</textarea>
      <div class="ls-src">Textbook p. ${d.page} · Your ticks are saved in this browser only.</div></div></div>`;
  }
  const lsRedraw = (n) => { const el = document.getElementById('ls-' + n); if (!el) return; const lid = 'hsk3c1-l' + n; const tmp = document.createElement('div'); tmp.innerHTML = lsHtml(lid); el.innerHTML = tmp.firstChild.innerHTML; };
  App.lsWord = (n, hz) => { const s = lsState(n); if (s.known[hz]) delete s.known[hz]; else s.known[hz] = 1; LS.set(lsKey(n), s); lsRedraw(n); };
  App.lsTick = (n, k, i, v) => { const s = lsState(n); if (v) s[k][i] = 1; else delete s[k][i]; LS.set(lsKey(n), s); lsRedraw(n); };
  App.lsNote = (n, v) => { const s = lsState(n); s.improve = v; LS.set(lsKey(n), s); };
  async function lsLoad(n) {
    const [a, b] = LSUM[n].range; let changed = false;
    for (let k = a; k <= b; k++) {
      if (lsWords[k]) continue;
      try {
        const res = await fetch('/api/lessons/hsk3c1-l' + k), j = await res.json();
        lsWords[k] = ((j.data && j.data.vocabList) || []).filter((w) => w.hanzi).map((w) => ({ hanzi: w.hanzi, pinyin: w.pinyin || '' })); changed = true;
      } catch (e) { lsWords[k] = []; }
    }
    if (changed) lsRedraw(n);
  }

  // ------------------------------------------------------------------ hook into the Textbook tab
  const base = App.renderBonusContent;
  App.renderBonusContent = function (lesson) {
    const lid = lesson && lesson.id, n = num(lid);
    const before = CA[n] ? caHtml(lid) : '';
    const inner = base ? base.call(this, lesson) : '';
    const after = LSUM[n] ? lsHtml(lid) : '';
    if (after) setTimeout(() => lsLoad(n), 60);
    return before + inner + after;
  };
  App.classroomData = { CA, LSUM };
})();
