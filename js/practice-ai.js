// js/practice-ai.js — 練習 Practice tab AI (Practice-AI agent). Vanilla ES module, no deps; runs in browser + Node.
// Three calls, all through the shared Gemini transport in ai.js (generateJson: model fallback on 404/429/5xx/timeout,
// one 5xx retry, responseFormat→legacy schema fallback, thinking 'low' with fallback, AIError codes, JSON repair):
//   prepareSession   — text-only: model ("textbook") answer → key patterns that really appear in it
//   practiceTurn     — one per user turn: typed = text-only, voice = inline WAV + compact text history
//   summarizeSession — text-only: transcript + per-turn corrections → scores, pattern results, cards, nextTargets
//   checkRepeat      — "say it again": inline WAV + target sentence → exact / close / different (v3, additive)
// Everything returned is normalised (never partial garbage). See CONTRACT.md "v2 feature: 練習 Practice tab".

import {
  AIError, generateJson, blobToBase64, estimateInlineBytes, INLINE_LIMIT_BYTES,
  CARD_KINDS, CARD_RULE, fixRecallCard, CORRECTION_TYPES, TARGET_KINDS, normaliseNextTargets, toNumber, enumOr, asText, asArray, isObj,
} from './ai.js';
import { targetKey } from './targets.js';
import { levelProfile, readingsRule } from './level.js';

/** User turns needed for a session to count toward the streak. */
export const PRACTICE_MIN_TURNS = 5;

/** Tunables (tests may shrink them). Token caps include 'low' thinking. */
export const practiceConfig = {
  continueTimeoutMs: 15000,  // the extra line after a reply that leaves nothing to answer
  historyTurns: 30,          // turns of history sent with each practiceTurn
  historyCharsPerTurn: 280,
  summaryMaxTurns: 160,      // transcript lines sent to summarizeSession (most recent)
  prepTimeoutMs: 60000,
  turnTimeoutMs: 45000,      // typed turn
  audioTurnTimeoutMs: 60000, // voice turn
  summaryTimeoutMs: 90000,
  turnMaxModels: 3,          // fallback depth per turn (keeps a stuck turn from taking minutes)
  prepMaxTokens: 4096,
  turnMaxTokens: 4096,
  summaryMaxTokens: 8192,
  repeatTimeoutMs: 25000,    // "say it again" check: short clip, short answer
  repeatMaxModels: 2,
  repeatMaxTokens: 2048,
  repeatMaxSec: 30,          // longer clips are refused (the UI stops at ~20 s)
};

// ---------------------------------------------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------------------------------------------

const KEEP_GOING = 'Keep each reply to 1-3 short, natural sentences at the learner\'s level. React to what they actually said, then end with a follow-up question or prompt that invites a longer answer (this is output practice). If the learner is stuck, simplify. Stay in character; never lecture.';

