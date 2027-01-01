// daily.js — the "Today" checklist (one daily flow) + idle TTS prefetch planning. PURE (no DOM, no DB); node-testable.
//
//   dailyItems(input)        → the day's checklist rows, in order:
//                              1 diary (the core habit) · 2 today's lesson · 3 review due cards · 4 one clip or a read ·
//                              5 optional: mixed review or a sounds drill
//   nextItem(items)          → the first unfinished required row (then the optional one), or null
//   dailySummary(items)      → { done, total, allDone, next }
//   prefetchTexts(input)     → the Gemini-voice lines worth saving ahead for today's (or the next) lesson
//   prefetchAllowed(input)   → may we prefetch now? (online, key, Gemini voice, not saveData/metered/2g, budget left)
//   runPrefetch(input)       → sequential, budgeted prefetch with an injected fetchOne (stops on 429)
//
// Row: { id, label, ja, state:'done'|'todo'|'partial'|'skipped'|'na', detail, minutes, href, optional, canSkip }
//   'na' = nothing to do today (no plan / no cards due); it counts as finished but not as done.
import { localDateStr } from './util.js';
import { activeLang } from './lang.js';
import { REVIEW_BATCH } from './guide.js';

export const DAILY_ORDER = ['diary', 'lesson', 'review', 'input', 'extra'];
// Gemini's free voice (TTS) allowance is small, so prefetch stays modest: it shouldn't use up what lessons need live.
export const PREFETCH_MAX_PER_DAY = 6;
export const LONG_VIDEO_SEC = 20 * 60;
const SEC_PER_CARD = 8;

const arr = (x) => (Array.isArray(x) ? x : []);
const dateOf = (ms) => (Number(ms) ? localDateStr(new Date(Number(ms))) : '');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
// 'later' = not part of today's time box (a 5- or 15-minute day): finished for the count, offered as a bonus
const FINISHED = new Set(['done', 'skipped', 'na', 'later']);
export const isFinished = (it) => FINISHED.has(it?.state);

/** Is `id` done today by its progress record's doneDates? */
function doneToday(progressById, id, date) {
  return arr(progressById.get(id)?.doneDates).includes(date);
}

/**
 * The day's checklist.
 * @param {object} o
 *  date, minSeconds, entries (current language), plan ({ grammar:[{id,title}], words:[{id}], estMinutes }|null),
 *  progress (lesson progress records), cards, now, listenLog, readings, pronStats (settings.pronStats),
 *  mixedAvailable (learned patterns > 0), skip (string[] of row ids skipped today), hasKey, online, nextGrammarId,
 *  quiet (quiet mode today: the diary may be typed), quietChars (its minimum). `cards` should already be the in-app review set
 *  (reviewableCards — "Review in Anki" hides cards already in Anki).
 */
