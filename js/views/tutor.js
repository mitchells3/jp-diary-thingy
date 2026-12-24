// js/views/tutor.js — "Ask why?" tutor sheet + shared correction widgets (Feedback agent, v7).
// The sheet is its own <dialog> on <body>, so a view repainting underneath never closes it.
// Threads are stored additively on the record: entry.tutor[key] / session.tutor[key] = TutorThread
//   TutorThread = { key, original, corrected, explanation, type, turns:[{ q, ask, a, examples:[{ja,en,note}], at, model }], updatedAt }
// Owner-less callers (e.g. a lesson) keep the thread in memory for this app session.
// All model text goes through html`` (auto-escaped). js/tutor-ai.js is imported lazily (it needs the real ai.js).
import { html, raw } from '../util.js';
import { icons } from './icons.js';
import { chunkDiff, inferSeverity, SEVERITY_LABEL, threadKey } from '../feedback.js';
import { speak, stopSpeaking, isTTSAvailable } from '../tts.js';
import { offlineHtml } from './offline.js'; // v8 (Daily-fixes): offline note in the sheet

export const MAX_TURNS = 6; // mirrors tutor-ai.js TUTOR_MAX_TURNS (that module loads lazily)
const CHIPS = [
  ['why', 'Why is mine wrong?'], ['ever', 'Is mine ever OK?'], ['casual', 'More casual?'], ['polite', 'More polite?'], ['example', 'Another example'],
];

// ---------- styles (css/feedback.css; linked here so the views work before index.html lists it) ----------
function ensureStyles() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('link[data-feedback-css], link[href$="css/feedback.css"]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = new URL('../../css/feedback.css', import.meta.url).href;
  l.dataset.feedbackCss = '';
  document.head.append(l);
}
ensureStyles();

// ---------- shared widgets ----------
/** Two-row diff (✕ you said / ○ better) with readable chunks. Same classes as the old diffView. */
export function diffRows(a, b) {
  const segs = chunkDiff(a, b);
  const before = segs.map((s) => (s.type === 'same' ? html`<span>${s.text}</span>` : s.from ? html`<del>${s.from}</del>` : ''));
  const after = segs.map((s) => (s.type === 'same' ? html`<span>${s.text}</span>` : s.to ? html`<ins>${s.to}</ins>` : ''));
  return html`<div class="diff"><div class="diff-row diff-before" lang="ja"><span class="diff-mark" aria-label="You said">✕</span><span>${before}</span></div>
    <div class="diff-row diff-after" lang="ja"><span class="diff-mark" aria-label="Better">○</span><span>${after}</span></div></div>`;
}
/** One-line merged diff: kept text, <del>removed</del><ins>added</ins>. */
export function inlineDiff(a, b) {
  const segs = chunkDiff(a, b);
  return html`<span class="fb-inline" lang="ja">${segs.map((s) => (s.type === 'same' ? html`<span>${s.text}</span>`
    : html`${s.from ? html`<del>${s.from}</del>` : ''}${s.to ? html`<ins>${s.to}</ins>` : ''}`))}</span>`;
}
export function severityTag(sev) {
  const l = SEVERITY_LABEL[sev];
  return l ? html`<span class="sev sev-${sev}" title="${l[1]}">${l[0]}</span>` : '';
}
export { inferSeverity };

// ---------- thread storage ----------
const mem = new Map();      // `${owner}|${key}` -> thread
const live = new Map();     // same key -> { busy, error, pending:{q,ask} }
const mk = (owner, key) => `${owner?.kind || 'none'}:${owner?.id || ''}|${key}`;

