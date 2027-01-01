// tts.js — free on-device Japanese text-to-speech (Web Speech API speechSynthesis). Never throws.
//
// iOS: speech only works after speechSynthesis.speak() has been called inside a user gesture once,
// so call unlockTTS() synchronously in the tap handler that starts a practice session.
// Voices load asynchronously in Chrome (voiceschanged); speak() waits briefly for them.

const PREFERRED = [/kyoko/i, /o-?ren/i, /otoya/i, /hattori/i, /google\s*日本語/i, /nanami/i, /keita/i, /ayumi/i, /haruka/i, /ichiro/i, /sayaka/i];

let cachedVoice; // undefined = not looked up yet, null = no Japanese voice
let voicesPromise = null;
let unlocked = false;
let current = null; // { resolve, timer }

const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : undefined);

function deviceAvailable() {
  return typeof window !== 'undefined' && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function';
}

// ---------- Gemini natural voice (optional; falls back to the device voice) ----------
// The app calls configureTTS() at boot. Gemini audio is cached in memory so replays don't use quota.
const cfg = { getApiKey: () => '', getEngine: () => 'device', getVoice: () => 'Kore', loadAI: null, onFallback: null };
export function configureTTS(c) { Object.assign(cfg, c || {}); }

let gem = null;               // lazily imported ./gemini-tts.js
let audioCtx = null;
let gemCurrent = null;        // the Gemini line being played (see stopSources)
const audioCache = new Map(); // key -> { buffer }
const CACHE_MAX = 80;

function getCtx() {
  if (audioCtx) return audioCtx;
  const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (C) { try { audioCtx = new C(); } catch { audioCtx = null; } }
  return audioCtx;
}
function geminiEnabled() {
  return cfg.getEngine?.() === 'gemini' && !!cfg.getApiKey?.() && !!cfg.loadAI && !!(typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext));
}
/** Which engine will speak next: 'gemini' | 'device' | null. */
export function activeEngine() { return geminiEnabled() ? 'gemini' : deviceAvailable() ? 'device' : null; }

export function isTTSAvailable() { return deviceAvailable() || geminiEnabled(); }

// ---------- saved voice clips (Cache Storage; survives reloads, not included in backups) ----------
const DISK_CACHE = 'hanashi-tts-v1';
const DISK_INDEX = 'hanashi-tts-index';   // localStorage: { hash: lastUsedMs }
const DISK_MAX_BYTES = 25 * 1024 * 1024; // total budget for saved clips (~9 min of speech at 16-bit/24 kHz)
const DISK_MAX_CLIPS = 400;

async function hashKey(key) {
  try {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    return [...new Uint8Array(d)].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return `f${(h >>> 0).toString(16)}${key.length}`;
  }
}
// Index: { hash: { t: lastUsedMs, b: bytes } } (older builds stored just a number; treated as 96 KB/s float clips).
function readIndex() {
  try {
    const ix = JSON.parse(localStorage.getItem(DISK_INDEX) || '{}') || {};
    for (const k of Object.keys(ix)) if (typeof ix[k] === 'number') ix[k] = { t: ix[k], b: 400 * 1024 };
    return ix;
  } catch { return {}; }
}
function writeIndex(ix) { try { localStorage.setItem(DISK_INDEX, JSON.stringify(ix)); } catch { /* */ } }
const diskUrl = (h) => new URL(`./__tts__/${h}.pcm`, location.href).href;

/** Least-recently-played clips to delete so the store fits the size and count budget (pure; exported for tests). */
export function clipsToEvict(ix, maxBytes = DISK_MAX_BYTES, maxClips = DISK_MAX_CLIPS) {
  const keys = Object.keys(ix).sort((x, y) => (ix[x].t || 0) - (ix[y].t || 0)); // oldest first
  let total = keys.reduce((n, k) => n + (ix[k].b || 0), 0), count = keys.length;
  const out = [];
  for (const k of keys) {
    if (total <= maxBytes && count <= maxClips) break;
    out.push(k); total -= ix[k].b || 0; count--;
  }
  return out;
}

