// speak-answer.js — puts a "Say your answer" button under every answer box that otherwise only takes typing.
// Views mark the box with data-say-into (its value is the exercise sentence when the answer goes in a gap, else empty).
// What was said is filled in; the learner checks it and presses Check. Multiple choice stays tap-only (mitchell's choice).
// Views repaint by replacing HTML, so the button is put back after each repaint with its state kept here.
import { html, raw } from './util.js';
import { stopSpeaking } from './tts.js';
import { stopAllRepeats, isRepeatRecording, repeatErrorMessage } from './repeat.js';
import * as SFX from './sfx.js';

const MIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>';
const STOP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"></rect></svg>';
const MAX_SEC = 20, MIN_SEC = 0.3;
const SEL = '[data-say-into]';

let app = null, view = null, observer = null, queued = false; // view = #app: #view itself is swapped on every route change
/** The one active answer: { key, phase: 'starting'|'recording'|'checking'|'note'|'error', ctrl, msg, … } */
let cur = null;

const ready = (el) => !el.disabled && !el.readOnly;
/** Which exercise a box belongs to: the same box is reused for the next question, so its question is part of the key. */
const keyOf = (el) => `${location.hash}#${el.dataset.sayInto}#${el.closest('section, .card')?.querySelector('.lp-q, .hs-kplain')?.textContent || ''}`;
const find = (key) => [...view.querySelectorAll(SEL)].find((el) => ready(el) && keyOf(el) === key) || null;

function inner(s) {
  if (s?.phase === 'checking') return html`<p class="ans-busy" role="status"><span class="spin" aria-hidden="true"></span> Checking what you said…</p>`;
  const rec = s?.phase === 'recording';
  return html`
    <button type="button" class="ans-mic sa-mic${rec ? ' is-recording' : ''}" data-sa="mic" aria-pressed="${rec}" ${s?.phase === 'starting' ? 'disabled' : ''}>${raw(rec ? STOP : MIC)}<span>${rec ? 'Done' : s?.phase === 'starting' ? 'Starting mic…' : 'Say your answer'}</span></button>
    ${rec ? html`<span class="ans-live"><span class="ans-meter" aria-hidden="true"><i data-sa-lvl></i></span></span>` : ''}
    ${s?.phase === 'note' || s?.phase === 'error' ? html`<p class="small ${s.phase === 'error' ? 'ans-err' : 'muted'} sa-heard" role="${s.phase === 'error' ? 'alert' : 'status'}">${s.msg}</p>` : ''}`;
}

function sync() {
  queued = false;
  if (!view) return;
  const on = !!app.settings.apiKey;
  const keep = new Set();
  if (on) {
    for (const el of view.querySelectorAll(SEL)) {
      if (!ready(el)) continue;
      const key = keyOf(el);
      const after = el.closest('form') || el;
      let box = after.nextElementSibling;
      if (!box?.classList.contains('sa')) {
        box = document.createElement('div');
        box.className = 'sa';
        after.after(box);
      }
      keep.add(box);
      const s = cur?.key === key ? cur : null;
      const sig = `${key}~${s ? `${s.phase}~${s.msg || ''}` : ''}`;
      if (box.saSig !== sig) { // only touch the page when something changed (this also ends the observer loop)
        const had = box.contains(document.activeElement);
        box.saSig = sig; box.saKey = key; box.innerHTML = String(inner(s));
        if (had) box.querySelector('[data-sa="mic"]')?.focus({ preventScroll: true });
      }
    }
  }
  for (const b of view.querySelectorAll('.sa')) if (!keep.has(b)) b.remove();
  if (keep.size && !app.audio) app.loadAudio?.().catch(() => {});
  // The exercise went away (next question, other screen) while we were busy with it.
  if (cur && ['starting', 'recording', 'checking'].includes(cur.phase) && !find(cur.key)) cancel();
}
function queue() { if (!queued) { queued = true; setTimeout(sync, 0); } }

function hold(on) { // other recorders and the router look at these
  app.isRecording = on;
  app.recordingHash = on ? location.hash : null;
  SFX.setRecording(on, 'say');
}
function cancel() {
  const s = cur; cur = null;
  if (!s) return;
  clearTimeout(s.timer); s.abort?.abort();
  if (s.phase === 'starting' || s.phase === 'recording') { hold(false); try { s.ctrl?.cancel(); } catch { /* */ } }
  queue();
}
function set(s, patch) { if (cur !== s) return false; Object.assign(s, patch); sync(); return cur === s; }

