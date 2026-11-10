import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const run = async () => {
  const response = await ai.models.embedContent({
    model: 'gemini-embedding-2',
    contents: 'AI-powered content generation platforms',
    config: {
      outputDimensionality: 1536
    }
  });

  const embedding = response.embeddings[0].values;

  console.log('Embedding generated successfully.');
  console.log('Model:', 'gemini-embedding-2');
  console.log('Dimensions:', embedding.length);
  console.log('First 5 values:', embedding.slice(0, 5));
};

run().catch((err) => {
  console.error('Embedding test failed:', err.message);
  process.exit(1);
});