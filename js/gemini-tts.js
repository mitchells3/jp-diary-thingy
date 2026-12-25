// gemini-tts.js — natural Japanese speech from Gemini's TTS models, with the user's own API key.
//
// Sources (checked 2026-12-21):
//   https://ai.google.dev/gemini-api/docs/speech-generation  (3.8 TTS models via the Interactions API:
//     POST v1beta/interactions, input[].content[].annotations[{type:'speech_metadata', style}],
//     response_format {type:'audio'}, generation_config.speech_config [{voice}], audio in steps[].content[].data,
//     unary default audio/wav 24 kHz mono 16-bit; older models returned headerless audio/l16)
//   https://ai.google.dev/gemini-api/docs/pricing  (gemini-3.1-flash-tts-preview and gemini-2.5-flash-preview-tts:
//     free tier "Free of charge"; 3.8 TTS not listed there yet, so it is tried first and skipped if unavailable)
//   Older generateContent form (3.1 / 2.5): generationConfig.responseModalities ['AUDIO'] +
//     speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName; audio in candidates[0].content.parts[].inlineData.
//
// This module only synthesises (fetch + decode). Playback, caching and the device-voice fallback live in tts.js.
// The ai.js module is passed in (loaded lazily by the app) so a broken ai.js can't stop the app from booting.

export const TTS_MODELS = [
  { id: 'gemini-3.8-flash-tts', api: 'interactions' },
  { id: 'gemini-3.1-flash-tts-preview', api: 'generateContent' },
  { id: 'gemini-2.5-flash-preview-tts', api: 'generateContent' },
];

/** Prebuilt voices offered in Settings (Gemini's descriptors). */
export const GEMINI_VOICES = [
  { id: 'Kore', label: 'Kore — firm, clear (female)' },
  { id: 'Aoede', label: 'Aoede — breezy (female)' },
  { id: 'Leda', label: 'Leda — youthful (female)' },
  { id: 'Sulafat', label: 'Sulafat — warm (female)' },
  { id: 'Puck', label: 'Puck — upbeat (male)' },
  { id: 'Charon', label: 'Charon — informative (male)' },
  { id: 'Achird', label: 'Achird — friendly (male)' },
  { id: 'Orus', label: 'Orus — firm (male)' },
];
export const DEFAULT_GEMINI_VOICE = 'Kore';

export const ttsConfig = { timeoutMs: 25000, maxChars: 600 };

// ---------- remembered model health (same idea as ai.js: try the one that worked, skip recent failures) ----------
const HEALTH_KEY = 'hanashi-tts-health';
let mem = { lastGood: null, bad: {}, noStreamUntil: 0 };
function readHealth() {
  try {
    const raw = globalThis.localStorage?.getItem(HEALTH_KEY);
    if (raw) { const h = JSON.parse(raw); return { lastGood: h?.lastGood || null, bad: { ...(h?.bad || {}) }, noStreamUntil: Number(h?.noStreamUntil) || 0 }; }
  } catch { /* ignore */ }
  return { lastGood: mem.lastGood, bad: { ...mem.bad }, noStreamUntil: mem.noStreamUntil || 0 };
}
function writeHealth(h) {
  mem = { lastGood: h.lastGood, bad: { ...h.bad }, noStreamUntil: Number(h.noStreamUntil) || 0 };
  try { globalThis.localStorage?.setItem(HEALTH_KEY, JSON.stringify(mem)); } catch { /* ignore */ }
}
export function resetTTSHealth() {
  mem = { lastGood: null, bad: {}, noStreamUntil: 0 };
  try { globalThis.localStorage?.removeItem(HEALTH_KEY); } catch { /* ignore */ }
}
export function orderTTSModels(health = readHealth(), now = Date.now()) {
  const until = (m) => Number(health.bad?.[m.id]) || 0;
  const list = TTS_MODELS.slice().sort((a, b) => (b.id === health.lastGood) - (a.id === health.lastGood));
  return [...list.filter((m) => until(m) <= now), ...list.filter((m) => until(m) > now).sort((a, b) => until(a) - until(b))];
}
/** True when every TTS model is cooling down (e.g. daily free voice quota used up). */
export function allTTSCoolingDown(now = Date.now()) {
  const h = readHealth();
  return TTS_MODELS.every((m) => (Number(h.bad?.[m.id]) || 0) > now);
}

