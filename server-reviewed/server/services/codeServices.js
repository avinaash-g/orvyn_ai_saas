import { AI, getActiveModel } from '../configs/aiClient.js';
import { AI_FORMAT_DIRECTIVES } from '../configs/aiDirectives.js';
import { withRetry } from '../utils/retryHandler.js';

export const generateCodeService = async (prompt, language = 'JavaScript') => {
  const model = await getActiveModel();
  
  const response = await withRetry(() =>
    AI.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: AI_FORMAT_DIRECTIVES.conciseCode(language) },
        { role: 'user', content: `Task: ${prompt}` }
      ],
      temperature: 0.2,
      max_tokens: 2000
    })
  );

  const raw = response.choices?.[0]?.message?.content || '';

  // Dynamically strip any surrounding markdown code fences without mutating internal line breaks
  const cleaned = raw
    .replace(/^```[\w-]*\r?\n/, '')
    .replace(/\r?\n```\s*$/, '')
    .trim();

  return { content: cleaned };
};