import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { evaluate, normalizeAngle, readInputs } from "./experiment";
import { lock } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/gradients.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

describe("shore rail", () => {
  for (const small of [0, 1]) for (const query of ["", "step=2", "step=3", "step=5", "x=2.2&y=2.2&angle=90", "x=-2.2&y=-2.2&angle=270", "x=0.31&y=-1.48&surface=saddle&angle=203.7"]) {
    it(`projects the uphill tip for ${query}, phone ${small}`, () => {
      const input = readInputs(query), ev = evaluate(input);
      const [p, end, tip, shoe, ruler] = marksOf(world().frame([small, input.x, input.y, input.angle, +(input.surface === "saddle"), 1, 99, 1, 0, 0, ...view], 0));
      expect(p.v).toBeCloseTo(ev.height, 5);
      expect(tip.v).toBeCloseTo(ev.gradNorm, 5);
      expect(shoe.v).toBeCloseTo(ev.directionalSlope, 5);
      expect((tip.x - p.x) / ruler.v).toBeCloseTo(ev.fx, 4);
      expect((p.y - tip.y) / ruler.v).toBeCloseTo(ev.fy, 4);
      expect((shoe.x - p.x) / ruler.v).toBeCloseTo(ev.directionalSlope * ev.ux, 4);
      expect((p.y - shoe.y) / ruler.v).toBeCloseTo(ev.directionalSlope * ev.uy, 4);
      expect((tip.x - shoe.x) * ev.ux - (tip.y - shoe.y) * ev.uy).toBeCloseTo(0, 3);
      expect(end.y).toBeGreaterThan(40);
      expect(end.y).toBeLessThan(small ? 375 : 480);
    });
  }
  it("the gold strip takes the whole slide exactly when the lamps light", () => {
    const scene = world();
    for (const small of [0, 1]) for (const i of [0, 1, 2]) {
      const { start, target, tolerance, caught } = lock(i, 0), ev = evaluate(start);
      const aim = i === 1 ? ev.levelAngle! : ev.steepestAngle! + (i === 2 ? 180 : 0);
      for (const angle of [aim, aim + 5]) {
        scene.reset();
        const marks = marksOf(scene.frame([small, start.x, start.y, angle, +(i === 2), 1, target, 1, 0, tolerance, ...view], 0));
        const slide = marks[3], strip = marks[6];
        const fits = Math.hypot(slide.x - strip.x, slide.y - strip.y) + 6.5 < strip.v;
        expect(fits).toBe(caught({ ...start, angle }));
      }
    }
  });
  it("all gates have a solution and no gate starts open", () => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) {
      const { start, caught } = lock(i, r), ev = evaluate(start);
      expect(caught(start)).toBe(false);
      expect(caught({ ...start, angle: i === 1 ? ev.levelAngle! : normalizeAngle(ev.steepestAngle! + (i === 2 ? 180 : 0)) })).toBe(true);
    }
  });
});