export function dailyItems({
  date = localDateStr(), minSeconds = 60, entries = [], plan = null, progress = [], cards = [], now = Date.now(),
  listenLog = [], readings = [], pronStats = null, mixedAvailable = false, skip = [], hasKey = true, online = true,
  quiet = false, quietChars = 0, budget = null, sessions = [], watchLeft = 0,
} = {}) {
  const ko = activeLang() === 'ko'; // Korean mode: the Hangul trainer stands in for the Japanese sound drills
  const min = Number(minSeconds) || 60;
  const bp = budgetPlan(budget); // v8 time box (null = the classic full day)
  const skipped = new Set(arr(skip));
  const progressById = new Map(arr(progress).filter((p) => p && p.id).map((p) => [p.id, p]));
  const items = [];

  // 1 · diary
  const todays = arr(entries).filter((e) => e && e.date === date && !e.pseudo);
  const spoken = todays.filter((e) => !e.typed), typed = todays.filter((e) => e.typed);
  const best = spoken.reduce((m, e) => Math.max(m, Number(e.durationSec) || 0), 0);
  const bestChars = typed.reduce((m, e) => Math.max(m, Number(e.chars) || 0), 0);
  const diaryDone = todays.some((e) => entryCounts(e, min));
  const qMin = Number(quietChars) || 0;
  items.push({
    id: 'diary', label: 'Diary entry', ja: '日記', optional: false, canSkip: false, href: '#/today',
    state: diaryDone ? 'done' : todays.length ? 'partial' : 'todo',
    minutes: quiet ? 3 : Math.max(2, Math.ceil(min / 60) + 1),
    detail: diaryDone ? (todays.length > 1 ? `${todays.length} entries` : typed.length && !spoken.some((e) => entryCounts(e, min)) ? 'Written (quiet mode)' : 'Recorded')
      : quiet && typed.length ? `${Math.max(1, (Number(typed[0].minChars) || qMin) - bestChars)} more characters for the streak`
      : spoken.length ? `${Math.ceil((min - best))} s more for the streak`
      : quiet ? `Type ${qMin || 60}+ characters about today’s prompt` : `Speak ${min >= 60 ? `${Math.round(min / 60)} min` : `${min} s`} about today’s prompt`,
  });

  // 2 · today's lesson
  let g = arr(plan?.grammar), w = arr(plan?.words);
  const shortLesson = bp.lesson === 'short' && g.length + (w.length ? 1 : 0) > 1;
  if (shortLesson) { // a 15-minute day: just one part — the first grammar point (or the word set if there's no grammar)
    const gOpen = g.filter((x) => !doneToday(progressById, x.id, date));
    const wOpen = w.filter((x) => !doneToday(progressById, x.id, date));
    const partDone = (g.length && g.length > gOpen.length) || (w.length && !wOpen.length);
    if (partDone) { g = g.filter((x) => doneToday(progressById, x.id, date)); w = wOpen.length ? [] : w; }
    else if (g.length) { g = [g[0]]; w = []; }
  }
  if (bp.lesson === 'off' && plan && (g.length || w.length)) {
    const allDoneL = g.every((x) => doneToday(progressById, x.id, date)) && w.every((x) => doneToday(progressById, x.id, date));
    items.push({ id: 'lesson', label: 'Today’s lesson', ja: '授業', optional: false, canSkip: false, href: g[0] ? `#/lessons/grammar/${encodeURIComponent(g[0].id)}` : '#/lessons',
      state: allDoneL ? 'done' : 'later', minutes: allDoneL ? 0 : Math.max(3, Number(plan.estMinutes) || 10),
      detail: allDoneL ? 'Finished' : `Not on a ${bp.minutes}-minute day — any time you have more`, grammarTitle: g[0]?.title || '' });
  } else if (!plan || (!g.length && !w.length)) {
    items.push({ id: 'lesson', label: 'Today’s lesson', ja: '授業', optional: false, canSkip: true, href: '#/lessons',
      state: skipped.has('lesson') ? 'skipped' : 'na', minutes: 0, detail: plan ? 'Nothing planned' : 'No lesson today' });
  } else {
    const gLeft = g.filter((x) => !doneToday(progressById, x.id, date));
    const wLeft = w.filter((x) => !doneToday(progressById, x.id, date));
    const total = g.length + (w.length ? 1 : 0);
    const left = gLeft.length + (wLeft.length ? 1 : 0);
    const est = shortLesson ? lessonMinutesFor(g.length, w.length) : Number(plan.estMinutes) || 10;
    const what = [gLeft.length ? (gLeft[0].title || 'grammar') + (gLeft.length > 1 ? ` +${gLeft.length - 1}` : '') : '',
      wLeft.length ? plural(wLeft.length, 'word') : ''].filter(Boolean).join(' · ');
    items.push({
      id: 'lesson', label: 'Today’s lesson', ja: '授業', optional: false, canSkip: true,
      href: gLeft[0] ? `#/lessons/grammar/${encodeURIComponent(gLeft[0].id)}` : wLeft.length ? '#/lessons/words' : '#/lessons',
      state: !left ? 'done' : skipped.has('lesson') ? 'skipped' : left < total ? 'partial' : 'todo',
      minutes: left ? Math.max(2, Math.round((est * left) / total)) : 0,
      detail: !left ? (shortLesson ? 'Finished (short lesson)' : 'Finished') : shortLesson ? `${what} · short lesson` : what, grammarTitle: gLeft[0]?.title || '',
      ...(shortLesson ? { short: true } : {}),
    });
  }

  // 3 · review due cards
  // A backlog counts as done for the day after one full round (REVIEW_BATCH cards): the rest wait, no guilt.
  const due = arr(cards).filter((c) => (Number(c?.due) || 0) <= now).length;
  const reviewedToday = arr(cards).filter((c) => dateOf(c?.lastReviewed) === date).length;
  const ROUND = bp.round;
  const roundDone = due > 0 && reviewedToday >= ROUND;
  const roundLeft = Math.max(0, Math.min(due, ROUND - reviewedToday));
  items.push({
    id: 'review', label: 'Review cards', ja: '復習', optional: false, canSkip: true, href: '#/review',
    state: roundDone ? 'done' : due ? (skipped.has('review') ? 'skipped' : reviewedToday ? 'partial' : 'todo') : reviewedToday ? 'done' : 'na',
    minutes: due && !roundDone ? Math.max(1, Math.round((roundLeft * SEC_PER_CARD) / 60)) : 0,
    detail: roundDone ? `${plural(reviewedToday, 'card')} reviewed · ${due} can wait`
      : due > ROUND ? `${ROUND - Math.min(reviewedToday, ROUND)} of ${due} due today${bp.minutes && ROUND < REVIEW_BATCH ? ' (the rest can wait)' : ''}` : due ? `${plural(due, 'card')} due` : reviewedToday ? `${plural(reviewedToday, 'card')} reviewed` : 'Nothing due',
    left: due,
  });

  // 4 · one listening clip or a read
  const listened = arr(listenLog).some((r) => (r?.date || dateOf(r?.at)) === date);
  const read = arr(readings).some((r) => (Array.isArray(r?.finishedDates) ? r.finishedDates : [r?.finishedDate]).includes(date));
  const inputDone = listened || read;
  const inputLater = !bp.input && !inputDone;
  items.push({
    id: 'input', label: 'Listen or read', ja: '聴解', optional: false, canSkip: !inputLater,
    href: online ? '#/listen' : '#/listen/read',
    state: inputDone ? 'done' : inputLater ? 'later' : skipped.has('input') ? 'skipped' : 'todo',
    minutes: inputDone ? 0 : 5,
    detail: listened ? 'Clip finished' : read ? 'Read finished' : inputLater ? `Not on a ${bp.minutes}-minute day`
      : !hasKey ? 'Needs a Gemini key' : !online ? 'Offline — saved reads only' : 'One native clip or a short read',
  });

  // 5 · optional: mixed review / sounds
  const mixedDone = arr(progress).some((p) => arr(p?.mixedDates).includes(date));
  const soundsDone = !!pronStats && typeof pronStats === 'object'
    && Object.values(pronStats).some((s) => arr(s?.history).some((h) => h?.date === date));
  const practiced = bp.practice && arr(sessions).some((x) => x && x.date === date && arr(x.turns).some((t) => t?.role === 'user' && !t.error));
  const extraDone = mixedDone || soundsDone || practiced;
  const extraLater = !bp.extra && !extraDone;
  items.push({
    id: 'extra', label: bp.practice ? 'Practice, fluency or mixed' : mixedAvailable ? `Mixed review or ${ko ? 'Hangul' : 'sounds'}` : ko ? 'Hangul trainer' : 'Sound drill', ja: 'おまけ', optional: true, canSkip: !extraLater,
    href: bp.practice ? '#/practice' : mixedAvailable ? '#/lessons/mixed' : ko ? '#/hangul' : '#/sounds',
    state: extraDone ? 'done' : extraLater ? 'later' : skipped.has('extra') ? 'skipped' : 'todo',
    minutes: extraDone ? 0 : bp.practice ? 8 : 3,
    detail: practiced ? 'Practice done' : mixedDone ? 'Mixed review done' : soundsDone ? 'Sound drill done'
      : extraLater ? `Not on a ${bp.minutes}-minute day` : bp.practice ? `Optional · a short talk, a 4/3/2 fluency round${Number(watchLeft) > 0 ? `, or just-watch (${Math.round(watchLeft)} min left this week)` : ', or mixed review'}` : 'Optional · 3 min',
  });
  return items;
}

