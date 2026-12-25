// exam.js (view) — v8 Wave 3: 模試 Exam practice (#/exam, Learn hub). Pure logic lives in js/exam.js.
//   #/exam          → setup: level N5–N1, section 言語知識 / 読解 / 聴解, length, timer (timed / extra time / untimed),
//                     what's on the device for each section, "Get more questions" (Gemini, cached), past results
//   #/exam/run      → the test: countdown per section with pause, item types as on the JLPT (★ ordering by tapping
//                     pieces into slots), listening via the app voice (Gemini voice with device fallback)
//   #/exam/result   → score, results by item type, wrong items (answer + why); wrong items become review cards
// Gemini items: original, schema-checked (exam.js validateGenerated) and cached in localStorage per level × section.
// Everything works offline with on-device items. All model / content text goes through html`` (escaped).
import { html, raw } from '../util.js';
import * as E from '../exam.js';
import { speak, stopSpeaking, unlockTTS, isTTSAvailable } from '../tts.js';
import { currentLang } from '../lang.js';

const CACHE_KEY = 'hn-exam-cache-v1';
const SEEN_KEY = 'hn-exam-seen-v1';
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
const CROSS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>';
const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';

let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const sfx = (name, app) => { try { SFX?.play(name, { app }); } catch { /* */ } };

/** The running test lives here between #/exam/run and #/exam/result (in memory only). */
let RUN = null;

function ensureCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href$="css/exam.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/exam.css', import.meta.url).href; document.head.appendChild(l);
}

const head = (sub = '') => html`<header class="page-head"><div><p class="eyebrow">模試 · Exam practice${sub ? ` · ${sub}` : ''}</p><h1 lang="ja">模試</h1></div></header>`;

function genErrorMessage(e) {
  switch (e?.code) {
    case 'auth': return 'Gemini rejected the API key. Check it in Settings.';
    case 'rate_limit': return `Gemini’s free-tier limit was reached. Try again ${e.retryAfterSec ? `in about ${Math.ceil(e.retryAfterSec)} s` : 'in a minute'}.`;
    case 'network': return 'Couldn’t reach Gemini. Check your connection and retry.';
    case 'bad_response': return 'Gemini’s questions didn’t pass the app’s checks. Retry — it usually works the second time.';
    case 'aborted': return 'Cancelled.';
    default: return `Couldn’t get questions: ${String(e?.message || 'unknown error').slice(0, 160)}`;
  }
}

async function segmenter() {
  const R = await import('../reading-ai.js');
  return (s) => R.segmentWords(s);
}

export async function render(root, app, param = '') {
  ensureCss();
  if (param === 'run' && RUN && !RUN.done) return renderRun(root, app);
  if ((param === 'result' || param === 'run') && RUN && RUN.done) return renderResult(root, app);
  return renderSetup(root, app);
}

// ---------------------------------------------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------------------------------------------