function ownerRecord(app, owner) {
  if (!owner?.id) return null;
  return owner.kind === 'session' ? app.getSession?.(owner.id) : app.getEntry?.(owner.id);
}
export function getThread(app, owner, key) {
  const t = ownerRecord(app, owner)?.tutor?.[key];
  return (t && Array.isArray(t.turns) ? t : null) || mem.get(mk(owner, key)) || null;
}
async function saveThread(app, owner, thread) {
  mem.set(mk(owner, thread.key), thread);
  if (!owner?.id) return;
  try {
    if (owner.kind === 'session') {
      const cur = app.getSession(owner.id) || (await app.db.getSession(owner.id));
      if (!cur) return;
      const next = { ...cur, tutor: { ...(cur.tutor || {}), [thread.key]: thread } };
      await app.db.putSession(next);
      // Replace in memory without an event: views don't need to repaint for this, and app.sendTurn /
      // endSession re-read app.getSession() before they save, so the thread isn't overwritten.
      const i = app.sessions.findIndex((x) => x.id === owner.id);
      const now = i >= 0 ? app.sessions[i] : null;
      if (now && now !== cur) {
        // a turn was saved while we wrote: keep its turns, add the thread, write again
        const merged = { ...now, tutor: { ...(now.tutor || {}), [thread.key]: thread } };
        app.sessions[i] = merged;
        await app.db.putSession(merged);
      } else if (i >= 0) app.sessions[i] = next;
    } else {
      const cur = app.getEntry(owner.id) || (await app.db.getEntry(owner.id));
      if (!cur) return;
      const next = await app.db.updateEntry(owner.id, { tutor: { ...(cur.tutor || {}), [thread.key]: thread } });
      const i = app.entries.findIndex((x) => x.id === owner.id);
      if (next && i >= 0) app.entries[i] = { ...app.entries[i], tutor: next.tutor };
    }
  } catch (e) {
    console.warn('tutor thread not saved', e?.name || e); // the in-memory copy still reopens this session
  }
}

const btnLabel = (n) => (n ? `Ask why · ${n}` : 'Ask why?');
function updateButtons(key, n) {
  document.querySelectorAll(`[data-askwhy="${key}"] [data-askwhy-label]`).forEach((el) => { el.textContent = btnLabel(n); });
}

/**
 * Per-view helper: host.button(ctx) → "Ask why?" button HTML; host.handle(clickEvent) → true if it opened the tutor.
 * ctx = { original, corrected, explanation, type, severity?, sentence?, source:'entry'|'session'|'lesson', scenario?, register? }
 */
export function createTutorHost(app, owner = null) {
  const reg = new Map();
  return {
    button(ctx, { cls = '' } = {}) {
      if (!ctx?.original || !ctx?.corrected) return '';
      const key = threadKey(ctx.original, ctx.corrected);
      reg.set(key, ctx);
      const n = getThread(app, owner, key)?.turns?.length || 0;
      return html`<button type="button" class="ask-why ${cls}" data-askwhy="${key}" aria-haspopup="dialog"><span aria-hidden="true">?</span><span data-askwhy-label>${btnLabel(n)}</span></button>`;
    },
    handle(ev) {
      const b = ev.target?.closest?.('[data-askwhy]');
      if (!b) return false;
      const ctx = reg.get(b.dataset.askwhy);
      if (!ctx) return false;
      ev.preventDefault();
      openTutor(app, ctx, { owner });
      return true;
    },
    destroy() { reg.clear(); closeTutor(); },
  };
}

// ---------- the sheet ----------
let sheet = null;   // { dlg, app, ctx, owner, key }

export function closeTutor() {
  if (!sheet) return;
  const { dlg } = sheet;
  sheet = null;
  try { stopSpeaking(); } catch { /* */ }
  if (dlg.open) { try { dlg.close(); } catch { dlg.removeAttribute('open'); } }
  dlg.remove();
}

function tutorError(e) {
  switch (e?.code) {
    case 'auth': return 'Gemini rejected the API key — check it in Settings.';
    case 'rate_limit': return `Gemini’s free-tier limit was reached. Try again${e.retryAfterSec ? ` in about ${Math.ceil(e.retryAfterSec)}s` : ' in a minute'}.`;
    case 'network': return e?.status >= 500 ? 'Gemini is busy right now. Try again in a moment.' : 'Couldn’t reach Gemini. Check your connection and try again.';
    case 'aborted': return 'Cancelled.';
    case 'model': return 'The chosen Gemini model isn’t available for this key. Pick another in Settings.';
    default: return `The tutor couldn’t answer: ${String(e?.message || 'unknown error').slice(0, 160)}`;
  }
}

