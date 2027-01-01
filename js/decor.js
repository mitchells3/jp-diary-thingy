// decor.js — small "paper diary" touches: hanko stamps, seasonal petals, a seasonal mark in the header.
//
//   import('./decor.js').then((d) => d.stamp(null, 'complete', { app })).catch(() => {});   // 完 seal + soft thud
//   import('./decor.js').then((d) => d.celebrate({ app })).catch(() => {});                  // 継 seal + petals (streak milestone)
//
// Rules: decorative only (aria-hidden, pointer-events: none, never blocks a tap), CSS/SVG only, removed from the DOM
// when done. prefers-reduced-motion → stamps appear without movement and no petals fall. Nothing while recording.
// Never throws: every export swallows its own errors. Works without the DOM (Node tests) — it just does nothing.

import { activeLang } from './lang.js';
export const STAMP_KANJI = { done: '済', complete: '完', good: '良', celebrate: '祝', streak: '継' };
/** Korean mode stamps Hangul (참 as in 참 잘했어요). */
const STAMP_HANGUL = { done: '끝', complete: '완', good: '참', celebrate: '축', streak: '연' };
const stampChar = (k) => (activeLang() === 'ko' ? STAMP_HANGUL : STAMP_KANJI)[k];
const STAMP_LABEL = { done: 'Done', complete: 'Complete', good: 'Well done', celebrate: 'Celebrate', streak: 'Streak' };

// ---------- seasons (pure) ----------
/** -> 'newyear' (Dec 28 – Jan 7) | 'spring' (Mar–May) | 'summer' (Jun–Aug) | 'autumn' (Sep–Nov) | 'winter' */
export function seasonOf(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const m = d.getMonth() + 1, day = d.getDate();
  if ((m === 12 && day >= 28) || (m === 1 && day <= 7)) return 'newyear';
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}
export const SEASON_INFO = {
  newyear: { ja: '新春', en: 'New Year', petal: 'plum' },
  spring: { ja: '桜', en: 'Spring', petal: 'sakura' },
  summer: { ja: '紫陽花', en: 'Summer', petal: 'ajisai' },
  autumn: { ja: '紅葉', en: 'Autumn', petal: 'momiji' },
  winter: { ja: '雪', en: 'Winter', petal: 'snow' },
};
/** The New Year greeting on Jan 1–7, else null. */
export function newYearGreeting(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return d.getMonth() === 0 && d.getDate() <= 7 ? '明けましておめでとう' : null;
}

// ---------- SVG bits (static strings) ----------
const SEASON_MARK = {
  // tiny marks for the header brand corner (14×14), filled with currentColor via CSS colour per season
  spring: '<path d="M12 3.2c1.4 1.4 1.7 3.3.9 5.2.4-.7.9-1.1 1.6-1.1 2.1.1 3.8 1.2 4.6 3.1-1.9.8-3.9.6-5.4-.6.9 1.4.9 3.3-.1 5-1.3-1.5-1.6-3.5-.9-5.2-.5 1.6-2 2.7-4 2.9.1-2.1 1.3-3.8 3.3-4.4-1.7.2-3.5-.5-4.6-2 1.8-1 3.8-.9 5.2.2C11 6.7 11 4.7 12 3.2z"/>',
  summer: '<circle cx="9" cy="9" r="3"/><circle cx="15" cy="9" r="3"/><circle cx="9" cy="15" r="3"/><circle cx="15" cy="15" r="3"/>',
  autumn: '<path d="M12 2.5l1.6 4 3.3-1.8-.8 4.1 4.1-.5-2.6 3.3 2.9 1.4-4 1.4.9 2.4-3.4-.7L12 21.5l-2-5.4-3.4.7.9-2.4-4-1.4 2.9-1.4-2.6-3.3 4.1.5-.8-4.1 3.3 1.8z"/>',
  winter: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  newyear: '<circle cx="12" cy="6.3" r="3.3"/><circle cx="17.4" cy="10.2" r="3.3"/><circle cx="15.4" cy="16.6" r="3.3"/><circle cx="8.6" cy="16.6" r="3.3"/><circle cx="6.6" cy="10.2" r="3.3"/>',
};
const PETAL_SVG = {
  sakura: '<path d="M12 21c-3.6 0-6.5-2.7-6.5-6.3C5.5 10.5 8.6 6 10.6 3.2L12 5.4l1.4-2.2c2 2.8 5.1 7.3 5.1 11.5 0 3.6-2.9 6.3-6.5 6.3z"/>',
  momiji: SEASON_MARK.autumn,
  snow: '<circle cx="12" cy="12" r="7"/>',
  plum: SEASON_MARK.newyear,
  ajisai: SEASON_MARK.summer,
};

