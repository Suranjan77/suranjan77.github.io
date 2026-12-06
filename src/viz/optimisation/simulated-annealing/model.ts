/**
 * Simulated Annealing on a 1D double-well energy landscape:
 * Shallow local trap on the left (x ≈ -1.6), deep global minimum on the right (x ≈ +1.6).
 * Uphill moves of ΔE > 0 are accepted with Metropolis probability exp(−ΔE / T).
 */
import { createRng } from "@/viz/kit/math/rng";

export function energy(x: number): number {
  const shallow = -1.15 * Math.exp(-((x + 1.65) ** 2) / 0.45);
  const deep = -2.15 * Math.exp(-((x - 1.55) ** 2) / 0.5);
  const wall = 0.08 * x * x;
  return 2.2 + shallow + deep + wall;
}

export function metropolisAccept(deltaE: number, temp: number): number {
  if (deltaE <= 0) return 1;
  return Math.exp(-deltaE / Math.max(1e-4, temp));
}

export interface AnnealingTrace {
  xs: number[];
  temps: number[];
  acceptedUphill: number;
  bestX: number;
  bestE: number;
}

export function runAnnealing(steps: number, tStart: number, cooling: number, seed = 1): AnnealingTrace {
  const rng = createRng(seed);
  let x = -1.65; // Start trapped in the shallow local well!
  let e = energy(x);
  let bestX = x;
  let bestE = e;
  let acceptedUphill = 0;
  const xs = [x];
  const temps = [tStart];

  for (let k = 1; k <= steps; k++) {
    const temp = Math.max(0.01, tStart * Math.pow(cooling, k));
    const nx = Math.max(-2.9, Math.min(2.9, x + rng.normal(0, 0.55)));
    const ne = energy(nx);
    const dE = ne - e;
    if (dE <= 0 || rng.next() < metropolisAccept(dE, temp)) {
      if (dE > 0) acceptedUphill++;
      x = nx;
      e = ne;
      if (e < bestE) { bestE = e; bestX = x; }
    }
    xs.push(x);
    temps.push(temp);
  }
  return { xs, temps, acceptedUphill, bestX, bestE };
}
