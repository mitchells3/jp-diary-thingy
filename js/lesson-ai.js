// js/lesson-ai.js — 授業 Lessons AI (Lesson-AI agent). Vanilla ES module, no deps; runs in browser + Node.
// Personalisation + checking for grammar lessons and vocab sets, all through the shared Gemini transport in ai.js
// (generateJson: model fallback on 404/429/5xx/timeout, quota cool-downs, one 5xx retry, responseFormat→legacy
// schema fallback, thinking fallback, JSON repair, abort signal, API key in the x-goog-api-key header only).
//   generateGrammarLesson — 1 text call per lesson: personal story + comprehension MCQ + 2–3 extra checks + say prompt
//   checkPretest          — local match first (no request); otherwise 1 cheap text call
//   checkSaid             — 1 call per spoken (inline WAV) or typed answer
//   personaliseWords      — 1 text call: example sentences about the learner's goals/topics
//   checkUseWords         — 1 call per spoken (inline WAV) or typed answer
//   writeUseScenario      — 1 text call (2 if the first scene fails its checks): role-play for the "use them" step
//   localAnswerMatch      — pure answer matcher
// Every model response is validated; anything unusable throws AIError('bad_response') so the app falls back to the
// static content (point.examples / checks / sayPrompts, item.example). See CONTRACT.md "v4: 授業 Lessons".

import {
  AIError, generateJson, blobToBase64, estimateInlineBytes, INLINE_LIMIT_BYTES, toNumber, asText, asArray, isObj,
} from './ai.js';
import { levelProfile, learnerLine, readingsRule, normLevel } from './level.js';

export { AIError };

/** Tunables (tests may shrink them). Token caps include 'low' thinking. */
export const lessonConfig = {
  genTimeoutMs: 60000,
  genMaxTokens: 8192,
  genMaxModels: 3,
  pretestTimeoutMs: 20000,
  pretestMaxTokens: 2048,
  pretestMaxModels: 2,
  checkTimeoutMs: 45000,
  checkMaxTokens: 4096,   // thinking tokens count too: 2048 could cut the JSON off
  checkMaxModels: 3,
  wordsTimeoutMs: 45000,
  wordsMaxTokens: 4096,
  wordsMaxModels: 2,
  maxSpokenSec: 60,         // longer clips are refused before any request
  maxWords: 12,             // words sent to personaliseWords in one call
};

const clip = (v, n) => asText(v).slice(0, n);
const S = (description) => ({ type: 'string', description });
const clamp01 = (n) => (Number.isFinite(Number(n)) ? Math.min(1, Math.max(0, Number(n))) : 0);
const bool = (v) => v === true || v === 'true';
const isBoolish = (v) => typeof v === 'boolean' || v === 'true' || v === 'false';
const bad = (msg) => new AIError('bad_response', msg);

const LEARNER = (level = 'N3') => learnerLine(level);

/**
 * Pure. Instruction for the language of explanations/feedback by jaRatio (0 = English, ~0.5 mixed, 1 = Japanese),
 * pitched at the learner's level: easy Japanese at N5–N3 (readings for kanji above the level), natural Japanese at N2/N1.
 */
export function langRule(jaRatio = 0, level = 'N3') {
  const r = clamp01(jaRatio);
  const P = levelProfile(level);
  if (r < 0.25) return 'Write every explanation, note and piece of feedback in plain, friendly English; Japanese only for Japanese words and examples.';
  if (P.explainJa === 'natural') {
    if (r < 0.75) return `Write explanations, notes and feedback as a MIX: one sentence in natural Japanese (${P.jaWords}) followed by the key detail in English. Japanese examples stay Japanese.`;
    return `Write explanations, notes and feedback in natural Japanese, the way a Japanese teacher would explain to this learner (${P.label}; ${P.jaWords}; no simplification needed). ${readingsRule(P.level)} Add an English gloss in parentheses only for one key term if it really helps.`;
  }
  if (r < 0.75) return `Write explanations, notes and feedback as a MIX: one short sentence in easy Japanese (${P.jaWords}) followed by the same idea or the key detail in English. ${readingsRule(P.level)} Japanese examples stay Japanese.`;
  return `Write explanations, notes and feedback in EASY Japanese (${P.jaWords}, short sentences; ${P.readings}). Add an English gloss in parentheses only for one key term if it really helps.`;
}

// ---------------------------------------------------------------------------------------------------------------
// localAnswerMatch (pure)
// ---------------------------------------------------------------------------------------------------------------

// Common words that learners write in kana or kanji interchangeably (applied to BOTH sides, so it only ever merges
// spellings of the same word).
const KANA_KANJI = [
  ['下さい', 'ください'], ['出来', 'でき'], ['頂', 'いただ'], ['致', 'いた'], ['事', 'こと'], ['物', 'もの'],
  ['時', 'とき'], ['思', 'おも'], ['言', 'い'], ['又', 'また'], ['予め', 'あらかじめ'], ['為', 'ため'], ['居', 'い'],
  ['無', 'な'], ['有難う', 'ありがとう'], ['御', 'お'],
  ['分か', 'わか'], ['欲し', 'ほし'], ['美味し', 'おいし'], ['一緒', 'いっしょ'], ['綺麗', 'きれい'], ['沢山', 'たくさん'],
];
// 良い / 良ければ / 良かった / 良く / 良さ = よい…: only before an okurigana kana, so 良心 etc. are untouched.
const KANA_KANJI_RE = [[/良(?=[いくけかさそ])/g, 'よ']];

