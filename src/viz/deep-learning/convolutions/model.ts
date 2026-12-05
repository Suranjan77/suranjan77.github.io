/**
 * 2D convolution (strictly, cross-correlation, as in every deep-learning
 * library), max pooling, and the receptive field of a stack of such layers.
 */

export interface Grid {
  rows: number;
  cols: number;
  /** Row-major values. */
  data: Float64Array;
}

export const grid = (rows: number, cols: number, f: (r: number, c: number) => number = () => 0): Grid => {
  const data = new Float64Array(rows * cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) data[r * cols + c] = f(r, c);
  return { rows, cols, data };
};

export const at = (g: Grid, r: number, c: number) => (r < 0 || c < 0 || r >= g.rows || c >= g.cols ? 0 : g.data[r * g.cols + c]);

export const SIZE = 16;

/** A 16 × 16 test picture: a bright square, a disc and a diagonal stroke on black. */
export function testImage(): Grid {
  return grid(SIZE, SIZE, (r, c) => {
    if (r >= 2 && r <= 7 && c >= 2 && c <= 7) return 1;
    if ((r - 10.5) ** 2 + (c - 10.5) ** 2 <= 3.3 ** 2) return 0.85;
    if (Math.abs(r - (17 - c)) < 0.6 && r <= 7 && c >= 9) return 0.7;
    return 0;
  });
}

export type Kernel = readonly number[]; // 3 × 3, row-major

export const kernelIds = ["vertical", "horizontal", "blur", "sharpen", "identity"] as const;
export type KernelId = (typeof kernelIds)[number];

export const kernels: Record<KernelId, { label: string; k: Kernel }> = {
  vertical: { label: "Vertical edge", k: [-1, 0, 1, -2, 0, 2, -1, 0, 1] },
  horizontal: { label: "Horizontal edge", k: [-1, -2, -1, 0, 0, 0, 1, 2, 1] },
  blur: { label: "Blur", k: [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9] },
  sharpen: { label: "Sharpen", k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
  identity: { label: "Identity", k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
};

export const outputSize = (n: number, k: number, stride: number, pad: number) => Math.floor((n + 2 * pad - k) / stride) + 1;

/** Output cell (r, c) = Σ kernel(i, j) · input(r·stride − pad + i, c·stride − pad + j), zero outside. */
export function conv2d(input: Grid, kernel: Kernel, stride = 1, pad = 0): Grid {
  const rows = outputSize(input.rows, 3, stride, pad);
  const cols = outputSize(input.cols, 3, stride, pad);
  return grid(rows, cols, (r, c) => {
    let s = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += kernel[i * 3 + j] * at(input, r * stride - pad + i, c * stride - pad + j);
    return s;
  });
}

/** 2 × 2 max pooling with stride 2. */
export function maxPool(input: Grid): Grid {
  return grid(Math.floor(input.rows / 2), Math.floor(input.cols / 2), (r, c) =>
    Math.max(at(input, 2 * r, 2 * c), at(input, 2 * r + 1, 2 * c), at(input, 2 * r, 2 * c + 1), at(input, 2 * r + 1, 2 * c + 1)),
  );
}

export const relu = (g: Grid): Grid => ({ ...g, data: g.data.map((v) => (v > 0 ? v : 0)) });

/** One layer's window: size k, stride s, padding p. */
export interface Window {
  kind: "conv" | "pool";
  k: number;
  s: number;
  p: number;
}

export interface PipelineOptions {
  stride: 1 | 2;
  pad: 0 | 1;
  pool: boolean;
  stack: boolean;
}

/** The layers the options describe, in order. */
export function layersFor(o: PipelineOptions): Window[] {
  const layers: Window[] = [{ kind: "conv", k: 3, s: o.stride, p: o.pad }];
  if (o.pool) layers.push({ kind: "pool", k: 2, s: 2, p: 0 });
  if (o.stack) layers.push({ kind: "conv", k: 3, s: 1, p: o.pad });
  return layers;
}

/**
 * Runs the pipeline. A ReLU follows each convolution except the last, so a
 * stacked second layer sees only the first layer's positive responses.
 */
export function run(input: Grid, kernel: Kernel, o: PipelineOptions): Grid[] {
  const maps: Grid[] = [];
  let current = input;
  const layers = layersFor(o);
  layers.forEach((layer, i) => {
    if (layer.kind === "pool") current = maxPool(current);
    else {
      current = conv2d(current, kernel, layer.s, layer.p);
      if (i < layers.length - 1) current = relu(current);
    }
    maps.push(current);
  });
  return maps;
}

/** Input rows (or columns) [start, end] that one output range depends on, walking back through the layers. */
export function receptiveField(layers: readonly Window[], start: number, end: number): [number, number] {
  let a = start;
  let b = end;
  for (let i = layers.length - 1; i >= 0; i--) {
    const { k, s, p } = layers[i];
    a = a * s - p;
    b = b * s - p + k - 1;
  }
  return [a, b];
}
