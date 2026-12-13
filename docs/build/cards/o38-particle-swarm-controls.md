# Card O38: particle-swarm draw — momentum lever, call horn and fixed c₁ tablet

Owner: qwen. Depends on: O33, O37.

## Goal

Draw the picture-native handles at the steeple's foot: the vertical momentum lever (`0.2` to `1.2`, paired with `lever` control's `draw: false`), the brass call horn with bellows dial (`0.5` to `2.8`, paired with `horn` control's `draw: false`), and the fixed cognitive-pull tablet (`c₁ = 1.2`) that no lever moves. Pure module `draw-controls.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 232–236 — Composition: "The momentum lever: a lever at the steeple's foot engraved 0.2 to 1.2 — how much of each flight is carried forward — and the call horn beside it, its bellows engraved 0.5 to 2.8 — how loudly the flock's best find is called; the cognitive pull c₁ stands fixed at 1.2, cut on a small plate the lever does not move."
- `src/viz/optimisation/particle-swarm/Scene.tsx` — `LAYOUT.lever`, `LAYOUT.horn`, `LAYOUT.c1Tablet`.

## Files

- Create: `src/viz/optimisation/particle-swarm/draw-controls.ts`
- Create: `src/viz/optimisation/particle-swarm/draw-controls.test.ts`
- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (draw controls ink and engraved labels via `engraveText`)

## Interface — `draw-controls.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";

export interface ControlsDrawInput {
  readonly leverRect: readonly [number, number, number, number]; // [1510, 420, 1510, 620]
  readonly hornDial: readonly [number, number, number];          // [1680, 520, 64]
  readonly c1Rect: readonly [number, number, number, number];    // [1580, 640, 1740, 678]
  readonly w: number;   // [0.2, 1.2]
  readonly c2: number;  // [0.5, 2.8]
}

export interface ControlsDrawResult {
  readonly ink: B.Ink;
  readonly leverHandleY: number;
  readonly hornAngle: number;
}

/** Computes lever handle y along [620 -> 420] for w in [0.2 -> 1.2]. */
export function leverYFor(w: number, yTop = 420, yBot = 620): number;

/** Computes horn dial pointer angle in [-3π/4, 3π/4] for c2 in [0.5, 2.8]. */
export function hornAngleFor(c2: number): number;

/** Builds B.Ink for the slotted momentum lever, brass call horn dial & bellows, and fixed c1 tablet. */
export function buildControlsInk(input: ControlsDrawInput): ControlsDrawResult;
```

Details:
- `leverYFor(w)` clamps `u = (w - 0.2) / 1.0` to `[0, 1]` and returns `yBot - u * (yBot - yTop)` — matching `Scene.tsx`'s `lever` `createPathHandle` path identically.
- `hornAngleFor(c2)` clamps `u = (c2 - 0.5) / 2.3` to `[0, 1]` and returns `(-3 * Math.PI) / 4 + u * (1.5 * Math.PI)` — matching `Scene.tsx`'s `horn` `createDial` arc identically.
- Labels rendered in `Scene.tsx` via `engraveText`: `"Momentum w"` (`0.2` / `1.2`), `"Call horn c₂"` (`0.5` / `2.8`), and `"Personal pull c₁ = 1.2"` inside `c1Tablet` (plain reader-facing words; no forbidden words).

## Behaviour checklist

- **Refit on resize**: Drawn in world units; `lever` and `horn` proxy elements follow `sheet.layout`.
- **Focus-leave stops gestures**: Handled by `createPathHandle` and `createDial` in `Scene.tsx`.
- **Every `sheet.invalidate()` trigger**: Rebuilt on `lever.onChange` and `horn.onChange`, both of which already call `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/draw-controls.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildControlsInk, hornAngleFor, leverYFor } from "./draw-controls";

describe("draw-controls", () => {
  it("maps momentum w = 0.2..1.2 linearly onto y = 620..420", () => {
    expect(leverYFor(0.2)).toBeCloseTo(620, 6);
    expect(leverYFor(0.72)).toBeCloseTo(516, 6);
    expect(leverYFor(1.2)).toBeCloseTo(420, 6);
  });

  it("maps call horn c2 = 0.5..2.8 linearly onto [-3π/4, 3π/4]", () => {
    expect(hornAngleFor(0.5)).toBeCloseTo((-3 * Math.PI) / 4, 6);
    expect(hornAngleFor(2.8)).toBeCloseTo((3 * Math.PI) / 4, 6);
    expect(hornAngleFor(1.65)).toBeCloseTo(0, 6);
  });

  it("builds a B.Ink for the lever, horn dial and fixed c1 tablet", () => {
    const res = buildControlsInk({
      leverRect: [1510, 420, 1510, 620],
      hornDial: [1680, 520, 64],
      c1Rect: [1580, 640, 1740, 678],
      w: 0.72,
      c2: 1.4,
    });
    expect(res.ink).toBeTruthy();
    expect(res.leverHandleY).toBeCloseTo(516, 6);
  });
});
```

## Steps

1. Create `src/viz/optimisation/particle-swarm/draw-controls.ts` per Interface.
2. Create `src/viz/optimisation/particle-swarm/draw-controls.test.ts` verbatim.
3. Wire `buildControlsInk(...)` and `engraveText` labels into `Scene.tsx`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): draw momentum lever, call horn and fixed c1 tablet
