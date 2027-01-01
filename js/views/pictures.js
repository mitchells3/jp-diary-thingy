// views/pictures.js — 写真で話そう Picture talk (input → output: describe a photo of everyday Japan aloud).
//   #/listen/pictures                    → the suggested photo (scene chips to pick another kind of scene)
//   #/listen/pictures/<shotId>[/<n>]     → a specific shot (and photo n of it)
// Photos: PICTURES (js/content/ja-pictures.js) when filled by tools/build-pictures.mjs; otherwise found AT RUN TIME on
// Wikimedia Commons with findShotPictures() (licence-filtered: CC0 / PD / CC BY / CC BY-SA; the API answers CORS with
// origin=*), cached per shot in localStorage for 7 days. Attribution (author · licence · Commons page link) is always
// shown under the photo — CC BY / BY-SA require it. Feedback: js/picture-ai.js describePicture (ONE Gemini call with
// the 800px thumbnail as inline image + the learner's WAV or typed text). All model text goes through html`` (escaped).
import { html, raw, localDateStr } from '../util.js';
import { speak, unlockTTS, stopSpeaking, isTTSAvailable } from '../tts.js';
import { createRepeatHost, stopAllRepeats } from '../repeat.js';
import { inputModes } from './listen.js';
import * as JA from '../content/ja-pictures.js';
import * as KO from '../content/ko-pictures.js';
import { activeLang } from '../lang.js';
import { findShotPictures, attribution } from '../pictures-commons.js';
import { describePicture, pictureCardSpecs, pictureErrorMessage } from '../picture-ai.js';

const CACHE_PREFIX = 'hn.pics.v1.';
const CACHE_MS = 7 * 86400000;
const LOG_KEY = 'hn.picLog.v1';
const REC_MAX_SEC = 90, REC_MIN_SEC = 1.5;
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const picHref = (shotId, n = 0) => `#/listen/pictures/${encodeURIComponent(shotId)}${n ? `/${n}` : ''}`;
const SPEAKER = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
const MIC = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v3"/></svg>';
const STOP = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';

let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const sfx = (name, app) => { try { SFX?.play?.(name, { app }); } catch { /* */ } };

// ---------------------------------------------------------------------------------------------------------------
// Pure-ish helpers (exported for tests)
// ---------------------------------------------------------------------------------------------------------------

