// js/content/ja-n5.js — N5 starter track (v8 wave 3, Tracks agent): first grammar points, ~300 first words, and the
// scaffolded-diary frames + word bank Today shows under the record button when settings.level is 'N5'.
// Shapes: see CONTRACT.md "v4: 授業 Lessons" (GrammarPoint / VocabItem) — same validator (tools/check-content.mjs).
// ORDER: 1–399 = before the existing Tae Kim "Essential grammar" points (401+). Within the band we use a practical
// beginner order (です → は/も/の → ます → particles → adjectives → たい/ましょう → て-form …) rather than Tae Kim's
// strict basic-grammar order, so a true beginner can talk about their day as early as possible. Explanations,
// examples and checks are written by us; `taeKim` links only to pages in his table of contents (null otherwise).
// Extra fields (ignored by the app, used by tools/check-content.mjs): check.contrast, mistake.sample (see ja-grammar.js).
// Vocab: goals ['starter', 'jlpt'] (the new 入門 Beginner basics goal + JLPT, where the level-aware queue puts N5 first
// for an N5 learner), jlpt 'N5'. Topics are distinct from the other files' topics so beginner sets stay together.

const TK = 'https://guidetojapanese.org/learn/grammar/';
const tk = (slug, title) => ({ title, url: TK + slug });

