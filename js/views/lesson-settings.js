// lesson-settings.js — #/lessons/settings: daily time, goals, custom topics, split, explanation language.
import { activeLang } from '../lang.js';
import { html, raw } from '../util.js';
import * as E from '../lessons-engine.js';
import { icons } from './icons.js';
import { lessonSettings, loadLessonContent } from './lessons.js';

const MIN_HELP = {
  5: '5 min ≈ one grammar point one day, a set of 6 words the next.',
  10: '10 min ≈ 1 grammar point + 6 words. Do them together or at different times.',
  15: '15 min ≈ 1 grammar point + 10 words.',
  20: '20+ min ≈ 2 grammar points + 10 words.',
};
const LEVEL_INFO = {
  auto: ['Automatic', 'English first, moving to Japanese as you master patterns'],
  en: ['English', 'Explanations in English, examples in Japanese'],
  mixed: ['Mixed', 'Japanese headings; easy-Japanese explanation one tap away'],
  ja: ['Japanese', 'Easy-Japanese explanations; English one tap away'],
};

const study = (t) => (activeLang() === 'ko' ? t.replace(/Japanese/g, 'Korean') : t);

export async function render(root, app) {
  const content = await loadLessonContent(app).catch(() => null);
  const goals = content?.goals || E.FALLBACK_GOALS;
  const cur = lessonSettings(app);
  const draft = { ...cur, goals: cur.goals.slice(), topics: cur.topics.slice() };
  const mastered = E.masteredCount(app.langProgress(), app.langTargets());
  const autoNow = E.ladderMode('auto', mastered);
  let adding = false;

  function paint() {
    const mins = E.MINUTE_OPTIONS;
    root.innerHTML = String(html`
      <div class="lp-top">
        <a class="lp-close" href="#/lessons" aria-label="Close lesson settings">${raw(icons.close)}</a>
        <span class="lp-step">Lesson settings</span><span class="lp-spacer"></span>
      </div>
      <div class="lp-head"><h1>Make lessons fit you</h1>
        <p class="muted">Time and goals decide how much you get each day and which words come first.</p></div>

      <section class="card ls-card" aria-labelledby="lset-time">
        <span id="lset-time" class="ls-card-title">Daily lesson time</span>
        <div class="seg" role="radiogroup" aria-labelledby="lset-time">
          ${mins.map((m) => html`<button type="button" role="radio" class="seg-btn${draft.minutes === m ? ' on' : ''}" aria-checked="${draft.minutes === m}" data-min="${m}">${m === 20 ? '20+' : `${m} min`}</button>`)}
        </div>
        <p class="small muted">${MIN_HELP[draft.minutes] || MIN_HELP[10]}</p>
        <label class="check"><input type="checkbox" data-split ${draft.split ? 'checked' : ''}> <span>Do grammar and words separately <span class="muted small">(two buttons instead of one lesson)</span></span></label>
      </section>

      <section class="card ls-card" aria-labelledby="lset-goals">
        <span id="lset-goals" class="ls-card-title">What do you want Japanese for?</span>
        <div class="goal-list">
          ${Object.entries(goals).map(([id, g]) => { const on = draft.goals.includes(id); return html`<button type="button" class="goal${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-goal="${id}">
            <span class="goal-box" aria-hidden="true">${on ? raw(icons.check) : ''}</span>
            <span class="goal-text"><b><span lang="ja">${g.ja}</span> ${g.en}</b>${g.desc ? html`<span class="small muted">${g.desc}</span>` : ''}</span></button>`; })}
        </div>
        ${draft.topics.length ? html`<div class="topic-chips">${draft.topics.map((t, i) => html`<span class="chip">${t}<button type="button" class="chip-x" data-deltopic="${i}" aria-label="Remove ${t}">×</button></span>`)}</div>` : ''}
        ${adding ? html`<form class="topic-add" data-topicform><input class="input" data-topic maxlength="40" placeholder="e.g. anime, cooking, football" aria-label="Your own topic">
            <button class="btn btn-secondary btn-small" type="submit">Add</button></form>`
          : html`<button type="button" class="topic-new" data-addtopic>＋ Add your own topic (anime, cooking…)</button>`}
        <p class="small muted">Your topics pick matching words from the lesson content when there are any.</p>
      </section>

      <section class="card ls-card">
        <span class="ls-card-title">Already know a lot?</span>
        <p class="small muted">Tick off grammar and words you know — e.g. all of Tae Kim’s guide in one tap — and lessons skip straight to new material.</p>
        <a class="btn btn-secondary" href="#/lessons/known">Mark what you already know</a>
      </section>

      <section class="card ls-card" aria-labelledby="lset-lang">
        <span id="lset-lang" class="ls-card-title">Explanation language</span>
        <div class="lvl-list">
          ${E.JA_LEVELS.map((l) => html`<label class="lvl${draft.jaLevel === l ? ' on' : ''}"><input type="radio" name="jalevel" value="${l}" data-jalevel ${draft.jaLevel === l ? 'checked' : ''}>
            <span><b>${study(LEVEL_INFO[l][0])}</b>${l === 'auto' ? html` <span class="small muted">(now: ${study(LEVEL_INFO[autoNow][0])} · ${mastered} mastered)</span>` : ''}<br><span class="small muted">${study(LEVEL_INFO[l][1])}</span></span></label>`)}
        </div>
      </section>

      <div class="lp-foot"><button class="btn btn-primary btn-wide" data-save>Save</button></div>`);
    if (adding) root.querySelector('[data-topic]')?.focus();
  }

  function addTopic(v) {
    const t = String(v || '').trim().slice(0, 40);
    if (t && !draft.topics.some((x) => x.toLowerCase() === t.toLowerCase()) && draft.topics.length < 12) draft.topics.push(t);
    adding = false; paint();
  }

  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.min) { draft.minutes = Number(b.dataset.min); paint(); }
    else if (b.dataset.goal) {
      const id = b.dataset.goal;
      draft.goals = draft.goals.includes(id) ? draft.goals.filter((g) => g !== id) : draft.goals.concat(id);
      paint();
    } else if (b.matches('[data-addtopic]')) { adding = true; paint(); }
    else if (b.dataset.deltopic != null) { draft.topics.splice(Number(b.dataset.deltopic), 1); paint(); }
    else if (b.matches('[data-save]')) {
      b.disabled = true;
      const pending = root.querySelector('[data-topic]')?.value;
      if (pending) addTopic(pending);
      await app.setSetting('lessonMinutes', draft.minutes);
      await app.setSetting('lessonGoals', draft.goals);
      await app.setSetting('lessonTopics', draft.topics);
      await app.setSetting('lessonSplit', draft.split);
      await app.setSetting('lessonJaLevel', draft.jaLevel);
      app.toast('Lesson settings saved.');
      app.navigate('#/lessons');
    }
  });
  root.addEventListener('submit', (ev) => {
    if (!ev.target.matches('[data-topicform]')) return;
    ev.preventDefault();
    addTopic(root.querySelector('[data-topic]')?.value);
  });
  root.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && (ev.isComposing || ev.keyCode === 229)) ev.preventDefault(); // never submit mid-IME
  });
  root.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.matches('[data-split]')) draft.split = t.checked;
    else if (t.matches('[data-jalevel]')) { draft.jaLevel = t.value; paint(); }
  });
  paint();
  return () => {};
}
