/**
 * A soft-margin support vector machine trained by sequential minimal
 * optimisation (Platt's SMO), with linear, polynomial and RBF kernels.
 * Class 0 is y = −1 and class 1 is y = +1.
 */
import type { LabelledPoint } from "../shared/data";

export const kernels = ["linear", "poly", "rbf"] as const;
export type KernelId = (typeof kernels)[number];

export interface KernelSpec {
  id: KernelId;
  /** Width parameter for poly and RBF. */
  gamma: number;
  /** Polynomial degree. */
  degree: number;
}

export function kernel(spec: KernelSpec, ax: number, ay: number, bx: number, by: number): number {
  const dot = ax * bx + ay * by;
  if (spec.id === "poly") return (spec.gamma * dot + 1) ** spec.degree;
  if (spec.id === "rbf") return Math.exp(-spec.gamma * ((ax - bx) ** 2 + (ay - by) ** 2));
  return dot;
}

export interface Svm {
  points: readonly LabelledPoint[];
  alpha: number[];
  b: number;
  spec: KernelSpec;
  C: number;
}

const label = (p: LabelledPoint) => (p.c === 1 ? 1 : -1);

/** f(x) = Σ αᵢ yᵢ K(xᵢ, x) + b; its sign is the predicted class. */
export function decision(svm: Svm, x: number, y: number): number {
  let s = svm.b;
  svm.points.forEach((p, i) => {
    if (svm.alpha[i] > 0) s += svm.alpha[i] * label(p) * kernel(svm.spec, p.x, p.y, x, y);
  });
  return s;
}

/**
 * Maximises Σ αᵢ − ½ Σᵢⱼ αᵢαⱼyᵢyⱼK(xᵢ, xⱼ) subject to 0 ≤ αᵢ ≤ C and Σ αᵢyᵢ = 0.
 * Deterministic: the second multiplier is the one with the largest |Eᵢ − Eⱼ|.
 */
export function trainSvm(points: readonly LabelledPoint[], spec: KernelSpec, C: number, tol = 1e-4, maxSweeps = 400): Svm {
  const n = points.length;
  const y = points.map(label);
  const K = points.map((p) => points.map((q) => kernel(spec, p.x, p.y, q.x, q.y)));
  const alpha = new Array<number>(n).fill(0);
  let b = 0;
  const f = (i: number) => {
    let s = b;
    for (let j = 0; j < n; j++) if (alpha[j] > 0) s += alpha[j] * y[j] * K[j][i];
    return s;
  };

  const takeStep = (i: number, j: number, Ei: number, Ej: number): boolean => {
    if (i === j) return false;
    const ai = alpha[i];
    const aj = alpha[j];
    let L: number;
    let H: number;
    if (y[i] !== y[j]) {
      L = Math.max(0, aj - ai);
      H = Math.min(C, C + aj - ai);
    } else {
      L = Math.max(0, ai + aj - C);
      H = Math.min(C, ai + aj);
    }
    if (H - L < 1e-12) return false;
    const eta = K[i][i] + K[j][j] - 2 * K[i][j];
    // Coincident points give zero curvature along this feasible pair direction.
    // The dual is linear there, so its derivative selects an endpoint.
    const derivative = y[j] * (Ei - Ej);
    let ajNew = eta > 1e-12 ? aj + derivative / eta : derivative > 1e-12 ? H : derivative < -1e-12 ? L : aj;
    ajNew = Math.min(H, Math.max(L, ajNew));
    if (Math.abs(ajNew - aj) < 1e-10 * (ajNew + aj + 1e-10)) return false;
    const aiNew = ai + y[i] * y[j] * (aj - ajNew);
    const b1 = b - Ei - y[i] * (aiNew - ai) * K[i][i] - y[j] * (ajNew - aj) * K[i][j];
    const b2 = b - Ej - y[i] * (aiNew - ai) * K[i][j] - y[j] * (ajNew - aj) * K[j][j];
    if (aiNew > 0 && aiNew < C) b = b1;
    else if (ajNew > 0 && ajNew < C) b = b2;
    else b = (b1 + b2) / 2;
    alpha[i] = aiNew;
    alpha[j] = ajNew;
    return true;
  };

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let changed = 0;
    for (let i = 0; i < n; i++) {
      const Ei = f(i) - y[i];
      const r = Ei * y[i];
      if ((r < -tol && alpha[i] < C) || (r > tol && alpha[i] > 0)) {
        const E = Array.from({ length: n }, (_, k) => f(k) - y[k]);
        const order = Array.from({ length: n }, (_, k) => k).sort((a, c) => Math.abs(Ei - E[c]) - Math.abs(Ei - E[a]) || a - c);
        for (const j of order) {
          if (takeStep(i, j, Ei, E[j])) {
            changed++;
            break;
          }
        }
      }
    }
    if (changed === 0) break;
  }
  for (let i = 0; i < n; i++) if (alpha[i] < 1e-9) alpha[i] = 0;
  return { points, alpha, b, spec, C };
}

/** Indices with αᵢ > 0: the only points that shape the boundary. */
export const supportVectors = (svm: Svm) => svm.alpha.flatMap((a, i) => (a > 1e-7 ? [i] : []));

/** For a linear kernel: w = Σ αᵢ yᵢ xᵢ. */
export function weights(svm: Svm): [number, number] {
  let wx = 0;
  let wy = 0;
  svm.points.forEach((p, i) => {
    wx += svm.alpha[i] * label(p) * p.x;
    wy += svm.alpha[i] * label(p) * p.y;
  });
  return [wx, wy];
}

/** Width of the street between f = −1 and f = +1, for a linear kernel. */
export function marginWidth(svm: Svm): number {
  const [wx, wy] = weights(svm);
  return 2 / Math.hypot(wx, wy);
}

/** Points inside the street or on the wrong side: yᵢ f(xᵢ) < 1. */
export function marginViolations(svm: Svm): number {
  return svm.points.filter((p) => label(p) * decision(svm, p.x, p.y) < 1 - 1e-3).length;
}

export const predictClass = (svm: Svm, x: number, y: number) => (decision(svm, x, y) >= 0 ? 1 : 0);

export const marginFixture = (extra: number): LabelledPoint[] => [
  { x: -2, y: -1, c: 0 }, { x: -2, y: 1, c: 0 },
  { x: 2, y: -1, c: 1 }, { x: 2, y: 1, c: 1 }, { x: extra, y: 0, c: 1 },
];

export function projectContacts(points: readonly LabelledPoint[], angle: number) {
  const radians = angle / 180 * Math.PI;
  const normal = [Math.cos(radians), Math.sin(radians)] as const;
  const projected = points.map(p => normal[0] * p.x + normal[1] * p.y);
  const lower = Math.max(...projected.filter((_, i) => points[i].c === 0));
  const upper = Math.min(...projected.filter((_, i) => points[i].c === 1));
  return { normal, projected, lower, upper, gap: upper - lower, center: (lower + upper) / 2 };
}

/**
 * Both class hulls have contact locations at y=0, so their nearest distance
 * equals the horizontal gap. At extra ≤ −2 the hulls intersect at (−2,0).
 */
export function fixtureHardFit(extra: number) {
  const upper = Math.min(2, extra);
  const gap = upper + 2;
  if (gap <= 0) return null;
  const wx = 2 / gap;
  return { wx, wy: 0, b: -wx * (upper - 2) / 2, gap };
}

export function signedMargin(label: number, score: number) {
  const margin = (label === 1 ? 1 : -1) * score;
  return { margin, slack: Math.max(0, 1 - margin), prediction: Number(score >= 0) };
}
