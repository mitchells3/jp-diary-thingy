// db.js — IndexedDB wrapper for 'hanashi-nikki'.
// Stores: entries (id), audio (id: {id, blob, mimeType}), cards (id), settings (key: {key, value}),
// sessions (id; v2 — 練習 practice sessions, index 'date'). Voice-turn audio lives in `audio` too.
// progress (id = content id; v3 — 授業 lesson progress per grammar point / word, index 'kind').
// clips (id = `${videoId}:${windowStart}`; v4 — 聴解 cached Gemini clip analyses, index 'videoId'),
// listenLog (id; v4 — finished listening clips, index 'date').
// readings (id; v5 — 多読 graded readings: the generated text + whether/when it was finished, index 'date').

const DB_NAME = 'hanashi-nikki';
export const DB_VERSION = 5;

/**
 * Every object store with its options and the DB version that introduced it. Upgrades are purely additive:
 * only missing stores are created, existing stores (and their data) are never touched — so a v1/v2/v3 database
 * (or a half-finished earlier upgrade) just gets what it lacks.
 */
export const STORES = [
  { name: 'entries', since: 1, keyPath: 'id', indexes: [['date', 'date']] },
  { name: 'audio', since: 1, keyPath: 'id', indexes: [] },
  { name: 'cards', since: 1, keyPath: 'id', indexes: [['due', 'due']] },
  { name: 'settings', since: 1, keyPath: 'key', indexes: [] },
  { name: 'sessions', since: 2, keyPath: 'id', indexes: [['date', 'date']] },
  { name: 'progress', since: 3, keyPath: 'id', indexes: [['kind', 'kind']] },
  { name: 'clips', since: 4, keyPath: 'id', indexes: [['videoId', 'videoId']] },
  { name: 'listenLog', since: 4, keyPath: 'id', indexes: [['date', 'date']] },
  { name: 'readings', since: 5, keyPath: 'id', indexes: [['date', 'date']] },
];

/**
 * Pure-ish upgrade step (runs inside onupgradeneeded). `db` only needs objectStoreNames.contains() and
 * createObjectStore() — node-testable with a tiny fake. Returns the names of the stores it created.
 */
export function upgradeStores(db) {
  const made = [];
  for (const st of STORES) {
    if (db.objectStoreNames.contains(st.name)) continue;
    const s = db.createObjectStore(st.name, { keyPath: st.keyPath });
    for (const [ix, path] of st.indexes) s.createIndex(ix, path);
    made.push(st.name);
  }
  return made;
}

