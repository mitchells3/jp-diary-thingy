// review.js — SRS flashcards (SM-2-lite in srs.js) + browse/delete.
import { html, raw, formatDateShort, localDateStr } from '../util.js';
import { review, dueCards, previewIntervals, GRADES, listenText } from '../srs.js';
import { speak, stopSpeaking, unlockTTS } from '../tts.js';
import { icons } from './icons.js';
import { emptyState } from './common.js';
import { reviewBatch, REVIEW_BATCH } from '../guide.js';
import { reviewableCards, isInAnki, ankiReviewOn, cardSpeech, quietOn, reviewRoundToday } from '../daily.js';
import { handsFreeQueue, createHandsFree, timerWait, speakEnglish, hasEnglishVoice, clampGap, cardScript, GAP_MIN, GAP_MAX } from '../handsfree.js';

// Sound effects (lazy; silent if js/sfx.js can't load).
let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const GRADE_SFX = { again: 'wrong', hard: 'close', good: 'correct', easy: 'correct' };
const PLAY_SVG = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"></path></svg>';

const KIND_LABEL = { correction: 'correction', vocab: 'vocab', pronunciation: 'pronunciation', pitch: 'pitch accent', grammar: 'grammar', listen: 'listening' };
const GRADE_LABEL = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

/** Link back to where a card came from: a diary entry or a 練習 session (or nothing if it was deleted). */
function sourceLink(card, app) {
  const id = card.sourceEntryId;
  if (!id) return '';
  if (String(id).startsWith('lesson:')) { // v4: 授業 lesson cards (grammar point / word)
    const lid = String(id).slice(7);
    return html`<a class="small" href="#/lessons">From a ${lid.includes('.v.') ? 'words lesson' : 'grammar lesson'} →</a>`;
  }
  if (String(id).startsWith('song:')) return html`<a class="small" href="#/listen/songs/${encodeURIComponent(String(id).slice(5))}">From a song →</a>`;
  if (String(id).startsWith('pic:')) return html`<a class="small" href="#/listen/pictures/${encodeURIComponent(String(id).slice(4))}">From picture talk →</a>`;
  if (String(id).startsWith('read:')) return html`<a class="small" href="#/listen/read/${encodeURIComponent(String(id).slice(5))}">From a read →</a>`;
  if (String(id).startsWith('listen:')) {
    const vid = String(id).slice(7).split(':');
    return html`<a class="small" href="#/listen/v/${encodeURIComponent(vid[0] || '')}/${encodeURIComponent(vid[1] || '0')}">From a listening clip →</a>`;
  }
  if (String(id).startsWith('s-')) {
    const ses = app.sessions?.find((x) => x.id === id);
    return ses ? html`<a class="small" href="#/practice/${encodeURIComponent(id)}">From practice: <span lang="ja">${ses.scenario?.titleJa || ''}</span> →</a>`
      : html`<span class="small muted">From a practice session</span>`;
  }
  return html`<a class="small" href="#/entry/${encodeURIComponent(id)}">From your entry →</a>`;
}

