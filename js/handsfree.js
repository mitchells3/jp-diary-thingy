// handsfree.js — hands-free review (eyes and hands busy: a walk, a train, washing up).
// The voice reads the card's prompt, waits a few seconds for you to answer out loud (in your head on a train), reads the
// answer, and grades "Good" by itself. Tap the big "Again" target — or the earbud play/pause button — when you missed it;
// the earbud "next" button is "Good" right away.
//
//   canHear(card, { english })     → is this card usable by ear? (Japanese front, or Japanese answer with an English cue)
//   cardScript(card)               → { prompt:{text,lang}, answer:{text,lang} } | null
//   handsFreeQueue(cards, opts)    → the round: cards that make sense by ear, in review order, ≤ round size
//   createHandsFree({...})         → controller (injected speak / wait / grade, so it runs in Node tests)
//
// PURE except createHandsFree's timers (which are injected too).
import { cardSpeech } from './daily.js';

export const GAP_MIN = 3, GAP_MAX = 8, GAP_DEFAULT = 4;
export const AFTER_ANSWER_MS = 1600; // a moment after the answer to tap "Again" before it's graded Good
const JA_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/;
const arr = (x) => (Array.isArray(x) ? x : []);

export const clampGap = (s) => Math.max(GAP_MIN, Math.min(GAP_MAX, Math.round(Number(s) || GAP_DEFAULT)));

/** The English part of a cue: drop "→ 日本語?", bracketed Japanese, lines that are Japanese. */
export function englishPart(s) {
  return String(s || '').split('\n')
    .map((l) => l.replace(/→?\s*(日本語|한국어)\s*[?？]?/g, '').replace(/[（(][^)）]*[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3][^)）]*[)）]/g, ''))
    .filter((l) => !JA_RE.test(l))
    .map((l) => l.replace(/^\s*(say it|in japanese)\s*:\s*/i, '').replace(/[→:]\s*$/, '').replace(/\s+/g, ' ').trim())
    .filter(Boolean).join('. ').slice(0, 220);
}

/**
 * What the voice says for a card. Prompt first, then (after the pause) the answer.
 *  listen card   → prompt: the Japanese line · answer: its English meaning (or nothing → the line again)
 *  Japanese front → prompt: the front · answer: the Japanese answer if different, else the English meaning
 *  English cue (say-it) → prompt: the English cue (needs an English voice) · answer: the Japanese
 * Cloze fronts (＿＿) and cards with no Japanese at all are left out.
 */
const jaClean = (t) => String(t || '').replace(/\s*[（(][^)）\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]*[)）]/g, '').trim(); // drop "(casual, friends)" notes
export function cardScript(card) {
  const s = rawScript(card);
  if (!s) return null;
  for (const k of ['prompt', 'answer']) if (s[k].lang === 'ja') s[k] = { ...s[k], text: jaClean(s[k].text) || s[k].text };
  return s;
}
function rawScript(card) {
  if (!card || typeof card !== 'object') return null;
  const front = String(card.front || ''), back = String(card.back || '');
  if (card.kind === 'listen') {
    const ja = String(card.audioText || '').trim() || back.split('\n')[0].split(/\s[—–]\s/)[0].trim();
    if (!JA_RE.test(ja)) return null;
    const en = englishPart(back.split('\n').slice(1).join('\n'));
    return { prompt: { text: ja, lang: 'ja' }, answer: en ? { text: en, lang: 'en' } : { text: ja, lang: 'ja' } };
  }
  if (/[＿_]{2,}/.test(front)) return null;
  const sp = cardSpeech(card);
  if (sp.front) {
    const ans = sp.back && sp.back !== sp.front ? { text: sp.back, lang: 'ja' } : englishPart(back) ? { text: englishPart(back), lang: 'en' } : null;
    return ans ? { prompt: { text: sp.front, lang: 'ja' }, answer: ans } : null;
  }
  const cue = englishPart(front);
  if (sp.back && cue) return { prompt: { text: cue, lang: 'en' }, answer: { text: sp.back, lang: 'ja' } };
  return null;
}

/** Usable by ear? English prompts/answers need an English voice on the device. */
export function canHear(card, { english = true } = {}) {
  const s = cardScript(card);
  if (!s) return false;
  return english || (s.prompt.lang === 'ja' && s.answer.lang === 'ja');
}

/** The round: hearable cards (keeps the given order — pass guide.reviewBatch's order), at most `round`. */
export function handsFreeQueue(cards, { english = true, round = 25 } = {}) {
  return arr(cards).filter((c) => canHear(c, { english })).slice(0, Math.max(1, Number(round) || 25));
}

/**
 * Controller. speak(text, lang) → Promise (resolves when done; rejects/false is fine) · wait(ms) → Promise that the
 * controller cancels via the returned `cancel` (wait returns { promise, cancel }) · grade(card, 'again'|'good') → Promise.
 * States: 'idle' → 'prompt' → 'waiting' → 'answer' → 'grace' → (next card) … → 'done'; 'paused' any time.
 * again()/good() work in any card phase: they grade the current card now and move on. "Again" cards come back once
 * at the end of the round (like normal review).
 */
