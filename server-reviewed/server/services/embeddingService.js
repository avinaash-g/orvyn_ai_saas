import { GoogleGenAI } from '@google/genai';



const embeddingClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const EMBEDDING_MODEL = 'gemini-embedding-2';
const EMBEDDING_DIMENSIONS = 1536;


export const generateDocumentEmbedding = async (topic, content) => {
  const input = `title: ${topic} | text: ${String(content).slice(0, 8000)}`;

  const response = await embeddingClient.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: input,
    config: {
      outputDimensionality: EMBEDDING_DIMENSIONS
    }
  });

  return response.embeddings[0].values;
};


export const generateQueryEmbedding = async (query) => {
  const input = `task: search result | query: ${String(query).slice(0, 8000)}`;

  const response = await embeddingClient.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: input,
    config: {
      outputDimensionality: EMBEDDING_DIMENSIONS
    }
  });

  return response.embeddings[0].values;
};


export const generateEmbedding = async (text) => {
  return generateQueryEmbedding(text);
};

const toVectorLiteral = (embedding) => `[${embedding.join(',')}]`;


export const upsertKnowledge = async (
  sql,
  { topic, content, source = 'manual' }
) => {
  const embedding = await generateDocumentEmbedding(topic, content);
  const vectorLiteral = toVectorLiteral(embedding);

  await sql`
    INSERT INTO knowledge_base
      (topic, content, source, embedding)
    VALUES
      (${topic}, ${content}, ${source}, ${vectorLiteral}::vector)
  `;
};


export const retrieveRelevantContext = async (
  sql,
  query,
  topK = 3
) => {
  try {
    const embedding = await generateQueryEmbedding(query);
    const vectorLiteral = toVectorLiteral(embedding);

    const rows = await sql`
      SELECT
        topic,
        content,
        source,
        1 - (embedding <=> ${vectorLiteral}::vector) AS similarity
      FROM knowledge_base
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT ${topK}
    `;

    if (!rows || rows.length === 0) {
      console.warn(
        '[embeddingService] knowledge_base returned 0 rows — is it seeded?'
      );

      return {
        context: '',
        matches: []
      };
    }


    const RELEVANCE_THRESHOLD = 0.60;

    const relevant = rows.filter(
      (r) => Number(r.similarity) >= RELEVANCE_THRESHOLD
    );

    if (relevant.length === 0) {
      return {
        context: '',
        matches: []
      };
    }

    const context = relevant
      .map(
        (r) =>
          `[Source: ${r.source} | Topic: ${r.topic}]\n${r.content}`
      )
      .join('\n\n---\n\n');

    return {
      context,
      matches: relevant
    };
  } catch (err) {
    console.error(
      '[embeddingService] RAG retrieval failed:',
      err.message
    );

    return {
      context: '',
      matches: []
    };
  }
};


export const getUserStyleContext = async (sql, userId) => {
  try {
    const pastCreations = await sql`
      SELECT prompt, content, type
      FROM creations
      WHERE user_id = ${userId}
      ORDER BY id DESC
      LIMIT 3
    `;

    if (!pastCreations || pastCreations.length === 0) {
      return {
        hasMemory: false,
        totalPastRuns: 0,
        memoryPrompt: ''
      };
    }

    const topics = pastCreations
      .map((c) => `- Topic: "${c.prompt}" (${c.type})`)
      .join('\n');

    const memoryPrompt = `
USER HISTORICAL STYLE & TOPIC PREFERENCES:
${topics}

Maintain consistency with the user's established professional tone and structured layout.
`;

    return {
      hasMemory: true,
      totalPastRuns: pastCreations.length,
      memoryPrompt
    };
  } catch (err) {
    console.warn(
      'User Memory Retrieval Warning:',
      err.message
    );

    return {
      hasMemory: false,
      totalPastRuns: 0,
      memoryPrompt: ''
    };
  }
};

export const generateComparisonEmbedding = async (text) => {
  const response = await embeddingClient.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: String(text).slice(0, 8000),
    config: {
      outputDimensionality: EMBEDDING_DIMENSIONS
    }
  });

  return response.embeddings[0].values;
};

export const EMBEDDING_CONFIG = {
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS
};