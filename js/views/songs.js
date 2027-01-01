// views/songs.js — 歌 Songs (input side, entered from the Listen home's 聴く | 読む | 歌 | 写真 switch).
//   #/listen/songs               → home: paste a song / playlist link, your playlists, your songs
//   #/listen/songs/pl/<listId>   → playlist import (the official player loads the playlist; getPlaylist() lists the songs)
//   #/listen/songs/<videoId>     → song page: official player (always visible), lyrics link (YouTube Music), Gemini
//                                  breakdown (theme, key words, grammar/style notes — NO lyrics), Catch the word, cards
// COPYRIGHT: no lyrics are shown, stored or reconstructed anywhere here. js/songs.js lyricGuard() validates the breakdown;
// only that validated object is cached (IndexedDB `clips`, id `song:<videoId>`, lines: []). All model text goes
// through html`` (escaped).
import { html, raw, announce, untimedChoices } from '../util.js';
import { captureFocus } from '../a11y.js';
import { createPlayer, loadYouTubeAPI, NOCOOKIE_HOST, isNotEmbeddable } from '../yt.js';
import { speak, unlockTTS, stopSpeaking, isTTSAvailable } from '../tts.js';
import { inputModes } from './listen.js';
import { langOf, activeLang } from '../lang.js';
import {
  parseSongUrl, lyricsUrl, playlistUrl, analyzeSong, createCatchGame, songCardSpec, fmtSec, CATCH,
} from '../songs.js';

/** The learner's YouTube Music playlist, shared during setup (2026-12-23). Shown as a one-tap import until they add one. */
export const SUGGESTED_PLAYLIST = { id: 'PLVIga2jEDvwc', title: 'Your YouTube Music playlist' };

/** Playlist IDs are PL + 16 or 32 chars (OLAK5uy_ + 33, etc.); shorter PL… IDs are a cut-off link. */
export function playlistIdLooksComplete(id) {
  const t = String(id || '');
  if (/^PL/.test(t)) return t.length === 18 || t.length >= 34;
  return t.length >= 18;
}

/** Fallback: read the list with the learner's own Google key (needs "YouTube Data API v3" enabled on that key's project). */
async function playlistViaDataApi(listId, apiKey, signal) {
  const ids = [], titles = {};
  let page = '';
  for (let n = 0; n < 4; n++) { // up to 200 songs
    const u = new URL('https://www.googleapis.com/youtube/v3/playlistItems');
    u.searchParams.set('part', 'snippet'); u.searchParams.set('maxResults', '50'); u.searchParams.set('playlistId', listId);
    if (page) u.searchParams.set('pageToken', page);
    const r = await fetch(u, { headers: { 'x-goog-api-key': apiKey }, signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const reason = j?.error?.errors?.[0]?.reason || j?.error?.status || '';
      const e = new Error(reason === 'accessNotConfigured' || /SERVICE_DISABLED|API_KEY_SERVICE_BLOCKED/.test(JSON.stringify(j?.error || {}))
        ? 'not-enabled' : reason === 'playlistNotFound' || r.status === 404 ? 'not-found' : `http-${r.status}`);
      throw e;
    }
    for (const it of j.items || []) {
      const v = it?.snippet?.resourceId?.videoId;
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v) && !ids.includes(v)) { ids.push(v); if (it.snippet.title) titles[v] = String(it.snippet.title); }
    }
    page = j.nextPageToken || '';
    if (!page) break;
  }
  return { ids, titles };
}

const PLAY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"></path></svg>';
const SPEAKER = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
const EXT = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>';
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const thumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
const songHref = (id) => `#/listen/songs/${encodeURIComponent(id)}`;
const plHref = (id) => `#/listen/songs/pl/${encodeURIComponent(id)}`;
const songKey = (id) => `song:${id}`;
const thumbImg = (id, cls, w, h) => (isOffline() ? html`<span class="${cls} lsn-thumb-off" aria-hidden="true"></span>`
  : html`<img class="${cls}" src="${thumb(id)}" alt="" loading="lazy" width="${w}" height="${h}">`);

let sfxP = null;
function sfx(name, app) {
  if (!sfxP) sfxP = import('../sfx.js').catch(() => null);
  sfxP.then((m) => { try { m?.play?.(name, { app }); } catch { /* */ } }).catch(() => {});
}

function head(sub = '') {
  return html`<header class="page-head"><div><p class="eyebrow">歌 · Songs${sub ? ` · ${sub}` : ''}</p><h1 lang="ja">歌</h1></div></header>`;
}

// ---------------------------------------------------------------------------------------------------------------
// Storage: song records in the `clips` store (id song:<videoId>, lines: [] so backups keep them)
// ---------------------------------------------------------------------------------------------------------------

export async function getSongs(app) {
  const all = await app.db.getAllClips().catch(() => []);
  return all.filter((c) => c && typeof c.id === 'string' && c.id.startsWith('song:') && !c.hidden && langOf(c) === app.lang());
}
async function getSong(app, videoId) { return (await app.db.getClip(songKey(videoId)).catch(() => null)) || null; }
async function saveSong(app, rec) {
  const r = { kind: 'song', lines: [], lang: app.lang(), ...rec, id: songKey(rec.videoId) };
  await app.db.putClip(r);
  app.emit('songs');
  return r;
}
/** Create or update (merging) a song record. */
async function upsertSong(app, videoId, patch = {}) {
  const old = await getSong(app, videoId);
  const base = old || { videoId, addedAt: Date.now(), title: '' };
  const next = { ...base, ...patch, videoId };
  if (old && !patch.title) next.title = old.title || '';
  if (patch.hidden === undefined && old?.hidden) next.hidden = false;
  return saveSong(app, next);
}

const allPlaylists = (app) => (Array.isArray(app.settings.songPlaylists) ? app.settings.songPlaylists : []);
const playlists = (app) => allPlaylists(app).filter((p) => langOf(p) === app.lang());
async function savePlaylist(app, pl) {
  const lang = app.lang();
  const mine = [{ ...pl, lang, at: Date.now() }, ...playlists(app).filter((p) => p.id !== pl.id)].slice(0, 12);
  await app.setSetting('songPlaylists', [...mine, ...allPlaylists(app).filter((p) => langOf(p) !== lang)]);
}

