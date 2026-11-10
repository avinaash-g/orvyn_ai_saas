import 'dotenv/config';
import sql from '../configs/db.js';

const run = async () => {
  const rows = await sql`
    SELECT id, topic, source
    FROM knowledge_base
    ORDER BY id
  `;

  console.log('Rows found by Node:', rows.length);
  console.log(rows);
};

run().catch((err) => {
  console.error('Database test failed:', err.message);
  process.exit(1);
});