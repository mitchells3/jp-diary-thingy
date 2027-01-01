// feedback-prefs.js — v8 Pedagogy: the small "Feedback options" panel shown on entries, practice sessions and Trends.
// Settings keys: tryFirst (default true), narrowFocus (false), feedbackStyle ('notes' | 'recast' | 'explicit'),
// showPitchScores (false). Everything is stored with app.setSetting, so it's included in backups.
import { activeLang } from '../lang.js';
import { html } from '../util.js';
import { feedbackPrefs, FEEDBACK_STYLES, FEEDBACK_STYLE_LABEL } from '../feedback.js';

/**
 * @param show which rows: any of 'tryFirst' | 'narrow' | 'style' | 'pitch'
 * @param open start expanded
 */
export function prefsPanel(app, { show = ['tryFirst', 'narrow', 'style', 'pitch'], open = false, title = 'Feedback options' } = {}) {
  const p = feedbackPrefs(app.settings);
  const row = (key, label, sub, on) => html`<label class="fbp-row"><input type="checkbox" data-fbpref="${key}" ${on ? 'checked' : ''}>
    <span><b>${label}</b><br><span class="small muted">${sub}</span></span></label>`;
  return html`<details class="fbp" data-fbprefs ${open ? 'open' : ''}><summary class="small">${title}</summary>
    <div class="fbp-body">
      ${show.includes('tryFirst') ? row('tryFirst', 'Try it first', 'Errors you can fix yourself are highlighted with the fix hidden — have a go before you see it.', p.tryFirst) : ''}
      ${show.includes('narrow') ? row('narrowFocus', 'Only flag today’s target + major errors', 'Everything is still checked; smaller notes wait behind a tap.', p.narrow) : ''}
      ${show.includes('style') ? html`<fieldset class="fbp-style"><legend class="small"><b>Practice partner feedback</b></legend>
        ${FEEDBACK_STYLES.map((k) => html`<label class="fbp-radio"><input type="radio" name="fbp-style" value="${k}" data-fbstyle ${p.style === k ? 'checked' : ''}>
          <span><b>${FEEDBACK_STYLE_LABEL[k][0]}</b>${k === 'notes' ? html` <span class="small muted">(default)</span>` : ''}<br><span class="small muted">${FEEDBACK_STYLE_LABEL[k][1]}</span></span></label>`)}
      </fieldset>` : ''}
      ${show.includes('pitch') && activeLang() !== 'ko' ? row('showPitchScores', 'Show pitch-accent scores', 'Off by default: judging pitch from a phone recording is unreliable. Pitch notes still appear, marked “AI guess”.', p.showPitch) : ''}
    </div></details>`;
}

/** Wire change events inside `root`; onChange(key, value) after saving. Returns cleanup. */
export function bindPrefs(root, app, onChange = () => {}) {
  const fn = async (ev) => {
    const t = ev.target;
    if (t?.dataset?.fbpref) {
      const key = t.dataset.fbpref;
      await app.setSetting(key, !!t.checked);
      onChange(key, !!t.checked);
    } else if (t?.dataset && 'fbstyle' in t.dataset && t.checked) {
      await app.setSetting('feedbackStyle', t.value);
      onChange('feedbackStyle', t.value);
    }
  };
  root.addEventListener('change', fn);
  return () => root.removeEventListener('change', fn);
}
