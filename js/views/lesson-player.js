// lesson-player.js — the 授業 lesson players (screens as in the approved mockup).
//   renderGrammar(root, app, id) — 7 steps: warm-up · try it first · see it in use · the rule · quick checks · say it · lock it in
//   renderWords(root, app)       — 3 steps: meet the words · recall (listen-and-pick, then English → say it) · use them
// State is saved after every answer (settings.lessonResume) so closing the app mid-lesson loses nothing.
// Every AI step (js/lesson-ai.js, dynamic import) degrades to static content offline / without a key / on error.
// All content, model and user text goes through html`` (escaped).
import { html, raw, localDateStr } from '../util.js';
import * as E from '../lessons-engine.js';
import { review as srsReview, dueCards, listenText } from '../srs.js';
import { speak, stopSpeaking, unlockTTS, isTTSAvailable, activeEngine, japaneseVoiceInfo } from '../tts.js';
import { mountRepeat, stopAllRepeats, repeatErrorMessage } from '../repeat.js';
import { MASTER_AFTER } from '../targets.js';
import { icons } from './icons.js';
import { lessonData, dropFromPlan, replaceWordInPlan, isDoneToday, topicLabel, lessonSettings } from './lessons.js';

const MIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>';
const STOP = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';
const PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"></path></svg>';
const SPEAKER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"></path><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"></path></svg>';
const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
const CROSS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>';

// Sound effects (js/sfx.js, lazy; silent if it can't load). Never while recording — the recorder below flags it.
let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});

const coded = (message, code) => Object.assign(new Error(message), { code });
const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const MIN_SEC = 0.6, MAX_SEC = 45;

/** Friendly one-liner for a failed AI check / recording. */
function aiMessage(e) {
  if (e?.code === 'offline') return 'You’re offline — this step uses the built-in answer instead.';
  if (e?.code === 'no_module') return 'The checker isn’t available right now — this step uses the built-in answer instead.';
  return repeatErrorMessage(e);
}

/** Highlighted Japanese (pattern spans in <mark>). */
function marked(text, point, extra) {
  return html`${E.highlightSpans(text, point, extra).map((sp) => (sp.hit ? html`<mark>${sp.text}</mark>` : sp.text))}`;
}

/** Apply fixes ({from,to}) to a heard sentence → the corrected sentence. */
function applyFixes(heard, fixes) {
  let out = String(heard || '');
  for (const f of fixes || []) if (f?.from && out.includes(f.from)) out = out.split(f.from).join(f.to || '');
  return out;
}
/** A card's answer (the Japanese before " — ", without a （reading）). */
function cardAnswer(card) {
  const first = String(card?.back || '').split(/\s[—–-]\s|\n/)[0].trim();
  const reading = (first.match(/[（(]([ぁ-ゖー]+)[）)]/) || [])[1] || '';
  return { text: first.replace(/[（(][^）)]*[）)]/g, '').trim(), reading };
}

// ---------------------------------------------------------------------------------------------------------------
// Kit: recorder + typed answers + TTS + lesson-ai access shared by both players
// ---------------------------------------------------------------------------------------------------------------
function makeKit(root, app, { repaint }) {
  const kit = {
    la: null,            // js/lesson-ai.js once loaded (or null)
    rec: { phase: 'idle', slot: null, ctrl: null, timer: 0, auto: 0, level: 0 },
    ui: {},              // slot -> { typing, text }
    busy: {},            // slot -> true while a check runs
    handlers: {},        // slot -> async (input) => void   input = { text } | { wavBlob, durationSec }
    aborts: new Set(),
    alive: true,
    repeats: [],
  };
  app.loadLessonAI?.().then((m) => { kit.la = m; }, () => {});
  if (!app.audio) app.loadAudio?.().catch(() => {});

  kit.aiReady = () => !!app.settings.apiKey && (typeof navigator === 'undefined' || navigator.onLine !== false);
  /** Call a lesson-ai function with the shared settings. Throws coded errors (no_key/offline/no_module/…). */
  kit.ai = async (fn, args) => {
    if (!app.settings.apiKey) throw coded('No Gemini key', 'no_key');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw coded('Offline', 'offline');
    let m;
    try { m = kit.la || (kit.la = await app.loadLessonAI()); } catch { throw coded('lesson-ai unavailable', 'no_module'); }
    if (typeof m?.[fn] !== 'function') throw coded(`${fn} unavailable`, 'no_module');
    const ai = await app.loadAI().catch(() => null);
    const ctl = new AbortController();
    kit.aborts.add(ctl);
    try {
      return await m[fn]({ apiKey: app.settings.apiKey, model: app.settings.model || ai?.DEFAULT_MODEL, level: app.settings.level || 'N3',
        jaRatio: kit.jaRatio || 0, signal: ctl.signal, ...args });
    } finally { kit.aborts.delete(ctl); }
  };
  /** Accepted-answer match: lesson-ai's localAnswerMatch when loaded, plus the engine's simple matcher. */
  kit.match = (answer, accept) => {
    let r = false;
    try { const x = kit.la?.localAnswerMatch?.(answer, accept); r = x === true || x?.match === true || x?.ok === true; } catch { r = false; }
    return r || E.simpleMatch(answer, accept);
  };
  /** One-line sound hook: kit.sfx('correct'). */
  kit.sfx = (name) => SFX?.play(name, { app });
  /** Sound for a verdict: 'ok' → correct · 'close' → close · 'bad' → wrong (anything else: silent). */
  kit.verdictSfx = (kind) => { const n = { ok: 'correct', close: 'close', bad: 'wrong' }[kind]; if (n) kit.sfx(n); };
  kit.speak = (text) => {
    if (!String(text || '').trim()) return;
    try { unlockTTS(); } catch { /* */ }
    stopAllRepeats();
    speak(String(text), { rate: Number(app.settings.ttsRate) || 0.95 });
  };

  // ---------- answer box (say / type) ----------
  kit.answerBox = (slot, { say = 'Tap to answer', type = 'or type it', placeholder = app.lang?.() === 'ko' ? '한국어로…' : '日本語で…', allowSay = true } = {}) => {
    const u = kit.ui[slot] || (kit.ui[slot] = { typing: !allowSay, text: '' });
    const recHere = kit.rec.slot === slot && kit.rec.phase !== 'idle';
    const recording = recHere && kit.rec.phase === 'recording';
    if (kit.busy[slot]) return html`<p class="ans-busy" role="status"><span class="spin" aria-hidden="true"></span> Checking…</p>`;
    return html`<div class="ans" data-ans="${slot}">
      ${allowSay ? html`<button type="button" class="ans-mic${recording ? ' is-recording' : ''}" data-ans-say="${slot}" aria-pressed="${recording}"
          ${recHere && kit.rec.phase === 'starting' ? 'disabled' : ''}>${raw(recording ? STOP : MIC)}<span>${recording ? 'Done' : recHere ? 'Starting mic…' : say}</span></button>
        <span class="ans-live" data-ans-live ${recording ? '' : 'hidden'}><span class="ans-meter" aria-hidden="true"><i data-ans-lvl></i></span><span class="ans-time" data-ans-time>0:00</span></span>` : ''}
      ${u.typing ? html`<form class="ans-form" data-ans-form="${slot}">
          <textarea class="input ans-text" data-ans-text="${slot}" rows="2" lang="${app.lang?.() === 'ko' ? 'ko' : 'ja'}" placeholder="${placeholder}" aria-label="Type your answer">${u.text}</textarea>
          <button class="btn btn-secondary btn-small" type="submit">Check</button></form>`
        : html`<button type="button" class="ans-type" data-ans-type="${slot}">${type}</button>`}
      ${u.err ? html`<p class="ans-err small" role="alert">${u.err}</p>` : ''}
    </div>`;
  };

  function onLevel(l) {
    kit.rec.level = kit.rec.level * 0.6 + Math.max(0, Math.min(1, Number(l) || 0)) * 0.4;
    const bar = root.querySelector('[data-ans-lvl]');
    if (bar) bar.style.transform = `scaleX(${Math.max(0.04, kit.rec.level)})`;
  }
  function endTimers() { clearInterval(kit.rec.timer); clearTimeout(kit.rec.auto); kit.rec.timer = 0; kit.rec.auto = 0; }
  kit.startRec = (slot) => {
    const u = kit.ui[slot] || (kit.ui[slot] = { typing: false, text: '' });
    u.err = '';
    const audio = app.audio;
    if (!audio) {
      u.err = 'Loading the recorder… tap again in a second.';
      app.loadAudio?.().then(() => { if (kit.alive) { u.err = ''; repaint(); } }, () => {});
      repaint(); return;
    }
    if (!audio.isRecordingSupported?.()) { u.err = repeatErrorMessage({ code: 'unsupported' }); u.typing = true; repaint(); return; }
    if (app.isRecording) { u.err = 'Stop the other recording first.'; repaint(); return; }
    stopAllRepeats(); stopSpeaking();
    kit.rec.phase = 'starting'; kit.rec.slot = slot;
    SFX?.play('recStart', { app }); SFX?.setRecording(true, 'lesson'); // ≤70 ms beep, done before the mic opens
    let p;
    try { p = audio.startRecording({ onLevel }); } catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    repaint();
    p.then((c) => {
      if (!kit.alive || kit.rec.phase !== 'starting' || kit.rec.slot !== slot) { try { c.cancel(); } catch { /* */ } return; }
      kit.rec.ctrl = c; kit.rec.phase = 'recording'; kit.rec.level = 0;
      repaint();
      kit.rec.timer = setInterval(() => { const t = root.querySelector('[data-ans-time]'); if (t && kit.rec.ctrl) t.textContent = fmt(kit.rec.ctrl.elapsedSec()); }, 200);
      kit.rec.auto = setTimeout(() => { if (kit.rec.ctrl === c) kit.stopRec(); }, MAX_SEC * 1000);
    }).catch((e) => {
      kit.rec.phase = 'idle'; kit.rec.slot = null;
      SFX?.setRecording(false, 'lesson');
      if (!kit.alive) return;
      console.warn('lesson: startRecording failed', e?.code || e);
      u.err = `${repeatErrorMessage(e?.code ? e : { code: 'no_device' })} You can type instead.`;
      u.typing = true;
      repaint();
    });
  };
  kit.stopRec = async () => {
    const c = kit.rec.ctrl, slot = kit.rec.slot;
    if (!c) return;
    kit.rec.ctrl = null; endTimers();
    kit.rec.phase = 'idle'; kit.rec.slot = null;
    const u = kit.ui[slot];
    kit.busy[slot] = true; repaint();
    let r;
    try { r = await c.stop(); } catch (e) { SFX?.setRecording(false, 'lesson'); kit.busy[slot] = false; u.err = `Recording failed: ${e?.message || e}`; repaint(); return; }
    SFX?.setRecording(false, 'lesson'); SFX?.play('recStop', { app });
    if (!kit.alive) return;
    if (!r?.blob?.size || (r.durationSec || 0) < MIN_SEC) { kit.busy[slot] = false; u.err = 'Too short — tap, say your whole answer, then tap Done.'; repaint(); return; }
    let wav, dur = r.durationSec;
    try {
      const pcm = await app.audio.blobToMonoPCM(r.blob, 16000);
      wav = app.audio.encodeWav(pcm.samples, pcm.sampleRate);
      dur = pcm.samples.length / pcm.sampleRate || dur;
    } catch { kit.busy[slot] = false; u.err = `${repeatErrorMessage({ code: 'decode' })} You can type instead.`; u.typing = true; repaint(); return; }
    await kit.run(slot, { wavBlob: wav, durationSec: Math.round(dur * 10) / 10 });
  };
  kit.cancelRec = () => {
    endTimers();
    SFX?.setRecording(false, 'lesson');
    if (kit.rec.ctrl) { try { kit.rec.ctrl.cancel(); } catch { /* */ } }
    kit.rec.ctrl = null; kit.rec.phase = 'idle'; kit.rec.slot = null;
  };
  kit.run = async (slot, input) => {
    const h = kit.handlers[slot];
    kit.busy[slot] = true; repaint();
    try { if (h) await h(input); } catch (e) { console.warn('lesson step failed', e); const u = kit.ui[slot]; if (u) u.err = aiMessage(e); }
    finally { kit.busy[slot] = false; if (kit.alive) repaint(); }
  };

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.ansSay) {
      ev.preventDefault();
      if (kit.rec.phase === 'recording' && kit.rec.slot === b.dataset.ansSay) kit.stopRec();
      else if (kit.rec.phase === 'idle') kit.startRec(b.dataset.ansSay);
    } else if (b.dataset.ansType) {
      const u = kit.ui[b.dataset.ansType] || (kit.ui[b.dataset.ansType] = { text: '' });
      u.typing = true; u.err = ''; repaint();
      root.querySelector(`[data-ans-text="${b.dataset.ansType}"]`)?.focus();
    } else if (b.dataset.speak != null) {
      kit.speak(b.dataset.speak);
    }
  });
  root.addEventListener('input', (ev) => {
    const t = ev.target.closest('[data-ans-text]');
    if (t) (kit.ui[t.dataset.ansText] || (kit.ui[t.dataset.ansText] = {})).text = t.value;
  });
  root.addEventListener('keydown', (ev) => {
    const t = ev.target.closest('[data-ans-text]');
    if (!t || ev.key !== 'Enter' || ev.shiftKey) return;
    ev.preventDefault();
    if (ev.isComposing || ev.keyCode === 229) return; // never submit while the IME is composing
    t.form?.requestSubmit?.();
  });
  root.addEventListener('submit', (ev) => {
    const f = ev.target.closest('[data-ans-form]');
    if (!f) return;
    ev.preventDefault();
    const slot = f.dataset.ansForm;
    const text = String(f.querySelector('textarea')?.value || '').trim();
    const u = kit.ui[slot] || (kit.ui[slot] = {});
    u.text = text;
    if (!text) { u.err = 'Type something first.'; repaint(); return; }
    u.err = '';
    kit.run(slot, { text });
  });

  kit.mountRepeats = () => {
    for (const r of kit.repeats) r();
    kit.repeats = [];
    for (const el of root.querySelectorAll('[data-repeat]')) {
      kit.repeats.push(mountRepeat(el, app, { target: { ja: el.dataset.repeat }, context: 'lesson' }));
    }
  };
  kit.destroy = () => {
    kit.alive = false;
    kit.cancelRec();
    for (const a of kit.aborts) a.abort();
    for (const r of kit.repeats) r();
    stopSpeaking();
  };
  return kit;
}

