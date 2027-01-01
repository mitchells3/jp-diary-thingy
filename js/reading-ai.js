// js/reading-ai.js — 多読 graded reading (Reading agent). Vanilla ES module, no deps; runs in browser + Node.
// ONE text-only Gemini call per text: a short, natural Japanese text in a chosen genre, built mostly from words the
// learner knows (~95% coverage) plus a few recently learned target words / grammar points, tokenised word by word so
// the reader can show furigana and tap-to-gloss. Strictly validated: anything unusable → AIError('bad_response').
// Transport = ai.js generateJson (model fallback, quota cool-downs, schema/thinking fallback, JSON repair, abort,
// key in the x-goog-api-key header only). See CONTRACT.md "v7".

import { AIError, generateJson, toNumber, asText, asArray, isObj } from './ai.js';
import { levelProfile } from './level.js';
import { activeLang, hasStudyText, studyCharCount } from './lang.js';

export { AIError };

/** Tunables (tests may shrink them). Token caps include 'low' thinking. */
export const readingConfig = {
  timeoutMs: 75000,
  maxTokens: 16384,
  maxModels: 3,
  maxKnownWords: 160,   // known words listed in the prompt
  maxTargets: 6,
  maxGrammar: 3,
};

export const READING_KINDS = ['story', 'diary', 'dialogue', 'notice', 'message', 'news', 'editorial'];
/** v8 Wave 3: the daily read rotates through the everyday genres only (no editorial for a beginner's daily read). */
export const DAILY_KINDS = ['story', 'diary', 'dialogue', 'notice', 'message'];
export const READING_LENGTHS = ['short', 'medium', 'long'];
/** v8 Wave 3: JLPT 読解 question types (news / editorial / long reads, paste-your-own and exam mode). */
export const QUESTION_TYPES = ['main', 'claim', 'reference', 'detail', 'reason', 'vocab'];
export const QUESTION_TYPE_INFO = {
  main: { ja: '主旨', en: 'Main idea' }, claim: { ja: '筆者の主張', en: 'Writer’s claim' },
  reference: { ja: '指示語', en: 'Reference word (それ・この…)' }, detail: { ja: '内容理解', en: 'Detail' },
  reason: { ja: '理由', en: 'Reason' }, vocab: { ja: '語句', en: 'Word in context' },
};

/** Genre info (UI + prompt). */
export const KIND_INFO = {
  story: { ja: '物語', en: 'Short story', prompt: 'a short story about a typical person (not the learner), plain form (だ／た) narrative like a graded reader, with a little dialogue in 「」 if it fits' },
  diary: { ja: '日記', en: 'Diary', prompt: 'a diary / blog entry written by a Japanese person about their day, first person, plain form (だ／た), relaxed written style as people really write diaries' },
  dialogue: { ja: '会話', en: 'Conversation', prompt: 'a conversation between two people (friends, or a customer and staff), one turn per paragraph, each turn starting with the speaker\'s name and "：" (e.g. "ゆき：…"); exactly how natives really talk in that relationship — casual contractions between friends, real keigo from staff' },
  notice: { ja: 'お知らせ', en: 'Notice / sign', prompt: 'a real-world written notice: a shop, station, apartment building, school or event announcement (お知らせ) in the polite written style used on real notices, with a heading line' },
  message: { ja: 'メッセージ', en: 'Messages', prompt: 'a LINE chat between two friends, one message per paragraph, each starting with the sender\'s name and "：" — natural casual texting (contractions, dropped particles, よね／じゃん／〜てる), no emoji' },
  // v8 Wave 3: original news / editorial-style passages (never a real article — invented events, people and places)
  news: { ja: 'ニュース', en: 'News article', prompt: 'an ORIGINAL news-style article (newspaper / web news style: である／だ or です／ます as real news sites use it, a headline-like title, the key facts first, then background and a quote from an invented person). Invent the event, places, organisations and people — never retell or copy a real article, never use real people\'s names, never state invented numbers as real statistics about a real country (say 「ある調査では」 or use an invented town)' },
  editorial: { ja: '社説・コラム', en: 'Editorial / column', prompt: 'an ORIGINAL editorial or opinion column (社説／コラム style: plain である／だ form, the writer states a clear position, gives reasons and a counter-argument, and concludes). Original text about a general social topic — never copy or paraphrase a real column, no real people\'s names, no real statistics presented as fact' },
};

/** Korean mode: what each genre means for a beginner's Korean text. */
const KO_KIND_PROMPT = {
  story: 'a short, simple story about a typical person in Korea (not the learner), in 해요체 or plain 다-style, short sentences',
  diary: 'a short diary entry by a Korean person about their day, first person, simple past tense (-았/었다 or -았/었어요)',
  dialogue: 'a conversation between two people (friends in 반말, or a customer and staff in 해요체), one turn per paragraph, each turn starting with the speaker\'s name and "：" (e.g. "지민：…")',
  notice: 'a short real-world notice: a shop, station, apartment building or school announcement (안내문) in the polite style real Korean notices use, with a heading line',
  message: 'a KakaoTalk chat between two friends, one message per paragraph, each starting with the sender\'s name and "：", natural casual 반말, no emoji',
  news: 'an ORIGINAL, very simple news-style text with invented people and places, easy words and short sentences',
  editorial: 'an ORIGINAL, very simple opinion text: one clear opinion and two reasons, short sentences',
};
const kindPrompt = (k) => (isKo() && KO_KIND_PROMPT[k]) || KIND_INFO[k].prompt;

export const LENGTH_INFO = {
  short: { en: 'Short', desc: '≈ 1 min', chars: [120, 520], target: '150–250 Japanese characters', paragraphs: [1, 4], msgParagraphs: [3, 10] },
  medium: { en: 'Medium', desc: '≈ 3 min', chars: [260, 1100], target: '350–550 Japanese characters', paragraphs: [2, 6], msgParagraphs: [5, 16] },
  long: { en: 'Long', desc: '≈ 6 min · 読解', chars: [520, 2200], target: '700–1000 Japanese characters', paragraphs: [3, 9], msgParagraphs: [8, 24] },
};

/** Pure. Does this read get JLPT 読解-style questions (main idea, 筆者の主張, reference words)? */
export const dokkaiStyle = (kind, length) => length === 'long' || kind === 'news' || kind === 'editorial';

