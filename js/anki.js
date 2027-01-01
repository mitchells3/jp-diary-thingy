// anki.js — get Hanashi Nikki flashcards into Anki, two ways:
//   1. exportAnkiFile: a "Notes in Plain Text" .txt (tab-separated) file that Anki imports on any device
//      (File → Import). Header lines tell Anki the separator, HTML, columns, deck and tags column.
//   2. sendToAnki: direct send to the desktop Anki app through the AnkiConnect add-on (code 2055492159), with
//      optional natural-voice audio from Gemini attached to each note.
//
// AnkiConnect (https://git.foosoft.net/alex/anki-connect): POST JSON { action, version: 6, params } to
// http://127.0.0.1:8765 → { result, error }. Only origins in its config's webCorsOriginList may call it, except
// `requestPermission`, which any origin may call (Anki then shows an "allow this site?" popup).
// The body is sent as text/plain (no JSON content-type) so the browser doesn't need a CORS preflight.
import { escapeHtml, localDateStr } from './util.js';
import { currentLang } from './lang.js';

export const DEFAULT_DECK = '話し日記 Hanashi Nikki';
export const DEFAULT_ANKI_URL = 'http://127.0.0.1:8765';
export const MODEL_NAME = 'Hanashi Nikki';
export const MODEL_FIELDS = ['Front', 'Back', 'Note', 'Audio'];
export const APP_ORIGIN = 'https://mitchells3.github.io';
export const ANKICONNECT_CODE = '2055492159';
const CHUNK = 10;

/** Only the current language's cards (app.langCards from the Hubs shell when present). */
export const langCards = (app) => (typeof app?.langCards === 'function' ? app.langCards() : app?.cards || []);
export const deckName = (app) => String(app?.settings?.ankiDeck || '').trim() || DEFAULT_DECK;