export function createHandsFree({ cards = [], speak, stopSpeaking = () => {}, wait, grade, gapSec = GAP_DEFAULT, afterMs = AFTER_ANSWER_MS,
  onChange = () => {}, onEnd = () => {} } = {}) {
  const queue = [...arr(cards)];
  const again = new Set();
  let current = null, phase = 'idle', runId = 0, pendingWait = null, stats = { good: 0, again: 0 }, paused = false;
  const gapMs = () => clampGap(typeof gapSec === 'function' ? gapSec() : gapSec) * 1000; // a function: changes apply from the next pause
  const emit = () => { try { onChange({ phase, card: current, left: queue.length, stats: { ...stats }, paused }); } catch { /* */ } };
  const sleep = (ms, id) => {
    const w = wait(ms);
    pendingWait = w;
    return Promise.resolve(w.promise).then(() => id === runId);
  };
  async function step(id) {
    if (id !== runId || paused) return;
    if (!current) {
      current = queue.shift() || null;
      if (!current) { phase = 'done'; emit(); try { onEnd({ ...stats }); } catch { /* */ } return; }
    }
    const s = cardScript(current);
    if (!s) { current = null; return step(id); }
    phase = 'prompt'; emit();
    await Promise.resolve(speak(s.prompt.text, s.prompt.lang)).catch(() => false);
    if (id !== runId) return;
    phase = 'waiting'; emit();
    if (!await sleep(gapMs(), id)) return;
    phase = 'answer'; emit();
    await Promise.resolve(speak(s.answer.text, s.answer.lang)).catch(() => false);
    if (id !== runId) return;
    phase = 'grace'; emit();
    if (!await sleep(afterMs, id)) return;
    await doGrade('good');
  }
  async function doGrade(g) {
    const c = current;
    if (!c) return;
    runId++; // cancels whatever phase was running
    pendingWait?.cancel?.(); pendingWait = null;
    try { stopSpeaking(); } catch { /* */ }
    current = null;
    stats[g === 'again' ? 'again' : 'good']++;
    let updated = c;
    try { updated = (await grade(c, g)) || c; } catch { /* the grade is saved best-effort */ }
    if (g === 'again' && !again.has(c.id)) { again.add(c.id); queue.push(updated); }
    if (!paused) step(runId);
    else emit();
  }
  return {
    start() { if (phase === 'idle' || phase === 'done') { paused = false; step(++runId); } return this; },
    again() { return doGrade('again'); },
    good() { return doGrade('good'); },
    pause() {
      if (paused || phase === 'done') return;
      paused = true; runId++; pendingWait?.cancel?.(); pendingWait = null;
      try { stopSpeaking(); } catch { /* */ }
      phase = 'paused'; emit();
    },
    resume() { if (!paused) return; paused = false; step(++runId); }, // the current card starts again from its prompt
    stop() { runId++; paused = false; pendingWait?.cancel?.(); try { stopSpeaking(); } catch { /* */ } phase = 'done'; current = null; emit(); },
    get phase() { return phase; },
    get current() { return current; },
    get left() { return queue.length; },
    get stats() { return { ...stats }; },
    get paused() { return paused; },
  };
}

/** A wait() for the browser: { promise, cancel } (cancel resolves early so the step sees a stale run id). */
export function timerWait(ms) {
  let t = 0, res;
  const promise = new Promise((r) => { res = r; t = setTimeout(r, ms); });
  return { promise, cancel: () => { clearTimeout(t); res(); } };
}

/** Speak English with the device voice (Gemini voices here are Japanese). Resolves when done (or after a safety timeout). */
export function speakEnglish(text, { rate = 1 } = {}) {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function' || !String(text || '').trim()) return Promise.resolve(false);
  return new Promise((resolve) => {
    let done = false;
    const fin = (v) => { if (!done) { done = true; clearTimeout(timer); resolve(v); } };
    const u = new window.SpeechSynthesisUtterance(String(text));
    u.lang = 'en-US'; u.rate = rate;
    try { const v = synth.getVoices().find((x) => /^en([-_]|$)/i.test(x.lang)); if (v) u.voice = v; } catch { /* */ }
    u.onend = () => fin(true); u.onerror = () => fin(false);
    const timer = setTimeout(() => { try { synth.cancel(); } catch { /* */ } fin(false); }, 3000 + String(text).length * 120);
    try { synth.speak(u); } catch { fin(false); }
  });
}
/** Does the device have any voice that can read English prompts? (true when the voice list isn't known yet) */
export function hasEnglishVoice() {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    const v = synth.getVoices();
    return !v.length || v.some((x) => /^en([-_]|$)/i.test(x.lang));
  } catch { return false; }
}
