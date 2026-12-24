// card-natural.js — "Make my cards sound natural": Gemini checks existing cards and suggests natural rewrites for
// phrases a native speaker wouldn't actually say (textbook / literal / wrong register). Nothing changes until the
// learner reviews and applies. Route: #/review/natural. Cards already in Anki are updated there on the next send.
import { html, raw } from '../util.js';
import { icons } from './icons.js';

const BATCH = 30;

export async function render(root, app) {
  let alive = true;
  let phase = 'start'; // start | running | review | done
  let checked = 0, total = 0, error = '';
  let proposals = []; // { id, front, back, reason, old:{front,back}, on }
  let ctl = null;
  const SFX = import('../sfx.js').catch(() => null);

  // say-it / correction / vocab cards carry phrases the learner will say; skip listening cards and already-checked ones
  const pool = () => app.langCards().filter((c) => c.kind !== 'listen' && c.back && !c.naturalCheckedAt);
  const allCount = () => app.langCards().filter((c) => c.kind !== 'listen' && c.back).length;

  function paint() {
    if (!alive) return;
    const top = html`<div class="lp-top"><a class="lp-close" href="#/review" aria-label="Back to Review">${raw(icons.close)}</a>
      <span class="lp-step">Review · Sound natural</span><span class="lp-spacer"></span></div>
      <header class="lp-head"><h1>Make my cards sound natural</h1>
      <p class="muted">Gemini checks the Japanese on your cards and flags phrases a native speaker wouldn’t really say — textbook wording, or too stiff or too casual for the situation. You decide what changes.</p></header>`;
    let body = '';
    if (phase === 'start') {
      const n = pool().length;
      body = !app.settings.apiKey ? html`<section class="card"><p>This needs your Gemini key.</p><a class="btn btn-primary" href="#/settings">Open Settings</a></section>`
        : html`<section class="card">
          <p><b>${n}</b> card${n === 1 ? '' : 's'} to check${allCount() > n ? html` <span class="muted small">(${allCount() - n} already checked)</span>` : ''}.</p>
          <p class="small muted">About one Gemini request per ${BATCH} cards. Rare or written words keep their example sentences — they just get labelled “written / formal”.</p>
          ${error ? html`<p class="small key-status err" role="alert">${error}</p>` : ''}
          <button class="btn btn-primary btn-wide" data-run ${n ? '' : 'disabled'}>${n ? 'Check my cards' : 'Nothing new to check'}</button>
          ${allCount() > n ? html`<button class="btn btn-ghost btn-small" data-recheck>Check all cards again</button>` : ''}
        </section>`;
    } else if (phase === 'running') {
      body = html`<section class="card" aria-live="polite"><p class="lp-card-label">Checking…</p>
        <p>${checked} / ${total} cards checked · ${proposals.length} suggestion${proposals.length === 1 ? '' : 's'} so far</p>
        <div class="nat-bar"><i style="width:${total ? Math.round((checked / total) * 100) : 0}%"></i></div>
        <button class="btn btn-ghost btn-small" data-stop>Stop and review what’s found</button></section>`;
    } else if (phase === 'review') {
      const on = proposals.filter((p) => p.on).length;
      body = !proposals.length ? html`<section class="card"><p>${raw(icons.check)} All ${checked} checked cards already sound natural.</p>
          <a class="btn btn-secondary" href="#/review">Back to Review</a></section>`
        : html`${error ? html`<p class="small key-status err" role="alert">${error}</p>` : ''}
          <p class="small muted">${proposals.length} card${proposals.length === 1 ? '' : 's'} could sound more natural. Untick any you want to keep as they are.</p>
          ${proposals.map((p) => html`<section class="card nat-item${p.on ? '' : ' off'}">
            <label class="nat-head"><input type="checkbox" data-pick="${p.id}" ${p.on ? 'checked' : ''}> <span class="small">${p.reason}</span></label>
            <div class="nat-cols">
              <div class="nat-old"><span class="lp-card-label">Now</span><p class="nat-front">${p.old.front}</p><p lang="ja">${p.old.back}</p></div>
              <div class="nat-new"><span class="lp-card-label">Natural</span><p class="nat-front">${p.front}</p><p lang="ja">${p.back}</p></div>
            </div></section>`)}
          <div class="lp-foot"><button class="btn btn-primary btn-wide" data-apply ${on ? '' : 'disabled'}>Update ${on} card${on === 1 ? '' : 's'}</button></div>`;
    } else {
      body = html`<section class="card"><p>${raw(icons.check)} Done.</p><a class="btn btn-secondary" href="#/review">Back to Review</a></section>`;
    }
    root.innerHTML = String(html`${top}${body}`);
  }

  async function run(cards) {
    phase = 'running'; error = ''; checked = 0; total = cards.length; proposals = [];
    paint();
    const ai = await app.loadAI();
    ctl = new AbortController();
    const seen = [];
    for (let k = 0; k < cards.length && alive && phase === 'running'; k += BATCH) {
      const batch = cards.slice(k, k + BATCH);
      try {
        const res = await ai.naturalizeCards({ apiKey: app.settings.apiKey, model: app.settings.model || undefined, level: app.settings.level, cards: batch, signal: ctl.signal });
        const byId = new Map(batch.map((c) => [c.id, c]));
        for (const r of res) proposals.push({ ...r, old: { front: byId.get(r.id).front, back: byId.get(r.id).back }, on: true });
        seen.push(...batch.map((c) => c.id));
      } catch (e) {
        if (e?.code === 'aborted') break;
        error = `Stopped early: ${e?.message || e}. You can review what was found and run it again later for the rest.`;
        break;
      }
      checked = Math.min(cards.length, k + batch.length);
      paint();
    }
    // remember which cards were checked with no change needed, so a re-run only looks at new ones
    const changed = new Set(proposals.map((p) => p.id));
    const stamp = seen.filter((id) => !changed.has(id)).map((id) => ({ ...app.cards.find((c) => c.id === id), naturalCheckedAt: Date.now() })).filter((c) => c.id);
    if (stamp.length) {
      await app.db.putCards(stamp).catch(() => {});
      const m = new Map(stamp.map((c) => [c.id, c]));
      app.cards = app.cards.map((c) => m.get(c.id) || c);
    }
    if (!alive) return;
    phase = 'review'; paint();
  }

  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || !root.contains(b) || b.disabled) return;
    if (b.matches('[data-run]')) run(pool());
    else if (b.matches('[data-recheck]')) run(app.langCards().filter((c) => c.kind !== 'listen' && c.back));
    else if (b.matches('[data-stop]')) { ctl?.abort(); phase = 'review'; paint(); }
    else if (b.matches('[data-apply]')) {
      b.disabled = true;
      const picked = proposals.filter((p) => p.on);
      const now = Date.now();
      const updated = picked.map((p) => {
        const c = app.cards.find((x) => x.id === p.id);
        return c && { ...c, front: p.front, back: p.back, naturalCheckedAt: now, ...(c.ankiNoteId ? { ankiDirty: true } : {}) };
      }).filter(Boolean);
      try {
        await app.db.putCards(updated);
        const m = new Map(updated.map((c) => [c.id, c]));
        app.cards = app.cards.map((c) => m.get(c.id) || c);
        app.emit('cards');
        const inAnki = updated.filter((c) => c.ankiDirty).length;
        app.toast(`Updated ${updated.length} card${updated.length === 1 ? '' : 's'}.${inAnki ? ` Send to Anki (Settings) to update ${inAnki} there.` : ''}`);
        (await SFX)?.play?.('complete', { app });
        phase = 'done'; paint();
      } catch (e) { b.disabled = false; app.toast(`Couldn’t save: ${e?.message || e}`, { kind: 'error' }); }
    }
  });
  root.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!t.matches('[data-pick]')) return;
    const p = proposals.find((x) => x.id === t.dataset.pick);
    if (p) { p.on = t.checked; paint(); }
  });
  paint();
  return () => { alive = false; ctl?.abort(); };
}
