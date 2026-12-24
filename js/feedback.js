// js/feedback.js — pure helpers for output feedback (Feedback agent, v7 batch 2+4). No DOM; runs in Node too.
//   chunkDiff        — readable character diff for Japanese (no spaces): char LCS → merge tiny equalities →
//                      grow changes to whole kanji / katakana / latin runs → [{type:'same'|'change', ...}]
//   inferSeverity    — 'major' | 'minor' | 'style' for a correction (uses c.severity when the model gave one)
//   correctionSpans / attachCorrections — map diff changes back to the analysis' corrections
//   rankPronunciation, groupTurnMistakes, threadKey, isFillerChunk

export const SEVERITIES = ['major', 'minor', 'style'];
export const SEVERITY_LABEL = {
  major: ['Fix first', 'changes the meaning or breaks the grammar'],
  minor: ['Small slip', 'understandable, but not correct'],
  style: ['Style', 'yours works — this just sounds more natural'],
  filler: ['Filler', 'fine in speech; the clean version drops it'],
};
const SEV_ORDER = { major: 0, minor: 1, style: 2 };

const BY_TYPE = { particle: 'major', conjugation: 'major', grammar: 'major', vocab: 'major', register: 'minor', other: 'minor', word_choice: 'style' };
const STYLE_HINT = /\b(more natural|sounds? (more|better|smoother|nicer)|also (fine|ok|okay|correct)|is fine,? but|slightly|nuance|smoother|more native|more idiomatic)\b/i;
const MAJOR_HINT = /\b(changes? the meaning|means something (else|different)|ungrammatical|not a word|would be misunderstood|wrong (word|particle|form|tense))\b/i;

/** Severity of one correction. Uses a valid `severity` field when present (new analyses), else infers from type + wording. */
export function inferSeverity(c) {
  if (!c || typeof c !== 'object') return 'minor';
  if (SEVERITIES.includes(c.severity)) return c.severity;
  const type = String(c.type || 'other');
  const why = `${c.explanation || ''} ${c.note || ''}`;
  let sev = BY_TYPE[type] || 'minor';
  if (MAJOR_HINT.test(why)) return 'major';
  // "X sounds more natural than Y" on a grammar/vocab fix is a style note — but a wrong particle or conjugation is never just style.
  if (STYLE_HINT.test(why) && type !== 'particle' && type !== 'conjugation') sev = 'style';
  return sev;
}
export const severityRank = (s) => SEV_ORDER[s] ?? 1;

// ---------------------------------------------------------------------------------------------------------------
// Diff
// ---------------------------------------------------------------------------------------------------------------

const isKanji = (ch) => /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆ヶ]/u.test(ch);
const isKata = (ch) => /[\u30a0-\u30ffー]/u.test(ch) && ch !== '・';
const isLatin = (ch) => /[A-Za-z0-9\uff10-\uff19\uff21-\uff3a\uff41-\uff5a]/u.test(ch);
const isPunct = (ch) => /[\s、。，．,.!?！？「」『』（）()・…ー〜~]/u.test(ch);
/** Script class used to keep words whole: kanji / katakana / latin runs are never split by a change. */
export function scriptClass(ch) {
  if (!ch) return '';
  if (isKanji(ch)) return 'k';
  if (isKata(ch)) return 'K';
  if (isLatin(ch)) return 'L';
  return '';
}

/** Script-run tokens (kanji run, hiragana run, katakana run, latin run, single punctuation). Used for very long inputs. */
export function tokenize(s) {
  const out = [];
  const cls = (ch) => (isPunct(ch) ? 'p' : scriptClass(ch) || (/[\u3040-\u309f]/u.test(ch) ? 'h' : 'o'));
  for (const ch of Array.from(String(s ?? ''))) {
    const c = cls(ch);
    const last = out[out.length - 1];
    if (last && last.c === c && c !== 'p') last.t += ch; else out.push({ c, t: ch });
  }
  return out.map((x) => x.t);
}

/** LCS over two arrays of strings → ops [{op:'='|'-'|'+', text}] (adjacent same ops merged). */
function lcsOps(a, b) {
  const n = a.length, m = b.length;
  const W = m + 1;
  const dp = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * W + j] = a[i] === b[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    }
  }
  const ops = [];
  const push = (op, t) => { const l = ops[ops.length - 1]; if (l && l.op === op) l.text += t; else ops.push({ op, text: t }); };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { push('=', a[i]); i++; j++; }
    else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) { push('-', a[i]); i++; }
    else { push('+', b[j]); j++; }
  }
  while (i < n) push('-', a[i++]);
  while (j < m) push('+', b[j++]);
  return ops;
}

