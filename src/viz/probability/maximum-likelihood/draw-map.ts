// draw-map.ts — the furrow map's picture: the inset frame, the day's loss ploughed as contour
// furrows every half nat around the day's own best, mesh detents ticked in the margin strips, and
// the two stars — the day's carved maximum-likelihood point, and the handle that rides the
// control. Pure maths (outline/stroke/hatch/dot); nothing touches the DOM, nothing reads host.pull.

import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import { logLikelihood, mle } from "./model";

type Pt = readonly [number, number];

/** The inset frame, owned here so there is one source of truth — LAYOUT.map references this tuple.
 *  The design's right edge (1870) crossed borderInk's hairline at x 1841 and left the border
 *  (right 1850) entirely; trimmed to 1840, one px inside the hairline (printer). */
export const MAP_INSET = [1540, 590, 1840, 870] as const;

/** The band maps — the same literals P83's scene-local starX/starY/muForStarX/sigForY use; the
 *  test pins them identically so the two copies can never drift apart unnoticed. μ −4…6 spans
 *  x 1560…1800 (24 px per unit); σ MESHES[0]…MESHES[4] runs down y 820…630, fine at the bottom. */
const MU_LO = -4;
const MU_HI = 6;
export const bandX = (mu: number) => 1560 + ((mu - MU_LO) / (MU_HI - MU_LO)) * 240;
export const muAtX = (x: number) => MU_LO + ((x - 1560) / 240) * (MU_HI - MU_LO);
export const bandY = (sigma: number) =>
  820 - ((sigma - MESHES[0]) / (MESHES[MESHES.length - 1] - MESHES[0])) * 190;
export const sigmaAtY = (y: number) =>
  MESHES[0] + ((820 - y) / 190) * (MESHES[MESHES.length - 1] - MESHES[0]);

/** The furrow window: the absolute multiples of 0.5 nats inside [ref − 4.5, ref − 1.5], so the
 *  rings always surround the day's star at readable depth whatever the day — six levels on both
 *  fixture days (printer: clean −23…−20.5, dirty −43…−40.5). The 1-nat-start variant grazed the
 *  carved star's tip and was rejected by the printer. */
export const furrowLevels = (ref: number): readonly number[] => {
  const out: number[] = [];
  for (let k = Math.ceil((ref - 4.5) / 0.5); k * 0.5 <= ref - 1.5 + 1e-12; k++) out.push(k * 0.5);
  return out;
};

/** The star: five points, inner radius ratio 0.42, first vertex at (cx, cy − r). */
export const STAR_R = 6;    // the carved star, at the day's own best
export const HANDLE_R = 9;  // the handle riding the control
const INNER = 0.42;
export const starPts = (cx: number, cy: number, r: number): readonly Pt[] => {
  const pts: Pt[] = [];
  for (let k = 0; k < 5; k++) {
    const ao = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
    pts.push([cx + r * Math.cos(ao), cy + r * Math.sin(ao)]);
    const ai = ao + Math.PI / 5;
    pts.push([cx + r * INNER * Math.cos(ai), cy + r * INNER * Math.sin(ai)]);
  }
  return pts;
};

/** The carve's hatch — verbatim printer options, deliberately darker than house shading: the star
 *  is cut into the field, not shaded by it. Three lines, seed-deterministic across rebuilds. */
const HATCH_OPTS = { angle: -0.6, spacing: 2, wMax: 1.8, seed: 7, tone: () => 0.85 };

/** The band grid: 81 × 64 nodes at step 3 px — the band is 190 px tall, not divisible by 3, so
 *  the last row sits at y 819, one px inside the bottom. Each node holds the day's log-likelihood
 *  at that (μ, σ). One resample per day: ≈ 93k evaluations clean, 150k dirty. */
const STEP = 3;
const NX = Math.floor((1800 - 1560) / STEP) + 1; // 81
const NY = Math.floor((820 - 630) / STEP) + 1;   // 64

