/**
 * Cosine similarity between two equal-length numeric vectors.
 * Returns a value in [-1, 1]; for embedding vectors from the same model
 * this is effectively [0, 1] in practice.
 */
export const cosineSimilarity = (a, b) => {
  if (!Array.isArray(a) || !Array.isArray(b)) {
    throw new Error('cosineSimilarity: both inputs must be arrays.');
  }
  if (a.length !== b.length) {
    throw new Error(`cosineSimilarity: vector length mismatch (${a.length} vs ${b.length}).`);
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

/**
 * Maps a raw cosine similarity (roughly 0.3-0.9 in practice for embedding
 * models comparing related-but-not-identical text) onto a human-friendly
 * 50-98 "match score" band, so the UI number stays comparable to what the
 * LLM used to produce, but is now grounded in an actual measurement.
 *
 * Calibration knobs (MIN_SIM/MAX_SIM) are deliberately conservative — tune
 * them against real resume/job-description pairs once you have production
 * data, rather than trusting these defaults forever.
 */
export const similarityToMatchScore = (similarity, { minSim = 0.35, maxSim = 0.85 } = {}) => {
  const clamped = Math.max(minSim, Math.min(maxSim, similarity));
  const normalized = (clamped - minSim) / (maxSim - minSim); // 0..1
  const score = 50 + normalized * 48; // 50..98
  return Math.round(score);
};