const ls = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };
export function readLog() { try { const v = JSON.parse(ls()?.getItem(LOG_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
function writeLog(list) { try { ls()?.setItem(LOG_KEY, JSON.stringify(list.slice(-200))); } catch { /* */ } }

/** Photos follow the study language: Japan in Japanese mode, Korea in Korean mode. */
const shotList = () => (activeLang() === 'ko' ? KO.PICTURE_SHOTS : JA.PICTURE_SHOTS);
const sceneMap = () => (activeLang() === 'ko' ? KO.PICTURE_SCENES : JA.PICTURE_SCENES);
const { PICTURES } = JA;

/** Season of a date (Japan): newyear (Dec 28 – Jan 7), spring (Mar–May), summer (Jun–Aug), autumn (Sep–Nov), winter. */
export function seasonOf(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate();
  if ((m === 12 && d >= 28) || (m === 1 && d <= 7)) return 'newyear';
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}

/**
 * Next shot to describe: never-done shots first (then least recently done), in-season or season-less shots before
 * out-of-season ones, the learner's goals first, rotating by date so it changes daily. Pure.
 */
export function pickShot({ shots = shotList(), log = [], scene = '', goals = [], date = localDateStr(), season = seasonOf(), exclude = [] } = {}) {
  const ex = new Set(exclude);
  const pool = shots.filter((s) => (!scene || s.scene === scene) && !ex.has(s.id));
  const list = pool.length ? pool : shots.filter((s) => !scene || s.scene === scene);
  if (!list.length) return null;
  const last = new Map();
  for (const r of log) last.set(r.shot, Math.max(last.get(r.shot) || 0, Number(r.at) || 0));
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000) || 0;
  const score = (s, i) => {
    const seen = last.get(s.id) || 0;
    const inSeason = !s.season || s.season === season || (season === 'newyear' && s.season === 'winter');
    const goal = !goals.length || s.goals?.some((g) => goals.includes(g));
    return [seen ? 1 : 0, seen, inSeason ? 0 : 1, goal ? 0 : 1, (i - day % list.length + list.length) % list.length];
  };
  return list.map((s, i) => [s, score(s, i)]).sort((a, b) => {
    for (let k = 0; k < a[1].length; k++) if (a[1][k] !== b[1][k]) return a[1][k] - b[1][k];
    return 0;
  })[0][0];
}

/** Photos for a shot: built-in PICTURES first, then the 7-day cache, then Commons (browser fetch, no custom headers). */
export async function picturesForShot(shot, { pictures = PICTURES, getJson = plainJson, now = Date.now(), force = false } = {}) {
  const built = pictures.filter((p) => p.id.startsWith(`${shot.id}-`));
  if (built.length) return built;
  const key = CACHE_PREFIX + shot.id;
  if (!force) {
    try {
      const c = JSON.parse(ls()?.getItem(key) || 'null');
      if (c && Array.isArray(c.pics) && c.pics.length && now - c.at < CACHE_MS) return c.pics;
    } catch { /* */ }
  }
  if (isOffline()) throw Object.assign(new Error('offline'), { code: 'offline' });
  const pics = await findShotPictures(shot, { getJson, take: Math.max(2, shot.take || 2) });
  if (pics.length) { try { ls()?.setItem(key, JSON.stringify({ at: now, pics })); } catch { /* */ } }
  return pics;
}
async function plainJson(url) {
  const r = await fetch(url); // no custom headers → no CORS preflight
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

/** The photo as a Blob for Gemini: fetch (Wikimedia sends CORS headers), else draw a CORS image onto a canvas. */
async function imageBlob(url) {
  try {
    const r = await fetch(url);
    if (r.ok) {
      const b = await r.blob();
      if (/^image\//.test(b.type) && b.size) return b;
    }
  } catch { /* try the canvas route */ }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('canvas'))), 'image/jpeg', 0.85);
      } catch (e) { reject(e); }
    };
    img.onerror = () => reject(new Error('image'));
    img.src = url;
  });
}

function head(sub = '') {
  return html`<header class="page-head"><div><p class="eyebrow">写真で話そう · Picture talk${sub ? ` · ${sub}` : ''}</p><h1 lang="ja">写真</h1></div></header>`;
}

// ---------------------------------------------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------------------------------------------