export const DEFAULT_SETTINGS = {
  apiKey: '',
  model: '',
  level: 'N3',
  minSeconds: 60,
  reminderTime: '20:00',
  reminderMorning: '',  // v8: optional morning reminder 'HH:MM' ('' = evening only)
  reviewInAnki: false,  // v8: cards already in Anki leave the in-app Review
  diaryRegister: 'polite', // v8: diary prompts 'polite' | 'casual' (to a friend)
  promptPack: 'everyday',  // v8: 'everyday' | 'school'
  // v8 Pedagogy (js/feedback.js feedbackPrefs, js/progress.js benchmark)
  tryFirst: true,          // diary corrections you can fix yourself start hidden ("Can you fix this one?")
  narrowFocus: false,      // only flag today's target + major errors (the rest behind a tap)
  feedbackStyle: 'notes',  // practice partner: 'recast' | 'notes' (recast + note behind a tap) | 'explicit'
  showPitchScores: false,  // pitch-accent scores hidden by default (unreliable from phone audio)
  benchmarkSnooze: '',     // 'YYYY-MM-DD': monthly-benchmark nudge hidden until then
  lastExportAt: null,
  targetsEnabled: true,
  cardsRecallFixed: false,
  cardsRecallFixed2: false,
  targets: [],
  todayTarget: null,
  autoSpeak: true,   // practice: read AI replies aloud
  ttsRate: 0.95,
  ttsEngine: 'gemini', // 'gemini' (natural voice, uses your key; falls back to device) | 'device'
  ttsVoice: 'Kore',     // practice: speech rate for replies
  // v3
  language: 'ja',       // study language (js/lang.js); records carry `lang`
  backupDirName: '',    // display only — the folder handle lives in the separate 'hanashi-handles' DB
  lastAutoBackupAt: null,
  backupNudgeDismissedAt: null,
  ankiDeck: '話し日記 Hanashi Nikki',
  ankiDecks: {}, // v8: { ja, ko } deck per language (ja falls back to ankiDeck)
  ankiDeckRules: [], // v8: [{ lang, match: 'kind:grammar'|'source:listening'…, deck }]
  ankiConnectUrl: 'http://127.0.0.1:8765',
  ankiLastSyncAt: null,
  // v4: 授業 lessons (js/lessons-engine.js LESSON_DEFAULTS)
  lessonMinutes: 10,            // 5 | 10 | 15 | 20 (20 = 20+)
  lessonGoals: ['travel', 'friends'],
  lessonTopics: [],             // custom topics (free text)
  lessonSplit: false,           // do grammar and words separately
  lessonJaLevel: 'auto',        // explanation language: 'auto' | 'en' | 'mixed' | 'ja'
  lessonPlan: null,             // today's plan snapshot { date, lang, grammar:[ids], words:[ids], reasons:{id:reason} }
  lessonResume: null,           // mid-lesson state { grammar: {...}|null, words: {...}|null }
  // v6: 聴解 listening
  listenSkip: [],               // YouTube ids that can't be embedded (skipped by suggestions)
  listenRate: 1,                // playback speed 0.75 | 1 | 1.25
  sfx: true,                    // sound effects on/off (js/sfx.js)
  sfxVolume: 0.5,               // 0..1
  // v7: 多読 graded reading
  readFurigana: 'new',          // 'all' | 'new' (only new / recently learned words) | 'off'
  readKind: 'story',            // last genre picked
  readLength: 'short',          // 'short' | 'medium'
  // v8: accessibility (js/a11y.js — Settings → Accessibility)
  textSize: 100,                // 100 | 115 | 130 | 150 (root class ts-*)
  reduceMotion: false,          // app-level, on top of the OS setting
  listenAutoplay: true,         // Review: auto-play listening cards
  dyslexiaFont: false,          // wider letter/word/line spacing
  readSpaces: false,            // 分かち書き gaps between words in Read
  soundAsked: false,            // first-run "Sound effects on?" answered
  // v8 Everyday-2
  handsFreeGap: 4,              // hands-free review: seconds to answer before the voice reads the answer (3–8)
  offlineAutoWifi: false,       // "Get ready for offline" by itself once a day on Wi-Fi (Android Chrome reports Wi-Fi)
};

/**
 * Settings keys written by later features without a default (so they aren't in DEFAULT_SETTINGS) that a backup
 * must still restore: sound-drill progress, saved song playlists, learned clip lengths, today's prompt/checklist.
 */
export const IMPORT_EXTRA_KEYS = ['examHistory', 'examLevel', 'examSection', 'examLength', 'examTimer', 'todayPrompt', 'pronStats', 'songPlaylists', 'listenDurations', 'picScene', 'dailySkip', 'dailyCelebrated', 'onboardedAt', 'welcomeBackDismissed', 'reviewInAnkiAsked', 'quietMode', 'dayBudget', 'lastSyncAt', 'lastSyncFrom', 'offlineReadyAt',
  'fluencyLog', 'fluencyVariant', 'watchGoalMin', // v8 Input-fluency: 4/3/2 drill history, round lengths, weekly listening goal
  'hangulProgress']; // v8 Korean: Hangul trainer best scores per set

