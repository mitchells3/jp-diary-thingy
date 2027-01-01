// fluency.js (view) — 4/3/2 fluency drill: #/practice/fluency
// Tell the same story three times in 90 / 60 / 45 s (or 3 / 2 / 1½ min). Each round is recorded and measured ON THE
// DEVICE (js/audio-analysis.js: pace, pauses, speaking-time ratio); the done screen compares the rounds. Optional: one
// Gemini call for a transcript of round 3 + 2 natural upgrades. Quiet mode (settings.quietMode today) → typed variant.
// History: settings.fluencyLog (js/fluency.js fluencyRecord). All text goes through html`` (escaped).
import { activeLang } from '../lang.js';
import { html, raw, localDateStr, formatDateShort } from '../util.js';
import * as F from '../fluency.js';
import { promptForDay, promptList, normPack, normRegister, randomIndex } from '../prompts.js';
import { quietOn } from '../daily.js';

let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const sfx = (name, app) => { try { SFX?.play?.(name, { app }); } catch { /* */ } };
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const MIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

function ensureCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href$="css/fluency.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/fluency.css', import.meta.url).href; document.head.appendChild(l);
}

/** Small multiples: one row per metric, a bar per round (R1 → R3, light → dark), values labelled. */
export function comparisonChart(cmp, nRounds) {
  return html`<div class="fl-chart" role="img" aria-label="${cmp.metrics.map((m) => `${m.label}: ${m.values.map((v) => F.fmtMetric(m, v)).join(', ')}`).join('; ')}">
    ${cmp.metrics.filter((m) => !(m.key === 'rate' && m.values.every((v) => !v))).map((m) => { // pace unknown (no syllables found) → no empty row
      const max = Math.max(...m.values.map((v) => Math.abs(v)), 1e-9);
      const badge = m.improved ? html`<span class="fl-delta good">${m.better === 'up' ? '▲' : '▼'} better${m.changePct != null ? ` ${Math.abs(m.changePct)}%` : ''}</span>`
        : m.worse ? html`<span class="fl-delta">${m.better === 'up' ? '▼' : '▲'}${m.changePct != null ? ` ${Math.abs(m.changePct)}%` : ''}</span>` : html`<span class="fl-delta muted">—</span>`;
      return html`<div class="fl-row" data-metric="${m.key}"><div class="fl-row-head"><span class="fl-mlabel">${m.label}${m.unit ? html` <span class="muted small">${m.unit}</span>` : ''}</span>${badge}</div>
        ${m.values.map((v, i) => html`<div class="fl-bar-line"><span class="fl-rlabel">R${i + 1}</span>
          <span class="fl-track"><i class="fl-bar r${Math.min(3, i + 1)}${nRounds === 2 && i === 1 ? ' r3' : ''}" style="width:${Math.max(2, (Math.abs(v) / max) * 100).toFixed(1)}%" title="Round ${i + 1}: ${F.fmtMetric(m, v)} ${m.unit}"></i></span>
          <span class="fl-val">${F.fmtMetric(m, v)}</span></div>`)}</div>`;
    })}</div>`;
}