export async function render(root, app, sub = '') {
  const [shotId, nRaw] = String(sub || '').split('/');
  const goals = Array.isArray(app.settings.lessonGoals) ? app.settings.lessonGoals : [];
  let shot = shotId ? shotList().find((s) => s.id === shotId) : null;
  if (!shot) shot = pickShot({ log: readLog(), goals, scene: sceneMap()[app.settings.picScene] ? app.settings.picScene : '' }) || shotList()[0];
  let alive = true, abort = null, ctrl = null, recTimer = 0, autoStop = 0, attemptUrl = null, playEl = null;
  const host = createRepeatHost(app, { context: 'pictures' });
  const st = {
    scene: sceneMap()[app.settings.picScene] ? app.settings.picScene : '', pics: [], idx: Math.max(0, Number(nRaw) || 0), load: 'loading', loadErr: '',
    mode: 'speak' /* speak | type */, rec: 'idle' /* idle | starting | recording */, level: 0, recErr: '',
    busy: false, err: '', result: null, typed: '', open: new Set(), cardsAdded: false, imgFailed: false,
  };
  const pic = () => st.pics[st.idx % Math.max(1, st.pics.length)] || null;
  const sceneInfo = () => sceneMap()[shot.scene] || { ja: '', en: '' };

  function setRecording(on) {
    app.isRecording = on;
    app.recordingHash = on ? location.hash : null;
    document.body.classList.toggle('recording', on);
  }

  // ---------- painting ----------
  function photoBlock() {
    const p = pic();
    if (st.load === 'loading') return html`<div class="pt-photo pt-photo-loading" aria-busy="true"><span class="lsn-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="small muted">Finding a photo on Wikimedia Commons…</span></div>`;
    if (st.load === 'error' || !p) {
      return html`<div class="pt-photo pt-photo-err" role="alert"><p>${st.loadErr || 'No photo found for this scene.'}</p>
        <div class="pt-row"><button type="button" class="btn btn-secondary btn-small" data-reload>Try again</button>
        <button type="button" class="btn btn-ghost btn-small" data-nextshot>Another scene</button></div></div>`;
    }
    return html`<figure class="pt-figure">
      <img class="pt-img" src="${p.thumb}" alt="${`A photo of ${sceneInfo().en.toLowerCase()} in ${activeLang() === 'ko' ? 'Korea' : 'Japan'}${p.desc ? `: ${p.desc}` : ''}`.slice(0, 200)}" data-img>
      <figcaption class="pt-attr small muted">Photo: ${p.author || 'Unknown author'} ·
        ${p.licenceUrl ? html`<a href="${p.licenceUrl}" target="_blank" rel="noopener license">${p.licence}</a>` : html`${p.licence}`} ·
        <a href="${p.page}" target="_blank" rel="noopener" data-commons>Wikimedia Commons</a></figcaption>
    </figure>`;
  }

  function hintChips() {
    return html`<div class="pt-hints" role="list" aria-label="Hint words">${shot.hints.map((h, i) => html`<button type="button" role="listitem" class="pt-hint" data-hint="${i}" aria-expanded="${st.open.has(i)}">
        <b lang="ja">${h.word}</b>${st.open.has(i) ? html`<span class="pt-hint-more"><span lang="ja">${h.reading !== h.word ? h.reading : ''}</span> <span class="muted">${h.meaning}</span></span>` : ''}${isTTSAvailable() ? raw(SPEAKER) : ''}</button>`)}</div>
      <p class="small muted">Tap a word to hear it and see its meaning.</p>`;
  }

  function inputBlock() {
    const noKey = !app.settings.apiKey;
    const offline = isOffline();
    if (st.busy) return html`<div class="rd-loading" aria-live="polite"><span class="lsn-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="small muted">Gemini is looking at the photo and your description… (10–30 s)</span>
      <button type="button" class="btn btn-ghost btn-small" data-cancel>Cancel</button></div>`;
    const warn = offline ? html`<p class="small nudge" data-offline><b>You’re offline.</b> Feedback needs internet — you can still practise out loud.</p>`
      : noKey ? html`<p class="small nudge" data-nokey><b>Feedback needs a free Gemini key.</b> <a href="#/settings">Add it in Settings</a> — you can still practise out loud.</p>` : '';
    const canAsk = !noKey && !offline && pic();
    if (st.mode === 'type') {
      return html`${warn}<label class="field"><span>Type your description (Japanese)</span>
        <textarea class="input pt-text" rows="4" lang="ja" data-typed placeholder="例：駅のホームで、たくさんの人が電車を待ってる。">${st.typed}</textarea></label>
        <div class="pt-row"><button type="button" class="btn btn-primary" data-checktyped ${canAsk ? '' : raw('aria-disabled="true"')}>Check it</button>
        <button type="button" class="btn btn-ghost btn-small" data-mode="speak">${raw(MIC)} Speak instead</button></div>
        ${st.err ? html`<p class="small lsn-err" role="alert">${st.err}</p>` : ''}`;
    }
    const rec = st.rec === 'recording';
    return html`${warn}<div class="pt-rec">
        <button type="button" class="btn ${rec ? 'btn-rec is-recording' : 'btn-primary'} pt-recbtn" data-rec ${st.rec === 'starting' ? raw('disabled') : ''} aria-pressed="${rec}">
          ${raw(rec ? STOP : MIC)} ${rec ? 'Done' : st.rec === 'starting' ? 'Starting mic…' : attemptUrl ? 'Record again' : 'Record'}</button>
        ${rec ? html`<span class="pt-live"><span class="rpt-meter" aria-hidden="true"><i data-lvl></i></span><span class="small" data-rectime>0:00</span></span>` : ''}
        ${attemptUrl && !rec ? html`<button type="button" class="btn btn-ghost btn-small" data-playmine>▶ You</button>` : ''}
      </div>
      <p class="small muted">${rec ? 'Talking… tap Done when you’ve finished (up to 90 s).' : canAsk ? 'Tap Record, describe the photo in 3–4 sentences, tap Done — Gemini checks it.' : 'Tap Record and describe the photo out loud.'}</p>
      <button type="button" class="btn btn-ghost btn-small" data-mode="type">⌨ Type instead</button>
      ${st.recErr ? html`<p class="small lsn-err" role="alert">${st.recErr}</p>` : ''}
      ${st.err ? html`<p class="small lsn-err" role="alert">${st.err}${st.retryWav ? html` <button type="button" class="lp-link" data-retry>Retry</button>` : ''}</p>` : ''}`;
  }

  function resultBlock() {
    const r = st.result;
    if (!r) return '';
    const specs = pictureCardSpecs(r, { scene: sceneInfo().en });
    return html`<section class="card pt-result" aria-labelledby="pt-res-h" data-result>
      <span id="pt-res-h" class="ls-card-title">Feedback</span>
      <p class="pt-enc">${r.encouragement}</p>
      <div class="pt-block"><span class="pt-label small muted">${r.heard === 'typed' ? 'You wrote' : 'You said'}</span><p lang="ja" class="pt-ja">${r.transcript}</p></div>
      <div class="pt-block"><span class="pt-label small muted">More natural</span><p lang="ja" class="pt-ja pt-natural">${r.natural}</p>${raw(host.slot(`nat:${st.resultN}`, { ja: r.natural }))}</div>
      ${r.fixes.length ? html`<div class="pt-block"><span class="pt-label small muted">Fixes</span><ul class="pt-fixes">${r.fixes.map((f) => html`<li>
          <span lang="ja" class="pt-orig">${f.original}</span> → <b lang="ja">${f.natural}</b><br><span class="small muted">${f.why}</span></li>`)}</ul></div>` : ''}
      ${r.add.length ? html`<div class="pt-block"><span class="pt-label small muted">You could add</span><ul class="pt-add">${r.add.map((a) => html`<li><span class="small">${a.idea}</span><br><b lang="ja">${a.ja}</b>
          ${a.words.length ? html`<span class="pt-words small">${a.words.map((w) => html`<span class="pt-word"><span lang="ja">${w.word}</span>${w.reading && w.reading !== w.word ? html` <span lang="ja" class="muted">${w.reading}</span>` : ''} — ${w.meaning}</span>`)}</span>` : ''}</li>`)}</ul></div>` : ''}
      <div class="pt-block"><span class="pt-label small muted">A native might say</span><p lang="ja" class="pt-ja">${r.model}</p>${r.modelEn ? html`<p class="small muted">${r.modelEn}</p>` : ''}${raw(host.slot(`model:${st.resultN}`, { ja: r.model }))}</div>
      <div class="pt-row">
        ${specs.length ? html`<button type="button" class="btn btn-secondary" data-cards ${st.cardsAdded ? raw('disabled') : ''}>${st.cardsAdded ? '✓ Cards added' : `Make ${specs.length} card${specs.length === 1 ? '' : 's'}`}</button>` : ''}
        <button type="button" class="btn btn-ghost" data-again>Try again</button>
        <button type="button" class="btn btn-primary" data-nextshot>Next picture</button>
      </div></section>`;
  }

  function paint() {
    if (!alive) return;
    const sc = sceneInfo();
    root.innerHTML = String(html`${head()}${inputModes('pictures')}
      <div class="pt-scenes" role="group" aria-label="Scene">
        <button type="button" class="lsn-kind-btn" data-scene="" aria-pressed="${!st.scene}">Any</button>
        ${Object.entries(sceneMap()).map(([k, v]) => html`<button type="button" class="lsn-kind-btn" data-scene="${k}" aria-pressed="${st.scene === k}"><span lang="ja">${v.ja}</span></button>`)}
      </div>
      <section class="card pt-card" aria-labelledby="pt-h">
        <div class="ls-plan-head"><span id="pt-h" class="ls-card-title"><span lang="ja">${sc.ja}</span> · ${sc.en}</span>
          <span class="pt-row">${st.pics.length > 1 ? html`<button type="button" class="btn btn-ghost btn-small" data-nextpic>Another photo</button>` : ''}
          <button type="button" class="btn btn-ghost btn-small" data-nextshot>New scene</button></span></div>
        ${photoBlock()}
        <p class="pt-task">Describe the photo out loud — <b>3–4 sentences</b>: where it is, who’s there, what’s happening, how it feels.</p>
        ${hintChips()}
        <div data-input>${inputBlock()}</div>
      </section>
      ${resultBlock()}
      <p class="small muted pt-foot">Photos are openly licensed from Wikimedia Commons and shown with their author and licence.</p>`);
    host.sync(root);
    const img = root.querySelector('[data-img]');
    if (img) img.addEventListener('error', () => { if (!st.imgFailed) { st.imgFailed = true; st.load = 'error'; st.loadErr = 'The photo didn’t load. Check your connection, or try another one.'; paint(); } }, { once: true });
  }
  function paintInput() { const el = root.querySelector('[data-input]'); if (el) el.innerHTML = String(inputBlock()); else paint(); }

  // ---------- photos ----------
  async function loadPics(force = false) {
    st.load = 'loading'; st.imgFailed = false; paint();
    try {
      const pics = await picturesForShot(shot, { force });
      if (!alive) return;
      st.pics = pics;
      st.load = pics.length ? 'ready' : 'error';
      st.loadErr = pics.length ? '' : 'No openly licensed photo was found for this scene right now.';
    } catch (e) {
      if (!alive) return;
      st.load = 'error';
      st.loadErr = isOffline() ? 'You’re offline — photos come from Wikimedia Commons, so they need internet.' : 'Couldn’t reach Wikimedia Commons for photos. Check your connection and try again.';
      console.warn('picture talk: photos failed', e?.message || e);
    }
    paint();
  }

  // ---------- recording ----------
  function onLevel(l) {
    st.level = st.level * 0.6 + Math.max(0, Math.min(1, Number(l) || 0)) * 0.4;
    const bar = root.querySelector('[data-lvl]');
    if (bar) bar.style.transform = `scaleX(${Math.max(0.04, st.level)})`;
  }
  function startRec() {
    st.recErr = ''; st.err = '';
    if (app.isRecording) { st.recErr = 'Stop the other recording first.'; paintInput(); return; }
    const audio = app.audio;
    if (!audio) { st.recErr = 'Loading the recorder… tap again in a second.'; app.loadAudio?.().then(() => { if (alive) { st.recErr = ''; paintInput(); } }, () => {}); paintInput(); return; }
    if (!audio.isRecordingSupported?.()) { st.recErr = 'Recording isn’t supported in this browser — type your description instead.'; st.mode = 'type'; paintInput(); return; }
    stopAllRepeats(); stopSpeaking(); stopMine();
    st.rec = 'starting'; paintInput();
    sfx('recStart', app); SFX?.setRecording?.(true, 'pictures');
    let p;
    try { p = audio.startRecording({ onLevel }); } catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    p.then((c) => {
      if (!alive || st.rec !== 'starting') { try { c.cancel(); } catch { /* */ } SFX?.setRecording?.(false, 'pictures'); return; }
      ctrl = c; st.rec = 'recording'; st.level = 0; setRecording(true); paintInput();
      const t0 = Date.now();
      recTimer = setInterval(() => { const tm = root.querySelector('[data-rectime]'); if (tm) { const s = Math.floor((Date.now() - t0) / 1000); tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; } }, 250);
      autoStop = setTimeout(() => { if (ctrl === c) stopRec(); }, REC_MAX_SEC * 1000);
    }).catch((e) => {
      SFX?.setRecording?.(false, 'pictures');
      st.rec = 'idle';
      if (!alive) return;
      st.recErr = e?.code === 'permission' ? 'Microphone access is blocked — allow it in your browser’s site settings, or type instead.' : 'Couldn’t start the microphone — you can type instead.';
      paintInput();
    });
  }
  function endTimers() { clearInterval(recTimer); clearTimeout(autoStop); recTimer = 0; autoStop = 0; }
  async function stopRec() {
    if (!ctrl) return;
    const c = ctrl; ctrl = null; endTimers();
    st.rec = 'idle'; setRecording(false);
    let rec;
    try { rec = await c.stop(); } catch { SFX?.setRecording?.(false, 'pictures'); st.recErr = 'Recording failed — try again.'; if (alive) paintInput(); return; }
    SFX?.setRecording?.(false, 'pictures'); sfx('recStop', app);
    if (!alive) return;
    if (!rec?.blob?.size || (rec.durationSec || 0) < REC_MIN_SEC) { st.recErr = 'Too short — tap Record, describe the photo, then tap Done.'; paintInput(); return; }
    let wav;
    try { const pcm = await app.audio.blobToMonoPCM(rec.blob, 16000); wav = app.audio.encodeWav(pcm.samples, pcm.sampleRate); } catch {
      st.recErr = 'Couldn’t read that recording on this device — try again or type instead.'; if (alive) paintInput(); return;
    }
    if (attemptUrl) URL.revokeObjectURL(attemptUrl);
    attemptUrl = URL.createObjectURL(wav);
    if (!app.settings.apiKey || isOffline()) { paintInput(); return; } // practice only
    check({ wavBlob: wav });
  }
  function cancelRec() {
    endTimers();
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; }
    if (app.recordingHash) setRecording(false);
    SFX?.setRecording?.(false, 'pictures');
    st.rec = 'idle';
  }
  function stopMine() { if (playEl) { try { playEl.pause(); } catch { /* */ } playEl = null; } }

  // ---------- Gemini ----------
  async function check({ wavBlob, text }) {
    const p = pic();
    if (!p) return;
    if (!app.settings.apiKey) { st.err = 'Add your Gemini key in Settings to get feedback.'; paintInput(); return; }
    if (isOffline()) { st.err = 'You’re offline — feedback needs internet.'; paintInput(); return; }
    st.busy = true; st.err = ''; st.retryWav = null; paintInput();
    const ac = new AbortController(); abort = ac;
    try {
      let blob;
      try { blob = await imageBlob(p.thumb); } catch { throw Object.assign(new Error('photo'), { code: 'photo' }); }
      const r = await describePicture({ apiKey: app.settings.apiKey, model: app.settings.model, image: { blob, mimeType: blob.type }, wavBlob, text,
        hints: shot.hints, scene: sceneInfo().en, level: app.settings.level || 'N3', signal: ac.signal });
      if (abort !== ac || !alive) return;
      st.result = r; st.cardsAdded = false; st.resultN = (st.resultN || 0) + 1;
      const log = readLog(); log.push({ shot: shot.id, file: p.file, at: Date.now(), date: localDateStr(), typed: !!text }); writeLog(log);
      sfx('complete', app);
    } catch (e) {
      if (abort !== ac || !alive) return;
      if (e?.code !== 'aborted') {
        st.err = e?.code === 'photo' ? 'Couldn’t load the photo to send to Gemini — try another photo.' : pictureErrorMessage(e);
        if (wavBlob && ['rate_limit', 'network', 'bad_response', 'model'].includes(e?.code)) st.retryWav = wavBlob;
        console.warn('picture talk failed', e?.code || e);
      }
    } finally {
      if (abort === ac) { abort = null; st.busy = false; }
    }
    if (!alive) return;
    if (st.result) { paint(); root.querySelector('[data-result]')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); } else paintInput();
  }

  async function addCards() {
    const specs = pictureCardSpecs(st.result, { scene: sceneInfo().en });
    try {
      const made = await app.addLessonCards(specs, `pic:${shot.id}`);
      st.cardsAdded = true;
      app.toast(made.length ? `Added ${made.length} card${made.length === 1 ? '' : 's'} to Review.` : 'Those are already in Review.');
      if (made.length) sfx('correct', app);
    } catch (e) { app.toast(`Couldn’t add the cards: ${e?.message || e}`, { kind: 'error' }); }
    paint();
  }

  function goShot(next, n = 0) {
    cancelRec();
    app.navigate(picHref(next.id, n));
  }

  // ---------- events ----------
  root.addEventListener('click', (ev) => {
    const t = ev.target;
    const sc = t.closest('[data-scene]');
    if (sc) {
      st.scene = sc.dataset.scene;
      app.setSetting('picScene', st.scene).catch(() => {});
      const next = pickShot({ log: readLog(), goals, scene: st.scene, exclude: [shot.id] });
      if (next && next.id !== shot.id) goShot(next); else paint();
      return;
    }
    const h = t.closest('[data-hint]');
    if (h) {
      const i = Number(h.dataset.hint);
      if (st.open.has(i)) st.open.delete(i); else st.open.add(i);
      if (isTTSAvailable() && st.rec !== 'recording') { try { unlockTTS(); } catch { /* */ } speak(shot.hints[i].word, { rate: Number(app.settings?.ttsRate) || 0.9 }); }
      const btn = root.querySelector(`[data-hint="${i}"]`);
      const tmp = document.createElement('div');
      tmp.innerHTML = String(hintChips());
      const nb = tmp.querySelector(`[data-hint="${i}"]`);
      if (btn && nb) btn.replaceWith(nb); else paint();
      return;
    }
    if (t.closest('[data-reload]')) { loadPics(true); return; }
    if (t.closest('[data-nextpic]')) { if (st.pics.length > 1) app.navigate(picHref(shot.id, (st.idx + 1) % st.pics.length)); return; }
    if (t.closest('[data-nextshot]')) { const next = pickShot({ log: readLog(), goals, scene: st.scene, exclude: [shot.id] }); if (next) goShot(next); return; }
    const m = t.closest('[data-mode]');
    if (m) { if (st.rec === 'recording') return; st.mode = m.dataset.mode; st.err = ''; paintInput(); if (st.mode === 'type') root.querySelector('[data-typed]')?.focus(); return; }
    if (t.closest('[data-rec]')) { if (st.rec === 'recording') stopRec(); else if (st.rec === 'idle') startRec(); return; }
    if (t.closest('[data-playmine]')) { stopMine(); if (attemptUrl) { playEl = new Audio(attemptUrl); playEl.play().catch(() => {}); } return; }
    if (t.closest('[data-checktyped]')) {
      st.typed = root.querySelector('[data-typed]')?.value || '';
      if (t.closest('[aria-disabled="true"]')) { st.err = !app.settings.apiKey ? 'Add your Gemini key in Settings to get feedback.' : 'You’re offline — feedback needs internet.'; paintInput(); return; }
      if (!st.typed.trim()) { st.err = 'Type a few sentences first.'; paintInput(); return; }
      check({ text: st.typed });
      return;
    }
    if (t.closest('[data-retry]')) { const w = st.retryWav; if (w) check({ wavBlob: w }); return; }
    if (t.closest('[data-cancel]')) { abort?.abort(); abort = null; st.busy = false; paintInput(); return; }
    if (t.closest('[data-cards]')) { addCards(); return; }
    if (t.closest('[data-again]')) { st.result = null; st.err = ''; paint(); root.querySelector('[data-input]')?.scrollIntoView?.({ block: 'center' }); }
  });
  root.addEventListener('input', (ev) => { if (ev.target.matches('[data-typed]')) st.typed = ev.target.value; });
  const offs = [app.on('online', () => { if (alive && st.load === 'error') loadPics(); else paintInput(); }), app.on('settings', ({ key } = {}) => { if (key === 'apiKey' && alive) paintInput(); })];

  if (!app.audio) app.loadAudio?.().catch(() => {});
  paint();
  loadPics();
  return () => {
    alive = false; abort?.abort();
    cancelRec(); stopMine(); stopSpeaking();
    if (attemptUrl) URL.revokeObjectURL(attemptUrl);
    try { host.destroy(); } catch { /* */ }
    offs.forEach((f) => f());
  };
}
