# Card A34: the cutter's bench — heavy timber bench, swan-neck head and turn rail

Owner: qwen. Depends on: A33.

## Goal

Draw the mason's heavy timber bench `(200, 640)–(1180, 960)` with its mortised legs, timber-grain
hatching, the swan-neck turning head centred at `(640, 560)` whose pointer rotates with `turnDeg`,
and the brass turn-rail arc under the bench with its sliding brass handle (picture-native drawing
for the `draw: false` turn-rail control). Wire `drawBench` into `Scene.tsx` so the bench cuts once
and the turning head + rail handle recut whenever `turnDeg` changes.

## Read

- `docs/lessons/linear-algebra.md` lines 221–225, 248–249 — bench `(200, 640)–(1180, 960)`, swan-neck head `(640, 560)`, `draw: false` turn rail arc.
- `docs/build/cards/a33-matrices-scene-frame.md` — `LAYOUT`, `turnArcPoint`, `degFromPath`.
- `src/viz/plate/engine/index.js` — `B.Ink`, `B.outline`, `B.stroke`, `B.hatch`, `B.linTone`.

## Files

- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-bench.ts`
- Create: `src/viz/linear-algebra/matrices-as-transformations/draw-bench.test.ts`
- Modify: `src/viz/linear-algebra/matrices-as-transformations/Scene.tsx` (import `drawBench`/`drawTurnHead`, cut bench ink in `cut()`, recut head ink on `turnRail` change, draw both in `draw()`)

## Interface

`draw-bench.ts` — pure drawing module (imports only `B` from `@/viz/plate/engine/index.js` and `MAX_TURN_DEG` from `./model`):

- `export const BENCH = { x0: 200, y0: 640, x1: 1180, y1: 960, headX: 640, headY: 560, railR: 380, topThick: 48, legW: 76 } as const;`
- `export function railHandlePoint(turnDeg: number): [number, number]` — returns `[headX + railR * Math.cos(a), headY + railR * Math.sin(a)]` with `a = Math.PI / 2 - (turnDeg * Math.PI) / 180` (clamped to `±MAX_TURN_DEG`).
- `export function drawBenchBase(ink: B.Ink): void` — draws the static timber bench: top slab `[200, 640]–[1180, 688]`, left and right timber legs down to `y = 960`, stretcher bar at `y = 870..902`, subtle horizontal wood-grain hatch (`B.hatch` on the top apron and legs), swan-neck pedestal collar centred at `(640, 640)`, and the engraved brass turn-rail arc from `-50°` to `+50°` with tick strokes every `10°`.
- `export function drawTurnHead(ink: B.Ink, turnDeg: number): void` — draws the moving parts: the circular turning table rim around `(640, 560)` (ellipse `rx = 140, ry = 36`) with a radial index notch rotated by `turnDeg`, the brass tie-rod from `(640, 640)` down to `railHandlePoint(turnDeg)`, and the picture-native brass handle knob (double concentric ring + centre dot) at `railHandlePoint(turnDeg)`.

Exact `Scene.tsx` edits:
1. Import `{ drawBenchBase, drawTurnHead } from "./draw-bench";`.
2. In `cut()`, call `drawBenchBase(ink)` into the static `ink` before `ink.build()`.
3. Add `headInk: B.Ink | null = null` and `recutHead(deg)` keyed on `Math.round(deg * 2)` (half-degree resolution); call `recutHead(ctrl.turnDeg)` in `watchTurn`, `host.onStep`, and once on mount.
4. In `draw(ctx)`, draw `headInk?.draw(ctx, Infinity)` right after `ink.draw(ctx, Infinity)`.

## Behaviour checklist

- **Refit on resize**: `drawBenchBase` and `drawTurnHead` cut in world 1920 × 1080 coordinates; `build()` calls `cut()` which rebuilds the static bench cleanly.
- **Focus-leave stops gestures**: no new gesture handlers; rides A33's `turnRail`.
- **`sheet.invalidate()` triggers**: `turnRail.onChange` (already invalidates via `createPathHandle`) and `host.onStep` (already invalidates in A33).

## Tests (copy exactly)

`src/viz/linear-algebra/matrices-as-transformations/draw-bench.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BENCH, drawBenchBase, drawTurnHead, railHandlePoint } from "./draw-bench";

describe("draw-bench", () => {
  it("pins the bench bounds and swan-neck head to the design coordinates", () => {
    expect([BENCH.x0, BENCH.y0, BENCH.x1, BENCH.y1]).toEqual([200, 640, 1180, 960]);
    expect([BENCH.headX, BENCH.headY]).toEqual([640, 560]);
    expect(railHandlePoint(0)).toEqual([640, 940]);
    expect(railHandlePoint(-50)[0]).toBeCloseTo(348.9, 1);
    expect(railHandlePoint(50)[0]).toBeCloseTo(931.1, 1);
    // Clamps beyond ±50°
    expect(railHandlePoint(90)).toEqual(railHandlePoint(50));
    expect(railHandlePoint(-90)).toEqual(railHandlePoint(-50));
  });

  it("cuts the static timber bench and moving turn head with deterministic stroke counts", () => {
    const base = new B.Ink();
    drawBenchBase(base);
    expect(base.count()).toBeGreaterThan(20);

    const h0 = new B.Ink();
    const h30 = new B.Ink();
    drawTurnHead(h0, 0);
    drawTurnHead(h30, 30);
    expect(h0.count()).toBeGreaterThanOrEqual(4);
    expect(h30.count()).toBe(h0.count());
  });
});
```

## Steps

1. Create `draw-bench.test.ts` verbatim; run vitest — red.
2. Create `draw-bench.ts` implementing `BENCH`, `railHandlePoint`, `drawBenchBase`, and `drawTurnHead`; rerun — green.
3. Apply the four `Scene.tsx` edits and run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/matrices-as-transformations && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/matrices-as-transformations
COMMIT: feat(viz): draw the cutter's timber bench, swan-neck head and turn rail