export const diffConfig = { maxCells: 1_500_000 };
const len = (s) => Array.from(s).length;

/**
 * Readable diff of `a` (what the learner said) vs `b` (the better version).
 * -> [{ type:'same', text } | { type:'change', from, to, i }] where i numbers the changes from 0.
 * Concatenating same+from gives a; same+to gives b.
 */
export function chunkDiff(a, b) {
  a = String(a ?? ''); b = String(b ?? '');
  if (a === b) return a ? [{ type: 'same', text: a }] : [];
  let A = Array.from(a), B = Array.from(b);
  if (A.length * B.length > diffConfig.maxCells) { A = tokenize(a); B = tokenize(b); }
  let segs;
  if (A.length * B.length > diffConfig.maxCells) {
    segs = [{ type: 'change', from: a, to: b }];
  } else {
    // ops → segments: runs of -/+ between equalities become one change
    segs = [];
    for (const o of lcsOps(A, B)) {
      const last = segs[segs.length - 1];
      if (o.op === '=') segs.push({ type: 'same', text: o.text });
      else if (last && last.type === 'change') last[o.op === '-' ? 'from' : 'to'] += o.text;
      else segs.push({ type: 'change', from: o.op === '-' ? o.text : '', to: o.op === '+' ? o.text : '' });
    }
  }
  segs = cleanup(segs);
  let k = 0;
  return segs.filter((s) => (s.type === 'same' ? s.text : s.from || s.to)).map((s) => (s.type === 'change' ? { ...s, i: k++ } : s));
}

function mergeAdjacent(segs) {
  const out = [];
  for (const s of segs) {
    if (s.type === 'same' && !s.text) continue;
    if (s.type === 'change' && !s.from && !s.to) continue;
    const l = out[out.length - 1];
    if (l && l.type === s.type) {
      if (s.type === 'same') l.text += s.text; else { l.from += s.from; l.to += s.to; }
    } else out.push({ ...s });
  }
  return out;
}

const csize = (c) => Math.max(len(c.from), len(c.to));

function cleanup(segs) {
  segs = mergeAdjacent(segs);
  // 1) Swallow tiny equalities between two changes (e.g. 「いでした」→「かったです」 shouldn't show as い→かった + し + た→す).
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 1; i < segs.length - 1; i++) {
      const s = segs[i], L = segs[i - 1], R = segs[i + 1];
      if (s.type !== 'same' || L.type !== 'change' || R.type !== 'change') continue;
      const n = len(s.text);
      if (n <= 2 && n <= Math.max(csize(L), csize(R)) && !/[。！？!?]/u.test(s.text)) {
        segs.splice(i - 1, 3, { type: 'change', from: L.from + s.text + R.from, to: L.to + s.text + R.to });
        changed = true;
        break;
      }
    }
  }
  segs = mergeAdjacent(segs);
  // 2) Never split a kanji / katakana / latin word: grow each change to whole runs on both sides.
  for (let i = 0; i < segs.length; i++) {
    const c = segs[i];
    if (c.type !== 'change') continue;
    const L = segs[i - 1], R = segs[i + 1];
    if (L?.type === 'same') {
      const lc = Array.from(L.text);
      const edge = [Array.from(c.from)[0], Array.from(c.to)[0]].map(scriptClass).filter(Boolean);
      let take = 0;
      const cls = scriptClass(lc[lc.length - 1]);
      if (cls && edge.includes(cls)) while (take < lc.length && scriptClass(lc[lc.length - 1 - take]) === cls) take++;
      if (take) {
        const moved = lc.slice(lc.length - take).join('');
        L.text = lc.slice(0, lc.length - take).join('');
        c.from = moved + c.from; c.to = moved + c.to;
      }
    }
    if (R?.type === 'same') {
      const rc = Array.from(R.text);
      const fa = Array.from(c.from), ta = Array.from(c.to);
      const edge = [fa[fa.length - 1], ta[ta.length - 1]].map(scriptClass).filter(Boolean);
      let take = 0;
      const cls = scriptClass(rc[0]);
      if (cls && edge.includes(cls)) while (take < rc.length && scriptClass(rc[take]) === cls) take++;
      if (take) {
        const moved = rc.slice(0, take).join('');
        R.text = rc.slice(take).join('');
        c.from += moved; c.to += moved;
      }
    }
  }
  return mergeAdjacent(segs);
}

