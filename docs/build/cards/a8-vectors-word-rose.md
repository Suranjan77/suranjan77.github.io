# Card A8: vectors-and-dot-product — draw the brass word-rose and query rod

Owner: qwen. Depends on: A7.

## Goal

Draw the brass word-rose on the upper right centred at (1450, 330) with radius 210: the rose rim, the ten mason's word-rods radiating from the pivot with each word engraved at its tip in small caps (*stone, arch, plumb, chord, course, mortar, joint, level, square, line*), and the longer brighter query rod with its picture-native handle (`queryDial` uses `draw: false`). In *by direction* mode, every word-rod shrinks to the unit rim (`rUnit = 155`) so the reader sees length removed. Pure cuts in `draw-word-rose.ts`, tested in `draw-word-rose.test.ts`, wired into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 49–52, 90–96 — word-rose layout and unit-length shrink.
- `docs/build/cards/a1-vectors-model.md` — `words`, `QUERY_LEN`, `polar`.
- `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx` — `LAYOUT.rose`, `queryDial`, `ctrl`.

## Files

- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-word-rose.ts`
- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-word-rose.test.ts`
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx`

## Interface

`draw-word-rose.ts` exports:

- `ROSE = { cx: 1450, cy: 330, r: 210, scale: 100, unitR: 150, queryR: 192 }`
- `wordTip(v: readonly [number, number], mode: "reach" | "direction"): [number, number]`:
  - In `"reach"`: `[ROSE.cx + v[0] * ROSE.scale, ROSE.cy - v[1] * ROSE.scale]`.
  - In `"direction"`: normalizes `v` to unit length and scales by `ROSE.unitR`.
- `queryTip(queryDeg: number): [number, number]` — `[ROSE.cx + ROSE.queryR * Math.cos(queryDeg * DEG), ROSE.cy - ROSE.queryR * Math.sin(queryDeg * DEG)]`.
- `drawWordRose(ink: B.Ink, queryDeg: number, mode: "reach" | "direction", dragging: boolean): void`:
  - Outer rose ring (`r = ROSE.r`), faint unit rim (`r = ROSE.unitR`, `w = 0.6`) when `mode === "direction"`.
  - Ten word-rods from `(ROSE.cx, ROSE.cy)` to `wordTip(w.vector, mode)` (`w = 1.2`) with small tip dots (`r = 2.2`).
  - Query rod from `(ROSE.cx, ROSE.cy)` to `queryTip(queryDeg)` (`w = 2.6`) with tip handle ring (`r = dragging ? 12 : 9`).
- `drawRoseLabels(ctx: CanvasRenderingContext2D, mode: "reach" | "direction", leaderWord: string): void`:
  - For each of the ten words, engraves `w.word.toUpperCase()` just past `wordTip` (offset 16 px radially) via `engraveText` (`size: 13`, `track: 0.12`, `weight: w.word === leaderWord ? 700 : 400`).

Scene wiring (`Scene.tsx`):
1. Import `{ drawWordRose, drawRoseLabels }` from `./draw-word-rose`.
2. Add `roseInk: B.Ink | null` rebuilt in `rebuildRose()` whenever `ctrl.queryDeg`, `ctrl.mode`, or `queryDial.dragging` changes (called on init, `watchQuery`, `watchMode`, and `onStep`).
3. In `draw(ctx)`, draw `roseInk?.draw(ctx, Infinity)` and `drawRoseLabels(ctx, ctrl.mode, leader)`.

## Behaviour checklist

- **Refit on resize**: world coordinates scale with `sheet.layout`.
- **Focus-leave stops gestures**: pointer release / blur sets `queryDial.dragging = false` and shrinks the query handle ring.
- **`sheet.invalidate()` triggers**: `queryDial` turn, `[`/`]` keys, `modeToggle` flip, and `onStep` rebuild `roseInk` and call `host.sheet.invalidate()`.

## Tests (copy exactly)

Create `src/viz/linear-algebra/vectors-and-dot-product/draw-word-rose.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { words } from "./model";
import { ROSE, drawWordRose, queryTip, wordTip } from "./draw-word-rose";

describe("draw-word-rose", () => {
  it("keeps all ten word tips inside the 210 px rose in reach mode and on the 150 px rim in direction mode", () => {
    for (const w of words) {
      const reach = wordTip(w.vector, "reach");
      expect(Math.hypot(reach[0] - ROSE.cx, reach[1] - ROSE.cy)).toBeLessThan(ROSE.r);

      const dir = wordTip(w.vector, "direction");
      expect(Math.hypot(dir[0] - ROSE.cx, dir[1] - ROSE.cy)).toBeCloseTo(ROSE.unitR, 6);
    }
  });

  it("places the query rod tip at radius 192 and cuts deterministic ink", () => {
    const qt = queryTip(120);
    expect(Math.hypot(qt[0] - ROSE.cx, qt[1] - ROSE.cy)).toBeCloseTo(ROSE.queryR, 6);

    const reachInk = new B.Ink();
    drawWordRose(reachInk, 120, "reach", false);
    const dirInk = new B.Ink();
    drawWordRose(dirInk, 120, "direction", false);
    expect(dirInk.count()).toBe(reachInk.count() + 1); // adds the unit rim ring
  });
});
```

## Steps

1. Create `draw-word-rose.test.ts` and run `npx vitest run src/viz/linear-algebra/vectors-and-dot-product/draw-word-rose.test.ts` (red).
2. Create `draw-word-rose.ts` and re-run (green).
3. Wire `drawWordRose` and `drawRoseLabels` into `Scene.tsx` and run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): draw the brass word-rose, mason word-rods, and query rod
