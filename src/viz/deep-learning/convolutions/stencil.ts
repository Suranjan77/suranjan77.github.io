import { at, grid, type Grid, type Kernel } from "./model";

export const edgeStencil: Kernel = [-1, 0, 1, -1, 0, 1, -1, 0, 1];
export const glyph = grid(7, 7, (r, c) => Number((c === 3 && r < 3) || (c === 5 && r > 3)));

/** Probe coordinates are source coordinates for the upper-left corner of the stencil. */
export function inspectPatch(image: Grid, kernel: Kernel, row: number, col: number) {
  const inputs = kernel.map((_, i) => at(image, row + Math.floor(i / 3), col + i % 3));
  const products = inputs.map((v, i) => v * kernel[i]);
  return { inputs, products, sum: products.reduce((a, b) => a + b, 0) };
}

export function sampled(row: number, col: number, stride: number, pad: number, size: number) {
  return [row, col].every((n) => n >= -pad && n <= size + pad - 3 && (n + pad) % stride === 0);
}

export const painted = (mask: number, index: number) => Math.floor(mask / 2 ** index) % 2 === 1;
export const togglePixel = (mask: number, index: number) => mask + (painted(mask, index) ? -1 : 1) * 2 ** index;

export function drawGlyph(mask: number) {
  return grid(glyph.rows, glyph.cols, (row, col) => {
    const index = row * glyph.cols + col;
    const pixel = glyph.data[index];
    return painted(mask, index) ? 1 - pixel : pixel;
  });
}
