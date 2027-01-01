// lang.js — study-language scaffolding (PURE, node-testable). Everything is Japanese today; Korean comes later.
// Records (entries, sessions, cards, targets) carry `lang`. Records saved before v3 have none and count as 'ja'.

export const LANGS = {
  ja: { name: '日本語', en: 'Japanese', ttsLang: 'ja-JP' },
  ko: { name: '한국어', en: 'Korean', ttsLang: 'ko-KR' }, // v8 Korean starter track (Hangul trainer + lessons)
};
export const DEFAULT_LANG = 'ja';

/** The language the app is studying right now (settings.language, default 'ja'). */
export function currentLang(app) {
  const l = app?.settings?.language;
  return l && LANGS[l] ? l : DEFAULT_LANG;
}

/** A record's language; records from before v3 have no `lang` and are Japanese. */
export function langOf(rec) {
  return rec?.lang || DEFAULT_LANG;
}

/** Only the records of one language. */
export function byLang(list, lang = DEFAULT_LANG) {
  return (list || []).filter((r) => langOf(r) === lang);
}

/**
 * Give records without `lang` one (non-destructive: every other field is kept, records that already have a
 * lang are returned as the same object). -> { list, changed } where changed = records that were tagged.
 */
export function ensureLang(list, lang = DEFAULT_LANG) {
  const changed = [];
  const out = (list || []).map((r) => {
    if (!r || typeof r !== 'object' || r.lang) return r;
    const n = { ...r, lang };
    changed.push(n);
    return n;
  });
  return { list: out, changed };
}

/** Tag new records (cards / targets / …) that lack a lang with `lang`. */
export function tagLang(list, lang = DEFAULT_LANG) {
  return ensureLang(list, lang).list;
}

/** Is `text` written in the study language? Korean mode: Hangul. Japanese mode: kana / kanji. */
const JA_G = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu;
const KO_G = /\p{Script=Hangul}/gu;
export function studyCharCount(text, lang = activeLang()) { return (String(text ?? '').match(lang === 'ko' ? KO_G : JA_G) || []).length; }
export function hasStudyText(text, lang = activeLang()) { return studyCharCount(text, lang) > 0; }

/** A card front in the card's own language: Korean cards never ask for Japanese. */
export function cardCue(front, lang) {
  return lang === 'ko' ? String(front ?? '').replace(/Say it in Japanese/g, 'Say it in Korean').replace(/→\s*日本語/g, '→ 한국어') : front;
}

// v8 Korean: modules without the app object (ai.js transport, tts) ask which language is being studied.
let activeGetter = () => DEFAULT_LANG;
/** app.js binds this once: bindActiveLang(() => currentLang(app)). */
export function bindActiveLang(fn) { if (typeof fn === 'function') activeGetter = fn; }
/** The study language right now ('ja' until the app binds it — node tests stay Japanese). */
export function activeLang() { try { const l = activeGetter(); return LANGS[l] ? l : DEFAULT_LANG; } catch { return DEFAULT_LANG; } }
