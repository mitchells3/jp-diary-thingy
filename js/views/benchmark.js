// benchmark.js — v8 Pedagogy: monthly benchmark (#/benchmark). The same fixed prompt for the learner's level, recorded
// every 30 days, then compared side by side: transcript, pace, errors / 100 characters, grammar used, longest unbroken run.
// The recording is an ordinary diary entry (counts for the streak) tagged entry.benchmark = { level, promptId }.
import { html, raw, formatDateJa, formatDuration, localDateStr, addDays } from '../util.js';
import { icons } from './icons.js';
import { benchmarkStatus, benchmarkEntries, benchmarkRow, compareBenchmarks, benchmarkPrompt } from '../progress.js';

const VERDICT = { better: ['↑', 'better'], worse: ['↓', 'worse'], same: ['=', 'about the same'], 'n/a': ['', ''] };
const fmtV = (m, v) => (v == null || !Number.isFinite(v) ? '–' : `${Math.round(v * 10) / 10}${m.unit || ''}`);

/** Small "benchmark due" nudge for Today (another view can mount this; returns '' when nothing is due). */
export function benchmarkNudgeHtml(app) {
  const st = benchmarkStatus(app.langEntries ? app.langEntries() : app.entries, { today: localDateStr(), level: app.settings.level || 'N3', snoozeUntil: app.settings.benchmarkSnooze || '' });
  if (!st.due) return '';
  return html`<div class="card nudge bench-nudge" data-bench-nudge><p><b>${st.count ? 'Monthly benchmark due' : 'Record your first benchmark'}</b> — the same prompt every 30 days, so you can hear your progress.</p>
    <a class="btn btn-primary btn-small" href="#/benchmark">Record it (≈2 min)</a></div>`;
}

