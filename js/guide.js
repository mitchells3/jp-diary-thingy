// guide.js — the learner's-eye helpers: first-run welcome, "welcome back" after a break, gentle review batches,
// search across everything, and the feature map used by #/help. PURE (no DOM, no DB); node-testable.
//
//   needsWelcome(settings, data)        → show the first-run welcome? (never once there's any data or it was finished)
//   welcomePatch(choices)               → settings to save from the welcome's "about you" step
//   PLACEMENTS / placementIds(...)      → grammar starting point → content ids to mark 'known'
//   placementFor(level)                 → suggested placement id for a level (N2 → 'n3', N1 → 'n2', else 'start')
//   lastActiveDate(data, today)         → last day (before today) with any study activity, or ''
//   welcomeBack({...})                  → null | { daysAway, due, batch, best } — shown on Today after ≥ AWAY_DAYS away
//   reviewOrder(due) / reviewBatch(...) → due cards in catch-up order / the first `size` of them
//   searchAll(query, sources)           → [{ kind, id, title, snippet, href, at }] across entries, practice, cards,
//                                         targets, grammar points and words; kana-insensitive (カタカナ = ひらがな)
//   FEATURES / SHORTCUTS                → data for the help page
import { localDateStr } from './util.js';

export const REVIEW_BATCH = 25;   // cards per review round; a backlog is worked through one round at a time
export const AWAY_DAYS = 3;       // "welcome back" after this many days with no activity

const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === 'string' ? x : x == null ? '' : String(x));
const dateOf = (ms) => (Number(ms) > 0 ? localDateStr(new Date(Number(ms))) : '');
const DAY = 86400000;
function dayNum(d) { const [y, m, dd] = str(d).split('-').map(Number); return Date.UTC(y, (m || 1) - 1, dd || 1) / DAY; }
export function daysBetween(a, b) { return a && b ? Math.round(dayNum(b) - dayNum(a)) : 0; }

// ---------- first-run welcome ----------
/** True for a brand-new install: nothing recorded, studied or reviewed yet and the welcome not finished/dismissed. */
export function needsWelcome(settings = {}, { entries = [], sessions = [], progress = [], cards = [] } = {}) {
  if (settings?.onboardedAt) return false;
  return !arr(entries).length && !arr(sessions).length && !arr(progress).length && !arr(cards).length;
}

export const MINUTES = [5, 10, 15, 20];
export const DIARY_SECONDS = [30, 60, 120];
export const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

/** The welcome's choices → a settings patch (invalid values fall back to the app's defaults). */
export function welcomePatch({ level, goals, minutes, minSeconds } = {}, knownGoals = ['travel', 'friends', 'jlpt', 'work']) {
  const g = arr(goals).filter((x) => knownGoals.includes(x));
  return {
    level: LEVELS.includes(level) ? level : 'N3',
    lessonGoals: g.length ? [...new Set(g)] : ['travel', 'friends'],
    lessonMinutes: MINUTES.includes(Number(minutes)) ? Number(minutes) : 10,
    minSeconds: Number(minSeconds) > 0 ? Number(minSeconds) : 60,
  };
}

/** Where grammar lessons start. maxOrder: points with content `order` below it are marked as already known. */
export const PLACEMENTS = [
  { id: 'start', maxOrder: 0, title: 'From the start of Tae Kim’s guide', desc: 'Late N4 → N3, in his order. Easy ones go fast — tap “I know this” to skip any.' },
  { id: 'taekim', maxOrder: 10000, title: 'I know most of Tae Kim’s guide', desc: 'Skip it and start with the N3 grammar that comes after. Weak points from your diary still come back first.' },
  { id: 'n3', maxOrder: 20000, title: 'I’m solid on N3', desc: 'Start at N2. Anything you get wrong in your diary is still taught first.' },

  { id: 'n2', maxOrder: 30000, title: 'I’m solid on N2', desc: 'Start at N1. Diary mistakes are still taught first, and easier points you haven’t met come back later.' },
];

