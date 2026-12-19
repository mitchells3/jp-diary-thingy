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

export function isTTSAvailable() {
  return typeof window !== 'undefined' && !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function';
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
  if (!isTTSAvailable()) return Promise.resolve(null);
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
if (isTTSAvailable()) {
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
  if (!isTTSAvailable() || unlocked) return;
  try {
    const u = new window.SpeechSynthesisUtterance(' ');
    u.volume = 0;
    u.lang = 'ja-JP';
    synth().speak(u);
    unlocked = true;
  } catch { /* ignore */ }
  loadVoices();
}

export function isSpeaking() { return !!current; }

export function stopSpeaking() {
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
export function speak(text, { rate = 0.95, onStart } = {}) {
  if (!isTTSAvailable()) return Promise.resolve(false);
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
