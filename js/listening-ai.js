// js/listening-ai.js — 聴解 Listening AI (Listening-AI agent). Vanilla ES module, no deps; runs in browser + Node.
// Gemini reads a PUBLIC YouTube video directly (generateContent part { fileData:{fileUri:watch URL}, videoMetadata:
// {startOffset,endOffset} }, generationConfig.mediaResolution MEDIA_RESOLUTION_LOW ≈ 100 tokens/s incl. audio), picks a
// 30–60 s stretch of natural Japanese speech inside the 150 s window, transcribes it with timings and writes questions.
//   analyzeClip         — ONE call per clip (window); timestamps are repaired, not rejected
//   gradeDictation      — local match first (no request); otherwise one cheap text-only call
//   localDictationMatch — pure matcher (width / punctuation / spaces / katakana≈hiragana; kana answer vs line.reading)
// All transport goes through ai.js generateJson (model fallback, quota cool-downs, 5xx retry, schema/thinking fallback,
// JSON repair, abort, key in the x-goog-api-key header only). See CONTRACT.md "v6".
// Gemini docs (checked 2026-12): Part.videoMetadata {startOffset,endOffset: Duration "90s"} sits beside fileData;
// GenerationConfig.mediaResolution enum MEDIA_RESOLUTION_LOW; only public videos; free tier ≤ 8 h of YouTube video/day.

import { AIError, generateJson, generationConfig, toNumber, asText, asArray, isObj } from './ai.js';
import { levelProfile } from './level.js';
import { activeLang, hasStudyText, studyCharCount } from './lang.js';

export { AIError };

/** Tunables (tests may shrink them). Token caps include 'low' thinking. */
export const listenConfig = {
  analyzeTimeoutMs: 120000,  // video input is slow: give it time before moving to the next model
  analyzeMaxTokens: 16384,
  analyzeMaxModels: 3,
  gradeTimeoutMs: 25000,
  gradeMaxTokens: 2048,
  gradeMaxModels: 2,
  minClipSec: 30,
  maxClipSec: 75,
  maxLines: 40,
  mediaResolution: 'MEDIA_RESOLUTION_LOW',
};

export const MISSED_KINDS = ['long_vowel', 'small_tsu', 'particle', 'contraction', 'word', 'ending', 'other'];
const REGISTERS = ['polite', 'casual', 'mixed'];
const SPEECH = ['native', 'unclear', 'not_japanese', 'song'];

const HAN_RE = /\p{Script=Han}/u;
const hasJa = (s) => hasStudyText(s);      // the study language: Japanese, or Hangul in Korean mode
const jaCount = (s) => studyCharCount(s);
const isKo = () => activeLang() === 'ko';
const LANG_EN = () => (isKo() ? 'Korean' : 'Japanese');
const clip = (v, n) => asText(v).slice(0, n).trim();
const S = (description) => ({ type: 'string', description });
const N = (description) => ({ type: 'number', description });
const bad = (msg) => new AIError('bad_response', msg);
const round1 = (n) => Math.round(n * 10) / 10;

/** Duration string for videoMetadata offsets ("90s"). */
export const offset = (sec) => `${Math.max(0, Math.round(Number(sec) || 0))}s`;
/** Canonical watch URL (the form Gemini documents for YouTube input). */
export const watchUrl = (videoId) => `https://www.youtube.com/watch?v=${encodeURIComponent(String(videoId || ''))}`;
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

// ---------------------------------------------------------------------------------------------------------------
// localDictationMatch (pure)
// ---------------------------------------------------------------------------------------------------------------