export const JA_N5_GRAMMAR = [
  // ───────────── 1. Saying what things are ─────────────
  {
    id: 'ja.g.n5-desu', lang: 'ja', order: 10, level: 'N5', title: '〜です・〜じゃないです',
    meaning: 'is / is not — saying what something or someone is (polite)',
    formation: {
      rule: 'noun + です (is) · noun + じゃないです / じゃありません (is not) · noun + でした (was)',
      examples: [{ from: '学生', to: '学生です' }, { from: '学生', to: '学生じゃないです' }, { from: '雨', to: '雨でした' }],
    },
    explanation: {
      en: 'Put です after a noun to say what something is, politely: 学生です “I’m a student”. For “is not”, use じゃないです (everyday) or じゃありません (a little more formal; ではありません in writing). For “was”, use でした. With friends です drops away or becomes だ: 学生だよ. There’s no word for “I” needed — Japanese leaves out what’s obvious.',
      jaEasy: '名詞の あとに「です」を つけると、ていねいな 言い方に なります。「〜じゃないです」は「〜ではない」と いう いみです。むかしの ことは「〜でした」です。',
    },
    contrasts: [
      { pattern: '〜だ', meaning: 'is — plain form, for friends and diaries', note: 'With friends: 学生だよ / 学生じゃない. です is the polite version.' },
      { pattern: '〜くないです', meaning: 'is not — for い-adjectives', note: 'い-adjectives don’t use じゃない: 高くないです, not 高いじゃないです.' },
    ],
    examples: [
      { ja: '私は学生です。', en: 'I’m a student.' },
      { ja: '田中さんは先生じゃないです。', en: 'Mr Tanaka isn’t a teacher.' },
      { ja: '今日は休みです。', en: 'Today’s my day off.' },
      { ja: '昨日は雨でした。', en: 'It rained yesterday. (Yesterday was rain.)' },
    ],
    checks: [
      { type: 'mcq', prompt: '「これはペンですか。」「いいえ、ペン＿＿。」', promptEn: '“Is this a pen?” “No, it isn’t a pen.”', options: ['じゃないです', 'ないです', 'でした'], answer: 0, why: 'For a noun, “is not” is じゃないです. ないです alone is for “there isn’t”.' },
      { type: 'fill', prompt: '私はアメリカ人＿＿。', promptEn: 'I’m American.', accept: ['です'], why: 'Noun + です: アメリカ人です.' },
      { type: 'fill', prompt: '今日は日曜日＿＿。', promptEn: 'Today isn’t Sunday. (polite)', accept: ['じゃないです', 'じゃありません', 'ではありません', 'ではないです'], why: 'Noun + じゃないです / じゃありません = “is not”.' },
      { type: 'mcq', prompt: '昨日は休み＿＿。', promptEn: 'Yesterday was my day off.', options: ['です', 'でした', 'じゃないです'], answer: 1, why: 'Past “was” for a noun is でした.' },
      { type: 'transform', prompt: 'これは私のかばんです。', instruction: 'Make it negative: “This isn’t my bag.”', accept: ['これは私のかばんじゃないです。', 'これは私のかばんじゃありません。', 'これは私のかばんではありません。'], why: 'です → じゃないです / じゃありません.' },
    ],
    pretest: { en: 'I’m not a student.', accept: ['学生じゃないです。', '私は学生じゃないです。', '学生じゃありません。', '私は学生じゃありません。', '私は学生ではありません。', '学生ではありません。'] },
    sayPrompts: [
      { ja: '自己紹介をしてください。名前と仕事を言ってください。', en: 'Introduce yourself: your name and what you do (学生です / 会社員です).' },
      { ja: 'あなたは日本人ですか。', en: 'Are you Japanese? Answer with です or じゃないです.' },
    ],
    detect: {
      uses: ['(です|でした|じゃない|じゃありません|ではありません|ではない)'],
      mistakes: [{ re: 'だです', note: 'Use です on its own after a noun: 学生です, not 学生だです.', sample: '私は学生だです。' }],
    },
    taeKim: null,
  },
  // ───────────── 2. は — the topic ─────────────
  {
    id: 'ja.g.n5-wa', lang: 'ja', order: 20, level: 'N5', title: '〜は（話題）',
    meaning: 'as for … — marks what you are talking about',
    formation: {
      rule: 'topic + は + what you say about it · written は, said “wa”',
      examples: [{ from: '私', to: '私は' }, { from: '今日', to: '今日は' }, { from: '東京', to: '東京は' }],
    },
    explanation: {
      en: 'は (said “wa”) marks the topic: what the sentence is about. 私は学生です = “As for me, (I’m) a student.” Once a topic is clear, Japanese drops it, so you won’t repeat 私は in every sentence. Time words often take は too: 今日は暑いです. When you answer a question word like だれ or 何 (“who came?”), the new information takes が instead.',
      jaEasy: '「は」は 話の テーマを しめします。「私は 学生です」の「私」が テーマです。わかって いる ときは、テーマを 言わなくても いいです。「だれが」の 答えには「が」を 使います。',
    },
    contrasts: [
      { pattern: '〜が', meaning: 'marks new information / the answer to “who? what?”', note: '「だれが来ましたか。」「田中さんが来ました。」 — the answer takes が.' },
      { pattern: '〜も', meaning: 'also / too — replaces は', note: '私も学生です = I’m a student too.' },
    ],
    examples: [
      { ja: '私はマイクです。', en: 'I’m Mike.' },
      { ja: '今日は暑いですね。', en: 'It’s hot today, isn’t it?' },
      { ja: '田中さんは大学生です。', en: 'Ms Tanaka is a university student.' },
      { ja: '東京は人が多いです。', en: 'Tokyo has a lot of people.' },
    ],
    checks: [
      { type: 'fill', prompt: '私＿＿ジョンです。', promptEn: 'I’m John.', accept: ['は'], why: 'The topic “me” takes は.' },
      { type: 'mcq', prompt: '「だれが来ましたか。」「田中さん＿＿来ました。」', promptEn: '“Who came?” “Tanaka came.”', options: ['が', 'は'], answer: 0, contrast: true, why: 'The answer to a question word (だれが) is new information, so it takes が.' },
      { type: 'fill', prompt: '今日＿＿いい天気ですね。', promptEn: 'It’s nice weather today, isn’t it?', accept: ['は'], why: 'Time words used as the topic take は: 今日は.' },
      { type: 'mcq', prompt: 'これ＿＿何ですか。', promptEn: 'What is this?', options: ['は', 'を', 'に'], answer: 0, why: 'これ is the topic: これは何ですか.' },
      { type: 'transform', prompt: '田中さん・会社員', instruction: 'Make a sentence: Tanaka is an office worker.', accept: ['田中さんは会社員です。'], why: 'Topic + は + noun + です.' },
    ],
    pretest: { en: 'Today is Monday.', accept: ['今日は月曜日です。'] },
    sayPrompts: [
      { ja: 'あなたの町について話してください。', en: 'Talk about your town: 私の町は…' },
      { ja: '家族を紹介してください。', en: 'Introduce someone in your family: 母は… / 兄は…' },
    ],
    detect: { uses: ['[一-龯ぁ-んァ-ヶー]は'], mistakes: [] },
    taeKim: null,
  },
  // ───────────── 3. も — also ─────────────
  {
    id: 'ja.g.n5-mo', lang: 'ja', order: 30, level: 'N5', title: '〜も（〜もです）',
    meaning: 'also / too · with a negative: not … either',
    formation: {
      rule: 'noun + も (replaces は / が / を) · question word + も + negative = nothing / nobody',
      examples: [{ from: '私は', to: '私も' }, { from: '明日は', to: '明日も' }, { from: '何', to: '何も〜ません' }],
    },
    explanation: {
      en: 'も means “too / also” and takes the place of は, が or を: 私も学生です “I’m a student too”. To agree with someone, just say 私もです (polite) or 私も！ With a question word and a negative verb it means “nothing / nobody / nowhere”: 何も食べません “I don’t eat anything”. Never stack は and も together.',
      jaEasy: '「も」は「〜も 同じ」と いう ときに 使います。「は」の かわりに「も」を 使います。「何も 〜ません」は「ぜんぜん ない」と いう いみです。',
    },
    contrasts: [
      { pattern: '〜は', meaning: 'as for … — a different thing, contrast', note: '「私はコーヒーが好きです。」「私は紅茶が好きです。」 — different things, so は.' },
    ],
    examples: [
      { ja: '私も学生です。', en: 'I’m a student too.' },
      { ja: '明日も雨です。', en: 'It’s going to rain tomorrow too.' },
      { ja: '「日本の料理が好きです。」「私もです。」', en: '“I like Japanese food.” “Me too.”' },
      { ja: '土曜日も日曜日も仕事です。', en: 'I work on both Saturday and Sunday.' },
    ],
    checks: [
      { type: 'fill', prompt: '「私は学生です。」「私＿＿学生です。」', promptEn: '“I’m a student.” “I’m a student too.”', accept: ['も'], why: '“Too” = も, in place of は.' },
      { type: 'fill', prompt: '兄は背が高いです。弟＿＿高いです。', promptEn: 'My older brother is tall. My younger brother is tall too.', accept: ['も'], why: 'Same thing is true of a second person → も.' },
      { type: 'mcq', prompt: '「私はコーヒーが好きです。」「私＿＿紅茶が好きです。」', promptEn: '“I like coffee.” “Me, I like tea.”', options: ['は', 'も'], answer: 0, contrast: true, why: 'The second person likes something different, so it’s a contrast → は. も would mean “I like tea too”.' },
      { type: 'mcq', prompt: '「何か食べますか。」「いいえ、何＿＿食べません。」', promptEn: '“Will you eat something?” “No, I won’t eat anything.”', options: ['も', 'は', 'が'], answer: 0, why: 'Question word + も + negative = “nothing”: 何も食べません.' },
      { type: 'transform', prompt: 'マリアさんは先生です。リーさんは先生です。', instruction: 'Say the second sentence with “too”.', accept: ['リーさんも先生です。'], why: 'は → も for “too”.' },
    ],
    pretest: { en: 'I’m busy too.', accept: ['私も忙しいです。', '私もいそがしいです。'] },
    sayPrompts: [
      { ja: '友だちと同じところを二つ言ってください。', en: 'Say two things you have in common with a friend: 私も…' },
      { ja: '昨日、何も食べなかった時間はありますか。', en: 'Was there a time yesterday you didn’t eat anything? Try 何も〜ませんでした.' },
    ],
    detect: {
      uses: ['も'],
      mistakes: [{ re: 'もは(?!や)|はも(?![うっちの])', note: 'Don’t stack は and も — も replaces は: 私も学生です.', sample: '私もは学生です。' }],
    },
    taeKim: null,
  },
  // ───────────── 4. の — of / 's ─────────────
  {
    id: 'ja.g.n5-no', lang: 'ja', order: 40, level: 'N5', title: '〜の（私の本）',
    meaning: '’s / of — joins two nouns (owner, place, kind)',
    formation: {
      rule: 'noun + の + noun · だれの = whose',
      examples: [{ from: '私・本', to: '私の本' }, { from: '日本語・先生', to: '日本語の先生' }, { from: '東京・大学', to: '東京の大学' }],
    },
    explanation: {
      en: 'の joins two nouns, like English ’s or “of”: 私の本 “my book”, 日本語の先生 “a Japanese teacher”, 東京の大学 “a university in Tokyo”. The noun after の can be dropped when it’s obvious: これは私のです “This is mine”. Adjectives don’t take の: な-adjectives use な (きれいな花) and い-adjectives join directly (大きい家).',
      jaEasy: '「の」は 名詞と 名詞を つなぎます。「私の 本」「日本語の 先生」。形容詞には「の」を つけません。「きれいな 花」「大きい 家」です。',
    },
    contrasts: [
      { pattern: '〜な', meaning: 'な-adjective + noun', note: 'きれいな花, 静かな町 — not きれいの花.' },
    ],
    examples: [
      { ja: 'これは私のかばんです。', en: 'This is my bag.' },
      { ja: '日本語の先生は大阪の人です。', en: 'My Japanese teacher is from Osaka.' },
      { ja: '友だちの家に行きました。', en: 'I went to my friend’s place.' },
      { ja: '東京の大学で勉強しています。', en: 'I study at a university in Tokyo.' },
    ],
    checks: [
      { type: 'fill', prompt: 'これは＿＿本です。', promptEn: 'This is my book.', accept: ['私の', 'わたしの'], why: '“My” = 私の.' },
      { type: 'mcq', prompt: 'それは＿＿かさですか。', promptEn: 'Whose umbrella is that?', options: ['だれの', 'だれ', 'だれが'], answer: 0, why: '“Whose” = だれの + noun.' },
      { type: 'mcq', prompt: 'きれい＿＿花ですね。', promptEn: 'What a pretty flower.', options: ['の', 'な'], answer: 1, contrast: true, why: 'きれい is a な-adjective: きれいな花.' },
      { type: 'fill', prompt: '田中さんは＿＿先生です。', promptEn: 'Ms Tanaka is a Japanese(-language) teacher.', accept: ['日本語の'], why: 'Noun + の + noun: 日本語の先生.' },
      { type: 'transform', prompt: 'この車は兄のです。', instruction: 'Say “This is my older brother’s car.” starting with これは.', accept: ['これは兄の車です。'], why: '兄の + 車.' },
    ],
    pretest: { en: 'This is my friend’s bag.', accept: ['これは友だちのかばんです。', 'これは友達のかばんです。'] },
    sayPrompts: [
      { ja: 'あなたのかばんの中に何がありますか。', en: 'What’s in your bag? Use の: 私の…, 友だちの…' },
      { ja: 'あなたの家族の名前を教えてください。', en: 'Tell me your family members’ names: 母の名前は…' },
    ],
    detect: {
      uses: ['の'],
      mistakes: [{ re: '(大き|小さ|新し|古|高|安|赤|青|白|黒)いの[一-龯]', note: 'い-adjectives join the noun directly: 新しい車, not 新しいの車.', sample: '新しいの車を買いました。' }],
    },
    taeKim: null,
  },
  // ───────────── 5. Questions ─────────────
  {
    id: 'ja.g.n5-ka', lang: 'ja', order: 50, level: 'N5', title: '〜か・何・どこ・いつ',
    meaning: 'asking questions — か at the end, plus question words',
    formation: {
      rule: 'polite sentence + か · 何 (what) · どこ (where) · だれ (who) · いつ (when)',
      examples: [{ from: '学生です', to: '学生ですか' }, { from: '行きます', to: 'どこに行きますか' }, { from: '何です', to: '何ですか' }],
    },
    explanation: {
      en: 'To ask a polite question, add か to the end — no word order change: 学生です → 学生ですか. Question words sit where the answer would go: 何ですか (what is it?), どこですか (where?), いつですか (when?), だれですか (who?). In speech a rising tone does the job too, and with friends か usually disappears: 行く？',
      jaEasy: '質問は、文の 最後に「か」を つけます。「何」「どこ」「いつ」「だれ」は、答えの ところに 入れます。友だちには「行く？」と 言います。',
    },
    contrasts: [
      { pattern: '〜？（上がる声）', meaning: 'casual question with rising tone', note: 'With friends: 明日来る？ — no か.' },
    ],
    examples: [
      { ja: 'これは何ですか。', en: 'What’s this?' },
      { ja: 'トイレはどこですか。', en: 'Where’s the toilet?' },
      { ja: '誕生日はいつですか。', en: 'When’s your birthday?' },
      { ja: '日本の料理は好きですか。', en: 'Do you like Japanese food?' },
    ],
    checks: [
      { type: 'fill', prompt: '駅は＿＿ですか。', promptEn: 'Where is the station?', accept: ['どこ'], why: '“Where” = どこ.' },
      { type: 'mcq', prompt: '「あの人は＿＿ですか。」「山田さんです。」', promptEn: '“Who is that person?” “It’s Yamada.”', options: ['だれ', '何', 'どこ'], answer: 0, why: '“Who” = だれ.' },
      { type: 'fill', prompt: 'コーヒーは好きです＿＿。', promptEn: 'Do you like coffee?', accept: ['か'], why: 'Add か to make a polite question.' },
      { type: 'mcq', prompt: '「＿＿日本に来ましたか。」「去年です。」', promptEn: '“When did you come to Japan?” “Last year.”', options: ['いつ', 'どこ', '何'], answer: 0, why: '“When” = いつ.' },
      { type: 'transform', prompt: '田中さんは先生です。', instruction: 'Make it a yes/no question.', accept: ['田中さんは先生ですか。'], why: 'Just add か.' },
    ],
    pretest: { en: 'Where is the toilet?', accept: ['トイレはどこですか。', 'お手洗いはどこですか。'] },
    sayPrompts: [
      { ja: '先生に三つ質問してください。', en: 'Ask your teacher three questions (何 / どこ / いつ …ですか).' },
      { ja: '新しい友だちに、好きなものを聞いてください。', en: 'Ask a new friend what they like: …は好きですか。' },
    ],
    detect: { uses: ['(ですか|ますか|か[。？]|何|どこ|だれ|いつ)'], mistakes: [] },
    taeKim: tk('question', 'The Question Marker'),
  },
  // ───────────── 6. ます ─────────────
  {
    id: 'ja.g.n5-masu', lang: 'ja', order: 60, level: 'N5', title: '〜ます・〜ません',
    meaning: 'do / will do · don’t / won’t — polite verbs',
    formation: {
      rule: 'verb stem + ます (do) / ません (don’t) · 食べる → 食べます · 飲む → 飲みます · する → します · 来る → 来ます',
      examples: [{ from: '食べる', to: '食べます' }, { from: '飲む', to: '飲みます' }, { from: 'する', to: 'しません' }, { from: '来る', to: '来ます' }],
    },
    explanation: {
      en: 'ます is the polite ending you use with people you don’t know well, teachers and staff. It covers both habits and the future: 毎朝コーヒーを飲みます “I drink coffee every morning”, 明日行きます “I’ll go tomorrow”. The negative is ません. The verb goes at the very end of the sentence. With friends you use the plain form instead (飲む, 行く).',
      jaEasy: '「〜ます」は ていねいな 言い方です。毎日 する ことにも、これから する ことにも 使います。「〜ません」は しない ことです。友だちには「食べる」「行く」と 言います。',
    },
    contrasts: [
      { pattern: '辞書形（食べる・行く）', meaning: 'plain form — friends, family', note: '「明日、学校行く？」 to a friend; 「明日、学校に行きますか。」 to a teacher.' },
    ],
    examples: [
      { ja: '毎朝コーヒーを飲みます。', en: 'I drink coffee every morning.' },
      { ja: '明日、友だちと映画を見ます。', en: 'I’m seeing a film with a friend tomorrow.' },
      { ja: '肉は食べません。', en: 'I don’t eat meat.' },
      { ja: '週末はたいてい家にいます。', en: 'I’m usually at home at the weekend.' },
    ],
    checks: [
      { type: 'fill', prompt: '毎日日本語を＿＿。', promptEn: 'I study Japanese every day.', accept: ['勉強します'], why: 'する → します.' },
      { type: 'fill', prompt: 'お酒は＿＿。', promptEn: 'I don’t drink alcohol.', accept: ['飲みません'], why: '飲む → 飲みます → 飲みません.' },
      { type: 'mcq', prompt: '何時に＿＿か。', promptEn: 'What time do you get up?', options: ['起きます', '起きるます', '起きす'], answer: 0, why: '起きる is a る-verb: drop る, add ます → 起きます.' },
      { type: 'mcq', prompt: '（友だちに）明日、学校に＿＿？', promptEn: '(to a friend) Are you going to school tomorrow?', options: ['行く', '行きます'], answer: 0, contrast: true, why: 'With a friend the plain form is natural: 行く？ 行きます sounds distant.' },
      { type: 'transform', prompt: '毎晩テレビを見る。', instruction: 'Make it polite (ます).', accept: ['毎晩テレビを見ます。'], why: '見る → 見ます.' },
    ],
    pretest: { en: 'I drink coffee every morning.', accept: ['毎朝コーヒーを飲みます。'] },
    sayPrompts: [
      { ja: '毎日何をしますか。', en: 'What do you do every day? Use ます: 起きます, 食べます…' },
      { ja: '週末、何をしますか。', en: 'What are you doing this weekend?' },
    ],
    detect: {
      uses: ['ま(す|せん)'],
      mistakes: [{ re: '[ぁ-ん]るます', note: 'Drop る before ます: 食べます, not 食べるます.', sample: '毎日パンを食べるます。' }],
    },
    taeKim: tk('polite', 'Polite Form and Verb Stems'),
  },
  // ───────────── 7. ました ─────────────
  {
    id: 'ja.g.n5-mashita', lang: 'ja', order: 70, level: 'N5', title: '〜ました・〜ませんでした',
    meaning: 'did · didn’t — polite past',
    formation: {
      rule: 'verb stem + ました (did) / ませんでした (didn’t)',
      examples: [{ from: '見ます', to: '見ました' }, { from: '行きます', to: '行きませんでした' }, { from: 'します', to: 'しました' }],
    },
    explanation: {
      en: 'For the past, change ます to ました: 見ました “I watched”. The negative past is ませんでした: 行きませんでした “I didn’t go”. This is what most diary sentences use — what you did today, yesterday or at the weekend. Remember ます (not ました) is for the future: 明日行きます.',
      jaEasy: 'むかしの ことは「〜ました」と 言います。しなかった ことは「〜ませんでした」です。明日の ことは「〜ます」です。',
    },
    contrasts: [
      { pattern: '〜ます', meaning: 'do / will do — present and future', note: '明日、東京に行きます (tomorrow → ます).' },
    ],
    examples: [
      { ja: '昨日、友だちと映画を見ました。', en: 'I watched a film with a friend yesterday.' },
      { ja: '週末はどこにも行きませんでした。', en: 'I didn’t go anywhere at the weekend.' },
      { ja: '朝ごはんを食べましたか。', en: 'Did you have breakfast?' },
      { ja: '先週、京都に行きました。', en: 'I went to Kyoto last week.' },
    ],
    checks: [
      { type: 'fill', prompt: '昨日は早く＿＿。', promptEn: 'I went to bed early yesterday.', accept: ['寝ました'], why: '寝ます → 寝ました.' },
      { type: 'fill', prompt: '今朝は何も＿＿。', promptEn: 'I didn’t eat anything this morning.', accept: ['食べませんでした'], why: 'Didn’t = ませんでした.' },
      { type: 'mcq', prompt: '明日、東京に＿＿。', promptEn: 'I’m going to Tokyo tomorrow.', options: ['行きます', '行きました'], answer: 0, contrast: true, why: 'Tomorrow is the future → ます.' },
      { type: 'mcq', prompt: '昨日、宿題を＿＿。', promptEn: 'I didn’t do my homework yesterday.', options: ['しませんでした', 'しないでした', 'しません'], answer: 0, why: 'Polite past negative = ませんでした.' },
      { type: 'transform', prompt: '日曜日に買い物をします。', instruction: 'Change it to the past (Sunday already happened).', accept: ['日曜日に買い物をしました。'], why: 'します → しました.' },
    ],
    pretest: { en: 'I went to Kyoto last week.', accept: ['先週、京都に行きました。'] },
    sayPrompts: [
      { ja: '昨日、何をしましたか。', en: 'What did you do yesterday?' },
      { ja: '週末はどうでしたか。何をしましたか。', en: 'How was your weekend? What did you do?' },
    ],
    detect: {
      uses: ['ま(した|せんでした)'],
      mistakes: [{ re: 'ないでした', note: 'Polite past negative is 〜ませんでした (行きませんでした).', sample: '昨日は学校に行かないでした。' }],
    },
    taeKim: tk('polite', 'Polite Form and Verb Stems'),
  },
  // ───────────── 8. を ─────────────
  {
    id: 'ja.g.n5-wo', lang: 'ja', order: 80, level: 'N5', title: '〜を（目的語）',
    meaning: 'marks the thing you do something to (object)',
    formation: {
      rule: 'object + を + verb · written を, said “o”',
      examples: [{ from: 'パン・食べます', to: 'パンを食べます' }, { from: '本・読みます', to: '本を読みます' }],
    },
    explanation: {
      en: 'を (said “o”) marks the thing an action is done to: パンを食べます “I eat bread”, 映画を見ます “I watch a film”. It comes right after the object, and the verb comes last. Some “feeling” words use が, not を: 日本語がわかります, 猫が好きです. With friends を is often dropped: ご飯食べた？',
      jaEasy: '「を」は 何を するかを しめします。「パンを 食べます」。「わかる」「好き」には「が」を 使います。',
    },
    contrasts: [
      { pattern: '〜が（わかる・好き）', meaning: 'が with わかる, 好き, 上手, ほしい', note: '日本語がわかります — not 日本語をわかります.' },
    ],
    examples: [
      { ja: '毎朝パンを食べます。', en: 'I have bread every morning.' },
      { ja: 'よく音楽を聞きます。', en: 'I often listen to music.' },
      { ja: '昨日、新しい靴を買いました。', en: 'I bought new shoes yesterday.' },
      { ja: '日本語の本を読んでいます。', en: 'I’m reading a Japanese book.' },
    ],
    checks: [
      { type: 'fill', prompt: '毎日水＿＿たくさん飲みます。', promptEn: 'I drink lots of water every day.', accept: ['を'], why: 'What you drink takes を.' },
      { type: 'fill', prompt: '昨日、映画＿＿見ました。', promptEn: 'I watched a film yesterday.', accept: ['を'], why: 'What you watch takes を.' },
      { type: 'mcq', prompt: '日本語＿＿わかります。', promptEn: 'I understand Japanese.', options: ['を', 'が'], answer: 1, contrast: true, why: 'わかる takes が: 日本語がわかります.' },
      { type: 'mcq', prompt: '毎晩、何＿＿しますか。', promptEn: 'What do you do every evening?', options: ['を', 'に', 'で'], answer: 0, why: '何をしますか — what you do takes を.' },
      { type: 'transform', prompt: '手紙　書きます', instruction: 'Join with the right particle: I write a letter.', accept: ['手紙を書きます。'], why: 'Object + を + verb.' },
    ],
    pretest: { en: 'I have bread every morning.', accept: ['毎朝パンを食べます。'] },
    sayPrompts: [
      { ja: '今朝、何を食べましたか。', en: 'What did you eat this morning?' },
      { ja: '週末、何を買いましたか。', en: 'What did you buy at the weekend?' },
    ],
    detect: {
      uses: ['を'],
      mistakes: [{ re: 'を(好き(?!に)|わかり(?!やす|にく)|わかる[。？]|わかります)', note: '好き and わかる take が: 日本語がわかります.', sample: '日本語をわかります。' }],
    },
    taeKim: null,
  },
  // ───────────── 9. に / へ — where you go ─────────────
  {
    id: 'ja.g.n5-ni-he', lang: 'ja', order: 90, level: 'N5', title: '〜に行く・〜へ行く',
    meaning: 'to (a place) — where you go, come or go back',
    formation: {
      rule: 'place + に / へ + 行く・来る・帰る · へ is said “e”',
      examples: [{ from: '学校', to: '学校に行きます' }, { from: '日本', to: '日本へ来ました' }, { from: '家', to: '家に帰ります' }],
    },
    explanation: {
      en: 'With moving verbs (行く go, 来る come, 帰る go home), the place you’re heading to takes に or へ: 学校に行きます. In speech they mean the same; に is more common, へ (said “e”) feels a little more like “towards”. Don’t use を or で for the destination — で marks where an action happens.',
      jaEasy: '「行く」「来る」「帰る」の 行き先には「に」か「へ」を 使います。「学校に 行きます」。何かを する 場所は「で」です。',
    },
    contrasts: [
      { pattern: '〜で', meaning: 'at — the place where you do something', note: '図書館で勉強します (study AT the library).' },
    ],
    examples: [
      { ja: '毎日、会社に行きます。', en: 'I go to work every day.' },
      { ja: '来年、日本へ行きたいです。', en: 'I want to go to Japan next year.' },
      { ja: '何時に家に帰りますか。', en: 'What time are you going home?' },
      { ja: '友だちがうちに来ました。', en: 'A friend came over to my place.' },
    ],
    checks: [
      { type: 'fill', prompt: '明日、病院＿＿行きます。', promptEn: 'I’m going to the hospital tomorrow.', accept: ['に', 'へ'], why: 'Destination + に / へ + 行きます.' },
      { type: 'fill', prompt: 'あした、うち＿＿来ませんか。', promptEn: 'Why don’t you come over to my place tomorrow?', accept: ['に', 'へ'], why: 'Where someone comes to takes に / へ.' },
      { type: 'mcq', prompt: '図書館＿＿勉強します。', promptEn: 'I study at the library.', options: ['に', 'で'], answer: 1, contrast: true, why: 'Studying happens AT a place → で.' },
      { type: 'mcq', prompt: '週末、どこ＿＿行きましたか。', promptEn: 'Where did you go at the weekend?', options: ['へ', 'を', 'で'], answer: 0, why: 'Where you went → へ (or に).' },
      { type: 'transform', prompt: '駅　行きます', instruction: 'Join with the right particle: I’m going to the station.', accept: ['駅に行きます。', '駅へ行きます。'], why: 'Place + に / へ + 行きます.' },
    ],
    pretest: { en: 'I go to school every day.', accept: ['毎日学校に行きます。', '毎日学校へ行きます。'] },
    sayPrompts: [
      { ja: '週末、どこに行きましたか。', en: 'Where did you go at the weekend?' },
      { ja: '来年、どこに行きたいですか。', en: 'Where do you want to go next year?' },
    ],
    detect: {
      uses: ['[にへ](行|来|帰|戻|いき|いっ|き|かえ)'],
      mistakes: [{ re: 'を(行き|行か|行く|行け|来ます|来ました|来る|帰り|帰る|帰っ)', note: 'Where you go takes に / へ: 学校に行きます.', sample: '学校を行きます。' }],
    },
    taeKim: null,
  },
  // ───────────── 10. で — place of action / means ─────────────
  {
    id: 'ja.g.n5-de', lang: 'ja', order: 100, level: 'N5', title: '〜で（場所・手段）',
    meaning: 'at (where you do something) · by / with / in (how)',
    formation: {
      rule: 'place + で + action · tool / transport / language + で',
      examples: [{ from: '図書館', to: '図書館で勉強します' }, { from: '電車', to: '電車で行きます' }, { from: '日本語', to: '日本語で話します' }],
    },
    explanation: {
      en: 'で has two everyday jobs. 1) Where an action happens: 図書館で勉強します “I study at the library”. 2) How you do it — the tool, transport or language: 電車で行きます “I go by train”, はしで食べます, 日本語で話しましょう. Being somewhere (いる / ある) uses に, not で: 図書館にいます.',
      jaEasy: '「で」は 何かを する 場所です。「図書館で 勉強します」。「電車で」「日本語で」のように、方法にも 使います。「いる」「ある」には「に」を 使います。',
    },
    contrasts: [
      { pattern: '〜に（行く・いる）', meaning: 'to (destination) / at (existence)', note: '大阪に行きます; 図書館にいます — no action happening there.' },
    ],
    examples: [
      { ja: '図書館で勉強します。', en: 'I study at the library.' },
      { ja: '電車で会社に行きます。', en: 'I go to work by train.' },
      { ja: 'カフェで友だちに会いました。', en: 'I met a friend at a café.' },
      { ja: '日本語で話しましょう。', en: 'Let’s talk in Japanese.' },
    ],
    checks: [
      { type: 'fill', prompt: '毎日バス＿＿学校に行きます。', promptEn: 'I go to school by bus every day.', accept: ['で'], why: 'Transport + で.' },
      { type: 'fill', prompt: '公園＿＿サッカーをしました。', promptEn: 'I played football in the park.', accept: ['で'], why: 'Where the action happens + で.' },
      { type: 'mcq', prompt: '来週、大阪＿＿行きます。', promptEn: 'I’m going to Osaka next week.', options: ['で', 'に'], answer: 1, contrast: true, why: 'Destination → に.' },
      { type: 'mcq', prompt: 'はし＿＿食べます。', promptEn: 'I eat with chopsticks.', options: ['で', 'を', 'に'], answer: 0, why: 'The tool you use + で.' },
      { type: 'transform', prompt: 'レストラン　晩ごはんを食べました', instruction: 'Join with the right particle: I had dinner at a restaurant.', accept: ['レストランで晩ごはんを食べました。'], why: 'Place of action + で.' },
    ],
    pretest: { en: 'I study at the library.', accept: ['図書館で勉強します。'] },
    sayPrompts: [
      { ja: 'どうやって学校や会社に行きますか。', en: 'How do you get to school or work? (電車で / 自転車で…)' },
      { ja: '週末、どこで何をしましたか。', en: 'Where did you do what at the weekend?' },
    ],
    detect: {
      uses: ['で(?!す|し)'],
      mistakes: [{ re: '(図書館|学校|家|公園|会社|カフェ|レストラン)に(勉強(?!しに)|働(?!きに)|食べ(?!に)|遊(?!びに))', note: 'Where an action happens takes で: 図書館で勉強します.', sample: '図書館に勉強します。' }],
    },
    taeKim: null,
  },
  // ───────────── 11. に — time ─────────────
  {
    id: 'ja.g.n5-ni-time', lang: 'ja', order: 110, level: 'N5', title: '〜に（時間）',
    meaning: 'at / on / in — a specific time',
    formation: {
      rule: 'clock time / day / month / year + に · 今日・明日・毎日 etc. take no に',
      examples: [{ from: '七時', to: '七時に' }, { from: '日曜日', to: '日曜日に' }, { from: '八月', to: '八月に' }],
    },
    explanation: {
      en: 'A specific time takes に: 七時に起きます “I get up at seven”, 日曜日に, 八月に. Words that are relative to now — 今日, 明日, 昨日, 毎日, 来週, 今 — take no particle: 明日行きます. Days of the week can go either way, but に is safest.',
      jaEasy: '「七時」「日曜日」「八月」の あとには「に」を つけます。「今日」「明日」「毎日」には「に」を つけません。',
    },
    contrasts: [
      { pattern: '今日・明日・毎日（に なし）', meaning: 'relative time words — no particle', note: '毎日学校に行きます — not 毎日に.' },
    ],
    examples: [
      { ja: '毎朝七時に起きます。', en: 'I get up at seven every morning.' },
      { ja: '日曜日に買い物に行きました。', en: 'I went shopping on Sunday.' },
      { ja: '授業は九時半に始まります。', en: 'Class starts at half past nine.' },
      { ja: '八月に日本へ行きます。', en: 'I’m going to Japan in August.' },
    ],
    checks: [
      { type: 'fill', prompt: '毎晩十一時＿＿寝ます。', promptEn: 'I go to bed at eleven every night.', accept: ['に'], why: 'A clock time takes に.' },
      { type: 'fill', prompt: '土曜日＿＿友だちと会います。', promptEn: 'I’m meeting a friend on Saturday.', accept: ['に'], why: 'A day of the week + に.' },
      { type: 'mcq', prompt: '＿＿学校に行きます。', promptEn: 'I go to school every day.', options: ['毎日', '毎日に'], answer: 0, contrast: true, why: '毎日 is relative — no に.' },
      { type: 'mcq', prompt: 'パーティーは何時＿＿始まりますか。', promptEn: 'What time does the party start?', options: ['に', 'で', 'を'], answer: 0, why: '何時に — at what time.' },
      { type: 'transform', prompt: '六時半　起きました', instruction: 'Join with the right particle: I got up at 6:30.', accept: ['六時半に起きました。'], why: 'Time + に.' },
    ],
    pretest: { en: 'I get up at seven.', accept: ['七時に起きます。', '7時に起きます。'] },
    sayPrompts: [
      { ja: '昨日の一日を時間で話してください。', en: 'Tell me about yesterday hour by hour: 七時に…, 九時に…' },
      { ja: '誕生日は何月ですか。その日に何をしますか。', en: 'What month is your birthday, and what do you do on that day?' },
    ],
    detect: {
      uses: ['(時|分|日|曜日|月|年|半)に'],
      mistakes: [{ re: '(毎日|毎朝|毎晩|明日|昨日|今日|今週|来週|先週)に(?![はも限向な延続入])', note: 'Relative time words (今日, 明日, 毎日…) take no に.', sample: '明日に東京に行きます。' }],
    },
    taeKim: null,
  },
  // ───────────── 12. ある / いる ─────────────
  {
    id: 'ja.g.n5-aru-iru', lang: 'ja', order: 120, level: 'N5', title: '〜があります・〜がいます',
    meaning: 'there is / I have — ある for things, いる for people and animals',
    formation: {
      rule: 'place + に + thing + が + あります · person / animal + が + います · negative: ありません / いません',
      examples: [{ from: 'コンビニ', to: 'コンビニがあります' }, { from: '猫', to: '猫がいます' }, { from: 'テレビ', to: 'テレビがありません' }],
    },
    explanation: {
      en: 'ある is for things, plants and events; いる is for people and animals — anything that moves by itself. The place takes に: 駅の近くにコンビニがあります “There’s a konbini near the station.” They also mean “have”: 兄が二人います “I have two older brothers”, 明日テストがあります “I have a test tomorrow.” Negative: ありません / ないです, いません.',
      jaEasy: 'ものには「あります」、人や 動物には「います」を 使います。場所には「に」を つけます。「テストが あります」のように、予定にも「ある」を 使います。',
    },
    contrasts: [
      { pattern: '〜で（する場所）', meaning: 'where an action happens', note: 'ある / いる take に for the place, not で.' },
    ],
    examples: [
      { ja: '駅の近くにコンビニがあります。', en: 'There’s a convenience store near the station.' },
      { ja: '教室に学生が十人います。', en: 'There are ten students in the classroom.' },
      { ja: 'うちには猫が二匹います。', en: 'We have two cats at home.' },
      { ja: '明日、テストがあります。', en: 'I have a test tomorrow.' },
    ],
    checks: [
      { type: 'mcq', prompt: '公園に子どもが＿＿。', promptEn: 'There are children in the park.', options: ['います', 'あります'], answer: 0, why: 'People → います.' },
      { type: 'mcq', prompt: '冷蔵庫に牛乳が＿＿か。', promptEn: 'Is there milk in the fridge?', options: ['あります', 'います'], answer: 0, why: 'Things → あります.' },
      { type: 'fill', prompt: '部屋にテレビが＿＿。', promptEn: 'There’s no TV in my room.', accept: ['ありません', 'ないです'], why: 'Negative of ある: ありません / ないです.' },
      { type: 'fill', prompt: '兄弟が＿＿か。', promptEn: 'Do you have any brothers or sisters?', accept: ['います'], why: 'People → います.' },
      { type: 'transform', prompt: '銀行はあそこです。', instruction: 'Say it with あります: Over there, there is a bank.', accept: ['あそこに銀行があります。'], why: 'Place + に + thing + が + あります.' },
    ],
    pretest: { en: 'There’s a convenience store near the station.', accept: ['駅の近くにコンビニがあります。'] },
    sayPrompts: [
      { ja: 'あなたの部屋に何がありますか。', en: 'What’s in your room?' },
      { ja: 'あなたの町に何がありますか。', en: 'What is there in your town?' },
    ],
    detect: {
      uses: ['が(あり|ある|あっ|いま|いる|いな|ない|なかっ)', '(います|いません|あります|ありません)'],
      mistakes: [{ re: '(猫|犬|人|友だち|子ども|兄|姉|弟|妹|先生)が(あり|ある)', note: 'People and animals take います, not あります.', sample: 'うちに犬があります。' }],
    },
    taeKim: null,
  },
  // ───────────── 13. Adjectives ─────────────
  {
    id: 'ja.g.n5-adjectives', lang: 'ja', order: 130, level: 'N5', title: 'い形容詞・な形容詞',
    meaning: 'describing things — two kinds of adjective',
    formation: {
      rule: 'い-adj: 高いです / 高くないです / 高い店 · な-adj: 静かです / 静かじゃないです / 静かな町',
      examples: [{ from: '高い', to: '高くないです' }, { from: '静か', to: '静かじゃないです' }, { from: '静か', to: '静かな町' }],
    },
    explanation: {
      en: 'Japanese has two kinds of adjectives. い-adjectives (高い, おいしい) end in い; for “not”, change い to くない: 高くないです. な-adjectives (静か, きれい, 便利) work like nouns: 静かです, 静かじゃないです, and take な before a noun: 静かな町. Watch out: きれい and 嫌い end in い but are な-adjectives. いい (good) becomes よくない.',
      jaEasy: '形容詞は 二つ あります。「高い」のような い形容詞は「高くない」に なります。「静か」のような な形容詞は「静かじゃない」「静かな 町」に なります。',
    },
    contrasts: [
      { pattern: '〜の（名詞）', meaning: 'noun + の + noun', note: 'Adjectives never take の: 静かな町, 大きい家.' },
    ],
    examples: [
      { ja: 'この店のラーメンはおいしいです。', en: 'This place’s ramen is delicious.' },
      { ja: '今日はあまり寒くないです。', en: 'It’s not very cold today.' },
      { ja: '駅の近くは便利です。', en: 'It’s handy near the station.' },
      { ja: 'この辺はあまり静かじゃないです。', en: 'This area isn’t very quiet.' },
      { ja: '有名なお寺に行きました。', en: 'I went to a famous temple.' },
    ],
    checks: [
      { type: 'fill', prompt: 'このかばんは＿＿です。', promptEn: 'This bag is cheap.', accept: ['安い'], why: 'い-adjective + です.' },
      { type: 'fill', prompt: '今日は＿＿です。', promptEn: 'I’m not busy today.', accept: ['忙しくない', 'いそがしくない'], why: '忙しい → 忙しくない.' },
      { type: 'mcq', prompt: 'ここは＿＿町ですね。', promptEn: 'This is a quiet town, isn’t it?', options: ['静かな', '静かの', '静かい'], answer: 0, why: 'な-adjective + な + noun.' },
      { type: 'mcq', prompt: 'この映画はあまり＿＿です。', promptEn: 'This film isn’t very interesting.', options: ['おもしろくない', 'おもしろいじゃない', 'おもしろじゃない'], answer: 0, why: 'い-adjectives: い → くない.' },
      { type: 'transform', prompt: 'この部屋はきれいです。', instruction: 'Make it negative.', accept: ['この部屋はきれいじゃないです。', 'この部屋はきれいじゃありません。', 'この部屋はきれいではありません。'], why: 'きれい is a な-adjective → じゃないです.' },
    ],
    pretest: { en: 'This ramen is delicious.', accept: ['このラーメンはおいしいです。'] },
    sayPrompts: [
      { ja: 'あなたの町はどんな町ですか。', en: 'What is your town like? Use い and な adjectives.' },
      { ja: '今の仕事や学校はどうですか。', en: 'How is your job or school? (忙しい, 楽しい, 大変…)' },
    ],
    detect: {
      uses: ['くない', 'じゃない', 'じゃありません', 'ではありません', 'い(です|ね|よ|。)', '(便利|静か|元気|有名|好き|嫌い|きれい|親切|大変|簡単|上手|下手|暇|ひま|にぎやか)(です|だ|な|じゃ)', 'い[一-龯ァ-ヶ]'],
      mistakes: [
        { re: '(高|安|大き|小さ|おもしろ|おいし|忙し|寒|暑)いじゃない', note: 'い-adjectives: い → くない (高くない), not 高いじゃない.', sample: 'このかばんは高いじゃないです。' },
        { re: '(静か|元気|有名|便利|親切)い(?!っぱい)', note: 'な-adjectives don’t end in い: 静かです.', sample: 'この町は静かいです。' },
      ],
    },
    taeKim: null,
  },
  // ───────────── 14. Adjectives — past ─────────────
  {
    id: 'ja.g.n5-adj-past', lang: 'ja', order: 140, level: 'N5', title: '〜かったです・〜でした（形容詞の過去）',
    meaning: 'was … — adjectives in the past',
    formation: {
      rule: 'い-adj: 楽しい → 楽しかったです / 楽しくなかったです · な-adj & nouns: 静か → 静かでした / 静かじゃなかったです',
      examples: [{ from: '楽しい', to: '楽しかったです' }, { from: '難しい', to: '難しくなかったです' }, { from: '静か', to: '静かでした' }],
    },
    explanation: {
      en: 'For “was”, い-adjectives change い to かった: 楽しかったです “it was fun”. The negative is くなかった. な-adjectives and nouns use でした: 静かでした. A very common beginner mistake is 楽しいでした — it sounds wrong to Japanese ears. いい becomes よかった.',
      jaEasy: 'い形容詞の むかしは「〜かったです」です。「楽しかったです」。な形容詞は「〜でした」です。「楽しいでした」とは 言いません。',
    },
    contrasts: [
      { pattern: '〜いです（今・これから）', meaning: 'present / future', note: '明日は寒いです — tomorrow, so no かった.' },
    ],
    examples: [
      { ja: '昨日のパーティーは楽しかったです。', en: 'Yesterday’s party was fun.' },
      { ja: '旅行はどうでしたか。', en: 'How was your trip?' },
      { ja: 'テストはあまり難しくなかったです。', en: 'The test wasn’t very hard.' },
      { ja: '子どものころ、町はとても静かでした。', en: 'When I was a kid, the town was really quiet.' },
    ],
    checks: [
      { type: 'fill', prompt: '昨日は＿＿です。', promptEn: 'It was hot yesterday.', accept: ['暑かった'], why: '暑い → 暑かった.' },
      { type: 'fill', prompt: '先週は＿＿でした。', promptEn: 'I had free time last week. (な-adjective)', accept: ['ひま', '暇'], why: 'な-adjective + でした.' },
      { type: 'mcq', prompt: 'パーティーは＿＿です。', promptEn: 'The party was fun.', options: ['楽しかった', '楽しいでした', '楽しかったでした'], answer: 0, why: 'い-adjective past = 〜かったです.' },
      { type: 'mcq', prompt: '明日は＿＿です。', promptEn: 'It’ll be cold tomorrow.', options: ['寒い', '寒かった'], answer: 0, contrast: true, why: 'Tomorrow → present form.' },
      { type: 'transform', prompt: '映画はおもしろいです。', instruction: 'Change it to the past: the film was interesting.', accept: ['映画はおもしろかったです。'], why: 'おもしろい → おもしろかった.' },
    ],
    pretest: { en: 'The trip was fun.', accept: ['旅行は楽しかったです。'] },
    sayPrompts: [
      { ja: '昨日はどんな一日でしたか。', en: 'What was yesterday like? (楽しかった, 忙しかった…)' },
      { ja: '最近食べたものはどうでしたか。', en: 'How was something you ate recently?' },
    ],
    detect: {
      uses: ['(かった|でした|くなかった|じゃなかった)'],
      mistakes: [
        { re: '(楽し|おいし|寒|暑|高|安|おもしろ|忙し|難し|大き|小さ|い)いでした', note: 'い-adjectives: 楽しかったです, not 楽しいでした.', sample: '旅行は楽しいでした。' },
        { re: 'かったでした', note: 'One past marker is enough: 楽しかったです.', sample: 'おいしかったでした。' },
      ],
    },
    taeKim: null,
  },
  // ───────────── 15. が好き ─────────────
  {
    id: 'ja.g.n5-ga-suki', lang: 'ja', order: 150, level: 'N5', title: '〜が好き・〜が上手',
    meaning: 'like / be good at — the thing takes が',
    formation: {
      rule: 'thing + が + 好き・嫌い・上手・下手 + です',
      examples: [{ from: '猫', to: '猫が好きです' }, { from: '料理', to: '料理が上手です' }, { from: '虫', to: '虫が嫌いです' }],
    },
    explanation: {
      en: '好き (like), 嫌い (dislike), 上手 (good at) and 下手 (bad at) are な-adjectives, not verbs, so the thing takes が: 猫が好きです “I like cats”. Saying 嫌いです about food someone made is blunt — あまり好きじゃないです is softer. Don’t call yourself 上手; that’s for praising others. For yourself, 得意 is more modest (an N4 word).',
      jaEasy: '「好き」「嫌い」「上手」「下手」の 前には「が」を 使います。「猫が 好きです」。自分には「上手」を あまり 使いません。',
    },
    contrasts: [
      { pattern: '〜を（動詞）', meaning: 'object of an action verb', note: '音楽を聞きます (verb) vs 音楽が好きです (adjective).' },
    ],
    examples: [
      { ja: '私は日本の料理が好きです。', en: 'I like Japanese food.' },
      { ja: '兄は料理が上手です。', en: 'My older brother is a good cook.' },
      { ja: '虫があまり好きじゃないです。', en: 'I’m not really into bugs.' },
      { ja: '妹は絵が上手です。', en: 'My little sister is good at drawing.' },
    ],
    checks: [
      { type: 'fill', prompt: '私は猫＿＿好きです。', promptEn: 'I like cats.', accept: ['が'], why: '好き takes が.' },
      { type: 'fill', prompt: '田中さんはテニス＿＿上手です。', promptEn: 'Mr Tanaka is good at tennis.', accept: ['が'], why: '上手 takes が.' },
      { type: 'mcq', prompt: 'どんな音楽＿＿好きですか。', promptEn: 'What kind of music do you like?', options: ['が', 'を', 'に'], answer: 0, why: '好き takes が.' },
      { type: 'mcq', prompt: 'よく音楽＿＿聞きます。', promptEn: 'I often listen to music.', options: ['を', 'が'], answer: 0, contrast: true, why: '聞く is a verb → を.' },
      { type: 'transform', prompt: 'すしを食べます。', instruction: 'Say that you like sushi.', accept: ['すしが好きです。', '私はすしが好きです。', 'おすしが好きです。'], why: 'Thing + が + 好きです.' },
    ],
    pretest: { en: 'I like Japanese food.', accept: ['日本の料理が好きです。', '和食が好きです。', '日本料理が好きです。', '私は日本の料理が好きです。'] },
    sayPrompts: [
      { ja: '好きなものと、あまり好きじゃないものを言ってください。', en: 'Say something you like and something you’re not keen on.' },
      { ja: '家族や友だちは何が上手ですか。', en: 'What are your family or friends good at?' },
    ],
    detect: {
      uses: ['が(あまり)?(大好き|好き|すき|嫌い|きらい|上手|じょうず|下手|へた|得意|苦手)'],
      mistakes: [{ re: 'を(大好き|好き|嫌い|上手|下手)(?!に)', note: '好き / 上手 take が: すしが好きです.', sample: '日本の料理を好きです。' }],
    },
    taeKim: null,
  },
  // ───────────── 16. たい ─────────────
  {
    id: 'ja.g.n5-tai', lang: 'ja', order: 160, level: 'N5', title: '〜たい',
    meaning: 'want to (do)',
    formation: {
      rule: 'verb stem + たい · 行きます → 行きたい · negative たくない · past たかった',
      examples: [{ from: '行きます', to: '行きたいです' }, { from: '食べます', to: '食べたくないです' }, { from: 'なります', to: 'なりたかったです' }],
    },
    explanation: {
      en: 'Take the ます stem and add たい for “want to”: 行きたいです “I want to go”. It works like an い-adjective: たくない (don’t want to), たかった (wanted to). The object can take を or が: すしが食べたい. たい is for your own wishes; asking a teacher or boss 何が食べたいですか directly can feel a little blunt — 何がいいですか is softer.',
      jaEasy: '「〜たい」は したい ことを 言います。「行きたいです」。い形容詞と 同じように「たくない」「たかった」に なります。',
    },
    contrasts: [
      { pattern: '〜がほしい', meaning: 'want (a thing)', note: '新しいパソコンがほしい — a noun, not a verb.' },
    ],
    examples: [
      { ja: '日本に行きたいです。', en: 'I want to go to Japan.' },
      { ja: '今日は何も食べたくないです。', en: 'I don’t want to eat anything today.' },
      { ja: '子どものころ、パイロットになりたかったです。', en: 'When I was a kid, I wanted to be a pilot.' },
      { ja: '何が飲みたい？', en: 'What do you want to drink? (to a friend)' },
    ],
    checks: [
      { type: 'fill', prompt: '週末は家でゆっくり＿＿です。', promptEn: 'At the weekend I want to take it easy at home.', accept: ['したい'], why: 'します → したい.' },
      { type: 'fill', prompt: '新しい靴を＿＿です。', promptEn: 'I want to buy new shoes.', accept: ['買いたい'], why: '買います → 買いたい.' },
      { type: 'mcq', prompt: '明日は会社に＿＿です。', promptEn: 'I don’t want to go to work tomorrow.', options: ['行きたくない', '行かないたい', '行きたいない'], answer: 0, why: 'たい → たくない, like an い-adjective.' },
      { type: 'mcq', prompt: '新しいパソコンが＿＿。', promptEn: 'I want a new computer.', options: ['ほしいです', 'たいです'], answer: 0, contrast: true, why: 'Wanting a thing (noun) = ほしい. たい needs a verb.' },
      { type: 'transform', prompt: 'すしを食べます。', instruction: 'Say that you want to eat sushi.', accept: ['すしを食べたいです。', 'すしが食べたいです。', 'おすしが食べたいです。', 'おすしを食べたいです。'], why: 'Stem + たい.' },
    ],
    pretest: { en: 'I want to go to Japan.', accept: ['日本に行きたいです。', '日本へ行きたいです。'] },
    sayPrompts: [
      { ja: '今年、何がしたいですか。', en: 'What do you want to do this year?' },
      { ja: '日本で何をしたいですか。', en: 'What do you want to do in Japan?' },
    ],
    detect: {
      uses: ['た(い|く|かっ)'],
      mistakes: [{ re: '[ぁ-ん]るたい', note: 'たい goes on the ます stem: 食べたい, not 食べるたい.', sample: 'すしを食べるたいです。' }],
    },
    taeKim: tk('desire', 'Desire and Suggestions'),
  },
  // ───────────── 17. ましょう / ませんか ─────────────
  {
    id: 'ja.g.n5-mashou', lang: 'ja', order: 170, level: 'N5', title: '〜ましょう・〜ませんか',
    meaning: 'let’s … · would you like to …? · shall I …?',
    formation: {
      rule: 'verb stem + ましょう (let’s) / ませんか (won’t you…? — invitation) / ましょうか (shall we / shall I)',
      examples: [{ from: '行きます', to: '行きましょう' }, { from: '食べます', to: '食べませんか' }, { from: '開けます', to: '開けましょうか' }],
    },
    explanation: {
      en: 'To invite someone politely, use ませんか: 一緒に昼ごはんを食べませんか “Would you like to have lunch together?” It sounds softer than ましょう, because it leaves room to say no. ましょう (“let’s”) is for agreeing or when the plan is already shared. ましょうか offers help: 窓を開けましょうか “Shall I open the window?” With friends: 行こう / 行かない？',
      jaEasy: 'さそう ときは「〜ませんか」が やさしいです。「〜ましょう」は「いっしょに しよう」と 言う ときです。「〜ましょうか」は 手伝う ときにも 使います。',
    },
    contrasts: [
      { pattern: '〜ますか', meaning: 'a plain question — do you…?', note: 'よく映画を見ますか = Do you often watch films? (not an invitation)' },
    ],
    examples: [
      { ja: '一緒に昼ごはんを食べませんか。', en: 'Would you like to have lunch together?' },
      { ja: '駅で会いましょう。', en: 'Let’s meet at the station.' },
      { ja: '少し休みましょうか。', en: 'Shall we take a short break?' },
      { ja: '今度、カラオケに行きませんか。', en: 'Want to go to karaoke sometime?' },
    ],
    checks: [
      { type: 'fill', prompt: '「一緒に帰りませんか。」「いいですね。＿＿。」', promptEn: '“Shall we head home together?” “Sounds good — let’s.”', accept: ['帰りましょう'], why: 'Agreeing to a plan: ましょう.' },
      { type: 'fill', prompt: '今週の土曜日、テニスを＿＿か。', promptEn: 'Would you like to play tennis this Saturday?', accept: ['しません'], why: 'Invitation = 〜ませんか.' },
      { type: 'mcq', prompt: '暑いですね。窓を＿＿か。', promptEn: 'It’s hot, isn’t it. Shall I open the window?', options: ['開けましょう', '開けません', '開けた'], answer: 0, why: 'Offering = 〜ましょうか.' },
      { type: 'mcq', prompt: '週末はよく映画を＿＿か。', promptEn: 'Do you often watch films at the weekend?', options: ['見ます', '見ません'], answer: 0, contrast: true, why: 'A plain question (do you…?) → 見ますか. 見ませんか would be an invitation.' },
      { type: 'transform', prompt: '一緒に行きましょう。', instruction: 'Make it a softer invitation with ませんか.', accept: ['一緒に行きませんか。'], why: 'ましょう → ませんか.' },
    ],
    pretest: { en: 'Would you like to have lunch together?', accept: ['一緒に昼ごはんを食べませんか。', '一緒にお昼を食べませんか。', '一緒にランチしませんか。', '一緒に昼ごはんを食べましょうか。'] },
    sayPrompts: [
      { ja: '友だちを週末に何かにさそってください。', en: 'Invite a friend to do something at the weekend.' },
      { ja: '友だちの答えに「いいですね、〜ましょう」と答えてください。', en: 'Your friend suggests something — agree with いいですね、〜ましょう.' },
    ],
    detect: { uses: ['ま(しょう|せんか)'], mistakes: [] },
    taeKim: tk('desire', 'Desire and Suggestions'),
  },
  // ───────────── 18. てください ─────────────
  {
    id: 'ja.g.n5-te-kudasai', lang: 'ja', order: 180, level: 'N5', title: '〜てください',
    meaning: 'please (do) — a polite request or instruction',
    formation: {
      rule: 'て-form + ください · 待つ → 待って · 書く → 書いて · 見る → 見て · する → して',
      examples: [{ from: '待つ', to: '待ってください' }, { from: '書く', to: '書いてください' }, { from: '話す', to: '話してください' }],
    },
    explanation: {
      en: 'て-form + ください asks someone to do something: ちょっと待ってください “please wait a moment”. It’s polite, but it is still an instruction — teachers, staff and signs use it a lot. To ask a stranger a favour, 〜てもらえますか (N4) sounds softer. For “please don’t”, use ないでください. For things, say ください or お願いします after the noun: お水お願いします.',
      jaEasy: '「〜てください」は お願いの 言い方です。「ちょっと 待って ください」。もっと やさしく 言いたい ときは「〜てもらえますか」も 使います。',
    },
    contrasts: [
      { pattern: '〜をお願いします', meaning: 'please (give me a thing)', note: 'お水をお願いします — for a thing, no て-form.' },
    ],
    examples: [
      { ja: 'ちょっと待ってください。', en: 'Please wait a moment.' },
      { ja: 'もう少しゆっくり話してください。', en: 'Could you speak a bit more slowly, please?' },
      { ja: 'ここに名前を書いてください。', en: 'Please write your name here.' },
      { ja: '危ないから、気をつけてください。', en: 'It’s dangerous, so please be careful.' },
    ],
    checks: [
      { type: 'fill', prompt: 'すみません、ちょっと＿＿ください。', promptEn: 'Sorry, please wait a moment.', accept: ['待って'], why: '待つ → 待って.' },
      { type: 'fill', prompt: 'ここで靴を＿＿ください。', promptEn: 'Please take off your shoes here.', accept: ['脱いで', 'ぬいで'], why: '脱ぐ → 脱いで.' },
      { type: 'mcq', prompt: 'この漢字の読み方を＿＿ください。', promptEn: 'Please tell me how to read this kanji.', options: ['教えて', '教えって', '教える'], answer: 0, why: '教える → 教えて.' },
      { type: 'mcq', prompt: 'お水を＿＿。', promptEn: 'Water, please. (ordering)', options: ['お願いします', 'してください'], answer: 0, contrast: true, why: 'For a thing: noun + (を) お願いします.' },
      { type: 'transform', prompt: '窓を開けます。', instruction: 'Ask someone to do it (please…).', accept: ['窓を開けてください。'], why: '開ける → 開けて + ください.' },
    ],
    pretest: { en: 'Please wait a moment.', accept: ['ちょっと待ってください。', '少し待ってください。'] },
    sayPrompts: [
      { ja: '友だちが家に来ます。家のルールを教えてください。', en: 'A friend is visiting your home. Tell them two house rules with てください.' },
      { ja: 'タクシーの運転手に、行き先を伝えてください。', en: 'Tell a taxi driver where to go: …まで行ってください / ここで止めてください.' },
    ],
    detect: {
      uses: ['[てで]ください'],
      mistakes: [{ re: '(る|う|く|す|む|ぶ|ぬ|つ)てください', note: 'Use the て-form: 食べてください, 書いてください.', sample: 'これを食べるてください。' }],
    },
    taeKim: tk('requests', 'Making Requests'),
  },
  // ───────────── 19. て、 — and then ─────────────
  {
    id: 'ja.g.n5-te-and', lang: 'ja', order: 190, level: 'N5', title: '〜て、〜（そして）',
    meaning: '…and (then)… — joining actions in order',
    formation: {
      rule: 'て-form, + next action · the last verb shows the tense: 起きて、食べました',
      examples: [{ from: '起きる', to: '起きて、' }, { from: '会う', to: '会って、' }, { from: '飲む', to: '飲んで、' }],
    },
    explanation: {
      en: 'The て-form joins actions in the order they happen: 朝起きて、シャワーを浴びます “I get up and take a shower.” Only the last verb shows the tense and politeness, so 起きて、食べました is all in the past. Making the て-form: る-verbs drop る (食べて); う-verbs change: 会う→会って, 飲む→飲んで, 書く→書いて, 話す→話して; 行く→行って, する→して, 来る→来て.',
      jaEasy: '「〜て、〜」で、する ことを じゅんばんに つなぎます。最後の 動詞が「ます」か「ました」かを 決めます。',
    },
    contrasts: [
      { pattern: '〜てから', meaning: 'after doing … (stresses the order)', note: '宿題をしてから遊びます = only after the homework.' },
    ],
    examples: [
      { ja: '朝起きて、シャワーを浴びます。', en: 'I get up in the morning and take a shower.' },
      { ja: '昨日は友だちに会って、一緒に晩ごはんを食べました。', en: 'Yesterday I met a friend and we had dinner together.' },
      { ja: '駅まで歩いて、電車に乗ります。', en: 'I walk to the station and get on the train.' },
      { ja: '家に帰って、ちょっと寝ました。', en: 'I got home and had a little nap.' },
    ],
    checks: [
      { type: 'fill', prompt: '毎朝コーヒーを＿＿、会社に行きます。', promptEn: 'Every morning I drink coffee and go to work.', accept: ['飲んで'], why: '飲む → 飲んで.' },
      { type: 'fill', prompt: '昨日は本屋に＿＿、漫画を買いました。', promptEn: 'Yesterday I went to the bookshop and bought some manga.', accept: ['行って'], why: '行く → 行って (special).' },
      { type: 'mcq', prompt: 'シャワーを＿＿、寝ます。', promptEn: 'I take a shower and go to bed.', options: ['浴びて', '浴びって', '浴びで'], answer: 0, why: '浴びる is a る-verb → 浴びて.' },
      { type: 'mcq', prompt: '手紙を＿＿、出しました。', promptEn: 'I wrote a letter and posted it.', options: ['書いて', '書って', '書きて'], answer: 0, why: '書く → 書いて.' },
      { type: 'transform', prompt: '朝ごはんを食べました。学校に行きました。', instruction: 'Join them with the て-form.', accept: ['朝ごはんを食べて、学校に行きました。'], why: '食べました → 食べて、 + last verb in the past.' },
    ],
    pretest: { en: 'I get up at seven and have breakfast.', accept: ['七時に起きて、朝ごはんを食べます。', '7時に起きて、朝ごはんを食べます。'] },
    sayPrompts: [
      { ja: '今朝、何をしましたか。じゅんばんに話してください。', en: 'What did you do this morning? Say it in order with 〜て、〜.' },
      { ja: '休みの日の一日を話してください。', en: 'Describe a day off from start to finish.' },
    ],
    detect: {
      uses: ['[てで]、'],
      mistakes: [
        { re: '(食べ|起き|(?<![一-龯])見|(?<![一-龯])寝|浴び)って', note: 'る-verbs just drop る: 食べて, 起きて.', sample: 'ご飯を食べって、寝ました。' },
        { re: '行いて', note: '行く is special: 行って.', sample: '駅に行いて、電車に乗りました。' },
      ],
    },
    taeKim: tk('teform', 'Using 〜て'),
  },
  // ───────────── 20. ている ─────────────
  {
    id: 'ja.g.n5-te-iru', lang: 'ja', order: 200, level: 'N5', title: '〜ている',
    meaning: 'is …ing (right now) · is in a state (lives, is married, works at)',
    formation: {
      rule: 'て-form + いる / います · casual: 〜てる',
      examples: [{ from: '降る', to: '降っています' }, { from: '住む', to: '住んでいます' }, { from: '働く', to: '働いています' }],
    },
    explanation: {
      en: 'て + いる describes something going on right now — 雨が降っています “it’s raining” — or an ongoing state: 東京に住んでいます “I live in Tokyo”, 結婚しています “I’m married”, 銀行で働いています “I work at a bank”. Saying 東京に住みます means “I will live in Tokyo”. In speech the い often drops: 何してるの？',
      jaEasy: '「〜ている」は 今 して いる ことや、つづいて いる ようすを 言います。「東京に 住んで います」。話す ときは「〜てる」に なります。',
    },
    contrasts: [
      { pattern: '〜ます', meaning: 'habit or future', note: '明日、友だちに会います (tomorrow) — not 会っています.' },
    ],
    examples: [
      { ja: '今、雨が降っています。', en: 'It’s raining right now.' },
      { ja: '東京に住んでいます。', en: 'I live in Tokyo.' },
      { ja: '姉は銀行で働いています。', en: 'My older sister works at a bank.' },
      { ja: '「何してるの？」「テレビ見てる。」', en: '“What are you doing?” “Watching TV.” (casual)' },
    ],
    checks: [
      { type: 'fill', prompt: '今、何を＿＿か。', promptEn: 'What are you doing right now?', accept: ['しています', 'してます'], why: 'Right now → している.' },
      { type: 'fill', prompt: '兄は大阪に＿＿。', promptEn: 'My older brother lives in Osaka.', accept: ['住んでいます', '住んでます'], why: 'Where you live is a state → 住んでいます.' },
      { type: 'mcq', prompt: '田中さんは結婚＿＿か。', promptEn: 'Is Mr Tanaka married?', options: ['しています', 'します', 'しました'], answer: 0, why: 'Being married is a state → 結婚しています. 結婚しますか = Will he get married?' },
      { type: 'mcq', prompt: '明日、友だちに＿＿。', promptEn: 'I’ll meet a friend tomorrow.', options: ['会います', '会っています'], answer: 0, contrast: true, why: 'A future plan → ます.' },
      { type: 'transform', prompt: '本を読みます。', instruction: 'Say you are reading a book right now.', accept: ['本を読んでいます。', '今、本を読んでいます。', '本を読んでます。'], why: '読む → 読んで + います.' },
    ],
    pretest: { en: 'I live in Tokyo.', accept: ['東京に住んでいます。', '東京に住んでます。'] },
    sayPrompts: [
      { ja: 'あなたの家族は、どこに住んでいますか。何をしていますか。', en: 'Where does your family live, and what do they do?' },
      { ja: '今、まわりの人は何をしていますか。', en: 'What are the people around you doing right now?' },
    ],
    detect: {
      uses: ['[てで](い[るまなた]|る|ま)'],
      mistakes: [{ re: '(今|いま)(?![年月週日度後])[、は]?(東京|大阪|日本|アメリカ|ここ)に住みます', note: 'Where you live now: 住んでいます. 住みます = will live.', sample: '今、東京に住みます。' }],
    },
    taeKim: tk('teform', 'Using 〜て'),
  },
  // ───────────── 21. から — because ─────────────
  {
    id: 'ja.g.n5-kara', lang: 'ja', order: 210, level: 'N5', title: '〜から（理由）',
    meaning: 'because / so — giving a reason',
    formation: {
      rule: 'reason + から、result · noun / な-adj + だから (polite: ですから) · 〜からです = it’s because…',
      examples: [{ from: '雨', to: '雨だから' }, { from: '暑い', to: '暑いから' }, { from: 'あります', to: 'ありますから' }],
    },
    explanation: {
      en: 'から after a reason means “because / so”: 暑いから、窓を開けましょう “It’s hot, so let’s open the window.” The reason comes first, the result second — the opposite of English “because”. Nouns and な-adjectives need だ before から (雨だから; politely 雨ですから). To answer どうして (why?), end with からです.',
      jaEasy: '「から」は りゆうを 言います。りゆうが 先、結果が あとです。名詞には「だから」を 使います。「どうして？」には「〜からです」と 答えます。',
    },
    contrasts: [
      { pattern: 'でも', meaning: 'but — the opposite of a reason', note: '眠いです。でも、宿題をします。' },
      { pattern: '〜ので', meaning: 'because — softer, for polite excuses (N4)', note: 'You’ll meet ので later; から is fine in everyday talk.' },
    ],
    examples: [
      { ja: '雨だから、今日は家にいます。', en: 'It’s raining, so I’m staying in today.' },
      { ja: '明日はテストがありますから、今日は早く寝ます。', en: 'I have a test tomorrow, so I’m going to bed early.' },
      { ja: '「どうして日本語を勉強していますか。」「アニメが好きだからです。」', en: '“Why are you studying Japanese?” “Because I like anime.”' },
      { ja: '暑いから、窓を開けましょう。', en: 'It’s hot, so let’s open the window.' },
    ],
    checks: [
      { type: 'fill', prompt: '今日は＿＿、パーティーに行きません。', promptEn: 'I’m tired, so I’m not going to the party today.', accept: ['疲れたから', 'つかれたから', '疲れているから', '疲れてるから', '疲れましたから', '疲れていますから'], why: 'Reason + から.' },
      { type: 'fill', prompt: 'このカフェは静かだ＿＿、よく来ます。', promptEn: 'This café is quiet, so I come here a lot.', accept: ['から'], why: 'な-adjective + だから.' },
      { type: 'mcq', prompt: '雨＿＿、タクシーで行きましょう。', promptEn: 'It’s raining, so let’s take a taxi.', options: ['だから', 'から', 'いから'], answer: 0, why: 'A noun needs だ: 雨だから.' },
      { type: 'mcq', prompt: '眠いです。＿＿、宿題をします。', promptEn: 'I’m sleepy. But I’ll do my homework.', options: ['でも', 'だから'], answer: 0, contrast: true, why: 'The result goes against the reason → でも (but).' },
      { type: 'transform', prompt: 'お腹がすきました。何か食べましょう。', instruction: 'Join with から.', accept: ['お腹がすいたから、何か食べましょう。', 'お腹がすきましたから、何か食べましょう。'], why: 'Reason + から、result.' },
    ],
    pretest: { en: 'It’s hot, so let’s open the window.', accept: ['暑いから、窓を開けましょう。', '暑いですから、窓を開けましょう。'] },
    sayPrompts: [
      { ja: 'どうして日本語を勉強していますか。', en: 'Why are you studying Japanese? Answer with 〜からです.' },
      { ja: '今日は何をしますか。どうしてですか。', en: 'What are you doing today, and why?' },
    ],
    detect: {
      uses: ['から'],
      mistakes: [{ re: '(高|安|寒|暑|おいし|忙し|楽し)いだから', note: 'い-adjectives take から directly: 寒いから.', sample: '寒いだから、家にいます。' }],
    },
    taeKim: tk('compound', 'Compound Sentences'),
  },
  // ───────────── 22. が / けど — but ─────────────
  {
    id: 'ja.g.n5-kedo', lang: 'ja', order: 220, level: 'N5', title: '〜が、・〜けど（でも）',
    meaning: 'but / …, though — joining two contrasting ideas',
    formation: {
      rule: 'sentence + が、(polite, a bit formal) / けど、(everyday) + second sentence · でも starts a new sentence',
      examples: [{ from: '高いです', to: '高いですが、' }, { from: '難しい', to: '難しいけど、' }],
    },
    explanation: {
      en: 'To say “but” inside one sentence, add が (polite, a bit formal) or けど (everyday) after the first half: 高いですが、おいしいです / 難しいけど、おもしろい. でも starts a new sentence: 高いです。でも、おいしいです. が and けど also soften a question or request: すみませんが、駅はどこですか.',
      jaEasy: '「が」「けど」は 一つの 文の 中で「でも」の いみに なります。「けど」は 話す ときに よく 使います。「すみませんが、〜」と やさしく 言う ときにも 使います。',
    },
    contrasts: [
      { pattern: '〜から', meaning: 'because / so', note: '頭が痛いから、休みます — a reason, not a contrast.' },
    ],
    examples: [
      { ja: 'この店は高いですが、とてもおいしいです。', en: 'This place is expensive, but it’s really good.' },
      { ja: '日本語は難しいけど、おもしろいです。', en: 'Japanese is hard, but it’s fun.' },
      { ja: '行きたいけど、時間がありません。', en: 'I want to go, but I don’t have time.' },
      { ja: 'すみませんが、駅はどこですか。', en: 'Excuse me, where’s the station?' },
    ],
    checks: [
      { type: 'fill', prompt: 'このアパートは駅から遠い＿＿、安いです。', promptEn: 'This flat is far from the station, but it’s cheap.', accept: ['けど', 'ですが', 'ですけど', 'けれど', 'けれども'], why: 'Contrast inside one sentence: けど / ですが.' },
      { type: 'fill', prompt: '昨日は雨でした＿＿、楽しかったです。', promptEn: 'It rained yesterday, but it was fun.', accept: ['が', 'けど', 'けれど'], why: 'でした + が / けど.' },
      { type: 'mcq', prompt: '料理は好きです＿＿、あまり上手じゃないです。', promptEn: 'I like cooking, but I’m not very good at it.', options: ['が', 'から', 'も'], answer: 0, why: 'A contrast → が.' },
      { type: 'mcq', prompt: '頭が痛い＿＿、学校を休みます。', promptEn: 'I have a headache, so I’m staying home from school.', options: ['から', 'けど'], answer: 0, contrast: true, why: 'This is a reason → から.' },
      { type: 'transform', prompt: '日本語は難しいです。おもしろいです。', instruction: 'Join with “but” (けど or が).', accept: ['日本語は難しいけど、おもしろいです。', '日本語は難しいですが、おもしろいです。', '日本語は難しいですけど、おもしろいです。'], why: 'First half + けど / が、 + second half.' },
    ],
    pretest: { en: 'It’s expensive, but it’s delicious.', accept: ['高いけど、おいしいです。', '高いですが、おいしいです。', '高いですけど、おいしいです。'] },
    sayPrompts: [
      { ja: 'あなたの町のいいところと、よくないところを言ってください。', en: 'Say one good and one not-so-good thing about your town, joined with けど.' },
      { ja: 'やりたいけど、できないことはありますか。', en: 'Is there something you want to do but can’t?' },
    ],
    detect: { uses: ['けど', 'けれど', '(です|ます|ました|でした|ません|かった|い)が、'], mistakes: [] },
    taeKim: tk('compound', 'Compound Sentences'),
  },
  // ───────────── 23. より / ほうが ─────────────
  {
    id: 'ja.g.n5-yori', lang: 'ja', order: 230, level: 'N5', title: '〜より〜のほうが・一番',
    meaning: 'more … than · the most …',
    formation: {
      rule: 'A は B より + adj · B より A のほうが + adj · AとBと、どちらが〜？ · 〜の中で〜が一番',
      examples: [{ from: '東京・大阪', to: '東京は大阪より大きい' }, { from: '紅茶', to: '紅茶のほうが好き' }, { from: '果物', to: '果物の中でりんごが一番' }],
    },
    explanation: {
      en: 'Japanese adjectives don’t change for “more”. Instead, より marks what you compare against: 東京は大阪より大きいです “Tokyo is bigger than Osaka.” To pick one of two, use のほうが: 紅茶のほうが好きです “I prefer tea.” Asking: AとBと、どちらが好きですか (casual: どっちが好き？). For “the most”, use 一番: りんごが一番好きです.',
      jaEasy: '「〜より」は くらべる ものに つけます。二つの 中で えらぶ ときは「〜のほうが」です。いちばんは「一番」です。',
    },
    contrasts: [
      { pattern: '〜ほうがいい', meaning: 'you’d better… (advice, N4)', note: '早く寝たほうがいい — advice, not a comparison of two things.' },
    ],
    examples: [
      { ja: '東京は大阪より大きいです。', en: 'Tokyo is bigger than Osaka.' },
      { ja: '「コーヒーと紅茶と、どちらが好きですか。」「紅茶のほうが好きです。」', en: '“Which do you like better, coffee or tea?” “I prefer tea.”' },
      { ja: '電車のほうがバスより速いです。', en: 'The train is faster than the bus.' },
      { ja: '果物の中で、りんごが一番好きです。', en: 'Of all fruit, I like apples best.' },
    ],
    checks: [
      { type: 'fill', prompt: '今日は昨日＿＿寒いです。', promptEn: 'Today is colder than yesterday.', accept: ['より'], why: 'What you compare against + より.' },
      { type: 'fill', prompt: '「肉と魚、どっちが好き？」「魚の＿＿好き。」', promptEn: '“Meat or fish — which do you prefer?” “I prefer fish.”', accept: ['ほうが', '方が'], why: 'Picking one of two: 〜のほうが.' },
      { type: 'mcq', prompt: '日本で＿＿高い山は富士山です。', promptEn: 'The highest mountain in Japan is Mt Fuji.', options: ['一番', 'より', 'ほう'], answer: 0, why: '“The most” = 一番.' },
      { type: 'mcq', prompt: '「夏と冬と、どちらが好きですか。」「夏＿＿好きです。」', promptEn: '“Which do you like more, summer or winter?” “I prefer summer.”', options: ['のほうが', 'よりが', 'のほう'], answer: 0, why: 'Answer with 〜のほうが.' },
      { type: 'transform', prompt: '猫は小さいです。犬は大きいです。', instruction: 'One sentence with より: Dogs are bigger than cats.', accept: ['犬は猫より大きいです。', '猫より犬のほうが大きいです。', '犬のほうが猫より大きいです。'], why: 'A は B より + adjective.' },
    ],
    pretest: { en: 'Tokyo is bigger than Osaka.', accept: ['東京は大阪より大きいです。', '東京のほうが大阪より大きいです。'] },
    sayPrompts: [
      { ja: '夏と冬と、どちらが好きですか。どうしてですか。', en: 'Summer or winter — which do you prefer, and why?' },
      { ja: '一番好きな食べ物は何ですか。', en: 'What’s your favourite food? (〜が一番好きです)' },
    ],
    detect: { uses: ['(より|ほうが|方が|一番|いちばん)'], mistakes: [] },
    taeKim: null,
  },
  // ───────────── 24. ほしい ─────────────
  {
    id: 'ja.g.n5-hoshii', lang: 'ja', order: 240, level: 'N5', title: '〜がほしい',
    meaning: 'want (a thing)',
    formation: {
      rule: 'thing + が + ほしい (です) · negative ほしくない · past ほしかった',
      examples: [{ from: 'スマホ', to: 'スマホがほしいです' }, { from: '何も', to: '何もほしくないです' }, { from: '犬', to: '犬がほしかったです' }],
    },
    explanation: {
      en: 'ほしい means “want” for things (nouns): 新しいスマホがほしいです. The thing takes が, and ほしい works like an い-adjective: ほしくない, ほしかった. For actions use たい instead: 行きたい. Like たい, ほしい is about your own wants — with a teacher or boss, ask 何がいいですか rather than 何がほしいですか.',
      jaEasy: '「ほしい」は ものが ほしい ときに 使います。「スマホが ほしいです」。する ことには「〜たい」を 使います。',
    },
    contrasts: [
      { pattern: '〜たい', meaning: 'want to (do)', note: '日本に行きたい — an action, so たい.' },
    ],
    examples: [
      { ja: '新しいスマホがほしいです。', en: 'I want a new smartphone.' },
      { ja: '誕生日に何がほしい？', en: 'What do you want for your birthday? (to a friend)' },
      { ja: '今は何もほしくないです。', en: 'I don’t want anything right now.' },
      { ja: '子どものころ、犬がすごくほしかったです。', en: 'When I was a kid, I really wanted a dog.' },
    ],
    checks: [
      { type: 'fill', prompt: 'もっと時間が＿＿です。', promptEn: 'I want more time.', accept: ['ほしい', '欲しい'], why: 'Thing + が + ほしい.' },
      { type: 'fill', prompt: 'お腹がいっぱいだから、何も＿＿です。', promptEn: 'I’m full, so I don’t want anything.', accept: ['ほしくない', '欲しくない'], why: 'ほしい → ほしくない.' },
      { type: 'mcq', prompt: '新しい自転車＿＿ほしいです。', promptEn: 'I want a new bike.', options: ['が', 'を', 'に'], answer: 0, why: 'ほしい takes が.' },
      { type: 'mcq', prompt: '日本に＿＿です。', promptEn: 'I want to go to Japan.', options: ['行きたい', '行きほしい'], answer: 0, contrast: true, why: 'An action → たい.' },
      { type: 'transform', prompt: '新しいパソコンを買いたいです。', instruction: 'Say it with ほしい instead: I want a new computer.', accept: ['新しいパソコンがほしいです。', '新しいパソコンが欲しいです。'], why: 'Thing + が + ほしいです.' },
    ],
    pretest: { en: 'I want a new bag.', accept: ['新しいかばんがほしいです。', '新しいかばんが欲しいです。', '新しいバッグがほしいです。', '新しいバッグが欲しいです。'] },
    sayPrompts: [
      { ja: '今、一番ほしいものは何ですか。', en: 'What do you want most right now?' },
      { ja: '子どものころ、何がほしかったですか。', en: 'What did you want when you were a kid?' },
    ],
    detect: {
      uses: ['(ほし|欲し)(い|く|かっ)'],
      mistakes: [{ re: 'を(ほし|欲し)い', note: 'ほしい takes が: 車がほしいです.', sample: '車をほしいです。' }],
    },
    taeKim: tk('desire', 'Desire and Suggestions'),
  },
  // ───────────── 25. 前に / てから ─────────────
  {
    id: 'ja.g.n5-mae-ni', lang: 'ja', order: 250, level: 'N5', title: '〜前に・〜てから',
    meaning: 'before (doing) · after (doing)',
    formation: {
      rule: 'dictionary form + 前に · noun + の前に · て-form + から',
      examples: [{ from: '寝る', to: '寝る前に' }, { from: '食事', to: '食事の前に' }, { from: 'する', to: 'してから' }],
    },
    explanation: {
      en: '前に means “before”, and the verb before it is always the dictionary form, even for the past: 寝る前に歯をみがきました. Nouns take の: 食事の前に. てから means “after doing / once I’ve done”, and stresses the order: 宿題をしてから遊びます “I’ll play after I’ve done my homework.” 日本に来てから also means “since I came to Japan”.',
      jaEasy: '「〜前に」の 前は いつも 辞書形です。「寝る 前に」。「〜てから」は「〜して、そのあとで」と いう いみです。',
    },
    contrasts: [
      { pattern: '〜た後で', meaning: 'after (doing) — N4, very similar to てから', note: '映画を見た後で — た-form + 後で.' },
    ],
    examples: [
      { ja: '寝る前に、歯をみがきます。', en: 'I brush my teeth before bed.' },
      { ja: 'ご飯を食べる前に、手を洗ってください。', en: 'Please wash your hands before you eat.' },
      { ja: '宿題をしてから、遊びに行きます。', en: 'I’ll go out to play after I’ve done my homework.' },
      { ja: '日本に来てから、毎日日本語を話しています。', en: 'Since I came to Japan, I’ve been speaking Japanese every day.' },
    ],
    checks: [
      { type: 'fill', prompt: '会社に行く＿＿、コーヒーを飲みます。', promptEn: 'I drink coffee before going to work.', accept: ['前に'], why: 'Dictionary form + 前に.' },
      { type: 'fill', prompt: 'シャワーを浴び＿＿、寝ます。', promptEn: 'I take a shower, and after that I go to bed.', accept: ['てから'], why: '浴びる → 浴びて + から.' },
      { type: 'mcq', prompt: '＿＿前に、電話してください。', promptEn: 'Please call before you come.', options: ['来る', '来た', '来て'], answer: 0, why: '前に always takes the dictionary form.' },
      { type: 'mcq', prompt: '映画を見た＿＿、ご飯を食べました。', promptEn: 'After watching the film, we ate.', options: ['後で', '前に'], answer: 0, contrast: true, why: 'た-form + 後で = after.' },
      { type: 'transform', prompt: '手を洗います。それから、食べます。', instruction: 'One sentence with 〜てから.', accept: ['手を洗ってから、食べます。'], why: '洗う → 洗って + から.' },
    ],
    pretest: { en: 'I brush my teeth before I go to bed.', accept: ['寝る前に、歯をみがきます。', '寝る前に、歯を磨きます。'] },
    sayPrompts: [
      { ja: '寝る前に、いつも何をしますか。', en: 'What do you always do before bed?' },
      { ja: '家に帰ってから、何をしますか。', en: 'What do you do after you get home?' },
    ],
    detect: {
      uses: ['(前に|まえに|[てで]から)'],
      mistakes: [
        { re: '(た|だ)前に', note: '前に always takes the dictionary form: 寝る前に.', sample: '寝た前に、本を読みました。' },
        { re: 'ます前に', note: 'Use the dictionary form before 前に: 寝る前に.', sample: '寝ます前に、歯をみがきます。' },
      ],
    },
    taeKim: null,
  },
  // ───────────── 26. てもいい / てはいけない ─────────────
  {
    id: 'ja.g.n5-temo-ii', lang: 'ja', order: 260, level: 'N5', title: '〜てもいいですか・〜てはいけません',
    meaning: 'may I…? / it’s OK to… · you must not…',
    formation: {
      rule: 'て-form + もいい (ですか) · て-form + はいけません · casual: 〜ていい？ / 〜ちゃだめ',
      examples: [{ from: '座る', to: '座ってもいいですか' }, { from: '撮る', to: '撮ってはいけません' }],
    },
    explanation: {
      en: 'て-form + もいいですか asks permission: ここに座ってもいいですか “May I sit here?” Answer はい、どうぞ or すみません、ちょっと…. て-form + はいけません means “you must not” — rules and signs use it: ここで写真を撮ってはいけません. It sounds strict, so in conversation people often say ちょっと… or だめです instead. With friends: 〜ていい？',
      jaEasy: '「〜てもいいですか」は きょかを もらう ときに 使います。「〜てはいけません」は ルールで「だめ」と いう いみです。',
    },
    contrasts: [
      { pattern: '〜てください', meaning: 'please do — a request, not a question', note: '窓を開けてください asks THEM to do it; 開けてもいいですか asks if YOU may.' },
    ],
    examples: [
      { ja: 'ここに座ってもいいですか。', en: 'May I sit here?' },
      { ja: '「写真を撮ってもいいですか。」「はい、どうぞ。」', en: '“May I take a photo?” “Sure, go ahead.”' },
      { ja: '美術館の中で写真を撮ってはいけません。', en: 'You can’t take photos inside the museum.' },
      { ja: 'ここでたばこを吸ってはいけません。', en: 'You mustn’t smoke here.' },
    ],
    checks: [
      { type: 'fill', prompt: '窓を＿＿もいいですか。', promptEn: 'May I open the window?', accept: ['開けて'], why: '開ける → 開けて + もいいですか.' },
      { type: 'fill', prompt: '授業中にスマホを＿＿はいけません。', promptEn: 'You mustn’t use your phone during class.', accept: ['使って'], why: '使う → 使って + はいけません.' },
      { type: 'mcq', prompt: 'トイレを＿＿もいいですか。', promptEn: 'May I use the toilet?', options: ['借りて', '借りって', '借りる'], answer: 0, why: '借りる → 借りて.' },
      { type: 'mcq', prompt: '「ここで食べてもいいですか。」「すみません、ここで食べ＿＿。」', promptEn: '“May I eat here?” “Sorry, you can’t eat here.”', options: ['てはいけません', 'てもいいです', 'てください'], answer: 0, why: 'Not allowed → てはいけません.' },
      { type: 'transform', prompt: 'ここに荷物を置きます。', instruction: 'Ask permission.', accept: ['ここに荷物を置いてもいいですか。'], why: '置く → 置いて + もいいですか.' },
    ],
    pretest: { en: 'May I sit here?', accept: ['ここに座ってもいいですか。', 'ここ、座ってもいいですか。'] },
    sayPrompts: [
      { ja: '先生に、三つきょかをもらってください。', en: 'Ask your teacher for permission for three things.' },
      { ja: 'あなたの学校や会社のルールを教えてください。', en: 'Tell me some rules at your school or work (〜てはいけません).' },
    ],
    detect: {
      uses: ['[てで]も(いい|大丈夫|かまいません)', '[てで]は(いけ|だめ)', '(ちゃ|じゃ)(だめ|いけ)'],
      mistakes: [{ re: '(る|う|す|む)てもいい', note: 'Use the て-form: 食べてもいい, 書いてもいい.', sample: 'ここで食べるてもいいですか。' }],
    },
    taeKim: tk('must', 'Expressing Things That Must or Must Not Be Done'),
  },
  // ───────────── 27. もう / まだ ─────────────
  {
    id: 'ja.g.n5-mou-mada', lang: 'ja', order: 270, level: 'N5', title: 'もう〜ました・まだ〜ていません',
    meaning: 'already … · not … yet',
    formation: {
      rule: 'もう + 〜ました (already) · まだ + 〜ていません (not yet) · short answer: まだです',
      examples: [{ from: '食べました', to: 'もう食べました' }, { from: '食べる', to: 'まだ食べていません' }],
    },
    explanation: {
      en: 'もう + past means “already”: もう食べました. For “not yet”, Japanese uses まだ + ていません — because the not-eating is still going on: まだ食べていません. Saying まだ食べませんでした sounds wrong. The quick answer is まだです (casual: まだ). もう on its own can also mean “now / soon”: もう寝ます “I’m off to bed now.”',
      jaEasy: '「もう〜ました」は 終わった こと、「まだ〜ていません」は まだ して いない ことです。「まだ 食べませんでした」とは 言いません。',
    },
    contrasts: [
      { pattern: 'まだ（まだ〜です）', meaning: 'still', note: 'まだ眠いです = I’m still sleepy.' },
    ],
    examples: [
      { ja: 'もう昼ごはんを食べましたか。', en: 'Have you had lunch yet?' },
      { ja: '「宿題、終わった？」「ううん、まだ。」', en: '“Done your homework?” “Nope, not yet.”' },
      { ja: 'まだ駅に着いていません。', en: 'I haven’t got to the station yet.' },
      { ja: 'もう寝ます。おやすみなさい。', en: 'I’m off to bed now. Good night.' },
    ],
    checks: [
      { type: 'fill', prompt: '「もう晩ごはんを食べましたか。」「いいえ、＿＿食べていません。」', promptEn: '“Have you had dinner yet?” “No, not yet.”', accept: ['まだ'], why: 'Not yet = まだ〜ていません.' },
      { type: 'fill', prompt: '「映画、始まった？」「うん、＿＿始まったよ。」', promptEn: '“Has the film started?” “Yeah, it’s already started.”', accept: ['もう'], why: 'Already = もう.' },
      { type: 'mcq', prompt: '「レポートはもう出しましたか。」「いいえ、まだ＿＿。」', promptEn: '“Have you handed in the report yet?” “No, not yet.”', options: ['出していません', '出しませんでした', '出しました'], answer: 0, why: 'まだ + ていません — still not done.' },
      { type: 'mcq', prompt: '＿＿日本語の新聞は読めません。', promptEn: 'I can’t read Japanese newspapers yet.', options: ['まだ', 'もう', 'いつも'], answer: 0, why: 'Not yet → まだ.' },
      { type: 'transform', prompt: 'もう薬を飲みましたか。', instruction: 'Answer: No, not yet.', accept: ['いいえ、まだ飲んでいません。', 'いいえ、まだです。', 'まだ飲んでいません。'], why: 'まだ + ていません (or まだです).' },
    ],
    pretest: { en: 'I haven’t had lunch yet.', accept: ['まだ昼ごはんを食べていません。', 'まだお昼を食べていません。', 'まだ昼ご飯を食べていません。'] },
    sayPrompts: [
      { ja: '今日、もうしたことと、まだしていないことを言ってください。', en: 'Say what you’ve already done today and what you haven’t done yet.' },
      { ja: '日本でもう行った所と、まだ行っていない所はどこですか。', en: 'Places you’ve already been and haven’t been yet (in Japan or your country).' },
    ],
    detect: {
      uses: ['(もう|まだ)'],
      mistakes: [{ re: 'まだ(食べ|飲み|し|行き|来|見|書き|読み|出し|着き|終わり|始まり|買い|寝|起き)ませんでした', note: 'For “not yet”, use まだ〜ていません.', sample: 'まだ食べませんでした。' }],
    },
    taeKim: null,
  },
  // ───────────── 28. ない — plain negative ─────────────
  {
    id: 'ja.g.n5-nai', lang: 'ja', order: 280, level: 'N5', title: '〜ない（普通形の否定）',
    meaning: 'don’t / won’t — the casual negative (friends, family)',
    formation: {
      rule: 'る-verbs: 食べる → 食べない · う-verbs: う-sound → あ-sound + ない (飲む → 飲まない, 会う → 会わない) · する → しない · 来る → 来ない · ある → ない',
      examples: [{ from: '食べる', to: '食べない' }, { from: '飲む', to: '飲まない' }, { from: '行く', to: '行かない' }, { from: 'ある', to: 'ない' }],
    },
    explanation: {
      en: 'ない is the casual “don’t” you use with friends and family, and in diaries: 行かない “I’m not going”. る-verbs drop る: 食べない. う-verbs change the last sound to the あ-row: 飲む→飲まない, 書く→書かない, but う→わ: 会わない. Irregular: する→しない, 来る→来ない (こない), and ある becomes just ない. Past: なかった.',
      jaEasy: '「〜ない」は 友だちや 家族と 話す ときの「〜ません」です。「行かない」「食べない」。「ある」は「ない」に なります。',
    },
    contrasts: [
      { pattern: '〜ません', meaning: 'polite negative', note: 'To a teacher: 明日は来ません.' },
    ],
    examples: [
      { ja: '今日はお酒飲まない。', en: 'I’m not drinking today.' },
      { ja: '「明日来る？」「ううん、行かない。」', en: '“Are you coming tomorrow?” “Nah, I’m not going.”' },
      { ja: '朝ごはん、食べなかった。', en: 'I didn’t have breakfast.' },
      { ja: 'お金がないから、今日は家にいる。', en: 'I’m broke, so I’m staying in today.' },
    ],
    checks: [
      { type: 'fill', prompt: '「コーヒー飲む？」「ううん、＿＿。」', promptEn: '“Want some coffee?” “No, I’m good.” (casual)', accept: ['飲まない', 'いらない'], why: '飲む → 飲まない (or いらない, “don’t need”).' },
      { type: 'fill', prompt: '昨日の夜は全然＿＿。', promptEn: 'I didn’t sleep at all last night. (casual)', accept: ['寝なかった', '寝てない', '寝られなかった'], why: '寝る → 寝ない → 寝なかった.' },
      { type: 'mcq', prompt: '今日は何も＿＿。', promptEn: '(to a friend) I’m not doing anything today.', options: ['しない', 'すない', 'しらない'], answer: 0, why: 'する → しない (irregular).' },
      { type: 'mcq', prompt: '時間が＿＿から、タクシーで行こう。', promptEn: 'We don’t have time, so let’s get a taxi.', options: ['ない', 'あらない', 'ありない'], answer: 0, why: 'ある → ない.' },
      { type: 'mcq', prompt: '（先生に）明日は学校に＿＿。', promptEn: '(to your teacher) I won’t be at school tomorrow.', options: ['来ません', '来ない'], answer: 0, contrast: true, why: 'To a teacher, use the polite ません.' },
      { type: 'transform', prompt: '明日は学校に行きません。', instruction: 'Say it casually to a friend.', accept: ['明日は学校に行かない。', '明日、学校行かない。', '明日は学校行かない。', '明日、学校に行かない。'], why: '行きません → 行かない.' },
    ],
    pretest: { en: '(to a friend) I’m not going.', accept: ['行かない。', '行かないよ。', '私は行かない。'] },
    sayPrompts: [
      { ja: '友だちに、今週しないことを三つ言ってください。', en: 'Tell a friend three things you’re not doing this week (casual).' },
      { ja: '子どものころ、何を食べなかった？', en: 'What didn’t you eat as a kid? (casual)' },
    ],
    detect: {
      uses: ['(ない|なかっ)'],
      mistakes: [
        { re: '来らない', note: '来る → 来ない (こない).', sample: '明日は来らない。' },
        { re: 'あらない', note: 'ある → ない.', sample: 'お金があらない。' },
        { re: 'するない', note: 'する → しない.', sample: '今日は何もするない。' },
      ],
    },
    taeKim: null,
  },
  // ───────────── 29. よ / ね ─────────────
  {
    id: 'ja.g.n5-yo-ne-ending', lang: 'ja', order: 290, level: 'N5', title: '〜よ・〜ね（文末）',
    meaning: 'よ = I’m telling you (new info) · ね = right? / isn’t it (shared feeling)',
    formation: {
      rule: 'sentence + よ (you might not know this) · sentence + ね (we both feel / know this)',
      examples: [{ from: 'おいしいです', to: 'おいしいですよ' }, { from: '暑いです', to: '暑いですね' }],
    },
    explanation: {
      en: 'よ adds “I’m telling you”: it marks something the listener may not know — この店、おいしいよ “This place is good, you know.” ね looks for agreement about something you both see or feel: 暑いですね “Hot, isn’t it?” Natives use them constantly; without them speech can sound cold. Overusing よ with superiors can sound pushy.',
      jaEasy: '「よ」は 相手が 知らない ことを 教える ときに 使います。「ね」は 相手と 同じ 気持ちを たしかめる ときに 使います。',
    },
    contrasts: [
      { pattern: '〜よね', meaning: 'right? — checking something you think is true', note: '明日休みだよね？ — you’re fairly sure but checking.' },
    ],
    examples: [
      { ja: '今日は暑いですね。', en: 'It’s hot today, isn’t it?' },
      { ja: 'この店、おいしいよ。', en: 'This place is really good, you know.' },
      { ja: '「田中さんは来ますか。」「はい、来ますよ。」', en: '“Is Tanaka coming?” “Yes, he is.”' },
      { ja: 'いい天気だね。', en: 'Lovely weather, isn’t it?' },
    ],
    checks: [
      { type: 'mcq', prompt: '（友だちに教える）あの店、安い＿＿。', promptEn: '(telling a friend) That shop’s cheap, you know.', options: ['よ', 'ね'], answer: 0, why: 'New information for the listener → よ.' },
      { type: 'mcq', prompt: '（二人で空を見て）きれいな空です＿＿。', promptEn: '(both looking at the sky) What a beautiful sky.', options: ['ね', 'よ'], answer: 0, why: 'A shared feeling → ね.' },
      { type: 'fill', prompt: '「この漢字、読める？」「うん、『やま』だ＿＿。」', promptEn: '“Can you read this kanji?” “Yeah, it’s “yama”, you know.”', accept: ['よ'], why: 'Telling them the answer → よ.' },
      { type: 'fill', prompt: '今日は寒いです＿＿。', promptEn: 'It’s cold today, isn’t it? (inviting agreement)', accept: ['ね'], why: 'Inviting agreement → ね.' },
      { type: 'transform', prompt: 'この本はおもしろいです。', instruction: 'Recommend it to a friend — add the particle that gives new information.', accept: ['この本はおもしろいですよ。', 'この本、おもしろいよ。'], why: 'Recommending (new info) → よ.' },
    ],
    pretest: { en: 'It’s hot today, isn’t it?', accept: ['今日は暑いですね。', '今日は暑いね。', '今日、暑いね。'] },
    sayPrompts: [
      { ja: '友だちに、おすすめの店を教えてください。', en: 'Recommend a shop or café to a friend (〜よ).' },
      { ja: '今日の天気について、友だちに話しかけてください。', en: 'Start a chat with a friend about today’s weather (〜ね).' },
    ],
    detect: { uses: ['[よね][。！？]?$', '[よね][。！？]?」', '[よね]、'], mistakes: [] },
    taeKim: tk('sentence_ending', 'Sentence-Ending Particles'),
  },
];

