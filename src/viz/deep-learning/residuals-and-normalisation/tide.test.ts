import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/residuals-and-normalisation.wasm"));
function scene(input: number[]) {
  const world = run(new WebAssembly.Instance(built).exports as unknown as Exports);
  return marksOf(world.frame([...input, 0, 0, 1000, 500], .016));
}
import { garden, locks } from "./tide";

test("the three flowers and the common weir follow the block calculation", () => {
  for (const small of [0, 1]) for (const gain of [0, 1, -1, -.35, .65]) for (const layout of [0, 1]) for (const constant of [0, 1]) {
    const [gate, zero, ...marks] = scene([small, gain, layout, 1, constant, -9, 0, 0, 0, 1, 1]);
    const { x, active } = locks({ layout, gain, constant, channel: 1 });
    expect(gate.v).toBeCloseTo(active.stats.mean, 5);
    expect(zero.v).toBeCloseTo(active.stats.variance, 5);
    x.forEach((v, i) => {
      const [flower, pin, tip, change] = marks.slice(i * 4);
      expect(pin.v).toBe(v);
      expect(change.v).toBeCloseTo(active.branch[i], 5);
      expect(tip.v).toBeCloseTo(active.sum[i], 5);
      expect(flower.v).toBeCloseTo(active.output[i], 5);
      expect((zero.y - flower.y) / (small ? 48 : 43)).toBeCloseTo(active.output[i], 5);
    });
  }
});

test("every set of rings is reachable from a different starting level", () => {
  const seed = { gain: 0, layout: 0, channel: 2, constant: 0 };
  for (let r = 0; r < 12; r++) garden(seed, r, false).forEach(({ start }, i) => {
    expect(garden(start, r, false)[i].won).toBe(false);
    const trials = i === 0 ? [{ layout: 0 }] : i === 1 ? [{ layout: 1, constant: 1 }]
      : [0, 1].flatMap(layout => [-1, 1].map(gain => ({ gain, layout })));
    expect(trials.filter(p => garden({ ...start, ...p }, r, true)[i].won)).toHaveLength(1);
  });
});
