// listen-player.js — the 聴解 clip player: #/listen/v/<videoId>/<windowStart>
//   1 gist (no text, 1 MCQ) · 2 detail (replay allowed, 1–2 MCQ) · 3 dictation (one loopable line; Gemini grades and labels
//   what was missed) · 4 reveal (timed transcript, tap a line to replay, misses highlighted, readings on demand, English
//   on tap, words → cards) · 5 shadow (repeat.js; typed fallback) · finish → listenLog (+ streak), "Next clip from this video".
// The official YouTube player stays visible the whole time (never hidden or covered). Gemini (js/listening-ai.js, dynamic
// import) analyses each clip once; the result is cached in IndexedDB `clips` under `${videoId}:${windowStart}`.
// All model and user text goes through html`` (escaped).
import { html, raw, localDateStr } from '../util.js';
import { createPlayer, RATES, isNotEmbeddable } from '../yt.js';
import { createRepeatHost, stopAllRepeats } from '../repeat.js';
import { icons } from './icons.js';
import { activeLang, langOf } from '../lang.js';
import * as L from './listen-core.js';
import { clipSnapshot, putClipResume, getClipResume, applyClipResume, unfinishedClipList } from '../daily.js';

const PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"></path></svg>';
const LOOP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>';
const BACK5 = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
const CROSS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>';

const STEPS = [null,
  { en: 'Gist', ja: '大意' }, { en: 'Detail', ja: '詳細' }, { en: 'Dictation', ja: '書き取り' },
  { en: 'Transcript', ja: 'スクリプト' }, { en: 'Shadow', ja: 'シャドーイング' }];