/** Suggested placement for a level (the learner can still pick another): N5–N3 → start, N2 → n3, N1 → n2. */
export function placementFor(level) {
  return level === 'N1' ? 'n2' : level === 'N2' ? 'n3' : 'start';
}

/** Content ids (grammar points) to mark as known for a placement, skipping ones that already have progress. */
export function placementIds(points, placementId, progress = []) {
  const p = PLACEMENTS.find((x) => x.id === placementId);
  if (!p || !p.maxOrder) return [];
  const has = new Set(arr(progress).filter((r) => r && r.status && r.status !== 'new').map((r) => r.id));
  return arr(points).filter((pt) => pt && Number(pt.order) < p.maxOrder && !has.has(pt.id)).map((pt) => pt.id);
}

// ---------- welcome back ----------
/** The last date before `today` with any study activity (diary, practice, lesson, mixed, clip, read, review). */
export function lastActiveDate({ entries = [], sessions = [], progress = [], listenLog = [], readings = [], cards = [] } = {}, today = localDateStr()) {
  const dates = [];
  for (const e of arr(entries)) dates.push(e?.date);
  for (const s of arr(sessions)) dates.push(s?.date);
  for (const p of arr(progress)) { dates.push(...arr(p?.doneDates), ...arr(p?.mixedDates)); if (p?.status !== 'known') dates.push(dateOf(p?.lastSeenAt)); }
  for (const l of arr(listenLog)) dates.push(l?.date || dateOf(l?.at));
  for (const r of arr(readings)) dates.push(...arr(r?.finishedDates), r?.finishedDate);
  for (const c of arr(cards)) dates.push(dateOf(c?.lastReviewed));
  let best = '';
  for (const d of dates) if (typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && d < today && d > best) best = d;
  return best;
}

/**
 * The "welcome back" card for Today: null unless the learner was away ≥ AWAY_DAYS, hasn't done anything today and
 * hasn't dismissed it today.
 */
export function welcomeBack({ today = localDateStr(), lastActive = '', todayActive = false, best = 0, due = 0, dismissed = '', batch = REVIEW_BATCH } = {}) {
  if (!lastActive || todayActive || dismissed === today) return null;
  const daysAway = daysBetween(lastActive, today);
  if (daysAway < AWAY_DAYS) return null;
  return { daysAway, lastActive, best: Number(best) || 0, due: Number(due) || 0, batch: Math.min(Number(due) || 0, batch) };
}

// ---------- gentle review ----------
/**
 * Catch-up order for a backlog: cards you've already learned come first (most fragile = shortest interval first,
 * then most overdue), new cards after them (oldest first). With nothing overdue this is the usual due order.
 */
export function reviewOrder(due) {
  const learned = arr(due).filter((c) => Number(c?.reps) > 0 || Number(c?.interval) > 0);
  const fresh = arr(due).filter((c) => !learned.includes(c));
  learned.sort((a, b) => (Number(a.interval) || 0) - (Number(b.interval) || 0) || (Number(a.due) || 0) - (Number(b.due) || 0));
  fresh.sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0) || (Number(a.due) || 0) - (Number(b.due) || 0));
  return learned.concat(fresh);
}
/** The next review round: up to `size` cards in catch-up order (size ≤ 0 → all). */
export function reviewBatch(due, size = REVIEW_BATCH) {
  const list = reviewOrder(due);
  return Number(size) > 0 ? list.slice(0, Number(size)) : list;
}

// ---------- search ----------
/** Lower-case, full-width ASCII → half-width, katakana → hiragana. Length-preserving, so indexes map back. */
export function normalize(s) {
  let out = '';
  for (const ch of str(s)) {
    const c = ch.codePointAt(0);
    if (c >= 0x30a1 && c <= 0x30f6) out += String.fromCodePoint(c - 0x60);
    else if (c >= 0xff01 && c <= 0xff5e) out += String.fromCodePoint(c - 0xfee0).toLowerCase();
    else out += ch.length === 1 ? ch.toLowerCase().slice(0, 1) || ch : ch;
  }
  return out;
}

