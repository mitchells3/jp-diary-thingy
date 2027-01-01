// a11y.js — accessibility layer (v8, Access agent). DOM only at call time; nothing runs at import.
//   initA11y(app)              skip link, live region, display prefs (text size / reduce motion / reading aids),
//                              automatic lang="ja" tagging of rendered Japanese, step/heading announcements,
//                              focus rescue after a view repaints, the Settings → Accessibility card
//   afterRoute(app, view, main, { param, prevView })  document.title + focus the new screen's heading
//   captureFocus(root)         → restore(): put focus back on the "same" control after an innerHTML repaint
//   playPitchMelody('LHHH')    low/high tones per mora (Web Audio)
import { activeLang } from './lang.js';
import { announce, screenTitle, splitJapanese, hasJapanese, isMostlyJapanese, japaneseRatio, describePitch, html, raw } from './util.js';

export { announce };
export const TEXT_SIZES = [100, 115, 130, 150];

// ---------------------------------------------------------------------------------------------------------------
// Display preferences (root classes)
// ---------------------------------------------------------------------------------------------------------------
export function applyPrefs(app) {
  if (typeof document === 'undefined') return;
  const s = app?.settings || {};
  const de = document.documentElement;
  const size = TEXT_SIZES.includes(Number(s.textSize)) ? Number(s.textSize) : 100;
  for (const n of TEXT_SIZES) de.classList.toggle(`ts-${n}`, n === size && n !== 100);
  de.classList.toggle('reduce-motion', !!s.reduceMotion);
  de.classList.toggle('a11y-dyslexia', !!s.dyslexiaFont);
  de.classList.toggle('read-spaces', !!s.readSpaces);
}

// ---------------------------------------------------------------------------------------------------------------
// lang tagging — Japanese that views render (model / user text) gets lang="ja" so screen readers switch voice
// ---------------------------------------------------------------------------------------------------------------
const SKIP_SEL = 'script, style, svg, textarea, input, select, option, code, pre, [contenteditable="true"], .sr-only, [data-no-lang]';
/** Swap a text node for its tagged pieces. In a flex / grid box they stay one item, so a sentence never breaks apart. */
function swapText(n, p, frag) {
  if (/flex|grid/.test(getComputedStyle(p).display)) { const w = document.createElement('span'); w.append(frag); n.replaceWith(w); } else n.replaceWith(frag);
}
const BIG = new Set(['BODY', 'MAIN', 'HTML']);
const effLang = (el) => (el.closest('[lang]')?.getAttribute('lang') || 'en').toLowerCase();

