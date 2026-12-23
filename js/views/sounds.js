// sounds.js — 音 Sounds (Learn hub): minimal-pair drills for the sounds English speakers mix up.
//   #/sounds          → sets ranked for you (diary pronunciation notes first, then weak / untried)
//   #/sounds/<id>     → one contrast set: how-to card → round 1 listen & pick (10) → round 2 say it (5, Gemini) → results
// Native audio: Wikimedia Commons / Lingua Libre recordings found at run time (js/pron.js), licence + author shown.
// Pitch sets use native recordings only (never a synthetic voice). Other sets fall back to the app voice, labelled "AI voice".
// Results: settings key pronStats (per-contrast accuracy), shown here and in Trends.
import { html, raw, localDateStr } from '../util.js';
import { speak, stopSpeaking, unlockTTS, isTTSAvailable } from '../tts.js';
import * as P from '../pron.js';
import { CONTRASTS, PAIRS, SOURCES, contrastById } from '../content/ja-pairs.js';
import { icons } from './icons.js';

let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const sfx = (name, app) => { try { SFX?.play(name, { app }); } catch { /* */ } };

const ICON = {
  play: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 11a7 7 0 0 1-14 0"/><path d="M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>',
};
const REC_MAX_SEC = 6, REC_MIN_SEC = 0.4;
const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** Simple pitch line (SVG): one dot per mora, hollow dot for the particle after the word. */
export function pitchSvg(word) {
  const p = P.pitchLevels(word.reading, word.accent);
  if (!p) return '';
  const step = 30, hi = 8, lo = 30, n = p.morae.length + 1;
  const W = step * n, H = 56;
  const pts = [...p.levels, p.particle].map((l, i) => [step / 2 + i * step, l === 'H' ? hi : lo]);
  const line = pts.slice(0, -1).map((q) => q.join(',')).join(' ');
  const tail = `${pts[n - 2].join(',')} ${pts[n - 1].join(',')}`;
  const dots = pts.map(([x, y], i) => (i < n - 1 ? `<circle cx="${x}" cy="${y}" r="4.5" class="snd-dot"/>` : `<circle cx="${x}" cy="${y}" r="4" class="snd-dot snd-dot-p"/>`)).join('');
  const labels = [...p.morae, 'が'].map((m, i) => `<text x="${step / 2 + i * step}" y="${H - 4}" text-anchor="middle" class="${i === n - 1 ? 'snd-pl' : ''}">${m}</text>`).join('');
  return `<svg class="snd-pitch" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${word.reading}: ${p.levels.join(' ')}, particle ${p.particle} (accent ${word.accent})"><polyline points="${line}" class="snd-line"/><polyline points="${tail}" class="snd-line snd-line-p"/>${dots}${labels}</svg>`;
}

function head(sub = '', back = '') {
  return html`<header class="page-head">${back ? html`<a class="back-btn" href="${back}" aria-label="Back">${raw(icons.back)}</a>` : ''}<div><p class="eyebrow">音 · Sounds${sub ? ` · ${sub}` : ''}</p><h1 lang="ja">音の練習</h1></div></header>`;
}
const pctClass = (v) => (v == null ? '' : v >= 85 ? 'good' : v >= 60 ? 'mid' : 'low');

/** css/sounds.css is listed in index.html; add it here too in case an older cached shell lacks it. */
function ensureCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href$="css/sounds.css"]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = './css/sounds.css';
  document.head.appendChild(l);
}

export async function render(root, app, param) {
  ensureCss();
  if (app.lang && app.lang() !== 'ja') {
    root.innerHTML = String(html`${head()}<section class="card"><p>Sound drills are for Japanese for now.</p></section>`);
    return undefined;
  }
  const id = String(param || '');
  if (id && contrastById(id)) return renderSet(root, app, id);
  return renderHome(root, app);
}

