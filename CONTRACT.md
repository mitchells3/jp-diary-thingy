# 話し日記 Hanashi Nikki — build contract

A $0 speaking-diary PWA for Japanese (N3 learner). Every day the user speaks an entry; the app stores
it on-device, measures the audio locally, and sends the audio + local metrics to Google Gemini's free
tier for feedback.

## Hard constraints
- **No build step.** Vanilla ES modules (`<script type="module">`), plain CSS. Must run from any static
  host (GitHub Pages) under a sub-path, so **all paths are relative** (`./js/x.js`, never `/js/x.js`).
- **No dependencies, no CDNs.** Everything in-repo. Works offline except the Gemini call.
- Target: iOS Safari 16.4+ and Android Chrome, installed to home screen. Mobile-first, works on desktop.
- All user data on-device (IndexedDB). Only the Gemini request leaves the phone.
- Each agent writes ONLY the files it owns (listed below). Don't edit others' files; if a contract
  change is needed, say so in your final report.

## File ownership
| Owner | Files |
|---|---|
| Audio agent | `js/recorder.js`, `js/wav.js`, `js/audio-analysis.js`, `tests/audio.test.mjs` |
| AI agent | `js/ai.js`, `tests/ai.test.mjs` |
| App/UI agent | `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `icons/*`, `js/app.js`, `js/views/*`, `js/db.js`, `js/srs.js`, `js/prompts.js`, `js/reminders.js`, `js/charts.js`, `js/util.js`, `tests/app.test.mjs` |
| Lead (me) | `CONTRACT.md`, `README.md`, integration fixes |

## Module APIs

### js/wav.js (audio agent)
```js
export async function blobToMonoPCM(blob, targetRate = 16000) // -> { samples: Float32Array, sampleRate }
// decode with (Offline)AudioContext.decodeAudioData, downmix to mono, resample to targetRate
export function encodeWav(samples, sampleRate)                 // -> Blob('audio/wav'), 16-bit PCM mono
export function pcmToWavArrayBuffer(samples, sampleRate)       // -> ArrayBuffer (pure; node-testable)
```

### js/recorder.js (audio agent)
```js
export function isRecordingSupported() // -> boolean
export async function startRecording({ onLevel } = {})
// onLevel(level0to1) called ~20x/sec for a live meter.
// returns controller:
//   { stop(): Promise<{ blob, mimeType, durationSec }>, cancel(): void, elapsedSec(): number }
// Uses getUserMedia + MediaRecorder, choosing a supported mimeType (iOS gives audio/mp4).
// Must release the mic tracks on stop/cancel.
```

### js/audio-analysis.js (audio agent) — PURE, no DOM, runs in Node too
```js
export function analyzeAudio(samples /*Float32Array mono*/, sampleRate) // -> AudioMetrics
```
```ts
AudioMetrics = {
  version: 1,
  durationSec: number,
  speechSec: number,             // total voiced/speech time (VAD)
  speechRatio: number,           // speechSec / durationSec
  segments: {start:number,end:number}[],     // speech segments (sec)
  pauses: {start:number,end:number}[],       // silences >= 0.25s between speech
  longPauses: {start:number,end:number}[],   // silences >= 1.2s (hesitation)
  meanPauseSec: number,
  syllableRate: number,          // estimated syllable nuclei per second of total duration (~mora rate proxy)
  articulationRate: number,      // same estimate but over speech time only
  pitch: {
    frameSec: number,            // hop, e.g. 0.02
    hz: number[],                // per frame, 0 = unvoiced; rounded to 1 decimal; max ~30k frames
    medianHz: number,
    rangeSemitones: number,      // 5th..95th percentile span of voiced frames
    stdSemitones: number,        // monotony indicator
  },
  volume: {
    frameSec: number,
    db: number[],                // per-frame RMS dBFS, rounded to 1 decimal
    meanDb: number,              // over speech frames
    trendDbPerMin: number,       // slope over the entry (fading out = negative)
  },
  hesitationScore: number,       // 0-100, higher = more hesitant (long pauses, low speech ratio)
  confidenceScore: number,       // 0-100, composite of volume steadiness, pause pattern, pitch variety
}
```

### js/ai.js (AI agent) — Gemini REST via fetch, API key supplied by the user
```js
export const DEFAULT_MODEL // best free-tier Flash model id known to work; overridable in settings
export async function listModels(apiKey)  // -> [{ id, displayName }] that support generateContent; Flash-family first
export async function testKey(apiKey)     // -> { ok: true } | throws AIError
export async function analyzeEntry({ apiKey, model, wavBlob, metrics, prompt /*{ja,en}*/, level /*'N3'*/, recentMistakes /*string[]*/ , signal })
// -> Analysis. Inline base64 when the request is < ~18MB, else Gemini Files API (resumable upload).
// Uses generationConfig.responseFormat {text:{mimeType:'application/json', schema}} (falls back to responseMimeType + responseJsonSchema). Validates/normalises the result
// (clamps numbers, fills missing arrays with []), never returns partial garbage.
export class AIError extends Error { code /* 'auth'|'rate_limit'|'network'|'bad_response'|'too_large'|'model'|'aborted' */; retryAfterSec }
```
```ts
Analysis = {
  version: 1,
  model: string,
  transcript: { start:number, end:number, text:string }[],   // sentence-level, seconds, Japanese as spoken
  corrections: { sentenceIndex:number, original:string, corrected:string, explanation:string,
                 type:'grammar'|'particle'|'conjugation'|'vocab'|'word_choice'|'register'|'other' }[],
  naturalRewrite: string,        // whole entry as a native speaker would say it (same content)
  translation: string,           // English translation of what the user meant
  pronunciation: { time:number, word:string, reading:string, issue:string, tip:string,
                   category:'long_vowel'|'sokuon'|'n'|'r'|'tsu_su'|'vowel'|'devoicing'|'other' }[],
  pitchAccent: { time:number, word:string, reading:string, expected:string, heard:string, tip:string }[],
                 // expected/heard as H/L mora patterns e.g. "LHH" plus type name (heiban/atamadaka/nakadaka/odaka)
  fluency: { fillers: { time:number, text:string }[], fillerCount:number, comment:string },
  scores: { grammar:number, pronunciation:number, pitchAccent:number, fluency:number, vocabulary:number }, // 0-100
  summary: string,               // 2-4 sentences, English, honest + encouraging
  strengths: string[],
  focusNext: string,             // one concrete thing to work on tomorrow
  cards: { front:string, back:string, note:string, kind:'correction'|'vocab'|'pronunciation'|'pitch' }[],
  targetCheck: { used:boolean, correct:boolean, quote:string, time:number, feedback:string }, // vs entry.target
  nextTargets: { kind:'grammar'|'word'|'expression', ja, meaning, example, exampleEn, why }[], // 0-3
}
```
Feedback language: English explanations, Japanese examples. Level N3: no furigana needed except for
kanji above N3 (put reading in parentheses).

### js/db.js (app agent) — IndexedDB `hanashi-nikki`
Stores: `entries` (key `id`), `audio` (key `id`, `{id, blob, mimeType}`), `cards` (key `id`), `settings` (key `key`).
```ts
Entry = { id:string /* `${date}-${createdAt}` */, date:'YYYY-MM-DD' /* local date */, createdAt:number,
          durationSec:number, prompt:{ja:string,en:string}|null, audioId:string,
          metrics:AudioMetrics|null, analysis:Analysis|null,
          status:'saved'|'analyzing'|'done'|'error', error:string|null }