/** Pure. Normalises an answer for comparison (width, spaces, punctuation, katakana→hiragana, common kana/kanji). */
export function normaliseAnswer(s) {
  let t = String(s ?? '').normalize('NFKC').toLowerCase();
  t = t.replace(/[\s\u3000]+/g, '');
  t = t.replace(/[、。，．,.!?！？「」『』【】（）()\[\]〜~～・…‥:：;；"'“”‘’]/g, '');
  // katakana → hiragana (ー kept: it is part of the word)
  t = t.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  for (const [k, kana] of KANA_KANJI) t = t.split(k).join(kana);
  for (const [re, kana] of KANA_KANJI_RE) t = t.replace(re, kana);
  return t;
}

const SMALL_KANA = { 'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ', 'っ': 'つ', 'ぁ': 'あ', 'ぃ': 'い', 'ぅ': 'う', 'ぇ': 'え', 'ぉ': 'お', 'ゎ': 'わ' };

/**
 * Pure. For a WRONG typed answer that is one slip away from an accepted one, says where:
 * -> { kind:'small-kana'|'one-char', yours, fix, accepted } | null. yours/fix are short snippets around the slip.
 * Small-kana slips (しょう vs しよう) are named because they change the word; it's still marked wrong.
 */
export function nearMiss(answer, accept) {
  const a = normaliseAnswer(answer);
  if (!a) return null;
  const list = (Array.isArray(accept) ? accept : [accept]).flatMap((x) => String(x ?? '').split(/[/／]/)).filter((x) => normaliseAnswer(x));
  const snip = (t, i, j) => t.slice(Math.max(0, i - 2), Math.min(t.length, j + 2));
  for (const acc of list) {
    const b = normaliseAnswer(acc);
    if (a === b) return null;
    if (a.length === b.length) {
      const diff = [];
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
      if (diff.length && diff.length <= 2 && diff.every((i) => SMALL_KANA[a[i]] === b[i] || SMALL_KANA[b[i]] === a[i])) {
        const i = diff[0], j = diff[diff.length - 1] + 1;
        return { kind: 'small-kana', yours: snip(a, i, j), fix: snip(b, i, j), accepted: acc };
      }
      if (diff.length === 1) return { kind: 'one-char', yours: snip(a, diff[0], diff[0] + 1), fix: snip(b, diff[0], diff[0] + 1), accepted: acc };
    } else if (Math.abs(a.length - b.length) === 1) {
      const [lo, hi] = a.length < b.length ? [a, b] : [b, a];
      let i = 0; while (i < lo.length && lo[i] === hi[i]) i++;
      if (lo.slice(i) === hi.slice(i + 1)) return { kind: 'one-char', yours: snip(a, i, i + 1), fix: snip(b, i, i + 1), accepted: acc };
    }
  }
  return null;
}

/**
 * Pure. true when the answer IS one of the accepted answers modulo width, spacing, punctuation (、。！？…),
 * katakana/hiragana and a few kana/kanji spellings of common words. Polite/plain variants only match when
 * `accept` lists them. An accept string may hold alternatives separated by "/" or "／".
 * Never matches when the accept merely appears inside a longer, different answer.
 */
export function localAnswerMatch(answer, accept) {
  const a = normaliseAnswer(answer);
  if (!a) return false;
  const list = (Array.isArray(accept) ? accept : [accept])
    .flatMap((x) => String(x ?? '').split(/[/／]/))
    .map(normaliseAnswer)
    .filter(Boolean);
  return list.includes(a) || list.some((b) => kanjiKanaMatch(a, b));
}

const KANJI_RUN = /[\u3400-\u9fff々]+/g;
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Pattern for `t` where each kanji run may also be written as 1–3 kana per kanji (飯 ⇄ はん, 食 ⇄ た). */
function flexPattern(t) {
  let out = '', last = 0;
  for (const m of t.matchAll(KANJI_RUN)) {
    out += esc(t.slice(last, m.index)) + `(?:${esc(m[0])}|[ぁ-んー]{1,${m[0].length * 3}})`;
    last = m.index + m[0].length;
  }
  return out + esc(t.slice(last));
}
/**
 * Pure. Same sentence written with different kanji/kana choices (晩ご飯 / 晩ごはん, 食べる / たべる)?
 * Each side's kanji may stand for kana on the other side; all kana around them (particles, okurigana) must match
 * exactly, so a wrong particle or ending still fails. Needs at least 2 kana in common so a lone kanji can't match anything.
 */
export function kanjiKanaMatch(a, b) {
  if (!a || !b || a === b) return a === b && !!a;
  const kanaA = a.replace(KANJI_RUN, ''), kanaB = b.replace(KANJI_RUN, '');
  if (Math.min(kanaA.length, kanaB.length) < 2) return false;
  try {
    return new RegExp(`^${flexPattern(a)}$`).test(b) || new RegExp(`^${flexPattern(b)}$`).test(a);
  } catch { return false; }
}

// ---------------------------------------------------------------------------------------------------------------
// Pattern detection (pure)
// ---------------------------------------------------------------------------------------------------------------

function compileUses(point) {
  const res = [];
  for (const src of asArray(point?.detect?.uses)) {
    try { res.push(new RegExp(String(src), 'g')); } catch { /* invalid source: skip */ }
  }
  if (!res.length) {
    const lit = asText(point?.title).replace(/[〜~～…・\s]/g, '');
    if (lit) res.push(new RegExp(lit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'));
  }
  return res;
}

/** Pure. Distinct [start,end) spans where any detect.uses regex matches (overlapping matches merged). */
export function patternSpans(text, point) {
  const s = String(text ?? '');
  const spans = [];
  for (const re of compileUses(point)) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(s))) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      spans.push([m.index, m.index + m[0].length]);
    }
  }
  spans.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  const merged = [];
  for (const sp of spans) {
    const last = merged[merged.length - 1];
    if (last && sp[0] < last[1]) last[1] = Math.max(last[1], sp[1]);
    else merged.push([...sp]);
  }
  return merged;
}

/** Pure. How many distinct uses of the point's pattern appear in the text. */
export function countPatternUses(text, point) { return patternSpans(text, point).length; }

const sentenceCount = (ja) => String(ja).split(/[。！？!?]+/).map((x) => x.trim()).filter((x) => x.length > 1).length;

// ---------------------------------------------------------------------------------------------------------------
// generateGrammarLesson
// ---------------------------------------------------------------------------------------------------------------

export const CHECK_TYPES = ['mcq', 'fill', 'transform'];