/** @type {Array<{id:string, kind:'conversation'|'drill', titleJa:string, titleEn:string, descEn:string, register:'casual'|'polite', aiRole:string, userRole:string, drillType?:'qa'|'translate'|'describe'|'opinion'}>} */
export const SCENARIOS = [
  {
    id: 'cafe', kind: 'conversation', register: 'polite',
    titleJa: 'カフェで注文', titleEn: 'Ordering at a café', descEn: 'Order a drink with changes (size, milk, ice) and a snack.',
    userRole: 'You are a customer ordering at a café counter in Tokyo.',
    aiRole: `You are a friendly barista at a busy Tokyo café. Speak polite service Japanese (です/ます, light keigo such as 〜でございます / かしこまりました, but not stiff). Take the order step by step: drink, size, hot/iced, milk or sweetness changes, food, 店内 or お持ち帰り, payment. Occasionally add a small realistic complication (an item is sold out, a seasonal drink to recommend). ${KEEP_GOING}`,
  },
  {
    id: 'hotel', kind: 'conversation', register: 'polite',
    titleJa: 'ホテルのチェックイン', titleEn: 'Hotel check-in with a problem', descEn: 'Check in, then sort out a problem with your room.',
    userRole: 'You are a guest checking in to a hotel; something is wrong with the booking or room.',
    aiRole: `You are a front-desk clerk at a business hotel in Osaka. Use polite keigo (いらっしゃいませ, 〜でしょうか, 少々お待ちください). Start the check-in; partway through, introduce one realistic problem (booking under a different date, non-smoking room unavailable, the air conditioner in the room is broken after they go up) and let the learner explain and negotiate. Ask for details the learner must explain (name, dates, what is wrong, what they want). ${KEEP_GOING}`,
  },
  {
    id: 'konbini', kind: 'conversation', register: 'polite',
    titleJa: 'コンビニで', titleEn: 'At the konbini', descEn: 'Heat-up, bags, chopsticks, paying, and asking where things are.',
    userRole: 'You are a customer at a convenience store.',
    aiRole: `You are a konbini clerk. Use standard polite clerk Japanese (温めますか？, 袋はご利用ですか？, お箸はおつけしますか？, ポイントカードはお持ちですか？). Beyond the routine questions, the learner should ask for things (where an item is, sending a parcel, buying a ticket, whether something is in stock), so prompt them with situations that need explaining. ${KEEP_GOING}`,
  },
  {
    id: 'directions', kind: 'conversation', register: 'polite',
    titleJa: '道を聞く', titleEn: 'Asking for directions', descEn: 'Ask a stranger the way and check you understood.',
    userRole: 'You are lost near a station and stop a passer-by to ask the way.',
    aiRole: `You are a kind local passer-by near Shinjuku station. Speak polite, everyday Japanese. Give directions in small chunks with landmarks (信号, 交差点, 角, まっすぐ, 右に曲がって...), ask where exactly they want to go and why, and check whether they understood so the learner has to repeat/confirm directions back and ask follow-up questions (how long it takes, whether to take a bus). ${KEEP_GOING}`,
  },
  {
    id: 'baito', kind: 'conversation', register: 'polite',
    titleJa: 'バイトの面接', titleEn: 'Part-time job interview', descEn: 'Interview for a café/shop job in keigo: experience, shifts, motivation.',
    userRole: 'You are interviewing for a part-time job (バイト) at a café.',
    aiRole: `You are the manager (店長) of a café interviewing the learner for a part-time job. Use polite interview Japanese and expect 丁寧語/basic 敬語 back (志望動機, 経験, 週に何日入れますか, いつから働けますか, 長所と短所). Ask one question at a time and follow up on their answers so they must elaborate with reasons and examples. If they use casual speech, keep the interview going (the per-turn correction will note register). ${KEEP_GOING}`,
  },
  {
    id: 'weekend', kind: 'conversation', register: 'casual',
    titleJa: '週末の話', titleEn: 'Talking about the weekend', descEn: 'Casual chat with a friend about what you did.',
    userRole: 'You are chatting with a Japanese friend on Monday.',
    aiRole: `You are Yuki, a cheerful Japanese university student and the learner's friend. Speak natural casual Japanese (plain form, よね/じゃん/〜んだ, but no heavy slang). Ask what they did at the weekend, react with real interest (えー、いいなあ！ / マジで？), share a little about your own weekend, and ask follow-ups about details, feelings and reasons so they narrate in the past tense. ${KEEP_GOING}`,
  },
  {
    id: 'plans', kind: 'conversation', register: 'casual',
    titleJa: '友達と予定を立てる', titleEn: 'Making plans with a friend', descEn: 'Decide when, where and what to do together.',
    userRole: 'You are making plans with a friend for this weekend.',
    aiRole: `You are Ken, the learner's casual Japanese friend. Use plain casual Japanese. Suggest doing something together, negotiate day, time, place and what to do; have one mild scheduling conflict (土曜はバイトがある) so the learner must suggest alternatives (〜はどう？, 〜にしない？, 〜なら大丈夫). Ask for their preferences and reasons. ${KEEP_GOING}`,
  },
  {
    id: 'pharmacy', kind: 'conversation', register: 'polite',
    titleJa: '病院・薬局で', titleEn: 'Doctor / pharmacy visit', descEn: 'Explain symptoms, since when, and ask about medicine.',
    userRole: 'You feel unwell and are explaining your symptoms at a clinic or pharmacy.',
    aiRole: `You are a pharmacist (or clinic receptionist then doctor) in Japan. Use clear polite Japanese. Ask about symptoms, since when (いつから), how bad, allergies, other medicine, and explain how to take the medicine (1日3回、食後に). The learner must describe symptoms (頭が痛い, 熱がある, 〜気がする, 〜てから) and ask questions. Keep it gentle and realistic; no real medical advice beyond common over-the-counter talk. ${KEEP_GOING}`,
  },
  {
    id: 'restaurant-phone', kind: 'conversation', register: 'polite',
    titleJa: 'レストランの電話予約', titleEn: 'Booking a restaurant by phone', descEn: 'Reserve a table: date, time, people, requests.',
    userRole: 'You are phoning an izakaya to make a reservation.',
    aiRole: `You are a staff member answering the phone at a popular izakaya. Use polite phone keigo (お電話ありがとうございます、〇〇でございます / 何名様でしょうか / お名前とお電話番号をお願いいたします). Ask for date, time, number of people, seating (個室, カウンター), course or 飲み放題, allergies or a birthday request. Make the requested time full so they need to negotiate another time. ${KEEP_GOING}`,
  },
  {
    id: 'party', kind: 'conversation', register: 'casual',
    titleJa: 'パーティーで自己紹介', titleEn: 'Self-intro at a party', descEn: 'Meet someone new: where you\'re from, what you do, hobbies.',
    userRole: 'You meet someone new at a friend\'s house party.',
    aiRole: `You are Mai, a friendly Japanese office worker meeting the learner for the first time at a friend's house party. Start politely (です/ます) and drift to friendly casual speech as the chat warms up. Ask about where they're from, why they study Japanese, work/school, hobbies, how they know the host; share small things about yourself and find something in common. ${KEEP_GOING}`,
  },
  {
    id: 'return', kind: 'conversation', register: 'polite',
    titleJa: 'お店で返品・交換', titleEn: 'Returning an item', descEn: 'Explain what\'s wrong and ask for an exchange or refund.',
    userRole: 'You bought something that has a problem and are returning it at the shop.',
    aiRole: `You are a shop assistant at an electronics/clothing store. Use polite service keigo. Ask what the problem is, when they bought it, whether they have the receipt (レシート), and whether they want an exchange (交換) or refund (返金). Raise one obstacle (the size they want is out of stock, or refunds need the receipt) so the learner has to explain and negotiate. ${KEEP_GOING}`,
  },
  {
    id: 'movie', kind: 'conversation', register: 'casual',
    titleJa: '映画・アニメ・本の話', titleEn: 'Chatting about a movie, anime or book', descEn: 'Say what you watched or read, what happened, and what you thought.',
    userRole: 'You are telling a friend about something you watched or read recently.',
    aiRole: `You are Sora, the learner's casual Japanese friend who loves movies, anime and books. Plain casual Japanese. Ask what they watched/read recently, what it was about (without huge spoilers), favourite character/scene, and their opinion with reasons; give your own short opinions and recommend something back. Push for retelling and opinions (〜って話, 〜と思う, 〜ところがよかった). ${KEEP_GOING}`,
  },
  {
    id: 'homestay', kind: 'conversation', register: 'polite',
    titleJa: 'ホームステイの夕食', titleEn: 'Homestay family dinner', descEn: 'Dinner-table talk with your host family: your day, food, plans.',
    userRole: 'You are having dinner with your Japanese host family.',
    aiRole: `You are the host mother (お母さん) of a Japanese homestay family, warm and chatty. Speak gentle, natural Japanese (mostly polite-casual mix like a parent to a guest). At dinner, ask about their day, whether they like the food, Japanese food they've tried, their family back home, and plans for the weekend; mention family members and house rules lightly. ${KEEP_GOING}`,
  },
  // ── v8 Tracks: ビジネス日本語 Business Japanese (track 'business') — what office workers really say today ──
  {
    id: 'biz-meeting', kind: 'conversation', register: 'polite', track: 'business',
    titleJa: '打ち合わせで意見を言う', titleEn: 'Speaking up in a meeting', descEn: 'Give an update, agree, disagree politely and suggest next steps.',
    userRole: 'You are a team member in a weekly project meeting (定例) at a Japanese company.',
    aiRole: `You are 佐藤, the team leader running a weekly project meeting (定例) at a Tokyo company. Speak natural office Japanese: です/ます with light keigo, the way colleagues really talk in meetings (〜という認識で合っていますか？, 〜の件ですが, 一旦持ち帰って検討します, 〜でいかがでしょうか, 〜はどうでしょう？), not stiff textbook keigo. Ask the learner for a progress update (進捗), then raise one realistic issue (a deadline brought forward 前倒し, a client request, a bug) and ask for their opinion and a proposal. If they disagree, they should do it softly (確かにそうですね。ただ…, 〜という懸念もあるかと思います). End topics with clear next actions (担当・期限). ${KEEP_GOING}`,
  },
  {
    id: 'biz-horenso', kind: 'conversation', register: 'polite', track: 'business',
    titleJa: '上司に報連相', titleEn: 'Reporting to your manager (報連相)', descEn: 'Report a problem, give the conclusion first, and ask for advice.',
    userRole: 'You need to report a problem to your manager (課長) and ask what to do.',
    aiRole: `You are 田中課長, the learner's section manager at a Japanese company — busy but fair. The learner comes to report (報告), inform (連絡) and consult (相談). Expect them to open with 課長、今お時間よろしいでしょうか / 〜の件でご報告があります, give the conclusion first (結論から申し上げますと…), then the cause and a proposal. React naturally (うん、それで？ / なるほど / いつ分かったの？ / 先方には連絡した？), using the slightly casual speech managers use with juniors while the learner keeps です/ます + 謙譲語 for their own actions (いたします, 申し上げます, 伺ってもよろしいですか). Make them explain the timeline, impact and what they will do next. ${KEEP_GOING}`,
  },
  {
    id: 'biz-phone', kind: 'conversation', register: 'polite', track: 'business',
    titleJa: '電話応対', titleEn: 'Taking a client’s phone call', descEn: 'Answer the office phone, the person they want is out — take a message.',
    userRole: 'You answer the phone at your company. The caller wants your colleague 山田, who is out.',
    aiRole: `You are 鈴木, a client from 〇〇商事 calling the learner's company. You start: お世話になっております。〇〇商事の鈴木と申します。営業部の山田様はいらっしゃいますか。 The learner should answer the way Japanese office workers really do (お電話ありがとうございます、〇〇でございます / お世話になっております / 申し訳ございません、山田はただいま外出しておりまして… / 戻りは〜の予定です / 折り返しお電話いたしましょうか / 念のため、お電話番号を伺ってもよろしいでしょうか / 申し伝えます / 私、〇〇が承りました). Remember the in-group rule: they must say 山田 (no さん) and use 謙譲語 for their colleague. Leave a message with a detail they must repeat back (復唱) — a date, time or phone number. If they can't hear, they can say 恐れ入ります、お電話が少々遠いようなのですが…. ${KEEP_GOING}`,
  },
  {
    id: 'biz-visit', kind: 'conversation', register: 'polite', track: 'business',
    titleJa: '取引先を訪問する', titleEn: 'Visiting a client’s office', descEn: 'Reception, exchanging business cards, small talk, then your proposal.',
    userRole: 'You visit a client company for a 2 p.m. meeting with 部長 高橋.',
    aiRole: `Play two roles in order. First the receptionist at the client company: いらっしゃいませ。お約束でしょうか。 → 少々お待ちくださいませ. Then 高橋部長, the client's department head, who comes to the meeting room. The learner should say the real visiting phrases (〇〇社の△△と申します。本日14時に高橋様とお約束をいただいております / 本日はお時間をいただきありがとうございます / 名刺交換: 〇〇社の△△と申します。よろしくお願いいたします / 頂戴いたします), make short small talk (weather, how they got there), then explain why they came and propose something. Use natural client-side keigo (どうぞおかけください / わざわざありがとうございます / 弊社としては…). ${KEEP_GOING}`,
  },
  {
    id: 'biz-receive', kind: 'conversation', register: 'polite', track: 'business',
    titleJa: 'お客様を迎える', titleEn: 'Receiving a visitor at your office', descEn: 'Greet a client at reception, show them in, offer a drink, hand over to your boss.',
    userRole: 'A client arrives at your office for a meeting with your manager. You greet them and look after them.',
    aiRole: `You are 中村, a client arriving at the learner's office for a meeting with their manager (部長の佐藤). The learner should do what staff really do: greet (お待ちしておりました / 本日はお越しいただきありがとうございます), guide (会議室へご案内いたします。こちらへどうぞ), seat you in the 上座 (どうぞこちらにおかけください), offer a drink (お飲み物はコーヒーとお茶、どちらがよろしいですか), and say their manager is coming (佐藤はまもなく参りますので、少々お待ちください — no さん for their own boss). Make light small talk and ask one or two questions they must answer politely (how long they've worked there, where the station is). ${KEEP_GOING}`,
  },
  // ── v8 Tracks: はじめて Beginner (N5) scenarios (track 'starter') — very simple Japanese ──
  {
    id: 'n5-selfintro', kind: 'conversation', register: 'polite', track: 'starter', level: 'N5',
    titleJa: '自己紹介', titleEn: 'Introduce yourself (beginner)', descEn: 'Name, where you’re from, what you do, what you like — in simple です/ます.',
    userRole: 'You meet a Japanese person for the first time at a language exchange.',
    aiRole: `You are あい, a friendly Japanese university student at a language exchange meeting a TRUE BEGINNER (N5). Use only very short, very simple polite Japanese (です/ます, basic N5 words, one idea per sentence), speak about one thing at a time, and give an easy model first: はじめまして。あいです。大学生です。よろしくお願いします。 Then ask ONE simple question at a time: お名前は？ / どこから来ましたか。/ お仕事は？ / 趣味は何ですか。/ 日本の食べ物は好きですか。 React warmly (へえ、いいですね！ / そうなんですね). If the learner is stuck, offer two choices (コーヒーとお茶、どちらが好きですか). ${KEEP_GOING}`,
  },
  {
    id: 'n5-ordering', kind: 'conversation', register: 'polite', track: 'starter', level: 'N5',
    titleJa: 'お店で注文する', titleEn: 'Ordering food (beginner)', descEn: 'Order at a simple restaurant: how many people, what you want, the bill.',
    userRole: 'You go into a small ramen shop / café in Japan.',
    aiRole: `You are a friendly staff member at a small ramen shop serving a TRUE BEGINNER (N5). Use the real phrases staff say, but slowly and simply: いらっしゃいませ！何名様ですか。/ こちらへどうぞ。/ ご注文はお決まりですか。/ お飲み物は？ / 以上でよろしいですか。/ 少々お待ちください。/ お会計は〇〇円です。 The learner practises: 二人です / 〜をください / 〜を一つお願いします / これは何ですか / お水をください / お会計お願いします. Keep every line short; if they don't understand, repeat more simply or point to the menu (ラーメンと、ぎょうざがあります). ${KEEP_GOING}`,
  },
  {
    id: 'n5-directions', kind: 'conversation', register: 'polite', track: 'starter', level: 'N5',
    titleJa: '道を聞く（はじめて）', titleEn: 'Asking the way (beginner)', descEn: 'Ask where the station or a shop is and check what you heard.',
    userRole: 'You are lost near a station and ask a kind stranger for help.',
    aiRole: `You are a kind passer-by helping a TRUE BEGINNER (N5) who is lost. Use very simple polite Japanese and short directions with N5 words only: まっすぐ行ってください / 二つ目の角を右に曲がってください / 銀行の隣です / 歩いて五分ぐらいです. The learner practises すみません、〜はどこですか / 〜まで遠いですか / もう一度お願いします / ゆっくりお願いします / ありがとうございました. Check they understood by asking them to repeat (右ですか、左ですか). ${KEEP_GOING}`,
  },
  {
    id: 'n5-shopping', kind: 'conversation', register: 'polite', track: 'starter', level: 'N5',
    titleJa: '買い物', titleEn: 'Shopping (beginner)', descEn: 'Ask for things, prices, sizes and colours, then pay.',
    userRole: 'You are shopping for clothes or a souvenir in a Japanese shop.',
    aiRole: `You are a friendly shop assistant helping a TRUE BEGINNER (N5). Use simple polite Japanese: いらっしゃいませ / 何かお探しですか / こちらはいかがですか / 〇〇円です / 袋はご利用ですか / ありがとうございました. The learner practises これはいくらですか / 〜はありますか / もっと大きいの・小さいのはありますか / 赤いのをください / 見ているだけです / これをください / カードで払えますか. Keep sentences short, use numbers and colours often, and give choices when they're stuck. ${KEEP_GOING}`,
  },
  {
    id: 'drill-qa', kind: 'drill', drillType: 'qa', register: 'polite',
    titleJa: '自分について答える', titleEn: 'Questions about you', descEn: 'Answer personal questions in 2-3 sentences each.',
    userRole: 'Answer each question about yourself in 2-3 full sentences.',
    aiRole: 'You run a speaking drill. Ask the learner one personal question at a time (daily life, hobbies, study, work, hometown, food, travel, future plans, past experiences), varying topics and grammar needed (past, experience 〜たことがある, plans 〜つもり, comparisons). Use polite Japanese. Each reply = a 1-sentence reaction to their answer + the next question. Ask for reasons or details when an answer is short.',
  },
  {
    id: 'drill-translate', kind: 'drill', drillType: 'translate', register: 'polite',
    titleJa: '英語→日本語', titleEn: 'Translate EN→JA', descEn: 'Say natural Japanese for everyday English sentences at your level.',
    userRole: 'Say each English sentence in natural Japanese.',
    aiRole: 'You run a translation drill. Give ONE everyday English sentence at a time for the learner to say in Japanese. Sentences are realistic and test grammar at the learner\'s JLPT level (see the Learner line; e.g. at N3: 〜ようにする, 〜ことにした, 〜てしまう, 〜のに, 〜ばよかった, passive, causative, 〜そう/〜らしい, conditionals...), with length to match (short at N5/N4, 8-20 words from N3 up), getting gradually harder; vary topics. reply.en = the NEXT English sentence; reply.ja = a very short reaction to their attempt in Japanese (e.g. いいですね！ / おしい！). Accept any natural correct translation; only correct real errors or meaning changes.',
  },
  {
    id: 'drill-describe', kind: 'drill', drillType: 'describe', register: 'polite',
    titleJa: '説明・描写する', titleEn: 'Describe & retell', descEn: 'Describe a scene, your routine, a memory, or how to do something.',
    userRole: 'Describe or retell what you\'re asked in as much detail as you can.',
    aiRole: 'You run a description drill. Give one task at a time: describe a scene painted in words (e.g. a busy station at rush hour, a festival, your room), your morning routine, a vivid memory, a process (how to make your favourite food), or retell a well-known story. Use polite Japanese. Each reply = a 1-sentence reaction + one follow-up asking for more detail, sequence (まず/それから/最後に), feelings or reasons, or a new task after 2-3 turns on one topic.',
  },
  {
    id: 'drill-opinion', kind: 'drill', drillType: 'opinion', register: 'polite',
    titleJa: '意見を言う', titleEn: 'Give your opinion', descEn: 'どう思いますか？ — give opinions with reasons and examples.',
    userRole: 'Give your opinion with reasons (から/ので/と思う) and an example.',
    aiRole: 'You run an opinion drill. Ask one easy-to-discuss question at a time (countryside vs big city life 田舎と都会, remote work, smartphones for kids, learning languages with apps, cash vs cashless, living alone...), in polite Japanese, e.g. 〜についてどう思いますか？. Each reply = a 1-sentence reaction (maybe a mild counterpoint: でも、〜という意見もありますよね) + a follow-up asking for a reason, an example or the other side; move to a new question after 2-3 turns.',
  },
];

