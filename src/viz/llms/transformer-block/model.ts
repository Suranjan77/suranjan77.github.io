/**
 * One pre-norm transformer block on 4 token columns:
 *   x₁ = x₀ + Attn(LN(x₀))   [cross-token mixing, optionally causal]
 *   x₂ = x₁ + MLP(LN(x₁))    [strictly per-token, zero cross-talk]
 */
export const BLOCK_TOKENS = ["The", "night", "sky", "glows"] as const;
export const BLOCK_STAGES = ["Input", "LayerNorm", "Attention", "+ Residual", "MLP", "Output"] as const;

export function causalAllowed(from: number, to: number, causal: boolean): boolean {
  return causal ? from <= to : true;
}

export function blockAttentionMatrix(causal: boolean): number[][] {
  const n = BLOCK_TOKENS.length;
  return Array.from({ length: n }, (_, to) => {
    const raw = Array.from({ length: n }, (_, from) =>
      causalAllowed(from, to, causal) ? Math.exp(-Math.abs(to - from) * 0.65) : 0,
    );
    const sum = raw.reduce((a, b) => a + b, 0) || 1;
    return raw.map((v) => v / sum);
  });
}
