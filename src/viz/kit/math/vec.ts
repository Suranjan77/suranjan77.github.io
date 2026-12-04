export type Vec2 = readonly [number, number];

export const add = (a: Vec2, b: Vec2): Vec2 => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];
export const scale = (a: Vec2, k: number): Vec2 => [a[0] * k, a[1] * k];
export const dot = (a: Vec2, b: Vec2): number => a[0] * b[0] + a[1] * b[1];
export const norm = (a: Vec2): number => Math.hypot(a[0], a[1]);
export const cross = (a: Vec2, b: Vec2): number => a[0] * b[1] - a[1] * b[0];

/** Cosine of the angle between a and b; NaN if either is the zero vector. */
export function cosine(a: Vec2, b: Vec2): number {
  const lengths = norm(a) * norm(b);
  return lengths === 0 ? NaN : dot(a, b) / lengths;
}

/** Orthogonal projection of a onto the line through b. */
export function project(a: Vec2, onto: Vec2): Vec2 {
  const denominator = dot(onto, onto);
  return denominator === 0 ? [0, 0] : scale(onto, dot(a, onto) / denominator);
}

/** Signed angle from a to b in radians, in (-π, π]. */
export function angleBetween(a: Vec2, b: Vec2): number {
  return Math.atan2(cross(a, b), dot(a, b));
}

/** Dot product for vectors of any length. */
export function dotN(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += a[i] * b[i];
  return total;
}

export function normN(a: ArrayLike<number>): number {
  return Math.sqrt(dotN(a, a));
}

export function cosineN(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const lengths = normN(a) * normN(b);
  return lengths === 0 ? NaN : dotN(a, b) / lengths;
}
