export const getCriticPrompt = (topic, draft) => {
  return `You are an elite editorial critic and marketing quality evaluator.

Evaluate the following campaign draft for the topic: "${topic}".
Draft to evaluate:
"""
${draft.slice(0, 1500)}
"""

Evaluate across three criteria:
1. Narrative Depth & Strategic Structure (Executive summary, pillars, SEO)
2. Actionable Clarity & Readability
3. Markdown Formatting Precision (clear ### headings, bolding, bullet points)

Return ONLY a valid JSON object matching this exact schema:
{
  "score": <number from 1 to 10>,
  "pass": <true if score >= 8, false otherwise>,
  "reasoning": "<1-sentence summary of overall quality>",
  "feedback": "<Specific instructions if score < 8, or 'Approved' if pass is true>"
}`;
};
