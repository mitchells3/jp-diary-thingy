// session.js — 練習 live chat (#/practice/<id>) and the read-only summary of an ended session.
// All model/user text is rendered via html`` (auto-escaped) or textContent — never raw.
import { activeLang } from '../lang.js';
import { html, raw, formatDateJa, formatTime, formatDuration, averageScore, completedUserTurns, isCompletedUserTurn, MISTAKE_LABEL } from '../util.js';
import { speak, stopSpeaking, isTTSAvailable, styleForScenario } from '../tts.js';
import { icons } from './icons.js';
import { createRepeatHost, stopAllRepeats, isRepeatRecording } from '../repeat.js';
import { createTutorHost, diffRows, inlineDiff, severityTag } from './tutor.js';
import { feedbackPrefs, focusKeys, flagTurn } from '../feedback.js';
import { prefsPanel, bindPrefs } from './feedback-prefs.js';
import { groupTurnMistakes, inferSeverity } from '../feedback.js';
import { mountOffline } from './offline.js';

const REC_ERRORS = {
  permission: 'Microphone access is blocked. On iPhone: Settings → Apps → Safari (or this app) → Microphone, or tap “aA” → Website Settings → Microphone → Allow. You can still type.',
  unsupported: 'Recording isn’t supported in this browser — you can still type your answers.',
  no_device: 'No microphone is available — it may be in use by another app. You can still type.',
};
const SCORE_LABELS = [['grammar', 'Grammar', '文法'], ['vocabulary', 'Vocabulary', '語彙'], ['fluency', 'Fluency', '流暢さ'], ['naturalness', 'Naturalness', '自然さ']];
const TYPE_LABEL = { grammar: 'grammar', particle: 'particle', conjugation: 'conjugation', vocab: 'vocab', word_choice: 'word choice', register: 'politeness', other: 'other' };
// Sound effects (lazy; silent if js/sfx.js can't load). app.isRecording mutes them while the mic is open.
let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});

const T_KIND = { grammar: 'Grammar', word: 'Word', expression: 'Expression', correction: 'Say it right' };
const MIN_REC_SEC = 1;
const small = (svg, n = 18) => svg.replace(/width="\d+" height="\d+"/, `width="${n}" height="${n}"`);

/** Normalised pattern key: "〜ようと思う" == "ようと思う", drops "(means)" style notes. */
const pkey = (s) => String(s || '').replace(/\(.*?\)|（.*?）/g, '').replace(/[\s〜~～・。、,.]/g, '');
function samePattern(a, b) {
  const x = pkey(a), y = pkey(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 2 && (x.includes(y) || y.includes(x))));
}
/** Per key pattern: 'ok' (used correctly at least once) | 'tried' (used, never correctly) | null. */
export function patternStatuses(prep, turns) {
  const kps = prep?.keyPatterns || [];
  const out = kps.map(() => null);
  for (const t of turns || []) {
    if (!isCompletedUserTurn(t)) continue;
    for (const p of t.patternsUsed || []) {
      const i = kps.findIndex((k) => samePattern(k.ja, p.ja));
      if (i < 0) continue;
      if (p.correct) out[i] = 'ok'; else if (!out[i]) out[i] = 'tried';
    }
  }
  return out;
}

const diffView = diffRows; // v7: readable chunks (js/feedback.js chunkDiff)

function scoreBars(scores) {
  const avg = averageScore(scores);
  return html`<div class="scores">
    <div class="score-overall"><span class="score-big">${avg ?? '—'}</span><span class="muted">overall</span></div>
    <ul class="score-bars">${SCORE_LABELS.map(([k, en, ja]) => {
      const v = Math.max(0, Math.min(100, Math.round(Number(scores?.[k]) || 0)));
      return html`<li><span class="score-name">${en} <span lang="ja" class="muted">${ja}</span></span>
        <span class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" aria-label="${en}"><span style="width:${v}%"></span></span>
        <span class="score-val">${v}</span></li>`;
    })}</ul></div>`;
}

const turnKey = (t, i) => `${t.role}-${t.at || i}`;

