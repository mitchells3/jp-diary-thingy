// app.js — shell, router, state, analysis pipeline, pending queue, SW registration.
import * as db from './db.js';
import { localDateStr, computeStreaks, collectRecentMistakes, nextPaint, escapeHtml, sleep,
  sessionPseudoEntries, sessionHistory, summaryTurns, completedUserTurns, collectSessionMistakes, round } from './util.js';
import { cardsFromAnalysis } from './srs.js';
import * as T from './targets.js';
import { configureTTS } from './tts.js';
import { checkReminder } from './reminders.js';
import { icons } from './views/icons.js';
import * as todayView from './views/today.js';
import * as practiceView from './views/practice.js';
import * as sessionView from './views/session.js';
import * as entryView from './views/entry.js';
import * as calendarView from './views/calendar.js';
import * as reviewView from './views/review.js';
import * as trendsView from './views/trends.js';
import * as settingsView from './views/settings.js';

// ---------- lazily loaded modules owned by other agents ----------
let audioP = null, aiP = null, practiceP = null;
export function loadAudio() {
  if (!audioP) {
    audioP = Promise.all([import('./recorder.js'), import('./wav.js'), import('./audio-analysis.js')])
      .then(([r, w, a]) => (app.audio = { ...r, ...w, ...a }));
    audioP.catch((e) => { console.error('audio modules failed to load', e); audioP = null; });
  }
  return audioP;
}
export function loadAI() {
  if (!aiP) {
    aiP = import('./ai.js');
    aiP.catch((e) => { console.error('ai module failed to load', e); aiP = null; });
  }
  return aiP;
}

/** js/practice-ai.js (練習 tab). Loaded on demand so a broken module can never stop the app from booting. */
export function loadPractice() {
  if (!practiceP) {
    practiceP = import('./practice-ai.js').then((m) => {
      app.practice = m;
      const n = Number(m.PRACTICE_MIN_TURNS);
      if (n > 0 && n !== app.practiceMinTurns) { app.practiceMinTurns = n; app.emit('streak'); }
      return m;
    });
    practiceP.catch((e) => { console.error('practice module failed to load', e); practiceP = null; });
  }
  return practiceP;
}

// ---------- state + events ----------
const bus = new EventTarget();
export const app = {
  settings: { ...db.DEFAULT_SETTINGS },
  entries: [],
  cards: [],
  sessions: [],
  practice: null, // resolved js/practice-ai.js once loaded
  practiceMinTurns: 5, // PRACTICE_MIN_TURNS (updated from practice-ai.js when it loads)
  isRecording: false,
  recordingHash: null, // the route that owns the running recording (default #/today)
  audio: null, // resolved audio modules (recorder+wav+analysis) once loaded
  online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
  db,
  loadAudio,
  loadAI,
  loadPractice,
  on(type, fn) { const h = (e) => fn(e.detail); bus.addEventListener(type, h); return () => bus.removeEventListener(type, h); },
  emit(type, detail) { bus.dispatchEvent(new CustomEvent(type, { detail })); },
  navigate(hash) { if (location.hash === hash) route(); else location.hash = hash; },
  toast,
  confirm: confirmDialog,
  today: () => localDateStr(),
  streaks() {
    const min = app.settings.minSeconds;
    const pseudo = sessionPseudoEntries(app.sessions, app.practiceMinTurns, Number(min) || 60);
    return computeStreaks(pseudo.length ? app.entries.concat(pseudo) : app.entries, min, localDateStr());
  },
  async setSetting(key, value) {
    await db.setSetting(key, value);
    app.settings[key] = value;
    app.emit('settings', { key, value });
  },
  async reloadAll() {
    const [settings, entries, cards, sessions] = await Promise.all([db.getSettings(), db.getAllEntries(), db.getAllCards(), db.getAllSessions()]);
    app.settings = settings; app.entries = entries; app.cards = cards; app.sessions = sessions;
    app.emit('entries'); app.emit('cards'); app.emit('sessions');
  },
  getEntry(id) { return app.entries.find((e) => e.id === id) || null; },

  // ---------- practice targets ("use this today") ----------
  targets() { return Array.isArray(app.settings.targets) ? app.settings.targets : []; },
  async saveTargets(list) { await app.setSetting('targets', list); app.emit('targets'); },
  /** Today's target (stable for the day). Seeds from past corrections the first time, if needed. */
  async todayTarget() {
    if (app.settings.targetsEnabled === false) return null;
    let list = app.targets();
    if (!list.length) {
      const corrections = app.entries.slice().sort((a, b) => b.createdAt - a.createdAt)
        .flatMap((e) => (e.analysis?.corrections || []).map((c) => ({ ...c, entryId: e.id })));
      const seeded = T.seedFromCorrections(list, corrections);
      if (seeded.length) { list = seeded; await app.saveTargets(list); }
    }
    const today = localDateStr();
    const t = T.pickTarget(list, today, app.settings.todayTarget);
    if (t && (app.settings.todayTarget?.date !== today || app.settings.todayTarget?.id !== t.id)) {
      await app.setSetting('todayTarget', { date: today, id: t.id });
    }
    return t;
  },
  async swapTodayTarget() {
    const cur = app.settings.todayTarget?.id;
    const next = T.nextTarget(app.targets(), cur);
    if (next) await app.setSetting('todayTarget', { date: localDateStr(), id: next.id });
    return next;
  },
  async setTargetStatus(id, status) {
    await app.saveTargets(T.setStatus(app.targets(), id, status));
    if (app.settings.todayTarget?.id === id && status !== 'active') await app.setSetting('todayTarget', null);
  },
  async patchEntry(id, patch) {
    const next = await db.updateEntry(id, patch);
    if (next) {
      const i = app.entries.findIndex((e) => e.id === id);
      if (i >= 0) app.entries[i] = next; else app.entries.push(next);
      app.emit('entry', next);
    }
    return next;
  },
  async deleteEntry(id) {
    await db.deleteEntry(id);
    app.entries = app.entries.filter((e) => e.id !== id);
    app.emit('entries');
    refreshReminder();
  },
  saveRecording,
  analyzeEntryById,
  runQueue,
  friendlyAIError,
  inFlight: new Set(),
  /** id -> { startedAt, model, attempt, previousError } while a Gemini request is running */
  progress: new Map(),
  /** id -> AbortController for the running analysis (Cancel button) */
  aborts: new Map(),
  cancelAnalysis(id) { app.aborts.get(id)?.abort(); },

  // ---------- 練習 practice sessions ----------
  getSession(id) { return app.sessions.find((x) => x.id === id) || null; },
  /** session ids with a practiceTurn / summarizeSession request running */
  turnBusy: new Set(),
  summaryBusy: new Set(),
  startSession,
  sendTurn,
  discardFailedTurn,
  endSession,
  deleteSession,
  cancelTurn(id) { app.aborts.get(`turn:${id}`)?.abort(); },
  friendlyTurnError,
  /** the session that was just started (its opening line is spoken once) */
  justStarted: null,
};

