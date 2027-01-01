import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { secant } from "./experiment";
import { pass } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/derivatives.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

describe("the pass", () => {
  for (const small of [0, 1]) for (const [x, h, sharp] of [[.5, .5, 0], [-2, .5, 0], [2, .005, 0], [.2, .5, 1], [0, 5e-19, 1], [.5, 5e-18, 0], [1.9, 5e-15, 0]]) {
    it(`reads the road at ${x}, ${h}, ${sharp}, phone ${small}`, () => {
      const [pin, base, ...marks] = marksOf(world().frame([small, x, h, sharp, 1, 99, 0, 0, ...view], 0));
      expect((pin.x - base.x) / base.v).toBeCloseTo(x, 5);
      marks.slice(5).forEach((tip, i) => {
        const slope = secant(x, i ? h : -h, !!sharp);
        expect(tip.v).toBeCloseTo(slope ?? 99, 5);
        if (slope !== null) expect((tip.x - pin.x) / (tip.y - pin.y) * base.v / (small ? 27 : 33)).toBeCloseTo(slope, 4);
      });
    });
  }
  it("the opening fits both whole needle tips exactly when the lamp catches", () => {
    const scene = world();
    for (const small of [0, 1]) for (const i of [0, 1, 2]) for (const replay of [0, 1, 2, 3]) {
      const { target, start, tolerance, catches } = pass(i, replay);
      for (const offset of [0, .1]) {
        const x = (i === 1 ? target * .005 : target / 2) + offset;
        scene.reset();
        const marks = marksOf(scene.frame([small, x, .005, start.corner, 0, target, 0, tolerance, ...view], 0));
        const ring = marks[9], radius = small ? 3.7 : 4.8;
        const fits = marks.slice(7, 9).every(t => Math.hypot(t.x - ring.x, t.y - ring.y) + radius < ring.v);
        expect(fits).toBe(catches(x, 2, start.corner));
      }
    }
  });
  it("each lamp starts dark and can be lit", () => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) {
      const { start, target, catches } = pass(i, r);
      expect(catches(start.x, start.precision, start.corner)).toBe(false);
      expect(catches(i === 1 ? target : target / 2, 2, start.corner)).toBe(true);
      if (i === 2) expect(catches(0, 2, 0)).toBe(false);
    }
  });
});
