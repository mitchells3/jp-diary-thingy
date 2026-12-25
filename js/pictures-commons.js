// js/pictures-commons.js — find, verify and normalise openly licensed Wikimedia Commons photos for 絵で話す Picture talk.
// Isomorphic (browser + Node 18+), no DOM. Used by tools/build-pictures.mjs (build time → js/content/ja-pictures.js)
// and, when PICTURES is empty or a scene has too few photos, by the app AT RUN TIME (the Commons API sends CORS
// headers when origin=* is set, so the learner's browser can ask it directly).
//
// Rules (same as the build tool): only CC0 / public domain / CC BY / CC BY-SA; JPEG/PNG; original at least 800px wide;
// landscape-ish (no thin panoramas); no files flagged with personality-rights restrictions; no titles/descriptions that say the photo is a
// portrait/selfie/headshot. Every picture keeps licence, author (plain text) and its Commons file page for attribution.

export const COMMONS_API = 'https://commons.wikimedia.org/w/api.php';
export const THUMB_WIDTH = 800;
// Thumbnails: Commons now serves them from thumb.wikimedia.org (older answers: upload.wikimedia.org/…/thumb/…) and snaps
// the width to its own steps (asking 800 gives e.g. 960px-…); originals ≤ the asked width come back unscaled from
// upload.wikimedia.org. Accept whichever the API returns.
export const THUMB_HOST_RE = /^https:\/\/(upload|thumb)\.wikimedia\.org\//;
export const MIN_WIDTH = 800;

/** thumburl as returned, minus Wikimedia's utm_* tracking parameters. Null if it isn't a Wikimedia media host. */
export function cleanThumb(url) {
  if (typeof url !== 'string' || !THUMB_HOST_RE.test(url)) return null;
  const q = url.indexOf('?');
  if (q < 0) return url;
  const kept = url.slice(q + 1).split('&').filter((kv) => kv && !/^utm_/i.test(kv));
  return url.slice(0, q) + (kept.length ? '?' + kept.join('&') : '');
}
export const LICENCE_RE = /^(CC0( 1\.0)?|Public domain|PD|CC BY(-SA)? \d\.\d( [A-Za-z-]+)?)$/i;

/** Normalise extmetadata.LicenseShortName ("CC BY-SA 4.0", "Public domain", "CC0", "PD-self" …) → string or null. */
export function normaliseLicence(short) {
  if (typeof short !== 'string') return null;
  const s = short.replace(/\s+/g, ' ').trim();
  if (/^cc[- ]?zero$/i.test(s) || /^cc0/i.test(s)) return 'CC0';
  if (/^(public domain|pd([- ].*)?)$/i.test(s)) return 'Public domain';
  const m = s.match(/^cc[- ]by(-sa)?[- ](\d\.\d)(?:[- ]([a-z]{2,}(?:-[a-z]+)?))?$/i);
  if (m) return `CC BY${m[1] ? '-SA' : ''} ${m[2]}${m[3] ? ' ' + m[3].toUpperCase() : ''}`;
  return null; // NC, ND, GFDL-only, "Attribution", unknown → not allowed
}