/** Open the tutor for one correction. Returns the <dialog>. */
export function openTutor(app, ctx, { owner = null } = {}) {
  ensureStyles();
  closeTutor();
  const key = threadKey(ctx.original, ctx.corrected);
  const dlg = document.createElement('dialog');
  dlg.className = 'tutor-sheet';
  dlg.setAttribute('aria-labelledby', 'tutor-title');
  document.body.append(dlg);
  sheet = { dlg, app, ctx, owner, key };
  paint();
  try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
  dlg.addEventListener('close', () => { if (sheet?.dlg === dlg) closeTutor(); });
  dlg.addEventListener('click', onClick);
  dlg.addEventListener('submit', (ev) => { ev.preventDefault(); const t = dlg.querySelector('[data-tinput]'); const q = t?.value.trim(); if (q) { t.value = ''; ask(q, q); } });
  dlg.addEventListener('keydown', (ev) => {
    if (!ev.target.matches?.('[data-tinput]') || ev.key !== 'Enter' || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return;
    const desktop = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!desktop) return; // phones: Enter = new line, send with the button
    ev.preventDefault(); dlg.querySelector('form')?.requestSubmit();
  });
  return dlg;
}

function thread() {
  const { app, owner, key, ctx } = sheet;
  return getThread(app, owner, key) || { key, original: ctx.original, corrected: ctx.corrected, explanation: ctx.explanation || '', type: ctx.type || '', turns: [] };
}

function paint() {
  if (!sheet) return;
  const { dlg, app, ctx, owner, key } = sheet;
  const th = thread();
  const st = live.get(mk(owner, key)) || {};
  const n = th.turns.length;
  const full = n >= MAX_TURNS;
  const sev = ctx.severity || inferSeverity(ctx);
  const hasKey = !!app.settings?.apiKey;
  const scroller = dlg.querySelector('[data-tthread]');
  const keepBottom = scroller ? scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 40 : true;
  const typed = dlg.querySelector('[data-tinput]')?.value || '';
  dlg.innerHTML = String(html`<div class="tutor-inner">
    <header class="tutor-head">
      <div class="grow"><p class="eyebrow">Ask the tutor</p><h2 id="tutor-title">Why this correction?</h2></div>
      <button type="button" class="icon-btn" data-tclose aria-label="Close">${raw(icons.close)}</button>
    </header>
    ${typeof navigator !== 'undefined' && navigator.onLine === false ? html`<div class="card ofl-banner" data-offline role="status">${offlineHtml('tutor')}</div>` : ''}
    <div class="tutor-body" data-tthread>
      <section class="tutor-ctx">
        ${diffRows(ctx.original, ctx.corrected)}
        <p class="explain">${severityTag(sev)} ${ctx.explanation || ''}</p>
        ${ctx.sentence && ctx.sentence !== ctx.original ? html`<p class="small muted tutor-sentence"><span>From:</span> <span lang="ja">${ctx.sentence}</span></p>` : ''}
      </section>
      <ol class="tutor-thread" aria-live="polite">
        ${th.turns.map((t, i) => html`<li class="tq"><p class="tq-bubble">${t.q}</p></li>
          <li class="ta">${(t.a || '').split(/\n+/).filter(Boolean).map((p) => html`<p>${p}</p>`)}
            ${t.examples?.length ? html`<ul class="ta-ex">${t.examples.map((e, j) => html`<li><div class="ta-ex-row"><p lang="ja" class="ta-ja">${e.ja}</p>
              ${isTTSAvailable() ? html`<button type="button" class="mini-btn" data-tspeak="${i}:${j}" aria-label="Play this example">${raw(icons.speaker)}</button>` : ''}</div>
              ${e.en ? html`<p class="small">${e.en}</p>` : ''}${e.note ? html`<p class="small muted ta-note">${e.note}</p>` : ''}</li>`)}</ul>` : ''}</li>`)}
        ${st.pending ? html`<li class="tq"><p class="tq-bubble">${st.pending.q}</p></li>` : ''}
        ${st.busy ? html`<li class="ta ta-busy" role="status"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> <span class="small muted">Thinking…</span></li>` : ''}
        ${st.error ? html`<li class="ta ta-err" role="alert"><p>${st.error}</p>${st.pending ? html`<button type="button" class="btn btn-secondary btn-small" data-tretry>Try again</button>` : ''}</li>` : ''}
      </ol>
    </div>
    <footer class="tutor-foot">
      ${!hasKey ? html`<p class="small">Add a free Gemini API key to ask the tutor. <a href="#/settings" data-tsettings>Settings →</a></p>`
        : full ? html`<p class="small muted">That’s ${MAX_TURNS} questions on this correction — the limit, to save your free quota. <button type="button" class="link-btn" data-treset>Start over</button></p>`
        : html`<div class="tutor-chips" role="group" aria-label="Quick questions">${CHIPS.map(([id, label]) => html`<button type="button" class="chip" data-tchip="${id}" ${st.busy ? 'disabled' : ''}>${label}</button>`)}</div>
        <form class="tutor-form" autocomplete="off">
          <textarea data-tinput rows="1" maxlength="400" placeholder="Ask in English or 日本語…" aria-label="Your question"></textarea>
          <button type="submit" class="send-btn" aria-label="Ask" ${st.busy ? 'disabled' : ''}>${raw(icons.send)}</button>
        </form>
        <p class="small muted tutor-count">${n}/${MAX_TURNS} questions · each one uses one Gemini request</p>`}
    </footer>
  </div>`);
  const input = dlg.querySelector('[data-tinput]');
  if (input && typed) input.value = typed;
  const sc = dlg.querySelector('[data-tthread]');
  if (sc && (keepBottom || st.busy) && n + (st.pending ? 1 : 0) > 0) sc.scrollTop = sc.scrollHeight;
}

