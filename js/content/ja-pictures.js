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
    search: ['convenience store interior Japan', 'コンビニ 店内', 'FamilyMart interior Japan', 'Lawson store interior Japan'],
    hints: [h('棚', 'たな', 'shelf'), h('お弁当', 'おべんとう', 'boxed lunch'), h('飲み物', 'のみもの', 'drinks'), h('並んでいる', 'ならんでいる', 'to be lined up'), h('店内', 'てんない', 'inside the shop')] },
  { id: 'konbini-outside', scene: 'konbini', goals: ['travel', 'friends'], level: 'N4', take: 1,
    search: ['convenience store Japan night', 'convenience store storefront Japan street'],
    hints: [h('コンビニ', 'コンビニ', 'convenience store'), h('入り口', 'いりぐち', 'entrance'), h('自転車', 'じてんしゃ', 'bicycle'), h('明るい', 'あかるい', 'bright'), h('角', 'かど', 'street corner')] },

  { id: 'station-platform', scene: 'station', goals: ['travel', 'jlpt'], level: 'N4', take: 2,
    search: ['train platform Japan passengers waiting', 'JR platform Tokyo commuters', '駅 ホーム 乗客'],
    hints: [h('ホーム', 'ホーム', 'platform'), h('電車', 'でんしゃ', 'train'), h('待つ', 'まつ', 'to wait'), h('並ぶ', 'ならぶ', 'to line up'), h('乗客', 'じょうきゃく', 'passengers')] },
  { id: 'station-gates', scene: 'station', goals: ['travel', 'work'], level: 'N3', take: 2,
    search: ['ticket gates Japan station', 'automatic ticket gate Tokyo station people', '改札口'],
    hints: [h('改札', 'かいさつ', 'ticket gates'), h('通る', 'とおる', 'to go through'), h('混んでいる', 'こんでいる', 'crowded'), h('通勤', 'つうきん', 'commuting'), h('駅員', 'えきいん', 'station staff')] },
  { id: 'train-inside', scene: 'station', goals: ['travel', 'friends'], level: 'N3', take: 2,
    search: ['inside commuter train Tokyo passengers', 'train interior Japan passengers seats', '電車 車内'],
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
    search: ['Shinto shrine torii visitors', 'shrine approach sando people Japan', 'Fushimi Inari torii visitors'],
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
    search: ['Japanese home kitchen', 'cooking kitchen Japan apartment', '台所 日本'],
    hints: [h('台所', 'だいどころ', 'kitchen'), h('料理する', 'りょうりする', 'to cook'), h('鍋', 'なべ', 'pot'), h('冷蔵庫', 'れいぞうこ', 'fridge'), h('流し', 'ながし', 'sink')] },
  { id: 'washitsu', scene: 'home', season: 'winter', goals: ['friends', 'travel'], level: 'N3', take: 2,
    categories: ['Kotatsu'],
    search: ['washitsu tatami room home', 'kotatsu living room Japan'],
    hints: [h('和室', 'わしつ', 'Japanese-style room'), h('畳', 'たたみ', 'tatami mat'), h('こたつ', 'こたつ', 'heated table'), h('座布団', 'ざぶとん', 'floor cushion'), h('ふすま', 'ふすま', 'sliding paper door')] },
  { id: 'dinner-table', scene: 'home', goals: ['friends'], level: 'N4', take: 1,
    search: ['Japanese home meal table rice miso soup', 'Japanese family dinner table', '食卓 和食'],
    hints: [h('ご飯', 'ごはん', 'rice / a meal'), h('みそ汁', 'みそしる', 'miso soup'), h('お箸', 'おはし', 'chopsticks'), h('おいしそう', 'おいしそう', 'looks delicious'), h('いただきます', 'いただきます', 'said before eating')] },

  { id: 'office', scene: 'work', goals: ['work'], level: 'N3', take: 2,
    search: ['office Japan workers desks', 'Japanese office meeting room', 'オフィス 日本'],
    hints: [h('会社', 'かいしゃ', 'company, office'), h('会議', 'かいぎ', 'meeting'), h('パソコン', 'パソコン', 'computer'), h('同僚', 'どうりょう', 'colleague'), h('資料', 'しりょう', 'documents, handouts')] },
  { id: 'cafe', scene: 'work', goals: ['work', 'friends'], level: 'N4', take: 2,
    search: ['cafe interior Japan customers', 'coffee shop Tokyo barista', 'kissaten interior', 'カフェ 店内'],
    hints: [h('カフェ', 'カフェ', 'café'), h('注文する', 'ちゅうもんする', 'to order'), h('店員', 'てんいん', 'staff, server'), h('席', 'せき', 'seat'), h('落ち着く', 'おちつく', 'to feel relaxed')] },

  { id: 'rain', scene: 'weather', season: 'summer', goals: ['friends', 'jlpt'], level: 'N4', take: 2,
    search: ['umbrellas rain street Tokyo', 'rainy day Japan street people umbrellas', '雨 傘 街'],
    hints: [h('雨', 'あめ', 'rain'), h('傘をさす', 'かさをさす', 'to hold up an umbrella'), h('濡れる', 'ぬれる', 'to get wet'), h('梅雨', 'つゆ', 'rainy season'), h('水たまり', 'みずたまり', 'puddle')] },
  { id: 'sunny-beach', scene: 'weather', season: 'summer', goals: ['friends', 'travel'], level: 'N4', take: 1,
    search: ['beach Japan summer people swimming', 'Shonan beach summer', '海水浴'],
    hints: [h('晴れ', 'はれ', 'sunny weather'), h('暑い', 'あつい', 'hot'), h('海', 'うみ', 'the sea'), h('泳ぐ', 'およぐ', 'to swim'), h('日差しが強い', 'ひざしがつよい', 'the sun is strong')] },
  { id: 'fuji', scene: 'weather', goals: ['travel', 'jlpt'], level: 'N3', take: 1,
    search: ['Mount Fuji clear sky view town', 'Mount Fuji Lake Kawaguchi'],
    hints: [h('富士山', 'ふじさん', 'Mt Fuji'), h('景色', 'けしき', 'view, scenery'), h('雲', 'くも', 'clouds'), h('はっきり見える', 'はっきりみえる', 'can be seen clearly'), h('天気がいい', 'てんきがいい', 'the weather is nice')] },
];

// BEGIN PICTURES (generated by tools/build-pictures.mjs — do not edit by hand)
export const PICTURES = [];
// END PICTURES
