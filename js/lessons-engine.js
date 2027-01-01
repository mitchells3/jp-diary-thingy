// lessons-engine.js — 授業 Lessons: queue, daily plan, language ladder, lock-in cards, progress records.
// PURE (no DOM / no IndexedDB / no network): node-testable. The views and app.js do the I/O.
//
// Progress record (IndexedDB store `progress`, keyPath id = content id):
//   { id, kind:'grammar'|'vocab', lang, status:'new'|'learning'|'known'|'mastered',
//     source:'weak'|'curriculum'|'goal'|'custom', firstSeenAt, lastSeenAt, lessonCount,
//     pretest?:'right'|'close'|'other', doneDates?:string[] /* local dates a lesson on it was finished */,
//     targetId?:string /* the 今日の目標 target made at lock-in */ }

import { activeLang } from './lang.js';
import { review as srsReview } from './srs.js';
import { targetKey } from './targets.js';
import { levelDistance, levelRank, normLevel } from './level.js';

export const LESSON_DEFAULTS = {
  lessonMinutes: 10,
  lessonGoals: ['travel', 'friends'],
  lessonTopics: [],
  lessonSplit: false,
  lessonJaLevel: 'auto',
};
export const MINUTE_OPTIONS = [5, 10, 15, 20];
export const JA_LEVELS = ['auto', 'en', 'mixed', 'ja'];
export const PROGRESS_STATUSES = ['new', 'learning', 'known', 'mastered'];
export const PROGRESS_SOURCES = ['weak', 'curriculum', 'goal', 'custom'];
export const KNOWN_AFTER_USES = 3; // correct uses in entries/sessions before a point counts as already known
export const RECENT_DAYS = 14;     // weak-point recency half-life-ish window
const DAY = 86400000;

// Fallback goals when js/content isn't available (same ids as the content contract).
export const FALLBACK_GOALS = {
  travel: { ja: '旅行', en: 'Travel', desc: 'Hotels, restaurants, shopping, transport: plus the keigo staff use with you' },
  friends: { ja: '友だち', en: 'Friends & daily life', desc: 'Casual speech, plans, feelings, social media' },
  jlpt: { ja: '学校', en: 'JLPT / exams', desc: 'Core vocab and grammar for your JLPT level' },
  work: { ja: '仕事', en: 'Part-time work', desc: 'Keigo you say: customers, phone, your manager' },
};

