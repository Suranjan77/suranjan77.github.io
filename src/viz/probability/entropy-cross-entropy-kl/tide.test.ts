import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { marksOf, run, type Exports } from "@/viz/kit/scene/run";
import { cargo, voyages } from "./tide";

it("every flight starts grounded, and matching the actual days always works", () => {
  for (let replay=0;replay<4;replay++) voyages(replay).forEach(({start,won},i) => {
    expect(won(start,false)).toBe(false);
    expect(won(start,true)).toBe(false);
    const {p} = cargo(start);
    const fit = {...start,left:300*p[0],right:300*(p[0]+p[1])};
    expect(won(fit,false)).toBe(i!==2);
    expect(won(fit,true)).toBe(true);
  });
});

it("the weather rail keeps its widths while code lengths change, including impossible forecasts", () => {
  const mod = new WebAssembly.Module(readFileSync("public/tidefall/lessons/entropy-cross-entropy-kl.wasm"));
  for (const small of [0,1]) for (const [data,left,right] of [[0,38,94],[0,150,225],[0,175,90],[1,225,300],[1,0,300],[2,300,300],[0,1,299],[0,0,0],[0,78,193]]) {
    const {p,kl,heights,reference} = cargo({data,left,right});
    const world = run(new WebAssembly.Instance(mod).exports as unknown as Exports);
    const a = [small,data,left,right,0,0,1,0,0,1000,500];
    const m = marksOf(world.frame(a,.016));
    expect(m[1].v).toBeCloseTo(Number.isFinite(kl) ? kl : -1,5);
    p.forEach((mass,i) => {
      const end = m[2+2*i], fair = m[3+2*i];
      expect(2*(end.x-fair.x)/m[0].v).toBeCloseTo(mass,5);
      expect((fair.y-m[0].y)/24).toBeCloseTo(reference[i],4);
      if (Number.isFinite(heights[i])) expect((end.y-m[0].y)/24).toBeCloseTo(heights[i],4);
      else expect(end.v).toBe(-1);
    });
  }
});
