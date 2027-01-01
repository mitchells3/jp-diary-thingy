// js/picture-ai.js — 写真で話そう Picture talk (Media agent). Isomorphic (browser + Node), no DOM.
// The learner describes an everyday-Japan photo aloud (or types). ONE Gemini call gets the photo as inline base64
// (fetched in the browser from Wikimedia's 800px thumbnail — Gemini can't fetch arbitrary image URLs) plus the learner's
// 16 kHz WAV or typed text, and returns:
//   { version:1, heard:'speech'|'typed', transcript, natural, fixes:[{ original, natural, why }],
//     add:[{ idea, ja, words:[{ word, reading, meaning }] }] (2–3), model, modelEn, encouragement }
// No scores. Everything the learner is meant to SAY (natural, fixes[].natural, add[].ja, model) must SOUND NATIVE
// (ai.js CARD_RULE). Transport = ai.js generateJson (model fallback, retries, key in the x-goog-api-key header only).

import { activeLang, hasStudyText } from './lang.js';
import { AIError, generateJson, blobToBase64, asText, asArray, isObj } from './ai.js';

export { AIError };

export const pictureConfig = { timeoutMs: 90000, maxTokens: 6144, maxModels: 3, maxImageBytes: 4 * 1024 * 1024, maxAudioBytes: 12 * 1024 * 1024 };

const hasJa = (s) => hasStudyText(s); // the study language: Japanese, or Hangul in Korean mode
const clip = (v, n) => asText(v).replace(/[ \t]+/g, ' ').trim().slice(0, n).trim();
const S = (description) => ({ type: 'string', description });
const bad = (msg) => new AIError('bad_response', msg);

export const PICTURE_SCHEMA = {
  type: 'object',
  properties: {
    heard: { type: 'string', enum: ['speech', 'silence', 'not_japanese'], description: 'speech = the learner described the photo in Japanese (spoken or typed); silence = nothing usable; not_japanese = not Japanese.' },
    transcript: S('Exactly what the learner said (verbatim Japanese, keep their mistakes). For typed input copy their text.'),
    natural: S('The learner\'s description as a native speaker would naturally say it — same content and the register the learner chose (casual stays casual). Not a textbook sentence.'),
    fixes: {
      type: 'array', maxItems: 5,
      items: {
        type: 'object',
        properties: {
          original: S('The learner\'s phrase or sentence with the problem (verbatim).'),
          natural: S('How a native would say it.'),
          why: S('One short English sentence: what was wrong or unnatural.'),
        },
        required: ['original', 'natural', 'why'],
      },
    },
    add: {
      type: 'array', minItems: 2, maxItems: 3,
      items: {
        type: 'object',
        properties: {
          idea: S('In English: something visible in the photo they could also mention.'),
          ja: S('A short natural spoken Japanese sentence saying it.'),
          words: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'object', properties: { word: S('Word'), reading: S('Hiragana'), meaning: S('English') }, required: ['word', 'reading', 'meaning'] } },
        },
        required: ['idea', 'ja', 'words'],
      },
    },
    model: S('A model description of the photo: 3–4 natural spoken Japanese sentences, as a native would describe it to a friend.'),
    modelEn: S('English translation of the model description.'),
    encouragement: S('One warm, specific English sentence about what they did well. No score.'),
  },
  required: ['heard', 'transcript', 'natural', 'fixes', 'add', 'model', 'modelEn', 'encouragement'],
};

/** Pure. System instruction. */
export function buildPictureSystem(level = 'N3') {
  return `You are a friendly Japanese speaking coach. An adult English speaker learning Japanese (JLPT ${level}) looks at a photo of an everyday scene in Japan and describes it in Japanese. Give feedback as one JSON object matching the schema.
SOUND NATIVE: everything the learner is meant to say (natural, fixes[].natural, add[].ja, model) must be what a native speaker would actually say when describing a photo to a friend — natural spoken Japanese (〜てる, 〜けど, 〜っぽい, 〜みたい), not stiff textbook sentences or literal translations. Keep the learner's register: if they used です/ます keep it polite, otherwise casual.
Only correct real mistakes or clearly unnatural phrasing; do not rewrite correct Japanese into a different style. Never invent things the learner did not say. No scores.`;
}