async function diskGet(key) {
  if (typeof caches === 'undefined') return null;
  try {
    const h = await hashKey(key);
    const c = await caches.open(DISK_CACHE);
    const r = await c.match(diskUrl(h));
    if (!r) return null;
    const rate = Number(r.headers.get('x-rate')) || 24000;
    const buf = await r.arrayBuffer();
    let samples;
    if (r.headers.get('x-fmt') === 'i16') {
      const i16 = new Int16Array(buf); samples = new Float32Array(i16.length);
      for (let i = 0; i < i16.length; i++) samples[i] = i16[i] / 32768;
    } else samples = new Float32Array(buf); // clips saved by the first version
    const ix = readIndex(); ix[h] = { t: Date.now(), b: buf.byteLength }; writeIndex(ix);
    return { samples, sampleRate: rate };
  } catch { return null; }
}
async function diskPut(key, samples, sampleRate) {
  if (typeof caches === 'undefined' || !samples?.length) return;
  try {
    const h = await hashKey(key);
    const c = await caches.open(DISK_CACHE);
    // 16-bit PCM: half the size of float samples, no audible difference for speech.
    const i16 = new Int16Array(samples.length);
    for (let i = 0; i < samples.length; i++) { const v = Math.max(-1, Math.min(1, samples[i])); i16[i] = v < 0 ? v * 32768 : v * 32767; }
    await c.put(diskUrl(h), new Response(i16.buffer, { headers: { 'content-type': 'application/octet-stream', 'x-rate': String(sampleRate), 'x-fmt': 'i16' } }));
    const ix = readIndex(); ix[h] = { t: Date.now(), b: i16.byteLength };
    for (const k of clipsToEvict(ix)) { delete ix[k]; c.delete(diskUrl(k)).catch(() => {}); }
    writeIndex(ix);
  } catch { /* storage full / unavailable: just don't save */ }
}

/** Size of the saved voice clips: { clips, bytes } (for Settings). */
export function savedClipStats() {
  const ix = readIndex();
  const keys = Object.keys(ix);
  return { clips: keys.length, bytes: keys.reduce((n, k) => n + (ix[k].b || 0), 0) };
}
/** Delete all saved voice clips. */
export async function clearSavedClips() {
  try { await caches.delete(DISK_CACHE); } catch { /* */ }
  try { localStorage.removeItem(DISK_INDEX); } catch { /* */ }
}

function toBuffer(ctx, samples, sampleRate) {
  const buf = ctx.createBuffer(1, samples.length, sampleRate);
  buf.getChannelData(0).set(samples);
  return buf;
}
function remember(key, buffer) {
  audioCache.delete(key); audioCache.set(key, { buffer });
  if (audioCache.size > CACHE_MAX) audioCache.delete(audioCache.keys().next().value);
}
const voiceKey = (text, { rate = 0.95, style = '' } = {}) => `${cfg.getVoice?.() || 'Kore'}|${style}|${Number(rate).toFixed(2)}|${String(text).trim()}`;

/** Cached audio for this line (memory, then saved clips), or null. */
async function cachedBuffer(ctx, key) {
  const m = audioCache.get(key)?.buffer;
  if (m) { remember(key, m); return m; }
  const d = await diskGet(key);
  if (!d) return null;
  const b = toBuffer(ctx, d.samples, d.sampleRate);
  remember(key, b);
  return b;
}

// Requests in flight (prefetch or speak) per line, so the same line is never generated twice at once.
const inflight = new Map(); // key -> Promise<{ samples, sampleRate } | null>

function generate(key, text, { rate, style, signal } = {}) {
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    gem = gem || await import('./gemini-tts.js');
    if (gem.allTTSCoolingDown()) return null;
    const ai = await cfg.loadAI();
    const out = await gem.synthesize({ ai, apiKey: cfg.getApiKey(), text, voice: cfg.getVoice?.() || 'Kore', style, rate, signal });
    diskPut(key, out.samples, out.sampleRate);
    return out;
  })();
  inflight.set(key, p);
  p.finally(() => { if (inflight.get(key) === p) inflight.delete(key); }).catch(() => {});
  return p;
}

