// js/tutor-ai.js — "Ask why?" tutor (Feedback agent, v7). One Gemini call per question via the shared generateJson
// transport in ai.js (model fallback, schema fallback, JSON repair). Text only, short answers, N3, stays on one sentence.
import { AIError, generateJson, asText, asArray, isObj } from './ai.js';

/** Questions per thread (each one is one Gemini request). */
export const TUTOR_MAX_TURNS = 6;

export const tutorConfig = { timeoutMs: 30000, maxModels: 3, maxTokens: 2048, historyAnswerChars: 500, questionChars: 400 };

/** Quick questions offered as chips. `q` is what is sent; `label` is what the learner sees. */
export const TUTOR_CHIPS = [
  { id: 'why', label: 'Why is mine wrong?', q: 'Why is what I said wrong? What would a native hear when I say it my way?' },
  { id: 'ever', label: 'Is mine ever OK?', q: 'Is my version ever OK — in any situation, register or region? Be honest if it is actually fine.' },
  { id: 'casual', label: 'More casual?', q: 'How would I say the corrected version more casually, to a friend?' },
  { id: 'polite', label: 'More polite?', q: 'How would I say the corrected version more politely, e.g. to a teacher, client or my boss?' },
  { id: 'example', label: 'Another example', q: 'Give me another short, natural example that uses the same point, in a different everyday situation.' },
];

export const TUTOR_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string', description: 'Short, concrete English answer (2-5 sentences). Japanese only for Japanese words.' },
    examples: {
      type: 'array', minItems: 0, maxItems: 3,
      items: {
        type: 'object',
        properties: {
          ja: { type: 'string', description: 'One short natural Japanese sentence a native would really say.' },
          en: { type: 'string', description: 'English translation.' },
          note: { type: 'string', description: 'Who you would say it to / register, e.g. "casual, friends" or "polite, a client".' },
        },
        required: ['ja', 'en', 'note'],
      },
    },
  },
  required: ['answer', 'examples'],
};

const clip = (v, n) => { const s = asText(v); return s.length > n ? `${s.slice(0, n - 1)}…` : s; };

export function buildTutorPrompt({ context = {}, history = [], question = '', level = 'N3' } = {}) {
  const c = isObj(context) ? context : {};
  const system = `You are a friendly, precise Japanese tutor for an adult JLPT ${level} learner whose first language is English. The learner is asking follow-up questions about ONE correction of something they said. Return one JSON object matching the schema.
- answer: in English, 2-5 short sentences, concrete and specific to THIS sentence. Plain words; if you use a grammar term, explain it in a few words. Japanese only for Japanese words and examples. No furigana except for kanji above ${level} (reading in parentheses).
- Stay on this sentence and this correction. If the question is unrelated, answer in one line and steer back.
- Be honest. If the learner's original is actually fine, or fine in some situation/register/region, say so plainly and say when. If the correction was only a style preference, or was wrong, say so. Never invent rules or exceptions.
- The learner may ask in English or Japanese; always answer in English.
- examples: 0-3 short sentences, only when they help (always for "another example", "more casual", "more polite"). SOUND NATIVE: each must be what a native speaker would actually say in that situation and register — not a literal translation or textbook sentence. Casual speech uses real contractions and dropped particles (〜てる, 〜じゃん, 行く？); polite speech uses natural です/ます or keigo where people really use it. note = who you'd say it to and the register, e.g. "casual, friends" or "polite, a client". For a mainly written word, label the example "(written / formal — not for chat)".
- Don't repeat earlier answers in this thread; build on them.`;
  const lines = [
    `Where: ${c.source === 'session' ? `a practice conversation${c.scenario ? ` (${clip(c.scenario, 80)})` : ''}` : c.source === 'lesson' ? 'a lesson exercise' : 'a spoken diary entry'}${c.register ? `; register: ${clip(c.register, 20)}` : ''}.`,
    c.sentence && c.sentence !== c.original ? `Full sentence the learner said: ${clip(c.sentence, 300)}` : '',
    `Learner said: ${clip(c.original, 300)}`,
    `Correction: ${clip(c.corrected, 300)}`,
    c.explanation ? `Explanation given: ${clip(c.explanation, 300)}` : '',
    c.type ? `Mistake type: ${clip(c.type, 20)}${c.severity ? ` (${clip(c.severity, 10)})` : ''}` : '',
  ];
  const h = asArray(history).filter((t) => isObj(t) && asText(t.q) && asText(t.a)).slice(-(TUTOR_MAX_TURNS - 1));
  if (h.length) {
    lines.push('Thread so far:');
    for (const t of h) {
      lines.push(`Q: ${clip(t.q, tutorConfig.questionChars)}`);
      const ex = asArray(t.examples).filter(isObj).map((e) => asText(e.ja)).filter(Boolean);
      lines.push(`A: ${clip(t.a, tutorConfig.historyAnswerChars)}${ex.length ? ` [examples: ${ex.slice(0, 3).join(' / ')}]` : ''}`);
    }
  }
  lines.push(`Learner's question: ${clip(question, tutorConfig.questionChars)}`);
  return { system, user: lines.filter(Boolean).join('\n') };
}

/** Pure: model output → { answer, examples }. Throws AIError('bad_response') if there is no answer. */
export function normaliseTutor(raw) {
  if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = { answer: raw }; } }
  if (!isObj(raw)) raw = {};
  const answer = clip(raw.answer, 1500);
  const examples = asArray(raw.examples)
    .filter((e) => isObj(e) && asText(e.ja))
    .slice(0, 3)
    .map((e) => ({ ja: clip(e.ja, 200), en: clip(e.en, 240), note: clip(e.note, 80) }));
  if (!answer && !examples.length) throw new AIError('bad_response', 'The tutor returned an empty answer');
  return { answer: answer || 'Here are some examples:', examples };
}

/**
 * Ask one follow-up question about a correction.
 * context: { original, corrected, explanation, type, severity, sentence, source:'entry'|'session'|'lesson', scenario, register }
 * history: [{ q, a, examples }] (earlier questions in this thread)
 * @returns {Promise<{ answer:string, examples:{ja,en,note}[], model:string }>}
 */
export async function askTutor({ apiKey, model, context, history = [], question, level = 'N3', signal, onProgress } = {}) {
  const q = asText(question);
  if (!q) throw new AIError('bad_response', 'Type a question first');
  if (!isObj(context) || !asText(context.original) || !asText(context.corrected)) throw new AIError('bad_response', 'Nothing to ask about');
  if (asArray(history).length >= TUTOR_MAX_TURNS) throw new AIError('bad_response', `Up to ${TUTOR_MAX_TURNS} questions per correction`);
  if (!apiKey || !String(apiKey).trim()) throw new AIError('auth', 'No Gemini API key set');
  const { system, user } = buildTutorPrompt({ context, history, question: q, level });
  const { data, model: used } = await generateJson({
    apiKey, model, signal, onProgress, systemInstruction: system, parts: [{ text: user }], schema: TUTOR_SCHEMA,
    timeoutMs: tutorConfig.timeoutMs, maxOutputTokens: tutorConfig.maxTokens, maxModels: tutorConfig.maxModels, what: 'a short tutor answer',
  });
  return { ...normaliseTutor(data), model: used };
}