export const LESSON_SCHEMA = {
  type: 'object',
  properties: {
    story: {
      type: 'object',
      properties: {
        ja: S('4-6 natural Japanese sentences using the pattern at least twice (ideally 3 times).'),
        en: S('Natural English translation of the story.'),
        highlights: { type: 'array', items: S('An exact substring of story.ja where the pattern is used, e.g. "行こうと思って".'), maxItems: 6 },
      },
      required: ['ja', 'en', 'highlights'],
    },
    comprehension: {
      type: 'object',
      properties: {
        prompt: S('A question about the story content.'),
        options: { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 4 },
        answer: { type: 'integer', minimum: 0, maximum: 3, description: 'Index of the correct option.' },
        why: S('Why that option is right, pointing at the sentence in the story.'),
      },
      required: ['prompt', 'options', 'answer', 'why'],
    },
    extraChecks: {
      type: 'array', minItems: 2, maxItems: 3,
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: CHECK_TYPES },
          prompt: S('mcq: Japanese sentence/question; fill: Japanese sentence with ＿＿ where the answer goes; transform: Japanese sentence to change.'),
          promptEn: S('English meaning of the prompt sentence (optional hint).'),
          instruction: S('transform only: what to change, e.g. "Say you intend to do it (use the new pattern)".'),
          options: { type: 'array', items: { type: 'string' }, maxItems: 4, description: 'mcq only: 3-4 unique options.' },
          answer: { type: 'integer', minimum: 0, maximum: 3, description: 'mcq only: index of the correct option.' },
          accept: { type: 'array', items: { type: 'string' }, maxItems: 6, description: 'fill/transform only: every correct answer (fill: just the words that go in ＿＿; transform: the whole sentence).' },
          why: S('One short reason why the answer is right (and the others wrong).'),
        },
        required: ['type', 'prompt', 'why'],
      },
    },
    sayPrompt: {
      type: 'object',
      properties: {
        ja: S('An open speaking question in Japanese whose natural answer needs the pattern.'),
        en: S('The same question in English.'),
      },
      required: ['ja', 'en'],
    },
  },
  required: ['story', 'comprehension', 'extraChecks', 'sayPrompt'],
};

function pointSummary(point) {
  const p = point || {};
  const lines = [
    `Pattern: ${clip(p.title, 60)} — ${clip(p.meaning, 200)}${p.level ? ` (${p.level})` : ''}`,
  ];
  if (p.formation?.rule) lines.push(`Formation: ${clip(p.formation.rule, 300)}`);
  if (p.explanation?.en) lines.push(`Explanation: ${clip(p.explanation.en, 700)}`);
  const contrasts = asArray(p.contrasts).filter(isObj).slice(0, 4);
  if (contrasts.length) lines.push(`Confusable patterns: ${contrasts.map((c) => `${clip(c.pattern, 40)} (${clip(c.meaning, 80)}${c.note ? `; ${clip(c.note, 120)}` : ''})`).join(' / ')}`);
  const ex = asArray(p.examples).filter(isObj).slice(0, 4);
  if (ex.length) lines.push(`Reference examples:\n${ex.map((e) => `- ${clip(e.ja, 120)} (${clip(e.en, 120)})`).join('\n')}`);
  return lines.join('\n');
}

const listText = (v, n = 8, len = 60) => asArray(v).map((x) => clip(isObj(x) ? (x.en || x.ja || x.id) : x, len).trim()).filter(Boolean).slice(0, n);

export function buildLessonPrompt({ point, level = 'N3', goals = [], topics = [], recentContext = '', jaRatio = 0 } = {}) {
  const system = `You write one short, personalised Japanese grammar mini-lesson. ${LEARNER(level)} Return ONE JSON object matching the schema.
Rules:
1. story.ja: 4-6 sentences of natural, everyday Japanese (what a native speaker would really say or write; no textbook stiffness), at about ${level} level, plain or です/ます form used consistently.${levelProfile(level).rank <= 2 ? ` Keep vocabulary simple and write words whose kanji are above ${normLevel(level)} in kana.` : ''} It MUST use the target pattern naturally at least twice (ideally three times), correctly conjugated, and should also show the contrast with one confusable pattern if it fits naturally.
2. Personalise the situation to the learner's goals, topics and recent context given below. NEVER invent facts about the learner beyond what is given (no names, jobs, family, places or past events they didn't mention): either keep the learner's details vague, or tell the story about a friend or a typical person in that situation.
3. story.highlights: each EXACT substring of story.ja where the pattern is used (copy it character for character). story.en: a natural English translation.
4. comprehension: one multiple-choice question (3-4 options, all different, exactly one correct) about what happens in the story, answerable from the story; why = where the story says it.
5. extraChecks: 2-3 NEW practice items for this pattern, different from the existing ones listed below; interleave at least one confusable pattern so the learner has to choose. Types: "mcq" (prompt + 3-4 unique options + answer index), "fill" (a Japanese sentence containing ＿＿ exactly where the answer goes + accept = every correct filler), "transform" (a Japanese sentence + instruction + accept = every correct full sentence). Every Japanese answer must be natural and correct; list both plain and polite forms in accept only when both fit the sentence.
6. sayPrompt: an open question (ja + en) about the learner's own life or goals whose natural answer uses the pattern.
7. Language of prompts/explanations ("why", "instruction", comprehension prompt and options may be Japanese if the story is simple): ${langRule(jaRatio, level)}`;
  const existing = asArray(point?.checks).filter(isObj).map((c) => `- ${clip(c.prompt, 120)}`).slice(0, 8);
  const user = [
    pointSummary(point),
    '',
    `Learner goals: ${listText(goals).join(', ') || 'general everyday Japanese'}`,
    `Learner topics: ${listText(topics).join(', ') || 'none given'}`,
    `What the learner has been talking about recently (use only this, don't add facts): ${clip(recentContext, 600).trim() || 'nothing given'}`,
    existing.length ? `Existing practice items (don't repeat these):\n${existing.join('\n')}` : '',
  ].filter((x) => x !== '').join('\n');
  return { system, user };
}

/** Pure. Validates one check item against the GrammarPoint check shapes; returns the clean item or null. */
export function validateCheck(raw) {
  if (!isObj(raw)) return null;
  const type = asText(raw.type).toLowerCase();
  if (!CHECK_TYPES.includes(type)) return null;
  let prompt = clip(raw.prompt, 400).trim();
  const why = clip(raw.why, 500).trim();
  if (!prompt || !why) return null;
  const promptEn = clip(raw.promptEn, 300).trim();
  const out = { type, prompt };
  if (promptEn) out.promptEn = promptEn;
  if (type === 'mcq') {
    const options = asArray(raw.options).map((o) => clip(o, 200).trim());
    const n = toNumber(raw.answer);
    if (options.length < 2 || options.length > 5 || options.some((o) => !o)) return null;
    if (new Set(options.map(normaliseAnswer)).size !== options.length) return null;
    if (!Number.isInteger(n) || n < 0 || n >= options.length) return null;
    Object.assign(out, { options, answer: n });
  } else {
    const accept = [...new Set(asArray(raw.accept).map((a) => clip(a, 300).trim()).filter(Boolean))];
    if (!accept.length) return null;
    if (type === 'fill') {
      prompt = prompt.replace(/_{2,}|＿+|［\s*］|\(\s*\)|（\s*）/g, '＿＿');
      if (!prompt.includes('＿＿')) return null;
      out.prompt = prompt;
    } else {
      const instruction = clip(raw.instruction, 300).trim();
      if (!instruction) return null;
      out.instruction = instruction;
    }
    out.accept = accept;
  }
  out.why = why;
  return out;
}

