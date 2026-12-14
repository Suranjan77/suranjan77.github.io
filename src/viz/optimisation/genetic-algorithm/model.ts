/**
 * Real-coded Genetic Algorithm evolving a 2D population on a rugged fitness
 * landscape: elitist selection + coordinate crossover + Gaussian mutation.
 */
import { createRng } from "@/viz/kit/math/rng";
import { ruggedLoss } from "../landscapes-and-local-search/model";

export const POP_SIZE = 32;
export const SCENE_SEED = 1;
export const RINGED_COUNT = 4;

export function eliteCount(popSize: number): number {
  return Math.max(2, Math.floor(popSize * 0.25));
}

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
    const elitesN = eliteCount(popSize);
    const elites = pop.slice(0, elitesN);
    const next: Individual[] = [elites[0], elites[1]];
    while (next.length < popSize) {
      const p1 = elites[Math.floor(rng.next() * elitesN)];
      const p2 = elites[Math.floor(rng.next() * elitesN)];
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

export function ringedSpread(gen: GaGeneration, count = RINGED_COUNT): number {
  const top = gen.pop.slice(0, Math.min(count, gen.pop.length));
  let maxDist = 0;
  for (const ind of top) {
    const d = Math.hypot(ind.x - gen.best.x, ind.y - gen.best.y);
    if (d > maxDist) maxDist = d;
  }
  return maxDist;
}

export const targetMask = "11111000";
export const maskPopulation = ["11000000", "00110000", "01100110", "10000101", "01011101", "10100011", "00000000", "10110100"];
export function bitMaskScore(mask: string) {
  let matches = 0;
  let selected = 0;
  for (let i = 0; i < mask.length; i++) {
    matches += Number(mask[i] === targetMask[i]);
    selected += Number(mask[i] === "1");
  }
  return matches - .15 * selected;
}

export function breedMasks(first: string, second: string, cut: number, mutate: readonly boolean[]) {
  const inherited = first.slice(0, cut) + second.slice(cut);
  const child = [...inherited].map((bit, i) => mutate[i] ? (bit === "0" ? "1" : "0") : bit).join("");
  return { inherited, child, before: bitMaskScore(inherited), after: bitMaskScore(child) };
}

export function maskTournament(population: readonly string[], candidates: readonly number[]) {
  return candidates.reduce((best, i) => bitMaskScore(population[i]) > bitMaskScore(population[best]) || bitMaskScore(population[i]) === bitMaskScore(population[best]) && i < best ? i : best);
}

export function runMaskGenerations(generations: number, mutation: number, elite: boolean, seed: number) {
  const rng = createRng(seed);
  let population = maskPopulation.slice();
  const log = [];
  for (let generation = 0; generation < generations; generation++) {
    const births = population.map(() => {
      const tournament = () => Array.from({ length: 3 }, () => Math.floor(rng.next() * population.length));
      const groups = [tournament(), tournament()];
      const parents = groups.map(group => maskTournament(population, group));
      const cut = 1 + Math.floor(rng.next() * 7);
      const draws = Array.from({ length: 8 }, () => rng.next());
      return { groups, parents, cut, draws, ...breedMasks(population[parents[0]], population[parents[1]], cut, draws.map(draw => draw < mutation)) };
    });
    const eliteIndex = elite ? maskTournament(population, population.map((_, i) => i)) : null;
    const next = births.map(birth => birth.child);
    const dropped = eliteIndex === null ? null : next.reduce((worst, mask, i) => bitMaskScore(mask) <= bitMaskScore(next[worst]) ? i : worst, 0);
    if (dropped !== null && eliteIndex !== null) next[dropped] = population[eliteIndex];
    log.push({ previous: population, births, population: next, dropped, eliteIndex });
    population = next;
  }
  return log;
}