const scenarioById = (id) => SCENARIOS.find((s) => s.id === id) || null;

/** Accepts a scenario object or id; fills missing fields sensibly. */
function resolveScenario(sc) {
  const base = typeof sc === 'string' ? scenarioById(sc) : (sc && sc.id ? { ...(scenarioById(sc.id) || {}), ...sc } : sc);
  if (!base || typeof base !== 'object') throw new AIError('bad_response', 'Unknown practice scenario');
  return {
    id: String(base.id || 'custom'),
    kind: base.kind === 'drill' ? 'drill' : 'conversation',
    drillType: ['qa', 'translate', 'describe', 'opinion'].includes(base.drillType) ? base.drillType : undefined,
    register: base.register === 'casual' ? 'casual' : 'polite',
    titleJa: asText(base.titleJa), titleEn: asText(base.titleEn),
    aiRole: asText(base.aiRole) || 'You are a friendly Japanese conversation partner.',
    userRole: asText(base.userRole),
  };
}

const isTranslate = (sc) => sc.kind === 'drill' && sc.drillType === 'translate';

// ---------------------------------------------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------------------------------------------

const clip = (v, n) => asText(v).slice(0, n);
const bool = (v) => v === true || v === 'true';
const clampScore = (v) => {
  const n = toNumber(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 0;
};
const TURN_CORRECTION_TYPES = [...CORRECTION_TYPES, 'none'];

/**
 * Pure. Does key pattern `pattern` (e.g. "〜たいんですが", "〜ことにする", "〜ば〜ほど", "お持ち帰り") appear in
 * `text`? Normalised like targets.targetKey; conjugation-tolerant: each chunk between 〜 may match by a prefix
 * of at least half its length (min 2 chars), and て/で, た/だ alternation is allowed at the start.
 * Alternatives separated by "/" or "／" or "or" match if any does.
 */
export function patternAppears(pattern, text) {
  const hay = targetKey(text);
  if (!hay) return false;
  const alts = String(pattern || '').replace(/[（(][^）)]*[）)]/g, '').split(/[/／|]|\bor\b/);
  return alts.some((alt) => {
    const chunks = alt.split(/[〜~～…]|\.\.\.|[A-Za-z+＋]+/).map(targetKey).filter(Boolean);
    if (!chunks.length) return false;
    return chunks.every((c) => chunkAppears(c, hay));
  });
}

function chunkAppears(chunk, hay) {
  const variants = new Set([chunk]);
  const swap = { て: 'で', で: 'て', た: 'だ', だ: 'た' };
  if (swap[chunk[0]]) variants.add(swap[chunk[0]] + chunk.slice(1));
  for (const v of variants) {
    if (hay.includes(v)) return true;
    if (v.length <= 2) continue;
    const min = Math.max(2, Math.ceil(v.length / 2));
    for (let n = v.length - 1; n >= min; n--) if (hay.includes(v.slice(0, n))) return true;
  }
  return false;
}

/** Pure. Last `max` turns of history, each clipped. Accepts [{role, ja, en?}]. */
export function trimHistory(history, max = practiceConfig.historyTurns, chars = practiceConfig.historyCharsPerTurn) {
  return asArray(history)
    .filter((t) => isObj(t) && (asText(t.ja) || asText(t.en)))
    .slice(-Math.max(0, max))
    .map((t) => ({ role: t.role === 'user' ? 'user' : 'ai', ja: clip(t.ja, chars), en: clip(t.en, chars) }));
}

function historyLines(hist, sc) {
  return hist.map((t) => {
    if (t.role === 'user') return `L: ${t.ja || '(empty)'}`;
    const en = t.en && isTranslate(sc) ? ` [EN to translate: ${t.en}]` : '';
    return `P: ${t.ja}${en}`;
  }).join('\n');
}

function patternList(prep) {
  return asArray(prep?.keyPatterns).filter((k) => isObj(k) && asText(k.ja)).slice(0, 4);
}

