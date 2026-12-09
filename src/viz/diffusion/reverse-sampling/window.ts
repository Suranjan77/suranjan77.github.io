/**
 * The rose window the static turns into (Plate XXXII). Pure: geometry, the data
 * set sampled from it, the Gaussian static, and the tally of where grains landed.
 *
 * Data units: the window's radius is 2, about the reach of the static (a standard
 * Gaussian). y points down, as on the plate.
 */

export const R_WIN = 2;
/** The parts of the window, as the tally names them. */
export const PARTS = ["rings", "petals", "roundels"] as const;
export type Part = 0 | 1 | 2;

// The tracery: an outer and an inner ring (the oculus inside is empty), twelve lancet
// petals between them, and twelve roundels in the spandrels.
const OUTER = [1.86, 2.0];
const INNER = [0.6, 0.72];
const PETAL = { r0: 0.84, r1: 1.56, w: 0.17 };
const ROUNDEL = { r: 1.7, rad: 0.105 };
const N_LIGHTS = 12;
const TAU = Math.PI * 2;

/** Half-width of a petal at distance u along its axis: pointed at both ends (a lancet). */
export function petalHalfWidth(u: number): number {
  if (u <= PETAL.r0 || u >= PETAL.r1) return 0;
  return PETAL.w * Math.pow(Math.sin((Math.PI * (u - PETAL.r0)) / (PETAL.r1 - PETAL.r0)), 0.75);
}

/** Which part of the window (x, y) lies in, or -1 for glass (bare paper). */
export function partAt(x: number, y: number): Part | -1 {
  const r = Math.hypot(x, y);
  if ((r >= OUTER[0] && r <= OUTER[1]) || (r >= INNER[0] && r <= INNER[1])) return 0;
  const th = Math.atan2(y, x), seg = TAU / N_LIGHTS;
  // petals lie on the axes k·seg; roundels between them, at (k + ½)·seg
  const dp = th - Math.round(th / seg) * seg;
  const u = r * Math.cos(dp), v = r * Math.sin(dp);
  if (Math.abs(v) < petalHalfWidth(u)) return 1;
  const dr = th - (Math.round(th / seg - 0.5) + 0.5) * seg;
  if (Math.hypot(r * Math.cos(dr) - ROUNDEL.r, r * Math.sin(dr)) < ROUNDEL.rad) return 2;
  return -1;
}

/** Outlines of the tracery in data units, for engraving: each part's closed rings. */
export function tracery(): { part: Part; rings: number[][][] }[] {
  const circle = (cx: number, cy: number, r: number, n = 96) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * TAU), cy + r * Math.sin((i / n) * TAU)]);
  const out: { part: Part; rings: number[][][] }[] = [
    { part: 0, rings: [circle(0, 0, OUTER[1], 180), circle(0, 0, OUTER[0], 180)] },
    { part: 0, rings: [circle(0, 0, INNER[1]), circle(0, 0, INNER[0])] },
  ];
  const seg = TAU / N_LIGHTS;
  for (let k = 0; k < N_LIGHTS; k++) {
    const a = k * seg, c = Math.cos(a), s = Math.sin(a), side: number[][] = [], back: number[][] = [];
    for (let i = 0; i <= 40; i++) {
      const u = PETAL.r0 + ((PETAL.r1 - PETAL.r0) * i) / 40, h = petalHalfWidth(u);
      side.push([u * c - h * s, u * s + h * c]);
      back.push([u * c + h * s, u * s - h * c]);
    }
    out.push({ part: 1, rings: [[...side, ...back.reverse()]] });
    const b = a + seg / 2;
    out.push({ part: 2, rings: [circle(ROUNDEL.r * Math.cos(b), ROUNDEL.r * Math.sin(b), ROUNDEL.rad, 40)] });
  }
  return out;
}

/** A small seeded generator (mulberry32), so the plate is the same on every load. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The data: M points spread evenly over the tracery, and the part each belongs to. */
export function targets(M: number, seed = 11): { Y: Float32Array; part: Uint8Array } {
  const R = rng(seed), Y = new Float32Array(2 * M), part = new Uint8Array(M);
  let i = 0, guard = 0;
  while (i < M && guard++ < M * 200) {
    const x = (R() * 2 - 1) * R_WIN, y = (R() * 2 - 1) * R_WIN, p = partAt(x, y);
    if (p < 0) continue;
    Y[2 * i] = x;
    Y[2 * i + 1] = y;
    part[i++] = p;
  }
  return { Y, part };
}

/** The static: N draws of a standard Gaussian (not truncated: the outer ring needs its tail). */
export function staticCloud(N: number, seed = 29): Float32Array {
  const R = rng(seed), X = new Float32Array(2 * N);
  let i = 0;
  while (i < N) {
    const m = Math.sqrt(-2 * Math.log(R() + 1e-12)), a = TAU * R(), x = m * Math.cos(a), y = m * Math.sin(a);
    X[2 * i] = x;
    X[2 * i + 1] = y;
    i++;
  }
  return X;
}

/** Each part's share of the data. */
export function partShares(part: Uint8Array): number[] {
  const s = [0, 0, 0];
  for (const p of part) s[p]++;
  return s.map((v) => v / Math.max(1, part.length));
}

export interface Tally {
  /** Share of grains that landed on each part (within `near` of a data point of that part). */
  parts: number[];
  /** Share of grains that landed on the glass, away from all tracery. */
  off: number;
}

/** Where the grains landed: on which part of the tracery, or between the lines. */
export function tally(pos: Float32Array, Y: Float32Array, part: Uint8Array, near = 0.06): Tally {
  // bucket the data on a grid of cell `near`, so each grain looks only at its 3×3 neighbourhood
  const M = part.length, G = Math.ceil((2 * R_WIN + 1) / near) + 2, cellOf = (v: number) => Math.max(0, Math.min(G - 1, Math.floor((v + R_WIN + 0.5) / near) + 1));
  const start = new Int32Array(G * G + 1), cell = new Int32Array(M);
  for (let j = 0; j < M; j++) { cell[j] = cellOf(Y[2 * j + 1]) * G + cellOf(Y[2 * j]); start[cell[j] + 1]++; }
  for (let c = 0; c < G * G; c++) start[c + 1] += start[c];
  const fill = start.slice(0, G * G), idx = new Int32Array(M);
  for (let j = 0; j < M; j++) idx[fill[cell[j]]++] = j;
  const n = pos.length / 2, counts = [0, 0, 0], near2 = near * near;
  let off = 0;
  for (let i = 0; i < n; i++) {
    const x = pos[2 * i], y = pos[2 * i + 1], ci = cellOf(x), cj = cellOf(y);
    let best = near2, bp = -1;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = cj + dj, b = ci + di;
      if (a < 0 || b < 0 || a >= G || b >= G) continue;
      for (let k = start[a * G + b], e = start[a * G + b + 1]; k < e; k++) {
        const j = idx[k], dx = x - Y[2 * j], dy = y - Y[2 * j + 1], d2 = dx * dx + dy * dy;
        if (d2 <= best) { best = d2; bp = part[j]; }
      }
    }
    if (bp >= 0) counts[bp]++;
    else off++;
  }
  return { parts: counts.map((c) => c / Math.max(1, n)), off: off / Math.max(1, n) };
}
