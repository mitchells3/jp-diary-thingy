// lesson-known.js — 授業 "What you already know": tick off grammar points and words in bulk so lessons skip them.
// Route: #/lessons/known. Grammar is grouped by curriculum band (Tae Kim's guide, more N3, N2, N1, spoken Japanese);
// words by goal → topic. Saving writes progress records: ticked → 'known'; unticked (was 'known') → 'new'.
// Items learned in lessons ('learning' / 'mastered') are shown as learned and not changed here.
import { activeLang } from '../lang.js';
import { html, raw } from '../util.js';
import * as E from '../lessons-engine.js';
import { icons } from './icons.js';
import { topicLabel, loadLessonContent } from './lessons.js';

const KO_BANDS = [{ id: 'ko', label: 'Beginner path', sub: 'Korean starter grammar, in order', test: () => true }];
const BANDS = [
  { id: 'tk', label: 'Tae Kim’s guide', sub: 'Late N4 → N3, in his order', test: (o) => o < 10000 },
  { id: 'n3', label: 'More N3', sub: 'Beyond Tae Kim', test: (o) => o >= 10000 && o < 20000 },
  { id: 'n2', label: 'N2', sub: '', test: (o) => o >= 20000 && o < 30000 },
  { id: 'n1', label: 'N1', sub: '', test: (o) => o >= 30000 && o < 40000 },
  { id: 'sp', label: 'Spoken Japanese', sub: 'Casual forms friends use', test: (o) => o >= 40000 },
];

