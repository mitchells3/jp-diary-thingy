// sync.js — light sync file (phone ↔ Mac). PURE: builds the text-only payload and merges one into local data.
//
// The file has the learner's text data only — no recordings — so it stays small enough to AirDrop / save to iCloud
// Drive / email. Import MERGES: records are matched by id, the newer one (updatedAt, falling back to the record's other
// timestamps, then createdAt) wins, and nothing is ever deleted.
//
//   buildSyncPayload({ entries, cards, sessions, progress, readings, listenLog, settings, settingsStamps, device, now })
//   isSyncFile(data)
//   stampOf(record)                    → ms timestamp used for "newer wins"
//   mergeRecords(local, incoming, opts)→ { put:[records to write], added, updated, same }
//   mergeTargets(local, incoming)      → { list, added, updated }
//   mergeSettings(local, localStamps, incoming, incomingStamps) → { patch:{key:value}, stamps:{key:ms} }
//   planSyncImport(localData, file)    → { stores:{name:{put,added,updated}}, settings:{patch,stamps}, targets, summary }
//   syncSummaryText(summary)           → "Added 12 entries · updated 40 cards" (or "Already up to date")

export const SYNC_KIND = 'sync';
export const SYNC_VERSION = 1;
export const SYNC_FILE = 'hanashi-nikki-sync.json';
export const SYNC_STORES = ['entries', 'cards', 'sessions', 'progress', 'readings', 'listenLog'];
/** Settings that belong to one device (or are secrets / half-finished state) and never travel. */
export const SETTINGS_NEVER = new Set(['apiKey', 'lessonResume', 'mixedResume', 'backupDirName', 'lastAutoBackupAt', 'lastExportAt',
  'backupNudgeDismissedAt', 'ankiConnectUrl', 'soundAsked', 'textSize', 'reduceMotion', 'dyslexiaFont', 'lastSyncAt', 'lastSyncFrom', 'targets']);
const NOUN = { entries: ['entry', 'entries'], cards: ['card', 'cards'], sessions: ['practice session', 'practice sessions'],
  progress: ['lesson record', 'lesson records'], readings: ['read', 'reads'], listenLog: ['listening log', 'listening logs'], targets: ['target', 'targets'],
  settings: ['setting', 'settings'] };

const arr = (x) => (Array.isArray(x) ? x : []);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const dateMs = (d) => { const t = Date.parse(String(d || '')); return Number.isFinite(t) ? t : 0; };

/** The record's "last changed" time: updatedAt, else the newest of its other timestamps, else createdAt. */
export function stampOf(r) {
  if (!r || typeof r !== 'object') return 0;
  if (num(r.updatedAt)) return num(r.updatedAt);
  return Math.max(num(r.createdAt), num(r.lastReviewed), num(r.finishedAt), num(r.lastSeenAt), num(r.at), num(r.endedAt));
}

/** Entry without anything audio-sized (the audio blob never was in the record; metrics' frame arrays are big, keep them). */
function slimEntry(e) {
  const { audioBlob, blob, ...rest } = e || {};
  return rest;
}

export function buildSyncPayload({ entries = [], cards = [], sessions = [], progress = [], readings = [], listenLog = [], settings = {}, settingsStamps = {},
  device = '', now = Date.now() } = {}) {
  const s = {}, st = {};
  for (const [k, v] of Object.entries(settings || {})) {
    if (SETTINGS_NEVER.has(k) || v === undefined) continue;
    s[k] = v; st[k] = num(settingsStamps?.[k]);
  }
  return {
    app: 'hanashi-nikki', kind: SYNC_KIND, version: SYNC_VERSION, exportedAt: now, device: String(device || '').slice(0, 40),
    settings: s, settingsStamps: st, targets: arr(settings?.targets),
    entries: arr(entries).map(slimEntry), cards: arr(cards), sessions: arr(sessions), progress: arr(progress), readings: arr(readings), listenLog: arr(listenLog),
  };
}