/** Tag every Japanese text run under `root` (idempotent). Returns how many nodes changed. */
export function tagLanguage(root) {
  if (!root || typeof document === 'undefined') return 0;
  const start = root.nodeType === 3 ? root.parentElement : root;
  if (!start || start.closest?.(SKIP_SEL)) return 0;
  const walker = document.createTreeWalker(start, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  let changed = 0;
  for (const n of nodes) {
    const p = n.parentElement;
    if (!p || !n.data.trim() || p.closest(SKIP_SEL)) continue;
    const lang = effLang(p);
    if (!hasJapanese(n.data) && KO_RE.test(n.data)) { changed += tagKorean(n, p, lang); continue; } // v8 Korean track
    if (hasJapanese(n.data)) {
      if (lang.startsWith('ja')) continue;
      // a small element that is mostly Japanese → mark the element; mixed text → wrap just the Japanese runs
      if (!BIG.has(p.tagName) && p.textContent.length < 600 && isMostlyJapanese(p.textContent) && !p.hasAttribute('lang')) {
        p.setAttribute('lang', 'ja'); changed++; continue;
      }
      const parts = splitJapanese(n.data);
      if (!parts.some((x) => x.ja)) continue;
      const frag = document.createDocumentFragment();
      for (const x of parts) {
        if (!x.ja) { frag.appendChild(document.createTextNode(x.text)); continue; }
        const sp = document.createElement('span');
        sp.setAttribute('lang', 'ja'); sp.dataset.autoJa = '';
        sp.textContent = x.text;
        frag.appendChild(sp);
      }
      swapText(n, p, frag); changed++;
    } else if (lang.startsWith('ja') && !p.hasAttribute('lang') && /[A-Za-z]{4,}/.test(n.data)
      && japaneseRatio(p.textContent) < 0.15 && /[A-Za-z]{4,}/.test(p.textContent)) {
      p.setAttribute('lang', 'en'); changed++; // English inside a Japanese block (e.g. a gloss in a card)
    }
  }
  return changed;
}

// v8 Korean: Hangul gets lang="ko" (also inside containers that views mark lang="ja"), so screen readers and
// the browser pick a Korean voice / font. Japanese pages never contain Hangul, so their tagging is unchanged.
const KO_CH = '\\uac00-\\ud7a3\\u3131-\\u318e';
const KO_RE = new RegExp(`[${KO_CH}]`);
const KO_RUN = new RegExp(`[${KO_CH}](?:[${KO_CH}\\s\\d,.?!~·…'"’()-]*[${KO_CH}])?[.?!~]*`, 'g');
function koRatio(t) {
  let ko = 0, lat = 0;
  for (const ch of String(t)) { if (KO_RE.test(ch)) ko++; else if (/[A-Za-z]/.test(ch)) lat++; }
  return ko + lat ? ko / (ko + lat) : 0;
}
function tagKorean(n, p, lang) {
  if (lang.startsWith('ko')) return 0;
  const own = p.getAttribute('lang');
  if (!BIG.has(p.tagName) && p.textContent.length < 600 && koRatio(p.textContent) >= 0.6 && (!own || own === 'ja')) { p.setAttribute('lang', 'ko'); return 1; }
  const s = n.data; let i = 0; const frag = document.createDocumentFragment(); let any = false;
  for (const m of s.matchAll(KO_RUN)) {
    if (m.index > i) frag.appendChild(document.createTextNode(s.slice(i, m.index)));
    const sp = document.createElement('span'); sp.setAttribute('lang', 'ko'); sp.dataset.autoKo = ''; sp.textContent = m[0];
    frag.appendChild(sp); any = true; i = m.index + m[0].length;
  }
  if (!any) return 0;
  if (i < s.length) frag.appendChild(document.createTextNode(s.slice(i)));
  swapText(n, p, frag);
  return 1;
}

/** A div/span with aria-label but no role: the label is ignored (axe aria-prohibited-attr) → role="img" when it holds no controls. */
function fixBareLabels(root) {
  const els = root.querySelectorAll?.('div[aria-label]:not([role]), span[aria-label]:not([role])') || [];
  for (const el of els) if (!el.querySelector('a, button, input, select, textarea, [tabindex]')) el.setAttribute('role', 'img');
}

/** Transcript lines whose words are separate buttons: one group named by the whole line, so it reads as a sentence. */
function labelWordLines(root) {
  for (const p of root.querySelectorAll?.('.lsn-ja, .rd-p') || []) {
    if (!p.querySelector('button')) continue;
    const text = p.textContent.replace(/\s+/g, ' ').trim();
    if (p.getAttribute('aria-label') === text) continue;
    p.setAttribute('role', 'group');
    p.setAttribute('aria-label', text);
    if (!p.hasAttribute('lang')) p.setAttribute('lang', KO_RE.test(text) ? 'ko' : 'ja');
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Focus helpers
// ---------------------------------------------------------------------------------------------------------------
function focusKey(el) {
  if (!el || el === document.body) return null;
  const attrs = [...el.attributes].filter((a) => a.name.startsWith('data-') && !a.name.startsWith('data-auto')).map((a) => [a.name, a.value]);
  return { tag: el.tagName, attrs, id: el.id || '' };
}
function findByKey(root, k) {
  if (!k || !root) return null;
  if (k.id) { const e = root.querySelector(`#${CSS.escape(k.id)}`); if (e) return e; }
  if (!k.attrs.length) return null;
  const sel = k.tag.toLowerCase() + k.attrs.map(([n, v]) => `[${n}="${CSS.escape(v)}"]`).join('');
  try { return root.querySelector(sel) || root.querySelector(k.tag.toLowerCase() + `[${k.attrs[0][0]}]`); } catch { return null; }
}
const isUsable = (el) => el && el.isConnected && !el.disabled && !el.closest('[hidden]');

/** Call before replacing a container's HTML; call the returned function after. Restores focus when it was inside. */
export function captureFocus(root, fallbackSel = '') {
  if (typeof document === 'undefined' || !root) return () => {};
  const a = document.activeElement;
  if (!a || a === document.body || !root.contains(a)) return () => {};
  const k = focusKey(a);
  return () => {
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.isConnected) return;
    const el = findByKey(document, k);
    const target = isUsable(el) ? el : (fallbackSel ? document.querySelector(fallbackSel) : null);
    if (isUsable(target)) target.focus({ preventScroll: true });
  };
}

function focusHeading(main) {
  const h = main?.querySelector('h1') || main?.querySelector('h2');
  const t = h || main;
  if (!t) return false;
  if (!t.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) t.setAttribute('tabindex', '-1');
  t.focus({ preventScroll: true });
  return !!h;
}

// ---------------------------------------------------------------------------------------------------------------
// Route hook: title + focus
// ---------------------------------------------------------------------------------------------------------------
const VIEW_NAMES = {
  today: 'Today', practice: 'Practice', calendar: 'Calendar', entry: 'Diary entry', review: 'Review', targets: 'Targets',
  mistakes: 'Mistakes', trends: 'Trends', lessons: 'Lessons', listen: 'Listen', settings: 'Settings', setup: 'Check my setup',
  sounds: 'Sounds', hangul: 'Hangul', report: 'Weekly report', welcome: 'Welcome', help: 'Help', search: 'Search',
};
const SUB_NAMES = {
  practice: () => 'Practice session',
  lessons: (p) => (/^grammar/.test(p) ? 'Grammar lesson' : /^words/.test(p) ? 'Word lesson' : /^settings/.test(p) ? 'Lesson settings' : /^mixed/.test(p) ? 'Mixed review' : 'Lessons'),
  listen: (p) => (/^songs\/pl/.test(p) ? 'Playlist' : /^songs\/./.test(p) ? 'Song' : /^songs/.test(p) ? 'Songs' : /^read\/./.test(p) ? 'Reading' : /^read/.test(p) ? 'Read'
    : /^pictures/.test(p) ? 'Picture talk' : 'Listening clip'),
  sounds: () => 'Sound drill',
};
export function screenName(view, param) {
  if (param && SUB_NAMES[view]) return SUB_NAMES[view](String(param));
  return VIEW_NAMES[view] || 'Hanashi Nikki';
}

let state = { view: null, routeId: 0, step: null, h1: null, lastFocus: null, settled: false };

export function afterRoute(app, view, main, { param, prevView, first = false } = {}) {
  if (typeof document === 'undefined') return;
  const name = screenName(view, param);
  document.title = screenTitle(name);
  const id = ++state.routeId;
  state = { ...state, view, step: null, h1: null, lastFocus: null, settled: false, main };
  const done = () => { if (id === state.routeId) { state.step = stepText(main); state.h1 = h1Text(main); state.settled = true; } };
  // The view may still be painting (async loads): wait briefly for its heading, then focus it — unless the
  // learner has already moved focus somewhere on purpose.
  const t0 = Date.now();
  const tryFocus = () => {
    if (id !== state.routeId || !main.isConnected) return;
    const a = document.activeElement;
    const free = !a || a === document.body || a === main || !a.isConnected;
    if (!free) { done(); return; }
    if (main.querySelector('h1') || Date.now() - t0 > 1500) {
      if (!first) focusHeading(main);
      done();
      return;
    }
    setTimeout(tryFocus, 60);
  };
  tryFocus();
  if (prevView === 'welcome' && view !== 'welcome' && app && !app.settings.soundAsked) setTimeout(() => askSound(app), 400);
}

// ---------------------------------------------------------------------------------------------------------------
// Live: step changes / review done / repaint focus rescue / lang tagging (one MutationObserver)
// ---------------------------------------------------------------------------------------------------------------
const stepText = (main) => main?.querySelector('[data-lp-step]')?.textContent.replace(/\s+/g, ' ').trim() || null;
const h1Text = (main) => main?.querySelector('h1')?.textContent.replace(/\s+/g, ' ').trim() || null;

function checkChanges() {
  const main = state.main;
  if (!main || !main.isConnected || !state.settled) return;
  const step = stepText(main), h1 = h1Text(main);
  let msg = '';
  if (step && step !== state.step) {
    msg = state.step && /ready/i.test(state.step) && /^Step/i.test(step) ? `Clip ready. ${step}` : step;
    if (h1 && h1 !== state.h1) msg += `. ${h1}`;
  } else if (h1 && h1 !== state.h1 && state.h1) {
    if (state.view === 'review' && /おつかれ/.test(h1)) {
      const n = main.querySelector('.due-num')?.textContent.trim();
      msg = `Review session done${n ? ` — ${n} reviewed` : ''}. ${h1}`;
    } else msg = h1;
  }
  state.step = step; state.h1 = h1;
  if (msg) announce(msg);
  // focus rescue: focus was in the view and its element vanished in a repaint
  const a = document.activeElement;
  if ((!a || a === document.body) && state.lastFocus && !state.lastFocus.el.isConnected) {
    const el = findByKey(main, state.lastFocus.key);
    if (isUsable(el)) el.focus({ preventScroll: true });
    else if (msg) focusHeading(main);
    state.lastFocus = null;
  }
}

let pending = new Set(), scheduled = false, observer = null;
function flush() {
  scheduled = false;
  const roots = [...pending]; pending = new Set();
  if (observer) observer.disconnect();
  try {
    for (const r of roots) if (r.isConnected) { tagLanguage(r); if (r.nodeType === 1) { const up = r.parentElement || r; labelWordLines(r.closest?.('.lsn-ja, .rd-p')?.parentElement || up); fixBareLabels(up); } }
    checkChanges();
    if (state.view === 'settings' && appRef && state.main?.isConnected) mountSettings(appRef, state.main);
  } catch (e) { console.warn('a11y pass failed', e); }
  observe();
}
function schedule(node) {
  pending.add(node);
  if (!scheduled) { scheduled = true; (typeof requestAnimationFrame === 'function' && document.visibilityState === 'visible' ? requestAnimationFrame : (f) => setTimeout(f, 16))(flush); }
}
function observe() {
  observer?.observe(document.body, { childList: true, subtree: true, characterData: true });
}

// ---------------------------------------------------------------------------------------------------------------
// First run: "Sound effects on?"
// ---------------------------------------------------------------------------------------------------------------
export function askSound(app) {
  if (typeof document === 'undefined' || document.querySelector('[data-soundask]')) return;
  const host = document.getElementById('toasts') || document.body;
  const el = document.createElement('div');
  el.className = 'toast a11y-soundask';
  el.dataset.soundask = '';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Sound effects');
  el.innerHTML = '<span>Sound effects on? (little sounds for right answers and finished steps)</span>'
    + '<button type="button" class="toast-action" data-sfx-on>On</button><button type="button" class="toast-action" data-sfx-off>Off</button>';
  el.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const on = b.hasAttribute('data-sfx-on');
    el.remove();
    try { await app.setSetting('sfx', on); await app.setSetting('soundAsked', true); } catch { /* */ }
    announce(on ? 'Sound effects on.' : 'Sound effects off. You can change this in Settings.');
  });
  host.appendChild(el);
  announce('Sound effects on? Choose On or Off — the buttons are at the bottom of the screen.');
}