export class StorageError extends Error {
  constructor(message, code = 'storage', cause) { super(message); this.code = code; this.cause = cause; }
}

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new StorageError('This browser has no IndexedDB, so entries cannot be saved.', 'unsupported'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => { upgradeStores(req.result); };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
    req.onerror = () => reject(wrapErr(req.error));
    req.onblocked = () => reject(new StorageError('Database is blocked by another open tab. Close other tabs and retry.', 'blocked'));
  });
  dbPromise.catch(() => { dbPromise = null; });
  return dbPromise;
}

function wrapErr(err) {
  if (err instanceof StorageError) return err;
  const name = err?.name || '';
  if (name === 'QuotaExceededError' || /quota/i.test(err?.message || '')) {
    return new StorageError('Your device storage is full. Export and delete old entries, or free up space.', 'quota', err);
  }
  return new StorageError(`Storage error: ${err?.message || name || 'unknown'}`, 'storage', err);
}

function reqP(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(wrapErr(req.error));
  });
}

async function tx(stores, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    let t;
    try { t = db.transaction(stores, mode); } catch (e) { reject(wrapErr(e)); return; }
    let result;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(wrapErr(t.error));
    t.onabort = () => reject(wrapErr(t.error || new Error('aborted')));
    Promise.resolve(fn(t)).then((r) => { result = r; }, (e) => { try { t.abort(); } catch { /* */ } reject(wrapErr(e)); });
  });
}

const store = (t, name) => t.objectStore(name);
/** v8 sync: every normal save stamps `updatedAt` (a copy — the caller's object is untouched). Imports keep their stamps. */
export const stamp = (r, now = Date.now()) => (r && typeof r === 'object' ? { ...r, updatedAt: now } : r);
/** Write records exactly as given (sync / backup import: their updatedAt must survive). Never deletes. */
export const putRaw = (name, list) => tx([name], 'readwrite', (t) => { (list || []).forEach((r) => store(t, name).put(r)); });

// ---------- entries ----------
export const getAllEntries = () => tx(['entries'], 'readonly', (t) => reqP(store(t, 'entries').getAll()))
  .then((list) => list.sort((a, b) => a.createdAt - b.createdAt));
export const getEntry = (id) => tx(['entries'], 'readonly', (t) => reqP(store(t, 'entries').get(id)));
export const putEntry = (e) => tx(['entries'], 'readwrite', (t) => reqP(store(t, 'entries').put(stamp(e))));
export async function getEntriesByDate(date) {
  return tx(['entries'], 'readonly', (t) => reqP(store(t, 'entries').index('date').getAll(date)))
    .then((l) => l.sort((a, b) => a.createdAt - b.createdAt));
}

/** Save a new entry and its audio atomically. */
export const saveEntryWithAudio = (entry, audio) => tx(['entries', 'audio'], 'readwrite', (t) => {
  store(t, 'audio').put(audio);
  return reqP(store(t, 'entries').put(stamp(entry)));
});

/** Merge a patch into a stored entry (read-modify-write in one transaction). */
export const updateEntry = (id, patch) => tx(['entries'], 'readwrite', async (t) => {
  const s = store(t, 'entries');
  const cur = await reqP(s.get(id));
  if (!cur) return null;
  const next = { ...cur, ...patch, updatedAt: Date.now() };
  s.put(next);
  return next;
});

/** Audio ids of an entry: its recording + any retellings (entry.retells, js/retell.js). */
export const entryAudioIds = (e) => [e?.audioId, ...(e?.retells || []).map((t) => t?.audioId)].filter(Boolean);
export const deleteEntry = (id) => tx(['entries', 'audio'], 'readwrite', async (t) => {
  const e = await reqP(store(t, 'entries').get(id));
  store(t, 'entries').delete(id);
  for (const a of entryAudioIds(e)) store(t, 'audio').delete(a);
});

// ---------- audio ----------
export const getAudio = (id) => tx(['audio'], 'readonly', (t) => reqP(store(t, 'audio').get(id)));
export const putAudio = (a) => tx(['audio'], 'readwrite', (t) => reqP(store(t, 'audio').put(a)));

// ---------- practice sessions ----------
export const getAllSessions = () => tx(['sessions'], 'readonly', (t) => reqP(store(t, 'sessions').getAll()))
  .then((list) => list.sort((a, b) => a.createdAt - b.createdAt));