export const sampleGrid = (xs: readonly number[]): readonly (readonly number[])[] => {
  const g: number[][] = [];
  for (let j = 0; j < NY; j++) {
    const row: number[] = [];
    const sig = sigmaAtY(630 + j * STEP);
    for (let i = 0; i < NX; i++) row.push(logLikelihood(xs, muAtX(1560 + i * STEP), sig));
    g.push(row);
  }
  return g;
};

/** One cell's contour segments at level L. Corners TL, TR, BL, BR; the two saddle cases resolve
 *  by the cell-centre mean — the printer's validated resolutions, mapped through eP like every
 *  other case. (The printer emitted bare edge-index pairs there; no saddle cell occurs on either
 *  fixture day — its bounding boxes prove it — so behaviour is identical on the plate, but a
 *  branch that could leak raw indices into the geometry is a trap for any other field.) */
const cellSegs = (g: readonly (readonly number[])[], i: number, j: number, L: number): readonly (readonly [Pt, Pt])[] => {
  const v = [g[j][i], g[j][i + 1], g[j + 1][i], g[j + 1][i + 1]]; // TL, TR, BL, BR
  let idx = 0;
  for (let k = 0; k < 4; k++) if (v[k] > L) idx |= 1 << k;
  if (idx === 0 || idx === 15) return [];
  const interp = (a: number, b: number, pa: Pt, pb: Pt): Pt => {
    const t = (L - a) / (b - a);
    return [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t];
  };
  const cTL: Pt = [1560 + i * STEP, 630 + j * STEP];
  const cTR: Pt = [cTL[0] + STEP, cTL[1]];
  const cBR: Pt = [cTR[0], cTL[1] + STEP];
  const cBL: Pt = [cTL[0], cTL[1] + STEP];
  const eP: readonly Pt[] = [interp(v[0], v[1], cTL, cTR), interp(v[1], v[3], cTR, cBR),
                             interp(v[2], v[3], cBL, cBR), interp(v[0], v[2], cTL, cBL)];
  const table: Record<number, readonly [number, number]> = {
    1: [0, 3], 2: [0, 1], 3: [1, 3], 4: [2, 3], 5: [0, 2],
    7: [1, 2], 8: [1, 2], 10: [0, 2], 11: [2, 3], 12: [1, 3], 13: [0, 1], 14: [0, 3],
  };
  if (idx === 6 || idx === 9) {
    const centreAbove = (v[0] + v[1] + v[2] + v[3]) / 4 > L;
    const tlBr: readonly [number, number][] = [[0, 3], [1, 2]];
    const trBl: readonly [number, number][] = [[0, 1], [2, 3]];
    const pairs = idx === 6 ? (centreAbove ? tlBr : trBl) : (centreAbove ? trBl : tlBr);
    return pairs.map(([a, b]) => [eP[a], eP[b]] as [Pt, Pt]);
  }
  const ab = table[idx]; // idx ∈ 1…14 minus the saddles — every remaining case is in the table
  return [[eP[ab[0]], eP[ab[1]]]];
};

/** Chain one level's segments into closed loops by a deterministic walk: seed each chain from the
 *  first unused segment in row-major cell order, extend the tail then the head picking an unused
 *  candidate at the endpoint, strip the closing duplicate so outline(closed) closes it itself.
 *  Endpoints on shared grid edges are identical floats — the same interpolation inputs — so the
 *  keys match exactly. One closed chain per level on both fixture days (printer). */