/** Pure. User prompt (after the image / audio parts). */
export function buildPicturePrompt({ typed = '', hints = [], scene = '', level = 'N3' } = {}) {
  const h = asArray(hints).map((x) => (isObj(x) ? `${clip(x.word, 20)} (${clip(x.meaning, 40)})` : '')).filter(Boolean).slice(0, 6);
  return [
    'Image 1 is the photo.',
    typed ? `The learner TYPED this description:\n「${clip(typed, 1500)}」` : 'The audio is the learner describing the photo aloud.',
    scene ? `Scene: ${clip(scene, 60)}.` : '',
    h.length ? `Hint words they were shown: ${h.join(', ')}.` : '',
    `1. heard: "speech" if there is a usable Japanese description; "silence" if the audio is silent, too short or just noise; "not_japanese" if it is in another language. Then still fill the other fields as best you can (empty strings / arrays are fine).`,
    '2. transcript: what they said, verbatim, mistakes included.',
    '3. natural: their whole description as a native would say it (same content, same register).',
    '4. fixes: each real mistake or unnatural bit (0–5).',
    `5. add: 2–3 things clearly visible in the photo they did not mention, each with a short natural sentence and 1–3 useful words (with hiragana readings) at about ${level}.`,
    '6. model: your own 3–4 sentence description of the photo as a native would say it to a friend; modelEn = its English.',
    '7. encouragement: one kind, specific English line. No score.',
  ].filter(Boolean).join('\n');
}

/** Pure. One user turn: image part, optional audio part, prompt. */
export function buildPictureParts({ image, audio, typed, hints, scene, level }) {
  const parts = [{ inlineData: { mimeType: image.mimeType || 'image/jpeg', data: image.data } }];
  if (audio?.data && !typed) parts.push({ inlineData: { mimeType: audio.mimeType || 'audio/wav', data: audio.data } });
  parts.push({ text: buildPicturePrompt({ typed, hints, scene, level }) });
  return parts;
}

const word = (w) => (isObj(w) && hasJa(w.word) ? { word: clip(w.word, 30), reading: clip(w.reading, 40), meaning: clip(w.meaning, 80) } : null);

/**
 * Pure. Validates a describePicture response. Throws AIError('no_speech') when nothing usable was said,
 * AIError('bad_response') when the model description is missing.
 */
export function normalisePicture(raw, { typed = '' } = {}) {
  if (!isObj(raw)) throw bad('Picture: invalid response');
  const heard = ['speech', 'silence', 'not_japanese'].includes(raw.heard) ? raw.heard : 'speech';
  let transcript = clip(raw.transcript, 1500);
  if (typed && !hasJa(transcript)) transcript = clip(typed, 1500);
  if (heard === 'not_japanese') throw new AIError('no_speech', `That didn’t sound like ${activeLang() === 'ko' ? 'Korean' : 'Japanese'}.`);
  if (heard === 'silence' || !hasJa(transcript)) throw new AIError('no_speech', 'Gemini couldn’t hear a description.');
  const model = clip(raw.model, 600);
  if (!hasJa(model)) throw bad('Picture: no model description');
  const natural = hasJa(raw.natural) ? clip(raw.natural, 1500) : transcript;
  const fixes = asArray(raw.fixes).filter(isObj).map((f) => ({ original: clip(f.original, 200), natural: clip(f.natural, 200), why: clip(f.why, 300) }))
    .filter((f) => hasJa(f.original) && hasJa(f.natural) && f.original !== f.natural).slice(0, 5);
  const add = asArray(raw.add).filter(isObj).map((a) => ({ idea: clip(a.idea, 200), ja: clip(a.ja, 120), words: asArray(a.words).map(word).filter(Boolean).slice(0, 3) }))
    .filter((a) => a.idea && hasJa(a.ja)).slice(0, 3);
  const encouragement = clip(raw.encouragement, 300) || 'Nice work describing the scene — keep it up!';
  return { version: 1, heard: typed ? 'typed' : 'speech', transcript, natural, fixes, add, model, modelEn: clip(raw.modelEn, 800), encouragement };
}

async function toInline(x, maxBytes, what) {
  if (!x) return null;
  if (x.data) return { mimeType: x.mimeType, data: x.data };
  const blob = x.blob || x;
  if (!blob || typeof blob.arrayBuffer !== 'function') return null;
  if (blob.size > maxBytes) throw new AIError('too_large', `The ${what} is too large to send.`);
  return { mimeType: x.mimeType || blob.type || '', data: await blobToBase64(blob) };
}

