// backup.js — weekly backup nudge, one-tap backup download, and (desktop Chrome/Edge) automatic backups into a
// folder the user picks (File System Access API). Everything degrades to a no-op where unsupported
// (Safari, iPhone, Firefox): those users get the download + weekly nudge only.
//
// The folder handle is kept in a tiny separate IndexedDB ('hanashi-handles') so db.js is untouched.
// Only files named hanashi-nikki-backup-YYYY-MM-DD.json are ever written or deleted; other files are never touched.
import { localDateStr, formatBytes } from './util.js';

export const DAY_MS = 24 * 3600 * 1000;
export const BACKUP_EVERY_DAYS = 7;
export const KEEP_BACKUPS = 8;
export const BACKUP_FILE_RE = /^hanashi-nikki-backup-(\d{4}-\d{2}-\d{2})\.json$/;
export const backupFileName = (dateStr = localDateStr()) => `hanashi-nikki-backup-${dateStr}.json`;

// ---------------------------------------------------------------------------------------------------------------
// Pure parts (node-tested)
// ---------------------------------------------------------------------------------------------------------------

/**
 * Is a backup nudge due? >7 days since the last backup of any kind (download or folder) and there is data.
 * A never-backed-up user is nudged once their oldest data is a week old (not on day one). A dismissed nudge
 * stays quiet for a week.
 */
export function isBackupDue({ lastExportAt = null, lastAutoBackupAt = null, dismissedAt = null, firstDataAt = null, hasData = false, now = Date.now() } = {}) {
  if (!hasData) return false;
  const last = Math.max(Number(lastExportAt) || 0, Number(lastAutoBackupAt) || 0);
  const since = last || Number(firstDataAt) || now;
  if (now - since <= BACKUP_EVERY_DAYS * DAY_MS) return false;
  if (dismissedAt && now - Number(dismissedAt) < BACKUP_EVERY_DAYS * DAY_MS) return false;
  return true;
}

/** Names of OUR backup files to delete so only the newest `keep` remain. Other names are ignored. */
export function backupsToDelete(names, keep = KEEP_BACKUPS) {
  const ours = [...new Set(names || [])].filter((n) => BACKUP_FILE_RE.test(n)).sort().reverse(); // YYYY-MM-DD sorts
  return ours.slice(Math.max(0, keep));
}

/** At most one automatic backup per local day. */
export function autoBackupDoneToday(lastAutoBackupAt, now = Date.now()) {
  return !!lastAutoBackupAt && localDateStr(new Date(Number(lastAutoBackupAt))) === localDateStr(new Date(now));
}

function firstDataAt(app) {
  const ts = [...(app.entries || []), ...(app.sessions || [])].map((x) => Number(x?.createdAt) || 0).filter(Boolean);
  return ts.length ? Math.min(...ts) : null;
}
const hasData = (app) => (app.entries?.length || 0) + (app.sessions?.length || 0) + (app.cards?.length || 0) > 0;

/** Synchronous status for banners and Settings. */
export function backupStatus(app, now = Date.now()) {
  const s = app.settings || {};
  const lastExportAt = s.lastExportAt || null;
  const lastAutoBackupAt = s.lastAutoBackupAt || null;
  const last = Math.max(Number(lastExportAt) || 0, Number(lastAutoBackupAt) || 0) || null;
  return {
    lastExportAt,
    lastAutoBackupAt,
    lastBackupAt: last,
    daysSince: last ? Math.floor((now - last) / DAY_MS) : null,
    folderName: s.backupDirName || null,
    folderSupported: supportsFolderBackup(),
    due: isBackupDue({ lastExportAt, lastAutoBackupAt, dismissedAt: s.backupNudgeDismissedAt, firstDataAt: firstDataAt(app), hasData: hasData(app), now }),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Download
// ---------------------------------------------------------------------------------------------------------------

/** The full backup (same format as Settings → Export: entries, sessions, cards, settings minus the API key, audio). */
export function exportBackupBlob(app) { return app.db.exportAll(); }

/** One tap: build the backup and download it (iPhone: share sheet → Save to Files). -> { name, size } */
export async function downloadBackup(app) {
  const blob = await exportBackupBlob(app);
  const name = `hanashi-nikki-${localDateStr()}.json`;
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
  let shared = false;
  if (isIOS && file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Hanashi Nikki backup' }); shared = true; } catch (e) {
      if (e?.name === 'AbortError') return { name, size: blob.size, cancelled: true };
    }
  }
  if (!shared) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  await app.setSetting('lastExportAt', Date.now());
  return { name, size: blob.size, sizeText: formatBytes(blob.size) };
}

// ---------------------------------------------------------------------------------------------------------------
// Folder backups (File System Access API)
// ---------------------------------------------------------------------------------------------------------------

export function supportsFolderBackup() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function'
    && typeof indexedDB !== 'undefined' && typeof FileSystemHandle !== 'undefined';
}

