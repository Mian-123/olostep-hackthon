/**
 * llm.js
 * Thin wrapper around the Google Gemini API (@google/generative-ai).
 * All calls return plain JS objects; callers never touch the SDK directly.
 *
 * Retry: 3 attempts with exponential backoff on 503 / 429.
 * Fallback: after all retries fail on GEMINI_MODEL, tries GEMINI_FALLBACK_MODEL once.
 * If everything fails, throws LLMError with code "LLM_UNAVAILABLE".
 */

import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { env } from '../config/env.js';

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

const BASE_CONFIG = {
  temperature: 0.2,
  maxOutputTokens: 8192,
};

const MAX_RETRIES    = 3;
const RETRY_BASE_MS  = 1000; // 1s, 2s, 4s

// ── helpers ───────────────────────────────────────────────────────────────────

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/** True when the error is a transient rate-limit or overload. */
function isRetryable(err) {
  const status = err.status ?? err.httpStatus ?? err.code;
  const msg    = (err.message ?? '').toLowerCase();
  return status === 503 || status === 429
    || msg.includes('503') || msg.includes('429')
    || msg.includes('overloaded') || msg.includes('resource exhausted');
}

/** True when the model itself is gone / not found. */
function isNotFound(err) {
  const status = err.status ?? err.httpStatus;
  const msg    = (err.message ?? '').toLowerCase();
  return status === 404
    || msg.includes('404')
    || /model.*not.*found|not.*found.*model/i.test(msg);
}

function getModel(modelName, responseSchema = null) {
  const generationConfig = { ...BASE_CONFIG };
  if (responseSchema) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema   = responseSchema;
  }
  return genAI.getGenerativeModel({ model: modelName, generationConfig });
}

function stripFences(text) {
  return text.replace(/^```[a-z]*\n?/i, '').replace(/\n?```$/i, '').trim();
}

/**
 * Call Gemini with retry + fallback.
 * Returns { text, modelUsed, retries }.
 */
async function callWithRetry(prompt, responseSchema) {
  const models = [env.GEMINI_MODEL];
  if (env.GEMINI_FALLBACK_MODEL && env.GEMINI_FALLBACK_MODEL !== env.GEMINI_MODEL) {
    models.push(env.GEMINI_FALLBACK_MODEL);
  }

  let lastErr;
  let totalRetries = 0;

  for (const modelName of models) {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const model  = getModel(modelName, responseSchema);
        const result = await model.generateContent(prompt);
        return { text: result.response.text(), modelUsed: modelName, retries: totalRetries };
      } catch (err) {
        lastErr = err;

        if (isNotFound(err)) {
          // Model gone — no point retrying this model, move to fallback
          break;
        }

        if (isRetryable(err) && attempt < MAX_RETRIES) {
          totalRetries++;
          const delay = RETRY_BASE_MS * 2 ** (attempt - 1);
          const retryAfter = Number(err.headers?.get?.('Retry-After') ?? 0);
          await sleep(retryAfter * 1000 || delay);
          continue;
        }

        // Non-retryable error on this model — try fallback
        break;
      }
    }
  }

  // All models exhausted
  const unavailErr = new LLMError(
    `Gemini unavailable after ${MAX_RETRIES} attempts on models [${models.join(', ')}]. ` +
    `Original: ${lastErr?.message ?? 'unknown'}`,
    lastErr?.message,
  );
  unavailErr.code = 'LLM_UNAVAILABLE';
  throw unavailErr;
}

// ── Public API ─────────────────────────────────────────────────────────────────

/**
 * Generate a free-form text response.
 * @returns {Promise<string>}
 */
export async function generateText(prompt) {
  const { text } = await callWithRetry(prompt, null);
  return text;
}

/**
 * Generate a structured JSON response.
 * @returns {Promise<object>}
 */
export async function generateJSON(prompt, schema) {
  const { text } = await callWithRetry(prompt, schema);
  try {
    return JSON.parse(stripFences(text));
  } catch {
    throw new LLMError('Failed to parse JSON from model response', text);
  }
}

/**
 * Like generateJSON but also returns metadata (modelUsed, retries).
 * Used by callers that want to log or report retry counts.
 * @returns {Promise<{ result: object, modelUsed: string, retries: number }>}
 */
export async function generateJSONWithMeta(prompt, schema) {
  const { text, modelUsed, retries } = await callWithRetry(prompt, schema);
  try {
    return { result: JSON.parse(stripFences(text)), modelUsed, retries };
  } catch {
    throw new LLMError('Failed to parse JSON from model response', text);
  }
}

/**
 * Classify items. Convenience wrapper around generateJSON.
 */
export async function classifyItems(texts, labels, context = '') {
  const schema = {
    type: SchemaType.ARRAY,
    items: {
      type: SchemaType.OBJECT,
      properties: {
        text:  { type: SchemaType.STRING },
        label: { type: SchemaType.STRING, enum: labels },
      },
      required: ['text', 'label'],
    },
  };

  const prompt = [
    context && `Context: ${context}`,
    `Classify each item below using exactly one label from: ${labels.join(', ')}.`,
    'Return a JSON array matching the schema.',
    '',
    ...texts.map((t, i) => `${i + 1}. ${t}`),
  ].filter(Boolean).join('\n');

  return generateJSON(prompt, schema);
}

// ── Error class ───────────────────────────────────────────────────────────────

export class LLMError extends Error {
  constructor(message, raw) {
    super(message);
    this.name = 'LLMError';
    this.raw  = raw;
    this.code = null; // set to 'LLM_UNAVAILABLE' when all models fail
  }
}

export { SchemaType };
