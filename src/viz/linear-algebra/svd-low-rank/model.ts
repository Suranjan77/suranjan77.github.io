import { lerpMat, mul, rotation, scaling, svd2, type Mat2 } from "@/viz/kit/math/mat2";

/** The six stations of the pull: I turn, II stretch, III turn again, IV rank one, V a few layers, VI enough. */
export const STATIONS = 6;

/* ------------------------------------------------------------------ */
/* Geometry: A = U Σ Vᵀ as three moves.                                */
/* ------------------------------------------------------------------ */

export interface Stages {
  /** Angle of v₁ (V is a proper rotation by this angle). */
  thetaV: number;
  sigma: [number, number];
  /** U as a matrix (a rotation, or a reflection when det A < 0). */
  u: Mat2;
  thetaU: number;
  uIsRotation: boolean;
}

export function stagesOf(a: Mat2): Stages {
  const s = svd2(a);
  const [v1, v2] = s.v;
  const u1 = s.u[0];
  let u2 = s.u[1];
  // Make V a rotation: flipping v₂ and u₂ together leaves A unchanged.
  if (v1[0] * v2[1] - v1[1] * v2[0] < 0) u2 = [-u2[0], -u2[1]];
  // At rank one u₂ is arbitrary, so choose the orientation that keeps U a rotation.
  if (s.sigma[1] < 1e-9) u2 = [-u1[1], u1[0]];
  const u: Mat2 = [u1[0], u2[0], u1[1], u2[1]];
  return {
    thetaV: Math.atan2(v1[1], v1[0]),
    sigma: s.sigma,
    u,
    thetaU: Math.atan2(u1[1], u1[0]),
    uIsRotation: u1[0] * u2[1] - u1[1] * u2[0] > 0,
  };
}

/**
 * The map after stage s ∈ [0, 3]: 0 is the identity, 1 is Vᵀ (rotate the
 * right singular vectors onto the axes), 2 is ΣVᵀ (stretch along the axes),
 * 3 is UΣVᵀ = A (rotate into place).
 */
export function mapAtStage(st: Stages, s: number): Mat2 {
  const t1 = Math.max(0, Math.min(1, s));
  const t2 = Math.max(0, Math.min(1, s - 1));
  const t3 = Math.max(0, Math.min(1, s - 2));
  const vt = rotation(-st.thetaV * t1);
  if (s <= 1) return vt;
  const sigma = scaling(1 + (st.sigma[0] - 1) * t2, 1 + (st.sigma[1] - 1) * t2);
  const svt = mul(sigma, vt);
  if (s <= 2) return svt;
  const u = st.uIsRotation ? rotation(st.thetaU * t3) : lerpMat([1, 0, 0, 1], st.u, t3);
  return mul(u, svt);
}

/* ------------------------------------------------------------------ */
/* Images: a full SVD by one-sided Jacobi.                             */
/* ------------------------------------------------------------------ */

export interface Image {
  rows: number;
  cols: number;
  /** Row-major intensities in [0, 1]. */
  data: Float64Array;
}

/**
 * A church front, drawn procedurally in values 0..1 (1 = ink): a rectangular
 * wall under a gable, a rectangular door beneath a round-headed arch, a round
 * rose window, two small round side windows, and a few horizontal courses of
 * stone. Rectangles are low rank, so the wall and the door survive a single
 * layer; the arch and the round windows need many components.
 *
 * Coordinates are cells, so a circle here is round on the grid, and every
 * constant is a fraction of `rows` or `cols`, so any size draws the same front.
 */
export function facade(rows = 48, cols = 64): Image {
  const data = new Float64Array(rows * cols);
  const PAPER = 0.1;
  const STONE = 0.5;
  const COURSE = STONE * 0.64;
  const MOULDING = Math.min(1, STONE + 0.14);
  const GLASS = 0.9;

  const half = cols * 0.42;
  const eaves = -rows * 0.17;
  const gableRise = rows * 0.25;
  const doorHalf = cols * 0.094;
  const doorTop = rows * 0.21;
  const archOuter = doorHalf * 1.67;
  const roseR = Math.min(cols, rows) * 0.104;
  const roseY = eaves - gableRise * 0.5;
  const sideR = Math.min(cols, rows) * 0.073;
  const sideY = rows * 0.04;
  const sideX = cols * 0.25;
  const courses = new Set([Math.round(rows * 0.48), Math.round(rows * 0.6), Math.round(rows * 0.77)]);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = c + 0.5 - cols / 2;
      const py = r + 0.5 - rows / 2;
      let v = PAPER;
      // Wall: a rectangle from the ground up to the eaves.
      if (Math.abs(px) < half && py > eaves) v = STONE;
      // Gable: a triangle above the eaves, apex at the centre.
      if (py <= eaves && py > eaves - gableRise && Math.abs(px) < (half * (eaves - py)) / gableRise) v = STONE;
      // Courses of stone: one row of thinner stone across the wall.
      if (courses.has(r) && Math.abs(px) < half && py > eaves) v = COURSE;
      // Round-headed arch: a moulding band over the door's head.
      const arch = Math.hypot(px, py - doorTop);
      if (py <= doorTop && arch > doorHalf && arch < archOuter) v = MOULDING;
      // Door: a rectangle under the arch.
      if (Math.abs(px) < doorHalf && py > doorTop) v = GLASS;
      // Rose window: a round window in the gable.
      if (Math.hypot(px, py - roseY) < roseR) v = GLASS;
      // Two small round side windows.
      if (Math.hypot(px + sideX, py - sideY) < sideR || Math.hypot(px - sideX, py - sideY) < sideR) v = GLASS;
      data[r * cols + c] = v;
    }
  }
  return { rows, cols, data };
}

