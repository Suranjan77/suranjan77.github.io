import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { counts } from "./experiment";
import { initial, trials } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/bayes-rule.wasm"));
describe("the sieve and balance", () => {
  for (const phone of [0, 1]) for (const view of [initial, { ...initial, round: 2 as const }, { ...initial, prevalence: 0, falsePositiveRate: 0 }, { ...initial, prevalence: 100, sensitivity: 100 }, { ...initial, prevalence: 2.3, sensitivity: 77.7, falsePositiveRate: 13.3 }]) {
    it(`weighs both groups for ${JSON.stringify(view)} on ${phone}`, () => {
      const t = counts(view), world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
      for (const pos of [1, 0]) {
        const input = [phone, t.truePositive, t.falsePositive, t.falseNegative, t.trueNegative, pos, 0, 0, 0, 0, phone ? 360 : 1000, 500];
        const ink = world.frame(input, 2);
        const [a, b, pivot, crowd] = marksOf(ink);
        const p = pos ? t.posterior : t.affectedRatio;
        expect(a.v).toBeCloseTo(t.truePositive, 4);
        expect(b.v).toBeCloseTo(pos ? t.falsePositive : t.falseNegative, 4);
        expect(crowd.v).toBeCloseTo(t.total, 4);
        expect(pivot.v).toBeCloseTo(p ?? -1, 5);
        expect((a.y - b.y) / 64).toBeCloseTo(p === null ? 0 : 2 * p - 1, 4);
        expect(ink[3]).toBe(0);
      }
    });
  }
  for (let r = 0; r < 3; r++) it(`can win all rounds on replay ${r}`, () => {
    for (const [i, { start, wins }] of trials(r).entries()) {
      expect(wins(start, false)).toBe(false);
      if (!i) expect(wins({ ...start, frame: "positives" }, false)).toBe(true);
      if (i === 1) expect(wins({ ...start, round: 2, falsePositiveRate: 1 }, false)).toBe(true);
      if (i === 2) {
        expect(wins(start, true)).toBe(false);
        expect(Array.from({ length: 201 }, (_, j) => wins({ ...start, prevalence: j / 2 }, true)).some(Boolean)).toBe(true);
      }
    }
  });
});