// ---------- pipeline ----------

/**
 * Save a finished recording immediately (status 'saved'), then measure + analyze.
 * onStep(step, state, info) where step ∈ save|decode|measure|ai and state ∈ active|done|skip|error.
 */
async function saveRecording({ blob, mimeType, durationSec }, prompt, onStep = () => {}, target = null) {
  const createdAt = Date.now();
  const date = localDateStr(new Date(createdAt));
  const id = `${date}-${createdAt}`;
  const entry = {
    id, date, createdAt, durationSec: Math.round((Number(durationSec) || 0) * 10) / 10,
    prompt: prompt ? { ja: prompt.ja, en: prompt.en } : null, audioId: id,
    target: target ? { id: target.id, ja: target.ja, meaning: target.meaning || '' } : null,
    metrics: null, analysis: null, status: 'saved', error: null,
  };
  onStep('save', 'active');
  await db.saveEntryWithAudio(entry, { id, blob, mimeType: mimeType || blob.type });
  app.entries.push(entry);
  app.emit('entries');
  onStep('save', 'done');
  refreshReminder();
  if (app.entries.length <= 3) db.requestPersist(); // ask early so iOS doesn't evict the diary
  try {
    await analyzeEntryById(id, { onStep });
  } catch (e) {
    console.warn('analysis failed', e);
    if (e?.code === 'rate_limit') scheduleQueue(e.retryAfterSec);
  }
  return id;
}

/**
 * Measure (if needed) then send to Gemini (if key). Throws on AI failure (entry is updated first).
 * Returns { needsKey?:true, analysis? }.
 */
