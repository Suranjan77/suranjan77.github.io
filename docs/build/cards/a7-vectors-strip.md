# Card A7: vectors-and-dot-product — draw the component strip under the dial

Owner: qwen. Depends on: A6.

## Goal

Draw the ruled component strip beneath the sundial at (300, 950)–(940, 990): the same dot product counted by components `a₁b₁ + a₂b₂` stacked end-to-end from the strip's centre tick, with *a₁b₁ + a₂b₂* engraved beside it and the current dot-product value (*3.12* at start, *0* at 90°, signed negative behind) engraved at (620, 1010). Pure cuts in `draw-strip.ts`, tested in `draw-strip.test.ts`, wired into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 45–48, 76–79 — component strip coordinates and *3.12* readout.
- `docs/build/cards/a6-vectors-shadow-panel.md` — `OXIDE_RED` and `Wash` conventions.
- `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx` — `LAYOUT.strip`, `LAYOUT.valueAt`.

## Files

- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-strip.ts`
- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-strip.test.ts`
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx`

## Interface

`draw-strip.ts` exports:

- `STRIP = { x0: 300, y0: 950, x1: 940, y1: 990, midX: 620, scale: 64, valueAt: [620, 1010] as const }`
- `formatDot(v: number): string` — returns `"0"` when `Math.abs(v) < 0.005`, otherwise `−` (unicode minus `\u2212`) + `Math.abs(v).toFixed(2)` for negative, `v.toFixed(2)` for positive.
- `stripSegments(a: readonly [number, number], b: readonly [number, number]): { p1: [number, number]; p2: [number, number]; total: number }` — computes `t1 = a[0] * b[0]`, `t2 = a[1] * b[1]`, clamped to `STRIP.x0..STRIP.x1`, returning pixel x-spans `p1 = [midX, midX + t1 * scale]`, `p2 = [p1[1], p1[1] + t2 * scale]`, and `total = t1 + t2`.
- `drawComponentStrip(ink: B.Ink, wash: Wash, a: readonly [number, number], b: readonly [number, number]): void`:
  - Draws the ruled bar outline `(300, 950)–(940, 990)` and centre zero tick at `x = 620`.
  - For each non-empty segment (`|xEnd - xStart| >= 1`), adds a pale track `Wash` (positive) or `OXIDE_RED` `Wash` + cross-hatch (negative) and outlines the piece inside `y = 954..986`.
- `drawStripLabels(ctx: CanvasRenderingContext2D, dotVal: number): void`:
  - Engraves `"a₁b₁ + a₂b₂"` at `(300, 938)` (`align: "left"`, `size: 18`, `font: FONTS.roman`, `italic: true`).
  - Engraves `formatDot(dotVal)` at `(620, 1010)` (`align: "center"`, `size: 24`, `font: FONTS.roman`, `weight: 600`).

Scene wiring (`Scene.tsx`):
1. Import `{ drawComponentStrip, drawStripLabels }` from `./draw-strip`.
2. In `rebuildRod()`, call `drawComponentStrip(rodInk, panelWash, aVec, ROD)`.
3. In `draw(ctx)`, call `drawStripLabels(ctx, pair.dot)`.

## Behaviour checklist

- **Refit on resize**: world coordinates scale automatically with `sheet.layout`.
- **Focus-leave stops gestures**: pure function of `ctrl.angleDeg` and `ctrl.len`.
- **`sheet.invalidate()` triggers**: `rebuildRod()` runs on rod `a` movement and `onStep`, followed by `host.sheet.invalidate()`.

## Tests (copy exactly)

Create `src/viz/linear-algebra/vectors-and-dot-product/draw-strip.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { ROD, polar } from "./model";
import { STRIP, drawComponentStrip, formatDot, stripSegments } from "./draw-strip";

describe("draw-strip", () => {
  it("formats 3.12 at start, 0 at 90°, and unicode minus when negative", () => {
    expect(formatDot(3.1177)).toBe("3.12");
    expect(formatDot(0.001)).toBe("0");
    expect(formatDot(-1.52)).toBe("−1.52");
  });

  it("keeps segments inside the ruled bar and equals a·b", () => {
    const a = polar(30, 1.8);
    const seg = stripSegments(a, ROD);
    expect(seg.total).toBeCloseTo(3.1177, 3);
    expect(seg.p1[0]).toBe(STRIP.midX);
    expect(seg.p1[1]).toBeGreaterThan(STRIP.midX);
    expect(seg.p1[1]).toBeLessThan(STRIP.x1);

    const ink = new B.Ink();
    drawComponentStrip(ink, new Wash(), a, ROD);
    expect(ink.count()).toBeGreaterThanOrEqual(3);
  });
});
```

## Steps

1. Create `draw-strip.test.ts` and run `npx vitest run src/viz/linear-algebra/vectors-and-dot-product/draw-strip.test.ts` (red).
2. Create `draw-strip.ts` and re-run (green).
3. Wire `drawComponentStrip` and `drawStripLabels` into `Scene.tsx` and run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): draw the component strip and dot-product readout under the dial
