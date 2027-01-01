// listen-watch.js — v8 "Just watch" (extensive listening): any library video or pasted link, captions off, no quiz.
//   #/listen/watch                     → picker: weekly minutes + goal, continue watching, paste a link, library
//   #/listen/watch/<videoId>[/<start>] → the player; a timer logs minutes ONLY while the player is actually playing
// Minutes go to listenLog as { kind:'watch', mode:'watch', seconds, … } (listen-core.js watchRecord/weeklyListening).
// No Gemini, no transcript (so no "tap a line to mine it" here). The YouTube player stays visible, never covered.
import { html, raw, localDateStr } from '../util.js';
import { createPlayer, RATES, parseYouTubeUrl } from '../yt.js';
import * as L from './listen-core.js';
import { activeLang, langOf } from '../lang.js';
import { loadLibrary } from './listen-player.js';

const PLAY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"></path></svg>';
const RESUME_KEY = 'hn-watch-resume'; // per device; separate from the clip player's hn-listen-resume
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const thumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
const thumbImg = (id, cls, w, h) => (isOffline() ? html`<span class="${cls} lsn-thumb-off" aria-hidden="true"></span>`
  : html`<img class="${cls}" src="${thumb(id)}" alt="" loading="lazy" width="${w}" height="${h}">`);
export const watchHref = (id, start = 0) => `#/listen/watch/${encodeURIComponent(id)}/${Math.max(0, Math.floor(Number(start) || 0))}`;

function readResume() { try { return JSON.parse(localStorage.getItem(RESUME_KEY) || '{}') || {}; } catch { return {}; } }
function writeResume(map) { try { localStorage.setItem(RESUME_KEY, JSON.stringify(map)); } catch { /* private mode */ } }
/** Videos left part-way in Just watch, newest first (Listen home shows the first as "Continue watching"). */
export function continueWatching() { const m = readResume(); return L.watchResumeList(m).filter((c) => langOf(m[c.videoId]) === activeLang()); }

const minLabel = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);

/** The weekly-minutes card (Listen home + picker). */
export function weeklyCard(app, { link = true, goalPicker = false } = {}) {
  const w = L.weeklyListening(app.langListenLog(), localDateStr(), { goalMin: app.settings.watchGoalMin });
  const pct = Math.min(100, w.pct);
  return html`<section class="card lsn-watchcard" data-watchweek aria-labelledby="lsn-watch-h">
    <div class="ls-plan-head"><span id="lsn-watch-h" class="ls-card-title"><span lang="ja">多聴</span> · Just watch</span>
      <span class="small muted" data-watchmin>${w.thisWeek} / ${w.goalMin} min this week</span></div>
    <div class="lsn-goalbar" role="progressbar" aria-label="Listening minutes this week" aria-valuemin="0" aria-valuemax="${w.goalMin}" aria-valuenow="${Math.min(w.thisWeek, w.goalMin)}"><i style="width:${pct}%"></i></div>
    <p class="small muted">${w.met ? html`<b>Goal met</b> — ${w.thisWeek} min of real Japanese without subtitles this week.`
      : html`Watch anything Japanese with <b>captions off and no quiz</b> — just follow along. ${w.left} min to go this week.`}</p>
    ${goalPicker ? html`<label class="field lsn-goalpick"><span>Weekly goal</span><select class="input" data-watchgoal>
      ${L.WATCH_GOALS.map((g) => html`<option value="${g}" ${g === w.goalMin ? 'selected' : ''}>${minLabel(g)} a week</option>`)}</select></label>` : ''}
    ${link ? html`<a class="btn btn-secondary btn-wide" href="#/listen/watch" data-justwatch>${raw(PLAY)} Just watch</a>` : ''}
  </section>`;
}

function head(sub = '') {
  return html`<header class="page-head"><div><p class="eyebrow">聴解 · Listen · Just watch${sub ? ` · ${sub}` : ''}</p><h1 lang="ja">多聴</h1></div></header>`;
}

/** #/listen/watch[/<id>[/<start>]] */
export async function renderWatch(root, app, param = '') {
  const m = String(param || '').match(/^([A-Za-z0-9_-]{11})(?:\/(\d+))?$/);
  if (m) return renderPlayer(root, app, m[1], m[2] != null ? Number(m[2]) : null);
  return renderPicker(root, app);
}

