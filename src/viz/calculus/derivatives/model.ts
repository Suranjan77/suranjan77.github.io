/**
 * Derivatives — "The road over the pass".
 *
 * Two road profiles over chainage 150..1650 (math x in [-2.5, 2.5], centred at chainage 900):
 *  - "pass":   a smooth cubic pass with a summit at -2/√3 and a hollow at +2/√3.
 *  - "broken": a kinked road meeting at a sharp corner at chainage 900 (x = 0):
 *              flat grade 0 on the left, rising grade 1 on the right.
 *
 * Honesty: the sight line uses the forward difference (f(x + h) - f(x)) / h with h > 0.
 * The run h moves on a log scale from 2 down to 0.001 and stops there so round-off never
 * corrupts the error. The dashed true grade is the exact analytical derivative, never
 * computed by shrinking h.
 */

export type ProfileId = "pass" | "broken";

export interface RoadProfile {
  readonly id: ProfileId;
  readonly label: string;
  f(x: number): number;
  /** Exact analytical derivative away from any corner. */
  df(x: number): number;
  /** Math x coordinate of a corner where df is undefined, if any. */
  readonly corner?: number;
}

export const X_MIN = -2.5;
export const X_MAX = 2.5;
export const H_MAX = 2;
export const H_MIN = 0.001;

export const CHAINAGE_ORIGIN = 900;
export const CHAINAGE_SCALE = 300;

export const SUMMIT_X = -2 / Math.sqrt(3);
export const HOLLOW_X = 2 / Math.sqrt(3);
export const CORNER_X = 0;

export const PROFILES: Record<ProfileId, RoadProfile> = {
  pass: {
    id: "pass",
    label: "the pass",
    f: (x) => 0.25 * x * x * x - x,
    df: (x) => 0.75 * x * x - 1,
  },
  broken: {
    id: "broken",
    label: "the broken road",
    f: (x) => Math.max(0, x),
    df: (x) => (x > 0 ? 1 : 0),
    corner: CORNER_X,
  },
};

export const PROFILE_IDS: readonly ProfileId[] = ["pass", "broken"];

/** Convert math x to surveyor's chainage (chainage 900 at x = 0). */
export function chainageOf(x: number): number {
  return CHAINAGE_ORIGIN + x * CHAINAGE_SCALE;
}

/** Convert surveyor's chainage to math x. */
export function xOfChainage(chainage: number): number {
  return (chainage - CHAINAGE_ORIGIN) / CHAINAGE_SCALE;
}

/** Forward-difference sight grade: (f(x + h) - f(x)) / h, with h > 0. */
export function sightGrade(profile: RoadProfile, x: number, h: number): number {
  return (profile.f(x + h) - profile.f(x)) / h;
}

/** Central-difference slope (used only as an independent numerical check in tests). */
export function centralGrade(profile: RoadProfile, x: number, h: number): number {
  return (profile.f(x + h) - profile.f(x - h)) / (2 * h);
}

/** Whether x stands on a corner where the road has no single grade. */
export function isAtCorner(profile: RoadProfile, x: number, tol = 0.02): boolean {
  return profile.corner !== undefined && Math.abs(x - profile.corner) < tol;
}

/** Exact analytical grade at x, or null if x is on a corner. */
export function trueGrade(profile: RoadProfile, x: number, cornerTol = 0.02): number | null {
  if (isAtCorner(profile, x, cornerTol)) return null;
  return profile.df(x);
}

/** Absolute error between the forward sight grade and the exact grade (null at a corner). */
export function gradeError(profile: RoadProfile, x: number, h: number, cornerTol = 0.02): number | null {
  const g = trueGrade(profile, x, cornerTol);
  if (g === null) return null;
  return Math.abs(sightGrade(profile, x, h) - g);
}

/** Left and right one-sided grades around x. */
export function oneSidedGrades(profile: RoadProfile, x: number, h = 1e-6): { left: number; right: number } {
  return {
    left: (profile.f(x) - profile.f(x - h)) / h,
    right: (profile.f(x + h) - profile.f(x)) / h,
  };
}

/** Maps rack position u in [0, 1] logarithmically to run h from H_MAX (2) down to H_MIN (0.001). */
export function hFromRack(u: number): number {
  const clamped = Math.max(0, Math.min(1, u));
  return H_MAX * Math.pow(H_MIN / H_MAX, clamped);
}

/** Inverse of hFromRack: maps h in [H_MIN, H_MAX] to rack position u in [0, 1]. */
export function rackFromH(h: number): number {
  const clamped = Math.max(H_MIN, Math.min(H_MAX, h));
  return Math.log(clamped / H_MAX) / Math.log(H_MIN / H_MAX);
}

/** Sampled grade profile (x, df(x)) across [x0, x1]. */
export function gradeProfile(profile: RoadProfile, samples = 241, x0 = X_MIN, x1 = X_MAX): [number, number][] {
  return Array.from({ length: samples }, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / (samples - 1);
    return [x, profile.df(x)];
  });
}

/** Exact tangent line through (x, f(x)) spanning [x0, x1], or null at a corner. */
export function trueGradeLine(
  profile: RoadProfile,
  x: number,
  x0 = X_MIN,
  x1 = X_MAX,
): [[number, number], [number, number]] | null {
  const m = trueGrade(profile, x);
  if (m === null) return null;
  const y = profile.f(x);
  return [
    [x0, y + m * (x0 - x)],
    [x1, y + m * (x1 - x)],
  ];
}

/** Sight line through (x, f(x)) and (x + h, f(x + h)) spanning [x0, x1]. */
export function sightLine(
  profile: RoadProfile,
  x: number,
  h: number,
  x0 = X_MIN,
  x1 = X_MAX,
): [[number, number], [number, number]] {
  const m = sightGrade(profile, x, h);
  const y = profile.f(x);
  return [
    [x0, y + m * (x0 - x)],
    [x1, y + m * (x1 - x)],
  ];
}
