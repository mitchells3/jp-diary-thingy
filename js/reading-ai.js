// js/reading-ai.js — 多読 graded reading (Reading agent). Vanilla ES module, no deps; runs in browser + Node.
// ONE text-only Gemini call per text: a short, natural Japanese text in a chosen genre, built mostly from words the
// learner knows (~95% coverage) plus a few recently learned target words / grammar points, tokenised word by word so
// the reader can show furigana and tap-to-gloss. Strictly validated: anything unusable → AIError('bad_response').
// Transport = ai.js generateJson (model fallback, quota cool-downs, schema/thinking fallback, JSON repair, abort,
// key in the x-goog-api-key header only). See CONTRACT.md "v7".

import { AIError, generateJson, toNumber, asText, asArray, isObj } from './ai.js';
import { levelProfile } from './level.js';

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

export const READING_KINDS = ['story', 'diary', 'dialogue', 'notice', 'message'];
export const READING_LENGTHS = ['short', 'medium'];

/** Genre info (UI + prompt). */
export const KIND_INFO = {
  story: { ja: '物語', en: 'Short story', prompt: 'a short story about a typical person (not the learner), plain form (だ／た) narrative like a graded reader, with a little dialogue in 「」 if it fits' },
  diary: { ja: '日記', en: 'Diary', prompt: 'a diary / blog entry written by a Japanese person about their day, first person, plain form (だ／た), relaxed written style as people really write diaries' },
  dialogue: { ja: '会話', en: 'Conversation', prompt: 'a conversation between two people (friends, or a customer and staff), one turn per paragraph, each turn starting with the speaker\'s name and "：" (e.g. "ゆき：…"); exactly how natives really talk in that relationship — casual contractions between friends, real keigo from staff' },
  notice: { ja: 'お知らせ', en: 'Notice / sign', prompt: 'a real-world written notice: a shop, station, apartment building, school or event announcement (お知らせ) in the polite written style used on real notices, with a heading line' },
  message: { ja: 'メッセージ', en: 'Messages', prompt: 'a LINE chat between two friends, one message per paragraph, each starting with the sender\'s name and "：" — natural casual texting (contractions, dropped particles, よね／じゃん／〜てる), no emoji' },
};

export const LENGTH_INFO = {
  short: { en: 'Short', desc: '≈ 1 min', chars: [120, 520], target: '150–250 Japanese characters', paragraphs: [1, 4], msgParagraphs: [3, 10] },
  medium: { en: 'Medium', desc: '≈ 3 min', chars: [260, 1100], target: '350–550 Japanese characters', paragraphs: [2, 6], msgParagraphs: [5, 16] },
};

const JA_RE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
const JA_G = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu;
const HAN_RE = /\p{Script=Han}/u;
const KANA_ONLY_RE = /^[\p{Script=Hiragana}\p{Script=Katakana}ー・]+$/u;
const hasJa = (s) => JA_RE.test(String(s ?? ''));
const jaCount = (s) => (String(s ?? '').match(JA_G) || []).length;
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
    questions: { type: 'array', minItems: 2, maxItems: 3, items: MCQ },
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
1. Genre: ${KIND_INFO[k].prompt}. Length: ${L.target}${k === 'message' || k === 'dialogue' ? ', as several short paragraphs (one turn / message each)' : `, in ${L.paragraphs[0]}–${L.paragraphs[1]} paragraphs`}.
2. SOUND NATIVE: write exactly what a native Japanese person would really write in that genre and situation — natural word choice, natural register, nothing translated from English, no textbook stiffness. Casual texts use the contractions and endings people really use; notices use real notice style.
3. Coverage: about 95% of the words must be words the learner already knows — the KNOWN list below plus ${P.knownWords}. At most ${P.newWordsMax} new words; mark each with isNew true and give its gloss. Grammar and sentence length: ${P.rank <= 2 ? `simple ${P.level} grammar, short sentences` : `natural for ${P.level}`}. Kanji: ${P.rank <= 2 ? `use kanji only for words a ${P.level} learner meets in kanji (basic ones like 日本, 学校, 行く); write other words in kana — the app shows furigana from your readings` : P.rank >= 4 ? `write as a native would (normal kanji use for ${P.level}); the app shows furigana from your readings` : `use kanji the way a native would for ${P.level}-level words; write rarer words in kana or give their reading`}.
4. Use EVERY target word below at least once, naturally (any conjugated form), and set its wordId on that token. Use the grammar points below naturally if they fit (list the ones you used in usedGrammar). Never force something unnatural.
5. Tokens: split each paragraph into words, in order, so that joining all token.text gives the paragraph text exactly (no spaces between Japanese words). Particles and punctuation are separate tokens. reading: hiragana for every token that contains kanji (whole token, including okurigana, e.g. 食べた → たべた), and ONLY for tokens with kanji. gloss: a short English meaning for content words (nouns, verbs, adjectives, adverbs, set phrases) — always for new words; base: dictionary form for conjugated verbs/adjectives; wordId: the list id when the token is a listed word.
6. Topic: make it about something useful for the learner's goals/topics below. Never invent facts about the learner — write about other people or typical situations.
7. questions: 2–3 English multiple-choice comprehension questions (3–4 options, exactly one correct) that need the text to answer — main idea first, then details. why quotes the Japanese that gives the answer.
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
  return { prompt, options, answer, why: clip(q.why, 400) };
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
    const ptext = toks.map((t) => t.text).join('').trim();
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
  if (latin > nonSpace.length * 0.08) throw bad('Reading: too much non-Japanese text');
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
  const questions = asArray(raw.questions).map(normaliseQuestion).filter(Boolean).slice(0, 3);
  if (questions.length < 2) throw bad('Reading: fewer than 2 valid questions');
  const title = clip(raw.title, 60);
  if (!hasJa(title)) throw bad('Reading: no Japanese title');
  let en = clip(raw.en, 4000);
  if (!en) en = paragraphsEn.filter(Boolean).join('\n\n');
  if (!en || jaCount(en) > en.length * 0.3) throw bad('Reading: translation missing');
  const newWords = flat.filter((t) => t.isNew).length;
  return {
    title, titleEn: clip(raw.titleEn, 100), kind: k, length: L === LENGTH_INFO.medium ? 'medium' : 'short',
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
      timeoutMs: readingConfig.timeoutMs, maxOutputTokens: readingConfig.maxTokens, maxModels: readingConfig.maxModels,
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
  const END = /[。！？!?]$/, OPEN = /^[「『（(]+$/, CLOSE = /^[」』）)]+$/;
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
