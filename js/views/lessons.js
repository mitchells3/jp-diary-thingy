// lessons.js — 授業 Lessons (Learn hub): today's plan, coming up, pace line; also routes the lesson sub-screens.
//   #/lessons                 → today's plan (this file)
//   #/lessons/grammar/<id>    → grammar lesson player (7 steps)        js/views/lesson-player.js
//   #/lessons/words           → words lesson player (3 steps)          js/views/lesson-player.js
//   #/lessons/settings        → lesson settings                        js/views/lesson-settings.js
// Content (js/content/index.js) and lesson-ai.js load on demand; everything works offline with static content.
import { html, raw, localDateStr, parseLocalDate, collectMistakes } from '../util.js';
import * as E from '../lessons-engine.js';
import { icons } from './icons.js';
import * as player from './lesson-player.js';
import * as settingsView from './lesson-settings.js';
import * as M from '../mixed.js'; // v7 mixed review (pure)
import * as R from '../retention.js'; // v7 "does it stick": comes-back slot + This week card

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const TOPIC_LABEL = {
  hotel: 'At the hotel', restaurant: 'At a restaurant', shopping: 'Shopping', transport: 'Getting around',
  sightseeing: 'Sightseeing', problems: 'Problems & help', daily: 'Daily life', feelings: 'Feelings', plans: 'Making plans',
  social: 'Social media', school: 'School', work: 'At work', phone: 'On the phone', customers: 'With customers',
  verbs: 'Useful verbs', adverbs: 'Useful adverbs', describing: 'Describing things', ideas: 'Ideas & opinions',
  onsen: 'At the onsen', konbini: 'At the konbini', pharmacy: 'At the pharmacy', airport: 'At the airport', money: 'Money & paying',
  directions: 'Asking the way', weather: 'Weather', food: 'Food & eating out', hobbies: 'Hobbies', relationships: 'Relationships',
  online: 'Phones & online', slang: 'Casual words', serving: 'Restaurant job', register: 'At the register', office: 'In the office',
  shifts: 'Shifts & schedules', email: 'Work emails', everyday: 'Everyday words', actions: 'Actions', mind: 'Thinking & deciding',
  manner: 'How things happen', time: 'Time', senses: 'Senses', people: 'People', emotions: 'Emotions', change: 'Change',
  society: 'Society', career: 'Work & career', learning: 'Study', media: 'News & media', finance: 'Money & economy',
  health: 'Health', nature: 'Nature',
};
export const topicLabel = (t) => TOPIC_LABEL[t] || (t ? String(t).charAt(0).toUpperCase() + String(t).slice(1).replace(/[-_]/g, ' ') : '');

/** Lesson settings with defaults (settings may predate v4). */
export function lessonSettings(app) {
  const s = app.settings || {};
  const pick = (k) => (s[k] === undefined || s[k] === null ? E.LESSON_DEFAULTS[k] : s[k]);
  return {
    minutes: Number(pick('lessonMinutes')) || 10,
    goals: Array.isArray(pick('lessonGoals')) ? pick('lessonGoals') : E.LESSON_DEFAULTS.lessonGoals,
    topics: Array.isArray(pick('lessonTopics')) ? pick('lessonTopics') : [],
    split: !!pick('lessonSplit'),
    jaLevel: E.JA_LEVELS.includes(pick('lessonJaLevel')) ? pick('lessonJaLevel') : 'auto',
  };
}

/** Content for the current language: { points, items, goals, byId } or null when unavailable. */
export async function loadLessonContent(app) {
  const m = await app.loadContent();
  if (!m) return null;
  const lang = app.lang();
  let points = [], items = [];
  try { points = Array.isArray(m.grammarFor?.(lang)) ? m.grammarFor(lang) : []; } catch (e) { console.warn('grammarFor failed', e); }
  try { items = Array.isArray(m.vocabFor?.(lang)) ? m.vocabFor(lang) : []; } catch (e) { console.warn('vocabFor failed', e); }
  points = points.filter((p) => p && p.id && p.title);
  items = items.filter((it) => it && it.id && it.word);
  const goals = E.goalsFor(m.GOALS && typeof m.GOALS === 'object' ? m.GOALS : E.FALLBACK_GOALS, lang);
  const byId = new Map([...points, ...items].map((x) => [x.id, x]));
  return { points, items, goals, byId };
}

