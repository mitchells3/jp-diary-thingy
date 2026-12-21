// targets.js — 目標 Targets (Learn hub): every practice target, grouped active / mastered / retired.
// Target text comes from Gemini — everything goes through html``.
import { html, raw, formatDateShort } from '../util.js';
import { MASTER_AFTER } from '../targets.js';
import { icons } from './icons.js';
import { emptyState } from './common.js';

const KIND_LABEL = { grammar: 'Grammar', word: 'Word', expression: 'Expression', correction: 'Say it right' };
const GROUPS = [
  ['active', '練習中', 'Practising', 'One of these is shown on Today. Use it in an entry or a practice session — Gemini checks it.'],
  ['mastered', '習得', 'Mastered', `Used correctly on ${MASTER_AFTER} different days.`],
  ['retired', '休止', 'Retired', 'Not suggested any more. Bring one back whenever you like.'],
];

function sourceLink(t, app) {
  const id = t.sourceEntryId;
  if (!id) return '';
  if (String(id).startsWith('s-')) {
    const s = app.sessions.find((x) => x.id === id);
    return s ? html`<a class="small" href="#/practice/${encodeURIComponent(id)}">From practice: <span lang="ja">${s.scenario?.titleJa || ''}</span> →</a>` : '';
  }
  return app.getEntry(id) ? html`<a class="small" href="#/entry/${encodeURIComponent(id)}">From your diary entry →</a>` : '';
}

function dots(t) {
  const done = Math.min(MASTER_AFTER, (t.correctDates || []).length);
  return html`<span class="tdots" aria-label="${done} of ${MASTER_AFTER} correct uses">${raw(Array.from({ length: MASTER_AFTER }, (_, i) => `<i class="tdot${i < done ? ' on' : ''}"></i>`).join(''))}<span class="small muted">${done}/${MASTER_AFTER}</span></span>`;
}

function item(t, app, todayId) {
  const isToday = t.id === todayId;
  const uses = (t.uses || []).filter((u) => u.used);
  return html`<li class="tg-item ${isToday ? 'tg-today' : ''} tg-${t.status}" data-tid="${t.id}">
    <div class="tg-top">
      <span class="tg-ja" lang="ja">${t.ja}</span>
      ${isToday ? html`<span class="tg-today-badge">今日 · Today</span>` : ''}
      <span class="tkind">${KIND_LABEL[t.kind] || t.kind || ''}</span>
    </div>
    ${t.meaning ? html`<p class="tg-meaning">${t.meaning}</p>` : ''}
    ${t.example ? html`<div class="tg-ex"><p lang="ja">${t.example}</p>${t.exampleEn ? html`<p class="muted small">${t.exampleEn}</p>` : ''}</div>` : ''}
    ${t.why ? html`<p class="small muted tg-why">${t.why}</p>` : ''}
    ${sourceLink(t, app) ? html`<p class="tg-src">${sourceLink(t, app)}</p>` : ''}
    <div class="tg-foot">
      ${dots(t)}
      <span class="small muted">${t.lastPracticed ? `last tried ${formatDateShort(t.lastPracticed)}` : 'not tried yet'}${uses.length ? ` · used ${uses.length}×` : ''}</span>
    </div>
    <div class="tg-actions">
      ${t.status === 'active'
        ? html`${isToday ? '' : html`<button class="btn btn-ghost btn-small" data-ttoday="${t.id}">Use today</button>`}
          <button class="btn btn-ghost btn-small" data-tretire="${t.id}">Retire</button>`
        : html`<button class="btn btn-secondary btn-small" data-treact="${t.id}">Practise again</button>`}
    </div>
  </li>`;
}

export async function render(root, app) {
  const offs = [];
  const open = { mastered: false, retired: false };

  function paint() {
    const s = app.settings;
    const enabled = s.targetsEnabled !== false;
    const today = app.today();
    const todayId = enabled && s.todayTarget?.date === today ? s.todayTarget.id : null;
    const list = app.langTargets().slice().sort((a, b) => (b.id === todayId) - (a.id === todayId) || b.createdAt - a.createdAt);
    const by = (st) => list.filter((t) => t.status === st);
    root.innerHTML = String(html`
      <header class="page-head"><div><p class="eyebrow">Targets · grammar & words to use</p><h1 lang="ja">目標</h1></div></header>
      <section class="card tg-settings" data-targets-card>
        <label class="check"><input type="checkbox" data-tenabled ${enabled ? 'checked' : ''}>
          <span>Show one on Today (<span lang="ja">今日の目標</span>) for me to use in my entry</span></label>
        <p class="small muted">Targets come from Gemini’s feedback on your diary and practice sessions. Use one correctly on ${MASTER_AFTER} different days and it’s mastered.</p>
      </section>
      ${list.length ? GROUPS.map(([st, ja, en, desc]) => {
        const items = by(st);
        if (!items.length) return '';
        const body = html`<p class="small muted tg-desc">${desc}</p><ul class="tg-list">${items.map((t) => item(t, app, todayId))}</ul>`;
        return st === 'active'
          ? html`<section class="tg-group" data-group="${st}"><h2 class="section-title"><span lang="ja">${ja}</span> · ${en} <span class="count">${items.length}</span></h2>${body}</section>`
          : html`<details class="tg-group" data-group="${st}" ${open[st] ? 'open' : ''}><summary class="section-title"><span lang="ja">${ja}</span> · ${en} <span class="count">${items.length}</span></summary>${body}</details>`;
      }) : emptyState('No targets yet', 'After your first analyzed diary entry or practice session, Gemini suggests grammar points and words for you to use. They’ll be listed here.')}
      ${list.length && !by('active').length ? html`<p class="muted small center">No active targets right now — new ones arrive with your next feedback, or tap “Practise again”.</p>` : ''}`);
  }

  root.addEventListener('toggle', (ev) => {
    const d = ev.target.closest?.('details[data-group]');
    if (d) open[d.dataset.group] = d.open;
  }, true);
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-tretire],[data-treact],[data-ttoday]');
    if (!b) return;
    if (b.dataset.tretire) await app.setTargetStatus(b.dataset.tretire, 'retired');
    else if (b.dataset.treact) { await app.setTargetStatus(b.dataset.treact, 'active'); app.toast('Back in your practice list.'); }
    else if (b.dataset.ttoday) { await app.setSetting('todayTarget', { date: app.today(), id: b.dataset.ttoday }); app.toast('Shown on Today.'); }
    paint();
  });
  root.addEventListener('change', async (ev) => {
    if (ev.target.matches('[data-tenabled]')) { await app.setSetting('targetsEnabled', ev.target.checked); paint(); }
  });
  offs.push(app.on('targets', paint));
  // Make sure today's pick exists (it is chosen lazily on Today) so the highlight is right.
  if (app.settings.targetsEnabled !== false) { try { await app.todayTarget(); } catch (e) { console.warn(e); } }
  paint();
  return () => offs.forEach((f) => f());
}
