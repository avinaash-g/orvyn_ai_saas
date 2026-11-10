import 'dotenv/config';
import sql from '../configs/db.js';
import { retrieveRelevantContext } from '../services/embeddingService.js';

const run = async () => {
  console.log('\n--- RAG TEST 1 ---');

  const result1 = await retrieveRelevantContext(
    sql,
    'AI content generation platforms'
  );

  console.log('Matches:', result1.matches.length);
  console.log(
    'Scores:',
    result1.matches.map((m) => ({
      topic: m.topic,
      similarity: m.similarity
    }))
  );
  console.log('Context:\n', result1.context);

  console.log('\n--- RAG TEST 2 ---');

  const result2 = await retrieveRelevantContext(
    sql,
    'how to bake bread'
  );

  console.log('Matches:', result2.matches.length);
  console.log(
    'Scores:',
    result2.matches.map((m) => ({
      topic: m.topic,
      similarity: m.similarity
    }))
  );
  console.log('Context:\n', result2.context);
};

run().catch((err) => {
  console.error('RAG test failed:', err);
  process.exit(1);
});