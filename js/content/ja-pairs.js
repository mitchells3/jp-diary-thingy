// ja-pairs.js — curated Japanese minimal pairs for the 音 Sounds drills (static, reviewed data; no DOM).
//
// Each pair: { id, a:Word, b:Word, note? }   Word = { word, reading /*hiragana or katakana*/, meaning, accent? }
//   accent: Tokyo (standard) pitch-accent number (0 = heiban, 1 = atamadaka, n = drop after mora n), only where it is
//   the point of the drill (pitch set) AND was checked against a source (see SOURCES). Segmental sets leave it out.
//   accentAlt: other accent numbers a dictionary also accepts (none of them may equal the partner's accent).
//
// AUDIO. No recording URL is hard-coded: at build time (2026-12-23) Wikimedia Commons could not be reached from the
// build machine, so nothing could be verified. Instead js/pron.js looks recordings up AT RUN TIME from Wikimedia
// Commons (Lingua Libre files "LL-Q5287 (jpn)-<speaker>-<word>.wav", CORS via origin=*), reads each file's licence
// and author from the Commons API, keeps only freely licensed ones (CC BY / CC BY-SA / CC0 / public domain) and shows
// the attribution. Sets with voice:'native-only' (pitch) are never spoken by a synthetic voice — a TTS engine can put
// the accent in the wrong place, which would teach the wrong thing. Other sets fall back to the app's voice (labelled
// "AI voice") when a pair has no native recording for both words.
//
// Kept to contrasts English speakers actually confuse; every word is common enough to be worth knowing unless marked.

export const SOURCES = {
  pitch: [
    'Elon.io, "Pitch Accent Minimal Pairs" (雨/飴, 箸/橋/端, 花/鼻, 神/髪/紙) — https://elon.io/grammar/japanese/pronunciation/pitch-accent-minimal-pairs',
    'Kanshudo, 箸 1 · 橋 2 · 端 0 — https://www.kanshudo.com/poi/chopsticks',
    '日本大百科全書(ニッポニカ)「同音語のアクセント」(杉藤美代子): 赤/垢, 朝/麻, 雨/飴, 飼う/買う, 牡蠣/柿 — https://kotobank.jp/word/同音語のアクセント',
    'Schaefer & Darcy (2020), "Fried persimmons and dried oysters": 着る LH / 切る HL',
    'おにぎり君の日本語発音教室, 動詞のアクセント: 変える heiban; 帰る drop moves earlier (か＼える) — https://aiueo.cc/pages_v2/en/pronounce/web/pw103.php',
  ],
  audio: 'Wikimedia Commons / Lingua Libre (volunteer native speakers), looked up at run time; licence + author shown per file.',
};

