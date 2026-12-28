// retell.js — もう一回 "Tell it again" (Take 2): after the feedback, the learner tells the SAME diary story again from a few
// cue words, and one Gemini call says which of the entry's fixes made it into the new telling.
// No DOM; runs in Node. The view is js/views/retell.js (#/retell/<entryId>).
//   retellReady(entry)                    is there a natural version to retell from?
//   retellFixes(analysis)                 the corrections to watch for (worst first, at most FIX_MAX)
//   retellCues(analysis)                  3–5 cue words (from the analysis call; older entries: picked on the device)
//   maxRetellSec(entry)                   auto-stop for the recording
//   checkRetell({...})                    the one Gemini call → { heard, results, extra, comment, model }
//   summariseTake(take) / addTake(list)   score line + history (takes live on entry.retells, newest last)
//   compareTakes(m1, m2)                  on-device pace / pauses, Take 1 vs the new take
import { AIError, generateJson, blobToBase64, estimateInlineBytes, INLINE_LIMIT_BYTES } from './ai.js';
import { inferSeverity, severityRank } from './feedback.js';
import { learnerLine } from './level.js';
import { compareRounds, roundMetrics } from './fluency.js';

export const FIX_MAX = 6;
export const CUE_MAX = 5;
export const TAKES_MAX = 3; // recordings are big: keep the last three retellings of an entry
export const MIN_SEC = 5;
export const MIN_CHARS = 10;
export const RESULTS = ['landed', 'missed', 'skipped'];

const s = (v) => String(v ?? '').trim();
const arr = (v) => (Array.isArray(v) ? v : []);
const key = (v) => s(v).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');

export const retellReady = (entry) => !!s(entry?.analysis?.naturalRewrite);

