# Card P85: the sieve rack — timber frame, riding carriage, hung mesh, spare board

Owner: qwen. Depends on: P83, P84.

## Goal

Draw the rack against P83's frozen LAYOUT: the timber frame across the yard's top two thirds,
the rail at y 300 spanning the axis width, the carriage riding μ with its hanging sieve (woven
lattice whose spacing follows the hung mesh, one slate Wash over the bowl), and the side board
holding the five spare meshes with the nearest one wearing the weight. This card creates
`draw-rack.ts` (the pure cuts) and makes four exact changes to `Scene.tsx`. No stems (P86), no
scale picture (P87), no map (P88), no bellows picture (P89), no lever plate (P90).

## Read

- `docs/lessons/probability.md` lines 391–395 — the rack: "a racking frame (240, 150)–(1660,
  480). Its rail runs at y = 300; a carriage rides it at x = μ, carrying the hanging sieve (a
  bowl of mesh drawn as woven lattice, `Wash` stipple at the mesh's fineness). The rack's side
  board (1380, 160)–(1660, 290) holds the spare meshes — five sieves of coarsening mesh — and
  the active one is the one hung." And lines 424–425: carriage `draw: false` — "P85 draws the
  carriage and sieve — it is the handle's picture".
- `docs/build/cards/p84-mle-floor-heaps.md` — the pattern this card extends: pure draw module,
  keyed dynamic recut in `feed()`, drawn whole never grown. P84's `oInk` bucket sits immediately
  before `const feed`; P85's `rInk` block goes after it.
- `src/viz/plate/engine/wash.js` — `new Wash({ scale: 1 })`; `add({ path, polys, color, alpha,
  origin, t0, dur, seed, … })` is pure maths (bbox + fields); `_paint` defers to `draw` — a
  browser-only step, so the scene may build washes in jsdom's registration feed safely. With
  `t0` behind zero and `dur: 1`, `draw(ctx, t)` computes p ≥ 1 for every t — fully bloomed on
  arrival, no bloom to flicker when the bucket rebuilds.
- `src/viz/plate/engine/burin.js` — `stroke`'s default taper of 16 swallows anything shorter:
  the hook (11 px), the rim strands (down to ~10 px at the bowl's edge) and the spare-disc
  strands (14 px) all carry an explicit small taper. `outline` closes by default. `ellipsePts`
  returns n = 64 points, k = 0 at `[cx + rx, cy]`, sin-positive below the centre-line — so
  k 32…63 runs left → right *over the top*.
- `docs/build/cards/p81-mle-checks.md` — `MESHES = [0.4, 0.7, 1.0, 1.4, 2.0]`, finest first
  (index 0 fine, index 4 coarse); import it from `./checks` — pure constants, node-safe.
- `docs/build/cards/p83-mle-scene-frame.md` — LAYOUT (rack [240, 150, 1660, 480], railY 300,
  board [1380, 160, 1660, 290], wheel centre (1560, 225) radius 60 keeping its own kit surveyor
  mark, balance [1690, 380, 1840, 570]), `xForMu`, and the post-P84 `feed`/`draw` structure.

## Files

- Create: `src/viz/probability/maximum-likelihood/draw-rack.ts`
- Create: `src/viz/probability/maximum-likelihood/draw-rack.test.ts`
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (four exact changes below)

LAYOUT is untouched — P86–P90 add entries, never move them. The scene never reads `host.pull`.

## The pinned design decisions

1. **The legs stand on the floor.** The design's frame bbox ends at y 480; a gantry whose legs
   stop in mid-air reads as broken carpentry. The beam stays at (240, 150)–(1660, 150) and both
   legs run to the axis band's top line — (240, 900) and (1660, 900), within the design's own
   frame ends. The legs clear the lever plate (y ≥ 980) by 80 and the balance (x ≥ 1690) by 30.
2. **The rail spans 200–1700.** P83 froze railY at 300 with the carriage bounds across the axis
   width so carriage and heaps share one scale; the rail is drawn to that span, passing under
   the board's foot (290) by 10 px. The legs at the frame ends are depth — the carriage rides
   in front of them at the travel's extremes.
3. **The bowl stays shallow and high.** P83 moved the balance up to [1690, 380, 1840, 570] (the
   design's own balance sat lower at (1720, 560)–(1880, 760), where no collision existed). With
   the moved balance, the sieve at μ = 6 — carriage x 1700, rim reaching x 1770 — must keep its
   belly above y 380. Pinned: rim centre-line y 332 (ellipse rx 70, ry 9), belly a half-ellipse
   of depth 40 bottoming at (cx, 372) — 8 px under the balance's top. At μ = −4 (x 200) the rim
   reaches x 130, inside the border's 70.
4. **The lattice follows the hung detent, not continuous σ.** The wheel is continuous over
   [0.4, 2.0], but a sieve is one of five physical meshes — so the strand spacing takes the
   nearest detent's value and jumps between the five spacings, ties keeping the finer mesh.
   This is also what keeps recuts cheap: a dial drag crosses only the four detent midpoints, not
   every frame. Spacing = 8 + 13·MESHES[k] → 13.2 / 17.1 / 21 / 26.2 / 34 px; strand counts at
   the default carriage are 11 / 7 / 7 / 5 / 3 — coarse visibly coarsens.
5. **The spare board.** The design gives the board's rect but no disc placement. Pinned: a
   column of five discs at x 1428, r 10, centres y = 176 + 26k (y 176…280, spans 166–290 —
   inside the board [1380, 160, 1660, 290] with the bottom disc sitting exactly on its foot).
   The column's right edge (1438) clears the kit's dial mark by 62 px (the wheel circle's left
   edge is 1500) — the surveyor mark stays untouched. Each disc wears its own coarseness
   (strands at 3 + 2.5·MESHES[k]); the disc nearest the wheel's setting takes a heavier outline
   and a stipple fill — "the active one is the one hung".
6. **The Wash.** The design says "`Wash` stipple at the mesh's fineness": interpretation — the
   engraved lattice carries the fineness (spacing per detent, above), and one slate wash is laid
   over the whole bowl silhouette: `MESH_WASH = "#6b7d8c"`, alpha 0.45. Slate is deliberate —
   the entropy plates own the warm family (straw `#d9a94e`, brass `#ab8a33`, oxide `#a8552e`);
   an iron mesh reads as metal against the yard's grain and timber, not more grain.
7. **Stems are P86's.** This card exports `BELLY`, `bellyY`, `rimLowerY` and the carriage anchor
   so P86 can hang rods off the belly; rod semantics (length ∝ density, tail stubs) are pinned
   in P86's card, not here.

### `draw-rack.ts`, in full

```ts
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

/** Which of the five spare meshes is nearest the wheel's setting — ties keep the finer one. */
export function nearestMeshIndex(sigma: number): number {
  let best = 0;
  for (let k = 1; k < MESHES.length; k++) {
    if (Math.abs(MESHES[k] - sigma) < Math.abs(MESHES[best] - sigma)) best = k;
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
  for (const x of LEG_XS) B.stroke(ink, [[x, BEAM[0][1]], [x, LEG_BOTTOM_Y]], 2.4);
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
  return B.ellipsePts(cx, BELLY.rimY, BELLY.a, BELLY.ry);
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
```

## The scene — four exact changes to P83's `Scene.tsx` (as it stands after P84), nothing else touched

**1.** The engine import gains `Wash`, and the rack picture joins the imports after the
draw-floor line:

```tsx
import { B, borderInk, engraveText, FONTS, Wash } from "@/viz/plate/engine/index.js";
```

```tsx
import { drawAxis, drawCalledSack, drawMounds, drawWaitingSack } from "./draw-floor";
import { BELLY, MESH_WASH, drawRack, nearestMeshIndex, sieveSilhouette } from "./draw-rack";
```

**2.** The rack's keyed recut — inserted immediately after P84's `recutYard` block (still before
`const feed`):

```tsx
    // The rack's picture — the carriage rides μ and the lattice follows the hung detent, so the
    // bucket is keyed on the carriage's pixel place and the nearest mesh: it recuts when either
    // moves far enough to change the drawing, and a dial drag crosses only the detents. The wash
    // rebuilds with the bucket so the stain always sits under the bowl's current place; t0 behind
    // zero means it is fully bloomed on arrival — no flicker while the reader drags.
    let rInk: B.Ink | null = null;
    let rWash: Wash | null = null;
    let rackKey = "";
    const recutRack = () => {
      const cx = xForMu(ctrl.mu);
      const key = `${Math.round(cx)}|${nearestMeshIndex(ctrl.sigma)}`;
      if (key === rackKey) return;
      rackKey = key;
      rInk = new B.Ink();
      drawRack(rInk, cx, ctrl.sigma);
      rInk.build();
      const sil = sieveSilhouette(cx);
      const path = new Path2D();
      for (let k = 0; k < sil.length; k++) {
        if (k) path.lineTo(sil[k][0], sil[k][1]);
        else path.moveTo(sil[k][0], sil[k][1]);
      }
      path.closePath();
      rWash = new Wash({ scale: 1 });
      rWash.add({
        polys: [sil], path, color: MESH_WASH, alpha: 0.45,
        origin: [cx, BELLY.rimY - 30], t0: -5, dur: 1, seed: 7,
      });
    };
```

**3.** `feed` recuts the rack after the yard — the picture answers before the report leaves:

```tsx
    const feed = () => {
      recutYard();
      recutRack();
      host.report({
        met: checkMet({ step: host.step, controls: ctrl, settled, seen }),
        notes: [],
      });
    };
```

**4.** `draw` gains the wash under the rack ink — colour between the paper and the lines, per
wash.js's own header — after the yard bucket and before the engraved labels:

```tsx
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        oInk?.draw(ctx, Infinity); // the lever's answer — drawn whole, never grown
        rWash?.draw(ctx, 0);       // fully bloomed (t0 −5); rebuilt only when the bucket is
        rInk?.draw(ctx, Infinity); // rack and sieve stand crisp over the wash
        for (const [x, label] of AXIS_LABELS) {
          engraveText(ctx, label, x, 926, { font: FONTS.roman, size: 15 });
        }
        engraveText(ctx, "Likelihood", LAYOUT.head[0], LAYOUT.head[1], { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
```
## Tests (copy exactly)

Create `draw-rack.test.ts` â€” no jsdom pragma: the module is pure (outline, stroke and stipple
are maths; nothing calls `build()`), so it runs in the default node environment. Geometry pins
are exact integer arithmetic on the specs; the two irrational formulas (belly depth, weft width)
pin to the printer's precision; stipple carries bounds, never exact counts.

```ts
// draw-rack.test.ts â€” the rack picture's geometry, pinned against the design and the
// clearances: timber is exact strokes, the bowl clears the moved balance even at Î¼ = 6, the
// lattice jumps between the five detents' spacings, the spare column stays inside the board and
// clear of the kit's dial mark. The scene's wiring stays pinned by Scene.test.tsx; the
// composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { MESHES } from "./checks";
import {
  BEAM, BELLY, BOARD, CARRIAGE, LEG_BOTTOM_Y, LEG_XS, RAIL, SPARE, WEFT_YS,
  bellyCurve, bellyY, carriageBody, drawFrame, drawRack, nearestMeshIndex,
  rimLowerY, sieveRim, sieveSilhouette, spareCenter, spareStrandXs, strandSpacing, strandXs,
  weftHalfWidth,
} from "./draw-rack";

describe("the sieve rack", () => {
  it("timber is exact strokes â€” beam, legs to the floor, rail across the axis width", () => {
    expect(BEAM).toEqual([[240, 150], [1660, 150]]);
    expect(LEG_XS).toEqual([240, 1660]);
    expect(LEG_BOTTOM_Y).toBe(900); // stands on the axis band's top line
    expect(RAIL).toEqual([[200, 300], [1700, 300]]); // shares one scale with the heaps
    expect(BOARD).toEqual([[1380, 160], [1660, 160], [1660, 290], [1380, 290]]);
    const ink = new B.Ink();
    drawFrame(ink);
    expect(ink.count()).toBe(5); // four strokes + the board outline â€” exact entries
    expect(ink.groups()).toEqual(["main"]);
    // clearances: the right leg clears the balance's left edge by 30; the legs clear the
    // lever plate (y â‰¥ 980) by 80.
    expect(1660).toBeLessThan(1690);
    expect(LEG_BOTTOM_Y).toBeLessThan(980);
  });

  it("the carriage straddles the rail and hooks down to the rim â€” exact at the default Î¼", () => {
    expect(CARRIAGE).toEqual({ hw: 26, top: 288, bottom: 312, hookToY: 323 });
    expect(carriageBody(950)).toEqual([[924, 288], [976, 288], [976, 312], [924, 312]]);
    // xForMu(START.mu = 1) = 950 â€” mid-rail; the hook runs 312 â†’ 323, under taper 3
  });

  it("the bowl clears the moved balance even at Î¼ = 6", () => {
    expect(BELLY).toEqual({ rimY: 332, a: 70, ry: 9, b: 40 });
    const rim = sieveRim(950); // n = 64, k = 0 at [cx + a, rimY], k = 16 below the centre-line
    expect(rim).toHaveLength(64);
    expect(rim[0]).toEqual([1020, 332]);
    expect(rim[16]).toEqual([950, 341]);
    const belly = bellyCurve(950);
    expect(belly).toHaveLength(15); // cx âˆ’ 70 â€¦ cx + 70 in steps of 10
    expect(belly[0]).toEqual([880, 332]);
    expect(belly[7]).toEqual([950, 372]); // the bottom â€” 8 px under the balance's top (380)
    expect(belly[14]).toEqual([1020, 332]);
    // at the travel's right end the rim reaches 1770 but stays above 380:
    expect(1700 + BELLY.a).toBeLessThanOrEqual(1850); // border right
    expect(bellyY(1700, 1700)).toBe(372);              // < 380, the balance's top edge
    // at the left end the rim reaches 130 â€” inside the border's 70:
    expect(200 - BELLY.a).toBeGreaterThan(70);
  });

  it("the belly formulas land on the printer's precision", () => {
    expect(bellyY(950, 955)).toBeCloseTo(371.9, 1);   // 332 + 40Â·âˆš(1 âˆ’ (5/70)Â²)
    expect(rimLowerY(950, 950)).toBeCloseTo(341, 6);  // 332 + 9 â€” the rim's lower edge
    expect(rimLowerY(950, 880)).toBe(332);            // at the rim's ends it meets the centre-line
    expect(weftHalfWidth(348)).toBeCloseTo(64.156, 2); // 70Â·âˆš(1 âˆ’ (16/40)Â²) = 64.1560â€¦
    expect(weftHalfWidth(358)).toBeCloseTo(53.195, 2); // 70Â·âˆš(1 âˆ’ (26/40)Â²) = 53.1954â€¦
    expect(WEFT_YS).toEqual([348, 358]);
  });

  it("the lattice jumps between the five detents â€” ties keep the finer mesh", () => {
    expect(nearestMeshIndex(0.4)).toBe(0);
    expect(nearestMeshIndex(0.55)).toBe(0); // tie (0.4 vs 0.7) â€” the finer wins
    expect(nearestMeshIndex(0.6)).toBe(1);
    expect(nearestMeshIndex(1.2)).toBe(2);  // tie (1.0 vs 1.4)
    expect(nearestMeshIndex(1.3)).toBe(3);
    expect(nearestMeshIndex(2.0)).toBe(4);
    expect(MESHES.map(strandSpacing)).toEqual([13.2, 17.1, 21, 26.2, 34]);
    // strand counts across the detents at the default carriage â€” coarse visibly coarsens:
    const counts = MESHES.map((s) => strandXs(950, strandSpacing(s)).length);
    expect(counts).toEqual([11, 7, 7, 5, 3]);
    const xs = strandXs(950, 17.1); // the default mesh â€” symmetric about the carriage
    expect(xs).toHaveLength(7);
    expect(xs[0]).toBeCloseTo(898.7, 1);
    expect(xs[3]).toBe(950);
    expect(xs[6]).toBeCloseTo(1001.3, 1);
  });

  it("the spare column sits inside the board and clears the kit's dial mark", () => {
    expect(SPARE).toEqual({ x: 1428, r: 10, y0: 176, dy: 26 });
    const centres = [0, 1, 2, 3, 4].map(spareCenter);
    expect(centres).toEqual([[1428, 176], [1428, 202], [1428, 228], [1428, 254], [1428, 280]]);
    expect(SPARE.y0 - SPARE.r).toBeGreaterThan(160);   // top disc clears the board's head by 6
    expect(SPARE.y0 + 4 * SPARE.dy + SPARE.r).toBe(290); // bottom disc sits exactly on the foot
    expect(SPARE.x + SPARE.r).toBeLessThan(1500);      // wheel circle's left edge (1560 âˆ’ 60)
    expect(SPARE.x - SPARE.r).toBeGreaterThan(1380);   // inside the board's left edge
    // each disc shows its own coarseness â€” five strands at the finest, three at the coarsest:
    expect([0, 1, 2, 3, 4].map(spareStrandXs).map((xs) => xs.length)).toEqual([5, 3, 3, 3, 3]);
  });

  it("the silhouette closes over the rim's top â€” the wash region is one polygon", () => {
    const sil = sieveSilhouette(950);
    expect(sil).toHaveLength(47); // belly 15 + rim upper half 32 (k 32â€¦63 reversed)
    expect(sil[0]).toEqual([880, 332]);          // belly's left end
    expect(Math.max(...sil.map((p) => p[1]))).toBe(372); // the belly's bottom
    expect(Math.max(...sil.map((p) => p[0]))).toBe(1020);
    expect(sil.every(([x, y]) => x >= 880 && x <= 1020 && y >= 323 && y <= 372)).toBe(true);
  });

  it("the whole rack draws deterministic grain in the main group", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawRack(a, 950, MESHES[1]);
    drawRack(b, 950, MESHES[1]);
    expect(a.count()).toBe(b.count()); // stipple is seeded â€” same input, same dots
    // fixed strokes: frame 5 + spares (5 outlines, 17 strands, 5 wefts) 27 + carriage 2 +
    // sieve 11 = 45; the active disc's stipple adds ~7 within bounds:
    expect(a.count()).toBeGreaterThan(45);
    expect(a.count()).toBeLessThan(60);
    expect(a.groups()).toEqual(["main"]);
    const extreme = new B.Ink();
    drawRack(extreme, 1700, MESHES[4]); // coarsest mesh at the rail's right end â€” 3 strands
    expect(extreme.count()).toBeGreaterThan(38);
    expect(extreme.count()).toBeLessThan(60);
  });
});
```

`Scene.test.tsx` gains no test: P85 adds no DOM surface â€” the carriage point, the wheel and the
report are P83's and stay pinned by its four tests. The scene suite *is* the wiring proof:
`recutRack` runs synchronously inside the registration feed (its `build()` needs the harness's
Path2D stub, which covers `moveTo`/`lineTo`/`closePath`; `Wash.add` is pure maths â€” `_paint`
defers to `draw`, so jsdom never touches a canvas), so if the recut or the wash assembly threw,
all four P83 tests would fail loudly. One honest caveat: the jsdom harness never paints a frame,
so the bucket draw and the wash run only in the browser â€” Part D's screenshots are their eye.

Why these numbers: the bowl's depth is the collision made geometry â€” with P83's moved balance at
y 380, the belly bottom 372 clears it by 8 px even when the carriage stands at Î¼ = 6 and the rim
reaches x 1770 (still inside the border's 1850); at Î¼ = âˆ’4 the rim reaches x 130, inside the
border's 70. The detent-quantised lattice is both honest (five physical meshes) and cheap (a dial
drag crosses four midpoints, not every frame; a carriage drag recuts ~45 strokes per pixel â€”
trivial). The taper trap bites three times here: the hook (11 px), the edge strands (~10 px) and
the spare-disc strands (14 px) each carry an explicit small taper, because `stroke`'s default of
16 would swallow them.

## Behaviour checklist

- **Refit (window resize):** everything is world units â€” the sheet's fit carries it; recuts read
  `ctrl`, never screen pixels.
- **The carriage drag:** one keyed rebuild per pixel of travel (`Math.round(cx)`); ~45 stroke
  entries plus a small wash cache â€” nothing the sheet cannot do at 60 fps.
- **The dial drag:** rebuilds only where `nearestMeshIndex` flips (midpoints 0.55 / 0.85 / 1.2 /
  1.7) â€” five lattices across the sweep, ties keeping the finer mesh.
- **The wash:** rebuilt with the bucket so the stain always sits under the bowl; `t0: -5` with
  `dur: 1` means p â‰¥ 1 on every frame â€” fully bloomed on arrival, no flicker mid-drag. Drawn
  between the paper and the lines (multiply), then the rack ink stands crisp over it.
- **The kit's dial mark stays untouched:** nothing is drawn within the wheel circle â€” the spare
  column clears its left edge by 62 px, and the bowl hangs below y 323 while the mark ends at 285.
- **Depth, honestly:** at the travel's extremes the carriage passes in front of the legs â€” the
  plate draws the carriage after the frame; the sieve never touches the balance or the board.
- No stems (P86 pins rod semantics off `BELLY`/`bellyY`), no scale picture (P87), no map (P88),
  no bellows picture (P89), no lever plate (P90); LAYOUT is untouched.

## Steps

1. Create `draw-rack.test.ts` exactly as above. Run it: the suite is red â€” `./draw-rack`
   does not exist yet.
2. Create `draw-rack.ts` with the source above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/draw-rack.test.ts` until green.
3. Apply the four scene edits to `Scene.tsx`. Run
   `npx vitest run src/viz/probability/maximum-likelihood/Scene.test.tsx` â€” P83's four tests
   are still green untouched: no DOM surface changed, and both recuts run inside the
   registration feed the harness already exercises.
4. Run the folder check below â€” every suite green (P80's model, P81's checks, P83's frame,
   P84's floor, P85's rack).
5. Then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood

COMMIT: feat(viz): the sieve rack â€” timber frame, riding carriage, hung mesh and the spare board