async function analyzeEntryById(id, { onStep = () => {}, force = false, signal: outerSignal } = {}) {
  if (app.inFlight.has(id)) throw Object.assign(new Error('Already analyzing this entry.'), { code: 'busy' });
  app.inFlight.add(id);
  const ctl = new AbortController();
  outerSignal?.addEventListener?.('abort', () => ctl.abort(), { once: true });
  app.aborts.set(id, ctl);
  const signal = ctl.signal;
  try {
    let entry = app.getEntry(id) || await db.getEntry(id);
    if (!entry) throw new Error('Entry not found');
    const audioRec = await db.getAudio(entry.audioId);
    if (!audioRec?.blob) throw Object.assign(new Error('The audio for this entry is missing.'), { code: 'no_audio' });
    const audio = await loadAudio();

    const storedIsWav = /wav/i.test(audioRec.mimeType || audioRec.blob.type || '');
    let pcm = null;
    let wavBlob = storedIsWav ? audioRec.blob : null;

    // 1) decode (skipped when we already have metrics + a WAV to send)
    if (!entry.metrics || force || !wavBlob) {
      onStep('decode', 'active');
      await nextPaint();
      try {
        pcm = await audio.blobToMonoPCM(audioRec.blob, 16000);
      } catch (e) {
        const msg = 'Could not decode the recording on this device.';
        onStep('decode', 'error', msg);
        await app.patchEntry(id, { status: 'error', error: msg });
        throw Object.assign(new Error(msg), { code: 'decode', cause: e });
      }
      // Replace the original (webm/mp4) with a 16 kHz WAV: plays everywhere incl. iOS, and is what Gemini gets.
      if (!storedIsWav) {
        try {
          wavBlob = audio.encodeWav(pcm.samples, pcm.sampleRate);
          await db.putAudio({ id: entry.audioId, blob: wavBlob, mimeType: 'audio/wav' });
          app.emit('audio', id);
        } catch (e) {
          console.warn('could not store WAV, keeping original', e);
          wavBlob = wavBlob || audio.encodeWav(pcm.samples, pcm.sampleRate);
        }
      }
      onStep('decode', 'done');
    } else {
      onStep('decode', 'done');
    }

    // 2) local metrics
    if (pcm && (!entry.metrics || force)) {
      onStep('measure', 'active');
      await nextPaint();
      let metrics;
      try {
        metrics = audio.analyzeAudio(pcm.samples, pcm.sampleRate);
        onStep('measure', 'done');
      } catch (e) {
        console.warn('analyzeAudio failed', e);
        metrics = typeof audio.emptyMetrics === 'function' ? audio.emptyMetrics(pcm.samples.length / pcm.sampleRate) : null;
        onStep('measure', 'error', 'Local voice measurements failed (continuing).');
      }
      const patch = { metrics };
      // Decoded duration is the truth (stop()'s wall-clock time includes start-up latency).
      if (metrics && Number.isFinite(metrics.durationSec) && metrics.durationSec > 0) {
        patch.durationSec = Math.round(metrics.durationSec * 10) / 10;
      }
      entry = await app.patchEntry(id, patch);
      app.emit('entries');
      await nextPaint();
    } else {
      onStep('measure', 'done');
    }
    pcm = null;

    // 3) Gemini
    const { apiKey, model, level } = app.settings;
    if (!apiKey) {
      onStep('ai', 'skip', 'No Gemini key yet');
      if (entry.status !== 'saved') entry = await app.patchEntry(id, { status: 'saved', error: null });
      return { needsKey: true };
    }
    if (!app.online && typeof navigator !== 'undefined' && navigator.onLine === false) {
      onStep('ai', 'skip', 'Offline — will analyze when you are back online');
      await app.patchEntry(id, { status: 'saved', error: null });
      return { offline: true };
    }
    onStep('ai', 'active');
    entry = await app.patchEntry(id, { status: 'analyzing', error: null });
    try {
      const ai = await loadAI();
      const others = app.entries.filter((e) => e.id !== id);
      const analysis = await ai.analyzeEntry({
        apiKey,
        model: model || ai.DEFAULT_MODEL,
        wavBlob,
        metrics: entry.metrics,
        prompt: entry.prompt || { ja: '', en: '' },
        level: level || 'N3',
        recentMistakes: collectRecentMistakes(others, 15),
        target: entry.target || null,
        activeTargets: app.targets().filter((t) => t.status === 'active').map((t) => t.ja),
        signal,
        onProgress: (info) => {
          const prev = app.progress.get(id);
          app.progress.set(id, { startedAt: prev?.startedAt || Date.now(), ...info });
          app.emit('progress', id);
          onStep('ai', 'active', info.attempt > 1 ? `First model busy, trying ${info.model}…` : '');
        },
      });
      // Update practice targets first, so an entry marked 'done' always has its targets saved.
      try {
        let list = app.targets();
        if (entry.target?.id && analysis.targetCheck) list = T.applyCheck(list, entry.target.id, analysis.targetCheck, { entryId: id, date: entry.date });
        list = T.mergeSuggestions(list, analysis.nextTargets, { entryId: id });
        await app.saveTargets(list);
      } catch (err) { console.warn('targets update failed', err); }
      await app.patchEntry(id, { analysis, status: 'done', error: null });
      const newCards = cardsFromAnalysis(analysis?.cards, id, app.cards);
      if (newCards.length) {
        await db.putCards(newCards);
        app.cards.push(...newCards);
        app.emit('cards');
      }
      onStep('ai', 'done', newCards.length ? `${newCards.length} new flashcard${newCards.length > 1 ? 's' : ''}` : '');
      return { analysis, newCards: newCards.length };
    } catch (e) {
      const msg = friendlyAIError(e);
      await app.patchEntry(id, { status: 'error', error: msg });
      onStep('ai', 'error', msg);
      throw e;
    }
  } finally {
    app.inFlight.delete(id);
    app.aborts.delete(id);
    app.progress.delete(id);
    app.emit('progress', id);
  }
}

// ---------- 練習 practice sessions ----------
const coded = (message, code) => Object.assign(new Error(message), { code });
const NO_KEY_MSG = 'Add a free Gemini API key in Settings to practise — feedback for every turn comes from Gemini.';

async function practiceBase() {
  const [P, ai] = await Promise.all([loadPractice(), loadAI().catch(() => null)]);
  const { apiKey, model, level } = app.settings;
  return { P, base: { apiKey, model: model || ai?.DEFAULT_MODEL || undefined, level: level || 'N3' } };
}
function recentMistakesAll() {
  return [...collectRecentMistakes(app.entries, 10), ...collectSessionMistakes(app.sessions, 5)];
}
/** Full scenario (incl. aiRole) from practice-ai.js, falling back to the session's snapshot. */
function scenarioFor(s) {
  const live = (app.practice?.SCENARIOS || []).find((x) => x.id === s.scenarioId);
  return live || { id: s.scenarioId, ...s.scenario };
}
async function saveSession(next) {
  await db.putSession(next);
  const i = app.sessions.findIndex((x) => x.id === next.id);
  if (i >= 0) app.sessions[i] = next; else app.sessions.push(next);
  app.emit('session', next);
  return next;
}