function songErrorMessage(e) {
  switch (e?.code) {
    case 'auth': return 'Gemini rejected the API key. Check it in Settings.';
    case 'rate_limit': return `Gemini’s free-tier limit was reached. Try again ${e.retryAfterSec ? `in about ${Math.ceil(e.retryAfterSec)} s` : 'in a minute'}.`;
    case 'network': return e?.status >= 500 ? 'Gemini’s servers are busy right now. Retry in a moment.' : 'Couldn’t reach Gemini. Check your connection and retry.';
    case 'model': return 'The selected Gemini model can’t read YouTube videos for this key. Pick another model in Settings, or retry.';
    case 'video_private': return 'Gemini can only read public YouTube videos — this one seems private, unlisted or region-locked.';
    case 'no_speech': return `${e.message || 'No vocals found.'} Breakdowns work on songs sung in ${activeLang() === 'ko' ? 'Korean' : 'Japanese'}.`;
    case 'bad_response': return 'Gemini’s breakdown didn’t pass the app’s checks (too few usable words, or it looked like lyrics). Retry — it usually works the second time.';
    case 'aborted': return 'Cancelled.';
    default: return `Couldn’t break down this song: ${String(e?.message || 'unknown error').slice(0, 160)}`;
  }
}

/** Title via oEmbed (CORS may block it in some browsers → ''). */
async function oembedTitle(videoId, timeoutMs = 6000) {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ac?.abort(), timeoutMs);
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`, { signal: ac?.signal });
    if (!r.ok) return '';
    const j = await r.json();
    return String(j?.title || '').slice(0, 160);
  } catch { return ''; } finally { clearTimeout(timer); }
}

// ---------------------------------------------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------------------------------------------

export async function render(root, app, sub = '') {
  const s = String(sub || '');
  const pl = s.match(/^pl\/([A-Za-z0-9_-]{10,80})$/);
  if (pl) return renderPlaylist(root, app, pl[1]);
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return renderSong(root, app, s);
  return renderHome(root, app);
}

// ---------------------------------------------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------------------------------------------

async function renderHome(root, app) {
  let alive = true;
  const ui = { err: '' };
  let songs = await getSongs(app);
  if (!alive) return undefined;

  function songItem(r) {
    const n = r.analysis?.words?.length || 0;
    const best = r.catchBest?.pct;
    return html`<li class="md-song-row"><a class="lsn-item" href="${songHref(r.videoId)}">
        ${thumbImg(r.videoId, 'lsn-item-thumb', 96, 54)}
        <span class="lsn-item-main"><span class="lsn-item-title">${r.analysis?.titleJa || r.title || 'YouTube song'}</span>
          <span class="small muted">${r.analysis?.artist ? `${r.analysis.artist} · ` : ''}${n ? `${n} words` : 'not broken down yet'}${Number.isFinite(best) ? ` · caught ${best}%` : ''}${r.cards ? ` · ${r.cards} card${r.cards === 1 ? '' : 's'}` : ''}</span></span></a>
      <button type="button" class="icon-btn md-remove" data-remove="${r.videoId}" aria-label="Remove ${r.title || 'this song'} from your songs">✕</button></li>`;
  }

  function paint() {
    const pls = playlists(app);
    const list = songs.slice().sort((a, b) => (b.openedAt || b.addedAt || 0) - (a.openedAt || a.addedAt || 0));
    root.innerHTML = String(html`${head()}${inputModes('songs')}
      ${isOffline() ? html`<section class="card nudge" data-offline><p><b>You’re offline.</b> Songs play from YouTube, so they need internet. Breakdowns you’ve already made are saved.</p></section>` : ''}
      <section class="card md-intro">
        <p class="md-lead">Study the words in songs you love: a short theme summary, 8–15 key words with <b>our own</b> everyday example sentences, grammar and style notes, and a <b>Catch the word</b> game while the song plays.</p>
        <p class="small muted">Lyrics stay on YouTube Music (open its <b>Lyrics</b> tab) — this app never shows or saves them.</p>
      </section>
      <section class="card lsn-paste" aria-labelledby="md-paste-h">
        <label id="md-paste-h" class="ls-card-title" for="md-url">Paste a song or playlist link</label>
        <p class="small muted">YouTube Music or YouTube: a song (<code>watch?v=…</code>, <code>youtu.be/…</code>) or a playlist (<code>playlist?list=…</code>). In YouTube Music: ⋮ → Share → Copy link.</p>
        <form class="lsn-paste-row" data-paste>
          <input id="md-url" class="input" type="text" inputmode="url" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://music.youtube.com/…" data-url>
          <button type="submit" class="btn btn-primary">Open</button></form>
        ${ui.err ? html`<p class="small lsn-err" role="alert">${ui.err}</p>` : ''}
      </section>
      <section class="card md-pls" aria-labelledby="md-pls-h">
        <span id="md-pls-h" class="ls-card-title">Playlists</span>
        ${pls.length ? html`<ul class="md-pl-list">${pls.map((p) => html`<li><a class="md-pl" href="${plHref(p.id)}"><span class="md-pl-icon" aria-hidden="true">♪</span>
            <span class="md-pl-main"><span>${p.title || 'Playlist'}</span><span class="small muted">${p.count ? `${p.count} songs` : 'Open to list the songs'}</span></span></a></li>`)}</ul>`
          : app.lang() === 'ja' && playlistIdLooksComplete(SUGGESTED_PLAYLIST.id) ? html`<a class="md-pl" href="${plHref(SUGGESTED_PLAYLIST.id)}" data-suggested><span class="md-pl-icon" aria-hidden="true">♪</span>
            <span class="md-pl-main"><span>${SUGGESTED_PLAYLIST.title}</span><span class="small muted">The playlist you shared — tap to list its songs</span></span></a>`
          : html`<p class="small muted">Paste a playlist link above (YouTube Music: ⋮ → Share → Copy link) to list its songs.</p>`}
      </section>
      <section class="card md-songs" aria-labelledby="md-songs-h">
        <span id="md-songs-h" class="ls-card-title">Your songs</span>
        ${list.length ? html`<ul class="lsn-list">${list.map(songItem)}</ul>` : html`<p class="small muted">Songs you open show up here with their breakdowns (saved on this device).</p>`}
      </section>`);
  }

  root.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-paste]')) return;
    ev.preventDefault();
    const p = parseSongUrl(root.querySelector('[data-url]')?.value || '');
    if (!p) { ui.err = 'That doesn’t look like a YouTube or YouTube Music link. Try https://music.youtube.com/watch?v=… or a playlist link.'; paint(); return; }
    ui.err = '';
    if (p.videoId) app.navigate(songHref(p.videoId));
    else app.navigate(plHref(p.listId));
    if (p.videoId && p.listId) savePlaylist(app, { id: p.listId, title: 'Playlist' }).catch(() => {});
  });
  root.addEventListener('click', async (ev) => {
    const rm = ev.target.closest('[data-remove]');
    if (rm && root.contains(rm)) {
      const id = rm.dataset.remove;
      try { await upsertSong(app, id, { hidden: true }); } catch (e) { app.toast(`Couldn’t remove it: ${e?.message || e}`, { kind: 'error' }); return; }
      songs = await getSongs(app);
      if (alive) paint();
      app.toast('Removed from your songs (cards you made stay in Review).');
    }
  });
  const offs = [app.on('online', () => alive && paint()), app.on('settings', ({ key } = {}) => { if (key === 'songPlaylists' && alive) paint(); })];
  paint();
  return () => { alive = false; offs.forEach((f) => f()); };
}

// ---------------------------------------------------------------------------------------------------------------
// Playlist import
// ---------------------------------------------------------------------------------------------------------------

async function renderPlaylist(root, app, listId) {
  let alive = true, player = null, pollT = 0, stepT = 0;
  const st = { status: 'loading' /* loading | needtap | ready | error */, ids: [], titles: {}, err: '', added: false, blocked: new Set(), skips: 0 };
  root.innerHTML = String(html`${head('Playlist')}${inputModes('songs')}
    <p><a class="lp-link" href="#/listen/songs">← Songs</a></p>
    <section class="card lsn-player" aria-label="YouTube playlist player">
      <div class="yt-box"><div class="yt-frame" data-yt></div></div>
      <p class="small muted md-src">Playlist · <a href="${playlistUrl(listId)}" target="_blank" rel="noopener">open in YouTube Music ${raw(EXT)}</a></p>
    </section>
    <section class="card md-pl-songs" data-list aria-live="polite"></section>`);
  const $ = (s) => root.querySelector(s);

  function otherWays() {
    return html`<div class="md-pl-other"><p class="small"><b>Other ways to get the songs</b></p>
      <button type="button" class="btn btn-secondary btn-small" data-viakey ${app.settings.apiKey ? '' : raw('disabled')}>Read the list with my Google key</button>
      ${st.keyMsg ? html`<p class="small muted" role="status">${raw(st.keyMsg)}</p>` : ''}
      <details class="md-pl-paste"><summary class="small">Paste song links instead</summary>
        <textarea class="field-input" rows="4" data-pastelinks placeholder="One YouTube or YouTube Music song link per line"></textarea>
        <button type="button" class="btn btn-secondary btn-small" data-usepasted>Use these songs</button></details></div>`;
  }

  /** Start (muted) or cue the playlist at song i — loadPlaylist where the player has it, else cuePlaylist. */
  function loadAt(i) {
    const opts = { listType: 'playlist', list: listId, index: i };
    try { if (typeof player?.loadPlaylist === 'function') { player.loadPlaylist(opts); return; } } catch { /* fall through */ }
    try { player?.cuePlaylist?.(i ? opts : { listType: 'playlist', list: listId }); } catch { /* */ }
  }

  function useList(ids, titles = {}) {
    clearInterval(pollT); clearInterval(stepT);
    st.ids = ids.slice(0, 200); Object.assign(st.titles, titles);
    st.status = 'ready';
    savePlaylist(app, { id: listId, title: listId === SUGGESTED_PLAYLIST.id ? SUGGESTED_PLAYLIST.title : 'Playlist', count: st.ids.length }).catch(() => {});
    paintList(); fillTitles();
  }

  function paintList() {
    const box = $('[data-list]');
    if (!box) return;
    if (st.status === 'loading') { box.innerHTML = String(html`<div class="rd-loading"><span class="lsn-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="small muted">Reading the playlist…</span></div>`); return; }
    if (st.status === 'needtap') {
      box.innerHTML = String(html`<div class="rd-loading"><span class="lsn-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="small">Still reading… ${st.skips ? `Skipped ${st.skips} song${st.skips === 1 ? '' : 's'} that can’t play inside other apps. ` : ''}If the video shows ▶, tap it once.</span></div>
        ${otherWays()}`);
      return;
    }
    if (st.status === 'error') {
      box.innerHTML = String(html`<p class="lsn-err" role="alert">${st.err}</p>
        <p class="small muted">Only public or unlisted playlists can be read by the embedded player (not private ones, “Liked music” or auto-made mixes). Copy the link from YouTube Music: ⋮ → Share → Copy link — it should contain <code>list=PL…</code>.</p>
        <button type="button" class="btn btn-secondary" data-retry>Try again</button>
        ${otherWays()}`);
      return;
    }
    box.innerHTML = String(html`<div class="ls-plan-head"><span class="ls-card-title">${st.ids.length} song${st.ids.length === 1 ? '' : 's'}</span>
        <button type="button" class="btn btn-secondary btn-small" data-addall ${st.added ? raw('disabled') : ''}>${st.added ? 'Added' : 'Add all to my songs'}</button></div>
      <p class="small muted">Tap a song to break it down. Titles come from YouTube; a few may show as “Song N” until you open them.</p>
      <ul class="lsn-list">${st.ids.map((id, i) => html`<li><a class="lsn-item" href="${songHref(id)}" data-open="${id}">
        ${thumbImg(id, 'lsn-item-thumb', 96, 54)}
        <span class="lsn-item-main"><span class="lsn-item-title">${st.titles[id] || `Song ${i + 1}`}</span><span class="small muted">${i + 1} of ${st.ids.length}${st.blocked.has(id) ? ' · plays only on YouTube Music (you can still study it)' : ''}</span></span></a></li>`)}</ul>`);
  }

  async function fillTitles() {
    const queue = st.ids.filter((id) => !st.titles[id]);
    const known = await getSongs(app).catch(() => []);
    for (const r of known) if (r.title && st.ids.includes(r.videoId) && !st.titles[r.videoId]) st.titles[r.videoId] = r.title;
    let k = 0;
    const worker = async () => {
      while (alive && k < queue.length) {
        const id = queue[k++];
        if (st.titles[id]) continue;
        const t = await oembedTitle(id);
        if (t && alive) { st.titles[id] = t; paintList(); }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  function start() {
    st.status = 'loading'; st.err = ''; st.skips = 0; paintList();
    clearInterval(pollT); clearInterval(stepT);
    if (!playlistIdLooksComplete(listId)) {
      st.status = 'error';
      st.err = 'This playlist link looks cut off, so YouTube can’t find the list. Copy the whole link from YouTube Music (⋮ → Share → Copy link) and paste it on the Songs page.';
      paintList(); return;
    }
    try { player?.destroy?.(); } catch { /* */ }
    player = null;
    const box = $('[data-yt]');
    const slot = document.createElement('div');
    box.replaceChildren(slot);
    loadYouTubeAPI().then((YT) => {
      if (!alive) return;
      const origin = /^https?:/.test(location.origin) ? location.origin : undefined;
      player = new YT.Player(slot, {
        host: NOCOOKIE_HOST, width: '100%', height: '100%',
        playerVars: { listType: 'playlist', list: listId, playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0, iv_load_policy: 3, enablejsapi: 1, hl: app.lang(), ...(origin ? { origin } : {}) },
        events: {
          onReady: () => {
            let tries = 0;
            // YouTube often only fills getPlaylist() once playback starts. Muted autoplay is allowed on phones, so start the
            // list muted (it's paused again as soon as the list arrives). A blocked song then fires onError → skip ahead.
            try { player.mute?.(); } catch { /* */ }
            loadAt(0);
            // Some blocked songs never fire onError (the box just says この動画は再生できません): every 6 s with no list
            // and no playback, move on to the next song in the list.
            stepT = setInterval(() => {
              if (!alive || !(st.status === 'loading' || st.status === 'needtap')) { clearInterval(stepT); return; }
              let state = -1; try { state = Number(player.getPlayerState?.()); } catch { /* */ }
              if (state === 1 || state === 3) return; // playing / buffering: the list will come
              if (st.skips >= 8) { clearInterval(stepT); return; }
              st.skips++;
              loadAt(st.skips);
              if (st.status === 'needtap') paintList();
            }, 6000);
            pollT = setInterval(() => {
              if (!alive) { clearInterval(pollT); return; }
              let ids = null;
              try { ids = player.getPlaylist?.(); } catch { ids = null; }
              if (Array.isArray(ids) && ids.length) {
                clearInterval(pollT); clearInterval(stepT); try { player.pauseVideo?.(); player.unMute?.(); } catch { /* */ }
                st.ids = ids.filter((x) => /^[A-Za-z0-9_-]{11}$/.test(x)).slice(0, 200);
                st.status = 'ready';
                try { const d = player.getVideoData?.(); if (d?.video_id && d.title) st.titles[d.video_id] = d.title; } catch { /* */ }
                savePlaylist(app, { id: listId, title: listId === SUGGESTED_PLAYLIST.id ? SUGGESTED_PLAYLIST.title : 'Playlist', count: st.ids.length }).catch(() => {});
                paintList(); fillTitles();
              } else if (++tries === 40) {
                // ~10 s with no list: on phones YouTube usually needs one tap on the video first. Keep checking.
                st.status = 'needtap'; paintList();
              } else if (tries > 480) {
                clearInterval(pollT);
                st.status = 'error'; st.err = 'Couldn’t read the songs in this playlist. Make sure it is Public or Unlisted (YouTube Music: ⋮ → Edit playlist → Privacy).'; paintList();
              }
            }, 250);
          },
          onStateChange: () => { // the learner may play through the list: pick up titles as they go
            if (st.status === 'loading' || st.status === 'needtap') {
              let ids = null; try { ids = player.getPlaylist?.(); } catch { /* */ }
              if (Array.isArray(ids) && ids.length) {
                clearInterval(pollT); clearInterval(stepT); try { player.pauseVideo?.(); player.unMute?.(); } catch { /* */ }
                st.ids = ids.filter((x) => /^[A-Za-z0-9_-]{11}$/.test(x)).slice(0, 200);
                st.status = 'ready';
                savePlaylist(app, { id: listId, title: listId === SUGGESTED_PLAYLIST.id ? SUGGESTED_PLAYLIST.title : 'Playlist', count: st.ids.length }).catch(() => {});
                paintList(); fillTitles();
              }
            }
            try { const d = player.getVideoData?.(); if (d?.video_id && d.title && !st.titles[d.video_id]) { st.titles[d.video_id] = d.title; if (st.status === 'ready') paintList(); } } catch { /* */ }
          },
          onError: (ev) => {
            const c = Number(ev?.data);
            if (!(st.status === 'loading' || st.status === 'needtap')) return;
            if ([101, 150, 153].includes(c)) {
              // One SONG can't be embedded (its label turned embedding off) — common on YouTube Music. The playlist itself is
              // fine: read the list anyway; if it isn't there yet, cue the playlist from the next song and keep polling.
              let ids = null; try { ids = player.getPlaylist?.(); } catch { /* */ }
              let idx = 0; try { idx = Number(player.getPlaylistIndex?.()) || 0; } catch { /* */ }
              let cur = ''; try { cur = player.getVideoData?.()?.video_id || ''; } catch { /* */ }
              if (Array.isArray(ids) && ids.length) {
                if (cur) st.blocked.add(cur); else if (ids[idx]) st.blocked.add(ids[idx]);
                clearInterval(pollT); clearInterval(stepT); try { player.pauseVideo?.(); player.unMute?.(); } catch { /* */ }
                st.ids = ids.filter((x) => /^[A-Za-z0-9_-]{11}$/.test(x)).slice(0, 200);
                st.status = 'ready';
                savePlaylist(app, { id: listId, title: listId === SUGGESTED_PLAYLIST.id ? SUGGESTED_PLAYLIST.title : 'Playlist', count: st.ids.length }).catch(() => {});
                paintList(); fillTitles();
                return;
              }
              if (cur) st.blocked.add(cur);
              if (st.skips < 8) { st.skips++; loadAt(st.skips); if (st.status === 'needtap') paintList(); return; }
              clearInterval(pollT); clearInterval(stepT); st.status = 'error';
              st.err = 'YouTube wouldn’t share this playlist’s songs — the first several songs can’t play inside other apps. Try one of the other ways below.'; paintList();
              return;
            }
            if ([2, 100].includes(c)) { clearInterval(pollT); st.status = 'error'; st.err = 'YouTube couldn’t load this playlist — it may be private, or the link may be incomplete (it should contain list=PL… or list=OLAK…).'; paintList(); }
          },
        },
      });
    }, (e) => { if (!alive) return; st.status = 'error'; st.err = e?.message || 'YouTube’s player couldn’t load. Check your connection.'; paintList(); });
  }

  root.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-retry]')) { start(); return; }
    if (ev.target.closest('[data-viakey]')) {
      const btn = ev.target.closest('[data-viakey]'); btn.disabled = true;
      st.keyMsg = 'Reading…'; paintList();
      try {
        const { ids, titles } = await playlistViaDataApi(listId, app.settings.apiKey);
        if (!alive) return;
        if (!ids.length) { st.keyMsg = 'The list came back empty — is the playlist Public or Unlisted?'; paintList(); return; }
        st.keyMsg = ''; useList(ids, titles);
      } catch (e) {
        if (!alive) return;
        const m = e?.message || '';
        st.keyMsg = m === 'not-enabled'
          ? 'Your key can’t read YouTube yet. One-time fix: open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">YouTube Data API v3</a>, pick the same project as your Gemini key (shown in AI Studio → API keys), press <b>Enable</b>, then try again. It’s free.'
          : m === 'not-found' ? 'YouTube says this playlist doesn’t exist or is private. Check that it’s Unlisted or Public and that the link is complete.'
          : 'Couldn’t read the list that way (' + m.replace(/[<>&]/g, '') + '). Try pasting the song links instead.';
        paintList();
      }
      return;
    }
    if (ev.target.closest('[data-usepasted]')) {
      const ta = root.querySelector('[data-pastelinks]');
      const ids = [];
      for (const line of String(ta?.value || '').split(/[\s,]+/)) {
        const r = parseSongUrl(line) || null;
        const v = r?.videoId;
        if (v && !ids.includes(v)) ids.push(v);
      }
      if (!ids.length) { app.toast('No song links found — paste links like music.youtube.com/watch?v=…'); return; }
      useList(ids);
      return;
    }
    const open = ev.target.closest('[data-open]');
    if (open) { // remember the title we already have
      const id = open.dataset.open;
      upsertSong(app, id, { title: st.titles[id] || '', listId }).catch(() => {});
      return;
    }
    if (ev.target.closest('[data-addall]')) {
      try {
        for (const id of st.ids) await upsertSong(app, id, { title: st.titles[id] || '', listId });
        st.added = true; paintList();
        app.toast(`Added ${st.ids.length} songs to Your songs.`);
      } catch (e) { app.toast(`Couldn’t add them: ${e?.message || e}`, { kind: 'error' }); }
    }
  });
  if (isOffline()) { st.status = 'error'; st.err = 'You’re offline — playlists load from YouTube.'; paintList(); } else start();
  return () => { alive = false; clearInterval(pollT); clearInterval(stepT); try { player?.destroy?.(); } catch { /* */ } };
}