/** Pure. NFKC, lower-case, no spaces/punctuation, katakana → hiragana (ー kept: it is part of the sound). */
export function normaliseDictation(s) {
  let t = String(s ?? '').normalize('NFKC').toLowerCase();
  t = t.replace(/[\s\u3000]+/g, '');
  t = t.replace(/[、。，．,.!?！？「」『』【】（）()\[\]〜~～・…‥:：;；"'“”‘’♪\-—–]/g, '');
  t = t.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  return t;
}

/**
 * Pure. true when the typed text IS the line (normalised), or — for kana-only answers — the line's kana reading.
 * Width, spacing, punctuation and katakana/hiragana never matter. Kanji/kana mixes that differ from both forms are
 * left to gradeDictation (Gemini) to judge.
 */
export function localDictationMatch(typed, line) {
  const t = normaliseDictation(typed);
  if (!t) return false;
  const ja = normaliseDictation(line?.ja);
  if (ja && t === ja) return true;
  const rd = normaliseDictation(line?.reading);
  return !!rd && t === rd;
}

// ---------------------------------------------------------------------------------------------------------------
// analyzeClip
// ---------------------------------------------------------------------------------------------------------------

const MCQ = (what) => ({
  type: 'object',
  properties: {
    prompt: S(`The ${what} question, in plain English.`),
    options: { type: 'array', minItems: 3, maxItems: 4, items: S('One answer option in English; all options distinct and plausible.') },
    answer: { type: 'integer', description: '0-based index of the correct option.' },
    why: S('One short sentence quoting the Japanese words that give the answer.'),
  },
  required: ['prompt', 'options', 'answer', 'why'],
});

export const CLIP_SCHEMA = {
  type: 'object',
  properties: {
    speech: { type: 'string', enum: SPEECH, description: 'native = clear natural Japanese speech found; unclear = mostly music/noise/silence; not_japanese = the speech is not Japanese; song = the Japanese in this part is sung (a song or music video) — do NOT transcribe it.' },
    start: N('Start of the chosen stretch, in ABSOLUTE seconds from the start of the whole video.'),
    end: N('End of the chosen stretch, in ABSOLUTE seconds from the start of the whole video.'),
    title: S('Short English title for the stretch (≤ 8 words).'),
    topic: S('One or two English words: the topic.'),
    register: { type: 'string', enum: REGISTERS },
    lines: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          t: N('When the line starts, ABSOLUTE seconds from the start of the whole video.'),
          end: N('When the line ends, ABSOLUTE seconds.'),
          ja: S('Exactly what is said, verbatim, in normal Japanese writing.'),
          reading: S('The whole line in hiragana (katakana words may stay katakana). No kanji.'),
          en: S('Natural English translation of the line.'),
          speaker: S('A, B, C… (same letter = same person).'),
        },
        required: ['t', 'end', 'ja', 'reading', 'en'],
      },
    },
    gist: MCQ('main-point (gist)'),
    detail: { type: 'array', minItems: 1, maxItems: 2, items: MCQ('detail') },
    dictation: {
      type: 'object',
      properties: { lineIndex: { type: 'integer', description: '0-based index into lines.' }, why: S('What is learnable in that line (one short English sentence).') },
      required: ['lineIndex', 'why'],
    },
    shadow: { type: 'object', properties: { lineIndex: { type: 'integer', description: '0-based index into lines.' } }, required: ['lineIndex'] },
    words: {
      type: 'array', minItems: 3, maxItems: 6,
      items: {
        type: 'object',
        properties: { word: S('As said in the clip (dictionary form in meaning if conjugated).'), reading: S('Hiragana.'), meaning: S('Short English meaning.') },
        required: ['word', 'reading', 'meaning'],
      },
    },
  },
  required: ['speech', 'start', 'end', 'title', 'topic', 'register', 'lines', 'gist', 'detail', 'dictation', 'shadow', 'words'],
};

/** Pure. System instruction for analyzeClip. */
export function buildClipSystem(level = 'N3') {
  const P = levelProfile(level);
  return `You prepare listening practice from real Japanese videos for an adult native English speaker at JLPT ${P.level} (${P.label}) who ${P.rank <= 2 ? 'is just starting to follow spoken Japanese' : P.rank >= 4 ? 'wants to catch fast, natural native speech in full without subtitles' : 'struggles to follow native speech without subtitles'}. Return ONE JSON object matching the schema. Never invent speech you cannot hear.`;
}