/** prepareSession → saved Session (status 'active') whose first turn is the AI's opening line. */
async function startSession(scenario, { signal } = {}) {
  if (!app.settings.apiKey) throw coded(NO_KEY_MSG, 'no_key');
  const { P, base } = await practiceBase();
  const activeTargets = app.targets().filter((t) => t.status === 'active').map((t) => ({ id: t.id, ja: t.ja, meaning: t.meaning || '' }));
  const prep = await P.prepareSession({ ...base, scenario, activeTargets, recentMistakes: recentMistakesAll(), signal });
  const createdAt = Date.now();
  const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] != null).map((k) => [k, o[k]]));
  const session = {
    id: `s-${createdAt}`, date: localDateStr(new Date(createdAt)), createdAt, endedAt: null,
    scenarioId: scenario.id,
    scenario: pick(scenario, ['titleJa', 'titleEn', 'kind', 'register', 'drillType', 'userRole', 'aiRole', 'descEn']),
    prep: prep || null,
    turns: prep?.opening?.ja ? [{ role: 'ai', ja: prep.opening.ja, en: prep.opening.en || '', showEn: !!prep.showEnFirst, at: createdAt }] : [],
    summary: null, status: 'active', error: null,
  };
  await db.putSession(session);
  app.sessions.push(session);
  app.emit('sessions');
  app.justStarted = session.id;
  return session;
}

/**
 * Send one user turn. input = { text } | { blob, mimeType, durationSec } (raw recording) | { retry: true }.
 * The user's turn is saved FIRST (pending) so nothing is lost; on failure it keeps its text/audio with an
 * `error` and can be retried. Resolves { session, turn, reply }.
 */
async function sendTurn(sessionId, input = {}) {
  if (app.turnBusy.has(sessionId)) throw coded('Still waiting for the last reply.', 'busy');
  let s = app.getSession(sessionId);
  if (!s) throw coded('Session not found.', 'not_found');
  if (s.status !== 'active') throw coded('This session has ended.', 'ended');
  if (!app.settings.apiKey) throw coded(NO_KEY_MSG, 'no_key');
  const last = s.turns[s.turns.length - 1];
  const lastFailed = last?.role === 'user' && (last.error || last.pending);
  if (input.retry && !lastFailed) throw coded('Nothing to retry.', 'nothing');
  if (!input.retry && lastFailed) throw coded('Retry or discard your unsent turn first.', 'unsent');
  if (!input.retry && !input.blob && !String(input.text || '').trim()) throw coded('Type or say something first.', 'empty');

  app.turnBusy.add(sessionId);
  const ctl = new AbortController();
  app.aborts.set(`turn:${sessionId}`, ctl);
  let idx = -1;
  try {
    // 1) save the user's turn first
    if (input.retry) {
      idx = s.turns.length - 1;
      const turns = s.turns.slice();
      turns[idx] = { ...turns[idx], pending: true, error: null, errorCode: null };
      s = await saveSession({ ...s, turns });
    } else {
      const at = Date.now();
      const turn = { role: 'user', ja: input.blob ? '' : String(input.text).trim(), mode: input.blob ? 'voice' : 'text', at, pending: true, error: null };
      let audioRec = null;
      if (input.blob) {
        turn.audioId = `${sessionId}-a${at}`;
        turn.durationSec = round(input.durationSec, 1);
        audioRec = { id: turn.audioId, blob: input.blob, mimeType: input.mimeType || input.blob.type };
      }
      const next = { ...s, turns: [...s.turns, turn] };
      await db.putSessionWithAudio(next, audioRec);
      idx = next.turns.length - 1;
      const i = app.sessions.findIndex((x) => x.id === sessionId);
      app.sessions[i] = next; s = next;
      app.emit('session', s);
      if (s.turns.length <= 3) db.requestPersist();
    }
    let ut = s.turns[idx];

    // 2) audio → 16 kHz WAV (stored back so replays work everywhere incl. iOS)
    let modelInput;
    if (ut.mode === 'voice') {
      const rec = await db.getAudio(ut.audioId);
      if (!rec?.blob) throw coded('The recording for this turn is missing — discard it and try again.', 'no_audio');
      let wav = rec.blob;
      if (!/wav/i.test(rec.mimeType || rec.blob.type || '')) {
        const audio = await loadAudio();
        let pcm;
        try { pcm = await audio.blobToMonoPCM(rec.blob, 16000); } catch (e) {
          throw Object.assign(coded('Could not decode the recording on this device. Discard it and type or record again.', 'decode'), { cause: e });
        }
        wav = audio.encodeWav(pcm.samples, pcm.sampleRate);
        const dur = pcm.samples.length / pcm.sampleRate;
        await db.putAudio({ id: ut.audioId, blob: wav, mimeType: 'audio/wav' });
        if (dur > 0) {
          ut = { ...ut, durationSec: round(dur, 1) };
          const turns = s.turns.slice(); turns[idx] = ut;
          s = await saveSession({ ...s, turns });
        }
        app.emit('audio', ut.audioId);
      }
      modelInput = { wavBlob: wav, durationSec: ut.durationSec };
    } else {
      modelInput = { text: ut.ja };
    }

    // 3) Gemini
    const { P, base } = await practiceBase();
    const res = await P.practiceTurn({
      ...base, scenario: scenarioFor(s), prep: s.prep, history: sessionHistory({ turns: s.turns.slice(0, idx) }),
      input: modelInput, signal: ctl.signal,
      onProgress: (info) => {
        const prev = app.progress.get(`turn:${sessionId}`);
        app.progress.set(`turn:${sessionId}`, { startedAt: prev?.startedAt || Date.now(), ...info });
        app.emit('progress', `turn:${sessionId}`);
      },
    });
    s = app.getSession(sessionId) || s;
    const done = {
      ...s.turns[idx], ja: s.turns[idx].mode === 'voice' ? String(res?.heard || '').trim() : (String(res?.heard || '').trim() || s.turns[idx].ja),
      ...(s.turns[idx].mode === 'voice' && !String(res?.heard || '').trim() ? { unclear: true } : { unclear: false }),
      correction: res?.correction || null, pronunciation: Array.isArray(res?.pronunciation) ? res.pronunciation : [],
      patternsUsed: Array.isArray(res?.patternsUsed) ? res.patternsUsed : [], pending: false, error: null, errorCode: null,
    };
    const reply = res?.reply?.ja ? { role: 'ai', ja: res.reply.ja, en: res.reply.en || '', showEn: !!res.reply.showEn, at: Date.now(), suggestion: res.suggestion?.ja ? res.suggestion : null } : null;
    const turns = s.turns.slice(); turns[idx] = done;
    if (reply) turns.splice(idx + 1, 0, reply);
    s = await saveSession({ ...s, turns });
    app.emit('streak');
    return { session: s, turn: done, reply };
  } catch (e) {
    if (idx >= 0) {
      const cur = app.getSession(sessionId);
      if (cur?.turns[idx]) {
        const turns = cur.turns.slice();
        turns[idx] = { ...turns[idx], pending: false, error: friendlyTurnError(e), errorCode: e?.code || 'error' };
        try { await saveSession({ ...cur, turns }); } catch (err) { console.warn('could not save failed turn', err); }
      }
    }
    throw e;
  } finally {
    app.turnBusy.delete(sessionId);
    app.aborts.delete(`turn:${sessionId}`);
    app.progress.delete(`turn:${sessionId}`);
    const cur = app.getSession(sessionId);
    if (cur) app.emit('session', cur);
  }
}

