// report.js — #/report: the weekly "does it stick?" report. All local data, works offline, no Gemini.
//   This week's numbers (vs the week before) · Sticking: grammar now in use (wins), shaky, unused (+ Practise it) ·
//   words coming back in your speech · recurring mistakes (top 5) · listening: what you miss most.
import { html, raw, localDateStr, addDays, collectMistakes, formatDateShort } from '../util.js';
import { icons } from './icons.js';
import * as R from '../retention.js';
import { listenStats, MISSED_TIP } from './listen-core.js';
import { ensureReportCss } from './lessons.js';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const fmtNum = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));

/** Short, honest headline for the week. */
export function headline(w) {
  const any = w.entries + w.sessions + w.lessons + w.clips + w.reviewed;
  if (!any) return 'A quiet week. One short entry today gets things moving again.';
  if (w.activeDays >= 5) return `You spoke on ${w.activeDays} days this week. That’s a strong rhythm, keep it going.`;
  const prevAny = w.prev.entries + w.prev.sessions + w.prev.lessons + w.prev.clips;
  if (any > prevAny && prevAny) return 'More practice than the week before. Nice.';
  if (!w.entries && !w.sessions) return 'You studied but didn’t speak much. Using what you learn is what makes it stick, so try one entry.';
  return `You spoke on ${plural(w.activeDays, 'day')} this week. Every entry helps the new grammar stick.`;
}

function num(label, v, prev) {
  const d = Math.round((v - prev) * 10) / 10;
  return html`<div class="rt-num"><b>${fmtNum(v)}</b><span>${label}</span>${d ? html`<i class="${d > 0 ? 'up' : ''}">${d > 0 ? '▲' : '▼'} ${fmtNum(Math.abs(d))}</i>` : html`<i>=</i>`}</div>`;
}

