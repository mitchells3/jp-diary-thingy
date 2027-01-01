// story-player.js — plays a whole story with pause / resume / go back / slower. Used by lessons (step 3) and Read.
// The owner repaints on onChange and puts controls() in its HTML; clicks go through handle(button).
// Pause keeps the exact spot with the Gemini voice; a device voice can't, so it restarts at the current sentence.
import { html, raw } from './util.js';
import { speak, stopSpeaking, unlockTTS, isSpeaking, pauseSpeaking, resumeSpeaking, skipBack, activeEngine } from './tts.js';

const PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"></path></svg>';
const PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"></path></svg>';
const BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path></svg>';
export const BACK_SEC = 5;
/** One voice request stays under this many characters; a longer read is played in parts, split between paragraphs. */
export const PART_CHARS = 550;

/** Pure. Paragraphs → parts of at most `max` characters (a single longer paragraph stays whole). */
export function storyParts(paragraphs, max = PART_CHARS) {
  const out = [];
  for (const p of (Array.isArray(paragraphs) ? paragraphs : [paragraphs]).map((x) => String(x || '').trim()).filter(Boolean)) {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + p.length + 1 <= max) out[last] += `\n${p}`;
    else out.push(p);
  }
  return out;
}

/**
 * @param normalRate/slowRate  () → number
 * @param onChange             () → repaint
 * @returns player; player.state: 'idle' | 'loading' | 'playing' | 'paused'
 */
export function createStoryPlayer({ normalRate, slowRate, onChange = () => {} }) {
  let tok = 0;
  const pl = {
    state: 'idle', slow: false,
    /** Resolves { ended, started }, or null when something else took over (another play, stop()). */
    async play(paragraphs, { slow = false } = {}) {
      try { unlockTTS(); } catch { /* */ }
      stopSpeaking();
      const me = ++tok;
      pl.slow = slow; pl.state = 'loading'; onChange();
      let started = false, ended = false;
      for (const part of storyParts(paragraphs)) {
        ended = await speak(part, { rate: slow ? slowRate() : normalRate(), sentences: true,
          onStart: () => { if (me === tok && pl.state === 'loading') { started = true; pl.state = 'playing'; onChange(); } } }) === true;
        if (me !== tok) return null;
        if (!ended && isSpeaking()) { pl.state = 'idle'; onChange(); return null; } // another voice button was tapped
        if (!ended) break;
        pl.state = 'loading';
      }
      pl.state = 'idle'; onChange();
      return { ended, started };
    },
    stop() { const on = pl.state !== 'idle'; tok++; pl.state = 'idle'; if (on) { stopSpeaking(); onChange(); } },
    toggle() {
      if (pl.state === 'playing' && pauseSpeaking()) pl.state = 'paused';
      else if (pl.state === 'paused' && resumeSpeaking()) pl.state = 'playing';
      else return false;
      onChange();
      return true;
    },
    back() { return (pl.state === 'playing' || pl.state === 'paused') && skipBack(BACK_SEC); },
    /** Buttons for the current state. `replay` = it has been played before. */
    controls(what = 'story', { replay = true } = {}) {
      const s = pl.state, on = s === 'playing' || s === 'paused';
      const gem = activeEngine() === 'gemini';
      return html`<div class="lp-listen-row" role="group" aria-label="Play the ${what}">
        ${on ? html`<button type="button" class="btn btn-secondary btn-small" data-story="toggle">${raw(s === 'paused' ? PLAY : PAUSE)} ${s === 'paused' ? 'Resume' : 'Pause'}</button>
          <button type="button" class="btn btn-ghost btn-small" data-story="back">${raw(BACK)} ${gem ? `Back ${BACK_SEC} s` : 'Back a sentence'}</button>
          <button type="button" class="btn btn-ghost btn-small" data-story="play">Start over</button>`
          : s === 'loading' ? '' : html`<button type="button" class="btn btn-secondary btn-small" data-story="play" aria-label="${replay ? `Play again: the ${what}` : `Listen to the ${what}`}">${raw(PLAY)} ${replay ? 'Play again' : `Listen to the ${what}`}</button>`}
        ${s === 'loading' ? '' : html`<button type="button" class="btn btn-ghost btn-small" data-story="${on && pl.slow ? 'play' : 'slow'}">${on && pl.slow ? 'Normal speed' : 'Slower'}</button>`}
        ${s === 'loading' ? html`<span class="small muted" role="status"><span class="spin" aria-hidden="true"></span> Getting the voice…</span>`
          : on ? html`<span class="small muted" role="status">${s === 'paused' ? 'Paused' : `Playing${pl.slow ? ' slowly' : ''}…`}</span>` : ''}</div>`;
    },
    /** Space pauses / resumes, unless the learner is typing or on a control (where Space means "press it"). */
    onKey(ev) {
      if (ev.key !== ' ' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented) return;
      if (ev.target?.closest?.('input, textarea, select, button, a, summary, audio, video, [contenteditable], [role="dialog"]')) return;
      if (pl.state !== 'playing' && pl.state !== 'paused') return;
      ev.preventDefault();
      if (!ev.repeat) pl.toggle();
    },
  };
  return pl;
}
