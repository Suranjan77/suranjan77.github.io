import { expect, test } from "vitest";
import { conv2d, grid } from "./model";
import { edgeStencil, glyph, inspectPatch, painted, sampled, togglePixel } from "./stencil";

test("the same stencil multiplies translated patches including zero padding", () => {
  const kernel = edgeStencil;
  const edge = inspectPatch(grid(3, 3, (_, c) => Number(c === 2)), kernel, 0, 0);
  const extraInk = inspectPatch(grid(3, 3, (_, c) => Number(c >= 1)), kernel, 0, 0);
  expect(edge.products).toEqual(extraInk.products);
  expect(edge.sum).toBe(3);
  expect(inspectPatch(grid(3, 3, (_, c) => Number(c <= 1)), kernel, 0, 0).sum).toBe(-3);
  for (const stride of [1, 2]) {
    for (const pad of [0, 1]) {
      const out = conv2d(glyph, kernel, stride, pad);
      out.data.forEach((v, i) => expect(inspectPatch(glyph, kernel,
        Math.floor(i / out.cols) * stride - pad, (i % out.cols) * stride - pad).sum).toBe(v));
    }
  }
});

test("stride can skip an otherwise valid stencil address", () => {
  expect(sampled(1, 0, 1, 0, 7)).toBe(true);
  expect(sampled(1, 0, 2, 0, 7)).toBe(false);
  expect(sampled(-1, -1, 2, 1, 7)).toBe(true);
});

test("the translated fixture preserves all products and multiple brush edits survive", () => {
  expect(inspectPatch(glyph, edgeStencil, 0, 1)).toEqual(inspectPatch(glyph, edgeStencil, 4, 3));
  const mask = togglePixel(togglePixel(0, 2), 48);
  expect(painted(mask, 2)).toBe(true);
  expect(painted(mask, 48)).toBe(true);
  expect(togglePixel(mask, 2)).toBe(2 ** 48);
});
