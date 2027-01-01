import { apply, columnI, columnJ, det, fromColumns } from "@/viz/kit/math/mat2";
import type { Vec2 } from "@/viz/kit/math/vec";
import { orderExample } from "./experiment";
import type { spec } from "./Explorer";

export type State = Record<keyof typeof spec, number>;
export const identity: State = { ax: 1, ay: 0, bx: 0, by: 1, order: 0 };
export function weave(s: State) {
  const m = s.order ? orderExample(s.order) : fromColumns([s.ax, s.ay], [s.bx, s.by]);
  return { a: columnI(m), b: columnJ(m), area: det(m), star: apply(m, [2, 1]) };
}

const rings: Vec2[][] = [
  [[2, 2], [1, 1], [2, 0]],
  [[2, -1], [1, -1], [1.5, -.5]],
  [[1, 2], [-1, 2], [1, -2]],
];
export function aim(i: number, replay: number) {
  const target = rings[i][replay % 3];
  const fits = (s: State) => {
    const { area, star } = weave(s);
    return (i !== 1 || area < 0) && Math.hypot(star[0] - target[0], star[1] - target[1]) < 1e-8;
  };
  return { target, fits };
}