/** First unfinished required row, else the optional one if it's still open, else null. */
export function nextItem(items) {
  const open = arr(items).filter((it) => !isFinished(it));
  return open.find((it) => !it.optional) || open.find((it) => it.optional)
    || arr(items).find((it) => it.state === 'later' && !it.optional) || null; // time-boxed day done: "more if you like"
}

/** { done, total, allDone, next, minutesLeft } — required rows only for the counts ('na' rows don't count). */
export function dailySummary(items) {
  const req = arr(items).filter((it) => !it.optional && it.state !== 'na' && it.state !== 'later');
  const done = req.filter((it) => it.state === 'done').length;
  const allDone = arr(items).filter((it) => !it.optional).every(isFinished);
  const next = nextItem(items);
  const minutesLeft = arr(items).filter((it) => !it.optional && !isFinished(it)).reduce((n, it) => n + (Number(it.minutes) || 0), 0);
  return { done, total: req.length, allDone, next, minutesLeft };
}

// ---------------------------------------------------------------------------------------------------------------
// v8 time box: "How long today?" 5 / 15 / 30+ minutes
// ---------------------------------------------------------------------------------------------------------------
export const BUDGETS = [5, 15, 30];
/**
 * What a day of `minutes` holds (null/unknown = the classic full day):
 *  5  → diary + ≤10 review cards (that's a done day) · 15 → + a short lesson, ≤20 cards · 30+ → + listen/read, all
 *  25 cards, optional practice/fluency.
 */