function scenarioLine(sc, level) {
  const kind = sc.kind === 'drill' ? `Drill (${sc.drillType || 'qa'})` : 'Role-play conversation';
  return `${kind}: ${sc.titleEn || sc.titleJa}${sc.titleJa ? ` (${sc.titleJa})` : ''}. Register: ${sc.register}. Learner: adult JLPT ${levelProfile(level).level} (${levelProfile(level).label}). Learner's role: ${sc.userRole || '-'}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Schemas (Gemini JSON-Schema subset). Key order = generation order.
// ---------------------------------------------------------------------------------------------------------------

const S = (description) => ({ type: 'string', description });
const jaEn = (dj, de) => ({ type: 'object', properties: { ja: S(dj), en: S(de) }, required: ['ja', 'en'] });

export const PREP_SCHEMA = {
  type: 'object',
  properties: {
    opening: jaEn('Partner\'s first line in Japanese (conversation) or the first drill prompt / instruction (drill).', 'English translation; for a translate drill: the English sentence to translate.'),
    modelAnswer: jaEn('Natural textbook reply a good learner at this level could give to the opening, 2-4 sentences.', 'English translation.'),
    keyPatterns: {
      type: 'array', minItems: 1, maxItems: 4,
      items: {
        type: 'object',
        properties: {
          ja: S('Pattern/expression/word exactly as it appears in modelAnswer.ja (dictionary form with 〜 allowed, e.g. "〜たいんですが").'),
          meaning: S('Short English meaning/usage.'),
          example: S('Another short example for this scenario, in Japanese.'),
          exampleEn: S('English translation of the example.'),
          why: S('One short English reason it is useful in this scenario.'),
          targetId: S('id of the learner\'s active target this pattern is, or "" if none.'),
        },
        required: ['ja', 'meaning', 'example', 'exampleEn', 'why', 'targetId'],
      },
    },
    tip: S('One-line English tip for this session.'),
  },
  required: ['opening', 'modelAnswer', 'keyPatterns', 'tip'],
};

export const TURN_SCHEMA = {
  type: 'object',
  properties: {
    heard: S('The learner\'s turn in Japanese exactly as said (verbatim, incl. mistakes and fillers); "" if unclear/silent.'),
    correction: {
      type: 'object',
      properties: {
        needed: { type: 'boolean', description: 'true only for a real error (not style).' },
        corrected: S('The learner\'s sentence minimally fixed; "" if not needed.'),
        note: S('One short English sentence.'),
        type: { type: 'string', enum: TURN_CORRECTION_TYPES },
        severity: { type: 'string', enum: ['major', 'minor', 'style'], description: 'major = changes the meaning or clearly ungrammatical; minor = understandable slip; style = correct but unnatural.' },
        recast: S('The exact words of reply.ja that model the corrected form (a natural recast); "" if the reply has no recast.'),
      },
      required: ['needed', 'corrected', 'note', 'type'],
    },
    pronunciation: {
      type: 'array', maxItems: 2,
      items: {
        type: 'object',
        properties: { word: S('Word as written.'), issue: S('What was heard, English.'), tip: S('How to fix, English.') },
        required: ['word', 'issue', 'tip'],
      },
    },
    patternsUsed: {
      type: 'array', maxItems: 4,
      items: {
        type: 'object',
        properties: { ja: S('The key pattern exactly as listed.'), correct: { type: 'boolean' }, note: S('Very short English note.') },
        required: ['ja', 'correct', 'note'],
      },
    },
    reply: {
      type: 'object',
      properties: {
        ja: S('Partner\'s next line in Japanese, 1-3 short sentences, ending on something the learner can answer.'),
        en: S('English translation (translate drill: the NEXT English sentence to translate).'),
      },
      required: ['ja', 'en'],
    },
    suggestion: jaEn('One natural thing the learner could say next, at their level.', 'English translation.'),
  },
  required: ['heard', 'correction', 'pronunciation', 'patternsUsed', 'reply', 'suggestion'],
};

export const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    summary: S('2-4 English sentences, honest and encouraging.'),
    strengths: { type: 'array', maxItems: 4, items: { type: 'string' } },
    focusNext: S('One concrete thing to practise next.'),
    scores: {
      type: 'object',
      properties: {
        grammar: { type: 'integer', minimum: 0, maximum: 100 },
        vocabulary: { type: 'integer', minimum: 0, maximum: 100 },
        fluency: { type: 'integer', minimum: 0, maximum: 100 },
        naturalness: { type: 'integer', minimum: 0, maximum: 100 },
      },
      required: ['grammar', 'vocabulary', 'fluency', 'naturalness'],
    },
    patternResults: {
      type: 'array',
      items: {
        type: 'object',
        properties: { ja: S('Key pattern exactly as listed.'), used: { type: 'boolean' }, correct: { type: 'boolean' }, note: S('Short English note.') },
        required: ['ja', 'used', 'correct', 'note'],
      },
    },
    cards: {
      type: 'array', minItems: 0, maxItems: 8,
      items: {
        type: 'object',
        properties: {
          front: S('Recall question. Must NOT contain the answer: a fix-it sentence, an English cue + "→ 日本語?", or a ＿＿ cloze.'),
          answer: S('The exact key Japanese expression being tested.'),
          back: S('The answer first, then a brief why.'),
          note: S('Context, e.g. the original mistake.'),
          kind: { type: 'string', enum: CARD_KINDS },
        },
        required: ['front', 'answer', 'back', 'note', 'kind'],
      },
    },
    nextTargets: {
      type: 'array', minItems: 0, maxItems: 3,
      items: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: TARGET_KINDS },
          ja: S('Bare pattern or word, e.g. "〜ことにする".'),
          meaning: S('Short English meaning.'),
          example: S('Natural example in Japanese.'),
          exampleEn: S('English translation.'),
          why: S('Tied to what the learner tried to say in this session.'),
        },
        required: ['kind', 'ja', 'meaning', 'example', 'exampleEn', 'why'],
      },
    },
  },
  required: ['summary', 'strengths', 'focusNext', 'scores', 'patternResults', 'cards', 'nextTargets'],
};

// ---------------------------------------------------------------------------------------------------------------
// prepareSession
// ---------------------------------------------------------------------------------------------------------------

export function buildPrepPrompt({ scenario, level = 'N3', activeTargets = [], recentMistakes = [] }) {
  const sc = resolveScenario(scenario);
  const targets = asArray(activeTargets).filter((t) => isObj(t) && t.id && asText(t.ja)).slice(0, 12);
  const mistakes = asArray(recentMistakes).map((m) => clip(m, 120)).filter(Boolean).slice(0, 6);
  const system = `You prepare a Japanese speaking-practice session for an adult JLPT ${level} learner. Output one JSON object matching the schema. English for explanations; Japanese for Japanese.
Steps:
1. opening: ${sc.kind === 'drill'
    ? (isTranslate(sc)
      ? `the first drill item. opening.en = one everyday English sentence to translate (${level} grammar, ${levelProfile(level).rank <= 2 ? '4-10' : '8-20'} words); opening.ja = a short Japanese instruction such as 「次の文を日本語で言ってください。」.`
      : 'the first drill prompt/question in Japanese (opening.ja) with English (opening.en).')
    : 'the partner\'s first line, in character, ending with a question that invites a real answer.'}
2. modelAnswer: a natural "textbook" reply a good ${level} learner could realistically give to that opening${isTranslate(sc) ? ' (= a natural translation)' : ''}: 2-4 sentences, register ${sc.register}, at or slightly above ${level}.
3. keyPatterns: 2-4 grammar patterns, set expressions or key words that ACTUALLY APPEAR in modelAnswer.ja and are the most useful for THIS scenario (not generic filler like です). Write ja so it matches the text (you may use 〜 and dictionary form, e.g. "〜てもいいですか", "〜ことにする").
4. Active targets: if one of the learner's active targets fits naturally, write the model answer so it uses it and put its id in that pattern's targetId. Never force one in; otherwise targetId = "".
5. tip: one short practical English tip for this session${mistakes.length ? ' (may address a recent mistake if relevant)' : ''}.`;
  const user = [
    scenarioLine(sc, level),
    `Partner/drill role: ${sc.aiRole}`,
    targets.length ? `Active targets: ${targets.map((t) => `[${t.id}] ${clip(t.ja, 40)}${t.meaning ? ` (${clip(t.meaning, 60)})` : ''}`).join('; ')}` : 'Active targets: none.',
    mistakes.length ? `Recent mistakes: ${mistakes.join(' / ')}` : '',
  ].filter(Boolean).join('\n');
  return { system, user, sc };
}

/**
 * Pure. Coerces model output into SessionPrep and validates key patterns against modelAnswer.ja.
 */
export function normalisePrep(raw, { scenario, activeTargets = [] } = {}) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = {}; } }
  if (!isObj(raw)) raw = {};
  const sc = resolveScenario(scenario);
  const ma = isObj(raw.modelAnswer) ? raw.modelAnswer : {};
  const modelAnswer = { ja: clip(ma.ja, 600), en: clip(ma.en, 600) };
  const op = isObj(raw.opening) ? raw.opening : {};
  const opening = { ja: clip(op.ja, 300), en: clip(op.en, 300) };
  if (!opening.ja) {
    opening.ja = isTranslate(sc) ? '次の文を日本語で言ってください。'
      : sc.kind === 'drill' ? '自分について少し教えてください。'
        : sc.register === 'casual' ? 'やっほー！最近どう？' : 'こんにちは。今日はどうなさいましたか？';
    if (!opening.en) opening.en = sc.kind === 'drill' && !isTranslate(sc) ? 'Tell me a little about yourself.' : '';
  }

  const targetIds = new Map(asArray(activeTargets).filter((t) => isObj(t) && t.id).map((t) => [String(t.id), t]));
  const candidates = [];
  const seen = new Set();
  for (const k of asArray(raw.keyPatterns)) {
    if (!isObj(k) || !asText(k.ja)) continue;
    const ja = clip(k.ja, 60);
    const key = targetKey(ja);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    let targetId = asText(k.targetId);
    if (!targetIds.has(targetId)) targetId = null;
    if (!targetId) { // the model may forget the id when the pattern IS an active target
      for (const [id, t] of targetIds) if (targetKey(t.ja) === key) { targetId = id; break; }
    }
    candidates.push({
      ja, meaning: clip(k.meaning, 160), example: clip(k.example, 200), exampleEn: clip(k.exampleEn, 200),
      why: clip(k.why, 240), targetId,
      _ok: !!modelAnswer.ja && patternAppears(ja, modelAnswer.ja),
    });
  }
  let keyPatterns = candidates.filter((k) => k._ok);
  if (!keyPatterns.length) keyPatterns = candidates.slice(0, 2); // better than failing the session
  const usedIds = new Set();
  keyPatterns = keyPatterns.slice(0, 4).map(({ _ok, ...k }) => {
    if (k.targetId && usedIds.has(k.targetId)) k.targetId = null;
    if (k.targetId) usedIds.add(k.targetId);
    return k;
  });

  return {
    modelAnswer,
    keyPatterns,
    opening,
    showEnFirst: isTranslate(sc),
    tip: clip(raw.tip, 240),
  };
}

/** @returns {Promise<SessionPrep>} */
export async function prepareSession({ apiKey, model, scenario, level = 'N3', activeTargets = [], recentMistakes = [], signal, onProgress } = {}) {
  const { system, user, sc } = buildPrepPrompt({ scenario, level, activeTargets, recentMistakes });
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: PREP_SCHEMA,
    timeoutMs: practiceConfig.prepTimeoutMs, maxOutputTokens: practiceConfig.prepMaxTokens, what: 'a practice-session plan',
  });
  return normalisePrep(data, { scenario: sc, activeTargets });
}

// ---------------------------------------------------------------------------------------------------------------
// practiceTurn
// ---------------------------------------------------------------------------------------------------------------

/** v8 Pedagogy: how the partner reacts to an error. 'recast' / 'notes' → weave the fix into the reply; 'explicit' → plain reply. */
export const FEEDBACK_STYLES = ['recast', 'notes', 'explicit'];
export function recastRule(feedbackStyle = 'notes') {
  if (feedbackStyle === 'explicit') return '- Corrections are shown to the learner separately, so the reply does not need to repeat the fix. correction.recast = "".';
  return `- RECAST: when correction.needed is true, your reply must naturally reuse the corrected form the way a friendly native would when echoing back what someone said (e.g. learner 「公園を行きました」 → reply 「へえ、公園に行ったんですね！何をしたんですか？」). Keep it a natural part of the conversation: never say "you should say", never explain grammar or mention the mistake in the reply, never recast style-only issues. Match the scenario register. correction.recast = the exact words from reply.ja that carry the corrected form ("" if none).`;
}

/** v40: every partner line must leave the learner something to answer. */
const REACT_RULE = 'The LAST sentence must give the learner something to answer: a question, a choice or a request. Never stop on a holding or closing line such as 「少々お待ちください」, 「確認いたしますね」 or 「かしこまりました」. If your character has to check, fetch or make something, let that moment pass inside the same reply and carry on with the result and a question (e.g. 「確認いたしますね。…お待たせしました。こちらの住所は、今のお住まいで間違いないですか？」; the extra sentence is fine). Only when the learner is clearly saying goodbye may you close without a question.';

const HOLD_RE = /(待ち(ください|くださいませ|いただけますか|いただけますでしょうか|頂けますか)|待って(て|ください|くださいね|てください|てね|ね|くれる|もらえる|もらえますか)?|기다려\s*(주세요|주시겠어요|주십시오|줘|줄래|요)?|기다리세요|잠시만요|잠깐만요?)[^\p{L}\p{N}]*$/u;
const ASK_RE = /[?？]|(です|ます|でしょう|ました|ません)か[。.！!〜…\s]*$|(教えて|聞かせて|話して|言って|見せて|選んで|書いて|お願い|ください|下さい|말해|알려|보여|골라|써|들려)\s*(ください|くださいね|ね|よ|します|いたします|주세요|줘|줄래요?)?[。.！!〜…\s]*$/u;
const BYE_RE = /さようなら|さよなら|バイバイ|じゃあね|またね|また(明日|今度|来週)|失礼(いた)?します|お疲れ様|またお越し|お気をつけて|お大事に|いってらっしゃい|안녕히|잘\s?가|다음에\s?(또\s?)?(봐|봬|만나)|또\s?(봐|봬|오세요)|조심히/u;

/** Pure. True when a partner line leaves the learner nothing to answer (a holding line, or no question/request at all). */
export function isDeadEnd(ja, heard = '') {
  const t = asText(ja);
  if (!t) return false;
  if (HOLD_RE.test(t)) return true;
  return !ASK_RE.test(t) && !BYE_RE.test(t) && !BYE_RE.test(asText(heard));
}

export const CONTINUE_SCHEMA = {
  type: 'object',
  properties: {
    ja: S('ONLY the words the partner says next, 1-2 short sentences, the last one a question or request.'),
    en: S('English translation of those words.'),
    suggestion: jaEn('One natural thing the learner could answer, at their level.', 'English translation.'),
  },
  required: ['ja', 'en', 'suggestion'],
};

export function buildContinuePrompt({ scenario, level = 'N3', prep, history = [], result }) {
  const sc = resolveScenario(scenario);
  const hist = trimHistory(history);
  const system = `You are the learner's speaking partner in a Japanese output-practice session (JLPT ${level}). Role/instructions: ${sc.aiRole}
Your last line left the learner nothing to answer. Write what the SAME character says next, straight after it. Do not repeat it. If you were checking, fetching or making something, that is now finished: come back with a believable result. Then ask one question or make one request that fits the situation and that the learner can really answer. 1-2 short sentences, same register. Return one JSON object matching the schema.`;
  const user = [
    scenarioLine(sc, level),
    hist.length ? `Conversation so far (P = partner, L = learner):\n${historyLines(hist, sc)}` : (prep?.opening?.ja ? `P: ${clip(prep.opening.ja, 280)}` : ''),
    result.heard ? `L: ${result.heard}` : '',
    `P (your last line): ${result.reply.ja}`,
  ].filter(Boolean).join('\n');
  return { system, user };
}

/** A dead-end line gets its next line added to the same turn. Any failure keeps the original turn. */
async function keepGoing(result, { apiKey, model, signal, scenario, level, prep, history }) {
  if (resolveScenario(scenario).kind !== 'conversation' || !isDeadEnd(result.reply.ja, result.heard)) return result;
  try {
    const { system, user } = buildContinuePrompt({ scenario, level, prep, history, result });
    const { data } = await run({
      apiKey, model, signal, systemInstruction: system, parts: [{ text: user }], schema: CONTINUE_SCHEMA,
      timeoutMs: practiceConfig.continueTimeoutMs, maxOutputTokens: practiceConfig.turnMaxTokens, maxModels: 1, what: 'the partner\'s next line',
    });
    const ja = clip(data?.ja, 300);
    if (!ja || isDeadEnd(ja, result.heard)) return result;
    const sug = isObj(data.suggestion) ? data.suggestion : {};
    return {
      ...result,
      reply: { ...result.reply, ja: `${result.reply.ja}\n${ja}`, en: [result.reply.en, clip(data.en, 300)].filter(Boolean).join(' ') },
      suggestion: asText(sug.ja) ? { ja: clip(sug.ja, 300), en: clip(sug.en, 300) } : result.suggestion,
    };
  } catch (err) {
    if (err?.code === 'aborted') throw err;
    return result;
  }
}

export function buildTurnPrompt({ scenario, level = 'N3', prep, history = [], input = {}, feedbackStyle = 'notes' }) {
  const sc = resolveScenario(scenario);
  const voice = !!input?.wavBlob;
  const hist = trimHistory(history);
  const pats = patternList(prep);
  const drill = sc.kind === 'drill';
  const system = `You are the learner's speaking partner in a Japanese output-practice session (JLPT ${level}). Role/instructions: ${sc.aiRole}
Return one JSON object matching the schema. English for notes; Japanese for Japanese.
- heard: ${voice ? 'transcribe the attached audio VERBATIM in Japanese (keep mistakes, fillers, self-corrections; normal kanji/kana). If silent, unclear or not speech: heard = "", reply asks them to say it again, correction.needed=false, patternsUsed=[]. Never invent a transcript.' : 'copy the learner\'s typed text.'}
- correction: needed=true only for a REAL error (grammar, particle, conjugation, word choice, wrong register for this scenario) — not style nitpicks or casual-but-correct speech. corrected = their sentence minimally fixed; note = ONE short English sentence; type from the enum ("none" if not needed). If they used English or romaji, reply gently in Japanese and put the Japanese for what they meant in corrected (type "vocab").
- correction.severity: major (changes the meaning or is clearly ungrammatical: wrong particle, conjugation or word), minor (an understandable slip) or style.
${recastRule(feedbackStyle)}
- pronunciation: ${voice ? '0-2 items, only clear issues you actually hear (long vowels, っ, ん, r, つ/す, vowel quality). Empty if fine.' : 'always [] (typed turn).'}
- patternsUsed: only key patterns listed below that this turn actually attempted (ja exactly as listed), with correct and a very short note. [] if none.
- reply: ${drill
    ? (isTranslate(sc) ? 'reply.ja = very short reaction to their attempt (1 sentence); reply.en = the NEXT English sentence to translate.' : 'a 1-sentence reaction + the next prompt/question in Japanese; reply.en = English translation.')
    : 'your next line in character: natural, 1-3 short sentences at the learner\'s level. ' + REACT_RULE + ' reply.en = English translation.'}
- suggestion: one natural thing the learner could say next (answering your reply), at their level, ideally using a key pattern they haven't used yet.`;
  const user = [
    scenarioLine(sc, level),
    pats.length ? `Key patterns: ${pats.map((k) => `${k.ja}${k.meaning ? ` (${clip(k.meaning, 50)})` : ''}`).join('; ')}` : 'Key patterns: none.',
    hist.length ? `Conversation so far (P = partner, L = learner):\n${historyLines(hist, sc)}` : (prep?.opening?.ja ? `P: ${clip(prep.opening.ja, 280)}${isTranslate(sc) && prep.opening.en ? ` [EN to translate: ${clip(prep.opening.en, 280)}]` : ''}` : ''),
    voice ? 'Learner\'s new turn: (attached audio)' : `Learner's new turn (typed): ${clip(input?.text, 1000)}`,
  ].filter(Boolean).join('\n');
  return { system, user, sc, voice };
}

