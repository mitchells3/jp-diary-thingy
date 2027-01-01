// setup.js — "Check my setup": one screen that checks everything the app depends on and says how to fix it.
// Cost-aware: at most 3 Gemini requests per run (one tiny chat reply, one short voice line, and a key check
// or the voice fallback only when needed). runChecks() is UI-free and dependency-injected for tests.
import { activeLang } from '../lang.js';
import { html, raw, formatBytes, localDateStr } from '../util.js';
import { icons } from './icons.js';

export const MAX_GEMINI_REQUESTS = 3;
const SAY = 'はい、準備できました。';

export const CHECKS = [
  { id: 'key', title: 'Gemini API key' },
  { id: 'chat', title: 'Feedback model' },
  { id: 'practice', title: 'Practice module' },
  { id: 'voice', title: 'Natural voice (Gemini)' },
  { id: 'devicevoice', title: 'Device voice' },
  { id: 'mic', title: 'Microphone' },
  { id: 'storage', title: 'Storage' },
  { id: 'backup', title: 'Backups' },
  { id: 'anki', title: 'Anki direct send (optional)' },
];

const platform = () => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/iP(hone|ad|od)/.test(ua) || (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Mac/i.test(ua)) return 'mac';
  if (/Win/i.test(ua)) return 'windows';
  return 'other';
};
const VOICE_FIX = {
  ios: 'Settings → Accessibility → Spoken Content → Voices → Japanese → download Kyoko or O-ren (Enhanced).',
  mac: 'System Settings → Accessibility → Spoken Content → System voice → Manage Voices… → Japanese → Kyoko (Enhanced).',
  windows: 'Settings → Time & language → Speech → Add voices → Japanese, then restart the browser.',
  android: 'Settings → System → Languages → Text-to-speech → Google → Install voice data → Japanese.',
  other: 'Install a Japanese voice in your system’s text-to-speech settings.',
};
const voiceFix = (p) => (activeLang() === 'ko' ? VOICE_FIX[p].replace(/Japanese/g, 'Korean').replace(/Kyoko( or O-ren)?/, 'Yuna') : VOICE_FIX[p]);
const MIC_FIX = {
  ios: 'Settings → Safari (or the home-screen app) → Microphone → Allow, then reload.',
  android: 'Tap the icon left of the address bar → Permissions → Microphone → Allow.',
  mac: 'Click the icon left of the address bar → Microphone → Allow. Also System Settings → Privacy & Security → Microphone → enable your browser.',
  windows: 'Click the icon left of the address bar → Microphone → Allow. Also Windows Settings → Privacy → Microphone → allow desktop apps.',
  other: 'Allow the microphone for this site in your browser’s site settings.',
};

/** Wrap ai.js so gemini-tts can only make `left()` more requests (the rest throw 'aborted', which leaves model health alone). */
function budgetedAI(ai, budget) {
  return {
    ...ai,
    requestJson: (...a) => {
      if (budget.used >= MAX_GEMINI_REQUESTS) return Promise.reject(new ai.AIError('aborted', 'Setup check request budget used'));
      budget.used++;
      return ai.requestJson(...a);
    },
  };
}

function aiErrorText(e) {
  const c = e?.code;
  if (c === 'auth') return 'the key was rejected';
  if (c === 'rate_limit') return 'its free-tier limit is reached for now';
  if (c === 'network') return typeof navigator !== 'undefined' && navigator.onLine === false ? 'you’re offline' : 'Gemini didn’t answer';
  if (c === 'model') return 'model not available for your key';
  return String(e?.message || e || 'unknown error').slice(0, 120);
}

/**
 * Run every check. deps (all optional, injected in tests):
 *  loadAI, loadPractice, loadGeminiTTS, japaneseVoiceInfo, queryPermission(name), storageEstimate, isPersisted,
 *  backupStatus, folderPermission, ankiConnectStatus, isDesktop
 * onUpdate(id, row) is called as each row changes. -> { rows: {id: row}, geminiRequests, voiceSamples }
 * row: { state: 'run'|'ok'|'warn'|'fail'|'skip', detail, fix, action? }
 */
