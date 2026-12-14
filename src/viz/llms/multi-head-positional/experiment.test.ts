import { expect, it } from "vitest";
import { head } from "./experiment";
it("rotates the chosen key through a quarter and half turn without moving competitors", () => {
  for (const id of [0,1]) {
    const base = head(id,0,0,1,0);
    const moved = head(id,0,1,1,0);
    expect(moved.dots[1]).toBeCloseTo(id ? -1 : 0);
    expect(moved.dots.slice(2)).toEqual(base.dots.slice(2));
    expect(head(id,0,4,1,0).weights).toEqual(base.weights);
    expect(moved.weights.reduce((a,b)=>a+b)).toBeCloseTo(1);
  }
});
it("keeps each softmax unchanged under common shifts and ignores positions without rotation", () => {
  for (const id of [0,1]) for (const projection of [0,1]) {
    expect(head(id,3,2,1,projection).weights).toEqual(head(id,0,2,1,projection).weights);
    expect(head(id,3,2,0,projection).weights).toEqual(head(id,0,0,0,projection).weights);
  }
});