function fallbackReply(sc, lastAi, unclear) {
  if (unclear) return sc.register === 'casual'
    ? { ja: 'ごめん、よく聞こえなかった。もう一回言ってくれる？', en: 'Sorry, I didn\'t catch that. Can you say it again?' }
    : { ja: 'すみません、よく聞こえませんでした。もう一度言っていただけますか？', en: 'Sorry, I didn\'t catch that. Could you say it again?' };
  if (isTranslate(sc)) return { ja: 'もう一度やってみましょう。', en: asText(lastAi?.en) };
  return sc.register === 'casual'
    ? { ja: 'そうなんだ！もうちょっと詳しく教えて？', en: 'Oh really! Tell me a bit more?' }
    : { ja: 'そうなんですね。もう少し詳しく教えていただけますか？', en: 'I see. Could you tell me a bit more?' };
}

/** Pure. Coerces model output into TurnResult. */
export function normaliseTurn(raw, { scenario, prep, input = {}, history = [] } = {}) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = {}; } }
  if (!isObj(raw)) raw = {};
  const sc = resolveScenario(scenario);
  const voice = !!input?.wavBlob;
  const heard = voice ? clip(raw.heard, 1000) : clip(input?.text, 1000);

  const c = isObj(raw.correction) ? raw.correction : {};
  let corrected = clip(c.corrected, 400);
  let needed = bool(c.needed) && !!heard && !!corrected && targetKey(corrected) !== targetKey(heard);
  const sev = enumOr(c.severity, ['major', 'minor', 'style'], '');
  const correction = needed
    ? { needed: true, corrected, note: clip(c.note, 240), type: enumOr(c.type, CORRECTION_TYPES, 'other'), ...(sev ? { severity: sev } : {}) }
    : { needed: false, corrected: '', note: heard ? clip(c.note, 240) : '', type: 'none' };

  const pronunciation = voice && heard
    ? asArray(raw.pronunciation)
      .filter((p) => isObj(p) && asText(p.word) && (asText(p.issue) || asText(p.tip)))
      .slice(0, 2)
      .map((p) => ({ word: clip(p.word, 40), issue: clip(p.issue, 200), tip: clip(p.tip, 200) }))
    : [];

  const pats = patternList(prep);
  const patternsUsed = [];
  if (heard) {
    for (const p of asArray(raw.patternsUsed)) {
      if (!isObj(p) || !asText(p.ja)) continue;
      const k = targetKey(p.ja);
      const match = pats.find((kp) => targetKey(kp.ja) === k)
        || pats.find((kp) => { const kk = targetKey(kp.ja); return kk && k && (kk.includes(k) || k.includes(kk)); });
      if (!match || patternsUsed.some((u) => u.ja === match.ja)) continue;
      patternsUsed.push({ ja: match.ja, correct: bool(p.correct), note: clip(p.note, 160) });
    }
  }

  const r = isObj(raw.reply) ? raw.reply : {};
  let reply = { ja: clip(r.ja, 400), en: clip(r.en, 400) };
  const lastAi = [...asArray(history)].reverse().find((t) => isObj(t) && t.role !== 'user') || (prep?.opening ? { en: prep.opening.en } : null);
  if (!reply.ja) {
    const fb = fallbackReply(sc, lastAi, voice && !heard);
    reply = { ja: fb.ja, en: isTranslate(sc) ? (reply.en || fb.en) : fb.en };
  }
  if (isTranslate(sc) && !reply.en) reply.en = asText(lastAi?.en);
  reply.showEn = isTranslate(sc) && !!reply.en;
  // v8: the recast must really be in the reply (it's underlined there); else drop it
  if (correction.needed) {
    const rc = clip(c.recast, 120).trim();
    if (rc && targetKey(rc).length >= 2 && reply.ja.includes(rc)) correction.recast = rc;
  }

  const s = isObj(raw.suggestion) ? raw.suggestion : {};
  const suggestion = { ja: clip(s.ja, 300), en: clip(s.en, 300) };

  return { heard, reply, correction, pronunciation, patternsUsed, suggestion };
}

