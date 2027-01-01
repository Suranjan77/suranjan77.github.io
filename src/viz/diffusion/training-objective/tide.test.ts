import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { loom, loomInput } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/training-objective.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

for (const phone of [false, true]) for (const [alpha, seed, mode, index, w] of [[.5, 11, 0, 0, 0], [.2, 999, 0, 7, 20], [.8, 0, 0, 4, -20], [.5, 18, 0, 3, .317], [.5, 11, 1, 0, 0], [.2, 1, 2, 3, .5]]) {
  it(`compares against the raw target ${[phone,alpha,seed,mode,index,w]}`, () => {
    const { input, draw, batch, portion } = loomInput(phone, alpha, seed, mode, index, w, true);
    const [grip, zero, reading, mixed, , ...squares] = marksOf(world().frame([...input, 0, ...view], 0));
    expect(reading.v).toBeCloseTo(draw.noisy, 5);
    expect(mixed.v).toBeCloseTo(portion, 5);
    expect(grip.v).toBeCloseTo(draw.prediction, 5);
    for (const [i, row] of (mode ? [batch.rows[0], batch.rows.at(-1)!] : [draw]).entries()) {
      const pin = squares[2 * i], hem = squares[2 * i + 1];
      expect(pin.v).toBeCloseTo(row.noise, 5);
      expect(hem.v).toBeCloseTo(row.loss, 3);
      expect((pin.x - zero.x) / zero.v).toBeCloseTo(row.noise, 4);
      expect(Math.abs(hem.y - pin.y)).toBeCloseTo(Math.abs(grip.x - pin.x), 3);
      expect(((hem.y - pin.y) / zero.v) ** 2).toBeCloseTo(row.loss, 2);
      expect(hem.y).toBeGreaterThan(55);
      expect(hem.y).toBeLessThan(432);
    }
  });
}
it("each order starts unfinished and can be woven by tenths", () => {
  for (const j of [0, 1, 2]) for (const replay of [0, 1]) {
    const { start, done } = loom(j, replay);
    expect(done(start.medium, !start.hide)).toBe(false);
    expect(done(start.medium, true)).toBe(false);
    expect(Array.from({ length: 21 }, (_, i) => (i - 10) / 10).filter(w => done(w, true))).toHaveLength(1);
  }
});
