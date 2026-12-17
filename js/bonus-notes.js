// "What the video teaches" cards for Xiaoyu's Bonus Content 小语的彩蛋 (HSK 3.0 Course 1).
// Source: the narration of the bonus videos (HSK1 3.0 trunghoctiengtrung/Video/<n>.mp4), transcribed by speech recognition,
// then summarised in English with pinyin added. Check against the video if a detail matters.
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const T = (zh, py, en) => ({ zh, py, en });
  const Q = (q, opts, a, why) => ({ q, opts, a, why });

  const NOTES = {
    'hsk3c1-l1': {
      title: 'Pinyin 汉语拼音', video: 1,
      points: [
        'Pinyin is the spelling and pronunciation tool of Chinese. It is made of Latin letters and tone marks.',
        'It helps learners master pronunciation and is also the tool used to type Chinese characters on computers and phones.',
        'A Chinese syllable usually has three parts: an initial 声母, a final 韵母 and a tone 声调. Example: in “hǎo”, h is the initial, ao is the final, and the third tone is the tone.',
        'Mandarin has 21 initials (the consonant at the start of a syllable) and 36 finals (the part after the initial).',
        'Mandarin has 4 basic tones, and tones change meaning: mā 妈, má 麻, mǎ 马, mà 骂.',
        'Besides these four, there is a light, short sound called the neutral tone 轻声, e.g. the second syllable of 你们 and 谢谢.'],
      terms: [T('声母', 'shēngmǔ', 'initial'), T('韵母', 'yùnmǔ', 'final'), T('声调', 'shēngdiào', 'tone'), T('轻声', 'qīngshēng', 'neutral tone'), T('拼音', 'pīnyīn', 'pinyin')],
      quiz: [Q('How many basic tones does Mandarin have?', ['3', '4', '5'], 1, 'The video says there are four basic tones, plus the neutral tone.'),
             Q('In the syllable “hǎo”, which part is the initial?', ['h', 'ao', 'the third tone'], 0, 'h is the initial, ao the final, and the third tone is the tone.')]
    },
    'hsk3c1-l2': {
      title: 'The Chinese Names of Countries 世界各国的中文名称', video: 2,
      points: ['The video reads aloud, one by one, the Chinese names of 27 countries from around the world.',
               'Repeat after the narrator and notice how each name is pronounced in Mandarin.'],
      terms: [T('阿联酋', 'Āliánqiú', 'United Arab Emirates'), T('加拿大', 'Jiānádà', 'Canada'), T('泰国', 'Tàiguó', 'Thailand'), T('希腊', 'Xīlà', 'Greece'), T('越南', 'Yuènán', 'Vietnam'), T('埃及', 'Āijí', 'Egypt'),
              T('柬埔寨', 'Jiǎnpǔzhài', 'Cambodia'), T('乌干达', 'Wūgāndá', 'Uganda'), T('澳大利亚', 'Àodàlìyà', 'Australia'), T('肯尼亚', 'Kěnníyà', 'Kenya'), T('巴西', 'Bāxī', 'Brazil'), T('老挝', 'Lǎowō', 'Laos'),
              T('新加坡', 'Xīnjiāpō', 'Singapore'), T('白俄罗斯', 'Báiéluósī', 'Belarus'), T('美国', 'Měiguó', 'United States'), T('德国', 'Déguó', 'Germany'), T('墨西哥', 'Mòxīgē', 'Mexico'), T('意大利', 'Yìdàlì', 'Italy'),
              T('日本', 'Rìběn', 'Japan'), T('俄罗斯', 'Éluósī', 'Russia'), T('印度', 'Yìndù', 'India'), T('法国', 'Fǎguó', 'France'), T('印度尼西亚', 'Yìndùníxīyà', 'Indonesia'), T('瑞士', 'Ruìshì', 'Switzerland'),
              T('韩国', 'Hánguó', 'South Korea'), T('英国', 'Yīngguó', 'United Kingdom'), T('沙特阿拉伯', 'Shātè Ālābó', 'Saudi Arabia')],
      quiz: [Q('Which is the Chinese name of Japan?', ['日本', '韩国', '泰国'], 0, '日本 (Rìběn) is Japan; 韩国 is South Korea and 泰国 is Thailand.'),
             Q('What does 法国 (Fǎguó) mean?', ['Germany', 'France', 'Italy'], 1, '德国 is Germany and 意大利 is Italy.'),
             Q('Which country is 越南 (Yuènán)?', ['Vietnam', 'Laos', 'Cambodia'], 0, '老挝 is Laos and 柬埔寨 is Cambodia.')]
    },
    'hsk3c1-l4': {
      title: 'How to Ask about Age 年龄的问法', video: 4,
      points: ['In China people sometimes ask each other’s age in everyday conversation. It is not meant to pry into privacy, but to communicate better.',
               'Some people ask to decide how to address the other person and avoid giving offence; others use the age to decide what to talk about, or to start a topic.',
               'The question changes with the person you ask:',
               '• Very young children: 几岁了？ (小朋友，你几岁了？ — 我六岁了。 You can also ask 你上几年级了？ — 我上一年级。)',
               '• Young and middle-aged adults: 多大了？ (你今年多大了？ — 24. 我也24，我是4月出生的，你是几月出生的？ — 我1月出生的，比你大一点。)',
               '• Elders: 贵庚 shows respect and courtesy (王奶奶，您今年贵庚啊？ — 我今年78了。 — 哇，那您这状态真不错啊。)'],
      terms: [T('几岁', 'jǐ suì', 'how old (for young children)'), T('多大', 'duō dà', 'how old (for young and middle-aged people)'), T('贵庚', 'guìgēng', 'polite way to ask an elder’s age'),
              T('年级', 'niánjí', 'school grade'), T('出生', 'chūshēng', 'be born'), T('奶奶', 'nǎinai', 'grandma; a respectful way to address an elderly woman')],
      quiz: [Q('Which question is used for a six-year-old child?', ['你几岁了？', '你今年多大了？', '您今年贵庚？'], 0, 'Use 几岁 for very young children.'),
             Q('Which question suits a 24-year-old adult?', ['你几岁了？', '你今年多大了？', '您今年贵庚？'], 1, 'Use 多大 for young and middle-aged people.'),
             Q('Which phrase shows respect when asking an elder’s age?', ['几岁', '多大', '贵庚'], 2, '贵庚 expresses respect and courtesy to elders.')]
    },
    'hsk3c1-l5': {
      title: 'Chinese Food—Jiaozi 中国美食——饺子', video: 5,
      points: ['Jiaozi are a traditional Chinese food: a wrapper made of dough filled with different fillings.',
               'Their shape is like the ancient Chinese currency 元宝 (yuánbǎo). They stand for reunion, happiness and good luck.',
               'At the Spring Festival and other traditional festivals jiaozi are an essential food when the family gets together, and making them together is an important family activity.',
               'How to make them: (1) Prepare: make the dough and the filling (meat, vegetable, or a mixture of both). (2) Roll a round wrapper. (3) Put the filling in the wrapper. (4) Pinch it with your hands into a crescent shape.',
               'How to cook them: boil water, put the jiaozi in, and add cold water and bring it to the boil again two or three times, until they are cooked.',
               'Dipping sauces make them tastier: vinegar 醋, mashed garlic 蒜泥, chili oil 辣椒油 and soy sauce 酱油.'],
      terms: [T('饺子', 'jiǎozi', 'jiaozi; dumplings'), T('馅', 'xiàn', 'filling'), T('饺子皮', 'jiǎozipí', 'jiaozi wrapper'), T('元宝', 'yuánbǎo', 'ancient Chinese gold/silver ingot (currency)'), T('包饺子', 'bāo jiǎozi', 'make (wrap) jiaozi'),
              T('擀', 'gǎn', 'roll out (dough)'), T('煮', 'zhǔ', 'boil; cook in water'), T('蘸料', 'zhànliào', 'dipping sauce'), T('醋', 'cù', 'vinegar'), T('蒜泥', 'suànní', 'mashed garlic'), T('辣椒油', 'làjiāoyóu', 'chili oil'), T('酱油', 'jiàngyóu', 'soy sauce')],
      quiz: [Q('What ancient object does the shape of jiaozi resemble?', ['a boat', '元宝 (ancient currency)', 'a lantern'], 1, 'The video says they look like the ancient currency 元宝.'),
             Q('What do jiaozi symbolise?', ['reunion, happiness and good luck', 'wealth only', 'a long journey'], 0, 'Reunion, happiness and good luck.'),
             Q('Which is a common dipping sauce?', ['milk', '醋 (vinegar)', 'tea'], 1, 'Common dips: vinegar, mashed garlic, chili oil, soy sauce.')]
    },
    'hsk3c1-l7': {
      title: 'Learning Chinese Characters 学汉字', video: 7,
      points: ['Chinese characters are the writing system that records Chinese, with a history of several thousand years.',
               'There are very many characters (the Great Dictionary of Chinese Characters 汉语大字典 collects over 60,000), but only a few thousand are used in daily life, work and study.',
               'According to statistics, 1,000 common characters cover 92% of written material, and 3,000 common characters cover 99%.',
               'Characters began as pictures of things and events, then gradually became simpler line symbols that are easier to write.',
               'A character is built from components 部件: some components hint at the meaning, some hint at the sound.',
               'Strokes 笔画 are the smallest structural units. Common strokes: 横 héng, 竖 shù, 撇 piě, 捺 nà, 点 diǎn, 提 tí, 折 zhé, 钩 gōu.',
               'Strokes are written in a conventional order, the stroke order 笔顺. At first imitate it; with practice it becomes a habit and needs no special memorising.',
               'A pinyin input method makes writing characters easier. Try typing 你好 on your phone.'],
      terms: [T('汉字', 'Hànzì', 'Chinese character'), T('部件', 'bùjiàn', 'component'), T('笔画', 'bǐhuà', 'stroke'), T('笔顺', 'bǐshùn', 'stroke order'), T('拼音输入法', 'pīnyīn shūrùfǎ', 'pinyin input method'),
              T('横', 'héng', 'horizontal stroke'), T('竖', 'shù', 'vertical stroke'), T('撇', 'piě', 'left-falling stroke'), T('捺', 'nà', 'right-falling stroke'), T('点', 'diǎn', 'dot'), T('提', 'tí', 'rising stroke'), T('折', 'zhé', 'turning stroke'), T('钩', 'gōu', 'hook')],
      quiz: [Q('How much written material do 3,000 common characters cover?', ['92%', '99%', '60%'], 1, '1,000 characters cover 92%; 3,000 cover 99%.'),
             Q('What is the smallest structural unit of a character?', ['component', 'stroke', 'pinyin'], 1, 'Strokes build components, and components build characters.'),
             Q('Where did Chinese characters originate?', ['pictures of things and events', 'Latin letters', 'numbers'], 0, 'They began as pictures and became simpler line symbols.')]
    },
    'hsk3c1-l10': {
      title: 'Getting to Know Renminbi 认识人民币', video: 10,
      points: ['China’s legal currency is the Renminbi (人民币, RMB).',
               'The basic unit is 元 yuán, colloquially called 块 kuài. The smaller units are 角 jiǎo (colloquially 毛 máo) and 分 fēn.',
               '1 元 = 10 角, and 1 角 = 10 分.',
               'Notes in circulation, from largest to smallest: 100, 50, 20, 10, 5 and 1 yuan. Coins, from largest to smallest: 1 yuan, 5 jiao and 1 jiao.',
               'Think: how do the size, colour, material and pictures of RMB compare with the money of your own country?'],
      terms: [T('人民币', 'rénmínbì', 'Renminbi (RMB)'), T('元', 'yuán', 'yuan (written unit)'), T('块', 'kuài', 'yuan (spoken unit)'), T('角', 'jiǎo', 'jiao (0.1 yuan, written)'), T('毛', 'máo', 'jiao (0.1 yuan, spoken)'),
              T('分', 'fēn', 'fen (0.01 yuan)'), T('纸币', 'zhǐbì', 'banknote'), T('硬币', 'yìngbì', 'coin')],
      quiz: [Q('How many 角 are there in 1 元?', ['10', '100', '5'], 0, '1 元 = 10 角.'),
             Q('What is the spoken word for 元?', ['毛', '块', '分'], 1, '元 is colloquially 块; 角 is colloquially 毛.'),
             Q('Which is the largest banknote value mentioned?', ['50元', '100元', '20元'], 1, 'Notes run 100, 50, 20, 10, 5, 1 yuan.')]
    },
    'hsk3c1-l13': {
      title: 'Chinese Tea 中国茶', video: 13,
      points: ['China is the homeland of tea. Chinese tea culture has a long history: people began to drink tea thousands of years ago.',
               'Traditional Chinese tea-making techniques and related customs are listed by UNESCO as Intangible Cultural Heritage of Humanity.',
               'There are many kinds of tea. By processing method they fall into six categories: red tea 红茶, green tea 绿茶, white tea 白茶, yellow tea 黄茶, oolong (青茶) and dark tea 黑茶.',
               'Serving tea to guests is a cultural tradition passed down for thousands of years, with its own etiquette: pour a cup only seven-tenths full (倒七分满) and present it with both hands to show respect.',
               'Tasting tea values a quiet setting, suitable water and special tea utensils; it is an elegant art.',
               'In recent years new-style tea drinks made with tea, milk or fruit juice have appeared in endless variety and are popular with young people.',
               'Have you tried Chinese tea? What special drinks are there in your country?'],
      terms: [T('茶', 'chá', 'tea'), T('红茶', 'hóngchá', 'red (black) tea'), T('绿茶', 'lǜchá', 'green tea'), T('白茶', 'báichá', 'white tea'), T('黄茶', 'huángchá', 'yellow tea'), T('青茶', 'qīngchá', 'oolong tea'), T('黑茶', 'hēichá', 'dark tea'),
              T('敬茶', 'jìngchá', 'serve tea respectfully'), T('品茶', 'pǐnchá', 'savour tea'), T('茶饮', 'cháyǐn', 'tea drink')],
      quiz: [Q('How full should a cup be poured when serving a guest?', ['full', 'seven-tenths (七分)', 'half'], 1, 'Pour it seven-tenths full (倒七分满).'),
             Q('How should tea be presented to a guest?', ['with both hands', 'with one hand', 'on the table'], 0, 'Offering with both hands shows respect.'),
             Q('How many main categories of Chinese tea does the video name?', ['3', '6', '10'], 1, 'Six: red, green, white, yellow, oolong and dark tea.')]
    },
    'hsk3c1-l15': {
      title: 'Beijing Welcomes You 北京欢迎你', video: 15,
      points: ['Beijing is China’s capital, in the north of the country, and its political, cultural, international-exchange and science-and-technology-innovation centre.',
               'At the end of 2024 Beijing had a permanent population of 21.832 million.',
               'It has over 3,000 years of history and is one of the four great ancient capitals of China, with many World Cultural Heritage and intangible heritage items.',
               'Peking Opera 京剧 is the “quintessence of China”, a distinctive form of traditional theatre.',
               'The Forbidden City 故宫 is the largest and best-preserved ancient imperial palace complex in the world. Other heritage sites: the Temple of Heaven 天坛, the Summer Palace 颐和园, the Great Wall 长城 and the Beijing Central Axis 北京中轴线.',
               'Beijing is also a modern metropolis: the Bird’s Nest National Stadium 鸟巢, the National Centre for the Performing Arts 国家大剧院, and the two airports, Daxing International 大兴国际机场 and Capital International 首都国际机场, welcome guests from all over the world.',
               'Solemn Forbidden City, bustling hutongs 胡同, subway 地铁, brightly lit Sanlitun 三里屯: old and modern, tradition and innovation live side by side. “Beijing welcomes you!”'],
      terms: [T('首都', 'shǒudū', 'capital city'), T('北京', 'Běijīng', 'Beijing'), T('京剧', 'jīngjù', 'Peking Opera'), T('故宫', 'Gùgōng', 'the Forbidden City'), T('天坛', 'Tiāntán', 'Temple of Heaven'), T('颐和园', 'Yíhéyuán', 'Summer Palace'),
              T('长城', 'Chángchéng', 'the Great Wall'), T('鸟巢', 'Niǎocháo', 'Bird’s Nest (National Stadium)'), T('胡同', 'hútòng', 'hutong; narrow alley'), T('地铁', 'dìtiě', 'subway'), T('大兴机场', 'Dàxīng Jīchǎng', 'Daxing Airport'), T('三里屯', 'Sānlǐtún', 'Sanlitun (lively district)')],
      quiz: [Q('Which is the world’s largest surviving ancient imperial palace complex?', ['故宫', '鸟巢', '三里屯'], 0, 'The Forbidden City 故宫.'),
             Q('Beijing has a history of more than…', ['300 years', '3,000 years', '30,000 years'], 1, 'Over 3,000 years of history.'),
             Q('Which airport appears in Lesson 15?', ['大兴机场', '上海机场', '西安机场'], 0, 'Daxing Airport (大兴机场); the video also mentions Capital Airport.')]
    },
    // ---- HSK 3.0 Course 2 (videos: data/hsk3c2-bonus/<n>.mp4, re-encoded from "Learning Platform<n>.mp4"; mapping by topic) ----
    'hsk3c2-l1': {
      title: 'The Proper Way to Enjoy Peking Duck 北京烤鸭的吃法', video: 1,
      points: ['For many people, Peking duck is the first meal to have in Beijing. It is not just a dish but a cultural experience, with a long history and a distinctive flavour.',
               'The chef slices the roasted duck into thin pieces; every piece has crisp skin and tender meat.',
               'It is served with thin pancakes, sweet bean sauce, sugar, cucumber sticks and scallion strips.',
               'To eat it: take a pancake, put a slice of duck dipped in sweet bean sauce on it, add cucumber and scallion, roll it up from left and right and fold the bottom up.',
               'Another special way: dip the thin, crispy duck skin in white sugar. It melts in the mouth — sweet but not greasy.'],
      terms: [T('烤鸭', 'kǎoyā', 'roast duck'), T('薄饼', 'báobǐng', 'thin pancake'), T('甜面酱', 'tián miànjiàng', 'sweet bean sauce'), T('黄瓜条', 'huángguā tiáo', 'cucumber sticks'), T('葱丝', 'cōngsī', 'scallion strips')],
      quiz: [Q('What is served with Peking duck?', ['Rice and soup', 'Thin pancakes, sweet bean sauce, cucumber and scallion', 'Noodles and chili'], 1, 'The video lists thin pancakes, sweet bean sauce, sugar, cucumber sticks and scallion strips.'),
             Q('What is another special way to eat the duck skin?', ['With chili', 'Dipped in white sugar', 'With vinegar'], 1, 'The crispy skin is dipped in white sugar: sweet but not greasy.')]
    },
    'hsk3c2-l2': {
      title: 'Peking University – A Prestigious University in China 中国著名学府——北京大学', video: 2,
      points: ['Peking University was founded in 1898 and is one of the most famous universities in China.',
               'The campus has many old buildings with red-brick walls, grey tiled roofs and carved doors and windows, and gardens full of history.',
               'Weiming Lake (未名湖) lies in the centre of the campus, next to the tall Boya Tower (博雅塔); the scenery changes with the four seasons.',
               'The university library holds more than ten million paper volumes and about 1.6 million ancient books.',
               'The Centennial Memorial Hall hosts conferences, performances and films. Here you can feel classical culture and modern life together.'],
      terms: [T('北京大学', 'Běijīng Dàxué', 'Peking University'), T('校园', 'xiàoyuán', 'campus'), T('未名湖', 'Wèimíng Hú', 'Weiming Lake'), T('博雅塔', 'Bóyǎ Tǎ', 'Boya Tower'), T('图书馆', 'túshūguǎn', 'library')],
      quiz: [Q('When was Peking University founded?', ['1898', '1948', '1998'], 0, 'The video says it was founded in 1898.'),
             Q('Which tower stands beside Weiming Lake?', ['Boya Tower', 'Bell Tower', 'Drum Tower'], 0, 'The lake is described together with the tall Boya Tower.')]
    },
    'hsk3c2-l3': {
      title: 'Tourist Attractions in Xi’an 西安的旅游景点', video: 3,
      points: ['Xi’an is a famous historic and cultural city with a history of more than 3,000 years; it was the capital of 13 ancient dynasties.',
               'The most famous sight is the Terracotta Army (兵马俑) of the First Emperor Qin Shi Huang: thousands of clay soldiers and horses, each with a different face.',
               'Xi’an has the largest and best-preserved ancient city wall in China, more than 600 years old; you can cycle around the top of it.',
               'The Bell Tower (钟楼) and the Drum Tower (鼓楼) face each other across the old city.',
               'For a lively evening, go to the Datang Everbright City (大唐不夜城): lights, performers in Tang-style clothes, and snacks such as roujiamo (肉夹馍) and yangrou paomo (羊肉泡馍).'],
      terms: [T('西安', 'Xī’ān', 'Xi’an'), T('兵马俑', 'bīngmǎyǒng', 'Terracotta Army'), T('古城墙', 'gǔ chéngqiáng', 'ancient city wall'), T('钟楼', 'Zhōnglóu', 'Bell Tower'), T('鼓楼', 'Gǔlóu', 'Drum Tower'), T('肉夹馍', 'ròujiāmó', 'roujiamo (meat in a bun)')],
      quiz: [Q('How long is Xi’an’s history?', ['Over 3,000 years', 'About 300 years', 'About 30 years'], 0, 'The video says more than three thousand years.'),
             Q('What can you do on Xi’an’s ancient city wall?', ['Ride a bicycle around it', 'Ski', 'Swim'], 0, 'Visitors can cycle around the wall.')]
    },
    'hsk3c2-l5': {
      title: 'The Way Chinese People Greet Each Other 中国人打招呼的方式', video: 4,
      points: ['For an elderly person about your grandparents’ age, use the surname + 爷爷 or 奶奶 (for example 张奶奶).',
               'For a middle-aged person about your parents’ age, use the surname + 叔叔 or 阿姨. If you do not know the surname, just say 爷爷, 奶奶, 叔叔 or 阿姨.',
               'For someone about your own age, call them by name; if you do not know the name, simply say 你好.',
               'For someone older than you but younger than your parents, the surname or given name + 哥 or 姐 is a good choice (for example 王姐).'],
      terms: [T('爷爷', 'yéye', 'grandpa'), T('奶奶', 'nǎinai', 'grandma'), T('叔叔', 'shūshu', 'uncle'), T('阿姨', 'āyí', 'auntie'), T('哥', 'gē', 'older brother'), T('姐', 'jiě', 'older sister')],
      quiz: [Q('How do you address a middle-aged man about your parents’ age?', ['Surname + 叔叔', 'Surname + 奶奶', 'Surname + 姐'], 0, 'Middle-aged people are called surname + 叔叔 or 阿姨.'),
             Q('How do you address someone a little older than you but younger than your parents?', ['Surname or name + 哥 / 姐', '爷爷', '奶奶'], 0, 'The video suggests surname or given name + 哥 or 姐.')]
    },
    'hsk3c2-l6': {
      title: 'Special Foods for Birthdays 生日特色食物', video: 5,
      points: ['The most traditional birthday food in China is longevity noodles (长寿面): the long noodles stand for health and a long life.',
               'When an elder has a birthday, many people make a bowl of longevity noodles by hand to send their good wishes.',
               'Another special food is the longevity peach (寿桃): a peach shape made of flour, sometimes with a sweet filling. In legends the peach brings long life, so it is given to elders at traditional birthday banquets.',
               'Many young people now prefer birthday cake: they sing the birthday song, blow out the candles, make a wish and share the cake.'],
      terms: [T('长寿面', 'chángshòumiàn', 'longevity noodles'), T('寿桃', 'shòutáo', 'longevity peach bun'), T('生日蛋糕', 'shēngrì dàngāo', 'birthday cake'), T('蜡烛', 'làzhú', 'candle'), T('许愿', 'xǔyuàn', 'make a wish')],
      quiz: [Q('What do the long noodles stand for?', ['Health and long life', 'Wealth', 'Good exam results'], 0, 'Long noodles symbolise health and long life.'),
             Q('What shape is a 寿桃?', ['A peach', 'A fish', 'A star'], 0, 'It is made of flour in the shape of a peach.')]
    },
    'hsk3c2-l8': {
      title: 'Chinese People’s Preference for Numbers 中国人对数字的喜好', video: 6,
      points: ['Many Chinese people like certain numbers because their sounds are close to words with a good meaning.',
               '8 is popular because it sounds like 发 (to get rich), meaning good fortune; 6 means 顺 (smooth, without difficulty), and young people write 666 to say “awesome”; 9 sounds like 久 (lasting).',
               'People like car plates and phone numbers with 8, 6 and 9, and shops like prices with 8, for example 88 yuan or 188 yuan.',
               'Some numbers are avoided because the sound is close to an unlucky word, for example 4.'],
      terms: [T('八', 'bā', 'eight'), T('六', 'liù', 'six'), T('九', 'jiǔ', 'nine'), T('四', 'sì', 'four'), T('车牌号', 'chēpáihào', 'car plate number'), T('发财', 'fācái', 'to get rich')],
      quiz: [Q('Why is the number 8 popular?', ['It sounds like 发 (get rich)', 'It is the first number', 'It is an exam score'], 0, 'Its sound is close to 发, which means getting rich.'),
             Q('Why do some people avoid the number 4?', ['Its sound is close to an unlucky word', 'It is too big', 'It is hard to write'], 0, 'The sound of 4 is close to a word with a bad meaning.')]
    },
    'hsk3c2-l9': {
      title: 'New Chinese-style Tea Drinks 新中式茶饮', video: 7,
      points: ['Tea is China’s national drink. The traditional way is to brew it with hot water and add nothing, to enjoy the original taste.',
               'Around the world people drink it differently: the British add milk or lemon to black tea, Indians add spices, and Turkish tea is very strong with a lot of sugar.',
               'New Chinese-style tea drinks have grown fast in recent years: they mix tea culture with modern ideas, stress tea quality and healthy ingredients, and use Chinese-style design.',
               'Many young people buy a cup of milk tea when they go out; there are long queues at milk-tea shops, and Chinese tea brands have opened shops around the world.'],
      terms: [T('茶', 'chá', 'tea'), T('奶茶', 'nǎichá', 'milk tea'), T('红茶', 'hóngchá', 'black tea'), T('新中式茶饮', 'xīn zhōngshì cháyǐn', 'new Chinese-style tea drinks'), T('外卖员', 'wàimàiyuán', 'delivery rider')],
      quiz: [Q('What is the traditional Chinese way to drink tea?', ['Brewed with hot water, nothing added', 'With milk and sugar', 'Iced with fruit'], 0, 'It is brewed directly with hot water and nothing is added.'),
             Q('Who adds milk or lemon to black tea?', ['The British', 'The Indians', 'The Turks'], 0, 'The video says the British add milk or lemon.')]
    },
    'hsk3c2-l11': {
      title: 'The Habit of Drinking Warm Water Among Chinese People 中国人喝热水的习惯', video: 8,
      points: ['Many Chinese people are used to drinking hot water. Stations, hospitals and other public places usually provide free hot water, and many people carry a thermos cup.',
               'The habit is linked to health beliefs: traditional Chinese medicine says hot water helps digestion and soothes the stomach; in winter it warms the body, strengthens resistance and means fewer illnesses.',
               'Elders often tell children to “drink more hot water” — a piece of health advice and also a typical way to show care.',
               'Many young people like iced drinks too, but the hot-water habit remains, especially when the weather turns cold or you feel unwell.'],
      terms: [T('热水', 'rèshuǐ', 'hot water'), T('保温杯', 'bǎowēnbēi', 'thermos cup'), T('中医', 'zhōngyī', 'traditional Chinese medicine'), T('消化', 'xiāohuà', 'digestion'), T('免费', 'miǎnfèi', 'free of charge')],
      quiz: [Q('What do many people carry with them?', ['A thermos cup', 'An umbrella', 'A fan'], 0, 'Not a few people carry a thermos cup.'),
             Q('Why is hot water thought to be good for you?', ['It helps digestion and soothes the stomach', 'It makes you taller', 'It replaces food'], 0, 'Traditional Chinese medicine says hot water helps digestion and soothes the stomach.')]
    },
    'hsk3c2-l15': {
      title: '240-Hour Visa-Free Transit Policy of China 中国240小时过境免签政策', video: 9,
      points: ['Easy travel in China: high-speed rail, simple mobile payment, shared bikes everywhere and service robots in hotels.',
               'China allows visa-free transit for up to 240 hours (10 days) for citizens of dozens of countries, such as the USA, Russia and South Korea.',
               'You need a valid passport and a confirmed onward ticket to a third country or region; you can enter at 60 open ports in 24 provinces, regions and cities.',
               'During the 10 days you can travel, visit relatives or do business within the relevant areas.',
               'Ideas: the Great Wall in Beijing, the Bund in Shanghai, morning tea in Guangzhou, yangrou paomo in Xi’an, the light rail through buildings in Chongqing and West Lake in Hangzhou.'],
      terms: [T('签证', 'qiānzhèng', 'visa'), T('免签', 'miǎnqiān', 'visa-free'), T('过境', 'guòjìng', 'transit'), T('护照', 'hùzhào', 'passport'), T('机票', 'jīpiào', 'plane ticket'), T('口岸', 'kǒu’àn', 'port of entry')],
      quiz: [Q('How long can you stay under the transit policy?', ['240 hours (10 days)', '24 hours', '72 hours'], 0, 'The policy allows 240 hours, i.e. 10 days.'),
             Q('What do you need to bring?', ['A valid passport and an onward ticket to a third country or region', 'Only a hotel booking', 'A student card'], 0, 'You need a valid passport and a ticket to a third country or region.')]
    },
  };

  App.bonusNotesData = NOTES;
  const picked = {};
  App.bnPick = function (lid, qi, k) {
    const n = NOTES[lid]; if (!n) return;
    const q = n.quiz[qi]; picked[lid + ':' + qi] = k;
    const box = document.getElementById(`bn-q-${lid}-${qi}`); if (!box) return;
    box.innerHTML = qHtml(lid, qi);
  };
  function qHtml(lid, qi) {
    const q = NOTES[lid].quiz[qi], p = picked[lid + ':' + qi], done = p != null;
    return `<div class="bn-qt"><b>${qi + 1}.</b> ${esc(q.q)}</div><div class="bn-opts">${q.opts.map((o, k) => {
      const cls = done ? (k === q.a ? 'ok' : p === k ? 'bad' : '') : '';
      return `<button class="bn-opt ${cls}" ${done ? 'disabled' : ''} onclick="window.App.bnPick('${lid}', ${qi}, ${k})">${esc(o)}</button>`;
    }).join('')}</div>${done ? `<div class="bn-why">${p === q.a ? '✓ Correct. ' : '✗ Not quite. '}${esc(q.why)}</div>` : ''}`;
  }
  App.bonusNotesHtml = function (lesson) {
    const n = NOTES[lesson && lesson.id]; if (!n) return '';
    const lid = lesson.id;
    return `<div class="bn-card" data-no-i18n>
      <div class="bn-ribbon">What the video teaches <em>视频知识</em></div>
      <div class="bn-title">${esc(n.title)}</div>
      <ul class="bn-points">${n.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <div class="bn-sub">Key words 关键词</div>
      <div class="bn-terms">${n.terms.map(t => `<button class="bn-term" onclick="window.App.playAudio('${esc(t.zh)}')" title="Listen"><b>${esc(t.zh)}</b><i>${esc(t.py)}</i><span>${esc(t.en)}</span></button>`).join('')}</div>
      <div class="bn-sub">Check yourself 小测验</div>
      ${n.quiz.map((_, qi) => `<div class="bn-q" id="bn-q-${lid}-${qi}">${qHtml(lid, qi)}</div>`).join('')}
      <div class="bn-note">Summarised from the video’s narration (speech recognition), with pinyin and English added. Please check the video for exact wording.</div>
    </div>`;
  };

  const base = App.renderBonusContent;
  App.renderBonusContent = function (lesson) {
    const html = base ? base.call(this, lesson) : '';
    return html + this.bonusNotesHtml(lesson);
  };
})();
