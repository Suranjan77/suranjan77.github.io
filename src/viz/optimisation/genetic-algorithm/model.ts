/**
 * Real-coded Genetic Algorithm evolving a 2D population on a rugged fitness
 * landscape: elitist selection + coordinate crossover + Gaussian mutation.
 */
import { createRng } from "@/viz/kit/math/rng";
import { ruggedLoss } from "../landscapes-and-local-search/model";

export interface Individual {
  x: number;
  y: number;
  loss: number;
}

export interface GaGeneration {
  pop: Individual[];
  best: Individual;
  diversity: number;
}

export function evolveGa(popSize: number, generations: number, mutation: number, seed = 1): GaGeneration {
  const rng = createRng(seed);
  let pop: Individual[] = Array.from({ length: popSize }, () => {
    const x = rng.uniform(-2.4, 2.4);
    const y = rng.uniform(-2.0, 2.0);
    return { x, y, loss: ruggedLoss(x, y) };
  });

  for (let g = 0; g < generations; g++) {
    pop.sort((a, b) => a.loss - b.loss);
    const eliteCount = Math.max(2, Math.floor(popSize * 0.25));
    const elites = pop.slice(0, eliteCount);
    const next: Individual[] = [elites[0], elites[1]];
    while (next.length < popSize) {
      const p1 = elites[Math.floor(rng.next() * eliteCount)];
      const p2 = elites[Math.floor(rng.next() * eliteCount)];
      // Coordinate crossover + Gaussian mutation
      const x = Math.max(-2.4, Math.min(2.4, (rng.next() < 0.5 ? p1.x : p2.x) + rng.normal(0, mutation)));
      const y = Math.max(-2.0, Math.min(2.0, (rng.next() < 0.5 ? p1.y : p2.y) + rng.normal(0, mutation)));
      next.push({ x, y, loss: ruggedLoss(x, y) });
    }
    pop = next;
  }

  pop.sort((a, b) => a.loss - b.loss);
  const mx = pop.reduce((s, p) => s + p.x, 0) / pop.length;
  const my = pop.reduce((s, p) => s + p.y, 0) / pop.length;
  const diversity = Math.sqrt(pop.reduce((s, p) => s + (p.x - mx) ** 2 + (p.y - my) ** 2, 0) / pop.length);
  return { pop, best: pop[0], diversity };
}