export const isSyncFile = (d) => !!d && d.app === 'hanashi-nikki' && d.kind === SYNC_KIND && Array.isArray(d.cards);

const VALID = {
  entries: (e) => e && typeof e.id === 'string' && e.id && typeof e.date === 'string',
  cards: (c) => c && typeof c.id === 'string' && c.id && typeof c.front === 'string',
  sessions: (s) => s && typeof s.id === 'string' && s.id && typeof s.date === 'string' && Array.isArray(s.turns),
  progress: (p) => p && typeof p.id === 'string' && p.id && (p.kind === 'grammar' || p.kind === 'vocab'),
  readings: (r) => r && typeof r.id === 'string' && r.id && Number.isFinite(Number(r.createdAt)) && !!r.text && Array.isArray(r.text.paragraphs),
  listenLog: (r) => r && typeof r.id === 'string' && r.id && typeof r.videoId === 'string' && Number.isFinite(Number(r.at)),
};

/**
 * Newer wins by id; never deletes. `prepare(incoming, local)` may adjust a record before it's written (e.g. keep the
 * local audio id). -> { put, added, updated, same }
 */
export function mergeRecords(local, incoming, { valid = () => true, prepare = (x) => x } = {}) {
  const byId = new Map(arr(local).filter((r) => r && r.id).map((r) => [r.id, r]));
  const out = { put: [], added: 0, updated: 0, same: 0 };
  const seen = new Set();
  for (const r of arr(incoming)) {
    if (!valid(r) || seen.has(r.id)) continue;
    seen.add(r.id);
    const cur = byId.get(r.id);
    if (!cur) { out.put.push(prepare({ ...r, updatedAt: stampOf(r) || undefined }, null)); out.added++; continue; }
    if (stampOf(r) > stampOf(cur)) { out.put.push(prepare({ ...r }, cur)); out.updated++; } else out.same++;
  }
  for (const r of out.put) if (r.updatedAt === undefined) delete r.updatedAt;
  return out;
}

/** Targets live in settings.targets: by id; a retired/mastered status beats active; uses + correctDates are unioned. */
export function mergeTargets(local, incoming) {
  const list = arr(local).map((t) => ({ ...t }));
  const byId = new Map(list.map((t, i) => [t.id, i]));
  let added = 0, updated = 0;
  const rank = { active: 0, retired: 1, mastered: 2 };
  for (const t of arr(incoming)) {
    if (!t || typeof t.id !== 'string' || !t.ja) continue;
    if (!byId.has(t.id)) { byId.set(t.id, list.length); list.push({ ...t }); added++; continue; }
    const i = byId.get(t.id), cur = list[i];
    const uses = [...arr(cur.uses)];
    const useKey = (u) => `${u?.entryId || ''}|${u?.date || ''}`;
    const have = new Set(uses.map(useKey));
    for (const u of arr(t.uses)) if (!have.has(useKey(u))) { uses.push(u); have.add(useKey(u)); }
    const correct = [...new Set([...arr(cur.correctDates), ...arr(t.correctDates)])].sort();
    const status = (rank[t.status] || 0) > (rank[cur.status] || 0) ? t.status : cur.status;
    const last = [cur.lastPracticed, t.lastPracticed].filter(Boolean).sort().pop() || null;
    const newer = stampOf(t) > stampOf(cur) ? t : cur;
    const next = { ...cur, ...(newer === t ? t : {}), uses, correctDates: correct, status, lastPracticed: last };
    const norm = { ...cur, uses: arr(cur.uses), correctDates: arr(cur.correctDates), status: cur.status, lastPracticed: cur.lastPracticed || null };
    if (JSON.stringify(next) !== JSON.stringify(norm)) { list[i] = next; updated++; }
  }
  return { list, added, updated };
}