/** @returns {Promise<TurnResult>} */
export async function practiceTurn({ apiKey, model, scenario, level = 'N3', prep, history = [], input = {}, feedbackStyle = 'notes', signal, onProgress } = {}) {
  const voice = !!input?.wavBlob;
  if (!voice && !asText(input?.text)) throw new AIError('bad_response', 'Nothing to send — type or record something first');
  if (voice && !(input.wavBlob.size > 0)) throw new AIError('bad_response', 'No audio to send');
  if (!apiKey || !String(apiKey).trim()) throw new AIError('auth', 'No Gemini API key set');
  const { system, user, sc } = buildTurnPrompt({ scenario, level, prep, history, input, feedbackStyle });
  const parts = [];
  if (voice) {
    if (estimateInlineBytes(input.wavBlob.size, 8000) >= INLINE_LIMIT_BYTES) {
      throw new AIError('too_large', 'That recording is too long for one turn — try a shorter answer (under ~5 minutes).');
    }
    parts.push({ inlineData: { mimeType: input.wavBlob.type || 'audio/wav', data: await blobToBase64(input.wavBlob) } });
  }
  parts.push({ text: user });
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts, schema: TURN_SCHEMA,
    timeoutMs: voice ? practiceConfig.audioTurnTimeoutMs : practiceConfig.turnTimeoutMs,
    maxOutputTokens: practiceConfig.turnMaxTokens, maxModels: practiceConfig.turnMaxModels, what: 'one practice-conversation turn',
  });
  const result = normaliseTurn(data, { scenario: sc, prep, input, history });
  return keepGoing(result, { apiKey, model, signal, scenario: sc, level, prep, history });
}

// ---------------------------------------------------------------------------------------------------------------
// summarizeSession
// ---------------------------------------------------------------------------------------------------------------

function transcriptLines(turns, sc, max = practiceConfig.summaryMaxTurns) {
  const list = asArray(turns).filter((t) => isObj(t) && (asText(t.ja) || asText(t.en)));
  const shown = list.slice(-max);
  const lines = shown.map((t) => {
    if (t.role !== 'user') return `P: ${clip(t.ja, 240)}${isTranslate(sc) && t.en ? ` [EN: ${clip(t.en, 200)}]` : ''}`;
    let l = `L${t.mode === 'voice' ? '(voice)' : ''}: ${clip(t.ja, 400) || '(unclear)'}`;
    if (t.correction?.needed && t.correction.corrected) l += ` → FIX: ${clip(t.correction.corrected, 300)}${t.correction.note ? ` (${clip(t.correction.note, 140)})` : ''}`;
    const pr = asArray(t.pronunciation).filter(isObj).map((p) => `${clip(p.word, 20)}: ${clip(p.issue, 60)}`);
    if (pr.length) l += ` [pron: ${pr.join('; ')}]`;
    const pu = asArray(t.patternsUsed).filter(isObj).map((p) => `${clip(p.ja, 30)}${p.correct ? '✓' : '✗'}`);
    if (pu.length) l += ` [patterns: ${pu.join(', ')}]`;
    return l;
  });
  if (list.length > shown.length) lines.unshift(`(${list.length - shown.length} earlier turns omitted)`);
  return lines.join('\n');
}

