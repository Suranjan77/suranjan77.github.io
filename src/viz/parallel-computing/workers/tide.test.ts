import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { laneLoads } from "./model";
import { lanesOf, minutes, rounds } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/workers.wasm"));
const marks = (narrow: boolean, share: number, limit: number, won = 0) => marksOf(run(new WebAssembly.Instance(built).exports as unknown as Exports)
  .frame([+narrow, ...lanesOf(share), limit, won, 0, 0, 0, 1000, 500], 0));
const loadsOf = (share: number) => laneLoads(minutes, lanesOf(share), 4);

describe("the worker sharing machine", () => {
  it("starts each replay unsolved and offers a solvable target", () => {
    for (let replay = 0; replay <= 5; replay++) {
      const sequence = rounds(replay);

      expect(sequence).toHaveLength(3);
      for (const round of sequence) {
        expect(Math.max(...loadsOf(round.share))).toBeGreaterThan(round.limit);
        expect(Math.max(...loadsOf(12343424))).toBeLessThanOrEqual(round.limit);
      }
    }
  });

  for (const narrow of [false, true]) for (const share of [11223344, 12343424, 11111111, 44444444, 13323414]) {
    it(`draws loads, finish and idle time for ${share} (${narrow ? "phone" : "desktop"})`, () => {
      const loads = loadsOf(share), end = Math.max(...loads);
      const output = marks(narrow, share, 0);
      expect(output).toHaveLength(17);
      loads.forEach((load, i) => expect(output[8 + i].v).toBeCloseTo(load, 5));
      expect(output[12].v).toBeCloseTo(end, 5);
      loads.forEach((load, i) => expect(output[13 + i].v).toBeCloseTo(end - load, 5));
      minutes.forEach((minute, i) => expect(output[i].v).toBeCloseTo(minute, 5));
    });
  }
});
