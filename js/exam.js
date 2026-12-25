// js/exam.js — v8 Wave 3: 模試 JLPT-style exam mode, PURE logic (no DOM; runs in Node). Views: js/views/exam.js.
//
// Sections: gengo 言語知識（文字・語彙・文法）· dokkai 読解 · choukai 聴解. Item types follow the JLPT's mondai types:
//   kanji 漢字読み · bunmyaku 文脈規定 · iikae 言い換え類義 · youhou 用法 · keishiki 文法形式の判断 · narabekae 文の組み立て(★)
//   dokkai 内容理解 (main / claim / reference / detail …) · kadai 課題理解 · point ポイント理解 · sokuji 即時応答 · kikitori 文の聞き取り
// Items are built ON-DEVICE from the content banks (vocab + grammar) where possible, from a few original seed passages,
// and from Gemini-generated items (original, schema-checked, cached on the device) otherwise — so a section works offline
// with whatever is on the device. Grading: one answer index per item (for ★並べ替え, the piece put in the ★ slot — as on
// the real test). Wrong items become active-recall review cards (examCardSpec).

import { levelRank, normLevel, LEVELS } from './level.js';

export const EXAM_LEVELS = LEVELS.slice();

export const SECTIONS = {
  gengo: { ja: '言語知識（文字・語彙・文法）', short: '言語知識', en: 'Language knowledge — vocabulary & grammar', types: ['kanji', 'bunmyaku', 'iikae', 'youhou', 'keishiki', 'narabekae'] },
  dokkai: { ja: '読解', short: '読解', en: 'Reading', types: ['dokkai'] },
  choukai: { ja: '聴解', short: '聴解', en: 'Listening', types: ['kadai', 'point', 'sokuji', 'kikitori'] },
};
export const SECTION_IDS = Object.keys(SECTIONS);

/** Item types: labels, instruction (as on the test), seconds per item (JLPT-like pace; dokkai/choukai computed). */
export const ITEM_TYPES = {
  kanji: { ja: '漢字読み', en: 'Kanji reading', section: 'gengo', sec: 25, instr: '【　】の言葉の読み方として最もよいものを、一つ選びなさい。' },
  bunmyaku: { ja: '文脈規定', en: 'Word in context', section: 'gengo', sec: 35, instr: '（　　）に入れるのに最もよいものを、一つ選びなさい。' },
  iikae: { ja: '言い換え類義', en: 'Paraphrase', section: 'gengo', sec: 35, instr: '【　】に意味が最も近いものを、一つ選びなさい。' },
  youhou: { ja: '用法', en: 'Usage', section: 'gengo', sec: 70, instr: '次の言葉の使い方として最もよいものを、一つ選びなさい。' },
  keishiki: { ja: '文法形式の判断', en: 'Grammar form', section: 'gengo', sec: 40, instr: '次の文の（　　）に入れるのに最もよいものを、一つ選びなさい。' },
  narabekae: { ja: '文の組み立て', en: 'Sentence ordering (★)', section: 'gengo', sec: 75, instr: '次の文の ★ に入る最もよいものを、一つ選びなさい。' },
  dokkai: { ja: '内容理解', en: 'Reading comprehension', section: 'dokkai', sec: 0, instr: '次の文章を読んで、質問に答えなさい。答えは、最もよいものを一つ選びなさい。' },
  kadai: { ja: '課題理解', en: 'Task-based listening', section: 'choukai', sec: 0, instr: 'まず質問を聞いてください。それから話を聞いて、最もよいものを一つ選んでください。' },
  point: { ja: 'ポイント理解', en: 'Key-point listening', section: 'choukai', sec: 0, instr: '話を聞いて、質問の答えとして最もよいものを一つ選んでください。' },
  sokuji: { ja: '即時応答', en: 'Quick response', section: 'choukai', sec: 0, instr: '文を聞いて、その返事として最もよいものを一つ選んでください。' },
  kikitori: { ja: '文の聞き取り', en: 'Sentence listening (app practice)', section: 'choukai', sec: 0, instr: '文を聞いて、意味として最もよいものを一つ選んでください。' },
};
export const DOKKAI_QTYPES = { main: '主旨', claim: '筆者の主張', reference: '指示語', detail: '内容理解', reason: '理由', vocab: '語句' };

/** Real JLPT overall pass lines (points out of 180) — shown for context only. */
export const PASS_LINE = { N1: 100, N2: 90, N3: 95, N4: 90, N5: 80 };

export const LENGTHS = { short: { en: 'Quick · ~10', n: 10 }, standard: { en: 'Standard · ~20', n: 20 }, long: { en: 'Long · ~30', n: 30 } };
export const TIMER_MODES = { timed: { en: 'Timed (JLPT pace)', factor: 1 }, extra: { en: 'Extra time ×1.5', factor: 1.5 }, untimed: { en: 'Untimed', factor: 0 } };

// ---------------------------------------------------------------------------------------------------------------
// small pure helpers
// ---------------------------------------------------------------------------------------------------------------

const JA = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
const HAN = /\p{Script=Han}/u;
const KANA = /^[\u3041-\u3096\u30a1-\u30faー]+$/u;
const arr = (x) => (Array.isArray(x) ? x : []);
const str = (v, n = 2000) => String(v ?? '').trim().slice(0, n);
const hasJa = (s) => JA.test(String(s ?? ''));
const jaCount = (s) => (String(s ?? '').match(/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu) || []).length;
const norm = (s) => String(s ?? '').normalize('NFKC').replace(/[\s　。、．，,.!?！？「」『』（）()…・〜~]/g, '');

