// yt.js — tiny wrapper around the official YouTube IFrame Player API (聴解 Listening).
//
//   parseYouTubeUrl(text)                → { videoId, start } | null        (pure; node-testable)
//   loadYouTubeAPI()                     → Promise<YT>   (loads https://www.youtube.com/iframe_api once)
//   const p = createPlayer(el, { videoId, start, rate, onError, onState, onBlocked })
//     p.ready                → Promise (resolves when the player is ready; rejects on load failure)
//     p.playSegment(s, e, { loop }) → Promise (resolves when the segment ends or is stopped)
//     p.play() / p.pause() / p.stop() / p.seek(t) / p.setRate(r) / p.currentTime() / p.state()
//     p.destroy()
//
// The video is ALWAYS visible: we never hide, cover or shrink the player below 200×200 (YouTube's terms).
// Uses the youtube-nocookie.com host (privacy-enhanced mode), captions off by default (cc_load_policy 0) and
// annotations off (iv_load_policy 3). Segment playback = seekTo + polling getCurrentTime (100 ms) to stop at the end.

const API_URL = 'https://www.youtube.com/iframe_api';
import { activeLang } from './lang.js';
export const NOCOOKIE_HOST = 'https://www.youtube-nocookie.com';
const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** "1h2m3s" | "90" | "90s" | "1:30" → seconds (pure). */
export function parseTime(v) {
  const s = String(v ?? '').trim();
  if (!s) return 0;
  if (/^\d+(\.\d+)?s?$/.test(s)) return Math.floor(parseFloat(s));
  const hms = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (hms && (hms[1] || hms[2] || hms[3])) return (Number(hms[1]) || 0) * 3600 + (Number(hms[2]) || 0) * 60 + (Number(hms[3]) || 0);
  const col = s.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (col) return (Number(col[1]) || 0) * 3600 + Number(col[2]) * 60 + Number(col[3]);
  return 0;
}

/**
 * Pure. Accepts youtube.com/watch?v=, youtu.be/, /shorts/, /embed/, /live/, m./music./www./nocookie hosts, bare
 * 11-char ids, with t= / start= (seconds, 90s, 1m30s, 1:30) in the query or #t= hash. → { videoId, start } | null
 */
export function parseYouTubeUrl(input) {
  const text = String(input ?? '').trim();
  if (!text) return null;
  if (ID_RE.test(text)) return { videoId: text, start: 0 };
  let url;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  let id = '';
  if (host === 'youtu.be') id = url.pathname.split('/')[1] || '';
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch') id = url.searchParams.get('v') || '';
    else if (['shorts', 'embed', 'live', 'v', 'e'].includes(parts[0])) id = parts[1] || '';
    else if (!parts.length || parts[0] === 'attribution_link') id = url.searchParams.get('v') || '';
  } else return null;
  if (!ID_RE.test(id)) return null;
  const hashT = (url.hash.match(/[#&]t=([^&]+)/) || [])[1];
  const t = url.searchParams.get('t') || url.searchParams.get('start') || hashT || '';
  return { videoId: id, start: Math.max(0, parseTime(t)) };
}

/** Friendly message for a YouTube player error code. 101/150 = the owner doesn't allow embedding. */
export function ytErrorMessage(code) {
  switch (Number(code)) {
    case 2: return 'That doesn’t look like a valid YouTube video.';
    case 5: return 'This video can’t play in this browser.';
    case 100: return 'This video was removed or made private.';
    case 101: case 150: case 153: return 'The video’s owner doesn’t allow it to play inside other apps.';
    default: return `YouTube couldn’t play this video (error ${code}).`;
  }
}
export const isNotEmbeddable = (code) => [101, 150, 153].includes(Number(code));

let apiP = null;
/** Load the IFrame Player API once. Rejects (and allows a retry) if it can't load within `timeoutMs`. */
export function loadYouTubeAPI({ timeoutMs = 20000 } = {}) {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiP) return apiP;
  apiP = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    const timer = setTimeout(() => fail(new Error('YouTube’s player didn’t load. Check your connection.')), timeoutMs);
    function fail(e) { clearTimeout(timer); apiP = null; reject(Object.assign(e, { code: 'yt_load' })); }
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      try { if (typeof prev === 'function') prev(); } catch { /* someone else's callback */ }
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = API_URL;
    s.async = true;
    s.onerror = () => { s.remove(); fail(new Error('YouTube’s player couldn’t load. Check your connection.')); };
    document.head.appendChild(s);
  });
  return apiP;
}

export const RATES = [0.75, 1, 1.25];

/**
 * Create a player inside `container` (the container's child is replaced by the YouTube iframe).
 * Never throws synchronously; errors go to onError(code, message) and reject `ready` on load failure.
 */