/** Pure. User prompt for analyzeClip (placed AFTER the video part, as the docs advise). */
export function buildClipPrompt({ windowStart, windowEnd, level = 'N3', goals = [] } = {}) {
  const ws = Math.round(windowStart), we = Math.round(windowEnd);
  const g = asArray(goals).map((x) => clip(x, 40)).filter(Boolean).slice(0, 6);
  const P = levelProfile(level);
  return [
    `The attached video is clipped to ${ws}s–${we}s of the whole video. ALL timestamps you return must be ABSOLUTE seconds from the start of the whole video (so between ${ws} and ${we}), not relative to the clip.`,
    '1. Listen to the audio. If there is no clear Japanese speech (mostly music, silence, noise) set speech "unclear"; if the speech is not Japanese set speech "not_japanese"; if the Japanese is SUNG (a song, music video, singing) set speech "song" and never transcribe sung lyrics; in all three cases return empty lines and placeholder values for the rest.',
    `2. Otherwise choose ONE continuous 30–60 second stretch of natural spoken Japanese inside ${ws}s–${we}s. Prefer a self-contained exchange or point (starts at the beginning of a sentence, ends at the end of one), with as little music or silence as possible. Set start/end to it.`,
    '3. Transcribe EXACTLY what is said in that stretch, line by line (one sentence or turn per line). Keep fillers (えっと, あの, まあ), hesitations, contractions (〜ちゃう, 〜てる, 〜じゃん, 〜んだ) and casual forms exactly as spoken — do NOT clean up, complete or correct anything. Do not use on-screen captions if they differ from the audio.',
    '   For each line: t and end in absolute seconds (as precise as you can), reading = the whole line in hiragana, en = natural English, speaker letter.',
    '4. gist: one multiple-choice question about the main point of the stretch, answerable after one listen. detail: 1–2 questions about specific details (who/what/when/why/numbers) that can ONLY be answered by listening — never by guessing from the picture or general knowledge. 3–4 English options each, exactly one correct, all distinct and plausible.',
    `5. dictation: the index of ONE line of ${P.rank <= 2 ? '4–8 words, clearly spoken,' : '4–15 words'} worth dictating — it should contain something a ${P.level} learner tends to mishear (a contraction, a long vowel, small っ, a particle swallowed in fast speech, a casual ending). Say what in "why".`,
    '6. shadow: the index of one natural, useful line (ideally different from the dictation line) to repeat aloud.',
    `7. words: 3–6 useful words or expressions that actually occur in the stretch, ${P.rank >= 4 ? `skipping basic words a ${P.level} learner surely knows` : `at about ${P.level} or a little above`}${g.length ? ` (prefer ones useful for: ${g.join(', ')})` : ''}.`,
    'register: polite, casual or mixed.',
  ].join('\n');
}

/** Pure. generateContent body for analyzeClip. */
export function buildClipBody({ videoId, windowStart, windowEnd, level, goals, model, schemaStyle = 'responseFormat', thinking = true, mediaResolution = listenConfig.mediaResolution } = {}) {
  const gc = generationConfig({ model, schemaStyle, thinking, schema: CLIP_SCHEMA, maxOutputTokens: listenConfig.analyzeMaxTokens });
  if (mediaResolution) gc.mediaResolution = mediaResolution;
  return {
    systemInstruction: { parts: [{ text: buildClipSystem(level) }] },
    contents: [{
      role: 'user',
      parts: [
        { fileData: { fileUri: watchUrl(videoId) }, videoMetadata: { startOffset: offset(Math.floor(windowStart)), endOffset: offset(Math.ceil(windowEnd)) } },
        { text: buildClipPrompt({ windowStart, windowEnd, level, goals }) },
      ],
    }],
    generationConfig: gc,
  };
}

/** Pure. MCQ → { prompt, options, answer, why } or null (needs ≥2 distinct options and a valid answer). */
export function normaliseMcq(q) {
  if (!isObj(q)) return null;
  const prompt = clip(q.prompt, 300);
  const rawOpts = asArray(q.options).map((o) => clip(o, 200));
  let answer = q.answer;
  if (typeof answer === 'string' && !/^\d+$/.test(answer.trim())) {
    const k = rawOpts.findIndex((o) => o.toLowerCase() === answer.trim().toLowerCase());
    answer = k;
  }
  answer = Number(answer);
  if (!prompt || !Number.isInteger(answer) || answer < 0 || answer >= rawOpts.length || !rawOpts[answer]) return null;
  const correct = rawOpts[answer].toLowerCase();
  const options = [];
  const seen = new Set();
  for (const o of rawOpts) {
    const k = o.toLowerCase();
    if (!o || seen.has(k)) continue;
    seen.add(k);
    options.push(o);
  }
  if (options.length < 2 || options.length > 6) return null;
  return { prompt, options, answer: options.findIndex((o) => o.toLowerCase() === correct), why: clip(q.why, 400) };
}

