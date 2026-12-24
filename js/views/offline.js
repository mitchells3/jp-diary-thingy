// offline.js — v8: a small "you're offline" banner for Today, Practice, a practice session and the tutor sheet.
// mountOffline(el, app, what, { onChange }) fills `el` and keeps it in step with the connection (onChange runs on each
// online/offline event, not at mount); returns an unsubscribe function.
import { html } from '../util.js';

const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

const TEXT = {
  today: 'Record or type as usual — your entry is saved on this phone and gets feedback when you’re back online.',
  practice: 'Practice needs Gemini, so replies wait until you’re back online. Anything you send is kept and sent automatically.',
  session: 'Your turns are kept and sent automatically when the connection comes back.',
  tutor: 'The tutor needs Gemini — ask your question when you’re back online.',
};

export function offlineHtml(what = 'today') {
  return html`<p class="ofl-text"><b>You’re offline.</b> <span>${TEXT[what] || TEXT.today}</span></p>`;
}

export function mountOffline(el, app, what = 'today', { onChange } = {}) {
  if (!el) return () => {};
  const paint = (notify) => {
    const off = isOffline();
    el.hidden = !off;
    el.classList.add('ofl-banner');
    el.setAttribute('role', 'status');
    el.innerHTML = off ? String(offlineHtml(what)) : '';
    if (notify) { try { onChange?.(off); } catch { /* */ } }
  };
  paint(false);
  const on = () => paint(true);
  window.addEventListener('online', on);
  window.addEventListener('offline', on);
  return () => { window.removeEventListener('online', on); window.removeEventListener('offline', on); };
}
