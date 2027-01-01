// mixed.js (view) — #/lessons/mixed: interleaved grammar review ("Mixed review").
// ~8–12 quick checks from patterns the learner has learned, confusable ones side by side (js/mixed.js builds the
// session). Same look as the lesson player: step bar "3 of 10", instant feedback with the why, alsoOk → "close".
// Results: score, what got mixed up ("You picked 〜から where 〜ので fits ×2") with a button to that point's lesson;
// ONE active-recall card per missed item (through app.addLessonCards → ai.fixRecallCard). Finishing counts toward
// the streak (progress.mixedDates → mixedPseudoEntries). State is saved after every answer (settings.mixedResume).
// All content and user text goes through html`` (escaped).
import { html, raw, localDateStr } from '../util.js';
import * as E from '../lessons-engine.js';
import * as M from '../mixed.js';
import { icons } from './icons.js';
import { loadLessonContent } from './lessons.js';

const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
const CROSS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"></path></svg>';
const TYPE_LABEL = { mcq: 'Which fits?', fill: 'Fill in the blank', transform: 'Rewrite it' };
const NEXT_LABEL = { mcq: 'multiple choice', fill: 'fill in the blank', transform: 'rewrite' };
const JA_RE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3]/;

// Sound effects (js/sfx.js, lazy; silent if it can't load).
let SFX = null;
import('../sfx.js').then((m) => { SFX = m; }, () => {});

function topBar(label, pct) {
  return html`<div class="lp-top">
      <a class="lp-close" href="#/lessons" aria-label="Close mixed review">${raw(icons.close)}</a>
      <span class="lp-step" data-lp-step>${label}</span>
      <span class="lp-spacer"></span>
    </div>
    <div class="lp-bar" role="progressbar" aria-label="Mixed review progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${Math.max(0, Math.min(100, pct)).toFixed(0)}%"></i></div>`;
}
function verdictLine(kind, text) {
  const icon = kind === 'ok' ? raw(CHECK) : kind === 'close' ? '△' : kind === 'bad' ? raw(CROSS) : 'ℹ︎';
  return html`<div class="lp-verdict lp-verdict-${kind}"><span class="lp-vmark" aria-hidden="true">${icon}</span><span>${text}</span></div>`;
}
function mcqButtons(name, options, answer, choice, lang) {
  return html`<div class="mcq" role="group">${options.map((o, i) => {
    const picked = choice === i, done = choice != null;
    const cls = done ? (i === answer ? ' right' : picked ? ' wrong' : ' dim') : '';
    return html`<button type="button" class="mcq-opt${cls}" data-mcq="${name}" data-i="${i}" ${done ? raw('aria-disabled="true"') : ''} lang="${JA_RE.test(o) ? lang : 'en'}">${done && i === answer ? raw(CHECK) : done && picked ? raw(CROSS) : ''}<span>${o}</span></button>`;
  })}</div>`;
}

