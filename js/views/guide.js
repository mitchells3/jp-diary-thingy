// views/guide.js — #/welcome (3-step first run), #/help (what each part is for + shortcuts), #/search (everything).
// Pure logic lives in js/guide.js. Styles: css/guide.css (+ lessons.css .seg / .goal, shared).
import { activeLang } from '../lang.js';
import { localiseStatic } from '../ko-ui.js';
import { goalsFor } from '../lessons-engine.js';
import { html, raw, formatDateShort } from '../util.js';
import * as G from '../guide.js';
import { icons } from './icons.js';

let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});
const tap = (app) => { try { SFX?.play('tap', { app }); } catch { /* */ } };

/** Help text comes from js/guide.js as data; in Korean mode it goes through the same label swap as templates. */
const loc = (t) => (activeLang() === 'ko' ? localiseStatic(t) : t);
const FALLBACK_GOALS = {
  travel: { ja: '旅行', en: 'Travel', desc: 'Hotels, restaurants, transport — plus the keigo staff use with you' },
  friends: { ja: '友だち', en: 'Friends & daily life', desc: 'Casual talk, plans, feelings' },
  jlpt: { ja: '学校', en: 'JLPT / exams', desc: 'Core words for your JLPT level' },
  work: { ja: '仕事', en: 'Part-time work', desc: 'Polite phrases at work' },
};

