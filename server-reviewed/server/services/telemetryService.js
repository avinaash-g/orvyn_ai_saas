import { getModelPricing } from '../configs/aiClient.js';

export const createTelemetryTracker = (model = 'unknown') => {
  const startedAt = Date.now();
  const pricing = getModelPricing(model);

  let totalTokens = 0;
  let promptTokens = 0;
  let completionTokens = 0;
  let callCount = 0;

  const recordUsage = (usage = {}) => {
    if (!usage || typeof usage !== 'object') return;

    const inputTokens = usage.prompt_tokens ?? usage.promptTokens ?? usage.input_tokens ?? usage.inputTokens ?? 0;
    const outputTokens = usage.completion_tokens ?? usage.completionTokens ?? usage.output_tokens ?? usage.outputTokens ?? 0;
    const tokens = usage.total_tokens ?? usage.totalTokens ?? (Number(inputTokens) + Number(outputTokens));

    promptTokens += Number(inputTokens) || 0;
    completionTokens += Number(outputTokens) || 0;
    totalTokens += Number(tokens) || 0;
    callCount += 1;
  };

  const getMetrics = () => {
    const durationSeconds = Number(((Date.now() - startedAt) / 1000).toFixed(2));

    // Real cost calculation from actual token usage against Groq's per-model pricing,
    // instead of the previous hardcoded `estimatedCostUSD: 0`. Pricing is approximate —
    // see the note in configs/aiClient.js — but this now reflects actual usage, not a stub.
    const estimatedCostUSD = Number(
      ((promptTokens / 1_000_000) * pricing.input + (completionTokens / 1_000_000) * pricing.output).toFixed(6)
    );

    return { model, callCount, promptTokens, completionTokens, totalTokens, durationSeconds, estimatedCostUSD };
  };

  return { recordUsage, getMetrics };
};
