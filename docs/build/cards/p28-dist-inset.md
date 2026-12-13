# Card P28: the Fig. 3 inset — five equally spaced drops, unequal landings (step 6 only)

Owner: qwen. Depends on: P27.

## Goal

Draw the Fig. 3 cut panel in the upper-right margin `[1560, 150, 1834, 420]`, appearing
at step 6 only (`showInset === true`). Inside the panel, engrave the bimodal cumulative
distribution `F(x)`, five equally spaced horizontal drops from `INSET_US`
(`[0.1, 0.3, 0.5, 0.7, 0.9]`) meeting steep and flat stretches of the curve, and five
vertical drops landing at visibly unequal gaps on a little x-axis below, labelled
*Fig. 3* and *equal drops, unequal landings*. Create `draw-inset.ts` and
`draw-inset.test.ts`, and wire them into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 154–156, 188–190 — Fig. 3 inset upper right, five
  equally spaced drops meeting steep and flat stretches of the curve, unequal landing gaps
  on a little axis below, appears at step 6 only.
- `docs/build/cards/p20-dist-model.md` — `INSET_US`, `WINDOW`, `distributions.bimodal`.
- `docs/build/cards/p23-dist-scene-frame.md` — `LAYOUT.inset` (`[1560, 150, 1834, 420]`,
  clearing the inner border rule at `1841` by 7 px).

## Files

- Create: `src/viz/probability/distributions-and-sampling/draw-inset.ts`
- Create: `src/viz/probability/distributions-and-sampling/draw-inset.test.ts`
- Modify: `src/viz/probability/distributions-and-sampling/Scene.tsx`

## Interface — `draw-inset.ts`

```ts
// draw-inset.ts — Fig. 3 cut panel at [1560, 150, 1834, 420] (step 6 only): five equally
// spaced drops from a flat u-line meeting the bimodal F(x) curve and landing at unequal
// gaps on a little x-axis below. Pure: strokes into a B.Ink, no DOM.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { INSET_US, WINDOW, distributions } from "./model";

export const INSET = {
  x0: 1560,
  y0: 150,
  x1: 1834,
  y1: 420,
  plotX0: 1600,
  plotX1: 1825,
  plotY0: 195,
  plotY1: 355,
  axisY: 375,
  samples: 60,
  dotR: 2.2,
} as const;

/** Maps x in WINDOW [-4, 4] to inset plot x in [1600, 1825]. */
export const xInInset = (x: number): number =>
  INSET.plotX0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (INSET.plotX1 - INSET.plotX0);

/** Maps u in [0, 1] to inset plot y (0 at 355, 1 at 195). */
export const yInInset = (u: number): number => INSET.plotY1 - u * (INSET.plotY1 - INSET.plotY0);

/** Cuts the panel frame (1), u-line (1), x-axis (1), bimodal F(x) curve (1), and 5 drops × 3 entries = 19 entries. */
export function drawInset(ink: B.Ink): void {
  const { x0, y0, x1, y1, plotX0, plotX1, plotY0, plotY1, axisY, samples, dotR } = INSET;
  const d = distributions.bimodal;

  B.outline(
    ink,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    { w: 1.4 },
  );
  B.stroke(ink, [[plotX0, plotY0], [plotX0, plotY1]], 1.0, { taper: 2 });
  B.stroke(ink, [[plotX0, axisY], [plotX1, axisY]], 1.2, { taper: 2 });

  const curve: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / samples;
    curve.push([xInInset(x), yInInset(d.cdf(x))]);
  }
  B.stroke(ink, curve, 1.6, { taper: 3 });

  for (const u of INSET_US) {
    const lx = xInInset(d.quantile(u));
    const ly = yInInset(u);
    B.stroke(ink, [[plotX0, ly], [lx, ly]], 0.85, { taper: 2 });
    B.stroke(ink, [[lx, ly], [lx, axisY]], 0.85, { taper: 2 });
    ink.dot(lx, axisY, dotR);
  }
}

/** Engraves the panel title and caption inside the Fig. 3 frame. */
export function labelInset(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "Fig. 3", INSET.x0 + 14, INSET.y0 + 24, {
    font: FONTS.roman,
    size: 16,
    italic: true,
    align: "left",
  });
  engraveText(ctx, "equal drops, unequal landings", (INSET.x0 + INSET.x1) / 2, INSET.y1 - 16, {
    font: FONTS.roman,
    size: 14,
    italic: true,
  });
}
```

## Scene.tsx edits (4 exact changes)

1. Add import after `./draw-floor-bins`:
   ```tsx
   import { drawInset, labelInset } from "./draw-inset";
   ```
2. Inside `mount`, add `insetInk` (cut once on mount and in `build()`):
   ```tsx
   let insetInk: B.Ink | null = null;
   const cutInset = () => {
     insetInk = new B.Ink();
     drawInset(insetInk);
     insetInk.instant("main");
     insetInk.build();
   };
   ```
3. Call `cutInset()` on mount and in `build()`. Remove the final temporary `void showInset;`
   line.
4. Inside `draw(ctx)`, after `labelFloor(ctx)`, add:
   ```tsx
   if (showInset) {
     insetInk?.draw(ctx, Infinity);
     labelInset(ctx);
   }
   ```

## Behaviour checklist

- **Refit on resize:** `build()` recuts `insetInk`; `labelInset` renders in world
  coordinates inside `draw(ctx)`.
- **Focus-leave mid-gesture:** no interactive controls in the inset; panel visibility
  follows step 6 (`showInset`) only.
- **`sheet.invalidate()` triggers:** `host.onStep` updates `showInset` and calls
  `host.sheet.invalidate()`.

## Tests (copy exactly)

Create `src/viz/probability/distributions-and-sampling/draw-inset.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { INSET_US, distributions } from "./model";
import { INSET, drawInset, xInInset, yInInset } from "./draw-inset";

describe("draw-inset (Fig. 3)", () => {
  it("stays inside the plate's right border and maps WINDOW / u cleanly", () => {
    expect(INSET.x0).toBe(1560);
    expect(INSET.x1).toBe(1834);
    expect(1841 - INSET.x1).toBe(7); // clears inner border rule by 7 px
    expect(xInInset(-4)).toBe(1600);
    expect(xInInset(0)).toBe(1712.5);
    expect(xInInset(4)).toBe(1825);
    expect(yInInset(0)).toBe(355);
    expect(yInInset(1)).toBe(195);
  });

  it("cuts exactly 19 entries (frame, u-line, x-axis, curve, and 5 drops × 3)", () => {
    const ink = new B.Ink();
    drawInset(ink);
    expect(ink.count()).toBe(19);
  });

  it("places equal u-gaps at visibly unequal pixel gaps on the inset axis", () => {
    const xs = INSET_US.map((u) => xInInset(distributions.bimodal.quantile(u)));
    const gaps = [xs[1] - xs[0], xs[2] - xs[1], xs[3] - xs[2], xs[4] - xs[3]];
    // Middle gap across the flat stretch is more than twice the steep-stretch gaps
    expect(gaps[1]).toBeGreaterThan(2 * gaps[0]);
    expect(gaps[1]).toBeGreaterThan(2 * gaps[2]);
  });
});
```

## Steps

1. Create `draw-inset.test.ts` exactly as above. Run it — red.
2. Create `draw-inset.ts` with the source in Interface. Run `draw-inset.test.ts` — green.
3. Apply the four `Scene.tsx` edits and run the CHECK below.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): draw the Fig. 3 inset panel for step 6