// ---------------------------------------------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------------------------------------------
function renderHome(root, app) {
  const picks = P.pickDrills({ entries: app.langEntries ? app.langEntries() : app.entries || [], stats: app.settings?.[P.PRON_STATS_KEY] });
  const top = picks.filter((p) => p.count > 0);
  root.innerHTML = String(html`${head('', '#/trends')}
    <p class="muted small snd-lead">Minimal pairs: two words that differ by one sound. Round 1 trains your ear, round 2 checks your mouth.
      Recordings come from volunteer native speakers (Wikimedia Commons / Lingua Libre) when available.</p>
    ${top.length ? html`<p class="small snd-hint">Your diary feedback mentioned <b>${top.map((t) => t.label.toLowerCase()).join(', ')}</b> recently — those are first.</p>` : ''}
    <ul class="snd-sets" data-sets>${picks.map((p) => html`<li><a class="snd-set" href="#/sounds/${p.id}" data-set="${p.id}">
      <span class="snd-set-ja" lang="ja">${p.ja}</span>
      <span class="snd-set-main"><b>${p.label}</b><span class="small muted">${p.reason}${p.words.length ? html` · <span lang="ja">${p.words.join('、')}</span>` : ''}</span></span>
      ${p.accuracy != null ? html`<span class="snd-pct ${pctClass(p.accuracy)}" aria-label="${p.accuracy}% recent accuracy">${p.accuracy}%</span>` : html`<span class="snd-pct new">New</span>`}
    </a></li>`)}</ul>`);
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// One contrast set
// ---------------------------------------------------------------------------------------------------------------
function renderSet(root, app, cid) {
  const c = contrastById(cid);
  const pairs = PAIRS[cid] || [];
  const byId = new Map(pairs.map((p) => [p.id, p]));
  const nativeOnly = c.voice === 'native-only';
  const st = {
    phase: 'intro', // intro | listen | listenDone | say | done
    lookup: isOffline() ? 'offline' : 'busy', progress: [0, pairs.length * 2],
    audio: {}, listen: [], li: 0, picks: [], say: [], si: 0, sayRes: [], rec: 'idle', recErr: '', level: 0, saved: false,
    sayAttempt: null, skipSay: '',
  };
  let alive = true;
  let player = null, playTok = 0;
  let ctrl = null, recTimer = 0, autoStop = 0, abort = null;
  const sfxKey = `sounds:${cid}`;
  if (!app.audio) app.loadAudio?.().catch(() => {});

  // ---------- audio ----------
  function stopPlay() {
    playTok++;
    if (player) { try { player.pause(); } catch { /* */ } player = null; }
    try { stopSpeaking(); } catch { /* */ }
  }
  /** Play one word of a pair (native recording if the pair has one, else the app voice unless native-only). */
  function play(pair, side) {
    stopPlay();
    const tok = playTok;
    const rec = st.audio[pair.id]?.[side];
    if (rec) {
      const a = new Audio(rec.url);
      a.preload = 'auto';
      player = a;
      a.play().catch((e) => { if (tok === playTok && alive) { console.warn('sounds: playback failed', e?.name || e); flash('Couldn’t play that recording — check your connection.'); } });
      return;
    }
    if (nativeOnly) return;
    try { unlockTTS(); } catch { /* */ }
    speak(pair[side].reading, { rate: 0.9 }).catch(() => {});
  }
  const sourceOf = (pair) => {
    const r = st.audio[pair.id];
    return r ? { native: true, label: `Native speaker · ${r.a.speaker}${r.sameSpeaker ? '' : ' & ' + r.b.speaker}` } : { native: false, label: 'AI voice' };
  };
  let flashMsg = '';
  function flash(msg) { flashMsg = msg; paint(); }

  // ---------- native lookup ----------
  if (st.lookup === 'busy') {
    abort = new AbortController();
    const ac = abort;
    P.findPairAudio(cid, { signal: ac.signal, onProgress: (d, t) => { st.progress = [d, t]; if (alive && st.phase === 'intro') paintLookup(); } })
      .then((m) => { if (!alive || ac.signal.aborted) return; st.audio = m; st.lookup = 'done'; paint(); })
      .catch((e) => { if (!alive) return; console.warn('sounds: lookup failed', e?.message || e); st.lookup = 'done'; paint(); });
  }

  // ---------- rounds ----------
  function startListen() {
    const usable = P.usableListenPairs(cid, st.audio, { ttsAvailable: isTTSAvailable() });
    st.listen = P.buildListenRound(usable);
    st.li = 0; st.picks = [];
    if (!st.listen.length) { startSay(); return; }
    st.phase = 'listen'; flashMsg = '';
    sfx('step', app);
    const it = st.listen[0];
    play(byId.get(it.pairId), it.side); // inside the tap
    paint();
  }
  function pick(side) {
    const it = st.listen[st.li];
    if (!it || st.picks[st.li]) return;
    const right = side === it.side;
    st.picks[st.li] = { side, right };
    sfx(right ? 'correct' : 'wrong', app);
    paint();
  }
  function nextListen() {
    if (st.li + 1 < st.listen.length) {
      st.li++;
      const it = st.listen[st.li];
      sfx('tap', app);
      play(byId.get(it.pairId), it.side);
      paint();
    } else {
      stopPlay();
      st.phase = 'listenDone';
      const r = st.picks.filter((x) => x?.right).length;
      sfx(r >= Math.ceil(st.listen.length * 0.8) ? 'complete' : 'step', app);
      paint();
    }
  }
  function startSay() {
    stopPlay();
    st.skipSay = !app.settings?.apiKey ? 'key' : (app.audio && !app.audio.isRecordingSupported?.()) ? 'mic' : isOffline() ? 'offline' : '';
    if (st.skipSay) { finish(); return; }
    st.say = P.buildSayRound(pairs); st.si = 0; st.sayRes = []; st.sayAttempt = null; st.rec = 'idle'; st.recErr = '';
    st.phase = 'say';
    sfx('step', app);
    paint();
  }
  function nextSay() {
    st.sayAttempt = null; st.recErr = ''; st.rec = 'idle';
    if (st.si + 1 < st.say.length) { st.si++; sfx('tap', app); paint(); } else finish();
  }
  async function finish() {
    stopPlay();
    st.phase = 'done';
    const listen = st.listen.length ? { right: st.picks.filter((x) => x?.right).length, total: st.picks.filter(Boolean).length } : null;
    const scored = st.sayRes.filter((x) => x && x.heard !== 'error');
    const say = scored.length ? { right: scored.filter((x) => x.right).length, total: scored.length } : null;
    st.result = { listen, say };
    if ((listen?.total || say?.total) && !st.saved) {
      st.saved = true;
      try { await app.setSetting(P.PRON_STATS_KEY, P.updateStats(app.settings?.[P.PRON_STATS_KEY], cid, { listen, say, date: localDateStr() })); } catch (e) {
        console.warn('sounds: could not save results', e?.message || e);
        app.toast?.('Couldn’t save these results on this device.', { kind: 'error' });
      }
      sfx('complete', app);
      import('../decor.js').then((d) => d.stamp(null, 'done', { app, delay: 420 })).catch(() => {}); // 済 seal
    }
    if (alive) paint();
  }

  // ---------- recording (round 2) ----------
  function onLevel(l) {
    st.level = st.level * 0.6 + Math.max(0, Math.min(1, Number(l) || 0)) * 0.4;
    const bar = root.querySelector('[data-lvl]');
    if (bar) bar.style.transform = `scaleX(${Math.max(0.04, st.level)})`;
  }
  function startRec() {
    st.recErr = '';
    if (app.isRecording) { st.recErr = 'Stop the other recording first.'; paint(); return; }
    const audio = app.audio;
    if (!audio) { st.recErr = 'Loading the recorder… tap again in a second.'; app.loadAudio?.().then(() => alive && paint(), () => {}); paint(); return; }
    if (!audio.isRecordingSupported?.()) { st.recErr = 'Recording isn’t supported in this browser.'; paint(); return; }
    stopPlay();
    st.rec = 'starting'; paint();
    sfx('recStart', app); SFX?.setRecording?.(true, sfxKey);
    let p;
    try { p = audio.startRecording({ onLevel }); } catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    p.then((c) => {
      if (!alive || st.rec !== 'starting') { try { c.cancel(); } catch { /* */ } SFX?.setRecording?.(false, sfxKey); return; }
      ctrl = c; st.rec = 'recording'; st.level = 0; paint();
      const t0 = Date.now();
      recTimer = setInterval(() => { const tm = root.querySelector('[data-rectime]'); if (tm) tm.textContent = `${((Date.now() - t0) / 1000).toFixed(1)}s`; }, 200);
      autoStop = setTimeout(() => { if (ctrl === c) stopRec(); }, REC_MAX_SEC * 1000);
    }).catch((e) => {
      SFX?.setRecording?.(false, sfxKey);
      st.rec = 'idle';
      if (!alive) return;
      st.recErr = e?.code === 'permission' ? 'Microphone access is blocked — allow it in your browser’s site settings.' : 'Couldn’t start the microphone.';
      paint();
    });
  }
  function endTimers() { clearInterval(recTimer); clearTimeout(autoStop); recTimer = 0; autoStop = 0; }
  async function stopRec() {
    if (!ctrl) return;
    const c = ctrl; ctrl = null; endTimers();
    st.rec = 'checking'; paint();
    let rec;
    try { rec = await c.stop(); } catch (e) { SFX?.setRecording?.(false, sfxKey); st.rec = 'idle'; st.recErr = 'Recording failed — try again.'; if (alive) paint(); return; }
    SFX?.setRecording?.(false, sfxKey); sfx('recStop', app);
    if (!alive) return;
    if (!rec?.blob?.size || (rec.durationSec || 0) < REC_MIN_SEC) { st.rec = 'idle'; st.recErr = 'Too short — tap Record, say the word, then tap Done.'; paint(); return; }
    let wav;
    try { const pcm = await app.audio.blobToMonoPCM(rec.blob, 16000); wav = app.audio.encodeWav(pcm.samples, pcm.sampleRate); } catch {
      st.rec = 'idle'; st.recErr = 'Couldn’t read that recording on this device — try again.'; if (alive) paint(); return;
    }
    const it = st.say[st.si], pair = byId.get(it.pairId);
    const ac = new AbortController(); abort = ac;
    try {
      const r = await P.checkPairSaid({ apiKey: app.settings.apiKey, model: app.settings.model, wavBlob: wav, target: pair[it.side], other: pair[P.otherSide(it.side)], contrast: cid, signal: ac.signal });
      if (!alive || abort !== ac) return;
      abort = null;
      const right = r.heard === 'target';
      st.sayAttempt = r;
      if (!st.sayRes[st.si]) st.sayRes[st.si] = { heard: r.heard, right }; // first attempt counts
      st.rec = 'idle';
      sfx(right ? 'correct' : r.heard === 'other' ? 'wrong' : 'close', app);
      paint();
    } catch (e) {
      if (!alive || abort !== ac) return;
      abort = null; st.rec = 'idle';
      if (e?.code === 'aborted') { paint(); return; }
      st.recErr = e?.code === 'rate_limit' ? 'Gemini’s free limit was reached — try later, or finish with Skip.'
        : e?.code === 'auth' ? 'Gemini rejected the API key — check it in Settings.'
          : e?.code === 'network' ? 'Couldn’t reach Gemini — check your connection and try again.'
            : 'Couldn’t check that — try again.';
      paint();
    }
  }
  function cancelRec() {
    endTimers();
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; }
    SFX?.setRecording?.(false, sfxKey);
    if (st.rec === 'recording' || st.rec === 'starting') st.rec = 'idle';
  }

  // ---------- painting ----------
  const wordBlock = (w, { showPitch = nativeOnly } = {}) => html`<span class="snd-word"><b lang="ja">${w.word}</b>${w.word !== w.reading ? html`<span class="snd-read" lang="ja">${w.reading}</span>` : ''}
    <span class="snd-mean small muted">${w.meaning}</span>${showPitch && Number.isInteger(w.accent) ? html`<span class="snd-pitchwrap">${raw(pitchSvg(w))}<span class="small muted">accent ${w.accent}</span></span>` : ''}
    ${!nativeOnly ? html`<span class="snd-mora small muted">${P.moraSplit(w.reading).join('・')} (${P.moraSplit(w.reading).length})</span>` : ''}</span>`;

  function explainCard(open = true) {
    const e = c.explain;
    return html`<section class="card snd-explain"><details ${open ? raw('open') : ''}><summary class="card-title">How to hear it · how to say it</summary>
      <p><b>Hear:</b> ${e.hear}</p><p><b>Say:</b> ${e.make}</p>${e.tip ? html`<p class="tip small">${e.tip}</p>` : ''}
      ${nativeOnly && pairs[0] ? html`<div class="snd-pitch-demo">${[pairs[0].a, pairs[0].b].map((w) => html`<div>${wordBlock(w, { showPitch: true })}</div>`)}</div>
        <p class="small muted">Dots are beats (mora); the hollow dot is a particle like が after the word. Standard Tokyo accent.</p>` : ''}
    </details></section>`;
  }

  function attributionBlock() {
    const list = P.attributions(st.audio);
    if (!list.length) return '';
    return html`<section class="card snd-attr" data-attr><p class="small"><b>Native recordings</b> — Wikimedia Commons / Lingua Libre, used under their licences:</p>
      <ul class="small">${list.map((r) => html`<li><a href="${r.page}" target="_blank" rel="noopener">${r.title.replace(/^File:/, '')}</a> by ${r.author} · ${r.licenceUrl ? html`<a href="${r.licenceUrl}" target="_blank" rel="noopener">${r.licence}</a>` : r.licence}</li>`)}</ul></section>`;
  }

  function paintLookup() {
    const el = root.querySelector('[data-lookup]');
    if (el) el.textContent = `Looking for native recordings… ${st.progress[0]}/${st.progress[1]}`;
  }

  function introHtml() {
    const nNative = Object.keys(st.audio).length;
    const usable = st.lookup === 'done' || st.lookup === 'offline' ? P.usableListenPairs(cid, st.audio, { ttsAvailable: isTTSAvailable() }) : [];
    const ready = st.lookup !== 'busy';
    const status = st.lookup === 'busy' ? html`<p class="small muted" data-lookup aria-live="polite">Looking for native recordings… ${st.progress[0]}/${st.progress[1]}</p>`
      : st.lookup === 'offline' ? html`<p class="small muted">You’re offline — ${nativeOnly ? 'pitch listening needs native recordings, so round 1 is unavailable' : 'round 1 will use the AI voice'}.</p>`
        : html`<p class="small muted" data-native-count>${nNative ? `${nNative} of ${pairs.length} pairs have native recordings` : 'No native recordings found for this set'}${!nativeOnly && nNative < pairs.length ? ' — the rest use the AI voice' : ''}.</p>`;
    const noListen = ready && !usable.length;
    return html`${head(c.label, '#/sounds')}
      ${explainCard(true)}
      <section class="card snd-pairs"><h2 class="card-title">The pairs <span class="muted" lang="ja">${c.ja}</span></h2>
        <ul class="snd-pairlist">${pairs.map((p) => html`<li data-pair="${p.id}">
          ${['a', 'b'].map((sd) => html`<div class="snd-cell"><button type="button" class="snd-hear" data-hear="${p.id}:${sd}" ${!st.audio[p.id] && (nativeOnly || !isTTSAvailable()) ? raw('disabled') : ''} aria-label="Play ${p[sd].word}">${raw(ICON.play)}</button>${wordBlock(p[sd])}</div>`)}
          ${st.audio[p.id] || p.note || (!nativeOnly && ready) ? html`<p class="small muted snd-note">${st.audio[p.id] ? html`<span class="tag snd-native">native</span> ` : !nativeOnly && ready ? html`<span class="tag snd-ai">AI voice</span> ` : ''}${p.note || ''}</p>` : ''}</li>`)}</ul>
        ${status}
      </section>
      ${noListen ? html`<p class="card small snd-warn">${nativeOnly ? 'No native recordings were found for these pitch pairs, so there’s no listening round (a synthetic voice could put the accent in the wrong place). You can still do round 2.' : 'No voice is available for listening in this browser. You can still do round 2.'}</p>` : ''}
      <div class="btn-row"><button type="button" class="btn btn-primary" data-start ${ready ? '' : raw('disabled')}>${noListen ? 'Start round 2 · Say it' : 'Start · Listen & pick'}</button></div>
      ${attributionBlock()}`;
  }

  function listenHtml() {
    const it = st.listen[st.li], pair = byId.get(it.pairId), done = st.picks[st.li];
    const src = sourceOf(pair);
    const right = st.picks.filter((x) => x?.right).length;
    return html`${head(c.label, '#/sounds')}
      <section class="card snd-q" data-round="listen">
        <p class="eyebrow">Round 1 · Listen & pick · <span data-qn>${st.li + 1}/${st.listen.length}</span> · ${right} right</p>
        <div class="snd-playrow"><button type="button" class="btn btn-secondary" data-replay>${raw(ICON.play)} Play again</button>
          <span class="${src.native ? 'snd-src' : 'tag snd-ai'}" data-src>${src.label}</span></div>
        <p class="snd-ask">Which did you hear?</p>
        <div class="snd-opts">${['a', 'b'].map((s) => {
          const cls = !done ? '' : s === it.side ? 'ok' : s === done.side ? 'bad' : 'dim';
          return html`<button type="button" class="snd-opt ${cls}" data-pick="${s}" ${done ? raw('aria-disabled="true"') : ''}>${wordBlock(pair[s])}</button>`;
        })}</div>
        ${done ? html`<div class="snd-fb ${done.right ? 'ok' : 'bad'}" role="status"><p><b>${done.right ? '✓ Right' : '✗ Not quite'}</b> — it was <b lang="ja">${pair[it.side].word}</b>（${pair[it.side].reading}）.</p>
          <div class="btn-row snd-compare"><button type="button" class="btn btn-ghost btn-small" data-hear="${pair.id}:a">${raw(ICON.play)} <span lang="ja">${pair.a.word}</span></button>
            <button type="button" class="btn btn-ghost btn-small" data-hear="${pair.id}:b">${raw(ICON.play)} <span lang="ja">${pair.b.word}</span></button></div>
          <button type="button" class="btn btn-primary btn-wide" data-next>${st.li + 1 < st.listen.length ? 'Next' : 'See round 1 score'}</button></div>` : ''}
        ${flashMsg ? html`<p class="small snd-warn" role="alert">${flashMsg}</p>` : ''}
      </section>`;
  }

  function listenDoneHtml() {
    const r = st.picks.filter((x) => x?.right).length, t = st.listen.length;
    const missed = st.listen.map((it, i) => ({ it, p: st.picks[i] })).filter((x) => !x.p?.right);
    return html`${head(c.label, '#/sounds')}
      <section class="card snd-score" data-listen-score><p class="eyebrow">Round 1 done</p>
        <p class="snd-big"><b>${r}</b>/${t}</p>
        ${missed.length ? html`<p class="small">Missed: ${missed.map(({ it }) => { const p = byId.get(it.pairId); return html`<span class="chip" lang="ja">${p[it.side].word}</span>`; })}</p>` : html`<p class="small">Perfect ear on this set.</p>`}
        <div class="btn-row"><button type="button" class="btn btn-primary" data-say-start>Round 2 · Say it</button>
          <button type="button" class="btn btn-ghost" data-finish>Finish here</button></div>
        <p class="small muted">Round 2 records you saying one word at a time; Gemini judges which word it heard (needs your key).</p>
      </section>${attributionBlock()}`;
  }

  function sayHtml() {
    const it = st.say[st.si], pair = byId.get(it.pairId), w = pair[it.side], o = pair[P.otherSide(it.side)];
    const a = st.sayAttempt;
    const hasModel = !!st.audio[pair.id] || (!nativeOnly && isTTSAvailable());
    const rec = st.rec;
    const verdict = a ? (a.heard === 'target' ? ['ok', '✓', `Sounded like ${w.word}`] : a.heard === 'other' ? ['bad', '✗', `Sounded like ${o.word}`] : ['mid', '?', 'Couldn’t tell']) : null;
    return html`${head(c.label, '#/sounds')}
      <section class="card snd-q" data-round="say">
        <p class="eyebrow">Round 2 · Say it · <span data-qn>${st.si + 1}/${st.say.length}</span></p>
        <p class="snd-ask">Say this word:</p>
        <div class="snd-target">${wordBlock(w, { showPitch: true })}</div>
        <p class="small muted">Not: <span lang="ja">${o.word}（${o.reading}）</span> ${o.meaning}</p>
        <div class="snd-recrow">
          <button type="button" class="btn ${rec === 'recording' ? 'btn-danger' : 'btn-primary'} snd-rec" data-rec ${rec === 'starting' || rec === 'checking' ? raw('disabled') : ''} aria-pressed="${rec === 'recording'}">
            ${raw(rec === 'recording' ? ICON.stop : ICON.mic)} ${rec === 'recording' ? 'Done' : a ? 'Try again' : 'Record'}</button>
          ${rec === 'recording' ? html`<span class="snd-meter" aria-hidden="true"><i data-lvl></i></span><span class="small muted" data-rectime>0.0s</span>` : ''}
          ${rec === 'checking' ? html`<span class="small muted" aria-live="polite">Checking…</span>` : rec === 'starting' ? html`<span class="small muted">Starting mic…</span>` : ''}
        </div>
        ${st.recErr ? html`<p class="small snd-warn" role="alert">${st.recErr}${/key/.test(st.recErr) ? html` <a href="#/settings">Settings</a>` : ''}</p>` : ''}
        ${verdict ? html`<div class="snd-fb ${verdict[0]}" role="status" data-verdict="${a.heard}"><p><b>${verdict[1]} ${verdict[2]}</b>${a.transcript ? html` <span class="small muted">(heard 「${a.transcript}」)</span>` : ''}</p>
          ${a.note ? html`<p class="small">${a.note}</p>` : ''}
          <p class="small muted">AI judgement from Gemini — it can be wrong, especially for pitch.${st.sayRes[st.si] && st.sayRes[st.si].heard !== a.heard ? ' Your first try is the one that counts.' : ''}</p></div>` : ''}
        <div class="btn-row">
          ${hasModel ? html`<button type="button" class="btn btn-ghost btn-small" data-hear="${pair.id}:${it.side}">${raw(ICON.play)} Hear it${st.audio[pair.id] ? '' : ' (AI voice)'}</button>` : ''}
          <button type="button" class="btn ${a ? 'btn-primary' : 'btn-ghost'} btn-small" data-say-next ${rec === 'recording' || rec === 'checking' ? raw('disabled') : ''}>${a ? (st.si + 1 < st.say.length ? 'Next' : 'Finish') : 'Skip'}</button>
        </div>
      </section>`;
  }

  function doneHtml() {
    const r = st.result || {};
    const sum = P.statsSummary(app.settings?.[P.PRON_STATS_KEY])[cid];
    const skip = { key: html`Round 2 needs a Gemini key — <a href="#/settings">add it in Settings</a>.`, mic: 'Round 2 needs a microphone, which isn’t available here.', offline: 'Round 2 needs internet (Gemini judges your recording).' }[st.skipSay];
    const sayList = st.say.map((it, i) => ({ it, r: st.sayRes[i] })).filter((x) => x.r);
    return html`${head(c.label, '#/sounds')}
      <section class="card snd-score" data-results><p class="eyebrow">Results · ${c.label}</p>
        <div class="snd-stats">
          ${r.listen ? html`<div><b>${r.listen.right}/${r.listen.total}</b><span class="small muted">listening</span></div>` : ''}
          ${r.say ? html`<div><b>${r.say.right}/${r.say.total}</b><span class="small muted">saying (AI-judged)</span></div>` : ''}
          ${sum?.accuracy != null ? html`<div><b>${sum.accuracy}%</b><span class="small muted">last 5 sessions</span></div>` : ''}
        </div>
        ${!r.listen && !r.say ? html`<p class="small muted">Nothing to score this time.</p>` : ''}
        ${skip ? html`<p class="small snd-warn">${skip}</p>` : ''}
        ${sayList.length ? html`<ul class="snd-saylist small">${sayList.map(({ it, r: x }) => { const p = byId.get(it.pairId); return html`<li><span class="snd-mark ${x.right ? 'ok' : x.heard === 'other' ? 'bad' : 'mid'}">${x.right ? '✓' : x.heard === 'other' ? '✗' : '?'}</span> <span lang="ja">${p[it.side].word}</span>${x.heard === 'other' ? html` → sounded like <span lang="ja">${p[P.otherSide(it.side)].word}</span>` : x.heard === 'unclear' ? ' → unclear' : ''}</li>`; })}</ul>` : ''}
        <div class="btn-row"><button type="button" class="btn btn-primary" data-again>Practise again</button><a class="btn btn-ghost" href="#/sounds">Other sounds</a></div>
      </section>${explainCard(false)}${attributionBlock()}`;
  }

  function paint() {
    if (!alive) return;
    const body = { intro: introHtml, listen: listenHtml, listenDone: listenDoneHtml, say: sayHtml, done: doneHtml }[st.phase]();
    root.innerHTML = String(body);
  }

  // ---------- events ----------
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button, a');
    if (!b || !root.contains(b)) return;
    if (b.matches('[data-hear]')) {
      const [pid, side] = b.dataset.hear.split(':');
      const pair = byId.get(pid);
      if (pair) play(pair, side);
      return;
    }
    if (b.matches('[data-start]')) { flashMsg = ''; const usable = P.usableListenPairs(cid, st.audio, { ttsAvailable: isTTSAvailable() }); if (usable.length) startListen(); else startSay(); return; }
    if (b.matches('[data-replay]')) { const it = st.listen[st.li]; play(byId.get(it.pairId), it.side); return; }
    if (b.matches('[data-pick]')) { pick(b.dataset.pick); return; }
    if (b.matches('[data-next]')) { nextListen(); return; }
    if (b.matches('[data-say-start]')) { startSay(); return; }
    if (b.matches('[data-finish]')) { finish(); return; }
    if (b.matches('[data-rec]')) { if (st.rec === 'recording') stopRec(); else if (st.rec === 'idle') startRec(); return; }
    if (b.matches('[data-say-next]')) { if (st.rec === 'recording' || st.rec === 'checking') return; nextSay(); return; }
    if (b.matches('[data-again]')) { Object.assign(st, { phase: 'intro', listen: [], picks: [], say: [], sayRes: [], sayAttempt: null, saved: false, skipSay: '', result: null }); paint(); }
  });

  paint();
  return () => {
    alive = false;
    abort?.abort(); abort = null;
    cancelRec();
    stopPlay();
  };
}

export { CONTRASTS, SOURCES };