// v8: one deck per language (+ optional extra decks by card type or source).
export const DEFAULT_LANG_DECKS = { ja: DEFAULT_DECK, ko: 'personal' }; // ko: mitchell's own deck
const OLD_KO_DECKS = ['말하기 일기 Hanashi Nikki · 한국어', 'personall']; // earlier defaults; saved copies count as “not set”
export const cleanDeck = (v) => String(v || '').replace(/[\t\r\n"]/g, ' ').trim();
/** The language's main deck. Japanese keeps the old single "Deck" setting so existing setups don't move. */
export function langDeck(app, lang = 'ja') {
  const map = app?.settings?.ankiDecks || {};
  const set = cleanDeck(map[lang]);
  if (set && !(lang === 'ko' && OLD_KO_DECKS.includes(set))) return set;
  if (lang === 'ja') return deckName(app);
  return DEFAULT_LANG_DECKS[lang] || `${DEFAULT_DECK} · ${lang}`;
}
/** What a rule can match: card type, or where the card came from. */
export const DECK_RULE_KINDS = { vocab: 'Word cards', grammar: 'Grammar cards', correction: 'Corrections (fix-it)', listen: 'Listening cards' };
export const DECK_RULE_SOURCES = { diary: 'From my diary', practice: 'From practice', lesson: 'From lessons', listening: 'From listening clips', reading: 'From reading', song: 'From songs', pictures: 'From picture talk', howsay: 'From “How do I say…?”', exam: 'From exam mode' };
/** Deck for one card: the first matching extra-deck rule for its language, else the language deck. Pure. */
export function deckFor(card, app) {
  const lang = card?.lang || 'ja';
  const src = cardSource(card, app);
  for (const r of app?.settings?.ankiDeckRules || []) {
    const deck = cleanDeck(r?.deck);
    if (!deck || (r.lang && r.lang !== lang)) continue;
    if (r.match === `kind:${card?.kind || 'vocab'}` || r.match === `source:${src}`) return deck;
  }
  return langDeck(app, lang);
}
export const ankiUrl = (app) => String(app?.settings?.ankiConnectUrl || '').trim().replace(/\/+$/, '') || DEFAULT_ANKI_URL;

// ---------------------------------------------------------------------------------------------------------------
// Card → note fields (pure)
// ---------------------------------------------------------------------------------------------------------------

/** One field, safe for a tab-separated #html:true file: HTML-escaped, tabs → space, newlines → <br>. */
export function tsvField(v) {
  return escapeHtml(String(v ?? ''))
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/\n/g, '<br>')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .trim();
}

/** Where a card came from: 'practice' (a 練習 session) or 'diary' (an entry). */
export function cardSource(card, app) {
  const id = card?.sourceEntryId;
  if (id && /^lesson:/.test(String(id))) return 'lesson';
  // v6/v7 sources: listening clips, graded reads, songs, picture talk (otherwise they'd be tagged "diary")
  const pre = id ? (String(id).match(/^(listen|read|song|pic|howsay|exam):/) || [])[1] : null;
  if (pre) return { listen: 'listening', read: 'reading', song: 'song', pic: 'pictures', howsay: 'howsay', exam: 'exam' }[pre];
  if (id && (app?.sessions || []).some((s) => s.id === id)) return 'practice';
  if (id && /^s-|^sess/i.test(String(id))) return 'practice';
  return 'diary';
}

const tagSafe = (s) => String(s || '').trim().replace(/\s+/g, '_').replace(/[^\p{L}\p{N}_:-]/gu, '');
export function cardTags(card, app) {
  return ['hanashi-nikki', `hanashi-nikki::${tagSafe(card.kind || 'vocab')}`, `hanashi-nikki::${cardSource(card, app)}`,
    card.lang && card.lang !== 'ja' ? `hanashi-nikki::${tagSafe(card.lang)}` : null].filter(Boolean);
}

/** Note fields as HTML (escaped). */
export function noteFields(card) {
  if (card?.kind === 'listen') return { ...listenFields(card, false), Back: tsvField(card.back), Note: tsvField(card.note), Audio: '' };
  return { Front: tsvField(card.front), Back: tsvField(card.back), Note: tsvField(card.note), Audio: '' };
}
/**
 * v6 listening cards. With audio (AnkiConnect + Gemini voice): Front = "[listen]" (+ the lesson, so Anki's duplicate
 * check tells cards apart) and the sound goes INTO the Front field, so it plays on the question side.
 * Without audio (import file, or no voice): the Japanese has to be on the front, so it becomes a reading card.
 */
export function listenFields(card, withAudio) {
  const sub = String(card?.front || '').split('\n').slice(1).join(' ').trim();
  const ja = audioTextFor(card) || String(card?.audioText || '').trim();
  return { Front: tsvField(withAudio || !ja ? `[listen]${sub ? `\n${sub}` : ''}` : `[listen] ${ja}`) };
}

/** Cards not yet in Anki (no ankiNoteId) — and, for the file, not already exported to a file. */
export function selectCards(cards, { onlyNew = true, target = 'file', lang = null } = {}) {
  const list = (cards || []).filter((c) => c && c.front && (!lang || (c.lang || 'ja') === lang));
  if (!onlyNew) return list;
  return list.filter((c) => !c.ankiNoteId && (target !== 'file' || !c.ankiExportedAt));
}

/**
 * The import file text. Columns Front, Back, Note, Tags. With Anki's built-in "Basic" note type the Note column
 * isn't mapped by default, so the note is also appended (small, grey) under the Back so nothing is lost.
 */
export function buildAnkiFile(cards, app, { deck = null } = {}) {
  // One deck → a #deck header; several (per language / extra decks) → a Deck column Anki reads (2.1.55+).
  const decks = cards.map((c) => cleanDeck(deck) || deckFor(c, app));
  const many = new Set(decks).size > 1;
  const lines = ['#separator:tab', '#html:true', many ? '#columns:Front\tBack\tNote\tTags\tDeck' : '#columns:Front\tBack\tNote\tTags',
    ...(many ? ['#deck column:5'] : [`#deck:${decks[0] || langDeck(app, currentLang(app))}`]), '#tags column:4'];
  cards.forEach((c, i) => {
    const f = noteFields(c);
    const back = f.Note ? `${f.Back}<br><br><span style="color:#888;font-size:85%">${f.Note}</span>` : f.Back;
    lines.push([f.Front, back, f.Note, cardTags(c, app).join(' '), ...(many ? [decks[i]] : [])].join('\t'));
  });
  return `${lines.join('\n')}\n`;
}

/** Save card patches (in IndexedDB and in app.cards) in one write. */
async function patchCards(app, patches) {
  if (!patches.length) return;
  const byId = new Map(app.cards.map((c) => [c.id, c]));
  const next = patches.map(({ id, ...p }) => ({ ...byId.get(id), ...p })).filter((c) => c.id);
  await app.db.putCards(next);
  const m = new Map(next.map((c) => [c.id, c]));
  app.cards = app.cards.map((c) => m.get(c.id) || c);
  app.emit?.('cards');
}

/** Download the import file. -> { count } (count 0 = nothing to export, no file). */
export async function exportAnkiFile(app, { onlyNew = true } = {}) {
  const cards = selectCards(langCards(app), { onlyNew, target: 'file', lang: currentLang(app) });
  if (!cards.length) return { count: 0 };
  const text = buildAnkiFile(cards, app);
  const name = `hanashi-nikki-anki-${localDateStr()}.txt`;
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const file = typeof File === 'function' ? new File([blob], name, { type: 'text/plain' }) : null;
  let done = false;
  if (isIOS && file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Hanashi Nikki cards for Anki' }); done = true; } catch (e) { if (e?.name === 'AbortError') return { count: 0, cancelled: true }; }
  }
  if (!done) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  const now = Date.now();
  await patchCards(app, cards.map((c) => ({ id: c.id, ankiExportedAt: now })));
  return { count: cards.length, name, text };
}

// ---------------------------------------------------------------------------------------------------------------
// AnkiConnect
// ---------------------------------------------------------------------------------------------------------------

export class AnkiError extends Error {
  /** code: 'not_running' | 'cors' | 'local_network' | 'unsupported' | 'anki_denied' | 'api_key' | 'old_version' | 'anki' */
  constructor(code, message) { super(message); this.name = 'AnkiError'; this.code = code; }
}

/** One-line fixes for each error category (shown in Settings and Check my setup). */
export const ANKI_FIXES = {
  not_running: 'Open Anki on this computer (with the AnkiConnect add-on installed), then try again.',
  cors: 'AnkiConnect is running but blocks this site. Paste the config below into Anki → Tools → Add-ons → AnkiConnect → Config, then restart Anki.',
  local_network: 'Your browser blocked access to apps on this device. Click the icon at the left of the address bar → Site settings → allow “Local network access” (or “Apps on device”), then reload.',
  unsupported: 'Direct send needs Anki on a computer with Chrome, Edge or Firefox. Use “Export file for Anki” instead.',
  anki_denied: 'Anki was told not to trust this site. In AnkiConnect’s config remove it from ignoreOriginList and add it to webCorsOriginList (snippet below).',
  api_key: 'AnkiConnect has an apiKey set. Remove it (set "apiKey": null) in AnkiConnect’s config, or use the export file.',
  old_version: 'Update AnkiConnect: Anki → Tools → Add-ons → AnkiConnect → Check for updates.',
  no_deck: 'Type the deck’s exact name in the Korean box under Decks (for a subdeck: Parent::Deck), then send again.',
  anki: 'Anki reported an error — see the message. Restarting Anki usually helps.',
};

export function isMobileDevice() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  return /iP(hone|ad|od)|Android|Mobile/i.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** The exact AnkiConnect config to paste (defaults + this app's origin in webCorsOriginList). */
export function ankiConfigSnippet(origin = (typeof location !== 'undefined' ? location.origin : APP_ORIGIN), url = DEFAULT_ANKI_URL) {
  const origins = ['http://localhost', APP_ORIGIN];
  if (origin && origin !== 'null' && !origins.includes(origin)) origins.push(origin);
  let port = 8765, bind = '127.0.0.1';
  try { const u = new URL(url); port = Number(u.port) || 8765; if (!/^(127\.|localhost$)/.test(u.hostname)) bind = '0.0.0.0'; } catch { /* default */ }
  return JSON.stringify({ apiKey: null, apiLogPath: null, ignoreOriginList: [], webBindAddress: bind, webBindPort: port, webCorsOriginList: origins }, null, 4);
}

const isLoopback = (url) => { try { return /^(127\.\d+\.\d+\.\d+|localhost|\[::1\])$/.test(new URL(url).hostname); } catch { return true; } };

/** Chrome's permission for reaching apps on this device (names changed across versions). */
export async function localNetworkPermission(query = (typeof navigator !== 'undefined' && navigator.permissions?.query ? (d) => navigator.permissions.query(d) : null)) {
  if (!query) return null;
  for (const name of ['loopback-network', 'local-network-access', 'local-network']) {
    try { const r = await query({ name }); if (r?.state) return r.state; } catch { /* unknown name */ }
  }
  return null;
}

/** Is this page itself served from this device / the LAN? (Then the browser's local-network permission doesn't apply.) */
const pageIsLocal = () => {
  try { return typeof location !== 'undefined' && /^(localhost|127\.|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname); } catch { return false; }
};

/** Tell apart "not running", "CORS blocked" and "local network denied" after a failed fetch. */
export async function classifyFetchFailure(url, { fetchImpl = globalThis.fetch, permissionQuery } = {}) {
  // An opaque (no-cors) request succeeds if something is listening, even when CORS would block reading it.
  try {
    await fetchImpl(url, { method: 'POST', mode: 'no-cors', body: JSON.stringify({ action: 'version', version: 6 }) });
    return 'cors';
  } catch { /* nothing reachable */ }
  if (!pageIsLocal() && (await localNetworkPermission(permissionQuery)) === 'denied') return 'local_network';
  return 'not_running';
}

/** One AnkiConnect call. Throws AnkiError. */
export async function ankiRequest(url, action, params, { fetchImpl = globalThis.fetch, timeoutMs = 60000, permissionQuery } = {}) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  let res;
  try {
    const init = { method: 'POST', body: JSON.stringify(params === undefined ? { action, version: 6 } : { action, version: 6, params }), signal: ctl?.signal };
    if (!isLoopback(url)) init.targetAddressSpace = 'local'; // Chrome local-network access (LAN address)
    res = await fetchImpl(url, init);
  } catch (e) {
    if (e?.name === 'AbortError') throw new AnkiError('not_running', 'Anki didn’t answer in time.');
    const code = await classifyFetchFailure(url, { fetchImpl, permissionQuery });
    throw new AnkiError(code, code === 'cors' ? 'AnkiConnect blocked this site (CORS).' : code === 'local_network' ? 'The browser blocked local network access.' : 'Couldn’t reach Anki — is it open?');
  } finally { if (timer) clearTimeout(timer); }
  let body;
  try { body = await res.json(); } catch { throw new AnkiError('anki', `AnkiConnect returned an unreadable reply (HTTP ${res.status}).`); }
  if (body && typeof body === 'object' && 'error' in body && body.error) {
    const msg = String(body.error);
    if (/api ?key/i.test(msg)) throw new AnkiError('api_key', msg);
    throw new AnkiError('anki', msg);
  }
  return body && typeof body === 'object' && 'result' in body ? body.result : body;
}

/** -> { ok, version, error, message, fix } error: one of AnkiError codes, or null when ok. */
export async function ankiConnectStatus(app, { fetchImpl = globalThis.fetch, mobile = isMobileDevice(), permissionQuery } = {}) {
  const fail = (code, message) => ({ ok: false, version: null, error: code, message, fix: ANKI_FIXES[code] || '' });
  if (mobile || typeof fetchImpl !== 'function') return fail('unsupported', 'Direct send works with Anki on a computer.');
  const url = ankiUrl(app);
  const opts = { fetchImpl, permissionQuery };
  try {
    let version = null;
    try {
      const p = await ankiRequest(url, 'requestPermission', undefined, opts);
      if (p && typeof p === 'object') {
        if (p.permission === 'denied') return fail('anki_denied', 'Anki denied this site.');
        if (p.requireApikey) return fail('api_key', 'AnkiConnect requires an API key.');
        version = Number(p.version) || null;
      }
    } catch (e) {
      // Old AnkiConnect without requestPermission: fall through to `version`.
      if (!(e instanceof AnkiError) || e.code !== 'anki') throw e;
    }
    if (!version) version = Number(await ankiRequest(url, 'version', undefined, opts)) || null;
    if (!version) return fail('anki', 'AnkiConnect gave an unexpected reply. Restart Anki and try again.');
    if (version < 6) return fail('old_version', `AnkiConnect version ${version} is too old (need 6).`);
    return { ok: true, version, error: null, message: `AnkiConnect v${version}`, fix: '' };
  } catch (e) {
    if (e instanceof AnkiError) return fail(e.code, e.message);
    return fail('anki', String(e?.message || e));
  }
}

/** Card templates for the "Hanashi Nikki" note type: question first, then answer + note + audio. */
export const MODEL_CSS = `.card { font-family: "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", system-ui, sans-serif;
  font-size: 24px; line-height: 1.5; text-align: center; color: #2a2723; background: #fffcf6; padding: 12px; }
.nightMode.card, .night_mode .card { color: #ede6da; background: #262320; }
.hn-front { font-size: 26px; }
.hn-back { font-size: 24px; }
.hn-note { margin-top: 14px; font-size: 16px; color: #6f675c; }
.nightMode .hn-note, .night_mode .hn-note { color: #a69d8f; }
hr#answer { border: 0; border-top: 1px solid #e6dccb; margin: 16px 0; }
.hn-tag { font-size: 12px; color: #9a9184; letter-spacing: .04em; }`;
export const MODEL_TEMPLATES = [{
  Name: 'Recall',
  Front: '<div class="hn-tag">話し日記</div>\n<div class="hn-front">{{Front}}</div>',
  Back: '<div class="hn-tag">話し日記</div>\n<div class="hn-front">{{Front}}</div>\n<hr id="answer">\n<div class="hn-back">{{Back}}</div>\n{{#Note}}<div class="hn-note">{{Note}}</div>{{/Note}}\n{{Audio}}',
}];

/**
 * The deck in Anki that a name means. Pure. Anki's own spelling wins (“Korean::Personal” for “personal”), so cards land
 * in the existing deck instead of a new one beside it. → full deck name, or null when Anki has no such deck.
 */
export function findDeck(name, existing, lang = '') {
  const all = Array.isArray(existing) ? existing.map(String) : [];
  if (all.includes(name)) return name;
  const low = (s) => s.normalize('NFC').trim().toLowerCase();
  const same = all.find((d) => low(d) === low(name));
  if (same) return same;
  const leaf = all.filter((d) => low(d.split('::').pop()) === low(name));
  const inLang = lang === 'ko' ? leaf.filter((d) => /korean|한국|韓国/i.test(d)) : [];
  return inLang[0] || (leaf.length === 1 ? leaf[0] : null);
}

/** Language deck → the matching deck in Anki, remembered so the export file uses the same name. */
async function linkLangDeck(app, url, lang, opts) {
  const name = langDeck(app, lang);
  if (lang !== 'ko') return name;
  const names = await ankiRequest(url, 'deckNames', undefined, opts);
  const hit = findDeck(name, names, lang);
  if (!hit && name === DEFAULT_LANG_DECKS.ko) {
    const near = (Array.isArray(names) ? names : []).filter((d) => /personal/i.test(d)).slice(0, 3);
    throw new AnkiError('no_deck', `Anki has no single deck called “${name}”.${near.length ? ` Close ones: ${near.map((d) => `“${d}”`).join(', ')}.` : ''}`);
  }
  if (hit && hit !== name) await app.setSetting('ankiDecks', { ...(app.settings.ankiDecks || {}), [lang]: hit });
  return hit || name;
}

async function ensureModelAndDeck(url, deck, opts) {
  const names = await ankiRequest(url, 'modelNames', undefined, opts);
  let created = false;
  if (!Array.isArray(names) || !names.includes(MODEL_NAME)) {
    await ankiRequest(url, 'createModel', { modelName: MODEL_NAME, inOrderFields: MODEL_FIELDS, css: MODEL_CSS, isCloze: false, cardTemplates: MODEL_TEMPLATES }, opts);
    created = true;
  }
  await ankiRequest(url, 'createDeck', { deck }, opts);
  return { createdModel: created };
}

/** The Japanese to read aloud for a card's answer side (or '' if there's nothing sensible to say). */
export function audioTextFor(card) {
  if (card?.kind === 'listen' && String(card.audioText || '').trim().length <= 200 && String(card.audioText || '').trim()) return String(card.audioText).trim();
  const hasJa = (s) => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/.test(s);
  const clean = (s) => String(s || '').replace(/[【】]/g, '').replace(/[（(][^）)]*[）)]/g, '').replace(/\b[LH]{2,}\b|[A-Za-z].*$/g, '').replace(/＿+/g, '').trim().replace(/[\s=＝→\-–—:：,、]+$/, '');
  const first = String(card?.back || '').split(/\s[—–-]\s|\n|[：:]/)[0];
  let t = hasJa(first) ? clean(first) : '';
  if (!t && ['pronunciation', 'pitch', 'vocab'].includes(card?.kind) && hasJa(card?.front || '') && !/＿/.test(card.front)) t = clean(card.front);
  return t && hasJa(t) && t.length <= 200 ? t : '';
}