// ---------- request bodies ----------
function pacePhrase(rate) {
  const r = Number(rate) || 1;
  if (r <= 0.8) return 'speaking slowly and very clearly for a language learner';
  if (r <= 0.92) return 'at a slightly slow, clear pace';
  if (r >= 1.15) return 'at a brisk, natural pace';
  return 'at a natural, clear pace';
}
export function styleText(style, rate, text = '') {
  // v8 Korean: Hangul lines (and no kana) are read as Seoul Korean
  const ko = /[\uac00-\ud7a3]/.test(text) && !/[\u3040-\u30ff]/.test(text);
  return [ko ? 'Natural standard Seoul Korean' : `Natural standard Tokyo Japanese`, style, pacePhrase(rate)].filter(Boolean).join(', ');
}

export function buildInteractionsBody({ model, text, voice, style, rate }) {
  return {
    model,
    input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: styleText(style, rate, text) }] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice }] },
  };
}

export function buildGenerateContentBody({ text, voice, style, rate }) {
  // Older TTS models take the delivery direction as a "Say …:" prefix (the documented pattern).
  return {
    contents: [{ parts: [{ text: `Say this in ${styleText(style, rate, text).toLowerCase()}: ${text}` }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
    },
  };
}

// ---------- response parsing ----------
export function extractAudio(body, api) {
  if (api === 'interactions') {
    const steps = Array.isArray(body?.steps) ? body.steps : [];
    for (let i = steps.length - 1; i >= 0; i--) {
      for (const c of Array.isArray(steps[i]?.content) ? steps[i].content : []) {
        if (c && typeof c.data === 'string' && c.data) return { data: c.data, mimeType: c.mime_type || c.mimeType || 'audio/wav' };
      }
    }
    const oa = body?.output_audio || body?.outputAudio;
    if (oa?.data) return { data: oa.data, mimeType: oa.mime_type || oa.mimeType || 'audio/wav' };
    return null;
  }
  for (const p of body?.candidates?.[0]?.content?.parts || []) {
    const d = p?.inlineData || p?.inline_data;
    if (d?.data) return { data: d.data, mimeType: d.mimeType || d.mime_type || 'audio/L16;rate=24000' };
  }
  return null;
}

function base64ToBytes(b64) {
  const bin = atob(String(b64).replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** WAV (RIFF) or headerless 16-bit little-endian PCM → { samples: Float32Array, sampleRate }. */
export function decodePcm(bytes, mimeType = '') {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o) => String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
  let sampleRate = Number((/rate=(\d+)/i.exec(mimeType) || [])[1]) || 24000;
  let channels = 1, start = 0, len = bytes.byteLength;
  if (bytes.byteLength >= 12 && tag(0) === 'RIFF' && tag(8) === 'WAVE') {
    let o = 12; start = -1;
    while (o + 8 <= bytes.byteLength) {
      const id = tag(o), size = dv.getUint32(o + 4, true);
      if (id === 'fmt ') { channels = dv.getUint16(o + 10, true) || 1; sampleRate = dv.getUint32(o + 12, true) || sampleRate; }
      if (id === 'data') { start = o + 8; len = Math.min(size, bytes.byteLength - start); break; }
      o += 8 + size + (size & 1);
    }
    if (start < 0) throw new Error('WAV without data chunk');
  }
  const frames = Math.floor(len / 2 / channels);
  const samples = new Float32Array(frames);
  for (let i = 0; i < frames; i++) samples[i] = dv.getInt16(start + i * 2 * channels, true) / 32768;
  return { samples, sampleRate };
}

/**
 * Synthesise Japanese speech. ai = the loaded ai.js module (for requestJson, keyHeaders, AIError, cooldownUntil).
 * Returns { samples, sampleRate, model }. Throws the last AIError when every model fails.
 */
export async function synthesize({ ai, apiKey, text, voice = DEFAULT_GEMINI_VOICE, style = '', rate = 1, signal }) {
  const t = String(text || '').trim();
  if (!t) throw new ai.AIError('bad_response', 'Nothing to say');
  if (t.length > ttsConfig.maxChars) throw new ai.AIError('too_large', 'Text too long for the Gemini voice');
  const health = readHealth();
  let lastErr;
  for (const m of orderTTSModels(health)) {
    const url = m.api === 'interactions'
      ? `${ai.API_BASE}/v1beta/interactions`
      : `${ai.API_BASE}/v1beta/models/${encodeURIComponent(m.id)}:generateContent`;
    const body = m.api === 'interactions'
      ? buildInteractionsBody({ model: m.id, text: t, voice, style, rate })
      : buildGenerateContentBody({ text: t, voice, style, rate });
    try {
      const { body: res } = await ai.requestJson(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...ai.keyHeaders(apiKey) },
        body: JSON.stringify(body),
      }, signal, { timeoutMs: ttsConfig.timeoutMs });
      const audio = extractAudio(res, m.api);
      if (!audio) throw new ai.AIError('bad_response', `${m.id} returned no audio`, { status: 200 });
      const decoded = decodePcm(base64ToBytes(audio.data), audio.mimeType);
      if (decoded.samples.length < decoded.sampleRate * 0.1) throw new ai.AIError('bad_response', `${m.id} returned empty audio`);
      if (health.lastGood !== m.id || health.bad[m.id]) { health.lastGood = m.id; delete health.bad[m.id]; writeHealth(health); }
      return { ...decoded, model: m.id };
    } catch (err) {
      if (err?.code === 'aborted' || err?.code === 'auth' || signal?.aborted) throw err;
      lastErr = err;
      // Model gone / wrong request shape (400) → skip for a week; quota → until reset; busy → a few minutes.
      let until = ai.cooldownUntil(err);
      if (!until && err?.code === 'bad_response' && (err.status === 400 || err.status === 404)) until = Date.now() + 7 * 24 * 3600 * 1000;
      if (!until && err?.code === 'bad_response') until = Date.now() + 10 * 60 * 1000;
      if (until) { health.bad[m.id] = until; if (health.lastGood === m.id) health.lastGood = null; writeHealth(health); }
    }
  }
  throw lastErr || new ai.AIError('model', 'No Gemini voice model available');
}

// ---------- streaming (3.8 Interactions API with "stream": true) ----------
// Raw REST event framing isn't documented, so the reader is tolerant: it accepts SSE ("data: {...}") lines or
// newline-delimited JSON, and takes base64 audio from delta.data (SDK: event_type 'step.delta', delta.type 'audio')
// or any content item carrying audio data. Chunks are headerless 16-bit LE PCM, 24 kHz mono.

/** Pull base64 audio chunks out of one parsed stream event. */
export function audioFromEvent(ev) {
  const out = [];
  if (!ev || typeof ev !== 'object') return out;
  const d = ev.delta;
  if (d && typeof d.data === 'string' && (!d.type || /audio/i.test(d.type))) out.push({ data: d.data, mimeType: d.mime_type || d.mimeType || '' });
  for (const step of Array.isArray(ev.steps) ? ev.steps : ev.step ? [ev.step] : []) {
    for (const c of Array.isArray(step?.content) ? step.content : []) {
      if (c && typeof c.data === 'string' && c.data && (!c.type || /audio/i.test(c.type))) out.push({ data: c.data, mimeType: c.mime_type || c.mimeType || '' });
    }
  }
  return out;
}

/** Split a growing text buffer into complete JSON event strings; returns { events, rest }. */
export function splitStreamText(buf) {
  const events = [];
  const lines = buf.split(/\r?\n/);
  const rest = lines.pop();
  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith(':') || line.startsWith('event:') || line.startsWith('id:')) continue;
    if (line.startsWith('data:')) line = line.slice(5).trim();
    if (line === '[DONE]') continue;
    line = line.replace(/^\[|^,|,$|\]$/g, '').trim(); // tolerate a streamed JSON array
    if (line) events.push(line);
  }
  return { events, rest };
}

