// js/content/index.js — static, reviewed lesson content (授業 Lessons). See CONTRACT.md "v4: 授業 Lessons".
// Content lives in per-language files; Korean (TOPIK order) slots in later and returns [] until then.
import { JA_GRAMMAR } from './ja-grammar.js';
import { JA_VOCAB } from './ja-vocab.js';
import { JA_GRAMMAR_2 } from './ja-grammar-2.js';
import { JA_GRAMMAR_3 } from './ja-grammar-3.js';
import { JA_VOCAB_2 } from './ja-vocab-2.js';
import { JA_VOCAB_3 } from './ja-vocab-3.js';
import { JA_GRAMMAR_N1 } from './ja-grammar-n1.js'; // v8 Wave 3: N1 grammar (Reading+N1)
import { JA_VOCAB_N1 } from './ja-vocab-n1.js'; // v8 Wave 3: N1 words (Reading+N1)
import { KO_GRAMMAR } from './ko-grammar.js'; // v8 Korean starter track
import { KO_VOCAB } from './ko-vocab.js';
import { JA_N5_GRAMMAR, JA_N5_VOCAB } from './ja-n5.js'; // v8 Tracks: N5 starter track
import { JA_BUSINESS_VOCAB } from './ja-business.js'; // v8 Tracks: Business Japanese

export const GOALS = {
  travel: { ja: '旅行', en: 'Travel', desc: 'Hotels, restaurants, shopping, transport, sightseeing and problems — plus the keigo staff use with you' },
  friends: { ja: '友だち', en: 'Friends & daily life', desc: 'Casual talk, plans, feelings, home and social media' },
  jlpt: { ja: '学校', en: 'JLPT / exams', desc: 'Core words for your JLPT level that come up in reading, listening and real life' },
  work: { ja: '仕事', en: 'Part-time work', desc: 'Keigo you say to customers, on the phone and to your manager' },
  business: { ja: 'ビジネス', en: 'Business Japanese', desc: 'Office Japanese: meetings, 報連相, client calls and visits, email and chat keigo' }, // v8 Tracks
  starter: { ja: '入門', en: 'Beginner basics (N5)', desc: 'Your first 400 words: greetings, family, time, places, food and everyday verbs' }, // v8 Tracks
};

const GRAMMAR = { ja: [...JA_GRAMMAR, ...JA_GRAMMAR_2, ...JA_GRAMMAR_3, ...JA_GRAMMAR_N1].sort((a, b) => a.order - b.order) };
GRAMMAR.ko = KO_GRAMMAR.slice().sort((a, b) => a.order - b.order);
const VOCAB = { ja: [...JA_VOCAB, ...JA_VOCAB_2, ...JA_VOCAB_3, ...JA_VOCAB_N1] };
VOCAB.ko = KO_VOCAB.slice();
// v8 Tracks: N5 starter grammar (orders 10–290, before the Tae Kim points) + N5 words + Business Japanese words
GRAMMAR.ja = [...GRAMMAR.ja, ...JA_N5_GRAMMAR].sort((a, b) => a.order - b.order);
VOCAB.ja = [...VOCAB.ja, ...JA_N5_VOCAB, ...JA_BUSINESS_VOCAB];

/** Grammar points for a language, sorted by curriculum order (Tae Kim's Grammar Guide order). */
export function grammarFor(lang) {
  return (GRAMMAR[lang] || []).slice();
}

/** Vocabulary items for a language. */
export function vocabFor(lang) {
  return (VOCAB[lang] || []).slice();
}

/** Topics used by the vocab of a language, in first-seen order: [{ id, goals:[...], count }]. */
export function topicsFor(lang) {
  const map = new Map();
  for (const v of VOCAB[lang] || []) {
    const t = map.get(v.topic) || { id: v.topic, goals: [], count: 0 };
    t.count++;
    for (const g of v.goals) if (!t.goals.includes(g)) t.goals.push(g);
    map.set(v.topic, t);
  }
  return [...map.values()];
}

/** Japanese vocab topic ids (hotel, restaurant, …), in first-seen order. */
export const TOPICS = topicsFor('ja').map((t) => t.id);
