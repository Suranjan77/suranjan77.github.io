# Card A9: vectors-and-dot-product — draw the slate ledger and reach/direction toggle

Owner: qwen. Depends on: A8.

## Goal

Draw the slate ledger below the word-rose at (1240, 620)–(1840, 950) ranking all ten mason's words against the query (*word — value*, leader's row ruled heavier, foot rule *toy words*), plus the toggle plate beneath it at y = 982 (*by reach* / *by direction*, picture-native handle for `modeToggle` with `draw: false`). Pure cuts in `draw-ledger.ts`, tested in `draw-ledger.test.ts`, wired into `Scene.tsx`.

## Read

- `docs/lessons/linear-algebra.md` lines 53–58, 98–102 — ledger, toggle, and *toy words* foot rule.
- `docs/build/cards/a4-vectors-scene-frame.md` — `LAYOUT.ledger`, `LAYOUT.toggle`.
- `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx` — `rebuildRose`, `draw`.

## Files

- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-ledger.ts`
- Create: `src/viz/linear-algebra/vectors-and-dot-product/draw-ledger.test.ts`
- Modify: `src/viz/linear-algebra/vectors-and-dot-product/Scene.tsx`

## Interface

`draw-ledger.ts` exports:

- `LEDGER = { x0: 1240, y0: 620, x1: 1840, y1: 950, headerY: 646, firstRowY: 676, rowH: 25, footY: 940 }`
- `TOGGLE = { reach: [1370, 982] as const, direction: [1550, 982] as const, halfW: 78, halfH: 15 }`
- `ledgerRows(queryDeg: number, mode: "reach" | "direction"): { word: string; score: number }[]` — uses `rankByDot` in `"reach"` and `rankBySimilarity` in `"direction"`, returning `{ word, score: mode === "reach" ? r.dot : r.cosine }`.
- `drawLedgerFrame(ink: B.Ink, mode: "reach" | "direction"): void`:
  - Outer slate frame `(1240, 620)–(1840, 950)`, header rule at `y = 656`, heavy rule under row 0 (`w = 2.0`), fine rules under rows 1–9 (`w = 0.5`), and the toggle box around the active choice (`reach` or `direction`) at `y = 982`.
- `drawLedgerText(ctx: CanvasRenderingContext2D, rows: readonly { word: string; score: number }[], mode: "reach" | "direction"): void`:
  - Header: `mode === "reach" ? "BY REACH" : "BY DIRECTION"` at `(1540, 644)` via `engraveText` (`size: 14`, `track: 0.16`).
  - Ten rows: word left-aligned at `x = 1264`, formatted score right-aligned at `x = 1816` (`size: 16`, leader row `weight: 700`).
  - Foot rule: `"toy words"` at `(1816, 940)` (`align: "right"`, `size: 13`, `italic: true`).
  - Toggle labels: `"by reach"` at `TOGGLE.reach` and `"by direction"` at `TOGGLE.direction` (`size: 15`, active `weight: 700`).

Scene wiring (`Scene.tsx`):
1. Import `{ drawLedgerFrame, drawLedgerText, ledgerRows }` from `./draw-ledger`.
2. In `rebuildRose()`, call `drawLedgerFrame(roseInk, ctrl.mode)`.
3. In `draw(ctx)`, call `drawLedgerText(ctx, ledgerRows(ctrl.queryDeg, ctrl.mode), ctrl.mode)`.

## Behaviour checklist

- **Refit on resize**: world coordinates scale automatically with `sheet.layout`.
- **Focus-leave stops gestures**: toggle is instant choice, no held state.
- **`sheet.invalidate()` triggers**: query turn, toggle flip, and `onStep` rebuild `roseInk` and call `host.sheet.invalidate()`.

## Tests (copy exactly)

Create `src/viz/linear-algebra/vectors-and-dot-product/draw-ledger.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { LEDGER, drawLedgerFrame, ledgerRows } from "./draw-ledger";

describe("draw-ledger", () => {
  it("ranks all ten words descending and swaps leader at 100° between reach and direction", () => {
    const reach = ledgerRows(100, "reach");
    const dir = ledgerRows(100, "direction");
    expect(reach).toHaveLength(10);
    expect(dir).toHaveLength(10);
    expect(reach[0].word).toBe("arch");
    expect(dir[0].word).toBe("line");
    for (let i = 1; i < 10; i++) {
      expect(reach[i - 1].score).toBeGreaterThanOrEqual(reach[i].score);
      expect(dir[i - 1].score).toBeGreaterThanOrEqual(dir[i].score);
    }
  });

  it("fits all ten rows and the foot rule inside the slate frame and border", () => {
    const lastRowY = LEDGER.firstRowY + 9 * LEDGER.rowH;
    expect(lastRowY).toBeLessThan(LEDGER.footY);
    expect(LEDGER.x1).toBeLessThan(1850); // inside outer plate border

    const ink = new B.Ink();
    drawLedgerFrame(ink, "reach");
    expect(ink.count()).toBeGreaterThanOrEqual(12);
  });
});
```

## Steps

1. Create `draw-ledger.test.ts` and run `npx vitest run src/viz/linear-algebra/vectors-and-dot-product/draw-ledger.test.ts` (red).
2. Create `draw-ledger.ts` and re-run (green).
3. Wire `drawLedgerFrame` and `drawLedgerText` into `Scene.tsx` and run the CHECK below.

CHECK: npx vitest run src/viz/linear-algebra/vectors-and-dot-product && npx tsc --noEmit -p . && npx eslint src/viz/linear-algebra/vectors-and-dot-product
COMMIT: feat(viz): draw the slate ledger and reach/direction toggle
