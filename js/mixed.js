// mixed.js — interleaved ("mixed") grammar review. PURE (no DOM / IndexedDB / network): node-testable.
// The view (js/views/mixed.js) does the I/O.
//
// A session is ~8–12 check items drawn from grammar points the learner has already learned (progress status
// 'learning' / 'mastered'; 'known' at a low weight). Confusable patterns are deliberately put side by side — points
// linked by their `contrasts`, or sharing a meaning family (reason, concession, condition, intention, hearsay /
// appearance, …) — and items are interleaved so the same point never appears twice in a row. Points not reviewed
// recently and points with past misses are preferred. Check types are mixed (mcq / fill / transform).
//
// Progress fields added (additive; normaliseProgress keeps unknown fields):
//   mixedSeen:number, mixedRight:number, lastMixedAt:number(ms), mixedDates:string[] ('YYYY-MM-DD', for the streak)

import { normaliseAnswer, dateOf, seededShuffle } from './lessons-engine.js';
import { targetKey } from './targets.js';

const DAY = 86400000;
const s = (v) => (typeof v === 'string' ? v.trim() : '');
const arr = (v) => (Array.isArray(v) ? v : []);

export const MIXED_MIN_ITEMS = 8;
export const MIXED_MAX_ITEMS = 12;
export const MIXED_MAX_POINTS = 6;
export const MIXED_PER_POINT_MAX = 3;
export const MIXED_MAX_TRANSFORMS = 2;   // transform instructions usually name the pattern: keep them few
export const STATUS_WEIGHT = { learning: 1, mastered: 0.6, known: 0.3 };
export const MIXED_MINUTES = 3;

// Meaning families: points in the same family get confused with each other even when their `contrasts` don't
// name each other. Matched against the English meaning (and a few Japanese titles).
export const FAMILIES = [
  { id: 'reason', label: 'reasons & causes', re: /\bbecause\b|\breason|\bcause|thanks to|\bdue to|precisely because|now that|\bsince\b|\bso\b —|^so\b/i, ja: /ので|から|せいで|おかげ|ゆえ|もん/ },
  { id: 'concession', label: 'even though / even if', re: /even though|even if|although|despite|in spite|and yet/i, ja: /のに|ても|くせに|ものの|たって/ },
  { id: 'condition', label: 'conditions (if / when)', re: /\bif\b|assuming|suppose|\bunless\b|\bwhen\b.*\bthen\b/i, ja: /たら|なら|〜ば$|〜と（条件）|としたら/ },
  { id: 'intention', label: 'plans & intentions', re: /intend|intention|\bplan|I think I.ll|decide|decision|in order to|so that|purpose|make sure|make a point/i, ja: /つもり|ようと思う|ことにする|ために|べく|ようにする/ },
  { id: 'appearance', label: 'seems / looks / I heard', re: /\bseem|\blooks?\b|appar|hearsay|I heard|rumou?r|\bas if\b|-ish\b/i, ja: /そう|らしい|ようだ|みたい|っぽい/ },
  { id: 'guess', label: 'how sure you are', re: /\bmaybe\b|\bmight\b|must be|sure that|\bexpect|I wonder|\bguess|probably|could well|no way that/i, ja: /かもしれない|はず|違いない|かな|だろう/ },
  { id: 'obligation', label: 'should / must / no need', re: /\bshould\b|\bmust\b|have to|had better|no need|gotta|mustn|forced to|no choice/i, ja: /べき|ほうがいい|なきゃ|なければ|ざるを得ない|ことはない/ },
  { id: 'giving', label: 'giving, receiving & requests', re: /for me|for someone|\brequest|ask someone|could you|can you|\bwant (someone|you)\b|let me/i, ja: /てもらう|てくれる|てあげる|てほしい|させて/ },
  { id: 'keigo', label: 'keigo', re: /honorific|humble|keigo|respect/i, ja: /尊敬|謙譲|お〜/ },
  { id: 'time', label: 'timing (while / just / as soon as)', re: /\bwhile\b|the moment|as soon as|\bjust\b.*\b(did|done|happened)|right after|every time|ever since|\bbefore\b|middle of|about to|no sooner/i, ja: /うちに|ところ|たばかり|とたん|最中|次第|たびに|以来|ながら/ },
  { id: 'limits', label: 'only / even / let alone', re: /\bonly\b|\beven\b(?! though| if)|not even|let alone|not only|nothing but|not just|far from/i, ja: /しか|ばかり|さえ|すら|おろか|どころか|限らず|だけ/ },
  { id: 'change', label: 'change (become / start to)', re: /\bbecome\b|\bcome to\b|start to|gradually|in the process/i, ja: /ようになる|つつある|なくなる/ },
  { id: 'voice', label: 'passive & causative', re: /passive|causative|\bmade to\b|\bmake (someone|them)\b|\blet (someone|them)\b/i, ja: /受け身|使役/ },
  { id: 'aspect', label: 'ている / てある / ておく / てしまう', re: /in advance|has been done|left (that way|done)|completely|regret|by accident/i, ja: /てある|ておく|てしまう|ちゃう|まま/ },
];

