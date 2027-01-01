// js/views/howsay.js — "How do I say…?" helper + 敬語 keigo drill + email & chat phrases (v8 wave 3, Tracks agent).
// Routes: #/howsay (ask), #/howsay/keigo (drill), #/howsay/email (phrases). Also exports mountScaffold() — the N5
// sentence frames + word bank Today shows under the record button when settings.level is 'N5'.
// AI: one text-only Gemini call per question through ai.js generateJson (x-goog-api-key header, model fallback, JSON
// schema, repair). Everything from the model is shown through html`` (escaped).
import { html, raw } from '../util.js';
import { icons } from './icons.js';
import { speak, stopSpeaking, unlockTTS, isTTSAvailable } from '../tts.js';
import { cardsFromAnalysis } from '../srs.js';
import { currentLang, tagLang, activeLang, hasStudyText } from '../lang.js';
import { KEIGO_FORMS, KEIGO_VERBS, KEIGO_DRILL, EMAIL_PHRASES, checkKeigo, keigoDeck, keigoModel, recordKeigo, keigoSummary } from '../content/ja-business.js';
import { scaffoldFor } from '../content/ja-n5.js';

// ───────────────────────────── AI (pure parts are node-tested) ─────────────────────────────
export const HOWSAY_WHO = {
  any: { label: 'Show me the options', en: 'not specified — give the most useful casual AND polite versions' },
  friend: { label: 'A friend', en: 'a friend or family member (casual)' },
  polite: { label: 'Someone I don’t know', en: 'a stranger, shop staff or a teacher (polite です/ます)' },
  work: { label: 'Boss / client', en: 'a manager, client or customer at work (business keigo)' },
};
export const HOWSAY_REGISTERS = ['casual', 'polite', 'keigo'];
export const howsayConfig = { timeoutMs: 30000, maxModels: 3, maxTokens: 2048, maxChars: 300 };

export const HOWSAY_SCHEMA = {
  type: 'object',
  properties: {
    options: {
      type: 'array', minItems: 1, maxItems: 3,
      items: {
        type: 'object',
        properties: {
          ja: { type: 'string', description: 'What a native speaker would actually say, written normally (kanji + kana).' },
          reading: { type: 'string', description: 'The whole line in hiragana (katakana for loanwords). No kanji, no romaji.' },
          register: { type: 'string', enum: HOWSAY_REGISTERS },
          who: { type: 'string', description: 'Who you would say it to, a few English words, e.g. "friends", "shop staff", "your manager".' },
          when: { type: 'string', description: 'One short English sentence: when to pick this one and how it feels.' },
          en: { type: 'string', description: 'Natural English back-translation of this exact version.' },
        },
        required: ['ja', 'reading', 'register', 'who', 'when', 'en'],
      },
    },
    note: { type: 'string', description: 'Optional one-line English tip: a common learner mistake to avoid, or a cultural note. Empty if none.' },
  },
  required: ['options', 'note'],
};

const clip = (v, n) => { const s = typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim(); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };
const HAS_JA = /[\u3040-\u30ff\u4e00-\u9fff]/u;
const KANA_ONLY = /^[\u3041-\u3096\u30a1-\u30fa\u30fc・、。！？!?「」『』（）\s〜～…ー]+$/u;

export function buildHowSayPrompt({ text = '', who = 'any', level = 'N3' } = {}) {
  const w = HOWSAY_WHO[who] || HOWSAY_WHO.any;
  const system = `You help an adult English-speaking learner of Japanese (JLPT ${level}) say something naturally in real life. Return one JSON object matching the schema.
- options: 1-3 different natural ways to say it, most useful first. SOUND NATIVE: each must be what a native speaker would actually say in that situation and register today — not a literal translation or a textbook sentence. E.g. "I'm free tomorrow" to a friend is 明日空いてるよ／明日なら大丈夫, not 明日は都合がいいです (that's polite scheduling with a client or teacher). Casual speech uses real contractions and dropped particles (〜てる, 〜じゃん, 行く？); polite speech uses natural です/ます; business keigo only where people really use it.
- Listener: ${w.en}. ${who === 'any' ? 'Give at least one casual and one polite version when both exist.' : 'All options should suit this listener; vary the wording, not the register, unless a different register is clearly better (then say so in when).'}
- Keep it at a level the learner can say: ${level === 'N5' || level === 'N4' ? 'short sentences with basic words; avoid rare kanji words.' : 'natural everyday Japanese.'}
- reading: the whole line in kana only (hiragana; katakana for loanwords). No romaji.
- when: one short English sentence on when to use it / nuance. en: natural English for that exact version.
- note: one optional English line on a common mistake or cultural point (e.g. "Avoid あなた — use their name"). Empty string if nothing useful.
- If the learner typed Japanese, treat it as "how do I say this naturally?": fix it and give natural versions.
- Never add greetings or commentary outside the JSON.`;
  return { system, user: `What I want to say: ${clip(text, howsayConfig.maxChars)}` };
}

