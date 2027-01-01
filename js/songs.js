// js/songs.js — 歌 Songs (Media agent): study the words of Japanese songs the learner likes. Isomorphic (browser + Node).
//
// COPYRIGHT RULE (strict): this module never asks for, keeps or returns song LYRICS. Allowed output: single words / short
// set phrases (≤ 4 words) as vocabulary, a theme summary and grammar/style notes in our own words, and example sentences
// WE write (the model is told they must not come from the song). lyricGuard() rejects any field (other than our own
// example sentences) that holds a run of more than 12 Japanese characters or a long quotation — i.e. anything that looks
// like a lyric line. Only the validated object is cached. The licensed lyrics stay on YouTube Music (lyricsUrl()).
//
//   parseSongUrl(text)        → { videoId, listId, start } | null   (youtube.com / music.youtube.com / youtu.be, playlists)
//   lyricsUrl(videoId)        → https://music.youtube.com/watch?v=ID (YouTube Music's Lyrics tab)
//   analyzeSong({ apiKey, model, videoId, title, durationSec, level, signal }) → SongAnalysis (ONE Gemini call)
//   normaliseSong(raw, { durationSec }) → SongAnalysis (pure validator; throws AIError)
//   lyricGuard(text, { maxJa }) → true when the text is safe (no lyric-like line)
//   catchScore / createCatchGame — "Catch the word" (pure)
//   songCardSpec(word, song)  → review-card spec (active recall, natural register)
//
// SongAnalysis = { version:1, music:'japanese', titleJa, artist, theme,
//   words:[{ word, reading, meaning, t /*s, approx first occurrence or null*/, example, exampleEn, register:'everyday'|'song'|'written', songNote }],
//   notes:[{ title, explain, example, exampleEn }], rejected /*count of fields the lyric guard dropped*/ }

import { activeLang, hasStudyText } from './lang.js';
import { AIError, generateJson, generationConfig, asText, asArray, isObj } from './ai.js';

export { AIError };

export const songConfig = {
  timeoutMs: 150000,
  maxTokens: 12288,
  maxModels: 3,
  maxVideoSec: 480,          // Gemini reads at most the first 8 min (a song; bounds the free quota)
  mediaResolution: 'MEDIA_RESOLUTION_LOW',
  minWords: 4,
};

const ID_RE = /^[A-Za-z0-9_-]{11}$/;
const LIST_RE = /^[A-Za-z0-9_-]{10,80}$/;
const JA_CH = '\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Han}\\p{Script=Hangul}ー々〆〜ヶ'; // Hangul too: the lyric guard covers Korean songs
/** A Japanese run: Japanese chars, allowing ONE space / 、 / ・ between them (lyric lines are often spaced). */
const jaRunRe = (n) => new RegExp(`(?:[${JA_CH}][\\s\\u3000、・,]?){${n},}`, 'u');
const hasJa = (s) => hasStudyText(s); // the study language: Japanese, or Hangul in Korean mode
const clip = (v, n) => asText(v).replace(/\s+/g, ' ').trim().slice(0, n).trim();
const S = (description) => ({ type: 'string', description });
const bad = (msg) => new AIError('bad_response', msg);

// ---------------------------------------------------------------------------------------------------------------
// URLs (pure)
// ---------------------------------------------------------------------------------------------------------------

function toSec(v) {
  const s = String(v ?? '').trim();
  if (!s) return 0;
  if (/^\d+(\.\d+)?s?$/.test(s)) return Math.floor(parseFloat(s));
  const hms = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (hms && (hms[1] || hms[2] || hms[3])) return (Number(hms[1]) || 0) * 3600 + (Number(hms[2]) || 0) * 60 + (Number(hms[3]) || 0);
  const col = s.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (col) return (Number(col[1]) || 0) * 3600 + Number(col[2]) * 60 + Number(col[3]);
  return 0;
}

