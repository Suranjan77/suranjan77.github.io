# Card P47: the chalk wall, red chalk bell and spread comparison

Owner: qwen. Depends on: P46.

## Goal

Draw the plaster chalk wall at `(1430, 130)–(1830, 830)`: blank on step 1, and from step 2 onward carrying 1,500 sack weights chalked as stacked tally strokes across 48 columns. When `scoops >= 5` (steps 4–6), shade the tally with `Wash` and draw the exact normal curve `N(μ, σ²/n)` in red chalk over it; when `scoops === 30` (steps 5–6), engrave `σ/√30` beneath the axis alongside a compact comparison bar showing the ~5.5× narrowing against the parent's spread. Create `draw-chalk-wall.ts` and `draw-chalk-wall.test.ts`, and wire it into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 231–234, 265–274, 276–280 — plaster wall, 48 tally columns, 1,500 sacks seeded, normal curve `N(μ, σ²/n)` in red chalk computed from the parent (not fitted), `σ/√30 ≈ 0.033` and 5½× narrowing comparison at n = 30.
- `src/viz/probability/lln-and-clt/Scene.tsx` — `LAYOUT.wall`, `grain`, `scoops`, `wallOpen`.
- `src/viz/probability/lln-and-clt/model.ts` — `SACK_COUNT`, `TALLY_COLS`, `parentOf`, `sackWeights`, `tallyBins`.
- `src/viz/kit/math/stats.ts` lines 19–24 — `normalPdf`.

## Files

- Create: `src/viz/probability/lln-and-clt/draw-chalk-wall.ts`
- Create: `src/viz/probability/lln-and-clt/draw-chalk-wall.test.ts`
- Modify: `src/viz/probability/lln-and-clt/Scene.tsx`

## Interface — `draw-chalk-wall.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { normalPdf } from "@/viz/kit/math/stats";
import { SACK_COUNT, TALLY_COLS, parentOf, sackWeights, tallyBins, type GrainId } from "./model";

export const WALL = {
  x0: 1430,
  y0: 130,
  x1: 1830,
  y1: 830,
  plotX0: 1456,
  plotX1: 1804,
  baseY: 685,
  maxH: 465,
  sigmaLabelY: 722,
  barX0: 1520,
  barParentY: 758,
  barTallyY: 796,
  barFullW: 220,
} as const;

export const RED_CHALK = "#a83226";

export interface WallGeometry {
  bellPoints: [number, number][];
  sigmaText: string;
  tallyBarW: number;
  ratioText: string;
}

/** Expected bin count under N(μ, σ²/n) for a single tally column of width 1/TALLY_COLS. */
export function expectedColCount(x: number, mu: number, sd: number, n: number): number {
  const s = sd / Math.sqrt(n);
  if (s <= 0) return 0;
  return (SACK_COUNT / TALLY_COLS) * normalPdf(x, mu, s);
}

/** Width of the tally spread bar relative to WALL.barFullW (220 / √n). */
export function spreadBarWidth(n: number): number {
  return WALL.barFullW / Math.sqrt(Math.max(1, n));
}

