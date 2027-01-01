// speak-ai.js — "Say your answer": one short recording → the words the learner said, to fill an answer box.
// The model is told to report mistakes as they were said, and never sees the right answer.
import { AIError, generateJson, blobToBase64, isObj } from './ai.js';
import { activeLang } from './lang.js';

const langName = () => (activeLang() === 'ko' ? 'Korean' : 'Japanese');
const line = (s, n = 300) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export const HEAR_SCHEMA = {
  type: 'object',
  properties: {
    heard: { type: 'string', enum: ['speech', 'silence'], description: 'silence = no usable speech.' },
    said: { type: 'string', description: 'Exactly what was said, mistakes included.' },
  },
  required: ['heard', 'said'],
};

/** Pure. blank = the exercise sentence, when the answer goes in a gap. */
export function buildHearPrompt({ blank = '' } = {}) {
  return [
    `The audio is a ${langName()} learner (native English speaker) answering an exercise out loud in ${langName()}. Report what they said. Do not judge, correct or complete it: if they made a mistake, keep the mistake.`,
    'said: a word-for-word transcript in normal spelling.',
    blank ? `The exercise is a sentence with a gap: "${line(blank)}". If they read out the whole sentence, "said" is only the words they put in the gap. If they said only a word or phrase, give that.` : '',
  ].filter(Boolean).join('\n');
}

/** Pure. → what was said. Throws AIError('no_speech'). */
export function normaliseHeard(raw) {
  if (!isObj(raw)) throw new AIError('bad_response', 'Invalid answer');
  const said = line(raw.said);
  if (raw.heard === 'silence' || !said) throw new AIError('no_speech', 'No speech heard');
  return said;
}

export async function hearAnswer({ apiKey, model, wavBlob, blank = '', signal } = {}) {
  const { data } = await generateJson({
    apiKey, model, signal, schema: HEAR_SCHEMA, timeoutMs: 20000, maxOutputTokens: 2048, maxModels: 3, what: 'spoken answer',
    systemInstruction: `You transcribe short spoken answers from a ${langName()} learner. Return one JSON object matching the schema.`,
    parts: [{ inlineData: { mimeType: 'audio/wav', data: await blobToBase64(wavBlob) } }, { text: buildHearPrompt({ blank }) }],
  });
  return normaliseHeard(data);
}