Card  = { id, front, back, note, kind, sourceEntryId, createdAt, due:number /*ms*/, interval:number /*days*/,
          ease:number, reps:number, lapses:number }
Settings keys: apiKey, model, level, minSeconds (default 60), reminderTime ('20:00'), lastExportAt
```
Export/import: one JSON file with entries+cards+settings (minus apiKey), audio as base64.

## Product behaviour (app agent)
- **Today**: daily prompt (deterministic per date from `prompts.js`, ~90 N3 topics, ja + en, "shuffle"
  allowed), big record button, live level meter + timer, min-length bar (default 60s). Entry counts for
  the streak only if `durationSec >= minSeconds`. After stop: save immediately → run local analysis →
  call Gemini → show result. If offline/rate-limited, keep `status:'saved'` and offer "Analyze" later
  (queue retried on next open).
- **Entry detail**: audio player; transcript with tap-to-seek timestamps; corrections inline
  (original struck → corrected + explanation); natural rewrite + translation; pronunciation & pitch
  notes with tap-to-replay (seek to time-0.5s, play ~3s); fluency (fillers, pauses, rate); pitch
  contour + volume chart (canvas) with pauses shaded; scores.
- **Calendar**: streak count (current + best), month heatmap, missed days visible, tap a day → entries.
- **Review**: SRS cards (SM-2-lite) created from `analysis.cards`, de-duped by normalised `front`.
- **Trends**: charts over time of scores, syllableRate, hesitation/confidence, filler count, pitch range.
- **Settings**: Gemini API key (with link + 3-step how-to for aistudio.google.com/apikey and a clear note
  that free-tier data may be used by Google to improve products), model picker (from `listModels`),
  min seconds, reminder time, export/import, delete all.
- **Reminders** ($0, no server): (1) "Add daily reminder to my calendar" → downloads a recurring
  `.ics` (DAILY RRULE, VALARM) — the reliable path on iOS; (2) best-effort local Notification when
  the app is opened/visible after the reminder time with no entry today; (3) app badge
  (`navigator.setAppBadge`) when today's entry is missing.
- PWA: manifest, icons (generate PNGs 192/512 + maskable + apple-touch), service worker caching the
  app shell (cache-first, versioned), never caching Gemini requests.
- Look: calm, notebook-like, dark-mode aware. Japanese font stack: system (Hiragino / Noto Sans JP).

## Practice targets ("今日の目標 · Use this today") — js/targets.js (pure)
Targets live in settings key `targets` (array) with `todayTarget {date,id}` and `targetsEnabled`.
Created from `analysis.nextTargets` (or seeded from past corrections if none exist). One active target
is shown on Today; `entry.target {id, ja, meaning}` snapshots it at record time and is sent to Gemini,
which returns `targetCheck`. Mastered after MASTER_AFTER (3) correct uses on different days.

---------------------------------------------------------------------------------------------------
# v2 feature: 練習 Practice tab (output practice in longer, non-diary sessions)

User decisions: the user chooses the format each time (conversation scenario OR drill set); light per-turn
correction + full end summary; open-ended length (ends when the user taps End); AI replies spoken via free
browser TTS; uses practice targets; mistakes become review cards; sessions count toward the streak.
**Key patterns for a session must come from a model ("textbook") response to that scenario/prompt** —
never random grammar. An existing active target is used only if it genuinely fits that model response.

Work dir for agents: /home/claude/hanashi-nikki (has tests/). Lead syncs to the deploy repo afterwards.

## Ownership
| Owner | Files |
|---|---|
| Practice-AI agent | `js/practice-ai.js` (new), additive exports in `js/ai.js` (don't change existing behaviour), `tests/practice-ai.test.mjs` |
| Practice-UI agent | `js/views/practice.js`, `js/views/session.js` (new), `js/tts.js` (new), `js/app.js`, `js/db.js`, `js/util.js`, `js/views/calendar.js`, `js/views/review.js`, `js/views/settings.js`, `js/views/icons.js`, `styles.css`, `sw.js`, `tests/mocks/practice-ai.js`, `tests/practice*.py`, `tests/app.test.mjs` |

## js/practice-ai.js (Practice-AI agent)
```js
export const SCENARIOS // array, ~12 conversation + ~4 drill sets:
// { id, kind:'conversation'|'drill', titleJa, titleEn, descEn, register:'casual'|'polite',
//   aiRole (English, for the model), userRole (English, shown to user), drillType?:'qa'|'translate'|'describe'|'opinion' }
export const PRACTICE_MIN_TURNS = 5 // user turns needed for a session to count toward the streak