// ---------------------------------------------------------------------------------------------------------------
// Song page
// ---------------------------------------------------------------------------------------------------------------

async function renderSong(root, app, videoId) {
  let alive = true, abort = null, gameT = 0, game = null;
  let rec = await upsertSong(app, videoId, { openedAt: Date.now() }).catch(() => ({ videoId, title: '', addedAt: Date.now() }));
  if (!alive) return undefined;
  const st = {
    busy: false, err: '', ytErr: '', blocked: false, duration: 0,
    added: new Set(rec.addedWords || []),
    open: new Set(), // expanded word rows
    g: null /* { phase:'ready'|'playing'|'done', fb:{kind,text,t?}, summary } */,
  };
  const A = () => rec.analysis || null;
  const title = () => A()?.titleJa || rec.title || 'YouTube song';

  root.innerHTML = String(html`<p class="md-back"><a class="lp-link" href="#/listen/songs">← Songs</a></p>
    <section class="card lsn-player" aria-label="YouTube video">
      <div class="yt-box"><div class="yt-frame" data-yt></div></div>
      <p class="small lsn-blocked" data-blocked hidden>If nothing plays, tap the video once — your phone needs one tap on the player first.</p>
      <div class="md-song-head" data-songhead></div>
    </section>
    <div data-body></div>`);
  const $ = (s) => root.querySelector(s);

  const player = createPlayer($('[data-yt]'), {
    videoId, start: 0,
    onError: (code, msg) => { st.ytErr = msg + (isNotEmbeddable(code) ? ' You can still listen on YouTube Music.' : ''); paintHead(); },
    onBlocked: () => { const b = $('[data-blocked]'); if (b) b.hidden = false; },
    onState: (s) => {
      if (s === 1) { const b = $('[data-blocked]'); if (b) b.hidden = true; }
      if (s === 0 && (st.g?.phase === 'playing' || st.g?.phase === 'untimed')) endGame();
    },
  });
  player.ready.then(() => {
    if (!alive) return;
    let d = null;
    try { d = player.player?.getVideoData?.(); } catch { /* */ }
    try { st.duration = Number(player.player?.getDuration?.()) || 0; } catch { /* */ }
    if (d?.title && !rec.title) {
      upsertSong(app, videoId, { title: String(d.title).slice(0, 160) }).then((r) => { rec = r; if (alive) { paintHead(); } }).catch(() => {});
    } else if (!rec.title) {
      oembedTitle(videoId).then((t) => { if (t && alive) upsertSong(app, videoId, { title: t }).then((r) => { rec = r; if (alive) paintHead(); }).catch(() => {}); });
    }
    if (st.duration) paintBody();
  }).catch(() => {});

  function paintHead() {
    const h = $('[data-songhead]');
    if (!h) return;
    const a = A();
    h.innerHTML = String(html`<p class="eyebrow">歌 · Song</p>
      <h1 class="md-title" lang="ja">${title()}</h1>
      ${a?.artist ? html`<p class="small muted" lang="ja">${a.artist}</p>` : ''}
      ${st.ytErr ? html`<p class="small lsn-err" role="alert">${st.ytErr}</p>` : ''}
      <p class="md-lyrics small"><a href="${lyricsUrl(videoId)}" target="_blank" rel="noopener" data-lyrics>Lyrics: open in YouTube Music ${raw(EXT)}</a>
        <span class="muted">— its Lyrics tab has the licensed lyrics. This app never shows them.</span></p>`);
  }

  const hearBtn = (text, label) => (isTTSAvailable() ? html`<button type="button" class="icon-btn md-hear" data-say="${text}" aria-label="${label}">${raw(SPEAKER)}</button>` : '');

  function wordRow(w, i) {
    const isAdded = st.added.has(w.word);
    return html`<li class="md-word" data-wi="${i}">
      <div class="md-word-top">
        <span class="md-word-main"><b lang="ja" class="md-w">${w.word}</b>${w.reading && w.reading !== w.word ? html` <span class="md-r" lang="ja">${w.reading}</span>` : ''}
          <span class="md-m">${w.meaning}</span>${w.register === 'song' ? html` <span class="md-tag md-tag-song">song word</span>` : w.register === 'written' ? html` <span class="md-tag">written</span>` : ''}</span>
        ${hearBtn(w.word, `Hear ${w.word}`)}
        ${Number.isFinite(w.t) ? html`<button type="button" class="md-time" data-seek="${w.t}" aria-label="Play the song from about ${fmtSec(w.t)}">≈${fmtSec(w.t)}</button>` : ''}
      </div>
      ${w.songNote ? html`<p class="md-note small">${w.songNote}</p>` : ''}
      ${w.example ? html`<p class="md-ex"><span lang="ja">${w.example}</span> ${hearBtn(w.example, 'Hear the example')}<br><span class="small muted">${w.exampleEn}</span>
        <span class="md-ex-label small muted">${w.register === 'written' ? '(our example · written / formal — not for chat)' : '(our example · casual, friends)'}</span></p>` : ''}
      <button type="button" class="btn btn-ghost btn-small md-card" data-card="${i}" ${isAdded ? raw('disabled') : ''}>${isAdded ? '✓ In Review' : '+ Card'}</button>
    </li>`;
  }

  function gameCard() {
    const a = A();
    const timed = (a?.words || []).filter((w) => Number.isFinite(w.t));
    if (timed.length < 3) return html`<section class="card md-game"><span class="ls-card-title">Catch the word</span><p class="small muted">Gemini couldn’t place enough words in time for this song, so the game is off. The word list above still works.</p></section>`;
    const g = st.g;
    if (!g || g.phase === 'ready') {
      return html`<section class="card md-game" data-gamecard aria-labelledby="md-game-h">
        <span id="md-game-h" class="ls-card-title">Catch the word</span>
        <p class="small muted">The song plays from the start. One word at a time appears — tap <b>Heard it!</b> (or press Space) the moment you hear it sung. Timings are Gemini’s estimates, so this is practice, not a test.</p>
        ${rec.catchBest ? html`<p class="small">Your best: <b>${rec.catchBest.pct}%</b></p>` : ''}
        <button type="button" class="btn btn-primary btn-wide" data-gamestart>${raw(PLAY)} Start (${timed.length} words)</button>
        <button type="button" class="btn btn-secondary btn-wide" data-gamestart-untimed>Untimed — the song pauses, you pick the word</button>
        <p class="small muted">Untimed: no rush and no tapping to the beat — at each word the song stops and you choose what you heard from 3 words.</p></section>`;
    }
    if (g.phase === 'done') {
      const s = g.summary;
      return html`<section class="card md-game" data-gamecard>
        <span class="ls-card-title">Catch the word · done</span>
        <p class="md-game-score"><b>${s.caught}</b> of ${s.total} caught${s.close ? html` <span class="small muted">(${s.close} close)</span>` : ''}</p>
        <ul class="md-game-res">${game.words.map((w, i) => html`<li class="md-res-${game.results[i] || 'missed'}"><span lang="ja">${w.word}</span>
          <span class="small muted">${{ hit: '✓', close: '≈ close', missed: '✗' }[game.results[i] || 'missed']}</span>
          <button type="button" class="md-time" data-seek="${w.t}" aria-label="Replay around ${fmtSec(w.t)}">≈${fmtSec(w.t)}</button></li>`)}</ul>
        <p class="small muted">Missed ones: tap the time to hear that part again. Timings are approximate — a “miss” can just mean Gemini’s estimate was off.</p>
        <button type="button" class="btn btn-secondary btn-wide" data-gamestart>Play again</button></section>`;
    }
    if (g.phase === 'untimed') {
      const uw = game.words[g.i];
      const n = Math.min(g.i + 1, game.words.length);
      return html`<section class="card md-game md-game-on md-untimed" data-gamecard aria-labelledby="md-game-h">
        <div class="ls-plan-head"><span id="md-game-h" class="ls-card-title">Catch the word · untimed</span><span class="small muted">${n} / ${game.words.length}</span></div>
        ${g.asking ? html`<p class="md-ask"><b>Which word did you just hear?</b></p>
            <div class="md-choices" role="group" aria-label="Choose the word you heard">${g.choices.map((c, k) => html`<button type="button" class="btn btn-ghost md-choice" data-pick="${k}" lang="ja">${c}</button>`)}</div>
            <button type="button" class="btn btn-ghost btn-small" data-hearagain>⟲ Hear that part again</button>`
          : g.answered ? html`<p class="md-fb small md-fb-${g.fb?.kind || 'hit'}">${g.fb?.text || ''}</p>
            <div class="md-game-row"><button type="button" class="btn btn-primary" data-untimednext>${g.i + 1 >= game.words.length ? 'Finish' : 'Continue the song ▶'}</button>
              <button type="button" class="btn btn-ghost btn-small" data-hearagain>⟲ Hear it again</button></div>`
          : html`<p class="small muted">${uw ? 'Listening… the song will pause at the next word.' : 'That’s all the words.'}</p>`}
        <div class="md-game-row"><button type="button" class="btn btn-ghost btn-small" data-gamestop>Stop</button></div></section>`;
    }
    const w = game.current();
    const fb = g.fb;
    return html`<section class="card md-game md-game-on" data-gamecard>
      <div class="ls-plan-head"><span class="ls-card-title">Catch the word</span><span class="small muted">${game.index() + 1 > game.words.length ? game.words.length : game.index() + 1} / ${game.words.length}</span></div>
      <div class="md-target">${w ? html`<span class="small muted">Listen for</span><b lang="ja">${w.word}</b>${w.reading && w.reading !== w.word ? html`<span lang="ja" class="md-r">${w.reading}</span>` : ''}<span class="small muted">${w.meaning}</span>` : html`<span class="small muted">That’s all the words — let the song finish or stop.</span>`}</div>
      <button type="button" class="btn btn-primary md-tap" data-tap ${w ? '' : raw('disabled')}>Heard it!</button>
      <p class="md-fb small ${fb ? `md-fb-${fb.kind}` : ''}">${fb ? fb.text : ''}${fb?.t != null ? html` <button type="button" class="md-time" data-seek="${fb.t}">⟲ replay ≈${fmtSec(fb.t)}</button>` : ''}</p>
      <div class="md-game-row"><button type="button" class="btn btn-ghost btn-small" data-gameskip ${w ? '' : raw('disabled')}>Skip word</button>
        <button type="button" class="btn btn-ghost btn-small" data-gamestop>Stop</button></div></section>`;
  }

  function paintGame() {
    const el = $('[data-gamecard]');
    // v8: keep keyboard / screen-reader focus on the game's main control across repaints
    const restore = captureFocus(el || root, '[data-gamecard] [data-tap]:not([disabled]), [data-gamecard] [data-untimednext], [data-gamecard] [data-pick], [data-gamecard] [data-gamestart], [data-gamecard] [data-gamestop]');
    if (el) el.outerHTML = String(gameCard()); else paintBody();
    restore();
  }

  function paintBody() {
    const body = $('[data-body]');
    if (!body) return;
    const a = A();
    const noKey = !app.settings.apiKey;
    const offline = isOffline();
    const long = st.duration > 15 * 60;
    let main;
    if (!a) {
      main = html`<section class="card md-breakdown" aria-labelledby="md-bd-h">
        <span id="md-bd-h" class="ls-card-title">Song breakdown</span>
        ${offline ? html`<p class="small" data-offline><b>You’re offline.</b> A breakdown needs internet.</p>`
          : noKey ? html`<p class="small" data-nokey><b>Breakdowns need a free Gemini key.</b> Gemini listens to the song once and picks the key words — you can still play the song now.</p><a class="btn btn-secondary" href="#/settings">Add your key in Settings</a>` : ''}
        ${long ? html`<p class="small lsn-err">This video is about ${Math.round(st.duration / 60)} minutes long. Breakdowns work best on a single song — Gemini only reads the first 8 minutes.</p>` : ''}
        ${st.busy ? html`<div class="rd-loading" aria-live="polite"><span class="lsn-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="small muted">Gemini is listening to the song… (about 30–90 s)</span>
            <button type="button" class="btn btn-ghost btn-small" data-cancel>Cancel</button></div>`
          : html`<p class="small muted">One Gemini call: the theme in a few sentences, 8–15 key words (with readings, rough times, and everyday example sentences we write — never lyrics), and 2–4 grammar or style notes.</p>
            <button type="button" class="btn btn-primary btn-wide" data-analyze ${noKey || offline ? raw('aria-disabled="true"') : ''}>Break down this song</button>`}
        ${st.err ? html`<p class="small lsn-err" role="alert">${st.err}</p>` : ''}
      </section>`;
    } else {
      const addable = a.words.filter((w) => !st.added.has(w.word)).length;
      main = html`
        ${a.theme ? html`<section class="card md-theme"><span class="ls-card-title">What it’s about</span><p>${a.theme}</p></section>` : ''}
        <section class="card md-words" aria-labelledby="md-w-h">
          <div class="ls-plan-head"><span id="md-w-h" class="ls-card-title">Key words · ${a.words.length}</span>
            <button type="button" class="btn btn-secondary btn-small" data-cardall ${addable ? '' : raw('disabled')}>${addable ? `Add all ${addable} to Review` : 'All in Review'}</button></div>
          <p class="small muted">Tap ≈time to hear that part of the song. Example sentences are ours, written for everyday speech.</p>
          <ul class="md-word-list">${a.words.map(wordRow)}</ul>
        </section>
        ${a.notes.length ? html`<section class="card md-notes"><span class="ls-card-title">Grammar &amp; style</span>
          ${a.notes.map((n) => html`<div class="md-gnote"><p class="md-gnote-t" lang="ja"><b>${n.title}</b></p><p class="small">${n.explain}</p>
            ${n.example ? html`<p class="md-ex"><span lang="ja">${n.example}</span> ${hearBtn(n.example, 'Hear the example')}<br><span class="small muted">${n.exampleEn}</span></p>` : ''}</div>`)}</section>` : ''}
        ${gameCard()}
        <p class="small muted md-redo">Breakdown by Gemini — words and times can be off. <button type="button" class="lp-link" data-redo ${noKey || offline || st.busy ? raw('disabled') : ''}>${st.busy ? 'Redoing…' : 'Redo breakdown'}</button></p>
        ${st.err ? html`<p class="small lsn-err" role="alert">${st.err}</p>` : ''}`;
    }
    body.innerHTML = String(main);
  }

  async function analyze() {
    if (st.busy) return;
    if (!app.settings.apiKey) { app.toast('Add your Gemini key in Settings first.'); return; }
    if (isOffline()) { app.toast('You’re offline — a breakdown needs internet.'); return; }
    st.busy = true; st.err = ''; paintBody();
    const ac = new AbortController(); abort = ac;
    try {
      const analysis = await analyzeSong({ apiKey: app.settings.apiKey, model: app.settings.model, videoId, title: rec.title, durationSec: st.duration, level: app.settings.level || 'N3', signal: ac.signal });
      if (abort !== ac) return;
      rec = await upsertSong(app, videoId, { analysis, analyzedAt: Date.now() });
      sfx('complete', app);
    } catch (e) {
      if (abort !== ac) return;
      st.err = e?.code === 'aborted' ? '' : songErrorMessage(e);
      if (e?.code !== 'aborted') console.warn('song breakdown failed', e?.code || e);
    } finally {
      if (abort === ac) { abort = null; st.busy = false; }
    }
    if (alive) { paintHead(); paintBody(); }
  }

  async function addCards(words) {
    const specs = words.map((w) => songCardSpec(w, { titleJa: A()?.titleJa, title: rec.title })).filter(Boolean);
    if (!specs.length) return;
    try {
      const made = await app.addLessonCards(specs, `song:${videoId}`);
      for (const w of words) st.added.add(w.word);
      rec = await upsertSong(app, videoId, { addedWords: [...st.added], cards: (rec.cards || 0) + made.length });
      app.toast(made.length ? `Added ${made.length} card${made.length === 1 ? '' : 's'} to Review.` : 'Already in Review.');
      if (made.length) sfx('correct', app);
    } catch (e) { app.toast(`Couldn’t add the card: ${e?.message || e}`, { kind: 'error' }); }
    if (alive) paintBody();
  }

  // ---------- Catch the word ----------
  function startGame() {
    const a = A();
    game = createCatchGame(a?.words || []);
    st.g = { phase: 'playing', fb: null };
    try { unlockTTS(); } catch { /* */ }
    stopSpeaking();
    player.seek(0); player.play();
    clearInterval(gameT);
    gameT = setInterval(() => {
      if (!alive || st.g?.phase !== 'playing') { clearInterval(gameT); return; }
      const r = game.tick(player.currentTime());
      if (r?.missed) { st.g.fb = { kind: 'miss', text: `Missed 「${r.missed.word}」 — it was around ${fmtSec(r.missed.t)}.`, t: Math.max(0, r.missed.t - 4) }; paintGame(); announceGame(); }
      if (game.done() && player.currentTime() > (game.words[game.words.length - 1]?.t || 0) + CATCH.missAfter + 2) endGame();
    }, 250);
    paintGame();
    const first = game.current();
    if (first) announce(`Listen for ${first.word}, ${first.meaning || ''}. Press Heard it when you hear it.`);
    $('[data-tap]')?.focus();
  }
  function tap() {
    if (st.g?.phase !== 'playing' || !game) return;
    const r = game.tap(player.currentTime());
    if (!r) return;
    const w = r.word;
    if (r.result === 'hit') { st.g.fb = { kind: 'hit', text: `✓ Caught 「${w.word}」!` }; sfx('correct', app); }
    else if (r.result === 'close') { st.g.fb = { kind: 'close', text: `≈ Close — 「${w.word}」 (${Math.abs(r.off).toFixed(0)} s ${r.off < 0 ? 'early' : 'late'}). Counted!` }; sfx('close', app); }
    else if (r.result === 'early') st.g.fb = { kind: 'early', text: 'Not yet — keep listening.' };
    else st.g.fb = { kind: 'early', text: 'Hmm, that’s later than expected — it may come again. Keep listening.' };
    paintGame();
    if (r.result === 'hit' || r.result === 'close') announceGame();
    $('[data-tap]')?.focus();
  }
  /** v8: hit/miss feedback (+ the next word) spoken once through the polite region — never a live region over the song. */
  function announceGame() {
    const fb = st.g?.fb;
    const next = st.g?.phase === 'playing' ? game?.current() : null;
    if (fb) announce(`${fb.text}${next ? ` Next: listen for ${next.word}, ${next.meaning || ''}.` : ''}`);
  }
  // ---------- v8: untimed Catch the word — the song pauses at each word; pick it from 3 ----------
  const UNTIMED_LAG = 1.5; // s after the word's estimated time, so it has been sung
  function startUntimed() {
    const words = (A()?.words || []).filter((w) => w && w.t != null && w.t !== '' && Number.isFinite(Number(w.t)))
      .map((w) => ({ ...w, t: Number(w.t) })).sort((a, b) => a.t - b.t);
    const results = new Array(words.length).fill(null);
    game = {
      words, results, untimed: true,
      summary() { const caught = results.filter((r) => r === 'hit').length; return { caught, close: 0, total: words.length, pct: words.length ? Math.round((caught / words.length) * 100) : 0 }; },
    };
    st.g = { phase: 'untimed', i: 0, asking: false, answered: false, choices: [], fb: null, pauseAt: null };
    try { unlockTTS(); } catch { /* */ }
    stopSpeaking();
    player.seek(0); player.play();
    clearInterval(gameT);
    gameT = setInterval(untimedTick, 200);
    paintGame();
    announce(`Untimed game: ${words.length} words. The song pauses at each word and you choose what you heard.`);
    $('[data-gamestop]')?.focus();
  }
  function untimedTick() {
    const g = st.g;
    if (!alive || g?.phase !== 'untimed') { clearInterval(gameT); return; }
    if (g.asking || g.answered) {
      if (g.pauseAt != null && player.currentTime() >= g.pauseAt) { player.pause(); g.pauseAt = null; } // "hear again" stops at the word
      return;
    }
    const w = game.words[g.i];
    if (!w) { endGame(); return; }
    if (player.currentTime() >= w.t + UNTIMED_LAG) {
      player.pause();
      g.asking = true;
      g.choices = untimedChoices(game.words, g.i);
      paintGame();
      announce(`Paused. Which word did you just hear? ${g.choices.join(', ')}.`);
      $('[data-pick]')?.focus();
    }
  }
  function pickUntimed(k) {
    const g = st.g;
    if (g?.phase !== 'untimed' || !g.asking) return;
    const w = game.words[g.i];
    const choice = g.choices[k];
    const right = choice === w.word;
    game.results[g.i] = right ? 'hit' : 'missed';
    g.fb = right ? { kind: 'hit', text: `✓ Right — 「${w.word}」 (${w.meaning}).` }
      : { kind: 'miss', text: `✗ It was 「${w.word}」${w.reading && w.reading !== w.word ? ` (${w.reading})` : ''} — ${w.meaning}. You picked 「${choice}」.` };
    sfx(right ? 'correct' : 'wrong', app);
    g.asking = false; g.answered = true; g.pauseAt = null;
    paintGame();
    announce(g.fb.text);
    $('[data-untimednext]')?.focus();
  }
  function nextUntimed() {
    const g = st.g;
    if (g?.phase !== 'untimed') return;
    g.i++; g.answered = false; g.fb = null; g.pauseAt = null;
    if (g.i >= game.words.length) { endGame(); return; }
    player.play();
    paintGame();
    $('[data-gamestop]')?.focus();
  }
  function hearAgain() {
    const g = st.g;
    const w = game?.words[g?.i];
    if (!w) return;
    g.pauseAt = w.t + UNTIMED_LAG;
    stopSpeaking();
    player.seek(Math.max(0, w.t - 4)); player.play();
  }
  async function endGame() {
    if (!game) return;
    clearInterval(gameT);
    const summary = game.summary();
    st.g = { phase: 'done', summary };
    player.pause();
    if (!rec.catchBest || summary.pct > rec.catchBest.pct) {
      try { rec = await upsertSong(app, videoId, { catchBest: { pct: summary.pct, at: Date.now() } }); } catch { /* */ }
    }
    sfx('complete', app);
    if (alive) paintGame();
    announce(`Catch the word done: ${summary.caught} of ${summary.total} caught.`);
  }
  function stopGame() {
    clearInterval(gameT);
    player.pause();
    if (game && game.results.some(Boolean)) { endGame(); return; }
    st.g = null; game = null; paintGame();
  }

  root.addEventListener('click', (ev) => {
    const t = ev.target;
    const say = t.closest('[data-say]');
    if (say) { try { unlockTTS(); } catch { /* */ } player.pause(); speak(say.dataset.say, { rate: Number(app.settings?.ttsRate) || 0.95 }); return; }
    const seek = t.closest('[data-seek]');
    if (seek) { const s = Math.max(0, Number(seek.dataset.seek) - 2); stopSpeaking(); player.seek(s); player.play(); return; }
    const card = t.closest('[data-card]');
    if (card) { const w = A()?.words?.[Number(card.dataset.card)]; if (w) addCards([w]); return; }
    if (t.closest('[data-cardall]')) { addCards((A()?.words || []).filter((w) => !st.added.has(w.word))); return; }
    if (t.closest('[data-analyze]')) { if (t.closest('[aria-disabled="true"]')) { app.toast(app.settings.apiKey ? 'You’re offline — a breakdown needs internet.' : 'Add your Gemini key in Settings first.'); return; } analyze(); return; }
    if (t.closest('[data-redo]')) {
      if (!confirm('Redo the breakdown? This uses one more Gemini request. Your cards stay.')) return;
      const keep = rec.analysis;
      rec = { ...rec, analysis: null };
      paintBody();
      analyze().then(() => { if (!rec.analysis && keep) { rec = { ...rec, analysis: keep }; if (alive) paintBody(); } });
      return;
    }
    if (t.closest('[data-cancel]')) { abort?.abort(); abort = null; st.busy = false; paintBody(); return; }
    if (t.closest('[data-gamestart]')) { startGame(); return; }
    if (t.closest('[data-gamestart-untimed]')) { startUntimed(); return; }
    const pick = t.closest('[data-pick]');
    if (pick) { pickUntimed(Number(pick.dataset.pick)); return; }
    if (t.closest('[data-untimednext]')) { nextUntimed(); return; }
    if (t.closest('[data-hearagain]')) { hearAgain(); return; }
    if (t.closest('[data-tap]')) { tap(); return; }
    if (t.closest('[data-gameskip]')) { const w = game?.skip(); if (w) { st.g.fb = { kind: 'miss', text: `Skipped 「${w.word}」.`, t: Math.max(0, w.t - 4) }; paintGame(); announceGame(); } return; }
    if (t.closest('[data-gamestop]')) { stopGame(); }
  });
  const onKey = (ev) => {
    if (st.g?.phase !== 'playing' || ev.repeat) return;
    if (ev.target.closest?.('input, textarea, select')) return;
    if (ev.code === 'Space' || ev.key === ' ') { ev.preventDefault(); tap(); }
  };
  document.addEventListener('keydown', onKey);
  const offs = [app.on('online', () => alive && paintBody()), app.on('settings', ({ key } = {}) => { if (key === 'apiKey' && alive) paintBody(); })];
  paintHead(); paintBody();
  return () => {
    alive = false; abort?.abort(); clearInterval(gameT);
    document.removeEventListener('keydown', onKey);
    offs.forEach((f) => f());
    stopSpeaking();
    player.destroy();
  };
}