export interface Svd {
  rows: number;
  cols: number;
  /** σ₁ ≥ σ₂ ≥ … ≥ 0, length min(rows, cols). */
  sigma: Float64Array;
  /** Left singular vectors: u[k] has length rows. */
  u: Float64Array[];
  /** Right singular vectors: v[k] has length cols. */
  v: Float64Array[];
}

/**
 * One-sided Jacobi (Hestenes): rotate pairs of columns of A·V until they are
 * mutually orthogonal. Then σₖ is the length of column k, uₖ its direction,
 * and V the accumulated rotations. Accurate and simple; fine for small images.
 */
export function svd(image: Image, sweeps = 30, tolerance = 1e-12): Svd {
  const { rows: m, cols: n } = image;
  // Work on columns: w[j] is column j of A·V.
  const w = Array.from({ length: n }, (_, j) => {
    const col = new Float64Array(m);
    for (let i = 0; i < m; i++) col[i] = image.data[i * n + j];
    return col;
  });
  const vm = Array.from({ length: n }, (_, j) => {
    const col = new Float64Array(n);
    col[j] = 1;
    return col;
  });

  for (let sweep = 0; sweep < sweeps; sweep++) {
    let rotated = false;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const wp = w[p];
        const wq = w[q];
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let i = 0; i < m; i++) {
          alpha += wp[i] * wp[i];
          beta += wq[i] * wq[i];
          gamma += wp[i] * wq[i];
        }
        if (Math.abs(gamma) <= tolerance * Math.sqrt(alpha * beta) || gamma === 0) continue;
        rotated = true;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let i = 0; i < m; i++) {
          const a = wp[i];
          const b = wq[i];
          wp[i] = c * a - s * b;
          wq[i] = s * a + c * b;
        }
        const vp = vm[p];
        const vq = vm[q];
        for (let i = 0; i < n; i++) {
          const a = vp[i];
          const b = vq[i];
          vp[i] = c * a - s * b;
          vq[i] = s * a + c * b;
        }
      }
    }
    if (!rotated) break;
  }

  const order = w
    .map((col, j) => ({ j, norm: Math.sqrt(col.reduce((acc, x) => acc + x * x, 0)) }))
    .sort((a, b) => b.norm - a.norm)
    .slice(0, Math.min(m, n));
  return {
    rows: m,
    cols: n,
    sigma: Float64Array.from(order.map((o) => o.norm)),
    u: order.map(({ j, norm }) => w[j].map((x) => (norm > 0 ? x / norm : 0))),
    v: order.map(({ j }) => vm[j]),
  };
}

/** σₖ uₖ vₖᵀ added for k < rank, into `out` (row-major). */
export function reconstruct(s: Svd, rank: number, out = new Float64Array(s.rows * s.cols)): Float64Array {
  out.fill(0);
  for (let k = 0; k < Math.min(rank, s.sigma.length); k++) addLayer(s, k, out, 1);
  return out;
}

/** Adds weight · σₖ uₖ vₖᵀ into `out`. */
export function addLayer(s: Svd, k: number, out: Float64Array, weight = 1): Float64Array {
  const { rows, cols } = s;
  const sigma = s.sigma[k] * weight;
  const u = s.u[k];
  const v = s.v[k];
  for (let i = 0; i < rows; i++) {
    const ui = sigma * u[i];
    const row = i * cols;
    for (let j = 0; j < cols; j++) out[row + j] += ui * v[j];
  }
  return out;
}

/** ‖A − A_k‖_F by Eckart–Young: the root of the discarded σ². */
export function truncationError(s: Svd, rank: number): number {
  let total = 0;
  for (let k = rank; k < s.sigma.length; k++) total += s.sigma[k] * s.sigma[k];
  return Math.sqrt(total);
}

/** Share of ‖A‖²_F (the "energy") kept by the first `rank` components. */
export function energyKept(s: Svd, rank: number): number {
  let kept = 0;
  let total = 0;
  s.sigma.forEach((v, k) => {
    total += v * v;
    if (k < rank) kept += v * v;
  });
  return total === 0 ? 1 : kept / total;
}

/** Numbers stored for a rank-k factorisation versus the full matrix. */
export function storage(rows: number, cols: number, rank: number) {
  return { factored: rank * (rows + cols + 1), full: rows * cols };
}
