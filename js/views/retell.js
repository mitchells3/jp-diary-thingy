// retell.js (view) — もう一回 "Tell it again": #/retell/<entryId>
// listen (text hidden) → cue words → record or type → which fixes landed, Take 1 next to the new take.
// Each take is saved on the entry (entry.retells) before it is checked, so a failed or offline check loses nothing.
import { html, raw, formatDuration, formatDateJa, localDateStr } from '../util.js';
import * as R from '../retell.js';
import { roundMetrics, fmtMetric, clock } from '../fluency.js';
import { quietOn } from '../daily.js';
import { speak, stopSpeaking, unlockTTS, isTTSAvailable } from '../tts.js';
import { addFixCard } from './common.js';
import { icons } from './icons.js';

let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const sfx = (name, app) => { try { SFX?.play?.(name, { app }); } catch { /* */ } };
const RESULT = { landed: ['✓', 'landed'], missed: ['✗', 'not yet'], skipped: ['–', 'didn’t come up'] };

export async function render(root, app, id) {
  let entry = app.getEntry(id) || (await app.db.getEntry(id));
  const entryHref = `#/entry/${encodeURIComponent(id || '')}`;
  if (!R.retellReady(entry)) {
    root.innerHTML = String(html`<header class="page-head"><h1>Tell it again</h1></header>
      <div class="card"><p>${entry ? 'This entry needs its feedback first.' : 'This entry doesn’t exist (it may have been deleted).'}</p>
      <a class="btn btn-secondary" href="${entry ? entryHref : '#/today'}">Back</a></div>`);
    return undefined;
  }
  const lang = entry.lang || 'ja';
  const natural = entry.analysis.naturalRewrite;
  const cues = R.retellCues(entry.analysis, lang);
  const limit = R.maxRetellSec(entry);
  const lastTake = () => (entry.retells || []).at(-1) || null;
  let alive = true, ctrl = null, timer = 0, autoStop = 0, abort = null, startedAt = 0;
  const urls = new Map();
  const st = { phase: lastTake() ? 'result' : 'listen', // listen | ready | starting | live | saving | result
    typed: entry.typed || quietOn(app.settings, localDateStr()), text: '', heardIt: false, playing: false, show: !isTTSAvailable(), checking: false, err: '' };
  app.loadAudio?.().catch(() => {}); // the recorder must be ready inside the tap (iOS)

  function setRecording(on) {
    app.isRecording = on;
    app.recordingHash = on ? location.hash : null;
    document.body.classList.toggle('recording', on);
    SFX?.setRecording?.(on, 'retell');
  }
  const errLine = () => (st.err ? html`<p class="rec-error" role="alert">${st.err}</p>` : '');

  // ---------- painting ----------
  function listenCard() {
    const tts = isTTSAvailable();
    return html`<section class="card tia-card"><p class="label">1 · Hear the natural version</p>
      <p>${tts ? 'Listen to your story the way a native speaker would tell it.' : 'Read your story the way a native speaker would tell it.'} Next, the text goes away and you tell it yourself.</p>
      ${tts ? html`<button type="button" class="btn ${st.heardIt ? 'btn-secondary' : 'btn-primary'} btn-wide" data-play>${st.playing ? '■ Stop' : st.heardIt ? 'Hear it again' : 'Play it'}</button>
        <button type="button" class="link-btn small" data-show aria-expanded="${st.show}">${st.show ? 'Hide the text' : 'Show the text'}</button>` : ''}
      ${st.show ? html`<p class="rewrite" lang="${lang}">${natural}</p>` : ''}
      <button type="button" class="btn ${st.heardIt || !tts ? 'btn-primary' : 'btn-ghost'} btn-wide" data-ready>${st.heardIt || !tts ? 'I’m ready to tell it' : 'Skip listening'}</button></section>`;
  }
  function tellCard() {
    const live = st.phase === 'live';
    return html`<section class="card tia-card"><p class="label">2 · Tell the whole story again</p>
      ${cues.length ? html`<ol class="tia-cues" aria-label="Cue words" lang="${lang}">${cues.map((c) => html`<li>${c}</li>`)}</ol>`
        : html`<p lang="${lang}"><b>${entry.prompt?.ja || ''}</b></p>`}
      <p class="small muted">Same story, in your own words. You don’t need to match the natural version exactly.</p>
      ${st.typed ? html`<textarea class="input tia-text" data-text rows="6" lang="${lang}" aria-label="Your story">${st.text}</textarea>
          ${errLine()}<button type="button" class="btn btn-primary btn-wide" data-submit>Check it</button>`
        : html`<div class="fl-clock${live ? ' live' : ''}" data-clock>${live ? clock((Date.now() - startedAt) / 1000) : '0:00'}</div>
          ${live ? html`<div class="fl-level" aria-hidden="true"><i data-lvl></i></div>` : ''}${errLine()}
          ${st.phase === 'saving' ? html`<p class="small muted" role="status">Saving…</p>`
            : live ? html`<button type="button" class="btn btn-rec btn-wide" data-stop>■ I’m done</button>`
            : html`<button type="button" class="btn btn-primary btn-wide" data-start ${st.phase === 'starting' ? 'disabled' : ''}>Start talking</button>`}`}
      ${live || st.phase === 'saving' ? '' : html`<div class="btn-row"><button type="button" class="link-btn small" data-back-listen>Hear it once more</button>
        <button type="button" class="link-btn small" data-mode>${st.typed ? 'Speak instead' : 'Type instead'}</button></div>`}</section>`;
  }
  const player = (label, audioId, typedText) => html`<div class="tia-take"><p class="label">${label}</p>
    ${typedText != null ? html`<p class="small" lang="${lang}">${typedText}</p>` : html`<div data-player="${audioId}" data-label="${label}"></div>`}</div>`;
  function resultCards() {
    const t = lastTake();
    const sum = R.summariseTake(t);
    const nums = R.compareTakes(entry, t);
    const checked = !!t.checkedAt;
    const check = checked ? html`<section class="card tia-card"><p class="tia-score" role="status">${sum.line}</p>
        ${sum.skipped ? html`<p class="small muted">${sum.skipped} didn’t come up this time.</p>` : ''}
        ${t.results?.length ? html`<ul class="tia-results">${t.results.map((r) => html`<li class="tia-${r.result}"><span class="tia-mark" aria-hidden="true">${RESULT[r.result][0]}</span>
          <div><p lang="${lang}"><b>${r.corrected}</b></p><p class="small muted">${RESULT[r.result][1]}${r.said && r.result !== 'skipped' ? html` · you said <span lang="${lang}">${r.said}</span>` : ''}</p></div></li>`)}</ul>`
          : html`<p class="small muted">Your first telling had no mistakes to fix, so this one was about saying it more smoothly.</p>`}
        ${t.comment ? html`<p>${t.comment}</p>` : ''}
        ${sum.missed ? html`<p class="small muted">${sum.missed === 1 ? 'The one that didn’t land is' : `The ${sum.missed} that didn’t land are`} in Review.</p>` : ''}</section>
      ${t.extra?.length ? html`<section class="card tia-card"><h2 class="card-title">New this time</h2>${t.extra.map((x) => html`<div><p lang="${lang}"><del>${x.said}</del> → <b>${x.natural}</b></p><p class="small muted">${x.why}</p></div>`)}</section>` : ''}`
      : html`<section class="card tia-card" aria-live="polite">${st.checking ? html`<div class="status-card"><div class="spinner" aria-hidden="true"></div><p><b>Checking which fixes landed…</b></p></div>`
        : html`<p><b>Your new take is saved.</b> ${!app.settings.apiKey ? 'Add a Gemini key in Settings to see which fixes landed.' : !app.online ? 'You’re offline, so check it when you’re back online.' : 'It hasn’t been checked yet.'}</p>
          ${errLine()}${!app.settings.apiKey ? html`<a class="btn btn-secondary" href="#/settings">Open Settings</a>`
            : html`<button type="button" class="btn btn-primary" data-check ${app.online ? '' : 'disabled'}>Check it now</button>`}`}</section>`;
    return html`${check}
      <section class="card tia-card"><h2 class="card-title">Side by side</h2>
        <div class="tia-takes">${player(`Take 1 · ${entry.typed ? 'typed' : formatDuration(entry.durationSec)}`, entry.audioId, entry.typed ? entry.text || '' : null)}
          ${player(`Latest take · ${t.mode === 'typed' ? 'typed' : formatDuration(t.durationSec)}`, t.audioId, t.mode === 'typed' ? t.text || '' : null)}</div>
        ${nums.length ? html`<table class="tia-nums"><thead><tr><th scope="col">Measured on your phone</th><th scope="col">Take 1</th><th scope="col">Latest</th></tr></thead>
          <tbody>${nums.map((m) => html`<tr><th scope="row">${m.label}${m.unit && !m.pct ? html` <span class="muted small">${m.unit}</span>` : ''}</th><td>${fmtMetric(m, m.first)}</td>
            <td>${fmtMetric(m, m.last)}${m.improved ? html` <span class="fl-delta good">better</span>` : ''}</td></tr>`)}</tbody></table>` : ''}
        ${checked && t.mode !== 'typed' ? html`<details><summary>What you said this time</summary><p lang="${lang}">${t.heard}</p></details>` : ''}
        <details><summary>The natural version</summary><p lang="${lang}">${natural}</p></details></section>
      ${st.checking ? '' : html`<div class="btn-row"><button type="button" class="btn btn-secondary" data-again>Tell it once more</button><a class="btn btn-primary" href="#/today">Done</a></div>`}
      ${checked && t.model ? html`<p class="muted small center">Checked by ${t.model}. AI feedback can be wrong.</p>` : ''}`;
  }
  function paint() {
    if (!alive) return;
    root.innerHTML = String(html`<header class="page-head"><a class="back-btn" href="${entryHref}" aria-label="Back to the entry">${raw(icons.back)}</a>
        <div><p class="eyebrow">${formatDateJa(entry.date)}</p><h1>Tell it again <span lang="${lang}" class="muted tia-ja">${lang === 'ko' ? '다시 한번' : 'もう一回'}</span></h1></div></header>
      ${st.phase === 'result' ? resultCards() : st.phase === 'listen' ? listenCard() : tellCard()}`);
    root.querySelectorAll('[data-player]').forEach(fillPlayer);
  }
  async function fillPlayer(el) {
    const aid = el.dataset.player;
    let url = urls.get(aid);
    if (!url) {
      const rec = aid ? await app.db.getAudio(aid).catch(() => null) : null;
      if (!alive) return;
      if (!rec?.blob) { el.innerHTML = '<p class="small muted">This recording isn’t on this device.</p>'; return; }
      url = urls.get(aid) || URL.createObjectURL(rec.blob); // two paints may have raced here
      urls.set(aid, url);
    }
    if (!el.isConnected) return;
    const a = document.createElement('audio');
    a.controls = true; a.preload = 'metadata'; a.src = url; a.setAttribute('aria-label', el.dataset.label);
    a.addEventListener('play', () => root.querySelectorAll('audio').forEach((o) => { if (o !== a) o.pause(); }));
    el.replaceChildren(a);
  }

  // ---------- listen ----------
  async function play() {
    if (st.playing) { stopSpeaking(); return; }
    unlockTTS();
    st.playing = true;
    const done = speak(natural, { rate: app.settings.ttsRate, style: 'natural and relaxed, like telling a friend about your day', context: 'retell' });
    paint();
    const ok = await done.catch(() => false);
    if (!alive) return;
    st.playing = false;
    if (ok) st.heardIt = true;
    if (st.phase === 'listen') paint();
  }

  // ---------- tell ----------
  function stopClock() { clearInterval(timer); clearTimeout(autoStop); }
  function start() {
    st.err = '';
    if (app.isRecording) { st.err = 'Stop the other recording first.'; paint(); return; }
    const audio = app.audio;
    if (!audio) { st.err = 'Loading the recorder… tap again in a second.'; app.loadAudio?.().catch(() => {}); paint(); return; }
    if (!audio.isRecordingSupported?.()) { st.err = 'Recording isn’t supported in this browser. Type it instead.'; paint(); return; }
    stopSpeaking();
    let p;
    try { p = audio.startRecording({ onLevel: (l) => { const b = root.querySelector('[data-lvl]'); if (b) b.style.transform = `scaleX(${Math.max(0.04, Math.min(1, Number(l) || 0))})`; } }); }
    catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    st.phase = 'starting'; paint();
    p.then((c) => {
      if (!alive) { try { c.cancel(); } catch { /* */ } return; }
      ctrl = c; startedAt = Date.now(); st.phase = 'live'; setRecording(true); paint();
      timer = setInterval(() => { const el = root.querySelector('[data-clock]'); if (el) el.textContent = clock((Date.now() - startedAt) / 1000); }, 250);
      autoStop = setTimeout(stop, limit * 1000);
    }).catch((e) => {
      if (!alive) return;
      st.phase = 'ready';
      st.err = e?.code === 'permission' ? 'Microphone access is blocked. Allow it in your browser’s site settings, or type instead.' : 'Couldn’t start the microphone. Try again or type instead.';
      paint();
    });
  }
  async function stop() {
    if (!ctrl) return;
    const c = ctrl; ctrl = null;
    stopClock(); setRecording(false);
    st.phase = 'saving'; paint();
    const fail = (msg) => { st.phase = 'ready'; st.err = msg; paint(); };
    try {
      const rec = await c.stop();
      if (!rec?.blob?.size || (rec.durationSec || 0) < R.MIN_SEC) { fail('That was too short to check. Tell the whole story, then tap “I’m done”.'); return; }
      const pcm = await app.audio.blobToMonoPCM(rec.blob, 16000);
      const m = app.audio.analyzeAudio(pcm.samples, pcm.sampleRate);
      const durationSec = pcm.samples.length / pcm.sampleRate || rec.durationSec;
      const at = Date.now(), audioId = `${entry.id}-r${at}`;
      await app.db.putAudio({ id: audioId, blob: app.audio.encodeWav(pcm.samples, pcm.sampleRate), mimeType: 'audio/wav' });
      await finish({ id: `r-${at}`, at, date: localDateStr(), mode: 'spoken', durationSec, audioId, metrics: roundMetrics(m, durationSec) });
    } catch (e) {
      console.warn('retell: recording failed', e);
      fail('Couldn’t save that recording. Try again or type instead.');
    }
  }
  async function submitTyped() {
    const text = st.text.trim();
    if ([...text].length < R.MIN_CHARS) { st.err = 'Write the whole story first.'; paint(); return; }
    const at = Date.now();
    try { await finish({ id: `r-${at}`, at, date: localDateStr(), mode: 'typed', text }); st.text = ''; }
    catch (e) { console.warn('retell: save failed', e); st.err = 'Couldn’t save that. Try again.'; paint(); }
  }
  async function saveTake(take) {
    const cur = (await app.db.getEntry(entry.id)) || entry; // another tab / a sync may have changed it
    const { takes, dropped } = R.addTake(cur.retells, take);
    const next = await app.patchEntry(entry.id, { retells: takes });
    if (!next) throw new Error('entry is gone');
    entry = next;
    for (const d of dropped) if (d.audioId) await app.db.deleteAudio(d.audioId).catch(() => {});
  }
  async function finish(take) {
    await saveTake(take);
    st.err = ''; st.phase = 'result';
    if (alive) window.scrollTo?.(0, 0);
    if (app.settings.apiKey && app.online) check(); else paint();
  }

  // ---------- check ----------
  async function check() {
    const take = lastTake();
    if (!take || st.checking) return;
    st.checking = true; st.err = ''; paint();
    const ac = new AbortController(); abort = ac;
    try {
      const wavBlob = take.mode === 'spoken' ? (await app.db.getAudio(take.audioId))?.blob : null;
      if (take.mode === 'spoken' && !wavBlob) throw Object.assign(new Error('This recording isn’t on this device, so it can’t be checked here.'), { shown: true });
      const r = await R.checkRetell({ apiKey: app.settings.apiKey, model: app.settings.model, level: app.settings.level || 'N3', entry, wavBlob, text: take.text || '', signal: ac.signal });
      const missedBefore = new Set((entry.retells || []).filter((x) => x.id !== take.id).flatMap((x) => (x.results || []).filter((y) => y.result === 'missed').map((y) => y.corrected)));
      await saveTake({ ...take, ...r, checkedAt: Date.now() });
      for (const x of r.results) {
        const c = x.result === 'missed' && !missedBefore.has(x.corrected) && entry.analysis.corrections.find((y) => String(y.corrected).trim() === x.corrected);
        if (c) await addFixCard(app, entry, c).catch((e) => console.warn('retell: card failed', e));
      }
      const sum = R.summariseTake(r);
      if (alive) sfx(sum.missed ? 'step' : 'complete', app);
    } catch (e) {
      if (e?.code !== 'aborted') { console.warn('retell: check failed', e?.code || '', e?.message || e); st.err = e?.shown || e?.code === 'bad_response' ? e.message : app.friendlyAIError(e); }
    } finally {
      st.checking = false; if (abort === ac) abort = null;
      paint();
    }
  }

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.matches('[data-play]')) play();
    else if (b.matches('[data-show]')) { st.show = !st.show; paint(); }
    else if (b.matches('[data-ready]')) { stopSpeaking(); st.phase = 'ready'; st.err = ''; paint(); window.scrollTo?.(0, 0); }
    else if (b.matches('[data-back-listen]')) { st.phase = 'listen'; st.err = ''; st.show = !isTTSAvailable(); paint(); }
    else if (b.matches('[data-mode]')) { st.typed = !st.typed; st.err = ''; paint(); }
    else if (b.matches('[data-start]')) start();
    else if (b.matches('[data-stop]')) stop();
    else if (b.matches('[data-submit]')) submitTyped();
    else if (b.matches('[data-check]')) check();
    else if (b.matches('[data-again]')) { Object.assign(st, { phase: 'listen', heardIt: false, show: !isTTSAvailable(), err: '' }); paint(); window.scrollTo?.(0, 0); }
  });
  root.addEventListener('input', (ev) => { if (ev.target.matches('[data-text]')) st.text = ev.target.value; });
  const offOnline = app.on('online', () => { if (st.phase === 'result' && !st.checking) paint(); });
  paint();
  return () => {
    alive = false;
    offOnline?.();
    stopClock(); stopSpeaking(); abort?.abort();
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; setRecording(false); }
    urls.forEach((u) => URL.revokeObjectURL(u));
  };
}