// ═════════════════════════════════════ N5 words ═════════════════════════════════════
const w = (id, word, reading, meaning, pos, topic, importance, ja, en, extra = {}) => ({
  id: `ja.v.${id}`, lang: 'ja', word, reading, meaning, pos, goals: ['starter', 'jlpt'], topic, importance,
  example: { ja, en }, jlpt: 'N5', ...(extra.stem ? { stem: extra.stem } : {}), ...(extra.hear ? { hear: { ja: extra.hear[0], en: extra.hear[1] } } : {}),
});

export const JA_N5_VOCAB = [
  // ── greetings & set phrases ──
  w('ohayou', 'おはようございます', 'おはようございます', 'good morning (polite; just “ohayō” with friends)', 'expression', 'greetings', 1, 'おはようございます。今日も寒いですね。', 'Morning! Cold again today, isn’t it?'),
  w('konnichiwa', 'こんにちは', 'こんにちは', 'hello, good afternoon', 'expression', 'greetings', 1, 'こんにちは。いい天気ですね。', 'Hello. Lovely weather, isn’t it?'),
  w('konbanwa', 'こんばんは', 'こんばんは', 'good evening', 'expression', 'greetings', 1, 'こんばんは。遅くなってすみません。', 'Good evening. Sorry I’m late.'),
  w('sayounara', 'さようなら', 'さようなら', 'goodbye (fairly final — friends say “jā ne” / “mata ne”)', 'expression', 'greetings', 2, 'みなさん、さようなら。', 'Goodbye, everyone. (a teacher to a class)'),
  w('oyasuminasai', 'おやすみなさい', 'おやすみなさい', 'good night', 'expression', 'greetings', 1, 'じゃあ、おやすみなさい。', 'Well then, good night.'),
  w('arigatougozaimasu', 'ありがとうございます', 'ありがとうございます', 'thank you (polite)', 'expression', 'greetings', 1, '手伝ってくれて、ありがとうございます。', 'Thanks for helping me.'),
  w('sumimasen', 'すみません', 'すみません', 'excuse me; sorry; thanks (for trouble)', 'expression', 'greetings', 1, 'すみません、駅はどこですか。', 'Excuse me, where’s the station?'),
  w('gomennasai', 'ごめんなさい', 'ごめんなさい', 'I’m sorry (personal apology; “gomen” with friends)', 'expression', 'greetings', 1, '遅れて、ごめんなさい。', 'Sorry I’m late.'),
  w('itadakimasu', 'いただきます', 'いただきます', 'said before eating', 'expression', 'greetings', 1, 'いただきます！おいしそう。', 'Let’s eat! Looks delicious.'),
  w('gochisousamadeshita', 'ごちそうさまでした', 'ごちそうさまでした', 'said after eating (thanks for the meal)', 'expression', 'greetings', 1, 'ごちそうさまでした。とてもおいしかったです。', 'Thank you for the meal. It was delicious.'),
  w('hajimemashite', 'はじめまして', 'はじめまして', 'nice to meet you (first meeting)', 'expression', 'greetings', 1, 'はじめまして、リーです。', 'Hi, nice to meet you — I’m Lee.'),
  w('yoroshikuonegaishimasu', 'よろしくお願いします', 'よろしくおねがいします', 'nice to meet you / I’m counting on you', 'expression', 'greetings', 1, 'リーです。よろしくお願いします。', 'I’m Lee. Nice to meet you.'),
  w('douzo', 'どうぞ', 'どうぞ', 'please (go ahead / here you are)', 'expression', 'greetings', 1, 'どうぞ、座ってください。', 'Please, have a seat.'),
  w('doumo', 'どうも', 'どうも', 'thanks (short); hi', 'expression', 'greetings', 2, '「どうぞ。」「あ、どうも。」', '“Here you go.” “Oh, thanks.”'),
  w('hai', 'はい', 'はい', 'yes; here you are', 'expression', 'greetings', 1, '「学生ですか。」「はい、そうです。」', '“Are you a student?” “Yes, I am.”'),
  w('iie', 'いいえ', 'いいえ', 'no (polite); not at all', 'expression', 'greetings', 1, '「日本人ですか。」「いいえ、カナダ人です。」', '“Are you Japanese?” “No, I’m Canadian.”'),
  w('ittekimasu', 'いってきます', 'いってきます', 'I’m off! (leaving home)', 'expression', 'greetings', 2, '「いってきます！」「いってらっしゃい。」', '“I’m off!” “Have a good day.”'),
  w('okaerinasai', 'おかえりなさい', 'おかえりなさい', 'welcome home', 'expression', 'greetings', 2, '「ただいま。」「おかえりなさい。」', '“I’m home.” “Welcome back.”'),
  w('onegaishimasu', 'お願いします', 'おねがいします', 'please (asking for something)', 'expression', 'greetings', 1, 'コーヒーを一つお願いします。', 'One coffee, please.'),
  w('soudesu', 'そうです', 'そうです', 'that’s right', 'expression', 'greetings', 2, '「田中さんですか。」「はい、そうです。」', '“Are you Ms Tanaka?” “Yes, that’s right.”'),
  w('ja', 'じゃあ', 'じゃあ', 'well then; OK, so', 'expression', 'greetings', 2, 'じゃあ、また明日。', 'OK, see you tomorrow.'),
  w('mata', 'また', 'また', 'again; see you', 'adverb', 'greetings', 1, 'また来てください。', 'Please come again.'),

  // ── people & family ──
  w('watashi', '私', 'わたし', 'I, me', 'pronoun', 'family', 1, '私はカナダから来ました。', 'I’m from Canada.'),
  w('anata', 'あなた', 'あなた', 'you (avoid with people you know — use their name)', 'pronoun', 'family', 3, 'これはあなたのですか。', 'Is this yours?'),
  w('hito', '人', 'ひと', 'person', 'noun', 'family', 1, 'あの人はだれですか。', 'Who’s that?'),
  w('otokonohito', '男の人', 'おとこのひと', 'man', 'noun', 'family', 2, '入り口に男の人がいます。', 'There’s a man at the entrance.'),
  w('onnanohito', '女の人', 'おんなのひと', 'woman', 'noun', 'family', 2, 'あの女の人は田中さんのお姉さんです。', 'That woman is Tanaka’s older sister.'),
  w('kodomo', '子ども', 'こども', 'child', 'noun', 'family', 1, '子どもが二人います。', 'I have two kids.'),
  w('tomodachi', '友だち', 'ともだち', 'friend', 'noun', 'family', 1, '週末、友だちと遊びました。', 'I hung out with friends at the weekend.'),
  w('haha', '母', 'はは', 'my mother', 'noun', 'family', 1, '母は料理が上手です。', 'My mum is a good cook.'),
  w('chichi', '父', 'ちち', 'my father', 'noun', 'family', 1, '父は会社員です。', 'My dad works for a company.'),
  w('okaasan', 'お母さん', 'おかあさん', 'mother (someone else’s; or calling your own)', 'noun', 'family', 1, '田中さんのお母さんは先生です。', 'Tanaka’s mother is a teacher.'),
  w('otousan', 'お父さん', 'おとうさん', 'father (someone else’s; or calling your own)', 'noun', 'family', 1, 'お父さんはお元気ですか。', 'How is your father?'),
  w('ani', '兄', 'あに', 'my older brother', 'noun', 'family', 1, '兄は東京に住んでいます。', 'My older brother lives in Tokyo.'),
  w('ane', '姉', 'あね', 'my older sister', 'noun', 'family', 1, '姉は銀行で働いています。', 'My older sister works at a bank.'),
  w('otouto', '弟', 'おとうと', 'younger brother', 'noun', 'family', 1, '弟はまだ高校生です。', 'My little brother is still in high school.'),
  w('imouto', '妹', 'いもうと', 'younger sister', 'noun', 'family', 1, '妹は十歳です。', 'My little sister is ten.'),
  w('kyoudai', '兄弟', 'きょうだい', 'brothers and sisters, siblings', 'noun', 'family', 1, '兄弟はいますか。', 'Do you have any brothers or sisters?'),
  w('kazoku', '家族', 'かぞく', 'family', 'noun', 'family', 1, '家族は四人です。', 'There are four of us in my family.'),
  w('ryoushin', '両親', 'りょうしん', 'parents', 'noun', 'family', 2, '両親はカナダにいます。', 'My parents are in Canada.'),
  w('gakusei', '学生', 'がくせい', 'student', 'noun', 'family', 1, '弟は学生です。', 'My younger brother is a student.'),
  w('sensei', '先生', 'せんせい', 'teacher; doctor (title)', 'noun', 'family', 1, '日本語の先生は大阪の人です。', 'My Japanese teacher is from Osaka.'),
  w('isha', '医者', 'いしゃ', 'doctor', 'noun', 'family', 2, '姉は医者です。', 'My older sister is a doctor.'),
  w('kaishain', '会社員', 'かいしゃいん', 'office worker, company employee', 'noun', 'family', 2, '兄は会社員です。', 'My older brother is an office worker.'),
  w('minna', 'みんな', 'みんな', 'everyone', 'noun', 'family', 1, 'みんなで写真を撮りましょう。', 'Let’s all get in the photo.'),
  w('dare', 'だれ', 'だれ', 'who', 'question word', 'family', 1, 'これはだれのかさですか。', 'Whose umbrella is this?'),
  w('namae', '名前', 'なまえ', 'name', 'noun', 'family', 1, 'ここに名前を書いてください。', 'Please write your name here.'),
  w('otona', '大人', 'おとな', 'adult', 'noun', 'family', 2, '大人二枚、子ども一枚お願いします。', 'Two adults and one child, please.'),
  w('gaikokujin', '外国人', 'がいこくじん', 'foreigner, person from abroad', 'noun', 'family', 2, 'この町には外国人が多いです。', 'There are a lot of people from abroad in this town.'),

  // ── time words ──
  w('ima', '今', 'いま', 'now', 'noun', 'time-words', 1, '今、何時ですか。', 'What time is it now?'),
  w('kyou', '今日', 'きょう', 'today', 'noun', 'time-words', 1, '今日は暑いですね。', 'It’s hot today, isn’t it?'),
  w('ashita', '明日', 'あした', 'tomorrow', 'noun', 'time-words', 1, '明日は雨ですよ。', 'It’s going to rain tomorrow, you know.'),
  w('kinou', '昨日', 'きのう', 'yesterday', 'noun', 'time-words', 1, '昨日、映画を見ました。', 'I watched a film yesterday.'),
  w('asa', '朝', 'あさ', 'morning', 'noun', 'time-words', 1, '朝はいつもコーヒーを飲みます。', 'I always have coffee in the morning.'),
  w('hiru', '昼', 'ひる', 'noon, daytime; lunch', 'noun', 'time-words', 1, '昼はコンビニでお弁当を買います。', 'At lunchtime I buy a bento at the konbini.'),
  w('yoru', '夜', 'よる', 'night, evening', 'noun', 'time-words', 1, '夜はよく本を読みます。', 'I often read in the evening.'),
  w('mainichi', '毎日', 'まいにち', 'every day', 'noun', 'time-words', 1, '毎日日本語を勉強しています。', 'I study Japanese every day.'),
  w('maiasa', '毎朝', 'まいあさ', 'every morning', 'noun', 'time-words', 2, '毎朝六時に起きます。', 'I get up at six every morning.'),
  w('maiban', '毎晩', 'まいばん', 'every night', 'noun', 'time-words', 2, '毎晩お風呂に入ります。', 'I take a bath every night.'),
  w('konban', '今晩', 'こんばん', 'tonight, this evening', 'noun', 'time-words', 2, '今晩、何をしますか。', 'What are you doing tonight?'),
  w('kesa', '今朝', 'けさ', 'this morning', 'noun', 'time-words', 2, '今朝は七時に起きました。', 'I got up at seven this morning.'),
  w('konshuu', '今週', 'こんしゅう', 'this week', 'noun', 'time-words', 2, '今週は忙しいです。', 'I’m busy this week.'),
  w('raishuu', '来週', 'らいしゅう', 'next week', 'noun', 'time-words', 1, '来週、テストがあります。', 'I have a test next week.'),
  w('senshuu', '先週', 'せんしゅう', 'last week', 'noun', 'time-words', 1, '先週、京都に行きました。', 'I went to Kyoto last week.'),
  w('kongetsu', '今月', 'こんげつ', 'this month', 'noun', 'time-words', 2, '今月はお金がありません。', 'I’m short of money this month.'),
  w('raigetsu', '来月', 'らいげつ', 'next month', 'noun', 'time-words', 2, '来月、日本に行きます。', 'I’m going to Japan next month.'),
  w('kotoshi', '今年', 'ことし', 'this year', 'noun', 'time-words', 1, '今年の夏は暑いです。', 'This summer is hot.'),
  w('rainen', '来年', 'らいねん', 'next year', 'noun', 'time-words', 1, '来年、大学に入ります。', 'I’m starting university next year.'),
  w('kyonen', '去年', 'きょねん', 'last year', 'noun', 'time-words', 1, '去年、北海道に行きました。', 'I went to Hokkaido last year.'),
  w('jikan', '時間', 'じかん', 'time; hour(s)', 'noun', 'time-words', 1, '今日は時間がありません。', 'I don’t have time today.'),
  w('ji', '時', 'じ', 'o’clock', 'counter', 'time-words', 1, '三時に会いましょう。', 'Let’s meet at three.'),
  w('fun', '分', 'ふん', 'minute(s) (read “pun” after some numbers)', 'counter', 'time-words', 1, '五分待ってください。', 'Please wait five minutes.'),
  w('han', '半', 'はん', 'half (past)', 'noun', 'time-words', 1, '七時半に起きます。', 'I get up at half past seven.'),
  w('gozen', '午前', 'ごぜん', 'morning, a.m.', 'noun', 'time-words', 2, '午前中は家にいます。', 'I’m at home in the morning.'),
  w('gogo', '午後', 'ごご', 'afternoon, p.m.', 'noun', 'time-words', 1, '午後三時に会議があります。', 'There’s a meeting at 3 p.m.'),
  w('nichiyoubi', '日曜日', 'にちようび', 'Sunday', 'noun', 'time-words', 1, '日曜日は休みです。', 'I’m off on Sundays.'),
  w('getsuyoubi', '月曜日', 'げつようび', 'Monday', 'noun', 'time-words', 1, '月曜日はいつも忙しいです。', 'Mondays are always busy.'),
  w('kayoubi', '火曜日', 'かようび', 'Tuesday', 'noun', 'time-words', 1, '火曜日にジムに行きます。', 'I go to the gym on Tuesdays.'),
  w('suiyoubi', '水曜日', 'すいようび', 'Wednesday', 'noun', 'time-words', 1, '水曜日は早く帰ります。', 'I go home early on Wednesdays.'),
  w('mokuyoubi', '木曜日', 'もくようび', 'Thursday', 'noun', 'time-words', 1, '木曜日に日本語の授業があります。', 'I have Japanese class on Thursday.'),
  w('kinyoubi', '金曜日', 'きんようび', 'Friday', 'noun', 'time-words', 1, '金曜日の夜、飲みに行きませんか。', 'Want to go for a drink on Friday night?'),
  w('doyoubi', '土曜日', 'どようび', 'Saturday', 'noun', 'time-words', 1, '土曜日はゆっくり寝ます。', 'I sleep in on Saturdays.'),
  w('nanji', '何時', 'なんじ', 'what time', 'question word', 'time-words', 1, '何時に起きますか。', 'What time do you get up?'),
  w('itsu', 'いつ', 'いつ', 'when', 'question word', 'time-words', 1, '誕生日はいつですか。', 'When’s your birthday?'),
  w('tanjoubi', '誕生日', 'たんじょうび', 'birthday', 'noun', 'time-words', 1, '誕生日おめでとう！', 'Happy birthday!'),
  w('yasumi', '休み', 'やすみ', 'day off, holiday, break', 'noun', 'time-words', 1, '明日は休みです。', 'I’m off tomorrow.'),
  w('natsuyasumi', '夏休み', 'なつやすみ', 'summer holidays', 'noun', 'time-words', 2, '夏休みに国へ帰ります。', 'I’m going back home for the summer holidays.'),
  w('haru', '春', 'はる', 'spring', 'noun', 'time-words', 1, '春は桜がきれいです。', 'The cherry blossoms are beautiful in spring.'),
  w('natsu', '夏', 'なつ', 'summer', 'noun', 'time-words', 1, '日本の夏は暑いです。', 'Summer in Japan is hot.'),
  w('aki', '秋', 'あき', 'autumn', 'noun', 'time-words', 1, '秋は食べ物がおいしいです。', 'Food is delicious in autumn.'),
  w('fuyu', '冬', 'ふゆ', 'winter', 'noun', 'time-words', 1, '冬はスキーに行きます。', 'I go skiing in winter.'),
  w('mae', '前', 'まえ', 'before; in front of', 'noun', 'time-words', 1, '寝る前に本を読みます。', 'I read before bed.'),
  w('ato', '後', 'あと', 'after, later', 'noun', 'time-words', 1, 'ご飯の後で、散歩します。', 'I go for a walk after dinner.'),
  w('itsumo', 'いつも', 'いつも', 'always, usually', 'adverb', 'time-words', 1, 'いつも八時に家を出ます。', 'I always leave home at eight.'),
  w('yoku', 'よく', 'よく', 'often; well', 'adverb', 'time-words', 1, '週末はよく公園に行きます。', 'I often go to the park at weekends.'),
  w('mada', 'まだ', 'まだ', 'still; (not) yet', 'adverb', 'time-words', 1, 'まだ眠いです。', 'I’m still sleepy.'),
  w('mou', 'もう', 'もう', 'already; (not) any more', 'adverb', 'time-words', 1, 'もう十二時ですね。', 'It’s already twelve, huh.'),
  w('sugu', 'すぐ', 'すぐ', 'right away, soon', 'adverb', 'time-words', 1, 'すぐ行きます！', 'I’ll be right there!'),
  w('hajimete', '初めて', 'はじめて', 'for the first time', 'adverb', 'time-words', 2, '日本は初めてです。', 'It’s my first time in Japan.'),

  // ── numbers & amounts ──
  w('hitotsu', '一つ', 'ひとつ', 'one (thing)', 'counter', 'numbers', 1, 'りんごを一つください。', 'One apple, please.'),
  w('futatsu', '二つ', 'ふたつ', 'two (things)', 'counter', 'numbers', 1, 'コーヒーを二つお願いします。', 'Two coffees, please.'),
  w('mittsu', '三つ', 'みっつ', 'three (things)', 'counter', 'numbers', 1, '卵を三つ買いました。', 'I bought three eggs.'),
  w('ikutsu', 'いくつ', 'いくつ', 'how many; how old (child)', 'question word', 'numbers', 1, 'りんごはいくつありますか。', 'How many apples are there?'),
  w('hyaku', '百', 'ひゃく', 'hundred', 'number', 'numbers', 1, 'このペンは百円です。', 'This pen is a hundred yen.'),
  w('sen', '千', 'せん', 'thousand', 'number', 'numbers', 1, 'チケットは三千円です。', 'The ticket is three thousand yen.'),
  w('man', '万', 'まん', 'ten thousand', 'number', 'numbers', 1, 'この時計は一万円でした。', 'This watch was ten thousand yen.'),
  w('en', '円', 'えん', 'yen', 'counter', 'numbers', 1, '全部で五百円です。', 'That’s five hundred yen altogether.'),
  w('hitori', '一人', 'ひとり', 'one person; alone', 'noun', 'numbers', 1, '週末は一人で映画を見ました。', 'At the weekend I watched a film on my own.'),
  w('futari', '二人', 'ふたり', 'two people', 'noun', 'numbers', 1, '「何名様ですか。」「二人です。」', '“How many in your party?” “Two.”', { hear: ['何名様ですか。', 'How many people? (restaurant)'] }),
  w('nansai', '何歳', 'なんさい', 'how old', 'question word', 'numbers', 2, '弟さんは何歳ですか。', 'How old is your younger brother?'),
  w('zenbu', '全部', 'ぜんぶ', 'all, everything', 'noun', 'numbers', 1, '全部でいくらですか。', 'How much is it altogether?'),
  w('hanbun', '半分', 'はんぶん', 'half', 'noun', 'numbers', 2, 'ケーキを半分食べました。', 'I ate half the cake.'),
  w('sukoshi', '少し', 'すこし', 'a little', 'adverb', 'numbers', 1, '日本語が少し話せます。', 'I can speak a little Japanese.'),
  w('takusan', 'たくさん', 'たくさん', 'a lot, many', 'adverb', 'numbers', 1, '昨日はたくさん歩きました。', 'I walked a lot yesterday.'),
  w('chotto', 'ちょっと', 'ちょっと', 'a little; a moment; (softly) no', 'adverb', 'numbers', 1, 'ちょっと待ってください。', 'Wait a moment, please.'),
  w('bangou', '番号', 'ばんごう', 'number (phone, room…)', 'noun', 'numbers', 2, '電話番号を教えてください。', 'Could you give me your phone number?'),
  w('ichiban', '一番', 'いちばん', 'number one; the most', 'adverb', 'numbers', 1, 'この店のラーメンが一番好きです。', 'This place’s ramen is my favourite.'),
  w('mai', '枚', 'まい', 'counter for flat things (tickets, paper)', 'counter', 'numbers', 2, '切手を三枚ください。', 'Three stamps, please.'),

  // ── places ──
  w('eki', '駅', 'えき', 'station', 'noun', 'places', 1, '駅はここから近いです。', 'The station is close to here.'),
  w('ginkou', '銀行', 'ぎんこう', 'bank', 'noun', 'places', 1, '銀行は三時に閉まります。', 'The bank closes at three.'),
  w('gakkou', '学校', 'がっこう', 'school', 'noun', 'places', 1, '学校は八時半に始まります。', 'School starts at half past eight.'),
  w('daigaku', '大学', 'だいがく', 'university', 'noun', 'places', 1, '兄は東京の大学に行っています。', 'My older brother goes to university in Tokyo.'),
  w('kaisha', '会社', 'かいしゃ', 'company; the office', 'noun', 'places', 1, '父の会社は新宿にあります。', 'My dad’s company is in Shinjuku.'),
  w('mise', '店', 'みせ', 'shop, restaurant', 'noun', 'places', 1, 'この店は安くておいしいです。', 'This place is cheap and good.'),
  w('kouen', '公園', 'こうえん', 'park', 'noun', 'places', 1, '日曜日に公園を散歩しました。', 'I took a walk in the park on Sunday.'),
  w('toshokan', '図書館', 'としょかん', 'library', 'noun', 'places', 1, '図書館で本を借りました。', 'I borrowed a book from the library.'),
  w('yuubinkyoku', '郵便局', 'ゆうびんきょく', 'post office', 'noun', 'places', 2, '郵便局はどこですか。', 'Where’s the post office?'),
  w('depaato', 'デパート', 'デパート', 'department store', 'noun', 'places', 2, 'デパートで母のプレゼントを買いました。', 'I bought my mum’s present at a department store.'),
  w('suupaa', 'スーパー', 'スーパー', 'supermarket', 'noun', 'places', 1, 'スーパーで野菜を買います。', 'I buy vegetables at the supermarket.'),
  w('resutoran', 'レストラン', 'レストラン', 'restaurant', 'noun', 'places', 1, '駅の近くにいいレストランがあります。', 'There’s a good restaurant near the station.'),
  w('kissaten', '喫茶店', 'きっさてん', 'coffee shop (old-style café)', 'noun', 'places', 3, '駅前の喫茶店でコーヒーを飲みました。', 'I had a coffee at the café by the station.'),
  w('ie', '家', 'いえ', 'house, home', 'noun', 'places', 1, '家から会社まで一時間かかります。', 'It takes an hour from home to work.'),
  w('uchi', 'うち', 'うち', 'home, my place', 'noun', 'places', 1, 'うちに遊びに来ませんか。', 'Want to come over to my place?'),
  w('kuni', '国', 'くに', 'country; home country', 'noun', 'places', 1, 'お国はどちらですか。', 'Where are you from? (polite)'),
  w('machi', '町', 'まち', 'town', 'noun', 'places', 1, 'この町は静かです。', 'This town is quiet.'),
  w('koko', 'ここ', 'ここ', 'here', 'pronoun', 'places', 1, 'ここに座ってもいいですか。', 'May I sit here?'),
  w('soko', 'そこ', 'そこ', 'there (near you)', 'pronoun', 'places', 1, 'そこに置いてください。', 'Please put it there.'),
  w('asoko', 'あそこ', 'あそこ', 'over there', 'pronoun', 'places', 1, 'あそこにコンビニがあります。', 'There’s a convenience store over there.'),
  w('doko', 'どこ', 'どこ', 'where', 'question word', 'places', 1, '週末はどこに行きましたか。', 'Where did you go at the weekend?'),
  w('toire', 'トイレ', 'トイレ', 'toilet, restroom', 'noun', 'places', 1, 'すみません、トイレはどこですか。', 'Excuse me, where’s the toilet?'),
  w('kyoushitsu', '教室', 'きょうしつ', 'classroom', 'noun', 'places', 2, '教室に学生が二十人います。', 'There are twenty students in the classroom.'),
  w('shokudou', '食堂', 'しょくどう', 'cafeteria, canteen', 'noun', 'places', 2, '大学の食堂は安いです。', 'The university canteen is cheap.'),
  w('eigakan', '映画館', 'えいがかん', 'cinema', 'noun', 'places', 2, '駅の前に映画館があります。', 'There’s a cinema in front of the station.'),
  w('gaikoku', '外国', 'がいこく', 'foreign country, abroad', 'noun', 'places', 2, '外国の映画が好きです。', 'I like films from abroad.'),
  w('chikaku', '近く', 'ちかく', 'nearby, near', 'noun', 'places', 1, '家の近くに公園があります。', 'There’s a park near my house.'),
  w('tonari', '隣', 'となり', 'next to, next door', 'noun', 'places', 1, '銀行の隣に花屋があります。', 'There’s a florist next to the bank.'),
  w('ue', '上', 'うえ', 'on, above, top', 'noun', 'places', 1, '机の上に本があります。', 'There’s a book on the desk.'),
  w('shita', '下', 'した', 'under, below', 'noun', 'places', 1, 'ベッドの下に猫がいます。', 'There’s a cat under the bed.'),
  w('naka', '中', 'なか', 'inside, in', 'noun', 'places', 1, 'かばんの中に何がありますか。', 'What’s in your bag?'),
  w('soto', '外', 'そと', 'outside', 'noun', 'places', 1, '外は寒いですよ。', 'It’s cold outside, you know.'),
  w('ushiro', '後ろ', 'うしろ', 'behind, back', 'noun', 'places', 2, '私の後ろに田中さんがいます。', 'Tanaka is behind me.'),
  w('migi', '右', 'みぎ', 'right', 'noun', 'places', 1, '次の角を右に曲がってください。', 'Turn right at the next corner, please.'),
  w('hidari', '左', 'ひだり', 'left', 'noun', 'places', 1, '左に銀行があります。', 'There’s a bank on the left.'),
  w('michi', '道', 'みち', 'road, street, way', 'noun', 'places', 1, 'この道をまっすぐ行ってください。', 'Go straight down this road.'),

  // ── getting around ──
  w('densha', '電車', 'でんしゃ', 'train', 'noun', 'getting-around', 1, '毎朝電車で会社に行きます。', 'I take the train to work every morning.'),
  w('basu', 'バス', 'バス', 'bus', 'noun', 'getting-around', 1, 'バスで学校に行きます。', 'I go to school by bus.'),
  w('kuruma', '車', 'くるま', 'car', 'noun', 'getting-around', 1, '車で来ましたか。', 'Did you come by car?'),
  w('jitensha', '自転車', 'じてんしゃ', 'bicycle', 'noun', 'getting-around', 1, '自転車で駅まで行きます。', 'I cycle to the station.'),
  w('takushii', 'タクシー', 'タクシー', 'taxi', 'noun', 'getting-around', 1, 'タクシーを呼んでください。', 'Please call a taxi.'),
  w('hikouki', '飛行機', 'ひこうき', 'aeroplane', 'noun', 'getting-around', 2, '飛行機で日本に来ました。', 'I came to Japan by plane.'),
  w('aruku', '歩く', 'あるく', 'to walk', 'verb', 'getting-around', 1, '毎日三十分歩きます。', 'I walk for thirty minutes every day.'),
  w('noru', '乗る', 'のる', 'to get on, ride', 'verb', 'getting-around', 1, '駅でバスに乗ります。', 'I get on the bus at the station.'),
  w('iku', '行く', 'いく', 'to go', 'verb', 'getting-around', 1, '週末、海に行きます。', 'I’m going to the beach at the weekend.'),
  w('kuru', '来る', 'くる', 'to come', 'verb', 'getting-around', 1, '友だちがうちに来ます。', 'A friend is coming over.', { stem: '来' }),
  w('kaeru', '帰る', 'かえる', 'to go home, return', 'verb', 'getting-around', 1, '何時に家に帰りますか。', 'What time are you going home?'),
  w('deru', '出る', 'でる', 'to leave, go out', 'verb', 'getting-around', 1, '八時に家を出ます。', 'I leave home at eight.'),
  w('hairu', '入る', 'はいる', 'to enter, go in', 'verb', 'getting-around', 1, 'どうぞ、入ってください。', 'Please come in.'),
  w('magaru', '曲がる', 'まがる', 'to turn', 'verb', 'getting-around', 1, '信号を右に曲がってください。', 'Turn right at the lights.'),
  w('wataru', '渡る', 'わたる', 'to cross', 'verb', 'getting-around', 2, '橋を渡って、左に行ってください。', 'Cross the bridge and go left.'),
  w('massugu', 'まっすぐ', 'まっすぐ', 'straight (ahead)', 'adverb', 'getting-around', 1, 'まっすぐ行ってください。', 'Go straight on.'),
  w('tooi', '遠い', 'とおい', 'far', 'い-adjective', 'getting-around', 1, '会社は家から遠いです。', 'My office is far from home.'),
  w('chikai', '近い', 'ちかい', 'near, close', 'い-adjective', 'getting-around', 1, '駅は近いですか。', 'Is the station close?'),
  w('hashi-bridge', '橋', 'はし', 'bridge', 'noun', 'getting-around', 3, 'あの橋の向こうに駅があります。', 'The station is on the other side of that bridge.'),

  // ── eating & drinking ──
  w('gohan', 'ご飯', 'ごはん', 'cooked rice; meal', 'noun', 'eating', 1, '一緒にご飯を食べませんか。', 'Want to grab something to eat together?'),
  w('asagohan', '朝ご飯', 'あさごはん', 'breakfast', 'noun', 'eating', 1, '朝ご飯はいつもパンです。', 'I always have bread for breakfast.'),
  w('bangohan', '晩ご飯', 'ばんごはん', 'dinner, evening meal', 'noun', 'eating', 1, '晩ご飯は何がいい？', 'What do you want for dinner?'),
  w('niku', '肉', 'にく', 'meat', 'noun', 'eating', 1, '肉はあまり食べません。', 'I don’t eat much meat.'),
  w('sakana', '魚', 'さかな', 'fish', 'noun', 'eating', 1, '日本の魚はおいしいです。', 'Fish in Japan is delicious.'),
  w('yasai', '野菜', 'やさい', 'vegetables', 'noun', 'eating', 1, 'もっと野菜を食べてください。', 'Please eat more vegetables.'),
  w('kudamono', '果物', 'くだもの', 'fruit', 'noun', 'eating', 1, '果物の中で何が一番好きですか。', 'What’s your favourite fruit?'),
  w('tamago', '卵', 'たまご', 'egg', 'noun', 'eating', 1, '卵を二つ買ってきて。', 'Pick up two eggs, will you?'),
  w('pan', 'パン', 'パン', 'bread', 'noun', 'eating', 1, '朝はパンを食べます。', 'I eat bread in the morning.'),
  w('gyuunyuu', '牛乳', 'ぎゅうにゅう', 'milk', 'noun', 'eating', 1, '牛乳を一本買いました。', 'I bought a carton of milk.'),
  w('mizu', '水', 'みず', 'water', 'noun', 'eating', 1, 'すみません、お水をください。', 'Excuse me, could I have some water?'),
  w('ocha', 'お茶', 'おちゃ', 'tea (green tea)', 'noun', 'eating', 1, 'お茶をどうぞ。', 'Here’s some tea.'),
  w('koucha', '紅茶', 'こうちゃ', 'black tea', 'noun', 'eating', 2, '紅茶にミルクを入れますか。', 'Do you take milk in your tea?'),
  w('koohii', 'コーヒー', 'コーヒー', 'coffee', 'noun', 'eating', 1, '朝はコーヒーを二杯飲みます。', 'I drink two cups of coffee in the morning.'),
  w('osake', 'お酒', 'おさけ', 'alcohol; sake', 'noun', 'eating', 1, 'お酒はあまり飲みません。', 'I don’t drink much.'),
  w('biiru', 'ビール', 'ビール', 'beer', 'noun', 'eating', 2, 'とりあえずビールで！', 'Beer to start with, please!'),
  w('okashi', 'お菓子', 'おかし', 'sweets, snacks', 'noun', 'eating', 2, 'コンビニでお菓子を買いました。', 'I bought some snacks at the konbini.'),
  w('taberu', '食べる', 'たべる', 'to eat', 'verb', 'eating', 1, '何を食べますか。', 'What are you having?'),
  w('nomu', '飲む', 'のむ', 'to drink; take (medicine)', 'verb', 'eating', 1, '水をたくさん飲んでください。', 'Drink lots of water.'),
  w('tsukuru', '作る', 'つくる', 'to make, cook', 'verb', 'eating', 1, '日曜日はカレーを作ります。', 'I make curry on Sundays.'),
  w('mazui', 'まずい', 'まずい', 'tastes bad (blunt)', 'い-adjective', 'eating', 3, 'このコーヒー、ちょっとまずいね。', 'This coffee’s kind of bad, huh.'),
  w('amai', '甘い', 'あまい', 'sweet', 'い-adjective', 'eating', 1, 'このケーキはあまり甘くないです。', 'This cake isn’t very sweet.'),
  w('onaka', 'お腹', 'おなか', 'stomach, tummy', 'noun', 'eating', 1, 'お腹がすきました。', 'I’m hungry.'),
  w('hashi', '箸', 'はし', 'chopsticks', 'noun', 'eating', 2, 'お箸をもう一つください。', 'Could I have another pair of chopsticks?'),
  w('sara', '皿', 'さら', 'plate, dish', 'noun', 'eating', 2, '晩ご飯の後で、お皿を洗います。', 'I wash the dishes after dinner.'),
  w('koppu', 'コップ', 'コップ', 'glass, cup', 'noun', 'eating', 2, 'コップに水を入れてください。', 'Please pour some water into the glass.'),
  w('ryouri', '料理', 'りょうり', 'cooking; dish', 'noun', 'eating', 1, '父の料理はおいしいです。', 'My dad’s cooking is good.'),

  // ── things at home ──
  w('terebi', 'テレビ', 'テレビ', 'TV', 'noun', 'home-things', 1, '夜はテレビを見ます。', 'I watch TV in the evening.'),
  w('denwa', '電話', 'でんわ', 'phone; phone call', 'noun, する', 'home-things', 1, '後で電話します。', 'I’ll call you later.'),
  w('pasokon', 'パソコン', 'パソコン', 'computer, PC', 'noun', 'home-things', 1, '仕事でパソコンを使います。', 'I use a computer for work.'),
  w('hon-book', '本', 'ほん', 'book', 'noun', 'home-things', 1, '毎晩本を読みます。', 'I read every night.', { stem: '本' }),
  w('shinbun', '新聞', 'しんぶん', 'newspaper', 'noun', 'home-things', 2, '父は毎朝新聞を読みます。', 'My dad reads the paper every morning.'),
  w('zasshi', '雑誌', 'ざっし', 'magazine', 'noun', 'home-things', 3, '電車で雑誌を読みました。', 'I read a magazine on the train.'),
  w('tegami', '手紙', 'てがみ', 'letter', 'noun', 'home-things', 2, '友だちに手紙を書きました。', 'I wrote a letter to a friend.'),
  w('shashin', '写真', 'しゃしん', 'photo', 'noun', 'home-things', 1, '写真を撮ってもいいですか。', 'May I take a photo?'),
  w('kaban', 'かばん', 'かばん', 'bag', 'noun', 'home-things', 1, 'このかばんは高かったです。', 'This bag was expensive.'),
  w('kasa', '傘', 'かさ', 'umbrella', 'noun', 'home-things', 1, '雨ですから、傘を持って行ってください。', 'It’s raining, so take an umbrella.'),
  w('kutsu', '靴', 'くつ', 'shoes', 'noun', 'home-things', 1, 'ここで靴を脱いでください。', 'Please take your shoes off here.'),
  w('fuku', '服', 'ふく', 'clothes', 'noun', 'home-things', 1, '新しい服を買いました。', 'I bought some new clothes.'),
  w('boushi', '帽子', 'ぼうし', 'hat, cap', 'noun', 'home-things', 2, '暑いから、帽子をかぶってね。', 'It’s hot, so wear a hat, OK?'),
  w('megane', '眼鏡', 'めがね', 'glasses', 'noun', 'home-things', 2, '眼鏡をかけています。', 'I wear glasses.'),
  w('tokei', '時計', 'とけい', 'clock, watch', 'noun', 'home-things', 1, 'この時計は父のです。', 'This watch is my dad’s.'),
  w('tsukue', '机', 'つくえ', 'desk', 'noun', 'home-things', 1, '机の上にペンがあります。', 'There’s a pen on the desk.'),
  w('isu', '椅子', 'いす', 'chair', 'noun', 'home-things', 1, 'この椅子に座ってください。', 'Please sit on this chair.'),
  w('mado', '窓', 'まど', 'window', 'noun', 'home-things', 1, '窓を開けてもいいですか。', 'May I open the window?'),
  w('doa', 'ドア', 'ドア', 'door', 'noun', 'home-things', 1, 'ドアを閉めてください。', 'Please close the door.'),
  w('daidokoro', '台所', 'だいどころ', 'kitchen', 'noun', 'home-things', 2, '母は台所にいます。', 'Mum’s in the kitchen.'),
  w('okane', 'お金', 'おかね', 'money', 'noun', 'home-things', 1, '今月はお金がありません。', 'I’m broke this month.'),
  w('kitte', '切手', 'きって', 'stamp', 'noun', 'home-things', 3, '郵便局で切手を買いました。', 'I bought stamps at the post office.'),
  w('kami', '紙', 'かみ', 'paper', 'noun', 'home-things', 2, '紙とペンを貸してください。', 'Could you lend me some paper and a pen?'),
  w('pen', 'ペン', 'ペン', 'pen', 'noun', 'home-things', 1, 'ペンを忘れました。', 'I forgot my pen.'),
  w('enpitsu', '鉛筆', 'えんぴつ', 'pencil', 'noun', 'home-things', 3, '鉛筆で書いてください。', 'Please write in pencil.'),
  w('jisho', '辞書', 'じしょ', 'dictionary', 'noun', 'home-things', 2, 'この言葉を辞書で調べました。', 'I looked this word up in the dictionary.'),
  w('shukudai', '宿題', 'しゅくだい', 'homework', 'noun', 'home-things', 1, '宿題はもう終わりました。', 'I’ve already finished my homework.'),
  w('benkyou', '勉強', 'べんきょう', 'study', 'noun, する', 'home-things', 1, '毎日日本語を勉強します。', 'I study Japanese every day.'),
  w('shigoto', '仕事', 'しごと', 'work, job', 'noun', 'home-things', 1, '今日は仕事が休みです。', 'I’m off work today.'),
  w('eiga', '映画', 'えいが', 'film, movie', 'noun', 'home-things', 1, '週末、映画を見に行きました。', 'I went to see a film at the weekend.'),
  w('ongaku', '音楽', 'おんがく', 'music', 'noun', 'home-things', 1, 'どんな音楽が好きですか。', 'What kind of music do you like?'),
  w('uta', '歌', 'うた', 'song', 'noun', 'home-things', 2, 'この歌、知ってる？', 'Do you know this song?'),
  w('kanji', '漢字', 'かんじ', 'kanji (Chinese characters)', 'noun', 'home-things', 1, '漢字は難しいけど、おもしろいです。', 'Kanji are hard, but fun.'),
  w('hiragana', 'ひらがな', 'ひらがな', 'hiragana', 'noun', 'home-things', 1, '名前をひらがなで書いてください。', 'Please write your name in hiragana.'),
  w('kotoba', '言葉', 'ことば', 'word; language', 'noun', 'home-things', 1, 'この言葉の意味は何ですか。', 'What does this word mean?'),
  w('nihongo', '日本語', 'にほんご', 'Japanese (language)', 'noun', 'home-things', 1, '日本語で話しましょう。', 'Let’s talk in Japanese.'),
  w('eigo', '英語', 'えいご', 'English (language)', 'noun', 'home-things', 1, '英語を教えています。', 'I teach English.'),
  w('shitsumon', '質問', 'しつもん', 'question', 'noun, する', 'home-things', 1, '質問してもいいですか。', 'Can I ask a question?'),
  w('sanpo', '散歩', 'さんぽ', 'walk, stroll', 'noun, する', 'home-things', 1, '毎朝、犬と散歩します。', 'I walk the dog every morning.'),
  w('purezento', 'プレゼント', 'プレゼント', 'present, gift', 'noun', 'home-things', 2, '誕生日にプレゼントをもらいました。', 'I got a present for my birthday.'),

  // ── body & health ──
  w('atama', '頭', 'あたま', 'head', 'noun', 'body', 1, '頭が痛いです。', 'I have a headache.'),
  w('kao', '顔', 'かお', 'face', 'noun', 'body', 2, '朝、顔を洗います。', 'I wash my face in the morning.'),
  w('me', '目', 'め', 'eye', 'noun', 'body', 1, '姉は目がきれいです。', 'My sister has beautiful eyes.'),
  w('mimi', '耳', 'みみ', 'ear', 'noun', 'body', 2, '祖父は耳があまりよくないです。', 'My grandad’s hearing isn’t very good.'),
  w('kuchi', '口', 'くち', 'mouth', 'noun', 'body', 2, '口を大きく開けてください。', 'Please open your mouth wide.'),
  w('hana-nose', '鼻', 'はな', 'nose', 'noun', 'body', 2, '風邪で鼻水が出ます。', 'I’ve got a runny nose from a cold.'),
  w('ha', '歯', 'は', 'tooth', 'noun', 'body', 2, '寝る前に歯をみがきます。', 'I brush my teeth before bed.'),
  w('te', '手', 'て', 'hand', 'noun', 'body', 1, '食べる前に手を洗ってください。', 'Wash your hands before you eat.'),
  w('ashi', '足', 'あし', 'foot, leg', 'noun', 'body', 1, 'たくさん歩いて、足が痛いです。', 'I walked a lot, and my feet hurt.'),
  w('karada', '体', 'からだ', 'body', 'noun', 'body', 1, '体に気をつけてください。', 'Take care of yourself.'),
  w('byouki', '病気', 'びょうき', 'illness, sick', 'noun', 'body', 1, '母は病気で入院しています。', 'My mother is in hospital with an illness.'),
  w('kaze-cold', '風邪', 'かぜ', 'a cold', 'noun', 'body', 1, '風邪をひきました。', 'I’ve caught a cold.'),
  w('genki', '元気', 'げんき', 'well, energetic, healthy', 'な-adjective', 'body', 1, '祖母はとても元気です。', 'My grandma is really full of energy.'),
  w('itai', '痛い', 'いたい', 'painful, it hurts', 'い-adjective', 'body', 1, 'お腹が痛いです。', 'My stomach hurts.'),

  // ── sky & weather, nature ──
  w('tenki', '天気', 'てんき', 'weather', 'noun', 'sky-and-weather', 1, '明日の天気はどうですか。', 'What’s the weather like tomorrow?'),
  w('ame', '雨', 'あめ', 'rain', 'noun', 'sky-and-weather', 1, '雨が降っています。', 'It’s raining.'),
  w('kaze-wind', '風', 'かぜ', 'wind', 'noun', 'sky-and-weather', 2, '今日は風が強いです。', 'It’s windy today.'),
  w('hare', '晴れ', 'はれ', 'sunny, fine weather', 'noun', 'sky-and-weather', 2, '明日は晴れです。', 'It’ll be sunny tomorrow.'),
  w('atsui', '暑い', 'あつい', 'hot (weather)', 'い-adjective', 'sky-and-weather', 1, '今日はとても暑いですね。', 'It’s really hot today, isn’t it?'),
  w('samui', '寒い', 'さむい', 'cold (weather)', 'い-adjective', 'sky-and-weather', 1, '朝は寒いです。', 'It’s cold in the mornings.'),
  w('atatakai', '暖かい', 'あたたかい', 'warm (weather)', 'い-adjective', 'sky-and-weather', 2, '今日は暖かいですね。', 'It’s warm today, isn’t it?'),
  w('suzushii', '涼しい', 'すずしい', 'cool, refreshing', 'い-adjective', 'sky-and-weather', 2, '秋は涼しくて気持ちいいです。', 'Autumn is cool and pleasant.'),
  w('furu', '降る', 'ふる', 'to fall (rain, snow)', 'verb', 'sky-and-weather', 1, '午後から雨が降ります。', 'It’s going to rain from the afternoon.'),
  w('sora', '空', 'そら', 'sky', 'noun', 'sky-and-weather', 2, '今日は空がきれいですね。', 'The sky’s beautiful today.'),
  w('yama', '山', 'やま', 'mountain', 'noun', 'sky-and-weather', 1, '夏は山に登ります。', 'I climb mountains in summer.'),
  w('kawa', '川', 'かわ', 'river', 'noun', 'sky-and-weather', 2, '家の近くに川があります。', 'There’s a river near my house.'),
  w('umi', '海', 'うみ', 'sea, the beach', 'noun', 'sky-and-weather', 1, '夏休みに海へ行きました。', 'I went to the beach in the summer holidays.'),
  w('hana-flower', '花', 'はな', 'flower', 'noun', 'sky-and-weather', 1, '公園に花がたくさんあります。', 'There are lots of flowers in the park.'),
  w('ki', '木', 'き', 'tree; wood', 'noun', 'sky-and-weather', 2, '庭に大きい木があります。', 'There’s a big tree in the garden.'),
  w('inu', '犬', 'いぬ', 'dog', 'noun', 'sky-and-weather', 1, '犬を飼っています。', 'I have a dog.'),
  w('neko', '猫', 'ねこ', 'cat', 'noun', 'sky-and-weather', 1, 'うちの猫はよく寝ます。', 'Our cat sleeps a lot.'),
  w('tori', '鳥', 'とり', 'bird', 'noun', 'sky-and-weather', 2, '朝、鳥の声が聞こえます。', 'You can hear birds in the morning.'),

  // ── everyday verbs ──
  w('suru', 'する', 'する', 'to do', 'verb (irregular)', 'basic-verbs', 1, '週末は何をする？', 'What are you doing at the weekend?', { stem: 'す' }),
  w('miru', '見る', 'みる', 'to see, watch, look', 'verb', 'basic-verbs', 1, '夜はよくドラマを見ます。', 'I often watch dramas in the evening.'),
  w('kiku', '聞く', 'きく', 'to listen; to ask', 'verb', 'basic-verbs', 1, '先生に聞いてください。', 'Ask the teacher.'),
  w('hanasu', '話す', 'はなす', 'to speak, talk', 'verb', 'basic-verbs', 1, '母と毎週電話で話します。', 'I talk to my mum on the phone every week.'),
  w('yomu', '読む', 'よむ', 'to read', 'verb', 'basic-verbs', 1, '電車で本を読みます。', 'I read on the train.'),
  w('kaku', '書く', 'かく', 'to write', 'verb', 'basic-verbs', 1, '毎日日記を書いています。', 'I keep a diary every day.'),
  w('kau', '買う', 'かう', 'to buy', 'verb', 'basic-verbs', 1, 'コンビニで水を買いました。', 'I bought water at the konbini.'),
  w('au', '会う', 'あう', 'to meet, see (someone)', 'verb', 'basic-verbs', 1, '駅で友だちに会います。', 'I’m meeting a friend at the station.'),
  w('matsu', '待つ', 'まつ', 'to wait', 'verb', 'basic-verbs', 1, 'ここで待っていてください。', 'Please wait here.'),
  w('motsu', '持つ', 'もつ', 'to hold, carry; have', 'verb', 'basic-verbs', 1, 'かばんを持ちましょうか。', 'Shall I carry your bag?'),
  w('tsukau', '使う', 'つかう', 'to use', 'verb', 'basic-verbs', 1, 'このペン、使ってもいい？', 'Can I use this pen?'),
  w('okiru', '起きる', 'おきる', 'to get up, wake up', 'verb', 'basic-verbs', 1, '毎朝六時に起きます。', 'I get up at six every morning.'),
  w('neru', '寝る', 'ねる', 'to sleep, go to bed', 'verb', 'basic-verbs', 1, '昨日は早く寝ました。', 'I went to bed early yesterday.'),
  w('yasumu', '休む', 'やすむ', 'to rest; take a day off', 'verb', 'basic-verbs', 1, '明日は会社を休みます。', 'I’m taking tomorrow off work.'),
  w('hataraku', '働く', 'はたらく', 'to work', 'verb', 'basic-verbs', 1, '姉はカフェで働いています。', 'My sister works at a café.'),
  w('asobu', '遊ぶ', 'あそぶ', 'to play; hang out', 'verb', 'basic-verbs', 1, '週末、友だちと遊びました。', 'I hung out with friends at the weekend.'),
  w('oyogu', '泳ぐ', 'およぐ', 'to swim', 'verb', 'basic-verbs', 2, '海で泳ぎました。', 'I swam in the sea.'),
  w('hashiru', '走る', 'はしる', 'to run', 'verb', 'basic-verbs', 2, '毎朝公園を走っています。', 'I run in the park every morning.'),
  w('tatsu', '立つ', 'たつ', 'to stand', 'verb', 'basic-verbs', 2, '電車ではいつも立っています。', 'I always stand on the train.'),
  w('suwaru', '座る', 'すわる', 'to sit', 'verb', 'basic-verbs', 1, 'どうぞ座ってください。', 'Please have a seat.'),
  w('akeru', '開ける', 'あける', 'to open', 'verb', 'basic-verbs', 1, '窓を開けてもいいですか。', 'May I open the window?'),
  w('shimeru', '閉める', 'しめる', 'to close, shut', 'verb', 'basic-verbs', 1, 'ドアを閉めてください。', 'Please shut the door.'),
  w('ireru', '入れる', 'いれる', 'to put in', 'verb', 'basic-verbs', 2, 'コーヒーに砂糖を入れますか。', 'Do you take sugar in your coffee?'),
  w('dasu', '出す', 'だす', 'to take out; hand in; send', 'verb', 'basic-verbs', 2, '明日までにレポートを出してください。', 'Please hand in the report by tomorrow.'),
  w('oshieru', '教える', 'おしえる', 'to teach; tell', 'verb', 'basic-verbs', 1, '駅までの道を教えてください。', 'Could you tell me the way to the station?'),
  w('narau', '習う', 'ならう', 'to learn (from someone), take lessons', 'verb', 'basic-verbs', 2, '子どものころ、ピアノを習っていました。', 'I took piano lessons as a kid.'),
  w('oboeru', '覚える', 'おぼえる', 'to remember; memorise', 'verb', 'basic-verbs', 2, '毎日漢字を五つ覚えます。', 'I learn five kanji a day.'),
  w('wasureru', '忘れる', 'わすれる', 'to forget; leave behind', 'verb', 'basic-verbs', 1, '宿題を忘れました。', 'I forgot my homework.'),
  w('wakaru', 'わかる', 'わかる', 'to understand, know', 'verb', 'basic-verbs', 1, 'すみません、よくわかりません。', 'Sorry, I don’t really understand.'),
  w('shiru', '知る', 'しる', 'to know (used as “shitte imasu” = I know)', 'verb', 'basic-verbs', 1, 'あの人を知っていますか。', 'Do you know that person?'),
  w('sumu', '住む', 'すむ', 'to live (somewhere)', 'verb', 'basic-verbs', 1, '大阪に住んでいます。', 'I live in Osaka.'),
  w('hajimaru', '始まる', 'はじまる', 'to begin, start', 'verb', 'basic-verbs', 1, '授業は九時に始まります。', 'Class starts at nine.'),
  w('owaru', '終わる', 'おわる', 'to end, finish', 'verb', 'basic-verbs', 1, '仕事は六時に終わります。', 'Work finishes at six.'),
  w('arau', '洗う', 'あらう', 'to wash', 'verb', 'basic-verbs', 1, '手を洗ってから食べましょう。', 'Let’s wash our hands before we eat.'),
  w('abiru', '浴びる', 'あびる', 'to take (a shower)', 'verb', 'basic-verbs', 2, '朝、シャワーを浴びます。', 'I shower in the morning.'),
  w('kiru-wear', '着る', 'きる', 'to wear, put on (clothes above the waist)', 'verb', 'basic-verbs', 2, '寒いから、コートを着てください。', 'It’s cold, so put your coat on.'),
  w('nugu', '脱ぐ', 'ぬぐ', 'to take off (clothes, shoes)', 'verb', 'basic-verbs', 2, '玄関で靴を脱ぎます。', 'You take your shoes off at the entrance.'),
  w('toru', '撮る', 'とる', 'to take (a photo)', 'verb', 'basic-verbs', 1, '写真を撮りましょう！', 'Let’s take a photo!'),
  w('kasu', '貸す', 'かす', 'to lend', 'verb', 'basic-verbs', 2, 'ペンを貸してくれる？', 'Could you lend me a pen?'),
  w('kariru', '借りる', 'かりる', 'to borrow', 'verb', 'basic-verbs', 2, '友だちに傘を借りました。', 'I borrowed an umbrella from a friend.'),
  w('yobu', '呼ぶ', 'よぶ', 'to call (someone over), invite', 'verb', 'basic-verbs', 2, '友だちを家に呼びました。', 'I invited friends over.'),
  w('iu', '言う', 'いう', 'to say', 'verb', 'basic-verbs', 1, 'もう一度言ってください。', 'Please say it one more time.'),
  w('omou', '思う', 'おもう', 'to think', 'verb', 'basic-verbs', 1, '明日は雨だと思います。', 'I think it’ll rain tomorrow.'),
  w('utau', '歌う', 'うたう', 'to sing', 'verb', 'basic-verbs', 2, 'カラオケで歌いました。', 'I sang at karaoke.'),
  w('oku', '置く', 'おく', 'to put, place', 'verb', 'basic-verbs', 2, '荷物はここに置いてください。', 'Please leave your bags here.'),
  w('aru', 'ある', 'ある', 'to be, exist (things); have', 'verb', 'basic-verbs', 1, '明日、時間ある？', 'Have you got time tomorrow?', { stem: 'あ' }),
  w('iru', 'いる', 'いる', 'to be, exist (people, animals)', 'verb', 'basic-verbs', 1, '今、家にいます。', 'I’m at home now.', { stem: 'い' }),
  w('kesu', '消す', 'けす', 'to turn off; erase', 'verb', 'basic-verbs', 2, '電気を消してください。', 'Please turn off the light.'),
  w('tsukeru', 'つける', 'つける', 'to turn on (light, TV)', 'verb', 'basic-verbs', 2, 'テレビをつけてもいい？', 'Can I put the TV on?'),
  w('noboru', '登る', 'のぼる', 'to climb', 'verb', 'basic-verbs', 3, '去年、富士山に登りました。', 'I climbed Mt Fuji last year.'),
  w('kotaeru', '答える', 'こたえる', 'to answer', 'verb', 'basic-verbs', 2, '質問に答えてください。', 'Please answer the question.'),
  w('naru', 'なる', 'なる', 'to become', 'verb', 'basic-verbs', 1, '来月、二十歳になります。', 'I turn twenty next month.'),
  w('kakaru', 'かかる', 'かかる', 'to take (time), cost (money)', 'verb', 'basic-verbs', 1, '駅まで歩いて十五分かかります。', 'It takes fifteen minutes to walk to the station.'),

  // ── describing words ──
  w('ookii', '大きい', 'おおきい', 'big', 'い-adjective', 'basic-adjectives', 1, '東京は大きい町です。', 'Tokyo is a big city.'),
  w('chiisai', '小さい', 'ちいさい', 'small', 'い-adjective', 'basic-adjectives', 1, '私の部屋は小さいです。', 'My room is small.'),
  w('atarashii', '新しい', 'あたらしい', 'new', 'い-adjective', 'basic-adjectives', 1, '新しいスマホを買いました。', 'I bought a new phone.'),
  w('furui', '古い', 'ふるい', 'old (things, not people)', 'い-adjective', 'basic-adjectives', 1, 'この家はとても古いです。', 'This house is very old.'),
  w('takai', '高い', 'たかい', 'expensive; tall, high', 'い-adjective', 'basic-adjectives', 1, '東京のホテルは高いです。', 'Hotels in Tokyo are expensive.'),
  w('yasui', '安い', 'やすい', 'cheap', 'い-adjective', 'basic-adjectives', 1, 'この店は安いですよ。', 'This shop is cheap, you know.'),
  w('hikui', '低い', 'ひくい', 'low; short (height)', 'い-adjective', 'basic-adjectives', 3, '弟は背が低いです。', 'My little brother is short.'),
  w('nagai', '長い', 'ながい', 'long', 'い-adjective', 'basic-adjectives', 1, '姉は髪が長いです。', 'My sister has long hair.'),
  w('mijikai', '短い', 'みじかい', 'short (length)', 'い-adjective', 'basic-adjectives', 2, '夏休みは短かったです。', 'The summer holidays were short.'),
  w('ooi', '多い', 'おおい', 'many, a lot', 'い-adjective', 'basic-adjectives', 1, '週末は人が多いです。', 'It’s crowded at weekends.'),
  w('sukunai', '少ない', 'すくない', 'few, not many', 'い-adjective', 'basic-adjectives', 2, 'この町は店が少ないです。', 'There aren’t many shops in this town.'),
  w('hiroi', '広い', 'ひろい', 'spacious, wide', 'い-adjective', 'basic-adjectives', 2, '新しい部屋は広いです。', 'My new room is spacious.'),
  w('semai', '狭い', 'せまい', 'cramped, narrow', 'い-adjective', 'basic-adjectives', 2, '東京のアパートは狭いです。', 'Flats in Tokyo are small.'),
  w('omoi', '重い', 'おもい', 'heavy', 'い-adjective', 'basic-adjectives', 2, 'このかばん、重いね。', 'This bag’s heavy, huh.'),
  w('karui', '軽い', 'かるい', 'light (weight)', 'い-adjective', 'basic-adjectives', 2, 'このパソコンは軽いです。', 'This laptop is light.'),
  w('hayai', '早い', 'はやい', 'early', 'い-adjective', 'basic-adjectives', 1, '明日は朝が早いです。', 'I have an early start tomorrow.'),
  w('hayai-fast', '速い', 'はやい', 'fast', 'い-adjective', 'basic-adjectives', 2, '新幹線はとても速いです。', 'The bullet train is really fast.'),
  w('osoi', '遅い', 'おそい', 'late; slow', 'い-adjective', 'basic-adjectives', 1, 'もう遅いから、帰ります。', 'It’s late, so I’m going home.'),
  w('akarui', '明るい', 'あかるい', 'bright; cheerful', 'い-adjective', 'basic-adjectives', 2, 'この部屋は明るいですね。', 'This room is nice and bright.'),
  w('kurai', '暗い', 'くらい', 'dark', 'い-adjective', 'basic-adjectives', 2, '外はもう暗いです。', 'It’s already dark outside.'),
  w('tanoshii', '楽しい', 'たのしい', 'fun, enjoyable', 'い-adjective', 'basic-adjectives', 1, '昨日のパーティーは楽しかったです。', 'Yesterday’s party was fun.'),
  w('omoshiroi', 'おもしろい', 'おもしろい', 'interesting; funny', 'い-adjective', 'basic-adjectives', 1, 'この漫画、おもしろいよ。', 'This manga’s really good.'),
  w('tsumaranai', 'つまらない', 'つまらない', 'boring', 'い-adjective', 'basic-adjectives', 2, 'その映画はちょっとつまらなかったです。', 'That film was a bit boring.'),
  w('muzukashii', '難しい', 'むずかしい', 'difficult', 'い-adjective', 'basic-adjectives', 1, '漢字は難しいです。', 'Kanji are difficult.'),
  w('yasashii-easy', 'やさしい', 'やさしい', 'easy; (also written with kanji) kind', 'い-adjective', 'basic-adjectives', 1, 'このテストはやさしかったです。', 'This test was easy.'),
  w('isogashii', '忙しい', 'いそがしい', 'busy', 'い-adjective', 'basic-adjectives', 1, '今週はとても忙しいです。', 'I’m really busy this week.'),
  w('tsumetai', '冷たい', 'つめたい', 'cold (to the touch)', 'い-adjective', 'basic-adjectives', 2, '冷たい水をください。', 'Could I have some cold water?'),
  w('atsui-hot', '熱い', 'あつい', 'hot (to the touch)', 'い-adjective', 'basic-adjectives', 2, 'このお茶は熱いから、気をつけて。', 'This tea is hot, so be careful.'),
  w('wakai', '若い', 'わかい', 'young', 'い-adjective', 'basic-adjectives', 2, '田中さんのお母さんは若いですね。', 'Tanaka’s mother looks young.'),
  w('ii', 'いい', 'いい', 'good, nice (past: “yokatta”)', 'い-adjective', 'basic-adjectives', 1, '今日はいい天気ですね。', 'Lovely weather today, isn’t it?', { stem: 'い' }),
  w('warui', '悪い', 'わるい', 'bad', 'い-adjective', 'basic-adjectives', 2, '今日は天気が悪いです。', 'The weather’s bad today.'),
  w('kawaii', 'かわいい', 'かわいい', 'cute', 'い-adjective', 'basic-adjectives', 1, 'この猫、かわいい！', 'This cat is so cute!'),
  w('shiroi', '白い', 'しろい', 'white', 'い-adjective', 'basic-adjectives', 2, '白いシャツを買いました。', 'I bought a white shirt.'),
  w('kuroi', '黒い', 'くろい', 'black', 'い-adjective', 'basic-adjectives', 2, '黒いかばんは私のです。', 'The black bag is mine.'),
  w('akai', '赤い', 'あかい', 'red', 'い-adjective', 'basic-adjectives', 2, '赤い傘を持っています。', 'I have a red umbrella.'),
  w('aoi', '青い', 'あおい', 'blue', 'い-adjective', 'basic-adjectives', 2, '今日は空が青いですね。', 'The sky’s so blue today.'),
  w('shizuka', '静か', 'しずか', 'quiet', 'な-adjective', 'basic-adjectives', 1, '図書館では静かにしてください。', 'Please be quiet in the library.'),
  w('nigiyaka', 'にぎやか', 'にぎやか', 'lively, busy (place)', 'な-adjective', 'basic-adjectives', 2, '駅の前はいつもにぎやかです。', 'The area in front of the station is always lively.'),
  w('kirei', 'きれい', 'きれい', 'pretty; clean', 'な-adjective', 'basic-adjectives', 1, 'この部屋はきれいですね。', 'This room is nice and clean.'),
  w('yuumei', '有名', 'ゆうめい', 'famous', 'な-adjective', 'basic-adjectives', 1, 'ここは有名なお寺です。', 'This is a famous temple.'),
  w('benri', '便利', 'べんり', 'convenient, handy', 'な-adjective', 'basic-adjectives', 1, 'コンビニは便利です。', 'Konbini are handy.'),
  w('shinsetsu', '親切', 'しんせつ', 'kind, helpful', 'な-adjective', 'basic-adjectives', 2, '駅の人はとても親切でした。', 'The station staff were really helpful.'),
  w('suki', '好き', 'すき', 'like', 'な-adjective', 'basic-adjectives', 1, '私は猫が好きです。', 'I like cats.'),
  w('kirai', '嫌い', 'きらい', 'dislike, hate', 'な-adjective', 'basic-adjectives', 2, '子どものころ、野菜が嫌いでした。', 'I hated vegetables as a kid.'),
  w('jouzu', '上手', 'じょうず', 'good at (others)', 'な-adjective', 'basic-adjectives', 1, '日本語が上手ですね。', 'Your Japanese is good!'),
  w('heta', '下手', 'へた', 'bad at', 'な-adjective', 'basic-adjectives', 2, '私は歌が下手です。', 'I’m a bad singer.'),
  w('daisuki', '大好き', 'だいすき', 'love, really like', 'な-adjective', 'basic-adjectives', 1, 'ラーメンが大好きです。', 'I love ramen.'),
  w('taisetsu', '大切', 'たいせつ', 'important, precious', 'な-adjective', 'basic-adjectives', 2, 'これは大切な写真です。', 'This is a precious photo.'),
  w('iroiro', 'いろいろ', 'いろいろ', 'various, all sorts of', 'な-adjective', 'basic-adjectives', 2, '東京でいろいろな所に行きました。', 'I went to all sorts of places in Tokyo.'),

  // ── question words ──
  w('nani', '何', 'なに', 'what (read “nan” before d / t / n sounds)', 'question word', 'question-words', 1, '何を食べたい？', 'What do you want to eat?'),
  w('dore', 'どれ', 'どれ', 'which one (of three or more)', 'question word', 'question-words', 1, 'どれがいいですか。', 'Which one do you like?'),
  w('dono', 'どの', 'どの', 'which (+ noun)', 'question word', 'question-words', 2, 'どの電車に乗りますか。', 'Which train do I take?'),
  w('donna', 'どんな', 'どんな', 'what kind of', 'question word', 'question-words', 1, 'どんな映画が好きですか。', 'What kind of films do you like?'),
  w('dou', 'どう', 'どう', 'how; how about', 'question word', 'question-words', 1, '日本の生活はどうですか。', 'How’s life in Japan?'),
  w('doushite', 'どうして', 'どうして', 'why', 'question word', 'question-words', 1, 'どうして日本語を勉強していますか。', 'Why are you studying Japanese?'),
  w('dochira', 'どちら', 'どちら', 'which (of two); where (polite)', 'question word', 'question-words', 2, 'コーヒーと紅茶、どちらがいいですか。', 'Coffee or tea — which would you like?'),
  w('kore', 'これ', 'これ', 'this (one)', 'pronoun', 'question-words', 1, 'これ、いくらですか。', 'How much is this?'),
  w('sore', 'それ', 'それ', 'that (one, near you)', 'pronoun', 'question-words', 1, 'それは何ですか。', 'What’s that?'),
  w('are', 'あれ', 'あれ', 'that (one, over there)', 'pronoun', 'question-words', 1, 'あれは東京タワーですか。', 'Is that Tokyo Tower over there?'),
  w('kono', 'この', 'この', 'this (+ noun)', 'pronoun', 'question-words', 1, 'この本はおもしろいです。', 'This book is interesting.'),

  // ── little words that join and colour sentences ──
  w('soshite', 'そして', 'そして', 'and (then)', 'conjunction', 'little-words', 2, '駅まで歩きました。そして、電車に乗りました。', 'I walked to the station. Then I got on the train.'),
  w('demo', 'でも', 'でも', 'but', 'conjunction', 'little-words', 1, '日本語は難しいです。でも、楽しいです。', 'Japanese is hard. But it’s fun.'),
  w('sorekara', 'それから', 'それから', 'after that, and then', 'conjunction', 'little-words', 1, '宿題をしました。それから、テレビを見ました。', 'I did my homework. After that, I watched TV.'),
  w('dakara', 'だから', 'だから', 'so, that’s why', 'conjunction', 'little-words', 2, '雨です。だから、今日は家にいます。', 'It’s raining. So I’m staying in today.'),
  w('totemo', 'とても', 'とても', 'very', 'adverb', 'little-words', 1, 'このケーキはとてもおいしいです。', 'This cake is very good.'),
  w('amari', 'あまり', 'あまり', '(not) very much (with a negative)', 'adverb', 'little-words', 1, '肉はあまり食べません。', 'I don’t eat meat much.'),
  w('zenzen', '全然', 'ぜんぜん', '(not) at all (with a negative)', 'adverb', 'little-words', 1, '昨日は全然寝ませんでした。', 'I didn’t sleep at all last night.'),
  w('hontouni', '本当に', 'ほんとうに', 'really, truly', 'adverb', 'little-words', 1, '本当にありがとうございました。', 'Thank you so much.'),
  w('motto', 'もっと', 'もっと', 'more', 'adverb', 'little-words', 1, 'もっとゆっくり話してください。', 'Please speak more slowly.'),
  w('yukkuri', 'ゆっくり', 'ゆっくり', 'slowly; taking it easy', 'adverb', 'little-words', 1, '週末は家でゆっくりしました。', 'I took it easy at home at the weekend.'),
  w('tabun', 'たぶん', 'たぶん', 'probably, maybe', 'adverb', 'little-words', 2, 'たぶん明日は雨です。', 'It’ll probably rain tomorrow.'),
  w('daijoubu', '大丈夫', 'だいじょうぶ', 'OK, all right; no thanks', 'な-adjective', 'little-words', 1, '「大丈夫ですか。」「はい、大丈夫です。」', '“Are you OK?” “Yes, I’m fine.”'),
  w('hitoride', '一人で', 'ひとりで', 'by oneself, alone', 'adverb', 'little-words', 2, '一人で旅行しました。', 'I travelled on my own.'),
  w('minnade', 'みんなで', 'みんなで', 'all together', 'adverb', 'little-words', 2, 'みんなで晩ご飯を食べました。', 'We all had dinner together.'),
  w('sorosoro', 'そろそろ', 'そろそろ', 'it’s about time (to…)', 'adverb', 'little-words', 2, 'そろそろ帰りましょうか。', 'Shall we start heading home?'),
];

