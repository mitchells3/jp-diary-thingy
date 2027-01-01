// settings.js — Gemini (key, model, level), practice voice, backups, Anki, language, reminders, data.
// Practice targets moved to Learn › 目標 (#/targets).
import { html, raw, formatBytes, localDateStr } from '../util.js';
import { downloadICS, requestNotificationPermission, notificationsSupported } from '../reminders.js';
import { icons } from './icons.js';
import { isTTSAvailable, japaneseVoiceInfo, koreanVoiceInfo, speak, unlockTTS, activeEngine, savedClipStats, clearSavedClips } from '../tts.js';
import { GEMINI_VOICES } from '../gemini-tts.js';
import { LANGS, currentLang, activeLang } from '../lang.js';
import * as backup from '../backup.js';
import * as anki from '../anki.js';
import * as sfx from '../sfx.js';
import { isInAnki, ankiReviewOn, shouldAskAnkiReview } from '../daily.js';

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const MIN_OPTIONS = [30, 45, 60, 90, 120, 180, 300];
const ago = (ms) => {
  if (!ms) return 'never';
  const d = Math.floor((Date.now() - ms) / 86400000);
  return d <= 0 ? `today (${new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : d === 1 ? 'yesterday' : `${d} days ago (${localDateStr(new Date(ms))})`;
};

export async function render(root, app) {
  let s = app.settings;
  let models = null; // [{id, displayName}]
  let defaultModel = '';
  try { defaultModel = (await app.loadAI()).DEFAULT_MODEL || ''; } catch { /* offline first load */ }

  const notifState = () => !notificationsSupported() ? 'unsupported' : Notification.permission;
  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function modelOptions() {
    const list = models && models.length ? models : [];
    const ids = new Set(list.map((m) => m.id));
    const cur = s.model || defaultModel;
    const extra = [defaultModel, cur].filter((m) => m && !ids.has(m)).filter((m, i, a) => a.indexOf(m) === i)
      .map((id) => ({ id, displayName: id === defaultModel ? `${id} (default)` : id }));
    return [...extra, ...list].map((m) => html`<option value="${m.id}" ${m.id === cur ? 'selected' : ''}>${m.displayName}${m.displayName !== m.id && !m.displayName.includes(m.id) ? ` — ${m.id}` : ''}</option>`);
  }

  let ankiMsg = null; // { kind, text, fix, code }
  let ankiBusy = false;

  function backupCard() {
    const st = backup.backupStatus(app);
    const folderOk = st.folderSupported;
    return html`<h2 class="card-title">${raw(icons.archive)} Backups</h2>
      <p class="small ${st.due ? 'warn-text' : ''}" data-backupstatus>${st.lastBackupAt
        ? `Last backup: ${ago(st.lastBackupAt)}.` : 'No backup yet.'}${st.due ? ' It’s been over a week — download one now.' : ''}</p>
      <button class="btn btn-primary btn-wide" data-export>Download backup now</button>
      <p class="muted small">One file with every entry, practice session, card and recording (never your API key). Keep it somewhere safe — iCloud Drive, Google Drive or your computer.</p>
      ${folderOk ? html`<div class="tools-sub">
          <p class="tools-sub-title">Automatic backups to a folder</p>
          ${st.folderName
            ? html`<p class="small">Folder: <b data-foldername>${st.folderName}</b> · last automatic backup ${ago(st.lastAutoBackupAt)}.</p>
              <div class="btn-row"><button class="btn btn-secondary" data-backupfolder>Back up now</button><button class="btn btn-ghost" data-choosefolder>Change folder…</button></div>
              <p class="muted small">Backs up once a day when you open the app, keeping the newest ${backup.KEEP_BACKUPS} files (hanashi-nikki-backup-<i>date</i>.json). Other files in the folder are never touched. If the browser asks again for permission, tap “Back up now”.</p>
              <button class="btn btn-ghost btn-small" data-forgetfolder>Stop automatic backups</button>`
            : html`<p class="muted small">On this computer the app can save a backup into a folder you choose (e.g. a Dropbox, iCloud Drive or OneDrive folder) every day automatically.</p>
              <button class="btn btn-secondary btn-wide" data-choosefolder>Choose folder…</button>`}
        </div>` : ''}
      <div class="tools-sub">
        <p class="tools-sub-title">Restore</p>
        <label class="btn btn-ghost btn-wide file-btn">Import a backup file<input type="file" accept="application/json,.json" data-import hidden></label>
        <p class="muted small">Merges the file into this device — nothing here is deleted.</p>
      </div>`;
  }

  // ---------- v8: light sync file (phone ↔ Mac) — text only, merges newer-wins ----------
  let syncMsg = null;
  function syncCard() {
    const last = app.settings.lastSyncFrom;
    const folder = backup.supportsFolderBackup() && app.settings.backupDirName;
    return html`<h2 class="card-title">${raw(icons.archive)} Move to another device</h2>
      <p class="small">Studying on your phone and your Mac? Send a small <b>sync file</b> from one and open it on the other. It has your entries’ transcripts and feedback, cards, lesson progress, targets, practice, reads, listening log and settings — <b>no recordings</b> and never your API key.</p>
      <div class="btn-row"><button class="btn btn-primary" data-syncexport>Make a sync file</button>
        <label class="btn btn-secondary file-btn">Open a sync file<input type="file" accept="application/json,.json" data-syncimport hidden></label></div>
      <p class="muted small">Opening one <b>merges</b>: for each entry or card, the newer copy wins; nothing on this device is deleted. Recordings stay on the device that made them (export a full backup to move those).</p>
      ${folder ? html`<div class="tools-sub"><p class="tools-sub-title">Through your backup folder</p>
          <p class="small muted">Saves <code>hanashi-nikki-sync.json</code> in “${app.settings.backupDirName}” — if that folder is in iCloud Drive or Dropbox, your other device can open it.</p>
          <div class="btn-row"><button class="btn btn-secondary" data-synctofolder>Save to folder</button><button class="btn btn-ghost" data-syncfromfolder>Merge from folder</button></div></div>` : ''}
      ${last?.at ? html`<p class="small muted" data-synclast>Last merged ${ago(last.at)}${last.device ? ` · from ${last.device}` : ''}.</p>` : ''}
      ${syncMsg ? html`<p class="small sync-msg ${syncMsg.kind === 'error' ? 'warn-text' : ''}" data-syncmsg role="status">${syncMsg.text}</p>` : ''}`;
  }
  // ---------- v8: get ready for offline ----------
  let offMsg = null, offBusy = false;
  function offlineCard() {
    return html`<h2 class="card-title">Offline</h2>
      <p class="small">Going somewhere without signal? This saves tomorrow’s lesson audio and writes 2 graded reads now, so they work offline. Review cards and the diary always work offline.</p>
      <button class="btn btn-secondary btn-wide" data-offprep ${offBusy ? raw('disabled') : ''}>${offBusy ? 'Getting ready…' : 'Get ready for offline'}</button>
      <p class="muted small">Uses up to 20 of Gemini’s free voice requests (the free voice quota is small — lessons need some live) and 2 text requests. Best on Wi-Fi.</p>
      <label class="check small"><input type="checkbox" data-offauto ${app.settings.offlineAutoWifi ? 'checked' : ''}> <span>Do it by itself once a day on Wi-Fi <span class="muted">(Android; iPhone doesn’t tell apps about Wi-Fi)</span></span></label>
      ${offMsg ? html`<div class="small" data-offmsg role="status">${offMsg.text ? html`<p>${offMsg.text}</p>` : ''}${offMsg.lines ? html`<ul class="off-lines">${offMsg.lines.map((l) => html`<li class="${l.ok ? 'ok' : 'no'}"><span aria-hidden="true">${l.ok ? '✓' : '·'}</span> ${l.text}</li>`)}</ul>` : ''}</div>` : ''}`;
  }

  function ankiCard() {
    const lang = currentLang(app);
    const newForAnki = anki.selectCards(anki.langCards(app), { target: 'anki', lang }).length;
    const toUpdate = anki.dirtyCards ? anki.dirtyCards(anki.langCards(app), lang).length : 0;
    const newForFile = anki.selectCards(anki.langCards(app), { target: 'file', lang }).length;
    const total = anki.selectCards(anki.langCards(app), { onlyNew: false, lang }).length;
    const mobile = anki.isMobileDevice();
    const snippet = anki.ankiConfigSnippet(location.origin, anki.ankiUrl(app));
    const m = ankiMsg;
    return html`<h2 class="card-title">${raw(icons.review)} Anki</h2>
      <p class="muted small">Send the flashcards Gemini makes from your entries and practice into Anki. ${total} card${total === 1 ? '' : 's'} · ${newForAnki} not in Anki yet.</p>
      <label class="check small rv-anki-toggle"><input type="checkbox" data-reviewinanki ${ankiReviewOn(s) ? 'checked' : ''}>
        <span><b>Review in Anki</b> — cards already in Anki leave the in-app Review and its counts (${anki.langCards(app).filter(isInAnki).length} now). New cards are still reviewed here until you send them. <span class="muted">They stay in Browse, tagged “in Anki”.</span></span></label>
      <fieldset class="anki-decks"><legend class="small"><b>Decks</b> <span class="muted">— one per language</span></legend>
        ${Object.entries(LANGS).map(([id, l]) => html`<label class="field"><span>${l.en} <span lang="${id}">${l.name}</span></span>
          <input class="input" type="text" value="${anki.langDeck(app, id)}" placeholder="${anki.DEFAULT_LANG_DECKS[id] || ''}" data-ankilangdeck="${id}" autocomplete="off" spellcheck="false"></label>`)}
        <details class="anki-rules" ${(s.ankiDeckRules || []).length ? raw('open') : ''}><summary class="small">Extra decks (optional)</summary>
          <p class="small muted">Send some cards to their own deck — e.g. grammar cards or listening cards. The first matching rule wins; everything else goes to the language deck. Use <b>::</b> for a subdeck (<span lang="ja">話し日記::文法</span>).</p>
          ${(s.ankiDeckRules || []).map((r, i) => html`<div class="anki-rule" data-rule="${i}">
            <select class="input" data-rulelang aria-label="Language"><option value="" ${!r.lang ? raw('selected') : ''}>Any language</option>
              ${Object.entries(LANGS).map(([id, l]) => html`<option value="${id}" ${r.lang === id ? raw('selected') : ''}>${l.en}</option>`)}</select>
            <select class="input" data-rulematch aria-label="Which cards">
              <optgroup label="Card type">${Object.entries(anki.DECK_RULE_KINDS).map(([k, lbl]) => html`<option value="kind:${k}" ${r.match === `kind:${k}` ? raw('selected') : ''}>${lbl}</option>`)}</optgroup>
              <optgroup label="Where it came from">${Object.entries(anki.DECK_RULE_SOURCES).map(([k, lbl]) => html`<option value="source:${k}" ${r.match === `source:${k}` ? raw('selected') : ''}>${lbl}</option>`)}</optgroup></select>
            <input class="input" type="text" value="${r.deck || ''}" placeholder="Deck name" data-ruledeck aria-label="Deck name" autocomplete="off" spellcheck="false">
            <button type="button" class="btn btn-ghost btn-small" data-ruledel aria-label="Remove this rule">✕</button></div>`)}
          <button type="button" class="btn btn-secondary btn-small" data-ruleadd>＋ Add an extra deck</button>
          <p class="small muted">Cards already in Anki stay where they are; rules apply to cards sent from now on.</p>
        </details></fieldset>
      ${mobile ? '' : html`
        <label class="check small"><input type="checkbox" data-ankiaudio ${s.apiKey ? 'checked' : 'disabled'}> <span>Add the natural voice to each card ${s.apiKey ? html`<span class="muted">(uses your Gemini voice allowance; stops adding audio if the limit is reached)</span>` : html`<span class="muted">(needs a Gemini key)</span>`}</span></label>
        <button class="btn btn-primary btn-wide" data-ankisend ${ankiBusy ? 'disabled' : ''}>${ankiBusy ? 'Sending…' : (newForAnki || toUpdate) ? `Send to Anki${newForAnki ? ` · ${newForAnki} new` : ''}${toUpdate ? ` · ${toUpdate} to update` : ''}` : 'Send new cards to Anki'}</button>`}
      <p class="small ${m ? `key-status ${m.kind}` : 'muted'}" data-ankistatus role="status">${m ? m.text : `Last sent: ${ago(s.ankiLastSyncAt)}.`}</p>
      ${m?.fix ? html`<p class="small tools-fix" data-ankifix>→ ${m.fix}</p>` : ''}
      <button class="btn btn-secondary btn-wide" data-ankifile>Export file for Anki${newForFile ? ` (${newForFile} new)` : ''}</button>
      <label class="check small"><input type="checkbox" data-ankiall> <span>Include cards I already exported or sent (file only)</span></label>
      <details class="tools-help" data-ankihelp ${m && ['cors', 'anki_denied', 'local_network', 'api_key', 'old_version'].includes(m.code) ? 'open' : ''}>
        <summary>Setup help</summary>
        <p class="small"><b>Export file (any device):</b> In Anki on your computer choose <b>File → Import…</b>, pick the downloaded <span class="mono">.txt</span> file and click <b>Import</b> — deck and tags are filled in for you. AnkiMobile / AnkiDroid can import the same file from Files.</p>
        <p class="small"><b>Direct send (computer, Chrome / Edge / Firefox):</b></p>
        <ol class="howto">
          <li>Install <a href="https://apps.ankiweb.net" target="_blank" rel="noopener">Anki</a>, then in Anki: <b>Tools → Add-ons → Get Add-ons…</b>, code <span class="mono">${anki.ANKICONNECT_CODE}</span> (AnkiConnect), and restart Anki.</li>
          <li>Keep Anki open and tap <b>Send</b>. The first time, Anki asks whether to allow this site — click <b>Yes</b>. Chrome may also ask to access apps on this device — click <b>Allow</b>.</li>
          <li>Still blocked? In Anki: <b>Tools → Add-ons → AnkiConnect → Config</b>, replace everything with this and restart Anki:</li>
        </ol>
        <pre class="tools-snippet mono" data-snippet>${snippet}</pre>
        <button class="btn btn-ghost btn-small" data-copysnippet>Copy config</button>
        <p class="muted small">Safari and iPhone/iPad can’t reach Anki directly — use the export file. Cards land in the “Hanashi Nikki” note type (Front, Back, Note, Audio); already-sent cards are never sent twice.</p>
      </details>`;
  }

  function langCard() {
    const cur = currentLang(app);
    return html`<h2 class="card-title">Language</h2>
      <div class="tools-langs" role="radiogroup" aria-label="Study language">
        ${Object.entries(LANGS).map(([id, l]) => html`<label class="tools-lang ${id === cur ? 'on' : ''} ${l.comingSoon ? 'soon' : ''}">
          <input type="radio" name="lang" value="${id}" data-lang ${id === cur ? 'checked' : ''} ${l.comingSoon ? 'disabled' : ''}>
          <span lang="${id}">${l.name}</span> <span class="muted small">${l.en}${l.comingSoon ? ' · coming soon' : ''}</span></label>`)}
      </div>
      ${cur === 'ko' ? html`<p class="small"><a href="#/hangul" data-hangul-link><span lang="ko">한글</span> Hangul trainer →</a> Start here: letters, final consonants and sound rules.</p>` : ''}
      <p class="muted small">Switching changes lessons, diary prompts and practice to that language; everything you’ve made stays tagged with its language.</p>`;
  }

  function paint() {
    s = app.settings;
    const n = notifState();
    root.innerHTML = String(html`
      <header class="page-head"><div><p class="eyebrow">Settings</p><h1 lang="ja">設定</h1></div><a class="btn btn-secondary btn-small" href="#/help" data-helplink>What’s what?</a></header>

      <nav class="tools-toc small" aria-label="Settings sections">
        <a href="#set-gemini" data-jump>Gemini</a><a href="#set-voice" data-jump>Voice</a><a href="#set-backup" data-jump>Backups</a><a href="#set-sync" data-jump>Other device</a><a href="#set-offline" data-jump>Offline</a><a href="#set-anki" data-jump>Anki</a><a href="#set-lang" data-jump>Language</a><a href="#set-remind" data-jump>Reminders</a><a href="#set-data" data-jump>Data</a>
      </nav>

      <section class="card" id="set-gemini">
        <h2 class="card-title">${raw(icons.key)} Gemini</h2>
        <p class="muted small">Free. Your key stays on this device and is only sent to Google.</p>
        <ol class="howto">
          <li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> and sign in with a Google account.</li>
          <li>Tap <b>Create API key</b>.</li>
          <li>Copy it and paste it below, then tap <b>Save & test</b>.</li>
        </ol>
        <div class="key-row">
          <label class="sr-only" for="apikey">API key</label>
          <input id="apikey" class="input mono" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"
            placeholder="AIza…" value="${s.apiKey || ''}" data-key>
          <button class="icon-btn" data-toggle aria-label="Show key" aria-pressed="false">${raw(icons.eye)}</button>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" data-savekey>Save & test</button>
          ${s.apiKey ? html`<button class="btn btn-ghost" data-clearkey>Remove key</button>` : ''}
        </div>
        <p class="key-status small" data-keystatus role="status"></p>
        <label class="field"><span>Model</span>
          <select class="input" data-model>${modelOptions()}</select></label>
        <p class="muted small" data-modelhint>${s.apiKey ? (models ? `${models.length} models available for your key.` : 'Loading models…') : 'Add a key to load the model list.'}</p>
        <label class="field" ${activeLang() === 'ko' ? 'hidden' : ''}><span>Your level</span>
          <select class="input" data-level>${LEVELS.map((l) => html`<option ${l === (s.level || 'N3') ? 'selected' : ''}>${l}</option>`)}</select></label>
        <a class="btn btn-secondary btn-wide tools-setup-link" href="#/setup" data-setuplink>${raw(icons.check)} Check my setup</a>
        <p class="muted small">Tests your key, models, voices, microphone, storage, backups and Anki in one go.</p>
        <p class="privacy small">⚠︎ Privacy: on Google’s <b>free tier</b>, your prompts and audio may be used by Google to improve its products, and may be reviewed by humans. Don’t say anything you wouldn’t want Google to hear.</p>
      </section>

      <section class="card" data-practice-card id="set-voice">
        <h2 class="card-title">${raw(icons.speaker)} <span lang="ja">練習</span> · Practice voice</h2>
        <label class="check"><input type="checkbox" data-autospeak ${s.autoSpeak === false ? '' : 'checked'}> Read the AI’s replies aloud automatically</label>
        <label class="field"><span>Voice</span>
          <select class="input" data-ttsengine>
            <option value="gemini" ${(s.ttsEngine || 'gemini') === 'gemini' ? 'selected' : ''}>Natural (Gemini)</option>
            <option value="device" ${s.ttsEngine === 'device' ? 'selected' : ''}>Device voice (offline)</option>
          </select></label>
        <label class="field" data-voicefield ${(s.ttsEngine || 'gemini') === 'gemini' ? '' : 'hidden'}><span>Gemini voice</span>
          <select class="input" data-ttsvoice>${raw(GEMINI_VOICES.map((v) => `<option value="${v.id}" ${(s.ttsVoice || 'Kore') === v.id ? 'selected' : ''}>${v.label}</option>`).join(''))}</select></label>
        <label class="field"><span>Voice speed <b data-ratelabel>${Number(s.ttsRate || 0.95).toFixed(2)}×</b></span>
          <input class="range" type="range" min="0.6" max="1.3" step="0.05" value="${Number(s.ttsRate || 0.95)}" data-rate aria-label="Voice speed"></label>
        <button class="btn btn-secondary btn-wide" data-testvoice>Test voice</button>
        <p class="small muted" data-clipstats>${(() => { const st = savedClipStats(); return st.clips
          ? html`Saved voice clips: ${st.clips} (${(st.bytes / 1048576).toFixed(1)} MB of 25 MB max). <button class="btn btn-ghost btn-small" data-clearclips>Clear</button>`
          : 'Saved voice clips: none yet. Lines are saved as you hear them (up to 25 MB), so repeats play instantly.'; })()}</p>
        <p class="small muted" data-voicenote>${(s.ttsEngine || 'gemini') === 'gemini'
          ? (s.apiKey ? 'Replies use Gemini’s natural voice (free tier; replays don’t use your limit). If Gemini’s voice limit is reached or you’re offline, it switches to your device’s voice automatically.' : 'Add your Gemini API key above to use the natural voice. Until then your device’s voice is used.')
          : `Replies use your device’s built-in ${activeLang() === 'ko' ? 'Korean' : 'Japanese'} voice (free, works offline).`}</p>
      </section>

      <section class="card" id="set-feedback" data-fbprefs></section>

      <section class="card" id="set-sound" data-sound-card>
        <h2 class="card-title">${raw(icons.speaker)} Sound</h2>
        <label class="check"><input type="checkbox" data-sfx ${s.sfx === false ? '' : 'checked'}> Sound effects (right / wrong, finishing a lesson…)</label>
        <label class="field"><span>Volume <b data-sfxvollabel>${Math.round((s.sfxVolume ?? 0.5) * 100)}%</b></span>
          <input class="range" type="range" min="0" max="1" step="0.05" value="${s.sfxVolume ?? 0.5}" data-sfxvol aria-label="Sound effects volume" ${s.sfx === false ? 'disabled' : ''}></label>
        <button class="btn btn-secondary btn-wide" data-testsfx>Test sound</button>
        <p class="small muted">Short, quiet sounds made on your device. They never play while you’re recording.</p>
      </section>

      <section class="card" id="set-backup" data-backup-card>${backupCard()}</section>

      <section class="card" id="set-sync" data-sync-card>${syncCard()}</section>

      <section class="card" id="set-offline" data-offline-card>${offlineCard()}</section>

      <section class="card" id="set-anki" data-anki-card>${ankiCard()}</section>

      <section class="card" id="set-lang" data-lang-card>${langCard()}</section>

      <section class="card" id="set-remind">
        <h2 class="card-title">${raw(icons.bell)} Reminders & daily goal</h2>
        <label class="field"><span>Minimum length for streak</span>
          <select class="input" data-min>${MIN_OPTIONS.map((m) => html`<option value="${m}" ${Number(s.minSeconds) === m ? 'selected' : ''}>${m < 60 ? `${m} seconds` : `${m / 60} minute${m > 60 ? 's' : ''}`}</option>`)}</select></label>
        <label class="check small"><input type="checkbox" data-morningon ${s.reminderMorning ? 'checked' : ''}> <span>Morning reminder too <span class="muted">(e.g. on the way to school — quiet mode lets you type it)</span></span></label>
        <label class="field" data-morningfield ${s.reminderMorning ? '' : raw('hidden')}><span>Morning</span><input class="input" type="time" value="${s.reminderMorning || '07:30'}" data-morning></label>
        <label class="field"><span>${s.reminderMorning ? 'Evening' : 'Reminder time'}</span><input class="input" type="time" value="${s.reminderTime || '20:00'}" data-time></label>
        <button class="btn btn-secondary btn-wide" data-ics>${s.reminderMorning ? 'Add both reminders to my calendar' : 'Add daily reminder to my calendar'}</button>
        <p class="muted small">Downloads ${s.reminderMorning ? 'two repeating calendar events' : 'a repeating calendar event'} (.ics) with an alert — the most reliable reminder on iPhone. Open the file and tap “Add All”.</p>
        <button class="btn btn-ghost btn-wide" data-notif ${n === 'granted' || n === 'unsupported' || n === 'denied' ? 'disabled' : ''}>
          ${n === 'granted' ? 'Notifications enabled ✓' : n === 'denied' ? 'Notifications blocked in system settings' : n === 'unsupported' ? 'Notifications not available here' : 'Enable notifications'}</button>
        ${n === 'unsupported' && isIOS && !isStandalone ? html`<p class="muted small">On iPhone, notifications work only after “Add to Home Screen” (Share → Add to Home Screen).</p>` : ''}
        <p class="muted small">When you open the app after the reminder time without an entry, you’ll get a nudge, and the app icon shows a badge.</p>
      </section>

      <section class="card" id="set-data">
        <h2 class="card-title">Your data</h2>
        <p class="small" data-storage>Checking storage…</p>
        <button class="btn btn-ghost btn-wide" data-persist>Keep my data safe (persistent storage)</button>
        <p class="small tools-link-line"><a href="#/targets" data-targetslink>Practice targets → Learn › <span lang="ja">目標</span></a></p>
        <button class="btn btn-danger-ghost btn-wide" data-wipe>${raw(icons.trash)} Delete all data</button>
      </section>
      <p class="muted small center">話し日記 Hanashi Nikki · everything stays on your device.</p>`);
    refreshStorage();
  }

  /** v8: once, after the first cards reach Anki — "You review these in Anki — hide them from in-app Review?" */
  async function askAnkiReview(n) {
    if (!shouldAskAnkiReview(app.settings, n)) return;
    await app.setSetting('reviewInAnkiAsked', Date.now());
    const ok = await app.confirm({ title: 'You review these in Anki — hide them from in-app Review?',
      body: 'Cards that are in Anki won’t be due here too, so you don’t review everything twice. New cards are still reviewed in the app until you send them. You can change this any time in Settings → Anki.',
      ok: 'Review in Anki', cancel: 'Keep both' });
    if (!ok) return;
    await app.setSetting('reviewInAnki', true); s = app.settings;
    app.emit('cards');
    repaintAnki();
    app.toast('OK — cards in Anki are left to Anki.');
  }

  const repaint = (sel, fn) => { const c = root.querySelector(sel); if (c) c.innerHTML = String(fn()); };
  const repaintBackup = () => repaint('[data-backup-card]', backupCard);
  const repaintAnki = () => repaint('[data-anki-card]', ankiCard);
  const repaintSync = () => repaint('[data-sync-card]', syncCard);
  const repaintOffline = () => repaint('[data-offline-card]', offlineCard);
  async function afterMerge(r) {
    syncMsg = { kind: 'ok', text: r.text };
    s = app.settings;
    app.toast(r.text);
    paint();
  }

  async function refreshStorage() {
    const el = root.querySelector('[data-storage]');
    const est = await app.db.storageEstimate();
    const persisted = await app.db.isPersisted();
    const pb = root.querySelector('[data-persist]');
    if (pb) { pb.disabled = persisted; pb.textContent = persisted ? 'Storage is persistent ✓' : 'Keep my data safe (persistent storage)'; }
    if (!el) return;
    el.textContent = est
      ? `${app.entries.length} entries · ${app.sessions.length} practice sessions · ${app.cards.length} cards · using ${formatBytes(est.usage)}${est.quota ? ` of ~${formatBytes(est.quota)}` : ''}${persisted ? ' · persistent' : ' · may be cleared by the browser if space runs low'}`
      : `${app.entries.length} entries · ${app.sessions.length} practice sessions · ${app.cards.length} cards`;
  }

  async function loadModels() {
    if (!s.apiKey) return;
    let ai;
    try {
      ai = await app.loadAI();
      models = await ai.listModels(s.apiKey);
    } catch (e) {
      models = null;
      const h = root.querySelector('[data-modelhint]');
      if (h) h.textContent = `Couldn’t load models (${app.friendlyAIError(e)}). Using the default.`;
      return;
    }
    const sel = root.querySelector('[data-model]');
    if (sel) sel.innerHTML = String(html`${modelOptions()}`);
    const h = root.querySelector('[data-modelhint]');
    const working = ai.getWorkingModel?.();
    if (h) h.textContent = `${models.length} models available for your key.${working ? ` Currently using ${working} (the last one that worked); the app switches automatically if it stops working.` : ''}`;
  }

  function setKeyStatus(text, kind) {
    const el = root.querySelector('[data-keystatus]');
    el.textContent = text;
    el.className = `key-status small ${kind || ''}`;
  }

  // v8: feedback options (try it first / narrow focus / practice feedback style / pitch scores) — shared panel
  let fbMod = null;
  function fillFbPrefs() {
    const box = root.querySelector('[data-fbprefs]');
    if (!box || box.childElementCount) return;
    const go = (m) => { fbMod = m; box.innerHTML = String(m.prefsPanel(app, { open: true, title: 'Feedback' })); m.bindPrefs(box, app); };
    if (fbMod) go(fbMod); else import('./feedback-prefs.js').then(go).catch((e) => console.warn('feedback options skipped', e));
  }
  new MutationObserver(() => fillFbPrefs()).observe(root, { childList: true });
  fillFbPrefs();

  root.addEventListener('click', async (ev) => {
    const jump = ev.target.closest('[data-jump]');
    if (jump) { ev.preventDefault(); root.querySelector(jump.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.matches('[data-ruleadd]')) {
      const lang = currentLang(app);
      const base = anki.langDeck(app, lang);
      await app.setSetting('ankiDeckRules', [...(app.settings.ankiDeckRules || []), { lang, match: 'kind:grammar', deck: `${base}::Grammar` }]);
      const card = root.querySelector('[data-anki-card]'); if (card) card.innerHTML = String(ankiCard());
      return;
    }
    if (b.matches('[data-ruledel]')) {
      const i = Number(b.closest('[data-rule]')?.dataset.rule);
      await app.setSetting('ankiDeckRules', (app.settings.ankiDeckRules || []).filter((_, k) => k !== i));
      const card = root.querySelector('[data-anki-card]'); if (card) card.innerHTML = String(ankiCard());
      return;
    }
    if (b.matches('[data-toggle]')) {
      const inp = root.querySelector('[data-key]');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.innerHTML = show ? icons.eyeOff : icons.eye;
      b.setAttribute('aria-label', show ? 'Hide key' : 'Show key');
      b.setAttribute('aria-pressed', String(show));
    } else if (b.matches('[data-savekey]')) {
      const key = root.querySelector('[data-key]').value.trim();
      if (!key) { setKeyStatus('Paste your key first.', 'bad'); return; }
      b.disabled = true;
      setKeyStatus('Testing…');
      try {
        const ai = await app.loadAI();
        await ai.testKey(key);
        await app.setSetting('apiKey', key);
        setKeyStatus('✓ Key works and is saved. Unanalyzed entries will be processed now.', 'good');
        const status = root.querySelector('[data-keystatus]').outerHTML;
        paint();
        root.querySelector('[data-keystatus]').outerHTML = status;
        loadModels();
      } catch (e) {
        if (e?.code === 'network') {
          await app.setSetting('apiKey', key);
          setKeyStatus(`Saved, but the test call failed: ${String(e?.message || '').slice(0, 200)}`, 'warn');
        } else {
          setKeyStatus(app.friendlyAIError(e), 'bad');
        }
      } finally { b.disabled = false; }
    } else if (b.matches('[data-testsfx]')) {
      // inside the tap (iOS); plays even when switched off, so you can hear what you'd get
      sfx.play('correct', { app, force: true }).then((ok) => { if (ok) setTimeout(() => sfx.play('complete', { app, force: true }), 150); });
    } else if (b.matches('[data-testvoice]')) {
      const note = root.querySelector('[data-voicenote]');
      if (!isTTSAvailable()) { note.textContent = 'This browser has no speech synthesis, so replies can’t be read aloud. You can still read them.'; note.className = 'small key-status bad'; return; }
      unlockTTS(); // inside the tap (iOS)
      const engine = activeEngine();
      if (engine === 'gemini') { note.textContent = 'Generating the Gemini voice…'; note.className = 'small muted'; }
      const p = speak(activeLang() === 'ko' ? '안녕하세요. 오늘도 같이 연습해요.' : 'こんにちは。今日も一緒に練習しましょう。', { rate: Number(app.settings.ttsRate) || 0.95, style: 'warm and friendly' });
      if (engine === 'gemini') {
        await p;
        if (note.textContent.startsWith('Generating')) { note.textContent = `Voice: Gemini ${app.settings.ttsVoice || 'Kore'} (natural). If you heard a robotic voice instead, Gemini’s voice wasn’t available, so your device voice was used.`; note.className = 'small muted'; }
        return;
      }
      const info = await (activeLang() === 'ko' ? koreanVoiceInfo() : japaneseVoiceInfo());
      if (info.available) { note.textContent = `Voice: ${info.voiceName}.`; note.className = 'small muted'; }
      else {
        note.textContent = activeLang() === 'ko' ? (isIOS ? 'No Korean voice is installed. On iPhone: Settings → Accessibility → Spoken Content → Voices → Korean → download Yuna (Enhanced sounds best).'
          : 'No Korean voice found. Install one in your system’s text-to-speech settings (Android: Settings → System → Languages → Text-to-speech → Google → Install voice data → Korean).')
          : isIOS ? 'No Japanese voice is installed. On iPhone: Settings → Accessibility → Spoken Content → Voices → Japanese → download Kyoko or O-ren (Enhanced sounds best).'
          : 'No Japanese voice found. Install one in your system’s text-to-speech settings (Android: Settings → System → Languages → Text-to-speech → Google → Install voice data → Japanese).';
        note.className = 'small key-status warn';
      }
      await p;
    } else if (b.matches('[data-clearkey]')) {
      const ok = await app.confirm({ title: 'Remove API key?', body: 'New entries will be saved but not analyzed.', ok: 'Remove', danger: true });
      if (!ok) return;
      await app.setSetting('apiKey', '');
      models = null; paint();
    } else if (b.matches('[data-ics]')) {
      downloadICS({ time: s.reminderTime || '20:00', morning: s.reminderMorning || '', startDate: localDateStr(), url: location.href.split('#')[0] });
      app.toast(s.reminderMorning ? 'Calendar file downloaded — open it to add the morning and evening reminders.' : 'Calendar file downloaded — open it to add the daily reminder.');
    } else if (b.matches('[data-notif]')) {
      const r = await requestNotificationPermission();
      app.toast(r === 'granted' ? 'Notifications enabled.' : r === 'denied' ? 'Notifications were blocked.' : 'Notifications aren’t available here.');
      paint();
    } else if (b.matches('[data-persist]')) {
      const ok = await app.db.requestPersist();
      app.toast(ok ? 'Storage is now persistent — the browser won’t clear it automatically.' : 'The browser didn’t grant persistent storage. Installing to the home screen and using the app regularly helps; export backups too.', { kind: ok ? 'info' : 'warn' });
      refreshStorage();
    } else if (b.matches('[data-syncexport]')) {
      b.disabled = true; b.textContent = 'Preparing…';
      try { const r = await backup.downloadSyncFile(app); syncMsg = r.cancelled ? null : { kind: 'ok', text: `Saved ${r.name} (${r.sizeText}). Open it on your other device: Settings → Move to another device → Open a sync file.` }; }
      catch (e) { syncMsg = { kind: 'error', text: `Couldn’t make the file: ${e?.message || e}` }; }
      repaintSync();
    } else if (b.matches('[data-synctofolder]')) {
      try { const r = await backup.syncToFolder(app); syncMsg = r.ok ? { kind: 'ok', text: `Saved ${r.name} in your backup folder.` } : { kind: 'error', text: r.reason === 'permission' ? 'The browser didn’t allow writing to the folder.' : 'Choose a backup folder first.' }; }
      catch (e) { syncMsg = { kind: 'error', text: `Couldn’t save: ${e?.message || e}` }; }
      repaintSync();
    } else if (b.matches('[data-syncfromfolder]')) {
      try {
        const r = await backup.syncFromFolder(app);
        if (r.ok) { await afterMerge(r); return; }
        syncMsg = { kind: 'error', text: r.reason === 'no_file' ? 'No hanashi-nikki-sync.json in that folder yet — save one from your other device first.' : r.reason === 'permission' ? 'The browser didn’t allow reading the folder.' : 'Choose a backup folder first.' };
      } catch (e) { syncMsg = { kind: 'error', text: `Merge failed: ${e?.message || e}` }; }
      repaintSync();
    } else if (b.matches('[data-offprep]')) {
      if (offBusy) return;
      offBusy = true; offMsg = { text: 'Getting ready…' }; repaintOffline();
      try {
        const P = await import('../offline-pack.js');
        if (navigator.onLine === false) offMsg = { text: 'You’re offline now — here’s what already works:', lines: await P.offlineStatus(app) };
        else {
          const r = await P.getReadyOffline(app, { onProgress: (p) => { offMsg = { text: p.phase === 'audio' ? `Saving lesson audio ${p.done}/${p.total}…` : p.phase === 'reads' ? `Writing read ${p.done + 1} of ${p.total}…` : '' }; const el = root.querySelector('[data-offmsg]'); if (el && offMsg.text) el.textContent = offMsg.text; } });
          const notes = [r.audio.skipped && P.skipReason(r.audio.skipped), r.reads.skipped && r.reads.skipped !== 'enough' && P.skipReason(r.reads.skipped),
            r.audio.generated ? `Used ${r.audio.generated} free Gemini voice requests.` : ''].filter(Boolean);
          offMsg = { text: notes.join(' '), lines: r.lines };
        }
      } catch (e) { offMsg = { text: `Couldn’t finish: ${e?.message || e}` }; }
      offBusy = false; repaintOffline();
    } else if (b.matches('[data-export]')) {
      b.disabled = true; b.textContent = 'Preparing backup…';
      try {
        const r = await backup.downloadBackup(app);
        if (!r.cancelled) app.toast(`Backup ready (${formatBytes(r.size)}).`);
      } catch (e) {
        app.toast(`Export failed: ${e.message}`, { kind: 'error' });
      } finally { repaintBackup(); }
    } else if (b.matches('[data-choosefolder]')) {
      try {
        const name = await backup.chooseBackupFolder(app);
        if (name) app.toast(`Backing up to “${name}” — saved today’s backup there.`);
      } catch (e) { app.toast(`Couldn’t use that folder: ${e.message}`, { kind: 'error' }); }
      repaintBackup();
    } else if (b.matches('[data-backupfolder]')) {
      b.disabled = true; b.textContent = 'Backing up…';
      try {
        const r = await backup.backupToFolder(app, { interactive: true });
        if (r.ok) app.toast(`Saved ${r.name}${r.deleted?.length ? ` · removed ${r.deleted.length} old backup${r.deleted.length > 1 ? 's' : ''}` : ''}.`);
        else app.toast(r.reason === 'permission' ? 'The browser didn’t allow writing to the folder. Tap again and choose “Allow”, or pick the folder again.' : r.reason === 'no_folder' ? 'Choose a folder first.' : 'Folder backups aren’t available in this browser.', { kind: 'warn' });
      } catch (e) { app.toast(`Backup failed: ${e.message}`, { kind: 'error' }); }
      repaintBackup();
    } else if (b.matches('[data-forgetfolder]')) {
      await backup.forgetBackupFolder(app);
      app.toast('Automatic backups stopped. Files already in the folder are kept.');
      repaintBackup();
    } else if (b.matches('[data-ankifile]')) {
      const all = root.querySelector('[data-ankiall]')?.checked;
      try {
        const r = await anki.exportAnkiFile(app, { onlyNew: !all });
        if (r.cancelled) return;
        if (r.count) setTimeout(() => askAnkiReview(r.count), 400);
        ankiMsg = r.count ? { kind: 'good', text: `✓ Exported ${r.count} card${r.count === 1 ? '' : 's'}. In Anki: File → Import… and choose ${r.name}.` }
          : { kind: 'warn', text: 'No new cards to export. Tick “Include cards I already exported or sent” to export everything again.' };
      } catch (e) { ankiMsg = { kind: 'bad', text: `Export failed: ${e.message}` }; }
      repaintAnki();
    } else if (b.matches('[data-ankisend]')) {
      if (ankiBusy) return;
      const withAudio = !!root.querySelector('[data-ankiaudio]')?.checked;
      ankiBusy = true; ankiMsg = { kind: '', text: 'Connecting to Anki…' }; repaintAnki();
      try {
        const r = await anki.sendToAnki(app, { onlyNew: true, withAudio, onProgress: (p) => {
          const el = root.querySelector('[data-ankistatus]');
          if (el) el.textContent = `Sending… ${p.done}/${p.total}${withAudio ? ` · ${p.audio} with audio` : ''}`;
        } });
        const parts = [`${r.added} added`];
        if (r.updated) parts.push(`${r.updated} fixed card${r.updated === 1 ? '' : 's'} updated`);
        if (r.skipped) parts.push(`${r.skipped} already in the deck`);
        if (r.failed) parts.push(`${r.failed} failed`);
        const audioNote = withAudio ? (r.audioStopped === 'rate_limit' ? ` Audio stopped after ${r.audio} card${r.audio === 1 ? '' : 's'} (Gemini voice limit reached) — the rest were sent without it.` : r.audioStopped === 'auth' ? ' Audio skipped (the Gemini key was rejected).' : r.audio ? ` ${r.audio} with audio.` : '') : '';
        if (r.added) setTimeout(() => askAnkiReview(r.added), 400);
        ankiMsg = r.total === 0 ? { kind: 'good', text: `✓ Nothing new to send — all ${anki.selectCards(anki.langCards(app), { onlyNew: false, lang: currentLang(app) }).length} cards are already in Anki.` }
          : { kind: r.failed ? 'warn' : 'good', text: `✓ ${parts.join(' · ')} → deck “${r.deck || anki.langDeck(app, currentLang(app))}”.${audioNote}`, fix: r.failed && r.errors?.[0] ? `Anki said: ${r.errors[0]}` : '' };
      } catch (e) {
        ankiMsg = { kind: e?.code === 'not_running' || e?.code === 'unsupported' ? 'warn' : 'bad', code: e?.code, text: `Couldn’t send: ${e.message}`, fix: anki.ANKI_FIXES[e?.code] || '' };
      } finally { ankiBusy = false; repaintAnki(); }
    } else if (b.matches('[data-copysnippet]')) {
      const text = root.querySelector('[data-snippet]')?.textContent || '';
      try { await navigator.clipboard.writeText(text); app.toast('Config copied — paste it into AnkiConnect’s config and restart Anki.'); }
      catch {
        const r = document.createRange(); r.selectNodeContents(root.querySelector('[data-snippet]'));
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        app.toast('Selected — press Ctrl/⌘+C to copy.');
      }
    } else if (b.matches('[data-clearclips]')) {
      await clearSavedClips();
      const el = root.querySelector('[data-clipstats]');
      if (el) el.textContent = 'Saved voice clips: none yet. Lines are saved as you hear them (up to 25 MB), so repeats play instantly.';
      app.toast('Saved voice clips cleared.');
    } else if (b.matches('[data-wipe]')) {
      const ok = await app.confirm({ title: 'Delete ALL data?', body: 'Every entry, practice session, recording, flashcard and setting (including your API key) will be erased from this device. This cannot be undone. Export a backup first if unsure.', ok: 'Delete everything', danger: true });
      if (!ok) return;
      await app.db.deleteAll();
      await clearSavedClips();
      try { localStorage.removeItem('hn.picLog.v1'); } catch { /* private mode */ } // picture-talk history (js/views/pictures.js)
      await app.reloadAll();
      app.toast('All data deleted.');
      app.navigate('#/today');
    }
  });

  root.addEventListener('input', (ev) => {
    if (ev.target.matches('[data-sfxvol]')) { const l = root.querySelector('[data-sfxvollabel]'); if (l) l.textContent = `${Math.round(Number(ev.target.value) * 100)}%`; }
    if (ev.target.matches('[data-rate]')) { const l = root.querySelector('[data-ratelabel]'); if (l) l.textContent = `${Number(ev.target.value).toFixed(2)}×`; }
  });
  root.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.matches('[data-model]')) {
      await app.setSetting('model', t.value);
      // An explicit choice should be tried first, so forget the remembered "last working" model.
      try { (await app.loadAI()).resetModelHealth?.(); } catch { /* ai.js unavailable */ }
      app.toast(`Model: ${t.value}`);
    }
    else if (t.matches('[data-level]')) await app.setSetting('level', t.value);
    else if (t.matches('[data-sfx]')) {
      await sfx.setEnabled(app, t.checked);
      const v = root.querySelector('[data-sfxvol]'); if (v) v.disabled = !t.checked;
      if (t.checked) sfx.play('correct', { app });
    }
    else if (t.matches('[data-sfxvol]')) { await sfx.setVolume(app, Number(t.value)); sfx.play('correct', { app }); }
    else if (t.matches('[data-autospeak]')) await app.setSetting('autoSpeak', t.checked);
    else if (t.matches('[data-ttsengine]')) {
      await app.setSetting('ttsEngine', t.value);
      const f = root.querySelector('[data-voicefield]'); if (f) f.hidden = t.value !== 'gemini';
    }
    else if (t.matches('[data-ttsvoice]')) await app.setSetting('ttsVoice', t.value);
    else if (t.matches('[data-rate]')) await app.setSetting('ttsRate', Number(t.value));
    else if (t.matches('[data-ankilangdeck]')) {
      const id = t.dataset.ankilangdeck;
      const v = anki.cleanDeck(t.value) || anki.DEFAULT_LANG_DECKS[id] || anki.DEFAULT_DECK;
      await app.setSetting('ankiDecks', { ...(app.settings.ankiDecks || {}), [id]: v });
      if (id === 'ja') await app.setSetting('ankiDeck', v); // the old single setting stays in step
      t.value = v;
      app.toast(`${LANGS[id]?.en || id} cards → Anki deck “${v}”`);
    }
    else if (t.closest('[data-rule]') && t.matches('[data-rulelang], [data-rulematch], [data-ruledeck]')) {
      const i = Number(t.closest('[data-rule]').dataset.rule);
      const rules = (app.settings.ankiDeckRules || []).map((r) => ({ ...r }));
      if (!rules[i]) return;
      if (t.matches('[data-rulelang]')) rules[i].lang = t.value;
      else if (t.matches('[data-rulematch]')) {
        // a suggested name (base::Suffix) follows the choice; a name the learner typed is left alone
        const SUF = { 'kind:vocab': 'Words', 'kind:grammar': 'Grammar', 'kind:correction': 'Fix-it', 'kind:listen': 'Listening', 'source:diary': 'Diary', 'source:practice': 'Practice', 'source:lesson': 'Lessons', 'source:listening': 'Listening', 'source:reading': 'Reading', 'source:song': 'Songs', 'source:pictures': 'Pictures', 'source:howsay': 'How do I say', 'source:exam': 'Exam' };
        const base = anki.langDeck(app, rules[i].lang || currentLang(app));
        const wasAuto = Object.values(SUF).some((x) => rules[i].deck === `${base}::${x}`);
        rules[i].match = t.value;
        if (wasAuto && SUF[t.value]) { rules[i].deck = `${base}::${SUF[t.value]}`; const d = t.closest('[data-rule]').querySelector('[data-ruledeck]'); if (d) d.value = rules[i].deck; }
      }
      else { rules[i].deck = anki.cleanDeck(t.value); t.value = rules[i].deck; }
      await app.setSetting('ankiDeckRules', rules);
    }
    else if (t.matches('[data-lang]')) {
      const l = LANGS[t.value];
      if (!l || l.comingSoon) { t.checked = false; return; }
      await app.setSetting('language', t.value); // app.js redraws the whole screen in the new language
    }
    else if (t.matches('[data-min]')) { await app.setSetting('minSeconds', Number(t.value)); }
    else if (t.matches('[data-time]')) { await app.setSetting('reminderTime', t.value || '20:00'); app.toast('Reminder time saved. Re-add the calendar reminder if you used one.'); }
    else if (t.matches('[data-morning]')) { if (t.value) { await app.setSetting('reminderMorning', t.value); app.toast('Morning reminder saved. Re-add the calendar reminders if you used them.'); } }
    else if (t.matches('[data-morningon]')) {
      const v = root.querySelector('[data-morning]')?.value || '07:30';
      await app.setSetting('reminderMorning', t.checked ? v : ''); s = app.settings; paint();
    }
    else if (t.matches('[data-reviewinanki]')) {
      await app.setSetting('reviewInAnki', t.checked); s = app.settings;
      if (!app.settings.reviewInAnkiAsked) await app.setSetting('reviewInAnkiAsked', Date.now());
      app.emit('cards');
      app.toast(t.checked ? 'Cards in Anki are now left to Anki.' : 'All cards are reviewed in the app again.');
    }
    else if (t.matches('[data-offauto]')) {
      await app.setSetting('offlineAutoWifi', t.checked); s = app.settings;
    }
    else if (t.matches('[data-syncimport]') && t.files?.[0]) {
      try { await afterMerge(await backup.importSyncFile(app, t.files[0])); }
      catch (e) { syncMsg = { kind: 'error', text: e?.message || String(e) }; repaintSync(); }
      t.value = '';
    }
    else if (t.matches('[data-import]') && t.files?.[0]) {
      const f = t.files[0];
      try {
        const data = JSON.parse(await f.text());
        if (data?.kind === 'sync') { await afterMerge(await backup.importSyncData(app, data)); t.value = ''; return; } // a sync file picked here: merge it
        const r = await app.db.importAll(data);
        await app.reloadAll();
        app.toast(`Imported ${r.entries} entries, ${r.sessions || 0} practice sessions, ${r.cards} cards.`);
        paint();
      } catch (e) {
        app.toast(e instanceof SyntaxError ? 'That file isn’t valid JSON.' : `Import failed: ${e.message}`, { kind: 'error' });
      }
      t.value = '';
    }
  });

  paint();
  loadModels();
  let openHelp = false;
  try { openHelp = sessionStorage.getItem('hanashi-open-anki-help') === '1'; sessionStorage.removeItem('hanashi-open-anki-help'); } catch { /* */ }
  if (openHelp) {
    const d = root.querySelector('[data-ankihelp]');
    if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 50); }
  }
  // Live status: backups made at boot (auto) or cards created while Settings is open.
  const offs = [
    app.on('cards', () => { if (!ankiBusy) repaintAnki(); }),
    app.on('settings', ({ key } = {}) => { if (key === 'lastAutoBackupAt' || key === 'backupDirName' || key === 'lastExportAt') { repaintBackup(); repaintSync(); } }),
  ];
  return () => offs.forEach((off) => off());
}
