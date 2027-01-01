import { lineContacts } from "./model";
import type { spec } from "./Explorer";

export type State = Record<keyof typeof spec, number>;
export const rules = [2, Infinity, 1] as const;
export const touch = (s: State) => lineContacts([s.x, s.y], s.slope, s.offset, rules[s.norm]);

export function rescue(i: number, replay: number) {
  const n = replay % 3;
  const start: State = { x: 2, y: 2, offset: [-.5, -1, 0][n], slope: i === 1 ? 1 : i === 2 ? -.5 : .5,
    norm: i === 1 || (i === 2 && n === 2) ? 0 : 2, radius: .55, contact: +(i === 1) };
  if (i === 1) start.offset = [-1, -.5, -.75][n];
  const route = touch({ ...start, norm: i === 2 ? [1, 0, 2][n] : 2 });
  const targets = route.points.slice(0, i === 1 ? 2 : 1).map(p => p[0]);
  const wins = (s: State) => {
    const { points: [a, b], radius } = touch(s);
    return !!(s.contact || s.radius >= radius) && targets.every(t => t >= a[0] - 1e-8 && t <= b[0] + 1e-8);
  };
  return { start, targets, wins };
}