const HDB = 'hanashi-handles', HSTORE = 'handles', HKEY = 'backupDir';
function handlesDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(HDB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(HSTORE)) r.result.createObjectStore(HSTORE); };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function handleOp(mode, fn) {
  const db = await handlesDB();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(HSTORE, mode);
      const req = fn(t.objectStore(HSTORE));
      t.oncomplete = () => resolve(req?.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally { db.close(); }
}
export const getBackupDirHandle = () => handleOp('readonly', (s) => s.get(HKEY)).catch(() => null);
const saveHandle = (h) => handleOp('readwrite', (s) => s.put(h, HKEY));
const clearHandle = () => handleOp('readwrite', (s) => s.delete(HKEY));

async function permissionOf(handle, request = false) {
  const opts = { mode: 'readwrite' };
  try {
    let p = await handle.queryPermission?.(opts);
    if (p !== 'granted' && request) p = await handle.requestPermission?.(opts);
    return p || 'denied';
  } catch { return 'denied'; }
}

/** Show the folder picker (call from a tap), remember the folder, and back up into it right away. -> folder name or null. */
export async function chooseBackupFolder(app) {
  if (!supportsFolderBackup()) return null;
  let dir;
  try {
    dir = await window.showDirectoryPicker({ id: 'hanashi-backups', mode: 'readwrite', startIn: 'documents' });
  } catch (e) {
    if (e?.name === 'AbortError') return null;
    throw e;
  }
  if (await permissionOf(dir, true) !== 'granted') throw new Error('Permission to write to that folder was not given.');
  await saveHandle(dir);
  await app.setSetting('backupDirName', dir.name);
  await backupToFolder(app, { handle: dir });
  return dir.name;
}

export async function forgetBackupFolder(app) {
  try { await clearHandle(); } catch { /* */ }
  await app.setSetting('backupDirName', null);
}

/**
 * Write today's backup into the chosen folder and prune old ones (keeps the newest 8 of ours).
 * interactive = called inside a tap, so permission may be re-requested.
 * -> { ok, name?, size?, deleted?, reason? }  reason: 'unsupported' | 'no_folder' | 'permission'
 */
export async function backupToFolder(app, { interactive = false, handle = null } = {}) {
  if (!supportsFolderBackup()) return { ok: false, reason: 'unsupported' };
  const dir = handle || await getBackupDirHandle();
  if (!dir) return { ok: false, reason: 'no_folder' };
  if (await permissionOf(dir, interactive) !== 'granted') return { ok: false, reason: 'permission' };
  const blob = await exportBackupBlob(app);
  const name = backupFileName();
  const fh = await dir.getFileHandle(name, { create: true });
  const w = await fh.createWritable();
  try { await w.write(blob); await w.close(); } catch (e) { try { await w.abort(); } catch { /* */ } throw e; }
  const names = [];
  try { for await (const [n, h] of dir.entries()) if (h.kind === 'file') names.push(n); } catch { /* listing not allowed */ }
  const del = backupsToDelete(names);
  for (const n of del) { try { await dir.removeEntry(n); } catch { /* in use / gone */ } }
  await app.setSetting('lastAutoBackupAt', Date.now());
  if (app.settings.backupDirName !== dir.name) await app.setSetting('backupDirName', dir.name);
  return { ok: true, name, size: blob.size, deleted: del };
}

/** Called once after boot. At most daily, only with a folder whose permission is still granted. Never throws. */
export async function maybeAutoBackup(app) {
  try {
    if (!supportsFolderBackup()) return { ok: false, reason: 'unsupported' };
    if (autoBackupDoneToday(app.settings.lastAutoBackupAt)) return { ok: false, reason: 'done_today' };
    if (!hasData(app)) return { ok: false, reason: 'no_data' };
    return await backupToFolder(app, { interactive: false });
  } catch (e) {
    console.warn('auto-backup failed', e);
    return { ok: false, reason: 'error', error: String(e?.message || e) };
  }
}

/** For Settings / setup: does the saved folder still have permission? 'granted' | 'prompt' | 'denied' | null (none). */
export async function folderPermission() {
  if (!supportsFolderBackup()) return null;
  const dir = await getBackupDirHandle();
  if (!dir) return null;
  return permissionOf(dir, false);
}

// ---------------------------------------------------------------------------------------------------------------
// v8 light sync file (phone ↔ Mac): text only, merge by id + updatedAt (js/sync.js has the rules)
// ---------------------------------------------------------------------------------------------------------------

async function syncMod() { return import('./sync.js'); }
const deviceName = async () => (await syncMod()).deviceLabel(navigator.userAgent, navigator.platform, navigator.maxTouchPoints || 0);

/** The sync file as a Blob (no audio, no API key). */
export async function exportSyncBlob(app) {
  const S = await syncMod();
  const db = app.db;
  const [entries, cards, sessions, progress, readings, listenLog, settings, settingsStamps] = await Promise.all([
    db.getAllEntries(), db.getAllCards(), db.getAllSessions(), db.getAllProgress().catch(() => []), db.getAllReadings().catch(() => []),
    db.getListenLog().catch(() => []), db.getSettings(), db.getSettingStamps ? db.getSettingStamps().catch(() => ({})) : {}]);
  const payload = S.buildSyncPayload({ entries, cards, sessions, progress, readings, listenLog, settings, settingsStamps, device: await deviceName() });
  return new Blob([JSON.stringify(payload)], { type: 'application/json' });
}

/** Download (iPhone: share sheet → AirDrop / Save to Files) the sync file. -> { name, size, sizeText } */
export async function downloadSyncFile(app) {
  const S = await syncMod();
  const blob = await exportSyncBlob(app);
  const name = S.syncFileName(localDateStr());
  const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
  const touch = /iP(hone|ad|od)|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let shared = false;
  if (touch && file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Hanashi Nikki sync file' }); shared = true; } catch (e) {
      if (e?.name === 'AbortError') return { name, size: blob.size, cancelled: true };
    }
  }
  if (!shared) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  await app.setSetting('lastSyncAt', Date.now());
  return { name, size: blob.size, sizeText: formatBytes(blob.size) };
}

