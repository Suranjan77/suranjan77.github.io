/**
 * Functions of two variables with exact gradients and Hessians: the terrain
 * for the calculus and optimisation lessons.
 */
export type Vec = [number, number];
export type Hessian = [number, number, number, number];

export interface Landscape {
  id: string;
  label: string;
  f(x: number, y: number): number;
  grad(x: number, y: number): Vec;
  hessian(x: number, y: number): Hessian;
  domain: { x: [number, number]; y: [number, number] };
  /** Where the minimum is, if there is one in view. */
  minimum?: Vec;
  /** A good default starting point. */
  start: Vec;
}

/** A long, narrow valley: curvature 1 along x, `k` along y. */
export function ravine(k = 12): Landscape {
  return {
    id: "ravine",
    label: "Ravine",
    f: (x, y) => 0.5 * (x * x + k * y * y),
    grad: (x, y) => [x, k * y],
    hessian: () => [1, 0, 0, k],
    domain: { x: [-3, 3], y: [-1.6, 1.6] },
    minimum: [0, 0],
    start: [-2.6, 1.1],
  };
}

/** Rosenbrock's banana-shaped valley (scaled down by 10). */
export const rosenbrock: Landscape = {
  id: "rosenbrock",
  label: "Rosenbrock",
  f: (x, y) => ((1 - x) ** 2 + 100 * (y - x * x) ** 2) / 10,
  grad: (x, y) => [(-2 * (1 - x) - 400 * x * (y - x * x)) / 10, (200 * (y - x * x)) / 10],
  hessian: (x, y) => [(2 - 400 * (y - x * x) + 800 * x * x) / 10, (-400 * x) / 10, (-400 * x) / 10, 20],
  domain: { x: [-2, 2], y: [-1, 3] },
  minimum: [1, 1],
  start: [-1.5, 2.2],
};

/** A saddle with a gentle bowl further out: x² − y² + y⁴/4. */
export const saddle: Landscape = {
  id: "saddle",
  label: "Saddle",
  f: (x, y) => 0.5 * x * x - 0.5 * y * y + 0.125 * y ** 4,
  grad: (x, y) => [x, -y + 0.5 * y ** 3],
  hessian: (_x, y) => [1, 0, 0, -1 + 1.5 * y * y],
  domain: { x: [-2.5, 2.5], y: [-2.5, 2.5] },
  minimum: [0, Math.SQRT2],
  start: [-2.2, 0.02],
};

/** A smooth hill-and-valley surface for exploring gradients. */
export const rolling: Landscape = {
  id: "rolling",
  label: "Rolling hills",
  f: (x, y) => 0.25 * x * x + 0.45 * y * y + Math.sin(1.4 * x) * Math.cos(1.1 * y),
  grad: (x, y) => [0.5 * x + 1.4 * Math.cos(1.4 * x) * Math.cos(1.1 * y), 0.9 * y - 1.1 * Math.sin(1.4 * x) * Math.sin(1.1 * y)],
  hessian: (x, y) => [
    0.5 - 1.96 * Math.sin(1.4 * x) * Math.cos(1.1 * y),
    -1.54 * Math.cos(1.4 * x) * Math.sin(1.1 * y),
    -1.54 * Math.cos(1.4 * x) * Math.sin(1.1 * y),
    0.9 - 1.21 * Math.sin(1.4 * x) * Math.cos(1.1 * y),
  ],
  domain: { x: [-3, 3], y: [-3, 3] },
  start: [1.2, 1.4],
};

/** Central finite-difference gradient, for checking `grad`. */
export function numericGradient(l: Landscape, x: number, y: number, h = 1e-5): Vec {
  return [(l.f(x + h, y) - l.f(x - h, y)) / (2 * h), (l.f(x, y + h) - l.f(x, y - h)) / (2 * h)];
}