export function budgetPlan(minutes) {
  const m = Number(minutes);
  if (m === 5) return { minutes: 5, round: 10, lesson: 'off', input: false, extra: false, practice: false };
  if (m === 15) return { minutes: 15, round: 20, lesson: 'short', input: false, extra: false, practice: false };
  if (m >= 30) return { minutes: 30, round: REVIEW_BATCH, lesson: 'full', input: true, extra: true, practice: true };
  return { minutes: 0, round: REVIEW_BATCH, lesson: 'full', input: true, extra: true, practice: false };
}
/**
 * The default for a day from the lesson-length setting: a 5-minute lesson → a 5-minute day; otherwise the full day
 * (diary + lesson + review + listen/read is ≈ 20–25 min with a 10-minute lesson, so "15" would hide work the learner planned).
 */
export function defaultBudget(lessonMinutes = 10) {
  return (Number(lessonMinutes) || 10) <= 5 ? 5 : 30;
}
/** Today's budget: settings.dayBudget { date, minutes } if set today, else the default. */
export function budgetToday(settings, date = localDateStr()) {
  const b = settings?.dayBudget;
  if (b && b.date === date && BUDGETS.includes(Number(b.minutes))) return Number(b.minutes);
  return defaultBudget(settings?.lessonMinutes);
}
export function setBudget(minutes, date = localDateStr()) {
  const m = Number(minutes);
  return { date, minutes: BUDGETS.includes(m) ? m : 15 };
}
/** Review round size today (the Review screen's "Review N now"). */
export function reviewRoundToday(settings, date = localDateStr()) { return budgetPlan(budgetToday(settings, date)).round; }
/** Honest lesson estimate for a part of a plan (same formula as lessons-engine estimateMinutes). */
export function lessonMinutesFor(nGrammar, nWords) {
  return Math.max(nGrammar || nWords ? 3 : 0, Math.round(nGrammar * 6 + nWords * 0.7));
}
/** Estimated minutes for the whole required day (done rows count 0) — shown next to the chips. */
export function dayEstimate(items) {
  return arr(items).filter((it) => !it.optional && !isFinished(it)).reduce((n, it) => n + (Number(it.minutes) || 0), 0);
}

