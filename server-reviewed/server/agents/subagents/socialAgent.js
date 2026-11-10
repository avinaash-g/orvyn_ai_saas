import { withRetry } from '../../utils/retryHandler.js';

export const runSocialAgent = async (AI, model, topic, articleSummary = '') => {
  const prompt = `You are a Lead Technology Copywriter and Social Growth Strategist.

Create a high-converting launch distribution package exclusively for: "${topic}".

Article Context Summary:
${articleSummary.slice(0, 700)}

Generate in clean Markdown (ensure all sections and threads are completed in full):

### 💼 LinkedIn Thought-Leadership Post

- **Compelling Hook**: Bold opening addressing an industry or lifestyle challenge.
- **Problem & Solution Narrative**: Concise explanation of how "${topic}" delivers a breakthrough.
- **3 Key Value Takeaways**: Bullet points highlighting tangible outcomes.
- **Call to Action (CTA)**: Clear next step with demo link placeholder and 4-5 relevant hashtags.

### 🐦 Twitter / X Launch Thread (Complete 3-Post Sequence)

- **1/3 Hook Post**: Announce the launch with high energy.
- **2/3 Differentiation Post**: Highlight what makes this solution uniquely powerful.
- **3/3 Action Post**: Direct invitation to explore/try, with relevant hashtags.`;

  return await withRetry(
    async () => {
      const response = await AI.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: 'You are an elite social media growth writer. Output clean, complete Markdown only.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.6,
        max_tokens: 1200
      });

      return {
        content: response.choices[0]?.message?.content || '',
        usage: response.usage
      };
    },
    { maxRetries: 2, operationName: 'Social Sub-Agent' }
  );
};