// lessons.js — 授業 Lessons (Learn hub). A placeholder until the grammar/vocab teaching area is designed with
// the user. No fake lessons: it says what's coming and shows something useful already — the patterns the
// learner is working on (active practice targets) with their examples.
import { html } from '../util.js';
import { LANGS } from '../lang.js';
import { MASTER_AFTER } from '../targets.js';

const KIND_LABEL = { grammar: 'Grammar', word: 'Word', expression: 'Expression', correction: 'Say it right' };

export async function render(root, app) {
  const offs = [];
  function paint() {
    const lang = app.lang();
    const active = app.langTargets().filter((t) => t.status === 'active').sort((a, b) => b.createdAt - a.createdAt);
    const ko = LANGS.ko;
    root.innerHTML = String(html`
      <header class="page-head"><div><p class="eyebrow">Lessons · coming soon</p><h1 lang="ja">授業</h1></div></header>

      <section class="card lessons-soon">
        <p class="label">準備中 · In the works</p>
        <h2 class="card-title">Short grammar & vocabulary lessons</h2>
        <p>This is where the app will <b>teach</b> new things — not just correct what you said. The plan:</p>
        <ul class="soon-list">
          <li><b>Grammar points</b> at your level (${app.settings.level || 'N3'}) explained simply, with natural examples you can hear.</li>
          <li><b>Important vocabulary</b> for the topics you actually talk about.</li>
          <li>Each lesson ends by <b>using it out loud</b> — in a diary entry or a 練習 session, so it sticks.</li>
          <li><span lang="ko">${ko.name}</span> ${ko.en} lessons later, in the same format.</li>
        </ul>
        <p class="small muted">How lessons work will be designed together with you before anything is built — so nothing here is a placeholder lesson pretending to be real.</p>
      </section>

      <h2 class="section-title">取り組み中 · Patterns you’re working on</h2>
      ${active.length ? html`<ul class="lesson-pats">${active.map((t) => html`<li class="card lp">
          <div class="lp-top"><span class="lp-ja" lang="${lang}">${t.ja}</span><span class="tkind">${KIND_LABEL[t.kind] || ''}</span>
            <span class="small muted lp-prog">${(t.correctDates || []).length}/${MASTER_AFTER}</span></div>
          ${t.meaning ? html`<p class="lp-meaning">${t.meaning}</p>` : ''}
          ${t.example ? html`<div class="tg-ex"><p lang="${lang}">${t.example}</p>${t.exampleEn ? html`<p class="small muted">${t.exampleEn}</p>` : ''}</div>` : ''}
          ${t.why ? html`<p class="small muted">${t.why}</p>` : ''}
        </li>`)}</ul>
        <p class="small muted center"><a href="#/targets">Manage all targets →</a></p>`
        : html`<div class="empty"><p class="empty-title">Nothing yet</p><p class="muted">When Gemini gives you feedback, it suggests grammar points and words to use next. They’ll appear here with examples.</p>
          <a class="btn btn-secondary" href="#/today">Record today’s entry</a></div>`}`);
  }
  offs.push(app.on('targets', paint));
  paint();
  return () => offs.forEach((f) => f());
}
