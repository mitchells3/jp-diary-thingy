// trends.js — progress charts over time.
import { html, formatDateShort, weekKey, addDays, localDateStr, round } from '../util.js';
import { lineChart, barChart } from '../charts.js';
import { emptyState } from './common.js';
import { listenStats, MISSED_TIP } from './listen-core.js';
import { pickDrills, statsSummary, PRON_STATS_KEY } from '../pron.js';

const SCORE_SERIES = [
  ['grammar', 'Grammar'], ['vocabulary', 'Vocabulary'], ['fluency', 'Fluency'],
  ['pronunciation', 'Pronunciation'], ['pitchAccent', 'Pitch accent'],
];

export async function render(root, app) {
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
  const drawListen = () => {
    const c = root.querySelector('[data-chart="listen"]');
    if (c) charts.push(barChart(c, { labels: ls.weeks.map((w) => formatDateShort(w.week)), values: ls.weeks.map((w) => w.count), format: (v) => `${Math.round(v)}` }));
  };

  // 音 Sounds (minimal-pair drills): what your diary flags most + per-contrast accuracy (settings.pronStats)
  const sndStats = statsSummary(app.settings?.[PRON_STATS_KEY]);
  const sndPicks = pickDrills({ entries, stats: app.settings?.[PRON_STATS_KEY] });
  const sndTried = sndPicks.filter((d) => sndStats[d.id]);
  const sndFlag = sndPicks.filter((d) => d.count > 0).slice(0, 3);
  const soundsCard = html`<section class="card snd-trends" data-sounds-trends>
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
      ${ls.total ? emptyState('No diary entries yet', 'Speaking charts appear here once you record.') : emptyState('No entries yet', 'Your progress charts will grow here as you record.')}${listenCard}${soundsCard}`);
    drawListen();
    return () => charts.forEach((c) => c.destroy());
  }

  root.innerHTML = String(html`
    <header class="page-head"><div><p class="eyebrow">Trends</p><h1 lang="ja">成長</h1></div><a class="btn btn-secondary btn-small" href="#/report" data-report-link>This week</a></header>
    ${chartCard('minutes', 'Speaking minutes per week', 'Last 12 weeks')}
    ${withA.length ? html`${chartCard('scores', 'Scores', 'From Gemini feedback, 0–100', SCORE_SERIES.map(([, n], i) => [n, i + 1]))}${few(withA.length)}` : ''}
    ${withM.length ? html`
      ${chartCard('rate', 'Pace', 'Estimated syllables per second (higher = faster)')}
      ${chartCard('hesconf', 'Hesitation & confidence', '0–100 from local audio analysis', [['Hesitation (lower is better)', 1], ['Confidence', 2]])}
      ${chartCard('range', 'Pitch range', 'Semitones — under ~4 sounds flat')}` : ''}
    ${withA.length ? chartCard('fillers', 'Fillers per entry', 'ええと, あの, なんか…') : ''}
    ${!withA.length ? html`<div class="card nudge"><p>Score and filler trends need Gemini feedback. <a href="#/settings">Add your API key</a>.</p></div>` : ''}
    ${listenCard}
    ${soundsCard}`);
  drawListen();

  const cv = (id) => root.querySelector(`[data-chart="${id}"]`);
  charts.push(barChart(cv('minutes'), {
    labels: weeks.map((w) => formatDateShort(w)), values: weeks.map((w) => round(perWeek.get(w), 1)),
    format: (v) => `${round(v, 1)}m`,
  }));
  if (withA.length) {
    charts.push(lineChart(cv('scores'), {
      labels: withA.map(lbl), yMin: 0, yMax: 100,
      series: SCORE_SERIES.map(([k, n]) => ({ name: n, values: withA.map((e) => Number(e.analysis.scores[k])) })),
    }));
    charts.push(lineChart(cv('fillers'), {
      labels: withA.map(lbl), yMin: 0,
      series: [{ name: 'Fillers', values: withA.map((e) => Number(e.analysis.fluency?.fillerCount ?? e.analysis.fluency?.fillers?.length ?? 0)) }],
    }));
  }
  if (withM.length) {
    charts.push(lineChart(cv('rate'), { labels: withM.map(lbl), format: (v) => round(v, 1).toString(),
      series: [{ name: 'Syllables/s', values: withM.map((e) => e.metrics.syllableRate) }] }));
    charts.push(lineChart(cv('hesconf'), { labels: withM.map(lbl), yMin: 0, yMax: 100,
      series: [{ name: 'Hesitation', values: withM.map((e) => e.metrics.hesitationScore) },
        { name: 'Confidence', values: withM.map((e) => e.metrics.confidenceScore) }] }));
    charts.push(lineChart(cv('range'), { labels: withM.map(lbl), yMin: 0, format: (v) => round(v, 1).toString(),
      series: [{ name: 'Range (st)', values: withM.map((e) => e.metrics.pitch?.rangeSemitones) }] }));
  }
  return () => charts.forEach((c) => c.destroy());
}