export const getSession = (id) => tx(['sessions'], 'readonly', (t) => reqP(store(t, 'sessions').get(id)));
export const putSession = (s) => tx(['sessions'], 'readwrite', (t) => reqP(store(t, 'sessions').put(stamp(s))));
/** Save a session and (optionally) one audio record atomically — used for voice turns. */
export const putSessionWithAudio = (s, audio) => tx(['sessions', 'audio'], 'readwrite', (t) => {
  if (audio) store(t, 'audio').put(audio);
  return reqP(store(t, 'sessions').put(stamp(s)));
});
/** Audio ids referenced by a session's voice turns. */
export const sessionAudioIds = (s) => (s?.turns || []).map((t) => t.audioId).filter(Boolean);
export const deleteSession = (id) => tx(['sessions', 'audio'], 'readwrite', async (t) => {
  const s = await reqP(store(t, 'sessions').get(id));
  store(t, 'sessions').delete(id);
  for (const a of sessionAudioIds(s)) store(t, 'audio').delete(a);
});
export const deleteAudio = (id) => tx(['audio'], 'readwrite', (t) => reqP(store(t, 'audio').delete(id)));

// ---------- lesson progress (v3) ----------
export const getAllProgress = () => tx(['progress'], 'readonly', (t) => reqP(store(t, 'progress').getAll()));
export const putProgress = (p) => tx(['progress'], 'readwrite', (t) => reqP(store(t, 'progress').put(stamp(p))));
export const putProgressMany = (list) => tx(['progress'], 'readwrite', (t) => { list.forEach((p) => store(t, 'progress').put(stamp(p))); });
export const deleteProgress = (id) => tx(['progress'], 'readwrite', (t) => reqP(store(t, 'progress').delete(id)));

// ---------- 聴解 listening (v4) ----------
export const clipKey = (videoId, windowStart) => `${videoId}:${Math.max(0, Math.round(Number(windowStart) || 0))}`;
export const getClip = (id) => tx(['clips'], 'readonly', (t) => reqP(store(t, 'clips').get(id)));
export const putClip = (c) => tx(['clips'], 'readwrite', (t) => reqP(store(t, 'clips').put(c)));
export const getAllClips = () => tx(['clips'], 'readonly', (t) => reqP(store(t, 'clips').getAll()));
export const getListenLog = () => tx(['listenLog'], 'readonly', (t) => reqP(store(t, 'listenLog').getAll()))
  .then((list) => list.sort((a, b) => a.at - b.at));
export const putListenLog = (r) => tx(['listenLog'], 'readwrite', (t) => reqP(store(t, 'listenLog').put(stamp(r))));
export const deleteListenLog = (id) => tx(['listenLog'], 'readwrite', (t) => reqP(store(t, 'listenLog').delete(id)));

// ---------- 多読 graded reading (v5) ----------
export const getAllReadings = () => tx(['readings'], 'readonly', (t) => reqP(store(t, 'readings').getAll()))
  .then((list) => list.sort((a, b) => a.createdAt - b.createdAt));
export const getReading = (id) => tx(['readings'], 'readonly', (t) => reqP(store(t, 'readings').get(id)));
export const putReading = (r) => tx(['readings'], 'readwrite', (t) => reqP(store(t, 'readings').put(stamp(r))));
export const deleteReading = (id) => tx(['readings'], 'readwrite', (t) => reqP(store(t, 'readings').delete(id)));
/** Pure. Is this a storable reading record? (import validation) */
export const isReadingRecord = (r) => !!r && typeof r.id === 'string' && !!r.id && Number.isFinite(Number(r.createdAt))
  && !!r.text && Array.isArray(r.text.paragraphs);