/**
 * ONE call. image = { blob } | { data, mimeType }; wavBlob (spoken) OR text (typed).
 * @returns {Promise<object>} see the header
 */
export async function describePicture({ apiKey, model, image, wavBlob, text = '', hints = [], scene = '', level = 'N3', signal, onProgress } = {}) {
  const typed = clip(text, 1500);
  const img = await toInline(image, pictureConfig.maxImageBytes, 'photo');
  if (!img?.data) throw bad('No photo to send');
  if (!/^image\//.test(img.mimeType || '')) img.mimeType = 'image/jpeg';
  const audio = typed ? null : await toInline(wavBlob ? { blob: wavBlob, mimeType: 'audio/wav' } : null, pictureConfig.maxAudioBytes, 'recording');
  if (!typed && !audio?.data) throw new AIError('no_speech', 'Nothing to check yet — record or type a description.');
  if (typed && !hasJa(typed)) throw new AIError('no_speech', `Type your description in ${activeLang() === 'ko' ? 'Korean' : 'Japanese'}.`);
  const parts = buildPictureParts({ image: img, audio, typed, hints, scene, level });
  let data;
  try {
    ({ data } = await generateJson({
      apiKey, model, signal, onProgress, parts, systemInstruction: buildPictureSystem(level), schema: PICTURE_SCHEMA,
      timeoutMs: pictureConfig.timeoutMs, maxOutputTokens: pictureConfig.maxTokens, maxModels: pictureConfig.maxModels,
      what: 'feedback on a spoken photo description',
    }));
  } catch (err) {
    if (err instanceof AIError) throw err;
    if (signal?.aborted || err?.name === 'AbortError') throw new AIError('aborted', 'Aborted', { cause: err });
    throw new AIError('bad_response', String(err?.message || err), { cause: err });
  }
  return normalisePicture(data, { typed });
}

/** Pure. Review cards from a result: fix-it cards for real mistakes, say-it cards for the "you could add" sentences. */
export function pictureCardSpecs(result, { scene = '' } = {}) {
  const out = [];
  const reg = /です|ます|でした|ません/.test(result?.transcript || '') ? '(polite)' : '(casual, friends)';
  for (const f of asArray(result?.fixes)) {
    out.push({ front: `「${f.original}」 — how would a native say this? (describing a photo)`, back: `${f.natural} — ${f.why} ${reg}`.trim(), answer: f.natural, note: `Picture talk${scene ? `: ${scene}` : ''}`, kind: 'correction' });
  }
  for (const a of asArray(result?.add)) {
    const w = a.words?.[0];
    out.push({ front: `Describing a photo to a friend: “${a.idea}” → 日本語?${w ? ` (use the word for “${w.meaning}”)` : ''}`, back: `${a.ja} (casual, friends)${a.words?.length ? ` · ${a.words.map((x) => `${x.word}${x.reading && x.reading !== x.word ? `（${x.reading}）` : ''} ${x.meaning}`).join(' · ')}` : ''}`, answer: a.ja, note: `Picture talk${scene ? `: ${scene}` : ''}`, kind: 'vocab' });
  }
  return out;
}

export function pictureErrorMessage(e) {
  switch (e?.code) {
    case 'auth': return 'Gemini rejected the API key. Check it in Settings.';
    case 'rate_limit': return `Gemini’s free-tier limit was reached. Try again ${e.retryAfterSec ? `in about ${Math.ceil(e.retryAfterSec)} s` : 'in a minute'}.`;
    case 'network': return e?.status >= 500 ? 'Gemini’s servers are busy right now. Retry in a moment.' : 'Couldn’t reach Gemini. Check your connection and retry.';
    case 'model': return 'The selected Gemini model isn’t available for this key. Pick another model in Settings, or retry.';
    case 'no_speech': return `${e.message || 'Gemini couldn’t hear a description.'} Try again — a few sentences are enough.`;
    case 'too_large': return 'That recording is too long — keep it under a minute.';
    case 'bad_response': return 'Gemini sent feedback the app couldn’t use. Retry — it usually works the second time.';
    case 'aborted': return 'Cancelled.';
    default: return `Couldn’t get feedback: ${String(e?.message || 'unknown error').slice(0, 160)}`;
  }
}