async function renderSetup(root, app) {
  let alive = true, abort = null;
  const content = await app.loadContent();
  if (!alive) return undefined;
  const lang = currentLang(app);
  const vocab = content?.vocabFor?.(lang) || [], grammar = content?.grammarFor?.(lang) || [];
  const seg = await segmenter();
  const ui = {
    level: E.EXAM_LEVELS.includes(app.settings.examLevel) ? app.settings.examLevel : E.EXAM_LEVELS.includes(app.settings.level) ? app.settings.level : 'N3',
    section: E.SECTIONS[app.settings.examSection] ? app.settings.examSection : 'gengo',
    length: E.LENGTHS[app.settings.examLength] ? app.settings.examLength : 'standard',
    timer: E.TIMER_MODES[app.settings.examTimer] ? app.settings.examTimer : 'timed',
    busy: false, error: null,
  };

  function paint() {
    const cache = lsGet(CACHE_KEY, {});
    const av = E.availability({ vocab, grammar, cache, level: ui.level, segment: seg });
    const noKey = !app.settings.apiKey, offline = isOffline();
    const hist = (Array.isArray(app.settings.examHistory) ? app.settings.examHistory : []).slice().reverse().slice(0, 8);
    const have = av.bank[ui.section] + av.cached[ui.section];
    const listening = ui.section === 'choukai';
    root.innerHTML = String(html`${head()}
      <section class="card ex-setup" aria-labelledby="ex-lv-h">
        <span id="ex-lv-h" class="ls-card-title">Level</span>
        <div class="rd-seg" role="group" aria-label="JLPT level">${E.EXAM_LEVELS.map((l) => html`<button type="button" class="rd-seg-btn" data-level="${l}" aria-pressed="${ui.level === l}">${l}</button>`)}</div>
        <span class="ls-card-title">Section</span>
        <div class="ex-sections" role="group" aria-label="Section">${E.SECTION_IDS.map((s) => html`<button type="button" class="ex-sec" data-section="${s}" aria-pressed="${ui.section === s}">
          <span class="ex-sec-ja" lang="ja">${E.SECTIONS[s].ja}</span><span class="small muted">${E.SECTIONS[s].en}</span>
          <span class="small muted" data-avail="${s}">${av.bank[s]} on-device${av.cached[s] ? ` · ${av.cached[s]} saved from Gemini` : ''}</span></button>`)}</div>
        <span class="ls-card-title">Length</span>
        <div class="rd-seg" role="group" aria-label="Length">${Object.entries(E.LENGTHS).map(([k, v]) => html`<button type="button" class="rd-seg-btn" data-length="${k}" aria-pressed="${ui.length === k}">${v.en}</button>`)}</div>
        <span class="ls-card-title">Timer</span>
        <div class="rd-seg" role="group" aria-label="Timer">${Object.entries(E.TIMER_MODES).map(([k, v]) => html`<button type="button" class="rd-seg-btn" data-timer="${k}" aria-pressed="${ui.timer === k}">${v.en}</button>`)}</div>
        <p class="small muted">The timer can be paused at any time. Untimed and extra time are always available — use whatever you need.</p>
        ${listening && !isTTSAvailable() ? html`<p class="small lsn-err" role="alert">No voice is available on this device, so listening questions can’t be played.</p>` : ''}
        ${have ? '' : html`<p class="small muted" data-none>Nothing on this device for ${ui.level} ${E.SECTIONS[ui.section].short} yet${noKey || offline ? '' : ' — get some questions from Gemini below'}.</p>`}
        <button type="button" class="btn btn-primary btn-wide" data-start ${have ? '' : raw('aria-disabled="true"')}>Start ${E.SECTIONS[ui.section].short} · ${ui.level}</button>
      </section>
      <section class="card ex-gen" aria-labelledby="ex-gen-h">
        <span id="ex-gen-h" class="ls-card-title">More questions</span>
        <p class="small muted">Gemini writes new, original ${ui.level} ${E.SECTIONS[ui.section].short} questions; the app checks each one and saves it on this device, so it works offline afterwards.</p>
        ${ui.busy ? html`<div class="rd-loading" aria-live="polite"><span class="lsn-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="small muted">Gemini is writing questions… (about 20–60 s)</span><button type="button" class="btn btn-ghost btn-small" data-cancel>Cancel</button></div>`
          : html`<button type="button" class="btn btn-secondary btn-wide" data-gen ${noKey || offline ? raw('aria-disabled="true"') : ''}>Get more ${E.SECTIONS[ui.section].short} questions</button>`}
        ${noKey ? html`<p class="small muted">Needs a free Gemini key — <a href="#/settings">add it in Settings</a>.</p>` : offline ? html`<p class="small muted">You’re offline — on-device questions still work.</p>` : ''}
        ${ui.error ? html`<p class="small lsn-err" role="alert">${ui.error}</p>` : ''}
      </section>
      ${hist.length ? html`<section class="card ex-hist" aria-labelledby="ex-h-h"><span id="ex-h-h" class="ls-card-title">Past results</span>
        <ul class="ex-hist-list">${hist.map((h) => html`<li><span lang="ja">${h.level} ${E.SECTIONS[h.section]?.short || ''}</span>
          <span class="ex-hist-score">${h.right}/${h.total} · ${h.pct}%</span>
          <span class="small muted">${new Date(h.at).toLocaleDateString()}${h.timer === 'untimed' ? ' · untimed' : h.overTime ? ' · over time' : ''}</span></li>`)}</ul></section>` : ''}`);
  }

  async function generate() {
    if (ui.busy) return;
    if (!app.settings.apiKey) { app.toast('Add your Gemini key in Settings first.'); return; }
    if (isOffline()) { app.toast('You’re offline.'); return; }
    ui.busy = true; ui.error = null; paint();
    abort = new AbortController();
    try {
      const AI = await import('../ai.js');
      const cache = lsGet(CACHE_KEY, {});
      const avoid = (cache[`${ui.level}:${ui.section}`] || []).map((x) => x.target || x.title || '').filter(Boolean);
      const { system, user } = E.buildGenPrompt({ level: ui.level, section: ui.section, count: ui.section === 'dokkai' ? 6 : 8, avoid });
      const { data } = await AI.generateJson({
        apiKey: app.settings.apiKey, model: app.settings.model, signal: abort.signal, systemInstruction: system, parts: [{ text: user }],
        schema: E.GEN_SCHEMA[ui.section], timeoutMs: 90000, maxOutputTokens: 16384, maxModels: 3, what: 'JLPT-style practice questions',
      });
      let items;
      try { items = E.validateGenerated(data, { section: ui.section, level: ui.level }); } catch (e) { throw new AI.AIError('bad_response', e.message); }
      const next = E.mergeCache(lsGet(CACHE_KEY, {}), ui.level, ui.section, items);
      if (!lsSet(CACHE_KEY, next)) throw new Error('This device’s storage is full.');
      app.toast(`Saved ${items.length} new ${E.SECTIONS[ui.section].short} question${items.length === 1 ? '' : 's'}.`);
      sfx('step', app);
    } catch (e) {
      if (e?.code !== 'aborted') { console.warn('exam generate failed', e?.code || '', e?.message || e); ui.error = genErrorMessage(e); }
    } finally { ui.busy = false; abort = null; }
    if (alive) paint();
  }

  function start() {
    const cache = lsGet(CACHE_KEY, {});
    const seen = lsGet(SEEN_KEY, []);
    const session = E.buildSession({ level: ui.level, section: ui.section, length: ui.length, timer: ui.timer, vocab, grammar, cache, seen, segment: seg });
    if (!session.items.length) { app.toast('No questions for this section on the device yet.'); return; }
    ['examLevel', 'examSection', 'examLength', 'examTimer'].forEach((k, i) => app.setSetting(k, [ui.level, ui.section, ui.length, ui.timer][i]).catch(() => {}));
    RUN = { session, i: 0, answers: [], slots: {}, plays: {}, elapsed: 0, paused: false, timeUp: false, overTime: false, done: false, result: null, cards: 0 };
    unlockTTS();
    app.navigate('#/exam/run');
  }

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.level) { ui.level = b.dataset.level; ui.error = null; paint(); return; }
    if (b.dataset.section) { ui.section = b.dataset.section; ui.error = null; paint(); return; }
    if (b.dataset.length) { ui.length = b.dataset.length; paint(); return; }
    if (b.dataset.timer) { ui.timer = b.dataset.timer; paint(); return; }
    if (b.matches('[data-gen]')) { if (b.getAttribute('aria-disabled') !== 'true') generate(); return; }
    if (b.matches('[data-cancel]')) { abort?.abort(); return; }
    if (b.matches('[data-start]')) { if (b.getAttribute('aria-disabled') !== 'true') start(); }
  });
  const repaint = () => { if (alive && !ui.busy) paint(); };
  const offs = [app.on?.('settings', ({ key } = {}) => { if (key === 'apiKey') repaint(); })].filter(Boolean);
  if (typeof window !== 'undefined') { window.addEventListener('online', repaint); window.addEventListener('offline', repaint); }
  paint();
  return () => {
    alive = false; abort?.abort(); offs.forEach((f) => f?.());
    if (typeof window !== 'undefined') { window.removeEventListener('online', repaint); window.removeEventListener('offline', repaint); }
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------------------------

function sentenceHtml(s) {
  // 【word】 → underlined mark, （　　） → a visible blank
  const parts = String(s || '').split(/(【[^】]*】|（　　）)/);
  return parts.map((p) => (p.startsWith('【') ? html`<span class="ex-mark">${p.slice(1, -1)}</span>` : p === '（　　）' ? html`<span class="ex-blank">（　　）</span>` : html`${p}`));
}

function renderRun(root, app) {
  const R = RUN;
  const S = R.session;
  let alive = true, tick = null, speaking = false;
  const limit = S.limitSec;

  function remaining() { return limit ? limit - R.elapsed : 0; }

  function itemHtml(it, i) {
    const t = E.ITEM_TYPES[it.type];
    const choice = R.answers[i];
    const opts = (labels) => html`<div class="mcq ex-opts" role="radiogroup" aria-label="Answers">${it.options.map((o, j) => html`<button type="button" class="mcq-opt${choice === j ? ' picked' : ''}" role="radio" aria-checked="${choice === j}" data-opt="${j}"><span class="ex-num">${j + 1}</span><span lang="${labels === 'en' ? 'en' : 'ja'}">${o}</span></button>`)}</div>`;
    let body = '';
    if (it.type === 'narabekae') {
      const slots = R.slots[i] || [];
      body = html`<p class="ex-sent ex-nara" lang="ja">${it.before}${[0, 1, 2, 3].map((k) => html`<button type="button" class="ex-slot${k === it.star ? ' star' : ''}${slots[k] != null ? ' filled' : ''}" data-slot="${k}" aria-label="Blank ${k + 1}${k === it.star ? ' (★)' : ''}">${slots[k] != null ? it.options[slots[k]] : k === it.star ? '★' : '＿＿'}</button>`)}${it.after}</p>
        <div class="ex-pieces" role="group" aria-label="Pieces">${it.options.map((o, j) => html`<button type="button" class="ex-piece" data-piece="${j}" ${slots.includes(j) ? 'disabled' : ''} lang="ja"><span class="ex-num">${j + 1}</span>${o}</button>`)}</div>
        <p class="small muted">Tap the pieces in order to fill the blanks. ${slots.length ? html`<button type="button" class="lp-link" data-clear>Clear</button>` : ''}</p>`;
    } else if (it.section === 'choukai') {
      const plays = R.plays[i] || 0;
      body = html`<div class="ex-listen"><button type="button" class="btn btn-primary" data-play ${speaking ? raw('aria-disabled="true"') : ''}>${raw(PLAY)} ${plays ? 'Play again' : 'Play'}</button>
          <span class="small muted">${plays ? `Played ${plays}×` : 'On the real test you hear it once.'}${speaking ? ' · playing…' : ''}</span></div>
        ${it.question && plays ? html`<p class="ex-q" lang="ja">${it.question}</p>` : ''}
        ${it.readOptions && !plays ? '' : opts(it.optionsLang)}`;
    } else if (it.type === 'dokkai') {
      body = html`<details class="ex-passage" open><summary class="small muted">文章 · passage</summary><div lang="ja">${String(it.passage).split(/\n+/).map((p) => html`<p>${p}</p>`)}</div></details>
        <p class="ex-q" lang="ja">${E.DOKKAI_QTYPES[it.qtype] ? html`<span class="rd-qtype">${E.DOKKAI_QTYPES[it.qtype]}</span> ` : ''}${it.prompt}</p>${opts()}`;
    } else if (it.type === 'youhou') {
      body = html`<p class="ex-word" lang="ja">${it.target}</p>${opts()}`;
    } else {
      body = html`<p class="ex-sent" lang="ja">${sentenceHtml(it.sentence)}</p>${opts()}`;
    }
    return html`<section class="card ex-item" aria-labelledby="ex-item-h" data-type="${it.type}">
      <div class="ex-item-head"><span id="ex-item-h" class="ls-card-title"><span lang="ja">${t.ja}</span> · ${t.en}</span><span class="small muted">${i + 1} / ${S.items.length}</span></div>
      <p class="small ex-instr" lang="ja">${t.instr}</p>
      ${body}</section>`;
  }

  function paint() {
    const it = S.items[R.i];
    const answered = R.answers.filter((a) => a != null).length;
    const rem = remaining();
    const warn = limit && rem <= 60 && rem > 0;
    root.innerHTML = String(html`${head(`${S.level} ${E.SECTIONS[S.section].short}`)}
      <div class="ex-bar" role="group" aria-label="Timer">
        <span class="ex-clock${warn ? ' warn' : ''}${R.timeUp ? ' over' : ''}" role="timer" aria-live="off" data-clock>${limit && !R.overTime ? E.clock(Math.max(0, rem)) : `${E.clock(R.elapsed)} elapsed`}</span>
        <span class="small muted">${answered}/${S.items.length} answered</span>
        <button type="button" class="btn btn-ghost btn-small" data-pause aria-pressed="${R.paused}">${R.paused ? 'Resume' : 'Pause'}</button>
      </div>
      ${R.timeUp && !R.overTime ? html`<section class="card nudge ex-timeup" role="alert" data-timeup><p><b>Time’s up.</b> You can finish now, or keep going untimed (your result will say so).</p>
        <div class="rd-done-actions"><button type="button" class="btn btn-primary" data-finish>Finish now</button><button type="button" class="btn btn-secondary" data-keepgoing>Keep going</button></div></section>` : ''}
      ${R.paused ? html`<section class="card ex-paused" data-paused><p><b>Paused.</b> The clock has stopped.</p><button type="button" class="btn btn-primary" data-pause>Resume</button></section>` : itemHtml(it, R.i)}
      <nav class="ex-nav" aria-label="Questions">
        <button type="button" class="btn btn-ghost" data-nav="-1" ${R.i === 0 ? 'disabled' : ''}>‹ Back</button>
        <div class="ex-dots">${S.items.map((x, k) => html`<button type="button" class="ex-dot${k === R.i ? ' cur' : ''}${R.answers[k] != null ? ' done' : ''}" data-go="${k}" aria-label="Question ${k + 1}${R.answers[k] != null ? ', answered' : ''}"></button>`)}</div>
        ${R.i < S.items.length - 1 ? html`<button type="button" class="btn btn-secondary" data-nav="1">Next ›</button>` : html`<button type="button" class="btn btn-primary" data-finish>Finish</button>`}
      </nav>`);
  }

  function updateClock() {
    const el = root.querySelector('[data-clock]');
    const rem = remaining();
    if (el) {
      el.textContent = limit && !R.overTime ? E.clock(Math.max(0, rem)) : `${E.clock(R.elapsed)} elapsed`;
      el.classList.toggle('warn', !!limit && rem <= 60 && rem > 0);
    }
  }

  tick = setInterval(() => {
    if (!alive || R.paused || R.done) return;
    R.elapsed++;
    if (limit && !R.timeUp && R.elapsed >= limit) { R.timeUp = true; sfx('wrong', app); paint(); return; }
    updateClock();
  }, 1000);

  async function play(i) {
    const it = S.items[i];
    if (speaking) return;
    speaking = true; R.plays[i] = (R.plays[i] || 0) + 1; paint();
    unlockTTS();
    try {
      for (const line of E.speechFor(it)) {
        if (!alive || R.i !== i) break;
        const ok = await speak(line, { rate: Number(app.settings.ttsRate) || 0.95 });
        if (ok === false && !isTTSAvailable()) { app.toast('No voice is available on this device.'); break; }
      }
    } catch { /* speak never throws in practice */ }
    speaking = false;
    if (alive) paint();
  }

  async function finish() {
    if (R.done) return;
    R.done = true; clearInterval(tick); stopSpeaking();
    R.result = E.grade(S.items, R.answers);
    // remember what was seen (so the next session prefers fresh items)
    const seen = [...new Set([...lsGet(SEEN_KEY, []), ...S.items.map((x) => x.id)])].slice(-1500);
    lsSet(SEEN_KEY, seen);
    const hist = (Array.isArray(app.settings.examHistory) ? app.settings.examHistory : []).concat(E.historyRecord(S, R.result, { elapsedSec: R.elapsed, overTime: R.overTime || R.timeUp })).slice(-30);
    try { await app.setSetting('examHistory', hist); } catch (e) { console.warn('saving exam history failed', e); }
    // wrong items → review cards
    const specs = R.result.wrong.map(E.examCardSpec).filter(Boolean);
    if (specs.length) {
      try { const made = await app.addLessonCards(specs, `exam:${S.id}`); R.cards = made.length; } catch (e) { console.warn('exam cards failed', e); }
    }
    sfx('complete', app);
    app.navigate('#/exam/result');
  }

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    const it = S.items[R.i];
    if (b.matches('[data-pause]')) { R.paused = !R.paused; if (R.paused) stopSpeaking(); paint(); return; }
    if (b.matches('[data-finish]')) { finish(); return; }
    if (b.matches('[data-keepgoing]')) { R.overTime = true; paint(); return; }
    if (R.paused) return;
    if (b.dataset.opt != null) { R.answers[R.i] = Number(b.dataset.opt); sfx('tap', app); paint(); return; }
    if (b.dataset.piece != null) {
      const slots = (R.slots[R.i] || []).slice();
      if (slots.length >= 4) return;
      slots.push(Number(b.dataset.piece));
      R.slots[R.i] = slots;
      R.answers[R.i] = slots.length === 4 ? E.narabekaeChoice(it, slots) : null;
      sfx('tap', app); paint(); return;
    }
    if (b.dataset.slot != null) {
      const slots = (R.slots[R.i] || []).slice(0, Number(b.dataset.slot));
      R.slots[R.i] = slots; R.answers[R.i] = null; paint(); return;
    }
    if (b.matches('[data-clear]')) { R.slots[R.i] = []; R.answers[R.i] = null; paint(); return; }
    if (b.matches('[data-play]')) { if (b.getAttribute('aria-disabled') !== 'true') play(R.i); return; }
    if (b.dataset.nav) { stopSpeaking(); speaking = false; R.i = Math.min(S.items.length - 1, Math.max(0, R.i + Number(b.dataset.nav))); paint(); root.querySelector('.ex-item')?.scrollIntoView?.({ block: 'start' }); return; }
    if (b.dataset.go != null) { stopSpeaking(); speaking = false; R.i = Number(b.dataset.go); paint(); }
  });
  const onVis = () => { if (typeof document !== 'undefined' && document.hidden && !R.paused && !R.done) { R.paused = true; stopSpeaking(); paint(); } };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  paint();
  return () => {
    alive = false; clearInterval(tick); stopSpeaking();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
    if (!R.done) R.paused = true; // leaving mid-test pauses it; #/exam/run resumes
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Result
// ---------------------------------------------------------------------------------------------------------------

function renderResult(root, app) {
  const R = RUN, S = R.session, res = R.result;
  const pass = E.PASS_LINE[S.level];
  function wrongHtml(it) {
    const correct = it.type === 'narabekae' ? it.full : it.options[it.answer];
    const mine = it.choice != null ? it.options[it.choice] : null;
    return html`<li class="ex-wrong"><span class="small muted"><span lang="ja">${E.ITEM_TYPES[it.type].ja}</span>${it.qtype ? ` · ${E.DOKKAI_QTYPES[it.qtype] || ''}` : ''}</span>
      ${it.type === 'narabekae' ? html`<p lang="ja">${it.before}＿＿＿＿${it.after}</p>` : it.type === 'dokkai' ? html`<p lang="ja">${it.prompt}</p>`
        : it.section === 'choukai' ? html`<p lang="ja" class="ex-script">${(it.script || []).map((l) => html`<span>${l.speaker ? `${l.speaker}：` : ''}${l.text}</span>`)}</p>`
        : it.type === 'youhou' ? html`<p lang="ja"><b>${it.target}</b></p>` : html`<p lang="ja">${sentenceHtml(it.sentence)}</p>`}
      <p class="small"><span class="ex-ok">${raw(CHECK)} <span lang="${it.optionsLang === 'en' ? 'en' : 'ja'}">${correct}</span></span>${mine != null ? html` <span class="ex-bad">${raw(CROSS)} <span lang="${it.optionsLang === 'en' ? 'en' : 'ja'}">${mine}</span></span>` : html` <span class="muted">(no answer)</span>`}</p>
      ${it.why ? html`<p class="small muted">${it.why}</p>` : ''}</li>`;
  }
  root.innerHTML = String(html`${head('Result')}
    <section class="card ex-result" data-result aria-labelledby="ex-res-h">
      <span id="ex-res-h" class="ls-card-title">${S.level} · <span lang="ja">${E.SECTIONS[S.section].ja}</span></span>
      <p class="ex-big" data-score>${res.right} / ${res.total} <span class="muted">· ${res.pct}%</span></p>
      <p class="small muted">${S.timer === 'untimed' ? `Untimed · ${E.clock(R.elapsed)}` : `${E.clock(R.elapsed)} of ${E.clock(S.limitSec)}${R.overTime || R.timeUp ? ' · went over time' : ''}`}${res.unanswered ? ` · ${res.unanswered} unanswered` : ''}.
        For reference, the real ${S.level} pass line is ${pass}/180 overall (≈${Math.round((pass / 180) * 100)}%), with a minimum in each section.</p>
      <table class="ex-table"><caption class="sr-only">Results by question type</caption>
        <thead><tr><th scope="col">Type</th><th scope="col">Right</th><th scope="col">%</th></tr></thead>
        <tbody>${res.byType.map((t) => html`<tr data-bytype="${t.type}"><th scope="row"><span lang="ja">${t.ja}</span> <span class="small muted">${t.en}</span></th><td>${t.right}/${t.total}</td><td>${Math.round((t.right / t.total) * 100)}%</td></tr>`)}
        ${res.byQtype.map((q) => html`<tr class="ex-sub"><th scope="row"><span lang="ja">└ ${q.ja}</span></th><td>${q.right}/${q.total}</td><td>${Math.round((q.right / q.total) * 100)}%</td></tr>`)}</tbody></table>
      <p class="small" data-cards>${R.cards ? `${R.cards} wrong item${R.cards === 1 ? '' : 's'} added to Review as cards.` : res.wrong.length ? 'Wrong items were already in Review.' : 'No mistakes — nothing new for Review.'}</p>
      <div class="rd-done-actions"><a class="btn btn-primary" href="#/exam" data-again>New test</a><a class="btn btn-ghost" href="#/review">Review cards</a></div>
    </section>
    ${res.wrong.length ? html`<section class="card ex-wrongs" aria-labelledby="ex-w-h"><span id="ex-w-h" class="ls-card-title">What you missed</span><ul class="ex-wrong-list">${res.wrong.map(wrongHtml)}</ul></section>` : ''}`);
  return () => {};
}