/** Pure. Validates a generated lesson against the point. Throws AIError('bad_response') if unusable. */
export function validateLesson(raw, point) {
  if (!isObj(raw)) throw bad('Lesson: not an object');
  const st = isObj(raw.story) ? raw.story : null;
  const ja = clip(st?.ja, 1200).trim();
  const en = clip(st?.en, 1500).trim();
  if (!ja || !en) throw bad('Lesson: story missing');
  const n = sentenceCount(ja);
  if (n < 3 || n > 8) throw bad(`Lesson: story has ${n} sentences`);
  const spans = patternSpans(ja, point);
  if (spans.length < 2) throw bad(`Lesson: story uses the pattern ${spans.length}× (need ≥2)`);
  let highlights = asArray(st.highlights).map((h) => clip(h, 80).trim()).filter((h) => h && ja.includes(h));
  highlights = [...new Set(highlights)];
  // Every detected use must be covered by a highlight; add the detected span where it isn't.
  for (const [a, b] of spans) {
    const covered = highlights.some((h) => { let i = ja.indexOf(h); while (i >= 0) { if (i <= a && i + h.length >= b) return true; i = ja.indexOf(h, i + 1); } return false; });
    if (!covered) highlights.push(ja.slice(a, b));
  }
  highlights = [...new Set(highlights)].slice(0, 8);

  const comp = isObj(raw.comprehension) ? raw.comprehension : null;
  const c = validateCheck(comp ? { ...comp, type: 'mcq' } : null);
  if (!c) throw bad('Lesson: comprehension question invalid');
  const comprehension = { prompt: c.prompt, options: c.options, answer: c.answer, why: c.why };

  const seen = new Set();
  const extraChecks = asArray(raw.extraChecks).map(validateCheck).filter(Boolean)
    .filter((x) => { const k = normaliseAnswer(x.prompt); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 3);
  if (extraChecks.length < 2) throw bad('Lesson: fewer than 2 valid extra checks');

  const sp = isObj(raw.sayPrompt) ? raw.sayPrompt : null;
  const sayPrompt = { ja: clip(sp?.ja, 300).trim(), en: clip(sp?.en, 300).trim() };
  if (!sayPrompt.ja || !sayPrompt.en) throw bad('Lesson: say prompt missing');

  return { story: { ja, en, highlights }, comprehension, extraChecks, sayPrompt };
}

/**
 * One generation call per lesson.
 * @returns {Promise<{story:{ja:string,en:string,highlights:string[]}, comprehension:{prompt:string,options:string[],answer:number,why:string},
 *   extraChecks:object[], sayPrompt:{ja:string,en:string}, model:string}>}
 */
export async function generateGrammarLesson({
  apiKey, model, point, level = 'N3', goals = [], topics = [], recentContext = '', jaRatio = 0, signal, onProgress,
} = {}) {
  if (!point || !point.title) throw bad('No grammar point given');
  const { system, user } = buildLessonPrompt({ point, level, goals, topics, recentContext, jaRatio });
  const { data, model: used } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: LESSON_SCHEMA,
    timeoutMs: lessonConfig.genTimeoutMs, maxOutputTokens: lessonConfig.genMaxTokens, maxModels: lessonConfig.genMaxModels,
    what: 'a Japanese grammar mini-lesson',
  });
  return { ...validateLesson(data, point), model: used };
}

// ---------------------------------------------------------------------------------------------------------------
// checkPretest
// ---------------------------------------------------------------------------------------------------------------

export const PRETEST_VERDICTS = ['right', 'close', 'other'];

export const PRETEST_SCHEMA = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: PRETEST_VERDICTS, description: 'right = natural and correct, using the target pattern (or an accepted answer); close = right idea with a small slip, or a correct sentence that avoids the pattern; other = a different meaning, no real attempt, or not Japanese.' },
    note: S('1-2 short, warm sentences: what was good and one hint. Do not teach the whole rule (the lesson comes next).'),
  },
  required: ['verdict', 'note'],
};

const PRETEST_RIGHT_NOTE = (r) => (r >= 0.75 ? 'ばっちり！そのとおりです。' : r >= 0.25 ? 'ばっちり！ Exactly right.' : 'Exactly right — nice!');
const PRETEST_EMPTY_NOTE = (r) => (r >= 0.75 ? 'だいじょうぶ！これから いっしょに 勉強しましょう。' : r >= 0.25 ? 'だいじょうぶ！ No problem — let’s learn it now.' : 'No problem — let’s learn it now.');

export function buildPretestPrompt({ point, cue, answer, level = 'N3', jaRatio = 0 } = {}) {
  const system = `You gently assess a "try it first" answer before a grammar lesson. ${LEARNER(level)} They have NOT been taught the pattern yet, so be encouraging. Return one JSON object matching the schema. Judge only what they wrote; never invent. ${langRule(jaRatio, level)}`;
  const accept = asArray(point?.pretest?.accept).map((a) => clip(a, 120)).slice(0, 6);
  const user = [
    `Target pattern: ${clip(point?.title, 60)} — ${clip(point?.meaning, 160)}`,
    `English cue: ${clip(cue || point?.pretest?.en, 300)}`,
    accept.length ? `Model answers: ${accept.join(' / ')}` : '',
    `Learner's answer: ${clip(answer, 300)}`,
    countPatternUses(answer, point) ? '(A local check found the pattern in the answer.)' : '',
  ].filter(Boolean).join('\n');
  return { system, user };
}

/**
 * Local match first (no request): an empty answer → 'other', an accepted answer → 'right'. Otherwise one cheap call.
 * @returns {Promise<{verdict:'right'|'close'|'other', note:string, local?:true}>}
 */