async function renderPicker(root, app) {
  let alive = true;
  const ui = { err: '' };
  root.innerHTML = String(html`${head()}<p class="muted small">Loading…</p>`);
  const lib = await loadLibrary();
  if (!alive) return undefined;
  const chById = new Map(lib.channels.map((c) => [c.id, c]));
  const skip = new Set(app.settings.listenSkip || []);
  function paint() {
    const cont = continueWatching().slice(0, 3);
    root.innerHTML = String(html`${head()}<p><a class="lp-link" href="#/listen">← Back to Listen</a></p>
      ${isOffline() ? html`<section class="card nudge" data-offline><p><b>You’re offline.</b> Videos need internet.</p></section>` : ''}
      ${weeklyCard(app, { link: false, goalPicker: true })}
      ${cont.length ? html`<section class="card" aria-labelledby="lsn-cw-h"><span id="lsn-cw-h" class="ls-card-title">Continue watching</span>
        <ul class="lsn-list">${cont.map((c) => html`<li><a class="lsn-item" href="${watchHref(c.videoId, c.t)}" data-contwatch>
          ${thumbImg(c.videoId, 'lsn-item-thumb', 96, 54)}<span class="lsn-item-main"><span class="lsn-item-title">${c.title || 'YouTube video'}</span>
          <span class="small muted">from ${L.fmtTime(c.t)}</span></span></a></li>`)}</ul></section>` : ''}
      <section class="card lsn-paste" aria-labelledby="lsn-wpaste-h">
        <label id="lsn-wpaste-h" class="ls-card-title" for="lsn-wurl">Watch any YouTube link</label>
        <p class="small muted">Vlogs, podcasts, a drama’s official channel — anything you enjoy. Longer is fine here: nothing is sent to Gemini.</p>
        <form class="lsn-paste-row" data-watchpaste>
          <input id="lsn-wurl" class="input" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://youtu.be/…" data-wurl>
          <button type="submit" class="btn btn-primary">Watch</button></form>
        ${ui.err ? html`<p class="small lsn-err" role="alert">${ui.err}</p>` : ''}
      </section>
      ${lib.videos.length ? html`<section class="card" aria-labelledby="lsn-wlib-h"><span id="lsn-wlib-h" class="ls-card-title">From the library</span>
        <ul class="lsn-list">${lib.videos.filter((v) => !skip.has(v.id)).slice(0, 40).map((v) => html`<li><a class="lsn-item" href="${watchHref(v.id, v.start)}" data-watchlib>
          ${thumbImg(v.id, 'lsn-item-thumb', 96, 54)}<span class="lsn-item-main"><span class="lsn-item-title">${v.title || 'YouTube video'}</span>
          <span class="small muted">${chById.get(v.channel)?.name || ''}${v.level ? ` · ${L.levelTag(v.level)}` : ''}</span></span></a></li>`)}</ul></section>` : ''}`);
  }
  root.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-watchpaste]')) return;
    ev.preventDefault();
    const parsed = parseYouTubeUrl(root.querySelector('[data-wurl]')?.value || '');
    if (!parsed) { ui.err = 'That doesn’t look like a YouTube link.'; paint(); return; }
    app.navigate(watchHref(parsed.videoId, parsed.start));
  });
  root.addEventListener('change', async (ev) => {
    if (!ev.target.matches('[data-watchgoal]')) return;
    await app.setSetting('watchGoalMin', L.normWatchGoal(ev.target.value));
    if (alive) paint();
  });
  const off = app.on('listen', () => { if (alive) paint(); });
  paint();
  return () => { alive = false; off(); };
}