/** settings.dailySkip { date, ids } → today's skipped ids. */
export function skippedToday(dailySkip, date = localDateStr()) {
  return dailySkip && dailySkip.date === date ? arr(dailySkip.ids).filter((x) => typeof x === 'string') : [];
}
/** Toggle a row's skip for today → the new settings.dailySkip value. */
export function toggleSkip(dailySkip, id, date = localDateStr()) {
  const ids = new Set(skippedToday(dailySkip, date));
  if (ids.has(id)) ids.delete(id); else ids.add(id);
  return { date, ids: [...ids] };
}

// ---------------------------------------------------------------------------------------------------------------
// Prefetch (Gemini voice audio for the lesson lines the learner will tap)
// ---------------------------------------------------------------------------------------------------------------

/**
 * Lines to pre-generate, most useful first, de-duplicated, ≤ max. Story is generated live (not here).
 *  grammar: point objects (examples[{ja}], sayPrompts[{ja}]) · words: vocab items ({ word, hear:{ja}, example:{ja} })
 * Order: each grammar point's examples, then its first say prompt; then each word; then word example sentences.
 */
export function prefetchTexts({ grammar = [], words = [], max = 40 } = {}) {
  const out = [], seen = new Set();
  const add = (t) => {
    const s = String(t || '').trim();
    if (!s || s.length > 300 || seen.has(s) || !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/.test(s)) return;
    seen.add(s); out.push(s);
  };
  for (const p of arr(grammar)) {
    for (const e of arr(p?.examples)) add(e?.ja);
    add(arr(p?.sayPrompts)[0]?.ja);
  }
  for (const it of arr(words)) add(it?.hear?.ja && String(it.hear.ja).includes(it.word) ? it.hear.ja : it?.word);
  for (const it of arr(words)) { add(it?.example?.ja); add(it?.hear?.ja); }
  return out.slice(0, max);
}

/** navigator.connection says data is precious? (saveData, metered, 2g) */
export function connectionIsCostly(conn) {
  if (!conn || typeof conn !== 'object') return false;
  return conn.saveData === true || conn.metered === true || /(^|-)2g$/.test(String(conn.effectiveType || ''));
}

/** Per-day prefetch budget record (kept in localStorage by the caller): { date, n, stopped }. */
export function budgetFor(state, date = localDateStr(), max = PREFETCH_MAX_PER_DAY) {
  const s = state && state.date === date ? state : { date, n: 0, stopped: false };
  return { date, n: Number(s.n) || 0, stopped: !!s.stopped, left: s.stopped ? 0 : Math.max(0, max - (Number(s.n) || 0)) };
}

/** May we prefetch now? -> { ok, reason } */
export function prefetchAllowed({ online = true, hasKey = false, engine = 'device', connection = null, budget = null, coolingDown = false } = {}) {
  if (!online) return { ok: false, reason: 'offline' };
  if (!hasKey) return { ok: false, reason: 'no_key' };
  if (engine !== 'gemini') return { ok: false, reason: 'device_voice' };
  if (connectionIsCostly(connection)) return { ok: false, reason: 'costly_connection' };
  if (coolingDown) return { ok: false, reason: 'cooling_down' };
  if (budget && budget.left <= 0) return { ok: false, reason: budget.stopped ? 'stopped' : 'budget' };
  return { ok: true, reason: '' };
}

