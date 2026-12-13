# Card P27: the floor, forty bins, stippled piles and shaded density curve p(x)

Owner: qwen. Depends on: P26.

## Goal

Draw the mill floor along `y = 950` from `x = 560` to `x = 1500` with 40 shallow bin
chases (`23.5 px` each) and engraved edge labels `−4`, `0`, `4`. Stack the fallen grains
upward from `y = 950` as stippled columns (one dot per grain inside `WINDOW`, sharing a
single vertical density scale with `p(x)` so the tallest feature reaches `220 px` and
clears the ramp board's underside lip by `20 px`). From step 3 onward (`showDensity`),
engrave the true density curve `p(x)` over the pile and shade the area beneath it with
`Wash` in `PIGMENT.probability`. Create `draw-floor-bins.ts` and
`draw-floor-bins.test.ts`, and wire them into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 149–153, 158 — floor flagging along `y = 950` from
  `x = 560` to `x = 1500`, 40 bins (`23.5` wide), stippled columns, `p(x)` curve and
  `Wash` shading at step 3, labels `−4` at `(560, 985)` and `4` at `(1500, 985)`.
- `docs/build/cards/p20-dist-model.md` — `BIN_COUNT`, `PILE_N`, `WINDOW`, `binWidth`,
  `peakDensity`, `pileCounts`, `type Distribution`.
- `src/viz/plate/engine/wash.js` lines 34–43 — `new Wash({ scale: 1.5 })`, `wash.add(...)`.
- `src/viz/plate/sheet.js` lines 26–30 — `PIGMENT.probability` (`'#c8912e'`).

## Files

- Create: `src/viz/probability/distributions-and-sampling/draw-floor-bins.ts`
- Create: `src/viz/probability/distributions-and-sampling/draw-floor-bins.test.ts`
- Modify: `src/viz/probability/distributions-and-sampling/Scene.tsx`

## Interface — `draw-floor-bins.ts`

```ts
// draw-floor-bins.ts — floor flagging, 40 bin chases, stippled grain columns, true
// density curve p(x), and Wash shading under p(x). Pure geometry helpers + Ink/Wash builders.
import { B, Wash, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { BIN_COUNT, PILE_N, WINDOW, binWidth, peakDensity, type Distribution } from "./model";

export const FLOOR = {
  x0: 560,
  x1: 1500,
  y: 950,
  chaseDepth: 10,
  binW: 23.5,
  maxPileH: 220,
  perRow: 4,
  dotR: 1.0,
  curveSamples: 80,
  labelY: 985,
} as const;

/** Maps x in WINDOW [-4, 4] to floor world x in [560, 1500]. */
export const xToFloor = (x: number): number =>
  FLOOR.x0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (FLOOR.x1 - FLOOR.x0);

/** Shared density scale ceiling so the full 2,000-grain pile and p(x) share one vertical axis. */
export function scalePeak(d: Distribution, fullCounts: readonly number[]): number {
  let maxFull = 0;
  for (const c of fullCounts) if (c > maxFull) maxFull = c;
  return Math.max(peakDensity(d), maxFull / (binWidth() * PILE_N), 1e-9);
}

/** Vertical height (px) for a density value under fPeak (clamped to maxPileH). */
export const heightForDensity = (density: number, fPeak: number): number =>
  Math.min(FLOOR.maxPileH, (density / fPeak) * FLOOR.maxPileH);

/** Cuts the floor flagging (top line, bottom line, and 41 shallow bin chases = 43 entries). */
export function drawFloor(ink: B.Ink): void {
  const { x0, x1, y, chaseDepth, binW } = FLOOR;
  B.stroke(ink, [[x0, y], [x1, y]], 1.6, { taper: 3 });
  B.stroke(ink, [[x0, y + chaseDepth], [x1, y + chaseDepth]], 1.0, { taper: 3 });
  for (let i = 0; i <= BIN_COUNT; i++) {
    const x = x0 + i * binW;
    B.stroke(ink, [[x, y], [x, y + chaseDepth]], 0.9, { taper: 2 });
  }
}

/** Cuts one stipple dot per grain in each bin column, growing upward from y = 950. */
export function drawPile(ink: B.Ink, counts: readonly number[], fPeak: number): void {
  const bw = binWidth();
  const colOffsets = [-6.75, -2.25, 2.25, 6.75];
  for (let b = 0; b < BIN_COUNT; b++) {
    const c = counts[b] ?? 0;
    if (c <= 0) continue;
    const h = heightForDensity(c / (bw * PILE_N), fPeak);
    const rows = Math.ceil(c / FLOOR.perRow);
    const rowStep = rows > 1 ? Math.max(1.2, (h - 2) / (rows - 1)) : 0;
    const cx = FLOOR.x0 + (b + 0.5) * FLOOR.binW;
    for (let i = 0; i < c; i++) {
      const row = Math.floor(i / FLOOR.perRow);
      const col = i % FLOOR.perRow;
      const py = Math.max(FLOOR.y - FLOOR.maxPileH, FLOOR.y - 2 - row * rowStep);
      ink.dot(cx + colOffsets[col], py, FLOOR.dotR);
    }
  }
}

/** Samples the density curve p(x) in world coordinates across WINDOW. */
export function densityCurvePoints(d: Distribution, fPeak: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= FLOOR.curveSamples; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / FLOOR.curveSamples;
    pts.push([xToFloor(x), FLOOR.y - heightForDensity(d.pdf(x), fPeak)]);
  }
  return pts;
}

/** Cuts the true density curve p(x) over the pile (1 stroke entry). */
export function drawDensityCurve(ink: B.Ink, d: Distribution, fPeak: number): void {
  B.stroke(ink, densityCurvePoints(d, fPeak), 2.0, { taper: 4 });
}

/** Builds a Wash shading the area under p(x) in the probability track pigment. */
export function buildDensityWash(d: Distribution, fPeak: number): Wash {
  const curve = densityCurvePoints(d, fPeak);
  const poly: [number, number][] = [...curve, [FLOOR.x1, FLOOR.y], [FLOOR.x0, FLOOR.y]];
  const path = B.toPath([{ pts: poly, closed: true }]);
  const wash = new Wash({ scale: 1.5 });
  wash.add({
    path,
    polys: [poly],
    color: PIGMENT.probability,
    alpha: 0.34,
    t0: 0,
    dur: 0.01,
    seed: 11,
  });
  return wash;
}

/** Engraves the window edge labels −4, 0, and 4 along the floor edge. */
export function labelFloor(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "−4", FLOOR.x0, FLOOR.labelY, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "0", xToFloor(0), FLOOR.labelY, { font: FONTS.roman, size: 18 });
  engraveText(ctx, "4", FLOOR.x1, FLOOR.labelY, { font: FONTS.roman, size: 18 });
}
```

## Scene.tsx edits (4 exact changes)

1. Import `pileCounts` from `./model` and add import after `./draw-ramp-board`:
   ```tsx
   import {
     buildDensityWash,
     drawDensityCurve,
     drawFloor,
     drawPile,
     labelFloor,
     scalePeak,
   } from "./draw-floor-bins";
   ```
   Also import `Wash` from `@/viz/plate/engine/index.js` for the local type annotation.
2. Inside `mount`, precompute `fullCountsByBoard` and `peakByBoard` for the three boards,
   and add cached `floorInk`, `pileInk`, `densityInk`, `densityWash`:
   ```tsx
   const xsByBoard: Record<DistributionId, readonly number[]> = {
     normal: grainsByBoard.normal.map((g) => g.x),
     exponential: grainsByBoard.exponential.map((g) => g.x),
     bimodal: grainsByBoard.bimodal.map((g) => g.x),
   };
   const peakByBoard: Record<DistributionId, number> = {
     normal: scalePeak(distributions.normal, pileCounts(xsByBoard.normal)),
     exponential: scalePeak(distributions.exponential, pileCounts(xsByBoard.exponential)),
     bimodal: scalePeak(distributions.bimodal, pileCounts(xsByBoard.bimodal)),
   };

   let floorInk: B.Ink | null = null;
   let pileInk: B.Ink | null = null;
   let pileKey = "";
   let densityInk: B.Ink | null = null;
   let densityWash: Wash | null = null;
   let densityKey = "";

   const cutFloor = () => {
     floorInk = new B.Ink();
     drawFloor(floorInk);
     floorInk.instant("main");
     floorInk.build();
   };
   const cutPile = () => {
     const k = `${board}:${n}`;
     if (k === pileKey && pileInk) return;
     pileKey = k;
     pileInk = new B.Ink();
     drawPile(pileInk, pileCounts(xsByBoard[board].slice(0, n)), peakByBoard[board]);
     pileInk.instant("main");
     pileInk.build();
   };
   const cutDensity = () => {
     const k = `${board}:${showDensity ? 1 : 0}`;
     if (k === densityKey) return;
     densityKey = k;
     if (!showDensity) {
       densityInk = null;
       densityWash = null;
       return;
     }
     densityInk = new B.Ink();
     drawDensityCurve(densityInk, distributions[board], peakByBoard[board]);
     densityInk.instant("main");
     densityInk.build();
     densityWash = buildDensityWash(distributions[board], peakByBoard[board]);
   };
   ```
3. Call `cutFloor()`, `cutPile()`, `cutDensity()` on mount and in `build()` (resetting
   `pileKey = ""`, `densityKey = ""`); call `cutPile()` inside `watchGate`; call
   `cutPile()` and `cutDensity()` inside `host.onStep`. Remove `void showDensity;` and
   `void grainsByBoard;` (keep `void showInset;` for P28).
4. Inside `draw(ctx)`, after `labelRampBoard(ctx)`, draw the wash beneath the ink, then
   floor, pile, density curve and labels:
   ```tsx
   densityWash?.draw(ctx, Infinity);
   floorInk?.draw(ctx, Infinity);
   pileInk?.draw(ctx, Infinity);
   densityInk?.draw(ctx, Infinity);
   labelFloor(ctx);
   ```

## Behaviour checklist

- **Refit on resize:** `build()` recuts `floorInk`, `pileInk`, `densityInk`, `densityWash`;
  `labelFloor` draws in world coordinates inside `draw(ctx)`.
- **Focus-leave mid-gesture:** inherited from P23 (`createHold` `blur` stops pouring,
  leaving the partial pile standing cleanly on the floor).
- **`sheet.invalidate()` triggers:** `watchGate` during pouring and `host.onStep` on step
  change (density overlay and board swap).

## Tests (copy exactly)

Create `src/viz/probability/distributions-and-sampling/draw-floor-bins.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BIN_COUNT, DEFAULT_SEED, PILE_N, distributions, drawSamples, pileCounts } from "./model";
import {
  FLOOR,
  densityCurvePoints,
  drawDensityCurve,
  drawFloor,
  drawPile,
  heightForDensity,
  scalePeak,
  xToFloor,
} from "./draw-floor-bins";

describe("draw-floor-bins", () => {
  it("spans 40 bins of 23.5 px from x = 560 to x = 1500 at y = 950", () => {
    expect(FLOOR.x1 - FLOOR.x0).toBe(BIN_COUNT * FLOOR.binW);
    expect(xToFloor(-4)).toBe(560);
    expect(xToFloor(0)).toBe(1030);
    expect(xToFloor(4)).toBe(1500);
    expect(FLOOR.y - FLOOR.maxPileH).toBe(730); // clears board underside lip (710) by 20 px
  });

  it("cuts exactly 43 floor entries (top line, bottom line, 41 bin chases)", () => {
    const ink = new B.Ink();
    drawFloor(ink);
    expect(ink.count()).toBe(43);
  });

  it("cuts one stipple dot per grain inside WINDOW", () => {
    const d = distributions.normal;
    const xs = drawSamples(d, PILE_N, DEFAULT_SEED);
    const full = pileCounts(xs);
    const fPeak = scalePeak(d, full);

    const empty = new B.Ink();
    drawPile(empty, new Array<number>(BIN_COUNT).fill(0), fPeak);
    expect(empty.count()).toBe(0);

    const fullInk = new B.Ink();
    drawPile(fullInk, full, fPeak);
    expect(fullInk.count()).toBe(PILE_N);
  });

  it("scales the true density curve p(x) within [730, 950] and cuts it as 1 stroke", () => {
    for (const d of [distributions.normal, distributions.exponential, distributions.bimodal]) {
      const full = pileCounts(drawSamples(d, PILE_N, DEFAULT_SEED));
      const fPeak = scalePeak(d, full);
      const pts = densityCurvePoints(d, fPeak);
      expect(pts).toHaveLength(FLOOR.curveSamples + 1);
      for (const [x, y] of pts) {
        expect(x).toBeGreaterThanOrEqual(FLOOR.x0);
        expect(x).toBeLessThanOrEqual(FLOOR.x1);
        expect(y).toBeGreaterThanOrEqual(FLOOR.y - FLOOR.maxPileH - 1e-9);
        expect(y).toBeLessThanOrEqual(FLOOR.y + 1e-9);
      }
      expect(heightForDensity(fPeak, fPeak)).toBe(FLOOR.maxPileH);

      const ink = new B.Ink();
      drawDensityCurve(ink, d, fPeak);
      expect(ink.count()).toBe(1);
    }
  });
});
```

## Steps

1. Create `draw-floor-bins.test.ts` exactly as above. Run it — red.
2. Create `draw-floor-bins.ts` with the source in Interface. Run
   `draw-floor-bins.test.ts` — green.
3. Apply the four `Scene.tsx` edits and run the CHECK below.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): draw the floor bins, stippled piles and shaded density curve