export async function runChecks(app, deps = {}, onUpdate = () => {}) {
  const rows = {};
  const set = (id, row) => { rows[id] = row; try { onUpdate(id, row); } catch { /* UI */ } };
  for (const c of CHECKS) set(c.id, { state: 'run', detail: 'Checking…' });
  const budget = { used: 0 };
  const s = app.settings || {};
  const key = String(s.apiKey || '').trim();
  let voiceSamples = null;

  const local = [
    // Practice module
    (async () => {
      try {
        const m = await (deps.loadPractice || app.loadPractice)();
        set('practice', { state: 'ok', detail: `Loaded${m?.SCENARIOS?.length ? ` · ${m.SCENARIOS.length} scenarios` : ''}.` });
      } catch (e) {
        set('practice', { state: 'fail', detail: `Couldn’t load (${String(e?.message || e).slice(0, 80)}).`, fix: 'Reload the app while online; if it persists, clear the site data and reinstall.' });
      }
    })(),
    // Device voice
    (async () => {
      const info = await (deps.japaneseVoiceInfo || (async () => (await import('../tts.js'))[activeLang() === 'ko' ? 'koreanVoiceInfo' : 'japaneseVoiceInfo']()))().catch(() => ({ available: false }));
      const gem = (s.ttsEngine || 'gemini') === 'gemini' && key;
      if (info.available) set('devicevoice', { state: 'ok', detail: `${info.voiceName}${gem ? ' — used when Gemini’s voice isn’t available.' : '.'}` });
      else set('devicevoice', { state: gem ? 'warn' : 'fail', detail: gem ? 'None installed — only matters as the offline fallback.' : `No ${activeLang() === 'ko' ? 'Korean' : 'Japanese'} voice installed, so replies can’t be read aloud.`, fix: voiceFix(deps.platform || platform()) });
    })(),
    // Microphone
    (async () => {
      const q = deps.queryPermission || (async (name) => (await navigator.permissions.query({ name })).state);
      let st = null;
      try { st = await q('microphone'); } catch { st = null; }
      if (st === 'granted') set('mic', { state: 'ok', detail: 'Allowed.', action: 'mic' });
      else if (st === 'denied') set('mic', { state: 'fail', detail: 'Blocked for this site.', fix: MIC_FIX[deps.platform || platform()], action: 'mic' });
      else set('mic', { state: 'warn', detail: st === 'prompt' ? 'Not allowed yet — you’ll be asked when you first record.' : 'Can’t tell from here.', fix: 'Tap “Test mic” to record 1 second.', action: 'mic' });
    })(),
    // Storage
    (async () => {
      const est = await (deps.storageEstimate || app.db.storageEstimate)().catch(() => null);
      const persisted = await (deps.isPersisted || app.db.isPersisted)().catch(() => false);
      const use = est?.usage != null ? `Using ${formatBytes(est.usage)}${est.quota ? ` of ~${formatBytes(est.quota)}` : ''}. ` : '';
      if (persisted) set('storage', { state: 'ok', detail: `${use}Persistent — the browser won’t clear it.` });
      else set('storage', { state: 'warn', detail: `${use}Not persistent: the browser may clear it if space runs low.`, fix: 'Tap “Keep my data safe”, install the app to your home screen/dock, and keep backups.', action: 'persist' });
    })(),
    // Backups
    (async () => {
      let st;
      try { st = (deps.backupStatus || (await import('../backup.js')).backupStatus)(app); } catch { st = null; }
      if (!st) { set('backup', { state: 'warn', detail: 'Backup module unavailable.' }); return; }
      const fp = st.folderName ? await (deps.folderPermission || (async () => (await import('../backup.js')).folderPermission())).call(null).catch(() => null) : null;
      const folder = st.folderName ? ` Folder: ${st.folderName}${fp && fp !== 'granted' ? ' (needs permission again — tap “Back up now” in Settings)' : ''}.` : '';
      const last = st.lastBackupAt ? `Last backup ${st.daysSince === 0 ? 'today' : `${st.daysSince} day${st.daysSince === 1 ? '' : 's'} ago`} (${localDateStr(new Date(st.lastBackupAt))}).` : 'No backup yet.';
      const hasData = (app.entries?.length || 0) + (app.sessions?.length || 0) > 0;
      if (st.lastBackupAt && st.daysSince <= 7 && !(fp && fp !== 'granted')) set('backup', { state: 'ok', detail: last + folder });
      else if (!hasData && !st.lastBackupAt) set('backup', { state: 'ok', detail: 'Nothing to back up yet.' });
      else set('backup', { state: 'warn', detail: last + folder, fix: st.folderSupported && !st.folderName ? 'Download one now, or pick a folder in Settings for automatic daily backups.' : 'Download a backup now (Settings → Backups).', action: 'backup' });
    })(),
    // Anki — optional and only on a tap (probing 127.0.0.1 logs a browser console error when Anki is closed).
    (async () => {
      const desktop = deps.isDesktop ?? !['ios', 'android'].includes(platform());
      if (!desktop) { set('anki', { state: 'skip', detail: 'Optional. Direct send needs Anki on a computer — on this device use Settings → Anki → Export file for Anki.' }); return; }
      if (!deps.probeAnki) { set('anki', { state: 'skip', detail: 'Optional — only if you send cards straight to Anki on this computer. Open Anki first, then tap “Check Anki”.', action: 'ankicheck' }); return; }
      set('anki', await checkAnki(app, deps));
    })(),
  ];

  // ---------- Gemini (sequential, budgeted) ----------
  const gemini = (async () => {
    if (!key) {
      set('key', { state: 'fail', detail: 'No key yet — entries are saved but not analysed.', fix: 'Settings → Gemini: create a free key at aistudio.google.com/apikey and paste it.', action: 'settings' });
      set('chat', { state: 'skip', detail: 'Needs a key.' });
      set('voice', { state: 'skip', detail: 'Needs a key — your device voice is used instead.' });
      return;
    }
    let ai;
    try { ai = await (deps.loadAI || app.loadAI)(); } catch (e) {
      for (const id of ['key', 'chat', 'voice']) set(id, { state: 'fail', detail: 'The AI module didn’t load.', fix: 'Reload the app while online.' });
      return;
    }
    let keyOk = false;
    // 1) tiny chat reply (also proves the key works)
    budget.used++;
    try {
      const { data, model } = await ai.generateJson({
        apiKey: key, model: s.model || ai.DEFAULT_MODEL, maxModels: 1, timeoutMs: 30000, maxOutputTokens: 512,
        parts: [{ text: 'Setup check. Reply with JSON {"ok": true, "reply": "<a 3-word Japanese greeting>"}.' }],
        schema: { type: 'object', properties: { ok: { type: 'boolean' }, reply: { type: 'string' } }, required: ['ok'] },
        what: 'a tiny setup check',
      });
      keyOk = true;
      set('key', { state: 'ok', detail: 'Works.' });
      const chosen = s.model || ai.DEFAULT_MODEL;
      set('chat', { state: 'ok', detail: `${model} answered${data?.reply ? ` (“${String(data.reply).slice(0, 30)}”)` : ''}.${model !== chosen ? ` Your choice ${chosen} was skipped (recently failing) — the app switches back automatically.` : ''}`, model });
    } catch (e) {
      if (e?.code === 'auth') {
        set('key', { state: 'fail', detail: 'Google rejected the key.', fix: 'Copy the key again from aistudio.google.com/apikey and paste it in Settings → Gemini.', action: 'settings' });
        set('chat', { state: 'skip', detail: 'Needs a working key.' });
        set('voice', { state: 'skip', detail: 'Needs a working key.' });
        return;
      }
      // 2) key check only when the chat call didn't prove it
      budget.used++;
      try { await ai.testKey(key); keyOk = true; set('key', { state: 'ok', detail: 'Works.' }); } catch (e2) {
        set('key', e2?.code === 'auth' ? { state: 'fail', detail: 'Google rejected the key.', fix: 'Paste a fresh key in Settings → Gemini.', action: 'settings' }
          : { state: 'warn', detail: `Couldn’t check (${aiErrorText(e2)}).`, fix: 'Check your connection and run again.' });
      }
      const m = s.model || ai.getWorkingModel?.() || ai.DEFAULT_MODEL;
      set('chat', e?.code === 'rate_limit'
        ? { state: 'warn', detail: `${m}: ${aiErrorText(e)}.`, fix: 'The app tries other models automatically; the free limit resets at midnight Pacific time.' }
        : { state: e?.code === 'network' ? 'warn' : 'fail', detail: `${m}: ${aiErrorText(e)}.`, fix: e?.code === 'model' ? 'Pick another model in Settings → Gemini.' : 'Run again in a minute; if it keeps failing, pick another model in Settings.' });
    }
    if (!keyOk) { set('voice', { state: 'skip', detail: 'Needs a working key.' }); return; }
    // 3) voice: streaming first when the app would use it, else (or on failure) the normal request
    if ((s.ttsEngine || 'gemini') !== 'gemini') { set('voice', { state: 'skip', detail: 'Off — you chose the device voice (Settings → Practice voice).' }); return; }
    let tts;
    try { tts = await (deps.loadGeminiTTS || (() => import('../gemini-tts.js')))(); } catch { set('voice', { state: 'fail', detail: 'Voice module didn’t load.', fix: 'Reload the app while online.' }); return; }
    const voice = s.ttsVoice || 'Kore';
    let streamNote = '';
    if (tts.streamingPreferred?.() && budget.used < MAX_GEMINI_REQUESTS) {
      budget.used++;
      const chunks = [];
      try {
        const r = await tts.synthesizeStream({ ai, apiKey: key, text: SAY, voice, style: 'friendly', rate: 1, onChunk: (c, sr) => chunks.push([c, sr]) });
        voiceSamples = chunks;
        set('voice', { state: 'ok', detail: `${r.model} · voice ${voice} · streaming: yes (replies start playing sooner).`, model: r.model, streaming: true, action: 'play' });
        return;
      } catch (e) {
        if (e?.code === 'rate_limit' || e?.code === 'auth') {
          set('voice', { state: 'warn', detail: `Gemini voice: ${aiErrorText(e)}. Your device voice is used until it resets.`, fix: 'Nothing to do — it resets at midnight Pacific time. Saved clips still play.', streaming: false });
          return;
        }
        streamNote = `streaming: no (${aiErrorText(e)}), fell back to a normal request`;
      }
    } else streamNote = 'streaming: off (it failed recently or another voice model is in use)';
    if (budget.used >= MAX_GEMINI_REQUESTS) {
      set('voice', { state: 'warn', detail: `${streamNote}. Not tested further to stay within ${MAX_GEMINI_REQUESTS} requests.`, fix: 'Run again later, or use Settings → Test voice.', streaming: false });
      return;
    }
    try {
      const r = await tts.synthesize({ ai: budgetedAI(ai, budget), apiKey: key, text: SAY, voice, style: 'friendly', rate: 1 });
      voiceSamples = [[r.samples, r.sampleRate]];
      set('voice', { state: 'ok', detail: `${r.model} · voice ${voice} · ${streamNote}.`, model: r.model, streaming: false, action: 'play' });
    } catch (e) {
      set('voice', { state: 'warn', detail: `Gemini voice: ${aiErrorText(e)} (${streamNote.replace(', fell back to a normal request', '')}). Your device voice is used instead.`, fix: e?.code === 'rate_limit' ? 'It resets at midnight Pacific time.' : 'Run again later; the app keeps working with the device voice.', streaming: false });
    }
  })();

  await Promise.all([...local, gemini]);
  return { rows, geminiRequests: budget.used, voiceSamples };
}

