// lang.js — study-language scaffolding (PURE, node-testable). Everything is Japanese today; Korean comes later.
// Records (entries, sessions, cards, targets) carry `lang`. Records saved before v3 have none and count as 'ja'.

export const LANGS = {
  ja: { name: '日本語', en: 'Japanese', ttsLang: 'ja-JP' },
  ko: { name: '한국어', en: 'Korean', ttsLang: 'ko-KR', comingSoon: true },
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