/** Remove a failed (unsent) last user turn and its audio. */
async function discardFailedTurn(sessionId) {
  const s = app.getSession(sessionId);
  const last = s?.turns[s.turns.length - 1];
  if (!last || last.role !== 'user' || !(last.error || last.pending) || app.turnBusy.has(sessionId)) return null;
  const next = await saveSession({ ...s, turns: s.turns.slice(0, -1) });
  if (last.audioId) await db.deleteAudio(last.audioId).catch(() => {});
  return next;
}

/**
 * End a session and summarise it. 0 finished user turns → the session is discarded ({ discarded: true }).
 * If the summary call fails the session stays 'ended' with `error` (call endSession again to retry).
 */
async function endSession(sessionId) {
  let s = app.getSession(sessionId);
  if (!s) throw coded('Session not found.', 'not_found');
  if (app.turnBusy.has(sessionId)) throw coded('Wait for the last reply first.', 'busy');
  if (app.summaryBusy.has(sessionId)) throw coded('Already summarising.', 'busy');
  if (s.status === 'summarized') return { session: s };
  if (!completedUserTurns(s).length) { await deleteSession(sessionId); return { discarded: true }; }
  if (s.status === 'active') s = await saveSession({ ...s, status: 'ended', endedAt: Date.now(), error: null });
  if (!app.settings.apiKey) {
    await saveSession({ ...s, error: NO_KEY_MSG });
    throw coded(NO_KEY_MSG, 'no_key');
  }
  app.summaryBusy.add(sessionId);
  const ctl = new AbortController();
  app.aborts.set(`summary:${sessionId}`, ctl);
  app.emit('session', s);
  try {
    const { P, base } = await practiceBase();
    const turns = summaryTurns(s);
    const activeTargets = app.targets().filter((t) => t.status === 'active').map((t) => ({ id: t.id, ja: t.ja, meaning: t.meaning || '' }));
    const summary = await P.summarizeSession({ ...base, scenario: scenarioFor(s), prep: s.prep, turns, activeTargets, signal: ctl.signal,
      onProgress: (info) => { app.progress.set(`summary:${sessionId}`, { startedAt: Date.now(), ...info }); app.emit('progress', `summary:${sessionId}`); } });
    // practice targets: checks for targets the model answer was built around + new suggestions
    let targetsAdded = [];
    try {
      let list = app.targets();
      for (const pr of Array.isArray(summary?.patternResults) ? summary.patternResults : []) {
        if (pr?.targetId && list.some((t) => t.id === pr.targetId)) {
          list = T.applyCheck(list, pr.targetId, { used: !!pr.used, correct: !!pr.correct }, { entryId: s.id, date: s.date });
        }
      }
      const before = new Set(list.map((t) => t.id));
      list = T.mergeSuggestions(list, summary?.nextTargets, { entryId: s.id });
      targetsAdded = list.filter((t) => !before.has(t.id)).map((t) => t.ja);
      await app.saveTargets(list);
    } catch (err) { console.warn('targets update failed', err); }
    const newCards = cardsFromAnalysis(summary?.cards, s.id, app.cards);
    if (newCards.length) {
      await db.putCards(newCards);
      app.cards.push(...newCards);
      app.emit('cards');
    }
    s = await saveSession({ ...(app.getSession(sessionId) || s), summary, status: 'summarized', error: null, cardsAdded: newCards.length, targetsAdded });
    app.emit('sessions');
    return { session: s, newCards: newCards.length };
  } catch (e) {
    const cur = app.getSession(sessionId) || s;
    await saveSession({ ...cur, error: friendlyTurnError(e, 'summary') }).catch(() => {});
    throw e;
  } finally {
    app.summaryBusy.delete(sessionId);
    app.aborts.delete(`summary:${sessionId}`);
    app.progress.delete(`summary:${sessionId}`);
    const cur = app.getSession(sessionId);
    if (cur) app.emit('session', cur);
  }
}

