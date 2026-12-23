// listen.js — 聴解 Listen (Learn hub): native Japanese YouTube clips.
//   #/listen                      → home: today's clip, paste a link, library by kind/channel, history (this file)
//   #/listen/v/<videoId>/<start>  → clip player (5 steps)                   js/views/listen-player.js
//   #/listen/history              → full history
// Needs a Gemini key (Gemini writes the transcript + questions) and internet (YouTube). Library: js/content/ja-listening.js.
import { html, raw, formatDateShort } from '../util.js';
import { parseYouTubeUrl } from '../yt.js';
import * as L from './listen-core.js';
import { renderClip, loadLibrary } from './listen-player.js';

const thumb = (id) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
/** YouTube thumbnail (skipped offline, where it could only fail). */
const thumbImg = (id, cls, w, h) => (isOffline() ? html`<span class="${cls} lsn-thumb-off" aria-hidden="true"></span>`
  : html`<img class="${cls}" src="${thumb(id)}" alt="" loading="lazy" width="${w}" height="${h}">`);
const clipHref = (id, start) => `#/listen/v/${encodeURIComponent(id)}/${Math.max(0, Math.floor(Number(start) || 0))}`;
const PLAY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"></path></svg>';

function head(sub = '') {
  return html`<header class="page-head"><div><p class="eyebrow">聴解 · Listen${sub ? ` · ${sub}` : ''}</p><h1 lang="ja">聴解</h1></div></header>`;
}
function historyItem(r) {
  const s = Number(r.dictationScore);
  return html`<li><a class="lsn-hist" href="${clipHref(r.videoId, r.windowStart)}">
    ${thumbImg(r.videoId, 'lsn-hist-thumb', 64, 36)}
    <span class="lsn-hist-main"><span class="lsn-hist-title">${r.title || 'YouTube clip'}</span>
      <span class="small muted">${formatDateShort(r.date)}${L.KIND_INFO[r.kind] ? ` · ${L.KIND_INFO[r.kind].en}` : ''}${(r.missedKinds || []).length ? ` · missed ${r.missedKinds.map((k) => L.MISSED_LABEL[k]?.toLowerCase()).filter(Boolean).join(', ')}` : ''}</span></span>
    ${Number.isFinite(s) ? html`<span class="lsn-score sm ${s >= 85 ? 'good' : s >= 60 ? 'mid' : 'low'}" aria-label="Dictation ${s}">${s}</span>` : ''}</a></li>`;
}