const HAN_RE = /\p{Script=Han}/u;
const KANA_ONLY_RE = /^[\p{Script=Hiragana}\p{Script=Katakana}ー・]+$/u;
const hasJa = (s) => hasStudyText(s);      // the study language: Japanese, or Hangul in Korean mode
const jaCount = (s) => studyCharCount(s);
const isKo = () => activeLang() === 'ko';
const LANG_EN = () => (isKo() ? 'Korean' : 'Japanese');
const clip = (v, n) => asText(v).slice(0, n).trim();
const S = (description) => ({ type: 'string', description });
const bad = (msg) => new AIError('bad_response', msg);
const bool = (v) => v === true || v === 'true';
/** katakana → hiragana */
const hira = (s) => String(s ?? '').replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

// ---------------------------------------------------------------------------------------------------------------
// Schema + prompt
// ---------------------------------------------------------------------------------------------------------------

const MCQ = {
  type: 'object',
  properties: {
    prompt: S('A comprehension question in plain English.'),
    options: { type: 'array', minItems: 3, maxItems: 4, items: S('An English answer option; all distinct and plausible.') },
    answer: { type: 'integer', description: '0-based index of the correct option.' },
    why: S('One short English sentence quoting the Japanese words that give the answer.'),
    type: { type: 'string', enum: ['main', 'claim', 'reference', 'detail', 'reason', 'vocab'], description: 'Question type: main (main idea / 主旨), claim (筆者の主張 — what the writer argues), reference (what a word like 「それ」「この〜」 points to), detail, reason, vocab (meaning of a word / phrase in context).' },
  },
  required: ['prompt', 'options', 'answer', 'why'],
};

export const READING_SCHEMA = {
  type: 'object',
  properties: {
    title: S('Short Japanese title of the text.'),
    titleEn: S('The title in English.'),
    paragraphs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tokens: {
            type: 'array',
            description: 'The paragraph split into words, in order. Concatenating every token.text must give the paragraph exactly. Punctuation is its own token.',
            items: {
              type: 'object',
              properties: {
                text: S('One word as written in the text (a verb with its endings, a noun, a particle, or one punctuation mark).'),
                reading: S('Hiragana reading of the token — ONLY when the token contains kanji. Kana only, no kanji.'),
                base: S('Dictionary form if the token is a conjugated verb/adjective (e.g. 預けて → 預ける). Omit otherwise.'),
                gloss: S('Short English meaning (≤ 5 words) for content words. REQUIRED for every word marked new.'),
                isNew: { type: 'boolean', description: 'true if the learner probably does not know this word yet (not in the known list, above their JLPT level).' },
                written: { type: 'boolean', description: 'true if the word is mainly written / formal and not used in casual talk.' },
                wordId: S('The id from the TARGET or KNOWN word list if this token is that word (any conjugated form). Omit otherwise.'),
              },
              required: ['text'],
            },
          },
          en: S('Natural English translation of this paragraph.'),
        },
        required: ['tokens', 'en'],
      },
    },
    questions: { type: 'array', minItems: 2, maxItems: 5, items: MCQ },
    usedGrammar: { type: 'array', items: S('id of a grammar point from the list that the text really uses.') },
  },
  required: ['title', 'titleEn', 'paragraphs', 'questions'],
};

const wordLine = (w) => `${clip(w.id, 60)}: ${clip(w.word, 30)}${w.reading && w.reading !== w.word ? `（${clip(w.reading, 30)}）` : ''} = ${clip(w.meaning, 60)}`;