/**
 * Listening review card from a lesson example: the front only says "listen" (the Japanese stays hidden),
 * the back is the Japanese + English. Prefers an example the say-it card doesn't use (the last one). -> spec | null
 */
export function listenCardSpec(point) {
  const exs = (point?.examples || []).filter((e) => String(e?.ja || '').trim() && String(e?.en || '').trim());
  const ex = exs.length > 1 ? exs[exs.length - 1] : exs[0];
  if (!ex) return null;
  const ja = String(ex.ja).trim();
  return { kind: 'listen', front: `🔊 Listen — what does it mean?\n(${String(point.title || '').trim()} lesson)`,
    back: `${ja}\n${String(ex.en).trim()}`, answer: ja, note: `${point.title || ''}${point.meaning ? ` · ${point.meaning}` : ''}` };
}

/** A finished lesson / entry that took the streak to a milestone: sparkle + toast. */
function celebrateStreak(app, before) {
  try {
    const now = app.streaks().current;
    if (now > before && SFX?.isMilestone?.(now)) {
      setTimeout(() => { SFX?.play('streak', { app }); app.toast?.(`🔥 ${now}-day streak!`); }, 1100);
      import('../decor.js').then((d) => d.petals({ app })).catch(() => {}); // seasonal petals for the milestone
    }
  } catch { /* */ }
}

// Player chrome
function topBar({ label, pct, extra = '' }) {
  return html`<div class="lp-top">
      <a class="lp-close" href="#/lessons" aria-label="Close lesson">${raw(icons.close)}</a>
      <span class="lp-step" data-lp-step>${label}</span>
      <span class="lp-spacer">${extra}</span>
    </div>
    <div class="lp-bar" role="progressbar" aria-label="Lesson progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(0)}%"></i></div>`;
}
/** Step heading in the ladder's language: en → English; mixed → Japanese + English; ja → Japanese. */
function heading(mode, { en, ja, sub }) {
  return html`<div class="lp-head">
    ${mode === 'en' || !ja ? html`<h1>${en}</h1>` : html`<h1 lang="ja">${ja}</h1>${mode === 'mixed' ? html`<p class="lp-h-en small muted">${en}</p>` : ''}`}
    ${sub ? html`<p class="muted">${sub}</p>` : ''}</div>`;
}
function verdictLine(kind, text) {
  const icon = kind === 'ok' ? raw(CHECK) : kind === 'close' ? '△' : kind === 'bad' ? raw(CROSS) : 'ℹ︎';
  return html`<div class="lp-verdict lp-verdict-${kind}"><span class="lp-vmark" aria-hidden="true">${icon}</span><span>${text}</span></div>`;
}
function mcqButtons(name, options, answer, choice, lang) {
  return html`<div class="mcq" role="group">${options.map((o, i) => {
    const picked = choice === i, done = choice != null;
    const cls = done ? (i === answer ? ' right' : picked ? ' wrong' : ' dim') : '';
    return html`<button type="button" class="mcq-opt${cls}" data-mcq="${name}" data-i="${i}" ${done ? raw('aria-disabled="true"') : ''} lang="${/[\u3040-\u30ff\u3400-\u9fff]/.test(o) ? lang : 'en'}">${done && i === answer ? raw(CHECK) : done && picked ? raw(CROSS) : ''}<span>${o}</span></button>`;
  })}</div>`;
}

async function saveResume(app, kind, st) {
  const cur = app.settings.lessonResume && typeof app.settings.lessonResume === 'object' ? app.settings.lessonResume : {};
  await app.setSetting('lessonResume', { ...cur, [kind]: st ? { ...st, updatedAt: Date.now() } : null });
}

// ===============================================================================================================
// Grammar lesson (7 steps)
// ===============================================================================================================
const G_STEPS = [null,
  { en: 'Warm-up', head: { en: 'First, from memory', ja: 'まず、思い出そう', sub: 'A couple of things from earlier. No peeking.' } },
  { en: 'Try it first', head: { en: 'Have a go before the lesson', ja: '先にやってみよう', sub: 'Getting it wrong here is fine. Trying first makes the explanation stick.' } },
  { en: 'See it in use', head: { en: 'A short story', ja: '使い方を見てみよう', sub: 'Listen first, then read it. Notice the highlighted part: what job is it doing?' } },
  { en: 'The rule', head: null },
  { en: 'Quick checks', head: { en: 'Which fits best?', ja: 'どれが合う？', sub: 'These mix today’s pattern with the ones it gets confused with.' } },
  { en: 'Say it', head: { en: 'Your turn, out loud', ja: '声に出して言おう', sub: 'Answer in one or two sentences. Use today’s pattern.' } },
  { en: 'Done', head: { en: 'Nice. Now make it stick.', ja: 'よくできました！', sub: 'Using it again soon is what turns this lesson into memory.' } },
];