export async function render(root, app) {
  ensureCss();
  const today = localDateStr();
  let alive = true, ctrl = null, timer = 0, autoStop = 0, abort = null;
  const urls = [];
  const opts = { pack: normPack(app.settings.promptPack), register: normRegister(app.settings.diaryRegister), lang: activeLang() };
  const daily = promptForDay(today, { ...opts, todayPrompt: app.settings.todayPrompt });
  const st = {
    phase: 'setup', // setup | ready | live | analysing | between | done
    mode: quietOn(app.settings, today) ? 'typed' : 'spoken',
    quiet: quietOn(app.settings, today),
    variant: F.normVariant(app.settings.fluencyVariant),
    topic: daily.prompt, topicIdx: daily.index, own: '', useOwn: false,
    rounds: [], idx: 0, remaining: 0, err: '', typed: '', wav: null,
    fb: null, fbBusy: false, fbErr: '', saved: false,
  };
  if (!app.audio) app.loadAudio?.().catch(() => {});
  const limits = () => F.roundsFor(st.variant);
  const topicText = () => (st.useOwn ? st.own.trim() : `${st.topic?.ja || ''}${st.topic?.en ? ` (${st.topic.en})` : ''}`);

  function setRecording(on) {
    app.isRecording = on;
    app.recordingHash = on ? location.hash : null;
    document.body.classList.toggle('recording', on);
  }

  // ---------- painting ----------
  function header() {
    return html`<header class="page-head"><div><p class="eyebrow">Practice · 4/3/2 fluency</p><h1 lang="ja">流暢さ</h1></div></header>`;
  }
  function setup() {
    const log = (Array.isArray(app.settings.fluencyLog) ? app.settings.fluencyLog : []).slice(-5).reverse();
    return html`${header()}<p><a class="lp-link" href="#/practice">← Practice</a></p>
      <section class="card fl-intro"><p class="fl-lead">Tell the <b>same</b> story three times — with less time each round. Same content, just smoother and faster. Your phone measures pace and pauses each time and shows the gain.</p></section>
      ${st.quiet ? html`<p class="small muted" data-quietnote>Quiet mode is on today, so this is the typed version (type against the clock).</p>` : ''}
      <section class="card fl-setup" aria-labelledby="fl-topic-h">
        <span id="fl-topic-h" class="ls-card-title">Topic</span>
        ${st.useOwn ? html`<label class="field"><span>Your own topic</span><input class="input" data-own lang="ja" value="${st.own}" placeholder="例：週末に行ったところ" autocomplete="off"></label>
            <button type="button" class="lp-link" data-usediary>Use a diary prompt instead</button>`
          : html`<p class="fl-topic" lang="ja" data-topic>${st.topic?.ja || ''}</p><p class="small muted">${st.topic?.en || ''}</p>
            <div class="btn-row"><button type="button" class="btn btn-ghost btn-small" data-shuffle>Another prompt</button>
              <button type="button" class="btn btn-ghost btn-small" data-useown>My own topic</button></div>`}
        <span class="ls-card-title">Rounds</span>
        <div class="fl-seg" role="group" aria-label="Round lengths">${Object.values(F.VARIANTS).map((v) => html`<button type="button" class="fl-segbtn" data-variant="${v.id}" aria-pressed="${st.variant === v.id}">${v.label}</button>`)}</div>
        <span class="ls-card-title">How</span>
        <div class="fl-seg" role="group" aria-label="Speak or type"><button type="button" class="fl-segbtn" data-mode="spoken" aria-pressed="${st.mode === 'spoken'}">${raw(MIC)} Speak</button>
          <button type="button" class="fl-segbtn" data-mode="typed" aria-pressed="${st.mode === 'typed'}">⌨ Type</button></div>
        ${st.err ? html`<p class="rec-error" role="alert">${st.err}</p>` : ''}
        <button type="button" class="btn btn-primary btn-wide" data-begin>Start round 1 · ${F.clock(limits()[0])}</button>
      </section>
      ${log.length ? html`<section class="card"><span class="ls-card-title">Past drills</span><ul class="fl-past">${log.map((r) => html`<li>
        <span class="small muted">${formatDateShort(r.date)} · ${r.mode === 'typed' ? 'typed' : 'spoken'}</span> <span lang="ja">${String(r.topic || '').slice(0, 40)}</span><br><span class="small">${r.headline}</span></li>`)}</ul></section>` : ''}`;
  }
  function roundCard() {
    const n = st.idx + 1, lim = limits()[st.idx];
    const live = st.phase === 'live';
    const typed = st.mode === 'typed';
    return html`<section class="card fl-round" data-round="${n}">
      <div class="ls-plan-head"><span class="ls-card-title">Round ${n} of 3</span><span class="small muted">${F.clock(lim)}</span></div>
      <p class="fl-topic sm" lang="ja">${st.useOwn ? st.own : st.topic?.ja}</p>
      <div class="fl-clock${live ? ' live' : ''}" data-clock aria-live="off">${F.clock(live ? st.remaining : lim)}</div>
      <div class="fl-dots" aria-hidden="true">${limits().map((_, i) => html`<i class="${i < st.idx ? 'done' : i === st.idx ? 'cur' : ''}"></i>`)}</div>
      ${n > 1 ? html`<p class="small muted">Same story as round 1 — keep the content, say it ${n === 3 ? 'even more ' : ''}smoothly in less time.</p>`
        : html`<p class="small muted">Say as much as you can about it. Keep going — fillers are fine.</p>`}
      ${typed ? html`<textarea class="input fl-type" data-typed lang="ja" rows="6" ${live ? '' : 'disabled'} placeholder="${live ? 'どんどん書いて…' : 'Tap Start, then type'}" aria-label="Your round ${n} text">${st.typed}</textarea>` : ''}
      ${st.err ? html`<p class="rec-error" role="alert">${st.err}</p>` : ''}
      ${st.phase === 'analysing' ? html`<p class="small muted" aria-live="polite">Measuring pace and pauses…</p>`
        : live ? html`<button type="button" class="btn btn-rec btn-wide" data-stopround>${typed ? 'Done early' : '■ Stop'}</button>`
        : html`<button type="button" class="btn btn-primary btn-wide" data-startround>${typed ? 'Start typing' : html`${raw(MIC)} Start talking`}</button>`}
      ${live && !typed ? html`<div class="fl-level" aria-hidden="true"><i data-lvl></i></div>` : ''}
    </section>`;
  }
  function roundSummary(r, i) {
    const m = r.metrics;
    return html`<li class="fl-rsum"><b>R${i + 1}</b> ${st.mode === 'typed' ? html`${m.chars} chars · ${m.cpm}/min`
      : html`${m.rate.toFixed(1)} syll/s · talking ${Math.round(m.speechRatio * 100)}% · ${m.pausesPerMin.toFixed(1)} pauses/min`}
      ${r.url ? html`<audio controls preload="none" src="${r.url}" aria-label="Round ${i + 1} recording"></audio>` : ''}</li>`;
  }
  function between() {
    const n = st.idx + 1;
    return html`${header()}<section class="card fl-between"><span class="ls-card-title">Round ${st.idx} done</span>
        <ul class="fl-rsums">${st.rounds.map(roundSummary)}</ul>
        <p>Next: the same story in <b>${F.clock(limits()[st.idx])}</b>. Don’t add new details — just tell it more smoothly.</p>
        <button type="button" class="btn btn-primary btn-wide" data-next>Go to round ${n}</button>
        <button type="button" class="lp-link" data-finishnow>Finish with ${st.idx} round${st.idx === 1 ? '' : 's'}</button></section>`;
  }
  function done() {
    const cmp = F.compareRounds(st.rounds, st.mode);
    const last = st.rounds[st.rounds.length - 1];
    const morae = st.fb?.reading && st.mode === 'spoken' && last ? F.moraRate(st.fb.reading, last.metrics.durationSec) : 0;
    const canAsk = !!app.settings.apiKey && !isOffline() && (st.mode === 'typed' ? !!last?.text : !!st.wav);
    return html`${header()}<section class="card fl-done" data-done><span class="ls-card-title">Drill done · <span lang="ja">おつかれさま</span></span>
        <p class="fl-headline" data-headline>${cmp.headline}</p>
        ${comparisonChart(cmp, st.rounds.length)}
        <ul class="fl-rsums">${st.rounds.map(roundSummary)}</ul>
        <p class="small muted">Measured on your phone — nothing was sent anywhere. Pace is an estimate from the audio.</p></section>
      <section class="card fl-fb" aria-live="polite"><span class="ls-card-title">Natural upgrades (optional)</span>
        ${st.fb ? html`${st.fb.transcript ? html`<p class="small muted">Round ${st.rounds.length}, as Gemini heard it:</p><p class="fl-transcript" lang="ja" data-transcript>${st.fb.transcript}</p>` : ''}
            ${morae ? html`<p class="small" data-morae>≈ ${morae.toFixed(1)} morae per second in round ${st.rounds.length}.</p>` : ''}
            <ol class="fl-ups">${st.fb.upgrades.map((u) => html`<li data-upgrade>${u.said ? html`<span class="fl-said" lang="ja">${u.said}</span> → ` : ''}<b lang="ja">${u.natural}</b><br><span class="small muted">${u.why}</span></li>`)}</ol>
            ${st.fb.comment ? html`<p class="small">${st.fb.comment}</p>` : ''}`
          : html`<p class="small muted">One Gemini request: a transcript of your last round and 2 ways a native speaker would say parts of it.</p>
            ${st.fbErr ? html`<p class="rec-error" role="alert">${st.fbErr}</p>` : ''}
            ${canAsk ? html`<button type="button" class="btn btn-secondary" data-feedback ${st.fbBusy ? 'disabled' : ''}>${st.fbBusy ? 'Asking Gemini…' : 'Get transcript + 2 upgrades'}</button>`
              : html`<p class="small muted">${!app.settings.apiKey ? 'Add a Gemini key in Settings to use this.' : isOffline() ? 'You’re offline.' : 'Not available for this drill.'}</p>`}`}
      </section>
      <div class="btn-row"><button type="button" class="btn btn-primary" data-again>Another drill</button><a class="btn btn-ghost" href="#/practice">Back to Practice</a></div>`;
  }
  function paint() {
    if (!alive) return;
    const ta = root.querySelector('[data-typed]');
    if (ta) st.typed = ta.value;
    const own = root.querySelector('[data-own]');
    if (own) st.own = own.value;
    const focusedTa = document.activeElement?.matches?.('[data-typed]');
    let body;
    if (st.phase === 'setup') body = setup();
    else if (st.phase === 'between') body = between();
    else if (st.phase === 'done') body = done();
    else body = html`${header()}${roundCard()}`;
    root.innerHTML = String(body);
    if (focusedTa || (st.phase === 'live' && st.mode === 'typed')) { const t = root.querySelector('[data-typed]'); if (t) { t.focus(); t.selectionStart = t.selectionEnd = t.value.length; } }
  }
  function paintClock() {
    const el = root.querySelector('[data-clock]');
    if (el) { el.textContent = F.clock(st.remaining); el.classList.toggle('low', st.remaining <= 10); }
  }

  // ---------- rounds ----------
  function startClock(onEnd) {
    const lim = limits()[st.idx];
    const t0 = Date.now();
    st.remaining = lim;
    clearInterval(timer);
    timer = setInterval(() => {
      st.remaining = Math.max(0, lim - (Date.now() - t0) / 1000);
      paintClock();
      if (st.remaining <= 0) { clearInterval(timer); onEnd(); }
    }, 200);
    return t0;
  }
  let typedT0 = 0;
  function startTyped() {
    st.err = ''; st.typed = ''; st.phase = 'live';
    paint();
    typedT0 = startClock(() => endTyped());
  }
  function endTyped() {
    if (st.phase !== 'live') return;
    clearInterval(timer);
    const text = String(root.querySelector('[data-typed]')?.value ?? st.typed);
    const sec = Math.min(limits()[st.idx], (Date.now() - typedT0) / 1000);
    if (F.countChars(text) < 3) { st.phase = 'ready'; st.err = 'Type a bit more — that round didn’t count. Start again when ready.'; paint(); return; }
    st.rounds.push({ limit: limits()[st.idx], text, metrics: F.typedMetrics(text, sec) });
    sfx('step', app);
    nextPhase();
  }
  function onLevel(l) {
    const bar = root.querySelector('[data-lvl]');
    if (bar) bar.style.transform = `scaleX(${Math.max(0.04, Math.min(1, Number(l) || 0))})`;
  }
  function startSpoken() {
    st.err = '';
    if (app.isRecording) { st.err = 'Stop the other recording first.'; paint(); return; }
    const audio = app.audio;
    if (!audio) { st.err = 'Loading the recorder… tap again in a second.'; app.loadAudio?.().then(() => { if (alive) { st.err = ''; paint(); } }, () => {}); paint(); return; }
    if (!audio.isRecordingSupported?.()) { st.err = 'Recording isn’t supported in this browser — switch to Type.'; paint(); return; }
    let p;
    try { p = audio.startRecording({ onLevel }); } catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    sfx('recStart', app); SFX?.setRecording?.(true, 'fluency');
    p.then((c) => {
      if (!alive) { try { c.cancel(); } catch { /* */ } SFX?.setRecording?.(false, 'fluency'); return; }
      ctrl = c; st.phase = 'live'; setRecording(true); paint();
      startClock(() => stopSpoken());
      clearTimeout(autoStop);
      autoStop = setTimeout(() => { if (ctrl === c) stopSpoken(); }, (limits()[st.idx] + 2) * 1000);
    }).catch((e) => {
      SFX?.setRecording?.(false, 'fluency');
      if (!alive) return;
      st.err = e?.code === 'permission' ? 'Microphone access is blocked — allow it in your browser’s site settings, or switch to Type.' : 'Couldn’t start the microphone — try again or switch to Type.';
      paint();
    });
  }
  async function stopSpoken() {
    if (!ctrl) return;
    const c = ctrl; ctrl = null;
    clearInterval(timer); clearTimeout(autoStop);
    setRecording(false);
    st.phase = 'analysing'; paint();
    let rec;
    try { rec = await c.stop(); } catch { SFX?.setRecording?.(false, 'fluency'); st.phase = 'ready'; st.err = 'Recording failed — try that round again.'; if (alive) paint(); return; }
    SFX?.setRecording?.(false, 'fluency'); sfx('recStop', app);
    if (!alive) return;
    if (!rec?.blob?.size || (rec.durationSec || 0) < F.MIN_ROUND_SEC) { st.phase = 'ready'; st.err = 'Too short to measure — talk for the whole round if you can. Try again.'; paint(); return; }
    try {
      const pcm = await app.audio.blobToMonoPCM(rec.blob, 16000);
      const m = app.audio.analyzeAudio(pcm.samples, pcm.sampleRate);
      const url = URL.createObjectURL(rec.blob); urls.push(url);
      st.rounds.push({ limit: limits()[st.idx], metrics: F.roundMetrics(m, rec.durationSec || m.durationSec), url });
      st.wav = app.audio.encodeWav(pcm.samples, pcm.sampleRate); // the last round's audio (for the optional Gemini call)
    } catch (e) {
      console.warn('fluency: analysis failed', e);
      st.phase = 'ready'; st.err = 'Couldn’t read that recording on this device — try again or switch to Type.'; paint(); return;
    }
    sfx('step', app);
    nextPhase();
  }
  function nextPhase() {
    st.idx = st.rounds.length;
    if (st.idx >= limits().length) { finish(); return; }
    st.phase = 'between'; st.err = ''; paint();
  }
  async function finish() {
    clearInterval(timer);
    st.phase = 'done';
    if (!st.saved && st.rounds.length) {
      st.saved = true;
      const rec = F.fluencyRecord({ at: Date.now(), date: today, topic: st.useOwn ? st.own : st.topic?.ja, mode: st.mode, variant: st.variant, rounds: st.rounds });
      try { await app.setSetting('fluencyLog', F.pushFluencyLog(app.settings.fluencyLog, rec)); } catch (e) { console.warn('fluency log save failed', e); }
      sfx('complete', app);
    }
    paint(); window.scrollTo?.(0, 0);
  }
  async function askFeedback() {
    const last = st.rounds[st.rounds.length - 1];
    if (!last || st.fbBusy) return;
    st.fbBusy = true; st.fbErr = ''; paint();
    const ac = new AbortController(); abort = ac;
    try {
      const ai = await app.loadAI();
      const text = F.buildFeedbackPrompt({ topic: topicText(), mode: st.mode, level: app.settings.level || 'N3', text: last.text || '',
        register: normRegister(app.settings.diaryRegister) === 'casual' ? 'casual, as if telling a friend' : '' });
      const parts = [{ text }];
      if (st.mode === 'spoken') parts.push({ inlineData: { mimeType: 'audio/wav', data: ai.bytesToBase64(new Uint8Array(await st.wav.arrayBuffer())) } });
      const { data } = await ai.generateJson({ apiKey: app.settings.apiKey, model: app.settings.model || ai.DEFAULT_MODEL, signal: ac.signal,
        schema: F.FEEDBACK_SCHEMA, parts, maxOutputTokens: 4096, timeoutMs: 60000, maxModels: 2, what: 'a fluency retelling check' });
      const fb = F.normaliseFeedback(data);
      if (!fb) throw Object.assign(new Error('empty'), { code: 'bad_response' });
      st.fb = fb;
    } catch (e) {
      if (e?.code !== 'aborted') { console.warn('fluency feedback failed', e?.code || '', e?.message || e); st.fbErr = app.friendlyAIError ? app.friendlyAIError(e) : `Couldn’t get feedback: ${e?.message || e}`; }
    } finally {
      st.fbBusy = false; if (abort === ac) abort = null;
      if (alive) paint();
    }
  }
  function reset() {
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    Object.assign(st, { phase: 'setup', rounds: [], idx: 0, err: '', typed: '', wav: null, fb: null, fbErr: '', saved: false });
    paint();
  }

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b) || b.disabled) return;
    const ds = b.dataset;
    if (ds.variant) { st.variant = F.normVariant(ds.variant); app.setSetting('fluencyVariant', st.variant).catch(() => {}); paint(); }
    else if (ds.mode) { st.mode = ds.mode === 'typed' ? 'typed' : 'spoken'; paint(); }
    else if (b.matches('[data-shuffle]')) { const list = promptList(opts); st.topicIdx = randomIndex(list.length, st.topicIdx); st.topic = list[st.topicIdx]; paint(); }
    else if (b.matches('[data-useown]')) { st.useOwn = true; paint(); root.querySelector('[data-own]')?.focus(); }
    else if (b.matches('[data-usediary]')) { st.useOwn = false; paint(); }
    else if (b.matches('[data-begin]')) {
      const own = root.querySelector('[data-own]');
      if (own) st.own = own.value;
      if (st.useOwn && !st.own.trim()) { st.err = 'Write your topic first (or use a diary prompt).'; paint(); return; }
      st.err = ''; st.phase = 'ready'; st.idx = 0; paint();
    } else if (b.matches('[data-startround]')) { if (st.mode === 'typed') startTyped(); else startSpoken(); }
    else if (b.matches('[data-stopround]')) { if (st.mode === 'typed') endTyped(); else stopSpoken(); }
    else if (b.matches('[data-next]')) { st.phase = 'ready'; st.typed = ''; paint(); }
    else if (b.matches('[data-finishnow]')) finish();
    else if (b.matches('[data-feedback]')) askFeedback();
    else if (b.matches('[data-again]')) reset();
  });
  root.addEventListener('input', (ev) => { if (ev.target.matches('[data-typed]')) st.typed = ev.target.value; else if (ev.target.matches('[data-own]')) st.own = ev.target.value; });

  paint();
  return () => {
    alive = false;
    clearInterval(timer); clearTimeout(autoStop);
    abort?.abort();
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; SFX?.setRecording?.(false, 'fluency'); }
    if (app.recordingHash) setRecording(false);
    urls.forEach((u) => URL.revokeObjectURL(u));
  };
}
