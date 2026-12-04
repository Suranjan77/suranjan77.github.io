/**
 * Four optimisers on two-dimensional landscapes: plain gradient descent,
 * momentum, RMSProp and Adam, with optional gradient noise standing in for
 * minibatch sampling.
 */
import { ravine, rosenbrock, saddle, type Landscape, type Vec } from "@/viz/kit/math/landscapes";
import { createRng } from "@/viz/kit/math/rng";

export type OptimiserId = "sgd" | "momentum" | "rmsprop" | "adam";
export type TerrainId = "ravine" | "rosenbrock" | "saddle";

export const optimiserIds: OptimiserId[] = ["sgd", "momentum", "rmsprop", "adam"];
export const optimiserLabels: Record<OptimiserId, string> = { sgd: "Gradient descent", momentum: "Momentum", rmsprop: "RMSProp", adam: "Adam" };

export interface Terrain {
  landscape: Landscape;
  /** Default learning rates: plain (SGD, momentum) and adaptive (RMSProp, Adam). */
  lr: number;
  adaptiveLr: number;
  start: Vec;
  /** Value treated as "arrived" for the steps-to-target readout. */
  target: number;
}

export const terrains: Record<TerrainId, Terrain> = {
  ravine: { landscape: ravine(12), lr: 0.15, adaptiveLr: 0.1, start: [-2.6, 1.1], target: 1e-3 },
  rosenbrock: { landscape: rosenbrock, lr: 0.008, adaptiveLr: 0.04, start: [-1.5, 2.2], target: 1e-3 },
  saddle: { landscape: { ...saddle, domain: { x: [-2.5, 2.5], y: [-2.5, 2.5] } }, lr: 0.1, adaptiveLr: 0.05, start: [-2.2, 0.002], target: -0.49 },
};
export const terrainIds = Object.keys(terrains) as TerrainId[];

export const BETA = 0.9;
export const RHO = 0.9;
export const BETA2 = 0.999;
const EPS = 1e-8;

export interface RunOptions {
  lr: number;
  steps: number;
  /** Standard deviation of Gaussian noise added to each gradient component. */
  noise?: number;
  seed?: number;
}

/** The path an optimiser takes from `start`; stops early if it leaves the map by far. */
export function run(l: Landscape, id: OptimiserId, start: Vec, { lr, steps, noise = 0, seed = 1 }: RunOptions): Vec[] {
  const rng = createRng(seed);
  let [x, y] = start;
  let vx = 0;
  let vy = 0;
  let sx = 0;
  let sy = 0;
  const path: Vec[] = [[x, y]];
  for (let t = 1; t <= steps; t++) {
    let [gx, gy] = l.grad(x, y);
    if (noise > 0) {
      gx += noise * rng.gaussian();
      gy += noise * rng.gaussian();
    }
    if (id === "sgd") {
      x -= lr * gx;
      y -= lr * gy;
    } else if (id === "momentum") {
      vx = BETA * vx + gx;
      vy = BETA * vy + gy;
      x -= lr * vx;
      y -= lr * vy;
    } else if (id === "rmsprop") {
      sx = RHO * sx + (1 - RHO) * gx * gx;
      sy = RHO * sy + (1 - RHO) * gy * gy;
      x -= (lr * gx) / (Math.sqrt(sx) + EPS);
      y -= (lr * gy) / (Math.sqrt(sy) + EPS);
    } else {
      vx = BETA * vx + (1 - BETA) * gx;
      vy = BETA * vy + (1 - BETA) * gy;
      sx = BETA2 * sx + (1 - BETA2) * gx * gx;
      sy = BETA2 * sy + (1 - BETA2) * gy * gy;
      const mhx = vx / (1 - BETA ** t);
      const mhy = vy / (1 - BETA ** t);
      const vhx = sx / (1 - BETA2 ** t);
      const vhy = sy / (1 - BETA2 ** t);
      x -= (lr * mhx) / (Math.sqrt(vhx) + EPS);
      y -= (lr * mhy) / (Math.sqrt(vhy) + EPS);
    }
    path.push([x, y]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e3 || Math.abs(y) > 1e3) break;
  }
  return path;
}

/** First step at which f drops below the target, or null. */
export function stepsToTarget(l: Landscape, path: readonly Vec[], target: number): number | null {
  const k = path.findIndex(([x, y]) => l.f(x, y) < target);
  return k < 0 ? null : k;
}

/** Whether a path ran off to infinity. */
export function diverged(path: readonly Vec[]): boolean {
  const [x, y] = path[path.length - 1];
  return !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e3 || Math.abs(y) > 1e3;
}