function start(key) { // runs inside the tap (iOS)
  cancel();
  const s = cur = { key, phase: 'starting' };
  const audio = app.audio;
  if (!audio) { app.loadAudio?.().catch(() => {}); set(s, { phase: 'error', msg: 'Loading the recorder… tap again in a second.' }); return; }
  if (!audio.isRecordingSupported?.()) { set(s, { phase: 'error', msg: repeatErrorMessage({ code: 'unsupported' }) }); return; }
  if (app.isRecording || isRepeatRecording() || view.querySelector('.ans-mic.is-recording')) { set(s, { phase: 'error', msg: 'Stop the other recording first.' }); return; }
  stopAllRepeats(); stopSpeaking();
  document.dispatchEvent(new CustomEvent('say:start')); // a clip that is playing stops
  SFX.play('recStart', { app });
  hold(true);
  let level = 0, p;
  const onLevel = (l) => {
    level = level * 0.6 + Math.max(0, Math.min(1, Number(l) || 0)) * 0.4;
    const bar = view.querySelector('[data-sa-lvl]');
    if (bar) bar.style.transform = `scaleX(${Math.max(0.04, level)})`;
  };
  try { p = audio.startRecording({ onLevel }); } catch (e) { p = Promise.reject(e); }
  sync();
  p.then((c) => {
    if (cur !== s) { try { c.cancel(); } catch { /* */ } return; }
    s.ctrl = c; s.timer = setTimeout(() => stop(s), MAX_SEC * 1000);
    set(s, { phase: 'recording' });
  }, (e) => { if (cur === s) { hold(false); set(s, { phase: 'error', msg: repeatErrorMessage(e?.code ? e : { code: 'no_device' }) }); } });
}

async function stop(s) {
  if (cur !== s || s.phase !== 'recording') return;
  clearTimeout(s.timer);
  if (!set(s, { phase: 'checking' })) return;
  try {
    let r;
    try { r = await s.ctrl.stop(); } finally { hold(false); }
    SFX.play('recStop', { app });
    if (cur !== s) return;
    if (!r?.blob?.size || (r.durationSec || 0) < MIN_SEC) { set(s, { phase: 'error', msg: 'Too short. Tap, say your answer, then tap Done.' }); return; }
    const pcm = await app.audio.blobToMonoPCM(r.blob, 16000);
    const wavBlob = app.audio.encodeWav(pcm.samples, pcm.sampleRate);
    const blank = find(s.key)?.dataset.sayInto;
    if (cur !== s || blank == null) return;
    s.abort = new AbortController();
    const { hearAnswer } = await import('./speak-ai.js');
    const said = await hearAnswer({ apiKey: app.settings.apiKey, model: app.settings.model || undefined, wavBlob, blank, signal: s.abort.signal });
    const el = find(s.key);
    if (cur !== s || !el) return;
    el.value = said;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    set(s, { phase: 'note', msg: 'That’s what I heard. Fix it if I got it wrong, then tap Check.' });
  } catch (e) {
    if (cur !== s || e?.code === 'aborted') return;
    console.warn('say your answer failed', e?.code || e);
    set(s, { phase: 'error', msg: e?.code === 'no_speech' ? 'I couldn’t hear an answer. Try again a bit louder.'
      : e?.code === 'rate_limit' ? 'Gemini’s free limit is used up for now. You can still type.'
        : navigator.onLine === false ? 'You’re offline, so I can’t check speech. You can still type.' : 'Couldn’t check that. Try again, or type it.' });
  }
}
export function initSpeakAnswer(a) {
  app = a; view = document.getElementById('app');
  if (!view || observer) return;
  // Capture: the view's own click handlers must not see these buttons.
  view.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('[data-sa]');
    if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    const key = b.closest('.sa')?.saKey;
    if (!key) return;
    if (cur?.key === key && cur.phase === 'recording') stop(cur);
    else if (cur?.key === key && ['starting', 'checking'].includes(cur.phase)) { /* wait */ }
    else start(key);
  }, true);
  window.addEventListener('hashchange', () => { if (cur && !app.isRecording) cancel(); });
  observer = new MutationObserver(queue);
  observer.observe(view, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'readonly'] });
  app.on?.('settings', ({ key } = {}) => { if (key === 'apiKey') queue(); });
  queue();
}