/**
 * Merge a parsed sync file into this device (newer wins, nothing deleted), then reload the app's data.
 * -> { summary, text }
 */
export async function importSyncData(app, data) {
  const S = await syncMod();
  const db = app.db;
  const [entries, cards, sessions, progress, readings, listenLog, settings, settingsStamps] = await Promise.all([
    db.getAllEntries(), db.getAllCards(), db.getAllSessions(), db.getAllProgress().catch(() => []), db.getAllReadings().catch(() => []),
    db.getListenLog().catch(() => []), db.getSettings(), db.getSettingStamps ? db.getSettingStamps().catch(() => ({})) : {}]);
  const audioIds = new Set();
  for (const id of new Set(entries.map((e) => e.audioId).filter(Boolean))) { try { if ((await db.getAudio(id))?.blob) audioIds.add(id); } catch { /* */ } }
  const plan = S.planSyncImport({ entries, cards, sessions, progress, readings, listenLog, settings, settingsStamps, audioIds }, data);
  for (const name of S.SYNC_STORES) { const put = plan.stores[name].put; if (put.length) await db.putRaw(name, put); }
  const patch = { ...plan.settings.patch }, stamps = { ...plan.settings.stamps };
  if (plan.targets.added || plan.targets.updated) { patch.targets = plan.targets.list; stamps.targets = Date.now(); }
  if (Object.keys(patch).length) await db.putSettingsRaw(patch, stamps);
  await db.setSetting('lastSyncFrom', { device: plan.summary.from, exportedAt: plan.summary.exportedAt, at: Date.now() });
  await app.reloadAll();
  try { app.emit('settings', { key: 'lastSyncFrom' }); } catch { /* */ }
  return { summary: plan.summary, text: S.syncSummaryText(plan.summary) };
}

/** Read a File the learner picked and merge it. Throws a friendly Error for the wrong kind of file. */
export async function importSyncFile(app, file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('That file isn’t readable JSON.'); }
  const S = await syncMod();
  if (!S.isSyncFile(data)) {
    throw new Error(data?.app === 'hanashi-nikki' ? 'That’s a full backup, not a sync file — use “Import a backup file” for it.' : 'That isn’t a Hanashi Nikki sync file.');
  }
  return importSyncData(app, data);
}

/** Folder sync (desktop Chrome/Edge with a backup folder, e.g. in iCloud Drive / Dropbox): write hanashi-nikki-sync.json. */
export async function syncToFolder(app, { interactive = true } = {}) {
  if (!supportsFolderBackup()) return { ok: false, reason: 'unsupported' };
  const dir = await getBackupDirHandle();
  if (!dir) return { ok: false, reason: 'no_folder' };
  if (await permissionOf(dir, interactive) !== 'granted') return { ok: false, reason: 'permission' };
  const S = await syncMod();
  const blob = await exportSyncBlob(app);
  const fh = await dir.getFileHandle(S.SYNC_FILE, { create: true });
  const w = await fh.createWritable();
  try { await w.write(blob); await w.close(); } catch (e) { try { await w.abort(); } catch { /* */ } throw e; }
  await app.setSetting('lastSyncAt', Date.now());
  return { ok: true, name: S.SYNC_FILE, size: blob.size };
}
/** Merge hanashi-nikki-sync.json from the backup folder, if it's there. */
export async function syncFromFolder(app, { interactive = true } = {}) {
  if (!supportsFolderBackup()) return { ok: false, reason: 'unsupported' };
  const dir = await getBackupDirHandle();
  if (!dir) return { ok: false, reason: 'no_folder' };
  if (await permissionOf(dir, interactive) !== 'granted') return { ok: false, reason: 'permission' };
  const S = await syncMod();
  let fh;
  try { fh = await dir.getFileHandle(S.SYNC_FILE); } catch { return { ok: false, reason: 'no_file' }; }
  const file = await fh.getFile();
  const r = await importSyncFile(app, file);
  return { ok: true, ...r };
}
