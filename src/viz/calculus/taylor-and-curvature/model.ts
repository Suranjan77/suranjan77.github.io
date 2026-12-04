/**
 * Taylor approximations of orders 0–2, and why the second-order term sets
 * the largest safe gradient-descent step: on a quadratic with curvature λ,
 * a step of size η multiplies the distance to the minimum by (1 − ηλ).
 */
export type FnId = "bumpy" | "cosine" | "quadratic";

export interface Fn1 {
  id: FnId;
  label: string;
  f(x: number): number;
  d1(x: number): number;
  d2(x: number): number;
  y: [number, number];
}

export function makeFns(lambda: number): Record<FnId, Fn1> {
  return {
    bumpy: {
      id: "bumpy",
      label: "Bumpy",
      f: (x) => 0.1 * x ** 4 - 0.6 * x * x + 0.3 * x + 1,
      d1: (x) => 0.4 * x ** 3 - 1.2 * x + 0.3,
      d2: (x) => 1.2 * x * x - 1.2,
      y: [-0.5, 3.5],
    },
    cosine: {
      id: "cosine",
      label: "Cosine bowl",
      f: (x) => Math.cos(1.5 * x) + 0.15 * x * x,
      d1: (x) => -1.5 * Math.sin(1.5 * x) + 0.3 * x,
      d2: (x) => -2.25 * Math.cos(1.5 * x) + 0.3,
      y: [-1.5, 2.5],
    },
    quadratic: {
      id: "quadratic",
      label: "Quadratic",
      f: (x) => 0.5 * lambda * x * x,
      d1: (x) => lambda * x,
      d2: () => lambda,
      y: [-0.5, 4.5],
    },
  };
}

export const fnIds: FnId[] = ["bumpy", "cosine", "quadratic"];

/** The order-n Taylor polynomial of f around a (n = 0, 1 or 2). */
export function taylor(fn: Fn1, a: number, order: 0 | 1 | 2): (x: number) => number {
  const f0 = fn.f(a);
  const f1 = fn.d1(a);
  const f2 = fn.d2(a);
  return (x) => {
    const d = x - a;
    return f0 + (order >= 1 ? f1 * d : 0) + (order >= 2 ? 0.5 * f2 * d * d : 0);
  };
}

/** Gradient-descent iterates x₀, x₁, … (stops early once they blow up). */
export function descend(fn: Fn1, x0: number, eta: number, steps: number): number[] {
  const xs = [x0];
  let x = x0;
  for (let k = 0; k < steps; k++) {
    x = x - eta * fn.d1(x);
    xs.push(x);
    if (!Number.isFinite(x) || Math.abs(x) > 1e6) break;
  }
  return xs;
}

/** Per-step factor on the distance to a quadratic's minimum. */
export const contraction = (eta: number, lambda: number) => 1 - eta * lambda;

/** Largest stable learning rate for curvature λ. */
export const etaLimit = (lambda: number) => 2 / lambda;

export type Regime = "slow" | "fast" | "oscillating" | "diverging";

/** How descent behaves on a quadratic with curvature λ at learning rate η. */
export function regime(eta: number, lambda: number): Regime {
  const c = contraction(eta, lambda);
  if (Math.abs(c) >= 1) return "diverging";
  if (c < 0) return "oscillating";
  return c < 0.5 ? "fast" : "slow";
}