/**
 * Pure. Repairs timestamps: numbers or "m:ss" strings; detects clip-relative times (adds windowStart); sorts lines;
 * fills a missing/invalid end from the next line's t; clamps everything to the window; makes start/end cover the lines
 * and span 30–75 s where the window allows. Returns { start, end, lines:[{…, _i: original index}] }.
 */
export function repairTimes(rawLines, { start: rs, end: re, windowStart, windowEnd } = {}) {
  const ws = Number(windowStart) || 0;
  const we = Number(windowEnd) > ws ? Number(windowEnd) : ws + 150;
  const span = we - ws;
  let lines = rawLines.map((l) => ({ ...l, t: toNumber(l.t), end: toNumber(l.end) }));
  let start = toNumber(rs), end = toNumber(re);
  // Clip-relative timestamps (0…span while the window starts later): shift them.
  const ts = [...lines.flatMap((l) => [l.t, l.end]), start, end].filter(Number.isFinite);
  if (ws >= 10 && ts.length && ts.every((x) => x <= span + 2) && ts.some((x) => x < ws - 2)) {
    lines = lines.map((l) => ({ ...l, t: l.t + ws, end: l.end + ws }));
    start += ws; end += ws;
  }
  // Lines without a usable start: interpolate from neighbours (keep order as given).
  for (let i = 0; i < lines.length; i++) {
    if (Number.isFinite(lines[i].t)) continue;
    const prev = lines.slice(0, i).reverse().find((l) => Number.isFinite(l.t));
    lines[i].t = prev ? (Number.isFinite(prev.end) && prev.end > prev.t ? prev.end : prev.t + 2) : (Number.isFinite(start) ? start : ws);
  }
  const clampW = (x) => Math.min(we, Math.max(ws, x));
  lines = lines.map((l) => ({ ...l, t: clampW(l.t) })).sort((a, b) => a.t - b.t || a._i - b._i);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const next = lines[i + 1];
    const est = Math.min(12, Math.max(1.5, jaCount(l.ja) * 0.15));
    let e = Number.isFinite(l.end) ? clampW(l.end) : NaN;
    if (!(e > l.t) || (next && e > next.t + 1.5) || e - l.t > 30) e = next && next.t > l.t ? next.t : l.t + est;
    l.end = clampW(Math.max(e, Math.min(we, l.t + 0.5)));
  }
  const first = lines[0].t, last = lines[lines.length - 1].end;
  start = Number.isFinite(start) ? clampW(Math.min(start, first)) : first;
  end = Number.isFinite(end) ? clampW(Math.max(end, last)) : last;
  if (start < first - 10) start = Math.max(ws, first - 1);
  if (end > last + 10) end = Math.min(we, last + 1);
  // Too long: keep the first maxClipSec seconds of lines.
  if (end - start > listenConfig.maxClipSec) {
    const kept = lines.filter((l) => l.t < start + listenConfig.maxClipSec - 1);
    lines = kept.length ? kept : [lines[0]];
    end = Math.min(start + listenConfig.maxClipSec, Math.max(...lines.map((l) => l.end)));
    for (const l of lines) l.end = Math.min(l.end, end);
  }
  // Too short: widen within the window (the stretch may hold some surrounding audio).
  if (end - start < listenConfig.minClipSec) {
    end = Math.min(we, start + listenConfig.minClipSec);
    if (end - start < listenConfig.minClipSec) start = Math.max(ws, end - listenConfig.minClipSec);
  }
  return { start: round1(start), end: round1(end), lines: lines.map((l) => ({ ...l, t: round1(l.t), end: round1(l.end) })) };
}

const kanaOnly = (s) => !isKo() && !!s && hasJa(s) && !HAN_RE.test(s); // Hangul needs no reading line
const DICT_HINT = /(ちゃ|じゃ|てる|てた|ってる|っ|ー|ん[だで]|[うおえ]う|けど|って)/;

