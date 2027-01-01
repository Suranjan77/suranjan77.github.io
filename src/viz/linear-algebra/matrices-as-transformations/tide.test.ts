import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { aim, identity, weave } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/matrices-as-transformations.wasm"));
const scene = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("the pins, two joined steps, star and orientation agree with the matrix", () => {
  for (const phone of [0, 1]) for (const [ax, ay, bx, by, order = 0] of [[1, 0, 0, 1], [1, 1, 0, 1], [1, 0, 1, 0], [0, 0, 0, 0], [-1.5, -1.5, -1.5, 1.5], [1.5, 1.5, 1.5, 1.5], [.55, -.85, -.15, .9], [.05, 0, 0, .05], [0, 0, 0, 0, 1], [0, 0, 0, 0, 2]]) {
    const { a, b, area, star } = weave({ ax, ay, bx, by, order });
    const [o, red, green, two, tip] = marksOf(scene().frame([phone, ...a, ...b, 0, 1, 0, 0, 0, 0, ...view], 0));
    for (const [k, mark] of [red, green, two, tip].entries()) {
      const point = [a, b, a.map(x => x * 2), star][k];
      expect((mark.x - o.x) / o.v).toBeCloseTo(point[0], 5);
      expect((o.y - mark.y) / o.v).toBeCloseTo(point[1], 5);
      expect(Math.min(mark.x, mark.y, 2 * o.x - mark.x, 2 * o.y - mark.y)).toBeGreaterThan(20);
    }
    expect(two.v).toBeCloseTo(area, 5);
  }
});

it("each ring can be reached with half steps on only the permitted pin", () => {
  for (const i of [0, 1, 2]) for (const replay of [0, 1, 2]) {
    const { fits } = aim(i, replay);
    expect(fits(identity)).toBe(false);
    const steps = [-1.5, -1, -.5, 0, .5, 1, 1.5];
    expect(steps.some(ax => steps.some(ay => steps.some(bx => steps.some(by => fits({
      ...identity, ...(i !== 1 && { ax, ay }), ...(i !== 0 && { bx, by }),
    })))))).toBe(true);
  }
});

it("settles within two seconds after unfurling the banner", () => {
  const world = scene(), start = [1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, ...view];
  const goal = [1, .5, .5, 0, 1, 0, 1, 1, 1, 1, 2, ...view];
  expect(world.frame(start, 0)[3]).toBe(0);
  expect(world.frame(goal, 1 / 60)[3]).toBe(1);
  for (let i = 1; i < 120; i++) world.frame(goal, 1 / 60);
  const settled = world.frame(goal, 0);
  expect(settled[3]).toBe(0);
  expect(marksOf(settled)).toEqual(marksOf(scene().frame(goal, 0)));
});