/** Contrast sets, in the order shown. categories = js/ai.js PRON_CATEGORIES that point to this set. */
export const CONTRASTS = [
  {
    id: 'long', ja: '長音', label: 'Long vs short vowels', categories: ['long_vowel'], voice: 'native-or-ai',
    keywords: [/long vowel/i, /vowel length/i, /長音/, /lengthen/i],
    explain: {
      hear: 'A long vowel is a whole extra beat (mora), not a stressed or louder vowel. おばあさん has five beats, おばさん four. Count the beats while you listen — the long one feels like it pauses on the vowel.',
      make: 'Tap a finger for every mora: お・ば・あ・さ・ん. Hold the vowel for the full extra tap at an even speed. English speakers tend to shorten long vowels in fast speech; keep the beat even when you speed up.',
      tip: 'Spelling help: えい usually sounds like ええ (時計 = とけえ, 世紀 = せえき), おう like おお (高校 = こおこお).',
    },
  },
  {
    id: 'sokuon', ja: '促音', label: 'Small っ (double consonant)', categories: ['sokuon'], voice: 'native-or-ai',
    keywords: [/small ?っ/i, /sokuon/i, /double consonant/i, /geminat/i, /促音/],
    explain: {
      hear: 'っ is a silent beat: the mouth gets ready for the next consonant and holds it for one mora. 切手 (き・っ・て) has three beats, 来て (き・て) two. Listen for a tiny gap before the consonant.',
      make: 'Say きって as き + (hold the "t" closed for one tap) + て. Don’t add a vowel and don’t just say the t harder — it is length (silence), not force.',
      tip: '待って vs 待て: the short one is a blunt command. Missing っ can change meaning or make you sound rude.',
    },
  },
  {
    id: 'n', ja: '撥音', label: 'ん (its own beat)', categories: ['n'], voice: 'native-or-ai',
    keywords: [/「ん」/, /ん sound/i, /moraic n/i, /syllabic n/i, /撥音/],
    explain: {
      hear: 'ん is a full beat on its own. In きんえん (禁煙) the ん does not join the next vowel, so it never turns into ね: き・ん・え・ん (4 beats) vs き・ね・ん (記念, 3 beats).',
      make: 'Before a vowel, let ん be nasal without touching your tongue to the top of your mouth (a nasal "ng"-like sound), then start the vowel fresh. Give it a whole tap.',
      tip: 'Romaji hides this: kin’en vs kinen. Think in kana and count beats.',
    },
  },
  {
    id: 'voicing', ja: '清音・濁音', label: 'Voiced vs voiceless (t/d, k/g, p/b)', categories: [], voice: 'native-or-ai',
    keywords: [/voic(ed|eless|ing)/i, /dakuten/i, /濁音/, /清音/, /\bt\/d\b/i, /\bk\/g\b/i],
    explain: {
      hear: 'Japanese て/か/ぱ have little of the English puff of air, so to English ears they can sound like で/が/ば. Listen to the throat buzz instead: で, が, ば buzz from the very start of the consonant.',
      make: 'For で/ぎ/ば, start the voice (hum) before you release the consonant. For て/き/ぱ, keep the throat quiet until the vowel. Put a hand on your throat to feel it.',
      tip: '天気 (weather) vs 電気 (lights): 電気をつけて means turn the light on — the buzz matters.',
    },
  },
  {
    id: 'tsu_su', ja: 'つ・す', label: 'つ vs す', categories: ['tsu_su'], voice: 'native-or-ai',
    keywords: [/\btsu\b/i, /つ.{0,6}す|す.{0,6}つ/, /"ts"/i],
    explain: {
      hear: 'つ starts with a stop: the tongue touches behind the teeth and releases into the hiss (ts). す is hiss only. In fast speech the vowel u is often whispered, so the consonant is all you get.',
      make: 'Say "cats" and keep only the "ts" — that is the start of つ. For す, never let the tongue touch.',
      tip: 'つき (moon) vs すき (like) — 月が好き is a good tongue twister.',
    },
  },
  {
    id: 'yoon', ja: '拗音', label: 'Small ゃゅょ vs big やゆよ', categories: [], voice: 'native-or-ai',
    keywords: [/yōon/i, /yoon/i, /small (ya|yu|yo|ゃ|ゅ|ょ)/i, /拗音/],
    explain: {
      hear: 'A small ゃゅょ merges with the kana before it into ONE beat: びょ is one mora, びよ is two. 病院 (びょ・う・い・ん, 4) vs 美容院 (び・よ・う・い・ん, 5).',
      make: 'For びょ, glide straight from b into yo with no vowel between. For びよ, say a clear "bi" and then "yo".',
      tip: 'Asking for the 美容院 (hair salon) but saying 病院 (hospital) is a classic mix-up.',
    },
  },
  {
    id: 'pitch', ja: 'アクセント', label: 'Pitch accent', categories: [], voice: 'native-only', pitchNotes: true,
    keywords: [/pitch/i, /accent (pattern|drop|nucleus)/i, /アクセント/, /高低/],
    explain: {
      hear: 'Japanese words have a melody of high and low beats (standard Tokyo accent). 雨 is HIGH-low (あ＼め), 飴 is low-HIGH (あめ). Listen for where the voice drops — loudness doesn’t matter.',
      make: 'Hum the line first, then say the word on it. The drop is a step down from one beat to the next, not a slide.',
      tip: 'The number is where the drop comes: 0 = no drop (stays high, the particle after stays high too), 1 = drop after the first beat, 2 = after the second. Recordings come from volunteer native speakers; regional accents (e.g. Kansai) can differ from the Tokyo line shown.',
    },
  },
];

