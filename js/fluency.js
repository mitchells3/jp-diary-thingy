// fluency.js — 4/3/2 retelling drill (Nation & Maurice): tell the SAME story three times in less and less time.
// PURE (no DOM, no DB) — node-testable. The view is js/views/fluency.js (#/practice/fluency).
//   VARIANTS / roundsFor()      90/60/45 s (default) or 3/2/1.5 min
//   roundMetrics(AudioMetrics)  per-round on-device numbers (pace, pauses, speaking-time ratio)
//   typedMetrics(text, sec)     the quiet-mode (typed) variant: characters and characters/min
//   compareRounds(rounds, mode) round 1 vs round 3: which numbers got better, by how much
//   countMorae()/moraRate()     morae from a kana reading (Gemini's round-3 transcript) → morae per second
//   buildFeedbackPrompt()/FEEDBACK_SCHEMA/normaliseFeedback()  the one optional Gemini call at the end
//   fluencyRecord()/pushFluencyLog()  history in settings.fluencyLog (newest last, capped)

export const VARIANTS = {
  short: { id: 'short', label: '90 / 60 / 45 s', rounds: [90, 60, 45] },
  long: { id: 'long', label: '3 / 2 / 1½ min', rounds: [180, 120, 90] },
};
export const LOG_MAX = 40;
export const MIN_ROUND_SEC = 5; // a recording shorter than this doesn't count as a round

export function roundsFor(variant) { return (VARIANTS[variant] || VARIANTS.short).rounds.slice(); }
export const normVariant = (v) => (VARIANTS[v] ? v : 'short');

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const r1 = (v) => Math.round(num(v) * 10) / 10;
const r2 = (v) => Math.round(num(v) * 100) / 100;

