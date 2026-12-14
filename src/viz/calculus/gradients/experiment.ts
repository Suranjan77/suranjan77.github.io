export type SurfaceId = "bowl" | "saddle";

export type GradientInputs = {
  surface: SurfaceId;
  x: number;
  y: number;
  angle: number; // degrees in [0, 360)
  showGradient: boolean;
};

export type GradientEvaluation = {
  height: number;
  fx: number;
  fy: number;
  gradNorm: number;
  steepestAngle: number | null;
  levelAngle: number | null;
  ux: number;
  uy: number;
  eastContribution: number;
  northContribution: number;
  directionalSlope: number;
  secondDerivative: number;
};

export const DOMAIN = { min: -3.8, max: 3.8 } as const;
export const PIN_LIMIT = 2.2;
export const SLICE_HALF_SPAN = 1.2;

export const defaultInputs: GradientInputs = {
  surface: "bowl",
  x: 1,
  y: 1,
  angle: 0,
  showGradient: false,
};

export function clampPin(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(PIN_LIMIT, Math.max(-PIN_LIMIT, Math.round(v * 100) / 100));
}

export function normalizeAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const wrapped = ((deg % 360) + 360) % 360;
  const rounded = Math.round(wrapped * 1e12) / 1e12;
  return rounded >= 360 ? 0 : rounded;
}

/** Unit direction vector for angle in degrees, with exact cardinal trig values. */
export function unitDirection(angleDeg: number): readonly [number, number] {
  const a = normalizeAngle(angleDeg);
  if (a === 0) return [1, 0];
  if (a === 90) return [0, 1];
  if (a === 180) return [-1, 0];
  if (a === 270) return [0, -1];
  const rad = (a * Math.PI) / 180;
  return [Math.cos(rad), Math.sin(rad)];
}

export function surfaceValue(surface: SurfaceId, x: number, y: number): number {
  return surface === "bowl" ? x * x + 2 * y * y : x * x - y * y;
}

export function surfaceGradient(surface: SurfaceId, x: number, y: number): readonly [number, number] {
  return surface === "bowl" ? [2 * x, 4 * y] : [2 * x, -2 * y];
}

/** Exact second directional derivative d²/dt² f(p + t·u) for our quadratic surfaces. */
export function surfaceSecondDirectional(surface: SurfaceId, ux: number, uy: number): number {
  return surface === "bowl" ? 2 * ux * ux + 4 * uy * uy : 2 * ux * ux - 2 * uy * uy;
}

export function evaluate(inputs: GradientInputs): GradientEvaluation {
  const x = clampPin(inputs.x);
  const y = clampPin(inputs.y);
  const [fx, fy] = surfaceGradient(inputs.surface, x, y);
  const gradNorm = Math.hypot(fx, fy);
  const [ux, uy] = unitDirection(inputs.angle);
  const eastContribution = fx * ux;
  const northContribution = fy * uy;
  const sum = eastContribution + northContribution;
  const directionalSlope = Math.abs(sum) < 1e-13 ? 0 : sum;
  const steepestAngle = gradNorm < 1e-12 ? null : normalizeAngle((Math.atan2(fy, fx) * 180) / Math.PI);
  // Pick the contour-tangent direction rotated -90° from ∇f (so at (1,1) on bowl, ∇f=(2,4) → (4,-2)/√20 = (2,-1)/√5).
  const levelAngle = gradNorm < 1e-12 ? null : normalizeAngle((Math.atan2(-fx, fy) * 180) / Math.PI);

  return {
    height: surfaceValue(inputs.surface, x, y),
    fx,
    fy,
    gradNorm,
    steepestAngle,
    levelAngle,
    ux,
    uy,
    eastContribution,
    northContribution,
    directionalSlope,
    secondDerivative: surfaceSecondDirectional(inputs.surface, ux, uy),
  };
}