/**
 * Everything the lesson screens need: content, queues, today's plan (a snapshot kept stable for the day in
 * settings.lessonPlan, rebuilt when the lesson settings change), the language-ladder mode.
 */
export async function lessonData(app, { rebuild = false } = {}) {
  const content = await loadLessonContent(app);
  const ls = lessonSettings(app);
  const today = localDateStr();
  const mode = app.lang() === 'ko' ? 'en' : E.ladderMode(ls.jaLevel, E.masteredCount(app.langProgress(), app.langTargets())); // v8 Korean: beginner → English
  if (!content) return { content: null, ls, today, mode, gq: [], vq: [], plan: null };
  const mistakes = collectMistakes(app.langEntries(), app.langSessions());
  const sentences = E.learnerSentences(app.langEntries(), app.langSessions());
  const progress = app.langProgress();
  let comeback = null, retention = [];
  try { // v7: one learned point that isn't sticking comes back (after weak points, before new ones; max one a day)
    retention = R.grammarRetention({ points: content.points, progress, entries: app.langEntries(), sessions: app.langSessions(), mistakes });
    comeback = R.comebackListFor ? R.comebackListFor({ rows: retention, progress, date: today }) : R.comebackFor({ rows: retention, progress, date: today });
  } catch (e) { console.warn('retention skipped', e); }
  const gq = E.grammarQueue({ points: content.points, progress, mistakes, targets: app.langTargets(), sentences,
    avoided: E.avoidedPatterns(app.langSessions()), comeback, level: app.settings.level || 'N3' });
  const customIds = E.matchTopics(content.items, ls.topics);
  const vq = E.vocabQueue({ items: content.items, progress, goals: ls.goals, customIds, mistakes, sentences, date: today, goalInfo: content.goals, level: app.settings.level || 'N3' });

  const sig = JSON.stringify([ls.minutes, ls.goals, ls.topics, app.lang(), app.settings.level || 'N3', 'q2']); // q2: level-aware weak points
  const snap = app.settings.lessonPlan;
  let plan;
  // Keep the day's plan stable once the learner has engaged with it (something started or finished today);
  // until then it follows the latest data (e.g. a diary entry with new mistakes moves a weak point to the front).
  const res = app.settings.lessonResume || {};
  const engaged = !!snap && [...(snap.grammar || []), ...(snap.words || [])].some((x) => (app.getProgress(x.id)?.doneDates || []).includes(today)
    || res.grammar?.id === x.id || (res.words?.ids || []).includes(x.id));
  if (!rebuild && snap && snap.date === today && snap.sig === sig && engaged) {
    const resolve = (list, kind) => (list || []).map((x) => {
      const obj = content.byId.get(x.id);
      return obj ? { ...x, [kind]: obj } : null;
    }).filter(Boolean);
    plan = { date: today, minutes: ls.minutes, grammar: resolve(snap.grammar, 'point'), words: resolve(snap.words, 'item') };
    plan.estMinutes = E.estimateMinutes(plan.grammar.length, plan.words.length);
  } else {
    plan = E.dailyPlan({ minutes: ls.minutes, date: today, gq, vq });
    // "Do more today" extras survive a rebuild on the same day
    const extra = snap?.date === today && snap.extra ? snap.extra : null;
    if (extra?.g) plan.grammar = [...plan.grammar, ...gq.filter((x) => !plan.grammar.includes(x)).slice(0, extra.g)];
    if (extra?.w) plan.words = [...plan.words, ...E.pickWords(vq.filter((x) => !plan.words.includes(x)), extra.w)];
    if (extra) plan.estMinutes = E.estimateMinutes(plan.grammar.length, plan.words.length);
    const slim = (x) => ({ id: x.id, source: x.source, reason: x.reason, goal: x.goal || '' });
    const next = { date: today, sig, grammar: plan.grammar.map(slim), words: plan.words.map(slim), ...(extra ? { extra } : {}) };
    if (JSON.stringify(next) !== JSON.stringify(snap)) await app.setSetting('lessonPlan', next);
  }
  return { content, ls, today, mode, gq, vq, plan, retention };
}

