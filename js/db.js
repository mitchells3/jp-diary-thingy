// db.js — IndexedDB wrapper for 'hanashi-nikki'.
// Stores: entries (id), audio (id: {id, blob, mimeType}), cards (id), settings (key: {key, value}),
// sessions (id; v2 — 練習 practice sessions, index 'date'). Voice-turn audio lives in `audio` too.
// progress (id = content id; v3 — 授業 lesson progress per grammar point / word, index 'kind').

const DB_NAME = 'hanashi-nikki';
export const DB_VERSION = 3;

export const DEFAULT_SETTINGS = {
  apiKey: '',
  model: '',
  level: 'N3',
  minSeconds: 60,
  reminderTime: '20:00',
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
};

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
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('entries')) {
        const s = db.createObjectStore('entries', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('cards')) {
        const s = db.createObjectStore('cards', { keyPath: 'id' });
        s.createIndex('due', 'due');
      }
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
      // v2: practice sessions. Purely additive — v1 stores and their data are left untouched.
      if (!db.objectStoreNames.contains('sessions')) {
        const s = db.createObjectStore('sessions', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      // v3: lesson progress. Purely additive — existing stores and their data are left untouched.
      if (!db.objectStoreNames.contains('progress')) {
        const s = db.createObjectStore('progress', { keyPath: 'id' });
        s.createIndex('kind', 'kind');
      }
    };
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

// ---------- entries ----------
export const getAllEntries = () => tx(['entries'], 'readonly', (t) => reqP(store(t, 'entries').getAll()))
  .then((list) => list.sort((a, b) => a.createdAt - b.createdAt));
export const getEntry = (id) => tx(['entries'], 'readonly', (t) => reqP(store(t, 'entries').get(id)));
export const putEntry = (e) => tx(['entries'], 'readwrite', (t) => reqP(store(t, 'entries').put(e)));
export async function getEntriesByDate(date) {
  return tx(['entries'], 'readonly', (t) => reqP(store(t, 'entries').index('date').getAll(date)))
    .then((l) => l.sort((a, b) => a.createdAt - b.createdAt));
}

/** Save a new entry and its audio atomically. */
export const saveEntryWithAudio = (entry, audio) => tx(['entries', 'audio'], 'readwrite', (t) => {
  store(t, 'audio').put(audio);
  return reqP(store(t, 'entries').put(entry));
});

/** Merge a patch into a stored entry (read-modify-write in one transaction). */
export const updateEntry = (id, patch) => tx(['entries'], 'readwrite', async (t) => {
  const s = store(t, 'entries');
  const cur = await reqP(s.get(id));
  if (!cur) return null;
  const next = { ...cur, ...patch };
  s.put(next);
  return next;
});

export const deleteEntry = (id) => tx(['entries', 'audio'], 'readwrite', async (t) => {
  const e = await reqP(store(t, 'entries').get(id));
  store(t, 'entries').delete(id);
  if (e?.audioId) store(t, 'audio').delete(e.audioId);
});

// ---------- audio ----------
export const getAudio = (id) => tx(['audio'], 'readonly', (t) => reqP(store(t, 'audio').get(id)));
export const putAudio = (a) => tx(['audio'], 'readwrite', (t) => reqP(store(t, 'audio').put(a)));

// ---------- practice sessions ----------
export const getAllSessions = () => tx(['sessions'], 'readonly', (t) => reqP(store(t, 'sessions').getAll()))
  .then((list) => list.sort((a, b) => a.createdAt - b.createdAt));
export const getSession = (id) => tx(['sessions'], 'readonly', (t) => reqP(store(t, 'sessions').get(id)));
export const putSession = (s) => tx(['sessions'], 'readwrite', (t) => reqP(store(t, 'sessions').put(s)));
/** Save a session and (optionally) one audio record atomically — used for voice turns. */
export const putSessionWithAudio = (s, audio) => tx(['sessions', 'audio'], 'readwrite', (t) => {
  if (audio) store(t, 'audio').put(audio);
  return reqP(store(t, 'sessions').put(s));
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
export const putProgress = (p) => tx(['progress'], 'readwrite', (t) => reqP(store(t, 'progress').put(p)));
export const putProgressMany = (list) => tx(['progress'], 'readwrite', (t) => { list.forEach((p) => store(t, 'progress').put(p)); });
export const deleteProgress = (id) => tx(['progress'], 'readwrite', (t) => reqP(store(t, 'progress').delete(id)));

// ---------- cards ----------
export const getAllCards = () => tx(['cards'], 'readonly', (t) => reqP(store(t, 'cards').getAll()));
export const putCard = (c) => tx(['cards'], 'readwrite', (t) => reqP(store(t, 'cards').put(c)));
export const putCards = (cs) => tx(['cards'], 'readwrite', (t) => { cs.forEach((c) => store(t, 'cards').put(c)); });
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
export const setSetting = (key, value) => tx(['settings'], 'readwrite', (t) => reqP(store(t, 'settings').put({ key, value })));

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
  const [entries, cards, settings, sessions, progress] = await Promise.all([getAllEntries(), getAllCards(), getSettings(), getAllSessions(), getAllProgress()]);
  const { apiKey, lessonResume, ...safeSettings } = settings; // never export the key (or half-finished lesson state)
  const parts = [`{"app":"hanashi-nikki","version":3,"exportedAt":${Date.now()},`,
    `"settings":${JSON.stringify(safeSettings)},`,
    `"entries":${JSON.stringify(entries)},`,
    `"sessions":${JSON.stringify(sessions)},`,
    `"progress":${JSON.stringify(progress)},`,
    `"cards":${JSON.stringify(cards)},"audio":[`];
  let first = true;
  const audioIds = [...new Set([...entries.map((e) => e.audioId), ...sessions.flatMap(sessionAudioIds)])].filter(Boolean);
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
  let entries = 0, cards = 0, audio = 0, sessions = 0, progress = 0;
  for (const a of data.audio || []) {
    if (!a?.id || typeof a.data !== 'string') continue;
    await putAudio({ id: a.id, blob: base64ToBlob(a.data, a.mimeType), mimeType: a.mimeType });
    audio++;
  }
  for (const e of data.entries) {
    if (!e?.id || !e.date) continue;
    await putEntry(e); entries++;
  }
  for (const s of Array.isArray(data.sessions) ? data.sessions : []) {
    if (!s?.id || !s.date || !Array.isArray(s.turns)) continue;
    await putSession(s); sessions++;
  }
  if (Array.isArray(data.progress)) {
    const valid = data.progress.filter((p) => p && typeof p.id === 'string' && p.id && (p.kind === 'grammar' || p.kind === 'vocab'));
    if (valid.length) await putProgressMany(valid);
    progress = valid.length;
  }
  if (Array.isArray(data.cards)) {
    const valid = data.cards.filter((c) => c?.id && c.front);
    if (valid.length) await putCards(valid);
    cards = valid.length;
  }
  if (data.settings && typeof data.settings === 'object') {
    for (const [k, v] of Object.entries(data.settings)) {
      if (k === 'apiKey' || k === 'lessonResume' || !(k in DEFAULT_SETTINGS || k === 'todayPrompt')) continue;
      await setSetting(k, v);
    }
  }
  return { entries, cards, audio, sessions, progress };
}

export async function deleteAll() {
  await tx(['entries', 'audio', 'cards', 'settings', 'sessions', 'progress'], 'readwrite', (t) => {
    for (const n of ['entries', 'audio', 'cards', 'settings', 'sessions', 'progress']) store(t, n).clear();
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
