import { describe, expect, it } from "vitest";
import { at, conv2d, grid, kernels, layersFor, maxPool, outputSize, receptiveField, run, SIZE, testImage } from "./model";

describe("convolution", () => {
  const image = testImage();

  it("follows the output-size formula", () => {
    expect(outputSize(16, 3, 1, 0)).toBe(14);
    expect(outputSize(16, 3, 1, 1)).toBe(16);
    expect(outputSize(16, 3, 2, 1)).toBe(8);
    expect(conv2d(image, kernels.vertical.k, 2, 0).rows).toBe(7);
  });

  it("returns the image unchanged with the identity kernel and same padding", () => {
    expect(Array.from(conv2d(image, kernels.identity.k, 1, 1).data)).toEqual(Array.from(image.data));
  });

  it("computes one cell by hand", () => {
    const g = grid(3, 3, (r, c) => r * 3 + c);
    // Σ kernel · input for the vertical-edge kernel over 0…8.
    expect(conv2d(g, kernels.vertical.k).data[0]).toBe(-0 + 2 - 2 * 3 + 2 * 5 - 6 + 8);
  });

  it("responds to a vertical edge and ignores flat regions", () => {
    const step = grid(8, 8, (_, c) => (c >= 4 ? 1 : 0));
    const out = conv2d(step, kernels.vertical.k);
    for (let r = 0; r < out.rows; r++) {
      for (let c = 0; c < out.cols; c++) {
        const touches = c + 2 >= 4 && c <= 3;
        expect(at(out, r, c)).toBe(touches ? 4 : 0);
      }
    }
    expect(Math.max(...conv2d(step, kernels.horizontal.k).data.map(Math.abs))).toBe(0);
  });

  it("is translation equivariant: shift the input, the output shifts the same way", () => {
    const shifted = grid(SIZE, SIZE, (r, c) => at(image, r, c - 2));
    const a = conv2d(image, kernels.vertical.k, 1, 1);
    const b = conv2d(shifted, kernels.vertical.k, 1, 1);
    for (let r = 0; r < SIZE; r++) for (let c = 3; c < SIZE - 3; c++) expect(at(b, r, c)).toBeCloseTo(at(a, r, c - 2), 12);
  });

  it("keeps a blur's total brightness away from the borders", () => {
    const blurred = conv2d(image, kernels.blur.k, 1, 1);
    expect(at(blurred, 5, 5)).toBeCloseTo(1, 12);
  });

  it("max-pools 2 × 2 blocks", () => {
    const g = grid(4, 4, (r, c) => r * 4 + c);
    expect(Array.from(maxPool(g).data)).toEqual([5, 7, 13, 15]);
  });

  it("grows the receptive field as layers stack", () => {
    const one = layersFor({ stride: 1, pad: 0, pool: false, stack: false });
    const two = layersFor({ stride: 1, pad: 0, pool: false, stack: true });
    const pooled = layersFor({ stride: 1, pad: 0, pool: true, stack: true });
    const width = (l: typeof one) => {
      const [a, b] = receptiveField(l, 0, 0);
      return b - a + 1;
    };
    expect(width(one)).toBe(3);
    expect(width(two)).toBe(5);
    expect(width(pooled)).toBe(8);
    expect(width(layersFor({ stride: 2, pad: 0, pool: false, stack: true }))).toBe(7);
  });

  it("runs a pipeline layer by layer", () => {
    const maps = run(image, kernels.vertical.k, { stride: 1, pad: 1, pool: true, stack: true });
    expect(maps.map((m) => m.rows)).toEqual([16, 8, 8]);
    expect(Math.min(...maps[0].data)).toBeGreaterThanOrEqual(0); // ReLU before the next layer
  });
});
