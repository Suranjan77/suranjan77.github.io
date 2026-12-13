# Card O10: the mode lever — feeling walk vs blind walk at the sheet's foot

Owner: qwen. Depends on: O9.

## Goal

Draw the two-position mode lever at the foot of the survey sheet (`[180, 935, 600, 1005]`):
a notched brass-and-iron housing backing O4's `createChoice` (`draw: false`), with a
pivoted lever arm throwing left to `"feeling walk"` (`[270, 970]`) or right to
`"blind walk"` (`[490, 970]`), and notch names cut via `engraveText`. Creates
`draw-lever.ts` and `draw-lever.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 64–67 — two-position lever at the sheet's foot:
  blind walk vs feeling walk.
- `docs/build/cards/o4-landscapes-scene-frame.md` — `LAYOUT.modeLever`, choice options at
  `[270, 970]` (`"hill"`) and `[490, 970]` (`"random"`).

## Files

- Create: `src/viz/optimisation/landscapes-and-local-search/draw-lever.ts`
- Create: `src/viz/optimisation/landscapes-and-local-search/draw-lever.test.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx`

## Interface

`draw-lever.ts` — pure geometry, `B.Ink` cuts, and `engraveText` notch labels:

- `LEVER_BOX = [180, 935, 600, 1005] as const`
- `LEVER_PIVOT: readonly [number, number] = [380, 995]`
- `NOTCH_HILL: readonly [number, number] = [270, 970]`
- `NOTCH_RANDOM: readonly [number, number] = [490, 970]`
- `leverTip(mode: "hill" | "random"): readonly [number, number]` — returns `NOTCH_HILL` for
  `"hill"` and `NOTCH_RANDOM` for `"random"`.
- `drawModeLever(ink: B.Ink, mode: "hill" | "random"): void`:
  - Cuts the lever housing outline (`LEVER_BOX`), two circular notch sockets around
    `NOTCH_HILL` and `NOTCH_RANDOM`, the pivot pin at `LEVER_PIVOT`, and the lever arm from
    `LEVER_PIVOT` to `leverTip(mode)` with a handle knob dot at the tip.
- `drawModeLeverText(ctx: CanvasRenderingContext2D, mode: "hill" | "random"): void`:
  - Uses `engraveText` to label `"Feeling walk"` near `NOTCH_HILL` and `"Blind walk"` near
    `NOTCH_RANDOM` (slightly heavier weight on the active notch). No forbidden words.

Scene wiring (`Scene.tsx`):
- Import `drawModeLever`, `drawModeLeverText` from `./draw-lever`.
- Cut `leverInk` on mode change and draw `leverInk.draw(ctx, Infinity)` +
  `drawModeLeverText(ctx, ctrl.mode)` inside `draw()`.

### Behaviour checklist

- **Refit on resize:** world coordinates inside `LEVER_BOX`; `build()` re-cuts `leverInk`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `mode.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/draw-lever.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  LEVER_BOX,
  NOTCH_HILL,
  NOTCH_RANDOM,
  drawModeLever,
  leverTip,
} from "./draw-lever";

describe("draw-lever", () => {
  it("places both notches inside LEVER_BOX and aligns with O4's choice anchors", () => {
    expect(NOTCH_HILL).toEqual([270, 970]);
    expect(NOTCH_RANDOM).toEqual([490, 970]);
    for (const [x, y] of [NOTCH_HILL, NOTCH_RANDOM]) {
      expect(x).toBeGreaterThan(LEVER_BOX[0]);
      expect(x).toBeLessThan(LEVER_BOX[2]);
      expect(y).toBeGreaterThan(LEVER_BOX[1]);
      expect(y).toBeLessThan(LEVER_BOX[3]);
    }
  });

  it("throws the lever tip to the active mode notch", () => {
    expect(leverTip("hill")).toEqual(NOTCH_HILL);
    expect(leverTip("random")).toEqual(NOTCH_RANDOM);
  });

  it("cuts the same deterministic stroke count in both positions", () => {
    const hill = new B.Ink();
    const rnd = new B.Ink();
    drawModeLever(hill, "hill");
    drawModeLever(rnd, "random");
    expect(hill.count()).toBeGreaterThan(4);
    expect(rnd.count()).toBe(hill.count());
  });
});
```

## Steps

1. Create `draw-lever.test.ts` verbatim. Run vitest — red.
2. Create `draw-lever.ts` implementing the interface above. Run vitest — green.
3. Wire `drawModeLever` and `drawModeLeverText` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): draw two-position feeling/blind mode lever at survey foot
