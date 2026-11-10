import { AI, getActiveModel } from '../configs/aiClient.js';
import { AI_FORMAT_DIRECTIVES } from '../configs/aiDirectives.js';
import { withRetry } from '../utils/retryHandler.js';

export const generateReadmeService = async (data) => {
  const model = await getActiveModel();

  const userPayload = [
    `Project Name: ${data.projectName || 'Untitled Project'}`,
    `Description: ${data.description || 'No description provided'}`,
    `Tech Stack: ${data.techStack || 'Not specified'}`,
    `Key Features: ${data.features || 'Core operational capabilities'}`,
    `Installation & Setup: ${data.installationSteps || 'npm install && npm run dev'}`,
    `License: ${data.license || 'MIT'}`
  ].join('\n');

  const response = await withRetry(() =>
    AI.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: AI_FORMAT_DIRECTIVES.cleanMarkdown },
        { role: 'user', content: `Generate a production-grade GitHub README.md using these project details:\n\n${userPayload}` }
      ],
      temperature: 0.3,
      max_tokens: 2500
    })
  );

  return { content: response.choices?.[0]?.message?.content || '' };
};