export async function render(root, app) {
  root.innerHTML = '<p class="muted small lp-loading">Loading…</p>';
  const content = await loadLessonContent(app);
  const lang = app.lang();
  if (!content) {
    root.innerHTML = String(html`<p class="muted">Lesson content couldn’t load. <a href="#/lessons">Back</a></p>`);
    return () => {};
  }
  const points = content.points || [];
  const items = content.items || [];
  const status = (id) => app.getProgress(id)?.status || 'new';
  const learned = (id) => ['learning', 'mastered'].includes(status(id));
  // draft: id -> true (known) for everything currently known
  const draft = new Set([...points, ...items].map((x) => x.id).filter((id) => status(id) === 'known'));
  let tab = 'grammar';
  const open = new Set(['tk']);

  const grammarGroups = (activeLang() === 'ko' ? KO_BANDS : BANDS).map((b) => ({ ...b, list: points.filter((p) => b.test(Number(p.order) || 0)) })).filter((g) => g.list.length);
  const wordGroups = [];
  for (const [gid, g] of Object.entries(content.goals || {})) {
    const byTopic = new Map();
    for (const it of items) {
      if ((it.goals || [])[0] !== gid) continue;
      if (!byTopic.has(it.topic)) byTopic.set(it.topic, []);
      byTopic.get(it.topic).push(it);
    }
    for (const [t, list] of byTopic) wordGroups.push({ id: `${gid}:${t}`, label: `${g.ja} ${topicLabel(t)}`, sub: g.en.replace(/ &.*$/, ''), list });
  }

  function row(x, kind) {
    const isLearned = learned(x.id);
    const on = isLearned || draft.has(x.id);
    const main = kind === 'g' ? x.title : x.word;
    const sub = kind === 'g' ? x.meaning : `${x.reading !== x.word ? `${x.reading} · ` : ''}${x.meaning}`;
    return html`<label class="kn-row${isLearned ? ' learned' : ''}">
      <input type="checkbox" data-kn="${x.id}" ${on ? 'checked' : ''} ${isLearned ? 'disabled' : ''}>
      <span class="kn-main" lang="${lang}">${main}</span>
      <span class="kn-sub small muted">${isLearned ? 'learned in a lesson · ' : ''}${sub}</span></label>`;
  }
  function group(g, kind) {
    const n = g.list.filter((x) => learned(x.id) || draft.has(x.id)).length;
    const isOpen = open.has(g.id);
    return html`<section class="card kn-group">
      <button type="button" class="kn-head" data-toggle="${g.id}" aria-expanded="${isOpen}">
        <span><b>${g.label}</b>${g.sub ? html` <span class="small muted">· ${g.sub}</span>` : ''}</span>
        <span class="small muted">${n} / ${g.list.length} known</span></button>
      ${isOpen ? html`<div class="kn-bulk"><button type="button" class="btn btn-ghost btn-small" data-all="${g.id}">I know all of these</button>
          <button type="button" class="btn btn-ghost btn-small" data-none="${g.id}">Clear</button></div>
        <div class="kn-list">${g.list.map((x) => row(x, kind))}</div>` : ''}
    </section>`;
  }
  const groups = () => (tab === 'grammar' ? grammarGroups : wordGroups);

  function paint() {
    const y = window.scrollY;
    root.innerHTML = String(html`
      <div class="lp-top"><a class="lp-close" href="#/lessons/settings" aria-label="Back to lesson settings">${raw(icons.close)}</a>
        <span class="lp-step">Lesson settings · What you know</span><span class="lp-spacer"></span></div>
      <header class="lp-head"><h1>What do you already know?</h1>
        <p class="muted">Tick what you’re comfortable with and lessons will skip it. Not sure? Leave it — the first steps of a lesson also have “I know this”.</p></header>
      <div class="seg kn-tabs" role="tablist">
        <button type="button" role="tab" class="seg-btn${tab === 'grammar' ? ' on' : ''}" aria-selected="${tab === 'grammar'}" data-tab="grammar">文法 Grammar · ${points.length}</button>
        <button type="button" role="tab" class="seg-btn${tab === 'words' ? ' on' : ''}" aria-selected="${tab === 'words'}" data-tab="words">単語 Words · ${items.length}</button>
      </div>
      ${groups().map((g) => group(g, tab === 'grammar' ? 'g' : 'w'))}
      <div class="lp-foot"><button class="btn btn-primary btn-wide" data-save>Save</button></div>`);
    window.scrollTo(0, y);
  }

  root.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!t.matches('[data-kn]')) return;
    if (t.checked) draft.add(t.dataset.kn); else draft.delete(t.dataset.kn);
    paint();
  });
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b)) return;
    const find = (id) => groups().find((g) => g.id === id);
    if (b.dataset.tab) { tab = b.dataset.tab; open.clear(); if (tab === 'grammar') open.add('tk'); paint(); }
    else if (b.dataset.toggle) { open.has(b.dataset.toggle) ? open.delete(b.dataset.toggle) : open.add(b.dataset.toggle); paint(); }
    else if (b.dataset.all) { for (const x of find(b.dataset.all)?.list || []) if (!learned(x.id)) draft.add(x.id); paint(); }
    else if (b.dataset.none) { for (const x of find(b.dataset.none)?.list || []) draft.delete(x.id); paint(); }
    else if (b.matches('[data-save]')) {
      b.disabled = true;
      const recs = [];
      for (const [list, kind] of [[points, 'grammar'], [items, 'vocab']]) {
        for (const x of list) {
          if (learned(x.id)) continue;
          const was = status(x.id) === 'known';
          const now = draft.has(x.id);
          if (now && !was) recs.push(E.progressAfter(app.getProgress(x.id), { id: x.id, kind, lang, source: 'curriculum', status: 'known', finished: false }));
          else if (!now && was) recs.push({ ...app.getProgress(x.id), status: 'new' });
        }
      }
      try {
        if (recs.length) await app.saveProgress(recs);
        // today's plan follows the new queue unless a lesson is already under way
        const snap = app.settings.lessonPlan;
        if (snap && recs.some((r) => [...(snap.grammar || []), ...(snap.words || [])].some((x) => x.id === r.id))) {
          const res = app.settings.lessonResume || {};
          const today = new Date().toLocaleDateString('sv');
          const doneToday = [...(snap.grammar || []), ...(snap.words || [])].some((x) => (app.getProgress(x.id)?.doneDates || []).includes(today));
          if (!res.grammar && !res.words && !doneToday) await app.setSetting('lessonPlan', null);
        }
        app.toast(recs.length ? `Saved — ${draft.size} item${draft.size === 1 ? '' : 's'} marked as known.` : 'Nothing changed.');
        app.navigate('#/lessons');
      } catch (e) {
        b.disabled = false;
        app.toast(`Couldn’t save: ${e?.message || e}`, { kind: 'error' });
      }
    }
  });
  paint();
  return () => {};
}