// ---------------------------------------------------------------------------------------------------------------
// Settings → Accessibility (added to the Settings screen; settings.js is another agent's file)
// ---------------------------------------------------------------------------------------------------------------
function settingsCard(app) {
  const s = app.settings;
  const size = TEXT_SIZES.includes(Number(s.textSize)) ? Number(s.textSize) : 100;
  const chk = (key, label, desc, on) => html`<label class="a11y-row"><input type="checkbox" data-a11y-key="${key}" ${on ? raw('checked') : ''}>
    <span><b>${label}</b>${desc ? html`<span class="small muted">${desc}</span>` : ''}</span></label>`;
  return html`<h2 class="card-title" id="a11y-h">Accessibility</h2>
    <span class="small muted" id="a11y-size-l">Text size</span>
    <div class="seg a11y-seg" role="radiogroup" aria-labelledby="a11y-size-l">${TEXT_SIZES.map((n) => html`<button type="button" role="radio" class="seg-btn${n === size ? ' on' : ''}" aria-checked="${String(n === size)}" data-a11y-size="${n}">${n}%</button>`)}</div>
    ${chk('reduceMotion', 'Reduce motion', 'Turns off animations in the app (your phone’s own setting is followed too).', !!s.reduceMotion)}
    ${chk('listenAutoplay', 'Auto-play listening cards', 'In Review, play each listening card’s sentence as soon as it appears.', s.listenAutoplay !== false)}
    ${chk('dyslexiaFont', 'Easier reading spacing', 'More space between letters, words and lines.', !!s.dyslexiaFont)}
    ${chk('readSpaces', activeLang() === 'ko' ? 'Spaces between words in Read' : 'Spaces between words in Read (分かち書き)', 'Graded reading shows a small gap between words.', !!s.readSpaces)}
    <p class="small muted">Sound effects can be turned on or off under Sound above.</p>`;
}
function mountSettings(app, main) {
  if (!main || main.querySelector('[data-a11y-settings]')) return;
  const anchor = main.querySelector('[data-sound-card]') || main.querySelector('#set-data');
  if (!anchor && !main.querySelector('.card')) return; // settings not painted yet
  const sec = document.createElement('section');
  sec.className = 'card a11y-card';
  sec.id = 'set-a11y';
  sec.dataset.a11ySettings = '';
  sec.setAttribute('aria-labelledby', 'a11y-h');
  sec.innerHTML = String(settingsCard(app));
  if (anchor?.matches('[data-sound-card]')) anchor.after(sec);
  else if (anchor) anchor.before(sec);
  else main.appendChild(sec);
  tagLanguage(sec);
  sec.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-a11y-size]');
    if (!b) return;
    await app.setSetting('textSize', Number(b.dataset.a11ySize));
    const restore = captureFocus(sec);
    sec.innerHTML = String(settingsCard(app));
    tagLanguage(sec);
    restore();
    announce(`Text size ${b.dataset.a11ySize}%`);
  });
  sec.addEventListener('change', async (ev) => {
    const i = ev.target.closest('[data-a11y-key]');
    if (i) await app.setSetting(i.dataset.a11yKey, i.checked);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Pitch melody
// ---------------------------------------------------------------------------------------------------------------
let ctx = null;
export function playPitchMelody(pattern, { lowHz = 196, highHz = 294, mora = 0.24 } = {}) {
  const d = describePitch(pattern);
  if (!d || typeof window === 'undefined') return 0;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return 0;
  try { ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume(); } catch { return 0; }
  const t0 = ctx.currentTime + 0.05;
  [...d.pattern].forEach((c, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = c === 'H' ? highHz : lowHz;
    const s = t0 + i * mora, e = s + mora * 0.86;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.25, s + 0.02);
    g.gain.setValueAtTime(0.25, e - 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, e);
    o.connect(g).connect(ctx.destination);
    o.start(s); o.stop(e + 0.02);
  });
  return d.pattern.length * mora;
}

// ---------------------------------------------------------------------------------------------------------------
// init
// ---------------------------------------------------------------------------------------------------------------
let inited = false, appRef = null;
export function initA11y(app) {
  if (inited || typeof document === 'undefined') return;
  inited = true; appRef = app;
  applyPrefs(app);
  app.on?.('settings', () => applyPrefs(app));
  announce(''); // create the live region early so the first message is read
  if (!document.querySelector('.skip-link')) {
    const a = document.createElement('a');
    a.className = 'skip-link'; a.href = '#view'; a.textContent = 'Skip to main content';
    a.addEventListener('click', (ev) => { ev.preventDefault(); focusHeading(document.getElementById('view')); });
    document.body.prepend(a);
  }
  document.addEventListener('focusin', (ev) => {
    const main = state.main;
    if (main && main.contains(ev.target) && ev.target !== main) state.lastFocus = { el: ev.target, key: focusKey(ev.target) };
  });
  observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') schedule(m.target);
      else for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) schedule(n);
    }
  });
  observe();
  schedule(document.body);
}