// ---------------------------------------------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------------------------------------------

/** The Anki row (AnkiConnect status). Exported so the view can run it on a tap. */
export async function checkAnki(app, deps = {}) {
  let st;
  try { st = await (deps.ankiConnectStatus || (await import('../anki.js')).ankiConnectStatus)(app); } catch (e) { st = { ok: false, error: 'anki', message: String(e?.message || e) }; }
  if (st.ok) return { state: 'ok', detail: `Connected · AnkiConnect v${st.version}. Deck: ${app.settings?.ankiDecks?.[app.lang?.() || 'ja'] || app.settings?.ankiDeck || '話し日記 Hanashi Nikki'}.`, action: 'ankicheck' };
  return { state: 'warn', detail: st.error === 'not_running' ? 'Optional · Anki isn’t open (fine if you don’t use direct send).' : `Optional · ${st.message}`, fix: st.fix || 'See Settings → Anki for setup help.', action: st.error === 'cors' || st.error === 'anki_denied' || st.error === 'local_network' ? 'ankihelp' : 'ankicheck' };
}

const MARK = { ok: '✓', warn: '⚠', fail: '✗', skip: '–', run: '' };
const LABEL = { ok: 'OK', warn: 'Warning', fail: 'Problem', skip: 'Skipped', run: 'Checking' };

