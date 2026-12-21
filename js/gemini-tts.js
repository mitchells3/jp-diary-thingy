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
let mem = { lastGood: null, bad: {} };
function readHealth() {
  try {
    const raw = globalThis.localStorage?.getItem(HEALTH_KEY);
    if (raw) { const h = JSON.parse(raw); return { lastGood: h?.lastGood || null, bad: { ...(h?.bad || {}) } }; }
  } catch { /* ignore */ }
  return { lastGood: mem.lastGood, bad: { ...mem.bad } };
}
function writeHealth(h) {
  mem = { lastGood: h.lastGood, bad: { ...h.bad } };
  try { globalThis.localStorage?.setItem(HEALTH_KEY, JSON.stringify(mem)); } catch { /* ignore */ }
}
export function resetTTSHealth() {
  mem = { lastGood: null, bad: {} };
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
export function styleText(style, rate) {
  return [`Natural standard Tokyo Japanese`, style, pacePhrase(rate)].filter(Boolean).join(', ');
}

export function buildInteractionsBody({ model, text, voice, style, rate }) {
  return {
    model,
    input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: styleText(style, rate) }] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice }] },
  };
}

export function buildGenerateContentBody({ text, voice, style, rate }) {
  // Older TTS models take the delivery direction as a "Say …:" prefix (the documented pattern).
  return {
    contents: [{ parts: [{ text: `Say this in ${styleText(style, rate).toLowerCase()}: ${text}` }] }],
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
