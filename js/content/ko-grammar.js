// js/content/ko-grammar.js — Korean beginner grammar for 授業 Lessons (TOPIK I, right after Hangul).
// Same shape as ja-grammar.js points (CONTRACT.md "v4"); for Korean the `ja` fields hold Korean, `explanation.jaEasy`
// is omitted (the learner is a beginner: explanations stay in English) and `taeKim` is null. `level` is 'TOPIK1'.
// Order = a common beginner path (be → particles → 해요체 present/past/future → negation → wants/requests →
// connectors → can/must → numbers). All explanations, examples and checks are our own; the default style is 해요체
// (polite-informal, what you say to people you don't know well); 반말 is pointed out where it matters.
// Extra fields (ignored by the app, used by tests/korean.test.mjs): check.contrast, mistake.sample.

const P = (o) => ({ lang: 'ko', level: 'TOPIK1', taeKim: null, ...o, id: `ko.g.${o.id}` });

export const KO_GRAMMAR = [
  P({
    id: 'ieyo', order: 100, title: '이에요 / 예요',
    meaning: 'is / am / are — linking a noun (polite, everyday)',
    formation: {
      rule: 'noun ending in a consonant + 이에요 · noun ending in a vowel + 예요 · same form with rising tone = question',
      examples: [{ from: '학생', to: '학생이에요' }, { from: '친구', to: '친구예요' }, { from: '선생님', to: '선생님이에요' }, { from: '뭐', to: '뭐예요?' }],
    },
    explanation: {
      en: '이에요 / 예요 links a noun to “is / am / are” in friendly polite speech. Pick by the noun’s last sound: after a final consonant (받침) use 이에요, after a vowel use 예요 — 학생이에요, 의사예요. Say it with a rising tone and it’s a question: 학생이에요? Announcements and service staff use the formal 입니다 instead. 예요 is pronounced close to “eyo”.',
    },
    contrasts: [
      { pattern: '입니다', meaning: 'is — formal', note: 'Same meaning; for presentations, announcements and staff. 이에요 is the everyday choice.' },
      { pattern: '이야 / 야', meaning: 'is — 반말', note: 'With close friends: 학생이야, 친구야.' },
    ],
    examples: [
      { ja: '저는 학생이에요.', en: 'I’m a student.' },
      { ja: '이거 뭐예요?', en: 'What’s this?' },
      { ja: '오늘 제 생일이에요.', en: 'It’s my birthday today.' },
      { ja: '제 친구는 의사예요.', en: 'My friend is a doctor.' },
    ],
    checks: [
      { type: 'mcq', prompt: '저는 대학생＿＿.', promptEn: 'I’m a university student.', options: ['이에요', '예요', '이요'], answer: 0, why: '생 ends in a consonant (ㅇ), so it takes 이에요.' },
      { type: 'fill', prompt: '이거 뭐＿＿?', promptEn: 'What’s this?', accept: ['예요'], why: '뭐 ends in a vowel → 예요.' },
      { type: 'mcq', prompt: '제 친구는 가수＿＿.', promptEn: 'My friend is a singer.', options: ['이에요', '예요', '있어요'], answer: 1, why: '가수 ends in a vowel → 예요.' },
      { type: 'fill', prompt: '여기가 화장실＿＿?', promptEn: 'Is this the restroom?', accept: ['이에요'], why: '실 ends in ㄹ → 이에요, with a rising tone for the question.' },
      { type: 'mcq', prompt: '지금 돈이 ＿＿.', promptEn: 'I have money right now.', options: ['있어요', '이에요', '예요'], answer: 0, contrast: true, why: 'Having something is 있어요; 이에요/예요 only says what something IS.' },
      { type: 'transform', prompt: '저 / 학생', instruction: 'Say “I’m a student.” with 저는 and the polite “is”.', accept: ['저는 학생이에요.', '전 학생이에요.'], why: '학생 ends in a consonant → 학생이에요.' },
    ],
    pretest: { en: 'I’m a student.', accept: ['저는 학생이에요.', '학생이에요.', '전 학생이에요.', '저는 학생입니다.'] },
    sayPrompts: [
      { ja: '자기소개해 주세요.', en: 'Introduce yourself: say where you’re from and that you’re a student (or what you do).' },
      { ja: '이거 뭐예요?', en: 'Point at three things around you and say what each one is (이거 ___이에요/예요).' },
    ],
    detect: {
      uses: ['(이에요|예요|입니다)'],
      mistakes: [
        { re: '이예요', note: 'It’s spelled 이에요 (after a consonant) or 예요 (after a vowel) — never 이예요.', sample: '저는 학생이예요.' },
        { re: '뭐이에요', note: '뭐 ends in a vowel: 뭐예요?', sample: '이거 뭐이에요?' },
      ],
    },
  }),
  P({
    id: 'anieyo', order: 200, title: '이 / 가 아니에요',
    meaning: 'is not — saying what something isn’t',
    formation: {
      rule: 'noun + 이 아니에요 (after a consonant) · noun + 가 아니에요 (after a vowel) · in speech the 이/가 is often dropped',
      examples: [{ from: '학생', to: '학생이 아니에요' }, { from: '커피', to: '커피가 아니에요' }, { from: '제 가방', to: '제 가방 아니에요' }],
    },
    explanation: {
      en: 'To say something is NOT a noun, use 아니에요 and mark the noun with 이 (after a consonant) or 가 (after a vowel): 저는 학생이 아니에요. In relaxed speech the 이/가 often disappears: 제 가방 아니에요. On its own, 아니에요 is also a modest “not at all” — the usual reply to thanks or a compliment. 안 can’t negate a noun: “안 학생이에요” is wrong.',
    },
    contrasts: [
      { pattern: '이에요 / 예요', meaning: 'is', note: 'The positive form.' },
      { pattern: '안 + 동사', meaning: 'don’t / not (verbs, adjectives)', note: '안 negates verbs and adjectives (안 가요), never nouns.' },
      { pattern: '없어요', meaning: 'there isn’t / I don’t have', note: '없어요 is about existence; 아니에요 is about identity.' },
    ],
    examples: [
      { ja: '저는 한국 사람이 아니에요.', en: 'I’m not Korean.' },
      { ja: '이거 제 가방 아니에요.', en: 'This isn’t my bag.' },
      { ja: '오늘은 제 생일이 아니에요.', en: 'Today isn’t my birthday.' },
      { ja: '감사합니다! — 아니에요.', en: '“Thank you!” — “Oh, not at all.”' },
    ],
    checks: [
      { type: 'mcq', prompt: '이건 제 커피＿＿ 아니에요.', promptEn: 'This isn’t my coffee.', options: ['이', '가', '를'], answer: 1, why: '커피 ends in a vowel → 가 아니에요.' },
      { type: 'fill', prompt: '저는 일본 사람＿＿ 아니에요.', promptEn: 'I’m not Japanese.', accept: ['이'], why: '람 ends in ㅁ → 이 아니에요.' },
      { type: 'fill', prompt: '그거 제 핸드폰＿＿ 아니에요.', promptEn: 'That’s not my phone.', accept: ['이'], why: '폰 ends in ㄴ → 이 아니에요.' },
      { type: 'mcq', prompt: '저는 ＿＿.', promptEn: 'I’m not a student.', options: ['학생이 아니에요', '안 학생이에요', '학생이 없어요'], answer: 0, why: 'Nouns are negated with 아니에요; 안 only goes with verbs and adjectives.' },
      { type: 'mcq', prompt: '지금 시간이 ＿＿.', promptEn: 'I don’t have time right now.', options: ['없어요', '아니에요', '안이에요'], answer: 0, contrast: true, why: 'Not having something is 없어요, not 아니에요.' },
      { type: 'transform', prompt: '저는 학생이에요.', instruction: 'Make it negative: “I’m not a student.”', accept: ['저는 학생이 아니에요.', '전 학생이 아니에요.', '저는 학생 아니에요.'], why: '학생 + 이 아니에요.' },
    ],
    pretest: { en: 'That’s not my bag.', accept: ['그거 제 가방 아니에요.', '그거 제 가방이 아니에요.', '그건 제 가방이 아니에요.', '저거 제 가방이 아니에요.', '이거 제 가방 아니에요.'] },
    sayPrompts: [
      { ja: '어느 나라 사람이에요?', en: 'Say two things you are NOT (a nationality, a job) and then what you are.' },
      { ja: '이거 누구 거예요?', en: 'Someone holds up a phone that isn’t yours. Say it isn’t yours, politely.' },
    ],
    detect: {
      uses: ['(아니에요|아닙니다|아니야)'],
      mistakes: [
        { re: '안\\s[가-힣]+(이에요|예요)', note: 'Nouns are negated with 아니에요, not 안: 학생이 아니에요.', sample: '저는 안 학생이에요.' },
      ],
    },
  }),
  P({
    id: 'eun-neun', order: 300, title: '은 / 는',
    meaning: 'as for … — the topic of the sentence',
    formation: {
      rule: 'after a consonant: 은 · after a vowel: 는 · in speech 저는 often shortens to 전, 나는 to 난',
      examples: [{ from: '저', to: '저는' }, { from: '이름', to: '이름은' }, { from: '오늘', to: '오늘은' }, { from: '친구', to: '친구는' }],
    },
    explanation: {
      en: '은/는 marks the topic — “as for X…”. You use it to introduce yourself (저는…), to set the scene (오늘은…), and to contrast (커피는 좋아해요, 차는 안 좋아해요). Choose by sound: 은 after a consonant, 는 after a vowel. If you know Japanese, it behaves a lot like は — and 이/가 (next) like が.',
    },
    contrasts: [
      { pattern: '이 / 가', meaning: 'subject — new information, the answer to “who/what?”', note: 'Question words take 이/가, never 은/는: 누가 왔어요?' },
      { pattern: '도', meaning: 'also', note: '저는 학생이에요 (as for me…) vs 저도 학생이에요 (me too).' },
    ],
    examples: [
      { ja: '저는 미국 사람이에요.', en: 'I’m American.' },
      { ja: '제 이름은 민준이에요.', en: 'My name is Minjun.' },
      { ja: '오늘은 좀 바빠요.', en: 'Today I’m a bit busy.' },
      { ja: '커피는 좋아해요. 근데 차는 안 좋아해요.', en: 'Coffee I like. Tea, though, I don’t.' },
    ],
    checks: [
      { type: 'mcq', prompt: '제 이름＿＿ 사라예요.', promptEn: 'My name is Sarah.', options: ['은', '는', '을'], answer: 0, why: '름 ends in ㅁ → 은.' },
      { type: 'fill', prompt: '저＿＿ 학생이에요.', promptEn: 'I’m a student.', accept: ['는'], why: '저 ends in a vowel → 는.' },
      { type: 'mcq', prompt: '＿＿ 왔어요?', promptEn: 'Who came?', options: ['누구는', '누가', '누구를'], answer: 1, contrast: true, why: 'Question words take 이/가, and 누구 + 가 becomes 누가.' },
      { type: 'fill', prompt: '오늘＿＿ 날씨가 좋아요.', promptEn: 'Today the weather is nice.', accept: ['은'], why: '늘 ends in ㄹ → 은. 오늘은 sets the topic.' },
      { type: 'transform', prompt: '저 / 미국 사람이에요', instruction: 'Make one sentence: “I’m American.” with the topic marker.', accept: ['저는 미국 사람이에요.', '전 미국 사람이에요.'], why: '저 + 는 (topic) + 미국 사람이에요.' },
    ],
    pretest: { en: 'My name is Sarah.', accept: ['제 이름은 사라예요.', '저는 사라예요.', '전 사라예요.', '제 이름은 사라입니다.'] },
    sayPrompts: [
      { ja: '자기소개해 주세요.', en: 'Introduce yourself in three short sentences, each starting with a topic (저는…, 제 이름은…, 취미는…).' },
      { ja: '뭐 좋아해요? 뭐 안 좋아해요?', en: 'Contrast two foods: one you like and one you don’t (커피는…, 차는…).' },
    ],
    detect: {
      uses: ['(저는|전\\s|나는|난\\s|[가-힣](은|는)\\s)'],
      mistakes: [
        { re: '(누구는|뭐는|어디는)', note: 'Question words take 이/가 (누가, 뭐가, 어디가), not 은/는.', sample: '누구는 왔어요?' },
      ],
    },
  }),
  P({
    id: 'i-ga', order: 400, title: '이 / 가',
    meaning: 'subject marker — who/what does it, what there is, what hurts',
    formation: {
      rule: '이 after a consonant · 가 after a vowel · special forms: 저 → 제가, 나 → 내가, 누구 → 누가',
      examples: [{ from: '친구', to: '친구가' }, { from: '사람', to: '사람이' }, { from: '저', to: '제가' }, { from: '누구', to: '누가' }],
    },
    explanation: {
      en: '이/가 marks the subject when it is new or in focus: who did it, what there is, what hurts, what is good. It is the normal choice with 있어요/없어요, 아파요 and question words. Compare 제가 할게요 (“I’ll do it” — me, specifically) with 저는 학생이에요 (introducing yourself). With 저, 나 and 누구 the forms change: 제가, 내가, 누가.',
    },
    contrasts: [
      { pattern: '은 / 는', meaning: 'topic — what the sentence is about, contrast', note: 'Answer “who?” with 이/가: 누가 했어요? — 제가 했어요.' },
      { pattern: '을 / 를', meaning: 'object marker', note: 'The thing you act on: 커피를 마셔요.' },
    ],
    examples: [
      { ja: '배가 아파요.', en: 'My stomach hurts.' },
      { ja: '누가 왔어요?', en: 'Who’s here? / Who came?' },
      { ja: '제가 할게요.', en: 'I’ll do it.' },
      { ja: '날씨가 진짜 좋네요.', en: 'The weather is really nice!' },
    ],
    checks: [
      { type: 'mcq', prompt: '누가 했어요? — ＿＿ 했어요.', promptEn: 'Who did it? — I did.', options: ['제가', '저는', '저가'], answer: 0, why: 'The answer to “who?” takes 이/가, and 저 + 가 becomes 제가.' },
      { type: 'fill', prompt: '머리＿＿ 아파요.', promptEn: 'My head hurts.', accept: ['가'], why: '머리 ends in a vowel → 가. What hurts is the subject.' },
      { type: 'fill', prompt: '날씨＿＿ 진짜 좋네요.', promptEn: 'The weather is really nice!', accept: ['가'], why: '날씨 ends in a vowel → 가.' },
      { type: 'mcq', prompt: '시간＿＿ 있어요?', promptEn: 'Do you have time?', options: ['이', '가', '을'], answer: 0, why: '간 ends in ㄴ → 이. 있어요 takes 이/가.' },
      { type: 'mcq', prompt: '＿＿ 학생이에요.', promptEn: 'Introducing yourself (no special focus): “I’m a student.”', options: ['저는', '제가', '저를'], answer: 0, contrast: true, why: 'Introducing yourself sets the topic → 저는. 제가 학생이에요 would mean “I’m the one who’s the student.”' },
      { type: 'transform', prompt: '저 / 할게요', instruction: 'Volunteer: “I’ll do it!” (me, not someone else)', accept: ['제가 할게요.'], why: 'Focus on who → 이/가, and 저 + 가 = 제가.' },
    ],
    pretest: { en: 'My head hurts.', accept: ['머리가 아파요.', '저 머리가 아파요.'] },
    sayPrompts: [
      { ja: '어디가 아파요?', en: 'At a pharmacy: say what hurts (head, stomach, throat…).' },
      { ja: '이 동네에 뭐가 있어요?', en: 'Say three things there are near your home (…이/가 있어요).' },
    ],
    detect: {
      uses: ['(제가|내가|누가|[가-힣](이|가)\\s)'],
      mistakes: [
        { re: '저가', note: '저 + 가 becomes 제가.', sample: '저가 할게요.' },
        { re: '누구가', note: '누구 + 가 becomes 누가.', sample: '누구가 왔어요?' },
      ],
    },
  }),
  P({
    id: 'isseoyo', order: 500, title: '있어요 / 없어요',
    meaning: 'there is / I have — there isn’t / I don’t have',
    formation: {
      rule: 'N이/가 있어요 · N이/가 없어요 · place + 에 있어요 (is at) · the negative is always 없어요, never 안 있어요',
      examples: [{ from: '시간', to: '시간 있어요?' }, { from: '돈', to: '돈이 없어요' }, { from: '화장실', to: '화장실이 어디에 있어요?' }],
    },
    explanation: {
      en: '있어요 covers both “there is” and “I have”; its opposite is the separate word 없어요. With a place + 에 it says where something is: 화장실은 이 층에 있어요. As a question, …있어요? is the easiest way to ask for things in shops and restaurants: 물 있어요? In speech the 이/가 is often dropped: 시간 있어요?',
    },
    contrasts: [
      { pattern: '이에요 / 예요', meaning: 'is (identity)', note: '이에요 says what something IS; 있어요 says that it EXISTS or where it is.' },
      { pattern: '안 있어요 ✗', meaning: '—', note: 'Not used: say 없어요.' },
    ],
    examples: [
      { ja: '내일 시간 있어요?', en: 'Are you free tomorrow?' },
      { ja: '저 동생이 한 명 있어요.', en: 'I have one younger sibling.' },
      { ja: '지금 현금이 없어요.', en: 'I don’t have any cash right now.' },
      { ja: '근처에 편의점 있어요?', en: 'Is there a convenience store nearby?' },
    ],
    checks: [
      { type: 'mcq', prompt: '돈이 ＿＿.', promptEn: 'I don’t have money.', options: ['없어요', '안 있어요', '아니에요'], answer: 0, why: 'The opposite of 있어요 is 없어요.' },
      { type: 'fill', prompt: '혹시 우산 ＿＿?', promptEn: 'Do you happen to have an umbrella?', accept: ['있어요'], why: 'Asking if someone has something → 있어요?' },
      { type: 'mcq', prompt: '이건 제 가방＿＿.', promptEn: 'This is my bag.', options: ['이에요', '있어요', '이 있어요'], answer: 0, contrast: true, why: 'Saying what something IS uses 이에요/예요.' },
      { type: 'fill', prompt: '편의점은 역 앞에 ＿＿.', promptEn: 'The convenience store is in front of the station.', accept: ['있어요'], why: 'Where something is: place + 에 있어요.' },
      { type: 'transform', prompt: '시간이 있어요.', instruction: 'Make it negative: “I don’t have time.”', accept: ['시간이 없어요.', '시간 없어요.'], why: '있어요 → 없어요.' },
    ],
    pretest: { en: 'Are you free tomorrow? (Do you have time?)', accept: ['내일 시간 있어요?', '내일 시간이 있어요?'] },
    sayPrompts: [
      { ja: '가방 안에 뭐가 있어요?', en: 'Say three things that are in your bag and one thing that isn’t.' },
      { ja: '편의점에서', en: 'At a convenience store: ask whether they have two things you need.' },
    ],
    detect: {
      uses: ['(있어요|없어요|있습니다|없습니다|있어|없어)'],
      mistakes: [
        { re: '안\\s?있어', note: 'The opposite of 있어요 is 없어요.', sample: '시간이 안 있어요.' },
      ],
    },
  }),
  P({
    id: 'eul-reul', order: 600, title: '을 / 를',
    meaning: 'object marker — the thing you eat, watch, buy, like',
    formation: {
      rule: '을 after a consonant · 를 after a vowel · often dropped in casual speech (밥 먹었어요?)',
      examples: [{ from: '밥', to: '밥을' }, { from: '커피', to: '커피를' }, { from: '영화', to: '영화를' }, { from: '책', to: '책을' }],
    },
    explanation: {
      en: '을/를 marks the object — the thing you act on. 을 after a consonant, 를 after a vowel. In relaxed speech Koreans often leave it out (밥 먹었어요?), so don’t be thrown when it’s missing — but use it when you’re unsure. Watch two lookalikes: 좋아하다 takes 을/를 (커피를 좋아해요), while 좋다 takes 이/가 (커피가 좋아요).',
    },
    contrasts: [
      { pattern: '이 / 가', meaning: 'subject', note: '좋아요 / 싫어요 / 있어요 take 이/가: 커피가 좋아요.' },
      { pattern: '에', meaning: 'to (a place)', note: 'Where you go takes 에: 학교에 가요.' },
    ],
    examples: [
      { ja: '저는 매일 커피를 마셔요.', en: 'I drink coffee every day.' },
      { ja: '어제 영화를 봤어요.', en: 'I watched a movie yesterday.' },
      { ja: '무슨 음악을 좋아해요?', en: 'What kind of music do you like?' },
      { ja: '한국어를 배우고 있어요.', en: 'I’m learning Korean.' },
    ],
    checks: [
      { type: 'mcq', prompt: '아침에 빵＿＿ 먹어요.', promptEn: 'I eat bread in the morning.', options: ['을', '를', '이'], answer: 0, why: '빵 ends in ㅇ → 을.' },
      { type: 'fill', prompt: '주말에 드라마＿＿ 봤어요.', promptEn: 'I watched a drama at the weekend.', accept: ['를'], why: '드라마 ends in a vowel → 를.' },
      { type: 'mcq', prompt: '커피＿＿ 좋아요.', promptEn: 'I like coffee. (with 좋아요)', options: ['가', '를', '에'], answer: 0, contrast: true, why: '좋다 (좋아요) takes 이/가. Only 좋아하다 takes 을/를.' },
      { type: 'fill', prompt: '요즘 한국어＿＿ 공부해요.', promptEn: 'These days I’m studying Korean.', accept: ['를'], why: '어 is a vowel → 를.' },
      { type: 'transform', prompt: '음악 / 들어요', instruction: '“I listen to music.” — add the object marker.', accept: ['음악을 들어요.', '저는 음악을 들어요.'], why: '악 ends in ㄱ → 을.' },
    ],
    pretest: { en: 'I drink coffee every day.', accept: ['매일 커피를 마셔요.', '저는 매일 커피를 마셔요.'] },
    sayPrompts: [
      { ja: '주말에 뭐 했어요?', en: 'Say two things you watched, ate or bought this week (…을/를 봤어요, 먹었어요).' },
      { ja: '뭐 좋아해요?', en: 'Say three things you like with 좋아해요.' },
    ],
    detect: {
      uses: ['[가-힣](을|를)\\s'],
      mistakes: [
        { re: '[가-힣]+를\\s?좋아요', note: '좋아요 takes 이/가 (커피가 좋아요); 좋아해요 takes 을/를.', sample: '저는 커피를 좋아요.' },
      ],
    },
  }),
  P({
    id: 'haeyo', order: 700, title: '-아요 / 어요 / 해요',
    meaning: 'present tense, polite everyday style (해요체)',
    formation: {
      rule: 'stem (drop 다) + 아요 if its last vowel is ㅏ or ㅗ · + 어요 otherwise · 하다 → 해요 · vowels merge: 가+아요 = 가요, 보+아요 = 봐요, 마시+어요 = 마셔요',
      examples: [{ from: '가다', to: '가요' }, { from: '먹다', to: '먹어요' }, { from: '보다', to: '봐요' }, { from: '마시다', to: '마셔요' }, { from: '공부하다', to: '공부해요' }],
    },
    explanation: {
      en: '해요체 is the everyday polite style: friendly but respectful, right for strangers, staff and people older than you. Take the stem (drop 다) and look at its last vowel: ㅏ/ㅗ → 아요, anything else → 어요; every 하다 verb becomes 해요. Vowels then merge (가아요 → 가요). One form does a lot: statement, question (rising tone) and even “let’s” — 같이 가요! Some verbs are irregular (맵다 → 매워요, 듣다 → 들어요); learn them as you meet them.',
    },
    contrasts: [
      { pattern: '-ㅂ니다 / 습니다', meaning: 'formal polite', note: 'News, announcements, speeches, staff: 감사합니다.' },
      { pattern: '반말 -아 / 어', meaning: 'casual (drop 요)', note: 'With close friends: 가, 먹어, 해 — once you’ve agreed to 말 놓다.' },
    ],
    examples: [
      { ja: '지금 뭐 해요?', en: 'What are you doing now?' },
      { ja: '저는 서울에 살아요.', en: 'I live in Seoul.' },
      { ja: '매일 아침 커피를 마셔요.', en: 'I drink coffee every morning.' },
      { ja: '이 노래 진짜 좋아요.', en: 'This song is so good.' },
      { ja: '같이 가요!', en: 'Let’s go together!' },
    ],
    checks: [
      { type: 'mcq', prompt: '저는 매일 김치를 ＿＿. (먹다)', promptEn: 'I eat kimchi every day.', options: ['먹어요', '먹아요', '먹해요'], answer: 0, why: '먹 has ㅓ (not ㅏ/ㅗ) → 어요.' },
      { type: 'fill', prompt: '주말에 친구를 ＿＿. (만나다)', promptEn: 'I meet my friends at the weekend.', accept: ['만나요'], why: '나 has ㅏ → 아요, and 나+아요 merges to 나요.' },
      { type: 'fill', prompt: '저는 서울에 ＿＿. (살다)', promptEn: 'I live in Seoul.', accept: ['살아요'], why: '살 has ㅏ → 아요: 살아요.' },
      { type: 'mcq', prompt: '뭐 ＿＿?', promptEn: 'To a close friend (반말): “What are you doing?”', options: ['해', '하', '하요'], answer: 0, contrast: true, why: '반말 drops the 요: 해요 → 해.' },
      { type: 'mcq', prompt: '지금 뭐 ＿＿? (하다)', promptEn: 'What are you doing now?', options: ['해요', '하요', '하어요'], answer: 0, why: 'Every 하다 becomes 해요.' },
      { type: 'mcq', prompt: '물 ＿＿? (마시다)', promptEn: 'Do you drink water?', options: ['마셔요', '마사요', '마시아요'], answer: 0, why: 'ㅣ + 어 merges into ㅕ: 마셔요.' },
      { type: 'transform', prompt: '보다', instruction: 'Put it in the polite present: “I watch / I see.”', accept: ['봐요', '보아요'], why: '보 has ㅗ → 아요, and 보+아요 merges into 봐요.' },
    ],
    pretest: { en: 'What are you doing right now?', accept: ['지금 뭐 해요?', '뭐 해요?'] },
    sayPrompts: [
      { ja: '보통 주말에 뭐 해요?', en: 'Describe a normal Saturday in four short 해요 sentences.' },
      { ja: '매일 뭐 해요?', en: 'Say three things you do every day.' },
    ],
    detect: {
      uses: ['(아요|어요|해요|봐요|와요|워요|줘요|셔요|려요|가요|나요|서요|자요|타요|사요|내요|돼요|써요|커요|빠요|파요)'],
      mistakes: [
        { re: '하요', note: '하다 verbs become 해요: 공부해요.', sample: '저는 매일 공부하요.' },
        { re: '(먹아요|있아요|없아요|읽아요)', note: 'If the last vowel isn’t ㅏ or ㅗ, add 어요: 먹어요, 있어요.', sample: '밥을 먹아요.' },
      ],
    },
  }),
  P({
    id: 'e', order: 800, title: '에',
    meaning: 'to a place · at a time · where something is',
    formation: {
      rule: 'place + 에 가요/와요 (to) · time + 에 (at, on) · place + 에 있어요 (at) · no 에 after 오늘, 내일, 어제, 지금',
      examples: [{ from: '학교', to: '학교에 가요' }, { from: '세 시', to: '세 시에' }, { from: '주말', to: '주말에' }, { from: '집', to: '집에 있어요' }],
    },
    explanation: {
      en: '에 points to a spot: where you’re going (집에 가요), when something happens (세 시에, 토요일에), and where something simply is (지갑이 가방 안에 있어요). Words that already mean a time — 오늘, 내일, 어제, 지금 — don’t take 에. Don’t use 에 for where an action takes place (eating, studying); that’s 에서. It is very close to Japanese に.',
    },
    contrasts: [
      { pattern: '에서', meaning: 'at (where an action happens) / from', note: '도서관에서 공부해요 — studying is an action.' },
      { pattern: '(으)로', meaning: 'toward / by (means)', note: '오른쪽으로 가세요 · 버스로 가요.' },
    ],
    examples: [
      { ja: '내일 부산에 가요.', en: 'I’m going to Busan tomorrow.' },
      { ja: '보통 일곱 시에 일어나요.', en: 'I usually get up at seven.' },
      { ja: '주말에 뭐 해요?', en: 'What do you do at the weekend?' },
      { ja: '지갑이 가방 안에 있어요.', en: 'My wallet is in my bag.' },
    ],
    checks: [
      { type: 'mcq', prompt: '내일 학교＿＿ 가요.', promptEn: 'I’m going to school tomorrow.', options: ['에', '에서', '를'], answer: 0, why: 'Going TO a place → 에.' },
      { type: 'fill', prompt: '세 시＿＿ 만나요.', promptEn: 'Let’s meet at three.', accept: ['에'], why: 'A clock time takes 에.' },
      { type: 'mcq', prompt: '카페＿＿ 공부해요.', promptEn: 'I study at a café.', options: ['에', '에서', '가'], answer: 1, contrast: true, why: 'Studying is an action happening there → 에서.' },
      { type: 'mcq', prompt: '＿＿ 친구를 만나요.', promptEn: 'I’m meeting a friend today.', options: ['오늘', '오늘에', '오늘을'], answer: 0, contrast: true, why: '오늘, 내일, 어제 and 지금 don’t take 에.' },
      { type: 'fill', prompt: '주말＿＿ 뭐 해요?', promptEn: 'What do you do at the weekend?', accept: ['에'], why: 'A time word + 에.' },
      { type: 'transform', prompt: '내일 / 부산 / 가요', instruction: '“I’m going to Busan tomorrow.”', accept: ['내일 부산에 가요.', '저 내일 부산에 가요.'], why: 'Destination + 에; 내일 takes no 에.' },
    ],
    pretest: { en: 'I’m going to Seoul tomorrow.', accept: ['내일 서울에 가요.', '저 내일 서울에 가요.', '내일 서울에 갈 거예요.'] },
    sayPrompts: [
      { ja: '내일 어디에 가요?', en: 'Say where you’re going tomorrow and at what time.' },
      { ja: '방에 뭐가 있어요?', en: 'Describe three things in your room and where they are.' },
    ],
    detect: {
      uses: ['[가-힣]에\\s?(가요|와요|갔어요|왔어요|있어요|없어요|가|와|갈|올|있|없)', '(시|요일|주말|아침|저녁|밤|때)에\\s'],
      mistakes: [
        { re: '(오늘|내일|어제|지금)에\\s', note: '오늘, 내일, 어제 and 지금 don’t take 에.', sample: '내일에 만나요.' },
      ],
    },
  }),
  P({
    id: 'eseo', order: 900, title: '에서',
    meaning: 'where an action happens · from (a place)',
    formation: {
      rule: 'place + 에서 + action verb · place + 에서 (from): 미국에서 왔어요 · 여기에서 / 거기에서 shorten to 여기서 / 거기서',
      examples: [{ from: '카페', to: '카페에서 공부해요' }, { from: '집', to: '집에서 쉬어요' }, { from: '미국', to: '미국에서 왔어요' }, { from: '여기', to: '여기서' }],
    },
    explanation: {
      en: '에서 marks the stage where an action happens: eating, working, meeting, buying. It also means “from” a place: 어디에서 왔어요? (Where are you from?). Quick test: being somewhere (있어요) or going/coming TO it → 에; something being DONE there → 에서. 여기에서 is usually said 여기서. For Japanese speakers: で for places, から for “from”.',
    },
    contrasts: [
      { pattern: '에', meaning: 'to / at (being somewhere)', note: '집에 있어요 (I’m at home) vs 집에서 쉬어요 (I’m resting at home).' },
      { pattern: '부터', meaning: 'from (a time)', note: 'Time uses 부터: 아홉 시부터.' },
    ],
    examples: [
      { ja: '주말에 집에서 쉬어요.', en: 'I rest at home at the weekend.' },
      { ja: '어디에서 왔어요?', en: 'Where are you from?' },
      { ja: '우리 역 앞에서 만나요.', en: 'Let’s meet in front of the station.' },
      { ja: '여기서 사진 찍어도 돼요?', en: 'Can I take photos here?' },
    ],
    checks: [
      { type: 'mcq', prompt: '도서관＿＿ 공부해요.', promptEn: 'I study at the library.', options: ['에서', '에', '를'], answer: 0, why: 'Studying happens there → 에서.' },
      { type: 'mcq', prompt: '저는 지금 집＿＿ 있어요.', promptEn: 'I’m at home now.', options: ['에서', '에', '을'], answer: 1, contrast: true, why: 'Just being somewhere (있어요) takes 에.' },
      { type: 'fill', prompt: '어디＿＿ 왔어요?', promptEn: 'Where are you from?', accept: ['에서', '서'], why: '“From” a place → 에서 (어디서 is the short form).' },
      { type: 'fill', prompt: '홍대＿＿ 친구를 만났어요.', promptEn: 'I met a friend in Hongdae.', accept: ['에서'], why: 'Meeting someone is an action → 에서.' },
      { type: 'transform', prompt: '카페 / 커피를 마셔요', instruction: '“I drink coffee at a café.”', accept: ['카페에서 커피를 마셔요.', '카페에서 커피 마셔요.'], why: 'Drinking happens at the café → 카페에서.' },
    ],
    pretest: { en: 'I’m from America.', accept: ['미국에서 왔어요.', '저는 미국에서 왔어요.', '미국에서 왔습니다.'] },
    sayPrompts: [
      { ja: '보통 어디에서 공부해요?', en: 'Say where you usually study, eat lunch and meet friends.' },
      { ja: '어디에서 왔어요?', en: 'Say where you’re from and where you live now.' },
    ],
    detect: {
      uses: ['(에서|여기서|거기서|저기서|어디서)'],
      mistakes: [
        { re: '에서\\s?(있어요|없어요|있어|없어)', note: 'Being somewhere takes 에: 집에 있어요.', sample: '지금 집에서 있어요.' },
      ],
    },
  }),
  P({
    id: 'do', order: 1000, title: '도',
    meaning: 'also / too · (with a negative) not … either',
    formation: {
      rule: 'noun + 도 — replaces 은/는, 이/가, 을/를 · sits after other particles: 서울에도, 집에서도',
      examples: [{ from: '저', to: '저도' }, { from: '커피', to: '커피도' }, { from: '내일', to: '내일도' }, { from: '서울에', to: '서울에도' }],
    },
    explanation: {
      en: '도 means “also / too”. It takes the place of 은/는, 이/가 and 을/를 — never stack them (저도, not 저는도) — but it comes after 에, 에서 and similar (서울에도 가요). 저도요! (“Me too!”) is one of the handiest replies in Korean. With a negative it means “not … either”: 저도 안 먹어요. Same idea as Japanese も.',
    },
    contrasts: [
      { pattern: '은 / 는', meaning: 'topic / contrast', note: '커피는 좋아해요 (coffee, as opposed to other things) vs 커피도 좋아해요 (coffee as well).' },
      { pattern: '하고 / (이)랑', meaning: 'and, with (nouns)', note: '커피하고 빵 — coffee and bread.' },
    ],
    examples: [
      { ja: '배고파요. — 저도요!', en: '“I’m hungry.” — “Me too!”' },
      { ja: '저도 한국 드라마 좋아해요.', en: 'I like Korean dramas too.' },
      { ja: '주말에도 일해요?', en: 'Do you work at weekends too?' },
      { ja: '저는 고기도 안 먹어요.', en: 'I don’t eat meat either.' },
    ],
    checks: [
      { type: 'mcq', prompt: '저는 학생이에요. — ＿＿ 학생이에요.', promptEn: '“I’m a student.” — “I’m a student too.”', options: ['저도', '저는도', '저가도'], answer: 0, why: '도 replaces 는: 저도.' },
      { type: 'fill', prompt: '피곤해요. — 저＿＿요.', promptEn: '“I’m tired.” — “Me too.”', accept: ['도'], why: '저도요 = me too.' },
      { type: 'mcq', prompt: '커피＿＿ 좋아해요. 차는 별로예요.', promptEn: 'Coffee I like (as opposed to tea, which I’m not into).', options: ['는', '도', '를도'], answer: 0, contrast: true, why: 'Contrasting two things → 은/는. 도 would mean “coffee as well”.' },
      { type: 'fill', prompt: '이번 여행 때 부산＿＿ 가요.', promptEn: 'On this trip I’m going to Busan as well.', accept: ['에도'], why: '도 comes after 에: 부산에도.' },
      { type: 'transform', prompt: '저는 김치를 좋아해요.', instruction: 'Say “I like kimchi too.” (me as well)', accept: ['저도 김치를 좋아해요.', '저도 김치 좋아해요.'], why: '저는 → 저도.' },
    ],
    pretest: { en: 'I’m hungry too.', accept: ['저도 배고파요.', '저도요, 배고파요.', '저도 배가 고파요.'] },
    sayPrompts: [
      { ja: '저는 한국 음식을 좋아해요. 그쪽은요?', en: 'Agree with someone twice using 저도…, then add one thing you like as well (…도 좋아해요).' },
      { ja: '주말에 뭐 했어요?', en: 'List what you did, adding things with 도 (…도 했어요).' },
    ],
    detect: {
      uses: ['([가-힣]도\\s|저도|나도)'],
      mistakes: [
        { re: '(는도|은도|를도|을도)', note: '도 replaces 은/는, 이/가 and 을/를 — don’t stack them.', sample: '저는도 가요.' },
      ],
    },
  }),
  P({
    id: 'past', order: 1100, title: '-았어요 / 었어요 / 했어요',
    meaning: 'did / was — past tense, polite everyday style',
    formation: {
      rule: 'stem + 았어요 (last vowel ㅏ/ㅗ) · + 었어요 (others) · 하다 → 했어요 · merges: 가 → 갔어요, 보 → 봤어요, 마시 → 마셨어요 · nouns: 이었어요 / 였어요',
      examples: [{ from: '가다', to: '갔어요' }, { from: '먹다', to: '먹었어요' }, { from: '보다', to: '봤어요' }, { from: '하다', to: '했어요' }, { from: '생일', to: '생일이었어요' }],
    },
    explanation: {
      en: 'The past uses the same ㅏ/ㅗ choice as the present: ㅏ/ㅗ → 았어요, anything else → 었어요, 하다 → 했어요. Shortcut: take the present 해요 form and swap 요 for ㅆ어요 — 가요 → 갔어요, 마셔요 → 마셨어요, 해요 → 했어요. Nouns use 이었어요 after a consonant and 였어요 after a vowel: 어제 제 생일이었어요.',
    },
    contrasts: [
      { pattern: '-아요 / 어요', meaning: 'present', note: 'The present also covers settled near-future plans: 내일 가요.' },
      { pattern: '-(으)ㄹ 거예요', meaning: 'will / going to', note: 'For plans and predictions.' },
    ],
    examples: [
      { ja: '어제 뭐 했어요?', en: 'What did you do yesterday?' },
      { ja: '주말에 친구를 만났어요.', en: 'I met a friend at the weekend.' },
      { ja: '그 영화 진짜 재미있었어요.', en: 'That movie was really good.' },
      { ja: '어제 제 생일이었어요.', en: 'Yesterday was my birthday.' },
    ],
    checks: [
      { type: 'mcq', prompt: '어제 친구랑 영화를 ＿＿. (보다)', promptEn: 'I watched a movie with a friend yesterday.', options: ['봤어요', '봐었어요', '보었어요'], answer: 0, why: '보 + 았어요 merges into 봤어요.' },
      { type: 'fill', prompt: '아침에 빵을 ＿＿. (먹다)', promptEn: 'I ate bread this morning.', accept: ['먹었어요'], why: '먹 has ㅓ → 었어요.' },
      { type: 'fill', prompt: '주말에 친구를 ＿＿. (만나다)', promptEn: 'I met a friend at the weekend.', accept: ['만났어요'], why: '만나 + 았어요 merges into 만났어요.' },
      { type: 'mcq', prompt: '주말에 뭐 ＿＿? (하다)', promptEn: 'What did you do at the weekend?', options: ['했어요', '하었어요', '하았어요'], answer: 0, why: '하다 → 했어요.' },
      { type: 'mcq', prompt: '내일 친구를 ＿＿.', promptEn: 'I’m going to meet a friend tomorrow.', options: ['만났어요', '만날 거예요', '만나었어요'], answer: 1, contrast: true, why: 'Tomorrow is the future → -(으)ㄹ 거예요.' },
      { type: 'transform', prompt: '커피를 마셔요.', instruction: 'Change it to the past: “I drank coffee.”', accept: ['커피를 마셨어요.', '커피 마셨어요.'], why: '마셔요 → 마셨어요.' },
    ],
    pretest: { en: 'What did you do yesterday?', accept: ['어제 뭐 했어요?', '어제 뭐 하셨어요?'] },
    sayPrompts: [
      { ja: '어제 뭐 했어요?', en: 'Tell me about yesterday in four short past-tense sentences.' },
      { ja: '지난 주말 어땠어요?', en: 'Say where you went, what you ate and how it was.' },
    ],
    detect: {
      uses: ['(았|었|했|였|갔|봤|왔|줬|셨|났|랐|섰|냈|됐|썼|켰|졌|웠|렸|탔|샀|잤|팠|뻤|빴|겼|쳤|녔)(어|습니다)'],
      mistakes: [
        { re: '(하었어|하았어)', note: '하다 → 했어요.', sample: '숙제를 하었어요.' },
        { re: '(먹았어|있았어|읽았어)', note: 'If the last vowel isn’t ㅏ or ㅗ, use 었어요: 먹었어요.', sample: '밥을 먹았어요.' },
      ],
    },
  }),
  P({
    id: 'geoyeyo', order: 1200, title: '-(으)ㄹ 거예요',
    meaning: 'will / am going to — plans and predictions',
    formation: {
      rule: 'stem ending in a vowel + ㄹ 거예요 · ending in a consonant + 을 거예요 · ㄹ stems just add 거예요 (살다 → 살 거예요) · said [ㄹ 꺼예요]',
      examples: [{ from: '가다', to: '갈 거예요' }, { from: '먹다', to: '먹을 거예요' }, { from: '하다', to: '할 거예요' }, { from: '만들다', to: '만들 거예요' }],
    },
    explanation: {
      en: '-(으)ㄹ 거예요 talks about plans and predictions: “I’m going to… / … will …”. After a vowel add ㄹ 거예요 (갈 거예요), after a consonant 을 거예요 (먹을 거예요). It’s pronounced with a tense ㄲ — [갈 꺼예요] — but always written 거예요. For a fixed plan the plain present works too (내일 가요). About the weather or other people it’s a guess: 내일 비 올 거예요.',
    },
    contrasts: [
      { pattern: '-아요 / 어요', meaning: 'present / settled near future', note: '내일 가요 — a set plan.' },
      { pattern: '-(으)ㄹ게요', meaning: 'I’ll … (an offer or promise to the listener)', note: '제가 할게요 — offering to do it.' },
    ],
    examples: [
      { ja: '주말에 뭐 할 거예요?', en: 'What are you going to do this weekend?' },
      { ja: '내일은 집에서 쉴 거예요.', en: 'Tomorrow I’m going to rest at home.' },
      { ja: '다음 달에 한국에 갈 거예요.', en: 'I’m going to Korea next month.' },
      { ja: '내일 비 올 거예요.', en: 'It’s going to rain tomorrow.' },
    ],
    checks: [
      { type: 'mcq', prompt: '이번 주말에 영화를 ＿＿. (보다)', promptEn: 'I’m going to see a movie this weekend.', options: ['볼 거예요', '보을 거예요', '봘 거예요'], answer: 0, why: '보 ends in a vowel → ㄹ 거예요: 볼 거예요.' },
      { type: 'fill', prompt: '저녁에 비빔밥을 ＿＿ 거예요. (먹다)', promptEn: 'I’m going to have bibimbap tonight.', accept: ['먹을'], why: '먹 ends in a consonant → 을 거예요.' },
      { type: 'fill', prompt: '내일은 집에서 ＿＿ 거예요. (쉬다)', promptEn: 'Tomorrow I’m going to rest at home.', accept: ['쉴'], why: '쉬 ends in a vowel → ㄹ 거예요: 쉴 거예요.' },
      { type: 'mcq', prompt: '내년에 서울에서 ＿＿. (살다)', promptEn: 'I’m going to live in Seoul next year.', options: ['살 거예요', '살을 거예요', '사를 거예요'], answer: 0, why: 'ㄹ stems just add 거예요: 살 거예요.' },
      { type: 'mcq', prompt: '제가 ＿＿!', promptEn: '“I’ll do it!” (offering, to the person you’re talking to)', options: ['할게요', '할 거예요', '했어요'], answer: 0, contrast: true, why: 'An offer to the listener is -(으)ㄹ게요; 할 거예요 just reports a plan.' },
      { type: 'transform', prompt: '공부해요.', instruction: 'Make it a plan: “I’m going to study.”', accept: ['공부할 거예요.'], why: '하다 → 할 거예요.' },
    ],
    pretest: { en: 'What are you going to do this weekend?', accept: ['주말에 뭐 할 거예요?', '이번 주말에 뭐 할 거예요?'] },
    sayPrompts: [
      { ja: '이번 주말에 뭐 할 거예요?', en: 'Say three things you’re going to do this weekend.' },
      { ja: '내년에 뭐 하고 싶어요?', en: 'Talk about a trip or plan you have for next year.' },
    ],
    detect: {
      uses: ['[가-힣]\\s?(거예요|거야|겁니다|거에요)'],
      mistakes: [
        { re: '꺼예요', note: 'It’s pronounced 꺼, but written 거예요.', sample: '내일 갈 꺼예요.' },
        { re: '거에요', note: 'The standard spelling is 거예요.', sample: '내일 갈 거에요.' },
      ],
    },
  }),
  P({
    id: 'an', order: 1300, title: '안 + 동사',
    meaning: 'don’t / doesn’t / not — everyday negation',
    formation: {
      rule: '안 + verb / adjective: 안 가요, 안 매워요 · noun + 하다 verbs: noun + 안 해요 (공부 안 해요) · longer form: stem + 지 않아요',
      examples: [{ from: '가다', to: '안 가요' }, { from: '먹다', to: '안 먹어요' }, { from: '공부하다', to: '공부 안 해요' }, { from: '맵다', to: '안 매워요' }],
    },
    explanation: {
      en: 'Put 안 right before a verb or adjective to say “don’t / not”: 안 가요, 안 매워요. With 하다 verbs built on a noun, 안 goes before 해요: 공부 안 해요 (not 안 공부해요). The longer -지 않아요 means the same and sounds a little more careful: 맵지 않아요. 안 is about choice or fact; if you CAN’T, use 못 (next lesson).',
    },
    contrasts: [
      { pattern: '못', meaning: 'can’t', note: '안 가요 = I’m not going (choice). 못 가요 = I can’t go.' },
      { pattern: '아니에요', meaning: 'is not (nouns)', note: 'Nouns: 학생이 아니에요, not 안 학생이에요.' },
    ],
    examples: [
      { ja: '저는 고기를 안 먹어요.', en: 'I don’t eat meat.' },
      { ja: '이거 안 매워요?', en: 'Isn’t this spicy?' },
      { ja: '요즘 운동 안 해요.', en: 'I’m not working out these days.' },
      { ja: '생각보다 안 비싸요.', en: 'It’s not as expensive as I thought.' },
    ],
    checks: [
      { type: 'mcq', prompt: '저는 커피를 ＿＿.', promptEn: 'I don’t drink coffee.', options: ['안 마셔요', '마셔 안 해요', '안이 마셔요'], answer: 0, why: '안 goes right before the verb.' },
      { type: 'mcq', prompt: '주말에는 ＿＿.', promptEn: 'I don’t study at weekends.', options: ['공부 안 해요', '안 공부해요', '공부하 안요'], answer: 0, why: 'With noun + 하다, 안 comes before 해요.' },
      { type: 'fill', prompt: '이 김치 ＿＿ 매워요. 드셔 보세요.', promptEn: 'This kimchi isn’t spicy. Try some.', accept: ['안'], why: '안 + adjective.' },
      { type: 'fill', prompt: '저는 아침을 ＿＿ 먹어요.', promptEn: 'I don’t eat breakfast.', accept: ['안'], why: '안 right before the verb.' },
      { type: 'mcq', prompt: '내일은 일이 있어서 ＿＿ 가요.', promptEn: 'I can’t go tomorrow — I have work.', options: ['안', '못', '없'], answer: 1, contrast: true, why: 'Circumstances stop you → 못 (can’t), not 안 (won’t).' },
      { type: 'transform', prompt: '비싸요.', instruction: 'Make it negative: “It’s not expensive.”', accept: ['안 비싸요.', '비싸지 않아요.'], why: '안 + 비싸요, or the longer 비싸지 않아요.' },
    ],
    pretest: { en: 'I don’t eat meat.', accept: ['저는 고기를 안 먹어요.', '고기 안 먹어요.', '저는 고기 안 먹어요.', '고기를 안 먹어요.', '고기를 먹지 않아요.'] },
    sayPrompts: [
      { ja: '안 좋아하는 음식 있어요?', en: 'Say two foods you don’t eat and one thing you don’t do at weekends.' },
      { ja: '요즘 뭐 안 해요?', en: 'Say three things you don’t do these days (운동 안 해요…).' },
    ],
    detect: {
      uses: ['안\\s[가-힣]', '지\\s?않아'],
      mistakes: [
        { re: '안\\s(공부|운동|요리|청소|숙제|연락|전화|일)해', note: 'With noun + 하다, 안 goes before 해: 공부 안 해요.', sample: '저는 안 공부해요.' },
      ],
    },
  }),
  P({
    id: 'mot', order: 1400, title: '못 + 동사',
    meaning: 'can’t — because of ability or circumstances',
    formation: {
      rule: '못 + verb: 못 가요 · noun + 못 해요 (운전 못 해요) · 못하다 (one word) = to be bad at · sound: 못 먹어요 → [몬머거요]',
      examples: [{ from: '가다', to: '못 가요' }, { from: '먹다', to: '못 먹어요' }, { from: '운전하다', to: '운전 못 해요' }, { from: '자다', to: '못 잤어요' }],
    },
    explanation: {
      en: '못 says you CAN’T — because of ability or circumstances, not choice. Put it right before the verb: 못 가요 (I can’t go), 못 먹어요 (I can’t eat it). With noun + 하다 it goes before 해요: 운전 못 해요. Written as one word, 못하다 means “to be bad at”: 저 노래 진짜 못해요. Listen for the sound change: 못 먹어요 is said [몬머거요] (비음화).',
    },
    contrasts: [
      { pattern: '안', meaning: 'don’t (choice / fact)', note: '고기 안 먹어요 (I don’t eat meat) vs 매운 거 못 먹어요 (I can’t handle spicy food).' },
      { pattern: '-(으)ㄹ 수 없어요', meaning: 'cannot (more formal / emphatic)', note: 'Same idea, heavier.' },
    ],
    examples: [
      { ja: '저는 매운 거 못 먹어요.', en: 'I can’t eat spicy food.' },
      { ja: '미안해요, 오늘은 못 가요.', en: 'Sorry, I can’t make it today.' },
      { ja: '어젯밤에 잠을 못 잤어요.', en: 'I couldn’t sleep last night.' },
      { ja: '한국어 아직 잘 못해요.', en: 'I’m not good at Korean yet.' },
    ],
    checks: [
      { type: 'mcq', prompt: '매운 거 ＿＿.', promptEn: 'I can’t eat spicy food.', options: ['못 먹어요', '먹어 못해요', '못이 먹어요'], answer: 0, why: '못 goes right before the verb.' },
      { type: 'fill', prompt: '어제 너무 바빠서 숙제를 ＿＿ 했어요.', promptEn: 'I was so busy yesterday I couldn’t do my homework.', accept: ['못'], why: 'Circumstances stopped you → 못.' },
      { type: 'fill', prompt: '어젯밤에 잠을 ＿＿ 잤어요.', promptEn: 'I couldn’t sleep last night.', accept: ['못'], why: 'You tried but couldn’t → 못.' },
      { type: 'mcq', prompt: '저는 술을 ＿＿ 마셔요.', promptEn: 'I don’t drink alcohol (my choice).', options: ['안', '못', '없'], answer: 0, contrast: true, why: 'A choice → 안. 못 would mean you’re unable to.' },
      { type: 'mcq', prompt: '저는 ＿＿.', promptEn: 'I can’t swim.', options: ['수영 못 해요', '못 수영해요', '수영 안 못해요'], answer: 0, why: 'Noun + 하다: 못 goes before 해요.' },
      { type: 'transform', prompt: '내일 가요.', instruction: '“I can’t go tomorrow.”', accept: ['내일 못 가요.', '내일은 못 가요.'], why: '못 + 가요.' },
    ],
    pretest: { en: 'Sorry, I can’t go today.', accept: ['미안해요, 오늘 못 가요.', '죄송해요, 오늘 못 가요.', '미안해요, 오늘은 못 가요.', '죄송해요, 오늘은 못 가요.'] },
    sayPrompts: [
      { ja: '못 먹는 음식 있어요?', en: 'Say one food you can’t eat and one thing you can’t do well.' },
      { ja: '토요일에 같이 놀아요!', en: 'Your friend invites you out on Saturday. Say sorry, you can’t, and give a short reason.' },
    ],
    detect: {
      uses: ['못\\s?[가-힣]', '지\\s?못'],
      mistakes: [
        { re: '못\\s(공부|운동|운전|수영|요리)해', note: 'Noun + 하다: 운전 못 해요.', sample: '저는 못 운전해요.' },
      ],
    },
  }),
  P({
    id: 'go-sipeoyo', order: 1500, title: '-고 싶어요',
    meaning: 'I want to (do)',
    formation: {
      rule: 'verb stem + 고 싶어요 · no sound changes · past: 고 싶었어요 · about someone else: 고 싶어해요',
      examples: [{ from: '가다', to: '가고 싶어요' }, { from: '먹다', to: '먹고 싶어요' }, { from: '쉬다', to: '쉬고 싶어요' }, { from: '하다', to: '하고 싶어요' }],
    },
    explanation: {
      en: '-고 싶어요 = “I want to …”. Add it to any verb stem — no sound rules to worry about: 먹고 싶어요, 가고 싶어요. As a question it asks what the listener wants: 뭐 먹고 싶어요? It goes on verbs; to want a thing, say …갖고 싶어요 (I want to have…). For someone else’s wishes Korean prefers -고 싶어해요: 동생이 한국에 가고 싶어해요. It works like Japanese 〜たい.',
    },
    contrasts: [
      { pattern: '-(으)ㄹ 거예요', meaning: 'going to (a plan)', note: '가고 싶어요 = I’d like to go; 갈 거예요 = I’m going to go.' },
      { pattern: '-아 / 어야 해요', meaning: 'have to', note: '가고 싶어요 (want) vs 가야 해요 (must).' },
    ],
    examples: [
      { ja: '배고파요. 떡볶이 먹고 싶어요.', en: 'I’m hungry. I want tteokbokki.' },
      { ja: '언젠가 제주도에 가고 싶어요.', en: 'I want to go to Jeju someday.' },
      { ja: '오늘은 그냥 집에서 쉬고 싶어요.', en: 'Today I just want to rest at home.' },
      { ja: '뭐 하고 싶어요?', en: 'What do you want to do?' },
    ],
    checks: [
      { type: 'mcq', prompt: '한국에 ＿＿.', promptEn: 'I want to go to Korea.', options: ['가고 싶어요', '가 싶어요', '가고 싶아요'], answer: 0, why: 'Stem + 고 싶어요.' },
      { type: 'fill', prompt: '피곤해요. 집에서 ＿＿ 싶어요. (쉬다)', promptEn: 'I’m tired. I want to rest at home.', accept: ['쉬고'], why: '쉬 + 고 싶어요.' },
      { type: 'fill', prompt: '뭐 ＿＿ 싶어요? (먹다)', promptEn: 'What do you want to eat?', accept: ['먹고'], why: '먹 + 고 싶어요.' },
      { type: 'mcq', prompt: '내일 시험이 있어서 오늘 공부＿＿.', promptEn: 'I have an exam tomorrow, so I have to study today.', options: ['해야 해요', '하고 싶어요', '할 수 있어요'], answer: 0, contrast: true, why: '“Have to” is -아/어야 해요; -고 싶어요 is “want to”.' },
      { type: 'transform', prompt: '영화를 봐요.', instruction: '“I want to watch a movie.”', accept: ['영화를 보고 싶어요.', '영화 보고 싶어요.'], why: '보 + 고 싶어요.' },
    ],
    pretest: { en: 'I want to eat tteokbokki.', accept: ['떡볶이 먹고 싶어요.', '떡볶이를 먹고 싶어요.'] },
    sayPrompts: [
      { ja: '한국에 가면 뭐 하고 싶어요?', en: 'Say three things you want to do in Korea.' },
      { ja: '오늘 저녁에 뭐 먹고 싶어요?', en: 'Say what you want to eat tonight, and what you don’t want to eat.' },
    ],
    detect: {
      uses: ['고\\s?싶'],
      mistakes: [
        { re: '(?!까|나|면)[\\uAC00-\\uACDF\\uACE1-\\uD7A3]\\s?싶어', note: 'Put 고 between the verb and 싶어요: 가고 싶어요.', sample: '한국에 가 싶어요.' },
      ],
    },
  }),
  P({
    id: 'euseyo', order: 1600, title: '-(으)세요',
    meaning: 'please do … · and asking about someone respectfully',
    formation: {
      rule: 'vowel stem + 세요 · consonant stem + 으세요 · ㄹ drops (살다 → 사세요) · special: 먹다/마시다 → 드세요, 자다 → 주무세요, 있다 → 계세요',
      examples: [{ from: '가다', to: '가세요' }, { from: '앉다', to: '앉으세요' }, { from: '오다', to: '오세요' }, { from: '살다', to: '사세요' }, { from: '먹다', to: '드세요' }],
    },
    explanation: {
      en: '-(으)세요 is the polite, respectful way to tell or invite someone to do something — and to ask about them respectfully: 어디 가세요? (Where are you off to?). You hear it from staff all day: 어서 오세요 (Welcome), 이쪽으로 오세요. Vowel stems add 세요, consonant stems 으세요, and a final ㄹ drops (살다 → 사세요). A few verbs have special forms: 드세요 (eat/drink), 주무세요 (sleep), 계세요 (stay). Use it about others, never yourself.',
    },
    contrasts: [
      { pattern: '-아 / 어 주세요', meaning: 'please do (for me)', note: '오세요 = please come (an invitation); 와 주세요 = please come (as a favour to me).' },
      { pattern: '-지 마세요', meaning: 'please don’t', note: '걱정하지 마세요 — don’t worry.' },
    ],
    examples: [
      { ja: '어서 오세요!', en: 'Welcome! (in shops and restaurants)' },
      { ja: '여기 앉으세요.', en: 'Please have a seat here.' },
      { ja: '많이 드세요.', en: 'Eat up! / Enjoy your meal.' },
      { ja: '주말 잘 보내세요!', en: 'Have a nice weekend!' },
      { ja: '어디 사세요?', en: 'Where do you live? (polite)' },
    ],
    checks: [
      { type: 'mcq', prompt: '여기 ＿＿. (앉다)', promptEn: 'Please have a seat here.', options: ['앉으세요', '앉세요', '앉아세요'], answer: 0, why: '앉 ends in a consonant → 으세요.' },
      { type: 'fill', prompt: '이쪽으로 ＿＿. (오다)', promptEn: 'This way, please.', accept: ['오세요'], why: '오 ends in a vowel → 세요.' },
      { type: 'mcq', prompt: '많이 ＿＿!', promptEn: 'Eat up! (to a guest)', options: ['드세요', '먹으세요', '먹세요'], answer: 0, why: 'For eating, the respectful verb is 드시다 → 드세요.' },
      { type: 'fill', prompt: '주말 잘 ＿＿! (보내다)', promptEn: 'Have a nice weekend!', accept: ['보내세요'], why: '보내 ends in a vowel → 세요.' },
      { type: 'mcq', prompt: '이리 ＿＿!', promptEn: 'To a close friend (반말): “Come here!”', options: ['와', '오세요', '와세요'], answer: 0, contrast: true, why: 'With close friends the 반말 form 와 is normal; -(으)세요 is for polite speech.' },
      { type: 'transform', prompt: '살다', instruction: 'Ask an older person respectfully: “Where do you live?”', accept: ['어디 사세요?', '어디에 사세요?', '어디에서 사세요?'], why: 'ㄹ drops before 세요: 사세요.' },
    ],
    pretest: { en: 'This way, please. (you’re staff, talking to a customer)', accept: ['이쪽으로 오세요.', '이쪽으로 와 주세요.'] },
    sayPrompts: [
      { ja: '손님이 왔어요.', en: 'A guest comes to your home: welcome them, ask them to sit, and tell them to eat a lot.' },
      { ja: '길을 알려 주세요.', en: 'Give someone directions to the station with two or three -(으)세요 instructions.' },
    ],
    detect: {
      uses: ['(세요|셔요|드세요|계세요|주무세요)'],
      mistakes: [
        { re: '(앉세요|읽세요|찾세요|입세요|씻세요|웃세요|받세요)', note: 'A stem ending in a consonant needs 으: 앉으세요, 읽으세요.', sample: '여기 앉세요.' },
        { re: '(살으세요|만들으세요|열으세요|알으세요)', note: 'ㄹ drops before 세요: 사세요, 만드세요.', sample: '어디 살으세요?' },
      ],
    },
  }),
  P({
    id: 'a-juseyo', order: 1700, title: '-아 / 어 주세요',
    meaning: 'please (do something for me) · N 주세요 = please give me N',
    formation: {
      rule: 'verb 아/어 form + 주세요 · noun + 주세요 (give me…) · gentler: -아/어 주시겠어요? / 주실 수 있어요? · add 좀 to soften',
      examples: [{ from: '하다', to: '해 주세요' }, { from: '기다리다', to: '기다려 주세요' }, { from: '찍다', to: '찍어 주세요' }, { from: '말하다', to: '말해 주세요' }],
    },
    explanation: {
      en: '주세요 on its own means “please give me”: 물 주세요, 이거 주세요. After a verb in its 아/어 form it asks someone to do something for you: 사진 좀 찍어 주세요 (Could you take a photo for me?). Adding 좀 (“a little”) softens almost any request — Koreans use it constantly. With strangers, -아/어 주시겠어요? or 주실 수 있어요? sounds gentler still.',
    },
    contrasts: [
      { pattern: '-(으)세요', meaning: 'please do (an instruction / invitation)', note: '앉으세요 — inviting someone to sit; 기다려 주세요 — asking them to wait for your sake.' },
      { pattern: '명사 + 주세요', meaning: 'give me (a thing)', note: 'Ordering: 아메리카노 주세요.' },
    ],
    examples: [
      { ja: '사진 좀 찍어 주세요.', en: 'Could you take a photo for me?' },
      { ja: '조금만 기다려 주세요.', en: 'Please wait just a moment.' },
      { ja: '천천히 말해 주세요.', en: 'Please speak slowly.' },
      { ja: '여기서 세워 주세요.', en: 'Please stop here. (in a taxi)' },
    ],
    checks: [
      { type: 'mcq', prompt: '다시 한번 ＿＿ 주세요. (말하다)', promptEn: 'Could you say that once more?', options: ['말해', '말하', '말하고'], answer: 0, why: '하다 → 해, then 주세요.' },
      { type: 'fill', prompt: '잠깐만 ＿＿ 주세요. (기다리다)', promptEn: 'Please wait a moment.', accept: ['기다려'], why: '기다리 + 어 → 기다려.' },
      { type: 'mcq', prompt: '사진 좀 ＿＿ 주시겠어요? (찍다)', promptEn: 'Would you mind taking a photo for us?', options: ['찍어', '찍아', '찍으'], answer: 0, why: '찍 has ㅣ → 어: 찍어.' },
      { type: 'fill', prompt: '오이는 ＿＿ 주세요. (빼다)', promptEn: 'No cucumber, please.', accept: ['빼'], why: '빼 + 어 merges into 빼.' },
      { type: 'mcq', prompt: '여기 ＿＿.', promptEn: 'Please have a seat here. (inviting a guest)', options: ['앉으세요', '앉아 주세요', '앉고 주세요'], answer: 0, contrast: true, why: 'An invitation is -(으)세요; 앉아 주세요 would be asking it as a favour.' },
      { type: 'transform', prompt: '천천히 말해요.', instruction: 'Ask someone: “Please speak slowly (for me).”', accept: ['천천히 말해 주세요.', '좀 천천히 말해 주세요.', '천천히 말씀해 주세요.'], why: '말해 + 주세요.' },
    ],
    pretest: { en: 'Could you take a photo for me, please?', accept: ['사진 좀 찍어 주세요.', '사진 좀 찍어 주시겠어요?', '사진 찍어 주세요.', '사진 좀 찍어 주실 수 있어요?'] },
    sayPrompts: [
      { ja: '택시에서', en: 'In a taxi: give the place, ask the driver to go a bit faster, then to stop here.' },
      { ja: '식당에서', en: 'At a restaurant: ask for water, a menu, and for them to leave out something you don’t eat.' },
    ],
    detect: {
      uses: ['[가-힣]\\s?주세요', '주시겠어요', '주실\\s?수'],
      mistakes: [
        { re: '하\\s주세요', note: '하다 → 해 주세요.', sample: '다시 말하 주세요.' },
        { re: '[가-힣]고\\s주세요', note: 'Use the 아/어 form before 주세요: 찍어 주세요, not 찍고 주세요.', sample: '사진 찍고 주세요.' },
      ],
    },
  }),
  P({
    id: 'go', order: 1800, title: '-고',
    meaning: 'and / and then — joining actions or descriptions',
    formation: {
      rule: 'verb / adjective stem + 고 + next clause · tense and politeness go on the last verb only · nouns use 하고 or (이)랑 instead',
      examples: [{ from: '먹다', to: '먹고' }, { from: '싸다', to: '싸고' }, { from: '씻다', to: '씻고' }, { from: '하다', to: '하고' }],
    },
    explanation: {
      en: '-고 links two actions or two descriptions: “and” or “and then”. 이 식당은 싸고 맛있어요 (cheap and tasty); 밥 먹고 영화 봤어요 (we ate and then watched a movie). The first verb stays as stem + 고; tense and politeness go on the final verb. It joins clauses — to join nouns (“coffee and cake”) use 하고 or (이)랑. For Japanese speakers it covers much of 〜て / 〜くて.',
    },
    contrasts: [
      { pattern: '-지만', meaning: 'but', note: '싸지만 맛없어요 — cheap, but not good.' },
      { pattern: '-아 / 어서', meaning: 'so / because; and then (tightly linked)', note: '배고파서 먹었어요 — the first part causes the second.' },
      { pattern: '하고 / (이)랑', meaning: 'and (nouns)', note: '커피하고 케이크.' },
    ],
    examples: [
      { ja: '이 식당은 싸고 맛있어요.', en: 'This restaurant is cheap and good.' },
      { ja: '숙제하고 잘 거예요.', en: 'I’m going to do my homework and then sleep.' },
      { ja: '주말에 친구 만나고 쇼핑했어요.', en: 'At the weekend I met a friend and went shopping.' },
      { ja: '씻고 바로 잤어요.', en: 'I washed up and went straight to bed.' },
    ],
    checks: [
      { type: 'mcq', prompt: '이 카페는 커피가 ＿＿ 조용해요. (맛있다)', promptEn: 'This café has good coffee and it’s quiet.', options: ['맛있고', '맛있어고', '맛있었고요'], answer: 0, why: 'Stem + 고: 맛있고.' },
      { type: 'fill', prompt: '밥 ＿＿ 커피 마셔요. (먹다)', promptEn: 'Let’s eat and then have coffee.', accept: ['먹고'], why: '먹 + 고; the final verb carries 해요.' },
      { type: 'mcq', prompt: '＿＿ 맛없어요.', promptEn: 'It’s cheap but not tasty.', options: ['싸지만', '싸고', '싸서'], answer: 0, contrast: true, why: 'A contrast (“but”) → -지만.' },
      { type: 'fill', prompt: '숙제＿＿ 잘 거예요.', promptEn: 'I’m going to do my homework and then go to bed.', accept: ['하고'], why: '숙제하 + 고; the future goes on the last verb.' },
      { type: 'mcq', prompt: '어제 ＿＿ 잤어요.', promptEn: 'Yesterday I showered and went to sleep.', options: ['씻고', '씻었고요', '씻어고'], answer: 0, why: 'Stem + 고; the past goes on 잤어요.' },
      { type: 'transform', prompt: '숙제해요. 그리고 자요.', instruction: 'Join them with -고: “I do my homework and then sleep.”', accept: ['숙제하고 자요.', '숙제하고 잘 거예요.'], why: '숙제하 + 고 + 자요.' },
    ],
    pretest: { en: 'This restaurant is cheap and tasty.', accept: ['이 식당은 싸고 맛있어요.', '여기 싸고 맛있어요.', '이 식당 싸고 맛있어요.'] },
    sayPrompts: [
      { ja: '어제 뭐 했어요?', en: 'Say what you did yesterday in ONE sentence that links three actions with -고.' },
      { ja: '좋아하는 카페를 소개해 주세요.', en: 'Describe a favourite place with two adjectives joined by -고.' },
    ],
    detect: {
      uses: ['[가-힣]고\\s(?!싶|있|계)'],
      mistakes: [
        { re: '(?<=[가-힣])(아고|어고)\\s', note: '-고 goes straight on the stem: 먹고, not 먹어고.', sample: '밥 먹어고 잤어요.' },
      ],
    },
  }),
  P({
    id: 'jiman', order: 1900, title: '-지만',
    meaning: 'but / although',
    formation: {
      rule: 'stem + 지만 · past: 았/었지만 (먹었지만) · nouns: 이지만 after a consonant, 지만 after a vowel',
      examples: [{ from: '비싸다', to: '비싸지만' }, { from: '맛있다', to: '맛있지만' }, { from: '어렵다', to: '어렵지만' }, { from: '공부했다', to: '공부했지만' }],
    },
    explanation: {
      en: '-지만 means “but / although”: 비싸지만 맛있어요 (it’s pricey, but good). Attach it straight to the stem; for the past add it after 았/었 (먹었지만). In conversation you’ll also hear two separate sentences joined by 근데 (“but”) — 비싸요. 근데 맛있어요. — and the softer -는데. -지만 is the clear, simple one to start with.',
    },
    contrasts: [
      { pattern: '-고', meaning: 'and', note: '싸고 맛있어요 — two things that go together.' },
      { pattern: '근데', meaning: 'but / by the way (starts a sentence)', note: 'Very common in speech.' },
    ],
    examples: [
      { ja: '한국어는 어렵지만 재미있어요.', en: 'Korean is hard but fun.' },
      { ja: '비싸지만 진짜 맛있어요.', en: 'It’s expensive, but it’s really good.' },
      { ja: '가고 싶지만 시간이 없어요.', en: 'I’d like to go, but I don’t have time.' },
      { ja: '피곤하지만 괜찮아요.', en: 'I’m tired, but I’m okay.' },
    ],
    checks: [
      { type: 'mcq', prompt: '김치는 ＿＿ 맛있어요. (맵다)', promptEn: 'Kimchi is spicy but tasty.', options: ['맵지만', '매워지만', '맵고만'], answer: 0, why: '-지만 goes straight on the stem: 맵지만.' },
      { type: 'fill', prompt: '가고 ＿＿ 시간이 없어요. (싶다)', promptEn: 'I’d like to go, but I don’t have time.', accept: ['싶지만'], why: '싶 + 지만.' },
      { type: 'mcq', prompt: '＿＿ 맛있어요.', promptEn: 'It’s cheap and tasty.', options: ['싸고', '싸지만', '싸서만'], answer: 0, contrast: true, why: 'Two things that go together → -고.' },
      { type: 'fill', prompt: '어제 열심히 ＿＿ 시험이 어려웠어요. (공부하다 → 과거)', promptEn: 'I studied hard yesterday, but the exam was hard.', accept: ['공부했지만'], why: 'Past + 지만: 공부했지만.' },
      { type: 'transform', prompt: '한국어는 어려워요. 재미있어요.', instruction: 'Join with -지만: “Korean is hard but fun.”', accept: ['한국어는 어렵지만 재미있어요.'], why: '어렵 + 지만.' },
    ],
    pretest: { en: 'It’s expensive, but it’s delicious.', accept: ['비싸지만 맛있어요.', '비싸지만 진짜 맛있어요.', '좀 비싸지만 맛있어요.'] },
    sayPrompts: [
      { ja: '한국어 공부 어때요?', en: 'Say one hard thing and one fun thing about learning Korean, joined with -지만.' },
      { ja: '사는 동네 어때요?', en: 'Describe your town: one good point and one bad point with -지만.' },
    ],
    detect: {
      uses: ['지만'],
      mistakes: [
        { re: '(워지만|(먹|있|없|읽|입|찍|씻|늦|웃|맛있|재미있)어지만|(좋|많|괜찮|작|받|살|알|앉|놀)아지만)', note: '-지만 goes on the stem: 맵지만, not 매워지만.', sample: '매워지만 맛있어요.' },
      ],
    },
  }),
  P({
    id: 'su-isseoyo', order: 2000, title: '-(으)ㄹ 수 있어요 / 없어요',
    meaning: 'can / can’t (be able to)',
    formation: {
      rule: 'vowel stem + ㄹ 수 있어요 · consonant stem + 을 수 있어요 · ㄹ stems add 수 있어요 (만들 수 있어요) · negative: 수 없어요 · said [ㄹ 쑤]',
      examples: [{ from: '하다', to: '할 수 있어요' }, { from: '먹다', to: '먹을 수 있어요' }, { from: '가다', to: '갈 수 없어요' }, { from: '만들다', to: '만들 수 있어요' }],
    },
    explanation: {
      en: '-(으)ㄹ 수 있어요 = “can”, -(으)ㄹ 수 없어요 = “can’t”. Add ㄹ after a vowel (갈 수 있어요), 을 after a consonant (먹을 수 있어요). It also makes polite requests: 좀 도와주실 수 있어요? In everyday talk “can’t” is usually just 못 — 오늘 못 가요 sounds more natural than 갈 수 없어요, which is heavier. For skills, people also say -(으)ㄹ 줄 알아요: 운전할 줄 알아요.',
    },
    contrasts: [
      { pattern: '못', meaning: 'can’t (everyday)', note: '오늘 못 가요 is the usual way to decline.' },
      { pattern: '-아 / 어도 돼요', meaning: 'may (permission)', note: '여기 앉아도 돼요? — Is it okay if I sit here?' },
    ],
    examples: [
      { ja: '한국어 조금 할 수 있어요.', en: 'I can speak a little Korean.' },
      { ja: '매운 음식 먹을 수 있어요?', en: 'Can you eat spicy food?' },
      { ja: '카드로 계산할 수 있어요?', en: 'Can I pay by card?' },
      { ja: '좀 도와주실 수 있어요?', en: 'Could you help me?' },
    ],
    checks: [
      { type: 'mcq', prompt: '김치 ＿＿ 있어요? (먹다)', promptEn: 'Can you eat kimchi?', options: ['먹을 수', '먹 수', '먹는 수'], answer: 0, why: '먹 ends in a consonant → 을 수.' },
      { type: 'fill', prompt: '저 운전＿＿ 수 있어요.', promptEn: 'I can drive.', accept: ['할'], why: '하다 → 할 수 있어요.' },
      { type: 'fill', prompt: '여기서 사진 ＿＿ 수 있어요? (찍다)', promptEn: 'Can I take photos here?', accept: ['찍을'], why: '찍 ends in a consonant → 을 수.' },
      { type: 'mcq', prompt: '여기서 표를 ＿＿ 수 있어요? (사다)', promptEn: 'Can I buy a ticket here?', options: ['살', '사을', '삼'], answer: 0, why: '사 ends in a vowel → ㄹ 수: 살 수.' },
      { type: 'mcq', prompt: '여기 ＿＿?', promptEn: 'Is it okay if I sit here? (asking permission)', options: ['앉아도 돼요', '앉을 수 없어요', '앉고 싶어해요'], answer: 0, contrast: true, why: 'Permission (“may I?”) is -아/어도 돼요.' },
      { type: 'transform', prompt: '한국어를 해요.', instruction: '“I can speak Korean (a little).”', accept: ['한국어를 할 수 있어요.', '한국어 조금 할 수 있어요.', '한국어를 조금 할 수 있어요.', '한국어 할 수 있어요.'], why: '하다 → 할 수 있어요.' },
    ],
    pretest: { en: 'Can I pay by card?', accept: ['카드로 계산할 수 있어요?', '카드로 결제할 수 있어요?'] },
    sayPrompts: [
      { ja: '뭐 할 수 있어요?', en: 'Say three things you can do and one you can’t (…ㄹ/을 수 있어요 / 없어요).' },
      { ja: '가게에서', en: 'At a shop: ask if you can pay by card, try something on, and get it gift-wrapped (포장).' },
    ],
    detect: {
      uses: ['수\\s?(있어|없어|있습|없습|있을|없을)'],
      mistakes: [
        { re: '[가-힣]는\\s수\\s(있|없)', note: 'Use ㄹ/을 before 수: 먹을 수 있어요, not 먹는 수.', sample: '김치 먹는 수 있어요.' },
      ],
    },
  }),
  P({
    id: 'aya-haeyo', order: 2100, title: '-아 / 어야 해요',
    meaning: 'have to / must',
    formation: {
      rule: 'verb 아/어 form + 야 해요 (or 야 돼요 — just as common in speech) · 하다 → 해야 해요 · past: 야 했어요',
      examples: [{ from: '가다', to: '가야 해요' }, { from: '먹다', to: '먹어야 해요' }, { from: '공부하다', to: '공부해야 해요' }, { from: '일어나다', to: '일어나야 돼요' }],
    },
    explanation: {
      en: '-아/어야 해요 = “have to / must”. Take the 아/어 form you already know (가, 먹어, 해) and add 야 해요: 가야 해요, 먹어야 해요, 공부해야 해요. In speech -아/어야 돼요 is equally common and means the same. For “don’t have to”, say 안 -아/어도 돼요: 안 가도 돼요 (you don’t have to go).',
    },
    contrasts: [
      { pattern: '-고 싶어요', meaning: 'want to', note: '가고 싶어요 (I want to go) vs 가야 해요 (I have to go).' },
      { pattern: '-아 / 어도 돼요', meaning: 'may / it’s okay to', note: '안 가도 돼요 = you don’t have to go.' },
    ],
    examples: [
      { ja: '저 이제 가야 해요.', en: 'I have to go now.' },
      { ja: '내일 일찍 일어나야 돼요.', en: 'I have to get up early tomorrow.' },
      { ja: '여기서 갈아타야 해요?', en: 'Do I have to change here?' },
      { ja: '오늘까지 숙제를 내야 해요.', en: 'I have to hand in my homework by today.' },
    ],
    checks: [
      { type: 'mcq', prompt: '내일 시험이 있어서 ＿＿ 해요. (공부하다)', promptEn: 'I have an exam tomorrow, so I have to study.', options: ['공부해야', '공부하야', '공부해고'], answer: 0, why: '하다 → 해 + 야 해요.' },
      { type: 'fill', prompt: '저 이제 ＿＿ 해요. (가다)', promptEn: 'I have to go now.', accept: ['가야'], why: '가 + 야 해요.' },
      { type: 'fill', prompt: '오늘까지 숙제를 ＿＿ 해요. (내다)', promptEn: 'I have to hand in my homework by today.', accept: ['내야'], why: '내 + 어 merges into 내, then 야 해요.' },
      { type: 'mcq', prompt: '약을 ＿＿ 돼요. (먹다)', promptEn: 'I have to take my medicine.', options: ['먹어야', '먹아야', '먹야'], answer: 0, why: '먹 → 먹어, then 야 돼요.' },
      { type: 'mcq', prompt: '내일은 안 ＿＿.', promptEn: 'You don’t have to come tomorrow.', options: ['와도 돼요', '와야 해요', '오고 싶어요'], answer: 0, contrast: true, why: '“Don’t have to” is 안 -아/어도 돼요.' },
      { type: 'transform', prompt: '일찍 일어나요.', instruction: '“I have to get up early.”', accept: ['일찍 일어나야 해요.', '일찍 일어나야 돼요.'], why: '일어나 + 야 해요.' },
    ],
    pretest: { en: 'I have to go now.', accept: ['이제 가야 해요.', '저 이제 가야 해요.', '지금 가야 해요.', '이제 가야 돼요.', '저 가야 돼요.', '저 가야 해요.'] },
    sayPrompts: [
      { ja: '이번 주에 뭐 해야 해요?', en: 'Say three things you have to do this week.' },
      { ja: '한국 여행 전에', en: 'Say what you have to do before a trip to Korea (book, pack, buy…).' },
    ],
    detect: {
      uses: ['야\\s?(해|돼|했|됐|합니다|됩니다)'],
      mistakes: [
        { re: '하야\\s?(해|돼)', note: '하다 → 해야 해요.', sample: '공부하야 해요.' },
      ],
    },
  }),
  P({
    id: 'eulkkayo', order: 2200, title: '-(으)ㄹ까요?',
    meaning: 'shall we…? / shall I…? — suggesting and offering',
    formation: {
      rule: 'vowel stem + ㄹ까요? · consonant stem + 을까요? · ㄹ stems add 까요? (만들까요?)',
      examples: [{ from: '가다', to: '갈까요?' }, { from: '먹다', to: '먹을까요?' }, { from: '하다', to: '할까요?' }, { from: '열다', to: '열까요?' }],
    },
    explanation: {
      en: '-(으)ㄹ까요? makes a suggestion or offer: “Shall we…? / Shall I…?” — 같이 갈까요? (Shall we go together?), 창문 열까요? (Shall I open the window?). It also wonders aloud: 내일 비 올까요? (Do you think it’ll rain?). Answer a suggestion with 좋아요! or the 해요 form (네, 같이 가요!); answer “Shall I?” with 네, -아/어 주세요.',
    },
    contrasts: [
      { pattern: '-(으)ㄹ래요?', meaning: 'do you want to…? (asking their wish)', note: '뭐 먹을래요? — What do you feel like eating?' },
      { pattern: '-아 / 어요', meaning: 'let’s (the plain 해요 form)', note: '같이 가요! — Let’s go together!' },
    ],
    examples: [
      { ja: '점심 같이 먹을까요?', en: 'Shall we have lunch together?' },
      { ja: '몇 시에 만날까요?', en: 'What time shall we meet?' },
      { ja: '커피 한잔할까요?', en: 'Shall we grab a coffee?' },
      { ja: '제가 도와드릴까요?', en: 'Shall I help you?' },
    ],
    checks: [
      { type: 'mcq', prompt: '주말에 같이 영화 ＿＿? (보다)', promptEn: 'Shall we see a movie together this weekend?', options: ['볼까요', '보을까요', '봘까요'], answer: 0, why: '보 ends in a vowel → ㄹ까요: 볼까요.' },
      { type: 'fill', prompt: '점심 뭐 ＿＿? (먹다)', promptEn: 'What shall we have for lunch?', accept: ['먹을까요'], why: '먹 ends in a consonant → 을까요.' },
      { type: 'fill', prompt: '몇 시에 ＿＿? (만나다)', promptEn: 'What time shall we meet?', accept: ['만날까요'], why: '만나 ends in a vowel → ㄹ까요.' },
      { type: 'mcq', prompt: '창문 ＿＿? (열다)', promptEn: 'Shall I open the window?', options: ['열까요', '열을까요', '여을까요'], answer: 0, why: 'ㄹ stems just add 까요.' },
      { type: 'mcq', prompt: '뭐 ＿＿?', promptEn: 'What do YOU feel like drinking?', options: ['마실래요', '마셨어요', '마셔야 해요'], answer: 0, contrast: true, why: 'Asking what the other person wants → -(으)ㄹ래요?' },
      { type: 'transform', prompt: '같이 가요.', instruction: 'Turn it into a suggestion question: “Shall we go together?”', accept: ['같이 갈까요?'], why: '가 + ㄹ까요.' },
    ],
    pretest: { en: 'Shall we have lunch together?', accept: ['점심 같이 먹을까요?', '같이 점심 먹을까요?'] },
    sayPrompts: [
      { ja: '친구랑 주말 계획', en: 'Make plans with a friend: suggest a place, a time and something to eat, all with -(으)ㄹ까요?' },
      { ja: '선생님 가방이 무거워 보여요.', en: 'Offer to help your teacher carry something.' },
    ],
    detect: {
      uses: ['[가-힣]까요'],
      mistakes: [
        { re: '(가을까요|하을까요|보을까요|오을까요)', note: 'After a vowel, just add ㄹ까요: 갈까요, 할까요.', sample: '같이 가을까요?' },
      ],
    },
  }),
  P({
    id: 'aseo', order: 2300, title: '-아 / 어서',
    meaning: 'because / so — giving a reason (also “and then”)',
    formation: {
      rule: 'verb / adjective 아/어 form + 서 · 하다 → 해서 · no past tense before 서 (바빠서, not 바빴어서) · not before commands or suggestions',
      examples: [{ from: '바쁘다', to: '바빠서' }, { from: '늦다', to: '늦어서' }, { from: '피곤하다', to: '피곤해서' }, { from: '맛있다', to: '맛있어서' }],
    },
    explanation: {
      en: '-아/어서 gives a reason and is the go-to “because / so” in daily talk: 늦어서 죄송해요 (Sorry I’m late — lit. being late, sorry). Use the 아/어 form + 서. Tense lives on the last verb only, so even about the past say 바빠서 못 갔어요. Apologies and thanks love it: 도와줘서 고마워요. It can’t lead into a command or suggestion — that needs -(으)니까. It can also mean “and then” for linked actions: 친구를 만나서 밥 먹었어요.',
    },
    contrasts: [
      { pattern: '-(으)니까', meaning: 'because (before a request / suggestion)', note: '비가 오니까 우산 가져가세요.' },
      { pattern: '-고', meaning: 'and (separate steps)', note: '먹고 자요 — eat, then sleep; no cause.' },
    ],
    examples: [
      { ja: '늦어서 죄송해요.', en: 'Sorry I’m late.' },
      { ja: '너무 피곤해서 일찍 잤어요.', en: 'I was so tired I went to bed early.' },
      { ja: '도와줘서 고마워요.', en: 'Thanks for helping me.' },
      { ja: '시간이 없어서 못 갔어요.', en: 'I didn’t have time, so I couldn’t go.' },
    ],
    checks: [
      { type: 'mcq', prompt: '＿＿ 죄송해요. (늦다)', promptEn: 'Sorry I’m late.', options: ['늦어서', '늦었어서', '늦고'], answer: 0, why: '늦 + 어서; no past before 서.' },
      { type: 'fill', prompt: '너무 ＿＿ 일찍 잤어요. (피곤하다)', promptEn: 'I was so tired I went to bed early.', accept: ['피곤해서'], why: '하다 → 해서.' },
      { type: 'fill', prompt: '＿＿ 라면을 먹었어요. (배고프다)', promptEn: 'I was hungry, so I had ramyeon.', accept: ['배고파서'], why: '배고프 → 배고파 (ㅡ drops) + 서.' },
      { type: 'mcq', prompt: '어제 ＿＿ 못 갔어요. (바쁘다)', promptEn: 'I was busy yesterday, so I couldn’t go.', options: ['바빠서', '바빴어서', '바쁘서'], answer: 0, why: '바쁘 → 바빠 (ㅡ drops), + 서; the past goes on 갔어요.' },
      { type: 'mcq', prompt: '비가 ＿＿ 우산 가져가세요.', promptEn: 'It’s raining, so take an umbrella.', options: ['오니까', '와서', '오고'], answer: 0, contrast: true, why: 'Before a request (가져가세요) use -(으)니까, not -아/어서.' },
      { type: 'transform', prompt: '도와줬어요. 고마워요.', instruction: 'Join with -아/어서: “Thanks for helping me.”', accept: ['도와줘서 고마워요.', '도와줘서 감사해요.', '도와주셔서 감사합니다.', '도와주셔서 고마워요.'], why: '도와줘 + 서 + 고마워요.' },
    ],
    pretest: { en: 'Sorry I’m late.', accept: ['늦어서 죄송해요.', '늦어서 미안해요.', '늦어서 죄송합니다.'] },
    sayPrompts: [
      { ja: '왜 한국어를 공부해요?', en: 'Give a reason you’re learning Korean with -아/어서.' },
      { ja: '어제 왜 안 왔어요?', en: 'Your friend asks why you didn’t come yesterday. Apologise and explain with -아/어서.' },
    ],
    detect: {
      uses: ['(아서|어서|해서|워서|와서|러서|라서|빠서|파서|뻐서|퍼서|가서|나서|봐서|줘서|셔서|려서|져서|써서|돼서|내서|커서)'],
      mistakes: [
        { re: '(았어서|었어서|했어서|[갔봤왔줬셨났랐섰냈됐썼웠렸빴팠뻤]어서)', note: 'No past tense before -서: 바빠서 못 갔어요.', sample: '어제 바빴어서 못 갔어요.' },
      ],
    },
  }),
  P({
    id: 'go-isseoyo', order: 2400, title: '-고 있어요',
    meaning: 'am / is …ing — an action in progress',
    formation: {
      rule: 'verb stem + 고 있어요 · past: 고 있었어요 · respectful: 고 계세요',
      examples: [{ from: '하다', to: '하고 있어요' }, { from: '먹다', to: '먹고 있어요' }, { from: '기다리다', to: '기다리고 있어요' }, { from: '배우다', to: '배우고 있어요' }],
    },
    explanation: {
      en: '-고 있어요 = “am / is …ing”: an action happening right now (지금 밥 먹고 있어요), or something ongoing these days (요즘 한국어 배우고 있어요). Just add it to the stem. The plain present can also mean “am doing”, so -고 있어요 mainly stresses being in the middle of it. It’s also how you say what someone is wearing: 청바지를 입고 있어요.',
    },
    contrasts: [
      { pattern: '-아 / 어요', meaning: 'simple present', note: '요즘 운동해요 is fine; -고 있어요 stresses “in the middle of it”.' },
      { pattern: '-고 싶어요', meaning: 'want to', note: 'Same -고, different meaning.' },
    ],
    examples: [
      { ja: '지금 뭐 하고 있어요?', en: 'What are you doing right now?' },
      { ja: '버스 기다리고 있어요.', en: 'I’m waiting for the bus.' },
      { ja: '요즘 한국어 배우고 있어요.', en: 'I’m learning Korean these days.' },
      { ja: '그때 자고 있었어요.', en: 'I was asleep then.' },
    ],
    checks: [
      { type: 'mcq', prompt: '지금 버스를 ＿＿ 있어요. (기다리다)', promptEn: 'I’m waiting for the bus now.', options: ['기다리고', '기다려', '기다리서'], answer: 0, why: 'Stem + 고 있어요.' },
      { type: 'fill', prompt: '요즘 한국어를 ＿＿ 있어요. (배우다)', promptEn: 'I’m learning Korean these days.', accept: ['배우고'], why: '배우 + 고 있어요.' },
      { type: 'fill', prompt: '지금 뭐 ＿＿ 있어요? (하다)', promptEn: 'What are you doing right now?', accept: ['하고'], why: '하 + 고 있어요.' },
      { type: 'mcq', prompt: '그때 ＿＿.', promptEn: 'I was sleeping then.', options: ['자고 있었어요', '자고 있어요', '잤고 있어요'], answer: 0, why: 'The past goes on 있다: 자고 있었어요.' },
      { type: 'mcq', prompt: '너무 피곤해요. ＿＿.', promptEn: 'I’m so tired. I want to sleep.', options: ['자고 싶어요', '자고 있어요', '자고 있었어요'], answer: 0, contrast: true, why: '“Want to” is -고 싶어요.' },
      { type: 'transform', prompt: '지금 숙제해요.', instruction: '“I’m doing my homework right now.” (in progress)', accept: ['지금 숙제하고 있어요.'], why: '숙제하 + 고 있어요.' },
    ],
    pretest: { en: 'I’m waiting for the bus.', accept: ['버스 기다리고 있어요.', '버스를 기다리고 있어요.', '지금 버스 기다리고 있어요.'] },
    sayPrompts: [
      { ja: '지금 뭐 하고 있어요?', en: 'Say what you’re doing right now and what someone near you is doing.' },
      { ja: '요즘 뭐 배우고 있어요?', en: 'Talk about two things you’re working on these days.' },
    ],
    detect: {
      uses: ['고\\s?(있어|있었|있습|계세|계셨)'],
      mistakes: [
        { re: '(았|었|했|잤|갔|봤)고\\s있', note: 'Put the past on 있다: 자고 있었어요, not 잤고 있어요.', sample: '그때 잤고 있어요.' },
      ],
    },
  }),
  P({
    id: 'sino-numbers', order: 2500, title: '일, 이, 삼 (한자어 숫자)',
    meaning: 'numbers for money, minutes, dates, phone numbers, floors',
    formation: {
      rule: '일 1 · 이 2 · 삼 3 · 사 4 · 오 5 · 육 6 · 칠 7 · 팔 8 · 구 9 · 십 10 · 백 100 · 천 1,000 · 만 10,000 · build up: 이십삼 = 23 · 0 in phone numbers = 공',
      examples: [{ from: '15', to: '십오' }, { from: '3,000원', to: '삼천 원' }, { from: '6월', to: '유월' }, { from: '25분', to: '이십오 분' }, { from: '2층', to: '이 층' }],
    },
    explanation: {
      en: 'Korean has two number sets. The Sino-Korean set (일, 이, 삼…) is for things that are measured: prices, minutes, dates, phone numbers, floors and room numbers. Big numbers are built in order: 이십삼 (2-10-3 = 23). For 1,000 and 10,000 just say 천 and 만, not 일천 / 일만. Prices are counted in 만: 30,000원 = 삼만 원. Two months change their sound: 6월 = 유월, 10월 = 시월.',
    },
    contrasts: [
      { pattern: '하나, 둘, 셋', meaning: 'native numbers — counting things, hours, age', note: '세 시 이십 분 = 3:20 — native for the hour, Sino for minutes.' },
    ],
    examples: [
      { ja: '이거 오천 원이에요.', en: 'This is 5,000 won.' },
      { ja: '제 생일은 유월 십오 일이에요.', en: 'My birthday is June 15th.' },
      { ja: '화장실은 이 층에 있어요.', en: 'The restroom is on the second floor.' },
      { ja: '제 번호는 공일공 일이삼사 오육칠팔이에요.', en: 'My number is 010-1234-5678.' },
    ],
    checks: [
      { type: 'mcq', prompt: '이 커피는 ＿＿ 원이에요.', promptEn: 'This coffee is 4,500 won.', options: ['사천오백', '넷천오백', '사천다섯백'], answer: 0, why: 'Money uses Sino numbers: 사천오백.' },
      { type: 'fill', prompt: '＿＿ 분만 기다려 주세요.', promptEn: 'Please wait just ten minutes.', accept: ['십'], why: 'Minutes use Sino numbers: 십 분.' },
      { type: 'mcq', prompt: '제 생일은 ＿＿이에요.', promptEn: 'My birthday is in June.', options: ['유월', '육월', '여섯월'], answer: 0, why: 'June is irregular: 유월.' },
      { type: 'mcq', prompt: '지금 ＿＿ 시예요.', promptEn: 'It’s three o’clock.', options: ['세', '삼', '셋'], answer: 0, contrast: true, why: 'Hours use native numbers (세 시); minutes use Sino (삼 분).' },
      { type: 'fill', prompt: '방은 ＿＿ 층이에요.', promptEn: 'The room is on the 5th floor.', accept: ['오'], why: 'Floors use Sino numbers: 오 층.' },
      { type: 'transform', prompt: '20,000원', instruction: 'Say the price in Korean.', accept: ['이만 원', '이만 원이에요'], why: '2 × 만 = 이만 원.' },
    ],
    pretest: { en: 'It’s 15,000 won.', accept: ['만 오천 원이에요.', '만 오천 원입니다.'] },
    sayPrompts: [
      { ja: '생일이 언제예요?', en: 'Say your birthday (month and day) and your phone’s last four digits.' },
      { ja: '얼마예요?', en: 'Say the price of three things you bought recently in won.' },
    ],
    detect: {
      uses: ['(일|이|삼|사|오|육|칠|팔|구|십|백|천|만)\\s?(원|분|월|일|층)', '(유월|시월|공일공)'],
      mistakes: [
        { re: '(일만|일천)\\s?원', note: 'Just 만 원 and 천 원 — no 일 in front.', sample: '일만 원이에요.' },
        { re: '육월', note: 'June is 유월.', sample: '육월에 가요.' },
      ],
    },
  }),
  P({
    id: 'native-numbers', order: 2600, title: '하나, 둘, 셋 + 개 · 명 · 잔',
    meaning: 'counting things and people, hours, age',
    formation: {
      rule: '하나 1 · 둘 2 · 셋 3 · 넷 4 · 다섯 5 · 여섯 6 · 일곱 7 · 여덟 8 · 아홉 9 · 열 10 · 스물 20 · before a counter: 한, 두, 세, 네, 스무 · noun + number + counter: 커피 두 잔',
      examples: [{ from: '하나 + 개', to: '한 개' }, { from: '둘 + 명', to: '두 명' }, { from: '셋 + 시', to: '세 시' }, { from: '넷 + 잔', to: '네 잔' }, { from: '스물 + 살', to: '스무 살' }],
    },
    explanation: {
      en: 'Native Korean numbers count things: how many cups or people, the hour on the clock, your age. The order is noun + number + counter: 커피 두 잔 (two coffees), 학생 세 명. Before a counter, 1–4 and 20 shorten: 한 개, 두 명, 세 시, 네 잔, 스무 살. Native counters to know: 개 (things), 명 (people), 잔 (cups), 병 (bottles), 살 (age), 시 (o’clock), 번 (times). Staff say 몇 분이세요? (how many people, polite) — you answer with 명: 두 명이요.',
    },
    contrasts: [
      { pattern: '일, 이, 삼', meaning: 'Sino-Korean numbers — money, minutes, dates, floors', note: '두 시 삼십 분 = 2:30.' },
      { pattern: '분', meaning: 'polite counter for people', note: 'Staff use 분 about you; you use 명 about yourselves.' },
    ],
    examples: [
      { ja: '아메리카노 두 잔 주세요.', en: 'Two americanos, please.' },
      { ja: '몇 분이세요? — 세 명이요.', en: '“How many?” — “Three.”' },
      { ja: '지금 몇 시예요? — 한 시예요.', en: '“What time is it?” — “One o’clock.”' },
      { ja: '이거 하나 주세요.', en: 'One of these, please.' },
    ],
    checks: [
      { type: 'mcq', prompt: '아메리카노 ＿＿ 잔 주세요.', promptEn: 'Two americanos, please.', options: ['두', '둘', '이'], answer: 0, why: '둘 shortens to 두 before a counter.' },
      { type: 'fill', prompt: '사과 ＿＿ 개 주세요.', promptEn: 'Three apples, please.', accept: ['세'], why: '셋 shortens to 세 before a counter.' },
      { type: 'mcq', prompt: '지금 ＿＿ 시예요.', promptEn: 'It’s one o’clock.', options: ['한', '하나', '일'], answer: 0, why: 'Hours use native numbers, and 하나 → 한 before a counter.' },
      { type: 'mcq', prompt: '＿＿ 분만 기다려 주세요.', promptEn: 'Please wait just thirty minutes.', options: ['삼십', '서른', '세십'], answer: 0, contrast: true, why: 'Minutes use Sino numbers: 삼십 분.' },
      { type: 'fill', prompt: '저는 스무 ＿＿이에요.', promptEn: 'I’m twenty.', accept: ['살'], why: 'Age: native number + 살.' },
      { type: 'transform', prompt: '맥주 / 넷 / 병', instruction: 'Order four bottles of beer.', accept: ['맥주 네 병 주세요.', '맥주 네 병이요.'], why: '넷 → 네 + 병 (bottles).' },
    ],
    pretest: { en: 'Two coffees, please.', accept: ['커피 두 잔 주세요.', '커피 두 잔이요.', '커피 두 개 주세요.'] },
    sayPrompts: [
      { ja: '카페에서 주문하세요.', en: 'Order drinks for three people at a café (how many of each).' },
      { ja: '가족이 몇 명이에요?', en: 'Say how many people are in your family and how old someone is.' },
    ],
    detect: {
      uses: ['(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|스무)\\s?(개|명|잔|병|살|시|번|장)', '(하나|둘|셋|넷)\\s(주세요|만|더)'],
      mistakes: [
        { re: '(하나|둘|셋|넷)\\s?(개|명|잔|병|살|시|번)(이에요|예요|이요|요|이|을|은|에|만|도|씩)?(?![가-힣])', note: 'Before a counter use 한, 두, 세, 네: 한 개, 두 명.', sample: '커피 둘 잔 주세요.' },
        { re: '(?<![가-힣])(일|삼|사|오)\\s?시(예요|에)', note: 'Hours use native numbers: 한 시, 세 시.', sample: '삼 시에 만나요.' },
      ],
    },
  }),
];
