// js/content/ja-grammar-3.js — grammar beyond Tae Kim's guide, part 3 (CONTRACT.md "v5"):
//   30000–39999 = N1 (the ones that really turn up in speech, news and writing), most useful first
//   40000+      = spoken / casual Japanese (what friends actually say), most useful first
// Written by us; same shape and extra fields as ja-grammar.js:
//   check.contrast: true — the correct answer is one of the confusable patterns, not this point
//   mistake.sample       — a wrong sentence the mistake regex must catch
// Casual points get the JLPT level they are usually taught at.

export const JA_GRAMMAR_3 = [
  // ═════════════════════════════ N1 ═════════════════════════════
  {
    id: 'ja.g.naradeha', lang: 'ja', order: 30001, level: 'N1', title: '〜ならではの',
    meaning: 'unique to / that only … can offer (praise)',
    formation: {
      rule: 'noun + ならではの + noun · noun + ならではだ (sentence end)',
      examples: [{ from: '京都', to: '京都ならではの景色' }, { from: '手作り', to: '手作りならではの味' }, { from: '地元の人', to: '地元の人ならではの情報' }],
    },
    explanation: {
      en: 'ならではの praises something that only that place, person or thing can give: 京都ならではの景色 “scenery you’ll only find in Kyoto”. It’s always positive and turns up constantly in travel writing, ads and TV: 地元ならではの味, プロならではの技. It can also end a sentence: この味は老舗ならではだ. Compare らしい (“typical of”), which can be neutral or even negative.',
      jaEasy: '「〜ならではの」は「〜だけに ある」「〜だから こその」と いう いみで、ほめる ときに 使います。「京都ならではの 景色」「地元ならではの 料理」。',
    },
    contrasts: [
      { pattern: '〜らしい', meaning: 'typical of — can be neutral or negative', note: '' },
      { pattern: '〜だけの', meaning: 'only / merely (neutral amount)', note: '' },
    ],
    examples: [
      { ja: '旅行の楽しみは、その土地ならではの料理を食べることだ。', en: 'The joy of travel is eating dishes you can only get in that place.' },
      { ja: 'この店では、職人ならではの丁寧な仕事が見られる。', en: 'At this shop you can see the careful work only a craftsman can do.' },
      { ja: '雪の日ならではの静けさが好きだ。', en: 'I love the stillness that only a snowy day brings.' },
      { ja: '地元の人ならではの情報を教えてもらった。', en: 'I got some insider tips only a local would know.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'この旅館では、温泉地＿＿料理が楽しめます。', promptEn: 'At this inn you can enjoy food you’ll only find at a hot-spring resort.', options: ['ならではの', 'ならでは', 'ならではに'], answer: 0, why: 'Before a noun → ならではの.' },
      { type: 'mcq', prompt: '遅刻するなんて、いつも時間に厳しい彼＿＿ね。', promptEn: 'Being late is so unlike him — he’s always strict about time.', options: ['らしくない', 'ならではの', 'ならでは'], answer: 0, contrast: true, why: '“Unlike him” → らしくない. ならでは is only for praise.' },
      { type: 'fill', prompt: '手作り＿＿温かさがある。', promptEn: 'It has a warmth only handmade things have.', accept: ['ならではの'], why: 'Noun + ならではの + noun.' },
      { type: 'fill', prompt: 'プロ＿＿技に、みんな驚いた。', promptEn: 'Everyone was amazed by skill that only a pro could have.', accept: ['ならではの'], why: 'プロならではの技 — praise for what only a pro can do.' },
      { type: 'transform', prompt: 'これは京都でしか見られない景色だ。', instruction: 'Rewrite with ならではの.', accept: ['これは京都ならではの景色だ。', '京都ならではの景色だ。'], why: '〜でしか見られない → 〜ならではの.' },
    ],
    pretest: { en: 'This is scenery you can only see in Kyoto.', accept: ['これは京都ならではの景色です。', '京都ならではの景色だ。', 'これは京都ならではの風景だ。'] },
    sayPrompts: [
      { ja: 'あなたの国や町ならではのものを紹介してください。', en: 'Introduce something unique to your country or town.' },
      { ja: '日本ならではだと思う習慣は何ですか。', en: 'What custom do you think is unique to Japan?' },
    ],
    detect: {
      uses: [/ならでは/.source],
      mistakes: [
        { re: /ならでは[一-龯]/.source, note: 'Join it to a noun with の: ならではの料理.', sample: '京都ならでは料理を食べた。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.to-atte', lang: 'ja', order: 30002, level: 'N1', title: '〜とあって',
    meaning: 'with it being (a special occasion)…, naturally… — news style',
    formation: {
      rule: 'plain form + とあって · nouns / な-adj usually without だ (連休とあって) · 〜とあっては = if it’s…, then (must)',
      examples: [{ from: '連休', to: '連休とあって' }, { from: '人気歌手が来る', to: '人気歌手が来るとあって' }, { from: '入場無料', to: '入場無料とあって' }],
    },
    explanation: {
      en: 'とあって gives a special circumstance and the natural, visible result — a favourite of news and reports: 連休とあって、観光地はどこも混雑している “With it being a long weekend, tourist spots are packed everywhere”. The cause is something notable (a holiday, a famous guest, free entry) and the result is what anyone would expect. Nouns attach directly. It isn’t used for your own plans or requests, and it’s too stiff for chat — use から there.',
      jaEasy: '「〜とあって」は「とくべつな 理由が あるので、とうぜん 〜」と いう いみです。ニュースで よく 使います。「連休とあって、どこも こんで いる」。',
    },
    contrasts: [
      { pattern: '〜から・〜ので', meaning: 'an ordinary reason', note: '' },
      { pattern: '〜だけあって', meaning: 'as you’d expect of (praise)', note: '' },
    ],
    examples: [
      { ja: '連休とあって、高速道路は朝から大渋滞だ。', en: 'With it being a long weekend, the expressway has been jammed since morning.' },
      { ja: '人気歌手が来るとあって、会場には若者が大勢集まった。', en: 'Since a popular singer was coming, crowds of young people gathered at the venue.' },
      { ja: '入場無料とあって、美術館は家族連れでにぎわっていた。', en: 'With admission free, the museum was bustling with families.' },
      { ja: '初めての海外旅行とあって、彼はずっと緊張していた。', en: 'It being his first trip abroad, he was nervous the whole time.' },
    ],
    checks: [
      { type: 'mcq', prompt: '年末＿＿、デパートは買い物客でいっぱいだ。', promptEn: 'With it being the end of the year, department stores are full of shoppers.', options: ['とあって', 'とあっては', 'としたら'], answer: 0, why: 'A special time + the natural result → とあって.' },
      { type: 'mcq', prompt: '疲れた＿＿、今日は早く寝るね。', promptEn: 'I’m tired, so I’ll go to bed early today. (casual)', options: ['から', 'とあって', 'とあっては'], answer: 0, contrast: true, why: 'An everyday reason in chat → から.' },
      { type: 'fill', prompt: '夏休み＿＿、プールは子どもたちでにぎわっている。', promptEn: '(News style) With it being summer vacation, the pool is bustling with kids.', accept: ['とあって'], why: 'Noun + とあって, no だ.' },
      { type: 'fill', prompt: '有名なシェフの店が開店する＿＿、朝から長い列ができた。', promptEn: '(News style) As a famous chef’s restaurant was opening, a long line formed from early morning.', accept: ['とあって'], why: 'A notable event + とあって + the expected result.' },
      { type: 'transform', prompt: '今日は祝日なので、公園は家族連れでにぎわっている。', instruction: 'Rewrite in news style with とあって.', accept: ['今日は祝日とあって、公園は家族連れでにぎわっている。', '祝日とあって、公園は家族連れでにぎわっている。'], why: '祝日なので → 祝日とあって.' },
    ],
    pretest: { en: 'With it being a long weekend, the tourist spots are crowded.', accept: ['連休とあって、観光地は混んでいる。', '連休とあって、観光地はどこも混雑している。', '連休とあって、観光地はにぎわっている。'] },
    sayPrompts: [
      { ja: 'ニュースのように、「〜とあって」で最近の出来事を伝えてください。', en: 'Report a recent event like a newscaster, using とあって.' },
      { ja: '祭りやイベントの日の町の様子を、「〜とあって」で説明してください。', en: 'Describe your town on a festival or event day, using とあって.' },
    ],
    detect: {
      uses: [/とあって(?!は)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tomo-naru-to', lang: 'ja', order: 30003, level: 'N1', title: '〜ともなると・〜ともなれば',
    meaning: 'once it gets to (a higher stage)… / when it comes to…',
    formation: {
      rule: 'noun (time, age, position) + ともなると / ともなれば · verb dictionary form + ともなると · also 〜にもなると',
      examples: [{ from: '社会人', to: '社会人ともなると' }, { from: '十二月', to: '十二月ともなると' }, { from: '部長', to: '部長ともなれば' }],
    },
    explanation: {
      en: 'ともなると / ともなれば says that once something reaches a certain, higher stage — an age, a season, a position — things naturally change: 社会人ともなると、責任も重くなる “Once you’re a working adult, the responsibility gets heavier”. 十二月ともなると、街はクリスマス一色だ. You’ll hear it in speeches, essays and thoughtful conversation. Plain になると is the neutral “when it becomes”.',
      jaEasy: '「〜ともなると」は「〜という 高い 段階に なると、とうぜん」と いう いみです。「社会人ともなると、責任が 重く なる」。',
    },
    contrasts: [
      { pattern: '〜になると', meaning: 'neutral “when it becomes”', note: '' },
      { pattern: '〜とあって', meaning: 'because of a special situation', note: '' },
    ],
    examples: [
      { ja: '社会人ともなると、自分のことは自分で決めなければならない。', en: 'Once you’re a working adult, you have to make your own decisions.' },
      { ja: '十二月ともなると、街はクリスマスの飾りでいっぱいだ。', en: 'Come December, the streets are full of Christmas decorations.' },
      { ja: '部長ともなれば、休日も電話がかかってくるらしい。', en: 'Once you’re a department head, apparently you get calls even on days off.' },
      { ja: '海外で一人暮らしをするともなると、準備が大変だ。', en: 'When it comes to living alone abroad, there’s a lot to prepare.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'プロの選手＿＿、毎日の練習量も違う。', promptEn: 'Once you’re a pro athlete, even your daily training load is different.', options: ['ともなると', 'ともかく', 'としても'], answer: 0, why: 'Reaching a higher level → ともなると.' },
      { type: 'mcq', prompt: '春に＿＿、桜が咲く。', promptEn: 'When spring comes, the cherry blossoms bloom. (a plain fact)', options: ['なると', 'ともなると', 'ともなれば'], answer: 0, contrast: true, why: 'After に, the plain “when it becomes” → になると. (ともなると follows the noun directly.)' },
      { type: 'fill', prompt: '大学四年生＿＿、就職活動で忙しい。', promptEn: 'Once you’re a fourth-year university student, you’re busy job hunting.', accept: ['ともなると', 'ともなれば', 'にもなると', 'にもなれば'], why: 'A higher stage + ともなると.' },
      { type: 'fill', prompt: '人気の店ともな＿＿、予約なしでは入れない。', promptEn: 'When it comes to a popular restaurant, you can’t get in without a reservation.', accept: ['ると', 'れば'], why: 'ともなると / ともなれば.' },
      { type: 'transform', prompt: '大人になったら、自分の行動に責任を持たなければならない。', instruction: 'Rewrite with ともなると (stress “once you’re an adult”).', accept: ['大人ともなると、自分の行動に責任を持たなければならない。', '大人ともなれば、自分の行動に責任を持たなければならない。'], why: 'Noun + ともなると.' },
    ],
    pretest: { en: 'Once you’re a working adult, the responsibility gets heavier.', accept: ['社会人ともなると、責任も重くなる。', '社会人ともなれば、責任が重くなる。', '社会人ともなると、責任が重くなる。'] },
    sayPrompts: [
      { ja: '「〜ともなると」を使って、年齢や立場が変わると何が変わるか話してください。', en: 'Talk about what changes as your age or position changes, using ともなると.' },
      { ja: 'あなたの町は、ある季節ともなるとどうなりますか。', en: 'What happens in your town when a certain season comes around?' },
    ],
    detect: {
      uses: [/(?:と|に)もな(?:ると|れば|ったら)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.wa-oroka', lang: 'ja', order: 30004, level: 'N1', title: '〜はおろか',
    meaning: 'let alone… / never mind…',
    formation: {
      rule: 'A (the bigger, obvious case) + はおろか + B (the basic case) + も / さえ / すら · usually negative',
      examples: [{ from: '漢字', to: '漢字はおろか、ひらがなも' }, { from: '旅行', to: '旅行はおろか、休むことも' }],
    },
    explanation: {
      en: 'AはおろかB(も / さえ) means “not even B, let alone A”. A is the bigger thing that’s obviously out; B is the basic thing that is surprisingly out too: 漢字はおろか、ひらがなも読めない “I can’t even read hiragana, let alone kanji”. Notice the order is the reverse of English. It’s usually negative and sounds critical or exasperated — essays, news and serious talk. Casually, people say どころか.',
      jaEasy: '「〜はおろか、〜も」は「前の ことは もちろん、もっと かんたんな 後の ことも」と いう いみです。「漢字はおろか、ひらがなも 読めない」。よく 否定と いっしょに 使います。',
    },
    contrasts: [
      { pattern: '〜どころか', meaning: 'let alone / far from — more spoken', note: '' },
      { pattern: '〜はもちろん', meaning: 'of course (neutral, often positive)', note: '' },
    ],
    examples: [
      { ja: '忙しすぎて、旅行はおろか、週末に休むこともできない。', en: 'I’m so busy I can’t even rest on weekends, let alone travel.' },
      { ja: '彼は料理はおろか、お湯を沸かしたこともないそうだ。', en: 'Apparently he’s never even boiled water, let alone cooked.' },
      { ja: 'その村には、コンビニはおろか、自動販売機さえない。', en: 'That village doesn’t even have a vending machine, never mind a convenience store.' },
      { ja: '事故の後、走ることはおろか、歩くことすらできなかった。', en: 'After the accident I couldn’t even walk, let alone run.' },
    ],
    checks: [
      { type: 'mcq', prompt: '彼は英語＿＿、日本語の手紙も書けない。', promptEn: 'He can’t even write a letter in Japanese, let alone English.', options: ['はおろか', 'をおろか', 'もおろか'], answer: 0, why: 'It’s always はおろか.' },
      { type: 'mcq', prompt: '＿＿はおろか、ひらがなも読めない。', promptEn: 'I can’t even read hiragana, let alone kanji.', options: ['漢字', 'ひらがな', 'カタカナも'], answer: 0, why: 'The bigger, obviously-impossible thing goes before はおろか: 漢字.' },
      { type: 'mcq', prompt: 'この店は、ランチ＿＿、ディナーもおいしい。', promptEn: 'This restaurant’s lunch is good, of course, and so is its dinner.', options: ['はもちろん', 'はおろか', 'をおろか'], answer: 0, contrast: true, why: 'Positive → はもちろん. はおろか is for negative, critical statements.' },
      { type: 'fill', prompt: '彼は料理はおろか、お湯を沸かしたこと＿＿ない。', promptEn: 'He’s never even boiled water, let alone cooked.', accept: ['も', 'さえ', 'すら'], why: 'AはおろかBも / さえ / すら + negative.' },
      { type: 'fill', prompt: 'その村には、コンビニはおろか、自動販売機＿＿ない。', promptEn: 'That village doesn’t even have a vending machine, never mind a convenience store.', accept: ['も', 'さえ', 'すら'], why: 'The basic thing + も / さえ / すら.' },
      { type: 'transform', prompt: '彼は漢字どころか、ひらがなも書けない。', instruction: 'Rewrite with はおろか (more formal).', accept: ['彼は漢字はおろか、ひらがなも書けない。', '彼は漢字はおろか、ひらがなさえ書けない。', '彼は漢字はおろか、ひらがなすら書けない。'], why: 'どころか → はおろか.' },
    ],
    pretest: { en: 'I can’t even read hiragana, let alone kanji.', accept: ['漢字はおろか、ひらがなも読めない。', '漢字はおろか、ひらがなさえ読めない。', '漢字はおろか、ひらがなすら読めない。'] },
    sayPrompts: [
      { ja: '忙しくて「〜はおろか、〜もできない」ことを話してください。', en: 'Talk about how busy you are with はおろか…も.' },
      { ja: '昔の自分は「〜はおろか、〜も」できなかった、ということを話してください。', en: 'Talk about something you couldn’t even do in the past, with はおろか.' },
    ],
    detect: {
      uses: [/はおろか/.source],
      mistakes: [
        { re: /[をも]おろか/.source, note: 'It’s always はおろか.', sample: '彼は英語をおろか、日本語も話せない。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.sura', lang: 'ja', order: 30005, level: 'N1', title: '〜すら',
    meaning: 'even (something as basic as)… — written, emphatic',
    formation: {
      rule: 'noun + すら (replaces が / を) · other particles stay: にすら, ですら · usually with a negative',
      examples: [{ from: '名前', to: '名前すら知らない' }, { from: '先生', to: '先生ですら' }, { from: '時間', to: '食べる時間すらない' }],
    },
    explanation: {
      en: 'すら means “even”, naming the most basic or extreme example to show how far something goes: 疲れて、立つことすらできない “I’m so tired I can’t even stand”. It replaces が and を but follows other particles (彼にすら言っていない). With people, ですら is common: 先生ですら分からなかった. It overlaps with さえ but is more written and emphatic, and it’s mostly negative — it has no “as long as” use like さえ〜ば.',
      jaEasy: '「すら」は「さえ」と にていて、「いちばん かんたんな こと（いちばん 〜な 人）も」と いう いみです。「名前すら 知らない」。書き言葉で、否定が 多いです。',
    },
    contrasts: [
      { pattern: '〜さえ〜ば', meaning: 'as long as (すら can’t do this)', note: '' },
      { pattern: '〜も', meaning: 'even / also — everyday', note: '' },
    ],
    examples: [
      { ja: '忙しくて、昼ご飯を食べる時間すらなかった。', en: 'I was so busy I didn’t even have time for lunch.' },
      { ja: '隣に住んでいる人の名前すら知らない。', en: 'I don’t even know the name of the person next door.' },
      { ja: 'この問題は、先生ですら解けなかった。', en: 'Even the teacher couldn’t solve this problem.' },
      { ja: '疲れすぎて、話すことすら面倒だ。', en: 'I’m so tired that even talking is a hassle.' },
    ],
    checks: [
      { type: 'mcq', prompt: '彼は、親に＿＿本当のことを言っていない。', promptEn: 'He hasn’t even told his parents the truth.', options: ['すら', 'をすら', 'がすら'], answer: 0, why: 'After に, just add すら: 親にすら.' },
      { type: 'mcq', prompt: '日本に十年住んでいる彼＿＿、この漢字は読めなかった。', promptEn: 'Even he, who’s lived in Japan ten years, couldn’t read this kanji.', options: ['ですら', 'をすら', 'にすらは'], answer: 0, why: 'With people → ですら.' },
      { type: 'mcq', prompt: 'この薬＿＿飲めば、すぐ治りますよ。', promptEn: 'As long as you take this medicine, you’ll get better quickly.', options: ['さえ', 'すら', 'ですら'], answer: 0, contrast: true, why: '“As long as” → さえ〜ば. すら has no such use.' },
      { type: 'fill', prompt: '疲れすぎて、立つこと＿＿できない。', promptEn: 'I’m so tired I can’t even stand. (written, emphatic — not さえ or も)', accept: ['すら'], alsoOk: ['さえ', 'も'], why: 'The most basic thing + すら + negative.' },
      { type: 'fill', prompt: 'この問題は、専門家＿＿答えられないだろう。', promptEn: 'Even experts probably couldn’t answer this. (written, emphatic — not さえ or でも)', accept: ['ですら', 'にすら'], alsoOk: ['でさえ', 'にさえ', 'でも'], why: 'People + ですら (or にすら with a potential verb).' },
      { type: 'transform', prompt: '時間がなくて、メールを読むこともできなかった。', instruction: 'Stress “not even” with すら.', accept: ['時間がなくて、メールを読むことすらできなかった。', '時間がなくて、メールすら読めなかった。'], alsoOk: ['時間がなくて、メールを読むことさえできなかった。', '時間がなくて、メールさえ読めなかった。'], why: 'も → すら.' },
    ],
    pretest: { en: 'I don’t even know my neighbour’s name.', accept: ['隣の人の名前すら知らない。', '隣に住んでいる人の名前すら知らない。', '隣の人の名前すら知りません。'] },
    sayPrompts: [
      { ja: '忙しくて「〜すらできなかった」日のことを話してください。', en: 'Talk about a day so busy you couldn’t even do something basic.' },
      { ja: '「〜ですら難しい」と思うことは何ですか。', en: 'What do you think is hard even for experts?' },
    ],
    detect: {
      uses: [/(?<!すら)すら(?!すら|り|っと)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.made-mo-nai', lang: 'ja', order: 30006, level: 'N1', title: '〜までもない',
    meaning: 'there’s no need to (go as far as)… / it goes without saying',
    formation: {
      rule: 'dictionary form + までもない · 〜までもなく · set phrase: 言うまでもなく (needless to say)',
      examples: [{ from: '言う', to: '言うまでもない' }, { from: '調べる', to: '調べるまでもない' }, { from: '行く', to: '行くまでもない' }],
    },
    explanation: {
      en: 'までもない says an action isn’t necessary because the matter is too simple or obvious: わざわざ行くまでもない “No need to go all the way there”. 言うまでもなく “needless to say” is a set phrase in speeches and writing: 言うまでもなく、健康が一番大切だ. Compare 〜なくてもいい (just “don’t have to”); までもない adds “it’s so obvious / minor that…”.',
      jaEasy: '「〜までもない」は「かんたんな ことなので、〜する ひつようは ない」と いう いみです。「言うまでもない」は「みんな 知って いる」と いう いみです。',
    },
    contrasts: [
      { pattern: '〜なくてもいい', meaning: 'don’t have to (neutral)', note: '' },
      { pattern: '〜ことはない', meaning: 'no need to (reassuring)', note: '' },
    ],
    examples: [
      { ja: 'それくらいのことなら、先生に聞くまでもないよ。', en: 'For something that simple, there’s no need to ask the teacher.' },
      { ja: '言うまでもなく、安全が一番大切です。', en: 'Needless to say, safety comes first.' },
      { ja: '小さな傷だから、病院に行くまでもない。', en: 'It’s just a small cut — no need to go to the hospital.' },
      { ja: '結果は見るまでもなく分かっていた。', en: 'I knew the result without even having to look.' },
    ],
    checks: [
      { type: 'mcq', prompt: '＿＿までもなく、彼はこのチームで一番の選手だ。', promptEn: 'Needless to say, he’s the best player on this team.', options: ['言う', '言った', '言わない'], answer: 0, why: 'Dictionary form: 言うまでもなく.' },
      { type: 'mcq', prompt: '明日は休みだから、早く＿＿いい。', promptEn: 'Tomorrow’s a day off, so I don’t have to get up early.', options: ['起きなくても', '起きるまでもなく', '起きるまでも'], answer: 0, contrast: true, why: 'Plain “don’t have to” → なくてもいい.' },
      { type: 'fill', prompt: 'この程度の問題なら、辞書で調べるまでも＿＿。', promptEn: 'For a problem this easy, there’s no need to look it up.', accept: ['ない', 'ありません', 'ないよ', 'ないね'], why: '調べるまでもない — too easy to bother.' },
      { type: 'fill', prompt: '言う＿＿なく、試験の前日はしっかり寝たほうがいい。', promptEn: 'Needless to say, you should sleep well the night before an exam.', accept: ['までも'], why: 'Set phrase: 言うまでもなく.' },
      { type: 'transform', prompt: 'わざわざ電話する必要はない。メールで十分だ。', instruction: 'Rewrite with までもない.', accept: ['わざわざ電話するまでもない。メールで十分だ。', '電話するまでもない。メールで十分だ。'], why: '必要はない → までもない.' },
    ],
    pretest: { en: 'Needless to say, safety comes first.', accept: ['言うまでもなく、安全が一番大切です。', '言うまでもなく、安全が一番だ。', '言うまでもなく、安全第一です。'] },
    sayPrompts: [
      { ja: '「言うまでもなく」を使って、あなたにとって一番大切なことを話してください。', en: 'Using 言うまでもなく, say what matters most to you.' },
      { ja: '「わざわざ〜するまでもない」と思うことを教えてください。', en: 'Tell me something you think isn’t worth the trouble of doing.' },
    ],
    detect: {
      uses: [/(?<!いつ|どこ|今|これ|それ)までも(?:な|ありません)/.source],
      mistakes: [
        { re: /たまでもな/.source, note: 'Use the dictionary form: 言うまでもない.', sample: '言ったまでもない。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.zu-jimai', lang: 'ja', order: 30007, level: 'N1', title: '〜ずじまい',
    meaning: 'ended up never doing it — a missed chance',
    formation: {
      rule: 'ない-stem + ずじまい (行かない → 行かずじまい) · する → せずじまい · 〜ずじまいだった / 〜ずじまいで終わった',
      examples: [{ from: '行く', to: '行かずじまい' }, { from: '会える', to: '会えずじまい' }, { from: 'する', to: 'せずじまい' }],
    },
    explanation: {
      en: 'ずじまい says you meant to do something, but the chance passed and it never happened — with a note of regret: 京都に住んでいたのに、金閣寺には行かずじまいだった “I lived in Kyoto, but never ended up going to Kinkakuji”. It’s common when talking about trips, study abroad or school days. する becomes せずじまい. Plain 〜なかった is just a fact without the “missed chance” feeling.',
      jaEasy: '「〜ずじまい」は「する つもりだったのに、けっきょく しないで 終わった」と いう いみです。ざんねんな 気持ちが あります。「する」は「せずじまい」です。',
    },
    contrasts: [
      { pattern: '〜なかった', meaning: 'just “didn’t”', note: '' },
      { pattern: '〜ずに', meaning: 'without doing', note: '' },
    ],
    examples: [
      { ja: '三年も大阪にいたのに、通天閣には行かずじまいだった。', en: 'I was in Osaka three whole years but never got around to Tsutenkaku.' },
      { ja: '忙しくて、結局彼女には会えずじまいだった。', en: 'I was so busy I ended up never seeing her.' },
      { ja: '買った本を、読まずじまいで捨ててしまった。', en: 'I threw out the book I’d bought without ever reading it.' },
      { ja: '気になっていたけど、理由は聞けずじまいだった。', en: 'I was curious, but I never got to ask why.' },
    ],
    checks: [
      { type: 'mcq', prompt: '留学中に一度は富士山に登りたかったが、結局＿＿だった。', promptEn: 'I wanted to climb Mt Fuji at least once while studying abroad, but never ended up doing it.', options: ['登らずじまい', '登るじまい', '登りずじまい'], answer: 0, why: 'ない-stem + ずじまい: 登らない → 登らずじまい.' },
      { type: 'mcq', prompt: '準備はしていたのに、発表は＿＿で終わった。', promptEn: 'I’d prepared, but in the end I never got to give the presentation.', options: ['できずじまい', 'しずじまい', 'できないじまい'], answer: 0, why: 'できない → できずじまい. (する is せずじまい, never しずじまい.)' },
      { type: 'mcq', prompt: '朝ご飯を＿＿、学校に行った。', promptEn: 'I went to school without eating breakfast.', options: ['食べずに', '食べずじまいで', '食べずじまい'], answer: 0, contrast: true, why: '“Without doing” → ずに. ずじまい is a missed chance that never came back.' },
      { type: 'fill', prompt: 'せっかく買った服なのに、一度も着＿＿だった。', promptEn: 'I bought those clothes, but never ended up wearing them once.', accept: ['ずじまい'], why: '着ない → 着ずじまい.' },
      { type: 'fill', prompt: '忙しくて、結局、旅行の計画は実行＿＿で終わった。', promptEn: 'I was so busy that the trip plan was never carried out in the end.', accept: ['せずじまい', 'されずじまい'], why: 'する → せずじまい (passive: されずじまい).' },
      { type: 'transform', prompt: '彼にお礼を言いたかったが、結局言えなかった。', instruction: 'Rewrite with ずじまい.', accept: ['彼にお礼を言いたかったが、結局言えずじまいだった。', '彼にお礼を言いたかったが、言えずじまいだった。', '結局、彼にお礼を言えずじまいだった。'], why: '言えなかった → 言えずじまいだった.' },
    ],
    pretest: { en: 'I lived in Kyoto, but I never ended up going to Kinkakuji.', accept: ['京都に住んでいたのに、金閣寺には行かずじまいだった。', '京都に住んでいたが、金閣寺には行かずじまいだった。', '京都に住んでいたけど、金閣寺には行かずじまいだった。'] },
    sayPrompts: [
      { ja: '学生時代や旅行で、「〜ずじまい」だったことを話してください。', en: 'Talk about something you never got around to doing at school or on a trip.' },
      { ja: '今年、やりたかったのに「〜ずじまい」になりそうなことは何ですか。', en: 'What did you want to do this year that you may never get around to?' },
    ],
    detect: {
      uses: [/ずじまい/.source],
      mistakes: [
        { re: /しずじまい/.source, note: 'する → せずじまい.', sample: '結局、何もしずじまいだった。' },
        { re: /ないじまい/.source, note: 'Use ず: 行かずじまい.', sample: '行かないじまいだった。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.wo-yoso-ni', lang: 'ja', order: 30008, level: 'N1', title: '〜をよそに',
    meaning: 'ignoring / regardless of (others’ worry, opposition)',
    formation: {
      rule: 'noun + をよそに · nouns are usually feelings or reactions: 心配 / 反対 / 期待 / 不安',
      examples: [{ from: '親の心配', to: '親の心配をよそに' }, { from: '周囲の反対', to: '周囲の反対をよそに' }],
    },
    explanation: {
      en: 'をよそに means acting while ignoring something that should matter — usually other people’s worry, opposition or expectations: 親の心配をよそに、彼は一人で旅に出た “Ignoring his parents’ worries, he set off alone”. It often carries a hint of criticism or surprise. The noun is almost always a feeling or reaction (心配, 反対, 不安, 期待). Compare にもかかわらず, a neutral “despite” that also works with facts like the weather.',
      jaEasy: '「〜をよそに」は「ほかの 人の 心配や 反対を 気に しないで」と いう いみです。「親の 心配をよそに、彼は 一人で 旅に 出た」。',
    },
    contrasts: [
      { pattern: '〜にもかかわらず', meaning: 'despite (neutral, also facts)', note: '' },
      { pattern: '〜を気にせず', meaning: 'without minding (plain)', note: '' },
    ],
    examples: [
      { ja: '家族の心配をよそに、彼女は会社を辞めて世界一周の旅に出た。', en: 'Ignoring her family’s worries, she quit her job and set off around the world.' },
      { ja: '住民の反対をよそに、工事は進められた。', en: 'The construction went ahead despite the residents’ opposition.' },
      { ja: '周りの期待をよそに、彼はあっさり引退を決めた。', en: 'Defying everyone’s expectations, he casually decided to retire.' },
      { ja: '試験前の緊張をよそに、弟はゲームに夢中だ。', en: 'Oblivious to the pre-exam tension, my little brother is absorbed in his games.' },
    ],
    checks: [
      { type: 'mcq', prompt: '医者の注意＿＿、父はまたたばこを吸い始めた。', promptEn: 'Ignoring the doctor’s warning, my father started smoking again.', options: ['をよそに', 'によそに', 'のよそに'], answer: 0, why: 'Always をよそに.' },
      { type: 'mcq', prompt: '大雨＿＿、試合は予定通り行われた。', promptEn: 'Despite the heavy rain, the match went ahead as planned. (neutral fact)', options: ['にもかかわらず', 'をよそに', 'とあって'], answer: 0, contrast: true, why: 'A neutral fact like weather → にもかかわらず. をよそに is for ignoring people’s feelings.' },
      { type: 'fill', prompt: '親の心配＿＿よそに、彼は一人で海外へ行った。', promptEn: 'Ignoring his parents’ worries, he went abroad alone.', accept: ['を'], why: 'The set form is をよそに.' },
      { type: 'fill', prompt: 'みんなの心配を＿＿に、本人は平気な顔をしている。', promptEn: 'Oblivious to everyone’s worry, he himself looks totally unbothered.', accept: ['よそ'], why: '心配をよそに.' },
      { type: 'transform', prompt: '親が心配していたが、彼は気にせず一人で旅に出た。', instruction: 'Rewrite with 〜をよそに.', accept: ['親の心配をよそに、彼は一人で旅に出た。', '親の心配をよそに、彼は一人旅に出た。'], why: 'Feeling noun + をよそに.' },
    ],
    pretest: { en: 'Ignoring his parents’ worries, he set off traveling alone.', accept: ['親の心配をよそに、彼は一人で旅に出た。', '両親の心配をよそに、彼は一人で旅に出た。', '親の心配をよそに、彼は一人旅に出た。'] },
    sayPrompts: [
      { ja: '周りの反対や心配をよそに、何かをした人の話をしてください。', en: 'Tell me about someone who did something despite others’ opposition or worry.' },
      { ja: 'ニュースのように、「〜をよそに」で一文作ってください。', en: 'Make a news-style sentence with をよそに.' },
    ],
    detect: {
      uses: [/をよそに/.source],
      mistakes: [
        { re: /[にの]よそに/.source, note: 'It’s always をよそに.', sample: '親の反対によそに、結婚した。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.yogi-naku', lang: 'ja', order: 30009, level: 'N1', title: '〜を余儀なくされる',
    meaning: 'be forced to (by circumstances) — news style',
    formation: {
      rule: 'noun (usually a する-noun) + を余儀なくされる · 中止 / 延期 / 変更 / 避難 / 撤退 · active: 〜を余儀なくさせる',
      examples: [{ from: '中止', to: '中止を余儀なくされた' }, { from: '避難', to: '避難を余儀なくされた' }, { from: '変更', to: '変更を余儀なくされる' }],
    },
    explanation: {
      en: 'を余儀なくされる says circumstances beyond anyone’s control forced something: 台風のため、イベントは中止を余儀なくされた “Because of the typhoon, the event had to be cancelled”. It’s a staple of news and business, used with する-nouns like 中止, 延期, 変更, 避難. It’s formal — in conversation say 〜しなければならなくなった or 〜せざるを得なかった.',
      jaEasy: '「〜を余儀なくされる」は「（天気や 事情の せいで）しかたなく 〜しなければ ならなく なった」と いう いみです。ニュースで よく 使います。',
    },
    contrasts: [
      { pattern: '〜ざるを得ない', meaning: 'have no choice but to (your own judgment)', note: '' },
      { pattern: '〜なければならない', meaning: 'have to (plain)', note: '' },
    ],
    examples: [
      { ja: '台風の影響で、花火大会は中止を余儀なくされた。', en: 'Because of the typhoon, the fireworks festival had to be cancelled.' },
      { ja: '大雨により、多くの住民が避難を余儀なくされた。', en: 'Heavy rain forced many residents to evacuate.' },
      { ja: '資金不足のため、計画は大幅な変更を余儀なくされた。', en: 'Due to a lack of funds, the plan had to be changed drastically.' },
      { ja: '彼はけがで、長期の休養を余儀なくされている。', en: 'Because of an injury, he’s been forced to take a long break.' },
    ],
    checks: [
      { type: 'mcq', prompt: '大雪のため、電車は運転の見合わせを＿＿。', promptEn: 'Because of the heavy snow, the trains were forced to suspend service.', options: ['余儀なくされた', '余儀なくした', '余儀なかった'], answer: 0, why: 'Forced by circumstances → passive: 余儀なくされた.' },
      { type: 'mcq', prompt: 'お金がないので、旅行はあきらめ＿＿。', promptEn: 'I don’t have the money, so I have no choice but to give up on the trip. (my own judgment)', options: ['ざるを得ない', 'を余儀なくされる', '余儀なくされる'], answer: 0, contrast: true, why: 'Your own reluctant decision → ざるを得ない.' },
      { type: 'fill', prompt: '選手のけがにより、チームは作戦の変更を＿＿された。', promptEn: 'Because of the player’s injury, the team was forced to change its strategy.', accept: ['余儀なく', 'よぎなく'], why: '〜を余儀なくされた.' },
      { type: 'fill', prompt: '地震の影響で、工場は一時停止＿＿余儀なくされた。', promptEn: 'Because of the earthquake, the factory was forced to shut down temporarily.', accept: ['を'], why: 'Noun + を + 余儀なくされる.' },
      { type: 'transform', prompt: '台風のため、試合を中止しなければならなくなった。', instruction: 'Rewrite in news style with を余儀なくされた.', accept: ['台風のため、試合は中止を余儀なくされた。', '台風のため、試合の中止を余儀なくされた。'], why: '中止しなければならなくなった → 中止を余儀なくされた.' },
    ],
    pretest: { en: 'Because of the typhoon, the event had to be cancelled.', accept: ['台風のため、イベントは中止を余儀なくされた。', '台風の影響で、イベントは中止を余儀なくされた。', '台風で、イベントは中止を余儀なくされた。'] },
    sayPrompts: [
      { ja: '最近のニュースから、「〜を余儀なくされた」ことを一つ伝えてください。', en: 'Report one thing from recent news that was forced by circumstances.' },
      { ja: '事情で予定を変えなければならなかった経験を、ニュースのように話してください。', en: 'Describe, news-style, a time circumstances forced you to change plans.' },
    ],
    detect: {
      uses: [/(?:余儀|よぎ)なく/.source],
      mistakes: [
        { re: /余儀なくした/.source, note: 'Say 〜を余儀なくされた (or 〜を余儀なくさせた).', sample: '大雨で、中止を余儀なくした。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.beku', lang: 'ja', order: 30010, level: 'N1', title: '〜べく',
    meaning: 'in order to (a firm purpose) — formal',
    formation: {
      rule: 'dictionary form + べく · する → すべく (or するべく) · the main clause can’t be a request or command',
      examples: [{ from: '解決する', to: '解決すべく' }, { from: '確かめる', to: '確かめるべく' }, { from: 'かなえる', to: 'かなえるべく' }],
    },
    explanation: {
      en: 'べく is a formal “in order to”, for a determined purpose: 夢をかなえるべく、彼は上京した “To make his dream come true, he moved to Tokyo”. する usually becomes すべく. You’ll meet it in news, speeches and company statements: 問題を解決すべく、全力を尽くします. The main clause can’t be a request or command. In conversation, use ために. Don’t confuse it with べき “should”, or with the adverb なるべく “as much as possible”.',
      jaEasy: '「〜べく」は「〜ために」の かたい 言い方で、強い 目的を 言います。「する」は「すべく」に なります。ニュースや スピーチで 使います。',
    },
    contrasts: [
      { pattern: '〜ために', meaning: 'in order to (neutral)', note: '' },
      { pattern: '〜べきだ', meaning: 'should (obligation)', note: '' },
    ],
    examples: [
      { ja: '夢をかなえるべく、彼は十八歳で上京した。', en: 'To make his dream come true, he moved to Tokyo at eighteen.' },
      { ja: '被災地を支援すべく、多くのボランティアが集まった。', en: 'Many volunteers gathered to support the disaster area.' },
      { ja: '新しい市場を開拓すべく、社員を海外に派遣した。', en: 'The company sent staff abroad to open up new markets.' },
      { ja: '真相を確かめるべく、記者は現地に向かった。', en: 'The reporter headed to the scene to find out the truth.' },
    ],
    checks: [
      { type: 'mcq', prompt: '問題を早く解決＿＿、専門家チームが作られた。', promptEn: 'An expert team was set up to solve the problem quickly.', options: ['すべく', 'すべき', 'しべく'], answer: 0, why: 'する → すべく (purpose). すべき = should.' },
      { type: 'mcq', prompt: '健康の＿＿、毎朝走っている。', promptEn: 'I run every morning for my health. (everyday)', options: ['ために', 'べく', 'すべく'], answer: 0, contrast: true, why: 'Noun + の + ために. べく follows verbs only.' },
      { type: 'mcq', prompt: '約束は守る＿＿だ。', promptEn: 'You should keep your promises.', options: ['べき', 'べく', 'ために'], answer: 0, contrast: true, why: '“Should” → べきだ.' },
      { type: 'fill', prompt: 'オリンピックに出場す＿＿、毎日厳しい練習を続けている。', promptEn: 'He keeps training hard every day in order to compete in the Olympics. (formal)', accept: ['べく', 'るべく'], why: '出場すべく / 出場するべく.' },
      { type: 'fill', prompt: '事故の原因を調べる＿＿、警察は現場を詳しく調査した。', promptEn: 'To find the cause of the accident, the police examined the scene closely. (formal — not ために)', accept: ['べく'], why: 'Dictionary form + べく.' },
      { type: 'transform', prompt: '医者になるために、彼は毎日勉強している。', instruction: 'Rewrite with べく (formal).', accept: ['医者になるべく、彼は毎日勉強している。'], why: 'ために → べく.' },
    ],
    pretest: { en: 'To make his dream come true, he moved to Tokyo.', accept: ['夢をかなえるべく、彼は上京した。', '夢をかなえるべく、彼は東京に引っ越した。', '夢を実現すべく、彼は上京した。'] },
    sayPrompts: [
      { ja: 'スピーチのように、「〜べく、〜」で自分の目標と努力を話してください。', en: 'Speech-style, talk about a goal and what you’re doing for it, with べく.' },
      { ja: '会社や国が何かの目的で行ったことを、ニュースのように「〜べく」で伝えてください。', en: 'Report, news-style, something a company or country did for a purpose, using べく.' },
    ],
    detect: {
      uses: [/すべく/.source, /[^なか\s、。]るべく/.source, /になるべく[、,]/.source],
      mistakes: [
        { re: /しべく/.source, note: 'する → すべく (or するべく).', sample: '解決しべく努力する。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.n-bakari', lang: 'ja', order: 30011, level: 'N1', title: '〜んばかり',
    meaning: 'as if about to… / all but (saying)…',
    formation: {
      rule: 'ない-stem + んばかり (泣かない → 泣かんばかり) · する → せんばかり · 〜んばかりに + verb · 〜んばかりの + noun',
      examples: [{ from: '泣く', to: '泣かんばかり' }, { from: '言う', to: '言わんばかり' }, { from: 'あふれる', to: 'あふれんばかり' }],
    },
    explanation: {
      en: 'んばかり describes something that looks just about to happen, though it doesn’t quite: 泣かんばかりに頼んだ “begged, practically in tears”. The most common uses are 言わんばかりの顔 “a look that all but said…” and あふれんばかりの笑顔 “a beaming, overflowing smile”. It’s a vivid, written way to describe other people, not yourself. Compare 〜そうだ (looks likely), which is neutral and everyday.',
      jaEasy: '「〜んばかり」は「今にも 〜しそうな ほど」と いう いみです。「泣かんばかりに たのんだ」「早く 帰れと 言わんばかりの 顔」。書き言葉です。',
    },
    contrasts: [
      { pattern: '〜そうだ（様子）', meaning: 'looks likely (everyday)', note: '' },
      { pattern: '〜ばかり', meaning: 'only / just', note: '' },
    ],
    examples: [
      { ja: '彼女は泣かんばかりに「助けて」と頼んだ。', en: 'She begged for help, practically in tears.' },
      { ja: '店員は早く帰れと言わんばかりの態度だった。', en: 'The clerk’s attitude all but said, “Hurry up and leave.”' },
      { ja: '優勝が決まると、会場は割れんばかりの拍手に包まれた。', en: 'When the win was decided, the venue erupted in thunderous applause.' },
      { ja: '子どもは飛び上がらんばかりに喜んだ。', en: 'The child was so happy he practically jumped for joy.' },
    ],
    checks: [
      { type: 'mcq', prompt: '彼は「お前のせいだ」と＿＿の顔で私を見た。', promptEn: 'He looked at me with a face that all but said, “It’s your fault.”', options: ['言わんばかり', '言うばかり', '言ったばかり'], answer: 0, why: '言わない → 言わんばかり.' },
      { type: 'mcq', prompt: '空が暗い。今にも雨が＿＿だ。', promptEn: 'The sky is dark. It looks like it’ll rain any minute. (everyday)', options: ['降りそう', '降らんばかり', '降るばかり'], answer: 0, contrast: true, why: 'Everyday “looks like” → 降りそうだ.' },
      { type: 'fill', prompt: '合格の知らせに、母は泣か＿＿に喜んだ。', promptEn: 'At the news I’d passed, my mother was so happy she was almost in tears.', accept: ['んばかり'], why: '泣かんばかりに.' },
      { type: 'fill', prompt: '舞台の上の彼女は、あふれ＿＿の笑顔を見せた。', promptEn: 'On stage she gave a beaming, overflowing smile.', accept: ['んばかり'], why: 'あふれる → あふれんばかりの.' },
      { type: 'transform', prompt: '彼は今にも怒り出しそうな顔をしていた。', instruction: 'Rewrite with んばかり.', accept: ['彼は今にも怒り出さんばかりの顔をしていた。', '彼は怒り出さんばかりの顔をしていた。'], why: '怒り出しそうな → 怒り出さんばかりの.' },
    ],
    pretest: { en: 'She begged, practically in tears.', accept: ['彼女は泣かんばかりに頼んだ。', '彼女は泣かんばかりにお願いした。', '泣かんばかりに頼んだ。'] },
    sayPrompts: [
      { ja: '「〜と言わんばかりの顔」をされた経験を話してください。', en: 'Talk about a time someone gave you a look that all but said something.' },
      { ja: '誰かがとても喜んだ様子を、「〜んばかりに」で描写してください。', en: 'Describe someone who was overjoyed, using んばかりに.' },
    ],
    detect: {
      uses: [/(?:[あたなまらわがばえけせてねめれべ]|(?<![みや])か)んばかり/.source, /[出返話渡貸押消倒落]さんばかり/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.te-yamanai', lang: 'ja', order: 30012, level: 'N1', title: '〜てやまない',
    meaning: 'never stop (hoping, loving…) — deeply and always',
    formation: {
      rule: 'て-form + やまない / やみません · feeling verbs only: 願う, 祈る, 愛する, 期待する, 尊敬する · speeches and letters',
      examples: [{ from: '願う', to: '願ってやまない' }, { from: '愛する', to: '愛してやまない' }, { from: '祈る', to: '祈ってやみません' }],
    },
    explanation: {
      en: 'てやまない expresses a deep, lasting feeling you can’t stop having: 皆様のご健康を願ってやみません “I sincerely wish you all good health”. It only goes with feeling verbs (願う, 祈る, 期待する, 尊敬する, 愛する) and appears in speeches, letters and essays — or in dramatic phrases like 愛してやまない作品 “a work I love endlessly”. It’s usually the speaker’s own feeling, though 〜が愛してやまない + noun also describes others. For ordinary “keep doing”, use 〜続ける.',
      jaEasy: '「〜てやまない」は「心から ずっと 〜と 思って いる」と いう いみです。「願う」「祈る」「愛する」などと いっしょに、スピーチや 手紙で 使います。',
    },
    contrasts: [
      { pattern: '〜続ける・〜続く', meaning: 'keep doing / keep happening (any action)', note: '' },
      { pattern: '〜てたまらない', meaning: 'unbearably… (everyday; often physical feelings)', note: '' },
    ],
    examples: [
      { ja: '皆様のご健康とご活躍を、心より願ってやみません。', en: 'I sincerely wish you all good health and success.' },
      { ja: '被災地の一日も早い復興を祈ってやまない。', en: 'I pray for the swift recovery of the disaster area.' },
      { ja: '彼が愛してやまないのは、生まれ故郷の海だ。', en: 'What he loves above all is the sea of his hometown.' },
      { ja: '新しい監督のこれからの活躍を期待してやまない。', en: 'I eagerly look forward to the new director’s future work.' },
    ],
    checks: [
      { type: 'mcq', prompt: '卒業生の皆さんの幸せを、心から＿＿。', promptEn: 'I wish you graduates every happiness from the bottom of my heart. (speech)', options: ['願ってやみません', '願ってやめません', '願いやみません'], answer: 0, why: 'て-form + やみません (止む, not やめる).' },
      { type: 'mcq', prompt: '雨が三日間降り＿＿。', promptEn: 'It kept raining for three days.', options: ['続いた', 'てやまなかった', 'ってやまなかった'], answer: 0, contrast: true, why: 'An ordinary action continuing → 降り続いた. てやまない is only for feelings.' },
      { type: 'fill', prompt: '私は、この町の未来を信じ＿＿。', promptEn: 'I never stop believing in this town’s future. (speech)', accept: ['てやまない', 'てやみません'], why: '信じて + やまない.' },
      { type: 'fill', prompt: '多くの人が愛して＿＿名作だ。', promptEn: 'It’s a masterpiece that many people love endlessly.', accept: ['やまない'], why: '愛してやまない + noun.' },
      { type: 'transform', prompt: '皆様の成功を心から願っています。', instruction: 'Make it a formal speech line with てやみません.', accept: ['皆様の成功を心から願ってやみません。', '皆様のご成功を心から願ってやみません。', '皆様の成功を心より願ってやみません。'], why: '願っています → 願ってやみません.' },
    ],
    pretest: { en: 'I sincerely wish everyone good health. (speech)', accept: ['皆様のご健康を心より願ってやみません。', '皆様の健康を心から願ってやみません。', '皆さんの健康を願ってやみません。'] },
    sayPrompts: [
      { ja: '卒業式や結婚式のスピーチの最後の一言を、「〜てやみません」で言ってください。', en: 'Give the closing line of a graduation or wedding speech with てやみません.' },
      { ja: 'あなたが「愛してやまない」ものは何ですか。', en: 'What is something you love endlessly?' },
    ],
    detect: {
      uses: [/[てで]や(?:まない|みません|まなかった|まず)/.source],
      mistakes: [
        { re: /[てで]やめない/.source, note: 'It’s やまない (止む), not やめない.', sample: '皆様の幸せを願ってやめない。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.ya-ina-ya', lang: 'ja', order: 30013, level: 'N1', title: '〜や否や・〜が早いか',
    meaning: 'the moment… / no sooner had… than…',
    formation: {
      rule: 'dictionary form + や否や (やいなや) / や · dictionary form + が早いか · main clause: a past, sudden action or event',
      examples: [{ from: '鳴る', to: '鳴るや否や' }, { from: '着く', to: '着くが早いか' }, { from: '見る', to: '見るや' }],
    },
    explanation: {
      en: 'や否や (or just や) and が早いか both mean “the instant A happened, B happened”: ベルが鳴るや否や、生徒たちは教室を飛び出した “The second the bell rang, the students dashed out”. Both take the dictionary form even for past events, and they describe actual events — not your plans or requests (use 〜次第 for those). They’re written and narrative; in speech say 〜たとたん or 〜たらすぐ.',
      jaEasy: '「〜や否や」「〜が早いか」は「〜すると すぐに」と いう いみです。前は 辞書形です。物語や ニュースで 使います。話す ときは「〜たとたん」を 使います。',
    },
    contrasts: [
      { pattern: '〜たとたん(に)', meaning: 'just as (spoken, often surprising)', note: '' },
      { pattern: '〜次第', meaning: 'as soon as (future plans, requests)', note: '' },
    ],
    examples: [
      { ja: 'ベルが鳴るや否や、生徒たちは教室を飛び出した。', en: 'The moment the bell rang, the students dashed out of the classroom.' },
      { ja: '彼は家に着くが早いか、ベッドに倒れ込んだ。', en: 'No sooner had he got home than he collapsed onto the bed.' },
      { ja: '新商品は発売されるや否や、売り切れになった。', en: 'The new product sold out the instant it went on sale.' },
      { ja: '子どもは母親の顔を見るや、泣き出した。', en: 'The moment the child saw his mother’s face, he burst into tears.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ドアが＿＿や否や、客が店に押し寄せた。', promptEn: 'The instant the doors opened, customers rushed into the store.', options: ['開く', '開いた', '開いて'], answer: 0, why: 'Dictionary form, even for the past: 開くや否や.' },
      { type: 'mcq', prompt: '詳しいことが分かり＿＿、ご連絡いたします。', promptEn: 'We will contact you as soon as we know the details.', options: ['次第', 'や否や', 'が早いか'], answer: 0, contrast: true, why: 'A future promise → stem + 次第. や否や describes past events.' },
      { type: 'fill', prompt: '彼は電話を切る＿＿、部屋を飛び出していった。', promptEn: 'The instant he hung up, he rushed out of the room. (written)', accept: ['や否や', 'が早いか', 'や', 'やいなや'], why: 'Dictionary form + や否や / が早いか.' },
      { type: 'fill', prompt: 'ニュースを見る＿＿早いか、彼は家を飛び出した。', promptEn: 'No sooner had he seen the news than he ran out of the house.', accept: ['が'], why: 'Set form: が早いか.' },
      { type: 'transform', prompt: '彼は部屋に入ったとたん、窓を開けた。', instruction: 'Rewrite in a written style with や否や.', accept: ['彼は部屋に入るや否や、窓を開けた。', '彼は部屋に入るやいなや、窓を開けた。'], why: '入ったとたん → 入るや否や (dictionary form).' },
    ],
    pretest: { en: 'The moment the bell rang, the students dashed out.', accept: ['ベルが鳴るや否や、生徒たちは教室を飛び出した。', 'ベルが鳴るが早いか、生徒たちは飛び出した。', 'チャイムが鳴るや否や、生徒たちは教室を飛び出した。'] },
    sayPrompts: [
      { ja: '物語のように、「〜や否や」で何かがすぐに起きた場面を描写してください。', en: 'Narrate a scene where something happened instantly, using や否や.' },
      { ja: '何かを聞くや否や、すぐに行動した経験を話してください。', en: 'Talk about a time you acted the instant you heard something.' },
    ],
    detect: {
      uses: [/[うくすつぬむるぐぶ](?:や(?:否|いな)や|や[、,]|が早いか)/.source],
      mistakes: [
        { re: /[たっ](?:や否や|やいなや|が早いか)/.source, note: 'Use the dictionary form: 着くや否や, not 着いたや否や.', sample: '家に着いたや否や、寝てしまった。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.mamire', lang: 'ja', order: 30014, level: 'N1', title: '〜まみれ',
    meaning: 'covered all over in (something messy) / buried in (bad things)',
    formation: {
      rule: 'noun + まみれ (になる / だ / の + noun) · 泥まみれ, 汗まみれ, 血まみれ, ほこりまみれ, 借金まみれ',
      examples: [{ from: '泥', to: '泥まみれ' }, { from: '汗', to: '汗まみれのシャツ' }, { from: '借金', to: '借金まみれ' }],
    },
    explanation: {
      en: 'まみれ means covered all over in something unpleasant, usually wet or sticky: 泥まみれ “covered in mud”, 汗まみれ “drenched in sweat”, 血まみれ “covered in blood”. Figuratively it means buried in bad things: 借金まみれ “drowning in debt”. Compare だらけ (full of — also negative, but broader and works with countable things: 間違いだらけ, 傷だらけ) and ずくめ (all, entirely — neutral or good: いいことずくめ).',
      jaEasy: '「〜まみれ」は、どろや あせなど、きたない ものが 体じゅうに ついて いる ようすです。「どろまみれ」「あせまみれ」。「借金まみれ」のようにも 使います。',
    },
    contrasts: [
      { pattern: '〜だらけ', meaning: 'full of (also countables: 間違いだらけ)', note: '' },
      { pattern: '〜ずくめ', meaning: 'all, entirely (neutral / positive)', note: '' },
    ],
    examples: [
      { ja: '子どもたちは、泥まみれになって遊んでいた。', en: 'The kids were playing, covered head to toe in mud.' },
      { ja: '夏の部活の後は、いつも汗まみれだ。', en: 'After summer club practice I’m always drenched in sweat.' },
      { ja: '倉庫の古い箱はほこりまみれだった。', en: 'The old boxes in the storeroom were thick with dust.' },
      { ja: '彼は借金まみれの生活から抜け出した。', en: 'He escaped a life buried in debt.' },
    ],
    checks: [
      { type: 'mcq', prompt: '雨の中のサッカーで、ユニフォームが泥＿＿になった。', promptEn: 'Playing soccer in the rain, our uniforms got covered in mud.', options: ['まみれ', 'ずくめ', 'っぽく'], answer: 0, why: 'Smeared all over with mud → 泥まみれ.' },
      { type: 'mcq', prompt: '今年は、いいこと＿＿の一年だった。', promptEn: 'This year was nothing but good things.', options: ['ずくめ', 'まみれ', 'っぽい'], answer: 0, contrast: true, why: 'All good things → ずくめ. まみれ is only for messy, bad things.' },
      { type: 'fill', prompt: '雨の中で遊んで、子どもたちは泥＿＿になった。', promptEn: 'Playing in the rain, the kids got covered in mud. (smeared all over — not だらけ)', accept: ['まみれ'], alsoOk: ['だらけ'], why: '泥まみれ.' },
      { type: 'fill', prompt: 'ギャンブルで、彼は借金＿＿になった。', promptEn: 'Gambling left him buried in debt. (not だらけ)', accept: ['まみれ'], alsoOk: ['だらけ'], why: '借金まみれ.' },
      { type: 'transform', prompt: '部屋の古い本に、ほこりがたくさんついていた。', instruction: 'Say it with まみれ.', accept: ['部屋の古い本は、ほこりまみれだった。', '部屋の古い本がほこりまみれだった。', '部屋の古い本は、ほこりまみれになっていた。'], why: 'ほこりがたくさんついている → ほこりまみれ.' },
    ],
    pretest: { en: 'The kids were covered in mud.', accept: ['子どもたちは泥まみれだった。', '子どもたちは泥まみれになっていた。', '子どもたちは泥まみれになった。'] },
    sayPrompts: [
      { ja: '子どものころ、泥まみれや汗まみれになった思い出を話してください。', en: 'Share a childhood memory of getting covered in mud or sweat.' },
      { ja: '「〜まみれ」を使って、大変だった一日を説明してください。', en: 'Describe a rough day using まみれ.' },
    ],
    detect: {
      uses: [/まみれ/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.wo-motte', lang: 'ja', order: 30015, level: 'N1', title: '〜をもって',
    meaning: 'as of (an end point) / by means of — formal',
    formation: {
      rule: 'noun + をもって · end point: 本日をもって (as of today) · means: 書面をもって (in writing) · humble: をもちまして',
      examples: [{ from: '本日', to: '本日をもって' }, { from: '今月末', to: '今月末をもって' }, { from: 'これ', to: 'これをもちまして' }],
    },
    explanation: {
      en: 'をもって is formal Japanese with two uses you’ll meet constantly. With a time, it marks an end point: 本日をもって閉店いたします “We close permanently as of today”. In announcements you’ll hear the humble をもちまして: これをもちまして、式を終了いたします. With a means, it’s “by / with”: 結果は書面をもってお知らせします. Ordinary speech uses で for both: 今日で終わり, メールで知らせる.',
      jaEasy: '「〜をもって」は かたい 言い方です。時間に つくと「〜で 終わり」、方法に つくと「〜で」と いう いみです。アナウンスでは「〜をもちまして」と 言います。',
    },
    contrasts: [
      { pattern: '〜で', meaning: 'plain “as of / by”', note: '' },
      { pattern: '〜によって', meaning: 'by (cause, agent)', note: '' },
    ],
    examples: [
      { ja: '当店は、本日をもって閉店いたします。', en: 'Our store will close permanently as of today.' },
      { ja: 'これをもちまして、本日の説明会を終了いたします。', en: 'With this, we conclude today’s information session.' },
      { ja: '合否の結果は、書面をもってお知らせします。', en: 'We will notify you of the results in writing.' },
      { ja: '田中は三月末をもって退職いたしました。', en: 'Tanaka retired at the end of March.' },
    ],
    checks: [
      { type: 'mcq', prompt: '本日＿＿、受付を終了いたしました。', promptEn: 'Applications closed as of today.', options: ['をもって', 'にもって', 'にとって'], answer: 0, why: 'Formal end point → をもって.' },
      { type: 'mcq', prompt: '今日＿＿夏休みも終わりかあ。', promptEn: 'So summer break ends today, huh. (casual)', options: ['で', 'をもって', 'をもちまして'], answer: 0, contrast: true, why: 'Casual end point → で.' },
      { type: 'fill', prompt: '以上を＿＿、本日の会議を終わります。', promptEn: 'With that, we’ll close today’s meeting.', accept: ['もって', 'もちまして'], why: '以上をもって / 以上をもちまして.' },
      { type: 'fill', prompt: '二十年間続いたこの番組は、今回を＿＿最終回となります。', promptEn: 'This show, which ran for twenty years, ends with this episode.', accept: ['もって', 'もちまして'], why: '今回をもって = as of this time (the end point).' },
      { type: 'transform', prompt: '今日で、このお店は閉店します。', instruction: 'Make it a formal shop announcement with をもって.', accept: ['本日をもって、当店は閉店いたします。', '本日をもちまして、閉店いたします。', '本日をもって閉店いたします。', '本日をもちまして、当店は閉店いたします。'], why: '今日で → 本日をもって.' },
    ],
    pretest: { en: 'We will close as of today. (formal)', accept: ['本日をもって閉店いたします。', '本日をもちまして閉店いたします。', '本日をもって、閉店します。'] },
    sayPrompts: [
      { ja: 'お店やイベントの終わりのアナウンスを、「〜をもちまして」でしてください。', en: 'Make a closing announcement for a shop or event with をもちまして.' },
      { ja: '会社の人の退職を、ていねいに「〜をもって」で知らせてください。', en: 'Politely announce a colleague’s retirement with をもって.' },
    ],
    detect: {
      uses: [/をも(?:って|ちまして)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.ni-itaru-made', lang: 'ja', order: 30016, level: 'N1', title: '〜に至るまで',
    meaning: '(everything) right down to / all the way to…',
    formation: {
      rule: 'noun + に至るまで · often A から B に至るまで · B is the surprising far end of the range',
      examples: [{ from: 'お年寄り', to: '子どもからお年寄りに至るまで' }, { from: '細かい点', to: '細かい点に至るまで' }],
    },
    explanation: {
      en: 'に至るまで stresses how far a range reaches by naming its surprising far end: 子どもからお年寄りに至るまで、みんなに愛されている “Loved by everyone, from children right up to the elderly”. It often pairs with から, and works with details too: 服装から言葉遣いに至るまで注意された “I was told off about everything from my clothes down to how I talk”. Plain まで is the neutral “until / to”.',
      jaEasy: '「〜に至るまで」は「〜まで ぜんぶ」と、はんいの 広さを つよく 言う 言い方です。「子どもから お年寄りに至るまで」。',
    },
    contrasts: [
      { pattern: '〜まで', meaning: 'neutral “until / to”', note: '' },
      { pattern: '〜にわたって', meaning: 'over (a period or area)', note: '' },
    ],
    examples: [
      { ja: 'この歌は、子どもからお年寄りに至るまで、多くの人に愛されている。', en: 'This song is loved by many, from children right up to the elderly.' },
      { ja: '新しい上司は、服装から言葉遣いに至るまで厳しい。', en: 'The new boss is strict about everything, from clothes down to word choice.' },
      { ja: '事件の調査は、細かい点に至るまで行われた。', en: 'The investigation covered even the smallest details.' },
      { ja: '彼の部屋は、机の上から本棚に至るまできれいに整理されている。', en: 'His room is neatly organized, from the desk to the bookshelves.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'この店では、食器から家具＿＿、何でもそろう。', promptEn: 'This shop has everything, from dishes all the way to furniture.', options: ['に至るまで', 'に至って', 'に至り'], answer: 0, why: 'AからBに至るまで — the whole range.' },
      { type: 'mcq', prompt: '昨日は夜十時＿＿仕事をした。', promptEn: 'I worked until ten last night. (plain)', options: ['まで', 'に至るまで', 'に至り'], answer: 0, contrast: true, why: 'A plain time limit → まで.' },
      { type: 'fill', prompt: '赤ちゃんからお年寄りに＿＿まで、町じゅうの人が祭りに参加する。', promptEn: 'Everyone in town, from babies right up to the elderly, joins the festival.', accept: ['至る', 'いたる'], why: 'に至るまで.' },
      { type: 'fill', prompt: '新しい制服は、デザインから素材＿＿まで生徒が決めた。', promptEn: 'The students decided everything about the new uniform, from the design down to the fabric.', accept: ['に至る', 'にいたる'], why: 'AからBに至るまで.' },
      { type: 'transform', prompt: 'この本は、小学生も大人も、みんな楽しめる。', instruction: 'Rewrite with から…に至るまで.', accept: ['この本は、小学生から大人に至るまで、みんな楽しめる。', 'この本は、小学生から大人に至るまで楽しめる。'], why: 'AもBも → AからBに至るまで.' },
    ],
    pretest: { en: 'It’s loved by everyone, from children right up to the elderly.', accept: ['子どもからお年寄りに至るまで、みんなに愛されている。', '子どもからお年寄りに至るまで愛されている。', '子供からお年寄りに至るまで、多くの人に愛されている。'] },
    sayPrompts: [
      { ja: '「〜から〜に至るまで」を使って、好きな店や町を紹介してください。', en: 'Introduce a favourite shop or town using から…に至るまで.' },
      { ja: '厳しい先生や上司について、「〜に至るまで」で話してください。', en: 'Talk about a strict teacher or boss using に至るまで.' },
    ],
    detect: {
      uses: [/に(?:至|いた)るまで/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tari-tomo', lang: 'ja', order: 30017, level: 'N1', title: '〜たりとも',
    meaning: 'not even one (day / yen / second) — a strong negative',
    formation: {
      rule: '一 + counter + たりとも + negative or prohibition · 一日たりとも, 一円たりとも, 一瞬たりとも, 一人たりとも',
      examples: [{ from: '一日', to: '一日たりとも' }, { from: '一円', to: '一円たりとも' }, { from: '一瞬', to: '一瞬たりとも' }],
    },
    explanation: {
      en: 'たりとも, after “one” + a counter, makes a very strong “not even one”: 一日たりとも休まなかった “didn’t take a single day off”, 一瞬たりとも油断できない “can’t let your guard down for even an instant”. It comes with a negative or a prohibition and sounds dramatic — speeches, sports commentary, novels. In conversation, 一日も休まなかった says the same thing plainly.',
      jaEasy: '「一〜たりとも〜ない」は「一つも〜ない」の つよい 言い方です。「一日たりとも 休まなかった」「一円たりとも むだに できない」。',
    },
    contrasts: [
      { pattern: '一〜も〜ない', meaning: 'not even one (plain)', note: '' },
      { pattern: '〜すら', meaning: 'even (the most basic)', note: '' },
    ],
    examples: [
      { ja: '彼は三年間、一日たりとも練習を休まなかった。', en: 'For three years, he didn’t miss practice a single day.' },
      { ja: '試合が終わるまで、一瞬たりとも気を抜くな。', en: 'Don’t relax for even a second until the match is over.' },
      { ja: '税金は一円たりとも無駄にしてはいけない。', en: 'Not a single yen of tax money should be wasted.' },
      { ja: '一人たりとも、この部屋に入れてはならない。', en: 'Not one person is to be let into this room.' },
    ],
    checks: [
      { type: 'mcq', prompt: '一秒＿＿、彼女から目が離せなかった。', promptEn: 'I couldn’t take my eyes off her for a single second.', options: ['たりとも', 'たりして', 'とも'], answer: 0, why: '一 + counter + たりとも + negative.' },
      { type: 'mcq', prompt: 'この水は貴重だから、一滴たりとも＿＿。', promptEn: 'This water is precious, so don’t waste a single drop.', options: ['無駄にするな', '無駄にしよう', '無駄にしたい'], answer: 0, why: 'たりとも needs a negative or prohibition.' },
      { type: 'mcq', prompt: '昨日は忙しくて、一回＿＿休憩できなかった。', promptEn: 'I was so busy yesterday I couldn’t take a single break. (everyday)', options: ['も', 'たりとも', 'すら'], answer: 0, contrast: true, why: 'Plain everyday “not even once” → 一回も.' },
      { type: 'fill', prompt: 'お金がないので、一円＿＿無駄にできない。', promptEn: 'I have no money, so I can’t waste a single yen. (dramatic — not も)', accept: ['たりとも'], alsoOk: ['も'], why: '一円たりとも.' },
      { type: 'fill', prompt: '試合中は、一瞬たり＿＿気を抜いてはいけない。', promptEn: 'During the match, you mustn’t relax for even an instant.', accept: ['とも'], why: '一瞬たりとも.' },
      { type: 'transform', prompt: '彼は一日も学校を休まなかった。', instruction: 'Make it dramatic with たりとも.', accept: ['彼は一日たりとも学校を休まなかった。'], why: '一日も → 一日たりとも.' },
    ],
    pretest: { en: 'He didn’t take a single day off.', accept: ['彼は一日たりとも休まなかった。', '一日たりとも休まなかった。', '彼は一日たりとも休みを取らなかった。'] },
    sayPrompts: [
      { ja: '「一日たりとも〜なかった」と言えるほど続けていることはありますか。', en: 'Is there anything you’ve kept up without missing a single day?' },
      { ja: 'スポーツのコーチになって、「一瞬たりとも〜な」と選手に言ってください。', en: 'As a sports coach, tell your players “Don’t … for even a second!”' },
    ],
    detect: {
      uses: [/たりとも/.source],
      mistakes: [
        { re: /[二三四五六七八九十]+[日円人回秒分滴]たりとも/.source, note: 'たりとも follows “one”: 一日たりとも.', sample: '二日たりとも休まなかった。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.yue', lang: 'ja', order: 30018, level: 'N1', title: '〜ゆえ（に）',
    meaning: 'because of / precisely because — literary',
    formation: {
      rule: 'noun + (の)ゆえ(に) · plain form + がゆえ(に) · 〜ゆえの + noun · それゆえ = therefore',
      examples: [{ from: '若さ', to: '若さゆえの失敗' }, { from: '愛する', to: '愛するがゆえに' }, { from: '人気がある', to: '人気があるがゆえの悩み' }],
    },
    explanation: {
      en: 'ゆえ(に) is a literary “because”: 若さゆえの過ち “a mistake born of youth”. With verbs and adjectives it’s usually がゆえに: 愛するがゆえに、厳しくする “I’m strict precisely because I love you”. それゆえ means “therefore” in essays and arguments. It sounds weighty, so it turns up in writing, speeches, anime and song lyrics — not in ordinary chat, where から, ので or ため do the job.',
      jaEasy: '「〜ゆえ（に）」は「〜から」「〜ため」の かたい 言い方です。名詞には「ゆえ」、動詞や 形容詞には「がゆえに」を よく 使います。',
    },
    contrasts: [
      { pattern: '〜ため(に)', meaning: 'because (neutral, formal)', note: '' },
      { pattern: '〜から', meaning: 'because (everyday)', note: '' },
    ],
    examples: [
      { ja: '若さゆえの失敗は、誰にでもある。', en: 'Everyone makes mistakes born of youth.' },
      { ja: '彼は正直であるがゆえに、損をすることも多い。', en: 'Precisely because he’s honest, he often loses out.' },
      { ja: '人気があるがゆえの悩みもある。', en: 'There are also troubles that come from being popular.' },
      { ja: '資源が少ない。それゆえ、技術の開発が重要だ。', en: 'Resources are scarce. Therefore, developing technology is vital.' },
    ],
    checks: [
      { type: 'mcq', prompt: '子どもを愛する＿＿、厳しくするのだ。', promptEn: 'It’s precisely because I love my children that I’m strict with them.', options: ['がゆえに', 'のゆえに', 'ゆえの'], answer: 0, why: 'Verb + がゆえに.' },
      { type: 'mcq', prompt: 'お腹がすいた＿＿、何か食べよう。', promptEn: 'I’m hungry, so let’s eat something. (casual)', options: ['から', 'がゆえに', 'ゆえ'], answer: 0, contrast: true, why: 'Everyday reason → から. ゆえ is literary.' },
      { type: 'fill', prompt: '経験が少ない＿＿、失敗することもある。', promptEn: 'Precisely because you lack experience, you sometimes fail. (literary — not ため)', accept: ['がゆえに', 'がゆえ', 'ゆえに'], alsoOk: ['ため', 'ために', 'ので', 'から'], why: 'Adjective + がゆえに.' },
      { type: 'fill', prompt: '若さ＿＿の過ちだと思って、許してあげよう。', promptEn: 'Let’s forgive him — think of it as a mistake born of youth.', accept: ['ゆえ'], why: 'Noun + ゆえの + noun.' },
      { type: 'transform', prompt: '彼は有名なので、自由に外を歩けない。', instruction: 'Rewrite in literary style with がゆえに.', accept: ['彼は有名であるがゆえに、自由に外を歩けない。', '彼は有名であるがゆえ、自由に外を歩けない。'], why: 'な-adjective + であるがゆえに.' },
    ],
    pretest: { en: 'It’s a mistake born of youth.', accept: ['若さゆえの過ちだ。', '若さゆえの失敗だ。', 'それは若さゆえの過ちだ。'] },
    sayPrompts: [
      { ja: '「〜ゆえの悩み」を一つ考えて、説明してください。（例：人気ゆえの悩み）', en: 'Think of a “trouble that comes from…” and explain it (e.g. the troubles of being popular).' },
      { ja: '歌詞やアニメのセリフのように、「〜がゆえに」で一文作ってください。', en: 'Make a line like a song lyric or anime quote using がゆえに.' },
    ],
    detect: {
      uses: [/ゆえ/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.majiki', lang: 'ja', order: 30019, level: 'N1', title: '〜まじき',
    meaning: 'unworthy of / must never (for someone in that role)',
    formation: {
      rule: 'dictionary form + まじき + noun · する → すまじき / するまじき · by far most common: 〜としてあるまじき + 行為 / 発言 / 態度',
      examples: [{ from: 'ある', to: 'あるまじき行為' }, { from: '許す', to: '許すまじき' }],
    },
    explanation: {
      en: 'まじき condemns behaviour that someone in a certain role must never show: 教師としてあるまじき行為 “conduct unbecoming of a teacher”. The form you’ll actually meet is 〜としてあるまじき + noun (行為, 発言, 態度), in news about scandals and in official apologies. It’s very strong and formal. In everyday speech, say 〜としてありえない.',
      jaEasy: '「〜まじき」は「その 立場の 人が ぜったいに しては いけない」と いう いみです。ニュースで「教師として あるまじき 行為」のように 使います。',
    },
    contrasts: [
      { pattern: '〜べきではない', meaning: 'shouldn’t (general advice)', note: '' },
      { pattern: '〜てはいけない', meaning: 'mustn’t (a rule)', note: '' },
    ],
    examples: [
      { ja: '警察官が飲酒運転をするなど、あるまじき行為だ。', en: 'A police officer drink-driving is utterly unacceptable conduct.' },
      { ja: '審判を侮辱するのは、スポーツ選手としてあるまじき態度だ。', en: 'Insulting the referee is behaviour unworthy of an athlete.' },
      { ja: '政治家にあるまじき発言が問題になっている。', en: 'Remarks unbecoming of a politician have become an issue.' },
      { ja: '客の個人情報を漏らすなど、許すまじきことだ。', en: 'Leaking customers’ personal information is unforgivable.' },
    ],
    checks: [
      { type: 'mcq', prompt: '医者として＿＿行為だ。', promptEn: 'It’s conduct unworthy of a doctor.', options: ['あるまじき', 'あるべき', 'あるまじ'], answer: 0, why: 'あるまじき + noun. (あるべき = how it should be — the opposite.)' },
      { type: 'mcq', prompt: '健康のために、夜遅くに食べる＿＿ではない。', promptEn: 'For your health, you shouldn’t eat late at night. (advice)', options: ['べき', 'まじき', 'あるまじき'], answer: 0, contrast: true, why: 'General advice → べきではない.' },
      { type: 'fill', prompt: '社長が社員に暴力をふるうなど、経営者としてある＿＿ことだ。', promptEn: 'A company president being violent to staff is unworthy of a business leader.', accept: ['まじき'], why: 'としてあるまじき.' },
      { type: 'fill', prompt: '公務員として、あるまじき＿＿をしてしまい、深くおわび申し上げます。', promptEn: 'I deeply apologize for my conduct unbecoming of a public servant.', accept: ['行為', 'こと', '行い'], why: 'あるまじき + noun (行為 is the classic).' },
      { type: 'transform', prompt: '教師が生徒の秘密を話すのは、教師として絶対にしてはいけない行為だ。', instruction: 'Rewrite with あるまじき.', accept: ['教師が生徒の秘密を話すのは、教師としてあるまじき行為だ。'], why: '絶対にしてはいけない行為 → あるまじき行為.' },
    ],
    pretest: { en: 'It’s conduct unbecoming of a teacher.', accept: ['教師としてあるまじき行為だ。', 'それは教師としてあるまじき行為です。', '先生としてあるまじき行為だ。'] },
    sayPrompts: [
      { ja: 'ニュースで見た「〜としてあるまじき行為」について話してください。', en: 'Talk about some “conduct unbecoming of…” you saw in the news.' },
      { ja: 'あなたの仕事や立場で「あるまじき」だと思うことは何ですか。', en: 'In your job or role, what would be totally unacceptable?' },
    ],
    detect: {
      uses: [/まじき/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.to-wa-surprise', lang: 'ja', order: 30020, level: 'N1', title: '〜とは（驚き）',
    meaning: 'to think that…! / who’d have thought… (surprise)',
    formation: {
      rule: 'plain form + とは · often まさか〜とは(思わなかった) · the rest is often left out: 〜とは！',
      examples: [{ from: '負ける', to: 'まさか負けるとは' }, { from: '雪が降る', to: '四月に雪が降るとは' }],
    },
    explanation: {
      en: 'Sentence-final とは, often after まさか, expresses shock or deep feeling about a fact: まさかあのチームが負けるとは “Who’d have thought that team would lose!”. The rest — 思わなかった or 驚いた — is often left unsaid. It’s the written, weightier version of なんて. Don’t confuse it with defining とは: 「推し」とは… “‘Oshi’ means…”.',
      jaEasy: '文の 最後の「〜とは」は、おどろいた 気持ちを 表します。「まさか 負けるとは（思わなかった）」。話し言葉の「なんて」の かたい 言い方です。',
    },
    contrasts: [
      { pattern: '〜なんて', meaning: 'casual surprise / disdain', note: '' },
      { pattern: '〜とは（定義）', meaning: '“X means…”', note: '「推し」とは….' },
    ],
    examples: [
      { ja: 'まさか、あのチームが一回戦で負けるとは。', en: 'Who’d have thought that team would lose in the first round!' },
      { ja: '十年ぶりの再会がこんな形になるとは、思ってもみなかった。', en: 'I never dreamed our reunion after ten years would turn out like this.' },
      { ja: '四月に雪が降るとは驚いた。', en: 'I was surprised it snowed in April.' },
      { ja: '小学生がこんなに難しい問題を解くとは！', en: 'An elementary schooler solving a problem this hard!' },
    ],
    checks: [
      { type: 'mcq', prompt: 'まさか、彼が会社を辞める＿＿思わなかった。', promptEn: 'I never imagined he would quit the company.', options: ['とは', 'では', 'には'], answer: 0, why: 'まさか〜とは思わなかった.' },
      { type: 'mcq', prompt: '『推し』＿＿、特に応援している人のことだ。', promptEn: '“Oshi” means a person you especially support.', options: ['とは', 'なんて', 'にとって'], answer: 0, contrast: true, why: 'This is the defining とは (“X means…”), not surprise.' },
      { type: 'fill', prompt: '四月に雪が降る＿＿、驚いた。', promptEn: 'I was shocked that it snowed in April. (written — not なんて)', accept: ['とは'], alsoOk: ['なんて', 'のには'], why: 'Fact + とは + 驚いた.' },
      { type: 'fill', prompt: 'あんなに練習したのに、一回戦で負ける＿＿。', promptEn: 'After all that practice — to lose in the first round! (written — not なんて)', accept: ['とは'], alsoOk: ['なんて'], why: 'Sentence-final とは = shock.' },
      { type: 'transform', prompt: '彼が優勝したなんて、信じられない。', instruction: 'Make it written / formal with とは.', accept: ['彼が優勝したとは、信じられない。', 'まさか彼が優勝するとは。', '彼が優勝するとは、信じられない。'], why: 'なんて → とは.' },
    ],
    pretest: { en: 'Who’d have thought that team would lose!', accept: ['まさか、あのチームが負けるとは。', 'まさかあのチームが負けるとは思わなかった。', 'あのチームが負けるとは！'] },
    sayPrompts: [
      { ja: '最近、「まさか〜とは」とおどろいたことを話してください。', en: 'Talk about something recent that made you think “Who’d have thought…!”' },
      { ja: '昔の自分に言いたいことを、「〜とは思わなかった」で話してください。', en: 'Tell your past self something you never expected, using とは思わなかった.' },
    ],
    detect: {
      uses: [/[るうくすつぬむぶぐたいだ]とは(?:[。！、!…]|思|驚|夢|想像|$)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  // ═════════════════════ Spoken / casual Japanese ═════════════════════
  {
    id: 'ja.g.jan', lang: 'ja', order: 40001, level: 'N3', title: '〜じゃん',
    meaning: '…, right? / see! — pointing out something obvious (casual)',
    formation: {
      rule: 'plain form + じゃん · nouns / な-adjectives attach directly (雨じゃん, 上手じゃん — no だ) · polite: 〜じゃないですか',
      examples: [{ from: 'いい', to: 'いいじゃん' }, { from: '言った', to: '言ったじゃん' }, { from: '上手', to: '上手じゃん' }],
    },
    explanation: {
      en: 'じゃん (from じゃないか) is a very common casual ending. It points at something the listener can see or should already know: “see?”, “isn’t it!”, “I told you!”. 言ったじゃん “I told you so”, いいじゃん “that’s great / why not?”. Nouns and な-adjectives attach directly: 雨じゃん. Despite the じゃ, it isn’t negative. Use it with friends; the polite version is じゃないですか.',
      jaEasy: '「じゃん」は 友だちと 話す ときの 言い方で、「ほら、〜でしょう」「〜だよね！」と いう 気持ちです。「言ったじゃん」は「前に 言ったよね」と いう いみです。否定では ありません。',
    },
    contrasts: [
      { pattern: '〜じゃない（否定）', meaning: 'is not', note: '私のじゃない “it’s not mine” — a real negative.' },
      { pattern: '〜でしょ？', meaning: 'right? — checking the listener agrees', note: 'じゃん states it as obvious; でしょ asks for a yes.' },
    ],
    examples: [
      { ja: 'え、このケーキめっちゃおいしいじゃん！', en: 'Whoa, this cake is really good!' },
      { ja: 'だから言ったじゃん、混むって。', en: 'See, I told you it’d be crowded.' },
      { ja: '日本語、上手じゃん！', en: 'Your Japanese is good!' },
      { ja: '別にいいじゃん、一回くらい。', en: 'Who cares — it’s just once.' },
      { ja: '明日休みじゃん。どこか行こうよ。', en: 'Tomorrow’s a day off, right? Let’s go somewhere.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ほら、やっぱり雨＿＿。', promptEn: 'See, it’s raining after all.', options: ['じゃん', 'だじゃん', 'なじゃん'], answer: 0, why: 'Nouns take じゃん directly: 雨じゃん.' },
      { type: 'mcq', prompt: 'これ、私のかばん＿＿よ。田中さんのだよ。', promptEn: 'This isn’t my bag. It’s Tanaka’s.', options: ['じゃない', 'じゃん', 'でしょ'], answer: 0, contrast: true, why: 'A real negative (“isn’t”) → じゃない. じゃん would mean “it’s mine, see!”.' },
      { type: 'fill', prompt: 'この写真、いい＿＿！どこで撮ったの？', promptEn: 'This photo is great! Where did you take it?', accept: ['じゃん', 'じゃない', 'じゃないか'], why: 'Pointing out something you both can see → いいじゃん (じゃない！ is the older-sounding version).' },
      { type: 'fill', prompt: 'だから言った＿＿！あの映画つまらないって。', promptEn: 'See, I told you! That movie’s boring.', accept: ['じゃん', 'じゃない', 'じゃないか'], why: '言ったじゃん = “I told you so”.' },
      { type: 'transform', prompt: '明日は休みでしょう？', instruction: 'Remind a friend the way friends do, with じゃん.', accept: ['明日は休みじゃん。', '明日休みじゃん。', '明日は休みじゃん、どこか行こうよ。'], why: 'Noun + じゃん, no だ.' },
    ],
    pretest: { en: 'See, I told you!', accept: ['だから言ったじゃん。', '言ったじゃん！', 'ほら、言ったじゃん。', 'だから言ったじゃない！'] },
    sayPrompts: [
      { ja: '友だちの新しい髪型や服を、「〜じゃん」でほめてください。', en: 'Compliment a friend’s new haircut or outfit with じゃん.' },
      { ja: '友だちが忘れていることを、「〜じゃん」で思い出させてください。', en: 'Remind a friend of something they’ve forgotten, using じゃん.' },
    ],
    detect: {
      uses: [/じゃん(?:か|ね)?(?:[。！？!?、…]|$)/.source, /じゃない(?:か)?[！!]/.source],
      mistakes: [
        { re: /だじゃん/.source, note: 'Drop だ: 雨じゃん, not 雨だじゃん.', sample: 'ほら、雨だじゃん。' },
        { re: /(?:静か|きれい|上手|下手|元気|大丈夫|好き|嫌い|有名|簡単|便利)なじゃん/.source, note: 'な-adjectives attach directly: 上手じゃん.', sample: '日本語、上手なじゃん！' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tte-quote', lang: 'ja', order: 40002, level: 'N3', title: '〜って（引用・伝聞）',
    meaning: 'casual と / と言う — quoting, and “I heard / apparently”',
    formation: {
      rule: 'plain form + って (= と) · 〜って言ってた (said that…) · sentence end: 〜って / 〜んだって = I hear, apparently · nouns: 雨だって, 休みなんだって',
      examples: [{ from: '来る', to: '来るって言ってた' }, { from: '休み', to: '休みなんだって' }, { from: '行かない', to: '行かないって' }],
    },
    explanation: {
      en: 'In speech, って replaces the quoting と: 田中くん、来るって言ってた “Tanaka said he’s coming”. At the end of a sentence, って or んだって reports something you heard: 明日雪だって “Apparently it’ll snow tomorrow”, 閉まるんだって “I hear it’s closing”. It’s the everyday spoken version of と言っていた and 〜そうだ (hearsay). In news or polite talk, use そうです.',
      jaEasy: '「って」は 話す ときの「と」です。「来るって言ってた」は「来ると言っていた」。文の 最後の「〜って」「〜んだって」は「〜そうだ（聞いた 話）」と 同じです。',
    },
    contrasts: [
      { pattern: '〜そうだ（伝聞）', meaning: 'I hear — polite / news version', note: '雨が降るそうです.' },
      { pattern: '〜と言う', meaning: 'neutral quoting', note: '' },
    ],
    examples: [
      { ja: '田中くん、今日来られないって。', en: 'Tanaka says he can’t come today.' },
      { ja: '駅前に新しいラーメン屋ができたんだって。', en: 'Apparently a new ramen place opened by the station.' },
      { ja: '母が「早く帰ってきなさい」って言ってた。', en: 'Mom said, “Come home early.”' },
      { ja: '明日は雪だって。', en: 'They say it’s going to snow tomorrow.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ゆいちゃん、少し遅れる＿＿言ってたよ。', promptEn: 'Yui said she’ll be a little late.', options: ['って', 'で', 'に'], answer: 0, why: 'Casual quoting: 遅れるって言ってた (= 遅れると言っていた).' },
      { type: 'mcq', prompt: 'あのドラマ、すごく面白い＿＿。友だちが言ってた。', promptEn: 'Apparently that drama is really good. A friend told me.', options: ['んだって', 'ように', 'ために'], answer: 0, why: 'Hearsay at the end of a sentence → 面白いんだって.' },
      { type: 'mcq', prompt: '天気予報によると、明日は雨が降る＿＿です。', promptEn: 'According to the forecast, it will rain tomorrow. (polite)', options: ['そう', 'って', 'らしいって'], answer: 0, contrast: true, why: 'Polite hearsay → 降るそうです. って can’t be followed by です.' },
      { type: 'fill', prompt: 'あの店、来月閉まるんだ＿＿。さみしいね。', promptEn: 'Apparently that shop is closing next month. Sad, huh.', accept: ['って', 'ってさ'], why: 'んだって = “I hear that…”.' },
      { type: 'fill', prompt: 'ねえ聞いた？さきちゃん、仕事やめたん＿＿。', promptEn: 'Hey, did you hear? Apparently Saki quit her job.', accept: ['だって', 'だってさ'], why: 'やめたんだって — passing on news you heard.' },
      { type: 'transform', prompt: '田中さんは「来週、引っ越す」と言っていました。', instruction: 'Pass it on casually with って.', accept: ['田中さん、来週引っ越すって言ってた。', '田中さんは来週引っ越すって言ってた。', '田中さん、来週引っ越すって。', '田中さんは来週引っ越すって言ってたよ。'], why: 'と言っていた → って言ってた, or just って.' },
    ],
    pretest: { en: 'Apparently it’ll rain tomorrow.', accept: ['明日は雨だって。', '明日雨が降るって。', '明日は雨が降るんだって。', '明日雨なんだって。'] },
    sayPrompts: [
      { ja: '最近、友だちや家族から聞いたニュースを、「〜って」「〜んだって」で教えてください。', en: 'Pass on some news you heard recently from friends or family.' },
      { ja: '友だちが言っていたことを、別の友だちに伝えてください。', en: 'Tell one friend what another friend said.' },
    ],
    detect: {
      uses: [/(?:[るうくすつむたいだんねの」』]|(?<!に)よ)って(?:言|い[うっわえ]|聞|話|さ(?:[。！]|$)|[。！？!?]|$)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.nakya', lang: 'ja', order: 40003, level: 'N4', title: '〜なきゃ・〜なくちゃ',
    meaning: 'gotta / have to (casual なければ・なくては)',
    formation: {
      rule: 'ない-form minus い + きゃ / くちゃ: 行かない → 行かなきゃ / 行かなくちゃ · + いけない / だめ, or just stop there',
      examples: [{ from: '行く', to: '行かなきゃ' }, { from: '寝る', to: '寝なくちゃ' }, { from: '勉強する', to: '勉強しなきゃ' }],
    },
    explanation: {
      en: 'なきゃ and なくちゃ are the spoken short forms of なければ and なくては. Add いけない for “have to”, or just stop — the rest is understood: もう行かなきゃ “I’ve gotta go”. なきゃ is a bit more common among young people; なくちゃ sounds slightly softer. With friends and family they’re normal; in polite talk say 〜なければなりません or 〜ないといけません.',
      jaEasy: '「〜なきゃ」「〜なくちゃ」は「〜なければ」「〜なくては」の 話し言葉です。「しなきゃ（いけない）」は「しないと だめ」と いう いみ。後ろの「いけない」は よく 言いません。',
    },
    contrasts: [
      { pattern: '〜ないと', meaning: 'another casual “must” (ないと(いけない))', note: '' },
      { pattern: '〜なくてもいい', meaning: 'don’t have to', note: '' },
    ],
    examples: [
      { ja: 'やばい、もう行かなきゃ。', en: 'Oh no, I’ve gotta go.' },
      { ja: '明日テストだから、勉強しなくちゃ。', en: 'I’ve got a test tomorrow, so I need to study.' },
      { ja: 'レポート、今日中に出さなきゃいけないんだ。', en: 'I have to hand in my report by the end of today.' },
      { ja: '早く寝なくちゃだめだよ。', en: 'You need to get to bed early.' },
    ],
    checks: [
      { type: 'mcq', prompt: '明日は六時の電車だから、早く＿＿。', promptEn: 'My train’s at six tomorrow, so I’ve gotta get up early.', options: ['起きなきゃ', '起きなきゃない', '起きないきゃ'], answer: 0, why: '起きない → 起きな + きゃ. なきゃ can end the sentence.' },
      { type: 'mcq', prompt: '明日は朝早いから、もう寝＿＿。', promptEn: 'I have an early start tomorrow, so I need to go to bed now.', options: ['なくちゃ', 'ないくちゃ', 'なくちゃない'], answer: 0, why: '寝ない → 寝な + くちゃ.' },
      { type: 'mcq', prompt: '明日は休みだから、早く＿＿。', promptEn: 'Tomorrow’s a day off, so I don’t have to get up early.', options: ['起きなくてもいい', '起きなきゃ', '起きなくちゃ'], answer: 0, contrast: true, why: '“Don’t have to” → なくてもいい. なきゃ / なくちゃ mean “have to”.' },
      { type: 'fill', prompt: 'もうこんな時間！そろそろ帰らな＿＿。', promptEn: 'Look at the time! I’ve gotta head home. (casual)', accept: ['きゃ', 'くちゃ', 'きゃいけない', 'くちゃいけない', 'きゃだめ', 'くちゃだめ'], why: '帰らなきゃ / 帰らなくちゃ (+ いけない).' },
      { type: 'fill', prompt: '宿題、今日中にやらなく＿＿。', promptEn: 'I’ve got to do my homework today. (casual)', accept: ['ちゃ', 'ちゃいけない', 'ちゃだめ'], why: 'なくては → なくちゃ.' },
      { type: 'transform', prompt: 'この薬を毎日飲まなければなりません。', instruction: 'Say it casually with なきゃ.', accept: ['この薬、毎日飲まなきゃ。', 'この薬を毎日飲まなきゃいけない。', 'この薬、毎日飲まなきゃいけない。', 'この薬を毎日飲まなきゃ。', 'この薬、毎日飲まなきゃいけないんだ。'], why: 'なければならない → なきゃ(いけない).' },
    ],
    pretest: { en: 'I’ve gotta go now.', accept: ['もう行かなきゃ。', 'もう行かなくちゃ。', 'そろそろ行かなきゃ。', 'もう行かなきゃいけない。', 'そろそろ行かなくちゃ。'] },
    sayPrompts: [
      { ja: '今週しなきゃいけないことを三つ教えてください。', en: 'Tell me three things you’ve got to do this week.' },
      { ja: '「やらなくちゃ」と思っているけど、まだしていないことは何ですか。', en: 'What’s something you keep meaning to do but haven’t yet?' },
    ],
    detect: {
      uses: [/な(?:きゃ|くちゃ)/.source],
      mistakes: [
        { re: /ない(?:きゃ|くちゃ)/.source, note: 'Drop the い: 行かなきゃ, 行かなくちゃ.', sample: 'もう行かないきゃ。' },
        { re: /な(?:きゃ|くちゃ)ない/.source, note: 'Add いけない or just stop: 勉強しなきゃ(いけない).', sample: '勉強しなきゃない。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.kke', lang: 'ja', order: 40004, level: 'N3', title: '〜っけ',
    meaning: '…again? — checking something you knew but forgot',
    formation: {
      rule: 'plain past + っけ (言ったっけ) · noun / な-adj + だっけ / だったっけ · present verbs: 〜んだっけ · polite: 〜でしたっけ / 〜ましたっけ',
      examples: [{ from: '何時', to: '何時だっけ' }, { from: '言った', to: '言ったっけ' }, { from: '始まる', to: '始まるんだっけ' }],
    },
    explanation: {
      en: 'っけ marks something you know, or once knew, but can’t quite recall — you’re asking the other person or yourself: 名前、何だっけ？ “What was his name again?”. It goes on plain past forms (この話、したっけ？ “Did I tell you this?”) and after だ with nouns. For present verbs use んだっけ: 何時に始まるんだっけ？ Polite: 何時でしたっけ？ Don’t use it for a brand-new question.',
      jaEasy: '「っけ」は、知って いたのに 忘れた ことを たしかめる ときに 使います。「名前、何だっけ？」「もう 言ったっけ？」。はじめて 聞く ことには 使いません。',
    },
    contrasts: [
      { pattern: '〜ですか・〜の？', meaning: 'a normal, new question', note: '' },
      { pattern: '〜かな', meaning: 'I wonder (no earlier knowledge)', note: '' },
    ],
    examples: [
      { ja: 'あの人の名前、何だっけ？', en: 'What was that person’s name again?' },
      { ja: 'この話、前にしたっけ？', en: 'Have I told you this before?' },
      { ja: '明日の集合、何時だったっけ？', en: 'What time are we meeting tomorrow again?' },
      { ja: 'すみません、お名前何でしたっけ？', en: 'Sorry, what was your name again?' },
      { ja: '宿題って、あったっけ？', en: 'Was there homework?' },
    ],
    checks: [
      { type: 'mcq', prompt: 'あれ、鍵どこに置いた＿＿？', promptEn: 'Huh, where did I put my keys?', options: ['っけ', 'だっけ', 'っけだ'], answer: 0, why: 'After a past verb, just っけ: 置いたっけ.' },
      { type: 'mcq', prompt: '明日の会議、何時から＿＿？', promptEn: 'What time does tomorrow’s meeting start again?', options: ['だっけ', 'っけ', 'たっけ'], answer: 0, why: 'After a noun phrase, use だっけ.' },
      { type: 'mcq', prompt: 'すみません、トイレはどこ＿＿？', promptEn: 'Excuse me, where’s the restroom? (asking a shop clerk for the first time)', options: ['ですか', 'でしたっけ', 'だっけ'], answer: 0, contrast: true, why: 'A brand-new question → ですか. っけ is for things you were told before.' },
      { type: 'fill', prompt: 'この映画、前に一緒に見た＿＿？', promptEn: 'Did we see this movie together before? (trying to remember)', accept: ['っけ', 'んだっけ'], alsoOk: ['よね'], why: 'Past verb + っけ.' },
      { type: 'fill', prompt: '田中さんって、出身どこ＿＿？', promptEn: 'Where is Tanaka from again?', accept: ['だっけ', 'だったっけ', 'でしたっけ', 'なんだっけ'], alsoOk: ['なの'], why: 'Noun / question word + だっけ.' },
      { type: 'transform', prompt: '彼の誕生日はいつですか。', instruction: 'You knew it once but forgot — ask a friend casually with っけ.', accept: ['彼の誕生日、いつだっけ？', '彼の誕生日っていつだっけ？', '彼の誕生日はいつだっけ？', '彼の誕生日、いつだったっけ？'], alsoOk: ['彼の誕生日っていつ？', '彼の誕生日、いつ？'], why: 'いつ + だっけ.' },
    ],
    pretest: { en: 'What was his name again?', accept: ['あの人の名前、何だっけ？', '名前、何だっけ？', '彼の名前、何だっけ？', 'あの人の名前、なんだっけ？'] },
    sayPrompts: [
      { ja: '友だちに、忘れてしまったことを「〜っけ」でたしかめてください。', en: 'Check something you’ve forgotten with a friend, using っけ.' },
      { ja: '子どものころのことで、よく覚えていないことを話してください。', en: 'Talk about something from your childhood you only half remember.' },
    ],
    detect: {
      uses: [/っけ(?:[。？！?!、…]|$)/.source],
      mistakes: [
        { re: /(?:どこ|いつ|何|なに|誰|だれ|何時)っけ/.source, note: 'Nouns and question words need だ: 何だっけ, いつだっけ.', sample: 'あの人の名前、何っけ？' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.desho', lang: 'ja', order: 40005, level: 'N4', title: '〜でしょ？・〜だろ？',
    meaning: '…, right? — checking the listener agrees (or a gentle scold)',
    formation: {
      rule: 'plain form + でしょ(う)？ with rising intonation · nouns / な-adjectives attach directly (好きでしょ？) · rougher, mostly male: だろ？',
      examples: [{ from: '疲れた', to: '疲れたでしょ？' }, { from: '好き', to: '好きでしょ？' }, { from: '言った', to: '言ったでしょ' }],
    },
    explanation: {
      en: 'With rising intonation, でしょ？ (short for でしょう) asks for confirmation: “…, right?” 疲れたでしょ？ “You must be tired, right?”. It also reminds or scolds: だから言ったでしょ “I told you, didn’t I”. Guys often say だろ？. Falling でしょう is the “probably” of weather forecasts — a different use. じゃん presents something as obvious; でしょ checks that the listener agrees.',
      jaEasy: '「でしょ？」は「そうだよね？」と 相手に たしかめる 言い方です。上がる 声で 言います。「だから言ったでしょ」は 注意する とき。男の人は「だろ？」も 使います。',
    },
    contrasts: [
      { pattern: '〜でしょう（推量）', meaning: 'probably — falling tone (forecasts)', note: '明日は晴れるでしょう.' },
      { pattern: '〜じゃん', meaning: 'see! — it’s obvious', note: '' },
    ],
    examples: [
      { ja: '長いフライトで疲れたでしょ？', en: 'You must be tired after that long flight, right?' },
      { ja: '甘いもの、好きでしょ？これ、あげる。', en: 'You like sweets, right? Here, this is for you.' },
      { ja: 'だから言ったでしょ、遅れるって。', en: 'I told you we’d be late, didn’t I?' },
      { ja: 'これ、お前のだろ？', en: 'This is yours, right?' },
    ],
    checks: [
      { type: 'mcq', prompt: '明日、休み＿＿？一緒に出かけようよ。', promptEn: 'You’re off tomorrow, right? Let’s go out together.', options: ['でしょ', 'だでしょ', 'なでしょ'], answer: 0, why: 'Nouns take でしょ directly: 休みでしょ？' },
      { type: 'mcq', prompt: '明日は全国的に晴れる＿＿。', promptEn: 'It will probably be sunny nationwide tomorrow. (weather forecast)', options: ['でしょう', 'じゃん', 'だろ？'], answer: 0, contrast: true, why: 'A forecast’s “probably”, falling tone → でしょう.' },
      { type: 'fill', prompt: '甘いもの、＿＿でしょ？これ、あげる。', promptEn: 'You like sweets, right? Here, this is for you.', accept: ['好き', 'すき'], why: 'な-adjective + でしょ with nothing in between: 好きでしょ？' },
      { type: 'fill', prompt: '昨日、遅くまで起きて＿＿でしょ？目が赤いよ。', promptEn: 'You were up late last night, right? Your eyes are red.', accept: ['た', 'いた'], why: '起きてた(起きていた) + でしょ？ — you’re sure, and checking.' },
      { type: 'transform', prompt: '田中さんも来ますよね？', instruction: 'Check casually with でしょ？', accept: ['田中さんも来るでしょ？', '田中さんも来るでしょう？', '田中さんも来るだろ？'], why: 'Plain form + でしょ？' },
    ],
    pretest: { en: 'You must be tired, right?', accept: ['疲れたでしょ？', '疲れたでしょう？', '疲れてるでしょ？', '疲れただろ？'] },
    sayPrompts: [
      { ja: '友だちが好きそうなものを当てて、「〜でしょ？」と聞いてください。', en: 'Guess something your friend likes and check it with でしょ？' },
      { ja: '「だから言ったでしょ」と言った（言われた）ことはありますか。どんな時でしたか。', en: 'Have you ever said (or been told) “I told you so”? What happened?' },
    ],
    detect: {
      uses: [/(?:でしょ|だろ)(?!う)(?:[？?！!、。]|ね|$)/.source, /(?:でしょ|だろ)う[？?]/.source],
      mistakes: [
        { re: /(?:好き|きれい|元気|上手|静か|暇|ひま)(?:だ|な)でしょ/.source, note: 'Nouns and な-adjectives drop だ / な: 好きでしょ？', sample: '甘いもの、好きだでしょ？' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.n-janai', lang: 'ja', order: 40006, level: 'N3', title: '〜んじゃない？',
    meaning: 'I think… / isn’t it…? — a soft opinion or guess',
    formation: {
      rule: 'plain form + んじゃない？ · noun / な-adj + なんじゃない？ · softer: 〜んじゃないかな · polite: 〜んじゃないですか',
      examples: [{ from: 'いい', to: 'いいんじゃない？' }, { from: '休み', to: '休みなんじゃない？' }, { from: '帰った', to: '帰ったんじゃない？' }],
    },
    explanation: {
      en: 'んじゃない？ (from のではないか) offers your opinion or guess softly, as a question: いいんじゃない？ “I think it’s fine / sounds good”, もう帰ったんじゃない？ “He’s probably gone home”. Nouns and な-adjectives need な: 休みなんじゃない？ Although it contains じゃない, the meaning is positive. Add かな to soften it even more (いいんじゃないかな). Plain じゃない means “is not”.',
      jaEasy: '「〜んじゃない？」は「〜と 思う」を やわらかく 言う 言い方です。「いいんじゃない？」は「いいと 思うよ」。名詞には「なんじゃない」を 使います。',
    },
    contrasts: [
      { pattern: '〜じゃない（否定）', meaning: 'is not', note: '' },
      { pattern: '〜と思う', meaning: 'I think — more direct', note: '' },
    ],
    examples: [
      { ja: 'その服、似合うんじゃない？', en: 'I think that outfit suits you.' },
      { ja: '田中さん、もう帰ったんじゃない？電気消えてるよ。', en: 'Tanaka’s probably gone home — the lights are off.' },
      { ja: '今から行っても間に合わないんじゃない？', en: 'Even if we go now, we won’t make it, will we?' },
      { ja: 'あの店、今日休みなんじゃない？', en: 'Isn’t that shop closed today?' },
      { ja: '少し休んだほうがいいんじゃないかな。', en: 'Maybe you should rest a bit.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'この色、あなたに似合う＿＿？', promptEn: 'I think this color suits you.', options: ['んじゃない', 'なんじゃない', 'だんじゃない'], answer: 0, why: 'Verbs take んじゃない directly. なんじゃない is for nouns / な-adjectives.' },
      { type: 'mcq', prompt: 'あの店、今日は定休日＿＿？', promptEn: 'Isn’t today that shop’s regular day off?', options: ['なんじゃない', 'んじゃない', 'だんじゃない'], answer: 0, why: 'Noun + なんじゃない.' },
      { type: 'mcq', prompt: 'これは私の傘＿＿よ。私のは青だから。', promptEn: 'This isn’t my umbrella. Mine is blue.', options: ['じゃない', 'なんじゃない', 'んじゃない'], answer: 0, contrast: true, why: 'A real negative → じゃない. なんじゃない would mean “I think it’s mine”.' },
      { type: 'fill', prompt: 'そんなに心配しなくても大丈夫な＿＿？', promptEn: 'I think it’ll be fine — you don’t need to worry so much.', accept: ['んじゃない', 'んじゃないかな', 'んじゃないですか'], why: 'な-adjective + なんじゃない？' },
      { type: 'fill', prompt: 'もう遅いし、みんな帰ったんじゃ＿＿？', promptEn: 'It’s late — everyone’s probably gone home, don’t you think?', accept: ['ない', 'ないかな', 'ないですか', 'ないの'], why: '帰ったんじゃない？ = a soft guess.' },
      { type: 'transform', prompt: 'その計画はいいと思う。', instruction: 'Say it softly as a casual question with んじゃない.', accept: ['その計画、いいんじゃない？', 'その計画はいいんじゃない？', 'その計画、いいんじゃないかな。', 'その計画っていいんじゃない？'], why: 'いいと思う → いいんじゃない？' },
    ],
    pretest: { en: 'I think that’s fine. (soft, casual)', accept: ['いいんじゃない？', 'それでいいんじゃない？', 'いいんじゃないかな。', '大丈夫なんじゃない？'] },
    sayPrompts: [
      { ja: '友だちが「髪を短くしようかな」と言いました。やわらかく意見を言ってください。', en: 'A friend says “Maybe I’ll cut my hair short.” Give your opinion softly.' },
      { ja: '友だちがなくした物がどこにあるか、予想してください。', en: 'Guess where your friend’s lost item might be.' },
    ],
    detect: {
      uses: [/んじゃない/.source],
      mistakes: [
        { re: /(?:定休日|休み|雨|学生|本当|大丈夫|好き|静か|元気|きれい)んじゃない/.source, note: 'Nouns and な-adjectives need な: 休みなんじゃない？', sample: 'あの店、休みんじゃない？' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.kana', lang: 'ja', order: 40007, level: 'N4', title: '〜かな・〜かなあ',
    meaning: 'I wonder… / maybe I’ll… — thinking out loud',
    formation: {
      rule: 'plain form + かな / かなあ · nouns / な-adj attach directly (雨かな) · volitional + かな = loose plan (帰ろうかな) · 〜てくれないかな = soft request',
      examples: [{ from: '来る', to: '来るかな' }, { from: '雨', to: '雨かな' }, { from: '帰る', to: '帰ろうかな' }],
    },
    explanation: {
      en: 'かな is a soft “I wonder”, half said to yourself: 明日晴れるかな “I wonder if it’ll be sunny tomorrow”. With the volitional it’s a loose plan: そろそろ帰ろうかな “I think I’ll head home”. It also softens questions and requests: これでいいかな？ “Is this OK?”, 手伝ってくれないかな “Could you maybe help?”. Nouns and な-adjectives drop だ: 雨かな. Stretched かなあ sounds more wistful.',
      jaEasy: '「かな」は「〜だろうか」と 自分に 聞く ような 言い方です。「帰ろうかな」は「帰ろうと 思うけど、まだ 決めて いない」。お願いを やわらかく する ときにも 使います。',
    },
    contrasts: [
      { pattern: '〜か？', meaning: 'a direct question', note: '' },
      { pattern: '〜ようと思う', meaning: 'I intend to — firmer', note: '' },
    ],
    examples: [
      { ja: '明日、晴れるかな。', en: 'I wonder if it’ll be sunny tomorrow.' },
      { ja: 'お腹すいたし、何か食べようかな。', en: 'I’m hungry — maybe I’ll eat something.' },
      { ja: 'この服、ちょっと派手かな？', en: 'Is this outfit a bit too loud?' },
      { ja: 'ちょっと手伝ってくれないかな。', en: 'Could you maybe give me a hand?' },
    ],
    checks: [
      { type: 'mcq', prompt: '明日は雨＿＿。', promptEn: 'I wonder if it’ll rain tomorrow.', options: ['かな', 'だかな', 'なかな'], answer: 0, why: 'Nouns take かな directly: 雨かな.' },
      { type: 'mcq', prompt: 'もう遅いし、そろそろ＿＿かな。', promptEn: 'It’s getting late, so I think I’ll head home.', options: ['帰ろう', '帰れ', '帰って'], answer: 0, why: 'Volitional + かな = a loose plan.' },
      { type: 'mcq', prompt: '来年、日本に留学＿＿。もう申し込んだ。', promptEn: 'I’m going to study in Japan next year. I’ve already applied.', options: ['しようと思っている', 'しようかな', 'するかな'], answer: 0, contrast: true, why: 'A firm, decided plan → しようと思っている. かな sounds undecided.' },
      { type: 'fill', prompt: 'ちょっと手伝ってくれない＿＿。', promptEn: 'Could you maybe give me a hand? (soft)', accept: ['かな', 'かなあ'], why: '〜てくれないかな softens a request.' },
      { type: 'fill', prompt: '明日、晴れる＿＿。', promptEn: 'I wonder if it’ll be sunny tomorrow.', accept: ['かな', 'かなあ', 'のかな'], why: 'Plain form + かな = I wonder.' },
      { type: 'transform', prompt: '今日は早く寝ようと思う。', instruction: 'Make it a loose, not-yet-decided plan with かな.', accept: ['今日は早く寝ようかな。', '今日は早く寝ようかなあ。', '今日、早く寝ようかな。'], why: 'ようと思う → ようかな (less sure).' },
    ],
    pretest: { en: 'I wonder if it’ll rain tomorrow.', accept: ['明日、雨かな。', '明日は雨が降るかな。', '明日雨降るかな。', '明日は雨かなあ。', '明日、雨降るのかな。'] },
    sayPrompts: [
      { ja: '週末に何をしようか、ひとりごとのように話してください。', en: 'Think out loud about what to do this weekend.' },
      { ja: '将来のことで考えていることを、「〜かな」を使って話してください。', en: 'Talk about things you’re wondering about your future, using かな.' },
    ],
    detect: {
      uses: [/かな(?:あ|ぁ)?(?:[。？！?!、…]|$)/.source],
      mistakes: [
        { re: /だかな(?:[。？]|$)/.source, note: 'Drop だ: 雨かな.', sample: '明日は雨だかな。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.yo-ne', lang: 'ja', order: 40008, level: 'N4', title: '〜よね',
    meaning: '…, right? — stating what you believe and checking / sharing it',
    formation: {
      rule: 'plain form + よね · noun / な-adj + だよね (casual) / ですよね · い-adj + よね / ですよね · よ alone = new info, ね alone = shared feeling',
      examples: [{ from: 'いい', to: 'いいよね' }, { from: '明日', to: '明日だよね' }, { from: '言った', to: '言ったよね' }],
    },
    explanation: {
      en: 'よ tells the listener something new; ね invites agreement on something you both know. よね sits in between: you state what you believe and check it — “…, right?”. 明日だよね？ “It’s tomorrow, right?” (rising: checking). この曲いいよね “This song is great, isn’t it” (falling: sharing a feeling). Use よ alone for information they don’t have: 駅はあっちですよ. ですよね！ is also a common “Totally!” reply.',
      jaEasy: '「よ」は 相手が 知らない ことを 教える とき、「ね」は 同じ 気持ちを たしかめる とき。「よね」は「〜だと 思うけど、そうだよね？」と たしかめる ときに 使います。',
    },
    contrasts: [
      { pattern: '〜よ', meaning: 'telling new information', note: '' },
      { pattern: '〜ね', meaning: 'shared, agreed feeling', note: '' },
    ],
    examples: [
      { ja: '明日の集合、十時だよね？', en: 'We’re meeting at ten tomorrow, right?' },
      { ja: 'この曲、やっぱりいいよね。', en: 'This song really is great, isn’t it.' },
      { ja: '冬の朝って、起きるのつらいよね。', en: 'Getting up on winter mornings is rough, right?' },
      { ja: '「ここのパン、おいしいですよね。」「ですよね！」', en: '“The bread here is good, isn’t it?” “Totally!”' },
    ],
    checks: [
      { type: 'mcq', prompt: '駅ですか？あっちです＿＿。', promptEn: '(A stranger asks you the way.) The station? It’s over there.', options: ['よ', 'よね', 'っけ'], answer: 0, contrast: true, why: 'New information for the listener → よ. よね would ask them to confirm.' },
      { type: 'mcq', prompt: '明日の授業、休講だ＿＿？昨日、先生が言ってたし。', promptEn: 'Tomorrow’s class is cancelled, right? The teacher said so yesterday.', options: ['よね', 'さ', 'わ'], answer: 0, why: 'You believe it and want to check → だよね？' },
      { type: 'fill', prompt: 'テストって明日だよ＿＿？', promptEn: 'The test is tomorrow, right? (you’re pretty sure)', accept: ['ね', 'ねえ'], why: 'だよね？ = checking what you believe.' },
      { type: 'fill', prompt: '「この店のパン、本当においしい。」「＿＿！」', promptEn: '“This shop’s bread is so good.” “Right?!”', accept: ['だよね', 'そうだよね', 'ですよね', 'そうですよね', 'だよねえ'], alsoOk: ['だね', 'そうだね', 'ね'], why: 'だよね / ですよね = “Totally!”.' },
      { type: 'transform', prompt: 'この部屋、寒い。', instruction: 'Say it to a friend, inviting them to agree, with よね.', accept: ['この部屋、寒いよね。', 'この部屋って寒いよね。', 'この部屋、ちょっと寒いよね。'], alsoOk: ['この部屋、寒いね。', 'この部屋って寒いね。', 'この部屋、ちょっと寒いね。'], why: 'い-adjective + よね.' },
    ],
    pretest: { en: 'We’re meeting at ten tomorrow, right?', accept: ['明日、十時集合だよね？', '明日の集合、十時だよね？', '明日は十時に集合だよね？', '明日、十時に会うんだよね？', '明日は10時だよね？'] },
    sayPrompts: [
      { ja: '友だちと共感できることを三つ、「〜よね」で言ってください。', en: 'Say three things you and a friend would both agree on, using よね.' },
      { ja: '明日の予定を、友だちに「〜よね？」でたしかめてください。', en: 'Check tomorrow’s plans with a friend using よね？' },
    ],
    detect: {
      uses: [/よね(?:ぇ|え|ー)?(?:[。？！?!、…]|$)/.source],
      mistakes: [
        { re: /ねよ(?:[。？！]|$)/.source, note: 'The order is よね, not ねよ.', sample: '明日だねよ？' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.shi', lang: 'ja', order: 40009, level: 'N3', title: '〜し（理由を並べる）',
    meaning: 'and… and besides… (so) — listing reasons',
    formation: {
      rule: 'plain form + し · nouns / な-adj + だし · polite: 〜ですし / 〜ますし · can end the sentence, leaving the conclusion unsaid',
      examples: [{ from: '安い', to: '安いし' }, { from: '雨', to: '雨だし' }, { from: '疲れた', to: '疲れたし' }],
    },
    explanation: {
      en: 'し lists reasons — “and also… and besides…” — usually leading to a conclusion: 安いし、おいしいし、よく来る “It’s cheap and it’s tasty, so I come a lot”. A single し hints there are other reasons too: 雨だし、家にいよう “It’s raining (among other things), so let’s stay in”. You can even stop after し and let the listener work it out. Nouns and な-adjectives need だ: 暇だし. から gives one clear reason.',
      jaEasy: '「し」は 理由を ならべる ときに 使います。「安いし、おいしいし」。一つだけ 言って「ほかにも 理由が ある」と いう 気持ちを 出す ことも できます。名詞は「だし」です。',
    },
    contrasts: [
      { pattern: '〜から', meaning: 'one clear reason', note: '' },
      { pattern: '〜たり〜たり', meaning: 'listing example actions', note: '' },
    ],
    examples: [
      { ja: 'この店、安いし、おいしいし、よく来るんだ。', en: 'This place is cheap and tasty, so I come here a lot.' },
      { ja: '今日は雨だし、家で映画でも見よう。', en: 'It’s raining, so let’s just watch a movie at home.' },
      { ja: 'もう遅いし、そろそろ帰るね。', en: 'It’s late, so I’ll head home.' },
      { ja: '駅から近いし、部屋もきれいだし、このホテルにしよう。', en: 'It’s near the station and the rooms are clean — let’s go with this hotel.' },
    ],
    checks: [
      { type: 'mcq', prompt: '今日は暇＿＿、一緒にご飯行かない？', promptEn: 'I’m free today — want to grab food together?', options: ['だし', 'し', 'なし'], answer: 0, why: 'Nouns / な-adjectives need だ before し: 暇だし.' },
      { type: 'mcq', prompt: '週末は映画を見＿＿、買い物をしたりした。', promptEn: 'On the weekend I did things like watching a movie and shopping.', options: ['たり', 'てし', 'るし'], answer: 0, contrast: true, why: 'Listing example actions → 〜たり〜たり. し lists reasons.' },
      { type: 'fill', prompt: '明日は休み＿＿、今夜はゆっくりしよう。', promptEn: 'Tomorrow’s a day off (among other things), so let’s take it easy tonight.', accept: ['だし', 'ですし'], why: 'Noun + だし — one reason, hinting at others.' },
      { type: 'fill', prompt: 'お金もない＿＿、今回はやめとく。', promptEn: 'I don’t have money (and other reasons), so I’ll pass this time.', accept: ['し'], why: 'ない + し — listing a reason.' },
      { type: 'transform', prompt: 'この店は安いです。それに、おいしいです。だから、よく来ます。', instruction: 'Join it into one sentence with し…し.', accept: ['この店は安いし、おいしいし、よく来ます。', 'この店は安いし、おいしいから、よく来ます。', 'この店は安いですし、おいしいですし、よく来ます。', 'この店、安いし、おいしいし、よく来る。'], why: 'Reason し、reason し、conclusion.' },
    ],
    pretest: { en: 'It’s late, so I’ll head home. (casual, among other reasons)', accept: ['もう遅いし、帰るね。', 'もう遅いし、そろそろ帰る。', '遅いし、帰るね。', 'もう遅いし、そろそろ帰るね。'] },
    sayPrompts: [
      { ja: '好きな店やレストランを、理由を二つ以上あげて紹介してください。', en: 'Recommend a favorite shop or restaurant, giving two or more reasons.' },
      { ja: '今日、出かけたくない理由を「〜し」でならべてください。', en: 'List your reasons for not wanting to go out today, using し.' },
    ],
    detect: {
      uses: [/(?:(?<![わあ])た|(?<!た)だ|[いるうくつむ]|です|ます)し(?:ね|さ)?(?:[、,。！!？?…]|$)/.source],
      mistakes: [
        { re: /(?:暇|休み|雨|元気|静か|好き|きれい)し(?:[、,]|$)/.source, note: 'Nouns and な-adjectives need だ: 暇だし, 休みだし.', sample: '今日は暇し、遊ぼう。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.toka', lang: 'ja', order: 40010, level: 'N4', title: '〜とか',
    meaning: '…and stuff / …or something — loose examples, softening',
    formation: {
      rule: 'noun + とか (+ noun + とか) · plain form + とか (休むとか) · one とか alone softens a suggestion (カラオケとか行かない？)',
      examples: [{ from: 'パン', to: 'パンとかおにぎりとか' }, { from: '映画', to: '映画とか' }, { from: '休む', to: '休むとか' }],
    },
    explanation: {
      en: 'とか lists loose examples, like “…and stuff”: パンとかおにぎりとか買った “I bought bread, rice balls, that kind of thing”. Unlike や, it also works after verbs: 休むとかしたら？ “Why not rest or something?”. People use a single とか to blur a suggestion or opinion so it sounds less pushy: 今度カラオケとか行かない？ “Want to go to karaoke or something?”. や is the neutral, written choice.',
      jaEasy: '「とか」は れいを いくつか 出す ときの 話し言葉です。「パンとか おにぎりとか」。一つだけ でも「カラオケとか 行かない？」のように、やわらかく 言う ために 使います。',
    },
    contrasts: [
      { pattern: '〜や〜など', meaning: 'A, B, etc. — neutral / written, nouns only', note: '' },
      { pattern: '〜たり〜たり', meaning: 'listing example actions', note: '' },
    ],
    examples: [
      { ja: 'コンビニでパンとかおにぎりとか買ってきたよ。', en: 'I grabbed bread, rice balls and stuff at the convenience store.' },
      { ja: '今度、カラオケとか行かない？', en: 'Want to go to karaoke or something sometime?' },
      { ja: '週末は、掃除とか洗濯とか、家のことをしてた。', en: 'On the weekend I did house stuff — cleaning, laundry and so on.' },
      { ja: '疲れたなら、少し寝るとかしたら？', en: 'If you’re tired, why not take a nap or something?' },
    ],
    checks: [
      { type: 'mcq', prompt: '休みの日は、ゲーム＿＿漫画とか、家でのんびりしてる。', promptEn: 'On days off I just chill at home — games, manga, that kind of thing.', options: ['とか', 'たり', 'し'], answer: 0, why: 'Loose list of nouns → AとかBとか.' },
      { type: 'mcq', prompt: '会議では、予算＿＿日程などについて話し合いました。', promptEn: 'In the meeting we discussed the budget, the schedule and so on. (formal report)', options: ['や', 'とか', 'たり'], answer: 0, contrast: true, why: 'Formal writing → AやBなど. とか is spoken.' },
      { type: 'fill', prompt: '週末は部屋を片付ける＿＿して、のんびり過ごしてた。', promptEn: 'On the weekend I did stuff like tidying my room, and took it easy.', accept: ['とか'], alsoOk: ['など', 'なんか', 'なり'], why: 'Verb + とか + する: loose examples of what you did.' },
      { type: 'fill', prompt: '疲れたなら、少し休む＿＿したら？', promptEn: 'If you’re tired, why not rest a bit or something?', accept: ['とか'], alsoOk: ['など', 'なんか', 'なり'], why: 'とか softens the suggestion: 休むとかしたら？' },
      { type: 'transform', prompt: 'コンビニでパンやおにぎりを買いました。', instruction: 'Say it casually with とか.', accept: ['コンビニでパンとかおにぎりとか買った。', 'コンビニでパンとかおにぎりを買った。', 'コンビニでパンとかおにぎりとか買いました。', 'コンビニでパンとかおにぎりとかを買った。'], why: 'や → とか in speech.' },
    ],
    pretest: { en: 'Want to go to karaoke or something?', accept: ['カラオケとか行かない？', '今度、カラオケとか行かない？', 'カラオケとか行こうよ。', 'カラオケとか、どう？'] },
    sayPrompts: [
      { ja: '休みの日によくすることを、「〜とか〜とか」で話してください。', en: 'Talk about what you usually do on days off, using とか…とか.' },
      { ja: '友だちを、「〜とか」でゆるく何かに誘ってください。', en: 'Loosely invite a friend to something using とか.' },
    ],
    detect: {
      uses: [/(?<!なん|何)とか(?![いすさせそげ])/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.n-dakedo', lang: 'ja', order: 40011, level: 'N4', title: '〜んだけど・〜んですが（前置き）',
    meaning: '…, so… — setting up a request or question softly',
    formation: {
      rule: 'plain form + んだけど / んですけど / んですが · noun / な-adj + なんだけど · often trails off, leaving the request unsaid',
      examples: [{ from: '聞きたい', to: '聞きたいんだけど' }, { from: '明日', to: '明日なんだけど' }, { from: '動かない', to: '動かないんですけど' }],
    },
    explanation: {
      en: 'Before a request or question, Japanese speakers first give the background with んだけど (polite: んですが / んですけど). This けど isn’t “but” — it’s more like “so…”: ちょっと聞きたいことがあるんだけど、今いい？ “There’s something I want to ask — got a minute?”. Often the sentence simply stops and the listener fills in the request: エアコンが動かないんですけど… “The air conditioner isn’t working…”. It sounds much softer than a direct question.',
      jaEasy: 'お願いや しつもんの 前に、「〜んだけど」「〜んですが」で じょうきょうを 先に 言います。この「けど」は「でも」では ありません。最後まで 言わなくても 相手は 分かります。',
    },
    contrasts: [
      { pattern: '〜けど（逆接）', meaning: 'but — a real contrast', note: '' },
      { pattern: '〜てください', meaning: 'a direct request', note: '' },
    ],
    examples: [
      { ja: 'ちょっと聞きたいことがあるんだけど、今いい？', en: 'There’s something I want to ask — got a minute?' },
      { ja: 'すみません、部屋のエアコンが動かないんですけど…。', en: 'Excuse me, the air conditioner in my room isn’t working…' },
      { ja: '来週の飲み会なんだけど、場所決まった？', en: 'About next week’s drinks — has the place been decided?' },
      { ja: 'これ、昨日買ったんですが、サイズを交換できますか。', en: 'I bought this yesterday — could I exchange it for another size?' },
    ],
    checks: [
      { type: 'mcq', prompt: 'すみません、鍵を部屋に置いてきてしまった＿＿…。', promptEn: '(At the front desk) Excuse me, I’ve left my key in my room…', options: ['んですけど', 'ですけど', 'のですか'], answer: 0, why: 'Background before a request → 〜んですけど. Verbs don’t take ですけど directly.' },
      { type: 'mcq', prompt: '明日の打ち合わせ＿＿、時間を変えてもいい？', promptEn: 'About tomorrow’s meeting — can we change the time?', options: ['なんだけど', 'んだけど', 'だんだけど'], answer: 0, why: 'Noun + なんだけど.' },
      { type: 'mcq', prompt: '窓を開けて＿＿。', promptEn: 'Please open the window. (a direct request)', options: ['ください', 'くださいんだけど', 'んだけど'], answer: 0, contrast: true, why: 'A direct request → てください. んだけど sets up a request without making it.' },
      { type: 'fill', prompt: 'ちょっと相談したいことがある＿＿、今時間ある？', promptEn: 'There’s something I’d like to talk to you about — do you have time now?', accept: ['んだけど', 'んですけど', 'んですが', 'んだが', 'んだけどさ'], why: 'Background + んだけど, then the question.' },
      { type: 'fill', prompt: 'すみません、この電車は京都に行く＿＿…。', promptEn: 'Excuse me, I was wondering whether this train goes to Kyoto… (trailing off, polite)', accept: ['んですけど', 'んですが'], why: 'Polite set-up that trails off → 行くんですけど….' },
      { type: 'transform', prompt: 'このパソコンの使い方を教えてください。', instruction: 'Soften it: first say “I don’t know how to use this computer” with んですけど, then ask.', accept: ['このパソコンの使い方が分からないんですけど、教えてもらえますか。', 'このパソコンの使い方が分からないんですけど、教えてください。', 'このパソコンの使い方が分からないんですが、教えていただけますか。', 'このパソコンの使い方が分からないんですけど、教えてもらえませんか。', 'このパソコンの使い方が分からないんですが、教えてもらえますか。'], why: 'Situation + んですけど / んですが → request.' },
    ],
    pretest: { en: 'Excuse me, the air conditioner in my room isn’t working…', accept: ['すみません、部屋のエアコンが動かないんですけど。', 'すみません、部屋のエアコンがつかないんですけど。', 'すみません、エアコンが動かないんですが。', '部屋のエアコンが壊れているんですけど。'] },
    sayPrompts: [
      { ja: 'ホテルのフロントで、部屋の問題を「〜んですけど」で伝えてください。', en: 'At a hotel front desk, explain a problem with your room using んですけど.' },
      { ja: '友だちにお願いをする前の前置きを、「〜んだけど」で言ってください。', en: 'Set up a favour you want to ask a friend, using んだけど.' },
    ],
    detect: {
      uses: [/[るうくすつむいただな]ん(?:だ|です)(?:けれ?ど|が)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tara-suggest', lang: 'ja', order: 40012, level: 'N4', title: '〜たら？・〜たらどう？',
    meaning: 'why don’t you…? — a casual suggestion',
    formation: {
      rule: 'た-form + ら？ / らどう？ · polite: 〜たらどうですか · to customers / superiors: 〜たらいかがですか · blunter: 〜ば？',
      examples: [{ from: '休む', to: '休んだら？' }, { from: '聞いてみる', to: '聞いてみたらどう？' }, { from: '寝る', to: '寝たら？' }],
    },
    explanation: {
      en: 'たら？ (short for たらどう？) is the everyday way to suggest something to a friend: 疲れてるなら、今日は休んだら？ “If you’re tired, why not take today off?”. It’s lighter than ほうがいい, which sounds like firm advice. Polite: 〜たらどうですか; to customers or superiors: 〜たらいかがですか. Watch your tone — said sharply, 自分でやったら？ means “do it yourself, then”.',
      jaEasy: '「〜たら？」「〜たらどう？」は、友だちに「〜したら いいよ」と かるく すすめる 言い方です。「ほうがいい」より やわらかいです。ていねいに 言う ときは「〜たらどうですか」。',
    },
    contrasts: [
      { pattern: '〜ほうがいい', meaning: 'firmer advice', note: '' },
      { pattern: '〜ませんか', meaning: 'invite someone to do it with you', note: '' },
    ],
    examples: [
      { ja: '疲れてるなら、今日は早く寝たら？', en: 'If you’re tired, why not go to bed early tonight?' },
      { ja: '分からないなら、先生に聞いてみたらどう？', en: 'If you don’t get it, why not ask the teacher?' },
      { ja: 'そんなに好きなら、告白したら？', en: 'If you like her that much, why not tell her?' },
      { ja: '一度、病院で診てもらったらいかがですか。', en: 'Why don’t you have a doctor take a look?' },
    ],
    checks: [
      { type: 'mcq', prompt: '寒いなら、上着を＿＿？', promptEn: 'If you’re cold, why don’t you put on a jacket?', options: ['着たら', '着ると', '着るなら'], answer: 0, why: 'Suggestion → た-form + ら？' },
      { type: 'mcq', prompt: '今度の日曜日、一緒に映画を＿＿か。', promptEn: 'Would you like to see a movie together this Sunday?', options: ['見ません', '見たらどうです', '見たら'], answer: 0, contrast: true, why: 'Inviting someone to join you → ませんか. たらどう suggests something for them alone.' },
      { type: 'fill', prompt: 'そんなに眠いなら、少し寝＿＿？', promptEn: 'If you’re that sleepy, why not sleep a little?', accept: ['たら', 'たらどう', 'たらどうかな', 'れば'], why: '寝たら？ (寝れば？ is a blunter version).' },
      { type: 'fill', prompt: '分からないなら、店員さんに聞いてみ＿＿どう？', promptEn: 'If you’re not sure, why not ask a shop assistant?', accept: ['たら', 'れば'], why: '聞いてみたらどう？' },
      { type: 'transform', prompt: '早く寝たほうがいいよ。', instruction: 'Make it a lighter suggestion with たら？', accept: ['早く寝たら？', '早く寝たらどう？', '早く寝たらどうかな。'], why: 'ほうがいい (firm) → たら？ (light).' },
    ],
    pretest: { en: 'If you’re tired, why don’t you rest today?', accept: ['疲れてるなら、今日は休んだら？', '疲れているなら、今日は休んだらどう？', '疲れたなら、今日は休んだら？', '疲れてるなら今日は休めば？'] },
    sayPrompts: [
      { ja: '友だちが「最近、よく眠れない」と言いました。「〜たら？」でアドバイスしてください。', en: 'A friend says they can’t sleep well lately. Suggest things with たら？' },
      { ja: '日本語が上手になりたい友だちに、二つ提案してください。', en: 'Give a friend who wants to improve their Japanese two suggestions.' },
    ],
    detect: {
      uses: [/[ただ]ら(?:どう|いかが)?(?:[？?]|$)/.source, /[ただ]ら(?:どう|いかが)/.source, /ば(?:どう)?[？?]/.source],
      mistakes: [
        { re: /[うくすつむるぐぶ]たら(?:どう)?[？?]/.source, note: 'Use the た-form: 行ったら？, 寝たら？', sample: '早く寝るたら？' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.mon', lang: 'ja', order: 40013, level: 'N3', title: '〜もん・〜もの（言い訳）',
    meaning: 'because…! — a casual, emotional (often whiny) reason',
    formation: {
      rule: 'plain form + もん · 〜んだもん · noun / な-adj + なんだもん (or だもん) · often with だって at the start · 〜んだもの is softer / more feminine',
      examples: [{ from: '眠い', to: '眠いんだもん' }, { from: '知らなかった', to: '知らなかったもん' }, { from: '好き', to: '好きなんだもん' }],
    },
    explanation: {
      en: 'もん (from もの) ends a sentence with a reason you feel strongly about — an excuse, a pout, or self-justification: だって眠いんだもん “But I’m sleepy!”. It’s casual and a bit childish or cute, so keep it for close friends and family, never work. It often pairs with だって at the start. Nouns and な-adjectives take なんだもん: 好きなんだもん. から gives a reason without that emotional push.',
      jaEasy: '「もん」は「だって〜だから！」と、自分の 理由を つよく 言う 話し言葉です。子どもっぽい ひびきが あります。「だって」と いっしょに よく 使います。仕事では 使いません。',
    },
    contrasts: [
      { pattern: '〜から・〜ので', meaning: 'a neutral reason', note: '' },
      { pattern: '〜ものだ', meaning: 'general truth / nostalgia (different use)', note: '' },
    ],
    examples: [
      { ja: '「なんで食べないの？」「だって、まだお腹いっぱいなんだもん。」', en: '“Why aren’t you eating?” “Because I’m still full!”' },
      { ja: '遅れてごめん。目覚まし鳴らなかったんだもん。', en: 'Sorry I’m late. My alarm didn’t go off!' },
      { ja: '行きたくない。寒いもん。', en: 'I don’t wanna go. It’s cold!' },
      { ja: '知らなかったもん、そんなこと。', en: 'I didn’t know that, okay?' },
    ],
    checks: [
      { type: 'mcq', prompt: '「どうして宿題やってないの？」「だって、難しかった＿＿。」', promptEn: '“Why haven’t you done your homework?” “Because it was hard!”', options: ['もん', 'ために', 'ように'], answer: 0, why: 'A whiny excuse after だって → もん.' },
      { type: 'mcq', prompt: 'だって、あの映画、本当に好き＿＿。', promptEn: 'But I really love that movie!', options: ['なんだもん', 'なのもん', 'のもん'], answer: 0, why: 'な-adjective + なんだもん (or 好きだもん).' },
      { type: 'mcq', prompt: 'この店は安い＿＿、学生に人気がある。', promptEn: 'This shop is cheap, so it’s popular with students. (neutral statement)', options: ['ので', 'もん', 'もんで'], answer: 0, contrast: true, why: 'A neutral reason in a statement → ので. もん is an emotional excuse.' },
      { type: 'fill', prompt: 'もう歩けない。足が痛い＿＿。', promptEn: 'I can’t walk any more. My feet hurt! (whiny)', accept: ['もん', 'んだもん', 'んだもの'], why: 'Emotional reason at the end → 痛いもん / 痛いんだもん.' },
      { type: 'fill', prompt: 'だって、誰も教えてくれなかった＿＿。', promptEn: 'Well, nobody told me!', accept: ['もん', 'んだもん', 'んだもの'], why: 'だって…もん — self-justification.' },
      { type: 'transform', prompt: '寒いから、行きたくない。', instruction: 'Whine about it with だって…もん.', accept: ['行きたくない。だって寒いもん。', 'だって寒いんだもん。', '行きたくない。だって寒いんだもん。', 'だって寒いもん、行きたくない。'], why: 'Reason + もん, often with だって.' },
    ],
    pretest: { en: 'But I’m sleepy!', accept: ['だって眠いんだもん。', 'だって眠いもん。', '眠いんだもん。', '眠いもん。'] },
    sayPrompts: [
      { ja: '家族に「早く寝なさい」と言われました。「〜もん」で言い訳してください。', en: 'Your family tells you to go to bed. Make an excuse with もん.' },
      { ja: '最近何かをしなかった理由を、子どもっぽく「だって〜もん」で言ってみてください。', en: 'Give a childish excuse for something you didn’t do recently, with だって…もん.' },
    ],
    detect: {
      uses: [/(?:[いたるうくすつむ]|だ)もん(?:[。！？!?、…ね]|$)|んだもの(?:[。！？!?]|$)/.source],
      mistakes: [
        { re: /(?:好き|嫌い|大好き|元気)もん/.source, note: 'な-adjectives need なんだ / だ: 好きなんだもん.', sample: 'だって、好きもん。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tte-topic', lang: 'ja', order: 40014, level: 'N4', title: '〜って（話題）',
    meaning: 'as for… / what’s… — casual topic marker',
    formation: {
      rule: 'noun + って (≈ は / とは / というのは) · verb + のって / ことって (一人で行くのって…) · 〜って何？ = what does … mean?',
      examples: [{ from: '田中さん', to: '田中さんって' }, { from: '東京', to: '東京って' }, { from: '朝早く起きる', to: '朝早く起きるのって' }],
    },
    explanation: {
      en: 'In casual speech, って often replaces は to bring up a topic — especially something you want to ask about, define or comment on: 田中さんって、どんな人？ “What’s Tanaka like?”. 〜って何？ asks what a word or thing is: 「推し」って何？. With verbs add の: 朝早く起きるのってつらい “Getting up early is tough”. It sounds a little more curious or emphatic than は.',
      jaEasy: '話す ときは「は」の かわりに「って」を よく 使います。「田中さんって どんな 人？」。言葉の いみを 聞く ときは「〜って 何？」。動詞には「のって」を 使います。',
    },
    contrasts: [
      { pattern: '〜は', meaning: 'neutral topic (any register)', note: '' },
      { pattern: '〜って（引用）', meaning: 'quoting: 来るって言ってた', note: '' },
    ],
    examples: [
      { ja: '田中さんって、どんな人？', en: 'What’s Tanaka like?' },
      { ja: '「推し」って何？', en: 'What does “oshi” mean?' },
      { ja: 'この店って、何時までやってるの？', en: 'How late is this place open?' },
      { ja: '一人で海外に行くのって、ちょっと怖くない？', en: 'Isn’t going abroad alone a bit scary?' },
      { ja: '東京って、本当に人が多いね。', en: 'Tokyo sure has a lot of people.' },
    ],
    checks: [
      { type: 'mcq', prompt: '『いただきます』＿＿、英語で何て言うの？', promptEn: 'How do you say “itadakimasu” in English?', options: ['って', 'に', 'を'], answer: 0, why: 'Bringing up a word to ask about → 〜って.' },
      { type: 'mcq', prompt: '一人で旅行する＿＿、楽しいよ。', promptEn: 'Traveling alone is fun.', options: ['のって', 'のを', 'のに'], answer: 0, why: 'A verb as the topic needs の: 旅行するのって.' },
      { type: 'mcq', prompt: '当店＿＿、午後十時まで営業しております。', promptEn: 'Our store is open until 10 p.m. (polite sign)', options: ['は', 'って', 'が'], answer: 0, contrast: true, why: 'Polite / written topic → は. って is casual speech.' },
      { type: 'fill', prompt: '『ガチ』＿＿何？', promptEn: 'What does “gachi” mean? (asking a friend)', accept: ['って'], alsoOk: ['は', 'とは', 'というのは', 'ってのは'], why: '〜って何？ asks what a word means.' },
      { type: 'fill', prompt: '一人でご飯食べる＿＿って、さみしくない？', promptEn: 'Isn’t eating alone kind of lonely?', accept: ['の', 'こと'], why: 'Verb + の(こと) + って makes it the topic.' },
      { type: 'transform', prompt: '東京はどんな所ですか。', instruction: 'Ask a friend casually, with って.', accept: ['東京って、どんな所？', '東京って、どんなところ？', '東京ってどんな感じ？'], alsoOk: ['東京は、どんな所？', '東京は、どんなところ？', '東京はどんな感じ？'], why: 'は → って in casual questions.' },
    ],
    pretest: { en: 'What’s Tanaka like?', accept: ['田中さんって、どんな人？', '田中さんって、どういう人？', '田中くんって、どんな人？'] },
    sayPrompts: [
      { ja: '最近聞いた知らない言葉について、「〜って何？」と聞いてください。', en: 'Ask about a word you heard recently and didn’t know, with 〜って何？' },
      { ja: '「〜のって、〜」の形で、あなたが大変だと思うことを話してください。', en: 'Talk about things you find tough, using 〜のって….' },
    ],
    detect: {
      uses: [/(?:さん|ちゃん|くん|」|』|の|こと|[ァ-ヶー]{2,}|[一-龯]{2,}|これ|それ|あれ|この[一-龯ァ-ヶー]+|その[一-龯ァ-ヶー]+)(?<!手伝|間違|頑張)って(?![言い聞話])/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.nai-invite', lang: 'ja', order: 40015, level: 'N4', title: '〜ない？・〜ようよ（誘い）',
    meaning: 'want to…? / come on, let’s… — casual invitations',
    formation: {
      rule: 'ない-form + ？ (rising): 行かない？ · volitional + よ: 行こうよ · polite: 〜ませんか / 〜ましょう',
      examples: [{ from: '行く', to: '行かない？ · 行こうよ' }, { from: '食べる', to: '食べない？ · 食べようよ' }, { from: 'する', to: 'しない？ · しようよ' }],
    },
    explanation: {
      en: 'Among friends, a negative question is the standard invitation: 今度、飲みに行かない？ “Want to go for a drink sometime?” — the polite version is 〜ませんか. Rising intonation is essential; said flat, 行かない just means “I won’t go”. To push a bit more, use the volitional + よ: 行こうよ “Come on, let’s go”. Reply with いいね、行こう！ or ごめん、その日はちょっと….',
      jaEasy: '友だちを さそう ときは「〜ない？」（上がる 声）を 使います。ていねいに 言うと「〜ませんか」。もっと つよく さそう ときは「〜ようよ」です。',
    },
    contrasts: [
      { pattern: '〜ない（否定）', meaning: 'just “won’t / don’t”', note: '' },
      { pattern: '〜たら？', meaning: 'a suggestion for the other person only', note: '' },
    ],
    examples: [
      { ja: '今度の土曜日、一緒に映画見に行かない？', en: 'Want to go see a movie together this Saturday?' },
      { ja: 'お腹すいたね。何か食べない？', en: 'I’m hungry. Want to eat something?' },
      { ja: 'せっかくだから、写真撮ろうよ。', en: 'Since we’re here, let’s take a photo!' },
      { ja: 'ねえ、もうちょっと待とうよ。', en: 'Hey, let’s wait a little longer.' },
    ],
    checks: [
      { type: 'mcq', prompt: '週末ひまなら、一緒にカラオケ＿＿？', promptEn: 'If you’re free this weekend, want to go to karaoke together?', options: ['行かない', '行かなかった', '行くない'], answer: 0, why: 'Invitation → ない-form with rising tone.' },
      { type: 'mcq', prompt: 'ごめん、明日のパーティーは＿＿。用事があるんだ。', promptEn: 'Sorry, I’m not going to tomorrow’s party. Something’s come up.', options: ['行かない', '行こうよ', '行きませんか'], answer: 0, contrast: true, why: 'A plain statement “won’t go” — falling 行かない, not an invitation.' },
      { type: 'fill', prompt: 'せっかく来たんだから、もう少し見＿＿よ。', promptEn: 'We came all this way — let’s look around a bit more.', accept: ['よう', 'ていこう', 'てこう'], why: 'Volitional + よ = “come on, let’s”.' },
      { type: 'fill', prompt: '暑いね。何か冷たいもの、飲ま＿＿？', promptEn: 'It’s hot, huh. Want to get something cold to drink?', accept: ['ない', 'ないか'], why: '飲まない？ — a casual invitation.' },
      { type: 'transform', prompt: '一緒に昼ご飯を食べませんか。', instruction: 'Invite a friend casually.', accept: ['一緒に昼ご飯食べない？', '一緒に昼ご飯を食べない？', '一緒にお昼食べない？', '一緒に昼ご飯食べようよ。'], why: 'ませんか → ない？ (or ようよ).' },
    ],
    pretest: { en: 'Want to go for a drink sometime?', accept: ['今度、飲みに行かない？', '今度飲みに行こうよ。', '今度、一緒に飲みに行かない？'] },
    sayPrompts: [
      { ja: '友だちを週末の予定に誘ってください。', en: 'Invite a friend to something this weekend.' },
      { ja: '友だちが帰ろうとしています。「〜ようよ」でもう少しいてもらってください。', en: 'Your friend is about to leave. Get them to stay a bit longer with 〜ようよ.' },
    ],
    detect: {
      uses: [/(?<!く|じゃ)ない(?:か)?[？?]/.source, /[おこそとのぼもろよょごぞどぽ]うよ(?:[。！!、]|$)/.source],
      mistakes: [
        { re: /(?:行く|来る|食べる|見る|する)ない/.source, note: 'Use the ない-form: 行かない？, 食べない？', sample: '一緒に行くない？' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.cha-dame', lang: 'ja', order: 40016, level: 'N4', title: '〜ちゃだめ・〜ちゃいけない',
    meaning: 'you mustn’t… — casual prohibition',
    formation: {
      rule: 'ては → ちゃ, では → じゃ, + だめ / いけない: 見ては → 見ちゃ, 飲んでは → 飲んじゃ · 〜たらだめ is also common',
      examples: [{ from: '見る', to: '見ちゃだめ' }, { from: '飲む', to: '飲んじゃいけない' }, { from: '言う', to: '言っちゃだめ' }],
    },
    explanation: {
      en: 'ちゃ / じゃ are the spoken contractions of ては / では, so 〜ちゃだめ = 〜てはだめ “you mustn’t”. 触っちゃだめ “Don’t touch!”, ここで写真撮っちゃいけないんだって “Apparently you can’t take photos here”. いけない sounds like a rule; だめ is more personal and very common with kids and friends. Don’t mix it up with ちゃう (てしまう): 食べちゃった is “I ate it (oops)”; 食べちゃだめ is “don’t eat it”.',
      jaEasy: '「〜ちゃだめ」「〜ちゃいけない」は「〜てはだめ」「〜てはいけない」の 話し言葉です。「飲んじゃだめ」のように「で」は「じゃ」に なります。「〜ちゃった」（てしまう）と ちがいます。',
    },
    contrasts: [
      { pattern: '〜ちゃう（てしまう）', meaning: 'oops / completely', note: '' },
      { pattern: '〜てもいい', meaning: 'permission — it’s OK to', note: '' },
    ],
    examples: [
      { ja: 'それ、熱いから触っちゃだめだよ。', en: 'That’s hot, so don’t touch it.' },
      { ja: 'ここで写真を撮っちゃいけないんだって。', en: 'Apparently you’re not allowed to take photos here.' },
      { ja: 'まだ言っちゃだめ。秘密だからね。', en: 'Don’t tell anyone yet. It’s a secret.' },
      { ja: 'お酒飲んだら、運転しちゃだめだよ。', en: 'If you’ve been drinking, you mustn’t drive.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'このことは、誰にも＿＿だめだよ。', promptEn: 'You can’t tell anyone about this.', options: ['言っちゃ', '言っちゃって', '言わなきゃ'], answer: 0, why: '言っては → 言っちゃ + だめ. 言わなきゃだめ would mean “you must tell”.' },
      { type: 'mcq', prompt: '薬を飲んだあとは、お酒を＿＿いけないよ。', promptEn: 'After taking medicine, you mustn’t drink alcohol.', options: ['飲んじゃ', '飲んちゃ', '飲みちゃ'], answer: 0, why: '飲んでは → 飲んじゃ (で → じゃ).' },
      { type: 'mcq', prompt: 'あ、ケーキ全部＿＿。ごめん。', promptEn: 'Oh, I ate the whole cake. Sorry.', options: ['食べちゃった', '食べちゃだめ', '食べちゃいけない'], answer: 0, contrast: true, why: 'An oops → 食べちゃった (てしまった).' },
      { type: 'fill', prompt: 'ここで走っ＿＿だめだよ。危ないから。', promptEn: 'Don’t run here. It’s dangerous.', accept: ['ちゃ', 'ては', 'たら'], why: '走っちゃだめ (= 走ってはだめ; 走ったらだめ also works).' },
      { type: 'fill', prompt: '授業中にスマホを使っ＿＿いけません。', promptEn: 'You mustn’t use your phone during class.', accept: ['ては', 'ちゃ'], why: '使ってはいけません (casual: 使っちゃいけない).' },
      { type: 'transform', prompt: 'ここでたばこを吸ってはいけません。', instruction: 'Say it casually with ちゃだめ.', accept: ['ここでたばこ吸っちゃだめ。', 'ここでたばこを吸っちゃだめだよ。', 'ここでたばこを吸っちゃだめ。', 'ここでたばこ吸っちゃだめだよ。'], why: '吸っては → 吸っちゃ.' },
    ],
    pretest: { en: 'That’s hot, so don’t touch it.', accept: ['熱いから、触っちゃだめ。', 'それ熱いから触っちゃだめだよ。', '熱いから触っちゃだめだよ。'] },
    sayPrompts: [
      { ja: '日本に来た友だちに、日本でしちゃだめなことを教えてください。', en: 'Tell a friend visiting Japan what they mustn’t do there.' },
      { ja: '子どものころ、親によく「〜ちゃだめ」と言われたことは何ですか。', en: 'What were you often told not to do as a child?' },
    ],
    detect: {
      uses: [/[ちじ]ゃ(?:だめ|ダメ|駄目|いけ)/.source, /[てで]は(?:だめ|ダメ|駄目|いけ)/.source, /[ただ]ら(?:だめ|ダメ|駄目|いけ)/.source],
      mistakes: [
        { re: /んちゃ(?:だめ|ダメ|いけ)/.source, note: 'After ん, ては becomes じゃ: 飲んじゃだめ.', sample: 'お酒を飲んちゃだめ。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.no-final', lang: 'ja', order: 40017, level: 'N4', title: '〜の？（文末）',
    meaning: '…? — casual explanatory question (= 〜んですか)',
    formation: {
      rule: 'plain form + の？ (rising) · noun / な-adj + なの？ · polite: 〜んですか · falling 〜の = soft explanation (more feminine / kids)',
      examples: [{ from: 'どうした', to: 'どうしたの？' }, { from: '帰る', to: '帰るの？' }, { from: '本当', to: '本当なの？' }],
    },
    explanation: {
      en: 'Sentence-final の is the casual version of んですか. Rising, it asks about something you’ve noticed and want explained: どうしたの？ “What’s wrong?”, もう帰るの？ “You’re leaving already?”. It sounds warmer than a bare question. Nouns and な-adjectives need な: 本当なの？. Falling, it explains softly: 今日は早く帰るの “I’m going home early today” — common in women’s and children’s speech; most men say んだ.',
      jaEasy: '文の 最後の「の？」は「〜んですか」の 話し言葉です。気づいた ことの 理由を 聞きます。「どうしたの？」。名詞は「なの？」です。',
    },
    contrasts: [
      { pattern: '〜んですか', meaning: 'the polite version', note: '' },
      { pattern: '〜んだ', meaning: 'explanatory statement (more male)', note: '' },
    ],
    examples: [
      { ja: '元気ないね。どうしたの？', en: 'You seem down. What’s wrong?' },
      { ja: 'え、もう帰るの？まだ八時だよ。', en: 'What, you’re leaving already? It’s only eight.' },
      { ja: 'それ、本当なの？', en: 'Is that really true?' },
      { ja: 'どこでその服買ったの？', en: 'Where did you buy those clothes?' },
    ],
    checks: [
      { type: 'mcq', prompt: 'その話、本当＿＿？', promptEn: 'Is that story really true?', options: ['なの', 'の', 'だの'], answer: 0, why: 'Nouns / な-adjectives need な: 本当なの？' },
      { type: 'mcq', prompt: '顔色悪いよ。どうした＿＿？', promptEn: 'You look pale. What’s wrong?', options: ['の', 'なの', 'か'], answer: 0, why: 'Asking about what you notice → どうしたの？ (どうしたか？ sounds unnatural).' },
      { type: 'mcq', prompt: '先生、明日も学校に来られる＿＿か。', promptEn: 'Sensei, will you be at school tomorrow too?', options: ['んです', 'の', 'なの'], answer: 0, contrast: true, why: 'To a teacher → polite んですか.' },
      { type: 'fill', prompt: 'え、もう食べ終わった＿＿？早いね。', promptEn: 'What, you’ve finished eating already? That was fast.', accept: ['の'], why: 'Past + の？ — asking about what you notice.' },
      { type: 'fill', prompt: 'わあ、かわいい犬！名前、何て言う＿＿？', promptEn: 'Aww, cute dog! What’s its name?', accept: ['の'], why: '何て言うの？ — friendly casual question.' },
      { type: 'transform', prompt: 'どこに行くんですか。', instruction: 'Ask a friend casually with の.', accept: ['どこ行くの？', 'どこに行くの？'], why: 'んですか → の？' },
    ],
    pretest: { en: 'What’s wrong?', accept: ['どうしたの？', 'どうかしたの？', '何かあったの？'] },
    sayPrompts: [
      { ja: '友だちが急に泣き出しました。やさしく理由を聞いてください。', en: 'A friend suddenly starts crying. Gently ask what’s wrong.' },
      { ja: '友だちの新しい持ち物について、「〜の？」で三つ質問してください。', en: 'Ask a friend three questions about something new they have, using の？' },
    ],
    detect: {
      uses: [/(?:[るうくすつむぬぶぐいた]|な)の[？?]/.source],
      mistakes: [
        { re: /(?:本当|大丈夫|元気|好き|学生|休み)の[？?]/.source, note: 'Nouns and な-adjectives need な: 本当なの？', sample: 'それ、本当の？' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.ba-ii-noni', lang: 'ja', order: 40018, level: 'N3', title: '〜ばいいのに・〜たらいいのに',
    meaning: 'I wish… / if only… / they should just… (but it isn’t happening)',
    formation: {
      rule: 'ば-form / たら / なら + いいのに · past regret: 〜ばよかったのに · also 〜といいのに',
      examples: [{ from: '晴れる', to: '晴れればいいのに' }, { from: '休み', to: '休みだったらいいのに' }, { from: '言ってくれる', to: '言ってくれればよかったのに' }],
    },
    explanation: {
      en: 'ばいいのに (or たらいいのに) wishes for something that isn’t so: 毎日休みだったらいいのに “I wish every day were a day off”. About someone else it’s mild criticism — advice they won’t take: 嫌なら断ればいいのに “If she doesn’t like it, she should just say no”. For the past, よかったのに: 言ってくれればよかったのに “You could have told me”. Plain ばいい is neutral advice with no regret.',
      jaEasy: '「〜ばいいのに」「〜たらいいのに」は「そう なって ほしいけど、そう ではない」と いう 気持ちです。ほかの 人に ついて 言うと「そう すれば いいのに（しない）」と いう いみに なります。',
    },
    contrasts: [
      { pattern: '〜ばいい', meaning: 'neutral advice: just do X', note: '' },
      { pattern: '〜ばよかった', meaning: 'I should have (my own regret)', note: '' },
    ],
    examples: [
      { ja: '毎日が休みだったらいいのに。', en: 'I wish every day were a day off.' },
      { ja: 'もう少し近くに住んでいればいいのに。', en: 'I wish you lived a bit closer.' },
      { ja: '嫌なら、はっきり断ればいいのに。', en: 'If she doesn’t like it, she should just say no.' },
      { ja: '遅れるなら、連絡してくれればよかったのに。', en: 'If you were going to be late, you could have let me know.' },
    ],
    checks: [
      { type: 'mcq', prompt: '明日、雨が＿＿いいのに。', promptEn: 'I wish it wouldn’t rain tomorrow.', options: ['降らなければ', '降れば', '降ったら'], answer: 0, why: 'Wishing it won’t happen → ない-form ば: 降らなければいいのに.' },
      { type: 'mcq', prompt: '「どうすれば上手になりますか。」「毎日少しずつ練習＿＿ですよ。」', promptEn: '“How can I get better?” “You just need to practice a little every day.”', options: ['すればいい', 'すればいいのに', 'すればよかったのに'], answer: 0, contrast: true, why: 'Neutral advice → すればいい. のに adds “but you don’t”.' },
      { type: 'fill', prompt: 'せっかくの休みなのに雨か。晴れれ＿＿のに。', promptEn: 'Rain on my day off… I wish it were sunny.', accept: ['ばいい', 'ばよかった'], why: '晴れればいいのに — a wish that isn’t coming true.' },
      { type: 'fill', prompt: '好きなら、早く告白し＿＿いいのに。', promptEn: 'If he likes her, he should just confess already.', accept: ['たら', 'ちゃえば', 'ちゃったら'], why: '告白したらいいのに — advice he isn’t taking.' },
      { type: 'transform', prompt: 'ここにコンビニがあったら便利だ。でも、ない。', instruction: 'Wish for it with たらいいのに.', accept: ['ここにコンビニがあったらいいのに。', 'ここにコンビニがあればいいのに。'], why: 'あったら / あれば + いいのに.' },
    ],
    pretest: { en: 'I wish every day were a day off.', accept: ['毎日休みだったらいいのに。', '毎日が休みだったらいいのに。', '毎日休みならいいのに。', '毎日休みだといいのに。'] },
    sayPrompts: [
      { ja: '「〜ばいいのに」と思うことを三つ言ってください。', en: 'Say three things you wish were true.' },
      { ja: '友だちや家族の困った習慣について、「〜ばいいのに」で話してください。', en: 'Talk about a friend’s or family member’s annoying habit with ばいいのに.' },
    ],
    detect: {
      uses: [/(?:ば|[ただ]ら|なら|(?<!っ)と)(?:いい|良い|よかった|良かった)のに/.source],
      mistakes: [
        { re: /[るうくすつむぬぶぐ]ばいいのに/.source, note: 'Use the ば-form: 休めればいい, 行けばいい — not dictionary form + ば.', sample: '毎日休めるばいいのに。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.mitaina', lang: 'ja', order: 40019, level: 'N3', title: '〜みたいな・〜って感じ',
    meaning: 'like, … — loosely quoting a reaction or summing up a vibe',
    formation: {
      rule: 'quote / phrase / sentence + みたいな (感じ) · 〜って感じ · deliberately vague',
      examples: [{ from: '「え、まじ？」', to: '「え、まじ？」みたいな' }, { from: 'もう無理', to: 'もう無理って感じ' }],
    },
    explanation: {
      en: 'Young speakers use みたいな and って感じ much like English “like…” or “kind of…”, to quote a reaction loosely or sum up a feeling without committing: 先生が来て、「やばい」みたいな “The teacher walked in, and we were like, ‘uh-oh’”. もう限界って感じ “I’m kind of at my limit”. It’s very casual and vague on purpose. Don’t confuse it with みたいだ “seems”: 雨みたいだ “looks like rain”.',
      jaEasy: '「みたいな」「って感じ」は、気持ちや 反応を ざっくり 言う 若者の 話し言葉です。「『え、まじ？』みたいな」。「雨みたいだ」（〜ようだ）とは ちがいます。',
    },
    contrasts: [
      { pattern: '〜みたいだ（様子）', meaning: 'seems / looks like', note: '' },
      { pattern: '〜って（引用）', meaning: 'straight quoting', note: '' },
    ],
    examples: [
      { ja: '急に先生が入ってきて、みんな「やばい」みたいな顔してた。', en: 'The teacher suddenly walked in and everyone had this “uh-oh” face.' },
      { ja: '昨日は一日中寝てて、「もう何もしたくない」って感じだった。', en: 'I slept all day yesterday — I was kind of like, “I don’t wanna do anything.”' },
      { ja: '彼、すごく優しくて、お兄ちゃんみたいな感じ。', en: 'He’s really kind — kind of like a big brother.' },
      { ja: '合格したって聞いて、「え、うそ！」みたいな。', en: 'When I heard I’d passed, I was like, “No way!”' },
    ],
    checks: [
      { type: 'mcq', prompt: 'プレゼントをもらって、『え、私に？』＿＿。すごくうれしかった。', promptEn: 'When I got the present I was like, “For me?” I was so happy.', options: ['みたいな', 'みたいに', 'ように'], answer: 0, why: 'Loosely quoting a reaction → みたいな.' },
      { type: 'mcq', prompt: '空が暗いね。もうすぐ雨が降る＿＿。', promptEn: 'The sky is dark. It looks like it’s going to rain soon.', options: ['みたいだ', 'みたいな', 'みたいに'], answer: 0, contrast: true, why: '“Seems / looks like” → みたいだ.' },
      { type: 'fill', prompt: 'バイトの面接で緊張しすぎて、頭が真っ白、＿＿。', promptEn: 'I was so nervous at the job interview — my mind just went blank, like…', accept: ['みたいな', 'って感じ', 'みたいな感じ', 'って感じだった', 'みたいな感じだった'], why: 'Vague summing-up → みたいな / って感じ.' },
      { type: 'fill', prompt: '最近忙しすぎて、もう限界って＿＿。', promptEn: 'I’ve been so busy lately — I’m kind of at my limit.', accept: ['感じ', '感じだ', 'かんじ'], why: '〜って感じ = “kind of…”.' },
      { type: 'transform', prompt: '彼女は『もう知らない』と言っているような態度だった。', instruction: 'Say it loosely, the young way, with みたいな感じ.', accept: ['彼女、「もう知らない」みたいな感じだった。', '彼女は「もう知らない」みたいな感じだった。', '彼女、「もう知らない」って感じだった。'], why: 'Quote + みたいな感じ.' },
    ],
    pretest: { en: 'When I heard I’d passed, I was like, “No way!”', accept: ['合格したって聞いて、「え、うそ！」みたいな。', '合格したって聞いて、「うそでしょ」みたいな感じだった。', '受かったって聞いて、「え、まじ？」みたいな。', '合格したって聞いて、「え、うそ！」って感じだった。'] },
    sayPrompts: [
      { ja: '最近びっくりしたことを、「〜みたいな」を使って話してください。', en: 'Tell me about something that surprised you recently, using みたいな.' },
      { ja: '今の気分を「〜って感じ」で言ってください。', en: 'Describe your mood right now with って感じ.' },
    ],
    detect: {
      uses: [/みたいな(?:[。！？!?、…]|感じ|かんじ|顔|$)/.source, /って(?:感じ|かんじ)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tteiuka', lang: 'ja', order: 40020, level: 'N3', title: '〜っていうか・ていうか',
    meaning: 'I mean… / not so much X as Y / wait, actually… (switching topic)',
    formation: {
      rule: 'word / clause + っていうか (rather…) · sentence start: ていうか / てか (actually, by the way) · slightly more careful: というか',
      examples: [{ from: '嫌い', to: '嫌いっていうか' }, { from: '疲れた', to: '疲れたっていうか' }],
    },
    explanation: {
      en: 'っていうか (= というか) corrects or sharpens what you just said: 嫌いっていうか、ちょっと苦手 “It’s not that I hate it — I’m just not great with it”. At the start of a sentence, ていうか (or the even shorter てか) switches gears: “Wait, actually…”: ていうか、もうこんな時間じゃん！ Use というか in slightly more careful speech. Overused, it can sound blunt or sulky.',
      jaEasy: '「っていうか」は、前に 言った ことを 言いなおす ときに 使います。「嫌いっていうか、苦手」。文の はじめの「ていうか」「てか」は 話を かえる ときです。',
    },
    contrasts: [
      { pattern: '〜というより', meaning: 'more Y than X — written / careful', note: '' },
      { pattern: 'それより', meaning: 'more importantly — neutral', note: '' },
    ],
    examples: [
      { ja: '嫌いっていうか、ちょっと苦手なんだよね。', en: 'It’s not that I hate it — I’m just not good with it.' },
      { ja: '疲れたっていうか、もう眠い。', en: 'I’m not tired exactly — just sleepy.' },
      { ja: 'ていうか、もう十二時じゃん！帰らなきゃ。', en: 'Wait, it’s already twelve! I gotta go home.' },
      { ja: 'かわいいっていうか、きれいな感じの人だね。', en: 'She’s not cute so much as beautiful.' },
    ],
    checks: [
      { type: 'mcq', prompt: '怒ってる＿＿、ちょっと悲しいだけ。', promptEn: 'I’m not angry exactly — just a little sad.', options: ['っていうか', 'っていうと', 'って言えば'], answer: 0, why: 'Correcting yourself → っていうか. っていうと / って言えば mean “speaking of”.' },
      { type: 'mcq', prompt: '＿＿、もうこんな時間！帰らなきゃ。', promptEn: 'Wait — look at the time! I gotta go home.', options: ['ていうか', 'というより', 'っていうと'], answer: 0, why: 'Switching topic at the start of a sentence → ていうか.' },
      { type: 'mcq', prompt: '彼は天才＿＿、努力の人だ。', promptEn: 'He is less a genius than a man of hard work. (written)', options: ['というより', 'っていうか', 'ていうか'], answer: 0, contrast: true, why: 'Written comparison → というより. っていうか is spoken.' },
      { type: 'fill', prompt: '嫌い＿＿か、ちょっと苦手なんだよね。', promptEn: 'It’s not that I hate it — I’m just not good with it.', accept: ['っていう', 'という', 'ってゆう'], why: '嫌いっていうか (careful: というか).' },
      { type: 'fill', prompt: '疲れたっていう＿＿、もう眠い。', promptEn: 'I’m not tired exactly — just sleepy.', accept: ['か', 'より'], why: 'っていうか / っていうより = “or rather”.' },
      { type: 'transform', prompt: 'それはおいしくないのではなく、ちょっと辛すぎるんです。', instruction: 'Say it casually with っていうか.', accept: ['おいしくないっていうか、ちょっと辛すぎる。', 'おいしくないっていうか、ちょっと辛すぎるんだよね。', 'まずいっていうか、ちょっと辛すぎる。'], why: 'X っていうか Y.' },
    ],
    pretest: { en: 'It’s not that I hate it — I’m just not good with it.', accept: ['嫌いっていうか、ちょっと苦手なんだよね。', '嫌いっていうか、苦手。', '嫌いというか、苦手なんです。', '嫌いっていうか、ちょっと苦手。'] },
    sayPrompts: [
      { ja: '苦手な食べ物について、「〜っていうか」でくわしく説明してください。', en: 'Explain more precisely how you feel about a food you don’t like, using っていうか.' },
      { ja: '友だちとの会話で、「ていうか」を使って急に話題を変えてください。', en: 'In a chat with a friend, suddenly change the subject with ていうか.' },
    ],
    detect: {
      uses: [/(?:っ|^|[、。！？])て(?:いう|ゆう|言う)(?:か|より)/.source, /(?:^|[。！？])てか[、,]/.source, /と(?:いう|言う)か/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.te-moratte-ii', lang: 'ja', order: 40021, level: 'N3', title: '〜てくれる？・〜てもらっていい？',
    meaning: 'can you…? / could I get you to…? — everyday casual requests',
    formation: {
      rule: 'て-form + くれる？ / くれない？ / もらっていい？ / もらえる？ · polite: 〜てもらってもいいですか / 〜ていただいてもいいですか',
      examples: [{ from: '手伝う', to: '手伝ってくれる？' }, { from: '見る', to: '見てもらっていい？' }, { from: '待つ', to: '待ってもらえる？' }],
    },
    explanation: {
      en: 'Among friends, requests are questions about receiving a favour: これ持ってくれる？ “Can you hold this?”, くれない？ is softer. 〜てもらっていい？ (“is it OK if I have you…?”) is extremely common now, and its polite form 〜てもらってもいいですか is everywhere in shops and offices. Use 〜てもらえる？ / もらえない？ for a bigger favour. Plain 待って！ is a direct command — fine in a hurry, but blunt.',
      jaEasy: '友だちに お願いする ときは「〜てくれる？」「〜てもらっていい？」を よく 使います。ていねいに 言うと「〜てもらってもいいですか」。「待って！」だけだと 少し つよいです。',
    },
    contrasts: [
      { pattern: '〜ていただけませんか', meaning: 'polite request to superiors / strangers', note: '' },
      { pattern: '〜て！', meaning: 'a direct command', note: '' },
    ],
    examples: [
      { ja: 'ごめん、これちょっと持ってくれる？', en: 'Sorry, can you hold this for a sec?' },
      { ja: 'この写真、あとで送ってもらっていい？', en: 'Could you send me this photo later?' },
      { ja: '悪いけど、駅まで迎えに来てもらえない？', en: 'Sorry, but could you come and pick me up at the station?' },
      { ja: 'すみません、ここに名前を書いてもらってもいいですか。', en: 'Excuse me, could you write your name here?' },
    ],
    checks: [
      { type: 'mcq', prompt: '手がいっぱいだから、ドア開けて＿＿？', promptEn: 'My hands are full — can you open the door?', options: ['くれる', 'あげる', 'もらう'], answer: 0, why: 'Asking for a favour → てくれる？ (開けてあげる？ = shall I open it for you?).' },
      { type: 'mcq', prompt: 'この書類、明日までに見て＿＿いい？', promptEn: 'Could you look over this document by tomorrow?', options: ['もらって', 'くれて', 'あげて'], answer: 0, why: '〜てもらっていい？ = could I get you to…?' },
      { type: 'mcq', prompt: '部長、この資料を確認して＿＿か。', promptEn: '(To your department head) Could you check these materials?', options: ['いただけません', 'くれる', 'もらっていい'], answer: 0, contrast: true, why: 'To a superior → ていただけませんか.' },
      { type: 'fill', prompt: 'ごめん、ちょっと静かにして＿＿？今、電話中なんだ。', promptEn: 'Sorry, could you keep it down for a sec? I’m on the phone.', accept: ['くれる', 'くれない', 'もらっていい', 'もらえる', 'もらえない'], why: 'Casual request → てくれる？ / てもらっていい？' },
      { type: 'fill', prompt: 'すみません、ここに住所を書いて＿＿いいですか。', promptEn: 'Excuse me, could you write your address here?', accept: ['もらっても', 'いただいても', 'もらって'], why: '〜てもらってもいいですか — the everyday polite request.' },
      { type: 'transform', prompt: 'この荷物を運んでください。', instruction: 'Ask a friend casually with 〜てもらっていい？', accept: ['この荷物、運んでもらっていい？', 'この荷物を運んでもらっていい？'], why: '運んで + もらっていい？' },
    ],
    pretest: { en: 'Can you hold this for a sec?', accept: ['これ、ちょっと持ってくれる？', 'ちょっとこれ持ってもらっていい？', 'これちょっと持ってもらえる？', 'これ、持ってくれない？'] },
    sayPrompts: [
      { ja: '友だちに、手伝ってほしいことを二つお願いしてください。', en: 'Ask a friend for help with two things.' },
      { ja: 'お店の人に、ていねいに何かをお願いしてください。', en: 'Politely ask a shop assistant to do something for you.' },
    ],
    detect: {
      uses: [/[てで]くれ(?:る|ない)(?:かな)?[？?]/.source, /[てで]もら(?:って(?:も)?いい|え(?:る|ない)[？?])/.source, /[てで]いただいて(?:も)?いい/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tte-koto', lang: 'ja', order: 40022, level: 'N3', title: '〜ってこと？',
    meaning: 'so you mean…? — checking you’ve understood',
    formation: {
      rule: 'plain form + ってこと？ · nouns: 中止ってこと？ · polite: 〜ということですか · 〜ってことは… = which means…',
      examples: [{ from: '来られない', to: '来られないってこと？' }, { from: '中止', to: '中止ってこと？' }],
    },
    explanation: {
      en: 'ってこと？ (from ということ？) restates what someone said to check you’ve got it: “So you mean…?”. 「明日はちょっと…」「来られないってこと？」 “So you can’t come?”. ってことは… starts a conclusion: “which means…”. The polite version, ということですか, is very useful in shops and at work: 今日は予約がいっぱいということですか？. Plain の？ just asks; ってこと？ restates in your own words.',
      jaEasy: '「〜ってこと？」は、相手の 話を 自分の 言葉で 言いなおして「そういう いみ？」と たしかめる 言い方です。ていねいに 言うと「〜ということですか」です。',
    },
    contrasts: [
      { pattern: '〜の？', meaning: 'asking for an explanation', note: '' },
      { pattern: '〜っけ', meaning: 'checking something you forgot', note: '' },
    ],
    examples: [
      { ja: '「明日はちょっと…」「え、来られないってこと？」', en: '“Tomorrow’s a bit…” “Wait, so you can’t come?”' },
      { ja: 'つまり、全部やり直しってこと？', en: 'So basically we have to redo everything?' },
      { ja: '今日は予約がいっぱいということですか。', en: 'So you’re saying you’re fully booked today?' },
      { ja: '電車が止まってるってことは、今日は遅刻だね。', en: 'If the trains are stopped, that means we’ll be late today.' },
    ],
    checks: [
      { type: 'mcq', prompt: '明日の試合、雨で中止＿＿？', promptEn: 'So tomorrow’s match is cancelled because of the rain?', options: ['ってこと', 'ってもの', 'っていう'], answer: 0, why: 'Restating to check → ってこと？' },
      { type: 'mcq', prompt: 'あれ、この店の名前、何だった＿＿？', promptEn: 'Huh, what was this shop’s name again?', options: ['っけ', 'ってこと', 'ということ'], answer: 0, contrast: true, why: 'Something you forgot → っけ.' },
      { type: 'fill', prompt: 'え、じゃあ明日は休みって＿＿？やった！', promptEn: 'Wait, so that means tomorrow’s a day off? Yay!', accept: ['こと', 'ことだよね', 'ことね'], why: '休みってこと？ — checking the meaning.' },
      { type: 'fill', prompt: 'すみません、今日はもう予約できない＿＿ですか。', promptEn: 'Excuse me, so you’re saying I can’t book for today any more?', accept: ['ということ', 'ってこと'], alsoOk: ['ん', 'の'], why: 'Polite restating → ということですか.' },
      { type: 'transform', prompt: 'つまり、全部やり直さなければならないのですか。', instruction: 'Check your understanding casually with ってこと？', accept: ['つまり、全部やり直しってこと？', 'つまり、全部やり直さなきゃいけないってこと？', 'つまり、全部やり直すってこと？', '全部やり直しってこと？'], why: 'Restate + ってこと？' },
    ],
    pretest: { en: 'So you can’t come?', accept: ['来られないってこと？', '来れないってこと？', 'じゃあ、来られないってこと？', '来られないということですか。'] },
    sayPrompts: [
      { ja: '友だちの言ったことを、「〜ってこと？」で言いなおしてたしかめてください。', en: 'Restate what a friend said to check it, using ってこと？' },
      { ja: 'お店の人の説明を、「〜ということですか」でていねいにたしかめてください。', en: 'Politely check a shop assistant’s explanation with ということですか.' },
    ],
    detect: {
      uses: [/(?:って|という)こと(?:[？?]|は|ですか|でしょうか|だよね|ね|だよ)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.nante', lang: 'ja', order: 40023, level: 'N3', title: '〜なんて',
    meaning: 'to think that… / the likes of… — surprise, disbelief, dismissal',
    formation: {
      rule: 'noun + なんて · plain form + なんて · 〜なんて！ (shock) · なんて + adjective + んだろう = how…!',
      examples: [{ from: '宿題', to: '宿題なんて' }, { from: '優勝する', to: '優勝するなんて' }, { from: 'きれい', to: 'なんてきれいなんだろう' }],
    },
    explanation: {
      en: 'なんて shows a strong feeling about what comes before it — surprise, disbelief, or looking down on it. 彼が優勝するなんて！ “I can’t believe he won!”. 宿題なんてやりたくない “I don’t want to do stupid homework”. About yourself it’s modest: 私なんて全然だめ “Someone like me is hopeless”. At the start, なんて…んだろう is “How…!”: なんてきれいなんだろう. なんか is the softer, vaguer cousin.',
      jaEasy: '「なんて」は、おどろいたり、「そんな もの」と かるく 見たり する ときに 使います。「彼が 優勝するなんて！」「宿題なんて したくない」。',
    },
    contrasts: [
      { pattern: '〜なんか', meaning: 'softer, vaguer “stuff like”', note: '' },
      { pattern: '〜など', meaning: 'written “etc.”', note: '' },
    ],
    examples: [
      { ja: 'まさか、あの二人が付き合ってるなんて！', en: 'No way — those two are dating?!' },
      { ja: 'テストの前の日に遊ぶなんて、信じられない。', en: 'I can’t believe you’d go out the day before a test.' },
      { ja: '私なんて、まだまだだよ。', en: 'Me? I’ve still got a long way to go.' },
      { ja: '雨の日に洗車するなんて、意味ないじゃん。', en: 'Washing the car on a rainy day is pointless.' },
      { ja: 'なんてきれいな景色なんだろう。', en: 'What a beautiful view!' },
    ],
    checks: [
      { type: 'mcq', prompt: '一人で富士山に登った＿＿、すごいね！', promptEn: 'You climbed Mt Fuji alone? That’s amazing!', options: ['なんて', 'なんか', 'なら'], answer: 0, why: 'Surprise about a fact → なんて.' },
      { type: 'mcq', prompt: '申し込みには、写真やパスポート＿＿が必要です。', promptEn: '(Official notice) Photos, a passport, etc. are required to apply.', options: ['など', 'なんて', 'なんか'], answer: 0, contrast: true, why: 'Neutral written “etc.” → など.' },
      { type: 'fill', prompt: 'あの真面目な田中くんが会社をやめた＿＿！', promptEn: 'I can’t believe serious Tanaka quit his job! (casual, shocked)', accept: ['なんて'], alsoOk: ['とは'], why: 'A shocking fact + なんて！' },
      { type: 'fill', prompt: '＿＿きれいな景色なんだろう。', promptEn: 'What a beautiful view! (casual exclamation)', accept: ['なんて'], alsoOk: ['なんと'], why: 'なんて + adjective + んだろう = how…!' },
      { type: 'transform', prompt: '彼が試験に落ちたのは信じられない。', instruction: 'Express shock with なんて.', accept: ['彼が試験に落ちたなんて、信じられない。', '彼が試験に落ちるなんて、信じられない。', '彼が試験に落ちたなんて！'], alsoOk: ['彼が試験に落ちたとは、信じられない。', '彼が試験に落ちるとは、信じられない。'], why: 'Fact + なんて.' },
    ],
    pretest: { en: 'I can’t believe those two are dating!', accept: ['あの二人が付き合ってるなんて！', 'あの二人が付き合ってるなんて、信じられない。', 'まさか、あの二人が付き合ってるなんて！', 'あの二人が付き合っているなんて信じられない。'] },
    sayPrompts: [
      { ja: '最近、「まさか〜なんて！」とおどろいたことを話してください。', en: 'Tell me about something recent that made you think “No way!”' },
      { ja: 'あなたにとって「〜なんて、ありえない」と思うことは何ですか。', en: 'What’s something you think is just unthinkable?' },
    ],
    detect: {
      uses: [/なんて(?![いう言読書呼聞]|った)/.source],
      mistakes: [],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.tatte', lang: 'ja', order: 40024, level: 'N3', title: '〜たって・〜だって（逆接）',
    meaning: 'even if… — casual ても',
    formation: {
      rule: 'た-form + って (= ても): 行ったって · い-adj: 高くたって · noun / な-adj + だって: 雨だって · いくら / どんなに + 〜たって = no matter how',
      examples: [{ from: '行く', to: '行ったって' }, { from: '高い', to: '高くたって' }, { from: '雨', to: '雨だって' }],
    },
    explanation: {
      en: 'たって is the spoken form of ても “even if”: 今から行ったって、間に合わないよ “Even if we go now, we won’t make it”. い-adjectives become くたって (高くたって買う), and nouns / な-adjectives take だって (雨だって行く). With いくら or どんなに it’s “no matter how”: いくら言ったって聞かない. Quoting って looks the same (行ったって言ってた “he said he went”) — the words after it tell you which.',
      jaEasy: '「〜たって」は「〜ても」の 話し言葉です。「今から 行ったって 間に合わない」。名詞は「雨だって」、い形容詞は「高くたって」に なります。',
    },
    contrasts: [
      { pattern: '〜ても', meaning: 'the standard form', note: '' },
      { pattern: '〜って（引用）', meaning: 'quoting: 行ったって言ってた', note: '' },
    ],
    examples: [
      { ja: '今から急いだって、もう間に合わないよ。', en: 'Even if we hurry now, we won’t make it.' },
      { ja: 'いくら説明したって、分かってくれない。', en: 'No matter how much I explain, he doesn’t get it.' },
      { ja: '高くたって、欲しいものは欲しい。', en: 'Even if it’s expensive, I want what I want.' },
      { ja: '雨だって、試合はやるよ。', en: 'We’re playing even if it rains.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'いくら＿＿、彼は来ないと思うよ。', promptEn: 'No matter how long you wait, I don’t think he’ll come.', options: ['待ったって', '待つって', '待ってって'], answer: 0, why: 'いくら + た-form + って = no matter how.' },
      { type: 'mcq', prompt: '少し＿＿、この店のほうがいい。', promptEn: 'Even if it’s a bit expensive, this shop is better.', options: ['高くたって', '高いたって', '高いって'], answer: 0, why: 'い-adjectives: 高い → 高くたって.' },
      { type: 'mcq', prompt: '田中さん、昨日の飲み会に＿＿言ってたよ。', promptEn: 'Tanaka said he went to last night’s drinks.', options: ['行ったって', '行っても', '行くなら'], answer: 0, contrast: true, why: 'Here って quotes what he said (followed by 言ってた) — not “even if”.' },
      { type: 'fill', prompt: '今からタクシーに乗っ＿＿、間に合わないよ。', promptEn: 'Even if we take a taxi now, we won’t make it. (casual — not ても)', accept: ['たって'], alsoOk: ['ても'], why: '乗っても → 乗ったって.' },
      { type: 'fill', prompt: 'どんなに眠＿＿、宿題はやらなきゃ。', promptEn: 'No matter how sleepy you are, you’ve gotta do your homework. (casual — not ても)', accept: ['くたって'], alsoOk: ['くても'], why: '眠い → 眠くたって.' },
      { type: 'transform', prompt: '雨が降っても、行きます。', instruction: 'Make it casual with たって.', accept: ['雨が降ったって、行くよ。', '雨が降ったって行く。', '雨が降ったって、行きます。', '雨だって行くよ。'], why: 'ても → たって (noun: だって).' },
    ],
    pretest: { en: 'Even if we hurry now, we won’t make it.', accept: ['今から急いだって、間に合わないよ。', '今から急いだって、もう間に合わない。', '今急いだって間に合わないよ。'] },
    sayPrompts: [
      { ja: '「いくら〜たって、〜」で、あきらめていることを話してください。', en: 'Talk about something you’ve given up on, with いくら…たって.' },
      { ja: 'どんなことがあっても続けたいことは何ですか。「〜たって」を使ってください。', en: 'What will you keep doing no matter what? Use たって.' },
    ],
    detect: {
      uses: [/(?<=[^\s、。！？「])(?:(?<![あわ当渡語])た|だ)って(?![。！？!?言い聞話さ]|$)/.source],
      mistakes: [
        { re: /(?:高|安|寒|暑|眠|痛|遠|近|忙し|難し|おいし)いたって/.source, note: 'い-adjectives use くたって: 高くたって.', sample: '高いたって買う。' },
      ],
    },
    taeKim: null,
  },

  {
    id: 'ja.g.teru-teku', lang: 'ja', order: 40025, level: 'N4', title: '〜てる・〜てく（縮約）',
    meaning: 'spoken contractions: ている → てる, ていた → てた, ていく → てく',
    formation: {
      rule: 'ている → てる · でいる → でる · ていた → てた · ていく → てく · ていって → てって · (ておく → とく: see 〜ておく)',
      examples: [{ from: '見ている', to: '見てる' }, { from: '読んでいる', to: '読んでる' }, { from: '持っていく', to: '持ってく' }, { from: '寝ていた', to: '寝てた' }],
    },
    explanation: {
      en: 'In casual speech the い of ている and ていく usually disappears: 何してる？ “What are you up to?”, 知ってた？ “Did you know?”, 傘持ってく？ “Taking an umbrella?”. With で-verbs: 読んでる, 遊んでた. 持ってって is the て-form of 持っていく (“take it with you”). These are normal with friends and even in casual polite speech (知ってます). Avoid them in formal writing.',
      jaEasy: '話す ときは「ている」の「い」が よく なくなります。「食べてる」「知ってた」。「ていく」も「てく」に なります。「持ってく」。',
    },
    contrasts: [
      { pattern: '〜ておく → 〜とく', meaning: 'do in advance', note: '' },
      { pattern: '〜てくる', meaning: 'come / do and come back (no contraction)', note: 'てく (go) ≠ てくる (come).' },
    ],
    examples: [
      { ja: '今、何してる？', en: 'What are you up to right now?' },
      { ja: 'その話、知ってた？', en: 'Did you know about that?' },
      { ja: '雨降りそうだから、傘持ってく。', en: 'It looks like rain, so I’ll take an umbrella.' },
      { ja: '昨日の夜、ずっとドラマ見てた。', en: 'I was watching dramas all last night.' },
      { ja: 'ちょっとコンビニ寄ってくね。', en: 'I’m gonna stop by the convenience store.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ごめん、今ご飯＿＿から、あとで電話するね。', promptEn: 'Sorry, I’m eating right now, so I’ll call you later.', options: ['食べてる', '食べとく', '食べてく'], answer: 0, why: 'In the middle of it → 食べている → 食べてる.' },
      { type: 'mcq', prompt: '明日のパーティー、何か＿＿？', promptEn: 'Should I bring something to tomorrow’s party?', options: ['持ってく', '持ってる', '持ってた'], answer: 0, why: '持っていく (take along) → 持ってく.' },
      { type: 'mcq', prompt: '旅行の前に、ホテルを予約＿＿ね。', promptEn: 'I’ll book the hotel before the trip (in advance).', options: ['しとく', 'してく', 'してる'], answer: 0, contrast: true, why: 'Doing it in advance → しておく → しとく.' },
      { type: 'fill', prompt: '「ねえ、今どこ？」「駅で待っ＿＿よ。」', promptEn: '“Hey, where are you?” “I’m waiting at the station.” (casual, contracted)', accept: ['てる'], alsoOk: ['ている'], why: '待っている → 待ってる.' },
      { type: 'fill', prompt: '雨が降るかもしれないから、傘を持っ＿＿ね。', promptEn: 'It might rain, so I’ll take an umbrella with me. (casual, contracted)', accept: ['てく'], alsoOk: ['ていく'], why: '持っていく → 持ってく.' },
      { type: 'transform', prompt: '彼女のこと、知っていた？', instruction: 'Contract it the way people actually speak.', accept: ['彼女のこと、知ってた？'], why: '知っていた → 知ってた.' },
    ],
    pretest: { en: 'What are you up to right now?', accept: ['今、何してる？', '今何してるの？', '今、何やってる？'] },
    sayPrompts: [
      { ja: '今、何をしているか、友だちにメッセージで言うように話してください。', en: 'Say what you’re doing right now, as if texting a friend.' },
      { ja: '子どものころ、毎日何をしてたか話してください。', en: 'Talk about what you used to do every day as a kid.' },
    ],
    detect: {
      uses: [/(?<![捨育建慌当立企隔茹撫奏秀])[てで](?:る|た)(?![くまべい])/.source, /[てで]く(?![るれださだ])/.source, /[てで]って/.source],
      mistakes: [],
    },
    taeKim: null,
  },
];
