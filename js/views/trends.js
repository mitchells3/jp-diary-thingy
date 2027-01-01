// trends.js — progress charts over time.
import { html, raw, formatDateShort, weekKey, addDays, localDateStr, round } from '../util.js';
import { lineChart, barChart } from '../charts.js';
import { emptyState } from './common.js';
import { listenStats, MISSED_TIP, weeklyListening } from './listen-core.js';
import { pickDrills, statsSummary, PRON_STATS_KEY } from '../pron.js';
import { rollingMedian, trendOf, speechMeasures, accuracySeries, benchmarkStatus, SMOOTH_WINDOW } from '../progress.js';
import { feedbackPrefs } from '../feedback.js';
import { prefsPanel, bindPrefs } from './feedback-prefs.js';

/** v8: one small band chart — trailing median (line) inside its 25–75 % band (shaded), raw points faint. */
export function bandSvg(smoothed, { yMin = 0, yMax = 100, w = 300, h = 84, label = '' } = {}) {
  const pts = smoothed.map((p, i) => ({ ...p, i })).filter((p) => Number.isFinite(p.median));
  const n = smoothed.length;
  if (!pts.length) return '';
  const pad = 4;
  const X = (i) => pad + (n <= 1 ? (w - 2 * pad) / 2 : (i / (n - 1)) * (w - 2 * pad));
  const Y = (v) => pad + (h - 2 * pad) * (1 - (Math.min(yMax, Math.max(yMin, v)) - yMin) / ((yMax - yMin) || 1));
  const f = (v) => Math.round(v * 10) / 10;
  const band = [...pts.map((p) => `${f(X(p.i))},${f(Y(p.hi))}`), ...pts.slice().reverse().map((p) => `${f(X(p.i))},${f(Y(p.lo))}`)].join(' ');
  const line = pts.map((p) => `${f(X(p.i))},${f(Y(p.median))}`).join(' ');
  const dots = smoothed.map((p, i) => (Number.isFinite(p.value) ? `<circle cx="${f(X(i))}" cy="${f(Y(p.value))}" r="2.2" class="band-raw"></circle>` : '')).join('');
  return `<svg class="band-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${String(label).replace(/"/g, '')}">
    <polygon class="band-area" points="${band}"></polygon>${dots}<polyline class="band-line" points="${line}"></polyline></svg>`;
}
/** Zoom a 0–100 band chart to the data (±10), so a real change is visible without exaggerating noise. */
function scoreRange(sm) {
  const v = sm.flatMap((p) => [p.value, p.lo, p.hi]).filter((x) => Number.isFinite(x));
  if (!v.length) return { yMin: 0, yMax: 100 };
  const lo = Math.max(0, Math.floor((Math.min(...v) - 10) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...v) + 10) / 10) * 10);
  return { yMin: lo, yMax: Math.max(hi, lo + 30) };
}
const TREND_WORD = { up: '↗ rising', down: '↘ falling', flat: '→ steady', early: 'too early to tell' };

const SCORE_SERIES = [
  ['grammar', 'Grammar'], ['vocabulary', 'Vocabulary'], ['fluency', 'Fluency'],
  ['pronunciation', 'Pronunciation'], ['pitchAccent', 'Pitch accent'],
];

export async function render(root, app) {
  let cleanup = null, alive = true;
  const go = async () => { const prev = cleanup; cleanup = null; prev?.(); const c = await renderInner(root, app, () => { if (alive) go(); }); if (alive) cleanup = c; else c?.(); };
  await go();
  return () => { alive = false; cleanup?.(); };
}