export async function render(root, app) {
  const offs = [];
  let alive = true;
  let ctrl = null, timer = 0, phase = 'idle', stepText = '', err = '';
  let pickA = null, pickB = null;
  const urls = new Map();
  app.loadAudio?.().catch(() => {});
  let points = null;
  try { points = (await import('../content/index.js')).grammarFor(app.settings.language || 'ja'); } catch { points = null; }

  const entries = () => (app.langEntries ? app.langEntries() : app.entries);
  function status() {
    return benchmarkStatus(entries(), { today: localDateStr(), level: app.settings.level || 'N3', snoozeUntil: app.settings.benchmarkSnooze || '' });
  }

  function recorderHtml(st) {
    const p = st.prompt;
    return html`<section class="card bench-rec" data-bench-rec>
      <p class="label">${st.count ? `Benchmark #${st.count + 1}` : 'Your first benchmark'}${p.level ? ` · ${p.level}` : ''}</p>
      <p lang="ja" class="bench-prompt">${p.ja}</p>
      <p class="muted">${p.en}</p>
      <p class="small muted">Talk for about 1–2 minutes. No notes, no retakes — this is a snapshot of how you speak today. It’s saved as a normal diary entry too.</p>
      ${phase === 'recording' ? html`<div class="bench-live" role="status"><span class="rec-dot" aria-hidden="true"></span> <b data-bench-time>0:00</b> <span class="small muted">recording…</span></div>
        <button class="btn btn-primary" data-bench-stop>■ Stop and save</button> <button class="btn btn-ghost btn-small" data-bench-cancel>Cancel</button>`
        : phase === 'saving' ? html`<p role="status"><span class="spinner tiny" aria-hidden="true"></span> ${stepText || 'Saving…'}</p>`
        : html`<button class="btn ${st.due ? 'btn-primary' : 'btn-secondary'}" data-bench-start>${raw(icons.micSmall || '')} ${st.due ? 'Start recording' : 'Record one now anyway'}</button>
          ${st.due && st.count ? html` <button class="btn btn-ghost btn-small" data-bench-snooze>Remind me in a week</button>` : ''}`}
      ${err ? html`<p class="error-text small" role="alert">${err}</p>` : ''}
    </section>`;
  }

  function compareHtml(list) {
    const rows = list.map((e) => benchmarkRow(e, points));
    if (!rows.length) return '';
    if (rows.length === 1) {
      const r = rows[0];
      return html`<section class="card bench-one"><h2 class="card-title">Your baseline · ${formatDateJa(r.date)}</h2>
        ${!r.analyzed ? html`<p class="small muted">Waiting for feedback — numbers appear once the entry is analysed.</p>` : ''}
        <dl class="stats">${compareBenchmarks(r, r).map((m) => html`<div class="stat"><dt>${m.label}</dt><dd><b>${fmtV(m, m.a)}</b></dd></div>`)}</dl>
        <p class="small muted">Next month you’ll see this side by side with your next recording.</p>
        <a class="btn btn-ghost btn-small" href="#/entry/${r.id}">Open the entry</a></section>`;
    }
    const a = rows.find((r) => r.id === pickA) || rows[0];
    const b = rows.find((r) => r.id === pickB) || rows[rows.length - 1];
    const cmp = compareBenchmarks(a, b);
    const sel = (which, cur) => html`<select data-bench-pick="${which}" aria-label="${which === 'a' ? 'Earlier recording' : 'Later recording'}">${rows.map((r) => html`<option value="${r.id}" ${r.id === cur.id ? 'selected' : ''}>${r.date}</option>`)}</select>`;
    const col = (r) => html`<div class="bench-col">
        <p class="label">${formatDateJa(r.date)} · ${formatDuration(r.durationSec)}</p>
        <button class="btn btn-ghost btn-small" data-bench-play="${r.id}">${raw(icons.play)} Listen</button>
        <p lang="ja" class="bench-transcript">${r.transcript || '(no transcript yet)'}</p>
        ${r.grammar.length ? html`<p class="small muted">Grammar used right: <span lang="ja">${r.grammar.map((g) => g.title).join('、')}</span></p>` : ''}
      </div>`;
    return html`<section class="card bench-compare" data-bench-compare>
      <h2 class="card-title">Side by side <span lang="ja" class="muted">比べる</span></h2>
      <p class="small bench-picks">${sel('a', a)} → ${sel('b', b)}</p>
      <table class="bench-table"><thead><tr><th></th><th>${a.date}</th><th>${b.date}</th><th></th></tr></thead>
        <tbody>${cmp.map((m) => html`<tr class="bv-${m.verdict.replace('/', '')}"><th scope="row">${m.label}</th><td>${fmtV(m, m.a)}</td><td>${fmtV(m, m.b)}</td>
          <td aria-label="${VERDICT[m.verdict][1]}">${VERDICT[m.verdict][0]}</td></tr>`)}</tbody></table>
      <p class="small muted">Measured on your phone (pace, pauses, longest run) and counted from the corrections (errors, grammar) — not AI scores.</p>
      <div class="bench-cols">${col(a)}${col(b)}</div>
    </section>`;
  }

  function paint() {
    if (!alive) return;
    const st = status();
    const list = benchmarkEntries(entries());
    root.innerHTML = String(html`<header class="page-head"><a class="back-btn" href="#/trends" aria-label="Back to Trends">${raw(icons.back)}</a>
        <div class="grow"><p class="eyebrow">Every 30 days</p><h1>Monthly benchmark <span lang="ja" class="muted">定点観測</span></h1></div></header>
      ${!st.due && st.count ? html`<p class="small muted bench-next">Next benchmark ${st.nextDate ? html`on <b>${st.nextDate}</b> (${st.daysLeft} day${st.daysLeft === 1 ? '' : 's'})` : ''}.</p>` : ''}
      ${recorderHtml(st)}
      ${compareHtml(list)}`);
  }

  async function start() {
    err = '';
    if (app.isRecording) { err = 'Stop the other recording first.'; paint(); return; }
    const audio = app.audio;
    if (!audio) { err = 'Loading the recorder… tap again in a second.'; paint(); app.loadAudio?.().then(() => { if (alive) { err = ''; paint(); } }).catch(() => {}); return; }
    if (!audio.isRecordingSupported?.()) { err = 'Recording isn’t supported in this browser.'; paint(); return; }
    let p;
    try { p = audio.startRecording({}); } catch (e) { p = Promise.reject(e); }
    phase = 'recording'; app.isRecording = true; app.recordingHash = '#/benchmark'; paint();
    try {
      ctrl = await p;
    } catch (e) {
      phase = 'idle'; app.isRecording = false; app.recordingHash = null;
      err = e?.name === 'NotAllowedError' || e?.code === 'denied' ? 'Microphone permission is off — allow it in your browser settings.' : 'Couldn’t start the microphone.';
      paint(); return;
    }
    if (!alive) { try { ctrl.cancel(); } catch { /* */ } return; }
    timer = setInterval(() => { const el = root.querySelector('[data-bench-time]'); if (el && ctrl) el.textContent = formatDuration(ctrl.elapsedSec()); }, 250);
  }
  function endRec() { clearInterval(timer); timer = 0; app.isRecording = false; app.recordingHash = null; }
  async function stop() {
    if (!ctrl) return;
    const c = ctrl; ctrl = null; endRec();
    phase = 'saving'; stepText = 'Saving…'; paint();
    try {
      const rec = await c.stop();
      if (!rec?.blob?.size || (rec.durationSec || 0) < 5) { phase = 'idle'; err = 'That was very short — try again and talk for a minute or two.'; paint(); return; }
      const st = status();
      const steps = { save: 'Saving…', decode: 'Preparing the audio…', measure: 'Measuring pace and pauses…', ai: 'Getting feedback from Gemini (20–60 s)…' };
      await app.saveRecording(rec, { ja: st.prompt.ja, en: st.prompt.en }, (step, state) => { if (state === 'active' && steps[step]) { stepText = steps[step]; paint(); } },
        null, { benchmark: { level: st.prompt.level, promptId: st.prompt.id } });
      phase = 'idle'; stepText = '';
      app.toast('Benchmark saved.');
      pickB = null;
    } catch (e) {
      phase = 'idle'; err = `Couldn’t save the recording: ${e?.message || e}`;
    }
    paint();
  }
  function cancel() { if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; } endRec(); phase = 'idle'; paint(); }

  async function play(id, btn) {
    const e = entries().find((x) => x.id === id);
    if (!e?.audioId) return;
    let u = urls.get(id);
    if (!u) { const r = await app.db.getAudio(e.audioId); if (!r?.blob) { app.toast('Audio is missing for this recording.', { kind: 'warn' }); return; } u = URL.createObjectURL(r.blob); urls.set(id, u); }
    root.querySelectorAll('audio[data-bench-audio]').forEach((a) => { a.pause(); a.remove(); });
    const el = Object.assign(document.createElement('audio'), { src: u, controls: true });
    el.dataset.benchAudio = id; el.className = 'bench-audio';
    btn.after(el); el.play().catch(() => {});
  }

  root.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button, a');
    if (!t) return;
    if (t.matches('[data-bench-start]')) start();
    else if (t.matches('[data-bench-stop]')) stop();
    else if (t.matches('[data-bench-cancel]')) cancel();
    else if (t.matches('[data-bench-snooze]')) { await app.setSetting('benchmarkSnooze', addDays(localDateStr(), 7)); app.toast('OK — I’ll remind you in a week.'); paint(); }
    else if (t.dataset.benchPlay) play(t.dataset.benchPlay, t);
  });
  root.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t?.dataset?.benchPick === 'a') { pickA = t.value; paint(); } else if (t?.dataset?.benchPick === 'b') { pickB = t.value; paint(); }
  });
  offs.push(app.on('entry', () => { if (phase === 'idle') paint(); }));
  offs.push(app.on('entries', () => { if (phase === 'idle') paint(); }));
  paint();
  return () => {
    alive = false;
    if (ctrl) { try { ctrl.cancel(); } catch { /* */ } ctrl = null; }
    endRec();
    offs.forEach((f) => f());
    for (const u of urls.values()) URL.revokeObjectURL(u);
  };
}

export { benchmarkPrompt };
