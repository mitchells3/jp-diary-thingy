// js/content/index.js — static, reviewed lesson content (授業 Lessons). See CONTRACT.md "v4: 授業 Lessons".
// Content lives in per-language files; Korean (TOPIK order) slots in later and returns [] until then.
import { JA_GRAMMAR } from './ja-grammar.js';
import { JA_VOCAB } from './ja-vocab.js';
import { JA_GRAMMAR_2 } from './ja-grammar-2.js';
import { JA_GRAMMAR_3 } from './ja-grammar-3.js';
import { JA_VOCAB_2 } from './ja-vocab-2.js';
import { JA_VOCAB_3 } from './ja-vocab-3.js';

export const GOALS = {
  travel: { ja: '旅行', en: 'Travel', desc: 'Hotels, restaurants, shopping, transport, sightseeing and problems — plus the keigo staff use with you' },
  friends: { ja: '友だち', en: 'Friends & daily life', desc: 'Casual talk, plans, feelings, home and social media' },
  jlpt: { ja: '学校', en: 'JLPT / exams', desc: 'Core words for your JLPT level that come up in reading, listening and real life' },
  work: { ja: '仕事', en: 'Part-time work', desc: 'Keigo you say to customers, on the phone and to your manager' },
};

const GRAMMAR = { ja: [...JA_GRAMMAR, ...JA_GRAMMAR_2, ...JA_GRAMMAR_3].sort((a, b) => a.order - b.order) };
const VOCAB = { ja: [...JA_VOCAB, ...JA_VOCAB_2, ...JA_VOCAB_3] };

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
