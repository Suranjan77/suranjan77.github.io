import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { GROUP_IDS, groups } from "./model";
import { hopper, hunts } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/distributions-and-sampling.wasm"));
describe("the height sluice", () => {
  for (const phone of [0, 1]) for (const [id, n, a, b] of [[2, 60, 164, 180], [0, 500, 140, 200], [1, 0, 200, 200], [1, 500, 197, 171], [2, 20, 150, 151]]) {
    it(`feeds ${a} to ${b}, n=${n}, phone=${phone}`, () => {
      const { feed, grains, catchAt } = hopper(id, n), g = groups[GROUP_IDS[id]];
      const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
      const frame = (amount: number, dt: number) => world.frame([phone, a, b, ...feed, ...grains.slice(0, amount * 2), 0, 0, 0, phone ? 360 : 1000, 500], dt);
      frame(0, 0);
      if (n) expect(frame(n, .5)[3]).toBe(1);
      const ink = frame(n, 1.2);
      expect(ink[3]).toBe(0);
      const [one, two, ruler, start, end, row] = marksOf(ink);
      expect((one.x - two.x) / ruler.v).toBeCloseTo(a - b);
      const p = Math.abs(g.cdf(b) - g.cdf(a));
      expect(end.v).toBeCloseTo(p, 6);
      expect((end.x - start.x) / (60 * ruler.v)).toBeCloseTo(p, 5);
      expect(row.v).toBe(catchAt(a, b).count);
    });
  }
  for (let r = 0; r < 3; r++) it(`starts open and can win all hunts on replay ${r}`, () => {
    for (const [i, { start, width, wins }] of hunts(r).entries()) {
      expect(wins(hopper(start.group, start.picks).catchAt(start.lo, start.hi).count)).toBe(false);
      const { catchAt } = hopper(start.group, i ? 500 : 60);
      expect(i ? Array.from({ length: 61 - width }, (_, j) => wins(catchAt(140 + j, 140 + j + width).count)).some(Boolean) : wins(catchAt(start.lo, start.hi).count)).toBe(true);
    }
  });
});