/** The goals that have words in this language. Korean starter words only cover travel and friends. */
export function goalsFor(goals = FALLBACK_GOALS, lang = activeLang()) {
  if (lang !== 'ko') return goals;
  return {
    travel: { ja: '여행', en: 'Travel', desc: 'Cafés, restaurants, hotels, shopping, transport' },
    friends: { ja: '친구', en: 'Friends & daily life', desc: 'Greetings, introductions, plans, feelings' },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------------------------------------------
const s = (v) => (typeof v === 'string' ? v.trim() : '');
const arr = (v) => (Array.isArray(v) ? v : []);

/** Local 'YYYY-MM-DD' (never toISOString). */
export function dateOf(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Whole local days since 1970-01-01 for a 'YYYY-MM-DD' (used to alternate days). */
export function dayNumber(date) {
  const [y, m, d] = String(date).split('-').map(Number);
  return Math.round(Date.UTC(y, (m || 1) - 1, d || 1) / DAY);
}

const reCache = new Map();
/** Compile a regex source from content safely (bad sources → null, never throw). */
export function compile(src, flags = 'u') {
  const k = `${flags}|${src}`;
  if (reCache.has(k)) return reCache.get(k);
  let re = null;
  try { if (s(src)) re = new RegExp(src, flags); } catch { re = null; }
  reCache.set(k, re);
  return re;
}
const titleKey = (t) => targetKey(String(t || '').replace(/[〜~～]/g, ''));

/** Does `text` use the grammar point (detect.uses, else its title without 〜)? */
export function usesPoint(point, text) {
  const t = s(text);
  if (!t || !point) return false;
  const uses = arr(point.detect?.uses);
  if (uses.length) return uses.some((src) => compile(src)?.test(t));
  const k = titleKey(point.title);
  return k.length >= 2 && targetKey(t).includes(k);
}
/** First typical-mistake match: { note } | null. */
export function mistakeFor(point, text) {
  const t = s(text);
  if (!t) return null;
  for (const m of arr(point?.detect?.mistakes)) {
    if (compile(m?.re)?.test(t)) return { note: s(m.note) };
  }
  return null;
}
/** Spans of the pattern in a sentence for highlighting: [{ text, hit:boolean }]. */
export function highlightSpans(text, point, extra = []) {
  const t = String(text ?? '');
  const ranges = [];
  for (const src of arr(point?.detect?.uses)) {
    const re = compile(src, 'gu');
    if (!re) continue;
    re.lastIndex = 0;
    let m, guard = 0;
    while ((m = re.exec(t)) && guard++ < 50) {
      if (!m[0]) { re.lastIndex++; continue; }
      ranges.push([m.index, m.index + m[0].length]);
    }
  }
  for (const h of arr(extra)) {
    const x = s(h);
    if (!x) continue;
    let i = t.indexOf(x);
    while (i >= 0) { ranges.push([i, i + x.length]); i = t.indexOf(x, i + x.length); }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
  }
  const out = [];
  let pos = 0;
  for (const [a, b] of merged) {
    if (a > pos) out.push({ text: t.slice(pos, a), hit: false });
    out.push({ text: t.slice(a, b), hit: true });
    pos = b;
  }
  if (pos < t.length) out.push({ text: t.slice(pos), hit: false });
  return out.length ? out : [{ text: t, hit: false }];
}

/** Offline answer matcher (used when lesson-ai's localAnswerMatch isn't available). */
export function normaliseAnswer(v) {
  return String(v ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\s　。、．，,.!?！？「」『』（）()…・~〜～"'“”]/g, '');
}
export function simpleMatch(answer, accept) {
  const a = normaliseAnswer(answer);
  if (!a) return false;
  return arr(accept).some((x) => normaliseAnswer(x) === a);
}

/** Deterministic shuffle (seeded by a string) so options don't jump around on repaint/resume. */
export function seededShuffle(list, seed = '') {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    const j = Math.abs(h) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------------------------------------------------------
// learner signals
// ---------------------------------------------------------------------------------------------------------------

/**
 * The learner's own Japanese sentences (diary transcripts + finished practice user turns), with the
 * originals of corrected sentences flagged so "uses correctly" can skip them.
 * -> [{ text, at, date, source:'entry'|'session' }]
 */
export function learnerSentences(entries, sessions) {
  const out = [];
  for (const e of arr(entries)) {
    const at = Number(e?.createdAt) || 0;
    for (const t of arr(e?.analysis?.transcript)) if (s(t?.text)) out.push({ text: s(t.text), at, date: e.date, source: 'entry' });
  }
  for (const ses of arr(sessions)) {
    for (const t of arr(ses?.turns)) {
      if (t?.role !== 'user' || t.pending || t.error || !s(t.ja)) continue;
      out.push({ text: s(t.ja), at: Number(t.at) || Number(ses.createdAt) || 0, date: ses.date, source: 'session',
        wrong: !!(t.correction?.needed && t.correction.type !== 'none') });
    }
  }
  return out;
}

/** Practice summaries' patterns the learner didn't use: [{ ja, at }]. */
export function avoidedPatterns(sessions) {
  const out = [];
  for (const ses of arr(sessions)) {
    for (const pr of arr(ses?.summary?.patternResults)) {
      if (pr && !pr.used && s(pr.ja)) out.push({ ja: s(pr.ja), at: Number(ses.endedAt || ses.createdAt) || 0 });
    }
  }
  return out;
}

/**
 * Weak points: grammar points the learner gets wrong. mistakes = util.collectMistakes(...) shape
 * ({ original, corrected, note, at, date }); targets = practice targets (active ones count).
 * -> Map(pointId -> { score, count, weekCount, example, avoided, target })
 */
export function weakSignals(points, { mistakes = [], targets = [], avoided = [], now = Date.now() } = {}) {
  const out = new Map();
  const bump = (id, w, patch = {}) => {
    const cur = out.get(id) || { score: 0, count: 0, weekCount: 0, example: '', exampleCount: 0, examples: new Map(), avoided: 0, target: false };
    cur.score += w;
    Object.assign(cur, patch);
    out.set(id, cur);
    return cur;
  };
  const recency = (at) => {
    const age = Math.max(0, (now - (Number(at) || 0)) / DAY);
    return 1 + Math.exp(-age / RECENT_DAYS); // 1..2: recent mistakes weigh up to double
  };
  for (const p of arr(points)) {
    for (const m of arr(mistakes)) {
      const orig = s(m.original), corr = s(m.corrected);
      const byMistake = !!(orig && mistakeFor(p, orig));
      const byCorrection = !!(corr && usesPoint(p, corr) && !(orig && usesPoint(p, orig)));
      if (!byMistake && !byCorrection) continue;
      const c = bump(p.id, recency(m.at));
      c.count++;
      if (now - (Number(m.at) || 0) <= 7 * DAY) c.weekCount++;
      if (orig) {
        const n = (c.examples.get(orig) || 0) + 1;
        c.examples.set(orig, n);
        if (n > c.exampleCount) { c.exampleCount = n; c.example = orig; }
      }
    }
    for (const t of arr(targets)) {
      if (t?.status !== 'active' || t.lessonId === p.id) continue;
      const hit = titleKey(t.ja) && (titleKey(t.ja) === titleKey(p.title) || usesPoint(p, t.ja) || usesPoint(p, t.example));
      if (hit) bump(p.id, 1.5, { target: true });
    }
    for (const a of arr(avoided)) {
      if (titleKey(a.ja) === titleKey(p.title) || usesPoint(p, a.ja)) { const c = bump(p.id, 0.75); c.avoided++; }
    }
  }
  for (const v of out.values()) delete v.examples;
  return out;
}

/** Points the learner already uses correctly ≥ KNOWN_AFTER_USES times (distinct sentences). -> Set(id) */
export function knownByUse(points, sentences, mistakes = []) {
  const wrong = new Set(arr(mistakes).map((m) => normaliseAnswer(m.original)).filter(Boolean));
  const known = new Set();
  for (const p of arr(points)) {
    const seen = new Set();
    for (const x of arr(sentences)) {
      if (x.wrong) continue;
      const k = normaliseAnswer(x.text);
      if (!k || seen.has(k) || wrong.has(k)) continue;
      if (usesPoint(p, x.text) && !mistakeFor(p, x.text)) seen.add(k);
      if (seen.size >= KNOWN_AFTER_USES) { known.add(p.id); break; }
    }
  }
  return known;
}

/** Human label for why a weak point is queued (mockup: "your mistakes ×2", "avoided in Practice"). */
export function weakReason(sig) {
  if (!sig) return '';
  if (sig.exampleCount >= 2 && sig.example) return `said ${sig.example} ×${sig.exampleCount}${sig.weekCount >= sig.exampleCount ? ' this week' : ''}`;
  if (sig.count) return `your mistakes ×${sig.count}`;
  if (sig.target) return 'one of your targets';
  if (sig.avoided) return 'avoided in Practice';
  return 'your weak point';
}

// ---------------------------------------------------------------------------------------------------------------
// queues
// ---------------------------------------------------------------------------------------------------------------
const progMap = (progress) => new Map(arr(progress).map((p) => [p.id, p]));

/**
 * Grammar queue: weak points first (score desc), then at most one "comes back" point (v7), then Tae Kim order. Skips 'known'/'mastered' points and
 * points the learner already uses correctly; points already taught come back only as weak points with a
 * mistake made after their last lesson.
 * -> [{ id, point, source:'weak'|'curriculum', reason, score }]
 */
export function grammarQueue({ points = [], progress = [], mistakes = [], targets = [], sentences = [], avoided = [], comeback = null, now = Date.now(), level = '' } = {}) {
  const prog = progMap(progress);
  const sorted = arr(points).slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const known = knownByUse(sorted, sentences, mistakes);
  const weak = weakSignals(sorted, { mistakes, targets, avoided, now });
  const out = [];
  const used = new Set();
  const skip = (p) => {
    const st = prog.get(p.id)?.status;
    return st === 'known' || st === 'mastered' || known.has(p.id);
  };
  // Points well below the learner's level (two+ levels, or the N5 starter track for anyone above N5) never become a
  // full "weak point" lesson: an N3 learner's particle slip gets a Fix-it card, not a beginner lesson on を.
  const tooEasy = (p) => !!level && !!levelRank(p.level) && (levelRank(p.level) <= levelRank(normLevel(level)) - 2
    || (normLevel(p.level) === 'N5' && normLevel(level) !== 'N5'));
  const weakList = sorted.filter((p) => weak.has(p.id) && !skip(p) && !tooEasy(p)).filter((p) => {
    const pr = prog.get(p.id);
    if (!pr || pr.status === 'new') return true;
    // taught already: only again if a mistake / target came after the last lesson
    const last = Number(pr.lastSeenAt) || 0;
    return arr(mistakes).some((m) => (Number(m.at) || 0) > last && (mistakeFor(p, m.original) || (usesPoint(p, m.corrected) && !usesPoint(p, m.original))));
  }).sort((a, b) => weak.get(b.id).score - weak.get(a.id).score || (a.order ?? 0) - (b.order ?? 0));
  for (const p of weakList) {
    used.add(p.id);
    out.push({ id: p.id, point: p, source: 'weak', reason: weakReason(weak.get(p.id)), score: weak.get(p.id).score });
  }
  // v7 "comes back" (retention.js comebackFor): ONE learned point the learner isn't using / is shaky on — after the true
  // weak points, before new curriculum points. Ignored if it's already queued as a weak point.
  // A list = today's rotation order: the first one not already queued as a weak point wins (so the slot isn't lost).
  const cb = (Array.isArray(comeback) ? comeback : [comeback]).find((c) => c?.id && !used.has(c.id));
  if (cb) {
    const p = sorted.find((x) => x.id === cb.id) || cb.point;
    if (p) {
      used.add(p.id);
      out.push({ id: p.id, point: p, source: 'comeback', reason: s(cb.reason) || 'Comes back: you learned this but haven’t used it yet', status: cb.status || '', score: 0 });
    }
  }
  // New curriculum points in Tae Kim order; with a level, points two or more levels BELOW it go last ("easier review").
  // N5 starter points (level 'N5') also go last for anyone above N5 — they're the beginner track, not review material.
  const easy = tooEasy;
  const later = [];
  for (const p of sorted) {
    if (used.has(p.id) || skip(p)) continue;
    const st = prog.get(p.id)?.status;
    if (st && st !== 'new') continue; // taught already
    if (easy(p)) later.push({ id: p.id, point: p, source: 'curriculum', reason: `Easier review (${p.level}) — tap “I know this” to skip`, score: 0 });
    else out.push({ id: p.id, point: p, source: 'curriculum', reason: activeLang() === 'ko' ? 'Next on the beginner path' : 'Tae Kim order', score: 0 });
  }
  return out.concat(later);
}

/**
 * Honest note for the Lessons home when the content doesn't reach down to the learner's level
 * (today: N5 — the grammar starts at late N4). '' when nothing to say.
 */
export function levelNote(level, points = []) {
  if (activeLang() === 'ko') return '';
  const l = normLevel(level);
  if (l !== 'N5' || arr(points).some((p) => p?.level === 'N5')) return '';
  return 'Lessons start at late N4 — an N5 starter track is coming. Until then, take the first points slowly; your diary feedback is pitched at N5.';
}

/**
 * Vocabulary gaps from the learner's own speech: corrections that introduced a content word
 * (the learner didn't know it), and English words they fell back on that match a word's meaning.
 * -> Map(itemId -> { score, reason })
 */
export function vocabGaps(items, { mistakes = [], sentences = [] } = {}) {
  const out = new Map();
  const add = (id, w, reason) => {
    const c = out.get(id) || { score: 0, reason };
    c.score += w; out.set(id, c);
  };
  const english = new Map(); // word -> count
  for (const x of arr(sentences)) {
    for (const w of String(x.text).toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []) english.set(w, (english.get(w) || 0) + 1);
  }
  const STOP = new Set(['the', 'and', 'for', 'you', 'are', 'with', 'something', 'someone', 'thing', 'very', 'about', 'from', 'that', 'this', 'into', 'have', 'get', 'got', 'one', 'not']);
  for (const it of arr(items)) {
    const word = s(it.word), reading = s(it.reading);
    if (!word) continue;
    for (const m of arr(mistakes)) {
      const corr = s(m.corrected), orig = s(m.original);
      if (corr.includes(word) && !orig.includes(word) && !(reading && orig.includes(reading))) add(it.id, 2, 'from your corrections');
    }
    const meaningWords = new Set((String(it.meaning || '').toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).filter((w) => !STOP.has(w)));
    for (const w of meaningWords) if (english.has(w)) add(it.id, 1.5 * english.get(w), 'you said it in English');
  }
  return out;
}

/**
 * Vocab queue: own gaps first, then items for the learner's goals by importance (goals take turns,
 * starting goal rotates by day), then custom-topic picks. Skips words already taught/known. With `level`, the jlpt
 * goal prefers words tagged at the learner's level or one above, then untagged, then easier/harder ones.
 * -> [{ id, item, source:'weak'|'goal'|'custom', reason, goal }]
 */
export function vocabQueue({ items = [], progress = [], goals = [], customIds = [], mistakes = [], sentences = [], date = '', goalInfo = FALLBACK_GOALS, level = '' } = {}) {
  const prog = progMap(progress);
  const fresh = (it) => { const st = prog.get(it.id)?.status; return !st || st === 'new'; };
  const pool = arr(items).filter(fresh);
  const out = [];
  const used = new Set();
  const gaps = vocabGaps(pool, { mistakes, sentences });
  const wordTooEasy = (it) => !!level && !!levelRank(it.jlpt) && levelRank(it.jlpt) <= levelRank(normLevel(level)) - 2;
  for (const it of pool.filter((x) => gaps.has(x.id) && !wordTooEasy(x)).sort((a, b) => gaps.get(b.id).score - gaps.get(a.id).score)) {
    used.add(it.id);
    out.push({ id: it.id, item: it, source: 'weak', reason: gaps.get(it.id).reason, goal: arr(it.goals)[0] || '' });
  }
  const custom = new Set(arr(customIds));
  const gs = arr(goals).filter(Boolean);
  if (gs.length) {
    const start = date ? dayNumber(date) % gs.length : 0;
    const order = gs.slice(start).concat(gs.slice(0, start));
    // tier = importance (1-3); for the jlpt goal with a known level, + 3 × how far the word's JLPT tag is from the level
    const tier = (g, it) => (it.importance || 3) + (g === 'jlpt' && level ? 3 * Math.min(4, levelDistance(it.jlpt, level)) : 0);
    const byGoal = new Map(order.map((g) => [g, pool.filter((it) => arr(it.goals).includes(g))
      .map((it, i) => ({ it, i })).sort((a, b) => tier(g, a.it) - tier(g, b.it) || a.i - b.i).map((x) => x.it)]));
    // goals take turns by topic block so a day's set stays on one topic (mockup: "6 words · 旅行 At the hotel")
    for (let imp = 1; imp <= 15; imp++) {
      for (const g of order) {
        for (const it of byGoal.get(g)) {
          if (tier(g, it) !== imp || used.has(it.id)) continue;
          used.add(it.id);
          const gi = goalInfo?.[g];
          out.push({ id: it.id, item: it, source: 'goal', reason: `From your goal: ${gi?.en || g}`, goal: g });
        }
      }
    }
  }
  for (const it of pool) {
    if (used.has(it.id) || !custom.has(it.id)) continue;
    used.add(it.id);
    out.push({ id: it.id, item: it, source: 'custom', reason: 'From your topics', goal: '' });
  }
  return out;
}

/** Local custom-topic match (when lesson-ai can't pick): item topic / meaning / example mention the topic. */
export function matchTopics(items, topics) {
  const ts = arr(topics).map((t) => s(t).toLowerCase()).filter((t) => t.length >= 2);
  if (!ts.length) return [];
  return arr(items).filter((it) => {
    const hay = [it.topic, it.meaning, it.example?.en, it.word, it.reading].map((x) => String(x || '').toLowerCase()).join(' ');
    return ts.some((t) => hay.includes(t));
  }).map((it) => it.id);
}

// ---------------------------------------------------------------------------------------------------------------
// daily plan
// ---------------------------------------------------------------------------------------------------------------

/** How much a day holds. 5 → grammar OR words (alternating days), 10 → 1+6, 15 → 1+10, 20+ → 2+10. */
export function planSize(minutes, date = '') {
  const m = Number(minutes) || 10;
  if (m <= 5) {
    const grammarDay = date ? dayNumber(date) % 2 === 0 : true;
    return grammarDay ? { grammar: 1, words: 0, alt: 'grammar' } : { grammar: 0, words: 6, alt: 'words' };
  }
  if (m <= 10) return { grammar: 1, words: 6 };
  if (m <= 15) return { grammar: 1, words: 10 };
  return { grammar: 2, words: 10 };
}

/**
 * Pick the day's words: start with the queue's first word and keep its goal+topic together, then fill.
 */
export function pickWords(vq, n) {
  if (n <= 0 || !vq.length) return [];
  // Keep sets coherent: take whole goal+topic clusters in queue order (first cluster first), so a set is
  // e.g. 6 restaurant words, or 4 restaurant + 2 konbini — never 5 restaurant words plus one stray friends word.
  const key = (x) => `${x.source}|${x.goal || ''}|${x.item?.topic || ''}`;
  const clusters = new Map();
  for (const x of vq) { const k = key(x); if (!clusters.has(k)) clusters.set(k, []); clusters.get(k).push(x); }
  const groups = [...clusters.values()];
  const firstGoal = vq[0].goal || '';
  const picked = [];
  // pass 1: clusters of the first word's goal; pass 2: anything else. Skip a cluster that would add only 1 word
  // unless nothing else can fill the set.
  for (const pass of [1, 2, 3]) {
    for (const g of groups) {
      if (picked.length >= n) break;
      if (picked.includes(g[0])) continue;
      if (pass === 1 && (g[0].goal || '') !== firstGoal) continue;
      const room = n - picked.length;
      if (room === 1 && picked.length) continue;   // a 5-word set beats 5 + 1 stray word from another topic
      if (pass < 3 && g.length === 1 && picked.length) continue;
      picked.push(...g.slice(0, room));
    }
  }
  return picked;
}

/**
 * The day's plan from the two queues. If one kind is empty on a 5-minute day, the other kind is used.
 * -> { date, minutes, grammar:[queue items], words:[queue items], estMinutes }
 */
export function dailyPlan({ minutes = 10, date = '', gq = [], vq = [] } = {}) {
  let { grammar, words } = planSize(minutes, date);
  if (Number(minutes) <= 5) {
    if (grammar && !gq.length) { grammar = 0; words = 6; }
    else if (words && !vq.length) { words = 0; grammar = 1; }
  }
  const g = gq.slice(0, grammar);
  const w = pickWords(vq, words);
  return { date, minutes: Number(minutes) || 10, grammar: g, words: w, estMinutes: estimateMinutes(g.length, w.length) };
}
export function estimateMinutes(nGrammar, nWords) {
  return Math.max(nGrammar || nWords ? 3 : 0, Math.round(nGrammar * 6 + nWords * 0.7));
}

/** "Coming up" after today's plan (mockup: next three with their reason). */
export function comingUp(gq, plan, n = 3) {
  const inPlan = new Set(arr(plan?.grammar).map((x) => x.id));
  return arr(gq).filter((x) => !inPlan.has(x.id)).slice(0, n);
}

// ---------------------------------------------------------------------------------------------------------------
// language ladder
// ---------------------------------------------------------------------------------------------------------------

/** 'auto': en while < 5 points mastered, mixed 5–14, ja 15+. Explicit settings win. */
export function ladderMode(setting, masteredCount) {
  if (setting === 'en' || setting === 'mixed' || setting === 'ja') return setting;
  const n = Number(masteredCount) || 0;
  return n >= 15 ? 'ja' : n >= 5 ? 'mixed' : 'en';
}
/** Mastered grammar points: progress 'mastered', or its lock-in target mastered. */
export function masteredCount(progress, targets = []) {
  const masteredTargets = new Set(arr(targets).filter((t) => t?.status === 'mastered').map((t) => t.id));
  return arr(progress).filter((p) => p.kind === 'grammar' && (p.status === 'mastered' || (p.targetId && masteredTargets.has(p.targetId)))).length;
}

// ---------------------------------------------------------------------------------------------------------------
// progress
// ---------------------------------------------------------------------------------------------------------------

/** Validate / normalise a progress record (import + migration). Returns null for junk. */
export function normaliseProgress(rec) {
  if (!rec || typeof rec !== 'object' || !s(rec.id)) return null;
  const kind = rec.kind === 'vocab' ? 'vocab' : rec.kind === 'grammar' ? 'grammar' : null;
  if (!kind) return null;
  const out = {
    ...rec,
    id: s(rec.id), kind, lang: s(rec.lang) || 'ja',
    status: PROGRESS_STATUSES.includes(rec.status) ? rec.status : 'new',
    source: PROGRESS_SOURCES.includes(rec.source) ? rec.source : 'curriculum',
    firstSeenAt: Number(rec.firstSeenAt) || null,
    lastSeenAt: Number(rec.lastSeenAt) || null,
    lessonCount: Math.max(0, Math.floor(Number(rec.lessonCount) || 0)),
    doneDates: [...new Set(arr(rec.doneDates).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))))].sort(),
  };
  if (!['right', 'close', 'other'].includes(out.pretest)) delete out.pretest;
  return out;
}

/** Progress after finishing (or skipping) a lesson. */
export function progressAfter(prev, { id, kind, lang = 'ja', source = 'curriculum', status = 'learning', pretest, targetId, now = Date.now(), finished = true } = {}) {
  const base = normaliseProgress(prev) || { id, kind, lang, status: 'new', source, firstSeenAt: now, lastSeenAt: null, lessonCount: 0, doneDates: [] };
  const next = { ...base, lang: base.lang || lang, lastSeenAt: now, firstSeenAt: base.firstSeenAt || now };
  if (!prev || base.status === 'new') next.source = PROGRESS_SOURCES.includes(source) ? source : 'curriculum';
  // never demote: mastered/known stay unless the caller explicitly asks for 'known'
  const rank = { new: 0, learning: 1, known: 2, mastered: 3 };
  next.status = (rank[status] ?? 1) >= (rank[base.status] ?? 0) ? status : base.status;
  if (finished) {
    next.lessonCount = base.lessonCount + 1;
    next.doneDates = [...new Set([...base.doneDates, dateOf(now)])].sort();
  }
  if (pretest && ['right', 'close', 'other'].includes(pretest)) next.pretest = pretest;
  if (targetId) next.targetId = targetId;
  return next;
}

/** Progress records to update because their lock-in target got mastered. */
export function syncMastery(progress, targets) {
  const mastered = new Set(arr(targets).filter((t) => t?.status === 'mastered').map((t) => t.id));
  return arr(progress).filter((p) => p.kind === 'grammar' && p.targetId && mastered.has(p.targetId) && p.status !== 'mastered')
    .map((p) => ({ ...p, status: 'mastered' }));
}

/** Streak pseudo-entries: one per local date with a finished lesson (durationSec = minSeconds, like sessions). */
export function lessonPseudoEntries(progress, minSeconds = 60) {
  const dates = new Set();
  for (const p of arr(progress)) for (const d of arr(p.doneDates)) dates.add(d);
  return [...dates].sort().map((date) => ({ id: `lesson-${date}`, date, createdAt: 0, durationSec: Number(minSeconds) || 60, pseudo: 'lesson' }));
}

export const DB_STORES = [['entries', 1], ['audio', 1], ['cards', 1], ['settings', 1], ['sessions', 2], ['progress', 3]];
/** IndexedDB upgrade plan: which stores a database at `oldVersion` with `existing` stores needs. */
export function storesToCreate(existing, oldVersion) {
  const have = new Set(arr(existing));
  // Purely additive: only missing stores are created; existing stores (and their data) are never touched,
  // whatever oldVersion says (a half-finished earlier upgrade just gets its missing stores).
  void oldVersion;
  return DB_STORES.filter(([name]) => !have.has(name)).map(([n]) => n);
}

// ---------------------------------------------------------------------------------------------------------------
// lock-in
// ---------------------------------------------------------------------------------------------------------------

/** The practice target for a grammar point (merge into targets with kind 'grammar'). */
export function targetFromPoint(point) {
  const ex = arr(point?.examples)[0] || {};
  return { kind: 'grammar', ja: s(point?.title), meaning: s(point?.meaning), example: s(ex.ja), exampleEn: s(ex.en), why: 'From lesson' };
}

/** First match of the pattern in a sentence (for blanking). */
function patternMatch(point, text) {
  for (const src of arr(point?.detect?.uses)) {
    const m = compile(src)?.exec(String(text || ''));
    if (m && m[0]) return m[0];
  }
  return '';
}

/** 'Korean' / 'Japanese' for a grammar point or word (content items carry `lang`; ids start with it too). */
const studyName = (x) => (x?.lang === 'ko' || /^ko\./.test(s(x?.id)) ? 'Korean' : 'Japanese');

/**
 * Raw active-recall card specs for a finished grammar lesson (the app runs each through ai.fixRecallCard).
 * 2 cloze (fill) + 1 say-it + 1 fix-it if the pretest / say step had an error.
 * wrong = { said, corrected, note } | null
 */
export function grammarCardSpecs(point, { wrong = null } = {}) {
  const out = [];
  const title = s(point?.title);
  const fills = arr(point?.checks).filter((c) => c?.type === 'fill' && s(c.prompt).includes('＿＿') && arr(c.accept).length);
  for (const c of fills.slice(0, 2)) {
    const ans = s(c.accept[0]);
    const full = s(c.prompt).replace(/＿＿+/, ans);
    out.push({ kind: 'grammar', front: `${s(c.prompt)}${c.promptEn ? `\n${s(c.promptEn)}` : ''}`, back: `${full}${c.why ? ` — ${s(c.why)}` : ''}`, answer: ans, note: `${title} · ${s(point.meaning)}` });
  }
  // top up from examples by blanking the pattern
  for (const ex of arr(point?.examples)) {
    if (out.length >= 2) break;
    const m = patternMatch(point, ex.ja);
    if (!m) continue;
    if (out.some((c) => c.back.startsWith(s(ex.ja)))) continue;
    out.push({ kind: 'grammar', front: `${s(ex.ja).replace(m, '＿＿')}${ex.en ? `\n${s(ex.en)}` : ''}`, back: `${s(ex.ja)} — ${title}`, answer: m, note: `${title} · ${s(point.meaning)}` });
  }
  const sayEx = arr(point?.examples).find((e) => s(e.en) && s(e.ja) && !out.some((c) => c.back.startsWith(s(e.ja)))) || arr(point?.examples)[0];
  if (sayEx?.ja && sayEx?.en) {
    out.push({ kind: 'grammar', front: `Say it in ${studyName(point)} (use ${title}): “${s(sayEx.en)}”`, back: s(sayEx.ja), answer: s(sayEx.ja), note: s(point.meaning) });
  }
  if (wrong && s(wrong.said) && s(wrong.corrected) && normaliseAnswer(wrong.said) !== normaliseAnswer(wrong.corrected)) {
    out.push({ kind: 'grammar', front: `Fix it: 「${s(wrong.said)}」`, back: `${s(wrong.corrected)}${wrong.note ? ` — ${s(wrong.note)}` : ''}`, answer: s(wrong.corrected), note: `${title} · you said this in a lesson` });
  }
  return out;
}

/** One say-it card per word: front = English meaning + context, back = word + reading + example. */
export function vocabCardSpec(item, example = null) {
  const ex = example?.ja ? example : item?.example || {};
  const ctx = [s(item?.topic) ? s(item.topic) : '', s(ex.en) ? `e.g. “${s(ex.en)}”` : ''].filter(Boolean).join(' · ');
  return {
    kind: 'vocab',
    front: `Say it in ${studyName(item)}: ${s(item?.meaning)}${ctx ? `\n(${ctx})` : ''}`,
    back: `${s(item?.word)}（${s(item?.reading)}） — ${s(ex.ja)}`.replace(/ — $/, ''),
    answer: s(item?.word),
    note: item?.hear?.ja ? `You’ll hear: ${s(item.hear.ja)}` : '',
  };
}

/** Does a card front give its answer away? (word, reading or the blanked answer present) */
export function frontLeaksAnswer(front, answers) {
  const f = normaliseAnswer(front);
  return arr(answers).some((a) => { const x = normaliseAnswer(a); return x.length >= 1 && f.includes(x); });
}

/** Review schedule labels for a new card graded 'good' each time: Tomorrow · 3 days · 1 week · 3 weeks. */
export function reviewSchedule(steps = 4, now = Date.UTC(2026, 0, 5, 12)) {
  let c = { due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0 };
  const out = [];
  let t = now;
  for (let i = 0; i < steps; i++) {
    c = srsReview(c, 'good', t);
    out.push(intervalLabel(c.interval));
    t = c.due;
  }
  return out;
}
export function intervalLabel(days) {
  const d = Number(days) || 0;
  if (d <= 1) return 'Tomorrow';
  if (d < 7) return `${d} days`;
  if (d < 28) { const w = Math.round(d / 7); return w === 1 ? '1 week' : `${w} weeks`; }
  const m = Math.round(d / 30); return m <= 1 ? '1 month' : `${m} months`;
}

// ---------------------------------------------------------------------------------------------------------------
// lesson content helpers (static fallbacks for AI steps)
// ---------------------------------------------------------------------------------------------------------------

/** Static comprehension MCQ: what the pattern expresses vs its contrasts. */
export function staticComprehension(point) {
  const right = s(point?.meaning);
  const wrongs = arr(point?.contrasts).map((c) => s(c.meaning)).filter((m) => m && m !== right).slice(0, 3);
  if (!right || !wrongs.length) return null;
  const opts = seededShuffle([right, ...wrongs], point.id);
  return { prompt: `What does ${s(point.title)} express in these sentences?`, options: opts, answer: opts.indexOf(right),
    why: `${s(point.title)}: ${right}.` };
}

/** 3–5 quick checks, interleaving types (mcq / fill / transform), AI extras mixed in after the static ones. */
export function pickChecks(point, extra = [], n = 4) {
  const valid = (c) => c && (c.type === 'mcq' ? arr(c.options).length >= 2 && Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.options.length
    : (c.type === 'fill' || c.type === 'transform') && arr(c.accept).length > 0) && s(c.prompt);
  const all = [...arr(point?.checks).filter(valid), ...arr(extra).filter(valid)];
  const byType = { mcq: [], fill: [], transform: [] };
  for (const c of all) byType[c.type].push(c);
  const order = ['mcq', 'fill', 'transform'];
  const out = [];
  let i = 0;
  while (out.length < n && order.some((t) => byType[t].length)) {
    const t = order[i++ % 3];
    if (byType[t].length) out.push(byType[t].shift());
  }
  return out;
}

/** MCQ for "listen and pick": the item's meaning among other words' meanings. */
export function wordMcq(item, others, seed = '') {
  const right = s(item?.meaning);
  const wrongs = [...new Set(arr(others).filter((o) => o.id !== item.id).map((o) => s(o.meaning)).filter((m) => m && m !== right))];
  const pick = seededShuffle(wrongs, `${seed}${item.id}`).slice(0, 3);
  const opts = seededShuffle([right, ...pick], `${seed}o${item.id}`);
  return { options: opts, answer: opts.indexOf(right) };
}
