// js/content/ja-grammar.js — Japanese grammar points for 授業 Lessons (late N4 → N3 → early N2).
// ORDER follows the topic order of Tae Kim's Grammar Guide (guidetojapanese.org/learn/grammar); every
// explanation, example and check here is written by us (his text is CC BY-NC-SA — we only link to it).
// Shape: see CONTRACT.md "v4: 授業 Lessons". `order` = chapter index × 100 + position (Tae Kim TOC order).
// Extra fields (ignored by the app, used by tools/check-content.mjs):
//   check.contrast: true — the correct answer is one of the confusable patterns, not this point
//   mistake.sample       — a wrong sentence the mistake regex must catch

const TK = 'https://guidetojapanese.org/learn/grammar/';
const tk = (slug, title) => ({ title, url: TK + slug });

export const JA_GRAMMAR = [
  // ───────────── Compound sentences ─────────────
  {
    id: 'ja.g.node', lang: 'ja', order: 401, level: 'N4', title: '〜ので',
    meaning: 'because / so — a soft, polite reason',
    formation: {
      rule: 'plain form + ので · noun / な-adjective + なので · polite speech can use 〜ますので',
      examples: [{ from: '雨が降っている', to: '雨が降っているので' }, { from: '日曜日', to: '日曜日なので' }, { from: '静か', to: '静かなので' }, { from: '近い', to: '近いので' }],
    },
    explanation: {
      en: 'ので gives a reason and its result, like から, but it sounds softer and more objective — as if the reason is simply a fact. That makes it the usual choice for apologies, excuses and polite requests. Nouns and な-adjectives need な (雨なので). Unlike から, ので can’t be followed by だ / です: say 「〜からです」, never 「〜のでです」.',
      jaEasy: '「ので」は りゆうを やわらかく 言う ときに 使います。ていねいな お願いや あやまる ときに よく 使います。名詞と な形容詞は「〜なので」です。文の 最後に「〜のでです」とは 言えません。「〜からです」と 言います。',
    },
    contrasts: [
      { pattern: '〜から', meaning: 'because — more direct and personal', note: 'Only から can take です after it: 「どうして？」「雨だからです。」' },
      { pattern: '〜のに', meaning: 'even though — the result is unexpected', note: 'のに is the opposite idea: the reason should have led somewhere else.' },
    ],
    examples: [
      { ja: '雨が降っているので、タクシーで行きましょう。', en: 'It’s raining, so let’s take a taxi.' },
      { ja: 'すみません、明日は用事があるので、早めに帰ります。', en: 'Sorry, I have something on tomorrow, so I’ll head home a bit early.' },
      { ja: 'このホテルは駅から近いので、とても便利です。', en: 'This hotel is close to the station, so it’s really convenient.' },
      { ja: '日曜日なので、お店が混んでいます。', en: 'It’s Sunday, so the shops are crowded.' },
    ],
    checks: [
      { type: 'mcq', prompt: '「どうして来なかったの？」「熱があった＿＿。」', promptEn: '“Why didn’t you come?” “Because I had a fever.”', options: ['からだよ', 'のでだよ', 'のにだよ'], answer: 0, contrast: true, why: 'Only から can be followed by だ / です (〜からだよ, 〜からです). 「のでだ」 is not possible.' },
      { type: 'fill', prompt: '今日は休み＿＿、ゆっくり寝ます。', promptEn: 'It’s my day off, so I’ll sleep in. (the soft “so”, not から)', accept: ['なので'], why: 'Nouns take な before ので: 休みなので.' },
      { type: 'mcq', prompt: '＿＿、お店が混んでいます。', promptEn: 'It’s Sunday, so the shops are crowded.', options: ['日曜日ので', '日曜日なので', '日曜日なのに'], answer: 1, why: 'A noun needs な: 日曜日なので. なのに would mean “even though it’s Sunday”.' },
      { type: 'fill', prompt: '明日は朝が早い＿＿、今日はもう寝ます。', promptEn: 'I have an early start tomorrow, so I’m going to bed now. (the soft “so”, not から)', accept: ['ので'], why: 'い-adjectives join ので directly: 早いので.' },
      { type: 'transform', prompt: '雨が降っています。タクシーで行きましょう。', instruction: 'Join the two sentences with ので.', accept: ['雨が降っているので、タクシーで行きましょう。', '雨が降っていますので、タクシーで行きましょう。'], why: 'Reason + ので + result. Before ので the plain form is normal; 〜ますので is extra polite.' },
    ],
    pretest: { en: 'It’s raining, so let’s take a taxi.', accept: ['雨が降っているので、タクシーで行きましょう。', '雨なので、タクシーで行きましょう。', '雨が降っているので、タクシーに乗りましょう。', '雨なので、タクシーに乗りましょう。'] },
    sayPrompts: [
      { ja: 'どうして日本語を勉強していますか。', en: 'Why are you studying Japanese? Give your reason with ので.' },
      { ja: '先生に、明日の授業を休むと伝えてください。', en: 'Tell your teacher you’ll miss tomorrow’s class, and give a polite reason with ので.' },
    ],
    detect: {
      uses: [/ので(?![しす])/.source],
      mistakes: [
        { re: /のでです/.source, note: 'ので can’t end a sentence. Use 〜からです for “It’s because…”.', sample: '遅れたのは、電車が止まったのでです。' },
        { re: /[一-龯々]ので(?![しす])/.source, note: 'Nouns and な-adjectives need な: 雨なので, 静かなので.', sample: '雨ので、行きません。' },
      ],
    },
    taeKim: tk('compound', 'Compound Sentences'),
  },
  {
    id: 'ja.g.noni', lang: 'ja', order: 402, level: 'N4', title: '〜のに',
    meaning: 'even though / and yet — with surprise or frustration',
    formation: {
      rule: 'plain form + のに · noun / な-adjective + なのに',
      examples: [{ from: '勉強した', to: '勉強したのに' }, { from: '高い', to: '高いのに' }, { from: '日曜日', to: '日曜日なのに' }],
    },
    explanation: {
      en: 'のに joins two real facts where the second goes against what you’d expect, and it carries a feeling — surprise, disappointment or complaint. Because both halves are facts, のに can’t mean “even if” about something that hasn’t happened (use 〜ても), and the second half can’t be a request or your plan. Plain けど is neutral; のに adds “…and that’s not fair / strange”.',
      jaEasy: '「のに」は、思っていた ことと ちがう 結果に なった ときに 使います。ざんねんな 気持ちや 不満が 入ります。まだ 起きていない ことには 使えません。その ときは「〜ても」を 使います。',
    },
    contrasts: [
      { pattern: '〜ても', meaning: 'even if — a hypothetical or general condition', note: '明日雨が降っても行きます (it hasn’t rained yet) — のに is impossible here.' },
      { pattern: '〜けど', meaning: 'but — neutral contrast, no strong feeling', note: 'けど just links; のに complains or is surprised.' },
    ],
    examples: [
      { ja: 'たくさん勉強したのに、テストに落ちてしまった。', en: 'I studied loads, and I still failed the test.' },
      { ja: '日曜日なのに、会社に行かなければならない。', en: 'It’s Sunday, and yet I have to go to work.' },
      { ja: '約束したのに、彼は来なかった。', en: 'He promised, but he didn’t come.' },
      { ja: 'この店は高いのに、あまりおいしくない。', en: 'This place is expensive, and yet it’s not very good.' },
    ],
    checks: [
      { type: 'mcq', prompt: '明日雨が＿＿、試合はあります。', promptEn: 'Even if it rains tomorrow, the match is on.', options: ['降るのに', '降っても', '降ったのに'], answer: 1, contrast: true, why: 'It hasn’t happened yet, so it’s “even if” → 〜ても. のに only joins real facts.' },
      { type: 'fill', prompt: '日曜日な＿＿、仕事に行かなきゃいけない。', promptEn: 'It’s Sunday, and yet I have to go to work. (annoyed)', accept: ['のに'], why: 'Noun + な + のに: 日曜日なのに — a complaint about a real fact.' },
      { type: 'mcq', prompt: '三時間も待った＿＿、彼女は来なかった。', promptEn: 'I waited for three whole hours, and she never came.', options: ['のに', 'ので', 'ても'], answer: 0, why: 'The result goes against the effort, with frustration → のに. ので would make waiting the reason she didn’t come.' },
      { type: 'fill', prompt: 'この部屋は広い＿＿、家賃がすごく安い。', promptEn: 'This room is big, and yet the rent is really cheap. (surprised)', accept: ['のに'], why: 'い-adjective + のに. A big room should be expensive — the surprise is のに.' },
      { type: 'transform', prompt: '毎日練習した。全然うまくならない。', instruction: 'Join with のに to complain: “I practised every day, and yet…”', accept: ['毎日練習したのに、全然うまくならない。', '毎日練習しているのに、全然うまくならない。'], why: 'Fact + のに + unexpected result.' },
    ],
    pretest: { en: 'I studied a lot, but I still failed the test.', accept: ['たくさん勉強したのに、テストに落ちた。', 'たくさん勉強したのに、テストに落ちてしまった。', 'たくさん勉強したのに、テストに落ちました。', 'いっぱい勉強したのに、テストに落ちた。'] },
    sayPrompts: [
      { ja: '最近、思っていたことと違って、がっかりしたことはありますか。', en: 'Has something recently turned out differently from what you expected? Complain about it with のに.' },
      { ja: '頑張ったのに、うまくいかなかったことを話してください。', en: 'Talk about something you worked hard at that didn’t go well.' },
    ],
    detect: {
      uses: [/のに(?!使|便利|必要|役|かか|十分|時間|は)/.source],
      mistakes: [
        { re: /[一-龯々]のに[、,]/.source, note: 'Nouns and な-adjectives need な: 日曜日なのに, 静かなのに.', sample: '日曜日のに、仕事がある。' },
      ],
    },
    taeKim: tk('compound', 'Compound Sentences'),
  },
  {
    id: 'ja.g.okage-sei', lang: 'ja', order: 403, level: 'N3', title: '〜おかげで・〜せいで',
    meaning: 'thanks to… / because of… (good result vs. bad result)',
    formation: {
      rule: 'plain form / noun + の / な-adjective + な + おかげで (good result) · せいで (bad result)',
      examples: [{ from: '先生', to: '先生のおかげで' }, { from: '薬を飲んだ', to: '薬を飲んだおかげで' }, { from: '雨', to: '雨のせいで' }, { from: '寝不足', to: '寝不足のせいで' }],
    },
    explanation: {
      en: 'Both give a cause, but they carry your feelings about the result. おかげで is grateful: the cause led to something good (“thanks to”). せいで blames: the cause led to something bad (“because of, it’s X’s fault”). Nouns take の before them. 〜のせいにする means “to blame it on…”. For a neutral, formal cause, Japanese uses ため(に).',
      jaEasy: '「おかげで」は いい 結果の とき、かんしゃの 気持ちで 使います。「せいで」は 悪い 結果の とき、だれかや 何かを 悪いと 思う ときに 使います。名詞の あとは「の」が いります。',
    },
    contrasts: [
      { pattern: '〜ので・〜から', meaning: 'because — neutral reason', note: 'No feeling of thanks or blame.' },
      { pattern: '〜ため(に)', meaning: 'due to — formal, neutral cause', note: 'Common in announcements: 事故のため、電車が遅れています。' },
    ],
    examples: [
      { ja: '先生のおかげで、試験に合格できました。', en: 'Thanks to my teacher, I passed the exam.' },
      { ja: '寝不足のせいで、仕事でミスをしてしまった。', en: 'Because I didn’t sleep enough, I made a mistake at work.' },
      { ja: '薬を飲んだおかげで、熱が下がりました。', en: 'Thanks to the medicine, my fever went down.' },
      { ja: '雨のせいで、花火大会が中止になった。', en: 'The fireworks festival was cancelled because of the rain.' },
    ],
    checks: [
      { type: 'mcq', prompt: '田中さんが手伝ってくれた＿＿、早く終わりました。', promptEn: 'Thanks to Tanaka helping me, I finished early.', options: ['おかげで', 'せいで', 'のに'], answer: 0, why: 'A good result you’re grateful for → おかげで.' },
      { type: 'mcq', prompt: 'スマホを見すぎた＿＿、目が痛い。', promptEn: 'My eyes hurt because I looked at my phone too much.', options: ['おかげで', 'せいで', 'ように'], answer: 1, why: 'A bad result, blaming the cause → せいで.' },
      { type: 'fill', prompt: 'みんなの＿＿、いいイベントになりました。', promptEn: 'Thanks to everyone, it turned out to be a great event.', accept: ['おかげで', 'お陰で'], why: 'Noun + の + おかげで for a good result.' },
      { type: 'fill', prompt: '彼の＿＿、計画がめちゃくちゃになった。', promptEn: 'Because of him, the plan was ruined. (his fault)', accept: ['せいで'], why: 'Blame for a bad result: 彼のせいで.' },
      { type: 'transform', prompt: 'バスが遅れた。遅刻した。', instruction: 'Join them, blaming the bus (せいで).', accept: ['バスが遅れたせいで、遅刻した。', 'バスが遅れたせいで、遅刻しました。', 'バスが遅れたせいで、遅刻してしまった。', 'バスが遅れたせいで、遅刻してしまいました。'], why: 'Plain past + せいで + bad result.' },
    ],
    pretest: { en: 'Thanks to my teacher, I passed the exam.', accept: ['先生のおかげで、試験に合格しました。', '先生のおかげで、試験に合格できました。', '先生のおかげで、テストに合格しました。', '先生のおかげで、試験に受かりました。'] },
    sayPrompts: [
      { ja: '誰かのおかげで、うまくいったことを話してください。', en: 'Talk about something that went well thanks to someone.' },
      { ja: '最近、何かのせいで困ったことはありますか。', en: 'Has something caused you trouble recently? Say what was to blame.' },
    ],
    detect: {
      uses: [/(?:おかげ|お陰)[でさだ]/.source, /(?<!ん)せい[でだか]/.source],
      mistakes: [
        { re: /[一-龯々](?:おかげ|お陰|せいで)/.source, note: 'Nouns need の: 先生のおかげで, 雨のせいで.', sample: '先生おかげで合格した。' },
      ],
    },
    taeKim: null,
  },

  // ───────────── Other uses of the て-form ─────────────
  {
    id: 'ja.g.te-aru', lang: 'ja', order: 501, level: 'N4', title: '〜てある',
    meaning: 'has been done (on purpose) and stays that way',
    formation: {
      rule: 'transitive verb て-form + ある · the thing usually takes が (or は)',
      examples: [{ from: '書く', to: '書いてある' }, { from: '開ける', to: '開けてある' }, { from: '予約する', to: '予約してある' }],
    },
    explanation: {
      en: 'てある describes a state that someone deliberately created and that is still there — often as preparation. The focus is the result you can see now, not who did it: 窓が開けてある “the window has been (left) open”. Use it with transitive verbs (開ける, 置く, 書く). With intransitive verbs, use ている for a plain state (窓が開いている), and ておく for the act of preparing.',
      jaEasy: '「てある」は、だれかが わざと した ことの 結果が 今も 残っている ことを 言います。「開ける」「書く」「置く」のような 他動詞と 使います。「開いている」は ただ 今の ようすを 言います。',
    },
    contrasts: [
      { pattern: '自動詞 + ている', meaning: 'is (in a state) — no one’s intention implied', note: '窓が開いている: it’s open (maybe the wind).' },
      { pattern: '〜ておく', meaning: 'do in advance — the action of preparing', note: 'ておく is what you do; てある is the result that’s waiting.' },
    ],
    examples: [
      { ja: 'レストランはもう予約してあります。', en: 'The restaurant has already been booked.' },
      { ja: '駅の名前は英語でも書いてあります。', en: 'Station names are written in English too.' },
      { ja: 'ビールは冷蔵庫に冷やしてあるよ。', en: 'There’s beer chilling in the fridge.' },
      { ja: '机の上にメモが置いてありました。', en: 'A note had been left on the desk.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ドアに「押す」と＿＿。', promptEn: 'It says “push” on the door.', options: ['書いてあります', '書いています', '書いておきます'], answer: 0, why: 'Writing that someone put there and is still there → 書いてある. 書いています normally means someone is writing right now (you’ll hear casual 書いてる for signs, but てある is the standard form).' },
      { type: 'mcq', prompt: '風で窓が＿＿。', promptEn: 'The window is open because of the wind.', options: ['開けてある', '開いている', '開けておく'], answer: 1, contrast: true, why: 'No one opened it on purpose, so use the intransitive 開く + ている.' },
      { type: 'fill', prompt: 'テーブルの上にメモが置いて＿＿。', promptEn: 'A note has been left on the table.', accept: ['あります', 'ある', 'ありました', 'あった'], why: 'Someone put it there and it’s still there → 置いてある.' },
      { type: 'fill', prompt: '冷蔵庫にケーキが冷やして＿＿から、食べてね。', promptEn: 'There’s cake chilling in the fridge, so have some.', accept: ['ある', 'あります'], why: 'A prepared state that’s waiting for you → 冷やしてある.' },
      { type: 'transform', prompt: 'パーティーの飲み物を買った。', instruction: 'Say the drinks have been bought and are ready (〜てあります).', accept: ['パーティーの飲み物は買ってあります。', 'パーティーの飲み物が買ってあります。', 'パーティーの飲み物はもう買ってあります。'], why: 'Object + は/が + 買ってある: the result is ready.' },
    ],
    pretest: { en: 'The restaurant has already been booked.', accept: ['レストランはもう予約してあります。', 'レストランはもう予約してある。', 'もうレストランは予約してあります。'] },
    sayPrompts: [
      { ja: '旅行の前に、もう準備してあることは何ですか。', en: 'Before your trip, what has already been prepared?' },
      { ja: 'あなたの部屋の壁には何が貼ってありますか。', en: 'What’s been put up on the walls of your room?' },
    ],
    detect: {
      uses: [/(?:て|んで)(?:あ|有)(?:る|り|っ)/.source],
      mistakes: [
        { re: /(?:開いて|閉まって|ついて|消えて|始まって|止まって|入って)(?:あ|有)(?:る|り|っ)/.source, note: 'てある needs a transitive verb: 開けてある, 閉めてある, つけてある. With 開く・閉まる use ている.', sample: '窓が開いてある。' },
      ],
    },
    taeKim: tk('teform', 'Other uses of the te-form'),
  },
  {
    id: 'ja.g.te-oku', lang: 'ja', order: 502, level: 'N4', title: '〜ておく',
    meaning: 'do something in advance / leave it as it is',
    formation: {
      rule: 'て-form + おく · casual: 〜ておく → 〜とく, 〜でおく → 〜どく',
      examples: [{ from: '買う', to: '買っておく · 買っとく' }, { from: '読む', to: '読んでおく · 読んどく' }, { from: '予約する', to: '予約しておく · 予約しとく' }],
    },
    explanation: {
      en: 'ておく means doing something now so it’s ready for later — booking ahead, buying drinks before a party — or deliberately leaving something as it is (開けておいて “leave it open”). Friends shorten it: 買っとく, 読んどく. Compare てある, which describes the result that’s already there, and てしまう, which is about finishing or regret.',
      jaEasy: '「ておく」は、あとの ために 前もって する ことを 言います。また、「そのままに する」と いう いみも あります。友だちとは「〜とく」と 言います。',
    },
    contrasts: [
      { pattern: '〜てある', meaning: 'has been done — the resulting state', note: '予約しておいた (I booked ahead) → 予約してある (it’s booked).' },
      { pattern: '〜てしまう', meaning: 'finish completely / do by mistake', note: 'しまう is about completion or regret, not preparation.' },
    ],
    examples: [
      { ja: '旅行の前に、ホテルを予約しておきます。', en: 'I’ll book the hotel before the trip.' },
      { ja: '寝る前に、明日の服を準備しておいた。', en: 'Before bed, I got tomorrow’s clothes ready.' },
      { ja: '窓は開けておいてください。', en: 'Please leave the window open.' },
      { ja: '飲み物、買っとくね。', en: 'I’ll pick up the drinks (so they’re ready).' },
    ],
    checks: [
      { type: 'mcq', prompt: 'お客さんが来るから、部屋を＿＿。', promptEn: 'Guests are coming, so I’ll tidy the room beforehand.', options: ['片付けておく', '片付けてある', '片付けてみる'], answer: 0, why: 'An action done in advance for a later event → ておく.' },
      { type: 'mcq', prompt: 'ホテルはもう予約＿＿よ。心配しないで。', promptEn: 'The hotel is already booked. Don’t worry.', options: ['してある', 'しておく', 'しておこう'], answer: 0, contrast: true, why: 'もう + the finished result that’s waiting → てある. しておく would be a future plan.' },
      { type: 'fill', prompt: '会議の前に、資料を読んで＿＿ください。', promptEn: 'Please read the materials before the meeting.', accept: ['おいて'], why: '読んで + おいて + ください: read them in advance.' },
      { type: 'fill', prompt: 'ビール、冷蔵庫に入れ＿＿ね。', promptEn: 'I’ll put the beer in the fridge for later, OK? (casual)', accept: ['とく', 'ておく'], why: 'Casual ておく → とく: 入れとく.' },
      { type: 'transform', prompt: '明日の準備をする。', instruction: 'Say you’ll do it in advance (〜ておきます).', accept: ['明日の準備をしておきます。'], why: 'する → して + おきます.' },
    ],
    pretest: { en: 'I’ll book the hotel before the trip.', accept: ['旅行の前に、ホテルを予約しておきます。', '旅行の前にホテルを予約しておく。', '旅行の前に、ホテルを予約しとく。', '旅行の前に、ホテルを予約しておこう。'] },
    sayPrompts: [
      { ja: '日本へ旅行する前に、何をしておきますか。', en: 'What will you do in advance before travelling to Japan?' },
      { ja: 'テストの前の日に、いつも何をしておきますか。', en: 'What do you always get done the day before a test?' },
    ],
    detect: {
      uses: [/(?:て|で)(?:お|置)(?:く|き|か|こ|い|け)/.source, /(?:っ|[しせけべれめえねみ]|入れ|見)と(?:く|いて|いた|きます|かない|こう)/.source, /んど(?:く|いて|いた|きます|かない|こう)/.source],
      mistakes: [
        { re: /(?:て|で)おきて/.source, note: 'おく is an う-verb: its て-form is おいて (〜ておいてください).', sample: 'メモしておきてください。' },
      ],
    },
    taeKim: tk('teform', 'Other uses of the te-form'),
  },

  // ───────────── Using する and なる with に ─────────────
  {
    id: 'ja.g.koto-ni-suru', lang: 'ja', order: 701, level: 'N4', title: '〜ことにする',
    meaning: 'decide to do (your own decision)',
    formation: {
      rule: 'dictionary form / ない form + ことにする · ことにした = I decided · ことにしている = it’s my rule',
      examples: [{ from: '留学する', to: '留学することにした' }, { from: '出かけない', to: '出かけないことにした' }, { from: '歩く', to: '歩くことにしている' }],
    },
    explanation: {
      en: 'ことにする reports a decision you made yourself. ことにした is the usual “I’ve decided to…”, ことにしている is a personal rule you keep (“I make a point of…”), and ことにする! can declare a decision on the spot. Compare ことになる, where the decision came from others or from circumstances, and ようにする, which is softer: “I try to…”. With a noun, just use にする (ラーメンにする).',
      jaEasy: '「ことにする」は 自分で 決めた ことを 言います。「ことにしている」は 自分の ルールです。ほかの 人が 決めた ときは「ことになる」を 使います。',
    },
    contrasts: [
      { pattern: '〜ことになる', meaning: 'it’s been decided — by others or by circumstances', note: '会社の決定で転勤することになった.' },
      { pattern: '〜ようにする', meaning: 'try to / make an effort to', note: 'Softer than a firm decision.' },
    ],
    examples: [
      { ja: '来年、日本に留学することにしました。', en: 'I’ve decided to study abroad in Japan next year.' },
      { ja: '健康のために、毎朝歩くことにしている。', en: 'For my health, I make a point of walking every morning.' },
      { ja: '今日は疲れたから、出かけないことにした。', en: 'I’m tired today, so I decided not to go out.' },
    ],
    checks: [
      { type: 'mcq', prompt: '会社の決定で、来月から大阪に＿＿。', promptEn: 'By the company’s decision, I’m being transferred to Osaka next month.', options: ['転勤することにしました', '転勤することになりました', '転勤しようとしました'], answer: 1, contrast: true, why: 'Someone else (the company) decided → ことになる.' },
      { type: 'mcq', prompt: 'よし、今日から毎日日記を書く＿＿！', promptEn: 'Right — from today I’m going to write a diary every day!', options: ['ことにする', 'ことになる', 'ようになる'], answer: 0, why: 'Declaring your own decision on the spot → ことにする.' },
      { type: 'fill', prompt: '寒いから、今日は家にいる＿＿した。', promptEn: 'It’s cold, so I decided to stay home today.', accept: ['ことに', '事に'], why: 'Dictionary form + ことにした = “I decided to”.' },
      { type: 'fill', prompt: '来月、引っ越す＿＿。', promptEn: 'I’ve decided to move next month. (my own decision)', accept: ['ことにしました', 'ことにした'], why: 'Your own decision → ことにした / ことにしました.' },
      { type: 'transform', prompt: 'タバコをやめる。', instruction: 'Say you’ve decided to do this (your decision, polite past).', accept: ['タバコをやめることにしました。'], why: 'やめる + ことにしました.' },
    ],
    pretest: { en: 'I’ve decided to study in Japan next year.', accept: ['来年、日本に留学することにしました。', '来年、日本で勉強することにしました。', '来年日本に留学することにした。', '来年、日本で勉強することにした。'] },
    sayPrompts: [
      { ja: '最近、何をすることにしましたか。どうしてですか。', en: 'What have you decided to do lately, and why?' },
      { ja: '健康のために、何をすることにしていますか。', en: 'What do you make a point of doing for your health?' },
    ],
    detect: {
      uses: [/(?:こと|事)に(?:し|す)/.source],
      mistakes: [
        { re: /[ァ-ヶー一-龯々]ことに(?:し|す)/.source, note: 'With a noun, use にする (ラーメンにする), or add a verb: 〜を食べることにする.', sample: '昼ごはんはラーメンことにします。' },
      ],
    },
    taeKim: tk('surunaru', 'Using する and なる with the に particle'),
  },
  {
    id: 'ja.g.koto-ni-naru', lang: 'ja', order: 702, level: 'N4', title: '〜ことになる',
    meaning: 'it has been decided / it’s arranged that…',
    formation: {
      rule: 'dictionary form / ない form + ことになる · ことになった = it’s been decided · ことになっている = that’s the rule',
      examples: [{ from: '働く', to: '働くことになった' }, { from: '吸ってはいけない', to: '吸ってはいけないことになっている' }],
    },
    explanation: {
      en: 'ことになる says something has been decided, but not by you alone — by your company, school, a group discussion, or just how things worked out. ことになっている describes an existing rule or arrangement. Japanese speakers also use ことになりました for their own big news (結婚することになりました), because it sounds modest.',
      jaEasy: '「ことになる」は、会社や 学校、ほかの 人が 決めた ことや、自然に そう なった ことを 言います。「ことになっている」は ルールや 予定です。',
    },
    contrasts: [
      { pattern: '〜ことにする', meaning: 'I decide — my own choice', note: '' },
      { pattern: '〜ようになる', meaning: 'come to (do) — a gradual change', note: 'A change in ability or habit, not a decision.' },
    ],
    examples: [
      { ja: '来月から、東京の支店で働くことになりました。', en: 'I’m going to be working at the Tokyo branch from next month.' },
      { ja: 'みんなで話し合って、旅行は京都に行くことになった。', en: 'We talked it over and it was decided that we’d go to Kyoto.' },
      { ja: 'この寮では、夜十時以降は静かにすることになっています。', en: 'In this dorm, the rule is to be quiet after 10 p.m.' },
    ],
    checks: [
      { type: 'mcq', prompt: '学校の規則で、制服を着る＿＿。', promptEn: 'Under the school rules, we have to wear a uniform.', options: ['ことになっています', 'ことにしています', 'ところです'], answer: 0, why: 'A rule set by the school → ことになっている. ことにしている would be your own personal rule.' },
      { type: 'mcq', prompt: '健康のために、エレベーターを使わない＿＿。', promptEn: 'For my health, I’ve made it my rule not to use lifts.', options: ['ことになっています', 'ことにしています', 'ことになりました'], answer: 1, contrast: true, why: 'Your own rule → ことにしている.' },
      { type: 'fill', prompt: '父の仕事の都合で、アメリカに引っ越す＿＿。', promptEn: 'Because of my dad’s job, we’re going to move to America.', accept: ['ことになりました', 'ことになった'], why: 'Decided by circumstances → ことになった.' },
      { type: 'fill', prompt: '店の中では、たばこを吸ってはいけない＿＿。', promptEn: 'Smoking isn’t allowed inside the shop. (that’s the rule)', accept: ['ことになっています', 'ことになっている'], why: 'An existing rule → ことになっている.' },
      { type: 'transform', prompt: '来週から、田中さんと一緒に働く。', instruction: 'Say this has been arranged (not your own decision), polite past.', accept: ['来週から、田中さんと一緒に働くことになりました。'], why: '働く + ことになりました.' },
    ],
    pretest: { en: 'It’s been decided that I’ll work in Tokyo from next month.', accept: ['来月から東京で働くことになりました。', '来月から、東京で働くことになった。'] },
    sayPrompts: [
      { ja: 'あなたの学校や仕事には、どんなルールがありますか。', en: 'What rules are there at your school or job? (〜ことになっている)' },
      { ja: '最近、自分で決めたのではなく、決まったことはありますか。', en: 'Has anything been decided for you recently, rather than by you?' },
    ],
    detect: {
      uses: [/(?:こと|事)にな(?:る|り|っ|れ|ら)/.source],
      mistakes: [
        { re: /[ァ-ヶー一-龯々]ことにな(?:る|り|っ)/.source, note: 'With a noun, say 中止になる (no こと), or use a verb: 中止することになる.', sample: '試合は中止ことになりました。' },
      ],
    },
    taeKim: tk('surunaru', 'Using する and なる with the に particle'),
  },
  {
    id: 'ja.g.you-ni-naru', lang: 'ja', order: 703, level: 'N4', title: '〜ようになる',
    meaning: 'come to (do) / become able to — a gradual change',
    formation: {
      rule: 'dictionary form (often potential) + ようになる · stopping: ない form → 〜なくなる',
      examples: [{ from: '話せる', to: '話せるようになった' }, { from: '食べる', to: '食べるようになった' }, { from: '見ない', to: '見なくなった' }],
    },
    explanation: {
      en: 'ようになる describes a change over time: something you couldn’t do, or didn’t do, has become possible or a habit. It pairs naturally with potential verbs (話せるようになった “I’ve become able to speak”). For stopping a habit, Japanese usually says 〜なくなる. Nouns and adjectives don’t use it: they take になる / くなる (上手になった, 寒くなった).',
      jaEasy: '「ようになる」は、前は できなかった ことが できるように なったり、しなかった ことを するように なったり する 変化を 言います。「話せるようになった」のように 可能形と よく 使います。',
    },
    contrasts: [
      { pattern: '〜ようにする', meaning: 'try to / make sure to — your effort', note: 'する = your effort; なる = the change happened.' },
      { pattern: '〜なくなる', meaning: 'stop doing / can no longer', note: 'More natural than 〜ないようになる.' },
    ],
    examples: [
      { ja: '日本語で電話ができるようになりました。', en: 'I can now handle phone calls in Japanese.' },
      { ja: '日本に住んでから、納豆を食べるようになった。', en: 'Since I started living in Japan, I’ve started eating natto.' },
      { ja: '最近、朝早く起きられるようになった。', en: 'Lately I’ve been able to get up early.' },
    ],
    checks: [
      { type: 'mcq', prompt: '毎日練習して、ひらがなが全部＿＿。', promptEn: 'I practised every day, and now I can read all the hiragana.', options: ['読めるようになった', '読むことになった', '読めるようにした'], answer: 0, why: 'A change in ability → potential + ようになった.' },
      { type: 'mcq', prompt: '最近忙しくて、テレビを＿＿。', promptEn: 'I’ve been busy lately and have stopped watching TV.', options: ['見るようになった', '見なくなった', '見ないことにした'], answer: 1, contrast: true, why: 'Stopping a habit → 〜なくなる. 見ないことにした would be a deliberate decision, but the cause here is being busy.' },
      { type: 'fill', prompt: '日本に来てから、生の魚が食べられる＿＿。', promptEn: 'Since coming to Japan, I’ve become able to eat raw fish.', accept: ['ようになった', 'ようになりました'], why: 'Potential 食べられる + ようになった.' },
      { type: 'fill', prompt: '一年練習して、ギターが＿＿ようになった。', promptEn: 'After a year of practice, I became able to play the guitar.', accept: ['弾ける', 'ひける'], why: '弾く → potential 弾ける + ようになった.' },
      { type: 'transform', prompt: '日本語の新聞が読める。', instruction: 'Say this is a change: you’ve become able to (polite past).', accept: ['日本語の新聞が読めるようになりました。'], why: 'Potential + ようになりました.' },
    ],
    pretest: { en: 'I’ve become able to speak Japanese on the phone.', accept: ['日本語で電話ができるようになりました。', '電話で日本語が話せるようになりました。', '日本語で電話ができるようになった。', '電話で日本語が話せるようになった。'] },
    sayPrompts: [
      { ja: '日本語を勉強して、何ができるようになりましたか。', en: 'What can you do now that you’ve studied Japanese?' },
      { ja: '子どものころと比べて、何をするようになりましたか。', en: 'Compared with when you were a child, what have you started doing?' },
    ],
    detect: {
      uses: [/ようにな(?:る|り|っ|れ|ら)/.source],
      mistakes: [
        { re: /(?:な|[一-龯々])ようにな(?:る|り|っ)/.source, note: 'Nouns and な-adjectives just take になる: 上手になった, 先生になった.', sample: '日本語が上手なようになりました。' },
      ],
    },
    taeKim: tk('surunaru', 'Using する and なる with the に particle'),
  },
  {
    id: 'ja.g.you-ni-suru', lang: 'ja', order: 704, level: 'N4', title: '〜ようにする',
    meaning: 'try to / make sure to (an ongoing effort)',
    formation: {
      rule: 'dictionary form / ない form + ようにする · ようにしている = I try to (habit) · ようにしてください = please make sure to',
      examples: [{ from: '食べる', to: '食べるようにしている' }, { from: '遅れない', to: '遅れないようにしてください' }],
    },
    explanation: {
      en: 'ようにする means making an effort so that something happens, usually as a habit: ようにしている “I try to…”. It’s softer than ことにする, which is a clear decision. ようにしてください is a polite way to ask someone to make sure of something. Don’t confuse it with ようになる, which describes a change that has happened.',
      jaEasy: '「ようにする」は、何かを するように 気を つける、どりょくする ことです。「ようにしている」は いつも 気を つけている ことです。「ようにしてください」は ていねいな お願いです。',
    },
    contrasts: [
      { pattern: '〜ようになる', meaning: 'come to / become able — a change that happened', note: '' },
      { pattern: '〜ことにする', meaning: 'decide to — a clear decision', note: '' },
    ],
    examples: [
      { ja: '毎日、野菜を食べるようにしています。', en: 'I try to eat vegetables every day.' },
      { ja: '夜は、スマホを見ないようにしています。', en: 'I try not to look at my phone at night.' },
      { ja: '明日は遅れないようにしてください。', en: 'Please make sure you aren’t late tomorrow.' },
    ],
    checks: [
      { type: 'mcq', prompt: '健康のために、なるべく階段を＿＿。', promptEn: 'For my health, I try to use the stairs as much as I can.', options: ['使うようにしています', '使うようになっています', '使うことになっています'], answer: 0, why: 'A personal effort/habit → ようにしている. なるべく fits “try to”.' },
      { type: 'mcq', prompt: '練習したので、泳げる＿＿。', promptEn: 'I practised, so I became able to swim.', options: ['ようにした', 'ようになった', 'ことにした'], answer: 1, contrast: true, why: 'A change in ability → ようになった.' },
      { type: 'fill', prompt: '寝る前は、コーヒーを飲まない＿＿。', promptEn: 'I try not to drink coffee before bed.', accept: ['ようにしています', 'ようにしている'], why: '“Try not to” → ない form + ようにしている.' },
      { type: 'fill', prompt: '日本語が上手になるために、毎日話す＿＿。', promptEn: 'To get better at Japanese, I try to speak every day.', accept: ['ようにしています', 'ようにしている'], why: 'An ongoing effort → ようにしている.' },
      { type: 'transform', prompt: '明日は遅れないでください。', instruction: 'Make it “please make sure you’re not late” with ようにしてください.', accept: ['明日は遅れないようにしてください。'], why: 'ない form + ようにしてください.' },
    ],
    pretest: { en: 'I try to eat vegetables every day.', accept: ['毎日、野菜を食べるようにしています。', '毎日野菜を食べるようにしている。', '毎日、野菜を食べるようにしてる。'] },
    sayPrompts: [
      { ja: '健康のために、どんなことをするようにしていますか。', en: 'What do you try to do for your health?' },
      { ja: '日本語が上手になるために、何をするようにしていますか。', en: 'What do you try to do to improve your Japanese?' },
    ],
    detect: {
      uses: [/ように(?:し|す|さ|せ)/.source],
      mistakes: [
        { re: /(?:て|で)ようにし/.source, note: 'Use the dictionary or ない form before ようにする: 食べるようにする.', sample: '毎日食べてようにしています。' },
      ],
    },
    taeKim: tk('surunaru', 'Using する and なる with the に particle'),
  },
  {
    id: 'ja.g.tame-ni', lang: 'ja', order: 705, level: 'N3', title: '〜ために・〜ように',
    meaning: 'in order to / so that (purpose)',
    formation: {
      rule: 'ために: dictionary form of a verb you control, or noun + の · ように: potential / ない form / verbs you can’t control (分かる, 見える, なる)',
      examples: [{ from: '留学する', to: '留学するために' }, { from: '話せる', to: '話せるように' }, { from: '忘れない', to: '忘れないように' }, { from: '家族', to: '家族のために' }],
    },
    explanation: {
      en: 'Both express a purpose. Use ために when the goal is an action you can choose to do (留学するために “in order to study abroad”), and noun + のために for “for the sake of”. Use ように when the goal is a state or ability you can’t simply do — potential verbs, ない forms, and verbs like 分かる・見える・なる (話せるように, 忘れないように).',
      jaEasy: '「ために」は 自分で できる 行動の 目的です。「ように」は 可能形や「ない形」、「分かる」「見える」などの あとに 使います。',
    },
    contrasts: [
      { pattern: '〜ようにする', meaning: 'try to (habit)', note: 'Different pattern: ように + する.' },
      { pattern: '〜ため（に）（原因）', meaning: 'because of — formal', note: 'With a past or state: 事故のため遅れた.' },
    ],
    examples: [
      { ja: '日本の大学に入るために、毎日勉強しています。', en: 'I study every day so that I can get into a Japanese university.' },
      { ja: '忘れないように、手帳に書いておきます。', en: 'I’ll write it in my planner so I don’t forget.' },
      { ja: '日本語が話せるように、毎日練習しています。', en: 'I practise every day so that I’ll be able to speak Japanese.' },
      { ja: '家族のために、料理を作りました。', en: 'I cooked for my family.' },
    ],
    checks: [
      { type: 'mcq', prompt: '後ろの人にも＿＿、大きな声で話してください。', promptEn: 'Please speak up so the people at the back can hear too.', options: ['聞こえるように', '聞こえるために', '聞くように'], answer: 0, why: '聞こえる can’t be done on purpose → ように.' },
      { type: 'mcq', prompt: '新しいパソコンを＿＿、アルバイトをしています。', promptEn: 'I’m working part-time to buy a new computer.', options: ['買うために', '買えるために', '買うように'], answer: 0, why: 'Buying is an action you choose → dictionary form + ために. Potential forms take ように, not ために.' },
      { type: 'fill', prompt: '風邪をひかない＿＿、暖かくして寝てください。', promptEn: 'Keep warm when you sleep so you don’t catch a cold.', accept: ['ように'], why: 'A ない form goal → ように.' },
      { type: 'fill', prompt: '留学する＿＿、お金を貯めています。', promptEn: 'I’m saving money in order to study abroad.', accept: ['ために', 'ため'], why: 'A chosen action → ために.' },
      { type: 'transform', prompt: '漢字が読める。毎日練習している。', instruction: 'Join them: “I practise every day so that I can read kanji.”', accept: ['漢字が読めるように、毎日練習している。', '漢字が読めるように、毎日練習しています。'], why: 'Potential 読める + ように.' },
    ],
    pretest: { en: 'I write things down so that I don’t forget.', accept: ['忘れないように、メモします。', '忘れないように書いておきます。', '忘れないように、メモしています。', '忘れないように、書いています。', '忘れないように書きます。'] },
    sayPrompts: [
      { ja: '何のために日本語を勉強していますか。', en: 'What are you studying Japanese for?' },
      { ja: '風邪をひかないように、何をしていますか。', en: 'What do you do so that you don’t catch colds?' },
    ],
    detect: {
      uses: [/(?:為|ため)(?:に|の|、)/.source, /(?:ない|る)ように(?!な|し|す|見え|聞こえ|思|言)/.source],
      mistakes: [
        { re: /(?:話せる|書ける|読める|行ける|泳げる|使える|会える|買える|飲める|分かる|わかる|できる|られる)ために/.source, note: 'Potential verbs and 分かる・できる take ように, not ために: 話せるように.', sample: '日本語が話せるために勉強しています。' },
      ],
    },
    taeKim: null,
  },

  // ───────────── Conditionals ─────────────
  {
    id: 'ja.g.to-cond', lang: 'ja', order: 801, level: 'N4', title: '〜と（条件）',
    meaning: 'when / whenever A, B (always) happens',
    formation: {
      rule: 'dictionary form / ない form + と · noun / な-adjective + だと',
      examples: [{ from: '押す', to: '押すと' }, { from: '食べない', to: '食べないと' }, { from: '春', to: '春だと' }],
    },
    explanation: {
      en: 'と links a condition to a result that follows automatically: how machines work, directions, nature, habits (ボタンを押すと… / まっすぐ行くと…). Because the result just happens, the second half can’t be a request, invitation, wish or your plan. ×駅に着くと電話してください — use たら for that.',
      jaEasy: '「と」は、前の ことを すると いつも 自然に 後ろの ことに なる ときに 使います。きかいの 使い方や 道あんないで よく 使います。後ろに「〜てください」「〜ましょう」は 使えません。',
    },
    contrasts: [
      { pattern: '〜たら', meaning: 'if / when (then) — the all-rounder', note: 'Use たら for requests and plans after the condition.' },
      { pattern: '〜ば', meaning: 'if — focus on the condition needed', note: '' },
    ],
    examples: [
      { ja: 'このボタンを押すと、お湯が出ます。', en: 'Press this button and hot water comes out.' },
      { ja: 'まっすぐ行くと、右に駅があります。', en: 'Go straight and the station is on your right.' },
      { ja: '春になると、桜が咲きます。', en: 'When spring comes, the cherry blossoms bloom.' },
      { ja: '私はコーヒーを飲むと、眠れなくなる。', en: 'Whenever I drink coffee, I can’t sleep.' },
    ],
    checks: [
      { type: 'mcq', prompt: '駅に＿＿、電話してください。', promptEn: 'Call me when you get to the station.', options: ['着くと', '着いたら', '着けば'], answer: 1, contrast: true, why: 'A request follows, so と and ば don’t work → たら.' },
      { type: 'mcq', prompt: 'この角を右に＿＿、郵便局が見えます。', promptEn: 'Turn right at this corner and you’ll see the post office.', options: ['曲がると', '曲がるなら', '曲がったのに'], answer: 0, why: 'Directions: do A and B is there → と.' },
      { type: 'fill', prompt: 'このボタンを押す＿＿、切符が出てきます。', promptEn: 'When you press this button, the ticket comes out.', accept: ['と'], why: 'Dictionary form + と for how a machine works.' },
      { type: 'fill', prompt: '朝ごはんを食べない＿＿、お昼まで元気が出ない。', promptEn: 'If I don’t eat breakfast, I have no energy until lunch.', accept: ['と'], why: 'A personal pattern that always happens → ない form + と.' },
      { type: 'transform', prompt: '春になる。桜が咲く。', instruction: 'Join with と (natural result).', accept: ['春になると、桜が咲く。', '春になると、桜が咲きます。'], why: 'Dictionary form + と + result.' },
    ],
    pretest: { en: 'If you press this button, hot water comes out.', accept: ['このボタンを押すと、お湯が出ます。', 'このボタンを押すと、お湯が出る。'] },
    sayPrompts: [
      { ja: '駅からあなたの家までの道を教えてください。', en: 'Give directions from the station to your home (〜と…).' },
      { ja: 'あなたは何をすると、元気になりますか。', en: 'What always cheers you up when you do it?' },
    ],
    detect: {
      uses: [/(?:[うくぐすつぬぶむる]|ない)と(?![思言考聞いおかきこも])/.source],
      mistakes: [
        { re: /(?:[うくぐすつぬぶむる]|ない)と、[^。！？]*(?:てください|ましょう|ませんか)/.source, note: 'と can’t be followed by a request or invitation. Use たら: 着いたら、電話してください.', sample: '駅に着くと、電話してください。' },
      ],
    },
    taeKim: tk('conditionals', 'Conditionals'),
  },
  {
    id: 'ja.g.ba', lang: 'ja', order: 802, level: 'N4', title: '〜ば',
    meaning: 'if (this condition is met)',
    formation: {
      rule: 'う-verbs: last sound → え-row + ば · る-verbs: る → れば · する → すれば · 来る → 来れば · い-adj: い → ければ (いい → よければ) · ない → なければ',
      examples: [{ from: '行く', to: '行けば' }, { from: '食べる', to: '食べれば' }, { from: '安い', to: '安ければ' }, { from: 'いい', to: 'よければ' }],
    },
    explanation: {
      en: 'ば states a condition: “if A, then B”. It focuses on what’s needed for the result, which makes it ideal for advice — 〜ばいい “you just need to…”, どうすればいい？ “what should I do?”. When the first half is an action, the second half usually can’t be a request, invitation or a past event (use たら). Watch the irregular いい → よければ.',
      jaEasy: '「ば」は「もし そうなら、こう なる」と いう 条件を 言います。「〜ばいい」で アドバイスが できます。「いい」は「よければ」に なります。',
    },
    contrasts: [
      { pattern: '〜たら', meaning: 'if / when — also for one-off events and past discoveries', note: '家に帰ったら荷物が届いていた — ば can’t do this.' },
      { pattern: '〜と', meaning: 'whenever — automatic result', note: '' },
    ],
    examples: [
      { ja: '急げば、電車に間に合いますよ。', en: 'If you hurry, you’ll make the train.' },
      { ja: '天気がよければ、ここから富士山が見えます。', en: 'If the weather’s good, you can see Mt Fuji from here.' },
      { ja: '分からなければ、いつでも聞いてください。', en: 'If you don’t understand, ask me any time.' },
      { ja: 'どこで乗り換えればいいですか。', en: 'Where should I change trains?' },
    ],
    checks: [
      { type: 'mcq', prompt: '安＿＿、買います。', promptEn: 'If it’s cheap, I’ll buy it.', options: ['ければ', 'いれば', 'くれば'], answer: 0, why: 'い-adjective: drop い, add ければ → 安ければ.' },
      { type: 'mcq', prompt: '天気が＿＿、明日はハイキングに行きます。', promptEn: 'If the weather’s good, we’ll go hiking tomorrow.', options: ['いければ', 'よければ', 'いいれば'], answer: 1, why: 'いい is irregular: よければ.' },
      { type: 'mcq', prompt: '家に＿＿、荷物が届いていた。', promptEn: 'When I got home, the package had arrived.', options: ['帰れば', '帰ったら', '帰るなら'], answer: 1, contrast: true, why: 'A one-time past discovery → たら. ば can’t describe what actually happened.' },
      { type: 'fill', prompt: '時間が＿＿、京都にも行きたいです。', promptEn: 'If I have time, I’d like to go to Kyoto too. (ば-form of ある)', accept: ['あれば', '有れば'], why: 'ある → あれば.' },
      { type: 'fill', prompt: 'この薬を＿＿、すぐ治りますよ。', promptEn: 'If you take this medicine, you’ll get better quickly. (ば-form of 飲む)', accept: ['飲めば', 'のめば'], why: '飲む → む becomes め + ば.' },
      { type: 'transform', prompt: '天気がいい。散歩しよう。', instruction: 'Join with ば: “If the weather’s good, let’s go for a walk.”', accept: ['天気がよければ、散歩しよう。', '天気が良ければ、散歩しよう。'], why: 'いい → よければ. After an adjective, ば can take “let’s”.' },
    ],
    pretest: { en: 'If you hurry, you’ll make the train.', accept: ['急げば、電車に間に合います。', '急げば、電車に間に合うよ。', '急げば電車に間に合いますよ。'] },
    sayPrompts: [
      { ja: '日本語が上手になりたい友だちに、アドバイスしてください。（〜ばいい）', en: 'Give advice to a friend who wants to get better at Japanese (〜ばいい).' },
      { ja: 'お金と時間があれば、何をしたいですか。', en: 'If you had the money and time, what would you like to do?' },
    ],
    detect: {
      uses: [/(?<!たと|例)[えけげせてねべめれ]ば(?![かっありら])/.source],
      mistakes: [
        { re: /いいければ/.source, note: 'いい is irregular: よければ.', sample: '天気がいいければ、行きます。' },
        { re: /(?:ある|いる|する|くる|来る|行く|見る|食べる|飲む)ば/.source, note: 'Change the verb’s ending: ある → あれば, 行く → 行けば, する → すれば.', sample: 'お金があるば、買います。' },
      ],
    },
    taeKim: tk('conditionals', 'Conditionals'),
  },
  {
    id: 'ja.g.tara', lang: 'ja', order: 803, level: 'N4', title: '〜たら',
    meaning: 'if / when (A happens, then B)',
    formation: {
      rule: 'past (た) form + ら · 行った → 行ったら · 安かった → 安かったら · 雨だった → 雨だったら · しなかった → しなかったら',
      examples: [{ from: '着く', to: '着いたら' }, { from: '雨', to: '雨だったら' }, { from: '暇', to: '暇だったら' }],
    },
    explanation: {
      en: 'たら is the most flexible “if / when”: A happens first, then B. Unlike と and ば, it works before requests, invitations and plans (着いたら連絡して), for one-time future events (“when I graduate…”), and for surprising discoveries in the past (家に帰ったら… “when I got home, …”). 〜たらどう？ makes a casual suggestion.',
      jaEasy: '「たら」は いちばん よく 使う 条件の 形です。前の ことが 起きてから、後ろの ことが 起きます。後ろに お願いや さそいも 使えます。過去の できごとで「びっくりした こと」も 言えます。',
    },
    contrasts: [
      { pattern: '〜なら', meaning: 'if (that’s the case) — advice about a topic', note: 'With なら, B can come before A: 行くなら、予約して.' },
      { pattern: '〜と', meaning: 'whenever — automatic result, no requests', note: '' },
    ],
    examples: [
      { ja: '駅に着いたら、電話してください。', en: 'Call me when you get to the station.' },
      { ja: '雨だったら、家で映画を見よう。', en: 'If it rains, let’s watch a movie at home.' },
      { ja: '窓を開けたら、雪が降っていた。', en: 'When I opened the window, it was snowing.' },
      { ja: '少し休んだらどうですか。', en: 'Why don’t you take a little rest?' },
    ],
    checks: [
      { type: 'mcq', prompt: '宿題が＿＿、遊びに行ってもいいよ。', promptEn: 'Once your homework’s done, you can go out and play.', options: ['終わると', '終わったら', '終わるなら'], answer: 1, why: 'First finish, then permission → たら. と can’t be followed by permission.' },
      { type: 'mcq', prompt: '大学を＿＿、日本で働きたいです。', promptEn: 'When I graduate from university, I want to work in Japan.', options: ['卒業したら', '卒業すると', '卒業すれば'], answer: 0, why: 'A one-time future event followed by a wish → たら.' },
      { type: 'mcq', prompt: '「来週、京都に行くんだ。」「京都に＿＿、新幹線が便利だよ。」', promptEn: '“I’m going to Kyoto next week.” “If you’re going to Kyoto, the shinkansen is the easiest way.”', options: ['行ったら', '行くなら', '行くと'], answer: 1, contrast: true, why: 'The advice (how to get there) applies before you go → なら. 行ったら would mean once you’re already in Kyoto.' },
      { type: 'fill', prompt: '家に＿＿、メールします。', promptEn: 'I’ll email you when I get home. (たら-form of 帰る)', accept: ['帰ったら', 'かえったら'], why: '帰る → 帰った → 帰ったら.' },
      { type: 'fill', prompt: 'もし明日雨＿＿、試合は中止です。', promptEn: 'If it rains tomorrow, the match is off. (たら-form after a noun)', accept: ['だったら'], why: 'Noun + だった + ら.' },
      { type: 'transform', prompt: '仕事が終わる。連絡するね。', instruction: 'Join with たら.', accept: ['仕事が終わったら、連絡するね。'], why: '終わる → 終わったら + plan.' },
    ],
    pretest: { en: 'Call me when you get to the station.', accept: ['駅に着いたら、電話してください。', '駅に着いたら電話して。', '駅に着いたら、電話してね。', '駅に着いたら、連絡してください。'] },
    sayPrompts: [
      { ja: '日本に行ったら、何をしたいですか。', en: 'When you go to Japan, what do you want to do?' },
      { ja: '宝くじが当たったら、どうしますか。', en: 'What would you do if you won the lottery?' },
    ],
    detect: {
      uses: [/(?:た|だ)ら(?![しずけだ])/.source],
      mistakes: [
        { re: /(?:[うくすむぶぬぐ]|る)たら(?![しずけ])/.source, note: 'たら attaches to the past form: 着く → 着いたら, 行く → 行ったら.', sample: '駅に着くたら、電話して。' },
        { re: /いいかったら/.source, note: 'いい is irregular: よかったら.', sample: 'いいかったら、一緒に行きませんか。' },
      ],
    },
    taeKim: tk('conditionals', 'Conditionals'),
  },
  {
    id: 'ja.g.nara', lang: 'ja', order: 804, level: 'N4', title: '〜なら',
    meaning: 'if (that’s the case) / if it’s… you want',
    formation: {
      rule: 'plain form / noun / な-adjective stem + なら (no だ before なら)',
      examples: [{ from: '行く', to: '行くなら' }, { from: 'ラーメン', to: 'ラーメンなら' }, { from: '好き', to: '好きなら' }, { from: '疲れている', to: '疲れているなら' }],
    },
    explanation: {
      en: 'なら picks up a topic or situation — often something the other person just said — and gives advice or an opinion about it: “if you’re going to…”, “if it’s ramen you want…”. The timing is different from たら: with なら, B can happen before A (日本に行くなら、春がいい / 飛行機に乗るなら、早めに空港へ). Nouns go straight before なら: never だなら.',
      jaEasy: '「なら」は、相手が 言った ことや その 場合に ついて、アドバイスや 意見を 言う ときに 使います。「行くなら、〜」の 後ろの ことは、行く 前でも いいです。名詞は「学生なら」で、「だ」は いりません。',
    },
    contrasts: [
      { pattern: '〜たら', meaning: 'when / after A happens', note: '空港に着いたら (after arriving) vs 空港に行くなら (if you’re going — before).' },
      { pattern: '〜ば', meaning: 'if (condition needed)', note: '' },
    ],
    examples: [
      { ja: '日本に行くなら、春がいいですよ。', en: 'If you’re going to Japan, spring is a good time.' },
      { ja: 'ラーメンなら、駅前の店が一番おいしい。', en: 'If it’s ramen you’re after, the place by the station is the best.' },
      { ja: '疲れているなら、今日は早く寝たほうがいいよ。', en: 'If you’re tired, you should go to bed early tonight.' },
      { ja: '時間がないなら、タクシーで行きましょう。', en: 'If we don’t have time, let’s take a taxi.' },
    ],
    checks: [
      { type: 'mcq', prompt: '「いい温泉、知らない？」「温泉＿＿、箱根がいいよ。」', promptEn: '“Know any good hot springs?” “If it’s hot springs, Hakone is great.”', options: ['なら', 'たら', 'ので'], answer: 0, why: 'Picking up the other person’s topic to give advice → noun + なら.' },
      { type: 'mcq', prompt: '飛行機に＿＿、早めに空港に行ったほうがいいですよ。', promptEn: 'If you’re taking a plane, you should get to the airport early.', options: ['乗ったら', '乗るなら', '乗ると'], answer: 1, why: 'Going to the airport comes before boarding → なら. 乗ったら would mean after boarding.' },
      { type: 'mcq', prompt: '空港に＿＿、まず両替しよう。', promptEn: 'When we get to the airport, let’s change money first.', options: ['着いたら', '着くなら', '着けば'], answer: 0, contrast: true, why: 'First arrive, then change money → たら.' },
      { type: 'fill', prompt: '寒い＿＿、エアコンをつけてもいいですよ。', promptEn: 'If you’re cold, feel free to turn on the air con.', accept: ['なら', 'のなら', 'んなら'], why: 'Responding to the situation (you look cold) → なら.' },
      { type: 'fill', prompt: '学生＿＿、入場料は半額です。', promptEn: 'If you’re a student, admission is half price. (noun + “if that’s the case”)', accept: ['なら', 'ならば'], why: 'Noun + なら, with no だ.' },
      { type: 'transform', prompt: '「ラーメンが食べたい。」→ 駅前の店がおすすめ', instruction: 'Reply: “If it’s ramen, I recommend the shop by the station.”', accept: ['ラーメンなら、駅前の店がおすすめです。', 'ラーメンなら、駅前の店がおすすめだよ。', 'ラーメンなら、駅前の店がおすすめ。'], why: 'Topic + なら + advice.' },
    ],
    pretest: { en: 'If you’re going to Japan, spring is good.', accept: ['日本に行くなら、春がいいですよ。', '日本に行くなら、春がいいです。', '日本に行くなら春がいいよ。'] },
    sayPrompts: [
      { ja: '友だちがあなたの国へ旅行します。アドバイスしてください。', en: 'A friend is visiting your country. Give them advice (〜なら…).' },
      { ja: 'おいしいものが食べたいなら、どこがいいですか。', en: 'If someone wants good food in your town, where should they go?' },
    ],
    detect: {
      uses: [/(?<!よう)なら(?![ずべいなうっ])/.source],
      mistakes: [
        { re: /だなら/.source, note: 'No だ before なら: 学生なら, 好きなら.', sample: '学生だなら、半額です。' },
      ],
    },
    taeKim: tk('conditionals', 'Conditionals'),
  },

  // ───────────── Expressing “must” / ok to do (〜ても) ─────────────
  {
    id: 'ja.g.temo', lang: 'ja', order: 901, level: 'N4', title: '〜ても',
    meaning: 'even if / even though / no matter how',
    formation: {
      rule: 'て-form + も · い-adj: 〜くても · noun / な-adj: 〜でも · question word + 〜ても (何回聞いても, いくら探しても)',
      examples: [{ from: '降る', to: '降っても' }, { from: '高い', to: '高くても' }, { from: '日曜日', to: '日曜日でも' }, { from: '何回聞く', to: '何回聞いても' }],
    },
    explanation: {
      en: 'ても means “even if / even though”: the second half stays true whatever happens in the first. It works for things that haven’t happened (雨が降っても行く), for facts, and with question words for “no matter how / how many times” (何回聞いても分からない). Compare のに, which only joins real facts and adds frustration, and てもいい, which gives permission.',
      jaEasy: '「ても」は「何が あっても、結果は かわらない」と いう ときに 使います。まだ 起きていない ことにも 使えます。「何回〜ても」「いくら〜ても」の 形も よく 使います。',
    },
    contrasts: [
      { pattern: '〜のに', meaning: 'even though — about real facts, with frustration', note: 'Can’t be used for “even if (it happens)”.' },
      { pattern: '〜たら', meaning: 'if / when', note: 'たら: B depends on A. ても: B happens regardless.' },
    ],
    examples: [
      { ja: '雨が降っても、明日は出かけます。', en: 'I’ll go out tomorrow even if it rains.' },
      { ja: 'この店は高くても、いつも混んでいる。', en: 'Even though this shop is expensive, it’s always busy.' },
      { ja: '何回聞いても、よく分からない。', en: 'No matter how many times I ask, I don’t really get it.' },
      { ja: '日曜日でも、このお店は開いています。', en: 'This shop is open even on Sundays.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'たくさん寝た＿＿、まだ眠い。', promptEn: 'I slept loads, and I’m still sleepy (so annoying).', options: ['のに', 'ても', 'たら'], answer: 0, contrast: true, why: 'After a past form (寝た), the frustrated “even though” is のに. ても would need 寝ても.' },
      { type: 'mcq', prompt: '＿＿、毎日運動します。', promptEn: 'I exercise every day, even when I’m busy.', options: ['忙しくても', '忙しいでも', '忙しいのに'], answer: 0, why: 'い-adjective: 忙しい → 忙しくても. のに can’t be followed by your own plan or habit.' },
      { type: 'fill', prompt: '何回＿＿、覚えられない。', promptEn: 'No matter how many times I read it, I can’t remember it. (読む)', accept: ['読んでも', 'よんでも'], why: '何回 + て-form + も: 読んでも.' },
      { type: 'fill', prompt: '日曜日＿＿、このお店は開いています。', promptEn: 'This shop is open even on Sundays.', accept: ['でも'], why: 'Noun + でも = “even (on)…”. 日曜日も would only mean “on Sundays too”.' },
      { type: 'transform', prompt: '雨が降る。試合はあります。', instruction: 'Join with ても: “Even if it rains, …”', accept: ['雨が降っても、試合はあります。'], why: '降る → 降って + も.' },
    ],
    pretest: { en: 'I’ll go even if it rains.', accept: ['雨が降っても行きます。', '雨が降っても行く。', '雨でも行きます。'] },
    sayPrompts: [
      { ja: '何があっても続けたいことは何ですか。', en: 'What do you want to keep doing no matter what?' },
      { ja: '何回練習しても、難しいことは何ですか。', en: 'What’s still hard for you, no matter how many times you practise?' },
    ],
    detect: {
      uses: [/(?<!^|[とう。、！？\s」])[てで]も(?!ら)/.source],
      mistakes: [
        { re: /(?:高|安|寒|暑|忙し|難し|おいし|遠|近|大き|小さ|楽し)いでも/.source, note: 'い-adjectives take くても: 高くても, 忙しくても.', sample: '高いでも買います。' },
        { re: /たても/.source, note: 'ても attaches to the て-form, not the past: 聞いても, not 聞いたても.', sample: '何回聞いたても分からない。' },
      ],
    },
    taeKim: tk('must', 'Expressing “must” or “have to”'),
  },

  // ───────────── Desire and suggestions ─────────────
  {
    id: 'ja.g.te-hoshii', lang: 'ja', order: 1001, level: 'N3', title: '〜てほしい',
    meaning: 'I want (someone) to do…',
    formation: {
      rule: 'person + に + て-form + ほしい · ないでほしい = I’d rather you didn’t…',
      examples: [{ from: '来る', to: '来てほしい' }, { from: '電話しない', to: '電話しないでほしい' }],
    },
    explanation: {
      en: 'たい is for what you want to do; てほしい is for what you want someone else to do. The person takes に: 友だちに来てほしい “I want my friend to come”. ないでほしい means “I’d rather you didn’t”. It’s quite direct, so to a superior use 〜ていただきたいのですが or a polite request instead. For wanting a thing, it’s just 〜がほしい.',
      jaEasy: '「たい」は 自分が したい こと、「てほしい」は ほかの 人に して もらいたい ことです。「友だちに 来てほしい」のように、人に「に」を 使います。',
    },
    contrasts: [
      { pattern: '〜たい', meaning: 'I want to (do it myself)', note: '' },
      { pattern: '〜てもらいたい', meaning: 'I’d like to have (someone) do', note: 'Very close; a little softer.' },
    ],
    examples: [
      { ja: '友だちに、日本へ遊びに来てほしい。', en: 'I want my friend to come and visit me in Japan.' },
      { ja: '子供には、自由に生きてほしいです。', en: 'I want my children to live freely.' },
      { ja: '夜遅くに電話しないでほしい。', en: 'I’d rather you didn’t call late at night.' },
      { ja: '誰かにこの荷物を運んでほしいな。', en: 'I wish someone would carry these bags for me.' },
    ],
    checks: [
      { type: 'mcq', prompt: '私は、彼に本当のことを＿＿。', promptEn: 'I want him to tell me the truth.', options: ['言ってほしい', '言いたい', '言ってあげたい'], answer: 0, why: 'Someone else does it → て-form + ほしい, with the person marked by に.' },
      { type: 'mcq', prompt: '週末は、家でゆっくり＿＿。', promptEn: 'At the weekend I want to relax at home.', options: ['休みたい', '休んでほしい', '休ませたい'], answer: 0, contrast: true, why: 'You want to do it yourself → たい.' },
      { type: 'fill', prompt: '彼女に、もっと連絡して＿＿。', promptEn: 'I want my girlfriend to get in touch more.', accept: ['ほしい', '欲しい', 'ほしいです', 'ほしいな'], why: 'person に + て-form + ほしい.' },
      { type: 'fill', prompt: '煙が苦手なので、ここでタバコを＿＿ほしい。', promptEn: 'I can’t stand smoke, so I’d rather people didn’t smoke here. (吸う)', accept: ['吸わないで', 'すわないで'], why: 'ない form + で + ほしい.' },
      { type: 'transform', prompt: '先生がもう一度説明する。', instruction: 'Say you want the teacher to explain once more (〜てほしいです).', accept: ['先生にもう一度説明してほしいです。'], why: 'The teacher takes に: 先生に説明してほしい.' },
    ],
    pretest: { en: 'I want my friend to come to Japan.', accept: ['友だちに日本に来てほしい。', '友だちに日本へ来てほしいです。', '友達に日本に来てほしいです。', '友だちに日本に来てほしいです。'] },
    sayPrompts: [
      { ja: '家族や友だちに、してほしいことは何ですか。', en: 'What would you like your family or friends to do?' },
      { ja: 'ほかの人に、してほしくないことは何ですか。', en: 'What would you rather other people didn’t do?' },
    ],
    detect: {
      uses: [/[てで](?:ほし|欲し)/.source],
      mistakes: [
        { re: /ないてほし/.source, note: 'The negative is ないで + ほしい: 電話しないでほしい.', sample: '夜は電話しないてほしい。' },
      ],
    },
    taeKim: tk('desire', 'Desire and Suggestions'),
  },
  {
    id: 'ja.g.ba-yokatta', lang: 'ja', order: 1002, level: 'N3', title: '〜ばよかった・〜ばいい',
    meaning: 'I should have… / all you need to do is…',
    formation: {
      rule: 'ば-form + よかった (regret) · なければよかった (shouldn’t have) · ば-form + いい (advice) · たら works too: 〜たらよかった, 〜たらいい',
      examples: [{ from: '出る', to: '出ればよかった' }, { from: '言わない', to: '言わなければよかった' }, { from: '行く', to: 'どう行けばいい？' }],
    },
    explanation: {
      en: 'ばよかった looks back with regret: “if I had…, it would have been good” — “I should have…”. なければよかった is “I shouldn’t have…”. Looking forward, ばいい gives simple advice or asks for it: どうすればいいですか “What should I do?”, 駅で聞けばいい “you just need to ask at the station”. たら works the same way (〜たらよかった, 〜たらいい).',
      jaEasy: '「〜ばよかった」は「すれば よかったのに、しなかった」と いう こうかいです。「〜ばいい」は アドバイスです。「どうすればいいですか」と 聞く ことも できます。',
    },
    contrasts: [
      { pattern: '〜ほうがいい', meaning: 'you’d better — stronger advice', note: '' },
      { pattern: '〜べきだった', meaning: 'ought to have — moral duty', note: 'ばよかった is more personal regret.' },
    ],
    examples: [
      { ja: 'もっと早く家を出ればよかった。', en: 'I should have left home earlier.' },
      { ja: 'あんなこと、言わなければよかった。', en: 'I shouldn’t have said that.' },
      { ja: '傘を持ってくればよかったなあ。', en: 'I wish I’d brought an umbrella.' },
      { ja: '駅までどう行けばいいですか。', en: 'How do I get to the station?' },
    ],
    checks: [
      { type: 'mcq', prompt: '雨だ。傘を＿＿。', promptEn: 'It’s raining. I should have brought an umbrella.', options: ['持ってくればよかった', '持ってこなければよかった', '持ってきたほうがいい'], answer: 0, why: 'Regret about something you didn’t do → ば-form + よかった.' },
      { type: 'mcq', prompt: 'ケーキを三つも食べて、お腹が痛い。＿＿。', promptEn: 'I ate three pieces of cake and my stomach hurts. I shouldn’t have eaten so much.', options: ['食べればよかった', 'あんなに食べなければよかった', '食べたらいい'], answer: 1, why: 'Regret about something you did → なければよかった.' },
      { type: 'fill', prompt: '試験に落ちた。もっと勉強＿＿よかった。', promptEn: 'I failed the exam. I should have studied more.', accept: ['すれば', 'したら', 'しておけば', 'しておいたら'], why: 'する → すれば (or したら) + よかった.' },
      { type: 'fill', prompt: '新宿駅へは、何番線に乗れ＿＿いいですか。', promptEn: 'Which platform should I take for Shinjuku?', accept: ['ば'], why: '乗る → 乗れば + いい: asking for advice.' },
      { type: 'transform', prompt: 'もっと早く起きなかった。', instruction: 'Say “I should have got up earlier.” (〜ばよかった)', accept: ['もっと早く起きればよかった。', 'もっと早く起きたらよかった。'], why: '起きる → 起きれば + よかった.' },
    ],
    pretest: { en: 'I should have left home earlier.', accept: ['もっと早く家を出ればよかった。', 'もっと早く家を出たらよかった。', '早く家を出ればよかった。'] },
    sayPrompts: [
      { ja: '最近、「〜ばよかった」と思ったことはありますか。', en: 'Is there something recently you wish you had (or hadn’t) done?' },
      { ja: '日本語がうまく話せない時は、どうすればいいと思いますか。', en: 'What do you think you should do when you can’t speak Japanese well?' },
    ],
    detect: {
      uses: [/(?:ば|たら)(?:よかっ|良かっ|いい|良い|よろし)/.source],
      mistakes: [
        { re: /(?:ある|いる|する|くる|来る|行く|見る|食べる|飲む|出る)ばよかっ/.source, note: 'Change the verb’s ending first: 行く → 行けば, する → すれば, 出る → 出れば.', sample: 'もっと早く行くばよかった。' },
      ],
    },
    taeKim: tk('desire', 'Desire and Suggestions'),
  },

  // ───────────── Acting on relative clauses (quotes, と思う) ─────────────
  {
    id: 'ja.g.you-to-omou', lang: 'ja', order: 1101, level: 'N4', title: '〜ようと思う',
    meaning: 'I think I’ll… — an intention formed now',
    formation: {
      rule: 'volitional + と思う · る-verbs: る → よう (寝よう) · う-verbs: last sound → お-row + う (行こう, 話そう, 会おう, 帰ろう) · する → しよう · 来る → 来よう (こよう) · と思っている = I’ve been thinking of',
      examples: [{ from: '寝る', to: '寝ようと思う' }, { from: '行く', to: '行こうと思う' }, { from: '会う', to: '会おうと思う' }, { from: 'する', to: 'しようと思う' }],
    },
    explanation: {
      en: 'Volitional + と思う tells someone what you’ve decided, or are thinking of doing: 今日は早く寝ようと思う “I think I’ll go to bed early”. と思っている suggests the idea has been on your mind for a while. It’s softer than つもり (a firm plan made earlier) and different from たい, which is only a wish — nothing is decided.',
      jaEasy: '「〜ようと思う」は、これから する ことを 決めた ときや 考えている ときに 使います。「〜たい」は ただの 気持ちです。「つもり」は もっと はっきりした 予定です。',
    },
    contrasts: [
      { pattern: '〜たい', meaning: 'want to — a wish, nothing decided', note: '' },
      { pattern: '〜つもり', meaning: 'intend to — a firm plan, decided earlier', note: '' },
    ],
    examples: [
      { ja: '疲れたので、今日は早く寝ようと思います。', en: 'I’m tired, so I think I’ll go to bed early today.' },
      { ja: '冬休みは実家に帰ろうと思っています。', en: 'I’m thinking of going back to my parents’ over the winter break.' },
      { ja: '毎日少し日本語を話そうと思う。', en: 'I think I’ll speak a little Japanese every day.' },
      { ja: '来年、日本で働こうと思っています。', en: 'I’m thinking of working in Japan next year.' },
    ],
    checks: [
      { type: 'mcq', prompt: '天気がいいから、今日は学校まで＿＿。', promptEn: 'The weather’s nice, so I think I’ll walk to school today.', options: ['歩きたいです', '歩こうと思います', '歩くつもりでした'], answer: 1, why: 'A decision made on the spot → 〜ようと思う. たい is only a wish; つもりでした is a past plan.' },
      { type: 'mcq', prompt: '今晩は早く＿＿と思います。', promptEn: 'I think I’ll go to bed early tonight.', options: ['寝よう', '寝ろう', '寝るよう'], answer: 0, why: '寝る is a る-verb: drop る, add よう → 寝よう.' },
      { type: 'mcq', prompt: '一度でいいから、宇宙に＿＿。', promptEn: 'Just once, I’d love to go to space. (a dream, not a plan)', options: ['行きたい', '行こうと思っている', '行くつもりだ'], answer: 0, contrast: true, why: 'A dream with nothing decided → たい.' },
      { type: 'fill', prompt: '週末は友だちに＿＿と思っています。', promptEn: 'I’m thinking of meeting up with friends at the weekend. (会う)', accept: ['会おう', 'あおう'], why: '会う → 会おう: う becomes おう.' },
      { type: 'fill', prompt: '来年は、毎日日記を＿＿と思う。', promptEn: 'I think I’ll keep a diary every day next year. (つける)', accept: ['つけよう', '付けよう'], why: 'つける is a る-verb → つけよう.' },
      { type: 'transform', prompt: '来年、日本に行く。', instruction: 'Make it an intention (〜ようと思います).', accept: ['来年、日本に行こうと思います。'], why: '行く → 行こう + と思います.' },
    ],
    pretest: { en: 'I’m tired, so I think I’ll go to bed early tonight.', accept: ['疲れたので、今晩は早く寝ようと思います。', '疲れたから、今晩は早く寝ようと思います。', '疲れたので、今夜は早く寝ようと思います。', '疲れたから、今日は早く寝ようと思う。'] },
    sayPrompts: [
      { ja: '冬休みに何をしようと思っていますか。', en: 'What are you thinking of doing over winter break?' },
      { ja: '今週末、何をしようと思いますか。', en: 'What do you think you’ll do this weekend?' },
    ],
    detect: {
      uses: [/(?:[おこごそとのぼもろ]う|よう)と(?:思|おも)/.source],
      mistakes: [
        { re: /[うくすつぬむぶぐる]ようと(?:思|おも)/.source, note: 'The volitional replaces the dictionary ending: 見る → 見よう, する → しよう, 行く → 行こう.', sample: '映画を見るようと思います。' },
        { re: /[べけせねめれえてげみきびりしちじ寝見来]よと(?:思|おも)/.source, note: 'The volitional ends in う: 食べよう, not 食べよ.', sample: '晩ごはんはカレーを食べよと思う。' },
      ],
    },
    taeKim: tk('actionclause', 'Acting on relative clauses'),
  },
  {
    id: 'ja.g.tsumori', lang: 'ja', order: 1102, level: 'N4', title: '〜つもり',
    meaning: 'intend to / plan to (already decided)',
    formation: {
      rule: 'dictionary / ない form + つもりだ · つもりはない = no intention at all · た-form + つもり = I thought I had…',
      examples: [{ from: '旅行する', to: '旅行するつもりだ' }, { from: '飲まない', to: '飲まないつもりだ' }, { from: '閉めた', to: '閉めたつもりだった' }],
    },
    explanation: {
      en: 'つもり states a plan you’ve already made: 夏は北海道を旅行するつもりです. It sounds firmer than ようと思う, so it doesn’t fit a decision you make on the spot. つもりはない is a strong “I have no intention of…”. With the past form it means “I thought I had (but…)”: 鍵をかけたつもりだった. Avoid asking a superior 〜つもりですか — it can sound blunt.',
      jaEasy: '「つもり」は 前から 決めている 予定です。「つもりはない」は「ぜったい しない」と いう いみです。「〜たつもり」は「したと 思っていたけど、じつは…」です。',
    },
    contrasts: [
      { pattern: '〜ようと思う', meaning: 'I think I’ll — softer, can be decided just now', note: '' },
      { pattern: '〜予定だ', meaning: 'it’s scheduled', note: 'More official; fixed plans and timetables.' },
    ],
    examples: [
      { ja: '夏休みは、北海道を旅行するつもりです。', en: 'I plan to travel around Hokkaido over the summer holidays.' },
      { ja: '今日は飲まないつもりだったのに、飲んでしまった。', en: 'I meant not to drink today, but I ended up drinking.' },
      { ja: '会社を辞めるつもりはありません。', en: 'I have no intention of quitting the company.' },
      { ja: '鍵をかけたつもりだったけど、かかっていなかった。', en: 'I thought I’d locked it, but it wasn’t locked.' },
    ],
    checks: [
      { type: 'mcq', prompt: '仕事は大変だけど、辞める＿＿。', promptEn: 'Work is tough, but I have no intention of quitting.', options: ['つもりはない', 'つもりだった', 'ようだ'], answer: 0, why: '“No intention at all” → つもりはない.' },
      { type: 'mcq', prompt: 'あ、いい天気！今日は洗濯＿＿。', promptEn: 'Oh, nice weather! I think I’ll do the laundry today. (decided just now)', options: ['しようと思う', 'するつもりだ', 'したつもりだ'], answer: 0, contrast: true, why: 'A decision made on the spot → ようと思う. つもり suggests a plan made earlier.' },
      { type: 'fill', prompt: '彼を傷つける＿＿はなかったんです。', promptEn: 'I didn’t mean to hurt him.', accept: ['つもり'], why: 'つもりはなかった = “I had no intention of / didn’t mean to”.' },
      { type: 'fill', prompt: '電気を消した＿＿だったけど、ついていた。', promptEn: 'I thought I’d turned the light off, but it was on.', accept: ['つもり'], why: 'Past + つもりだった = “I thought I had”.' },
      { type: 'transform', prompt: '今年は、お酒を飲まない。', instruction: 'Say this is your plan (〜つもりです).', accept: ['今年は、お酒を飲まないつもりです。'], why: 'ない form + つもりです.' },
    ],
    pretest: { en: 'I plan to travel around Hokkaido this summer.', accept: ['今年の夏は、北海道を旅行するつもりです。', '夏は北海道を旅行するつもりです。', 'この夏、北海道を旅行するつもりです。', '夏に北海道を旅行するつもりだ。'] },
    sayPrompts: [
      { ja: '来年、何をするつもりですか。', en: 'What do you plan to do next year?' },
      { ja: '絶対にするつもりがないことは何ですか。', en: 'What do you have absolutely no intention of doing?' },
    ],
    detect: {
      uses: [/つもり/.source],
      mistakes: [
        { re: /(?:[うくすつぬむぶぐる]|ない|た)のつもり/.source, note: 'Verbs go straight before つもり, with no の: 行くつもり.', sample: '来年、日本に行くのつもりです。' },
        { re: /たいつもり/.source, note: 'つもり follows the plain verb, not たい: 行くつもり.', sample: '夏は海に行きたいつもりです。' },
      ],
    },
    taeKim: null,
  },

  // ───────────── Defining and describing ─────────────
  {
    id: 'ja.g.to-iu', lang: 'ja', order: 1201, level: 'N3', title: '〜という・〜ということ',
    meaning: 'called… / that… / it means that…',
    formation: {
      rule: 'name or sentence + という + noun · sentence + ということ (the fact that / it means that) · casual: って / っていう',
      examples: [{ from: '「さくら」・店', to: '「さくら」という店' }, { from: '休みだ・メール', to: '休みだというメール' }, { from: '来られない', to: '来られないということ' }],
    },
    explanation: {
      en: 'という links a name or a piece of content to a noun: 「さくら」という店 “a shop called Sakura”, 明日は休みだというメール “an email saying tomorrow’s off”. ということ turns a sentence into “the fact that…”, or explains what something means: つまり、来られないということですね “So that means you can’t come?”. In casual speech っていう often replaces it.',
      jaEasy: '「という」は 名前や 話の 中身を 名詞に つなげます。「〜ということ」は「つまり〜と いう いみ」を 言ったり、文を 名詞のように したり する ときに 使います。友だちとは「っていう」も 使います。',
    },
    contrasts: [
      { pattern: '〜と言う', meaning: 'to say — quoting what someone said', note: '田中さんは来ないと言った.' },
      { pattern: '〜のような', meaning: 'like…', note: 'A comparison, not a name.' },
    ],
    examples: [
      { ja: '「さくら」という店で、ラーメンを食べました。', en: 'I had ramen at a place called Sakura.' },
      { ja: '明日の授業は休みだというメールが来た。', en: 'I got an email saying tomorrow’s class is cancelled.' },
      { ja: '田中さんという人から電話がありました。', en: 'There was a call from someone called Tanaka.' },
      { ja: '一人で旅行するということは、全部自分で決めるということだ。', en: 'Travelling alone means deciding everything yourself.' },
    ],
    checks: [
      { type: 'mcq', prompt: '昨日、「ひかり」＿＿新幹線に乗りました。', promptEn: 'Yesterday I rode a shinkansen called Hikari.', options: ['という', 'として', 'にとって'], answer: 0, why: 'Name + という + noun = “a … called …”.' },
      { type: 'mcq', prompt: '「明日は来られない」…つまり、明日は休む＿＿ですね。', promptEn: '“I can’t come tomorrow” — so that means you’re taking tomorrow off, right?', options: ['ということ', 'というもの', 'ところ'], answer: 0, why: 'Explaining what something means → ということ.' },
      { type: 'fill', prompt: '山田さん＿＿人から電話がありました。', promptEn: 'There was a call from someone called Yamada.', accept: ['という', 'っていう', 'と言う'], why: 'Name + という + 人.' },
      { type: 'fill', prompt: '日本語が話せる＿＿ことは、仕事に役に立つ。', promptEn: 'Being able to speak Japanese is useful for work.', accept: ['という', 'っていう'], why: 'Sentence + ということ = “the fact that…” (casual: っていうこと).' },
      { type: 'transform', prompt: '駅の近くに店がある。店の名前は「たぬき」だ。', instruction: 'Join into one sentence with という: “There’s a shop called Tanuki near the station.”', accept: ['駅の近くに「たぬき」という店がある。', '駅の近くに「たぬき」という店があります。'], why: '「たぬき」という店.' },
    ],
    pretest: { en: 'I ate at a restaurant called Sakura.', accept: ['「さくら」というレストランで食べました。', '「さくら」という店で食べました。', 'さくらという店で食べた。'] },
    sayPrompts: [
      { ja: 'あなたの好きな店や場所の名前を教えてください。（〜という）', en: 'Tell me about a favourite shop or place, giving its name (〜という).' },
      { ja: '日本語を勉強するということは、あなたにとってどういうことですか。', en: 'What does studying Japanese mean to you?' },
    ],
    detect: {
      uses: [/と(?:いう|言う)|っていう|って言う/.source],
      mistakes: [
        { re: /(?:静か|好き|有名|大切|元気|便利|きれい)なという/.source, note: 'Before という, な-adjectives take だ: 有名だという.', sample: 'ここは有名なという話です。' },
      ],
    },
    taeKim: tk('define', 'Defining and Describing'),
  },

  // ───────────── Trying or attempting ─────────────
  {
    id: 'ja.g.te-miru', lang: 'ja', order: 1301, level: 'N4', title: '〜てみる',
    meaning: 'try doing (and see what it’s like)',
    formation: {
      rule: 'て-form + みる (usually written in kana) · 〜てみたい · 〜てみて · 〜てみようと思う',
      examples: [{ from: '食べる', to: '食べてみる' }, { from: '着る', to: '着てみたい' }, { from: '聞く', to: '聞いてみて' }],
    },
    explanation: {
      en: 'てみる means trying something to find out what it’s like: 食べてみる “try eating it (and see)”. It’s everywhere in suggestions (聞いてみて！), plans (〜てみようと思う) and wishes (〜てみたい). In shops, 着てみてもいいですか asks to try something on. It isn’t “try hard to” — for an attempt that may fail, use 〜ようとする.',
      jaEasy: '「てみる」は、どんな かんじか 知る ために ためしに する ことです。「〜てみたい」「〜てみて」「〜てみてもいいですか」の 形で よく 使います。',
    },
    contrasts: [
      { pattern: '〜ようとする', meaning: 'try to / be about to — an attempt', note: 'Often the action didn’t happen or failed.' },
      { pattern: '〜ておく', meaning: 'do in advance', note: '' },
    ],
    examples: [
      { ja: 'この服、着てみてもいいですか。', en: 'Can I try this on?' },
      { ja: '一度、富士山に登ってみたいです。', en: 'I’d like to try climbing Mt Fuji once.' },
      { ja: '分からなかったら、駅員さんに聞いてみて。', en: 'If you’re not sure, try asking a station attendant.' },
      { ja: '初めて納豆を食べてみたけど、意外とおいしかった。', en: 'I tried natto for the first time, and it was surprisingly good.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'すみません、この靴、＿＿もいいですか。', promptEn: 'Excuse me, can I try these shoes on?', options: ['履いてみて', '履こうとして', '履いておいて'], answer: 0, why: 'Trying something on to see → てみる.' },
      { type: 'mcq', prompt: '寝＿＿とき、電話が鳴った。', promptEn: 'Just as I was about to fall asleep, the phone rang.', options: ['てみた', 'ようとした', 'ておいた'], answer: 1, contrast: true, why: 'The moment just before an action → ようとする.' },
      { type: 'fill', prompt: 'このラーメン、おいしいよ。食べて＿＿。', promptEn: 'This ramen is great. Try it!', accept: ['みて', '見て'], why: 'Suggestion: て-form + みて.' },
      { type: 'fill', prompt: '一度、着物を着て＿＿です。', promptEn: 'I’d like to try wearing a kimono once.', accept: ['みたい', '見たい'], why: 'てみる + たい = “I’d like to try…”.' },
      { type: 'transform', prompt: '日本の新幹線に乗る。', instruction: 'Say you’d like to try it (〜てみたいです).', accept: ['日本の新幹線に乗ってみたいです。'], why: '乗る → 乗って + みたいです.' },
    ],
    pretest: { en: 'Can I try this on?', accept: ['これ、着てみてもいいですか。', 'これを着てみてもいいですか。', 'この服、着てみてもいいですか。', '着てみてもいいですか。'] },
    sayPrompts: [
      { ja: '日本で何をしてみたいですか。', en: 'What would you like to try doing in Japan?' },
      { ja: '最近、初めてやってみたことは何ですか。', en: 'What’s something you tried for the first time recently?' },
    ],
    detect: {
      uses: [/[てで](?:み|見)(?:る|た|て|よ|ま|な|れ|ろ)/.source],
      mistakes: [
        { re: /(?:行きて|書きて|飲みて|聞きて|買いて|待ちて|乗りて)み/.source, note: 'Use the proper て-form: 行って, 書いて, 飲んで, 聞いて, 買って, 待って, 乗って.', sample: '日本酒を飲みてみたい。' },
      ],
    },
    taeKim: tk('try', 'Trying or attempting something'),
  },
  {
    id: 'ja.g.you-to-suru', lang: 'ja', order: 1302, level: 'N3', title: '〜ようとする',
    meaning: 'try to / be just about to (do)',
    formation: {
      rule: 'volitional + とする · ようとした時 / ようとしたら = just as I was about to · ようとしない = won’t (even try)',
      examples: [{ from: '出る', to: '出ようとした時' }, { from: '思い出す', to: '思い出そうとする' }, { from: '勉強する', to: '勉強しようとしない' }],
    },
    explanation: {
      en: 'Volitional + とする describes an attempt, or the moment just before an action: 家を出ようとした時 “just as I was about to leave”. It often hints the action failed or got interrupted. ようとしない means someone won’t even try: 息子は勉強しようとしない. Compare てみる, where you actually do something to see how it goes.',
      jaEasy: '「〜ようとする」は、何かを する 直前や、しようと がんばる ことです。うまく いかなかった ときに よく 使います。「〜ようとしない」は「ぜんぜん しない」です。',
    },
    contrasts: [
      { pattern: '〜てみる', meaning: 'try (actually do it and see)', note: '' },
      { pattern: '〜ところ', meaning: 'about to / just did', note: 'ところ pins the moment; ようとする stresses the attempt.' },
    ],
    examples: [
      { ja: '家を出ようとした時、雨が降ってきた。', en: 'Just as I was about to leave the house, it started raining.' },
      { ja: '何度も思い出そうとしたけど、名前が出てこなかった。', en: 'I tried again and again to remember, but the name wouldn’t come.' },
      { ja: '息子は全然勉強しようとしない。', en: 'My son won’t even try to study.' },
      { ja: '電車に乗ろうとしたら、ドアが閉まってしまった。', en: 'Just as I was about to get on the train, the doors closed.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'お風呂に＿＿時、電話が鳴った。', promptEn: 'Just as I was about to get in the bath, the phone rang.', options: ['入ろうとした', '入ってみた', '入っておいた'], answer: 0, why: 'The moment just before → ようとした時.' },
      { type: 'mcq', prompt: 'このお菓子、初めて＿＿けど、おいしかった。', promptEn: 'I tried this snack for the first time, and it was good.', options: ['食べようとした', '食べてみた', '食べておいた'], answer: 1, contrast: true, why: 'You actually ate it to see → てみた.' },
      { type: 'fill', prompt: '彼はいくら聞いても、本当のことを＿＿としない。', promptEn: 'No matter how much I ask, he won’t tell me the truth. (言う)', accept: ['言おう', 'いおう'], why: '言う → 言おう + としない.' },
      { type: 'fill', prompt: '家を＿＿としたら、友だちが来た。', promptEn: 'Just as I was about to leave the house, a friend came over. (出る)', accept: ['出よう', 'でよう'], why: '出る → 出よう + としたら.' },
      { type: 'transform', prompt: '寝る。その時、地震があった。', instruction: 'Join: “Just as I was about to go to sleep, there was an earthquake.”', accept: ['寝ようとした時、地震があった。', '寝ようとしたとき、地震があった。', '寝ようとしたら、地震があった。'], why: '寝る → 寝よう + とした時.' },
    ],
    pretest: { en: 'Just as I was about to leave the house, it started raining.', accept: ['家を出ようとした時、雨が降ってきた。', '家を出ようとしたら、雨が降ってきた。', '家を出ようとしたとき、雨が降り出した。', '家を出ようとした時、雨が降り始めた。'] },
    sayPrompts: [
      { ja: '何かをしようとした時に、困ったことが起きた経験はありますか。', en: 'Has something gone wrong just as you were about to do something?' },
      { ja: 'あなたの家族や友だちが、しようとしないことは何ですか。', en: 'What does someone you know refuse to even try?' },
    ],
    detect: {
      uses: [/(?:[おこごそとのぼもろ]う|よう)と(?:し|す|せ|さ)/.source],
      mistakes: [
        { re: /[うくすつぬむぶぐる]ようとし/.source, note: 'Use the volitional: 寝る → 寝よう, 行く → 行こう.', sample: '寝るようとした時、電話が鳴った。' },
      ],
    },
    taeKim: tk('try', 'Trying or attempting something'),
  },

  // ───────────── Giving and receiving ─────────────
  {
    id: 'ja.g.te-morau', lang: 'ja', order: 1401, level: 'N4', title: '〜てあげる・〜てくれる・〜てもらう',
    meaning: 'do (a favour) for someone / someone does it for me / I get someone to do',
    formation: {
      rule: 'て-form + あげる (I/we → others) · くれる (others → me/us; giver が) · もらう (I receive; giver に) · polite: さしあげる · くださる · いただく',
      examples: [{ from: '手伝う', to: '手伝ってくれた' }, { from: '撮る', to: '撮ってもらった' }, { from: '教える', to: '教えてあげた' }],
    },
    explanation: {
      en: 'These show who benefits. てあげる: you (or someone) do a favour for someone else. てくれる: someone does a favour for you or your side — the giver is the subject (友だちが手伝ってくれた). てもらう: you receive the favour; the giver takes に (友だちに手伝ってもらった). Both mean “my friend helped me”. Saying 〜てあげる straight to someone can sound condescending.',
      jaEasy: '「てあげる」は 私が ほかの 人の ために する こと。「てくれる」は ほかの 人が 私の ために して くれる こと。「てもらう」は 私が ほかの 人に して もらう ことです。',
    },
    contrasts: [
      { pattern: '〜てくれる', meaning: 'giver が … てくれる', note: '友だちが送ってくれた.' },
      { pattern: '〜てもらう', meaning: 'giver に … てもらう', note: '友だちに送ってもらった.' },
    ],
    examples: [
      { ja: '友だちが駅まで送ってくれました。', en: 'My friend took me to the station.' },
      { ja: '店員さんに写真を撮ってもらいました。', en: 'I had a shop assistant take my photo.' },
      { ja: '妹に宿題を教えてあげた。', en: 'I helped my little sister with her homework.' },
      { ja: '道に迷った時、おばあさんが案内してくれた。', en: 'When I got lost, an old lady showed me the way.' },
    ],
    checks: [
      { type: 'mcq', prompt: '昨日、田中さんが引っ越しを手伝って＿＿。', promptEn: 'Yesterday, Tanaka helped me move.', options: ['くれました', 'もらいました', 'あげました'], answer: 0, why: 'The giver (田中さんが) is the subject and I benefit → くれる.' },
      { type: 'mcq', prompt: '私は友だちに写真を撮って＿＿。', promptEn: 'I had my friend take my photo.', options: ['くれた', 'もらった', 'あげた'], answer: 1, why: '私は + giver に → もらう.' },
      { type: 'fill', prompt: '弟の宿題を手伝って＿＿。', promptEn: 'I helped my little brother with his homework.', accept: ['あげた', 'あげました'], why: 'I do a favour for someone → てあげる.' },
      { type: 'fill', prompt: '道に迷った時、知らない人が案内して＿＿。', promptEn: 'When I got lost, a stranger showed me the way.', accept: ['くれた', 'くれました'], why: 'Someone did it for me (giver が) → てくれる.' },
      { type: 'transform', prompt: '友だちが写真を撮ってくれた。', instruction: 'Rewrite from your side with もらう: “I had my friend take a photo.”', accept: ['友だちに写真を撮ってもらった。', '私は友だちに写真を撮ってもらった。'], why: 'くれる (giver が) ⇄ もらう (giver に).' },
    ],
    pretest: { en: 'My friend helped me with my homework.', accept: ['友だちが宿題を手伝ってくれた。', '友だちに宿題を手伝ってもらった。', '友だちが宿題を手伝ってくれました。', '友だちに宿題を手伝ってもらいました。'] },
    sayPrompts: [
      { ja: '最近、誰かが何かをしてくれましたか。', en: 'Has someone done something for you recently?' },
      { ja: '友だちに何をしてあげたことがありますか。', en: 'What have you done for a friend?' },
    ],
    detect: {
      uses: [/[てで](?:あげ|上げ|くれ|もら|さしあげ|差し上げ|くださ|下さ|いただ|頂)/.source],
      mistakes: [
        { re: /(?:私|僕|わたし|ぼく)は[^。、がも]{0,8}に[^。]{0,12}[てで]くれ/.source, note: 'With 私は … に, use もらう (友だちに手伝ってもらった) — or make the giver the subject: 友だちが手伝ってくれた.', sample: '私は友だちに手伝ってくれた。' },
      ],
    },
    taeKim: tk('favors', 'Giving and Receiving'),
  },
  {
    id: 'ja.g.te-itadakemasenka', lang: 'ja', order: 1402, level: 'N3', title: '〜てもらえませんか・〜ていただけませんか',
    meaning: 'could you (please)…? — soft, polite requests',
    formation: {
      rule: 'て-form + くれる？ (friends) → くれませんか → もらえませんか → いただけませんか (most polite)',
      examples: [{ from: '撮る', to: '撮っていただけませんか' }, { from: '話す', to: '話してもらえませんか' }, { from: '手伝う', to: '手伝ってくれる？' }],
    },
    explanation: {
      en: 'Asking “could I receive the favour of…?” is softer than 〜てください. Politeness rises in steps: 〜てくれる？ (friends) → 〜てくれませんか → 〜てもらえませんか → 〜ていただけませんか (strangers, staff, superiors). The negative question (ませんか) sounds softer than ますか. Starting with すみません、… or 〜んですが makes it gentler still.',
      jaEasy: '「〜ていただけませんか」は とても ていねいな お願いです。友だちには「〜てくれる？」、知らない 人や 目上の 人には「〜てもらえませんか」「〜ていただけませんか」を 使います。',
    },
    contrasts: [
      { pattern: '〜てください', meaning: 'please do — a direct request', note: 'Fine, but more like an instruction.' },
      { pattern: '〜させていただけませんか', meaning: 'could you let me…?', note: 'Asking permission for your own action.' },
    ],
    examples: [
      { ja: 'すみません、写真を撮っていただけませんか。', en: 'Excuse me, could you take our picture?' },
      { ja: 'もう少しゆっくり話してもらえませんか。', en: 'Could you speak a little more slowly?' },
      { ja: 'チェックインの前に、荷物を預かっていただけませんか。', en: 'Could you keep my bags before check-in?' },
      { ja: 'ちょっと手伝ってくれる？', en: 'Can you give me a hand?' },
    ],
    checks: [
      { type: 'mcq', prompt: '（ホテルのフロントで）チェックインの前に、荷物を＿＿。', promptEn: '(At the front desk) Could you keep my bags before check-in?', options: ['預かっていただけませんか', '預けていただけませんか', '預かってあげませんか'], answer: 0, why: 'The staff keep (預かる) the bags; you leave (預ける) them. Polite request → 預かっていただけませんか.' },
      { type: 'mcq', prompt: '（友だちに）ねえ、ちょっと＿＿？', promptEn: '(To a friend) Hey, can you help me for a sec?', options: ['手伝ってくれる', '手伝っていただけませんか', '手伝ってあげる'], answer: 0, why: 'Casual request to a friend → 〜てくれる？' },
      { type: 'fill', prompt: 'すみません、もう少しゆっくり話して＿＿。', promptEn: 'Excuse me, could you speak a little more slowly? (very polite)', accept: ['いただけませんか', '頂けませんか', 'いただけますか', 'くださいませんか', '下さいませんか'], why: 'The most polite step: 〜ていただけませんか (〜てくださいませんか is equally polite).' },
      { type: 'fill', prompt: 'この漢字の読み方を教えて＿＿か。', promptEn: 'Could you tell me how to read this kanji? (polite, using もらう)', accept: ['もらえません', 'もらえます'], why: 'Potential of もらう: もらえませんか.' },
      { type: 'transform', prompt: '写真を撮ってください。', instruction: 'Make it a softer, very polite request (〜ていただけませんか).', accept: ['写真を撮っていただけませんか。'], why: '撮って + いただけませんか.' },
    ],
    pretest: { en: 'Excuse me, could you take our picture?', accept: ['すみません、写真を撮っていただけませんか。', 'すみません、写真を撮ってもらえませんか。', 'すみません、写真を撮ってくれませんか。', '写真を撮っていただけませんか。'] },
    sayPrompts: [
      { ja: '店員さんに、何かを丁寧にお願いしてください。', en: 'Politely ask a shop assistant to do something for you.' },
      { ja: '先生に、宿題の締め切りを延ばしてもらうお願いをしてください。', en: 'Ask your teacher to extend a homework deadline.' },
    ],
    detect: {
      uses: [/[てで](?:もらえ|いただけ|頂け)(?:ませ|ます|る|ない)/.source, /[てで]くれ(?:ませ|ます|る|ない)/.source, /[てで](?:くださ|下さ)いませ/.source],
      mistakes: [
        { re: /[てで]くれてください/.source, note: 'Pick one: 〜てください or 〜てくれませんか.', sample: '手伝ってくれてください。' },
      ],
    },
    taeKim: tk('favors', 'Giving and Receiving'),
  },

  // ───────────── Causative and passive ─────────────
  {
    id: 'ja.g.passive', lang: 'ja', order: 1901, level: 'N4', title: '受け身 〜られる',
    meaning: 'passive — be done to (including the “suffering” passive)',
    formation: {
      rule: 'う-verbs: あ-row + れる (言う → 言われる, 踏む → 踏まれる) · る-verbs: られる (見る → 見られる) · する → される · 来る → 来られる · the doer takes に',
      examples: [{ from: '盗む', to: '盗まれる' }, { from: '褒める', to: '褒められる' }, { from: '降る', to: '降られる' }, { from: '建てる', to: '建てられる' }],
    },
    explanation: {
      en: 'The passive puts the affected person or thing first: 先生に褒められた “I was praised by the teacher” (the doer takes に). Japanese also uses it for things that happen to you and bother you — even with verbs like 降る: 雨に降られた “I got caught in the rain”. With body parts and belongings, you are the subject: 財布を盗まれた “I had my wallet stolen”, 足を踏まれた.',
      jaEasy: '受け身は、何かを される 人や ものが 主語に なります。する 人は「に」です。「雨に降られた」「財布を盗まれた」のように、こまった ことにも よく 使います。',
    },
    contrasts: [
      { pattern: '使役 〜させる', meaning: 'make / let someone do', note: '' },
      { pattern: '使役受け身 〜させられる', meaning: 'be made to do', note: '' },
    ],
    examples: [
      { ja: '電車で足を踏まれた。', en: 'Someone stepped on my foot on the train.' },
      { ja: '子供のころ、よく母に叱られました。', en: 'As a kid, I often got told off by my mum.' },
      { ja: '帰り道で雨に降られて、びしょびしょになった。', en: 'I got caught in the rain on the way home and got soaked.' },
      { ja: 'このお寺は八百年前に建てられました。', en: 'This temple was built 800 years ago.' },
    ],
    checks: [
      { type: 'mcq', prompt: '電車の中で、財布を＿＿。', promptEn: 'I had my wallet stolen on the train.', options: ['盗まれた', '盗ませた', '盗んだ'], answer: 0, why: 'Something happened to you → passive 盗まれた.' },
      { type: 'mcq', prompt: '昨日、先生に＿＿。', promptEn: 'Yesterday I was praised by my teacher.', options: ['褒めた', '褒められた', '褒めさせた'], answer: 1, why: 'You receive the action; the doer takes に → 褒められた.' },
      { type: 'mcq', prompt: '母は私に野菜を＿＿。', promptEn: 'My mum made me eat vegetables.', options: ['食べられた', '食べさせた', '食べさせられた'], answer: 1, contrast: true, why: 'Mum makes someone do it → causative 食べさせた.' },
      { type: 'fill', prompt: '夜中に隣の人に＿＿、眠れなかった。', promptEn: 'The neighbours were noisy in the middle of the night, and I couldn’t sleep. (suffering passive of 騒ぐ)', accept: ['騒がれて', 'さわがれて'], why: '騒ぐ → 騒がれる: you suffered from it.' },
      { type: 'fill', prompt: '知らない人に名前を＿＿、びっくりした。', promptEn: 'A stranger called my name and it startled me. (passive of 呼ぶ)', accept: ['呼ばれて', 'よばれて'], why: '呼ぶ → 呼ばれる.' },
      { type: 'transform', prompt: '犬が弟をかんだ。', instruction: 'Rewrite from the brother’s side: “My brother was bitten by a dog.”', accept: ['弟は犬にかまれた。', '弟が犬にかまれた。', '弟は犬に噛まれた。', '弟が犬に噛まれた。'], why: 'かむ → かまれる; the dog takes に.' },
    ],
    pretest: { en: 'I had my wallet stolen on the train.', accept: ['電車で財布を盗まれた。', '電車で財布を盗まれました。', '電車の中で財布を盗まれた。', '電車の中で財布を盗まれました。', '電車で財布をとられた。'] },
    sayPrompts: [
      { ja: '最近、誰かに何かをされて困ったことはありますか。', en: 'Has someone done something recently that caused you trouble?' },
      { ja: '子供のころ、よく誰かに褒められたり叱られたりしましたか。', en: 'As a child, were you often praised or told off? By whom?' },
    ],
    detect: {
      uses: [/(?<![分生憧])(?:[わかがさたばまら]れ|られ|され)(?:る|た|て|ま|な|ず)/.source],
      mistakes: [
        { re: /(?:言|踏|呼|読|書|飲)られ/.source, note: 'う-verbs take あ-row + れる: 言われる, 踏まれる, 呼ばれる, 読まれる.', sample: '先生に名前を呼られた。' },
      ],
    },
    taeKim: tk('causepass', 'Causative and Passive Verbs'),
  },
  {
    id: 'ja.g.causative', lang: 'ja', order: 1902, level: 'N4', title: '使役 〜させる',
    meaning: 'make / let someone do',
    formation: {
      rule: 'う-verbs: あ-row + せる (行く → 行かせる, 待つ → 待たせる, 言う → 言わせる) · る-verbs: させる (食べる → 食べさせる) · する → させる · 来る → 来させる',
      examples: [{ from: '飲む', to: '飲ませる' }, { from: '遊ぶ', to: '遊ばせる' }, { from: '笑う', to: '笑わせる' }, { from: '食べる', to: '食べさせる' }],
    },
    explanation: {
      en: 'The causative means making or letting someone do something: 子供に野菜を食べさせる (make the kids eat vegetables), 公園で自由に遊ばせる (let them play freely). Context tells you which. The person usually takes に when there’s an object, and を with verbs like 行く or 笑う. Fixed phrases: お待たせしました “sorry to keep you waiting”, 〜させてください “please let me…”.',
      jaEasy: '使役は、ほかの 人に 何かを させる ことです。「させる」は「むりに させる」と「させて あげる（許す）」の 二つの いみが あります。',
    },
    contrasts: [
      { pattern: '受け身 〜られる', meaning: 'be done to', note: '' },
      { pattern: '使役受け身 〜させられる', meaning: 'be made to do (by someone)', note: 'The person who suffers is the subject.' },
    ],
    examples: [
      { ja: '母は毎朝、私に牛乳を飲ませた。', en: 'My mum made me drink milk every morning.' },
      { ja: '子供たちを公園で自由に遊ばせた。', en: 'I let the kids play freely in the park.' },
      { ja: '彼はいつも冗談を言って、みんなを笑わせる。', en: 'He’s always cracking jokes and making everyone laugh.' },
      { ja: 'お待たせしました。', en: 'Sorry to have kept you waiting.' },
    ],
    checks: [
      { type: 'mcq', prompt: '先生は学生に作文を＿＿。', promptEn: 'The teacher had the students write an essay.', options: ['書かせた', '書かれた', '書かせられた'], answer: 0, why: 'The teacher makes the students do it → causative 書かせた.' },
      { type: 'mcq', prompt: '私は先生に作文を＿＿。', promptEn: 'I was made to write an essay by the teacher.', options: ['書かせた', '書かれた', '書かせられた'], answer: 2, contrast: true, why: 'You were made to do it → causative-passive 書かせられた (書かされた).' },
      { type: 'fill', prompt: '遅れてすみません。お待＿＿しました。', promptEn: 'Sorry I’m late. Sorry to have kept you waiting.', accept: ['たせ'], why: '待つ → 待たせる: お待たせしました.' },
      { type: 'fill', prompt: '息子がやりたいと言うので、サッカーを＿＿ことにした。', promptEn: 'My son says he wants to, so I decided to let him play football. (causative of やる)', accept: ['やらせる'], why: 'やる → やらせる (let him do it).' },
      { type: 'transform', prompt: '子供が野菜を食べる。', instruction: 'Say “I make my child eat vegetables” with the causative.', accept: ['子供に野菜を食べさせる。', '子供に野菜を食べさせます。', '私は子供に野菜を食べさせる。', '子どもに野菜を食べさせる。', '子どもに野菜を食べさせます。'], why: '食べる → 食べさせる; the child takes に.' },
    ],
    pretest: { en: 'My mum made me eat vegetables.', accept: ['母は私に野菜を食べさせた。', '母は私に野菜を食べさせました。', '母が私に野菜を食べさせた。'] },
    sayPrompts: [
      { ja: '子供のころ、親にどんなことをさせられましたか。親はどんなことをさせてくれましたか。', en: 'As a child, what did your parents make you do, and what did they let you do?' },
      { ja: 'もし子供がいたら、何をさせたいですか。', en: 'If you had children, what would you have them do?' },
    ],
    detect: {
      uses: [/(?:[わかがさたなばまら]せ|させ)(?:る|た|て|ま|な|ず|し)/.source],
      mistakes: [
        { re: /(?:行|書|飲|読|待)させ/.source, note: 'う-verbs take あ-row + せる: 行かせる, 書かせる, 飲ませる, 読ませる, 待たせる.', sample: '子供を一人で行させた。' },
      ],
    },
    taeKim: tk('causepass', 'Causative and Passive Verbs'),
  },
  {
    id: 'ja.g.causative-passive', lang: 'ja', order: 1903, level: 'N3', title: '使役受け身 〜させられる',
    meaning: 'be made to do (against your will)',
    formation: {
      rule: 'う-verbs: あ-row + せられる, often shortened to あ-row + される (行かされる, 飲まされる — but 話させられる) · る-verbs: させられる (食べさせられる) · する → させられる · 来る → 来させられる',
      examples: [{ from: '待つ', to: '待たされる' }, { from: '飲む', to: '飲まされる' }, { from: '食べる', to: '食べさせられる' }, { from: '練習する', to: '練習させられる' }],
    },
    explanation: {
      en: 'The causative-passive means being made to do something you didn’t want to: 飲み会でお酒を飲まされた “I was made to drink at the party”. The person who forced you takes に. It almost always sounds like a complaint. For most う-verbs the short form 〜される is common in speech (待たされた “I was kept waiting”); す-verbs keep the long form (話させられた).',
      jaEasy: '使役受け身は、したくない ことを ほかの 人に させられる ことです。「待たされた」「飲まされた」のように、もんくを 言う ときに よく 使います。',
    },
    contrasts: [
      { pattern: '使役 〜させる', meaning: 'make / let someone do', note: '' },
      { pattern: '受け身 〜られる', meaning: 'be done to', note: '' },
    ],
    examples: [
      { ja: '子供のころ、毎日ピアノを練習させられた。', en: 'As a kid, I was made to practise piano every day.' },
      { ja: '病院で二時間も待たされた。', en: 'I was kept waiting at the hospital for two whole hours.' },
      { ja: '飲み会で、部長にカラオケを歌わされた。', en: 'At the work party, my manager made me sing karaoke.' },
      { ja: '嫌いなのに、ピーマンを食べさせられた。', en: 'I was made to eat green peppers even though I hate them.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'レストランで一時間も＿＿。', promptEn: 'I was kept waiting at the restaurant for a whole hour.', options: ['待たされた', '待たせた', '待たれた'], answer: 0, why: 'You were made to wait → causative-passive 待たされた.' },
      { type: 'mcq', prompt: '私は弟に部屋を＿＿。', promptEn: 'I made my little brother clean the room.', options: ['掃除させた', '掃除させられた', '掃除された'], answer: 0, contrast: true, why: 'You make him do it → plain causative 掃除させた.' },
      { type: 'fill', prompt: '子供のころ、母に毎日野菜を食べ＿＿。', promptEn: 'When I was a kid, my mum made me eat vegetables every day.', accept: ['させられた', 'させられました'], why: '食べる → 食べさせられる.' },
      { type: 'fill', prompt: '飲み会で、部長にお酒を＿＿。', promptEn: 'At the work party, my boss made me drink. (飲む, short form)', accept: ['飲まされた', 'のまされた', '飲まされました', '飲ませられた'], why: '飲む → 飲ませられる → short: 飲まされる.' },
      { type: 'transform', prompt: '先生が私に作文を書かせた。', instruction: 'Rewrite from your side: “I was made to write an essay by the teacher.”', accept: ['私は先生に作文を書かされた。', '私は先生に作文を書かせられた。', '先生に作文を書かされた。', '先生に作文を書かせられた。'], why: '書かせる → 書かせられる / 書かされる; the teacher takes に.' },
    ],
    pretest: { en: 'I was kept waiting for two hours.', accept: ['二時間も待たされた。', '二時間待たされた。', '二時間も待たされました。', '二時間待たされました。', '2時間待たされた。', '2時間も待たされた。'] },
    sayPrompts: [
      { ja: '子供のころ、したくないのにさせられたことは何ですか。', en: 'What were you made to do as a child even though you didn’t want to?' },
      { ja: '長い時間待たされた経験について話してください。', en: 'Talk about a time you were kept waiting a long time.' },
    ],
    detect: {
      uses: [/させられ|せられ|[わかがたばまら]され(?:る|た|て|ま|な|ず)/.source],
      mistakes: [
        { re: /られさせ/.source, note: 'The order is causative + passive: 食べさせられる, not 食べられさせる.', sample: '野菜を食べられさせた。' },
      ],
    },
    taeKim: tk('causepass', 'Causative and Passive Verbs'),
  },
  {
    id: 'ja.g.sasete-itadaku', lang: 'ja', order: 1904, level: 'N3', title: '〜させてください・〜させていただく',
    meaning: 'please let me… / (humbly) I will…',
    formation: {
      rule: 'causative て-form + ください / いただけませんか / いただきます · 休む → 休ませて · 帰る → 帰らせて · 説明する → 説明させて',
      examples: [{ from: '休む', to: '休ませてください' }, { from: '説明する', to: '説明させていただきます' }, { from: '考える', to: '考えさせてください' }],
    },
    explanation: {
      en: 'Causative + ください asks permission for your own action: 休ませてください “please let me take the day off”. 〜させていただく is everywhere in business and service keigo: it humbly announces what you’re going to do, as if with permission (説明させていただきます “allow me to explain”). Overused it sounds stiff. For う-verbs keep the あ-row: 帰らせて, never 帰させて.',
      jaEasy: '「〜させてください」は、自分が する ことを 許して もらう お願いです。「〜させていただきます」は 仕事で よく 使う ていねいな 言い方です。',
    },
    contrasts: [
      { pattern: '〜てください', meaning: 'please (you) do', note: '休んでください = you rest; 休ませてください = let me rest.' },
      { pattern: '〜ていただけませんか', meaning: 'could you (do it)?', note: 'The other person acts.' },
    ],
    examples: [
      { ja: 'すみません、今日は早めに帰らせてください。', en: 'Sorry, please let me go home a bit early today.' },
      { ja: 'では、説明させていただきます。', en: 'Now, allow me to explain.' },
      { ja: '明日、休ませていただけませんか。', en: 'Would it be possible for me to take tomorrow off?' },
      { ja: '少し考えさせてください。', en: 'Let me think about it a little.' },
    ],
    checks: [
      { type: 'mcq', prompt: '体調が悪いので、今日は＿＿。', promptEn: 'I’m not feeling well, so please let me take today off.', options: ['休ませてください', '休んでください', '休まれてください'], answer: 0, why: 'Asking permission for your own action → causative + ください.' },
      { type: 'mcq', prompt: '（会議で）では、私から＿＿。', promptEn: '(In a meeting) Then allow me to explain.', options: ['説明させていただきます', '説明していただきます', '説明させられます'], answer: 0, why: 'Humbly announcing your own action → 説明させていただきます.' },
      { type: 'fill', prompt: 'その仕事、ぜひ私に＿＿ください。', promptEn: 'Please let me do that job. (causative of やる)', accept: ['やらせて'], why: 'やる → やらせて + ください.' },
      { type: 'fill', prompt: 'すみません、少し考え＿＿ください。', promptEn: 'Sorry, please let me think about it a little.', accept: ['させて'], why: '考える → 考えさせて + ください.' },
      { type: 'transform', prompt: '明日、休みたいです。', instruction: 'Ask your manager very politely for permission (〜させていただけませんか).', accept: ['明日、休ませていただけませんか。'], why: '休む → 休ませて + いただけませんか.' },
    ],
    pretest: { en: 'Please let me think about it a little.', accept: ['少し考えさせてください。', 'ちょっと考えさせてください。', '少し考えさせていただけませんか。'] },
    sayPrompts: [
      { ja: 'バイトの店長に、来週一日休みたいとお願いしてください。', en: 'Ask your part-time manager for a day off next week.' },
      { ja: '会議で自己紹介を始める時、何と言いますか。', en: 'How would you start introducing yourself in a meeting?' },
    ],
    detect: {
      uses: [/せて(?:ください|下さい|くださ|いただ|頂|もら|くれ)/.source],
      mistakes: [
        { re: /(?:帰|行|休|読|書|使|待)させて/.source, note: 'う-verbs keep the あ-row: 帰らせて, 行かせて, 休ませて.', sample: '今日は早く帰させてください。' },
        { re: /[わかがたなばまら]させて(?:いただ|頂|ください|下さい)/.source, note: 'Don’t add an extra さ: 休ませて, not 休まさせて.', sample: '明日は休まさせていただきます。' },
      ],
    },
    taeKim: tk('causepass', 'Causative and Passive Verbs'),
  },

  // ───────────── Honorific and humble forms ─────────────
  {
    id: 'ja.g.sonkeigo', lang: 'ja', order: 2001, level: 'N3', title: '尊敬語 — いらっしゃる・召し上がる',
    meaning: 'honorific verbs — raising the other person',
    formation: {
      rule: 'いる・行く・来る → いらっしゃる · 食べる・飲む → 召し上がる · 言う → おっしゃる · 見る → ご覧になる · する → なさる · くれる → くださる · 知っている → ご存じだ',
      examples: [{ from: '来ます', to: 'いらっしゃいます' }, { from: '食べますか', to: '召し上がりますか' }, { from: '言いました', to: 'おっしゃいました' }, { from: 'しますか', to: 'なさいますか' }],
    },
    explanation: {
      en: '尊敬語 raises the person doing the action — customers, teachers, your boss — and is never used about yourself. The most common verbs have special forms: いらっしゃる (be / go / come), 召し上がる (eat / drink), おっしゃる (say), ご覧になる (see), なさる (do), くださる (give me), ご存じ (know). Their ます-forms end in 〜います: いらっしゃいます, おっしゃいます, なさいます.',
      jaEasy: '尊敬語は、お客様や 先生など 相手の 行動を 高く 言う ことばです。自分の ことには 使いません。「いらっしゃる」「召し上がる」「おっしゃる」「ご覧になる」「なさる」を おぼえましょう。',
    },
    contrasts: [
      { pattern: '謙譲語 (参る・申す・いたす)', meaning: 'humble — lowering yourself', note: 'For your own actions.' },
      { pattern: 'お〜になる', meaning: 'regular honorific pattern', note: 'For verbs without a special form.' },
    ],
    examples: [
      { ja: 'お飲み物は何になさいますか。', en: 'What would you like to drink?' },
      { ja: '田中様はいらっしゃいますか。', en: 'Is Tanaka-sama in?' },
      { ja: '先生がおっしゃったとおりでした。', en: 'It was just as you said, Sensei.' },
      { ja: 'この映画をご覧になったことがありますか。', en: 'Have you seen this film?' },
    ],
    checks: [
      { type: 'mcq', prompt: '（店員がお客様に）お飲み物は何に＿＿か。', promptEn: '(Staff to a customer) What would you like to drink?', options: ['なさいます', 'いたします', 'させます'], answer: 0, why: 'The customer is choosing → honorific なさる. いたす is humble (for yourself).' },
      { type: 'mcq', prompt: '（自分のことを）私は田中と＿＿。', promptEn: '(About yourself) My name is Tanaka.', options: ['おっしゃいます', '申します', '言われます'], answer: 1, contrast: true, why: 'About yourself → humble 申します. おっしゃる is honorific — it raises the person doing the saying — so never use it for yourself.' },
      { type: 'mcq', prompt: '部長、この資料をもう＿＿か。', promptEn: 'Have you already looked at this document? (to your manager)', options: ['ご覧になりました', '拝見しました', '見させました'], answer: 0, why: 'Your manager’s action → honorific ご覧になる. 拝見する is humble.' },
      { type: 'fill', prompt: '先生、明日は学校に＿＿か。', promptEn: 'Sensei, will you be at school tomorrow?', accept: ['いらっしゃいます', 'おいでになります'], why: 'いる → いらっしゃる → いらっしゃいます.' },
      { type: 'fill', prompt: 'お客様、こちらのケーキをどうぞ＿＿ください。', promptEn: 'Please enjoy this cake. (to a customer — eat)', accept: ['召し上がって', 'めしあがって', 'お召し上がり'], why: '食べる → 召し上がる.' },
      { type: 'transform', prompt: '社長は何と言いましたか。', instruction: 'Make it honorific (the company president is the one speaking).', accept: ['社長は何とおっしゃいましたか。'], why: '言う → おっしゃる → おっしゃいました.' },
    ],
    pretest: { en: '(To a customer) What would you like to drink?', accept: ['お飲み物は何になさいますか。', '何を召し上がりますか。', '何になさいますか。'] },
    sayPrompts: [
      { ja: '先生に、週末に何をなさるか聞いてください。', en: 'Ask your teacher what they’ll be doing at the weekend.' },
      { ja: 'レストランの店員になって、お客様に注文を聞いてください。', en: 'Be a restaurant server and take a customer’s order.' },
    ],
    detect: {
      uses: [/いらっしゃ|召し?上が|めしあが|おっしゃ|ご覧に|ごらんに|なさ(?:る|っ|いま|れ)|くださ(?:る|っ|いま)|ご存[じ知]|おいでにな|お休みにな/.source],
      mistakes: [
        { re: /(?:私|わたし|僕|ぼく)は[^。がにのを、]{0,6}を?[^。がにの、]{0,6}(?:いらっしゃ|召し上が|おっしゃ|ご覧にな|なさいま)/.source, note: 'Honorific verbs are for other people. For yourself use humble or plain forms: いただきます, 申します, 参ります.', sample: '私は毎朝パンを召し上がります。' },
      ],
    },
    taeKim: tk('honorific', 'Honorific and Humble Forms'),
  },
  {
    id: 'ja.g.kenjougo', lang: 'ja', order: 2002, level: 'N3', title: '謙譲語 — 参る・申す・いたす',
    meaning: 'humble verbs — lowering yourself and your side',
    formation: {
      rule: '行く・来る → 参る · 訪ねる・聞く → 伺う · する → いたす · 言う → 申す · 見る → 拝見する · 食べる・もらう → いただく · いる → おる · 知っている → 存じております',
      examples: [{ from: '行きます', to: '参ります / 伺います' }, { from: '言います', to: '申します' }, { from: 'します', to: 'いたします' }, { from: '見ます', to: '拝見します' }],
    },
    explanation: {
      en: '謙譲語 lowers your own actions — or your company’s — to show respect to the listener. Staff use it constantly: すぐに参ります (I’ll be right there), チケットを拝見します (I’ll take a look at your ticket), 少々お待ちいただけますか. Key verbs: 参る, 伺う, いたす, 申す, 拝見する, いただく, おる. Never use them for the customer’s or teacher’s actions — that would lower them.',
      jaEasy: '謙譲語は、自分や 自分の 会社の 行動を ひくく 言って、相手を 立てる ことばです。「参る」「伺う」「いたす」「申す」「拝見する」「いただく」「おる」を おぼえましょう。',
    },
    contrasts: [
      { pattern: '尊敬語 (いらっしゃる・召し上がる)', meaning: 'honorific — raising the other person', note: 'For their actions.' },
      { pattern: 'お〜する', meaning: 'regular humble pattern', note: 'お持ちします, ご案内します.' },
    ],
    examples: [
      { ja: '明日の三時に伺います。', en: 'I’ll come by at three tomorrow.' },
      { ja: '山田と申します。よろしくお願いいたします。', en: 'My name is Yamada. Pleased to meet you.' },
      { ja: '切符を拝見します。', en: 'May I see your ticket?' },
      { ja: '担当の者がすぐに参ります。', en: 'The person in charge will be right with you.' },
    ],
    checks: [
      { type: 'mcq', prompt: '（駅員が乗客に）切符を＿＿。', promptEn: '(Station staff to a passenger) May I see your ticket?', options: ['拝見します', 'ご覧になります', '見させます'], answer: 0, why: 'The staff member is the one looking → humble 拝見します.' },
      { type: 'mcq', prompt: 'お客様、何を＿＿か。', promptEn: 'What would you like to eat? (to a customer)', options: ['いただきます', '召し上がります', '食べさせます'], answer: 1, contrast: true, why: 'The customer eats → honorific 召し上がる. いただく is for yourself.' },
      { type: 'fill', prompt: '（電話で）はい、さくら商事の田中と＿＿。', promptEn: '(On the phone) Hello, this is Tanaka from Sakura Trading.', accept: ['申します', 'もうします'], why: 'Your own name → 申します.' },
      { type: 'fill', prompt: 'では、明日の十時にそちらに＿＿。', promptEn: 'Then I’ll come over to your office at ten tomorrow. (humble)', accept: ['伺います', '参ります', 'うかがいます', 'まいります'], why: 'Visiting someone → 伺う (or 参る).' },
      { type: 'transform', prompt: '私はスミスです。', instruction: 'Introduce yourself humbly (〜と申します).', accept: ['私はスミスと申します。', 'スミスと申します。'], why: 'Name + と申します.' },
    ],
    pretest: { en: '(Introducing yourself politely) My name is Smith. Pleased to meet you.', accept: ['スミスと申します。よろしくお願いいたします。', 'スミスと申します。よろしくお願いします。', '私はスミスと申します。よろしくお願いいたします。'] },
    sayPrompts: [
      { ja: 'アルバイトの面接で、丁寧に自己紹介してください。', en: 'Introduce yourself politely at a part-time job interview.' },
      { ja: '店員になって、お客様に「すぐ行きます」と丁寧に言ってください。', en: 'As a shop worker, politely tell a customer you’ll be right there.' },
    ],
    detect: {
      uses: [/参(?:る|り|っ)|まい(?:る|り)|伺|うかが(?:い|う|っ)|いた(?:し|す)|致(?:し|す)|申(?:し|す)|もうします|拝見|はいけん|いただ|頂|[てでに]おり(?:ます|まし)|お目にかか|存じ|差し上げ|さしあげ/.source],
      mistakes: [
        { re: /(?:お客様|先生)[はが][^。]{0,10}(?:参り|伺い|拝見|申し|いたし)/.source, note: 'Humble verbs are for your own side. For customers and teachers use honorific forms: いらっしゃる, おっしゃる, ご覧になる.', sample: 'お客様が参りました。' },
      ],
    },
    taeKim: tk('honorific', 'Honorific and Humble Forms'),
  },
  {
    id: 'ja.g.o-ni-naru', lang: 'ja', order: 2003, level: 'N3', title: 'お〜になる',
    meaning: 'regular honorific — for the other person’s actions',
    formation: {
      rule: 'お + ます-stem + になる (帰ります → お帰りになる) · ご + する-noun + になる (ご利用になる) · not for verbs with special forms (見る → ご覧になる, いる → いらっしゃる)',
      examples: [{ from: '帰る', to: 'お帰りになる' }, { from: '待つ', to: 'お待ちになる' }, { from: '利用する', to: 'ご利用になる' }],
    },
    explanation: {
      en: 'お〜になる turns almost any verb into an honorific for someone else’s action: take the ます-stem and wrap it — 帰ります → お帰りになりました. する-nouns use ご: ご利用になれます. Verbs with special honorific forms (いる, 行く, 来る, 食べる, 見る, 言う, する) use those instead. A lighter option is the 〜られる form (行かれる), which looks like the passive.',
      jaEasy: '「お〜になる」は 相手の 行動を 高める 形です。「帰ります」→「お帰りになります」。「利用する」→「ご利用になります」。特別な ことばが ある 動詞は それを 使います。',
    },
    contrasts: [
      { pattern: 'お〜する', meaning: 'humble — what you do for them', note: 'お持ちします (I’ll carry it).' },
      { pattern: 'お〜ください', meaning: 'please (do) — polite request', note: '' },
    ],
    examples: [
      { ja: '部長はもうお帰りになりました。', en: 'The manager has already gone home.' },
      { ja: '先生はこの本をお書きになりました。', en: 'The teacher wrote this book.' },
      { ja: 'このカードは全国のお店でご利用になれます。', en: 'You can use this card at shops all over the country.' },
      { ja: '何時ごろお着きになりますか。', en: 'Around what time will you arrive?' },
    ],
    checks: [
      { type: 'mcq', prompt: '社長はもう＿＿。', promptEn: 'The company president has already gone home.', options: ['お帰りになりました', 'お帰りしました', '帰らせました'], answer: 0, why: 'The president’s action → honorific お〜になる. お帰りしました is humble.' },
      { type: 'mcq', prompt: '（店員）お荷物、＿＿。', promptEn: '(Staff) I’ll carry your bags for you.', options: ['お持ちになります', 'お持ちします', 'お持ちされます'], answer: 1, contrast: true, why: 'Your own action for the customer → humble お〜する.' },
      { type: 'fill', prompt: '田中様、何時ごろお着き＿＿か。', promptEn: 'Tanaka-sama, around what time will you arrive?', accept: ['になります'], why: 'お + 着き + になります.' },
      { type: 'fill', prompt: '部長はこの資料を、もうお読み＿＿か。', promptEn: 'Has the manager already read this document?', accept: ['になりました'], why: 'お + 読み + になりました.' },
      { type: 'transform', prompt: '先生はもう帰りましたか。', instruction: 'Make 帰る honorific with お〜になる.', accept: ['先生はもうお帰りになりましたか。'], why: '帰ります → お帰りになりました.' },
    ],
    pretest: { en: '(About your manager) The manager has already gone home.', accept: ['部長はもうお帰りになりました。', '部長はもうお帰りになりましたよ。'] },
    sayPrompts: [
      { ja: '先生に、夏休みにどこかへお出かけになるか聞いてください。', en: 'Ask your teacher if they’ll be going anywhere over the summer.' },
      { ja: 'ホテルのフロントで、お客様にチェックアウトの時間を聞いてください。', en: 'At a hotel front desk, ask a guest what time they’ll check out.' },
    ],
    detect: {
      uses: [/[おご][一-龯]{1,3}[ぁ-ゑ]{0,2}にな(?:る|り|っ|れ)/.source],
      mistakes: [
        { re: /[おご](?:見|来|寝|し)にな/.source, note: 'Some verbs have special forms: 見る → ご覧になる, 来る → いらっしゃる, 寝る → お休みになる, する → なさる.', sample: '先生がこの写真をお見になりました。' },
      ],
    },
    taeKim: tk('honorific', 'Honorific and Humble Forms'),
  },
  {
    id: 'ja.g.o-suru', lang: 'ja', order: 2004, level: 'N3', title: 'お〜する',
    meaning: 'regular humble — what I do for you',
    formation: {
      rule: 'お + ます-stem + する / いたす (お持ちします, お待ちしております) · ご + する-noun + する / いたす (ご案内します, ご連絡いたします)',
      examples: [{ from: '持つ', to: 'お持ちします' }, { from: '案内する', to: 'ご案内いたします' }, { from: '送る', to: 'お送りします' }],
    },
    explanation: {
      en: 'お〜する is the regular humble pattern: you do something for (or toward) the other person. Shop and hotel staff use it all the time: お持ちします (I’ll carry it), ご案内します (I’ll show you the way), お待ちしております (we look forward to seeing you). いたす instead of する is even more polite. It can’t describe the customer’s own actions — for those use お〜になる or お〜ください.',
      jaEasy: '「お〜する」は、自分が 相手の ために する ことを ていねいに 言う 形です。「お持ちします」「ご案内します」。「いたします」は もっと ていねいです。',
    },
    contrasts: [
      { pattern: 'お〜になる', meaning: 'honorific — what they do', note: '' },
      { pattern: 'お〜ください', meaning: 'please (you) do', note: '×お待ちしてください → お待ちください.' },
    ],
    examples: [
      { ja: 'お荷物をお持ちします。', en: 'I’ll carry your bags.' },
      { ja: 'お部屋までご案内いたします。', en: 'I’ll show you to your room.' },
      { ja: '後ほどご連絡します。', en: 'I’ll contact you later.' },
      { ja: 'またのお越しをお待ちしております。', en: 'We look forward to your next visit.' },
    ],
    checks: [
      { type: 'mcq', prompt: '（ホテルで）お部屋まで＿＿。', promptEn: '(Hotel) I’ll show you to your room.', options: ['ご案内します', 'ご案内になります', '案内してください'], answer: 0, why: 'Staff doing something for the guest → ご〜します.' },
      { type: 'mcq', prompt: 'お客様、こちらで少々＿＿。', promptEn: 'Please wait here a moment.', options: ['お待ちします', 'お待ちください', 'お待ちになります'], answer: 1, contrast: true, why: 'Asking the customer to do something → お〜ください.' },
      { type: 'fill', prompt: '重そうですね。お荷物、お持ち＿＿。', promptEn: 'They look heavy. Let me carry your bags.', accept: ['します', 'しましょうか', 'いたします', 'いたしましょうか'], why: 'お持ち + します (I’ll carry them for you).' },
      { type: 'fill', prompt: '明日、こちらからご連絡＿＿。', promptEn: 'We’ll contact you tomorrow. (very polite)', accept: ['いたします', '致します'], why: 'ご連絡 + いたします — いたす is extra polite.' },
      { type: 'transform', prompt: '駅まで送ります。', instruction: 'Make it humble with お〜します.', accept: ['駅までお送りします。', '駅までお送りいたします。'], why: '送ります → お送りします.' },
    ],
    pretest: { en: '(As hotel staff) I’ll show you to your room.', accept: ['お部屋までご案内します。', 'お部屋までご案内いたします。', 'お部屋にご案内します。', 'お部屋へご案内いたします。'] },
    sayPrompts: [
      { ja: 'ホテルのスタッフになって、お客様を部屋まで案内してください。', en: 'As hotel staff, take a guest to their room.' },
      { ja: 'お店で、お客様に何かを手伝うと申し出てください。', en: 'In a shop, offer to help a customer with something.' },
    ],
    detect: {
      uses: [/[おご](?:[一-龯]{1,2}[いきしちにひみりぎじび]?|[一-龯]{2})(?:します|しま|して|した|しよ|いたし|致し)/.source],
      mistakes: [
        { re: /[おご][一-龯]{1,2}[いきしちにひみり]してください/.source, note: 'お〜する is for your own actions. To ask the customer, say お〜ください: お待ちください.', sample: 'こちらでお待ちしてください。' },
      ],
    },
    taeKim: tk('honorific', 'Honorific and Humble Forms'),
  },
  {
    id: 'ja.g.o-kudasai', lang: 'ja', order: 2005, level: 'N3', title: 'お〜ください',
    meaning: 'please (do) — the polite request you hear from staff',
    formation: {
      rule: 'お + ます-stem + ください (お待ちください) · ご + する-noun + ください (ご注意ください) · even more polite: 〜くださいませ',
      examples: [{ from: '待つ', to: 'お待ちください' }, { from: '入る', to: 'お入りください' }, { from: '注意する', to: 'ご注意ください' }],
    },
    explanation: {
      en: 'お〜ください is the respectful request staff and announcements use with customers: お待ちください (please wait), ご注意ください (please be careful), お入りください (please come in). It’s more respectful than 〜てください. In shops you’ll hear くださいませ. Don’t mix it with the humble お〜する: ×お待ちしてください.',
      jaEasy: '「お〜ください」は、お店や 駅で お客様に お願いする ときの ていねいな 言い方です。「お待ちください」「ご注意ください」。「お待ちしてください」は まちがいです。',
    },
    contrasts: [
      { pattern: '〜てください', meaning: 'please do — ordinary polite', note: '' },
      { pattern: 'お〜する', meaning: 'humble — I’ll do it for you', note: '' },
    ],
    examples: [
      { ja: '少々お待ちください。', en: 'Please wait a moment.' },
      { ja: '黄色い線の内側までお下がりください。', en: 'Please stand back behind the yellow line.' },
      { ja: 'どうぞ、お入りください。', en: 'Please come in.' },
      { ja: '足元にご注意ください。', en: 'Please watch your step.' },
    ],
    checks: [
      { type: 'mcq', prompt: '（電車のアナウンス）ドアが閉まります。ご注意＿＿。', promptEn: '(Train announcement) The doors are closing. Please be careful.', options: ['ください', 'します', 'になります'], answer: 0, why: 'A request to passengers → ご注意ください.' },
      { type: 'mcq', prompt: '（店員）お荷物、こちらで＿＿。', promptEn: '(Staff) We’ll keep your bags here.', options: ['お預かりします', 'お預かりください', 'お預けします'], answer: 0, contrast: true, why: 'The staff do it for you → humble お預かりします.' },
      { type: 'fill', prompt: 'どうぞ、お座り＿＿。', promptEn: 'Please have a seat.', accept: ['ください', 'くださいませ', '下さい'], why: 'お + 座り + ください.' },
      { type: 'fill', prompt: 'こちらの用紙にお名前をお書き＿＿。', promptEn: 'Please write your name on this form.', accept: ['ください', 'くださいませ', '下さい'], why: 'お + 書き + ください.' },
      { type: 'transform', prompt: 'ここで待ってください。', instruction: 'Make it a polite staff request with お〜ください.', accept: ['ここでお待ちください。', 'こちらでお待ちください。'], why: '待ちます → お待ちください.' },
    ],
    pretest: { en: '(As staff) Please wait a moment.', accept: ['少々お待ちください。', 'しょうしょうお待ちください。', '少しお待ちください。', '少々お待ちくださいませ。'] },
    sayPrompts: [
      { ja: 'お店の店員になって、お客様にお願いを三つしてください。', en: 'As a shop worker, make three polite requests to a customer.' },
      { ja: '駅のアナウンスのように、注意を呼びかけてください。', en: 'Make a station-style announcement asking people to be careful.' },
    ],
    detect: {
      uses: [/[おご][一-龯]{1,3}[ぁ-ゑ]{0,2}(?:ください|下さい)/.source],
      mistakes: [
        { re: /[おご][一-龯]{1,2}[いきしちにひみり]してください/.source, note: 'Drop して: お待ちください, お書きください.', sample: 'こちらでお待ちしてください。' },
      ],
    },
    taeKim: tk('honorific', 'Honorific and Humble Forms'),
  },

  // ───────────── Unintended actions ─────────────
  {
    id: 'ja.g.te-shimau', lang: 'ja', order: 2101, level: 'N4', title: '〜てしまう・〜ちゃう',
    meaning: 'end up doing (oops) / do completely',
    formation: {
      rule: 'て-form + しまう · casual: 〜てしまう → 〜ちゃう · 〜でしまう → 〜じゃう (食べちゃった, 飲んじゃった)',
      examples: [{ from: '忘れる', to: '忘れてしまった · 忘れちゃった' }, { from: '飲む', to: '飲んでしまった · 飲んじゃった' }],
    },
    explanation: {
      en: 'てしまう has two sides. It can mean doing something completely (全部読んでしまった “I read the whole thing”), but most often it adds regret or says something happened by accident: 財布を忘れてしまった “I (stupidly) forgot my wallet”. In casual speech it shrinks to ちゃう / じゃう: 寝ちゃった, 飲んじゃった.',
      jaEasy: '「てしまう」は、ざんねんな ことや うっかり した ことを 言う ときに 使います。「全部〜してしまう」は「終わりまで する」です。話す ときは「〜ちゃう」「〜じゃう」に なります。',
    },
    contrasts: [
      { pattern: '〜ておく', meaning: 'do in advance', note: '' },
      { pattern: '〜た', meaning: 'plain past — just a fact, no feeling', note: '忘れた vs 忘れてしまった (oops).' },
    ],
    examples: [
      { ja: '電車に傘を忘れてしまいました。', en: 'I left my umbrella on the train.' },
      { ja: '昨日、ケーキを全部食べちゃった。', en: 'I ate the whole cake yesterday. Oops.' },
      { ja: '寝坊して、授業に遅れてしまった。', en: 'I overslept and was late for class.' },
      { ja: 'その本はもう読んでしまった。', en: 'I’ve already finished that book.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'あっ、スマホを家に＿＿！', promptEn: 'Oh no, I left my phone at home!', options: ['忘れてしまった', '忘れておいた', '忘れてあった'], answer: 0, why: 'An accident you regret → てしまった.' },
      { type: 'mcq', prompt: '明日は忙しいから、今日のうちに洗濯を＿＿。', promptEn: 'I’m busy tomorrow, so I’ll get the laundry done today in advance.', options: ['しておく', 'してしまった', 'してある'], answer: 0, contrast: true, why: 'Doing it now for later → ておく.' },
      { type: 'fill', prompt: '友だちの大事なお皿を割って＿＿。', promptEn: 'I broke my friend’s precious plate. (by accident)', accept: ['しまった', 'しまいました'], why: 'An accident → 割ってしまった.' },
      { type: 'fill', prompt: 'ごめん、昨日飲みすぎて、寝＿＿。', promptEn: 'Sorry, I drank too much yesterday and fell asleep. (casual)', accept: ['ちゃった', 'てしまった'], why: 'Casual: 寝てしまった → 寝ちゃった.' },
      { type: 'transform', prompt: '財布をなくした。', instruction: 'Add regret with 〜てしまいました.', accept: ['財布をなくしてしまいました。'], why: 'なくして + しまいました.' },
    ],
    pretest: { en: 'I left my umbrella on the train.', accept: ['電車に傘を忘れてしまいました。', '電車に傘を忘れてしまった。', '電車に傘を忘れちゃった。', '電車の中に傘を忘れてしまいました。'] },
    sayPrompts: [
      { ja: '最近、うっかりしてしまったことは何ですか。', en: 'What’s something you did by accident recently?' },
      { ja: 'つい食べすぎてしまうものは何ですか。', en: 'What food do you always end up eating too much of?' },
    ],
    detect: {
      uses: [/[てで]しま(?:う|い|っ|わ|お|え)|[ちじ]ゃ(?:う|っ|お|わ)/.source],
      mistakes: [
        { re: /[てで]しまた|[ちじ]ゃた/.source, note: 'The past needs っ: しまった, ちゃった.', sample: 'かぎを忘れてしまた。' },
      ],
    },
    taeKim: tk('unintended', 'Unintended Actions'),
  },

  // ───────────── Generic nouns: ところ ─────────────
  {
    id: 'ja.g.tokoro', lang: 'ja', order: 2201, level: 'N3', title: '〜ところ',
    meaning: 'about to / in the middle of / have just done',
    formation: {
      rule: 'dictionary form + ところ (about to) · ている + ところ (in the middle of) · た-form + ところ (just did)',
      examples: [{ from: '出る', to: '出るところ' }, { from: '作っている', to: '作っているところ' }, { from: '着いた', to: '着いたところ' }],
    },
    explanation: {
      en: 'ところ (“point”) pins an action to a moment. Dictionary form + ところ: about to do it (今から出るところ). ている + ところ: right in the middle of it (今ご飯を作っているところ). た + ところ: just this moment finished (今着いたところ). Compare たばかり, which can stretch further back (先月来たばかり) — たところ is only “just now”.',
      jaEasy: '「ところ」は 行動の タイミングを 言います。「〜るところ」は する 直前、「〜ているところ」は している 最中、「〜たところ」は した 直後です。',
    },
    contrasts: [
      { pattern: '〜たばかり', meaning: 'only recently did (can be weeks ago)', note: '先月来たばかり ✓ · 先月来たところ ✗' },
      { pattern: '〜ようとする', meaning: 'try to / be about to', note: '' },
    ],
    examples: [
      { ja: '今、家を出るところです。', en: 'I’m just about to leave the house.' },
      { ja: '今ちょうど、晩ごはんを作っているところ。', en: 'I’m right in the middle of making dinner.' },
      { ja: 'たった今、駅に着いたところです。', en: 'I’ve just this moment arrived at the station.' },
      { ja: '電話しようと思っていたところだよ。', en: 'I was just about to call you.' },
    ],
    checks: [
      { type: 'mcq', prompt: '「もう晩ごはん食べた？」「ううん、今から＿＿ところ。」', promptEn: '“Have you had dinner yet?” “No, I’m about to.”', options: ['食べる', '食べている', '食べた'], answer: 0, why: 'About to → dictionary form + ところ.' },
      { type: 'mcq', prompt: '「今、話せる？」「ごめん、今、会議を＿＿ところなんだ。」', promptEn: '“Can you talk?” “Sorry, I’m in the middle of a meeting.”', options: ['する', 'している', 'した'], answer: 1, why: 'In the middle → ている + ところ.' },
      { type: 'mcq', prompt: '先月日本に＿＿なので、まだ何も分かりません。', promptEn: 'I only came to Japan last month, so I don’t know anything yet.', options: ['来たところ', '来たばかり', '来るところ'], answer: 1, contrast: true, why: 'A month ago isn’t “this moment” → たばかり.' },
      { type: 'fill', prompt: '今、晩ごはんを＿＿ところです。', promptEn: 'I’m in the middle of making dinner right now. (作る)', accept: ['作っている', '作ってる', 'つくっている'], why: 'In the middle → 作っている + ところ.' },
      { type: 'fill', prompt: 'ちょうど今から出かける＿＿だったんです。', promptEn: 'I was just about to go out.', accept: ['ところ', '所'], why: 'Dictionary form + ところ = about to.' },
      { type: 'transform', prompt: '今、宿題をしている。', instruction: 'Say you’re right in the middle of it (〜ているところです).', accept: ['今、宿題をしているところです。'], why: 'している + ところです.' },
    ],
    pretest: { en: 'I’m just about to leave the house.', accept: ['今、家を出るところです。', '今から家を出るところです。', '今、家を出るところ。', 'これから家を出るところです。'] },
    sayPrompts: [
      { ja: '友だちから電話がかかってきました。今、何をしているところか説明してください。', en: 'A friend calls. Explain what you’re in the middle of right now.' },
      { ja: '「今、〜たところ」を使って、今日のことを話してください。', en: 'Talk about something you’ve just done today.' },
    ],
    detect: {
      uses: [/(?:る|ている|てる|た|だ)(?:ところ|所)(?=で[すし]|だ|。|なん|、|$)/.source],
      mistakes: [
        { re: /(?:先月|先週|去年|昨日|おととい)[^。]*たところ(?:だ|で)/.source, note: 'たところ is only for “just now”. For longer ago, use たばかり: 先月来たばかり.', sample: '先月日本に来たところです。' },
      ],
    },
    taeKim: tk('genericnouns', 'Special Expressions with Generic Nouns'),
  },

  // ───────────── Degrees of certainty ─────────────
  {
    id: 'ja.g.kamoshirenai', lang: 'ja', order: 2301, level: 'N4', title: '〜かもしれない',
    meaning: 'might / maybe (around 50%)',
    formation: {
      rule: 'plain form + かもしれない · noun / な-adj stem + かもしれない (no だ) · polite: かもしれません · casual: かも',
      examples: [{ from: '降る', to: '降るかもしれない' }, { from: '休み', to: '休みかもしれない' }, { from: '遅れる', to: '遅れるかも' }],
    },
    explanation: {
      en: 'かもしれない says something is possible but you’re not sure — roughly fifty-fifty. It attaches straight to the plain form; nouns and な-adjectives drop だ (雨かもしれない). Friends just say かも. For more confidence use でしょう / だろう (“probably”), and はず when you have solid reasons to expect it.',
      jaEasy: '「かもしれない」は「たぶん 半分ぐらい」の 気持ちです。名詞の あとに「だ」は いりません。友だちとは「かも」と 言います。',
    },
    contrasts: [
      { pattern: '〜でしょう / だろう', meaning: 'probably — more confident', note: '' },
      { pattern: '〜はず', meaning: 'should be — expected for good reasons', note: '' },
    ],
    examples: [
      { ja: '午後から雨が降るかもしれません。', en: 'It might rain from the afternoon.' },
      { ja: '道が混んでいるから、少し遅れるかもしれない。', en: 'The roads are busy, so I might be a bit late.' },
      { ja: 'あの人、どこかで会ったことがあるかも。', en: 'I might have met that person somewhere.' },
      { ja: '明日は休みかもしれない。', en: 'Tomorrow might be a day off.' },
    ],
    checks: [
      { type: 'mcq', prompt: '空が暗いね。雨が＿＿。', promptEn: 'The sky’s dark. It might rain.', options: ['降るかもしれない', '降るそうだ', '降るつもりだ'], answer: 0, why: 'Your own guess, not sure → かもしれない. そうだ would be something you heard.' },
      { type: 'mcq', prompt: '田中さんは十時に出発したから、もう着いている＿＿。', promptEn: 'Tanaka left at ten, so they should have arrived by now.', options: ['かもしれない', 'はずだ', 'つもりだ'], answer: 1, contrast: true, why: '“Should” from a solid reason → はずだ.' },
      { type: 'fill', prompt: '明日は雪＿＿。', promptEn: 'It might snow tomorrow.', accept: ['かもしれない', 'かもしれません', 'かも'], why: 'Noun + かもしれない, without だ.' },
      { type: 'fill', prompt: 'あの店、今日は休み＿＿。電話してみよう。', promptEn: 'That shop might be closed today. Let’s call and check.', accept: ['かもしれない', 'かもしれません', 'かも'], why: 'Noun + かもしれない.' },
      { type: 'transform', prompt: '彼は来ない。', instruction: 'Make it “he might not come” (polite).', accept: ['彼は来ないかもしれません。'], why: 'ない form + かもしれません.' },
    ],
    pretest: { en: 'It might rain this afternoon.', accept: ['午後、雨が降るかもしれません。', '午後から雨が降るかもしれない。', '午後は雨が降るかもしれません。', '午後、雨かもしれない。'] },
    sayPrompts: [
      { ja: '来年の今ごろ、あなたは何をしていると思いますか。「かもしれない」を使って答えてください。', en: 'What might you be doing this time next year?' },
      { ja: '週末の予定について、「かもしれない」を使って話してください。', en: 'Talk about your possible weekend plans.' },
    ],
    detect: {
      uses: [/かも(?:しれ|知れ)|かも(?=[。！？、ねよな!?]|$)/.source],
      mistakes: [
        { re: /だかも(?:しれ|知れ)/.source, note: 'No だ before かもしれない: 雨かもしれない.', sample: '明日は雨だかもしれない。' },
      ],
    },
    taeKim: tk('certainty', 'Various degrees of certainty'),
  },

  // ───────────── Expressing amounts ─────────────
  {
    id: 'ja.g.shika', lang: 'ja', order: 2401, level: 'N4', title: '〜しか〜ない',
    meaning: 'only / nothing but (less than you’d like)',
    formation: {
      rule: 'noun (+ particle) + しか + negative verb · replaces が / を; keeps other particles (東京にしか)',
      examples: [{ from: '千円ある', to: '千円しかない' }, { from: '現金が使える', to: '現金しか使えない' }, { from: '一回行った', to: '一回しか行ったことがない' }],
    },
    explanation: {
      en: 'しか means “only”, and it must be followed by a negative: 千円しかない “I only have 1,000 yen”. It stresses that it’s less than you’d like or expect. だけ also means “only” but is neutral and goes with positive verbs (千円だけある). しか replaces が and を, but stays after other particles: 東京にしか行ったことがない.',
      jaEasy: '「しか」は「それだけ」と いう いみで、後ろは かならず 否定（〜ない）です。「少ない」と いう 気持ちが あります。「だけ」は 肯定でも 使えます。',
    },
    contrasts: [
      { pattern: '〜だけ', meaning: 'only — neutral, positive verb', note: 'ひらがなだけ書ける = ひらがなしか書けない.' },
      { pattern: '〜ばかり', meaning: 'nothing but (too much of one thing)', note: '' },
    ],
    examples: [
      { ja: '財布に千円しかない。', en: 'I’ve only got 1,000 yen in my wallet.' },
      { ja: '日本には一回しか行ったことがありません。', en: 'I’ve only been to Japan once.' },
      { ja: 'この店は現金しか使えません。', en: 'This shop only takes cash.' },
      { ja: '朝はコーヒーしか飲まない。', en: 'In the morning I only drink coffee.' },
    ],
    checks: [
      { type: 'mcq', prompt: '時間が五分＿＿ありません。急ぎましょう。', promptEn: 'We’ve only got five minutes. Let’s hurry.', options: ['しか', 'だけ', 'ばかり'], answer: 0, why: 'Followed by a negative (ありません) → しか.' },
      { type: 'mcq', prompt: 'ひらがな＿＿書けます。', promptEn: 'I can write only hiragana.', options: ['しか', 'だけ', 'も'], answer: 1, contrast: true, why: 'The verb is positive (書けます) → だけ. しか needs a negative.' },
      { type: 'fill', prompt: 'この店はカード＿＿使えません。', promptEn: 'This shop only takes cards.', accept: ['しか'], why: 'しか + negative = only.' },
      { type: 'fill', prompt: '昨日は三時間＿＿寝られなかった。', promptEn: 'I could only sleep three hours last night.', accept: ['しか'], why: 'しか + negative (寝られなかった).' },
      { type: 'transform', prompt: '財布に千円だけあります。', instruction: 'Say it with しか (stressing it’s not much).', accept: ['財布に千円しかありません。', '財布に千円しかない。'], why: 'だけある → しかない.' },
    ],
    pretest: { en: 'I’ve only been to Japan once.', accept: ['日本には一回しか行ったことがありません。', '日本に一回しか行ったことがない。', '日本には一度しか行ったことがありません。', '日本に一度しか行ったことがない。'] },
    sayPrompts: [
      { ja: '今、財布にいくらありますか。', en: 'How much money do you have in your wallet right now?' },
      { ja: '日本語で、まだ少ししかできないことは何ですか。', en: 'What can you still only do a little of in Japanese?' },
    ],
    detect: {
      uses: [/(?<![しただ])しか(?![しもた])[^。]{0,20}?(?:ない|ません|なかっ|なく|ず)/.source],
      mistakes: [
        { re: /(?<![しただ])しか(?![しもた])[^。、]{0,15}?(?:ます|ました)(?=[。！]|$)/.source, note: 'しか needs a negative: 千円しかない. With a positive verb, use だけ.', sample: '千円しかあります。' },
      ],
    },
    taeKim: tk('amount', 'Expressing Amounts'),
  },
  {
    id: 'ja.g.bakari', lang: 'ja', order: 2402, level: 'N3', title: '〜ばかり・〜てばかりいる',
    meaning: 'nothing but / always (too much of one thing)',
    formation: {
      rule: 'noun + ばかり · て-form + ばかりいる (do nothing but) · casual: ばっかり / ばっか',
      examples: [{ from: '肉', to: '肉ばかり食べる' }, { from: '遊ぶ', to: '遊んでばかりいる' }, { from: '文句', to: '文句ばっかり' }],
    },
    explanation: {
      en: 'ばかり means “nothing but / all the time”: there’s too much of one thing, usually with a note of criticism. Use noun + ばかり (肉ばかり食べる) or て-form + ばかりいる for something someone does constantly (ゲームしてばかりいる). Casual speech says ばっかり / ばっか. Don’t mix it up with だけ (neutral “only”) or たばかり (“just did”).',
      jaEasy: '「ばかり」は「そればっかりで よくない」と いう 気持ちです。「肉ばかり食べる」「遊んでばかりいる」の 形です。話す ときは「ばっかり」も 使います。',
    },
    contrasts: [
      { pattern: '〜たばかり', meaning: 'have just done', note: '食べたばかり = just ate.' },
      { pattern: '〜だけ', meaning: 'only — neutral', note: '' },
    ],
    examples: [
      { ja: '弟は肉ばかり食べて、野菜を食べない。', en: 'My brother eats nothing but meat and won’t touch vegetables.' },
      { ja: '遊んでばかりいないで、勉強しなさい。', en: 'Stop playing all the time and study.' },
      { ja: '最近、雨ばかりで嫌になる。', en: 'It’s been nothing but rain lately — I’m sick of it.' },
      { ja: '彼はいつも文句ばっかり言っている。', en: 'He’s always complaining.' },
    ],
    checks: [
      { type: 'mcq', prompt: '週末は寝て＿＿いた。', promptEn: 'I did nothing but sleep all weekend.', options: ['ばかり', 'だけ', 'しか'], answer: 0, why: 'て-form + ばかりいる = do nothing but.' },
      { type: 'mcq', prompt: 'さっき昼ごはんを＿＿なので、お腹がいっぱいです。', promptEn: 'I just had lunch a moment ago, so I’m full.', options: ['食べたばかり', '食べてばかり', '食べるばかり'], answer: 0, contrast: true, why: 'Just did → た-form + ばかり.' },
      { type: 'fill', prompt: 'うちの子はゲーム＿＿して、全然勉強しない。', promptEn: 'My kid does nothing but play games and never studies.', accept: ['ばかり', 'ばっかり', 'ばっか'], why: 'Noun + ばかり + する.' },
      { type: 'fill', prompt: '最近、悪いニュース＿＿だね。', promptEn: 'It’s been nothing but bad news lately.', accept: ['ばかり', 'ばっかり', 'ばっか'], why: 'Noun + ばかりだ.' },
      { type: 'transform', prompt: '彼はいつも文句を言っている。', instruction: 'Say he does nothing but complain (ばかり).', accept: ['彼はいつも文句を言ってばかりいる。', '彼は文句を言ってばかりいる。', '彼はいつも文句ばかり言っている。', '彼は文句ばかり言っている。'], why: '言ってばかりいる / 文句ばかり言っている.' },
    ],
    pretest: { en: 'My brother eats nothing but meat.', accept: ['弟は肉ばかり食べる。', '弟は肉ばかり食べています。', '弟は肉ばかり食べている。', '弟は肉ばっかり食べる。'] },
    sayPrompts: [
      { ja: '最近、何ばかりしていますか。', en: 'What have you been doing nothing but lately?' },
      { ja: '家族や友だちの「いつも〜ばかり」なところを話してください。', en: 'Talk about something a friend or family member always does too much.' },
    ],
    detect: {
      uses: [/(?<![ただ])ば(?:かり|っかり|っか)/.source],
      mistakes: [
        { re: /[てで]ばかりす/.source, note: 'With a verb, it’s 〜てばかりいる, not 〜てばかりする.', sample: '毎日ゲームをしてばかりする。' },
      ],
    },
    taeKim: tk('amount', 'Expressing Amounts'),
  },

  // ───────────── Similarity and hearsay ─────────────
  {
    id: 'ja.g.sou-looks', lang: 'ja', order: 2501, level: 'N4', title: '〜そう（様子）',
    meaning: 'looks (like) / seems about to — from what you see',
    formation: {
      rule: 'verb stem + そう (降りそう) · い-adj: drop い + そう (おいしそう) · な-adj + そう (元気そう) · いい → よさそう · ない → なさそう · before a noun: そうな',
      examples: [{ from: 'おいしい', to: 'おいしそう' }, { from: '降る', to: '降りそう' }, { from: 'いい', to: 'よさそう' }, { from: '元気', to: '元気そう' }],
    },
    explanation: {
      en: 'Stem + そう describes how something looks to you right now: おいしそう “looks tasty”, 雨が降りそう “looks like it’s about to rain”. It’s your own impression from what you can see. Irregulars: いい → よさそう, ない → なさそう. It doesn’t attach to nouns (use みたい). Don’t confuse it with plain form + そうだ, which means “I heard that…”.',
      jaEasy: '「〜そう」は、見た かんじを 言います。「おいしそう」「降りそう」。「いい」は「よさそう」に なります。ふつう形 + 「そうだ」は 聞いた 話なので、ちがう いみです。',
    },
    contrasts: [
      { pattern: '降るそうだ（伝聞）', meaning: 'plain form + そうだ — I heard that…', note: '降るそうだ (I hear it’ll rain) vs 降りそうだ (looks like rain).' },
      { pattern: '〜みたい / 〜ようだ', meaning: 'seems — judging from clues', note: '' },
    ],
    examples: [
      { ja: 'このケーキ、おいしそう！', en: 'This cake looks delicious!' },
      { ja: '空が暗くなってきた。雨が降りそうだ。', en: 'The sky’s getting dark. Looks like it’s going to rain.' },
      { ja: '田中さん、今日は元気がなさそうですね。', en: 'You look a bit down today, Tanaka.' },
      { ja: '楽しそうな写真ですね。', en: 'What a fun-looking photo.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'このラーメン、すごく＿＿！', promptEn: 'This ramen looks really good!', options: ['おいしそう', 'おいしいそう', 'おいしいらしい'], answer: 0, why: 'How it looks → drop い + そう.' },
      { type: 'mcq', prompt: '天気予報によると、明日は雨が＿＿。', promptEn: 'According to the forecast, it’s going to rain tomorrow.', options: ['降りそうです', '降るそうです', '降りそうな'], answer: 1, contrast: true, why: 'Information from the forecast → hearsay: plain form + そうです.' },
      { type: 'fill', prompt: 'あの映画、＿＿ね。一緒に見に行こうよ。', promptEn: 'That film looks good. Let’s go and see it together. (いい)', accept: ['よさそう', '良さそう', 'よさそうだ', '良さそうだ'], why: 'いい → よさそう.' },
      { type: 'fill', prompt: 'シャツのボタンが今にも取れ＿＿だよ。', promptEn: 'Your shirt button looks like it’s about to come off.', accept: ['そう'], why: 'Stem 取れ + そう = about to.' },
      { type: 'transform', prompt: '田中さんは忙しい。', instruction: 'Say Tanaka looks busy (polite).', accept: ['田中さんは忙しそうです。'], why: '忙しい → 忙しそう.' },
    ],
    pretest: { en: 'This cake looks delicious.', accept: ['このケーキはおいしそうです。', 'このケーキ、おいしそう。', 'このケーキはおいしそうだ。', 'このケーキ、おいしそうですね。'] },
    sayPrompts: [
      { ja: '窓の外を見てください。今日の天気はどうなりそうですか。', en: 'Look outside. What does the weather look like it’ll do today?' },
      { ja: '最近見た写真や人について、「〜そう」を使って話してください。', en: 'Describe a photo or person you saw recently — how did they look?' },
    ],
    detect: {
      uses: [/(?<!ご)(?:[きぎしちにびみりえけげせてねべめれ一-龯々]|よさ|良さ|なさ)そう/.source],
      mistakes: [
        { re: /いさそう/.source, note: 'いい is irregular: よさそう.', sample: 'この店、いさそうだね。' },
        { re: /(?:学生|先生|日本人|子供)そう(?:だ|です|な)/.source, note: 'そう (looks) doesn’t attach to nouns. Use みたい / のよう: 学生みたい.', sample: '彼は学生そうだ。' },
      ],
    },
    taeKim: tk('similarity', 'Similarity or hearsay'),
  },
  {
    id: 'ja.g.sou-hearsay', lang: 'ja', order: 2502, level: 'N4', title: '〜そうだ（伝聞）',
    meaning: 'I hear that / apparently (passing on information)',
    formation: {
      rule: 'plain form + そうだ / そうです · noun / な-adj + だそうだ · the source: 〜によると / 〜の話では',
      examples: [{ from: '降る', to: '降るそうだ' }, { from: 'おいしい', to: 'おいしいそうだ' }, { from: '休み', to: '休みだそうだ' }, { from: '結婚した', to: '結婚したそうだ' }],
    },
    explanation: {
      en: 'Plain form + そうだ passes on something you heard or read: 明日は雪が降るそうです “I hear it’ll snow tomorrow”. Nouns and な-adjectives need だ (休みだそうだ). The source often comes first with によると. そうだ itself doesn’t change for tense — the verb before it does (行ったそうだ). Don’t confuse it with stem + そう (“looks like”).',
      jaEasy: '「ふつう形 + そうだ」は、聞いた ことや 読んだ ことを 人に 伝える ときに 使います。名詞は「休みだそうだ」です。「〜によると」と いっしょに よく 使います。',
    },
    contrasts: [
      { pattern: '〜そう（様子）', meaning: 'stem + そう — looks like (what you see)', note: '' },
      { pattern: '〜らしい', meaning: 'apparently — hearsay with more distance', note: '' },
    ],
    examples: [
      { ja: '天気予報によると、明日は雪が降るそうです。', en: 'According to the forecast, it’s going to snow tomorrow.' },
      { ja: '田中さんは来月結婚するそうだよ。', en: 'I hear Tanaka is getting married next month.' },
      { ja: 'あの店のラーメンはとてもおいしいそうです。', en: 'Apparently the ramen at that place is really good.' },
      { ja: '駅前の店は今日休みだそうです。', en: 'I heard the shop by the station is closed today.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'ニュースによると、電車が＿＿。', promptEn: 'According to the news, the trains have stopped.', options: ['止まったそうです', '止まりそうです', '止まるつもりです'], answer: 0, why: 'Information from the news → past plain form + そうです.' },
      { type: 'mcq', prompt: 'あ、危ない！その棚、＿＿よ。', promptEn: 'Careful! That shelf looks like it’s about to fall over.', options: ['倒れるそうだ', '倒れそうだ', '倒れたそうだ'], answer: 1, contrast: true, why: 'What you see right now → stem + そう.' },
      { type: 'fill', prompt: '先生の話では、来週テスト＿＿。', promptEn: 'According to the teacher, there’s a test next week.', accept: ['だそうです', 'だそうだ', 'があるそうです', 'があるそうだ'], why: 'Noun + だそうです (or がある + そうです).' },
      { type: 'fill', prompt: '山田さんのお姉さんは、すごく優し＿＿。', promptEn: 'I hear Yamada’s sister is really kind. (hearsay, not “looks”)', accept: ['いそうだ', 'いそうです', 'いそうだよ'], why: 'For hearsay the い-adjective stays whole: 優しい + そうだ. 優しそうだ would mean “she looks kind”.' },
      { type: 'transform', prompt: '田中さんは来月結婚する。', instruction: 'Pass it on as something you heard (〜そうです).', accept: ['田中さんは来月結婚するそうです。'], why: 'Plain form + そうです.' },
    ],
    pretest: { en: 'According to the forecast, it’s going to snow tomorrow.', accept: ['天気予報によると、明日は雪が降るそうです。', '天気予報によると、明日は雪だそうです。', '天気予報では、明日は雪が降るそうです。', '天気予報によると明日雪が降るそうだ。'] },
    sayPrompts: [
      { ja: '最近聞いたニュースや、友だちから聞いた話を教えてください。', en: 'Pass on some news or gossip you heard recently.' },
      { ja: '天気予報によると、明日の天気はどうですか。', en: 'What does the forecast say about tomorrow?' },
    ],
    detect: {
      uses: [/(?<!かわ)[うくぐすつぬぶむるいただ]そう(?:だ|です)/.source],
      mistakes: [
        { re: /(?:雨|学生|先生|試験|テスト|日本人)そう(?:です|だ)/.source, note: 'Nouns need だ before hearsay そうだ: 雨だそうです.', sample: '明日は雨そうです。' },
      ],
    },
    taeKim: tk('similarity', 'Similarity or hearsay'),
  },
  {
    id: 'ja.g.rashii', lang: 'ja', order: 2503, level: 'N3', title: '〜らしい',
    meaning: 'apparently / it seems · typical of, true to (noun + らしい)',
    formation: {
      rule: 'plain form + らしい · noun / な-adj stem + らしい (no だ) · noun + らしい = typical of (春らしい, 男らしい) · conjugates like an い-adjective (らしくない)',
      examples: [{ from: '辞めた', to: '辞めたらしい' }, { from: '休み', to: '休みらしい' }, { from: '春', to: '春らしい天気' }, { from: '君', to: '君らしくない' }],
    },
    explanation: {
      en: 'らしい has two uses. After a sentence it means “apparently / it seems”, based on something you heard or indirect clues, keeping some distance: 彼は会社を辞めたらしい. After a noun it can mean “typical of, true to”: 春らしい天気 (real spring weather), あなたらしい (so like you). It conjugates like an い-adjective: らしくない “not like (you)”.',
      jaEasy: '「らしい」は 聞いた 話や ようすから「〜みたいだ」と 言う ときに 使います。「春らしい」「君らしい」のように「〜に ぴったりな」と いう いみも あります。',
    },
    contrasts: [
      { pattern: '〜そうだ（伝聞）', meaning: 'plain form + そうだ — I heard (a clear report)', note: '' },
      { pattern: '〜そう（様子）', meaning: 'stem + そう — looks like (what you see)', note: '' },
    ],
    examples: [
      { ja: '隣の家に新しい人が引っ越してきたらしい。', en: 'Apparently someone new has moved in next door.' },
      { ja: 'あの店は来月閉まるらしいよ。', en: 'I hear that shop’s closing next month.' },
      { ja: '今日は春らしい暖かい日だ。', en: 'It’s a warm, real spring day today.' },
      { ja: '一人で悩むなんて、君らしくないね。', en: 'Worrying alone like this isn’t like you.' },
    ],
    checks: [
      { type: 'mcq', prompt: '山田さん、最近見ないね。会社を＿＿よ。', promptEn: 'We haven’t seen Yamada lately. Apparently they quit the company.', options: ['辞めたらしい', '辞めそうだ', '辞めるつもりだ'], answer: 0, why: 'Something you heard about → plain past + らしい.' },
      { type: 'mcq', prompt: '今日は暖かくて、本当に春＿＿天気ですね。', promptEn: 'It’s warm today — real spring weather.', options: ['らしい', 'みたい', 'そうな'], answer: 0, why: 'Noun + らしい = typical of. みたい would need な before a noun.' },
      { type: 'mcq', prompt: 'このケーキ、＿＿ね。', promptEn: 'This cake looks tasty.', options: ['おいしいらしい', 'おいしそう', 'おいしいそう'], answer: 1, contrast: true, why: 'What you see right now → stem + そう.' },
      { type: 'fill', prompt: '最近、学生＿＿学生が少ない。', promptEn: 'These days there aren’t many students who act like real students.', accept: ['らしい'], why: 'Noun + らしい + noun = a typical, proper (student).' },
      { type: 'fill', prompt: 'いつも元気なのに、今日は君＿＿ないね。', promptEn: 'You’re usually so cheerful — today you’re not yourself.', accept: ['らしく'], why: 'らしい → らしくない (like an い-adjective).' },
      { type: 'transform', prompt: 'あの店は来月閉まる。', instruction: 'Say it as something you heard, with らしい.', accept: ['あの店は来月閉まるらしい。', 'あの店は来月閉まるらしいです。', 'あの店は来月閉まるらしいよ。'], why: 'Plain form + らしい.' },
    ],
    pretest: { en: 'Apparently someone new moved in next door.', accept: ['隣に新しい人が引っ越してきたらしい。', '隣の家に新しい人が引っ越してきたらしい。', '隣に新しい人が引っ越してきたらしいです。', '隣に誰か新しい人が引っ越してきたらしい。'] },
    sayPrompts: [
      { ja: '最近うわさで聞いたことを話してください。', en: 'Share a rumour you heard recently.' },
      { ja: 'あなたらしいと思うことは何ですか。', en: 'What’s something that’s very “you”?' },
    ],
    detect: {
      uses: [/(?<!めず|すば|あた|く|暮)らし(?:い|く|かっ)/.source],
      mistakes: [
        { re: /だらし(?:い|く(?!な))/.source, note: 'No だ before らしい: 雨らしい, 休みらしい.', sample: '明日は雨だらしい。' },
      ],
    },
    taeKim: tk('similarity', 'Similarity or hearsay'),
  },
  {
    id: 'ja.g.you-da', lang: 'ja', order: 2504, level: 'N3', title: '〜ようだ・〜みたいだ',
    meaning: 'it seems / looks like (judging from what I notice) · like…',
    formation: {
      rule: 'plain form + ようだ / みたいだ · noun: のようだ but noun + みたいだ · な-adj: なようだ but stem + みたいだ · みたい is casual, ようだ more formal',
      examples: [{ from: '帰った', to: '帰ったようだ · 帰ったみたい' }, { from: '雨', to: '雨のようだ · 雨みたい' }, { from: '静か', to: '静かなようだ · 静かみたい' }],
    },
    explanation: {
      en: 'ようだ and みたいだ give your own judgement from evidence you notice — sounds, signs, the situation: 誰か来たようだ “someone seems to have come”. みたい is the casual version. Watch the joins: 雨のようだ / 雨みたいだ, 静かなようだ / 静かみたいだ. Both also mean “like”: 夢のよう / 夢みたい. Compare stem + そう (looks, at a glance) and らしい (heard from others).',
      jaEasy: '「ようだ」「みたいだ」は、自分が 見たり 聞いたり した ことから 考えて 言う ときに 使います。「みたい」は 話し言葉です。名詞は「雨のようだ」「雨みたいだ」です。',
    },
    contrasts: [
      { pattern: '〜そう（様子）', meaning: 'stem + そう — looks (at a glance)', note: '' },
      { pattern: '〜らしい', meaning: 'apparently (heard from others)', note: '' },
    ],
    examples: [
      { ja: '電気が消えている。田中さんはもう帰ったようだ。', en: 'The lights are off. Tanaka seems to have gone home already.' },
      { ja: '外がにぎやかだね。お祭りをやっているみたい。', en: 'It’s lively outside — looks like there’s a festival on.' },
      { ja: '風邪をひいたみたいで、のどが痛い。', en: 'I think I’ve caught a cold; my throat hurts.' },
      { ja: 'まるで夢のようです。', en: 'It’s just like a dream.' },
    ],
    checks: [
      { type: 'mcq', prompt: '道がぬれている。夜中に雨が＿＿。', promptEn: 'The road is wet. It seems it rained during the night.', options: ['降ったようだ', '降りそうだ', '降るつもりだ'], answer: 0, why: 'A judgement from a clue (the wet road) → ようだ.' },
      { type: 'mcq', prompt: '外は＿＿だね。傘を持っていこう。', promptEn: 'Looks like it’s raining outside. Let’s take umbrellas.', options: ['雨みたい', '雨のみたい', '雨なみたい'], answer: 0, why: 'Nouns join みたい directly: 雨みたい.' },
      { type: 'mcq', prompt: 'この辺りは、夜になると＿＿です。', promptEn: 'This area seems to get quiet at night.', options: ['静かなよう', '静かのよう', '静かよう'], answer: 0, why: 'な-adjectives take な before ようだ: 静かなようだ.' },
      { type: 'fill', prompt: 'まるで夢の＿＿です。', promptEn: 'It’s just like a dream.', accept: ['よう'], why: 'Noun + の + ようだ. みたい can’t follow の.' },
      { type: 'fill', prompt: '頭が痛い。風邪をひいた＿＿。', promptEn: 'My head hurts. I think I’ve caught a cold. (judging from the signs, casual)', accept: ['みたい', 'みたいだ', 'ようだ'], why: 'Your judgement from symptoms → みたい (casual) / ようだ.' },
      { type: 'transform', prompt: '誰かが来た。', instruction: 'You heard a noise. Say “someone seems to have come” (〜ようです).', accept: ['誰かが来たようです。', '誰か来たようです。'], why: 'Plain past + ようです.' },
    ],
    pretest: { en: 'The lights are off. He seems to have gone home already.', accept: ['電気が消えている。彼はもう帰ったようだ。', '電気が消えている。もう帰ったみたい。', '電気が消えています。もう帰ったようです。', '電気が消えてる。もう帰ったみたいだ。'] },
    sayPrompts: [
      { ja: '窓の外の様子を見て、「〜ようだ／みたいだ」で説明してください。', en: 'Look outside and say what seems to be happening.' },
      { ja: '最近の体の調子はどうですか。', en: 'How have you been feeling physically lately?' },
    ],
    detect: {
      uses: [/(?:の|な|[うくぐすつぬぶむるいた])よう(?:だ|です|で|に見|な(?!ら))/.source, /(?<![てで])みたい(?:だ|です|で|に|な|。|！|ね|$)/.source],
      mistakes: [
        { re: /[一-龯々]のみたい(?:だ|です|な)/.source, note: 'No の before みたい: 雨みたい (but 雨のよう).', sample: '外は雨のみたいだ。' },
        { re: /(?:静か|元気|好き|有名|便利|暇|大変)よう(?:だ|です)/.source, note: 'な-adjectives take な before ようだ: 元気なようだ.', sample: '彼は元気ようです。' },
      ],
    },
    taeKim: tk('similarity', 'Similarity or hearsay'),
  },

  // ───────────── Using 方 ─────────────
  {
    id: 'ja.g.hou-ga-ii', lang: 'ja', order: 2601, level: 'N4', title: '〜ほうがいい',
    meaning: 'you’d better / you should (advice)',
    formation: {
      rule: 'た-form + ほうがいい (do it) · ない-form + ほうがいい (don’t) · soften with と思います / よ',
      examples: [{ from: '行く', to: '行ったほうがいい' }, { from: '飲まない', to: '飲まないほうがいい' }, { from: '予約する', to: '予約したほうがいい' }],
    },
    explanation: {
      en: 'ほうがいい gives advice: “you’d better / you should”. To recommend doing something, use the た-form: 早く寝たほうがいい. To advise against, use the ない-form: 飲まないほうがいい (not 飲まなかった). It’s fairly strong, so soften it with と思います or よ, and avoid it with superiors. 〜たらどう？ is a lighter suggestion; べき is a moral “ought to”.',
      jaEasy: '「ほうがいい」は アドバイスです。する ときは「〜たほうがいい」、しない ときは「〜ないほうがいい」です。目上の 人には あまり 使いません。',
    },
    contrasts: [
      { pattern: '〜べき', meaning: 'ought to — duty, morals', note: '' },
      { pattern: '〜たらどう？', meaning: 'why don’t you…? — lighter', note: '' },
    ],
    examples: [
      { ja: '熱があるなら、病院に行ったほうがいいですよ。', en: 'If you have a fever, you should go to the doctor.' },
      { ja: '夜遅くに一人で歩かないほうがいい。', en: 'You’d better not walk alone late at night.' },
      { ja: '京都は人が多いから、朝早く行ったほうがいいと思う。', en: 'Kyoto gets crowded, so I think it’s better to go early in the morning.' },
      { ja: '予約したほうがいいですか。', en: 'Should I make a reservation?' },
    ],
    checks: [
      { type: 'mcq', prompt: '顔色が悪いよ。今日は早く＿＿ほうがいいよ。', promptEn: 'You look pale. You should go home early today.', options: ['帰った', '帰ろう', '帰って'], answer: 0, why: 'Advice to do something → た-form + ほうがいい.' },
      { type: 'mcq', prompt: 'その水は＿＿ほうがいいですよ。', promptEn: 'You’d better not drink that water.', options: ['飲まない', '飲まなかった', '飲んでない'], answer: 0, why: 'Advice not to → ない-form (present) + ほうがいい.' },
      { type: 'fill', prompt: '雨が降りそうだから、傘を持って＿＿ほうがいいよ。', promptEn: 'It looks like rain, so you should take an umbrella.', accept: ['いった', '行った', 'おいた'], why: '持っていく → 持っていった + ほうがいい (持っておいた also works).' },
      { type: 'fill', prompt: '人気の店だから、予約＿＿ほうがいいですよ。', promptEn: 'It’s a popular place, so you’d better book.', accept: ['した', 'しておいた'], why: 'する → した + ほうがいい.' },
      { type: 'transform', prompt: '夜遅くまでゲームをしない。', instruction: 'Turn it into advice: “You’d better not play games late into the night.”', accept: ['夜遅くまでゲームをしないほうがいい。', '夜遅くまでゲームをしないほうがいいですよ。', '夜遅くまでゲームをしないほうがいいよ。', '夜遅くまでゲームをしない方がいい。'], why: 'ない-form + ほうがいい.' },
    ],
    pretest: { en: 'If you have a fever, you should go to the doctor.', accept: ['熱があるなら、病院に行ったほうがいいですよ。', '熱があるなら、病院に行ったほうがいい。', '熱があったら、病院に行ったほうがいいです。', '熱があるなら病院に行った方がいいよ。'] },
    sayPrompts: [
      { ja: '初めて日本に行く人に、アドバイスをしてください。', en: 'Give advice to someone going to Japan for the first time.' },
      { ja: '日本語の勉強で、しないほうがいいことは何だと思いますか。', en: 'What do you think people should avoid when studying Japanese?' },
    ],
    detect: {
      uses: [/(?:ほう|方)が(?:いい|良い|よか|よろし)/.source],
      mistakes: [
        { re: /なかった(?:ほう|方)が(?:いい|良い)/.source, note: 'For “better not”, use the present ない-form: 飲まないほうがいい.', sample: 'その水は飲まなかったほうがいい。' },
        { re: /[てで](?:ほう|方)が(?:いい|良い)/.source, note: 'Use the た-form: 行ったほうがいい.', sample: '病院に行ってほうがいい。' },
      ],
    },
    taeKim: tk('comparison', 'Using 「方」 and 「よる」'),
  },

  // ───────────── Easy / hard to do ─────────────
  {
    id: 'ja.g.yasui-nikui', lang: 'ja', order: 2701, level: 'N4', title: '〜やすい・〜にくい',
    meaning: 'easy to (do) / hard to (do)',
    formation: {
      rule: 'verb stem + やすい / にくい · conjugate like い-adjectives (読みやすかった, 分かりにくくて) · casual cousin: 〜づらい',
      examples: [{ from: '読む', to: '読みやすい' }, { from: '歩く', to: '歩きにくい' }, { from: '分かる', to: '分かりやすい' }],
    },
    explanation: {
      en: 'Add やすい or にくい to a verb stem to say how easy or hard something is to do: 読みやすい本 (an easy-to-read book), 歩きにくい靴 (shoes that are hard to walk in). They also describe tendencies: この服は汚れやすい (gets dirty easily). They behave like い-adjectives. づらい is close to にくい but stresses the difficulty you feel (言いづらい “awkward to say”).',
      jaEasy: '動詞の ます形 + 「やすい」「にくい」で、かんたんか むずかしいかを 言います。「読みやすい」「歩きにくい」。い形容詞と 同じように 変わります。',
    },
    contrasts: [
      { pattern: '〜のが簡単 / 難しい', meaning: 'doing X is easy / hard', note: '読むのが難しい ≈ 読みにくい.' },
      { pattern: '〜がち', meaning: 'tend to (usually bad)', note: '' },
    ],
    examples: [
      { ja: 'この本は字が大きくて読みやすい。', en: 'This book has big print, so it’s easy to read.' },
      { ja: 'このペンは書きにくいです。', en: 'This pen is hard to write with.' },
      { ja: '先生の説明は分かりやすかった。', en: 'The teacher’s explanation was easy to understand.' },
      { ja: '冬は風邪をひきやすいので、気をつけてください。', en: 'It’s easy to catch a cold in winter, so take care.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'このアプリは使い＿＿から、おすすめです。', promptEn: 'This app is easy to use, so I recommend it.', options: ['やすい', 'にくい', 'すぎる'], answer: 0, why: 'Easy to use → stem + やすい.' },
      { type: 'mcq', prompt: 'この靴は＿＿ので、旅行には向いていない。', promptEn: 'These shoes are hard to walk in, so they’re no good for travelling.', options: ['歩きにくい', '歩くにくい', '歩けやすい'], answer: 0, why: 'Stem (歩き) + にくい.' },
      { type: 'fill', prompt: 'この地図は分かり＿＿。もっと詳しいのはありますか。', promptEn: 'This map is hard to understand. Is there a more detailed one?', accept: ['にくい', 'にくいです', 'づらい', 'づらいです'], why: 'Hard to understand → 分かりにくい.' },
      { type: 'fill', prompt: '白いシャツは汚れ＿＿から、気をつけてね。', promptEn: 'White shirts get dirty easily, so be careful.', accept: ['やすい'], why: 'A tendency to happen easily → やすい.' },
      { type: 'transform', prompt: 'この本は読むのが簡単です。', instruction: 'Say it with 〜やすい.', accept: ['この本は読みやすいです。'], why: '読む → 読み + やすい.' },
    ],
    pretest: { en: 'This book is easy to read.', accept: ['この本は読みやすいです。', 'この本は読みやすい。', 'この本、読みやすい。'] },
    sayPrompts: [
      { ja: 'あなたの町は住みやすいですか。どうしてですか。', en: 'Is your town easy to live in? Why?' },
      { ja: '日本語で、言いにくい音や言葉はありますか。', en: 'Are there Japanese sounds or words you find hard to say?' },
    ],
    detect: {
      uses: [/(?:[いきしちにひみりぎびえけせてねべめれ]|見|寝|着|出)(?:やす(?:い|く|かっ|そう)|にく(?:い|く|かっ|そう)|づら(?:い|く|かっ))/.source],
      mistakes: [
        { re: /[うくすつぬむる](?:やすい|にくい)/.source, note: 'Use the ます-stem: 読みやすい, not 読むやすい.', sample: 'この本は読むやすい。' },
      ],
    },
    taeKim: tk('easyhard', 'Actions that are easy or hard to do'),
  },

  // ───────────── More negative verbs ─────────────
  {
    id: 'ja.g.naide-zuni', lang: 'ja', order: 2801, level: 'N3', title: '〜ないで・〜ずに',
    meaning: 'without doing',
    formation: {
      rule: 'ない-form + で (食べないで) · ない-form minus ない + ずに (食べずに) · する → せずに · 来る → 来ずに (こずに)',
      examples: [{ from: '食べない', to: '食べないで · 食べずに' }, { from: '言わない', to: '言わないで · 言わずに' }, { from: 'しない', to: 'しないで · せずに' }],
    },
    explanation: {
      en: 'ないで and ずに both mean “without doing”: 朝ごはんを食べないで出かけた “I went out without eating breakfast”. ずに sounds a bit more formal or written. Careful: する becomes せずに, not しずに. ないで also makes requests (〜ないでください); ずに can’t. Don’t confuse with なくて, which gives a reason (食べなくて、お腹がすいた).',
      jaEasy: '「ないで」と「ずに」は「〜しないで、ほかの ことを する」と いう いみです。「ずに」は 少し かたい 言い方です。「する」は「せずに」です。',
    },
    contrasts: [
      { pattern: '〜なくて', meaning: 'not…, so (reason)', note: '' },
      { pattern: '〜ないでください', meaning: 'please don’t', note: 'A request, a different use of ないで.' },
    ],
    examples: [
      { ja: '今朝は朝ごはんを食べないで家を出た。', en: 'I left the house this morning without eating breakfast.' },
      { ja: '辞書を使わずに、この本を読みました。', en: 'I read this book without using a dictionary.' },
      { ja: '誰にも言わないで、一人で悩んでいた。', en: 'I was worrying on my own without telling anyone.' },
      { ja: '勉強せずに試験を受けた。', en: 'I took the exam without studying.' },
    ],
    checks: [
      { type: 'mcq', prompt: '昨日は疲れていて、お風呂に＿＿寝てしまった。', promptEn: 'I was tired yesterday and fell asleep without having a bath.', options: ['入らないで', '入らなくて', '入らないと'], answer: 0, why: '“Without doing” → ないで. なくて would give a reason.' },
      { type: 'mcq', prompt: '彼は何も＿＿、帰ってしまった。', promptEn: 'He went home without saying anything.', options: ['言わずに', '言わなくて', '言いずに'], answer: 0, why: '言う → 言わない → 言わずに.' },
      { type: 'fill', prompt: '一度も休ま＿＿、十キロ走った。', promptEn: 'I ran ten kilometres without stopping once.', accept: ['ずに', 'ないで'], why: '休まない → 休まずに / 休まないで.' },
      { type: 'fill', prompt: '昨日は勉強＿＿、寝てしまった。', promptEn: 'Yesterday I fell asleep without studying. (the ずに form of する)', accept: ['せずに'], why: 'する → せずに.' },
      { type: 'transform', prompt: '傘を持たないで出かけた。', instruction: 'Rewrite with 〜ずに.', accept: ['傘を持たずに出かけた。'], why: '持たないで → 持たずに.' },
    ],
    pretest: { en: 'I left the house without eating breakfast.', accept: ['朝ごはんを食べないで家を出た。', '朝ごはんを食べずに家を出た。', '朝ごはんを食べないで家を出ました。', '朝ごはんを食べずに家を出ました。'] },
    sayPrompts: [
      { ja: '何かをしないで出かけて、困ったことはありますか。', en: 'Have you ever gone out without doing something and regretted it?' },
      { ja: '辞書を使わずに読めるものは何ですか。', en: 'What can you read without a dictionary?' },
    ],
    detect: {
      uses: [/ないで(?!ください|下さい|くれ|ほしい|欲しい|ね|よ|。|！|\?|？)/.source, /(?<!は)ずに/.source],
      mistakes: [
        { re: /しずに/.source, note: 'する becomes せずに: 勉強せずに.', sample: '勉強しずに寝た。' },
      ],
    },
    taeKim: tk('negativeverbs2', 'More negative verbs'),
  },

  // ───────────── Hypothesizing and concluding: わけ ─────────────
  {
    id: 'ja.g.wake', lang: 'ja', order: 2901, level: 'N3', title: '〜わけだ・〜わけではない・〜わけがない',
    meaning: 'no wonder / it’s not that… / there’s no way…',
    formation: {
      rule: 'plain form + わけ · noun: 〜なわけ / 〜というわけ · な-adj: 〜なわけ',
      examples: [{ from: '上手', to: '上手なわけだ' }, { from: '嫌い', to: '嫌いなわけではない' }, { from: 'できる', to: 'できるわけがない' }],
    },
    explanation: {
      en: 'わけ means a reason or logical conclusion. わけだ: “no wonder / so that’s why” — the result follows logically. わけではない: “it’s not that… / not necessarily” — a soft, partial denial. わけがない: “there’s no way…” — a strong denial. Choose by the logic: わけではない leaves room, わけがない shuts the door.',
      jaEasy: '「わけだ」は「だから〜なんだ」と なっとく する とき。「わけではない」は「ぜんぶ そうでは ない」。「わけがない」は「ぜったい ない」です。',
    },
    contrasts: [
      { pattern: '〜はずがない', meaning: 'can’t be (from expectation)', note: 'Very close to わけがない.' },
      { pattern: '〜わけにはいかない', meaning: 'can’t (for social reasons)', note: '' },
    ],
    examples: [
      { ja: '十年も日本に住んでいたのか。日本語が上手なわけだ。', en: 'You lived in Japan for ten years? No wonder your Japanese is so good.' },
      { ja: '納豆が嫌いなわけではないけど、毎日は食べない。', en: 'It’s not that I dislike natto, but I don’t eat it every day.' },
      { ja: 'こんなに難しい問題、一時間でできるわけがない。', en: 'There’s no way I can do a problem this hard in an hour.' },
      { ja: '道がすごく混んでいたんです。それで遅れたわけです。', en: 'The roads were really jammed. That’s why I was late.' },
    ],
    checks: [
      { type: 'mcq', prompt: '「彼、昔アメリカに住んでいたんだって。」「だから英語がペラペラな＿＿。」', promptEn: '“He used to live in America.” “No wonder his English is so fluent.”', options: ['わけだ', 'わけがない', 'わけではない'], answer: 0, why: 'A logical “no wonder” → わけだ.' },
      { type: 'mcq', prompt: 'お金持ちだからといって、幸せな＿＿。', promptEn: 'Being rich doesn’t necessarily make you happy.', options: ['わけだ', 'わけではない', 'わけがない'], answer: 1, why: '“Not necessarily” → わけではない.' },
      { type: 'mcq', prompt: 'あの真面目な彼が、うそをつく＿＿。', promptEn: 'There’s no way someone as honest as him would lie.', options: ['わけではない', 'わけがない', 'わけだ'], answer: 1, why: '“No way” → わけがない.' },
      { type: 'fill', prompt: '料理ができない＿＿けど、あまり作らない。', promptEn: 'It’s not that I can’t cook, but I don’t cook much.', accept: ['わけではない', 'わけじゃない', 'わけでもない'], why: 'Partial denial → わけではない.' },
      { type: 'fill', prompt: '一日中何も食べていないなら、お腹がすく＿＿。', promptEn: 'If you haven’t eaten all day, no wonder you’re hungry.', accept: ['わけだ', 'わけだね', 'わけです', 'わけですね'], why: 'A logical result → わけだ.' },
      { type: 'transform', prompt: '一人でこんなにたくさん食べられない。', instruction: 'Make it a strong “there’s no way” with わけがない.', accept: ['一人でこんなにたくさん食べられるわけがない。', '一人でこんなにたくさん食べられるわけがありません。'], why: 'わけがない follows the positive form: 食べられるわけがない.' },
    ],
    pretest: { en: 'It’s not that I dislike natto, but I don’t eat it every day.', accept: ['納豆が嫌いなわけではないけど、毎日は食べない。', '納豆が嫌いなわけじゃないけど、毎日は食べない。', '納豆が嫌いなわけではありませんが、毎日は食べません。', '納豆が嫌いなわけじゃないけど、毎日は食べません。'] },
    sayPrompts: [
      { ja: '「〜わけではない」を使って、自分の好き嫌いを説明してください。', en: 'Explain a like or dislike of yours with a “it’s not that…, but…”.' },
      { ja: '絶対にありえないと思うことは何ですか。', en: 'What do you think is absolutely impossible?' },
    ],
    detect: {
      uses: [/(?<!分|言い|申し)(?:わけ|訳)(?:だ|で|が|じゃ|は|も|です)/.source],
      mistakes: [
        { re: /(?:学生|先生|日本人|上手|好き|嫌い|元気|静か)(?:わけ|訳)(?:だ|で|が|じゃ)/.source, note: 'Nouns and な-adjectives take な before わけ: 上手なわけだ.', sample: '日本語が上手わけだ。' },
      ],
    },
    taeKim: tk('reasoning', 'Hypothesizing and Concluding'),
  },
  {
    id: 'ja.g.wake-ni-wa-ikanai', lang: 'ja', order: 2902, level: 'N3', title: '〜わけにはいかない',
    meaning: 'can’t (because of circumstances or what’s right)',
    formation: {
      rule: 'dictionary form + わけにはいかない (can’t do) · ない-form + わけにはいかない (can’t not do = have to)',
      examples: [{ from: '休む', to: '休むわけにはいかない' }, { from: '行かない', to: '行かないわけにはいかない' }],
    },
    explanation: {
      en: 'わけにはいかない means you can’t do something — not because it’s physically impossible, but because of social, moral or practical reasons: 明日は試験だから、遊びに行くわけにはいかない. With the ない-form it means you can’t avoid doing it, so you have to: 先輩の誘いだから、行かないわけにはいかない “I can’t not go”.',
      jaEasy: '「わけにはいかない」は、できない わけでは ないけど、じょうきょうや 気持ちから「しては いけない」と 思う ときに 使います。「〜ないわけにはいかない」は「しなければ ならない」です。',
    },
    contrasts: [
      { pattern: '〜られない（可能）', meaning: 'can’t — simply not able', note: '' },
      { pattern: '〜わけがない', meaning: 'there’s no way', note: '' },
    ],
    examples: [
      { ja: '明日は大事な試験だから、今夜は遊びに行くわけにはいかない。', en: 'I have an important exam tomorrow, so I can’t go out tonight.' },
      { ja: 'お客様が待っているので、休むわけにはいきません。', en: 'Customers are waiting, so I can’t take a break.' },
      { ja: '社長に誘われたら、行かないわけにはいかない。', en: 'If the president invites you, you can’t not go.' },
      { ja: '約束したから、今さらやめるわけにはいかない。', en: 'I promised, so I can’t back out now.' },
    ],
    checks: [
      { type: 'mcq', prompt: '車で来たので、お酒を＿＿。', promptEn: 'I came by car, so I can’t drink.', options: ['飲むわけにはいかない', '飲むわけだ', '飲まないわけにはいかない'], answer: 0, why: 'Not allowed by the situation → dictionary form + わけにはいかない.' },
      { type: 'mcq', prompt: '親友の結婚式だから、＿＿。', promptEn: 'It’s my best friend’s wedding, so I can’t not go.', options: ['行かないわけにはいかない', '行くわけにはいかない', '行かないわけだ'], answer: 0, why: '“Can’t not go” → ない-form + わけにはいかない.' },
      { type: 'fill', prompt: '熱があるけど、大事な会議だから休む＿＿。', promptEn: 'I have a fever, but it’s an important meeting, so I can’t take the day off.', accept: ['わけにはいかない', 'わけにはいきません', 'わけにいかない'], why: 'Dictionary form + わけにはいかない.' },
      { type: 'fill', prompt: '先生に頼まれたら、＿＿わけにはいかない。', promptEn: 'If your teacher asks you, you can’t say no.', accept: ['断る', 'ことわる'], why: 'Dictionary form 断る + わけにはいかない.' },
      { type: 'transform', prompt: '仕事が残っているので、帰れません。', instruction: 'Rewrite with わけにはいきません (can’t, for practical reasons).', accept: ['仕事が残っているので、帰るわけにはいきません。'], why: 'Dictionary form 帰る + わけにはいきません.' },
    ],
    pretest: { en: 'I came by car, so I can’t drink.', accept: ['車で来たので、お酒を飲むわけにはいかない。', '車で来たから、お酒を飲むわけにはいかない。', '車で来たので、お酒を飲むわけにはいきません。', '車で来たので、飲むわけにはいきません。'] },
    sayPrompts: [
      { ja: '本当はしたいけど、するわけにはいかないことは何ですか。', en: 'What would you like to do but can’t, because of your situation?' },
      { ja: '行きたくないけど、行かないわけにはいかない場所はありますか。', en: 'Is there somewhere you don’t want to go but can’t avoid?' },
    ],
    detect: {
      uses: [/(?:わけ|訳)には?い(?:か(?:ない|ず|なかっ)|きません)/.source],
      mistakes: [
        { re: /[たっ](?:わけ|訳)には?いか/.source, note: 'Use the dictionary (or ない) form: 行くわけにはいかない.', sample: '行ったわけにはいかない。' },
      ],
    },
    taeKim: tk('reasoning', 'Hypothesizing and Concluding'),
  },

  // ───────────── Time-specific actions ─────────────
  {
    id: 'ja.g.ta-bakari', lang: 'ja', order: 3001, level: 'N4', title: '〜たばかり',
    meaning: 'have only just done (recently, in my view)',
    formation: {
      rule: 'た-form + ばかり (だ / です / なので / なのに / の + noun) · casual: たばっかり',
      examples: [{ from: '来る', to: '来たばかり' }, { from: '買う', to: '買ったばかりなのに' }, { from: '始める', to: '始めたばかりのころ' }],
    },
    explanation: {
      en: 'たばかり says something happened only a short time ago — from the speaker’s feeling, so it can be minutes or even months: 先月来たばかり “I only came last month”. It often explains a situation (just ate → full) or a complaint (just bought it, and it’s broken). Compare たところ, which is only “right this moment”, and noun + ばかり, “nothing but”.',
      jaEasy: '「たばかり」は「〜してから あまり 時間が たっていない」と いう いみです。何か月 前でも、話す 人が「最近」と 思えば 使えます。',
    },
    contrasts: [
      { pattern: '〜たところ', meaning: 'just this moment', note: '' },
      { pattern: '名詞＋ばかり', meaning: 'nothing but', note: '' },
    ],
    examples: [
      { ja: 'さっきご飯を食べたばかりなので、お腹がいっぱいです。', en: 'I just ate a moment ago, so I’m full.' },
      { ja: '日本に来たばかりのころは、何も分からなかった。', en: 'When I’d only just arrived in Japan, I didn’t understand anything.' },
      { ja: 'このスマホ、先週買ったばかりなのに、もう壊れた。', en: 'I only bought this phone last week, and it’s already broken.' },
      { ja: '彼は大学を卒業したばかりです。', en: 'He’s just graduated from university.' },
    ],
    checks: [
      { type: 'mcq', prompt: 'まだ日本語を＿＿なので、あまり話せません。', promptEn: 'I’ve only just started learning Japanese, so I can’t speak much.', options: ['始めたばかり', '始めるところ', '始めてばかり'], answer: 0, why: 'Only recently started → た-form + ばかり.' },
      { type: 'mcq', prompt: '弟は毎日、ゲーム＿＿している。', promptEn: 'My little brother does nothing but play games every day.', options: ['ばかり', 'したばかり', 'したところ'], answer: 0, contrast: true, why: '“Nothing but” → noun + ばかり.' },
      { type: 'fill', prompt: 'このパソコンは先月＿＿ばかりです。', promptEn: 'I only bought this computer last month. (買う)', accept: ['買った', 'かった'], why: '買う → 買った + ばかり.' },
      { type: 'fill', prompt: '大学を卒業した＿＿のころは、毎日大変だった。', promptEn: 'Right after I graduated, every day was tough.', accept: ['ばかり', 'ばっかり'], why: 'た-form + ばかりのころ.' },
      { type: 'transform', prompt: '今、起きました。まだ眠いです。', instruction: 'Join: “I’ve only just woken up, so I’m still sleepy.” (〜たばかりなので)', accept: ['起きたばかりなので、まだ眠いです。', '今起きたばかりなので、まだ眠いです。'], why: '起きた + ばかりなので.' },
    ],
    pretest: { en: 'I only came to Japan last month.', accept: ['先月日本に来たばかりです。', '先月日本に来たばかりだ。', '先月日本に来たばっかり。'] },
    sayPrompts: [
      { ja: '最近始めたばかりのことは何ですか。', en: 'What have you only just started doing?' },
      { ja: '買ったばかりの物について話してください。', en: 'Talk about something you’ve just bought.' },
    ],
    detect: {
      uses: [/[ただ]ば(?:かり|っかり|っか)/.source],
      mistakes: [
        { re: /[うくすつぬむる]ばかりな(?:ので|のに)/.source, note: 'Use the past form: 来たばかりなので.', sample: '日本に来るばかりなので、まだ分かりません。' },
      ],
    },
    taeKim: tk('timeactions', 'Time-specific actions'),
  },
  {
    id: 'ja.g.totan', lang: 'ja', order: 3002, level: 'N3', title: '〜たとたん(に)',
    meaning: 'the moment (A happened), (B suddenly happened)',
    formation: {
      rule: 'た-form + とたん(に)',
      examples: [{ from: '出る', to: '出たとたん' }, { from: '立ち上がる', to: '立ち上がったとたんに' }],
    },
    explanation: {
      en: 'たとたん means “the moment A happened, B happened” — B is sudden, usually unexpected, and often outside your control: 立ち上がったとたん、めまいがした. Because B is a surprise you observed, it can’t be your plan, request or intention. For “as soon as I do A, I’ll do B”, use 〜たらすぐ.',
      jaEasy: '「たとたん」は「何かを した すぐ あとに、思いがけず 別の ことが 起きた」と いう いみです。後ろに 自分の 予定や お願いは 使えません。',
    },
    contrasts: [
      { pattern: '〜たらすぐ', meaning: 'as soon as (plans, requests OK)', note: '' },
      { pattern: '〜たばかり', meaning: 'have just done', note: '' },
    ],
    examples: [
      { ja: '家を出たとたん、雨が降り出した。', en: 'The moment I left the house, it started raining.' },
      { ja: '立ち上がったとたんに、めまいがした。', en: 'As soon as I stood up, I felt dizzy.' },
      { ja: 'ドアが開いたとたん、人がたくさん降りてきた。', en: 'The moment the doors opened, crowds of people poured out.' },
      { ja: '彼はお酒を飲んだとたん、顔が真っ赤になった。', en: 'The moment he drank, his face went bright red.' },
    ],
    checks: [
      { type: 'mcq', prompt: '窓を開けた＿＿、強い風が入ってきた。', promptEn: 'The moment I opened the window, a strong wind blew in.', options: ['とたん', 'ばかり', 'あいだ'], answer: 0, why: 'A sudden result right after → たとたん.' },
      { type: 'mcq', prompt: '家に＿＿、電話するね。', promptEn: 'I’ll call you as soon as I get home.', options: ['着いたとたん', '着いたらすぐ', '着くとたん'], answer: 1, contrast: true, why: 'Your own plan → たらすぐ. とたん can’t take a plan.' },
      { type: 'fill', prompt: '布団に入った＿＿、寝てしまった。', promptEn: 'The moment I got into bed, I fell asleep.', accept: ['とたん', 'とたんに', '途端', '途端に'], why: 'た-form + とたん.' },
      { type: 'fill', prompt: '席を＿＿とたん、電車が揺れて転びそうになった。', promptEn: 'The moment I stood up, the train jolted and I nearly fell. (立つ)', accept: ['立った', 'たった'], why: '立つ → 立った + とたん.' },
      { type: 'transform', prompt: '彼は私の顔を見た。泣き出した。', instruction: 'Join with 〜たとたん: “The moment he saw my face, he burst into tears.”', accept: ['彼は私の顔を見たとたん、泣き出した。', '彼は私の顔を見たとたんに、泣き出した。'], why: '見た + とたん.' },
    ],
    pretest: { en: 'The moment I left the house, it started raining.', accept: ['家を出たとたん、雨が降り出した。', '家を出たとたんに、雨が降ってきた。', '家を出たとたん、雨が降ってきた。', '家を出たとたん、雨が降り始めた。'] },
    sayPrompts: [
      { ja: '何かをしたとたんに、びっくりすることが起きた経験はありますか。', en: 'Has something surprising happened the moment you did something?' },
      { ja: '家に帰ったとたん、いつも何をしたくなりますか。', en: 'What do you always feel like doing the moment you get home?' },
    ],
    detect: {
      uses: [/(?:とたん|途端)/.source],
      mistakes: [
        { re: /[うくすつぬむる](?:とたん|途端)/.source, note: 'とたん follows the past form: 出たとたん.', sample: '家を出るとたん、雨が降った。' },
        { re: /(?:とたん|途端)に?、[^。]*(?:ましょう|てください|しよう|つもり)/.source, note: 'とたん can’t be followed by your plan or a request. Use 〜たらすぐ.', sample: '駅に着いたとたん、電話してください。' },
      ],
    },
    taeKim: tk('timeactions', 'Time-specific actions'),
  },

  // ───────────── Lack of change ─────────────
  {
    id: 'ja.g.mama', lang: 'ja', order: 3101, level: 'N3', title: '〜まま',
    meaning: 'with (something) still… / as it is (no change)',
    formation: {
      rule: 'た-form + まま · ない-form + まま · noun + のまま · このまま / そのまま',
      examples: [{ from: 'つけた', to: 'つけたまま' }, { from: '履いた', to: '履いたまま' }, { from: '昔', to: '昔のまま' }],
    },
    explanation: {
      en: 'まま means a state stays the same while something else happens — usually a state that should have changed: 電気をつけたまま寝た “I fell asleep with the light on”. Use the た-form (つけたまま), the ない-form (着替えないまま) or noun + の (昔のまま). そのままでいいです means “it’s fine as it is” — very handy at a shop counter.',
      jaEasy: '「まま」は、ようすが かわらない ことを 言います。「電気をつけたまま寝た」。お店で「そのままでいいです」と 言えば、ふくろや あたためが いらない いみです。',
    },
    contrasts: [
      { pattern: '〜ながら', meaning: 'while doing (two actions)', note: '' },
      { pattern: '〜っぱなし', meaning: 'left (on / open) carelessly', note: 'Stronger criticism.' },
    ],
    examples: [
      { ja: '昨日は電気をつけたまま寝てしまった。', en: 'Last night I fell asleep with the light on.' },
      { ja: '靴を履いたまま、部屋に入らないでください。', en: 'Please don’t come into the room with your shoes on.' },
      { ja: 'この町は昔のままだ。', en: 'This town is just the way it used to be.' },
      { ja: 'そのままで大丈夫ですよ。', en: 'It’s fine as it is.' },
    ],
    checks: [
      { type: 'mcq', prompt: '窓を＿＿出かけてしまった。', promptEn: 'I went out with the window still open.', options: ['開けたまま', '開けるまま', '開けながら'], answer: 0, why: 'A state left unchanged → た-form + まま.' },
      { type: 'mcq', prompt: '日本では、靴を＿＿家に上がってはいけません。', promptEn: 'In Japan, you mustn’t go into a house with your shoes on.', options: ['履いたまま', '履いたばかり', '履きながら'], answer: 0, why: 'Shoes still on → 履いたまま.' },
      { type: 'fill', prompt: 'エアコンをつけた＿＿寝ると、のどが痛くなる。', promptEn: 'If I sleep with the air con on, my throat gets sore.', accept: ['まま'], why: 'た-form + まま.' },
      { type: 'fill', prompt: '「温めますか。」「いえ、その＿＿でいいです。」', promptEn: '“Shall I heat it up?” “No, it’s fine as it is.” (at a convenience store)', accept: ['まま'], why: 'そのまま = as it is.' },
      { type: 'transform', prompt: '化粧を落とさないで寝てしまった。', instruction: 'Rewrite with 〜まま (“with my make-up still on”).', accept: ['化粧を落とさないまま寝てしまった。', '化粧をしたまま寝てしまった。'], why: 'ない-form + まま, or した + まま.' },
    ],
    pretest: { en: 'I fell asleep with the light on.', accept: ['電気をつけたまま寝てしまった。', '電気をつけたまま寝た。', '電気をつけたまま寝てしまいました。', '電気をつけたまま寝ちゃった。'] },
    sayPrompts: [
      { ja: '何かをしたまま、寝てしまったことはありますか。', en: 'Have you ever fallen asleep with something still on or open?' },
      { ja: 'あなたの町で、昔のままの場所はありますか。', en: 'Is there a place in your town that’s still just like it used to be?' },
    ],
    detect: {
      uses: [/(?:た|だ|ない|の|この|その|あの)まま/.source],
      mistakes: [
        { re: /(?:つける|開ける|履く|着る|かける|入れる)まま/.source, note: 'Use the た-form: つけたまま, 開けたまま.', sample: '窓を開けるまま出かけた。' },
      ],
    },
    taeKim: tk('nochange', 'Expressing a lack of change'),
  },

  // ───────────── Things that should be a certain way ─────────────
  {
    id: 'ja.g.hazu', lang: 'ja', order: 3301, level: 'N3', title: '〜はず',
    meaning: 'should (be) / is expected to — from solid reasons',
    formation: {
      rule: 'plain form + はず · noun + のはず · な-adj + なはず · はずがない (can’t be) · はずだった (was supposed to)',
      examples: [{ from: '届く', to: '届くはずだ' }, { from: '休み', to: '休みのはずだ' }, { from: '入れた', to: '入れたはずなのに' }],
    },
    explanation: {
      en: 'はず expresses a confident expectation based on solid reasons: 九時に出たから、もう着いているはずだ “they left at nine, so they should be there by now”. It’s not about duty (that’s べき). はずがない means “it can’t be / there’s no way”, and はずだった means something was supposed to happen but didn’t.',
      jaEasy: '「はず」は、りゆうが あって「きっと そうだ」と 思う ときに 使います。「はずがない」は「ぜったい ちがう」、「はずだった」は「そう なる 予定だったのに」です。',
    },
    contrasts: [
      { pattern: '〜べき', meaning: 'ought to — duty', note: '' },
      { pattern: '〜かもしれない', meaning: 'might — not sure', note: '' },
    ],
    examples: [
      { ja: '荷物は昨日送ったので、明日には届くはずです。', en: 'I sent the package yesterday, so it should arrive tomorrow.' },
      { ja: '鍵はかばんに入れたはずなのに、見つからない。', en: 'I’m sure I put the key in my bag, but I can’t find it.' },
      { ja: '彼はベジタリアンだから、肉を食べるはずがない。', en: 'He’s vegetarian, so there’s no way he eats meat.' },
      { ja: '今日は休みのはずだったのに、仕事に呼ばれた。', en: 'Today was supposed to be my day off, but I got called in.' },
    ],
    checks: [
      { type: 'mcq', prompt: '田中さんは毎日走っているから、体が丈夫な＿＿だ。', promptEn: 'Tanaka runs every day, so they should be in good shape.', options: ['はず', 'べき', 'つもり'], answer: 0, why: 'A confident expectation from a reason → はず.' },
      { type: 'mcq', prompt: '約束は守る＿＿だ。', promptEn: 'You ought to keep your promises.', options: ['はず', 'べき', 'わけ'], answer: 1, contrast: true, why: 'A moral “ought to” → べき.' },
      { type: 'fill', prompt: 'あの店は駅の前にある＿＿だけど、見つからない。', promptEn: 'That shop is supposed to be in front of the station, but I can’t find it.', accept: ['はず', '筈'], why: 'Plain form + はず.' },
      { type: 'fill', prompt: '彼女が私のことを忘れる＿＿。', promptEn: 'There’s no way she’d forget me.', accept: ['はずがない', 'はずはない', 'はずがありません', 'はずはありません'], why: 'はずがない = can’t be.' },
      { type: 'transform', prompt: '荷物は明日届きます。', instruction: 'You sent it yesterday. Say “it should arrive tomorrow” (〜はずです).', accept: ['荷物は明日届くはずです。'], why: 'Plain form 届く + はずです.' },
    ],
    pretest: { en: 'I sent it yesterday, so it should arrive tomorrow.', accept: ['昨日送ったので、明日届くはずです。', '昨日送ったから、明日届くはずだ。', '昨日送ったので、明日には届くはずです。', '昨日送ったから、明日着くはずです。'] },
    sayPrompts: [
      { ja: '今、あなたの家族は何をしているはずですか。', en: 'What should your family be doing right now?' },
      { ja: '予定どおりにいかなかったことを「〜はずだったのに」で話してください。', en: 'Talk about something that was supposed to happen but didn’t.' },
    ],
    detect: {
      uses: [/(?:はず|筈)(?:だ|です|で|が|は|じゃ|な|の|。|、)/.source],
      mistakes: [
        { re: /(?:学生|先生|休日|日曜日|雨)(?:はず|筈)(?:だ|です)/.source, note: 'Nouns need の: 休日のはずです.', sample: '明日は日曜日はずです。' },
      ],
    },
    taeKim: tk('should', 'Things that should be a certain way'),
  },
  {
    id: 'ja.g.beki', lang: 'ja', order: 3302, level: 'N3', title: '〜べき',
    meaning: 'ought to / should (duty, morals, common sense)',
    formation: {
      rule: 'dictionary form + べきだ · する → すべき (するべき) · べきではない (shouldn’t) · べきだった (should have)',
      examples: [{ from: '守る', to: '守るべきだ' }, { from: '運転する', to: '運転すべきではない' }, { from: '勉強しておく', to: '勉強しておくべきだった' }],
    },
    explanation: {
      en: 'べき says what someone ought to do according to duty, morals or common sense: 約束は守るべきだ. It’s strong, so for friendly personal advice ほうがいい sounds softer. The negative is べきではない (never ないべき), and べきだった means “should have”. する usually becomes すべき.',
      jaEasy: '「べき」は「人として そう する のが 正しい」と いう 意見です。強い 言い方なので、友だちへの アドバイスは「ほうがいい」が 自然です。否定は「べきではない」です。',
    },
    contrasts: [
      { pattern: '〜ほうがいい', meaning: 'you’d better — personal advice', note: '' },
      { pattern: '〜はず', meaning: 'should be — expectation', note: '' },
    ],
    examples: [
      { ja: '学生は、もっと本を読むべきだ。', en: 'Students ought to read more books.' },
      { ja: '人の悪口は言うべきではない。', en: 'You shouldn’t speak ill of others.' },
      { ja: 'あのとき、もっと勉強しておくべきだった。', en: 'I should have studied more back then.' },
      { ja: '電車では、お年寄りに席を譲るべきです。', en: 'On trains you should give up your seat to elderly people.' },
    ],
    checks: [
      { type: 'mcq', prompt: '自分の間違いは、ちゃんと認める＿＿だ。', promptEn: 'You ought to admit your own mistakes properly.', options: ['べき', 'はず', 'そう'], answer: 0, why: 'A moral “ought to” → べき.' },
      { type: 'mcq', prompt: 'お酒を飲んだら、運転＿＿。', promptEn: 'If you’ve been drinking, you shouldn’t drive.', options: ['すべきではない', 'しないべきだ', 'すべきはない'], answer: 0, why: 'The negative is べきではない; ないべき is wrong.' },
      { type: 'mcq', prompt: '（友だちに）顔色が悪いよ。今日は早く寝た＿＿よ。', promptEn: '(To a friend) You look pale. You’d better get to bed early.', options: ['ほうがいい', 'べき', 'はず'], answer: 0, contrast: true, why: 'Friendly advice → ほうがいい. べき doesn’t follow the た-form.' },
      { type: 'fill', prompt: '困っている人がいたら、助ける＿＿だ。', promptEn: 'If someone’s in trouble, you ought to help.', accept: ['べき'], why: 'Dictionary form + べきだ.' },
      { type: 'fill', prompt: 'もっと早く予約す＿＿だった。', promptEn: 'I should have booked earlier.', accept: ['べき'], why: 'する → すべき; べきだった = should have.' },
      { type: 'transform', prompt: '約束を守らなければならない。', instruction: 'Say it as a moral “ought to” with べきだ.', accept: ['約束は守るべきだ。', '約束を守るべきだ。', '約束は守るべきです。', '約束を守るべきです。'], why: 'Dictionary form + べきだ.' },
    ],
    pretest: { en: 'You should keep your promises.', accept: ['約束は守るべきだ。', '約束は守るべきです。', '約束を守るべきだ。', '約束を守るべきです。'] },
    sayPrompts: [
      { ja: '社会のために、みんながするべきことは何だと思いますか。', en: 'What do you think everyone ought to do for society?' },
      { ja: '「あのとき、〜べきだった」と思うことはありますか。', en: 'Is there anything you think you should have done back then?' },
    ],
    detect: {
      uses: [/べき/.source],
      mistakes: [
        { re: /ないべき/.source, note: 'The negative is べきではない: 運転すべきではない.', sample: '運転しないべきだ。' },
      ],
    },
    taeKim: tk('should', 'Things that should be a certain way'),
  },

  // ───────────── The minimum expectation ─────────────
  {
    id: 'ja.g.sae', lang: 'ja', order: 3401, level: 'N2', title: '〜さえ・〜さえ〜ば',
    meaning: 'even… / as long as… (if only)',
    formation: {
      rule: 'noun (+ particle) + さえ = even · (で)さえ · noun + さえ + ば-form = as long as · verb stem + さえ + すれば (飲みさえすれば)',
      examples: [{ from: 'ひらがな', to: 'ひらがなさえ読めない' }, { from: 'パスポート', to: 'パスポートさえあれば' }, { from: '飲む', to: '飲みさえすれば' }],
    },
    explanation: {
      en: 'さえ means “even” — it picks an extreme example to show how far something goes: ひらがなさえ読めない “can’t even read hiragana”. With a ば-form it means “as long as / if only”: これさえあれば大丈夫 “as long as I have this, I’m fine”. Verbs use the stem + さえ + すれば (練習しさえすれば). すら is a stiffer “even”.',
      jaEasy: '「さえ」は「〜も」の 強い 言い方で、いちばん かんたんな ことも できない ときなどに 使います。「〜さえ〜ば」は「それだけ あれば 大丈夫」と いう いみです。',
    },
    contrasts: [
      { pattern: '〜も', meaning: 'even / also — lighter', note: '' },
      { pattern: '〜だけ', meaning: 'only', note: '' },
    ],
    examples: [
      { ja: '疲れすぎて、ご飯を食べる元気さえない。', en: 'I’m so tired I don’t even have the energy to eat.' },
      { ja: '彼は自分の名前さえ漢字で書けない。', en: 'He can’t even write his own name in kanji.' },
      { ja: 'パスポートさえあれば、何とかなる。', en: 'As long as I have my passport, I’ll manage.' },
      { ja: '天気さえよければ、富士山が見えますよ。', en: 'As long as the weather’s good, you can see Mt Fuji.' },
    ],
    checks: [
      { type: 'mcq', prompt: '忙しすぎて、トイレに行く時間＿＿ない。', promptEn: 'I’m so busy I don’t even have time to go to the toilet.', options: ['さえ', 'だけ', 'ばかり'], answer: 0, why: 'An extreme example → さえ (even).' },
      { type: 'mcq', prompt: 'この薬を＿＿、すぐ治りますよ。', promptEn: 'As long as you take this medicine, you’ll soon get better.', options: ['飲みさえすれば', '飲むさえすれば', '飲んでさえすれば'], answer: 0, why: 'Verb stem + さえ + すれば.' },
      { type: 'fill', prompt: 'お金＿＿あれば、何でも買えると思っていた。', promptEn: 'I used to think that as long as I had money, I could buy anything.', accept: ['さえ'], why: 'Noun + さえ + あれば = as long as.' },
      { type: 'fill', prompt: '先生で＿＿分からない問題だった。', promptEn: 'It was a question even the teacher couldn’t answer. (the stronger “even”, not も)', accept: ['さえ', 'すら'], why: 'でさえ / ですら = even (stronger than でも).' },
      { type: 'transform', prompt: '時間があれば、もっと旅行できる。', instruction: 'Make it “as long as I have time…” with さえ.', accept: ['時間さえあれば、もっと旅行できる。', '時間さえあれば、もっと旅行できるのに。'], why: 'Noun + さえ + あれば.' },
    ],
    pretest: { en: 'As long as I have my passport, I’ll manage.', accept: ['パスポートさえあれば、何とかなる。', 'パスポートさえあれば、大丈夫。', 'パスポートさえあれば、何とかなります。', 'パスポートさえあれば大丈夫です。'] },
    sayPrompts: [
      { ja: '旅行のとき、何さえあれば大丈夫ですか。', en: 'When you travel, what’s the one thing you need — as long as you have it, you’re fine?' },
      { ja: '忙しくて、何をする時間さえありませんか。', en: 'When you’re busy, what don’t you even have time for?' },
    ],
    detect: {
      uses: [/(?<!お|押|抑)さえ(?!ぎ|ず)/.source, /(?<!す)すら(?!す)/.source],
      mistakes: [
        { re: /[うくすつぬむる]さえすれば/.source, note: 'Use the ます-stem: 飲みさえすれば.', sample: '薬を飲むさえすれば治る。' },
      ],
    },
    taeKim: tk('even', 'The minimum expectation'),
  },

  // ───────────── Showing signs of something ─────────────
  {
    id: 'ja.g.garu', lang: 'ja', order: 3501, level: 'N3', title: '〜がる・〜たがる',
    meaning: '(someone else) shows signs of feeling / wanting',
    formation: {
      rule: 'い-adj stem + がる (寒がる, 怖がる) · な-adj + がる (嫌がる) · たい → たがる (行きたがる) · ほしい → ほしがる · usually 〜がっている',
      examples: [{ from: '怖い', to: '怖がる' }, { from: '行きたい', to: '行きたがっている' }, { from: '欲しい', to: '欲しがる' }],
    },
    explanation: {
      en: 'Japanese doesn’t state another person’s feelings as plain fact (×彼は寂しい). がる describes the outward signs: 子供が怖がっている “the child is (acting) scared”, 妹は日本に行きたがっている “my sister keeps saying she wants to go to Japan”. Use it for others, not yourself. ほしがる and 〜たがる are the usual ways to say what a third person wants.',
      jaEasy: '日本語では、ほかの 人の 気持ちを「寂しい」と そのまま 言いません。「寂しがっている」「行きたがっている」のように、「がる」を 使って ようすを 言います。',
    },
    contrasts: [
      { pattern: '〜たい / ほしい', meaning: 'I want (your own feelings)', note: '' },
      { pattern: '〜そう', meaning: 'looks (feeling)', note: '寂しそう = looks lonely.' },
    ],
    examples: [
      { ja: '妹は日本に行きたがっている。', en: 'My little sister is keen to go to Japan.' },
      { ja: '子供が注射を怖がって泣いている。', en: 'The child is scared of the injection and crying.' },
      { ja: '猫が外に出たがっているよ。', en: 'The cat wants to go outside.' },
      { ja: '弟はいつも私のおもちゃを欲しがった。', en: 'My little brother always wanted my toys.' },
    ],
    checks: [
      { type: 'mcq', prompt: '弟は新しいゲームを＿＿。', promptEn: 'My little brother really wants the new game.', options: ['欲しがっている', '欲しい', '欲しかった'], answer: 0, why: 'Someone else’s wish → 欲しがっている.' },
      { type: 'mcq', prompt: '私は、日本に＿＿。', promptEn: 'I want to go to Japan.', options: ['行きたい', '行きたがっている', '行きたがる'], answer: 0, contrast: true, why: 'Your own feeling → たい. がる is for other people.' },
      { type: 'fill', prompt: '犬が散歩に行き＿＿いる。', promptEn: 'The dog is eager to go for a walk.', accept: ['たがって'], why: '行きたい → 行きたがっている.' },
      { type: 'fill', prompt: '子供が暗い部屋を怖＿＿います。', promptEn: 'The child is scared of the dark room.', accept: ['がって'], why: '怖い → 怖がる → 怖がっています.' },
      { type: 'transform', prompt: '友だちは寂しい。', instruction: 'Describe your friend’s feeling from the outside, using 〜がっている.', accept: ['友だちは寂しがっている。', '友だちは寂しがっています。'], why: '寂しい → 寂しがる.' },
    ],
    pretest: { en: 'My sister wants to go to Japan.', accept: ['妹は日本に行きたがっている。', '姉は日本に行きたがっている。', '妹は日本に行きたがっています。', '姉は日本に行きたがっています。'] },
    sayPrompts: [
      { ja: 'あなたの家族や友だちは、何をしたがっていますか。', en: 'What does someone in your family or a friend want to do?' },
      { ja: '子供のころ、何を怖がっていましたか。', en: 'What were you scared of as a child?' },
    ],
    detect: {
      uses: [/(?:たが|しが|[寒怖嫌痛欲恥悔寂白]が)(?:る|っ|ら|り)/.source],
      mistakes: [
        { re: /(?:私|わたし|僕|ぼく)は[^。]{0,10}たが(?:る|って)/.source, note: 'For your own wishes, use たい: 私は行きたい.', sample: '私は日本に行きたがっている。' },
      ],
    },
    taeKim: tk('signs', 'Showing signs of something'),
  },

  // ───────────── Non-feasibility ─────────────
  {
    id: 'ja.g.zaru-wo-enai', lang: 'ja', order: 3601, level: 'N2', title: '〜ざるを得ない',
    meaning: 'have no choice but to (formal)',
    formation: {
      rule: 'ない-form minus ない + ざるを得ない (行かない → 行かざるを得ない) · する → せざるを得ない · 来る → 来ざるを得ない (こざる)',
      examples: [{ from: '行く', to: '行かざるを得ない' }, { from: '中止する', to: '中止せざるを得ない' }, { from: '認める', to: '認めざるを得ない' }],
    },
    explanation: {
      en: 'ざるを得ない means you have no choice but to do something, even though you don’t want to: 台風が来るので、中止せざるを得ない “a typhoon’s coming, so we have no choice but to cancel”. It’s formal and slightly literary — in conversation 〜しかない or 〜なければならない are more common. Watch する → せざる.',
      jaEasy: '「ざるを得ない」は「したくないけど、しかたなく する」と いう いみです。かたい 言い方です。「する」は「せざるを得ない」に なります。',
    },
    contrasts: [
      { pattern: '〜しかない', meaning: 'the only option is…', note: 'Everyday equivalent.' },
      { pattern: '〜なければならない', meaning: 'must', note: '' },
    ],
    examples: [
      { ja: '台風が来ているので、旅行は中止せざるを得ない。', en: 'A typhoon is coming, so we have no choice but to cancel the trip.' },
      { ja: '上司の命令なら、従わざるを得ない。', en: 'If it’s an order from my boss, I have to obey.' },
      { ja: 'この結果を見ると、計画は失敗だったと言わざるを得ない。', en: 'Looking at these results, I have to say the plan failed.' },
      { ja: '電車が止まったので、タクシーで帰らざるを得なかった。', en: 'The trains stopped, so I had no choice but to go home by taxi.' },
    ],
    checks: [
      { type: 'mcq', prompt: '熱が下がらないので、明日の試合は＿＿。', promptEn: 'My fever won’t go down, so I’ll have no choice but to miss tomorrow’s match.', options: ['休まざるを得ない', '休むざるを得ない', '休みざるを得ない'], answer: 0, why: '休む → 休まない → 休まざるを得ない.' },
      { type: 'mcq', prompt: '会社の決定なら、＿＿。', promptEn: 'If it’s the company’s decision, I have no choice but to accept it.', options: ['受け入れざるを得ない', '受け入れるわけにはいかない', '受け入れるはずがない'], answer: 0, why: 'No choice but to → ざるを得ない.' },
      { type: 'fill', prompt: '予算が足りないので、計画を変更＿＿を得ない。', promptEn: 'The budget isn’t enough, so we have no choice but to change the plan. (する)', accept: ['せざる'], why: 'する → せざるを得ない.' },
      { type: 'fill', prompt: '終電がなくなったので、歩いて＿＿ざるを得なかった。', promptEn: 'I missed the last train, so I had no choice but to walk home. (帰る)', accept: ['帰ら', 'かえら'], why: '帰る → 帰らない → 帰らざる.' },
      { type: 'transform', prompt: '雨なので、試合を中止するしかない。', instruction: 'Rewrite formally with 〜ざるを得ない.', accept: ['雨なので、試合を中止せざるを得ない。', '雨なので、試合は中止せざるを得ない。'], why: '中止する → 中止せざるを得ない.' },
    ],
    pretest: { en: 'A typhoon is coming, so we have no choice but to cancel the trip.', accept: ['台風が来るので、旅行を中止せざるを得ない。', '台風が来ているので、旅行は中止せざるを得ない。', '台風が来るから、旅行は中止せざるを得ない。', '台風が来ているので、旅行を中止せざるを得ません。'] },
    sayPrompts: [
      { ja: 'したくなかったけど、せざるを得なかったことはありますか。', en: 'Is there something you didn’t want to do but had no choice?' },
      { ja: '最近のニュースについて、「〜と言わざるを得ない」を使って意見を言ってください。', en: 'Give your view on some recent news: “I have to say that…”.' },
    ],
    detect: {
      uses: [/ざるを(?:得|え)/.source],
      mistakes: [
        { re: /(?:し|[うくすつぬむる])ざるを/.source, note: 'Use the ない-stem: 行かざる, 休まざる; する → せざる.', sample: '中止しざるを得ない。' },
      ],
    },
    taeKim: tk('feasibility', 'Expressing non-feasibility'),
  },

  // ───────────── Tendencies ─────────────
  {
    id: 'ja.g.gachi', lang: 'ja', order: 3701, level: 'N2', title: '〜がち',
    meaning: 'tend to / be prone to (usually something bad)',
    formation: {
      rule: 'verb stem + がち (忘れがち, 遅れがち) · some nouns + がち (病気がち, 留守がち) · works like a な-adjective (〜がちな, 〜がちだ)',
      examples: [{ from: '忘れる', to: '忘れがち' }, { from: 'なる', to: 'なりがち' }, { from: '病気', to: '病気がち' }],
    },
    explanation: {
      en: 'がち says something tends to happen often — usually something undesirable: 寒いと家にこもりがちだ “when it’s cold I tend to stay shut in”. It follows verb stems or a few nouns (病気がち “often ill”). It describes repeated tendencies, not a single event, and sounds a little critical. For a neutral “easily happens”, やすい is close.',
      jaEasy: '「がち」は「よく 〜に なる」と いう いみで、悪い ことに よく 使います。「忘れがち」「病気がち」。一回だけの ことには 使いません。',
    },
    contrasts: [
      { pattern: '〜やすい', meaning: 'easily (neutral)', note: '' },
      { pattern: '〜っぽい', meaning: '-ish / tends to (casual)', note: '' },
    ],
    examples: [
      { ja: '忙しいと、食事が不規則になりがちだ。', en: 'When I’m busy, my meals tend to get irregular.' },
      { ja: '彼女は子供のころ、病気がちだった。', en: 'She was often ill as a child.' },
      { ja: '冬は運動不足になりがちなので、気をつけよう。', en: 'We tend not to get enough exercise in winter, so let’s be careful.' },
      { ja: '一人暮らしだと、野菜が不足しがちです。', en: 'When you live alone, you tend not to get enough vegetables.' },
    ],
    checks: [
      { type: 'mcq', prompt: '寒い日は、つい家にこもり＿＿だ。', promptEn: 'On cold days, I tend to stay shut in at home.', options: ['がち', 'っぽい', 'やすい'], answer: 0, why: 'A (bad) tendency + だ → stem + がちだ. やすいだ isn’t possible.' },
      { type: 'mcq', prompt: '彼は最近、学校を＿＿だ。', promptEn: 'He’s been missing school a lot lately.', options: ['休みがち', '休むがち', '休んだがち'], answer: 0, why: 'Verb stem + がち.' },
      { type: 'fill', prompt: '年を取ると、物を忘れ＿＿になる。', promptEn: 'As you get older, you tend to forget things.', accept: ['がち'], why: 'Stem 忘れ + がち.' },
      { type: 'fill', prompt: '子供のころは病気＿＿で、よく学校を休んだ。', promptEn: 'As a kid I was often ill and missed a lot of school.', accept: ['がち'], why: 'Noun + がち: 病気がち.' },
      { type: 'transform', prompt: '雨の日は、電車がよく遅れる。', instruction: 'Say it as a (bad) tendency with 〜がち.', accept: ['雨の日は、電車が遅れがちだ。', '雨の日は、電車が遅れがちです。'], why: 'Stem 遅れ + がちだ.' },
    ],
    pretest: { en: 'When I’m busy, I tend to skip meals.', accept: ['忙しいと、食事を抜きがちだ。', '忙しいと、ご飯を抜きがちです。', '忙しいと食事を抜きがちです。' ] },
    sayPrompts: [
      { ja: 'あなたがついしがちなことは何ですか。', en: 'What do you tend to do (even though you shouldn’t)?' },
      { ja: '冬になると、どうなりがちですか。', en: 'What tends to happen to you in winter?' },
    ],
    detect: {
      uses: [/(?<!ん)がち(?![ゃょ])/.source],
      mistakes: [
        { re: /[うくすつぬむる]がち/.source, note: 'Use the ます-stem: 休みがち, not 休むがち.', sample: '学校を休むがちだ。' },
      ],
    },
    taeKim: tk('tendency', 'Tendencies'),
  },
];
