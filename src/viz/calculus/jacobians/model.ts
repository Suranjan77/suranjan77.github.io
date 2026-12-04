/**
 * Nonlinear maps of the plane and their Jacobians: up close, every smooth
 * map looks like a matrix.
 */
import type { Mat2 } from "@/viz/kit/math/mat2";

export type Vec = [number, number];
export type MapId = "square" | "swirl" | "layer";

export interface PlaneMap {
  id: MapId;
  label: string;
  F(x: number, y: number): Vec;
  /** Exact Jacobian, row-major [∂F₁/∂x, ∂F₁/∂y, ∂F₂/∂x, ∂F₂/∂y]. */
  J(x: number, y: number): Mat2;
  /** Input window (square). */
  input: number;
  /** Output window (square). */
  output: number;
}

const K = 0.45;
const W: Mat2 = [1.3, 0.7, -0.5, 1.2];
const B: Vec = [0.15, -0.1];

export const maps: Record<MapId, PlaneMap> = {
  square: {
    id: "square",
    label: "Squaring",
    F: (x, y) => [(x * x - y * y) / 2, x * y],
    J: (x, y) => [x, -y, y, x],
    input: 1.8,
    output: 1.8,
  },
  swirl: {
    id: "swirl",
    label: "Swirl",
    F: (x, y) => {
      const phi = K * (x * x + y * y);
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      return [x * c - y * s, x * s + y * c];
    },
    J: (x, y) => {
      const phi = K * (x * x + y * y);
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      const px = 2 * K * x;
      const py = 2 * K * y;
      return [c - (x * s + y * c) * px, -s - (x * s + y * c) * py, s + (x * c - y * s) * px, c + (x * c - y * s) * py];
    },
    input: 2,
    output: 2.4,
  },
  layer: {
    id: "layer",
    label: "tanh layer",
    F: (x, y) => [Math.tanh(W[0] * x + W[1] * y + B[0]), Math.tanh(W[2] * x + W[3] * y + B[1])],
    J: (x, y) => {
      const a = Math.tanh(W[0] * x + W[1] * y + B[0]);
      const b = Math.tanh(W[2] * x + W[3] * y + B[1]);
      const da = 1 - a * a;
      const db = 1 - b * b;
      return [da * W[0], da * W[1], db * W[2], db * W[3]];
    },
    input: 2.5,
    output: 1.15,
  },
};

export const mapIds = Object.keys(maps) as MapId[];
export const layerWeights = { W, B };

/** Central-difference Jacobian, for checking. */
export function numericJacobian(m: PlaneMap, x: number, y: number, h = 1e-5): Mat2 {
  const [ax, ay] = m.F(x + h, y);
  const [bx, by] = m.F(x - h, y);
  const [cx, cy] = m.F(x, y + h);
  const [dx, dy] = m.F(x, y - h);
  return [(ax - bx) / (2 * h), (cx - dx) / (2 * h), (ay - by) / (2 * h), (cy - dy) / (2 * h)];
}

/** Boundary of the square centred on p with side eps, `per` points per side. */
export function squareBoundary(p: Vec, eps: number, per = 16): Vec[] {
  const out: Vec[] = [];
  const corners: Vec[] = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ];
  for (let k = 0; k < 4; k++) {
    const [a, b] = [corners[k], corners[(k + 1) % 4]];
    for (let i = 0; i < per; i++) {
      const t = i / per;
      out.push([p[0] + eps * (a[0] + (b[0] - a[0]) * t), p[1] + eps * (a[1] + (b[1] - a[1]) * t)]);
    }
  }
  return out;
}

/** The exact image of the small square, and its linear (Jacobian) approximation. */
export function images(m: PlaneMap, p: Vec, eps: number, per = 16): { exact: Vec[]; linear: Vec[] } {
  const J = m.J(p[0], p[1]);
  const f0 = m.F(p[0], p[1]);
  const boundary = squareBoundary(p, eps, per);
  return {
    exact: boundary.map(([x, y]) => m.F(x, y)),
    linear: boundary.map(([x, y]) => {
      const dx = x - p[0];
      const dy = y - p[1];
      return [f0[0] + J[0] * dx + J[1] * dy, f0[1] + J[2] * dx + J[3] * dy];
    }),
  };
}

/** Images rescaled by 1/eps about F(p): what a zoom lens sees. */
export function zoomed(m: PlaneMap, p: Vec, eps: number, per = 16): { exact: Vec[]; linear: Vec[] } {
  const f0 = m.F(p[0], p[1]);
  const { exact, linear } = images(m, p, eps, per);
  const rescale = ([x, y]: Vec): Vec => [(x - f0[0]) / eps, (y - f0[1]) / eps];
  return { exact: exact.map(rescale), linear: linear.map(rescale) };
}

/** Signed area of a closed polygon (shoelace). */
export function polygonArea(points: readonly Vec[]): number {
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    total += x0 * y1 - x1 * y0;
  }
  return total / 2;
}

/** Grid lines of the input window, mapped through F (for drawing the warped plane). */
export function warpedGrid(m: PlaneMap, spacing = 0.25, samples = 48): Vec[][] {
  const lines: Vec[][] = [];
  const r = m.input;
  const n = Math.round((2 * r) / spacing);
  for (let k = 0; k <= n; k++) {
    const c = -r + k * spacing;
    const vertical: Vec[] = [];
    const horizontal: Vec[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = -r + (2 * r * i) / samples;
      vertical.push(m.F(c, t));
      horizontal.push(m.F(t, c));
    }
    lines.push(vertical, horizontal);
  }
  return lines;
}

/** Maps a slider in [0, 1] to the square's side, log scale from 0.8 to 0.01. */
export function epsFromSlider(t: number): number {
  return 0.8 * Math.pow(0.0125, t);
}