async function renderInner(root, app, rerender) {
  const charts = [];
  const entries = [...app.langEntries()].sort((a, b) => a.createdAt - b.createdAt);
  const withA = entries.filter((e) => e.analysis?.scores);
  const withM = entries.filter((e) => e.metrics);
  const lbl = (e) => formatDateShort(e.date);

  // weekly speaking minutes: last 12 weeks including this one
  const thisWeek = weekKey(localDateStr());
  const weeks = Array.from({ length: 12 }, (_, i) => addDays(thisWeek, -7 * (11 - i)));
  const perWeek = new Map(weeks.map((w) => [w, 0]));
  for (const e of entries) {
    const k = weekKey(e.date);
    if (perWeek.has(k)) perWeek.set(k, perWeek.get(k) + (Number(e.durationSec) || 0) / 60);
  }

  const chartCard = (id, title, sub, legend = []) => html`<section class="card">
    <h2 class="card-title">${title}</h2>${sub ? html`<p class="muted small">${sub}</p>` : ''}
    ${legend.length ? html`<div class="legend">${legend.map(([name, i]) => html`<span><i style="background:var(--series-${i})"></i>${name}</span>`)}</div>` : ''}
    <div class="chart-wrap"><canvas data-chart="${id}" role="img" aria-label="${title}"></canvas></div></section>`;

  // 聴解 listening: clips per week, dictation average, what you miss most (from listenLog.missedKinds)
  const ls = listenStats(app.langListenLog ? app.langListenLog() : [], localDateStr());
  const maxMiss = Math.max(1, ...ls.missed.map((m) => m.count));
  const listenCard = ls.total ? html`<section class="card lsn-trends" data-listen-trends>
      <h2 class="card-title"><span lang="ja">聴解</span> Listening</h2>
      <div class="lsn-stats">
        <div><b>${ls.total}</b><span class="small muted">clip${ls.total === 1 ? '' : 's'}</span></div>
        <div><b>${ls.avgDictation ?? '–'}</b><span class="small muted">avg dictation</span></div>
        <div><b>${ls.recentAvg ?? '–'}</b><span class="small muted">last 5</span></div>
        ${ls.gistRate != null ? html`<div><b>${ls.gistRate}%</b><span class="small muted">gist right</span></div>` : ''}
      </div>
      <p class="muted small">Clips per week · last 12 weeks</p>
      <div class="chart-wrap"><canvas data-chart="listen" role="img" aria-label="Listening clips per week"></canvas></div>
      ${ls.missed.length ? html`<h3 class="lsn-miss-h">What you miss most</h3>
        <ul class="lsn-bars">${ls.missed.map((m) => html`<li><span class="lsn-bar-label">${m.label}</span>
          <span class="lsn-bar-track"><i style="width:${Math.max(4, Math.round((100 * m.count) / maxMiss))}%"></i></span><span class="lsn-bar-n">${m.count}</span></li>`)}</ul>
        ${MISSED_TIP[ls.missed[0].kind] ? html`<p class="small muted">Tip: ${MISSED_TIP[ls.missed[0].kind]}</p>` : ''}` : ''}
    </section>` : '';
  // v8 (Input-fluency): just-watch minutes per week vs the weekly goal
  const wl = weeklyListening(app.langListenLog ? app.langListenLog() : [], localDateStr(), { goalMin: app.settings.watchGoalMin });
  const watchCard = wl.total ? html`<section class="card lsn-watch-trends" data-watch-trends>
      <h2 class="card-title"><span lang="ja">多聴</span> Listening minutes</h2>
      <div class="lsn-stats">
        <div><b>${wl.thisWeek}</b><span class="small muted">min this week</span></div>
        <div><b>${wl.goalMin}</b><span class="small muted">weekly goal</span></div>
        <div><b>${wl.met ? '✓' : `${Math.min(100, wl.pct)}%`}</b><span class="small muted">${wl.met ? 'goal met' : 'of goal'}</span></div>
        <div><b>${wl.total}</b><span class="small muted">min in total</span></div>
      </div>
      <p class="muted small">Minutes of just-watching per week (no subtitles, no tasks)</p>
      <div class="chart-wrap"><canvas data-chart="watch" role="img" aria-label="Listening minutes per week"></canvas></div>
    </section>` : '';
  const drawListen = () => {
    const w = root.querySelector('[data-chart="watch"]');
    if (w) charts.push(barChart(w, { labels: wl.weeks.map((x) => formatDateShort(x.week)), values: wl.weeks.map((x) => x.minutes), format: (v) => `${Math.round(v)}m` }));
    const c = root.querySelector('[data-chart="listen"]');
    if (c) charts.push(barChart(c, { labels: ls.weeks.map((w) => formatDateShort(w.week)), values: ls.weeks.map((w) => w.count), format: (v) => `${Math.round(v)}` }));
  };

  // 音 Sounds (minimal-pair drills): what your diary flags most + per-contrast accuracy (settings.pronStats)
  const sndStats = statsSummary(app.settings?.[PRON_STATS_KEY]);
  const sndPicks = pickDrills({ entries, stats: app.settings?.[PRON_STATS_KEY] });
  const sndTried = sndPicks.filter((d) => sndStats[d.id]);
  const sndFlag = sndPicks.filter((d) => d.count > 0).slice(0, 3);
  const soundsCard = app.lang?.() === 'ko' ? html`<section class="card snd-trends"><h2 class="card-title"><span lang="ko">소리</span> Sounds to practise</h2>
      <p class="small muted">Letters, final consonants (받침) and how sounds change between syllables.</p>
      <a class="btn btn-secondary btn-small" href="#/hangul">Open the Hangul trainer</a></section>` : html`<section class="card snd-trends" data-sounds-trends>
      <h2 class="card-title"><span lang="ja">音</span> Sounds to practise</h2>
      ${sndFlag.length ? html`<p class="small">From your diary feedback: ${sndFlag.map((d, i) => html`${i ? ', ' : ''}<a href="#/sounds/${d.id}">${d.label.toLowerCase()}</a> (${d.count}×)`)}</p>`
        : html`<p class="small muted">Minimal-pair drills (long vowels, っ, pitch accent…) with native recordings where available.</p>`}
      ${sndTried.length ? html`<ul class="snd-bars">${sndTried.map((d) => html`<li><span>${d.label}</span>
        <span class="snd-track"><i style="width:${Math.max(4, sndStats[d.id].accuracy || 0)}%"></i></span><b>${sndStats[d.id].accuracy ?? '–'}%</b></li>`)}</ul>
        <p class="small muted">Accuracy over the last 5 sessions per sound (listening + AI-judged saying).</p>` : ''}
      <a class="btn btn-secondary btn-small" href="#/sounds${sndFlag[0] ? `/${sndFlag[0].id}` : ''}" data-sounds-link>${sndFlag[0] ? `Practise ${sndFlag[0].label.toLowerCase()}` : 'Open sound drills'}</a>
    </section>`;

  const few = (n) => n < 2 ? html`<p class="muted small few">Only ${n} data point${n === 1 ? '' : 's'} so far — trends appear after a few entries.</p>` : '';

  if (!entries.length) {
    root.innerHTML = String(html`<header class="page-head"><div><p class="eyebrow">Trends</p><h1 lang="ja">成長</h1></div><a class="btn btn-secondary btn-small" href="#/report" data-report-link>This week</a></header>
      ${ls.total ? emptyState('No diary entries yet', 'Speaking charts appear here once you record.') : emptyState('No entries yet', 'Your progress charts will grow here as you record.')}${watchCard}${listenCard}${soundsCard}`);
    drawListen();
    return () => charts.forEach((c) => c.destroy());
  }

  // ---------- v8 honest progress ----------
  const prefs = feedbackPrefs(app.settings);
  const scoreKeys = SCORE_SERIES.filter(([k]) => prefs.showPitch || k !== 'pitchAccent');
  const spoken = withM.map((e) => ({ e, m: speechMeasures(e) })).filter((x) => x.m);
  const med = (vals) => rollingMedian(vals, SMOOTH_WINDOW);
  const latest = (sm) => { const p = [...sm].reverse().find((x) => Number.isFinite(x.median)); return p ? round(p.median, 1) : '–'; };
  const rateS = med(spoken.map((x) => x.m.rate));
  const lpS = med(spoken.map((x) => x.m.longPausesPerMin));
  const fpmS = med(spoken.map((x) => x.m.fillersPerMin));
  const runS = med(spoken.map((x) => x.m.longestRun));
  let points = null;
  try { const C = await import('../content/index.js'); points = C.grammarFor(app.settings.language || 'ja'); } catch { points = null; }
  const acc = accuracySeries(entries.filter((e) => e.analysis), points);
  const errS = med(acc.map((x) => x.per100));
  const majS = med(acc.map((x) => x.major));
  const gramS = med(acc.map((x) => x.grammar));
  const bm = benchmarkStatus(entries, { today: localDateStr(), level: app.settings.level || 'N3', snoozeUntil: app.settings.benchmarkSnooze || '' });
  const stat = (v, label, sub = '') => html`<div><b>${v}</b><span class="small muted">${label}</span>${sub ? html`<span class="small muted trend-word">${sub}</span>` : ''}</div>`;

  const deviceCard = spoken.length ? html`<section class="card pg-device" data-device-trends>
      <h2 class="card-title">Measured on your phone <span lang="ja" class="muted">実測</span></h2>
      <p class="small muted">Counted from your recordings — not AI opinions. Typical of your last ${SMOOTH_WINDOW} entries (median).</p>
      <div class="lsn-stats pg-stats">
        ${stat(latest(rateS), 'syllables / s', TREND_WORD[trendOf(rateS, { minDelta: 0.3 })])}
        ${stat(latest(lpS), 'long pauses / min', TREND_WORD[trendOf(lpS, { minDelta: 0.5 })])}
        ${stat(latest(fpmS), 'fillers / min')}
        ${stat(latest(runS) === '–' ? '–' : `${latest(runS)}s`, 'longest unbroken run')}
      </div>
      <p class="muted small">Pace (syllables per second) — line = median of 5, shaded = usual range</p>
      <div class="chart-wrap"><canvas data-chart="rate" role="img" aria-label="Pace over time"></canvas></div>
      <p class="muted small">Long pauses (over 1.2 s) and fillers per minute</p>
      <div class="chart-wrap"><canvas data-chart="pauses" role="img" aria-label="Long pauses and fillers per minute"></canvas></div>
      <div class="legend"><span><i style="background:var(--series-1)"></i>Long pauses / min</span><span><i style="background:var(--series-2)"></i>Fillers / min</span></div>
    </section>` : '';
  const accCard = acc.length ? html`<section class="card pg-accuracy" data-accuracy-trends>
      <h2 class="card-title">Accuracy <span lang="ja" class="muted">正確さ</span></h2>
      <div class="lsn-stats pg-stats">
        ${stat(latest(errS), 'errors / 100 characters', TREND_WORD[trendOf(errS, { minDelta: 0.3 })].replace('rising', 'rising (worse)').replace('falling', 'falling (better)'))}
        ${stat(latest(majS), '“fix first” / 100 chars')}
        ${points ? stat(latest(gramS), 'grammar points used right / entry') : ''}
      </div>
      <p class="muted small">Errors per 100 characters you said (style suggestions don’t count) — fewer is better</p>
      <div class="chart-wrap"><canvas data-chart="errors" role="img" aria-label="Errors per 100 characters over time"></canvas></div>
      <div class="legend"><span><i style="background:var(--series-1)"></i>All errors (median of 5)</span><span><i style="background:var(--series-2)"></i>Fix first</span></div>
      ${points ? html`<p class="muted small">Different grammar points you used correctly, per entry</p>
      <div class="chart-wrap"><canvas data-chart="grammar" role="img" aria-label="Grammar points used correctly per entry"></canvas></div>` : ''}
    </section>` : '';
  const bmCard = html`<section class="card pg-bench" data-bench-card>
      <h2 class="card-title">Monthly benchmark <span lang="ja" class="muted">定点観測</span></h2>
      <p class="small">${bm.count ? html`${bm.count} recorded · ${bm.due ? html`<b>a new one is due</b>` : `next in ${bm.daysLeft} day${bm.daysLeft === 1 ? '' : 's'}`}` : 'Same prompt every 30 days, so you can hear and see the difference.'}</p>
      <a class="btn ${bm.due ? 'btn-primary' : 'btn-secondary'} btn-small" href="#/benchmark" data-bench-link>${bm.due ? 'Record this month’s' : bm.count > 1 ? 'Compare recordings' : 'Open benchmark'}</a>
    </section>`;
  const scoreSm = scoreKeys.map(([k, n]) => [k, n, med(withA.map((e) => (e.typed && (k === 'pronunciation' || k === 'pitchAccent') ? null : Number(e.analysis.scores[k]))))]);
  const scoresCard = withA.length ? html`<section class="card pg-scores">
      <h2 class="card-title">AI scores <span class="ai-guess-tag">AI estimate</span></h2>
      <p class="muted small">Gemini’s 0–100 scores swing a lot from one entry to the next, so this shows the median of your last ${SMOOTH_WINDOW} (line) and the usual range (shaded); faint dots are single entries. Read the direction, not one number.${prefs.showPitch ? '' : ' Pitch-accent scores are hidden (unreliable from a phone recording).'}</p>
      <div class="band-grid" data-chart="scores">${scoreSm.map(([k, n, sm]) => html`<div class="band-cell" data-band="${k}">
        <p class="band-head"><b>${n}</b> <span class="small muted">${latest(sm)} · ${TREND_WORD[trendOf(sm)]}</span></p>
        ${raw(bandSvg(sm, { label: `${n} score, smoothed`, ...scoreRange(sm) }))}</div>`)}</div>
      ${few(withA.length)}
    </section>` : '';

  root.innerHTML = String(html`
    <header class="page-head"><div><p class="eyebrow">Trends</p><h1 lang="ja">成長</h1></div><a class="btn btn-secondary btn-small" href="#/report" data-report-link>This week</a></header>
    ${chartCard('minutes', 'Speaking minutes per week', 'Last 12 weeks')}
    ${deviceCard}
    ${accCard}
    ${bmCard}
    ${scoresCard}
    ${withM.length ? html`
      ${chartCard('hesconf', 'Hesitation & confidence', '0–100 from local audio analysis', [['Hesitation (lower is better)', 1], ['Confidence', 2]])}
      ${chartCard('range', 'Pitch range', 'Semitones — under ~4 sounds flat')}` : ''}
    ${!withA.length ? html`<div class="card nudge"><p>Accuracy and score trends need Gemini feedback. <a href="#/settings">Add your API key</a>.</p></div>` : ''}
    ${watchCard}${listenCard}
    ${soundsCard}
    <div class="card">${prefsPanel(app, { show: ['pitch'], title: 'Score options' })}</div>`);
  drawListen();

  const cv = (id) => root.querySelector(`[data-chart="${id}"]`);
  charts.push(barChart(cv('minutes'), {
    labels: weeks.map((w) => formatDateShort(w)), values: weeks.map((w) => round(perWeek.get(w), 1)),
    format: (v) => `${round(v, 1)}m`,
  }));
  const sl = spoken.map((x) => lbl(x.e));
  if (spoken.length) {
    charts.push(lineChart(cv('rate'), { labels: sl, format: (v) => round(v, 1).toString(),
      series: [{ name: 'Median of 5', values: rateS.map((p) => p.median) }, { name: 'Usual low', values: rateS.map((p) => p.lo), color: 'rgba(127,127,127,.35)' },
        { name: 'Usual high', values: rateS.map((p) => p.hi), color: 'rgba(127,127,127,.35)' }, { name: 'This entry', values: rateS.map((p) => p.value), color: 'rgba(127,127,127,.6)' }] }));
    charts.push(lineChart(cv('pauses'), { labels: sl, yMin: 0, format: (v) => round(v, 1).toString(),
      series: [{ name: 'Long pauses / min', values: lpS.map((p) => p.median) }, { name: 'Fillers / min', values: fpmS.map((p) => p.median) }] }));
  }
  if (acc.length) {
    const al = acc.map((x) => formatDateShort(x.date));
    charts.push(lineChart(cv('errors'), { labels: al, yMin: 0, format: (v) => round(v, 1).toString(),
      series: [{ name: 'Errors / 100 chars', values: errS.map((p) => p.median) }, { name: 'Fix first / 100 chars', values: majS.map((p) => p.median) },
        { name: 'This entry', values: errS.map((p) => p.value), color: 'rgba(127,127,127,.5)' }] }));
    if (points && cv('grammar')) charts.push(lineChart(cv('grammar'), { labels: al, yMin: 0,
      series: [{ name: 'Median of 5', values: gramS.map((p) => p.median) }, { name: 'This entry', values: gramS.map((p) => p.value), color: 'rgba(127,127,127,.5)' }] }));
  }
  if (withM.length) {
    charts.push(lineChart(cv('hesconf'), { labels: withM.map(lbl), yMin: 0, yMax: 100,
      series: [{ name: 'Hesitation', values: withM.map((e) => e.metrics.hesitationScore) },
        { name: 'Confidence', values: withM.map((e) => e.metrics.confidenceScore) }] }));
    charts.push(lineChart(cv('range'), { labels: withM.map(lbl), yMin: 0, format: (v) => round(v, 1).toString(),
      series: [{ name: 'Range (st)', values: withM.map((e) => e.metrics.pitch?.rangeSemitones) }] }));
  }
  const offPrefs = bindPrefs(root, app, () => rerender());
  return () => { offPrefs(); charts.forEach((c) => c.destroy()); };
}
