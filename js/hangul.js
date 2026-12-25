// hangul.js — Korean script helpers + the Hangul trainer's lesson sets (PURE, node-testable; no DOM).
//   compose(cho, jung, jong?) / decompose(syllable)     Unicode syllable blocks ↔ jamo
//   pronounce(text, { tense })                           Hangul as it is said (연음, ㅎ rules, 받침 7 sounds, 비음화,
//                                                        ㄹ rules, 구개음화, and — with tense:true — 경음화)
//   romanize(text)                                       Revised Romanization of the pronunciation (no 경음화, like RR)
//   HANGUL_SETS                                          the small teaching sets used by js/views/hangul.js
//   hasHangul / hangulRatio / isMostlyHangul
// Sound rules are applied inside a word (between spaces) only — the way RR and dictionaries list words.

export const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
export const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const BASE = 0xac00, LAST = 0xd7a3;

export const isSyllable = (ch) => { const c = String(ch).codePointAt(0); return c >= BASE && c <= LAST; };
const HANGUL_RE = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/u;
export function hasHangul(text) { return HANGUL_RE.test(String(text ?? '')); }
/** Share of letters that are Hangul (0–1); ignores spaces, digits and punctuation. */
export function hangulRatio(text) {
  let ko = 0, other = 0;
  for (const ch of String(text ?? '')) {
    if (HANGUL_RE.test(ch)) ko++;
    else if (/[A-Za-z\u00c0-\u024f\u3040-\u30ff\u4e00-\u9fff]/u.test(ch)) other++;
  }
  return ko + other ? ko / (ko + other) : 0;
}
export const isMostlyHangul = (text) => hasHangul(text) && hangulRatio(text) >= 0.6;

/** One syllable block from jamo (final optional). Returns '' if the jamo aren't valid in those positions. */
export function compose(cho, jung, jong = '') {
  const a = CHO.indexOf(cho), b = JUNG.indexOf(jung), c = JONG.indexOf(jong || '');
  if (a < 0 || b < 0 || c < 0) return '';
  return String.fromCodePoint(BASE + (a * 21 + b) * 28 + c);
}
/** Syllable block → { cho, jung, jong } (jong '' when there is none), or null for anything else. */
export function decompose(ch) {
  if (!isSyllable(ch)) return null;
  const i = String(ch).codePointAt(0) - BASE;
  return { cho: CHO[Math.floor(i / 588)], jung: JUNG[Math.floor((i % 588) / 28)], jong: JONG[i % 28] };
}

