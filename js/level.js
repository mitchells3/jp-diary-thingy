// js/level.js — one place that turns the learner's level setting (app.settings.level: N5…N1) into how the AI
// should pitch things: wording of the learner line, which Japanese to explain in, which kanji need a reading,
// what words the learner can be assumed to know. Pure, no DOM; shared by lesson-ai, reading-ai, listening-ai,
// practice-ai, ai.js, lessons-engine and the reader.
//
//   LEVELS                      → ['N5','N4','N3','N2','N1'] (easy → hard)
//   normLevel(level)            → a valid level ('N3' for anything unknown)
//   levelRank(level)            → 1 (N5) … 5 (N1); 0 for unknown
//   levelProfile(level)         → { level, rank, label, explainJa:'easy'|'natural', jaWords, kanjiUpTo, knownWords,
//                                   knownBands:[levels], newWordsMax, furigana:'all'|'new', readings, learner }
//   learnerLine(level)          → "The learner is an adult native English speaker at JLPT N2 (upper intermediate) level."
//   readingsRule(level)         → when to add (kana) readings after kanji in English feedback text
//   levelDistance(item, level)  → 0 at the learner's level or one above, 1 unknown, 2 one below, 3+ further away

import { activeLang } from './lang.js';

export const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

export function normLevel(level) {
  if (activeLang() === 'ko') return 'N5'; // the level setting is the Japanese one; Korean is a beginner track
  const l = String(level || '').trim().toUpperCase();
  return LEVELS.includes(l) ? l : 'N3';
}
export function levelRank(level) {
  const i = LEVELS.indexOf(String(level || '').trim().toUpperCase());
  return i < 0 ? 0 : i + 1;
}

const PROFILES = {
  N5: {
    label: 'beginner', explainJa: 'easy', jaWords: 'only basic N5 words and です/ます, very short sentences',
    kanjiUpTo: 'N5', knownWords: 'basic N5 words (greetings, numbers, time, everyday nouns and verbs)', knownBands: ['N5'],
    newWordsMax: 3, furigana: 'all',
    readings: 'add the kana reading in parentheses after a kanji word unless it is one of the most basic N5 words (日, 人, 今日, 行く, 食べる…), e.g. 練習(れんしゅう) — only the first time the word appears, never twice',
  },
  N4: {
    label: 'upper beginner', explainJa: 'easy', jaWords: 'N5–N4 words, short sentences',
    kanjiUpTo: 'N4', knownWords: 'everyday N5–N4 words', knownBands: ['N5', 'N4'],
    newWordsMax: 4, furigana: 'all',
    readings: 'add the kana reading in parentheses after kanji words above N4, e.g. 経験(けいけん) — only the first time the word appears',
  },
  N3: {
    label: 'intermediate', explainJa: 'easy', jaWords: 'N4–N3 words',
    kanjiUpTo: 'N3', knownWords: 'everyday N5–N4 words', knownBands: ['N5', 'N4'],
    newWordsMax: 5, furigana: 'new',
    readings: 'do not add furigana except for kanji above N3: then put the kana reading in parentheses after the word, e.g. 憂鬱(ゆううつ)',
  },
  N2: {
    label: 'upper intermediate', explainJa: 'natural', jaWords: 'natural everyday Japanese up to N2',
    kanjiUpTo: 'N2', knownWords: 'everyday N5–N3 words', knownBands: ['N5', 'N4', 'N3'],
    newWordsMax: 6, furigana: 'new',
    readings: 'do not add furigana except for kanji words above N2: then put the kana reading in parentheses after the word, e.g. 齟齬(そご)',
  },
  N1: {
    label: 'advanced', explainJa: 'natural', jaWords: 'natural Japanese as a native would explain it',
    kanjiUpTo: 'N1', knownWords: 'everyday words up to N2', knownBands: ['N5', 'N4', 'N3', 'N2'],
    newWordsMax: 6, furigana: 'new',
    readings: 'do not add furigana except for rare words (beyond N1 or outside the jōyō kanji): then put the kana reading in parentheses, e.g. 忖度(そんたく)',
  },
};

export function levelProfile(level) {
  const l = normLevel(level);
  const p = PROFILES[l];
  return { level: l, rank: levelRank(l), ...p, knownBands: p.knownBands.slice(), learner: learnerLine(l) };
}

export function learnerLine(level) {
  const l = normLevel(level);
  return `The learner is an adult native English speaker at JLPT ${l} (${PROFILES[l].label}) level.`;
}

/** Sentence fragment for English feedback text that quotes Japanese. */
export function readingsRule(level) {
  const l = normLevel(level);
  return `At ${l}, ${PROFILES[l].readings}.`;
}

/** How well an item's JLPT tag fits the learner: 0 = at level or one above, 1 = untagged, 2 = one below, 3+ = further. */
export function levelDistance(itemLevel, level) {
  const r = levelRank(itemLevel), me = levelRank(normLevel(level));
  if (!r) return 1;
  const d = r - me;
  if (d === 0 || d === 1) return 0;
  if (d === -1) return 2;
  return 2 + Math.abs(d);
}