// ---------------------------------------------------------------- welcome
export async function renderWelcome(root, app) {
  let content = null;
  try { content = await app.loadContent(); } catch { /* lessons optional */ }
  const goals = goalsFor(content?.GOALS || FALLBACK_GOALS);
  const s = app.settings;
  const draft = {
    level: s.level || 'N3', goals: Array.isArray(s.lessonGoals) && s.lessonGoals.length ? s.lessonGoals.slice() : ['travel', 'friends'],
    minutes: Number(s.lessonMinutes) || 10, minSeconds: Number(s.minSeconds) || 60, placement: G.placementFor(s.level || 'N3'), key: '',
  };
  let placed = false; // the learner picked a placement themselves → a level change no longer moves it
  let step = 0, keyState = s.apiKey ? 'saved' : '', keyMsg = '', saving = false;

  const dots = () => html`<div class="gd-dots" aria-label="Step ${step + 1} of 3">${[0, 1, 2].map((i) => html`<i class="${i === step ? 'on' : i < step ? 'done' : ''}"></i>`)}</div>`;
  const top = () => html`<div class="lp-top gd-top">
      <a class="lp-close" href="#/today" data-skip aria-label="Skip the welcome">${raw(icons.close)}</a>
      <span class="lp-step">Welcome · ${step + 1}/3</span><span class="lp-spacer"></span></div>${dots()}`;

  function stepLoop() {
    return html`${top()}
      <div class="lp-head gd-hero"><div class="gd-brand" lang="ja" aria-hidden="true">話</div>
        <h1><span lang="ja">話し日記</span> — speak a little Japanese every day</h1>
        <p class="muted">Output first: you talk, the app turns your own mistakes into what you study next.</p></div>
      <ol class="card gd-loop">
        <li><b class="gd-n">1</b><div><b>Speak</b> <span lang="ja" class="muted">日記</span><p class="small muted">Record a minute about today’s prompt. That keeps your streak.</p></div></li>
        <li><b class="gd-n">2</b><div><b>Get feedback</b> <span lang="ja" class="muted">添削</span><p class="small muted">Gemini corrects it, rewrites it the way a native would say it, and makes flashcards.</p></div></li>
        <li><b class="gd-n">3</b><div><b>Learn &amp; review</b> <span lang="ja" class="muted">授業・復習</span><p class="small muted">A short lesson (your weak points first) and a few cards.</p></div></li>
        <li><b class="gd-n">4</b><div><b>Listen</b> <span lang="ja" class="muted">聴解</span><p class="small muted">One real Japanese clip — no subtitles until you’ve tried.</p></div></li>
      </ol>
      <p class="small muted gd-note">You don’t have to find any of this: the <b>Today</b> checklist shows the next step. Everything else is there when you want it — <b>?</b> or Settings → Help explains each part.</p>
      <div class="gd-actions"><button class="btn btn-primary btn-wide" data-next>Set it up · 1 min</button></div>`;
  }
  function stepYou() {
    return html`${top()}
      <div class="lp-head"><h1>About you</h1><p class="muted">This sizes your day. All of it can be changed later.</p></div>
      <section class="card ls-card" aria-labelledby="gd-level"><span id="gd-level" class="ls-card-title">Your level</span>
        <div class="seg" role="radiogroup" aria-labelledby="gd-level">${G.LEVELS.map((l) => html`<button type="button" role="radio" class="seg-btn${draft.level === l ? ' on' : ''}" aria-checked="${draft.level === l}" data-level="${l}">${l}</button>`)}</div>
        <p class="small muted">Feedback, lessons and clips are pitched at this level.</p></section>
      <section class="card ls-card" aria-labelledby="gd-place"><span id="gd-place" class="ls-card-title">Where should grammar lessons start?</span>
        <div class="gd-radios" role="radiogroup" aria-labelledby="gd-place">${G.PLACEMENTS.map((p) => html`<button type="button" role="radio" class="goal${draft.placement === p.id ? ' on' : ''}" aria-checked="${draft.placement === p.id}" data-place="${p.id}">
          <span class="goal-box gd-radio" aria-hidden="true">${draft.placement === p.id ? raw(icons.check) : ''}</span>
          <span class="goal-text"><b>${p.title}</b><span class="small muted">${p.desc}</span></span></button>`)}</div>
        <p class="small muted">Fine-tune any time: Lessons → Change → Mark what you already know.</p></section>
      <section class="card ls-card" aria-labelledby="gd-goals"><span id="gd-goals" class="ls-card-title">What do you want Japanese for?</span>
        <div class="goal-list">${Object.entries(goals).map(([id, g]) => { const on = draft.goals.includes(id); return html`<button type="button" class="goal${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-goal="${id}">
          <span class="goal-box" aria-hidden="true">${on ? raw(icons.check) : ''}</span><span class="goal-text"><b><span lang="ja">${g.ja}</span> ${g.en}</b>${g.desc ? html`<span class="small muted">${g.desc}</span>` : ''}</span></button>`; })}</div>
        <p class="small muted">Picks which words you learn first.</p></section>
      <section class="card ls-card" aria-labelledby="gd-time"><span id="gd-time" class="ls-card-title">Daily lesson time</span>
        <div class="seg" role="radiogroup" aria-labelledby="gd-time">${G.MINUTES.map((m) => html`<button type="button" role="radio" class="seg-btn${draft.minutes === m ? ' on' : ''}" aria-checked="${draft.minutes === m}" data-min="${m}">${m === 20 ? '20+' : `${m} min`}</button>`)}</div>
        <span id="gd-diary" class="ls-card-title gd-sub">Diary length for your streak</span>
        <div class="seg" role="radiogroup" aria-labelledby="gd-diary">${G.DIARY_SECONDS.map((m) => html`<button type="button" role="radio" class="seg-btn${draft.minSeconds === m ? ' on' : ''}" aria-checked="${draft.minSeconds === m}" data-sec="${m}">${m < 60 ? `${m} s` : `${m / 60} min`}</button>`)}</div>
        <p class="small muted">A whole day ≈ ${Math.round(draft.minSeconds / 60 + 1) + draft.minutes + 5} min: diary, lesson, a few cards, one clip.</p></section>
      <div class="gd-actions"><button class="btn btn-ghost" data-prev>Back</button><button class="btn btn-primary" data-next>Next</button></div>`;
  }
  function stepKey() {
    return html`${top()}
      <div class="lp-head"><h1>Free Gemini key</h1><p class="muted">Gemini is what listens to your diary and writes feedback, lessons and clip questions. It’s free and stays on this device.</p></div>
      <section class="card ls-card">
        ${keyState === 'saved' ? html`<p class="gd-keyok" role="status">${raw(icons.check)} ${keyMsg || 'Your key is saved.'}</p>` : html`
        <ol class="small gd-steps"><li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> and sign in with Google.</li>
          <li>Tap <b>Create API key</b> (no card needed).</li><li>Copy it, paste it here, tap <b>Save &amp; test</b>.</li></ol>
        <form class="gd-keyform" data-keyform><input class="input" data-key type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza…" aria-label="Gemini API key" value="${draft.key}">
          <button class="btn btn-secondary" type="submit" data-test ${keyState === 'testing' ? raw('disabled') : ''}>${keyState === 'testing' ? 'Testing…' : 'Save & test'}</button></form>
        ${keyMsg ? html`<p class="small ${keyState === 'bad' ? 'gd-bad' : 'muted'}" role="status">${keyMsg}</p>` : ''}
        <p class="small muted">Free tier: Google may use what you send to improve its products. Don’t say anything you wouldn’t want them to hear.</p>`}
      </section>
      <p class="small muted gd-note">No key yet? That’s fine — the diary still records and counts for your streak, and lessons work with built-in examples. Add it later in Settings.</p>
      <div class="gd-actions"><button class="btn btn-ghost" data-prev>Back</button><button class="btn btn-primary" data-finish ${saving ? raw('disabled') : ''}>${saving ? 'Saving…' : keyState === 'saved' ? 'Start my first entry' : 'Finish without a key'}</button></div>`;
  }

  function paint() {
    root.innerHTML = String([stepLoop, stepYou, stepKey][step]());
    root.querySelector('h1')?.setAttribute('tabindex', '-1');
    root.querySelector('h1')?.focus({ preventScroll: true });
  }

  async function finish() {
    saving = true; paint();
    try {
      const patch = G.welcomePatch(draft, Object.keys(goals));
      for (const [k, v] of Object.entries(patch)) await app.setSetting(k, v);
      if (draft.placement !== 'start' && content?.grammarFor) {
        const E = await import('../lessons-engine.js');
        const ids = G.placementIds(content.grammarFor(app.lang()), draft.placement, app.langProgress());
        if (ids.length) await app.saveProgress(ids.map((id) => E.progressAfter(app.getProgress(id), { id, kind: 'grammar', lang: app.lang(), source: 'curriculum', status: 'known', finished: false })));
        await app.setSetting('lessonPlan', null);
      }
      await app.setSetting('onboardedAt', Date.now());
      tap(app);
      app.toast(`All set — tap the red button and talk about the prompt. ${activeLang() === 'ko' ? '화이팅!' : '頑張って！'}`);
      app.navigate('#/today');
    } catch (e) {
      saving = false; paint();
      app.toast(`Couldn’t save: ${e?.message || e}`, { kind: 'error' });
    }
  }

  async function testKey(key) {
    draft.key = key;
    if (!key) { keyState = 'bad'; keyMsg = 'Paste your key first.'; paint(); return; }
    keyState = 'testing'; keyMsg = 'Checking with Google…'; paint();
    try {
      const ai = await app.loadAI();
      await ai.testKey(key);
      await app.setSetting('apiKey', key);
      keyState = 'saved'; keyMsg = 'Key saved and working.';
    } catch (e) {
      if (e?.code === 'network' && !e?.status) { // offline: keep it, it's tested on first use
        await app.setSetting('apiKey', key);
        keyState = 'saved'; keyMsg = '';
        app.toast('Saved — couldn’t reach Google to test it right now; it’ll be checked on your first entry.');
      } else {
        keyState = 'bad';
        keyMsg = e?.code === 'auth' ? 'Google rejected that key — check you copied all of it.' : `Couldn’t test it: ${e?.message || e}`;
      }
    }
    paint();
  }

  root.addEventListener('click', (ev) => {
    const t = ev.target;
    const pick = (sel, fn) => { const b = t.closest(sel); if (b) { fn(b); tap(app); paint(); return true; } return false; };
    if (t.closest('[data-skip]')) { ev.preventDefault(); app.setSetting('onboardedAt', Date.now()).finally(() => app.navigate('#/today')); return; }
    if (t.closest('[data-next]')) { step = Math.min(2, step + 1); tap(app); paint(); window.scrollTo(0, 0); return; }
    if (t.closest('[data-prev]')) { step = Math.max(0, step - 1); paint(); window.scrollTo(0, 0); return; }
    if (t.closest('[data-finish]')) { if (!saving) finish(); return; }
    if (pick('[data-level]', (b) => { if (!placed) draft.placement = G.placementFor(b.dataset.level); draft.level = b.dataset.level; })) return;
    if (pick('[data-place]', (b) => { draft.placement = b.dataset.place; placed = true; })) return;
    if (pick('[data-min]', (b) => { draft.minutes = Number(b.dataset.min); })) return;
    if (pick('[data-sec]', (b) => { draft.minSeconds = Number(b.dataset.sec); })) return;
    pick('[data-goal]', (b) => {
      const id = b.dataset.goal;
      draft.goals = draft.goals.includes(id) ? draft.goals.filter((x) => x !== id) : draft.goals.concat(id);
      if (!draft.goals.length) { draft.goals = [id]; app.toast('Pick at least one goal.'); }
    });
  });
  root.addEventListener('submit', (ev) => {
    if (!ev.target.closest('[data-keyform]')) return;
    ev.preventDefault();
    testKey(String(root.querySelector('[data-key]')?.value || '').trim());
  });
  paint();
  return undefined;
}

