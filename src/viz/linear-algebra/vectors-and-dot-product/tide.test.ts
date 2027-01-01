import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { examples, projection } from "./experiment";
import { queryAtAngle, rankByDot, words } from "./model";
import { challenge, stars } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/vectors-and-dot-product.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("projects the pole and unrolls the signed area at the same scale", () => {
  for (const phone of [0, 1]) for (const [angle, length, base] of [[30, 1.8, 2], [0, 0, .5], [0, 2.5, 2.5], [90, 2, 2], [180, 2.5, .5], [113, 1.35, 2.05]]) {
    const p = projection({ ...examples[0], angle, length, base });
    const ink = scene().frame([phone, angle, length, base, 0, 0, 1, 0, ...view], 0);
    const [o, tip, foot, rod, zero, corner] = marksOf(ink);
    expect((tip.x - o.x) / o.v).toBeCloseTo(p.shadow, 5);
    expect(foot.x).toBe(tip.x);
    expect((rod.x - o.x) / o.v).toBeCloseTo(base, 5);
    expect((corner.y - zero.y) / ink[4] / o.v).toBeCloseTo(base, 5);
    expect(corner.v).toBeCloseTo(p.dot, 5);
  }
});

it("projects all ten stars onto the query", () => {
  for (const a of [0, 100, 120, 180]) {
    const marks = marksOf(scene().frame([1, a, 1, 2, 0, 0, 1, 0, 0, 1, ...stars, ...view], 0));
    for (const w of rankByDot(queryAtAngle(a))) {
      const k = 2 + 2 * words.findIndex(p => p.word === w.word);
      expect(marks[k].v * 1.5).toBeCloseTo(w.dot, 5);
      expect(marks[k + 1].v).toBeCloseTo(w.cosine, 5);
    }
  }
});

it("every beacon needs a turn and is reachable with whole degrees", () => {
  for (const round of [0, 1, 2]) for (const replay of [0, 1, 2]) {
    const { start, matches } = challenge(round, replay);
    expect(matches(start)).toBe(false);
    expect(Array.from({ length: 181 }, (_, angle) => matches({ ...start, angle, base: 2 })).some(Boolean)).toBe(true);
  }
});

it("settles within two seconds after turning and releasing the shade", () => {
  const world = scene(), start = [1, 0, 2.5, .5, 0, 0, 0, 0, ...view];
  const goal = [1, 180, 2.5, 2.5, 0, 1, 1, -1, ...view];
  expect(world.frame(start, 0)[3]).toBe(0);
  expect(world.frame(goal, 1 / 60)[3]).toBe(1);
  for (let i = 1; i < 120; i++) world.frame(goal, 1 / 60);
  const settled = world.frame(goal, 0);
  expect(settled[3]).toBe(0);
  expect(marksOf(settled)).toEqual(marksOf(scene().frame(goal, 0)));
});
