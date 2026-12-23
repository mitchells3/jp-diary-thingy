// sfx.js — small UI sound effects, synthesised with the Web Audio API (no audio files, works offline).
//
//   import('./sfx.js').then((m) => m.play('correct', { app }));
//
// Sounds: tap · step · correct · wrong · close · complete · streak · flip · stamp · recStart · recStop.
// One "paper diary" palette: soft sine/triangle tones in C major / C pentatonic (E5/B5 chime), filtered noise for
// paper (step = a light page, flip = a page turn), a glassy wind-chime (風鈴) for 'complete', and a soft hanko
// thud + paper press for 'stamp' (js/decor.js). Everything is short (≤ 600 ms; 'complete' ≤ 1.2 s) and quiet.
//
// Rules:
//  * Settings are read at play time: app.settings.sfx (default true) and app.settings.sfxVolume (0–1, default 0.5).
//    Pass { app } once (any call) and the module remembers it.
//  * NEVER while recording: nothing plays while app.isRecording is true or while a recorder has called
//    setRecording(true, key) / suspendWhile(promise). recStart is ≤ 70 ms and is started in the same tap just before
//    startRecording(), which must stay synchronous in the tap on iOS; the mic takes longer than that to open.
//  * No sound while the page is hidden. No throw ever (no AudioContext → silently does nothing).
//  * The AudioContext is created lazily and resumed on the first user gesture (iOS needs a gesture).

const DEFAULTS = { enabled: true, volume: 0.5 };
const MASTER = 0.3;            // gain at volume 1 (keeps even "full" volume gentle)
const REC_STALE_MS = 15 * 60 * 1000;

// ---------- sound definitions (data, so tests can check lengths) ----------
// voice: { type: 'sine'|'triangle'|'noise', f: Hz | [from, to], t: start s, d: length s, g: peak gain, a: attack s,
//          lp?: low-pass Hz, bp?: [from, to] band-pass sweep Hz (noise), q?: filter Q }
const chime = (f, t, d, g) => [
  { type: 'sine', f, t, d, g, a: 0.006 },
  { type: 'sine', f: f * 2, t, d: d * 0.6, g: g * 0.12, a: 0.004 },   // a touch of shimmer
  { type: 'triangle', f: f / 2, t, d: d * 0.7, g: g * 0.1, a: 0.01 }, // and warmth
];
// 風鈴 wind-chime strike: a pure tone plus quiet inharmonic partials (×2.76, ×5.4) like a small glass bell.
const bell = (f, t, d, g) => [
  { type: 'sine', f, t, d, g, a: 0.004 },
  { type: 'sine', f: f * 2.76, t, d: d * 0.45, g: g * 0.16, a: 0.003 },
  { type: 'sine', f: f * 5.4, t, d: d * 0.2, g: g * 0.05, a: 0.002 },
];
export const SOUNDS = {
  tap: { voices: [{ type: 'sine', f: [1500, 1150], t: 0, d: 0.035, g: 0.1, a: 0.002 }] },
  step: { voices: [ // a light page: short paper swish + the faintest tick so it still reads on phone speakers
    { type: 'noise', t: 0, d: 0.13, g: 0.2, a: 0.03, bp: [1300, 3800], q: 0.8 },
    { type: 'triangle', f: [1900, 1650], t: 0.01, d: 0.04, g: 0.05, a: 0.002 },
  ] },
  correct: { voices: [...chime(659.25, 0, 0.32, 0.42), ...chime(987.77, 0.09, 0.42, 0.4)] },               // E5 → B5
  wrong: { voices: [
    { type: 'sine', f: [200, 128], t: 0, d: 0.22, g: 0.5, a: 0.008, lp: 700 },
    { type: 'triangle', f: [100, 80], t: 0, d: 0.2, g: 0.2, a: 0.01, lp: 400 },
  ] },
  close: { voices: [{ type: 'triangle', f: 440, t: 0, d: 0.16, g: 0.3, a: 0.006 }, { type: 'triangle', f: 493.88, t: 0.11, d: 0.22, g: 0.26, a: 0.006 }] }, // A4 → B4, soft
  complete: { voices: [ // 風鈴: a breath of air, then five glassy strikes up the C pentatonic (G5 C6 D6 E6 G6)
    { type: 'noise', t: 0, d: 0.5, g: 0.03, a: 0.15, bp: [2800, 5200], q: 1.2 },
    ...bell(783.99, 0.02, 0.6, 0.26), ...bell(1046.5, 0.13, 0.62, 0.24), ...bell(1174.66, 0.24, 0.6, 0.2),
    ...bell(1318.51, 0.36, 0.7, 0.2), ...bell(1567.98, 0.47, 0.7, 0.18),
  ] },
  streak: { voices: [
    { type: 'sine', f: 1567.98, t: 0, d: 0.28, g: 0.18, a: 0.003 }, { type: 'sine', f: 2093, t: 0.05, d: 0.28, g: 0.17, a: 0.003 },
    { type: 'sine', f: 2637.02, t: 0.1, d: 0.3, g: 0.16, a: 0.003 }, { type: 'sine', f: 3135.96, t: 0.15, d: 0.38, g: 0.15, a: 0.003 },
    { type: 'noise', t: 0.05, d: 0.4, g: 0.05, a: 0.05, bp: [5000, 8000], q: 2 },
  ] },
  flip: { voices: [{ type: 'noise', t: 0, d: 0.24, g: 0.3, a: 0.08, bp: [600, 3400], q: 0.7 }] }, // a page turn
  stamp: { voices: [ // hanko: soft low thud + paper press, then the lift
    { type: 'sine', f: [150, 62], t: 0, d: 0.17, g: 0.55, a: 0.003, lp: 520 },
    { type: 'triangle', f: [92, 56], t: 0, d: 0.14, g: 0.26, a: 0.004, lp: 320 },
    { type: 'noise', t: 0, d: 0.08, g: 0.2, a: 0.002, bp: [2400, 900], q: 0.8 },
    { type: 'noise', t: 0.07, d: 0.13, g: 0.05, a: 0.03, bp: [1400, 3000], q: 0.7 },
  ] },
  recStart: { voices: [{ type: 'sine', f: 660, t: 0, d: 0.032, g: 0.3, a: 0.003 }, { type: 'sine', f: 990, t: 0.03, d: 0.038, g: 0.3, a: 0.003 }] },
  recStop: { voices: [{ type: 'sine', f: 990, t: 0, d: 0.06, g: 0.28, a: 0.003 }, { type: 'sine', f: 660, t: 0.06, d: 0.09, g: 0.28, a: 0.003 }] },
};
for (const s of Object.values(SOUNDS)) s.dur = Math.max(...s.voices.map((v) => v.t + v.d));
export const SOUND_NAMES = Object.keys(SOUNDS);
/** Length of a sound in seconds (0 for unknown names). */
export function durationOf(name) { return SOUNDS[name]?.dur || 0; }