/** Cut the plaster wall frame, 48-column chalk tallies, Wash shading and spread bar into `ink` / `wash`. */
export function drawChalkWall(
  ink: B.Ink,
  wash: Wash,
  opts: { wallOpen: boolean; grain: GrainId; scoops: number },
): WallGeometry {
  const { x0, y0, x1, y1, plotX0, plotX1, baseY, maxH, barX0, barParentY, barTallyY, barFullW } = WALL;
  const parent = parentOf(opts.grain);
  const targetSd = parent.sd / Math.sqrt(Math.max(1, opts.scoops));

  // Plaster wall frame and baseline axis.
  B.outline(ink, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { w: 1.8 });
  B.stroke(ink, [[plotX0 - 6, baseY], [plotX1 + 6, baseY]], 1.4, { taper: 2 });

  const bellPoints: [number, number][] = [];
  const tallyBarW = spreadBarWidth(opts.scoops);
  const ratioText = `${Math.sqrt(opts.scoops).toFixed(1)}× narrower`;
  const sigmaText = `σ/√${opts.scoops} = ${targetSd.toFixed(3)}`;

  if (!opts.wallOpen) {
    return { bellPoints, sigmaText, tallyBarW, ratioText };
  }

  const weights = sackWeights(opts.grain, opts.scoops);
  const bins = tallyBins(weights, TALLY_COLS);
  const showBell = opts.scoops >= 5;
  const expectedPeak = showBell ? expectedColCount(parent.mean, parent.mean, parent.sd, opts.scoops) : 0;
  const scaleMax = Math.max(1, bins.maxCount, expectedPeak);
  const colW = (plotX1 - plotX0) / TALLY_COLS;

  // Tally columns: stacked horizontal chalk strokes per column.
  const washPoly: [number, number][] = [[plotX0, baseY]];
  for (let c = 0; c < TALLY_COLS; c++) {
    const count = bins.counts[c];
    const cx0 = plotX0 + c * colW + 0.9;
    const cx1 = plotX0 + (c + 1) * colW - 0.9;
    const h = (count / scaleMax) * maxH;
    washPoly.push([plotX0 + c * colW, baseY - h], [plotX0 + (c + 1) * colW, baseY - h]);
    if (count <= 0) continue;
    const strokes = Math.max(1, Math.round((count / scaleMax) * 30));
    for (let k = 0; k < strokes; k++) {
      const y = baseY - 3 - ((k + 0.5) / strokes) * Math.max(4, h - 4);
      B.stroke(ink, [[cx0, y], [cx1, y - 0.8]], 1.1, { taper: 1 });
    }
  }
  washPoly.push([plotX1, baseY]);

  if (showBell) {
    wash.add({ polys: [washPoly], color: PIGMENT.probability, alpha: 0.22 });
    const samples = 96;
    for (let i = 0; i <= samples; i++) {
      const xVal = i / samples;
      const expected = expectedColCount(xVal, parent.mean, parent.sd, opts.scoops);
      const px = plotX0 + xVal * (plotX1 - plotX0);
      const py = baseY - (expected / scaleMax) * maxH;
      bellPoints.push([px, py]);
    }
  }

  // Spread-comparison bars at n = 30 (parent σ vs tally σ/√30).
  if (opts.scoops === 30) {
    B.stroke(ink, [[barX0, barParentY], [barX0 + barFullW, barParentY]], 1.8, { taper: 2 });
    B.stroke(ink, [[barX0, barParentY - 6], [barX0, barParentY + 6]], 1.2, { taper: 1 });
    B.stroke(ink, [[barX0 + barFullW, barParentY - 6], [barX0 + barFullW, barParentY + 6]], 1.2, { taper: 1 });

    B.stroke(ink, [[barX0, barTallyY], [barX0 + tallyBarW, barTallyY]], 2.2, { taper: 2 });
    B.stroke(ink, [[barX0, barTallyY - 6], [barX0, barTallyY + 6]], 1.2, { taper: 1 });
    B.stroke(ink, [[barX0 + tallyBarW, barTallyY - 6], [barX0 + tallyBarW, barTallyY + 6]], 1.2, { taper: 1 });
  }

  return { bellPoints, sigmaText, tallyBarW, ratioText };
}
```

## Scene wiring (`Scene.tsx` edits)

1. Import `Wash` from `@/viz/plate/engine/index.js` and `{ RED_CHALK, WALL, drawChalkWall, type WallGeometry }` from `./draw-chalk-wall`.
2. Maintain `let wallInk: B.Ink | null = null;`, `let wallWash: Wash | null = null;`, and `let wallGeo: WallGeometry | null = null;`.
3. Helper `rebuildWall()` creates `wallInk = new B.Ink()` and `wallWash = new Wash()`, stores `wallGeo = drawChalkWall(wallInk, wallWash, { wallOpen, grain, scoops })`, calls `wallInk.instant("main")` and `wallInk.build()`.
4. Call `rebuildWall()` inside `cut()`, `host.onStep`, `watchCrank` (when `snapped !== crankIdx`), and `watchShelf` (when `grain` changes).
5. In `draw(ctx)`:
   - Draw `wallWash?.draw(ctx, Infinity);` BEFORE `wallInk?.draw(ctx, Infinity);`.
   - If `!wallOpen`, engrave `"wall blank"` at `((WALL.x0 + WALL.x1) / 2, 440)` (`{ font: FONTS.roman, size: 20, italic: true }`).
   - If `wallOpen && wallGeo && wallGeo.bellPoints.length > 1`, stroke `wallGeo.bellPoints` in `RED_CHALK` (`ctx.lineWidth = 2.2`, `ctx.lineCap = "round"`).
   - If `wallOpen && scoops === 30 && wallGeo`, engrave `wallGeo.sigmaText` at `((WALL.x0 + WALL.x1) / 2, WALL.sigmaLabelY)` (`{ font: FONTS.roman, size: 17, italic: true }`), `"parent σ"` at `(WALL.barX0 - 10, WALL.barParentY + 5)` (`align: "right"`, `size: 14`), and `` `tally (${wallGeo.ratioText})` `` at `(WALL.barX0 + wallGeo.tallyBarW + 10, WALL.barTallyY + 5)` (`align: "left"`, `size: 14`).

## Behaviour checklist

- **Refit on resize:** `wallInk` and `wallWash` are world-space and rebuilt inside `build()`.
- **Focus-leave stops gestures:** unchanged from P43.
- **`sheet.invalidate()` triggers:** `watchCrank`, `watchShelf`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/probability/lln-and-clt/draw-chalk-wall.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { WALL, drawChalkWall, expectedColCount, spreadBarWidth } from "./draw-chalk-wall";
import { parentOf } from "./model";

describe("draw-chalk-wall", () => {
  it("stays inside the plate border (x1 = 1830 < 1850)", () => {
    expect([WALL.x0, WALL.y0, WALL.x1, WALL.y1]).toEqual([1430, 130, 1830, 830]);
    expect(WALL.x1).toBeLessThan(1850);
  });

  it("computes the exact normal peak count and √30 bar narrowing", () => {
    const exp = parentOf("skewed");
    expect(expectedColCount(exp.mean, exp.mean, exp.sd, 5)).toBeCloseTo(153.1, 0);
    expect(expectedColCount(exp.mean, exp.mean, exp.sd, 30)).toBeCloseTo(374.9, 0);
    expect(spreadBarWidth(30)).toBeCloseTo(40.17, 2);
  });

  it("leaves the wall blank on step 1, draws tallies at n = 1, and adds the bell from n = 5", () => {
    const blankInk = new B.Ink();
    const blankGeo = drawChalkWall(blankInk, new Wash(), { wallOpen: false, grain: "skewed", scoops: 1 });
    expect(blankInk.count()).toBe(2); // frame + baseline only
    expect(blankGeo.bellPoints).toHaveLength(0);

    const n1Ink = new B.Ink();
    const n1Geo = drawChalkWall(n1Ink, new Wash(), { wallOpen: true, grain: "skewed", scoops: 1 });
    expect(n1Ink.count()).toBeGreaterThan(100);
    expect(n1Geo.bellPoints).toHaveLength(0);

    const n5Geo = drawChalkWall(new B.Ink(), new Wash(), { wallOpen: true, grain: "skewed", scoops: 5 });
    expect(n5Geo.bellPoints).toHaveLength(97);

    const n30Geo = drawChalkWall(new B.Ink(), new Wash(), { wallOpen: true, grain: "skewed", scoops: 30 });
    expect(n30Geo.sigmaText).toBe("σ/√30 = 0.033");
    expect(n30Geo.ratioText).toBe("5.5× narrower");
  });
});
```

## Steps

1. Create `draw-chalk-wall.test.ts` and run it — red.
2. Create `draw-chalk-wall.ts` and run `npx vitest run src/viz/probability/lln-and-clt/draw-chalk-wall.test.ts` — green.
3. Wire `drawChalkWall`, `wallWash`, red chalk bell and `σ/√30` labels into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): draw chalk wall tallies, red chalk bell and spread comparison