/** Pure: model output → { options:[{ ja, reading, register, who, when, en }], note }. Throws if nothing usable. */
export function normaliseHowSay(raw, makeErr = null) {
  let r = raw;
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch { r = {}; } }
  if (!r || typeof r !== 'object') r = {};
  const seen = new Set();
  const options = (Array.isArray(r.options) ? r.options : []).filter((o) => o && typeof o === 'object').map((o) => {
    const reading = clip(o.reading, 300);
    return {
      ja: clip(o.ja, 200),
      reading: KANA_ONLY.test(reading) ? reading : '',
      register: HOWSAY_REGISTERS.includes(o.register) ? o.register : 'polite',
      who: clip(o.who, 60), when: clip(o.when, 240), en: clip(o.en, 240),
    };
  }).filter((o) => o.ja && hasStudyText(o.ja) && !seen.has(o.ja) && seen.add(o.ja)).slice(0, 3);
  if (!options.length) {
    const msg = 'Gemini didn’t return a usable answer';
    throw typeof makeErr === 'function' ? makeErr(msg) : Object.assign(new Error(msg), { code: 'bad_response' });
  }
  return { options, note: clip(r.note, 300) };
}

/** One Gemini call. `ai` = the ai.js module (app.loadAI()). */
export async function askHowSay(ai, { apiKey, model, text, who = 'any', level = 'N3', signal, onProgress } = {}) {
  const q = clip(text, howsayConfig.maxChars);
  if (!q) throw new ai.AIError('bad_response', 'Type what you want to say first');
  if (!apiKey || !String(apiKey).trim()) throw new ai.AIError('auth', 'No Gemini API key set');
  const { system, user } = buildHowSayPrompt({ text: q, who, level });
  const { data, model: used } = await ai.generateJson({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: HOWSAY_SCHEMA,
    timeoutMs: howsayConfig.timeoutMs, maxOutputTokens: howsayConfig.maxTokens, maxModels: howsayConfig.maxModels, what: 'natural ways to say a phrase',
  });
  return { ...normaliseHowSay(data, (msg) => new ai.AIError('bad_response', msg)), model: used };
}

/** Pure: a say-it card for one option (front never contains the Japanese). */
export function howsayCardSpec(question, opt) {
  const reg = { casual: 'casual', polite: 'polite', keigo: 'business keigo' }[opt.register] || 'polite';
  const who = opt.who ? `To ${opt.who.replace(/^to\s+/i, '')}` : 'Say it';
  const prompt = /[a-z]/i.test(question) ? question : (opt.en || question);
  return {
    front: `${who} (${reg}): “${clip(prompt, 160)}” → ${activeLang() === 'ko' ? '한국어' : '日本語'}?`,
    back: `${opt.ja}${opt.reading ? `（${opt.reading}）` : ''}\n${opt.when ? `${opt.when} ` : ''}(${reg}${opt.who ? `, ${opt.who}` : ''})`,
    answer: opt.ja, note: 'From “How do I say…?”', kind: 'vocab',
  };
}