export function buildSummaryPrompt({ scenario, level = 'N3', prep, turns = [], activeTargets = [] }) {
  const sc = resolveScenario(scenario);
  const pats = patternList(prep);
  const userTurns = asArray(turns).filter((t) => isObj(t) && t.role === 'user').length;
  const system = `You review a finished Japanese output-practice session for an adult JLPT ${level} learner. Return one JSON object matching the schema. English for feedback, Japanese for Japanese examples. Readings: ${readingsRule(level)}
- scores 0-100 calibrated for ${level} speaking/writing spontaneously: 50 = typical ${level}, 70 = clearly above level, 85+ = near-native for this aspect, <40 = hard to understand. Do NOT inflate. naturalness = how native-like the phrasing and register were for this scenario.${userTurns < PRACTICE_MIN_TURNS ? ` This session was short (${userTurns} learner turns): say so in the summary and keep scores tentative.` : ''}
- patternResults: one entry for EVERY key pattern listed (ja exactly as listed): used, correct (false if not used), note (how it went, or one way it could have been used).
- strengths: 1-4 specific things. focusNext: ONE concrete thing.
- cards: 3-8 review cards from THIS session's real mistakes (the FIX lines first), then key patterns they missed or misused, then useful phrases from the conversation. kind = correction|vocab|pronunciation|pitch. ${CARD_RULE} Prefer say-it and cloze cards built from what the learner actually tried to say in this session.
- nextTargets: 0-3 patterns/words/expressions the learner should consciously use next, taken from what they were TRYING to say in this session (the correct form of a mistake, or a more natural way to say something they said). Not random grammar; not one of the active targets.`;
  const user = [
    scenarioLine(sc, level),
    pats.length ? `Key patterns: ${pats.map((k) => k.ja).join('; ')}` : 'Key patterns: none.',
    asArray(activeTargets).length ? `Active targets: ${asArray(activeTargets).slice(0, 12).map((t) => clip(isObj(t) ? t.ja : t, 40)).join(' / ')}` : '',
    `Transcript (P = partner, L = learner; FIX = per-turn correction):\n${transcriptLines(turns, sc)}`,
  ].filter(Boolean).join('\n');
  return { system, user, sc, userTurns };
}

/** Pure. Coerces model output into SessionSummary; fills patternResults for every key pattern. */
export function normaliseSummary(raw, { prep, turns = [], userTurns } = {}) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = {}; } }
  if (!isObj(raw)) raw = {};
  const nUser = Number.isFinite(userTurns) ? userTurns : asArray(turns).filter((t) => isObj(t) && t.role === 'user').length;
  const sc = isObj(raw.scores) ? raw.scores : {};
  const scores = {
    grammar: clampScore(sc.grammar), vocabulary: clampScore(sc.vocabulary),
    fluency: clampScore(sc.fluency), naturalness: clampScore(sc.naturalness),
  };

  // Per-turn evidence (ground truth from the live session).
  const evidence = new Map();
  for (const t of asArray(turns)) {
    if (!isObj(t) || t.role !== 'user') continue;
    for (const p of asArray(t.patternsUsed)) {
      if (!isObj(p)) continue;
      const k = targetKey(p.ja);
      const e = evidence.get(k) || { used: false, correct: false };
      e.used = true; e.correct = e.correct || !!p.correct;
      evidence.set(k, e);
    }
  }
  const modelRes = asArray(raw.patternResults).filter((p) => isObj(p) && asText(p.ja));
  const patternResults = patternList(prep).map((kp) => {
    const k = targetKey(kp.ja);
    const m = modelRes.find((p) => targetKey(p.ja) === k)
      || modelRes.find((p) => { const pk = targetKey(p.ja); return pk && (pk.includes(k) || k.includes(pk)); });
    const ev = evidence.get(k);
    const used = (m ? bool(m.used) : false) || !!ev?.used;
    const correct = used && (m && bool(m.used) ? bool(m.correct) || !!ev?.correct : !!ev?.correct);
    return { ja: kp.ja, targetId: kp.targetId || null, used, correct, note: m ? clip(m.note, 240) : '' };
  });

  const seen = new Set();
  const cards = asArray(raw.cards)
    .filter((c) => isObj(c) && asText(c.front) && asText(c.back))
    .map((c) => fixRecallCard({ front: clip(c.front, 300), answer: clip(c.answer, 120), back: clip(c.back, 400), note: clip(c.note, 300), kind: enumOr(c.kind, CARD_KINDS, 'correction') }))
    .filter(Boolean)
    .filter((c) => { const k = c.front.replace(/\s+/g, '').toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 8);

  let summary = clip(raw.summary, 1200);
  if (nUser < 3 && !/short/i.test(summary)) summary = `Short session (${nUser} turn${nUser === 1 ? '' : 's'}) — scores are rough.${summary ? ' ' + summary : ''}`;

  return {
    summary,
    strengths: (typeof raw.strengths === 'string' ? [raw.strengths] : asArray(raw.strengths)).map((s) => clip(s, 240)).filter(Boolean).slice(0, 4),
    focusNext: clip(raw.focusNext, 300),
    scores,
    patternResults,
    cards,
    nextTargets: normaliseNextTargets(raw.nextTargets),
  };
}

/** @returns {Promise<SessionSummary>} */
export async function summarizeSession({ apiKey, model, scenario, level = 'N3', prep, turns = [], activeTargets = [], signal, onProgress } = {}) {
  const { system, user, userTurns } = buildSummaryPrompt({ scenario, level, prep, turns, activeTargets });
  if (!userTurns) {
    // Nothing to evaluate: don't spend a request.
    return normaliseSummary({ summary: 'No learner turns in this session, so there is nothing to evaluate yet.' }, { prep, turns, userTurns });
  }
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: SUMMARY_SCHEMA,
    timeoutMs: practiceConfig.summaryTimeoutMs, maxOutputTokens: practiceConfig.summaryMaxTokens, what: 'a practice-session review',
  });
  return normaliseSummary(data, { prep, turns, userTurns });
}

// ---------------------------------------------------------------------------------------------------------------
// checkRepeat — "say it again" (shadowing): did the learner say the target sentence?
// ---------------------------------------------------------------------------------------------------------------

export const REPEAT_MATCHES = ['exact', 'close', 'different'];

export const REPEAT_SCHEMA = {
  type: 'object',
  properties: {
    heard: S('What the learner actually said, transcribed exactly as heard in Japanese (kana/kanji), NOT corrected towards the target. "" if silent/unclear.'),
    match: { type: 'string', enum: REPEAT_MATCHES, description: 'exact = same sentence (natural spelling variants only); close = 1-3 small slips; different = a different/incomplete sentence or unclear audio.' },
    score: { type: 'integer', minimum: 0, maximum: 100 },
    issues: {
      type: 'array', maxItems: 3,
      items: {
        type: 'object',
        properties: {
          word: S('The target word/part that was wrong, as written in the target.'),
          tip: S('Concrete English fix, e.g. "は, not が", "hold the small っ", "long おう in 東京".'),
        },
        required: ['word', 'tip'],
      },
    },
    tip: S('ONE short English line: the most useful thing to do on the next try (or praise if exact).'),
  },
  required: ['heard', 'match', 'score', 'issues', 'tip'],
};

const REPEAT_DEFAULT_TIP = {
  exact: 'Spot on — try it once more a little faster, like a native speaker.',
  close: 'Nearly there — listen once more and copy the rhythm.',
  different: 'That was a different sentence — listen again, then say it slowly, phrase by phrase.',
};
const REPEAT_UNCLEAR_TIP = 'I couldn’t hear that clearly — move closer to the mic and try again.';
const REPEAT_SCORE_RANGE = { exact: [85, 100], close: [45, 89], different: [0, 59] };
const REPEAT_SCORE_DEFAULT = { exact: 95, close: 70, different: 25 };

const repeatTargetOf = (t) => (isObj(t) ? { ja: clip(t.ja, 400), en: clip(t.en, 300) } : { ja: clip(t, 400), en: '' });

export function buildRepeatPrompt({ target, level = 'N3', durationSec } = {}) {
  const t = repeatTargetOf(target);
  const system = `You are a Japanese pronunciation coach checking a shadowing exercise. An adult JLPT ${level} learner heard a target sentence and tried to say it back; the recording is attached. Return one JSON object matching the schema; English for tips, Japanese for Japanese.
1. heard: transcribe EXACTLY what the learner said, as heard — kana/kanji as pronounced, keeping their mistakes. Do NOT auto-correct towards the target: if they said 「きて」 where the target has 「きって」, write きて; if they dropped or swapped a particle, write what they said. Ignore background noise. If the audio is silent, unintelligible or not Japanese speech: heard = "", match = "different", score = 0, issues = [], tip = ask them to try again closer to the mic.
2. match, comparing heard with the target:
   - "exact": the same sentence. Writing differences (kanji vs kana, punctuation, numerals) and a tiny hesitation do not count.
   - "close": the same sentence with 1-3 small slips: a wrong or missing particle, a missing small っ, a short vowel that should be long (or the reverse), ん dropped, a wrong conjugation ending, one word swapped/missing, or a different register (e.g. だ instead of です, plain instead of ます) — register differences always count as close, never exact.
   - "different": a different or much shorter sentence, several words missing or wrong, or unclear audio.
3. score 0-100 (exact 85-100, close 45-89, different 0-59).
4. issues: up to 3, most important first, only for close/different and only for things really in the audio: word = the part of the TARGET that went wrong (as written in the target), tip = a concrete fix (e.g. "use は, not が", "hold the small っ for a beat", "stretch the long おう", "say 行きました, not 行きます"). Don't judge pitch accent unless it is clearly wrong; never invent problems. [] for exact.
5. tip: one short English line for the next try (if exact, brief praise + one way to sound even more natural).`;
  const user = [
    `Target sentence: ${t.ja}`,
    t.en ? `Meaning: ${t.en}` : '',
    Number.isFinite(Number(durationSec)) && Number(durationSec) > 0 ? `Recording length: ${Math.round(Number(durationSec) * 10) / 10}s` : '',
    'The learner\'s attempt is the attached audio.',
  ].filter(Boolean).join('\n');
  return { system, user, target: t };
}

