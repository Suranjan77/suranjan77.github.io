/**
 * 1D Generative Adversarial Network (GAN) on a bimodal target distribution:
 * - Real data p_data(x): two Gaussian peaks at x = -1.5 and x = +1.5.
 * - Generator G(z): transforms z ~ N(0, 1) into samples trying to match p_data
 *   (or collapsing onto a single mode when mode-collapse is demonstrated).
 * - Bayes-optimal Discriminator D*(x) = p_data(x) / (p_data(x) + p_g(x)).
 */
import { normalPdf } from "@/viz/kit/math/stats";

export interface GanState {
  step: number;
  /** Mode collapse factor in [0, 1]: 0 = covers both modes, 1 = collapsed to right mode. */
  collapse: number;
}

export function realDensity(x: number): number {
  return 0.5 * normalPdf(x, -1.5, 0.45) + 0.5 * normalPdf(x, 1.5, 0.45);
}

/** Generator density evolving over training steps t in [0, 100]. */
export function genDensity(x: number, state: GanState): number {
  const t = Math.max(0, Math.min(1, state.step / 100));
  const muL = -0.3 + (-1.5 - -0.3) * t;
  const muR = 0.3 + (1.5 - 0.3) * t;
  const sd = 1.15 + (0.48 - 1.15) * t;
  const wR = 0.5 + 0.48 * state.collapse * t;
  const wL = 1 - wR;
  return wL * normalPdf(x, muL, sd) + wR * normalPdf(x, muR, sd);
}

/** Discriminator probability D(x) ∈ (0, 1) telling real from fake. */
export function discriminator(x: number, state: GanState): number {
  const pr = realDensity(x);
  const pg = genDensity(x, state);
  return (pr + 1e-4) / (pr + pg + 2e-4);
}

/** Jensen-Shannon divergence estimate between p_data and p_g on [-4, 4]. */
export function jsDivergence(state: GanState, samples = 160): number {
  let acc = 0;
  const dx = 8 / samples;
  for (let i = 0; i < samples; i++) {
    const x = -4 + (i + 0.5) * dx;
    const pr = realDensity(x) + 1e-9;
    const pg = genDensity(x, state) + 1e-9;
    const m = 0.5 * (pr + pg);
    acc += 0.5 * (pr * Math.log(pr / m) + pg * Math.log(pg / m)) * dx;
  }
  return Math.max(0, acc);
}