/**
 * Pure. YouTube / YouTube Music links → { videoId, listId, start } (either id may be ''), or null.
 * Handles music.youtube.com/watch?v=…&list=…, music.youtube.com/playlist?list=…, youtube.com/playlist?list=…,
 * youtube.com/watch?v=…&list=…, youtu.be/ID?list=…, /shorts/, /embed/, /live/, bare 11-char ids, t=/start=.
 * Mixes (RD…) and "liked music" (LM) can't be read by the embedded player, so they count as no list.
 */
export function parseSongUrl(input) {
  const text = String(input ?? '').trim();
  if (!text) return null;
  if (ID_RE.test(text)) return { videoId: text, listId: '', start: 0 };
  let url;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  let id = '';
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be') id = parts[0] || '';
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (parts[0] === 'watch' || parts[0] === 'playlist' || !parts.length) id = url.searchParams.get('v') || '';
    else if (parts[0] === 'browse' && /^VL/.test(parts[1] || '')) url.searchParams.set('list', parts[1].slice(2)); // music.youtube.com/browse/VLPL…
    else if (['shorts', 'embed', 'live', 'v', 'e'].includes(parts[0])) id = parts[1] || '';
    else if (parts[0] === 'attribution_link') id = url.searchParams.get('v') || '';
    else return null;
  } else return null;
  let listId = url.searchParams.get('list') || '';
  if (!LIST_RE.test(listId) || /^(RD|LM$|WL$)/.test(listId)) listId = '';
  if (id && !ID_RE.test(id)) id = '';
  if (!id && !listId) return null;
  const hashT = (url.hash.match(/[#&]t=([^&]+)/) || [])[1];
  const start = Math.max(0, toSec(url.searchParams.get('t') || url.searchParams.get('start') || hashT || ''));
  return { videoId: id, listId, start };
}

/** The licensed lyrics live on YouTube Music's Lyrics tab. */
export const lyricsUrl = (videoId) => `https://music.youtube.com/watch?v=${encodeURIComponent(String(videoId || ''))}`;
export const watchUrl = (videoId) => `https://www.youtube.com/watch?v=${encodeURIComponent(String(videoId || ''))}`;
export const playlistUrl = (listId) => `https://music.youtube.com/playlist?list=${encodeURIComponent(String(listId || ''))}`;

// ---------------------------------------------------------------------------------------------------------------
// Lyric guard (pure)
// ---------------------------------------------------------------------------------------------------------------

/**
 * Pure. true when `text` is safe to show: no run of more than `maxJa` Japanese characters (spaces / 、 between them don't
 * break a run), no quoted English/romaji span of 6+ words (a translated or romanised lyric line) and no quoted Japanese
 * span of more than 8 characters (a quoted line).
 */
export function lyricGuard(text, { maxJa = 12 } = {}) {
  const s = String(text ?? '');
  if (!s) return true;
  if (jaRunRe(maxJa + 1).test(s)) return false;
  const quoted = s.match(/["“”「『«][^"“”「」『』«»]{0,200}["“”」』»]/g) || [];
  for (const q of quoted) {
    const inner = q.replace(/^.|.$/g, '').trim();
    if (inner.split(/\s+/).filter(Boolean).length >= 6) return false;
    if ((inner.match(new RegExp(`[${JA_CH}]`, 'gu')) || []).length > 8) return false; // a quoted Japanese line
  }
  return true;
}

// ---------------------------------------------------------------------------------------------------------------
// Gemini: one call per song
// ---------------------------------------------------------------------------------------------------------------

const REGISTERS = ['everyday', 'song', 'written'];
const MUSIC = ['japanese', 'no_japanese', 'not_song'];

export const SONG_SCHEMA = {
  type: 'object',
  properties: {
    music: { type: 'string', enum: MUSIC, description: 'japanese = a song with Japanese vocals; no_japanese = instrumental or not sung in Japanese; not_song = not music.' },
    titleJa: S('The song title as officially written (Japanese if it has one). "" if unsure. Max 30 characters.'),
    artist: S('The artist name as officially written. "" if unsure.'),
    theme: S('2–3 English sentences IN YOUR OWN WORDS: what the song is about and its mood. Never quote or translate any line.'),
    words: {
      type: 'array', minItems: 8, maxItems: 15,
      items: {
        type: 'object',
        properties: {
          word: S('ONE word or a short set phrase (max 4 words, max 10 characters) that is sung in the song, in dictionary form. Never a lyric line.'),
          reading: S('Hiragana reading (katakana words may stay katakana).'),
          meaning: S('Short English meaning (max 8 words).'),
          t: { type: 'number', description: 'Approximate seconds from the start of the video where this word is first clearly sung.' },
          example: S('A NEW sentence YOU write — NOT from the song — that a native speaker would really say in everyday conversation (casual, between friends) using the word. Max 30 characters.'),
          exampleEn: S('English translation of your example.'),
          register: { type: 'string', enum: REGISTERS, description: 'everyday = used the same way in conversation; song = mainly poetic / song language; written = mainly written or formal.' },
          songNote: S('Only for register "song" or "written": one English sentence on how conversation differs, e.g. "Songs use 君 for \'you\'; in conversation you\'d use the person\'s name or leave \'you\' out." Else "".'),
        },
        required: ['word', 'reading', 'meaning', 't', 'example', 'exampleEn', 'register', 'songNote'],
      },
    },
    notes: {
      type: 'array', minItems: 2, maxItems: 4,
      items: {
        type: 'object',
        properties: {
          title: S('Short English title naming the pattern, e.g. "〜てく (= 〜ていく)" or "Dropped particles". Max 40 characters.'),
          explain: S('2–3 English sentences in your own words: what the pattern or style is and how everyday speech compares. Do not quote lines.'),
          example: S('A NEW natural spoken sentence YOU write showing the pattern — NOT from the song. Max 30 characters.'),
          exampleEn: S('English translation of your example.'),
        },
        required: ['title', 'explain', 'example', 'exampleEn'],
      },
    },
  },
  required: ['music', 'titleJa', 'artist', 'theme', 'words', 'notes'],
};

/** Pure. System instruction. */
export function buildSongSystem(level = 'N3') {
  return `You help an adult native English speaker who is learning Japanese (JLPT ${level}) study the vocabulary of a Japanese song they like.
COPYRIGHT — STRICT: never write the song's lyrics. No lines, no line fragments longer than 4 words, no transcription, no translation or romaji of any line, no paraphrase that follows the lyrics line by line. Individual words and short set phrases are fine; everything else is in your own words, and every example sentence is a NEW sentence you write that does not come from the song.
Return ONE JSON object matching the schema.`;
}

/** Pure. User prompt (after the video part). */
export function buildSongPrompt({ title = '', level = 'N3' } = {}) {
  const t = clip(title, 120);
  return [
    `The attached video is a song${t ? ` (shown on YouTube as "${t}")` : ''}. Listen to the vocals.`,
    '1. music: "japanese" if it is a song with Japanese vocals; otherwise "no_japanese" or "not_song" and return empty arrays.',
    '2. titleJa / artist: as officially written ("" if unsure).',
    '3. theme: 2–3 English sentences in your own words about what the song is about and how it feels. Do not quote or translate any line.',
    `4. words: 8–15 words or short set phrases (max 4 words) actually sung in the song that are useful for a ${level} learner — prefer ones that also matter in everyday Japanese, plus the song's key emotional words. Dictionary form. t = approximate seconds from the start of the video where it is FIRST clearly sung (your best estimate).`,
    '   example: write a NEW short sentence (max 30 characters) that a native speaker would actually say to a friend in everyday life — natural casual speech with the contractions people really use (〜てる, 〜ちゃった, 〜じゃん). It must NOT come from the song. For a written/formal word, a neutral written-style example is fine.',
    '   register: "song" for words or usages that are mainly poetic or song language (君 and 僕 as used in songs, 〜ゆく, 永遠, 涙, 夢 in a lofty sense …) and say in songNote how conversation differs (e.g. "Songs use 君 for \'you\'; in conversation you\'d use the person\'s name or leave \'you\' out."). "written" for mainly written words. Otherwise "everyday" and songNote "".',
    '5. notes: 2–4 grammar or style points heard in the song (e.g. dropped particles, 〜てく / 〜ちゃう contractions, archaic or literary forms, 〜ないで as a request, sentence-final ね/よ/さ). Explain each in your own words with a NEW natural example sentence of your own.',
    'Remember: no lyric lines anywhere. If you are unsure what a word is, leave it out.',
  ].join('\n');
}

/** Pure. generateContent body. */
export function buildSongBody({ videoId, title, durationSec, level, model, schemaStyle = 'responseFormat', thinking = true, mediaResolution = songConfig.mediaResolution } = {}) {
  const gc = generationConfig({ model, schemaStyle, thinking, schema: SONG_SCHEMA, maxOutputTokens: songConfig.maxTokens });
  if (mediaResolution) gc.mediaResolution = mediaResolution;
  const dur = Number(durationSec) || 0;
  const part = { fileData: { fileUri: watchUrl(videoId) } };
  if (dur > songConfig.maxVideoSec) part.videoMetadata = { startOffset: '0s', endOffset: `${songConfig.maxVideoSec}s` };
  return {
    systemInstruction: { parts: [{ text: buildSongSystem(level) }] },
    contents: [{ role: 'user', parts: [part, { text: buildSongPrompt({ title, level }) }] }],
    generationConfig: gc,
  };
}

function timeOf(v, maxT) {
  let n = typeof v === 'number' ? v : NaN;
  if (typeof v === 'string' && v.trim()) n = /:/.test(v) ? toSec(v) : parseFloat(v);
  if (!Number.isFinite(n) || n < 0) return null;
  if (maxT && n > maxT + 5) return null;
  return Math.round(n * 10) / 10;
}

/**
 * Pure. Validates a song analysis and applies the lyric guard. Drops (and counts in `rejected`) every word / note whose
 * non-example fields look like lyrics; our own example sentences are length-capped instead (≤ 40 chars).
 * Throws AIError('no_speech') for non-Japanese / instrumental input, AIError('bad_response') if too little survives.
 */
export function normaliseSong(raw, { durationSec = 0 } = {}) {
  if (!isObj(raw)) throw bad('Song: invalid response');
  const music = MUSIC.includes(raw.music) ? raw.music : 'japanese';
  if (music !== 'japanese') throw new AIError('no_speech', music === 'not_song' ? 'This doesn’t seem to be a song.' : `No ${activeLang() === 'ko' ? 'Korean' : 'Japanese'} vocals found in this song.`);
  let rejected = 0;
  const safe = (s, opts) => { const ok = lyricGuard(s, opts); if (!ok) rejected++; return ok; };
  const maxT = Number(durationSec) > 0 ? Number(durationSec) : 0;
  const example = (s) => { const e = clip(s, 60); return hasJa(e) && e.length <= 40 ? e : ''; };

  const words = [];
  for (const w of asArray(raw.words)) {
    if (!isObj(w)) continue;
    const word = clip(w.word, 24);
    if (!hasJa(word) || word.length > 12 || (word.match(/\s/g) || []).length > 3) { rejected++; continue; }
    if (words.some((x) => x.word === word)) continue;
    const reading = clip(w.reading, 30);
    const meaning = clip(w.meaning, 80);
    const songNote = clip(w.songNote, 240);
    if (!safe(word, { maxJa: 10 }) || !safe(reading, { maxJa: 14 }) || !safe(meaning) || !safe(songNote)) continue;
    if (!meaning) continue;
    const ex = example(w.example);
    words.push({
      word, reading: hasJa(reading) && !/\p{Script=Han}/u.test(reading) ? reading : '', meaning,
      t: timeOf(w.t, maxT), example: ex, exampleEn: ex ? clip(w.exampleEn, 160) : '',
      register: REGISTERS.includes(w.register) ? w.register : 'everyday',
      songNote: REGISTERS.includes(w.register) && w.register !== 'everyday' ? songNote : '',
    });
    if (words.length >= 15) break;
  }
  if (words.length < songConfig.minWords) throw bad('Song: too few usable words');

  const notes = [];
  for (const n of asArray(raw.notes)) {
    if (!isObj(n)) continue;
    const title = clip(n.title, 60), explain = clip(n.explain, 600);
    if (!title || !explain || !safe(title) || !safe(explain)) continue;
    const ex = example(n.example);
    notes.push({ title, explain, example: ex, exampleEn: ex ? clip(n.exampleEn, 160) : '' });
    if (notes.length >= 4) break;
  }
  let theme = clip(raw.theme, 600);
  if (theme && !safe(theme)) theme = '';
  let titleJa = clip(raw.titleJa, 40);
  if (titleJa && !safe(titleJa, { maxJa: 30 })) titleJa = '';
  let artist = clip(raw.artist, 60);
  if (artist && !safe(artist, { maxJa: 20 })) artist = '';
  return { version: 1, music, titleJa, artist, theme, words, notes, rejected };
}

function mapVideoError(err) {
  if (!(err instanceof AIError)) return err;
  const inner = err.cause?.error ?? err.cause ?? {};
  const msg = String(inner?.message || '');
  const keyProblem = /api key/i.test(msg) || asArray(inner?.details).some((d) => /API_KEY/.test(String(d?.reason || '')));
  if ((err.status === 403 && msg && !keyProblem) || (err.status === 400 && /private|unlisted|not (publicly )?(available|accessible)|unavailable|file ?uri|youtube/i.test(msg) && !/media_?resolution/i.test(msg))) {
    return new AIError('video_private', `Gemini couldn't open this YouTube video (${msg}).`, { status: err.status, cause: err.cause });
  }
  return err;
}

async function run(opts) {
  try { return await generateJson(opts); } catch (err) {
    if (err instanceof AIError) throw err;
    if (opts.signal?.aborted || err?.name === 'AbortError') throw new AIError('aborted', 'Aborted', { cause: err });
    throw new AIError('bad_response', String(err?.message || err), { cause: err });
  }
}

/** ONE Gemini call: Gemini listens to the public YouTube video and returns the (guarded) breakdown. */
export async function analyzeSong({ apiKey, model, videoId, title = '', durationSec = 0, level = 'N3', signal, onProgress } = {}) {
  const vid = asText(videoId);
  if (!ID_RE.test(vid)) throw bad('Not a YouTube video id');
  const opts = (mediaResolution) => ({
    apiKey, model, signal, onProgress, schema: SONG_SCHEMA,
    makeBody: (m, st) => buildSongBody({ videoId: vid, title, durationSec, level, model: m, mediaResolution, ...st }),
    timeoutMs: songConfig.timeoutMs, maxOutputTokens: songConfig.maxTokens, maxModels: songConfig.maxModels,
    what: 'a vocabulary breakdown of a Japanese song (no lyrics)',
  });
  let data;
  try { ({ data } = await run(opts(songConfig.mediaResolution))); } catch (err) {
    const m = String(err?.cause?.error?.message || err?.message || '');
    if (err instanceof AIError && err.code === 'bad_response' && err.status === 400 && /media_?resolution/i.test(m)) {
      try { ({ data } = await run(opts(null))); } catch (e2) { throw mapVideoError(e2); }
    } else throw mapVideoError(err);
  }
  return normaliseSong(data, { durationSec });
}

// ---------------------------------------------------------------------------------------------------------------
// "Catch the word" (pure)
// ---------------------------------------------------------------------------------------------------------------

export const CATCH = { tol: 3, closeTol: 6, missAfter: 7 };

/** Pure. A tap at tapT for a word first sung at wordT → 'hit' (±tol) | 'close' (±closeTol) | 'early' | 'late'. */
export function catchScore(tapT, wordT, { tol = CATCH.tol, closeTol = CATCH.closeTol } = {}) {
  const off = Math.round((Number(tapT) - Number(wordT)) * 10) / 10;
  if (!Number.isFinite(off)) return { result: 'early', off: 0 };
  const a = Math.abs(off);
  return { result: a <= tol ? 'hit' : a <= closeTol ? 'close' : off < 0 ? 'early' : 'late', off };
}

/**
 * Pure state machine. Words without a timestamp are skipped. One target at a time (in song order):
 *   tap(t)  → { result:'hit'|'close'|'early'|'late', word, off } — hit/close advance; early/late don't (keep listening)
 *   tick(t) → { missed: word } once playback is missAfter s past the word, else null. A jump back (seek) re-opens
 *             words after the new position that weren't caught yet.
 *   current(), done(), results (per word index: 'hit'|'close'|'missed'), summary()
 */
export function createCatchGame(words, opts = {}) {
  const o = { ...CATCH, ...opts };
  const list = asArray(words).filter((w) => w && w.t != null && w.t !== "" && Number.isFinite(Number(w.t))).map((w) => ({ ...w, t: Number(w.t) })).sort((a, b) => a.t - b.t);
  const results = new Array(list.length).fill(null);
  let i = 0, lastT = -1;
  const firstOpen = (from = 0) => { let k = from; while (k < list.length && results[k] && results[k] !== 'missed') k++; return k; };
  const g = {
    words: list, results,
    current: () => list[i] || null,
    index: () => i,
    done: () => i >= list.length,
    tap(t) {
      const w = list[i];
      if (!w) return null;
      const r = catchScore(t, w.t, o);
      if (r.result === 'hit' || r.result === 'close') { results[i] = r.result; i = firstOpen(i + 1); }
      return { ...r, word: w };
    },
    skip() { const w = list[i]; if (!w) return null; results[i] = 'missed'; i = firstOpen(i + 1); return w; },
    tick(t) {
      const now = Number(t) || 0;
      let out = null;
      if (lastT >= 0 && now < lastT - 4) { // seeked back: re-open not-caught words from here
        let k = 0;
        while (k < list.length && list[k].t + o.tol < now) k++;
        for (let j = k; j < list.length; j++) if (results[j] === 'missed') results[j] = null;
        i = firstOpen(k);
      }
      lastT = now;
      const w = list[i];
      if (w && now > w.t + o.missAfter) { results[i] = 'missed'; out = { missed: w }; i = firstOpen(i + 1); }
      return out;
    },
    summary() {
      const hits = results.filter((r) => r === 'hit').length, close = results.filter((r) => r === 'close').length;
      const missed = results.filter((r) => r === 'missed').length;
      const total = list.length;
      return { hits, close, missed, total, caught: hits + close, pct: total ? Math.round(((hits + close) / total) * 100) : 0 };
    },
  };
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// Cards (pure)
// ---------------------------------------------------------------------------------------------------------------

const WRITTEN_LABEL = '(written / formal — not for chat)';

/** Pure. Review-card spec for a song word: active recall (the front never shows the word), our own example only. */
export function songCardSpec(w, song = {}) {
  const word = clip(w?.word, 24);
  const meaning = clip(w?.meaning, 80);
  if (!word || !meaning) return null;
  const ex = clip(w?.example, 60);
  const title = clip(song.titleJa || song.title, 60);
  const cloze = ex && ex.includes(word) ? ex.split(word).join('＿＿') : '';
  const label = w.register === 'written' ? WRITTEN_LABEL : w.register === 'song' ? '(song word)' : '';
  const front = cloze ? `Fill the gap (“${meaning}”${label ? ` ${label}` : ''}): 「${cloze}」` : `“${meaning}”${label ? ` ${label}` : ''} → ${activeLang() === 'ko' ? '한국어' : '日本語'}?${title ? ` (a word from ${title})` : ''}`;
  const reading = w.reading && w.reading !== word ? `（${w.reading}）` : '';
  const exPart = ex ? ` — ${ex}${w.exampleEn ? ` (${clip(w.exampleEn, 160)})` : ''}${w.register === 'written' ? ` ${WRITTEN_LABEL}` : ' (casual, friends)'}` : '';
  const note = w.songNote ? ` · ${clip(w.songNote, 240)}` : '';
  return {
    front, back: `${word}${reading}${exPart}${note}`, answer: word, kind: 'vocab',
    note: `From the song${title ? ` ${title}` : ''}${w.register === 'song' ? ' · song language' : ''}`,
    ...(ex ? { audioText: ex } : {}),
  };
}

/** Pure. "1:23" for seconds. */
export function fmtSec(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
