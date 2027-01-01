import type { spec } from "./Explorer";
import { det } from "@/viz/kit/math/mat2";
import { stampPoint } from "./experiment";

export type State = Record<keyof typeof spec, number>;
export function print({ x, y, power, fold }: State) {
  const radius = .5 / 2 ** power;
  const corner = stampPoint([x, y], [radius, radius], !!fold);
  return { ...corner, radius, area: Math.abs(det(corner.jacobian)), threads: corner.error * 256 };
}

export function order(i: number, replay: number) {
  const target = [[16, 4, 16], [0, 0, 0], [4, 1, 16]][i][replay % 3];
  const start = { x: [.5, -.4, .25][replay % 3], y: i === 1 ? [.5, -.6, .3][replay % 3] : 0, power: 0, fold: +(i === 1), column: 0 };
  const fits = (s: State) => i === 1 ? !!s.fold && print(s).area === 0 : print(s).threads === target;
  return { target, start, fits };
}
