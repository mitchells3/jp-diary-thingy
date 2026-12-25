// ja-pictures.js — 絵で話す Picture talk: openly licensed photos of everyday Japan to describe aloud (static data; no DOM).
//
// PICTURES: [{ id, file /*"File:…" title on Wikimedia Commons*/, thumb /*800px thumbnail URL*/, page /*Commons file
//   page*/, licence /*CC0 | Public domain | CC BY x.x | CC BY-SA x.x*/, licenceUrl?, author /*plain text*/, scene, goals:
//   ['travel'|'friends'|'work'|'jlpt'], season?: 'spring'|'summer'|'autumn'|'winter'|'newyear', level: 'N4'|'N3'|'N2',
//   hints: [3–5 × { word, reading /*kana*/, meaning }] }]
//   Show `attribution(p)` from js/pictures-commons.js under every photo and link `page` (CC BY / BY-SA require it).
//
// HOW PICTURES IS FILLED. Only by tools/build-pictures.mjs, which asks the Commons API for each shot below, keeps only
// files whose extmetadata.LicenseShortName is CC0 / public domain / CC BY / CC BY-SA, checks the 800px thumbnail
// exists, records licence + author + page, and rewrites the PICTURES block. Nothing in PICTURES is typed by hand.
// At build time (2026-12-23) commons.wikimedia.org was NOT reachable from the build machine (proxy: host not
// allowed), so PICTURES is empty for now. Until it is filled, the app can call findShotPictures(shot) from
// js/pictures-commons.js AT RUN TIME (Commons sends CORS headers with origin=*), which applies the same rules.
// Hints belong to the shot (the kind of scene), so they fit every photo found for it.
//
// Hint words: everyday words a native would use to describe the scene; readings in kana.

export const PICTURE_SCENES = {
  konbini: { ja: 'コンビニ', en: 'Convenience store' },
  station: { ja: '駅・電車', en: 'Station & trains' },
  restaurant: { ja: 'ラーメン屋・居酒屋', en: 'Ramen shop & izakaya' },
  shrine: { ja: '神社・お寺', en: 'Shrine & temple' },
  street: { ja: '街・交差点', en: 'Streets & crossings' },
  hotel: { ja: 'ホテル', en: 'Hotel' },
  supermarket: { ja: 'スーパー', en: 'Supermarket' },
  school: { ja: '学校', en: 'School' },
  park: { ja: '公園・季節', en: 'Parks & seasons' },
  newyear: { ja: 'お正月', en: 'New Year' },
  festival: { ja: 'お祭り', en: 'Festivals' },
  home: { ja: '家', en: 'Home & kitchen' },
  work: { ja: '職場・カフェ', en: 'Office & café' },
  weather: { ja: '天気', en: 'Weather' },
};

const h = (word, reading, meaning) => ({ word, reading, meaning });