export async function checkPretest({ apiKey, model, point, cue, answer, level = 'N3', jaRatio = 0, signal, onProgress } = {}) {
  const r = clamp01(jaRatio);
  if (!normaliseAnswer(answer)) return { verdict: 'other', note: PRETEST_EMPTY_NOTE(r), local: true };
  if (localAnswerMatch(answer, point?.pretest?.accept)) return { verdict: 'right', note: PRETEST_RIGHT_NOTE(r), local: true };
  const { system, user } = buildPretestPrompt({ point, cue, answer, level, jaRatio });
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: PRETEST_SCHEMA,
    timeoutMs: lessonConfig.pretestTimeoutMs, maxOutputTokens: lessonConfig.pretestMaxTokens, maxModels: lessonConfig.pretestMaxModels,
    what: 'a pretest verdict',
  });
  const verdict = asText(data?.verdict).toLowerCase();
  const note = clip(data?.note, 400).trim();
  if (!PRETEST_VERDICTS.includes(verdict) || !note) throw bad('Pretest: invalid verdict');
  return { verdict, note };
}

// ---------------------------------------------------------------------------------------------------------------
// Spoken / typed input helpers
// ---------------------------------------------------------------------------------------------------------------

async function answerParts({ wavBlob, text, durationSec }) {
  const typed = asText(text);
  if (wavBlob && wavBlob.size > 0) {
    if (Number(durationSec) > lessonConfig.maxSpokenSec || estimateInlineBytes(wavBlob.size, 4000) >= INLINE_LIMIT_BYTES) {
      throw new AIError('too_large', 'That recording is too long — keep the answer under a minute.');
    }
    return { mode: 'audio', typed: '', parts: [{ inlineData: { mimeType: wavBlob.type || 'audio/wav', data: await blobToBase64(wavBlob) } }] };
  }
  if (typed) return { mode: 'text', typed, parts: [] };
  throw bad('No answer to check (no audio and no text)');
}

const HEARD_RULE = 'heard: if audio is attached, transcribe EXACTLY what the learner said in Japanese, keeping their mistakes (do NOT auto-correct); if the audio is silent, unclear or not Japanese, heard = "" and say so in the feedback. If the answer was typed, heard = the typed text unchanged.';

const FIX_ITEM = {
  type: 'object',
  properties: {
    from: S('The wrong part exactly as the learner said it.'),
    to: S('The minimal correction.'),
    note: S('Very short reason.'),
  },
  required: ['from', 'to', 'note'],
};

function normaliseFixes(v) {
  const seen = new Set();
  return asArray(v).filter(isObj)
    .map((f) => ({ from: clip(f.from, 120).trim(), to: clip(f.to, 160).trim(), note: clip(f.note, 240).trim() }))
    .filter((f) => f.from && f.to && f.from !== f.to)
    .filter((f) => { const k = `${f.from}|${f.to}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 3);
}

const unclearFeedback = (r) => (r >= 0.75 ? 'よく 聞こえませんでした。マイクに ちかづいて、もう一度 話してください。'
  : r >= 0.25 ? 'よく聞こえませんでした — I couldn’t hear that clearly. Move closer to the mic and try again.'
    : 'I couldn’t hear that clearly — move closer to the mic and try again.');

// ---------------------------------------------------------------------------------------------------------------
// checkSaid
// ---------------------------------------------------------------------------------------------------------------

export const SAID_SCHEMA = {
  type: 'object',
  properties: {
    heard: S('Exactly what the learner said/typed, uncorrected; "" if unclear.'),
    usedPattern: { type: 'boolean', description: 'Did they attempt the target pattern (any conjugation)?' },
    correct: { type: 'boolean', description: 'Pattern used with the right form AND meaning, and the sentence answers the prompt. false if not used.' },
    fixes: { type: 'array', maxItems: 3, items: FIX_ITEM },
    feedback: S('1-3 short sentences: praise what works, then the most useful fix; if the pattern was not used, show one natural way to answer with it.'),
    score: { type: 'integer', minimum: 0, maximum: 100 },
  },
  required: ['heard', 'usedPattern', 'correct', 'fixes', 'feedback', 'score'],
};

export function buildSaidPrompt({ point, prompt, mode = 'audio', typed = '', level = 'N3', jaRatio = 0, durationSec } = {}) {
  const system = `You check a learner's free answer at the end of a grammar lesson. ${LEARNER(level)} Return one JSON object matching the schema.
1. ${HEARD_RULE}
2. usedPattern: did they attempt the target pattern? correct: form AND meaning right and the answer fits the question. Judge natural, everyday Japanese; do not "fix" casual-but-correct speech or natural variants.
3. fixes: real errors AND unnatural word choices/collocations anywhere in the answer, not only in the target pattern (max 3, most important first), minimal from → to with a short note on why. Don't "fix" casual-but-correct speech.
4. score 0-100 for this answer at ${level}: 85+ natural and correct with the pattern, 60-84 correct with small slips or without the pattern, below 60 hard to understand or wrong.
5. feedback: ${langRule(jaRatio, level)} Be honest and kind; never invent errors or facts.`;
  const p = isObj(prompt) ? prompt : { ja: asText(prompt), en: '' };
  const user = [
    `Target pattern: ${clip(point?.title, 60)} — ${clip(point?.meaning, 160)}`,
    `Question: ${clip(p.ja, 300)}${p.en ? ` (${clip(p.en, 300)})` : ''}`,
    mode === 'audio'
      ? `The learner's spoken answer is the attached audio${Number(durationSec) > 0 ? ` (${Math.round(Number(durationSec) * 10) / 10}s)` : ''}.`
      : `The learner typed: ${clip(typed, 600)}`,
  ].join('\n');
  return { system, user };
}

/** Pure. Validates + normalises a checkSaid response. Throws AIError('bad_response') on an unusable shape. */
export function normaliseSaid(raw, { point, typed = '', jaRatio = 0 } = {}) {
  // Lenient: a usable verdict beats throwing away the check over one missing field.
  if (!isObj(raw) || (typeof raw.heard !== 'string' && !typed)) throw bad('Check: invalid response');
  const heard = typed ? clip(typed, 600).trim() : clip(raw.heard, 600).trim();
  if (!normaliseAnswer(heard)) {
    return { heard: '', usedPattern: false, correct: false, fixes: [], feedback: unclearFeedback(clamp01(jaRatio)), score: 0 };
  }
  const fixes = normaliseFixes(raw.fixes);
  const usedPattern = bool(raw.usedPattern) || countPatternUses(heard, point) > 0;
  const correct = usedPattern && (isBoolish(raw.correct) ? bool(raw.correct) : !fixes.length);
  let feedback = clip(raw.feedback, 600).trim();
  if (!feedback) feedback = correct ? 'Correct — natural use of the pattern.' : usedPattern ? 'You used the pattern, but something needs fixing.' : `This answer doesn't use ${point.title} yet.`;
  let score = Math.round(toNumber(raw.score));
  if (!Number.isFinite(score)) score = correct ? 85 : usedPattern ? 60 : 40;
  score = Math.min(correct ? 100 : 84, Math.max(correct ? 60 : 0, score));
  return { heard, usedPattern, correct, fixes, feedback, score };
}

/**
 * One call per spoken (inline WAV) or typed answer.
 * @returns {Promise<{heard:string, usedPattern:boolean, correct:boolean, fixes:{from:string,to:string,note:string}[], feedback:string, score:number}>}
 */
export async function checkSaid({ apiKey, model, point, prompt, wavBlob, text, durationSec, level = 'N3', jaRatio = 0, signal, onProgress } = {}) {
  if (!point || !point.title) throw bad('No grammar point given');
  const a = await answerParts({ wavBlob, text, durationSec });
  const { system, user } = buildSaidPrompt({ point, prompt, mode: a.mode, typed: a.typed, level, jaRatio, durationSec });
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [...a.parts, { text: user }], schema: SAID_SCHEMA,
    timeoutMs: lessonConfig.checkTimeoutMs, maxOutputTokens: lessonConfig.checkMaxTokens, maxModels: lessonConfig.checkMaxModels,
    what: 'a spoken-answer check',
  });
  return normaliseSaid(data, { point, typed: a.typed, jaRatio });
}

