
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


export const similarityToMatchScore = (similarity, { minSim = 0.35, maxSim = 0.85 } = {}) => {
  const clamped = Math.max(minSim, Math.min(maxSim, similarity));
  const normalized = (clamped - minSim) / (maxSim - minSim); // 0..1
  const score = 50 + normalized * 48; // 50..98
  return Math.round(score);
};