export function howsayErrorText(e) {
  switch (e?.code) {
    case 'auth': return 'Gemini rejected the API key — check it in Settings.';
    case 'rate_limit': return `Gemini’s free-tier limit was reached. Try again ${e.retryAfterSec ? `in about ${Math.ceil(e.retryAfterSec)}s` : 'in a minute'}.`;
    case 'network': return 'Couldn’t reach Gemini — check your connection and try again.';
    case 'aborted': return 'Cancelled.';
    default: return `That didn’t work: ${e?.message || 'unknown error'}. Try again or rephrase.`;
  }
}

// ───────────────────────────── small helpers ─────────────────────────────
const recentKey = () => (activeLang() === 'ko' ? 'hn-howsay-recent-ko' : 'hn-howsay-recent');   // per device (not exported): last answers, re-openable without a new call
const KEIGO_KEY = 'hn-keigo-history';    // per device: drill results
const lsJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const lsPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const REG_LABEL = { casual: ['タメ口', 'casual'], polite: ['丁寧', 'polite'], keigo: ['敬語', 'keigo'] };

async function addCards(app, specs, source) {
  let fix = null;
  try { fix = (await app.loadAI()).fixRecallCard; } catch { /* ai.js unavailable: specs are recall-safe as built */ }
  const fixed = specs.map((c) => { const f = typeof fix === 'function' ? fix(c) : c; return f ? { ...f, kind: c.kind } : null; }).filter(Boolean);
  const made = tagLang(cardsFromAnalysis(fixed, source, app.cards), currentLang(app));
  if (made.length) { await app.db.putCards(made); app.cards.push(...made); app.emit('cards'); }
  return made;
}
function play(text) { try { unlockTTS(); stopSpeaking(); speak(text).catch(() => {}); } catch { /* no voice */ } }
const playBtn = (text, label = 'Play') => html`<button type="button" class="icon-btn hs-play" data-say="${text}" aria-label="${label}">${raw(icons.speaker || icons.play)}</button>`;