export function isAllowedLicence(licence) {
  return typeof licence === 'string' && LICENCE_RE.test(licence) && !/\b(NC|ND)\b/.test(licence);
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
/** Strip HTML tags and decode the common entities (extmetadata.Artist is HTML). */
export function stripHtml(html) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+|#39);/gi, (all, e) => {
      if (ENTITIES[e.toLowerCase()] != null) return ENTITIES[e.toLowerCase()];
      if (e[0] === '#') {
        const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : all;
      }
      return all;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export function filePageUrl(fileTitle) {
  return 'https://commons.wikimedia.org/wiki/' + encodeURI(String(fileTitle).replace(/ /g, '_')).replace(/\?/g, '%3F');
}

const COMMON = `prop=imageinfo&iiprop=url%7Cextmetadata%7Csize%7Cmime&iiurlwidth=${THUMB_WIDTH}&format=json&formatversion=2&origin=*`;

export function categoryUrl(category, limit = 50) {
  const t = category.startsWith('Category:') ? category : 'Category:' + category;
  return `${COMMONS_API}?action=query&generator=categorymembers&gcmtitle=${encodeURIComponent(t)}&gcmtype=file&gcmlimit=${limit}&${COMMON}`;
}

export function searchUrl(query, limit = 40) {
  return `${COMMONS_API}?action=query&generator=search&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=${limit}&${COMMON}`;
}

export function titlesUrl(titles) {
  return `${COMMONS_API}?action=query&titles=${encodeURIComponent(titles.join('|'))}&${COMMON}`;
}

const BAD_WORDS = /\b(portrait|selfie|headshot|military|soldiers?|sailors?|navy|JMSDF|JGSDF|JASDF|army|earthquake|tsunami|typhoon|flood(ing|ed)?|disaster|close[- ]?up of (a )?(man|woman|girl|boy)|nude|naked|accident|funeral|protest|demonstration|police|logo|map|diagram|poster|advert|timetable|signboard|drawing|painting|ukiyo|woodblock|illustration|scan|postcard)\b/i;

// Search results include look-alike scenes from elsewhere (a Taipei 7-Eleven, a Lawson in Hawaii…).
const NOT_JAPAN = /\b(Taipei|Taiwan|Taichung|Kaohsiung|Korea|Seoul|Busan|China|Beijing|Shanghai|Hong Kong|Macau|Singapore|Bangkok|Thailand|Hawaii|Waikiki|Honolulu|California|USA|Costa Mesa|Paris|France|London|Germany|Philippines|Manila|Vietnam|Indonesia|Jakarta|Australia|NSW|Dublin|Ireland|Russia)\b|台北|台灣|台湾|臺灣|韓国|香港|中国/i;

/**
 * One API page (formatversion=2) → candidate pictures that pass every rule, as
 * { file, thumb, page, licence, licenceUrl?, author, width, height, desc }. Rejected ones go to `dropped` with a reason.
 */
export function pagesToCandidates(json, dropped = []) {
  const pages = json?.query?.pages || [];
  const list = Array.isArray(pages) ? pages : Object.values(pages);
  const out = [];
  for (const p of list) {
    const title = p?.title;
    const ii = p?.imageinfo?.[0];
    const why = (r) => dropped.push({ file: title, reason: r });
    if (!title || p.missing != null || !ii) { why('missing'); continue; }
    const md = ii.extmetadata || {};
    const licence = normaliseLicence(md.LicenseShortName?.value);
    if (!isAllowedLicence(licence)) { why(`licence ${md.LicenseShortName?.value ?? '?'}`); continue; }
    if (!/^image\/(jpeg|png)$/.test(ii.mime || '')) { why(`mime ${ii.mime}`); continue; }
    if (!(ii.width >= MIN_WIDTH) || !(ii.width >= ii.height * 1.1) || ii.width > ii.height * 2.4) /* landscape, no panoramas */ { why(`size ${ii.width}x${ii.height}`); continue; }
    const thumb = cleanThumb(ii.thumburl);
    if (!thumb) { why('no thumb'); continue; }
    const restrictions = stripHtml(md.Restrictions?.value);
    if (/personality/i.test(restrictions)) { why('personality rights'); continue; }
    const desc = stripHtml(md.ImageDescription?.value).slice(0, 300);
    const cats = stripHtml(md.Categories?.value);
    if (BAD_WORDS.test(title) || BAD_WORDS.test(desc) || /\b(portrait|nude|logo)/i.test(cats)) { why('content words'); continue; }
    if (NOT_JAPAN.test(title) || NOT_JAPAN.test(desc)) { why('not Japan'); continue; }
    const author = (stripHtml(md.Artist?.value) || stripHtml(md.Credit?.value) || 'Unknown author').slice(0, 120);
    const c = {
      file: title,
      thumb,
      page: ii.descriptionurl || filePageUrl(title),
      licence,
      author,
      width: ii.width,
      height: ii.height,
      desc,
    };
    if (md.LicenseUrl?.value) c.licenceUrl = stripHtml(md.LicenseUrl.value);
    out.push(c);
  }
  return out;
}

/** Default JSON getter (fetch). Node callers can pass their own (e.g. curl through a proxy). */
export async function fetchJson(url) {
  const r = await fetch(url, { headers: { 'Api-User-Agent': 'HanashiNikki/1.0 (personal study app)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  if (j?.error) throw new Error(`API ${j.error.code}`); // e.g. cirrussearch-too-busy-error: try the next source
  return j;
}

/**
 * Find up to `shot.take` verified pictures for one shot (see PICTURE_SHOTS in js/content/ja-pictures.js).
 * Tries shot.files (exact titles), then shot.categories, then shot.search, keeping the first that pass.
 * Returns full PICTURES entries ({ id, file, thumb, page, licence, author, scene, goals, season?, level, hints }).
 */
export async function findShotPictures(shot, { getJson = fetchJson, exclude = new Set(), dropped = [], take } = {}) {
  const want = take ?? shot.take ?? 2;
  const picked = [];
  const seen = new Set(exclude);
  const consider = (cands) => {
    // Prefer bigger, more "scene-like" (wider) images; keep source order otherwise.
    for (const c of cands) {
      if (picked.length >= want) return;
      if (seen.has(c.file)) continue;
      seen.add(c.file);
      picked.push(c);
    }
  };
  const urls = [
    ...(shot.files?.length ? [titlesUrl(shot.files)] : []),
    ...(shot.categories || []).map((c) => categoryUrl(c)),
    ...(shot.search || []).map((q) => searchUrl(q)),
  ];
  for (const url of urls) {
    if (picked.length >= want) break;
    try {
      consider(pagesToCandidates(await getJson(url), dropped));
    } catch (e) {
      dropped.push({ file: url, reason: 'request failed: ' + (e?.message || e) });
    }
  }
  return picked.map((c, i) => toPicture(shot, c, i));
}

export function toPicture(shot, c, i = 0) {
  const p = {
    id: `${shot.id}-${i + 1}`,
    file: c.file,
    thumb: c.thumb,
    page: c.page,
    licence: c.licence,
    author: c.author,
    scene: shot.scene,
    goals: shot.goals.slice(),
    level: shot.level,
    hints: shot.hints.map((h) => ({ ...h })),
  };
  if (shot.season) p.season = shot.season;
  if (c.licenceUrl) p.licenceUrl = c.licenceUrl;
  return p;
}

/** "Photo: Author / CC BY-SA 4.0 / Wikimedia Commons" — the attribution line to show under a picture. */
export function attribution(p) {
  return `Photo: ${p.author || 'Unknown author'} · ${p.licence} · Wikimedia Commons`;
}
