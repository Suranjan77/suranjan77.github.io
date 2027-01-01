import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { beginVisit, visitStop, type Visits } from "./model";
import { dispatch, follow, length, rolls } from "./tide";

const wasm = new WebAssembly.Module(readFileSync("public/tidefall/lessons/graphs.wasm"));
function* casesFrom(j: Visits): Generator<Visits> {
  yield j;
  if (!j.paths.Harbour) for (const k of j.waiting) yield* casesFrom(visitStop(j, k));
}

it("issues one hole per link for every reachable search", () => {
  for (const phone of [false, true]) for (const j of casesFrom(beginVisit("College"))) {
    const rows = rolls(j), world = run(new WebAssembly.Instance(wasm).exports as unknown as Exports);
    const route = j.paths.Harbour;
    const input = [+phone, ...rows.map(r => r.length), route ? route[1] === "Market" ? -1 : 1 : 0, 0, 0, 0, 1000, 500];
    const m = marksOf(world.frame(input, .016));
    rows.forEach((row, i) => {
      expect(m[5 + i * 5].v).toBe(row.length);
      row.forEach((stop, k) => {
        expect(m[1 + i * 5 + k].v).toBe(length(j, stop));
        expect(m[1 + i * 5 + k].y).toBeCloseTo((phone ? 187 : 198) + (row.length - 1 - k) * (phone ? 76 : 78));
      });
    });
  }
});

it("every replay starts open, with a real choice on the final run", () => {
  for (let replay = 0; replay < 4; replay++) for (let i = 0; i < 3; i++) {
    const { start, won } = dispatch(replay, i);
    expect(won(start)).toBe(false);
    expect([...casesFrom(start)].some(won)).toBe(true);
    if (i === 2) expect(start.waiting.map(k => won(follow(start, k))).sort()).toEqual([false, true]);
  }
  expect(dispatch(1, 1).won(follow(beginVisit("College"), "Park"))).toBe(false);
});
