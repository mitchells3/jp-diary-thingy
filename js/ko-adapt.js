// ko-adapt.js — v8 Korean track: turns the app's Japanese-coaching Gemini requests into Korean-coaching ones
// (PURE, node-testable). ai.js calls adaptBody() on every generateContent body; it returns the SAME object when the
// study language is Japanese, so Japanese requests stay byte-for-byte unchanged.
//
// For Korean it rewrites the Japanese-specific wording in the prompt texts (language name, JLPT level, Japan places,
// keigo / です・ます words) and appends KO_NOTE — an explicit override that wins over everything said before it.
import { activeLang } from './lang.js';

export const KO_NOTE = `LANGUAGE OVERRIDE — this beats every instruction above: the learner is studying KOREAN, not Japanese. They are an adult native English speaker who is a BEGINNER in Korean (they have just learned Hangul; about TOPIK I level 1). They also speak intermediate Japanese, so a short Japanese comparison is welcome only where it really helps (은/는 ≈ は, 이/가 ≈ が, 에 ≈ に, 에서 ≈ で).
- Every field described as Japanese (ja, heard, transcript, corrected, naturalRewrite, examples, answers, model answers, cards, story, lines) must be natural Korean in Hangul. Explanations, tips and summaries stay in English.
- Ignore Japanese-only rules: no kanji, kana or furigana; never add kana readings. When a reading helps, add Revised Romanization in parentheses in ENGLISH text only, e.g. 괜찮아요 (gwaenchanayo).
- Pitch accent does not apply: return pitchAccent as an empty array, its score 0, and no pitch cards.
- Registers: "polite" = 해요체 (-아요/어요, the everyday default with strangers, staff and older people); "casual" = 반말 with close friends; keigo / formal = 합쇼체 (-ㅂ니다/습니다) plus honorific -(으)시-, as staff and announcements use it.
- Anything the learner is meant to SAY (model answers, corrections, rewrites, suggestions, cards) must be what Koreans actually say in that situation — not a textbook or word-for-word translation. Keep it beginner-sized: short sentences and everyday words.
- Fillers are Korean ones (음, 어, 그, 저기, 뭐지, 그러니까, 약간). Pronunciation notes are about Korean: 받침 and the 7 final sounds, 연음 (linking), 경음화 / 비음화, plain vs aspirated vs tense consonants (ㄱ/ㅋ/ㄲ, ㄷ/ㅌ/ㄸ, ㅂ/ㅍ/ㅃ, ㅈ/ㅊ/ㅉ, ㅅ/ㅆ), vowels ㅓ/ㅗ and ㅡ/ㅜ, ㄹ. Use category "vowel" for vowel issues and "other" for everything else.
- Settings are in Korea (Seoul, Busan, 편의점, 카페, 지하철, 식당) unless the learner says otherwise.
- Field values with a fixed list keep their names but are about Korean: "japanese" = Korean, "not_japanese" / "no_japanese" = not Korean. Leave every "reading" field empty: Hangul needs no reading.
- Word spacing (띄어쓰기): write normal Korean spacing everywhere. When a text is split into tokens, a token is one 어절 (a word with its particle or ending), and the space between two words is its own token " ", so the joined tokens give the text exactly.
- Listening clips: contraction = spoken shortenings (뭐 해, 이거, 걔, -ㄹ게), particle = 은/는, 이/가, 을/를, 에, ending = verb and sentence endings, word = a different or missing word; sound changes (연음, 비음화) and 받침 = other. Never use long_vowel or small_tsu. Spacing mistakes never count.
- Songs: the same copyright rules apply to Korean lyrics.
- If the audio or text is clearly not Korean, say so honestly instead of inventing Korean.`;

// Japanese-specific wording → Korean equivalents (applied to prompt texts only, never to audio or schemas).
const SWAPS = [
  [/\bJLPT[ -]?(N[1-5])\b(\s*\([^)]*\))?/g, 'beginner Korean (TOPIK I)'],
  [/\bat N[1-5]\b/g, 'at beginner level'],
  [/\bN[1-5] learner\b/g, 'beginner learner'],
  [/日本語/g, '한국어'],
  [/\bnon-Japanese\b/g, 'non-Korean'],
  [/\bJapanese\b/g, 'Korean'],
  [/\bJapan\b/g, 'Korea'],
  [/\bTokyo\b/g, 'Seoul'],
  [/\bOsaka\b/g, 'Busan'],
  [/\bShinjuku\b/g, 'Gangnam'],
  [/\bkonbini\b/gi, 'convenience store (편의점)'],
  [/\bizakaya\b/gi, 'Korean pub (술집)'],
  [/\bkeigo\b/gi, 'honorific speech (존댓말)'],
  [/です\s*[\/・]\s*ます/g, '해요체'],
  [/\bfurigana\b/gi, 'romanization'],
  [/\bkana\b/gi, 'Hangul'],
];
export function adaptText(text) {
  let t = String(text ?? '');
  for (const [re, to] of SWAPS) t = t.replace(re, to);
  return t;
}

const adaptParts = (parts) => (Array.isArray(parts) ? parts.map((p) => (p && typeof p.text === 'string' ? { ...p, text: adaptText(p.text) } : p)) : parts);

/**
 * generateContent body → the same body (Japanese) or a Korean-coaching copy. `lang` defaults to the app's study language.
 * The request's audio / inline data / schemas are never touched.
 */
export function adaptBody(body, lang = activeLang()) {
  if (lang !== 'ko' || !body || typeof body !== 'object') return body;
  const out = { ...body };
  const sys = body.systemInstruction?.parts;
  if (Array.isArray(sys)) out.systemInstruction = { ...body.systemInstruction, parts: [...adaptParts(sys), { text: KO_NOTE }] };
  else out.systemInstruction = { parts: [{ text: KO_NOTE }] };
  if (Array.isArray(body.contents)) out.contents = body.contents.map((c) => (c && Array.isArray(c.parts) ? { ...c, parts: adaptParts(c.parts) } : c));
  return out;
}