function pickDictation(lines, avoid = -1) {
  const score = (l, i) => {
    if (i === avoid) return -1;
    const n = jaCount(l.ja);
    if (n < 6 || n > 40) return 0;
    return 1 + (DICT_HINT.test(l.reading || l.ja) ? 2 : 0) + (n >= 10 && n <= 28 ? 1 : 0);
  };
  let best = -1, bs = -1;
  lines.forEach((l, i) => { const s = score(l, i); if (s > bs) { bs = s; best = i; } });
  return bs > 0 ? best : (avoid === 0 && lines.length > 1 ? 1 : 0);
}

/**
 * Pure. Validates + repairs an analyzeClip response. Throws AIError('no_speech') when there is no usable Japanese
 * speech, AIError('bad_response') when the questions are unusable.
 */
export function normaliseClip(raw, { windowStart = 0, windowEnd } = {}) {
  if (!isObj(raw)) throw bad('Clip: invalid response');
  const speech = SPEECH.includes(raw.speech) ? raw.speech : 'native';
  if (speech === 'not_japanese') throw new AIError('no_speech', `The speech in this part is not ${LANG_EN()}`);
  if (speech === 'song') throw new AIError('is_song', 'This part is a song');
  const rawLines = asArray(raw.lines)
    .map((l, i) => (isObj(l) ? { _i: i, t: l.t ?? l.start, end: l.end, ja: clip(l.ja ?? l.text, 300), reading: clip(l.reading, 400), en: clip(l.en, 400), speaker: clip(l.speaker, 12) } : null))
    .filter((l) => l && hasJa(l.ja) && jaCount(l.ja) >= Math.min(2, l.ja.length))
    .slice(0, listenConfig.maxLines);
  const jaChars = rawLines.reduce((n, l) => n + jaCount(l.ja), 0);
  if (!rawLines.length || jaChars < 8 || (speech === 'unclear' && (rawLines.length < 3 || jaChars < 30))) {
    throw new AIError('no_speech', speech === 'unclear' ? 'Mostly music, noise or silence' : `No usable ${LANG_EN()} speech in this part`);
  }
  const { start, end, lines: timed } = repairTimes(rawLines, { start: raw.start, end: raw.end, windowStart, windowEnd });
  // Drop exact duplicate consecutive lines (a common transcription loop).
  const lines = timed.filter((l, i) => i === 0 || l.ja !== timed[i - 1].ja);
  const newIndex = (orig) => {
    const n = Number(orig);
    if (!Number.isInteger(n)) return -1;
    return lines.findIndex((l) => l._i === n);
  };

  const gist = normaliseMcq(raw.gist);
  if (!gist) throw bad('Clip: gist question unusable');
  const detail = asArray(raw.detail).map(normaliseMcq).filter(Boolean).slice(0, 2);
  if (!detail.length) throw bad('Clip: no usable detail question');

  let di = newIndex(raw.dictation?.lineIndex);
  if (di < 0 || jaCount(lines[di].ja) < 4 || jaCount(lines[di].ja) > 45) di = pickDictation(lines);
  let si = newIndex(raw.shadow?.lineIndex);
  if (si < 0 || jaCount(lines[si].ja) < 3 || jaCount(lines[si].ja) > 45) si = lines.length > 1 ? pickDictation(lines, di) : di;

  const words = [];
  for (const w of asArray(raw.words)) {
    if (!isObj(w)) continue;
    const word = clip(w.word, 40);
    if (!hasJa(word) || words.some((x) => x.word === word)) continue;
    const reading = clip(w.reading, 60);
    words.push({ word, reading: kanaOnly(reading) ? reading : '', meaning: clip(w.meaning, 120) });
    if (words.length >= 6) break;
  }

  return {
    start, end,
    title: clip(raw.title, 80) || 'Listening clip',
    topic: clip(raw.topic, 40),
    register: REGISTERS.includes(raw.register) ? raw.register : 'mixed',
    lines: lines.map(({ t, end: e, ja, reading, en, speaker }) => ({
      t, end: e, ja, ...(kanaOnly(reading) ? { reading } : {}), en, ...(speaker ? { speaker } : {}),
    })),
    gist, detail,
    dictation: { lineIndex: di, why: clip(raw.dictation?.why, 300) },
    shadow: { lineIndex: si },
    words,
    speech,
  };
}

