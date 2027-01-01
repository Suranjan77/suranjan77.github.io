import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { meanHistogram, meanSd, rowMean } from "./experiment";
import { encodeSettings, sizes } from "./settings";
import { races, sample } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/lln-and-clt.wasm"));
describe("the average collector", () => {
  for (const phone of [0, 1]) for (const [step, rows, row, law] of [[1, 64, 0, 0], [0, 16, 15, 0], [0, 128, 2, 0], [4, 128, 127, 0], [3, 80, 53, 1], [4, 128, 69, 1]]) {
    it(`keeps the balance and net on scale at ${step}, ${rows}, ${row}, ${law}, ${phone}`, () => {
      const view = encodeSettings({ size: step, rows, row, law, standard: 0 });
      const { waits, means, half, size, wild } = sample(view);
      const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
      const frame = (closed: number, dt: number) => world.frame([phone, law, size, rows, row, half, closed, 0, ...waits, ...means, 0, 0, 0, phone ? 360 : 1000, 500], dt);
      frame(1, 0);
      expect(frame(0, .2)[3]).toBe(1);
      const ink = frame(0, 1.6);
      expect(ink[3]).toBe(0);
      const [slider, bead, rule, a, b, left, right] = marksOf(ink);
      const mine = rowMean(row, size, wild), lo = wild ? -4 : 0;
      const { below, above } = meanHistogram(means, lo, wild ? 4 : 2, 40);
      expect(slider.v).toBeCloseTo(mine, 4);
      expect(bead.v).toBeCloseTo(mine, 4);
      expect(slider.x).toBeCloseTo(bead.x, 4);
      if (!wild && mine > 2) {
        expect(bead.x).toBe(right.x);
        expect(bead.x).toBeGreaterThan(rule.x + 2 * rule.v);
      }
      else expect((bead.x - rule.x) / rule.v + lo).toBeCloseTo(Math.max(lo, Math.min(4, mine)), 5);
      expect([left.v, right.v]).toEqual([below, above]);
      expect(a.v).toBe(wild ? 0 : means.filter(x => Math.abs(x - 1) <= meanSd(size)).length);
      expect((b.x - a.x) / rule.v).toBeCloseTo(wild ? 0 : 2 * meanSd(size), 5);
    });
  }
  it("keeps the first deposit fixed when adding rows and distinguishes more from longer", () => {
    const { half, start, wins } = races(0)[1];
    const more = sample({ ...start, "v.rows": 128 }, half);
    expect(wins(more.caught, false, 128)).toBe(false);
    expect(wins(sample({ ...start, "v.rows": 128, "v.size": 4 }, half).caught, false, 128)).toBe(true);
    const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
    const drop = (rows: number) => marksOf(world.frame([0, 0, more.size, rows, 0, half, 0, 0, ...more.waits, ...more.means.slice(0, rows), 0, 0, 0, 1000, 500], 2))[1];
    expect(drop(64)).toEqual(drop(128));
  });

  for (let r = 0; r < 3; r++) it(`starts unwon and is solvable at replay ${r}`, () => {
    for (const [i, { start, half, wins }] of races(r).entries()) {
      const count = sample(start, half).caught;
      expect(wins(count, false)).toBe(false);
      expect(wins(count, true)).toBe(false);
      expect(sizes.some((_, step) => wins(sample({ ...start, "v.size": step }, half).caught, true))).toBe(true);
      if (i === 2) expect(wins(sample({ ...start, "v.size": sizes.indexOf(Math.round(1 / (half * half))) }, half).caught, true)).toBe(true);
    }
  });
});
