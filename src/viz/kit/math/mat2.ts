import type { Vec2 } from "./vec";

/**
 * A 2×2 matrix, row-major: [a, b, c, d] is
 *
 *   | a  b |
 *   | c  d |
 *
 * Its columns (a, c) and (b, d) are where î and ĵ land.
 */
export type Mat2 = readonly [number, number, number, number];

export const identity: Mat2 = [1, 0, 0, 1];

export const fromColumns = (i: Vec2, j: Vec2): Mat2 => [i[0], j[0], i[1], j[1]];
export const columnI = (m: Mat2): Vec2 => [m[0], m[2]];
export const columnJ = (m: Mat2): Vec2 => [m[1], m[3]];

export const apply = (m: Mat2, v: Vec2): Vec2 => [m[0] * v[0] + m[1] * v[1], m[2] * v[0] + m[3] * v[1]];

/** A·B: the map that applies B first, then A. */
export const mul = (a: Mat2, b: Mat2): Mat2 => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
];

export const det = (m: Mat2): number => m[0] * m[3] - m[1] * m[2];
export const trace = (m: Mat2): number => m[0] + m[3];
export const transpose = (m: Mat2): Mat2 => [m[0], m[2], m[1], m[3]];

export function inverse(m: Mat2): Mat2 | null {
  const d = det(m);
  if (Math.abs(d) < 1e-12) return null;
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d];
}

export const rotation = (theta: number): Mat2 => [Math.cos(theta), -Math.sin(theta), Math.sin(theta), Math.cos(theta)];
export const scaling = (sx: number, sy: number): Mat2 => [sx, 0, 0, sy];

/** Linear interpolation between two matrices, entry by entry. */
export const lerpMat = (a: Mat2, b: Mat2, t: number): Mat2 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
  a[3] + (b[3] - a[3]) * t,
];

const unit = (v: Vec2): Vec2 => {
  const n = Math.hypot(v[0], v[1]);
  return n === 0 ? [1, 0] : [v[0] / n, v[1] / n];
};

/** A unit vector in the null space of (m − λI). */
function eigenvectorFor(m: Mat2, lambda: number): Vec2 {
  const fromRow1: Vec2 = [m[1], lambda - m[0]];
  const fromRow2: Vec2 = [lambda - m[3], m[2]];
  const n1 = Math.hypot(...fromRow1);
  const n2 = Math.hypot(...fromRow2);
  if (Math.max(n1, n2) < 1e-10) return [1, 0];
  return unit(n1 >= n2 ? fromRow1 : fromRow2);
}

export type Eigen2 =
  | { kind: "real"; values: [number, number]; vectors: [Vec2, Vec2] }
  | { kind: "complex"; re: number; im: number };

/**
 * Eigenvalues and unit eigenvectors, largest |λ| first. Complex pairs (a
 * rotation-like matrix has no real direction it only stretches) are
 * reported as re ± i·im.
 */
export function eig2(m: Mat2): Eigen2 {
  const tr = trace(m);
  const dt = det(m);
  const disc = (tr * tr) / 4 - dt;
  if (disc < -1e-12) return { kind: "complex", re: tr / 2, im: Math.sqrt(-disc) };
  const root = Math.sqrt(Math.max(0, disc));
  let l1 = tr / 2 + root;
  let l2 = tr / 2 - root;
  if (Math.abs(l2) > Math.abs(l1)) [l1, l2] = [l2, l1];
  // A multiple of the identity: every direction is an eigenvector.
  if (Math.abs(m[1]) < 1e-12 && Math.abs(m[2]) < 1e-12 && Math.abs(m[0] - m[3]) < 1e-12) {
    return { kind: "real", values: [l1, l2], vectors: [[1, 0], [0, 1]] };
  }
  let v1 = eigenvectorFor(m, l1);
  let v2 = eigenvectorFor(m, l2);
  // A repeated eigenvalue with a single eigen-direction (a shear).
  if (Math.abs(l1 - l2) < 1e-9) v2 = v1;
  // Point both into the upper half-plane for stable drawing.
  if (v1[1] < 0 || (v1[1] === 0 && v1[0] < 0)) v1 = [-v1[0], -v1[1]];
  if (v2[1] < 0 || (v2[1] === 0 && v2[0] < 0)) v2 = [-v2[0], -v2[1]];
  return { kind: "real", values: [l1, l2], vectors: [v1, v2] };
}

export interface Svd2 {
  /** Left singular vectors, as the columns of U. */
  u: [Vec2, Vec2];
  sigma: [number, number];
  /** Right singular vectors, as the columns of V. */
  v: [Vec2, Vec2];
}

/** A = U Σ Vᵀ with σ₁ ≥ σ₂ ≥ 0 and U, V orthogonal. */
export function svd2(m: Mat2): Svd2 {
  // Eigen-decomposition of the symmetric AᵀA gives V and σ².
  const ata = mul(transpose(m), m);
  const half = (ata[0] - ata[3]) / 2;
  const off = ata[1];
  const root = Math.hypot(half, off);
  const mid = (ata[0] + ata[3]) / 2;
  const s1 = Math.sqrt(Math.max(0, mid + root));
  const s2 = Math.sqrt(Math.max(0, mid - root));
  // Angle of the first right singular vector.
  const theta = 0.5 * Math.atan2(2 * off, ata[0] - ata[3]);
  const v1: Vec2 = [Math.cos(theta), Math.sin(theta)];
  const v2: Vec2 = [-Math.sin(theta), Math.cos(theta)];
  const av1 = apply(m, v1);
  const u1: Vec2 = s1 > 1e-12 ? [av1[0] / s1, av1[1] / s1] : [1, 0];
  let u2: Vec2;
  if (s2 > 1e-9 * Math.max(1, s1)) {
    const av2 = apply(m, v2);
    u2 = [av2[0] / s2, av2[1] / s2];
  } else {
    u2 = [-u1[1], u1[0]];
  }
  return { u: [u1, u2], sigma: [s1, s2], v: [v1, v2] };
}
