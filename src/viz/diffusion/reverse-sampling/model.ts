/**
 * Reverse sampling as a resumable run: thousands of particles start as
 * Gaussian noise and are carried, one sampler step at a time, to the data.
 */
import { createDataset, epsHat, nearestComponent, reverseStep, scoreAt, timeGrid, type Sampler, type Schedule } from "@/viz/kit/math/diffusion";
import { createRng, type Rng } from "@/viz/kit/math/rng";

export const data = createDataset();

export interface Run {
  n: number;
  steps: number;
  sampler: Sampler;
  schedule: Schedule;
  grid: number[];
  /** Interleaved (x, y). */
  pos: Float32Array;
  /** Steps taken so far (0 … steps). */
  done: number;
  rng: Rng;
  /** Paths of a few tracked particles. */
  trails: [number, number][][];
  tracked: number[];
}

export function createRun(n: number, seed: number, schedule: Schedule, steps: number, sampler: Sampler, tracked: readonly number[] = []): Run {
  const rng = createRng(seed);
  const pos = new Float32Array(2 * n);
  for (let k = 0; k < 2 * n; k++) pos[k] = rng.gaussian();
  return {
    n,
    steps,
    sampler,
    schedule,
    grid: timeGrid(steps),
    pos,
    done: 0,
    rng: createRng(seed * 31 + 7),
    tracked: [...tracked],
    trails: tracked.map((i) => [[pos[2 * i], pos[2 * i + 1]]]),
  };
}

/** Advances the run by up to `count` steps. Returns true when finished. */
export function advance(run: Run, count = 1): boolean {
  const score: [number, number] = [0, 0];
  const p: [number, number] = [0, 0];
  for (let c = 0; c < count && run.done < run.steps; c++) {
    const t = run.grid[run.done];
    const s = run.grid[run.done + 1];
    for (let i = 0; i < run.n; i++) {
      p[0] = run.pos[2 * i];
      p[1] = run.pos[2 * i + 1];
      scoreAt(data.mixture, run.schedule, t, p[0], p[1], score);
      reverseStep(p, epsHat(score, run.schedule, t), run.schedule, t, s, run.sampler, run.rng);
      run.pos[2 * i] = p[0];
      run.pos[2 * i + 1] = p[1];
    }
    run.done++;
    run.tracked.forEach((i, k) => run.trails[k].push([run.pos[2 * i], run.pos[2 * i + 1]]));
  }
  return run.done >= run.steps;
}

/** The current noise level of a run. */
export const currentTime = (run: Run) => run.grid[run.done];

export interface Quality {
  /** Fraction of particles within `radius` of some data component. */
  onData: number;
  /** Share of particles landing nearest each class. */
  classShare: number[];
}

export function quality(pos: Float32Array, radius = 0.22): Quality {
  const n = pos.length / 2;
  let near = 0;
  const share = data.classNames.map(() => 0);
  for (let i = 0; i < n; i++) {
    const { index, distance } = nearestComponent(data.mixture, pos[2 * i], pos[2 * i + 1]);
    if (distance < radius) near++;
    share[data.classOf[index]]++;
  }
  return { onData: near / n, classShare: share.map((s) => s / n) };
}

/** Each class's share of the data (component weights summed). */
export function dataShare(): number[] {
  const share = data.classNames.map(() => 0);
  data.mixture.components.forEach((c, k) => (share[data.classOf[k]] += c.weight));
  return share;
}
