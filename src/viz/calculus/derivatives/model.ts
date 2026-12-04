/**
 * Derivatives as limits of secant slopes, on a few functions that matter in
 * machine learning. Every function carries its exact derivative so the
 * secant can be compared with the truth.
 */
export type CurveId = "cubic" | "wave" | "sigmoid" | "relu";

export interface Curve {
  id: CurveId;
  label: string;
  f(x: number): number;
  df(x: number): number;
  /** Visible window. */
  x: [number, number];
  y: [number, number];
  /** Where df is undefined (a kink), if anywhere. */
  kink?: number;
}

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export const curves: Record<CurveId, Curve> = {
  cubic: {
    id: "cubic",
    label: "Cubic",
    f: (x) => 0.25 * x ** 3 - x,
    df: (x) => 0.75 * x * x - 1,
    x: [-3, 3],
    y: [-3, 3],
  },
  wave: {
    id: "wave",
    label: "Wave",
    f: (x) => Math.sin(1.3 * x) + 0.2 * x,
    df: (x) => 1.3 * Math.cos(1.3 * x) + 0.2,
    x: [-3, 3],
    y: [-2, 2],
  },
  sigmoid: {
    id: "sigmoid",
    label: "Sigmoid",
    f: (x) => sigmoid(1.5 * x),
    df: (x) => 1.5 * sigmoid(1.5 * x) * (1 - sigmoid(1.5 * x)),
    x: [-4, 4],
    y: [-0.25, 1.25],
  },
  relu: {
    id: "relu",
    label: "ReLU",
    f: (x) => Math.max(0, x),
    df: (x) => (x > 0 ? 1 : 0),
    x: [-3, 3],
    y: [-1, 3],
    kink: 0,
  },
};

export const curveIds = Object.keys(curves) as CurveId[];

/** Forward-difference slope (f(x + h) − f(x)) / h. */
export function secantSlope(c: Curve, x: number, h: number): number {
  return (c.f(x + h) - c.f(x)) / h;
}

/** Central-difference slope, the better finite-difference estimate. */
export function centralSlope(c: Curve, x: number, h: number): number {
  return (c.f(x + h) - c.f(x - h)) / (2 * h);
}

/** How far the secant slope is from the true derivative. */
export function secantError(c: Curve, x: number, h: number): number {
  return Math.abs(secantSlope(c, x, h) - c.df(x));
}

/** Left and right limits of the secant slope; they differ at a kink. */
export function oneSidedSlopes(c: Curve, x: number, h = 1e-6): { left: number; right: number } {
  return { left: (c.f(x) - c.f(x - h)) / h, right: (c.f(x + h) - c.f(x)) / h };
}

/** Points (x, f′(x)) traced across the window. */
export function derivativeCurve(c: Curve, samples = 241): [number, number][] {
  return Array.from({ length: samples }, (_, i) => {
    const x = c.x[0] + ((c.x[1] - c.x[0]) * i) / (samples - 1);
    return [x, c.df(x)];
  });
}

/** The tangent line at x as two endpoints spanning the window. */
export function tangentLine(c: Curve, x: number): [[number, number], [number, number]] {
  const m = c.df(x);
  const y0 = c.f(x);
  return [
    [c.x[0], y0 + m * (c.x[0] - x)],
    [c.x[1], y0 + m * (c.x[1] - x)],
  ];
}

/** Maps a slider value in [0, 1] to h on a log scale from 2 down to 0.001. */
export function hFromSlider(t: number): number {
  return 2 * Math.pow(0.0005, t);
}
