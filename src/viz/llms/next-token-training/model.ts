/**
 * Next-token prediction loss (teacher forcing) and Chinchilla-style neural
 * scaling laws: L(C) = L_inf + (C_0 / C)^alpha.
 */
export const SENTENCE = ["The", "stars", "shine", "in", "the", "dark", "sky"] as const;

/** Simulated probability assigned to the true next token as training progresses (0..1). */
export function nextTokenProbs(progress: number): number[] {
  const base = [0.06, 0.14, 0.22, 0.18, 0.35, 0.28];
  const target = [0.42, 0.68, 0.82, 0.76, 0.91, 0.88];
  const p = Math.max(0, Math.min(1, progress));
  return base.map((b, i) => b + (target[i] - b) * Math.pow(p, 0.65));
}

export function meanCrossEntropy(probs: readonly number[]): number {
  const sum = probs.reduce((acc, p) => acc - Math.log(Math.max(1e-6, p)), 0);
  return sum / Math.max(1, probs.length);
}

/** Power-law scaling curve L(C) = L_inf + A * C^(-alpha) for log10(C) in [18, 25]. */
export function scalingLoss(log10Compute: number, alpha = 0.095, lInf = 1.69): number {
  const C = Math.pow(10, log10Compute - 18);
  return lInf + 2.2 * Math.pow(C, -alpha);
}
