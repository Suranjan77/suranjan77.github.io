# Card P45: the weighbridge, sack and chalk chute

Owner: qwen. Depends on: P44.

## Goal

Draw the mill's weighbridge at `(420, 620)–(1180, 780)`: a plank balance beam resting on a hatched stone fulcrum, a burlap sack of `n` scoops sitting on the left platform, a hanging counterweight on the right end, and an inclined chalk chute conveying each sack's weight up-right to the chalk wall while clearing the crank below. Create `draw-weighbridge.ts` and `draw-weighbridge.test.ts`, and wire it into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 224–226 — weighbridge `(420, 620)–(1180, 780)`, plank bridge on a stone fulcrum, beam and counterweight, sack on platform, chalk chute to the wall.
- `src/viz/probability/lln-and-clt/Scene.tsx` — `LAYOUT.weighbridge`, `LAYOUT.crank`, `LAYOUT.wall`, `grain`, `scoops`, `wallOpen`.
- `src/viz/probability/lln-and-clt/model.ts` — `oneSack`, `type GrainId`, `type ScoopCount`.

## Files

- Create: `src/viz/probability/lln-and-clt/draw-weighbridge.ts`
- Create: `src/viz/probability/lln-and-clt/draw-weighbridge.test.ts`
- Modify: `src/viz/probability/lln-and-clt/Scene.tsx`

## Interface — `draw-weighbridge.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";

export const BRIDGE = {
  x0: 420,
  y0: 620,
  x1: 1180,
  y1: 780,
  pivotX: 800,
  pivotY: 710,
  beamHalf: 330,
  beamT: 14,
  sackOffsetX: -245,
  weightOffsetX: 280,
  chuteFrom: [1160, 610] as const,
  chuteTo: [1430, 520] as const,
} as const;

/** Beam tilt in radians: level at weight = 0.5, negative when lighter, positive when heavier. */
export function beamAngle(weight: number | null): number {
  if (weight === null || !Number.isFinite(weight)) return 0;
  return (weight - 0.5) * 0.24;
}