// ---------- cards ----------
export const getAllCards = () => tx(['cards'], 'readonly', (t) => reqP(store(t, 'cards').getAll()));
export const putCard = (c) => tx(['cards'], 'readwrite', (t) => reqP(store(t, 'cards').put(stamp(c))));
export const putCards = (cs) => tx(['cards'], 'readwrite', (t) => { cs.forEach((c) => store(t, 'cards').put(stamp(c))); });
export const deleteCard = (id) => tx(['cards'], 'readwrite', (t) => reqP(store(t, 'cards').delete(id)));

// ---------- v3 language migration ----------
/**
 * Give every entry / session / card saved before v3 `lang: 'ja'`. Lazy and idempotent (no DB version bump):
 * a cursor walks each store and only rewrites records that lack `lang`, adding that one field and keeping
 * everything else. Safe to run on every boot; returns how many records were tagged per store.
 */
export async function migrateLang(lang = 'ja') {
  const counts = { entries: 0, sessions: 0, cards: 0 };
  await tx(['entries', 'sessions', 'cards'], 'readwrite', (t) => Promise.all(Object.keys(counts).map((name) => new Promise((resolve, reject) => {
    const req = store(t, name).openCursor();
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) { resolve(); return; }
      const v = cur.value;
      if (v && typeof v === 'object' && !v.lang) { cur.update({ ...v, lang }); counts[name]++; }
      cur.continue();
    };
  }))));
  return counts;
}

// ---------- settings ----------
export async function getSettings() {
  const rows = await tx(['settings'], 'readonly', (t) => reqP(store(t, 'settings').getAll()));
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows) s[r.key] = r.value;
  return s;
}
export async function getSetting(key) {
  const r = await tx(['settings'], 'readonly', (t) => reqP(store(t, 'settings').get(key)));
  return r ? r.value : DEFAULT_SETTINGS[key];
}
export const setSetting = (key, value) => tx(['settings'], 'readwrite', (t) => reqP(store(t, 'settings').put({ key, value, updatedAt: Date.now() })));
/** v8 sync: when each setting was last changed on this device ({ key: ms }; 0/absent = never or before v8). */
export async function getSettingStamps() {
  const rows = await tx(['settings'], 'readonly', (t) => reqP(store(t, 'settings').getAll()));
  return Object.fromEntries(rows.map((r) => [r.key, Number(r.updatedAt) || 0]));
}
/** v8 sync import: write settings with the stamps they had on the other device. */
export const putSettingsRaw = (patch, stamps = {}) => tx(['settings'], 'readwrite', (t) => {
  for (const [key, value] of Object.entries(patch || {})) store(t, 'settings').put({ key, value, updatedAt: Number(stamps[key]) || Date.now() });
});

// ---------- export / import ----------
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}
function base64ToBlob(b64, type) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: type || 'application/octet-stream' });
}

/** Build the export as a Blob (streamed in parts so we never hold one giant string). */
export async function exportAll() {
  const [entries, cards, settings, sessions, progress, clips, listenLog, readings] = await Promise.all([getAllEntries(), getAllCards(), getSettings(), getAllSessions(), getAllProgress(),
    getAllClips().catch(() => []), getListenLog().catch(() => []), getAllReadings().catch(() => [])]);
  const { apiKey, lessonResume, mixedResume, ...safeSettings } = settings; // never export the key (or half-finished lesson state)
  const parts = [`{"app":"hanashi-nikki","version":5,"exportedAt":${Date.now()},`,
    `"settings":${JSON.stringify(safeSettings)},`,
    `"entries":${JSON.stringify(entries)},`,
    `"sessions":${JSON.stringify(sessions)},`,
    `"progress":${JSON.stringify(progress)},`,
    `"clips":${JSON.stringify(clips)},`,
    `"listenLog":${JSON.stringify(listenLog)},`,
    `"readings":${JSON.stringify(readings)},`,
    `"cards":${JSON.stringify(cards)},"audio":[`];
  let first = true;
  const audioIds = [...new Set([...entries.flatMap(entryAudioIds), ...sessions.flatMap(sessionAudioIds)])].filter(Boolean);
  for (const id of audioIds) {
    const a = await getAudio(id);
    if (!a?.blob) continue;
    const b64 = await blobToBase64(a.blob);
    parts.push(`${first ? '' : ','}{"id":${JSON.stringify(a.id)},"mimeType":${JSON.stringify(a.mimeType || a.blob.type)},"data":"`, b64, '"}');
    first = false;
  }
  parts.push(']}');
  return new Blob(parts, { type: 'application/json' });
}

