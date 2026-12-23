// js/content/ja-listening.js — starter library for 聴解 Listening (CONTRACT.md "v6").
// REAL native-Japanese YouTube content, OFFICIAL uploads by the channel that made it (no re-uploads of TV/anime/music).
// Every video id below was checked on 2026-12-23 with YouTube oEmbed
// (https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json → 200, author = the channel listed).
// Titles are shortened from the oEmbed title.
//
// `duration` (s) is only given where a YouTube Music listing showed it; the others could not be read (YouTube watch
// pages were blocked for the checker), so the app should read player.getDuration() and skip videos > 20 min.
// `start` is 0 unless known: all of these start talking within the first few seconds, except where noted.
// Level = best judgement of how hard the SPEECH is (speed, vocabulary, register), not the video's own label.

export const LISTEN_CHANNELS = [
  // ── learner: natives speaking naturally but clearly ──
  { id: 'teppei', name: 'Nihongo con Teppei', url: 'https://www.youtube.com/@nihongoconteppei', kind: 'learner', level: 'N4', register: 'casual',
    note: 'Teppei talks about one everyday topic for 5–8 minutes, all in Japanese, slowly and with lots of repetition. Good first step for listening without subtitles.' },
  { id: 'shun', name: 'Japanese with Shun', url: 'https://www.youtube.com/@JapanesewithShun', kind: 'learner', level: 'N4', register: 'polite',
    note: 'Clear, warm です/ます talk built on Genki-level grammar, plus vlogs and street interviews. Pick the "Oyasumi" episodes: they are 7–15 minutes.' },
  { id: 'yuyu', name: 'YUYUの日本語Podcast', url: 'https://www.youtube.com/@yuyunihongopodcast', kind: 'learner', level: 'N3', register: 'mixed',
    note: 'A Japanese teacher’s monologues on culture, games and life, at a natural but steady pace. Many episodes are long, so check the length first.' },
  { id: 'miku', name: 'Miku Real Japanese', url: 'https://www.youtube.com/@mikurealjapanese', kind: 'learner', level: 'N3', register: 'mixed',
    note: 'Miku talks about real-life Japanese (casual speech, dialects, life in Japan), with guests and vlogs.' },

  // ── everyday: real, unscripted talk ──
  { id: 'onomappu', name: 'Onomappu', url: 'https://www.youtube.com/@Onomappu', kind: 'everyday', level: 'N2', register: 'casual',
    note: 'Hitoki films real conversations with ordinary Japanese people (bar regulars, students, friends). Fast, casual and natural.' },
  { id: 'yuta', name: 'That Japanese Man Yuta', url: 'https://www.youtube.com/@ThatJapaneseManYuta', kind: 'everyday', level: 'N2', register: 'mixed',
    note: 'Street interviews filmed by Yuta in Tokyo: strangers answering in natural Japanese (the video has English subtitles, so look away).' },

  // ── travel: hotels, restaurants, shops, stations ──
  { id: 'akane', name: 'あかね的日本語教室 (Akane)', url: 'https://www.youtube.com/@Akane-JapaneseClass', kind: 'travel', level: 'N3', register: 'polite',
    note: 'Akane records her real conversations with hotel, café, salon and hospital staff (filmed with the shop’s cooperation). You hear real customer-service keigo.' },
  { id: 'jrwest', name: 'JR西日本公式チャンネル', url: 'https://www.youtube.com/@JR-bw6px', kind: 'travel', level: 'N2', register: 'polite',
    note: 'JR West’s official channel: station and transfer guides in announcement-style polite Japanese.' },

  // ── news: official broadcaster channels ──
  { id: 'tbs', name: 'TBS NEWS DIG Powered by JNN', url: 'https://www.youtube.com/@tbsnewsdig', kind: 'news', level: 'N2', register: 'polite',
    note: 'TBS/JNN’s official channel. Short news reports and weather forecasts read by announcers, plus quick interviews with people on the street.' },
  { id: 'ann', name: 'ANNnewsCH', url: 'https://www.youtube.com/@ANNnewsCH', kind: 'news', level: 'N2', register: 'polite',
    note: 'TV Asahi’s official news channel. Short reports from morning and evening news shows.' },
  { id: 'ntv', name: '日テレNEWS', url: 'https://www.youtube.com/@ntv_news', kind: 'news', level: 'N2', register: 'polite',
    note: 'Nippon TV’s official news channel. Short reports, often with explanations of the background.' },
  { id: 'ktv', name: 'カンテレNEWS', url: 'https://www.youtube.com/@ktvnews8', kind: 'news', level: 'N2', register: 'polite',
    note: 'Kansai TV’s official news channel (Osaka). Weather explainers and local news, sometimes with Kansai accents.' },
  { id: 'tvo', name: '大阪NEWS【テレビ大阪ニュース】', url: 'https://www.youtube.com/@tvosakanews', kind: 'news', level: 'N1', register: 'polite',
    note: 'TV Osaka’s official news channel. Business and economy news: harder vocabulary.' },
];

