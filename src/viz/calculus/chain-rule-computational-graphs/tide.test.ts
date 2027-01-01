import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { planks } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/chain-rule.wasm"));
const marks = (narrow: boolean, x: number, h: number, cover: number) => marksOf(run(new WebAssembly.Instance(built).exports as unknown as Exports).frame([+narrow, h, 2 * x, cover, 0, 0, 0, 0, 0, 0, 1000, 540], 0));

describe("the chain rule machine", () => {
  for (const narrow of [false, true]) for (const [x, h, cover] of [[-1.5, .1, 0], [-.5, .1, 0], [1, .3, 0], [-3, -.3, 0], [0, .2, 1], [.35, -.17, 2]]) {
    it(`agrees with the calculation for x = ${x}, h = ${h}, unhooked ${cover}, ${narrow ? "phone" : "desktop"}`, () => {
      const [, red, green, gold, , , zero] = marks(narrow, x, h, cover), is = planks(x, h, cover);
      expect(red.v).toBeCloseTo(is.moves[0], 5);
      expect(green.v).toBeCloseTo(is.moves[1], 5);
      expect(gold.v).toBeCloseTo(is.total, 5);
      // the weight stands at that number on its own ruler
      expect((zero.y - gold.y) / zero.v).toBeCloseTo(is.total, 1);
    });
  }
  it("never lifts the weight off its ruler", () => {
    for (const narrow of [false, true]) for (const [x, h] of [[1, .3], [1, -.3], [-3, .3], [-3, -.3]]) {
      const gold = marks(narrow, x, h, 0)[3];
      expect(gold.y).toBeGreaterThan(narrow ? 345 : 75);
      expect(gold.y).toBeLessThan(narrow ? 556 : 470);
    }
  });
});
