import { add, scale, type Vec2 } from "@/viz/kit/math/vec";

export type Method = "gradient" | "momentum" | "adam";

export interface Snapshot {
  point: Vec2;
  first: Vec2;
  second: Vec2;
  time: number;
}

export const clearHistory = (point: Vec2): Snapshot => ({ point, first: [0, 0], second: [0, 0], time: 0 });
export const lossAt = ([x, y]: Vec2) => (x * x + 20 * y * y) / 2;

export function suggest(method: Method, state: Snapshot, rate: number) {
  const gradient: Vec2 = [state.point[0], 20 * state.point[1]];
  const time = state.time + 1;
  const first = method === "momentum" ? add(scale(state.first, 0.9), gradient) : method === "adam" ? add(scale(state.first, 0.9), scale(gradient, 0.1)) : [0, 0] as const;
  const squared: Vec2 = [gradient[0] ** 2, gradient[1] ** 2];
  const second = method === "adam" ? add(scale(state.second, 0.999), scale(squared, 0.001)) : state.second;
  const adamStep = (index: 0 | 1) => first[index] / (1 - 0.9 ** time) / (Math.sqrt(second[index] / (1 - 0.999 ** time)) + 1e-8);
  const direction: Vec2 = method === "adam" ? [adamStep(0), adamStep(1)] : method === "momentum" ? first : gradient;
  const displacement = scale(direction, -rate);
  return { gradient, displacement, next: { point: add(state.point, displacement), first, second, time } };
}

export const bounded = (point: Vec2) => Math.max(Math.abs(point[0]), Math.abs(point[1])) <= 5;

export function replay(method: Method, count: number, rate: number) {
  const trail = [clearHistory([1, 1])];
  for (let k = 0; k < count; k++) {
    const next = suggest(method, trail[k], rate).next;
    if (!bounded(next.point)) break;
    trail.push(next);
  }
  return trail;
}