/** Sample the exact height profile f(p + t·u) over [-span, span]. */
export function sampleProfile(
  inputs: GradientInputs,
  samples = 81,
  span = SLICE_HALF_SPAN,
): Array<{ t: number; z: number; tangent: number }> {
  const ev = evaluate(inputs);
  const x = clampPin(inputs.x);
  const y = clampPin(inputs.y);
  const out: Array<{ t: number; z: number; tangent: number }> = [];
  for (let i = 0; i < samples; i++) {
    const t = -span + (2 * span * i) / (samples - 1);
    const z = surfaceValue(inputs.surface, x + t * ev.ux, y + t * ev.uy);
    const tangent = ev.height + ev.directionalSlope * t;
    out.push({ t, z, tangent });
  }
  return out;
}

export type ContourCurve = {
  level: number;
  points: Array<readonly [number, number]>;
};

/** Generate exact analytic contour curves clipped smoothly to the isotropic domain. */
export function buildContours(surface: SurfaceId, activeLevel: number): {
  background: ContourCurve[];
  active: ContourCurve[];
} {
  const levels =
    surface === "bowl"
      ? [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 15]
      : [-4, -3, -2, -1, -0.5, 0, 0.5, 1, 2, 3, 4];

  const background: ContourCurve[] = [];
  for (const c of levels) {
    background.push(...curvesForLevel(surface, c));
  }
  const active = curvesForLevel(surface, activeLevel);
  return { background, active };
}

function curvesForLevel(surface: SurfaceId, c: number): ContourCurve[] {
  const { min, max } = DOMAIN;
  if (surface === "bowl") {
    if (c <= 1e-6) return [];
    const rx = Math.sqrt(c);
    const ry = Math.sqrt(c / 2);
    const steps = 96;
    const pts: Array<readonly [number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const a = (2 * Math.PI * i) / steps;
      pts.push([rx * Math.cos(a), ry * Math.sin(a)]);
    }
    return [{ level: c, points: pts }];
  }

  // Saddle: x² - y² = c
  if (Math.abs(c) < 1e-6) {
    return [
      { level: 0, points: [[min, min], [max, max]] },
      { level: 0, points: [[min, max], [max, min]] },
    ];
  }
  const curves: ContourCurve[] = [];
  const steps = 48;
  if (c > 0) {
    for (const sign of [-1, 1] as const) {
      const pts: Array<readonly [number, number]> = [];
      for (let i = 0; i <= steps; i++) {
        const y = min + ((max - min) * i) / steps;
        const x = sign * Math.sqrt(c + y * y);
        pts.push([x, y]);
      }
      curves.push({ level: c, points: pts });
    }
  } else {
    const absC = -c;
    for (const sign of [-1, 1] as const) {
      const pts: Array<readonly [number, number]> = [];
      for (let i = 0; i <= steps; i++) {
        const x = min + ((max - min) * i) / steps;
        const y = sign * Math.sqrt(absC + x * x);
        pts.push([x, y]);
      }
      curves.push({ level: c, points: pts });
    }
  }
  return curves;
}

export function formatSigned(value: number, digits = 2): string {
  const clean = Math.abs(value) < 1e-13 ? 0 : value;
  if (clean && Math.abs(clean) < 0.005) return (clean < 0 ? "−" : "+") + Math.abs(clean).toPrecision(2);
  const abs = Math.abs(clean).toFixed(digits).replace(/\.?0+$/, "");
  if (clean === 0) return "0";
  return clean < 0 ? `−${abs}` : `+${abs}`;
}

export function formatNum(value: number, digits = 2): string {
  const clean = Math.abs(value) < 1e-13 ? 0 : value;
  if (clean && Math.abs(clean) < 0.005) return clean.toPrecision(2).replace("-", "−");
  const abs = Math.abs(clean).toFixed(digits).replace(/\.?0+$/, "");
  return clean < 0 ? `−${abs}` : abs;
}

