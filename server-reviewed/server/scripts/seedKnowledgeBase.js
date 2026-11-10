import 'dotenv/config';
import sql from '../configs/db.js';
import { upsertKnowledge } from '../services/embeddingService.js';

/**
 * Run with: node -r dotenv/config scripts/seedKnowledgeBase.js
 *
 * Replace these entries with real domain knowledge for YOUR product/campaigns —
 * product specs, past campaign performance notes, brand guidelines, competitor
 * research, whatever the content agent should ground its writing in. Three
 * placeholder rows are here purely to prove the retrieval pipeline works end to end;
 * they are not meant to be your actual production knowledge base.
 */
const seedDocs = [
  {
    topic: 'AI content generation platforms',
    content:
      'Modern AI content platforms differentiate on grounding (retrieval-augmented generation), ' +
      'multi-step editorial review (planner/writer/critic loops), and measurable output quality ' +
      'rather than raw generation speed. Buyers increasingly care about factual accuracy and brand ' +
      'voice consistency over sheer word count.',
    source: 'seed-doc'
  },
  {
    topic: 'SaaS launch campaign best practices',
    content:
      'Effective SaaS launch campaigns sequence awareness (SEO + thought leadership) before ' +
      'conversion content (comparison pages, case studies). Phased rollouts (private beta -> ' +
      'public beta -> GA) consistently outperform single-day launches for retention.',
    source: 'seed-doc'
  },
  {
    topic: 'developer job market trends',
    content:
      'Remote and hybrid roles for full-stack developers increasingly require AI/LLM integration ' +
      'experience (RAG pipelines, agentic workflows, prompt engineering) alongside traditional ' +
      'stack skills like React, Node.js, and PostgreSQL.',
    source: 'seed-doc'
  }
];

const run = async () => {
  for (const doc of seedDocs) {
    await upsertKnowledge(sql, doc);
    console.log(`Seeded: ${doc.topic}`);
  }
  console.log('Done. knowledge_base now has real, embedded, searchable content.');
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
