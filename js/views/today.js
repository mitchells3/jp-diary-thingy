// today.js — prompt, record button, pipeline progress, today's entries.
import { activeLang } from '../lang.js';
import { html, raw, formatDateJa, formatDuration, localDateStr } from '../util.js';
import { promptForDay, promptList, randomIndex, REGISTERS, normRegister, normPack } from '../prompts.js';
import { quietOn, setQuiet, quietMinChars, countChars, inAppDueCount } from '../daily.js';
import { mountOffline } from './offline.js';
import { icons } from './icons.js';
import { entryItem } from './common.js';
import { MASTER_AFTER as T_MASTER } from '../targets.js';

// Sound effects (lazy; silent if js/sfx.js can't load). app.isRecording mutes them while the mic is open.
let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});

// v7 daily flow (js/daily.js): the compact "Today" checklist + idle prefetch of lesson audio. css/daily.css is linked
// here too in case index.html doesn't link it yet.
function ensureDailyCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href$="css/daily.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/daily.css', import.meta.url).href; document.head.appendChild(l);
}
const DAILY_OPEN_KEY = 'hn-daily-open';         // localStorage: checklist expanded ('1') or compact
const PREFETCH_KEY = 'hanashi-tts-prefetch';     // localStorage: { date, n, stopped } — per device, not exported
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
let prefetchRunning = false; // one prefetch run per page (module-level: survives re-renders of Today)
const STATE_ICON = { done: icons.check, skipped: '<span aria-hidden="true">–</span>', na: '<span aria-hidden="true">·</span>',
  partial: '<span class="daily-half" aria-hidden="true"></span>', todo: '<span class="daily-open" aria-hidden="true"></span>',
  later: '<span class="daily-later" aria-hidden="true">＋</span>' };
const STATE_WORD = { done: 'done', skipped: 'skipped today', na: 'nothing to do today', partial: 'started', todo: 'to do', later: 'not part of today’s time, optional' };
const BUDGET_LABEL = { 5: '5 min', 15: '15 min', 30: '30+ min' };

const RING_R = 70;
const RING_C = 2 * Math.PI * RING_R;

const REC_ERRORS = {
  permission: 'Microphone access is blocked. On iPhone: Settings → Apps → Safari (or this app) → Microphone, or tap “aA” → Website Settings → Microphone → Allow. Then try again.',
  unsupported: 'Recording isn’t supported in this browser. Use Safari on iPhone (iOS 16.4+) or Chrome on Android, over HTTPS.',
  no_device: 'No microphone is available — it may be in use by another app (a call, voice memo…). Close it and try again.',
};

const STEPS = [
  ['save', 'Saved to your phone', '保存'],
  ['decode', 'Preparing the audio', '変換'],
  ['measure', 'Measuring pace, pauses & voice', '分析'],
  ['ai', 'Getting feedback from Gemini', '添削'],
];

// v8: the prompt follows the chosen register (です・ます / to a friend) and pack (everyday / school)
const promptOpts = (app) => ({ pack: normPack(app.settings.promptPack), register: normRegister(app.settings.diaryRegister), ...(app.lang?.() === 'ko' ? { lang: 'ko' } : {}) }); // v8 Korean: own prompt list
function currentPrompt(app, today) {
  return promptForDay(today, { ...promptOpts(app), todayPrompt: app.settings.todayPrompt });
}

