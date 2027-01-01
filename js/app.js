// app.js — shell, router, state, analysis pipeline, pending queue, SW registration.
import * as db from './db.js';
import { localDateStr, computeStreaks, collectRecentMistakes, nextPaint, escapeHtml, html, sleep,
  sessionPseudoEntries, sessionHistory, summaryTurns, completedUserTurns, collectSessionMistakes, round,
  HUB_TABS, hubForView, tabForView, hubTarget, rememberTab } from './util.js';
import { LANGS, currentLang, byLang, ensureLang, tagLang, bindActiveLang, cardCue, langOf } from './lang.js';
import { cardsFromAnalysis } from './srs.js';
import * as T from './targets.js';
import { lessonPseudoEntries, syncMastery, normaliseProgress, targetFromPoint } from './lessons-engine.js';
import { configureTTS } from './tts.js';
import { checkReminder } from './reminders.js';
import { reviewableCards, inAppDueCount, createResendQueue, resendCandidates, countChars, quietMinChars } from './daily.js';
import { icons } from './views/icons.js';
import { KO_LABELS } from './ko-ui.js';
import { initSpeakAnswer } from './speak-answer.js';
import * as a11y from './a11y.js'; // v8: focus/title/live region/lang tagging
import * as todayView from './views/today.js';
import * as practiceView from './views/practice.js';
import * as sessionView from './views/session.js';
import * as entryView from './views/entry.js';
import * as calendarView from './views/calendar.js';
import * as reviewView from './views/review.js';
import * as trendsView from './views/trends.js';
import * as settingsView from './views/settings.js';
import * as targetsView from './views/targets.js';
import * as mistakesView from './views/mistakes.js';
import * as lessonsView from './views/lessons.js';
import * as listenView from './views/listen.js';
import { listenPseudoEntries } from './views/listen-core.js';
import { mixedPseudoEntries } from './mixed.js';

// ---------- lazily loaded modules owned by other agents ----------
let audioP = null, aiP = null, practiceP = null, contentP = null, lessonAIP = null;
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
    practiceP = Promise.all([import('./practice-ai.js'), import('./content/ko-prompts.js').catch(() => null)]).then(([mod, ko]) => {
      // v8 Korean: in Korean mode SCENARIOS are the Korea-set versions (js/content/ko-prompts.js); Japanese unchanged
      const m = ko ? Object.defineProperty({ ...mod }, 'SCENARIOS', { get: () => (currentLang(app) === 'ko' ? ko.koScenarios(mod.SCENARIOS) : mod.SCENARIOS), enumerable: true }) : mod;
      app.practice = m;
      const n = Number(m.PRACTICE_MIN_TURNS);
      if (n > 0 && n !== app.practiceMinTurns) { app.practiceMinTurns = n; app.emit('streak'); }
      return m;
    });
    practiceP.catch((e) => { console.error('practice module failed to load', e); practiceP = null; });
  }
  return practiceP;
}

/**
 * js/content/index.js (授業 lesson content: grammarFor / vocabFor / GOALS). Never rejects: if the content can't
 * load, lessons show an "unavailable" state instead of breaking the app.
 */
export function loadContent() {
  if (!contentP) {
    contentP = import('./content/index.js').then((m) => (app.content = m), (e) => {
      console.warn('lesson content unavailable', e?.message || e);
      contentP = null;
      return null;
    });
  }
  return contentP;
}
/** js/lesson-ai.js (personalisation + checking). Rejects if unavailable — callers fall back to static content. */
export function loadLessonAI() {
  if (!lessonAIP) {
    lessonAIP = import('./lesson-ai.js');
    lessonAIP.catch((e) => { console.warn('lesson-ai module unavailable', e?.message || e); lessonAIP = null; });
  }
  return lessonAIP;
}

