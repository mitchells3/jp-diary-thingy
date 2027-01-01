// entry.js — entry detail: player, contour chart, scores, transcript + corrections, notes.
// Everything from Gemini is untrusted: rendered only through html`` (auto-escaped) or textContent.
import { MASTER_AFTER as T_MASTER } from '../targets.js';
import { html, raw, formatDateJa, formatTime, formatDuration, round, averageScore, isQualifying, describePitch } from '../util.js';
import { captureFocus, playPitchMelody } from '../a11y.js';
import { contourChart } from '../charts.js';
import { icons } from './icons.js';
import { statusPill, addFixCard } from './common.js';
import { retellReady, summariseTake } from '../retell.js';
import { createRepeatHost, splitSentences, stopAllRepeats } from '../repeat.js';
import { activeLang } from '../lang.js';
import { contrastForNote } from '../content/ja-pairs.js';
import { createTutorHost, diffRows, severityTag } from './tutor.js';
import { chunkDiff, attachCorrections, correctionSpans, rankPronunciation, inferSeverity, SEVERITY_LABEL,
  feedbackPrefs, selectTryFirst, tryFirstActive, selfFixKey, selfFixSummary, localSelfFix, recordSelfFix,
  focusKeys, narrowCorrections, noteKey, noteConfidence, splitFlagged } from '../feedback.js';
import { prefsPanel, bindPrefs } from './feedback-prefs.js';
import { teacherCommentsSection } from '../share.js'; // v8 Tracks: teacher comments

// Sound effects (lazy; silent if js/sfx.js can't load).
let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});

const SCORE_LABELS = [
  ['grammar', 'Grammar', '文法'],
  ['vocabulary', 'Vocabulary', '語彙'],
  ['fluency', 'Fluency', '流暢さ'],
  ['pronunciation', 'Pronunciation', '発音'],
  ['pitchAccent', 'Pitch accent', 'アクセント'],
];
const TYPE_LABEL = { grammar: 'grammar', particle: 'particle', conjugation: 'conjugation', vocab: 'vocab',
  word_choice: 'word choice', register: 'politeness', other: 'other' };
const PRON_LABEL = { long_vowel: 'long vowel', sokuon: 'small っ', n: 'ん', r: 'r-sound', tsu_su: 'つ/す',
  vowel: 'vowel', devoicing: 'devoicing', other: 'other' };

const ts = (sec) => formatDuration(sec);
/** v7: link from a pronunciation / pitch note to its minimal-pair drill (#/sounds/<contrast>). */
const soundLink = (cid) => (cid && activeLang() !== 'ko' ? html`<a class="snd-link" href="#/sounds/${cid}" data-sound-link="${cid}">Practise this sound →</a>` : '');

function seekBtn(t, label = ts(t), cls = 'ts-btn') {
  return html`<button class="${cls}" data-seek="${Number(t) || 0}" aria-label="Play from ${ts(t)}">${raw(icons.play)}<span>${label}</span></button>`;
}
function snippetBtn(t) {
  return html`<button class="snip-btn" data-snip="${Number(t) || 0}" aria-label="Replay this moment at ${ts(t)}">${raw(icons.play)}<span>${ts(t)}</span></button>`;
}

const diffView = diffRows; // v7: readable chunks (js/feedback.js chunkDiff)

const PUNCT_ONLY = /^[\s、。，．,.!?！？「」『』（）()・…〜~]*$/u;
const tail = (s, n) => { const a = Array.from(s || ''); let t = a.slice(-n).join(''); const k = Math.max(t.lastIndexOf('。'), t.lastIndexOf('、')); return k >= 0 ? t.slice(k + 1) : t; };
const head = (s, n) => { const t = Array.from(s || '').slice(0, n).join(''); const k = t.search(/[。、]/u); return k >= 0 ? t.slice(0, k + 1) : t; };

/** v7: whole entry "You said" vs "Natural version", diffed into tappable chunks mapped back to corrections. */
export function compareModel(a) {
  if (!a?.transcript?.length || !String(a.naturalRewrite || '').trim()) return null;
  const said = a.transcript.map((t) => t.text).join('');
  const segs = attachCorrections(chunkDiff(said, a.naturalRewrite), correctionSpans(a.transcript, a.corrections), a.corrections);
  const changes = [];
  segs.forEach((s, j) => {
    if (s.type !== 'change') return;
    s.punct = PUNCT_ONLY.test(s.from + s.to);
    if (s.punct) return;
    const left = segs[j - 1]?.type === 'same' ? tail(segs[j - 1].text, 10) : '';
    const right = segs[j + 1]?.type === 'same' ? head(segs[j + 1].text, 10) : '';
    s.n = changes.length;
    s.window = { original: left + s.from + right, corrected: left + s.to + right };
    changes.push(s);
  });
  return { segs, changes };
}

function moraPattern(s) {
  const m = String(s || '').match(/[HL]{1,12}/);
  const rest = String(s || '').replace(/[HL]{1,12}/, '').replace(/^[\s(（,:-]+|[\s)）]+$/g, '').trim();
  if (!m) return html`<span class="pattern-text">${s}</span>`;
  // v8: screen readers hear "low-high-high-high (heiban)"; the eye gets bars + 低高高高; ♪ plays the melody
  const d = describePitch(s);
  return html`<span class="mora" role="img" aria-label="${d.label}">${[...m[0]].map((c) => html`<i class="${c === 'H' ? 'hi' : 'lo'}"></i>`)}</span><span class="mora-kanji" lang="ja" aria-hidden="true">${d.kanji}</span>${rest ? html`<span class="pattern-text">${rest}</span>` : ''}<button type="button" class="mora-play" data-melody="${d.pattern}" aria-label="Play the melody: ${d.words}">♪</button>`;
}

function scoreBars(scores, { showPitch = false } = {}) {
  // v8: pitch-accent scores are hidden by default (unreliable from a phone recording) and left out of "overall"
  const shown = SCORE_LABELS.filter(([k]) => showPitch || k !== 'pitchAccent');
  const avg = averageScore(showPitch ? scores : Object.fromEntries(Object.entries(scores || {}).filter(([k]) => k !== 'pitchAccent')));
  return html`<div class="scores">
    <div class="score-overall"><span class="score-big">${avg ?? '—'}</span><span class="muted">overall</span></div>
    <ul class="score-bars">${shown.map(([k, en, ja]) => {
      const v = Math.max(0, Math.min(100, Math.round(Number(scores?.[k]) || 0)));
      return html`<li><span class="score-name">${en} <span lang="ja" class="muted">${ja}</span></span>
        <span class="bar" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}" aria-label="${en}"><span style="width:${v}%"></span></span>
        <span class="score-val">${v}</span></li>`;
    })}</ul></div>${showPitch ? '' : html`<p class="small muted score-note">Scores are AI estimates — one entry can swing ±10. Trends shows the smoothed picture.</p>`}`;
}