const VIDEO_MSG_RE = /parts must not be empty|unsupported file ?uri|invalid file ?uri|private|unlisted|not (publicly )?(available|accessible)|unavailable|DMA_PERMISSION|cannot (be )?(access|fetch)|youtube/i;

/** Pure-ish. Re-labels transport errors that mean "Gemini couldn't open this video". */
export function mapVideoError(err) {
  if (!(err instanceof AIError)) return err;
  const inner = err.cause?.error ?? err.cause ?? {};
  const msg = String(inner?.message || (typeof err.cause === 'string' ? err.cause : '') || '');
  const reasons = asArray(inner?.details).map((d) => String(d?.reason || ''));
  const keyProblem = reasons.some((r) => /API_KEY/.test(r)) || /api key/i.test(msg);
  if (err.code === 'auth' && err.status === 403 && msg && !keyProblem) {
    return new AIError('video_private', `Gemini couldn't open this YouTube video (${msg}). Only public videos work.`, { status: 403, cause: err.cause });
  }
  if (err.code === 'bad_response' && err.status === 400 && VIDEO_MSG_RE.test(msg) && !/media_?resolution/i.test(msg)) {
    return new AIError('video_private', `Gemini couldn't open this YouTube video (${msg}). Only public videos work.`, { status: 400, cause: err.cause });
  }
  return err;
}

/**
 * One call per clip. Gemini watches [windowStart, windowEnd] of the public video and returns a validated clip.
 * @returns {Promise<object>} see CONTRACT.md v6
 */
export async function analyzeClip({ apiKey, model, videoId, windowStart = 0, windowEnd, level = 'N3', goals = [], signal, onProgress } = {}) {
  const vid = asText(videoId);
  if (!VIDEO_ID_RE.test(vid)) throw bad('Not a YouTube video id');
  const ws = Math.max(0, Number(windowStart) || 0);
  const we = Number(windowEnd) > ws ? Number(windowEnd) : ws + 150;
  const opts = (mediaResolution) => ({
    apiKey, model, signal, onProgress, schema: CLIP_SCHEMA,
    makeBody: (m, st) => buildClipBody({ videoId: vid, windowStart: ws, windowEnd: we, level, goals, model: m, mediaResolution, ...st }),
    timeoutMs: listenConfig.analyzeTimeoutMs, maxOutputTokens: listenConfig.analyzeMaxTokens, maxModels: listenConfig.analyzeMaxModels,
    what: 'a Japanese listening-clip transcript with questions',
  });
  let data;
  try {
    ({ data } = await run(opts(listenConfig.mediaResolution)));
  } catch (err) {
    // A model that rejects mediaResolution (or a transient INVALID_ARGUMENT on video input): retry once without it.
    const m = String(err?.cause?.error?.message || err?.message || '');
    if (err instanceof AIError && err.code === 'bad_response' && err.status === 400 && /media_?resolution|invalid argument/i.test(m)) {
      try { ({ data } = await run(opts(null))); } catch (e2) { throw mapVideoError(e2); }
    } else {
      throw mapVideoError(err);
    }
  }
  return normaliseClip(data, { windowStart: ws, windowEnd: we });
}

// ---------------------------------------------------------------------------------------------------------------
// gradeDictation
// ---------------------------------------------------------------------------------------------------------------

export const DICTATION_SCHEMA = {
  type: 'object',
  properties: {
    correct: { type: 'boolean', description: 'true if the learner heard every word right (spelling in kanji or kana does not matter).' },
    score: { type: 'integer', minimum: 0, maximum: 100, description: 'How much of the line they caught.' },
    missed: {
      type: 'array', maxItems: 6,
      items: {
        type: 'object',
        properties: {
          expected: S('The part of the line as actually said (from the transcript).'),
          got: S('What the learner wrote for it ("" if they left it out).'),
          kind: { type: 'string', enum: MISSED_KINDS },
          note: S('One short English sentence on why it is easy to mishear.'),
        },
        required: ['expected', 'got', 'kind', 'note'],
      },
    },
    feedback: S('1–2 short, kind English sentences: what they caught and the main thing to listen for.'),
  },
  required: ['correct', 'score', 'missed', 'feedback'],
};