/** Vertical y of the chalk chute centreline at world x (clears crank top y = 615 by 61.7 px at x = 1330). */
export function chuteYAt(x: number): number {
  const [x0, y0] = BRIDGE.chuteFrom;
  const [x1, y1] = BRIDGE.chuteTo;
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

/** Cut the stone fulcrum, tilted plank beam, counterweight, sack and chalk chute into `ink`. */
export function drawWeighbridge(
  ink: B.Ink,
  opts: { wallOpen: boolean; weight: number | null; scoops: number },
): void {
  const { pivotX, pivotY, beamHalf, beamT, sackOffsetX, weightOffsetX, chuteFrom, chuteTo } = BRIDGE;
  const a = beamAngle(opts.wallOpen ? opts.weight : null);
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const rot = (dx: number, dy: number): [number, number] => [
    pivotX + dx * cos - dy * sin,
    pivotY + dx * sin + dy * cos,
  ];

  // Stone fulcrum pedestal (hatched trapezoid).
  const fulcrum: [number, number][] = [
    [pivotX - 24, pivotY + 6],
    [pivotX + 24, pivotY + 6],
    [pivotX + 54, BRIDGE.y1],
    [pivotX - 54, BRIDGE.y1],
  ];
  B.outline(ink, fulcrum, { w: 1.8 });
  B.hatch(ink, [fulcrum], { angle: -0.5, spacing: 6, tone: () => 0.45, thr: 0.1, wMax: 0.9, wMin: 0.3, taper: 2, seed: 21 });
  B.stroke(ink, [[BRIDGE.x0, BRIDGE.y1], [BRIDGE.x1, BRIDGE.y1]], 1.4, { taper: 3 });

  // Plank balance beam.
  const beam: [number, number][] = [
    rot(-beamHalf, -beamT / 2),
    rot(beamHalf, -beamT / 2),
    rot(beamHalf, beamT / 2),
    rot(-beamHalf, beamT / 2),
  ];
  B.outline(ink, beam, { w: 1.8 });
  B.stroke(ink, [rot(-beamHalf + 12, 0), rot(beamHalf - 12, 0)], 0.8, { taper: 2 });

  // Counterweight suspended beneath the right end of the beam.
  const [wx, wy] = rot(weightOffsetX, beamT / 2);
  B.stroke(ink, [[wx, wy], [wx, wy + 22]], 1.3, { taper: 2 });
  const cw: [number, number][] = [
    [wx - 16, wy + 22],
    [wx + 16, wy + 22],
    [wx + 20, wy + 52],
    [wx - 20, wy + 52],
  ];
  B.outline(ink, cw, { w: 1.5 });
  B.hatch(ink, [cw], { angle: 0.6, spacing: 5, tone: () => 0.55, thr: 0.1, wMax: 0.85, wMin: 0.3, taper: 2, seed: 22 });

  // Sack sitting on the left platform when the chalk wall is open (steps 2–6).
  if (opts.wallOpen) {
    const [sx, sy] = rot(sackOffsetX, -beamT / 2);
    const wHalf = 28 + Math.min(12, Math.log2(Math.max(1, opts.scoops)) * 2.2);
    const h = 58 + Math.min(16, Math.log2(Math.max(1, opts.scoops)) * 3);
    const sack: [number, number][] = [
      [sx - wHalf, sy],
      [sx - wHalf * 0.85, sy - h * 0.65],
      [sx - wHalf * 0.35, sy - h],
      [sx + wHalf * 0.35, sy - h],
      [sx + wHalf * 0.85, sy - h * 0.65],
      [sx + wHalf, sy],
    ];
    B.outline(ink, sack, { w: 1.7 });
    B.hatch(ink, [sack], { angle: -0.8, spacing: 5.5, tone: () => 0.42, thr: 0.1, wMax: 0.85, wMin: 0.3, taper: 2, seed: 23 });
    // Tied sack neck.
    B.stroke(ink, [[sx - wHalf * 0.38, sy - h + 6], [sx + wHalf * 0.38, sy - h + 6]], 1.6, { taper: 2 });
  }

  // Inclined chalk chute conveying weights up to the plaster wall.
  B.stroke(ink, [[chuteFrom[0], chuteFrom[1] - 10], [chuteTo[0], chuteTo[1] - 10]], 1.6, { taper: 3 });
  B.stroke(ink, [[chuteFrom[0], chuteFrom[1] + 10], [chuteTo[0], chuteTo[1] + 10]], 1.6, { taper: 3 });
}
```

## Scene wiring (`Scene.tsx` edits)

1. Import `{ oneSack }` from `./model` and `{ drawWeighbridge, BRIDGE }` from `./draw-weighbridge`.
2. Maintain `let bridgeInk: B.Ink | null = null;` and `let sackWeight: number | null = null;`.
3. Helper `rebuildBridge()` computes `sackWeight = wallOpen ? oneSack(grain, scoops).weight : null;`, creates `bridgeInk = new B.Ink()`, calls `drawWeighbridge(bridgeInk, { wallOpen, weight: sackWeight, scoops })`, `bridgeInk.instant("main")`, `bridgeInk.build()`.
4. Call `rebuildBridge()` inside `cut()`, `host.onStep`, `watchCrank` (when `snapped !== crankIdx`), and `watchShelf` (when `grain` changes).
5. In `draw(ctx)`: draw `bridgeInk?.draw(ctx, Infinity);` and engrave the sack note beneath the fulcrum at `(BRIDGE.pivotX, BRIDGE.y1 + 26)`: when `wallOpen && sackWeight !== null`, `` `${scoops} ${scoops === 1 ? "scoop" : "scoops"} · sack ${sackWeight.toFixed(2)}` ``, else `"empty platform"` (`{ font: FONTS.roman, size: 17, italic: true }`).

## Behaviour checklist

- **Refit on resize:** `bridgeInk` is world-space and rebuilt inside `build()`.
- **Focus-leave stops gestures:** unchanged from P43.
- **`sheet.invalidate()` triggers:** `watchCrank`, `watchShelf`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/probability/lln-and-clt/draw-weighbridge.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BRIDGE, beamAngle, chuteYAt, drawWeighbridge } from "./draw-weighbridge";

describe("draw-weighbridge", () => {
  it("pins weighbridge box and clears the crank and shelf", () => {
    expect([BRIDGE.x0, BRIDGE.y0, BRIDGE.x1, BRIDGE.y1]).toEqual([420, 620, 1180, 780]);
    expect(BRIDGE.x1).toBeLessThan(1330 - 85); // clears crank left edge (1245)
    expect(BRIDGE.y1).toBeLessThan(880); // clears grain shelf top
    expect(chuteYAt(1330)).toBeCloseTo(553.33, 2);
    expect(700 - 85 - chuteYAt(1330)).toBeGreaterThan(60); // clears crank top by > 60 px
  });

  it("tilts the beam proportionally to sack weight and stays level when empty", () => {
    expect(beamAngle(null)).toBe(0);
    expect(beamAngle(0.5)).toBe(0);
    expect(beamAngle(0.19)).toBeLessThan(0);
    expect(beamAngle(0.8)).toBeGreaterThan(0);
  });

  it("adds sack strokes when wallOpen is true", () => {
    const empty = new B.Ink();
    const loaded = new B.Ink();
    drawWeighbridge(empty, { wallOpen: false, weight: null, scoops: 1 });
    drawWeighbridge(loaded, { wallOpen: true, weight: 0.2, scoops: 5 });
    expect(loaded.count()).toBeGreaterThan(empty.count());
  });
});
```

## Steps

1. Create `draw-weighbridge.test.ts` and run it — red.
2. Create `draw-weighbridge.ts` and run `npx vitest run src/viz/probability/lln-and-clt/draw-weighbridge.test.ts` — green.
3. Wire `drawWeighbridge` into `Scene.tsx`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): draw weighbridge, sack and chalk chute for lln-and-clt