/**
 * Generate and save a line's audio in the background (no playback) so it plays instantly later,
 * e.g. a session's opening line while the learner reads the prep card. Silently does nothing on failure.
 */
export function prefetchSpeech(text, opts = {}) {
  if (!geminiEnabled() || !String(text || '').trim()) return;
  const key = voiceKey(text, opts);
  if (audioCache.has(key) || inflight.has(key)) return;
  (async () => {
    const ctx = getCtx(); if (!ctx) return;
    if (await cachedBuffer(ctx, key)) return;
    const out = await generate(key, String(text).trim(), opts).catch(() => null);
    if (out && !audioCache.has(key)) remember(key, toBuffer(ctx, out.samples, out.sampleRate));
  })();
}

/** Is this line's audio already saved on disk? (no decoding, no AudioContext — safe outside a tap) */
async function diskHas(key) {
  if (typeof caches === 'undefined') return false;
  try { const c = await caches.open(DISK_CACHE); return !!(await c.match(diskUrl(await hashKey(key)))); } catch { return false; }
}
/**
 * Awaitable prefetch for the daily idle prefetch (js/daily.js runPrefetch): saves the line to the clip cache
 * (25 MB cap, LRU) without playing it and without creating an AudioContext.
 * -> 'cached' | 'generated' | 'rate_limit' | 'error' | 'skipped'
 */
export async function prefetchSpeechQueued(text, opts = {}) {
  const t = String(text || '').trim();
  if (!t || !geminiEnabled()) return 'skipped';
  const key = voiceKey(t, opts);
  if (audioCache.has(key)) return 'cached';
  if (inflight.has(key)) { await inflight.get(key).catch(() => null); return 'cached'; }
  if (await diskHas(key)) return 'cached';
  try {
    const out = await generate(key, t, opts);
    return out ? 'generated' : 'rate_limit'; // null = every voice model is cooling down (quota)
  } catch (e) {
    return e?.code === 'rate_limit' || e?.status === 429 ? 'rate_limit' : 'error';
  }
}
/** v8 "Get ready for offline": is this line's Gemini-voice audio saved on this device? (memory or disk; no generation) */
export async function isSpeechSaved(text, opts = {}) {
  const t = String(text || '').trim();
  if (!t) return false;
  const key = voiceKey(t, opts);
  return audioCache.has(key) || diskHas(key);
}
/** True when every Gemini voice model is cooling down (quota) — prefetch should not even start. */
export async function ttsCoolingDown() {
  try { gem = gem || await import('./gemini-tts.js'); return !!gem.allTTSCoolingDown(); } catch { return false; }
}

function stopGemini() {
  if (!gemCurrent) return;
  const g = gemCurrent; gemCurrent = null;
  clearTimeout(g.timer);
  try { g.abort?.abort(); } catch { /* */ }
  stopSources(g);
  g.resolve?.(false);
}

