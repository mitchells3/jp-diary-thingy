// common.js — shared view fragments.
import { findFixCard, strengthenCard, selfFixCardSpec } from '../feedback.js';
import { html, formatTime, formatDuration, averageScore, isQualifying, formatDateJa } from '../util.js';

export const STATUS_LABEL = {
  saved: 'Saved · not analyzed',
  analyzing: 'Analyzing…',
  done: 'Feedback ready',
  error: 'Needs retry',
};

export function statusPill(entry) {
  const st = entry.analysis ? 'done' : entry.status;
  return html`<span class="pill pill-${st}">${STATUS_LABEL[st] || st}</span>`;
}

export function entryItem(entry, minSeconds, { showDate = false } = {}) {
  const avg = averageScore(entry.analysis?.scores);
  const first = entry.analysis?.transcript?.[0]?.text || entry.prompt?.ja || '';
  const counts = isQualifying(entry, minSeconds);
  return html`<li><a class="entry-item" href="#/entry/${encodeURIComponent(entry.id)}">
    <div class="entry-item-main">
      <div class="entry-item-top">
        <span class="entry-time">${showDate ? formatDateJa(entry.date) + ' ' : ''}${formatTime(entry.createdAt)}</span>
        <span class="entry-dur ${counts ? 'ok' : 'short'}" title="${counts ? 'Counts toward streak' : 'Shorter than the minimum'}">${entry.typed ? `${entry.chars ?? (entry.text || '').length} chars` : formatDuration(entry.durationSec)}</span>
        ${statusPill(entry)}
      </div>
      <div class="entry-item-text" lang="ja">${first}</div>
    </div>
    ${avg != null ? html`<div class="score-badge" aria-label="Average score ${avg}">${avg}</div>` : ''}
  </a></li>`;
}

export function emptyState(title, body) {
  return html`<div class="empty"><p class="empty-title">${title}</p><p class="muted">${body}</p></div>`;
}

/** A diary fix the learner couldn't produce: bring its existing card back now, or make a fix-it card. */
export async function addFixCard(app, entry, c) {
  const ex = findFixCard(app.cards, c);
  if (ex) {
    const next = strengthenCard(ex);
    await app.db.putCards([next]);
    const i = app.cards.findIndex((x) => x.id === ex.id); if (i >= 0) app.cards[i] = next;
    app.emit('cards');
    return;
  }
  const sentence = entry.analysis?.transcript?.[Number(c?.sentenceIndex)]?.text || '';
  const made = await app.addLessonCards([selfFixCardSpec(c, sentence)], entry.id);
  if (made?.length) { // not a lesson card: it comes from the diary
    const fixed = made.map((x) => ({ ...x, lessonId: null, selfFix: true }));
    await app.db.putCards(fixed);
    for (const f of fixed) { const i = app.cards.findIndex((x) => x.id === f.id); if (i >= 0) app.cards[i] = f; }
    app.emit('cards');
  }
}