// ---------------------------------------------------------------- help
export function renderHelp(root, app) {
  const mac = typeof navigator !== 'undefined' && /Mac|Win|Linux/.test(navigator.platform || '') && !/iPhone|iPad|Android/.test(navigator.userAgent || '');
  root.innerHTML = String(html`
    <header class="page-head"><div><p class="eyebrow">Help</p><h1>What’s what</h1></div>
      <a class="btn btn-secondary btn-small" href="#/search">${raw(icons.search)} Search</a></header>
    <p class="muted gd-intro">Only <b>Today</b> matters day to day — its checklist sends you to the rest. Here’s what each part is for.</p>
    ${G.FEATURES.map((grp) => html`<section class="gd-group"><h2 class="section-title">${loc(grp.hub)}</h2>
      <ul class="gd-feats">${grp.items.map((f) => html`<li><a class="card gd-feat" href="${f.href}">
        <span class="gd-ja" lang="ja" aria-hidden="true">${f.ja}</span>
        <span class="grow"><b>${f.en}</b><span class="small">${loc(f.what)}</span><span class="small muted gd-when">${f.when}</span></span>${raw(icons.chevR)}</a></li>`)}</ul></section>`)}
    <section class="gd-group"><h2 class="section-title">Keyboard ${mac ? '' : '(Mac / PC)'}</h2>
      <div class="card"><dl class="gd-keys">${G.SHORTCUTS.map(([k, d]) => html`<div><dt>${k.split(' or ').map((x, i) => html`${i ? ' or ' : ''}${x.split(' ').map((y, j) => html`${j ? ' ' : ''}<kbd>${y}</kbd>`)}`)}</dt><dd>${d}</dd></div>`)}</dl></div></section>
    <section class="gd-group"><h2 class="section-title">More</h2>
      <div class="card gd-more">
        <a class="btn btn-secondary" href="#/welcome">Show the welcome again</a>
        <a class="btn btn-secondary" href="#/report">This week’s report</a>
        <a class="btn btn-secondary" href="#/setup">Check my setup</a>
      </div></section>`);
  return undefined;
}