export async function render(root, app) {
  root.innerHTML = '<p class="muted small lp-loading">Loading mixed review…</p>';
  const content = await loadLessonContent(app);
  const lang = app.lang();
  if (!content || !content.points.length) {
    root.innerHTML = String(html`${topBar('Mixed review', 0)}<section class="card ls-card"><p class="ls-card-title">Mixed review couldn’t load</p>
      <p class="muted">The lesson content isn’t available right now. Check your connection and reload the app.</p>
      <a class="btn btn-secondary" href="#/lessons">Back to lessons</a></section>`);
    return () => {};
  }
  const byId = new Map(content.points.map((p) => [p.id, p]));
  let alive = true;
  let la = null;
  app.loadLessonAI?.().then((m) => { la = m; }, () => {});
  const match = (answer, accept) => {
    let r = false;
    try { const x = la?.localAnswerMatch?.(answer, accept); r = x === true || x?.match === true || x?.ok === true; } catch { r = false; }
    return r || E.simpleMatch(answer, accept);
  };
  const sfx = (name) => { try { SFX?.play(name, { app }); } catch { /* */ } };

  function fresh() {
    const ses = M.buildSession({ points: content.points, progress: app.langProgress(), seed: String(Date.now()) });
    return { v: 1, date: localDateStr(), startedAt: Date.now(), items: ses.items, previews: ses.previews || [], learned: ses.learned, i: 0, ans: [], empty: ses.empty };
  }
  const saved = app.settings.mixedResume;
  const resumable = saved && saved.v === 1 && saved.date === localDateStr() && !saved.empty && Array.isArray(saved.items) && saved.items.length
    && saved.items.every((it) => M.itemCheck(it, byId));
  let st = resumable ? { ...saved, ans: saved.ans || [] } : fresh();
  let results = null;   // set when finished (kept in memory; the resume state is cleared)
  let draft = '';        // typed answer being written (not saved)
  let err = '';
  let finishing = false;
  const save = () => app.setSetting('mixedResume', st).catch((e) => console.warn('could not save mixed review state', e));

  // ---------- screens ----------
  function emptyScreen() {
    return html`${topBar('Mixed review', 0)}
      <div class="lp-head"><h1>Mixed review</h1><p class="muted">Patterns you’ve learned, shuffled together — so you learn which one fits, not just how each one works.</p></div>
      <section class="card lp-card"><span class="lp-card-label">Nothing to mix yet</span>
        <p>Finish your first grammar lesson and it’ll show up here, mixed with the patterns it gets confused with.</p></section>
      <div class="lp-foot"><a class="btn btn-primary" href="#/lessons">Go to today’s lesson</a></div>`;
  }

  function questionScreen() {
    const n = st.items.length;
    const i = Math.min(st.i, n - 1);
    const it = st.items[i];
    const point = byId.get(it.pointId);
    const c = M.itemCheck(it, byId);
    const a = st.ans[i];
    const exp = M.expectedAnswer(c);
    let body;
    if (c.type === 'mcq') {
      body = mcqButtons(`mx:${i}`, c.options, c.answer, a ? a.value : null, lang);
    } else if (a) {
      body = html`<div class="lp-answer" lang="${lang}">${a.value}</div>`;
    } else {
      body = html`${c.instruction ? html`<p class="small muted">${c.instruction}</p>` : ''}
        <div class="ans"><form class="ans-form" data-mx-form>
          <textarea class="input ans-text" data-mx-text data-say-into="${c.type === 'fill' ? c.prompt : ''}" rows="2" lang="ja" placeholder="Type your answer…" aria-label="Type your answer">${draft}</textarea>
          <button class="btn btn-secondary btn-small" type="submit">Check</button></form>
          ${err ? html`<p class="ans-err small" role="alert">${err}</p>` : ''}</div>`;
    }
    let verdict = '';
    if (a) {
      const why = c.why || '';
      if (a.verdict === 'ok') verdict = verdictLine('ok', html`Right. ${why}`);
      else if (a.verdict === 'close') verdict = verdictLine('close', html`Close — that’s grammatical, but this one wants <b lang="${lang}">${exp}</b> (<span lang="${lang}">${point.title}</span>). ${why}`);
      else verdict = verdictLine('bad', html`Answer: <b lang="${lang}">${exp}</b>${c.type === 'mcq' ? '' : html` (<span lang="${lang}">${point.title}</span>)`}. ${why}`);
      if (it.preview) verdict = html`${verdict}<p class="small muted">Preview — you’ll learn <span lang="${lang}">${point.title}</span> in an upcoming lesson.</p>`;
    }
    const last = i === n - 1;
    const label = it.preview ? `Preview · coming up in your lessons` : TYPE_LABEL[c.type] || 'Which fits?';
    return html`${topBar(`Mixed review · ${i + 1} of ${n}`, ((i + (a ? 1 : 0)) / n) * 100)}
      ${i === 0 && !a ? html`<div class="lp-head"><h1>Mixed review</h1><p class="muted">Patterns you know, shuffled. Ones that get confused sit side by side — decide which fits.</p></div>` : ''}
      <div class="lp-body">
        <section class="card lp-card" data-mx-item="${it.pointId}" data-mx-type="${c.type}"><span class="lp-card-label">${label}</span>
          <span class="lp-q" lang="${lang}">${c.promptEn ? html`<span class="lp-q-en" lang="en">${c.promptEn}</span>` : ''}${c.prompt}</span>
          ${body}
          ${verdict}
        </section>
        ${a && !last ? html`<p class="small muted lp-hint">Next up · ${NEXT_LABEL[st.items[i + 1].type] || 'another one'}</p>` : ''}
      </div>
      <div class="lp-foot"><button type="button" class="btn btn-primary" data-mx-next ${a && !finishing ? '' : 'disabled'}>${!a ? 'Answer first' : last ? (finishing ? 'Saving…' : 'See results') : 'Next'}</button></div>`;
  }

  function resultsScreen() {
    const r = results;
    const scored = r.total || 1;
    const pct = Math.round((r.right / scored) * 100);
    const titleOf = (id) => byId.get(id)?.title || '';
    const per = [...r.perPoint.entries()].map(([id, x]) => ({ id, ...x })).sort((a, b) => b.wrong - a.wrong || a.right - b.right);
    const previews = (st.previews || []).map((id) => byId.get(id)).filter(Boolean);
    return html`${topBar('Mixed review · Results', 100)}
      <div class="lp-head"><h1>${r.right} of ${r.total} right</h1>
        <p class="muted">${r.close ? `${r.close} close (grammatical, different pattern) · ` : ''}${pct >= 85 ? 'These patterns are sticking.' : pct >= 60 ? 'Good — a few still blur together.' : 'These blur together for now — that’s exactly what this review is for.'}</p></div>
      <div class="lp-body">
        <section class="card lp-card" data-mx-mixups><span class="lp-card-label">What got mixed up</span>
          ${r.mixups.length ? html`<ul class="lp-examples">${r.mixups.map((m) => html`<li data-mx-mixup>
              <p>${m.kind === 'form' ? html`The form of <b lang="${lang}">${m.expected}</b> slipped${m.count > 1 ? ` ×${m.count}` : ''}`
                : html`You picked <b lang="${lang}">${m.picked}</b> where <b lang="${lang}">${m.expected}</b> fits${m.count > 1 ? ` ×${m.count}` : ''}`}</p>
              ${m.examples.map((x) => html`<p class="small muted" lang="${lang}">${x.picked || '—'} → <b>${x.expected}</b></p>`)}
              ${m.pointId && byId.get(m.pointId) ? html`<a class="btn btn-ghost btn-small" data-mx-lesson href="#/lessons/grammar/${encodeURIComponent(m.pointId)}">Redo the <span lang="${lang}">${titleOf(m.pointId)}</span> lesson</a>` : ''}
            </li>`)}</ul>`
            : verdictLine('ok', 'No mix-ups this round. Nice.')}
        </section>
        <section class="card lp-card"><span class="lp-card-label">Patterns this round</span>
          <ul class="lp-examples">${per.map((x) => html`<li><p><span lang="${lang}">${titleOf(x.id)}</span>
            <span class="small ${x.wrong ? 'ls-warm' : 'muted'}">${x.right} of ${x.seen}${x.wrong ? ' — comes back sooner' : ' ✓'}</span></p></li>`)}</ul>
          ${previews.length ? html`<p class="small muted">Preview: <span lang="${lang}">${previews.map((p) => p.title).join('、')}</span> — coming up in your lessons.</p>` : ''}
        </section>
        <section class="card lp-card"><span class="lp-card-label">Review cards</span>
          <span class="small muted" data-mx-cards>${r.cardsAdded ? `${r.cardsAdded} card${r.cardsAdded === 1 ? '' : 's'} added from your misses · in Review now.` : r.wrong ? 'Cards for these were already in Review.' : 'No new cards needed.'}</span></section>
      </div>
      <div class="lp-foot"><a class="btn btn-ghost" href="#/lessons">Done</a><button type="button" class="btn btn-primary" data-mx-again>Another round</button></div>`;
  }

  function paint() {
    if (!alive) return;
    if (st.empty || !st.items.length) root.innerHTML = String(emptyScreen());
    else if (results) root.innerHTML = String(resultsScreen());
    else root.innerHTML = String(questionScreen());
  }

  // ---------- answers ----------
  function answer(verdict, value) {
    const i = Math.min(st.i, st.items.length - 1);
    if (st.ans[i]) return;
    st.ans[i] = { verdict, value };
    draft = ''; err = '';
    sfx({ ok: 'correct', close: 'close', bad: 'wrong' }[verdict]);
    save(); paint();
  }

  async function finish() {
    if (finishing || results) return;
    finishing = true; paint();
    const res = M.summarise(st.items, st.ans, byId, { allPoints: content.points });
    const streakBefore = (() => { try { return app.streaks().current; } catch { return 0; } })();
    try {
      const upd = M.progressAfterMixed(app.langProgress(), res.perPoint);
      if (upd.length) await app.saveProgress(upd);
    } catch (e) { console.warn('mixed review progress not saved', e); }
    // ONE active-recall card per missed item, grouped by point so each card links to its lesson
    let added = 0;
    const byPoint = new Map();
    st.items.forEach((it, i) => {
      if (st.ans[i]?.verdict !== 'bad' || it.preview) return;
      const spec = M.cardSpecForItem(it, byId.get(it.pointId), M.itemCheck(it, byId), st.ans[i]);
      if (!spec) return;
      if (!byPoint.has(it.pointId)) byPoint.set(it.pointId, []);
      byPoint.get(it.pointId).push(spec);
    });
    for (const [pid, specs] of byPoint) {
      try { added += (await app.addLessonCards(specs, `lesson:${pid}`)).length; } catch (e) { console.warn('mixed review cards failed', e); }
    }
    res.cardsAdded = added;
    results = res;
    await app.setSetting('mixedResume', null).catch(() => {});
    finishing = false;
    if (!alive) return;
    app.emit('streak');
    sfx('complete');
    import('../decor.js').then((d) => d.stamp(null, res.total && res.right >= res.total * 0.8 ? 'good' : 'done', { app, delay: 420 })).catch(() => {}); // 良 / 済 seal
    try {
      const now = app.streaks().current;
      if (now > streakBefore && SFX?.isMilestone?.(now)) { setTimeout(() => { sfx('streak'); app.toast?.(`🔥 ${now}-day streak!`); }, 1100); import('../decor.js').then((d) => d.petals({ app })).catch(() => {}); }
    } catch { /* */ }
    paint();
    window.scrollTo(0, 0);
  }

  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b) || b.disabled) return;
    if (b.dataset.mcq) {
      if (b.getAttribute('aria-disabled') === 'true') return;
      const i = Math.min(st.i, st.items.length - 1);
      const c = M.itemCheck(st.items[i], byId);
      const k = Number(b.dataset.i);
      answer(k === c.answer ? 'ok' : 'bad', k);
    } else if (b.matches('[data-mx-next]')) {
      const i = Math.min(st.i, st.items.length - 1);
      if (!st.ans[i]) return;
      if (i >= st.items.length - 1) { finish(); return; }
      st.i = i + 1; sfx('step'); save(); paint(); window.scrollTo(0, 0);
      root.querySelector('[data-mx-text]')?.focus?.({ preventScroll: true });
    } else if (b.matches('[data-mx-again]')) {
      st = fresh(); results = null; draft = ''; err = '';
      sfx('step'); save(); paint(); window.scrollTo(0, 0);
    }
  });
  root.addEventListener('input', (ev) => { const t = ev.target.closest('[data-mx-text]'); if (t) draft = t.value; });
  root.addEventListener('keydown', (ev) => {
    const t = ev.target.closest('[data-mx-text]');
    if (!t || ev.key !== 'Enter' || ev.shiftKey) return;
    ev.preventDefault();
    if (ev.isComposing || ev.keyCode === 229) return; // never submit while the IME is composing
    t.form?.requestSubmit?.();
  });
  root.addEventListener('submit', (ev) => {
    if (!ev.target.closest('[data-mx-form]')) return;
    ev.preventDefault();
    const text = String(ev.target.querySelector('textarea')?.value || '').trim();
    if (!text) { err = 'Type something first.'; paint(); return; }
    const i = Math.min(st.i, st.items.length - 1);
    const c = M.itemCheck(st.items[i], byId);
    answer(M.gradeTyped(c, text, match), text);
  });

  if (!st.empty) save();
  paint();
  return () => { alive = false; };
}