// ───────────────────────────── view ─────────────────────────────
export async function render(root, app, param) {
  const tab = ['keigo', 'email'].includes(param) ? param : 'ask';
  const offs = [];
  let alive = true;
  offs.push(() => { alive = false; stopSpeaking(); });
  // ask state
  const st = { q: '', who: 'any', busy: false, err: '', res: null, ctl: null, made: new Set() };
  // keigo state
  const ks = { forms: lsJson('hn-keigo-forms', []) || [], deck: [], i: 0, answer: '', result: null, history: lsJson(KEIGO_KEY, {}) || {}, showTable: false, round: 0, score: 0 };
  const newDeck = () => { ks.deck = keigoDeck(KEIGO_DRILL, { forms: ks.forms, n: 8, seed: Date.now() % 100000, history: ks.history }); ks.i = 0; ks.answer = ''; ks.result = null; ks.score = 0; ks.round++; };
  newDeck();

  const tabs = () => currentLang(app) === 'ko' ? '' : html`<nav class="hs-tabs" aria-label="How do I say sections">
    ${[['ask', '言い方', 'How do I say…?'], ['keigo', '敬語', 'Keigo drill'], ['email', 'メール', 'Email & chat']].map(([id, ja, en]) =>
      html`<a class="hs-tab${tab === id ? ' on' : ''}" href="#/howsay${id === 'ask' ? '' : `/${id}`}" ${tab === id ? raw('aria-current="page"') : ''}><span lang="ja">${ja}</span> <span>${en}</span></a>`)}
  </nav>`;

  function askBody() {
    const hasKey = !!app.settings.apiKey;
    const recent = lsJson(recentKey(), []) || [];
    return html`
      <form class="card hs-form" data-askform>
        <label for="hs-q" class="ls-card-title">What do you want to say?</label>
        <textarea id="hs-q" class="input" data-hsq rows="2" maxlength="${howsayConfig.maxChars}" placeholder="e.g. I’m free tomorrow · Could you say that again? · I’m just looking">${st.q}</textarea>
        <div class="hs-who" role="radiogroup" aria-label="Who are you talking to?">
          ${Object.entries(HOWSAY_WHO).map(([k, w]) => html`<button type="button" role="radio" class="pf-chip" data-who="${k}" aria-checked="${st.who === k ? 'true' : 'false'}" aria-pressed="${st.who === k ? 'true' : 'false'}">${w.label}</button>`)}
        </div>
        ${hasKey ? html`<button class="btn btn-primary" type="submit" ${st.busy ? 'disabled' : ''}>${st.busy ? 'Asking…' : 'Show me'}</button>
            ${st.busy ? html`<button type="button" class="btn btn-ghost btn-small" data-cancel>Cancel</button>` : ''}`
          : html`<p class="small muted">This uses your free Gemini key (one request per question).</p><a class="btn btn-primary" href="#/settings">Add API key in Settings</a>`}
      </form>
      ${st.err ? html`<p class="rec-error" role="alert">${st.err}</p>` : ''}
      <div aria-live="polite">${st.res ? resultHtml(st.res) : ''}</div>
      ${!st.res && recent.length ? html`<h2 class="section-title">Recent</h2><ul class="hs-recent">${recent.map((r, i) => html`<li><button type="button" class="chip" data-recent="${i}">${r.q}</button></li>`)}</ul>` : ''}`;
  }
  function resultHtml(res) {
    return html`<section class="hs-results">
      ${res.options.map((o, i) => html`<article class="card hs-opt" data-opt="${i}">
        <div class="hs-opt-head"><span class="hs-reg hs-reg-${o.register}"><span lang="ja">${REG_LABEL[o.register][0]}</span> ${REG_LABEL[o.register][1]}</span>${o.who ? html`<span class="small muted">${o.who}</span>` : ''}</div>
        <p class="hs-ja" lang="ja">${o.ja}</p>
        ${o.reading ? html`<p class="hs-reading" lang="ja">${o.reading}</p>` : ''}
        ${o.en ? html`<p class="small">${o.en}</p>` : ''}
        ${o.when ? html`<p class="small muted hs-when">${o.when}</p>` : ''}
        <div class="hs-actions">${isTTSAvailable() ? playBtn(o.ja, `Play: ${o.ja}`) : ''}
          <button type="button" class="btn btn-secondary btn-small" data-card="${i}" ${st.made.has(i) ? 'disabled' : ''}>${st.made.has(i) ? '✓ Card made' : '＋ Make card'}</button></div>
      </article>`)}
      ${res.note ? html`<p class="card hs-note small"><b>Tip:</b> ${res.note}</p>` : ''}
      ${res.model ? html`<p class="small muted center">By ${res.model}. AI can be wrong — check with a teacher when it matters.</p>` : ''}
    </section>`;
  }

  function keigoBody() {
    const it = ks.deck[ks.i];
    const sum = keigoSummary(ks.history);
    const done = ks.i >= ks.deck.length;
    return html`
      <section class="card hs-kintro">
        <p class="small">Turn plain Japanese into what you’d really say at work. <b lang="ja">丁寧語</b> = です/ます · <b lang="ja">尊敬語</b> raises the other person · <b lang="ja">謙譲語</b> lowers you and your side.</p>
        <div class="hs-who" role="group" aria-label="Which forms to practise">
          <button type="button" class="pf-chip" data-kform="" aria-pressed="${ks.forms.length ? 'false' : 'true'}">All</button>
          ${Object.entries(KEIGO_FORMS).map(([k, f]) => html`<button type="button" class="pf-chip" data-kform="${k}" aria-pressed="${ks.forms.includes(k) ? 'true' : 'false'}"><span lang="ja">${f.ja}</span> <span class="pf-en">${sum[k].right}/${sum[k].total}</span></button>`)}
        </div>
      </section>
      ${done ? html`<section class="card hs-kdone" role="status"><p><b>Round done: ${ks.score} / ${ks.deck.length}</b></p><p class="small muted">Items you missed come back first next round.</p>
          <button class="btn btn-primary" data-knew>Next round</button></section>`
      : html`<section class="card hs-kcard" aria-labelledby="hs-kq">
        <p class="small muted"><span class="hs-kn">${ks.i + 1} / ${ks.deck.length}</span> · ${it.context}</p>
        <p class="hs-kform-badge"><span lang="ja">${KEIGO_FORMS[it.form].ja}</span> · ${KEIGO_FORMS[it.form].en}</p>
        <p class="hs-kplain" id="hs-kq" lang="ja">${it.plain}</p>
        <p class="small muted">${it.en}</p>
        <form data-kform-answer class="hs-kanswer"><input class="input" lang="ja" data-say-into="" data-kans value="${ks.answer}" placeholder="${KEIGO_FORMS[it.form].ja}で…" aria-label="Your answer in ${KEIGO_FORMS[it.form].en} Japanese" autocomplete="off" ${ks.result ? 'readonly' : ''}>
          ${ks.result ? html`<button type="button" class="btn btn-primary" data-knext>Next</button>` : html`<button class="btn btn-primary" type="submit">Check</button><button type="button" class="btn btn-ghost btn-small" data-kreveal>Show answer</button>`}</form>
        ${ks.result ? html`<div class="hs-kres hs-k-${ks.result.verdict}" role="status">
          <p><b>${{ right: '✓ Right', close: '△ Close', wrong: '✗ Not quite', empty: '—', reveal: 'Answer' }[ks.result.verdict]}</b>${ks.result.note ? html` — ${ks.result.note}` : ''}</p>
          <p class="hs-kmodel"><span class="small muted">e.g.</span> <span lang="ja">${ks.result.model}</span> ${isTTSAvailable() ? playBtn(ks.result.model, 'Play the model answer') : ''}</p>
          ${it.why && ks.result.verdict !== 'right' ? html`<p class="small muted">${it.why}</p>` : ''}
          ${it.chat ? html`<p class="small hs-chat"><span class="tkind">Chat</span> ${it.chat}</p>` : ''}</div>` : ''}
      </section>`}
      <details class="card hs-table" ${ks.showTable ? 'open' : ''} data-ktable><summary>Keigo verb cheat sheet</summary>
        <div class="hs-tablewrap"><table><thead><tr><th>Plain</th><th lang="ja">丁寧語</th><th lang="ja">尊敬語 (them)</th><th lang="ja">謙譲語 (me)</th></tr></thead>
        <tbody>${KEIGO_VERBS.map((r) => html`<tr lang="ja"><td>${r.plain}</td><td>${r.teineigo}</td><td>${r.sonkeigo}</td><td>${r.kenjougo}</td></tr>`)}</tbody></table></div>
        <p class="small muted">Talking to someone outside your company, your own colleagues — even your boss — get 謙譲語 and no さん: 「佐藤はただいま席を外しております」.</p>
      </details>`;
  }

  function emailBody() {
    const slots = [['opening', 'Openings'], ['body', 'In the middle'], ['closing', 'Closings']];
    const TO = { client: 'to clients (社外)', internal: 'internal (社内)', both: 'anyone' };
    return html`<p class="small muted hs-eintro">Email to clients is the most formal; internal email is lighter (<span lang="ja">お疲れ様です</span> instead of <span lang="ja">お世話になっております</span>); chat (Slack, Teams) is lighter again — short lines, <span lang="ja">よろしくお願いします</span> rather than <span lang="ja">いたします</span>, a reaction instead of “thanks”. Still です/ます with anyone senior.</p>
      ${slots.map(([slot, label]) => html`<h2 class="section-title">${label}</h2><ul class="hs-phrases">
        ${EMAIL_PHRASES.filter((p) => p.slot === slot).map((p) => html`<li class="card hs-phrase" data-phrase="${p.id}">
          <div class="hs-opt-head"><span class="tkind">${TO[p.to]}</span></div>
          <p class="hs-ja" lang="ja">${p.ja}</p><p class="small">${p.en}</p>
          ${p.chat && p.chat !== 'none' ? html`<p class="small hs-chat"><span class="tkind">Chat</span> <span lang="ja">${p.chat}</span></p>` : p.chat === 'none' ? html`<p class="small muted hs-chat"><span class="tkind">Chat</span> not used in chat</p>` : ''}
          ${p.note ? html`<p class="small muted">${p.note}</p>` : ''}
          <div class="hs-actions">${isTTSAvailable() ? playBtn(p.ja.replace(/〇〇/g, 'なになに'), `Play: ${p.ja}`) : ''}
            <button type="button" class="btn btn-secondary btn-small" data-pcard="${p.id}" ${st.made.has(p.id) ? 'disabled' : ''}>${st.made.has(p.id) ? '✓ Card made' : '＋ Make card'}</button></div></li>`)}
      </ul>`)}`;
  }

  function paint() {
    if (!alive) return;
    const focusAns = document.activeElement?.matches?.('[data-kans]');
    root.innerHTML = String(html`
      <header class="page-head"><div><p class="eyebrow">${tab === 'keigo' ? 'Business Japanese' : tab === 'email' ? 'Business Japanese' : 'Ask'}</p>
        <h1>${tab === 'keigo' ? html`<span lang="ja">敬語</span> drill` : tab === 'email' ? html`Email & chat <span lang="ja">phrases</span>` : 'How do I say…?'}</h1></div></header>
      ${tabs()}
      ${tab === 'ask' ? askBody() : tab === 'keigo' ? keigoBody() : emailBody()}`);
    if (focusAns || (tab === 'keigo' && !ks.result && ks.i > 0)) root.querySelector('[data-kans]')?.focus();
  }

  async function ask() {
    if (st.busy) return;
    st.q = (root.querySelector('[data-hsq]')?.value || '').trim();
    if (!st.q) { st.err = 'Type what you want to say first.'; paint(); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { st.err = 'You’re offline — this needs the internet. The keigo drill and email phrases work offline.'; paint(); return; }
    st.busy = true; st.err = ''; st.res = null; st.made = new Set(); st.ctl = new AbortController(); paint();
    try {
      const ai = await app.loadAI();
      const res = await askHowSay(ai, { apiKey: app.settings.apiKey, model: app.settings.model, text: st.q, who: st.who, level: app.settings.level || 'N3', signal: st.ctl.signal });
      st.res = res;
      const recent = (lsJson(recentKey(), []) || []).filter((r) => !(r.q === st.q && r.who === st.who));
      lsPut(recentKey(), [{ q: st.q, who: st.who, at: Date.now(), res }, ...recent].slice(0, 8));
    } catch (e) {
      if (!alive) return;
      st.err = howsayErrorText(e);
    } finally { st.busy = false; st.ctl = null; }
    paint();
  }

  function checkAnswer(reveal = false) {
    const it = ks.deck[ks.i];
    if (!it) return;
    ks.answer = root.querySelector('[data-kans]')?.value || '';
    const r = reveal ? { verdict: 'reveal', note: '', model: keigoModel(it) } : checkKeigo(it, ks.answer);
    if (r.verdict === 'empty') { ks.result = null; paint(); app.toast?.('Type your answer first (or tap Show answer).'); return; }
    ks.result = r;
    if (r.verdict === 'right') ks.score++;
    ks.history = recordKeigo(ks.history, it.id, r.verdict === 'reveal' ? 'wrong' : r.verdict);
    lsPut(KEIGO_KEY, ks.history);
    paint();
    root.querySelector('[data-knext]')?.focus();
  }

  root.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (ev.target.matches('[data-askform]')) ask();
    else if (ev.target.matches('[data-kform-answer]')) checkAnswer();
  });
  root.addEventListener('keydown', (ev) => {
    // Enter in the ask box submits (not while the IME is composing); Shift+Enter = new line
    if (ev.target.matches?.('[data-hsq]') && ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && ev.keyCode !== 229) { ev.preventDefault(); ask(); }
    if (ev.target.matches?.('[data-kans]') && ev.key === 'Enter' && (ev.isComposing || ev.keyCode === 229)) ev.preventDefault();
  });
  root.addEventListener('toggle', (ev) => { if (ev.target.matches?.('[data-ktable]')) ks.showTable = ev.target.open; }, true);
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.say != null) { play(b.dataset.say); return; }
    if (b.dataset.who) { st.q = root.querySelector('[data-hsq]')?.value || st.q; st.who = b.dataset.who; paint(); return; }
    if (b.matches('[data-cancel]')) { st.ctl?.abort(); return; }
    if (b.dataset.recent != null) {
      const r = (lsJson(recentKey(), []) || [])[Number(b.dataset.recent)];
      if (r?.res?.options?.length) { st.q = r.q; st.who = r.who || 'any'; st.res = r.res; st.made = new Set(); st.err = ''; paint(); }
      return;
    }
    if (b.dataset.card != null && st.res) {
      const i = Number(b.dataset.card);
      const o = st.res.options[i];
      if (!o) return;
      const made = await addCards(app, [howsayCardSpec(st.q, o)], `howsay:${Date.now()}`);
      st.made.add(i); paint();
      app.toast?.(made.length ? 'Card added to Review.' : 'You already have that card.');
      return;
    }
    if (b.dataset.pcard) {
      const p = EMAIL_PHRASES.find((x) => x.id === b.dataset.pcard);
      if (!p) return;
      const made = await addCards(app, [{ front: `Business ${p.to === 'internal' ? 'internal email/chat' : 'email'}: “${p.en}” → 日本語?`, back: `${p.ja}${p.chat && p.chat !== 'none' ? `\nChat: ${p.chat}` : ''}${p.note ? `\n${p.note}` : ''}`, answer: p.ja, note: 'Business Japanese · email & chat', kind: 'vocab' }], `howsay:email:${p.id}`);
      st.made.add(p.id); paint();
      app.toast?.(made.length ? 'Card added to Review.' : 'You already have that card.');
      return;
    }
    if (b.dataset.kform != null) {
      const f = b.dataset.kform;
      ks.forms = !f ? [] : ks.forms.includes(f) ? ks.forms.filter((x) => x !== f) : [...ks.forms, f];
      lsPut('hn-keigo-forms', ks.forms);
      newDeck(); paint(); return;
    }
    if (b.matches('[data-kreveal]')) { checkAnswer(true); return; }
    if (b.matches('[data-knext]')) { ks.i++; ks.answer = ''; ks.result = null; paint(); return; }
    if (b.matches('[data-knew]')) { newDeck(); paint(); }
  });
  paint();
  return () => { st.ctl?.abort(); offs.forEach((f) => f()); };
}

