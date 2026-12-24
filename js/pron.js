// pron.js — 音 Sounds drills: pure helpers + native-recording lookup + one Gemini call.
//
//   pickDrills({ entries, stats })          -> contrast sets ranked for this learner (diary notes first)
//   buildListenRound / buildSayRound        -> item lists for round 1 (listen & pick) and round 2 (say it)
//   updateStats / statsSummary              -> per-contrast accuracy, saved in settings key PRON_STATS_KEY
//   moraSplit / pitchLevels                 -> mora counting + H/L line for a word with a Tokyo accent number
//   prebuiltRecording / prebuiltPairAudio   -> recordings verified at build time (ja-pairs.js `audio`), no network
//   lookupNativeAudio / findPairAudio       -> Wikimedia Commons (Lingua Libre) recordings, licence-checked (pre-verified first)
//   checkPairSaid({ apiKey, model, wavBlob, target, other, contrast }) -> { heard:'target'|'other'|'unclear', note }
//
// No DOM. ai.js is imported lazily (only checkPairSaid needs it) so Trends/entry can import this cheaply.

import { CONTRASTS, PAIRS, contrastForNote, contrastById } from './content/ja-pairs.js';

export const PRON_STATS_KEY = 'pronStats';
export const LISTEN_ITEMS = 10;
export const SAY_ITEMS = 5;
export const HISTORY_MAX = 30;

// ---------------------------------------------------------------------------------------------------------------
// Mora + pitch
// ---------------------------------------------------------------------------------------------------------------

const SMALL = new Set([...'ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ']);