/**
 * Stream speech from the 3.8 TTS model. Calls onChunk(Float32Array, sampleRate) as audio arrives.
 * Resolves { model, sampleRate } when done; throws an AIError (nothing played) if the stream fails before any audio.
 * Only used when the 3.8 model is not cooling down.
 */
export async function synthesizeStream({ ai, apiKey, text, voice = DEFAULT_GEMINI_VOICE, style = '', rate = 1, signal, onChunk }) {
  const m = TTS_MODELS.find((x) => x.api === 'interactions');
  const health = readHealth();
  if (!m || (Number(health.bad?.[m.id]) || 0) > Date.now()) throw new ai.AIError('model', 'Streaming voice model unavailable');
  const body = { ...buildInteractionsBody({ model: m.id, text: String(text).trim(), voice, style, rate }), stream: true,
    response_format: { type: 'audio', mime_type: 'audio/l16', sample_rate: 24000 } };
  const ctl = new AbortController();
  const onAbort = () => ctl.abort();
  signal?.addEventListener?.('abort', onAbort, { once: true });
  let timer = setTimeout(() => ctl.abort(), ttsConfig.timeoutMs);
  const fail = (err) => {
    const h = readHealth();
    if (err?.code === 'bad_response' && err.status === 400) {
      // The streaming request itself was rejected: stop streaming for a week, keep using the model normally.
      h.noStreamUntil = Date.now() + 7 * 24 * 3600 * 1000;
    } else {
      const until = ai.cooldownUntil(err) || (err?.status === 404 ? Date.now() + 7 * 24 * 3600 * 1000 : 0);
      if (until) { h.bad[m.id] = until; if (h.lastGood === m.id) h.lastGood = null; }
    }
    writeHealth(h);
    return err;
  };
  let got = 0, odd = null, sampleRate = 24000;
  try {
    let res;
    try {
      res = await fetch(`${ai.API_BASE}/v1beta/interactions`, {
        method: 'POST', headers: { 'content-type': 'application/json', ...ai.keyHeaders(apiKey) }, body: JSON.stringify(body), signal: ctl.signal,
      });
    } catch (e) {
      if (signal?.aborted) throw new ai.AIError('aborted', 'Aborted');
      throw new ai.AIError('network', 'Voice stream failed to start', { status: 504, cause: e });
    }
    if (!res.ok) {
      let j = null; try { j = await res.json(); } catch { /* */ }
      throw fail(ai.mapHttpError(res.status, j, res.headers));
    }
    const pushB64 = (b64, mime) => {
      sampleRate = Number((/rate=(\d+)/i.exec(mime || '') || [])[1]) || sampleRate;
      let bytes = base64ToBytes(b64);
      if (odd !== null) { const b = new Uint8Array(bytes.length + 1); b[0] = odd; b.set(bytes, 1); bytes = b; odd = null; }
      if (bytes.length >= 4 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF') { const d = decodePcm(bytes, mime); got += d.samples.length; onChunk?.(d.samples, d.sampleRate); return; }
      if (bytes.length & 1) { odd = bytes[bytes.length - 1]; bytes = bytes.slice(0, -1); }
      const { samples } = decodePcm(bytes, `audio/l16;rate=${sampleRate}`);
      if (samples.length) { got += samples.length; onChunk?.(samples, sampleRate); }
    };
    const handle = (txt) => {
      let ev; try { ev = JSON.parse(txt); } catch { return; }
      if (ev?.error) throw fail(ai.mapHttpError(ev.error.code || 500, ev, null));
      for (const a of audioFromEvent(ev)) pushB64(a.data, a.mimeType);
    };
    const reader = res.body?.getReader?.();
    let buf = '';
    if (reader) {
      const dec = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        clearTimeout(timer); timer = setTimeout(() => ctl.abort(), ttsConfig.timeoutMs); // timeout = silence, not total
        buf += dec.decode(value, { stream: true });
        const { events, rest } = splitStreamText(buf);
        buf = rest;
        for (const e of events) handle(e);
      }
    } else {
      buf = await res.text();
    }
    // Leftover: last line without newline, or a non-streamed single JSON body.
    const tail = buf.trim().replace(/^data:\s*/, '');
    if (tail) {
      let whole = null; try { whole = JSON.parse(tail); } catch { /* */ }
      if (whole) {
        if (got === 0 && !audioFromEvent(whole).length) { const a = extractAudio(whole, 'interactions'); if (a) pushB64(a.data, a.mimeType); }
        else for (const a of audioFromEvent(whole)) pushB64(a.data, a.mimeType);
      }
    }
    if (got < sampleRate * 0.1) {
      // The model answered but we couldn't read audio out of the stream: stop streaming for a week
      // (the model itself still works through the normal request).
      const h = readHealth(); h.noStreamUntil = Date.now() + 7 * 24 * 3600 * 1000; writeHealth(h);
      throw new ai.AIError('bad_response', 'Voice stream returned no audio', { status: 200 });
    }
    const h = readHealth();
    if (h.lastGood !== m.id || h.bad[m.id]) { h.lastGood = m.id; delete h.bad[m.id]; writeHealth(h); }
    return { model: m.id, sampleRate };
  } catch (err) {
    if (signal?.aborted) throw new ai.AIError('aborted', 'Aborted');
    if (err instanceof ai.AIError) { err.partial = got > 0; throw err; }
    if (got === 0) { const h = readHealth(); h.noStreamUntil = Date.now() + 24 * 3600 * 1000; writeHealth(h); } // reader/parse problem
    const e = new ai.AIError('network', `Voice stream error: ${err?.message || err}`, { status: 504, cause: err });
    e.partial = got > 0;
    throw e;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.('abort', onAbort);
  }
}

/** Should the streaming path be tried first? (3.8 not cooling down and not known-worse than another model.) */
export function streamingPreferred(now = Date.now()) {
  const h = readHealth();
  const m = TTS_MODELS.find((x) => x.api === 'interactions');
  if (!m || (Number(h.bad?.[m.id]) || 0) > now || (Number(h.noStreamUntil) || 0) > now) return false;
  return !h.lastGood || h.lastGood === m.id;
}
