// js/share.js — teacher sharing (v8 wave 3, Tracks agent). Pure + small browser helpers.
//   buildShareHtml(entry, opts)     → one self-contained HTML page for a teacher: transcript, natural rewrite, the app's
//                                     corrections (marked as AI suggestions), optional embedded audio (data: URL), a
//                                     comment box per sentence + an overall one, and "Download comments" (small JSON).
//                                     Never includes settings, the API key or anything else from the app. No external
//                                     requests: CSP default-src 'none', inline style/script only, media from data: only.
//   parseTeacherComments(text)      → { ok:true, data } | { ok:false, error } (validated, capped, normalised)
//   mergeTeacherComments(list, data, now) → next entry.teacherComments (one record per teacher+savedAt)
//   teacherCommentsSection(entry)   → html`` card for the entry page (escaped)
//   entrySentences(entry)           → [{ i, ja, start, fix:{ original, corrected, explanation }|null }]
//   exportForTeacher(app, entry, { includeAudio, includeRewrite, includeCorrections, from }) → { blob, filename, bytes }
import { html, escapeHtml, formatDateJa } from './util.js';

export const SHARE_KIND = 'hanashi-nikki-teacher-comments';
export const SHARE_VERSION = 1;
export const LIMITS = { comment: 4000, overall: 8000, teacher: 80, sentences: 300, records: 20, ja: 600 };
/** Above this, the share view warns that the file may be too big to email (most mail limits are 20–25 MB). */
export const AUDIO_WARN_BYTES = 15 * 1024 * 1024;

const str = (v, n = 10000) => (typeof v === 'string' ? v : v == null ? '' : String(v)).slice(0, n);
const clean = (v, n) => str(v, n).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();

/** Split typed text into sentences (keeps the 。！？ with the sentence). */
export function splitTyped(text) {
  return String(text || '').replace(/\r/g, '').split(/(?<=[。！？!?])|\n+/).map((s) => s.trim()).filter(Boolean);
}

/** The sentences a teacher comments on, with the app's correction for each (if any). */
export function entrySentences(entry) {
  const a = entry?.analysis;
  const rows = Array.isArray(a?.transcript) && a.transcript.length
    ? a.transcript.map((t, i) => ({ i, ja: clean(t?.text, LIMITS.ja), start: Number.isFinite(Number(t?.start)) ? Number(t.start) : null }))
    : splitTyped(entry?.text).map((ja, i) => ({ i, ja: clean(ja, LIMITS.ja), start: null }));
  const fixes = Array.isArray(a?.corrections) ? a.corrections : [];
  return rows.filter((r) => r.ja).slice(0, LIMITS.sentences).map((r) => {
    const c = fixes.find((x) => Number(x?.sentenceIndex) === r.i);
    return { ...r, fix: c ? { original: clean(c.original, LIMITS.ja), corrected: clean(c.corrected, LIMITS.ja), explanation: clean(c.explanation, 800) } : null };
  });
}

/** JSON for an inline <script type="application/json">: safe against </script> and line separators. */
export function scriptJson(v) {
  return JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function shareFileName(entry, ext = 'html') {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(entry?.date || '') ? entry.date : 'entry';
  return ext === 'json' ? `hanashi-nikki-${d}-teacher-comments.json` : `hanashi-nikki-${d}-for-teacher.html`;
}

const fmtTime = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '');