function rowHtml(c, r = { state: 'run', detail: 'Checking…' }) {
  const action = {
    mic: html`<button class="btn btn-ghost btn-small" data-testmic>${raw(icons.micTiny)} Test mic</button>`,
    persist: html`<button class="btn btn-ghost btn-small" data-persist>Keep my data safe</button>`,
    backup: html`<button class="btn btn-ghost btn-small" data-backupnow>Download backup</button>`,
    settings: html`<a class="btn btn-ghost btn-small" href="#/settings">Open Settings</a>`,
    ankihelp: html`<a class="btn btn-ghost btn-small" href="#/settings" data-ankihelp>Anki setup help</a>`,
    ankicheck: html`<button class="btn btn-ghost btn-small" data-ankicheck>Check Anki</button>`,
    play: html`<button class="btn btn-ghost btn-small" data-playvoice>${raw(icons.play)} Play</button>`,
  }[r.action];
  return html`<li class="chk chk-${r.state}" data-check="${c.id}" data-state="${r.state}">
    <span class="chk-mark" aria-label="${LABEL[r.state]}">${r.state === 'run' ? raw('<span class="chk-spin" aria-hidden="true"></span>') : MARK[r.state]}</span>
    <div class="chk-body">
      <p class="chk-title">${c.title}</p>
      <p class="chk-detail small">${r.detail || ''}</p>
      ${r.fix && r.state !== 'ok' ? html`<p class="chk-fix small">→ ${r.fix}</p>` : ''}
      ${action ? html`<div class="chk-act">${action}</div>` : ''}
      ${c.id === 'mic' ? html`<p class="chk-detail small" data-micresult hidden></p>` : ''}
    </div>
  </li>`;
}

