import { expect, it } from "vitest";
import { tokenLoss, tokensForBudget } from "./experiment";
it("charges halving one probability once, independently of padding", () => {
  const a = tokenLoss([.5,.5,.25],[true,true,true]);
  const b = tokenLoss([.5,.25,.25,0],[true,true,true,false]);
  expect(b.sum-a.sum).toBeCloseTo(Math.LN2);
  expect(b.mean!-a.mean!).toBeCloseTo(Math.LN2/3);
  expect(b.count).toBe(3);
  expect(tokenLoss([0],[false]).perplexity).toBeNull();
});
it("uses only valid terms and trades tokens for parameters", () => {
  const {mean,perplexity} = tokenLoss([.5,.25],[true,true]);
  expect(mean).toBeCloseTo(1.5*Math.LN2);
  expect(perplexity).toBeCloseTo(Math.sqrt(8));
  expect(tokensForBudget(4)).toBe(tokensForBudget(2)/2);
});