export async function render(root, app, param) {
  const p = String(param || '');
  const m = p.match(/^v\/([A-Za-z0-9_-]{11})(?:\/(\d+))?$/);
  if (m) return renderClip(root, app, m[1], Number(m[2]) || 0);
  if (p === 'history') return renderHistory(root, app);

  let alive = true;
  const offs = [];
  const ui = { kind: 'all', channel: '', pasteError: '' };
  root.innerHTML = String(html`${head()}<p class="muted small">Loading…</p>`);
  const lib = await loadLibrary();
  if (!alive) return undefined;

  function paint() {
    const log = app.langListenLog().slice().sort((a, b) => b.at - a.at);
    const noKey = !app.settings.apiKey;
    const offline = isOffline();
    const pick = L.suggestClip({ videos: lib.videos, channels: lib.channels, log, level: app.settings.level || 'N3',
      goals: Array.isArray(app.settings.lessonGoals) ? app.settings.lessonGoals : [], skip: app.settings.listenSkip || [] });
    const stats = L.listenStats(log);
    const chById = new Map(lib.channels.map((c) => [c.id, c]));
    const done = new Set(log.map((r) => r.videoId));
    const skip = new Set(app.settings.listenSkip || []);
    const kindOf = (v) => v.kind || chById.get(v.channel)?.kind || 'everyday';
    const kinds = L.KINDS.filter((k) => lib.videos.some((v) => kindOf(v) === k));
    const shown = lib.videos.filter((v) => !skip.has(v.id) && (ui.kind === 'all' || kindOf(v) === ui.kind) && (!ui.channel || v.channel === ui.channel));
    const channelsHere = lib.channels.filter((c) => lib.videos.some((v) => v.channel === c.id && (ui.kind === 'all' || kindOf(v) === ui.kind)));

    root.innerHTML = String(html`${head()}
      ${offline ? html`<section class="card nudge lsn-empty" data-offline><p><b>You’re offline.</b> Listening plays YouTube videos, so it needs internet. Your history is below.</p></section>`
        : noKey ? html`<section class="card nudge lsn-empty" data-nokey><p><b>Listening needs a free Gemini key.</b> Gemini watches each clip once and writes the transcript, questions and dictation line — the audio is always a real native speaker.</p>
          <a class="btn btn-secondary" href="#/settings">Add your key in Settings</a></section>` : ''}
      ${pick ? html`<section class="card lsn-today" aria-labelledby="lsn-today-h">
          <span id="lsn-today-h" class="ls-card-title">Today’s clip</span>
          <a class="lsn-feature" href="${clipHref(pick.video.id, pick.video.start)}" data-today>
            ${thumbImg(pick.video.id, 'lsn-feature-thumb', 320, 180)}
            <span class="lsn-feature-main"><span class="lsn-feature-title">${pick.video.title || 'YouTube video'}</span>
              <span class="small muted">${pick.channel?.name || ''}</span>
              <span class="ls-why">${pick.reason}</span></span></a>
          <p class="small muted">About 3–5 minutes: gist → details → dictation → transcript → shadowing. Native audio, no subtitles until step 4.</p>
          <a class="btn btn-primary btn-wide" href="${clipHref(pick.video.id, pick.video.start)}" data-starttoday ${noKey || offline ? raw('aria-disabled="true"') : ''}>${raw(PLAY)} Start</a>
        </section>`
        : lib.videos.length ? html`<section class="card"><p class="ls-card-title">You’ve listened to every clip in the library.</p><p class="small muted">Paste any Japanese YouTube link below — or open a past clip and tap “Next clip from this video”.</p></section>` : ''}
      <section class="card lsn-paste" aria-labelledby="lsn-paste-h">
        <label id="lsn-paste-h" class="ls-card-title" for="lsn-url">Paste a YouTube link</label>
        <p class="small muted">Any public Japanese video. Add <code>&amp;t=90</code> (or share “at current time”) to start from a moment.</p>
        <form class="lsn-paste-row" data-paste>
          <input id="lsn-url" class="input" type="text" inputmode="url" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://youtu.be/…" data-url>
          <button type="submit" class="btn btn-primary">Open</button></form>
        ${ui.pasteError ? html`<p class="small lsn-err" role="alert">${ui.pasteError}</p>` : ''}
      </section>
      ${lib.videos.length ? html`<section class="card lsn-lib" aria-labelledby="lsn-lib-h">
        <span id="lsn-lib-h" class="ls-card-title">Library</span>
        <div class="lsn-kinds" role="group" aria-label="Kind">
          <button type="button" class="lsn-kind-btn" data-kind="all" aria-pressed="${ui.kind === 'all'}">All</button>
          ${kinds.map((k) => html`<button type="button" class="lsn-kind-btn" data-kind="${k}" aria-pressed="${ui.kind === k}"><span lang="ja">${L.KIND_INFO[k].ja}</span> ${L.KIND_INFO[k].en}</button>`)}
        </div>
        ${channelsHere.length > 1 ? html`<label class="field"><span>Channel</span><select class="input" data-channel>
          <option value="">All channels</option>${channelsHere.map((c) => html`<option value="${c.id}" ${ui.channel === c.id ? 'selected' : ''}>${c.name}${c.level ? ` · ${c.level}` : ''}</option>`)}</select></label>` : ''}
        ${ui.channel && chById.get(ui.channel)?.note ? html`<p class="small muted">${chById.get(ui.channel).note}</p>` : ''}
        <ul class="lsn-list">${shown.slice(0, 40).map((v) => html`<li><a class="lsn-item${done.has(v.id) ? ' done' : ''}" href="${clipHref(v.id, v.start)}">
            ${thumbImg(v.id, 'lsn-item-thumb', 96, 54)}
            <span class="lsn-item-main"><span class="lsn-item-title">${v.title || 'YouTube video'}</span>
              <span class="small muted">${chById.get(v.channel)?.name || ''}${v.level ? ` · ${v.level}` : ''}${done.has(v.id) ? ' · done' : ''}</span></span></a></li>`)}</ul>
        ${!shown.length ? html`<p class="small muted">Nothing here yet.</p>` : ''}
      </section>` : ''}
      <section class="card lsn-history" aria-labelledby="lsn-hist-h">
        <div class="ls-plan-head"><span id="lsn-hist-h" class="ls-card-title">History</span>
          ${stats.total ? html`<span class="small muted">${stats.total} clip${stats.total === 1 ? '' : 's'}${stats.avgDictation != null ? ` · dictation avg ${stats.avgDictation}` : ''}</span>` : ''}</div>
        ${log.length ? html`<ul class="lsn-hist-list">${log.slice(0, 5).map(historyItem)}</ul>
          ${log.length > 5 ? html`<a class="lp-link" href="#/listen/history">All ${log.length} clips</a>` : ''}
          ${stats.missed.length ? html`<p class="small muted">You miss <b>${stats.missed[0].label.toLowerCase()}</b> most — ${L.MISSED_TIP[stats.missed[0].kind]} <a href="#/trends">Trends</a></p>` : ''}`
          : html`<p class="small muted">Finished clips show up here (and count toward your streak).</p>`}
      </section>`);
  }

  root.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-paste]')) return;
    ev.preventDefault();
    const v = root.querySelector('[data-url]')?.value || '';
    const parsed = parseYouTubeUrl(v);
    if (!parsed) { ui.pasteError = 'That doesn’t look like a YouTube link. Try one like https://youtu.be/… or https://www.youtube.com/watch?v=…'; paint(); return; }
    ui.pasteError = '';
    app.navigate(clipHref(parsed.videoId, parsed.start));
  });
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-kind]');
    if (b && root.contains(b)) { ui.kind = b.dataset.kind; ui.channel = ''; paint(); return; }
    const a = ev.target.closest('[data-starttoday][aria-disabled="true"]');
    if (a) { ev.preventDefault(); app.toast(app.settings.apiKey ? 'You’re offline — listening needs internet.' : 'Add your Gemini key in Settings first.'); }
  });
  root.addEventListener('change', (ev) => { if (ev.target.matches('[data-channel]')) { ui.channel = ev.target.value; paint(); } });
  const repaint = () => { if (alive) paint(); };
  offs.push(app.on('listen', repaint), app.on('online', repaint), app.on('settings', ({ key } = {}) => { if (['apiKey', 'level', 'lessonGoals', 'listenSkip'].includes(key)) repaint(); }));
  paint();
  return () => { alive = false; offs.forEach((f) => f()); };
}

function renderHistory(root, app) {
  const paint = () => {
    const log = app.langListenLog().slice().sort((a, b) => b.at - a.at);
    root.innerHTML = String(html`${head('History')}<p><a class="lp-link" href="#/listen">← Back to Listen</a></p>
      <section class="card">${log.length ? html`<ul class="lsn-hist-list">${log.map(historyItem)}</ul>` : html`<p class="muted">No clips yet.</p>`}</section>`);
  };
  paint();
  const off = app.on('listen', paint);
  return () => off();
}