export function render(root, app) {
  let running = false, alive = true, samples = null;
  root.innerHTML = String(html`
    <header class="page-head"><div><p class="eyebrow">Settings › Setup</p><h1>Check my setup</h1></div></header>
    <section class="card setup-intro">
      <p class="small">Checks your key, models, voices, microphone, storage, backups and Anki, and says how to fix anything that’s off.</p>
      <p class="muted small">Uses at most ${MAX_GEMINI_REQUESTS} small Gemini requests per run (one tiny reply, one short voice line, plus a key check or voice retry only if needed) — a negligible share of the free daily limit.</p>
      <div class="btn-row"><button class="btn btn-primary" data-rerun disabled>Run again</button></div>
      <p class="muted small" data-summary role="status"></p>
    </section>
    <ul class="card chk-list" data-checks>${CHECKS.map((c) => rowHtml(c))}</ul>`);

  const list = root.querySelector('[data-checks]');
  const summary = root.querySelector('[data-summary]');
  const update = (id, r) => {
    if (!alive) return;
    const li = list.querySelector(`[data-check="${id}"]`);
    if (li) li.outerHTML = String(rowHtml(CHECKS.find((c) => c.id === id), r));
  };

  async function run() {
    if (running) return;
    running = true; samples = null;
    const btn = root.querySelector('[data-rerun]'); btn.disabled = true; btn.textContent = 'Checking…';
    summary.textContent = '';
    const t0 = Date.now();
    try {
      const res = await runChecks(app, {}, update);
      samples = res.voiceSamples;
      if (!alive) return;
      const vals = Object.values(res.rows);
      const n = (st) => vals.filter((r) => r.state === st).length;
      summary.textContent = `${n('ok')} OK · ${n('warn')} warning${n('warn') === 1 ? '' : 's'} · ${n('fail')} problem${n('fail') === 1 ? '' : 's'} · ${res.geminiRequests} Gemini request${res.geminiRequests === 1 ? '' : 's'} · ${((Date.now() - t0) / 1000).toFixed(1)} s`;
    } finally {
      running = false;
      if (alive) { btn.disabled = false; btn.textContent = 'Run again'; }
    }
  }

  async function testMic(b) {
    const out = root.querySelector('[data-micresult]');
    b.disabled = true;
    out.hidden = false; out.textContent = 'Recording 1 second… say something.';
    let peak = 0;
    try {
      const audio = await app.loadAudio();
      const rec = await audio.startRecording({ onLevel: (l) => { peak = Math.max(peak, l); } });
      await new Promise((r) => setTimeout(r, 1100));
      const { durationSec } = await rec.stop();
      out.textContent = peak > 0.15 ? `✓ Mic works — recorded ${durationSec.toFixed(1)} s and heard you.` : `⚠ Recorded ${durationSec.toFixed(1)} s but it was very quiet. Check the input device and level.`;
      out.className = `chk-detail small ${peak > 0.15 ? 'good' : 'warn'}`;
    } catch (e) {
      out.textContent = e?.code === 'permission' ? `✗ Microphone blocked. ${MIC_FIX[platform()]}` : e?.code === 'no_device' ? '✗ No microphone found.' : `✗ ${e?.message || e}`;
      out.className = 'chk-detail small bad';
    } finally { b.disabled = false; }
  }

  function play() {
    if (!samples?.length) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = new C();
    let t = ctx.currentTime + 0.05;
    for (const [s, sr] of samples) {
      const buf = ctx.createBuffer(1, s.length, sr); buf.copyToChannel(s, 0);
      const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start(t); t += buf.duration;
    }
    setTimeout(() => ctx.close().catch(() => {}), (t - ctx.currentTime + 0.5) * 1000);
  }

  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button,a');
    if (!b) return;
    if (b.matches('[data-rerun]')) run();
    else if (b.matches('[data-testmic]')) testMic(b);
    else if (b.matches('[data-playvoice]')) play();
    else if (b.matches('[data-ankicheck]')) {
      b.disabled = true; b.textContent = 'Checking…';
      const r = await checkAnki(app);
      if (alive) update('anki', r);
    }
    else if (b.matches('[data-persist]')) {
      const ok = await app.db.requestPersist();
      app.toast(ok ? 'Storage is now persistent.' : 'The browser didn’t allow it. Installing the app and using it regularly helps; keep backups too.', { kind: ok ? 'info' : 'warn' });
      if (ok) run();
    } else if (b.matches('[data-backupnow]')) {
      b.disabled = true;
      try { const { downloadBackup } = await import('../backup.js'); const r = await downloadBackup(app); if (!r.cancelled) app.toast(`Backup downloaded (${r.sizeText || formatBytes(r.size)}).`); }
      catch (e) { app.toast(`Backup failed: ${e.message}`, { kind: 'error' }); }
      finally { b.disabled = false; }
    } else if (b.matches('[data-ankihelp]')) {
      try { sessionStorage.setItem('hanashi-open-anki-help', '1'); } catch { /* */ }
    }
  });

  run();
  return () => { alive = false; };
}