function onClick(ev) {
  if (!sheet) return;
  const { dlg } = sheet;
  if (ev.target === dlg) { closeTutor(); return; } // backdrop
  const b = ev.target.closest('button, a');
  if (!b) return;
  if (b.matches('[data-tclose]')) { closeTutor(); return; }
  if (b.matches('[data-tsettings]')) { closeTutor(); return; } // the link navigates
  const chip = b.dataset.tchip;
  if (chip) { const label = CHIPS.find((c) => c[0] === chip)?.[1] || chip; ask(null, label, chip); return; }
  if (b.matches('[data-tretry]')) {
    const st = live.get(mk(sheet.owner, sheet.key));
    if (st?.pending) ask(st.pending.ask, st.pending.q, st.pending.chip, true);
    return;
  }
  if (b.matches('[data-treset]')) {
    const { app, owner } = sheet;
    const th = { ...thread(), turns: [], updatedAt: Date.now() };
    saveThread(app, owner, th).then(() => { updateButtons(th.key, 0); paint(); });
    return;
  }
  if (b.dataset.tspeak) {
    const [i, j] = b.dataset.tspeak.split(':').map(Number);
    const ja = thread().turns[i]?.examples?.[j]?.ja;
    if (ja) speak(ja, { rate: Number(sheet.app.settings?.ttsRate) || 0.95 });
  }
}

async function ask(askText, shown, chipId = null, retry = false) {
  if (!sheet) return;
  const { app, ctx, owner, key } = sheet;
  const id = mk(owner, key);
  const st = live.get(id) || {};
  if (st.busy) return;
  const th0 = thread();
  if (th0.turns.length >= MAX_TURNS) return;
  const pending = { q: shown, ask: askText, chip: chipId };
  if (!app.settings?.apiKey) { live.set(id, { error: 'Add a Gemini API key in Settings first.', pending: null }); paint(); return; }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { live.set(id, { error: 'You’re offline — the tutor needs a connection.', pending }); paint(); return; }
  live.set(id, { busy: true, pending });
  paint();
  try {
    const T = await import('../tutor-ai.js');
    const q = askText || T.TUTOR_CHIPS.find((c) => c.id === chipId)?.q || shown;
    pending.ask = q;
    const history = th0.turns.map((t) => ({ q: t.ask || t.q, a: t.a, examples: t.examples }));
    const res = await T.askTutor({
      apiKey: app.settings.apiKey, model: app.settings.model, level: app.settings.level || 'N3',
      context: { ...ctx, severity: ctx.severity || inferSeverity(ctx) }, history, question: q,
    });
    const cur = getThread(app, owner, key) || th0;
    const th = { ...cur, key, original: ctx.original, corrected: ctx.corrected, explanation: ctx.explanation || '', type: ctx.type || '',
      turns: [...(cur.turns || []), { q: shown, ask: q === shown ? undefined : q, a: res.answer, examples: res.examples, at: Date.now(), model: res.model }],
      updatedAt: Date.now() };
    live.delete(id);
    await saveThread(app, owner, th);
    updateButtons(key, th.turns.length);
  } catch (e) {
    live.set(id, { error: tutorError(e), pending });
    if (!retry) console.warn('tutor failed', e?.code || e?.message || e);
  }
  if (sheet && mk(sheet.owner, sheet.key) === id) paint();
}