// ---------------------------------------------------------------------------------------------------------------
// Pronunciation
// ---------------------------------------------------------------------------------------------------------------
/** The 7 final sounds: every 받침 spelling is said as one of ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ. */
export const FINAL_SOUND = {
  'ㄱ': 'ㄱ', 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㄳ': 'ㄱ', 'ㄺ': 'ㄱ',
  'ㄴ': 'ㄴ', 'ㄵ': 'ㄴ', 'ㄶ': 'ㄴ',
  'ㄷ': 'ㄷ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ',
  'ㄹ': 'ㄹ', 'ㄼ': 'ㄹ', 'ㄽ': 'ㄹ', 'ㄾ': 'ㄹ', 'ㅀ': 'ㄹ',
  'ㅁ': 'ㅁ', 'ㄻ': 'ㅁ',
  'ㅂ': 'ㅂ', 'ㅍ': 'ㅂ', 'ㅄ': 'ㅂ', 'ㄿ': 'ㅂ',
  'ㅇ': 'ㅇ', '': '',
};
// double finals: [stays, moves to the next syllable before a vowel]
const SPLIT = { 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'] };
const ASPIRATE = { 'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅂ': 'ㅍ', 'ㅈ': 'ㅊ' };
const TENSE = { 'ㄱ': 'ㄲ', 'ㄷ': 'ㄸ', 'ㅂ': 'ㅃ', 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ' };
const NASAL = { 'ㄱ': 'ㅇ', 'ㄷ': 'ㄴ', 'ㅂ': 'ㅁ' };
// final + ㅎ → aspirated next consonant (the final's own sound disappears into it)
const H_AFTER = { 'ㄱ': ['', 'ㅋ'], 'ㄲ': ['', 'ㅋ'], 'ㅋ': ['', 'ㅋ'], 'ㄷ': ['', 'ㅌ'], 'ㅅ': ['', 'ㅌ'], 'ㅆ': ['', 'ㅌ'], 'ㅌ': ['', 'ㅌ'],
  'ㅈ': ['', 'ㅊ'], 'ㅊ': ['', 'ㅊ'], 'ㅂ': ['', 'ㅍ'], 'ㅍ': ['', 'ㅍ'], 'ㄺ': ['ㄹ', 'ㅋ'], 'ㄼ': ['ㄹ', 'ㅍ'], 'ㄵ': ['ㄴ', 'ㅊ'] };

function pronounceWord(word, tense, display) {
  const chars = [...word];
  const syl = chars.map((ch) => decompose(ch) || { raw: ch });
  for (let i = 0; i < syl.length; i++) {
    const s = syl[i];
    if (s.raw !== undefined) continue;
    const n = syl[i + 1];
    if (!n || n.raw !== undefined) { s.jong = FINAL_SOUND[s.jong] ?? s.jong; continue; }
    let J = s.jong;
    if (!J) continue;
    const C = n.cho;
    // 1) next syllable starts with a vowel (silent ㅇ): 연음 — the final moves over
    if (C === 'ㅇ') {
      if (J === 'ㅇ') continue;
      if (J === 'ㅎ') { s.jong = ''; continue; }                          // 좋아 → 조아
      if (SPLIT[J]) {
        let [stay, move] = SPLIT[J];
        if (move === 'ㅎ') { s.jong = ''; n.cho = stay; continue; }        // 많이 → 마니, 싫어 → 시러
        if (move === 'ㅅ' && tense) move = 'ㅆ';                          // 없어 → 업써
        s.jong = FINAL_SOUND[stay]; n.cho = move; continue;
      }
      if ((J === 'ㄷ' || J === 'ㅌ') && n.jung === 'ㅣ') { s.jong = ''; n.cho = J === 'ㄷ' ? 'ㅈ' : 'ㅊ'; continue; } // 같이 → 가치
      s.jong = ''; n.cho = J; continue;                                    // 한국어 → 한구거, 있어 → 이써
    }
    // 2) ㅎ rules
    if (C === 'ㅎ' && H_AFTER[J]) {
      const [stay, asp] = H_AFTER[J];
      if (asp === 'ㅌ' && n.jung === 'ㅣ' && (J === 'ㄷ')) { s.jong = stay; n.cho = 'ㅊ'; continue; } // 닫히다 → 다치다
      s.jong = stay; n.cho = asp; continue;                                // 축하 → 추카, 입학 → 이팍
    }
    if (J === 'ㅎ' || J === 'ㄶ' || J === 'ㅀ') {
      const rest = J === 'ㅎ' ? '' : J === 'ㄶ' ? 'ㄴ' : 'ㄹ';
      if (ASPIRATE[C]) { s.jong = rest; n.cho = ASPIRATE[C]; continue; }    // 좋다 → 조타, 많고 → 만코
      if (C === 'ㅅ') { s.jong = rest; n.cho = 'ㅆ'; continue; }            // 좋습니다 → 조씀니다
      if (C === 'ㄴ') { s.jong = rest === 'ㄹ' ? 'ㄹ' : 'ㄴ'; if (rest === 'ㄹ') n.cho = 'ㄹ'; continue; } // 좋네 → 존네, 싫네 → 실레
    }
    // 3) 받침 neutralisation to the 7 sounds
    const J0 = J;
    J = FINAL_SOUND[J] ?? J;
    if (J0 === 'ㄼ' && chars[i] === '밟') J = 'ㅂ';                                   // 밟다 → 밥따
    if (J0 === 'ㄺ' && C === 'ㄱ' && !['닭', '흙', '칡', '삵'].includes(chars[i])) J = 'ㄹ'; // 읽고 → 일꼬 (verb stems)
    s.jong = J;
    // verb stems ending in ㄵ ㄻ ㄼ ㄾ (and ㄺ before ㄱ) tense the next ㄱ ㄷ ㅅ ㅈ: 앉다 → 안따, 넓다 → 널따, 읽고 → 일꼬
    if (tense && TENSE[C] && C !== 'ㅂ' && (['ㄵ', 'ㄻ', 'ㄼ', 'ㄾ'].includes(J0) || (J0 === 'ㄺ' && J === 'ㄹ')) && chars[i] !== '덟' && chars[i] !== '삶') { n.cho = TENSE[C]; continue; }
    // 4) ㄹ rules + 비음화
    if (C === 'ㄹ') {
      if (J === 'ㄴ' || J === 'ㄹ') { s.jong = 'ㄹ'; n.cho = 'ㄹ'; continue; }   // 신라 → 실라
      n.cho = 'ㄴ';                                                       // 심리 → 심니, 국립 → 궁닙
    }
    if (J === 'ㄹ' && n.cho === 'ㄴ') { n.cho = 'ㄹ'; continue; }            // 설날 → 설랄
    if (NASAL[J] && (n.cho === 'ㄴ' || n.cho === 'ㅁ')) { s.jong = NASAL[J]; continue; } // 합니다 → 함니다, 있는 → 인는
    // 5) 경음화 (optional)
    if (tense && NASAL[J] && TENSE[n.cho]) n.cho = TENSE[n.cho];           // 학교 → 학꾜, 먹고 → 먹꼬
  }
  // ㅢ after a consonant is said ㅣ (희 → 히, 편의점 → 펴니점); spelling-based RR keeps “ui”
  if (display) for (const s of syl) if (s.raw === undefined && s.jung === 'ㅢ' && s.cho !== 'ㅇ') s.jung = 'ㅣ';
  return syl.map((s) => (s.raw !== undefined ? s.raw : compose(s.cho, s.jung, s.jong))).join('');
}

/** Hangul as it is pronounced. tense:true also shows 경음화 (학교 → 학꾜), which Revised Romanization leaves out. */
export function pronounce(text, { tense = true, display = tense } = {}) {
  return String(text ?? '').split(/(\s+)/).map((w) => (/\s/.test(w) ? w : pronounceWord(w, tense, display))).join('');
}

const R_CHO = { 'ㄱ': 'g', 'ㄲ': 'kk', 'ㄴ': 'n', 'ㄷ': 'd', 'ㄸ': 'tt', 'ㄹ': 'r', 'ㅁ': 'm', 'ㅂ': 'b', 'ㅃ': 'pp', 'ㅅ': 's', 'ㅆ': 'ss',
  'ㅇ': '', 'ㅈ': 'j', 'ㅉ': 'jj', 'ㅊ': 'ch', 'ㅋ': 'k', 'ㅌ': 't', 'ㅍ': 'p', 'ㅎ': 'h' };
const R_JUNG = { 'ㅏ': 'a', 'ㅐ': 'ae', 'ㅑ': 'ya', 'ㅒ': 'yae', 'ㅓ': 'eo', 'ㅔ': 'e', 'ㅕ': 'yeo', 'ㅖ': 'ye', 'ㅗ': 'o', 'ㅘ': 'wa', 'ㅙ': 'wae',
  'ㅚ': 'oe', 'ㅛ': 'yo', 'ㅜ': 'u', 'ㅝ': 'wo', 'ㅞ': 'we', 'ㅟ': 'wi', 'ㅠ': 'yu', 'ㅡ': 'eu', 'ㅢ': 'ui', 'ㅣ': 'i' };
const R_JONG = { '': '', 'ㄱ': 'k', 'ㄴ': 'n', 'ㄷ': 't', 'ㄹ': 'l', 'ㅁ': 'm', 'ㅂ': 'p', 'ㅇ': 'ng' };
export const ROMAN = { cho: R_CHO, jung: R_JUNG, jong: R_JONG };

/** Revised Romanization (as pronounced, without 경음화): 감사합니다 → gamsahamnida, 한국어 → hangugeo. */
export function romanize(text) {
  return pronounce(text, { tense: false }).split(/(\s+)/).map((w) => {
    if (/\s/.test(w)) return w;
    let out = '';
    let prevJong = null;
    for (const ch of w) {
      const d = decompose(ch);
      if (!d) { out += ch; prevJong = null; continue; }
      let c = R_CHO[d.cho];
      if (d.cho === 'ㄹ' && prevJong === 'ㄹ') c = 'l';                     // ㄹㄹ → ll
      const v = R_JUNG[d.jung];
      out += c + v;
      const f = FINAL_SOUND[d.jong] ?? d.jong;
      out += R_JONG[f] ?? '';
      prevJong = f;
    }
    return out;
  }).join('');
}

// ---------------------------------------------------------------------------------------------------------------
// Teaching sets (own descriptions; sounds are approximate English comparisons, the audio is the real reference)
// item: { ch, sound /*RR*/, say /*a syllable TTS can read*/, hint, ex? /*{ word, en }*/ }
// ---------------------------------------------------------------------------------------------------------------
const W = (word, en) => ({ word, en });
export const HANGUL_SETS = [
  { id: 'v1', kind: 'vowel', title: 'Vowels 1', sub: 'ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ',
    intro: 'A vowel never stands alone: it sits next to ㅇ, which is silent at the start of a syllable. Long strokes stand up (ㅏ ㅓ ㅣ) or lie down (ㅗ ㅜ ㅡ); the short stroke shows which way the sound points.',
    items: [
      { ch: 'ㅏ', sound: 'a', say: '아', hint: 'an open “ah”, as in “father”', ex: W('아이', 'child') },
      { ch: 'ㅓ', sound: 'eo', say: '어', hint: 'an open “uh”, between “up” and “awe”, lips relaxed', ex: W('어디', 'where') },
      { ch: 'ㅗ', sound: 'o', say: '오', hint: 'a pure, rounded “o” (no “w” glide at the end)', ex: W('오이', 'cucumber') },
      { ch: 'ㅜ', sound: 'u', say: '우', hint: '“oo” as in “food”, lips rounded', ex: W('우유', 'milk') },
      { ch: 'ㅡ', sound: 'eu', say: '으', hint: '“oo” with the lips spread flat, like a tight smile', ex: W('그', 'that') },
      { ch: 'ㅣ', sound: 'i', say: '이', hint: '“ee” as in “see”', ex: W('이', 'two; tooth') },
    ] },
  { id: 'v2', kind: 'vowel', title: 'Vowels 2', sub: 'ㅑ ㅕ ㅛ ㅠ',
    intro: 'One more short stroke adds a “y” in front: ㅏ → ㅑ (ya), ㅓ → ㅕ (yeo), ㅗ → ㅛ (yo), ㅜ → ㅠ (yu). With these you know all 10 basic vowels.',
    items: [
      { ch: 'ㅑ', sound: 'ya', say: '야', hint: '“ya” as in “yard”', ex: W('야구', 'baseball') },
      { ch: 'ㅕ', sound: 'yeo', say: '여', hint: '“y” + the open ㅓ sound', ex: W('여우', 'fox') },
      { ch: 'ㅛ', sound: 'yo', say: '요', hint: '“yo” as in “yoga”', ex: W('요리', 'cooking') },
      { ch: 'ㅠ', sound: 'yu', say: '유', hint: '“you”', ex: W('우유', 'milk') },
    ] },
  { id: 'c1', kind: 'consonant', title: 'Consonants 1', sub: 'ㄱ ㄴ ㄷ ㄹ ㅁ',
    intro: 'Consonants go on the left of a tall vowel (가) or on top of a flat one (고). ㄱ, ㄷ and ㅂ sound softer and less puffy than English k, t, p — between k/g, t/d, p/b.',
    items: [
      { ch: 'ㄱ', sound: 'g', say: '가', hint: 'between “g” and “k”, no puff of air', ex: W('가구', 'furniture') },
      { ch: 'ㄴ', sound: 'n', say: '나', hint: '“n”', ex: W('나무', 'tree') },
      { ch: 'ㄷ', sound: 'd', say: '다', hint: 'between “d” and “t”, no puff of air', ex: W('다리', 'leg; bridge') },
      { ch: 'ㄹ', sound: 'r', say: '라', hint: 'a quick tap, like the “tt” in American “butter”; at the end of a syllable it is an “l”', ex: W('나라', 'country') },
      { ch: 'ㅁ', sound: 'm', say: '마', hint: '“m”', ex: W('머리', 'head; hair') },
    ] },
  { id: 'c2', kind: 'consonant', title: 'Consonants 2', sub: 'ㅂ ㅅ ㅇ ㅈ ㅎ',
    intro: 'ㅇ is silent at the start of a syllable but says “ng” at the end. ㅅ before ㅣ (and ㅑ ㅕ ㅛ ㅠ) sounds close to “sh”: 시 ≈ “shee”.',
    items: [
      { ch: 'ㅂ', sound: 'b', say: '바', hint: 'between “b” and “p”, no puff of air', ex: W('바다', 'sea') },
      { ch: 'ㅅ', sound: 's', say: '사', hint: '“s” (“sh” before ㅣ)', ex: W('사과', 'apple; apology') },
      { ch: 'ㅇ', sound: '—', say: '아', hint: 'silent at the start of a syllable (holds the place for the vowel); “ng” at the end', ex: W('이유', 'reason') },
      { ch: 'ㅈ', sound: 'j', say: '자', hint: 'between “j” and “ch”, soft', ex: W('지도', 'map') },
      { ch: 'ㅎ', sound: 'h', say: '하', hint: '“h”', ex: W('하나', 'one') },
    ] },
  { id: 'c3', kind: 'consonant', title: 'Consonants 3 · with a puff', sub: 'ㅊ ㅋ ㅌ ㅍ',
    intro: 'An extra stroke adds a strong puff of air (hold your hand in front of your mouth to feel it): ㅈ → ㅊ, ㄱ → ㅋ, ㄷ → ㅌ, ㅂ → ㅍ. That completes the 14 basic consonants.',
    items: [
      { ch: 'ㅊ', sound: 'ch', say: '차', hint: '“ch” with a strong puff', ex: W('차', 'car; tea') },
      { ch: 'ㅋ', sound: 'k', say: '카', hint: '“k” with a strong puff', ex: W('코', 'nose') },
      { ch: 'ㅌ', sound: 't', say: '타', hint: '“t” with a strong puff', ex: W('타요', 'I ride / get on') },
      { ch: 'ㅍ', sound: 'p', say: '파', hint: '“p” with a strong puff', ex: W('파', 'green onion') },
    ] },
  { id: 'c4', kind: 'consonant', title: 'Double consonants', sub: 'ㄲ ㄸ ㅃ ㅆ ㅉ',
    intro: 'Doubled letters are “tense”: tighten your throat, make no puff, and start the vowel a little higher in pitch. Listen for the difference between 가 (soft), 카 (puff) and 까 (tight).',
    items: [
      { ch: 'ㄲ', sound: 'kk', say: '까', hint: 'a tight “k”, like the k in “sky”', ex: W('꼬리', 'tail') },
      { ch: 'ㄸ', sound: 'tt', say: '따', hint: 'a tight “t”, like the t in “stop”', ex: W('또', 'again') },
      { ch: 'ㅃ', sound: 'pp', say: '빠', hint: 'a tight “p”, like the p in “spy”', ex: W('아빠', 'dad') },
      { ch: 'ㅆ', sound: 'ss', say: '싸', hint: 'a sharp, hissed “s”', ex: W('싸요', 'it’s cheap') },
      { ch: 'ㅉ', sound: 'jj', say: '짜', hint: 'a tight “j”, no puff', ex: W('짜요', 'it’s salty') },
    ] },
  { id: 'v3', kind: 'vowel', title: 'Compound vowels 1', sub: 'ㅐ ㅔ ㅒ ㅖ',
    intro: 'ㅐ (ae) and ㅔ (e) sound the same in everyday Seoul speech, like the “e” in “bed” — you learn which one by spelling. ㅒ and ㅖ add a “y”.',
    items: [
      { ch: 'ㅐ', sound: 'ae', say: '애', hint: '“e” as in “bed” (same as ㅔ today)', ex: W('개', 'dog') },
      { ch: 'ㅔ', sound: 'e', say: '에', hint: '“e” as in “bed”', ex: W('네', 'yes') },
      { ch: 'ㅒ', sound: 'yae', say: '얘', hint: '“ye” as in “yes”', ex: W('얘기', 'talk, story (casual)') },
      { ch: 'ㅖ', sound: 'ye', say: '예', hint: '“ye” as in “yes”; after a consonant usually just “e”', ex: W('예뻐요', 'it’s pretty') },
    ] },
  { id: 'v4', kind: 'vowel', title: 'Compound vowels 2', sub: 'ㅘ ㅙ ㅚ ㅝ ㅞ ㅟ ㅢ',
    intro: 'Two vowels glide together: ㅗ + ㅏ = ㅘ (wa), ㅜ + ㅓ = ㅝ (wo). ㅙ, ㅚ and ㅞ all sound like “we” as in “wet”. ㅢ is ㅡ gliding into ㅣ.',
    items: [
      { ch: 'ㅘ', sound: 'wa', say: '와', hint: '“wa” as in “wander”', ex: W('사과', 'apple') },
      { ch: 'ㅙ', sound: 'wae', say: '왜', hint: '“we” as in “wet”', ex: W('왜', 'why') },
      { ch: 'ㅚ', sound: 'oe', say: '외', hint: 'today also “we” as in “wet”', ex: W('회사', 'company') },
      { ch: 'ㅝ', sound: 'wo', say: '워', hint: '“wo” as in “wonder”', ex: W('뭐', 'what (casual)') },
      { ch: 'ㅞ', sound: 'we', say: '웨', hint: '“we” as in “wet”', ex: W('웨이터', 'waiter') },
      { ch: 'ㅟ', sound: 'wi', say: '위', hint: '“wee”', ex: W('위', 'above, on top') },
      { ch: 'ㅢ', sound: 'ui', say: '의', hint: 'ㅡ sliding into ㅣ; after a consonant just “ee” (희 → hee)', ex: W('의사', 'doctor') },
    ] },
  { id: 'b1', kind: 'batchim', title: 'Final consonants (받침)', sub: '7 final sounds',
    intro: 'A consonant under the vowel is the 받침 (batchim). However it’s spelled, it ends in one of only 7 sounds, and ㄱ ㄷ ㅂ endings are “unreleased” — your mouth closes but no puff comes out.',
    items: [
      { ch: 'ㄱ', sound: 'k', say: '박', hint: 'ㄱ ㅋ ㄲ at the end all sound like a cut-off “k”', spell: 'ㄱ ㅋ ㄲ', ex: W('책', 'book') },
      { ch: 'ㄴ', sound: 'n', say: '반', hint: '“n”', spell: 'ㄴ', ex: W('눈', 'eye; snow') },
      { ch: 'ㄷ', sound: 't', say: '받', hint: 'ㄷ ㅌ ㅅ ㅆ ㅈ ㅊ ㅎ at the end all sound like a cut-off “t”', spell: 'ㄷ ㅌ ㅅ ㅆ ㅈ ㅊ ㅎ', ex: W('옷', 'clothes') },
      { ch: 'ㄹ', sound: 'l', say: '발', hint: 'a clear “l”', spell: 'ㄹ', ex: W('물', 'water') },
      { ch: 'ㅁ', sound: 'm', say: '밤', hint: '“m”', spell: 'ㅁ', ex: W('밤', 'night; chestnut') },
      { ch: 'ㅂ', sound: 'p', say: '밥', hint: 'ㅂ ㅍ at the end sound like a cut-off “p”', spell: 'ㅂ ㅍ', ex: W('밥', 'rice; a meal') },
      { ch: 'ㅇ', sound: 'ng', say: '방', hint: '“ng” as in “sing”', spell: 'ㅇ', ex: W('방', 'room') },
    ] },
];

/** Sound-change rules: taught with words, drilled as “how is it said?”. */
export const SOUND_RULES = [
  { id: 'yeoneum', ko: '연음', title: 'Linking (연음)', rule: 'When a syllable ends in a consonant and the next one starts with silent ㅇ, the consonant slides over and starts the next syllable.',
    words: [W('한국어', 'Korean (language)'), W('음악', 'music'), W('읽어요', 'I read'), W('맛있어요', 'it’s delicious'), W('좋아요', 'it’s good (ㅎ goes silent)'), W('같이', 'together (ㄷ/ㅌ + 이 → 지/치)')] },
  { id: 'gyeongeum', ko: '경음화', title: 'Tensing (경음화)', rule: 'After a final ㄱ, ㄷ or ㅂ sound, a following ㄱ ㄷ ㅂ ㅅ ㅈ becomes tense (ㄲ ㄸ ㅃ ㅆ ㅉ). Spelling doesn’t change — only the sound.',
    words: [W('학교', 'school'), W('식당', 'restaurant'), W('숙제', 'homework'), W('잡지', 'magazine'), W('먹고', 'eat and…'), W('듣고', 'listen and…')] },
  { id: 'bieumhwa', ko: '비음화', title: 'Nasalising (비음화)', rule: 'A final ㄱ, ㄷ or ㅂ sound before ㄴ or ㅁ turns nasal: ㄱ → ㅇ, ㄷ → ㄴ, ㅂ → ㅁ. That is why 합니다 is said 함니다.',
    words: [W('감사합니다', 'thank you (formal)'), W('작년', 'last year'), W('있는', 'that there is'), W('국물', 'broth, soup'), W('입니다', 'it is (formal)'), W('끝나요', 'it ends')] },
  { id: 'hieut', ko: 'ㅎ', title: 'ㅎ makes a puff (격음화)', rule: 'ㅎ next to ㄱ ㄷ ㅂ ㅈ merges with it into ㅋ ㅌ ㅍ ㅊ.',
    words: [W('축하해요', 'congratulations'), W('좋다', 'to be good'), W('입학', 'starting school'), W('그렇지', 'right, of course (casual)'), W('따뜻해요', 'it’s warm')] },
];

/** Every letter the trainer teaches, for drills that mix sets. */
export function allItems() { return HANGUL_SETS.flatMap((s) => s.items.map((it) => ({ ...it, set: s.id, kind: s.kind }))); }

/** Deterministic shuffle (seeded). */
export function shuffle(list, seed = '') {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 3–4 options containing `answer`, drawn from `pool` (distinct), shuffled deterministically. -> { options, answer:index } */
export function mcq(answer, pool, seed = '', n = 4) {
  const others = shuffle([...new Set(pool.filter((x) => x && x !== answer))], seed).slice(0, n - 1);
  const options = shuffle([answer, ...others], `${seed}|o|${answer}|${others.join('')}`);
  return { options, answer: options.indexOf(answer) };
}

/** Simple syllables (consonant + vowel [+ final]) built from the letters taught up to and including set `setId`. */
export function syllablesUpTo(setId) {
  const idx = HANGUL_SETS.findIndex((s) => s.id === setId);
  const sets = HANGUL_SETS.slice(0, idx < 0 ? HANGUL_SETS.length : idx + 1);
  const vowels = sets.filter((s) => s.kind === 'vowel').flatMap((s) => s.items.map((i) => i.ch));
  const cons = ['ㅇ', ...sets.filter((s) => s.kind === 'consonant').flatMap((s) => s.items.map((i) => i.ch)).filter((c) => c !== 'ㅇ')];
  const finals = sets.some((s) => s.kind === 'batchim') ? ['', 'ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'] : [''];
  return { vowels, cons, finals };
}

// ---------------------------------------------------------------------------------------------------------------
// 해요체 present tense (polite-informal), for word matching and drills. Dictionary form (…다) → …요.
// Multi-word phrases conjugate their last word (고장 나다 → 고장 나요).
// ---------------------------------------------------------------------------------------------------------------
const B_REGULAR = new Set(['입', '잡', '좁', '씹', '뽑', '업', '집']);
const D_IRREG = new Set(['듣', '걷', '묻', '싣', '깨닫']);
const S_IRREG = new Set(['낫', '짓', '붓', '잇']);
const H_IRREG = new Set(['그렇', '이렇', '저렇', '어떻', '빨갛', '노랗', '파랗', '하얗', '까맣']);
const BRIGHT = (v) => v === 'ㅏ' || v === 'ㅗ' || v === 'ㅑ';

/** Stem + 아/어 (the 해 form without 요): 먹다 → 먹어, 맵다 → 매워, 모르다 → 몰라, 하다 → 해. '' if not a …다 word. */
export function haeForm(word) {
  const w = String(word ?? '').trim();
  const sp = w.lastIndexOf(' ');
  const head = sp >= 0 ? w.slice(0, sp + 1) : '';
  const verb = sp >= 0 ? w.slice(sp + 1) : w;
  if (!/다$/.test(verb) || verb.length < 2) return '';
  const stem = verb.slice(0, -1);
  const chars = [...stem];
  const last = decompose(chars[chars.length - 1]);
  const prev = chars.length > 1 ? decompose(chars[chars.length - 2]) : null;
  const before = chars.slice(0, -1).join('');
  if (!last) return '';
  let out;
  if (last.cho === 'ㅎ' && last.jung === 'ㅏ' && !last.jong) out = before + '해';             // 하다 → 해
  else if (!last.jong) {
    const { cho, jung } = last;
    if (jung === 'ㅡ' && cho === 'ㄹ' && prev && !prev.jong && !['따르', '치르', '들르'].includes(stem.slice(-2))) {                              // 르 irregular: 모르다 → 몰라
      out = chars.slice(0, -2).join('') + compose(prev.cho, prev.jung, 'ㄹ') + (BRIGHT(prev.jung) ? '라' : '러');
    } else if (jung === 'ㅡ') {                                                            // 바쁘다 → 바빠, 쓰다 → 써
      out = before + compose(cho, prev && BRIGHT(prev.jung) ? 'ㅏ' : 'ㅓ');
    } else if (jung === 'ㅗ') out = before + compose(cho, 'ㅘ');                             // 보다 → 봐
    else if (stem === '푸') out = before + '퍼';                 // 푸다 → 퍼 (우 irregular)
    else if (jung === 'ㅜ') out = before + compose(cho, 'ㅝ');                             // 주다 → 줘
    else if (jung === 'ㅣ') out = before + compose(cho, 'ㅕ');                              // 마시다 → 마셔
    else if (jung === 'ㅚ') out = before + compose(cho, 'ㅙ');                              // 되다 → 돼
    else if (jung === 'ㅐ' || jung === 'ㅔ' || jung === 'ㅏ' || jung === 'ㅓ' || jung === 'ㅕ') out = stem; // 가다 → 가, 내다 → 내
    else out = stem + '어';                                                                // 쉬다 → 쉬어
  } else {
    const syl = chars[chars.length - 1];
    if (last.jong === 'ㅂ' && !B_REGULAR.has(syl)) {                                       // 맵다 → 매워, 돕다 → 도와
      const base = before + compose(last.cho, last.jung);
      out = base + ((syl === '돕' || syl === '곱') ? '와' : '워');
    } else if (last.jong === 'ㄷ' && D_IRREG.has(syl)) out = before + compose(last.cho, last.jung, 'ㄹ') + (BRIGHT(last.jung) ? '아' : '어'); // 듣다 → 들어
    else if (last.jong === 'ㅅ' && S_IRREG.has(syl)) out = before + compose(last.cho, last.jung) + (BRIGHT(last.jung) ? '아' : '어');      // 낫다 → 나아
    else if (last.jong === 'ㅎ' && H_IRREG.has(stem.slice(-2)) ) out = before + compose(last.cho, last.jung === 'ㅑ' ? 'ㅒ' : 'ㅐ');        // 그렇다 → 그래
    else out = stem + (BRIGHT(last.jung) ? '아' : '어');                                     // 먹다 → 먹어, 좋다 → 좋아
  }
  return head + out;
}
/** 해요체 present: 먹다 → 먹어요. */
export function haeyo(word) { const f = haeForm(word); return f ? `${f}요` : ''; }
/** 해요체 past: 먹다 → 먹었어요, 하다 → 했어요, 보다 → 봤어요. */
export function haeyoPast(word) {
  const f = haeForm(word);
  if (!f) return '';
  const chars = [...f];
  const d = decompose(chars[chars.length - 1]);
  if (!d || d.jong) return '';
  return chars.slice(0, -1).join('') + compose(d.cho, d.jung, 'ㅆ') + '어요';
}
/** Spellings of a word that count as “using it” in a sentence (dictionary form, stem, 해요 present/past stems). */
export function koWordForms(word) {
  const w = String(word ?? '').trim();
  const out = new Set([w]);
  if (/다$/.test(w)) {
    const stem = w.slice(0, -1);
    if ([...stem.replace(/\s/g, '')].length >= 2) out.add(stem);
    const hae = haeForm(w), past = haeyoPast(w);
    if (hae) out.add([...hae.replace(/\s/g, '')].length >= 2 ? hae : `${hae}요`);
    if (past) out.add(past.slice(0, -2));
    if (hae) out.add(`${hae} 주`);                                                     // 빼 주세요, 도와 주세요
    const chars = [...stem];
    const d = decompose(chars[chars.length - 1]);
    const len = [...stem.replace(/\s/g, '')].length;
    if (d) {
      const before = chars.slice(0, -1).join('');
      if (!d.jong) for (const j of ['ㄹ', 'ㄴ']) out.add(before + compose(d.cho, d.jung, j)); // 만날, 마실, 신난
      else if (d.jong === 'ㄹ') out.add(stem);                                         // 살 거예요, 놀래요
      else for (const e of ['을', '은', '네']) out.add(stem + e);                      // 먹을, 작은, 좋네
      for (const e of ['고', '지']) if (len + 1 >= 2) out.add(stem + e);               // 쉬고, 씻고
    }
  }
  return [...out].filter(Boolean);
}

// ---------------------------------------------------------------------------------------------------------------
// Drills (pure): one untimed round for a set. Question shapes:
//   { type:'see',   ch, prompt, options:[sound], answer }              letter → its sound
//   { type:'hear',  say, options:[syllable], answer }                  audio → which syllable (roman fallback: q.roman)
//   { type:'build', target, roman, cho:[], jung:[], jong:[] }           pick the blocks for a syllable you hear/see
//   { type:'final', syl, options:[sound], answer }                     a syllable with 받침 → which final sound
//   { type:'read',  word, en, options:[romanization], answer }         read a real word
//   { type:'rule',  word, en, options:[Hangul as said], answer }       how a word is really pronounced
// ---------------------------------------------------------------------------------------------------------------
export const setById = (id) => HANGUL_SETS.find((s) => s.id === id) || null;
export const ruleById = (id) => SOUND_RULES.find((r) => r.id === id) || null;
const FINAL_ROMAN = { 'ㄱ': 'k', 'ㄴ': 'n', 'ㄷ': 't', 'ㄹ': 'l', 'ㅁ': 'm', 'ㅂ': 'p', 'ㅇ': 'ng' };
const pick = (list, seed) => shuffle(list, seed)[0];

/** Letters taught up to and including a set: { vowels, cons } (each [{ch, sound, say}]). */
function taughtUpTo(setId) {
  const idx = HANGUL_SETS.findIndex((s) => s.id === setId);
  const sets = HANGUL_SETS.slice(0, idx < 0 ? HANGUL_SETS.length : idx + 1);
  return { vowels: sets.filter((s) => s.kind === 'vowel').flatMap((s) => s.items), cons: sets.filter((s) => s.kind === 'consonant').flatMap((s) => s.items) };
}

/** A real word for each taught letter set (examples of this set + earlier sets). */
function wordPool(setId) {
  const idx = HANGUL_SETS.findIndex((s) => s.id === setId);
  return HANGUL_SETS.slice(0, idx + 1).flatMap((s) => s.items.map((i) => i.ex)).filter(Boolean);
}

/** Plausible wrong pronunciations for the rule drill. */
function rulePronDistractors(word) {
  const said = pronounce(word);
  const out = new Set([word, pronounce(word, { tense: false })]);
  // a wrong rule: nasalise / tense the first final that didn't change, or link a final that shouldn't
  const chars = [...word];
  for (let i = 0; i < chars.length - 1 && out.size < 4; i++) {
    const d = decompose(chars[i]);
    if (!d || !d.jong) continue;
    const n = decompose(chars[i + 1]);
    if (!n) continue;
    const wrong = [...said];
    const ws = decompose(wrong[i]);
    if (ws && ws.jong) { wrong[i] = compose(ws.cho, ws.jung, ''); out.add(wrong.join('')); } // dropped final
  }
  out.delete(said);
  return [...out].filter(Boolean);
}

export function drillFor(id, { seed = '', canHear = true } = {}) {
  const rule = ruleById(id);
  if (rule) {
    return shuffle(rule.words, `${seed}|r`).map((w, i) => {
      const answer = pronounce(w.word);
      const opts = shuffle([answer, ...rulePronDistractors(w.word).slice(0, 2)], `${seed}|${i}`);
      return { type: 'rule', word: w.word, en: w.en, roman: romanize(w.word), options: opts, answer: opts.indexOf(answer) };
    });
  }
  const set = setById(id);
  if (!set) return [];
  const { vowels, cons } = taughtUpTo(id);
  const qs = [];
  const items = set.items;
  if (set.kind === 'batchim') {
    items.forEach((it, i) => {
      const spell = (it.spell || it.ch).split(' ');
      const jong = pick(spell, `${seed}|j${i}`);
      const syl = compose(pick(cons.map((c) => c.ch), `${seed}|c${i}`), pick(vowels.slice(0, 10).map((v) => v.ch), `${seed}|v${i}`), jong);
      const q = mcq(it.sound, Object.values(FINAL_ROMAN), `${seed}|f${i}`);
      qs.push({ type: 'final', syl, jong, options: q.options, answer: q.answer, say: syl });
    });
    items.slice(0, 4).forEach((it, i) => {
      const cho = pick(cons.map((c) => c.ch), `${seed}|bc${i}`), jung = pick(vowels.slice(0, 10).map((v) => v.ch), `${seed}|bv${i}`);
      const target = compose(cho, jung, it.ch);
      qs.push({ type: 'build', target, roman: romanize(target), say: target,
        cho: shuffle([...new Set([cho, ...shuffle(cons.map((c) => c.ch), `${seed}|bp${i}`).slice(0, 3)])], `${seed}|bq${i}`),
        jung: shuffle([...new Set([jung, ...shuffle(vowels.slice(0, 10).map((v) => v.ch), `${seed}|bw${i}`).slice(0, 3)])], `${seed}|bx${i}`),
        jong: shuffle([...new Set([it.ch, ...shuffle(['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ', 'ㅅ'], `${seed}|by${i}`).slice(0, 3)])], `${seed}|bz${i}`) });
    });
  } else {
    const sameKind = set.kind === 'vowel' ? vowels : cons;
    items.forEach((it, i) => {
      const q = mcq(it.sound, sameKind.map((x) => x.sound), `${seed}|s${i}`);
      qs.push({ type: 'see', ch: it.ch, options: q.options, answer: q.answer, say: it.say });
    });
    items.forEach((it, i) => {
      const q = mcq(it.say, sameKind.map((x) => x.say), `${seed}|h${i}`);
      qs.push({ type: 'hear', say: it.say, roman: romanize(it.say), options: q.options, answer: q.answer, canHear });
    });
    items.slice(0, 4).forEach((it, i) => {
      const consCh = cons.length ? cons.map((c) => c.ch) : ['ㅇ'];
      const cho = set.kind === 'consonant' ? it.ch : pick(consCh.includes('ㅇ') ? consCh : ['ㅇ', ...consCh], `${seed}|tc${i}`);
      const jung = set.kind === 'vowel' ? it.ch : pick(vowels.slice(0, 10).map((v) => v.ch), `${seed}|tv${i}`);
      const target = compose(cho, jung);
      const choOpts = [...new Set([cho, ...shuffle(consCh.concat('ㅇ'), `${seed}|tp${i}`).slice(0, 3)])];
      const jungOpts = [...new Set([jung, ...shuffle(vowels.map((v) => v.ch), `${seed}|tq${i}`).slice(0, 3)])];
      qs.push({ type: 'build', target, roman: romanize(target), say: target,
        cho: shuffle(choOpts, `${seed}|tr${i}`), jung: shuffle(jungOpts, `${seed}|ts${i}`), jong: [] });
    });
  }
  // read real words (this set's examples, options from every word taught so far)
  const pool = wordPool(id);
  const romans = [...new Set(pool.map((w) => romanize(w.word)))];
  items.filter((it) => it.ex).slice(0, 3).forEach((it, i) => {
    const ans = romanize(it.ex.word);
    const q = mcq(ans, romans.length >= 4 ? romans : romans.concat(['bada', 'nara', 'gogi', 'mul']), `${seed}|w${i}`);
    qs.push({ type: 'read', word: it.ex.word, en: it.ex.en, options: q.options, answer: q.answer, say: it.ex.word });
  });
  // interleave: keep types mixed but start with recognition
  const first = qs.filter((q) => q.type === 'see' || q.type === 'final');
  const rest = shuffle(qs.filter((q) => !first.includes(q)), `${seed}|mix`);
  return [...first, ...rest];
}

/** Is a build answer right? (blocks → the target syllable) */
export function checkBuild(q, { cho, jung, jong = '' } = {}) { return compose(cho, jung, jong || '') === q.target; }

/** Progress record for a finished round: { best, last, at, done } (done = ≥ 80% once). */
export function nextProgress(prev, score, total, now = Date.now()) {
  const pct = total ? Math.round((score / total) * 100) : 0;
  const p = prev || {};
  return { best: Math.max(p.best || 0, pct), last: pct, at: now, done: !!p.done || pct >= 80 };
}