export function describeSlice(inputs: GradientInputs, ev: GradientEvaluation): string {
  if (ev.gradNorm < 1e-6) {
    if (inputs.surface === "bowl") {
      return "At (0, 0) the gradient is (0, 0): every first derivative vanishes, while every slice still curves upward from the minimum.";
    }
    return "At (0, 0) the gradient is (0, 0): every first derivative vanishes, yet east/west curves upward and north/south curves downward — a saddle, not a minimum.";
  }

  if (ev.directionalSlope === 0) {
    const curveNote =
      ev.secondDerivative > 0.05
        ? "even though the slice still curves upward."
        : ev.secondDerivative < -0.05
          ? "even though the slice curves downward."
          : "along this level direction.";
    if (Math.abs(ev.eastContribution) > 1e-13 && Math.abs(ev.northContribution) > 1e-13) {
      return `The east (${formatSigned(ev.eastContribution)}) and north (${formatSigned(ev.northContribution)}) contributions cancel to zero, ${curveNote}`;
    }
    return `This cut is flat at the pin (slope 0), ${curveNote}`;
  }

  if (ev.steepestAngle !== null) {
    const diff = Math.abs(((inputs.angle - ev.steepestAngle + 540) % 360) - 180);
    if (diff < 1e-10) {
      return `Aligned with ∇f = (${formatNum(ev.fx)}, ${formatNum(ev.fy)}): both projected rises add together to reach the maximum slope ${formatNum(ev.gradNorm)}.`;
    }
    if (Math.abs(diff - 180) < 1e-10) {
      return `Opposite ∇f: this is the steepest descent direction, with slope ${formatSigned(ev.directionalSlope)}.`;
    }
  }

  if (ev.directionalSlope > 0) {
    return `Stepping along this cut rises at rate ${formatSigned(ev.directionalSlope)}: east contributes ${formatSigned(ev.eastContribution)} and north contributes ${formatSigned(ev.northContribution)}.`;
  }
  return `Stepping along this cut falls at rate ${formatSigned(ev.directionalSlope)}: east contributes ${formatSigned(ev.eastContribution)} and north contributes ${formatSigned(ev.northContribution)}.`;
}

function validFloat(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

export function readInputs(search: string): GradientInputs {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const step = params.get("step");

  let base: GradientInputs = { ...defaultInputs };
  if (step === "2") {
    base = { surface: "bowl", x: 1, y: 1, angle: normalizeAngle(Math.atan2(4, 2) * 180 / Math.PI), showGradient: true };
  } else if (step === "3") {
    base = { surface: "bowl", x: 1, y: 1, angle: normalizeAngle(Math.atan2(-2, 4) * 180 / Math.PI), showGradient: true };
  } else if (step === "4") {
    base = { surface: "bowl", x: 1, y: 1, angle: 30, showGradient: true };
  } else if (step === "5") {
    base = { surface: "saddle", x: 0, y: 0, angle: 0, showGradient: true };
  }

  const rawSurface = params.get("surface");
  const surface: SurfaceId =
    rawSurface === "saddle" ? "saddle" : rawSurface === "bowl" ? "bowl" : base.surface;
  const x = validFloat(params.get("x"));
  const y = validFloat(params.get("y"));
  const angle = validFloat(params.get("angle"));
  const gradParam = params.get("grad");

  return {
    surface,
    x: x !== undefined ? clampPin(x) : base.x,
    y: y !== undefined ? clampPin(y) : base.y,
    angle: angle !== undefined ? normalizeAngle(angle) : base.angle,
    showGradient: gradParam === "1" ? true : gradParam === "0" ? false : base.showGradient,
  };
}

export function writeInputs(params: URLSearchParams, inputs: GradientInputs): void {
  params.delete("step");
  params.set("surface", inputs.surface);
  params.set("x", String(clampPin(inputs.x)));
  params.set("y", String(clampPin(inputs.y)));
  params.set("angle", String(normalizeAngle(inputs.angle)));
  if (inputs.showGradient) params.set("grad", "1");
  else params.delete("grad");
}