const coded = (message, code, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const hasJa = (s) => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/.test(String(s || ''));

// ---------- v8: resume a clip mid-way (per device; localStorage, not exported) ----------
const RESUME_KEY = 'hn-listen-resume';
function readResume() { try { return JSON.parse(localStorage.getItem(RESUME_KEY) || '{}') || {}; } catch { return {}; } }
function writeResume(map) { try { localStorage.setItem(RESUME_KEY, JSON.stringify(map)); } catch { /* private mode / full */ } }
/** Unfinished clips, newest first: [{ key, videoId, windowStart, title, step, at }] (Listen home shows "Continue"). */
export function unfinishedClips() { const m = readResume(); return unfinishedClipList(m).filter((c) => langOf(m[c.key]) === activeLang()); }
/** Forget a clip's saved progress. */
export function forgetClipProgress(key) { writeResume(putClipResume(readResume(), key, null)); }

// ---------- shared loaders (also used by listen.js) ----------
let aiP = null, sfxP = null;
const libP = {};
/** js/listening-ai.js — rejects (code no_module) if it can't load. */
export function loadListenAI() {
  if (!aiP) {
    aiP = import('../listening-ai.js').catch((e) => { aiP = null; throw coded(`The listening module didn’t load (${e?.message || e}).`, 'no_module'); });
  }
  return aiP;
}
/** js/content/<study language>-listening.js — never rejects: { channels, videos } (empty when unavailable). */
export function loadLibrary() {
  const lang = activeLang();
  if (!libP[lang]) {
    libP[lang] = import(lang === 'ko' ? '../content/ko-listening.js' : '../content/ja-listening.js').then((m) => ({
      channels: Array.isArray(m.LISTEN_CHANNELS) ? m.LISTEN_CHANNELS.filter((c) => c && c.id) : [],
      videos: Array.isArray(m.LISTEN_VIDEOS) ? m.LISTEN_VIDEOS.filter((v) => v && /^[A-Za-z0-9_-]{11}$/.test(String(v.id))) : [],
    }), (e) => { console.warn('listening library unavailable', e?.message || e); libP[lang] = null; return { channels: [], videos: [] }; });
  }
  return libP[lang];
}
/** Sound effects (js/sfx.js) when present — never throws. */
export function sfx(name) {
  if (!sfxP) sfxP = import('../sfx.js').catch(() => null);
  sfxP.then((m) => { try { m?.play?.(name); } catch { /* */ } }).catch(() => {});
}

/** Friendly reason for a failed analysis / grading. */
export function listenErrorMessage(e) {
  switch (e?.code) {
    case 'no_key': case 'auth':
      return e?.code === 'no_key' ? 'Add a free Gemini key in Settings — Gemini writes the transcript and questions for each clip.'
        : 'Gemini rejected the API key. Check it in Settings.';
    case 'offline': return 'You’re offline. Listening plays YouTube videos, so it needs internet.';
    case 'rate_limit': return `Gemini’s free-tier limit was reached. Try again ${e.retryAfterSec ? `in about ${Math.ceil(e.retryAfterSec)} s` : 'in a minute'}.`;
    case 'model': return 'The selected Gemini model can’t read YouTube videos for this key. Pick another model in Settings, or retry.';
    case 'network': return e?.status >= 500 ? 'Gemini’s servers are busy right now. Retry in a moment.' : 'Couldn’t reach Gemini. Check your connection and retry.';
    case 'bad_response': return 'Gemini sent an answer the app couldn’t use for this clip. Retry, or try another part of the video.';
    case 'no_speech': return `There’s no clear ${activeLang() === 'ko' ? 'Korean' : 'Japanese'} speech in this part of the video (music, silence or another language).`;
    case 'is_song': return 'This is a song. Songs are studied in 歌 Songs (key words, notes and Catch the word) rather than transcribed here.';
    case 'too_large': return 'This part of the video is too long for Gemini — try another clip.';
    case 'aborted': return 'Cancelled.';
    case 'no_module': return e.message;
    case 'video_private': return 'Gemini can only read public YouTube videos. This one seems private or unlisted.';
    case 'long_video': return `This video is about ${Math.round((e.minutes || 0))} minutes long. Gemini may read the whole soundtrack even for one clip, which can use a lot of your free daily quota. Shorter videos (under ~15 min) work best.`;
    default: return `Couldn’t prepare this clip: ${String(e?.message || 'unknown error').slice(0, 160)}`;
  }
}

/** Library entry + channel for a video id (or nulls). */
function libraryInfo(lib, videoId) {
  const video = lib.videos.find((v) => v.id === videoId) || null;
  const channel = video ? lib.channels.find((c) => c.id === video.channel) || null : null;
  return { video, channel };
}

/** Normalise the cached / fresh clip so rendering never breaks on odd data. */
function cleanClip(c) {
  if (!c || !Array.isArray(c.lines) || !c.lines.length) return null;
  const lines = c.lines.filter((l) => l && hasJa(l.ja)).map((l) => ({ t: Number(l.t) || 0, end: Number(l.end) || (Number(l.t) || 0) + 3, ja: String(l.ja), reading: String(l.reading || ''), en: String(l.en || ''), speaker: String(l.speaker || '') }));
  if (!lines.length) return null;
  const mcq = (q) => (q && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length
    ? { prompt: String(q.prompt || ''), options: q.options.map(String), answer: q.answer, why: String(q.why || '') } : null);
  const li = (i) => (Number.isInteger(i) && i >= 0 && i < lines.length ? i : null);
  const longest = lines.reduce((b, l, i) => (l.ja.length > lines[b].ja.length && l.ja.length <= 40 ? i : b), 0);
  return {
    ...c,
    start: Number(c.start) || lines[0].t, end: Number(c.end) || lines[lines.length - 1].end,
    title: String(c.title || ''), topic: String(c.topic || ''), register: String(c.register || ''),
    lines,
    gist: mcq(c.gist),
    detail: (Array.isArray(c.detail) ? c.detail : []).map(mcq).filter(Boolean).slice(0, 2),
    dictation: { lineIndex: li(c.dictation?.lineIndex) ?? longest, why: String(c.dictation?.why || '') },
    shadow: { lineIndex: li(c.shadow?.lineIndex) ?? li(c.dictation?.lineIndex) ?? longest },
    words: (Array.isArray(c.words) ? c.words : []).filter((w) => w && w.word).map((w) => ({ word: String(w.word), reading: String(w.reading || ''), meaning: String(w.meaning || '') })).slice(0, 8),
    speech: String(c.speech || 'native'),
  };
}

function verdictLine(kind, text) {
  const icon = kind === 'ok' ? raw(CHECK) : kind === 'close' ? '△' : kind === 'bad' ? raw(CROSS) : 'ℹ︎';
  return html`<div class="lp-verdict lp-verdict-${kind}"><span class="lp-vmark" aria-hidden="true">${icon}</span><span>${text}</span></div>`;
}
function mcqButtons(name, q, choice) {
  return html`<div class="mcq" role="group">${q.options.map((o, i) => {
    const picked = choice === i, done = choice != null;
    const cls = done ? (i === q.answer ? ' right' : picked ? ' wrong' : ' dim') : '';
    return html`<button type="button" class="mcq-opt${cls}" data-mcq="${name}" data-i="${i}" ${done ? raw('aria-disabled="true"') : ''} lang="${hasJa(o) ? 'ja' : 'en'}">${done && i === q.answer ? raw(CHECK) : done && picked ? raw(CROSS) : ''}<span>${o}</span></button>`;
  })}</div>`;
}

/** Japanese text with the clip's words wrapped as tappable spans (and readings when asked) + missed-part marks. */
function richLine(text, words, { marks = [], readings = false, lineIndex = 0 } = {}) {
  const t = String(text || '');
  // word ranges (first occurrence of each word, longest first, not overlapping marks)
  const ranges = marks.map((m) => ({ ...m, type: 'miss' }));
  for (const [wi, w] of words.map((w, i) => [i, w]).sort((a, b) => b[1].word.length - a[1].word.length)) {
    let from = 0;
    for (;;) {
      const i = t.indexOf(w.word, from);
      if (i < 0) break;
      const r = { start: i, end: i + w.word.length, type: 'word', wi };
      if (!ranges.some((o) => r.start < o.end && o.start < r.end)) { ranges.push(r); break; }
      from = i + 1;
    }
  }
  ranges.sort((a, b) => a.start - b.start);
  const out = [];
  let i = 0;
  for (const r of ranges) {
    if (r.start > i) out.push(html`${t.slice(i, r.start)}`);
    const seg = t.slice(r.start, r.end);
    if (r.type === 'miss') out.push(html`<mark class="lsn-miss lsn-miss-${r.kind}" title="${L.MISSED_LABEL[r.kind] || ''}">${seg}</mark>`);
    else {
      const w = words[r.wi];
      const inner = readings && w.reading && w.reading !== w.word ? html`<ruby>${seg}<rt>${w.reading}</rt></ruby>` : html`${seg}`;
      out.push(html`<button type="button" class="lsn-word" data-word="${r.wi}" data-wline="${lineIndex}">${inner}</button>`);
    }
    i = r.end;
  }
  if (i < t.length) out.push(html`${t.slice(i)}`);
  return out;
}

export async function renderClip(root, app, videoId, windowStartRaw) {
  const offs = [];
  let alive = true, player = null, abort = null, analysing = false;
  const host = createRepeatHost(app, { context: 'listen' });
  const lib = await loadLibrary();
  if (!alive) return undefined;
  const { video: libVideo, channel: libChannel } = libraryInfo(lib, videoId);
  let windowStart = Math.max(0, Math.floor(Number(windowStartRaw) || 0));
  const st = {
    step: 0, clip: null, error: null, phase: 'loading', autoNext: false,
    heard: false, gistOpen: false, gist: null, detail: [],
    dict: { typed: '', result: null, busy: false, error: null, firstScore: null, gaveUp: false, looping: false },
    reveal: { readings: false, en: new Set(), word: null },
    shadow: { typing: false, typed: '', result: null },
    added: new Set(), mined: new Set(), cards: 0, finished: null, blocked: false, ytError: null,
  };
  const rate = () => (RATES.includes(Number(app.settings.listenRate)) ? Number(app.settings.listenRate) : 1);
  /** Length of this video (s): the library's, else the one the player reported before (settings.listenDurations). 0 = unknown. */
  const knownDur = () => L.videoDuration(libVideo || { id: videoId }, app.settings.listenDurations);
  /** Remember the length the YouTube player reports (used by Today's clip, library cards and the long-video warning). */
  function learnDuration() {
    try {
      const sec = Number(player?.player?.getDuration?.()) || 0;
      const next = L.rememberDuration(app.settings.listenDurations, videoId, sec);
      if (next) app.setSetting('listenDurations', next).catch?.(() => {});
    } catch { /* player not ready */ }
  }

  // ---------- layout: top · player (built once, never re-rendered) · stage · foot ----------
  root.innerHTML = String(html`<div class="lp-top" data-top></div><div data-bar></div>
    <section class="card lsn-player" aria-label="YouTube video">
      <div class="yt-box"><div class="yt-frame" data-yt></div></div>
      <div class="lsn-cc" data-cctext lang="ja" aria-live="off" hidden></div>
      <div class="lsn-controls">
        <button type="button" class="btn btn-secondary btn-small" data-playclip>${raw(PLAY)} Play clip</button>
        <button type="button" class="icon-btn lsn-back5" data-back5 aria-label="Back 5 seconds">${raw(BACK5)}</button>
        <div class="lsn-speed" role="group" aria-label="Playback speed">${RATES.map((r) => html`<button type="button" class="lsn-rate" data-rate="${r}" aria-pressed="${r === rate() ? 'true' : 'false'}">${r}×</button>`)}</div>
        <button type="button" class="btn btn-ghost btn-small lsn-ccbtn" data-cc aria-pressed="false" title="Japanese captions as page text (works with Yomitan and other pop-up dictionaries)">字幕</button>
        <button type="button" class="btn btn-ghost btn-small lsn-fsbtn" data-fullscreen title="Full screen with the app’s captions (pop-up dictionaries keep working)">⛶</button>
      </div>
      <p class="small lsn-blocked" data-blocked hidden>If nothing plays, tap the video once — your phone needs one tap on the player first.</p>
      <p class="small muted lsn-src" data-src></p>
    </section>
    <div class="lp-body" data-stage></div>
    <div class="lp-foot" data-foot></div>`);
  const $ = (sel) => root.querySelector(sel);

  function paintTop() {
    const s = st.step;
    const label = s >= 1 && s <= 5 ? `Step ${s} of 5 · ${STEPS[s].en}` : s === 6 ? 'Clip done' : 'Getting the clip ready';
    $('[data-top]').innerHTML = String(html`<a class="lp-close" href="#/listen" aria-label="Close clip">${raw(icons.close)}</a>
      <span class="lp-step" data-lp-step>${label}</span><span class="lp-spacer"></span>`);
    const pct = s >= 6 ? 100 : s >= 1 ? ((s - 1) / 5) * 100 + 4 : 0;
    $('[data-bar]').innerHTML = String(html`<div class="lp-bar" role="progressbar" aria-label="Clip progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct.toFixed(0)}%"></i></div>`);
    const c = st.clip;
    const src = [libVideo?.title || c?.title || '', libChannel?.name || ''].filter(Boolean).join(' · ');
    $('[data-src]').textContent = c ? `${src}${src ? ' · ' : ''}${L.fmtTime(c.start)}–${L.fmtTime(c.end)}` : src;
    $('[data-playclip]').disabled = !c;
  }

  // ---------- steps ----------
  function stepLoading() {
    if (st.error) {
      const e = st.error;
      const nextOk = e.code === 'no_speech' || e.code === 'bad_response';
      return html`<section class="card lp-card lsn-error" role="alert"><span class="lp-card-label">${e.code === 'long_video' ? 'Long video' : 'Couldn’t prepare this clip'}</span>
        <p>${listenErrorMessage(e)}</p>
        ${e.code === 'no_speech' && st.autoNext ? html`<p class="small muted">Tried this part and the next one. Some videos open with music or have long quiet stretches.</p>` : ''}
        <div class="btn-row">
          ${e.code === 'is_song' ? html`<a class="btn btn-primary" href="#/listen/songs/${encodeURIComponent(videoId)}">Open in 歌 Songs</a>`
            : e.code === 'long_video' ? html`<button type="button" class="btn btn-primary" data-longok>Use it anyway</button>`
            : e.code === 'no_key' || e.code === 'auth' ? html`<a class="btn btn-primary" href="#/settings">Open Settings</a>`
            : html`<button type="button" class="btn btn-primary" data-retry>Retry</button>`}
          ${nextOk ? html`<button type="button" class="btn btn-secondary" data-later>Try a later part</button>` : ''}
          <a class="btn btn-ghost" href="#/listen">Back</a></div></section>`;
    }
    return html`<section class="card lp-card lsn-loading" aria-live="polite"><span class="lp-card-label">Gemini is listening…</span>
      <p>${st.autoNext ? 'No clear speech in the first part — trying the next part of the video.' : 'Picking a 30–60 second clip and writing the transcript and questions. This takes about 10–40 seconds, once per clip.'}</p>
      <div class="lsn-dots" aria-hidden="true"><i></i><i></i><i></i></div>
      <p class="small muted">You can watch the video while you wait.</p>
      <button type="button" class="lp-link" data-cancel>Cancel</button></section>`;
  }

  function stepGist() {
    const q = st.clip.gist;
    const show = st.heard || st.gistOpen || st.gist != null;
    return html`<section class="card lp-card"><span class="lp-card-label">Listen first — no text</span>
        <p class="lsn-lead">Play the clip and listen for the main idea. No subtitles: that’s the point. Replay as often as you like.</p>
        ${st.clip.speech === 'unclear' ? html`<p class="small muted">Heads-up: the audio in this clip is a bit unclear in places.</p>` : ''}</section>
      ${q ? html`<section class="card lp-card" data-gistq>
        ${show ? html`<span class="lp-q">${q.prompt || 'What is this clip mainly about?'}</span>${mcqButtons('gist', q, st.gist)}
          ${st.gist != null ? verdictLine(st.gist === q.answer ? 'ok' : 'bad', q.why || (st.gist === q.answer ? 'Right.' : 'Not quite.')) : ''}`
          : html`<span class="lp-card-label">The question appears once you’ve started listening.</span>
            <button type="button" class="lp-link" data-gistopen>I’ve listened — show the question</button>`}</section>` : ''}`;
  }

  function stepDetail() {
    const qs = st.clip.detail;
    if (!qs.length) return html`<section class="card lp-card"><p>No detail questions for this clip — listen once more, then continue.</p></section>`;
    return html`<section class="card lp-card"><span class="lp-card-label">Listen again for details</span>
        <p class="lsn-lead">Replay the clip, or go back a few seconds with ↺. Still no text.</p></section>
      ${qs.map((q, k) => html`<section class="card lp-card"><span class="lp-q">${q.prompt}</span>${mcqButtons(`detail:${k}`, q, st.detail[k] ?? null)}
        ${st.detail[k] != null ? verdictLine(st.detail[k] === q.answer ? 'ok' : 'bad', q.why || (st.detail[k] === q.answer ? 'Right.' : 'Not quite.')) : ''}</section>`)}`;
  }

  function dictLine() { return st.clip.lines[st.clip.dictation.lineIndex]; }
  function stepDictation() {
    const line = dictLine();
    const d = st.dict, r = d.result;
    let dur = Math.max(1, Math.round(line.end - line.t));
    try { const [a, b] = lineSpan(line); dur = Math.max(1, Math.round(b - a)); } catch { /* lineSpan defined later in render */ }
    let res = '';
    if (r) {
      const marks = L.markMissed(line.ja, r.missed);
      res = html`<section class="card lp-card lsn-dict-result" data-dictresult>
        <div class="lp-card-row"><span class="lp-card-label">${d.gaveUp ? 'The line' : 'Your dictation'}</span><span class="lsn-score ${r.score >= 85 ? 'good' : r.score >= 60 ? 'mid' : 'low'}" aria-label="Score ${r.score}">${r.score}</span></div>
        ${d.gaveUp ? verdictLine('info', 'No problem — here it is. Listen again while you read it.')
          : r.correct ? verdictLine('ok', html`<b>Spot on.</b> ${r.feedback || 'You caught every sound.'}`)
          : verdictLine(r.score >= 60 ? 'close' : 'bad', html`${r.score >= 60 ? html`<b>Close.</b> ` : html`<b>Some parts got away.</b> `}${r.feedback || ''}`)}
        <p class="lsn-dict-line" lang="ja">${L.segmentsFor(line.ja, marks).map((sg) => (sg.mark ? html`<mark class="lsn-miss lsn-miss-${sg.mark}">${sg.text}</mark>` : html`${sg.text}`))}</p>
        ${line.reading && line.reading !== line.ja ? html`<p class="small muted" lang="ja">${line.reading}</p>` : ''}
        ${(r.missed || []).length ? html`<ul class="lsn-missed">${r.missed.map((m) => html`<li><span class="lsn-kind lsn-kind-${L.MISSED_KINDS.includes(m.kind) ? m.kind : 'other'}">${L.MISSED_LABEL[m.kind] || 'Other'}</span>
            <span lang="ja"><b>${m.expected}</b>${m.got ? html` <span class="muted">(you: ${m.got})</span>` : ''}</span>${m.note ? html`<span class="small muted">${m.note}</span>` : ''}</li>`)}</ul>` : ''}
        ${!r.correct && !d.gaveUp ? html`<button type="button" class="lp-link" data-dictretry>Listen again and retry (your first score counts)</button>` : ''}
      </section>`;
    }
    return html`<section class="card lp-card"><span class="lp-card-label">Write down one line · ${L.fmtTime(line.t)} · about ${dur} s</span>
        <p class="lsn-lead">Play the line as many times as you need. Write it in kana or kanji — both count.</p>
        <div class="lsn-linectl">
          <button type="button" class="btn btn-secondary btn-small" data-playline>${raw(PLAY)} Play line</button>
          <button type="button" class="btn btn-ghost btn-small${d.looping ? ' on' : ''}" data-loop aria-pressed="${d.looping ? 'true' : 'false'}">${raw(LOOP)} Loop${d.looping ? ' on' : ''}</button>
        </div>
        ${!r ? html`<textarea class="input lsn-dict-input" data-dictinput data-say-into="" lang="ja" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="聞こえたとおりに書いてください" aria-label="What you heard">${d.typed}</textarea>
          ${d.error ? verdictLine('bad', d.error) : ''}
          <div class="btn-row"><button type="button" class="btn btn-primary" data-dictcheck ${d.busy ? 'disabled' : ''}>${d.busy ? 'Checking…' : 'Check'}</button></div>
          <button type="button" class="lp-link" data-dictgiveup>I can’t catch it — show me</button>` : ''}</section>
      ${res}`;
  }

  function stepReveal() {
    const c = st.clip, rv = st.reveal;
    const dIdx = c.dictation.lineIndex;
    // what was missed on the FIRST attempt (the one that counts), even after a successful retry
    const marks = L.markMissed(c.lines[dIdx].ja, st.dict.firstMissed || st.dict.result?.missed || []);
    const wordCard = (wi, lineIndex) => {
      const w = c.words[wi];
      const added = st.added.has(w.word);
      return html`<div class="lsn-wordcard" data-wordcard>
        <span class="lsn-wc-word" lang="ja">${w.word}${w.reading && w.reading !== w.word ? html` <span class="muted">（${w.reading}）</span>` : ''}</span>
        <span class="small">${w.meaning}</span>
        <button type="button" class="btn ${added ? 'btn-ghost' : 'btn-secondary'} btn-small" data-addword="${wi}" data-addline="${lineIndex}" ${added ? 'disabled' : ''}>${added ? raw(`${CHECK} In Review`) : '+ Add card'}</button></div>`;
    };
    return html`<section class="card lp-card"><div class="lp-card-row"><span class="lp-card-label">Transcript · tap a line to hear it again</span>
          <button type="button" class="lsn-toggle${rv.readings ? ' on' : ''}" data-readings aria-pressed="${rv.readings ? 'true' : 'false'}"><span lang="ja">読み</span> Readings</button></div>
        <ol class="lsn-lines">${c.lines.map((l, i) => html`<li class="lsn-line${i === dIdx ? ' dict' : ''}${i === c.shadow.lineIndex ? ' shadow' : ''}">
          <button type="button" class="lsn-time" data-seekline="${i}" aria-label="Play from ${L.fmtTime(l.t)}">${raw(PLAY)}${L.fmtTime(l.t)}</button>
          <div class="lsn-line-main">
            <p class="lsn-ja" lang="ja">${l.speaker ? html`<span class="lsn-spk">${l.speaker}</span>` : ''}${richLine(l.ja, c.words, { marks: i === dIdx ? marks : [], readings: rv.readings, lineIndex: i })}</p>
            ${rv.readings && l.reading && l.reading !== l.ja ? html`<p class="lsn-reading" lang="ja">${l.reading}</p>` : ''}
            ${rv.word && rv.word.line === i ? wordCard(rv.word.wi, i) : ''}
            <div class="lsn-line-acts">${l.en ? (rv.en.has(i) ? html`<p class="lsn-en">${l.en} <button type="button" class="lp-link" data-en="${i}">hide</button></p>`
              : html`<button type="button" class="lsn-enbtn" data-en="${i}" aria-label="Show English for this line">EN</button>`) : ''}
              <button type="button" class="lsn-mine${st.mined.has(i) ? ' added' : ''}" data-mineline="${i}" ${st.mined.has(i) ? raw('disabled aria-label="This line is in Review"') : raw(`aria-label="Make a listening card from the line at ${L.fmtTime(l.t)}"`)}>${st.mined.has(i) ? raw(`${CHECK} Card`) : '＋ Card'}</button></div>
          </div></li>`)}</ol>
        <p class="small muted lsn-mine-hint">＋ Card mines a line: Review plays this moment of the video and asks what they said. Anki gets the line with a link to this moment.</p>
        ${marks.length ? html`<p class="small muted"><mark class="lsn-miss">Highlighted</mark> = what you missed in the dictation.</p>` : ''}</section>
      ${c.words.length ? html`<section class="card lp-card"><span class="lp-card-label">Words from this clip · tap + to add a card</span>
        <div class="lsn-words">${c.words.map((w, wi) => {
          const added = st.added.has(w.word);
          return html`<span class="lsn-chip${added ? ' added' : ''}"><span lang="ja">${w.word}</span><span class="small muted">${w.meaning}</span>
            <button type="button" class="lsn-chip-add" data-addword="${wi}" ${added ? raw('disabled aria-label="In Review"') : raw(`aria-label="Add a card"`)}>${added ? raw(CHECK) : '+'}</button></span>`;
        })}</div>
        ${st.cards ? html`<p class="small muted">${st.cards} card${st.cards === 1 ? '' : 's'} added to Review.</p>` : ''}</section>` : ''}`;
  }

  function shadowLine() { return st.clip.lines[st.clip.shadow.lineIndex]; }
  function stepShadow() {
    const line = shadowLine(), sh = st.shadow;
    return html`<section class="card lp-card"><span class="lp-card-label">Shadow this line · say it right after the speaker</span>
        <p class="lsn-shadow-ja" lang="ja">${line.ja}</p>
        ${line.en ? html`<details class="lp-en"><summary>English</summary><p>${line.en}</p></details>` : ''}
        <div class="lsn-linectl"><button type="button" class="btn btn-secondary btn-small" data-playshadow>${raw(PLAY)} Hear the original</button></div>
        <p class="small muted">Listen to the native speaker, then record yourself. Match the rhythm first, the sounds second.</p>
        ${raw(host.slot(`shadow:${st.clip.id}:${st.clip.shadow.lineIndex}`, { ja: line.ja, en: line.en }))}
        ${sh.typing ? html`<textarea class="input" data-shadowinput lang="ja" rows="2" placeholder="覚えたとおりに書いてください" aria-label="Type the line from memory">${sh.typed}</textarea>
            <div class="btn-row"><button type="button" class="btn btn-ghost btn-small" data-shadowcheck>Check</button></div>
            ${sh.result ? verdictLine(sh.result.ok ? 'ok' : 'close', sh.result.ok ? 'Word for word — nice memory.' : html`Close — compare: <span lang="ja">${line.ja}</span>`) : ''}`
          : html`<button type="button" class="lp-link" data-shadowtype>Can’t speak right now? Type it from memory instead</button>`}
      </section>`;
  }

  function stepDone() {
    const f = st.finished || {};
    const c = st.clip;
    const detailN = c.detail.length;
    return html`<section class="card lp-card lsn-done"><span class="ls-card-title">Clip done · <span lang="ja">おつかれさま</span></span>
        <ul class="lsn-sum">
          ${c.gist ? html`<li class="${f.gist ? 'ok' : 'bad'}">${f.gist ? raw(CHECK) : raw(CROSS)} Gist</li>` : ''}
          ${detailN ? html`<li class="${f.detailCorrect === detailN ? 'ok' : 'close'}">${f.detailCorrect === detailN ? raw(CHECK) : html`<span class="lsn-tri" aria-hidden="true">△</span>`} Details ${f.detailCorrect}/${detailN}</li>` : ''}
          <li><span class="lsn-score sm ${f.dictationScore >= 85 ? 'good' : f.dictationScore >= 60 ? 'mid' : 'low'}">${f.dictationScore}</span> Dictation</li>
        </ul>
        ${(f.missedKinds || []).length ? html`<p class="small">Missed this time: ${f.missedKinds.map((k) => L.MISSED_LABEL[k]).join(', ')}.</p>
          <p class="small muted">${L.MISSED_TIP[f.missedKinds[0]] || ''}</p>` : ''}
        <p class="small muted">${st.cards ? `${st.cards} card${st.cards === 1 ? '' : 's'} added to Review. ` : ''}Counts toward today’s streak.</p></section>
      <section class="card lp-card"><span class="lp-card-label">Keep going</span>
        <button type="button" class="btn btn-primary" data-nextclip>Next clip from this video</button>
        <a class="btn btn-ghost" href="#/listen">Back to Listen</a></section>`;
  }

  // ---------- paint ----------
  function canContinue() {
    const s = st.step, c = st.clip;
    if (s === 1) return !c.gist || st.gist != null;
    if (s === 2) return c.detail.every((_, k) => st.detail[k] != null);
    if (s === 3) return !!st.dict.result;
    return true;
  }
  let resumeTimer = 0;
  const resumeKey = () => app.db.clipKey(videoId, windowStart);
  function saveProgress() { // debounced: paint() runs on every answer
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      const snap = st.clip ? clipSnapshot(st, { videoId, windowStart, title: libVideo?.title || st.clip?.title || st.clip?.meta?.title || '' }) : null;
      if (snap && (snap.step > 1 || snap.gist != null || snap.heard)) writeResume(putClipResume(readResume(), resumeKey(), { ...snap, lang: activeLang() }));
    }, 250);
  }
  offs.push(() => clearTimeout(resumeTimer));
  function paint() {
    if (!alive) return;
    if (st.clip && st.step >= 1 && st.step <= 5) saveProgress();
    paintTop();
    const s = st.step;
    let body;
    if (s === 0) body = stepLoading();
    else if (s === 1) body = stepGist();
    else if (s === 2) body = stepDetail();
    else if (s === 3) body = stepDictation();
    else if (s === 4) body = stepReveal();
    else if (s === 5) body = stepShadow();
    else body = stepDone();
    // keep the dictation draft + focus across repaints
    const ta = $('[data-dictinput]');
    if (ta) st.dict.typed = ta.value;
    const focused = document.activeElement?.matches?.('[data-dictinput]');
    $('[data-stage]').innerHTML = String(body);
    let foot = '';
    if (s >= 1 && s <= 5) {
      const ok = canContinue();
      const label = s === 5 ? 'Finish clip' : ok ? 'Continue' : s === 3 ? 'Check your dictation first' : 'Answer first';
      foot = html`${s > 1 ? html`<button type="button" class="btn btn-ghost" data-prev aria-label="Previous step">Back</button>` : ''}
        <button type="button" class="btn btn-primary" data-next ${ok ? '' : 'disabled'}>${label}</button>`;
    }
    $('[data-foot]').innerHTML = String(foot);
    host.sync(root);
    if (focused) { const t2 = $('[data-dictinput]'); if (t2) { t2.focus(); t2.selectionStart = t2.selectionEnd = t2.value.length; } }
  }

  // ---------- player ----------
  function mountPlayer() {
    player = createPlayer($('[data-yt]'), {
      videoId, start: windowStart, rate: rate(), fs: 0,
      onState: (s) => {
        if (s === 1) {
          learnDuration();
          if (st.blocked) { st.blocked = false; $('[data-blocked]').hidden = true; }
          if (!st.heard) { st.heard = true; if (st.step === 1 && !st.gistOpen && st.gist == null) paint(); }
        }
      },
      onBlocked: () => { st.blocked = true; const b = $('[data-blocked]'); if (b) b.hidden = false; },
      onError: (code, msg) => {
        if (!alive) return;
        st.ytError = { code, msg };
        abort?.abort();
        if (isNotEmbeddable(code)) markSkip().catch(() => {});
        showYtError();
      },
    });
    player.ready?.then(() => { if (alive) learnDuration(); }).catch(() => {});
  }
  async function markSkip() {
    const cur = Array.isArray(app.settings.listenSkip) ? app.settings.listenSkip : [];
    if (!cur.includes(videoId)) await app.setSetting('listenSkip', [...cur, videoId].slice(-200));
  }
  function showYtError() {
    const e = st.ytError;
    $('[data-stage]').innerHTML = String(html`<section class="card lp-card lsn-error" role="alert"><span class="lp-card-label">This video can’t play here</span>
      <p>${e.msg}</p>${isNotEmbeddable(e.code) ? html`<p class="small muted">Skipping it — it won’t be suggested again.</p>` : ''}
      <div class="btn-row">${libVideo || isNotEmbeddable(e.code) ? html`<button type="button" class="btn btn-primary" data-skipnext>Try another clip</button>` : ''}
      <a class="btn btn-ghost" href="#/listen">Back to Listen</a></div></section>`);
    $('[data-foot]').innerHTML = '';
  }
  /** v8: a line's playable span. Gemini sometimes ends a line far too early (中くらい… cut after 1 s), so the end is
   *  stretched to what the text needs (≈0.14 s a mora), with a little lead-in and tail, never past the next line. */
  const lineSpan = (l) => {
    const lines = st.clip?.lines || [];
    const i = lines.indexOf(l);
    const next = i >= 0 ? lines[i + 1] : null;
    const mora = [...String(l.reading || l.ja || '')].reduce((n, ch) => n + (/[ゃゅょぁぃぅぇぉャュョァィゥェォ\s、。！？!?「」]/.test(ch) ? 0 : /[0-9０-９\u4e00-\u9fff]/.test(ch) && !l.reading ? 2 : 1), 0);
    const need = Math.max(1.2, mora * 0.14 + 0.3);
    const clipEnd = Number(st.clip?.end) || Infinity;
    const cap = Math.min(next && next.t > l.t ? next.t + 0.3 : Infinity, clipEnd + 0.5);
    const end = Math.min(cap, Math.max(Number(l.end) || 0, l.t + need) + 0.4);
    return [Math.max(0, l.t - 0.25), Math.max(end, l.t + 0.8)];
  };
  // ---------- v8: app captions (real page text, so Yomitan etc. can read them, also in our full screen) ----------
  st.cc = st.cc || { on: false, spoilOk: false };
  let ccT = 0;
  const ccAllowed = () => st.step >= 4 || st.step === 6 || st.cc.spoilOk;
  function ccTick() {
    const box = $('[data-cctext]');
    if (!box) return;
    if (!st.cc.on || !st.clip?.lines?.length || !ccAllowed()) { box.hidden = true; return; }
    const t = Number(player?.currentTime?.()) || 0;
    const l = st.clip.lines.find((x) => { const [a, b] = lineSpan(x); return t >= a && t < b; });
    const txt = l ? l.ja : '';
    if (box.textContent !== txt) box.textContent = txt;
    box.hidden = !txt;
  }
  function setCC(on) {
    st.cc.on = on;
    const b = $('[data-cc]'); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    clearInterval(ccT);
    if (on) ccT = setInterval(() => { if (!alive) { clearInterval(ccT); return; } ccTick(); }, 200);
    ccTick();
  }
  function toggleFullscreen() {
    const sec = root.querySelector('.lsn-player');
    if (!sec) return;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); return; }
    if (sec.classList.contains('lsn-theater')) { sec.classList.remove('lsn-theater'); return; }
    if (!st.cc.on && ccAllowed()) setCC(true);
    const req = sec.requestFullscreen || sec.webkitRequestFullscreen;
    if (req) Promise.resolve(req.call(sec)).catch(() => sec.classList.add('lsn-theater'));
    else sec.classList.add('lsn-theater'); // iPhone: no element full screen — fill the window instead
  }
  const seg = (a, b, opts) => { if (!player) return Promise.resolve(); player.setRate(rate()); return player.playSegment(a, b, opts); };

  // ---------- analysis ----------
  async function analyse({ allowAutoNext = true } = {}) {
    if (analysing) return;
    st.step = 0; st.error = null; paint();
    if (!app.settings.apiKey) { st.error = coded('no key', 'no_key'); paint(); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { st.error = coded('offline', 'offline'); paint(); return; }
    analysing = true;
    const ctl = new AbortController();
    abort = ctl;
    try {
      const key = app.db.clipKey(videoId, windowStart);
      let clip = cleanClip(await app.db.getClip(key).catch(() => null));
      const learned = libVideo?.duration ? 0 : knownDur();
      if (!clip && !libVideo?.duration && !st.longOk && (learned > 0 || (player && !st.ytError))) {
        // Not a curated library length (pasted link, or library video without duration): warn before analysing a long video
        // (Gemini may bill the whole soundtrack per clip). Uses the length learned from the player before, else asks the player.
        const mins = learned > 0 ? learned / 60
          : await Promise.race([player.ready.then(() => { learnDuration(); return Number(player.player?.getDuration?.()) / 60; }), new Promise((r) => setTimeout(() => r(0), 4000))]).catch(() => 0);
        if (mins > 20) { analysing = false; st.error = Object.assign(coded('long video', 'long_video'), { minutes: mins }); if (alive) paint(); return; }
      }
      if (!clip) {
        const m = await loadListenAI();
        const ai = await app.loadAI().catch(() => null);
        const win = L.windowFor(windowStart, knownDur());
        const raw0 = await m.analyzeClip({
          apiKey: app.settings.apiKey, model: app.settings.model || ai?.DEFAULT_MODEL || undefined,
          videoId, windowStart: win.windowStart, windowEnd: win.windowEnd,
          level: app.settings.level || 'N3', goals: Array.isArray(app.settings.lessonGoals) ? app.settings.lessonGoals : [],
          signal: ctl.signal,
        });
        clip = cleanClip(raw0);
        if (!clip) throw coded('The clip came back empty.', 'bad_response');
        clip = { ...clip, id: key, videoId, windowStart: win.windowStart, windowEnd: win.windowEnd, analyzedAt: Date.now(),
          meta: { title: libVideo?.title || '', kind: libVideo?.kind || libChannel?.kind || '', channel: libChannel?.name || '' } };
        await app.db.putClip(clip).catch((e) => console.warn('clip cache failed', e));
      }
      if (!alive) return;
      st.clip = clip; st.step = 1;
      analysing = false;
      const saved = getClipResume(readResume(), resumeKey());
      if (saved && saved.step >= 1) {
        applyClipResume(st, saved);
        if (st.step > 1 || st.gist != null) setTimeout(() => { if (alive) app.toast(`Picked up where you left off — step ${st.step} of 5.`, { action: 'Start over', onAction: () => { forgetClipProgress(resumeKey()); applyClipResume(st, { step: 1 }); st.heard = false; st.added = new Set(); st.dict = { typed: '', result: null, busy: false, error: null, firstScore: null, gaveUp: false, looping: false }; st.shadow = { typing: false, typed: '', result: null }; paint(); } }); }, 300);
      }
      paint();
      if (player && !st.ytError) player.ready.then(() => { if (alive && !st.heard) player.seek(clip.start); }).catch(() => {});
    } catch (e) {
      analysing = false;
      if (!alive) return;
      if (st.ytError) return;
      if (e?.code === 'no_speech' && allowAutoNext && !st.autoNext) {
        st.autoNext = true;
        const nw = L.nextWindow({ end: windowStart + L.WINDOW_SEC }, knownDur());
        if (nw) {
          windowStart = nw.windowStart;
          history.replaceState(null, '', `#/listen/v/${encodeURIComponent(videoId)}/${windowStart}`);
          return await analyse({ allowAutoNext: false });
        }
      }
      console.warn('analyzeClip failed', e?.code || '', e?.message || e);
      st.error = e?.code ? e : coded(String(e?.message || e), 'other');
      paint();
    } finally { if (abort === ctl) abort = null; }
  }

  // ---------- dictation ----------
  async function checkDictation() {
    const d = st.dict;
    const ta = $('[data-dictinput]');
    const typed = String(ta?.value ?? d.typed).trim();
    d.typed = typed;
    if (!typed) { d.error = 'Type what you heard first (or tap “I can’t catch it”).'; paint(); return; }
    d.busy = true; d.error = null; paint();
    const line = dictLine();
    try {
      const m = await loadListenAI();
      let r = null;
      try {
        const lm = typeof m.localDictationMatch === 'function' ? m.localDictationMatch(typed, line) : null;
        if (lm === true || lm?.correct === true) r = { correct: true, score: 100, missed: [], feedback: '' };
      } catch { /* fall through to Gemini */ }
      if (!r) {
        const ai = await app.loadAI().catch(() => null);
        r = await m.gradeDictation({ apiKey: app.settings.apiKey, model: app.settings.model || ai?.DEFAULT_MODEL || undefined, level: app.settings.level, line, typed });
      }
      const score = Math.max(0, Math.min(100, Math.round(Number(r?.score) || 0)));
      const missed = (Array.isArray(r?.missed) ? r.missed : []).filter((x) => x && (x.expected || x.got)).map((x) => ({ expected: String(x.expected || ''), got: String(x.got || ''), kind: L.MISSED_KINDS.includes(x.kind) ? x.kind : 'other', note: String(x.note || '') }));
      d.result = { correct: !!r?.correct || score === 100, score, missed, feedback: String(r?.feedback || '') };
      if (d.firstScore == null) { d.firstScore = score; d.firstMissed = missed; }
      sfx(d.result.correct ? 'correct' : 'wrong');
    } catch (e) {
      console.warn('gradeDictation failed', e?.code || '', e?.message || e);
      d.error = `${listenErrorMessage(e)} Your text is kept — tap Check to retry.`;
    } finally {
      d.busy = false;
      if (alive) paint();
    }
  }

  // ---------- finish ----------
  async function finish() {
    if (st.finished) { st.step = 6; paint(); return; }
    const c = st.clip, d = st.dict;
    const detailCorrect = c.detail.filter((q, k) => st.detail[k] === q.answer).length;
    const missedKinds = L.missedKindsOf(d.firstMissed || d.result?.missed || []);
    const at = Date.now();
    const rec = {
      id: `l-${at}`, videoId, windowStart: c.windowStart ?? windowStart, start: c.start, end: c.end, at, date: localDateStr(new Date(at)),
      title: libVideo?.title || c.title || '', kind: libVideo?.kind || libChannel?.kind || c.meta?.kind || '', channel: libChannel?.id || '',
      gist: c.gist ? st.gist === c.gist.answer : null, detail: c.detail.length ? detailCorrect / c.detail.length : null,
      detailCorrect, detailTotal: c.detail.length,
      dictationScore: d.firstScore ?? 0, missedKinds, cards: st.cards,
    };
    st.finished = rec;
    clearTimeout(resumeTimer); forgetClipProgress(resumeKey());
    try { await app.saveListenLog(rec); } catch (e) {
      console.warn('listen log save failed', e);
      app.toast(`Couldn’t save this clip to your history: ${e?.message || e}`, { kind: 'error' });
    }
    sfx('complete');
    import('../decor.js').then((d) => d.stamp(null, 'done', { app, delay: 420 })).catch(() => {});
    st.step = 6;
    paint();
    window.scrollTo(0, 0);
  }

  async function nextClip() {
    const dur = knownDur() || Number(player?.player?.getDuration?.()) || 0;
    const nw = L.nextWindow(st.clip, dur);
    if (!nw) { app.toast('That was the end of the video. Pick another clip.'); app.navigate('#/listen'); return; }
    app.navigate(`#/listen/v/${encodeURIComponent(videoId)}/${nw.windowStart}`);
  }

  async function addWord(wi, lineIndex) {
    const c = st.clip, w = c.words[wi];
    if (!w || st.added.has(w.word)) return;
    const li = Number.isInteger(lineIndex) && c.lines[lineIndex]?.ja.includes(w.word) ? lineIndex : c.lines.findIndex((l) => l.ja.includes(w.word));
    const line = li >= 0 ? c.lines[li] : null;
    const spec = L.listenCardSpec(w, c, line);
    if (!spec) return;
    try {
      const made = await app.addListenCards([{ ...spec, line }], { videoId, start: c.start, end: c.end, title: libVideo?.title || c.title || '' });
      st.added.add(w.word);
      if (made.length) { st.cards += made.length; app.toast(`Added “${w.word}” to Review.`); sfx('correct'); }
      else app.toast(`“${w.word}” is already in Review.`);
    } catch (e) {
      app.toast(`Couldn’t add the card: ${e?.message || e}`, { kind: 'error' });
    }
    if (alive) paint();
  }

  // v8: mine a line → a 'listen' card that replays this moment of the video (clip {videoId, start:t, end})
  async function mineLine(i) {
    const c = st.clip, l = c.lines[i];
    if (!l || st.mined.has(i)) return;
    const title = libVideo?.title || c.title || c.meta?.title || '';
    const spec = L.lineCardSpec(l, { videoId, title, register: c.register });
    if (!spec) return;
    try {
      const made = await app.addListenCards([spec], { videoId, start: spec.line.t, end: spec.line.end, title });
      st.mined.add(i);
      if (made.length) {
        if (spec.audioText) made.forEach((m) => { if (!m.audioText) m.audioText = spec.audioText; });
        if (spec.audioText && made.some((m) => m.audioText)) app.db.putCards?.(made).catch?.(() => {});
        st.cards += made.length; app.toast('Line added to Review — it plays this moment of the video.'); sfx('correct');
      } else app.toast('That line is already in Review.');
    } catch (e) {
      app.toast(`Couldn’t add the card: ${e?.message || e}`, { kind: 'error' });
    }
    if (alive) paint();
  }

  function go(step) {
    stopAllRepeats(); host.haltAll();
    if (st.dict.looping) { st.dict.looping = false; player?.stop(); }
    st.step = Math.max(1, Math.min(6, step));
    if (st.step >= 1) sfx('step');
    paint();
    window.scrollTo(0, 0);
  }

  // ---------- events ----------
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button, a');
    if (!b || !root.contains(b) || b.disabled) return;
    const ds = b.dataset;
    if (ds.rate) {
      const r = Number(ds.rate);
      player?.setRate(r);
      root.querySelectorAll('[data-rate]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.rate) === r)));
      app.setSetting('listenRate', r).catch(() => {});
    } else if (b.matches('[data-playclip]')) {
      if (!st.clip) return;
      st.dict.looping = false;
      seg(st.clip.start, st.clip.end);
    } else if (b.matches('[data-cc]')) {
      if (!st.cc.on && !ccAllowed()) {
        if (!confirm('Captions show the Japanese before you’ve tried the listening steps. Turn them on anyway?')) return;
        st.cc.spoilOk = true;
      }
      setCC(!st.cc.on);
    } else if (b.matches('[data-fullscreen]')) {
      toggleFullscreen();
    } else if (b.matches('[data-back5]')) {
      if (!player) return;
      player.seek(Math.max(st.clip?.start ?? 0, player.currentTime() - 5));
      player.play();
    } else if (b.matches('[data-next]')) {
      if (st.step === 5) { await finish(); return; }
      go(st.step + 1);
    } else if (b.matches('[data-prev]')) {
      go(st.step - 1);
    } else if (ds.mcq) {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const i = Number(ds.i);
      let right = false;
      if (ds.mcq === 'gist') { st.gist = i; right = i === st.clip.gist.answer; }
      else if (ds.mcq.startsWith('detail:')) { const k = Number(ds.mcq.slice(7)); st.detail[k] = i; right = i === st.clip.detail[k].answer; }
      sfx(right ? 'correct' : 'wrong');
      paint();
    } else if (b.matches('[data-gistopen]')) { st.gistOpen = true; paint(); }
    else if (b.matches('[data-playline]')) { const l = dictLine(); st.dict.looping = false; seg(...lineSpan(l)); paint(); }
    else if (b.matches('[data-loop]')) {
      const l = dictLine();
      st.dict.looping = !st.dict.looping;
      if (st.dict.looping) seg(...lineSpan(l), { loop: true }); else player?.stop();
      paint();
    } else if (b.matches('[data-dictcheck]')) { if (st.dict.looping) { st.dict.looping = false; player?.stop(); } await checkDictation(); }
    else if (b.matches('[data-dictgiveup]')) {
      const line = dictLine();
      st.dict.result = { correct: false, score: 0, missed: [{ expected: line.ja, got: '', kind: 'word', note: '' }], feedback: '' };
      st.dict.gaveUp = true;
      if (st.dict.firstScore == null) { st.dict.firstScore = 0; st.dict.firstMissed = [{ kind: 'word' }]; }
      paint();
    } else if (b.matches('[data-dictretry]')) { st.dict.result = null; st.dict.typed = ''; paint(); $('[data-dictinput]')?.focus(); }
    else if (ds.seekline != null) { const l = st.clip.lines[Number(ds.seekline)]; if (l) seg(...lineSpan(l)); }
    else if (ds.en != null) { const i = Number(ds.en); if (st.reveal.en.has(i)) st.reveal.en.delete(i); else st.reveal.en.add(i); paint(); }
    else if (b.matches('[data-readings]')) { st.reveal.readings = !st.reveal.readings; paint(); }
    else if (ds.word != null) {
      const wi = Number(ds.word), line = Number(ds.wline);
      st.reveal.word = st.reveal.word && st.reveal.word.wi === wi && st.reveal.word.line === line ? null : { wi, line };
      paint();
    } else if (ds.mineline != null) { await mineLine(Number(ds.mineline)); }
    else if (ds.addword != null) { await addWord(Number(ds.addword), ds.addline != null ? Number(ds.addline) : null); }
    else if (b.matches('[data-playshadow]')) { const l = shadowLine(); stopAllRepeats(); seg(...lineSpan(l)); }
    else if (b.matches('[data-shadowtype]')) { st.shadow.typing = true; paint(); $('[data-shadowinput]')?.focus(); }
    else if (b.matches('[data-shadowcheck]')) {
      const typed = String($('[data-shadowinput]')?.value || '').trim();
      st.shadow.typed = typed;
      if (!typed) return;
      let okm = false;
      try {
        const m = await loadListenAI();
        const r = m.localDictationMatch?.(typed, shadowLine());
        okm = r === true || r?.correct === true;
      } catch { okm = false; }
      st.shadow.result = { ok: okm };
      sfx(okm ? 'correct' : 'wrong');
      paint();
    } else if (b.matches('[data-finish]')) { await finish(); }
    else if (b.matches('[data-nextclip]')) { await nextClip(); }
    else if (b.matches('[data-retry]')) { st.autoNext = false; analyse(); }
    else if (b.matches('[data-longok]')) { st.longOk = true; st.error = null; analyse(); }
    else if (b.matches('[data-later]')) {
      const nw = L.nextWindow({ end: windowStart + L.WINDOW_SEC }, knownDur());
      if (!nw) { app.toast('That was the end of the video.'); return; }
      app.navigate(`#/listen/v/${encodeURIComponent(videoId)}/${nw.windowStart}`);
    } else if (b.matches('[data-cancel]')) { abort?.abort(); }
    else if (b.matches('[data-skipnext]')) {
      const { suggestClip } = L;
      const pick = suggestClip({ videos: lib.videos, channels: lib.channels, log: app.langListenLog(), level: app.settings.level,
        goals: app.settings.lessonGoals || [], skip: app.settings.listenSkip || [], exclude: [videoId], durations: app.settings.listenDurations });
      if (pick) app.navigate(`#/listen/v/${encodeURIComponent(pick.video.id)}/${Math.max(0, Math.floor(Number(pick.video.start) || 0))}`);
      else app.navigate('#/listen');
    }
  });
  // IME-safe: Enter (without Shift) checks the dictation, but never while composing.
  root.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return;
    if (ev.target.matches('[data-dictinput]')) { ev.preventDefault(); $('[data-dictcheck]')?.click(); }
    else if (ev.target.matches('[data-shadowinput]')) { ev.preventDefault(); $('[data-shadowcheck]')?.click(); }
  });
  root.addEventListener('input', (ev) => { if (ev.target.matches('[data-dictinput]')) st.dict.typed = ev.target.value; });
  offs.push(app.on('settings', ({ key } = {}) => { if (key === 'apiKey' && st.step === 0 && st.error?.code === 'no_key' && app.settings.apiKey) analyse(); }));
  const onOnline = () => { if (st.step === 0 && st.error?.code === 'offline') analyse(); };
  window.addEventListener('online', onOnline);

  paint();
  if (app.settings.apiKey && !(typeof navigator !== 'undefined' && navigator.onLine === false)) mountPlayer();
  else {
    // No key / offline: don't load the YouTube player at all (it can't do anything useful); explain instead.
    $('.lsn-player').hidden = true;
  }
  analyse();
  const onSay = () => { if (st.dict?.looping) { st.dict.looping = false; } player?.stop(); };
  document.addEventListener('say:start', onSay);
  const onKeyOrOnline = app.on('settings', ({ key } = {}) => { if (key === 'apiKey' && app.settings.apiKey && !player) { $('.lsn-player').hidden = false; mountPlayer(); } });
  offs.push(onKeyOrOnline);
  const onOnline2 = () => { if (!player && app.settings.apiKey) { $('.lsn-player').hidden = false; mountPlayer(); } };
  window.addEventListener('online', onOnline2);

  return () => {
    clearInterval(ccT);
    alive = false;
    abort?.abort();
    offs.forEach((f) => f());
    window.removeEventListener('online', onOnline);
    window.removeEventListener('online', onOnline2);
    document.removeEventListener('say:start', onSay);
    stopAllRepeats();
    host.destroy();
    player?.destroy();
  };
}
