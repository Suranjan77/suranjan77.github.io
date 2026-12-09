/**
 * Plate XXXII's model, pure: the grids the samplers walk, what the pull means
 * at each station, and the step counts the reader can choose. The solver itself
 * is `flow.js` (self-contained, so it runs in a worker); the window is `window.ts`.
 */
export const N_GRAINS = 4000;
export const M_DATA = 3000;
/** The exact flow stops just short of t = 0, where the score of a finite data set is singular. */
export const T_END = 0.002;
export const ODE_STEPS = 72;
/** The six stations of the pull; I–III are one continuous flow, IV–VI are samplers. */
export const STATIONS = 6;
/** The pull's value at station III (home). */
export const HOME = 2 / (STATIONS - 1);
export const STEP_COUNTS = [1, 2, 3, 5, 8, 13, 21, 34] as const;
export type Sampler = "ddim" | "ddpm";

export interface Setting {
  count: number;
  sampler: Sampler;
}
/** What each sampler station shows when the reader arrives. */
export const DEFAULTS: readonly (Setting | null)[] = [null, null, null, { count: 1, sampler: "ddim" }, { count: 8, sampler: "ddim" }, { count: 34, sampler: "ddpm" }];

/** The exact flow's grid: from t = 1 to T_END, finer near the data where the detail forms. */
export function odeGrid(steps = ODE_STEPS): Float64Array {
  return Float64Array.from({ length: steps + 1 }, (_, k) => T_END + (1 - T_END) * Math.pow(1 - k / steps, 2.2));
}

/** A sampler's grid of K steps from t = 1 to t = 0, uniform in t. */
export function samplerGrid(K: number): Float64Array {
  return Float64Array.from({ length: K + 1 }, (_, k) => 1 - k / K);
}

/**
 * The noise level the pull reads on the flow between stations I (t = 1) and III (t = T_END).
 * It falls fast at first: half way along the ruler (station II) the noise is down to t ≈ 0.06,
 * where the window shows through the blur.
 */
export function noiseAt(p: number): number {
  const u = Math.max(0, Math.min(1, p / HOME));
  return T_END + (1 - T_END) * Math.pow(1 - u, 4);
}

/** Where t falls on a descending grid: the step k and the fraction f towards ts[k + 1]. */
export function frameAt(ts: ArrayLike<number>, t: number): { k: number; f: number } {
  const K = ts.length - 1;
  const tc = Math.max(ts[K], Math.min(ts[0], t));
  let lo = 0, hi = K;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (ts[m] >= tc) lo = m;
    else hi = m;
  }
  const d = ts[lo] - ts[lo + 1];
  return { k: lo, f: d > 0 ? (ts[lo] - tc) / d : 0 };
}

/** The station nearest the pull's value. */
export const stationOf = (p: number) => Math.max(0, Math.min(STATIONS - 1, Math.round(p * (STATIONS - 1))));

/** One step count down (dir −1) or up (+1), held inside STEP_COUNTS. */
export function nextCount(count: number, dir: -1 | 1): number {
  const i = STEP_COUNTS.indexOf(count as (typeof STEP_COUNTS)[number]);
  const at = i < 0 ? 0 : i;
  return STEP_COUNTS[Math.max(0, Math.min(STEP_COUNTS.length - 1, at + dir))];
}

export const runKey = (s: Setting) => `${s.sampler}:${s.count}`;
