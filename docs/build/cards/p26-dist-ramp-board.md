# Card P26: the carved ramp board — F(x) relief, timber hatching and active grain paths

Owner: qwen. Depends on: P25.

## Goal

Draw the thick carved ramp board spanning `(560, 330)–(1500, 700)` whose upper surface is
the active distribution's cumulative distribution `F(x)` cut in relief, with diagonal
hatching across the board body, a 10 px bevelled underside lip at `y = 700..710`, and an
engraved `F(x)` label. When `n > 0`, also draw the hairline travel paths of the last 12
fallen grains: across to the board's shoulder at height `u` and dropping from the
underside lip at `x = F⁻¹(u)`. Create `draw-ramp-board.ts` and `draw-ramp-board.test.ts`,
and wire them into `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 144–148 — ramp board `(560, 330)–(1500, 700)`,
  upper surface `F(x)` cut in relief, grains run at their u-height to `x = F⁻¹(u)` and
  drop from the underside lip.
- `docs/build/cards/p20-dist-model.md` — `WINDOW`, `type Distribution`.
- `docs/build/cards/p23-dist-scene-frame.md` — `LAYOUT.board`, `board`, `grainsByBoard`.

## Files

- Create: `src/viz/probability/distributions-and-sampling/draw-ramp-board.ts`
- Create: `src/viz/probability/distributions-and-sampling/draw-ramp-board.test.ts`
- Modify: `src/viz/probability/distributions-and-sampling/Scene.tsx`

## Interface — `draw-ramp-board.ts`

```ts
// draw-ramp-board.ts — carved ramp board F(x) in relief over (560, 330)–(1500, 700)
// plus the last 12 active grain hairline paths. Pure: strokes into a B.Ink, no DOM.
import { B, engraveText, FONTS } from "@/viz/plate/engine/index.js";
import { WINDOW, type Distribution } from "./model";

export const BOARD = {
  x0: 560,
  y0: 330,
  x1: 1500,
  y1: 700,
  lipThickness: 10,
  samples: 80,
  lastPaths: 12,
  dropLen: 20,
} as const;

