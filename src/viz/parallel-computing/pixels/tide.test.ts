import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { routes, walk } from "./tide";

const built = new WebAssembly.Module(readFileSync("public/tidefall/lessons/pixels.wasm"));
const world = () => run(new WebAssembly.Instance(built).exports as unknown as Exports);
const view = [0, 0, 1000, 500];

it("fetches the aligned row, once per miss, at every stop in either order", () => {
  for (const small of [0,1]) for (const columns of [0,1]) for (let i=0; i<=16; i++) {
    const { reads, trips } = walk(columns,i), last = reads.at(-1);
    const m = marksOf(world().frame([small,columns,i,0,0,...view],0));
    expect(m[20].v).toBe(trips);
    expect(m[21].v).toBe(last?.address ?? -1);
    expect(m[22].v).toBe(Number(!!last?.hit));
    expect(m.slice(16,20).map(p=>p.v)).toEqual([0,1,2,3].map(k=>last ? last.first+k : -1));
    expect(m.slice(0,16).filter(p=>p.v)).toHaveLength(i);
  }
});

it("starts short and finishes each replay within the available beads", () => {
  for (let r=0;r<12;r++) for (const route of routes(r)) {
    expect(route.read).toBeLessThan(route.target);
    const columns = route.budget ? 0 : route.columns;
    const cost = walk(columns,route.target).trips;
    if (route.budget) expect(cost).toBe(route.budget);
    expect(cost).toBeGreaterThan(0);
    expect(cost).toBeLessThanOrEqual(16);
    const w = world();
    w.frame([0,columns,0,0,0,...view],0);
    const run = [0,columns,route.target,1,0,cost,...view];
    for (let i=0;i<120;i++) w.frame(run,1/30);
    const ink = w.frame(run,1/30);
    expect(ink[3]).toBe(0);
    expect(marksOf(ink)[20].v).toBe(cost);
  }
});
