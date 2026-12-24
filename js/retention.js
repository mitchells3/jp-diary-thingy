// retention.js — "Does it stick?": after a lesson, does the learner actually USE the pattern / word in their own
// Japanese (diary transcripts, practice turns)? PURE (no DOM / IndexedDB / network) except the thin app helpers at the
// bottom (comebackFor / preferredTarget), which only read app state. Node-testable.
//
// Grammar status per learned point (progress status learning / mastered / known, with a finished lesson):
//   'using'   ≥ 2 correct, unprompted uses in the last 21 days (≥ 3 for the broad casual-speech band, order ≥ 40000),
//             and mistakes (if any) are outnumbered at least 2 : 1
//   'shaky'   mistakes on it since the lesson, mixed with (or without) correct uses
//   'started' 1 correct use (below the 'using' bar) — not a problem, just not stuck yet
//   'unused'  learned ≥ 5 days ago and 0 uses in the last 21 days
//   'new'     learned < 5 days ago (and not already 'using')
// Uses: distinct sentences, at most 2 per diary entry / practice session; a use inside an entry whose 今日の目標 was this
// point, or a practice session whose key patterns included it, is "prompted" and counts half.
import {
  usesPoint, mistakeFor, normaliseAnswer, dateOf, dayNumber,
} from './lessons-engine.js';
import { targetKey } from './targets.js';
import { addDays, collectMistakes } from './util.js';
import { isWatch } from './views/listen-core.js';

export const WINDOW_DAYS = 21;
export const NEW_DAYS = 5;
export const USING_MIN = 2;
export const USING_MIN_CASUAL = 3;
export const CASUAL_ORDER = 40000;
export const PER_RECORD_CAP = 2;
export const PROMPTED_WEIGHT = 0.5;
export const COMEBACK_STATUSES = ['unused', 'shaky'];
const DAY = 86400000;
const LEARNED = new Set(['learning', 'mastered', 'known']);
const s = (v) => (typeof v === 'string' ? v.trim() : '');
const arr = (v) => (Array.isArray(v) ? v : []);
const titleKey = (t) => targetKey(String(t || '').replace(/[〜~～]/g, ''));

/** When the point/word was first learned (ms): first finished lesson, else firstSeenAt. null = never had a lesson. */
export function learnedAt(prog) {
  if (!prog) return null;
  const d = arr(prog.doneDates).slice().sort()[0];
  const first = Number(prog.firstSeenAt) || 0;
  if (d) {
    const [y, m, dd] = d.split('-').map(Number);
    const dayStart = new Date(y, m - 1, dd).getTime();
    return first && dateOf(first) === d ? first : dayStart;
  }
  return Number(prog.lessonCount) > 0 && first ? first : null;
}
/** Tracked records: grammar/vocab the learner had a lesson on and hasn't reset to 'new'. */
export function isTracked(prog) {
  return !!prog && LEARNED.has(prog.status) && learnedAt(prog) != null;
}

/**
 * The learner's own production, sentence by sentence, with what happened to each sentence.
 * -> [{ text, at, date, source:'entry'|'session', recId, corrected:string|null, promptedKeys:string[] }]
 *    corrected = the corrected version when Gemini corrected that sentence / turn (else null)
 *    promptedKeys = titleKeys of patterns the learner had been asked to use there (entry target, session key patterns)
 */