/** v8: "AI guess" label + confidence + "This is wrong" on a pronunciation / pitch note. */
function aiGuess(kind, p) {
  const conf = noteConfidence(kind, p);
  return html`<p class="ai-guess small"><span class="ai-guess-tag conf-${conf}" title="Gemini judged this from your recording — it can be wrong">AI guess · ${conf} confidence</span>
    <button type="button" class="link-btn small" data-noteflag="${noteKey(kind, p)}">This is wrong</button></p>`;
}

/** v8: a sentence with the wrong parts highlighted (try it first). marks: [{ text, n }] (n shown when > 1 mark). */
function markWrong(sentence, marks) {
  const s = String(sentence || '');
  const ranges = [];
  for (const m of marks) {
    const o = String(m.text || '');
    let k = o ? s.indexOf(o) : -1;
    while (k >= 0 && ranges.some((r) => k < r.end && r.start < k + o.length)) k = s.indexOf(o, k + 1);
    if (k >= 0) ranges.push({ start: k, end: k + o.length, n: m.n });
  }
  ranges.sort((x, y) => x.start - y.start);
  const many = marks.length > 1;
  const out = [];
  let pos = 0;
  for (const r of ranges) {
    out.push(html`${s.slice(pos, r.start)}<mark class="tf-mark">${s.slice(r.start, r.end)}${many ? html`<sup class="tf-n">${r.n}</sup>` : ''}</mark>`);
    pos = r.end;
  }
  out.push(html`${s.slice(pos)}`);
  return out;
}
const TF_ICON = { right: '✓', close: '△', wrong: '✗' };
const TF_LABEL = { right: 'You fixed it yourself', close: 'Nearly — here’s the full fix', wrong: 'Not yet — here’s the fix' };

function describeRate(r) {
  if (!(r > 0)) return '';
  if (r < 3.5) return 'slow and careful';
  if (r < 5.5) return 'steady learner pace';
  if (r < 7.5) return 'fairly natural';
  return 'fast';
}

function fluencyStats(m, analysis) {
  if (!m) return '';
  const ratio = Math.round((m.speechRatio || 0) * 100);
  const trend = m.volume?.trendDbPerMin || 0;
  const rows = [
    ['Speaking time', `${ts(m.speechSec)} of ${ts(m.durationSec)}`, `${ratio}% of the recording was speech`],
    ['Overall pace', `${round(m.syllableRate, 1)} syll/s`, `${describeRate(m.syllableRate)} (rough estimate; relaxed native speech is often 6–8)`],
    ['Speed while talking', `${round(m.articulationRate, 1)} syll/s`, 'pace excluding pauses'],
    ['Pauses', `${m.pauses?.length || 0}`, `average ${round(m.meanPauseSec, 1)}s`],
    ['Long pauses (>1.2s)', `${m.longPauses?.length || 0}`, (m.longPauses?.length || 0) > 3 ? 'try bridging with そうですね… or ええと less often' : 'good flow'],
    ['Pitch range', `${round(m.pitch?.rangeSemitones, 1)} st`, (m.pitch?.rangeSemitones || 0) < 4 ? 'quite flat — let your voice rise and fall more' : 'lively, expressive range'],
    ['Volume', `${round(m.volume?.meanDb, 0)} dB`, trend < -1.5 ? 'fading towards the end — keep your energy up' : trend > 1.5 ? 'getting louder as you warm up' : 'steady'],
    ['Hesitation', `${Math.round(m.hesitationScore || 0)}/100`, 'lower is smoother'],
    ['Confidence', `${Math.round(m.confidenceScore || 0)}/100`, 'steady volume, pauses and pitch variety'],
  ];
  if (analysis?.fluency) rows.splice(5, 0, ['Fillers (ええと, あの…)', `${analysis.fluency.fillerCount ?? analysis.fluency.fillers?.length ?? 0}`, '']);
  return html`<dl class="stats">${rows.map(([k, v, d]) => html`<div class="stat"><dt>${k}</dt><dd><b>${v}</b>${d ? html`<span class="muted"> · ${d}</span>` : ''}</dd></div>`)}</dl>`;
}

const T_KIND = { grammar: 'Grammar', word: 'Word', expression: 'Expression', correction: 'Say it right' };

/** v7: "2 fix first · 1 small slip · 1 style" above the corrections. */
function sevSummary(corrections) {
  const list = Array.isArray(corrections) ? corrections : [];
  if (!list.length) return '';
  const n = { major: 0, minor: 0, style: 0 };
  for (const c of list) n[inferSeverity(c)]++;
  return html`<p class="sev-summary small">${['major', 'minor', 'style'].filter((k) => n[k]).map((k) => html`<span class="sev-count">${severityTag(k)} ×${n[k]}</span>`)}
    ${n.major ? html`<span class="muted">· start with the “${SEVERITY_LABEL.major[0]}” ones</span>` : ''}</p>`;
}

/** "Use this today" result for this entry + new targets suggested from it. */
function targetSection(entry, a, app) {
  if (!a) return '';
  const tc = a.targetCheck;
  const t = entry.target;
  let check = '';
  if (t && tc) {
    const live = app.targets().find((x) => x.id === t.id);
    const done = live?.correctDates?.length || 0;
    const verdict = tc.used && tc.correct ? ['ok', '✓ Used correctly']
      : tc.used ? ['warn', '△ Used, but not quite right'] : ['miss', '— Not used this time'];
    check = html`<div class="tcheck tcheck-${verdict[0]}">
      <p class="tcheck-head"><span class="label">今日の目標</span> <b lang="ja">${t.ja}</b>${t.meaning ? html` <span class="muted small">${t.meaning}</span>` : ''}</p>
      <p class="tcheck-verdict"><b>${verdict[1]}</b>${tc.used && tc.quote ? html` ${seekBtn(tc.time)} <span lang="ja">「${tc.quote}」</span>` : ''}</p>
      ${tc.feedback ? html`<p>${tc.feedback}</p>` : ''}
      ${live ? html`<p class="small muted">${live.status === 'mastered' ? `🎉 Mastered — used correctly on ${T_MASTER} different days.` : `${done}/${T_MASTER} days used correctly.`}</p>` : ''}
    </div>`;
  }
  const next = Array.isArray(a.nextTargets) ? a.nextTargets : [];
  const nextList = next.length ? html`<div class="tnext"><span class="label">Coming up in “Use this today”</span>
    <ul>${next.map((n) => html`<li><b lang="ja">${n.ja}</b> <span class="tkind">${T_KIND[n.kind] || ''}</span>${n.meaning ? html` — ${n.meaning}` : ''}${n.why ? html`<br><span class="small muted">${n.why}</span>` : ''}</li>`)}</ul></div>` : '';
  if (!check && !nextList) return '';
  return html`<section class="card target-result"><h2 class="card-title">Practice target <span lang="ja" class="muted">目標</span></h2>${check}${nextList}</section>`;
}