const PAGE_CSS = `
:root{color-scheme:light dark;--bg:#f6f1e7;--card:#fffdf8;--ink:#1f1b16;--muted:#6b6257;--line:#e4dccd;--accent:#b4472b;--ok:#2f6b3a}
@media (prefers-color-scheme:dark){:root{--bg:#1c1a17;--card:#26231f;--ink:#f1ebe1;--muted:#b3a99b;--line:#3a352e;--accent:#e2876b;--ok:#8cc79a}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
[lang=ja],.ja{font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",Meiryo,sans-serif}
main{max-width:760px;margin:0 auto;padding:20px 16px 60px}h1{font-size:1.4rem;margin:.2em 0}h2{font-size:1.05rem;margin:1.6em 0 .5em}
.muted{color:var(--muted)}.small{font-size:.87rem}.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:12px 0}
.s{display:grid;gap:6px}.s-ja{font-size:1.12rem}.s-n{display:inline-block;min-width:1.8em;color:var(--muted);font-size:.85rem}
.fix{border-left:3px solid var(--accent);padding:4px 10px;font-size:.92rem}.fix del{color:var(--accent)}.fix ins{text-decoration:none;color:var(--ok);font-weight:600}
textarea,input[type=text]{width:100%;font:inherit;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
textarea{min-height:3.2em;resize:vertical}label{font-size:.85rem;color:var(--muted)}
button{font:inherit;border:0;border-radius:999px;padding:10px 18px;background:var(--accent);color:#fff;font-weight:600;cursor:pointer}
button.secondary{background:transparent;color:var(--ink);border:1px solid var(--line)}audio{width:100%}
.bar{position:sticky;bottom:0;background:var(--bg);padding:12px 0;display:flex;gap:10px;flex-wrap:wrap;align-items:center;border-top:1px solid var(--line)}
.status{font-size:.9rem}.tag{font-size:.75rem;border:1px solid var(--line);border-radius:999px;padding:1px 8px;color:var(--muted)}
pre{white-space:pre-wrap;word-break:break-all;font-size:.78rem;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}`;

// The teacher page's script: collects comments, saves a draft in this browser, downloads a JSON file. No network.
const PAGE_JS = `(function(){
var meta=JSON.parse(document.getElementById('hn-meta').textContent);
var key='hn-teacher-draft-'+meta.entryId;
function boxes(){return Array.prototype.slice.call(document.querySelectorAll('textarea[data-i]'));}
function collect(){return{kind:meta.kind,version:meta.version,entryId:meta.entryId,entryDate:meta.entryDate,
teacher:(document.getElementById('teacher').value||'').trim(),overall:(document.getElementById('overall').value||'').trim(),
comments:boxes().map(function(t){return{i:Number(t.getAttribute('data-i')),ja:t.getAttribute('data-ja')||'',comment:t.value.trim()};}).filter(function(c){return c.comment;}),
savedAt:new Date().toISOString()};}
try{var d=JSON.parse(localStorage.getItem(key)||'null');if(d){document.getElementById('teacher').value=d.teacher||'';document.getElementById('overall').value=d.overall||'';
(d.comments||[]).forEach(function(c){var t=document.querySelector('textarea[data-i="'+Number(c.i)+'"]');if(t)t.value=c.comment||'';});}}catch(e){}
var timer=0;document.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){try{localStorage.setItem(key,JSON.stringify(collect()));}catch(e){}},400);});
function status(t){document.getElementById('status').textContent=t;}
document.getElementById('dl').addEventListener('click',function(){
var data=collect();if(!data.comments.length&&!data.overall){status('Write at least one comment first.');return;}
var text=JSON.stringify(data,null,2);document.getElementById('raw').textContent=text;
try{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=meta.fileName;
document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},2000);
status('Downloaded '+meta.fileName+' — send this file back to your student.');}catch(e){status('Download blocked — copy the text below and send it instead.');}
document.getElementById('rawwrap').hidden=false;});
})();`;

/**
 * Build the self-contained page. opts: { includeAudio, audioDataUrl, includeRewrite = true, includeCorrections = true, from }
 * Only these entry fields are read: id, date, createdAt, prompt, durationSec, typed, text, analysis.transcript /
 * corrections / naturalRewrite / translation.
 */