export function production(entries, sessions) {
  const out = [];
  for (const e of arr(entries)) {
    const at = Number(e?.createdAt) || 0;
    const tr = arr(e?.analysis?.transcript);
    const cs = arr(e?.analysis?.corrections);
    const prompted = [titleKey(e?.target?.ja)].filter(Boolean);
    tr.forEach((t, i) => {
      const text = s(t?.text);
      if (!text) return;
      const c = cs.find((x) => x && Number(x.sentenceIndex) === i && s(x.corrected))
        || cs.find((x) => x && s(x.original) && s(x.corrected) && text.includes(s(x.original)));
      out.push({ text, at, date: e.date || dateOf(at), source: 'entry', recId: e.id, corrected: c ? s(c.corrected) : null, promptedKeys: prompted });
    });
  }
  for (const ses of arr(sessions)) {
    const prompted = arr(ses?.prep?.keyPatterns).map((k) => titleKey(k?.ja)).filter(Boolean);
    for (const t of arr(ses?.turns)) {
      if (t?.role !== 'user' || t.pending || t.error || !s(t.ja)) continue;
      const at = Number(t.at) || Number(ses.createdAt) || 0;
      const c = t.correction;
      const corrected = c?.needed && c.type !== 'none' && s(c.corrected) ? s(c.corrected) : null;
      out.push({ text: s(t.ja), at, date: ses.date || dateOf(at), source: 'session', recId: ses.id, corrected, promptedKeys: prompted });
    }
  }
  return out;
}

/** Is this mistake (collectMistakes shape) about the point? */
export function mistakeIsAbout(point, m) {
  const orig = s(m?.original), corr = s(m?.corrected);
  if (orig && mistakeFor(point, orig)) return true;
  return !!(corr && usesPoint(point, corr) && !(orig && usesPoint(point, orig)));
}

/** Does this production sentence count as a CORRECT use of the point? */
function correctUse(point, x) {
  if (!usesPoint(point, x.text) || mistakeFor(point, x.text)) return false;
  if (x.corrected == null) return true;
  // corrected sentence: still a correct use if the correction kept the pattern (it fixed something else)
  return usesPoint(point, x.corrected) && !mistakeFor(point, x.corrected);
}

const promptedFor = (point, x) => {
  const k = titleKey(point?.title);
  return !!k && arr(x.promptedKeys).some((p) => p === k || (p.length >= 2 && (p.includes(k) || k.includes(p))));
};

/**
 * Status of every tracked grammar point.
 * -> [{ id, point, status, learnedAt, daysSince, uses, recentUses, mistakes, recentMistakes, lastUsedAt,
 *       lastLessonAt, useExample, mistakeExample:{ original, corrected, note }|null, reason, casual }]
 */
export function grammarRetention({ points = [], progress = [], entries = [], sessions = [], mistakes = [], prod = null, now = Date.now() } = {}) {
  const prog = new Map(arr(progress).filter((p) => p?.kind === 'grammar').map((p) => [p.id, p]));
  const sents = prod || production(entries, sessions);
  const winStart = now - WINDOW_DAYS * DAY;
  const out = [];
  for (const point of arr(points)) {
    const pr = prog.get(point?.id);
    if (!isTracked(pr)) continue;
    const since = learnedAt(pr);
    const casual = (Number(point.order) || 0) >= CASUAL_ORDER;
    const need = casual ? USING_MIN_CASUAL : USING_MIN;
    // correct uses after the lesson: distinct sentences, ≤ PER_RECORD_CAP per entry/session, prompted ones half weight
    const seen = new Set();
    const perRec = new Map();
    let uses = 0, recentUses = 0, lastUsedAt = 0, useExample = '';
    for (const x of sents) {
      if (x.at < since || !correctUse(point, x)) continue;
      const k = normaliseAnswer(x.text);
      if (!k || seen.has(k)) continue;
      const n = perRec.get(x.recId) || 0;
      if (n >= PER_RECORD_CAP) continue;
      seen.add(k); perRec.set(x.recId, n + 1);
      const w = promptedFor(point, x) ? PROMPTED_WEIGHT : 1;
      uses += w;
      if (x.at >= winStart) recentUses += w;
      if (x.at > lastUsedAt) { lastUsedAt = x.at; useExample = x.text; }
    }
    let nMist = 0, recentMistakes = 0, mistakeExample = null, lastMistAt = 0;
    for (const m of arr(mistakes)) {
      const at = Number(m?.at) || 0;
      if (at < since || !mistakeIsAbout(point, m)) continue;
      nMist++;
      if (at >= winStart) recentMistakes++;
      if (at > lastMistAt) { lastMistAt = at; mistakeExample = { original: s(m.original), corrected: s(m.corrected), note: s(m.note) }; }
    }
    const daysSince = Math.max(0, Math.floor((now - since) / DAY));
    let status;
    if (recentMistakes > 0) status = recentUses >= need && recentUses >= 2 * recentMistakes ? 'using' : 'shaky';
    else if (recentUses >= need) status = 'using';
    else if (daysSince < NEW_DAYS) status = 'new';
    else if (recentUses <= 0) status = 'unused';
    else status = 'started';
    if (daysSince < NEW_DAYS && status !== 'using') status = 'new';
    const row = { id: point.id, point, status, learnedAt: since, daysSince, uses, recentUses, mistakes: nMist, recentMistakes,
      lastUsedAt: lastUsedAt || null, lastLessonAt: Number(pr.lastSeenAt) || since, useExample, mistakeExample, casual };
    row.reason = statusReason(row);
    out.push(row);
  }
  return out;
}

