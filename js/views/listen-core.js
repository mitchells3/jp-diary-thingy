// listen-core.js — PURE helpers for 聴解 Listening (no DOM, no DB; node-testable).
//   suggestClip()      today's suggested clip from the starter library (level + goals, rotating kinds, skips done)
//   listenStats()      Trends aggregation: clips per week, average dictation score, what you miss most
//   listenPseudoEntries() finished clips → pseudo-entries so computeStreaks() (unchanged, pure) counts their day
//   windowFor()/nextWindow() which part of a video Gemini analyses; markMissed() highlight ranges in a line
import { activeLang } from '../lang.js';
import { weekKey, addDays, localDateStr } from '../util.js';

/** Clip level as shown: JLPT for Japanese; plain words in Korean mode (the N5–N1 value is then only a sort order). */
const KO_LEVEL = { N5: 'Beginner', N4: 'Upper beginner', N3: 'Intermediate', N2: 'Advanced', N1: 'Advanced' };
export const levelTag = (l) => (activeLang() === 'ko' ? KO_LEVEL[l] || '' : l || '');

export const KINDS = ['learner', 'everyday', 'travel', 'news'];
export const KIND_INFO = {
  learner: { ja: '学習者向け', en: 'For learners', desc: 'Podcasts and talks made for Japanese learners' },
  everyday: { ja: '日常会話', en: 'Everyday talk', desc: 'Real people chatting, vlogs, interviews' },
  travel: { ja: '旅行', en: 'Travel', desc: 'Stations, shops, hotels, food — situations you’ll meet' },
  news: { ja: 'ニュース', en: 'News & explainers', desc: 'Clear, standard Japanese at natural speed' },
};
export const MISSED_KINDS = ['long_vowel', 'small_tsu', 'particle', 'contraction', 'word', 'ending', 'other'];
export const MISSED_LABEL = {
  long_vowel: 'Long vowels', small_tsu: 'Small っ', particle: 'Particles', contraction: 'Contractions',
  word: 'Words', ending: 'Endings', other: 'Other',
};
export const MISSED_TIP = {
  long_vowel: 'Listen for the extra beat: おばさん vs おばあさん.',
  small_tsu: 'Listen for the tiny pause before the next sound: きて vs きって.',
  particle: 'Particles are short and unstressed — は, が, を, に often blur into the word before.',
  contraction: 'Casual speech shrinks words: ている → てる, ては → ちゃ, のだ → んだ.',
  word: 'A word you didn’t know or didn’t catch — add it as a card.',
  ending: 'Sentence endings carry meaning: よね, かな, じゃん, ます vs ません.',
  other: '',
};
/** Today's-clip suggestion skips videos longer than this (s) while shorter ones are left. */
export const MAX_SUGGEST_SEC = 20 * 60;

// ---------- learned video lengths (settings key `listenDurations` { videoId: seconds }) ----------
const DUR_MAX_ENTRIES = 400;
/** Known length (s) of a video: the library's `duration`, else what the player reported before. 0 = unknown. */
export function videoDuration(video, durations = null) {
  const lib = Number(video?.duration) || 0;
  if (lib > 0) return lib;
  const d = durations && typeof durations === 'object' ? Number(durations[video?.id]) : 0;
  return d > 0 ? d : 0;
}
/** Store a length the YouTube player reported. -> the new map, or null when nothing changed (no write needed). */
export function rememberDuration(durations, videoId, seconds) {
  const sec = Math.round(Number(seconds) || 0);
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(videoId || '')) || !(sec > 0) || sec > 24 * 3600) return null;
  const cur = durations && typeof durations === 'object' ? durations : {};
  if (Math.abs((Number(cur[videoId]) || 0) - sec) <= 1) return null;
  const next = { ...cur };
  delete next[videoId];
  next[videoId] = sec; // newest last, so trimming drops the oldest
  const keys = Object.keys(next);
  for (const k of keys.slice(0, Math.max(0, keys.length - DUR_MAX_ENTRIES))) delete next[k];
  return next;
}
/** '12 min' / '45 s' / '1 h 5 min' for a length in seconds ('' when unknown). */
export function lengthLabel(sec) {
  const s = Math.round(Number(sec) || 0);
  if (!(s > 0)) return '';
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
}

/** How long a window Gemini looks at to choose a 30–75 s clip. */
export const WINDOW_SEC = 150;

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const lv = (l) => { const i = LEVELS.indexOf(String(l || '').toUpperCase()); return i < 0 ? 2 : i; };
/** Goals (lesson settings) → kinds the learner probably wants more of. */
const GOAL_KINDS = { travel: ['travel'], friends: ['everyday'], jlpt: ['learner', 'news'], work: ['everyday', 'news'] };

