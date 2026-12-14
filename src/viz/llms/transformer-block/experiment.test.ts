import { expect, it } from "vitest";
import { block, inputs, normalise } from "./experiment";
it("prevents a future change at both joins and allows it with unrestricted attention", () => {
  for (const causal of [true,false]) for (const attention of [true,false]) {
    const start = block(2,0,causal,attention,true)[0], after = block(2,1,causal,attention,true)[0];
    if (causal || !attention) {
      expect(after.u).toEqual(start.u);
      expect(after.y).toEqual(start.y);
    } else {
      expect(after.u[0]-start.u[0]).toBeGreaterThan(.1);
      expect(after.norm).not.toEqual(start.norm);
      expect(after.y).not.toEqual(start.y);
    }
  }
});
it("implements the identity and normalises constant features safely", () => {
  expect(block(2,0,true,false,false).map(r=>r.y)).toEqual(inputs);
  expect(normalise([5,5,5,5])).toEqual([0,0,0,0]);
  const start = block(0,0,true,true,true);
  block(0,1,true,true,true).forEach((r,i)=>expect(r.y).not.toEqual(start[i].y));
  expect(start[0].weights[0]).toEqual([1,0,0]);
  expect(start[0].update[0]).toBeCloseTo(1/Math.sqrt(.50001));
});
