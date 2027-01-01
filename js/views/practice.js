// practice.js — 練習 menu: resume banner, conversation scenarios, drill sets, past sessions.
// Scenario text comes from js/practice-ai.js; session text from Gemini — everything goes through html``.
import { activeLang } from '../lang.js';
import { html, raw, formatDateJa, formatTime, averageScore, completedUserTurns, sessionQualifies } from '../util.js';
import { unlockTTS } from '../tts.js';
import { icons } from './icons.js';
import { emptyState } from './common.js';
import { offlineHtml } from './offline.js';

// Sound effects (lazy; silent if js/sfx.js can't load).
let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});

const REGISTER = { polite: ['丁寧', 'polite'], casual: ['タメ口', 'casual'] };
const DRILL_LABEL = { qa: 'Q&A', translate: 'Translate', describe: 'Describe', opinion: 'Opinion' };

export function registerBadge(reg) {
  const r = REGISTER[reg];
  return r ? html`<span class="reg reg-${reg}"><span lang="ja">${r[0]}</span> ${r[1]}</span>` : '';
}

export function sessionStatusPill(s, app) {
  if (s.status === 'active') return html`<span class="pill pill-analyzing">In progress</span>`;
  if (s.status === 'ended') return app?.summaryBusy?.has(s.id) ? html`<span class="pill pill-analyzing">Summarising…</span>` : html`<span class="pill pill-error">Needs summary</span>`;
  return html`<span class="pill pill-done">Done</span>`;
}

/** List row for a practice session (menu + calendar day list). */
export function sessionItem(s, app, { showDate = true } = {}) {
  const n = completedUserTurns(s).length;
  const avg = averageScore(s.summary?.scores);
  const counts = sessionQualifies(s, app.practiceMinTurns);
  return html`<li><a class="entry-item session-item" href="#/practice/${encodeURIComponent(s.id)}">
    <span class="session-icon" aria-hidden="true">${raw(icons.practice)}</span>
    <div class="entry-item-main">
      <div class="entry-item-top">
        <span class="entry-time">${showDate ? formatDateJa(s.date) + ' ' : ''}${formatTime(s.createdAt)}</span>
        <span class="entry-dur ${counts ? 'ok' : 'short'}" title="${counts ? 'Counts toward streak' : `Fewer than ${app.practiceMinTurns} turns`}">${n} turn${n === 1 ? '' : 's'}</span>
        ${sessionStatusPill(s, app)}
      </div>
      <div class="entry-item-text"><span lang="ja">${s.scenario?.titleJa || ''}</span> · ${s.scenario?.titleEn || ''}</div>
    </div>
    ${avg != null ? html`<div class="score-badge" aria-label="Average score ${avg}">${avg}</div>` : ''}
  </a></li>`;
}

function scenarioCard(sc) {
  return html`<li><button class="scn-card" data-scn="${sc.id}">
    <span class="scn-ja" lang="ja">${sc.titleJa}</span>
    <span class="scn-en">${sc.titleEn}</span>
    <span class="scn-desc">${sc.descEn}</span>
    <span class="scn-foot">${registerBadge(sc.register)}${sc.kind === 'drill' && DRILL_LABEL[sc.drillType] ? html`<span class="tkind">${DRILL_LABEL[sc.drillType]}</span>` : ''}</span>
  </button></li>`;
}