/** Family ids for a grammar point. */
export function familiesOf(point) {
  const en = `${s(point?.meaning)}`;
  const t = s(point?.title);
  return FAMILIES.filter((f) => f.re.test(en) || (f.ja && f.ja.test(t))).map((f) => f.id);
}
export const familyLabel = (id) => FAMILIES.find((f) => f.id === id)?.label || id;

/** Comparable cores of a pattern string: "〜ために・〜ように" → ['ために', 'ように']; parentheticals dropped. */
export function patternCores(pattern) {
  return String(pattern || '')
    .split(/[・\/／]|\s—\s|\s-\s|,|、/)
    .map((x) => targetKey(x.replace(/[〜~～]/g, '').replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '')))
    .map((x) => x.replace(/[？?！!]/g, ''))
    .filter((x) => x.length >= 1);
}

/**
 * Confusable links between points: A–B when A's contrasts name B's title (either way round).
 * -> Map(id -> Set(id))
 */
export function contrastLinks(points) {
  const list = arr(points);
  const coreMap = new Map(); // core -> [ids]
  for (const p of list) for (const c of patternCores(p.title)) { if (!coreMap.has(c)) coreMap.set(c, []); coreMap.get(c).push(p.id); }
  const out = new Map(list.map((p) => [p.id, new Set()]));
  for (const p of list) {
    for (const c of arr(p.contrasts)) {
      const cores = patternCores(c?.pattern);
      for (const core of cores) {
        for (const id of coreMap.get(core) || []) {
          if (id === p.id) continue;
          out.get(p.id).add(id);
          out.get(id)?.add(p.id);
        }
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// candidates + weights
// ---------------------------------------------------------------------------------------------------------------

/** Grammar points the learner has learned: [{ point, prog }] (status learning / mastered, + known if asked). */
export function learnedPoints(points, progress, { includeKnown = true } = {}) {
  const prog = new Map(arr(progress).filter((p) => p && p.kind === 'grammar').map((p) => [p.id, p]));
  const ok = includeKnown ? ['learning', 'mastered', 'known'] : ['learning', 'mastered'];
  return arr(points).filter((p) => p && p.id && ok.includes(prog.get(p.id)?.status)).map((p) => ({ point: p, prog: prog.get(p.id) }));
}
/** How many points count for the home card (learning + mastered; 'known' only counts if it was reviewed here). */
export function learnedCount(points, progress) {
  return learnedPoints(points, progress).filter((x) => x.prog.status !== 'known' || x.prog.mixedSeen).length;
}

/** Deterministic PRNG from a string seed (mulberry32 over an FNV hash). */
export function rng(seed = '') {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Review weight of a learned point: status × staleness × miss boost.
 *  - staleness: days since its last mixed review (or last lesson) — 0.5 (today) … 2 (two weeks+); never mixed +0.5
 *  - miss boost: 1 + 2·misses/(seen+2) — a point missed 3 of 4 times weighs 2×
 */
export function pointWeight(prog, now = Date.now()) {
  const st = STATUS_WEIGHT[prog?.status] ?? 0;
  if (!st) return 0;
  const last = Number(prog.lastMixedAt) || Number(prog.lastSeenAt) || 0;
  const days = last ? Math.max(0, (now - last) / DAY) : 14;
  let stale = 0.5 + (Math.min(days, 14) / 14) * 1.5;
  if (!prog.lastMixedAt) stale += 0.5;
  const seen = Math.max(0, Number(prog.mixedSeen) || 0);
  const right = Math.max(0, Math.min(seen, Number(prog.mixedRight) || 0));
  const boost = 1 + (2 * (seen - right)) / (seen + 2);
  return st * stale * boost;
}

// ---------------------------------------------------------------------------------------------------------------
// checks
// ---------------------------------------------------------------------------------------------------------------
export function validCheck(c) {
  if (!c || !s(c.prompt)) return false;
  if (c.type === 'mcq') return arr(c.options).length >= 2 && Number.isInteger(c.answer) && c.answer >= 0 && c.answer < c.options.length;
  return (c.type === 'fill' || c.type === 'transform') && arr(c.accept).some((a) => s(a));
}

/** A point's check indices in review order: contrast MCQs first, then m · f · m · t interleaving. */
export function orderedChecks(point) {
  const checks = arr(point?.checks);
  const idx = checks.map((c, i) => [c, i]).filter(([c]) => validCheck(c));
  const mcq = idx.filter(([c]) => c.type === 'mcq').sort((a, b) => (b[0].contrast ? 1 : 0) - (a[0].contrast ? 1 : 0)).map(([, i]) => i);
  const fill = idx.filter(([c]) => c.type === 'fill').map(([, i]) => i);
  const tr = idx.filter(([c]) => c.type === 'transform').map(([, i]) => i);
  const pattern = ['mcq', 'fill', 'mcq', 'transform'];
  const pools = { mcq, fill, transform: tr };
  const out = [];
  let k = 0;
  while (mcq.length || fill.length || tr.length) {
    const t = pattern[k++ % pattern.length];
    if (pools[t].length) out.push(pools[t].shift());
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// session building
// ---------------------------------------------------------------------------------------------------------------

/**
 * Arrange items so the same point never appears twice in a row (whenever that's possible), confusable points sit
 * next to each other, and check types alternate. Greedy: after each item, pick from the remaining the one that
 * (1) isn't the same point, (2) belongs to the point with the most items left (so no pile-up at the end),
 * (3) shares a cluster with the previous one, (4) has a different type.
 */
export function interleave(items, { linked = () => false } = {}) {
  const left = arr(items).slice();
  const out = [];
  while (left.length) {
    const prev = out[out.length - 1];
    const remaining = new Map();
    for (const it of left) remaining.set(it.pointId, (remaining.get(it.pointId) || 0) + 1);
    let best = -1, bestScore = -Infinity;
    left.forEach((it, i) => {
      let sc = 0;
      if (prev && it.pointId === prev.pointId) sc -= 1000;
      sc += remaining.get(it.pointId) * 10;
      if (prev && it.cluster === prev.cluster) sc += 6;
      else if (prev && linked(prev.pointId, it.pointId)) sc += 4;
      if (prev && it.type !== prev.type) sc += 3;
      sc -= i * 0.001; // stable
      if (sc > bestScore) { bestScore = sc; best = i; }
    });
    out.push(left.splice(best, 1)[0]);
  }
  // Repair pass (only reachable when one point dominates): move a repeated item to a spot between two others.
  for (let i = 1; i < out.length; i++) {
    if (out[i].pointId !== out[i - 1].pointId) continue;
    for (let j = 0; j <= out.length; j++) {
      if (j === i || j === i + 1) continue;
      const a = out[j - 1], b = out[j];
      if ((a && a.pointId === out[i].pointId) || (b && b.pointId === out[i].pointId)) continue;
      const [it] = out.splice(i, 1);
      out.splice(j > i ? j - 1 : j, 0, it);
      break;
    }
  }
  return out;
}

/** True when a session has the same point back to back. */
export function hasBackToBack(items) {
  return arr(items).some((it, i) => i > 0 && it.pointId === items[i - 1].pointId);
}

/**
 * Build a mixed-review session.
 *   points   — all grammar points (content, any order)
 *   progress — progress records
 * -> { items:[{ key, pointId, checkIndex, type, preview, cluster }], points:[ids], clusters:[[ids]], preview:boolean,
 *      empty:boolean, learned:number, minutes }
 */
export function buildSession({ points = [], progress = [], now = Date.now(), seed = '', includeKnown = true,
  min = MIXED_MIN_ITEMS, max = MIXED_MAX_ITEMS, maxPoints = MIXED_MAX_POINTS } = {}) {
  const all = arr(points).filter((p) => p && p.id);
  const byId = new Map(all.map((p) => [p.id, p]));
  const learned = learnedPoints(all, progress, { includeKnown }).filter((x) => orderedChecks(x.point).length);
  const rand = rng(`${seed}|${dateOf(now)}`);
  const empty = { items: [], points: [], clusters: [], preview: false, empty: true, learned: learned.length, minutes: 0 };
  if (!learned.length) return empty;

  const links = contrastLinks(all);
  const fam = new Map(all.map((p) => [p.id, new Set(familiesOf(p))]));
  const linkedContrast = (a, b) => !!links.get(a)?.has(b);
  const linkedFamily = (a, b) => [...(fam.get(a) || [])].some((f) => fam.get(b)?.has(f));
  const linked = (a, b) => linkedContrast(a, b) || linkedFamily(a, b);

  const weight = new Map(learned.map((x) => [x.point.id, pointWeight(x.prog, now) * (0.85 + 0.3 * rand())]));
  const progById = new Map(learned.map((x) => [x.point.id, x.prog]));
  const ranked = learned.map((x) => x.point.id).sort((a, b) => weight.get(b) - weight.get(a));

  // clusters: highest-weight unselected point + up to 2 confusable neighbours (contrast links first, then family)
  const nPoints = Math.min(ranked.length, maxPoints);
  const chosen = [];
  const clusters = [];
  const taken = new Set();
  for (const anchor of ranked) {
    if (chosen.length >= nPoints) break;
    if (taken.has(anchor)) continue;
    const cl = [anchor]; taken.add(anchor); chosen.push(anchor);
    const neigh = ranked.filter((id) => !taken.has(id) && linked(anchor, id))
      .sort((a, b) => (linkedContrast(anchor, b) ? 1 : 0) - (linkedContrast(anchor, a) ? 1 : 0) || weight.get(b) - weight.get(a));
    for (const id of neigh) {
      if (cl.length >= 3 || chosen.length >= nPoints) break;
      cl.push(id); taken.add(id); chosen.push(id);
    }
    clusters.push(cl);
  }

  // previews: fewer than 3 learned → the next curriculum points' MCQs (not tracked, no cards)
  const previews = [];
  if (chosen.length < 3) {
    const prog = new Map(arr(progress).map((p) => [p.id, p]));
    const upcoming = all.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .filter((p) => !chosen.includes(p.id) && (!prog.get(p.id) || prog.get(p.id).status === 'new')
        && arr(p.checks).some((c) => c?.type === 'mcq' && validCheck(c)));
    // v8 Tracks: "next" = after the earliest learned point (so an N3 learner isn't previewed the N5 starter points)
    const firstOrder = Math.min(...chosen.map((id) => byId.get(id)?.order ?? 0));
    const after = upcoming.filter((p) => (p.order ?? 0) > firstOrder);
    const pool = after.length ? after : upcoming;
    // prefer upcoming points that are confusable with what's learned
    const near = pool.filter((p) => chosen.some((id) => linked(id, p.id)));
    for (const p of [...near, ...pool]) {
      if (chosen.length + previews.length >= 3) break;
      if (!previews.includes(p.id)) previews.push(p.id);
    }
  }

  // item allocation: 1 each, then extra by weight (≤ 3 per point, ≤ available checks)
  const avail = new Map(chosen.map((id) => [id, orderedChecks(byId.get(id))]));
  const count = new Map(chosen.map((id) => [id, 1]));
  const capOf = (id) => Math.min(MIXED_PER_POINT_MAX, avail.get(id).length);
  const previewItems = previews.length;
  const target = Math.max(Math.min(min, chosen.reduce((n, id) => n + capOf(id), 0) + previewItems), Math.min(max, chosen.length * 2 + previewItems));
  let total = chosen.length + previewItems;
  for (let guard = 0; total < target && guard < 100; guard++) {
    const can = chosen.filter((id) => count.get(id) < capOf(id)).sort((a, b) => weight.get(b) / count.get(b) - weight.get(a) / count.get(a));
    if (!can.length) break;
    count.set(can[0], count.get(can[0]) + 1); total++;
  }

  const clusterOf = new Map();
  clusters.forEach((cl, i) => cl.forEach((id) => clusterOf.set(id, i)));
  const items = [];
  let transforms = 0;
  for (const id of chosen) {
    const order = avail.get(id);
    const offset = order.length ? (Number(progById.get(id)?.mixedSeen) || 0) % order.length : 0; // rotate through checks over sessions
    const rotated = order.slice(offset).concat(order.slice(0, offset));
    const pick = [];
    for (const ci of rotated) {
      if (pick.length >= count.get(id)) break;
      const c = byId.get(id).checks[ci];
      if (c.type === 'transform' && transforms >= MIXED_MAX_TRANSFORMS) continue;
      if (c.type === 'transform') transforms++;
      pick.push(ci);
    }
    for (const ci of pick) items.push({ key: `${id}#${ci}`, pointId: id, checkIndex: ci, type: byId.get(id).checks[ci].type, preview: false, cluster: clusterOf.get(id) });
  }
  for (const id of previews) {
    const p = byId.get(id);
    const ci = p.checks.findIndex((c) => c?.type === 'mcq' && validCheck(c));
    items.push({ key: `${id}#${ci}`, pointId: id, checkIndex: ci, type: 'mcq', preview: true, cluster: clusters.length });
  }
  // a little randomness in which item goes first, then the greedy interleave does the rest
  const shuffled = seededShuffle(items, `${seed}|${dateOf(now)}|order`);
  const ordered = interleave(shuffled, { linked });
  return { items: ordered, points: chosen, previews, clusters, preview: previews.length > 0, empty: false,
    learned: learned.length, minutes: Math.max(2, Math.round(ordered.length * 0.3)) };
}

// ---------------------------------------------------------------------------------------------------------------
// grading + results
// ---------------------------------------------------------------------------------------------------------------

/** The check object of an item (null when content changed). */
export function itemCheck(item, byId) {
  const p = byId instanceof Map ? byId.get(item?.pointId) : null;
  const c = p ? arr(p.checks)[item.checkIndex] : null;
  return validCheck(c) ? c : null;
}

/** The expected answer text of a check. */
export function expectedAnswer(check) {
  if (!check) return '';
  return check.type === 'mcq' ? s(check.options[check.answer]) : s(arr(check.accept)[0]);
}

/**
 * Grade a typed answer: 'ok' | 'close' (alsoOk: grammatical but a different pattern) | 'bad'.
 * `match(answer, accept)` defaults to the engine's normalised comparison; the view passes lesson-ai's matcher.
 */
export function gradeTyped(check, text, match = null) {
  const m = typeof match === 'function' ? match : (a, acc) => arr(acc).some((x) => normaliseAnswer(x) === normaliseAnswer(a) && normaliseAnswer(a));
  if (!s(text)) return 'bad';
  if (m(text, arr(check?.accept))) return 'ok';
  if (arr(check?.alsoOk).length && m(text, check.alsoOk)) return 'close';
  return 'bad';
}

/**
 * Which pattern a piece of answer text uses, for "you picked X where Y fits": the longest pattern core (the item's
 * point title, its contrasts, then the other points in the session) found in the text. -> { label, pointId|null } | null
 */
export function patternIn(text, point, others = []) {
  const t = targetKey(String(text || '').replace(/[〜~～]/g, ''));
  if (!t) return null;
  const cands = [];
  for (const c of patternCores(point?.title)) cands.push({ core: c, label: s(point.title), pointId: point.id, rank: 3 });
  for (const ct of arr(point?.contrasts)) for (const c of patternCores(ct?.pattern)) cands.push({ core: c, label: s(ct.pattern), pointId: null, rank: 2 });
  for (const o of arr(others)) if (o && o.id !== point?.id) for (const c of patternCores(o.title)) cands.push({ core: c, label: s(o.title), pointId: o.id, rank: 1 });
  const hits = cands.filter((c) => c.core.length >= 1 && t.includes(c.core));
  if (!hits.length) return null;
  hits.sort((a, b) => b.core.length - a.core.length || b.rank - a.rank);
  return { label: hits[0].label, pointId: hits[0].pointId };
}

/** Point id whose title matches a label (for contrast patterns that are also points). */
function pointByLabel(label, points) {
  const cores = patternCores(label);
  return arr(points).find((p) => patternCores(p.title).some((c) => cores.includes(c)))?.id || null;
}

/**
 * Session results. answers[i] = { verdict:'ok'|'close'|'bad', value } (value = option index for mcq, text otherwise).
 * -> { total, right, close, wrong, scored (non-preview total), perPoint: Map(id -> { seen, right }),
 *      mixups: [{ picked, expected, count, kind:'mixup'|'form', pointId, examples:[{ picked, expected }] }] }
 */
export function summarise(items, answers, byId, { allPoints = [] } = {}) {
  const res = { total: 0, right: 0, close: 0, wrong: 0, scored: 0, perPoint: new Map(), mixups: [] };
  const sessionPoints = [...new Set(arr(items).map((it) => it.pointId))].map((id) => byId.get(id)).filter(Boolean);
  const mix = new Map();
  arr(items).forEach((it, i) => {
    const a = arr(answers)[i];
    const c = itemCheck(it, byId);
    if (!a || !c) return;
    res.total++;
    if (a.verdict === 'ok') res.right++; else if (a.verdict === 'close') res.close++; else res.wrong++;
    if (!it.preview) {
      res.scored++;
      const pp = res.perPoint.get(it.pointId) || { seen: 0, right: 0, wrong: 0 };
      pp.seen++;
      if (a.verdict !== 'bad') pp.right++; else pp.wrong++;   // close = grammatical → counts as right for weighting
      res.perPoint.set(it.pointId, pp);
    }
    if (a.verdict !== 'bad') return;
    const point = byId.get(it.pointId);
    const pickedText = c.type === 'mcq' ? s(c.options[a.value]) : s(a.value);
    const expText = expectedAnswer(c);
    const pk = patternIn(pickedText, point, sessionPoints);
    const ex = patternIn(expText, point, sessionPoints) || { label: s(point.title), pointId: point.id };
    const kind = pk && pk.label === ex.label ? 'form' : 'mixup';
    const picked = pk ? pk.label : pickedText;
    const key = kind === 'form' ? `form|${ex.label}` : `${picked}|${ex.label}`;
    const cur = mix.get(key) || { picked, expected: ex.label, count: 0, kind, pointId: ex.pointId || pointByLabel(ex.label, allPoints) || point.id, examples: [] };
    cur.count++;
    if (cur.examples.length < 2) cur.examples.push({ picked: pickedText, expected: expText });
    mix.set(key, cur);
  });
  res.mixups = [...mix.values()].sort((a, b) => b.count - a.count);
  return res;
}

/** Plain-English line for a mix-up: "You picked 〜から where 〜ので fits ×2". */
export function mixupLine(m) {
  const times = m.count > 1 ? ` ×${m.count}` : '';
  if (m.kind === 'form') return `The form of ${m.expected} slipped${times}`;
  return `You picked ${m.picked} where ${m.expected} fits${times}`;
}

/**
 * Progress records after a finished session (non-preview points only): mixedSeen/mixedRight += , lastMixedAt,
 * mixedDates (+ today). Never changes status / doneDates / lessonCount. -> updated records
 */
export function progressAfterMixed(progress, perPoint, now = Date.now()) {
  const by = new Map(arr(progress).map((p) => [p.id, p]));
  const date = dateOf(now);
  const out = [];
  for (const [id, r] of perPoint instanceof Map ? perPoint : new Map(Object.entries(perPoint || {}))) {
    const prev = by.get(id);
    if (!prev) continue;
    out.push({ ...prev,
      mixedSeen: (Number(prev.mixedSeen) || 0) + (Number(r.seen) || 0),
      mixedRight: (Number(prev.mixedRight) || 0) + (Number(r.right) || 0),
      lastMixedAt: now,
      mixedDates: [...new Set([...arr(prev.mixedDates), date])].sort() });
  }
  return out;
}

/** Streak pseudo-entries: one per local date with a finished mixed review. */
export function mixedPseudoEntries(progress, minSeconds = 60) {
  const dates = new Set();
  for (const p of arr(progress)) for (const d of arr(p?.mixedDates)) if (/^\d{4}-\d{2}-\d{2}$/.test(String(d))) dates.add(d);
  return [...dates].sort().map((date) => ({ id: `mixed-${date}`, date, createdAt: 0, durationSec: Number(minSeconds) || 60, pseudo: 'mixed' }));
}

// ---------------------------------------------------------------------------------------------------------------
// cards
// ---------------------------------------------------------------------------------------------------------------

/**
 * ONE active-recall card for a missed item (the app runs it through ai.fixRecallCard). The front is the prompt
 * with its blank (+ English) — never the answer. -> spec | null
 */
export function cardSpecForItem(item, point, check, answer = null) {
  if (!point || !check || item?.preview) return null;
  const exp = expectedAnswer(check);
  if (!exp) return null;
  const prompt = s(check.prompt);
  const en = s(check.promptEn);
  const why = s(check.why);
  const title = s(point.title);
  const picked = answer ? (check.type === 'mcq' ? s(check.options?.[answer.value]) : s(answer.value)) : '';
  let front, back;
  if (check.type === 'transform') {
    front = `${s(check.instruction) || 'Rewrite it'}\n${prompt}`;
    back = `${exp}${why ? ` — ${why}` : ''}`;
  } else {
    front = `${prompt}${en ? `\n${en}` : ''}`;
    const full = prompt.includes('＿＿') ? prompt.replace(/＿＿+/, exp) : exp;
    back = `${full}${why ? ` — ${why}` : ''}`;
  }
  const f = normaliseAnswer(front), a = normaliseAnswer(exp);
  if (!a || (a.length >= 2 && f.includes(a))) return null;
  return { kind: 'grammar', front, back, answer: exp,
    note: `${title} · mixed review${picked && normaliseAnswer(picked) !== a ? ` · you put ${picked}` : ''}` };
}
