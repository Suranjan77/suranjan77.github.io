/**
 * Adult heights, lined up shortest to tallest. A random place in the line picks a person:
 * inverse-transform sampling with no notation.
 *
 * Source: CDC NCHS, Anthropometric Reference Data for Children and Adults, United States,
 * August 2021–August 2023 (Vital and Health Statistics Series 3, No. 50), Table 7, adults 20+.
 * Means are the published ones; SDs are least-squares fits to the nine published percentiles.
 * Derivations: docs/verification/distributions-and-sampling.md.
 */
import { invertMonotone, normalCdf, normalPdf } from "@/viz/kit/math/stats";
import { createRng } from "@/viz/kit/math/rng";

export type GroupId = "women" | "men" | "everyone";
export const GROUP_IDS: readonly GroupId[] = ["women", "men", "everyone"];
export const GROUP_LABELS: Record<GroupId, string> = { women: "Women", men: "Men", everyone: "Everyone" };

export const LINE_SIZE = 1000;
export const MAX_PICKS = 2000;
export const SEED = 17;
export const HEIGHT_RANGE: readonly [number, number] = [130, 210];
export const BIN_WIDTH = 2;
const BIN_COUNT = (HEIGHT_RANGE[1] - HEIGHT_RANGE[0]) / BIN_WIDTH;

export interface Group {
  id: GroupId;
  density(cm: number): number;
  cdf(cm: number): number;
  quantile(u: number): number;
}

const WOMEN = { mean: 161.2, sd: 7.1 };
const MEN = { mean: 175.1, sd: 7.6 };

function group(id: GroupId, parts: readonly { w: number; mean: number; sd: number }[]): Group {
  const cdf = (cm: number) => parts.reduce((s, p) => s + p.w * normalCdf(cm, p.mean, p.sd), 0);
  return {
    id,
    cdf,
    density: (cm) => parts.reduce((s, p) => s + p.w * normalPdf(cm, p.mean, p.sd), 0),
    quantile: (u) => invertMonotone(cdf, Math.min(1 - 1e-9, Math.max(1e-9, u)), 100, 250, 60),
  };
}

export const groups: Record<GroupId, Group> = {
  women: group("women", [{ w: 1, ...WOMEN }]),
  men: group("men", [{ w: 1, ...MEN }]),
  everyone: group("everyone", [{ w: 0.5, ...WOMEN }, { w: 0.5, ...MEN }]),
};

/** Height of person `index` (0-based) in a line of LINE_SIZE sorted shortest to tallest. */
export function personHeight(g: Group, index: number): number {
  return g.quantile((index + 0.5) / LINE_SIZE);
}

/** The person standing at `place` in [0, 1). */
export function personAt(place: number): number {
  return Math.min(LINE_SIZE - 1, Math.max(0, Math.floor(place * LINE_SIZE)));
}

/** `count` seeded uniform places (capped at MAX_PICKS); the same prefix for any count. */
export function drawPlaces(count: number, seed = SEED): number[] {
  const rng = createRng(seed);
  return Array.from({ length: Math.min(MAX_PICKS, Math.max(0, count)) }, () => rng.next());
}

/** Heights at a quarter, half and three quarters of the way along the line. */
export function quarterCuts(g: Group): [number, number, number] {
  return [g.quantile(0.25), g.quantile(0.5), g.quantile(0.75)];
}

/** Histogram as density (count / total / bin width) over HEIGHT_RANGE in 2 cm bins. */
export function pileDensities(heights: readonly number[]): number[] {
  const bins = new Array<number>(BIN_COUNT).fill(0);
  if (heights.length === 0) return bins;
  for (const h of heights) {
    const k = Math.floor((h - HEIGHT_RANGE[0]) / BIN_WIDTH);
    bins[Math.min(BIN_COUNT - 1, Math.max(0, k))] += 1;
  }
  return bins.map((c) => c / heights.length / BIN_WIDTH);
}