/** Pure. { system, user } for generateReading. */
export function buildReadingPrompt({ level = 'N3', goals = [], topics = [], knownWords = [], targetWords = [], grammarPoints = [], kind = 'story', length = 'short' } = {}) {
  const P = levelProfile(level);
  const k = KIND_INFO[kind] ? kind : 'story';
  const L = LENGTH_INFO[length] ? LENGTH_INFO[length] : LENGTH_INFO.short;
  const system = `You write graded reading (多読) texts for an adult native English speaker learning Japanese at JLPT ${P.level} (${P.label}). Return ONE JSON object matching the schema.
Rules:
1. Genre: ${kindPrompt(k)}. Length: ${L.target}${k === 'message' || k === 'dialogue' ? ', as several short paragraphs (one turn / message each)' : `, in ${L.paragraphs[0]}–${L.paragraphs[1]} paragraphs`}.
2. SOUND NATIVE: write exactly what a native Japanese person would really write in that genre and situation — natural word choice, natural register, nothing translated from English, no textbook stiffness. Casual texts use the contractions and endings people really use; notices use real notice style.
3. Coverage: about 95% of the words must be words the learner already knows — the KNOWN list below plus ${P.knownWords}. At most ${P.newWordsMax} new words; mark each with isNew true and give its gloss. Grammar and sentence length: ${P.rank <= 2 ? `simple ${P.level} grammar, short sentences` : `natural for ${P.level}`}. Kanji: ${P.rank <= 2 ? `use kanji only for words a ${P.level} learner meets in kanji (basic ones like 日本, 学校, 行く); write other words in kana — the app shows furigana from your readings` : P.rank >= 4 ? `write as a native would (normal kanji use for ${P.level}); the app shows furigana from your readings` : `use kanji the way a native would for ${P.level}-level words; write rarer words in kana or give their reading`}.
4. Use EVERY target word below at least once, naturally (any conjugated form), and set its wordId on that token. Use the grammar points below naturally if they fit (list the ones you used in usedGrammar). Never force something unnatural.
5. Tokens: split each paragraph into words, in order, so that joining all token.text gives the paragraph text exactly (no spaces between Japanese words). Particles and punctuation are separate tokens. reading: hiragana for every token that contains kanji (whole token, including okurigana, e.g. 食べた → たべた), and ONLY for tokens with kanji. gloss: a short English meaning for content words (nouns, verbs, adjectives, adverbs, set phrases) — always for new words; base: dictionary form for conjugated verbs/adjectives; wordId: the list id when the token is a listed word.
6. Topic: make it about something useful for the learner's goals/topics below. Never invent facts about the learner — write about other people or typical situations.
7. ${dokkaiStyle(k, length) ? `questions: 3–4 JLPT 読解-style multiple-choice questions (4 options, exactly one correct) that need the text to answer${P.rank >= 3 ? ', written in natural Japanese at the learner\'s level as on the JLPT (e.g. 「筆者の言いたいことは何か。」「それ」とは何を指しているか。」), options in Japanese too' : ', written in simple English (the learner is a beginner)'}: one main-idea question (type main${k === 'editorial' ? ', or claim for what the writer argues' : ''}), at least one reference-word question (type reference: what a word such as 「それ」「この問題」「そうした〜」 in the text points to — quote it), and detail / reason questions. Distractors must be plausible misreadings, not nonsense. why: one short English sentence quoting the Japanese that gives the answer. Set type on every question.` : 'questions: 2–3 English multiple-choice comprehension questions (3–4 options, exactly one correct) that need the text to answer — main idea first, then details. why quotes the Japanese that gives the answer.'}
8. Each paragraph's en: a natural English translation.`;
  const tw = asArray(targetWords).filter((w) => isObj(w) && w.id && w.word).slice(0, readingConfig.maxTargets);
  const kw = asArray(knownWords).map((w) => (isObj(w) ? w : { word: w })).filter((w) => w.word).slice(0, readingConfig.maxKnownWords);
  const gp = asArray(grammarPoints).filter((g) => isObj(g) && g.id && g.title).slice(0, readingConfig.maxGrammar);
  const g = asArray(goals).map((x) => clip(isObj(x) ? (x.en || x.id) : x, 40)).filter(Boolean).slice(0, 6);
  const t = asArray(topics).map((x) => clip(x, 40)).filter(Boolean).slice(0, 6);
  const user = [
    `Genre: ${k} (${KIND_INFO[k].en}). Length: ${L.en.toLowerCase()} (${L.target}).`,
    `Learner goals: ${g.join(', ') || 'everyday Japanese'}${t.length ? `; topics they like: ${t.join(', ')}` : ''}.`,
    tw.length ? `TARGET words (recently learned — use every one, set wordId):\n${tw.map(wordLine).join('\n')}` : 'TARGET words: none.',
    gp.length ? `Grammar points (recently learned — use naturally if they fit):\n${gp.map((x) => `${clip(x.id, 60)}: ${clip(x.title, 40)} = ${clip(x.meaning, 80)}`).join('\n')}` : '',
    kw.length ? `KNOWN words (id: word = meaning; the learner also knows ${P.knownWords}):\n${kw.map((w) => (w.id ? wordLine(w) : clip(w.word, 30))).join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
  return { system, user };
}

// ---------------------------------------------------------------------------------------------------------------
// Validation (pure)
// ---------------------------------------------------------------------------------------------------------------

/** Pure. Kana-only reading that plausibly belongs to the token (okurigana / trailing kana must match). */
export function validReading(text, reading) {
  const r = String(reading ?? '').trim();
  if (!r || !KANA_ONLY_RE.test(r)) return false;
  const t = String(text ?? '');
  if (!HAN_RE.test(t)) return false;
  // The token's leading / trailing kana (e.g. お茶, 食べた) must also start / end the reading.
  const tail = (t.match(/[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u) || [''])[0];
  const head = (t.match(/^[\p{Script=Hiragana}\p{Script=Katakana}ー]+/u) || [''])[0];
  const hr = hira(r);
  if (tail && !hr.endsWith(hira(tail))) return false;
  if (head && !hr.startsWith(hira(head))) return false;
  const kanji = (t.match(/\p{Script=Han}/gu) || []).length;
  return hr.length - hira(tail).length - hira(head).length >= kanji;
}

/** Pure. Is this word (bank item { id, word, reading }) present in the text/tokens (any conjugated form)? */
export function wordPresent(w, fullText, tokens = []) {
  if (!w) return false;
  if (tokens.some((t) => t.wordId === w.id)) return true;
  const word = String(w.word || '').trim();
  const text = String(fullText || '');
  if (!word) return false;
  if (text.includes(word)) return true;
  if (asArray(w.forms).some((f) => f && text.includes(f))) return true; // Korean items list their conjugated forms
  if (w.reading && jaCount(w.reading) >= 3 && text.includes(w.reading)) return true;
  // Conjugated verbs / i-adjectives: the stem (word minus its last kana) when it still has kanji: 預ける → 預け.
  const stem = /(する|な)$/.test(word) ? word.replace(/(する|な)$/, '') : /[うくぐすつぬぶむるい]$/.test(word) ? word.slice(0, -1) : word;
  return stem.length >= 1 && stem !== word && HAN_RE.test(stem) && text.includes(stem);
}

/** Pure. MCQ → { prompt, options, answer, why } or null. */
export function normaliseQuestion(q) {
  if (!isObj(q)) return null;
  const prompt = clip(q.prompt, 300);
  const options = asArray(q.options).map((o) => clip(o, 200));
  const answer = toNumber(q.answer);
  if (!prompt || options.length < 2 || options.length > 5 || options.some((o) => !o)) return null;
  if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) return null;
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return null;
  const type = QUESTION_TYPES.includes(q.type) ? q.type : null;
  return { prompt, options, answer, why: clip(q.why, 400), ...(type ? { type } : {}) };
}

/** Korean tokens: a space stuck to a word becomes its own token, so taps and word matches see the bare word. */
export function splitSpaces(toks) {
  return toks.flatMap((t) => {
    const m = t.text.match(/^(\s*)(\S[\s\S]*\S|\S)(\s*)$/);
    if (!m || (!m[1] && !m[3])) return [t];
    return [m[1] && { text: ' ' }, { ...t, text: m[2] }, m[3] && { text: ' ' }].filter(Boolean);
  });
}
/** Tokens of a tapped sentence get the sentence's own spaces back when Gemini left them out. */
function respace(tokens, sentence) {
  const out = [];
  let i = 0;
  const gap = () => { let sp = false; while (/\s/.test(sentence[i] || '')) { i++; sp = true; } if (sp && out.length) out.push({ text: ' ' }); };
  for (const t of splitSpaces(tokens)) {
    if (!t.text.trim()) continue;
    gap();
    out.push(t);
    for (const ch of t.text) { if (/\s/.test(ch)) continue; while (/\s/.test(sentence[i] || '')) i++; i += ch.length; }
  }
  return out;
}

function grammarUsed(point, text) {
  for (const src of asArray(point?.detect?.uses)) {
    try { if (new RegExp(String(src)).test(text)) return true; } catch { /* bad regex: skip */ }
  }
  if (!asArray(point?.detect?.uses).length) {
    const lit = asText(point?.title).replace(/[〜~～…・\s]/g, '');
    return !!lit && text.includes(lit);
  }
  return false;
}

/**
 * Pure. Validates + cleans a generateReading response. Throws AIError('bad_response') when unusable.
 * @returns {{ title, titleEn, kind, length, paragraphs: object[][], paragraphsEn: string[], en, questions, used:{words, grammar}, stats }}
 */
export function validateReading(raw, { kind = 'story', length = 'short', targetWords = [], knownWords = [], grammarPoints = [] } = {}) {
  if (!isObj(raw)) throw bad('Reading: not an object');
  const k = KIND_INFO[kind] ? kind : 'story';
  const L = LENGTH_INFO[length] ? LENGTH_INFO[length] : LENGTH_INFO.short;
  const ids = new Set([...asArray(targetWords), ...asArray(knownWords)].filter((w) => isObj(w) && w.id).map((w) => String(w.id)));
  const paragraphs = [];
  const paragraphsEn = [];
  let tokenCount = 0, jaTokenCount = 0, kanjiTokens = 0, readTokens = 0, longTokens = 0;
  for (const p of asArray(raw.paragraphs)) {
    const rawTokens = Array.isArray(p) ? p : asArray(p?.tokens);
    const toks = [];
    for (const t of rawTokens) {
      if (!isObj(t) && typeof t !== 'string') continue;
      const text = String(isObj(t) ? (t.text ?? '') : t).replace(/[\r\n]+/g, '');
      if (!text) continue;
      if (text.length > 24) longTokens++;
      const out = { text };
      if (isObj(t)) {
        const reading = asText(t.reading);
        if (validReading(text, reading)) out.reading = reading;
        const gloss = clip(t.gloss, 80);
        if (gloss && !hasJa(gloss)) out.gloss = gloss;
        const base = clip(t.base, 30);
        if (base && base !== text && hasJa(base)) out.base = base;
        if (bool(t.isNew)) out.isNew = true;
        if (bool(t.written)) out.written = true;
        const wid = asText(t.wordId);
        if (wid && ids.has(wid)) out.wordId = wid;
      }
      toks.push(out);
      tokenCount++;
      if (hasJa(text)) jaTokenCount++;
      if (HAN_RE.test(text)) { kanjiTokens++; if (out.reading) readTokens++; }
    }
    if (isKo()) toks.splice(0, toks.length, ...splitSpaces(toks));
    const ptext = toks.map((t) => t.text).join('').trim();
    if (isKo() && ptext.length > 15 && !/\s/.test(ptext)) throw bad('Reading: the Korean text has no spaces');
    if (!ptext || !hasJa(ptext)) continue;
    paragraphs.push(toks);
    paragraphsEn.push(clip(isObj(p) ? p.en : '', 1500));
  }
  if (!paragraphs.length) throw bad('Reading: no paragraphs');
  const fullText = paragraphs.map((ts) => ts.map((t) => t.text).join('')).join('\n');
  const chars = jaCount(fullText);
  const [minC, maxC] = L.chars;
  if (chars < minC * 0.8 || chars > maxC * 1.25) throw bad(`Reading: ${chars} Japanese characters for a ${length} text`);
  const [minP, maxP] = (k === 'message' || k === 'dialogue') ? L.msgParagraphs : L.paragraphs;
  if (paragraphs.length < minP || paragraphs.length > maxP + 2) throw bad(`Reading: ${paragraphs.length} paragraphs`);
  // Sensible text: really Japanese, really tokenised.
  const nonSpace = fullText.replace(/\s/g, '');
  const latin = (nonSpace.match(/[A-Za-z]/g) || []).length;
  if (latin > nonSpace.length * 0.08) throw bad(`Reading: too much non-${LANG_EN()} text`);
  if (longTokens > 0 && longTokens > tokenCount * 0.05) throw bad('Reading: the text is not split into words');
  if (jaTokenCount < chars / 6) throw bad('Reading: the text is not split into words');
  if (kanjiTokens && readTokens < kanjiTokens * 0.8) throw bad('Reading: readings missing for words with kanji');
  // New words need glosses.
  for (const ts of paragraphs) for (const t of ts) if (t.isNew && !t.gloss) delete t.isNew;
  // Target words: verify each one is really there.
  const tw = asArray(targetWords).filter((w) => isObj(w) && w.id && w.word);
  const flat = paragraphs.flat();
  const usedWords = tw.filter((w) => wordPresent(w, fullText, flat)).map((w) => String(w.id));
  if (tw.length && usedWords.length < Math.ceil(tw.length / 2)) throw bad(`Reading: only ${usedWords.length} of ${tw.length} target words used`);
  // Tag target tokens the model forgot to mark (exact or stem match on a single token).
  for (const w of tw) {
    if (!usedWords.includes(String(w.id)) || flat.some((t) => t.wordId === w.id)) continue;
    const stem = /[うくぐすつぬぶむるい]$/.test(w.word) ? w.word.slice(0, -1) : w.word;
    const hit = flat.find((t) => !t.wordId && (t.text === w.word || t.base === w.word || (HAN_RE.test(stem) && t.text.startsWith(stem))));
    if (hit) hit.wordId = String(w.id);
  }
  const usedGrammar = asArray(grammarPoints).filter((g) => isObj(g) && g.id && grammarUsed(g, fullText)).map((g) => String(g.id));
  const questions = asArray(raw.questions).map(normaliseQuestion).filter(Boolean).slice(0, dokkaiStyle(k, length) ? 5 : 3);
  if (questions.length < 2) throw bad('Reading: fewer than 2 valid questions');
  const title = clip(raw.title, 60);
  if (!hasJa(title)) throw bad(`Reading: no ${LANG_EN()} title`);
  let en = clip(raw.en, 4000);
  if (!en) en = paragraphsEn.filter(Boolean).join('\n\n');
  if (!en || jaCount(en) > en.length * 0.3) throw bad('Reading: translation missing');
  const newWords = flat.filter((t) => t.isNew).length;
  return {
    title, titleEn: clip(raw.titleEn, 100), kind: k, length: L === LENGTH_INFO.long ? 'long' : L === LENGTH_INFO.medium ? 'medium' : 'short',
    paragraphs, paragraphsEn, en, questions,
    used: { words: usedWords, grammar: usedGrammar },
    stats: { chars, tokens: tokenCount, newWords, coverage: jaTokenCount ? Math.round((1 - newWords / jaTokenCount) * 100) : 100 },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// generateReading
// ---------------------------------------------------------------------------------------------------------------

/**
 * One text-only call per text.
 * @returns {Promise<object>} validateReading() result + model
 */
export async function generateReading({
  apiKey, model, level = 'N3', goals = [], topics = [], knownWords = [], targetWords = [], grammarPoints = [],
  kind = 'story', length = 'short', signal, onProgress,
} = {}) {
  const k = READING_KINDS.includes(kind) ? kind : 'story';
  const len = READING_LENGTHS.includes(length) ? length : 'short';
  const tw = asArray(targetWords).slice(0, readingConfig.maxTargets);
  const gp = asArray(grammarPoints).slice(0, readingConfig.maxGrammar);
  const { system, user } = buildReadingPrompt({ level, goals, topics, knownWords, targetWords: tw, grammarPoints: gp, kind: k, length: len });
  let data, used;
  try {
    ({ data, model: used } = await generateJson({
      apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: READING_SCHEMA,
      timeoutMs: len === 'long' ? readingConfig.timeoutMs * 1.6 : readingConfig.timeoutMs,
      maxOutputTokens: len === 'long' ? readingConfig.maxTokens * 2 : readingConfig.maxTokens, maxModels: readingConfig.maxModels,
      what: 'a tokenised Japanese graded-reading text with questions',
    }));
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (signal?.aborted || err?.name === 'AbortError') throw new AIError('aborted', 'Aborted', { cause: err });
    throw new AIError('bad_response', String(err?.message || err), { cause: err });
  }
  return { ...validateReading(data, { kind: k, length: len, targetWords: tw, knownWords, grammarPoints: gp }), model: used };
}

// ---------------------------------------------------------------------------------------------------------------
// Pure helpers for the reader
// ---------------------------------------------------------------------------------------------------------------

/** Pure. Paragraph token list → sentences [{ start, end (token indexes, end exclusive), text }]. */
export function sentencesOf(tokens) {
  const out = [];
  const ts = asArray(tokens);
  let start = 0, depth = 0;
  const END = isKo() ? /[.。！？!?]$/ : /[。！？!?]$/, OPEN = /^[「『（(]+$/, CLOSE = /^[」』）)]+$/;
  const QUOTE_TAIL = /^(と|って|っ|とか|という|て)/;
  for (let i = 0; i < ts.length; i++) {
    const tx = String(ts[i]?.text || '');
    const next = String(ts[i + 1]?.text || '');
    if (OPEN.test(tx)) depth++;
    let cut = false;
    if (CLOSE.test(tx)) {
      depth = Math.max(0, depth - 1);
      cut = depth === 0 && END.test(String(ts[i - 1]?.text || '')) && !QUOTE_TAIL.test(next) && !CLOSE.test(next);
    } else if (depth === 0 && END.test(tx) && !END.test(next) && !CLOSE.test(next)) cut = true;
    if (cut || i === ts.length - 1) {
      const text = ts.slice(start, i + 1).map((x) => x.text).join('').trim();
      if (text) out.push({ start, end: i + 1, text });
      start = i + 1;
    }
  }
  return out;
}

/**
 * Pure. Splits a token into ruby parts so furigana sits over the kanji only: 食べた/たべた → [{text:'食',rt:'た'},{text:'べた'}].
 * Falls back to one part over the whole token when the kana around the kanji don't line up with the reading.
 */
export function rubyParts(text, reading) {
  const t = String(text ?? ''), r = String(reading ?? '');
  if (!r || !HAN_RE.test(t)) return [{ text: t }];
  const head = (t.match(/^[\p{Script=Hiragana}\p{Script=Katakana}ー]+/u) || [''])[0];
  const tail = (t.match(/[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u) || [''])[0];
  const core = t.slice(head.length, t.length - tail.length);
  const hr = hira(r);
  if (head.length + tail.length >= t.length || !hr.startsWith(hira(head)) || !hr.endsWith(hira(tail))) return [{ text: t, rt: r }];
  const rt = r.slice(head.length, r.length - tail.length);
  if (!rt || /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(core)) return [{ text: t, rt: r }];
  return [head ? { text: head } : null, { text: core, rt }, tail ? { text: tail } : null].filter(Boolean);
}

/** Pure. Does a token count as a "word" the learner can tap (has Japanese, not punctuation)? */
export const isWordToken = (t) => hasJa(t?.text) && !/^[、。！？「」『』（）・…ー〜]+$/.test(String(t?.text || ''));

/** Pure. Should the token show furigana in this mode ('all' | 'new' | 'off')? targetIds = recently learned ids. */
export function showFurigana(t, mode, targetIds = []) {
  if (!t?.reading || mode === 'off') return false;
  if (mode === 'all') return true;
  return !!(t.isNew || (t.wordId && asArray(targetIds).includes(t.wordId)));
}

/** Pure. Japanese char count of a reading (for history display). */
export const readingChars = (r) => jaCount(asArray(r?.paragraphs).map((p) => asArray(p).map((t) => t?.text || '').join('')).join(''));

// ---------------------------------------------------------------------------------------------------------------
// v8 Wave 3 — paste your own text (articles, blog posts, messages)
// The text is split ON-DEVICE (sentences, then words via Intl.Segmenter, with a script-run fallback) and stored only in
// IndexedDB. Only the sentence the learner taps (plus a little context) and, on request, one page for questions are
// sent — to Gemini and nowhere else. Sentence glosses come back tokenised (readings, meanings, a grammar note at the
// learner's level, a natural "say it" version under ai.js CARD_RULE) and are cached on the record.
// ---------------------------------------------------------------------------------------------------------------

export const pasteConfig = {
  maxChars: 30000,       // longer pastes are cut (the learner is told)
  pageChars: 900,        // ≈ one screen-and-a-bit per page; questions are asked per page
  maxSentenceChars: 220, // longer "sentences" (no 。) are cut at 、 or spaces
  glossTimeoutMs: 45000, glossMaxTokens: 4096,
  questionTimeoutMs: 60000, questionMaxTokens: 6144,
  contextChars: 240,
};

const SENT_END = /[。！？!?]/;
/** Korean sentences end in a plain full stop (but not inside 3.5 or an initial). */
const koStop = (p, i) => isKo() && p[i] === '.' && (i + 1 >= p.length || /[\s」』）)】〉》"’”]/.test(p[i + 1]));
const CLOSERS = /[」』）)】〉》"’”]/;

/** Pure. Normalise pasted text: unify newlines, drop control chars / zero-width chars, collapse runs of blank lines. */
export function normalisePaste(raw) {
  return String(raw ?? '').replace(/\r\n?/g, '\n').replace(/[\u200b-\u200d\ufeff]/g, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/[ \t\u3000]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Pure. One paragraph → sentences (keeps closing quotes with their sentence; cuts very long runs at 、 / spaces). */
export function splitSentences(paragraph, max = pasteConfig.maxSentenceChars) {
  const p = String(paragraph ?? '').replace(/\s*\n\s*/g, isKo() ? ' ' : '').trim();
  const out = [];
  let cur = '', depth = 0;
  const OPEN = /[「『（(【〈《]/, CLOSE = /[」』）)】〉》]/;
  for (let i = 0; i < p.length; i++) {
    const ch = p[i];
    cur += ch;
    if (OPEN.test(ch)) depth++;
    else if (CLOSE.test(ch)) depth = Math.max(0, depth - 1);
    if ((SENT_END.test(ch) || koStop(p, i)) && depth === 0) {
      while (i + 1 < p.length && (SENT_END.test(p[i + 1]) || CLOSERS.test(p[i + 1]))) cur += p[++i];
      out.push(cur.trim()); cur = '';
    }
  }
  if (cur.trim()) out.push(cur.trim());
  // Cut over-long sentences (lists, tweets without 。) at the last 、 / space before the limit.
  const res = [];
  for (let s of out) {
    while (s.length > max) {
      let cut = Math.max(s.lastIndexOf('、', max), s.lastIndexOf(' ', max), s.lastIndexOf('，', max));
      if (cut < max * 0.4) cut = max - 1;
      res.push(s.slice(0, cut + 1).trim()); s = s.slice(cut + 1).trim();
    }
    if (s) res.push(s);
  }
  return res.filter(Boolean);
}

const SCRIPT = (ch) => (/\p{Script=Han}|々/u.test(ch) ? 'H' : /\p{Script=Hiragana}/u.test(ch) ? 'h' : /[\p{Script=Katakana}ー]/u.test(ch) ? 'k'
  : /[A-Za-z0-9Ａ-Ｚａ-ｚ０-９]/.test(ch) ? 'a' : /\s/.test(ch) ? 's' : 'p');

/** Pure fallback word split by script runs: kanji + trailing okurigana together, katakana runs, latin runs, punctuation alone. */
export function scriptRuns(sentence) {
  const s = String(sentence ?? '');
  const out = [];
  let cur = '', prev = '';
  for (const ch of s) {
    const t = SCRIPT(ch);
    const join = cur && (t === prev && t !== 'p' && t !== 's' || (prev === 'H' && t === 'h' && cur.length < 6));
    if (join) cur += ch; else { if (cur) out.push(cur); cur = ch; }
    prev = t === 'h' && prev === 'H' ? 'h' : t;
  }
  if (cur) out.push(cur);
  // keep hiragana runs short-ish: split long kana runs at common particles so they stay tappable
  return out.flatMap((w) => (/^\p{Script=Hiragana}{7,}$/u.test(w) ? w.split(/(?<=[はがをにでとも])/u) : [w])).filter((w) => w !== '');
}

const SEG = {};
function defaultSegmenter() {
  const l = activeLang();
  if (SEG[l] !== undefined) return SEG[l];
  try { SEG[l] = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(l, { granularity: 'word' }) : false; } catch { SEG[l] = false; }
  return SEG[l];
}

/**
 * Pure (given a segmenter). Sentence → word tokens [{ text }]. Uses Intl.Segmenter('ja') when available, merging
 * okurigana / verb endings that it splits off (行|われる → 行われる) so a tap shows the whole word; else scriptRuns.
 */
export function segmentWords(sentence, segmenter = defaultSegmenter()) {
  const s = String(sentence ?? '');
  if (!s) return [];
  let parts;
  if (segmenter && typeof segmenter.segment === 'function') {
    try { parts = [...segmenter.segment(s)].map((x) => x.segment); } catch { parts = null; }
  }
  if (!parts) parts = scriptRuns(s);
  const out = [];
  for (const w of parts) {
    if (!w) continue;
    const last = out[out.length - 1];
    // 行|われる, 食べ|ました, 高|かった: a kanji-final token followed by an inflection-looking kana chunk
    if (last && /\p{Script=Han}$/u.test(last.text) && /^(?:[わいうえおかきくけこがぎぐげごさしすせそたちつてとっなにぬねのばびぶべぼまみむめもらりるれろんゃゅょ]{1,4})$/u.test(w)
      && /^(?:われ|れ|る|り|っ|い|う|く|け|か|き|さ|し|す|せ|ま|み|む|め|た|て|ち|つ|ん|ら|ろ|え|げ|ぎ|ぐ|ご|ば|べ|び|ぶ|ぼ|な|ね|わ|お|こ|そ)/u.test(w) && !/^(?:は|が|を|に|で|と|の|も|へ|や|か|から|まで|より)$/u.test(w)) {
      last.text += w; continue;
    }
    out.push({ text: w });
  }
  return out;
}

/**
 * Pure. Pasted text → a reading `text` object the reader understands (paragraphs of word tokens), plus `pages`
 * ([firstParagraph, endParagraph) ranges of ≈ pageChars each) and `sentenceStarts` per paragraph.
 * -> { title, titleEn:'', kind:'paste', length, paragraphs, paragraphsEn:[], en:'', questions:[], used, stats, pages, truncated }
 */
export function buildPasteText(raw, { title = '', segmenter } = {}) {
  let text = normalisePaste(raw);
  const truncated = text.length > pasteConfig.maxChars;
  if (truncated) text = text.slice(0, pasteConfig.maxChars);
  const paras = text.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  const paragraphs = [];
  for (const para of paras) {
    const sentences = splitSentences(para);
    // very long paragraphs (no line breaks) become several paragraphs of ≤ 4 sentences so pages stay balanced
    for (let i = 0; i < sentences.length; i += 4) {
      const toks = sentences.slice(i, i + 4).flatMap((s, k) => [...(k && isKo() ? [{ text: ' ' }] : []), ...segmentWords(s, segmenter)]);
      if (toks.length) paragraphs.push(toks);
    }
  }
  const chars = paragraphs.map((p) => jaCount(p.map((t) => t.text).join('')));
  const pages = [];
  let start = 0, acc = 0;
  chars.forEach((n, i) => {
    acc += Math.max(n, 1);
    if (acc >= pasteConfig.pageChars || i === chars.length - 1) { pages.push([start, i + 1]); start = i + 1; acc = 0; }
  });
  const first = paragraphs[0] ? paragraphs[0].map((t) => t.text).join('') : '';
  const t = clip(title, 80) || clip(splitSentences(first)[0] || first, 40) || '貼り付けた文章';
  const total = chars.reduce((a, b) => a + b, 0);
  return {
    title: t, titleEn: '', kind: 'paste', length: total > 1100 ? 'long' : total > 400 ? 'medium' : 'short',
    paragraphs, paragraphsEn: [], en: '', questions: [], used: { words: [], grammar: [] },
    stats: { chars: total, tokens: paragraphs.reduce((n, p) => n + p.length, 0), newWords: 0, coverage: 0 },
    pages: pages.length ? pages : [[0, paragraphs.length]], truncated,
  };
}

/** Pure. Is the pasted text usable (has enough Japanese)? -> '' | reason */
export function pasteProblem(raw) {
  const t = normalisePaste(raw);
  if (!t) return `Paste some ${LANG_EN()} text first.`;
  const ja = jaCount(t);
  if (ja < 10) return `That doesn’t look like ${LANG_EN()} — paste a ${LANG_EN()} text (at least a sentence or two).`;
  if (ja < t.replace(/\s/g, '').length * 0.3) return `That text is mostly not ${LANG_EN()}. Paste a ${LANG_EN()} text.`;
  return '';
}

export const SENTENCE_SCHEMA = {
  type: 'object',
  properties: {
    translation: S('Natural English translation of the sentence.'),
    tokens: {
      type: 'array',
      description: 'The sentence split into words, in order; joining every text must give the sentence exactly. Punctuation is its own token.',
      items: {
        type: 'object',
        properties: {
          text: S('One word exactly as written.'),
          reading: S('Hiragana reading — ONLY for tokens with kanji.'),
          base: S('Dictionary form for conjugated verbs / adjectives.'),
          gloss: S('Short English meaning in THIS sentence (≤ 6 words) for content words and set phrases.'),
          level: { type: 'string', enum: ['N5', 'N4', 'N3', 'N2', 'N1', 'beyond'], description: 'Rough JLPT level of the word.' },
          written: { type: 'boolean', description: 'true if mainly written / formal (not for casual talk).' },
        },
        required: ['text'],
      },
    },
    grammar: {
      type: 'array', maxItems: 3,
      items: { type: 'object', properties: { pattern: S('The grammar pattern as it appears, e.g. 〜にもかかわらず.'), note: S('One or two sentences explaining it for this learner.') }, required: ['pattern', 'note'] },
    },
    register: { type: 'string', enum: ['casual', 'polite', 'formal', 'written'], description: 'Register of the sentence.' },
    sayIt: {
      type: 'object',
      description: 'How a native would naturally SAY the same idea out loud in conversation (may equal the sentence if it is already natural speech).',
      properties: { ja: S('Natural spoken Japanese.'), en: S('Its English meaning.'), register: { type: 'string', enum: ['casual', 'polite'] }, to: S('Who you would say it to, e.g. "a friend", "your manager".') },
      required: ['ja', 'en', 'register'],
    },
  },
  required: ['translation', 'tokens'],
};

/** Pure. { system, user } for one sentence gloss. */
export function buildSentencePrompt({ sentence, context = '', level = 'N3', cardRule = '' } = {}) {
  const P = levelProfile(level);
  const system = `You explain Japanese sentences from real texts (articles, blogs, messages) to an adult native English speaker learning Japanese at JLPT ${P.level} (${P.label}). Return ONE JSON object matching the schema.
Rules:
1. translation: a natural English translation of THIS sentence only (use the context just to understand it).
2. tokens: split the sentence into words, in order, so joining every text gives the sentence EXACTLY (no spaces added or removed). Particles and punctuation are separate tokens. reading: hiragana for every token containing kanji (whole token, okurigana included), and ONLY for those. gloss: meaning in this sentence for content words and set phrases. base: dictionary form for conjugated verbs / adjectives. level: rough JLPT level. written: true for words mainly used in writing / formal speech.
3. grammar: up to 3 grammar patterns in the sentence that a ${P.level} learner may not know (skip basics below ${P.level}), each with a short, accurate note in ${P.explainJa === 'easy' ? 'clear English' : 'clear English (Japanese terms are fine)'}. Never invent a pattern that isn't there.
4. register: the sentence's register.
5. sayIt: how a native would actually SAY this idea out loud to the person named in "to" (same meaning). If the sentence is written / formal (news, essays, notices), give the natural spoken version a person would use in conversation; if it is already natural speech, repeat it. ${cardRule ? `This follows the app's card rule: ${cardRule.split('SOUND NATIVE:')[1] || cardRule}` : 'It must sound native — no textbook stiffness, casual speech uses real contractions.'}`;
  const ctx = clip(context, pasteConfig.contextChars);
  const user = `${ctx ? `Context (the text around the sentence):\n${ctx}\n\n` : ''}Sentence to explain:\n${clip(sentence, 600)}`;
  return { system, user };
}

/** Pure. Validates a sentence gloss. Tokens are kept only when they rebuild the sentence exactly. Throws on garbage. */
export function validateSentenceGloss(raw, sentence) {
  if (!isObj(raw)) throw bad('Gloss: not an object');
  const translation = clip(raw.translation, 1200);
  if (!translation || jaCount(translation) > translation.length * 0.3) throw bad('Gloss: no translation');
  const want = String(sentence ?? '').replace(/\s/g, '');
  let tokens = [];
  for (const t of asArray(raw.tokens)) {
    if (!isObj(t)) continue;
    const text = String(t.text ?? '').replace(/[\r\n]+/g, '');
    if (!text) continue;
    const out = { text };
    const reading = asText(t.reading);
    if (validReading(text, reading)) out.reading = reading;
    const gloss = clip(t.gloss, 80);
    if (gloss && !hasJa(gloss)) out.gloss = gloss;
    const base = clip(t.base, 30);
    if (base && base !== text && hasJa(base)) out.base = base;
    if (['N5', 'N4', 'N3', 'N2', 'N1', 'beyond'].includes(t.level)) out.level = t.level;
    if (bool(t.written)) out.written = true;
    tokens.push(out);
  }
  const joined = tokens.map((t) => t.text).join('').replace(/\s/g, '');
  const tokensOk = !!tokens.length && joined === want;
  if (!tokensOk) tokens = [];
  else if (isKo()) tokens = respace(tokens, String(sentence ?? '').trim());
  const grammar = asArray(raw.grammar).filter(isObj).map((g) => ({ pattern: clip(g.pattern, 40), note: clip(g.note, 400) }))
    .filter((g) => g.pattern && hasJa(g.pattern) && g.note).slice(0, 3);
  const register = ['casual', 'polite', 'formal', 'written'].includes(raw.register) ? raw.register : '';
  let sayIt = null;
  if (isObj(raw.sayIt)) {
    const ja = clip(raw.sayIt.ja, 300), en = clip(raw.sayIt.en, 300);
    if (ja && hasJa(ja) && en && !hasJa(en)) sayIt = { ja, en, register: raw.sayIt.register === 'casual' ? 'casual' : 'polite', to: clip(raw.sayIt.to, 40) };
  }
  return { translation, tokens, tokensOk, grammar, register, sayIt };
}

/** One text-only call per tapped sentence (cached by the caller). */
export async function glossSentence({ apiKey, model, level = 'N3', sentence, context = '', cardRule = '', signal, onProgress } = {}) {
  if (!hasJa(sentence)) throw bad('Gloss: no Japanese sentence');
  const { system, user } = buildSentencePrompt({ sentence, context, level, cardRule });
  let data, used;
  try {
    ({ data, model: used } = await generateJson({
      apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: SENTENCE_SCHEMA,
      timeoutMs: pasteConfig.glossTimeoutMs, maxOutputTokens: pasteConfig.glossMaxTokens, maxModels: readingConfig.maxModels,
      what: 'a tokenised gloss of one Japanese sentence',
    }));
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (signal?.aborted || err?.name === 'AbortError') throw new AIError('aborted', 'Aborted', { cause: err });
    throw new AIError('bad_response', String(err?.message || err), { cause: err });
  }
  return { ...validateSentenceGloss(data, sentence), model: used };
}

const QUESTIONS_SCHEMA = { type: 'object', properties: { questions: { type: 'array', minItems: 2, maxItems: 4, items: MCQ } }, required: ['questions'] };

/** Pure. { system, user } for comprehension questions on one page of a pasted text. */
export function buildPasteQuestionsPrompt({ text, level = 'N3' } = {}) {
  const P = levelProfile(level);
  const system = `You write JLPT 読解-style comprehension questions about a Japanese text the learner (adult native English speaker, JLPT ${P.level}, ${P.label}) pasted in. Return ONE JSON object matching the schema.
Rules: 3–4 multiple-choice questions (4 options, exactly one correct) answerable ONLY from the text${P.rank >= 3 ? ', written in natural Japanese at the learner’s level as on the JLPT, options in Japanese' : ', written in simple English'}. Include one main-idea question (type main, or claim if the writer argues a point) and, if the text has one, a reference-word question (type reference: what 「それ」「この〜」 etc. point to — quote the word). Others: detail / reason / vocab. Distractors must be plausible misreadings. why: one short English sentence quoting the Japanese that gives the answer. Never quote more than one short sentence of the text in a question.`;
  return { system, user: `Text:\n${clip(text, 4000)}` };
}

export async function generatePasteQuestions({ apiKey, model, level = 'N3', text, signal, onProgress } = {}) {
  if (jaCount(text) < 40) throw bad('Questions: the page is too short');
  const { system, user } = buildPasteQuestionsPrompt({ text, level });
  let data;
  try {
    ({ data } = await generateJson({
      apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: QUESTIONS_SCHEMA,
      timeoutMs: pasteConfig.questionTimeoutMs, maxOutputTokens: pasteConfig.questionMaxTokens, maxModels: readingConfig.maxModels,
      what: 'reading comprehension questions',
    }));
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (signal?.aborted || err?.name === 'AbortError') throw new AIError('aborted', 'Aborted', { cause: err });
    throw new AIError('bad_response', String(err?.message || err), { cause: err });
  }
  const qs = asArray(data?.questions).map(normaliseQuestion).filter(Boolean).slice(0, 4);
  if (qs.length < 2) throw bad('Questions: fewer than 2 valid questions');
  return qs;
}

/** Pure. Page p → its plain text (for questions / Listen). */
export function pageText(text, p) {
  const [a, b] = asArray(text?.pages)[p] || [0, asArray(text?.paragraphs).length];
  return asArray(text?.paragraphs).slice(a, b).map((ts) => asArray(ts).map((t) => t?.text || '').join('')).join('\n');
}

/** Pure. Replace the tokens of one sentence (paragraph p, tokens [start,end)) with Gemini's better tokens. */
export function spliceSentenceTokens(paragraph, start, end, tokens) {
  const ps = asArray(paragraph);
  const old = ps.slice(start, end).map((t) => t.text).join('').replace(/\s/g, '');
  const neu = asArray(tokens).map((t) => t.text).join('').replace(/\s/g, '');
  if (!neu || old !== neu) return null;
  return [...ps.slice(0, start), ...tokens.map((t) => ({ ...t })), ...ps.slice(end)];
}