export async function render(root, app) {
  ensureReportCss();
  let alive = true;
  root.innerHTML = String(html`<header class="page-head"><div><p class="eyebrow">Learn · This week</p><h1 lang="ja">今週</h1></div></header>
    <p class="muted small">Loading…</p>`);
  const m = await app.loadContent();
  if (!alive) return undefined;
  const lang = app.lang();
  const points = Array.isArray(m?.grammarFor?.(lang)) ? m.grammarFor(lang) : [];
  const items = Array.isArray(m?.vocabFor?.(lang)) ? m.vocabFor(lang) : [];
  const byId = new Map(points.map((p) => [p.id, p]));
  const pinned = new Set();

  function paint() {
    const today = localDateStr();
    const now = Date.now();
    const entries = app.langEntries(), sessions = app.langSessions();
    const mistakes = collectMistakes(entries, sessions);
    const log = app.langListenLog ? app.langListenLog() : [];
    const recentLog = log.filter((r) => (r.date || '') >= addDays(today, -29));
    const rep = R.weeklyReport({ points, items, progress: app.langProgress(), entries, sessions, mistakes, cards: app.langCards(),
      listenLog: log, listenSummary: listenStats(recentLog, today, 4), today, now });
    const w = rep.week;
    const todayTargetId = app.settings.todayTarget?.date === today ? app.settings.todayTarget.id : null;
    const isToday = (r) => pinned.has(r.id) || (todayTargetId && app.langTargets().some((t) => t.id === todayTargetId
      && (t.lessonId === r.id || app.getProgress(r.id)?.targetId === t.id)));
    const practise = (r) => html`<div class="rt-actions">
      ${isToday(r) ? html`<span class="small rt-to">${raw(icons.check)} Today’s 今日の目標</span>`
        : html`<button type="button" class="btn btn-secondary btn-small" data-practise="${r.id}">Practise it</button>`}
      <a class="btn btn-ghost btn-small" href="#/lessons/grammar/${encodeURIComponent(r.id)}">Redo the lesson</a></div>`;
    const g = rep.grammar;
    const stickSec = g.total ? html`
      ${g.using.length ? html`<h3 class="rt-sec-h">Sticking 🎉</h3><ul class="rt-list" data-using>${g.using.map((r) => html`<li class="rt-item">
          <span class="rt-item-title" lang="${lang}">${r.point.title}<span class="rt-tag rt-tag-using">using it</span></span>
          <span class="small muted">${r.reason}</span>
          ${r.useExample ? html`<span class="rt-quote" lang="${lang}">「${r.useExample}」</span>` : ''}</li>`)}</ul>` : ''}
      ${g.shaky.length ? html`<h3 class="rt-sec-h">Shaky</h3><ul class="rt-list" data-shaky>${g.shaky.map((r) => html`<li class="rt-item">
          <span class="rt-item-title" lang="${lang}">${r.point.title}<span class="rt-tag rt-tag-shaky">shaky</span></span>
          <span class="small muted">${r.reason}</span>
          ${r.mistakeExample?.original ? html`<span class="rt-quote" lang="${lang}"><span class="rt-from">${r.mistakeExample.original}</span> → <span class="rt-to">${r.mistakeExample.corrected}</span></span>` : ''}
          ${practise(r)}</li>`)}</ul>` : ''}
      ${g.unused.length ? html`<h3 class="rt-sec-h">Not used yet</h3><ul class="rt-list" data-unused>${g.unused.map((r) => html`<li class="rt-item">
          <span class="rt-item-title" lang="${lang}">${r.point.title}<span class="rt-tag rt-tag-unused">unused</span></span>
          <span class="small muted">${r.reason}</span>
          ${r.point.examples?.[0]?.ja ? html`<span class="rt-quote small" lang="${lang}">e.g. ${r.point.examples[0].ja}</span>` : ''}
          ${practise(r)}</li>`)}</ul>` : ''}
      ${g.started.length || g.fresh.length ? html`<p class="small muted">${[g.started.length ? `${plural(g.started.length, 'point')} used once (almost there)` : '',
          g.fresh.length ? `${plural(g.fresh.length, 'point')} learned in the last few days` : ''].filter(Boolean).join(' · ')}.</p>` : ''}
      ${!g.using.length && !g.shaky.length && !g.unused.length ? html`<p class="small muted">Nothing to judge yet. Use your new grammar in a few entries and it shows up here.</p>` : ''}`
      : html`<p class="small muted">Finish a grammar lesson, then keep recording. This shows whether you actually use what you learned.</p>
        <a class="btn btn-secondary btn-small" href="#/lessons">Go to Lessons</a>`;
    const wd = rep.words;
    const wordSec = wd.total ? html`<h3 class="rt-sec-h">Words</h3>
      ${wd.using.length || wd.started.length ? html`<p class="small">Coming back in your speech:</p>
        <div class="rt-words" lang="${lang}" data-words-using>${[...wd.using, ...wd.started].map((r) => html`<span class="rt-chip${r.status === 'using' ? ' good' : ''}">${r.item.word}</span>`)}</div>` : ''}
      ${wd.unused.length ? html`<p class="small muted">${plural(wd.unused.length, 'learned word')} not used yet${wd.unused.length ? html`: <span lang="${lang}">${wd.unused.slice(0, 6).map((r) => r.item.word).join('、')}${wd.unused.length > 6 ? '…' : ''}</span>` : ''}</p>` : ''}` : '';
    const recur = rep.recurring.length ? html`<section class="card" data-recurring>
        <h2 class="card-title">Mistakes that keep coming back</h2>
        <p class="small muted">Corrected before, then made again. Say the right version out loud a few times.</p>
        <ul class="rt-list">${rep.recurring.map((x) => html`<li class="rt-item">
          <span class="rt-item-title" lang="${lang}">${x.kind === 'point' ? x.title : html`<span class="rt-from">${x.from || '∅'}</span> → <span class="rt-to">${x.to || '∅'}</span>`}
            <span class="small muted">×${x.count}</span></span>
          <span class="rt-quote" lang="${lang}"><span class="rt-from">${x.example.original}</span> → <span class="rt-to">${x.example.corrected}</span></span>
          ${x.example.note ? html`<span class="small muted">${x.example.note}</span>` : ''}
          <span class="small muted">First ${formatDateShort(x.firstDate)} · last ${formatDateShort(x.lastDate)}</span>
          ${x.pointId && byId.has(x.pointId) ? html`<div class="rt-actions"><a class="btn btn-ghost btn-small" href="#/lessons/grammar/${encodeURIComponent(x.pointId)}">Lesson on ${byId.get(x.pointId).title}</a></div>` : ''}</li>`)}</ul>
      </section>` : '';
    const L = rep.listening;
    const listenSec = L ? html`<section class="card" data-listening>
        <h2 class="card-title"><span lang="ja">聴解</span> What you miss most</h2>
        <p class="small muted">Last 4 weeks · ${plural(L.total, 'clip')}${L.avgDictation != null ? ` · dictation avg ${L.avgDictation}` : ''}</p>
        ${L.missed.length ? html`<div class="rt-words">${L.missed.slice(0, 4).map((x) => html`<span class="rt-chip">${x.label} ×${x.count}</span>`)}</div>
          ${MISSED_TIP[L.missed[0].kind] ? html`<p class="small">Tip: ${MISSED_TIP[L.missed[0].kind]}</p>` : ''}`
          : html`<p class="small muted">No misses logged. Nice listening.</p>`}
      </section>` : '';

    root.innerHTML = String(html`<header class="page-head"><button type="button" class="back-btn" data-back aria-label="Back">${raw(icons.back)}</button>
        <div><p class="eyebrow">Learn · ${formatDateShort(w.from)} – ${formatDateShort(w.to)}</p><h1 lang="ja">今週</h1></div></header>
      <p class="rt-head-line" data-headline>${headline(w)}</p>
      <section class="card" data-week>
        <div class="rt-nums">
          ${num('diary entries', w.entries, w.prev.entries)}
          ${num('min spoken', w.minutes, w.prev.minutes)}
          ${num('lessons', w.lessons, w.prev.lessons)}
          ${num('cards reviewed', w.reviewed, w.prev.reviewed)}
          ${num('clips listened', w.clips, w.prev.clips)}
          ${num('practice sessions', w.sessions, w.prev.sessions)}
        </div>
        <p class="small muted rt-vs">▲▼ compared with the 7 days before</p>
      </section>
      <section class="card" data-sticking>
        <h2 class="card-title">Does it stick?</h2>
        ${stickSec}
        ${wordSec}
        <details class="rt-how small muted"><summary>How this works</summary>
          <p>After a lesson, the app checks your own diary entries and practice turns for the pattern. “Using it” = at least 2 correct uses in
          the last 3 weeks that you weren’t prompted for (3 for casual-speech patterns, which are easy to match by accident). “Shaky” = it’s
          come out wrong since the lesson. “Not used yet” = learned 5+ days ago, no uses lately. One of these comes back in your lessons each day.</p>
        </details>
      </section>
      ${recur}
      ${listenSec}`);
  }

  root.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-back]')) {
      if (history.length > 1) history.back(); else app.navigate('#/trends');
      return;
    }
    const b = ev.target.closest('[data-practise]');
    if (!b || !root.contains(b) || b.disabled) return;
    const point = byId.get(b.dataset.practise);
    if (!point) return;
    b.disabled = true;
    try {
      await app.lockInTarget(point);
      pinned.add(point.id);
      app.toast(`${point.title} is today’s 今日の目標. Use it in your diary or a 練習 session.`);
    } catch (e) {
      console.warn('practise it failed', e);
      app.toast('Couldn’t set it as today’s target.', { kind: 'warn' });
    }
    if (alive) paint();
  });
  const offs = [app.on('lessons', () => alive && paint()), app.on('entries', () => alive && paint()), app.on('targets', () => alive && paint())];
  paint();
  return () => { alive = false; offs.forEach((f) => f()); };
}
