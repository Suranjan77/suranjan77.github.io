/**
 * Rugged multi-well 2D landscape for gradient-free search:
 * compares Random Search vs Hill Climbing with configurable restarts.
 */
import { createRng } from "@/viz/kit/math/rng";

export const GLOBAL_MIN: readonly [number, number] = [1.35, -1.05];
export const SCENE_SEED = 7;
export const BUDGET = 180;
export const GLOBAL_RING_RADIUS = 0.45;

/** Lower is better: global pit near (1.35, -1.05) + several local traps. */
export function ruggedLoss(x: number, y: number): number {
  const g = -1.8 * Math.exp(-((x - 1.35) ** 2 + (y + 1.05) ** 2) / 0.55);
  const trap1 = -1.15 * Math.exp(-((x + 1.4) ** 2 + (y - 0.9) ** 2) / 0.65);
  const trap2 = -1.0 * Math.exp(-((x + 1.1) ** 2 + (y + 1.1) ** 2) / 0.6);
  const trap3 = -0.95 * Math.exp(-((x - 1.1) ** 2 + (y - 1.2) ** 2) / 0.55);
  const bowl = 0.08 * (x * x + y * y);
  return 2.0 + g + trap1 + trap2 + trap3 + bowl;
}

export function perExpeditionBudget(restarts: number, budget = BUDGET): number {
  return Math.max(4, Math.floor(budget / Math.max(1, restarts)));
}

export interface SearchRun {
  paths: [number, number][][];
  bestPoint: [number, number];
  bestLoss: number;
}

export function runSearch(mode: "random" | "hill", restarts: number, budget: number, seed = 1): SearchRun {
  const rng = createRng(seed);
  const paths: [number, number][][] = [];
  let bestPoint: [number, number] = [0, 0];
  let bestLoss = Infinity;

  if (mode === "random") {
    const pts: [number, number][] = [];
    for (let i = 0; i < budget; i++) {
      const x = rng.uniform(-2.4, 2.4);
      const y = rng.uniform(-2.0, 2.0);
      pts.push([x, y]);
      const v = ruggedLoss(x, y);
      if (v < bestLoss) {
        bestLoss = v;
        bestPoint = [x, y];
      }
    }
    paths.push(pts);
    return { paths, bestPoint, bestLoss };
  }

  const perRestart = perExpeditionBudget(restarts, budget);
  for (let r = 0; r < restarts; r++) {
    let x = rng.uniform(-2.3, 2.3);
    let y = rng.uniform(-1.9, 1.9);
    let v = ruggedLoss(x, y);
    const path: [number, number][] = [[x, y]];
    if (v < bestLoss) { bestLoss = v; bestPoint = [x, y]; }
    for (let s = 1; s < perRestart; s++) {
      const nx = Math.max(-2.4, Math.min(2.4, x + rng.normal(0, 0.35)));
      const ny = Math.max(-2.0, Math.min(2.0, y + rng.normal(0, 0.35)));
      const nv = ruggedLoss(nx, ny);
      if (nv < v) {
        x = nx; y = ny; v = nv;
        path.push([x, y]);
        if (v < bestLoss) { bestLoss = v; bestPoint = [x, y]; }
      }
    }
    paths.push(path);
  }
  return { paths, bestPoint, bestLoss };
}

export interface RingHit {
  expedition: number;
  measure: number;
  point: [number, number];
  loss: number;
}

