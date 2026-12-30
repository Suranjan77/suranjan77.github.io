import { describe, expect, it } from "vitest";
import { choose, error, oneRound, photo, settle, settled, type Colour } from "./model";

const at = (...pairs: [number, number][]): Colour[] => pairs.map(([r, b]) => ({ r, b }));
const start = at([70, 225], [150, 225], [235, 30], [120, 60], [235, 235], [20, 200]);
const end = (colours: Colour[]) => Math.round(error(photo, settle(photo, colours).colours));

describe("redrawing a photo in a few colours", () => {
  it("gives every pixel its nearest colour, and the first one when two are equally near", () => {
    expect(choose(at([0, 0], [10, 0], [5, 0]), at([0, 0], [10, 0]))).toEqual([0, 1, 0]);
  });
  it("moves a colour to the average of its pixels and leaves an unused one alone", () => {
    expect(oneRound(at([0, 0], [10, 20]), at([4, 4], [255, 255]))).toEqual(at([5, 10], [255, 255]));
  });
  it("never makes the error bigger", () => {
    for (let k = 1; k <= 6; k++) {
      let colours = start.slice(0, k), last = error(photo, colours);
      for (let i = 0; i < 12; i++) {
        colours = oneRound(photo, colours);
        const next = error(photo, colours);
        // The colours are rounded to one decimal place.
        expect(next).toBeLessThanOrEqual(last + .01);
        last = next;
      }
    }
  });
  it("reaches the errors the page talks about", () => {
    expect(Math.round(error(photo, start.slice(0, 3)))).toBe(15107);
    expect(Math.round(error(photo, oneRound(photo, start.slice(0, 3))))).toBe(3153);
    expect([1, 2, 3, 4, 5, 6].map(k => end(start.slice(0, k)))).toEqual([8033, 2818, 1391, 952, 729, 334]);
  });
  it("can stop at a worse picture when it starts somewhere else", () => {
    expect(end(at([235, 200], [240, 80], [35, 70]))).toBe(2296);
    expect(settled(photo, at([36.1, 61.2], [115, 145.6], [207.6, 113.5]))).toBe(true);
  });
});
