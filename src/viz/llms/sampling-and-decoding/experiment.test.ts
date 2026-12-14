import { expect, it } from "vitest";
import { contexts, sample, nextDraw } from "./experiment";

const settings = {temperature:1,mode:1,p:.75,k:2,draw:.6,seed:17,focus:0};
it("moves the first boundary past the same draw and gives the seam to the right interval", () => {
  const dist = [.5,.3,.2];
  const run = (draw:number,p:number)=>sample(dist,{...settings,draw,p});
  expect(run(.6,1).selected.index).toBe(1);
  expect(run(.6,.75).selected.index).toBe(0);
  expect(run(.625,.75).selected.index).toBe(1);
  expect(run(.7,.75).selected.index).toBe(1);
  expect(run(.7,1).selected.index).toBe(1);
  expect(run(.6,.8).rows[0].mass).toBe(.625);
});
it("breaks greedy ties in vocabulary order, handles cold distributions and fixes the seed", () => {
  expect(sample([.2,.4,.4],{...settings,temperature:0}).selected.index).toBe(1);
  for (const temperature of [0,.05,1,3]) for (const masses of contexts) {
    const out = sample(masses,{...settings,temperature,p:1});
    expect(out.rows.reduce((sum,r)=>sum+r.mass,0)).toBeCloseTo(1);
    expect(out.selected.allowed).toBe(true);
  }
  expect(nextDraw(18)).toEqual(nextDraw(18));
});