/** Maps x in WINDOW [-4, 4] to board world x in [560, 1500]. */
export const xToBoard = (x: number): number =>
  BOARD.x0 + ((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * (BOARD.x1 - BOARD.x0);

/** Maps u in [0, 1] to board world y (0 at 700, 1 at 330). */
export const uToBoard = (u: number): number => BOARD.y1 - u * (BOARD.y1 - BOARD.y0);

/** Cuts the carved F(x) board silhouette, diagonal body hatch, upper relief curve and underside lip. */
export function drawRampBoard(ink: B.Ink, d: Distribution): void {
  const { x0, x1, y1, lipThickness, samples } = BOARD;
  const curve: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const x = WINDOW[0] + ((WINDOW[1] - WINDOW[0]) * i) / samples;
    curve.push([xToBoard(x), uToBoard(d.cdf(x))]);
  }
  const body: [number, number][] = [...curve, [x1, y1], [x0, y1]];
  B.hatch(ink, [body], { angle: -0.65, spacing: 8, wMax: 0.75, seed: 7 });
  B.outline(ink, body, { w: 1.5 });
  B.stroke(ink, curve, 2.2, { taper: 4 });
  // Thick carved underside lip from y = 700 to y = 710
  B.outline(
    ink,
    [
      [x0, y1],
      [x1, y1],
      [x1, y1 + lipThickness],
      [x0, y1 + lipThickness],
    ],
    { w: 1.4 },
  );
}

/** Cuts hairline travel paths for the last 12 fallen grains that land inside WINDOW. */
export function drawGrainPaths(
  ink: B.Ink,
  grains: readonly { u: number; x: number }[],
  n: number,
): void {
  const count = Math.min(n, grains.length);
  const start = Math.max(0, count - BOARD.lastPaths);
  const lipY = BOARD.y1 + BOARD.lipThickness;
  for (let i = start; i < count; i++) {
    const g = grains[i];
    if (g.x < WINDOW[0] || g.x >= WINDOW[1]) continue;
    const gx = xToBoard(g.x);
    const gy = uToBoard(g.u);
    B.stroke(ink, [[BOARD.x0, gy], [gx, gy]], 0.7, { taper: 2 });
    B.stroke(ink, [[gx, lipY], [gx, lipY + BOARD.dropLen]], 0.7, { taper: 2 });
  }
}

/** Engraves the F(x) label on the upper-right shoulder of the board. */
export function labelRampBoard(ctx: CanvasRenderingContext2D): void {
  engraveText(ctx, "F(x)", BOARD.x1 - 54, BOARD.y0 + 28, {
    font: FONTS.roman,
    size: 20,
    italic: true,
  });
}
```

## Scene.tsx edits (4 exact changes)

1. Add import after `./draw-hopper-gate`:
   ```tsx
   import { drawGrainPaths, drawRampBoard, labelRampBoard } from "./draw-ramp-board";
   ```
2. Inside `mount`, add `boardInk` (keyed on `board`) and `pathsInk` (keyed on
   `${board}:${n}`):
   ```tsx
   let boardInk: B.Ink | null = null;
   let boardKey = "";
   let pathsInk: B.Ink | null = null;
   let pathsKey = "";
   const cutBoard = () => {
     if (board === boardKey && boardInk) return;
     boardKey = board;
     boardInk = new B.Ink();
     drawRampBoard(boardInk, distributions[board]);
     boardInk.instant("main");
     boardInk.build();
   };
   const cutPaths = () => {
     const k = `${board}:${n}`;
     if (k === pathsKey && pathsInk) return;
     pathsKey = k;
     pathsInk = new B.Ink();
     drawGrainPaths(pathsInk, grainsByBoard[board], n);
     pathsInk.instant("main");
     pathsInk.build();
   };
   ```
3. Call `cutBoard()` and `cutPaths()` inside `host.onStep` and `build()` (resetting
   `boardKey = ""`, `pathsKey = ""`), and call `cutPaths()` inside `watchGate`. Remove the
   temporary `void board;` line (keep `void showDensity; void showInset;` for P27/P28).
4. Inside `draw(ctx)`, after `labelGateReadout(ctx, n)`, add:
   ```tsx
   boardInk?.draw(ctx, Infinity);
   pathsInk?.draw(ctx, Infinity);
   labelRampBoard(ctx);
   ```

## Behaviour checklist

- **Refit on resize:** `build()` resets keys and recuts `boardInk` and `pathsInk`;
  `labelRampBoard` renders in world coordinates inside `draw(ctx)`.
- **Focus-leave mid-gesture:** inherited from P23 (`createHold` `blur` stops pouring,
  halting `watchGate` and `pathsInk` rebuilds).
- **`sheet.invalidate()` triggers:** `host.onStep` (board swap between steps) and
  `watchGate` during pouring.

## Tests (copy exactly)

Create `src/viz/probability/distributions-and-sampling/draw-ramp-board.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { DEFAULT_SEED, distributions, drawGrains } from "./model";
import { BOARD, drawGrainPaths, drawRampBoard, uToBoard, xToBoard } from "./draw-ramp-board";

describe("draw-ramp-board", () => {
  it("maps WINDOW [-4, 4] and u [0, 1] onto (560, 330)–(1500, 700)", () => {
    expect(xToBoard(-4)).toBe(560);
    expect(xToBoard(0)).toBe(1030);
    expect(xToBoard(4)).toBe(1500);
    expect(uToBoard(0)).toBe(700);
    expect(uToBoard(1)).toBe(330);
  });

  it("cuts the hatched ramp board and underside lip for all three boards", () => {
    for (const d of [distributions.normal, distributions.exponential, distributions.bimodal]) {
      const ink = new B.Ink();
      drawRampBoard(ink, d);
      expect(ink.count()).toBeGreaterThan(10);
    }
  });

  it("cuts 0 grain paths at n = 0 and up to 2 strokes per grain for the last 12 grains", () => {
    const grains = drawGrains(distributions.normal, 50, DEFAULT_SEED);
    const empty = new B.Ink();
    drawGrainPaths(empty, grains, 0);
    expect(empty.count()).toBe(0);

    const active = new B.Ink();
    drawGrainPaths(active, grains, 50);
    expect(active.count()).toBe(2 * BOARD.lastPaths);
  });
});
```

## Steps

1. Create `draw-ramp-board.test.ts` exactly as above. Run it — red.
2. Create `draw-ramp-board.ts` with the source in Interface. Run
   `draw-ramp-board.test.ts` — green.
3. Apply the four `Scene.tsx` edits and run the CHECK below.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): draw the carved ramp board F(x) and active grain paths