/**
 * Sequential prefetch. fetchOne(text) → 'cached' | 'generated' | 'rate_limit' | 'error' | 'skipped'.
 * Only 'generated' / 'error' spend budget (a request was made); 'rate_limit' stops for the day.
 * shouldContinue() is checked before each request (page hidden, recording started, view left…).
 * -> { generated, cached, errors, stopped, budget }
 */
export async function runPrefetch({ texts = [], fetchOne, budget, max = PREFETCH_MAX_PER_DAY, shouldContinue = () => true, onBudget = () => {} } = {}) {
  let b = { ...(budget || budgetFor(null, localDateStr(), max)) };
  const res = { generated: 0, cached: 0, errors: 0, stopped: false };
  let errorsInRow = 0;
  for (const t of arr(texts)) {
    if (b.stopped || b.n >= max) break;
    if (!shouldContinue()) break;
    let r;
    try { r = await fetchOne(t); } catch (e) { r = e?.code === 'rate_limit' || e?.status === 429 ? 'rate_limit' : 'error'; }
    if (r === 'cached' || r === 'skipped') { res.cached += r === 'cached' ? 1 : 0; continue; }
    if (r === 'rate_limit') { b = { ...b, n: b.n + 1, stopped: true }; res.stopped = true; onBudget(b); break; }
    b = { ...b, n: b.n + 1 };
    if (r === 'generated') { res.generated++; errorsInRow = 0; } else { res.errors++; errorsInRow++; }
    onBudget(b);
    if (errorsInRow >= 2) { b = { ...b, stopped: true }; res.stopped = true; onBudget(b); break; } // something's wrong: try again tomorrow
  }
  return { ...res, budget: { ...b, left: b.stopped ? 0 : Math.max(0, max - b.n) } };
}

// ---------------------------------------------------------------------------------------------------------------
// v8 daily fixes (pure): "Review in Anki", quiet mode, practice-turn resend queue, review-card speech
// ---------------------------------------------------------------------------------------------------------------

/** A card that already lives in Anki (sent through AnkiConnect, or exported to an Anki import file). */
export const isInAnki = (c) => !!(c && (c.ankiNoteId || c.ankiExportedAt));
/** settings.reviewInAnki → are Anki cards hidden from in-app Review? (default off) */
export const ankiReviewOn = (settings) => settings?.reviewInAnki === true;
/** Cards the in-app Review should schedule: with "Review in Anki" on, cards already in Anki drop out. */
export function reviewableCards(cards, settings) {
  const list = arr(cards).filter(Boolean);
  return ankiReviewOn(settings) ? list.filter((c) => !isInAnki(c)) : list;
}
/** Due count for the in-app Review (badges, Today row). */
export function inAppDueCount(cards, settings, now = Date.now()) {
  return reviewableCards(cards, settings).filter((c) => (Number(c?.due) || 0) <= now).length;
}
/** Show the one-time "review these in Anki?" prompt after a send/export that put cards into Anki? */
export function shouldAskAnkiReview(settings, sentCount) {
  return Number(sentCount) > 0 && !ankiReviewOn(settings) && !settings?.reviewInAnkiAsked;
}

