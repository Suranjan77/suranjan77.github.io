/**
 * Multi-head attention & Rotary Position Embeddings (RoPE):
 * - RoPE rotates each 2D pair (2k, 2k+1) by angle m·θ_k, so the dot product
 *   between position m and n depends ONLY on relative distance (m − n)!
 * - 3 distinct heads focus on: (0) previous token, (1) syntax/subject, (2) semantics.
 */
export const HEAD_NAMES = ["Previous-token", "Subject-verb", "Semantic"] as const;

export function ropeAngle(pos: number, pairIdx: number, base = 100): number {
  const freq = 1 / Math.pow(base, pairIdx / 4);
  return pos * freq;
}

export function ropeDot(posA: number, posB: number, pairs = 4): number {
  let sum = 0;
  for (let k = 0; k < pairs; k++) {
    sum += Math.cos(ropeAngle(posA, k) - ropeAngle(posB, k));
  }
  return sum / pairs;
}

export function headWeights(head: number, n = 6, query = 4): number[] {
  const raw = Array.from({ length: n }, (_, j) => {
    if (head === 0) return j === Math.max(0, query - 1) ? 3.5 : 0.2;
    if (head === 1) return j === 1 ? 3.2 : j === query ? 1.2 : 0.2;
    return Math.exp(-Math.abs(j - query) * 0.45) * 2.2;
  });
  const m = Math.max(...raw);
  const ex = raw.map((r) => Math.exp(r - m));
  const s = ex.reduce((a, b) => a + b, 0) || 1;
  return ex.map((v) => v / s);
}