/** Text of one side of a diff. side: 'a' (said) | 'b' (better). */
export function diffSide(segs, side = 'a') {
  return (segs || []).map((s) => (s.type === 'same' ? s.text : side === 'a' ? s.from : s.to)).join('');
}

const FILLER_RE = /^(?:ええと|えっと|えーと|えーっと|えー|ええ|あのー?|あのう|あの〜|その|まあ|なんか|うーん|うん|んー|えと)+$/u;
/** A deletion that is only fillers (ええと, あの…) — the clean version just drops them. */
export function isFillerChunk(ch) {
  if (!ch || ch.to) return false;
  const t = String(ch.from || '').replace(/[\s、。,.…ー〜~]/gu, '');
  return !!t && FILLER_RE.test(t);
}

/**
 * Where each correction's `original` sits in the joined transcript.
 * transcript: [{text}], corrections: [{sentenceIndex, original}] -> [{ ci, start, end }] (codepoint offsets; -1 if not found).
 */
export function correctionSpans(transcript, corrections) {
  const sents = (transcript || []).map((t) => Array.from(String(t?.text ?? '')));
  const offs = [];
  let o = 0;
  for (const s of sents) { offs.push(o); o += s.length; }
  const full = sents.map((s) => s.join('')).join('');
  const toCp = (str, unitIdx) => Array.from(str.slice(0, unitIdx)).length;
  return (corrections || []).map((c, ci) => {
    const orig = String(c?.original ?? '');
    if (!orig) return { ci, start: -1, end: -1 };
    const si = Number(c.sentenceIndex);
    const sent = sents[si]?.join('') ?? '';
    const k = sent.indexOf(orig);
    if (k >= 0) { const start = offs[si] + toCp(sent, k); return { ci, start, end: start + len(orig) }; }
    const g = full.indexOf(orig);
    if (g >= 0) { const start = toCp(full, g); return { ci, start, end: start + len(orig) }; }
    return { ci, start: -1, end: -1 };
  });
}

/**
 * Give each change the index of the correction it belongs to (`ci`, or -1), and a `kind`:
 * 'fix' (matches a correction) | 'filler' | 'rewrite' (the natural version phrases it differently).
 * Matching: the change's position in `a` overlaps the correction's span, or its text appears in the correction.
 */
