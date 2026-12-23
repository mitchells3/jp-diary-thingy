// repeat.js — "Say it again" (shadowing) control, reusable under any corrected sentence.
//
//   const cleanup = mountRepeat(el, app, { target: { ja, en? }, style, context });
//
// 🔊 Hear it  → plays target.ja with the natural voice (tts.speak: Gemini voice, cached; device fallback)
// 🎙 Say it   → records the learner (tap to start / tap to stop, live level, ≥0.6 s, auto-stop at 20 s),
//               converts to 16 kHz WAV, asks Gemini (practice-ai.js checkRepeat) and shows ✓ / △ / ✗ inline.
// ▶ (you)     → replays the learner's last attempt.
// Only one repeat recorder runs at a time on the page; starting one stops TTS and any other repeat.
// Also: createRepeatHost() keeps controls alive across a view's innerHTML repaints, and splitSentences()
// (pure) splits a Japanese paragraph into sentences for sentence-by-sentence practice.
// All model text is rendered with textContent / html`` (escaped).

import { speak, stopSpeaking, unlockTTS, isTTSAvailable } from './tts.js';
import { html, escapeHtml } from './util.js';

export const repeatConfig = { minSec: 0.6, maxSec: 20 };

// Sound effects (lazy; silent if js/sfx.js can't load). Muted while a repeat control records.
let SFX = null;
import('./sfx.js').then((m) => { SFX = m; }, () => {});
let sfxSeq = 0;

// ---------------------------------------------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------------------------------------------

const OPEN = '「『（(【〈《“‘';
const CLOSE = '」』）)】〉》”’';
const ENDS = '。！？!?．';

/**
 * Pure. Splits a Japanese paragraph into sentences: at 。！？!? and line breaks, never inside 「」『』（）,
 * keeping trailing closers (」』）…) and repeated marks with their sentence. Drops punctuation-only bits.
 */
export function splitSentences(text) {
  const s = String(text ?? '').replace(/\r\n?/g, '\n');
  const out = [];
  let cur = '', depth = 0;
  const push = () => {
    const t = cur.replace(/[ \t\u3000]+/g, ' ').trim();
    if (t && /[\p{L}\p{N}]/u.test(t)) out.push(t);
    else if (t && out.length) out[out.length - 1] += t; // stray "…" / "」" belongs to the previous sentence
    cur = '';
  };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\n') { if (depth === 0) { push(); continue; } cur += ' '; continue; }
    cur += ch;
    if (OPEN.includes(ch)) depth++;
    else if (CLOSE.includes(ch)) depth = Math.max(0, depth - 1);
    else if (depth === 0 && ENDS.includes(ch)) {
      while (i + 1 < s.length && (ENDS.includes(s[i + 1]) || CLOSE.includes(s[i + 1]) || s[i + 1] === '…')) cur += s[++i];
      push();
    }
  }
  push();
  return out;
}

