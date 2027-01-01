import { it, expect } from "vitest";
import { readExperiment } from "@/viz/kit/experimentState";
import { excluded, forest, opening, picture, spec, success } from "./tide";
import { readFileSync } from "node:fs";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/random-forests.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("weighs eligible votes and stamps the same mistakes for every copy", () => {
  const base = readExperiment(spec, [], new URLSearchParams());
  for (const phone of [true, false]) for (const patch of [{}, { count: 24, seed: 99 }, { count: 9, clones: 15, row: 4, seed: 0 }, { train: 1, row: 0, oob: 1, clones: 0 }, { train: 1, row: 11, count: 17, oob: 1 }, { fixture: 1, oob: 1 }]) {
    const state = { ...base, ...patch }, { tally, votes, total, learned, different, asked } = forest(state);
    const [l, r, pivot, ...rest] = marksOf(world().frame([...picture(state, phone, false), ...view], 0));
    expect([l.v, r.v]).toEqual([tally.a, tally.b]);
    expect((r.y - l.y) / (r.x - l.x)).toBeCloseTo((tally.b - tally.a) / (3 * asked || 1));
    expect(pivot.v).toBeCloseTo(Math.atan2(tally.b - tally.a, 3 * asked));
    expect(rest.slice(5).map(p => p.v)).toEqual(votes.map((v, i) => tally.included[i] ? v : -1));
    if (!learned) for (const mark of rest.slice(0, 5)) for (let i = different; i < total; i++) expect(mark.v >> i & 1).toBe(mark.v & 1);
  }
});

it("every round needs play, including replays, and the last can fail", () => {
  for (const r of [0, 1]) {
    const a = opening(0, r), b = opening(1, r), c = opening(2, r);
    [a,b,c].forEach((s,i) => expect(success(i, s)).toBe(false));
    expect(success(0, { ...a, count: a.clones + 1, clones: 0 })).toBe(true);
    expect(success(1, { ...b, oob: 1 }, excluded(forest(b)))).toBe(true);
    expect(success(1, { ...b, oob: 1 }, 0)).toBe(false);
    const wins = [0,1,2,3,4].map(row => success(2, { ...c, row, clones: 1 }));
    expect(wins).toContain(true);
    expect(wins).toContain(false);
  }
});
