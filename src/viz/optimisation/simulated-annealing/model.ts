/**
 * Simulated annealing on a pinned 1D double-well energy landscape for the
 * smith's slow cooling bench: a shallow hollow on the left (x ≈ −1.65), a
 * deeper hollow on the right (x ≈ +1.55), and the ridge between them. Uphill
 * moves of ΔE > 0 are accepted with the exact Metropolis probability
 * exp(−ΔE / T); proposals are N(0, SA_STEP_SD) nudges and the bench cools
 * geometrically as T₀·r^k, floored at SA_TEMP_FLOOR. The detailed trace
 * records every proposal — the accepted and refused uphill steps and every
 * ridge crossing — so a run at a pinned seed can be checked step by step.
 */
import { createRng } from "@/viz/kit/math/rng";

export const SA_START_X = -1.65;
export const SA_DEEP_X = 1.55;
export const SA_STEPS = 120;
export const SA_COOLING = 0.97;
export const SA_STEP_SD = 0.55;
export const SA_TEMP_FLOOR = 0.01;
export const SA_SEED = 3;

/** The groove profile: the double well the rail's section is cut as. */
export function energy(x: number): number {
  return (
    2.2 -
    1.15 * Math.exp(-((x + 1.65) ** 2) / 0.45) -
    2.15 * Math.exp(-((x - 1.55) ** 2) / 0.5) +
    0.08 * x * x
  );
}

/** The Metropolis rule: downhill is always taken; uphill at exp(−ΔE/T). */
export function metropolisAccept(deltaE: number, temp: number): number {
  if (deltaE <= 0) return 1;
  return Math.exp(-deltaE / Math.max(1e-4, temp));
}

/** One run's trail: the positions visited and the heat at each step. */
export interface AnnealingTrace {
  xs: number[];
  temps: number[];
  acceptedUphill: number;
  bestX: number;
  bestE: number;
}

/** One proposal: a single nudge along the groove, its climb and its verdict. */
export interface AnnealingProposal {
  step: number;
  fromX: number;
  toX: number;
  dE: number;
  temp: number;
  prob: number;
  accepted: boolean;
  crossedRidge: boolean;
}

/** The full ledger of a run: every proposal, refusals and ridge vaults. */
export interface DetailedAnnealingTrace extends AnnealingTrace {
  proposals: AnnealingProposal[];
  refusedCount: number;
  ridgeCrossings: number;
}

/**
 * Runs the annealing with a full proposal ledger. The RNG consumption matches
 * `runAnnealing` exactly (rng.next() is only drawn for uphill proposals), so
 * both runs at the same seed produce identical trails.
 */
export function runAnnealingDetailed(
  steps: number,
  tStart: number,
  cooling: number,
  seed = SA_SEED,
): DetailedAnnealingTrace {
  const rng = createRng(seed);
  let x = SA_START_X;
  let e = energy(x);
  let bestX = x;
  let bestE = e;
  let acceptedUphill = 0;
  let refusedCount = 0;
  let ridgeCrossings = 0;
  const xs = [x];
  const temps = [tStart];
  const proposals: AnnealingProposal[] = [];

  for (let k = 1; k <= steps; k++) {
    const temp = Math.max(SA_TEMP_FLOOR, tStart * Math.pow(cooling, k));
    const nx = Math.max(-2.9, Math.min(2.9, x + rng.normal(0, SA_STEP_SD)));
    const dE = energy(nx) - e;
    const prob = metropolisAccept(dE, temp);
    const accepted = dE <= 0 || rng.next() < prob;
    const crossedRidge = accepted && ((x < 0 && nx >= 0) || (x >= 0 && nx < 0));

    proposals.push({ step: k, fromX: x, toX: nx, dE, temp, prob, accepted, crossedRidge });

    if (accepted) {
      if (dE > 0) acceptedUphill++;
      x = nx;
      e = energy(nx);
      if (e < bestE) {
        bestE = e;
        bestX = x;
      }
      if (crossedRidge) ridgeCrossings++;
    } else {
      refusedCount++;
    }

    xs.push(x);
    temps.push(temp);
  }

  return { xs, temps, acceptedUphill, bestX, bestE, proposals, refusedCount, ridgeCrossings };
}

/** The basic trail — the same run as `runAnnealingDetailed`, ledger stripped. */
export function runAnnealing(steps: number, tStart: number, cooling: number, seed = 1): AnnealingTrace {
  const { xs, temps, acceptedUphill, bestX, bestE } = runAnnealingDetailed(steps, tStart, cooling, seed);
  return { xs, temps, acceptedUphill, bestX, bestE };
}
export const toyEnergy = [0, 2, 3, 1, -1, -2, 0] as const;
export const freshEnergy = [0, 1, 3, 1, -1, -2, 0] as const;

export function proposalDecision(costs: readonly number[], current: number, offset: number, draw: number, temperature: number) {
  const raw = current + offset;
  const outside = raw < 0 || raw >= costs.length;
  const candidate = outside ? current : raw;
  const delta = costs[candidate] - costs[current];
  const probability = delta <= 0 ? 1 : temperature > 0 ? Math.exp(-delta / temperature) : 0;
  const accepted = delta <= 0 || draw < probability;
  return { current, candidate, outside, delta, temperature, offset, draw, probability, accepted, next: accepted ? candidate : current };
}

export function annealingSchedule(costs: readonly number[], t0: number, cooling: number, steps: number, seed: number) {
  const rng = createRng(seed);
  let current = 0;
  let best = current;
  return Array.from({ length: steps }, (_, i) => {
    const offset = i === 0 ? 1 : rng.next() < .5 ? -1 : 1;
    const draw = i === 0 ? .4 : rng.next();
    const result = proposalDecision(costs, current, offset, draw, t0 * cooling ** i);
    current = result.next;
    if (costs[current] < costs[best]) best = current;
    return { ...result, best };
  });
}