/** Pure. Friendly one-line message for a failed check / recording. */
export function repeatErrorMessage(e) {
  switch (e?.code) {
    case 'no_key': return 'Add your Gemini key in Settings to get your attempt checked.';
    case 'auth': return /no gemini api key/i.test(String(e?.message || '')) ? 'Add your Gemini key in Settings to get your attempt checked.'
      : 'Gemini rejected the API key — check it in Settings.';
    case 'rate_limit': return `Gemini’s free limit reached — try later${e.retryAfterSec ? ` (about ${Math.ceil(e.retryAfterSec)}s)` : ''}. You can still listen and practise.`;
    case 'network': return e?.status >= 500 ? 'Gemini is busy right now — try again in a moment.' : 'Couldn’t reach Gemini — check your connection and try again.';
    case 'too_large': return 'That was too long — just say the one sentence.';
    case 'model': return 'The selected Gemini model isn’t available — pick another in Settings.';
    case 'bad_response': return 'Gemini sent an answer the app couldn’t read — try again.';
    case 'permission': return 'Microphone access is blocked — allow it in your browser’s site settings, then try again.';
    case 'no_device': return 'No microphone is available (it may be in use by another app).';
    case 'unsupported': return 'Recording isn’t supported in this browser.';
    case 'decode': return 'Couldn’t read that recording on this device — try again.';
    case 'no_module': return 'The checker didn’t load — check your connection and reload the app.';
    default: return `Couldn’t check that — ${String(e?.message || 'unknown error').slice(0, 120)}`;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// One-at-a-time coordination across the page
// ---------------------------------------------------------------------------------------------------------------

const live = new Set(); // mounted instances
let recording = null;   // instance that owns the mic

/** Stop every repeat control's recording / playback / pending check (e.g. before another recorder starts). */
export function stopAllRepeats() { for (const i of live) i.halt(); }
/** True while a repeat control is recording. */
export function isRepeatRecording() { return !!recording; }

const ICON = {
  speaker: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
};

const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// ---------------------------------------------------------------------------------------------------------------
// mountRepeat
// ---------------------------------------------------------------------------------------------------------------

/**
 * Renders the control into `el` (appended). Returns cleanup() (stops recording/playback, aborts the check,
 * removes the node); cleanup.node is the control's root element.
 * @param {HTMLElement} el
 * @param {object} app  the app object (settings, loadAudio, loadPractice, audio, isRecording, navigate)
 * @param {{ target:{ja:string, en?:string}|string, style?:string, context?:string }} opts
 */
export function mountRepeat(el, app, { target, style = '', context = '' } = {}) {
  const t = typeof target === 'string' ? { ja: target, en: '' } : { ja: String(target?.ja || ''), en: String(target?.en || '') };
  const node = document.createElement('div');
  node.className = 'rpt';
  if (context) node.dataset.context = context;
  node.setAttribute('role', 'group');
  node.setAttribute('aria-label', 'Say it again');

  // state
  let phase = 'idle'; // idle | starting | recording | checking
  let speaking = false, speakTok = 0;
  let ctrl = null, recTimer = 0, autoStop = 0, level = 0;
  let result = null, error = null, errorLink = false;
  let attemptUrl = null, attemptDur = 0, player = null, playing = false;
  let abort = null, alive = true;

  const inst = { halt, node };
  const sfxKey = `repeat:${++sfxSeq}`;
  live.add(inst);

  node.innerHTML = String(html`
    <div class="rpt-bar">
      <button type="button" class="rpt-btn" data-rpt-hear aria-label="Hear it: play the sentence"></button>
      <button type="button" class="rpt-btn rpt-say" data-rpt-say></button>
      <span class="rpt-live" data-rpt-live hidden><span class="rpt-meter" aria-hidden="true"><i data-rpt-lvl></i></span><span class="rpt-time" data-rpt-time>0:00</span></span>
      <button type="button" class="rpt-btn rpt-mine" data-rpt-mine hidden></button>
      <span class="rpt-status small muted" data-rpt-status aria-live="polite"></span>
    </div>
    <div class="rpt-result" data-rpt-result aria-live="polite" hidden></div>`);
  el.appendChild(node);
  const $ = (s) => node.querySelector(s);

  // warm the recorder modules so the first tap can start synchronously (iOS gesture)
  if (!app.audio) app.loadAudio?.().catch(() => {});

  function paintBar() {
    const hear = $('[data-rpt-hear]'), say = $('[data-rpt-say]'), mine = $('[data-rpt-mine]');
    const tts = isTTSAvailable();
    hear.innerHTML = speaking ? `${ICON.stop}<span>Stop</span>` : `${ICON.speaker}<span>Hear it</span>`;
    hear.classList.toggle('on', speaking);
    hear.disabled = !tts || phase === 'recording' || phase === 'starting';
    hear.title = tts ? '' : 'No Japanese voice is available in this browser';
    hear.setAttribute('aria-label', speaking ? 'Stop playing' : 'Hear it: play the sentence');
    const rec = phase === 'recording';
    say.classList.toggle('is-recording', rec);
    say.disabled = phase === 'starting' || phase === 'checking';
    say.innerHTML = rec ? `${ICON.stop}<span>Done</span>` : `${ICON.mic}<span>${result || error ? 'Try again' : 'Say it'}</span>`;
    say.setAttribute('aria-label', rec ? 'Stop recording and check' : result || error ? 'Try again: record yourself saying it' : 'Say it: record yourself saying the sentence');
    say.setAttribute('aria-pressed', String(rec));
    $('[data-rpt-live]').hidden = !rec;
    mine.hidden = !attemptUrl || rec;
    mine.innerHTML = playing ? `${ICON.stop}<span>You</span>` : `${ICON.play}<span>You</span>`;
    mine.classList.toggle('on', playing);
    mine.setAttribute('aria-label', playing ? 'Stop your attempt' : `Play your last attempt (${fmt(attemptDur)})`);
    const st = $('[data-rpt-status]');
    st.textContent = phase === 'checking' ? 'Checking…' : phase === 'starting' ? 'Starting mic…' : rec ? 'Listening… tap Done' : '';
    st.classList.toggle('busy', phase === 'checking');
    node.classList.toggle('rpt-active', rec || phase === 'checking');
  }

  function paintResult() {
    const box = $('[data-rpt-result]');
    if (error) {
      box.hidden = false;
      box.className = 'rpt-result rpt-err';
      box.innerHTML = String(html`<p role="alert">${error}${errorLink ? html` <a href="#/settings" class="rpt-link">Settings</a>` : ''}</p>`);
      return;
    }
    if (!result) { box.hidden = true; box.innerHTML = ''; return; }
    const r = result;
    const v = { exact: ['ok', '✓', 'Spot on'], close: ['close', '△', 'Close'], different: ['diff', '✗', r.heard ? 'Not quite' : 'Didn’t catch that'] }[r.match] || ['diff', '✗', 'Not quite'];
    box.hidden = false;
    box.className = `rpt-result rpt-${v[0]}`;
    box.innerHTML = String(html`
      <p class="rpt-verdict"><span class="rpt-mark" aria-hidden="true">${v[1]}</span><b>${v[2]}</b>${r.heard ? html`<span class="rpt-score small" aria-label="score ${r.score} out of 100">${r.score}</span>` : ''}</p>
      ${r.heard && r.match !== 'exact' ? html`<p class="rpt-heard small"><span class="muted">Heard</span> <span lang="ja">「${r.heard}」</span></p>` : ''}
      ${r.issues?.length ? html`<ul class="rpt-issues">${r.issues.map((i) => html`<li>${i.word ? html`<b lang="ja">${i.word}</b> — ` : ''}${i.tip}</li>`)}</ul>` : ''}
      ${r.tip ? html`<p class="rpt-tip small">${r.tip}</p>` : ''}`);
  }
  function paint() { if (alive) { paintBar(); paintResult(); } }

  function setError(msg, link = false) { error = msg; errorLink = link; result = null; paint(); }

  // ---------- listening ----------
  function stopMine() {
    if (player) { try { player.pause(); } catch { /* */ } player = null; }
    if (playing) { playing = false; paintBar(); }
  }
  function hear() {
    if (speaking) { stopSpeaking(); speaking = false; speakTok++; paintBar(); return; }
    if (!t.ja.trim() || phase === 'recording' || phase === 'starting') return;
    for (const i of live) if (i !== inst) i.quiet?.();
    stopMine();
    try { unlockTTS(); } catch { /* */ } // inside the tap (iOS)
    const tok = ++speakTok;
    speaking = true; paintBar();
    node.dispatchEvent(new CustomEvent('repeat:active', { bubbles: true, detail: { kind: 'hear' } }));
    speak(t.ja, { rate: Number(app.settings?.ttsRate) || 0.95, style }).finally(() => {
      if (tok !== speakTok) return;
      speaking = false; paintBar();
    });
  }
  inst.quiet = () => { // another control is about to play: stop our sound (not our recording)
    if (speaking) { speaking = false; speakTok++; paintBar(); }
    stopMine();
  };

  function playMine() {
    if (playing) { stopMine(); return; }
    if (!attemptUrl) return;
    if (speaking) { stopSpeaking(); speaking = false; speakTok++; }
    for (const i of live) if (i !== inst) i.quiet?.();
    node.dispatchEvent(new CustomEvent('repeat:active', { bubbles: true, detail: { kind: 'mine' } }));
    player = new Audio(attemptUrl);
    playing = true; paintBar();
    const p = player;
    p.addEventListener('ended', () => { if (player === p) { player = null; playing = false; paintBar(); } }, { once: true });
    p.play().catch(() => { if (player === p) { player = null; playing = false; paintBar(); } });
  }

  // ---------- recording ----------
  function onLevel(l) {
    level = level * 0.6 + Math.max(0, Math.min(1, Number(l) || 0)) * 0.4;
    const bar = $('[data-rpt-lvl]');
    if (bar) bar.style.transform = `scaleX(${Math.max(0.04, level)})`;
  }

  function startRec() {
    error = null;
    if (!app.settings?.apiKey) { setError('Add your Gemini key in Settings to get your attempt checked.', true); return; }
    if (app.isRecording) { setError('Stop the other recording first.'); return; }
    const audio = app.audio;
    if (!audio) {
      setError('Loading the recorder… tap Say it again in a second.');
      app.loadAudio?.().then(() => { if (alive && error?.startsWith('Loading')) { error = null; paint(); } },
        () => alive && setError('The recorder failed to load — check your connection and reload the app.'));
      return;
    }
    if (!audio.isRecordingSupported?.()) { setError(repeatErrorMessage({ code: 'unsupported' })); return; }
    // one recorder at a time; silence everything first (no TTS in the recording)
    for (const i of live) if (i !== inst) i.halt();
    stopSpeaking(); speaking = false; speakTok++;
    stopMine();
    abort?.abort(); abort = null;
    node.dispatchEvent(new CustomEvent('repeat:active', { bubbles: true, detail: { kind: 'record' } }));
    phase = 'starting'; recording = inst; paint();
    SFX?.play('recStart', { app }); SFX?.setRecording(true, sfxKey); // ≤70 ms, finished before the mic opens
    let p;
    try { p = audio.startRecording({ onLevel }); } catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    p.then((c) => {
      if (!alive || phase !== 'starting') { try { c.cancel(); } catch { /* */ } if (recording === inst) recording = null; return; }
      ctrl = c; phase = 'recording'; level = 0; paint();
      const tm = $('[data-rpt-time]');
      recTimer = setInterval(() => { if (ctrl && tm) tm.textContent = fmt(ctrl.elapsedSec()); }, 200);
      autoStop = setTimeout(() => { if (ctrl === c) stopRec(); }, repeatConfig.maxSec * 1000);
    }).catch((e) => {
      if (recording === inst) recording = null;
      phase = 'idle';
      SFX?.setRecording(false, sfxKey);
      if (!alive) return;
      console.warn('repeat: startRecording failed', e?.code || e);
      setError(repeatErrorMessage(e?.code ? e : { code: 'no_device' }));
    });
  }

  function endRecTimers() { clearInterval(recTimer); clearTimeout(autoStop); recTimer = 0; autoStop = 0; }

  async function stopRec() {
    if (!ctrl) return;
    const c = ctrl; ctrl = null;
    endRecTimers();
    phase = 'checking'; paintBar();
    let rec;
    try { rec = await c.stop(); } catch (e) {
      if (recording === inst) recording = null;
      phase = 'idle'; SFX?.setRecording(false, sfxKey);
      if (alive) setError(`Recording failed: ${e?.message || e}`);
      return;
    }
    SFX?.setRecording(false, sfxKey); SFX?.play('recStop', { app });
    if (recording === inst) recording = null;
    if (!alive) return;
    if (!rec?.blob?.size || (rec.durationSec || 0) < repeatConfig.minSec) {
      phase = 'idle'; setError('Too short — tap Say it, say the whole sentence, then tap Done.');
      return;
    }
    let wav, dur = rec.durationSec;
    try {
      const pcm = await app.audio.blobToMonoPCM(rec.blob, 16000);
      wav = app.audio.encodeWav(pcm.samples, pcm.sampleRate);
      dur = pcm.samples.length / pcm.sampleRate || dur;
    } catch (e) {
      phase = 'idle';
      if (alive) setError(repeatErrorMessage({ code: 'decode' }));
      return;
    }
    if (!alive) return;
    if (attemptUrl) URL.revokeObjectURL(attemptUrl);
    attemptUrl = URL.createObjectURL(wav); attemptDur = dur;
    await check(wav, dur);
  }

  async function check(wav, dur) {
    phase = 'checking'; error = null; paint();
    const ac = new AbortController(); abort = ac;
    try {
      const P = await app.loadPractice();
      if (typeof P?.checkRepeat !== 'function') throw Object.assign(new Error('checkRepeat missing'), { code: 'no_module' });
      const r = await P.checkRepeat({
        apiKey: app.settings.apiKey, model: app.settings.model, level: app.settings.level || 'N3',
        target: t, wavBlob: wav, durationSec: dur, signal: ac.signal,
      });
      if (!alive || abort !== ac) return;
      abort = null; phase = 'idle'; result = r; error = null;
      SFX?.play(r?.match === 'exact' ? 'correct' : r?.match === 'close' ? 'close' : 'wrong', { app });
      paint();
      node.dispatchEvent(new CustomEvent('repeat:result', { bubbles: true, detail: { target: t, result: r, context } }));
    } catch (e) {
      if (!alive || abort !== ac) return;
      abort = null; phase = 'idle';
      if (e?.code === 'aborted') { paint(); return; }
      if (e?.code !== 'rate_limit') console.warn('repeat: check failed', e?.code || e);
      const noKey = e?.code === 'no_key' || (e?.code === 'auth' && /no gemini api key/i.test(String(e?.message || '')));
      setError(repeatErrorMessage(e), noKey || e?.code === 'auth' || e?.code === 'model');
    }
  }

  function cancelRec() {
    endRecTimers();
    SFX?.setRecording(false, sfxKey);
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; }
    if (recording === inst) recording = null;
  }

  /** Stop everything this control is doing (recording is discarded; result stays). */
  function halt() {
    if (phase === 'recording' || phase === 'starting') { cancelRec(); phase = 'idle'; }
    if (abort) { abort.abort(); abort = null; if (phase === 'checking') phase = 'idle'; }
    if (speaking) { stopSpeaking(); speaking = false; speakTok++; }
    stopMine();
    if (alive) paint();
  }

  node.addEventListener('click', (ev) => {
    const b = ev.target.closest('button, a');
    if (!b || !node.contains(b)) return;
    if (b.matches('[data-rpt-hear]')) { ev.stopPropagation(); hear(); return; }
    if (b.matches('[data-rpt-say]')) {
      ev.stopPropagation();
      if (phase === 'recording') stopRec();
      else if (phase === 'idle') startRec();
      return;
    }
    if (b.matches('[data-rpt-mine]')) { ev.stopPropagation(); playMine(); return; }
    if (b.matches('.rpt-link')) { ev.preventDefault(); ev.stopPropagation(); app.navigate?.('#/settings'); }
  });

  paint();

  const cleanup = () => {
    if (!alive) return;
    halt();
    alive = false;
    live.delete(inst);
    if (attemptUrl) { URL.revokeObjectURL(attemptUrl); attemptUrl = null; }
    node.remove();
  };
  cleanup.node = node;
  cleanup.halt = halt;
  return cleanup;
}

// ---------------------------------------------------------------------------------------------------------------
// Host: keeps controls (and their state) across a view's innerHTML repaints
// ---------------------------------------------------------------------------------------------------------------

/**
 * const host = createRepeatHost(app, { style, context });
 * In the view's template: ${raw(host.slot(key, { ja, en }))} where the control should appear.
 * After every repaint: host.sync(root). On view cleanup: host.destroy().
 */
export function createRepeatHost(app, defaults = {}) {
  const targets = new Map(); // key -> { target, opts }
  const mounted = new Map(); // key -> cleanup
  return {
    slot(key, target, opts = {}) {
      const k = String(key);
      targets.set(k, { target, opts });
      return `<div class="rpt-slot" data-rpt-slot="${escapeHtml(k)}"></div>`;
    },
    sync(root) {
      for (const el of root.querySelectorAll('[data-rpt-slot]')) {
        const k = el.dataset.rptSlot;
        const spec = targets.get(k);
        if (!spec) continue;
        let c = mounted.get(k);
        if (c) { if (c.node.parentNode !== el) el.appendChild(c.node); continue; }
        c = mountRepeat(el, app, { ...defaults, ...spec.opts, target: spec.target });
        mounted.set(k, c);
      }
      for (const [k, c] of mounted) if (!c.node.isConnected) { c(); mounted.delete(k); }
    },
    haltAll() { for (const c of mounted.values()) c.halt(); },
    destroy() { for (const c of mounted.values()) c(); mounted.clear(); targets.clear(); },
  };
}
