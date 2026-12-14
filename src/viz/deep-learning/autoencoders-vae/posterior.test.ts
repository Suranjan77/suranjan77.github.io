import { expect, test } from "vitest";
import { decodeGlyph, posteriorDraw } from "./posterior";

test("the sample changes its reconstruction without changing the KL", () => {
  const sample = posteriorDraw([0, 0], [0.5, 2], [1, -1]);
  const mean = posteriorDraw([0, 0], [0.5, 2], [0, 0]);
  expect(sample.offset).toEqual([0.5, -2]);
  expect(sample.kl).toBe(mean.kl);
  expect(decodeGlyph(sample.z)).not.toEqual(decodeGlyph(mean.z));
  expect(decodeGlyph(sample.z)).toEqual(decodeGlyph(posteriorDraw([0, 0], [0.5, 2], [1, -1]).z));
  expect(posteriorDraw([0, 0], [1, 1], [1,-1]).kl).toBe(0);
});