/** What to look for on Commons, and the words that fit. take = photos wanted for this shot. */
export const PICTURE_SHOTS = [
  { id: 'konbini-inside', scene: 'konbini', goals: ['travel', 'work', 'friends'], level: 'N4', take: 2,
    files: ['File:Convenience store interior.jpg'],
    search: ['convenience store interior Japan', 'Lawson store interior Japan', 'FamilyMart interior Japan', 'コンビニ 店内'],
    hints: [h('棚', 'たな', 'shelf'), h('お弁当', 'おべんとう', 'boxed lunch'), h('飲み物', 'のみもの', 'drinks'), h('並んでいる', 'ならんでいる', 'to be lined up'), h('店内', 'てんない', 'inside the shop')] },
  { id: 'konbini-outside', scene: 'konbini', goals: ['travel', 'friends'], level: 'N4', take: 1,
    search: ['convenience store Japan night', 'convenience store storefront Japan street'],
    hints: [h('コンビニ', 'コンビニ', 'convenience store'), h('入り口', 'いりぐち', 'entrance'), h('自転車', 'じてんしゃ', 'bicycle'), h('明るい', 'あかるい', 'bright'), h('角', 'かど', 'street corner')] },

  { id: 'station-platform', scene: 'station', goals: ['travel', 'jlpt'], level: 'N4', take: 2,
    search: ['commuters on station platform Tokyo', 'passengers waiting for train Japan', 'JR platform Tokyo commuters', '駅 ホーム 乗客'],
    hints: [h('ホーム', 'ホーム', 'platform'), h('電車', 'でんしゃ', 'train'), h('待つ', 'まつ', 'to wait'), h('並ぶ', 'ならぶ', 'to line up'), h('乗客', 'じょうきゃく', 'passengers')] },
  { id: 'station-gates', scene: 'station', goals: ['travel', 'work'], level: 'N3', take: 2,
    search: ['ticket gates Japan station', 'automatic ticket gate Tokyo station people', '改札口'],
    hints: [h('改札', 'かいさつ', 'ticket gates'), h('通る', 'とおる', 'to go through'), h('混んでいる', 'こんでいる', 'crowded'), h('通勤', 'つうきん', 'commuting'), h('駅員', 'えきいん', 'station staff')] },
  { id: 'train-inside', scene: 'station', goals: ['travel', 'friends'], level: 'N3', take: 2,
    search: ['commuter train interior Tokyo passengers', 'Yamanote Line train interior', 'JR commuter train car interior', 'passengers inside train Japan', '電車 車内'],
    hints: [h('車内', 'しゃない', 'inside the train'), h('つり革', 'つりかわ', 'hand strap'), h('座る', 'すわる', 'to sit'), h('立っている', 'たっている', 'to be standing'), h('スマホを見る', 'スマホをみる', 'to look at one’s phone')] },
  { id: 'shinkansen', scene: 'station', goals: ['travel'], level: 'N4', take: 1,
    search: ['Shinkansen platform passengers', 'Shinkansen arriving station'],
    hints: [h('新幹線', 'しんかんせん', 'bullet train'), h('速い', 'はやい', 'fast'), h('到着する', 'とうちゃくする', 'to arrive'), h('乗る', 'のる', 'to get on'), h('荷物', 'にもつ', 'luggage')] },

  { id: 'ramen', scene: 'restaurant', goals: ['travel', 'friends'], level: 'N4', take: 2,
    categories: ['Ramen shops in Japan'],
    search: ['ramen shop counter Japan', 'ramen restaurant interior Japan customers', 'ラーメン屋 カウンター'],
    hints: [h('ラーメン屋', 'ラーメンや', 'ramen shop'), h('カウンター', 'カウンター', 'counter'), h('麺', 'めん', 'noodles'), h('すする', 'すする', 'to slurp'), h('湯気', 'ゆげ', 'steam')] },
  { id: 'izakaya', scene: 'restaurant', goals: ['friends', 'work'], level: 'N3', take: 2,
    categories: ['Izakaya'],
    search: ['izakaya interior people drinking', 'izakaya Japan lanterns', '居酒屋 店内'],
    hints: [h('居酒屋', 'いざかや', 'izakaya (Japanese pub)'), h('乾杯', 'かんぱい', 'cheers / a toast'), h('提灯', 'ちょうちん', 'paper lantern'), h('焼き鳥', 'やきとり', 'grilled chicken skewers'), h('盛り上がる', 'もりあがる', 'to get lively')] },

  { id: 'shrine', scene: 'shrine', goals: ['travel', 'jlpt'], level: 'N3', take: 2,
    search: ['Shinto shrine torii visitors', 'Meiji Jingu visitors', 'shrine torii Japan', 'Fushimi Inari torii', '神社 参拝'],
    hints: [h('神社', 'じんじゃ', 'Shinto shrine'), h('鳥居', 'とりい', 'torii gate'), h('お参りする', 'おまいりする', 'to visit and pray'), h('参道', 'さんどう', 'path leading to the shrine'), h('観光客', 'かんこうきゃく', 'tourists')] },
  { id: 'temple', scene: 'shrine', goals: ['travel', 'jlpt'], level: 'N3', take: 2,
    search: ['Senso-ji crowd', 'Buddhist temple Japan visitors main hall', 'Kiyomizu-dera visitors'],
    hints: [h('お寺', 'おてら', 'Buddhist temple'), h('本堂', 'ほんどう', 'main hall'), h('お線香', 'おせんこう', 'incense sticks'), h('五重塔', 'ごじゅうのとう', 'five-storey pagoda'), h('にぎやか', 'にぎやか', 'lively, bustling')] },

  { id: 'crossing', scene: 'street', goals: ['travel', 'jlpt'], level: 'N4', take: 2,
    categories: ['Shibuya Crossing'],
    search: ['pedestrian scramble crossing Tokyo', 'crosswalk Japan pedestrians'],
    hints: [h('交差点', 'こうさてん', 'intersection'), h('横断歩道', 'おうだんほどう', 'pedestrian crossing'), h('信号', 'しんごう', 'traffic light'), h('渡る', 'わたる', 'to cross'), h('人混み', 'ひとごみ', 'crowd')] },
  { id: 'shotengai', scene: 'street', goals: ['travel', 'friends'], level: 'N3', take: 1,
    search: ['shotengai shopping street Japan people', 'covered shopping arcade Japan', '商店街'],
    hints: [h('商店街', 'しょうてんがい', 'shopping street'), h('お店', 'おみせ', 'shop'), h('歩いている', 'あるいている', 'to be walking'), h('買い物', 'かいもの', 'shopping'), h('アーケード', 'アーケード', 'covered arcade')] },

  { id: 'hotel-front', scene: 'hotel', goals: ['travel', 'work'], level: 'N3', take: 2,
    search: ['hotel front desk Japan', 'hotel lobby reception Japan', 'ホテル フロント'],
    hints: [h('フロント', 'フロント', 'front desk'), h('チェックイン', 'チェックイン', 'check-in'), h('ロビー', 'ロビー', 'lobby'), h('スーツケース', 'スーツケース', 'suitcase'), h('受付', 'うけつけ', 'reception')] },
  { id: 'ryokan-room', scene: 'hotel', goals: ['travel'], level: 'N3', take: 1,
    search: ['ryokan room tatami futon', 'ryokan guest room Japan'],
    hints: [h('旅館', 'りょかん', 'Japanese inn'), h('畳', 'たたみ', 'tatami mat'), h('布団', 'ふとん', 'futon'), h('浴衣', 'ゆかた', 'yukata'), h('広い', 'ひろい', 'spacious')] },

  { id: 'supermarket', scene: 'supermarket', goals: ['friends', 'travel', 'work'], level: 'N4', take: 2,
    search: ['supermarket Japan vegetables', 'Japanese supermarket interior shoppers', 'スーパーマーケット 店内 日本'],
    hints: [h('スーパー', 'スーパー', 'supermarket'), h('野菜', 'やさい', 'vegetables'), h('かご', 'かご', 'shopping basket'), h('レジ', 'レジ', 'checkout'), h('値段', 'ねだん', 'price')] },

  { id: 'classroom', scene: 'school', goals: ['jlpt', 'friends'], level: 'N4', take: 2,
    search: ['Japanese school classroom', 'classroom Japan blackboard desks', '教室 黒板'],
    hints: [h('教室', 'きょうしつ', 'classroom'), h('黒板', 'こくばん', 'blackboard'), h('机', 'つくえ', 'desk'), h('授業', 'じゅぎょう', 'class, lesson'), h('先生', 'せんせい', 'teacher')] },
  { id: 'school-outside', scene: 'school', goals: ['jlpt'], level: 'N3', take: 1,
    search: ['school building Japan schoolyard', 'Japanese school entrance ceremony cherry blossoms', '校庭'],
    hints: [h('校舎', 'こうしゃ', 'school building'), h('校庭', 'こうてい', 'schoolyard'), h('部活', 'ぶかつ', 'school club activities'), h('入学式', 'にゅうがくしき', 'entrance ceremony'), h('制服', 'せいふく', 'school uniform')] },

  { id: 'hanami', scene: 'park', season: 'spring', goals: ['friends', 'travel'], level: 'N4', take: 2,
    search: ['hanami picnic cherry blossoms park Japan', 'Ueno Park hanami', '花見 公園'],
    hints: [h('桜', 'さくら', 'cherry blossoms'), h('花見', 'はなみ', 'cherry-blossom viewing'), h('満開', 'まんかい', 'in full bloom'), h('レジャーシート', 'レジャーシート', 'picnic mat'), h('散る', 'ちる', '(petals) to fall')] },
  { id: 'autumn-leaves', scene: 'park', season: 'autumn', goals: ['friends', 'travel', 'jlpt'], level: 'N3', take: 2,
    search: ['autumn leaves Kyoto visitors', 'koyo maple garden Japan autumn people', '紅葉 公園'],
    hints: [h('紅葉', 'こうよう', 'autumn leaves'), h('もみじ', 'もみじ', 'maple (leaves)'), h('落ち葉', 'おちば', 'fallen leaves'), h('散歩する', 'さんぽする', 'to take a walk'), h('きれい', 'きれい', 'beautiful')] },
  { id: 'snow', scene: 'park', season: 'winter', goals: ['friends', 'jlpt'], level: 'N4', take: 2,
    search: ['snow Kenroku-en', 'snowy street Japan winter people', 'snow park Japan winter'],
    hints: [h('雪', 'ゆき', 'snow'), h('積もる', 'つもる', 'to pile up'), h('寒い', 'さむい', 'cold'), h('真っ白', 'まっしろ', 'pure white'), h('雪かき', 'ゆきかき', 'shovelling snow')] },

  { id: 'hatsumode', scene: 'newyear', season: 'newyear', goals: ['friends', 'travel'], level: 'N3', take: 2,
    categories: ['Hatsumōde'],
    search: ['hatsumode crowd shrine New Year', '初詣'],
    hints: [h('初詣', 'はつもうで', 'first shrine visit of the year'), h('行列', 'ぎょうれつ', 'long line'), h('お賽銭', 'おさいせん', 'coin offering'), h('おみくじ', 'おみくじ', 'fortune slip'), h('お願いする', 'おねがいする', 'to make a wish')] },
  { id: 'kadomatsu', scene: 'newyear', season: 'newyear', goals: ['friends', 'jlpt'], level: 'N3', take: 1,
    categories: ['Kadomatsu'],
    search: ['kadomatsu entrance New Year'],
    hints: [h('門松', 'かどまつ', 'New Year pine decoration'), h('竹', 'たけ', 'bamboo'), h('松', 'まつ', 'pine'), h('飾る', 'かざる', 'to decorate'), h('お正月', 'おしょうがつ', 'New Year')] },
  { id: 'osechi', scene: 'newyear', season: 'newyear', goals: ['friends', 'jlpt'], level: 'N2', take: 1,
    categories: ['Osechi'],
    search: ['osechi ryori jubako', 'おせち料理'],
    hints: [h('おせち', 'おせち', 'New Year dishes'), h('重箱', 'じゅうばこ', 'stacked lacquer boxes'), h('黒豆', 'くろまめ', 'sweet black beans'), h('えび', 'えび', 'shrimp'), h('縁起がいい', 'えんぎがいい', 'lucky, auspicious')] },

  { id: 'matsuri', scene: 'festival', season: 'summer', goals: ['friends', 'travel'], level: 'N3', take: 2,
    search: ['matsuri food stalls yatai night', 'summer festival Japan yukata stalls', '夏祭り 屋台'],
    hints: [h('お祭り', 'おまつり', 'festival'), h('屋台', 'やたい', 'food stall'), h('浴衣', 'ゆかた', 'summer kimono'), h('にぎわう', 'にぎわう', 'to be bustling'), h('提灯', 'ちょうちん', 'paper lantern')] },
  { id: 'mikoshi', scene: 'festival', goals: ['travel', 'jlpt'], level: 'N2', take: 1,
    categories: ['Mikoshi'],
    search: ['mikoshi carrying festival street'],
    hints: [h('神輿', 'みこし', 'portable shrine'), h('担ぐ', 'かつぐ', 'to carry on the shoulders'), h('掛け声', 'かけごえ', 'chant, shout'), h('法被', 'はっぴ', 'happi coat'), h('迫力がある', 'はくりょくがある', 'powerful, intense')] },
  { id: 'fireworks', scene: 'festival', season: 'summer', goals: ['friends'], level: 'N4', take: 1,
    search: ['hanabi fireworks festival Japan crowd', 'Sumida River fireworks', '花火大会'],
    hints: [h('花火', 'はなび', 'fireworks'), h('花火大会', 'はなびたいかい', 'fireworks festival'), h('夜空', 'よぞら', 'night sky'), h('打ち上げる', 'うちあげる', 'to launch'), h('夏', 'なつ', 'summer')] },

  { id: 'kitchen', scene: 'home', goals: ['friends'], level: 'N4', take: 2,
    files: ['File:Japanese dining room.jpg'],
    search: ['Japanese apartment kitchen', 'kitchen Japan house', 'Japanese home kitchen', '台所 日本'],
    hints: [h('台所', 'だいどころ', 'kitchen'), h('料理する', 'りょうりする', 'to cook'), h('鍋', 'なべ', 'pot'), h('冷蔵庫', 'れいぞうこ', 'fridge'), h('流し', 'ながし', 'sink')] },
  { id: 'washitsu', scene: 'home', season: 'winter', goals: ['friends', 'travel'], level: 'N3', take: 2,
    search: ['washitsu', 'tatami room fusuma', 'washitsu tatami room home', 'kotatsu living room Japan'],
    categories: ['Kotatsu'],
    hints: [h('和室', 'わしつ', 'Japanese-style room'), h('畳', 'たたみ', 'tatami mat'), h('こたつ', 'こたつ', 'heated table'), h('座布団', 'ざぶとん', 'floor cushion'), h('ふすま', 'ふすま', 'sliding paper door')] },
  { id: 'dinner-table', scene: 'home', goals: ['friends'], level: 'N4', take: 1,
    search: ['teishoku', 'ichiju sansai', 'miso soup rice meal', 'Japanese home meal table rice miso soup', '食卓 和食'],
    hints: [h('ご飯', 'ごはん', 'rice / a meal'), h('みそ汁', 'みそしる', 'miso soup'), h('お箸', 'おはし', 'chopsticks'), h('おいしそう', 'おいしそう', 'looks delicious'), h('いただきます', 'いただきます', 'said before eating')] },

  { id: 'office', scene: 'work', goals: ['work'], level: 'N3', take: 1,
    search: ['office interior Tokyo', 'Japanese company office desks', 'coworking space Tokyo', '事務所 オフィス'],
    hints: [h('会社', 'かいしゃ', 'company, office'), h('会議', 'かいぎ', 'meeting'), h('パソコン', 'パソコン', 'computer'), h('同僚', 'どうりょう', 'colleague'), h('資料', 'しりょう', 'documents, handouts')] },
  { id: 'cafe', scene: 'work', goals: ['work', 'friends'], level: 'N4', take: 2,
    files: ['File:長浜市 文泉堂 店内.jpg'],
    search: ['kissaten', 'cafe Tokyo', 'coffee shop Japan', 'cafe interior Japan customers', 'カフェ 店内'],
    hints: [h('カフェ', 'カフェ', 'café'), h('注文する', 'ちゅうもんする', 'to order'), h('店員', 'てんいん', 'staff, server'), h('席', 'せき', 'seat'), h('落ち着く', 'おちつく', 'to feel relaxed')] },

  { id: 'rain', scene: 'weather', season: 'summer', goals: ['friends', 'jlpt'], level: 'N4', take: 2,
    search: ['umbrellas rain street Tokyo', 'rainy day Japan street people umbrellas', '雨 傘 街'],
    hints: [h('雨', 'あめ', 'rain'), h('傘をさす', 'かさをさす', 'to hold up an umbrella'), h('濡れる', 'ぬれる', 'to get wet'), h('梅雨', 'つゆ', 'rainy season'), h('水たまり', 'みずたまり', 'puddle')] },
  { id: 'sunny-beach', scene: 'weather', season: 'summer', goals: ['friends', 'travel'], level: 'N4', take: 2,
    search: ['beach Japan summer people swimming', 'Shonan beach summer', '海水浴'],
    hints: [h('晴れ', 'はれ', 'sunny weather'), h('暑い', 'あつい', 'hot'), h('海', 'うみ', 'the sea'), h('泳ぐ', 'およぐ', 'to swim'), h('日差しが強い', 'ひざしがつよい', 'the sun is strong')] },
  { id: 'fuji', scene: 'weather', goals: ['travel', 'jlpt'], level: 'N3', take: 1,
    search: ['Mount Fuji clear sky view town', 'Mount Fuji Lake Kawaguchi'],
    hints: [h('富士山', 'ふじさん', 'Mt Fuji'), h('景色', 'けしき', 'view, scenery'), h('雲', 'くも', 'clouds'), h('はっきり見える', 'はっきりみえる', 'can be seen clearly'), h('天気がいい', 'てんきがいい', 'the weather is nice')] },
];