export async function renderGrammar(root, app, id) {
  root.innerHTML = '<p class="muted small lp-loading">Loading lesson…</p>';
  const data = await lessonData(app);
  const point = data.content?.byId.get(id);
  if (!point || !data.content.points.includes(point)) {
    root.innerHTML = String(html`${topBar({ label: 'Lesson', pct: 0 })}<section class="card ls-card"><p class="ls-card-title">This lesson isn’t available</p>
      <p class="muted">It may have been removed from the lesson content, or the content couldn’t load.</p><a class="btn btn-secondary" href="#/lessons">Back to today’s plan</a></section>`);
    return () => {};
  }
  const lang = app.lang();
  const mode = data.mode;
  const planItem = data.plan?.grammar.find((x) => x.id === id) || data.gq.find((x) => x.id === id) || { source: 'curriculum' };
  const saved = app.settings.lessonResume?.grammar;
  let st = saved && saved.id === id && saved.v === 1 ? saved : { v: 1, kind: 'grammar', id, step: 1, startedAt: Date.now(), date: localDateStr(), source: planItem.source || 'curriculum' };
  let kit = null;
  const save = () => saveResume(app, 'grammar', st).catch((e) => console.warn('could not save lesson state', e));
  const repaint = () => { if (kit?.alive) paint(); };
  kit = makeKit(root, app, { repaint });
  kit.jaRatio = mode === 'ja' ? 0.85 : mode === 'mixed' ? 0.5 : 0;

  // ---------- warm-up items (due review cards; lesson cards first) ----------
  if (!st.warm) {
    // Skip cards whose front is only a blank + vague hint (being rewritten in the background; see app fixThinCards).
    const thin = (c) => { const f = String(c.front || ''); return f.includes('＿') && !/→\s*日本語/.test(f)
      && (f.replace(/＿+/g, '').match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu) || []).length < 2; };
    const due = dueCards(app.reviewCards ? app.reviewCards() : app.langCards()).filter((c) => c.lessonId !== id && !thin(c));
    const pick = [...due.filter((c) => c.lessonId), ...due.filter((c) => !c.lessonId)].slice(0, 2);
    st.warm = { items: pick.map((c) => ({ cardId: c.id, type: c.kind === 'listen' ? 'listen' : c.kind === 'vocab' && data.content.byId.get(c.lessonId)?.word ? 'mcq' : 'recall' })), res: {} };
  }

  // ---------- personalised lesson (≤ 1 generation call; static content otherwise) ----------
  let genBusy = false;
  function startGeneration() {
    if (st.gen || st.genTried || genBusy || !kit.aiReady()) return;
    genBusy = true;
    const ls = lessonSettings(app);
    const recent = app.langEntries().slice(-3).map((e) => e.prompt?.en || e.analysis?.translation || '').filter(Boolean).join(' / ').slice(0, 400);
    kit.ai('generateGrammarLesson', { point, goals: ls.goals, topics: ls.topics, recentContext: recent, jaRatio: kit.jaRatio })
      .then((g) => {
        if (g?.story?.ja) st.gen = g;
      }, (e) => { if (e?.code !== 'aborted') console.warn('lesson generation fell back to static content', e?.code || e?.message || e); })
      .finally(() => { genBusy = false; st.genTried = true; if (kit.alive) { save(); if (st.step <= 3) repaint(); } });
  }
  startGeneration();

  // ---------- step bodies ----------
  /** Warm-up MCQ for a word card: the word among 3 other words (stable order). */
  function warmOptions(card, item) {
    const others = [...new Set(data.content.items.filter((x) => x.id !== item.id && x.word !== item.word).map((x) => x.word))];
    return E.seededShuffle([item.word, ...E.seededShuffle(others, card.id).slice(0, 3)], `w${card.id}`);
  }
  function stepWarm() {
    const items = st.warm.items.map((it) => ({ ...it, card: app.cards.find((c) => c.id === it.cardId) })).filter((it) => it.card);
    if (!items.length) {
      return html`<section class="card lp-card"><p class="lp-card-label">Nothing due right now</p>
        <p>You’re up to date with your reviews — straight into today’s pattern.</p></section>`;
    }
    return html`${items.map((it) => {
      const c = it.card, r = st.warm.res[c.id] || {};
      const ans = cardAnswer(c);
      const src = c.lessonId && data.content.byId.get(c.lessonId);
      const label = src?.title ? `From a lesson · ${src.title}` : c.lessonId ? (c.kind === 'vocab' ? 'Word from a lesson' : 'From a lesson') : 'From your review cards';
      let body;
      if (it.type === 'listen') { // listening card: hear it, think of the meaning, then check
        body = html`<div class="lp-card-row"><span class="lp-q">🔊 Listen — what does it mean?</span>
            <button type="button" class="icon-btn lp-play" data-speak="${listenText(c)}" aria-label="Play the sentence">${raw(PLAY)}</button></div>
          ${r.revealed ? html`<div class="lp-answer lp-answer-col" lang="${lang}">${String(c.back || '').split('\n').map((ln, k) => html`<span lang="${k ? 'en' : lang}" class="${k ? 'small muted' : ''}">${ln}</span>`)}</div>
              ${r.graded ? '' : html`<div class="btn-row"><button class="btn btn-ghost btn-small" data-wgrade="${c.id}" data-ok="0">Not quite</button><button class="btn btn-secondary btn-small" data-wgrade="${c.id}" data-ok="1">Got it</button></div>`}`
            : html`<button type="button" class="btn btn-secondary btn-small" data-wreveal="${c.id}">Show the answer</button>`}`;
      } else if (it.type === 'mcq') {
        const item = data.content.byId.get(c.lessonId);
        const words = warmOptions(c, item);
        body = html`<span class="lp-q">“${item.meaning}”</span>
          ${mcqButtons(`warm:${c.id}`, words, words.indexOf(item.word), r.choice ?? null, lang)}`;
      } else {
        body = html`<span class="lp-q" lang="${/[\u3040-\u30ff\u3400-\u9fff]/.test(c.front) ? lang : 'en'}">${c.front}</span>
          ${r.revealed ? html`<div class="lp-answer" lang="${lang}">${ans.text}${ans.reading ? html` <span class="muted small">（${ans.reading}）</span>` : ''}
              <button type="button" class="icon-btn lp-play" data-speak="${ans.text}" aria-label="Hear it">${raw(SPEAKER)}</button></div>
              ${r.typed ? html`<p class="small muted">You typed: <span lang="${lang}">${r.typed}</span></p>` : ''}
              ${r.graded ? '' : html`<div class="btn-row"><button class="btn btn-ghost btn-small" data-wgrade="${c.id}" data-ok="0">Not quite</button><button class="btn btn-secondary btn-small" data-wgrade="${c.id}" data-ok="1">Got it</button></div>`}`
            : html`${kit.answerBox(`warm:${c.id}`, { say: 'Say it', type: 'Type it' })}
              <button type="button" class="lp-link" data-wshow="${c.id}">Can’t remember? Show it</button>`}`;
      }
      return html`<section class="card lp-card"><span class="lp-card-label">${label}</span>${body}
        ${r.graded ? verdictLine(r.correct ? 'ok' : 'close', r.correct ? `Correct. ${r.next}` : `It comes back sooner — ${r.next}`) : ''}</section>`;
    })}<p class="small muted lp-hint">Can’t remember? Tap Show: it comes back sooner.</p>`;
  }
  async function gradeWarm(cardId, correct, extra = {}, sound = true) {
    const c = app.cards.find((x) => x.id === cardId);
    if (!c) return;
    if (sound) kit.sfx(correct ? 'correct' : 'wrong');
    const up = srsReview(c, correct ? 'good' : 'again');
    await app.db.putCard(up);
    const i = app.cards.findIndex((x) => x.id === cardId);
    if (i >= 0) app.cards[i] = up;
    app.emit('cards');
    const next = correct ? `Next review ${E.intervalLabel(up.interval) === 'Tomorrow' ? 'tomorrow' : `in ${E.intervalLabel(up.interval)}`}.` : 'see it again in Review today.';
    st.warm.res[cardId] = { ...(st.warm.res[cardId] || {}), ...extra, revealed: true, graded: true, correct, next };
    save(); repaint();
  }
  for (const it of st.warm.items) {
    kit.handlers[`warm:${it.cardId}`] = async (input) => {
      const c = app.cards.find((x) => x.id === it.cardId);
      if (!c) return;
      const ans = cardAnswer(c);
      if (input.text) {
        const ok = kit.match(input.text, [ans.text, ans.reading].filter(Boolean));
        if (ok) { await gradeWarm(it.cardId, true, { typed: input.text }); return; }
        st.warm.res[it.cardId] = { revealed: true, typed: input.text }; save(); // show the answer, learner decides
      } else {
        st.warm.res[it.cardId] = { revealed: true, said: true }; save(); // said aloud → compare with the answer
      }
    };
  }

  function stepPretest() {
    const p = st.pre || {};
    const cue = point.pretest?.en || (point.examples?.[0]?.en ?? '');
    return html`<section class="card lp-card"><span class="lp-card-label">Say it in ${lang === 'ko' ? 'Korean' : 'Japanese'}</span>
        <span class="lp-q">“${cue}”</span>
        ${p.done ? '' : html`${kit.answerBox('pre', { say: 'Tap to answer' })}
          <button type="button" class="lp-link" data-preskip>I don’t know yet — skip</button>`}</section>
      ${p.done ? html`<section class="card lp-card lp-said">
        ${p.said ? html`<span class="lp-card-label">You said</span><span class="lp-said-ja" lang="${lang}">${p.said}</span>` : ''}
        ${verdictLine(p.verdict === 'right' ? 'ok' : p.verdict === 'close' ? 'close' : 'info', p.note || (p.verdict === 'right' ? 'That’s it — let’s look at why it works.' : 'Good try. Let’s see how this is said.'))}
        ${p.verdict !== 'right' && point.pretest?.accept?.[0] ? html`<p class="small muted">We’ll come back to this at the end.</p>` : ''}
      </section>` : ''}`;
  }
  kit.handlers.pre = async (input) => {
    const accept = point.pretest?.accept || [];
    const pre = { done: true, said: input.text || '', verdict: 'other', note: '' };
    if (input.text) {
      if (kit.match(input.text, accept)) { pre.verdict = 'right'; }
      else {
        try {
          const r = await kit.ai('checkPretest', { point, cue: point.pretest?.en || '', answer: input.text });
          pre.verdict = ['right', 'close', 'other'].includes(r?.verdict) ? r.verdict : 'other'; pre.note = String(r?.note || '');
        } catch (e) {
          if (e?.code === 'aborted') return;
          const m = E.mistakeFor(point, input.text);
          pre.verdict = E.usesPoint(point, input.text) && !m ? 'close' : 'other';
          pre.note = m?.note || (pre.verdict === 'close' ? 'You used the pattern — we’ll check the details in a minute.' : 'Good try. Let’s see how this is said.');
        }
      }
    } else {
      try {
        const r = await kit.ai('checkSaid', { point, prompt: { ja: '', en: point.pretest?.en || '' }, wavBlob: input.wavBlob, durationSec: input.durationSec });
        pre.said = String(r?.heard || '');
        pre.verdict = kit.match(pre.said, accept) || (r?.usedPattern && r?.correct) ? 'right' : r?.usedPattern ? 'close' : 'other';
        pre.note = String(r?.feedback || '');
      } catch (e) {
        if (e?.code === 'aborted') return;
        pre.verdict = null;
        pre.note = e?.code === 'no_key' ? 'Thanks for trying! Spoken answers are checked with a Gemini key — the point here is just to have a go.'
          : `${aiMessage(e)} That’s fine — the point here is just to have a go.`;
      }
    }
    st.pre = pre; save();
    kit.verdictSfx(pre.verdict === 'right' ? 'ok' : pre.verdict === 'close' ? 'close' : ''); // a first try is never "wrong"
  };

  // ---------- step 3: listen first ----------
  // The story (or, offline / without a key, the examples) is heard before it is read: text hidden, big play button,
  // the comprehension question answered from listening, then the text appears with the pattern highlighted.
  // Revealed once the question is answered (or, with no question, once it has played) — or on "Show text" —
  // or straight away (with a note) when no voice can play here.
  let storyTok = 0;
  let listenUi = {};   // { loading, playing, slow } — not saved
  const listenSt = () => st.listen || (st.listen = {});
  /** The personalised story, unless the learner already started on the built-in examples. */
  function storyGen() { return listenSt().src !== 'static' && st.gen?.story?.ja ? st.gen : null; }
  function currentComp() { const g = storyGen(); return g?.comprehension?.options?.length ? g.comprehension : E.staticComprehension(point); }
  const storyText = (g) => (g ? g.story.ja : (point.examples || []).map((e) => e.ja).join('　'));
  const normalRate = () => Number(app.settings.ttsRate) || 0.95;
  const slowRate = () => { const n = normalRate(); return n > 0.85 ? 0.8 : Math.max(0.6, Math.round((n - 0.15) * 100) / 100); };
  function storyRevealed() {
    const L = listenSt();
    if (L.shown || L.failed) return true;
    return currentComp() ? st.comp?.choice != null : !!L.played;
  }
  function lockSource() { const L = listenSt(); if (!L.src) L.src = st.gen?.story?.ja ? 'gen' : 'static'; }
  /** No voice at all here (no Gemini voice and no Japanese device voice) → show the text with a note. */
  async function checkVoice() {
    const L = listenSt();
    if (L.failed || L.played) return;
    let none = !isTTSAvailable();
    if (!none && activeEngine() === 'device') { try { none = !(await japaneseVoiceInfo()).available; } catch { none = false; } }
    if (none && kit.alive && !listenSt().played) { L.failed = true; save(); if (st.step === 3) paint(); }
  }
  async function playStory(slow = false) {
    const L = listenSt();
    lockSource();
    const text = storyText(storyGen());
    try { unlockTTS(); } catch { /* */ }
    stopAllRepeats(); stopSpeaking();
    const tok = ++storyTok;
    L.tapped = true;
    listenUi = { loading: true, slow };
    save(); paint();
    let started = false;
    const r = await speak(text, { rate: slow ? slowRate() : normalRate(),
      onStart: () => { if (tok !== storyTok) return; started = true; listenUi = { playing: true, slow }; if (kit.alive && st.step === 3) paint(); } });
    if (tok !== storyTok || !kit.alive) return; // replaced by another play / the learner moved on
    listenUi = {};
    if (r === true) L.played = true;
    else if (!started && !L.played) L.failed = true;   // nothing could play
    save();
    if (st.step === 3) paint();
  }
  function storyControls(g) {
    const L = listenSt();
    const what = g ? 'story' : 'examples';
    const status = listenUi.loading ? html`<span class="small muted" role="status"><span class="spin" aria-hidden="true"></span> Getting the voice…</span>`
      : listenUi.playing ? html`<span class="small muted" role="status">Playing${listenUi.slow ? ' slowly' : ''}…</span>` : '';
    return html`<div class="lp-listen-row">
        <button type="button" class="btn btn-secondary btn-small" data-story-play aria-label="Play the ${what} again">${raw(PLAY)} Play again</button>
        <button type="button" class="btn btn-ghost btn-small" data-story-slow aria-label="Play the ${what} slower">Slower</button>
        ${status}</div>`;
  }
  function stepStory() {
    const L = listenSt();
    const g = storyGen();
    const comp = currentComp();
    const choice = st.comp?.choice ?? null;
    const shown = storyRevealed();
    const what = g ? 'story' : 'examples';
    const waiting = !g && genBusy && !L.src; // a story about you is being written: wait for it
    let top;
    if (!shown) {
      top = html`<section class="card lp-card lp-listen">
        <span class="lp-card-label">Listen first · ${g ? 'About you' : 'Examples'} · ${point.title}</span>
        ${waiting ? html`<p class="small muted lp-listen-note"><span class="spin" aria-hidden="true"></span> Writing a short story about you…</p>`
          : L.tapped ? '' : html`<p class="small muted lp-listen-note">No text yet. Listen and catch what you can${comp ? ', then answer the question below' : ''}.</p>`}
        ${L.tapped ? storyControls(g)
          : html`<button type="button" class="lp-bigplay" data-story-play aria-label="Play the ${what}" ${waiting ? 'disabled' : ''}>${raw(PLAY)}<span>Listen</span></button>`}
        <button type="button" class="lp-link" data-story-show>Show text</button>
      </section>`;
    } else if (g) {
      top = html`<section class="card lp-card">
        <span class="lp-card-label">About you · ${point.title}</span>
        ${L.failed && !L.played ? html`<p class="small muted lp-listen-note">The audio couldn’t play here, so here’s the text.</p>` : ''}
        <p class="lp-story" lang="${lang}">${marked(g.story.ja, point, g.story.highlights)}</p>
        ${g.story.en ? html`<details class="lp-en"><summary>English</summary><p>${g.story.en}</p></details>` : ''}
        ${L.failed && !L.played ? '' : storyControls(g)}</section>`;
    } else {
      top = html`<section class="card lp-card"><span class="lp-card-label">Examples · ${point.title}</span>
        ${L.failed && !L.played ? html`<p class="small muted lp-listen-note">The audio couldn’t play here, so here’s the text.</p>` : ''}
        <ul class="lp-examples">${(point.examples || []).map((e) => html`<li><p lang="${lang}">${marked(e.ja, point)}
            <button type="button" class="lp-mini" data-speak="${e.ja}" aria-label="Hear this sentence">${raw(SPEAKER)}</button></p>
          ${e.en ? html`<details class="lp-en"><summary>English</summary><p>${e.en}</p></details>` : ''}</li>`)}</ul>
        ${L.failed && !L.played ? '' : storyControls(null)}</section>`;
    }
    return html`${top}${comp && !waiting ? html`<section class="card lp-card"><span class="lp-card-label">${comp.prompt || 'What do the highlighted parts share?'}</span>
        ${shown ? '' : html`<span class="small muted">Answer from what you heard.</span>`}
        ${mcqButtons('comp', comp.options, comp.answer, choice, lang)}
        ${choice != null ? verdictLine(choice === comp.answer ? 'ok' : 'bad', comp.why || (choice === comp.answer ? 'Right.' : 'Not quite.')) : ''}</section>` : ''}`;
  }

  function stepRule() {
    const ex = point.explanation || {};
    const showJa = mode === 'ja';
    const f = point.formation || {};
    return html`<div class="lp-head"><h1 lang="${lang}">${point.title}</h1><p class="muted">${point.meaning}</p></div>
      <section class="card lp-card">
        ${showJa && ex.jaEasy ? html`<p lang="${lang}">${ex.jaEasy}</p>${ex.en ? html`<details class="lp-en"><summary>English</summary><p>${ex.en}</p></details>` : ''}`
          : html`<p>${ex.en || ''}</p>${mode === 'mixed' && ex.jaEasy ? html`<details class="lp-en"><summary lang="ja">やさしい日本語で</summary><p lang="${lang}">${ex.jaEasy}</p></details>` : ''}`}
      </section>
      ${f.rule || (f.examples || []).length ? html`<section class="card lp-card"><span class="lp-card-label">${mode === 'en' ? 'Making it' : html`<span lang="ja">作り方</span> · Making it`}</span>
        ${(f.examples || []).length ? html`<div class="lp-forms" lang="${lang}">${f.examples.map((x) => html`<span>${x.from} → <b>${x.to}</b></span>`)}</div>` : ''}
        ${f.rule ? html`<p class="small muted">${f.rule}</p>` : ''}</section>` : ''}
      ${(point.contrasts || []).length ? html`<section class="card lp-card"><span class="lp-card-label">${mode === 'en' ? 'Don’t mix these up' : html`<span lang="ja">似ている形</span> · Don’t mix these up`}</span>
        <div class="lp-contrast">
          <div class="lp-crow me"><span class="lp-cpat" lang="${lang}">${point.title}</span><span>${point.meaning}</span></div>
          ${point.contrasts.map((c) => html`<div class="lp-crow"><span class="lp-cpat" lang="${lang}">${c.pattern}</span><span>${c.meaning}${c.note ? html`<span class="small muted lp-cnote">${c.note}</span>` : ''}</span></div>`)}
        </div></section>` : ''}
      ${point.taeKim?.url && /^https:\/\//.test(point.taeKim.url) ? html`<div class="lp-more"><span>Want more depth?</span>
        <a href="${point.taeKim.url}" target="_blank" rel="noopener noreferrer" data-taekim>Read more on Tae Kim →</a></div>` : ''}`;
  }

  function buildChecks() {
    if (st.checks?.list?.length) return;
    const n = lessonSettings(app).minutes >= 20 ? 5 : 4;
    st.checks = { list: E.pickChecks(point, st.gen?.extraChecks || [], n), i: 0, ans: [] };
  }
  /** v8: a one-slip typed answer gets told exactly where (しょう vs しよう) — still marked wrong. */
  function missLine(a, c) {
    if (c.type === 'mcq' || !a?.value) return '';
    let m = null;
    try { m = kit.la?.nearMiss?.(a.value, c.accept || []); } catch { m = null; }
    if (!m) return '';
    return m.kind === 'small-kana'
      ? html`So close: <b lang="${lang}">${m.yours}</b> → <b lang="${lang}">${m.fix}</b> (small vs full-size kana changes the word). `
      : html`One character off: <b lang="${lang}">${m.yours}</b> → <b lang="${lang}">${m.fix}</b>. `;
  }
  function stepChecks() {
    const ch = st.checks;
    if (!ch.list.length) return html`<section class="card lp-card"><p>No quick checks for this point yet — on to speaking.</p></section>`;
    const i = Math.min(ch.i, ch.list.length - 1);
    const c = ch.list[i];
    const a = ch.ans[i];
    let body;
    if (c.type === 'mcq') {
      body = html`${mcqButtons(`chk:${i}`, c.options, c.answer, a ? a.value : null, lang)}`;
    } else {
      body = a ? html`<div class="lp-answer" lang="${lang}">${a.value}</div>`
        : html`${c.instruction ? html`<p class="small muted">${c.instruction}</p>` : ''}${kit.answerBox(`chk:${i}`, { allowSay: false, placeholder: 'Type your answer…' })}`;
    }
    return html`<section class="card lp-card"><span class="lp-q" lang="${lang}">${c.promptEn ? html`<span class="lp-q-en" lang="en">${c.promptEn}</span>` : ''}${c.prompt}</span>
        ${body}
        ${a ? (a.alt ? verdictLine('close', html`That’s grammatical too, but this lesson is about <b lang="${lang}">${point.title}</b>: <b lang="${lang}">${(c.accept || [])[0]}</b>. ${c.why || ''}`)
          : verdictLine(a.correct ? 'ok' : 'bad', html`${a.correct ? 'Right. ' : html`${missLine(a, c)}Answer: <b lang="${lang}">${c.type === 'mcq' ? c.options[c.answer] : (c.accept || [])[0]}</b>. `}${c.why || ''}`)) : ''}
      </section>
      ${ch.list[i + 1] && a ? html`<p class="small muted lp-hint">Next up · ${ch.list[i + 1].type === 'mcq' ? 'multiple choice' : ch.list[i + 1].type === 'fill' ? 'fill in the blank' : 'transform'}</p>` : ''}`;
  }
  function checkHandlers() {
    st.checks?.list.forEach((c, i) => {
      if (c.type !== 'mcq') kit.handlers[`chk:${i}`] = async ({ text }) => {
        const correct = kit.match(text, c.accept || []);
        // `alsoOk`: grammatical answers that use a different pattern — counted as close, not wrong
        const alt = !correct && kit.match(text, c.alsoOk || []);
        st.checks.ans[i] = { value: text, correct, ...(alt ? { alt: true } : {}) }; save();
        kit.verdictSfx(correct ? 'ok' : alt ? 'close' : 'bad');
      };
    });
  }

  function sayPrompt() {
    return st.gen?.sayPrompt?.ja ? st.gen.sayPrompt : (point.sayPrompts || [])[0] || { ja: '', en: point.pretest?.en || '' };
  }
  function stepSay() {
    const sp = sayPrompt();
    const r = st.say;
    const model = (point.examples || [])[0];
    let res = '';
    if (r) {
      const corrected = r.fixes?.length ? applyFixes(r.heard, r.fixes) : '';
      res = html`<section class="card lp-card lp-said">
        <span class="lp-card-label">${r.mode === 'voice' ? `You said${r.durationSec ? ` · ${fmt(r.durationSec)}` : ''}` : 'You wrote'}</span>
        ${r.heard ? html`<span class="lp-said-ja" lang="${lang}">${marked(r.heard, point)}</span>` : ''}
        ${r.checked ? html`
          ${!r.heard ? verdictLine('bad', 'Couldn’t hear an answer — tap “Answer again” and speak a little louder.')
            : r.usedPattern && r.correct ? verdictLine('ok', html`<b>Correct.</b> Natural use of <b lang="${lang}">${point.title}</b>.`)
            : r.usedPattern && r.fixes?.length ? verdictLine('close', html`<b>Almost.</b> You used <b lang="${lang}">${point.title}</b>, but fix this:`)
            : r.usedPattern ? verdictLine('bad', html`<b>Not quite.</b> You used <b lang="${lang}">${point.title}</b>, but not in a way that fits.`)
            : verdictLine('bad', html`<b>Not quite.</b> Your answer didn’t use <b lang="${lang}">${point.title}</b>.`)}
          ${(r.fixes || []).map((f) => verdictLine('close', html`<span lang="${lang}">${f.from} → <b>${f.to}</b></span>${f.note ? `. ${f.note}` : ''}`))}
          ${r.feedback ? html`<p class="small">${r.feedback}</p>` : ''}
          ${corrected ? html`<div class="lp-repeat" data-repeat="${corrected}"></div>` : ''}
          ${!r.correct && model ? html`<div class="lp-model"><span class="lp-card-label">A model answer</span><p lang="${lang}">${marked(model.ja, point)}
            <button type="button" class="lp-mini" data-speak="${model.ja}" aria-label="Hear it">${raw(SPEAKER)}</button></p></div>` : ''}`
        : r.self != null ? html`${r.self ? verdictLine('ok', html`<b>Marked correct</b> (your own check).`) : verdictLine('bad', html`<b>Marked not quite</b> (your own check) — it’ll come back sooner in Review.`)}`
        : html`${r.local ? verdictLine(r.local.kind, r.local.text) : ''}
          ${r.note ? html`<p class="small muted">${r.note}</p>` : ''}
          ${model ? html`<div class="lp-model"><span class="lp-card-label">A model answer</span><p lang="${lang}">${marked(model.ja, point)}
            <button type="button" class="lp-mini" data-speak="${model.ja}" aria-label="Hear it">${raw(SPEAKER)}</button></p></div>` : ''}
          <div class="lp-selfgrade">
            ${lastSayInput && app.settings.apiKey ? html`<button type="button" class="btn btn-secondary btn-small" data-saycheck>Check again</button>` : ''}
            <span class="small muted">Or judge it yourself:</span>
            <button type="button" class="btn btn-ghost btn-small" data-sayself="1">I got it right</button>
            <button type="button" class="btn btn-ghost btn-small" data-sayself="0">Not quite</button>
          </div>`}
        <button type="button" class="btn btn-ghost btn-small" data-sayagain>Answer again</button>
      </section>`;
    }
    return html`<section class="card lp-card">
        <div class="lp-card-row"><span class="lp-q" lang="${lang}">${sp.ja || sp.en}</span>${sp.ja ? html`<button type="button" class="icon-btn lp-play" data-speak="${sp.ja}" aria-label="Hear the question">${raw(SPEAKER)}</button>` : ''}</div>
        ${sp.ja && sp.en ? html`<span class="small muted">${sp.en}</span>` : ''}
        ${r ? '' : kit.answerBox('say', { say: 'Tap to record' })}
      </section>${res}`;
  }
  let lastSayInput = null; // kept in memory (not saved) so "Check again" can resend the same recording
  kit.handlers.say = async (input) => {
    lastSayInput = input;
    const sp = sayPrompt();
    const base = { mode: input.wavBlob ? 'voice' : 'text', durationSec: input.durationSec || 0, heard: input.text || '' };
    try {
      const r = await kit.ai('checkSaid', { point, prompt: sp, ...(input.wavBlob ? { wavBlob: input.wavBlob, durationSec: input.durationSec } : { text: input.text }) });
      st.say = { ...base, checked: true, heard: String(r?.heard || base.heard), usedPattern: !!r?.usedPattern, correct: !!r?.correct,
        fixes: Array.isArray(r?.fixes) ? r.fixes.filter((f) => f && f.from && f.to).slice(0, 4) : [], feedback: String(r?.feedback || ''), score: Number(r?.score) || 0 };
    } catch (e) {
      if (e?.code === 'aborted') return;
      console.warn('say-it check failed', e?.code || e?.message || e);
      const why = e?.code === 'no_key' ? 'Spoken answers are checked with a Gemini key (Settings).' : `Couldn’t check your answer: ${aiMessage(e)}`;
      if (input.text) {
        const m = E.mistakeFor(point, input.text);
        const used = E.usesPoint(point, input.text);
        st.say = { ...base, checked: false, local: m ? { kind: 'close', text: m.note || 'Check this part again.' }
          : used ? { kind: 'ok', text: `You used ${point.title}.` } : { kind: 'close', text: `Try to use ${point.title} in your answer.` },
          note: `${why} Only the pattern was checked here.` };
      } else {
        st.say = { ...base, checked: false, note: `${why} Compare what you said with the model answer below.` };
      }
    }
    save();
    const r = st.say;
    kit.verdictSfx(r.checked ? (!r.heard ? 'bad' : r.usedPattern && r.correct ? 'ok' : r.usedPattern && r.fixes?.length ? 'close' : 'bad') : r.local?.kind || '');
  };

  // ---------- lock it in ----------
  async function lockIn() {
    if (st.lock) return;
    const r = st.say;
    let wrong = null;
    if (r?.checked && r.fixes?.length && r.heard) wrong = { said: r.heard, corrected: applyFixes(r.heard, r.fixes), note: r.fixes[0].note || '' };
    else if (st.pre?.said && st.pre.verdict === 'close' && point.pretest?.accept?.[0]) { // a real attempt with a slip (not "no idea")
      wrong = { said: st.pre.said, corrected: point.pretest.accept[0], note: st.pre.note || '' };
    }
    let target = null;
    try { target = await app.lockInTarget(point); } catch (e) { console.warn('lock-in target failed', e); }
    let cards = [];
    const listen = listenCardSpec(point);
    try { cards = await app.addLessonCards([...E.grammarCardSpecs(point, { wrong }), ...(listen ? [listen] : [])], `lesson:${point.id}`); } catch (e) { console.warn('lesson cards failed', e); }
    for (const c of cards) { // the listening card keeps exactly what to play (the back also starts with it)
      if (c.kind === 'listen' && listen) { c.audioText = listen.answer; try { await app.db.putCard(c); } catch (e) { console.warn('listen card audio text not saved', e); } }
    }
    const kinds = { fill: 0, say: 0, fix: 0, listen: 0 };
    for (const c of cards) { if (c.kind === 'listen') kinds.listen++; else if (/^Fix it/.test(c.front)) kinds.fix++; else if (/^Say it/.test(c.front)) kinds.say++; else kinds.fill++; }
    const streakBefore = app.streaks().current;
    const prev = app.getProgress(point.id);
    await app.saveProgress(E.progressAfter(prev, { id: point.id, kind: 'grammar', lang, source: st.source, status: 'learning',
      pretest: st.pre?.verdict || undefined, targetId: target?.id }));
    st.lock = { targetId: target?.id || null, cards: cards.length, kinds, at: Date.now() };
    await saveResume(app, 'grammar', null); // finished: nothing to resume
    app.emit('streak');
    kit.sfx('complete');
    import('../decor.js').then((d) => d.stamp(null, 'complete', { app, delay: 380 })).catch(() => {}); // 完 seal
    celebrateStreak(app, streakBefore);
  }
  function stepLock() {
    const L = st.lock;
    if (!L) return html`<p class="muted small"><span class="spin" aria-hidden="true"></span> Saving…</p>`;
    const t = app.targets().find((x) => x.id === L.targetId);
    const doneDots = t?.correctDates?.length || 0;
    const sched = E.reviewSchedule(4);
    const k = L.kinds;
    const parts = [k.fill ? `${k.fill} fill-in-the-blank` : '', k.say ? `${k.say} say-it` : '', k.fix ? `${k.fix} fix-it` : '', k.listen ? `${k.listen} listening` : ''].filter(Boolean).join(', ');
    const nextWords = !lessonSettings(app).split && (data.plan?.words || []).filter((x) => !isDoneToday(app, x.id));
    const w0 = nextWords?.[0];
    return html`${t ? html`<section class="card lp-card lp-target">
        <div class="lp-card-row"><span class="lp-card-label"><span lang="ja">今日の目標</span> · set for tonight</span>
          <span class="tdots" aria-label="${doneDots} of ${MASTER_AFTER} correct uses">${raw(Array.from({ length: MASTER_AFTER }, (_, i) => `<i class="tdot${i < doneDots ? ' on' : ''}"></i>`).join(''))}</span></div>
        <span class="lp-target-ja" lang="${lang}">${point.title}</span>
        <span class="small muted">Use it in tonight’s diary or a Practice session. Three correct days and it’s mastered.</span></section>` : ''}
      <section class="card lp-card"><span class="lp-card-label">Review schedule</span>
        <div class="lp-sched">${sched.map((s) => html`<span>${s}</span>`)}</div>
        <span class="small muted">${L.cards ? `${L.cards} card${L.cards === 1 ? '' : 's'} added${parts ? ` (${parts})` : ''} · in Review now; send them to Anki from Settings.` : 'These cards were already in Review.'}</span></section>
      ${app.langProgress().filter((x) => x.kind === 'grammar' && (x.status === 'learning' || x.status === 'mastered')).length >= 2
        ? html`<a class="lp-link" data-mix-link href="#/lessons/mixed">Mix it with what you know →</a>` : ''}
      ${w0 ? html`<section class="card lp-card lp-next"><span class="ls-card-title">Next: ${nextWords.length} words${data.content.goals[w0.goal] ? html` · <span lang="ja">${data.content.goals[w0.goal].ja}</span>` : ''} ${topicLabel(w0.item.topic)}</span>
        <span class="small muted">about ${Math.max(3, Math.round(nextWords.length * 0.7))} minutes · or save them for later</span></section>` : ''}`;
  }

  // ---------- paint ----------
  function paint() {
    const step = st.step;
    const info = G_STEPS[step];
    let body = '';
    if (step === 1) body = stepWarm();
    else if (step === 2) body = stepPretest();
    else if (step === 3) body = stepStory();
    else if (step === 4) body = stepRule();
    else if (step === 5) body = stepChecks();
    else if (step === 6) body = stepSay();
    else body = stepLock();
    let label = `Step ${step} of 7 · ${info.en}`;
    if (step === 5 && st.checks?.list.length) label += ` · ${Math.min(st.checks.i, st.checks.list.length - 1) + 1} of ${st.checks.list.length}`;
    const know = step >= 2 && step <= 4 ? html`<button type="button" class="lp-know" data-know>I know this</button>` : '';
    const ch = st.checks;
    let next = 'Continue', disabled = false, nextAttr = 'data-next';
    if (step === 5 && ch?.list.length) {
      const i = Math.min(ch.i, ch.list.length - 1);
      if (!ch.ans[i]) { next = 'Check your answer first'; disabled = true; }
      else if (i < ch.list.length - 1) { next = 'Next'; nextAttr = 'data-chknext'; }
    }
    // v8: no moving on without an answer on the steps that ask for one
    if (step === 1 && st.warm?.items?.length) {
      const live = st.warm.items.filter((it) => app.cards.find((c) => c.id === it.cardId));
      if (live.some((it) => !st.warm.res[it.cardId]?.revealed)) { next = 'Answer these first'; disabled = true; }
    }
    if (step === 2 && !st.pre?.done) { next = 'Answer first (or tap “I don’t know yet”)'; disabled = true; }
    if (step === 6 && !st.say) { next = 'Answer first'; disabled = true; }
    if (step === 7) {
      const more = !lessonSettings(app).split && (data.plan?.words || []).some((x) => !isDoneToday(app, x.id));
      next = more ? 'Continue to words' : 'Finish';
      disabled = !st.lock;
    }
    root.innerHTML = String(html`${topBar({ label, pct: (step / 7) * 100, extra: know })}
      ${info.head ? heading(mode, info.head) : ''}
      <div class="lp-body">${body}</div>
      <div class="lp-foot">
        ${step === 7 && !disabled && (data.plan?.words || []).some((x) => !isDoneToday(app, x.id)) && !lessonSettings(app).split ? html`<a class="btn btn-ghost" href="#/lessons">Later</a>` : ''}
        <button type="button" class="btn btn-primary" ${raw(nextAttr)} ${disabled ? 'disabled' : ''}>${next}</button></div>`);
    if (step === 5) checkHandlers();
    kit.mountRepeats();
  }

  async function go(step) {
    stopSpeaking(); stopAllRepeats(); kit.cancelRec();
    storyTok++; listenUi = {}; // a story still playing is stopped above; don't treat that as "couldn't play"
    if (step > st.step && step < 7) kit.sfx('step'); // step 7 plays 'complete' once it's saved
    st.step = Math.max(1, Math.min(7, step));
    if (st.step === 5) buildChecks();
    save();
    paint();
    window.scrollTo(0, 0);
    if (st.step === 3) checkVoice();
    if (st.step === 7) await safeLockIn();
  }
  async function safeLockIn() {
    try { await lockIn(); } catch (e) {
      console.warn('lock-in failed', e);
      app.toast(`Couldn’t save the lesson: ${e?.message || e}`, { kind: 'error' });
      st.lock = st.lock || { targetId: null, cards: 0, kinds: { fill: 0, say: 0, fix: 0, listen: 0 }, error: true };
    }
    if (kit.alive) paint();
  }

  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button, a');
    if (!b || !root.contains(b)) return;
    if (b.matches('[data-next]')) {
      if (st.step === 7) {
        const more = !lessonSettings(app).split && (data.plan?.words || []).some((x) => !isDoneToday(app, x.id));
        app.navigate(more ? '#/lessons/words' : '#/lessons');
        return;
      }
      go(st.step + 1);
    } else if (b.matches('[data-chknext]')) {
      st.checks.i++; kit.sfx('step'); save(); paint();
    } else if (b.dataset.mcq) {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const name = b.dataset.mcq, i = Number(b.dataset.i);
      if (name === 'comp') { lockSource(); st.comp = { choice: i }; kit.verdictSfx(i === currentComp()?.answer ? 'ok' : 'bad'); }
      else if (name.startsWith('chk:')) {
        const k = Number(name.slice(4)); const c = st.checks.list[k];
        st.checks.ans[k] = { value: i, correct: i === c.answer };
        kit.verdictSfx(i === c.answer ? 'ok' : 'bad');
      } else if (name.startsWith('warm:')) {
        const cardId = name.slice(5);
        const c = app.cards.find((x) => x.id === cardId);
        const item = c && data.content.byId.get(c.lessonId);
        if (item) {
          const words = warmOptions(c, item);
          await gradeWarm(cardId, words[i] === item.word, { choice: i });
          return;
        }
      }
      save(); paint();
    } else if (b.matches('[data-story-play]')) {
      playStory(false);
    } else if (b.matches('[data-story-slow]')) {
      playStory(true);
    } else if (b.matches('[data-story-show]')) {
      lockSource(); listenSt().shown = true; kit.sfx('flip'); save(); paint();
    } else if (b.dataset.wshow) {
      const id2 = b.dataset.wshow;
      kit.cancelRec();
      st.warm.res[id2] = { revealed: true, shown: true };
      await gradeWarm(id2, false, {}, false);
    } else if (b.dataset.wreveal) {
      st.warm.res[b.dataset.wreveal] = { revealed: true }; kit.sfx('flip'); save(); paint();
    } else if (b.dataset.wgrade) {
      await gradeWarm(b.dataset.wgrade, b.dataset.ok === '1');
    } else if (b.matches('[data-preskip]')) {
      kit.cancelRec();
      st.pre = { done: true, said: '', verdict: 'other', note: 'No problem — you’ll know it in a few minutes.' }; save(); paint();
    } else if (b.matches('[data-sayagain]')) {
      st.say = null; kit.ui.say = { typing: false, text: '' }; save(); paint();
    } else if (b.matches('[data-saycheck]')) {
      if (!lastSayInput || kit.busy.say) return;
      st.say = null; kit.busy.say = true; paint();
      try { await kit.handlers.say(lastSayInput); } finally { kit.busy.say = false; if (kit.alive) paint(); }
    } else if (b.dataset.sayself != null && st.say) {
      st.say = { ...st.say, self: b.dataset.sayself === '1' }; kit.sfx(st.say.self ? 'correct' : 'wrong'); save(); paint();
    } else if (b.matches('[data-know]')) {
      const ok = await app.confirm({ title: `Skip ${point.title}?`, body: 'It’s marked as known and won’t come up in your lessons again. You can still practise it anywhere.', ok: 'I know this' });
      if (!ok) return;
      await app.saveProgress(E.progressAfter(app.getProgress(point.id), { id: point.id, kind: 'grammar', lang, source: st.source, status: 'known', finished: false }));
      await saveResume(app, 'grammar', null);
      await dropFromPlan(app, point.id);
      st = null;
      app.toast(`${point.title} marked as known.`);
      app.navigate('#/lessons');
    }
  });

  if (st.step === 5) buildChecks();
  save();
  paint();
  if (st.step === 3) checkVoice();
  if (st.step === 7 && !st.lock) await safeLockIn();
  return () => { kit.destroy(); };
}