function sealSvg(kanji, shape) {
  // Ink gaps (mask) make it read as a real hanko print, not a flat badge.
  const id = `dk${Math.random().toString(36).slice(2, 8)}`;
  const holes = [[22, 30, 2.2], [70, 26, 1.6], [78, 62, 2.4], [30, 76, 1.8], [52, 84, 1.4], [16, 56, 1.2], [60, 14, 1.1], [84, 44, 1.3]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('');
  const frame = shape === 'square'
    ? '<rect x="8" y="8" width="84" height="84" rx="9" fill="none" stroke="currentColor" stroke-width="6"/><rect x="15.5" y="15.5" width="69" height="69" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/>'
    : '<circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="50" cy="50" r="34.5" fill="none" stroke="currentColor" stroke-width="1.6"/>';
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false">
    <defs><mask id="${id}"><rect width="100" height="100" fill="#fff"/>${holes}</mask></defs>
    <g mask="url(#${id})">${frame}<text x="50" y="52" text-anchor="middle" dominant-baseline="central" fill="currentColor"
      font-family="'Hiragino Mincho ProN','Noto Serif JP','Noto Serif CJK JP','Yu Mincho',serif" font-weight="700" font-size="46">${kanji}</text></g></svg>`;
}

// ---------- environment ----------
const hasDom = () => typeof document !== 'undefined' && !!document.body;
function reducedMotion() {
  try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}
function recordingNow(app) {
  try { return !!(app?.isRecording || document.body.classList.contains('recording')); } catch { return false; }
}
let boundApp = null;
let dateOverride = null;
const today = () => (dateOverride ? new Date(dateOverride) : new Date());
function playSfx(name, app) {
  import('./sfx.js').then((m) => m.play(name, { app: app || boundApp || undefined })).catch(() => {});
}

// ---------- stamp ----------
/**
 * Press a hanko seal. target: an element (the seal lands near its top-right corner while it's on screen) or null
 * (top-right of the screen, below the header). kind: done|complete|good|celebrate|streak or any single kanji.
 * opts: { app, delay ms (default 0), sound (default true), shape 'round'|'square', hold ms (default 1500) }.
 * -> the seal element (or null). The seal removes itself.
 */
export function stamp(target, kind = 'done', opts = {}) {
  try {
    if (!hasDom()) return null;
    const app = opts.app || boundApp;
    if (opts.app) boundApp = opts.app;
    if (recordingNow(app)) return null;
    const kanji = stampChar(kind) || (typeof kind === 'string' && kind.length <= 2 ? kind : STAMP_KANJI.done);
    const shape = opts.shape || (kind === 'streak' || kind === 'celebrate' ? 'square' : 'round');
    const el = document.createElement('div');
    el.className = `decor-stamp decor-stamp-${shape}`;
    el.setAttribute('aria-hidden', 'true');
    el.dataset.kind = STAMP_LABEL[kind] ? kind : 'custom';
    el.style.setProperty('--tilt', `${(-12 + Math.random() * 8).toFixed(1)}deg`);
    el.innerHTML = sealSvg(kanji, shape);
    // where: near the target's top-right if it's visible, else below the header
    let top = 76, right = 18;
    const t = typeof target === 'string' ? document.querySelector(target) : target;
    if (t && typeof t.getBoundingClientRect === 'function') {
      const r = t.getBoundingClientRect();
      const vw = window.innerWidth || 375, vh = window.innerHeight || 667;
      if (r.bottom > 80 && r.top < vh - 120 && r.width > 120) {
        top = Math.max(64, Math.min(vh - 180, r.top + 8));
        right = Math.max(10, Math.min(vw - 110, vw - r.right + 10));
      }
    }
    el.style.top = `${Math.round(top)}px`;
    el.style.right = `${Math.round(right)}px`;
    const delay = Math.max(0, Number(opts.delay) || 0);
    const hold = Math.max(400, Number(opts.hold) || 1500);
    const still = reducedMotion();
    setTimeout(() => {
      try {
        if (recordingNow(app)) return;
        if (still) el.classList.add('still');
        document.body.appendChild(el);
        if (opts.sound !== false) playSfx('stamp', app);
        setTimeout(() => { el.classList.add('out'); }, hold);
        setTimeout(() => { el.remove(); }, hold + (still ? 50 : 650));
      } catch { /* */ }
    }, delay);
    return el;
  } catch { return null; }
}

// ---------- petals ----------
let petalsLive = null;
/**
 * A short, light fall of seasonal petals (sakura / hydrangea / momiji / snow / plum by date). No-op with reduced
 * motion, while recording, or while a fall is already running. opts: { count (6–18, default 12), season }.
 */
export function petals(opts = {}) {
  try {
    if (!hasDom() || reducedMotion() || petalsLive || recordingNow(opts.app || boundApp)) return null;
    const season = SEASON_INFO[opts.season] ? opts.season : seasonOf(today());
    const kind = SEASON_INFO[season].petal;
    const n = Math.max(6, Math.min(18, Number(opts.count) || 12));
    const box = document.createElement('div');
    box.className = `decor-petals dp-${kind}`;
    box.setAttribute('aria-hidden', 'true');
    let html = '';
    let longest = 0;
    for (let i = 0; i < n; i++) { // each petal: its own column, speed, drift and spin (CSS vars), transform-only animation
      const x = (i + 0.2 + Math.random() * 0.6) / n * 100;
      const dur = 2.6 + Math.random() * 1.4, delay = Math.random() * 0.9;
      longest = Math.max(longest, dur + delay);
      const size = (kind === 'snow' ? 7 : 11) + Math.random() * 7;
      html += `<i style="left:${x.toFixed(1)}%;width:${size.toFixed(0)}px;height:${size.toFixed(0)}px;animation-duration:${dur.toFixed(2)}s;animation-delay:${delay.toFixed(2)}s;--dx:${(-40 + Math.random() * 80).toFixed(0)}px;--rot:${(Math.random() * 540 - 270).toFixed(0)}deg"><svg viewBox="0 0 24 24" width="100%" height="100%">${PETAL_SVG[kind]}</svg></i>`;
    }
    box.innerHTML = html;
    document.body.appendChild(box);
    petalsLive = box;
    setTimeout(() => { box.remove(); if (petalsLive === box) petalsLive = null; }, (longest + 0.3) * 1000);
    return box;
  } catch { return null; }
}

/** Streak milestone / big finish: 継 (or given kind) seal + petals. opts: { app, kind, delay } */
export function celebrate(opts = {}) {
  try {
    stamp(null, opts.kind || 'streak', { app: opts.app, delay: opts.delay ?? 0 });
    setTimeout(() => petals({ app: opts.app }), (opts.delay ?? 0) + 150);
  } catch { /* */ }
}

// ---------- seasonal accent ----------
function applySeason() {
  if (!hasDom()) return;
  const season = seasonOf(today());
  document.documentElement.dataset.season = season;
  const brand = document.querySelector('[data-brand]');
  if (!brand) return false;
  let mark = brand.querySelector('.brand-season');
  if (!mark) {
    mark = document.createElement('span');
    mark.className = 'brand-season';
    mark.setAttribute('aria-hidden', 'true');
    brand.appendChild(mark);
  }
  if (mark.dataset.season !== season) {
    mark.dataset.season = season;
    mark.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor">${SEASON_MARK[season]}</svg>`;
  }
  brand.title = activeLang() === 'ko' ? SEASON_INFO[season].en : `${SEASON_INFO[season].ja} · ${SEASON_INFO[season].en}`;
  return true;
}
function maybeGreet(app) {
  const g = newYearGreeting(today());
  if (!g) return;
  const key = `hn-ny-${today().getFullYear()}`;
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { return; }
  setTimeout(() => {
    try { app?.toast?.(`${g}！ Happy New Year — 今年もよろしく。`); stamp(null, 'celebrate', { app }); petals({ app, season: 'newyear' }); } catch { /* */ }
  }, 900);
}

/** Called once at boot (app.js). Adds the seasonal mark to the 話 logo, re-checks on return to the app. */
export function init(app, opts = {}) {
  try {
    if (app) boundApp = app;
    if (opts.date) dateOverride = opts.date;
    if (!hasDom()) return;
    if (!applySeason()) setTimeout(applySeason, 500);
    maybeGreet(app);
    if (!init.bound) {
      init.bound = true;
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { applySeason(); maybeGreet(boundApp); } });
    }
  } catch { /* */ }
}

/** Tests only. */
export function _setDateForTests(d) { dateOverride = d || null; }
