// ko-pictures.js — Picture talk in Korean mode: everyday Korea. Same shape as ja-pictures.js; photos are found at run time
// on Wikimedia Commons (js/pictures-commons.js applies the licence rules and the attribution). Beginner words only.
import { romanize } from '../hangul.js';

export const PICTURE_SCENES = {
  market: { ja: '시장', en: 'Market' },
  food: { ja: '음식', en: 'Food' },
  cafe: { ja: '카페', en: 'Café' },
  konbini: { ja: '편의점', en: 'Convenience store' },
  station: { ja: '지하철', en: 'Subway & bus' },
  street: { ja: '거리', en: 'Streets' },
  palace: { ja: '궁·한옥', en: 'Palaces & hanok' },
  park: { ja: '공원·한강', en: 'Parks & the Han River' },
  weather: { ja: '날씨', en: 'Weather & seasons' },
};

const h = (word, meaning) => ({ word, reading: romanize(word), meaning });
const shot = (id, scene, search, hints, extra = {}) => ({ id: `ko-${id}`, scene, goals: ['travel', 'friends'], level: 'N5', take: 2, search, hints, ...extra });

export const PICTURE_SHOTS = [
  shot('market', 'market', ['Gwangjang Market Seoul', 'Namdaemun Market Seoul', 'traditional market South Korea', '광장시장'],
    [h('시장', 'market'), h('사람', 'person, people'), h('많아요', 'there are many'), h('음식', 'food'), h('팔아요', 'to sell')]),
  shot('fish-market', 'market', ['Jagalchi Market Busan', 'Noryangjin Fish Market'],
    [h('생선', 'fish (to eat)'), h('아주머니', 'middle-aged woman'), h('사요', 'to buy'), h('비싸요', 'expensive'), h('싸요', 'cheap')], { take: 1 }),
  shot('street-food', 'food', ['tteokbokki street food Seoul', 'Korean street food stall', '떡볶이'],
    [h('떡볶이', 'spicy rice cakes'), h('매워요', 'spicy'), h('맛있어요', 'delicious'), h('빨간색', 'red'), h('먹어요', 'to eat')]),
  shot('bbq', 'food', ['Korean barbecue restaurant table', 'samgyeopsal grill', '삼겹살'],
    [h('고기', 'meat'), h('식당', 'restaurant'), h('구워요', 'to grill'), h('반찬', 'side dishes'), h('같이', 'together')]),
  shot('bibimbap', 'food', ['bibimbap', 'Korean meal banchan table', '비빔밥'],
    [h('밥', 'rice, meal'), h('채소', 'vegetables'), h('계란', 'egg'), h('김치', 'kimchi'), h('숟가락', 'spoon')]),
  shot('cafe', 'cafe', ['cafe interior Seoul', 'coffee shop South Korea', 'hanok cafe Seoul'],
    [h('커피', 'coffee'), h('마셔요', 'to drink'), h('앉아 있어요', 'to be sitting'), h('의자', 'chair'), h('예뻐요', 'pretty')]),
  shot('convenience', 'konbini', ['convenience store South Korea', 'GS25 store Korea', 'CU convenience store Seoul', '편의점'],
    [h('편의점', 'convenience store'), h('라면', 'instant noodles'), h('음료수', 'soft drink'), h('문', 'door'), h('밤', 'night')]),
  shot('subway', 'station', ['Seoul subway train interior passengers', 'Seoul Metropolitan Subway platform', 'Seoul subway station people'],
    [h('지하철', 'subway'), h('기다려요', 'to wait'), h('타요', 'to get on'), h('자리', 'seat'), h('핸드폰', 'mobile phone')]),
  shot('bus', 'station', ['Seoul bus stop', 'Seoul city bus street'],
    [h('버스', 'bus'), h('정류장', 'bus stop'), h('길', 'road'), h('파란색', 'blue'), h('내려요', 'to get off')], { take: 1 }),
  shot('myeongdong', 'street', ['Myeong-dong street Seoul', 'Hongdae street Seoul', 'Gangnam street Seoul'],
    [h('거리', 'street'), h('가게', 'shop'), h('걸어요', 'to walk'), h('간판', 'shop sign'), h('복잡해요', 'crowded, busy')]),
  shot('palace', 'palace', ['Gyeongbokgung visitors hanbok', 'Gyeongbokgung Palace', 'Changdeokgung'],
    [h('궁', 'palace'), h('한복', 'hanbok (traditional clothes)'), h('사진', 'photo'), h('찍어요', 'to take (a photo)'), h('옛날', 'long ago')]),
  shot('hanok', 'palace', ['Bukchon Hanok Village', 'Jeonju Hanok Village'],
    [h('한옥', 'traditional Korean house'), h('집', 'house'), h('지붕', 'roof'), h('골목', 'alley'), h('조용해요', 'quiet')]),
  shot('han-river', 'park', ['Hangang Park Seoul people', 'Yeouido Hangang Park', 'Han River Seoul park bicycle'],
    [h('강', 'river'), h('자전거', 'bicycle'), h('쉬어요', 'to rest'), h('하늘', 'sky'), h('친구', 'friend')]),
  shot('blossom', 'weather', ['cherry blossoms Seoul Yeouido', 'cherry blossom Jinhae'],
    [h('벚꽃', 'cherry blossoms'), h('봄', 'spring'), h('꽃', 'flower'), h('날씨', 'weather'), h('따뜻해요', 'warm')], { season: 'spring' }),
  shot('snow', 'weather', ['snow Seoul street winter', 'Gyeongbokgung snow', 'Korea winter snow'],
    [h('눈', 'snow'), h('겨울', 'winter'), h('추워요', 'cold'), h('하얀색', 'white'), h('코트', 'coat')], { season: 'winter' }),
];
export const PICTURES = [];