// ---------------------------------------------------------------------------------------------------------------
// personaliseWords
// ---------------------------------------------------------------------------------------------------------------

export const WORDS_SCHEMA = {
  type: 'object',
  properties: {
    examples: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: S('The word id exactly as given.'),
          ja: S('One short, natural Japanese sentence using the word.'),
          en: S('Natural English translation.'),
        },
        required: ['id', 'ja', 'en'],
      },
    },
  },
  required: ['examples'],
};

/** Pure. Forms a word may appear in: the word, its reading, and (for inflecting words) their stems. */
export function wordForms(item) {
  const forms = new Set();
  for (const w of [asText(item?.word), asText(item?.reading)]) {
    if (!w) continue;
    const base = w.replace(/[〜~～]/g, '');
    if (base) forms.add(base);
    // Verbs / i-adjectives / する-nouns: match the stem so conjugated forms count (預ける → 預け, 高い → 高).
    const stem = base.replace(/(する|います|ます|[うくぐすつぬぶむるい])$/, '');
    if (stem && stem !== base && (stem.length >= 2 || /[\u4e00-\u9fff]/.test(stem))) forms.add(stem);
  }
  for (const f of asArray(item?.forms)) if (asText(f)) forms.add(asText(f)); // v8 Korean: conjugated spellings from ko-vocab
  return [...forms];
}

/** Pure. Does the text contain the vocab item (any spelling form, katakana/hiragana-insensitive)? */
export function textUsesWord(text, item) {
  const t = normaliseAnswer(text);
  return !!t && wordForms(item).some((f) => { const n = normaliseAnswer(f); return n && t.includes(n); });
}

/**
 * One call: example sentences about the learner's goals/topics. Returns only valid ones (the word must appear).
 * @returns {Promise<{[id:string]: {ja:string, en:string}}>}  — missing ids → use item.example
 */
export async function personaliseWords({ apiKey, model, words = [], goals = [], topics = [], level = 'N3', recentContext = '', signal, onProgress } = {}) {
  const items = asArray(words).filter((w) => isObj(w) && w.id && w.word).slice(0, lessonConfig.maxWords);
  if (!items.length) throw bad('No words given');
  const system = `You write example sentences for vocabulary flashcards. ${LEARNER(level)} For EACH word, write one short (≤ 25 characters if possible), natural everyday Japanese sentence that a real person would say in the learner's situations (goals/topics below), using that exact word (conjugated if needed) in its given meaning, in the register the situation really calls for (casual with friends, polite or keigo with staff and strangers) — something a native speaker would actually say, not a textbook translation; for a word that is mainly written or formal, a neutral written-style sentence is fine. Add a natural English translation. Keep other vocabulary at about ${level}. Never invent facts about the learner (no names, jobs, places or events they didn't mention). Return one JSON object; use each id exactly as given.`;
  const user = [
    `Learner goals: ${listText(goals).join(', ') || 'general everyday Japanese'}`,
    `Learner topics: ${listText(topics).join(', ') || 'none given'}`,
    recentContext ? `Recent context (use only this): ${clip(recentContext, 400)}` : '',
    'Words:',
    ...items.map((w) => `- id=${w.id} | ${clip(w.word, 30)} (${clip(w.reading, 30)}) — ${clip(w.meaning, 80)}${w.topic ? ` [${clip(w.topic, 30)}]` : ''}`),
  ].filter(Boolean).join('\n');
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: WORDS_SCHEMA,
    timeoutMs: lessonConfig.wordsTimeoutMs, maxOutputTokens: lessonConfig.wordsMaxTokens, maxModels: lessonConfig.wordsMaxModels,
    what: 'vocabulary example sentences',
  });
  if (!isObj(data) || !Array.isArray(data.examples)) throw bad('Words: invalid response');
  const byId = new Map(items.map((w) => [String(w.id), w]));
  const out = {};
  for (const e of data.examples) {
    if (!isObj(e)) continue;
    const item = byId.get(asText(e.id));
    const ja = clip(e.ja, 200).trim();
    const en = clip(e.en, 300).trim();
    if (!item || out[item.id] || !ja || !en || !textUsesWord(ja, item)) continue;
    out[item.id] = { ja, en };
  }
  if (!Object.keys(out).length) throw bad('Words: no usable examples');
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// checkUseWords
// ---------------------------------------------------------------------------------------------------------------