/** Small deterministic hash (FNV-1a) for stable per-day tie-breaks. */
function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Pick today's clip. -> { video, channel, reason } | null
 *  - skips videos already done (any listenLog record with that videoId) and those in `skip` (not embeddable)
 *  - level: the learner's level or one step either side (one step up preferred over down); farther only if nothing else
 *  - kinds rotate: the kind done least recently comes next; kinds that match the learner's goals win ties
 *  - stable for a day (same inputs + date → same pick)
 */
export function suggestClip({ videos = [], channels = [], log = [], level = 'N3', goals = [], date = localDateStr(), skip = [], exclude = [],
  durations = null, maxSec = MAX_SUGGEST_SEC } = {}) {
  const chById = new Map((channels || []).map((c) => [c.id, c]));
  const done = new Set((log || []).filter((r) => !isWatch(r)).map((r) => r?.videoId).filter(Boolean)); // just-watch ≠ studied
  const skipSet = new Set([...(skip || []), ...(exclude || [])]);
  const me = lv(activeLang() === 'ko' ? 'N5' : level); // the level setting is the Japanese one
  const open = (videos || []).filter((v) => v && typeof v.id === 'string' && !done.has(v.id) && !skipSet.has(v.id));
  // Long videos (known length > maxSec — from the library or learned from the player) only when nothing shorter is left.
  const short = open.filter((v) => !(videoDuration(v, durations) > maxSec));
  const pool = short.length ? short : open;
  if (!pool.length) return null;
  const kindOf = (v) => (KINDS.includes(v.kind) ? v.kind : chById.get(v.channel)?.kind || 'everyday');
  const dist = (v) => { const d = lv(v.level || chById.get(v.channel)?.level) - me; return d === 0 ? 0 : d === 1 ? 1 : d === -1 ? 2 : 3 + Math.abs(d); };
  const best = Math.min(...pool.map(dist));
  const near = pool.filter((v) => dist(v) <= Math.max(2, best));

  // When was each kind last done? (never → -Infinity, so it comes first)
  const lastAt = Object.fromEntries(KINDS.map((k) => [k, -Infinity]));
  for (const r of log || []) {
    const k = KINDS.includes(r?.kind) ? r.kind : null;
    if (k && Number(r.at) > lastAt[k]) lastAt[k] = Number(r.at);
  }
  const wanted = new Set((goals || []).flatMap((g) => GOAL_KINDS[g] || []));
  const available = KINDS.filter((k) => near.some((v) => kindOf(v) === k));
  available.sort((a, b) => (lastAt[a] - lastAt[b]) || ((wanted.has(b) ? 1 : 0) - (wanted.has(a) ? 1 : 0)) || (KINDS.indexOf(a) - KINDS.indexOf(b)));
  const kind = available[0];
  const cands = near.filter((v) => kindOf(v) === kind)
    .sort((a, b) => (dist(a) - dist(b)) || (hash(`${date}|${a.id}`) - hash(`${date}|${b.id}`)));
  const video = cands[0];
  if (!video) return null;
  const channel = chById.get(video.channel) || null;
  const lvl = levelTag(video.level || channel?.level || '');
  const reason = lastAt[kind] === -Infinity
    ? `${KIND_INFO[kind].en}${lvl ? ` · ${lvl}` : ''} — a kind you haven’t tried yet`
    : `${KIND_INFO[kind].en}${lvl ? ` · ${lvl}` : ''} — next in your rotation`;
  return { video, channel, kind, reason };
}

/** The analysis window for a video: library start (where speech begins) or the pasted t=. */
export function windowFor(start = 0, duration = 0) {
  const s = Math.max(0, Math.floor(Number(start) || 0));
  const d = Number(duration) || 0;
  const end = d > 0 ? Math.min(d, s + WINDOW_SEC) : s + WINDOW_SEC;
  return { windowStart: s, windowEnd: Math.max(s + 30, end) };
}
/** The window right after a clip (for "Next clip from this video"). null when past the known end of the video. */
export function nextWindow(clip, duration = 0) {
  const s = Math.floor(Number(clip?.end) || Number(clip?.windowEnd) || 0);
  const d = Number(duration) || 0;
  if (d > 0 && s >= d - 20) return null;
  return windowFor(s, d);
}

