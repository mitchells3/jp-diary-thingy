// offline-pack.js — "Get ready for offline" (a train with no signal, a flight): one tap, ideally on Wi-Fi.
//   1. saves tomorrow's lesson audio (Gemini voice) — up to OFFLINE_LINES_MAX lines a day, because the learner asked;
//      the idle prefetch on Today stays at its small cap. Device voice → nothing to download (it already works offline).
//   2. writes 2 graded reads with Gemini (if a key is set): tomorrow's "Today's read" and one more.
//   3. reports what's ready: lesson lines, reads, review cards and the diary (cards + diary always work offline).
//
// Pure parts (tomorrowSources, offlineSteps, readyLines) are node-tested; getReadyOffline() does the I/O with an
// injected-able `deps` object so a smoke test can watch it.
import { localDateStr } from './util.js';
import { prefetchTexts, runPrefetch, budgetFor, connectionIsCostly } from './daily.js';
import { dailyPlan, dayNumber } from './lessons-engine.js';

export const OFFLINE_LINES_MAX = 20;
export const OFFLINE_READS = 2;
export const OFFLINE_BUDGET_KEY = 'hanashi-tts-offline'; // localStorage: { date, n, stopped } — separate from the idle prefetch's
const arr = (x) => (Array.isArray(x) ? x : []);

export function tomorrowStr(today = localDateStr()) {
  const [y, m, d] = String(today).split('-').map(Number);
  return localDateStr(new Date(y, (m || 1) - 1, (d || 1) + 1, 12));
}

/**
 * Lesson content worth saving: what's left of today's plan first, then tomorrow's likely plan (the queues minus today's
 * items, sized like a normal day). gq/vq = lessons-engine queues ({id, point}/{id, item}); done(id) = finished today.
 */
export function tomorrowSources({ plan = null, gq = [], vq = [], minutes = 10, tomorrow = '', done = () => false } = {}) {
  const todayG = arr(plan?.grammar), todayW = arr(plan?.words);
  const inPlan = new Set([...todayG, ...todayW].map((x) => x.id));
  const next = dailyPlan({ minutes, date: tomorrow, gq: arr(gq).filter((x) => !inPlan.has(x.id)), vq: arr(vq).filter((x) => !inPlan.has(x.id)) });
  const grammar = [...todayG.filter((x) => !done(x.id)), ...next.grammar].map((x) => x.point).filter(Boolean);
  const words = [...todayW.filter((x) => !done(x.id)), ...next.words].map((x) => x.item).filter(Boolean);
  return { grammar, words, tomorrowGrammar: next.grammar.map((x) => x.point?.title || x.id), tomorrowWords: next.words.length };
}

/** Which steps can run now. -> { audio:{ok,reason}, reads:{ok,reason,want} } */
export function offlineSteps({ online = true, hasKey = false, engine = 'device', connection = null, readsReady = 0, budget = null, coolingDown = false } = {}) {
  const audio = !online ? { ok: false, reason: 'offline' } : engine !== 'gemini' ? { ok: false, reason: 'device_voice' }
    : !hasKey ? { ok: false, reason: 'no_key' } : coolingDown ? { ok: false, reason: 'cooling_down' }
    : budget && budget.left <= 0 ? { ok: false, reason: 'budget' } : { ok: true, reason: connectionIsCostly(connection) ? 'costly_connection' : '' };
  const want = Math.max(0, OFFLINE_READS - (Number(readsReady) || 0));
  const reads = !online ? { ok: false, reason: 'offline', want } : !hasKey ? { ok: false, reason: 'no_key', want }
    : !want ? { ok: false, reason: 'enough', want } : { ok: true, reason: '', want };
  return { audio, reads };
}