export const USE_WORDS_SCHEMA = {
  type: 'object',
  properties: {
    heard: S('Exactly what the learner said/typed, uncorrected; "" if unclear.'),
    usedIds: { type: 'array', items: S('id of a target word the learner used correctly enough to be understood.') },
    natural: { type: 'boolean', description: 'Would a native speaker say the WHOLE answer this way — every word, collocation and the logic — not just the target words?' },
    fixes: { type: 'array', maxItems: 4, items: FIX_ITEM },
    better: S('The whole answer as a native speaker would naturally say it, same meaning and register; "" if it is already natural.'),
    feedback: S('1-3 short sentences: what worked, the most useful fix, and how an unused target word could fit.'),
  },
  required: ['heard', 'usedIds', 'natural', 'fixes', 'feedback'],
};

/** Pure. Validates + normalises a checkUseWords response. Throws AIError('bad_response') on an unusable shape. */
export function normaliseUseWords(raw, { words = [], typed = '', jaRatio = 0 } = {}) {
  if (!isObj(raw) || typeof raw.heard !== 'string' || !Array.isArray(raw.usedIds) || !isBoolish(raw.natural)) {
    throw bad('Use-words check: invalid response');
  }
  const items = asArray(words).filter((w) => isObj(w) && w.id);
  const heard = typed ? clip(typed, 600).trim() : clip(raw.heard, 600).trim();
  const used = Object.fromEntries(items.map((w) => [w.id, false]));
  if (!normaliseAnswer(heard)) {
    return { heard: '', used, natural: false, fixes: [], feedback: unclearFeedback(clamp01(jaRatio)) };
  }
  const feedback = clip(raw.feedback, 600).trim();
  if (!feedback) throw bad('Use-words check: no feedback');
  const said = new Set(raw.usedIds.map((x) => asText(x)));
  for (const w of items) used[w.id] = said.has(String(w.id)) || textUsesWord(heard, w);
  const fixes = normaliseFixes(raw.fixes);
  let better = clip(asText(raw.better), 400).trim();
  if (better && normaliseAnswer(better) === normaliseAnswer(heard)) better = '';
  // a "natural" verdict with fixes is a contradiction — the fixes win
  return { heard, used, natural: bool(raw.natural) && !fixes.length, fixes, better, feedback };
}

/**
 * One call per spoken (inline WAV) or typed answer in the vocab "use them" step.
 * @returns {Promise<{heard:string, used:{[id:string]:boolean}, natural:boolean, fixes:{from:string,to:string,note:string}[], feedback:string}>}
 */
export async function checkUseWords({ apiKey, model, words = [], scenario, wavBlob, text, durationSec, level = 'N3', jaRatio = 0, signal, onProgress } = {}) {
  const items = asArray(words).filter((w) => isObj(w) && w.id && w.word).slice(0, lessonConfig.maxWords);
  if (!items.length) throw bad('No words given');
  const a = await answerParts({ wavBlob, text, durationSec });
  const sc = isObj(scenario) ? scenario : { ja: asText(scenario), en: '' };
  const system = `You check a learner's answer in a vocabulary practice step: they were asked to respond to a scenario using some new words. ${LEARNER(level)} Return one JSON object matching the schema.
1. ${HEARD_RULE}
2. usedIds: the ids of target words they actually used (any conjugation; reading or kanji both fine) in a way that makes sense. Don't count a word they didn't say.
3. Judge the WHOLE answer, not only the target words: every other word, adverb, collocation, particle and the order/logic of the ideas.
   natural: true only if a native speaker would actually say it this way. A grammatical sentence with an odd word choice (an adverb or verb that doesn't collocate, e.g. an onomatopoeia that doesn't fit the verb) or an odd sequence of ideas is NOT natural.
4. fixes: real errors AND unnatural word choices/collocations anywhere in the answer (max 4), each a minimal from → to with a short note on why (e.g. what the original word really means). Do not "fix" casual-but-correct speech, and don't change a target word that fits.
5. better: if anything needed fixing, what a native speaker in the LEARNER's position would say back in this situation (keep their meaning and register where they make sense, and the target words where they fit); otherwise "".
   Before writing fixes or better, check who did what: the learner answers the other person and must not apologise, thank or explain for something the OTHER person did. If a target word cannot sensibly answer the scenario's line, don't build a sentence around it: leave it out of better and say in feedback that the scene, not the learner, was the problem.
6. feedback: ${langRule(jaRatio, level)} Honest, kind, never invent errors or facts.`;
  const user = [
    sc.situation ? `Situation ("you" = the learner): ${clip(sc.situation, 300)}` : '',
    sc.ja || !sc.situation ? `${sc.role ? `${clip(sc.role, 40)} says to the learner` : 'Scenario'}: ${clip(sc.ja, 300)}${sc.en ? ` (${clip(sc.en, 300)})` : ''}`
      : `The learner speaks first, to: ${clip(sc.role, 40)}`,
    sc.reply ? `One natural answer, for reference (others are fine too): ${clip(sc.reply, 300)}` : '',
    'Target words:',
    ...items.map((w) => `- id=${w.id} | ${clip(w.word, 30)} (${clip(w.reading, 30)}) — ${clip(w.meaning, 80)}`),
    a.mode === 'audio' ? 'The learner\'s spoken answer is the attached audio.' : `The learner typed: ${clip(a.typed, 600)}`,
  ].filter(Boolean).join('\n');
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [...a.parts, { text: user }], schema: USE_WORDS_SCHEMA,
    timeoutMs: lessonConfig.checkTimeoutMs, maxOutputTokens: lessonConfig.checkMaxTokens, maxModels: lessonConfig.checkMaxModels,
    what: 'a vocabulary use check',
  });
  return normaliseUseWords(data, { words: items, typed: a.typed, jaRatio });
}

// ---------------------------------------------------------------------------------------------------------------
// Transport wrapper
// ---------------------------------------------------------------------------------------------------------------

