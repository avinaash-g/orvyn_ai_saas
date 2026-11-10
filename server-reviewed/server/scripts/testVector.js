import 'dotenv/config';
import sql from '../configs/db.js';
import { generateQueryEmbedding } from '../services/embeddingService.js';

const run = async () => {
  const embedding = await generateQueryEmbedding(
    'AI content generation platforms'
  );

  const vectorLiteral = `[${embedding.join(',')}]`;

  console.log('Embedding dimensions:', embedding.length);
  console.log('Vector string length:', vectorLiteral.length);

  const result = await sql`
    SELECT
      ${vectorLiteral}::vector AS query_vector,
      vector_dims(${vectorLiteral}::vector) AS dimensions
  `;

  console.log('\nPostgreSQL vector test:');
  console.log(result);
};

run().catch((err) => {
  console.error('Vector parameter test failed:', err);
  process.exit(1);
});