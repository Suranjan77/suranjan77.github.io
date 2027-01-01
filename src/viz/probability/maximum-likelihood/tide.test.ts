import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { load, runs } from "./tide";

it("opens the pass only after the right buses arrive and the loads fit", () => {
  for (let i=0;i<4;i++) runs(i).forEach(({ start, won }, round) => {
    expect(won(start)).toBe(false);
    const fit = { ...start, width: round===1 ? .82 : 2.28, mu: round===1 ? 0 : 1.25 };
    if (round===2) expect(won(fit)).toBe(false);
    expect(won({ ...fit, data: round===1 ? 0 : 1 })).toBe(true);
  });
});

it("the train adds the log costs at the hem, including the same minute three times", () => {
  const mod = new WebAssembly.Module(readFileSync("public/tidefall/lessons/maximum-likelihood.wasm"));
  for (const narrow of [0,1]) for (const [mu,width,data] of [[0,1,1], [0,2,0], [-2,.4,1], [5,3.5,1], [1,.4,2], [.85,1.73,1]]) {
    const world = run(new WebAssembly.Instance(mod).exports as unknown as Exports);
    const { rows, total } = load({mu,width,data,showOptimum:0});
    const m = marksOf(world.frame([narrow,mu,width,data,0,0,0,0,0,0,0,1000,500],.016));
    rows.forEach((r,i) => {
      expect(m[3+2*i].v).toBeCloseTo(r.current,4);
      expect(m[4+2*i].y).toBeCloseTo(255-193*Math.exp(r.current),4);
    });
    expect(m[11].v).toBeCloseTo(total,4);
    expect(m[11].x).toBeCloseTo((narrow ? 65 : 140)-total*(narrow ? 13.8 : 39),2);
  }
});