/** Import (merge) from a parsed export object. Returns counts. */
export async function importAll(data) {
  if (!data || data.app !== 'hanashi-nikki' || !Array.isArray(data.entries)) {
    throw new StorageError('That file is not a Hanashi Nikki export.', 'format');
  }
  let entries = 0, cards = 0, audio = 0, sessions = 0, progress = 0, clips = 0, listenLog = 0, readings = 0;
  for (const a of data.audio || []) {
    if (!a?.id || typeof a.data !== 'string') continue;
    await putAudio({ id: a.id, blob: base64ToBlob(a.data, a.mimeType), mimeType: a.mimeType });
    audio++;
  }
  for (const e of data.entries) {
    if (!e?.id || !e.date) continue;
    await putRaw('entries', [e]); entries++;
  }
  for (const s of Array.isArray(data.sessions) ? data.sessions : []) {
    if (!s?.id || !s.date || !Array.isArray(s.turns)) continue;
    await putRaw('sessions', [s]); sessions++;
  }
  if (Array.isArray(data.progress)) {
    const valid = data.progress.filter((p) => p && typeof p.id === 'string' && p.id && (p.kind === 'grammar' || p.kind === 'vocab'));
    if (valid.length) await putRaw('progress', valid);
    progress = valid.length;
  }
  if (Array.isArray(data.clips)) {
    const valid = data.clips.filter((c) => c && typeof c.id === 'string' && c.id && typeof c.videoId === 'string' && Array.isArray(c.lines));
    if (valid.length) await tx(['clips'], 'readwrite', (t) => { valid.forEach((c) => store(t, 'clips').put(c)); });
    clips = valid.length;
  }
  if (Array.isArray(data.listenLog)) {
    const valid = data.listenLog.filter((r) => r && typeof r.id === 'string' && r.id && typeof r.videoId === 'string' && Number.isFinite(Number(r.at)));
    if (valid.length) await tx(['listenLog'], 'readwrite', (t) => { valid.forEach((r) => store(t, 'listenLog').put(r)); });
    listenLog = valid.length;
  }
  if (Array.isArray(data.readings)) {
    const valid = data.readings.filter(isReadingRecord);
    if (valid.length) await tx(['readings'], 'readwrite', (t) => { valid.forEach((r) => store(t, 'readings').put(r)); });
    readings = valid.length;
  }
  if (Array.isArray(data.cards)) {
    const valid = data.cards.filter((c) => c?.id && c.front);
    if (valid.length) await putRaw('cards', valid);
    cards = valid.length;
  }
  if (data.settings && typeof data.settings === 'object') {
    for (const [k, v] of Object.entries(data.settings)) {
      if (k === 'apiKey' || k === 'lessonResume' || k === 'mixedResume' || !(k in DEFAULT_SETTINGS || IMPORT_EXTRA_KEYS.includes(k))) continue;
      await setSetting(k, v);
    }
  }
  return { entries, cards, audio, sessions, progress, clips, listenLog, readings };
}

export async function deleteAll() {
  const all = STORES.map((x) => x.name);
  await tx(all, 'readwrite', (t) => {
    for (const n of all) store(t, n).clear();
  });
}

// ---------- storage ----------
export async function storageEstimate() {
  try {
    if (navigator.storage?.estimate) return await navigator.storage.estimate();
  } catch { /* ignore */ }
  return null;
}
export async function isPersisted() {
  try { return navigator.storage?.persisted ? await navigator.storage.persisted() : false; } catch { return false; }
}
export async function requestPersist() {
  try { return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch { return false; }
}