/** Deterministic PRNG (mulberry32) so a session can be rebuilt / tested. */
export function rng(seed = 1) {
  let a = (Number(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(list, rand = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** Shuffle options keeping track of the answer. -> { options, answer } */
export function shuffleOptions(options, answer, rand = Math.random) {
  const idx = shuffle(options.map((_, i) => i), rand);
  return { options: idx.map((i) => options[i]), answer: idx.indexOf(answer) };
}
const pickN = (list, n, rand) => shuffle(list, rand).slice(0, n);
const uniqBy = (list, key) => { const seen = new Set(); return list.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }); };

/** Items of the learner's level first, then one level below / above (a small bank still fills a test). */
function byLevel(list, level, getLevel) {
  const r = levelRank(level);
  const exact = list.filter((x) => getLevel(x) === level);
  const near = list.filter((x) => { const d = levelRank(getLevel(x)) - r; return d === -1 || d === 1; });
  return { exact, near };
}

// ---------------------------------------------------------------------------------------------------------------
// 漢字読み — reading distractors that look like real JLPT ones (long vowel, voicing, small っ / ゃゅょ)
// ---------------------------------------------------------------------------------------------------------------

const VOICE = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const UNVOICE = Object.fromEntries(Object.entries(VOICE).map(([a, b]) => [b, a]));
const SMALL = { ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' };
const LONG_AFTER = /[おこそとのほもよろごぞどぼょ]う|[えけせてねへめれげぜでべ]い|[うくすつぬふむゆるぐずぶゅ]う/u;

/** Pure. Plausible wrong readings for a kana reading (never equal to it). */
export function readingDistractors(reading, others = [], rand = Math.random, tail = '') {
  // only the part read from the kanji changes; okurigana (食べ|る) stays as it is
  const full = String(reading || '');
  const t = tail && full.endsWith(tail) ? tail : '';
  const r = full.slice(0, full.length - t.length);
  if (!r) return [];
  const out = new Set();
  const m = r.match(LONG_AFTER);
  if (m) out.add(r.replace(m[0], m[0][0]));
  else {
    const i = [...r].findIndex((c, k) => k > 0 && /[おこそとのほもよろごぞどぼ]/u.test(c));
    if (i > 0) { const cs = [...r]; cs.splice(i + 1, 0, 'う'); out.add(cs.join('')); }
  }
  for (const k of [0, 1]) {
    const cs = [...r];
    if (!cs[k]) continue;
    if (VOICE[cs[k]]) { cs[k] = VOICE[cs[k]]; out.add(cs.join('')); break; }
    if (UNVOICE[cs[k]]) { cs[k] = UNVOICE[cs[k]]; out.add(cs.join('')); break; }
  }
  if (r.includes('っ')) out.add(r.replace('っ', ''));
  else {
    const cs = [...r]; const k = Math.min(cs.length - 1, Math.max(1, Math.floor(cs.length / 2)));
    if (/[かきくけこさしすせそたちつてとぱぴぷぺぽ]/u.test(cs[k] || '') && !/[んっーうい]/u.test(cs[k - 1] || '')) { cs.splice(k, 0, 'っ'); out.add(cs.join('')); }
  }
  for (const [s, b] of Object.entries(SMALL)) { if (r.includes(s)) { out.add(r.replace(s, b)); break; } }
  if (r.includes('ん')) out.add(r.replace('ん', ''));
  if (out.size < 3) for (const o of shuffle(arr(others), rand)) { if (o.length === full.length && (!t || o.endsWith(t))) out.add(o.slice(0, o.length - t.length)); if (out.size >= 4) break; }
  out.delete(r);
  return [...out].filter((x) => x && KANA.test(x)).map((x) => x + t).filter((x) => x !== full);
}

/** Pure. Mark the word in its example with 【】 (or null if the word isn't literally in it). */
export function markWord(sentence, word) {
  const s = String(sentence || ''), w = String(word || '');
  const i = s.indexOf(w);
  return i < 0 || !w ? null : `${s.slice(0, i)}【${w}】${s.slice(i + w.length)}`;
}
export function blankWord(sentence, word) {
  const s = String(sentence || ''), w = String(word || '');
  const i = s.indexOf(w);
  return i < 0 || !w ? null : `${s.slice(0, i)}（　　）${s.slice(i + w.length)}`;
}

const posClass = (pos = '') => (/な-adjective/.test(pos) ? 'na' : /い-adjective/.test(pos) ? 'i' : /verb \(う\)/.test(pos) ? 'v5' : /verb \(る\)/.test(pos) ? 'v1'
  : /^adverb/.test(pos) ? 'adv' : /する/.test(pos) ? 'vs' : /noun/.test(pos) ? 'n' : 'other');

/** Pure. 漢字読み items from vocab with kanji. */
export function buildKanjiItems(vocab, level, n, rand = Math.random) {
  const all = arr(vocab).filter((v) => {
    if (!v || !v.jlpt || !HAN.test(v.word) || !KANA.test(v.reading || '')) return false;
    const i = String(v.example?.ja || '').indexOf(v.word);
    return i >= 0 && !HAN.test(v.example.ja[i - 1] || ''); // a whole word, not the tail of a compound (取り繕う ≠ 繕う)
  });
  const { exact, near } = byLevel(all, level, (v) => v.jlpt);
  const readings = all.map((v) => v.reading);
  const out = [];
  for (const v of [...shuffle(exact, rand), ...shuffle(near, rand)]) {
    if (out.length >= n) break;
    const tail = (v.word.match(/[\p{Script=Hiragana}]+$/u) || [''])[0];
    const ds = readingDistractors(v.reading, readings, rand, tail).filter((d) => !all.some((o) => o.word === v.word && o.reading === d));
    if (ds.length < 3) continue;
    const opts = shuffleOptions([v.reading, ...pickN(ds, 3, rand)], 0, rand);
    out.push({
      id: `bank:kanji:${v.id}`, type: 'kanji', section: 'gengo', level: v.jlpt, source: 'bank', refId: v.id,
      sentence: markWord(v.example.ja, v.word), target: v.word, ...opts, meaning: v.meaning,
      why: `${v.word} is read ${v.reading} — “${v.meaning}”.`,
    });
  }
  return out;
}

/** Pure. 文脈規定 items: the word blanked in its own example, distractors of the same part of speech. */
export function buildBunmyakuItems(vocab, level, n, rand = Math.random) {
  const all = arr(vocab).filter((v) => v && v.jlpt && v.word.length >= 2 && blankWord(v.example?.ja, v.word));
  const { exact, near } = byLevel(all, level, (v) => v.jlpt);
  const out = [];
  for (const v of [...shuffle(exact, rand), ...shuffle(near, rand)]) {
    if (out.length >= n) break;
    const pc = posClass(v.pos);
    const ds = uniqBy(all.filter((o) => o.id !== v.id && posClass(o.pos) === pc && o.topic !== v.topic && o.word !== v.word && !v.example.ja.includes(o.word)
      && (!v.para || o.para !== v.para) && levelRank(o.jlpt) >= levelRank(level) - 1), (o) => o.word);
    if (ds.length < 3) continue;
    const opts = shuffleOptions([v.word, ...pickN(ds, 3, rand).map((o) => o.word)], 0, rand);
    out.push({ id: `bank:bunmyaku:${v.id}`, type: 'bunmyaku', section: 'gengo', level: v.jlpt, source: 'bank', refId: v.id,
      sentence: blankWord(v.example.ja, v.word), full: v.example.ja, target: v.word, ...opts, meaning: v.meaning, en: v.example.en,
      why: `${v.word} (${v.reading}) “${v.meaning}”: ${v.example.en}` });
  }
  return out;
}

/** Pure. 言い換え類義 items from vocab with a `para` (a close synonym). */
export function buildIikaeItems(vocab, level, n, rand = Math.random) {
  const all = arr(vocab).filter((v) => v && v.para && markWord(v.example?.ja, v.word));
  const { exact, near } = byLevel(all, level, (v) => v.jlpt);
  const out = [];
  for (const v of [...shuffle(exact, rand), ...shuffle(near, rand)]) {
    if (out.length >= n) break;
    const pc = posClass(v.pos);
    const ds = uniqBy(all.filter((o) => o.id !== v.id && o.para !== v.para && posClass(o.pos) === pc && o.topic !== v.topic), (o) => o.para);
    if (ds.length < 3) continue;
    const opts = shuffleOptions([v.para, ...pickN(ds, 3, rand).map((o) => o.para)], 0, rand);
    out.push({ id: `bank:iikae:${v.id}`, type: 'iikae', section: 'gengo', level: v.jlpt, source: 'bank', refId: v.id,
      sentence: markWord(v.example.ja, v.word), target: v.word, ...opts, meaning: v.meaning, why: `${v.word} “${v.meaning}” ≈ ${v.para}.` });
  }
  return out;
}

/**
 * Pure. 用法 items: the right sentence is the word's own example; wrong ones put the word into other words' examples
 * (same part of speech, different topic and meaning) — grammatical, but the word doesn't fit, as on the test.
 */
export function buildYouhouItems(vocab, level, n, rand = Math.random) {
  const all = arr(vocab).filter((v) => v && v.jlpt && v.word.length >= 2 && String(v.example?.ja || '').includes(v.word));
  const { exact, near } = byLevel(all, level, (v) => v.jlpt);
  const words = (m) => new Set(String(m || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3));
  const out = [];
  for (const v of [...shuffle(exact, rand), ...shuffle(near, rand)]) {
    if (out.length >= n) break;
    const pc = posClass(v.pos);
    const mine = words(v.meaning);
    const ds = uniqBy(all.filter((o) => o.id !== v.id && posClass(o.pos) === pc && o.topic !== v.topic && o.word !== v.word && !o.example.ja.includes(v.word)
      && ![...words(o.meaning)].some((w) => mine.has(w)) && (!o.para || o.para !== v.para)), (o) => o.example.ja);
    if (ds.length < 3) continue;
    const wrong = pickN(ds, 3, rand).map((o) => o.example.ja.replace(o.word, v.word));
    const opts = shuffleOptions([v.example.ja, ...wrong], 0, rand);
    out.push({ id: `bank:youhou:${v.id}`, type: 'youhou', section: 'gengo', level: v.jlpt, source: 'bank', refId: v.id,
      target: v.word, sentence: v.word, ...opts, meaning: v.meaning, en: v.example.en,
      why: `${v.word} = “${v.meaning}”. Right use: ${v.example.ja} (${v.example.en})` });
  }
  return out;
}

/** Pure. 文法形式の判断 items from the grammar points' own multiple-choice checks. */
export function buildKeishikiItems(grammar, level, n, rand = Math.random) {
  const pts = arr(grammar).filter((p) => p && p.level);
  const { exact, near } = byLevel(pts, level, (p) => p.level);
  const out = [];
  for (const p of [...shuffle(exact, rand), ...shuffle(near, rand)]) {
    if (out.length >= n) break;
    const cs = arr(p.checks).map((c, i) => ({ c, i })).filter(({ c }) => c.type === 'mcq' && String(c.prompt || '').includes('＿＿') && arr(c.options).length >= 3);
    if (!cs.length) continue;
    const { c, i } = cs[Math.floor(rand() * cs.length)];
    const opts = shuffleOptions(c.options.slice(), c.answer, rand);
    out.push({ id: `bank:keishiki:${p.id}:${i}`, type: 'keishiki', section: 'gengo', level: p.level, source: 'bank', refId: p.id,
      sentence: c.prompt.replace('＿＿', '（　　）'), ...opts, en: c.promptEn || '', point: p.title,
      why: `${c.why}${c.promptEn ? ` (“${c.promptEn}”)` : ''}` });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// ★ 並べ替え (文の組み立て)
// ---------------------------------------------------------------------------------------------------------------

const FUNC = /^(?:は|が|を|に|で|と|の|も|へ|や|か|ね|よ|な|から|まで|より|だけ|しか|ほど|など|って|でも|こそ|さえ|すら|ばかり|くらい|ぐらい|ずつ|ながら|たり|ので|のに|けど|けれど|し|ば|て|た|だ|です|ます|ました|ません|でした|ない|なかった|れる|られる|せる|させる|う|よう|まい|たい|そう|らしい|みたい|べき|べく|ん|こと|もの|ところ|わけ|はず|ため|、)$/u;

/** Pure. Rough 文節 chunks: each content word plus the particles / endings that follow it. `words` = segmenter output. */
export function bunsetsu(words) {
  const out = [];
  for (const w of arr(words)) {
    const t = String(w?.text ?? w ?? '');
    if (!t || /^[。！？!?]+$/.test(t) || /^\s+$/.test(t)) continue;
    const func = FUNC.test(t) || (/^\p{Script=Hiragana}{1,2}$/u.test(t) && out.length);
    const compound = out.length && /^[\p{Script=Han}\p{Script=Katakana}ー々]+$/u.test(out[out.length - 1]) && /^[\p{Script=Han}\p{Script=Katakana}ー々]+$/u.test(t);
    if ((func || compound) && out.length) out[out.length - 1] += t; // 今|晩 → 今晩, 図書|館 → 図書館
    else out.push(t);
  }
  return out.map((c) => c.replace(/、$/, '')).filter(Boolean);
}

/**
 * Pure. One ★ item from a sentence: a window of 4 consecutive chunks (containing the grammar match if a regex is given)
 * becomes ＿＿ ＿＿ ★ ＿＿ with the pieces shuffled. null when too short, pieces repeat or the rebuild doesn't match.
 */
export function makeNarabekae(sentence, words, { re = null, rand = Math.random, id = '', level = '', refId = '', why = '', en = '' } = {}) {
  const s = String(sentence || '').trim();
  const chunks = bunsetsu(words);
  if (chunks.length < 5) return null;
  const end = (s.match(/[。！？!?]+$/) || [''])[0];
  let at = -1;
  if (re) {
    try {
      const m = new RegExp(re, 'u').exec(s);
      if (m) {
        let pos = 0;
        for (let k = 0; k < chunks.length; k++) {
          const p0 = s.indexOf(chunks[k], pos);
          if (p0 < 0) break;
          if (m.index < p0 + chunks[k].length) { at = k; break; }
          pos = p0 + chunks[k].length;
        }
      }
    } catch { /* bad regex: random window */ }
  }
  const maxStart = chunks.length - 4;
  let start = at >= 0 ? Math.max(1, at - 2) : 1 + Math.floor(rand() * maxStart);
  start = Math.max(0, Math.min(maxStart, start));
  const pieces = chunks.slice(start, start + 4);
  if (new Set(pieces).size < 4 || pieces.some((p) => p.length > 14)) return null;
  const before = chunks.slice(0, start).join(''), after = chunks.slice(start + 4).join('') + end;
  if (norm(before + pieces.join('') + after) !== norm(s)) return null;
  const star = 1 + Math.floor(rand() * 2); // ★ in the 2nd or 3rd blank, as is usual on the test
  let order = shuffle([0, 1, 2, 3], rand);
  if (order.every((x, i) => x === i)) order = [1, 3, 0, 2];
  const options = order.map((k) => pieces[k]);
  return {
    id, type: 'narabekae', section: 'gengo', level, source: 'bank', refId, before, after, pieces: options,
    order: pieces.map((p) => options.indexOf(p)), star, options, answer: options.indexOf(pieces[star]), full: s, en,
    why: why || `Correct order: ${pieces.join(' / ')}`,
  };
}

/** Pure. ★ items from grammar examples (needs a word segmenter: (sentence) → [{text}]). */
export function buildNarabekaeItems(grammar, level, n, segment, rand = Math.random) {
  if (typeof segment !== 'function') return [];
  const pts = arr(grammar).filter((p) => p && p.level);
  const { exact, near } = byLevel(pts, level, (p) => p.level);
  const out = [];
  for (const p of [...shuffle(exact, rand), ...shuffle(near, rand)]) {
    if (out.length >= n) break;
    for (const [i, e] of shuffle(arr(p.examples).map((e, i) => [i, e]), rand)) {
      const it = makeNarabekae(e.ja, segment(e.ja), { re: arr(p.detect?.uses)[0], rand, id: `bank:narabekae:${p.id}:${i}`, level: p.level, refId: p.id, en: e.en,
        why: `${p.title}: ${e.ja} (${e.en})` });
      if (it) { out.push(it); break; }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// 聴解 on-device: 文の聞き取り — hear a natural example sentence, pick its meaning
// ---------------------------------------------------------------------------------------------------------------

export function buildKikitoriItems({ grammar = [], vocab = [] } = {}, level, n, rand = Math.random) {
  const sents = [
    ...arr(grammar).filter((p) => p?.level).flatMap((p) => arr(p.examples).map((e, i) => ({ ja: e.ja, en: e.en, level: p.level, id: `${p.id}:${i}` }))),
    ...arr(vocab).filter((v) => v?.jlpt && v.example?.ja).map((v) => ({ ja: v.example.ja, en: v.example.en, level: v.jlpt, id: v.id })),
  ].filter((x) => x.ja && x.en && jaCount(x.ja) >= 8 && jaCount(x.ja) <= 45);
  const { exact, near } = byLevel(sents, level, (x) => x.level);
  const pool = [...shuffle(exact, rand), ...shuffle(near, rand)];
  const out = [];
  for (const x of pool) {
    if (out.length >= n) break;
    const ds = uniqBy(pool.filter((o) => o.id !== x.id && o.en !== x.en), (o) => o.en);
    if (ds.length < 3) break;
    const opts = shuffleOptions([x.en, ...pickN(ds.slice(0, 60), 3, rand).map((o) => o.en)], 0, rand);
    out.push({ id: `bank:kikitori:${x.id}`, type: 'kikitori', section: 'choukai', level: x.level, source: 'bank', refId: x.id,
      script: [{ speaker: '', text: x.ja }], question: '', ...opts, optionsLang: 'en', why: `${x.ja} — ${x.en}` });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// 読解 seed passages — original, short, one per level, so 読解 works offline before any Gemini items are cached
// ---------------------------------------------------------------------------------------------------------------

export const DOKKAI_SEED = [
  { id: 'seed:n5-1', level: 'N5', passage: 'わたしは まいあさ 七時に おきます。あさごはんは パンと たまごです。きのうは ねぼうして、あさごはんを たべませんでした。がっこうで おなかが すいて、たいへんでした。',
    questions: [{ type: 'detail', prompt: 'きのうの あさ、この ひとは どうしましたか。', options: ['七時に おきて、パンを たべた', 'ねぼうして、あさごはんを たべなかった', 'がっこうで あさごはんを たべた', 'たまごだけ たべた'], answer: 1, why: 'きのうは ねぼうして、あさごはんを たべませんでした。' },
      { type: 'detail', prompt: 'この ひとは まいあさ なんじに おきますか。', options: ['八時', '六時', '七時', '九時'], answer: 2, why: 'わたしは まいあさ 七時に おきます。' }] },
  { id: 'seed:n4-1', level: 'N4', passage: '駅の前に新しいパン屋ができました。朝六時から開いているので、会社に行く前に寄る人が多いそうです。わたしも先週、初めて買いに行きました。人気のカレーパンは売り切れていましたが、ほかのパンもとてもおいしかったです。今度は早く行って、カレーパンを買いたいと思います。',
    questions: [
      { type: 'reason', prompt: 'どうして朝、このパン屋に寄る人が多いのですか。', options: ['朝六時から開いているから', 'カレーパンが安いから', '駅の中にあるから', '会社の人が作っているから'], answer: 0, why: '朝六時から開いているので、会社に行く前に寄る人が多い' },
      { type: 'detail', prompt: 'この人は、次に何をしたいと思っていますか。', options: ['ほかのパン屋に行く', '会社の前でパンを作る', '先週と同じパンをもう一度買う', '早く行ってカレーパンを買う'], answer: 3, why: '今度は早く行って、カレーパンを買いたい' }] },
  { id: 'seed:n3-1', level: 'N3', passage: '最近、休みの日にあえてスマートフォンを使わない「デジタルデトックス」をする人が増えているという。私も先月、一日だけ試してみた。最初の数時間は、つい手がスマートフォンに伸びて落ち着かなかった。しかし、午後になると、それまで気づかなかった周りの音や景色に目が向くようになった。夜には、久しぶりに一冊の本を最後まで読むことができた。毎週は難しいかもしれないが、月に一度はこういう日を作りたいと思う。',
    questions: [
      { type: 'reference', prompt: '「それまで」とは、いつまでのことか。', options: ['スマートフォンを使わなかった日の夜まで', 'スマートフォンを使わずに過ごした最初の数時間が終わるまで', '先月スマートフォンを買うまで', '本を最後まで読むまで'], answer: 1, why: '最初の数時間は落ち着かなかった → 午後になると、それまで気づかなかった…' },
      { type: 'main', prompt: 'この文章で筆者が最も言いたいことは何か。', options: ['スマートフォンは体に悪いので、使わないほうがいい', '本を読むためには、毎週デジタルデトックスをするべきだ', '一日スマートフォンを使わずに過ごしたら、新しい気づきがあってよかった', 'デジタルデトックスは落ち着かないので、もうしたくない'], answer: 2, why: '周りの音や景色に目が向き、本も読めた → 月に一度はこういう日を作りたい' }] },
  { id: 'seed:n2-1', level: 'N2', passage: '「失敗してもいいから、まずやってみなさい」。子どものころ、祖母によくそう言われた。当時は、失敗しないほうがいいに決まっていると思っていた。しかし、社会に出てから、その言葉の意味が少しずつわかってきた。計画を完璧にしてから動こうとすると、準備ばかりに時間がかかり、結局何も始められないことが多い。一方、小さく始めて失敗した場合は、何がうまくいかなかったのかがはっきりし、次の一歩につながる。もちろん、何も考えずに行動すればいいというわけではない。大切なのは、失敗を恐れて動けなくなることこそ、最も大きな失敗だと知っておくことだろう。',
    questions: [
      { type: 'reference', prompt: '「その言葉」とは何か。', options: ['失敗してもいいから、まずやってみなさい', '失敗しないほうがいいに決まっている', '計画を完璧にしてから動きなさい', '何も考えずに行動しなさい'], answer: 0, why: '「失敗してもいいから、まずやってみなさい」…祖母によくそう言われた…その言葉の意味' },
      { type: 'claim', prompt: '筆者の考えに最も近いものはどれか。', options: ['計画を立てるのは時間の無駄なので、すぐに行動するべきだ', '子どものころに失敗をたくさんするべきだ', '失敗しないように、準備に時間をかけるべきだ', '失敗を恐れて行動しないことが、一番の失敗だ'], answer: 3, why: '失敗を恐れて動けなくなることこそ、最も大きな失敗だ' }] },
  { id: 'seed:n1-1', level: 'N1', passage: '「便利さ」は、しばしば無条件の善として語られる。待ち時間は短いほどよく、手間は少ないほどよい、というわけだ。確かに、技術の進歩がもたらした恩恵は計り知れない。だが、手間を省くことで、その手間の中にあった何かまで失ってはいないだろうか。たとえば、手紙を書く時間は、相手を思い浮かべ、言葉を選ぶ時間でもあった。即座に届くメッセージは確かに効率的だが、その分、言葉を吟味する機会は確実に減っている。便利さを否定するつもりは毛頭ない。ただ、省いたものの中に何が含まれていたのかを、ときには立ち止まって考えてみる必要があるのではないか。',
    questions: [
      { type: 'reference', prompt: '「その手間の中にあった何か」の例として、本文で挙げられているものはどれか。', options: ['メッセージをすぐに届ける効率', '技術の進歩がもたらした恩恵', '待ち時間を短くする工夫', '相手を思い浮かべ、言葉を選ぶ時間'], answer: 3, why: '手紙を書く時間は、相手を思い浮かべ、言葉を選ぶ時間でもあった' },
      { type: 'claim', prompt: '筆者の主張として最も適切なものはどれか。', options: ['便利さは善ではないので、技術の進歩を見直すべきだ', '手紙はメッセージより優れているので、手紙を書くべきだ', '便利さを認めつつ、省いたものの価値を考え直す必要がある', '効率よりも手間を優先する社会を作るべきだ'], answer: 2, why: '便利さを否定するつもりは毛頭ない。ただ…考えてみる必要があるのではないか' }] },
];

/** Pure. 読解 items (one per question) from passages [{ id, level, passage, questions }]. */
export function dokkaiItems(passages, level, source = 'seed') {
  return arr(passages).filter((x) => x && x.passage && (!level || x.level === level)).flatMap((x) => arr(x.questions).map((q, i) => ({
    id: `${x.id}:${i}`, type: 'dokkai', qtype: q.type || 'detail', section: 'dokkai', level: x.level, source, passageId: x.id,
    passage: x.passage, prompt: q.prompt, options: q.options.slice(), answer: q.answer, why: q.why || '',
  })));
}

// ---------------------------------------------------------------------------------------------------------------
// Gemini-generated items: schema + strict validation (the view calls ai.js generateJson with these)
// ---------------------------------------------------------------------------------------------------------------

const S = (description) => ({ type: 'string', description });
const OPTS = (min, max) => ({ type: 'array', minItems: min, maxItems: max, items: S('One answer option (Japanese).') });

export const GEN_SCHEMA = {
  gengo: { type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: {
    type: { type: 'string', enum: ['youhou', 'iikae', 'keishiki', 'narabekae', 'bunmyaku'] },
    word: S('youhou: the target word (as written).'),
    sentence: S('iikae: the sentence with the target in 【】. keishiki / bunmyaku: the sentence with （　　） for the blank.'),
    options: OPTS(4, 4), answer: { type: 'integer' },
    before: S('narabekae: text before the four blanks.'), after: S('narabekae: text after the four blanks (with 。).'),
    pieces: { type: 'array', minItems: 4, maxItems: 4, items: S('narabekae: the four pieces IN THE CORRECT ORDER.') },
    star: { type: 'integer', description: 'narabekae: which blank (0–3) has the ★.' },
    why: S('One or two English sentences explaining the answer.'),
  }, required: ['type', 'why'] } } }, required: ['items'] },
  dokkai: { type: 'object', properties: { passages: { type: 'array', items: { type: 'object', properties: {
    title: S('Short Japanese title.'), passage: S('The ORIGINAL Japanese passage.'),
    questions: { type: 'array', minItems: 2, maxItems: 4, items: { type: 'object', properties: {
      type: { type: 'string', enum: ['main', 'claim', 'reference', 'detail', 'reason', 'vocab'] }, prompt: S('Question in Japanese.'), options: OPTS(4, 4),
      answer: { type: 'integer' }, why: S('English; quote the Japanese that gives the answer.'),
    }, required: ['type', 'prompt', 'options', 'answer', 'why'] } },
  }, required: ['passage', 'questions'] } } }, required: ['passages'] },
  choukai: { type: 'object', properties: { items: { type: 'array', items: { type: 'object', properties: {
    type: { type: 'string', enum: ['kadai', 'point', 'sokuji'] },
    setup: S('kadai / point: the narrator’s opening line, e.g. 「男の人と女の人が話しています。男の人はこのあと何をしますか。」'),
    lines: { type: 'array', items: { type: 'object', properties: { speaker: { type: 'string', enum: ['男', '女', ''] }, text: S('What they say (Japanese).') }, required: ['text'] } },
    question: S('kadai / point: the question as read at the end (Japanese). sokuji: empty.'),
    options: OPTS(3, 4), answer: { type: 'integer' }, why: S('English explanation.'),
  }, required: ['type', 'lines', 'options', 'answer', 'why'] } } }, required: ['items'] },
};

/** Pure. { system, user } for one generation call (count items of a section at a level). */
export function buildGenPrompt({ level = 'N3', section = 'gengo', count = 8, avoid = [] } = {}) {
  const L = normLevel(level);
  const common = `You write ORIGINAL practice items in the style of the JLPT ${L} exam for an adult learner. Return ONE JSON object matching the schema. Never copy real JLPT questions, textbook items or real articles — write new ones. All Japanese must be natural, correct and at ${L} level (vocabulary, grammar and kanji). Every item must have exactly ONE correct answer; distractors must be plausible but clearly wrong to a native speaker.`;
  const avoidLine = arr(avoid).length ? `\nDo not reuse these targets: ${arr(avoid).slice(0, 40).join('、')}.` : '';
  if (section === 'dokkai') {
    const len = { N5: '150–250', N4: '200–350', N3: '350–550', N2: '450–700', N1: '600–900' }[L];
    return { system: `${common}
Write ${Math.max(1, Math.min(3, Math.round(count / 3)))} passages (${len} Japanese characters each): mix an essay / column, an explanatory text and, at N3 and above, an editorial-style opinion piece. Invent everything (no real people, companies or statistics). Each passage gets 2–4 questions in Japanese, JLPT style: one main-idea or 筆者の主張 question, one reference-word question (「それ」「このような〜」 — what does it point to? quote it in the prompt), and detail / reason questions. 4 Japanese options each. why: English, quoting the Japanese that gives the answer.`, user: `Level ${L}. Section 読解.${avoidLine}` };
  }
  if (section === 'choukai') {
    return { system: `${common}
Write ${count} listening items to be read aloud by text-to-speech: about half kadai (課題理解: what will the person do next / first), a third point (ポイント理解: why / what is the key point), the rest sokuji (即時応答: one short line, then 3 possible replies). Conversations are 4–8 short turns between 男 and 女 in natural spoken Japanese for the situation (casual between friends, polite at work or in shops). kadai / point: setup = the narrator's opening line that says who is talking and asks the question; question = the question again (read at the end); options = 4 short Japanese answers (shown on screen). sokuji: lines = ONE line, question = "", options = 3 natural replies (read aloud) — exactly one fits. why: English.`, user: `Level ${L}. Section 聴解.${avoidLine}` };
  }
  return { system: `${common}
Write ${count} items for 言語知識, mixing these types:
- youhou (用法): word = an ${L} word; options = 4 Japanese sentences that all contain the word, only one uses it correctly (the others are grammatical but the word doesn't fit the meaning or collocation).
- iikae (言い換え類義): sentence with the target word or phrase in 【】; options = 4 words / phrases, one closest in meaning.
- keishiki (文法形式の判断): sentence with （　　）; options = 4 grammar forms, one correct (test an ${L} grammar point).
- bunmyaku (文脈規定): sentence with （　　）; options = 4 words of the same part of speech, one fits.
- narabekae (文の組み立て): a natural sentence = before + the four pieces in order + after; pieces are 文節-sized chunks with ONLY ONE grammatical order; star = the blank (1 or 2 is typical) whose piece is asked.
why: English, short.`, user: `Level ${L}. Section 言語知識.${avoidLine}` };
}

const okOpts = (o, min = 3, max = 4) => Array.isArray(o) && o.length >= min && o.length <= max && o.every((x) => str(x) && hasJa(x)) && new Set(o.map(norm)).size === o.length;
const okAns = (a, o) => Number.isInteger(a) && a >= 0 && a < o.length;
export const idOf = (prefix, s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return `ai:${prefix}:${h.toString(36)}`; };

/** Pure. Validate + normalise Gemini items for a section. Invalid items are dropped; throws (code bad_response) if none. */
export function validateGenerated(raw, { section = 'gengo', level = 'N3', rand = Math.random } = {}) {
  const L = normLevel(level);
  const out = [];
  if (section === 'dokkai') {
    for (const p of arr(raw?.passages)) {
      const passage = str(p?.passage, 3000);
      if (jaCount(passage) < (levelRank(L) <= 2 ? 80 : 200)) continue;
      const pid = idOf(`dokkai:${L}`, passage.slice(0, 80));
      const qs = arr(p.questions).map((q) => ({ type: DOKKAI_QTYPES[q?.type] ? q.type : 'detail', prompt: str(q?.prompt, 300), options: arr(q?.options).map((x) => str(x, 200)), answer: q?.answer, why: str(q?.why, 500) }))
        .filter((q) => q.prompt && hasJa(q.prompt) && okOpts(q.options, 4, 4) && okAns(q.answer, q.options))
        .map((q) => ({ ...q, ...shuffleOptions(q.options, q.answer, rand) }));
      if (qs.length < 2) continue;
      out.push(...dokkaiItems([{ id: pid, level: L, passage, questions: qs }], L, 'ai').map((it) => ({ ...it, title: str(p.title, 60) })));
    }
  } else if (section === 'choukai') {
    for (const it of arr(raw?.items)) {
      const type = ['kadai', 'point', 'sokuji'].includes(it?.type) ? it.type : null;
      const lines = arr(it?.lines).map((l) => ({ speaker: ['男', '女'].includes(l?.speaker) ? l.speaker : '', text: str(l?.text, 300) })).filter((l) => hasJa(l.text));
      const options = arr(it?.options).map((x) => str(x, 200));
      if (!type || !lines.length || !okOpts(options, 3, 4) || !okAns(it.answer, options)) continue;
      if (type === 'sokuji' && (lines.length !== 1 || options.length !== 3)) continue;
      if (type !== 'sokuji' && (lines.length < 2 || !hasJa(it.question))) continue;
      const script = type === 'sokuji' ? lines : [...(hasJa(it.setup) ? [{ speaker: '', text: str(it.setup, 300) }] : []), ...lines, { speaker: '', text: str(it.question, 300) }];
      const sh = shuffleOptions(options, it.answer, rand);
      out.push({ id: idOf(`${type}:${L}`, lines.map((l) => l.text).join('')), type, section: 'choukai', level: L, source: 'ai', script,
        question: type === 'sokuji' ? '' : str(it.question, 300), ...sh, readOptions: type === 'sokuji', why: str(it.why, 500) });
    }
  } else {
    for (const it of arr(raw?.items)) {
      const type = ['youhou', 'iikae', 'keishiki', 'narabekae', 'bunmyaku'].includes(it?.type) ? it.type : null;
      const why = str(it?.why, 500);
      if (!type) continue;
      if (type === 'narabekae') {
        const pieces = arr(it.pieces).map((x) => str(x, 40));
        const before = str(it.before, 200), after = str(it.after, 200), star = it.star;
        if (pieces.length !== 4 || !pieces.every(hasJa) || new Set(pieces).size !== 4 || !Number.isInteger(star) || star < 0 || star > 3 || !hasJa(before + after)) continue;
        let order = shuffle([0, 1, 2, 3], rand);
        if (order.every((x, i) => x === i)) order = [2, 0, 3, 1];
        const options = order.map((k) => pieces[k]);
        const full = `${before}${pieces.join('')}${after}`;
        out.push({ id: idOf(`narabekae:${L}`, full), type, section: 'gengo', level: L, source: 'ai', before, after, pieces: options,
          order: pieces.map((p) => options.indexOf(p)), star, options, answer: options.indexOf(pieces[star]), full, why: why || `Correct order: ${pieces.join(' / ')}` });
        continue;
      }
      const options = arr(it.options).map((x) => str(x, 200));
      if (!okOpts(options, 4, 4) || !okAns(it.answer, options)) continue;
      const word = str(it.word, 30), sentence = str(it.sentence, 300);
      const stem = /[\p{Script=Hiragana}]$/u.test(word) && word.length >= 2 ? word.slice(0, -1) : word; // 携わる → 携わ (conjugated uses)
      if (type === 'youhou' && (!hasJa(word) || !options.every((o) => o.includes(stem)))) continue;
      if (type === 'iikae' && !/【[^】]+】/.test(sentence)) continue;
      if ((type === 'keishiki' || type === 'bunmyaku') && !/（[\s　]*）|\([\s　]*\)/.test(sentence)) continue;
      const sh = shuffleOptions(options, it.answer, rand);
      out.push({ id: idOf(`${type}:${L}`, `${word}${sentence}${options.join('')}`), type, section: 'gengo', level: L, source: 'ai',
        target: word, sentence: type === 'youhou' ? word : sentence.replace(/（[\s　]*）|\([\s　]*\)/, '（　　）'), ...sh, why });
    }
  }
  if (!out.length) { const e = new Error('No usable exam items'); e.code = 'bad_response'; throw e; }
  return out;
}

/** Pure. Merge new generated items into a cache { 'N3:gengo': [items] } (dedupe by id, cap per key). */
export function mergeCache(cache, level, section, items, cap = 90) {
  const key = `${normLevel(level)}:${section}`;
  const next = { ...(cache && typeof cache === 'object' ? cache : {}) };
  const have = arr(next[key]);
  const ids = new Set(have.map((x) => x.id));
  next[key] = [...have, ...arr(items).filter((x) => x && !ids.has(x.id))].slice(-cap);
  return next;
}

// ---------------------------------------------------------------------------------------------------------------
// Building a session
// ---------------------------------------------------------------------------------------------------------------

/** Pure. How many on-device / cached items exist per section at a level (for the setup screen). */
export function availability({ vocab = [], grammar = [], cache = {}, level = 'N3', segment = null } = {}) {
  const L = normLevel(level);
  const r = rng(7);
  const bank = {
    gengo: buildKanjiItems(vocab, L, 30, r).length + buildKeishikiItems(grammar, L, 30, r).length + buildIikaeItems(vocab, L, 15, r).length
      + buildBunmyakuItems(vocab, L, 15, r).length + (segment ? buildNarabekaeItems(grammar, L, 10, segment, r).length : 0),
    dokkai: dokkaiItems(DOKKAI_SEED, L).length,
    choukai: buildKikitoriItems({ grammar, vocab }, L, 20, r).length,
  };
  const cached = Object.fromEntries(SECTION_IDS.map((s) => [s, arr(cache?.[`${L}:${s}`]).length]));
  return { bank, cached };
}

/** Per-section mix of on-device 言語知識 item types (fractions of the bank part). */
const MIX = { kanji: 0.2, bunmyaku: 0.15, iikae: 0.15, youhou: 0.1, keishiki: 0.25, narabekae: 0.15 };
const GENGO_ORDER = ['kanji', 'bunmyaku', 'iikae', 'youhou', 'keishiki', 'narabekae'];
const CHOUKAI_ORDER = ['kadai', 'point', 'sokuji', 'kikitori'];

/**
 * Pure. Build an exam session. Cached Gemini items not seen yet come first (up to ~40% in 言語知識), then on-device items.
 * -> { id, level, section, timer, items, limitSec, createdAt }
 */
export function buildSession({ level = 'N3', section = 'gengo', length = 'standard', timer = 'timed', vocab = [], grammar = [], cache = {}, seen = [], seed = Date.now(), segment = null, now = Date.now() } = {}) {
  const L = normLevel(level);
  const sec = SECTIONS[section] ? section : 'gengo';
  const want = (LENGTHS[length] || LENGTHS.standard).n;
  const r = rng(seed);
  const seenSet = new Set(seen instanceof Set ? [...seen] : arr(seen));
  const cached = shuffle(arr(cache?.[`${L}:${sec}`]), r);
  const fresh = cached.filter((x) => !seenSet.has(x.id));
  let items = [];
  if (sec === 'gengo') {
    const ai = fresh.slice(0, Math.round(want * 0.4));
    const left = want - ai.length;
    const take = (t, k) => (t === 'kanji' ? buildKanjiItems(vocab, L, k, r) : t === 'bunmyaku' ? buildBunmyakuItems(vocab, L, k, r)
      : t === 'iikae' ? buildIikaeItems(vocab, L, k, r) : t === 'youhou' ? buildYouhouItems(vocab, L, k, r)
      : t === 'keishiki' ? buildKeishikiItems(grammar, L, k, r) : buildNarabekaeItems(grammar, L, k, segment, r));
    let bank = [];
    for (const [t, f] of Object.entries(MIX)) {
      const k = Math.max(1, Math.round(left * f));
      const got = take(t, k * 3);
      bank.push(...[...got.filter((x) => !seenSet.has(x.id)), ...got.filter((x) => seenSet.has(x.id))].slice(0, k));
    }
    if (bank.length < left) for (const t of ['keishiki', 'kanji', 'bunmyaku', 'iikae']) bank.push(...take(t, left));
    bank = uniqBy(bank, (x) => x.id).slice(0, left);
    items = [...ai, ...bank].sort((a, b) => GENGO_ORDER.indexOf(a.type) - GENGO_ORDER.indexOf(b.type));
  } else if (sec === 'dokkai') {
    const pool = [...cached, ...dokkaiItems(DOKKAI_SEED, L)];
    const byP = new Map();
    for (const it of pool) { if (!byP.has(it.passageId)) byP.set(it.passageId, []); byP.get(it.passageId).push(it); }
    const groups = [...byP.values()].sort((a, b) => (a.every((x) => seenSet.has(x.id)) ? 1 : 0) - (b.every((x) => seenSet.has(x.id)) ? 1 : 0));
    for (const g of groups) { if (items.length >= Math.ceil(want / 2)) break; items.push(...g); }
  } else {
    const ai = fresh.slice(0, want);
    items = [...ai, ...buildKikitoriItems({ grammar, vocab }, L, Math.max(0, want - ai.length), r)]
      .sort((a, b) => CHOUKAI_ORDER.indexOf(a.type) - CHOUKAI_ORDER.indexOf(b.type));
  }
  items = uniqBy(items, (x) => x.id);
  const tm = TIMER_MODES[timer] ? timer : 'timed';
  return { id: `ex-${now}`, level: L, section: sec, timer: tm, items, limitSec: limitFor(items, L, tm), createdAt: now };
}

/** Pure. Seconds an item gets at JLPT-like pace (before the timer factor). siblings = questions sharing its passage. */
export function itemSeconds(it, level = 'N3', siblings = 1) {
  const t = ITEM_TYPES[it?.type];
  if (!t) return 40;
  if (t.sec) return t.sec + (levelRank(level) >= 4 ? 5 : 0);
  if (it.type === 'dokkai') return 45 + Math.round(jaCount(it.passage) / Math.max(1, siblings) / (levelRank(level) >= 4 ? 6 : 4.5));
  const chars = jaCount(arr(it.script).map((l) => l.text).join('')) + (it.readOptions ? jaCount(arr(it.options).join('')) : 0);
  return Math.round(chars / 6) + 20; // listening: ≈ audio length + answer time
}
export function limitFor(items, level, timer = 'timed') {
  const f = (TIMER_MODES[timer] || TIMER_MODES.timed).factor;
  if (!f) return 0;
  const per = new Map();
  for (const it of arr(items)) if (it.passageId) per.set(it.passageId, (per.get(it.passageId) || 0) + 1);
  const total = arr(items).reduce((n, it) => n + itemSeconds(it, level, per.get(it.passageId) || 1), 0);
  return Math.max(60, Math.round((total * f) / 10) * 10);
}

// ---------------------------------------------------------------------------------------------------------------
// Grading + results
// ---------------------------------------------------------------------------------------------------------------

/** Pure. The learner's answer for a ★ item = the option they put in the ★ slot (slots = option index per blank). */
export function narabekaeChoice(item, slots) {
  const s = arr(slots);
  if (s.length !== 4 || s.some((x) => !Number.isInteger(x)) || new Set(s).size !== 4) return null;
  return s[item.star];
}
export const isCorrect = (item, choice) => Number.isInteger(choice) && choice === item.answer;

/** Pure. -> { right, total, pct, byType:[{type, ja, en, right, total}], byQtype, wrong:[item + choice], unanswered } */
export function grade(items, answers) {
  const its = arr(items), ans = arr(answers);
  const byType = new Map(), byQ = new Map();
  let right = 0, unanswered = 0;
  const wrong = [];
  its.forEach((it, i) => {
    const ok = isCorrect(it, ans[i]);
    if (ans[i] == null) unanswered++;
    if (ok) right++; else wrong.push({ ...it, choice: ans[i] ?? null });
    const t = byType.get(it.type) || { type: it.type, ja: ITEM_TYPES[it.type]?.ja || it.type, en: ITEM_TYPES[it.type]?.en || it.type, right: 0, total: 0 };
    t.total++; if (ok) t.right++; byType.set(it.type, t);
    if (it.type === 'dokkai') { const q = byQ.get(it.qtype) || { qtype: it.qtype, ja: DOKKAI_QTYPES[it.qtype] || it.qtype, right: 0, total: 0 }; q.total++; if (ok) q.right++; byQ.set(it.qtype, q); }
  });
  return { right, total: its.length, pct: its.length ? Math.round((right / its.length) * 100) : 0, byType: [...byType.values()], byQtype: [...byQ.values()], wrong, unanswered };
}

/** Pure. A short history record for settings.examHistory. */
export function historyRecord(session, result, { elapsedSec = 0, overTime = false, now = Date.now() } = {}) {
  return { id: session.id, at: now, level: session.level, section: session.section, timer: session.timer, right: result.right, total: result.total, pct: result.pct,
    byType: result.byType.map(({ type, right, total }) => ({ type, right, total })), elapsedSec: Math.round(elapsedSec), overTime: !!overTime };
}

/** Pure. Review card (active recall; safe for ai.js fixRecallCard) for a wrong item, or null. */
export function examCardSpec(it) {
  if (!it || !Array.isArray(it.options)) return null;
  const correct = it.type === 'narabekae' ? it.full : it.options[it.answer];
  if (!correct) return null;
  const tag = `JLPT ${it.level} ${ITEM_TYPES[it.type]?.ja || ''}`.trim();
  const why = String(it.why || '').trim();
  const note = `From exam practice${it.point ? ` · ${it.point}` : ''}`;
  switch (it.type) {
    case 'kanji':
      return { front: `${tag} — how do you read the marked word? 「${it.sentence}」`, back: `${correct} — ${it.target}${it.meaning ? `: ${it.meaning}` : ''}`, answer: correct, note, kind: 'vocab' };
    case 'bunmyaku':
      return { front: `${tag} — fill the gap: 「${String(it.sentence).replace('（　　）', '＿＿')}」${it.meaning ? ` (${it.meaning})` : ''}`, back: `${correct} — ${it.full || ''}`.trim(), answer: correct, note, kind: 'vocab' };
    case 'iikae':
      return { front: `${tag} — a word close in meaning to the marked one: 「${it.sentence}」`, back: `${correct}${why ? ` — ${why}` : ''}`, answer: correct, note, kind: 'vocab' };
    case 'youhou':
      return { front: `${tag} — make a natural sentence with ${it.target}${it.meaning ? ` (“${it.meaning}”)` : ''}`, back: `${correct}${it.en ? ` — ${it.en}` : ''}`, answer: correct, note, kind: 'vocab' };
    case 'keishiki':
      return { front: `${tag} — fill the gap: 「${String(it.sentence).replace('（　　）', '＿＿')}」${it.en ? ` (“${it.en}”)` : ''}`, back: `${correct} — ${why}`, answer: correct, note, kind: 'correction' };
    case 'narabekae':
      return { front: `${tag} — put in order: ${it.before}＿＿＿＿${it.after} · pieces: ${it.pieces.join(' / ')}`, back: `${correct}${it.en ? ` — ${it.en}` : ''}`, answer: correct, note, kind: 'correction' };
    case 'dokkai':
      return { front: `${tag} (${DOKKAI_QTYPES[it.qtype] || '読解'}) — ${it.prompt}`, back: `${correct}${why ? ` — ${why}` : ''}`, answer: correct, note: 'From exam practice (reading)', kind: 'vocab' };
    default: {
      const line = arr(it.script).map((l) => `${l.speaker ? `${l.speaker}：` : ''}${l.text}`).join(' ');
      if (it.type === 'kikitori') return { front: `${tag} — what does this mean? 「${line}」`, back: correct, answer: correct, note: 'From exam practice (listening)', kind: 'vocab' };
      return { front: `${tag} — 「${line.slice(0, 220)}」${it.question ? ` Q: ${it.question}` : ' — best reply?'}`, back: `${correct}${why ? ` — ${why}` : ''}`, answer: correct, note: 'From exam practice (listening)', kind: 'vocab' };
    }
  }
}

/** Pure. Lines to speak for a listening item (options too, for 即時応答). */
export function speechFor(it) {
  const lines = arr(it?.script).map((l) => l.text);
  if (it?.readOptions) lines.push(...arr(it.options).map((o, i) => `${i + 1}、${o}`));
  return lines;
}

/** Pure. "m:ss". */
export function clock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