export async function prepareSession({ apiKey, model, scenario, level, activeTargets /*[{id, ja, meaning}]*/, recentMistakes, signal })
// TEXT-ONLY call. -> SessionPrep:
// { modelAnswer:{ja,en},      // a natural "textbook" response to the scenario's opening/first prompt at the user's level
//   keyPatterns:[{ ja, meaning, example, exampleEn, why, targetId|null }],  // 2-4, each MUST appear in modelAnswer.ja;
//                              // targetId set only when an existing active target genuinely appears in the model answer
//   opening:{ ja, en },        // the AI's first line (conversation) or first drill prompt (drill; for 'translate' en is the sentence to translate)
//   showEnFirst:boolean,       // true for translate drills (the English is the prompt)
//   tip: string }              // one-line English tip for this session

export async function practiceTurn({ apiKey, model, scenario, level, prep, history /*[{role:'ai'|'user', ja}]*/,
                                     input /*{ text } | { wavBlob, durationSec }*/, signal, onProgress })
// One call per user turn. Audio turns send the WAV inline + history as text; typed turns are text-only. -> TurnResult:
// { heard: string,            // the user's turn in Japanese as said/typed (transcribed for audio, verbatim incl. mistakes)
//   reply: { ja, en, showEn:boolean },   // AI's next line in character / next drill prompt (+ brief reaction)
//   correction: { needed:boolean, corrected:string, note:string /*1 short English sentence*/,
//                 type:'grammar'|'particle'|'conjugation'|'vocab'|'word_choice'|'register'|'other'|'none' },
//   pronunciation: [{ word, issue, tip }],  // audio turns only, 0-2 items, only if clearly heard
//   patternsUsed: [{ ja, correct:boolean, note }],  // which prep.keyPatterns this turn used
//   suggestion: { ja, en } }  // one possible thing the user could say next (shown only if they tap Hint)