// ═════════════════════════════════════ N5 scaffolded diary ═════════════════════════════════════
// Shown under the record button on Today when settings.level === 'N5'. Frames are what a beginner can really say
// in a diary (polite です/ます — the diary is spoken to the app, a neutral listener). `blank` marks the slot.
// `themes` pick extra frames + words when the day's prompt matches (regex sources tested against prompt.ja + prompt.en).
export const N5_SCAFFOLD = {
  frames: [
    { ja: '今日は＿＿に行きました。', en: 'Today I went to ___.' },
    { ja: '＿＿を食べました。おいしかったです。', en: 'I ate ___. It was good.' },
    { ja: '＿＿と＿＿をしました。', en: 'I did ___ with ___.' },
    { ja: '今日は＿＿でした。', en: 'Today was ___ (busy / fun / tiring…).' },
    { ja: '＿＿が好きです。', en: 'I like ___.' },
    { ja: '明日は＿＿たいです。', en: 'Tomorrow I want to ___.' },
  ],
  linkers: [
    { ja: 'まず', en: 'first' }, { ja: 'それから', en: 'after that' }, { ja: 'でも', en: 'but' },
    { ja: 'だから', en: 'so' }, { ja: 'とても', en: 'very' }, { ja: 'ちょっと', en: 'a little' },
  ],
  words: [
    { ja: '学校', reading: 'がっこう', en: 'school' }, { ja: '会社', reading: 'かいしゃ', en: 'work' },
    { ja: '家', reading: 'いえ', en: 'home' }, { ja: '友だち', reading: 'ともだち', en: 'friend' },
    { ja: '楽しい', reading: 'たのしい', en: 'fun' }, { ja: '忙しい', reading: 'いそがしい', en: 'busy' },
    { ja: '疲れました', reading: 'つかれました', en: 'I got tired' }, { ja: '勉強しました', reading: 'べんきょうしました', en: 'studied' },
    { ja: '寝ました', reading: 'ねました', en: 'slept' }, { ja: '見ました', reading: 'みました', en: 'watched' },
  ],
  themes: [
    { id: 'food', match: '(食|料理|ご飯|ごはん|飲|food|eat|cook|drink|meal)', frames: [
      { ja: '朝ご飯は＿＿でした。', en: 'Breakfast was ___.' }, { ja: '一番好きな食べ物は＿＿です。', en: 'My favourite food is ___.' }],
      words: [{ ja: 'ご飯', reading: 'ごはん', en: 'rice / meal' }, { ja: 'パン', reading: 'パン', en: 'bread' }, { ja: '肉', reading: 'にく', en: 'meat' },
        { ja: '魚', reading: 'さかな', en: 'fish' }, { ja: '野菜', reading: 'やさい', en: 'vegetables' }, { ja: 'おいしい', reading: 'おいしい', en: 'tasty' }] },
    { id: 'weekend', match: '(週末|休み|土曜|日曜|weekend|day off|holiday)', frames: [
      { ja: '週末は＿＿で＿＿をしました。', en: 'At the weekend I did ___ at ___.' }, { ja: '日曜日は家でゆっくりしました。', en: 'On Sunday I relaxed at home.' }],
      words: [{ ja: '買い物', reading: 'かいもの', en: 'shopping' }, { ja: '映画', reading: 'えいが', en: 'film' }, { ja: '公園', reading: 'こうえん', en: 'park' },
        { ja: '掃除', reading: 'そうじ', en: 'cleaning' }, { ja: 'ゆっくり', reading: 'ゆっくり', en: 'taking it easy' }] },
    { id: 'people', match: '(友|家族|母|父|兄|姉|弟|妹|friend|family|mother|father|brother|sister)', frames: [
      { ja: '＿＿は＿＿です。', en: '___ is ___ (my mum is a teacher…).' }, { ja: '＿＿と話しました。', en: 'I talked with ___.' }],
      words: [{ ja: '母', reading: 'はは', en: 'my mum' }, { ja: '父', reading: 'ちち', en: 'my dad' }, { ja: '兄', reading: 'あに', en: 'my older brother' },
        { ja: '姉', reading: 'あね', en: 'my older sister' }, { ja: 'やさしい', reading: 'やさしい', en: 'kind' }] },
    { id: 'weather', match: '(天気|雨|雪|暑|寒|weather|rain|snow|hot|cold|season)', frames: [
      { ja: '今日は＿＿です。', en: 'Today it’s ___ (hot / cold / rainy).' }, { ja: '＿＿が降りました。', en: 'It ___ed (rain / snow).' }],
      words: [{ ja: '暑い', reading: 'あつい', en: 'hot' }, { ja: '寒い', reading: 'さむい', en: 'cold' }, { ja: '雨', reading: 'あめ', en: 'rain' },
        { ja: '晴れ', reading: 'はれ', en: 'sunny' }, { ja: '雪', reading: 'ゆき', en: 'snow' }] },
    { id: 'study', match: '(勉強|学校|授業|仕事|会社|study|school|class|work|job)', frames: [
      { ja: '今日は＿＿時間勉強しました。', en: 'Today I studied for ___ hours.' }, { ja: '＿＿は難しいですが、おもしろいです。', en: '___ is hard, but interesting.' }],
      words: [{ ja: '日本語', reading: 'にほんご', en: 'Japanese' }, { ja: '宿題', reading: 'しゅくだい', en: 'homework' }, { ja: '漢字', reading: 'かんじ', en: 'kanji' },
        { ja: '難しい', reading: 'むずかしい', en: 'hard' }, { ja: '仕事', reading: 'しごと', en: 'work' }] },
  ],
};

/** Pure: the scaffold for today's prompt — base frames + the first matching theme (if any). */
export function scaffoldFor(prompt) {
  const text = `${prompt?.ja || ''} ${prompt?.en || ''}`;
  const theme = N5_SCAFFOLD.themes.find((t) => new RegExp(t.match, 'i').test(text)) || null;
  const frames = (theme ? theme.frames : []).concat(N5_SCAFFOLD.frames).slice(0, 6);
  const words = (theme ? theme.words : []).concat(N5_SCAFFOLD.words).slice(0, 12);
  return { theme: theme?.id || null, frames, words, linkers: N5_SCAFFOLD.linkers.slice() };
}