export interface Furrows {
  segCount: number;
  chains: readonly (readonly Pt[])[];
}
export const furrowChains = (g: readonly (readonly number[])[], L: number): Furrows => {
  const segs: [Pt, Pt][] = [];
  for (let j = 0; j < NY - 1; j++)
    for (let i = 0; i < NX - 1; i++)
      for (const [p, q] of cellSegs(g, i, j, L)) segs.push([p, q]);
  const key = (p: Pt) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
  const at = new Map<string, number[]>();
  segs.forEach((s, i) => {
    for (const p of s) {
      const k = key(p);
      let a = at.get(k);
      if (!a) at.set(k, (a = []));
      a.push(i);
    }
  });
  const used: boolean[] = new Array(segs.length).fill(false);
  const chains: Pt[][] = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const pts: Pt[] = [segs[i][0], segs[i][1]];
    for (;;) { // extend the tail
      const kEnd = key(pts[pts.length - 1]);
      const cand = at.get(kEnd)?.find((m) => !used[m]);
      if (cand === undefined) break;
      used[cand] = true;
      const [a, b] = segs[cand];
      pts.push(key(a) === kEnd ? b : a);
    }
    for (;;) { // extend the head — closed loops find nothing here
      const kStart = key(pts[0]);
      const cand = at.get(kStart)?.find((m) => !used[m]);
      if (cand === undefined) break;
      used[cand] = true;
      const [a, b] = segs[cand];
      pts.unshift(key(a) === kStart ? b : a);
    }
    // strip the closing duplicate so outline(closed) does the closing itself
    if (pts.length > 2 && key(pts[0]) === key(pts[pts.length - 1])) pts.pop();
    chains.push(pts);
  }
  return { segCount: segs.length, chains };
};

/** Plough the day's field: one swelling closed outline per loop, house run/pinch at w 1.0 — the
 *  engine keeps closed-outline widths above minW (worst case ≈ 0.23 > 0.16), so no gaps. Six
 *  outlines on both fixture days (printer). */
export const drawFurrows = (ink: B.Ink, xs: readonly number[]) => {
  const g = sampleGrid(xs);
  const best = mle(xs);
  const ref = logLikelihood(xs, best.mu, best.sigma);
  for (const L of furrowLevels(ref)) {
    for (const c of furrowChains(g, L).chains) B.outline(ink, c, { w: 1.0 });
  }
};

/** The detent ticks — μ ticks hang below the band bottom, σ detents sit left of the band; both in
 *  the margin strips so they never overlap a furrow. Stroke ticks only; no engraved numbers. */
export const drawTicks = (ink: B.Ink) => {
  for (const mu of [-4, -2, 0, 2, 4, 6]) {
    const x = bandX(mu);
    B.stroke(ink, [[x, 820], [x, 827]], 0.9, { taper: 3 });
  }
  for (const sig of MESHES) {
    const y = bandY(sig);
    B.stroke(ink, [[1553, y], [1560, y]], 0.9, { taper: 3 });
  }
};

/** The inset frame — one closed outline of MAP_INSET's corners; static, cut once with the border. */
export const drawMapFrame = (ink: B.Ink) => {
  const [x0, y0, x1, y1] = MAP_INSET;
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 1.2 });
};

/** The day's carved maximum-likelihood point: swelling outline plus the dark hatch — a carve in
 *  the field, not shading. Four ink entries (1 outline + 3 hatch lines), deterministic. */
export const drawCarvedStar = (ink: B.Ink, cx: number, cy: number) => {
  B.outline(ink, starPts(cx, cy, STAR_R), { w: 1.2 });
  B.hatch(ink, [starPts(cx, cy, STAR_R)], HATCH_OPTS);
};

/** The handle star riding the control: ring plus centre dot — exactly two ink entries. Day one the
 *  handle sits ≈ 1.9 px from the clean carve, so the carved figure shows inside the ring at once,
 *  and the dot marks the control to the sub-pixel. */
export const drawHandleStar = (ink: B.Ink, cx: number, cy: number) => {
  B.outline(ink, starPts(cx, cy, HANDLE_R), { w: 1.2 });
  ink.dot(cx, cy, 1.5);
};

/** The honesty sentence at the map's foot (design lines 446–449): σ̂ divides by n, not n − 1 —
 *  plain wording, U+2212 minus like P84's axis labels, no Greek in the canvas. Centred under the
 *  frame at x 1690, baseline y 850 — the margin strip below the band (820), inside the frame. */
export const MAP_FOOTNOTE = "the spread divides by n, not n − 1";
export const MAP_FOOT_X = (MAP_INSET[0] + MAP_INSET[2]) / 2; // 1690 — the frame's centre
export const MAP_FOOT_Y = 850;
export const MAP_FOOT_SIZE = 10;
