import { probeCases } from "./model";
import { launch, result, search, shelves, targets } from "./tide";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/landscapes-and-local-search.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("keeps paid marks separate from peeking and places the bird on the measured top", () => {
  for (const phone of [true, false]) for (const grid of probeCases) for (const codes of [[],[2,4],[17,2],[28,8,11,32]]) {
    const map = search(grid,codes,1), sim = world();
    for (const show of [0,1,0]) {
      const values = [...shelves(phone,grid,map,show,false),...view];
      let ink = sim.frame(values,.016);
      for (let i = 0; ink[3] && i < 120; i++) ink = sim.frame(values,.016);
      expect(ink[3]).toBe(0);
      const marks = marksOf(ink), bird = marks.at(-1)!;
      expect(bird.y).toBeCloseTo(marks[2*map.current+1].y);
      grid.costs.forEach((cost, k) => {
        const base = marks[2*k], top = marks[2*k+1], known = map.evaluated.includes(k);
        expect(top.v).toBe(+known);
        expect(base.v).toBe(known || show ? cost : -1);
        expect(base.y-top.y).toBeCloseTo((show || known ? cost : 0)*bird.v);
      });
    }
  }
});

it("all launches have both a winning and a losing route and no round starts won", () => {
  targets.forEach((_, r) => {
    const grid = probeCases[r%2], start = r%2 ? [19] : [];
    expect(result(0,r,search(grid,[],1))).toBe(false);
    expect(result(0,r,search(grid,[grid.start,grid.start+2],1))).toBe(true);
    expect(result(1,r,search(grid,start,1))).toBe(false);
    expect(result(1,r,search(grid,[...start,1,2,4,5,32],2))).toBe(true);
    expect(result(2,r,search(probeCases[2],[],1))).toBe(false);
    expect(new Set(probeCases[2].costs.map((_,k) => result(2,r,search(probeCases[2],launch(k),1)))).size).toBe(2);
  });
});
