// draw-rack.ts — the rack's picture: the timber frame and rail, the carriage that rides μ, the
// hanging sieve whose lattice follows the hung mesh, and the board of five spare meshes. Pure:
// strokes into a B.Ink, no canvas, no DOM, no clock. The bowl's Wash is assembled in the scene
// (its Path2D needs a browser); this module hands it the silhouette.

import { B } from "@/viz/plate/engine/index.js";
import type { Pt } from "./draw-floor";
import { MESHES } from "./checks";

/** The bowl — rim centre-line y 332, rim half-width 70 and half-height 9, belly depth 40.
 *  P86 hangs stems off the belly; these numbers are its input. */
export const BELLY = { rimY: 332, a: 70, ry: 9, b: 40 } as const;

export const BEAM: readonly Pt[] = [[240, 150], [1660, 150]];
export const LEG_XS = [240, 1660] as const;
export const LEG_BOTTOM_Y = 900; // the legs stand on the axis band's top line — see the card
export const RAIL: readonly Pt[] = [[200, 300], [1700, 300]]; // one scale with the heaps (P83)
export const BOARD: readonly Pt[] = [[1380, 160], [1660, 160], [1660, 290], [1380, 290]];

export const CARRIAGE = { hw: 26, top: 288, bottom: 312, hookToY: 323 } as const;
export const SPARE = { x: 1428, r: 10, y0: 176, dy: 26 } as const;

/** The mesh colour — slate iron against the entropy plates' warm family (see the card). */
export const MESH_WASH = "#6b7d8c";

/** Which of the five spare meshes is nearest the wheel's setting — ties keep the finer one.
 *  The comparison carries a 1e-9 tolerance: exact ties like σ = 0.55 (0.4 vs 0.7) are ties to
 *  within float noise (|0.7 − 0.55| = 0.1499… < |0.4 − 0.55| = 0.1500… without it), and the
 *  design says the finer mesh wins them. */
export function nearestMeshIndex(sigma: number): number {
  let best = 0;
  for (let k = 1; k < MESHES.length; k++) {
    if (Math.abs(MESHES[k] - sigma) < Math.abs(MESHES[best] - sigma) - 1e-9) best = k;
  }
  return best;
}

/** Strand spacing for the hung mesh — five physical meshes, so the lattice jumps between the
 *  detents' spacings and never slides continuously. Finer mesh, tighter weave. */
export function strandSpacing(sigma: number): number {
  return 8 + 13 * MESHES[nearestMeshIndex(sigma)];
}

/** Frame, rail and board — static timber: beam across the top, two legs to the floor, the rail
 *  spanning the axis width, and the spare-mesh board's plank. */
export function drawFrame(ink: B.Ink): void {
  B.stroke(ink, BEAM, 2.8);
  B.stroke(ink, [[LEG_XS[0], BEAM[0][1]], [LEG_XS[0], LEG_BOTTOM_Y]], 2.4);
  // Stop right post above the furrow map (y = 565) so it never cuts across the map inset.
  B.stroke(ink, [[LEG_XS[1], BEAM[0][1]], [LEG_XS[1], 565]], 2.4);
  B.stroke(ink, RAIL, 2.0);
  B.outline(ink, BOARD, { w: 1.4 });
}

/** The carriage body — straddles the rail; the hook below it reaches the rim's top. */
export function carriageBody(cx: number): Pt[] {
  return [
    [cx - CARRIAGE.hw, CARRIAGE.top], [cx + CARRIAGE.hw, CARRIAGE.top],
    [cx + CARRIAGE.hw, CARRIAGE.bottom], [cx - CARRIAGE.hw, CARRIAGE.bottom],
  ];
}

export function drawCarriage(ink: B.Ink, cx: number): void {
  B.outline(ink, carriageBody(cx), { w: 1.5 });
  // the hook — 11 px; under stroke's default taper of 16 it would vanish: taper 3
  B.stroke(ink, [[cx, CARRIAGE.bottom], [cx, CARRIAGE.hookToY]], 1.2, { taper: 3 });
}

/** The bowl's rim — an ellipse on the centre-line y 332 (n = 64, k = 0 at [cx + a, rimY]). */
export function sieveRim(cx: number): [number, number][] {
  return B.ellipsePts(cx, BELLY.rimY, BELLY.a, BELLY.ry) as [number, number][];
}

/** The belly's depth below the centre-line at x — half-ellipse a 70, b 40, bottoming at
 *  (cx, 372). P86 ends rods on this curve. */
