import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { rescue, touch } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/norms-and-projections.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("the whole ice edge meets the railway at the model contacts", () => {
  for (const phone of [0, 1]) for (const norm of [0, 1, 2]) for (const [x, y, slope, offset] of [[2, 2, .5, -.5], [1, .5, 1, 1], [3, 2, -1, -1], [2, 1, 0, 0], [1.45, 1.25, -.37, .2], [2, 1, .5, 0]]) {
    const result = touch({ x, y, slope, offset, norm, radius: .55, contact: 1 });
    const [o, home, a, b, sled] = marksOf(scene().frame([phone, x, y, slope, offset, norm, .55, 1, .37, 0, 0, 0, 0, ...view], 0));
    expect(home.v).toBeCloseTo(result.radius, 5);
    [a, b].forEach((p, i) => {
      expect((p.x - o.x) / o.v).toBeCloseTo(result.points[i][0], 5);
      expect((o.y - p.y) / o.v).toBeCloseTo(result.points[i][1], 5);
    });
    expect(sled.x).toBeCloseTo(a.x + (b.x - a.x) * .37, 3);
  }
});

it("the signals start out of reach but a permitted route always works", () => {
  for (const i of [0, 1, 2]) for (const replay of [0, 1, 2]) {
    const { wins, start } = rescue(i, replay);
    expect(wins(start)).toBe(false);
    expect([0, 1, 2].filter(norm => wins({ ...start, contact: 1, norm }))).toHaveLength(1);
  }
});

it("settles within two seconds after the longest crossing", () => {
  const world = scene(), start = [1, 3, 2, -1, -1, 2, 0, 0, .5, 0, 0, 0, 0, ...view];
  const goal = [1, 3, 2, -1, -1, 2, 0, 1, .5, 0, 0, 0, 0, ...view];
  expect(world.frame(start, 0)[3]).toBe(0);
  expect(world.frame(goal, 1 / 60)[3]).toBe(1);
  for (let i = 1; i < 120; i++) {
    const [o, home, , , sled] = marksOf(world.frame(goal, 1 / 60));
    const cost = (Math.abs(home.x - sled.x) + Math.abs(home.y - sled.y)) / o.v;
    expect(cost).toBeLessThanOrEqual(home.v + .00001);
  }
  const settled = world.frame(goal, 0);
  expect(settled[3]).toBe(0);
  expect(marksOf(settled)).toEqual(marksOf(scene().frame(goal, 0)));
});