/** Pure. Coerces model output into RepeatResult { heard, match, score, issues:[{word, tip}], tip }. */
export function normaliseRepeat(raw, { target } = {}) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = {}; } }
  if (!isObj(raw)) raw = {};
  const t = repeatTargetOf(target);
  const heard = clip(raw.heard, 400).trim();
  if (!heard || !targetKey(heard)) {
    // Unclear / silent: keep the model's tip only if it really is a "try again" tip.
    const mt = clip(raw.tip, 240).trim();
    return { heard: '', match: 'different', score: 0, issues: [], tip: /again|mic|hear|clear|louder/i.test(mt) ? mt : REPEAT_UNCLEAR_TIP };
  }
  const seen = new Set();
  let issues = (typeof raw.issues === 'string' ? [raw.issues] : asArray(raw.issues))
    .map((i) => {
      if (typeof i === 'string') {
        const m = /^\s*([^:：—–-]{1,30})\s*[:：—–-]\s*(.+)$/.exec(i);
        return m ? { word: m[1], tip: m[2] } : { word: '', tip: i };
      }
      return isObj(i) ? { word: asText(i.word), tip: asText(i.tip) || asText(i.issue) } : null;
    })
    .filter((i) => i && i.tip.trim())
    .map((i) => ({ word: clip(i.word, 40).trim(), tip: clip(i.tip, 200).trim() }))
    .filter((i) => { const k = `${targetKey(i.word)}|${i.tip.toLowerCase()}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 3);

  const same = !!t.ja && targetKey(heard) === targetKey(t.ja);
  let match = enumOr(raw.match, REPEAT_MATCHES, '');
  if (!match) {
    const n = toNumber(raw.score);
    match = same ? 'exact' : Number.isFinite(n) ? (n >= 85 ? 'exact' : n >= 45 ? 'close' : 'different') : (issues.length ? 'close' : 'different');
  }
  if (same && !issues.length) match = 'exact';      // the model's own transcript equals the target
  if (match === 'exact') issues = [];

  const [lo, hi] = REPEAT_SCORE_RANGE[match];
  const n = toNumber(raw.score);
  const score = Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : REPEAT_SCORE_DEFAULT[match];
  return { heard, match, score, issues, tip: clip(raw.tip, 240).trim() || REPEAT_DEFAULT_TIP[match] };
}

/**
 * "Say it again": send the learner's attempt (16 kHz WAV, inline) + the target sentence, get a verdict.
 * @returns {Promise<{heard:string, match:'exact'|'close'|'different', score:number, issues:{word:string,tip:string}[], tip:string}>}
 */
export async function checkRepeat({ apiKey, model, target, wavBlob, durationSec, level = 'N3', signal, onProgress } = {}) {
  const t = repeatTargetOf(target);
  if (!t.ja) throw new AIError('bad_response', 'Nothing to compare with — the target sentence is empty');
  if (!wavBlob || !(wavBlob.size > 0)) throw new AIError('bad_response', 'No audio to check');
  if (!apiKey || !String(apiKey).trim()) throw new AIError('auth', 'No Gemini API key set');
  if (Number(durationSec) > practiceConfig.repeatMaxSec || estimateInlineBytes(wavBlob.size, 4000) >= INLINE_LIMIT_BYTES) {
    throw new AIError('too_large', 'That recording is too long — just say the one sentence.');
  }
  const { system, user } = buildRepeatPrompt({ target: t, level, durationSec });
  const parts = [
    { inlineData: { mimeType: wavBlob.type || 'audio/wav', data: await blobToBase64(wavBlob) } },
    { text: user },
  ];
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts, schema: REPEAT_SCHEMA,
    timeoutMs: practiceConfig.repeatTimeoutMs, maxOutputTokens: practiceConfig.repeatMaxTokens,
    maxModels: practiceConfig.repeatMaxModels, what: 'a shadowing (repeat-after-me) check',
  });
  return normaliseRepeat(data, { target: t });
}

// ---------------------------------------------------------------------------------------------------------------
// Transport wrapper
// ---------------------------------------------------------------------------------------------------------------

async function run(opts) {
  try {
    return await generateJson(opts);
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (opts.signal?.aborted || err?.name === 'AbortError') throw new AIError('aborted', 'Aborted', { cause: err });
    throw new AIError('bad_response', String(err?.message || err), { cause: err });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// checkSelfFix — v8 Pedagogy "Can you fix this one?": the learner re-says / types their own sentence with the error
// fixed, BEFORE seeing the fix. Cheap call (short timeout, ≤2 models); inline WAV like checkRepeat.
// ---------------------------------------------------------------------------------------------------------------

export const SELF_FIX_VERDICTS = ['right', 'close', 'wrong'];
export const SELF_FIX_SCHEMA = {
  type: 'object',
  properties: {
    heard: S('What the learner said (audio: transcribed exactly as heard, NOT corrected) or typed. "" if silent/unclear.'),
    verdict: { type: 'string', enum: SELF_FIX_VERDICTS, description: 'right = the error is fixed (the reference fix or any other correct, natural fix); close = partly fixed or a new small slip; wrong = not fixed, unchanged, or unclear.' },
    note: S('ONE short, kind English sentence: what they got right, or a hint about what is still off (do not just reveal the answer).'),
  },
  required: ['heard', 'verdict', 'note'],
};

export function buildSelfFixPrompt({ sentence = '', original = '', corrected = '', explanation = '', type = '', level = 'N3', voice = false, attempt = '' } = {}) {
  const system = `You are a Japanese teacher checking a self-correction exercise. An adult JLPT ${level} learner said a sentence with an error; they were shown which part was wrong (not the fix) and asked to say or type the sentence again, fixed. Return one JSON object matching the schema; English for the note.
- heard: ${voice ? 'transcribe EXACTLY what the learner said in the attached audio, keeping their mistakes. Do not tidy it towards the fix. Silent/unclear/not Japanese → heard = "", verdict = "wrong", note asks them to try again closer to the mic.' : 'copy the typed answer.'}
- verdict: "right" if the error is fixed — the reference fix OR any other grammatical, natural fix of the same error (a different but correct particle choice, plain vs polite form matching the sentence, small wording changes elsewhere are all fine). "close" if they fixed part of it or fixed it but introduced a new small slip. "wrong" if the error is still there, they said the original again, or it's a different sentence.
- note: one short sentence. If right: say briefly what they fixed. If close/wrong: a hint pointing at what to look at again (e.g. "Think about which particle marks where you go."), without writing the corrected words.`;
  const user = [
    `Their original sentence: ${clip(sentence || original, 300)}`,
    `The wrong part: ${clip(original, 120)}`,
    `Reference fix (hidden from the learner): ${clip(corrected, 160)}`,
    explanation ? `Why: ${clip(explanation, 240)}` : '',
    type ? `Error type: ${type}` : '',
    voice ? 'The learner\'s fixed version is the attached audio.' : `The learner typed: ${clip(attempt, 300)}`,
  ].filter(Boolean).join('\n');
  return { system, user };
}

/** Pure. -> { heard, verdict, note } */
export function normaliseSelfFix(raw, { typed = '' } = {}) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = {}; } }
  if (!isObj(raw)) raw = {};
  const heard = typed ? clip(typed, 300) : clip(raw.heard, 300).trim();
  if (!heard || !targetKey(heard)) return { heard: '', verdict: 'wrong', note: 'I couldn’t hear that clearly — try again a little closer to the mic.' };
  const verdict = enumOr(raw.verdict, SELF_FIX_VERDICTS, 'wrong');
  const dflt = { right: 'Fixed — nice work.', close: 'Nearly — look at the highlighted part once more.', wrong: 'Not quite — look at the highlighted part again.' };
  return { heard, verdict, note: clip(raw.note, 240).trim() || dflt[verdict] };
}

/**
 * @param attempt { text } | { wavBlob, durationSec }
 * @returns {Promise<{heard:string, verdict:'right'|'close'|'wrong', note:string}>}
 */
export async function checkSelfFix({ apiKey, model, sentence = '', original, corrected, explanation = '', type = '', attempt = {}, level = 'N3', signal, onProgress } = {}) {
  if (!asText(original) || !asText(corrected)) throw new AIError('bad_response', 'Nothing to check');
  const voice = !!attempt?.wavBlob;
  if (!voice && !asText(attempt?.text)) throw new AIError('bad_response', 'Type or say your fixed version first');
  if (voice && !(attempt.wavBlob.size > 0)) throw new AIError('bad_response', 'No audio to check');
  if (!apiKey || !String(apiKey).trim()) throw new AIError('auth', 'No Gemini API key set');
  if (voice && (Number(attempt.durationSec) > practiceConfig.repeatMaxSec || estimateInlineBytes(attempt.wavBlob.size, 4000) >= INLINE_LIMIT_BYTES)) {
    throw new AIError('too_large', 'That recording is too long — just say the one sentence.');
  }
  const { system, user } = buildSelfFixPrompt({ sentence, original, corrected, explanation, type, level, voice, attempt: attempt?.text });
  const parts = [];
  if (voice) parts.push({ inlineData: { mimeType: attempt.wavBlob.type || 'audio/wav', data: await blobToBase64(attempt.wavBlob) } });
  parts.push({ text: user });
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts, schema: SELF_FIX_SCHEMA,
    timeoutMs: practiceConfig.repeatTimeoutMs, maxOutputTokens: practiceConfig.repeatMaxTokens,
    maxModels: practiceConfig.repeatMaxModels, what: 'a self-correction check',
  });
  return normaliseSelfFix(data, { typed: voice ? '' : asText(attempt.text) });
}
