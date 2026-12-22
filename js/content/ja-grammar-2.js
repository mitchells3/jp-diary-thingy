// js/content/ja-grammar-2.js — grammar beyond Tae Kim's guide: the rest of useful N3 (order 10000–19999) and core N2
// (order 20000–29999), most useful first within each band. See CONTRACT.md "v5". Written by us, reviewed item by item.
// Extra fields (ignored by the app, used by tools/check-content.mjs):
//   check.contrast: true — the correct answer is one of the confusable patterns, not this point
//   mistake.sample       — a wrong sentence the mistake regex must catch

export const JA_GRAMMAR_2 = [
  // ═════════════ N3 remainder ═════════════
  {
    id: 'ja.g.uchi-ni', lang: 'ja', order: 10010, level: 'N3', title: '〜うちに',
    meaning: 'while (it’s still so) · before it changes · while doing, without noticing',
    formation: {
      rule: 'dictionary form / 〜ている + うちに · ない-form + うちに (before…) · い-adj + うちに · な-adj + なうちに · noun + のうちに',
      examples: [{ from: '温かい', to: '温かいうちに' }, { from: '暗くならない', to: '暗くならないうちに' }, { from: '学生', to: '学生のうちに' }, { from: '元気', to: '元気なうちに' }],
    },
    explanation: {
      en: 'うちに means “while a state lasts” — usually with the message “so do it now, before it changes”: 温かいうちに食べて “eat it while it’s warm”. After a ない-form it means “before something happens”: 暗くならないうちに帰ろう. A third use: while doing A, B happened without you noticing: 話しているうちに眠くなった. Unlike 間に, うちに carries the feeling of a limited chance or a gradual change.',
      jaEasy: '「うちに」は「その じょうたいが 変わる 前に」と いう いみです。「温かいうちに 食べて」。「〜ないうちに」は「〜に なる 前に」です。「〜ているうちに」は、している 間に いつのまにか 何かが 変わった ときに 使います。',
    },
    contrasts: [
      { pattern: '〜間（に）', meaning: 'during (a fixed period)', note: '間 is neutral time; うちに adds “before it changes / while you still can”.' },
      { pattern: '〜前に', meaning: 'before', note: 'Takes the dictionary form only: 暗くなる前に (never ×暗くならない前に).' },
    ],
    examples: [
      { ja: '温かいうちに、どうぞ召し上がってください。', en: 'Please eat it while it’s warm.' },
      { ja: '若いうちに、いろいろな国に行ってみたい。', en: 'I want to visit lots of countries while I’m young.' },
      { ja: '暗くならないうちに、帰りましょう。', en: 'Let’s go home before it gets dark.' },
      { ja: '友だちと話しているうちに、元気が出てきた。', en: 'As I talked with my friend, I started to feel better.' },
    ],
    checks: [
      { type: 'mcq', prompt: '冷めない＿＿、早く食べてね。', promptEn: 'Eat it quickly before it gets cold.', options: ['うちに', '間に', '前に'], answer: 0, why: 'ない-form + うちに = before something happens. 前に only takes the dictionary form (冷める前に).' },
      { type: 'fill', prompt: '忘れない＿＿、メモしておこう。', promptEn: 'Let me jot it down before I forget.', accept: ['うちに'], alsoOk: ['ように'], why: 'ない-form + うちに = before it happens. (前に can’t follow a ない-form.)' },
      { type: 'mcq', prompt: '夏休みの＿＿、ずっと実家にいた。', promptEn: 'I was at my parents’ place for the whole summer break.', options: ['間', 'うちに', '前に'], answer: 0, contrast: true, why: 'For the whole length of a period (with ずっと), use 間. うちに is for doing something at some point before a state ends.' },
      { type: 'fill', prompt: '熱い＿＿、どうぞ飲んでください。', promptEn: 'Please drink it while it’s hot.', accept: ['うちに'], why: 'い-adjective + うちに: drink it before it cools down.' },
      { type: 'transform', prompt: '雨が降る前に、洗濯物を入れよう。', instruction: 'Rewrite with 〜ないうちに (before it starts raining).', accept: ['雨が降らないうちに、洗濯物を入れよう。', '雨が降らないうちに、洗濯物を取り込もう。'], why: 'Dictionary form + 前に → ない-form + うちに: 降らないうちに.' },
    ],
    pretest: { en: 'Please eat it while it’s warm.', accept: ['温かいうちに食べてください。', '温かいうちに、どうぞ食べてください。', '温かいうちに召し上がってください。', '温かいうちに食べて。'] },
    sayPrompts: [
      { ja: '若いうちに、何をしておきたいですか。', en: 'What do you want to do while you’re young?' },
      { ja: '今年のうちに、やっておきたいことは何ですか。', en: 'What do you want to get done before this year is over?' },
    ],
    detect: {
      uses: [/[いうくぐすつぬぶむるな]うちに/.source, /(?:学生|子ども|子供|今日|今年|今週|今月|今夜|午前|午後|休み|最初|春|夏|秋|冬|朝|昼|夜)のうちに/.source],
      mistakes: [
        { re: /ない前に/.source, note: '前に takes the dictionary form (暗くなる前に). For “before it happens” with ない, use 〜ないうちに.', sample: '暗くならない前に帰ろう。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.koto-ga-aru-sometimes', lang: 'ja', order: 10020, level: 'N3', title: '〜ことがある・〜こともある（時々）',
    meaning: 'sometimes… / there are times when…',
    formation: {
      rule: 'dictionary form / ない-form + ことがある · 〜こともある = “it can happen too” · (compare た-form + ことがある = have done before)',
      examples: [{ from: '寝坊する', to: '寝坊することがある' }, { from: '食べない', to: '食べないことがある' }, { from: '遅れる', to: '遅れることもある' }],
    },
    explanation: {
      en: 'Dictionary form or ない-form + ことがある says something happens sometimes, not always: 朝ご飯を食べないことがある “sometimes I skip breakfast”. こともある softens it — “that can happen too”. Don’t mix it up with た-form + ことがある, which is about experience (“I have done…”). For frequent habits use よく or 〜ことが多い instead.',
      jaEasy: '「辞書形・ない形＋ことがある」は「ときどき 〜する」と いう いみです。「こともある」は「そういう 場合も ある」と いう やわらかい 言い方です。「た形＋ことがある」は けいけんの いみなので、ちがいます。',
    },
    contrasts: [
      { pattern: '〜たことがある', meaning: 'have done before (experience)', note: '日本に行ったことがある = I have been to Japan (at least once).' },
      { pattern: '〜ことにしている', meaning: 'make it a rule to…', note: 'A habit you chose, not something that just happens sometimes.' },
    ],
    examples: [
      { ja: '忙しいときは、昼ご飯を食べないことがある。', en: 'When I’m busy, I sometimes skip lunch.' },
      { ja: 'この電車は、雪の日に遅れることがあります。', en: 'This train is sometimes late on snowy days.' },
      { ja: '普段は自炊するけど、外で食べることもある。', en: 'I usually cook for myself, but sometimes I eat out too.' },
      { ja: '彼は優しいけど、たまに怒ることもある。', en: 'He’s kind, but he does get angry once in a while.' },
    ],
    checks: [
      { type: 'mcq', prompt: '週末は、友だちと朝まで＿＿ことがある。', promptEn: 'On weekends I sometimes stay out with friends until morning.', options: ['遊ぶ', '遊んだ', '遊ぼう'], answer: 0, why: 'Dictionary form + ことがある = sometimes. 遊んだことがある would mean “I have (once) stayed out…”.' },
      { type: 'mcq', prompt: '富士山には、一度＿＿ことがあります。', promptEn: 'I have climbed Mt Fuji once.', options: ['登った', '登る', '登らない'], answer: 0, contrast: true, why: 'Experience (“have done”) → た-form + ことがある. 登ることがある would mean “I sometimes climb it”.' },
      { type: 'fill', prompt: 'このエレベーターは、たまに止まる＿＿あります。', promptEn: 'This lift sometimes breaks down.', accept: ['ことが', 'ことも'], why: 'Dictionary form + ことがある / こともある = it sometimes happens.' },
      { type: 'fill', prompt: '寝坊して、授業に遅れる＿＿もある。', promptEn: 'Sometimes I oversleep and I’m late for class, too.', accept: ['こと'], why: '〜こともある: “that happens sometimes as well”.' },
      { type: 'transform', prompt: 'ときどき、朝ご飯を食べません。', instruction: 'Say “sometimes I don’t eat breakfast” with 〜ないことがある.', accept: ['朝ご飯を食べないことがあります。', '朝ご飯を食べないことがある。', 'ときどき朝ご飯を食べないことがあります。', 'ときどき朝ご飯を食べないことがある。'], why: 'ない-form + ことがある = there are times when I don’t…' },
    ],
    pretest: { en: 'When I’m busy, I sometimes skip lunch.', accept: ['忙しいとき、昼ご飯を食べないことがある。', '忙しいときは、昼ご飯を食べないことがあります。', '忙しいと、昼ご飯を抜くことがある。', '忙しいときは、昼ご飯を抜くことがあります。'] },
    sayPrompts: [
      { ja: 'いつもはしないけど、ときどきすることは何ですか。', en: 'What’s something you don’t usually do, but sometimes do?' },
      { ja: '日本語を話すとき、どんな失敗をすることがありますか。', en: 'What mistakes do you sometimes make when you speak Japanese?' },
    ],
    detect: {
      uses: [/(?<![たっだな])(?<!たい)こと(?:が|も)(?:ある|あり|あっ|あれ)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-tsuite', lang: 'ja', order: 10030, level: 'N3', title: '〜について・〜に関して',
    meaning: 'about / concerning (a topic)',
    formation: {
      rule: 'noun + について (everyday) · noun + に関して (more formal) · before a noun: 〜についての / 〜に関する + noun',
      examples: [{ from: '日本の文化', to: '日本の文化について' }, { from: 'この件', to: 'この件に関して' }, { from: '環境問題', to: '環境問題に関する本' }],
    },
    explanation: {
      en: 'について marks the topic you talk, think, write or ask about: 将来について考える “think about the future”. に関して means the same but sounds more formal — reports, emails, announcements. To describe a noun, use 〜についての or 〜に関する: 日本に関する本 “a book about Japan”. For “about” meaning roughly (an amount or time), use くらい or ごろ instead.',
      jaEasy: '「について」は、話す・考える・書く ことの テーマを 言います。「に関して」も 同じ いみですが、かたい 言い方です。名詞の 前では「〜についての」「〜に関する」に なります。',
    },
    contrasts: [
      { pattern: '〜くらい・〜ごろ', meaning: 'about (roughly an amount / a time)', note: '十分くらい, 三時ごろ — not について.' },
      { pattern: '〜に対して', meaning: 'towards / in response to', note: '日本について話す = talk about Japan; 親に対して失礼だ = rude towards your parents.' },
    ],
    examples: [
      { ja: '週末、友だちと将来について話した。', en: 'At the weekend I talked with a friend about the future.' },
      { ja: '日本の歴史について、もっと知りたいです。', en: 'I want to know more about Japanese history.' },
      { ja: '料金に関して、何かご質問はありますか。', en: 'Do you have any questions about the fees?' },
      { ja: '環境問題に関する本を読んでいます。', en: 'I’m reading a book about environmental issues.' },
    ],
    checks: [
      { type: 'mcq', prompt: '今日の授業で、日本の祭り＿＿発表しました。', promptEn: 'In class today I gave a presentation about Japanese festivals.', options: ['について', 'に対して', 'にとって'], answer: 0, why: 'The topic of a presentation → について.' },
      { type: 'fill', prompt: 'この件＿＿、後ほどメールでご連絡します。', promptEn: 'Regarding this matter, I’ll contact you by email later.', accept: ['に関して', 'について', 'に関しては', 'については'], why: 'The topic → について; に関して is the more formal version, good for work emails.' },
      { type: 'mcq', prompt: '駅まで歩いて十分＿＿かかります。', promptEn: 'It takes about ten minutes to walk to the station.', options: ['くらい', 'について', 'に関して'], answer: 0, contrast: true, why: '“About” = roughly an amount → くらい. について is only for topics.' },
      { type: 'fill', prompt: 'これは、日本の食文化に＿＿本です。', promptEn: 'This is a book about Japanese food culture.', accept: ['関する', 'ついての'], why: 'Before a noun: 〜に関する本 or 〜についての本.' },
      { type: 'transform', prompt: '先生と進路の話をしました。', instruction: 'Rephrase with 〜について: “I talked with my teacher about my future path.”', accept: ['先生と進路について話しました。', '進路について先生と話しました。', '先生と進路について話をしました。'], why: 'Topic + について + 話す.' },
    ],
    pretest: { en: 'I talked with a friend about the future.', accept: ['友だちと将来について話した。', '友だちと将来について話しました。', '友達と将来について話した。', '友達と将来について話しました。', '友だちと将来のことについて話した。'] },
    sayPrompts: [
      { ja: '最近、誰と何について話しましたか。', en: 'Who did you talk with recently, and what about?' },
      { ja: 'あなたの国の文化について、少し説明してください。', en: 'Explain a little about the culture of your country.' },
    ],
    detect: {
      uses: [/について/.source, /に(?:関|かん)(?:し|する)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-totte', lang: 'ja', order: 10040, level: 'N3', title: '〜にとって',
    meaning: 'for… / to… (from someone’s point of view)',
    formation: {
      rule: 'person / group + にとって · 〜にとっては (contrast) · 〜にとっての + noun',
      examples: [{ from: '私', to: '私にとって' }, { from: '子ども', to: '子どもにとっては' }, { from: '学生', to: '学生にとっての問題' }],
    },
    explanation: {
      en: 'にとって gives the point of view from which something is judged: 私にとって、家族が一番大切です “for me, family matters most”. What follows is an evaluation — important, difficult, a big chance, a problem. It isn’t “for” in the sense of doing something for someone’s benefit (that’s 〜のために). Add は to contrast: 子どもにとっては難しい “for children, at least, it’s hard”.',
      jaEasy: '「にとって」は「その 人から 見ると」と いう いみです。あとに「大切だ」「むずかしい」など、ひょうかの ことばが 来ます。「だれかの ために 何かを する」ときは「ために」を 使います。',
    },
    contrasts: [
      { pattern: '〜のために', meaning: 'for the sake of / for someone’s benefit', note: '母のためにケーキを作った — an action done for someone.' },
      { pattern: '〜として', meaning: 'as (in the role of)', note: '私として = speaking in my role; 私にとって = from my point of view.' },
    ],
    examples: [
      { ja: '私にとって、家族は一番大切なものです。', en: 'For me, my family is the most important thing.' },
      { ja: '敬語は、外国人にとって難しいと思う。', en: 'I think keigo is hard for foreigners.' },
      { ja: '子どもにとっては、毎日が冒険だ。', en: 'For children, every day is an adventure.' },
      { ja: 'この留学は、私にとっていい経験になった。', en: 'Studying abroad turned out to be a great experience for me.' },
    ],
    checks: [
      { type: 'mcq', prompt: '漢字は、私＿＿一番難しい。', promptEn: 'For me, kanji are the hardest part.', options: ['にとって', 'のために', 'に対して'], answer: 0, why: 'A judgement from my point of view → にとって.' },
      { type: 'mcq', prompt: '母の＿＿、誕生日ケーキを作った。', promptEn: 'I made a birthday cake for my mum.', options: ['ために', 'にとって', 'について'], answer: 0, contrast: true, why: 'Doing something for someone’s benefit → 〜のために. にとって is for judgements.' },
      { type: 'fill', prompt: '学生＿＿、夏休みは一番楽しい時期だ。', promptEn: 'For students, the summer holidays are the best time of year.', accept: ['にとって', 'にとっては'], alsoOk: ['には'], why: 'Viewpoint + にとって + evaluation.' },
      { type: 'fill', prompt: 'この仕事は、私に＿＿大きなチャンスだ。', promptEn: 'This job is a big chance for me.', accept: ['とって', 'とっては'], why: '私にとって = from my point of view.' },
      { type: 'transform', prompt: '私の意見では、健康が一番大切だ。', instruction: 'Say “for me, health is the most important thing” with 〜にとって.', accept: ['私にとって、健康が一番大切だ。', '私にとっては、健康が一番大切だ。', '私にとって、健康が一番大切です。', '私にとっては、健康が一番大切です。'], why: '私にとって + evaluation.' },
    ],
    pretest: { en: 'For me, family is the most important thing.', accept: ['私にとって、家族が一番大切です。', '私にとって、家族は一番大切なものです。', '私にとって、家族が一番大事です。', '私にとって家族が一番大切だ。'] },
    sayPrompts: [
      { ja: 'あなたにとって、一番大切なものは何ですか。', en: 'What’s the most important thing to you?' },
      { ja: '日本語の中で、あなたにとって難しいことは何ですか。', en: 'What’s hard about Japanese, for you?' },
    ],
    detect: {
      uses: [/にとって/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.to-shite', lang: 'ja', order: 10050, level: 'N3', title: '〜として',
    meaning: 'as… (in the role, status or capacity of)',
    formation: {
      rule: 'noun + として · 〜としては (as far as … is concerned) · 〜としての + noun',
      examples: [{ from: '留学生', to: '留学生として' }, { from: '趣味', to: '趣味として' }, { from: '私', to: '私としては' }],
    },
    explanation: {
      en: 'として gives the role, status or category something is in: 留学生として日本に来た “came to Japan as an exchange student”, 趣味として写真を撮る “take photos as a hobby”. 〜としては can mean “speaking as…”: 私としては賛成です “personally, I’m for it”. Don’t confuse it with 〜にとって (a judgement from someone’s point of view) or 〜ようとして (trying to).',
      jaEasy: '「として」は「〜の 立場で」「〜の 役で」と いう いみです。「留学生として 来た」「趣味として 写真を 撮る」。',
    },
    contrasts: [
      { pattern: '〜にとって', meaning: 'for (from someone’s viewpoint)', note: '私にとって初めての経験 = a first for me.' },
      { pattern: '〜で', meaning: 'by / with / at', note: 'バスで行く — a means, not a role.' },
    ],
    examples: [
      { ja: '去年、留学生として日本に来ました。', en: 'I came to Japan last year as an exchange student.' },
      { ja: '趣味として、毎週写真を撮っています。', en: 'I take photos every week as a hobby.' },
      { ja: '彼はリーダーとして、みんなをまとめた。', en: 'As the leader, he brought everyone together.' },
      { ja: '私としては、この案に賛成です。', en: 'Personally, I’m in favour of this plan.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'アルバイト＿＿、コンビニで働いています。', promptEn: 'I work at a convenience store as a part-timer.', options: ['として', 'にとって', 'について'], answer: 0, why: 'A role or status → として.' },
      { type: 'mcq', prompt: '一人暮らしは、私＿＿初めての経験だ。', promptEn: 'Living alone is a first for me.', options: ['にとって', 'として', 'について'], answer: 0, contrast: true, why: 'A judgement from my point of view → にとって. として would need a role.' },
      { type: 'fill', prompt: '通訳＿＿、国際会議に参加した。', promptEn: 'I took part in an international conference as an interpreter.', accept: ['として'], why: 'Role + として.' },
      { type: 'fill', prompt: '親＿＿、子どもの安全が一番心配です。', promptEn: 'As a parent, my children’s safety is my biggest worry.', accept: ['として', 'としては'], why: 'Speaking in the role of a parent → 親として(は).' },
      { type: 'transform', prompt: '彼はボランティアです。オリンピックで働きました。', instruction: 'Join them: “He worked at the Olympics as a volunteer.” (として)', accept: ['彼はボランティアとしてオリンピックで働きました。', '彼はオリンピックでボランティアとして働きました。', '彼はボランティアとしてオリンピックで働いた。', '彼はオリンピックでボランティアとして働いた。'], why: 'Role + として + action.' },
    ],
    pretest: { en: 'I came to Japan as an exchange student.', accept: ['留学生として日本に来ました。', '留学生として日本に来た。', '交換留学生として日本に来ました。'] },
    sayPrompts: [
      { ja: '学生として（または社会人として）、毎日どんなことを頑張っていますか。', en: 'As a student (or working adult), what do you work hard at every day?' },
      { ja: '趣味として、何をしていますか。', en: 'What do you do as a hobby?' },
    ],
    detect: {
      uses: [/(?<![うっ落])として/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-yotte', lang: 'ja', order: 10060, level: 'N3', title: '〜によって・〜による',
    meaning: 'depending on… / by… (a creator) / due to…',
    formation: {
      rule: 'noun + によって (+ verb) · noun + による + noun · 〜によっては = in some cases',
      examples: [{ from: '人', to: '人によって違う' }, { from: '台風', to: '台風による被害' }, { from: '場合', to: '場合によっては' }],
    },
    explanation: {
      en: 'によって has three common jobs. (1) “Depending on”: 人によって考え方が違う “views differ from person to person”. (2) The doer in formal passives, especially for things created or discovered: ピカソによって描かれた. (3) A cause, in news-style Japanese: 大雨によって電車が止まった. Before a noun it becomes による: 地震による被害. 場合によっては means “in some cases”. (Note: 〜によると means “according to” — a different pattern.)',
      jaEasy: '「によって」には いみが 三つ あります。①「〜で ちがう」（人によって ちがう）、②受け身で 作った 人（〜によって 書かれた）、③原因（大雨によって）。名詞の 前では「による」に なります。',
    },
    contrasts: [
      { pattern: '〜に（受け身）', meaning: 'by (everyday passive)', note: '母に叱られた — personal, everyday passives use に; によって is for creating or formal acts.' },
      { pattern: '〜で・〜から', meaning: 'because of (everyday)', note: 'In conversation, 雨で電車が止まった is more natural than 雨によって.' },
    ],
    examples: [
      { ja: '人によって、好きな季節は違います。', en: 'Everyone has a different favourite season.' },
      { ja: '国によって、文化や習慣がかなり違う。', en: 'Culture and customs vary quite a lot from country to country.' },
      { ja: 'この小説は、有名な作家によって書かれました。', en: 'This novel was written by a famous author.' },
      { ja: '大雪による事故が増えています。', en: 'Accidents caused by heavy snow are on the rise.' },
      { ja: '場合によっては、予約をキャンセルするかもしれません。', en: 'Depending on how things go, I may cancel the booking.' },
    ],
    checks: [
      { type: 'mcq', prompt: '値段は季節＿＿違います。', promptEn: 'The price varies depending on the season.', options: ['によって', 'にとって', 'について'], answer: 0, why: '“Depending on” → によって.' },
      { type: 'mcq', prompt: 'ニュース＿＿、明日は雪が降るそうだ。', promptEn: 'According to the news, it’s going to snow tomorrow.', options: ['によると', 'によって', 'について'], answer: 0, contrast: true, why: '“According to” (a source, with そうだ) → によると — a different pattern from によって.' },
      { type: 'fill', prompt: 'この絵は、ピカソ＿＿描かれた。', promptEn: 'This painting was painted by Picasso.', accept: ['によって', 'により'], why: 'The creator in a passive → によって.' },
      { type: 'fill', prompt: '台風＿＿被害は、思ったより大きかった。', promptEn: 'The damage caused by the typhoon was bigger than expected. (the formal “caused by”, before a noun)', accept: ['による'], alsoOk: ['の', 'での'], why: 'Before a noun, によって becomes による.' },
      { type: 'transform', prompt: '人はそれぞれ考え方が違う。', instruction: 'Say “ways of thinking differ from person to person” with 〜によって.', accept: ['人によって考え方が違う。', '人によって考え方は違う。', '考え方は人によって違う。', '人によって、考え方が違います。'], why: 'X + によって + 違う = differs depending on X.' },
    ],
    pretest: { en: 'Everyone has a different favourite season (it depends on the person).', accept: ['人によって、好きな季節は違います。', '人によって好きな季節が違う。', '好きな季節は人によって違います。', '好きな季節は人によって違う。'] },
    sayPrompts: [
      { ja: 'あなたの気分は、天気によって変わりますか。', en: 'Does your mood change depending on the weather?' },
      { ja: 'あなたの国では、地域によって何が違いますか。', en: 'In your country, what differs from region to region?' },
    ],
    detect: {
      uses: [/に(?:よ|因|依)(?:って|り|る(?!と))/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-taishite', lang: 'ja', order: 10070, level: 'N3', title: '〜に対して',
    meaning: 'towards / to (a person or thing) · whereas (in contrast)',
    formation: {
      rule: 'noun + に対して · 〜に対する + noun · plain form + の + に対して (contrast: 兄は〜のに対して)',
      examples: [{ from: 'お客様', to: 'お客様に対して' }, { from: '質問', to: '質問に対する答え' }, { from: '姉は明るい', to: '姉は明るいのに対して' }],
    },
    explanation: {
      en: 'に対して marks the target of an attitude, feeling or reaction: お客様に対して丁寧に話す “speak politely to customers”, 親に対して失礼だ “rude towards your parents”. Before a noun it becomes に対する: 質問に対する答え “the answer to the question”. A second use sets two opposite facts side by side: 姉は明るいのに対して、妹は静かだ “my older sister is outgoing, whereas my younger sister is quiet”.',
      jaEasy: '「に対して」は、気持ちや 態度が 向かう 相手を 言います。「お客様に対して 丁寧に 話す」。「〜のに対して」は 二つの ことを くらべて、ちがいを 言う ときに 使います。',
    },
    contrasts: [
      { pattern: '〜にとって', meaning: 'for (from someone’s viewpoint)', note: '子どもにとって難しい — a judgement, not a direction of attitude.' },
      { pattern: '〜について', meaning: 'about (a topic)', note: '日本について話す = talk about Japan.' },
    ],
    examples: [
      { ja: 'この店の店員は、お客様に対していつも丁寧だ。', en: 'The staff in this shop are always polite to customers.' },
      { ja: '先生の質問に対して、誰も答えられなかった。', en: 'Nobody could answer the teacher’s question.' },
      { ja: '彼の失礼な態度に対して、みんな怒っている。', en: 'Everyone is angry about his rude attitude.' },
      { ja: '兄はスポーツが好きなのに対して、私は本を読むのが好きだ。', en: 'My brother loves sport, whereas I love reading.' },
    ],
    checks: [
      { type: 'mcq', prompt: '目上の人＿＿、敬語を使います。', promptEn: 'You use keigo towards people above you.', options: ['に対して', 'にとって', 'によって'], answer: 0, why: 'The target of your behaviour → に対して.' },
      { type: 'mcq', prompt: 'この映画は、子ども＿＿少し難しいかもしれない。', promptEn: 'This film might be a bit hard for children.', options: ['にとって', 'に対して', 'として'], answer: 0, contrast: true, why: 'A judgement from children’s point of view → にとって.' },
      { type: 'fill', prompt: 'お客様のご意見＿＿、すぐにお返事します。', promptEn: 'We reply promptly to customers’ comments. (formal “in response to”)', accept: ['に対して', 'に対しては'], alsoOk: ['には'], why: 'Responding to something → に対して.' },
      { type: 'fill', prompt: '東京は人が多いの＿＿、私の町はとても静かだ。', promptEn: 'Tokyo is crowded, whereas my town is very quiet.', accept: ['に対して'], why: 'Two opposite facts → 〜のに対して.' },
      { type: 'transform', prompt: '彼の態度は失礼だった。私は怒った。', instruction: 'Join: “I got angry at his rude attitude.” (〜に対して)', accept: ['彼の失礼な態度に対して、私は怒った。', '私は彼の失礼な態度に対して怒った。'], why: 'Target of the feeling + に対して.' },
    ],
    pretest: { en: 'You should speak politely to customers.', accept: ['お客様に対して、丁寧に話すべきだ。', 'お客さんに対して丁寧に話したほうがいい。', 'お客様に対しては、丁寧に話したほうがいいです。', 'お客さんに対して丁寧に話すべきです。'] },
    sayPrompts: [
      { ja: 'あなたは、どんな人に対して敬語を使いますか。', en: 'Who do you use keigo towards?' },
      { ja: 'あなたと家族の違いを、「〜のに対して」を使って話してください。', en: 'Compare yourself with someone in your family using 〜のに対して.' },
    ],
    detect: {
      uses: [/に対(?:して|する|し)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.te-tamaranai', lang: 'ja', order: 10080, level: 'N3', title: '〜てたまらない・〜てしょうがない',
    meaning: 'so … I can’t stand it / unbearably … / dying to…',
    formation: {
      rule: 'い-adj → 〜くてたまらない · な-adj → 〜でたまらない · 〜たい → 〜たくてたまらない · feeling verbs → て-form (気になってしょうがない) · しょうがない is more casual; しかたがない is neutral',
      examples: [{ from: '眠い', to: '眠くてたまらない' }, { from: '心配', to: '心配でたまらない' }, { from: '会いたい', to: '会いたくてしょうがない' }, { from: '気になる', to: '気になってしょうがない' }],
    },
    explanation: {
      en: 'These say a feeling or physical sensation is so strong you can hardly bear it: 眠くてたまらない “I’m desperately sleepy”, 日本に行きたくてしょうがない “I’m dying to go to Japan”. They attach to the て-form of feeling words — adjectives, 〜たい, and verbs like 気になる. しょうがない sounds casual; しかたがない is neutral. Use them for your own feelings and sensations, not to judge things (for “too expensive”, say 高すぎる).',
      jaEasy: '「〜てたまらない」「〜てしょうがない」は、気持ちや 体の かんじが とても 強くて、がまんできない ときに 使います。「眠くてたまらない」「会いたくてしょうがない」。',
    },
    contrasts: [
      { pattern: '〜すぎる', meaning: 'too … (an excess)', note: '高すぎる = too expensive — a judgement, not an unbearable feeling.' },
      { pattern: '〜ずにはいられない', meaning: 'can’t help doing', note: 'An urge to act: 笑わずにはいられない.' },
    ],
    examples: [
      { ja: '昨日あまり寝ていないので、眠くてたまらない。', en: 'I barely slept last night, so I’m desperately sleepy.' },
      { ja: '合格の連絡が来て、うれしくてしょうがない。', en: 'I heard I passed — I’m over the moon.' },
      { ja: '早く夏休みにならないかな。旅行に行きたくてたまらない。', en: 'I wish the summer holidays would hurry up — I’m dying to go on a trip.' },
      { ja: '試験の結果が気になってしょうがない。', en: 'I can’t stop worrying about my exam results.' },
      { ja: '一人で海外に行った娘のことが心配でたまらない。', en: 'I’m worried sick about my daughter, who went abroad alone.' },
    ],
    checks: [
      { type: 'mcq', prompt: '今日は朝から暑＿＿たまらない。', promptEn: 'It’s been unbearably hot since this morning.', options: ['くて', 'いて', 'かった'], answer: 0, why: 'い-adjective → 〜くて + たまらない.' },
      { type: 'mcq', prompt: 'このかばんは、私には＿＿。', promptEn: 'This bag is too expensive for me.', options: ['高すぎる', '高くてたまらない', '高くてしょうがない'], answer: 0, contrast: true, why: 'A price is a judgement, not a feeling you can’t bear → 高すぎる.' },
      { type: 'fill', prompt: '彼女に会い＿＿たまらない。', promptEn: 'I’m dying to see my girlfriend.', accept: ['たくて'], why: '会いたい → 会いたくて + たまらない.' },
      { type: 'fill', prompt: '明日の面接のことが心配＿＿しょうがない。', promptEn: 'I’m terribly anxious about tomorrow’s interview.', accept: ['で'], why: 'な-adjective / noun → 〜で + しょうがない.' },
      { type: 'transform', prompt: '試験の結果がとても気になる。', instruction: 'Say you can’t stop worrying about it, with 〜てしょうがない (or しかたがない).', accept: ['試験の結果が気になってしょうがない。', '試験の結果が気になってしょうがないです。', '試験の結果が気になってしかたがない。', '試験の結果が気になって仕方がない。'], why: '気になる → 気になって + しょうがない.' },
    ],
    pretest: { en: 'I’m dying to go to Japan.', accept: ['日本に行きたくてたまらない。', '日本に行きたくてしょうがない。', '日本に行きたくてたまりません。', '日本に行きたくて仕方がない。'] },
    sayPrompts: [
      { ja: '今、何がしたくてたまらないですか。', en: 'What are you dying to do right now?' },
      { ja: '最近、気になってしょうがないことはありますか。', en: 'Is there something you can’t stop thinking about lately?' },
    ],
    detect: {
      uses: [/[てで](?:たまら|たまりませ|しょうがな|しょうがありませ|しかた(?:が)?な|仕方(?:が)?な)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.tsuide-ni', lang: 'ja', order: 10090, level: 'N3', title: '〜ついでに',
    meaning: 'while you’re at it / while (doing one thing), also…',
    formation: {
      rule: 'dictionary form / た-form + ついでに · noun + のついでに · on its own: ついでに = while you’re at it',
      examples: [{ from: '買い物', to: '買い物のついでに' }, { from: '駅に行く', to: '駅に行くついでに' }, { from: '出かけた', to: '出かけたついでに' }],
    },
    explanation: {
      en: 'ついでに says you use the chance of doing one thing to also do a second, smaller thing: 買い物のついでに、郵便局に寄った “while I was out shopping I dropped by the post office”. The first action is the main purpose; the second is a bonus. On its own, ついでに means “while you’re at it”: ついでにこれもお願い. Unlike 〜ながら, the two actions don’t happen at the same moment.',
      jaEasy: '「ついでに」は、ある ことを する チャンスを 使って、ほかの ことも する ときに 使います。「買い物のついでに、郵便局に 寄った」。',
    },
    contrasts: [
      { pattern: '〜ながら', meaning: 'while (two actions at the same moment)', note: '音楽を聞きながら走る — both at once.' },
      { pattern: '〜うちに', meaning: 'while (a state lasts) / before it changes', note: 'Not about using an opportunity.' },
    ],
    examples: [
      { ja: '買い物のついでに、郵便局に寄ってきた。', en: 'While I was out shopping, I stopped by the post office.' },
      { ja: 'コンビニに行くなら、ついでに牛乳も買ってきて。', en: 'If you’re going to the convenience store, grab some milk while you’re at it.' },
      { ja: '大阪に出張したついでに、京都を観光した。', en: 'I was in Osaka on business, so I did some sightseeing in Kyoto too.' },
      { ja: '散歩のついでに、新しいカフェをのぞいてみた。', en: 'On my walk I took a peek at the new café.' },
    ],
    checks: [
      { type: 'mcq', prompt: '駅に行く＿＿、切符を買っておきます。', promptEn: 'Since I’m going to the station anyway, I’ll buy the tickets.', options: ['ついでに', 'ながら', 'うちに'], answer: 0, why: 'Using the chance of one errand to do another → ついでに.' },
      { type: 'mcq', prompt: 'いつも音楽を聞き＿＿、勉強します。', promptEn: 'I always study while listening to music.', options: ['ながら', 'ついでに', 'うちに'], answer: 0, contrast: true, why: 'Two actions at the same time → stem + ながら.' },
      { type: 'fill', prompt: '散歩の＿＿、パン屋に寄った。', promptEn: 'On my walk, I dropped in at the bakery.', accept: ['ついでに'], alsoOk: ['途中で', '途中', 'とき', 'ときに'], why: 'Noun + の + ついでに.' },
      { type: 'fill', prompt: '東京に来た＿＿、友だちに会いに行った。', promptEn: 'Since I’d come to Tokyo anyway, I went to see a friend.', accept: ['ついでに'], alsoOk: ['とき', 'ときに'], why: 'た-form + ついでに: the trip was the main purpose.' },
      { type: 'transform', prompt: '図書館に本を返す。そのとき、新しい本も借りる。', instruction: 'Join with 〜ついでに: “While returning books to the library, I’ll borrow some new ones.”', accept: ['図書館に本を返すついでに、新しい本も借りる。', '図書館に本を返すついでに、新しい本も借ります。', '本を返すついでに、図書館で新しい本も借りる。'], why: 'Main action + ついでに + bonus action.' },
    ],
    pretest: { en: 'While I was out shopping, I stopped by the post office.', accept: ['買い物のついでに、郵便局に寄った。', '買い物のついでに郵便局に寄りました。', '買い物に行ったついでに、郵便局に寄った。', '買い物に行ったついでに郵便局に寄りました。'] },
    sayPrompts: [
      { ja: '最近、何かのついでにしたことはありますか。', en: 'Recently, did you do something “while you were at it”?' },
      { ja: '旅行のついでに、寄ってみたい場所はありますか。', en: 'Is there somewhere you’d like to drop by while travelling?' },
    ],
    detect: {
      uses: [/ついでに/.source, /ついでだから/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.kuse-ni', lang: 'ja', order: 10100, level: 'N3', title: '〜くせに',
    meaning: 'even though… (and that’s not right) — criticising a person',
    formation: {
      rule: 'plain form + くせに · noun + のくせに · な-adj + なくせに',
      examples: [{ from: '知っている', to: '知っているくせに' }, { from: '子ども', to: '子どものくせに' }, { from: '下手', to: '下手なくせに' }],
    },
    explanation: {
      en: 'くせに is like のに, but it criticises a person: given who they are or what they know, they should act differently. 知っているくせに教えてくれない “he knows, yet he won’t tell me”. It sounds strongly negative (or teasing between close friends), so use it with care and never about superiors. Both halves are about the same person. For a neutral “although”, use のに or けど.',
      jaEasy: '「くせに」は「のに」と にていますが、人を 責める 気持ちが 強いです。「知っているくせに 教えてくれない」。ふつう 同じ 人に ついて 言います。目上の 人には 使いません。',
    },
    contrasts: [
      { pattern: '〜のに', meaning: 'even though (surprise or regret about facts)', note: 'のに can be about the weather or things; くせに is aimed at a person.' },
      { pattern: '〜けど', meaning: 'but (neutral)', note: 'No criticism.' },
    ],
    examples: [
      { ja: '弟は自分が悪いくせに、謝らない。', en: 'My little brother won’t apologise, even though it’s his fault.' },
      { ja: '彼は何も知らないくせに、何でも口を出す。', en: 'He doesn’t know anything, yet he sticks his nose into everything.' },
      { ja: '子どものくせに、生意気なことを言うな。', en: 'Don’t be cheeky — you’re just a kid.' },
      { ja: '料理が下手なくせに、人の料理に文句ばかり言う。', en: 'He can’t cook, yet he’s always complaining about other people’s cooking.' },
    ],
    checks: [
      { type: 'mcq', prompt: '彼は本当は答えを＿＿、教えてくれない。', promptEn: 'He actually knows the answer, but he won’t tell me (so annoying).', options: ['知っているくせに', '知っているので', '知っているついでに'], answer: 0, why: 'Criticising him: he knows, yet won’t tell → くせに.' },
      { type: 'mcq', prompt: '天気予報では晴れだった＿＿、雨が降ってきた。', promptEn: 'The forecast said sunny, and yet it started raining.', options: ['のに', 'くせに', 'ついでに'], answer: 0, contrast: true, why: 'The weather isn’t a person you can blame → のに. くせに criticises people.' },
      { type: 'fill', prompt: '大人の＿＿、そんなことも知らないの？', promptEn: 'You’re a grown-up and you don’t even know that?', accept: ['くせに'], why: 'Noun + の + くせに: someone who should know better.' },
      { type: 'fill', prompt: '自分は何もしない＿＿、人には文句を言う。', promptEn: 'He does nothing himself, yet he complains about others. (blaming him — stronger than のに)', accept: ['くせに'], alsoOk: ['のに', 'けど', 'が'], why: 'Plain form + くせに: criticism of the same person.' },
      { type: 'transform', prompt: '兄は自分で約束した。でも、忘れた。', instruction: 'Criticise your brother with 〜くせに: “He made the promise himself, yet he forgot.”', accept: ['兄は自分で約束したくせに、忘れた。', '兄は自分で約束したくせに、忘れてしまった。', '自分で約束したくせに、兄は忘れた。'], alsoOk: ['兄は自分で約束したのに、忘れた。', '兄は自分で約束したのに、忘れてしまった。', '自分で約束したのに、兄は忘れた。'], why: 'Plain past + くせに.' },
    ],
    pretest: { en: 'He knows the answer, but he won’t tell me (so annoying).', accept: ['答えを知っているくせに、教えてくれない。', '知ってるくせに教えてくれない。', '彼は答えを知っているくせに、教えてくれない。', '答えを知ってるくせに、教えてくれない。'] },
    sayPrompts: [
      { ja: '家族や友だちに「〜くせに」と思ったことはありますか。', en: 'Have you ever thought “…and yet!” about a family member or friend? (〜くせに)' },
      { ja: 'あなたが「〜くせに」と言われそうなことはありますか。', en: 'Is there something about you that someone might criticise with 〜くせに?' },
    ],
    detect: {
      uses: [/くせに(?!な)/.source, /くせして/.source],
      mistakes: [
        { re: /[一-龯々]くせに/.source, note: 'Nouns need の and な-adjectives need な: 子どものくせに, 下手なくせに.', sample: '大人くせに、泣くな。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.wari-ni', lang: 'ja', order: 10110, level: 'N3', title: '〜わりに（は）',
    meaning: 'for… / considering… (the result is not what you’d expect)',
    formation: {
      rule: 'plain form + わりに(は) · noun + のわりに · な-adj + なわりに',
      examples: [{ from: '値段', to: '値段のわりに' }, { from: '年', to: '年のわりに' }, { from: 'たくさん勉強した', to: 'たくさん勉強したわりには' }],
    },
    explanation: {
      en: 'わりに says a result doesn’t match what the starting point would lead you to expect — better or worse: この店は値段のわりにおいしい “this place is good for the price”, 勉強したわりに点が悪かった “I did badly considering how much I studied”. It compares degrees, so it suits things like price, age and effort. 〜にしては is close, but is used with a specific fact or status (初めてにしては).',
      jaEasy: '「わりに」は「〜から 考えると、思ったより〜」と いう いみです。「値段のわりに おいしい」＝値段は 安いのに、思ったより おいしい。',
    },
    contrasts: [
      { pattern: '〜にしては', meaning: 'for (a specific status or case)', note: '初めてにしては上手 — one concrete fact.' },
      { pattern: '〜ので', meaning: 'so / because (the expected result)', note: '駅から近いので家賃が高い — no surprise.' },
    ],
    examples: [
      { ja: 'この店は、値段のわりに量が多い。', en: 'This place gives big portions for the price.' },
      { ja: '祖母は年のわりに、とても元気だ。', en: 'My grandmother is very energetic for her age.' },
      { ja: 'たくさん勉強したわりには、点数がよくなかった。', en: 'Considering how much I studied, my score wasn’t great.' },
      { ja: 'このホテルは駅から遠いわりに、料金が高い。', en: 'For a hotel so far from the station, it’s expensive.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'このレストランは、値段の＿＿おいしい。', promptEn: 'This restaurant is good for the price.', options: ['わりに', 'くせに', 'ために'], answer: 0, why: 'Better than the price suggests → 値段のわりに.' },
      { type: 'mcq', prompt: '駅から近い＿＿、家賃が高い。', promptEn: 'It’s close to the station, so the rent is high.', options: ['ので', 'わりに', 'くせに'], answer: 0, contrast: true, why: 'Near the station → expensive is the expected result, so it’s a plain reason (ので). わりに is for unexpected results.' },
      { type: 'fill', prompt: '祖父は年の＿＿、足が速い。', promptEn: 'My grandfather runs fast for his age.', accept: ['わりに', 'わりには', '割に', '割には'], why: 'Noun + の + わりに.' },
      { type: 'fill', prompt: '彼は細い＿＿、よく食べる。', promptEn: 'He eats a lot for someone so slim.', accept: ['わりに', 'わりには', '割に', '割には'], alsoOk: ['のに', 'けど', 'が'], why: 'い-adjective + わりに.' },
      { type: 'transform', prompt: 'たくさん練習した。でも、あまり上手にならなかった。', instruction: 'Join with 〜わりに(は): “Considering how much I practised, I didn’t get much better.”', accept: ['たくさん練習したわりに、あまり上手にならなかった。', 'たくさん練習したわりには、あまり上手にならなかった。'], alsoOk: ['たくさん練習したのに、あまり上手にならなかった。', 'たくさん練習したけど、あまり上手にならなかった。'], why: 'Plain past + わりに(は).' },
    ],
    pretest: { en: 'This place is really good for the price.', accept: ['この店は値段のわりにおいしい。', 'この店は値段のわりに、とてもおいしい。', 'このお店は値段のわりにおいしいです。', 'この店は値段のわりにはおいしい。'] },
    sayPrompts: [
      { ja: '値段のわりによかったもの（または悪かったもの）について話してください。', en: 'Talk about something that was good (or bad) for the price.' },
      { ja: '「年のわりに〜」な人を知っていますか。', en: 'Do you know someone who is surprisingly … for their age?' },
    ],
    detect: {
      uses: [/(?:わり|割)に(?!合)/.source],
      mistakes: [
        { re: /[一-龯々]わりに/.source, note: 'Nouns need の: 年のわりに, 値段のわりに.', sample: '年わりに若く見える。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-shite-wa', lang: 'ja', order: 10120, level: 'N3', title: '〜にしては',
    meaning: 'for… / considering it’s… (surprisingly)',
    formation: {
      rule: 'noun / plain form of a verb + にしては',
      examples: [{ from: '初めて', to: '初めてにしては' }, { from: '十二月', to: '十二月にしては' }, { from: '三年住んでいる', to: '三年住んでいるにしては' }],
    },
    explanation: {
      en: 'にしては says something is surprising given a specific fact: 初めてにしては上手だ “that’s good for a first try”, 十二月にしては暖かい “warm for December”. The fact before it is a concrete status or situation, and the result doesn’t fit what you’d expect from it. Compare わりに, which compares degrees (値段のわりに), and として, which just names a role.',
      jaEasy: '「にしては」は「〜と いう ことから 考えると、意外だ」と いう いみです。「初めてにしては 上手」「十二月にしては 暖かい」。',
    },
    contrasts: [
      { pattern: '〜わりに', meaning: 'for (degree: price, age, effort)', note: '値段のわりに — a scale, not a single fact.' },
      { pattern: '〜として', meaning: 'as (a role)', note: 'リーダーとして = in the role of leader; リーダーにしては = surprising for a leader.' },
    ],
    examples: [
      { ja: '初めてにしては、上手にできましたね。', en: 'You did really well for a first time.' },
      { ja: '小学生にしては、難しい言葉をよく知っている。', en: 'He knows a lot of difficult words for a primary-school kid.' },
      { ja: '十二月にしては、今日は暖かい。', en: 'It’s warm today for December.' },
      { ja: '三年も日本に住んでいるにしては、彼はあまり日本語を話さない。', en: 'For someone who’s lived in Japan three years, he doesn’t speak much Japanese.' },
    ],
    checks: [
      { type: 'mcq', prompt: '十二月＿＿、今日は暖かいね。', promptEn: 'It’s warm today for December.', options: ['にしては', 'として', 'にとって'], answer: 0, why: 'Surprising given that it’s December → にしては.' },
      { type: 'mcq', prompt: '彼はチームのリーダー＿＿、みんなをまとめている。', promptEn: 'As the team leader, he keeps everyone together.', options: ['として', 'にしては', 'にとって'], answer: 0, contrast: true, why: 'Simply his role → として. にしては would mean it’s surprising for a leader to do that.' },
      { type: 'fill', prompt: '小学生＿＿、字がとてもきれいだ。', promptEn: 'Her handwriting is really neat for a primary-school pupil. (“for a…”, not のに)', accept: ['にしては'], alsoOk: ['なのに', 'のわりに', 'のわりには', 'だけど'], why: 'A concrete status + にしては + surprising result.' },
      { type: 'fill', prompt: 'このかばんは、千円＿＿しっかりしている。', promptEn: 'This bag is well made for a thousand yen. (not わりに)', accept: ['にしては'], alsoOk: ['なのに', 'のわりに', 'のわりには', 'だけど'], why: 'Surprising given that it only cost ¥1,000 → 千円にしては.' },
      { type: 'transform', prompt: '彼は日本に五年住んでいる。それなのに、日本語があまり話せない。', instruction: 'Use 〜にしては: “For someone who has lived in Japan five years, he can’t speak much Japanese.”', accept: ['彼は日本に五年住んでいるにしては、日本語があまり話せない。', '日本に五年住んでいるにしては、彼は日本語があまり話せない。'], alsoOk: ['彼は日本に五年住んでいるのに、日本語があまり話せない。', '彼は日本に五年住んでいるわりに、日本語があまり話せない。', '彼は日本に五年住んでいるわりには、日本語があまり話せない。'], why: 'Plain verb + にしては.' },
    ],
    pretest: { en: 'You did well for a first time!', accept: ['初めてにしては上手ですね。', '初めてにしては、よくできましたね。', '初めてにしては上手だね。', '初めてにしては上手にできましたね。'] },
    sayPrompts: [
      { ja: '最近、「〜にしては」と思ったことはありますか。天気や人について話してください。', en: 'Has anything recently surprised you “for a…”? Talk about the weather or a person.' },
      { ja: '初めてにしては上手にできたことはありますか。', en: 'Is there something you did well for a first try?' },
    ],
    detect: {
      uses: [/にしては(?!いけ|だめ|ダメ|な[らりい])/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.you-ni-iu', lang: 'ja', order: 10130, level: 'N3', title: '〜ように言う・〜ように頼む',
    meaning: 'tell / ask someone to (do something) — a reported request',
    formation: {
      rule: 'dictionary form / ない-form + ように + 言う・頼む・伝える・注意する · passive: 〜ように言われた',
      examples: [{ from: '来る', to: '来るように言う' }, { from: '遅れない', to: '遅れないように注意する' }, { from: '電話する', to: '電話するように伝えてください' }],
    },
    explanation: {
      en: 'To report a request, instruction or warning, put the action in dictionary or ない-form + ように + 言う / 頼む / 伝える / 注意する: 先生に宿題を出すように言われた “the teacher told me to hand in my homework”, 遅れないように注意された “I was warned not to be late”. It reports the content rather than quoting the exact words (「出してください」と言った). Handy for messages: 後で電話するように伝えてください.',
      jaEasy: '人に 何かを するように お願いしたり、注意したり した ことを 言う ときに「辞書形・ない形＋ように 言う・頼む」を 使います。「先生に 宿題を 出すように 言われた」。',
    },
    contrasts: [
      { pattern: '「〜」と言う', meaning: 'say “…” (direct quote)', note: '「来てください」と言った — the exact words.' },
      { pattern: '〜ように（目的）', meaning: 'so that…', note: '聞こえるように大きい声で話す — a purpose, not a request.' },
    ],
    examples: [
      { ja: '先生に、明日までにレポートを出すように言われた。', en: 'My teacher told me to hand in the report by tomorrow.' },
      { ja: '母に、夜遅くまで遊ばないように注意された。', en: 'My mum warned me not to stay out late.' },
      { ja: '友だちに、駅まで迎えに来てくれるように頼んだ。', en: 'I asked a friend to come and pick me up at the station.' },
      { ja: '田中さんに、後で電話するように伝えてください。', en: 'Please tell Tanaka to call me later.' },
    ],
    checks: [
      { type: 'mcq', prompt: '医者に、お酒を＿＿ように言われた。', promptEn: 'The doctor told me not to drink.', options: ['飲まない', '飲まなかった', '飲んだ'], answer: 0, why: 'A reported “don’t” → ない-form + ように言われた.' },
      { type: 'mcq', prompt: '店員は「少々お待ちください」＿＿。', promptEn: 'The shop assistant said, “Please wait a moment.”', options: ['と言った', 'ように言った', 'ように頼んだ'], answer: 0, contrast: true, why: 'Exact words in 「」 → と言った. ように needs the plain form, not a quote.' },
      { type: 'fill', prompt: '部長に、資料をコピーする＿＿頼まれた。', promptEn: 'My manager asked me to make copies of the documents.', accept: ['ように'], why: 'Dictionary form + ように + 頼まれた.' },
      { type: 'fill', prompt: '危ないから、子どもたちに道で遊ばない＿＿注意した。', promptEn: 'It’s dangerous, so I warned the kids not to play in the street.', accept: ['ように'], why: 'ない-form + ように + 注意する.' },
      { type: 'transform', prompt: '先生は「もっと大きい声で話してください」と言いました。', instruction: 'Report it with 〜ように言う (no direct quote).', accept: ['先生は、もっと大きい声で話すように言いました。', '先生はもっと大きい声で話すように言った。', '先生に、もっと大きい声で話すように言われました。', '先生にもっと大きい声で話すように言われた。'], why: '話してください → 話すように言う.' },
    ],
    pretest: { en: 'My teacher told me to hand in the report by tomorrow.', accept: ['先生に、明日までにレポートを出すように言われた。', '先生に明日までにレポートを出すように言われました。', '先生は明日までにレポートを出すように言った。', '先生に明日までにレポートを提出するように言われた。'] },
    sayPrompts: [
      { ja: '子どものころ、親によく何をするように言われましたか。', en: 'As a child, what did your parents often tell you to do?' },
      { ja: '最近、誰かに何かをするように頼みましたか。', en: 'Did you recently ask someone to do something?' },
    ],
    detect: {
      uses: [/ように(?:言|い[わっいう]|頼|たの[まみんむ]|伝え|つたえ|注意|お願い|命じ|求め)/.source],
      mistakes: [
        { re: /(?:ください|なさい)ように/.source, note: 'Put the plain dictionary form before ように: 出すように言った (not 出してくださいように).', sample: '先生は宿題を出してくださいように言った。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.tabi-ni', lang: 'ja', order: 10140, level: 'N3', title: '〜たびに',
    meaning: 'every time…',
    formation: {
      rule: 'dictionary form + たびに · noun + のたびに · (その度に = every time that happens)',
      examples: [{ from: '会う', to: '会うたびに' }, { from: '旅行', to: '旅行のたびに' }, { from: 'この歌を聞く', to: 'この歌を聞くたびに' }],
    },
    explanation: {
      en: 'たびに means “every time A happens, B happens too”: この歌を聞くたびに、高校時代を思い出す “every time I hear this song, I remember high school”. It’s for repeated real events with a consistent result — often a feeling or a gradual change. It takes the dictionary form or noun + の. Compared with いつも〜とき, it stresses “without fail, each time”. For regular intervals (every hour), use ごとに or おきに.',
      jaEasy: '「たびに」は「〜する ときは いつも」と いう いみです。「この 歌を 聞くたびに、高校の ことを 思い出す」。',
    },
    contrasts: [
      { pattern: '〜とき', meaning: 'when (one time, or in general)', note: 'No “every single time” feeling.' },
      { pattern: '〜ごとに', meaning: 'every (regular interval)', note: '十五分ごとに = every fifteen minutes.' },
    ],
    examples: [
      { ja: 'この歌を聞くたびに、高校時代を思い出す。', en: 'Every time I hear this song, I remember high school.' },
      { ja: '祖母は会うたびに、お小遣いをくれる。', en: 'My grandmother gives me pocket money every time I see her.' },
      { ja: '旅行のたびに、その土地のお菓子を買って帰る。', en: 'Every time I travel, I bring back local sweets.' },
      { ja: '引っ越すたびに、物が増えている気がする。', en: 'I feel like I have more stuff every time I move.' },
    ],
    checks: [
      { type: 'mcq', prompt: '彼女は会う＿＿、髪の色が違う。', promptEn: 'Every time I see her, her hair is a different colour.', options: ['たびに', 'うちに', 'ついでに'], answer: 0, why: 'Each occasion, the same kind of result → たびに.' },
      { type: 'mcq', prompt: 'このバスは、十五分＿＿来ます。', promptEn: 'This bus comes every fifteen minutes.', options: ['ごとに', 'たびに', 'のたびに'], answer: 0, contrast: true, why: 'A regular time interval → ごとに (or おきに). たびに is for occasions.' },
      { type: 'fill', prompt: '出張の＿＿、お土産を買ってきてくれる。', promptEn: 'He brings me a souvenir every time he goes on a business trip.', accept: ['たびに', '度に'], alsoOk: ['とき', 'ときは', 'ときに', 'ときはいつも'], why: 'Noun + の + たびに.' },
      { type: 'fill', prompt: 'この写真を見る＿＿、元気が出る。', promptEn: 'Every time I look at this photo, it cheers me up.', accept: ['たびに', '度に'], alsoOk: ['と', 'とき', 'ときは', 'といつも'], why: 'Dictionary form + たびに.' },
      { type: 'transform', prompt: '彼は電話するといつも、お金の話をする。', instruction: 'Rewrite with 〜たびに: “Every time he calls, he talks about money.”', accept: ['彼は電話するたびに、お金の話をする。', '彼は電話のたびに、お金の話をする。'], why: '電話する + たびに (or 電話のたびに).' },
    ],
    pretest: { en: 'Every time I hear this song, I remember high school.', accept: ['この歌を聞くたびに、高校時代を思い出す。', 'この歌を聞くたびに、高校のことを思い出します。', 'この曲を聞くたびに、高校時代を思い出す。', 'この歌を聴くたびに、高校の頃を思い出す。'] },
    sayPrompts: [
      { ja: '何をするたびに、うれしい気持ちになりますか。', en: 'What makes you happy every time you do it?' },
      { ja: '旅行のたびに、必ずすることはありますか。', en: 'Is there something you always do every time you travel?' },
    ],
    detect: {
      uses: [/たびに/.source, /(?<![一二三四五六七八九十何今毎])度に/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ba-hodo', lang: 'ja', order: 10150, level: 'N3', title: '〜ば〜ほど',
    meaning: 'the more…, the more…',
    formation: {
      rule: 'ば-form + the same word in dictionary form + ほど (読めば読むほど · 安ければ安いほど) · な-adj: なら〜なほど (静かなら静かなほど)',
      examples: [{ from: '練習する', to: '練習すればするほど' }, { from: '安い', to: '安ければ安いほど' }, { from: '新鮮', to: '新鮮なら新鮮なほど' }],
    },
    explanation: {
      en: '〜ば〜ほど means “the more A, the more B”: 練習すればするほど上手になる “the more you practise, the better you get”. Say the same verb or adjective twice: first in the ば-form, then in plain form + ほど. な-adjectives use なら〜なほど. What follows is a change in degree, often with なる or a comparison. (A short form, 考えるほど分からなくなる, also exists.)',
      jaEasy: '「〜ば〜ほど」は「もっと 〜すると、もっと 〜に なる」と いう いみです。同じ ことばを 二回 使います。「練習すれば するほど 上手に なる」。',
    },
    contrasts: [
      { pattern: '〜ほど〜ない', meaning: 'not as … as', note: '今日は昨日ほど寒くない — a comparison, not “the more…”.' },
      { pattern: '〜につれて', meaning: 'as … changes, … changes', note: 'More formal: 年をとるにつれて.' },
    ],
    examples: [
      { ja: '日本語は、勉強すればするほど面白くなる。', en: 'The more I study Japanese, the more interesting it gets.' },
      { ja: '部屋は広ければ広いほどいいわけではない。', en: 'It isn’t true that the bigger the room, the better.' },
      { ja: '考えれば考えるほど、分からなくなってきた。', en: 'The more I think about it, the less I understand.' },
      { ja: '魚は、新鮮なら新鮮なほどおいしい。', en: 'The fresher the fish, the better it tastes.' },
    ],
    checks: [
      { type: 'mcq', prompt: '練習すれば＿＿ほど、上手になります。', promptEn: 'The more you practise, the better you get.', options: ['する', 'した', 'して'], answer: 0, why: 'ば-form + the same verb in dictionary form + ほど: すればするほど.' },
      { type: 'mcq', prompt: '今日は、昨日＿＿寒くない。', promptEn: 'Today isn’t as cold as yesterday.', options: ['ほど', 'ばかり', 'だけ'], answer: 0, contrast: true, why: '“Not as … as” → 〜ほど〜ない. This ほど compares; it isn’t “the more…”.' },
      { type: 'fill', prompt: '値段は安ければ＿＿ほどいい。', promptEn: 'When it comes to price, the cheaper the better.', accept: ['安い'], why: '安ければ + 安い + ほど.' },
      { type: 'fill', prompt: 'この本は、読め＿＿読むほど面白い。', promptEn: 'The more I read this book, the more interesting it gets.', accept: ['ば'], why: 'ば-form first: 読めば読むほど.' },
      { type: 'transform', prompt: 'たくさん話すと、もっと上手になる。', instruction: 'Rewrite with 〜ば〜ほど: “The more you speak, the better you get.”', accept: ['話せば話すほど上手になる。', '話せば話すほど、上手になります。', 'たくさん話せば話すほど、上手になる。'], why: '話す → 話せば話すほど.' },
    ],
    pretest: { en: 'The more I study Japanese, the more interesting it gets.', accept: ['日本語は勉強すればするほど面白くなる。', '日本語は、勉強すればするほど面白くなります。', '日本語を勉強すればするほど、面白くなる。', '日本語を勉強すればするほど面白くなります。'] },
    sayPrompts: [
      { ja: '「〜ば〜ほど」を使って、日本語の勉強について話してください。', en: 'Talk about your Japanese study with “the more…, the more…”.' },
      { ja: '多ければ多いほどいいものは何ですか。', en: 'What’s something where the more you have, the better?' },
    ],
    detect: {
      uses: [/([一-龯ぁ-ん])[一-龯ぁ-ん]{0,3}(?:ば|なら)\1[^。]{0,6}ほど/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.koto-wa-nai', lang: 'ja', order: 10160, level: 'N3', title: '〜ことはない',
    meaning: 'there’s no need to… / you don’t have to…',
    formation: {
      rule: 'dictionary form + ことはない · polite: 〜ことはありません · casual: 〜ことないよ',
      examples: [{ from: '心配する', to: '心配することはない' }, { from: '謝る', to: '謝ることはないよ' }, { from: '急ぐ', to: '急ぐことはありません' }],
    },
    explanation: {
      en: 'Dictionary form + ことはない tells someone there’s no need to do something — usually to reassure them: そんなに心配することはないよ “there’s no need to worry so much”. It sounds warmer and more personal than 〜なくてもいい. Careful: た-form + ことはない is a different pattern — “have never…” (日本に行ったことはない).',
      jaEasy: '「辞書形＋ことはない」は「〜する ひつようは ない」と いう いみです。人を 安心させる ときに よく 使います。「心配することはないよ」。「た形＋ことはない」は けいけんが ない いみなので、ちがいます。',
    },
    contrasts: [
      { pattern: '〜なくてもいい', meaning: 'don’t have to (neutral)', note: 'Same meaning, more matter-of-fact.' },
      { pattern: '〜たことはない', meaning: 'have never…', note: 'Experience: 一度も行ったことはない.' },
    ],
    examples: [
      { ja: 'そんなに心配することはないよ。きっと大丈夫。', en: 'There’s no need to worry so much. It’ll be fine.' },
      { ja: '時間はたっぷりあるから、急ぐことはありません。', en: 'There’s plenty of time, so there’s no need to hurry.' },
      { ja: 'あなたが謝ることはないよ。悪いのは私だから。', en: 'You don’t need to apologise — it’s my fault.' },
      { ja: 'わざわざ駅まで迎えに来ることはないよ。', en: 'There’s no need to come all the way to the station to get me.' },
    ],
    checks: [
      { type: 'mcq', prompt: '小さなミスだから、そんなに＿＿ことはないよ。', promptEn: 'It’s a small mistake — no need to feel so down.', options: ['落ち込む', '落ち込んだ', '落ち込まない'], answer: 0, why: 'Dictionary form + ことはない = no need to.' },
      { type: 'mcq', prompt: '私は、一度も海外に＿＿ことはない。', promptEn: 'I’ve never been abroad, not even once.', options: ['行った', '行く', '行かない'], answer: 0, contrast: true, why: '“Have never” is experience → た-form + ことはない.' },
      { type: 'fill', prompt: 'まだ時間があるから、急ぐ＿＿ないよ。', promptEn: 'There’s still time, so there’s no need to rush.', accept: ['ことは', 'こと'], alsoOk: ['必要は', '必要'], why: '急ぐことはない (casually 急ぐことない).' },
      { type: 'fill', prompt: 'あなたが謝る＿＿はありません。', promptEn: 'You don’t need to apologise.', accept: ['こと'], alsoOk: ['必要'], why: 'Polite form: 〜ことはありません.' },
      { type: 'transform', prompt: '説明書を全部読まなくてもいいよ。', instruction: 'Reassure with 〜ことはない instead of 〜なくてもいい.', accept: ['説明書を全部読むことはないよ。', '説明書を全部読むことはない。', '説明書を全部読むことはありません。'], alsoOk: ['説明書を全部読む必要はないよ。', '説明書を全部読む必要はない。', '説明書を全部読む必要はありません。'], why: '読まなくてもいい → 読むことはない.' },
    ],
    pretest: { en: 'There’s no need to worry so much.', accept: ['そんなに心配することはない。', 'そんなに心配することはないよ。', 'そんなに心配することはありません。', 'そんなに心配することないよ。'] },
    sayPrompts: [
      { ja: '緊張している友だちを、「〜ことはない」を使って安心させてください。', en: 'Reassure a nervous friend using 〜ことはない.' },
      { ja: '日本語の勉強で、心配することはないと思うことは何ですか。', en: 'What’s something about learning Japanese that people needn’t worry about?' },
    ],
    detect: {
      uses: [/(?<![たっだな])(?<!たい)こと(?:は)?(?:ない|ありません|なかっ)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ppoi', lang: 'ja', order: 10170, level: 'N3', title: '〜っぽい',
    meaning: '-ish / like… · prone to… · seems (casual)',
    formation: {
      rule: 'noun + っぽい (子どもっぽい, 白っぽい) · verb stem + っぽい (忘れっぽい, 怒りっぽい) · い-adj stem + っぽい (安っぽい) · casual: plain form + っぽい = seems · conjugates like an い-adjective',
      examples: [{ from: '子ども', to: '子どもっぽい' }, { from: '忘れる', to: '忘れっぽい' }, { from: '安い', to: '安っぽい' }, { from: '風邪', to: '風邪っぽい' }],
    },
    explanation: {
      en: 'っぽい is a casual suffix with three uses. After nouns it means “-ish / like”: 子どもっぽい “childish”, 白っぽい “whitish”. After some verb stems it’s a tendency: 忘れっぽい “forgetful”, 怒りっぽい “quick to anger”. In casual speech it also means “seems”: 風邪っぽい “I think I’m coming down with a cold”, 付き合ってるっぽい. It conjugates like an い-adjective (っぽくない, っぽかった) and is often a little negative.',
      jaEasy: '「っぽい」は くだけた 言い方です。①「〜のような かんじ」（子どもっぽい）、②「よく 〜する」（忘れっぽい）、③「〜みたい」（風邪っぽい）。い形容詞と 同じように 使います。',
    },
    contrasts: [
      { pattern: '〜らしい', meaning: 'typical of / a true…', note: '大人らしい = behaving like a proper adult; 子どもっぽい = childish (for someone who isn’t a child).' },
      { pattern: '〜がち', meaning: 'tend to (often bad)', note: 'For frequent events: 遅れがち, 運動不足になりがち.' },
    ],
    examples: [
      { ja: '彼は三十歳なのに、ちょっと子どもっぽい。', en: 'He’s thirty, but a bit childish.' },
      { ja: '最近忘れっぽくて、困っている。', en: 'I’ve been forgetful lately, and it’s a problem.' },
      { ja: '朝から風邪っぽいので、今日は早く寝ます。', en: 'I’ve felt like I’m getting a cold since this morning, so I’ll go to bed early.' },
      { ja: 'この服は、ちょっと安っぽく見える。', en: 'These clothes look a bit cheap.' },
      { ja: 'あの二人、付き合ってるっぽいよ。', en: 'Those two seem to be going out.' },
    ],
    checks: [
      { type: 'mcq', prompt: '私は＿＿ので、いつもメモを取る。', promptEn: 'I’m forgetful, so I always take notes.', options: ['忘れっぽい', '忘れるっぽい', '忘れらしい'], answer: 0, why: 'A personal tendency → verb stem + っぽい: 忘れっぽい.' },
      { type: 'mcq', prompt: '冬は、運動不足になり＿＿だ。', promptEn: 'In winter I tend not to get enough exercise.', options: ['がち', 'っぽい', 'らしい'], answer: 0, contrast: true, why: 'A frequent (bad) happening with だ → stem + がちだ. ×なりっぽいだ.' },
      { type: 'fill', prompt: 'あの人はすぐ怒る。本当に怒り＿＿人だ。', promptEn: 'That person gets angry so fast — really short-tempered.', accept: ['っぽい'], why: 'Verb stem + っぽい = prone to: 怒りっぽい.' },
      { type: 'fill', prompt: 'なんだか熱＿＿から、今日は休むね。', promptEn: 'I feel a bit feverish, so I’m taking today off.', accept: ['っぽい'], alsoOk: ['がある', 'があるみたいだ'], why: 'Noun + っぽい: 熱っぽい = feverish.' },
      { type: 'transform', prompt: 'この時計は安く見える。', instruction: 'Say it looks cheap with 〜っぽい.', accept: ['この時計は安っぽい。', 'この時計は安っぽく見える。', 'この時計、安っぽいね。'], why: 'い-adjective stem + っぽい: 安っぽい.' },
    ],
    pretest: { en: 'I’ve been forgetful lately.', accept: ['最近、忘れっぽい。', '最近忘れっぽくなった。', '最近、忘れっぽいです。', '最近忘れっぽくて困っている。'] },
    sayPrompts: [
      { ja: 'あなたの性格で「〜っぽい」ところはありますか。', en: 'Is there something “-ish” about your personality? (忘れっぽい, 子どもっぽい…)' },
      { ja: '今日の天気や体の調子について、「っぽい」を使って話してください。', en: 'Talk about today’s weather or how you feel physically, using っぽい.' },
    ],
    detect: {
      uses: [/っぽ(?:い|く|かっ|さ)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.to-shitara', lang: 'ja', order: 10180, level: 'N3', title: '〜としたら・〜とすれば',
    meaning: 'if (we suppose that)… / assuming…',
    formation: {
      rule: 'plain form + としたら / とすれば / とすると · noun / な-adj + だとしたら',
      examples: [{ from: '一億円あった', to: '一億円あったとしたら' }, { from: '本当だ', to: '本当だとすれば' }, { from: '出発する', to: '出発するとすると' }],
    },
    explanation: {
      en: 'としたら and とすれば set up a supposition — “supposing that…” — and then think through what follows: もし一億円あったとしたら、何をする？ “if you had 100 million yen, what would you do?” They suit imaginary situations and reasoning from something you’ve heard: それが本当だとすれば、大変だ “if that’s true, it’s serious”. Compared with plain たら, they stress that the premise is only assumed, not a real plan.',
      jaEasy: '「としたら」「とすれば」は「もし〜と 考えると」と いう いみです。本当か どうか 分からない ことや、想像の 話に 使います。「もし 一億円 あったとしたら…」。',
    },
    contrasts: [
      { pattern: '〜たら', meaning: 'if / when (a real condition or plan)', note: '駅に着いたら電話して — not a supposition.' },
      { pattern: '〜なら', meaning: 'if (that’s the case) — reacting to what was said', note: '行くなら、傘を持って行って.' },
    ],
    examples: [
      { ja: 'もし一億円あったとしたら、何に使いますか。', en: 'If you had a hundred million yen, what would you spend it on?' },
      { ja: 'その話が本当だとすれば、大変なことになる。', en: 'If that story’s true, we’re in serious trouble.' },
      { ja: 'もう一度大学に行くとしたら、心理学を勉強したい。', en: 'If I went to university again, I’d want to study psychology.' },
      { ja: '十時に出発するとすると、九時には起きないと。', en: 'If we’re leaving at ten, I need to be up by nine.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'もし時間を戻せる＿＿、いつに戻りたい？', promptEn: 'If you could turn back time, when would you go back to?', options: ['としたら', 'ことにしたら', 'ようにしたら'], answer: 0, why: 'An imaginary supposition → としたら.' },
      { type: 'mcq', prompt: '駅に＿＿、電話してください。', promptEn: 'Please call me when you get to the station.', options: ['着いたら', '着くとしたら', '着いたとすれば'], answer: 0, contrast: true, why: 'A real plan (“when you get there”) → たら. としたら is only for suppositions.' },
      { type: 'fill', prompt: 'その話が本当だ＿＿、すぐ先生に言ったほうがいい。', promptEn: 'If that story is true, we should tell the teacher right away.', accept: ['としたら', 'とすれば', 'とすると'], why: 'Noun / な-adj + だ + としたら / とすれば / とすると.' },
      { type: 'fill', prompt: 'もし生まれ変われると＿＿、鳥になりたい。', promptEn: 'If I could be reborn, I’d like to be a bird.', accept: ['したら', 'すれば'], why: 'A pure supposition → 〜としたら / 〜とすれば.' },
      { type: 'transform', prompt: 'もし宝くじが当たったら、世界旅行をしたい。', instruction: 'Make it a pure supposition with 〜としたら.', accept: ['もし宝くじが当たったとしたら、世界旅行をしたい。', '宝くじが当たったとしたら、世界旅行をしたい。'], why: 'Plain past + としたら.' },
    ],
    pretest: { en: 'If you had a hundred million yen, what would you do?', accept: ['もし一億円あったとしたら、何をしますか。', '一億円あったとしたら、何をする？', 'もし一億円あったとしたら、何をする？', 'もし一億円があったとしたら、何をしますか。'] },
    sayPrompts: [
      { ja: 'もし一年間休みがあったとしたら、何をしますか。', en: 'If you had a whole year off, what would you do?' },
      { ja: 'もし日本に住むとしたら、どの町に住みたいですか。', en: 'If you were to live in Japan, which town would you choose?' },
    ],
    detect: {
      uses: [/(?<![うっ落])と(?:したら|すれば|すると)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-chigainai', lang: 'ja', order: 10190, level: 'N3', title: '〜に違いない',
    meaning: 'must be… / I’m sure that… (strong conviction)',
    formation: {
      rule: 'plain form + に違いない · noun / な-adj + に違いない (no だ) · polite: 〜に違いありません',
      examples: [{ from: '疲れている', to: '疲れているに違いない' }, { from: '本当', to: '本当に違いない' }, { from: '高い', to: '高いに違いない' }],
    },
    explanation: {
      en: 'に違いない expresses a strong conviction from your own reasoning or intuition: 電気が消えているから、もう寝たに違いない “the lights are off, so they must have gone to bed”. It’s more emotional than はず, which is based on facts you know (a timetable, a plan), and a little written in tone — in conversation people often say きっと〜と思う. Nouns and な-adjectives attach directly, without だ.',
      jaEasy: '「に違いない」は「きっと〜だ」と 強く 思う ときに 使います。自分の 考えや かんで 言います。名詞と な形容詞には「だ」を つけません。「本当に違いない」。',
    },
    contrasts: [
      { pattern: '〜はず', meaning: 'should / is expected to (from facts)', note: '電車は十時に着くはずだ — from the timetable.' },
      { pattern: '〜かもしれない', meaning: 'might', note: 'Only a possibility.' },
    ],
    examples: [
      { ja: '電気が消えているから、もう寝たに違いない。', en: 'The lights are off, so they must have gone to bed.' },
      { ja: 'あんなに練習したんだから、合格するに違いない。', en: 'She practised so hard — she’s bound to pass.' },
      { ja: 'この店はいつも行列だ。おいしいに違いない。', en: 'There’s always a queue at this place. It must be good.' },
      { ja: '犯人はあの男に違いない。', en: 'The culprit must be that man.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'この時計は有名なブランドだから、＿＿に違いない。', promptEn: 'This watch is a famous brand, so it must be expensive.', options: ['高い', '高いだ', '高く'], answer: 0, why: 'い-adjective + に違いない directly.' },
      { type: 'mcq', prompt: '時刻表によると、次の電車は五分後に来る＿＿。', promptEn: 'According to the timetable, the next train should come in five minutes.', options: ['はずだ', 'に違いない', 'かもしれない'], answer: 0, contrast: true, why: 'An expectation based on a known fact (the timetable) → はず.' },
      { type: 'fill', prompt: '彼女は泣いている。何か悲しいことがあった＿＿。', promptEn: 'She’s crying. Something sad must have happened. (I’m sure of it)', accept: ['に違いない', 'に違いありません', 'にちがいない'], alsoOk: ['はずだ', 'に決まっている', 'んだろう', 'のだろう', 'のだと思う', 'んだと思う', 'みたいだ', 'ようだ', 'らしい'], why: 'Strong conviction → に違いない.' },
      { type: 'fill', prompt: '返事がないから、彼はまだ寝ている＿＿違いない。', promptEn: 'There’s no reply, so he must still be asleep.', accept: ['に'], why: '〜ているに違いない.' },
      { type: 'transform', prompt: 'きっと彼は来ないと思う。', instruction: 'Say it with strong conviction using 〜に違いない.', accept: ['彼は来ないに違いない。', '彼はきっと来ないに違いない。'], why: 'ない-form + に違いない.' },
    ],
    pretest: { en: 'There’s always a queue — it must be good.', accept: ['いつも行列だから、おいしいに違いない。', 'いつも並んでいるから、おいしいに違いない。', 'いつも行列ができているから、おいしいに違いない。', 'いつも行列だ。おいしいに違いない。'] },
    sayPrompts: [
      { ja: '最近、「〜に違いない」と思ったことは何ですか。', en: 'What’s something you recently felt sure must be true?' },
      { ja: 'いつも混んでいる店を見て、どう思いますか。', en: 'You see a shop that’s always packed — what must be true about it? (〜に違いない)' },
    ],
    detect: {
      uses: [/に(?:違|ちが)い(?:ない|ありません|なかっ|なく)/.source],
      mistakes: [
        { re: /(?<![んい])だに(?:違|ちが)いない/.source, note: 'No だ before に違いない: 本当に違いない, 犯人に違いない.', sample: '犯人はあの男だに違いない。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.saichuu', lang: 'ja', order: 10200, level: 'N3', title: '〜最中に',
    meaning: 'right in the middle of…',
    formation: {
      rule: '〜ている + 最中に · noun + の最中に · 〜最中だ = I’m in the middle of it',
      examples: [{ from: '食事', to: '食事の最中に' }, { from: '話している', to: '話している最中に' }, { from: '会議', to: '会議の最中だ' }],
    },
    explanation: {
      en: '最中に means “right in the middle of” an activity, and usually introduces an interruption: シャワーを浴びている最中に、電話が鳴った “the phone rang right in the middle of my shower”. It’s stronger than 〜ているときに or 〜間に, stressing the worst possible moment. Use it with 〜ている or noun + の. 〜最中だ means “I’m in the middle of it right now”.',
      jaEasy: '「最中に」は「ちょうど 〜している とき」と いう いみで、じゃまが 入った ときに よく 使います。「シャワーを 浴びている 最中に、電話が 鳴った」。',
    },
    contrasts: [
      { pattern: '〜ているときに', meaning: 'when / while doing', note: 'Neutral; no “at the worst moment”.' },
      { pattern: '〜ているところ', meaning: 'be in the middle of doing (right now)', note: '今食べているところです — answers “what are you doing?”.' },
    ],
    examples: [
      { ja: 'シャワーを浴びている最中に、電話が鳴った。', en: 'The phone rang right in the middle of my shower.' },
      { ja: '会議の最中に、お腹が鳴ってしまった。', en: 'My stomach rumbled right in the middle of the meeting.' },
      { ja: '試合の最中に、雨が降り出した。', en: 'It started raining in the middle of the match.' },
      { ja: '今、レポートを書いている最中だから、後でかけ直すね。', en: 'I’m right in the middle of writing a report, so I’ll call you back.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'スピーチの＿＿、頭が真っ白になった。', promptEn: 'Right in the middle of my speech, my mind went blank.', options: ['最中に', 'うちに', 'ついでに'], answer: 0, why: 'Right in the middle of an activity → の最中に.' },
      { type: 'mcq', prompt: '今、ちょうどご飯を食べている＿＿です。', promptEn: 'I’m eating right now.', options: ['ところ', '最中に', 'うちに'], answer: 0, contrast: true, why: 'Saying what you’re doing right now → 〜ているところです. (最中に can’t be followed by です.)' },
      { type: 'fill', prompt: 'テストの最中＿＿、お腹が痛くなった。', promptEn: 'Right in the middle of the test, I got a stomach ache.', accept: ['に'], why: 'Noun + の + 最中に.' },
      { type: 'fill', prompt: 'お風呂に入っている＿＿に、宅配便が来た。', promptEn: 'The delivery came right in the middle of my bath. (the strongest “in the middle of” — not 間 or とき)', accept: ['最中', '真っ最中'], alsoOk: ['間', 'とき'], why: '〜ている + 最中に (真っ最中 is even stronger).' },
      { type: 'transform', prompt: 'シャワーを浴びているときに、電話が鳴った。', instruction: 'Stress “right in the middle of” with 〜最中に.', accept: ['シャワーを浴びている最中に、電話が鳴った。', 'シャワーを浴びている最中に、電話が鳴りました。'], alsoOk: ['シャワーを浴びている間に、電話が鳴った。'], why: '〜ているときに → 〜ている最中に.' },
    ],
    pretest: { en: 'The phone rang right in the middle of my shower.', accept: ['シャワーを浴びている最中に、電話が鳴った。', 'シャワーの最中に電話が鳴った。', 'シャワーを浴びている最中に、電話が鳴りました。', 'シャワーを浴びている最中に電話がかかってきた。'] },
    sayPrompts: [
      { ja: '何かをしている最中に、困ったことが起きた経験はありますか。', en: 'Has something awkward ever happened right in the middle of something you were doing?' },
      { ja: '今日、何かの最中にじゃまが入りましたか。', en: 'Did anything interrupt you in the middle of something today?' },
    ],
    detect: {
      uses: [/最中|さいちゅう/.source],
      mistakes: [
        { re: /(?:[うくすつぬむ]|(?<![てで]い)る)最中/.source, note: 'Use 〜ている + 最中 (or noun + の最中): 浴びている最中に.', sample: 'シャワーを浴びる最中に電話が鳴った。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.kake', lang: 'ja', order: 10210, level: 'N3', title: '〜かけ・〜かける',
    meaning: 'half-done · start to (and stop) · nearly…',
    formation: {
      rule: 'verb stem + かけ (〜かけの + noun) · stem + かける / かけた (started to… / almost)',
      examples: [{ from: '食べる', to: '食べかけのパン' }, { from: '読む', to: '読みかけの本' }, { from: '言う', to: '言いかけてやめた' }, { from: '忘れる', to: '忘れかけていた' }],
    },
    explanation: {
      en: 'Verb stem + かけ describes something started but left unfinished: 読みかけの本 “a half-read book”, 飲みかけのコーヒー “half-drunk coffee”. As a verb, 〜かける means “start to… (and stop)” or “be on the point of…”: 何か言いかけてやめた “started to say something, then stopped”, 忘れかけていた “I’d almost forgotten”. With sudden events it means “nearly”: 溺れかけた “nearly drowned”. (Not the same as 話しかける “talk to” or 出かける “go out”.)',
      jaEasy: '「動詞の ます形＋かけ」は「始めたけど、まだ 終わっていない」と いう いみです。「読みかけの 本」。「言いかけて やめた」は、言い始めたけど やめた ことです。',
    },
    contrasts: [
      { pattern: '〜始める', meaning: 'start to… (and continue)', note: '読み始めた = started reading (and kept going).' },
      { pattern: '〜途中', meaning: 'partway through / on the way', note: '帰る途中 = on the way home.' },
    ],
    examples: [
      { ja: '机の上に、読みかけの本が置いてある。', en: 'There’s a half-read book on the desk.' },
      { ja: '彼女は何か言いかけて、やめた。', en: 'She started to say something, then stopped.' },
      { ja: '飲みかけのコーヒーが、もう冷めてしまった。', en: 'My half-drunk coffee has already gone cold.' },
      { ja: '子どものころ、川で溺れかけたことがある。', en: 'As a child, I once nearly drowned in a river.' },
    ],
    checks: [
      { type: 'mcq', prompt: '冷蔵庫に、食べ＿＿のケーキがある。', promptEn: 'There’s a half-eaten cake in the fridge.', options: ['かけ', '始め', '終わり'], answer: 0, why: 'Started but not finished → stem + かけの + noun.' },
      { type: 'mcq', prompt: '先月から、ギターを習い＿＿。', promptEn: 'I started learning the guitar last month (and I’m still at it).', options: ['始めた', 'かけた', 'かけの'], answer: 0, contrast: true, why: 'Started and continuing → 〜始める. 〜かけた suggests you stopped.' },
      { type: 'fill', prompt: '彼は何か言い＿＿、口を閉じた。', promptEn: 'He started to say something, then shut his mouth.', accept: ['かけて'], alsoOk: ['そうになって'], why: 'Stem + かけて = began to… (and stopped).' },
      { type: 'fill', prompt: '机の上に、書き＿＿の手紙がある。', promptEn: 'There’s a half-written letter on the desk.', accept: ['かけ'], why: 'Stem + かけの + noun.' },
      { type: 'transform', prompt: 'その本は、半分まで読んで、そのままになっている。', instruction: 'Say it’s a half-read book, using 〜かけ.', accept: ['その本は読みかけだ。', 'その本は読みかけです。', 'それは読みかけの本だ。'], why: '読む → 読みかけ.' },
    ],
    pretest: { en: 'There’s a half-read book on my desk.', accept: ['机の上に読みかけの本がある。', '机の上に、読みかけの本があります。', '机に読みかけの本がある。', '机の上に読みかけの本が置いてある。'] },
    sayPrompts: [
      { ja: '今、読みかけの本や、途中まで見たドラマはありますか。', en: 'Do you have a half-read book or a show you’re partway through right now?' },
      { ja: '何か言いかけて、やめたことはありますか。', en: 'Have you ever started to say something and then stopped?' },
    ],
    detect: {
      uses: [/(?<![話呼問追働押腰詰吹笑仕投])(?:[いきしじちひみりぎびえけせてねべめれ]|死に|[寝着])かけ(?:の|て|た|る|だ|で|ま)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.kiru', lang: 'ja', order: 10220, level: 'N3', title: '〜きる・〜きれない',
    meaning: 'do completely / to the end · can’t (do) all of it',
    formation: {
      rule: 'verb stem + きる (読みきる, 使いきる) · stem + きれない (食べきれない, 数えきれない) · stem + きった = utterly (疲れきった) · also written 切る',
      examples: [{ from: '食べる', to: '食べきれない' }, { from: '使う', to: '使いきる' }, { from: '数える', to: '数えきれない' }, { from: '疲れる', to: '疲れきった' }],
    },
    explanation: {
      en: 'Verb stem + きる means doing something all the way to the end: 一日で本を読みきった “read the whole book in a day”. The potential negative 〜きれない is very common — “can’t manage all of it”: 多すぎて食べきれない “too much to finish”, 数えきれない “countless”. With states, きった means “utterly”: 疲れきった “completely exhausted”. 〜終わる just says an action finished; きる stresses nothing is left.',
      jaEasy: '「ます形＋きる」は「最後まで 全部 する」と いう いみです。「食べきれない」は 多くて 全部 食べられない ことです。「数えきれない」は とても 多い ことです。',
    },
    contrasts: [
      { pattern: '〜終わる', meaning: 'finish (an action)', note: '宿題をやり終わった = finished doing my homework.' },
      { pattern: '〜てしまう', meaning: 'do completely / end up', note: 'Also completion, often with regret.' },
    ],
    examples: [
      { ja: '料理が多すぎて、食べきれなかった。', en: 'There was too much food, so I couldn’t finish it.' },
      { ja: '一ヶ月でこの単語帳を覚えきるつもりだ。', en: 'I plan to learn this whole vocab book in a month.' },
      { ja: '日本には、数えきれないほど神社がある。', en: 'There are countless shrines in Japan.' },
      { ja: 'マラソンを最後まで走りきった。', en: 'I ran the marathon all the way to the end.' },
      { ja: '仕事のあと、疲れきって何もできなかった。', en: 'After work I was so exhausted I couldn’t do anything.' },
    ],
    checks: [
      { type: 'mcq', prompt: '量が多くて、一人では＿＿。', promptEn: 'There’s so much — I can’t finish it by myself.', options: ['食べきれない', '食べきる', '食べかけない'], answer: 0, why: 'Can’t manage all of it → stem + きれない.' },
      { type: 'mcq', prompt: '宿題を＿＿から、遊びに行ってもいい？', promptEn: 'I’ve finished my homework, so can I go out and play?', options: ['やり終わった', 'やりきれない', 'やりかけた'], answer: 0, contrast: true, why: 'Simply “finished doing it” → 〜終わった. やりきれない means “can’t stand it / can’t get it all done”.' },
      { type: 'fill', prompt: '星がたくさんあって、数え＿＿ない。', promptEn: 'There are so many stars I can’t count them all.', accept: ['きれ', '切れ'], alsoOk: ['られ'], why: '数える → 数えきれない.' },
      { type: 'fill', prompt: '彼は疲れ＿＿顔をしている。', promptEn: 'He looks utterly exhausted.', accept: ['きった', '切った'], alsoOk: ['た', 'ている', '果てた'], why: 'With states, stem + きった = completely: 疲れきった.' },
      { type: 'transform', prompt: '料理が多すぎて、全部は食べられなかった。', instruction: 'Use 〜きれない: “There was too much food to finish.”', accept: ['料理が多すぎて、食べきれなかった。', '料理が多すぎて、全部は食べきれなかった。', '料理が多すぎて、食べ切れなかった。', '料理が多すぎて、全部食べきれなかった。'], why: '食べられなかった → 食べきれなかった.' },
    ],
    pretest: { en: 'There was too much food, so I couldn’t finish it.', accept: ['料理が多すぎて、食べきれなかった。', '量が多すぎて食べきれなかった。', '多すぎて食べきれなかった。', '料理が多すぎて食べきれませんでした。'] },
    sayPrompts: [
      { ja: '食べきれないほど料理が出てきたことはありますか。', en: 'Have you ever been served more food than you could finish?' },
      { ja: '最後までやりきったことで、誇りに思っていることは何ですか。', en: 'What’s something you saw through to the end and are proud of?' },
    ],
    detect: {
      uses: [/(?:[いきしじちにひみりぎびえけせてねべめれ]|[寝着])(?:き|切)(?:る|れ(?!い)|っ(?!か)|り)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.oki-ni', lang: 'ja', order: 10230, level: 'N3', title: '〜おきに・〜ごとに',
    meaning: 'every (other)… / at intervals of…',
    formation: {
      rule: 'number + counter + おきに (一日おきに = every other day) · number / noun + ごとに (一時間ごとに = every hour, 季節ごとに = each season)',
      examples: [{ from: '一日', to: '一日おきに' }, { from: '三十分', to: '三十分ごとに' }, { from: '季節', to: '季節ごとに' }, { from: '十メートル', to: '十メートルおきに' }],
    },
    explanation: {
      en: 'Both give regular intervals. ごとに means “every / each”: 一時間ごとに “every hour”, 季節ごとに “each season”. おきに literally means “leaving a gap of”: 一日おきに is every other day (on, off, on). For minutes and distances, 五分おき and 五分ごと are usually understood the same way. ごとに also works with ordinary nouns (国ごとに, 人ごとに); おきに needs a number.',
      jaEasy: '「ごとに」は「〜に 一回」と いう いみです。「一時間ごとに」。「おきに」は「間を あけて」で、「一日おきに」は 一日 休んで、次の 日に する ことです。「おきに」は 数字と いっしょに 使います。',
    },
    contrasts: [
      { pattern: '〜たびに', meaning: 'every time (an event)', note: '会うたびに — occasions, not intervals.' },
      { pattern: '毎〜', meaning: 'every (day / week…)', note: '毎日, 毎朝 — simple frequency.' },
    ],
    examples: [
      { ja: '薬は六時間ごとに飲んでください。', en: 'Please take the medicine every six hours.' },
      { ja: 'ジムには一日おきに通っている。', en: 'I go to the gym every other day.' },
      { ja: 'この道には、十メートルおきに木が植えてある。', en: 'Trees are planted every ten metres along this road.' },
      { ja: '季節ごとに、町の景色が変わる。', en: 'The town’s scenery changes with each season.' },
    ],
    checks: [
      { type: 'mcq', prompt: '月、水、金と、一日＿＿ジョギングしている。', promptEn: 'I jog every other day — Monday, Wednesday, Friday.', options: ['おきに', 'ごとに', 'たびに'], answer: 0, why: 'Every other day → 一日おきに. 一日ごとに would be every day.' },
      { type: 'mcq', prompt: '国＿＿、あいさつの仕方が違う。', promptEn: 'Greetings differ from country to country.', options: ['ごとに', 'おきに', 'たびに'], answer: 0, why: 'Each (non-number) noun → ごとに. おきに needs a number.' },
      { type: 'mcq', prompt: '＿＿朝、コーヒーを一杯飲む。', promptEn: 'I drink a cup of coffee every morning.', options: ['毎', 'ごと', 'おき'], answer: 0, contrast: true, why: 'Plain “every morning” → 毎朝.' },
      { type: 'fill', prompt: 'バスは十五分＿＿来ます。', promptEn: 'The bus comes every fifteen minutes.', accept: ['おきに', 'ごとに'], why: 'A regular interval → おきに / ごとに.' },
      { type: 'fill', prompt: 'ノートには、一行＿＿書いてください。', promptEn: 'Please write on every other line in your notebook.', accept: ['おきに'], why: 'Skipping one each time → 一行おきに.' },
      { type: 'transform', prompt: '私は毎日ではなく、二日に一回ジムに行く。', instruction: 'Say “every other day” with 〜おきに.', accept: ['私は一日おきにジムに行く。', '一日おきにジムに行く。', '私は一日おきにジムに行きます。'], why: '二日に一回 = 一日おきに.' },
    ],
    pretest: { en: 'Take this medicine every six hours.', accept: ['この薬は六時間ごとに飲んでください。', 'この薬は六時間おきに飲んでください。', '六時間ごとに薬を飲んでください。', '六時間おきにこの薬を飲んでください。'] },
    sayPrompts: [
      { ja: 'あなたは、何を何日（何時間）おきにしていますか。', en: 'What do you do every few days or hours?' },
      { ja: '季節ごとに楽しみにしていることは何ですか。', en: 'What do you look forward to in each season?' },
    ],
    detect: {
      uses: [/おき(?:に|の)/.source, /(?<!まる|丸|ひと|人|し|み|ま)ごと(?:に|の)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.te-irai', lang: 'ja', order: 10240, level: 'N3', title: '〜て以来',
    meaning: 'ever since…',
    formation: {
      rule: 'verb て-form + 以来 · noun + 以来 (卒業以来, 去年の夏以来) · それ以来 = ever since then',
      examples: [{ from: '日本に来る', to: '日本に来て以来' }, { from: '卒業', to: '卒業以来' }, { from: '会う', to: '会って以来' }],
    },
    explanation: {
      en: '〜て以来 means “ever since A, a situation has continued”: 日本に来て以来、ずっと自炊している “I’ve cooked for myself ever since I came to Japan”. The second half is an ongoing state (〜ている, ずっと, 一度も〜ない), not a single next step. It’s a little more formal than 〜てから and stronger on “continuously since”. Nouns attach directly: 卒業以来会っていない.',
      jaEasy: '「て以来」は「〜してから 今まで ずっと」と いう いみです。後ろには、続いている ことが 来ます。「日本に 来て以来、ずっと 自分で 料理を している」。',
    },
    contrasts: [
      { pattern: '〜てから', meaning: 'after / since (general)', note: '家に帰ってから宿題をした — a sequence; 以来 can’t be used for this.' },
      { pattern: '〜たばかり', meaning: 'have just done', note: 'Very recent, not “ever since”.' },
    ],
    examples: [
      { ja: '日本に来て以来、ずっと自炊している。', en: 'Ever since I came to Japan, I’ve been cooking for myself.' },
      { ja: '高校を卒業して以来、彼には一度も会っていない。', en: 'I haven’t seen him once since we graduated from high school.' },
      { ja: 'あの映画を見て以来、海が怖くなった。', en: 'Ever since I saw that film, I’ve been scared of the sea.' },
      { ja: '去年の夏以来、日本語の日記を毎日書いている。', en: 'Since last summer, I’ve been writing a Japanese diary every day.' },
    ],
    checks: [
      { type: 'mcq', prompt: '大学に＿＿以来、一度も実家に帰っていない。', promptEn: 'I haven’t been back to my parents’ place once since I started university.', options: ['入って', '入った', '入る'], answer: 0, why: 'て-form + 以来.' },
      { type: 'mcq', prompt: '家に＿＿、すぐ宿題をした。', promptEn: 'After I got home, I did my homework straight away.', options: ['帰ってから', '帰って以来', '帰る以来'], answer: 0, contrast: true, why: 'A simple sequence (one next action) → 〜てから. 以来 needs a continuing state.' },
      { type: 'fill', prompt: 'スマホを買い替えて＿＿、写真をよく撮るようになった。', promptEn: 'Ever since I got a new phone, I take photos much more. (the slightly formal “ever since”)', accept: ['以来'], alsoOk: ['から'], why: 'て-form + 以来 + a lasting change.' },
      { type: 'fill', prompt: '卒業＿＿、彼女とは連絡を取っていない。', promptEn: 'I haven’t been in touch with her ever since graduation.', accept: ['以来', 'して以来'], alsoOk: ['してから', '後', '以降'], why: 'Noun + 以来 (or 卒業して以来).' },
      { type: 'transform', prompt: '彼に会ってから、ずっと彼のことを考えている。', instruction: 'Use 〜て以来 to stress “ever since”.', accept: ['彼に会って以来、ずっと彼のことを考えている。', '彼に会って以来、ずっと彼のことを考えています。'], why: '会ってから → 会って以来.' },
    ],
    pretest: { en: 'I haven’t seen him since we graduated.', accept: ['卒業して以来、彼に会っていない。', '卒業以来、彼には会っていない。', '卒業して以来、彼には一度も会っていません。', '卒業以来、彼に会っていません。'] },
    sayPrompts: [
      { ja: '日本語を始めて以来、どんなことが変わりましたか。', en: 'What has changed since you started learning Japanese?' },
      { ja: '何かを始めて以来、ずっと続けていることはありますか。', en: 'Is there something you’ve kept up ever since you started it?' },
    ],
    detect: {
      uses: [/以来/.source],
      mistakes: [
        { re: /(?:[うくすつぬむる]|た)以来/.source, note: 'Use the て-form: 来て以来, not 来た以来.', sample: '日本に来た以来、ずっと自炊している。' },
      ],
    },
    taeKim: null,
  },

  // ═════════════ N2 core ═════════════
  {
    id: 'ja.g.kara-koso', lang: 'ja', order: 20010, level: 'N2', title: '〜からこそ',
    meaning: 'precisely because… / it’s exactly because… that',
    formation: {
      rule: 'plain form + からこそ · noun / な-adj + だからこそ · often ends 〜のだ / んです · だからこそ at the start = that’s exactly why',
      examples: [{ from: '好きだ', to: '好きだからこそ' }, { from: '家族', to: '家族だからこそ' }, { from: '失敗した', to: '失敗したからこそ' }],
    },
    explanation: {
      en: 'からこそ stresses that this reason — and nothing else — is the real one, often a reason that might seem surprising: 好きだからこそ、厳しく言うんだ “it’s precisely because I care that I’m being strict”. It’s used for meaningful or positive reasons, not for blaming or excuses, and often ends with のだ / んです. だからこそ at the start of a sentence means “and that’s exactly why”.',
      jaEasy: '「からこそ」は「ほかの 理由ではなく、この 理由だから」と 強く 言う 言い方です。「好きだからこそ、厳しく 言う」。文の はじめの「だからこそ」は「それだから」と いう いみです。',
    },
    contrasts: [
      { pattern: '〜から', meaning: 'because (plain)', note: 'No emphasis on the reason.' },
      { pattern: '〜せいで', meaning: 'because of (blame)', note: 'からこそ isn’t used to blame or make excuses.' },
    ],
    examples: [
      { ja: '好きだからこそ、厳しいことも言うんです。', en: 'It’s precisely because I care that I say harsh things too.' },
      { ja: '失敗したからこそ、学べたことがたくさんある。', en: 'There’s a lot I learned precisely because I failed.' },
      { ja: '忙しいからこそ、休みの日はゆっくりしたい。', en: 'It’s exactly because I’m busy that I want to take it easy on my days off.' },
      { ja: '家族だからこそ、言えないこともある。', en: 'Some things you can’t say precisely because they’re family.' },
    ],
    checks: [
      { type: 'mcq', prompt: '友だち＿＿、本当のことを言ってほしい。', promptEn: 'Precisely because we’re friends, I want you to tell me the truth.', options: ['だからこそ', 'なのに', 'のせいで'], answer: 0, why: 'Emphasised reason with a noun → だからこそ.' },
      { type: 'mcq', prompt: '雨が降った＿＿、試合が中止になった。', promptEn: 'The match was cancelled because of the rain (unfortunately).', options: ['せいで', 'からこそ', 'だからこそ'], answer: 0, contrast: true, why: 'A bad result you blame on a cause → せいで. からこそ is for meaningful reasons, not blame.' },
      { type: 'fill', prompt: '毎日練習した＿＿、優勝できたんだと思う。', promptEn: 'I think we won precisely because we practised every day.', accept: ['からこそ'], alsoOk: ['から'], why: 'Plain past + からこそ: this was the real reason.' },
      { type: 'fill', prompt: '大変な時期だ＿＿、みんなで協力しよう。', promptEn: 'It’s exactly because times are tough that we should all work together.', accept: ['からこそ'], alsoOk: ['から'], why: 'だ + からこそ after a noun.' },
      { type: 'transform', prompt: 'あなたのことを大切に思っている。だから、心配するんです。', instruction: 'Join with 〜からこそ.', accept: ['あなたのことを大切に思っているからこそ、心配するんです。', 'あなたのことを大切に思っているからこそ、心配するのです。'], alsoOk: ['あなたのことを大切に思っているから、心配するんです。', 'あなたのことを大切に思っているから、心配するのです。'], why: 'Reason + からこそ + result (often with のだ / んです).' },
    ],
    pretest: { en: 'It’s precisely because I like you that I’m being strict.', accept: ['好きだからこそ、厳しく言うんです。', '好きだからこそ厳しくするんだ。', 'あなたが好きだからこそ、厳しく言うんです。', '好きだからこそ、厳しいことを言うんだ。'] },
    sayPrompts: [
      { ja: '大変だったからこそ、よかったと思える経験はありますか。', en: 'Is there a hard experience you value precisely because it was hard?' },
      { ja: '日本語の勉強で、「〜からこそ」と思うことは何ですか。', en: 'In your Japanese study, what do you feel is true “precisely because…”?' },
    ],
    detect: {
      uses: [/からこそ/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.to-iu-yori', lang: 'ja', order: 20020, level: 'N2', title: '〜というより',
    meaning: 'rather than (saying)… / not so much … as…',
    formation: {
      rule: 'plain form / noun / な-adj (+ だ) + というより(も) · often with むしろ · casual: 〜っていうより',
      examples: [{ from: '寒い', to: '寒いというより痛い' }, { from: '友だち', to: '友だちというより家族' }, { from: '静か', to: '静かというより寂しい' }],
    },
    explanation: {
      en: 'というより fine-tunes a description: the first word isn’t quite right, the second fits better. 寒いというより、痛い “it’s not so much cold as painful”, 彼は友だちというより家族だ “he’s more family than a friend”. むしろ often follows to sharpen it. It’s ideal for conversation and diary entries when you want to say exactly how something felt. Plain より just compares two things (AはBより大きい).',
      jaEasy: '「というより」は「〜と 言うより、〜の ほうが 合っている」と いう いみです。「寒いというより、痛い」。よく「むしろ」と いっしょに 使います。',
    },
    contrasts: [
      { pattern: '〜より', meaning: 'than (comparison)', note: '東京は私の町より大きい — compares two things.' },
      { pattern: '〜どころか', meaning: 'far from… / let alone', note: 'A stronger reversal: the opposite is true.' },
    ],
    examples: [
      { ja: '今日は寒いというより、痛いくらいだ。', en: 'Today it’s not so much cold as painful.' },
      { ja: '彼は友だちというより、家族みたいな存在だ。', en: 'He’s more like family than a friend.' },
      { ja: 'この料理は辛いというより、しょっぱい。', en: 'This dish isn’t spicy so much as salty.' },
      { ja: '勉強が嫌いというより、時間がないんです。', en: 'It’s not that I hate studying — it’s more that I don’t have time.' },
    ],
    checks: [
      { type: 'mcq', prompt: '彼は先輩＿＿、友だちみたいな存在だ。', promptEn: 'He’s more like a friend than a senior.', options: ['というより', 'どころか', 'はもちろん'], answer: 0, why: 'Correcting the label to a better one → というより.' },
      { type: 'mcq', prompt: '東京は、私の町＿＿ずっと大きい。', promptEn: 'Tokyo is much bigger than my town.', options: ['より', 'というより', 'どころか'], answer: 0, contrast: true, why: 'A plain comparison → より. というより corrects a description.' },
      { type: 'fill', prompt: '眠い＿＿、疲れているんです。', promptEn: 'It’s not so much that I’m sleepy — I’m tired.', accept: ['というより', 'というよりも', 'と言うより', 'っていうより'], alsoOk: ['んじゃなくて', 'のではなく', 'のではなくて'], why: 'The first word isn’t strong enough → というより.' },
      { type: 'fill', prompt: '彼は先生という＿＿、お兄さんみたいだ。', promptEn: 'He’s more like a big brother than a teacher.', accept: ['より', 'よりも'], why: '〜というより(も).' },
      { type: 'transform', prompt: 'この部屋は静かだ。でも、本当は寂しい感じだ。', instruction: 'Fine-tune it with 〜というより: “This room isn’t so much quiet as lonely.”', accept: ['この部屋は静かというより、寂しい。', 'この部屋は静かだというより、寂しい感じだ。', 'この部屋は静かというより、寂しい感じだ。'], why: 'A というより B: B describes it better.' },
    ],
    pretest: { en: 'He’s more like family than a friend.', accept: ['彼は友だちというより、家族だ。', '彼は友だちというより家族みたいだ。', '彼は友達というより、家族みたいな存在です。', '友だちというより、家族です。'] },
    sayPrompts: [
      { ja: '最近の気分を「〜というより〜」で説明してください。', en: 'Describe how you’ve been feeling lately with “not so much … as …”.' },
      { ja: 'あなたにとって日本語は、勉強というより何ですか。', en: 'For you, is Japanese “study” — or more like something else?' },
    ],
    detect: {
      uses: [/(?:と|って)(?:いう|言う)より/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.dokoroka', lang: 'ja', order: 20030, level: 'N2', title: '〜どころか',
    meaning: 'far from… / let alone… / on the contrary',
    formation: {
      rule: 'plain form / noun / な-adj + どころか · 〜どころか〜も〜ない = not even (the easier thing) · それどころか = on the contrary',
      examples: [{ from: '休む', to: '休むどころか' }, { from: '漢字', to: '漢字どころか' }, { from: 'やせる', to: 'やせるどころか' }],
    },
    explanation: {
      en: 'どころか says reality is very different from what was mentioned — usually the opposite, or far more extreme: 休むどころか、残業ばかりだ “far from resting, it’s been nothing but overtime”. With a negative it means “let alone”: 漢字どころか、ひらがなも読めない “can’t read hiragana, let alone kanji” — the easier thing comes second, with も. It’s strong and emotional, great for complaints and surprises.',
      jaEasy: '「どころか」は「〜は ぜんぜん ちがう、実際は 反対・もっと〜」と いう いみです。「休むどころか、残業ばかり」。「漢字どころか、ひらがなも 読めない」は、かんたんな ことも できない と いう いみです。',
    },
    contrasts: [
      { pattern: '〜というより', meaning: 'rather than / more like', note: 'A milder correction.' },
      { pattern: '〜はもちろん', meaning: 'of course A, and B too', note: 'Both are true; A is the obvious one.' },
    ],
    examples: [
      { ja: '週末は休むどころか、ずっと仕事をしていた。', en: 'Far from resting at the weekend, I worked the whole time.' },
      { ja: '薬を飲んだのに、よくなるどころか悪くなった。', en: 'I took the medicine, but far from getting better, I got worse.' },
      { ja: '彼は漢字どころか、ひらがなもまだ読めない。', en: 'He can’t even read hiragana yet, let alone kanji.' },
      { ja: '貯金どころか、今月の家賃も払えない。', en: 'Forget savings — I can’t even pay this month’s rent.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ダイエット中なのに、やせる＿＿、三キロも太った。', promptEn: 'I’m on a diet, but far from losing weight, I put on three kilos.', options: ['どころか', 'というより', 'ついでに'], answer: 0, why: 'The opposite of what was expected happened → どころか.' },
      { type: 'mcq', prompt: '彼は先生＿＿、お兄さんみたいな存在だ。', promptEn: 'He’s more like a big brother than a teacher.', options: ['というより', 'どころか'], answer: 0, contrast: true, why: 'A gentle correction of the label → というより. どころか would mean the reality is the opposite.' },
      { type: 'fill', prompt: '雨が止む＿＿、ますます強くなってきた。', promptEn: 'Far from stopping, the rain is getting even heavier.', accept: ['どころか'], why: 'Expected: stop. Reality: the opposite → どころか.' },
      { type: 'fill', prompt: '忙しくて、旅行＿＿、近所の散歩もできない。', promptEn: 'I’m so busy I can’t even go for a walk nearby, let alone travel.', accept: ['どころか'], alsoOk: ['はもちろん', 'は言うまでもなく'], why: 'Big thing + どころか + small thing + も + negative = let alone.' },
      { type: 'transform', prompt: '彼は謝らなかった。それどころか、怒り出した。', instruction: 'Use 〜どころか in one sentence: “Far from apologising, he got angry.”', accept: ['彼は謝るどころか、怒り出した。', '彼は謝るどころか、逆に怒り出した。'], why: 'Dictionary form + どころか + the opposite.' },
    ],
    pretest: { en: 'Far from resting at the weekend, I worked the whole time.', accept: ['週末は休むどころか、ずっと仕事をしていた。', '週末は休むどころか、ずっと働いていた。', '週末は休むどころか、ずっと仕事でした。', '週末、休むどころかずっと働いていました。'] },
    sayPrompts: [
      { ja: '思っていたことと反対のことが起きた経験を、「どころか」を使って話してください。', en: 'Talk about a time the opposite of what you expected happened, using どころか.' },
      { ja: '忙しすぎて、できないことを「〜どころか〜も」で話してください。', en: 'Say what you’re too busy to do, with “let alone… not even…”.' },
    ],
    detect: {
      uses: [/どころか/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.wo-kikkake-ni', lang: 'ja', order: 20040, level: 'N2', title: '〜をきっかけに',
    meaning: 'triggered by… / … was what started it',
    formation: {
      rule: 'noun + をきっかけに(して) · plain form + の + をきっかけに · 〜がきっかけで (the trigger as subject)',
      examples: [{ from: '留学', to: '留学をきっかけに' }, { from: 'アニメ', to: 'アニメがきっかけで' }, { from: '引っ越した', to: '引っ越したのをきっかけに' }],
    },
    explanation: {
      en: 'をきっかけに names the event that set off something new: 留学をきっかけに、料理を始めた “studying abroad got me into cooking”. What follows is a change or a new start — a hobby, a habit, a friendship. 〜がきっかけで is the same idea with the trigger as the subject: アニメがきっかけで日本語に興味を持った. Perfect for telling the story of how you got into something.',
      jaEasy: '「をきっかけに」は「〜が 始まりに なって、新しい ことが 始まった」と いう いみです。「留学をきっかけに、料理を 始めた」。「〜がきっかけで」も 同じ いみです。',
    },
    contrasts: [
      { pattern: '〜ために', meaning: 'in order to (a purpose)', note: '留学するために貯金する — a goal, not a trigger.' },
      { pattern: '〜て以来', meaning: 'ever since', note: 'Focuses on the continuing state, not on what started it.' },
    ],
    examples: [
      { ja: '留学をきっかけに、料理を始めた。', en: 'Studying abroad got me into cooking.' },
      { ja: 'アニメがきっかけで、日本語に興味を持った。', en: 'Anime was what got me interested in Japanese.' },
      { ja: '引っ越したのをきっかけに、毎朝走るようになった。', en: 'Moving house was what got me running every morning.' },
      { ja: '病気をきっかけにして、生活を見直した。', en: 'Getting ill made me rethink the way I live.' },
    ],
    checks: [
      { type: 'mcq', prompt: '友だちの誘い＿＿、ボランティアを始めた。', promptEn: 'A friend’s invitation was what got me into volunteering.', options: ['をきっかけに', 'のために', 'について'], answer: 0, why: 'The event that started something new → をきっかけに.' },
      { type: 'mcq', prompt: '日本に留学する＿＿、アルバイトでお金を貯めている。', promptEn: 'I’m saving money from my part-time job in order to study in Japan.', options: ['ために', 'をきっかけに', 'きっかけで'], answer: 0, contrast: true, why: 'A goal you’re working towards → ために. きっかけ is what started something.' },
      { type: 'fill', prompt: 'ある映画が＿＿、日本に興味を持った。', promptEn: 'A certain film was what got me interested in Japan.', accept: ['きっかけで'], why: 'Trigger + が + きっかけで.' },
      { type: 'fill', prompt: '就職＿＿きっかけに、一人で暮らし始めた。', promptEn: 'Getting a job was what got me living on my own.', accept: ['を'], why: 'Noun + を + きっかけに.' },
      { type: 'transform', prompt: '大学に入った。それがきっかけで、ギターを始めた。', instruction: 'Join with 〜をきっかけに.', accept: ['大学に入ったのをきっかけに、ギターを始めた。', '大学入学をきっかけに、ギターを始めた。', '大学に入ったことをきっかけに、ギターを始めた。'], why: 'A verb needs の / こと before をきっかけに.' },
    ],
    pretest: { en: 'Anime was what got me interested in Japanese.', accept: ['アニメがきっかけで、日本語に興味を持った。', 'アニメをきっかけに、日本語に興味を持ちました。', 'アニメがきっかけで日本語に興味を持ちました。', 'アニメをきっかけに日本語に興味を持った。'] },
    sayPrompts: [
      { ja: '日本語の勉強を始めたきっかけは何ですか。', en: 'What got you started learning Japanese?' },
      { ja: '何かをきっかけに、生活が変わったことはありますか。', en: 'Has some event ever changed the way you live?' },
    ],
    detect: {
      uses: [/きっかけ(?:に|で|と)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ue-de', lang: 'ja', order: 20050, level: 'N2', title: '〜上で',
    meaning: 'after (doing it properly)… · in / for (doing)…',
    formation: {
      rule: 'た-form + 上で = after doing A (properly), then B · noun + の上(で) (ご確認の上) · dictionary form + 上で = in / for doing',
      examples: [{ from: '相談した', to: '相談した上で' }, { from: '確認', to: 'ご確認の上' }, { from: '生活する', to: '生活する上で' }],
    },
    explanation: {
      en: '上で has two main uses. After a た-form (or noun + の), it means “after doing A properly, then B”: よく考えた上で決めます “I’ll decide after thinking it over”. It’s common in careful, polite language: ご確認の上、お申し込みください “please apply after checking”. After a dictionary form it means “in doing / for”: 日本で生活する上で大切なこと “what matters for living in Japan”. Don’t confuse it with plain 机の上で (on top of the desk).',
      jaEasy: '「た形＋上で」は「〜を ちゃんと してから、〜する」と いう いみです。「よく 考えた上で 決める」。「辞書形＋上で」は「〜する ときに」「〜するために」と いう いみです。',
    },
    contrasts: [
      { pattern: '〜てから', meaning: 'after (simple order)', note: 'シャワーを浴びてから寝た — no “on the basis of”.' },
      { pattern: '〜の上で（場所）', meaning: 'on top of', note: '机の上で書く — a place, not this pattern.' },
    ],
    examples: [
      { ja: '家族とよく相談した上で、決めたいと思います。', en: 'I want to decide after talking it over properly with my family.' },
      { ja: '内容をご確認の上、サインしてください。', en: 'Please sign after checking the contents.' },
      { ja: '日本で生活する上で、一番大切なのは何だと思いますか。', en: 'What do you think matters most for living in Japan?' },
      { ja: '料金を調べた上で、予約した。', en: 'I booked after looking into the prices.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'よく＿＿上で、返事をします。', promptEn: 'I’ll reply after thinking it over carefully.', options: ['考えた', '考える', '考えて'], answer: 0, why: '“After doing A properly” → た-form + 上で.' },
      { type: 'mcq', prompt: 'シャワーを＿＿、寝た。', promptEn: 'I had a shower and then went to bed.', options: ['浴びてから', '浴びた上で', '浴びる上で'], answer: 0, contrast: true, why: 'A simple sequence → 〜てから. 上で is for a decision or action based on the first step.' },
      { type: 'fill', prompt: '両親と話し合った＿＿、留学を決めた。', promptEn: 'I decided to study abroad after (and on the basis of) talking it through with my parents.', accept: ['上で', 'うえで'], alsoOk: ['あとで', '後で', 'あと', '後', '結果'], why: 'た-form + 上で + decision.' },
      { type: 'fill', prompt: '外国語を勉強する＿＿、一番大切なのは続けることだ。', promptEn: 'In learning a foreign language, the most important thing is keeping it up. (formal “in doing”)', accept: ['上で', 'うえで'], alsoOk: ['とき', 'ときに', 'のに', 'には', 'ために'], why: 'Dictionary form + 上で = in / for doing.' },
      { type: 'transform', prompt: '説明書をよく読んでから、使ってください。', instruction: 'Make it formal with 〜上で.', accept: ['説明書をよく読んだ上で、使ってください。', '説明書をよく読んだ上で、ご使用ください。'], alsoOk: ['説明書をよく読んだあとで、使ってください。', '説明書をよく読んだ後で、使ってください。'], why: '読んでから → 読んだ上で.' },
    ],
    pretest: { en: 'I’ll decide after talking it over with my family.', accept: ['家族と相談した上で、決めます。', '家族と相談した上で決めたいと思います。', '家族とよく話し合った上で、決めます。', '家族と話し合った上で決めます。'] },
    sayPrompts: [
      { ja: '大きなことを決めるとき、何をした上で決めますか。', en: 'When you make a big decision, what do you do first?' },
      { ja: '日本語を勉強する上で、大切だと思うことは何ですか。', en: 'What do you think matters most in studying Japanese?' },
    ],
    detect: {
      uses: [/(?:[たうくぐすつぬぶむる]|(?<=[んい])だ)(?:上|うえ)で/.source, /(?:確認|相談|検討|理解|承知|了承|合意)の上/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ippou-de', lang: 'ja', order: 20060, level: 'N2', title: '〜一方（で）',
    meaning: 'while / on the other hand · (〜一方だ) keeps on…',
    formation: {
      rule: 'plain form + 一方(で) · な-adj + な / noun + である + 一方(で) · sentence start: 一方、 · dictionary form + 一方だ = just keeps…ing',
      examples: [{ from: '便利だ', to: '便利な一方で' }, { from: '給料がいい', to: '給料がいい一方で' }, { from: '上がる', to: '上がる一方だ' }],
    },
    explanation: {
      en: '一方で sets two sides of something next to each other — often a plus and a minus: スマホは便利な一方で、使いすぎると目に悪い “smartphones are convenient; on the other hand…”. It sounds balanced and a little formal, good for opinions and essays. At the start of a sentence, 一方、 means “meanwhile / on the other hand”. A separate use, dictionary form + 一方だ, means “just keeps on…”: 物価は上がる一方だ “prices keep rising”.',
      jaEasy: '「一方で」は、一つの ことの 二つの 面を ならべて 言う ときに 使います。「スマホは 便利な一方で、目に 悪い」。「〜一方だ」は「どんどん 〜に なる」と いう べつの いみです。',
    },
    contrasts: [
      { pattern: '〜けど・〜が', meaning: 'but (simple contrast)', note: 'Casual and neutral — the usual choice in chat.' },
      { pattern: '〜に対して', meaning: 'whereas (two different subjects)', note: '兄は〜のに対して、私は〜.' },
    ],
    examples: [
      { ja: 'スマホは便利な一方で、使いすぎると体に悪い。', en: 'Smartphones are handy, but use them too much and they’re bad for you.' },
      { ja: '東京は仕事が多い一方で、家賃がとても高い。', en: 'Tokyo has lots of jobs; on the other hand, rent is very high.' },
      { ja: '一人暮らしは自由な一方、寂しいときもある。', en: 'Living alone is freeing, but it gets lonely sometimes.' },
      { ja: '最近、物価は上がる一方だ。', en: 'Prices just keep going up these days.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'この仕事は給料がいい＿＿、残業が多い。', promptEn: 'This job pays well, but on the other hand there’s a lot of overtime.', options: ['一方で', 'うちに', 'ついでに'], answer: 0, why: 'Two sides of the same thing → 一方で.' },
      { type: 'mcq', prompt: '「このラーメン、どう？」「おいしい＿＿、ちょっと高いね。」', promptEn: '“How’s the ramen?” “It’s good, but a bit pricey.” (casual chat)', options: ['けど', '一方で', '一方'], answer: 0, contrast: true, why: 'In casual chat, けど. 一方で is formal and essay-like.' },
      { type: 'fill', prompt: '都会の生活は便利な＿＿、ストレスも多い。', promptEn: 'City life is convenient, but there’s also a lot of stress.', accept: ['一方で', '一方'], alsoOk: ['反面', 'のに'], why: 'な-adjective + な + 一方(で).' },
      { type: 'fill', prompt: '最近、仕事は増える＿＿だ。', promptEn: 'Lately, work just keeps piling up. (not ばかり)', accept: ['一方'], alsoOk: ['ばかり'], why: 'Dictionary form + 一方だ = keeps on (usually a bad trend).' },
      { type: 'transform', prompt: '彼は仕事ではとても厳しい。でも、家ではやさしい父親だ。', instruction: 'Join with 〜一方で.', accept: ['彼は仕事ではとても厳しい一方で、家ではやさしい父親だ。', '彼は仕事ではとても厳しい一方、家ではやさしい父親だ。'], alsoOk: ['彼は仕事ではとても厳しいけど、家ではやさしい父親だ。', '彼は仕事ではとても厳しいが、家ではやさしい父親だ。', '彼は仕事ではとても厳しい反面、家ではやさしい父親だ。'], why: 'Two sides of the same person → 一方(で).' },
    ],
    pretest: { en: 'Smartphones are handy, but on the other hand they’re bad for your eyes.', accept: ['スマホは便利な一方で、目に悪い。', 'スマホは便利な一方、目に悪い。', 'スマホは便利な一方で、目によくない。', 'スマホは便利な一方で目に悪いです。'] },
    sayPrompts: [
      { ja: '一人暮らし（または家族と住むこと）のいい点と悪い点を、「一方で」を使って話してください。', en: 'Talk about the pros and cons of living alone (or with family) using 一方で.' },
      { ja: '最近、増える一方のものは何ですか。', en: 'What’s something that just keeps increasing lately?' },
    ],
    detect: {
      uses: [/一方(?!通行|的)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.mono-da', lang: 'ja', order: 20070, level: 'N2', title: '〜ものだ',
    meaning: 'used to (fond memory) · that’s how things are · really… (deep feeling)',
    formation: {
      rule: '(よく) + た-form + ものだ = used to (nostalgia) · dictionary form + ものだ = it’s natural / one should · adjective + ものだ = deep feeling · casual: もんだ',
      examples: [{ from: '遊んだ', to: 'よく遊んだものだ' }, { from: '変わる', to: '人は変わるものだ' }, { from: '早い', to: '時間が経つのは早いものだ' }],
    },
    explanation: {
      en: 'ものだ has three common uses. (1) With よく + た-form, a fond memory of a past habit: 子どものころ、よくこの川で遊んだものだ “I used to play by this river a lot”. (2) With the dictionary form, how things naturally are, or how people should behave: 人は変わるものだ “people change”, 約束は守るものだ “you keep promises”. (3) Deep feeling: 時間が経つのは早いものだ “time really flies”. Casual: もんだ.',
      jaEasy: '「ものだ」には いみが いくつか あります。①「よく〜したものだ」＝昔 よく した（なつかしい）、②「〜するものだ」＝ふつうは そうだ／そう するべきだ、③気持ち（早いものだ）。',
    },
    contrasts: [
      { pattern: '〜ていた', meaning: 'was doing (a plain fact)', note: '昨日は家で勉強していた — no nostalgia, not a repeated habit.' },
      { pattern: '〜ことだ', meaning: 'you should (advice to one person)', note: '早く寝ることだ — direct advice; ものだ is a general norm.' },
    ],
    examples: [
      { ja: '子どものころは、よくこの公園で遊んだものだ。', en: 'As a kid, I used to play in this park a lot.' },
      { ja: '学生時代は、朝まで友だちと話したものです。', en: 'In my student days, I’d often talk with friends until morning.' },
      { ja: '人の気持ちは、変わるものだ。', en: 'People’s feelings change — that’s how it is.' },
      { ja: '時間が経つのは早いものですね。', en: 'Time really flies, doesn’t it?' },
    ],
    checks: [
      { type: 'mcq', prompt: '高校生のころは、毎日部活で遅くまで＿＿ものだ。', promptEn: 'In high school I used to stay late every day practising with my club.', options: ['練習した', '練習する', '練習している'], answer: 0, why: 'A fond memory of a past habit → た-form + ものだ.' },
      { type: 'mcq', prompt: '昨日は、一日中家で＿＿。', promptEn: 'Yesterday I was at home studying all day.', options: ['勉強していた', '勉強したものだ'], answer: 0, contrast: true, why: 'A single recent day, no nostalgia → 〜ていた. ものだ needs a habit from long ago.' },
      { type: 'fill', prompt: '小さいころは、よく兄とけんかした＿＿。', promptEn: 'When I was little, I used to fight with my big brother a lot.', accept: ['ものだ', 'ものです', 'もんだ'], why: 'よく + た-form + ものだ.' },
      { type: 'fill', prompt: '年を取ると、体が弱くなる＿＿だ。', promptEn: 'As you age, your body gets weaker — that’s just how it is.', accept: ['もの', 'もん'], why: 'Dictionary form + ものだ = the natural way of things.' },
      { type: 'transform', prompt: '学生のとき、よく夜遅くまで友だちと話していました。', instruction: 'Say it as a fond memory with 〜ものだ.', accept: ['学生のとき、よく夜遅くまで友だちと話したものです。', '学生のとき、よく夜遅くまで友だちと話したものだ。', '学生のころは、よく夜遅くまで友だちと話したものです。'], why: 'よく + た-form + ものです.' },
    ],
    pretest: { en: 'As a kid, I used to play in this park a lot.', accept: ['子どものころ、よくこの公園で遊んだものだ。', '子どものころは、よくこの公園で遊んだものです。', '小さいころ、よくこの公園で遊んだものだ。', '子供の頃、よくこの公園で遊んだものです。'] },
    sayPrompts: [
      { ja: '子どものころ、よくどんなことをしたものですか。', en: 'What did you use to do a lot as a child?' },
      { ja: '「時間が経つのは早いものだ」と感じるのはどんなときですか。', en: 'When do you feel that time really flies?' },
    ],
    detect: {
      uses: [/(?<![のな])(?:もの|もん)(?:だ|です|でした|だった)(?!から|けど|し|ろう|の)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.zu-ni-wa-irarenai', lang: 'ja', order: 20080, level: 'N2', title: '〜ずにはいられない',
    meaning: 'can’t help (doing)…',
    formation: {
      rule: 'ない-form minus ない + ずにはいられない · する → せずにはいられない · also 〜ないではいられない',
      examples: [{ from: '笑う', to: '笑わずにはいられない' }, { from: '言う', to: '言わずにはいられない' }, { from: '心配する', to: '心配せずにはいられない' }],
    },
    explanation: {
      en: 'ずにはいられない says you can’t stop yourself doing something — a feeling or reaction takes over: あの動画を見ると、笑わずにはいられない “I can’t help laughing when I watch that video”. Build it from the ない-stem (笑わ + ずには), with する → せずには. It describes the speaker’s own urges. Compare ざるを得ない, which is about outside pressure (no choice), not an inner urge.',
      jaEasy: '「ずにはいられない」は「がまんしようと しても、どうしても してしまう」と いう いみです。「笑わずにはいられない」。「する」は「せずにはいられない」です。',
    },
    contrasts: [
      { pattern: '〜ざるを得ない', meaning: 'have no choice but to', note: 'Outside pressure, not an inner urge.' },
      { pattern: '〜てたまらない', meaning: 'unbearably (a feeling)', note: '笑いたくてたまらない = desperate to laugh; ずにはいられない = can’t stop yourself.' },
    ],
    examples: [
      { ja: 'あの動画は何回見ても、笑わずにはいられない。', en: 'No matter how many times I watch that video, I can’t help laughing.' },
      { ja: '困っている人を見ると、助けずにはいられない。', en: 'When I see someone in trouble, I can’t help stepping in.' },
      { ja: '彼の話はひどすぎて、一言言わずにはいられなかった。', en: 'What he said was so awful that I couldn’t keep quiet.' },
      { ja: 'このニュースを聞いたら、誰でも心配せずにはいられないだろう。', en: 'Anyone who heard this news couldn’t help worrying.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'あまりにも面白くて、＿＿。', promptEn: 'It was so funny I couldn’t help laughing.', options: ['笑わずにはいられなかった', '笑わざるを得なかった', '笑わないわけにはいかなかった'], answer: 0, why: 'An urge you couldn’t control → ずにはいられない.' },
      { type: 'mcq', prompt: '電車が止まったので、タクシーで帰ら＿＿。', promptEn: 'The trains stopped, so I had no choice but to take a taxi home.', options: ['ざるを得なかった', 'ずにはいられなかった'], answer: 0, contrast: true, why: 'Outside circumstances forced it → ざるを得ない. There’s no inner urge here.' },
      { type: 'fill', prompt: '甘いものを見ると、食べ＿＿いられない。', promptEn: 'When I see sweets, I can’t help eating them.', accept: ['ずには', 'ないでは', 'ずに'], why: '食べ + ずには + いられない.' },
      { type: 'fill', prompt: 'その話を聞いて、泣か＿＿。', promptEn: 'Hearing that story, I couldn’t help crying.', accept: ['ずにはいられなかった', 'ないではいられなかった', 'ずにいられなかった'], why: '泣く → 泣かない → 泣かずにはいられなかった.' },
      { type: 'transform', prompt: '彼の失礼な言葉に、どうしても文句を言ってしまった。', instruction: 'Say “I couldn’t help complaining” with 〜ずにはいられない.', accept: ['彼の失礼な言葉に、文句を言わずにはいられなかった。', '彼の失礼な言葉に、どうしても文句を言わずにはいられなかった。'], why: '言う → 言わずにはいられなかった.' },
    ],
    pretest: { en: 'I can’t help laughing whenever I watch that video.', accept: ['あの動画を見ると、笑わずにはいられない。', 'あの動画を見ると笑わずにはいられません。', 'その動画を見ると、笑わずにはいられない。', 'あの動画を見るたびに、笑わずにはいられない。'] },
    sayPrompts: [
      { ja: 'あなたが、どうしてもせずにはいられないことは何ですか。', en: 'What can’t you help doing?' },
      { ja: '最近、何かを言わずにはいられなかったことはありますか。', en: 'Recently, was there something you just had to say?' },
    ],
    detect: {
      uses: [/(?:ずに(?:は)?|ないでは)(?:いられ|おられ|おれ)/.source],
      mistakes: [
        { re: /しずには/.source, note: 'する → せずにはいられない (not しずには).', sample: '心配しずにはいられない。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.te-hajimete', lang: 'ja', order: 20090, level: 'N2', title: '〜てはじめて',
    meaning: 'only after… (did I) / not until…',
    formation: {
      rule: 'verb て-form + はじめて (also written 初めて) · noun + になってはじめて',
      examples: [{ from: '失う', to: '失ってはじめて' }, { from: '日本に来る', to: '日本に来てはじめて' }, { from: '親になる', to: '親になってはじめて' }],
    },
    explanation: {
      en: '〜てはじめて means “only after A did I realise / could I B”: 病気になってはじめて、健康のありがたさが分かった “only after I got ill did I appreciate my health”. The second half is usually a realisation or a new ability — 分かる, 気づく, 知る, できる. It’s a natural pattern for reflective diary entries about lessons you’ve learned. Plain 初めて on its own just means “for the first time”.',
      jaEasy: '「てはじめて」は「〜して、そのとき 初めて 分かった・できた」と いう いみです。「病気に なってはじめて、健康の 大切さが 分かった」。',
    },
    contrasts: [
      { pattern: '〜てから', meaning: 'after (simple order)', note: 'No sense of “only then”.' },
      { pattern: '初めて〜', meaning: 'for the first time', note: '初めて日本に行った = went to Japan for the first time.' },
    ],
    examples: [
      { ja: '病気になってはじめて、健康のありがたさが分かった。', en: 'Only after I got ill did I appreciate my health.' },
      { ja: '一人暮らしをしてはじめて、親の大変さに気づいた。', en: 'It wasn’t until I lived alone that I realised how hard my parents had it.' },
      { ja: '日本に来てはじめて、本当の日本料理を食べた。', en: 'It was only after coming to Japan that I tasted real Japanese food.' },
      { ja: '自分で教えてみてはじめて、先生の苦労が分かった。', en: 'Only when I tried teaching myself did I understand what teachers go through.' },
    ],
    checks: [
      { type: 'mcq', prompt: '親に＿＿はじめて、親の気持ちが分かった。', promptEn: 'Only after becoming a parent did I understand how my parents felt.', options: ['なって', 'なる', 'なった'], answer: 0, why: 'て-form + はじめて.' },
      { type: 'mcq', prompt: 'ご飯を食べて＿＿、歯を磨いた。', promptEn: 'After eating, I brushed my teeth.', options: ['から', 'はじめて'], answer: 0, contrast: true, why: 'A plain sequence → 〜てから. てはじめて is for “only then did I realise / could I”.' },
      { type: 'fill', prompt: '失って＿＿、その大切さに気づくものだ。', promptEn: 'It’s only after you lose something that you realise how precious it was.', accept: ['はじめて', '初めて'], why: '失って + はじめて + realisation.' },
      { type: 'fill', prompt: '実際に住んで＿＿、その町のよさが分かった。', promptEn: 'Only after actually living there did I see what’s good about the town.', accept: ['はじめて', '初めて'], why: 'て-form + はじめて + 分かった.' },
      { type: 'transform', prompt: '海外に住んだ。そのとき初めて、自分の国のよさが分かった。', instruction: 'Join with 〜てはじめて.', accept: ['海外に住んではじめて、自分の国のよさが分かった。', '海外に住んで初めて、自分の国のよさが分かった。'], why: '住んだ → 住んで + はじめて.' },
    ],
    pretest: { en: 'Only after I got ill did I appreciate my health.', accept: ['病気になってはじめて、健康のありがたさが分かった。', '病気になって初めて、健康の大切さが分かった。', '病気になってはじめて、健康の大切さに気づいた。', '病気になって初めて健康のありがたさが分かりました。'] },
    sayPrompts: [
      { ja: '何かをしてはじめて分かったことはありますか。', en: 'Is there something you only understood after doing it?' },
      { ja: '日本語を勉強してはじめて気づいた、自分の言葉のおもしろさは何ですか。', en: 'What did you only notice about your own language after studying Japanese?' },
    ],
    detect: {
      uses: [/(?:て|[んい]で)(?:はじめて|初めて)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.nai-koto-ni-wa', lang: 'ja', order: 20100, level: 'N2', title: '〜ないことには',
    meaning: 'unless… (you can’t…) / until … nothing can happen',
    formation: {
      rule: 'ない-form + ことには + a negative (分からない · 始まらない · 決められない) · noun / な-adj + でないことには',
      examples: [{ from: '食べてみない', to: '食べてみないことには' }, { from: '会わない', to: '会わないことには' }, { from: '本人', to: '本人でないことには' }],
    },
    explanation: {
      en: '〜ないことには says that unless A happens, B can’t happen — and the second half is always negative: 実際に会ってみないことには、どんな人か分からない “you can’t tell what someone’s like until you actually meet them”. It stresses that A is the essential first step. Typical endings: 分からない, 何も始まらない, 決められない. Everyday equivalents are 〜ないと and 〜なければ, which can also lead to a positive result.',
      jaEasy: '「〜ないことには」は「〜しなければ、〜できない」と いう いみです。後ろは いつも 否定です。「会ってみないことには、分からない」。',
    },
    contrasts: [
      { pattern: '〜なければ', meaning: 'if … not (general)', note: 'The result can be positive: 雨が降らなければ、試合をします.' },
      { pattern: '〜てからでないと', meaning: 'not until after…', note: 'Similar: 確認してからでないと返事できない.' },
    ],
    examples: [
      { ja: '実際に会ってみないことには、どんな人か分からない。', en: 'You can’t tell what someone’s like until you actually meet them.' },
      { ja: '先生に聞いてみないことには、何とも言えません。', en: 'I can’t say anything until I’ve asked the teacher.' },
      { ja: 'お金がないことには、留学はできない。', en: 'Without money, you can’t study abroad.' },
      { ja: 'まず始めないことには、何も変わらない。', en: 'Nothing will change unless you first get started.' },
    ],
    checks: [
      { type: 'mcq', prompt: '食べて＿＿、おいしいかどうか分からない。', promptEn: 'You can’t tell if it’s tasty until you try it.', options: ['みないことには', 'みることには', 'みたことには'], answer: 0, why: 'ない-form + ことには + negative.' },
      { type: 'mcq', prompt: '雨が＿＿、試合をします。', promptEn: 'Unless it rains, we’ll play the match.', options: ['降らなければ', '降らないことには'], answer: 0, contrast: true, why: 'The result is positive (we’ll play) → なければ. ないことには must be followed by a negative.' },
      { type: 'fill', prompt: '本人に聞いてみない＿＿、本当のことは分からない。', promptEn: 'Until we ask him directly, we won’t know the truth. (the stronger, formal “unless”)', accept: ['ことには'], alsoOk: ['と', 'かぎり', '限り'], why: '〜ないことには + 分からない.' },
      { type: 'fill', prompt: 'やってみない＿＿は、何も始まらない。', promptEn: 'Nothing starts until you give it a try.', accept: ['ことに'], why: '〜ないことには + 始まらない.' },
      { type: 'transform', prompt: 'まず実物を見なければ、買うかどうか決められない。', instruction: 'Rewrite with 〜ないことには.', accept: ['まず実物を見ないことには、買うかどうか決められない。', '実物を見ないことには、買うかどうか決められない。'], alsoOk: ['まず実物を見ないと、買うかどうか決められない。', '実物を見ないと、買うかどうか決められない。'], why: '見なければ → 見ないことには.' },
    ],
    pretest: { en: 'You can’t tell what someone’s like until you actually meet them.', accept: ['実際に会ってみないことには、どんな人か分からない。', '会ってみないことには、どんな人か分からない。', '実際に会わないことには、どんな人か分かりません。', '会ってみないことには、どんな人かわからない。'] },
    sayPrompts: [
      { ja: 'やってみないことには分からないと思うことは何ですか。', en: 'What’s something you can’t judge until you try it?' },
      { ja: '日本語が上手になるために、まず何をしないことには始まらないと思いますか。', en: 'To get better at Japanese, what’s the essential first step?' },
    ],
    detect: {
      uses: [/ないことには/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.kara-ni-wa', lang: 'ja', order: 20110, level: 'N2', title: '〜からには・〜以上（は）',
    meaning: 'now that… / since (it’s so)…, (I must / I will)…',
    formation: {
      rule: 'plain form + からには / 以上(は) · noun / な-adj + である + からには / 以上(は)',
      examples: [{ from: '約束した', to: '約束したからには' }, { from: '引き受けた', to: '引き受けた以上は' }, { from: 'プロ', to: 'プロである以上' }],
    },
    explanation: {
      en: 'からには and 以上(は) mean “now that A is the case, naturally B”, where B is a strong resolve, duty or expectation: やると決めたからには、最後まで頑張る “now that I’ve decided to do it, I’ll see it through”. 約束した以上、守らなければならない. They’re nearly interchangeable; 以上 sounds a bit more formal and logical. The second half is typically 〜なければならない, 〜つもりだ, 〜べきだ, 〜たい or a command.',
      jaEasy: '「からには」「以上（は）」は「〜したのだから、当然〜する」と いう いみです。後ろには 強い 決心や「〜なければならない」が 来ます。「やると 決めたからには、最後まで がんばる」。',
    },
    contrasts: [
      { pattern: '〜から', meaning: 'because (plain reason)', note: 'No sense of duty or resolve.' },
      { pattern: '〜ので', meaning: 'so (neutral reason)', note: '雨が降っているので、傘を持って行く.' },
    ],
    examples: [
      { ja: 'やると決めたからには、最後まで頑張ります。', en: 'Now that I’ve decided to do it, I’ll see it through to the end.' },
      { ja: '約束した以上、守らなければならない。', en: 'Since I promised, I have to keep my word.' },
      { ja: '日本に来たからには、日本語を話せるようになりたい。', en: 'Now that I’m in Japan, I want to be able to speak Japanese.' },
      { ja: 'プロである以上、言い訳はできない。', en: 'As a professional, you can’t make excuses.' },
    ],
    checks: [
      { type: 'mcq', prompt: '試合に出る＿＿、絶対に勝ちたい。', promptEn: 'Now that I’m playing in the match, I really want to win.', options: ['からには', 'くせに', 'わりに'], answer: 0, why: 'Now that A, strong resolve B → からには.' },
      { type: 'mcq', prompt: '雨が降った＿＿、試合は中止になった。', promptEn: 'The match was called off because it rained.', options: ['から', 'からには', '以上は'], answer: 0, contrast: true, why: 'A plain cause and its result → から. After からには / 以上, the second half must be a resolve, duty or judgement, not a past result.' },
      { type: 'fill', prompt: '引き受けた＿＿、責任を持ってやります。', promptEn: 'Since I’ve taken it on, I’ll take full responsibility for it.', accept: ['からには', '以上', '以上は'], alsoOk: ['から', 'ので'], why: 'Plain past + からには / 以上(は) + resolve.' },
      { type: 'fill', prompt: '留学する＿＿には、毎日日本語で話すつもりだ。', promptEn: 'Now that I’m going abroad to study, I intend to speak Japanese every day.', accept: ['から'], why: '〜からには + つもりだ.' },
      { type: 'transform', prompt: '約束しました。だから、必ず守ります。', instruction: 'Join with 〜以上(は) or 〜からには.', accept: ['約束した以上、必ず守ります。', '約束した以上は、必ず守ります。', '約束したからには、必ず守ります。'], alsoOk: ['約束したから、必ず守ります。'], why: 'Plain past + 以上 / からには.' },
    ],
    pretest: { en: 'Now that I’ve decided to do it, I’ll see it through.', accept: ['やると決めたからには、最後までやる。', 'やると決めたからには、最後まで頑張ります。', 'やると決めた以上、最後までやります。', 'やると決めた以上は、最後まで頑張る。'] },
    sayPrompts: [
      { ja: '日本語を勉強するからには、どんな目標がありますか。', en: 'Since you’re studying Japanese, what goals do you have?' },
      { ja: '始めたからには最後までやった経験を話してください。', en: 'Tell me about something you saw through because you’d started it.' },
    ],
    detect: {
      uses: [/からには/.source, /(?:[たうくぐすぬぶむる]|(?<![一二三四五六七八九十幾])つ|ない)以上(?:は|、|,)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.mono-no', lang: 'ja', order: 20120, level: 'N2', title: '〜ものの',
    meaning: 'although… / it’s true that…, but (the expected result didn’t follow)',
    formation: {
      rule: 'plain form + ものの · な-adj + な / である + ものの · fixed phrase: 〜とはいうものの',
      examples: [{ from: '買った', to: '買ったものの' }, { from: '分かっている', to: '分かっているものの' }, { from: '大変', to: '大変なものの' }],
    },
    explanation: {
      en: 'ものの means “A is true, but…” — what you’d expect from A doesn’t follow: ギターを買ったものの、ほとんど弾いていない “I bought a guitar, but I’ve hardly played it”. It admits A and then shows the gap, often with a touch of regret. It’s more written than けど and less emotional than のに. The second half states a fact; it can’t be a request, suggestion or invitation.',
      jaEasy: '「ものの」は「〜は 本当だけど、思ったように ならなかった」と いう いみです。「ギターを 買ったものの、ほとんど 弾いていない」。少し かたい 言い方です。',
    },
    contrasts: [
      { pattern: '〜けど', meaning: 'but (everyday)', note: 'Can be followed by an invitation: 雨だけど、出かけよう.' },
      { pattern: '〜のに', meaning: 'even though (with strong feeling)', note: 'More emotional: complaint or surprise.' },
    ],
    examples: [
      { ja: 'ギターを買ったものの、ほとんど弾いていない。', en: 'I bought a guitar, but I’ve hardly played it.' },
      { ja: '頭では分かっているものの、なかなかやめられない。', en: 'I know it in my head, but I just can’t stop.' },
      { ja: '日本語で話しかけてみたものの、緊張してうまく言えなかった。', en: 'I tried talking to them in Japanese, but I got nervous and couldn’t say it well.' },
      { ja: '新しい仕事は大変なものの、毎日勉強になる。', en: 'The new job is tough, but I learn something every day.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ジムに入会した＿＿、一度も行っていない。', promptEn: 'I joined the gym, but I haven’t been once.', options: ['ものの', 'ものだ', 'ものなら'], answer: 0, why: 'A is true, but the expected result didn’t follow → ものの.' },
      { type: 'mcq', prompt: '雨が降っている＿＿、出かけよう。', promptEn: 'It’s raining, but let’s go out anyway.', options: ['けど', 'ものの'], answer: 0, contrast: true, why: 'An invitation follows → けど. ものの can’t lead into a suggestion.' },
      { type: 'fill', prompt: '早起きしようと思った＿＿、また寝坊してしまった。', promptEn: 'I meant to get up early, but I overslept again. (the slightly formal “although”)', accept: ['ものの'], alsoOk: ['のに', 'けど', 'けれど', 'が'], why: 'Plain past + ものの + what actually happened.' },
      { type: 'fill', prompt: 'レストランを予約した＿＿の、行けなくなった。', promptEn: 'I booked the restaurant, but then I couldn’t go.', accept: ['もの'], why: '予約したものの.' },
      { type: 'transform', prompt: '日本語の本を買った。でも、まだ読んでいない。', instruction: 'Join with 〜ものの.', accept: ['日本語の本を買ったものの、まだ読んでいない。', '日本語の本を買ったものの、まだ読んでいません。'], alsoOk: ['日本語の本を買ったけど、まだ読んでいない。', '日本語の本を買ったのに、まだ読んでいない。', '日本語の本を買ったが、まだ読んでいない。'], why: '買った + ものの.' },
    ],
    pretest: { en: 'I bought a guitar, but I’ve hardly played it.', accept: ['ギターを買ったものの、ほとんど弾いていない。', 'ギターを買ったものの、あまり弾いていない。', 'ギターを買ったものの、ほとんど弾いていません。', 'ギターを買ったものの、全然弾いていない。'] },
    sayPrompts: [
      { ja: '始めたものの、続かなかったことはありますか。', en: 'Is there something you started but didn’t keep up?' },
      { ja: '頭では分かっているものの、できないことは何ですか。', en: 'What’s something you know you should do, but can’t?' },
    ],
    detect: {
      uses: [/(?:[たうくぐすつぬぶむるい]|な|である)ものの(?!見方|考え|数|中|一つ|ひとつ|方|ほう|よう|せい|ため)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-mo-kakawarazu', lang: 'ja', order: 20130, level: 'N2', title: '〜にもかかわらず',
    meaning: 'despite… / in spite of…',
    formation: {
      rule: 'plain form + にもかかわらず · noun + にもかかわらず · な-adj / noun + である + にもかかわらず',
      examples: [{ from: '雨', to: '雨にもかかわらず' }, { from: '注意した', to: '注意したにもかかわらず' }, { from: '平日', to: '平日にもかかわらず' }],
    },
    explanation: {
      en: 'にもかかわらず means “despite A, B” — a formal, written-style “even though”: 雨にもかかわらず、たくさんの人が来た “despite the rain, lots of people came”. You’ll meet it in news, speeches, emails and essays. It states facts objectively; のに says the same with more personal feeling. A polite fixed use: お忙しいにもかかわらず、ありがとうございました. Without も, 〜に関わらず means “regardless of”.',
      jaEasy: '「にもかかわらず」は「〜のに」の かたい 言い方です。ニュースや スピーチ、メールで よく 使います。「雨にもかかわらず、たくさんの 人が 来た」。',
    },
    contrasts: [
      { pattern: '〜に関わらず', meaning: 'regardless of (no も)', note: '年齢に関わらず = regardless of age — a different meaning.' },
      { pattern: '〜のに', meaning: 'even though (everyday, emotional)', note: 'Same idea in conversation, with more personal feeling.' },
    ],
    examples: [
      { ja: '雨にもかかわらず、たくさんの人が集まった。', en: 'Despite the rain, a lot of people gathered.' },
      { ja: '何度も注意したにもかかわらず、彼はまた遅刻した。', en: 'Despite being warned many times, he was late again.' },
      { ja: 'お忙しいにもかかわらず、来てくださってありがとうございます。', en: 'Thank you for coming despite being so busy.' },
      { ja: '平日にもかかわらず、店は混んでいた。', en: 'Even though it was a weekday, the shop was crowded.' },
    ],
    checks: [
      { type: 'mcq', prompt: '大雪＿＿、電車は時間通りに来た。', promptEn: 'Despite the heavy snow, the train came on time.', options: ['にもかかわらず', 'に関わらず', 'によって'], answer: 0, why: '“Despite” → にもかかわらず. に関わらず means “regardless of”.' },
      { type: 'mcq', prompt: '年齢＿＿、誰でも参加できます。', promptEn: 'Anyone can take part, regardless of age.', options: ['に関わらず', 'にもかかわらず'], answer: 0, contrast: true, why: '“Regardless of” → に関わらず (no も).' },
      { type: 'fill', prompt: '十分に準備した＿＿、うまくいかなかった。', promptEn: 'Despite thorough preparation, it didn’t go well. (formal)', accept: ['にもかかわらず', 'にも関わらず'], alsoOk: ['のに', 'ものの', 'けど', 'が'], why: 'Plain past + にもかかわらず.' },
      { type: 'fill', prompt: 'お忙しい＿＿かかわらず、ありがとうございました。', promptEn: 'Thank you, despite how busy you are.', accept: ['にも'], why: 'お忙しいにもかかわらず — a set phrase of thanks.' },
      { type: 'transform', prompt: '彼は熱があった。それなのに、仕事に来た。', instruction: 'Join formally with 〜にもかかわらず.', accept: ['彼は熱があったにもかかわらず、仕事に来た。', '熱があったにもかかわらず、彼は仕事に来た。', '彼は熱があったにもかかわらず、仕事に来ました。'], alsoOk: ['彼は熱があったのに、仕事に来た。', '熱があったのに、彼は仕事に来た。'], why: 'Plain past + にもかかわらず.' },
    ],
    pretest: { en: 'Despite the rain, a lot of people came.', accept: ['雨にもかかわらず、たくさんの人が来た。', '雨にもかかわらず、多くの人が来ました。', '雨にもかかわらず、たくさんの人が集まった。', '雨にも関わらず、たくさんの人が来ました。'] },
    sayPrompts: [
      { ja: '大変だったにもかかわらず、頑張ったことを話してください。', en: 'Talk about something you kept at despite it being hard.' },
      { ja: 'お世話になった人に、「お忙しいにもかかわらず」を使ってお礼を言ってください。', en: 'Thank someone who helped you, using お忙しいにもかかわらず.' },
    ],
    detect: {
      uses: [/にも(?:かかわ|関わ|拘)らず/.source],
      mistakes: [
        { re: /な(?:にも)(?:かかわ|関わ)らず/.source, note: 'A な-adjective or noun joins with である (or directly): 静かであるにもかかわらず, 雨にもかかわらず — not なにもかかわらず.', sample: '静かなにもかかわらず、眠れなかった。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.wa-mochiron', lang: 'ja', order: 20140, level: 'N2', title: '〜はもちろん',
    meaning: 'not to mention… / … of course, and … too',
    formation: {
      rule: 'noun (+ particle) + はもちろん(のこと)、〜も · formal: 〜はもとより',
      examples: [{ from: '日本語', to: '日本語はもちろん、英語も' }, { from: '平日', to: '平日はもちろん、週末も' }, { from: '日本で', to: '日本ではもちろん' }],
    },
    explanation: {
      en: 'AはもちろんBも means “A, obviously, and B as well” — A is the expected case and B is the extra: この店は味はもちろん、雰囲気もいい “the food’s great, of course, and so is the atmosphere”. B is usually marked with も. It’s great for recommending things or describing what you can do. はもとより is the formal version. Plain もちろん on its own just means “of course”.',
      jaEasy: '「〜はもちろん、〜も」は「前の ことは 当然で、後の ことも」と いう いみです。「この 店は 味はもちろん、雰囲気も いい」。',
    },
    contrasts: [
      { pattern: 'もちろん', meaning: 'of course (on its own)', note: '「行く？」「もちろん！」' },
      { pattern: '〜どころか', meaning: 'far from / let alone', note: 'The reality is the opposite or more extreme.' },
    ],
    examples: [
      { ja: 'この店は、味はもちろん、雰囲気もいい。', en: 'This place has great food, of course, and a nice atmosphere too.' },
      { ja: '彼女は英語はもちろん、中国語も話せる。', en: 'She speaks English, of course, and Chinese as well.' },
      { ja: 'このお祭りは、子どもはもちろん、大人も楽しめる。', en: 'This festival is fun for kids, of course, and adults too.' },
      { ja: '平日はもちろん、週末も働いている。', en: 'I work weekdays, obviously, and weekends as well.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'この映画は、日本＿＿、海外でも人気がある。', promptEn: 'This film is popular in Japan, of course, and overseas too.', options: ['ではもちろん', 'に対して', 'というより'], answer: 0, why: 'The obvious case first, then the extra (でも) → 〜ではもちろん.' },
      { type: 'mcq', prompt: '「一緒に行く？」「＿＿！」', promptEn: '“Are you coming with us?” “Of course!”', options: ['もちろん', 'はもちろん'], answer: 0, contrast: true, why: 'A standalone “of course” → もちろん. はもちろん needs a noun before it.' },
      { type: 'fill', prompt: 'この町、レストラン＿＿もちろん、カフェもたくさんあるよ。', promptEn: 'This town has lots of restaurants, of course, and cafés too.', accept: ['は'], why: 'Noun + はもちろん、〜も.' },
      { type: 'fill', prompt: '休みの日は、掃除＿＿、洗濯もする。', promptEn: 'On my days off I clean, obviously, and do the laundry too.', accept: ['はもちろん', 'はもちろんのこと', 'はもとより'], alsoOk: ['だけでなく', 'だけじゃなく', 'だけじゃなくて', 'に限らず', 'ばかりでなく'], why: 'A + はもちろん + B + も.' },
      { type: 'transform', prompt: '彼は歌が上手だ。ダンスも上手だ。', instruction: 'Join with 〜はもちろん: “He’s a great singer, of course, and a great dancer too.”', accept: ['彼は歌はもちろん、ダンスも上手だ。', '彼は歌はもちろん、ダンスも上手です。'], why: 'A はもちろん、B も.' },
    ],
    pretest: { en: 'This place has great food, of course, and a nice atmosphere too.', accept: ['この店は、味はもちろん、雰囲気もいい。', 'この店は味はもちろん、雰囲気もいいです。', 'このお店は味はもちろん、雰囲気もいい。', 'この店は料理はもちろん、雰囲気もいい。'] },
    sayPrompts: [
      { ja: 'おすすめのお店や場所を、「〜はもちろん、〜も」を使って紹介してください。', en: 'Recommend a shop or place using “…, of course, and … too”.' },
      { ja: 'あなたが話せる言葉や、できることを「〜はもちろん」を使って話してください。', en: 'Talk about languages or skills you have using はもちろん.' },
    ],
    detect: {
      uses: [/はもちろん/.source, /はもとより/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-kagitte', lang: 'ja', order: 20150, level: 'N2', title: '〜に限って',
    meaning: 'exactly when… (of all times) · not him / her (of all people)',
    formation: {
      rule: 'noun + に限って · 〜ときに限って / 〜日に限って · 〜に限って〜ない (はずがない) = X, of all people, would never…',
      examples: [{ from: '急いでいるとき', to: '急いでいるときに限って' }, { from: '今日', to: '今日に限って' }, { from: 'うちの子', to: 'うちの子に限って' }],
    },
    explanation: {
      en: 'に限って has two uses. (1) Murphy’s law — something annoying happens exactly at the worst moment: 急いでいるときに限って、電車が遅れる “the train is late precisely when I’m in a hurry”, 今日に限って傘を忘れた “today of all days I forgot my umbrella”. (2) Trust in one person: うちの子に限って、そんなことはしない “not my child — he’d never do that”. For plain “only”, use だけ.',
      jaEasy: '「に限って」は ①「ちょうど その ときだけ、悪い ことが 起きる」（急いでいる ときに限って、電車が 遅れる）、②「その 人だけは 絶対に〜ない」（うちの 子に限って）と いう いみです。',
    },
    contrasts: [
      { pattern: '〜だけ', meaning: 'only (neutral)', note: 'セールは今日だけ = the sale is today only.' },
      { pattern: '〜に限らず', meaning: 'not only… (it’s wider)', note: 'The opposite direction: widening, not narrowing.' },
    ],
    examples: [
      { ja: '急いでいるときに限って、電車が遅れる。', en: 'The train is always late exactly when I’m in a hurry.' },
      { ja: '傘を持っていない日に限って、雨が降る。', en: 'It always rains on the one day I don’t have an umbrella.' },
      { ja: '今日に限って、財布を家に忘れてしまった。', en: 'Today of all days, I left my wallet at home.' },
      { ja: 'あの真面目な彼に限って、うそをつくはずがない。', en: 'Not him — someone that honest would never lie.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'テストの前の日＿＿、熱が出る。', promptEn: 'I always get a fever the day before a test, of all days.', options: ['に限って', 'に限らず', 'に対して'], answer: 0, why: 'Bad luck at exactly the worst time → に限って.' },
      { type: 'mcq', prompt: 'このセールは、今日＿＿です。', promptEn: 'This sale is today only.', options: ['だけ', 'に限って', 'に限らず'], answer: 0, contrast: true, why: 'A plain limit → だけ. に限って is for “of all times / of all people”.' },
      { type: 'fill', prompt: '大事な日＿＿、寝坊してしまう。', promptEn: 'I always oversleep on important days, of all days.', accept: ['に限って'], alsoOk: ['に', 'には'], why: 'Noun + に限って + bad luck.' },
      { type: 'fill', prompt: '時間がないとき＿＿、道が混んでいる。', promptEn: 'The roads are always jammed precisely when I’m short of time.', accept: ['に限って'], alsoOk: ['に', 'は', 'には'], why: '〜ときに限って.' },
      { type: 'transform', prompt: '今日は傘を持っていない。そんな日に、雨が降ってきた。', instruction: 'Complain with 〜に限って: “It started raining on the very day I didn’t have an umbrella.”', accept: ['傘を持っていない日に限って、雨が降ってきた。', '傘を持っていないときに限って、雨が降ってきた。'], why: '〜日に限って / 〜ときに限って + annoying event.' },
    ],
    pretest: { en: 'The train is always late exactly when I’m in a hurry.', accept: ['急いでいるときに限って、電車が遅れる。', '急いでいる時に限って電車が遅れる。', '急いでいるときに限って、電車が遅れます。', '急いでるときに限って電車が遅れる。'] },
    sayPrompts: [
      { ja: '「〜ときに限って」悪いことが起きた経験を話してください。', en: 'Talk about a time something went wrong at exactly the worst moment.' },
      { ja: '「あの人に限って、〜はずがない」と思える人はいますか。', en: 'Is there someone you trust so much you’d say “not them — they’d never…”?' },
    ],
    detect: {
      uses: [/に(?:限|かぎ)って/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.ni-kagirazu', lang: 'ja', order: 20160, level: 'N2', title: '〜に限らず',
    meaning: 'not only… / not just… (it applies more widely)',
    formation: {
      rule: 'noun + に限らず(、〜も)',
      examples: [{ from: '若者', to: '若者に限らず' }, { from: '日本', to: '日本に限らず' }, { from: '週末', to: '週末に限らず' }],
    },
    explanation: {
      en: 'に限らず says something isn’t limited to A — it applies more widely: このアプリは若者に限らず、お年寄りにも人気だ “this app is popular not just with young people but with older people too”. The second half often has も, or a wide word like みんな or どこでも. It’s a little formal; in conversation 〜だけじゃなくて is more common.',
      jaEasy: '「に限らず」は「〜だけでなく、ほかも」と いう いみです。「若者に限らず、お年寄りにも 人気だ」。',
    },
    contrasts: [
      { pattern: '〜に限って', meaning: 'exactly when / of all…', note: 'Narrows down to one case — the opposite direction.' },
      { pattern: '〜はもちろん', meaning: 'of course A, and B too', note: 'Stresses that A is the obvious case.' },
    ],
    examples: [
      { ja: 'このアプリは、若者に限らず、お年寄りにも人気がある。', en: 'This app is popular not just with young people but with older people too.' },
      { ja: '日本に限らず、多くの国で少子化が問題になっている。', en: 'Not just in Japan — in many countries the falling birth rate is a problem.' },
      { ja: '週末に限らず、平日もこの店は混んでいる。', en: 'This shop is crowded on weekdays too, not just at weekends.' },
      { ja: '甘いものに限らず、辛いものも好きだ。', en: 'I like spicy food too, not just sweet things.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'この問題は、東京＿＿、どこの町にもある。', promptEn: 'This problem isn’t limited to Tokyo — every town has it.', options: ['に限らず', 'に限って', 'にとって'], answer: 0, why: 'Not limited to A → に限らず.' },
      { type: 'mcq', prompt: '遅刻しそうなとき＿＿、バスが来ない。', promptEn: 'The bus never comes exactly when I’m about to be late.', options: ['に限って', 'に限らず'], answer: 0, contrast: true, why: 'Bad luck at exactly the worst time → に限って.' },
      { type: 'fill', prompt: 'サッカー＿＿、スポーツなら何でも好きです。', promptEn: 'I like any sport, not just football. (slightly formal)', accept: ['に限らず', 'にかぎらず'], alsoOk: ['だけでなく', 'だけじゃなく', 'だけじゃなくて', 'はもちろん', 'ばかりでなく'], why: 'Noun + に限らず + something wider.' },
      { type: 'fill', prompt: 'この店は、週末に＿＿、いつも混んでいる。', promptEn: 'This shop is always busy, not just at weekends.', accept: ['限らず', 'かぎらず'], why: '週末に限らず = not only at weekends.' },
      { type: 'transform', prompt: 'この歌は、子どもだけでなく、大人にも人気だ。', instruction: 'Rewrite with 〜に限らず.', accept: ['この歌は、子どもに限らず、大人にも人気だ。', 'この歌は子どもに限らず、大人にも人気があります。'], why: '〜だけでなく → 〜に限らず.' },
    ],
    pretest: { en: 'This app is popular not just with young people but with older people too.', accept: ['このアプリは若者に限らず、お年寄りにも人気がある。', 'このアプリは若い人に限らず、お年寄りにも人気です。', 'このアプリは、若者に限らず高齢者にも人気だ。', 'このアプリは若者に限らず、年配の人にも人気がある。'] },
    sayPrompts: [
      { ja: '日本に限らず、あなたが行ってみたい国はどこですか。', en: 'Not just Japan — which other countries would you like to visit?' },
      { ja: '若い人に限らず、みんなが好きなものは何だと思いますか。', en: 'What do you think everyone likes, not just young people?' },
    ],
    detect: {
      uses: [/に(?:限|かぎ)らず/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.wo-tooshite', lang: 'ja', order: 20170, level: 'N2', title: '〜を通して・〜を通じて',
    meaning: 'through… (a means, person or experience) · throughout (a period)',
    formation: {
      rule: 'noun + を通して / を通じて · period + を通して = throughout (一年を通して)',
      examples: [{ from: 'アルバイト', to: 'アルバイトを通して' }, { from: '友だち', to: '友だちを通じて' }, { from: '一年', to: '一年を通して' }],
    },
    explanation: {
      en: 'を通して / を通じて mean “through” in two senses. (1) A means, go-between or experience: アルバイトを通して敬語を学んだ “I learned keigo through my part-time job”, 友だちを通じて知り合った “we met through a friend”. (2) With a period, “all through”: ここは一年を通して暖かい “it’s warm here all year round”. The two are interchangeable in most cases; を通じて feels a little more formal.',
      jaEasy: '「を通して」「を通じて」は ①「〜で、〜を 使って」（アルバイトを通して 敬語を 学んだ）、②「その 間 ずっと」（一年を通して 暖かい）と いう いみです。',
    },
    contrasts: [
      { pattern: '〜によって', meaning: 'depending on / by (a cause or creator)', note: '人によって違う — not “through”.' },
      { pattern: '〜で', meaning: 'by / with (a simple tool)', note: '電話で話す — a tool; を通して stresses the experience or go-between.' },
    ],
    examples: [
      { ja: 'アルバイトを通して、敬語の使い方を学んだ。', en: 'I learned how to use keigo through my part-time job.' },
      { ja: '彼女とは、共通の友だちを通じて知り合った。', en: 'I met her through a mutual friend.' },
      { ja: '沖縄は一年を通して暖かい。', en: 'Okinawa is warm all year round.' },
      { ja: '留学を通して、自分の国のことをもっと知るようになった。', en: 'Through studying abroad, I came to know more about my own country.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ボランティア活動＿＿、たくさんの人と出会った。', promptEn: 'I met lots of people through volunteering.', options: ['を通して', 'について', 'のために'], answer: 0, why: 'An experience through which something happened → を通して.' },
      { type: 'mcq', prompt: '値段は季節＿＿違う。', promptEn: 'The price varies depending on the season.', options: ['によって', 'を通して'], answer: 0, contrast: true, why: '“Depending on” → によって.' },
      { type: 'fill', prompt: 'この島は、一年＿＿観光客が多い。', promptEn: 'This island has lots of tourists all year round. (formal “throughout”)', accept: ['を通して', 'を通じて'], why: 'Period + を通して = throughout.' },
      { type: 'fill', prompt: '先生を＿＿、今の会社を紹介してもらった。', promptEn: 'I was introduced to my current company through my teacher.', accept: ['通して', '通じて'], why: 'A go-between + を通して / を通じて.' },
      { type: 'transform', prompt: 'ネットで、いろいろな国の友だちができた。', instruction: 'Rewrite with 〜を通して: “Through the internet, I made friends from many countries.”', accept: ['ネットを通して、いろいろな国の友だちができた。', 'ネットを通じて、いろいろな国の友だちができた。', 'インターネットを通して、いろいろな国の友だちができた。'], why: 'Means / channel + を通して.' },
    ],
    pretest: { en: 'I learned keigo through my part-time job.', accept: ['アルバイトを通して、敬語を学んだ。', 'バイトを通して敬語を学びました。', 'アルバイトを通じて、敬語を覚えた。', 'アルバイトを通して敬語を勉強した。'] },
    sayPrompts: [
      { ja: '何を通して、日本語や日本の文化を学びましたか。', en: 'Through what have you learned Japanese or about Japanese culture?' },
      { ja: '一年を通して、あなたの町の天気はどうですか。', en: 'What’s the weather like in your town throughout the year?' },
    ],
    detect: {
      uses: [/を(?:通|とお)(?:して|じて)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.shidai', lang: 'ja', order: 20180, level: 'N2', title: '〜次第',
    meaning: 'as soon as… (I’ll) · depending on… / up to…',
    formation: {
      rule: 'verb stem + 次第 = as soon as (formal) · noun + 次第だ / 次第で = depends on',
      examples: [{ from: '分かる', to: '分かり次第' }, { from: '着く', to: '着き次第' }, { from: '天気', to: '天気次第' }, { from: 'あなた', to: 'あなた次第だ' }],
    },
    explanation: {
      en: '次第 has two common uses. (1) Verb stem + 次第 means “as soon as A, (I’ll) B” — polite and businesslike: 詳細が分かり次第、ご連絡します “I’ll contact you as soon as I know the details”. The second half is a planned action or request, never a past event. (2) Noun + 次第 means “depends on / is up to”: 行くかどうかは天気次第だ, あなた次第 “it’s up to you”. (次第に on its own means “gradually”.)',
      jaEasy: '「次第」には いみが 二つ あります。①「ます形＋次第」＝〜したら すぐ（分かり次第 連絡します）、②「名詞＋次第」＝〜で 決まる（天気次第）。',
    },
    contrasts: [
      { pattern: '〜たらすぐ', meaning: 'as soon as (everyday)', note: 'Can describe the past: 帰ったらすぐ寝た.' },
      { pattern: '〜によって', meaning: 'depending on (varies)', note: '人によって違う — varies; 次第 = is decided by.' },
    ],
    examples: [
      { ja: '詳しいことが分かり次第、ご連絡いたします。', en: 'I’ll contact you as soon as I know the details.' },
      { ja: '駅に着き次第、お電話ください。', en: 'Please call as soon as you arrive at the station.' },
      { ja: '行くかどうかは、天気次第です。', en: 'Whether we go depends on the weather.' },
      { ja: '合格できるかどうかは、これからの努力次第だ。', en: 'Whether you pass depends on how hard you work from now on.' },
    ],
    checks: [
      { type: 'mcq', prompt: '準備ができ＿＿、出発します。', promptEn: 'We’ll set off as soon as we’re ready.', options: ['次第', 'たびに', 'うちに'], answer: 0, why: 'Verb stem + 次第 = as soon as.' },
      { type: 'mcq', prompt: '昨日は家に＿＿、すぐ寝てしまった。', promptEn: 'Yesterday I went to bed as soon as I got home.', options: ['帰ったら', '帰り次第'], answer: 0, contrast: true, why: 'A past event → 〜たら(すぐ). 次第 is only for planned actions.' },
      { type: 'fill', prompt: '商品が届き＿＿、すぐにお送りします。', promptEn: 'We’ll send it out as soon as the item arrives.', accept: ['次第', 'しだい'], why: '届く → 届き + 次第.' },
      { type: 'fill', prompt: '成功するかどうかは、あなた＿＿だ。', promptEn: 'Whether it succeeds is up to you.', accept: ['次第', 'しだい'], why: 'Noun + 次第だ = depends on.' },
      { type: 'transform', prompt: '結果が分かったら、すぐにお知らせします。', instruction: 'Make it businesslike with 〜次第.', accept: ['結果が分かり次第、お知らせします。', '結果が分かり次第、すぐにお知らせします。', '結果が分かり次第、お知らせいたします。'], why: '分かったらすぐ → 分かり次第.' },
    ],
    pretest: { en: 'I’ll contact you as soon as I know the details.', accept: ['詳しいことが分かり次第、連絡します。', '詳細が分かり次第、ご連絡します。', '詳しいことが分かり次第、ご連絡いたします。', '詳細が分かり次第連絡します。'] },
    sayPrompts: [
      { ja: 'アルバイト先の人に、「〜次第、連絡します」と伝えてください。', en: 'Tell someone at work you’ll get back to them as soon as something happens (〜次第).' },
      { ja: '週末の予定は、何次第ですか。', en: 'What do your weekend plans depend on?' },
    ],
    detect: {
      uses: [/(?:次第|しだい)(?!に)/.source],
      mistakes: [
        { re: /[うくすつぬむる]次第/.source, note: 'Use the ます-stem: 着き次第, 分かり次第.', sample: '駅に着く次第、電話します。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.tsutsu-aru', lang: 'ja', order: 20190, level: 'N2', title: '〜つつある',
    meaning: 'be in the process of… / gradually …ing',
    formation: {
      rule: 'verb stem + つつある · used with verbs of change (増える, 減る, 変わる, 進む, 回復する)',
      examples: [{ from: '変わる', to: '変わりつつある' }, { from: '増える', to: '増えつつある' }, { from: '回復する', to: '回復しつつある' }],
    },
    explanation: {
      en: 'つつある describes a change that is under way, step by step: 町は少しずつ変わりつつある “the town is gradually changing”. It goes with verbs of change — 増える, 減る, 変わる, 進む, 回復する, 消える — and sounds a little formal, like the news or an essay. 〜ている can mean an ongoing action or a resulting state; つつある makes clear the change is still in progress.',
      jaEasy: '「つつある」は「少しずつ 〜に なっている 途中だ」と いう いみです。「町は 少しずつ 変わりつつある」。変化を あらわす 動詞と 使います。',
    },
    contrasts: [
      { pattern: '〜ようになる', meaning: 'come to (a finished change)', note: '漢字が書けるようになった — the change is complete.' },
      { pattern: '〜ている', meaning: 'is doing / has done', note: '増えている — less focused on the process.' },
    ],
    examples: [
      { ja: 'この町は、少しずつ変わりつつある。', en: 'This town is gradually changing.' },
      { ja: '日本に住む外国人は、年々増えつつある。', en: 'The number of foreigners living in Japan is growing year by year.' },
      { ja: '手術のあと、祖父の体は回復しつつある。', en: 'Since the operation, my grandfather has been steadily recovering.' },
      { ja: '昔ながらの商店街が、消えつつある。', en: 'Old-fashioned shopping streets are disappearing.' },
    ],
    checks: [
      { type: 'mcq', prompt: '最近、日本語の聞き取りが上達し＿＿。', promptEn: 'My Japanese listening has been steadily improving lately.', options: ['つつある', 'つつも', 'かけた'], answer: 0, why: 'A change in progress → stem + つつある.' },
      { type: 'mcq', prompt: '毎日練習して、ついに漢字が書ける＿＿。', promptEn: 'I practised every day, and at last I can write kanji.', options: ['ようになった', 'つつある'], answer: 0, contrast: true, why: 'A completed change in ability → 〜ようになった. つつある can’t follow a potential form.' },
      { type: 'fill', prompt: '地球の気温は、少しずつ上がり＿＿。', promptEn: 'Global temperatures are gradually rising.', accept: ['つつある', 'つつあります'], why: '上がる → 上がり + つつある.' },
      { type: 'fill', prompt: '台風は北へ進み＿＿ある。', promptEn: 'The typhoon is moving north.', accept: ['つつ'], why: '進む → 進みつつある.' },
      { type: 'transform', prompt: '環境に対する意識が、少しずつ変わっている。', instruction: 'Stress the ongoing change with 〜つつある.', accept: ['環境に対する意識が、少しずつ変わりつつある。', '環境に対する意識は、少しずつ変わりつつある。'], why: '変わっている → 変わりつつある.' },
    ],
    pretest: { en: 'This town is gradually changing.', accept: ['この町は少しずつ変わりつつある。', 'この町は、少しずつ変わりつつあります。', 'この町はだんだん変わりつつある。', 'この町は徐々に変わりつつある。'] },
    sayPrompts: [
      { ja: 'あなたの町や国で、変わりつつあることは何ですか。', en: 'What’s gradually changing in your town or country?' },
      { ja: 'あなたの日本語は、どんなところがよくなりつつありますか。', en: 'In what ways is your Japanese gradually improving?' },
    ],
    detect: {
      uses: [/つつ(?:ある|あり|あっ)/.source],
      mistakes: [
        { re: /[うくすつぬむる]つつあ/.source, note: 'Use the ます-stem: 変わりつつある, not 変わるつつある.', sample: '町は変わるつつある。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.kanenai', lang: 'ja', order: 20200, level: 'N2', title: '〜かねない',
    meaning: 'could well… / there’s a real risk that… (something bad)',
    formation: {
      rule: 'verb stem + かねない (なりかねない, 起こしかねない) · polite: 〜かねません',
      examples: [{ from: 'なる', to: 'なりかねない' }, { from: '起こす', to: '起こしかねない' }, { from: '招く', to: '招きかねない' }],
    },
    explanation: {
      en: '〜かねない warns that something bad could easily happen: そんな運転をしたら、事故を起こしかねない “drive like that and you could well cause an accident”. It’s only for undesirable results, and it sounds more serious than かもしれない. Watch out: although it ends in ない, the meaning is “could happen”. Don’t confuse it with 〜かねる (“I’m afraid I can’t”), a polite refusal.',
      jaEasy: '「かねない」は「悪い ことが 起きる かもしれない」と いう いみです。悪い ことにだけ 使います。「事故を 起こしかねない」。',
    },
    contrasts: [
      { pattern: '〜かもしれない', meaning: 'might (good or bad)', note: 'Neutral; any possibility, including good ones.' },
      { pattern: '〜かねる', meaning: 'I’m afraid I can’t (polite refusal)', note: 'お答えしかねます = I’m afraid I can’t answer.' },
    ],
    examples: [
      { ja: 'そんなスピードで運転したら、事故を起こしかねない。', en: 'Driving at that speed, you could easily cause an accident.' },
      { ja: '寝不足が続くと、病気になりかねない。', en: 'If you keep not sleeping enough, you could get ill.' },
      { ja: 'その一言は、誤解を招きかねない。', en: 'That remark could easily cause a misunderstanding.' },
      { ja: 'あの人なら、約束を忘れかねない。', en: 'Knowing him, he could well forget the promise.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'このまま無理をすると、体を＿＿。', promptEn: 'If you keep pushing yourself like this, you could ruin your health.', options: ['壊しかねない', '壊しかねる', '壊せない'], answer: 0, why: 'A real risk of something bad → stem + かねない.' },
      { type: 'mcq', prompt: '来年は、宝くじが＿＿。', promptEn: 'I might win the lottery next year.', options: ['当たるかもしれない', '当たりかねない'], answer: 0, contrast: true, why: 'A good possibility → かもしれない. かねない is only for bad outcomes.' },
      { type: 'fill', prompt: 'その言い方は、相手を怒らせ＿＿。', promptEn: 'Putting it that way could make the other person angry.', accept: ['かねない', 'かねません'], alsoOk: ['るかもしれない', 'るかもしれません', 'るおそれがある', 'る恐れがある'], why: '怒らせる → 怒らせ + かねない.' },
      { type: 'fill', prompt: 'スマホを見ながら歩くと、事故になり＿＿ない。', promptEn: 'Walking while looking at your phone could lead to an accident.', accept: ['かね'], why: 'なる → なりかねない.' },
      { type: 'transform', prompt: '油断すると、負けるかもしれない。', instruction: 'Stress the risk of a bad outcome with 〜かねない.', accept: ['油断すると、負けかねない。', '油断したら、負けかねない。'], alsoOk: ['油断すると、負けるおそれがある。'], why: '負ける → 負け + かねない.' },
    ],
    pretest: { en: 'If you keep not sleeping enough, you could get ill.', accept: ['寝不足が続くと、病気になりかねない。', '寝不足が続いたら、病気になりかねない。', '睡眠不足が続くと病気になりかねません。', '寝不足が続くと体を壊しかねない。'] },
    sayPrompts: [
      { ja: '気をつけないと、どんな悪いことが起きかねませんか。', en: 'If you’re not careful, what bad thing could happen? (〜かねない)' },
      { ja: '友だちに、危ない習慣について「〜かねないよ」と注意してください。', en: 'Warn a friend about a risky habit using 〜かねない.' },
    ],
    detect: {
      uses: [/(?<!お)かね(?:ない|ません|なかっ|なく)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.uru', lang: 'ja', order: 20210, level: 'N2', title: '〜得る（うる・える）',
    meaning: 'can (possibly) happen / be possible',
    formation: {
      rule: 'verb stem + 得る (dictionary form read うる or える) · negative 得ない (えない) · あり得る / あり得ない',
      examples: [{ from: '起こる', to: '起こり得る' }, { from: 'ある', to: 'あり得ない' }, { from: '考える', to: '考え得る' }],
    },
    explanation: {
      en: 'Verb stem + 得る says something is possible — a logical possibility, not a personal ability: 地震はいつでも起こり得る “an earthquake could happen at any time”. The dictionary form is read うる or える; other forms use え. あり得ない (ありえない, “impossible / no way!”) is very common in speech. For what a person can do, use the potential form (泳げる), not 得る.',
      jaEasy: '「ます形＋得る」は「〜する かのうせいが ある」と いう いみです。「地震は いつでも 起こり得る」。「ありえない」は「ぜったいに ない」と いう いみで、会話で よく 使います。人の 能力には 使いません。',
    },
    contrasts: [
      { pattern: '可能形（〜られる）', meaning: 'can (a person’s ability)', note: '私は泳げる — not ×泳ぎ得る.' },
      { pattern: '〜かねない', meaning: 'could (something bad)', note: 'Only for bad results; 得る is neutral.' },
    ],
    examples: [
      { ja: '大きな地震は、いつでも起こり得る。', en: 'A big earthquake could happen at any time.' },
      { ja: 'そんなことは、絶対にあり得ない。', en: 'That’s absolutely impossible.' },
      { ja: '考え得る方法は、全部試してみた。', en: 'I tried every method I could think of.' },
      { ja: '失敗は、誰にでもあり得ることだ。', en: 'Failure is something that can happen to anyone.' },
    ],
    checks: [
      { type: 'mcq', prompt: '事故は、誰にでも＿＿ことだ。', promptEn: 'An accident is something that could happen to anyone.', options: ['起こり得る', '起こる得る', '起こり得ない'], answer: 0, why: 'Possibility → ます-stem + 得る: 起こり得る.' },
      { type: 'mcq', prompt: '私は、百メートル＿＿。', promptEn: 'I can swim 100 metres.', options: ['泳げる', '泳ぎ得る'], answer: 0, contrast: true, why: 'A person’s ability → potential form. 得る is for logical possibility.' },
      { type: 'fill', prompt: 'そんなこと、絶対にあり＿＿よ！', promptEn: 'That’s totally impossible!', accept: ['得ない', 'えない'], why: 'あり得ない (ありえない) = impossible.' },
      { type: 'fill', prompt: 'この計画には、考え＿＿問題がたくさんある。', promptEn: 'This plan has a lot of conceivable problems.', accept: ['得る', 'うる', 'える'], why: '考える → 考え + 得る = conceivable.' },
      { type: 'transform', prompt: 'この病気には、誰でもなる可能性がある。', instruction: 'Say it with 〜得る (verb stem + 得る).', accept: ['この病気には、誰でもなり得る。', 'この病気には、誰でもなりうる。', 'この病気には、誰でもなりえる。'], why: 'なる可能性がある → なり得る.' },
    ],
    pretest: { en: 'A big earthquake could happen at any time.', accept: ['大きな地震は、いつでも起こり得る。', '大きい地震はいつでも起こりうる。', '大地震はいつでも起こり得る。', '大きな地震はいつでも起きうる。'] },
    sayPrompts: [
      { ja: '「ありえない！」と思った出来事を話してください。', en: 'Tell me about something that made you think “no way, that’s impossible!”' },
      { ja: '旅行中に起こり得るトラブルを考えてください。', en: 'Think of troubles that could happen while travelling.' },
    ],
    detect: {
      uses: [/[きしじちにひみりぎびえけせてねべめれ](?:得|う|え)(?:る|ない|なかっ|ます|ません)/.source],
      mistakes: [
        { re: /[うくすつぬむる]得る/.source, note: 'Use the ます-stem: 起こり得る, not 起こる得る.', sample: '地震は起こる得る。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.you-ga-nai', lang: 'ja', order: 20220, level: 'N2', title: '〜ようがない',
    meaning: 'there’s no way to… / can’t possibly…',
    formation: {
      rule: 'verb stem + ようがない (連絡しようがない, 直しようがない) · noun + のしようがない · 〜ようもない (even stronger)',
      examples: [{ from: '連絡する', to: '連絡しようがない' }, { from: '直す', to: '直しようがない' }, { from: '言う', to: '言いようがない' }],
    },
    explanation: {
      en: 'Verb stem + ようがない means there’s no method or means to do something, however much you might want to: 連絡先を知らないから、連絡しようがない “I don’t have her details, so there’s no way to reach her”. It’s about circumstances, not ability or willingness. 言いようがない “beyond words” is a common fixed phrase. Compare わけにはいかない (can’t, because it wouldn’t be right).',
      jaEasy: '「ます形＋ようがない」は「方法が なくて、〜できない」と いう いみです。「連絡先を 知らないから、連絡しようがない」。',
    },
    contrasts: [
      { pattern: '〜わけにはいかない', meaning: 'can’t (it wouldn’t be right)', note: 'A social or moral reason, not a lack of means.' },
      { pattern: '〜られない', meaning: 'can’t (plain)', note: 'Any reason (ability, rules, time); ようがない = no means or method exists.' },
    ],
    examples: [
      { ja: '連絡先を知らないので、連絡しようがない。', en: 'I don’t have her contact details, so there’s no way to reach her.' },
      { ja: 'ここまで壊れたら、もう直しようがない。', en: 'Once it’s this broken, there’s no way to fix it.' },
      { ja: 'あの景色の美しさは、言葉では言いようがない。', en: 'The beauty of that view is beyond words.' },
      { ja: '住所が分からなければ、送りようがありません。', en: 'If we don’t know the address, there’s no way to send it.' },
    ],
    checks: [
      { type: 'mcq', prompt: '道が全部ふさがっていて、＿＿。', promptEn: 'All the roads are blocked — there’s no way to get there.', options: ['行きようがない', '行くようがない', '行けようがない'], answer: 0, why: 'ます-stem + ようがない: 行きようがない.' },
      { type: 'mcq', prompt: '大切な会議だから、休む＿＿。', promptEn: 'It’s an important meeting, so I can’t (in good conscience) take the day off.', options: ['わけにはいかない', 'ようがない'], answer: 0, contrast: true, why: 'Not a lack of means but a duty → わけにはいかない.' },
      { type: 'fill', prompt: '材料がないから、作り＿＿。', promptEn: 'There are no ingredients, so there’s no way to make it.', accept: ['ようがない', 'ようがありません', 'ようもない'], why: '作る → 作り + ようがない.' },
      { type: 'fill', prompt: 'こんなにひどい天気では、試合のし＿＿がない。', promptEn: 'In weather this bad, there’s no way to play the match.', accept: ['よう'], why: 'Noun + のしようがない.' },
      { type: 'transform', prompt: '番号が分からないから、電話できない。', instruction: 'Say there’s no way to call, using 〜ようがない.', accept: ['番号が分からないから、電話しようがない。', '番号が分からないので、電話のしようがない。', '番号が分からないから、電話のしようがない。'], why: '電話する → 電話しようがない / 電話のしようがない.' },
    ],
    pretest: { en: 'I don’t have her number, so there’s no way to contact her.', accept: ['番号を知らないので、連絡しようがない。', '電話番号を知らないから、連絡しようがない。', '番号が分からないから、連絡のしようがない。', '連絡先を知らないので、連絡しようがありません。'] },
    sayPrompts: [
      { ja: '「言いようがない」くらい感動したことはありますか。', en: 'Have you ever been moved beyond words?' },
      { ja: 'どうしようもなかった状況について話してください。', en: 'Talk about a situation where there was nothing you could do.' },
    ],
    detect: {
      uses: [/よう(?:が|も)(?:ない|ありません|なかっ|なく)/.source],
      mistakes: [
        { re: /[うくすつぬむる]ようが(?:ない|ありません)/.source, note: 'Use the ます-stem: 行きようがない, not 行くようがない.', sample: '道がふさがっていて、行くようがない。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.nuku', lang: 'ja', order: 20230, level: 'N2', title: '〜抜く',
    meaning: 'push through (something hard) to the very end',
    formation: {
      rule: 'verb stem + 抜く (走り抜く, やり抜く, 考え抜く, 悩み抜く, 頑張り抜く)',
      examples: [{ from: '走る', to: '走り抜く' }, { from: 'やる', to: 'やり抜く' }, { from: '考える', to: '考え抜いた' }, { from: '悩む', to: '悩み抜いて' }],
    },
    explanation: {
      en: 'Verb stem + 抜く means pushing through something difficult all the way, with effort and determination: 最後まで走り抜いた “ran all the way to the finish”, 悩み抜いて決めた “decided after agonising over it”. It’s stronger and more emotional than 〜きる, which simply means “completely” (食べきる). Common partners: やり抜く, 頑張り抜く, 考え抜く, 生き抜く, 守り抜く.',
      jaEasy: '「ます形＋抜く」は「大変な ことを 最後まで がんばって する」と いう いみです。「最後まで 走り抜いた」「悩み抜いて 決めた」。',
    },
    contrasts: [
      { pattern: '〜きる', meaning: 'do completely / all of it', note: '食べきる = eat all of it; no struggle needed.' },
      { pattern: '〜終わる', meaning: 'finish', note: 'Just the end of an action.' },
    ],
    examples: [
      { ja: '足が痛かったけど、最後まで走り抜いた。', en: 'My legs hurt, but I ran all the way to the end.' },
      { ja: '悩み抜いた末に、会社を辞めることにした。', en: 'After agonising over it for a long time, I decided to quit my job.' },
      { ja: '一度決めたことは、最後までやり抜くつもりだ。', en: 'Once I’ve decided something, I intend to see it through.' },
      { ja: '考え抜いて出した答えだから、後悔はない。', en: 'It’s an answer I thought through thoroughly, so I have no regrets.' },
    ],
    checks: [
      { type: 'mcq', prompt: '苦しかったけど、四十二キロを最後まで＿＿。', promptEn: 'It was tough, but I ran the full 42 km to the very end.', options: ['走り抜いた', '走り出した', '走りかけた'], answer: 0, why: 'Pushing through to the end → stem + 抜く.' },
      { type: 'mcq', prompt: 'お腹が空いていたので、ご飯を全部食べ＿＿。', promptEn: 'I was hungry, so I ate every last bit.', options: ['きった', '抜いた'], answer: 0, contrast: true, why: 'Simply “all of it”, no struggle → 〜きる. ×食べ抜く isn’t used.' },
      { type: 'fill', prompt: '大変なプロジェクトだったが、チーム全員でやり＿＿。', promptEn: 'It was a tough project, but the whole team saw it through. (with grit — not きった)', accept: ['抜いた', 'ぬいた', '抜きました'], alsoOk: ['きった', '切った', '遂げた', 'とげた', '終えた'], why: 'やる → やり抜く.' },
      { type: 'fill', prompt: '何日も考え＿＿、留学することに決めた。', promptEn: 'After thinking it over for days, I decided to study abroad.', accept: ['抜いて', 'ぬいて'], why: '考える → 考え抜いて.' },
      { type: 'transform', prompt: '最後まで頑張った。', instruction: 'Stress pushing through to the end with 〜抜く.', accept: ['最後まで頑張り抜いた。', '最後まで頑張り抜きました。'], why: '頑張る → 頑張り抜く.' },
    ],
    pretest: { en: 'My legs hurt, but I ran all the way to the end.', accept: ['足が痛かったけど、最後まで走り抜いた。', '足が痛かったが、最後まで走り抜いた。', '足が痛かったけど最後まで走り抜きました。'] },
    sayPrompts: [
      { ja: '大変だったけど、最後までやり抜いたことは何ですか。', en: 'What’s something hard that you saw through to the end?' },
      { ja: '悩み抜いて決めたことはありますか。', en: 'Is there a decision you agonised over before making?' },
    ],
    detect: {
      uses: [/(?<![追引])(?:[いきしじちにひみりぎびえけせてねべめれ]|[寝着])(?:抜|ぬ)(?:く|い|か|け|き)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.gatai', lang: 'ja', order: 20240, level: 'N2', title: '〜がたい',
    meaning: 'hard to… (you can’t bring yourself to — emotionally or morally)',
    formation: {
      rule: 'verb stem + がたい (信じがたい, 許しがたい, 忘れがたい, 理解しがたい) · conjugates like an い-adj',
      examples: [{ from: '信じる', to: '信じがたい' }, { from: '許す', to: '許しがたい' }, { from: '忘れる', to: '忘れがたい' }],
    },
    explanation: {
      en: 'Verb stem + がたい means something is hard to do because of your feelings or judgement, not physical difficulty: 信じがたい話 “a story that’s hard to believe”, 許しがたい行為 “an unforgivable act”, 忘れがたい思い出 “an unforgettable memory”. It goes with verbs of thinking and feeling (信じる, 許す, 理解する, 想像する) and sounds formal. For practical difficulty, use 〜にくい (読みにくい字).',
      jaEasy: '「ます形＋がたい」は「気持ちの 上で 〜するのが むずかしい」と いう いみです。「信じがたい」「許しがたい」。かたい 言い方です。物の むずかしさには「にくい」を 使います。',
    },
    contrasts: [
      { pattern: '〜にくい', meaning: 'hard to (practically / physically)', note: 'この字は読みにくい — not ×読みがたい.' },
      { pattern: '〜づらい', meaning: 'hard to (awkward, uncomfortable)', note: '言いづらい = awkward to say.' },
    ],
    examples: [
      { ja: 'そんな話は、とても信じがたい。', en: 'That story is really hard to believe.' },
      { ja: '子どもをいじめるなんて、許しがたいことだ。', en: 'Bullying a child is unforgivable.' },
      { ja: '初めての海外旅行は、忘れがたい思い出になった。', en: 'My first trip abroad became an unforgettable memory.' },
      { ja: '彼がなぜそんなことをしたのか、理解しがたい。', en: 'It’s hard to understand why he did that.' },
    ],
    checks: [
      { type: 'mcq', prompt: '彼がうそをついたなんて、＿＿。', promptEn: 'It’s hard to believe that he lied.', options: ['信じがたい', '信じるがたい', '信じてがたい'], answer: 0, why: 'ます-stem + がたい: 信じがたい.' },
      { type: 'mcq', prompt: 'この字は小さくて、＿＿。', promptEn: 'This writing is small and hard to read.', options: ['読みにくい', '読みがたい'], answer: 0, contrast: true, why: 'A practical difficulty → にくい. がたい is for feelings and judgements.' },
      { type: 'fill', prompt: 'この映画は、忘れ＿＿作品の一つだ。', promptEn: 'This film is one of those unforgettable works.', accept: ['がたい'], alsoOk: ['られない'], why: '忘れる → 忘れがたい.' },
      { type: 'fill', prompt: 'お客様を何時間も待たせるなんて、許し＿＿ミスだ。', promptEn: 'Keeping a customer waiting for hours is an inexcusable mistake.', accept: ['がたい'], why: '許す → 許しがたい.' },
      { type: 'transform', prompt: 'あの事件は、とても理解できない。', instruction: 'Rewrite formally with 〜がたい.', accept: ['あの事件は、とても理解しがたい。', 'あの事件は理解しがたい。'], why: '理解する → 理解しがたい.' },
    ],
    pretest: { en: 'That story is really hard to believe.', accept: ['その話はとても信じがたい。', 'その話は信じがたい。', 'そんな話はとても信じがたい。', 'その話はとても信じがたいです。'] },
    sayPrompts: [
      { ja: '最近、信じがたいニュースはありましたか。', en: 'Was there any hard-to-believe news recently?' },
      { ja: 'あなたにとって忘れがたい思い出は何ですか。', en: 'What’s an unforgettable memory for you?' },
    ],
    detect: {
      uses: [/(?<![あ有])(?:[いきしじちにひみりぎびえけせてねべめれ]|[寝着見])(?:がた|難)(?:い|く|かっ|さ)/.source],
      mistakes: [
        { re: /[うくすつぬむる]がたい/.source, note: 'Use the ます-stem: 信じがたい, not 信じるがたい.', sample: '信じるがたい話だ。' },
      ],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.kaneru', lang: 'ja', order: 20250, level: 'N2', title: '〜かねる',
    meaning: 'can’t (bring oneself to) · I’m afraid I can’t (polite refusal)',
    formation: {
      rule: 'verb stem + かねる / かねます (分かりかねます, お答えしかねます, 決めかねている)',
      examples: [{ from: '分かる', to: '分かりかねます' }, { from: 'お答えする', to: 'お答えしかねます' }, { from: '決める', to: '決めかねている' }],
    },
    explanation: {
      en: '〜かねる means you can’t do something — not for lack of ability, but because of your position, the rules or your feelings. In customer service it’s a soft, polite “I’m afraid we can’t”: その件については、お答えしかねます “I’m afraid I can’t answer that”. 決めかねる means “can’t make up my mind”. The trap: 〜かねない (negative form) means the opposite — “could well happen”.',
      jaEasy: '「ます形＋かねる」は「〜できない」の ていねいで やわらかい 言い方です。お店や 会社で よく 聞きます。「お答えしかねます」。「かねない」は「悪い ことが 起きる かもしれない」なので、いみが ちがいます。',
    },
    contrasts: [
      { pattern: '〜かねない', meaning: 'could well (something bad)', note: 'Looks negative, but means “might happen”.' },
      { pattern: '〜できません', meaning: 'can’t (direct)', note: 'Blunter in customer service.' },
    ],
    examples: [
      { ja: '申し訳ございませんが、その件についてはお答えしかねます。', en: 'I’m very sorry, but I’m afraid I can’t comment on that matter.' },
      { ja: '担当者がおりませんので、詳しいことは分かりかねます。', en: 'The person in charge isn’t here, so I’m afraid I don’t know the details.' },
      { ja: 'どちらの大学に行くか、まだ決めかねている。', en: 'I still can’t make up my mind which university to go to.' },
      { ja: '彼の意見には、賛成しかねる。', en: 'I can’t bring myself to agree with his opinion.' },
    ],
    checks: [
      { type: 'mcq', prompt: '恐れ入りますが、こちらでは＿＿。', promptEn: 'I’m terribly sorry, but I’m afraid we can’t handle that here.', options: ['対応いたしかねます', '対応しかねない', '対応できかねない'], answer: 0, why: 'A polite refusal → stem + かねます.' },
      { type: 'mcq', prompt: 'そんなに飲んだら、明日の仕事に遅れ＿＿よ。', promptEn: 'If you drink that much, you could end up late for work tomorrow.', options: ['かねない', 'かねる'], answer: 0, contrast: true, why: 'A risk of something bad → かねない. かねる means “I can’t”.' },
      { type: 'fill', prompt: '申し訳ありませんが、ご質問にはお答えし＿＿。', promptEn: 'I’m sorry, but I’m afraid I can’t answer your question.', accept: ['かねます'], why: 'お答えする → お答えしかねます.' },
      { type: 'fill', prompt: 'どっちのかばんにするか、決め＿＿いる。', promptEn: 'I can’t make up my mind which bag to get.', accept: ['かねて'], alsoOk: ['られずに', 'られないで'], why: '決める → 決めかねている.' },
      { type: 'transform', prompt: 'すみません、その日は参加できません。', instruction: 'Refuse more softly and politely with 〜かねる.', accept: ['すみません、その日は参加しかねます。', '申し訳ありませんが、その日は参加しかねます。', 'すみません、その日は参加いたしかねます。'], why: '参加できません → 参加しかねます.' },
    ],
    pretest: { en: 'I’m afraid I can’t answer that. (polite, at work)', accept: ['その件については、お答えしかねます。', '申し訳ありませんが、お答えしかねます。', 'それについてはお答えしかねます。', '申し訳ございませんが、お答えいたしかねます。'] },
    sayPrompts: [
      { ja: 'お店の人として、お客さんの無理なお願いをていねいに断ってください。', en: 'As a shop worker, politely turn down a customer’s unreasonable request.' },
      { ja: '最近、決めかねていることはありますか。', en: 'Is there anything you can’t make up your mind about lately?' },
    ],
    detect: {
      uses: [/(?<!お)かね(?:る|ます|て|た)/.source],
      mistakes: [],
    },
    taeKim: null,
  },
  {
    id: 'ja.g.to-tomo-ni', lang: 'ja', order: 20260, level: 'N2', title: '〜とともに',
    meaning: 'together with… · as … changes, … changes too',
    formation: {
      rule: 'noun + とともに (家族とともに) · noun / dictionary form + とともに = along with a change (年齢とともに, 増えるとともに) · also written と共に',
      examples: [{ from: '家族', to: '家族とともに' }, { from: '年齢', to: '年齢とともに' }, { from: '増える', to: '増えるとともに' }],
    },
    explanation: {
      en: 'とともに is a formal “with”. With people, it means “together with”: 家族とともに暮らす. With changes, it means “as A changes, B changes too”: 年齢とともに、体力が落ちる “as you age, your stamina drops”, 時代とともに言葉も変わる “language changes with the times”. It can also mean “at the same time as”. In everyday speech, use と一緒に (people) or につれて (changes).',
      jaEasy: '「とともに」は「〜と いっしょに」の かたい 言い方です。また「〜が 変わると、いっしょに〜も 変わる」と いう いみも あります。「年齢とともに、体力が 落ちる」。',
    },
    contrasts: [
      { pattern: '〜と一緒に', meaning: 'together with (everyday)', note: '友だちと一緒に遊ぶ — casual.' },
      { pattern: '〜によって', meaning: 'depending on', note: '人によって違う — varies, not “changes along with”.' },
    ],
    examples: [
      { ja: '年齢とともに、体力が落ちてきた。', en: 'As I’ve got older, my stamina has dropped.' },
      { ja: '時代とともに、言葉の使い方も変わっていく。', en: 'The way language is used changes with the times.' },
      { ja: '卒業後も、仲間とともに音楽を続けたい。', en: 'Even after graduating, I want to keep making music with my friends.' },
      { ja: '町の人口が増えるとともに、交通の問題も大きくなった。', en: 'As the town’s population grew, its traffic problems grew too.' },
    ],
    checks: [
      { type: 'mcq', prompt: '時代＿＿、人々の生活は便利になった。', promptEn: 'Over the years, people’s lives have become more convenient.', options: ['とともに', 'に対して', 'にとって'], answer: 0, why: 'Changing along with the times → とともに.' },
      { type: 'mcq', prompt: '人＿＿、好きな食べ物は違う。', promptEn: 'Favourite foods vary from person to person.', options: ['によって', 'とともに'], answer: 0, contrast: true, why: '“Varies depending on” → によって.' },
      { type: 'fill', prompt: '経験を積む＿＿、自信もついてきた。', promptEn: 'As I gained experience, I gained confidence too. (formal “along with”, not につれて)', accept: ['とともに', 'と共に'], alsoOk: ['につれて', 'にしたがって', 'に従って', 'うちに'], why: 'Dictionary form + とともに.' },
      { type: 'fill', prompt: '年齢と＿＿、好みも変わるものだ。', promptEn: 'Your tastes change as you get older.', accept: ['ともに', '共に'], why: '年齢とともに.' },
      { type: 'transform', prompt: '家族と一緒に、新しい町で暮らし始めた。', instruction: 'Make it formal with 〜とともに.', accept: ['家族とともに、新しい町で暮らし始めた。', '家族と共に、新しい町で暮らし始めた。'], why: 'と一緒に → とともに.' },
    ],
    pretest: { en: 'As I’ve got older, my stamina has dropped.', accept: ['年齢とともに、体力が落ちてきた。', '年をとるとともに、体力が落ちた。', '年齢とともに体力が落ちました。', '年齢と共に体力が落ちてきた。'] },
    sayPrompts: [
      { ja: '年齢とともに、あなたの好みはどう変わりましたか。', en: 'How have your tastes changed as you’ve got older?' },
      { ja: '時代とともに変わったと思うことは何ですか。', en: 'What do you think has changed with the times?' },
    ],
    detect: {
      uses: [/と(?:とも|共)に/.source],
      mistakes: [],
    },
    taeKim: null,
  },
];
