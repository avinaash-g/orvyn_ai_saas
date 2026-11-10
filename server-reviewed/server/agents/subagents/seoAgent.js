import { withRetry } from '../../utils/retryHandler.js';

export const runSEOAgent = async (AI, model, topic, targetKeywords = '') => {
  const prompt = `You are a Senior Technical SEO Director & Search Intent Strategist.

Create a targeted SEO package exclusively for the campaign topic: "${topic}".

Do NOT mention internal software stacks or unrelated databases. Focus strictly on search terms consumers and businesses would search for when exploring: "${topic}".
${targetKeywords ? `\nPRIORITY KEYWORDS FROM CAMPAIGN PLANNING (weave these in where relevant, don't force all of them):\n${targetKeywords}\n` : ''}
Generate the following sections in clean Markdown:

### 🔍 High-Intent Keywords & Search Volumes

- **Primary Keyword** (Monthly Volume Estimate & Search Intent)
- 3 **Secondary Long-Tail Keywords** (with Target Intent)

### ⚡ 3 High-CTR Search Engine Headlines (Optimized for 55-60 characters)

### 📋 Meta Description & Search Snippet

- **Meta Description** (150-155 characters highlighting the unique value proposition)
- **Rich Snippet Callout Preview**`;

  return await withRetry(
    async () => {
      const response = await AI.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: 'You are an elite SEO strategist. Output clean, complete Markdown without truncation.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.4,
        max_tokens: 1000
      });

      return {
        content: response.choices[0]?.message?.content || '',
        usage: response.usage
      };
    },
    { maxRetries: 2, operationName: 'SEO Sub-Agent' }
  );
};