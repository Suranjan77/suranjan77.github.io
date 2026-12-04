/**
 * Partial derivatives, the gradient and directional derivatives on a few
 * smooth surfaces.
 */
import { rolling, saddle, type Landscape, type Vec } from "@/viz/kit/math/landscapes";

/** A tilted elliptical bowl: a quadratic with a cross term. */
export const bowl: Landscape = {
  id: "bowl",
  label: "Tilted bowl",
  f: (x, y) => 0.35 * x * x + 0.25 * x * y + 0.6 * y * y,
  grad: (x, y) => [0.7 * x + 0.25 * y, 0.25 * x + 1.2 * y],
  hessian: () => [0.7, 0.25, 0.25, 1.2],
  domain: { x: [-3, 3], y: [-3, 3] },
  minimum: [0, 0],
  start: [1.8, 1.2],
};

export const surfaces = { rolling, bowl, saddle: { ...saddle, domain: { x: [-2.5, 2.5], y: [-2.5, 2.5] } } } as const satisfies Record<string, Landscape>;
export type SurfaceId = keyof typeof surfaces;
export const surfaceIds = Object.keys(surfaces) as SurfaceId[];

/** Unit vector at angle θ (radians, anticlockwise from +x). */
export const unit = (theta: number): Vec => [Math.cos(theta), Math.sin(theta)];

/** Rate of change of f along the unit direction u: ∇f · u. */
export function directionalDerivative(l: Landscape, x: number, y: number, u: Vec): number {
  const [gx, gy] = l.grad(x, y);
  return gx * u[0] + gy * u[1];
}

/** Direction of the contour through (x, y): the gradient turned a quarter. */
export function contourDirection(l: Landscape, x: number, y: number): Vec {
  const [gx, gy] = l.grad(x, y);
  const n = Math.hypot(gx, gy) || 1;
  return [-gy / n, gx / n];
}

/**
 * Follows the gradient uphill (sign = 1) or downhill (−1) with fixed-length
 * steps, stopping at the edge of the domain or where the surface flattens.
 */
export function steepestPath(l: Landscape, start: Vec, sign: 1 | -1, stepLength = 0.04, maxSteps = 400): Vec[] {
  const path: Vec[] = [start];
  let [x, y] = start;
  for (let i = 0; i < maxSteps; i++) {
    const [gx, gy] = l.grad(x, y);
    const n = Math.hypot(gx, gy);
    if (n < 1e-3) break;
    const nx = x + (sign * stepLength * gx) / n;
    const ny = y + (sign * stepLength * gy) / n;
    // Stop rather than overshoot a peak or a pit.
    if (sign * (l.f(nx, ny) - l.f(x, y)) <= 0) break;
    x = nx;
    y = ny;
    if (x < l.domain.x[0] || x > l.domain.x[1] || y < l.domain.y[0] || y > l.domain.y[1]) break;
    path.push([x, y]);
  }
  return path;
}

/** f along one axis through (x, y): the slice whose slope is a partial derivative. */
export function slice(l: Landscape, x: number, y: number, axis: "x" | "y", samples = 121): Vec[] {
  const [lo, hi] = axis === "x" ? l.domain.x : l.domain.y;
  return Array.from({ length: samples }, (_, i) => {
    const t = lo + ((hi - lo) * i) / (samples - 1);
    return [t, axis === "x" ? l.f(t, y) : l.f(x, t)];
  });
}