// ---------- quiet mode: a typed (or "mouthed") diary entry ----------
/** Minimum characters per JLPT level for a 60-second goal (≈ what a learner writes in that time, roughly). */
export const QUIET_CHARS_BY_LEVEL = { N5: 30, N4: 45, N3: 60, N2: 80, N1: 100 };
/** Characters a typed entry needs to count, scaled by the seconds goal (0.5×–2×), from the level (default N3). */
export function quietMinChars(level = 'N3', minSeconds = 60) {
  const base = QUIET_CHARS_BY_LEVEL[String(level || '').toUpperCase()] || QUIET_CHARS_BY_LEVEL.N3;
  const k = Math.max(0.5, Math.min(2, (Number(minSeconds) || 60) / 60));
  return Math.max(10, Math.round((base * k) / 5) * 5);
}
/** Countable characters: no spaces, punctuation or symbols (。、！？「」… don't pad the count). */
export function countChars(text) {
  return [...String(text || '').replace(/[\s\p{P}\p{S}]/gu, '')].length;
}
/** Quiet mode is per day: settings.quietMode = { date, on }. */
export function quietOn(settings, date = localDateStr()) {
  const q = settings?.quietMode;
  return !!(q && q.on && q.date === date);
}
export function setQuiet(on, date = localDateStr()) { return { date, on: !!on }; }
/** Does an entry count for its day? Spoken: durationSec ≥ minSeconds. Typed: chars ≥ the minChars saved with it. */
export function entryCounts(e, minSeconds = 60) {
  if (!e) return false;
  if (e.typed) return Number(e.chars) >= (Number(e.minChars) || quietMinChars('N3', minSeconds));
  return Number(e.durationSec) >= (Number(minSeconds) || 60);
}

// ---------- practice turns: auto-resend when back online ----------
export const RESEND_CODES = ['network', 'offline'];
export const RESEND_MAX = 2; // automatic tries per turn; after that the learner taps Retry
/** Sessions whose last user turn failed for lack of a connection (and wasn't already auto-retried too often). */
export function resendCandidates(sessions, { busy = new Set(), max = RESEND_MAX } = {}) {
  const out = [];
  for (const s of arr(sessions)) {
    if (!s || s.status !== 'active' || busy.has?.(s.id)) continue;
    const t = arr(s.turns)[arr(s.turns).length - 1];
    if (!t || t.role !== 'user' || t.pending || !t.error) continue;
    if (!(t.queued || RESEND_CODES.includes(t.errorCode))) continue;
    if ((Number(t.autoResends) || 0) >= max) continue;
    out.push(s.id);
  }
  return out;
}
/**
 * One queue for the whole app: run(ids) resends each id once, sequentially; overlapping run() calls and ids that are
 * already in flight are ignored (never double-sends). send(id) → resolves/rejects; isOnline() is checked before each.
 */
