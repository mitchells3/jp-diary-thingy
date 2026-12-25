// hangul.js — 한글 Hangul trainer (Korean track, Learn hub). Untimed, small sets, audio via the app's tts module.
//   #/hangul            → the path: letter sets (vowels, consonants, double consonants, compound vowels, 받침) +
//                         sound-change rules (연음, 경음화, 비음화, ㅎ), each with its best score
//   #/hangul/<id>       → one set: meet the letters (hear each, example word) → a mixed drill round
//                         (see → pick the sound · hear → pick the syllable · build a syllable · read real words ·
//                         which final sound · how is it really said) → result (saved in settings.hangulProgress)
// Pure logic (sets, compose, pronounce, romanize, drills) lives in js/hangul.js.
import { html, raw } from '../util.js';
import { speak, stopSpeaking, unlockTTS, activeEngine, koreanVoiceInfo } from '../tts.js';
import { announce, captureFocus } from '../a11y.js';
import * as H from '../hangul.js';
import { icons } from './icons.js';

let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const sfx = (name, app) => { try { SFX?.play(name, { app }); } catch { /* */ } };

const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';
const ko = (text, cls = '') => html`<span lang="ko"${cls ? raw(` class="${cls}"`) : ''}>${text}</span>`;

function ensureCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href$="css/korean.css"]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = new URL('../../css/korean.css', import.meta.url).href;
  document.head.appendChild(l);
}

function head(sub = '', back = '') {
  return html`<header class="page-head">${back ? html`<a class="back-btn" href="${back}" aria-label="Back">${raw(icons.back)}</a>` : ''}<div>
    <p class="eyebrow">한글 · Hangul${sub ? ` · ${sub}` : ''}</p><h1><span lang="ko">한글</span> trainer</h1></div></header>`;
}

const progressOf = (app) => (app.settings.hangulProgress && typeof app.settings.hangulProgress === 'object' ? app.settings.hangulProgress : {});
const ALL = () => [...H.HANGUL_SETS.map((s) => ({ id: s.id, title: s.title, sub: s.sub, kind: s.kind, badge: s.kind === 'batchim' ? '받' : s.sub.split(' ')[0] })),
  ...H.SOUND_RULES.map((r) => ({ id: r.id, title: r.title, sub: r.words.slice(0, 3).map((w) => w.word).join(' · '), kind: 'rule', badge: [...r.ko][0] }))];

/** Can we play Korean audio here? Gemini voice, or a Korean device voice. */
async function hearInfo() {
  if (activeEngine() === 'gemini') return { ok: true, how: 'gemini' };
  try { const v = await koreanVoiceInfo(); return { ok: !!v.available, how: v.available ? 'device' : 'none' }; } catch { return { ok: false, how: 'none' }; }
}

export async function render(root, app, param) {
  ensureCss();
  const id = String(param || '');
  if (id && (H.setById(id) || H.ruleById(id))) return renderSet(root, app, id);
  return renderHome(root, app);
}

