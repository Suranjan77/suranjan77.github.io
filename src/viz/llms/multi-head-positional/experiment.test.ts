import { expect, it } from "vitest";
import { head } from "./experiment";
it("points the two readers at different words in the ordinary sentence", () => {
  expect(head(0,0,1,1,0).most).toBe(1);
  expect(head(1,0,1,1,0).most).toBe(3);
  expect(head(1,0,1,1,1).most).toBe(1);
  for (const id of [0,1]) expect(head(id,0,1,1,0).weights.reduce((a,b)=>a+b)).toBeCloseTo(1);
});
it("moves one key without moving its competitors, and comes full circle after four places", () => {
  const near = head(0,0,1,1,0), far = head(0,0,4,1,0);
  expect(near.dots).toEqual([0,4,0,2]);
  expect(far.dots).toEqual([0,0,0,2]);
  expect(far.most).toBe(3);
  expect(head(0,0,5,1,0).weights).toEqual(near.weights);
});
it("keeps each softmax unchanged under common shifts and ignores positions without rotation", () => {
  for (const id of [0,1]) for (const projection of [0,1]) {
    for (const shift of [1,3,8]) expect(head(id,shift,2,1,projection).weights).toEqual(head(id,0,2,1,projection).weights);
    expect(head(id,3,2,0,projection).weights).toEqual(head(id,0,0,0,projection).weights);
  }
  expect(head(0,0,1,0,0).most).toBe(-1);
});
