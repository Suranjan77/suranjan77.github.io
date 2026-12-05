/**
 * The data a layer reshapes, in three dimensions. A 3×3 matrix A is a layer
 * without its bias or nonlinearity; after it, a single readout neuron looks
 * only at the first coordinate x′ of each point and calls it one class or the
 * other by its sign: a flat wall at x′ = 0 splits the output space. Whether A
 * can make that neuron right depends on the data.
 *
 * Pure and seeded.
 */
import { apply3, type Mat3, type Vec3 } from "@/viz/kit/math/mat3";
import { createRng } from "@/viz/kit/math/rng";

export type DatasetId = "slabs" | "shells";

export interface Dataset {
  id: DatasetId;
  points: readonly Vec3[];
  /** 0 or 1 per point. */
  labels: readonly (0 | 1)[];
}

export const PER_CLASS = 260;

const normalise = (v: Vec3): Vec3 => {
  const n = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / n, v[1] / n, v[2] / n];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The direction straight across the slabs: a neuron reading x′ = n · x splits them cleanly. */
export const SLAB_NORMAL: Vec3 = normalise([-0.6, 1, 0.8]);

/**
 * Two wide, thin, parallel slabs on a slant. Read straight off the x axis they
 * overlap almost completely; across their normal they are cleanly apart, so
 * some matrix makes them separable by the sign of x′.
 */
export function slabs(perClass = PER_CLASS, seed = 31): Dataset {
  const rng = createRng(seed);
  const n = SLAB_NORMAL;
  const u = normalise(cross(n, [0, 0, 1]));
  const w = cross(n, u);
  const clamp = (v: number) => Math.max(-1.5, Math.min(1.5, v));
  const points: Vec3[] = [];
  const labels: (0 | 1)[] = [];
  for (const label of [0, 1] as const) {
    const offset = label === 0 ? 0.55 : -0.55;
    for (let i = 0; i < perClass; i++) {
      const a = clamp(rng.normal(0, 0.62));
      const b = clamp(rng.normal(0, 0.62));
      const c = offset + rng.normal(0, 0.08);
      points.push([a * u[0] + b * w[0] + c * n[0], a * u[1] + b * w[1] + c * n[1], a * u[2] + b * w[2] + c * n[2]]);
      labels.push(label);
    }
  }
  return { id: "slabs", points, labels };
}

/** A ball inside a shell: no wall through the origin, before or after any matrix, splits them. */
export function shells(perClass = PER_CLASS, seed = 32): Dataset {
  const rng = createRng(seed);
  const points: Vec3[] = [];
  const labels: (0 | 1)[] = [];
  const direction = (): Vec3 => normalise([rng.normal(0, 1), rng.normal(0, 1), rng.normal(0, 1)]);
  for (const label of [0, 1] as const) {
    for (let i = 0; i < perClass; i++) {
      const d = direction();
      const r = label === 0 ? 0.62 * Math.cbrt(rng.next()) : 1.35 + rng.normal(0, 0.07);
      points.push([d[0] * r, d[1] * r, d[2] * r]);
      labels.push(label);
    }
  }
  return { id: "shells", points, labels };
}

export interface Readout {
  /** Fraction the neuron gets right, with whichever sign convention suits it best. */
  accuracy: number;
  /** +1 if class 1 is read as x′ > 0, −1 if as x′ < 0. */
  polarity: 1 | -1;
}

/** How well a neuron reading only the sign of x′ classifies the data after A. */
export function readout(m: Mat3, data: Dataset): Readout {
  let agree = 0;
  for (let i = 0; i < data.points.length; i++) {
    const [x] = apply3(m, data.points[i]);
    if ((x > 0 ? 1 : 0) === data.labels[i]) agree++;
  }
  const n = data.points.length || 1;
  return agree >= n - agree ? { accuracy: agree / n, polarity: 1 } : { accuracy: (n - agree) / n, polarity: -1 };
}

/** Whether point i is on the correct side of x′ = 0 for the given polarity. */
export function correct(m: Mat3, data: Dataset, i: number, polarity: 1 | -1): boolean {
  const [x] = apply3(m, data.points[i]);
  const said = polarity * x > 0 ? 1 : 0;
  return said === data.labels[i];
}