async function deleteSession(id) {
  await db.deleteSession(id);
  app.sessions = app.sessions.filter((x) => x.id !== id);
  app.emit('sessions');
}

/** Friendly message for a failed practice turn / summary (the input is always kept). */
export function friendlyTurnError(e, what = 'turn') {
  const kept = what === 'summary' ? 'Your conversation is saved' : 'Your turn is kept';
  const again = what === 'summary' ? 'tap Retry summary' : 'tap Retry';
  switch (e?.code) {
    case 'no_key': return NO_KEY_MSG;
    case 'rate_limit': return `Gemini’s free-tier limit was reached. ${kept} — ${again} ${e.retryAfterSec ? `in about ${Math.ceil(e.retryAfterSec)}s` : 'in a minute'}.`;
    case 'network': return e?.status >= 500
      ? `Gemini’s servers are busy right now. ${kept} — ${again} in a moment.`
      : `Couldn’t reach Gemini. ${kept} — check your connection and ${again}.`;
    case 'bad_response': return `Gemini sent a reply the app couldn’t read. ${kept} — ${again}.`;
    case 'too_large': return 'That recording is too long for one turn. Discard it and give a shorter answer.';
    case 'aborted': return `Cancelled. ${kept} — ${again} when you’re ready.`;
    case 'decode': case 'no_audio': case 'busy': return e.message;
    default: return friendlyAIError(e);
  }
}

export function friendlyAIError(e) {
  const code = e?.code;
  switch (code) {
    case 'auth': return 'Gemini rejected the API key. Check it in Settings (it may have been deleted or mistyped).';
    case 'rate_limit': return `Gemini’s free-tier limit was reached. Your entry is saved and will be analyzed automatically${e.retryAfterSec ? ` in about ${Math.ceil(e.retryAfterSec)}s` : ' later'}.`;
    case 'network': {
      const detail = String(e?.message || '').slice(0, 200);
      if (e?.status >= 500) return `Gemini’s servers are busy right now (tried several models). Your entry is saved; tap Re-analyze in a few minutes. Details: ${detail}`;
      return `Couldn’t reach Gemini. Your entry is saved and will be analyzed when the connection works. Details: ${detail}`;
    }
    case 'bad_response': return `Gemini couldn’t process the request. Tap Re-analyze to try again. Details: ${String(e?.message || '').slice(0, 200)}`;
    case 'too_large': return 'This recording is too large to send to Gemini. Try a shorter entry next time.';
    case 'model': return 'The selected Gemini model isn’t available for this key. Pick another model in Settings.';
    case 'aborted': return 'Analysis was cancelled.';
    case 'decode': case 'no_audio': return e.message;
    default: return `Analysis failed: ${e?.message || 'unknown error'}`;
  }
}

// ---------- pending queue ----------
let queueRunning = false, queueTimer = 0;
const sessionFailures = new Map(); // id -> count this session

/** Retry the queue after a rate limit (respects AIError.retryAfterSec; 2s..1h, default 60s). */
function scheduleQueue(retryAfterSec) {
  const wait = Math.max(2, Math.min(3600, Number(retryAfterSec) || 60));
  clearTimeout(queueTimer);
  queueTimer = setTimeout(runQueue, wait * 1000);
}