// A Gemini line is a list of audio chunks (one when it is saved, several while streaming). Knowing where each chunk
// sits on the line lets us pause, resume and go back: stop the sounds, then start again from a position.
//   me: { chunks: [{ buf, at }], total, all: every chunk is in, segs: [{ src, from, to, pos }], nextAt, paused, pos }
function stopSources(me) {
  for (const s of me.segs) { try { s.src.stop(); } catch { /* */ } }
  me.segs = [];
}
function playChunk(ctx, me, c, skip = 0) {
  const now = ctx.currentTime;
  if (me.nextAt < now + 0.03) me.nextAt = now + 0.06; // small cushion so chunks don't click
  const src = ctx.createBufferSource();
  src.buffer = c.buf;
  src.connect(ctx.destination);
  src.start(me.nextAt, skip);
  const seg = { src, from: me.nextAt, to: me.nextAt + c.buf.duration - skip, pos: c.at + skip };
  me.segs.push(seg);
  me.nextAt = seg.to;
}
function addChunk(ctx, me, buf) {
  const c = { buf, at: me.total };
  me.chunks.push(c); me.total += buf.duration;
  if (!me.paused) playChunk(ctx, me, c);
}
/** Seconds into the line. */
function linePos(ctx, me) {
  if (me.paused) return me.pos;
  const now = ctx.currentTime;
  const seg = me.segs.filter((s) => s.from <= now).pop();
  return seg ? Math.min(seg.pos + now - seg.from, seg.pos + seg.to - seg.from) : me.segs[0]?.pos || 0;
}
function playFrom(ctx, me, pos) {
  stopSources(me);
  me.paused = false; me.nextAt = 0;
  for (const c of me.chunks) if (c.at + c.buf.duration > pos) playChunk(ctx, me, c, Math.max(0, pos - c.at));
  if (me.all) armEnd(ctx, me);
}
/** Finish the line when its last chunk has played (checks the audio clock: it stands still while the phone interrupts us). */
function armEnd(ctx, me) {
  clearTimeout(me.timer);
  if (me.paused || gemCurrent !== me) return;
  const left = me.nextAt - ctx.currentTime;
  if (left <= 0) { gemCurrent = null; me.resolve?.(true); return; }
  me.timer = setTimeout(() => armEnd(ctx, me), Math.max(30, left * 1000 + 20));
}
function untilEnd(ctx, me) {
  me.all = true;
  return new Promise((resolve) => { me.resolve = resolve; armEnd(ctx, me); });
}

function playBuffer(ctx, me, buffer, onStart) {
  try { addChunk(ctx, me, buffer); } catch {
    if (gemCurrent === me) gemCurrent = null;
    return Promise.resolve('fallback');
  }
  const end = untilEnd(ctx, me);
  try { onStart?.(); } catch { /* */ }
  return end;
}

/** Stream: play chunks back-to-back as they arrive. Resolves true / false, or 'retry' if it failed before any audio. */
async function playStream(ctx, me, key, text, { rate, style, onStart }) {
  gem = gem || await import('./gemini-tts.js');
  const ai = await cfg.loadAI();
  const parts = []; let total = 0, rateHz = 24000, started = false;
  const onChunk = (samples, sr) => {
    if (gemCurrent !== me) return;
    rateHz = sr; parts.push(samples); total += samples.length;
    addChunk(ctx, me, toBuffer(ctx, samples, sr));
    if (!started) { started = true; try { onStart?.(); } catch { /* */ } }
  };
  try {
    await gem.synthesizeStream({ ai, apiKey: cfg.getApiKey(), text, voice: cfg.getVoice?.() || 'Kore', style, rate, signal: me.abort.signal, onChunk });
  } catch (err) {
    if (gemCurrent !== me || err?.code === 'aborted') return false;
    if (!err?.partial) return 'retry';      // nothing played yet: use the normal (non-streaming) request
    // Cut off mid-line: let what arrived finish playing, don't save a partial clip.
  }
  if (gemCurrent !== me) return false;
  if (total && parts.length) {
    const all = new Float32Array(total); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    remember(key, toBuffer(ctx, all, rateHz));
    diskPut(key, all, rateHz);
  }
  if (!me.chunks.length) return 'retry';
  return untilEnd(ctx, me);
}

