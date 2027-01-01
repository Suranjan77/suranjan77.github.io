import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { beds, garden, water } from "./tide";

const program = new WebAssembly.Module(readFileSync("public/tidefall/lessons/transformer-block.wasm"));
const scene = () => run(new WebAssembly.Instance(program).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

const initial = { source: 2, delta: 0, causal: 1, att: 1, mlp: 1, row: 0 };
it("covers earlier words, follows both residual sums and opens only changed pots", () => {
  const world = scene();
  for (const small of [true, false]) for (const patch of [{}, { delta: 1 }, { delta: 2, causal: 0 }, { delta: -2, source: 0 }, { source: 1, delta: -.7, mlp: 0 }, { source: 1, delta: .1, att: 0 }]) {
    world.reset();
    const s = { ...initial, ...patch }, { live, blooms } = garden(s);
    const marks = marksOf(world.frame([...water(s, small, 0, false), ...view], .016));
    live.forEach((row, i) => {
      const m = marks.slice(11 * i);
      expect(m[1].v).toBe(+(i !== s.source && (!s.att || !row.weights[0][s.source])));
      expect(m[2].v).toBe((blooms >> i) & 1);
      row.u.forEach((u, j) => {
        const joint = m[3 + 2 * j], tip = m[4 + 2 * j];
        expect(joint.v).toBeCloseTo(u);
        expect(tip.v).toBeCloseTo(row.y[j]);
        expect(joint.y - tip.y).toBeCloseTo(57 + (small ? 10 : 12) * row.correction[j]);
      });
    });
  }
});
it("retracts both parasols and resets on a mixing bypass", () => {
  const world = scene();
  const frame = (causal: number, att: number) => world.frame([...water({ ...initial, delta: 1, causal, att }, false, 0, false), ...view], 1 / 60);
  frame(1, 1);
  for (const att of [1, 0]) {
    for (let i = 0; i < 120; i++) frame(0, att);
    const ink = frame(0, att);
    expect(ink[3]).toBe(0);
    const m = marksOf(ink);
    expect([m[2].v, m[13].v, m[24].v]).toEqual([att, att, 1]);
  }
});

it("has a losing start and a reachable flowering pattern on every replay", () => {
  for (const n of [0, 1, 2, 3]) beds(initial, n).forEach(({ start }, i) => {
    expect(beds(start, n)[i].won).toBe(false);
    const tries = i === 1 ? [{ ...start, causal: 1 - start.causal }] : [0, 1, 2].flatMap(source => (i === 0 ? [1] : [0, 1]).map(att => ({ ...start, att, source, delta: 1 })));
    expect(tries.some(s => beds(s, n)[i].won)).toBe(true);
    if (i === 2) expect(tries.some(s => !beds(s, n)[i].won)).toBe(true);
  });
});