export function createResendQueue({ send, isOnline = () => true, onDone = () => {}, gapMs = 800, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const inFlight = new Set();
  let running = false;
  return {
    get running() { return running; },
    has: (id) => inFlight.has(id),
    async run(ids) {
      if (running) return { sent: 0, failed: 0, skipped: arr(ids).length };
      running = true;
      const res = { sent: 0, failed: 0, skipped: 0 };
      try {
        for (const id of arr(ids)) {
          if (inFlight.has(id)) { res.skipped++; continue; }
          if (!isOnline()) break;
          inFlight.add(id);
          try { await send(id); res.sent++; } catch (e) { res.failed++; if (e?.code === 'rate_limit' || e?.code === 'auth') break; } finally { inFlight.delete(id); }
          if (gapMs) await sleep(gapMs);
        }
      } finally { running = false; }
      try { onDone(res); } catch { /* */ }
      return res;
    },
  };
}

// ---------- review cards: what the play button says ----------
const JA_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/;
const firstJa = (s) => {
  for (const line of String(s || '').split('\n')) {
    const t = line.split(/\s[—–]\s/)[0].trim();
    if (JA_RE.test(t)) return t;
  }
  return '';
};
/**
 * { front, back, sayIt } — the Japanese to play on each side ('' = no button).
 * say-it cards (English cue → say the Japanese) and cloze fronts (＿＿) never play the front before the reveal:
 * `front` is then '' (the answer's button on the back is the one to tap after the reveal).
 */
export function cardSpeech(card) {
  const front = String(card?.front || ''), back = String(card?.back || '');
  const backJa = card?.kind === 'listen' ? (String(card?.audioText || '').trim() || firstJa(back)) : firstJa(back);
  const cloze = /[＿_]{2,}/.test(front);
  const fJa = cloze ? '' : firstJa(front);
  const sayIt = !fJa || /(日本語|한국어)\s*[?？]/.test(front);
  return { front: sayIt || cloze ? '' : fJa, back: backJa, sayIt: sayIt || cloze };
}

// ---------- listening clips: resume mid-way (state kept per clip in localStorage by listen-player.js) ----------
export const CLIP_RESUME_MAX = 12;
export const CLIP_RESUME_DAYS = 21;
/** Snapshot of a clip player's progress worth restoring (steps 1–5 only; plain JSON). */
export function clipSnapshot(st, meta = {}, now = Date.now()) {
  const step = Number(st?.step) || 0;
  if (step < 1 || step > 5 || st?.finished) return null;
  const d = st.dict || {}, sh = st.shadow || {};
  return {
    step, heard: !!st.heard, gistOpen: !!st.gistOpen, gist: st.gist ?? null, detail: arr(st.detail).slice(0, 10),
    dict: { typed: String(d.typed || '').slice(0, 2000), result: d.result ?? null, firstScore: d.firstScore ?? null,
      firstMissed: d.firstMissed ?? null, gaveUp: !!d.gaveUp },
    shadow: { typed: String(sh.typed || '').slice(0, 2000), result: sh.result ?? null },
    added: [...(st.added instanceof Set ? st.added : arr(st.added))].slice(0, 50), cards: Number(st.cards) || 0,
    videoId: String(meta.videoId || ''), windowStart: Number(meta.windowStart) || 0, title: String(meta.title || '').slice(0, 120), at: now,
  };
}
/** map (object key → snapshot) with `key` set (or removed when snap is null), pruned to the newest CLIP_RESUME_MAX. */
export function putClipResume(map, key, snap, now = Date.now()) {
  const out = {};
  const cutoff = now - CLIP_RESUME_DAYS * 86400000;
  for (const [k, v] of Object.entries(map && typeof map === 'object' ? map : {})) if (v && Number(v.at) >= cutoff && k !== key) out[k] = v;
  if (snap) out[key] = snap;
  const keys = Object.keys(out).sort((a, b) => out[b].at - out[a].at);
  for (const k of keys.slice(CLIP_RESUME_MAX)) delete out[k];
  return out;
}
/** The saved snapshot for `key`, if recent. */
export function getClipResume(map, key, now = Date.now()) {
  const v = map && typeof map === 'object' ? map[key] : null;
  return v && Number(v.at) >= now - CLIP_RESUME_DAYS * 86400000 && v.step >= 1 ? v : null;
}
/** Unfinished clips, newest first (for Listen's "Continue"). */
export function unfinishedClipList(map, now = Date.now()) {
  return Object.entries(map && typeof map === 'object' ? map : {})
    .map(([key, v]) => ({ key, ...v }))
    .filter((v) => v.videoId && Number(v.at) >= now - CLIP_RESUME_DAYS * 86400000 && v.step >= 1 && v.step <= 5)
    .sort((a, b) => b.at - a.at);
}
/** Write a snapshot's fields back onto the player state (Sets restored). */
export function applyClipResume(st, snap) {
  if (!st || !snap) return st;
  st.step = Math.max(1, Math.min(5, Number(snap.step) || 1));
  st.heard = !!snap.heard; st.gistOpen = !!snap.gistOpen; st.gist = snap.gist ?? null; st.detail = arr(snap.detail);
  st.dict = { ...(st.dict || {}), ...(snap.dict || {}), busy: false, error: null, looping: false };
  st.shadow = { ...(st.shadow || {}), ...(snap.shadow || {}), typing: !!(snap.shadow && snap.shadow.typed) };
  st.added = new Set(arr(snap.added)); st.cards = Number(snap.cards) || 0;
  return st;
}