// ---------- state + events ----------
const bus = new EventTarget();
export const app = {
  settings: { ...db.DEFAULT_SETTINGS },
  entries: [],
  cards: [],
  sessions: [],
  lessonProgress: [], // v4: IndexedDB `progress` records (授業 lessons)
  listenLog: [],      // v6: IndexedDB `listenLog` records (聴解 finished clips)
  readings: [],       // v7: IndexedDB `readings` records (多読 graded reading)
  content: null,      // resolved js/content/index.js once loaded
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
  loadContent,
  loadLessonAI,
  on(type, fn) { const h = (e) => fn(e.detail); bus.addEventListener(type, h); return () => bus.removeEventListener(type, h); },
  emit(type, detail) { bus.dispatchEvent(new CustomEvent(type, { detail })); },
  navigate(hash) { if (location.hash === hash) route(); else location.hash = hash; },
  toast,
  announce: a11y.announce, // v8: polite screen-reader announcement (visually hidden live region)
  confirm: confirmDialog,
  today: () => localDateStr(),
  streaks() {
    const min = app.settings.minSeconds;
    const entries = app.langEntries();
    const pseudo = sessionPseudoEntries(app.langSessions(), app.practiceMinTurns, Number(min) || 60)
      .concat(lessonPseudoEntries(app.langProgress(), Number(min) || 60)) // a finished lesson qualifies its day
      .concat(mixedPseudoEntries(app.langProgress(), Number(min) || 60)) // so does a finished mixed review (v7)
      .concat(listenPseudoEntries(app.langListenLog(), Number(min) || 60)) // so does a finished listening clip
      .concat([...new Set(app.langReadings().flatMap((r) => (Array.isArray(r.finishedDates) ? r.finishedDates : [r.finishedDate])).filter(Boolean))] // and a finished graded read (v7)
        .map((date) => ({ id: `read-${date}`, date, createdAt: 0, durationSec: Number(min) || 60, pseudo: 'read' })));
    return computeStreaks(pseudo.length ? entries.concat(pseudo) : entries, min, localDateStr());
  },
  // ---------- v3: study language (js/lang.js) — views show only the current language's records ----------
  lang: () => currentLang(app),
  langEntries: () => byLang(app.entries, currentLang(app)),
  langSessions: () => byLang(app.sessions, currentLang(app)),
  langCards: () => byLang(app.cards, currentLang(app)),
  // v8: the cards the in-app Review schedules ("Review in Anki" on → cards already in Anki are left to Anki)
  reviewCards: () => reviewableCards(byLang(app.cards, currentLang(app)), app.settings),
  langTargets: () => byLang(app.targets(), currentLang(app)),
  langProgress: () => byLang(app.lessonProgress, currentLang(app)),
  langListenLog: () => byLang(app.listenLog, currentLang(app)),
  langReadings: () => byLang(app.readings || [], currentLang(app)),
  async setSetting(key, value) {
    await db.setSetting(key, value);
    app.settings[key] = value;
    app.emit('settings', { key, value });
  },
  async reloadAll() {
    const [settings, entries, cards, sessions, progressRaw, listenLog] = await Promise.all([db.getSettings(), db.getAllEntries(), db.getAllCards(), db.getAllSessions(),
      db.getAllProgress().catch((e) => { console.warn('lesson progress unavailable', e); return []; }),
      db.getListenLog().catch((e) => { console.warn('listening log unavailable', e); return []; })]);
    // v3: records from before language tagging are Japanese. Tag them in memory now and in IndexedDB lazily
    // (only the missing field is added; nothing else is rewritten), so old data keeps working everywhere.
    const E = ensureLang(entries), C = ensureLang(cards), S = ensureLang(sessions);
    const progress = (progressRaw || []).map(normaliseProgress).filter(Boolean);
    app.settings = settings; app.entries = E.list; app.cards = C.list; app.sessions = S.list; app.lessonProgress = progress;
    app.listenLog = ensureLang(listenLog || []).list;
    if (E.changed.length || C.changed.length || S.changed.length) {
      try { await db.migrateLang('ja'); } catch (e) { console.warn('language migration deferred', e); }
    }
    const TG = ensureLang(Array.isArray(settings.targets) ? settings.targets : []);
    if (TG.changed.length) {
      app.settings.targets = TG.list;
      try { await db.setSetting('targets', TG.list); } catch (e) { console.warn('target language migration deferred', e); }
    }
    try { app.readings = ensureLang((await db.getAllReadings()) || []).list; } catch (e) { console.warn('readings unavailable', e); app.readings = []; } // v7
    app.emit('entries'); app.emit('cards'); app.emit('sessions'); app.emit('lessons'); app.emit('listen'); app.emit('readings');
  },
  getEntry(id) { return app.entries.find((e) => e.id === id) || null; },

  // ---------- practice targets ("use this today") ----------
  targets() { return Array.isArray(app.settings.targets) ? app.settings.targets : []; },
  async saveTargets(list) { await app.setSetting('targets', tagLang(list, currentLang(app))); app.emit('targets'); },
  /** Today's target (stable for the day). Seeds from past corrections the first time, if needed. */
  async todayTarget() {
    if (app.settings.targetsEnabled === false) return null;
    let list = app.langTargets();
    if (!list.length) {
      const corrections = app.langEntries().slice().sort((a, b) => b.createdAt - a.createdAt)
        .flatMap((e) => (e.analysis?.corrections || []).map((c) => ({ ...c, entryId: e.id })));
      const seeded = T.seedFromCorrections(list, corrections);
      if (seeded.length) { list = tagLang(seeded, currentLang(app)); await app.saveTargets(app.targets().concat(list)); }
    }
    const today = localDateStr();
    if (app.settings.todayTarget?.date !== today) { // v7: prefer a lesson point the learner hasn't used since (retention.js)
      try {
        const pick = await (await import('./retention.js')).preferredTargetFor(app);
        if (pick) { await app.setSetting('todayTarget', { date: today, id: pick.id }); return pick; }
      } catch (e) { console.warn('retention target skipped', e?.message || e); }
    }
    const t = T.pickTarget(list, today, app.settings.todayTarget);
    if (t && (app.settings.todayTarget?.date !== today || app.settings.todayTarget?.id !== t.id)) {
      await app.setSetting('todayTarget', { date: today, id: t.id });
    }
    return t;
  },
  async swapTodayTarget() {
    const cur = app.settings.todayTarget?.id;
    const next = T.nextTarget(app.langTargets(), cur);
    if (next) await app.setSetting('todayTarget', { date: localDateStr(), id: next.id });
    return next;
  },
  async setTargetStatus(id, status) {
    await app.saveTargets(T.setStatus(app.targets(), id, status));
    if (app.settings.todayTarget?.id === id && status !== 'active') await app.setSetting('todayTarget', null);
  },

  // ---------- v4: 授業 lessons ----------
  getProgress(id) { return app.lessonProgress.find((p) => p.id === id) || null; },
  /** Save progress records (merged by id) and tell views. */
  async saveProgress(list) {
    const recs = (Array.isArray(list) ? list : [list]).map(normaliseProgress).filter(Boolean);
    if (!recs.length) return;
    await db.putProgressMany(recs);
    const by = new Map(app.lessonProgress.map((p) => [p.id, p]));
    for (const r of recs) by.set(r.id, r);
    app.lessonProgress = [...by.values()];
    app.emit('lessons');
    app.emit('streak');
  },
  /**
   * Add lesson cards: each spec ({ front, back, answer, note, kind }) goes through ai.fixRecallCard (active recall:
   * the front never shows the answer), then de-duplicated against existing cards. -> new cards
   */
  async addLessonCards(specs, sourceId) {
    let fix = null;
    try { fix = (await loadAI()).fixRecallCard; } catch { /* ai.js unavailable: keep specs as built (they're recall-safe) */ }
    const fixed = (specs || []).map((c) => {
      const f = typeof fix === 'function' ? fix(c) : c;
      return f ? { ...f, kind: c.kind } : null;
    }).filter(Boolean);
    const lang = currentLang(app);
    const made = tagLang(cardsFromAnalysis(fixed, sourceId, app.cards), lang).map((c) => ({ ...c, lessonId: String(sourceId || '').replace(/^lesson:/, '') }));
    if (made.length) {
      await db.putCards(made);
      app.cards.push(...made);
      app.emit('cards');
    }
    return made;
  },
  /**
   * Lock-in: the grammar point becomes a practice target (merged, re-activated if it was retired) and today's 今日の目標.
   * -> the target
   */
  async lockInTarget(point) {
    const spec = targetFromPoint(point);
    const key = T.targetKey(spec.ja);
    let list = app.targets();
    let t = list.find((x) => T.targetKey(x.ja) === key && (x.lang || 'ja') === currentLang(app));
    if (!t) {
      const merged = T.mergeSuggestions(list, [spec]);
      t = merged.find((x) => T.targetKey(x.ja) === key);
      if (!t) { // MAX_ACTIVE reached: a lesson the learner just finished still gets its target
        const [one] = T.mergeSuggestions([], [spec]);
        list = list.concat(one); t = one;
      } else list = merged;
    } else if (t.status === 'retired') {
      list = T.setStatus(list, t.id, 'active');
    }
    list = list.map((x) => (x.id === t.id ? { ...x, lessonId: point.id } : x));
    await app.saveTargets(list);
    await app.setSetting('todayTarget', { date: localDateStr(), id: t.id });
    app.emit('targets');
    return app.targets().find((x) => x.id === t.id) || t;
  },
  // ---------- v6: 聴解 listening ----------
  /** Save a finished clip to the listening log (counts toward the streak). */
  async saveListenLog(rec) {
    const r = { lang: currentLang(app), ...rec };
    await db.putListenLog(r);
    const i = app.listenLog.findIndex((x) => x.id === r.id);
    if (i >= 0) app.listenLog[i] = r; else app.listenLog.push(r);
    app.emit('listen');
    app.emit('streak');
    return r;
  },
  /**
   * Words tapped in a clip → review cards (kind 'listen'). Each spec goes through ai.fixRecallCard (active recall),
   * then is de-duplicated against existing cards. `clip` = { videoId, start, end, title } lets Review replay it.
   */
  async addListenCards(specs, clip = {}) {
    let fix = null;
    try { fix = (await loadAI()).fixRecallCard; } catch { /* ai.js unavailable: specs are recall-safe as built */ }
    const src = `listen:${clip.videoId || ''}:${Math.round(Number(clip.start) || 0)}`;
    const ref = clip.videoId ? { videoId: clip.videoId, start: Number(clip.start) || 0, end: Number(clip.end) || 0, title: String(clip.title || '') } : null;
    const made = [];
    for (const spec of (specs || []).filter(Boolean)) {
      const f = typeof fix === 'function' ? fix(spec) : spec;
      if (!f) continue;
      const [c] = tagLang(cardsFromAnalysis([{ ...f, kind: 'listen' }], src, app.cards.concat(made)), currentLang(app));
      if (!c) continue;
      const line = spec.line && Number.isFinite(Number(spec.line.t)) ? { t: Number(spec.line.t), lineEnd: Number(spec.line.end) || Number(spec.line.t) + 4 } : {};
      made.push({ ...c, kind: 'listen', ...(ref ? { clip: { ...ref, ...line } } : {}) });
    }
    if (made.length) {
      await db.putCards(made);
      app.cards.push(...made);
      app.emit('cards');
    }
    return made;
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
  saveTypedEntry,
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
async function saveRecording({ blob, mimeType, durationSec }, prompt, onStep = () => {}, target = null, extra = {}) {
  const createdAt = Date.now();
  const date = localDateStr(new Date(createdAt));
  const id = `${date}-${createdAt}`;
  const entry = {
    id, date, createdAt, durationSec: Math.round((Number(durationSec) || 0) * 10) / 10,
    prompt: prompt ? { ja: prompt.ja, en: prompt.en } : null, audioId: id,
    target: target ? { id: target.id, ja: target.ja, meaning: target.meaning || '' } : null,
    metrics: null, analysis: null, status: 'saved', error: null, lang: currentLang(app),
    ...(extra?.register ? { register: extra.register } : {}),
    ...(extra?.benchmark ? { benchmark: extra.benchmark } : {}), // v8: monthly benchmark recording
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
 * v8 quiet mode: save a TYPED diary entry (what the learner would have said), then analyse the text.
 * Counts for the streak when chars >= minChars (snapshotted here, from the level + seconds goal).
 */
async function saveTypedEntry(text, prompt, onStep = () => {}, target = null, extra = {}) {
  const body = String(text || '').trim();
  if (!body) throw Object.assign(new Error('Type something first.'), { code: 'empty' });
  const createdAt = Date.now();
  const date = localDateStr(new Date(createdAt));
  const id = `${date}-${createdAt}`;
  const entry = {
    id, date, createdAt, durationSec: 0, typed: true, text: body, chars: countChars(body),
    minChars: quietMinChars(app.settings.level || 'N3', app.settings.minSeconds),
    prompt: prompt ? { ja: prompt.ja, en: prompt.en } : null, audioId: null,
    target: target ? { id: target.id, ja: target.ja, meaning: target.meaning || '' } : null,
    metrics: null, analysis: null, status: 'saved', error: null, lang: currentLang(app),
    ...(extra?.register ? { register: extra.register } : {}),
  };
  onStep('save', 'active');
  await db.putEntry(entry);
  app.entries.push(entry);
  app.emit('entries');
  onStep('save', 'done');
  refreshReminder();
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
    if (entry.typed) return await analyzeTypedEntry(entry, { onStep, signal });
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
      const others = app.langEntries().filter((e) => e.id !== id);
      const analysis = await ai.analyzeEntry({
        apiKey,
        model: model || ai.DEFAULT_MODEL,
        wavBlob,
        metrics: entry.metrics,
        prompt: entry.prompt || { ja: '', en: '' },
        level: level || 'N3',
        recentMistakes: collectRecentMistakes(others, 15),
        target: entry.target || null,
        activeTargets: app.langTargets().filter((t) => t.status === 'active').map((t) => t.ja),
        register: entry.register || '',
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
      const newCards = tagLang(cardsFromAnalysis(analysis?.cards, id, app.cards), entry.lang || currentLang(app));
      if (newCards.length) {
        await db.putCards(newCards);
        app.cards.push(...newCards);
        app.emit('cards');
      }
      onStep('ai', 'done', newCards.length ? `${newCards.length} new flashcard${newCards.length > 1 ? 's' : ''}` : '');
      a11y.announce(`Feedback is ready for your diary entry.${newCards.length ? ` ${newCards.length} new flashcard${newCards.length > 1 ? 's' : ''}.` : ''}`);
      return { analysis, newCards: newCards.length };
    } catch (e) {
      const msg = friendlyAIError(e);
      await app.patchEntry(id, { status: 'error', error: msg });
      onStep('ai', 'error', msg);
      if (e?.code !== 'aborted') a11y.announce(`Analysis failed. ${msg}`);
      throw e;
    }
  } finally {
    app.inFlight.delete(id);
    app.aborts.delete(id);
    app.progress.delete(id);
    app.emit('progress', id);
  }
}

/** Typed entry -> Gemini (text path, ai.analyzeTextEntry). Mirrors the audio path's targets / cards / status handling. */
async function analyzeTypedEntry(entry, { onStep = () => {}, signal } = {}) {
  const id = entry.id;
  onStep('decode', 'skip', 'Typed entry'); onStep('measure', 'skip', 'Typed entry');
  const { apiKey, model, level } = app.settings;
  if (!apiKey) { onStep('ai', 'skip', 'No Gemini key yet'); return { needsKey: true }; }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    onStep('ai', 'skip', 'Offline — will analyze when you are back online');
    await app.patchEntry(id, { status: 'saved', error: null });
    return { offline: true };
  }
  onStep('ai', 'active');
  entry = await app.patchEntry(id, { status: 'analyzing', error: null });
  try {
    const ai = await loadAI();
    if (typeof ai.analyzeTextEntry !== 'function') throw Object.assign(new Error('This version can’t analyse typed entries yet.'), { code: 'model' });
    const analysis = await ai.analyzeTextEntry({
      apiKey, model: model || ai.DEFAULT_MODEL, text: entry.text, prompt: entry.prompt || { ja: '', en: '' }, level: level || 'N3',
      recentMistakes: collectRecentMistakes(app.langEntries().filter((e) => e.id !== id), 15), target: entry.target || null,
      activeTargets: app.langTargets().filter((t) => t.status === 'active').map((t) => t.ja), register: entry.register || '', signal,
    });
    try {
      let list = app.targets();
      if (entry.target?.id && analysis.targetCheck) list = T.applyCheck(list, entry.target.id, analysis.targetCheck, { entryId: id, date: entry.date });
      list = T.mergeSuggestions(list, analysis.nextTargets, { entryId: id });
      await app.saveTargets(list);
    } catch (err) { console.warn('targets update failed', err); }
    await app.patchEntry(id, { analysis, status: 'done', error: null });
    const newCards = tagLang(cardsFromAnalysis(analysis?.cards, id, app.cards), entry.lang || currentLang(app));
    if (newCards.length) { await db.putCards(newCards); app.cards.push(...newCards); app.emit('cards'); }
    onStep('ai', 'done', newCards.length ? `${newCards.length} new flashcard${newCards.length > 1 ? 's' : ''}` : '');
    return { analysis, newCards: newCards.length };
  } catch (e) {
    const msg = friendlyAIError(e);
    await app.patchEntry(id, { status: 'error', error: msg });
    onStep('ai', 'error', msg);
    throw e;
  }
}

// ---------- 練習 practice sessions ----------
const coded = (message, code) => Object.assign(new Error(message), { code });
const NO_KEY_MSG = 'Add a free Gemini API key in Settings to practise — feedback for every turn comes from Gemini.';

async function practiceBase() {
  const [P, ai] = await Promise.all([loadPractice(), loadAI().catch(() => null)]);
  const { apiKey, model, level } = app.settings;
  // v8 Pedagogy: feedbackStyle → practiceTurn recasts (other calls ignore it)
  return { P, base: { apiKey, model: model || ai?.DEFAULT_MODEL || undefined, level: level || 'N3', feedbackStyle: app.settings.feedbackStyle || 'notes' } };
}
function recentMistakesAll() {
  return [...collectRecentMistakes(app.langEntries(), 10), ...collectSessionMistakes(app.langSessions(), 5)];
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
  const activeTargets = app.langTargets().filter((t) => t.status === 'active').map((t) => ({ id: t.id, ja: t.ja, meaning: t.meaning || '' }));
  const prep = await P.prepareSession({ ...base, scenario, activeTargets, recentMistakes: recentMistakesAll(), signal });
  const createdAt = Date.now();
  const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o?.[k] != null).map((k) => [k, o[k]]));
  const session = {
    id: `s-${createdAt}`, date: localDateStr(new Date(createdAt)), createdAt, endedAt: null,
    scenarioId: scenario.id,
    scenario: pick(scenario, ['titleJa', 'titleEn', 'kind', 'register', 'drillType', 'userRole', 'aiRole', 'descEn']),
    prep: prep || null,
    turns: prep?.opening?.ja ? [{ role: 'ai', ja: prep.opening.ja, en: prep.opening.en || '', showEn: !!prep.showEnFirst, at: createdAt }] : [],
    summary: null, status: 'active', error: null, lang: currentLang(app),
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
        const offline = e?.code === 'network' || (typeof navigator !== 'undefined' && navigator.onLine === false);
        turns[idx] = { ...turns[idx], pending: false, error: friendlyTurnError(e), errorCode: e?.code || 'error',
          queued: offline && e?.code !== 'aborted', autoResends: (Number(turns[idx].autoResends) || 0) + (input.auto ? 1 : 0) };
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
    const activeTargets = app.langTargets().filter((t) => t.status === 'active').map((t) => ({ id: t.id, ja: t.ja, meaning: t.meaning || '' }));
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
    const newCards = tagLang(cardsFromAnalysis(summary?.cards, s.id, app.cards), s.lang || currentLang(app));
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

// ---------- v8: practice turns that failed offline are re-sent once the connection is back ----------
const turnResend = createResendQueue({
  send: (id) => sendTurn(id, { retry: true, auto: true }),
  isOnline: () => typeof navigator === 'undefined' || navigator.onLine !== false,
  onDone: (r) => { if (r.sent) toast(`Back online — sent ${r.sent} practice repl${r.sent === 1 ? 'y' : 'ies'} that were waiting.`); },
});
app.turnResend = turnResend;
function resendTurns() {
  if (!app.settings.apiKey || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  const ids = resendCandidates(app.langSessions(), { busy: app.turnBusy });
  if (ids.length) turnResend.run(ids).catch(() => {});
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
    const pending = app.langEntries() // the other language's entries wait: feedback prompts follow the study language
      .filter((e) => !e.analysis && !e.remoteAudio && ['saved', 'error', 'analyzing'].includes(e.status) && !app.inFlight.has(e.id)) // remoteAudio: synced from another device (audio stays there)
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
  checkReminder({ reminderTime: app.settings.reminderTime, reminderMorning: app.settings.reminderMorning || '', todayDone }).catch(() => {});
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
// Two hubs, each with its own bottom tabs (see util.js HUB_TABS). Settings/setup live behind the header gear.
const TAB_INFO = {
  today: { label: '今日', en: 'Today', icon: icons.today },
  practice: { label: '練習', en: 'Practice', icon: icons.practice },
  calendar: { label: '記録', en: 'Calendar', icon: icons.calendar },
  review: { label: '復習', en: 'Review', icon: icons.review },
  targets: { label: '目標', en: 'Targets', icon: icons.targets },
  mistakes: { label: '間違い', en: 'Mistakes', icon: icons.mistakes },
  trends: { label: '成長', en: 'Trends', icon: icons.trends },
  lessons: { label: '授業', en: 'Lessons', icon: icons.lessons },
  listen: { label: '聴解', en: 'Listen', icon: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8"/></svg>' },
};
const HUBS = {
  output: { label: '出力', en: 'Output' },
  learn: { label: '学習', en: 'Learn' },
};
// #/practice → menu, #/practice/<sessionId> → live chat / summary
const practiceRouter = { render: (root, a, param) => (param === 'fluency' ? import('./views/fluency.js') // v8: 4/3/2 fluency drill
  : Promise.resolve(param ? sessionView : practiceView)).then((v) => v.render(root, a, param)) };
// #/setup → js/views/setup.js (Tools agent). Loaded on demand so a missing/broken module can't stop boot.
const setupRouter = {
  async render(root, a, param) {
    let m;
    try { m = await import('./views/setup.js'); } catch (e) {
      console.warn('setup view unavailable', e);
      root.innerHTML = String(html`<header class="page-head"><div><p class="eyebrow">Setup</p><h1>Check my setup</h1></div></header>
        <div class="card"><p>The setup check couldn’t load. Check your connection and reload the app.</p>
        <a class="btn btn-secondary" href="#/settings">Back to Settings</a></div>`);
      return undefined;
    }
    return m.render(root, a, param);
  },
};
const VIEWS = {
  today: todayView, practice: practiceRouter, calendar: calendarView, entry: entryView,
  review: reviewView, targets: targetsView, mistakes: mistakesView, trends: trendsView, lessons: lessonsView, listen: listenView,
  settings: settingsView, setup: setupRouter,
  // v7: 音 Sounds minimal-pair drills (#/sounds, #/sounds/<contrast>) — loaded on demand
  sounds: { render: (root, a, param) => import('./views/sounds.js').then((m) => m.render(root, a, param)) },
  // v7: #/report → weekly "does it stick" report (js/views/report.js), loaded on demand
  report: { async render(root, a, param) { return (await import('./views/report.js')).render(root, a, param); } },
  // v8: #/benchmark → monthly benchmark (record + side-by-side comparison), js/views/benchmark.js, on demand
  benchmark: { async render(root, a, param) { return (await import('./views/benchmark.js')).render(root, a, param); } },
  // first-run welcome, help (what each part is for) and search across everything (js/views/guide.js), on demand
  welcome: { async render(root, a) { return (await import('./views/guide.js')).renderWelcome(root, a); } },
  help: { async render(root, a) { return (await import('./views/guide.js')).renderHelp(root, a); } },
  search: { async render(root, a, param) { return (await import('./views/guide.js')).renderSearch(root, a, param); } },
  // v8 Wave 3: #/exam → 模試 JLPT-style exam practice (js/views/exam.js), on demand
  exam: { async render(root, a, param) { return (await import('./views/exam.js')).render(root, a, param); } },
  // v8 Tracks: #/howsay (+ /keigo, /email) — “How do I say…?”, keigo drill, email & chat phrases; #/share/<entryId> — teacher sharing
  howsay: { async render(root, a, param) { return (await import('./views/howsay.js')).render(root, a, param); } },
  share: { async render(root, a, param) { return (await import('./views/share.js')).render(root, a, param); } },
  // もう一回: #/retell/<entryId> → tell a diary story again after its feedback (js/views/retell.js), on demand
  retell: { async render(root, a, param) { return (await import('./views/retell.js')).render(root, a, param); } },
  // v8 Korean: #/hangul (Hangul trainer: letters, batchim, sound rules), js/views/hangul.js, on demand
  hangul: { async render(root, a, param) { return (await import('./views/hangul.js')).render(root, a, param); } },
};

// Last-used tab per hub (+ last hub), kept in localStorage — per device, not exported.
const HUB_KEY = 'hn-hub-tabs';
let lastTabs = (() => { try { return JSON.parse(localStorage.getItem(HUB_KEY) || '{}') || {}; } catch { return {}; } })();
let shownHub = null;
function saveLastTabs(next) {
  if (next === lastTabs) return;
  lastTabs = next;
  try { localStorage.setItem(HUB_KEY, JSON.stringify(next)); } catch { /* private mode */ }
}
app.hubTabs = () => ({ ...lastTabs });
app.currentHub = () => shownHub;
app.switchHub = (hub) => {
  if (!HUB_TABS[hub]) return;
  const dest = `#/${hubTarget(hub, lastTabs)}`;
  if (location.hash !== dest) app.navigate(dest);
};

function renderShell() {
  const root = document.getElementById('app');
  root.innerHTML = `
    <header class="appbar" data-appbar>
      <div class="appbar-inner">
        <span class="appbar-side">
          <a class="appbar-back" href="#/today" data-appback aria-label="Back" hidden>${icons.back}</a>
          <span class="appbar-brand" data-brand aria-hidden="true" lang="ja">話</span>
        </span>
        <div class="hub-switch" role="group" aria-label="Choose a hub">
          ${Object.entries(HUBS).map(([id, h]) => `<button type="button" class="hub-btn" data-hub="${id}" aria-pressed="false">
            <span class="hub-ja" lang="ja">${h.label}</span><span class="hub-en">${h.en}</span>${id === 'learn' ? '<span class="hub-dot" data-hubdot hidden></span><span class="sr-only" data-hubdue></span>' : ''}</button>`).join('')}
        </div>
        <span class="appbar-side end">
          <a class="appbar-gear" href="#/settings" data-gear aria-label="Settings">${icons.gear}</a>
        </span>
      </div>
    </header>
    <main id="view" tabindex="-1"></main>
    <nav class="tabbar" aria-label="Main"></nav>`;
  const blockWhileRecording = (ev) => {
    if (app.isRecording && ev.target.closest('a, button')) {
      ev.preventDefault(); ev.stopPropagation();
      toast('Stop the recording first.', { kind: 'warn' });
      return true;
    }
    return false;
  };
  root.querySelector('.tabbar').addEventListener('click', blockWhileRecording);
  const bar = root.querySelector('[data-appbar]');
  bar.addEventListener('click', (ev) => {
    if (blockWhileRecording(ev)) return;
    const hb = ev.target.closest('[data-hub]');
    if (hb) app.switchHub(hb.dataset.hub);
  });
  // Arrow keys move between the two hub buttons (segmented control).
  bar.querySelector('.hub-switch').addEventListener('keydown', (ev) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return;
    const btns = [...bar.querySelectorAll('[data-hub]')];
    const i = btns.indexOf(document.activeElement);
    const j = ev.key === 'Home' ? 0 : ev.key === 'End' ? btns.length - 1 : (i + (ev.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length;
    ev.preventDefault(); btns[j].focus();
  });
  renderTabs(lastTabs.hub === 'learn' ? 'learn' : 'output');
}

/** The app's accent labels are Japanese, or Korean while studying Korean. */
const shellLabel = (ja) => (currentLang(app) === 'ko' ? KO_LABELS[ja] || ja : ja);
let shownLang = null;
/** Header labels + <html data-study-lang> for the study language (renderTabs redraws the tab bar). */
function applyShellLang() {
  const lang = currentLang(app);
  if (shownLang === lang) return;
  shownLang = lang; shownHub = null;
  document.documentElement.dataset.studyLang = lang;
  for (const b of document.querySelectorAll('.hub-btn[data-hub]')) { const t = b.querySelector('.hub-ja'); t.lang = lang; t.textContent = shellLabel(HUBS[b.dataset.hub].label); }
  const brand = document.querySelector('[data-brand]');
  if (brand) { const t = [...brand.childNodes].find((n) => n.nodeType === 3); if (t) t.data = shellLabel('話'); brand.lang = lang; }
}

function renderTabs(hub) {
  if (shownHub === hub) return;
  shownHub = hub;
  const nav = document.querySelector('.tabbar');
  if (!nav) return;
  nav.dataset.tabsHub = hub;
  nav.setAttribute('aria-label', `${HUBS[hub].en} tabs`);
  nav.innerHTML = HUB_TABS[hub].map((id) => { const t = TAB_INFO[id]; return `<a href="#/${id}" class="tab" data-tab="${id}">
      ${t.icon}<span class="tab-ja" aria-hidden="true">${shellLabel(t.label)}</span><span class="tab-en">${t.en}</span>
      ${id === 'review' ? '<span class="tab-badge" hidden></span>' : ''}</a>`; }).join('');
  updateReviewBadge();
}

/** Header + tab bar state for the current route. */
function updateChrome(view) {
  const hub = hubForView(view);
  const keepHub = shownHub || 'output';
  applyShellLang();
  if (hub || !shownHub) renderTabs(hub || keepHub);
  const tab = tabForView(view);
  if (tab) saveLastTabs(rememberTab(lastTabs, view));
  document.querySelectorAll('.tab').forEach((t) => {
    const active = t.dataset.tab === tab;
    t.classList.toggle('active', active);
    if (active) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  });
  document.querySelectorAll('.hub-btn[data-hub]').forEach((b) => {
    const on = b.dataset.hub === hub;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const utility = !hub; // settings / setup
  const back = document.querySelector('[data-appback]');
  if (back) {
    back.hidden = !utility;
    back.setAttribute('href', view === 'setup' ? '#/settings' : `#/${hubTarget(shownHub || 'output', lastTabs)}`);
    back.setAttribute('aria-label', view === 'setup' ? 'Back to Settings' : 'Back');
  }
  const brand = document.querySelector('[data-brand]');
  if (brand) brand.hidden = utility;
  const gear = document.querySelector('[data-gear]');
  if (gear) { gear.classList.toggle('active', view === 'settings' || view === 'setup'); if (view === 'settings') gear.setAttribute('aria-current', 'page'); else gear.removeAttribute('aria-current'); }
  document.body.dataset.curHub = hub || 'none';
  updateReviewBadge();
}

function updateReviewBadge() {
  const now = Date.now();
  const n = inAppDueCount(app.langCards(), app.settings, now);
  const label = n > 99 ? '99+' : String(n);
  const b = document.querySelector('.tab-badge');
  if (b) { b.hidden = n === 0; b.textContent = label; }
  // In the Output hub, a small count on 学習 tells you cards are waiting.
  const d = document.querySelector('[data-hubdot]');
  if (d) {
    d.hidden = n === 0 || shownHub === 'learn';
    d.textContent = label;
    // v8: name = visible text + a hidden "cards due" (an aria-label that drops 学習 fails label-in-name)
    const due = d.parentElement?.querySelector('[data-hubdue]');
    if (due) due.textContent = n && !d.hidden ? ` card${n === 1 ? '' : 's'} due` : '';
  }
}

let cleanup = null;
let routeSeq = 0;
let prevView = null; // v8: for a11y.afterRoute (first-run sound question after the welcome)
/** Screens whose material is Japanese (JLPT exam, minimal pairs, keigo): Korean mode opens its own instead. */
function koRedirect(view, param) {
  const p = String(param || '');
  if (view === 'sounds') return '#/hangul';
  if (view === 'exam') return '#/lessons';
  if (view === 'howsay' && p) return '#/howsay';
  return '';
}

async function route() {
  const hash = location.hash || '#/today';
  const [, name = 'today', param] = hash.match(/^#\/([a-z]+)(?:\/(.+))?/) || [];
  const view = VIEWS[name] ? name : 'today';
  if (app.isRecording && hash !== (app.recordingHash || '#/today') && !(!app.recordingHash && view === 'today')) {
    toast('Stop the recording first.', { kind: 'warn' });
    history.replaceState(null, '', app.recordingHash || '#/today');
    return;
  }
  const instead = currentLang(app) === 'ko' ? koRedirect(view, param) : '';
  if (instead) { location.replace(instead); return; } // hashchange routes again
  const seq = ++routeSeq;
  app.routeCount = (app.routeCount || 0) + 1;
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.warn(e); } }
  cleanup = null;
  // Fresh element per route so listeners that views attach to their root never leak across views.
  const prev = document.getElementById('view');
  const main = prev.cloneNode(false);
  prev.replaceWith(main);
  main.className = `view view-${view}`;
  updateChrome(view);
  try {
    const c = await VIEWS[view].render(main, app, param ? decodeURIComponent(param) : undefined);
    if (seq !== routeSeq) { if (typeof c === 'function') c(); return; }
    cleanup = c;
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="card error-card"><h2>Something went wrong</h2><p>${escapeHtml(e?.message || e)}</p></div>`;
  }
  window.scrollTo(0, 0);
  // v8: document.title "<Screen> · 話し日記" + focus moves to the new screen's heading (not on first load)
  try { a11y.afterRoute(app, view, main, { param, prevView, first: app.routeCount === 1 }); } catch (e) { console.warn('a11y route hook failed', e); }
  prevView = view;
}

// ---------- keyboard (Mac/PC): / search, ? help, Esc closes them ----------
function globalKeys(ev) {
  if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey || ev.isComposing || app.isRecording) return;
  const t = ev.target;
  if (t && (t.closest?.('input, textarea, select, [contenteditable="true"]') || t.isContentEditable)) return;
  if (document.getElementById('modal')?.open) return;
  const view = (location.hash.match(/^#\/([a-z]+)/) || [])[1] || 'today';
  if (ev.key === '/' && view !== 'search') { ev.preventDefault(); app.navigate('#/search'); }
  else if (ev.key === '?' && view !== 'help') { ev.preventDefault(); app.navigate('#/help'); }
  else if (ev.key === 'Escape' && (view === 'help' || view === 'search')) { ev.preventDefault(); if (history.length > 1) history.back(); else app.navigate('#/today'); }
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
/** Korean cards made before v41 asked to "Say it in Japanese". Only those fronts are rewritten; safe to run every start. */
async function fixKoreanCues() {
  const changed = app.cards.filter((c) => langOf(c) === 'ko' && cardCue(c.front, 'ko') !== c.front)
    .map((c) => ({ ...c, front: cardCue(c.front, 'ko'), ...(c.ankiNoteId ? { ankiDirty: true } : {}) }));
  if (!changed.length) return;
  await app.db.putCards(changed);
  const byId = new Map(changed.map((c) => [c.id, c]));
  app.cards = app.cards.map((c) => byId.get(c.id) || c);
  app.emit('cards');
}

/**
 * One-time fix for cards made before the active-recall rule: where a card's front contains its own answer,
 * blank that spot out (＿＿). Non-destructive — cards that can't be fixed automatically are left as they are.
 */
async function migrateRecallCards() {
  // v2 re-runs with a better answer detector (the Japanese at the start of the back), which catches cards v1 missed.
  if (app.settings.cardsRecallFixed2) return;
  const { fixRecallCard } = await loadAI();
  const changed = [];
  for (const c of app.cards) {
    const fixed = fixRecallCard(c);
    // Cards already in Anki are marked so the next "Send to Anki" updates them there too.
    if (fixed && fixed.front !== c.front) changed.push({ ...c, front: fixed.front, ...(c.ankiNoteId ? { ankiDirty: true } : {}) });
  }
  if (changed.length) {
    await app.db.putCards(changed);
    const byId = new Map(changed.map((c) => [c.id, c]));
    app.cards = app.cards.map((c) => byId.get(c.id) || c);
    app.emit('cards');
  }
  await app.setSetting('cardsRecallFixed2', true);
  if (changed.length) {
    const inAnki = changed.filter((c) => c.ankiDirty).length;
    app.toast(`Fixed ${changed.length} flashcard${changed.length > 1 ? 's' : ''} that showed the answer on the front.${inAnki ? ` ${inAnki} ${inAnki > 1 ? 'are' : 'is'} in Anki — Settings → Anki → Send updates them there.` : ''}`);
  }
}

/**
 * Cards whose cloze blank swallowed the whole sentence ("＿＿。(→ state desire + reason)") get a real English cue
 * from Gemini ("“I want to go to Japan because…” → 日本語?"). Runs in the background when a key is set; cards that
 * can't be fixed now are retried later (after the next card change or app start). Cards in Anki are updated there
 * on the next "Send to Anki".
 */
let cueFixRunning = false;
let cueFixTimer = 0;
const cueFixFailed = new Set();
async function fixThinCards() {
  if (cueFixRunning || !app.settings.apiKey || !navigator.onLine) return;
  cueFixRunning = true;
  try {
    const ai = await loadAI();
    if (!ai.isThinCue || !ai.writeCardCues) return;
    const thin = app.langCards().filter((c) => ai.isThinCue(c) && !cueFixFailed.has(c.id));
    for (let k = 0; k < thin.length; k += 40) {
      const batch = thin.slice(k, k + 40);
      let fronts = {};
      try {
        fronts = await ai.writeCardCues({ apiKey: app.settings.apiKey, model: app.settings.model || undefined, cards: batch });
      } catch (e) { console.warn('card cue fix skipped', e?.code || e?.message || e); return; }
      const changed = [];
      for (const c0 of batch) {
        // Merge onto the newest copy: the learner may have reviewed (or deleted) the card during the Gemini call.
        const c = app.cards.find((x) => x.id === c0.id);
        if (!c) continue;
        if (fronts[c.id]) changed.push({ ...c, front: fronts[c.id], ...(c.ankiNoteId ? { ankiDirty: true } : {}) });
        else cueFixFailed.add(c.id);
      }
      if (changed.length) {
        await app.db.putCards(changed);
        const byId = new Map(changed.map((c) => [c.id, c]));
        app.cards = app.cards.map((c) => byId.get(c.id) || c);
        app.emit('cards');
        const inAnki = changed.filter((c) => c.ankiDirty).length;
        app.toast(`Rewrote ${changed.length} flashcard${changed.length > 1 ? 's' : ''} that only showed a blank — they now give the meaning to say in ${LANGS[currentLang(app)].en}.${inAnki ? ` Send to Anki to update ${inAnki} there.` : ''}`);
      }
    }
  } finally { cueFixRunning = false; }
}
function scheduleCueFix(ms = 6000) { clearTimeout(cueFixTimer); cueFixTimer = setTimeout(() => fixThinCards().catch((e) => console.warn('card cue fix failed', e)), ms); }

async function boot() {
  bindActiveLang(() => currentLang(app)); // v8 Korean: ai.js / tts ask the study language
  renderShell();
  try { initSpeakAnswer(app); } catch (e) { console.warn('say-your-answer init failed', e); }
  try { a11y.initA11y(app); } catch (e) { console.warn('a11y init failed', e); } // v8: skip link, live region, prefs, lang tags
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
  app.on('cards', () => { if (!cueFixRunning) scheduleCueFix(); });
  // A lesson's target mastered (3 correct days) → its grammar point is mastered (feeds the language ladder).
  app.on('targets', () => {
    const upd = syncMastery(app.lessonProgress, app.targets());
    if (upd.length) app.saveProgress(upd).catch((e) => console.warn('lesson mastery sync failed', e));
  });
  app.on('entries', () => app.emit('streak'));
  app.on('sessions', () => app.emit('streak'));
  app.on('listen', () => app.emit('streak'));
  let lastTodayDone = null;
  app.on('streak', () => { const d = app.streaks().todayDone; if (d !== lastTodayDone) { lastTodayDone = d; refreshReminder(); } });
  // a confirm or sheet in the shared #modal belongs to the screen that opened it: going Back closes (cancels) it
  window.addEventListener('hashchange', () => { const m = document.getElementById('modal'); if (m?.open) { try { m.close('cancel'); } catch { /* ignore */ } } });
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', globalKeys);
  await fixKoreanCues().catch((e) => console.warn('Korean card cues not fixed', e));
  await route();
  loadAudio().catch(() => {}); // warm the cache so the record button is instant
  migrateRecallCards().catch((e) => console.warn('card recall migration skipped', e)).finally(() => scheduleCueFix(3000));
  registerSW();
  refreshReminder();
  setTimeout(runQueue, 1200);
  // Sound effects (js/sfx.js) read their on/off + volume from app.settings. Dynamic import: never blocks boot.
  import('./sfx.js').then((m) => m.bindApp?.(app)).catch((e) => console.warn('sfx unavailable', e?.message || e));
  // Paper-diary decor (js/decor.js): seasonal mark on the 話 logo, New Year greeting. Never blocks boot.
  import('./decor.js').then((m) => m.init?.(app)).catch((e) => console.warn('decor unavailable', e?.message || e));
  // Automatic folder backup (desktop Chrome/Edge, js/backup.js). Dynamic import: can never block boot.
  setTimeout(() => {
    import('./backup.js').then((m) => m.maybeAutoBackup?.(app))
      .catch((e) => console.warn('auto-backup skipped', e?.message || e));
  }, 4000);

  window.addEventListener('online', () => { app.online = true; app.emit('online', true); runQueue(); scheduleCueFix(); setTimeout(resendTurns, 600); });
  window.addEventListener('offline', () => { app.online = false; app.emit('online', false); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    refreshReminder();
    updateReviewBadge();
    runQueue();
    app.emit('visible');
  });
  app.on('settings', ({ key }) => { if (key === 'language') { route(); runQueue(); setTimeout(resendTurns, 600); scheduleCueFix(); } if (key === 'apiKey') { runQueue(); resendTurns(); } if (key === 'reminderTime' || key === 'reminderMorning') refreshReminder(); if (key === 'reviewInAnki') updateReviewBadge(); });
  setTimeout(resendTurns, 2500); // turns that failed offline in an earlier visit
}

window.addEventListener('unhandledrejection', (ev) => {
  const m = ev.reason?.message || String(ev.reason || '');
  if (ev.reason?.code === 'quota') toast(m, { kind: 'error' });
  console.error('unhandled', ev.reason);
});

window.hanashi = app; // handy for debugging
boot();
