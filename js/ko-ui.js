// ko-ui.js — the app's own labels in Korean mode (PURE, node-testable).
// Views are written with Japanese accent labels (復習, 今日…). util.js html`` passes every template through here while
// the study language is Korean, so screens show Korean labels and never mention Japanese. Only the app's own text is
// touched: template text (localiseStatic) and a value that IS a known label (localiseLabel). Anything the learner or
// Gemini wrote comes in as a value and is left alone.

/** Japanese label → Korean label. Longest match wins. */
export const KO_LABELS = {
  今日の目標: '오늘의 목표', 今日の日記: '오늘의 일기', 今日のお題: '오늘의 주제', 今日の記録: '오늘의 기록', 今日の授業: '오늘의 수업',
  'お題について話してみましょう。': '주제에 대해 이야기해 보세요.', 今日: '오늘', 練習中: '연습 중', 練習: '연습', 記録: '기록', 復習: '복습', 目標: '목표',
  間違いの種類: '실수 종류', 間違い: '실수', 成長: '성장', 授業: '수업', 聴解: '듣기', 出力: '말하기', 学習: '학습',
  保存: '저장', 変換: '변환', 分析: '분석', 添削: '첨삭', 日記: '일기', 習得: '습득', 休止: '쉬는 중',
  文法: '문법', 単語: '단어', 語彙: '어휘', 流暢さ: '유창성', 自然さ: '자연스러움', 正確さ: '정확성', 発音: '발음', アクセント: '억양', 音: '소리',
  書き起こし: '받아쓰기', 自然な言い方: '자연스러운 표현', 言い方: '표현', 比べてみよう: '비교해 보기', 比べる: '비교', 定点観測: '월간 점검', 実測: '측정값',
  'おつかれさま！': '수고했어요!', おつかれさま: '수고했어요', お疲れさま: '수고했어요', 'ようこそ！': '환영해요!', 'おかえり！': '다시 왔네요!', おまけ: '보너스',
  続ける: '이어서 하기', はじめて: '처음', 会話: '회화', ドリル: '드릴', カード: '카드', 設定: '설정', 確認: '확인', 検索: '검색',
  '使ってみよう': '써 보기', '使えた？': '써 봤나요?', 言い直し: '다시 말하기', ながら復習: '들으면서 복습',
  今週: '이번 주', 今月いちばん多い: '이번 달에 가장 많은 실수', 今月: '이번 달', 多聴: '많이 듣기', 多読: '많이 읽기', 読む: '읽기', 聴く: '듣기', 歌: '노래', 写真: '사진',
  写真で話そう: '사진으로 말하기', 読み: '발음', 字幕: '자막', 筆者の主張: '글쓴이의 주장', 読解: '독해',
  'まず、思い出そう': '먼저 떠올려 보기', 先にやってみよう: '먼저 해 보기', 使い方を見てみよう: '쓰임새 보기', 'どれが合う？': '어느 게 맞을까요?',
  声に出して言おう: '소리 내서 말하기', 'よくできました！': '잘했어요!', 聞いて選ぼう: '듣고 고르기', 自分で言ってみよう: '직접 말해 보기', ロールプレイ: '역할극',
  作り方: '만드는 법', 似ている形: '비슷한 표현', やさしい日本語で: '쉬운 한국어로', もう一回: '다시 한번',
  '読み込み中…': '불러오는 중…', '日本語で返事…': '한국어로 대답…', '日本語で…': '한국어로…', 'どんどん書いて…': '계속 써 보세요…', '今日は…': '오늘은…',
  '例：週末に行ったところ': '예: 주말에 간 곳', 'e.g. 週末, ので, hotel': 'e.g. 주말, 그래서, hotel', 'e.g. に, つもり, particle': 'e.g. 에, 을/를, particle',
  聞こえたとおりに書いてください: '들리는 대로 써 보세요', 覚えたとおりに書いてください: '기억나는 대로 써 보세요', ここに日本語の文章を貼り付けてください: '여기에 한국어 글을 붙여 넣으세요',
  '例：駅のホームで、たくさんの人が電車を待ってる。': '예: 사람들이 지하철을 기다리고 있어요.',
  学習者向け: '학습자용', 日常会話: '일상 대화', 旅行: '여행', ニュース: '뉴스', 友だち: '친구', 学校: '학교', 仕事: '일', 入門: '입문', 丁寧: '존댓말', タメ口: '반말', 普通: '보통',
  物語: '이야기', お知らせ: '안내문', メッセージ: '메시지', 記事: '글', 意見: '의견', 主旨: '주제', 詳細: '세부 내용', 理由: '이유', 指示語: '가리키는 말',
  '社説・コラム': '사설·칼럼', 新春: '새해', 桜: '봄', 紫陽花: '여름', 紅葉: '가을', 雪: '겨울',
  'です・ます': '존댓말', 友達に: '반말', '授業・復習': '수업·복습', 助詞: '조사', 活用: '활용', 言葉選び: '단어 선택', 丁寧さ: '말투', その他: '기타',
  日本語: '한국어', '話し日記 Hanashi Nikki': 'Hanashi Nikki', 話し日記: 'Hanashi Nikki',
  日: '일', 月: '월', 火: '화', 水: '수', 木: '목', 金: '금', 土: '토', 話: '말',
};
const KEYS = Object.keys(KO_LABELS).sort((a, b) => b.length - a.length);
// Single characters are only translated when they are the whole label (日 alone, not inside another word).
const LONG = KEYS.filter((k) => [...k].length > 1);
const LONG_RE = new RegExp(LONG.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const ONE_RE = /(^|[>\s(·])([日月火水木金土音歌話])(?=$|[<\s)·])/g;

/** English wording in the app's own sentences. Template text only. */
const WORDS = [
  [/Japanese or English/g, 'Korean or English'],
  [/\bin kana or kanji — both count\b/g, 'as you hear it — spacing doesn’t matter'],
  [/, with readings\. Plus a keigo drill\./g, '.'],
  [/Fillers \(ええと, あの…\)/g, 'Fillers (음, 어, 그…)'],
  [/try bridging with そうですね… or ええと less often/g, 'try 음… or 그… less often'],
  [/\(long vowels, っ, pitch accent…\)/g, '(받침, tense vs plain consonants…)'],
  [/plus the keigo staff use with you/g, 'plus the polite phrases staff use with you'],
  [/\(keigo\)/g, '(formal)'],
  [/, with furigana/g, ''],
  [/ with furigana and tap-to-look-up/g, ' tap any word to look it up'],
  [/ \(分かち書き\)/g, ''],
  [/ and pitch\b/g, ''],
  [/all of Tae Kim’s guide in one tap/g, 'a whole group in one tap'],
  [/カタカナ and ひらがな match each other\./g, 'Spacing doesn’t matter.'],
  [/\bJapanese\b/g, 'Korean'],
  [/\bJapan\b/g, 'Korea'],
];

export function koLabels(text) {
  return String(text).replace(LONG_RE, (m) => KO_LABELS[m]).replace(ONE_RE, (_, a, ch) => a + KO_LABELS[ch]);
}

/** One static chunk of an html`` template → its Korean-mode version. */
export function localiseStatic(s) {
  let t = s;
  for (const [re, to] of WORDS) t = t.replace(re, to);
  return koLabels(t).replace(/\blang="ja"/g, 'lang="ko"');
}

/** An interpolated string: translated only when the whole value is one of the app's own labels. */
export function localiseLabel(v) {
  const t = String(v);
  const k = t.trim();
  // 日本語 as a value is the language's own name (Settings → Language)
  return k !== '日本語' && Object.hasOwn(KO_LABELS, k) ? t.replace(k, KO_LABELS[k]) : t;
}
