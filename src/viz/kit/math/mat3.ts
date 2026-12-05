/**
 * 3×3 matrices, row-major: [a, b, c, d, e, f, g, h, i] is
 *
 *   | a  b  c |
 *   | d  e  f |
 *   | g  h  i |
 *
 * Its columns are where î, ĵ and k̂ land. Pure.
 */

export type Vec3 = readonly [number, number, number];
export type Mat3 = readonly [number, number, number, number, number, number, number, number, number];

export const identity3: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export const fromColumns3 = (i: Vec3, j: Vec3, k: Vec3): Mat3 => [i[0], j[0], k[0], i[1], j[1], k[1], i[2], j[2], k[2]];
export const column3 = (m: Mat3, c: 0 | 1 | 2): Vec3 => [m[c], m[3 + c], m[6 + c]];
export const row3 = (m: Mat3, r: 0 | 1 | 2): Vec3 => [m[3 * r], m[3 * r + 1], m[3 * r + 2]];
export const withColumn3 = (m: Mat3, c: 0 | 1 | 2, v: Vec3): Mat3 => {
  const out = [...m] as number[];
  out[c] = v[0];
  out[3 + c] = v[1];
  out[6 + c] = v[2];
  return out as unknown as Mat3;
};

export const apply3 = (m: Mat3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

/** A·B: the map that applies B first, then A. */
export function mul3(a: Mat3, b: Mat3): Mat3 {
  const out: number[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push(a[3 * r] * b[c] + a[3 * r + 1] * b[3 + c] + a[3 * r + 2] * b[6 + c]);
  return out as unknown as Mat3;
}

/** The signed volume of the parallelepiped the columns span. */
export const det3 = (m: Mat3): number => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);

export function inverse3(m: Mat3): Mat3 | null {
  const d = det3(m);
  if (Math.abs(d) < 1e-12) return null;
  const [a, b, c, e, f, g, h, i, j] = m;
  return [
    (f * j - g * i) / d,
    (c * i - b * j) / d,
    (b * g - c * f) / d,
    (g * h - e * j) / d,
    (a * j - c * h) / d,
    (c * e - a * g) / d,
    (e * i - f * h) / d,
    (b * h - a * i) / d,
    (a * f - b * e) / d,
  ];
}

export const lerpMat3 = (a: Mat3, b: Mat3, t: number): Mat3 => a.map((v, k) => v + (b[k] - v) * t) as unknown as Mat3;

export function rotationAbout(axis: 0 | 1 | 2, theta: number): Mat3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  if (axis === 0) return [1, 0, 0, 0, c, -s, 0, s, c];
  if (axis === 1) return [c, 0, s, 0, 1, 0, -s, 0, c];
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

/** How many of the three dimensions survive: 3 if invertible, down to 0 for the zero map. */
export function rank3(m: Mat3, tolerance = 1e-6): number {
  const rows = [row3(m, 0), row3(m, 1), row3(m, 2)].map((r) => [...r]);
  let rank = 0;
  for (let col = 0; col < 3 && rank < 3; col++) {
    let pivot = rank;
    for (let r = rank + 1; r < 3; r++) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    if (Math.abs(rows[pivot][col]) <= tolerance) continue;
    [rows[rank], rows[pivot]] = [rows[pivot], rows[rank]];
    for (let r = rank + 1; r < 3; r++) {
      const k = rows[r][col] / rows[rank][col];
      for (let c = col; c < 3; c++) rows[r][c] -= k * rows[rank][c];
    }
    rank++;
  }
  return rank;
}