// ---------- state ----------
let bound = null;          // the app (for settings + isRecording)
let ctx = null;
let ctxFailed = false;
let noiseBuf = null;
const recKeys = new Map(); // key -> since (ms)
const lastPlayed = new Map();

const clamp01 = (x) => Math.max(0, Math.min(1, Number(x)));
const hasWindow = () => typeof window !== 'undefined';

/** Remember the app (settings + isRecording are read from it at play time). */
export function bindApp(app) { if (app && typeof app === 'object') bound = app; }
export function isEnabled() { return (bound?.settings?.sfx ?? DEFAULTS.enabled) !== false; }
export function getVolume() {
  const v = Number(bound?.settings?.sfxVolume ?? DEFAULTS.volume);
  return Number.isFinite(v) ? clamp01(v) : DEFAULTS.volume;
}
export async function setEnabled(app, on) { bindApp(app); await app?.setSetting?.('sfx', !!on); }
export async function setVolume(app, v) { bindApp(app); await app?.setSetting?.('sfxVolume', Math.round(clamp01(v) * 100) / 100); }

// ---------- recording guard ----------
/** A recorder calls setRecording(true, key) when its mic starts opening and setRecording(false, key) when it is closed. */
export function setRecording(on, key = 'default') {
  if (on) recKeys.set(key, Date.now()); else recKeys.delete(key);
}
/** Silence every sound until `promise` settles. -> the same promise */
export function suspendWhile(promise, key = `p${Math.random().toString(36).slice(2)}`) {
  setRecording(true, key);
  const done = () => setRecording(false, key);
  Promise.resolve(promise).then(done, done);
  return promise;
}
export function isRecordingNow() {
  if (bound?.isRecording) return true;
  const now = Date.now();
  for (const [k, since] of recKeys) { if (now - since > REC_STALE_MS) recKeys.delete(k); else return true; } // a forgotten flag can't mute forever
  return false;
}

