# Card O21: the scatter wheel — brass dial from σ 0.02 to 0.85 and pin jitter

Owner: qwen. Depends on: O20.

## Goal

Draw the brass scatter wheel at the loom's head (`centre [845, 780]`, `radius 58`), backing
O18's `createDial` (`draw: false`): rim, spokes, engraved σ scale ticks from `0.02` to
`0.85`, pointer needle at the current angle, and a small hatchling pin indicator beside the
wheel whose deterministic jitter radius grows proportionally with `sigma`. Creates
`draw-wheel.ts` and `draw-wheel.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 139–141 — brass wheel at loom's head, σ 0.02 to 0.85,
  hatchling pin jitter against the wheel's notch.
- `docs/build/cards/o18-genetic-scene-frame.md` — `LAYOUT.wheel` (`[845, 780, 58]`), dial
  arc `(-3 * Math.PI) / 4` to `(3 * Math.PI) / 4`.

## Files

- Create: `src/viz/optimisation/genetic-algorithm/draw-wheel.ts`
- Create: `src/viz/optimisation/genetic-algorithm/draw-wheel.test.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx`

## Interface

`draw-wheel.ts` — pure geometry, `B.Ink` cuts, and `engraveText` labels:

- `WHEEL = { cx: 845, cy: 780, r: 58, min: 0.02, max: 0.85, from: (-3 * Math.PI) / 4, to: (3 * Math.PI) / 4 } as const`
- `wheelAngle(sigma: number): number` — maps `sigma ∈ [0.02, 0.85]` (clamped) linearly onto
  `[WHEEL.from, WHEEL.to]`.
- `jitterRadius(sigma: number): number` — maps `sigma ∈ [0.02, 0.85]` linearly to `[2, 22]`
  world units (visible pin shake radius around the hatchling pin).
- `drawScatterWheel(ink: B.Ink, sigma: number): void`:
  - Cuts the outer wheel circle (`r = 58`), inner hub circle (`r = 12`), 7 radial scale
    notches around the arc from `from` to `to`, the pointer arm from hub to rim at
    `wheelAngle(sigma)`, and a dashed jitter circle of radius `jitterRadius(sigma)` centred
    on the hatchling pin at `(845, 694)`.
- `drawScatterWheelText(ctx: CanvasRenderingContext2D, sigma: number): void`:
  - Uses `engraveText` to write `"Scatter"` above the wheel, `"0.02"` and `"0.85"` at the
    arc ends, and `\`σ ${sigma.toFixed(2)}\`` beneath the hub. No forbidden words.

Scene wiring (`Scene.tsx`):
- Import `drawScatterWheel`, `drawScatterWheelText` from `./draw-wheel`.
- Cut `wheelInk` on `wheel.onChange` / `onStep` and draw `wheelInk.draw(ctx, Infinity)` +
  `drawScatterWheelText(ctx, ctrl.sigma)` inside `draw()`.

### Behaviour checklist

- **Refit on resize:** world coordinates centred at `(845, 780)`; `build()` re-cuts `wheelInk`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `wheel.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/draw-wheel.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  WHEEL,
  drawScatterWheel,
  jitterRadius,
  wheelAngle,
} from "./draw-wheel";

describe("draw-wheel", () => {
  it("maps sigma extremes 0.02 and 0.85 to the exact dial arc ends", () => {
    expect(wheelAngle(WHEEL.min)).toBeCloseTo(WHEEL.from, 6);
    expect(wheelAngle(WHEEL.max)).toBeCloseTo(WHEEL.to, 6);
    expect(wheelAngle(0.25)).toBeGreaterThan(WHEEL.from);
    expect(wheelAngle(0.25)).toBeLessThan(WHEEL.to);
  });

  it("scales hatchling pin jitter strictly with sigma", () => {
    expect(jitterRadius(0.02)).toBeCloseTo(2, 4);
    expect(jitterRadius(0.85)).toBeCloseTo(22, 4);
    expect(jitterRadius(0.25)).toBeGreaterThan(jitterRadius(0.02));
    expect(jitterRadius(0.25)).toBeLessThan(jitterRadius(0.85));
  });

  it("cuts deterministic wheel and jitter entries", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawScatterWheel(a, 0.25);
    drawScatterWheel(b, 0.25);
    expect(a.count()).toBeGreaterThan(10);
    expect(b.count()).toBe(a.count());
  });
});
```

## Steps

1. Create `draw-wheel.test.ts` verbatim. Run vitest — red.
2. Create `draw-wheel.ts` implementing the interface above. Run vitest — green.
3. Wire `drawScatterWheel` and `drawScatterWheelText` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): draw brass scatter wheel and hatchling pin jitter indicator