export async function render(root, app, param) {
  if (String(param || '') === 'natural') return (await import('./card-natural.js')).render(root, app);
  let mode = 'home';
  // v8 "Review in Anki": cards already in Anki are left to Anki (they still show in Browse, tagged "in Anki")
  const revCards = () => (app.reviewCards ? app.reviewCards() : reviewableCards(app.langCards(), app.settings));
  const hint = () => (quietOn(app.settings) ? 'Think it, then tap' : 'Say it out loud, then tap to check');
  const sayBtn = (side, label) => html`<button type="button" class="icon-btn fc-say" data-say="${side}" aria-label="${label}">${raw(PLAY_SVG)}</button>`;
  let queue = [], current = null, flipped = false, done = 0, filter = '';
  const offs = [];

  const ROUND = () => reviewRoundToday(app.settings); // v8 time box: 10 on a 5-minute day, 20 on 15, else 25
  function home() {
    const REVIEW_BATCH = ROUND();
    const cards = revCards();
    const hearN = handsFreeQueue(dueCards(cards), { english: hasEnglishVoice(), round: 9999 }).length;
    const due = dueCards(cards);
    const total = app.langCards().length;
    const inAnki = ankiReviewOn(app.settings) ? app.langCards().filter(isInAnki).length : 0;
    const next = cards.filter((c) => c.due > Date.now()).sort((a, b) => a.due - b.due)[0];
    return html`
      <header class="page-head"><div><p class="eyebrow">Review</p><h1 lang="ja">復習</h1></div></header>
      <section class="card review-home">
        <p class="due-num">${due.length}</p>
        <p class="due-label">${due.length === 1 ? 'card due' : 'cards due'}</p>
        ${due.length > REVIEW_BATCH ? html`<button class="btn btn-primary btn-wide" data-start>Review ${REVIEW_BATCH} now</button>
            <p class="small muted rv-backlog">A backlog is easier in rounds: cards you’ve learned before come first, new ones after. Do another round whenever you like.</p>
            <button class="btn btn-ghost btn-small" data-startall>Review all ${due.length}</button>`
          : due.length ? html`<button class="btn btn-primary btn-wide" data-start>Start review</button>`
          : html`<p class="muted">${total ? `All caught up! Next card ${next ? formatDateShort(localDateStr(new Date(next.due))) : 'later'}.` : 'Cards are created automatically from your corrections and feedback.'}</p>`}
        ${due.length ? html`<div class="rv-hf-row">${hearN ? html`<button type="button" class="btn btn-secondary btn-wide rv-hf-btn" data-handsfree>
            <span aria-hidden="true">🎧</span> Hands-free <span class="small muted">· ${hearN === due.length ? 'voice reads every card' : `${hearN} of ${due.length} work by ear`}</span></button>`
          : html`<p class="small muted" data-nohf>Hands-free needs cards with Japanese to listen to — these ${due.length === 1 ? 'one is' : 'are'} read-only.</p>`}</div>` : ''}
        ${inAnki ? html`<p class="small muted rv-anki" data-rvanki>${inAnki} card${inAnki === 1 ? ' is' : 's are'} reviewed in Anki, so ${inAnki === 1 ? 'it’s' : 'they’re'} not counted here. <a href="#/settings" data-ankiset>Change</a></p>` : ''}
      </section>
      <section>
        <div class="section-row"><h2 class="section-title">All cards (${total})</h2>${total ? html`<button class="btn btn-ghost btn-small" data-browse>Browse</button>` : ''}</div>
        ${total ? '' : emptyState('No cards yet', 'Record an entry with a Gemini key set to get your first cards.')}
      </section>
      ${total ? html`<section class="card nat-cta"><div><b>Sound natural?</b>
        <p class="small muted">Check your cards for phrases a native speaker wouldn’t really say, and fix them before they stick.</p></div>
        <a class="btn btn-secondary btn-small" href="#/review/natural">Check cards</a></section>` : ''}`;
  }

  function session() {
    const REVIEW_BATCH = ROUND();
    if (!current) {
      const left = dueCards(revCards()).length;
      return html`<header class="page-head"><div><p class="eyebrow">Review</p><h1 lang="ja">おつかれさま！</h1></div></header>
        <section class="card review-home"><p class="due-num">${done}</p><p class="due-label">reviewed</p>
        ${left ? html`<p class="muted rv-left" data-left>${left} more ${left === 1 ? 'card is' : 'cards are'} due. Stopping here is fine — they’ll wait.</p>
          <button class="btn btn-secondary btn-wide" data-start>Another ${Math.min(left, REVIEW_BATCH)}</button>` : ''}
        <button class="btn ${left ? 'btn-ghost' : 'btn-primary'} btn-wide" data-home>Done for now</button></section>`;
    }
    const iv = previewIntervals(current);
    if (current.kind === 'listen') return listenCard(iv);
    const sp = cardSpeech(current);
    return html`
      <header class="page-head"><button class="back-btn" data-home aria-label="End review">${raw(icons.back)}</button>
        <div class="grow"><p class="eyebrow">${queue.length + 1} left</p><h1 lang="ja">復習</h1></div></header>
      <section class="flashcard ${flipped ? 'flipped' : ''}" data-flip tabindex="0" role="button" aria-label="${flipped ? 'Card answer' : 'Tap to show answer'}">
        <span class="tag tag-${current.kind}">${KIND_LABEL[current.kind] || current.kind}</span>
        <div class="fc-side"><p class="fc-front" lang="ja">${current.front}</p>${sp.front ? sayBtn('front', 'Play the front') : ''}</div>
        ${clipBtn()}
        ${flipped ? html`<hr><div class="fc-side"><p class="fc-back" lang="ja">${current.back}</p>${sp.back ? sayBtn('back', 'Play the answer') : ''}</div>${current.note ? html`<p class="fc-note">${current.note}</p>` : ''}
          ${sourceLink(current, app)}`
          : html`<p class="muted fc-hint">${hint()}</p>`}
      </section>
      ${flipped ? html`<div class="grades">${GRADES.map((g) => html`<button class="grade grade-${g}" data-grade="${g}"><b>${GRADE_LABEL[g]}</b><small>${iv[g]}</small></button>`)}</div>`
        : html`<button class="btn btn-primary btn-wide" data-show>Show answer</button>`}`;
  }

  /** 'listen' card: the front only has a play button — the Japanese appears on the back with the English. */
  function listenCard(iv) {
    const sub = String(current.front || '').split('\n').slice(1).join(' ').trim();
    const [ja, ...en] = String(current.back || '').split('\n');
    return html`
      <header class="page-head"><button class="back-btn" data-home aria-label="End review">${raw(icons.back)}</button>
        <div class="grow"><p class="eyebrow">${queue.length + 1} left</p><h1 lang="ja">復習</h1></div></header>
      <section class="flashcard fc-listen ${flipped ? 'flipped' : ''}">
        <span class="tag tag-listen">${KIND_LABEL.listen}</span>
        <button type="button" class="fc-play" data-listen aria-label="Play the sentence">${raw(PLAY_SVG)}</button>
        <p class="fc-front">Listen — what does it mean?</p>
        ${clipBtn()}
        ${sub ? html`<p class="small muted">${sub}</p>` : ''}
        ${flipped ? html`<hr><div class="fc-side"><p class="fc-back" lang="ja">${ja}</p>${sayBtn('back', 'Play the sentence again')}</div>${en.length ? html`<p class="fc-en">${en.join(' ')}</p>` : ''}
          ${current.note ? html`<p class="fc-note">${current.note}</p>` : ''}${sourceLink(current, app)}`
          : html`<p class="muted fc-hint">Play it (again if you need), think of the meaning, then check</p>`}
      </section>
      ${flipped ? html`<div class="grades">${GRADES.map((g) => html`<button class="grade grade-${g}" data-grade="${g}"><b>${GRADE_LABEL[g]}</b><small>${iv[g]}</small></button>`)}</div>`
        : html`<button class="btn btn-primary btn-wide" data-show>Show answer</button>`}`;
  }
  // ---------- v8: replay a mined clip line (card.clip = { videoId, start, end, t?, lineEnd? }) in a small YouTube player ----------
  let ytPlayer = null, ytFor = null;
  function clipBtn() {
    if (!current?.clip?.videoId) return '';
    return html`<div class="rv-clip-wrap"><button type="button" class="btn btn-ghost btn-small rv-clip-btn" data-clip>${raw(PLAY_SVG)} ${navigator.onLine === false ? 'Hear the line (offline: device voice)' : 'Original clip'}</button>
      <div class="rv-clip" data-clipbox hidden></div></div>`;
  }
  function clipSegment(clip) {
    const s0 = Number.isFinite(Number(clip.t)) ? Number(clip.t) : Number(clip.start) || 0;
    let e0 = Number(clip.lineEnd) || (Number.isFinite(Number(clip.t)) ? Number(clip.t) + 5 : Number(clip.end) || 0);
    if (!(e0 > s0)) e0 = s0 + 6;
    return [Math.max(0, s0 - 0.3), Math.min(e0 + 0.4, s0 + 20)];
  }
  function dropPlayer() { try { ytPlayer?.destroy(); } catch { /* */ } ytPlayer = null; ytFor = null; }
  async function playClip() {
    const c = current;
    if (!c?.clip?.videoId) return;
    if (navigator.onLine === false) { try { unlockTTS(); } catch { /* */ } speak(listenText(c), { rate: Number(app.settings.ttsRate) || 0.95 }); return; }
    stopSpeaking();
    const box = root.querySelector('[data-clipbox]');
    if (!box) return;
    box.hidden = false;
    const [s0, e0] = clipSegment(c.clip);
    try {
      const yt = await import('../yt.js');
      if (!ytPlayer || ytFor !== c.id || !box.contains(box.firstChild)) {
        dropPlayer();
        ytFor = c.id;
        ytPlayer = yt.createPlayer(box, { videoId: c.clip.videoId, start: Math.floor(s0), rate: 1,
          onError: () => { if (current?.id === c.id) { box.hidden = true; dropPlayer(); app.toast('The clip won’t play here — playing the line with the voice instead.'); speak(listenText(c), { rate: Number(app.settings.ttsRate) || 0.95 }); } },
          onBlocked: () => app.toast('Tap the video once to let it play.') });
        await ytPlayer.ready;
      }
      if (current?.id !== c.id || !ytPlayer) return;
      await ytPlayer.playSegment(s0, e0);
    } catch (e) {
      if (e?.code === 'destroyed') return;
      box.hidden = true;
      speak(listenText(c), { rate: Number(app.settings.ttsRate) || 0.95 });
    }
  }

  let autoPlayed = null; // card id that has auto-played once
  function playSide(side) {
    if (!current) return;
    const sp = cardSpeech(current);
    const t = side === 'front' ? sp.front : sp.back;
    if (!t) return;
    try { unlockTTS(); } catch { /* */ }
    speak(t, { rate: Number(app.settings.ttsRate) || 0.95 }); // Gemini voice when cached / online, else the device voice
  }
  function playListen() {
    if (current?.kind !== 'listen') return;
    try { unlockTTS(); } catch { /* */ }
    speak(listenText(current), { rate: Number(app.settings.ttsRate) || 0.95 });
  }
  function maybeAutoPlay() {
    if (app.settings.listenAutoplay !== false && mode === 'session' && current?.kind === 'listen' && !flipped && autoPlayed !== current.id) { autoPlayed = current.id; playListen(); }
  }

  // ---------- v8 hands-free review: the voice reads prompt → pause → answer, grades Good unless you tap Again ----------
  let hf = null, hfView = null, hfMedia = null, hfDone = null;
  const PHASE_TEXT = { prompt: 'Listen…', waiting: 'Your turn — answer out loud', answer: 'The answer', grace: 'Missed it? Tap Again', paused: 'Paused', done: 'Round done' };
  async function hfGrade(card, g) {
    SFX?.play(g === 'again' ? 'wrong' : 'correct', { app });
    const latest = app.cards.find((c) => c.id === card.id) || card;
    const updated = review(latest, g);
    await app.db.putCard(updated);
    const i = app.cards.findIndex((c) => c.id === updated.id);
    if (i >= 0) app.cards[i] = updated;
    app.emit('cards');
    return updated;
  }
  function hfSpeak(text, lang) {
    if (lang === 'en') return speakEnglish(text, { rate: 1 });
    return speak(text, { rate: Number(app.settings.ttsRate) || 0.95 });
  }
  /** Earbud / lock-screen buttons: play-pause = Again, next = Good. Needs a (silent) audio element playing. */
  async function hfMediaOn() {
    const ms = navigator.mediaSession;
    if (!ms) return false;
    try {
      const W = await import('../wav.js');
      const url = URL.createObjectURL(new Blob([W.pcmToWavArrayBuffer(new Float32Array(8000), 8000)], { type: 'audio/wav' }));
      const el = Object.assign(new Audio(url), { loop: true, volume: 0.01 });
      el.setAttribute('playsinline', '');
      await el.play();
      hfMedia = { el, url };
      try { ms.metadata = new window.MediaMetadata({ title: '復習 · hands-free review', artist: 'Hanashi Nikki' }); } catch { /* */ }
      const set = (a, fn) => { try { ms.setActionHandler(a, fn); } catch { /* unsupported action */ } };
      set('play', () => hf?.again()); set('pause', () => hf?.again());
      set('nexttrack', () => hf?.good()); set('stop', () => endHandsFree(true));
      try { ms.playbackState = 'playing'; } catch { /* */ }
      return true;
    } catch (e) { hfMediaOff(); return false; }
  }
  function hfMediaOff() {
    const ms = navigator.mediaSession;
    if (ms) for (const a of ['play', 'pause', 'nexttrack', 'stop']) { try { ms.setActionHandler(a, null); } catch { /* */ } }
    if (hfMedia) { try { hfMedia.el.pause(); } catch { /* */ } URL.revokeObjectURL(hfMedia.url); hfMedia = null; }
  }
  const onHfVisibility = () => { if (hf && !hfMedia && document.visibilityState === 'hidden') hf.pause(); };
  async function startHandsFree() {
    if (app.isRecording) { app.toast('Finish the recording first.'); return; }
    try { unlockTTS(); } catch { /* */ }
    const eng = hasEnglishVoice();
    const round = handsFreeQueue(reviewBatch(dueCards(revCards()), 0), { english: eng, round: ROUND() });
    if (!round.length) { app.toast('No due cards work by ear right now.'); return; }
    mode = 'handsfree'; hfDone = null;
    hfView = { phase: 'idle', card: null, left: round.length, stats: { good: 0, again: 0 }, total: round.length };
    hf = createHandsFree({ cards: round, speak: hfSpeak, stopSpeaking, wait: (ms) => (window.__hnHfWait ? window.__hnHfWait(ms) : timerWait(ms)),
      grade: hfGrade, gapSec: () => app.settings.handsFreeGap, afterMs: window.__hnHfAfterMs ?? undefined,
      onChange: (v) => { hfView = { ...hfView, ...v }; if (mode === 'handsfree') paintHandsFree(); },
      onEnd: (st) => { hfDone = st; hfMediaOff(); setTimeout(() => SFX?.play('complete', { app }), 300); import('../decor.js').then((d) => d.stamp(null, 'done', { app, delay: 600 })).catch(() => {}); } });
    document.addEventListener('visibilitychange', onHfVisibility);
    paintHandsFree();
    const usingMedia = await hfMediaOn(); // inside the tap (the audio element needs the gesture)
    hfView.media = usingMedia;
    hf.start();
  }
  function endHandsFree(repaint = false) {
    document.removeEventListener('visibilitychange', onHfVisibility);
    if (hf) { hf.stop(); hf = null; }
    hfMediaOff();
    if (repaint) { mode = 'home'; stopSpeaking(); paint(); }
  }
  function paintHandsFree() {
    const v = hfView || {};
    const c = v.card;
    const gap = clampGap(app.settings.handsFreeGap);
    if (v.phase === 'done' || hfDone) {
      const st = hfDone || v.stats || {};
      const left = dueCards(revCards()).length;
      root.innerHTML = String(html`<header class="page-head"><div><p class="eyebrow">Hands-free review</p><h1 lang="ja">おつかれさま！</h1></div></header>
        <section class="card review-home hf-end"><p class="due-num">${(st.good || 0) + (st.again || 0)}</p><p class="due-label">heard · ${st.again || 0} Again</p>
          ${left ? html`<p class="muted small">${left} more due — the ones that need reading stay for normal review.</p>` : ''}
          <button class="btn btn-primary btn-wide" data-hfhome>Done</button></section>`);
      return;
    }
    const scr = c ? cardScript(c) : null;
    const showAns = ['answer', 'grace'].includes(v.phase);
    const wrap = root.querySelector('[data-hfwrap]');
    if (wrap) { // update in place: buttons must never be replaced under a finger
      const q = (sel) => wrap.querySelector(sel);
      q('[data-hfleft]').textContent = `Hands-free · ${v.left + (c ? 1 : 0)} left`;
      const ph = q('[data-hfphase]'); ph.dataset.hfphase = v.phase || 'idle'; ph.textContent = PHASE_TEXT[v.phase] || 'Starting…';
      const pr = q('[data-hfprompt]'), an = q('[data-hfans]');
      pr.textContent = scr ? scr.prompt.text : ''; pr.lang = scr?.prompt.lang || 'ja';
      an.textContent = scr ? (showAns ? scr.answer.text : '…') : ''; an.lang = scr?.answer.lang || 'ja'; an.classList.toggle('is-hidden', !showAns);
      q('[data-hfagain]').disabled = !c; q('[data-hfgood]').disabled = !c;
      q('[data-hfpause]').textContent = v.phase === 'paused' ? '▶ Resume' : '❚❚ Pause';
      wrap.querySelectorAll('[data-hfgap]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.hfgap) === gap ? 'true' : 'false'));
      q('[data-hfhelp]').innerHTML = String(html`It grades <b>Good</b> by itself after the answer. ${v.media ? 'Earbuds: play/pause = Again, next = Good. Keeps going with the screen off.' : 'Keep this screen open — it pauses if you leave the app.'}`);
      return;
    }
    root.innerHTML = String(html`<div data-hfwrap>
      <header class="page-head"><button class="back-btn" data-hfstop aria-label="Stop hands-free review">${raw(icons.back)}</button>
        <div class="grow"><p class="eyebrow" data-hfleft>Hands-free · ${v.left + (c ? 1 : 0)} left</p><h1 lang="ja">ながら復習</h1></div></header>
      <section class="card hf-card" aria-live="polite">
        <p class="hf-phase" data-hfphase="${v.phase || 'idle'}">${PHASE_TEXT[v.phase] || 'Starting…'}</p>
        <p class="hf-prompt" data-hfprompt lang="${scr?.prompt.lang || 'ja'}">${scr ? scr.prompt.text : ''}</p>
        <p class="hf-answer ${showAns ? '' : 'is-hidden'}" data-hfans lang="${scr?.answer.lang || 'ja'}">${scr ? (showAns ? scr.answer.text : '…') : ''}</p>
      </section>
      <button type="button" class="hf-again" data-hfagain ${c ? '' : raw('disabled')}><b>Again</b><span class="small">missed it — tap anywhere here</span></button>
      <div class="hf-row">
        <button type="button" class="btn btn-ghost" data-hfpause>${v.phase === 'paused' ? '▶ Resume' : '❚❚ Pause'}</button>
        <button type="button" class="btn btn-secondary" data-hfgood ${c ? '' : raw('disabled')}>Good ›</button>
      </div>
      <div class="hf-gap" role="group" aria-label="Seconds to answer">
        <span class="small muted">Time to answer</span>
        ${Array.from({ length: GAP_MAX - GAP_MIN + 1 }, (_, i) => GAP_MIN + i).map((n) => html`<button type="button" class="pf-chip" data-hfgap="${n}" aria-pressed="${n === gap ? 'true' : 'false'}">${n}s</button>`)}
      </div>
      <p class="small muted hf-help" data-hfhelp>It grades <b>Good</b> by itself after the answer. ${v.media ? 'Earbuds: play/pause = Again, next = Good. Keeps going with the screen off.' : 'Keep this screen open — it pauses if you leave the app.'}</p></div>`);
  }
  async function handsFreeClick(b) {
    if (b.matches('[data-hfagain]')) hf?.again();
    else if (b.matches('[data-hfgood]')) hf?.good();
    else if (b.matches('[data-hfpause]')) { if (!hf) return; if (hf.paused) { try { unlockTTS(); } catch { /* */ } hf.resume(); } else hf.pause(); }
    else if (b.matches('[data-hfstop], [data-hfhome]')) endHandsFree(true);
    else if (b.dataset.hfgap) {
      await app.setSetting('handsFreeGap', clampGap(b.dataset.hfgap));
      app.toast(`${clampGap(b.dataset.hfgap)} seconds to answer `);
      paintHandsFree();
    }
  }

  function browse() {
    const q = filter.trim().toLowerCase();
    const list = [...app.langCards()].sort((a, b) => b.createdAt - a.createdAt)
      .filter((c) => !q || `${c.front} ${c.back} ${c.note}`.toLowerCase().includes(q));
    return html`
      <header class="page-head"><button class="back-btn" data-home aria-label="Back">${raw(icons.back)}</button>
        <div class="grow"><p class="eyebrow">${app.langCards().length} cards</p><h1>Browse cards</h1></div></header>
      <input class="input" type="search" placeholder="Search cards" aria-label="Search cards" data-filter value="${filter}">
      <ul class="card-list">${list.map((c) => html`<li class="card-row">
        <div class="grow"><p lang="ja" class="cr-front">${c.front}</p><p lang="ja" class="muted cr-back">${c.back}</p>
          <p class="small muted"><span class="tag tag-${c.kind}">${KIND_LABEL[c.kind] || c.kind}</span>${isInAnki(c) ? html` <span class="tag tag-anki" data-inanki>in Anki</span>` : ''} ${ankiReviewOn(app.settings) && isInAnki(c) ? 'reviewed in Anki' : html`due ${formatDateShort(localDateStr(new Date(c.due)))}`} · ${c.reps} reviews</p></div>
        <button class="icon-btn danger" data-del="${c.id}" aria-label="Delete card">${raw(icons.trash)}</button></li>`)}</ul>
      ${list.length ? '' : emptyState('No matching cards', '')}`;
  }

  function paint() {
    dropPlayer();
    if (mode === 'handsfree') { paintHandsFree(); return; }
    root.innerHTML = String(mode === 'session' ? session() : mode === 'browse' ? browse() : home());
    maybeAutoPlay();
    if (mode === 'browse') {
      const inp = root.querySelector('[data-filter]');
      inp.addEventListener('input', () => { filter = inp.value; const pos = inp.selectionStart; paint(); const n = root.querySelector('[data-filter]'); n.focus(); n.setSelectionRange(pos, pos); });
    }
  }

  let grading = false;
  async function grade(g) {
    if (grading || !current) return; // a double-tap (or 1+1 on the keyboard) must not grade twice / skip a card
    grading = true;
    SFX?.play(GRADE_SFX[g], { app });
    stopSpeaking();
    // Grade the newest copy: a background fix (card cues, naturalness, Anki sync) may have changed it since the queue was built.
    const latest = app.cards.find((c) => c.id === current.id) || current;
    const updated = review(latest, g);
    try { await app.db.putCard(updated); } finally { grading = false; }
    const i = app.cards.findIndex((c) => c.id === updated.id);
    if (i >= 0) app.cards[i] = updated;
    done++;
    if (g === 'again') queue.push(updated); // see it again this session
    current = queue.shift() || null;
    flipped = false;
    if (!current) setTimeout(() => SFX?.play('complete', { app }), 350); // after the grade chime
    if (!current && done) import('../decor.js').then((d) => d.stamp(null, 'done', { app, delay: 700 })).catch(() => {}); // 済 seal
    app.emit('cards');
    paint();
  }

  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button, [data-flip]');
    if (!b) return;
    if (b.dataset.say) { playSide(b.dataset.say); return; } // the play button sits inside the card: never flips it
    if (b.matches('[data-clip]')) { playClip(); return; }
    if (b.matches('[data-handsfree]')) { startHandsFree(); return; }
    if (mode === 'handsfree') { handsFreeClick(b); return; }
    if (b.matches('[data-start], [data-startall]')) {
      try { unlockTTS(); } catch { /* */ }
      queue = reviewBatch(dueCards(revCards()), b.matches('[data-startall]') ? 0 : ROUND());
      current = queue.shift() || null; done = 0; flipped = false; mode = 'session'; paint();
    }
    else if (b.matches('[data-home]')) { stopSpeaking(); mode = 'home'; paint(); }
    else if (b.matches('[data-browse]')) { mode = 'browse'; paint(); }
    else if (b.matches('[data-listen]')) { playListen(); }
    else if (b.matches('[data-show]') || (b.matches('[data-flip]') && !flipped)) { flipped = true; SFX?.play('flip', { app }); paint(); }
    else if (b.dataset.grade) { await grade(b.dataset.grade); }
    else if (b.dataset.del) {
      const c = app.cards.find((x) => x.id === b.dataset.del);
      const ok = await app.confirm({ title: 'Delete this card?', body: c?.front || '', ok: 'Delete', danger: true });
      if (!ok) return;
      await app.db.deleteCard(b.dataset.del);
      app.cards = app.cards.filter((x) => x.id !== b.dataset.del);
      app.emit('cards');
      paint();
    }
  });
  // Listen on the document: after "Start review" re-renders, focus is on <body>, so a root listener would miss the keys.
  const onKey = (ev) => {
    if (mode === 'handsfree' && hf && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !ev.target?.closest?.('input, textarea, select')) {
      if (ev.key === '1' || ev.key === 'a') { ev.preventDefault(); hf.again(); } else if (ev.key === '3' || ev.key === 'ArrowRight') { ev.preventDefault(); hf.good(); }
      return;
    }
    if (mode !== 'session' || !current || ev.metaKey || ev.ctrlKey || ev.altKey || ev.isComposing) return;
    if (ev.target?.closest?.('input, textarea, select') || document.getElementById('modal')?.open) return;
    if ((ev.key === ' ' || ev.key === 'Enter') && !flipped && !ev.target.closest?.('button')) { ev.preventDefault(); flipped = true; SFX?.play('flip', { app }); paint(); }
    else if (flipped && ['1', '2', '3', '4'].includes(ev.key)) grade(GRADES[Number(ev.key) - 1]);
  };
  document.addEventListener('keydown', onKey);
  offs.push(() => document.removeEventListener('keydown', onKey));
  offs.push(app.on('cards', () => { if (mode === 'home') paint(); }));
  offs.push(app.on('settings', ({ key } = {}) => { if ((key === 'reviewInAnki' || key === 'quietMode') && mode !== 'session') paint(); }));
  paint();
  return () => { offs.forEach((f) => f()); endHandsFree(); dropPlayer(); stopSpeaking(); };
}