const w = (word, reading, meaning, extra = {}) => ({ word, reading, meaning, ...extra });

/** contrast id -> pairs. a/b order is arbitrary; drills randomise which one plays. */
export const PAIRS = {
  long: [
    { id: 'obasan', a: w('おばさん', 'おばさん', 'aunt; middle-aged woman'), b: w('おばあさん', 'おばあさん', 'grandmother; old woman') },
    { id: 'ojisan', a: w('おじさん', 'おじさん', 'uncle; middle-aged man'), b: w('おじいさん', 'おじいさん', 'grandfather; old man') },
    { id: 'biru', a: w('ビル', 'ビル', 'building'), b: w('ビール', 'ビール', 'beer') },
    { id: 'shujin', a: w('主人', 'しゅじん', 'husband; owner'), b: w('囚人', 'しゅうじん', 'prisoner'), note: 'Uncommon word (囚人) — learn the sound, not the word.' },
    { id: 'yuki', a: w('雪', 'ゆき', 'snow'), b: w('勇気', 'ゆうき', 'courage') },
    { id: 'tori', a: w('鳥', 'とり', 'bird'), b: w('通り', 'とおり', 'street; avenue') },
    { id: 'tokei', a: w('時計', 'とけい', 'clock; watch'), b: w('統計', 'とうけい', 'statistics') },
    { id: 'seki', a: w('席', 'せき', 'seat'), b: w('世紀', 'せいき', 'century') },
    { id: 'ie', a: w('家', 'いえ', 'house; home'), b: w('いいえ', 'いいえ', 'no') },
  ],
  sokuon: [
    { id: 'kite', a: w('来て', 'きて', 'come (te-form: “come over”)'), b: w('切手', 'きって', 'postage stamp') },
    { id: 'saka', a: w('坂', 'さか', 'slope; hill'), b: w('作家', 'さっか', 'writer; author') },
    { id: 'oto', a: w('音', 'おと', 'sound'), b: w('夫', 'おっと', 'husband') },
    { id: 'mate', a: w('待て', 'まて', 'Wait! (blunt command)'), b: w('待って', 'まって', 'wait (“hang on”)'), note: '待って is what you say to friends; 待て sounds like an order.' },
    { id: 'ite', a: w('いて', 'いて', 'be / stay (te-form of いる)'), b: w('行って', 'いって', 'go (te-form of 行く)') },
    { id: 'kata', a: w('肩', 'かた', 'shoulder'), b: w('勝った', 'かった', 'won (past of 勝つ)') },
    { id: 'kaki', a: w('柿', 'かき', 'persimmon'), b: w('活気', 'かっき', 'liveliness; energy') },
    { id: 'shita', a: w('下', 'した', 'below; under'), b: w('知った', 'しった', 'found out (past of 知る)') },
  ],
  n: [
    { id: 'kinen', a: w('禁煙', 'きんえん', 'no smoking'), b: w('記念', 'きねん', 'commemoration; memento') },
    { id: 'tani', a: w('単位', 'たんい', 'unit; (course) credit'), b: w('谷', 'たに', 'valley') },
    { id: 'kanji', a: w('漢字', 'かんじ', 'kanji'), b: w('火事', 'かじ', '(house) fire') },
    { id: 'sanka', a: w('参加', 'さんか', 'taking part'), b: w('坂', 'さか', 'slope; hill') },
  ],
  voicing: [
    { id: 'tenki', a: w('天気', 'てんき', 'weather'), b: w('電気', 'でんき', 'electricity; the lights') },
    { id: 'kin', a: w('金', 'きん', 'gold'), b: w('銀', 'ぎん', 'silver') },
    { id: 'kagi', a: w('柿', 'かき', 'persimmon'), b: w('鍵', 'かぎ', 'key') },
    { id: 'daigaku', a: w('退学', 'たいがく', 'dropping out of school'), b: w('大学', 'だいがく', 'university') },
    { id: 'pan', a: w('パン', 'パン', 'bread'), b: w('バン', 'バン', 'van') },
  ],
  tsu_su: [
    { id: 'tsuki', a: w('月', 'つき', 'moon; month'), b: w('好き', 'すき', 'like; love') },
    { id: 'natsu', a: w('夏', 'なつ', 'summer'), b: w('茄子', 'なす', 'eggplant / aubergine') },
    { id: 'itsu', a: w('いつ', 'いつ', 'when'), b: w('椅子', 'いす', 'chair') },
    { id: 'tsuru', a: w('釣る', 'つる', 'to fish (catch)'), b: w('する', 'する', 'to do') },
    { id: 'tsuku', a: w('着く', 'つく', 'to arrive'), b: w('空く', 'すく', 'to get empty (お腹が空く = get hungry)') },
  ],
  yoon: [
    { id: 'byouin', a: w('病院', 'びょういん', 'hospital'), b: w('美容院', 'びよういん', 'hair salon') },
    { id: 'kyou', a: w('今日', 'きょう', 'today'), b: w('器用', 'きよう', 'good with one’s hands') },
    { id: 'ryou', a: w('量', 'りょう', 'amount'), b: w('利用', 'りよう', 'use; making use of') },
    { id: 'juu', a: w('十', 'じゅう', 'ten'), b: w('自由', 'じゆう', 'freedom') },
  ],
  pitch: [
    { id: 'ame', a: w('雨', 'あめ', 'rain', { accent: 1 }), b: w('飴', 'あめ', 'candy', { accent: 0 }) },
    { id: 'hashi', a: w('箸', 'はし', 'chopsticks', { accent: 1 }), b: w('橋', 'はし', 'bridge', { accent: 2 }) },
    { id: 'kami', a: w('神', 'かみ', 'god', { accent: 1 }), b: w('紙', 'かみ', 'paper', { accent: 2 }) },
    { id: 'kaki-p', a: w('牡蠣', 'かき', 'oyster', { accent: 1 }), b: w('柿', 'かき', 'persimmon', { accent: 0 }) },
    { id: 'aka', a: w('赤', 'あか', 'red', { accent: 1 }), b: w('垢', 'あか', 'grime (on skin)', { accent: 2 }), note: '垢 is uncommon — it’s here for the sound.' },
    { id: 'asa', a: w('朝', 'あさ', 'morning', { accent: 1 }), b: w('麻', 'あさ', 'hemp; linen', { accent: 2 }), note: '麻 is uncommon — it’s here for the sound.' },
    { id: 'kau', a: w('飼う', 'かう', 'to keep (a pet)', { accent: 1 }), b: w('買う', 'かう', 'to buy', { accent: 0 }) },
    { id: 'kiru', a: w('切る', 'きる', 'to cut', { accent: 1 }), b: w('着る', 'きる', 'to wear (on the body)', { accent: 0 }) },
    { id: 'kaeru', a: w('帰る', 'かえる', 'to go home', { accent: 1, accentAlt: [2] }), b: w('変える', 'かえる', 'to change (something)', { accent: 0 }) },
  ],
};

/** Contrast for a diary pronunciation note ({ category, issue, tip, word }) or null. Pure. */
export function contrastForNote(note) {
  if (!note) return null;
  const cat = String(note.category || '');
  const byCat = CONTRASTS.find((c) => c.categories.includes(cat));
  if (byCat) return byCat.id;
  const text = `${note.issue || ''} ${note.tip || ''}`;
  for (const c of CONTRASTS) if (c.keywords.some((re) => re.test(text))) return c.id;
  return null;
}

export const contrastById = (id) => CONTRASTS.find((c) => c.id === id) || null;
