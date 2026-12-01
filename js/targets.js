// targets.js — "Use this today" practice targets built from past feedback. PURE (no DOM/IDB): node-testable.
//
// A target is a grammar pattern, word or expression the learner should try to USE in their next entries.
// Targets come from Gemini's `nextTargets` suggestions (or, as a fallback, from past corrections).
// Each day one active target is shown on the Today page; Gemini then checks whether the entry used it
// correctly (`analysis.targetCheck`). After MASTER_AFTER correct uses on different days it is "mastered".
//
// Target = {
//   id, kind: 'grammar'|'word'|'expression'|'correction', ja, meaning, example, exampleEn, why,
//   sourceEntryId, createdAt, status: 'active'|'mastered'|'retired',
//   uses: [{ entryId, date, used, correct }], correctDates: string[], lastPracticed: string|null
// }

export const MASTER_AFTER = 3;
export const MAX_ACTIVE = 12;
export const TARGET_KINDS = ['grammar', 'word', 'expression', 'correction'];

const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Dedupe key: strip spaces, 〜/~ and punctuation so "〜ことにする" == "ことにする". */
export function targetKey(ja) {
  return String(ja || '').replace(/[\s〜~～・、。,.!?！？「」()（）]/g, '').toLowerCase();
}

function makeTarget(s, { entryId, now }) {
  const ja = str(s.ja, 80);
  if (!ja) return null;
  return {
    id: `t-${now}-${Math.random().toString(36).slice(2, 7)}`,
    kind: TARGET_KINDS.includes(s.kind) ? s.kind : 'grammar',
    ja,
    meaning: str(s.meaning, 160),
    example: str(s.example, 200),
    exampleEn: str(s.exampleEn, 200),
    why: str(s.why, 240),
    sourceEntryId: entryId || null,
    createdAt: now,
    status: 'active',
    uses: [],
    correctDates: [],
    lastPracticed: null,
  };
}

/** Add Gemini's suggestions (deduped against ALL existing targets). Keeps at most MAX_ACTIVE active. */
export function mergeSuggestions(targets, suggestions, { entryId = null, now = Date.now() } = {}) {
  const out = (targets || []).slice();
  const keys = new Set(out.map((t) => targetKey(t.ja)));
  let active = out.filter((t) => t.status === 'active').length;
  for (const s of Array.isArray(suggestions) ? suggestions : []) {
    if (active >= MAX_ACTIVE) break;
    const t = s && makeTarget(s, { entryId, now });
    if (!t || keys.has(targetKey(t.ja))) continue;
    keys.add(targetKey(t.ja));
    out.push(t);
    active++;
  }
  return out;
}

/**
 * Fallback seed for entries analysed before targets existed: turn recent corrections into
 * "say it right" targets. corrections: [{ corrected, original, explanation, entryId }], newest first.
 */
export function seedFromCorrections(targets, corrections, { now = Date.now(), limit = 3 } = {}) {
  if ((targets || []).length) return targets || [];
  const suggestions = [];
  for (const c of corrections || []) {
    if (suggestions.length >= limit) break;
    if (!str(c.corrected)) continue;
    suggestions.push({
      kind: 'correction', ja: c.corrected,
      meaning: c.explanation ? str(c.explanation, 160) : '',
      why: c.original ? `You said 「${str(c.original, 60)}」 — try to say it correctly this time.` : '',
    });
  }
  return mergeSuggestions([], suggestions, { now });
}

/**
 * Which target to show today. Keeps today's pick stable (todayTarget = {date, id}); otherwise picks the
 * active target practised least recently (never-practised first, then oldest).
 */
export function pickTarget(targets, today, todayTarget) {
  const active = (targets || []).filter((t) => t.status === 'active');
  if (!active.length) return null;
  if (todayTarget?.date === today) {
    const kept = active.find((t) => t.id === todayTarget.id);
    if (kept) return kept;
  }
  return active.slice().sort((a, b) =>
    (a.lastPracticed || '').localeCompare(b.lastPracticed || '') || a.createdAt - b.createdAt)[0];
}

/** The next active target after `currentId` (for the Swap button). */
export function nextTarget(targets, currentId) {
  const active = (targets || []).filter((t) => t.status === 'active');
  if (active.length < 2) return active[0] || null;
  const i = active.findIndex((t) => t.id === currentId);
  return active[(i + 1) % active.length];
}

/**
 * Record Gemini's check of an entry against its target. Idempotent per entry (re-analysis replaces the
 * earlier result). Mastered after MASTER_AFTER correct uses on distinct dates.
 */
export function applyCheck(targets, targetId, check, { entryId, date }) {
  return (targets || []).map((t) => {
    if (t.id !== targetId) return t;
    const used = !!check?.used;
    const correct = used && !!check?.correct;
    const uses = t.uses.filter((u) => u.entryId !== entryId).concat([{ entryId, date, used, correct }]);
    const correctDates = [...new Set(uses.filter((u) => u.correct).map((u) => u.date))].sort();
    const lastPracticed = uses.map((u) => u.date).sort().pop() || null;
    const status = t.status === 'retired' ? 'retired'
      : correctDates.length >= MASTER_AFTER ? 'mastered' : 'active';
    return { ...t, uses, correctDates, lastPracticed, status };
  });
}

export function setStatus(targets, id, status) {
  return (targets || []).map((t) => (t.id === id ? { ...t, status } : t));
}