const arr = (x) => (Array.isArray(x) ? x : []);
/** v8 just-watch records in listenLog: { kind:'watch', mode:'watch', videoId, seconds, … } */
export const isWatch = (r) => r?.kind === 'watch' || r?.mode === 'watch';

/**
 * Trends: -> { total, weeks:[{ week, count }] (last `nWeeks` incl. this one), avgDictation:number|null,
 *              recentAvg:number|null (last 5), missed:[{ kind, label, count }] (desc), gistRate:number|null }
 */
export function listenStats(log, today = localDateStr(), nWeeks = 12) {
  const list = arr(log).filter((r) => r && r.videoId && !isWatch(r)); // v8: just-watch records are counted by weeklyListening()
  const thisWeek = weekKey(today);
  const weeks = Array.from({ length: nWeeks }, (_, i) => addDays(thisWeek, -7 * (nWeeks - 1 - i)));
  const per = new Map(weeks.map((w) => [w, 0]));
  for (const r of list) {
    const d = r.date || localDateStr(new Date(Number(r.at) || 0));
    const k = weekKey(d);
    if (per.has(k)) per.set(k, per.get(k) + 1);
  }
  const scores = list.slice().sort((a, b) => (a.at || 0) - (b.at || 0))
    .map((r) => Number(r.dictationScore)).filter((n) => Number.isFinite(n));
  const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const counts = new Map();
  for (const r of list) for (const k of arr(r.missedKinds)) {
    const kk = MISSED_KINDS.includes(k) ? k : 'other';
    counts.set(kk, (counts.get(kk) || 0) + 1);
  }
  const missed = [...counts].map(([kind, count]) => ({ kind, label: MISSED_LABEL[kind], count }))
    .sort((a, b) => b.count - a.count || MISSED_KINDS.indexOf(a.kind) - MISSED_KINDS.indexOf(b.kind));
  const gists = list.filter((r) => typeof r.gist === 'boolean');
  return {
    total: list.length,
    weeks: weeks.map((w) => ({ week: w, count: per.get(w) })),
    avgDictation: avg(scores),
    recentAvg: avg(scores.slice(-5)),
    missed,
    gistRate: gists.length ? Math.round((100 * gists.filter((r) => r.gist).length) / gists.length) : null,
  };
}

/** Finished clips qualify their day for the streak (fed to the pure computeStreaks with other pseudo-entries). */
export function listenPseudoEntries(log, minSeconds = 60) {
  const dates = new Set();
  const watched = new Map(); // date → seconds of just-watch (a day counts from WATCH_STREAK_MIN minutes)
  for (const r of arr(log)) {
    const d = r?.date || (Number(r?.at) ? localDateStr(new Date(Number(r.at))) : '');
    if (!d) continue;
    if (isWatch(r)) watched.set(d, (watched.get(d) || 0) + (Number(r.seconds) || 0));
    else dates.add(d);
  }
  for (const [d, sec] of watched) if (sec >= WATCH_STREAK_MIN * 60) dates.add(d);
  return [...dates].sort().map((date) => ({ id: `listen-${date}`, date, createdAt: 0, durationSec: Number(minSeconds) || 60, pseudo: 'listen' }));
}

/** missedKinds for the log, de-duplicated in a stable order. */
export function missedKindsOf(missed) {
  const s = new Set(arr(missed).map((m) => (MISSED_KINDS.includes(m?.kind) ? m.kind : 'other')));
  return MISSED_KINDS.filter((k) => s.has(k));
}

/**
 * Ranges in `text` to highlight for the missed parts: [{ start, end, kind }] non-overlapping, sorted.
 * Each `expected` is found left-to-right after the previous match (falls back to anywhere).
 */
export function markMissed(text, missed) {
  const t = String(text ?? '');
  const out = [];
  let from = 0;
  for (const m of arr(missed)) {
    const exp = String(m?.expected ?? '').trim();
    if (!exp) continue;
    let i = t.indexOf(exp, from);
    if (i < 0) i = t.indexOf(exp);
    if (i < 0) continue;
    const r = { start: i, end: i + exp.length, kind: MISSED_KINDS.includes(m.kind) ? m.kind : 'other' };
    if (out.some((o) => r.start < o.end && o.start < r.end)) continue;
    out.push(r);
    from = r.end;
  }
  return out.sort((a, b) => a.start - b.start);
}