async function speakGemini(text, { rate = 0.95, style = '', onStart } = {}) {
  const ctx = getCtx();
  if (!ctx) return 'fallback';
  try { ctx.resume?.(); } catch { /* */ } // inside the tap when called from one (iOS)
  const key = voiceKey(text, { rate, style });
  const me = { chunks: [], total: 0, all: false, segs: [], nextAt: 0, paused: false, pos: 0, timer: 0, resolve: null, abort: new AbortController() };
  gemCurrent = me;

  // 1) Saved or prefetched audio: instant.
  let buffer = await cachedBuffer(ctx, key);
  if (gemCurrent !== me) return false;
  if (buffer) return playBuffer(ctx, me, buffer, onStart);

  // 2) A prefetch for this exact line is already running: wait for it instead of asking again.
  gem = gem || await import('./gemini-tts.js');
  if (!inflight.has(key) && gem.streamingPreferred()) {
    // 3) Stream: starts playing as soon as the first chunk arrives.
    const r = await playStream(ctx, me, key, text, { rate, style, onStart });
    if (r !== 'retry') return r;
    if (gemCurrent !== me) return false;
  }

  // 4) Normal request (also the path for the older 3.1 / 2.5 voice models).
  let out;
  try {
    out = await generate(key, text, { rate, style, signal: me.abort.signal });
  } catch (err) {
    if (gemCurrent !== me) return false;
    gemCurrent = null;
    if (err?.code === 'aborted') return false;
    try { cfg.onFallback?.(err); } catch { /* */ }
    return 'fallback';
  }
  if (gemCurrent !== me) return false;
  if (!out) { gemCurrent = null; try { cfg.onFallback?.({ code: 'rate_limit' }); } catch { /* */ } return 'fallback'; }
  buffer = toBuffer(ctx, out.samples, out.sampleRate);
  remember(key, buffer);
  return playBuffer(ctx, me, buffer, onStart);
}

/** Speaking style matched to a practice scenario's character. */
export function styleForScenario(sc = {}) {
  if (sc.kind === 'drill') return 'clear and friendly, like a patient Japanese teacher';
  return sc.register === 'casual' ? 'casual and warm, like a friend chatting' : 'polite and warm, like friendly staff';
}

function isJa(v) { return /^ja([-_]|$)/i.test(v?.lang || ''); }

// v8 Korean: Hangul text (with no kana) is spoken with a Korean voice; everything else as before (Japanese).
let cachedKoVoice = null;
export function isKoreanText(t) { return /[\uac00-\ud7a3\u3131-\u318e]/.test(String(t || '')) && !/[\u3040-\u30ff]/.test(String(t || '')); }
/** Best Korean voice from a list (pure; exported for tests). */
export function pickKoreanVoice(voices) {
  const ko = (voices || []).filter((v) => /^ko([-_]|$)/i.test(v?.lang || ''));
  if (!ko.length) return null;
  const score = (v) => { const n = `${v.name || ''} ${v.voiceURI || ''}`; return (/yuna|sora|google\s*한국|sunhi|injoon|heami|jimin/i.test(n) ? 50 : 0)
    + (/premium|enhanced|natural|neural/i.test(n) ? 30 : 0) + (v.localService ? 2 : 0) + (v.default ? 1 : 0); };
  return ko.slice().sort((a, b) => score(b) - score(a))[0];
}
/** Is a Korean voice installed? -> Promise<{ available, voiceName }> */
export async function koreanVoiceInfo() {
  await loadVoices();
  return { available: !!cachedKoVoice, voiceName: cachedKoVoice?.name || '' };
}
/** Korean has no 。: split long text at . ! ? (Chrome cuts utterances off after ~15s). */
function chunkKo(text, max = 120) {
  const parts = String(text || '').replace(/\s+/g, ' ').trim().match(/[^.!?。！？]+[.!?。！？]*/g) || [];
  const out = [];
  for (const p of parts) { const t = p.trim(); if (!t) continue; if (out.length && (out[out.length - 1] + ' ' + t).length <= max) out[out.length - 1] += ' ' + t; else out.push(t); }
  return out;
}