// ---------------------------------------------------------------- search
const KIND_HEAD = G.SEARCH_KINDS;
export async function renderSearch(root, app, param) {
  let q = param ? String(param) : '';
  let content = null;
  root.innerHTML = String(html`
    <header class="page-head"><div class="grow"><p class="eyebrow">Search</p><h1>Find anything</h1></div></header>
    <div class="gd-search">${raw(icons.search)}<input class="input" type="search" data-q enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"
      placeholder="Japanese or English — e.g. 週末, ので, hotel" aria-label="Search your diary, practice, cards and lessons" value="${q}"></div>
    <p class="small muted gd-scope">Searches your diary entries, practice, cards and targets, plus the lesson grammar and words. カタカナ and ひらがな match each other.</p>
    <div data-results aria-live="polite"></div>`);
  const input = root.querySelector('[data-q]');
  const out = root.querySelector('[data-results]');
  app.loadContent().then((m) => { content = m; if (q) paintResults(); }).catch(() => {});

  function paintResults() {
    const lang = app.lang();
    const res = G.searchAll(q, {
      entries: app.langEntries(), sessions: app.langSessions(), cards: app.langCards(), targets: app.langTargets(),
      points: content?.grammarFor ? content.grammarFor(lang) : [], words: content?.vocabFor ? content.vocabFor(lang) : [],
    }, { perKind: 20 });
    if (!q.trim()) { out.innerHTML = ''; return; }
    if (!res.length) { out.innerHTML = String(html`<div class="empty"><p class="empty-title">Nothing found</p><p class="muted">Try fewer characters, the dictionary form, or the English meaning.</p></div>`); return; }
    const groups = Object.keys(KIND_HEAD).map((k) => [k, res.filter((r) => r.kind === k)]).filter(([, l]) => l.length);
    out.innerHTML = String(html`<p class="small muted" data-count>${res.length} result${res.length === 1 ? '' : 's'}</p>
      ${groups.map(([k, list]) => html`<section class="gd-group" data-kind="${k}"><h2 class="section-title"><span lang="ja">${KIND_HEAD[k][0]}</span> · ${KIND_HEAD[k][1]} (${list.length})</h2>
        <ul class="gd-results">${list.map((r) => {
          const body = html`<span class="grow"><b lang="ja">${r.title}</b>${r.reading && r.reading !== r.title ? html` <span class="small muted" lang="ja">${r.reading}</span>` : ''}
            <span class="small gd-snip" lang="ja">${r.snippet}</span>
            <span class="small muted">${r.date ? formatDateShort(r.date) : ''}${r.meaning ? r.meaning : ''}${r.back && r.kind === 'card' && !r.snippet.includes(r.back.split('\n')[0].slice(0, 20)) ? html`<span lang="ja">→ ${r.back.split('\n')[0]}</span>` : ''}</span></span>`;
          return r.href ? html`<li><a class="card gd-hit" href="${r.href}">${body}${raw(icons.chevR)}</a></li>` : html`<li><div class="card gd-hit">${body}</div></li>`;
        })}</ul></section>`)}`);
  }
  let t = 0;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => { q = input.value; history.replaceState(null, '', q.trim() ? `#/search/${encodeURIComponent(q)}` : '#/search'); paintResults(); }, 150);
  });
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); if (history.length > 1) history.back(); else app.navigate('#/today'); } });
  paintResults();
  const focus = () => { try { input.focus({ preventScroll: true }); } catch { /* */ } };
  focus(); setTimeout(focus, 50); // again after the router's scrollTo
  return () => clearTimeout(t);
}