// ---------------------------------------------------------------------------------------------------------------
// Home: the path
// ---------------------------------------------------------------------------------------------------------------
async function renderHome(root, app) {
  const prog = progressOf(app);
  const list = ALL();
  const next = list.find((x) => !prog[x.id]?.done) || list[0];
  const hear = await hearInfo();
  const row = (x) => {
    const p = prog[x.id];
    const status = p ? `${p.done ? 'Done' : 'Tried'} · best ${p.best}%` : 'Not started';
    return html`<li><a class="ko-set${p?.done ? ' done' : ''}${x.id === next.id ? ' next' : ''}" href="#/hangul/${x.id}" data-set="${x.id}">
      <span class="ko-set-sub" lang="ko" aria-hidden="true">${x.badge}</span>
      <span class="ko-set-main"><b>${x.title}</b><span class="small muted"><span lang="ko">${x.sub}</span></span></span>
      <span class="ko-set-status small ${p?.done ? 'ok' : 'muted'}">${status}${x.id === next.id ? html`<span class="sr-only"> — up next</span>` : ''}</span></a></li>`;
  };
  root.innerHTML = String(html`${head()}
    <section class="card ko-intro">
      <p>Korean letters are built to be learned fast: each block is one syllable, put together from a consonant, a vowel and sometimes a final consonant (<span lang="ko">ㅎ + ㅏ + ㄴ = 한</span>). Go through the sets in order — no timers, replay anything as often as you like.</p>
      ${hear.ok ? '' : html`<p class="small ko-warn" role="note">No Korean voice found on this device, so listening questions show the romanization instead. To hear Korean, add a Korean voice in your phone’s settings (iPhone: Settings → Accessibility → Spoken Content → Voices → Korean; Android: Settings → Text-to-speech → install Korean) or turn on the Gemini voice in Settings.</p>`}
      <a class="btn btn-primary" href="#/hangul/${next.id}" data-start>${prog[next.id] ? 'Continue' : 'Start'}: ${next.title}</a>
    </section>
    <h2 class="section-title">Letters</h2>
    <ol class="ko-sets">${list.filter((x) => x.kind !== 'rule').map(row)}</ol>
    <h2 class="section-title">Sound rules <span class="small muted">— how words are really said</span></h2>
    <ol class="ko-sets">${list.filter((x) => x.kind === 'rule').map(row)}</ol>
    <p class="small muted">Then: <a href="#/lessons">today’s Korean lesson →</a></p>`);
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// One set: meet → drill → result
// ---------------------------------------------------------------------------------------------------------------
async function renderSet(root, app, id) {
  const set = H.setById(id);
  const rule = H.ruleById(id);
  const title = set ? set.title : rule.title;
  const hear = await hearInfo();
  const st = { phase: 'meet', i: 0, qs: [], ans: [], build: {}, seed: `${id}|${Date.now()}` };
  let alive = true;
  const rate = () => Math.min(1, Number(app.settings.ttsRate) || 0.95) * 0.9;
  const say = (text) => { if (!text) return; try { unlockTTS(); } catch { /* */ } speak(String(text), { rate: rate() }); };

  function meetView() {
    if (rule) {
      return html`<section class="card ko-meet"><h2 class="card-title"><span lang="ko">${rule.ko}</span> · ${rule.title}</h2><p>${rule.rule}</p>
        <ul class="ko-rule-words">${rule.words.map((w) => { const p = H.pronounce(w.word); return html`<li>
          <button type="button" class="ko-play" data-say="${w.word}" aria-label="Hear ${w.word}">${raw(PLAY)}</button>
          ${ko(w.word, 'ko-word')} ${p !== w.word ? html`<span aria-hidden="true">→</span> <span class="ko-pron" lang="ko">[${p}]</span>` : ''}
          <span class="small muted">${H.romanize(w.word)} · ${w.en}</span></li>`; })}</ul></section>`;
    }
    return html`<section class="card ko-meet"><p>${set.intro}</p></section>
      <ul class="ko-letters">${set.items.map((it) => html`<li class="card ko-letter">
        <button type="button" class="ko-big" data-say="${it.say}" aria-label="${it.ch}: sounds like ${it.sound}. Play ${it.say}"><span lang="ko">${it.ch}</span></button>
        <span class="ko-letter-main"><b class="ko-sound">${it.sound}</b> <span class="small">${it.hint}</span>
          ${it.spell ? html`<span class="small muted">Spelled: ${ko(it.spell)}</span>` : ''}
          ${it.ex ? html`<span class="ko-ex"><button type="button" class="ko-play" data-say="${it.ex.word}" aria-label="Hear ${it.ex.word}">${raw(PLAY)}</button>
            ${ko(it.ex.word, 'ko-word')} <span class="small muted">${H.romanize(it.ex.word)} · ${it.ex.en}</span></span>` : ''}</span></li>`)}</ul>`;
  }

  function questionView() {
    const q = st.qs[st.i];
    const done = st.ans[st.i];
    const n = st.i + 1, N = st.qs.length;
    const opts = (labelFn, isKo) => html`<div class="ko-opts" role="group" aria-labelledby="ko-q">${q.options.map((o, k) => {
      const cls = done ? (k === q.answer ? ' right' : k === done.pick ? ' wrong' : '') : '';
      return html`<button type="button" class="ko-opt${cls}" data-pick="${k}" ${done ? raw('aria-disabled="true"') : ''} ${isKo ? raw('lang="ko"') : ''}
        ${done && k === q.answer ? raw('aria-describedby="ko-fb"') : ''}>${labelFn(o)}</button>`; })}</div>`;
    let prompt, body;
    if (q.type === 'see') {
      prompt = html`What sound does this letter make?`;
      body = html`<p class="ko-show" lang="ko" aria-label="${q.ch}">${q.ch}</p>${opts((o) => o)}`;
    } else if (q.type === 'hear') {
      const audio = q.canHear && hear.ok;
      prompt = audio ? html`Listen. Which syllable is it?` : html`Which syllable is <b>${q.roman}</b>?`;
      body = html`${audio ? html`<button type="button" class="btn btn-secondary ko-hear" data-say="${q.say}">${raw(PLAY)} Play again</button>` : ''}${opts((o) => o, true)}`;
    } else if (q.type === 'final') {
      prompt = html`Which final sound does this syllable end in?`;
      body = html`<p class="ko-show" lang="ko">${q.syl}</p>${opts((o) => o)}`;
    } else if (q.type === 'read') {
      prompt = html`Read this word. How is it said?`;
      body = html`<p class="ko-show ko-show-word" lang="ko">${q.word}</p>${opts((o) => o)}`;
    } else if (q.type === 'rule') {
      prompt = html`How is <span lang="ko">${q.word}</span> really pronounced?`;
      body = html`<p class="ko-show ko-show-word" lang="ko">${q.word}</p>${opts((o) => `[${o}]`, true)}`;
    } else if (q.type === 'build') {
      const b = st.build;
      const built = b.cho && b.jung ? H.compose(b.cho, b.jung, b.jong || '') : '';
      const audio = hear.ok;
      prompt = html`Build the syllable <b>${q.roman}</b>${audio ? ' (tap ▶ to hear it)' : ''}`;
      const row = (slot, label, list) => html`<div class="ko-blocks" role="group" aria-label="${label}"><span class="small muted">${label}</span>
        ${list.map((j) => html`<button type="button" class="ko-block${b[slot] === j ? ' on' : ''}" data-block="${slot}" data-j="${j}" aria-pressed="${b[slot] === j}" ${done ? raw('aria-disabled="true"') : ''} lang="ko">${j || '—'}</button>`)}</div>`;
      body = html`${audio ? html`<button type="button" class="btn btn-secondary ko-hear" data-say="${q.say}">${raw(PLAY)} Hear it</button>` : ''}
        ${row('cho', 'First consonant', q.cho)}${row('jung', 'Vowel', q.jung)}${q.jong.length ? row('jong', 'Final consonant', q.jong) : ''}
        <p class="ko-built" aria-live="polite"><span class="small muted">Your block:</span> <span lang="ko" class="ko-built-syl">${built || '·'}</span></p>
        ${done ? '' : html`<button type="button" class="btn btn-primary" data-check ${b.cho && b.jung && (!q.jong.length || b.jong) ? '' : raw('disabled')}>Check</button>`}`;
    }
    const right = done && done.right;
    const fb = done ? html`<div id="ko-fb" class="ko-fb ${right ? 'ok' : 'bad'}" role="status">
        <p><b>${right ? '✓ Right' : '✗ Not quite'}</b> — ${feedback(q)}</p>
        ${q.say || q.word ? html`<button type="button" class="btn btn-ghost btn-small" data-say="${q.say || q.word}">${raw(PLAY)} Hear it</button>` : ''}
        <button type="button" class="btn btn-primary" data-next>${n < N ? 'Next' : 'See results'}</button></div>` : '';
    return html`<section class="card ko-q" aria-labelledby="ko-q">
      <div class="ko-q-top"><span class="small muted" data-lp-step>Question ${n} of ${N}</span>
        <span class="ko-bar" aria-hidden="true"><i style="width:${Math.round((st.i / N) * 100)}%"></i></span></div>
      <h2 id="ko-q" class="ko-q-prompt">${prompt}</h2>${body}${fb}</section>`;
  }

  function feedback(q) {
    if (q.type === 'see') return html`${ko(q.ch)} is <b>${q.options[q.answer]}</b> (as in ${ko(q.say)}).`;
    if (q.type === 'hear') return html`it was ${ko(q.options[q.answer])} (${q.roman}).`;
    if (q.type === 'final') return html`${ko(q.syl)} ends in a <b>${q.options[q.answer]}</b> sound${q.jong && !['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ', 'ㄷ'].includes(q.jong) ? html` — ${ko(q.jong)} at the end is said like ${ko(H.FINAL_SOUND[q.jong])}` : ''}.`;
    if (q.type === 'read') return html`${ko(q.word)} is <b>${q.options[q.answer]}</b> — “${q.en}”.`;
    if (q.type === 'rule') return html`${ko(q.word)} is said ${ko(`[${q.options[q.answer]}]`)} (${q.roman}) — “${q.en}”.`;
    if (q.type === 'build') { const d = H.decompose(q.target); return html`${ko(`${d.cho} + ${d.jung}${d.jong ? ` + ${d.jong}` : ''} = ${q.target}`)} (${q.roman}).`; }
    return '';
  }

  function resultView() {
    const score = st.ans.filter((a) => a?.right).length, N = st.qs.length;
    const pct = N ? Math.round((score / N) * 100) : 0;
    const list = ALL();
    const idx = list.findIndex((x) => x.id === id);
    const nxt = list[idx + 1];
    const missed = st.qs.map((q, i) => ({ q, a: st.ans[i] })).filter((x) => x.a && !x.a.right);
    return html`<section class="card ko-result" data-done><h2 class="card-title">${title} · ${score} / ${N}</h2>
      <p>${pct >= 80 ? 'Nicely done — this set is in the bag.' : 'Good practice. Go through it again whenever you like — it gets easier fast.'}</p>
      ${missed.length ? html`<p class="small">To look at again: ${[...new Set(missed.map(({ q }) => q.ch || q.syl || q.word || q.target || q.say))].map((t) => html`<span class="chip" lang="ko">${t}</span> `)}</p>` : ''}
      <div class="btn-row"><button type="button" class="btn btn-secondary" data-again>Practise again</button>
        ${nxt ? html`<a class="btn btn-primary" href="#/hangul/${nxt.id}" data-nextset>Next: ${nxt.title}</a>` : html`<a class="btn btn-primary" href="#/lessons">Go to today’s lesson</a>`}</div>
      <a class="small" href="#/hangul">All sets</a></section>`;
  }

  function paint() {
    if (!alive) return;
    const restore = captureFocus(root);
    let body;
    if (st.phase === 'meet') {
      body = html`${meetView()}<div class="ko-actions"><button type="button" class="btn btn-primary btn-wide" data-drill>Start the drill</button>
        <p class="small muted">Untimed — ${hear.ok ? 'tap any letter or ▶ to hear it.' : 'no Korean voice on this device, so you’ll see the romanization.'}</p></div>`;
    } else if (st.phase === 'drill') body = questionView();
    else body = resultView();
    root.innerHTML = String(html`${head(title, '#/hangul')}${body}`);
    restore();
  }

  function startDrill() {
    st.qs = H.drillFor(id, { seed: st.seed, canHear: hear.ok });
    st.ans = []; st.i = 0; st.build = {}; st.phase = 'drill';
    paint();
    root.querySelector('#ko-q')?.focus?.();
    autoPlay();
  }
  function autoPlay() {
    const q = st.qs[st.i];
    if (q && hear.ok && (q.type === 'hear' || q.type === 'build') && !st.ans[st.i]) setTimeout(() => { if (alive) say(q.say); }, 250);
  }
  async function answer(right, pick) {
    st.ans[st.i] = { right, pick };
    sfx(right ? 'correct' : 'wrong', app);
    paint();
    const q = st.qs[st.i];
    announce(right ? 'Right.' : 'Not quite.');
    if (hear.ok && (q.type === 'read' || q.type === 'rule')) say(q.word);
    root.querySelector('[data-next]')?.focus({ preventScroll: false });
  }
  async function finish() {
    const score = st.ans.filter((a) => a?.right).length;
    const prog = { ...progressOf(app), [id]: H.nextProgress(progressOf(app)[id], score, st.qs.length) };
    try { await app.setSetting('hangulProgress', prog); } catch (e) { console.warn('hangul progress not saved', e); }
    st.phase = 'result';
    sfx('complete', app);
    paint();
    root.querySelector('.ko-result h2')?.setAttribute('tabindex', '-1');
    root.querySelector('.ko-result h2')?.focus();
  }

  root.addEventListener('click', (ev) => {
    const t = ev.target.closest('button');
    if (!t || !root.contains(t) || t.getAttribute('aria-disabled') === 'true') return;
    if (t.dataset.say) { say(t.dataset.say); return; }
    if (t.hasAttribute('data-drill')) { startDrill(); return; }
    if (t.hasAttribute('data-again')) { st.seed = `${id}|${Date.now()}`; startDrill(); return; }
    const q = st.qs[st.i];
    if (t.dataset.pick != null && q && !st.ans[st.i]) { const k = Number(t.dataset.pick); answer(k === q.answer, k); return; }
    if (t.dataset.block && q && !st.ans[st.i]) { st.build = { ...st.build, [t.dataset.block]: t.dataset.j }; paint(); return; }
    if (t.hasAttribute('data-check') && q) { answer(H.checkBuild(q, st.build), null); return; }
    if (t.hasAttribute('data-next')) {
      stopSpeaking();
      if (st.i + 1 >= st.qs.length) { finish(); return; }
      st.i++; st.build = {}; paint();
      root.querySelector('#ko-q')?.setAttribute('tabindex', '-1');
      root.querySelector('#ko-q')?.focus();
      autoPlay();
    }
  });
  paint();
  return () => { alive = false; stopSpeaking(); };
}