export function createPlayer(container, { videoId, start = 0, rate = 1, onError, onState, onBlocked, fs = 1 } = {}) {
  let player = null, destroyed = false, poll = 0, seg = null, blockTimer = 0;
  let readyResolve, readyReject;
  const ready = new Promise((res, rej) => { readyResolve = res; readyReject = rej; });
  ready.catch(() => {});
  let lastState = -1;

  const slot = document.createElement('div');
  slot.className = 'yt-slot';
  container.replaceChildren(slot);

  loadYouTubeAPI().then((YT) => {
    if (destroyed) return;
    const origin = typeof location !== 'undefined' && /^https?:/.test(location.origin) ? location.origin : undefined;
    player = new YT.Player(slot, {
      host: NOCOOKIE_HOST,
      videoId,
      width: '100%',
      height: '100%',
      playerVars: {
        playsinline: 1, rel: 0, modestbranding: 1, cc_load_policy: 0, iv_load_policy: 3, controls: 1, fs: fs ? 1 : 0,
        start: Math.max(0, Math.floor(start)), enablejsapi: 1, hl: activeLang(), ...(origin ? { origin } : {}),
      },
      events: {
        onReady: () => {
          if (destroyed) return;
          try { player.setPlaybackRate(rate); } catch { /* */ }
          readyResolve(api);
        },
        onStateChange: (ev) => {
          lastState = ev?.data;
          if (lastState === 1 || lastState === 3) clearTimeout(blockTimer); // playing / buffering
          try { onState?.(lastState); } catch (e) { console.warn(e); }
        },
        onError: (ev) => {
          const code = ev?.data;
          stopPoll(true);
          try { onError?.(code, ytErrorMessage(code)); } catch (e) { console.warn(e); }
          readyReject(Object.assign(new Error(ytErrorMessage(code)), { code: 'yt', ytCode: code }));
        },
      },
    });
  }, (e) => {
    if (destroyed) return;
    try { onError?.('load', e.message); } catch { /* */ }
    readyReject(e);
  });

  function stopPoll(resolve = true) {
    clearInterval(poll); poll = 0;
    const s = seg; seg = null;
    if (s && resolve) s.done();
  }
  /** iOS needs one tap on the video itself before scripted play works: tell the view if nothing starts. */
  function watchBlocked() {
    clearTimeout(blockTimer);
    blockTimer = setTimeout(() => {
      if (!destroyed && lastState !== 1 && lastState !== 3) { try { onBlocked?.(); } catch { /* */ } }
    }, 2500);
  }
  const call = (fn, ...a) => { try { return player?.[fn]?.(...a); } catch (e) { console.warn('yt', fn, e); return undefined; } };

  const api = {
    ready,
    get player() { return player; },
    currentTime: () => Number(call('getCurrentTime')) || 0,
    state: () => lastState,
    play() { if (!player) return; call('playVideo'); watchBlocked(); },
    pause() { stopPoll(true); call('pauseVideo'); },
    stop() { stopPoll(true); call('pauseVideo'); },
    seek(t) { call('seekTo', Math.max(0, Number(t) || 0), true); },
    setRate(r) { call('setPlaybackRate', Number(r) || 1); },
    getRate: () => Number(call('getPlaybackRate')) || 1,
    /** Play [start, end) once (or looped until stop/pause/another segment). Resolves when it ends or is stopped. */
    playSegment(startT, endT, { loop = false, gapMs = 600 } = {}) {
      stopPoll(true);
      const s0 = Math.max(0, Number(startT) || 0), e0 = Math.max(s0 + 0.5, Number(endT) || s0 + 5);
      return new Promise((resolve) => {
        if (!player || destroyed) { resolve(); return; }
        seg = { done: resolve, loop };
        call('seekTo', s0, true);
        call('playVideo');
        watchBlocked();
        let waitingGap = false;
        poll = setInterval(() => {
          if (destroyed || !seg) { stopPoll(true); return; }
          if (waitingGap) return;
          const t = Number(call('getCurrentTime')) || 0;
          if (t >= e0 - 0.05) {
            if (seg.loop) {
              call('pauseVideo'); waitingGap = true;
              setTimeout(() => { if (!seg || destroyed) return; waitingGap = false; call('seekTo', s0, true); call('playVideo'); }, gapMs);
            } else { call('pauseVideo'); stopPoll(true); }
          }
        }, 100);
      });
    },
    get looping() { return !!seg?.loop; },
    destroy() {
      destroyed = true;
      stopPoll(true);
      clearTimeout(blockTimer);
      try { player?.destroy?.(); } catch { /* */ }
      player = null;
      readyReject(Object.assign(new Error('destroyed'), { code: 'destroyed' }));
    },
  };
  return api;
}