async function runQueue() {
  if (queueRunning) return;
  if (!app.settings.apiKey) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  queueRunning = true;
  clearTimeout(queueTimer);
  try {
    const pending = app.entries
      .filter((e) => !e.analysis && ['saved', 'error', 'analyzing'].includes(e.status) && !app.inFlight.has(e.id))
      .filter((e) => (sessionFailures.get(e.id) || 0) < 1)
      .sort((a, b) => a.createdAt - b.createdAt);
    const doneIds = [];
    for (const e of pending) {
      if (!app.settings.apiKey) break;
      try {
        await analyzeEntryById(e.id);
        doneIds.push(e.id);
      } catch (err) {
        const code = err?.code;
        if (code === 'rate_limit') { scheduleQueue(err.retryAfterSec); break; }
        if (code === 'auth' || code === 'model' || code === 'network' || code === 'aborted') break;
        if (code === 'busy') continue;
        sessionFailures.set(e.id, (sessionFailures.get(e.id) || 0) + 1);
      }
      await sleep(1500); // be gentle with the free tier
    }
    if (doneIds.length === 1 && !location.hash.includes(doneIds[0])) {
      toast('Feedback is ready for a saved entry.', { action: 'View', onAction: () => app.navigate(`#/entry/${encodeURIComponent(doneIds[0])}`) });
    } else if (doneIds.length > 1) {
      toast(`Feedback is ready for ${doneIds.length} saved entries.`, { action: 'Calendar', onAction: () => app.navigate('#/calendar') });
    }
  } finally {
    queueRunning = false;
  }
}

// ---------- reminders ----------
function refreshReminder() {
  const { todayDone } = app.streaks();
  checkReminder({ reminderTime: app.settings.reminderTime, todayDone }).catch(() => {});
}

// ---------- toasts & dialogs ----------
function toast(message, { action, onAction, kind = 'info', timeout } = {}) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.innerHTML = `<span>${escapeHtml(message)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.className = 'toast-action';
    b.textContent = action;
    b.addEventListener('click', () => { onAction?.(); el.remove(); });
    el.appendChild(b);
  }
  const close = document.createElement('button');
  close.className = 'toast-close';
  close.setAttribute('aria-label', 'Dismiss');
  close.textContent = '×';
  close.addEventListener('click', () => el.remove());
  el.appendChild(close);
  host.appendChild(el);
  while (host.children.length > 2) host.firstElementChild.remove();
  const ms = timeout ?? (kind === 'error' ? 9000 : action ? 8000 : 3500);
  if (ms > 0) setTimeout(() => el.remove(), ms);
  return el;
}

function confirmDialog({ title, body = '', ok = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    const dlg = document.getElementById('modal');
    dlg.innerHTML = `<form method="dialog" class="modal-body">
      <h2>${escapeHtml(title)}</h2>${body ? `<p>${escapeHtml(body)}</p>` : ''}
      <div class="modal-actions">
        <button value="cancel" class="btn btn-ghost">${escapeHtml(cancel)}</button>
        <button value="ok" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${escapeHtml(ok)}</button>
      </div></form>`;
    const onClose = () => { dlg.removeEventListener('close', onClose); resolve(dlg.returnValue === 'ok'); };
    dlg.addEventListener('close', onClose);
    dlg.returnValue = '';
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else resolve(window.confirm(`${title}\n\n${body}`));
  });
}

// ---------- shell + router ----------
const TABS = [
  { id: 'today', label: '今日', en: 'Today', icon: icons.today },
  { id: 'practice', label: '練習', en: 'Practice', icon: icons.practice },
  { id: 'calendar', label: '記録', en: 'Calendar', icon: icons.calendar },
  { id: 'review', label: '復習', en: 'Review', icon: icons.review },
  { id: 'trends', label: '成長', en: 'Trends', icon: icons.trends },
  { id: 'settings', label: '設定', en: 'Settings', icon: icons.settings },
];
// #/practice → menu, #/practice/<sessionId> → live chat / summary
const practiceRouter = { render: (root, a, param) => (param ? sessionView : practiceView).render(root, a, param) };
const VIEWS = { today: todayView, practice: practiceRouter, calendar: calendarView, review: reviewView, trends: trendsView, settings: settingsView, entry: entryView };

function renderShell() {
  const root = document.getElementById('app');
  root.innerHTML = `
    <main id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main">
      ${TABS.map((t) => `<a href="#/${t.id}" class="tab" data-tab="${t.id}" aria-label="${t.en}">
        ${t.icon}<span class="tab-ja" aria-hidden="true">${t.label}</span><span class="tab-en">${t.en}</span>
        ${t.id === 'review' ? '<span class="tab-badge" hidden></span>' : ''}</a>`).join('')}
    </nav>`;
  root.querySelector('.tabbar').addEventListener('click', (ev) => {
    if (app.isRecording && ev.target.closest('a')) {
      ev.preventDefault();
      toast('Stop the recording first.', { kind: 'warn' });
    }
  });
  updateReviewBadge();
}

function updateReviewBadge() {
  const b = document.querySelector('.tab-badge');
  if (!b) return;
  const now = Date.now();
  const n = app.cards.filter((c) => c.due <= now).length;
  b.hidden = n === 0;
  b.textContent = n > 99 ? '99+' : String(n);
}

let cleanup = null;
let routeSeq = 0;
async function route() {
  const hash = location.hash || '#/today';
  const [, name = 'today', param] = hash.match(/^#\/([a-z]+)(?:\/(.+))?/) || [];
  const view = VIEWS[name] ? name : 'today';
  if (app.isRecording && hash !== (app.recordingHash || '#/today') && !(!app.recordingHash && view === 'today')) {
    toast('Stop the recording first.', { kind: 'warn' });
    history.replaceState(null, '', app.recordingHash || '#/today');
    return;
  }
  const seq = ++routeSeq;
  app.routeCount = (app.routeCount || 0) + 1;
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.warn(e); } }
  cleanup = null;
  // Fresh element per route so listeners that views attach to their root never leak across views.
  const prev = document.getElementById('view');
  const main = prev.cloneNode(false);
  prev.replaceWith(main);
  main.className = `view view-${view}`;
  document.querySelectorAll('.tab').forEach((t) => {
    const active = t.dataset.tab === view;
    t.classList.toggle('active', active);
    if (active) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  });
  try {
    const c = await VIEWS[view].render(main, app, param ? decodeURIComponent(param) : undefined);
    if (seq !== routeSeq) { if (typeof c === 'function') c(); return; }
    cleanup = c;
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="card error-card"><h2>Something went wrong</h2><p>${escapeHtml(e?.message || e)}</p></div>`;
  }
  window.scrollTo(0, 0);
}

