import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { guidedFlow, scoreTips, starts } from "./scores";
import { flight } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/guidance.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

for (const narrow of [0, 1]) for (const [y, sep, cls, g] of [[0, 2, 1, 2], [-3, 2, 1, 4], [3, 2, 0, 4], [0, 0, 1, 0], [1.35, 1.2, 0, 2.35]]) {
  it(`pins the wind and carries all petals ${[narrow,y,sep,cls,g]}`, () => {
    const [a, b, , eye, tip, scale, ...points] = marksOf(world().frame([narrow, y, sep, cls, g, 0, 99, 0, 0, ...starts, ...view], 0));
    const v = scoreTips(y, sep, 1, cls, g);
    expect(a.v).toBeCloseTo(v.unconditional, 5);
    expect(b.v).toBeCloseTo(v.conditional, 5);
    expect(tip.v).toBeCloseTo(v.combined, 5);
    expect((eye.x - a.x) / scale.v).toBeCloseTo(v.combined - v.unconditional, 5);
    for (const i of [0, 1]) guidedFlow(sep, cls, i ? g : 0).forEach((x, j) => {
      const mark = points[2 * j + i];
      expect(mark.v).toBeCloseTo(x, 5);
      expect(mark.x).toBeCloseTo((narrow ? 180 : 500) * (1 + .165 * x), 3);
    });
  });
}
it("every hoop needs a gust and can be reached", () => {
  for (const i of [0, 1, 2]) for (let replay = 0; replay < 4; replay++) {
    const { start, lands } = flight(i, replay);
    expect(lands(start.g)).toBe(false);
    expect([1, 2, 3, 4].filter(lands)).toHaveLength(1);
  }
});
it("settles after a fresh run", () => {
  const w = world();
  const frame = (g: number) => w.frame([0, 0, 2, 1, g, 0, 99, 0, g, ...starts, ...view], .016);
  frame(0);
  expect(frame(4)[3]).toBe(1);
  for (let i = 0; i < 120; i++) frame(4);
  expect(frame(4)[3]).toBe(0);
});