/** Corrections worth watching for in the retelling, worst first. -> [{ n, original, corrected, explanation, type }] */
export function retellFixes(analysis, max = FIX_MAX) {
  const seen = new Set();
  return arr(analysis?.corrections)
    .filter((c) => {
      const k = key(c?.corrected);
      if (!k || k === key(c?.original) || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((c, i) => ({ c, i, rank: severityRank(inferSeverity(c)) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .slice(0, max)
    .sort((a, b) => a.i - b.i) // back to story order
    .map(({ c }, n) => ({ n: n + 1, original: s(c.original), corrected: s(c.corrected), explanation: s(c.explanation), type: c.type || 'other' }));
}

function words(text, lang) {
  try { return [...new Intl.Segmenter(lang, { granularity: 'word' }).segment(text)].filter((x) => x.isWordLike).map((x) => x.segment); }
  catch { return text.match(lang === 'ko' ? /[\p{Script=Hangul}]+/gu : /[\p{Script=Han}]+|[\p{Script=Katakana}ー]+/gu) || []; }
}
/** Evenly spaced picks, first and last included. */
function spread(list, max) {
  if (list.length <= max) return list;
  return Array.from({ length: max }, (_, i) => list[Math.round((i * (list.length - 1)) / (max - 1))]);
}
/** Cue words in story order. None of them gives a fix away. */
export function retellCues(analysis, lang = 'ja') {
  const fixes = retellFixes(analysis, Infinity).map((f) => key(f.corrected));
  const givesAway = (w) => { const k = key(w); return !k || fixes.some((f) => f.includes(k) || k.includes(f)); };
  const uniq = (list) => [...new Set(list.map(s))].filter((w) => w && w.length <= 16 && !givesAway(w));
  const given = uniq(arr(analysis?.retellCues));
  if (given.length >= 2) return given.slice(0, CUE_MAX);
  // the longest word of each clause (two when the story is short), in story order. Japanese: noun-like words only
  // (all kanji / katakana), without verb stems such as 持 in 持って.
  const usable = (w, next) => !givesAway(w) && (lang === 'ko' ? /\p{Script=Hangul}/u.test(w)
    : /^[\p{Script=Han}\p{Script=Katakana}ー]+$/u.test(w) && (w.length > 1 || !next || !/^\p{Script=Hiragana}/u.test(next) || /^[をがはにでともへのや]/.test(next)));
  const clauses = s(analysis?.naturalRewrite).split(/[。．.！!？?、,，\n]+/).map((part) => {
    const all = words(part, lang);
    return all.map((w, i) => ({ w, i })).filter(({ w, i }) => usable(w, all[i + 1]));
  }).filter((c) => c.length);
  const per = clauses.length < 3 ? 2 : 1;
  const picked = clauses.flatMap((c) => [...c].sort((x, y) => y.w.length - x.w.length || y.i - x.i).slice(0, per).sort((x, y) => x.i - y.i).map((x) => x.w));
  return spread(uniq(picked), CUE_MAX);
}

/** Room to tell it more slowly than the first time, but never longer than 5 minutes. */
export function maxRetellSec(entry) {
  return Math.min(300, Math.max(120, Math.round((Number(entry?.durationSec) || 0) * 1.5)));
}

export const RETELL_SCHEMA = {
  type: 'object',
  properties: {
    heard: { type: 'string', description: 'Exactly what the learner said (or typed) this time, in Japanese, mistakes and fillers included; "" if silent or unclear.' },
    results: { type: 'array', items: { type: 'object', properties: {
      n: { type: 'integer', description: 'The number of the fix, copied from the list.' },
      said: { type: 'string', description: 'The words from "heard" where this part of the story came up, verbatim; "" if it did not come up.' },
      result: { type: 'string', enum: RESULTS, description: 'landed = this part was said correctly this time (the fix itself or another correct, natural way); missed = the same kind of mistake again; skipped = the learner did not talk about this part.' },
    }, required: ['n', 'said', 'result'] } },
    extra: { type: 'array', maxItems: 2, items: { type: 'object', properties: {
      said: { type: 'string', description: 'A NEW mistake in this telling, verbatim from "heard".' },
      natural: { type: 'string', description: 'What a native speaker would say instead, same register.' },
      why: { type: 'string', description: 'One short English sentence.' },
    }, required: ['said', 'natural', 'why'] } },
    comment: { type: 'string', description: 'One or two short, honest English sentences comparing this telling with the first one.' },
  },
  required: ['heard', 'results', 'extra', 'comment'],
};

export function buildRetellPrompt({ entry, fixes = [], typed = '', level = 'N3' }) {
  const a = entry?.analysis || {};
  const first = entry?.typed ? s(entry.text) : arr(a.transcript).map((t) => s(t?.text)).join('');
  return [
    `A learner of Japanese told a short diary story, read the corrections, heard a natural version, and has now told the SAME story again from memory. ${learnerLine(level)}`,
    `First telling:\n${first.slice(0, 4000)}`,
    `Natural version they heard:\n${s(a.naturalRewrite).slice(0, 4000)}`,
    fixes.length ? `Fixes to check:\n${fixes.map((f) => `${f.n}. ${f.original} → ${f.corrected}${f.explanation ? ` (${f.explanation.slice(0, 200)})` : ''}`).join('\n')}` : 'There were no fixes to check: return an empty results array.',
    typed ? `The new telling, typed:\n${typed.slice(0, 4000)}` : 'The attached audio is the new telling.',
    'Do this in order:',
    '1. heard: write down exactly what they said this time. Do not correct it, and do not fill in words from the natural version that they did not say.',
    '2. results: one item for every numbered fix. Judge only from "heard". They do not have to repeat the fix word for word: any correct, natural way of saying that part counts as landed. If that part of the story was left out, it is skipped, not missed.',
    '3. extra: at most two new mistakes worth knowing about, none if there are none. Casual but correct speech is not a mistake, and neither is leaving out a detail.',
    '4. comment: honest and kind. Do not claim an improvement you cannot point to. Explanations are in English.',
  ].filter(Boolean).join('\n\n');
}

/** Pure. Gemini's answer → { heard, results:[{ original, corrected, said, result }], extra, comment }. */
export function normaliseRetell(raw, { fixes = [], typed = '' } = {}) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.results)) throw new AIError('bad_response', 'Retelling check: invalid response');
  const heard = (typed ? s(typed) : s(raw.heard)).slice(0, 6000);
  if (!key(heard)) throw new AIError('bad_response', 'Gemini couldn’t hear a story in that recording. Try again a little closer to the mic.');
  const h = key(heard);
  const byN = new Map(raw.results.map((r) => [Number(r?.n), r]));
  const results = fixes.map((f) => {
    const r = byN.get(f.n);
    let result = RESULTS.includes(r?.result) ? r.result : 'skipped';
    // the words themselves settle clear cases, whatever the model said
    const ok = key(f.corrected), wrong = key(f.original);
    const hasOk = ok.length >= 3 && h.includes(ok), hasWrong = wrong.length >= 3 && !ok.includes(wrong) && h.includes(wrong);
    if (hasOk && !hasWrong) result = 'landed';
    else if (hasWrong && !hasOk && result === 'landed' && wrong.length >= 4) result = 'missed';
    const said = s(r?.said).slice(0, 200);
    return { original: f.original, corrected: f.corrected, said: key(said) && h.includes(key(said)) ? said : '', result };
  });
  const extra = arr(raw.extra).map((x) => ({ said: s(x?.said).slice(0, 200), natural: s(x?.natural).slice(0, 200), why: s(x?.why).slice(0, 300) }))
    .filter((x) => x.said && x.natural && key(x.said) !== key(x.natural) && h.includes(key(x.said))).slice(0, 2);
  return { heard, results, extra, comment: s(raw.comment).slice(0, 500) };
}

/** One Gemini call per retelling (inline WAV, or the typed text). */
export async function checkRetell({ apiKey, model, entry, wavBlob, text = '', level = 'N3', signal } = {}) {
  const typed = s(text);
  if (!typed && !wavBlob?.size) throw new AIError('bad_response', 'Nothing to check');
  if (wavBlob?.size && estimateInlineBytes(wavBlob.size) >= INLINE_LIMIT_BYTES) throw new AIError('too_large', 'That recording is too long to check.');
  const fixes = retellFixes(entry?.analysis);
  const parts = [{ text: buildRetellPrompt({ entry, fixes, typed, level }) }];
  if (!typed) parts.push({ inlineData: { mimeType: 'audio/wav', data: await blobToBase64(wavBlob) } });
  const { data, model: used } = await generateJson({ apiKey, model, signal, schema: RETELL_SCHEMA, parts,
    maxOutputTokens: 8192, timeoutMs: 90000, maxModels: 3, what: 'a diary retelling check' });
  return { ...normaliseRetell(data, { fixes, typed }), model: used };
}

/** -> { total, landed, missed, skipped, line } (total = fixes checked) */
export function summariseTake(take) {
  const r = arr(take?.results);
  const n = (k) => r.filter((x) => x?.result === k).length;
  const out = { total: r.length, landed: n('landed'), missed: n('missed'), skipped: n('skipped') };
  out.line = !out.total ? 'Told again' : `${out.landed} of ${out.total} fix${out.total === 1 ? '' : 'es'} landed`;
  return out;
}

/** -> { takes, dropped } — dropped = takes whose recording can be deleted. Same id replaces. */
export function addTake(list, take, max = TAKES_MAX) {
  const all = [...arr(list).filter((t) => t && t.id !== take.id), take];
  return { takes: all.slice(-max), dropped: all.slice(0, -max) };
}

/** On-device numbers for Take 1 vs a spoken retelling; [] when either has none. */
export function compareTakes(entry, take) {
  if (entry?.typed || take?.mode !== 'spoken' || !entry?.metrics || !take?.metrics) return [];
  return compareRounds([{ metrics: roundMetrics(entry.metrics, entry.durationSec) }, { metrics: take.metrics }]).metrics
    .filter((m) => !(m.key === 'rate' && m.values.some((v) => !v)));
}
