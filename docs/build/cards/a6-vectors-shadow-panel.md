# Card A6: vectors-and-dot-product — draw the shadow plumb and inlaid marble panel

Owner: qwen. Depends on: A5.

## Goal

Draw the sundial's geometric dot product: a plumb scratch from `a`'s tip straight down to `b`'s hour line, and the inlaid marble panel from the pivot to the shadow's end (height proportional to `|b|`). When `a · b > 0` the panel is pale inlaid marble (`Wash` in the linear-algebra track pigment); at 90° (`|shadow| < 0.03`) the panel empties; past 90° (`a · b < 0`) the shadow falls behind the pivot and the panel flips to oxide-red cross-hatching (`B.hatch` at ±45° plus oxide-red `Wash`). Pure cuts in `draw-shadow-panel.ts`, tested in `draw-shadow-panel.test.ts`, wired into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 41–44, 80–85 — shadow, panel, negative flip.
- `docs/build/cards/a5-vectors-sundial.md` — `DIAL` and `tipOf`.
- `src/viz/plate/sheet.js` lines 1–30 — `PIGMENT["linear-algebra"]`.

## Files

- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-shadow-panel.ts`
- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-shadow-panel.test.ts`
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx`

## Interface

`draw-shadow-panel.ts` exports:

- `PANEL_H = 128` (world px representing `|b| = 2`; `560 + 128 = 688`, comfortably inside the dial rim `560 + 330 = 890`).
- `SHADOW_EPS = 0.03` (shadow below this renders an empty panel).
- `OXIDE_RED = "#8e3b2e"`.
- `panelRect(shadow: number): [number, number, number, number] | null` — returns `[x0, y0, x1, y1]` where `xEnd = DIAL.cx + shadow * DIAL.scale`, `x0 = Math.min(DIAL.cx, xEnd)`, `x1 = Math.max(DIAL.cx, xEnd)`, `y0 = DIAL.cy`, `y1 = DIAL.cy + PANEL_H`; returns `null` when `Math.abs(shadow) < SHADOW_EPS`.
- `drawShadowPanel(ink: B.Ink, wash: Wash, angleDeg: number, len: number, pair: PairAnalysis): void`:
  - Draws the plumb scratch from `tipOf(angleDeg, len)` to `(DIAL.cx + pair.shadow * DIAL.scale, DIAL.cy)` (`w = 0.9`), plus a right-angle square nick at the foot when `Math.abs(pair.shadow) >= SHADOW_EPS`.
  - Draws the shadow segment along `b`'s line from `(DIAL.cx, DIAL.cy)` to `(xEnd, DIAL.cy)` (`w = 2.2`).
  - If `panelRect(pair.shadow)` is non-null, builds its 4-vertex polygon `poly`:
    - Positive (`pair.dot >= 0`): `wash.add({ polys: [poly], color: PIGMENT["linear-algebra"], alpha: 0.28, t0: 0, dur: 0.01 })` and `B.outline(ink, poly, { w: 1.2 })`.
    - Negative (`pair.dot < 0`): `wash.add({ polys: [poly], color: OXIDE_RED, alpha: 0.34, t0: 0, dur: 0.01 })`, `B.outline(ink, poly, { w: 1.2 })`, and two `B.hatch` passes at `Math.PI / 4` and `-Math.PI / 4` (`spacing: 9`, `tone: () => 0.7`, `wMax: 1.0`).

Scene wiring (`Scene.tsx`):
1. Import `{ Wash }` from `@/viz/plate/engine/index.js` and `{ drawShadowPanel }` from `./draw-shadow-panel`.
2. In `rebuildRod()`, create a fresh `panelWash = new Wash()` and call `drawShadowPanel(rodInk, panelWash, ctrl.angleDeg, ctrl.len, pair)` BEFORE `drawRodA(...)` so the panel sits underneath rod `a`.
3. In `draw(ctx)`, call `panelWash?.draw(ctx, Infinity)` BEFORE `ink.draw` / `rodInk.draw` (wash always draws beneath ink).

## Behaviour checklist

- **Refit on resize**: world-space polygons and wash scale with `sheet.layout`.
- **Focus-leave stops gestures**: no independent timers; panel tracks `ctrl` directly.
- **`sheet.invalidate()` triggers**: rod `a` movement and `onStep` rebuild `panelWash` + `rodInk` and call `host.sheet.invalidate()`.

## Tests (copy exactly)

Create `src/viz/linear-algebra/vectors-and-dot-product/draw-shadow-panel.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { ROD, analysePair, polar } from "./model";
import { DIAL } from "./draw-sundial";
import { PANEL_H, drawShadowPanel, panelRect } from "./draw-shadow-panel";

describe("draw-shadow-panel", () => {
  it("computes the panel rectangle on the right for positive shadow and left for negative", () => {
    const pos = analysePair(polar(30, 1.8), ROD);
    const rPos = panelRect(pos.shadow)!;
    expect(rPos[0]).toBe(DIAL.cx);
    expect(rPos[2]).toBeCloseTo(DIAL.cx + pos.shadow * DIAL.scale, 6);
    expect(rPos[3] - rPos[1]).toBe(PANEL_H);

    const neg = analysePair(polar(120, 1.8), ROD);
    const rNeg = panelRect(neg.shadow)!;
    expect(rNeg[2]).toBe(DIAL.cx);
    expect(rNeg[0]).toBeLessThan(DIAL.cx);
  });

  it("empties the panel at 90° and cross-hatches more strokes when negative", () => {
    const edge = analysePair(polar(90, 1.8), ROD);
    expect(panelRect(edge.shadow)).toBeNull();

    const posInk = new B.Ink();
    drawShadowPanel(posInk, new Wash(), 30, 1.8, analysePair(polar(30, 1.8), ROD));
    const negInk = new B.Ink();
    drawShadowPanel(negInk, new Wash(), 120, 1.8, analysePair(polar(120, 1.8), ROD));
    expect(negInk.count()).toBeGreaterThan(posInk.count());
  });
});
```

## Steps

1. Create `draw-shadow-panel.test.ts` and run `npx vitest run src/viz/linear-algebra/vectors-and-dot-product/draw-shadow-panel.test.ts` (red).
2. Create `draw-shadow-panel.ts` and re-run (green).
3. Wire `drawShadowPanel` and `panelWash` into `Scene.tsx` and run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): draw sundial shadow plumb and inlaid marble / cross-hatched panel
