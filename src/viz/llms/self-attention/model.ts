/**
 * Scaled dot-product self-attention on a 7-token sentence:
 *   attn(Q, K, V) = softmax(Q Kᵀ / √d) V
 */
export const TOKENS = ["The", "cat", "sat", "on", "the", "warm", "mat"] as const;

// Hand-crafted 4D semantic Q/K vectors so pronoun/noun/verb/adjective links shine clearly
const Q: readonly (readonly [number, number, number, number])[] = [
  [0.2, 0.9, 0.1, 0.1], // The
  [0.9, 0.2, 0.8, 0.2], // cat
  [0.8, 0.3, 0.9, 0.5], // sat -> attends to cat & mat
  [0.3, 0.4, 0.5, 0.9], // on  -> attends to sat & mat
  [0.1, 0.8, 0.2, 0.6], // the -> attends to mat
  [0.3, 0.2, 0.4, 0.95], // warm -> attends to mat
  [0.7, 0.2, 0.6, 0.95], // mat -> attends to warm, sat, cat
];

const K: readonly (readonly [number, number, number, number])[] = [
  [0.3, 0.8, 0.1, 0.1],
  [0.95, 0.2, 0.85, 0.2],
  [0.7, 0.3, 0.9, 0.4],
  [0.2, 0.4, 0.4, 0.7],
  [0.2, 0.7, 0.2, 0.5],
  [0.2, 0.2, 0.3, 0.85],
  [0.6, 0.2, 0.5, 1.0],
];

export function attentionWeights(queryIdx: number, scale = 1, causal = false): number[] {
  const q = Q[queryIdx];
  const d = q.length;
  const denom = Math.sqrt(d) / Math.max(0.15, scale);
  const logits = K.map((k, j) => {
    if (causal && j > queryIdx) return -1e9;
    let dot = 0;
    for (let i = 0; i < d; i++) dot += q[i] * k[i];
    return dot / denom;
  });
  const maxL = Math.max(...logits);
  const exps = logits.map((l) => (l < -1e8 ? 0 : Math.exp(l - maxL)));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / sum);
}