export function firstRingHit(
  mode: "random" | "hill",
  restarts: number,
  budget: number,
  seed: number,
  radius = GLOBAL_RING_RADIUS,
): RingHit | null {
  const rng = createRng(seed);

  if (mode === "random") {
    for (let i = 0; i < budget; i++) {
      const x = rng.uniform(-2.4, 2.4);
      const y = rng.uniform(-2.0, 2.0);
      const v = ruggedLoss(x, y);
      if (Math.hypot(x - GLOBAL_MIN[0], y - GLOBAL_MIN[1]) <= radius) {
        return { expedition: 1, measure: i + 1, point: [x, y], loss: v };
      }
    }
    return null;
  }

  const perRestart = perExpeditionBudget(restarts, budget);
  let measure = 0;
  for (let r = 0; r < restarts; r++) {
    let x = rng.uniform(-2.3, 2.3);
    let y = rng.uniform(-1.9, 1.9);
    let v = ruggedLoss(x, y);
    measure += 1;
    if (Math.hypot(x - GLOBAL_MIN[0], y - GLOBAL_MIN[1]) <= radius) {
      return { expedition: r + 1, measure, point: [x, y], loss: v };
    }
    for (let s = 1; s < perRestart; s++) {
      const nx = Math.max(-2.4, Math.min(2.4, x + rng.normal(0, 0.35)));
      const ny = Math.max(-2.0, Math.min(2.0, y + rng.normal(0, 0.35)));
      const nv = ruggedLoss(nx, ny);
      measure += 1;
      if (nv < v) {
        x = nx; y = ny; v = nv;
        if (Math.hypot(x - GLOBAL_MIN[0], y - GLOBAL_MIN[1]) <= radius) {
          return { expedition: r + 1, measure, point: [x, y], loss: v };
        }
      }
    }
  }
  return null;
}

export type GridObjective = { width: number; costs: readonly number[]; start: number };
export const probeCases: readonly GridObjective[] = [
  { width: 4, costs: [0, 4, 2, 3], start: 2 },
  { width: 5, costs: [0, 5, 4, 2, 3], start: 3 },
  { width: 4, costs: [1, 4, 3, 4, 2, 5, 2, 3, 0, 4, 3, 5], start: 6 },
];
export type ProbeAction = { type: "probe" | "restart"; cell: number } | { type: "move" };
export const probeBudget = 12;

/** Legal offsets follow stable row-major order, with no wrap across grid edges. */
export function legalProbes(grid: GridObjective, cell: number, reach: number) {
  const row = Math.floor(cell / grid.width);
  const col = cell % grid.width;
  return grid.costs.flatMap((_, target) => {
    const dr = Math.abs(row - Math.floor(target / grid.width));
    const dc = Math.abs(col - target % grid.width);
    return (dr === 0 || dc === 0) && dr + dc > 0 && dr + dc <= reach ? [target] : [];
  });
}

export function replayProbes(grid: GridObjective, actions: readonly ProbeAction[], reach: number) {
  let current = grid.start;
  const evaluated = new Set([current]);
  const moves = [{ cell: current, restarted: false }];
  const measured = (cell: number) => evaluated.has(cell);
  function inspect() {
    const legal = legalProbes(grid, current, reach);
    const unexplored = legal.filter(cell => !measured(cell));
    const best = legal.filter(cell => measured(cell) && grid.costs[cell] < grid.costs[current])
      .reduce<number | null>((winner, cell) => winner === null || grid.costs[cell] < grid.costs[winner] ? cell : winner, null);
    return { legal, unexplored, best, stopped: unexplored.length === 0 && best === null };
  }
  for (const action of actions) {
    const local = inspect();
    if (action.type === "move") {
      if (local.unexplored.length === 0 && local.best !== null) {
        current = local.best;
        moves.push({ cell: current, restarted: false });
      }
    } else if (grid.costs[action.cell] !== undefined && (action.type === "restart" || local.legal.includes(action.cell))) {
      if (!measured(action.cell) && evaluated.size >= probeBudget) continue;
      evaluated.add(action.cell);
      if (action.type === "restart" && current !== action.cell) {
        current = action.cell;
        moves.push({ cell: current, restarted: true });
      }
    }
  }
  const bestMeasured = [...evaluated].reduce((a, b) => grid.costs[a] <= grid.costs[b] ? a : b);
  return { ...inspect(), current, evaluated: [...evaluated], moves, bestMeasured };
}