/** Best Japanese voice from a list (pure; exported for tests). */
export function pickJapaneseVoice(voices) {
  const ja = (voices || []).filter(isJa);
  if (!ja.length) return null;
  const score = (v) => {
    const name = `${v.name || ''} ${v.voiceURI || ''}`;
    let s = 0;
    const i = PREFERRED.findIndex((re) => re.test(name));
    if (i >= 0) s += 100 - i;
    if (/premium|enhanced|natural|neural/i.test(name)) s += 30;
    if (/ja[-_]JP/i.test(v.lang)) s += 5;
    if (v.localService) s += 2; // works offline
    if (v.default) s += 1;
    return s;
  };
  return ja.slice().sort((a, b) => score(b) - score(a))[0];
}

function lookupNow() {
  const s = synth();
  const list = s?.getVoices?.() || [];
  if (list.length) { cachedVoice = pickJapaneseVoice(list); cachedKoVoice = pickKoreanVoice(list); }
  return list.length > 0;
}

/** Resolves when the voice list is known (or after a short timeout). */
function loadVoices() {
  if (!deviceAvailable()) return Promise.resolve(null);
  if (cachedVoice !== undefined) return Promise.resolve(cachedVoice);
  if (voicesPromise) return voicesPromise;
  voicesPromise = new Promise((resolve) => {
    if (lookupNow()) { resolve(cachedVoice); return; }
    const s = synth();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { s.removeEventListener?.('voiceschanged', onChange); } catch { /* */ }
      if (cachedVoice === undefined && !lookupNow()) cachedVoice = null;
      resolve(cachedVoice);
    };
    const onChange = () => { if (lookupNow()) finish(); };
    try { s.addEventListener?.('voiceschanged', onChange); } catch { /* */ }
    setTimeout(finish, 1500);
  });
  return voicesPromise;
}
if (deviceAvailable()) {
  try {
    synth().addEventListener?.('voiceschanged', () => { const had = cachedVoice; lookupNow(); if (had === null && cachedVoice) voicesPromise = null; });
  } catch { /* */ }
}

/** Is a Japanese voice installed? -> Promise<{ available, voiceName }> */
export async function japaneseVoiceInfo() {
  const v = await loadVoices();
  return { available: !!v, voiceName: v?.name || '' };
}

/** Call synchronously inside a user gesture (tap) once — required by iOS Safari. */
export function unlockTTS() {
  // Wake the Web Audio context inside the tap (iOS) for the Gemini voice.
  if (geminiEnabled()) {
    const ctx = getCtx();
    try {
      ctx?.resume?.();
      const b = ctx.createBuffer(1, 1, 22050); const s0 = ctx.createBufferSource(); s0.buffer = b; s0.connect(ctx.destination); s0.start();
    } catch { /* */ }
  }
  if (!deviceAvailable() || unlocked) return;
  try {
    const u = new window.SpeechSynthesisUtterance(' ');
    u.volume = 0;
    u.lang = 'ja-JP';
    synth().speak(u);
    unlocked = true;
  } catch { /* ignore */ }
  loadVoices();
}

export function isSpeaking() { return !!current || !!gemCurrent; }

export function stopSpeaking() {
  stopGemini();
  const s = synth();
  if (current) { const c = current; current = null; clearTimeout(c.timer); c.resolve(false); }
  try { if (s && (s.speaking || s.pending)) s.cancel(); } catch { /* ignore */ }
}

/** Pause what is being said; false when nothing has started yet. Gemini voice: exact spot. Device voice: the sentence. */
export function pauseSpeaking() {
  const g = gemCurrent;
  if (g) {
    if (g.paused || !g.chunks.length) return false;
    g.pos = linePos(audioCtx, g); g.paused = true;
    clearTimeout(g.timer); stopSources(g);
    return true;
  }
  return !!current?.pause?.();
}
export function resumeSpeaking() {
  const g = gemCurrent;
  if (g) {
    if (!g.paused) return false;
    try { audioCtx.resume?.(); } catch { /* */ }
    playFrom(audioCtx, g, g.pos);
    return true;
  }
  return !!current?.resume?.();
}
/** Go back `sec` seconds (device voice: to the sentence before). Stays paused when paused. */
export function skipBack(sec = 5) {
  const g = gemCurrent;
  if (g) {
    if (!g.chunks.length) return false;
    const pos = Math.max(0, linePos(audioCtx, g) - sec);
    if (g.paused) g.pos = pos; else playFrom(audioCtx, g, pos);
    return true;
  }
  return !!current?.back?.();
}

