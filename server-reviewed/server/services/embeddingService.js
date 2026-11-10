import { GoogleGenAI } from '@google/genai';

/**
 * REAL RAG implementation.
 *
 * Architecture:
 *   Groq        -> LLM / content generation
 *   Gemini      -> embeddings
 *   Neon        -> PostgreSQL + pgvector
 *
 * Gemini Embedding 2:
 *   - 1536-dimensional vectors
 *   - Used for semantic search / RAG
 *
 * The vector dimension intentionally remains 1536 so it matches
 * the existing PostgreSQL VECTOR(1536) schema.
 */

const embeddingClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const EMBEDDING_MODEL = 'gemini-embedding-2';
const EMBEDDING_DIMENSIONS = 1536;

/**
 * Generate an embedding for a knowledge-base document.
 *
 * Gemini Embedding 2 recommends this structure for documents:
 *
 * title: <title> | text: <content>
 */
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

/**
 * Generate an embedding for a user's search/query.
 *
 * Gemini Embedding 2 recommends explicitly identifying
 * the task as a search query.
 */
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

/**
 * Backwards-compatible helper.
 *
 * Other parts of the application may already import
 * generateEmbedding(), so we keep this function available.
 *
 * By default it behaves as a query embedding.
 */
export const generateEmbedding = async (text) => {
  return generateQueryEmbedding(text);
};

const toVectorLiteral = (embedding) => `[${embedding.join(',')}]`;

/**
 * Insert knowledge into the vector database.
 */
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

    /**
     * Only return genuinely relevant matches.
     */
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

/**
 * Retrieve the user's previous creations to maintain
 * consistency with their established style.
 */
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