// BEGIN PICTURES (generated by tools/build-pictures.mjs 2026-12-25 — do not edit by hand)
export const PICTURES = [
 {
  "id": "konbini-inside-1",
  "file": "File:Convenience store interior.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Convenience_store_interior.jpg/960px-Convenience_store_interior.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Convenience_store_interior.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "Japanexperterna",
  "scene": "konbini",
  "goals": [
   "travel",
   "work",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "棚",
    "reading": "たな",
    "meaning": "shelf"
   },
   {
    "word": "お弁当",
    "reading": "おべんとう",
    "meaning": "boxed lunch"
   },
   {
    "word": "飲み物",
    "reading": "のみもの",
    "meaning": "drinks"
   },
   {
    "word": "並んでいる",
    "reading": "ならんでいる",
    "meaning": "to be lined up"
   },
   {
    "word": "店内",
    "reading": "てんない",
    "meaning": "inside the shop"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "konbini-inside-2",
  "file": "File:LawsonIN.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/LawsonIN.jpg/960px-LawsonIN.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:LawsonIN.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "Stevec240 at English Wikipedia",
  "scene": "konbini",
  "goals": [
   "travel",
   "work",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "棚",
    "reading": "たな",
    "meaning": "shelf"
   },
   {
    "word": "お弁当",
    "reading": "おべんとう",
    "meaning": "boxed lunch"
   },
   {
    "word": "飲み物",
    "reading": "のみもの",
    "meaning": "drinks"
   },
   {
    "word": "並んでいる",
    "reading": "ならんでいる",
    "meaning": "to be lined up"
   },
   {
    "word": "店内",
    "reading": "てんない",
    "meaning": "inside the shop"
   }
  ],
  "licenceUrl": "http://creativecommons.org/licenses/by-sa/3.0/"
 },
 {
  "id": "konbini-outside-1",
  "file": "File:7-Eleven convenience store at night in Osaka, Japan.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/7-Eleven_convenience_store_at_night_in_Osaka%2C_Japan.jpg/960px-7-Eleven_convenience_store_at_night_in_Osaka%2C_Japan.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:7-Eleven_convenience_store_at_night_in_Osaka,_Japan.jpg",
  "licence": "CC0",
  "author": "Wiki.cullin",
  "scene": "konbini",
  "goals": [
   "travel",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "コンビニ",
    "reading": "コンビニ",
    "meaning": "convenience store"
   },
   {
    "word": "入り口",
    "reading": "いりぐち",
    "meaning": "entrance"
   },
   {
    "word": "自転車",
    "reading": "じてんしゃ",
    "meaning": "bicycle"
   },
   {
    "word": "明るい",
    "reading": "あかるい",
    "meaning": "bright"
   },
   {
    "word": "角",
    "reading": "かど",
    "meaning": "street corner"
   }
  ],
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "station-platform-1",
  "file": "File:2007-08-06 a station of JR East with commuter trains in Tokyo Metropolitan Area.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/2007-08-06_a_station_of_JR_East_with_commuter_trains_in_Tokyo_Metropolitan_Area.jpg/960px-2007-08-06_a_station_of_JR_East_with_commuter_trains_in_Tokyo_Metropolitan_Area.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:2007-08-06_a_station_of_JR_East_with_commuter_trains_in_Tokyo_Metropolitan_Area.jpg",
  "licence": "CC BY 2.0",
  "author": "Tamaki Sono",
  "scene": "station",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "ホーム",
    "reading": "ホーム",
    "meaning": "platform"
   },
   {
    "word": "電車",
    "reading": "でんしゃ",
    "meaning": "train"
   },
   {
    "word": "待つ",
    "reading": "まつ",
    "meaning": "to wait"
   },
   {
    "word": "並ぶ",
    "reading": "ならぶ",
    "meaning": "to line up"
   },
   {
    "word": "乗客",
    "reading": "じょうきゃく",
    "meaning": "passengers"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "station-platform-2",
  "file": "File:Yamanote Passenger Shinjuku, 2019.11.27.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/27/Yamanote_Passenger_Shinjuku%2C_2019.11.27.jpg/960px-Yamanote_Passenger_Shinjuku%2C_2019.11.27.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Yamanote_Passenger_Shinjuku,_2019.11.27.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "Farrell010427",
  "scene": "station",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "ホーム",
    "reading": "ホーム",
    "meaning": "platform"
   },
   {
    "word": "電車",
    "reading": "でんしゃ",
    "meaning": "train"
   },
   {
    "word": "待つ",
    "reading": "まつ",
    "meaning": "to wait"
   },
   {
    "word": "並ぶ",
    "reading": "ならぶ",
    "meaning": "to line up"
   },
   {
    "word": "乗客",
    "reading": "じょうきゃく",
    "meaning": "passengers"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "station-gates-1",
  "file": "File:Demachiyanagi station ticket gates 20200602 01.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Demachiyanagi_station_ticket_gates_20200602_01.jpg/960px-Demachiyanagi_station_ticket_gates_20200602_01.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Demachiyanagi_station_ticket_gates_20200602_01.jpg",
  "licence": "CC0",
  "author": "Hahifuheho",
  "scene": "station",
  "goals": [
   "travel",
   "work"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "改札",
    "reading": "かいさつ",
    "meaning": "ticket gates"
   },
   {
    "word": "通る",
    "reading": "とおる",
    "meaning": "to go through"
   },
   {
    "word": "混んでいる",
    "reading": "こんでいる",
    "meaning": "crowded"
   },
   {
    "word": "通勤",
    "reading": "つうきん",
    "meaning": "commuting"
   },
   {
    "word": "駅員",
    "reading": "えきいん",
    "meaning": "station staff"
   }
  ],
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "station-gates-2",
  "file": "File:Tochomae station ticket gates - nov 25 2016.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/54/Tochomae_station_ticket_gates_-_nov_25_2016.jpg/960px-Tochomae_station_ticket_gates_-_nov_25_2016.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Tochomae_station_ticket_gates_-_nov_25_2016.jpg",
  "licence": "CC BY 3.0",
  "author": "nesnad",
  "scene": "station",
  "goals": [
   "travel",
   "work"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "改札",
    "reading": "かいさつ",
    "meaning": "ticket gates"
   },
   {
    "word": "通る",
    "reading": "とおる",
    "meaning": "to go through"
   },
   {
    "word": "混んでいる",
    "reading": "こんでいる",
    "meaning": "crowded"
   },
   {
    "word": "通勤",
    "reading": "つうきん",
    "meaning": "commuting"
   },
   {
    "word": "駅員",
    "reading": "えきいん",
    "meaning": "station staff"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/3.0"
 },
 {
  "id": "train-inside-1",
  "file": "File:JR Yamanote Line AD-TRAIN.JPG",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/ff/JR_Yamanote_Line_AD-TRAIN.JPG/960px-JR_Yamanote_Line_AD-TRAIN.JPG",
  "page": "https://commons.wikimedia.org/wiki/File:JR_Yamanote_Line_AD-TRAIN.JPG",
  "licence": "CC BY-SA 3.0",
  "author": "正和",
  "scene": "station",
  "goals": [
   "travel",
   "friends"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "車内",
    "reading": "しゃない",
    "meaning": "inside the train"
   },
   {
    "word": "つり革",
    "reading": "つりかわ",
    "meaning": "hand strap"
   },
   {
    "word": "座る",
    "reading": "すわる",
    "meaning": "to sit"
   },
   {
    "word": "立っている",
    "reading": "たっている",
    "meaning": "to be standing"
   },
   {
    "word": "スマホを見る",
    "reading": "スマホをみる",
    "meaning": "to look at one’s phone"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "train-inside-2",
  "file": "File:Yamanote Line E231-500 series E230-543 interior 20101031.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Yamanote_Line_E231-500_series_E230-543_interior_20101031.jpg/960px-Yamanote_Line_E231-500_series_E230-543_interior_20101031.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Yamanote_Line_E231-500_series_E230-543_interior_20101031.jpg",
  "licence": "CC BY 2.0",
  "author": "Dick Thomas Johnson from Tokyo, Japan",
  "scene": "station",
  "goals": [
   "travel",
   "friends"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "車内",
    "reading": "しゃない",
    "meaning": "inside the train"
   },
   {
    "word": "つり革",
    "reading": "つりかわ",
    "meaning": "hand strap"
   },
   {
    "word": "座る",
    "reading": "すわる",
    "meaning": "to sit"
   },
   {
    "word": "立っている",
    "reading": "たっている",
    "meaning": "to be standing"
   },
   {
    "word": "スマホを見る",
    "reading": "スマホをみる",
    "meaning": "to look at one’s phone"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "shinkansen-1",
  "file": "File:Passengers Boarding Shinkansen (53449517331).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Passengers_Boarding_Shinkansen_%2853449517331%29.jpg/960px-Passengers_Boarding_Shinkansen_%2853449517331%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Passengers_Boarding_Shinkansen_(53449517331).jpg",
  "licence": "CC BY-SA 2.0",
  "author": "Michael Coghlan from Adelaide, Australia",
  "scene": "station",
  "goals": [
   "travel"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "新幹線",
    "reading": "しんかんせん",
    "meaning": "bullet train"
   },
   {
    "word": "速い",
    "reading": "はやい",
    "meaning": "fast"
   },
   {
    "word": "到着する",
    "reading": "とうちゃくする",
    "meaning": "to arrive"
   },
   {
    "word": "乗る",
    "reading": "のる",
    "meaning": "to get on"
   },
   {
    "word": "荷物",
    "reading": "にもつ",
    "meaning": "luggage"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/2.0"
 },
 {
  "id": "ramen-1",
  "file": "File:Ramen shop by ngader in Tsukiji, Tokyo.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cf/Ramen_shop_by_ngader_in_Tsukiji%2C_Tokyo.jpg/960px-Ramen_shop_by_ngader_in_Tsukiji%2C_Tokyo.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Ramen_shop_by_ngader_in_Tsukiji,_Tokyo.jpg",
  "licence": "CC BY 2.0",
  "author": "ngader from Tsukiji fish market, Tokyo",
  "scene": "restaurant",
  "goals": [
   "travel",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "ラーメン屋",
    "reading": "ラーメンや",
    "meaning": "ramen shop"
   },
   {
    "word": "カウンター",
    "reading": "カウンター",
    "meaning": "counter"
   },
   {
    "word": "麺",
    "reading": "めん",
    "meaning": "noodles"
   },
   {
    "word": "すする",
    "reading": "すする",
    "meaning": "to slurp"
   },
   {
    "word": "湯気",
    "reading": "ゆげ",
    "meaning": "steam"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "ramen-2",
  "file": "File:Restaurante-Ramen-Tokio-Japon00239.JPG",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Restaurante-Ramen-Tokio-Japon00239.JPG/960px-Restaurante-Ramen-Tokio-Japon00239.JPG",
  "page": "https://commons.wikimedia.org/wiki/File:Restaurante-Ramen-Tokio-Japon00239.JPG",
  "licence": "CC BY-SA 3.0",
  "author": "Diego Delso",
  "scene": "restaurant",
  "goals": [
   "travel",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "ラーメン屋",
    "reading": "ラーメンや",
    "meaning": "ramen shop"
   },
   {
    "word": "カウンター",
    "reading": "カウンター",
    "meaning": "counter"
   },
   {
    "word": "麺",
    "reading": "めん",
    "meaning": "noodles"
   },
   {
    "word": "すする",
    "reading": "すする",
    "meaning": "to slurp"
   },
   {
    "word": "湯気",
    "reading": "ゆげ",
    "meaning": "steam"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "izakaya-1",
  "file": "File:Inside a bar in Japan - 2009.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/36/Inside_a_bar_in_Japan_-_2009.jpg/960px-Inside_a_bar_in_Japan_-_2009.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Inside_a_bar_in_Japan_-_2009.jpg",
  "licence": "CC BY-SA 2.0",
  "author": "shuets udono",
  "scene": "restaurant",
  "goals": [
   "friends",
   "work"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "居酒屋",
    "reading": "いざかや",
    "meaning": "izakaya (Japanese pub)"
   },
   {
    "word": "乾杯",
    "reading": "かんぱい",
    "meaning": "cheers / a toast"
   },
   {
    "word": "提灯",
    "reading": "ちょうちん",
    "meaning": "paper lantern"
   },
   {
    "word": "焼き鳥",
    "reading": "やきとり",
    "meaning": "grilled chicken skewers"
   },
   {
    "word": "盛り上がる",
    "reading": "もりあがる",
    "meaning": "to get lively"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/2.0"
 },
 {
  "id": "izakaya-2",
  "file": "File:Izakaya with red lanterns at night, Honmachi, Tsuruga, June 2017.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Izakaya_with_red_lanterns_at_night%2C_Honmachi%2C_Tsuruga%2C_June_2017.jpg/960px-Izakaya_with_red_lanterns_at_night%2C_Honmachi%2C_Tsuruga%2C_June_2017.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Izakaya_with_red_lanterns_at_night,_Honmachi,_Tsuruga,_June_2017.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "NevinThompson",
  "scene": "restaurant",
  "goals": [
   "friends",
   "work"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "居酒屋",
    "reading": "いざかや",
    "meaning": "izakaya (Japanese pub)"
   },
   {
    "word": "乾杯",
    "reading": "かんぱい",
    "meaning": "cheers / a toast"
   },
   {
    "word": "提灯",
    "reading": "ちょうちん",
    "meaning": "paper lantern"
   },
   {
    "word": "焼き鳥",
    "reading": "やきとり",
    "meaning": "grilled chicken skewers"
   },
   {
    "word": "盛り上がる",
    "reading": "もりあがる",
    "meaning": "to get lively"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "shrine-1",
  "file": "File:Torii path with lantern at Fushimi Inari Taisha Shrine, Kyoto, Japan.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Torii_path_with_lantern_at_Fushimi_Inari_Taisha_Shrine%2C_Kyoto%2C_Japan.jpg/960px-Torii_path_with_lantern_at_Fushimi_Inari_Taisha_Shrine%2C_Kyoto%2C_Japan.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Torii_path_with_lantern_at_Fushimi_Inari_Taisha_Shrine,_Kyoto,_Japan.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "Basile Morin",
  "scene": "shrine",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "神社",
    "reading": "じんじゃ",
    "meaning": "Shinto shrine"
   },
   {
    "word": "鳥居",
    "reading": "とりい",
    "meaning": "torii gate"
   },
   {
    "word": "お参りする",
    "reading": "おまいりする",
    "meaning": "to visit and pray"
   },
   {
    "word": "参道",
    "reading": "さんどう",
    "meaning": "path leading to the shrine"
   },
   {
    "word": "観光客",
    "reading": "かんこうきゃく",
    "meaning": "tourists"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "shrine-2",
  "file": "File:Torii and Itsukushima Shrine.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/Torii_and_Itsukushima_Shrine.jpg/960px-Torii_and_Itsukushima_Shrine.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Torii_and_Itsukushima_Shrine.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "Bernard Gagnon",
  "scene": "shrine",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "神社",
    "reading": "じんじゃ",
    "meaning": "Shinto shrine"
   },
   {
    "word": "鳥居",
    "reading": "とりい",
    "meaning": "torii gate"
   },
   {
    "word": "お参りする",
    "reading": "おまいりする",
    "meaning": "to visit and pray"
   },
   {
    "word": "干潮",
    "reading": "かんちょう",
    "meaning": "low tide"
   },
   {
    "word": "観光客",
    "reading": "かんこうきゃく",
    "meaning": "tourists"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "temple-1",
  "file": "File:Senso-ji tourist hell.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Senso-ji_tourist_hell.jpg/960px-Senso-ji_tourist_hell.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Senso-ji_tourist_hell.jpg",
  "licence": "CC BY 2.0",
  "author": "sergejf",
  "scene": "shrine",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "お寺",
    "reading": "おてら",
    "meaning": "Buddhist temple"
   },
   {
    "word": "本堂",
    "reading": "ほんどう",
    "meaning": "main hall"
   },
   {
    "word": "お線香",
    "reading": "おせんこう",
    "meaning": "incense sticks"
   },
   {
    "word": "提灯",
    "reading": "ちょうちん",
    "meaning": "paper lantern"
   },
   {
    "word": "にぎやか",
    "reading": "にぎやか",
    "meaning": "lively, bustling"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "temple-2",
  "file": "File:Todaiji c012.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Todaiji_c012.jpg/960px-Todaiji_c012.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Todaiji_c012.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "Michael Gunther",
  "scene": "shrine",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "お寺",
    "reading": "おてら",
    "meaning": "Buddhist temple"
   },
   {
    "word": "本堂",
    "reading": "ほんどう",
    "meaning": "main hall"
   },
   {
    "word": "お線香",
    "reading": "おせんこう",
    "meaning": "incense sticks"
   },
   {
    "word": "大仏殿",
    "reading": "だいぶつでん",
    "meaning": "Great Buddha Hall"
   },
   {
    "word": "にぎやか",
    "reading": "にぎやか",
    "meaning": "lively, bustling"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "crossing-1",
  "file": "File:Shibuya 2026-0807.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Shibuya_2026-0807.jpg/960px-Shibuya_2026-0807.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Shibuya_2026-0807.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "Kenkinau",
  "scene": "street",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "交差点",
    "reading": "こうさてん",
    "meaning": "intersection"
   },
   {
    "word": "横断歩道",
    "reading": "おうだんほどう",
    "meaning": "pedestrian crossing"
   },
   {
    "word": "信号",
    "reading": "しんごう",
    "meaning": "traffic light"
   },
   {
    "word": "渡る",
    "reading": "わたる",
    "meaning": "to cross"
   },
   {
    "word": "人混み",
    "reading": "ひとごみ",
    "meaning": "crowd"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "crossing-2",
  "file": "File:Shibuya Crossing, Tokyo (13001951595).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Shibuya_Crossing%2C_Tokyo_%2813001951595%29.jpg/960px-Shibuya_Crossing%2C_Tokyo_%2813001951595%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Shibuya_Crossing,_Tokyo_(13001951595).jpg",
  "licence": "CC BY-SA 2.0",
  "author": "William J Sisti from Morristown, NJ, USA",
  "scene": "street",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "交差点",
    "reading": "こうさてん",
    "meaning": "intersection"
   },
   {
    "word": "横断歩道",
    "reading": "おうだんほどう",
    "meaning": "pedestrian crossing"
   },
   {
    "word": "信号",
    "reading": "しんごう",
    "meaning": "traffic light"
   },
   {
    "word": "渡る",
    "reading": "わたる",
    "meaning": "to cross"
   },
   {
    "word": "人混み",
    "reading": "ひとごみ",
    "meaning": "crowd"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/2.0"
 },
 {
  "id": "shotengai-1",
  "file": "File:Nighttime on the shotengai (238464174).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Nighttime_on_the_shotengai_%28238464174%29.jpg/960px-Nighttime_on_the_shotengai_%28238464174%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Nighttime_on_the_shotengai_(238464174).jpg",
  "licence": "CC BY 2.0",
  "author": "Ryan McBride",
  "scene": "street",
  "goals": [
   "travel",
   "friends"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "商店街",
    "reading": "しょうてんがい",
    "meaning": "shopping street"
   },
   {
    "word": "お店",
    "reading": "おみせ",
    "meaning": "shop"
   },
   {
    "word": "歩いている",
    "reading": "あるいている",
    "meaning": "to be walking"
   },
   {
    "word": "買い物",
    "reading": "かいもの",
    "meaning": "shopping"
   },
   {
    "word": "アーケード",
    "reading": "アーケード",
    "meaning": "covered arcade"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "hotel-front-1",
  "file": "File:Hotel Konigs-Krone Kobe 1F front desk and lobby 20211115-001.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Hotel_Konigs-Krone_Kobe_1F_front_desk_and_lobby_20211115-001.jpg/960px-Hotel_Konigs-Krone_Kobe_1F_front_desk_and_lobby_20211115-001.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Hotel_Konigs-Krone_Kobe_1F_front_desk_and_lobby_20211115-001.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "J o",
  "scene": "hotel",
  "goals": [
   "travel",
   "work"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "フロント",
    "reading": "フロント",
    "meaning": "front desk"
   },
   {
    "word": "チェックイン",
    "reading": "チェックイン",
    "meaning": "check-in"
   },
   {
    "word": "ロビー",
    "reading": "ロビー",
    "meaning": "lobby"
   },
   {
    "word": "スーツケース",
    "reading": "スーツケース",
    "meaning": "suitcase"
   },
   {
    "word": "受付",
    "reading": "うけつけ",
    "meaning": "reception"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "hotel-front-2",
  "file": "File:Hotel Monterey Kyoto 1F concierge desk 20130201-001.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/Hotel_Monterey_Kyoto_1F_concierge_desk_20130201-001.jpg/960px-Hotel_Monterey_Kyoto_1F_concierge_desk_20130201-001.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Hotel_Monterey_Kyoto_1F_concierge_desk_20130201-001.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "J o",
  "scene": "hotel",
  "goals": [
   "travel",
   "work"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "フロント",
    "reading": "フロント",
    "meaning": "front desk"
   },
   {
    "word": "チェックイン",
    "reading": "チェックイン",
    "meaning": "check-in"
   },
   {
    "word": "ロビー",
    "reading": "ロビー",
    "meaning": "lobby"
   },
   {
    "word": "スーツケース",
    "reading": "スーツケース",
    "meaning": "suitcase"
   },
   {
    "word": "受付",
    "reading": "うけつけ",
    "meaning": "reception"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "ryokan-room-1",
  "file": "File:Ryokan Matsumae in Nara.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Ryokan_Matsumae_in_Nara.jpg/960px-Ryokan_Matsumae_in_Nara.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Ryokan_Matsumae_in_Nara.jpg",
  "licence": "CC0",
  "author": "Mx. Granger",
  "scene": "hotel",
  "goals": [
   "travel"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "旅館",
    "reading": "りょかん",
    "meaning": "Japanese inn"
   },
   {
    "word": "畳",
    "reading": "たたみ",
    "meaning": "tatami mat"
   },
   {
    "word": "布団",
    "reading": "ふとん",
    "meaning": "futon"
   },
   {
    "word": "お茶",
    "reading": "おちゃ",
    "meaning": "tea"
   },
   {
    "word": "広い",
    "reading": "ひろい",
    "meaning": "spacious"
   }
  ],
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "supermarket-1",
  "file": "File:Interior of Supermarket in Japan 03.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Interior_of_Supermarket_in_Japan_03.jpg/960px-Interior_of_Supermarket_in_Japan_03.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Interior_of_Supermarket_in_Japan_03.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "Corpse Reviver",
  "scene": "supermarket",
  "goals": [
   "friends",
   "travel",
   "work"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "スーパー",
    "reading": "スーパー",
    "meaning": "supermarket"
   },
   {
    "word": "野菜",
    "reading": "やさい",
    "meaning": "vegetables"
   },
   {
    "word": "かご",
    "reading": "かご",
    "meaning": "shopping basket"
   },
   {
    "word": "レジ",
    "reading": "レジ",
    "meaning": "checkout"
   },
   {
    "word": "値段",
    "reading": "ねだん",
    "meaning": "price"
   }
  ],
  "licenceUrl": "http://creativecommons.org/licenses/by-sa/3.0/"
 },
 {
  "id": "supermarket-2",
  "file": "File:Supermarket (6187061040).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/Supermarket_%286187061040%29.jpg/960px-Supermarket_%286187061040%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Supermarket_(6187061040).jpg",
  "licence": "CC BY 2.0",
  "author": "Yuya Tamai",
  "scene": "supermarket",
  "goals": [
   "friends",
   "travel",
   "work"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "スーパー",
    "reading": "スーパー",
    "meaning": "supermarket"
   },
   {
    "word": "野菜",
    "reading": "やさい",
    "meaning": "vegetables"
   },
   {
    "word": "かご",
    "reading": "かご",
    "meaning": "shopping basket"
   },
   {
    "word": "レジ",
    "reading": "レジ",
    "meaning": "checkout"
   },
   {
    "word": "値段",
    "reading": "ねだん",
    "meaning": "price"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "classroom-1",
  "file": "File:Hitane Elementary School classroom 1.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Hitane_Elementary_School_classroom_1.jpg/960px-Hitane_Elementary_School_classroom_1.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Hitane_Elementary_School_classroom_1.jpg",
  "licence": "CC BY 3.0",
  "author": "Douglas P Perkins",
  "scene": "school",
  "goals": [
   "jlpt",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "教室",
    "reading": "きょうしつ",
    "meaning": "classroom"
   },
   {
    "word": "黒板",
    "reading": "こくばん",
    "meaning": "blackboard"
   },
   {
    "word": "机",
    "reading": "つくえ",
    "meaning": "desk"
   },
   {
    "word": "授業",
    "reading": "じゅぎょう",
    "meaning": "class, lesson"
   },
   {
    "word": "先生",
    "reading": "せんせい",
    "meaning": "teacher"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/3.0"
 },
 {
  "id": "classroom-2",
  "file": "File:Japanese high school classroom.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Japanese_high_school_classroom.jpg/960px-Japanese_high_school_classroom.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Japanese_high_school_classroom.jpg",
  "licence": "CC BY-SA 2.0",
  "author": "frwl",
  "scene": "school",
  "goals": [
   "jlpt",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "教室",
    "reading": "きょうしつ",
    "meaning": "classroom"
   },
   {
    "word": "黒板",
    "reading": "こくばん",
    "meaning": "blackboard"
   },
   {
    "word": "机",
    "reading": "つくえ",
    "meaning": "desk"
   },
   {
    "word": "授業",
    "reading": "じゅぎょう",
    "meaning": "class, lesson"
   },
   {
    "word": "先生",
    "reading": "せんせい",
    "meaning": "teacher"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/2.0"
 },
 {
  "id": "school-outside-1",
  "file": "File:The schoolyard of Inashiki City Shintone elementary school.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/The_schoolyard_of_Inashiki_City_Shintone_elementary_school.jpg/960px-The_schoolyard_of_Inashiki_City_Shintone_elementary_school.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:The_schoolyard_of_Inashiki_City_Shintone_elementary_school.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "小石川人晃",
  "scene": "school",
  "goals": [
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "校舎",
    "reading": "こうしゃ",
    "meaning": "school building"
   },
   {
    "word": "校庭",
    "reading": "こうてい",
    "meaning": "schoolyard"
   },
   {
    "word": "部活",
    "reading": "ぶかつ",
    "meaning": "school club activities"
   },
   {
    "word": "入学式",
    "reading": "にゅうがくしき",
    "meaning": "entrance ceremony"
   },
   {
    "word": "制服",
    "reading": "せいふく",
    "meaning": "school uniform"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "hanami-1",
  "file": "File:Hanami in Yoyogi Park (2019).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Hanami_in_Yoyogi_Park_%282019%29.jpg/960px-Hanami_in_Yoyogi_Park_%282019%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Hanami_in_Yoyogi_Park_(2019).jpg",
  "licence": "CC BY-SA 4.0",
  "author": "NMaia",
  "scene": "park",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "桜",
    "reading": "さくら",
    "meaning": "cherry blossoms"
   },
   {
    "word": "花見",
    "reading": "はなみ",
    "meaning": "cherry-blossom viewing"
   },
   {
    "word": "満開",
    "reading": "まんかい",
    "meaning": "in full bloom"
   },
   {
    "word": "レジャーシート",
    "reading": "レジャーシート",
    "meaning": "picnic mat"
   },
   {
    "word": "散る",
    "reading": "ちる",
    "meaning": "(petals) to fall"
   }
  ],
  "season": "spring",
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "hanami-2",
  "file": "File:Cherry Blossom Picnic.JPG",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Cherry_Blossom_Picnic.JPG/960px-Cherry_Blossom_Picnic.JPG",
  "page": "https://commons.wikimedia.org/wiki/File:Cherry_Blossom_Picnic.JPG",
  "licence": "Public domain",
  "author": "Original uploader was Vickerman625 at en.wikipedia",
  "scene": "park",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "桜",
    "reading": "さくら",
    "meaning": "cherry blossoms"
   },
   {
    "word": "花見",
    "reading": "はなみ",
    "meaning": "cherry-blossom viewing"
   },
   {
    "word": "満開",
    "reading": "まんかい",
    "meaning": "in full bloom"
   },
   {
    "word": "レジャーシート",
    "reading": "レジャーシート",
    "meaning": "picnic mat"
   },
   {
    "word": "散る",
    "reading": "ちる",
    "meaning": "(petals) to fall"
   }
  ],
  "season": "spring"
 },
 {
  "id": "autumn-leaves-1",
  "file": "File:Bishamondo and Daigo-ji, Kyoto - Bishamondo7329.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/be/Bishamondo_and_Daigo-ji%2C_Kyoto_-_Bishamondo7329.jpg/960px-Bishamondo_and_Daigo-ji%2C_Kyoto_-_Bishamondo7329.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Bishamondo_and_Daigo-ji,_Kyoto_-_Bishamondo7329.jpg",
  "licence": "CC0",
  "author": "lumoplank",
  "scene": "park",
  "goals": [
   "friends",
   "travel",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "紅葉",
    "reading": "こうよう",
    "meaning": "autumn leaves"
   },
   {
    "word": "もみじ",
    "reading": "もみじ",
    "meaning": "maple (leaves)"
   },
   {
    "word": "落ち葉",
    "reading": "おちば",
    "meaning": "fallen leaves"
   },
   {
    "word": "散歩する",
    "reading": "さんぽする",
    "meaning": "to take a walk"
   },
   {
    "word": "きれい",
    "reading": "きれい",
    "meaning": "beautiful"
   }
  ],
  "season": "autumn",
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "autumn-leaves-2",
  "file": "File:Eikando, Kyoto - Eikando7372.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/17/Eikando%2C_Kyoto_-_Eikando7372.jpg/960px-Eikando%2C_Kyoto_-_Eikando7372.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Eikando,_Kyoto_-_Eikando7372.jpg",
  "licence": "CC0",
  "author": "lumoplank",
  "scene": "park",
  "goals": [
   "friends",
   "travel",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "紅葉",
    "reading": "こうよう",
    "meaning": "autumn leaves"
   },
   {
    "word": "もみじ",
    "reading": "もみじ",
    "meaning": "maple (leaves)"
   },
   {
    "word": "落ち葉",
    "reading": "おちば",
    "meaning": "fallen leaves"
   },
   {
    "word": "散歩する",
    "reading": "さんぽする",
    "meaning": "to take a walk"
   },
   {
    "word": "きれい",
    "reading": "きれい",
    "meaning": "beautiful"
   }
  ],
  "season": "autumn",
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "snow-1",
  "file": "File:Kenroku-en-winter-lantern.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Kenroku-en-winter-lantern.jpg/960px-Kenroku-en-winter-lantern.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Kenroku-en-winter-lantern.jpg",
  "licence": "CC BY 2.0",
  "author": "tab2_dawa",
  "scene": "park",
  "goals": [
   "friends",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "雪",
    "reading": "ゆき",
    "meaning": "snow"
   },
   {
    "word": "積もる",
    "reading": "つもる",
    "meaning": "to pile up"
   },
   {
    "word": "寒い",
    "reading": "さむい",
    "meaning": "cold"
   },
   {
    "word": "真っ白",
    "reading": "まっしろ",
    "meaning": "pure white"
   },
   {
    "word": "灯籠",
    "reading": "とうろう",
    "meaning": "stone lantern"
   }
  ],
  "season": "winter",
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "snow-2",
  "file": "File:Niigata Prefecture in winter, Japan; February 2018 (17).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Niigata_Prefecture_in_winter%2C_Japan%3B_February_2018_%2817%29.jpg/960px-Niigata_Prefecture_in_winter%2C_Japan%3B_February_2018_%2817%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Niigata_Prefecture_in_winter,_Japan;_February_2018_(17).jpg",
  "licence": "CC BY 2.0",
  "author": "雷太",
  "scene": "park",
  "goals": [
   "friends",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "雪",
    "reading": "ゆき",
    "meaning": "snow"
   },
   {
    "word": "積もる",
    "reading": "つもる",
    "meaning": "to pile up"
   },
   {
    "word": "寒い",
    "reading": "さむい",
    "meaning": "cold"
   },
   {
    "word": "真っ白",
    "reading": "まっしろ",
    "meaning": "pure white"
   },
   {
    "word": "道",
    "reading": "みち",
    "meaning": "road"
   }
  ],
  "season": "winter",
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "hatsumode-1",
  "file": "File:Gohonden Hall of Dazaifu Temman Shrine 20150101-3.JPG",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Gohonden_Hall_of_Dazaifu_Temman_Shrine_20150101-3.JPG/960px-Gohonden_Hall_of_Dazaifu_Temman_Shrine_20150101-3.JPG",
  "page": "https://commons.wikimedia.org/wiki/File:Gohonden_Hall_of_Dazaifu_Temman_Shrine_20150101-3.JPG",
  "licence": "CC BY-SA 4.0",
  "author": "そらみみ",
  "scene": "newyear",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "初詣",
    "reading": "はつもうで",
    "meaning": "first shrine visit of the year"
   },
   {
    "word": "行列",
    "reading": "ぎょうれつ",
    "meaning": "long line"
   },
   {
    "word": "お賽銭",
    "reading": "おさいせん",
    "meaning": "coin offering"
   },
   {
    "word": "おみくじ",
    "reading": "おみくじ",
    "meaning": "fortune slip"
   },
   {
    "word": "お願いする",
    "reading": "おねがいする",
    "meaning": "to make a wish"
   }
  ],
  "season": "newyear",
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "hatsumode-2",
  "file": "File:Haiden and Honden of Kasuga Shrine in Kasuga, Fukuoka.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Haiden_and_Honden_of_Kasuga_Shrine_in_Kasuga%2C_Fukuoka.jpg/960px-Haiden_and_Honden_of_Kasuga_Shrine_in_Kasuga%2C_Fukuoka.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Haiden_and_Honden_of_Kasuga_Shrine_in_Kasuga,_Fukuoka.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "そらみみ",
  "scene": "newyear",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "初詣",
    "reading": "はつもうで",
    "meaning": "first shrine visit of the year"
   },
   {
    "word": "行列",
    "reading": "ぎょうれつ",
    "meaning": "long line"
   },
   {
    "word": "お賽銭",
    "reading": "おさいせん",
    "meaning": "coin offering"
   },
   {
    "word": "おみくじ",
    "reading": "おみくじ",
    "meaning": "fortune slip"
   },
   {
    "word": "お願いする",
    "reading": "おねがいする",
    "meaning": "to make a wish"
   }
  ],
  "season": "newyear",
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "kadomatsu-1",
  "file": "File:Double Kadomatsu in Tokyo 2024 Jan 6 various 23 00 01 093000.jpeg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9b/Double_Kadomatsu_in_Tokyo_2024_Jan_6_various_23_00_01_093000.jpeg/960px-Double_Kadomatsu_in_Tokyo_2024_Jan_6_various_23_00_01_093000.jpeg",
  "page": "https://commons.wikimedia.org/wiki/File:Double_Kadomatsu_in_Tokyo_2024_Jan_6_various_23_00_01_093000.jpeg",
  "licence": "CC BY 4.0",
  "author": "Nesnad",
  "scene": "newyear",
  "goals": [
   "friends",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "門松",
    "reading": "かどまつ",
    "meaning": "New Year pine decoration"
   },
   {
    "word": "竹",
    "reading": "たけ",
    "meaning": "bamboo"
   },
   {
    "word": "松",
    "reading": "まつ",
    "meaning": "pine"
   },
   {
    "word": "飾る",
    "reading": "かざる",
    "meaning": "to decorate"
   },
   {
    "word": "お正月",
    "reading": "おしょうがつ",
    "meaning": "New Year"
   }
  ],
  "season": "newyear",
  "licenceUrl": "https://creativecommons.org/licenses/by/4.0"
 },
 {
  "id": "osechi-1",
  "file": "File:Osechi 002.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Osechi_002.jpg/960px-Osechi_002.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Osechi_002.jpg",
  "licence": "CC0",
  "author": "Ocdp",
  "scene": "newyear",
  "goals": [
   "friends",
   "jlpt"
  ],
  "level": "N2",
  "hints": [
   {
    "word": "おせち",
    "reading": "おせち",
    "meaning": "New Year dishes"
   },
   {
    "word": "重箱",
    "reading": "じゅうばこ",
    "meaning": "stacked lacquer boxes"
   },
   {
    "word": "黒豆",
    "reading": "くろまめ",
    "meaning": "sweet black beans"
   },
   {
    "word": "えび",
    "reading": "えび",
    "meaning": "shrimp"
   },
   {
    "word": "縁起がいい",
    "reading": "えんぎがいい",
    "meaning": "lucky, auspicious"
   }
  ],
  "season": "newyear",
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "matsuri-1",
  "file": "File:Crafts and food2.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Crafts_and_food2.jpg/960px-Crafts_and_food2.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Crafts_and_food2.jpg",
  "licence": "CC BY 2.0",
  "author": "Original uploader was Mind meal at en.wikipedia",
  "scene": "festival",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "お祭り",
    "reading": "おまつり",
    "meaning": "festival"
   },
   {
    "word": "屋台",
    "reading": "やたい",
    "meaning": "food stall"
   },
   {
    "word": "浴衣",
    "reading": "ゆかた",
    "meaning": "summer kimono"
   },
   {
    "word": "にぎわう",
    "reading": "にぎわう",
    "meaning": "to be bustling"
   },
   {
    "word": "提灯",
    "reading": "ちょうちん",
    "meaning": "paper lantern"
   }
  ],
  "season": "summer",
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "matsuri-2",
  "file": "File:Kyotango,mineyama Kotohira-jinja 夏祭り.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Kyotango%2Cmineyama_Kotohira-jinja_%E5%A4%8F%E7%A5%AD%E3%82%8A.jpg/960px-Kyotango%2Cmineyama_Kotohira-jinja_%E5%A4%8F%E7%A5%AD%E3%82%8A.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Kyotango,mineyama_Kotohira-jinja_%E5%A4%8F%E7%A5%AD%E3%82%8A.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "漱石の猫",
  "scene": "festival",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "お祭り",
    "reading": "おまつり",
    "meaning": "festival"
   },
   {
    "word": "屋台",
    "reading": "やたい",
    "meaning": "food stall"
   },
   {
    "word": "浴衣",
    "reading": "ゆかた",
    "meaning": "summer kimono"
   },
   {
    "word": "にぎわう",
    "reading": "にぎわう",
    "meaning": "to be bustling"
   },
   {
    "word": "提灯",
    "reading": "ちょうちん",
    "meaning": "paper lantern"
   }
  ],
  "season": "summer",
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "mikoshi-1",
  "file": "File:2025-10-19 sasayama-kasugajinja(篠山春日神社本殿)DSCF2895☆彡.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/2025-10-19_sasayama-kasugajinja%28%E7%AF%A0%E5%B1%B1%E6%98%A5%E6%97%A5%E7%A5%9E%E7%A4%BE%E6%9C%AC%E6%AE%BF%29DSCF2895%E2%98%86%E5%BD%A1.jpg/960px-2025-10-19_sasayama-kasugajinja%28%E7%AF%A0%E5%B1%B1%E6%98%A5%E6%97%A5%E7%A5%9E%E7%A4%BE%E6%9C%AC%E6%AE%BF%29DSCF2895%E2%98%86%E5%BD%A1.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:2025-10-19_sasayama-kasugajinja(%E7%AF%A0%E5%B1%B1%E6%98%A5%E6%97%A5%E7%A5%9E%E7%A4%BE%E6%9C%AC%E6%AE%BF)DSCF2895%E2%98%86%E5%BD%A1.jpg",
  "licence": "CC BY-SA 4.0",
  "author": "Matsuoka.A",
  "scene": "festival",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N2",
  "hints": [
   {
    "word": "神輿",
    "reading": "みこし",
    "meaning": "portable shrine"
   },
   {
    "word": "担ぐ",
    "reading": "かつぐ",
    "meaning": "to carry on the shoulders"
   },
   {
    "word": "掛け声",
    "reading": "かけごえ",
    "meaning": "chant, shout"
   },
   {
    "word": "法被",
    "reading": "はっぴ",
    "meaning": "happi coat"
   },
   {
    "word": "迫力がある",
    "reading": "はくりょくがある",
    "meaning": "powerful, intense"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "fireworks-1",
  "file": "File:Sumidagawa Fireworks Festival2012.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Sumidagawa_Fireworks_Festival2012.jpg/960px-Sumidagawa_Fireworks_Festival2012.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Sumidagawa_Fireworks_Festival2012.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "桜庭シェリー",
  "scene": "festival",
  "goals": [
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "花火",
    "reading": "はなび",
    "meaning": "fireworks"
   },
   {
    "word": "花火大会",
    "reading": "はなびたいかい",
    "meaning": "fireworks festival"
   },
   {
    "word": "夜空",
    "reading": "よぞら",
    "meaning": "night sky"
   },
   {
    "word": "打ち上げる",
    "reading": "うちあげる",
    "meaning": "to launch"
   },
   {
    "word": "夏",
    "reading": "なつ",
    "meaning": "summer"
   }
  ],
  "season": "summer",
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "kitchen-1",
  "file": "File:Japanese dining room.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ad/Japanese_dining_room.jpg/960px-Japanese_dining_room.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Japanese_dining_room.jpg",
  "licence": "CC BY 2.0",
  "author": "Yasuhiko Ito from Sendai, Japan",
  "scene": "home",
  "goals": [
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "台所",
    "reading": "だいどころ",
    "meaning": "kitchen"
   },
   {
    "word": "料理する",
    "reading": "りょうりする",
    "meaning": "to cook"
   },
   {
    "word": "鍋",
    "reading": "なべ",
    "meaning": "pot"
   },
   {
    "word": "冷蔵庫",
    "reading": "れいぞうこ",
    "meaning": "fridge"
   },
   {
    "word": "流し",
    "reading": "ながし",
    "meaning": "sink"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "kitchen-2",
  "file": "File:Tokyo kitchen.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Tokyo_kitchen.jpg/960px-Tokyo_kitchen.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Tokyo_kitchen.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "Douglas P. Perkins",
  "scene": "home",
  "goals": [
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "台所",
    "reading": "だいどころ",
    "meaning": "kitchen"
   },
   {
    "word": "料理する",
    "reading": "りょうりする",
    "meaning": "to cook"
   },
   {
    "word": "鍋",
    "reading": "なべ",
    "meaning": "pot"
   },
   {
    "word": "冷蔵庫",
    "reading": "れいぞうこ",
    "meaning": "fridge"
   },
   {
    "word": "流し",
    "reading": "ながし",
    "meaning": "sink"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "washitsu-1",
  "file": "File:Kotatsu (52871643948).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Kotatsu_%2852871643948%29.jpg/960px-Kotatsu_%2852871643948%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Kotatsu_(52871643948).jpg",
  "licence": "CC BY 2.0",
  "author": "keiichiro shikano from Tokyo, Japan",
  "scene": "home",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "和室",
    "reading": "わしつ",
    "meaning": "Japanese-style room"
   },
   {
    "word": "畳",
    "reading": "たたみ",
    "meaning": "tatami mat"
   },
   {
    "word": "こたつ",
    "reading": "こたつ",
    "meaning": "heated table"
   },
   {
    "word": "座布団",
    "reading": "ざぶとん",
    "meaning": "floor cushion"
   },
   {
    "word": "ふすま",
    "reading": "ふすま",
    "meaning": "sliding paper door"
   }
  ],
  "season": "winter",
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "washitsu-2",
  "file": "File:Takagike Kashihara JPN 001.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c3/Takagike_Kashihara_JPN_001.jpg/960px-Takagike_Kashihara_JPN_001.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Takagike_Kashihara_JPN_001.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "ignis",
  "scene": "home",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "和室",
    "reading": "わしつ",
    "meaning": "Japanese-style room"
   },
   {
    "word": "畳",
    "reading": "たたみ",
    "meaning": "tatami mat"
   },
   {
    "word": "床の間",
    "reading": "とこのま",
    "meaning": "alcove (tokonoma)"
   },
   {
    "word": "座布団",
    "reading": "ざぶとん",
    "meaning": "floor cushion"
   },
   {
    "word": "ふすま",
    "reading": "ふすま",
    "meaning": "sliding paper door"
   }
  ],
  "season": "winter",
  "licenceUrl": "http://creativecommons.org/licenses/by-sa/3.0/"
 },
 {
  "id": "dinner-table-1",
  "file": "File:Breakfast at Tamahan Ryokan, Kyoto.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Breakfast_at_Tamahan_Ryokan%2C_Kyoto.jpg/960px-Breakfast_at_Tamahan_Ryokan%2C_Kyoto.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Breakfast_at_Tamahan_Ryokan,_Kyoto.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "MichaelMaggs",
  "scene": "home",
  "goals": [
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "ご飯",
    "reading": "ごはん",
    "meaning": "rice / a meal"
   },
   {
    "word": "みそ汁",
    "reading": "みそしる",
    "meaning": "miso soup"
   },
   {
    "word": "お箸",
    "reading": "おはし",
    "meaning": "chopsticks"
   },
   {
    "word": "おいしそう",
    "reading": "おいしそう",
    "meaning": "looks delicious"
   },
   {
    "word": "いただきます",
    "reading": "いただきます",
    "meaning": "said before eating"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "office-1",
  "file": "File:Interior of SCO Japan office May 2006.JPG",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/de/Interior_of_SCO_Japan_office_May_2006.JPG/960px-Interior_of_SCO_Japan_office_May_2006.JPG",
  "page": "https://commons.wikimedia.org/wiki/File:Interior_of_SCO_Japan_office_May_2006.JPG",
  "licence": "CC BY-SA 4.0",
  "author": "Jonathan Schilling",
  "scene": "work",
  "goals": [
   "work"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "会社",
    "reading": "かいしゃ",
    "meaning": "company, office"
   },
   {
    "word": "コピー機",
    "reading": "コピーき",
    "meaning": "copier"
   },
   {
    "word": "パソコン",
    "reading": "パソコン",
    "meaning": "computer"
   },
   {
    "word": "同僚",
    "reading": "どうりょう",
    "meaning": "colleague"
   },
   {
    "word": "資料",
    "reading": "しりょう",
    "meaning": "documents, handouts"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/4.0"
 },
 {
  "id": "cafe-1",
  "file": "File:長浜市 文泉堂 店内.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/%E9%95%B7%E6%B5%9C%E5%B8%82_%E6%96%87%E6%B3%89%E5%A0%82_%E5%BA%97%E5%86%85.jpg/960px-%E9%95%B7%E6%B5%9C%E5%B8%82_%E6%96%87%E6%B3%89%E5%A0%82_%E5%BA%97%E5%86%85.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:%E9%95%B7%E6%B5%9C%E5%B8%82_%E6%96%87%E6%B3%89%E5%A0%82_%E5%BA%97%E5%86%85.jpg",
  "licence": "CC0",
  "author": "海獺",
  "scene": "work",
  "goals": [
   "work",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "カフェ",
    "reading": "カフェ",
    "meaning": "café"
   },
   {
    "word": "注文する",
    "reading": "ちゅうもんする",
    "meaning": "to order"
   },
   {
    "word": "店員",
    "reading": "てんいん",
    "meaning": "staff, server"
   },
   {
    "word": "席",
    "reading": "せき",
    "meaning": "seat"
   },
   {
    "word": "落ち着く",
    "reading": "おちつく",
    "meaning": "to feel relaxed"
   }
  ],
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "cafe-2",
  "file": "File:Deli Cafe at Osaka Station Bridge Exit Entrance.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Deli_Cafe_at_Osaka_Station_Bridge_Exit_Entrance.jpg/960px-Deli_Cafe_at_Osaka_Station_Bridge_Exit_Entrance.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Deli_Cafe_at_Osaka_Station_Bridge_Exit_Entrance.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "Mr.ちゅらさん",
  "scene": "work",
  "goals": [
   "work",
   "friends"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "カフェ",
    "reading": "カフェ",
    "meaning": "café"
   },
   {
    "word": "注文する",
    "reading": "ちゅうもんする",
    "meaning": "to order"
   },
   {
    "word": "店員",
    "reading": "てんいん",
    "meaning": "staff, server"
   },
   {
    "word": "席",
    "reading": "せき",
    "meaning": "seat"
   },
   {
    "word": "落ち着く",
    "reading": "おちつく",
    "meaning": "to feel relaxed"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "rain-1",
  "file": "File:Tokyo (16228526461).jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8e/Tokyo_%2816228526461%29.jpg/960px-Tokyo_%2816228526461%29.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Tokyo_(16228526461).jpg",
  "licence": "CC BY 2.0",
  "author": "Moyan Brenn from Italy",
  "scene": "weather",
  "goals": [
   "friends",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "雨",
    "reading": "あめ",
    "meaning": "rain"
   },
   {
    "word": "傘をさす",
    "reading": "かさをさす",
    "meaning": "to hold up an umbrella"
   },
   {
    "word": "濡れる",
    "reading": "ぬれる",
    "meaning": "to get wet"
   },
   {
    "word": "梅雨",
    "reading": "つゆ",
    "meaning": "rainy season"
   },
   {
    "word": "水たまり",
    "reading": "みずたまり",
    "meaning": "puddle"
   }
  ],
  "season": "summer",
  "licenceUrl": "https://creativecommons.org/licenses/by/2.0"
 },
 {
  "id": "rain-2",
  "file": "File:Umbrella and a bike 2022 July 14 05-39PM.jpeg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/15/Umbrella_and_a_bike_2022_July_14_05-39PM.jpeg/960px-Umbrella_and_a_bike_2022_July_14_05-39PM.jpeg",
  "page": "https://commons.wikimedia.org/wiki/File:Umbrella_and_a_bike_2022_July_14_05-39PM.jpeg",
  "licence": "CC0",
  "author": "Nesnad",
  "scene": "weather",
  "goals": [
   "friends",
   "jlpt"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "雨",
    "reading": "あめ",
    "meaning": "rain"
   },
   {
    "word": "傘をさす",
    "reading": "かさをさす",
    "meaning": "to hold up an umbrella"
   },
   {
    "word": "濡れる",
    "reading": "ぬれる",
    "meaning": "to get wet"
   },
   {
    "word": "梅雨",
    "reading": "つゆ",
    "meaning": "rainy season"
   },
   {
    "word": "水たまり",
    "reading": "みずたまり",
    "meaning": "puddle"
   }
  ],
  "season": "summer",
  "licenceUrl": "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
 },
 {
  "id": "sunny-beach-1",
  "file": "File:Shirahama (白浜）.JPG",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Shirahama_%28%E7%99%BD%E6%B5%9C%EF%BC%89.JPG/960px-Shirahama_%28%E7%99%BD%E6%B5%9C%EF%BC%89.JPG",
  "page": "https://commons.wikimedia.org/wiki/File:Shirahama_(%E7%99%BD%E6%B5%9C%EF%BC%89.JPG",
  "licence": "CC BY-SA 3.0",
  "author": "FC dc desu",
  "scene": "weather",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "晴れ",
    "reading": "はれ",
    "meaning": "sunny weather"
   },
   {
    "word": "暑い",
    "reading": "あつい",
    "meaning": "hot"
   },
   {
    "word": "海",
    "reading": "うみ",
    "meaning": "the sea"
   },
   {
    "word": "泳ぐ",
    "reading": "およぐ",
    "meaning": "to swim"
   },
   {
    "word": "日差しが強い",
    "reading": "ひざしがつよい",
    "meaning": "the sun is strong"
   }
  ],
  "season": "summer",
  "licenceUrl": "https://creativecommons.org/licenses/by-sa/3.0"
 },
 {
  "id": "sunny-beach-2",
  "file": "File:Suma Beach.jpg",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Suma_Beach.jpg/960px-Suma_Beach.jpg",
  "page": "https://commons.wikimedia.org/wiki/File:Suma_Beach.jpg",
  "licence": "CC BY-SA 3.0",
  "author": "Corpse Reviver",
  "scene": "weather",
  "goals": [
   "friends",
   "travel"
  ],
  "level": "N4",
  "hints": [
   {
    "word": "晴れ",
    "reading": "はれ",
    "meaning": "sunny weather"
   },
   {
    "word": "暑い",
    "reading": "あつい",
    "meaning": "hot"
   },
   {
    "word": "海",
    "reading": "うみ",
    "meaning": "the sea"
   },
   {
    "word": "泳ぐ",
    "reading": "およぐ",
    "meaning": "to swim"
   },
   {
    "word": "日差しが強い",
    "reading": "ひざしがつよい",
    "meaning": "the sun is strong"
   }
  ],
  "season": "summer",
  "licenceUrl": "http://creativecommons.org/licenses/by-sa/3.0/"
 },
 {
  "id": "fuji-1",
  "file": "File:Lake Kawaguchiko Sakura Mount Fuji 4.JPG",
  "thumb": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/36/Lake_Kawaguchiko_Sakura_Mount_Fuji_4.JPG/960px-Lake_Kawaguchiko_Sakura_Mount_Fuji_4.JPG",
  "page": "https://commons.wikimedia.org/wiki/File:Lake_Kawaguchiko_Sakura_Mount_Fuji_4.JPG",
  "licence": "CC BY 3.0",
  "author": "Midori",
  "scene": "weather",
  "goals": [
   "travel",
   "jlpt"
  ],
  "level": "N3",
  "hints": [
   {
    "word": "富士山",
    "reading": "ふじさん",
    "meaning": "Mt Fuji"
   },
   {
    "word": "景色",
    "reading": "けしき",
    "meaning": "view, scenery"
   },
   {
    "word": "桜",
    "reading": "さくら",
    "meaning": "cherry blossoms"
   },
   {
    "word": "はっきり見える",
    "reading": "はっきりみえる",
    "meaning": "can be seen clearly"
   },
   {
    "word": "天気がいい",
    "reading": "てんきがいい",
    "meaning": "the weather is nice"
   }
  ],
  "licenceUrl": "https://creativecommons.org/licenses/by/3.0"
 }
];
// END PICTURES