export function bellyY(cx: number, x: number): number {
  const t = Math.max(0, 1 - ((x - cx) / BELLY.a) ** 2);
  return BELLY.rimY + BELLY.b * Math.sqrt(t);
}

/** The rim's lower edge at x — where the lattice strands hang from. */
export function rimLowerY(cx: number, x: number): number {
  const t = Math.max(0, 1 - ((x - cx) / BELLY.a) ** 2);
  return BELLY.rimY + BELLY.ry * Math.sqrt(t);
}

/** The belly curve — 15 points from (cx − 70, 332) through (cx, 372) to (cx + 70, 332). */
export function bellyCurve(cx: number): Pt[] {
  const pts: Pt[] = [];
  for (let x = cx - BELLY.a; x <= cx + BELLY.a; x += 10) pts.push([x, bellyY(cx, x)]);
  return pts;
}

/** Strand xs across the bowl — every `spacing` px, inside 66 px of the centre. */
export function strandXs(cx: number, spacing: number): readonly number[] {
  const xs: number[] = [];
  for (let k = -7; k <= 7; k++) {
    const x = cx + k * spacing;
    if (Math.abs(x - cx) <= BELLY.a - 4) xs.push(x);
  }
  return xs;
}

/** Weft chords — two horizontal threads at y 348 and 358, half-width from the belly curve. */
export const WEFT_YS = [348, 358] as const;
export function weftHalfWidth(y: number): number {
  const t = Math.max(0, 1 - ((y - BELLY.rimY) / BELLY.b) ** 2);
  return BELLY.a * Math.sqrt(t);
}

/** The hung sieve — rim, belly wall, and the woven lattice between them. Every strand and the
 *  hook are short strokes: each carries an explicit taper under stroke's default of 16. */
export function drawSieve(ink: B.Ink, cx: number, sigma: number): void {
  B.outline(ink, sieveRim(cx), { w: 1.3, run: 0 });
  B.stroke(ink, bellyCurve(cx), 1.3);
  const spacing = strandSpacing(sigma);
  for (const x of strandXs(cx, spacing)) {
    B.stroke(ink, [[x, rimLowerY(cx, x)], [x, bellyY(cx, x)]], 0.8, { taper: 3 });
  }
  for (const y of WEFT_YS) {
    const hw = weftHalfWidth(y);
    B.stroke(ink, [[cx - hw, y], [cx + hw, y]], 0.8, { taper: 3 });
  }
}

/** The wash region — the belly curve plus the rim's upper half (k 32…63 reversed: right → left
 *  over the top), one closed polygon. The scene builds its Path2D from this. */
export function sieveSilhouette(cx: number): Pt[] {
  const rim = sieveRim(cx);
  const overTop = [...rim.slice(32)].reverse();
  return [...bellyCurve(cx), ...overTop];
}

/** The spare discs — centres, and each disc's own strand xs at its mesh's coarseness. */
export function spareCenter(k: number): readonly [number, number] {
  return [SPARE.x, SPARE.y0 + k * SPARE.dy];
}

export function spareStrandXs(k: number): readonly number[] {
  const gs = 3 + 2.5 * MESHES[k];
  const xs: number[] = [];
  for (let j = -4; j <= 4; j++) {
    const dx = j * gs;
    if (Math.abs(dx) <= SPARE.r - 2) xs.push(SPARE.x + dx);
  }
  return xs;
}

export function drawSpares(ink: B.Ink, activeIndex: number): void {
  for (let k = 0; k < MESHES.length; k++) {
    const [x, y] = spareCenter(k);
    const disc = B.ellipsePts(x, y, SPARE.r, SPARE.r);
    B.outline(ink, disc, { w: k === activeIndex ? 1.9 : 1.1, run: 0 });
    for (const sx of spareStrandXs(k)) B.stroke(ink, [[sx, y - 7], [sx, y + 7]], 0.7, { taper: 2 });
    B.stroke(ink, [[x - SPARE.r + 2, y], [x + SPARE.r - 2, y]], 0.7, { taper: 2 });
    if (k === activeIndex) {
      // the hung mesh wears the weight — grain inside the disc, deterministic by seed
      B.stipple(ink, [B.ellipsePts(x, y, SPARE.r - 1.5, SPARE.r - 1.5)], { density: 0.05, r: 0.6, seed: 41 + k, thr: 0.2 });
    }
  }
}

/** The whole rack — frame, spares, carriage and sieve in one bucket. */
export function drawRack(ink: B.Ink, cx: number, sigma: number): void {
  drawFrame(ink);
  drawSpares(ink, nearestMeshIndex(sigma));
  drawCarriage(ink, cx);
  drawSieve(ink, cx, sigma);
}