/** A short snippet of `text` around the first match of the (normalised) query, or '' when it doesn't match. */
export function snippet(text, nq, width = 60) {
  const t = str(text).replace(/\s+/g, ' ').trim();
  if (!nq) return '';
  const i = normalize(t).indexOf(nq);
  if (i < 0) return '';
  const chars = Array.from(t);
  // normalize() is per code point, so convert the UTF-16 index to a code-point index
  const ci = Array.from(t.slice(0, i)).length;
  const half = Math.max(10, Math.floor((width - nq.length) / 2));
  const a = Math.max(0, ci - half), b = Math.min(chars.length, ci + Array.from(nq).length + half);
  return `${a > 0 ? '…' : ''}${chars.slice(a, b).join('')}${b < chars.length ? '…' : ''}`;
}

function firstHit(nq, fields) {
  for (const f of fields) { const s = snippet(f, nq); if (s) return s; }
  return '';
}

export const SEARCH_KINDS = {
  entry: ['日記', 'Diary entries'], session: ['練習', 'Practice'], card: ['カード', 'Cards'], target: ['目標', 'Targets'],
  grammar: ['文法', 'Grammar points'], word: ['単語', 'Words'],
};

/**
 * Search everything the learner made (and the lesson content). Results are grouped by kind in SEARCH_KINDS order,
 * newest first within a kind; at most `perKind` per kind. Queries shorter than 1 character return [].
 */
export function searchAll(query, { entries = [], sessions = [], cards = [], targets = [], points = [], words = [] } = {}, { perKind = 30 } = {}) {
  const nq = normalize(str(query).trim());
  if (!nq) return [];
  const out = { entry: [], session: [], card: [], target: [], grammar: [], word: [] };
  for (const e of arr(entries)) {
    const a = e?.analysis || {};
    const fields = [arr(a.transcript).map((t) => t?.text).join(' '), a.naturalRewrite, a.translation,
      ...arr(a.corrections).flatMap((c) => [c?.original, c?.corrected, c?.explanation]), e?.prompt?.ja, e?.prompt?.en, a.summary];
    const s = firstHit(nq, fields);
    if (s) out.entry.push({ kind: 'entry', id: e.id, title: str(e?.prompt?.ja) || 'Diary entry', snippet: s, href: `#/entry/${encodeURIComponent(e.id)}`, at: Number(e.createdAt) || 0, date: e.date || '' });
  }
  for (const x of arr(sessions)) {
    const fields = [x?.scenario?.titleJa, x?.scenario?.titleEn, ...arr(x?.turns).flatMap((t) => [t?.ja, t?.en, t?.correction?.corrected]), x?.summary?.summary];
    const s = firstHit(nq, fields);
    if (s) out.session.push({ kind: 'session', id: x.id, title: str(x?.scenario?.titleJa) || 'Practice', snippet: s, href: `#/practice/${encodeURIComponent(x.id)}`, at: Number(x.createdAt) || 0, date: x.date || '' });
  }
  for (const c of arr(cards)) {
    const s = firstHit(nq, [c?.back, c?.front, c?.note]);
    if (s) out.card.push({ kind: 'card', id: c.id, title: str(c.front).split('\n')[0], snippet: s, href: '#/review', at: Number(c.createdAt) || 0, back: str(c.back) });
  }
  for (const t of arr(targets)) {
    const s = firstHit(nq, [t?.ja, t?.meaning, t?.example, t?.exampleEn]);
    if (s) out.target.push({ kind: 'target', id: t.id, title: str(t.ja), snippet: s, href: '#/targets', at: Number(t.createdAt) || 0 });
  }
  for (const p of arr(points)) {
    const s = firstHit(nq, [p?.title, p?.meaning, ...arr(p?.examples).flatMap((x) => [x?.ja, x?.en])]);
    if (s) out.grammar.push({ kind: 'grammar', id: p.id, title: str(p.title), snippet: s, href: `#/lessons/grammar/${encodeURIComponent(p.id)}`, at: -(Number(p.order) || 0), meaning: str(p.meaning), level: str(p.level) });
  }
  for (const w of arr(words)) {
    const s = firstHit(nq, [w?.word, w?.reading, w?.meaning, w?.example?.ja, w?.example?.en]);
    if (s) out.word.push({ kind: 'word', id: w.id, title: str(w.word), snippet: s, href: '', at: -(Number(w.importance) || 3), reading: str(w.reading), meaning: str(w.meaning) });
  }
  const res = [];
  for (const k of Object.keys(SEARCH_KINDS)) res.push(...out[k].sort((a, b) => b.at - a.at).slice(0, perKind));
  return res;
}

