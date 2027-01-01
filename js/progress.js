// progress.js — honest progress measures (v8 Pedagogy). PURE: no DOM / IndexedDB / network; runs in Node.
//
//   rollingMedian   — AI scores are noisy: a trailing median over 5 entries with a 25–75 % band
//   errorRate       — errors per 100 characters of speech, by severity (from the analysis' corrections)
//   fillerStats     — fillers counted locally in the verbatim transcript
//   longestRun      — longest stretch of speech without a long pause (from audio-analysis segments)
//   speechMeasures  — on-device measures for one entry (rate, pauses, fillers, longest run)
//   grammarUsed     — distinct grammar points used correctly in an entry (lessons-engine detect rules, as retention.js)
//   benchmark*      — a fixed prompt per level, recorded every 30 days, compared side by side
import { activeLang } from './lang.js';
import { inferSeverity } from './feedback.js';
import { usesPoint, mistakeFor } from './lessons-engine.js';

const arr = (v) => (Array.isArray(v) ? v : []);
const fin = (v) => Number.isFinite(v);
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------------------------------------------
// Smoothing
// ---------------------------------------------------------------------------------------------------------------

export const SMOOTH_WINDOW = 5;

/** Percentile (0..1) of a sorted array, linear interpolation. */
export function quantile(sorted, q) {
  const n = sorted.length;
  if (!n) return null;
  if (n === 1) return sorted[0];
  const pos = (n - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/**
 * Trailing rolling median over the last `window` finite values (current one included), with a band
 * (25th–75th percentile of the same window). Non-finite inputs give { value:null } and carry the last median.
 * -> [{ value, median, lo, hi, n }]
 */
export function rollingMedian(values, window = SMOOTH_WINDOW) {
  const seen = [];
  return arr(values).map((v0) => {
    const v = typeof v0 === 'number' ? v0 : (v0 == null || v0 === '' ? NaN : Number(v0));
    if (fin(v)) seen.push(v);
    const win = seen.slice(-Math.max(1, window)).sort((a, b) => a - b);
    if (!win.length) return { value: null, median: null, lo: null, hi: null, n: 0 };
    return { value: fin(v) ? v : null, median: quantile(win, 0.5), lo: quantile(win, 0.25), hi: quantile(win, 0.75), n: win.length };
  });
}

/** Overall direction of a smoothed series: compares the latest median with the one `window` points earlier. */
export function trendOf(smoothed, { minDelta = 3 } = {}) {
  const pts = arr(smoothed).filter((p) => fin(p?.median));
  if (pts.length < SMOOTH_WINDOW + 1) return 'early';
  const a = pts[pts.length - 1 - SMOOTH_WINDOW].median, b = pts[pts.length - 1].median;
  return b - a >= minDelta ? 'up' : a - b >= minDelta ? 'down' : 'flat';
}

// ---------------------------------------------------------------------------------------------------------------
// Accuracy + on-device measures
// ---------------------------------------------------------------------------------------------------------------

const NOT_CONTENT = /[\s\u3000、。，．,.!?！？「」『』（）()・…ー〜~"'“”‘’:：;；]/gu;
/** Characters of actual speech (punctuation and spaces don't count). */
export function contentChars(text) { return Array.from(String(text ?? '').replace(NOT_CONTENT, '')).length; }

/** Errors per 100 characters, by severity. total = major + minor (style notes aren't errors). */
export function errorRate(analysis) {
  const chars = arr(analysis?.transcript).reduce((n, t) => n + contentChars(t?.text), 0);
  const n = { major: 0, minor: 0, style: 0 };
  for (const c of arr(analysis?.corrections)) n[inferSeverity(c)]++;
  const per = (k) => (chars > 0 ? r1((100 * k) / chars) : null);
  return { chars, major: n.major, minor: n.minor, style: n.style, total: n.major + n.minor,
    per100: { total: per(n.major + n.minor), major: per(n.major), minor: per(n.minor), style: per(n.style) } };
}

// Strong fillers count anywhere; words that are also real words (あの人, その本, なんか食べる) only when followed by a pause mark.
const STRONG_FILLER = /(?:えーっと|ええっと|えーと|ええと|えっと|えと|あのう|あのー|うーん|んー|えー)/gu;
const WEAK_FILLER = /(?:あの|その|まあ|なんか|ええ)(?=[、…ー,\s]|$)/gu;
/** Fillers counted locally in the verbatim transcript. -> { count, perMin|null } */
export function fillerStats(analysis, durationSec) {
  let count = 0;
  for (const t of arr(analysis?.transcript)) {
    const s = String(t?.text ?? '');
    const strong = s.match(STRONG_FILLER) || [];
    const rest = s.replace(STRONG_FILLER, '|');
    count += strong.length + (rest.match(WEAK_FILLER) || []).length;
  }
  const d = Number(durationSec);
  return { count, perMin: d > 0 ? r1(count / (d / 60)) : null };
}

export const LONG_PAUSE_SEC = 1.2;
/** Longest stretch of speech with no pause ≥ gap seconds (segments from audio-analysis), in seconds. */
export function longestRun(metrics, gap = LONG_PAUSE_SEC) {
  const segs = arr(metrics?.segments).filter((s) => fin(s?.start) && fin(s?.end) && s.end > s.start).slice().sort((a, b) => a.start - b.start);
  if (!segs.length) return 0;
  let best = 0, start = segs[0].start, end = segs[0].end;
  for (let i = 1; i < segs.length; i++) {
    const s = segs[i];
    if (s.start - end < gap) end = Math.max(end, s.end);
    else { best = Math.max(best, end - start); start = s.start; end = s.end; }
  }
  return r1(Math.max(best, end - start));
}

/** On-device measures for one entry (null when the entry has no audio metrics). */
export function speechMeasures(entry) {
  const m = entry?.metrics;
  if (!m || !(Number(m.durationSec) > 0)) return null;
  const min = m.durationSec / 60;
  const f = entry.analysis ? fillerStats(entry.analysis, m.durationSec) : { count: null, perMin: null };
  return {
    rate: fin(m.syllableRate) ? r1(m.syllableRate) : null,
    articulation: fin(m.articulationRate) ? r1(m.articulationRate) : null,
    pausesPerMin: r1(arr(m.pauses).length / min),
    longPausesPerMin: r1(arr(m.longPauses).length / min),
    meanPause: fin(m.meanPauseSec) ? r1(m.meanPauseSec) : null,
    fillers: f.count, fillersPerMin: f.perMin,
    longestRun: longestRun(m),
    speechRatio: fin(m.speechRatio) ? Math.round(m.speechRatio * 100) : null,
  };
}

/**
 * The learner's diary sentences, each with its fully corrected version (every correction on that sentence applied).
 * -> [{ text, fixed }]
 */
export function entrySentences(entries) {
  const out = [];
  for (const e of arr(entries)) {
    const cs = arr(e?.analysis?.corrections);
    arr(e?.analysis?.transcript).forEach((t, i) => {
      const text = String(t?.text ?? '').trim();
      if (!text) return;
      let fixed = text;
      for (const c of cs) {
        const o = String(c?.original ?? ''), k = String(c?.corrected ?? '');
        if (o && (Number(c.sentenceIndex) === i || text.includes(o)) && fixed.includes(o)) fixed = fixed.replace(o, k);
      }
      out.push({ text, fixed });
    });
  }
  return out;
}

/**
 * Distinct grammar points (content GrammarPoint[]) used correctly — same detect rules as retention.js (lessons-engine
 * usesPoint / mistakeFor): the sentence uses the point, shows none of its typical mistakes, and the corrected sentence
 * still uses it (a correction elsewhere in the sentence doesn't cancel the use). -> [{ id, title }]
 */
export function grammarUsed(entries, points) {
  const sents = entrySentences(entries);
  const out = [];
  for (const p of arr(points)) {
    if (!p?.id) continue;
    const ok = sents.some((x) => usesPoint(p, x.text) && !mistakeFor(p, x.text) && usesPoint(p, x.fixed) && !mistakeFor(p, x.fixed));
    if (ok) out.push({ id: p.id, title: p.title });
  }
  return out;
}

/** Per-entry accuracy series for Trends. -> [{ id, date, per100, major, minor, grammar:number|null }] */
export function accuracySeries(entries, points = null) {
  return arr(entries).filter((e) => e?.analysis?.transcript?.length).map((e) => {
    const er = errorRate(e.analysis);
    return { id: e.id, date: e.date, per100: er.per100.total, major: er.per100.major, minor: er.per100.minor,
      grammar: points ? grammarUsed([e], points).length : null };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Monthly benchmark
// ---------------------------------------------------------------------------------------------------------------

export const BENCHMARK_EVERY_DAYS = 30;
/** One fixed prompt per level, so recordings a month apart are comparable. Natural, open, about 1–2 minutes. */
export const BENCHMARK_PROMPTS = {
  N5: { id: 'bm-n5', level: 'N5', ja: '自己紹介をして、ふだんの一日について話してください。', en: 'Introduce yourself and talk about a normal day for you.' },
  N4: { id: 'bm-n4', level: 'N4', ja: 'この前の週末にしたことと、次の週末にしたいことを話してください。', en: 'Talk about what you did last weekend and what you want to do next weekend.' },
  N3: { id: 'bm-n3', level: 'N3', ja: '最近あった出来事を一つ選んで、何があったか、それについてどう思ったかを話してください。', en: 'Pick one thing that happened recently: what happened, and what you thought about it.' },
  N2: { id: 'bm-n2', level: 'N2', ja: '最近気になっている話題について、自分の意見とその理由を話してください。', en: 'Talk about a topic that’s been on your mind lately: your opinion and why.' },
  N1: { id: 'bm-n1', level: 'N1', ja: '今の生活で一つ変えたいことを挙げて、なぜそう思うのか、どう変えていきたいかを話してください。', en: 'Name one thing you’d like to change about your life now: why, and how you’d go about it.' },
};
/** v41: Korean has one starter prompt of its own. */
export const KO_BENCHMARK_PROMPT = { id: 'bm-ko', level: '', ja: '자기소개를 하고 보통 하루를 어떻게 보내는지 이야기해 주세요.', en: 'Introduce yourself and talk about a normal day for you.' };
export function benchmarkPrompt(level = 'N3') {
  if (activeLang() === 'ko') return KO_BENCHMARK_PROMPT;
  const k = String(level || '').toUpperCase().match(/N[1-5]/)?.[0] || 'N3';
  return BENCHMARK_PROMPTS[k];
}

const dayNum = (d) => { const [y, m, dd] = String(d || '').split('-').map(Number); return y ? Math.round(Date.UTC(y, m - 1, dd) / 86400000) : NaN; };
const addDaysStr = (d, n) => { const t = new Date((dayNum(d) + n) * 86400000); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`; };

/** Benchmark recordings, oldest first. */
export function benchmarkEntries(entries) {
  return arr(entries).filter((e) => e?.benchmark && !e.typed).slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

/**
 * When is the next benchmark due? First one: as soon as the learner has one ordinary spoken entry (a baseline).
 * Then every 30 days. `snoozeUntil` (YYYY-MM-DD) hides the nudge until that day.
 * -> { due, count, last, nextDate, daysLeft, prompt }
 */
export function benchmarkStatus(entries, { today, level = 'N3', snoozeUntil = '' } = {}) {
  const list = benchmarkEntries(entries);
  const last = list[list.length - 1] || null;
  const prompt = benchmarkPrompt(level);
  const spoken = arr(entries).some((e) => e && !e.benchmark && !e.typed);
  let nextDate = last ? addDaysStr(last.date, BENCHMARK_EVERY_DAYS) : today;
  let due = last ? dayNum(today) >= dayNum(nextDate) : spoken;
  if (!last && !spoken) nextDate = null;
  if (due && snoozeUntil && dayNum(today) < dayNum(snoozeUntil)) due = false;
  return { due, count: list.length, last, nextDate, daysLeft: nextDate ? Math.max(0, dayNum(nextDate) - dayNum(today)) : null, prompt };
}

/** Comparable numbers for one benchmark recording. */
export function benchmarkRow(entry, points = null) {
  const a = entry?.analysis || null;
  const sm = speechMeasures(entry) || {};
  const er = a ? errorRate(a) : null;
  const g = a && points ? grammarUsed([entry], points) : [];
  return {
    id: entry?.id, date: entry?.date, level: entry?.benchmark?.level || '', analyzed: !!a,
    transcript: a ? arr(a.transcript).map((t) => t.text).join('') : '',
    durationSec: Number(entry?.durationSec) || Number(entry?.metrics?.durationSec) || 0,
    rate: sm.rate ?? null, articulation: sm.articulation ?? null, longPausesPerMin: sm.longPausesPerMin ?? null,
    fillersPerMin: sm.fillersPerMin ?? null, longestRun: sm.longestRun ?? null,
    errorsPer100: er ? er.per100.total : null, majorPer100: er ? er.per100.major : null, chars: er ? er.chars : 0,
    grammar: g, grammarCount: a && points ? g.length : null,
  };
}

/** Which way is better for each compared metric. */
export const BENCHMARK_METRICS = [
  { key: 'rate', label: 'Pace (syllables/s)', better: 'up', unit: '' },
  { key: 'errorsPer100', label: 'Errors per 100 characters', better: 'down', unit: '' },
  { key: 'grammarCount', label: 'Grammar points used correctly', better: 'up', unit: '' },
  { key: 'longestRun', label: 'Longest unbroken run', better: 'up', unit: 's' },
  { key: 'longPausesPerMin', label: 'Long pauses per minute', better: 'down', unit: '' },
  { key: 'fillersPerMin', label: 'Fillers per minute', better: 'down', unit: '' },
];
/** Side-by-side deltas: earlier `a` vs later `b`. -> [{ key, label, a, b, delta, verdict:'better'|'worse'|'same'|'n/a' }] */
export function compareBenchmarks(a, b) {
  return BENCHMARK_METRICS.map((m) => {
    const x = a?.[m.key], y = b?.[m.key];
    if (!fin(x) || !fin(y)) return { ...m, a: x ?? null, b: y ?? null, delta: null, verdict: 'n/a' };
    const delta = r1(y - x);
    const tol = Math.max(0.1, Math.abs(x) * 0.05);
    const verdict = Math.abs(delta) < tol ? 'same' : (delta > 0) === (m.better === 'up') ? 'better' : 'worse';
    return { ...m, a: x, b: y, delta, verdict };
  });
}