export async function render(root, app) {
  const offs = [];
  let P = null, loadErr = null;
  root.innerHTML = String(html`<header class="page-head"><div><p class="eyebrow">Practice</p><h1 lang="ja">練習</h1></div></header>
    <p class="muted center">読み込み中… Loading</p>`);
  try { P = await app.loadPractice(); } catch (e) { loadErr = e; }

  function paint() {
    const sessions = app.langSessions().slice().sort((a, b) => b.createdAt - a.createdAt);
    const active = sessions.find((s) => s.status === 'active');
    const scenarios = Array.isArray(P?.SCENARIOS) ? P.SCENARIOS : [];
    const conv = scenarios.filter((s) => s.kind !== 'drill' && !s.track);
    // v8 Tracks: Business Japanese + beginner (N5) scenarios get their own sections (beginner first at N5)
    const biz = scenarios.filter((s) => s.track === 'business');
    const starter = scenarios.filter((s) => s.track === 'starter');
    const isN5 = app.settings.level === 'N5';
    const drills = scenarios.filter((s) => s.kind === 'drill');
    const hasKey = !!app.settings.apiKey;
    root.innerHTML = String(html`
      <header class="page-head"><div><p class="eyebrow">Practice · speak or type</p><h1 lang="ja">練習</h1></div>
        <a href="#/calendar" class="streak-chip" data-streak aria-label="Streak"></a></header>
      ${typeof navigator !== 'undefined' && navigator.onLine === false ? html`<section class="card ofl-banner" data-offline role="status">${offlineHtml('practice')}</section>` : ''}
      ${loadErr ? html`<div class="card error-card" role="alert"><p><b>Practice couldn’t load.</b> Check your connection and reload the app.</p><p class="small muted">${String(loadErr?.message || loadErr)}</p>
        <button class="btn btn-primary" data-reload>Reload</button></div>` : ''}
      ${active ? html`<a class="card resume-banner" href="#/practice/${encodeURIComponent(active.id)}">
        <span class="resume-text"><span class="label">続ける · Resume</span><b lang="ja">${active.scenario?.titleJa}</b>
          <span class="small muted">${active.scenario?.titleEn} · ${completedUserTurns(active).length} turns so far</span></span>
        <span class="btn btn-primary btn-small">Resume</span></a>` : ''}
      ${!hasKey && !loadErr ? html`<section class="card nudge"><p><b>Practice needs a free Gemini key</b> — every turn gets a light correction and the session ends with a full summary.</p>
        <a class="btn btn-primary" href="#/settings">Add API key in Settings</a></section>` : ''}
      ${!loadErr ? html`
      <p class="muted small practice-intro">Longer sessions, your pace: talk or type as many turns as you like, then tap <b>End</b> for a summary. ${app.practiceMinTurns}+ turns count for your streak.</p>
      <a class="card fl-entry" href="#/practice/fluency" data-fluency><span class="grow"><span class="ls-card-title"><span lang="ja">流暢さ</span> · 4/3/2 fluency drill</span><br>
        <span class="small muted">Tell one story 3 times in 90 / 60 / 45 s — see your pace go up. No key needed.</span></span><span class="btn btn-secondary btn-small">Start</span></a>
      <a class="card fl-entry" href="#/howsay" data-howsay-link><span class="grow"><span class="ls-card-title">How do I say…? <span lang="ja">· 言い方</span></span><br>
        <span class="small muted">Type English → natural casual and polite ways to say it, with readings. Plus a keigo drill.</span></span><span class="btn btn-secondary btn-small">Open</span></a>
      ${isN5 && starter.length ? html`<h2 class="section-title"><span lang="ja">はじめて</span> · Beginner (N5)</h2><ul class="scn-grid">${starter.map(scenarioCard)}</ul>` : ''}
      <h2 class="section-title"><span lang="ja">会話</span> · Conversations</h2>
      <ul class="scn-grid">${conv.map(scenarioCard)}</ul>
      <h2 class="section-title"><span lang="ja">ドリル</span> · Drills</h2>
      <ul class="scn-grid">${drills.map(scenarioCard)}</ul>
      ${biz.length ? html`<h2 class="section-title"><span lang="ja">ビジネス</span> · Business Japanese</h2><ul class="scn-grid">${biz.map(scenarioCard)}</ul>` : ''}
      ${!isN5 && starter.length ? html`<h2 class="section-title"><span lang="ja">はじめて</span> · Beginner (N5)</h2><ul class="scn-grid">${starter.map(scenarioCard)}</ul>` : ''}` : ''}
      <h2 class="section-title">Past sessions</h2>
      ${sessions.length ? html`<ul class="entry-list">${sessions.map((s) => sessionItem(s, app))}</ul>`
        : emptyState('No sessions yet', 'Pick a conversation or drill above.')}`);
    const s = app.streaks();
    const el = root.querySelector('[data-streak]');
    el.innerHTML = `${icons.flame}<span>${s.current}</span><small lang="${activeLang()}">${activeLang() === 'ko' ? '일' : '日'}</small>`;
    el.classList.toggle('done', s.todayDone);
    el.setAttribute('aria-label', `Current streak ${s.current} days${s.todayDone ? ', today done' : ''}`);
  }

  // ---------- start sheet ----------
  function openSheet(sc) {
    const dlg = document.getElementById('modal');
    let ctl = null;
    const hasKey = () => !!app.settings.apiKey;
    const paintSheet = (state = 'idle', msg = '', code = '') => {
      dlg.innerHTML = String(html`<div class="modal-body scn-sheet">
        <button type="button" class="icon-btn sheet-close" data-x aria-label="Close">${raw(icons.close)}</button>
        <p class="label">${sc.kind === 'drill' ? 'ドリル · Drill' : '会話 · Conversation'}</p>
        <h2 lang="ja" class="sheet-ja">${sc.titleJa}</h2>
        <p class="sheet-en">${sc.titleEn} ${registerBadge(sc.register)}</p>
        <p>${sc.descEn}</p>
        ${sc.userRole ? html`<div class="focus"><span class="label">Your role</span><p>${sc.userRole}</p></div>` : ''}
        ${state === 'busy' ? html`<div class="sheet-status"><div class="spinner" aria-hidden="true"></div><p class="small">Preparing a model answer and key patterns… <span data-el></span></p></div>` : ''}
        ${state === 'error' ? html`<p class="rec-error" role="alert">${msg}</p>` : ''}
        <div class="modal-actions">
          ${state === 'busy' ? html`<button type="button" class="btn btn-ghost" data-cancelprep>Cancel</button>`
            : html`<button type="button" class="btn btn-ghost" data-x>Not now</button>`}
          ${!hasKey() || code === 'auth' || code === 'no_key' ? html`<a class="btn btn-primary" href="#/settings" data-tosettings>Settings</a>`
            : html`<button type="button" class="btn btn-primary" data-go ${state === 'busy' ? 'disabled' : ''}>${state === 'error' ? 'Try again' : 'Start'}</button>`}
        </div>
        ${!hasKey() ? html`<p class="small muted">Add a free Gemini API key in Settings first.</p>` : ''}
      </div>`);
    };
    let tick = 0;
    const close = () => { if (dlg.open) dlg.close(); };
    dlg.onclick = async (ev) => {
      if (ev.target === dlg) { close(); return; } // backdrop tap
      const b = ev.target.closest('button, a');
      if (!b) return;
      if (b.matches('[data-x]')) close();
      else if (b.matches('[data-tosettings]')) close();
      else if (b.matches('[data-cancelprep]')) { ctl?.abort(); }
      else if (b.matches('[data-go]')) {
        unlockTTS(); // inside the tap: lets iOS speak the AI's replies later
        SFX?.play('tap', { app });
        ctl = new AbortController();
        paintSheet('busy');
        const t0 = Date.now();
        clearInterval(tick);
        tick = setInterval(() => { const el = dlg.querySelector('[data-el]'); if (el) el.textContent = `${Math.floor((Date.now() - t0) / 1000)}s`; }, 1000);
        try {
          const s = await app.startSession(sc, { signal: ctl.signal });
          clearInterval(tick);
          ctl = null;
          if (dlg.open) dlg.close();
          app.navigate(`#/practice/${encodeURIComponent(s.id)}`);
        } catch (e) {
          clearInterval(tick);
          if (!dlg.open) return;
          if (e?.code === 'aborted' || e?.name === 'AbortError') { paintSheet('idle'); return; }
          console.warn('prepareSession failed', e);
          paintSheet('error', app.friendlyTurnError(e).replace('Your turn is kept — ', ''), e?.code);
        }
      }
    };
    // However it closes (buttons, Esc, backdrop, route change): stop the request and unhook.
    dlg.onclose = () => { ctl?.abort(); ctl = null; clearInterval(tick); dlg.onclick = null; dlg.onclose = null; };
    paintSheet();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-scn], [data-reload]');
    if (!b) return;
    if (b.matches('[data-reload]')) { location.reload(); return; }
    const sc = (P?.SCENARIOS || []).find((x) => x.id === b.dataset.scn);
    if (sc) openSheet(sc);
  });
  offs.push(app.on('sessions', paint), app.on('session', paint), app.on('settings', ({ key }) => { if (key === 'apiKey') paint(); }));
  const onNet = () => paint(); // v8 offline banner
  window.addEventListener('online', onNet); window.addEventListener('offline', onNet);
  offs.push(() => { window.removeEventListener('online', onNet); window.removeEventListener('offline', onNet); });
  paint();
  // "Practise again" from a summary: open that scenario's start sheet.
  if (app.openScenario) {
    const sc = (P?.SCENARIOS || []).find((x) => x.id === app.openScenario);
    app.openScenario = null;
    if (sc) openSheet(sc);
  }
  return () => {
    offs.forEach((f) => f());
    const dlg = document.getElementById('modal');
    if (dlg?.open && dlg.querySelector('.scn-sheet')) dlg.close();
  };
}