// ===============================================================================================================
// Words lesson (3 steps: meet · recall · use)
// ===============================================================================================================
const SCENES = {
  hotel: { role: 'Hotel staff', ja: 'いらっしゃいませ。ご用件をお伺いします。', en: 'Welcome. How can I help you?', title: 'the front desk' },
  restaurant: { role: 'Restaurant staff', ja: 'いらっしゃいませ。ご注文はお決まりですか。', en: 'Welcome. Are you ready to order?', title: 'at the restaurant' },
  shopping: { role: 'Shop assistant', ja: 'いらっしゃいませ。何かお探しですか。', en: 'Welcome. Are you looking for something?', title: 'in a shop' },
  transport: { role: 'Station staff', ja: 'はい、どうされましたか。', en: 'Yes, what’s the matter?', title: 'at the station' },
  sightseeing: { role: 'Tourist information', ja: 'こんにちは。どちらへ行かれますか。', en: 'Hello. Where are you heading?', title: 'at tourist information' },
  problems: { role: 'Staff member', ja: 'どうかなさいましたか。', en: 'Is something wrong?', title: 'asking for help' },
};

export async function renderWords(root, app) {
  root.innerHTML = '<p class="muted small lp-loading">Loading words…</p>';
  const data = await lessonData(app);
  const lang = app.lang();
  const saved = app.settings.lessonResume?.words;
  let st = saved?.v === 1 && Array.isArray(saved.ids) && saved.ids.every((x) => data.content?.byId.get(x)) ? saved : null;
  if (!st) {
    const todo = (data.plan?.words || []).filter((x) => !isDoneToday(app, x.id));
    const list = todo.length ? todo : (data.plan?.words || []);
    if (!data.content || !list.length) {
      root.innerHTML = String(html`${topBar({ label: 'Words', pct: 0 })}<section class="card ls-card"><p class="ls-card-title">No words planned</p>
        <p class="muted">Your plan has no word set today. Change your goals or daily time to get some.</p>
        <a class="btn btn-secondary" href="#/lessons/settings">Lesson settings</a></section>`);
      return () => {};
    }
    st = { v: 1, kind: 'words', ids: list.map((x) => x.id), sources: Object.fromEntries(list.map((x) => [x.id, x.source])),
      reasons: Object.fromEntries(list.map((x) => [x.id, x.reason])), goal: list[0].goal || '', step: 'meet', i: 0,
      r1: { i: 0, ans: {} }, r2: null, use: null, startedAt: Date.now(), date: localDateStr() };
  }
  const items = () => st.ids.map((x) => data.content.byId.get(x)).filter(Boolean);
  let kit = null;
  const save = () => saveResume(app, 'words', st).catch((e) => console.warn('could not save lesson state', e));
  const repaint = () => { if (kit?.alive) paint(); };
  kit = makeKit(root, app, { repaint });
  kit.jaRatio = data.mode === 'ja' ? 0.85 : data.mode === 'mixed' ? 0.5 : 0;
  /** Spellings of a word to highlight (conjugated stems via lesson-ai's wordForms when loaded). */
  const forms = (it) => { try { const f = kit.la?.wordForms?.(it); if (Array.isArray(f) && f.length) return f; } catch { /* */ } return [it.word, it.reading].filter(Boolean); };
  const exampleFor = (it) => (st.ex?.[it.id]?.ja ? st.ex[it.id] : it.example || { ja: '', en: '' });

  // personalised examples (optional; ≤ 1 call)
  if (!st.ex && !st.exTried && kit.aiReady()) {
    const ls = lessonSettings(app);
    kit.ai('personaliseWords', { words: items(), goals: ls.goals, topics: ls.topics }).then((r) => {
      const ok = {};
      for (const it of items()) {
        const x = r?.[it.id];
        // lesson-ai already checks that each sentence uses its word (conjugated forms included)
        if (x?.ja && String(x.ja).trim()) ok[it.id] = { ja: String(x.ja), en: String(x.en || '') };
      }
      st.ex = ok;
    }, (e) => { if (e?.code !== 'aborted') console.warn('personaliseWords fell back to built-in examples', e?.code || e?.message || e); })
      .finally(() => { st.exTried = true; if (kit.alive) { save(); if (st.step === 'meet') repaint(); } });
  }

  const goalInfo = data.content.goals[st.goal];

  function stepMeet() {
    const list = items();
    const i = Math.min(st.i, list.length - 1);
    const it = list[i];
    const ex = exampleFor(it);
    return html`<div class="wd-chips" role="list">${list.map((w, k) => html`<span role="listitem" class="wd-chip${k === i ? ' on' : k < i ? ' seen' : ''}" lang="${lang}">${w.word}</span>`)}</div>
      <section class="card lp-card wd-main">
        <span class="wd-reading" lang="${lang}">${it.reading}</span>
        <span class="wd-word" lang="${lang}">${it.word}</span>
        <span class="wd-meaning">${it.meaning}</span>
        <button type="button" class="btn btn-secondary btn-small wd-listen" data-speak="${it.word}">${raw(SPEAKER)} Listen</button>
        <button type="button" class="lp-know wd-know" data-wknow="${it.id}">I already know this</button>
      </section>
      <section class="card lp-card">
        <span class="lp-card-label">Why this word: ${st.reasons?.[it.id] ? st.reasons[it.id].replace(/^From your goal: /, 'your goal is ').toLowerCase() : 'useful for your goals'}${it.topic ? ` · ${topicLabel(it.topic).toLowerCase()}` : ''}</span>
        ${(it.kanji || []).map((k) => html`<div class="wd-kanji"><b lang="${lang}">${k.k}</b><span>${k.note}</span></div>`)}
      </section>
      ${ex.ja || it.hear?.ja ? html`<section class="card lp-card">
        <span class="lp-card-label">${it.hear?.ja ? 'What you’ll say · and hear (keigo)' : 'In a sentence'}</span>
        ${ex.ja ? html`<p class="wd-line" lang="${lang}">${marked(ex.ja, null, forms(it))}<button type="button" class="lp-mini" data-speak="${ex.ja}" aria-label="Hear it">${raw(SPEAKER)}</button></p>
          ${ex.en ? html`<p class="small muted">${ex.en}</p>` : ''}` : ''}
        ${it.hear?.ja ? html`<p class="wd-line wd-hear" lang="${lang}">${it.hear.ja}<button type="button" class="lp-mini" data-speak="${it.hear.ja}" aria-label="Hear it">${raw(SPEAKER)}</button></p>
          ${it.hear.en ? html`<p class="small muted">${it.hear.en}</p>` : ''}` : ''}
      </section>` : ''}`;
  }

  function stepR1() {
    const list = items();
    const i = Math.min(st.r1.i, list.length - 1);
    const it = list[i];
    const q = E.wordMcq(it, data.content.items.filter((x) => list.includes(x)).length >= 4 ? list : data.content.items, st.date);
    const choice = st.r1.ans[it.id] ?? null;
    const right = Object.entries(st.r1.ans).filter(([id, v]) => {
      const w = data.content.byId.get(id); const qq = E.wordMcq(w, data.content.items.filter((x) => list.includes(x)).length >= 4 ? list : data.content.items, st.date);
      return v === qq.answer;
    }).length;
    const say = it.hear?.ja && it.hear.ja.includes(it.word) ? it.hear.ja : it.word;
    return html`<section class="card lp-card">
      <div class="lp-card-row"><span class="lp-card-label">Round 1 · Listen and pick</span><span class="small muted">${right} / ${list.length}</span></div>
      <button type="button" class="wd-listen-q" data-speak="${say}">${raw(SPEAKER)}<span lang="${lang}">「${say}」</span> <span class="muted">means…</span></button>
      ${mcqButtons(`r1:${it.id}`, q.options, q.answer, choice, lang)}
      ${choice != null ? verdictLine(choice === q.answer ? 'ok' : 'bad', html`<b lang="${lang}">${it.word}</b>（${it.reading}） — ${it.meaning}`) : ''}
    </section>`;
  }

  function r2Init() {
    if (st.r2) return;
    st.r2 = { queue: st.ids.slice(), i: 0, res: {}, retried: [] };
  }
  function stepR2() {
    const R = st.r2;
    const id = R.queue[R.i];
    const it = id && data.content.byId.get(id);
    const results = Object.entries(R.res);
    const cur = it ? R.cur : null;
    return html`${it ? html`<section class="card lp-card">
        <span class="lp-card-label">Round 2 · say it${R.retried.includes(id) && R.i >= st.ids.length ? ' · again' : ''}</span>
        <span class="lp-q">“${it.meaning}”</span>
        ${exampleFor(it).en ? html`<span class="small muted">(e.g. ${exampleFor(it).en})</span>` : ''}
        ${cur ? html`<div class="lp-answer" lang="${lang}">${it.word}<span class="muted small">（${it.reading}）</span>
            <button type="button" class="icon-btn lp-play" data-speak="${it.word}" aria-label="Hear it">${raw(SPEAKER)}</button></div>
          ${cur.said ? html`<p class="small muted">You ${cur.mode === 'voice' ? 'said' : 'wrote'}: <span lang="${lang}">${cur.said}</span></p>` : ''}
          ${cur.correct == null ? html`<p class="small muted">${cur.note || 'Did you get it?'}</p><div class="btn-row"><button class="btn btn-ghost btn-small" data-r2grade="0">Not quite</button><button class="btn btn-secondary btn-small" data-r2grade="1">Got it</button></div>`
            : verdictLine(cur.correct ? 'ok' : 'bad', cur.correct ? 'Got it.' : 'Not this time — it comes again at the end.')}`
        : html`${kit.answerBox(`r2:${id}`, { say: 'Tap and say it' })}<button type="button" class="lp-link" data-r2show>Show me</button>`}
      </section>` : html`<section class="card lp-card"><p>Round 2 done.</p></section>`}
      ${results.length ? html`<section class="card lp-card wd-results">${results.map(([wid, r]) => {
        const w = data.content.byId.get(wid);
        // v8: a word still to be asked (the current card, or coming again later) shows its English, not the answer
        const pending = (wid === id && !cur) || R.queue.slice(R.i + 1).includes(wid);
        return html`<div class="wd-res"><span class="${r.correct ? 'ok' : 'bad'}">${raw(r.correct ? CHECK : CROSS)}${pending ? html`<span class="muted">“${w?.meaning}” <span class="small">· answer hidden</span></span>` : html`<span lang="${lang}">${w?.word}</span>`}</span>
          <span class="small muted">${r.correct ? (r.retry ? 'got it the second time' : 'easy · back tomorrow') : R.retried.includes(wid) && !R.queue.slice(R.i + 1).includes(wid) ? 'stays in Review today' : 'again at the end'}</span></div>`;
      })}</section>` : ''}`;
  }
  function r2Handlers() {
    const R = st.r2;
    const id = R?.queue[R.i];
    if (!id) return;
    kit.handlers[`r2:${id}`] = async (input) => {
      const it = data.content.byId.get(id);
      const accept = [it.word, it.reading].filter(Boolean);
      const cur = { mode: input.wavBlob ? 'voice' : 'text', said: input.text || '', correct: null, note: '' };
      if (input.text) {
        const n = E.normaliseAnswer(input.text);
        cur.correct = kit.match(input.text, accept) || accept.some((a) => n.includes(E.normaliseAnswer(a)));
      } else {
        try {
          const r = await kit.ai('checkUseWords', { words: [it], scenario: { ja: '', en: `Say the ${lang === 'ko' ? 'Korean' : 'Japanese'} for: ${it.meaning}` }, wavBlob: input.wavBlob, durationSec: input.durationSec });
          cur.said = String(r?.heard || '');
          cur.correct = !!r?.used?.[it.id] || accept.some((a) => E.normaliseAnswer(cur.said).includes(E.normaliseAnswer(a)));
        } catch (e) {
          if (e?.code === 'aborted') return;
          cur.correct = null; // self-check
          cur.note = e?.code === 'no_key' ? 'Did you say it? (Spoken checks need a Gemini key.)' : `${aiMessage(e)} Did you say it?`;
        }
      }
      R.cur = cur;
      if (cur.correct != null) { r2Record(id, cur.correct); kit.sfx(cur.correct ? 'correct' : 'wrong'); }
      save();
    };
  }
  function r2Record(id, correct) {
    const R = st.r2;
    const retry = R.retried.includes(id);
    R.res[id] = { correct, retry, firstTry: retry ? (R.res[id]?.firstTry ?? false) : correct };
    if (!correct && !retry) { R.retried.push(id); R.queue.push(id); }
  }

  function useWords() {
    if (st.use?.words) return st.use.words;
    const R = st.r2 || { res: {} };
    const missed = st.ids.filter((x) => R.res[x] && !R.res[x].firstTry);
    const order = [...missed, ...st.ids.filter((x) => !missed.includes(x))];
    // Only pair words from the same topic, so one situation can use both (お水 + 注文, not お水 + 約束) — and never
    // two that clash in one reply: a polite + a casual word (안녕하세요 + 안녕), or two set phrases (greetings etc.).
    const reg = (w) => /반말|casual|slang|タメ口|friends only/i.test(w?.meaning || '') ? 'casual' : /polite|formal|keigo|敬語|honorific|존댓말/i.test(w?.meaning || '') ? 'polite' : '';
    const clash = (x, y) => {
      const a = data.content.byId.get(x), b = data.content.byId.get(y);
      const ra = reg(a), rb = reg(b);
      if (ra && rb && ra !== rb) return true;
      if (a?.pos === 'expression' && b?.pos === 'expression') return true;
      return false;
    };
    for (const a of order) {
      const ta = data.content.byId.get(a)?.topic;
      const b = order.find((x) => x !== a && data.content.byId.get(x)?.topic === ta && !clash(a, x));
      if (b) return [a, b];
    }
    return order.slice(0, 1);
  }
  function scene() {
    if (st.use?.scene) return st.use.scene;           // written by Gemini for these exact words
    if (st.use?.scenePending) return null;
    const ws = useWords().map((x) => data.content.byId.get(x));
    // the fixed opener only when it fits every word: same topic, and that topic has an opener
    const topic = ws[0]?.topic;
    return ws.every((w) => w?.topic === topic) ? (SCENES[topic] || null) : null;
  }
  async function writeScene() {
    if (!st.use || st.use.scene || st.use.sceneTried) return;
    st.use.sceneTried = true;
    if (!app.settings.apiKey || navigator.onLine === false) return;
    st.use.scenePending = true; if (kit.alive) paint();
    try {
      const ws = useWords().map((x) => data.content.byId.get(x));
      const sc = await kit.ai('writeUseScenario', { words: ws, goal: st.goal });
      if (sc?.ja && st.use) {
        st.use.scene = sc;
        // Gemini judged the pair can't share one reply → keep only the word it fits the scene to
        if (Array.isArray(sc.use) && sc.use.length && sc.use.length < ws.length) {
          const keep = ws.filter((w) => sc.use.includes(w.word)).map((w) => w.id);
          if (keep.length) st.use.words = keep;
        }
      }
    } catch (e) { console.warn('use scenario fell back', e?.code || e?.message || e); }
    if (st.use) delete st.use.scenePending;
    save(); if (kit.alive) paint();
  }
  function stepUse() {
    const ws = useWords().map((x) => data.content.byId.get(x));
    const sc = scene();
    const u = st.use || {};
    const r = u.result;
    return html`<section class="card lp-card">
        ${sc ? html`<div class="lp-card-row"><span class="lp-card-label">${sc.role}</span><button type="button" class="icon-btn lp-play" data-speak="${sc.ja}" aria-label="Hear it">${raw(SPEAKER)}</button></div>
          <span class="lp-q" lang="${lang}">${sc.ja}</span><span class="small muted">${sc.en}</span>`
          : u.scenePending ? html`<span class="lp-q muted">Setting the scene…</span>`
          : html`<span class="lp-q">Make one sentence using ${ws.length > 1 ? 'both words' : 'this word'}: <b lang="${lang}">${ws.map((w) => w.word).join('・')}</b></span>`}
        ${sc ? html`<p class="small muted lp-use-task">Reply using <b lang="${lang}">${ws.map((w) => w.word).join('・')}</b>.</p>` : ''}
        ${r || u.scenePending ? '' : kit.answerBox('use', { say: sc ? 'Tap to reply' : 'Tap to answer' })}
      </section>
      ${r ? html`<section class="card lp-card lp-said">
        <span class="lp-card-label">${r.mode === 'voice' ? 'You said' : 'You wrote'}</span>
        ${r.heard ? html`<span class="lp-said-ja" lang="${lang}">${marked(r.heard, null, ws.flatMap(forms))}</span>` : ''}
        ${r.checked ? html`${ws.every((w) => r.used?.[w.id]) ? verdictLine(r.natural ? 'ok' : 'close', r.natural ? (ws.length > 1 ? 'Both words, natural' : 'Used it naturally') : (ws.length > 1 ? 'Both words — small fixes below' : 'Used it — small fixes below'))
            : verdictLine('close', html`Not used yet: <b lang="${lang}">${ws.filter((w) => !r.used?.[w.id]).map((w) => w.word).join('、')}</b>`)}
          ${(r.fixes || []).map((f) => verdictLine('close', html`<span lang="${lang}">${f.from} → <b>${f.to}</b></span>${f.note ? `. ${f.note}` : ''}`))}
          ${r.better ? html`<p class="lp-better"><span class="small muted">A native would say</span><br><b lang="${lang}">${r.better}</b></p>` : ''}
          ${r.feedback ? html`<p class="small">${r.feedback}</p>` : ''}`
          : html`${r.local ? verdictLine(r.local.kind, r.local.text) : ''}${r.note ? html`<p class="small muted">${r.note}</p>` : ''}`}
        <button type="button" class="btn btn-ghost btn-small" data-useagain>Answer again</button>
      </section>` : ''}
      ${st.lock ? summaryCard() : ''}`;
  }
  kit.handlers.use = async (input) => {
    const ws = useWords().map((x) => data.content.byId.get(x));
    const sc = scene();
    const base = { mode: input.wavBlob ? 'voice' : 'text', heard: input.text || '' };
    try {
      const r = await kit.ai('checkUseWords', { words: ws, scenario: sc ? { ja: sc.ja, en: sc.en } : { ja: '', en: ws.length > 1 ? 'One sentence using both words.' : 'One sentence using this word.' },
        ...(input.wavBlob ? { wavBlob: input.wavBlob, durationSec: input.durationSec } : { text: input.text }) });
      st.use = { ...st.use, words: useWords(), result: { ...base, checked: true, heard: String(r?.heard || base.heard), used: r?.used || {}, natural: !!r?.natural, better: String(r?.better || ''),
        fixes: Array.isArray(r?.fixes) ? r.fixes.filter((f) => f && f.from && f.to).slice(0, 4) : [], feedback: String(r?.feedback || '') } };
    } catch (e) {
      if (e?.code === 'aborted') return;
      const why = e?.code === 'no_key' ? 'Spoken answers are checked with a Gemini key (Settings).' : aiMessage(e);
      if (input.text) {
        const n = E.normaliseAnswer(input.text);
        const missing = ws.filter((w) => !n.includes(E.normaliseAnswer(w.word)) && !(w.reading && n.includes(E.normaliseAnswer(w.reading))));
        st.use = { ...st.use, words: useWords(), result: { ...base, checked: false,
          local: missing.length ? { kind: 'close', text: `Not used yet: ${missing.map((w) => w.word).join('、')}` } : { kind: 'ok', text: 'Both words used.' },
          note: `${why} Only the words were checked here.` } };
      } else {
        st.use = { ...st.use, words: useWords(), result: { ...base, checked: false, note: `${why} Well done for saying it out loud.` } };
      }
    }
    save();
    const ur = st.use.result;
    kit.verdictSfx(ur.checked ? (ws.every((w) => ur.used?.[w.id]) && ur.natural ? 'ok' : 'close') : ur.local?.kind || '');
  };

  async function lockWords() {
    if (st.lock) return;
    const streakBefore = app.streaks().current;
    const list = items();
    let made = 0;
    const back = { tomorrow: [], later: [] };
    for (const it of list) {
      let cards = [];
      try { cards = await app.addLessonCards([E.vocabCardSpec(it, exampleFor(it))], `lesson:${it.id}`); } catch (e) { console.warn('word card failed', e); }
      made += cards.length;
      // right first time in round 2 → first review tomorrow; otherwise it stays due today
      const firstTry = st.r2?.res?.[it.id]?.firstTry;
      for (const c of cards) {
        if (firstTry) {
          const up = srsReview(c, 'good');
          await app.db.putCard(up);
          const k = app.cards.findIndex((x) => x.id === c.id); if (k >= 0) app.cards[k] = up;
        }
      }
      (firstTry ? back.later : back.tomorrow).push(it.word);
    }
    if (made) app.emit('cards');
    await app.saveProgress(list.map((it) => E.progressAfter(app.getProgress(it.id), { id: it.id, kind: 'vocab', lang, source: st.sources?.[it.id] === 'weak' ? 'weak' : st.sources?.[it.id] || 'goal', status: 'learning' })));
    st.lock = { cards: made, back, minutes: Math.max(1, Math.round((Date.now() - (st.startedAt || Date.now())) / 60000)), at: Date.now() };
    await saveResume(app, 'words', null);
    kit.sfx('complete');
    import('../decor.js').then((d) => d.stamp(null, 'complete', { app, delay: 380 })).catch(() => {}); // 完 seal
    celebrateStreak(app, streakBefore);
  }
  function summaryCard() {
    const L = st.lock;
    const g = (data.plan?.grammar || []).filter((x) => isDoneToday(app, x.id)).length;
    const n = st.ids.length;
    const soon = L.back.tomorrow;
    return html`<section class="card lp-card lp-summary">
      <span class="ls-card-title">Today: ${g ? `${g} pattern${g > 1 ? 's' : ''} · ` : ''}${n} words · done in ${L.minutes} min</span>
      <span class="small muted">${soon.length ? html`<span lang="${lang}">${soon.join('、')}</span> ${soon.length === 1 ? 'comes' : 'come'} back today in Review. ` : ''}${L.back.later.length ? `${soon.length ? 'The other' : 'All'} ${L.back.later.length} return over the next week. ` : ''}${L.cards ? `${L.cards} card${L.cards === 1 ? ' is' : 's are'} in Review (with audio when you send them to Anki).` : ''}
        ${goalInfo && st.goal === 'travel' ? ' Want more travel practice? Try a scenario in 練習.' : ''}</span></section>`;
  }

  function paint() {
    const list = items();
    let label, pct, head = null, body, next = 'Continue', disabled = false, attr = 'data-next';
    if (st.step === 'meet') {
      const i = Math.min(st.i, list.length - 1);
      label = `Words${goalInfo ? ` · ${goalInfo.ja} ${goalInfo.en.replace(/ &.*$/, '')}` : ''} · ${i + 1} of ${list.length}`;
      pct = ((i + 1) / list.length) * 33;
      body = stepMeet();
      next = i < list.length - 1 ? 'Next word' : 'Start recall';
    } else if (st.step === 'r1') {
      const i = Math.min(st.r1.i, list.length - 1);
      label = 'Words · Recall · round 1 of 2';
      pct = 33 + ((i + 1) / list.length) * 17;
      head = { en: 'Listen and pick', ja: '聞いて選ぼう', sub: 'Hear it, then choose what it means.' };
      body = stepR1();
      const answered = st.r1.ans[list[i].id] != null;
      disabled = !answered;
      next = answered ? (i < list.length - 1 ? 'Next' : 'Round 2') : 'Pick an answer';
    } else if (st.step === 'r2') {
      const R = st.r2;
      label = 'Words · Recall · round 2 of 2';
      pct = 50 + Math.min(1, R.i / Math.max(1, R.queue.length)) * 25;
      head = { en: 'Now say it yourself', ja: '自分で言ってみよう', sub: 'Round 1 was listen-and-pick. Round 2 is the harder direction: English → you say it.' };
      body = stepR2();
      const doneQ = R.i >= R.queue.length;
      const answered = R.cur && R.cur.correct != null;
      disabled = !doneQ && !answered;
      next = doneQ ? 'Continue' : answered ? 'Next' : 'Answer first';
    } else {
      label = 'Words · Use them';
      pct = st.lock ? 100 : 85;
      const ws = useWords().map((x) => data.content.byId.get(x));
      const sc = scene();
      head = { en: sc ? `Role-play: ${sc.title || sc.role || 'reply'}` : 'Use them', ja: sc ? 'ロールプレイ' : '使ってみよう',
        sub: html`${sc ? `Reply in ${lang === 'ko' ? 'Korean' : 'Japanese'}. ` : ''}Use ${ws.map((w, k) => html`${k ? ' and ' : ''}<b lang="${lang}">${w.word}</b>`)}.` };
      body = stepUse();
      next = st.lock || st.use?.result ? 'Finish' : 'Answer first';
      disabled = !st.lock && !st.use?.result;
    }
    root.innerHTML = String(html`${topBar({ label, pct })}
      ${head ? heading(data.mode, head) : ''}
      <div class="lp-body">${body}</div>
      <div class="lp-foot"><button type="button" class="btn btn-primary" ${raw(attr)} ${disabled ? 'disabled' : ''}>${next}</button></div>`);
    if (st.step === 'r2') r2Handlers();
    kit.mountRepeats();
  }

  async function advance() {
    stopSpeaking(); kit.cancelRec();
    const list = items();
    if (st.step !== 'use') kit.sfx('step'); // finishing plays 'complete' instead
    if (st.step === 'meet') {
      if (st.i < list.length - 1) st.i++; else st.step = 'r1';
    } else if (st.step === 'r1') {
      if (st.r1.i < list.length - 1) st.r1.i++; else { st.step = 'r2'; r2Init(); }
    } else if (st.step === 'r2') {
      const R = st.r2;
      if (R.i < R.queue.length) { R.i++; R.cur = null; }
      if (R.i >= R.queue.length) { st.step = 'use'; st.use = { words: useWords() }; writeScene(); }
    } else if (st.step === 'use') {
      if (!st.lock) {
        try { await lockWords(); } catch (e) {
          console.warn('words lock-in failed', e);
          app.toast(`Couldn’t save the words: ${e?.message || e}`, { kind: 'error' });
          st.lock = st.lock || { cards: 0, back: { tomorrow: [], later: [] }, minutes: 1, error: true };
        }
        if (kit.alive) { paint(); window.scrollTo(0, document.body.scrollHeight); }
        return;
      }
      app.navigate('#/lessons');
      return;
    }
    save(); paint(); window.scrollTo(0, 0);
  }

  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.matches('[data-next]')) advance();
    else if (b.dataset.wknow) {
      const wid = b.dataset.wknow;
      const it = data.content.byId.get(wid);
      await app.saveProgress(E.progressAfter(app.getProgress(wid), { id: wid, kind: 'vocab', lang, source: st.sources?.[wid] || 'goal', status: 'known', finished: false }));
      // Swap in the next word for your goals (same topic first) so the set keeps its size.
      const repl = await replaceWordInPlan(app, wid, st.ids);
      const k = st.ids.indexOf(wid);
      if (repl) {
        st.ids[k] = repl.id; st.sources[repl.id] = repl.source; st.reasons[repl.id] = repl.reason;
      } else {
        st.ids.splice(k, 1);
        st.i = Math.min(st.i, Math.max(0, st.ids.length - 1));
      }
      if (st.ex) delete st.ex[wid];
      app.toast(`${it?.word || 'Word'} marked as known${repl ? ` — swapped in ${repl.item.word}` : ''}.`);
      if (!st.ids.length) { await saveResume(app, 'words', null).catch(() => {}); app.navigate('#/lessons'); return; }
      save(); paint();
    } else if (b.dataset.mcq?.startsWith('r1:')) {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const wid = b.dataset.mcq.slice(3), list = items(), w = data.content.byId.get(wid);
      st.r1.ans[wid] = Number(b.dataset.i);
      if (w) kit.sfx(Number(b.dataset.i) === E.wordMcq(w, data.content.items.filter((x) => list.includes(x)).length >= 4 ? list : data.content.items, st.date).answer ? 'correct' : 'wrong');
      save(); paint();
    } else if (b.matches('[data-r2show]')) {
      kit.cancelRec();
      const id = st.r2.queue[st.r2.i];
      st.r2.cur = { mode: 'text', said: '', correct: false };
      r2Record(id, false); save(); paint();
    } else if (b.dataset.r2grade) {
      const id = st.r2.queue[st.r2.i];
      st.r2.cur = { ...st.r2.cur, correct: b.dataset.r2grade === '1' };
      r2Record(id, st.r2.cur.correct); kit.sfx(st.r2.cur.correct ? 'correct' : 'wrong'); save(); paint();
    } else if (b.matches('[data-useagain]')) {
      st.use = { ...st.use, result: null }; kit.ui.use = { typing: false, text: '' }; save(); paint();
    }
  });

  save();
  paint();
  if (st.step === 'use' && !st.use?.result) writeScene();
  return () => { kit.destroy(); };
}
