// util.js — pure helpers (no DOM access at import time; node-testable).
// Local dates are ALWAYS built from getFullYear/getMonth/getDate — never toISOString().

import { activeLang } from './lang.js';
import { localiseStatic, localiseLabel } from './ko-ui.js';

export function pad2(n) { return String(n).padStart(2, '0'); }

/** 'YYYY-MM-DD' in the device's local time zone. */
export function localDateStr(d = new Date()) {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
}

/** Parse 'YYYY-MM-DD' as local midnight. */
export function parseLocalDate(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateStr, n) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + n);
  return localDateStr(d);
}

/** Whole days from a to b (b - a), DST-safe. */
export function daysBetween(a, b) {
  const da = parseLocalDate(a), db = parseLocalDate(b);
  return Math.round((Date.UTC(db.getFullYear(), db.getMonth(), db.getDate()) -
    Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())) / 86400000);
}

export function startOfLocalDay(ms) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Monday-start local week key 'YYYY-MM-DD' of that week's Monday. */
export function weekKey(dateStr) {
  const d = parseLocalDate(dateStr);
  const dow = (d.getDay() + 6) % 7; // Mon=0
  return addDays(dateStr, -dow);
}

const JA_DOW = ['日', '月', '火', '水', '木', '金', '土'];
const EN_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateJa(dateStr) {
  const d = parseLocalDate(dateStr);
  if (activeLang() === 'ko') return `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})`;
  return `${d.getMonth() + 1}月${d.getDate()}日（${JA_DOW[d.getDay()]}）`;
}
export function formatDateShort(dateStr) {
  const d = parseLocalDate(dateStr);
  return `${EN_MON[d.getMonth()]} ${d.getDate()}`;
}
export function formatMonthTitle(year, month0) {
  return activeLang() === 'ko' ? `${year}년 ${month0 + 1}월` : `${year}年${month0 + 1}月`;
}
export function formatTime(ms) {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
/** 75.4 -> '1:15' */
export function formatDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
}
export function formatBytes(n) {
  if (!Number.isFinite(n)) return '?';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
export function round(n, dp = 1) {
  const f = 10 ** dp;
  return Math.round((Number(n) || 0) * f) / f;
}
export function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escape ANY model/user text before putting it in innerHTML. */
export function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

/** Tagged template that escapes every interpolation unless wrapped with raw(). */
export function html(strings, ...vals) {
  let out = '';
  koMode = activeLang() === 'ko'; // Korean mode: the app's own labels are Korean (js/ko-ui.js); values stay as written
  const parts = koMode ? koStrings(strings) : strings;
  parts.forEach((s, i) => {
    out += s;
    if (i < vals.length) out += toHtml(vals[i]);
  });
  return new RawHtml(out);
}
let koMode = false;
const koCache = new WeakMap();
function koStrings(strings) {
  let t = koCache.get(strings);
  if (!t) { t = strings.map(localiseStatic); koCache.set(strings, t); }
  return t;
}
class RawHtml { constructor(s) { this.s = s; } toString() { return this.s; } }
export function raw(s) { return new RawHtml(String(s ?? '')); }
function toHtml(v) {
  if (v == null || v === false) return '';
  if (v instanceof RawHtml) return v.s;
  if (Array.isArray(v)) return v.map(toHtml).join('');
  return escapeHtml(koMode && typeof v === 'string' ? localiseLabel(v) : v);
}

/** Character-level diff (LCS) for short strings → [{type:'same'|'del'|'ins', text}] */
export function diffChars(a, b) {
  a = Array.from(String(a ?? '')); b = Array.from(String(b ?? ''));
  if (a.length * b.length > 250000) {
    return [{ type: 'del', text: a.join('') }, { type: 'ins', text: b.join('') }];
  }
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  const push = (type, ch) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += ch; else out.push({ type, text: ch });
  };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { push('same', a[i]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { push('del', a[i]); i++; }
    else { push('ins', b[j]); j++; }
  }
  while (i < n) push('del', a[i++]);
  while (j < m) push('ins', b[j++]);
  return out;
}

// ---------- Streaks (pure) ----------

/** Entry counts toward the streak only if it is long enough. */
export function isQualifying(entry, minSeconds = 60) {
  // v8 quiet mode: a typed entry counts by characters (its own minChars, saved when it was written)
  if (entry && entry.typed) return Number(entry.chars) >= (Number(entry.minChars) || 60);
  return !!entry && Number(entry.durationSec) >= Number(minSeconds);
}

/**
 * computeStreaks(entries, minSeconds, today='YYYY-MM-DD')
 * -> { current, best, todayDone, qualifyingDates:Set<string> }
 * Today not yet done does NOT break the streak (counts back from yesterday).
 */
export function computeStreaks(entries, minSeconds = 60, today = localDateStr()) {
  const qualifyingDates = new Set();
  for (const e of entries || []) {
    if (isQualifying(e, minSeconds) && e.date) qualifyingDates.add(e.date);
  }
  const todayDone = qualifyingDates.has(today);
  let current = 0;
  let cursor = todayDone ? today : addDays(today, -1);
  while (qualifyingDates.has(cursor)) { current++; cursor = addDays(cursor, -1); }

  const sorted = [...qualifyingDates].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  return { current, best: Math.max(best, current), todayDone, qualifyingDates };
}

/** Sum of durationSec per local date. */
export function secondsByDate(entries) {
  const m = new Map();
  for (const e of entries || []) m.set(e.date, (m.get(e.date) || 0) + (Number(e.durationSec) || 0));
  return m;
}

/** Last ~N correction strings from most recent entries, for analyzeEntry({recentMistakes}). */
export function collectRecentMistakes(entries, limit = 15) {
  const out = [];
  const sorted = [...(entries || [])].sort((a, b) => b.createdAt - a.createdAt);
  for (const e of sorted) {
    const cs = e.analysis?.corrections || [];
    for (const c of cs) {
      if (!c?.corrected) continue;
      out.push(`${c.type || 'other'}: ${c.original ? c.original + ' → ' : ''}${c.corrected}`);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

// ---------- Practice sessions (pure) ----------

/** A user turn that got feedback: not pending/failed, and not an unclear voice turn (heard ''). */
export function isCompletedUserTurn(t) {
  return !!t && t.role === 'user' && !t.pending && !t.error && !!String(t.ja || '').trim();
}
/** User turns that count (turn count + streak). */
export function completedUserTurns(session) {
  return (session?.turns || []).filter(isCompletedUserTurn);
}
export function sessionQualifies(session, minTurns = 5) {
  return completedUserTurns(session).length >= Number(minTurns);
}
/**
 * Streak pseudo-entries for practice sessions: one per qualifying session, with durationSec = minSeconds
 * so computeStreaks() (unchanged, pure) counts its date. Non-qualifying sessions are left out.
 */
export function sessionPseudoEntries(sessions, minTurns = 5, minSeconds = 60) {
  const out = [];
  for (const s of sessions || []) {
    if (!s?.date || !sessionQualifies(s, minTurns)) continue;
    out.push({ id: s.id, date: s.date, createdAt: s.createdAt || 0, durationSec: Number(minSeconds) || 60, pseudo: 'session' });
  }
  return out;
}
/** History for practiceTurn: [{role, ja, en?}] — AI turns keep `en` (translate drills put the sentence there);
 * pending/failed/unclear user turns are skipped. */
export function sessionHistory(session) {
  return (session?.turns || []).filter((t) => t.role === 'ai' || isCompletedUserTurn(t))
    .map((t) => (t.role === 'ai' ? { role: 'ai', ja: String(t.ja || ''), en: String(t.en || '') } : { role: 'user', ja: String(t.ja || '') }));
}
/** Turns for summarizeSession: full records minus pending/failed user turns. */
export function summaryTurns(session) {
  return (session?.turns || []).filter((t) => t.role === 'ai' || (!t.pending && !t.error))
    .map(({ pending, error, errorCode, ...rest }) => rest);
}
/** Recent practice corrections in collectRecentMistakes' string format, newest first. */
export function collectSessionMistakes(sessions, limit = 10) {
  const out = [];
  const sorted = [...(sessions || [])].sort((a, b) => b.createdAt - a.createdAt);
  for (const s of sorted) {
    const turns = (s.turns || []).filter((t) => t.role === 'user' && t.correction?.needed && t.correction.corrected).reverse();
    for (const t of turns) {
      out.push(`${t.correction.type || 'other'}: ${t.ja ? t.ja + ' → ' : ''}${t.correction.corrected}`);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

export function averageScore(scores) {
  if (!scores) return null;
  const v = Object.values(scores).filter((x) => Number.isFinite(x));
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Let the browser paint before heavy sync work. */
export const nextPaint = () => new Promise((r) => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(r, 0));
  else setTimeout(r, 0);
});

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- v3: hubs (出力 Output / 学習 Learn) ----------
export const HUB_TABS = {
  output: ['today', 'practice', 'calendar'],
  learn: ['review', 'targets', 'mistakes', 'trends', 'lessons', 'listen'],
};
export const HUB_IDS = Object.keys(HUB_TABS);
/** Routes that belong to a hub without being one of its tabs. */
const HUB_EXTRA = { report: 'learn', entry: 'output', retell: 'output', sounds: 'learn', benchmark: 'learn', exam: 'learn', hangul: 'learn' };

/** Which hub a route (view name) belongs to: 'output' | 'learn' | null (settings, setup, unknown). */
export function hubForView(view) {
  for (const h of HUB_IDS) if (HUB_TABS[h].includes(view)) return h;
  return HUB_EXTRA[view] || null;
}
/** The tab a route highlights in the bottom bar (practice/<id> → practice; entry pages → none). */
export function tabForView(view) {
  return hubForView(view) && HUB_TABS[hubForView(view)].includes(view) ? view : null;
}
/** Where switching to `hub` goes: its last-used tab if valid, else its first tab. */
export function hubTarget(hub, lastTabs) {
  const tabs = HUB_TABS[hub] || HUB_TABS.output;
  const t = lastTabs?.[hub];
  return tabs.includes(t) ? t : tabs[0];
}
/** Remember `view` as its hub's last tab. Returns a new object (unchanged input if nothing to remember). */
export function rememberTab(lastTabs, view) {
  const tab = tabForView(view);
  const base = lastTabs && typeof lastTabs === 'object' ? lastTabs : {};
  if (!tab) return base;
  const hub = hubForView(tab);
  return base[hub] === tab && base.hub === hub ? base : { ...base, [hub]: tab, hub };
}

// ---------- v3: mistakes library (pure) ----------
export const MISTAKE_TYPES = ['particle', 'conjugation', 'grammar', 'vocab', 'word_choice', 'register', 'other'];
export const MISTAKE_LABEL = {
  particle: ['助詞', 'Particles'], conjugation: ['活用', 'Conjugation'], grammar: ['文法', 'Grammar'],
  vocab: ['語彙', 'Vocabulary'], word_choice: ['言葉選び', 'Word choice'], register: ['丁寧さ', 'Register'], other: ['その他', 'Other'],
};
const mtype = (t) => (MISTAKE_TYPES.includes(t) ? t : 'other');
const newestFirst = (a, b) => b.at - a.at || a.order - b.order;
const tstr = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Every correction from diary analyses (analysis.corrections) and practice turns (turn.correction with
 * needed && corrected), newest first. -> [{ id, type, original, corrected, note, date, at, source:'entry'|'session',
 * sourceId, sourceTitle }]
 */
export function collectMistakes(entries, sessions) {
  const out = [];
  for (const e of entries || []) {
    const cs = Array.isArray(e?.analysis?.corrections) ? e.analysis.corrections : [];
    cs.forEach((c, i) => {
      if (!c || !tstr(c.corrected)) return;
      out.push({ id: `${e.id}#${i}`, type: mtype(c.type), original: tstr(c.original), corrected: tstr(c.corrected), note: tstr(c.explanation),
        date: e.date, at: Number(e.createdAt) || 0, order: i, source: 'entry', sourceId: e.id, sourceTitle: tstr(e.prompt?.ja) });
    });
  }
  for (const ses of sessions || []) {
    (ses?.turns || []).forEach((t, i) => {
      const c = t?.correction;
      if (t?.role !== 'user' || !c?.needed || !tstr(c.corrected) || c.type === 'none') return;
      out.push({ id: `${ses.id}#${i}`, type: mtype(c.type), original: tstr(t.ja), corrected: tstr(c.corrected), note: tstr(c.note),
        date: ses.date, at: Number(t.at) || (Number(ses.createdAt) || 0) + i, order: i, source: 'session', sourceId: ses.id,
        sourceTitle: tstr(ses.scenario?.titleJa) });
    });
  }
  return out.sort(newestFirst);
}

/** Case/width-insensitive search over original, corrected, note, type and source title. */
export function filterMistakes(list, query) {
  const q = String(query || '').normalize('NFKC').trim().toLowerCase();
  if (!q) return list || [];
  return (list || []).filter((m) => [m.original, m.corrected, m.note, m.type, ...(MISTAKE_LABEL[m.type] || []), m.sourceTitle]
    .join(' ').normalize('NFKC').toLowerCase().includes(q));
}

/** Group by type: most frequent first (ties in MISTAKE_TYPES order), newest first inside a group. */
export function groupMistakes(list) {
  const by = new Map();
  for (const m of list || []) { if (!by.has(m.type)) by.set(m.type, []); by.get(m.type).push(m); }
  return [...by.entries()]
    .map(([type, items]) => ({ type, count: items.length, items: items.slice().sort(newestFirst) }))
    .sort((a, b) => b.count - a.count || MISTAKE_TYPES.indexOf(a.type) - MISTAKE_TYPES.indexOf(b.type));
}

/** This month's picture: total, top types, and corrections that came up more than once. */
export function monthSummary(list, today = localDateStr()) {
  const month = String(today).slice(0, 7);
  const mine = (list || []).filter((m) => String(m.date || '').startsWith(month));
  const byType = groupMistakes(mine).map(({ type, count }) => ({ type, count }));
  const key = (t) => String(t || '').normalize('NFKC').replace(/[\s。、！？!?.,「」]/g, '');
  const rep = new Map();
  for (const m of mine) {
    const k = key(m.corrected);
    if (!k) continue;
    const r = rep.get(k) || { corrected: m.corrected, type: m.type, count: 0 };
    r.count++; rep.set(k, r);
  }
  const repeats = [...rep.values()].filter((r) => r.count > 1).sort((a, b) => b.count - a.count).slice(0, 3);
  return { month, total: mine.length, byType, repeats };
}

/**
 * Collapse the same correction made again and again (same original → same corrected) into one row.
 * Input newest first; -> [{ ...newest, count, firstDate, occurrences:[items newest first] }], ordered by newest occurrence.
 */
export function clusterMistakes(items) {
  const key = (t) => String(t || '').normalize('NFKC').replace(/[\s。、！？!?.,「」]/g, '');
  const by = new Map();
  for (const m of items || []) {
    const k = `${m.type}|${key(m.original)}|${key(m.corrected)}`;
    const c = by.get(k);
    if (c) { c.count++; c.occurrences.push(m); if (String(m.date) < String(c.firstDate)) c.firstDate = m.date; }
    else by.set(k, { ...m, count: 1, firstDate: m.date, occurrences: [m] });
  }
  return [...by.values()];
}

// ---------- v8 accessibility helpers (pure, except announce() which no-ops without a DOM) ----------
const JA_CHARS = '\\u3040-\\u30ff\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff\\uff66-\\uff9f々〆〇ヶ';
const JA_CHAR_RE = new RegExp(`[${JA_CHARS}]`, 'u');
/** A run of Japanese text: Japanese characters plus the punctuation / spaces / digits that sit between them. */
export const JA_RUN_RE = new RegExp(`[「『（(【〔]*[${JA_CHARS}](?:[${JA_CHARS}\\u3000-\\u303f\\uff01-\\uff0f\\uff1a-\\uff20ー〜～・…\\s\\d]*[${JA_CHARS}])?[」』）)】〕。、！？!?ー〜…]*`, 'gu');
export function hasJapanese(text) { return JA_CHAR_RE.test(String(text ?? '')); }
/** Share of letters that are Japanese (0–1); ignores spaces, digits and punctuation. */
export function japaneseRatio(text) {
  const s = String(text ?? '');
  let ja = 0, latin = 0;
  for (const ch of s) { if (JA_CHAR_RE.test(ch)) ja++; else if (/[A-Za-z\u00c0-\u024f]/.test(ch)) latin++; }
  return ja + latin ? ja / (ja + latin) : 0;
}
export function isMostlyJapanese(text) { return hasJapanese(text) && japaneseRatio(text) >= 0.6; }
/** Japanese text in a span marked lang="ja" (escaped). Screen readers then use a Japanese voice for it. */
export function jaSpan(text, cls = '') { return html`<span lang="ja"${cls ? raw(` class="${escapeHtml(cls)}"`) : ''}>${text}</span>`; }
/** Split mixed text into [{ text, ja:boolean }] pieces at Japanese runs. */
export function splitJapanese(text) {
  const s = String(text ?? '');
  const out = [];
  let i = 0;
  for (const m of s.matchAll(JA_RUN_RE)) {
    if (m.index > i) out.push({ text: s.slice(i, m.index), ja: false });
    out.push({ text: m[0], ja: true });
    i = m.index + m[0].length;
  }
  if (i < s.length) out.push({ text: s.slice(i), ja: false });
  return out;
}

const PITCH_TYPES = { heiban: '平板', atamadaka: '頭高', nakadaka: '中高', odaka: '尾高' };
/**
 * Pitch pattern 'LHHH (heiban)' → { pattern:'LHHH', words:'low-high-high-high', kanji:'低高高高', type:'heiban'|…|'',
 *   label:'low-high-high-high (heiban)' } — what a screen reader should say, and what the eye can read. null if no H/L.
 * The type comes from the text when given; otherwise it's inferred only where the pattern alone decides it.
 */
export function describePitch(s) {
  const str = String(s ?? '');
  const m = str.match(/[HL]{1,12}/);
  if (!m) return null;
  const p = m[0];
  let type = (str.toLowerCase().match(/heiban|atamadaka|nakadaka|odaka/) || [''])[0];
  if (!type) {
    if (p.length > 1 && p[0] === 'H' && !p.slice(1).includes('H')) type = 'atamadaka';
    else if (p[0] === 'L' && /^LH+L+$/.test(p)) type = 'nakadaka';
  }
  const words = [...p].map((c) => (c === 'H' ? 'high' : 'low')).join('-');
  const kanji = [...p].map((c) => (c === 'H' ? '高' : '低')).join('');
  return { pattern: p, words, kanji, type, typeJa: PITCH_TYPES[type] || '', label: `${words}${type ? ` (${type})` : ''}` };
}

/** Three choices for the untimed Catch-the-word round: the word at `index` + 2 others from the song, shuffled. */
export function untimedChoices(words, index, rand = Math.random) {
  const list = Array.isArray(words) ? words : [];
  const target = list[index];
  if (!target) return [];
  const others = [...new Set(list.filter((w, i) => i !== index && w && w.word !== target.word).map((w) => w.word))];
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  const out = [target.word, ...others.slice(0, 2)];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** "<Screen> · 話し日記" for document.title. */
export function screenTitle(name) { const n = String(name ?? '').replace(/\s+/g, ' ').trim(); const ko = activeLang() === 'ko'; return n ? `${n} · ${ko ? 'Hanashi Nikki' : '話し日記'}` : ko ? 'Hanashi Nikki' : '話し日記 Hanashi Nikki'; }

/**
 * Say `text` through the app's visually-hidden polite live region (#a11y-live, created on demand).
 * Repeated messages are re-announced (the region is cleared first). No-op outside a browser.
 */
let announceTimer = 0;
export function announce(text, { assertive = false } = {}) {
  if (typeof document === 'undefined' || !document.body) return;
  const id = assertive ? 'a11y-alert' : 'a11y-live';
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id; el.className = 'sr-only';
    el.setAttribute('aria-live', assertive ? 'assertive' : 'polite');
    el.setAttribute('aria-atomic', 'true');
    document.body.appendChild(el);
  }
  const msg = String(text ?? '').trim();
  el.textContent = '';
  clearTimeout(announceTimer);
  if (msg) announceTimer = setTimeout(() => { el.textContent = msg; }, 60);
}