/** Split text into [{ text, mark? }] segments from markMissed ranges (for escaping-safe rendering). */
export function segmentsFor(text, ranges) {
  const t = String(text ?? '');
  const segs = [];
  let i = 0;
  for (const r of arr(ranges)) {
    if (r.start > i) segs.push({ text: t.slice(i, r.start) });
    segs.push({ text: t.slice(r.start, r.end), mark: r.kind || true });
    i = r.end;
  }
  if (i < t.length) segs.push({ text: t.slice(i) });
  return segs;
}

/** m:ss for a timestamp in seconds. */
export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

/**
 * A listening card spec (active recall: the front never shows the answer). The meaning is the cue; the clip line
 * is shown with the word blanked so the card also carries the context it was heard in.
 */
export function listenCardSpec(word, clip, line) {
  const w = String(word?.word || '').trim();
  if (!w) return null;
  const meaning = String(word?.meaning || '').trim();
  const reading = String(word?.reading || '').trim();
  const ja = String(line?.ja || '').trim();
  const ctx = ja && ja.includes(w) ? ja.split(w).join('＿＿') : '';
  const front = `${meaning ? `“${meaning}”` : '(heard in a clip)'} → ${activeLang() === 'ko' ? '한국어' : '日本語'}?${ctx ? ` · 「${ctx}」` : ''}`;
  const back = `${w}${reading && reading !== w ? `（${reading}）` : ''}${ja ? ` — ${ja}` : ''}`;
  const title = String(clip?.title || '').trim();
  return { front, back, answer: w, note: title ? `Heard in: ${title}` : 'Heard in a listening clip', kind: 'listen' };
}

// ---------------------------------------------------------------------------------------------------------------
// v8 just-watch (extensive listening): minutes of real playback, captions off, no quiz. listenLog records
//   { id:'w-<startedAt>', kind:'watch', mode:'watch', videoId, title, at, date, seconds, rate }
// ---------------------------------------------------------------------------------------------------------------
export const WATCH_GOAL_DEFAULT = 60;     // minutes per week
export const WATCH_GOALS = [30, 60, 90, 120, 180, 300];
export const WATCH_STREAK_MIN = 5;        // minutes of just-watch in a day that count it for the streak
export const WATCH_MIN_SAVE_SEC = 10;     // shorter sessions aren't logged
const WATCH_MAX_GAP_MS = 5000;            // a tick later than this (tab asleep) only adds this much

/** Fresh accumulator. */
export function watchStart() { return { ms: 0, last: null }; }
/**
 * Advance the accumulator. Time counts only between two ticks that were BOTH while the player was playing
 * (state 1); a gap longer than maxGapMs (phone asleep, tab hidden) adds at most maxGapMs. -> new accumulator.
 */
export function watchTick(acc, { playing, now, maxGapMs = WATCH_MAX_GAP_MS } = {}) {
  const a = acc && typeof acc === 'object' ? acc : watchStart();
  const t = Number(now) || 0;
  let ms = Number(a.ms) || 0;
  if (playing && a.last != null && t > a.last) ms += Math.min(t - a.last, maxGapMs);
  return { ms, last: playing ? t : null };
}
export const watchSeconds = (acc) => Math.floor((Number(acc?.ms) || 0) / 1000);

export const normWatchGoal = (g) => { const n = Math.round(Number(g) || 0); return n >= 5 && n <= 1000 ? n : WATCH_GOAL_DEFAULT; };

/**
 * Weekly just-watch minutes. -> { goalMin, thisWeek (min), pct (0-100+), left (min), sessions (this week),
 *   weeks:[{ week, minutes }] (last nWeeks incl. this one), total (min, all time), met:boolean }
 * Trends hook: weeklyListening(app.langListenLog(), localDateStr(), { goalMin: app.settings.watchGoalMin }).
 */
export function weeklyListening(log, today = localDateStr(), { goalMin = WATCH_GOAL_DEFAULT, nWeeks = 8 } = {}) {
  const goal = normWatchGoal(goalMin);
  const thisWeek = weekKey(today);
  const weeks = Array.from({ length: nWeeks }, (_, i) => addDays(thisWeek, -7 * (nWeeks - 1 - i)));
  const per = new Map(weeks.map((w) => [w, 0]));
  let total = 0, sessions = 0;
  for (const r of arr(log)) {
    if (!isWatch(r)) continue;
    const sec = Math.max(0, Number(r.seconds) || 0);
    total += sec;
    const d = r.date || (Number(r.at) ? localDateStr(new Date(Number(r.at))) : '');
    if (!d) continue;
    const k = weekKey(d);
    if (per.has(k)) per.set(k, per.get(k) + sec);
    if (k === thisWeek) sessions++;
  }
  const min = (s) => Math.floor(s / 60);
  const cur = min(per.get(thisWeek) || 0);
  return {
    goalMin: goal, thisWeek: cur, pct: Math.round((100 * cur) / goal), left: Math.max(0, goal - cur), met: cur >= goal,
    sessions, total: min(total), weeks: weeks.map((w) => ({ week: w, minutes: min(per.get(w) || 0) })),
  };
}