export async function render(root, app, id) {
  let entry = app.getEntry(id) || (await app.db.getEntry(id));
  if (!entry) {
    root.innerHTML = String(html`<header class="page-head"><a class="back-btn" href="#/calendar" aria-label="Back">${raw(icons.back)}</a><h1>Entry not found</h1></header>
      <div class="card"><p>This entry doesn’t exist (it may have been deleted).</p></div>`);
    return;
  }
  const offs = [];
  let audioUrl = null, chart = null, stopAt = null;
  // "Say it again" controls (kept alive across repaints).
  const repeats = createRepeatHost(app, { style: 'clear and natural, like a friendly Japanese teacher', context: 'entry' });
  let rewriteOpen = false;
  // v7: "Ask why?" tutor (threads stored on entry.tutor) + selected change in the compare view
  const tutor = createTutorHost(app, { kind: 'entry', id: entry.id });
  let selChange = -1;
  const corrCtx = (c, sentence) => ({ original: c.original, corrected: c.corrected, explanation: c.explanation, type: c.type,
    severity: inferSeverity(c), sentence, source: 'entry' });
  const corrFoot = (c, sentence) => html`<div class="fb-foot">${severityTag(inferSeverity(c))}${raw(tutor.button(corrCtx(c, sentence)))}</div>`;
  function compareSection(a) {
    const m = compareModel(a);
    if (!m || !m.changes.length) return '';
    const { segs, changes } = m;
    if (selChange >= changes.length) selChange = -1;
    const chg = (s, side) => {
      const text = side === 'a' ? s.from : s.to;
      if (s.punct) return text ? (side === 'a' ? html`<del class="chg-punct">${text}</del>` : html`<ins class="chg-punct">${text}</ins>`) : '';
      const on = s.n === selChange;
      const label = `Change ${s.n + 1}: ${s.from || '(nothing)'} → ${s.to || '(dropped)'}`;
      if (!text) return side === 'a' ? html`<button type="button" class="chg chg-gap chg-${s.kind} ${on ? 'on' : ''}" data-chg="${s.n}" aria-pressed="${on}" aria-label="${label}">‸</button>` : '';
      const inner = side === 'a' ? html`<del>${text}</del>` : html`<ins>${text}</ins>`;
      return html`<button type="button" class="chg chg-${s.kind} ${on ? 'on' : ''}" data-chg="${s.n}" aria-pressed="${on}" aria-label="${label}">${inner}</button>`;
    };
    const col = (side) => segs.map((s) => (s.type === 'same' ? html`<span>${s.text}</span>` : chg(s, side)));
    const nFix = changes.filter((c) => c.kind === 'fix').length, nFill = changes.filter((c) => c.kind === 'filler').length;
    const sel = selChange >= 0 ? changes[selChange] : null;
    let detail = html`<p class="small muted cmp-hint">Tap a highlighted part to see why it changed.</p>`;
    if (sel) {
      const c = sel.ci >= 0 ? a.corrections[sel.ci] : null;
      const sentence = c ? a.transcript[c.sentenceIndex]?.text : '';
      detail = html`<div class="cmp-detail" role="region" aria-label="About this change">
        <div class="cmp-nav"><button type="button" class="mini-btn" data-chgstep="-1" aria-label="Previous change" ${selChange <= 0 ? 'disabled' : ''}>‹</button>
          <span class="small muted">${selChange + 1} / ${changes.length}</span>
          <button type="button" class="mini-btn" data-chgstep="1" aria-label="Next change" ${selChange >= changes.length - 1 ? 'disabled' : ''}>›</button>
          <button type="button" class="mini-btn cmp-close" data-chgclose aria-label="Close">${raw(icons.close)}</button></div>
        <p class="cmp-change" lang="ja">${sel.from ? html`<del>${sel.from}</del>` : html`<span class="muted small">(added)</span>`} → ${sel.to ? html`<ins>${sel.to}</ins>` : html`<span class="muted small">(dropped)</span>`}</p>
        ${c ? html`<p class="explain"><span class="tag tag-${c.type}">${TYPE_LABEL[c.type] || c.type}</span> ${c.explanation}</p>${corrFoot(c, sentence)}`
          : sel.kind === 'filler' ? html`<p class="explain">${severityTag('filler')} ${SEVERITY_LABEL.filler[1]}. Fillers are normal when you speak; fewer of them sounds more fluent.</p>`
          : html`<p class="explain">${severityTag('style')} The natural version says this part differently. Yours may be fine too — ask if you’re not sure.</p>
            <div class="fb-foot">${raw(tutor.button({ original: sel.window.original, corrected: sel.window.corrected,
              explanation: 'The natural rewrite phrases this part differently (not marked as an error).', type: 'word_choice', severity: 'style', source: 'entry' }))}</div>`}
      </div>`;
    }
    return html`<section class="card cmp-card"><h2 class="card-title">You said vs natural <span lang="ja" class="muted">比べてみよう</span></h2>
      <p class="small muted">${changes.length} change${changes.length === 1 ? '' : 's'}${nFix ? html` · <b>${nFix}</b> from corrections` : ''}${nFill ? ` · ${nFill} filler${nFill === 1 ? '' : 's'}` : ''}</p>
      <div class="cmp-cols">
        <div class="cmp-col cmp-said"><p class="label">You said</p><p lang="ja" class="cmp-text">${col('a')}</p></div>
        <div class="cmp-col cmp-nat"><p class="label">Natural version</p><p lang="ja" class="cmp-text">${col('b')}</p></div>
      </div>
      <div data-cmpdetail>${detail}</div>
    </section>`;
  }
  // v8 Pedagogy: try it first (self-correction before the fix is shown), narrow focus, AI-note flags
  const sfDraft = {}, sfErr = {}, sfSelf = {};
  let sfBusy = null, sfCtrl = null, sfAuto = 0, showNarrowHidden = false, prefsOpen = false;
  const showFlagged = { pron: false, pitch: false };
  app.loadAudio?.().catch(() => {}); // the recorder must be ready inside the tap (iOS)
  const focusFor = () => focusKeys(entry.target?.ja);
  /** Which corrections are flagged / hidden (narrow) and which go to try-first. */
  function plan(a) {
    const prefs = feedbackPrefs(app.settings);
    const nar = narrowCorrections(a.corrections, { narrow: prefs.narrow, keys: focusFor() });
    const shown = new Set(nar.shown);
    const active = tryFirstActive(entry, app.settings);
    const tf = active ? selectTryFirst(a.corrections).filter((ci) => shown.has(ci)) : [];
    const sum = selfFixSummary(entry, tf);
    return { prefs, shown, hidden: nar.hidden, tf: new Set(tf), sum, pending: new Set(active ? sum.pending : []) };
  }
  /** もう一回: once the fixes have been seen, tell the whole story again (js/views/retell.js). */
  function retellCard() {
    if (!retellReady(entry)) return '';
    const last = (entry.retells || []).at(-1);
    return html`<section class="card nudge" data-retell><p><b>${last ? (last.checkedAt ? summariseTake(last).line : 'Your new take is saved') : 'Now tell it again'}</b>${last ? '' : ' — the whole story, from a few cue words. You’ll see which fixes landed.'}</p>
      <a class="btn btn-primary" href="#/retell/${encodeURIComponent(entry.id)}">${last ? 'See your takes' : 'Tell it again (≈3 min)'}</a></section>`;
  }
  const repeatSlot = (c) => (c?.corrected && String(c.corrected).trim()
    ? raw(repeats.slot(`c:${(entry.analysis?.corrections || []).indexOf(c)}:${c.corrected}`, { ja: c.corrected })) : '');
  function rewritePractice(text) {
    const sents = splitSentences(text).slice(0, 20);
    if (!sents.length) return '';
    return html`<details class="rpt-group" data-rptgroup ${rewriteOpen ? 'open' : ''}>
      <summary><span>Practise saying it</span> <span class="muted small">${sents.length} sentence${sents.length === 1 ? '' : 's'} · listen, then say each one</span></summary>
      <ol class="rpt-sents">${sents.map((ja, i) => html`<li><p lang="ja" class="rpt-sent">${ja}</p>${raw(repeats.slot(`r:${i}:${ja}`, { ja }))}</li>`)}</ol>
    </details>`;
  }

  /** One correction, shown in full (with the try-first verdict when there was one). */
  function corrHtml(c, ci, sentence) {
    const rec = entry.selfFix?.items?.[selfFixKey(c)];
    const v = rec?.verdict;
    const last = rec?.tries?.[rec.tries.length - 1];
    return html`<div class="correction corr-${inferSeverity(c)} ${v ? `tf-done tf-${v}` : ''}" data-ci="${ci}">
      ${v ? html`<p class="tf-verdict tf-${v}"><b>${TF_ICON[v]} ${rec.firstVerdict === 'right' && v === 'right' ? TF_LABEL.right : TF_LABEL[v]}</b>
        ${last?.heard || last?.attempt ? html`<br><span class="small">You ${last.mode === 'voice' ? 'said' : last.mode === 'skip' ? 'skipped' : 'typed'}${last.mode === 'skip' ? '' : html`: <span lang="ja">「${last.heard || last.attempt}」</span>`}</span>` : ''}
        ${rec.note ? html`<br><span class="small muted">${rec.note}</span>` : ''}${v !== 'right' ? html`<br><span class="small muted">Added to your review cards.</span>` : ''}</p>` : ''}
      ${diffView(c.original, c.corrected)}
      <p class="explain"><span class="tag tag-${c.type}">${TYPE_LABEL[c.type] || c.type}</span> ${c.explanation}</p>${corrFoot(c, sentence)}${repeatSlot(c)}</div>`;
  }
  /** "Can you fix this one?" — fix hidden until the learner has a go. */
  function tryHtml(c, ci, n, many) {
    const busy = sfBusy?.ci === ci ? sfBusy.phase : '';
    const hasKey = !!app.settings.apiKey;
    const self = sfSelf[ci];
    if (self != null) {
      return html`<div class="correction tf-item tf-self" data-tf="${ci}">
        <p class="tf-q"><b>Compare with the fix</b> <span class="small muted">(no AI check ${hasKey ? 'right now' : 'without an API key'})</span></p>
        <p class="small">You wrote: <span lang="ja">「${self}」</span></p>
        ${diffView(c.original, c.corrected)}
        <p class="tf-q small"><b>Did you get it?</b></p>
        <div class="btn-row"><button class="btn btn-primary btn-small" data-tfself="right" data-ci="${ci}">✓ Yes, I had it</button>
          <button class="btn btn-secondary btn-small" data-tfself="close" data-ci="${ci}">△ Partly</button>
          <button class="btn btn-ghost btn-small" data-tfself="wrong" data-ci="${ci}">✗ No</button></div></div>`;
    }
    return html`<div class="correction tf-item corr-${inferSeverity(c)}" data-tf="${ci}">
      <p class="tf-q"><b>Can you fix this one?</b>${many ? html` <span class="tf-n-label">${n}</span>` : ''} <span class="tag tag-${c.type}">${TYPE_LABEL[c.type] || c.type}</span> ${severityTag(inferSeverity(c))}</p>
      <p class="small muted">Look at the highlighted part. Say or type the sentence again, fixed — then you’ll see the answer.</p>
      <div class="tf-row">
        <input class="tf-input" type="text" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" data-tfinput="${ci}" value="${sfDraft[ci] || ''}"
          placeholder="Type it fixed (or just the fixed part)" aria-label="Your fixed version" ${busy ? 'disabled' : ''}>
        <button type="button" class="btn btn-primary btn-small" data-tfcheck="${ci}" ${busy ? 'disabled' : ''}>Check</button>
        ${hasKey ? html`<button type="button" class="btn btn-secondary btn-small tf-mic ${busy === 'recording' ? 'rec' : ''}" data-tfrec="${ci}" ${busy && busy !== 'recording' ? 'disabled' : ''}
          aria-label="${busy === 'recording' ? 'Done — check what I said' : 'Say it fixed'}">${busy === 'recording' ? '■ Done' : '🎙 Say it'}</button>` : ''}
      </div>
      ${busy === 'starting' ? html`<p class="small muted tf-status" role="status">Opening the mic…</p>`
        : busy === 'recording' ? html`<p class="small tf-status tf-live" role="status">Recording… say the whole sentence, fixed, then tap Done.</p>`
        : busy === 'checking' ? html`<p class="small muted tf-status" role="status"><span class="spinner tiny" aria-hidden="true"></span> Checking…</p>` : ''}
      ${sfErr[ci] ? html`<p class="small error-text tf-err" role="alert">${sfErr[ci]}</p>` : ''}
      <button type="button" class="link-btn small tf-giveup" data-tfgiveup="${ci}" ${busy ? 'disabled' : ''}>Show me the fix</button>
    </div>`;
  }
  function transcriptSection(a, P) {
    const corrs = a.corrections || [];
    const pendingList = [...P.pending];
    const many = pendingList.length > 1;
    const numOf = (ci) => pendingList.indexOf(ci) + 1;
    const hiddenSet = new Set(P.hidden);
    const visible = (ci) => !hiddenSet.has(ci) || showNarrowHidden;
    const head = P.tf.size ? html`<div class="tf-head" data-tfhead>
        <p><b>Try it first</b> · ${P.sum.done} of ${P.sum.total} done${P.sum.right ? html` · <span class="ok-text">${P.sum.right} fixed yourself</span>` : ''}</p>
        ${P.pending.size ? html`<button type="button" class="link-btn small" data-tfreveal>Show all fixes</button>` : ''}</div>` : '';
    const narrowNote = P.hidden.length ? html`<p class="small muted narrow-note" data-narrownote>Focus mode: ${P.hidden.length} smaller note${P.hidden.length === 1 ? '' : 's'} ${showNarrowHidden ? 'shown' : 'hidden'}.
        <button type="button" class="link-btn small" data-narrowtoggle>${showNarrowHidden ? 'Hide them' : 'Show them'}</button></p>` : '';
    const item = (c, ci, sentence) => {
      if (!visible(ci)) return '';
      return P.pending.has(ci) ? tryHtml(c, ci, numOf(ci), many) : corrHtml(c, ci, sentence);
    };
    const orphan = corrs.map((c, ci) => ({ c, ci })).filter(({ c }) => !(Number(c.sentenceIndex) >= 0 && Number(c.sentenceIndex) < a.transcript.length));
    return html`<section class="card" data-transcript>
      <h2 class="card-title">Transcript & corrections <span lang="ja" class="muted">書き起こし</span></h2>
      ${P.pending.size ? '' : sevSummary(corrs.filter((_, ci) => visible(ci)))}
      ${head}${narrowNote}
      <ol class="transcript">${a.transcript.map((st, i) => {
        const cs = corrs.map((c, ci) => ({ c, ci })).filter(({ c }) => Number(c.sentenceIndex) === i);
        const marks = cs.filter(({ ci }) => P.pending.has(ci) && visible(ci)).map(({ c, ci }) => ({ text: c.original, n: numOf(ci) }));
        return html`<li class="sentence">${seekBtn(st.start)}<div class="sentence-body"><p lang="ja" class="sentence-text">${marks.length ? markWrong(st.text, marks) : st.text}</p>
          ${cs.map(({ c, ci }) => item(c, ci, st.text))}
        </div></li>`;
      })}</ol>
      ${orphan.length ? html`<div class="orphans">${orphan.map(({ c, ci }) => item(c, ci, ''))}</div>` : ''}
      ${prefsPanel(app, { show: ['tryFirst', 'narrow', 'pitch'], open: prefsOpen })}
    </section>`;
  }
  /** Repaint just the transcript card (keeps the audio, chart and repeat controls). */
  function paintTranscript() {
    const card = root.querySelector('[data-transcript]');
    if (!card || !entry.analysis) { paint(); return; }
    const restore = captureFocus(root);
    const tmp = document.createElement('div');
    tmp.innerHTML = String(transcriptSection(entry.analysis, plan(entry.analysis)));
    const next = tmp.firstElementChild;
    if (next) card.replaceWith(next);
    restore();
    repeats.sync(root);
  }

  // ---------- try it first: checking ----------
  const corrAt = (ci) => entry.analysis?.corrections?.[ci];
  const sentenceOf = (c) => entry.analysis?.transcript?.[Number(c?.sentenceIndex)]?.text || '';
  async function applyVerdict(ci, v) {
    const c = corrAt(ci);
    if (!c) return;
    sfBusy = null; delete sfErr[ci]; delete sfDraft[ci]; delete sfSelf[ci];
    SFX?.play(v.verdict === 'right' ? 'correct' : v.verdict === 'close' ? 'close' : 'wrong', { app });
    const prevFirst = entry.selfFix?.items?.[selfFixKey(c)]?.firstVerdict;
    const selfFix = recordSelfFix(entry.selfFix, c, v);
    try { if (v.verdict !== 'right' && prevFirst == null) await addFixCard(app, entry, c); } catch (e) { console.warn('self-fix card failed', e); }
    const next = await app.patchEntry(entry.id, { selfFix }); // emits 'entry' → repaint
    if (next) entry = next; else paint();
  }
  async function aiCheck(ci, attempt) {
    const c = corrAt(ci);
    sfBusy = { ci, phase: 'checking' }; delete sfErr[ci]; paintTranscript();
    try {
      const Pm = await app.loadPractice();
      const r = await Pm.checkSelfFix({
        apiKey: app.settings.apiKey, model: app.settings.model, level: app.settings.level || 'N3',
        sentence: sentenceOf(c), original: c.original, corrected: c.corrected, explanation: c.explanation, type: c.type, attempt,
      });
      if (!alive) return;
      await applyVerdict(ci, { verdict: r.verdict, attempt: attempt.text || '', heard: r.heard, note: r.note, mode: attempt.wavBlob ? 'voice' : 'text' });
    } catch (e) {
      if (!alive) return;
      sfBusy = null;
      sfErr[ci] = app.friendlyAIError ? app.friendlyAIError(e) : String(e?.message || e);
      if (!attempt.wavBlob && attempt.text) { sfSelf[ci] = attempt.text; } // still let them compare by themselves
      paintTranscript();
    }
  }
  async function checkTyped(ci) {
    const c = corrAt(ci);
    const attempt = String(sfDraft[ci] || '').trim();
    if (!c) return;
    if (!attempt) { sfErr[ci] = 'Type your fixed version first (or tap Say it).'; paintTranscript(); return; }
    const local = localSelfFix({ original: c.original, corrected: c.corrected, sentence: sentenceOf(c), attempt });
    if (local) {
      await applyVerdict(ci, { verdict: local, attempt, mode: 'text',
        note: local === 'right' ? 'Exactly the fix.' : 'That’s the same as what you said the first time.' });
      return;
    }
    if (!app.settings.apiKey || !app.online) { sfSelf[ci] = attempt; delete sfErr[ci]; paintTranscript(); return; }
    await aiCheck(ci, { text: attempt });
  }
  function stopSfRec(cancel = false) {
    clearTimeout(sfAuto); sfAuto = 0;
    const c = sfCtrl; sfCtrl = null;
    if (!c) return null;
    if (cancel) { try { c.cancel(); } catch { /* */ } return null; }
    return c.stop();
  }
  function startSfRec(ci) {
    if (sfCtrl || sfBusy) return;
    if (app.isRecording) { sfErr[ci] = 'Stop the other recording first.'; paintTranscript(); return; }
    const audio = app.audio;
    if (!audio) { sfErr[ci] = 'Loading the recorder… tap Say it again in a second.'; paintTranscript(); app.loadAudio?.().catch(() => {}); return; }
    if (!audio.isRecordingSupported?.()) { sfErr[ci] = 'Recording isn’t supported in this browser — type it instead.'; paintTranscript(); return; }
    stopAllRepeats();
    const el = root.querySelector('[data-audio]'); if (el && !el.paused) el.pause();
    sfBusy = { ci, phase: 'starting' }; delete sfErr[ci]; paintTranscript();
    let p;
    try { p = audio.startRecording({}); } catch (e) { p = Promise.reject(e); } // synchronous in the tap (iOS)
    p.then((ctl) => {
      if (!alive || sfBusy?.ci !== ci) { try { ctl.cancel(); } catch { /* */ } return; }
      sfCtrl = ctl; sfBusy = { ci, phase: 'recording' }; paintTranscript();
      sfAuto = setTimeout(() => { if (sfCtrl === ctl) finishSfRec(ci); }, 20000);
    }).catch((e) => {
      if (!alive) return;
      sfBusy = null; sfErr[ci] = e?.code === 'denied' || e?.name === 'NotAllowedError' ? 'Microphone permission is off — allow it, or type your answer.' : 'Couldn’t start the microphone — type your answer instead.';
      paintTranscript();
    });
  }
  async function finishSfRec(ci) {
    const pr = stopSfRec();
    if (!pr) return;
    sfBusy = { ci, phase: 'checking' }; paintTranscript();
    let rec;
    try { rec = await pr; } catch { sfBusy = null; sfErr[ci] = 'Recording failed — try again or type it.'; paintTranscript(); return; }
    if (!alive) return;
    if (!rec?.blob?.size || (rec.durationSec || 0) < 0.6) { sfBusy = null; sfErr[ci] = 'Too short — say the whole sentence, then tap Done.'; paintTranscript(); return; }
    let wav = rec.blob, dur = rec.durationSec;
    try {
      const pcm = await app.audio.blobToMonoPCM(rec.blob, 16000);
      wav = app.audio.encodeWav(pcm.samples, pcm.sampleRate);
      dur = pcm.samples.length / pcm.sampleRate || dur;
    } catch { sfBusy = null; sfErr[ci] = 'Couldn’t read that recording on this device — type it instead.'; paintTranscript(); return; }
    await aiCheck(ci, { wavBlob: wav, durationSec: dur });
  }

  function body() {
    const a = entry.analysis, m = entry.metrics;
    const minSec = Number(app.settings.minSeconds) || 60;
    const hasKey = !!app.settings.apiKey;
    // Only a request that is actually running counts as busy. A stored 'analyzing' status with
    // nothing in flight means the app was closed/reloaded mid-request.
    const busy = app.inFlight.has(entry.id);
    let status = '';
    if (busy) {
      status = html`<div class="card status-card"><div class="spinner" aria-hidden="true"></div><div><p><b>Analyzing…</b> <span data-elapsed></span></p>
        <p class="small muted" data-progress>Gemini is listening to your entry. This usually takes 20–60 seconds.</p>
        <button class="btn btn-secondary" data-cancel>Cancel</button></div></div>`;
    } else if (!a && entry.status === 'analyzing') {
      status = html`<div class="card nudge" role="alert"><p><b>Analysis was interrupted</b> (the app was closed or reloaded while waiting for Gemini).</p><button class="btn btn-primary" data-reanalyze>Try again</button></div>`;
    } else if (!a && !hasKey) {
      status = html`<div class="card nudge"><p><b>Saved, no feedback yet.</b> Add a free Gemini API key to get corrections, a natural rewrite and pronunciation tips.</p>
        <a class="btn btn-primary" href="#/settings">Add API key</a></div>`;
    } else if (!a && entry.status === 'error') {
      status = html`<div class="card error-card" role="alert"><p>${entry.error || 'Analysis failed.'}</p><button class="btn btn-primary" data-reanalyze>Try again</button></div>`;
    } else if (!a) {
      status = html`<div class="card nudge"><p>Not analyzed yet${app.online ? '' : ' (you’re offline)'}.</p><button class="btn btn-primary" data-reanalyze ${app.online ? '' : 'disabled'}>Analyze now</button></div>`;
    }

    const P = a ? plan(a) : null;
    const transcript = a?.transcript?.length ? transcriptSection(a, P) : '';

    const rewrite = a && (a.naturalRewrite || a.translation) ? html`<section class="card">
      <details open><summary class="card-title">Natural version <span lang="ja" class="muted">自然な言い方</span></summary>
        <p lang="ja" class="rewrite">${a.naturalRewrite}</p>${rewritePractice(a.naturalRewrite)}</details>
      <details><summary class="card-title">English translation</summary><p class="translation">${a.translation}</p></details>
    </section>` : '';

    // v7: ranked — sounds that can change the word, and sounds that came up more than once, first; top 3 shown.
    const flags = entry.noteFlags || {};
    const pronSplit = splitFlagged('pron', a?.pronunciation, flags);
    const pitchSplit = splitFlagged('pitch', a?.pitchAccent, flags);
    const flaggedNote = (kind, list) => (list.length ? html`<div class="flagged-notes small"><button type="button" class="link-btn small" data-showflagged="${kind}">${showFlagged[kind] ? 'Hide' : 'Show'} ${list.length} note${list.length === 1 ? '' : 's'} you marked wrong</button>
      ${showFlagged[kind] ? html`<ul class="notes flagged-list">${list.map((p) => html`<li class="note muted"><b lang="ja">${p.word}</b> — ${kind === 'pitch' ? `${p.expected} / ${p.heard}` : p.issue} <button type="button" class="link-btn small" data-noteunflag="${noteKey(kind, p)}">Undo</button></li>`)}</ul>` : ''}</div>` : '');
    const ranked = rankPronunciation(pronSplit.kept);
    const pronLi = (p) => html`<li class="note pron-note"><span class="pron-rank" aria-label="Priority ${p.rank}">${p.rank}</span>${snippetBtn(p.time)}<div>
        <p><b lang="ja">${p.word}</b>${p.reading ? html` <span lang="ja" class="muted">（${p.reading}）</span>` : ''} <span class="tag">${PRON_LABEL[p.category] || p.category}</span>${p.repeats > 1 ? html` <span class="small muted">×${p.repeats} in this entry</span>` : ''}</p>
        <p>${p.issue}</p>${p.tip ? html`<p class="tip">Tip: ${p.tip}</p>` : ''}${p.rank <= 3 && p.why ? html`<p class="small muted pron-why">Why it matters: ${p.why}</p>` : ''}${soundLink(contrastForNote(p))}${aiGuess('pron', p)}</div></li>`;
    const pron = ranked.length || pronSplit.flagged.length ? html`<section class="card"><h2 class="card-title">Pronunciation <span lang="ja" class="muted">発音</span></h2>
      ${ranked.length > 1 ? html`<p class="small muted">Most important first.</p>` : ''}
      <ol class="notes pron-ranked">${ranked.slice(0, 3).map(pronLi)}</ol>
      ${ranked.length > 3 ? html`<details class="pron-more"><summary class="small">${ranked.length - 3} more note${ranked.length - 3 === 1 ? '' : 's'}</summary><ol class="notes pron-ranked">${ranked.slice(3).map(pronLi)}</ol></details>` : ''}
      ${flaggedNote('pron', pronSplit.flagged)}
      </section>` : '';

    const pitch = pitchSplit.kept.length || pitchSplit.flagged.length ? html`<section class="card"><h2 class="card-title">Pitch accent <span lang="ja" class="muted">アクセント</span></h2>
      <p class="small muted">Judging pitch accent from a phone recording is hard — treat these as hints and trust your ears (and a teacher).</p>
      <ul class="notes">${pitchSplit.kept.map((p) => html`<li class="note">${snippetBtn(p.time)}<div>
        <p><b lang="ja">${p.word}</b>${p.reading ? html` <span lang="ja" class="muted">（${p.reading}）</span>` : ''}</p>
        <div class="patterns"><span class="pat"><span class="pat-label">expected</span>${moraPattern(p.expected)}</span>
          <span class="pat"><span class="pat-label">you said</span>${moraPattern(p.heard)}</span></div>
        ${p.tip ? html`<p class="tip">${p.tip}</p>` : ''}${soundLink('pitch')}${aiGuess('pitch', p)}</div></li>`)}</ul>${flaggedNote('pitch', pitchSplit.flagged)}</section>` : '';

    const fillers = a?.fluency?.fillers?.length ? html`<div class="fillers"><span class="muted">Fillers:</span> ${a.fluency.fillers.map((f) => html`<button class="chip" data-snip="${Number(f.time) || 0}"><span lang="ja">${f.text}</span> <small>${ts(f.time)}</small></button>`)}</div>` : '';

    return html`
    <header class="page-head">
      <a class="back-btn" href="#/calendar" data-back aria-label="Back">${raw(icons.back)}</a>
      <div class="grow">
        <p class="eyebrow">${formatTime(entry.createdAt)} · ${entry.typed ? `${entry.chars || 0} characters` : formatDuration(entry.durationSec)} ${isQualifying(entry, minSec) ? '· counts ✓' : entry.typed ? `· under ${entry.minChars || 60} characters` : `· under ${formatDuration(minSec)}`}</p>
        <h1 lang="ja">${formatDateJa(entry.date)}</h1>
      </div>
      ${statusPill(entry)}
    </header>
    ${entry.prompt ? html`<p class="entry-prompt"><span lang="ja">${entry.prompt.ja}</span><br><span class="muted">${entry.prompt.en}</span></p>` : ''}
    ${status}
    ${entry.typed ? html`<section class="card typed-card"><p class="label">Typed in quiet mode · ${entry.chars || 0} characters</p><p lang="ja" class="typed-text">${entry.text || ''}</p></section>` : ''}
    <section class="card player-card" ${entry.typed ? raw('hidden') : ''}>
      ${entry.typed ? '' : html`<audio controls preload="metadata" data-audio aria-label="Your recording"></audio>`}
      ${m && (m.pitch?.hz?.length || m.volume?.db?.length) ? html`
        <div class="chart-wrap contour-wrap"><canvas data-contour role="img" aria-label="Pitch and volume over time. Tap to play from that point."></canvas></div>
        <div class="legend"><span><i class="lg-pitch"></i>Pitch (semitones vs your average)</span><span><i class="lg-vol"></i>Volume</span><span><i class="lg-pause"></i>Pauses</span></div>` : ''}
    </section>
    ${a ? html`<section class="card">${scoreBars(a.scores, { showPitch: feedbackPrefs(app.settings).showPitch })}
      ${a.summary ? html`<p class="summary">${a.summary}</p>` : ''}
      ${a.strengths?.length ? html`<ul class="strengths">${a.strengths.map((s) => html`<li>${raw(icons.check)}<span>${s}</span></li>`)}</ul>` : ''}
      ${a.focusNext ? html`<div class="focus"><span class="label">Tomorrow, focus on</span><p>${a.focusNext}</p></div>` : ''}
    </section>` : ''}
    ${targetSection(entry, a, app)}
    ${transcript}
    ${P?.pending.size ? html`<section class="card tf-locked" data-tflocked><p><b>The natural version is waiting.</b> It shows the fixes, so it opens once you’ve tried
      ${P.pending.size === 1 ? 'the last highlighted error' : `the ${P.pending.size} highlighted errors`} above.</p>
      <button class="btn btn-secondary btn-small" data-tfreveal>Show all fixes</button></section>` : html`${a ? compareSection(a) : ''}${rewrite}${retellCard()}`}
    ${pron}
    ${pitch}
    ${m || a?.fluency ? html`<section class="card"><h2 class="card-title">Fluency <span lang="ja" class="muted">流暢さ</span></h2>
      ${a?.fluency?.comment ? html`<p>${a.fluency.comment}</p>` : ''}${fillers}${fluencyStats(m, a)}</section>` : ''}
    ${teacherCommentsSection(entry)}
    <section class="actions">
      <a class="btn btn-secondary" href="#/share/${encodeURIComponent(entry.id)}" data-share>Share with teacher</a>
      ${a ? html`<button class="btn btn-secondary" data-reanalyze ${busy || !hasKey ? 'disabled' : ''}>${raw(icons.spark)} Re-analyze</button>` : ''}
      <button class="btn btn-danger-ghost" data-delete>${raw(icons.trash)} Delete entry</button>
    </section>
    ${a?.model ? html`<p class="muted small center">Feedback by ${a.model}. AI feedback can be wrong — trust your teacher and your ears.</p>` : ''}`;
  }

  let audioLoadSeq = 0;
  async function loadAudioSrc(el) {
    const seq = ++audioLoadSeq;
    const rec = await app.db.getAudio(entry.audioId);
    if (seq !== audioLoadSeq || !el.isConnected) return; // a newer load superseded this one
    if (!rec?.blob) { el.replaceWith(Object.assign(document.createElement('p'), { className: 'muted', textContent: 'Audio is missing for this entry.' })); return; }
    const old = audioUrl;
    audioUrl = URL.createObjectURL(rec.blob);
    el.src = audioUrl;
    // Release the previous URL only after the element has switched to the new one.
    if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
  }

  function paint() {
    const playing = root.querySelector('[data-audio]');
    const keepTime = playing && !playing.paused ? null : playing?.currentTime;
    chart?.destroy(); chart = null;
    const restoreFocus = captureFocus(root); // v8: a repaint must not drop keyboard / screen-reader focus
    root.innerHTML = String(body());
    restoreFocus();
    const audioEl = root.querySelector('[data-audio]');
    if (audioEl) {
      loadAudioSrc(audioEl).then(() => { if (keepTime) audioEl.currentTime = keepTime; });
      audioEl.addEventListener('timeupdate', () => {
        chart?.setPlayhead(audioEl.currentTime);
        if (stopAt != null && audioEl.currentTime >= stopAt) { audioEl.pause(); stopAt = null; }
      });
      audioEl.addEventListener('pause', () => { /* keep playhead */ });
      audioEl.addEventListener('play', () => stopAllRepeats()); // one sound at a time
    }
    repeats.sync(root);
    const cv = root.querySelector('[data-contour]');
    if (cv && entry.metrics) {
      chart = contourChart(cv, { metrics: entry.metrics, duration: entry.metrics.durationSec || entry.durationSec, onSeek: (t) => seek(t, false) });
    }
  }

  /** Repaint only the compare card (keeps audio/chart/repeat controls untouched). */
  function paintCompare() {
    const card = root.querySelector('.cmp-card');
    if (!card || !entry.analysis) { paint(); return; }
    const tmp = document.createElement('div');
    tmp.innerHTML = String(compareSection(entry.analysis));
    const next = tmp.firstElementChild;
    if (next) card.replaceWith(next);
    const d = root.querySelector('.cmp-detail');
    if (d && selChange >= 0) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function seek(t, snippet) {
    const el = root.querySelector('[data-audio]');
    if (!el) return;
    const go = () => {
      const start = snippet ? Math.max(0, t - 0.5) : Math.max(0, t);
      try { el.currentTime = start; } catch { /* not seekable yet */ }
      stopAt = snippet ? start + 3 : null;
      el.play().catch(() => {});
      chart?.setPlayhead(start);
    };
    if (el.readyState >= 1) go();
    else el.addEventListener('loadedmetadata', go, { once: true });
  }

  // A repeat control is about to play or record: pause the entry's own recording.
  root.addEventListener('repeat:active', () => { const el = root.querySelector('[data-audio]'); if (el && !el.paused) el.pause(); stopAt = null; });
  root.addEventListener('toggle', (ev) => { if (ev.target.matches?.('[data-rptgroup]')) rewriteOpen = ev.target.open; if (ev.target.matches?.('[data-fbprefs]')) prefsOpen = ev.target.open; }, true);

  root.addEventListener('click', async (ev) => {
    if (tutor.handle(ev)) return;
    const t = ev.target.closest('button, a');
    if (!t) return;
    // v8 Pedagogy
    if (t.dataset.tfcheck != null) { await checkTyped(Number(t.dataset.tfcheck)); return; }
    if (t.dataset.tfrec != null) { const ci = Number(t.dataset.tfrec); if (sfBusy?.phase === 'recording' && sfBusy.ci === ci) finishSfRec(ci); else startSfRec(ci); return; }
    if (t.dataset.tfgiveup != null) { const ci = Number(t.dataset.tfgiveup); await applyVerdict(ci, { verdict: 'wrong', mode: 'skip', note: '' }); return; }
    if (t.dataset.tfself != null) { const ci = Number(t.dataset.ci); await applyVerdict(ci, { verdict: t.dataset.tfself, attempt: sfSelf[ci] || '', mode: 'text', note: 'You compared it yourself.' }); return; }
    if (t.matches('[data-tfreveal]')) {
      stopSfRec(true); sfBusy = null;
      const next = await app.patchEntry(entry.id, { selfFix: { ...(entry.selfFix || {}), revealAll: true } });
      if (next) entry = next; else paint();
      return;
    }
    if (t.matches('[data-narrowtoggle]')) { showNarrowHidden = !showNarrowHidden; paintTranscript(); return; }
    if (t.dataset.noteflag != null || t.dataset.noteunflag != null) {
      const k = t.dataset.noteflag ?? t.dataset.noteunflag;
      const noteFlags = { ...(entry.noteFlags || {}) };
      if (t.dataset.noteflag != null) noteFlags[k] = { at: Date.now() }; else delete noteFlags[k];
      const next = await app.patchEntry(entry.id, { noteFlags });
      if (next) entry = next; else paint();
      if (t.dataset.noteflag != null) app.toast('Hidden — thanks for flagging it. Undo is at the bottom of the card.');
      return;
    }
    if (t.dataset.showflagged) { showFlagged[t.dataset.showflagged] = !showFlagged[t.dataset.showflagged]; paint(); return; }
    if (t.dataset.chg != null) { const n = Number(t.dataset.chg); selChange = selChange === n ? -1 : n; paintCompare(); return; }
    if (t.dataset.chgstep != null) { selChange = Math.max(0, selChange + Number(t.dataset.chgstep)); paintCompare(); return; }
    if (t.matches('[data-chgclose]')) { selChange = -1; paintCompare(); return; }
    if (t.matches('[data-back]')) {
      ev.preventDefault();
      if (app.routeCount > 1) history.back();
      else app.navigate('#/calendar');
      return;
    }
    if (t.dataset.melody != null) { playPitchMelody(t.dataset.melody); return; }
    if (t.dataset.seek != null) { seek(Number(t.dataset.seek), false); return; }
    if (t.dataset.snip != null) { seek(Number(t.dataset.snip), true); return; }
    if (t.matches('[data-cancel]')) { app.cancelAnalysis(entry.id); return; }
    if (t.matches('[data-reanalyze]')) {
      if (!app.settings.apiKey) { app.navigate('#/settings'); return; }
      if (entry.analysis) {
        const ok = await app.confirm({ title: 'Re-analyze this entry?', body: 'This uses one Gemini request and replaces the current feedback.', ok: 'Re-analyze' });
        if (!ok) return;
      }
      const p = app.analyzeEntryById(entry.id);
      entry = app.getEntry(entry.id) || entry;
      paint();
      try { await p; SFX?.play('complete', { app }); import('../decor.js').then((d) => d.stamp(null, 'good', { app, delay: 420 })).catch(() => {}); app.toast('Feedback updated.'); } catch (e) { app.toast(app.friendlyAIError(e), { kind: 'error' }); }
      return;
    }
    if (t.matches('[data-delete]')) {
      const ok = await app.confirm({ title: 'Delete this entry?', body: 'The recording and its feedback will be removed from this device. Flashcards made from it are kept.', ok: 'Delete', danger: true });
      if (!ok) return;
      await app.deleteEntry(entry.id);
      app.toast('Entry deleted.');
      app.navigate('#/calendar');
    }
  });

  root.addEventListener('input', (ev) => { const t = ev.target; if (t?.dataset?.tfinput != null) { sfDraft[t.dataset.tfinput] = t.value; } });
  root.addEventListener('keydown', (ev) => {
    const t = ev.target;
    if (t?.dataset?.tfinput != null && ev.key === 'Enter' && !ev.isComposing && ev.keyCode !== 229) { ev.preventDefault(); checkTyped(Number(t.dataset.tfinput)); }
  });
  offs.push(bindPrefs(root, app, () => paint()));
  let alive = true;
  offs.push(() => { alive = false; stopSfRec(true); });
  offs.push(app.on('entry', (e) => { if (e?.id === entry.id) { entry = e; paint(); } }));
  offs.push(app.on('targets', () => { if (!app.inFlight.has(entry.id)) paint(); }));
  // Live elapsed time + which model is being tried, while a request runs.
  const tickProgress = () => {
    const p = app.progress.get(entry.id);
    const el = root.querySelector('[data-elapsed]');
    if (el && p) el.textContent = `${Math.floor((Date.now() - p.startedAt) / 1000)}s`;
    const pe = root.querySelector('[data-progress]');
    if (pe && p && p.attempt > 1) pe.textContent = `The first model was busy or out of quota, so it's now trying ${p.model} (${p.attempt} of 4).`;
  };
  const progressTimer = setInterval(tickProgress, 1000);
  offs.push(() => clearInterval(progressTimer));
  offs.push(app.on('progress', (eid) => { if (eid === entry.id) { if (!app.inFlight.has(eid)) paint(); else tickProgress(); } }));
  offs.push(app.on('audio', (eid) => {
    if (eid !== entry.id) return;
    const el = root.querySelector('[data-audio]');
    if (el && el.paused) loadAudioSrc(el);
  }));
  paint();

  return () => {
    offs.forEach((f) => f());
    repeats.destroy();
    tutor.destroy();
    chart?.destroy();
    const el = root.querySelector('[data-audio]');
    if (el) { el.pause(); el.removeAttribute('src'); }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  };
}
