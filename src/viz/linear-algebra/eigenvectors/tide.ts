import type { spec } from "./Explorer";
import { experimentMatrices, powerIteration, probeDirection, probeImage } from "./model";

export type State = Record<keyof typeof spec, number>;
export function lock({ degrees, matrix, iteration }: State) {
  const m = experimentMatrices[matrix];
  const steps = powerIteration(m, probeDirection(degrees), iteration);
  const v = steps.at(-1)!.v, before = steps.at(-2)?.v ?? v;
  const result = probeImage(m, v);
  const angle = Math.atan2(v[1], v[0]) * 180 / Math.PI;
  const previous = Math.atan2(before[1], before[0]) * 180 / Math.PI;
  return { ...result, v, angle, previous, m, gone: Math.hypot(...result.image) < 1e-12, fits: Math.abs(result.across) < 1e-12 };
}

export function shutter(i: number, replay: number) {
  const j = replay % 3;
  const matrix = [[0, 2, 1], [0, 1, 0], [1, 0, 2]][i][j];
  const target = [[2, 1, 2], [-1, 0, -1], [0, 2, 1]][i][j];
  const start = { degrees: [25, 135, 60][j], matrix, iteration: 0 };
  const opens = (s: State) => {
    const { fits, along } = lock(s);
    return matrix === s.matrix && fits && Math.abs(along - target) < 1e-12;
  };
  return { start, target, opens };
}