/** A listenLog record for a just-watch session. null when too short to keep. */
export function watchRecord({ startedAt, videoId, title = '', seconds = 0, rate = 1, date } = {}) {
  const sec = Math.floor(Number(seconds) || 0);
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(videoId || '')) || sec < WATCH_MIN_SAVE_SEC) return null;
  const at = Number(startedAt) || Date.now();
  return { id: `w-${at}`, kind: 'watch', mode: 'watch', videoId, title: String(title || '').slice(0, 200), at,
    date: date || localDateStr(new Date(at)), seconds: sec, rate: Number(rate) || 1 };
}

// ---------- "Continue watching" (per device, localStorage map { videoId: { t, title, at } }) ----------
const WATCH_RESUME_MAX = 20;
/** Remember where a video was left (drops it when near the end). -> new map */
export function putWatchResume(map, videoId, { t = 0, title = '', at = Date.now(), duration = 0, lang = '' } = {}) {
  const next = { ...(map && typeof map === 'object' ? map : {}) };
  delete next[videoId];
  const pos = Math.floor(Number(t) || 0);
  const d = Number(duration) || 0;
  if (pos >= 15 && !(d > 0 && pos >= d - 20)) next[videoId] = { t: pos, title: String(title || ''), at, ...(lang ? { lang } : {}) };
  const keys = Object.keys(next).sort((a, b) => (next[a].at || 0) - (next[b].at || 0));
  for (const k of keys.slice(0, Math.max(0, keys.length - WATCH_RESUME_MAX))) delete next[k];
  return next;
}
/** Newest first: [{ videoId, t, title, at }] */
export function watchResumeList(map) {
  return Object.entries(map && typeof map === 'object' ? map : {})
    .filter(([id, v]) => /^[A-Za-z0-9_-]{11}$/.test(id) && v && Number(v.t) > 0)
    .map(([videoId, v]) => ({ videoId, t: Math.floor(Number(v.t)), title: String(v.title || ''), at: Number(v.at) || 0 }))
    .sort((a, b) => b.at - a.at);
}

// ---------- mine a line (clip transcript → listening card) ----------
export const MINE_FRONT = '🔊 Listen — what did they say? / what does it mean?';
/** https://youtu.be/<id>?t=<s> */
export const ytLink = (videoId, t = 0) => `https://youtu.be/${videoId}?t=${Math.max(0, Math.floor(Number(t) || 0))}`;
/**
 * Card spec for one transcript line (kind 'listen'). The front never shows the Japanese (Review plays the clip
 * segment, or the line by TTS); the back = the line, its reading, the English. The note carries the YouTube link
 * with ?t= so the Anki copy can jump to the moment (no audio is extracted). The line is real native speech, so
 * its register is what natives say; the clip's register label is kept in the note.
 * -> { front, back, answer, audioText, note, kind:'listen', line:{ t, end } } | null
 */
export function lineCardSpec(line, { videoId = '', title = '', register = '' } = {}) {
  const ja = String(line?.ja || '').trim();
  if (!ja || !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/.test(ja)) return null;
  const t = Math.max(0, Number(line?.t) || 0);
  const end = Math.max(t + 0.5, Number(line?.end) || t + 4);
  const reading = String(line?.reading || '').trim();
  const en = String(line?.en || '').trim();
  const name = String(title || '').trim();
  const front = `${MINE_FRONT}\n${name ? `${name.slice(0, 80)} · ` : ''}${fmtTime(t)}`;
  const back = [ja, reading && reading !== ja ? `（${reading}）` : '', en].filter(Boolean).join('\n');
  const reg = { polite: 'polite', casual: 'casual', mixed: 'mixed register' }[register] || '';
  const note = [videoId ? `▶ ${ytLink(videoId, t)}` : '', name ? `Heard in: ${name}` : 'Heard in a listening clip', reg ? `(${reg} — real native speech)` : ''].filter(Boolean).join(' · ');
  return { front, back, answer: ja, audioText: ja, note, kind: 'listen', line: { t, end } };
}