// ---------- help: what each part is for ----------
export const FEATURES = [
  { hub: 'Every day', items: [
    { ja: '今日', en: 'Today', href: '#/today', what: 'Your daily checklist and the diary recorder. Tap “Next” and it walks you through the day: diary → lesson → review → one clip or read.', when: 'Start here every day.' },
  ] },
  { hub: '出力 Output — speaking', items: [
    { ja: '日記', en: 'Diary', href: '#/today', what: 'Speak about the prompt for a minute or more. Gemini returns a corrected transcript, a natural rewrite, pronunciation and pitch notes, and flashcards.', when: 'Once a day — it keeps your streak.' },
    { ja: '練習', en: 'Practice', href: '#/practice', what: 'Longer conversations (café, hotel, chatting with a friend…) or drills, typed or spoken, with a small fix under each turn.', when: 'When you have 10+ minutes and want real back-and-forth.' },
    { ja: '記録', en: 'Calendar', href: '#/calendar', what: 'Your streak and every past entry and session, by day.', when: 'To look back at something you said.' },
  ] },
  { hub: '学習 Learn — input & memory', items: [
    { ja: '授業', en: 'Lessons', href: '#/lessons', what: 'One grammar point and a few words a day, picked from your own mistakes first, then your goals. Includes Mixed review and “What you already know”.', when: 'Daily, about 10 minutes (change it in lesson settings).' },
    { ja: '復習', en: 'Review', href: '#/review', what: 'Flashcards made from your corrections, lessons and clips. Say the answer out loud, then grade yourself. Big backlogs come in rounds of 25.', when: 'Daily — a few minutes.' },
    { ja: '聴解', en: 'Listen', href: '#/listen', what: 'Real Japanese YouTube clips: gist → details → dictation → full transcript → shadowing. Also Read (graded stories), Songs (line-by-line song breakdowns) and Pictures (describe a photo).', when: 'Daily for listening without subtitles.' },
    { ja: '目標', en: 'Targets', href: '#/targets', what: 'The grammar/words you’re trying to use in your diary. Three correct days = mastered.', when: 'Glance before recording.' },
    { ja: '間違い', en: 'Mistakes', href: '#/mistakes', what: 'Every correction you’ve had, grouped by type, with what comes up most.', when: 'Weekly, to spot patterns.' },
    { ja: '成長', en: 'Trends', href: '#/trends', what: 'Scores, speed, hesitation and pitch over time. “This week” is the weekly report; “Sounds” drills tricky sound pairs.', when: 'Weekly.' },
  ] },
  { hub: 'Behind the gear ⚙', items: [
    { ja: '設定', en: 'Settings', href: '#/settings', what: 'Gemini key, voice, sound effects, backups, Anki, reminders and your data.', when: 'Once, then rarely.' },
    { ja: '確認', en: 'Check my setup', href: '#/setup', what: 'Tests your key, voice, mic, storage, backups and Anki in one run.', when: 'If something isn’t working.' },
  ] },
];

export const SHORTCUTS = [
  ['/', 'Search everything'],
  ['?', 'This help page'],
  ['R', 'Today: start / stop recording'],
  ['Space or Enter', 'Review: show the answer'],
  ['1 2 3 4', 'Review: Again / Hard / Good / Easy'],
  ['Enter', 'Lessons, mixed review, dictation: check your answer'],
  ['Space', 'Songs: tap along · Stories: pause / resume'],
  ['Esc', 'Close help / search'],
];