export async function render(root, app) {
  const today = localDateStr();
  let { prompt, index } = currentPrompt(app, today);
  const minSec = Number(app.settings.minSeconds) || 60;
  let quiet = quietOn(app.settings, today);
  const minChars = () => quietMinChars(app.settings.level || 'N3', minSec);
  const offs = [];
  let ctrl = null, timerId = 0, wakeLock = null, busy = false, lastLevel = 0;

  root.innerHTML = String(html`
    <header class="page-head">
      <div>
        <p class="eyebrow">${formatDateJa(today)}</p>
        <h1 lang="ja">今日の日記</h1>
      </div>
      <a href="#/calendar" class="streak-chip" data-streak aria-label="Streak"></a>
    </header>

    <section class="card daily" data-daily hidden aria-label="Today’s checklist"></section>

    <section class="card guide-card" data-guide hidden aria-live="polite"></section>

    <section class="card backup-banner" data-backup hidden aria-live="polite"></section>

    <section class="card" data-offline hidden></section>

    <section class="card prompt-card" aria-labelledby="prompt-label">
      <div class="prompt-head">
        <span id="prompt-label" class="label">今日のお題 · Today’s prompt</span>
        <button class="icon-btn" data-shuffle aria-label="Shuffle prompt" title="Another prompt">${raw(icons.shuffle)}</button>
      </div>
      <p class="prompt-ja" lang="ja" data-pja></p>
      <p class="prompt-en" data-pen></p>
    </section>

    <section class="card target-card" data-target hidden aria-labelledby="target-label"></section>

    <section class="card quiet-card" data-quietcard hidden aria-label="Quiet mode: type your entry">
      <p class="small muted quiet-how">Type what you’d <b>say</b> out loud — or mouth it as you type. It counts for today once it reaches the goal.</p>
      <textarea class="input quiet-input" data-qtext lang="ja" rows="5" placeholder="今日は…" aria-label="Your entry"></textarea>
      <div class="minbar" role="progressbar" aria-label="Characters for today" aria-valuemin="0" data-qbar><div class="minbar-fill" data-qfill></div></div>
      <div class="quiet-foot"><span class="small muted" data-qcount></span>
        <button type="button" class="btn btn-primary" data-qsave disabled>Save entry</button></div>
    </section>

    <section class="recorder" aria-label="Recorder" data-recorder>
      <div class="rec-wrap">
        <div class="rec-halo" data-halo></div>
        <svg class="rec-ring" viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="80" r="${RING_R}" class="ring-track"/>
          <circle cx="80" cy="80" r="${RING_R}" class="ring-fill" data-ring
            stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}" transform="rotate(-90 80 80)"/>
        </svg>
        <button class="rec-btn" data-rec aria-label="Start recording">${raw(icons.mic)}</button>
      </div>
      <div class="rec-timer" data-timer aria-live="off">0:00</div>
      <div class="minbar" role="progressbar" aria-label="Minimum length" aria-valuemin="0" aria-valuemax="${minSec}" aria-valuenow="0" data-minbar>
        <div class="minbar-fill" data-minfill></div>
      </div>
      <p class="rec-hint" data-hint>Tap to start. Speak for ${formatDuration(minSec)} or more to keep your streak.</p>
      <button class="btn btn-ghost btn-small" data-cancel hidden>Discard recording</button>
      <div class="rec-error" data-recerr role="alert" hidden></div>
    </section>
    <div data-n5scaffold hidden></div>

    <div class="pf-chips" role="group" aria-label="Prompt style: polite or to a friend, everyday or school" data-pchips></div>
    <div class="quiet-row"><button type="button" class="quiet-toggle" data-quiet aria-pressed="false"></button>
      <button type="button" class="btn btn-ghost btn-small quiet-suggest" data-quietsuggest hidden>Can’t talk right now? Type it instead</button></div>

    <div data-retellnudge></div>
    <div data-bench></div>
    <a class="card lesson-nudge" data-lnudge href="#/lessons" hidden></a>

    <section class="card pipeline" data-pipeline hidden aria-live="polite">
      <h2 class="card-title">Processing</h2>
      <ol class="steps">
        ${STEPS.map(([id, label, ja]) => html`<li data-step="${id}" class="step"><span class="step-dot" aria-hidden="true"></span>
          <span class="step-label">${label} <span class="step-ja" lang="ja">${ja}</span></span><span class="step-info" data-info></span></li>`)}
      </ol>
    </section>

    <section class="card nudge" data-nudge hidden>
      <p><b>Your entry is saved and counts for today.</b> To get corrections and pronunciation feedback, add a free Gemini API key.</p>
      <a class="btn btn-primary" href="#/settings">Add API key in Settings</a>
    </section>

    <section class="today-list" aria-labelledby="today-h">
      <h2 id="today-h" class="section-title">今日の記録 · Today’s entries</h2>
      <ul class="entry-list" data-list></ul>
    </section>
    <nav class="today-foot small" aria-label="Help">
      <a href="#/search">${raw(icons.search)} Search past work</a><a href="#/howsay" data-howsay-link>How do I say…?</a><a href="#/help">What’s what?</a>
    </nav>`);

  const $ = (s) => root.querySelector(s);
  const recBtn = $('[data-rec]'), timerEl = $('[data-timer]'), fill = $('[data-minfill]'), ring = $('[data-ring]');
  const halo = $('[data-halo]'), hint = $('[data-hint]'), cancelBtn = $('[data-cancel]'), errEl = $('[data-recerr]');
  const minbar = $('[data-minbar]');

  function paintPrompt() {
    paintScaffold();
    $('[data-pja]').textContent = prompt.ja;
    $('[data-pen]').textContent = prompt.en;
    const o = promptOpts(app);
    $('[data-pchips]').innerHTML = String(html`${Object.entries(REGISTERS).map(([k, r]) => html`<button type="button" class="pf-chip" data-reg="${k}" aria-pressed="${o.register === k ? 'true' : 'false'}"><span lang="ja">${r.ja}</span>${k === 'casual' ? html` <span class="pf-en">${r.en.toLowerCase()}</span>` : ''}</button>`)}
      <span class="pf-sep" aria-hidden="true"></span>
      <button type="button" class="pf-chip" data-pack="school" aria-pressed="${o.pack === 'school' ? 'true' : 'false'}"><span lang="ja">学校</span> <span class="pf-en">school</span></button>`);
  }
  // v8 Tracks: N5 sentence frames + word bank under the record button (js/views/howsay.js), only at level N5
  function paintScaffold() {
    const el = $('[data-n5scaffold]');
    if (!el) return;
    if (app.settings.level !== 'N5' || app.lang?.() === 'ko') { el.hidden = true; el.innerHTML = ''; return; }
    import('./howsay.js').then((m) => { if (el.isConnected) m.mountScaffold(el, app, prompt); }, (e) => console.warn('N5 scaffold unavailable', e?.message || e));
  }
  // ---------- v8 quiet mode: type (or mouth) the entry; counts by characters ----------
  function paintQuiet() {
    quiet = quietOn(app.settings, today);
    const tg = $('[data-quiet]');
    tg.setAttribute('aria-pressed', quiet ? 'true' : 'false');
    tg.innerHTML = quiet ? '<span aria-hidden="true">🎙</span> Back to speaking' : '<span aria-hidden="true">🤫</span> Quiet mode · type it';
    tg.title = quiet ? 'Record your entry out loud' : 'On a train or somewhere you can’t talk? Type what you’d say.';
    $('[data-quietcard]').hidden = !quiet;
    $('[data-recorder]').hidden = quiet;
    $('[data-quietsuggest]').hidden = quiet || !(typeof navigator !== 'undefined' && navigator.onLine === false);
    paintChars();
  }
  function paintChars() {
    const ta = $('[data-qtext]');
    const n = countChars(ta.value), need = minChars();
    const p = Math.min(1, n / need);
    $('[data-qfill]').style.width = `${p * 100}%`;
    const bar = $('[data-qbar]');
    bar.setAttribute('aria-valuemax', String(need)); bar.setAttribute('aria-valuenow', String(Math.min(n, need)));
    bar.classList.toggle('reached', n >= need);
    $('[data-qcount]').textContent = n >= need ? `${n} characters ✓ counts for today` : `${n} / ${need} characters`;
    $('[data-qsave]').disabled = !ta.value.trim() || qBusy;
  }
  let qBusy = false;
  function paintStreak() {
    const s = app.streaks();
    const el = $('[data-streak]');
    el.innerHTML = `${icons.flame}<span>${s.current}</span><small lang="${activeLang()}">${activeLang() === 'ko' ? '일' : '日'}</small>`;
    el.classList.toggle('done', s.todayDone);
    el.setAttribute('aria-label', `Current streak ${s.current} days${s.todayDone ? ', today done' : ''}`);
  }
  function paintList() {
    const list = app.langEntries().filter((e) => e.date === today).sort((a, b) => b.createdAt - a.createdAt);
    $('[data-list]').innerHTML = list.length
      ? list.map((e) => String(entryItem(e, minSec))).join('')
      : `<li class="muted empty-line">No entries yet today. お題について話してみましょう。</li>`;
  }
  let target = null;
  const KIND_LABEL = { grammar: 'Grammar', word: 'Word', expression: 'Expression', correction: 'Say it right' };
  async function paintTarget() {
    const el = $('[data-target]');
    target = await app.todayTarget();
    if (!target) {
      const show = app.settings.targetsEnabled !== false && !guideMod?.needsWelcome(app.settings, guideData());
      el.hidden = !show;
      el.innerHTML = show ? String(html`<p class="muted small target-empty"><b>今日の目標</b> · a point to use today appears here after your first analyzed entry.</p>`) : '';
      return;
    }
    const done = target.correctDates?.length || 0;
    const dots = Array.from({ length: T_MASTER }, (_, i) => `<i class="tdot${i < done ? ' on' : ''}"></i>`).join('');
    el.hidden = false;
    el.innerHTML = String(html`
      <div class="prompt-head">
        <span id="target-label" class="label">今日の目標 · Use this today <span class="tkind">${KIND_LABEL[target.kind] || ''}</span></span>
        <span class="target-actions">
          <button class="icon-btn" data-tswap aria-label="Show a different target" title="Another target">${raw(icons.shuffle)}</button>
        </span>
      </div>
      <p class="target-ja" lang="ja">${target.ja}</p>
      ${target.meaning ? html`<p class="target-meaning">${target.meaning}</p>` : ''}
      ${target.example ? html`<details class="target-ex"><summary>Example</summary><p lang="ja">${target.example}</p>${target.exampleEn ? html`<p class="muted small">${target.exampleEn}</p>` : ''}</details>` : ''}
      ${target.why ? html`<p class="target-why small muted">${target.why}</p>` : ''}
      <div class="target-foot">
        <span class="tdots" aria-label="${done} of ${T_MASTER} correct uses">${raw(dots)}<span class="small muted">${done}/${T_MASTER} days used correctly</span></span>
        <button class="btn btn-ghost btn-small" data-tknow>I know this</button>
      </div>
      <a class="small target-all" href="#/targets">All targets →</a>`);
  }
  // ---------- weekly backup nudge (js/backup.js, Tools agent; no banner if it isn't available) ----------
  const SNOOZE_MS = 7 * 86400000;
  let backupMod = null;
  async function paintBackup() {
    const el = $('[data-backup]');
    if (!el) return;
    try { backupMod = backupMod || await import('../backup.js'); } catch (e) { el.hidden = true; return; }
    let st = null;
    try { st = await backupMod.backupStatus?.(app); } catch (e) { console.warn('backupStatus failed', e); }
    const snoozed = Date.now() - (Number(app.settings.backupNudgeDismissedAt) || 0) < SNOOZE_MS;
    if (!st?.due || snoozed || !el.isConnected) { el.hidden = true; return; }
    const last = Math.max(Number(st.lastExportAt) || 0, Number(st.lastAutoBackupAt) || 0);
    const days = last ? Math.floor((Date.now() - last) / 86400000) : null;
    el.innerHTML = String(html`<span class="backup-icon" aria-hidden="true">${raw(icons.archive)}</span>
      <div class="grow"><p class="backup-title"><b>Back up your diary</b></p>
        <p class="small muted">${days == null ? 'No backup yet' : `Last backup ${days} day${days === 1 ? '' : 's'} ago`} — your recordings live only on this device.</p>
        <div class="backup-actions"><button class="btn btn-primary btn-small" data-backupnow>Back up now</button>
          ${backupMod.supportsFolderBackup?.() && !st.folderName ? html`<a class="small" href="#/settings">Automatic backups →</a>` : ''}</div></div>
      <button class="icon-btn backup-x" data-backupx aria-label="Remind me next week">${raw(icons.close)}</button>`);
    el.hidden = false;
  }
  $('[data-backup]').addEventListener('click', async (ev) => {
    if (ctrl) return;
    if (ev.target.closest('[data-backupx]')) {
      await app.setSetting('backupNudgeDismissedAt', Date.now());
      $('[data-backup]').hidden = true;
      app.toast('OK — I’ll remind you next week.');
    } else if (ev.target.closest('[data-backupnow]')) {
      const b = ev.target.closest('[data-backupnow]');
      b.disabled = true; b.textContent = 'Preparing…';
      try { await backupMod.downloadBackup(app); } catch (e) { app.toast(`Backup failed: ${e?.message || e}`, { kind: 'error' }); }
      paintBackup();
    }
  });

  // ---------- first-run welcome / "welcome back" after a break (js/guide.js) ----------
  let guideMod = null;
  const guideData = () => ({ entries: app.langEntries(), sessions: app.langSessions(), progress: app.langProgress(), cards: app.langCards(),
    listenLog: app.langListenLog(), readings: app.langReadings() });
  async function paintGuide() {
    const el = $('[data-guide]');
    if (!el) return;
    try { guideMod = guideMod || await import('../guide.js'); } catch { el.hidden = true; return; }
    if (!el.isConnected) return;
    const G = guideMod, data = guideData();
    if (G.needsWelcome(app.settings, data)) {
      el.className = 'card guide-card guide-welcome';
      el.innerHTML = String(html`<p class="gc-title"><span lang="ja">ようこそ！</span> New here?</p>
        <p class="small muted">Set your level, goals and daily time and see how a day works — 3 quick screens, about a minute.</p>
        <div class="gc-actions"><a class="btn btn-primary btn-small" href="#/welcome" data-gwelcome>Get started</a>
          <button type="button" class="btn btn-ghost btn-small" data-gx>Skip — just record</button></div>`);
      el.hidden = false;
      return;
    }
    const s = app.streaks();
    const dueN = inAppDueCount(app.langCards(), app.settings);
    const wb = G.welcomeBack({ today, lastActive: G.lastActiveDate(data, today), todayActive: s.todayDone || G.lastActiveDate(data, '9999-12-31') === today,
      best: s.best, due: dueN, dismissed: app.settings.welcomeBackDismissed || '' });
    if (!wb) { el.hidden = true; el.innerHTML = ''; return; }
    el.className = 'card guide-card guide-back';
    el.innerHTML = String(html`<button type="button" class="icon-btn gc-x" data-gx aria-label="Dismiss">${raw(icons.close)}</button>
      <p class="gc-title"><span lang="ja">おかえり！</span> Welcome back</p>
      <p class="small">It’s been ${wb.daysAway} days. No catching up needed — a streak starts again today${wb.best > 1 ? html` (your best is ${wb.best} days)` : ''}.</p>
      <ol class="small gc-plan"><li>A short diary entry about anything — even what you did while away.</li>
        ${wb.due ? html`<li>${wb.due > wb.batch ? html`<b>${wb.batch}</b> of your ${wb.due} due cards — the rest wait for the next rounds.` : html`Your ${wb.due} due card${wb.due === 1 ? '' : 's'}.`}</li>` : ''}
        <li>Today’s lesson, if you have time.</li></ol>
      <a class="small" href="#/report">See what you did before the break →</a>`);
    el.hidden = false;
  }
  $('[data-guide]').addEventListener('click', async (ev) => {
    if (ctrl) return;
    if (ev.target.closest('[data-gx]')) {
      const G = guideMod;
      if (G?.needsWelcome(app.settings, guideData())) await app.setSetting('onboardedAt', Date.now());
      else await app.setSetting('welcomeBackDismissed', today);
      $('[data-guide]').hidden = true;
      paintTarget();
    }
  });

  // ---------- today's lesson nudge (授業; dynamic import so a lesson problem can never break Today) ----------
  async function paintBenchNudge() {
    const el = $('[data-bench]');
    if (!el) return;
    try { el.innerHTML = (await import('./benchmark.js')).benchmarkNudgeHtml(app) || ''; } catch (e) { console.warn('benchmark nudge skipped', e?.message || e); }
  }
  paintBenchNudge();

  // もう一回: today's story has feedback but hasn't been told again yet
  async function paintRetellNudge() {
    const el = $('[data-retellnudge]');
    if (!el) return;
    try {
      const [{ retellReady }, F] = await Promise.all([import('../retell.js'), import('../feedback.js')]);
      const list = app.langEntries().filter((e) => e.date === today && !e.pseudo && retellReady(e));
      const e = list.some((x) => x.retells?.length) ? null : list.sort((a, b) => a.createdAt - b.createdAt).at(-1);
      const tryFirst = e && F.tryFirstActive(e, app.settings) && F.selfFixSummary(e).pending.length > 0; // the retelling would give those fixes away
      el.innerHTML = e ? String(html`<div class="card nudge"><p><b>Tell today’s story again</b> — see which fixes landed.</p>
        <a class="btn btn-primary btn-small" href="#/${tryFirst ? 'entry' : 'retell'}/${encodeURIComponent(e.id)}">${tryFirst ? 'Look at the fixes first' : 'Tell it again (≈3 min)'}</a></div>`) : '';
    } catch (err) { console.warn('retell nudge skipped', err?.message || err); }
  }
  paintRetellNudge();
  offs.push(app.on('entry', paintRetellNudge), app.on('entries', paintRetellNudge));

  async function paintLessonNudge() {
    const el = $('[data-lnudge]');
    if (!el) return;
    let sum = null;
    try { sum = await (await import('./lessons.js')).todaySummary(app); } catch (e) { console.warn('lesson nudge skipped', e?.message || e); }
    if (!el.isConnected) return;
    try { dailyMod = dailyMod || await import('../daily.js'); if (dailyMod.budgetToday(app.settings, today) === 5) sum = null; } catch { /* */ } // v8: not on a 5-minute day
    if (!sum) { el.hidden = true; return; }
    const what = [sum.grammar[0] ? html`<b lang="ja">${sum.grammar[0]}</b>` : '', sum.words ? `${sum.words} words` : ''].filter(Boolean);
    el.innerHTML = String(html`<span class="ln-badge" lang="ja" aria-hidden="true">授業</span>
      <span class="grow"><span class="ln-title">Today’s lesson · about ${sum.minutes} min</span>
        <span class="small muted ln-what">${what.map((w, i) => html`${i ? ' + ' : ''}${w}`)}</span></span>${raw(icons.chevR)}`);
    el.hidden = false;
  }

  // ---------- v7: one daily flow — compact checklist + "Next" (js/daily.js; never blocks Today) ----------
  let dailyMod = null, dailyTok = 0, lastData = null, alive = true, idleId = 0, justSavedAt = 0;
  const ric = (fn) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(fn, { timeout: 20000 }) : setTimeout(fn, 2500));
  const cic = (id) => { try { (typeof cancelIdleCallback === 'function' ? cancelIdleCallback : clearTimeout)(id); } catch { /* */ } };
  async function gatherDaily() {
    dailyMod = dailyMod || await import('../daily.js');
    let d = null;
    try { d = await (await import('./lessons.js')).lessonData(app); } catch (e) { console.warn('daily: lesson plan skipped', e?.message || e); }
    let mixedAvailable = false;
    try { mixedAvailable = (await import('../mixed.js')).learnedCount(d?.content?.points || [], app.langProgress()) > 0; } catch { /* */ }
    const plan = d?.plan ? { grammar: d.plan.grammar.map((x) => ({ id: x.id, title: x.point?.title || '' })),
      words: d.plan.words.map((x) => ({ id: x.id })), estMinutes: d.plan.estMinutes } : null;
    const items = dailyMod.dailyItems({
      date: today, minSeconds: minSec, entries: app.langEntries(), plan, progress: app.langProgress(), cards: app.reviewCards ? app.reviewCards() : app.langCards(),
      now: Date.now(), listenLog: app.langListenLog(), readings: app.langReadings(), pronStats: app.settings.pronStats,
      mixedAvailable, skip: dailyMod.skippedToday(app.settings.dailySkip, today), hasKey: !!app.settings.apiKey, online: navigator.onLine !== false,
      quiet: quietOn(app.settings, today), quietChars: minChars(),
      budget: dailyMod.budgetToday(app.settings, today), sessions: app.langSessions ? app.langSessions() : [], // v8 time box
      watchLeft: await import('./listen-core.js').then((L) => L.weeklyListening?.(app.langListenLog(), today, { goalMin: app.settings.watchGoalMin })?.left || 0, () => 0),
    });
    return { d, items };
  }
  async function paintDaily() {
    const el = $('[data-daily]');
    if (!el || app.settings.dailyChecklist === false) { if (el) el.hidden = true; return; }
    const tok = ++dailyTok;
    let got;
    try { got = await gatherDaily(); } catch (e) { console.warn('daily checklist skipped', e?.message || e); el.hidden = true; return; }
    if (tok !== dailyTok || !el.isConnected) return;
    lastData = got.d;
    const { items } = got;
    const sum = dailyMod.dailySummary(items);
    const open = lsGet(DAILY_OPEN_KEY) === '1';
    const n = sum.next;
    el.classList.toggle('all-done', sum.allDone);
    const bud = dailyMod.budgetToday(app.settings, today);
    const est = dailyMod.dayEstimate(items);
    el.innerHTML = String(html`<div class="daily-bar">
        <button type="button" class="daily-count" data-dtoggle aria-expanded="${open ? 'true' : 'false'}" aria-controls="daily-list"
          aria-label="${`Today’s checklist (${BUDGET_LABEL[bud]} today): ${sum.done} of ${sum.total} done. ${open ? 'Hide' : 'Show'} the list`}">
          <span class="daily-stack"><span class="daily-num"><b>${sum.done}</b>/${sum.total}</span><span class="daily-budtag" data-dbudtag>${BUDGET_LABEL[bud]}</span></span><span class="daily-chev" aria-hidden="true">${raw(icons.chevR)}</span></button>
        ${n && !sum.allDone ? html`<a class="btn btn-primary daily-next" data-dnext="${n.id}" href="${n.href}">
            <span class="daily-next-main">Next: ${n.label}</span>${n.minutes ? html`<span class="daily-next-min">${n.minutes} min</span>` : ''}</a>`
          : html`<p class="daily-done" data-ddone role="status"><span aria-hidden="true">🎉</span> All done! <span lang="ja">お疲れさま</span></p>
            ${n ? html`<a class="btn btn-ghost btn-small daily-bonus" data-dnext="${n.id}" href="${n.href}" aria-label="${`Bonus: ${n.label}`}">+ ${n.href.includes('mixed') ? 'Mixed' : n.href.includes('sounds') ? 'Sounds' : n.label}</a>` : ''}`}
      </div>
      <div id="daily-list" data-dlist ${open ? '' : raw('hidden')}>
      <div class="daily-budget" role="group" aria-label="How long today?">
        <span class="daily-budget-q small">How long today?</span>
        ${dailyMod.BUDGETS.map((m) => html`<button type="button" class="pf-chip daily-bchip" data-dbudget="${m}" aria-pressed="${m === bud ? 'true' : 'false'}">${BUDGET_LABEL[m]}</button>`)}
        <span class="daily-est small muted" data-dest>${sum.allDone ? 'done for today' : `≈ ${est} min left${est > bud && bud < 30 ? ' (a bit over)' : ''}`}</span>
      </div>
      <ol class="daily-list">
        ${items.map((it) => html`<li class="daily-row is-${it.state}${it.optional ? ' is-optional' : ''}" data-drow="${it.id}">
          <span class="daily-ico" aria-hidden="true">${raw(STATE_ICON[it.state] || '')}</span>
          <a class="daily-link" href="${it.href}" data-dgo="${it.id}"><span class="daily-label">${it.label}${it.optional ? html` <span class="daily-opt">optional</span>` : ''}</span>
            <span class="daily-detail small muted">${it.detail}<span class="sr-only">, ${STATE_WORD[it.state] || ''}</span></span></a>
          ${it.minutes && !['done', 'na', 'skipped'].includes(it.state) ? html`<span class="daily-min small muted">${it.minutes} min</span>` : ''}
          ${it.state === 'later' ? html`<span class="daily-min small muted">if you like</span>` : ''}
          ${it.canSkip && it.state !== 'done' && it.state !== 'na' && it.state !== 'later' ? html`<button type="button" class="daily-skip" data-dskip="${it.id}">${it.state === 'skipped' ? 'Undo' : 'Skip'}</button>` : ''}
        </li>`)}
      </ol>
      <div class="daily-off"><button type="button" class="btn btn-ghost btn-small daily-offbtn" data-offprep>${raw(icons.archive || '')} Get ready for offline</button>
        <div class="daily-offstat small" data-offstat aria-live="polite"></div></div>
      </div>`);
    el.hidden = false;
    paintOffStat();
    if (sum.allDone && app.settings.dailyCelebrated !== today) {
      app.setSetting('dailyCelebrated', today).catch?.(() => {});
      // the diary pipeline just played 'complete' itself — don't double it
      if (!ctrl && !busy && Date.now() - justSavedAt > 4000) SFX?.play('complete', { app });
    }
  }
  function goRecorder() {
    const rec = root.querySelector('.recorder');
    rec?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    try { recBtn.focus({ preventScroll: true }); } catch { /* */ }
    recBtn.classList.remove('daily-pulse'); void recBtn.offsetWidth; recBtn.classList.add('daily-pulse');
    setTimeout(() => recBtn.classList.remove('daily-pulse'), 1600);
  }
  $('[data-daily]').addEventListener('click', async (ev) => {
    if (ctrl) return;
    const t = ev.target;
    if (t.closest('[data-dtoggle]')) {
      const open = lsGet(DAILY_OPEN_KEY) !== '1';
      lsSet(DAILY_OPEN_KEY, open ? '1' : '0');
      $('[data-dlist]').hidden = !open;
      const b = t.closest('[data-dtoggle]');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/(Hide|Show) the list/, open ? 'Hide the list' : 'Show the list'));
      return;
    }
    const bb = t.closest('[data-dbudget]');
    if (bb) {
      dailyMod = dailyMod || await import('../daily.js');
      await app.setSetting('dayBudget', dailyMod.setBudget(Number(bb.dataset.dbudget), today));
      try { SFX?.play('tap', { app }); } catch { /* */ }
      paintLessonNudge();
      return; // the 'settings' event repaints
    }
    if (t.closest('[data-offprep]')) { runOffline(); return; }
    const sk = t.closest('[data-dskip]');
    if (sk) {
      dailyMod = dailyMod || await import('../daily.js');
      await app.setSetting('dailySkip', dailyMod.toggleSkip(app.settings.dailySkip, sk.dataset.dskip, today));
      return; // the 'settings' event repaints
    }
    const go = t.closest('[data-dnext="diary"], [data-dgo="diary"]');
    if (go) { ev.preventDefault(); if (quiet) { $('[data-qtext]')?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); $('[data-qtext]')?.focus({ preventScroll: true }); } else goRecorder(); return; }
    if (t.closest('[data-dnext], [data-dgo]')) { try { SFX?.play('tap', { app }); } catch { /* */ } }
  });

  // ---------- idle prefetch: Gemini voice audio for today's (or the next) lesson ----------
  function prefetchSources(d) {
    const done = (id) => (app.getProgress(id)?.doneDates || []).includes(today);
    let grammar = (d?.plan?.grammar || []).filter((x) => !done(x.id)).map((x) => x.point);
    let words = (d?.plan?.words || []).filter((x) => !done(x.id)).map((x) => x.item);
    if (!grammar.length && !words.length) { // today's lesson is finished: get the next one (likely tomorrow's) ready
      const inPlan = new Set((d?.plan?.grammar || []).map((x) => x.id));
      grammar = (d?.gq || []).filter((x) => !inPlan.has(x.id) && !done(x.id)).slice(0, 1).map((x) => x.point);
    }
    return { grammar: grammar.filter(Boolean), words: words.filter(Boolean) };
  }
  async function idlePrefetch() {
    if (prefetchRunning || !alive || !dailyMod || !lastData) return;
    let tts;
    try { tts = await import('../tts.js'); } catch { return; }
    if (!tts.prefetchSpeechQueued) return;
    const budget = dailyMod.budgetFor((() => { try { return JSON.parse(lsGet(PREFETCH_KEY) || 'null'); } catch { return null; } })(), today);
    const allowed = dailyMod.prefetchAllowed({ online: navigator.onLine !== false, hasKey: !!app.settings.apiKey, engine: tts.activeEngine(),
      connection: navigator.connection || null, budget, coolingDown: await tts.ttsCoolingDown() });
    if (!allowed.ok) return;
    const texts = dailyMod.prefetchTexts(prefetchSources(lastData));
    if (!texts.length) return;
    prefetchRunning = true;
    const rate = Number(app.settings.ttsRate) || 0.95;
    // each request waits for the next idle moment; stops when Today is left, the app is hidden, or a recording starts
    // spaced out (≥4 s apart) so it never bursts; the first one waits until Today has been open a while
    const idle = () => new Promise((r) => { setTimeout(() => { idleId = ric(() => r()); }, window.__hnPrefetchGapMs ?? 4000); });
    try {
      await dailyMod.runPrefetch({ texts, budget,
        shouldContinue: () => alive && !ctrl && !app.isRecording && document.visibilityState !== 'hidden' && navigator.onLine !== false,
        fetchOne: async (t) => { await idle(); if (!alive || ctrl || app.isRecording) return 'skipped'; return tts.prefetchSpeechQueued(t, { rate }); },
        onBudget: (b) => lsSet(PREFETCH_KEY, JSON.stringify({ date: b.date, n: b.n, stopped: b.stopped })) });
    } catch (e) { console.warn('prefetch stopped', e?.message || e); } finally { prefetchRunning = false; }
  }
  // ---------- v8 "Get ready for offline" (js/offline-pack.js): tomorrow's lesson audio + 2 reads; shows what's ready ----------
  let offState = null; // { busy, text, lines }
  function paintOffStat() {
    const el = $('[data-offstat]'); const btn = $('[data-offprep]');
    if (!el) return;
    if (btn) { btn.disabled = !!offState?.busy; btn.setAttribute('aria-busy', offState?.busy ? 'true' : 'false'); }
    if (!offState) { el.innerHTML = ''; return; }
    el.innerHTML = String(html`${offState.text ? html`<p class="muted">${offState.text}</p>` : ''}
      ${offState.lines ? html`<ul class="off-lines">${offState.lines.map((l) => html`<li class="${l.ok ? 'ok' : 'no'}" data-off="${l.id}"><span aria-hidden="true">${l.ok ? '✓' : '·'}</span> ${l.text}</li>`)}</ul>` : ''}`);
  }
  async function runOffline({ auto = false } = {}) {
    if (offState?.busy || ctrl || app.isRecording) return;
    let P;
    try { P = await import('../offline-pack.js'); } catch { return; }
    if (!auto && navigator.onLine === false) { offState = { text: 'You’re offline now — here’s what already works:', lines: await P.offlineStatus(app) }; paintOffStat(); return; }
    offState = { busy: true, text: 'Getting ready…' }; paintOffStat();
    try {
      const r = await P.getReadyOffline(app, { onProgress: (p) => {
        if (!alive) return;
        offState = { busy: p.phase !== 'done', text: p.phase === 'audio' ? `Saving lesson audio ${p.done}/${p.total}…` : p.phase === 'reads' ? `Writing read ${p.done + 1} of ${p.total} (about 30 s each)…` : '' };
        paintOffStat();
      } });
      const notes = [r.audio.skipped && P.skipReason(r.audio.skipped), r.reads.skipped && r.reads.skipped !== 'enough' && P.skipReason(r.reads.skipped),
        r.audio.stopped ? 'Gemini’s free voice limit stopped the audio early — the rest will use your device voice.' : '',
        r.audio.generated ? `Used ${r.audio.generated} of today’s free Gemini voice requests (max ${P.OFFLINE_LINES_MAX} here).` : ''].filter(Boolean);
      offState = { busy: false, text: notes.join(' '), lines: r.lines };
    } catch (e) {
      offState = { busy: false, text: `Couldn’t finish: ${e?.message || e}` };
    }
    if (alive) paintOffStat();
  }
  // Optional: once a day on Wi-Fi (Settings → "Get ready for offline automatically", Android Chrome reports Wi-Fi)
  async function maybeAutoOffline() {
    if (!alive || !app.settings.offlineAutoWifi || navigator.onLine === false) return;
    const P = await import('../offline-pack.js').catch(() => null);
    if (!P?.onWifi(navigator.connection)) return;
    const last = Number(app.settings.offlineReadyAt) || 0;
    if (last && localDateStr(new Date(last)) === today) return;
    runOffline({ auto: true });
  }

  ensureDailyCss();
  let prefetchTimer = 0;
  paintDaily().then(() => { if (alive) prefetchTimer = setTimeout(() => { if (alive) idleId = ric(() => { idlePrefetch(); maybeAutoOffline(); }); }, window.__hnPrefetchDelayMs ?? 8000); });
  offs.push(() => clearTimeout(prefetchTimer));
  const repaintDaily = () => { if (!ctrl && alive) paintDaily(); };
  offs.push(app.on('lessons', repaintDaily), app.on('cards', repaintDaily), app.on('listen', repaintDaily), app.on('readings', repaintDaily),
    app.on('online', repaintDaily), app.on('settings', ({ key } = {}) => { if (key === 'level') paintScaffold(); if (['dailySkip', 'pronStats', 'apiKey', 'dailyChecklist', 'minSeconds', 'reviewInAnki', 'quietMode', 'level', 'dayBudget', 'lessonMinutes'].includes(key)) repaintDaily(); }));

  paintPrompt(); paintStreak(); paintList(); paintBackup(); paintLessonNudge(); paintQuiet();
  offs.push(mountOffline($('[data-offline]'), app, 'today', { onChange: () => { if (alive !== false) paintQuiet(); } }));
  try { const draft = sessionStorage.getItem(`hn-quiet-draft-${today}`); if (draft) { $('[data-qtext]').value = draft; paintChars(); } } catch { /* */ }
  $('[data-qtext]').addEventListener('input', (ev) => { paintChars(); try { sessionStorage.setItem(`hn-quiet-draft-${today}`, ev.target.value); } catch { /* */ } });
  $('[data-quiet]').addEventListener('click', async () => {
    if (ctrl || busy || qBusy) return;
    await app.setSetting('quietMode', setQuiet(!quiet, today));
    paintQuiet(); repaintDaily();
    if (quiet) $('[data-qtext]').focus();
  });
  $('[data-quietsuggest]').addEventListener('click', async () => {
    if (ctrl || busy) return;
    await app.setSetting('quietMode', setQuiet(true, today));
    paintQuiet(); repaintDaily(); $('[data-qtext]').focus();
  });
  $('[data-qsave]').addEventListener('click', async () => {
    const ta = $('[data-qtext]');
    const text = ta.value.trim();
    if (!text || qBusy || ctrl) return;
    qBusy = true; paintChars();
    const pipe = $('[data-pipeline]');
    pipe.hidden = false;
    pipe.querySelectorAll('.step').forEach((li) => { li.className = 'step'; li.querySelector('[data-info]').textContent = ''; });
    let needsKey = false;
    const onStep = (step, state, info) => {
      if (step === 'save' && state === 'done') SFX?.play('step', { app });
      const li = pipe.querySelector(`[data-step="${step}"]`);
      if (li) { li.className = `step step-${state}`; li.querySelector('[data-info]').textContent = info || (state === 'skip' ? 'skipped' : ''); }
      if (step === 'ai' && state === 'skip') needsKey = !app.settings.apiKey;
    };
    const streakBefore = app.streaks().current;
    let entryId;
    try {
      entryId = await app.saveTypedEntry(text, prompt, onStep, target, { register: promptOpts(app).register });
    } catch (e) {
      qBusy = false; paintChars();
      showRecError(`Could not save the entry: ${e?.message || e}`);
      return;
    }
    qBusy = false;
    ta.value = ''; try { sessionStorage.removeItem(`hn-quiet-draft-${today}`); } catch { /* */ }
    paintChars();
    justSavedAt = Date.now();
    paintList(); paintStreak();
    SFX?.play('complete', { app });
    import('../decor.js').then((d) => d.stamp(null, 'done', { app, delay: 420 })).catch(() => {});
    const streakNow = app.streaks().current;
    if (streakNow > streakBefore && SFX?.isMilestone?.(streakNow)) setTimeout(() => app.toast(`🔥 ${streakNow}-day streak!`), 1100);
    if (needsKey) { $('[data-nudge]').hidden = false; app.toast('Saved! Add a Gemini key in Settings to get feedback.'); return; }
    setTimeout(() => { if (location.hash.startsWith('#/today') || !location.hash) app.navigate(`#/entry/${encodeURIComponent(entryId)}`); }, 700);
  });
  $('[data-pchips]').addEventListener('click', async (ev) => {
    if (ctrl) return;
    const r = ev.target.closest('[data-reg]'), pk = ev.target.closest('[data-pack]');
    if (r) { if (normRegister(app.settings.diaryRegister) === r.dataset.reg) return; await app.setSetting('diaryRegister', r.dataset.reg); }
    else if (pk) await app.setSetting('promptPack', normPack(app.settings.promptPack) === 'school' ? 'everyday' : 'school');
    else return;
    const cur = app.settings.todayPrompt;
    ({ prompt, index } = currentPrompt(app, today));
    // keep the same topic across a register switch (school pack) by remembering the shown index with the new style
    if (cur?.date === today) await app.setSetting('todayPrompt', { date: today, index, ...promptOpts(app) });
    paintPrompt();
  });
  paintGuide().finally(() => paintTarget());
  offs.push(app.on('entries', () => { if (!ctrl) paintGuide(); }), app.on('cards', () => { if (!ctrl) paintGuide(); }));
  offs.push(app.on('lessons', () => { if (!ctrl) paintLessonNudge(); }));
  offs.push(app.on('targets', () => { if (!ctrl) paintTarget(); }));

  $('[data-target]').addEventListener('click', async (ev) => {
    if (ctrl || !target) return;
    if (ev.target.closest('[data-tswap]')) {
      const next = await app.swapTodayTarget();
      if (next?.id === target.id) app.toast('This is your only active target right now.');
      paintTarget();
    } else if (ev.target.closest('[data-tknow]')) {
      const ok = await app.confirm({ title: `Retire 「${target.ja}」?`, body: 'It won’t be suggested as a daily target again.', ok: 'Retire' });
      if (!ok) return;
      await app.setTargetStatus(target.id, 'retired');
      paintTarget();
    }
  });

  $('[data-shuffle]').addEventListener('click', async () => {
    if (ctrl) return;
    const list = promptList(promptOpts(app));
    index = randomIndex(list.length, index);
    prompt = list[index];
    paintPrompt();
    await app.setSetting('todayPrompt', { date: today, index, ...promptOpts(app) });
  });

  function setProgress(sec) {
    const p = Math.min(1, sec / minSec);
    fill.style.width = `${p * 100}%`;
    ring.setAttribute('stroke-dashoffset', String(RING_C * (1 - p)));
    minbar.setAttribute('aria-valuenow', String(Math.floor(Math.min(sec, minSec))));
    const reached = sec >= minSec;
    minbar.classList.toggle('reached', reached);
    ring.classList.toggle('reached', reached);
    timerEl.textContent = formatDuration(sec);
    if (ctrl) {
      hint.textContent = reached ? '✓ Long enough for your streak — keep going or tap stop.'
        : `${formatDuration(minSec - sec)} more to count for your streak`;
    }
  }

  function showRecError(msg) {
    errEl.textContent = msg;
    errEl.hidden = false;
    errEl.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }

  function setRecordingUI(on) {
    app.isRecording = on;
    document.body.classList.toggle('recording', on);
    recBtn.classList.toggle('is-recording', on);
    recBtn.innerHTML = on ? icons.stop : icons.mic;
    recBtn.setAttribute('aria-label', on ? 'Stop recording' : 'Start recording');
    cancelBtn.hidden = !on;
    if (!on) { halo.style.transform = 'scale(1)'; halo.style.opacity = '0'; }
  }

  function onLevel(level) {
    lastLevel = lastLevel * 0.6 + Math.max(0, Math.min(1, level)) * 0.4;
    halo.style.transform = `scale(${1 + lastLevel * 0.45})`;
    halo.style.opacity = String(0.25 + lastLevel * 0.6);
  }

  async function acquireWakeLock() {
    try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { wakeLock = null; }
  }
  function releaseWakeLock() { try { wakeLock?.release(); } catch { /* */ } wakeLock = null; }

  function start() {
    errEl.hidden = true;
    const audio = app.audio;
    if (!audio) {
      recBtn.disabled = true;
      hint.textContent = 'Loading recorder…';
      app.loadAudio().then(() => { recBtn.disabled = false; hint.textContent = 'Ready — tap to start.'; })
        .catch(() => { recBtn.disabled = false; showRecError('The recorder failed to load. Check your connection and reload the app.'); });
      return;
    }
    if (!audio.isRecordingSupported()) { showRecError(REC_ERRORS.unsupported); return; }
    busy = true;
    recBtn.disabled = true;
    SFX?.play('recStart', { app }); SFX?.setRecording(true, 'today'); // ≤70 ms beep, over before the mic opens
    let p;
    try {
      p = audio.startRecording({ onLevel }); // called synchronously inside the tap (iOS gesture)
    } catch (e) { p = Promise.reject(e); }
    p.then((c) => {
      // Left Today while the mic was still opening (e.g. during the permission prompt): release it, don't
      // mark a recording on a view that no longer exists (that would block all navigation).
      if (!alive) { try { c.cancel(); } catch { /* */ } SFX?.setRecording(false, 'today'); return; }
      ctrl = c;
      busy = false;
      recBtn.disabled = false;
      setRecordingUI(true);
      acquireWakeLock();
      setProgress(0);
      timerId = setInterval(() => setProgress(ctrl ? ctrl.elapsedSec() : 0), 200);
    }).catch((e) => {
      busy = false;
      recBtn.disabled = false;
      SFX?.setRecording(false, 'today');
      console.warn('startRecording failed', e);
      showRecError(REC_ERRORS[e?.code] || e?.message || 'Could not start recording.');
    });
  }

  async function stop() {
    if (!ctrl || busy) return;
    busy = true;
    recBtn.disabled = true;
    clearInterval(timerId);
    const c = ctrl;
    let result;
    try {
      result = await c.stop();
    } catch (e) {
      ctrl = null; busy = false; recBtn.disabled = false;
      SFX?.setRecording(false, 'today');
      setRecordingUI(false); releaseWakeLock();
      if (e?.code !== 'cancelled') showRecError(`Recording failed: ${e?.message || e}`);
      return;
    }
    ctrl = null;
    setRecordingUI(false);
    SFX?.setRecording(false, 'today'); SFX?.play('recStop', { app });
    releaseWakeLock();
    if (!result?.blob || result.blob.size === 0 || (result.durationSec || 0) < 1.5) {
      busy = false; recBtn.disabled = false;
      setProgress(0);
      hint.textContent = 'That was too short to save. Tap to try again.';
      return;
    }
    await runPipeline(result);
  }

  async function runPipeline(result) {
    const pipe = $('[data-pipeline]');
    pipe.hidden = false;
    pipe.querySelectorAll('.step').forEach((li) => { li.className = 'step'; li.querySelector('[data-info]').textContent = ''; });
    recBtn.disabled = true;
    hint.textContent = result.durationSec >= minSec ? 'Nice! Saving…' : `Saved — but shorter than ${formatDuration(minSec)}, so it won’t count for the streak.`;
    let outcome = {};
    let entryId = null;
    const streakBefore = app.streaks().current;
    const onStep = (step, state, info) => {
      if (step === 'save' && state === 'done') SFX?.play('step', { app });
      const li = pipe.querySelector(`[data-step="${step}"]`);
      if (!li) return;
      li.className = `step step-${state}`;
      li.querySelector('[data-info]').textContent = info || (state === 'skip' ? 'skipped' : '');
      if (step === 'ai' && state === 'skip') outcome.needsKey = !app.settings.apiKey;
    };
    try {
      entryId = await app.saveRecording(result, prompt, onStep, target, { register: promptOpts(app).register });
    } catch (e) {
      console.error(e);
      showRecError(e?.code === 'quota' ? e.message : `Could not save the entry: ${e?.message || e}`);
      busy = false; recBtn.disabled = false;
      return;
    }
    busy = false;
    recBtn.disabled = false;
    setProgress(0);
    justSavedAt = Date.now();
    paintList(); paintStreak();
    SFX?.play('complete', { app }); // entry saved (and analysed, when Gemini answered)
    import('../decor.js').then((d) => d.stamp(null, 'done', { app, delay: 420 })).catch(() => {});
    const streakNow = app.streaks().current;
    if (streakNow > streakBefore && SFX?.isMilestone?.(streakNow)) { setTimeout(() => { SFX?.play('streak', { app }); app.toast(`🔥 ${streakNow}-day streak!`); }, 1100); import('../decor.js').then((d) => d.celebrate({ app, delay: 1100 })).catch(() => {}); }
    if (outcome.needsKey) {
      $('[data-nudge]').hidden = false;
      app.toast('Saved! Add a Gemini key in Settings to get feedback.', { action: 'Open entry', onAction: () => app.navigate(`#/entry/${entryId}`) });
      return;
    }
    setTimeout(() => { if (location.hash.startsWith('#/today') || !location.hash) app.navigate(`#/entry/${encodeURIComponent(entryId)}`); }, 700);
  }

  recBtn.addEventListener('click', () => { if (ctrl) stop(); else if (!busy) start(); });
  // Mac/PC: R starts / stops the recording (not while typing or with a dialog open)
  const onKey = (ev) => {
    if ((ev.key !== 'r' && ev.key !== 'R') || ev.metaKey || ev.ctrlKey || ev.altKey || ev.isComposing || ev.repeat) return;
    if (ev.target?.closest?.('input, textarea, select, [contenteditable="true"]') || document.getElementById('modal')?.open) return;
    if (recBtn.disabled || quiet) return;
    ev.preventDefault();
    if (!ctrl) goRecorder();
    recBtn.click();
  };
  document.addEventListener('keydown', onKey);
  offs.push(() => document.removeEventListener('keydown', onKey));
  cancelBtn.addEventListener('click', async () => {
    if (!ctrl) return;
    const ok = await app.confirm({ title: 'Discard this recording?', body: 'It will not be saved.', ok: 'Discard', danger: true });
    if (!ok || !ctrl) return;
    clearInterval(timerId);
    try { ctrl.cancel(); } catch { /* */ }
    ctrl = null;
    SFX?.setRecording(false, 'today');
    setRecordingUI(false); releaseWakeLock(); setProgress(0);
    hint.textContent = 'Discarded. Tap to start again.';
  });

  offs.push(app.on('entries', () => { paintList(); paintStreak(); repaintDaily(); }));
  offs.push(app.on('entry', () => paintList()));
  offs.push(app.on('visible', () => {
    if (!ctrl && localDateStr() !== today) app.navigate('#/today');
    else if (ctrl && wakeLock == null) acquireWakeLock();
  }));

  return () => {
    alive = false; cic(idleId);
    offs.forEach((f) => f());
    clearInterval(timerId);
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; }
    SFX?.setRecording(false, 'today');
    app.isRecording = false;
    document.body.classList.remove('recording');
    releaseWakeLock();
  };
}
