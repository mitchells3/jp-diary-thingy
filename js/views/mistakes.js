// mistakes.js — 間違い Mistakes library (Learn hub): every correction from diary feedback and practice turns,
// grouped by type, searchable, with "most common this month". Grouping logic is pure (util.js).
// All text comes from Gemini / the user — everything goes through html``.
import { html, raw, diffChars, formatDateShort, collectMistakes, filterMistakes, groupMistakes, clusterMistakes, monthSummary, MISTAKE_LABEL } from '../util.js';
import { icons } from './icons.js';
import { emptyState } from './common.js';

const PAGE = 25; // items shown per group before "Show more"

function diff(original, corrected) {
  if (!original) return html`<div class="diff-row diff-after"><span class="diff-mark">✓</span><span lang="ja">${corrected}</span></div>`;
  const parts = diffChars(original, corrected);
  return html`<div class="diff-row diff-before"><span class="diff-mark" aria-label="You said">✗</span><span lang="ja">${parts.filter((p) => p.type !== 'ins').map((p) => (p.type === 'del' ? html`<del>${p.text}</del>` : p.text))}</span></div>
    <div class="diff-row diff-after"><span class="diff-mark" aria-label="Better">✓</span><span lang="ja">${parts.filter((p) => p.type !== 'del').map((p) => (p.type === 'ins' ? html`<ins>${p.text}</ins>` : p.text))}</span></div>`;
}

function sourceLink(m, app) {
  if (m.source === 'session') {
    return app.getSession(m.sourceId) ? html`<a href="#/practice/${encodeURIComponent(m.sourceId)}" data-src>練習 <span lang="ja">${m.sourceTitle}</span> →</a>` : html`<span>Practice session</span>`;
  }
  return app.getEntry(m.sourceId) ? html`<a href="#/entry/${encodeURIComponent(m.sourceId)}" data-src>Diary entry →</a>` : html`<span>Diary entry</span>`;
}

const label = (type) => MISTAKE_LABEL[type] || MISTAKE_LABEL.other;

export async function render(root, app) {
  const offs = [];
  let query = '';
  const shown = {}; // type -> how many items are visible
  let all = [];

  function collect() { all = collectMistakes(app.langEntries(), app.langSessions()); }

  function summaryCard() {
    const ms = monthSummary(all, app.today());
    if (!ms.total) return html`<section class="card mk-summary"><p class="label">今月 · This month</p><p class="small muted">No corrections yet this month${all.length ? ' — nice!' : '.'}</p></section>`;
    const top = ms.byType.slice(0, 3);
    return html`<section class="card mk-summary" data-month>
      <p class="label">今月いちばん多い · Most common this month</p>
      <ul class="mk-top">${top.map((t, i) => html`<li><button class="mk-top-btn" data-jump="${t.type}"><span class="mk-rank">${i + 1}</span>
        <span class="grow"><b lang="ja">${label(t.type)[0]}</b> ${label(t.type)[1]}</span><span class="mk-count">${t.count}</span></button></li>`)}</ul>
      ${ms.repeats.length ? html`<p class="small muted mk-rep-h">Came up more than once:</p>
        <ul class="mk-repeats">${ms.repeats.map((r) => html`<li><span lang="ja">${r.corrected}</span> <span class="muted small">×${r.count}</span></li>`)}</ul>` : ''}
      <p class="small muted">${ms.total} correction${ms.total === 1 ? '' : 's'} this month · ${all.length} in total</p>
    </section>`;
  }

  function results() {
    const list = filterMistakes(all, query);
    if (!all.length) return emptyState('No mistakes collected yet', 'Corrections from your analyzed diary entries and practice sessions are gathered here, grouped by type.');
    if (!list.length) return emptyState('Nothing matches', `No corrections contain “${query}”.`);
    const groups = groupMistakes(list);
    return html`${query ? html`<p class="small muted mk-found">${list.length} match${list.length === 1 ? '' : 'es'}</p>` : ''}
      <nav class="mk-chips" aria-label="Jump to a type">${groups.map((g) => html`<button class="chip" data-jump="${g.type}"><span lang="ja">${label(g.type)[0]}</span> <small>${g.count}</small></button>`)}</nav>
      ${groups.map((g) => {
        const n = shown[g.type] || PAGE;
        const rows = clusterMistakes(g.items);
        return html`<section class="mk-group" data-group="${g.type}" id="mk-${g.type}">
          <h2 class="section-title"><span class="tag tag-${g.type}">${label(g.type)[1]}</span> <span lang="ja">${label(g.type)[0]}</span> <span class="count">${g.count}</span></h2>
          <ul class="mk-list">${rows.slice(0, n).map((m) => html`<li class="card mk-item" data-mid="${m.id}" data-n="${m.count}">
            ${m.count > 1 ? html`<span class="mk-times" title="Made ${m.count} times">×${m.count}</span>` : ''}
            ${diff(m.original, m.corrected)}
            ${m.note ? html`<p class="explain">${m.note}</p>` : ''}
            <p class="mk-meta small muted"><span>${m.count > 1 ? `${m.count} times · ${formatDateShort(m.firstDate)} – ${formatDateShort(m.date)}` : formatDateShort(m.date)}</span> · ${sourceLink(m, app)}</p>
          </li>`)}</ul>
          ${rows.length > n ? html`<button class="btn btn-ghost btn-wide btn-small" data-more="${g.type}">Show ${Math.min(PAGE, rows.length - n)} more (${rows.length - n} hidden)</button>` : ''}
        </section>`;
      })}`;
  }

  function paintResults() {
    const r = root.querySelector('[data-results]');
    if (r) r.innerHTML = String(results());
  }
  function paint() {
    collect();
    root.innerHTML = String(html`
      <header class="page-head"><div><p class="eyebrow">Mistakes · from your feedback</p><h1 lang="ja">間違い</h1></div></header>
      <div class="mk-search">${raw(icons.search)}
        <input class="input" type="search" placeholder="Search corrections (e.g. に, つもり, particle)" aria-label="Search corrections" data-q value="${query}" enterkeyhint="search"></div>
      <div data-summary>${summaryCard()}</div>
      <div data-results aria-live="polite">${results()}</div>`);
  }

  root.addEventListener('input', (ev) => {
    if (!ev.target.matches('[data-q]')) return;
    query = ev.target.value;
    paintResults(); // the input itself is never re-rendered, so focus and IME composition are kept
  });
  root.addEventListener('click', (ev) => {
    const j = ev.target.closest('[data-jump]');
    if (j) {
      const el = root.querySelector(`[data-group="${j.dataset.jump}"]`);
      if (!el && query) { query = ''; root.querySelector('[data-q]').value = ''; paintResults(); }
      root.querySelector(`[data-group="${j.dataset.jump}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const m = ev.target.closest('[data-more]');
    if (m) { shown[m.dataset.more] = (shown[m.dataset.more] || PAGE) + PAGE; paintResults(); }
  });
  const refresh = () => { collect(); const s = root.querySelector('[data-summary]'); if (s) s.innerHTML = String(summaryCard()); paintResults(); };
  offs.push(app.on('entries', refresh), app.on('entry', refresh), app.on('sessions', refresh), app.on('session', refresh));
  paint();
  return () => offs.forEach((f) => f());
}
