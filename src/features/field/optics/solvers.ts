/**
 * Pure optical & kinematic solvers for "pull the result" and radiometry.
 * No three.js, no DOM.
 */
import type { Mat2 } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";

/**
 * Minimiser of  Σ w_k |A p_k − t_k|² + λ |A − A_old|_F²  over 2×2 matrices A.
 *
 * Closed form: A = (Σ w_k t_k p_kᵀ + λ A_old) (Σ w_k p_k p_kᵀ + λ I)⁻¹.
 * With 1 dragged point and small λ, that point lands on its target with minimal
 * change to A. With 2 independent pinned points (high weight) and a 3rd dragged,
 * the pinned points stay locked and the 3rd resists the hand.
 */
export function solveMat2Pins(
  aOld: Mat2,
  points: readonly Vec2[],
  targets: readonly Vec2[],
  weights: readonly number[],
  lambda = 0.01,
): Mat2 | null {
  let m00 = lambda * aOld[0];
  let m01 = lambda * aOld[1];
  let m10 = lambda * aOld[2];
  let m11 = lambda * aOld[3];

  let s00 = lambda;
  let s01 = 0;
  let s10 = 0;
  let s11 = lambda;

  for (let k = 0; k < points.length; k++) {
    const w = weights[k];
    const px = points[k][0];
    const py = points[k][1];
    const tx = targets[k][0];
    const ty = targets[k][1];
    m00 += w * tx * px;
    m01 += w * tx * py;
    m10 += w * ty * px;
    m11 += w * ty * py;
    s00 += w * px * px;
    s01 += w * px * py;
    s10 += w * py * px;
    s11 += w * py * py;
  }

  const d = s00 * s11 - s01 * s10;
  if (!Number.isFinite(d) || Math.abs(d) < 1e-12) return null;
  const inv = 1 / d;
  const i00 = s11 * inv;
  const i01 = -s01 * inv;
  const i10 = -s10 * inv;
  const i11 = s00 * inv;

  return [
    m00 * i00 + m01 * i10,
    m00 * i01 + m01 * i11,
    m10 * i00 + m11 * i10,
    m10 * i01 + m11 * i11,
  ];
}

/** Stops of darkness: −log₂(p), always ≥ 0 for probabilities in (0, 1]. */
export function stopsOfDarkness(p: number): number {
  return -Math.log2(Math.max(1e-9, Math.min(1, p)));
}

/** Reference intensities for a halving step-wedge: 1, 1/2, 1/4, ..., 2^-(n-1). */
export function stepWedgeLevels(count: number): number[] {
  return Array.from({ length: count }, (_, k) => Math.pow(0.5, k));
}

/**
 * Pure CPU mirror of the GLSL max-norm hue-preserving tone map.
 * Keeps single-hue chromaticity invariant at arbitrary density while letting
 * complementary linear RGB vectors sum to clean neutral white.
 */
export function maxNormToneMap(
  r: number,
  g: number,
  b: number,
  exposure = 1,
): [number, number, number] {
  const m = Math.max(r, g, b);
  if (m <= 1e-6) return [0, 0, 0];
  const l = 1 - Math.exp(-m * exposure);
  const s = l / m;
  return [r * s, g * s, b * s];
}