async function renderPlayer(root, app, videoId, startRaw) {
  let alive = true, player = null, tickId = 0, lastSave = 0, lastResume = 0;
  const lib = await loadLibrary();
  if (!alive) return undefined;
  const libVideo = lib.videos.find((v) => v.id === videoId) || null;
  const saved = readResume()[videoId];
  const start = startRaw != null ? startRaw : Math.floor(Number(saved?.t) || Number(libVideo?.start) || 0);
  let title = libVideo?.title || saved?.title || '';
  const startedAt = Date.now();
  let acc = L.watchStart();
  // Clock: real time (tests may speed it up with window.__hnWatchScale; the gap cap scales with it).
  const scale = () => Math.max(1, Number(globalThis.__hnWatchScale) || 1);
  let vnow = Date.now(), lastReal = Date.now();
  const now = () => { const r = Date.now(); vnow += (r - lastReal) * scale(); lastReal = r; return vnow; };
  const rate = () => (RATES.includes(Number(app.settings.listenRate)) ? Number(app.settings.listenRate) : 1);
  const playing = () => !!player && player.state() === 1;

  root.innerHTML = String(html`<div class="lp-top"><a class="lp-close" href="#/listen/watch" aria-label="Close">✕</a>
      <span class="lp-step">Just watch · captions off · no quiz</span><span class="lp-spacer"></span></div>
    <section class="card lsn-player" aria-label="YouTube video">
      <div class="yt-box"><div class="yt-frame" data-yt></div></div>
      <div class="lsn-controls">
        <div class="lsn-speed" role="group" aria-label="Playback speed">${RATES.map((r) => html`<button type="button" class="lsn-rate" data-rate="${r}" aria-pressed="${r === rate() ? 'true' : 'false'}">${r}×</button>`)}</div>
        <span class="lsn-watchclock" data-watchclock aria-live="off">0:00 watched</span>
      </div>
      <p class="small muted lsn-src" data-src>${title}</p>
    </section>
    <section class="card lp-card"><span class="lp-card-label">Just listen</span>
      <p class="lsn-lead">Don’t pause to look things up. Follow the story, guess from context, enjoy it. Only time while the video is playing counts.</p>
      <p class="small muted">If subtitles show up, switch them off with the player’s CC button. Slower speed is fine.</p>
      <p class="small" data-watchweekline></p>
      <div class="btn-row"><button type="button" class="btn btn-primary" data-watchdone>Done</button>
        <a class="btn btn-ghost" href="#/listen/v/${encodeURIComponent(videoId)}/${start}">Study a clip of it instead</a></div>
    </section>`);
  const $ = (s) => root.querySelector(s);

  function paintClock() {
    const s = L.watchSeconds(acc);
    const el = $('[data-watchclock]');
    if (el) el.textContent = `${L.fmtTime(s)} watched`;
    const w = L.weeklyListening(app.langListenLog(), localDateStr(), { goalMin: app.settings.watchGoalMin });
    const rec = currentRecord();
    const already = app.langListenLog().some((r) => r.id === rec?.id);
    const extra = already ? 0 : Math.floor(s / 60);
    const line = $('[data-watchweekline]');
    if (line) line.textContent = `This week: ${w.thisWeek + extra} of ${w.goalMin} min.`;
  }
  const currentRecord = () => L.watchRecord({ startedAt, videoId, title, seconds: L.watchSeconds(acc), rate: rate() });
  async function save() {
    const rec = currentRecord();
    if (!rec) return;
    lastSave = Date.now();
    try { await app.saveListenLog(rec); } catch (e) { console.warn('watch log save failed', e); }
  }
  function rememberPos(force = false) {
    if (!player || (!force && Date.now() - lastResume < 4000)) return;
    lastResume = Date.now();
    let d = 0;
    try { d = Number(player.player?.getDuration?.()) || 0; } catch { /* */ }
    const t = player.currentTime();
    if (t > 0) writeResume(L.putWatchResume(readResume(), videoId, { t, title, duration: d, lang: activeLang() }));
  }
  function tick() {
    if (!alive) return;
    acc = L.watchTick(acc, { playing: playing(), now: now(), maxGapMs: 5000 * scale() });
    paintClock();
    if (playing()) rememberPos();
    if (Date.now() - lastSave > 30000 && L.watchSeconds(acc) >= L.WATCH_MIN_SAVE_SEC) save();
  }

  if (isOffline()) {
    $('.lsn-player').hidden = true;
    $('[data-watchweekline]').textContent = 'You’re offline — videos need internet.';
  } else {
    player = createPlayer($('[data-yt]'), {
      videoId, start, rate: rate(),
      onState: (s) => {
        tick(); // close/open a playing stretch exactly at the state change
        if (s === 1) {
          try { player?.player?.unloadModule?.('captions'); } catch { /* not all players */ }
          if (!title) { try { title = String(player?.player?.getVideoData?.()?.title || ''); $('[data-src]').textContent = title; } catch { /* */ } }
        }
        if (s === 2 || s === 0) { rememberPos(true); save(); }
      },
      onError: (code, msg) => { if (alive) $('[data-watchweekline]').textContent = msg; },
    });
    tickId = setInterval(tick, 1000);
  }
  paintClock();

  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.rate) {
      const r = Number(b.dataset.rate);
      player?.setRate(r);
      root.querySelectorAll('[data-rate]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.rate) === r)));
      app.setSetting('listenRate', r).catch(() => {});
    } else if (b.matches('[data-watchdone]')) {
      tick(); player?.pause(); rememberPos(true);
      await save();
      const s = L.watchSeconds(acc);
      app.toast(s >= L.WATCH_MIN_SAVE_SEC ? `${Math.max(1, Math.round(s / 60))} min of listening logged.` : 'Nothing logged — play the video for a bit first.');
      app.navigate('#/listen/watch');
    }
  });

  return () => {
    if (!alive) return;
    tick();
    alive = false;
    clearInterval(tickId);
    rememberPos(true);
    save();
    player?.destroy();
  };
}