/** Pure. Lenient normalisation of a gradeDictation response. */
export function normaliseGrade(raw) {
  if (!isObj(raw)) throw bad('Dictation: invalid response');
  const missed = asArray(raw.missed).filter(isObj).map((m) => ({
    expected: clip(m.expected, 120), got: clip(m.got, 120),
    kind: MISSED_KINDS.includes(m.kind) ? m.kind : (m.kind === 'sokuon' ? 'small_tsu' : 'other'),
    note: clip(m.note, 300),
  })).filter((m) => m.expected || m.got).slice(0, 6);
  const saidCorrect = raw.correct === true || raw.correct === 'true';
  const correct = saidCorrect && !missed.length;
  let score = Math.round(toNumber(raw.score));
  if (!Number.isFinite(score)) score = correct ? 100 : Math.max(0, 90 - 15 * missed.length);
  score = correct ? 100 : Math.min(99, Math.max(0, score));
  const hasVerdict = typeof raw.correct === 'boolean' || raw.correct === 'true' || raw.correct === 'false' || Number.isFinite(toNumber(raw.score));
  if (!hasVerdict && !missed.length) throw bad('Dictation: empty response');
  const feedback = clip(raw.feedback, 600) || (correct ? 'You caught every word.' : 'Close — compare your line with the transcript.');
  return { correct, score, missed, feedback };
}

/**
 * Local shortcut first (no request); otherwise one cheap text-only call.
 * @returns {Promise<{correct:boolean, score:number, missed:object[], feedback:string}>}
 */
export async function gradeDictation({ apiKey, model, line, typed, level = 'N3', signal, onProgress } = {}) {
  if (signal?.aborted) throw new AIError('aborted', 'Aborted');
  const ja = clip(line?.ja, 300);
  if (!ja) throw bad('No line to grade against');
  const answer = clip(typed, 400);
  if (localDictationMatch(answer, line)) return { correct: true, score: 100, missed: [], feedback: '' };
  if (!normaliseDictation(answer)) {
    return { correct: false, score: 0, missed: [{ expected: ja, got: '', kind: 'other', note: 'Nothing typed yet.' }], feedback: 'Type what you hear — even a few words help.' };
  }
  const reading = kanaOnly(asText(line?.reading)) ? clip(line.reading, 400) : '';
  const system = `You grade a Japanese dictation exercise: a learner (JLPT ${levelProfile(level).level}) listened to one line of native speech and typed what they heard. Compare by SOUND and words, not spelling. Return one JSON object matching the schema.
- Kanji vs kana spelling, katakana vs hiragana, spaces and punctuation are NEVER mistakes. A kana-only answer that matches the reading is fully correct.
- Fillers (えっと, あの) the learner left out: list them only as kind "word" with a note, and do not lower the score much.
- missed: each place they misheard or left out, with the correct part from the transcript, what they wrote, and kind: long_vowel (おう/ー/ええ lengths), small_tsu (っ), particle (は/が/を/に/で… missing or wrong), contraction (〜ちゃう, 〜てる, 〜じゃ, 〜んだ…), ending (verb/adjective/sentence ending, e.g. ます/ました, よね), word (a different or missing word), other.
- score 0–100 = share of the line they caught. correct = true only when nothing was misheard (then missed is []).
- feedback: 1–2 short, kind English sentences. Never invent errors.`;
  const user = [
    `Transcript: ${ja}`,
    reading ? `Reading: ${reading}` : '',
    `Learner typed: ${answer}`,
  ].filter(Boolean).join('\n');
  const { data } = await run({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: DICTATION_SCHEMA,
    timeoutMs: listenConfig.gradeTimeoutMs, maxOutputTokens: listenConfig.gradeMaxTokens, maxModels: listenConfig.gradeMaxModels,
    what: 'a dictation check',
  });
  return normaliseGrade(data);
}

// ---------------------------------------------------------------------------------------------------------------
// Transport wrapper (same as lesson-ai.js)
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