export function attachCorrections(segs, spans, corrections = []) {
  let pos = 0;
  return (segs || []).map((s) => {
    if (s.type === 'same') { pos += len(s.text); return s; }
    const start = pos, end = pos + len(s.from);
    pos = end;
    let ci = -1;
    const hit = (spans || []).filter((sp) => sp.start >= 0 && (end > start ? sp.start < end && start < sp.end : sp.start <= start && start <= sp.end));
    if (hit.length) ci = hit[0].ci;
    if (ci < 0) {
      const t = (corrections || []).findIndex((c) => (s.from && String(c?.original || '').includes(s.from) && (!s.to || String(c?.corrected || '').includes(s.to)))
        || (!s.from && s.to && String(c?.corrected || '').includes(s.to) && len(s.to) >= 2));
      if (t >= 0) ci = t;
    }
    const kind = ci >= 0 ? 'fix' : isFillerChunk(s) ? 'filler' : 'rewrite';
    return { ...s, ci, kind, start, end };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Pronunciation ranking
// ---------------------------------------------------------------------------------------------------------------

/** How much a sound slip matters (can it change the word?) + a one-line why. */
export const PRON_WEIGHT = {
  long_vowel: [3, 'can change the word (おばさん aunt vs おばあさん grandma)'],
  sokuon: [3, 'can change the word (きて come vs きって stamp)'],
  n: [2, 'ん is a full beat; dropping it blurs the word'],
  tsu_su: [2, 'つ vs す can change the word (つき moon vs すき like)'],
  vowel: [2, 'a different vowel can sound like a different word'],
  r: [1, 'understandable, but sounds foreign'],
  devoicing: [1, 'natural rhythm — not a meaning change'],
  other: [1, ''],
};
/** Notes ranked most-important first: weight × how often that sound came up, then earliest. Adds { rank, why }. */
export function rankPronunciation(notes) {
  const list = (Array.isArray(notes) ? notes : []).filter((p) => p && typeof p === 'object');
  const count = {};
  for (const p of list) count[p.category || 'other'] = (count[p.category || 'other'] || 0) + 1;
  const score = (p) => (PRON_WEIGHT[p.category]?.[0] ?? 1) * (count[p.category || 'other'] || 1);
  return list
    .map((p, i) => ({ p, i, s: score(p) }))
    .sort((x, y) => y.s - x.s || (Number(x.p.time) || 0) - (Number(y.p.time) || 0) || x.i - y.i)
    .map(({ p }, r) => ({ ...p, rank: r + 1, why: PRON_WEIGHT[p.category]?.[1] || '', repeats: count[p.category || 'other'] || 1 }));
}

// ---------------------------------------------------------------------------------------------------------------
// Practice summary grouping
// ---------------------------------------------------------------------------------------------------------------

const GROUP_ORDER = ['particle', 'conjugation', 'grammar', 'vocab', 'word_choice', 'register', 'other'];
/**
 * Corrected user turns grouped by mistake type: most serious + most frequent first.
 * turns: session.turns -> [{ type, count, severity, items:[{ index, original, corrected, note, type, severity }] }]
 */
export function groupTurnMistakes(turns) {
  const by = new Map();
  const seen = new Set();
  (turns || []).forEach((t, index) => {
    const c = t?.correction;
    if (t?.role !== 'user' || t.pending || t.error || !c?.needed || !String(c.corrected || '').trim() || !String(t.ja || '').trim()) return;
    const k = `${t.ja}→${c.corrected}`;
    if (seen.has(k)) return;
    seen.add(k);
    const type = GROUP_ORDER.includes(c.type) ? c.type : 'other';
    const item = { index, at: t.at, original: String(t.ja), corrected: String(c.corrected), note: String(c.note || ''), type, severity: inferSeverity({ ...c, explanation: c.note }) };
    if (!by.has(type)) by.set(type, []);
    by.get(type).push(item);
  });
  return [...by.entries()].map(([type, items]) => ({
    type, count: items.length, items,
    severity: items.reduce((m, x) => (severityRank(x.severity) < severityRank(m) ? x.severity : m), 'style'),
  })).sort((a, b) => severityRank(a.severity) - severityRank(b.severity) || b.count - a.count || GROUP_ORDER.indexOf(a.type) - GROUP_ORDER.indexOf(b.type));
}

// ---------------------------------------------------------------------------------------------------------------
// Tutor threads
// ---------------------------------------------------------------------------------------------------------------

/** Stable key for a correction's tutor thread (survives re-ordering; FNV-1a over original→corrected). */
export function threadKey(original, corrected) {
  const s = `${String(original ?? '').trim()}\u2192${String(corrected ?? '').trim()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `t${h.toString(36)}`;
}

// ---------------------------------------------------------------------------------------------------------------
// v8 Pedagogy: feedback preferences, try-it-first self-correction, narrow focus, AI-note flags
// ---------------------------------------------------------------------------------------------------------------

/** Feedback styles for the practice partner: recast only / recast + notes behind a tap (default) / explicit. */
export const FEEDBACK_STYLES = ['recast', 'notes', 'explicit'];
export const FEEDBACK_STYLE_LABEL = {
  recast: ['Recast only', 'Your partner just says it back the right way — no notes during the chat'],
  notes: ['Recast + notes', 'Your partner says it back the right way; the correction note waits behind a tap'],
  explicit: ['Explicit', 'Every correction is shown under your message straight away'],
};
/** Settings → effective feedback preferences (defaults: try-first on, narrow off, recast + notes, pitch scores hidden). */
export function feedbackPrefs(settings = {}) {
  const st = settings || {};
  return {
    tryFirst: st.tryFirst !== false,
    narrow: st.narrowFocus === true,
    style: FEEDBACK_STYLES.includes(st.feedbackStyle) ? st.feedbackStyle : 'notes',
    showPitch: st.showPitchScores === true,
  };
}

const fKey = (v) => String(v ?? '').replace(/[\s\u3000〜~～・、。,.!?！？「」『』()（）…ー]/gu, '').toLowerCase();
const cpLen = (v) => Array.from(String(v ?? '')).length;

/** Types a learner can plausibly fix on their own (form errors, not "what word would a native pick"). */
export const TRY_FIRST_TYPES = ['grammar', 'particle', 'conjugation'];
export const TRY_FIRST_MAX = 5;
export const TRY_FIRST_MAX_CHARS = 40;

/** Is this correction a good "can you fix this one?" item? (major/minor grammar, particle or conjugation; short fragment) */
export function tryFirstEligible(c) {
  if (!c || typeof c !== 'object') return false;
  const sev = inferSeverity(c);
  if (sev === 'style') return false;
  if (!TRY_FIRST_TYPES.includes(String(c.type))) return false;
  const o = String(c.original ?? '').trim(), k = String(c.corrected ?? '').trim();
  if (!o || !k || fKey(o) === fKey(k) || !fKey(o)) return false;
  return cpLen(o) <= TRY_FIRST_MAX_CHARS;
}

/** Indices of the corrections that go to try-first: most serious first, then in transcript order; at most `max`. */
export function selectTryFirst(corrections, { max = TRY_FIRST_MAX } = {}) {
  const list = Array.isArray(corrections) ? corrections : [];
  return list
    .map((c, i) => ({ i, c, r: severityRank(inferSeverity(c)) }))
    .filter((x) => tryFirstEligible(x.c))
    .sort((a, b) => a.r - b.r || (Number(a.c.sentenceIndex) || 0) - (Number(b.c.sentenceIndex) || 0) || a.i - b.i)
    .slice(0, Math.max(0, max))
    .map((x) => x.i)
    .sort((a, b) => a - b);
}

/** Stable key for a correction's self-fix record (same as its tutor thread key). */
export const selfFixKey = (c) => threadKey(c?.original, c?.corrected);

/**
 * Try-first applies to an entry when: the setting is on, the analysis is new-style (analyzedAt, i.e. made after this
 * feature — older feedback was already seen in full), the learner hasn't tapped "Show all fixes", and there is something to try.
 */
export function tryFirstActive(entry, settings = {}) {
  const a = entry?.analysis;
  if (!a || !feedbackPrefs(settings).tryFirst) return false;
  if (!(Number(a.analyzedAt) > 0)) return false;
  if (entry.selfFix?.revealAll) return false;
  return selectTryFirst(a.corrections).length > 0;
}

/** The sentence with the wrong fragment swapped for the fix (whole-sentence answers are accepted too). */
export function fixedSentence(sentence, original, corrected) {
  const s = String(sentence ?? ''), o = String(original ?? '');
  return o && s.includes(o) ? s.replace(o, String(corrected ?? '')) : String(corrected ?? '');
}

/**
 * Local verdict on a TYPED self-fix, so most typed answers need no Gemini call.
 * -> 'right' (the fix / fixed sentence) | 'wrong' (unchanged: same as the original) | null (needs the AI to judge)
 */
export function localSelfFix({ original, corrected, sentence = '', attempt }) {
  const a = fKey(attempt);
  if (!a) return null;
  const k = fKey(corrected), o = fKey(original);
  const fixedS = fKey(fixedSentence(sentence, original, corrected));
  if (a === k || (fixedS && a === fixedS)) return 'right';
  if (a === o || (fKey(sentence) && a === fKey(sentence))) return 'wrong';
  // the fix inside a longer answer, and the wrong bit gone
  if (k.length >= 2 && a.includes(k) && !(o.length >= 2 && a.includes(o) && !k.includes(o))) return 'right';
  return null;
}

export const SELF_FIX_VERDICTS = ['right', 'close', 'wrong'];
/** Progress through the try-first items of an entry. -> { total, done, right, close, wrong, pending:number[] (ci) } */
export function selfFixSummary(entry, indices = null) {
  const a = entry?.analysis;
  const idx = Array.isArray(indices) ? indices : selectTryFirst(a?.corrections);
  const rec = entry?.selfFix?.items || {};
  const out = { total: idx.length, done: 0, right: 0, close: 0, wrong: 0, pending: [] };
  for (const ci of idx) {
    const r = rec[selfFixKey(a.corrections[ci])];
    if (r && SELF_FIX_VERDICTS.includes(r.verdict)) { out.done++; out[r.verdict]++; } else out.pending.push(ci);
  }
  return out;
}

/** New entry.selfFix after a verdict (pure). Keeps at most the last 3 attempts per item. */
export function recordSelfFix(selfFix, c, { verdict, attempt = '', heard = '', note = '', mode = 'text', now = Date.now() } = {}) {
  const prev = selfFix && typeof selfFix === 'object' ? selfFix : {};
  const items = { ...(prev.items || {}) };
  const k = selfFixKey(c);
  const old = items[k] || {};
  const tries = [...(Array.isArray(old.tries) ? old.tries : []), { verdict, attempt: String(attempt).slice(0, 200), heard: String(heard).slice(0, 200), mode, at: now }].slice(-3);
  items[k] = { verdict: SELF_FIX_VERDICTS.includes(verdict) ? verdict : 'wrong', note: String(note || '').slice(0, 300), tries, at: now,
    // "fixed yourself" only when the FIRST try was right
    ...(old.firstVerdict ? { firstVerdict: old.firstVerdict } : { firstVerdict: verdict }) };
  return { ...prev, items };
}

/** Fix-it card spec for a correction the learner couldn't fix (goes through app.addLessonCards → fixRecallCard). */
export function selfFixCardSpec(c, sentence = '') {
  const said = String(sentence || c?.original || '').trim();
  const fixed = fixedSentence(said, c?.original, c?.corrected).trim() || String(c?.corrected || '').trim();
  return {
    kind: 'correction',
    front: `Fix it: 「${said}」`,
    back: `${fixed}${c?.explanation ? ` — ${String(c.explanation).trim()}` : ''}`,
    answer: fixed,
    note: `You tried to fix this yourself in your diary (${String(c?.original || '').trim()} → ${String(c?.corrected || '').trim()})`,
  };
}

/** An existing card about this correction (its wrong fragment on the front, or the fix on the back). */
export function findFixCard(cards, c) {
  const o = fKey(c?.original), k = fKey(c?.corrected);
  if (!o || !k) return null;
  return (Array.isArray(cards) ? cards : []).find((x) => x && !x.suspended && fKey(x.front).includes(o) && fKey(x.back).includes(k)) || null;
}
/** Strengthen an existing card after a failed self-fix: due now, interval cut back (pure). */
export function strengthenCard(card, now = Date.now()) {
  return { ...card, due: Math.min(Number(card.due) || now, now), interval: Math.min(Number(card.interval) || 0, 1), ease: Math.max(1.3, (Number(card.ease) || 2.5) - 0.15) };
}

// ---------- narrow focus ----------
/** Keys (targetKey-style) of today's target + session key patterns, for "only flag today's target + major errors". */
export function focusKeys(...lists) {
  const out = [];
  for (const l of lists) for (const v of (Array.isArray(l) ? l : [l])) {
    const k = fKey(typeof v === 'string' ? v : v?.ja);
    if (k.length >= 2 && !out.includes(k)) out.push(k);
  }
  return out;
}
/** Does a correction touch one of the focus patterns (in what was said or in the fix)? */
export function relatesToFocus(c, keys = []) {
  const o = fKey(c?.original), k = fKey(c?.corrected || c?.note);
  return keys.some((p) => o.includes(p) || k.includes(p));
}
/** Narrow focus: which corrections to flag. -> { shown:number[], hidden:number[] } (indices). */
export function narrowCorrections(corrections, { narrow = false, keys = [] } = {}) {
  const shown = [], hidden = [];
  (Array.isArray(corrections) ? corrections : []).forEach((c, i) => {
    if (!narrow || inferSeverity(c) === 'major' || relatesToFocus(c, keys)) shown.push(i); else hidden.push(i);
  });
  return { shown, hidden };
}
/** Narrow focus for one practice turn: should its correction be flagged? */
export function flagTurn(correction, { narrow = false, keys = [] } = {}) {
  if (!correction?.needed) return false;
  if (!narrow) return true;
  const sev = correction.severity && SEVERITIES.includes(correction.severity) ? correction.severity : inferSeverity({ ...correction, explanation: correction.note });
  return sev === 'major' || relatesToFocus(correction, keys);
}

// ---------- AI-note confidence + "this is wrong" ----------
export const NOTE_CONFIDENCE = ['high', 'medium', 'low'];
/** Stable key for a pronunciation / pitch note on an entry. */
export const noteKey = (kind, p) => `${kind}:${String(p?.word ?? '').trim()}@${Math.round((Number(p?.time) || 0) * 10) / 10}`;
/** Confidence label for an AI pronunciation / pitch note: pitch is always at most "medium" (audio judgement is hard). */
export function noteConfidence(kind, p) {
  const c = NOTE_CONFIDENCE.includes(p?.confidence) ? p.confidence : (kind === 'pitch' ? 'low' : 'medium');
  return kind === 'pitch' && c === 'high' ? 'medium' : c;
}
/** Notes minus the ones the learner flagged as wrong. -> { kept, flagged } */
export function splitFlagged(kind, notes, flags = {}) {
  const kept = [], flagged = [];
  for (const p of (Array.isArray(notes) ? notes : [])) (flags && flags[noteKey(kind, p)] ? flagged : kept).push(p);
  return { kept, flagged };
}