export async function summarizeSession({ apiKey, model, scenario, level, prep, turns, signal })
// TEXT-ONLY. turns = full transcript incl. per-turn corrections. -> SessionSummary:
// { summary, strengths:[], focusNext, scores:{ grammar, vocabulary, fluency, naturalness } /*0-100, N-level calibrated*/,
//   patternResults:[{ ja, targetId|null, used:boolean, correct:boolean, note }],
//   cards:[ same shape as Analysis.cards ], nextTargets:[ same shape as Analysis.nextTargets ] }
```
Reuse ai.js transport: model fallback on 404/429/5xx/timeouts, AIError codes, x-goog-api-key header,
responseFormat JSON schema (with the same fallback), thinking low, normalisation (never return garbage).

## Session record — IndexedDB store `sessions` (keyPath `id`, index `date`), DB_VERSION 2 (Practice-UI agent)
```ts
Session = { id:`s-${createdAt}`, date:'YYYY-MM-DD', createdAt, endedAt:number|null, scenarioId,
  scenario:{ titleJa, titleEn, kind }, prep:SessionPrep|null,
  turns:[{ role:'ai'|'user', ja, en?, showEn?, mode?:'text'|'voice', audioId?, durationSec?, at,
           correction?, pronunciation?, patternsUsed?, suggestion? }],
  summary:SessionSummary|null, status:'active'|'ended'|'summarized', error:string|null }
