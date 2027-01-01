import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { order, print } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/jacobians.wasm"));
for (const narrow of [0, 1]) for (const [x, y, power, fold] of [[.5, 0, 0, 0], [-.6, .6, 0, 0], [.6, -.6, 5, 1], [0, 0, 0, 1], [.35, -.15, 3, 0], [0, .5, 2, 1]]) {
  it(`matches both top right notches at ${x}, ${y}, power ${power}, fold ${fold}, phone ${narrow}`, () => {
    const scene = run(new WebAssembly.Instance(built).exports as unknown as Exports);
    const [c, p, a, zero, pointer, origin] = marksOf(scene.frame([narrow, x, y, power, fold, 1, 0, 0, 0, 0, 0, 0, 0, 1000, 500], 0));
    const m = print({ x, y, power, fold, column: 1 });
    expect((c.x - origin.x) / c.v).toBeCloseTo(m.anchor[0], 5);
    expect((origin.y - c.y) / c.v).toBeCloseTo(m.anchor[1], 5);
    for (const [i, pt] of [p, a].entries()) {
      expect((pt.x - c.x) / c.v).toBeCloseTo(m.radius, 5);
      expect((c.y - pt.y) / c.v).toBeCloseTo(i ? m.actual[1] : m.predicted[1], 5);
      expect(pt.v).toBeCloseTo(i ? m.actual[1] : m.predicted[1], 5);
    }
    expect((zero.y - pointer.y) / zero.v).toBeCloseTo(m.error, 6);
    expect(pointer.v).toBeCloseTo(m.error, 6);
  });
}
it("each order starts open and has a cut or crease that fits", () => {
  for (const i of [0, 1, 2]) for (const replay of [0, 1, 2]) {
    const { start, fits } = order(i, replay);
    expect(fits(start)).toBe(false);
    expect([0, 1, 2, 3, 4, 5].some(power => fits({ ...start, power, y: 0 }))).toBe(true);
  }
});