/** Per key: the incoming value wins when its stamp is newer than ours (a key we never set counts as 0). */
export function mergeSettings(local = {}, localStamps = {}, incoming = {}, incomingStamps = {}) {
  const patch = {}, stamps = {};
  for (const [k, v] of Object.entries(incoming || {})) {
    if (SETTINGS_NEVER.has(k) || v === undefined) continue;
    const theirs = num(incomingStamps?.[k]), ours = num(localStamps?.[k]);
    if (!theirs || theirs <= ours) continue; // unstamped (old) or not newer: keep ours
    if (JSON.stringify(local?.[k]) === JSON.stringify(v)) continue;
    patch[k] = v; stamps[k] = theirs;
  }
  return { patch, stamps };
}

/**
 * Everything an import will do (the caller writes it). localData: { entries, cards, …, settings, settingsStamps,
 * audioIds:Set } — entries whose audio isn't on this device are marked `remoteAudio` (never re-sent to Gemini here).
 */
export function planSyncImport(localData = {}, file = {}) {
  if (!isSyncFile(file)) throw Object.assign(new Error('That isn’t a Hanashi Nikki sync file.'), { code: 'format' });
  const audio = localData.audioIds instanceof Set ? localData.audioIds : new Set(arr(localData.audioIds));
  const stores = {};
  for (const name of SYNC_STORES) {
    const prepare = name === 'entries'
      ? (e, cur) => {
        const next = { ...e };
        if (cur?.audioId && audio.has(cur.audioId)) { next.audioId = cur.audioId; delete next.remoteAudio; }
        else if (e.audioId && !audio.has(e.audioId)) next.remoteAudio = true;
        if (!next.analysis && cur?.analysis) { next.analysis = cur.analysis; next.status = cur.status; next.error = cur.error ?? null; }
        return next;
      }
      : (x) => x;
    stores[name] = mergeRecords(localData[name], file[name], { valid: VALID[name], prepare });
  }
  const settings = mergeSettings(localData.settings, localData.settingsStamps, file.settings, file.settingsStamps);
  const targets = mergeTargets(localData.settings?.targets, file.targets);
  const summary = { from: String(file.device || ''), exportedAt: num(file.exportedAt) };
  for (const name of SYNC_STORES) summary[name] = { added: stores[name].added, updated: stores[name].updated };
  summary.targets = { added: targets.added, updated: targets.updated };
  summary.settings = { updated: Object.keys(settings.patch).length };
  return { stores, settings, targets, summary };
}

/** "Added 12 entries, 3 cards · updated 40 cards" */
export function syncSummaryText(sum) {
  if (!sum) return '';
  const added = [], updated = [];
  for (const name of [...SYNC_STORES, 'targets']) {
    const s = sum[name]; if (!s) continue;
    const n = NOUN[name];
    if (s.added) added.push(`${s.added} ${s.added === 1 ? n[0] : n[1]}`);
    if (s.updated) updated.push(`${s.updated} ${s.updated === 1 ? n[0] : n[1]}`);
  }
  if (sum.settings?.updated) updated.push(`${sum.settings.updated} ${sum.settings.updated === 1 ? 'setting' : 'settings'}`);
  const parts = [];
  if (added.length) parts.push(`added ${added.join(', ')}`);
  if (updated.length) parts.push(`updated ${updated.join(', ')}`);
  if (!parts.length) return 'Already up to date — nothing newer in that file.';
  const t = parts.join(' · ');
  return t.charAt(0).toUpperCase() + t.slice(1) + '.';
}

/** A short device label for the file ("iPhone", "Mac", "Android"…) — no user data. */
export function deviceLabel(ua = '', platform = '', touch = 0) {
  const u = String(ua);
  if (/iPhone/.test(u)) return 'iPhone';
  if (/iPad/.test(u) || (platform === 'MacIntel' && touch > 1)) return 'iPad';
  if (/Android/.test(u)) return 'Android';
  if (/Mac/.test(u) || /Mac/.test(platform)) return 'Mac';
  if (/Windows/.test(u)) return 'Windows PC';
  if (/Linux/.test(u)) return 'Linux';
  return 'another device';
}

export const syncFileName = (date) => `hanashi-nikki-sync-${date}.json`;