/** Pure. Splits kana into morae: small ゃゅょぁ… join the previous kana; っ, ん, ー are their own mora. */
export function moraSplit(reading) {
  const out = [];
  for (const ch of String(reading || '')) {
    if (SMALL.has(ch) && out.length) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

/**
 * Pure. Tokyo pitch line for `reading` with accent number `accent`, plus the following particle.
 * -> { morae, levels:['L'|'H'…], particle:'L'|'H' } or null if the accent is invalid for the word.
 */
export function pitchLevels(reading, accent) {
  const morae = moraSplit(reading);
  const n = Number(accent);
  if (!morae.length || !Number.isInteger(n) || n < 0 || n > morae.length) return null;
  let levels;
  if (n === 0) levels = morae.map((_, i) => (i === 0 ? 'L' : 'H'));
  else if (n === 1) levels = morae.map((_, i) => (i === 0 ? 'H' : 'L'));
  else levels = morae.map((_, i) => (i === 0 ? 'L' : i < n ? 'H' : 'L'));
  if (morae.length === 1 && n === 0) levels = ['L'];
  return { morae, levels, particle: n === 0 ? 'H' : 'L' };
}

/** Pure. "LH(H)" style string. */
export function pitchString(reading, accent) {
  const p = pitchLevels(reading, accent);
  return p ? `${p.levels.join('')}(${p.particle})` : '';
}

/** Pure. Accent type name. */
export function accentName(reading, accent) {
  const m = moraSplit(reading).length, n = Number(accent);
  if (n === 0) return 'heiban (flat)';
  if (n === 1) return 'atamadaka (high start)';
  if (n === m) return 'odaka (drop after the word)';
  return 'nakadaka (drop in the middle)';
}

// ---------------------------------------------------------------------------------------------------------------
// Picking drills for the learner
// ---------------------------------------------------------------------------------------------------------------

/**
 * Pure. Ranks contrast sets: the ones your diary analyses flagged most (recent entries), then weak/untried ones.
 * -> [{ id, label, ja, count, words:[string], accuracy:number|null, sessions, reason }]
 */
export function pickDrills({ entries = [], stats = {}, maxEntries = 30 } = {}) {
  const recent = [...entries].filter((e) => e?.analysis).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, maxEntries);
  const counts = new Map(), words = new Map();
  const add = (id, word) => {
    if (!id || !PAIRS[id]) return;
    counts.set(id, (counts.get(id) || 0) + 1);
    if (word) { const s = words.get(id) || new Set(); s.add(String(word)); words.set(id, s); }
  };
  const nk = (kind, p) => `${kind}:${String(p?.word ?? '').trim()}@${Math.round((Number(p?.time) || 0) * 10) / 10}`; // = feedback.js noteKey
  for (const e of recent) {
    const flags = e.noteFlags || {};
    for (const p of e.analysis.pronunciation || []) if (!flags[nk('pron', p)]) add(contrastForNote(p), p.word);
    for (const p of e.analysis.pitchAccent || []) if (!flags[nk('pitch', p)]) add('pitch', p.word);
  }
  const sum = statsSummary(stats);
  const list = CONTRASTS.map((c) => {
    const s = sum[c.id];
    const count = counts.get(c.id) || 0;
    const accuracy = s ? s.accuracy : null;
    const reason = count ? `Came up ${count}× in your recent diary feedback`
      : accuracy != null && accuracy < 80 ? `${accuracy}% so far — worth another round`
        : accuracy == null ? 'Not tried yet' : `${accuracy}% so far`;
    return { id: c.id, label: c.label, ja: c.ja, count, words: [...(words.get(c.id) || [])].slice(0, 4), accuracy, sessions: s?.sessions || 0, reason };
  });
  const weak = (x) => (x.accuracy == null ? 60 : x.accuracy); // untried sits between weak and strong
  return list.sort((a, b) => (b.count - a.count) || (weak(a) - weak(b)) || (CONTRASTS.findIndex((c) => c.id === a.id) - CONTRASTS.findIndex((c) => c.id === b.id)));
}

// ---------------------------------------------------------------------------------------------------------------
// Rounds
// ---------------------------------------------------------------------------------------------------------------

function shuffle(arr, rng) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/**
 * Pure. Round 1 items: [{ pairId, side:'a'|'b' }] — every usable pair at least once (when n allows), both sides
 * roughly balanced, never the same pair twice in a row when avoidable.
 */
export function buildListenRound(pairs, { n = LISTEN_ITEMS, rng = Math.random } = {}) {
  const ps = (pairs || []).filter(Boolean);
  if (!ps.length) return [];
  const pool = [];
  while (pool.length < n) for (const p of shuffle(ps, rng)) { if (pool.length < n) pool.push(p); }
  const sides = shuffle(pool.map((_, i) => (i % 2 ? 'a' : 'b')), rng); // half a, half b
  const items = pool.map((p, i) => ({ pairId: p.id, side: sides[i] }));
  const out = shuffle(items, rng);
  for (let i = 1; i < out.length; i++) { // break up repeats of the same pair
    if (out[i].pairId !== out[i - 1].pairId) continue;
    const j = out.findIndex((x, k) => k > i && x.pairId !== out[i - 1].pairId);
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Pure. Round 2 items: [{ pairId, side }] — n different pairs where possible. */
export function buildSayRound(pairs, { n = SAY_ITEMS, rng = Math.random } = {}) {
  const ps = shuffle((pairs || []).filter(Boolean), rng);
  if (!ps.length) return [];
  const out = [];
  for (let i = 0; i < n; i++) out.push({ pairId: ps[i % ps.length].id, side: rng() < 0.5 ? 'a' : 'b' });
  return out;
}

export const otherSide = (side) => (side === 'a' ? 'b' : 'a');

// ---------------------------------------------------------------------------------------------------------------
// Stats (settings key PRON_STATS_KEY): { [contrastId]: { listen:{right,total}, say:{right,total}, history:[…], last } }
// ---------------------------------------------------------------------------------------------------------------

const pct = (r, t) => (t > 0 ? Math.round((100 * r) / t) : null);

/** Pure. Returns a NEW stats object with one finished session added. */
export function updateStats(stats, contrastId, { listen = null, say = null, date = '', at = Date.now() } = {}) {
  const base = stats && typeof stats === 'object' ? stats : {};
  if (!contrastById(contrastId)) return base;
  const cur = base[contrastId] || {};
  const acc = (prev, r) => {
    const p = prev || { right: 0, total: 0 };
    if (!r || !(r.total > 0)) return p;
    return { right: p.right + Math.max(0, Math.min(r.total, r.right | 0)), total: p.total + (r.total | 0) };
  };
  const rec = { date, at, listen: listen && listen.total > 0 ? { right: listen.right | 0, total: listen.total | 0 } : null,
    say: say && say.total > 0 ? { right: say.right | 0, total: say.total | 0 } : null };
  if (!rec.listen && !rec.say) return base;
  return {
    ...base,
    [contrastId]: {
      listen: acc(cur.listen, listen), say: acc(cur.say, say),
      history: [...(cur.history || []), rec].slice(-HISTORY_MAX), last: at,
    },
  };
}

/** Pure. { [id]: { listenPct, sayPct, accuracy (recent, both rounds), sessions, last, trend:[pct…] } } */
export function statsSummary(stats) {
  const out = {};
  for (const c of CONTRASTS) {
    const s = stats?.[c.id];
    if (!s || !(s.history || []).length) continue;
    const recent = s.history.slice(-5);
    let r = 0, t = 0;
    for (const h of recent) for (const k of ['listen', 'say']) if (h[k]) { r += h[k].right; t += h[k].total; }
    out[c.id] = {
      listenPct: pct(s.listen?.right || 0, s.listen?.total || 0), sayPct: pct(s.say?.right || 0, s.say?.total || 0),
      accuracy: pct(r, t), sessions: s.history.length, last: s.last || 0,
      trend: s.history.map((h) => pct((h.listen?.right || 0) + (h.say?.right || 0), (h.listen?.total || 0) + (h.say?.total || 0))),
    };
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Native recordings: Wikimedia Commons / Lingua Libre (Japanese = Wikidata Q5287)
// ---------------------------------------------------------------------------------------------------------------

export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
const AUDIO_CACHE_KEY = 'hn-pron-audio-v1';
const FOUND_TTL = 30 * 86400e3, NONE_TTL = 3 * 86400e3;

const reEsc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Pure. Commons API URL that finds Lingua Libre Japanese files for `term` with url + licence metadata. */
export function commonsSearchUrl(term) {
  const q = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', origin: '*',
    generator: 'search', gsrnamespace: '6', gsrlimit: '20',
    gsrsearch: `intitle:"LL-Q5287 (jpn)" intitle:"${String(term).replace(/"/g, '')}"`,
    prop: 'imageinfo', iiprop: 'url|extmetadata', iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|UsageTerms',
  });
  return `${COMMONS_API}?${q}`;
}

/** Pure. Free licences we accept (attribution shown): CC BY, CC BY-SA, CC0, public domain. Not NC/ND. */
export function isFreeLicence(name) {
  const s = String(name || '').trim();
  if (!s || /\bNC\b|\bND\b|non-?commercial|no-?deriv/i.test(s)) return false;
  return /^CC[ -]BY(-SA)?\b/i.test(s) || /^CC0\b/i.test(s) || /public domain|^PD\b/i.test(s);
}

const stripHtml = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, '\'').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

/**
 * Pure. Commons API JSON -> recordings of exactly `term`:
 * [{ url, page, title, speaker, author, licence, licenceUrl }]. Files that aren't exactly "LL-Q5287 (jpn)-<speaker>-<term>.<audio>"
 * or aren't freely licensed are dropped.
 */
export function parseCommonsResult(json, term) {
  const pages = json?.query?.pages;
  const list = Array.isArray(pages) ? pages : pages && typeof pages === 'object' ? Object.values(pages) : [];
  const re = new RegExp(`^File:LL-Q5287 \\(jpn\\)-(.+)-${reEsc(term)}\\.(wav|ogg|oga|flac|mp3|webm)$`);
  const out = [];
  for (const p of list) {
    const m = re.exec(String(p?.title || ''));
    const ii = Array.isArray(p?.imageinfo) ? p.imageinfo[0] : null;
    if (!m || !ii?.url || !/^https:\/\/upload\.wikimedia\.org\//.test(ii.url)) continue;
    const md = ii.extmetadata || {};
    const licence = stripHtml(md.LicenseShortName?.value || md.UsageTerms?.value);
    if (!isFreeLicence(licence)) continue;
    out.push({
      url: ii.url,
      page: /^https:\/\/commons\.wikimedia\.org\//.test(ii.descriptionurl || '') ? ii.descriptionurl : `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      title: p.title, speaker: m[1], author: stripHtml(md.Artist?.value) || m[1], licence,
      licenceUrl: /^https?:\/\/(creativecommons\.org|commons\.wikimedia\.org|en\.wikipedia\.org)\//.test(md.LicenseUrl?.value || '') ? md.LicenseUrl.value : '',
    });
  }
  return out.sort((a, b) => a.speaker.localeCompare(b.speaker));
}

function readCache() { try { return JSON.parse(globalThis.localStorage?.getItem(AUDIO_CACHE_KEY) || '{}') || {}; } catch { return {}; } }
function writeCache(c) { try { globalThis.localStorage?.setItem(AUDIO_CACHE_KEY, JSON.stringify(c)); } catch { /* private mode / full */ } }

/**
 * Recordings of `term` (cached in localStorage). Network errors -> [] and nothing cached (try again next time).
 * opts.fetch for tests; opts.signal; opts.now.
 */
export async function lookupNativeAudio(term, { fetch: f = globalThis.fetch, signal, now = Date.now(), cache = true } = {}) {
  const key = String(term || '').trim();
  if (!key || typeof f !== 'function') return [];
  const c = cache ? readCache() : {};
  const hit = c[key];
  if (hit && now - hit.t < (hit.recs?.length ? FOUND_TTL : NONE_TTL)) return hit.recs || [];
  let recs;
  try {
    const r = await f(commonsSearchUrl(key), { signal, headers: { Accept: 'application/json' } });
    if (!r?.ok) return [];
    recs = parseCommonsResult(await r.json(), key);
  } catch { return []; }
  if (cache) { const c2 = readCache(); c2[key] = { t: now, recs }; writeCache(c2); }
  return recs;
}

/** Pure. Search terms for a word: the written form, then the reading (not for pitch — kana is ambiguous there). */
export function searchTerms(word, contrastId) {
  const t = [word.word];
  if (contrastId !== 'pitch' && word.reading && word.reading !== word.word) t.push(word.reading);
  return t;
}

/**
 * Pure. Choose one recording per word, preferring ONE speaker who recorded both (so the voice gives nothing away).
 * -> { a, b } or null when either side has none.
 */
export function choosePairRecordings(aRecs, bRecs) {
  if (!aRecs?.length || !bRecs?.length) return null;
  for (const a of aRecs) { const b = bRecs.find((x) => x.speaker === a.speaker); if (b) return { a, b, sameSpeaker: true }; }
  return { a: aRecs[0], b: bRecs[0], sameSpeaker: false };
}

const LICENCE_URLS = [
  [/^CC BY-SA (\d\.\d)$/i, (v) => `https://creativecommons.org/licenses/by-sa/${v}/`],
  [/^CC BY (\d\.\d)$/i, (v) => `https://creativecommons.org/licenses/by/${v}/`],
  [/^CC0$/i, () => 'https://creativecommons.org/publicdomain/zero/1.0/'],
];

/**
 * Pure. The build-time verified recording of a word (ja-pairs.js `audio`), in the same shape as a run-time lookup
 * result, or null. Re-checks the URL host and licence so a bad data edit can't slip through.
 */
export function prebuiltRecording(word) {
  const a = word?.audio;
  if (!a || !/^https:\/\/upload\.wikimedia\.org\//.test(a.url || '') || !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(a.page || '')) return null;
  if (!isFreeLicence(a.licence) || !a.author) return null;
  let title = '';
  try { title = decodeURIComponent(a.page.replace(/^https:\/\/commons\.wikimedia\.org\/wiki\//, '')).replace(/_/g, ' '); } catch { title = 'File'; }
  let licenceUrl = '';
  for (const [re, fn] of LICENCE_URLS) { const m = re.exec(a.licence); if (m) { licenceUrl = fn(m[1]); break; } }
  return { url: a.url, page: a.page, title, speaker: a.speaker || a.author, author: a.author, licence: a.licence, licenceUrl, prebuilt: true };
}

/** Pure. Pairs of a contrast with verified native audio for BOTH words (no network needed): { [pairId]: { a, b, sameSpeaker } }. */
export function prebuiltPairAudio(contrastId) {
  const out = {};
  for (const p of PAIRS[contrastId] || []) {
    const a = prebuiltRecording(p.a), b = prebuiltRecording(p.b);
    if (a && b) out[p.id] = { a, b, sameSpeaker: a.speaker === b.speaker };
  }
  return out;
}

/**
 * Recordings for every pair of a contrast: { [pairId]: { a, b, sameSpeaker } } (pairs with none are absent).
 * Words with a pre-verified `audio` entry use it; only the others are looked up on Commons at run time.
 */
export async function findPairAudio(contrastId, { fetch: f, signal, concurrency = 3, onProgress } = {}) {
  const pairs = PAIRS[contrastId] || [];
  const words = [];
  const found = new Map(); // `${pairId}:${side}` -> recs
  for (const p of pairs) for (const s of ['a', 'b']) {
    const pre = prebuiltRecording(p[s]);
    if (pre) found.set(`${p.id}:${s}`, [pre]);
    else words.push({ p, s, w: p[s] });
  }
  const total = pairs.length * 2;
  let done = total - words.length, i = 0;
  if (done) { try { onProgress?.(done, total); } catch { /* */ } }
  async function worker() {
    while (i < words.length) {
      const { p, s, w } = words[i++];
      let recs = [];
      for (const term of searchTerms(w, contrastId)) {
        if (signal?.aborted) return;
        recs = await lookupNativeAudio(term, { fetch: f, signal });
        if (recs.length) break;
      }
      found.set(`${p.id}:${s}`, recs);
      done++; try { onProgress?.(done, total); } catch { /* */ }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  const out = {};
  for (const p of pairs) { const ch = choosePairRecordings(found.get(`${p.id}:a`), found.get(`${p.id}:b`)); if (ch) out[p.id] = ch; }
  return out;
}

/** Pure. Pairs usable for listening: pitch needs native audio for both words; other sets can use the AI voice. */
export function usableListenPairs(contrastId, audioMap = {}, { ttsAvailable = true } = {}) {
  const c = contrastById(contrastId);
  const pairs = PAIRS[contrastId] || [];
  if (!c) return [];
  if (c.voice === 'native-only') return pairs.filter((p) => audioMap[p.id]);
  return ttsAvailable ? pairs : pairs.filter((p) => audioMap[p.id]);
}

/** Pure. Unique attribution lines for the recordings in `audioMap`. */
export function attributions(audioMap = {}) {
  const seen = new Map();
  for (const v of Object.values(audioMap)) for (const r of [v.a, v.b]) if (r && !seen.has(r.url)) seen.set(r.url, r);
  return [...seen.values()];
}

// ---------------------------------------------------------------------------------------------------------------
// Gemini: which of the two words did the learner say?
// ---------------------------------------------------------------------------------------------------------------

export const PAIR_SAID_SCHEMA = {
  type: 'object',
  properties: {
    heard: { type: 'string', enum: ['target', 'other', 'unclear'] },
    transcript: { type: 'string' },
    note: { type: 'string' },
  },
  required: ['heard', 'note'],
};

const wordLine = (w) => `${w.word}（${w.reading}）“${w.meaning}”${Number.isInteger(w.accent) ? ` — Tokyo accent ${w.accent}: ${pitchString(w.reading, w.accent)}` : ''}`;

/** Pure. Prompt for checkPairSaid. */
export function buildPairSaidPrompt({ target, other, contrast }) {
  const c = contrastById(contrast) || { label: 'the difference between the two words' };
  const pitch = contrast === 'pitch';
  const system = `You are a strict, fair Japanese pronunciation judge for an English-speaking learner (JLPT N3). You hear a short recording of the learner saying ONE word. Decide which of two minimal-pair words a native Tokyo-Japanese listener would understand. Judge only the contrast "${c.label}"${pitch ? ' — i.e. the high/low pitch pattern (where the pitch drops), not loudness' : ''}. Ignore a foreign accent elsewhere. If there is no clear speech, a different word, or you genuinely cannot tell, answer "unclear". Never guess "target" to be kind. "note" is ONE short English sentence of what you heard and, if wrong, how to fix it (beats/mora, length, voicing${pitch ? ', where the pitch should drop' : ''}). No praise padding.`;
  const user = `The learner was asked to say: ${wordLine(target)}
The other word of the pair: ${wordLine(other)}
Return JSON: heard = "target" if it sounded like the asked word, "other" if it sounded like the other word, "unclear" otherwise; transcript = kana of what you heard; note.`;
  return { system, user };
}

/** Pure. Validates the model's answer. */
export function normalisePairSaid(raw) {
  const heard = ['target', 'other', 'unclear'].includes(raw?.heard) ? raw.heard : 'unclear';
  const note = String(raw?.note || '').trim().slice(0, 300);
  const transcript = String(raw?.transcript || '').trim().slice(0, 40);
  return { heard, note, transcript };
}

/**
 * One Gemini call (inline WAV, like repeat checks). target/other = Word objects from ja-pairs.js.
 * -> { heard:'target'|'other'|'unclear', note, transcript }. Throws AIError (auth, rate_limit, network, …).
 */
export async function checkPairSaid({ apiKey, model, wavBlob, target, other, contrast, signal, ai } = {}) {
  const A = ai || await import('./ai.js');
  if (!apiKey || !String(apiKey).trim()) throw new A.AIError('auth', 'No Gemini API key set');
  if (!wavBlob || !(wavBlob.size > 0)) throw new A.AIError('bad_response', 'No audio to check');
  if (!target?.reading || !other?.reading) throw new A.AIError('bad_response', 'Nothing to compare with');
  if (A.estimateInlineBytes(wavBlob.size, 3000) >= A.INLINE_LIMIT_BYTES) throw new A.AIError('too_large', 'That recording is too long — just say the one word.');
  const { system, user } = buildPairSaidPrompt({ target, other, contrast });
  const parts = [{ inlineData: { mimeType: wavBlob.type || 'audio/wav', data: await A.blobToBase64(wavBlob) } }, { text: user }];
  try {
    const { data } = await A.generateJson({
      apiKey, model, signal, systemInstruction: system, parts, schema: PAIR_SAID_SCHEMA,
      timeoutMs: 30000, maxOutputTokens: 1024, maxModels: 3, what: 'a minimal-pair pronunciation check',
    });
    return normalisePairSaid(data);
  } catch (err) {
    if (err instanceof A.AIError) throw err;
    if (signal?.aborted || err?.name === 'AbortError') throw new A.AIError('aborted', 'Aborted', { cause: err });
    throw new A.AIError('bad_response', String(err?.message || err), { cause: err });
  }
}

export { CONTRASTS, PAIRS, contrastById, contrastForNote };
