import { OpenAI } from 'openai';

export const AI = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1'
});

const MODEL_PRIORITY = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
  'qwen/qwen3.6-27b'
];

const FALLBACK_MODEL = 'openai/gpt-oss-20b';

const MODEL_PRICING_PER_MILLION = {
  'openai/gpt-oss-120b': { input: 0.15, output: 0.60 },
  'openai/gpt-oss-20b': { input: 0.075, output: 0.30 },
  'qwen/qwen3.8-27b': { input: 0.10, output: 0.30 },
  'qwen/qwen3.6-27b': { input: 0.10, output: 0.30 }
};

export const getModelPricing = (model) =>
  MODEL_PRICING_PER_MILLION[model] || { input: 0.10, output: 0.30 };

let cachedModel = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export const getActiveModel = async () => {
  if (cachedModel && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedModel;
  }

  try {
    const list = await AI.models.list();
    const activeModels = list.data
      .map((m) => m.id)
      .filter(
        (id) =>
          !id.includes('whisper') &&
          !id.includes('guard') &&
          !id.includes('orpheus') &&
          !id.includes('compound')
      );

    for (const model of MODEL_PRIORITY) {
      if (activeModels.includes(model)) {
        cachedModel = model;
        cachedAt = Date.now();
        return cachedModel;
      }
    }

    cachedModel = activeModels[0] || FALLBACK_MODEL;
    cachedAt = Date.now();
    return cachedModel;
  } catch (err) {
    console.warn(`[aiClient] Model list fetch failed, using fallback: ${err.message}`);
    return FALLBACK_MODEL;
  }
};

export const extractJSON = (rawText = '') => {
  const cleaned = String(rawText).replace(/```json/gi, '').replace(/```/g, '').trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // fallback brace parsing
  }

  const openers = ['{', '['];
  const closers = { '{': '}', '[': ']' };

  for (const opener of openers) {
    const start = cleaned.indexOf(opener);
    if (start === -1) continue;

    const closer = closers[opener];
    let depth = 0;
    for (let i = start; i < cleaned.length; i++) {
      if (cleaned[i] === opener) depth++;
      else if (cleaned[i] === closer) depth--;

      if (depth === 0) {
        const candidate = cleaned.slice(start, i + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          break;
        }
      }
    }
  }

  throw new Error(`extractJSON: could not parse JSON from model output: ${cleaned.slice(0, 200)}`);
};