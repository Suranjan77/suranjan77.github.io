import { expect, it } from "vitest";
import { leashPull, optimum, policyReward, redistribute, reference } from "./experiment";
it("pulls the leash as hard as the reward exactly at the optimum", () => {
  for (const [r,beta] of [[1,1],[1,2],[-.5,.7]]) expect(leashPull(optimum([r,0,0],beta),beta)).toBeCloseTo(r);
  expect(leashPull(reference,3)).toBeCloseTo(0);
  const step = (a:number) => policyReward(redistribute(a,.4),[0,0,0],1).kl;
  expect(leashPull(redistribute(.8,.4),1)).toBeCloseTo((step(.80001)-step(.79999))/.00002,5);
});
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