// ---------- service worker ----------
let updateRequested = false;
function registerSW() {
  if (!('serviceWorker' in navigator) || window.HN_NO_SW) return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = (w) => {
      toast('A new version is ready.', {
        action: 'Reload', timeout: 0,
        onAction: () => { updateRequested = true; w.postMessage({ type: 'SKIP_WAITING' }); },
      });
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
      });
    });
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Only reload when the user tapped "Reload" (not on first install's clients.claim()).
      if (!updateRequested || reloaded || app.isRecording) return;
      reloaded = true; location.reload();
    });
  }).catch((e) => console.warn('SW registration failed', e));
}

// ---------- boot ----------
/**
 * One-time fix for cards made before the active-recall rule: where a card's front contains its own answer,
 * blank that spot out (＿＿). Non-destructive — cards that can't be fixed automatically are left as they are.
 */
async function migrateRecallCards() {
  if (app.settings.cardsRecallFixed) return;
  const { fixRecallCard } = await loadAI();
  const changed = [];
  for (const c of app.cards) {
    const fixed = fixRecallCard(c);
    if (fixed && fixed.front !== c.front) changed.push({ ...c, front: fixed.front });
  }
  if (changed.length) {
    await app.db.putCards(changed);
    const byId = new Map(changed.map((c) => [c.id, c]));
    app.cards = app.cards.map((c) => byId.get(c.id) || c);
    app.emit('cards');
  }
  await app.setSetting('cardsRecallFixed', true);
  if (changed.length) app.toast(`Fixed ${changed.length} flashcard${changed.length > 1 ? 's' : ''} that showed the answer on the front.`);
}

async function boot() {
  renderShell();
  let ttsFallbackToldAt = 0;
  configureTTS({
    getApiKey: () => app.settings.apiKey || '',
    getEngine: () => app.settings.ttsEngine || 'gemini',
    getVoice: () => app.settings.ttsVoice || 'Kore',
    loadAI,
    onFallback: (err) => {
      if (Date.now() - ttsFallbackToldAt < 10 * 60 * 1000) return; // don't nag every reply
      ttsFallbackToldAt = Date.now();
      const why = err?.code === 'rate_limit' ? 'Gemini’s free voice limit was reached'
        : err?.code === 'network' && !navigator.onLine ? 'you’re offline' : 'the Gemini voice didn’t answer';
      app.toast(`Using your device voice for now — ${why}.`);
    },
  });
  try {
    await app.reloadAll();
  } catch (e) {
    console.error(e);
    document.getElementById('view').innerHTML = `<div class="card error-card"><h2>Storage unavailable</h2>
      <p>${escapeHtml(e.message)}</p><p class="muted">Private browsing can block storage. Open the app normally or from the home screen.</p></div>`;
    return;
  }
  app.on('cards', updateReviewBadge);
  app.on('entries', () => app.emit('streak'));
  app.on('sessions', () => app.emit('streak'));
  let lastTodayDone = null;
  app.on('streak', () => { const d = app.streaks().todayDone; if (d !== lastTodayDone) { lastTodayDone = d; refreshReminder(); } });
  window.addEventListener('hashchange', route);
  await route();
  loadAudio().catch(() => {}); // warm the cache so the record button is instant
  migrateRecallCards().catch((e) => console.warn('card recall migration skipped', e));
  registerSW();
  refreshReminder();
  setTimeout(runQueue, 1200);

  window.addEventListener('online', () => { app.online = true; app.emit('online', true); runQueue(); });
  window.addEventListener('offline', () => { app.online = false; app.emit('online', false); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    refreshReminder();
    updateReviewBadge();
    runQueue();
    app.emit('visible');
  });
  app.on('settings', ({ key }) => { if (key === 'apiKey') runQueue(); if (key === 'reminderTime') refreshReminder(); });
}

window.addEventListener('unhandledrejection', (ev) => {
  const m = ev.reason?.message || String(ev.reason || '');
  if (ev.reason?.code === 'quota') toast(m, { kind: 'error' });
  console.error('unhandled', ev.reason);
});

window.hanashi = app; // handy for debugging
boot();