/** Replace one grammar point in today's plan (after "I know this"). */
export async function dropFromPlan(app, id) {
  const snap = app.settings.lessonPlan;
  if (!snap) return;
  if (!(snap.grammar || []).some((x) => x.id === id)) return;
  const data = await lessonData(app); // the queue already skips `id` (its progress is 'known')
  const keep = (snap.grammar || []).filter((x) => x.id !== id);
  const next = data.gq.find((x) => x.id !== id && !keep.some((k) => k.id === x.id));
  const grammar = keep.concat(next ? [{ id: next.id, source: next.source, reason: next.reason, goal: '' }] : []);
  await app.setSetting('lessonPlan', { ...app.settings.lessonPlan, grammar });
}

/** After "I already know this" on a word: replace it in today's plan with the next queued word (same topic first). */
export async function replaceWordInPlan(app, id, currentIds = []) {
  const data = await lessonData(app); // the queue already skips `id` (its progress is 'known')
  const snap = app.settings.lessonPlan;
  const taken = new Set([...(currentIds || []), ...((snap?.words || []).map((x) => x.id))]);
  const topic = data.content?.byId.get(id)?.topic;
  const free = data.vq.filter((x) => !taken.has(x.id) && !isDoneToday(app, x.id));
  const next = free.find((x) => x.item.topic === topic) || free[0] || null;
  if (snap) {
    const words = (snap.words || []).map((x) => (x.id === id ? (next ? { id: next.id, source: next.source, reason: next.reason, goal: next.goal || '' } : null) : x)).filter(Boolean);
    await app.setSetting('lessonPlan', { ...app.settings.lessonPlan, words });
  }
  return next;
}

/** "Do more today": add one more grammar point or another word set to today's plan, beyond the daily time. */
export async function addMore(app, kind) {
  const data = await lessonData(app);
  const snap = app.settings.lessonPlan;
  if (!snap || !data.plan) return null;
  const slim = (x) => ({ id: x.id, source: x.source, reason: x.reason, goal: x.goal || '' });
  const extra = { g: 0, w: 0, ...(snap.extra || {}) };
  if (kind === 'grammar') {
    const next = data.gq.find((x) => !(snap.grammar || []).some((g) => g.id === x.id));
    if (!next) return null;
    extra.g++;
    await app.setSetting('lessonPlan', { ...snap, grammar: [...(snap.grammar || []), slim(next)], extra });
    return { kind, id: next.id };
  }
  const inPlan = new Set((snap.words || []).map((x) => x.id));
  const more = E.pickWords(data.vq.filter((x) => !inPlan.has(x.id) && !isDoneToday(app, x.id)), 6);
  if (!more.length) return null;
  extra.w += more.length;
  await app.setSetting('lessonPlan', { ...snap, words: [...(snap.words || []), ...more.map(slim)], extra });
  return { kind, ids: more.map((x) => x.id) };
}

export const isDoneToday = (app, id) => (app.getProgress(id)?.doneDates || []).includes(localDateStr());

/** Small summary for the Today nudge: null when there's nothing to do. */
export async function todaySummary(app) {
  const d = await lessonData(app);
  if (!d.content || !d.plan) return null;
  const g = d.plan.grammar.filter((x) => !isDoneToday(app, x.id));
  const w = d.plan.words.filter((x) => !isDoneToday(app, x.id));
  if (!g.length && !w.length) return null;
  return { grammar: g.map((x) => x.point.title), words: w.length, minutes: d.plan.estMinutes };
}