export async function render(root, app, id) {
  let s = app.getSession(id) || (await app.db.getSession(id).catch(() => null));
  if (!s) {
    root.innerHTML = String(html`<header class="page-head"><a class="back-btn" href="#/practice" aria-label="Back">${raw(icons.back)}</a><h1>Session not found</h1></header>
      <div class="card"><p>This practice session doesn’t exist (it may have been discarded or deleted).</p><a class="btn btn-primary" href="#/practice">Back to Practice</a></div>`);
    return;
  }
  try { await app.loadPractice(); } catch { /* the session's scenario snapshot is enough */ }

  const offs = [];
  let alive = true;
  let mode = null; // 'live' | 'done'
  const openFix = new Set(), enToggled = new Set();
  let prepOpen = completedUserTurns(s).length < 2;
  let showModel = false, chipInfo = -1, hintOpen = false;
  let speakingKey = null;
  let ctrl = null, recBusy = false, recTimer = 0, lastLevel = 0;
  let player = null, playerUrl = null;
  let lastCount = -1;
  // Enter-to-send only with a real keyboard + mouse; anything with touch (phones, tablets) uses the Send button.
  const isDesktop = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches && !(navigator.maxTouchPoints > 0);
  const $ = (sel) => root.querySelector(sel);

  const userTurnCount = () => completedUserTurns(s).length;
  const lastTurn = () => s.turns[s.turns.length - 1];
  const lastFailed = () => { const t = lastTurn(); return t?.role === 'user' && !!(t.error || t.pending) && !app.turnBusy.has(s.id); };
  const rate = () => Number(app.settings.ttsRate) || 0.95;
  // Delivery style for the Gemini voice, matched to the scenario's character.
  const voiceStyle = () => styleForScenario(s?.scenario || {});
  // "Say it again" controls under corrections (kept alive across repaints).
  const repeats = createRepeatHost(app, { style: voiceStyle(), context: 'session' });
  let fixesOpen = false, prefsOpen = false;
  // v7: "Ask why?" tutor — threads stored on session.tutor
  const tutor = createTutorHost(app, { kind: 'session', id: s.id });
  const turnCtx = (t, c) => ({ original: t.ja, corrected: c.corrected, explanation: c.note || '', type: c.type, severity: inferSeverity({ ...c, explanation: c.note }),
    source: 'session', scenario: s.scenario?.titleEn || '', register: s.scenario?.register || '' });

  // ---------- fragments ----------
  function headerHtml(live) {
    const n = userTurnCount();
    return html`<header class="page-head session-head">
      <a class="back-btn" href="#/practice" data-back aria-label="Back to Practice">${raw(icons.back)}</a>
      <div class="grow">
        <p class="eyebrow">${live ? html`${s.scenario?.titleEn || ''} · <span data-count>${n} turn${n === 1 ? '' : 's'}</span>` : html`${formatDateJa(s.date)} ${formatTime(s.createdAt)} · ${n} turn${n === 1 ? '' : 's'}`}</p>
        <h1 lang="ja" class="session-title">${s.scenario?.titleJa || '練習'}</h1>
      </div>
      ${live ? html`<button class="btn btn-secondary btn-small" data-end>End</button>` : ''}
    </header>`;
  }

  function prepHtml() {
    const p = s.prep;
    if (!p) return '';
    const st = patternStatuses(p, s.turns);
    const kps = p.keyPatterns || [];
    const okCount = st.filter((x) => x === 'ok').length;
    const info = chipInfo >= 0 ? kps[chipInfo] : null;
    return html`<details class="card prep-card" data-prepdetails ${prepOpen ? 'open' : ''}>
      <summary><span class="label">使ってみよう · Key patterns</span>
        <span class="prep-count small ${okCount ? 'ok' : ''}">${okCount}/${kps.length} used ✓</span></summary>
      <div class="kp-chips">${kps.map((k, i) => html`<button class="kp-chip ${st[i] ? `kp-${st[i]}` : ''} ${chipInfo === i ? 'sel' : ''}" data-kp="${i}" aria-pressed="${chipInfo === i}"
          aria-label="${k.ja}${st[i] === 'ok' ? ', used correctly' : st[i] === 'tried' ? ', tried' : ''}">${st[i] === 'ok' ? html`<span class="kp-mark" aria-hidden="true">✓</span>` : st[i] === 'tried' ? html`<span class="kp-mark" aria-hidden="true">△</span>` : ''}<span lang="ja">${k.ja}</span>${k.targetId ? html`<span class="kp-target" title="One of your practice targets" lang="ja">目標</span>` : ''}</button>`)}</div>
      ${info ? html`<div class="kp-info">
        ${info.meaning ? html`<p><b>${info.meaning}</b></p>` : ''}
        ${info.example ? html`<p lang="ja" class="kp-ex">${info.example}</p>` : ''}${info.exampleEn ? html`<p class="small muted">${info.exampleEn}</p>` : ''}
        ${info.why ? html`<p class="small muted">${info.why}</p>` : ''}
        ${info.targetId ? html`<p class="small"><span class="tkind" lang="ja">今日の目標</span> One of your practice targets — using it correctly here counts toward mastering it.</p>` : ''}
      </div>` : ''}
      ${p.tip ? html`<p class="prep-tip small">${raw(small(icons.bulb, 16))}<span>${p.tip}</span></p>` : ''}
      ${p.modelAnswer?.ja ? html`<button class="btn btn-ghost btn-small" data-model aria-expanded="${showModel}">${showModel ? 'Hide model answer' : 'Show model answer'}</button>
        ${showModel ? html`<div class="model-answer"><div class="model-row"><p lang="ja">${p.modelAnswer.ja}</p>
          <button class="mini-btn" data-speakmodel aria-label="Play model answer">${raw(icons.speaker)}</button></div>
          ${p.modelAnswer.en ? html`<p class="small muted">${p.modelAnswer.en}</p>` : ''}</div>` : ''}` : ''}
      ${s.scenario?.userRole ? html`<p class="small muted prep-role"><b>Your role:</b> ${s.scenario.userRole}</p>` : ''}
      ${prefsPanel(app, { show: ['style', 'narrow'], open: prefsOpen })}
    </details>`;
  }

  /** v8: the partner's reply with the recast (the learner's fix, said back naturally) subtly underlined. */
  function recastJa(t, i) {
    const prev = s.turns[i - 1];
    const rc = prev?.role === 'user' ? String(prev.correction?.recast || '') : '';
    const ja = String(t.ja || '');
    const k = rc ? ja.indexOf(rc) : -1;
    if (k < 0 || feedbackPrefs(app.settings).style === 'explicit') return ja;
    return html`${ja.slice(0, k)}<span class="recast" title="Said back the natural way">${rc}</span>${ja.slice(k + rc.length)}`;
  }
  const focus = () => focusKeys(s.prep?.keyPatterns || [], app.targets?.().find((x) => x.id === app.settings.todayTarget?.id)?.ja || '');

  function aiBubble(t, i) {
    const k = turnKey(t, i);
    const showEn = !!t.en && (t.showEn ? !enToggled.has(k) : enToggled.has(k));
    return html`<li class="msg msg-ai ${t.showEn ? 'msg-prompt-en' : ''}" data-k="${k}">
      <div class="bubble">
        ${t.showEn && showEn ? html`<p class="msg-en-main">${t.en}</p>` : ''}
        <p lang="ja" class="msg-ja">${recastJa(t, i)}</p>
        ${showEn && !t.showEn ? html`<p class="msg-en">${t.en}</p>` : ''}
      </div>
      <div class="msg-tools">
        <button class="mini-btn ${speakingKey === k ? 'speaking' : ''}" data-speak="${i}" aria-label="${speakingKey === k ? 'Stop' : 'Play this line'}">${raw(speakingKey === k ? icons.stopSmall : icons.speaker)}</button>
        ${t.en ? html`<button class="mini-btn mini-text" data-en="${k}" aria-pressed="${showEn}" aria-label="${showEn ? 'Hide English' : 'Show English'}">EN</button>` : ''}
      </div>
    </li>`;
  }

  function userBubble(t, i, readOnly) {
    const k = turnKey(t, i);
    const busy = app.turnBusy.has(s.id) && i === s.turns.length - 1;
    const c = t.correction;
    // v8 Pedagogy: narrow focus (only target + major errors flagged) and feedback style (recast / notes / explicit)
    const fp = feedbackPrefs(app.settings);
    const flagged = flagTurn(c, { narrow: fp.narrow, keys: focus() });
    const needsFix = !!(c?.needed && c.corrected) && flagged;
    const quietNote = !!(c?.needed && c.corrected) && !flagged; // narrow focus: a smaller note, behind the ✓ chip
    const recastOnly = fp.style === 'recast' && !readOnly && !!(c?.needed && c.corrected);
    const inlineShown = fp.style === 'explicit' || (fp.style === 'notes' && !c?.recast); // notes: the reply already modelled it
    const pron = Array.isArray(t.pronunciation) ? t.pronunciation : [];
    const pats = Array.isArray(t.patternsUsed) ? t.patternsUsed : [];
    const unclear = !t.pending && !t.error && !String(t.ja || '').trim();
    const done = isCompletedUserTurn(t);
    const open = openFix.has(k);
    let status = '';
    if (busy) {
      status = html`<span class="turn-state">${t.mode === 'voice' ? 'Sending your voice…' : 'Sending…'}</span>`;
    } else if ((t.error || t.pending) && t.queued && typeof navigator !== 'undefined' && navigator.onLine === false && !readOnly) {
      // v8: sent while offline — kept, and re-sent automatically when the connection comes back
      status = html`<div class="turn-error turn-queued" role="status"><p>Waiting for a connection — this sends by itself when you’re back online.</p>
        <div class="btn-row"><button class="btn btn-ghost btn-small" data-discard>Discard</button></div></div>`;
    } else if (t.error || t.pending) {
      status = html`<div class="turn-error" role="alert"><p>${t.error || 'Not sent — the app was closed while waiting for Gemini.'}</p>
        ${readOnly ? '' : html`<div class="btn-row"><button class="btn btn-primary btn-small" data-retry>Retry</button><button class="btn btn-ghost btn-small" data-discard>Discard</button></div>`}</div>`;
    } else if (unclear) {
      status = html`<span class="turn-state">Couldn’t catch that — not counted. Try again.</span>`;
    } else if (recastOnly) {
      status = html`<span class="fb-chip fb-recast" title="Your partner said it back the natural way — notes are in the summary">↻ said back</span>
        ${pats.filter((p) => p.correct).map((p) => html`<span class="fb-pat" lang="ja">✓ ${p.ja}</span>`)}`;
    } else {
      status = html`<button class="fb-chip ${needsFix ? 'fb-fix' : 'fb-ok'}" data-fix="${k}" aria-expanded="${open}" aria-label="${needsFix ? 'Show correction' : quietNote ? 'Looks fine for today’s focus — show the smaller note' : 'Looks natural — show notes'}">${needsFix ? (c?.recast && !inlineShown ? '✎ note' : '✎ fix') : quietNote ? '✓ · 1 note' : '✓'}${pron.length ? html` <span class="fb-dot" lang="ja">発音</span>` : ''}</button>
        ${pats.filter((p) => p.correct).map((p) => html`<span class="fb-pat" lang="ja">✓ ${p.ja}</span>`)}`;
    }
    return html`<li class="msg msg-user ${(t.error || t.pending) && !busy ? 'failed' : ''} ${busy ? 'pending' : ''} ${unclear ? 'unclear' : ''}" data-k="${k}">
      <div class="bubble">
        ${t.mode === 'voice' ? html`<button class="voice-chip" data-play="${i}" aria-label="Replay your recording">${raw(icons.micTiny)}<span>${formatDuration(t.durationSec)}</span>${raw(icons.play)}</button>` : ''}
        ${t.ja ? html`<p lang="ja" class="msg-ja">${t.ja}</p>` : html`<p class="msg-ja muted small">${t.pending || t.error ? 'voice reply' : '(unclear)'}</p>`}
      </div>
      <div class="msg-meta">${status}</div>
      ${done && needsFix && !open && inlineShown && !recastOnly ? html`<button type="button" class="turn-diff" data-fix="${k}" aria-label="Correction: ${c.corrected}. Tap for details">${inlineDiff(t.ja, c.corrected)}</button>` : ''}
      ${done && open && !recastOnly ? html`<div class="fix-panel">
        ${needsFix || quietNote ? html`${diffView(t.ja, c.corrected)}${c.note ? html`<p class="explain">${c.type && c.type !== 'none' ? html`<span class="tag tag-${c.type}">${TYPE_LABEL[c.type] || c.type}</span> ` : ''}${c.note}</p>` : ''}
          <div class="fb-foot">${severityTag(inferSeverity({ ...c, explanation: c.note }))}${raw(tutor.button(turnCtx(t, c)))}</div>${raw(repeats.slot(`fix:${k}`, { ja: c.corrected }))}`
          : html`<p class="explain"><b class="ok-text">Natural — nothing to fix.</b>${c?.note ? html` ${c.note}` : ''}</p>`}
        ${pron.length ? html`<ul class="pron-list">${pron.map((p) => html`<li><b lang="ja">${p.word}</b> — ${p.issue}${p.tip ? html`<br><span class="tip">Tip: ${p.tip}</span>` : ''}</li>`)}</ul>` : ''}
        ${pats.length ? html`<ul class="pat-list">${pats.map((p) => html`<li><span class="${p.correct ? 'ok-text' : 'warn-text'}">${p.correct ? '✓' : '△'}</span> <b lang="ja">${p.ja}</b>${p.note ? html` — ${p.note}` : ''}</li>`)}</ul>` : ''}
      </div>` : ''}
    </li>`;
  }

  function chatHtml(readOnly) {
    const items = s.turns.map((t, i) => (t.role === 'ai' ? aiBubble(t, i) : userBubble(t, i, readOnly)));
    if (!readOnly && app.turnBusy.has(s.id)) {
      items.push(html`<li class="msg msg-ai typing"><div class="bubble" aria-label="Gemini is replying"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="typing-info small muted" data-typing></span></div></li>`);
    }
    return html`${items}`;
  }

  // ---------- live view ----------
  let offlineOff = null; // v8 offline banner (re-mounted with the live view)
  offs.push(() => offlineOff?.());
  function paintLive() {
    mode = 'live';
    root.classList.add('view-session');
    root.innerHTML = String(html`${headerHtml(true)}
      <div class="card" data-offline hidden></div>
      <div data-prep>${prepHtml()}</div>
      <ol class="chat" data-chat aria-live="polite"></ol>
      <div class="composer" data-composer>
        <div class="hint-pop" data-hintpop hidden></div>
        <div class="rec-err small" data-recerr role="alert" hidden></div>
        <div class="composer-row">
          <button class="icon-btn hint-btn" data-hint aria-label="Hint: what could I say?" title="Hint">${raw(icons.bulb)}</button>
          <div class="composer-field">
            <textarea class="composer-input" data-input rows="1" lang="ja" enterkeyhint="${isDesktop ? 'send' : 'enter'}" autocomplete="off" autocapitalize="off" spellcheck="false"
              placeholder="日本語で返事…" aria-label="Your reply in Japanese"></textarea>
            <div class="rec-live" data-reclive hidden><span class="rec-dot" aria-hidden="true"></span><span class="rec-time" data-rectime>0:00</span>
              <span class="small muted rec-live-hint">Listening… ■ sends</span>
              <button class="mini-btn mini-text" data-reccancel>Cancel</button></div>
          </div>
          <button class="mic-btn" data-mic aria-label="Record a voice reply"></button>
          <button class="send-btn" data-send aria-label="Send">${raw(icons.send)}</button>
        </div>
      </div>`);
    offlineOff?.(); offlineOff = mountOffline(root.querySelector('[data-offline]'), app, 'session', { onChange: () => { if (mode === 'live' && typeof paintChat === 'function') { try { paintChat(); } catch { /* */ } } } });
    const input = $('[data-input]');
    input.addEventListener('input', () => { autoGrow(); syncComposer(); });
    let composing = false;
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.shiftKey || e.altKey) return;
      if (e.isComposing || e.keyCode === 229 || composing) return; // the IME is converting: Enter picks the kanji
      if (!isDesktop) return; // phones: Enter = new line; send with the button
      e.preventDefault();
      sendText();
    });
    input.addEventListener('focus', () => { if (!isDesktop) document.body.classList.add('composing'); setTimeout(onViewport, 60); setTimeout(onViewport, 350); });
    // Wait for the tap that caused the blur to finish before the composer moves back above the tab bar.
    input.addEventListener('blur', () => setTimeout(() => {
      if (document.activeElement !== input) document.body.classList.remove('composing');
      onViewport();
    }, 300));
    const comp = $('[data-composer]');
    // Composer buttons must not take focus from the text box: blurring it would hide the keyboard and shift
    // the composer mid-tap (the tap could then land on the wrong thing). Keyboard stays up, like a chat app.
    comp.addEventListener('mousedown', (e) => { if (e.target.closest('button') && document.activeElement === input) e.preventDefault(); });
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => padForComposer());
      ro.observe(comp);
      offs.push(() => ro.disconnect());
    }
    paintChat(true);
    syncComposer();
    onViewport();
  }

  function paintHeaderCount() {
    const el = $('[data-count]');
    if (el) { const n = userTurnCount(); el.textContent = `${n} turn${n === 1 ? '' : 's'}`; }
  }
  function paintPrep() { const el = $('[data-prep]'); if (el) el.innerHTML = String(prepHtml()); }

  function paintChat(forceScroll = false) {
    const el = $('[data-chat]');
    if (!el) return;
    el.innerHTML = String(chatHtml(false));
    repeats.sync(root);
    const count = s.turns.length + (app.turnBusy.has(s.id) ? 1 : 0);
    if (forceScroll || count !== lastCount) scrollToBottom(lastCount >= 0);
    lastCount = count;
    tickTyping();
  }

  function scrollToBottom(smooth = true) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    });
  }

  function syncComposer() {
    const input = $('[data-input]'), send = $('[data-send]'), mic = $('[data-mic]'), hint = $('[data-hint]');
    if (!input) return;
    const busy = app.turnBusy.has(s.id);
    const failed = lastFailed();
    const recording = !!ctrl || recBusy;
    send.disabled = busy || failed || recording || !input.value.trim();
    mic.disabled = (busy || failed) && !ctrl;
    hint.disabled = recording;
    input.placeholder = failed ? 'Retry or discard ↑' : (activeLang() === 'ko' ? '한국어로 대답…' : '日本語で返事…');
    mic.classList.toggle('is-recording', !!ctrl);
    mic.innerHTML = `<span class="mic-ring" data-micring aria-hidden="true"></span>${ctrl ? icons.stopSmall : icons.micSmall}`;
    mic.setAttribute('aria-label', ctrl ? 'Stop and send' : 'Record a voice reply');
    $('[data-reclive]').hidden = !ctrl;
    input.hidden = !!ctrl;
  }

  function autoGrow() {
    const input = $('[data-input]');
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight + 2, 132)}px`;
  }

  function padForComposer() {
    const comp = $('[data-composer]');
    if (!comp) return;
    root.style.setProperty('--composer-h', `${comp.offsetHeight}px`);
    document.documentElement.style.setProperty('--composer-top', `${window.innerHeight - comp.getBoundingClientRect().top}px`);
  }

  // Keep the composer above the on-screen keyboard (iOS overlays the keyboard on the layout viewport).
  function onViewport() {
    const comp = $('[data-composer]');
    if (!comp) return;
    const vv = window.visualViewport;
    const kb = vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
    const open = kb > 80;
    document.body.classList.toggle('kb-open', open);
    const tab = document.querySelector('.tabbar');
    const tabH = tab && getComputedStyle(tab).display !== 'none' ? Math.max(0, Math.round(window.innerHeight - tab.getBoundingClientRect().top)) : 0;
    // sit exactly on the tab bar (its real height varies with fonts/safe area), or on the keyboard
    comp.style.bottom = open ? `${kb}px` : `${tabH}px`;
    root.style.setProperty('--tabbar-h', `${tabH}px`);
    padForComposer();
  }
  window.addEventListener('resize', onViewport);
  offs.push(() => window.removeEventListener('resize', onViewport));
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onViewport);
    window.visualViewport.addEventListener('scroll', onViewport);
    offs.push(() => {
      window.visualViewport.removeEventListener('resize', onViewport);
      window.visualViewport.removeEventListener('scroll', onViewport);
    });
  }

  function tickTyping() {
    const el = $('[data-typing]');
    if (!el) return;
    const p = app.progress.get(`turn:${s.id}`);
    const sec = p ? Math.floor((Date.now() - p.startedAt) / 1000) : 0;
    el.textContent = '';
    if (p?.attempt > 1) el.append(`trying ${p.model}… `);
    if (sec >= 4) el.append(`${sec}s `);
    if (sec >= 12) {
      const b = document.createElement('button');
      b.className = 'mini-btn mini-text'; b.dataset.cancelturn = '1'; b.textContent = 'Cancel';
      el.append(b);
    }
  }
  const typingTimer = setInterval(tickTyping, 1000);
  offs.push(() => clearInterval(typingTimer));

  // ---------- sending ----------
  async function runTurn(input) {
    hintOpen = false; paintHint();
    try {
      const r = await app.sendTurn(s.id, input);
      if (alive && r?.turn && !r.turn.unclear) { // light per-turn feedback (quiet for a recast-only / out-of-focus correction)
        const fp = feedbackPrefs(app.settings);
        const c = r.turn.correction;
        if (!c?.needed) SFX?.play('correct', { app });
        else if (fp.style !== 'recast' && flagTurn(c, { narrow: fp.narrow, keys: focus() })) SFX?.play('close', { app });
      }
      if (alive && r?.reply && app.settings.autoSpeak !== false) {
        speakTurn(s.turns.findIndex((t) => t.role === 'ai' && t.at === r.reply.at));
      }
    } catch (e) {
      if (!alive) return;
      if (['unsent', 'busy', 'empty', 'nothing'].includes(e?.code)) app.toast(e.message, { kind: 'warn' });
      else if (e?.code === 'no_key') app.toast(e.message, { kind: 'warn', action: 'Settings', onAction: () => app.navigate('#/settings') });
      else console.warn('turn failed', e?.code || e); // shown inline on the turn, with Retry
    }
  }
  function sendText() {
    const input = $('[data-input]');
    const text = input.value.trim();
    if (!text || app.turnBusy.has(s.id) || ctrl) return;
    if (lastFailed()) { app.toast('Retry or discard the unsent turn first.', { kind: 'warn' }); return; }
    input.value = '';
    autoGrow();
    syncComposer();
    runTurn({ text });
  }

  // ---------- voice in ----------
  function showRecError(msg) { const el = $('[data-recerr]'); if (el) { el.textContent = msg; el.hidden = !msg; padForComposer(); } }
  function onLevel(level) {
    lastLevel = lastLevel * 0.6 + Math.max(0, Math.min(1, level)) * 0.4;
    const ring = $('[data-micring]');
    if (ring) { ring.style.transform = `scale(${1 + lastLevel * 0.7})`; ring.style.opacity = String(0.3 + lastLevel * 0.6); }
  }
  function setRecording(on) {
    app.isRecording = on;
    app.recordingHash = on ? location.hash : null;
    document.body.classList.toggle('recording', on);
  }
  function startRec() {
    showRecError('');
    const audio = app.audio;
    if (!audio) {
      app.toast('Loading the recorder… tap the mic again in a second.');
      app.loadAudio().catch(() => showRecError('The recorder failed to load. Check your connection and reload the app.'));
      return;
    }
    if (!audio.isRecordingSupported()) { showRecError(REC_ERRORS.unsupported); return; }
    stopAllRepeats(); // one recorder at a time
    stopSpeaking(); stopPlayer(); speakingKey = null;
    recBusy = true;
    SFX?.play('recStart', { app }); SFX?.setRecording(true, 'session'); // ≤70 ms, over before the mic opens
    let p;
    try { p = audio.startRecording({ onLevel }); } catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    syncComposer();
    p.then((c) => {
      recBusy = false;
      if (!alive) { try { c.cancel(); } catch { /* */ } return; }
      ctrl = c;
      setRecording(true);
      syncComposer();
      const t = $('[data-rectime]');
      if (t) t.textContent = '0:00';
      recTimer = setInterval(() => { if (ctrl && t) t.textContent = formatDuration(ctrl.elapsedSec()); }, 200);
    }).catch((e) => {
      recBusy = false;
      SFX?.setRecording(false, 'session');
      syncComposer();
      console.warn('startRecording failed', e?.code || e);
      showRecError(REC_ERRORS[e?.code] || e?.message || 'Could not start recording.');
    });
  }
  async function stopRec() {
    if (!ctrl || recBusy) return;
    const c = ctrl;
    recBusy = true;
    clearInterval(recTimer);
    let result;
    try { result = await c.stop(); } catch (e) {
      ctrl = null; recBusy = false; setRecording(false); SFX?.setRecording(false, 'session'); syncComposer();
      if (e?.code !== 'cancelled') showRecError(`Recording failed: ${e?.message || e}`);
      return;
    }
    ctrl = null; recBusy = false;
    setRecording(false);
    SFX?.setRecording(false, 'session'); SFX?.play('recStop', { app });
    syncComposer();
    if (!alive) return;
    if (!result?.blob || !result.blob.size || (result.durationSec || 0) < MIN_REC_SEC) {
      showRecError('That was too short — tap the mic, speak, then tap ■.');
      return;
    }
    runTurn({ blob: result.blob, mimeType: result.mimeType, durationSec: result.durationSec });
  }
  function cancelRec() {
    clearInterval(recTimer);
    SFX?.setRecording(false, 'session');
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } }
    const was = !!ctrl;
    ctrl = null; recBusy = false;
    if (was || app.recordingHash) setRecording(false);
    if (mode === 'live') syncComposer();
  }

  // ---------- audio out ----------
  function stopPlayer() {
    if (player) { try { player.pause(); } catch { /* */ } player = null; }
    if (playerUrl) { URL.revokeObjectURL(playerUrl); playerUrl = null; }
  }
  async function playUserAudio(i) {
    const t = s.turns[i];
    if (!t?.audioId) return;
    stopSpeaking(); stopPlayer();
    const rec = await app.db.getAudio(t.audioId);
    if (!rec?.blob) { app.toast('The recording for this turn is missing.', { kind: 'warn' }); return; }
    playerUrl = URL.createObjectURL(rec.blob);
    player = new Audio(playerUrl);
    player.addEventListener('ended', stopPlayer, { once: true });
    player.play().catch(() => app.toast('Couldn’t play the recording.', { kind: 'warn' }));
  }
  function repaint() { if (mode === 'live') paintChat(); else repaintDone(); }
  function speakTurn(i) {
    const t = s.turns[i];
    if (!t?.ja || ctrl || isRepeatRecording()) return;
    if (!isTTSAvailable()) { app.toast('Spoken replies aren’t available in this browser.', { kind: 'warn' }); return; }
    stopPlayer();
    const k = turnKey(t, i);
    speakingKey = k;
    repaint();
    speak(t.ja, { rate: rate(), style: voiceStyle() }).then(() => {
      if (!alive || speakingKey !== k) return;
      speakingKey = null;
      repaint();
    });
  }

  // ---------- hint ----------
  function currentHint() {
    for (let i = s.turns.length - 1; i >= 0; i--) {
      const t = s.turns[i];
      if (t.role === 'ai') { if (t.suggestion?.ja) return t.suggestion; break; }
    }
    const m = s.prep?.modelAnswer;
    if (!m?.ja) return null;
    const first = (m.ja.match(/^[^。！？!?]+[。！？!?]?/) || [m.ja])[0];
    return { ja: first, en: '', fromModel: true };
  }
  function paintHint() {
    const el = $('[data-hintpop]');
    if (!el) return;
    const h = hintOpen ? currentHint() : null;
    el.hidden = !hintOpen;
    $('[data-hint]')?.classList.toggle('on', hintOpen);
    $('[data-hint]')?.setAttribute('aria-expanded', String(hintOpen));
    el.innerHTML = !hintOpen ? '' : String(h
      ? html`<div class="hint-head"><span class="label">${h.fromModel ? 'From the model answer' : 'You could say'}</span>
          <button class="mini-btn" data-hintclose aria-label="Close hint">${raw(icons.close)}</button></div>
        <p lang="ja" class="hint-ja">${h.ja}</p>${h.en ? html`<p class="small muted">${h.en}</p>` : ''}
        <p class="small muted">Say it in your own words — or <button class="link-btn" data-hintuse>type it in</button>.</p>`
      : html`<div class="hint-head"><span class="label">Hint</span><button class="mini-btn" data-hintclose aria-label="Close hint">${raw(icons.close)}</button></div>
        <p class="small">No hint for this turn — try one of the key patterns above.</p>`);
    padForComposer();
  }

  // ---------- ended / summary view ----------
  function doneHtml() {
    const sum = s.summary;
    const busy = app.summaryBusy.has(s.id);
    let top = '';
    if (busy) {
      top = html`<div class="card status-card" role="status"><div class="spinner" aria-hidden="true"></div><div><p><b>Summarising your session…</b></p>
        <p class="small muted">Gemini is reading the whole conversation. This usually takes 10–30 seconds.</p></div></div>`;
    } else if (!sum) {
      top = html`<div class="card error-card" role="alert"><p><b>No summary yet.</b> ${s.error || ''}</p>
        ${app.settings.apiKey ? html`<button class="btn btn-primary" data-resum>Retry summary</button>` : html`<a class="btn btn-primary" href="#/settings">Add API key</a>`}</div>`;
    }
    const pr = Array.isArray(sum?.patternResults) ? sum.patternResults : [];
    const newCards = Number(s.cardsAdded) || 0;
    const nextT = Array.isArray(sum?.nextTargets) ? sum.nextTargets : [];
    return html`${headerHtml(false)}
      ${top}
      ${sum ? html`<section class="card">${scoreBars(sum.scores)}
        ${sum.summary ? html`<p class="summary">${sum.summary}</p>` : ''}
        ${sum.strengths?.length ? html`<ul class="strengths">${sum.strengths.map((x) => html`<li>${raw(icons.check)}<span>${x}</span></li>`)}</ul>` : ''}
        ${sum.focusNext ? html`<div class="focus"><span class="label">Next time, focus on</span><p>${sum.focusNext}</p></div>` : ''}
      </section>
      ${pr.length ? html`<section class="card"><h2 class="card-title">Key patterns <span lang="ja" class="muted">使えた？</span></h2>
        <ul class="pr-list">${pr.map((p) => {
          const v = p.used && p.correct ? ['ok', '✓', 'Used correctly'] : p.used ? ['warn', '△', 'Used, not quite right'] : ['miss', '—', 'Not used'];
          return html`<li class="pr pr-${v[0]}"><span class="pr-mark" aria-label="${v[2]}">${v[1]}</span><div><b lang="ja">${p.ja}</b>${p.targetId ? html` <span class="tkind" lang="ja">目標</span>` : ''}
            ${p.note ? html`<p class="small muted">${p.note}</p>` : ''}</div></li>`;
        })}</ul></section>` : ''}
      ${groupsHtml()}
      ${fixesHtml()}
      <section class="card"><h2 class="card-title">Added for you</h2>
        <p class="added-row">${raw(small(icons.review))}<span><b>${newCards}</b> new review card${newCards === 1 ? '' : 's'}${newCards ? html` · <a href="#/review">Review →</a>` : ''}</span></p>
        ${nextT.length ? html`<div class="tnext"><span class="label">Coming up in “Use this today”</span>
          <ul>${nextT.map((n) => html`<li><b lang="ja">${n.ja}</b> <span class="tkind">${T_KIND[n.kind] || ''}</span>${n.meaning ? html` — ${n.meaning}` : ''}</li>`)}</ul></div>` : html`<p class="small muted">No new practice targets this time.</p>`}
      </section>` : ''}
      <section class="card transcript-card">
        <details ${sum ? '' : 'open'}><summary class="card-title">Conversation <span class="muted">${s.turns.length} lines</span></summary>
          <ol class="chat chat-readonly" data-chat>${chatHtml(true)}</ol></details>
      </section>
      <section class="actions">
        <button class="btn btn-secondary" data-again>Practise again</button>
        <button class="btn btn-danger-ghost" data-delsession>${raw(icons.trash)} Delete</button>
      </section>
      <p class="muted small center">AI feedback can be wrong — trust your teacher and your ears.</p>`;
  }
  /** v7 summary: this session's corrections grouped by mistake type (most serious first), each with "Ask why?". */
  function groupsHtml() {
    const groups = groupTurnMistakes(s.turns);
    if (!groups.length) return '';
    const total = groups.reduce((n, g) => n + g.count, 0);
    return html`<section class="card fbg-groups"><h2 class="card-title">Mistakes by type <span lang="ja" class="muted">間違いの種類</span></h2>
      <p class="small muted">${total} correction${total === 1 ? '' : 's'} · most important first</p>
      ${groups.map((g) => html`<div class="fbg-group" data-fbgroup="${g.type}">
        <h3 class="fbg-head"><span>${(MISTAKE_LABEL[g.type] || [])[1] || g.type}</span> <span lang="ja" class="muted small">${(MISTAKE_LABEL[g.type] || [])[0] || ''}</span>
          <span class="fbg-count">×${g.count}</span>${severityTag(g.severity)}</h3>
        <ul class="fbg-list">${g.items.map((it) => {
          const t = s.turns[it.index];
          return html`<li><p class="fbg-line">${inlineDiff(it.original, it.corrected)}</p>${it.note ? html`<p class="small muted">${it.note}</p>` : ''}
            <div class="fb-foot">${raw(tutor.button(turnCtx(t, t.correction)))}</div></li>`;
        })}</ul></div>`)}
    </section>`;
  }
  /** Summary: every corrected sentence from this session, to say again (collapsed). */
  function fixesHtml() {
    const fixes = [];
    const seen = new Set();
    s.turns.forEach((t, i) => {
      const c = t.role === 'user' && isCompletedUserTurn(t) ? t.correction : null;
      if (!c?.needed || !String(c.corrected || '').trim() || seen.has(c.corrected)) return;
      seen.add(c.corrected);
      fixes.push({ t, c, k: turnKey(t, i) });
    });
    if (!fixes.length) return '';
    const shown = fixes.slice(0, 10);
    return html`<section class="card"><details class="rpt-group" data-fixesgroup ${fixesOpen ? 'open' : ''}>
      <summary><span class="card-title">Say it again <span lang="ja" class="muted">言い直し</span></span>
        <span class="muted small">${shown.length} corrected sentence${shown.length === 1 ? '' : 's'} · listen, then say each one</span></summary>
      <ol class="rpt-sents">${shown.map(({ t, c, k }) => html`<li><p lang="ja" class="rpt-sent">${c.corrected}</p>
        ${c.note ? html`<p class="small muted rpt-note">${c.note}</p>` : ''}${raw(repeats.slot(`sum:${k}`, { ja: c.corrected }))}</li>`)}</ol>
    </details></section>`;
  }
  function repaintDone() {
    const det = root.querySelector('.transcript-card details');
    const wasOpen = det ? det.open : null;
    root.innerHTML = String(doneHtml());
    if (wasOpen != null && s.summary) { const d = root.querySelector('.transcript-card details'); if (d) d.open = wasOpen; }
    repeats.sync(root);
  }
  function paintDone() {
    mode = 'done';
    root.classList.remove('view-session');
    root.style.removeProperty('--composer-h');
    document.documentElement.style.removeProperty('--composer-top');
    document.body.classList.remove('composing', 'kb-open');
    repaintDone();
  }
  function paintAll() {
    if (s.status === 'active') paintLive();
    else { paintDone(); window.scrollTo(0, 0); }
  }

  // ---------- events ----------
  root.addEventListener('toggle', (ev) => {
    if (ev.target.matches?.('[data-prepdetails]')) prepOpen = ev.target.open;
    if (ev.target.matches?.('[data-fixesgroup]')) fixesOpen = ev.target.open;
  }, true);
  // A repeat control is about to play or record: stop this view's own sounds first (one sound at a time).
  root.addEventListener('repeat:active', () => {
    stopPlayer();
    if (speakingKey) { stopSpeaking(); speakingKey = null; repaint(); }
  });
  root.addEventListener('click', async (ev) => {
    if (tutor.handle(ev)) return;
    const b = ev.target.closest('button, a');
    if (!b) return;
    if (b.matches('[data-back]')) {
      if (ctrl) { ev.preventDefault(); app.toast('Stop the recording first.', { kind: 'warn' }); }
      return;
    }
    if (b.matches('[data-send]')) { sendText(); return; }
    if (b.matches('[data-mic]')) { if (ctrl) stopRec(); else if (!recBusy) startRec(); return; }
    if (b.matches('[data-reccancel]')) { cancelRec(); return; }
    if (b.matches('[data-hint]')) { hintOpen = !hintOpen; paintHint(); return; }
    if (b.matches('[data-hintclose]')) { hintOpen = false; paintHint(); return; }
    if (b.matches('[data-hintuse]')) {
      const h = currentHint(); const input = $('[data-input]');
      if (h && input) { input.value = h.ja; autoGrow(); syncComposer(); input.focus(); }
      hintOpen = false; paintHint();
      return;
    }
    if (b.dataset.kp != null) { const i = Number(b.dataset.kp); chipInfo = chipInfo === i ? -1 : i; paintPrep(); return; }
    if (b.matches('[data-model]')) { showModel = !showModel; paintPrep(); return; }
    if (b.matches('[data-speakmodel]')) {
      if (!isTTSAvailable()) { app.toast('Spoken replies aren’t available in this browser.', { kind: 'warn' }); return; }
      stopPlayer(); speakingKey = null; speak(s.prep?.modelAnswer?.ja || '', { rate: rate(), style: voiceStyle() });
      return;
    }
    if (b.dataset.speak != null) {
      const i = Number(b.dataset.speak);
      if (speakingKey === turnKey(s.turns[i], i)) { stopSpeaking(); speakingKey = null; repaint(); }
      else speakTurn(i);
      return;
    }
    if (b.dataset.en) { const k = b.dataset.en; if (enToggled.has(k)) enToggled.delete(k); else enToggled.add(k); repaint(); return; }
    if (b.dataset.fix) { const k = b.dataset.fix; if (openFix.has(k)) openFix.delete(k); else openFix.add(k); repaint(); return; }
    if (b.dataset.play != null) { playUserAudio(Number(b.dataset.play)); return; }
    if (b.matches('[data-cancelturn]')) { app.cancelTurn(s.id); return; }
    if (b.matches('[data-retry]')) { runTurn({ retry: true }); return; }
    if (b.matches('[data-discard]')) {
      const t = lastTurn();
      const ok = await app.confirm({ title: 'Discard this turn?', body: t?.ja ? `「${t.ja.slice(0, 60)}」 will be removed (it stays in the text box so you can edit it).` : 'The recording will be removed.', ok: 'Discard', danger: true });
      if (!ok) return;
      const prevText = t?.mode === 'text' ? t.ja : '';
      await app.discardFailedTurn(s.id);
      const input = $('[data-input]');
      if (input && prevText && !input.value) { input.value = prevText; autoGrow(); syncComposer(); }
      return;
    }
    if (b.matches('[data-end]')) { await endFlow(); return; }
    if (b.matches('[data-resum]')) {
      try { await app.endSession(s.id); } catch (e) { if (alive) app.toast(app.friendlyTurnError(e, 'summary'), { kind: 'error' }); }
      return;
    }
    if (b.matches('[data-again]')) { app.openScenario = s.scenarioId; app.navigate('#/practice'); return; }
    if (b.matches('[data-delsession]')) {
      const ok = await app.confirm({ title: 'Delete this session?', body: 'The conversation and its recordings will be removed from this device. Review cards made from it are kept.', ok: 'Delete', danger: true });
      if (!ok) return;
      await app.deleteSession(s.id);
      app.toast('Session deleted.');
      app.navigate('#/practice');
    }
  });

  async function endFlow() {
    if (ctrl) { app.toast('Stop the recording first.', { kind: 'warn' }); return; }
    if (app.turnBusy.has(s.id)) { app.toast('Wait for the reply first.', { kind: 'warn' }); return; }
    const n = userTurnCount();
    const min = app.practiceMinTurns;
    if (!n) {
      const ok = await app.confirm({ title: 'Discard this session?', body: 'You haven’t sent any turns yet, so there’s nothing to summarise.', ok: 'Discard', danger: true });
      if (!ok) return;
      await app.endSession(s.id);
      app.toast('Session discarded.');
      app.navigate('#/practice');
      return;
    }
    const ok = await app.confirm({
      title: 'End this session?',
      body: `${n} turn${n === 1 ? '' : 's'}. Gemini will write a summary, add review cards and update your practice targets.${n < min ? ` (${min}+ turns count for your streak — you have ${n}.)` : ''}${lastFailed() ? ' Your unsent turn won’t be included.' : ''}`,
      ok: 'End & summarise',
    });
    if (!ok) return;
    stopSpeaking(); stopPlayer(); speakingKey = null;
    try {
      const r = await app.endSession(s.id);
      if (alive && r?.session?.status === 'summarized') { SFX?.play('complete', { app }); import('../decor.js').then((d) => d.stamp(null, 'complete', { app, delay: 420 })).catch(() => {}); }
      if (alive && r?.newCards) app.toast(`${r.newCards} new review card${r.newCards > 1 ? 's' : ''} added.`);
    } catch (e) {
      if (alive) app.toast(app.friendlyTurnError(e, 'summary'), { kind: 'error' });
    }
  }

  offs.push(bindPrefs(root, app, () => { if (mode === 'live') { paintPrep(); paintChat(); } else repaintDone(); }));
  root.addEventListener('toggle', (ev) => { if (ev.target.matches?.('[data-fbprefs]')) prefsOpen = ev.target.open; }, true);
  offs.push(app.on('session', (next) => {
    if (next?.id !== s.id || !alive) return;
    const wasActive = s.status === 'active';
    s = next;
    if (s.status !== 'active') { if (wasActive || mode !== 'done') { cancelRec(); paintAll(); } else repaintDone(); return; }
    if (mode === 'live') { paintHeaderCount(); paintPrep(); paintChat(); syncComposer(); if (hintOpen) paintHint(); }
  }));
  offs.push(app.on('sessions', () => {
    // deleted / discarded elsewhere (e.g. Delete all data) → leave the page
    if (alive && !app.getSession(s.id) && decodeURIComponent(location.hash) === `#/practice/${s.id}`) app.navigate('#/practice');
  }));
  offs.push(app.on('progress', (k) => { if (k === `turn:${s.id}`) tickTyping(); }));

  paintAll();
  if (s.status === 'active') {
    // route() scrolls to the top after rendering — jump to the newest message afterwards.
    setTimeout(() => { if (alive) scrollToBottom(false); }, 30);
    if (app.justStarted === s.id) {
      app.justStarted = null;
      if (app.settings.autoSpeak !== false && s.turns[0]?.role === 'ai') speakTurn(0);
    }
  }

  return () => {
    alive = false;
    offs.forEach((f) => f());
    repeats.destroy();
    tutor.destroy();
    cancelRec();
    stopSpeaking();
    stopPlayer();
    document.body.classList.remove('composing', 'kb-open');
    document.documentElement.style.removeProperty('--composer-top');
    root.classList.remove('view-session');
  };
}