/** Split long text at sentence ends (Chrome cuts utterances off after ~15s). */
export function chunkText(text, max = 120) {
  const parts = String(text || '').replace(/\s+/g, ' ').trim().match(/[^。！？!?]+[。！？!?」』）)]*|.+$/g) || [];
  const out = [];
  for (const p of parts) {
    const t = p.trim();
    if (!t) continue;
    if (out.length && (out[out.length - 1] + t).length <= max) out[out.length - 1] += t;
    else out.push(t);
  }
  return out;
}

/**
 * Speak Japanese text. Resolves true when finished, false if unsupported / cancelled / failed.
 * When the voice list is already known it starts synchronously (keeps the user gesture on iOS).
 */
export function speak(text, opts = {}) {
  if (!String(text || '').trim()) return Promise.resolve(false);
  if (geminiEnabled()) {
    stopSpeaking();
    return speakGemini(String(text).trim(), opts).then(
      (r) => (r === 'fallback' ? deviceSpeak(text, opts) : r),
      () => deviceSpeak(text, opts));
  }
  return deviceSpeak(text, opts);
}

function deviceSpeak(text, { rate = 0.95, onStart, sentences = false } = {}) {
  if (!deviceAvailable()) return Promise.resolve(false);
  const ko = isKoreanText(text); // v8 Korean
  const max = sentences ? 1 : 120; // one sentence at a time, so pause and back land on a sentence
  const chunks = ko ? chunkKo(text, max) : chunkText(text, max);
  if (!chunks.length) return Promise.resolve(false);
  stopSpeaking();
  return new Promise((resolve) => {
    const me = { resolve, timer: 0 };
    current = me;
    const r = Math.max(0.5, Math.min(1.5, Number(rate) || 0.95));
    let i = 0, started = false, run = 0; // run: a pause / jump makes the sentence being said stale
    const halt = () => { run++; clearTimeout(me.timer); try { synth().cancel(); } catch { /* */ } };
    me.pause = () => { if (me.paused || !started) return false; me.paused = true; halt(); i = Math.max(0, i - 1); return true; };
    me.resume = () => { if (!me.paused) return false; me.paused = false; next(); return true; };
    me.back = () => {
      if (!started) return false;
      if (me.paused) { i = Math.max(0, i - 1); return true; }
      halt(); i = Math.max(0, i - 2); next(); return true;
    };
    const finish = (ok) => { if (current !== me) return; current = null; clearTimeout(me.timer); resolve(ok); };
    const next = () => {
      if (current !== me || me.paused) return;
      const mine = ++run;
      if (i >= chunks.length) { finish(true); return; }
      const t = chunks[i++];
      let u;
      try {
        u = new window.SpeechSynthesisUtterance(t);
        u.lang = ko ? 'ko-KR' : 'ja-JP';
        if (ko ? cachedKoVoice : cachedVoice) u.voice = ko ? cachedKoVoice : cachedVoice;
        u.rate = r;
        u.onstart = () => { if (!started) { started = true; try { onStart?.(); } catch { /* */ } } };
        u.onend = () => { if (mine === run) next(); };
        u.onerror = (e) => { if (mine !== run) return; if (e?.error === 'interrupted' || e?.error === 'canceled') finish(false); else next(); };
        // Safety net: some engines never fire end (no voice installed, headless, iOS background).
        clearTimeout(me.timer);
        me.timer = setTimeout(() => { try { synth().cancel(); } catch { /* */ } finish(false); }, 4000 + (t.length * 400) / r);
        synth().speak(u);
      } catch { finish(false); }
    };
    if (cachedVoice !== undefined) next();
    else loadVoices().then(next, next);
  });
}
