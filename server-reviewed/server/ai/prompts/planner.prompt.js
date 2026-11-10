export const getPlannerPrompt = (topic) => `
You are an expert AI Content Director.

Given the user's seed topic, generate a structured campaign plan.

User Topic: "${topic}"

Return ONLY valid JSON matching this schema:
{
  "outline": "A detailed 4-part article outline with section headers",
  "targetTitleTone": "e.g., Professional, Catchy, Technical",
  "imageStyle": "3D render / Realistic / Minimalist",
  "keywords": ["keyword1", "keyword2", "keyword3"]
}
`;