// ───────────────────────────── N5 scaffold for Today ─────────────────────────────
/** Pure: the scaffold card's HTML for a prompt. */
export function scaffoldHtml(prompt) {
  const s = scaffoldFor(prompt);
  const ruby = (w) => (w.reading && w.reading !== w.ja && /[\u4e00-\u9fff]/u.test(w.ja) ? html`<ruby>${w.ja}<rt>${w.reading}</rt></ruby>` : html`${w.ja}`);
  return html`<details class="card n5-scaffold" open data-n5open>
    <summary><span lang="ja">ヒント</span> · Sentence frames & words <span class="small muted">(beginner)</span></summary>
    <p class="small muted">Fill the ＿＿ with your own words. Say 3–4 sentences — short is fine!</p>
    <ul class="n5-frames">${s.frames.map((f) => html`<li><span class="n5-ja" lang="ja">${f.ja}</span><span class="n5-en small muted">${f.en}</span></li>`)}</ul>
    <p class="label">Words</p>
    <ul class="n5-words" lang="ja">${s.words.map((w) => html`<li class="n5-word"><span>${ruby(w)}</span><span class="n5-wen" lang="en">${w.en}</span></li>`)}</ul>
    <p class="label">Joining words</p>
    <ul class="n5-words" lang="ja">${s.linkers.map((w) => html`<li class="n5-word"><span>${w.ja}</span><span class="n5-wen" lang="en">${w.en}</span></li>`)}</ul>
    <p class="small"><a href="#/howsay">Stuck on a word? How do I say…? →</a></p>
  </details>`;
}

/** Today hook: fills `el` when the learner is N5 (hides it otherwise). Returns nothing; safe to call repeatedly. */
export function mountScaffold(el, app, prompt) {
  if (!el) return;
  if ((app?.settings?.level || '') !== 'N5') { el.hidden = true; el.innerHTML = ''; return; }
  const wasOpen = el.querySelector('[data-n5open]')?.open;
  el.hidden = false;
  el.innerHTML = String(scaffoldHtml(prompt));
  if (wasOpen === false) el.querySelector('[data-n5open]').open = false;
}