export const LISTEN_VIDEOS = [
  // ── learner ──
  { id: 'ZrtXR1v_nQw', channel: 'teppei', title: 'Teppei #1455「勉強について！」(About studying)', kind: 'learner', level: 'N4', start: 0, duration: 330 },
  { id: 'ChyIe9nO-T4', channel: 'teppei', title: 'Teppei #1129「スペインの話⑤」(Spain stories 5)', kind: 'learner', level: 'N4', start: 0 },
  { id: 'GPidN8m1z7Q', channel: 'shun', title: 'Oyasumi #1: Self-introduction', kind: 'learner', level: 'N4', start: 0, duration: 461 },
  { id: 'w_qL-cGaGoU', channel: 'shun', title: 'Oyasumi #56: Spare time', kind: 'learner', level: 'N4', start: 0, duration: 447 },
  { id: 'dCAtAWAezj0', channel: 'shun', title: 'Oyasumi #135: How is Japan?', kind: 'learner', level: 'N4', start: 0, duration: 889 },
  { id: '_TPCIti3mfs', channel: 'shun', title: 'Oyasumi #122: Where is the place to live in Japan?', kind: 'learner', level: 'N4', start: 0 },
  { id: 'u-4yGWvbm9w', channel: 'shun', title: 'Video games (N3 podcast)', kind: 'learner', level: 'N3', start: 0 },
  { id: '9U05bk_uS2Q', channel: 'yuyu', title: '聴解のアドバイス / Are you thinking? (listening advice)', kind: 'learner', level: 'N3', start: 0 },
  { id: 'i_ZzvsERZU8', channel: 'yuyu', title: 'もし、過去に戻れるなら、いつに戻りたい？(If you could go back in time…)', kind: 'learner', level: 'N3', start: 0 },
  { id: 'b_plfqEczvA', channel: 'yuyu', title: '日本人と妖怪 (The Japanese and yōkai)', kind: 'learner', level: 'N2', start: 0 },
  { id: 'ocLe5IPK9ss', channel: 'miku', title: 'Life lessons I learned from Sakura', kind: 'learner', level: 'N3', start: 0 },
  { id: 'tW1kj38VZ2c', channel: 'miku', title: '関西弁 VS 標準語 (Kansai dialect vs standard, with YUYU)', kind: 'learner', level: 'N2', start: 0 },

  // ── everyday ──
  { id: 'VI44EvFkQ7w', channel: 'shun', title: 'Street interview: easy Japanese vlog', kind: 'everyday', level: 'N3', start: 0 },
  { id: 'Az2p8_zkRHA', channel: 'akane', title: '母と私の日常会話 (Everyday talk with my mother)', kind: 'everyday', level: 'N3', start: 0 },
  { id: 'QmIoIFPemxY', channel: 'akane', title: '寝る前と起きた後に使う日本語 (Japanese before bed and after waking up)', kind: 'everyday', level: 'N3', start: 0 },
  { id: 'iq1-cJkS7FQ', channel: 'onomappu', title: 'Countryside “snack” bar: can you get what they’re saying?', kind: 'everyday', level: 'N1', start: 0 },
  { id: 'rT8EIqf6QYY', channel: 'onomappu', title: 'だらだらした人生を過ごしたい？(A lazy life?)', kind: 'everyday', level: 'N2', start: 0 },
  { id: 'N856bJzkjhY', channel: 'onomappu', title: 'Med student life in Japan: is studying really that hard?', kind: 'everyday', level: 'N2', start: 0 },
  { id: 'BZrb4hYGuDA', channel: 'yuta', title: 'What masculinity means in Japan (street interview)', kind: 'everyday', level: 'N2', start: 0 },
  { id: 'ujYFKE41u7Q', channel: 'yuta', title: 'Can Japanese people read old Japanese? (street interview)', kind: 'everyday', level: 'N1', start: 0 },

  // ── travel ──
  { id: 'D_4czELduwY', channel: 'akane', title: 'ホテルでチェックインするときの日本語 (Checking in at a hotel)', kind: 'travel', level: 'N3', start: 0 },
  { id: 'gnoZDIpYKas', channel: 'akane', title: 'ホテルで使う日本語 (Japanese at a hotel)', kind: 'travel', level: 'N3', start: 0 },
  { id: 'hDz0-hOWBkg', channel: 'akane', title: '電話でレストランを予約する (Booking a restaurant by phone)', kind: 'travel', level: 'N3', start: 0 },
  { id: 'guotQGKpPII', channel: 'akane', title: '【渋谷】カフェの日本語会話 (Ordering at a café in Shibuya)', kind: 'travel', level: 'N3', start: 0 },
  { id: 'eN-gsgDAAMQ', channel: 'akane', title: '美容室で日本語の会話をする時 (At the hair salon)', kind: 'travel', level: 'N2', start: 0 },
  { id: 't2JgRiOooPQ', channel: 'akane', title: '病院の会話 (At the hospital)', kind: 'travel', level: 'N2', start: 0 },
  { id: 'KqSgO17DrjM', channel: 'akane', title: '日本語Vlog: 広島 (Hiroshima vlog: okonomiyaki shop, café)', kind: 'travel', level: 'N3', start: 0 },
  { id: 'sXMWgAVElxo', channel: 'miku', title: 'Easy Japanese vlog in Takayama', kind: 'travel', level: 'N3', start: 0 },
  { id: 'r1_DyoMAKF0', channel: 'jrwest', title: '敦賀駅での在来線特急から新幹線へのお乗り換え (Changing to the Shinkansen at Tsuruga)', kind: 'travel', level: 'N2', start: 0 },

  // ── news ──
  { id: '5gmbIU8hifE', channel: 'tbs', title: '今日の天気・明日の天気・週間天気【気象予報士解説】(Weather forecast)', kind: 'news', level: 'N2', start: 0 },
  { id: 'Jy5EQRANGFA', channel: 'tbs', title: 'きょう27日が「帰省ラッシュ」新幹線・飛行機のピークに (Year-end travel rush peaks)', kind: 'news', level: 'N2', start: 0 },
  { id: 'rh0Ay01FMvc', channel: 'tbs', title: '年末年始帰省ラッシュ 新幹線はあすピーク (Shinkansen rush peaks tomorrow)', kind: 'news', level: 'N2', start: 0 },
  { id: '5nAHnRlIfd0', channel: 'ann', title: '早くも帰省ラッシュ 交通機関で混雑始まる【グッド！モーニング】(Travel rush begins)', kind: 'news', level: 'N2', start: 0 },
  { id: 't4qcQJrdMc4', channel: 'ntv', title: '【帰省ラッシュ】きょうピーク 各交通機関・高速道路は混雑 (Travel rush peaks today)', kind: 'news', level: 'N2', start: 0 },
  { id: 'Uom-Hczbc2s', channel: 'ntv', title: '訪日外国人の「旅アト消費」に注目 (Tourists buying Japanese food after going home)', kind: 'news', level: 'N1', start: 0 },
  { id: 'knaA-Lih4Os', channel: 'ktv', title: 'あすの東京は真冬並みの寒さに 気象予報士が解説 (Weather explainer from Shibuya)', kind: 'news', level: 'N2', start: 0 },
  { id: 'KNSFmThU6zk', channel: 'tvo', title: '【大阪 インバウンドに陰り…】欧州客も減少 (Fewer foreign tourists in Osaka)', kind: 'news', level: 'N1', start: 0 },
];