// ---------- audio context ----------
function getCtx() {
  if (ctx || ctxFailed) return ctx;
  const C = (typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext))
    || (hasWindow() && (window.AudioContext || window.webkitAudioContext));
  if (!C) { ctxFailed = true; return null; }
  try { ctx = new C({ latencyHint: 'interactive' }); } catch { try { ctx = new C(); } catch { ctx = null; ctxFailed = true; } }
  return ctx;
}
function wake() {
  const c = getCtx();
  if (c && c.state === 'suspended' && typeof c.resume === 'function') { try { c.resume().catch?.(() => {}); } catch { /* */ } }
  return c;
}
/** Create/resume the AudioContext — call inside a tap (also done automatically on the first gesture). */
export function unlock() { if (isEnabled()) wake(); }

function hidden() { return typeof document !== 'undefined' && document.visibilityState === 'hidden'; }

if (hasWindow() && typeof window.addEventListener === 'function') {
  const onGesture = () => { if (isEnabled() && !(ctx && ctx.state === 'running')) wake(); };
  for (const t of ['pointerdown', 'touchend', 'keydown']) {
    try { window.addEventListener(t, onGesture, { capture: true, passive: true }); } catch { /* */ }
  }
  if (typeof document !== 'undefined') {
    try { document.addEventListener('visibilitychange', () => { if (hidden() && ctx?.state === 'running') { try { ctx.suspend?.().catch?.(() => {}); } catch { /* */ } } }); } catch { /* */ }
  }
}

function noise(c) {
  if (noiseBuf) return noiseBuf;
  const n = Math.floor((c.sampleRate || 44100) * 0.5);
  noiseBuf = c.createBuffer(1, n, c.sampleRate || 44100);
  const d = noiseBuf.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < n; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; d[i] = (seed / 0x3fffffff) - 1; }
  return noiseBuf;
}

function voice(c, bus, v, t0) {
  const start = t0 + v.t, end = start + v.d;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(v.g, start + Math.min(v.a || 0.005, v.d / 2));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  let src, out = g;
  if (v.type === 'noise') {
    src = c.createBufferSource();
    src.buffer = noise(c);
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = v.q || 1;
    f.frequency.setValueAtTime(v.bp[0], start);
    f.frequency.exponentialRampToValueAtTime(v.bp[1], end);
    src.connect(f); f.connect(g);
  } else {
    src = c.createOscillator();
    src.type = v.type || 'sine';
    const [f0, f1] = Array.isArray(v.f) ? v.f : [v.f, v.f];
    src.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) src.frequency.exponentialRampToValueAtTime(f1, end);
    if (v.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = v.lp; f.Q.value = 0.5;
      src.connect(f); f.connect(g);
    } else src.connect(g);
  }
  out.connect(bus);
  src.start(start);
  src.stop(end + 0.02);
}

/**
 * Play a sound. -> Promise<boolean> that resolves when it has finished (true) or at once if nothing played (false).
 * opts: { app, volume (0–1, overrides the setting — e.g. the Settings slider preview), force (play even when sounds
 * are switched off — only for "Test sound") }. Never plays while recording or while the page is hidden.
 */
export function play(name, opts = {}) {
  try {
    if (opts.app) bindApp(opts.app);
    const spec = SOUNDS[name];
    if (!spec) return Promise.resolve(false);
    if (!opts.force && !isEnabled()) return Promise.resolve(false);
    if (isRecordingNow() || hidden()) return Promise.resolve(false);
    const vol = opts.volume != null ? clamp01(opts.volume) : getVolume();
    if (!(vol > 0)) return Promise.resolve(false);
    const now = Date.now();
    if (now - (lastPlayed.get(name) || 0) < 40) return Promise.resolve(false); // a double event, not two sounds
    const c = wake();
    if (!c) return Promise.resolve(false);
    lastPlayed.set(name, now);
    const t0 = (c.currentTime || 0) + 0.005;
    const bus = c.createGain();
    bus.gain.value = vol * MASTER;
    bus.connect(c.destination);
    for (const v of spec.voices) voice(c, bus, v, t0);
    setTimeout(() => { try { bus.disconnect(); } catch { /* */ } }, (spec.dur + 0.3) * 1000);
    return new Promise((resolve) => setTimeout(() => resolve(true), spec.dur * 1000 + 15));
  } catch (e) {
    return Promise.resolve(false);
  }
}

/** Streak lengths worth a little sparkle. */
export function isMilestone(n) {
  n = Number(n) || 0;
  return [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 365].includes(n) || (n > 365 && n % 100 === 0);
}

/** Tests only. */
export function _resetForTests() { bound = null; ctx = null; ctxFailed = false; noiseBuf = null; recKeys.clear(); lastPlayed.clear(); }
export function _context() { return ctx; }
