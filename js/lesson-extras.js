// Textbook items of HSK 3.0 Course 1, Lesson 1 (hsk-course-1.pdf pp. 001-004) that are not in the lesson database:
// objectives 目标, Xiaoyu's Tips 小语助力, and the classroom instructions printed under each text. Verbatim from the book.
(function () {
  'use strict';
  const App = window.App;
  if (!App) return;
  const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const EXTRAS = {
    'hsk3c1-l1': {
      twisterTip: true,   // the 小语助力 tip printed under the tongue twister on p. 004
      objectives: [
        { zh: '能听懂并使用礼貌用语打招呼、致谢、告别。', en: 'Be able to understand and use polite expressions for greetings, thanks, and farewells.' },
        { zh: '了解中文交际礼仪，能听懂并使用第二人称代词敬称“您”。', en: 'Understand Chinese communication etiquette, and be able to understand and use the honorific second-person pronoun “您”.' },
      ],
      // Per text (index = dialogue number - 1), as printed on pp. 001-003.
      texts: [
        { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '1-1' },
        {
          tip: { zh: '“您”，敬称，对年长者或尊敬的人使用。', en: '“您” is an honorific pronoun used to address elders or individuals you respect.' },
          read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '1-3',
          acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组或多人一组，用真实姓名对话。', 'Work in pairs or groups and have a dialogue using your real names.']],
        },
        {
          read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '1-5',
          acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，用对方的名字对话。', 'Work in pairs and have a dialogue using each other’s names.']],
        },
      ],
    },
  };

  EXTRAS['hsk3c1-l2'] = {
    objectives: [
      { zh: '能听懂并使用中文姓名自我介绍。', en: 'Be able to understand others’ self-introductions and introduce oneself using a Chinese name.' },
      { zh: '能听懂并使用致歉语，用“对不起”和“没关系”表达歉意和回应。', en: 'Be able to understand and use expressions of apology, including saying “对不起” to apologize and responding with “没关系”.' },
      { zh: '掌握汉语的基本语序。', en: 'Master the basic word order in Chinese.' },
      { zh: '了解中文姓名的构成。', en: 'Understand the structure of Chinese names.' },
    ],
    texts: [
      {
        tip: { zh: '请问：敬辞，请求对方回答问题。', en: 'It’s a polite expression used to request someone to answer a question.' },
        read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '2-1',
        acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，用自己的名字互相问答。', 'Work in pairs. Ask and answer questions using your own names.']],
      },
      {
        tip: { zh: '在口语中也说“没事”或“没事没事”。', en: 'In colloquial speech, people also say “没事” or “没事没事”.' },
        read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '2-3',
        acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，用真实姓名对话。', 'Work in pairs and have a dialogue using your real names.']],
      },
      {
        tip: { zh: '中国人的姓名：姓+名', en: 'Chinese names: surname+given name' },
        read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '2-5',
        acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，用自己的名字自我介绍。', 'Work in pairs and introduce yourselves using your own names.']],
      },
    ],
    bonus: { zh: '世界各国的中文名称', en: 'The Chinese Names of Countries Around the World', video: 2 },
  };

  EXTRAS['hsk3c1-l3'] = {
    objectives: [
      { zh: '能听懂并使用“是”字句表达等同或类属。', en: 'Be able to understand and use the “是” sentence to express equivalence or categorization.' },
      { zh: '掌握结构助词“的”的用法。', en: 'Master the use of the structural particle “的”.' },
      { zh: '掌握用“吗”的是非问句的用法。', en: 'Master the use of the yes-no question with “吗”.' },
    ],
    texts: [
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '3-1',
        acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { tip: { zh: '“谁”也可以读成“shuí”。', en: '“谁” can also be pronounced as “shuí”.' }, read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '3-3',
        acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据老师给出的图片模仿课文互相问答。', 'Work in pairs. Ask and answer questions based on the pictures provided by the teacher, imitating the text.']] },
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '3-5', acts: [['分角色朗读对话。', 'Role-play the dialogue.']] },
    ],
  };

  EXTRAS['hsk3c1-l4'] = {
    objectives: [
      { zh: '能听懂并使用“有”字句（1）表达领有人或物品。', en: 'Be able to understand and use the “有” sentence (1) to express possession of people or objects.' },
      { zh: '掌握“A……，B呢？”的用法。', en: 'Master the use of “A……，B呢？”.' },
      { zh: '掌握本课数词、量词的用法。', en: 'Master the use of the numerals and measure words introduced in this lesson.' },
      { zh: '了解中国人如何问答年龄，能使用合适的词语进行年龄问答。', en: 'Understand how Chinese people ask and answer about age, and be able to use appropriate words for age-related questions and answers.' },
    ],
    texts: [
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '4-1', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '4-3', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { tip: { zh: '十岁以下时的问法。十岁以上一般不问“几岁”，要问“多大”。', en: 'This is how to ask about the age of children under ten years old. For people over ten years old, we generally ask “多大” instead of “几岁”.' }, read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '4-5', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['根据课文内容回答问题。', 'Answer the questions according to the text.']] },
    ],
    bonus: { zh: '年龄的问法', en: 'How to Ask about Age', video: 4 },
  };

  EXTRAS['hsk3c1-l5'] = {
    objectives: [
      { zh: '能听懂、看懂并按照中文习惯描述事件、行为发生的日期。', en: 'Be able to understand, read and describe the dates of events or actions according to Chinese conventions.' },
      { zh: '能听懂并使用能愿动词“会”表达懂得或有能力做事情。', en: 'Be able to understand and use the modal verb “会” to express the knowledge or ability to perform an action.' },
      { zh: '掌握名词谓语句的用法。', en: 'Master the use of nominal-predicate sentences.' },
    ],
    texts: [
      { tip: { zh: '也说“9月8日”。 / 也说“星期天”。', en: 'It can also be expressed as “9月8日”. / It can also be expressed as “星期天”.' }, read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '5-1', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '5-3', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '5-5', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['根据课文内容回答问题。', 'Answer the questions according to the text.']] },
    ],
    bonus: { zh: '中国美食——饺子', en: 'Chinese Food—Jiaozi', video: 5 },
  };

  EXTRAS['hsk3c1-l6'] = {
    objectives: [
      { zh: '能听懂手机号码并使用号码拨打手机。', en: 'Be able to understand cell phone numbers and use them to make calls.' },
      { zh: '能听懂并使用两个或多个动词性短语表达动作的目的或方式。', en: 'Be able to understand and use two or more verbal phrases to express the purpose or manner of an action.' },
      { zh: '掌握能愿动词“想”的用法。', en: 'Master the use of the modal verb “想”.' },
      { zh: '掌握疑问代词“怎么”询问方式的用法。', en: 'Master the use of the interrogative pronoun “怎么” to ask about the manner or method of an action.' },
    ],
    texts: [
      { tip: { zh: '现在人们有时也用“电话”指代“手机”。手机号要一位一位地读，而且数字“1”要读成“yāo”。', en: 'Nowadays, people sometimes use “电话” to refer to cell phones. Cell phone numbers are pronounced digit by digit. The number “1” should be pronounced as “yāo”.' }, read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '6-1', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '6-3', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '6-5', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['根据课文内容回答问题。', 'Answer the questions according to the text.']] },
    ],
  };

  EXTRAS['hsk3c1-l7'] = {
    objectives: [
      { zh: '能听懂并描述事情发生的时间。', en: 'Be able to understand and describe the timing of events.' },
      { zh: '掌握语气助词“吧”（1）表达建议、商量等的用法。', en: 'Master the use of the modal particle “吧” (1) to express suggestions, consultations, and so on.' },
      { zh: '掌握语气助词“呢”（2）表达确认的事实的用法。', en: 'Master the use of the modal particle “呢” (2) to express confirmed facts.' },
      { zh: '掌握副词、时间词语作状语的位置。', en: 'Master the position of adverbs and time expressions as adverbials.' },
    ],
    texts: [
      { read: '朗读对话。', readEn: 'Read the dialogue aloud.', track: '7-1', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { read: '听两遍对话，选择正确答案。', readEn: 'Listen to the dialogue twice and choose the correct answer.', track: '7-3', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['两人一组，根据实际情况对话。', 'Work in pairs and have a dialogue based on real-life situations.']] },
      { tip: { zh: '“里”作为位词时，在“家、超市”等名词性词语后，一般读轻声“li”；在“里边”等词语中，需读第三声“lǐ”。', en: 'When “里” is used as a positional word, it is generally pronounced in the neutral tone after nouns/nominal phrases like “家” and “超市”, but should be pronounced in the third tone in words such as “里边”.' }, read: '听两遍对话，选择正确答案。', readEn: 'Listen to the dialogue twice and choose the correct answer.', track: '7-5', acts: [['分角色朗读对话。', 'Role-play the dialogue.'], ['根据课文内容回答问题。', 'Answer the questions according to the text.']] },
    ],
    bonus: { zh: '学汉字', en: 'Learning Chinese Characters', video: 7 },
  };

  EXTRAS['hsk3c1-l8'] = {
  "objectives": [
    {
      "zh": "能听懂并描述处所、位置等信息。",
      "en": "Be able to understand and describe locations, positions, and related details."
    },
    {
      "zh": "掌握介词“在”表示方位的用法。",
      "en": "Master the use of the preposition “在” to indicate direction/location."
    },
    {
      "zh": "掌握能愿动词“能”的用法。",
      "en": "Master the use of the modal verb “能”."
    }
  ],
  "texts": [
    {
      "read": "朗读对话。",
      "readEn": "Read the dialogue aloud.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，选择一个物品，问答物品的方位。",
          "Work in pairs. Choose an item, ask about its direction/location, and respond accordingly."
        ]
      ],
      "tip": {
        "zh": "量词可以和指示代词直接组合。",
        "en": "Measure words can directly combine with demonstrative pronouns."
      },
      "track": "8-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，根据实际情况对话。",
          "Work in pairs and have a dialogue based on real-life situations."
        ]
      ],
      "track": "8-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "tip": {
        "zh": "“小+姓氏”是对年纪比自己小的人的亲切称呼。",
        "en": "“小+surname” is a term of endearment used to address someone younger than oneself."
      },
      "track": "8-5"
    }
  ]
};

  EXTRAS['hsk3c1-l9'] = {
  "objectives": [
    {
      "zh": "能听懂并使用“有/是”表达存在。",
      "en": "Be able to understand and use “有/是” to indicate existence."
    },
    {
      "zh": "掌握时间词语和处所词语同现时的顺序。",
      "en": "Master the sequence of time and location expressions when they co-occur."
    },
    {
      "zh": "掌握“第”的用法。",
      "en": "Master the use of “第”."
    },
    {
      "zh": "了解当代中国人的休闲活动。",
      "en": "Understand the leisure activities of contemporary Chinese people."
    }
  ],
  "texts": [
    {
      "read": "朗读对话。",
      "readEn": "Read the dialogue aloud.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，根据实际情况对话。",
          "Work in pairs and have a dialogue based on real-life situations."
        ]
      ],
      "tip": {
        "zh": "“前边”可儿化，说成“前边儿”。“边”是后缀，读轻声。“边”做名词时，读成“biān”。",
        "en": "“前边” can be pronounced with a retroflex suffix as “前边儿”. Here, “边” functions as a suffix and is pronounced with a neutral tone. When “边” functions as a noun, it is pronounced as “biān”."
      },
      "track": "9-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "tip": {
        "zh": "作方位词时，“上”在名词后，比如“椅子上”“书上”，读轻声；表示位置在高处，或次序、时间在前时，比如“上方”“上半年”，“上”读四声。",
        "en": "As a positional word, “上” is pronounced with a neutral tone when it follows a noun, as in “椅子上” and “书上”. When indicating a higher position, or precedence in sequence or time, as in “上方” and “上半年”, it is pronounced with the fourth tone."
      },
      "track": "9-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "tip": {
        "zh": "在口语中常儿化，说“玩儿”。",
        "en": "In colloquial speech, it is often pronounced with a retroflex suffix as “玩儿”."
      },
      "track": "9-5"
    }
  ]
};

  EXTRAS['hsk3c1-l10'] = {
  "objectives": [
    {
      "zh": "能听懂、看懂并简单谈论商品价格。",
      "en": "Be able to comprehend and recognize product prices, and talk about them simply."
    },
    {
      "zh": "掌握形容词谓语句的用法。",
      "en": "Master the use of adjectival-predicate sentences."
    },
    {
      "zh": "掌握疑问代词“怎么样”的用法。",
      "en": "Master the use of the interrogative pronoun “怎么样”."
    },
    {
      "zh": "认识人民币。",
      "en": "Recognize Renminbi (RMB)."
    }
  ],
  "texts": [
    {
      "read": "朗读对话。",
      "readEn": "Read the dialogue aloud.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，选择一个物品，互相问答价格。",
          "Work in pairs. Choose an item and ask and answer questions about its price."
        ]
      ],
      "track": "10-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，一个人扮演顾客，一个人扮演售货员，进行购物问答。",
          "Work in pairs. One student plays the customer, and the other plays the vendor. Role-play a shopping conversation."
        ]
      ],
      "track": "10-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "10-5"
    }
  ],
  "bonus": {
    "zh": "认识人民币",
    "en": "Getting to Know Renminbi",
    "video": 10
  }
};

  EXTRAS['hsk3c1-l11'] = {
  "objectives": [
    {
      "zh": "能听懂并使用三种结构表达正在做的事情。",
      "en": "Be able to understand and use three structures to express actions in progress."
    },
    {
      "zh": "能听懂并使用正反问格式进行提问。",
      "en": "Be able to understand and form questions using the affirmative-negative question pattern."
    },
    {
      "zh": "掌握能愿动词“要”表达想做、打算做的用法。",
      "en": "Master the use of the modal verb “要” to express the desire or intention to do something."
    }
  ],
  "texts": [
    {
      "read": "朗读对话。",
      "readEn": "Read the dialogue aloud.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，根据实际情况对话。",
          "Work in pairs and have a dialogue based on real-life situations."
        ]
      ],
      "track": "11-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，根据实际情况对话。",
          "Work in pairs and have a dialogue based on real-life situations."
        ]
      ],
      "track": "11-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "11-5"
    }
  ]
};

  EXTRAS['hsk3c1-l12'] = {
  "objectives": [
    {
      "zh": "能听懂并描述天气情况。",
      "en": "Be able to understand and describe weather conditions."
    },
    {
      "zh": "能听懂并简单描述病情。",
      "en": "Be able to understand and briefly describe the medical condition."
    },
    {
      "zh": "掌握语气助词“了（1）”的用法。",
      "en": "Master the use of the modal particle “了 (1)”."
    },
    {
      "zh": "掌握“太……了”格式的用法。",
      "en": "Master the use of the “太……了” pattern."
    },
    {
      "zh": "了解生病时中国人建议“喝些热水”的好处。",
      "en": "Understand the benefits of “drinking some warm water”, as advised by Chinese people during illness."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "两人一组，根据实际情况对话。",
          "Work in pairs and have a dialogue based on real-life situations."
        ]
      ],
      "track": "12-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "12-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "tip": {
        "zh": "“看看”是“看”的重叠式，表示动作时间短。中国人喜欢喝热水，认为喝热水更健康。",
        "en": "“看看” is the reduplicated form of “看”, indicating a brief action. Chinese people like drinking warm water and believe that it is healthier."
      },
      "track": "12-5"
    }
  ]
};

  EXTRAS['hsk3c1-l13'] = {
  "objectives": [
    {
      "zh": "能听懂并使用双宾语句（1）表示向别人提问或给予别人东西等。",
      "en": "Be able to understand and use double-object sentences (1) to express asking someone questions or giving someone things, and so on."
    },
    {
      "zh": "掌握能愿动词“可以”的用法。",
      "en": "Master the use of the modal verb “可以”."
    },
    {
      "zh": "掌握“动词+一下”结构的用法。",
      "en": "Master the use of the “Verb+一下” structure."
    },
    {
      "zh": "了解点餐常用语。",
      "en": "Understand common expressions for ordering food."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "13-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "13-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "13-5"
    }
  ],
  "bonus": {
    "zh": "中国茶",
    "en": "Chinese Tea",
    "video": 13
  }
};

  EXTRAS['hsk3c1-l14'] = {
  "objectives": [
    {
      "zh": "能听懂并使用动态助词“了（2）”表示动作行为已经发生或完成。",
      "en": "Be able to understand and use the aspect particle “了 (2)” to express the occurrence or completion of an action."
    },
    {
      "zh": "掌握范围副词“都”的用法。",
      "en": "Master the use of the scope adverb “都”."
    },
    {
      "zh": "掌握部分离合词的基本用法。",
      "en": "Master the basic use of some separable words."
    },
    {
      "zh": "了解并能描述学习情况。",
      "en": "Understand and be able to describe learning process."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "tip": {
        "zh": "本课“有些”也可以说“有的”。",
        "en": "In this lesson, “有些” can also be expressed as “有的”."
      },
      "track": "14-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "14-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "tip": {
        "zh": "还有两个近似的代词，一个是“她们”，指称自己和对方以外的若干女性；另一个是“它们”，指称不止一个的事物等。三个词读音一样，但所指意义不同。",
        "en": "There are two other similar pronouns, “她们”, referring to a group of females excluding the speaker and the listener, and “它们”, referring to more than one thing or object. These three words share the same pronunciation but differ in meaning."
      },
      "track": "14-5"
    }
  ]
};

  EXTRAS['hsk3c1-l15'] = {
  "objectives": [
    {
      "zh": "能听懂并使用相关词语表达旅行意愿、计划。",
      "en": "Be able to understand and use relevant vocabulary to express travel intentions and plans."
    },
    {
      "zh": "掌握并列复句“……，还/也……”。",
      "en": "Master the coordinate compound sentence “……，还/也……”."
    },
    {
      "zh": "了解中国餐桌文化、待客礼仪。",
      "en": "Understand Chinese dining culture and hospitality etiquette."
    },
    {
      "zh": "了解中国的首都——北京。",
      "en": "Understand Beijing, the capital of China."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "tip": {
        "zh": "劝饭是一种中式餐桌文化，体现了中国人的热情好客。",
        "en": "Encouraging others to eat more is a part of Chinese dining culture that reflects the hospitality of Chinese people."
      },
      "track": "15-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "15-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话。",
          "Role-play the dialogue."
        ],
        [
          "根据课文内容回答问题。",
          "Answer the questions according to the text."
        ]
      ],
      "track": "15-5"
    }
  ],
  "bonus": {
    "zh": "北京欢迎你",
    "en": "Beijing Welcomes You",
    "video": 15
  }
};

  EXTRAS['hsk3c2-l1'] = {
    "bonus": {"zh": "北京烤鸭的吃法", "en": "The Proper Way to Enjoy Peking Duck", "video": 1},
  "objectives": [
    {
      "zh": "能听懂并使用“请”“让”“叫”表达请求。",
      "en": "Be able to understand and use “请”, “让”, and “叫” to express requests."
    },
    {
      "zh": "掌握语气助词“吧”（2）的用法，能表达揣测、估计的语气。",
      "en": "Master the use of the modal particle “吧” (2) to express a tone of speculation or estimation."
    },
    {
      "zh": "掌握“是……的”句，能以此强调事情发生的时间、地点、方式等信息。",
      "en": "Master the use of the “是……的” sentence to emphasize details such as the time, place, and manner of events."
    },
    {
      "zh": "了解北京名菜烤鸭及其吃法。",
      "en": "Learn about Peking Duck, a famous Beijing specialty, and the proper way to enjoy it."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "1-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "1-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "1-5"
    },
    {
      "read": "朗读课文，读后选择正确答案。",
      "readEn": "Read the text and then choose the correct answer.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "1-7"
    }
  ]
};

  EXTRAS['hsk3c2-l2'] = {
    "bonus": {"zh": "中国著名学府——北京大学", "en": "Peking University – A Prestigious University in China", "video": 2},
  "objectives": [
    {
      "zh": "能听懂并介绍学校的基本情况。",
      "en": "Be able to understand and talk about basic information about a school."
    },
    {
      "zh": "能听懂并使用“多”表达大概的数量。",
      "en": "Be able to understand and use “多” to express approximate quantities."
    },
    {
      "zh": "掌握固定格式“还是……吧”的用法，能表达选择。",
      "en": "Master the use of the fixed pattern “还是……吧” to express choices."
    },
    {
      "zh": "了解中国著名学府——北京大学。",
      "en": "Learn about Peking University, a prestigious university in China."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "这里“好”的意思是“容易”。",
        "en": "Here, “好” means “easy”."
      },
      "track": "2-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "2-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "“天啊”表示惊讶。这里“到”是“达到”的意思。",
        "en": "“天啊” is an exclamation showing surprise or amazement. Here, “到” means “reach”."
      },
      "track": "2-5"
    },
    {
      "read": "朗读课文，读后选择正确答案。",
      "readEn": "Read the text and then choose the correct answer.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "2-7"
    }
  ]
};

  EXTRAS['hsk3c2-l3'] = {
    "bonus": {"zh": "西安的旅游景点", "en": "Tourist Attractions in Xi'an", "video": 3},
  "objectives": [
    {
      "zh": "能听懂并询问事情的原因。",
      "en": "Be able to understand and ask about the reasons for something."
    },
    {
      "zh": "掌握结果补语的用法，能描述动作的结果。",
      "en": "Master the use of the complement of result to describe the results of actions."
    },
    {
      "zh": "掌握动词重叠的用法，能用来表达动作时间短、数量少、尝试等意义。",
      "en": "Master the use of verb reduplication to express brief actions, limited repetitions, or simple attempts."
    },
    {
      "zh": "了解西安的旅游景点。",
      "en": "Learn about the tourist attractions in Xi'an."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "3-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "3-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "“对了”表示突然想起另外一件事或提出另一个话题。",
        "en": "“对了” is used when you suddenly remember something else or bring up another topic."
      },
      "track": "3-5"
    },
    {
      "read": "朗读课文，读后选择正确答案。",
      "readEn": "Read the text and then choose the correct answer.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "3-7"
    }
  ]
};

  EXTRAS['hsk3c2-l4'] = {
  "objectives": [
    {
      "zh": "能听懂并询问过去的经历。",
      "en": "Be able to understand and ask about past experiences."
    },
    {
      "zh": "能听懂并使用描述的方式指称事物。",
      "en": "Be able to understand and refer to things through description."
    },
    {
      "zh": "掌握因果复句“因为……，所以……”的用法，能表达事情的原因和结果。",
      "en": "Master the use of the causal complex sentence “因为……，所以……” to express causes and results of events."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "4-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "4-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "4-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "4-7"
    }
  ]
};

  EXTRAS['hsk3c2-l5'] = {
    "bonus": {"zh": "中国人打招呼的方式", "en": "The Way Chinese People Greet Each Other", "video": 4},
  "objectives": [
    {
      "zh": "能听懂并使用趋向补语表达动作的方向。",
      "en": "Be able to understand and use complements of direction to express the direction of an action."
    },
    {
      "zh": "掌握固定格式“都……了”，能表达已经或者达到的意思。",
      "en": "Master the use of the fixed pattern “都……了” to express the meaning of “already” or “up to a certain point”."
    },
    {
      "zh": "了解中国人见面时的称呼方式。",
      "en": "Understand how Chinese people address each other when they meet."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "5-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "5-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "5-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "5-7"
    }
  ]
};

  EXTRAS['hsk3c2-l6'] = {
    "bonus": {"zh": "生日特色食物", "en": "Special Foods for Birthdays", "video": 5},
  "objectives": [
    {
      "zh": "能听懂并使用形容词重叠形式描述性质或状态。",
      "en": "Be able to understand and use reduplicated adjectives to describe qualities or states."
    },
    {
      "zh": "掌握固定短语“什么的”的用法，能表达列举未尽的意思。",
      "en": "Master the use of the set phrase “什么的” to express incomplete enumeration."
    },
    {
      "zh": "掌握结构助词“地”的用法，能描述动作进行的方式或状态。",
      "en": "Master the use of the structural particle “地” to describe the manner or state in which an action is carried out."
    },
    {
      "zh": "了解中国人庆祝生日的习俗。",
      "en": "Understand how Chinese people celebrate birthdays and their related customs."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "6-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "6-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "中国人过生日的时候一般要吃面条儿，因为面条儿长长的，寓意“长寿”。",
        "en": "When celebrating birthdays, Chinese people usually eat noodles, as their length symbolizes longevity."
      },
      "track": "6-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "6-7"
    }
  ]
};

  EXTRAS['hsk3c2-l7'] = {
  "objectives": [
    {
      "zh": "能听懂并描述动作进行的状态。",
      "en": "Be able to understand and describe the state of an ongoing action."
    },
    {
      "zh": "掌握紧缩复句“一……就……”的用法，能表达动作接连发生的意思。",
      "en": "Master the use of the contracted complex sentence “一……就……” to express the meaning that actions occur in succession."
    },
    {
      "zh": "能谈论常做的运动。",
      "en": "Be able to talk about regular physical activities."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "7-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "7-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "7-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "7-7"
    }
  ]
};

  EXTRAS['hsk3c2-l8'] = {
    "bonus": {"zh": "中国人对数字的喜好", "en": "Chinese People's Preference for Numbers", "video": 6},
  "objectives": [
    {
      "zh": "能听懂并谈论生日的庆祝活动。",
      "en": "Be able to understand and talk about birthday celebrations."
    },
    {
      "zh": "能听懂并使用“比”描述事物之间的差别。",
      "en": "Be able to understand and use “比” to describe differences between things."
    },
    {
      "zh": "掌握转折复句“虽然……，但是……”的用法，能表达语义的转折。",
      "en": "Master the use of the adversative complex sentence “虽然……，但是……” to express semantic contrast."
    },
    {
      "zh": "了解中国人对一些数字的喜好。",
      "en": "Understand Chinese people’s preferences for certain numbers."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "8-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "8-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "8-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "tip": {
        "zh": "这里“请”是“请客”的意思。",
        "en": "Here, “请” means “to treat someone to a meal or something similar”."
      },
      "track": "8-7"
    }
  ]
};

  EXTRAS['hsk3c2-l9'] = {
    "bonus": {"zh": "新中式茶饮", "en": "New Chinese-style Tea Drinks", "video": 7},
  "objectives": [
    {
      "zh": "能听懂并使用“没有”描述事物之间的差别。",
      "en": "Be able to understand and use “没有” to describe differences between things."
    },
    {
      "zh": "掌握动词“离”的用法，能表达处所或时间的距离。",
      "en": "Master the use of the verb “离” to express spatial or temporal distance."
    },
    {
      "zh": "掌握时量补语（1）的用法，能描述动作持续的时间。",
      "en": "Master the use of the complement of duration (1) to describe how long an action lasts."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "这里“会”是“可能”的意思。",
        "en": "Here, “会” expresses the meaning of possibility."
      },
      "track": "9-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "9-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "9-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "tip": {
        "zh": "“动词+到”表示动作达到了目的。",
        "en": "“Verb+到” indicates that an action has achieved its purpose."
      },
      "track": "9-7"
    }
  ]
};

  EXTRAS['hsk3c2-l10'] = {
  "objectives": [
    {
      "zh": "能听懂并使用主谓谓语句对人、事物或情况进行说明。",
      "en": "Be able to understand and use sentences with a subject-predicate phrase as the predicate to describe people, things, or situations."
    },
    {
      "zh": "能听懂并使用选择问句表示疑问。",
      "en": "Be able to understand and use alternative questions to express inquiries."
    },
    {
      "zh": "掌握固定格式“要/快/快要/就要……了”的用法，能表达某事即将发生。",
      "en": "Master the use of the fixed pattern “要/快/快要/就要……了” to express that something is about to happen."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "这里“呢”表示提醒或深究的语气。",
        "en": "Here, “呢” indicates a tone of reminder or inquiry."
      },
      "track": "10-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "10-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "10-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "10-7"
    }
  ]
};

  EXTRAS['hsk3c2-l11'] = {
    "bonus": {"zh": "中国人喝热水的习惯", "en": "The Habit of Drinking Warm Water Among Chinese People", "video": 8},
  "objectives": [
    {
      "zh": "能听懂并描述身体状况和病情。",
      "en": "Be able to understand and describe physical conditions and illnesses."
    },
    {
      "zh": "能听懂并使用动态助词“着”表达动作或状态的持续。",
      "en": "Be able to understand and use the aspect particle “着” to express the continuation of an action or a state."
    },
    {
      "zh": "掌握程度副词“最”的用法，能表达某种属性超过所有同类的人或事物。",
      "en": "Master the use of the adverb of degree “最” to express that a certain attribute surpasses all similar people or things."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "11-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "“没什么事”的意思是“没有重要的事”。",
        "en": "The meaning of “没什么事” is “there is nothing important”."
      },
      "track": "11-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "这里的“开”表示写出（药方）。",
        "en": "Here, “开” means to write out (a prescription)."
      },
      "track": "11-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "11-7"
    }
  ]
};

  EXTRAS['hsk3c2-l12'] = {
  "objectives": [
    {
      "zh": "能听懂并谈论天气情况。",
      "en": "Be able to understand and talk about weather conditions."
    },
    {
      "zh": "能听懂并描述动作状态之间的差别。",
      "en": "Be able to understand and describe the differences between states of an action."
    },
    {
      "zh": "掌握比较句的用法，能说明事物之间的差别很大。",
      "en": "Master the use of comparative sentences to explain significant differences between things."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "12-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "12-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "12-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "tip": {
        "zh": "“大晴天”的意思是天气很晴朗。",
        "en": "The term “大晴天” means the weather is very sunny."
      },
      "track": "12-7"
    }
  ]
};

  EXTRAS['hsk3c2-l13'] = {
  "objectives": [
    {
      "zh": "能听懂并使用比较句说明事物之间的具体差别。",
      "en": "Be able to understand and use comparative sentences to explain specific differences between things."
    },
    {
      "zh": "能听懂并使用比较句说明事物之间的差别很小。",
      "en": "Be able to understand and use comparative sentences to explain the slight differences between things."
    },
    {
      "zh": "掌握双宾语句的用法，能表达给予的意思。",
      "en": "Master the use of double-object sentences to express meanings such as giving."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "13-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "13-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "tip": {
        "zh": "我们学过“咖啡”和“杯子”，猜一猜“咖啡杯”是什么意思。",
        "en": "We have learned the words “咖啡” and “杯子”, guess what “咖啡杯” means."
      },
      "track": "13-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "13-7"
    }
  ]
};

  EXTRAS['hsk3c2-l14'] = {
  "objectives": [
    {
      "zh": "能听懂并描述某处存在某人或某物。",
      "en": "Be able to understand and describe the presence of a person or an object in a certain place."
    },
    {
      "zh": "能听懂并使用复合趋向补语表达动作的方向。",
      "en": "Be able to understand and use compound complements of direction to express the direction of an action."
    },
    {
      "zh": "掌握程度副词“多”的用法，能表达程度很高的意思。",
      "en": "Master the use of the adverb of degree “多” to express a high degree of something."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "14-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "14-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "14-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "tip": {
        "zh": "“喜欢上”表示开始喜欢，并一直喜欢下去。",
        "en": "“喜欢上” means to start liking something and continue to like it."
      },
      "track": "14-7"
    }
  ]
};

  EXTRAS['hsk3c2-l15'] = {
    "bonus": {"zh": "中国240小时过境免签政策", "en": "240-Hour Visa-Free Transit Policy of China", "video": 9},
  "objectives": [
    {
      "zh": "能听懂并谈论旅游的计划。",
      "en": "Be able to understand and talk about travel plans."
    },
    {
      "zh": "能听懂并使用动量补语表达动作或事情发生的次数。",
      "en": "Be able to understand and use complements of frequency to express the number of times an action or an event occurs."
    },
    {
      "zh": "掌握“有”字句（2）的用法，能说明达到了一定的数量。",
      "en": "Master the use of “有” sentence (2) to indicate reaching a certain quantity."
    }
  ],
  "texts": [
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "15-1"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "15-3"
    },
    {
      "read": "听两遍对话，选择正确答案。",
      "readEn": "Listen to the dialogue twice and choose the correct answer.",
      "acts": [
        [
          "分角色朗读对话，读后回答问题。",
          "Role-play the dialogue and then answer the questions."
        ]
      ],
      "track": "15-5"
    },
    {
      "read": "听两遍课文，判断正误。",
      "readEn": "Listen to the text twice and decide if the statements are true or false.",
      "acts": [
        [
          "朗读课文，读后选择正确答案。",
          "Read the text and then choose the correct answer."
        ]
      ],
      "track": "15-7"
    }
  ]
};

  App.lessonExtras = (lesson) => EXTRAS[lesson && lesson.id] || null;

  // Xiaoyu's Bonus Content that is just a video (lessons whose bonus is not the Pinyin mini-lesson).
  App.lessonBonusVideoHtml = function (lesson) {
    const ex = this.lessonExtras(lesson);
    const m = /^(hsk3c[12])-l(\d+)$/i.exec((lesson && lesson.id) || '');
    if (!ex || !ex.bonus || !m) return '';
    return `<div class="bc-card" id="bonus-content" data-no-i18n>
      <div class="bc-ribbon"><span>Xiaoyu's Bonus Content <em>小语的彩蛋</em></span><span class="bc-pill">▶ Video ${parseInt(m[2], 10)}</span></div>
      <div class="bc-title">${esc(ex.bonus.en)} <em>${esc(ex.bonus.zh)}</em></div>
      <video class="bc-video" controls preload="metadata" src="/video/${m[1].toLowerCase()}/bonus/${ex.bonus.video}" style="margin-top:10px"></video>
    </div>`;
  };

  App.lessonObjectivesHtml = function (lesson) {
    const ex = this.lessonExtras(lesson);
    if (!ex || !ex.objectives) return '';
    return `<div class="obj-card">
      <div class="obj-main">
        <div class="obj-title"><img src="/assets/mascot/idea.png" alt="" style="height:54px;width:auto;vertical-align:middle;margin-right:10px;">目标 <span>Objectives</span></div>
        ${ex.objectives.map(o => `<div class="obj-item"><i></i><div><div class="obj-zh">${esc(o.zh)}</div><div class="obj-en">${esc(o.en)}</div></div></div>`).join('')}
      </div>
      <img class="obj-mascot" src="/assets/mascot/cheer.png" alt="">
    </div>`;
  };

  // Tip (小语助力) + read-aloud / role-play instructions printed under a text.
  App.dialogueExtrasHtml = function (lesson, idx) {
    const ex = this.lessonExtras(lesson);
    const t = ex && ex.texts && ex.texts[idx];
    if (!t) return '';
    const tip = t.tip ? `<div class="xy-tip"><b>🎓 小语助力 <span>Xiaoyu's Tip</span></b><div class="xy-zh">${esc(t.tip.zh)}</div><div class="xy-en">${esc(t.tip.en)}</div></div>` : '';
    const acts = [[t.read, t.readEn, t.track], ...(t.acts || [])].filter(a => a[0]);
    const list = acts.map(a => `<li><span class="act-zh">${esc(a[0])}</span> <span class="act-en">${esc(a[1])}</span>${a[2] ? ` <span class="act-track">🔊 ${esc(a[2])}</span>` : ''}</li>`).join('');
    return `${tip}<ul class="act-list">${list}</ul>`;
  };

  // Tip printed under the tongue twister (p. 004).
  App.twisterTipHtml = function (lesson) {
    const ex = this.lessonExtras(lesson);
    if (!ex || !ex.twisterTip) return '';
    return `<div class="xy-tip"><b>🎓 小语助力 <span>Xiaoyu's Tip</span></b>
      <div class="xy-zh">你还想学习更多的汉语拼音知识吗？那就去敲敲“小语的彩蛋”吧，惊喜等着你。</div>
      <div class="xy-en">Would you like to learn more about Pinyin? Then go to “Xiaoyu's Bonus Content”. A surprise awaits you.</div></div>`;
  };
})();