const ago = (d) => (d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`);
const times = (n) => { const r = Math.round(n * 2) / 2; return r === 1 ? 'once' : r === 2 ? 'twice' : `${r}×`; };

/** One honest line for the plan row / report. */
export function statusReason(r) {
  switch (r.status) {
    case 'unused':
      return r.uses > 0
        ? `You used this after your lesson, but not in the last ${WINDOW_DAYS / 7} weeks`
        : `You learned this ${ago(r.daysSince)} but haven’t used it yet`;
    case 'shaky':
      return r.recentUses > 0
        ? `Mixed since your lesson: right ${times(r.recentUses)}, ${r.recentMistakes} to fix`
        : `Since your lesson it’s come out wrong ${r.recentMistakes === 1 ? 'once' : `${r.recentMistakes}×`}`;
    case 'using': return `You’ve used it ${times(r.recentUses)} lately${r.recentMistakes ? '' : ', all correct'}`;
    case 'started': return 'Used once since your lesson — once more and it sticks';
    default: return `Learned ${ago(r.daysSince)} — try it in your next entry`;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// vocab
// ---------------------------------------------------------------------------------------------------------------
const KANJI = /[\u3400-\u9fff\uf900-\ufaff々]/u;
/** Strings that show the word was used: the word, a conjugation stem for kanji+okurigana words, a long kana reading. */
export function wordForms(item) {
  const w = s(item?.word), r = s(item?.reading);
  const forms = new Set();
  if (w && ([...w].length >= 2 || KANJI.test(w))) {
    if ([...w].length >= 2) forms.add(w);
    // 預ける → 預け (預けた, 預けて), 誘う → 誘 is too short: keep only stems of ≥ 2 chars with a kanji
    if (KANJI.test(w) && /[ぁ-ん]$/u.test(w)) {
      const stem = [...w].slice(0, -1).join('');
      if ([...stem].length >= 2) forms.add(stem);
    }
  }
  if (r && [...r].length >= 3 && /^[ぁ-んァ-ンー]+$/u.test(r) && !KANJI.test(w)) forms.add(r);
  return [...forms];
}

/** Learned words that came back in the learner's own speech. -> [{ id, item, status, uses, recentUses, daysSince, example }] */
export function vocabRetention({ items = [], progress = [], entries = [], sessions = [], prod = null, now = Date.now() } = {}) {
  const prog = new Map(arr(progress).filter((p) => p?.kind === 'vocab').map((p) => [p.id, p]));
  const sents = prod || production(entries, sessions);
  const winStart = now - WINDOW_DAYS * DAY;
  const out = [];
  for (const item of arr(items)) {
    const pr = prog.get(item?.id);
    if (!isTracked(pr)) continue;
    const forms = wordForms(item);
    if (!forms.length) continue;
    const since = learnedAt(pr);
    const seen = new Set();
    let uses = 0, recentUses = 0, example = '';
    for (const x of sents) {
      if (x.at < since || !forms.some((f) => x.text.includes(f))) continue;
      const k = normaliseAnswer(x.text);
      if (seen.has(k)) continue;
      seen.add(k); uses++;
      if (x.at >= winStart) recentUses++;
      example = x.text;
    }
    const daysSince = Math.max(0, Math.floor((now - since) / DAY));
    const status = recentUses >= USING_MIN ? 'using' : recentUses === 1 ? 'started' : daysSince < NEW_DAYS ? 'new' : 'unused';
    out.push({ id: item.id, item, status, uses, recentUses, daysSince, example });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// recurring mistakes
// ---------------------------------------------------------------------------------------------------------------
const norm = (t) => String(t || '').normalize('NFKC').replace(/[\s。、！？!?.,「」『』…]/g, '');
/** The part that changed: strip the common prefix and suffix. -> { from, to } */
export function diffCore(a, b) {
  const x = [...norm(a)], y = [...norm(b)];
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  let j = 0;
  while (j < x.length - i && j < y.length - i && x[x.length - 1 - j] === y[y.length - 1 - j]) j++;
  return { from: x.slice(i, x.length - j).join(''), to: y.slice(i, y.length - j).join('') };
}

/**
 * Mistakes that came back after being corrected: grouped by grammar point (when one is clearly about it), else by the
 * normalised change (に→で). Only groups seen in ≥ 2 different entries/sessions on ≥ 2 dates, with an occurrence in the
 * last `days` days. -> [{ key, kind:'point'|'change', pointId, title, from, to, corrected, example:{ original, corrected, note, date },
 *                         count, records, firstDate, lastDate }] most frequent first.
 */
export function recurringMistakes(mistakes, points = [], { now = Date.now(), days = 30, limit = 5 } = {}) {
  const pts = arr(points).slice().sort((a, b) => ((Number(a.order) >= CASUAL_ORDER) - (Number(b.order) >= CASUAL_ORDER)) || (a.order ?? 0) - (b.order ?? 0));
  const groups = new Map();
  for (const m of arr(mistakes)) {
    if (!s(m?.corrected)) continue;
    // a point: a typical-mistake regex hit wins; a correction-only link must not come from the broad casual band
    const byMistake = pts.find((p) => s(m.original) && mistakeFor(p, m.original));
    const byCorr = byMistake ? null : pts.find((p) => (Number(p.order) || 0) < CASUAL_ORDER && mistakeIsAbout(p, m));
    const p = byMistake || byCorr;
    const d = diffCore(m.original, m.corrected);
    let key, kind;
    if (p) { key = `p:${p.id}`; kind = 'point'; }
    else if (d.from || d.to) {
      kind = 'change';
      key = [...d.from].length + [...d.to].length <= 12 ? `c:${d.from}→${d.to}` : `s:${norm(m.original)}→${norm(m.corrected)}`;
    } else continue;
    const g = groups.get(key) || { key, kind, pointId: p?.id || null, title: p?.title || '', from: d.from, to: d.to, items: [] };
    g.items.push(m);
    groups.set(key, g);
  }
  const cut = now - days * DAY;
  const out = [];
  for (const g of groups.values()) {
    const recs = new Set(g.items.map((m) => m.sourceId || m.id));
    const dates = new Set(g.items.map((m) => m.date));
    if (recs.size < 2 || dates.size < 2) continue;
    const sorted = g.items.slice().sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
    if ((Number(sorted[0].at) || 0) < cut) continue;
    const last = sorted[0];
    out.push({ key: g.key, kind: g.kind, pointId: g.pointId, title: g.title, from: g.from, to: g.to,
      corrected: s(last.corrected), example: { original: s(last.original), corrected: s(last.corrected), note: s(last.note), date: last.date },
      count: g.items.length, records: recs.size, firstDate: sorted[sorted.length - 1].date, lastDate: last.date, lastAt: Number(last.at) || 0 });
  }
  return out.sort((a, b) => b.count - a.count || b.lastAt - a.lastAt).slice(0, limit);
}

// ---------------------------------------------------------------------------------------------------------------
// comes back: one returning point per day for the lesson queue (and the preferred 今日の目標)
// ---------------------------------------------------------------------------------------------------------------

/**
 * Points that should come back, best first: 'unused' (longest since learned first), then 'shaky' (most recent mistakes
 * first). Not within NEW_DAYS of their last lesson (so a point that just came back rests). -> retention rows
 */
export function comebackCandidates(rows, { now = Date.now() } = {}) {
  const rest = NEW_DAYS * DAY;
  const ok = arr(rows).filter((r) => COMEBACK_STATUSES.includes(r.status) && now - (Number(r.lastLessonAt) || 0) >= rest);
  const rank = { unused: 0, shaky: 1 };
  return ok.sort((a, b) => rank[a.status] - rank[b.status]
    || (a.status === 'unused' ? b.daysSince - a.daysSince : b.recentMistakes - a.recentMistakes)
    || (a.point?.order ?? 0) - (b.point?.order ?? 0));
}

/** Today's single returning point: rotates through the candidates by day so one stubborn point doesn't hog every day. */
export function pickComeback(candidates, date) {
  const c = arr(candidates);
  if (!c.length) return null;
  return c[date ? dayNumber(date) % c.length : 0];
}

/** Has a returning (repeat) grammar lesson already been finished today? (cap: one per day) */
export function comebackDoneToday(progress, date) {
  return arr(progress).some((p) => p?.kind === 'grammar' && arr(p.doneDates).includes(date) && Number(p.lessonCount) >= 2);
}

/** The queue item lessons-engine's grammarQueue takes as `comeback`. */
export function comebackItem(row) {
  if (!row) return null;
  return { id: row.id, point: row.point, source: 'comeback', reason: row.reason, status: row.status, score: 0 };
}

// ---------------------------------------------------------------------------------------------------------------
// weekly report (pure)
// ---------------------------------------------------------------------------------------------------------------
const inRange = (d, from, to) => !!d && d >= from && d <= to;

/** Numbers for the 7 days ending `today` (and the 7 before, for an honest comparison). */
export function weekNumbers({ entries = [], sessions = [], progress = [], cards = [], listenLog = [], today }) {
  const from = addDays(today, -6), pFrom = addDays(today, -13), pTo = addDays(today, -7);
  const calc = (a, b) => {
    const es = arr(entries).filter((e) => inRange(e.date, a, b));
    const ss = arr(sessions).filter((x) => inRange(x.date, a, b) && arr(x.turns).some((t) => t?.role === 'user' && s(t.ja)));
    let sec = es.reduce((n, e) => n + (Number(e.durationSec) || 0), 0);
    for (const x of ss) for (const t of arr(x.turns)) if (t?.role === 'user' && Number(t.durationSec) > 0) sec += Number(t.durationSec);
    let grammarLessons = 0;
    const wordDays = new Set();
    for (const p of arr(progress)) for (const d of arr(p.doneDates)) {
      if (!inRange(d, a, b)) continue;
      if (p.kind === 'grammar') grammarLessons++; else wordDays.add(d);
    }
    const aMs = new Date(...a.split('-').map((v, i) => (i === 1 ? Number(v) - 1 : Number(v)))).getTime();
    const bMs = new Date(...b.split('-').map((v, i) => (i === 1 ? Number(v) - 1 : Number(v)))).getTime() + DAY;
    const reviewed = arr(cards).filter((c) => Number(c.lastReviewed) >= aMs && Number(c.lastReviewed) < bMs).length;
    const clips = arr(listenLog).filter((r) => !isWatch(r) && inRange(r.date || (r.at ? dateOf(r.at) : ''), a, b)).length;
    return { entries: es.length, sessions: ss.length, minutes: Math.round(sec / 6) / 10, lessons: grammarLessons + wordDays.size,
      grammarLessons, wordSets: wordDays.size, reviewed, clips,
      activeDays: new Set([...es.map((e) => e.date), ...ss.map((x) => x.date)]).size };
  };
  return { from, to: today, ...calc(from, today), prev: calc(pFrom, pTo) };
}

/**
 * The whole weekly report from local data. listenSummary = listen-core listenStats() result (optional).
 * -> { week, grammar:{ using, shaky, unused, started, fresh }, words:{ using, started, unused, total }, recurring, listening }
 */
export function weeklyReport({ points = [], items = [], progress = [], entries = [], sessions = [], mistakes = [], cards = [], listenLog = [],
  listenSummary = null, today, now = Date.now() } = {}) {
  const prod = production(entries, sessions);
  const g = grammarRetention({ points, progress, mistakes, prod, now });
  const v = vocabRetention({ items, progress, prod, now });
  const by = (st) => g.filter((r) => r.status === st);
  const usingG = by('using').sort((a, b) => b.recentUses - a.recentUses);
  return {
    week: weekNumbers({ entries, sessions, progress, cards, listenLog, today }),
    grammar: { using: usingG, shaky: by('shaky').sort((a, b) => b.recentMistakes - a.recentMistakes), unused: comebackCandidates(by('unused'), { now: Infinity }),
      started: by('started'), fresh: by('new'), total: g.length },
    words: { using: v.filter((r) => r.status === 'using'), started: v.filter((r) => r.status === 'started'),
      unused: v.filter((r) => r.status === 'unused'), total: v.length },
    recurring: recurringMistakes(mistakes, points, { now }),
    listening: listenSummary && listenSummary.total ? listenSummary : null,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// app helpers (read app state only; used by lessons.js and app.todayTarget)
// ---------------------------------------------------------------------------------------------------------------

/** Retention rows for the app's current language. points = content grammar points. */
export function retentionFor(app, points, { mistakes, now = Date.now() } = {}) {
  return grammarRetention({ points, progress: app.langProgress(), entries: app.langEntries(), sessions: app.langSessions(),
    mistakes: mistakes || [], now });
}

/** Today's "comes back" queue item (or null): honours the once-a-day cap. */
export function comebackFor({ rows, progress, date, now = Date.now() }) {
  if (comebackDoneToday(progress, date)) return null;
  return comebackItem(pickComeback(comebackCandidates(rows, { now }), date));
}

/** Same pick, plus the other candidates in rotation order after it — for grammarQueue, which skips ones already queued. */
export function comebackListFor({ rows, progress, date, now = Date.now() }) {
  if (comebackDoneToday(progress, date)) return [];
  const c = comebackCandidates(rows, { now });
  if (!c.length) return [];
  const start = date ? dayNumber(date) % c.length : 0;
  return [...c.slice(start), ...c.slice(0, start)].map(comebackItem).filter(Boolean);
}

/**
 * 今日の目標 preference: the active lesson-made target of today's returning point (or, failing that, of any 'unused' point).
 * -> target | null
 */
export function preferredTarget({ rows, targets, progress, date, now = Date.now() }) {
  const active = arr(targets).filter((t) => t?.status === 'active');
  if (!active.length) return null;
  const prog = new Map(arr(progress).map((p) => [p.id, p]));
  const targetOf = (r) => active.find((t) => t.id === prog.get(r.id)?.targetId || t.lessonId === r.id
    || (titleKey(t.ja) && titleKey(t.ja) === titleKey(r.point?.title))) || null;
  const cands = comebackCandidates(rows, { now });
  const first = pickComeback(cands, date);
  const order = first ? [first, ...cands.filter((r) => r !== first && r.status === 'unused')] : [];
  for (const r of order) { const t = targetOf(r); if (t) return t; }
  return null;
}

/** app.todayTarget hook: today's preferred target from the app's own data (loads content on demand). -> target | null */
export async function preferredTargetFor(app, { now = Date.now() } = {}) {
  const progress = app.langProgress();
  if (!arr(progress).some((p) => p?.kind === 'grammar' && isTracked(p))) return null;
  const m = await app.loadContent();
  const points = arr(m?.grammarFor?.(app.lang()));
  if (!points.length) return null;
  const rows = grammarRetention({ points, progress, entries: app.langEntries(), sessions: app.langSessions(),
    mistakes: collectMistakes(app.langEntries(), app.langSessions()), now });
  return preferredTarget({ rows, targets: app.langTargets(), progress, date: dateOf(now), now });
}