export function buildShareHtml(entry, opts = {}) {
  const { includeAudio = false, audioDataUrl = '', includeRewrite = true, includeCorrections = true, from = '' } = opts;
  const a = entry?.analysis || null;
  const sentences = entrySentences(entry);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(entry?.date || '') ? entry.date : '';
  const meta = { kind: SHARE_KIND, version: SHARE_VERSION, entryId: str(entry?.id, 120), entryDate: date, fileName: shareFileName(entry, 'json') };
  const audioOk = includeAudio && /^data:audio\/[a-z0-9.+-]+(;[a-z0-9=.+-]+)*;base64,[A-Za-z0-9+/=]+$/i.test(audioDataUrl || '');
  const who = clean(from, 60);
  const rewrite = includeRewrite && a ? clean(a.naturalRewrite, 4000) : '';
  const translation = includeRewrite && a ? clean(a.translation, 4000) : '';
  const body = html`<main>
  <p class="muted small">話し日記 Hanashi Nikki · a speaking-diary entry${who ? html` from <b>${who}</b>` : ''}</p>
  <h1 lang="ja">${date ? formatDateJa(date) : '日記'}</h1>
  ${entry?.prompt?.ja ? html`<p><span lang="ja">${clean(entry.prompt.ja, 400)}</span><br><span class="muted small">${clean(entry.prompt.en, 400)}</span></p>` : ''}
  <div class="card small"><b>For the teacher:</b> this is what your student said (as transcribed by an AI, so small transcription errors are possible).
    Write a comment under any sentence you like and an overall comment at the bottom, then press <b>Download comments</b> and send the small file back.
    Your notes are kept in this browser while you work. Nothing is uploaded anywhere.</div>
  ${audioOk ? html`<h2>Recording</h2><audio controls preload="metadata" src="${audioDataUrl}"></audio>` : ''}
  <h2>What I said <span lang="ja" class="muted">（書き起こし）</span></h2>
  ${sentences.length ? sentences.map((s) => html`<section class="card s" id="s${s.i}">
    <div><span class="s-n">${s.i + 1}</span>${s.start != null ? html` <span class="tag">${fmtTime(s.start)}</span>` : ''}</div>
    <p class="s-ja" lang="ja">${s.ja}</p>
    ${includeCorrections && s.fix ? html`<div class="fix"><span class="tag">App’s suggestion (AI) — please check</span><br>
      <del lang="ja">${s.fix.original}</del> → <ins lang="ja">${s.fix.corrected}</ins>${s.fix.explanation ? html`<br><span class="muted small">${s.fix.explanation}</span>` : ''}</div>` : ''}
    <label for="c${s.i}">Your comment on sentence ${s.i + 1}</label>
    <textarea id="c${s.i}" data-i="${s.i}" data-ja="${s.ja}" lang="ja" maxlength="${LIMITS.comment}"></textarea>
  </section>`) : html`<p class="card muted">No transcript yet — please listen to the recording and leave an overall comment.</p>`}
  ${rewrite ? html`<h2>Natural version <span lang="ja" class="muted">（自然な言い方・AI）</span></h2><div class="card"><p lang="ja">${rewrite}</p>${translation ? html`<p class="muted small">${translation}</p>` : ''}</div>` : ''}
  <h2>Overall comment</h2>
  <div class="card"><label for="overall">Overall feedback (anything — pronunciation, what to practise next…)</label>
    <textarea id="overall" lang="ja" maxlength="${LIMITS.overall}" style="min-height:6em"></textarea>
    <label for="teacher">Your name (optional)</label><input type="text" id="teacher" maxlength="${LIMITS.teacher}" autocomplete="name"></div>
  <div class="bar"><button type="button" id="dl">Download comments</button><span class="status" id="status" role="status" aria-live="polite"></span></div>
  <div id="rawwrap" hidden><p class="small muted">If the download didn’t work, copy this text and send it to your student — they can paste it into a file named <code>${meta.fileName}</code>.</p><pre id="raw"></pre></div>
</main>`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src data:; img-src data:; form-action 'none'; base-uri 'none'">
<meta name="referrer" content="no-referrer">
<title>${escapeHtml(date ? `日記 ${date}` : '日記')} · for my teacher</title>
<style>${PAGE_CSS}</style></head>
<body>${String(body)}
<script type="application/json" id="hn-meta">${scriptJson(meta)}</script>
<script>${PAGE_JS}</script>
</body></html>`;
}

/** Validate + normalise a teacher-comments file. */
export function parseTeacherComments(text) {
  let d;
  try { d = typeof text === 'string' ? JSON.parse(text.replace(/^\uFEFF/, '')) : text; } catch { return { ok: false, error: 'That file isn’t valid JSON. Ask your teacher to download the comments again.' }; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { ok: false, error: 'That file doesn’t look like teacher comments.' };
  if (d.kind !== SHARE_KIND) return { ok: false, error: 'That file isn’t a Hanashi Nikki teacher-comments file.' };
  if (Number(d.version) > SHARE_VERSION) return { ok: false, error: 'This file was made by a newer version of the app — update the app and try again.' };
  const comments = (Array.isArray(d.comments) ? d.comments : []).slice(0, LIMITS.sentences)
    .map((c) => ({ i: Number.isInteger(Number(c?.i)) && Number(c.i) >= 0 ? Number(c.i) : -1, ja: clean(c?.ja, LIMITS.ja), comment: clean(c?.comment, LIMITS.comment) }))
    .filter((c) => c.comment && c.i >= 0);
  const overall = clean(d.overall, LIMITS.overall);
  if (!comments.length && !overall) return { ok: false, error: 'That file has no comments in it.' };
  const savedAt = Number.isFinite(Date.parse(d.savedAt)) ? new Date(Date.parse(d.savedAt)).toISOString() : '';
  return { ok: true, data: { entryId: clean(d.entryId, 120), entryDate: /^\d{4}-\d{2}-\d{2}$/.test(d.entryDate || '') ? d.entryDate : '', teacher: clean(d.teacher, LIMITS.teacher), overall, comments, savedAt } };
}

/** Pure: add one parsed comments file to an entry's list (same teacher + savedAt → replaced). Newest first. */
export function mergeTeacherComments(list, data, now = Date.now()) {
  const prev = Array.isArray(list) ? list : [];
  const rec = { id: `tc-${now}`, importedAt: now, teacher: data.teacher || '', overall: data.overall || '', savedAt: data.savedAt || '', items: (data.comments || []).map((c) => ({ i: c.i, ja: c.ja, comment: c.comment })) };
  const same = (x) => x && x.savedAt && x.savedAt === rec.savedAt && (x.teacher || '') === rec.teacher;
  return [rec, ...prev.filter((x) => !same(x))].slice(0, LIMITS.records);
}

/** Card for the entry page. Empty string when there are no comments. */
export function teacherCommentsSection(entry) {
  const list = Array.isArray(entry?.teacherComments) ? entry.teacherComments : [];
  if (!list.length) return '';
  const sentences = entrySentences(entry);
  return html`<section class="card tc-card" aria-labelledby="tc-h">
    <h2 class="card-title" id="tc-h"><span lang="ja">先生のコメント</span> · Teacher’s comments</h2>
    ${list.map((r) => html`<div class="tc-rec">
      <p class="small muted">${r.teacher ? html`<b>${r.teacher}</b> · ` : ''}${r.savedAt ? new Date(r.savedAt).toLocaleDateString() : ''}</p>
      ${r.overall ? html`<p class="tc-overall" lang="ja">${r.overall}</p>` : ''}
      ${(r.items || []).length ? html`<ul class="tc-list">${r.items.map((c) => {
        const s = sentences.find((x) => x.i === c.i);
        return html`<li><p class="tc-s" lang="ja"><span class="tc-n">${c.i + 1}</span> ${s?.ja || c.ja}</p><p class="tc-c" lang="ja">${c.comment}</p></li>`;
      })}</ul>` : ''}
    </div>`)}
    <a class="small" href="#/share/${encodeURIComponent(entry.id)}">Share again or import more →</a>
  </section>`;
}

/** Blob → data: URL (FileReader in browsers; Buffer in Node for tests). */
export async function blobToDataUrl(blob, mimeType) {
  const type = mimeType || blob?.type || 'application/octet-stream';
  if (typeof FileReader !== 'undefined') {
    const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
    return url.replace(/^data:[^;,]*/, `data:${type.split(';')[0]}`);
  }
  const buf = Buffer.from(await blob.arrayBuffer());
  return `data:${type.split(';')[0]};base64,${buf.toString('base64')}`;
}

/** Build the file for an entry (reads only its own audio record). -> { blob, filename, bytes, audioIncluded } */
export async function exportForTeacher(app, entry, { includeAudio = false, includeRewrite = true, includeCorrections = true, from = '' } = {}) {
  let audioDataUrl = '';
  if (includeAudio && entry?.audioId && !entry.typed) {
    const rec = await app.db.getAudio(entry.audioId);
    if (rec?.blob) audioDataUrl = await blobToDataUrl(rec.blob, rec.mimeType || rec.blob.type || 'audio/wav');
  }
  const page = buildShareHtml(entry, { includeAudio: !!audioDataUrl, audioDataUrl, includeRewrite, includeCorrections, from });
  const blob = new Blob([page], { type: 'text/html' });
  return { blob, filename: shareFileName(entry), bytes: blob.size, audioIncluded: !!audioDataUrl };
}