```
Voice-turn audio goes in the existing `audio` store (16 kHz WAV). Saved after EVERY turn (closing the app loses nothing;
menu offers Resume). Export/import/delete-all include sessions. Streak: a session with ≥ PRACTICE_MIN_TURNS user
turns qualifies its date (app.streaks() feeds pseudo-entries into computeStreaks). Calendar day list shows sessions.
After summary: patternResults with targetId → targets.applyCheck (entryId = session id); summary.nextTargets →
mergeSuggestions; summary.cards → review cards (sourceEntryId = session id; Review must not break on it).

## js/tts.js (Practice-UI agent)
`isTTSAvailable()`, `unlockTTS()` (call inside a user gesture — iOS), `speak(text, {rate})` → Promise, `stopSpeaking()`,
picks the best ja-JP voice. Settings: `autoSpeak` (default true), `ttsRate` (default 0.95).

## Routes / UI (Practice-UI agent)
Tab bar gets 練習 Practice as 2nd tab (6 tabs; must fit 375px). `#/practice` = menu (Conversations / Drills,
Resume banner, past sessions). `#/practice/<sessionId>` = live chat (or read-only review when ended).
Live chat: prep card (key-pattern chips, model answer behind a "Show model answer" toggle, tip); AI bubbles with ▶ speak
and EN toggle; user bubbles with a small "✓ / fix" chip that expands the correction; pattern chips light up when used
correctly; composer with Japanese text box (never send on Enter while IME composing) + mic (tap to start/stop, live level)
+ Hint button; End → summary screen. Same friendly AI error handling + retry for a failed turn (keep the user's input).

---------------------------------------------------------------------------------------------------
# v3: Hubs (出力 Output / 学習 Learn), backups, setup check, Anki, "say it again", language scaffolding

User decisions (2026-12-22): top switch 出力 Output | 学習 Learn, each hub with its own bottom tabs; Settings via a
gear in the header. Output tabs: Today, Practice, Calendar. Learn tabs: Review, Targets, Mistakes, Trends, Lessons
(placeholder — the grammar/vocab teaching area will be designed with the user later). Anki: BOTH direct send via
AnkiConnect (desktop, Anki open) and an export file (any device). Prepare for Korean now: language setting +
tag records, but everything stays Japanese for now. Backups: weekly nudge + one-tap export + (desktop Chrome/Edge)
automatic backups into a folder the user picks. "Check my setup" screen. "Say it again" (shadowing) under corrections.

Work dir for agents: /home/claude/hanashi-nikki. Lead integrates (index.html <link>s for new CSS files, sw.js SHELL,
cross-agent wiring) and syncs to the deploy repo. Each agent: NEW styles go in its OWN css file (listed below), do not
edit styles.css except where you own it. Run the existing test suites before reporting; all must still pass.

## Ownership
| Agent | Files |
|---|---|
| Hubs agent | `js/app.js` (shell, header, hub switch, TABS per hub, router, VIEWS registry incl. routes for other agents' views), `index.html`, `styles.css`, `js/db.js` (language migration), `js/util.js`, `js/views/review.js`, `js/views/trends.js`, `js/views/calendar.js`, `js/views/today.js`, `js/views/practice.js`, `js/views/icons.js`, NEW `js/views/targets.js`, NEW `js/views/mistakes.js`, NEW `js/views/lessons.js`, NEW `js/lang.js`, `tests/app.test.mjs`, `tests/hubs_smoke.py` |
| Tools agent | `js/views/settings.js`, NEW `js/backup.js`, NEW `js/anki.js`, NEW `js/views/setup.js`, NEW `css/tools.css`, `tests/tools.test.mjs`, `tests/tools_smoke.py` |
| Repeat agent | `js/views/entry.js`, `js/views/session.js`, NEW `js/repeat.js` (reusable "say it again" component), additive exports in `js/practice-ai.js` / `js/ai.js` (don't change existing behaviour), NEW `css/repeat.css`, `tests/repeat.test.mjs`, `tests/repeat_smoke.py` |
Shared read-only for everyone else: tts.js, gemini-tts.js, recorder.js, wav.js, audio-analysis.js, srs.js, targets.js.

## Cross-agent interfaces (implement exactly; mock the others' modules in your own tests if they don't exist yet)
- Routes (Hubs agent registers): `#/today #/practice #/practice/<id> #/calendar #/entry/<id>` (Output hub);
  `#/review #/targets #/mistakes #/trends #/lessons` (Learn hub); `#/settings` and `#/setup` (no hub tab highlighted;
  header shows a back arrow). Views are modules exporting `render(root, app, param)` returning optional cleanup, like
  the existing views. `#/setup` → `js/views/setup.js` (Tools agent). The hub switch remembers the last tab per hub.
- `js/lang.js` (Hubs): `export const LANGS = { ja: { name: '日本語', en: 'Japanese', ttsLang: 'ja-JP' }, ko: { name: '한국어', en: 'Korean', ttsLang: 'ko-KR', comingSoon: true } }`,
  `export function currentLang(app)` → app.settings.language || 'ja'. Settings key `language` default 'ja'.
  New entries/sessions/cards/targets get `lang: currentLang(app)`; db migration sets `lang:'ja'` on existing records
  lacking it (no DB version bump needed if done lazily at load + on write; Hubs agent decides, must be safe for
  existing users). Views show only the current language's records (all 'ja' today).
- Settings keys added: `language`, `backupDirName` (display only), `lastAutoBackupAt`, `backupNudgeDismissedAt`,
  `ankiDeck` (default '話し日記 Hanashi Nikki'), `ankiConnectUrl` (default 'http://127.0.0.1:8765'), `ankiLastSyncAt`.
  Card field added: `ankiNoteId:number|null` (set when sent to Anki).
- `js/backup.js` (Tools): `exportBackupBlob(app)` → Blob (reuse db export), `downloadBackup(app)`,
  `supportsFolderBackup()`, `chooseBackupFolder(app)` (showDirectoryPicker; persist handle in IndexedDB via a tiny
  separate DB `hanashi-handles` so db.js isn't touched), `maybeAutoBackup(app)` (at most daily, only if a folder is
  set and permission is still granted; writes `hanashi-nikki-backup-YYYY-MM-DD.json`, keeps the last 8),
  `backupStatus(app)` → { lastExportAt, lastAutoBackupAt, folderName, due:boolean /* >7 days since any backup and data exists */ }.
  Hubs agent shows a dismissible banner on Today when `backupStatus(app).due` (calls `downloadBackup`), and calls
  `maybeAutoBackup(app)` once after boot (dynamic import so failures can't block boot).
- `js/anki.js` (Tools): `exportAnkiFile(app, { onlyNew })` → downloads a tab-separated file importable by Anki
  (header lines `#separator:tab`, `#html:true`, `#columns:Front	Back	Note	Tags`, `#deck:<ankiDeck>`, `#tags column:4`),
  `ankiConnectStatus(app)` → { ok, version, error }, `sendToAnki(app, { onlyNew, withAudio })` → { added, skipped, failed }
  using AnkiConnect v6 (`version`, `createDeck`, `modelNames`, `createModel` for a "Hanashi Nikki" note type with
  fields Front/Back/Note/Audio if missing, `addNotes` with `options.allowDuplicate:false`, and `audio:[{data(base64 WAV),
  filename, fields:['Audio']}]` generated from the Gemini voice when withAudio — reuse gemini-tts synthesize via
  app.loadAI; skip audio silently if unavailable). Marks cards' ankiNoteId. Clear setup help for webCorsOriginList
  (must include the app's origin, e.g. https://mitchells3.github.io) and the browser's local-network permission
  prompt; Safari/iPhone → use the file.
- `js/views/setup.js` (Tools): "Check my setup" — runs each check with live status: API key valid (testKey), chat model
  (a tiny generateJson call via ai.js; shows the model that answered), Practice module loads, voice: Gemini TTS
  (synthesize a short line; streaming tried via synthesizeStream; shows model / streaming yes-no / fell back),
  device Japanese voice installed, microphone permission (navigator.permissions or a 1s test recording on tap),
  storage (estimate + persisted), backups status, Anki status (if desktop). Each row ✓/⚠/✗ with a one-line fix.
  Cost-aware: ≤ 3 Gemini requests per run; explains that.
- `js/repeat.js` (Repeat): `mountRepeat(el, app, { target: { ja, en? }, style, context })` renders a compact
  "🔊 Hear it · 🎙 Say it" control: plays `target.ja` via tts.speak; records the user (recorder.js, tap start/stop,
  ≥0.6s), converts to WAV, calls `checkRepeat` and shows result (✓ match / △ close + which word / ✗ + tip), allows
  retry; returns cleanup. `checkRepeat({ apiKey, model, target, wavBlob, durationSec, level, signal })` (in
  practice-ai.js) → { heard, match:'exact'|'close'|'different', score:0-100, issues:[{ word, tip }], tip } via the shared
  generateJson transport with an inline WAV (short timeouts, ≤2 models). Used under: diary entry corrections (each
  correction's `corrected`), the natural rewrite (sentence by sentence), and Practice user turns' `correction.corrected`.