/** v7: css/report.css (plan-row "comes back" chip + This week card); index.html may already link it. */
export function ensureReportCss() {
  if (typeof document === 'undefined' || document.querySelector('link[href$="css/report.css"]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/report.css', import.meta.url).href; document.head.appendChild(l);
}
/** v7: small "This week" link card → #/report (lessons done, points sticking, points to bring back). */
function weekCard(app, d) {
  ensureReportCss();
  let w = null;
  try { w = R.weekNumbers({ entries: app.langEntries(), sessions: app.langSessions(), progress: app.langProgress(), cards: app.langCards(), listenLog: app.langListenLog(), today: d.today }); } catch { return ''; }
  const rows = d.retention || [];
  const using = rows.filter((r) => r.status === 'using').length;
  const back = rows.filter((r) => r.status === 'unused' || r.status === 'shaky').length;
  if (!w.entries && !w.lessons && !w.sessions && !w.clips && !rows.length) return '';
  const bits = [`${w.lessons} lesson${w.lessons === 1 ? '' : 's'}`, `${w.entries} entr${w.entries === 1 ? 'y' : 'ies'}`];
  if (rows.length) bits.push(`${using} sticking`);
  if (back) bits.push(`${back} to bring back`);
  return html`<a class="card rt-week-card" href="#/report" data-week-card><span class="ls-card-title">This week</span>
    <span class="small muted">${bits.join(' · ')}</span><span class="rt-week-go" aria-hidden="true">›</span></a>`;
}

function dateLabel(today) {
  const d = parseLocalDate(today);
  return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
}

/** v7 "Mixed review" entry: learned patterns shuffled together (js/mixed.js · #/lessons/mixed). */
function mixedCard(app, d) {
  const n = M.learnedCount(d.content?.points || [], app.langProgress());
  if (!n) return '';
  const res = app.settings.mixedResume;
  const paused = res && res.v === 1 && res.date === localDateStr() && !res.empty && (res.ans || []).length > 0;
  return html`<section class="card ls-card ls-mixed" data-mixed-card aria-labelledby="ls-mixed-h">
    <div class="ls-plan-head"><span id="ls-mixed-h" class="ls-card-title">Mixed review</span><span class="small muted">about ${M.MIXED_MINUTES} min</span></div>
    <span class="small muted">${n} pattern${n === 1 ? '' : 's'} you’ve learned, shuffled — the ones that get confused side by side.</span>
    <a class="btn btn-secondary" data-mixed href="#/lessons/mixed">${paused ? 'Resume mixed review' : 'Start mixed review'}</a></section>`;
}

export async function render(root, app, param) {
  const p = String(param || '');
  if (p === 'settings') return settingsView.render(root, app);
  if (p === 'known') return (await import('./lesson-known.js')).render(root, app);
  if (p === 'mixed') return (await import('./mixed.js')).render(root, app); // v7 interleaved review
  if (p === 'words') return player.renderWords(root, app);
  if (p.startsWith('grammar/')) return player.renderGrammar(root, app, p.slice('grammar/'.length));

  const offs = [];
  let alive = true;
  root.innerHTML = String(html`<header class="page-head"><div><p class="eyebrow">授業 · Lessons</p><h1 lang="ja">今日の授業</h1></div></header>
    <p class="muted small" data-ls-loading>Loading today’s plan…</p>`);

  async function paint() {
    const d = await lessonData(app);
    if (!alive) return;
    const lang = app.lang();
    const today = d.today;
    const head = html`<header class="page-head"><div><p class="eyebrow">授業 · Lessons · ${dateLabel(today)}</p><h1 lang="ja">今日の授業</h1></div></header>`;
    if (!d.content || (!d.content.points.length && !d.content.items.length)) {
      root.innerHTML = String(html`${head}<section class="card ls-card">
        <p class="ls-card-title">Lessons couldn’t load</p>
        <p class="muted">The lesson content isn’t available right now. Check your connection and reload the app — it’s saved for offline use after the first load.</p>
        <a class="btn btn-secondary" href="#/review">Go to Review</a></section>`);
      return;
    }
    const { plan, ls } = d;
    const resume = app.settings.lessonResume || {};
    const gRows = plan.grammar.map((x) => {
      const done = isDoneToday(app, x.id);
      const r = resume.grammar?.id === x.id && !done ? resume.grammar : null;
      return html`<div class="ls-row${done ? ' done' : ''}">
        <span class="ls-badge ls-badge-g" lang="ja" aria-hidden="true">文法</span>
        <div class="ls-row-main">
          <span class="ls-title" lang="${lang}">${x.point.title}${done ? html` <span class="ls-check" aria-label="done">${raw(icons.check)}</span>` : ''}</span>
          <span class="ls-sub">“${x.point.meaning}”</span>
          ${x.source === 'weak' ? html`<span class="ls-why ls-why-weak">Your weak point · ${x.reason}</span>`
            : x.source === 'comeback' ? html`<span class="ls-why ls-why-back" data-comeback>Comes back · ${x.reason}</span>`
            : html`<span class="ls-why">${/^Easier/.test(x.reason || '') ? x.reason : lang === 'ko' ? 'Next on the beginner path' : html`Next in Tae Kim order${x.point.level ? ` · ${x.point.level}` : ''}`}</span>`}
          ${r ? html`<span class="ls-resume small">Paused at step ${r.step} of 7</span>` : ''}
          ${done ? '' : html`<button type="button" class="ls-known small" data-known="${x.id}" aria-label="I already know ${x.point.title} — skip it">✓ I already know this</button>`}
        </div></div>`;
    });
    const wDone = plan.words.length && plan.words.every((x) => isDoneToday(app, x.id));
    const w0 = plan.words[0];
    const goalInfo = w0 ? d.content.goals[w0.goal] : null;
    const topic = w0 ? topicLabel(w0.item.topic) : '';
    const sameTopic = w0 && plan.words.every((x) => x.item.topic === w0.item.topic);
    const wRow = plan.words.length ? html`<div class="ls-row${wDone ? ' done' : ''}">
        <span class="ls-badge ls-badge-w" lang="ja" aria-hidden="true">単語</span>
        <div class="ls-row-main">
          <span class="ls-title ls-title-w">${plan.words.length} words${goalInfo ? html` · <span lang="ja">${goalInfo.ja}</span>` : ''}${sameTopic && topic ? ` ${topic}` : ''}${wDone ? html` <span class="ls-check" aria-label="done">${raw(icons.check)}</span>` : ''}</span>
          <span class="ls-sub" lang="${lang}">${plan.words.map((x) => x.item.word).join(' · ')}</span>
          <span class="ls-why">${w0.source === 'weak' ? 'Words you reached for' : w0.reason}</span>
          ${resume.words && !wDone ? html`<span class="ls-resume small">Paused — pick up where you left off</span>` : ''}
        </div></div>` : '';
    const gTodo = plan.grammar.filter((x) => !isDoneToday(app, x.id));
    const allDone = !gTodo.length && (!plan.words.length || wDone);
    let actions;
    if (allDone) {
      actions = html`<p class="ls-done-line">${raw(icons.check)} Done for today. Use it tonight — in your diary or a 練習 session.</p>`;
    } else if (ls.split || !gTodo.length || !plan.words.length || wDone) {
      actions = html`<div class="ls-actions">
        ${gTodo[0] ? html`<a class="btn btn-primary" data-start-g href="#/lessons/grammar/${encodeURIComponent(gTodo[0].id)}">${resume.grammar?.id === gTodo[0].id ? 'Resume grammar' : 'Start grammar'}</a>` : ''}
        ${plan.words.length && !wDone ? html`<a class="btn ${gTodo[0] ? 'btn-secondary' : 'btn-primary'}" data-start-w href="#/lessons/words">${resume.words ? 'Resume words' : 'Start words'}</a>` : ''}</div>`;
    } else {
      const resumeG = resume.grammar?.id === gTodo[0].id;
      actions = html`<a class="btn btn-primary btn-wide" data-start href="#/lessons/grammar/${encodeURIComponent(gTodo[0].id)}">${resumeG ? 'Resume lesson' : 'Start lesson'}</a>`;
    }
    const coming = E.comingUp(d.gq, plan, 3);
    const goalNames = ls.goals.map((g) => d.content.goals[g]?.en || g).map((x) => x.replace(/ &.*$/, ''));
    const noKey = !app.settings.apiKey;
    const levelNote = E.levelNote?.(app.settings.level, d.content.points) || ''; // v8 Levels: honest note when content starts above the level
    const hangulCard = lang === 'ko' ? html`<a class="card ls-card ko-hangul-link" href="#/hangul" data-hangul-link><span class="ls-card-title"><span lang="ko">한글</span> · Hangul trainer</span>
      <span class="small muted">Letters, final consonants and sound rules — untimed drills with audio.</span></a>` : ''; // v8 Korean
    root.innerHTML = String(html`${head}${hangulCard}${levelNote ? html`<p class="small muted ls-level-note" role="note" data-level-note>${levelNote}</p>` : ''}
      <section class="card ls-plan" aria-labelledby="ls-plan-h">
        <div class="ls-plan-head"><span id="ls-plan-h" class="ls-card-title">Today’s plan</span><span class="small muted">about ${plan.estMinutes} min</span></div>
        ${plan.grammar.length || plan.words.length ? html`${gRows.map((r, i) => html`${i ? raw('<div class="ls-sep"></div>') : ''}${r}`)}
          ${plan.grammar.length && wRow ? raw('<div class="ls-sep"></div>') : ''}${wRow}
          ${actions}
          <div class="ls-more"><span class="small muted">Do more today</span>
            ${d.gq.some((x) => !plan.grammar.some((g) => g.id === x.id)) ? html`<button type="button" class="btn btn-ghost btn-small" data-more="grammar">+ 1 grammar point</button>` : ''}
            ${d.vq.some((x) => !plan.words.some((w) => w.id === x.id)) ? html`<button type="button" class="btn btn-ghost btn-small" data-more="words">+ 6 words</button>` : ''}</div>`
          : html`<p class="muted">You’ve covered everything for your goals here — nice. Add a goal or topic to get more.</p>
            <a class="btn btn-secondary" href="#/lessons/settings">Lesson settings</a>`}
      </section>
      ${mixedCard(app, d)}
      ${coming.length ? html`<section class="card ls-coming" aria-labelledby="ls-coming-h">
        <span id="ls-coming-h" class="ls-card-title">Coming up</span><span class="small muted">Tap one to learn it now.</span>
        <ul>${coming.map((x) => html`<li><a href="#/lessons/grammar/${encodeURIComponent(x.id)}" lang="${lang}">${x.point.title}</a>
          <span class="small ${x.source === 'weak' ? 'ls-warm' : 'muted'}">${x.reason}</span></li>`)}</ul>
      </section>` : ''}
      ${noKey ? html`<p class="small muted ls-note">No Gemini key: lessons use the built-in examples and checks. Add a key in <a href="#/settings">Settings</a> for personal stories and spoken-answer checks.</p>` : ''}
      <div class="ls-pace"><span>${ls.minutes >= 20 ? '20+' : ls.minutes} min a day · Goals: ${goalNames.join(', ') || 'none'}</span><a href="#/lessons/settings">Change</a></div>
      ${weekCard(app, d)}
      ${lang === 'ja' ? html`<a class="card rt-week-card" href="#/exam" data-exam-link><span class="ls-card-title"><span lang="ja">模試</span> · Exam practice</span>
        <span class="small muted">JLPT-style 言語知識 · 読解 · 聴解, timed or untimed</span><span class="rt-week-go" aria-hidden="true">›</span></a>` : ''}`);
  }
  const repaint = () => { paint().catch((e) => { console.error(e); }); };
  root.addEventListener('click', async (ev) => {
    const k = ev.target.closest('[data-known]');
    if (k && root.contains(k) && !k.disabled) {
      k.disabled = true;
      const id = k.dataset.known;
      try {
        const lang = app.lang();
        await app.saveProgress(E.progressAfter(app.getProgress(id), { id, kind: 'grammar', lang, source: 'known', status: 'known', finished: false }));
        if (app.settings.lessonResume?.grammar?.id === id) await app.setSetting('lessonResume', { ...app.settings.lessonResume, grammar: null });
        await dropFromPlan(app, id);
        if (!alive) return;
        app.toast('Marked as known — the next point takes its place. Undo any time in Lesson settings → Mark what you already know.');
        repaint();
      } catch (e) { console.warn('mark known failed', e); k.disabled = false; app.toast('Couldn’t mark it — try again.'); }
      return;
    }
    const b = ev.target.closest('[data-more]');
    if (!b || !root.contains(b) || b.disabled) return;
    b.disabled = true;
    const r = await addMore(app, b.dataset.more).catch((e) => { console.warn('add more failed', e); return null; });
    if (!alive) return;
    if (!r) { app.toast('Nothing more to add for your goals right now.'); b.disabled = false; return; }
    app.toast(r.kind === 'grammar' ? 'Added a grammar point to today.' : `Added ${r.ids.length} words to today.`);
    repaint();
  });
  offs.push(app.on('lessons', repaint), app.on('targets', repaint),
    app.on('settings', ({ key } = {}) => { if (key === 'apiKey' || key === 'language') repaint(); }));
  await paint();
  return () => { alive = false; offs.forEach((f) => f()); };
}
