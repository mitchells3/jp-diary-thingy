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
let gemCurrent = null;        // { source, resolve, abort }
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

function stopGemini() {
  if (!gemCurrent) return;
  const g = gemCurrent; gemCurrent = null;
  try { g.abort?.abort(); } catch { /* */ }
  try { g.source?.stop(); } catch { /* */ }
  g.resolve?.(false);
}

async function speakGemini(text, { rate = 0.95, style = '', onStart } = {}) {
  const ctx = getCtx();
  try { ctx?.resume?.(); } catch { /* */ } // inside the tap when called from one (iOS)
  const voice = cfg.getVoice?.() || 'Kore';
  const key = `${voice}|${style}|${Number(rate).toFixed(2)}|${text}`;
  const me = { source: null, resolve: null, abort: new AbortController() };
  gemCurrent = me;
  let buffer = audioCache.get(key)?.buffer;
  if (!buffer) {
    gem = gem || await import('./gemini-tts.js');
    if (gem.allTTSCoolingDown()) { if (gemCurrent === me) gemCurrent = null; return 'fallback'; }
    let out;
    try {
      const ai = await cfg.loadAI();
      out = await gem.synthesize({ ai, apiKey: cfg.getApiKey(), text, voice, style, rate, signal: me.abort.signal });
    } catch (err) {
      if (gemCurrent !== me) return false;          // stopped while waiting
      gemCurrent = null;
      if (err?.code === 'aborted') return false;
      try { cfg.onFallback?.(err); } catch { /* */ }
      return 'fallback';
    }
    if (gemCurrent !== me) return false;
    buffer = ctx.createBuffer(1, out.samples.length, out.sampleRate);
    buffer.getChannelData(0).set(out.samples);
    audioCache.set(key, { buffer });
    if (audioCache.size > CACHE_MAX) audioCache.delete(audioCache.keys().next().value);
  } else {
    audioCache.delete(key); audioCache.set(key, { buffer }); // refresh LRU position
  }
  if (gemCurrent !== me) return false;
  return new Promise((resolve) => {
    me.resolve = resolve;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      me.source = src;
      src.onended = () => { if (gemCurrent === me) { gemCurrent = null; resolve(true); } };
      src.start();
      try { onStart?.(); } catch { /* */ }
    } catch {
      if (gemCurrent === me) gemCurrent = null;
      resolve('fallback');
    }
  });
}

function isJa(v) { return /^ja([-_]|$)/i.test(v?.lang || ''); }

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
  if (list.length) cachedVoice = pickJapaneseVoice(list);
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

function deviceSpeak(text, { rate = 0.95, onStart } = {}) {
  if (!deviceAvailable()) return Promise.resolve(false);
  const chunks = chunkText(text);
  if (!chunks.length) return Promise.resolve(false);
  stopSpeaking();
  return new Promise((resolve) => {
    const me = { resolve, timer: 0 };
    current = me;
    const r = Math.max(0.5, Math.min(1.5, Number(rate) || 0.95));
    let i = 0, started = false;
    const finish = (ok) => { if (current !== me) return; current = null; clearTimeout(me.timer); resolve(ok); };
    const next = () => {
      if (current !== me) return;
      if (i >= chunks.length) { finish(true); return; }
      const t = chunks[i++];
      let u;
      try {
        u = new window.SpeechSynthesisUtterance(t);
        u.lang = 'ja-JP';
        if (cachedVoice) u.voice = cachedVoice;
        u.rate = r;
        u.onstart = () => { if (!started) { started = true; try { onStart?.(); } catch { /* */ } } };
        u.onend = () => next();
        u.onerror = (e) => { if (e?.error === 'interrupted' || e?.error === 'canceled') finish(false); else next(); };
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
