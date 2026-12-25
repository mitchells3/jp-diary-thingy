// js/views/share.js — #/share/<entryId>: send an entry to a teacher as one self-contained HTML file, and import the
// comments file the teacher sends back (v8 wave 3, Tracks agent). See js/share.js for the page + file format.
import { html, raw, formatDateJa, formatBytes } from '../util.js';
import { icons } from './icons.js';
import { exportForTeacher, parseTeacherComments, mergeTeacherComments, teacherCommentsSection, entrySentences, AUDIO_WARN_BYTES } from '../share.js';

const NAME_KEY = 'hn-share-from'; // per device, not exported (just the learner's own display name for the page)
const lsGet = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

export async function render(root, app, id) {
  let entry = (id && (app.getEntry?.(id) || (await app.db.getEntry(id)))) || null;
  if (!entry) {
    root.innerHTML = String(html`<header class="page-head"><a class="back-btn" href="#/calendar" aria-label="Back">${raw(icons.back)}</a><h1>Entry not found</h1></header>
      <div class="card"><p>Open an entry and tap <b>Share with teacher</b>.</p></div>`);
    return undefined;
  }
  let audioBytes = null;
  if (entry.audioId && !entry.typed) {
    try { const rec = await app.db.getAudio(entry.audioId); audioBytes = rec?.blob?.size ?? null; } catch { audioBytes = null; }
  }
  const opts = { includeAudio: false, includeRewrite: true, includeCorrections: true, from: lsGet(NAME_KEY) };
  let busy = false, msg = '', msgKind = '';
  const offs = [];

  function paint() {
    const n = entrySentences(entry).length;
    const a = entry.analysis;
    root.innerHTML = String(html`
      <header class="page-head">
        <a class="back-btn" href="#/entry/${encodeURIComponent(entry.id)}" aria-label="Back to the entry">${raw(icons.back)}</a>
        <div class="grow"><p class="eyebrow">Share with my teacher</p><h1 lang="ja">${formatDateJa(entry.date)}</h1></div>
      </header>
      <section class="card sh-card" aria-labelledby="sh-h1">
        <h2 class="card-title" id="sh-h1">1 · Send it</h2>
        <p class="small muted">Makes <b>one file</b> your teacher opens in any browser — no app or account needed. They write a comment under each sentence and send you back a small comments file.</p>
        <ul class="sh-what small">
          <li>${n ? `${n} sentence${n === 1 ? '' : 's'} of your transcript` : 'No transcript yet — the teacher can still listen and comment overall'}</li>
          ${a?.corrections?.length ? html`<li><label class="check"><input type="checkbox" data-opt="includeCorrections" ${opts.includeCorrections ? 'checked' : ''}> The app’s corrections (${a.corrections.length}, marked as AI suggestions)</label></li>` : ''}
          ${a?.naturalRewrite ? html`<li><label class="check"><input type="checkbox" data-opt="includeRewrite" ${opts.includeRewrite ? 'checked' : ''}> The natural version + translation</label></li>` : ''}
          ${audioBytes ? html`<li><label class="check"><input type="checkbox" data-opt="includeAudio" ${opts.includeAudio ? 'checked' : ''}> My recording (${formatBytes(audioBytes)})</label>
            ${opts.includeAudio && audioBytes > AUDIO_WARN_BYTES ? html`<p class="small sh-warn" role="note">That’s a big file — many email services refuse attachments over 20–25 MB. Try a chat app or a shared drive.</p>` : ''}</li>` : ''}
        </ul>
        <label class="sh-from"><span class="small muted">Your name on the page (optional)</span>
          <input class="input" data-from maxlength="60" value="${opts.from}" autocomplete="name"></label>
        <p class="small muted">Never included: your settings, your API key, other entries, your cards or your notes.</p>
        <div class="sh-actions"><button class="btn btn-primary" data-export ${busy ? 'disabled' : ''}>${raw(icons.archive)} Download page for my teacher</button>
          ${typeof navigator !== 'undefined' && navigator.canShare ? html`<button class="btn btn-secondary" data-sharefile ${busy ? 'disabled' : ''}>Share…</button>` : ''}</div>
      </section>
      <section class="card sh-card" aria-labelledby="sh-h2">
        <h2 class="card-title" id="sh-h2">2 · Get the comments back</h2>
        <p class="small muted">When your teacher sends you <code>…-teacher-comments.json</code>, open it here. The comments are saved with this entry.</p>
        <label class="btn btn-secondary sh-import"><input type="file" accept=".json,application/json" data-import hidden> Import teacher comments</label>
      </section>
      <p class="sh-msg ${msgKind}" role="status" aria-live="polite">${msg}</p>
      ${raw(String(teacherCommentsSection(entry) || ''))}
      ${(entry.teacherComments || []).length ? html`<p class="center"><button class="btn btn-ghost btn-small" data-clearcomments>Remove teacher comments from this entry</button></p>` : ''}`);
  }

  async function build() {
    opts.from = (root.querySelector('[data-from]')?.value || '').trim();
    lsSet(NAME_KEY, opts.from);
    return exportForTeacher(app, entry, opts);
  }
  function say(text, kind = '') { msg = text; msgKind = kind; paint(); }

  root.addEventListener('change', async (ev) => {
    const t = ev.target;
    if (t.dataset?.opt) { opts[t.dataset.opt] = !!t.checked; opts.from = (root.querySelector('[data-from]')?.value || '').trim(); paint(); return; }
    if (t.matches?.('[data-import]') && t.files?.[0]) {
      const file = t.files[0];
      if (file.size > 2 * 1024 * 1024) { say('That file is too big to be a comments file.', 'err'); return; }
      const res = parseTeacherComments(await file.text());
      if (!res.ok) { say(res.error, 'err'); return; }
      if (res.data.entryId && res.data.entryId !== entry.id) {
        const ok = await app.confirm({ title: 'Different entry?', body: `These comments were written for ${res.data.entryDate ? formatDateJa(res.data.entryDate) : 'another entry'}. Attach them to this entry anyway?`, ok: 'Attach here' });
        if (!ok) return;
      }
      const next = await app.patchEntry(entry.id, { teacherComments: mergeTeacherComments(entry.teacherComments, res.data) });
      if (next) entry = next;
      const n = res.data.comments.length;
      say(`Added ${n} comment${n === 1 ? '' : 's'}${res.data.overall ? ' + an overall note' : ''}${res.data.teacher ? ` from ${res.data.teacher}` : ''}.`, 'ok');
    }
  });
  root.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.matches('[data-export]') || b.matches('[data-sharefile]')) {
      if (busy) return;
      busy = true;
      try {
        const out = await build();
        if (b.matches('[data-sharefile]') && typeof File !== 'undefined') {
          const file = new File([out.blob], out.filename, { type: 'text/html' });
          if (navigator.canShare?.({ files: [file] })) {
            try { await navigator.share({ files: [file], title: 'My Japanese diary entry' }); busy = false; say('Shared.', 'ok'); return; } catch (e) { if (e?.name === 'AbortError') { busy = false; paint(); return; } }
          }
        }
        download(out.blob, out.filename);
        busy = false;
        say(`Saved ${out.filename} (${formatBytes(out.bytes)})${opts.includeAudio && !out.audioIncluded ? ' — the recording couldn’t be added' : ''}. Send it to your teacher by email or chat.`, 'ok');
      } catch (e) {
        busy = false;
        console.warn('share export failed', e);
        say(`Couldn’t make the file: ${e?.message || e}`, 'err');
      }
      return;
    }
    if (b.matches('[data-clearcomments]')) {
      const ok = await app.confirm({ title: 'Remove teacher comments?', body: 'You can import the file again later.', ok: 'Remove', danger: true });
      if (!ok) return;
      const next = await app.patchEntry(entry.id, { teacherComments: [] });
      if (next) entry = next;
      say('Removed.', '');
    }
  });
  offs.push(app.on('entry', (e) => { if (e?.id === entry.id) { entry = e; } }));
  paint();
  return () => offs.forEach((f) => f());
}