/** 1:05 / 0:45 for a countdown. */
export function clock(sec) {
  const s = Math.max(0, Math.ceil(num(sec)));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * On-device numbers for one spoken round from js/audio-analysis.js AudioMetrics.
 * Pauses are per minute so rounds of different length compare fairly.
 */
export function roundMetrics(m, durationSec = null) {
  const dur = num(durationSec ?? m?.durationSec) || num(m?.durationSec);
  const pauses = Array.isArray(m?.pauses) ? m.pauses : [];
  const longP = Array.isArray(m?.longPauses) ? m.longPauses : [];
  const pauseSec = pauses.reduce((a, p) => a + Math.max(0, num(p?.end) - num(p?.start)), 0);
  const perMin = (n) => (dur > 0 ? (n * 60) / dur : 0);
  return {
    durationSec: r1(dur),
    speechSec: r1(m?.speechSec),
    speechRatio: r2(Math.max(0, Math.min(1, num(m?.speechRatio)))),
    rate: r2(m?.syllableRate),            // estimated syllables (≈ morae) per second of the whole round
    artRate: r2(m?.articulationRate),     // same, over speaking time only
    pauses: pauses.length,
    pausesPerMin: r1(perMin(pauses.length)),
    longPausesPerMin: r1(perMin(longP.length)),
    meanPauseSec: r2(m?.meanPauseSec),
    pauseSec: r1(pauseSec),
  };
}

/** Countable characters (no spaces / punctuation). */
export function countChars(text) { return [...String(text || '').replace(/[\s\p{P}\p{S}]/gu, '')].length; }

/** Typed round: characters and characters per minute of the round's time. */
export function typedMetrics(text, durationSec) {
  const chars = countChars(text);
  const dur = Math.max(1, num(durationSec));
  return { durationSec: r1(dur), chars, cpm: Math.round((chars * 60) / dur) };
}

/** What each metric means and which way is better. */
export const METRICS = {
  spoken: [
    { key: 'rate', label: 'Pace', unit: 'syll/s', better: 'up', hint: 'estimated syllables per second' },
    { key: 'speechRatio', label: 'Speaking time', unit: '%', better: 'up', pct: true, hint: 'share of the round you were talking' },
    { key: 'pausesPerMin', label: 'Pauses', unit: '/min', better: 'down', hint: 'silences ≥ 0.25 s per minute' },
    { key: 'meanPauseSec', label: 'Average pause', unit: 's', better: 'down', hint: 'how long a pause lasts' },
  ],
  typed: [
    { key: 'cpm', label: 'Typing pace', unit: 'chars/min', better: 'up', hint: 'characters per minute' },
    { key: 'chars', label: 'Characters', unit: '', better: 'none', hint: 'how much you wrote' },
  ],
};

/**
 * Round 1 vs the last round. -> { metrics:[{ key,label,unit,better,values:number[],first,last,change,changePct,improved }],
 *   improved:number (how many metrics got better), headline:string }
 * `rounds` = [{ metrics }] in order (missing rounds are skipped).
 */
export function compareRounds(rounds, mode = 'spoken') {
  const list = (Array.isArray(rounds) ? rounds : []).filter((r) => r && r.metrics);
  const defs = METRICS[mode === 'typed' ? 'typed' : 'spoken'];
  const metrics = defs.map((d) => {
    const values = list.map((r) => num(r.metrics[d.key]));
    const first = values[0] ?? 0, last = values[values.length - 1] ?? 0;
    const change = last - first;
    const changePct = first ? Math.round((change / Math.abs(first)) * 100) : null;
    const eps = d.pct ? 0.02 : d.key === 'meanPauseSec' ? 0.05 : d.key === 'rate' ? 0.05 : 0.5;
    const improved = list.length >= 2 && d.better !== 'none' && (d.better === 'up' ? change > eps : change < -eps);
    const worse = list.length >= 2 && d.better !== 'none' && (d.better === 'up' ? change < -eps : change > eps);
    return { ...d, values, first, last, change: r2(change), changePct, improved, worse };
  });
  const better = metrics.filter((m) => m.improved).length;
  let headline;
  if (list.length < 2) headline = 'Do at least two rounds to see a change.';
  else {
    const main = metrics[0];
    if (main.improved && main.changePct != null) headline = `${main.label} up ${main.changePct}% from round 1 to round ${list.length}.`;
    else if (better) headline = `${better} of ${metrics.filter((m) => m.better !== 'none').length} numbers got better by round ${list.length}.`;
    else headline = 'About the same each round — that’s fine: the goal is saying it more smoothly, not perfectly.';
  }
  return { metrics, improved: better, headline };
}

/** Display string for a metric value. */
export function fmtMetric(def, v) {
  if (def.pct) return `${Math.round(num(v) * 100)}%`;
  if (def.key === 'chars' || def.key === 'cpm') return String(Math.round(num(v)));
  if (def.key === 'pausesPerMin') return r1(v).toFixed(1);
  return r2(v).toFixed(def.key === 'meanPauseSec' ? 2 : 1);
}

// ---------- morae ----------
const SMALL = new Set([...'ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ']);
/** Morae in a kana string: every kana is one mora except small ゃゅょ/ぁぃぅぇぉ (which join the one before); っ, ん, ー count. */
export function countMorae(kana) {
  let n = 0;
  for (const ch of String(kana || '')) {
    if (SMALL.has(ch)) continue;
    if (/[\u3041-\u3096\u30a1-\u30fa\u30fcー]/.test(ch)) n++;
  }
  return n;
}
/** Morae per second (0 when unknown). */
export function moraRate(reading, seconds) {
  const s = num(seconds);
  const m = countMorae(reading);
  return s > 0 && m > 0 ? r2(m / s) : 0;
}

// ---------- optional Gemini feedback (one call) ----------
export const FEEDBACK_SCHEMA = {
  type: 'object',
  properties: {
    transcript: { type: 'string', description: 'What the learner said in Japanese, as spoken (or the typed text, cleaned of typos only).' },
    reading: { type: 'string', description: 'The transcript in hiragana only (no kanji, no spaces), for counting morae.' },
    upgrades: {
      type: 'array', minItems: 1, maxItems: 2,
      items: {
        type: 'object',
        properties: {
          said: { type: 'string', description: 'A short quote of what the learner said.' },
          natural: { type: 'string', description: 'How a native speaker would naturally say it in the same register.' },
          why: { type: 'string', description: 'One short English sentence: why this sounds more natural.' },
        },
        required: ['said', 'natural', 'why'],
      },
    },
    comment: { type: 'string', description: 'One encouraging English sentence about fluency (flow, not grammar).' },
  },
  required: ['transcript', 'reading', 'upgrades', 'comment'],
};

export function buildFeedbackPrompt({ topic = '', mode = 'spoken', level = 'N3', text = '', register = '' } = {}) {
  const lines = [
    `A ${level} Japanese learner did a 4/3/2 fluency drill: they told the same short story three times with less time each round.`,
    topic ? `Topic: ${topic}` : '',
    mode === 'typed' ? `This is their final (third) round, typed under time pressure:\n${text}` : 'The audio is their final (third) round, spoken under time pressure.',
    '1. transcript: what they said, as spoken (keep their words; do not correct). reading: the same in hiragana only.',
    '2. upgrades: exactly 2 short spots where a native speaker would say it more naturally. Pick the two that would most improve how natural and smooth it sounds — not tiny grammar nitpicks.',
    `SOUND NATIVE: each "natural" must be what a native speaker would actually say in this situation and register${register ? ` (${register})` : ' (match the register the learner used: casual with friends, です・ます for polite)'} — not a textbook or literal translation. Casual speech uses contractions the way people really do (〜てる, 〜ちゃった, 〜じゃん).`,
    '3. comment: one English sentence about their flow. Explanations in English, Japanese examples in Japanese. No furigana except for kanji above N3 (reading in parentheses).',
  ];
  return lines.filter(Boolean).join('\n');
}

/** Clean Gemini's answer; never returns partial garbage. */
export function normaliseFeedback(raw) {
  const s = (v) => String(v ?? '').trim();
  const ups = (Array.isArray(raw?.upgrades) ? raw.upgrades : [])
    .map((u) => ({ said: s(u?.said), natural: s(u?.natural), why: s(u?.why) }))
    .filter((u) => u.natural && u.natural !== u.said).slice(0, 2);
  const transcript = s(raw?.transcript);
  if (!transcript && !ups.length) return null;
  return { transcript, reading: s(raw?.reading).replace(/[^\u3041-\u309f\u30a0-\u30ffー]/g, ''), upgrades: ups, comment: s(raw?.comment) };
}

// ---------- history ----------
/** A compact record for settings.fluencyLog. */
export function fluencyRecord({ at = Date.now(), date, topic = '', mode = 'spoken', variant = 'short', rounds = [] } = {}) {
  const cmp = compareRounds(rounds, mode);
  return {
    id: `f-${at}`, at, date, topic: String(topic).slice(0, 200), mode: mode === 'typed' ? 'typed' : 'spoken', variant: normVariant(variant),
    rounds: rounds.filter((r) => r?.metrics).map((r) => ({ limit: num(r.limit), ...r.metrics })),
    headline: cmp.headline, improved: cmp.improved,
    gainPct: cmp.metrics[0]?.changePct ?? null,
  };
}
export function pushFluencyLog(log, rec, max = LOG_MAX) {
  const list = (Array.isArray(log) ? log : []).filter((r) => r && r.id !== rec.id);
  list.push(rec);
  return list.slice(-max);
}
