import { expect, it } from "vitest";
import { optimum, policyReward, redistribute, reference } from "./experiment";
it("reverses the comparison when the divergence costs twice as much", () => {
  const manual = redistribute(.8,.6);
  const at = (b:number)=>policyReward(manual,[1,0,0],b);
  expect(at(1).kl).toBeCloseTo(.19274476);
  expect(at(1).expected).toBeCloseTo(.8);
  expect(at(1).objective).toBeGreaterThan(.5);
  expect(at(2).objective).toBeLessThan(.5);
  expect(policyReward([0,0,1],[1,0,0],0).kl).toBeCloseTo(Math.log(5));
});
it("handles ties, zero penalty, concentrated mass and additive shifts", () => {
  expect(optimum([0,0,0],.25)).toEqual(reference);
  expect(optimum([1,1,0],0)).toEqual([.625,expect.closeTo(.375),0]);
  expect(optimum([10001,10000,10000],.5)).toEqual(optimum([1,0,0],.5));
  expect(optimum([1000,0,0],.01)).toEqual([1,0,0]);
});