/** 16-bit PCM mono WAV (base64) from Float32 samples. */
export function wavBase64(samples, sampleRate, bytesToBase64) {
  const n = samples.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, Number(samples[i]) || 0)); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
  return bytesToBase64(new Uint8Array(buf));
}

/**
 * Send cards to Anki through AnkiConnect. -> { added, skipped, failed, audio, audioStopped, errors }
 * onlyNew: only cards without ankiNoteId. withAudio: attach the Gemini voice (needs a key; stops adding audio
 * after the first rate limit and carries on without it). deps: injectable for tests ({ fetchImpl, loadAI, loadTTS }).
 */
export async function sendToAnki(app, { onlyNew = true, withAudio = false, onProgress, fetchImpl = globalThis.fetch, loadTTS, mobile, permissionQuery } = {}) {
  const opts = { fetchImpl, permissionQuery };
  const url = ankiUrl(app);
  const cards = selectCards(langCards(app), { onlyNew, target: 'anki', lang: currentLang(app) });
  const dirty = dirtyCards(langCards(app), currentLang(app));
  const out = { added: 0, updated: 0, skipped: 0, failed: 0, audio: 0, audioStopped: null, errors: [], total: cards.length + dirty.length };
  const status = await ankiConnectStatus(app, { fetchImpl, permissionQuery, ...(mobile === undefined ? {} : { mobile }) });
  if (!status.ok) throw new AnkiError(status.error, status.message);
  if (!cards.length && !dirty.length) return out;
  out.deck = await linkLangDeck(app, url, currentLang(app), opts);
  const deckOf = new Map(cards.map((c) => [c.id, deckFor(c, app)]));
  const allDecks = [...new Set(deckOf.values())];
  if (allDecks.length) for (const d of allDecks) await ensureModelAndDeck(url, d, opts);
  else await ensureModelAndDeck(url, langDeck(app, currentLang(app)), opts);

  // Cards already in Anki that were fixed in the app (e.g. the front showed the answer): update them in place.
  const upd = [];
  for (const c of dirty) {
    const f = noteFields(c);
    try {
      await ankiRequest(url, 'updateNoteFields', { note: { id: c.ankiNoteId, fields: { Front: f.Front, Back: f.Back, Note: f.Note } } }, opts);
      out.updated++; upd.push({ id: c.id, ankiDirty: false });
    } catch (e) {
      if (e?.code !== 'anki') throw e;
      // Note deleted in Anki: forget the link so it's sent again as a new card next time.
      if (/not found|no note|does not exist/i.test(e.message || '')) upd.push({ id: c.id, ankiDirty: false, ankiNoteId: null });
      else { out.failed++; out.errors.push(e.message); }
    }
  }
  if (upd.length) await patchCards(app, upd);
  if (!cards.length) { if (out.updated) await app.setSetting('ankiLastSyncAt', Date.now()); return out; }

  // Voice: Gemini TTS via the app's lazily loaded ai.js (skipped silently when unavailable).
  let tts = null, ai = null;
  if (withAudio && app.settings.apiKey) {
    try {
      ai = await app.loadAI();
      tts = await (loadTTS ? loadTTS() : import('./gemini-tts.js'));
      if (tts.allTTSCoolingDown?.()) { out.audioStopped = 'rate_limit'; tts = null; }
    } catch { tts = null; }
  } else if (withAudio) out.audioStopped = 'no_key';

  for (let i = 0; i < cards.length; i += CHUNK) {
    const chunk = cards.slice(i, i + CHUNK);
    const notes = chunk.map((c) => {
      const deck = deckOf.get(c.id);
      return {
        deckName: deck, modelName: MODEL_NAME, fields: noteFields(c), tags: cardTags(c, app),
        options: { allowDuplicate: false, duplicateScope: 'deck', duplicateScopeOptions: { deckName: deck, checkChildren: false } },
      };
    });
    // Which ones can be added (duplicates are skipped before spending a voice request on them).
    let can = null;
    try {
      const r = await ankiRequest(url, 'canAddNotesWithErrorDetail', { notes }, opts);
      if (Array.isArray(r)) can = r.map((x) => (x && typeof x === 'object' ? x : { canAdd: !!x }));
    } catch (e) {
      if (e?.code !== 'anki') throw e;
      try { const r = await ankiRequest(url, 'canAddNotes', { notes }, opts); if (Array.isArray(r)) can = r.map((x) => ({ canAdd: !!x })); } catch (e2) { if (e2?.code !== 'anki') throw e2; }
    }
    const idx = chunk.map((_, k) => k).filter((k) => !can || can[k]?.canAdd !== false);
    for (const k of chunk.keys()) {
      if (can && can[k]?.canAdd === false) {
        if (/duplicate/i.test(can[k].error || 'duplicate')) out.skipped++; else { out.failed++; out.errors.push(can[k].error); }
      }
    }
    if (tts) {
      for (const k of idx) {
        if (!tts) break;
        const text = audioTextFor(chunk[k]);
        if (!text) continue;
        try {
          const { samples, sampleRate } = await tts.synthesize({ ai, apiKey: app.settings.apiKey, text, voice: app.settings.ttsVoice || 'Kore', style: 'clear and natural, like a Japanese teacher', rate: 1 });
          const listen = chunk[k].kind === 'listen'; // listening card: the sound plays on the front
          if (listen) notes[k].fields = { ...notes[k].fields, ...listenFields(chunk[k], true) };
          notes[k].audio = [{ data: wavBase64(samples, sampleRate, ai.bytesToBase64), filename: `hanashi-nikki-${chunk[k].id}.wav`, fields: [listen ? 'Front' : 'Audio'] }];
          out.audio++;
        } catch (e) {
          if (e?.code === 'rate_limit' || e?.code === 'auth') { out.audioStopped = e.code; tts = null; }
        }
      }
    }
    const toAdd = idx.map((k) => notes[k]);
    let ids = [];
    if (toAdd.length) {
      try {
        ids = await ankiRequest(url, 'addNotes', { notes: toAdd }, opts);
      } catch (e) {
        if (e?.code !== 'anki') throw e;
        // Newer AnkiConnect aborts the whole batch on any error: add one by one to find the bad ones.
        ids = [];
        for (const n of toAdd) {
          try { ids.push(await ankiRequest(url, 'addNote', { note: n }, opts)); } catch (e2) {
            if (e2?.code !== 'anki') throw e2;
            ids.push(/duplicate/i.test(e2.message) ? 'dup' : null);
            if (!/duplicate/i.test(e2.message)) out.errors.push(e2.message);
          }
        }
      }
    }
    const patches = [];
    idx.forEach((k, j) => {
      const id = Array.isArray(ids) ? ids[j] : null;
      if (typeof id === 'number' && id > 0) { out.added++; patches.push({ id: chunk[k].id, ankiNoteId: id }); }
      else if (id === 'dup') out.skipped++;
      else out.failed++;
    });
    await patchCards(app, patches);
    try { onProgress?.({ done: Math.min(cards.length, i + CHUNK), total: cards.length, ...out }); } catch { /* UI */ }
  }
  if (out.added || out.updated) await app.setSetting('ankiLastSyncAt', Date.now());
  return out;
}

/** Cards already in Anki whose content changed in the app since they were sent. */
export function dirtyCards(cards, lang = null) {
  return (cards || []).filter((c) => c.ankiNoteId && c.ankiDirty && (!lang || !c.lang || c.lang === lang));
}
