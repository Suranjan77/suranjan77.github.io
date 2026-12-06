/**
 * 2D constellations for "matrices as transformations" on the optical bench.
 * Each dataset is pure, seeded, and balanced between two classes (0 = cyan,
 * 1 = coral). A single readout neuron sees only the 1D shadow along x′.
 */
import { apply, type Mat2 } from "@/viz/kit/math/mat2";
import { createRng } from "@/viz/kit/math/rng";
import type { Vec2 } from "@/viz/kit/math/vec";

export type DatasetId = "bands" | "letterF" | "coreRing";

export interface Dataset {
  id: DatasetId;
  points: readonly Vec2[];
  /** 0 (accent / cyan) or 1 (counter / coral) per star. */
  labels: readonly (0 | 1)[];
}

export const PER_CLASS = 600;

/** Normal across the two slanted bands: at A = I their x′ shadows overlap heavily. */
export const BAND_NORMAL: Vec2 = (() => {
  const nx = 0.36;
  const ny = 0.933;
  const len = Math.hypot(nx, ny);
  return [nx / len, ny / len];
})();

/** Two parallel slanted bands of stars that a rotation/shear can separate along x′. */
export function bands(perClass = PER_CLASS, seed = 31): Dataset {
  const rng = createRng(seed);
  const [nx, ny] = BAND_NORMAL;
  const tx = -ny;
  const ty = nx;
  const points: Vec2[] = [];
  const labels: (0 | 1)[] = [];
  for (const label of [0, 1] as const) {
    const offset = label === 0 ? 0.38 : -0.38;
    for (let i = 0; i < perClass; i++) {
      const along = (rng.next() * 2 - 1) * 1.05;
      const across = offset + (rng.next() * 2 - 1) * 0.14;
      points.push([along * tx + across * nx, along * ty + across * ny]);
      labels.push(label);
    }
  }
  return { id: "bands", points, labels };
}

/**
 * An asymmetric two-colour block letter F (cyan stem, coral top & middle arms).
 * Uniformly filled so area brightness is exact 1/|det A|, and det A < 0 mirrors
 * it cleanly into ꟻ.
 */
export function letterF(perClass = PER_CLASS, seed = 33): Dataset {
  const rng = createRng(seed);
  const points: Vec2[] = [];
  const labels: (0 | 1)[] = [];
  // Stem: [-0.55, -0.25] × [-0.85, 0.85]
  for (let i = 0; i < perClass; i++) {
    points.push([-0.55 + rng.next() * 0.3, -0.85 + rng.next() * 1.7]);
    labels.push(0);
  }
  // Top arm [-0.25, 0.65] × [0.55, 0.85] (area 0.27), middle arm [-0.25, 0.40] × [-0.05, 0.25] (area 0.195)
  const topShare = 0.27 / (0.27 + 0.195);
  for (let i = 0; i < perClass; i++) {
    if (rng.next() < topShare) {
      points.push([-0.25 + rng.next() * 0.9, 0.55 + rng.next() * 0.3]);
    } else {
      points.push([-0.25 + rng.next() * 0.65, -0.05 + rng.next() * 0.3]);
    }
    labels.push(1);
  }
  return { id: "letterF", points, labels };
}

/**
 * A 2D cyan core inside a coral ring: whatever 2×2 matrix A reshapes the plane,
 * the core's 1D shadow always lands inside the ring's (stubborn white centre).
 */
export function coreRing(perClass = PER_CLASS, seed = 32): Dataset {
  const rng = createRng(seed);
  const points: Vec2[] = [];
  const labels: (0 | 1)[] = [];
  for (let i = 0; i < perClass; i++) {
    const angle = rng.next() * Math.PI * 2;
    const r = 0.46 * Math.sqrt(rng.next());
    points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    labels.push(0);
  }
  for (let i = 0; i < perClass; i++) {
    const angle = rng.next() * Math.PI * 2;
    const r = Math.sqrt(0.88 * 0.88 + rng.next() * (1.08 * 1.08 - 0.88 * 0.88));
    points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
    labels.push(1);
  }
  return { id: "coreRing", points, labels };
}

export interface Readout {
  /** Fraction the neuron gets right, with whichever sign suits it best. */
  accuracy: number;
  /** +1 if class 1 is read as x′ > 0, −1 if as x′ < 0. */
  polarity: 1 | -1;
}

/** How well a 1D readout neuron (reading only the sign of x′) classifies data after A. */
export function readout(m: Mat2, data: Dataset): Readout {
  let agree = 0;
  for (let i = 0; i < data.points.length; i++) {
    const [x] = apply(m, data.points[i]);
    if ((x > 0 ? 1 : 0) === data.labels[i]) agree++;
  }
  const n = data.points.length || 1;
  return agree >= n - agree ? { accuracy: agree / n, polarity: 1 } : { accuracy: (n - agree) / n, polarity: -1 };
}

/** Binned 1D shadow energy along x′ ∈ [xMin, xMax] for the neuron shadow strip. */
export function shadowHistogram(
  m: Mat2,
  data: Dataset,
  bins: number,
  xMin: number,
  xMax: number,
): { cyan: Float32Array; coral: Float32Array } {
  const cyan = new Float32Array(bins);
  const coral = new Float32Array(bins);
  const span = xMax - xMin;
  for (let i = 0; i < data.points.length; i++) {
    const [x] = apply(m, data.points[i]);
    const b = Math.floor(((x - xMin) / span) * bins);
    if (b < 0 || b >= bins) continue;
    if (data.labels[i] === 0) cyan[b]++;
    else coral[b]++;
  }
  return { cyan, coral };
}
