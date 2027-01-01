import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { predictLoss } from "./experiment";
import { rescue } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/taylor-and-curvature.wasm"));
for (const narrow of [0, 1]) for (const [x, h, q] of [[1, .5, 0], [1, -.5, 0], [-2, 2, 0], [2, -2, 0], [.35, -.65, 0], [0, 2, 0], [1.75, -2, 1], [-2, 0, 1]]) {
  it(`ties both tips and the tram to h = ${h} at x = ${x}, bowl ${q}, phone ${narrow}`, () => {
    const model = predictLoss(x, h, !!q);
    const scene = run(new WebAssembly.Instance(built).exports as unknown as Exports);
    const frame = (plan: number) => scene.frame([narrow, x, h, q, plan, 0, 0, 0, 0, 1, 0, 0, 0, 1000, 500], .016);
    const [, ring, linear, second, track, tip, foot, scale] = marksOf(frame(0));
    expect((ring.x - foot.x) / foot.v).toBeCloseTo(h, 5);
    expect(tip.y).toBeCloseTo(linear.y, 5);
    for (const [i, point] of [linear, second, track].entries()) {
      expect(point.x).toBeCloseTo(ring.x, 5);
      expect(point.v).toBeCloseTo([model.linear, model.second, model.actual][i], 5);
      expect((foot.y - point.y) / scale.v + model.start).toBeCloseTo(point.v, 5);
    }
    let ink = frame(1);
    for (let k = 0; k < 120 && ink[3]; k++) ink = frame(1);
    expect(ink[3]).toBe(0);
    expect(marksOf(ink)[5].y).toBeCloseTo(second.y, 5);
  });
}
it("every rescue starts out of reach and has a reachable solution", () => {
  for (const i of [0, 1, 2]) for (const replay of [0, 1, 2]) {
    const { start, fits } = rescue(i, replay);
    expect(fits(start)).toBe(false);
    expect(fits({ ...start, plan: +(i !== 1), h: i === 0 ? start.h : i === 1 ? -3 * start.x : [1, .5, 1.5][replay] })).toBe(true);
  }
});
