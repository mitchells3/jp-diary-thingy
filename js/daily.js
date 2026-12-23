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
import { REVIEW_BATCH } from './guide.js';

export const DAILY_ORDER = ['diary', 'lesson', 'review', 'input', 'extra'];
// Gemini's free voice (TTS) allowance is small, so prefetch stays modest: it shouldn't use up what lessons need live.
export const PREFETCH_MAX_PER_DAY = 6;
export const LONG_VIDEO_SEC = 20 * 60;
const SEC_PER_CARD = 8;

const arr = (x) => (Array.isArray(x) ? x : []);
const dateOf = (ms) => (Number(ms) ? localDateStr(new Date(Number(ms))) : '');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const FINISHED = new Set(['done', 'skipped', 'na']);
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
 *  mixedAvailable (learned patterns > 0), skip (string[] of row ids skipped today), hasKey, online, nextGrammarId
 */
export function dailyItems({
  date = localDateStr(), minSeconds = 60, entries = [], plan = null, progress = [], cards = [], now = Date.now(),
  listenLog = [], readings = [], pronStats = null, mixedAvailable = false, skip = [], hasKey = true, online = true,
} = {}) {
  const min = Number(minSeconds) || 60;
  const skipped = new Set(arr(skip));
  const progressById = new Map(arr(progress).filter((p) => p && p.id).map((p) => [p.id, p]));
  const items = [];

  // 1 · diary
  const todays = arr(entries).filter((e) => e && e.date === date && !e.pseudo);
  const best = todays.reduce((m, e) => Math.max(m, Number(e.durationSec) || 0), 0);
  const diaryDone = best >= min;
  items.push({
    id: 'diary', label: 'Diary entry', ja: '日記', optional: false, canSkip: false, href: '#/today',
    state: diaryDone ? 'done' : todays.length ? 'partial' : 'todo',
    minutes: Math.max(2, Math.ceil(min / 60) + 1),
    detail: diaryDone ? (todays.length > 1 ? `${todays.length} entries` : 'Recorded')
      : todays.length ? `${Math.ceil((min - best))} s more for the streak` : `Speak ${min >= 60 ? `${Math.round(min / 60)} min` : `${min} s`} about today’s prompt`,
  });

  // 2 · today's lesson
  const g = arr(plan?.grammar), w = arr(plan?.words);
  if (!plan || (!g.length && !w.length)) {
    items.push({ id: 'lesson', label: 'Today’s lesson', ja: '授業', optional: false, canSkip: true, href: '#/lessons',
      state: skipped.has('lesson') ? 'skipped' : 'na', minutes: 0, detail: plan ? 'Nothing planned' : 'No lesson today' });
  } else {
    const gLeft = g.filter((x) => !doneToday(progressById, x.id, date));
    const wLeft = w.filter((x) => !doneToday(progressById, x.id, date));
    const total = g.length + (w.length ? 1 : 0);
    const left = gLeft.length + (wLeft.length ? 1 : 0);
    const est = Number(plan.estMinutes) || 10;
    const what = [gLeft.length ? (gLeft[0].title || 'grammar') + (gLeft.length > 1 ? ` +${gLeft.length - 1}` : '') : '',
      wLeft.length ? plural(wLeft.length, 'word') : ''].filter(Boolean).join(' · ');
    items.push({
      id: 'lesson', label: 'Today’s lesson', ja: '授業', optional: false, canSkip: true,
      href: gLeft[0] ? `#/lessons/grammar/${encodeURIComponent(gLeft[0].id)}` : wLeft.length ? '#/lessons/words' : '#/lessons',
      state: !left ? 'done' : skipped.has('lesson') ? 'skipped' : left < total ? 'partial' : 'todo',
      minutes: left ? Math.max(2, Math.round((est * left) / total)) : 0,
      detail: !left ? 'Finished' : what, grammarTitle: gLeft[0]?.title || '',
    });
  }

  // 3 · review due cards
  // A backlog counts as done for the day after one full round (REVIEW_BATCH cards): the rest wait, no guilt.
  const due = arr(cards).filter((c) => (Number(c?.due) || 0) <= now).length;
  const reviewedToday = arr(cards).filter((c) => dateOf(c?.lastReviewed) === date).length;
  const roundDone = due > 0 && reviewedToday >= REVIEW_BATCH;
  const roundLeft = Math.max(0, Math.min(due, REVIEW_BATCH - reviewedToday));
  items.push({
    id: 'review', label: 'Review cards', ja: '復習', optional: false, canSkip: true, href: '#/review',
    state: roundDone ? 'done' : due ? (skipped.has('review') ? 'skipped' : reviewedToday ? 'partial' : 'todo') : reviewedToday ? 'done' : 'na',
    minutes: due && !roundDone ? Math.max(1, Math.round((roundLeft * SEC_PER_CARD) / 60)) : 0,
    detail: roundDone ? `${plural(reviewedToday, 'card')} reviewed · ${due} can wait`
      : due > REVIEW_BATCH ? `${REVIEW_BATCH} of ${due} due today` : due ? `${plural(due, 'card')} due` : reviewedToday ? `${plural(reviewedToday, 'card')} reviewed` : 'Nothing due',
    left: due,
  });

  // 4 · one listening clip or a read
  const listened = arr(listenLog).some((r) => (r?.date || dateOf(r?.at)) === date);
  const read = arr(readings).some((r) => (Array.isArray(r?.finishedDates) ? r.finishedDates : [r?.finishedDate]).includes(date));
  const inputDone = listened || read;
  items.push({
    id: 'input', label: 'Listen or read', ja: '聴解', optional: false, canSkip: true,
    href: online ? '#/listen' : '#/listen/read',
    state: inputDone ? 'done' : skipped.has('input') ? 'skipped' : 'todo',
    minutes: inputDone ? 0 : 5,
    detail: listened ? 'Clip finished' : read ? 'Read finished' : !hasKey ? 'Needs a Gemini key' : !online ? 'Offline — saved reads only' : 'One native clip or a short read',
  });

  // 5 · optional: mixed review / sounds
  const mixedDone = arr(progress).some((p) => arr(p?.mixedDates).includes(date));
  const soundsDone = !!pronStats && typeof pronStats === 'object'
    && Object.values(pronStats).some((s) => arr(s?.history).some((h) => h?.date === date));
  const extraDone = mixedDone || soundsDone;
  items.push({
    id: 'extra', label: mixedAvailable ? 'Mixed review or sounds' : 'Sound drill', ja: 'おまけ', optional: true, canSkip: true,
    href: mixedAvailable ? '#/lessons/mixed' : '#/sounds',
    state: extraDone ? 'done' : skipped.has('extra') ? 'skipped' : 'todo',
    minutes: extraDone ? 0 : 3,
    detail: mixedDone ? 'Mixed review done' : soundsDone ? 'Sound drill done' : 'Optional · 3 min',
  });
  return items;
}

/** First unfinished required row, else the optional one if it's still open, else null. */
export function nextItem(items) {
  const open = arr(items).filter((it) => !isFinished(it));
  return open.find((it) => !it.optional) || open.find((it) => it.optional) || null;
}

/** { done, total, allDone, next, minutesLeft } — required rows only for the counts ('na' rows don't count). */
export function dailySummary(items) {
  const req = arr(items).filter((it) => !it.optional && it.state !== 'na');
  const done = req.filter((it) => it.state === 'done').length;
  const allDone = arr(items).filter((it) => !it.optional).every(isFinished);
  const next = nextItem(items);
  const minutesLeft = arr(items).filter((it) => !it.optional && !isFinished(it)).reduce((n, it) => n + (Number(it.minutes) || 0), 0);
  return { done, total: req.length, allDone, next, minutesLeft };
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
    if (!s || s.length > 300 || seen.has(s) || !/[\u3040-\u30ff\u3400-\u9fff]/.test(s)) return;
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