/** Unfinished reads that are already saved (open offline), newest first. */
export function readsReadyOffline(readings, today = localDateStr()) {
  return arr(readings).filter((r) => r && !r.finishedAt && ((r.daily && r.daily >= today) || r.offline))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

/** The "ready offline" list the learner sees. */
export function readyLines({ lines = 0, linesTotal = 0, engine = 'device', reads = 0, cards = 0, hasKey = false } = {}) {
  const out = [];
  out.push({ id: 'diary', ok: true, text: 'Diary — record now; feedback arrives when you’re back online' });
  out.push({ id: 'cards', ok: true, text: `${cards} review card${cards === 1 ? '' : 's'}${cards ? ' (device voice plays them)' : ''}` });
  if (engine !== 'gemini') out.push({ id: 'lesson', ok: true, text: 'Lessons — your device voice reads them offline' });
  else out.push({ id: 'lesson', ok: lines > 0 && lines >= linesTotal, text: linesTotal ? `Lesson audio: ${lines} of ${linesTotal} lines saved${lines < linesTotal ? ' (the rest use your device voice)' : ''}` : 'Lesson audio: nothing to save' });
  out.push({ id: 'reads', ok: reads > 0, text: reads ? `${reads} graded read${reads === 1 ? '' : 's'} saved` : hasKey ? 'No reads saved yet' : 'Reads need a Gemini key' });
  out.push({ id: 'listen', ok: false, text: 'Listening clips need internet (YouTube)' });
  return out;
}

const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

/** Lines for the lesson audio, and how many are already saved. */
async function lessonLines(app, tts) {
  let d = null;
  try { d = await (await import('./views/lessons.js')).lessonData(app); } catch (e) { console.warn('offline: lesson data', e?.message || e); }
  if (!d?.content) return { texts: [], saved: 0, src: null };
  const today = localDateStr();
  const done = (id) => (app.getProgress?.(id)?.doneDates || []).includes(today);
  const src = tomorrowSources({ plan: d.plan, gq: d.gq, vq: d.vq, minutes: Number(app.settings.lessonMinutes) || 10, tomorrow: tomorrowStr(today), done });
  const texts = prefetchTexts({ grammar: src.grammar, words: src.words, max: OFFLINE_LINES_MAX });
  const rate = Number(app.settings.ttsRate) || 0.95;
  let saved = 0;
  if (tts.isSpeechSaved) for (const t of texts) if (await tts.isSpeechSaved(t, { rate })) saved++;
  return { texts, saved, src };
}

/** What's ready right now (no network). */
export async function offlineStatus(app) {
  const tts = await import('./tts.js');
  const { texts, saved } = await lessonLines(app, tts);
  const cards = (app.reviewCards ? app.reviewCards() : app.langCards()).length;
  return readyLines({ lines: saved, linesTotal: texts.length, engine: tts.activeEngine(), reads: readsReadyOffline(app.langReadings()).length, cards, hasKey: !!app.settings.apiKey });
}

/**
 * Do it. onProgress({ phase:'audio'|'reads'|'done', done, total, text }) · signal (AbortSignal) stops between steps.
 * -> { audio:{generated,cached,errors,stopped,skipped?}, reads:{made,errors,skipped?}, lines:[readyLines] }
 */
export async function getReadyOffline(app, { onProgress = () => {}, signal = null, gapMs = 400 } = {}) {
  const tts = await import('./tts.js');
  const today = localDateStr();
  const online = navigator.onLine !== false;
  const budget = budgetFor(lsGet(OFFLINE_BUDGET_KEY), today, OFFLINE_LINES_MAX);
  const readsReady = readsReadyOffline(app.langReadings(), today).length;
  const steps = offlineSteps({ online, hasKey: !!app.settings.apiKey, engine: tts.activeEngine(), connection: navigator.connection || null,
    readsReady, budget, coolingDown: await tts.ttsCoolingDown() });
  const res = { audio: { generated: 0, cached: 0, errors: 0, stopped: false }, reads: { made: 0, errors: 0 }, steps };
  const { texts } = await lessonLines(app, tts);
  const rate = Number(app.settings.ttsRate) || 0.95;
  if (steps.audio.ok && texts.length) {
    let n = 0;
    const r = await runPrefetch({ texts, budget, max: OFFLINE_LINES_MAX,
      shouldContinue: () => !signal?.aborted && !app.isRecording && navigator.onLine !== false,
      fetchOne: async (t) => {
        const out = await tts.prefetchSpeechQueued(t, { rate });
        n++; try { onProgress({ phase: 'audio', done: n, total: texts.length, text: t }); } catch { /* */ }
        if (out === 'generated' && gapMs) await new Promise((ok) => setTimeout(ok, gapMs));
        return out;
      },
      onBudget: (b) => lsSet(OFFLINE_BUDGET_KEY, { date: b.date, n: b.n, stopped: b.stopped }) });
    Object.assign(res.audio, r);
  } else res.audio.skipped = steps.audio.reason || (texts.length ? '' : 'nothing');
  if (steps.reads.ok && !signal?.aborted) {
    const { generateRead, dailyKind } = await import('./views/read.js');
    const tomorrow = tomorrowStr(today);
    const hasTomorrow = app.langReadings().some((r) => r.daily === tomorrow);
    for (let i = 0; i < steps.reads.want && !signal?.aborted; i++) {
      try { onProgress({ phase: 'reads', done: i, total: steps.reads.want }); } catch { /* */ }
      const forTomorrow = i === 0 && !hasTomorrow;
      const kinds = ['story', 'diary', 'dialogue', 'notice', 'message'];
      const kind = forTomorrow ? dailyKind(tomorrow) : kinds[(dayNumber(today) + i + 2) % kinds.length];
      try { await generateRead(app, { kind, length: 'short', daily: forTomorrow ? tomorrow : null, offline: true, signal }); res.reads.made++; }
      catch (e) { res.reads.errors++; console.warn('offline read failed', e?.code || '', e?.message || e); if (['rate_limit', 'auth', 'network', 'aborted'].includes(e?.code)) break; }
    }
  } else res.reads.skipped = steps.reads.reason;
  try { await app.setSetting('offlineReadyAt', Date.now()); } catch { /* */ }
  res.lines = await offlineStatus(app);
  try { onProgress({ phase: 'done', done: 1, total: 1 }); } catch { /* */ }
  return res;
}

/** Plain-English note for a skipped step. */
export function skipReason(reason) {
  return ({ offline: 'You’re offline right now.', device_voice: 'You use the device voice — lessons already play offline.', no_key: 'Needs a Gemini key.',
    cooling_down: 'Gemini’s free voice limit is used up for now — try later.', budget: `Already saved ${OFFLINE_LINES_MAX} lines today (free voice quota).`,
    enough: 'Reads already saved.', nothing: 'No lesson lines to save.' })[reason] || '';
}

/** Android Chrome reports Wi-Fi; elsewhere we don't know (so the automatic run never fires there). */
export const onWifi = (conn) => !!conn && conn.type === 'wifi' && !connectionIsCostly(conn);