async function run(opts) {
  try {
    return await generateJson(opts);
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (opts.signal?.aborted || err?.name === 'AbortError') throw new AIError('aborted', 'Aborted', { cause: err });
    throw new AIError('bad_response', String(err?.message || err), { cause: err });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// writeUseScenario — picks the word(s) that suit a role-play and writes a situation that calls for them
// (words lesson, "Use them"). The learner's own reply is planned BEFORE the other person's line, so the word ends up
// in the learner's mouth for a reason (they were late → 미안해요), not in answer to someone else saying it.
// ---------------------------------------------------------------------------------------------------------------
export const USE_SCENARIO_SCHEMA = {
  type: 'object',
  properties: {
    use: { type: 'array', maxItems: 2, items: { type: 'string' }, description: 'The target word(s) the learner will say, copied exactly from the list. Usually ONE; two only if a native speaker would really say both in the same short reply.' },
    situation: { type: 'string', description: 'English, one short sentence addressed to the learner as "you": who they are with and what just happened, giving them the reason to say the word, e.g. "You arrive 20 minutes late to meet a coworker." Do not quote or translate the target word.' },
    role: { type: 'string', description: 'Who the learner is talking to, in English, 1–4 words (e.g. "Restaurant staff", "A coworker").' },
    reply: { type: 'string', description: 'What a native speaker in the LEARNER\'s position would say here: one or two short sentences containing every word in "use".' },
    learnerFirst: { type: 'boolean', description: 'true if the learner naturally speaks first here (e.g. calling staff over, a phrase said before eating); then ja and en are "".' },
    ja: { type: 'string', description: 'What the OTHER person says just before the reply: one or two short, natural Japanese sentences. Must not contain the target words. "" if learnerFirst.' },
    en: { type: 'string', description: 'English translation of ja. "" if learnerFirst.' },
    title: { type: 'string', description: 'Short English scene name, 2–4 words, e.g. "checking in", "running late".' },
    fits: { type: 'boolean', description: 'Final check: read ja, then reply, as a real conversation. true only if the reply directly answers the line, the right person says the target word, and a native speaker would really use that word at that moment.' },
  },
  required: ['use', 'situation', 'role', 'reply', 'learnerFirst', 'ja', 'en', 'title', 'fits'],
};

/** Pure. Validates a writeUseScenario response -> scene; throws AIError('bad_response') with the reason. */
export function normaliseUseScenario(d, words = []) {
  const no = (why) => bad(`writeUseScenario: ${why}`);
  if (!isObj(d)) throw no('invalid response');
  const asked = [...new Set(asArray(d.use).map((x) => asText(x).trim()))];
  const used = asked.map((x) => words.find((w) => w.word === x)).filter(Boolean).slice(0, 2);
  if (!used.length) throw no('"use" must copy one or two words from the list exactly');
  const learnerFirst = bool(d.learnerFirst);
  const role = clip(d.role, 40).trim();
  const situation = clip(d.situation, 200).trim();
  const reply = clip(d.reply, 200).trim();
  const ja = learnerFirst ? '' : clip(d.ja, 160).trim();
  const en = learnerFirst ? '' : clip(d.en, 240).trim();
  if (!role || !situation || !reply) throw no('role, situation and reply are all needed');
  if (!learnerFirst && (!en || !/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Hangul}]/u.test(ja))) throw no('the other person\'s line is missing');
  if (!bool(d.fits)) throw no('the target word did not fit the conversation');
  if (!used.every((w) => textUsesWord(reply, w))) throw no('the reply does not contain the target word');
  // one-character words (네) turn up inside unrelated words, so they can't be checked this way
  if (used.some((w) => (w.word.length > 1 && ja.includes(w.word)) || situation.includes(w.word))) throw no('the scene gives the target word away');
  return { v: 2, role, situation, reply, ja, en, title: clip(d.title, 40).trim() || role, use: used.map((w) => w.word) };
}

/**
 * -> { v:2, role, situation, reply, ja, en, title, use:[word] }. `words` = candidates, most in need of practice first;
 * `use` says which were chosen. ja is '' when the learner speaks first. A scene that fails its checks is rewritten
 * once; then throws AIError('bad_response') → the app shows a plain "make a sentence" task.
 */
export async function writeUseScenario({ apiKey, model, words = [], goal = '', level = 'N3', signal, onProgress } = {}) {
  const ws = asArray(words).filter((w) => w?.word).slice(0, lessonConfig.maxWords);
  if (!ws.length) throw bad('writeUseScenario: no words');
  const list = ws.map((w) => `- ${w.word}（${w.reading}）= ${w.meaning}${w.topic ? ` [topic: ${w.topic}]` : ''}`).join('\n');
  const text = `Write a tiny role-play for a ${level} learner of Japanese to practise a new word by saying it.\n` +
    `Today's words, the ones they most need to practise first:\n${list}\nLearner's goal: ${goal || 'everyday life'}.\n\n` +
    `Work in this order:\n` +
    `1. use: choose the word that gives the most natural role-play. Prefer words near the top, but a natural conversation matters more than the order. ` +
    `Add a second word only if both really belong in one short reply; never pair alternatives (a polite and a casual greeting, two words with the same meaning).\n` +
    `2. situation: decide what happened that gives the LEARNER, not the other person, a real reason to say the word. ` +
    `An apology: the learner did something wrong. Thanks: the other person just helped or gave them something. ` +
    `"It's okay": the other person apologised or offered something. Congratulations: the other person has good news. ` +
    `A goodbye that depends on who leaves: make clear who is leaving.\n` +
    `3. role: someone the learner would really use that word's politeness level with. Casual words are for close friends; polite ones for staff, strangers, coworkers or people they know less well.\n` +
    `4. reply: what a native speaker in the learner's place would say, using the word in the meaning given.\n` +
    `5. ja: the other person's line that leads straight to that reply, in the register that person would use. ` +
    `They must not say what the learner is meant to say: if the learner should apologise, the other person asks why they are late; they do not apologise themselves. ` +
    `If the learner would naturally speak first, set learnerFirst=true and leave ja and en empty.\n` +
    `6. fits: read it back as a real conversation. If anyone would find the reply strange, start again with another situation or word before answering.`;
  let problem = '';
  for (let attempt = 0; ; attempt++) {
    const prompt = problem ? `${text}\n\nYour previous scene was rejected (${problem}). Write a different one.` : text;
    const { data } = await run({ apiKey, model, signal, onProgress, schema: USE_SCENARIO_SCHEMA, parts: [{ text: prompt }],
      maxOutputTokens: lessonConfig.checkMaxTokens, timeoutMs: 20000, maxModels: 2, what: 'a practice scenario' });
    try {
      return normaliseUseScenario(data, ws);
    } catch (e) {
      if (attempt >= 1) throw e;
      problem = String(e.message).replace(/^writeUseScenario: /, '');
    }
  }
}
