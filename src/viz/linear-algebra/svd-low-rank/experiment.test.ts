import { expect, test } from "vitest";
import { decompose, inspect } from "./experiment";

test.each([0,1,2])("layer products and tail energy agree for motif %i", motif => {
  const data = decompose(motif);
  for (const k of [0,1,3,15,16,32]) {
    const {residual,error,delta,before,image,cost} = inspect(data,k);
    expect(error).toBeCloseTo(residual.reduce((sum,v)=>sum+v*v,0),7);
    expect(image[20]).toBeCloseTo(before[20]+delta[20],10);
    expect(cost.factored > cost.full).toBe(k>=16);
    if(k===32) expect(Math.max(...residual.map(Math.abs))).toBeLessThan(1e-9);
  }
});
