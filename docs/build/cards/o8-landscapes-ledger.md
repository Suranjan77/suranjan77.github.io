# Card O8: the oil ledger — 180 measures split into columns

Owner: qwen. Depends on: O7.

## Goal

Draw the oil ledger at `[1420, 200, 1800, 560]`: the shared budget of 180 evaluations divided
into one column per expedition (`perExpeditionBudget(restarts, BUDGET)` measures per column),
with spent measures darkened by dense hachure as `progress` advances, and a bottom status
line that reads `"found, expedition n, measure m of 180"` only when a lantern truly enters
the dashed ring (and `"no expedition in the ring"` otherwise). Creates `draw-ledger.ts` and
`draw-ledger.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 56–63, 103–104 — oil ledger at (1420, 200) to
  (1800, 560), 180 measures split as `max(4, floor(180 / restarts))`, bottom line wording.
- `docs/build/cards/o1-landscapes-model.md` — `BUDGET`, `perExpeditionBudget`, `firstRingHit`.
- `docs/build/cards/o4-landscapes-scene-frame.md` — `LAYOUT.ledger`.

## Files

- Create: `src/viz/optimisation/landscapes-and-local-search/draw-ledger.ts`
- Create: `src/viz/optimisation/landscapes-and-local-search/draw-ledger.test.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx`

## Interface

`draw-ledger.ts` — pure layout arithmetic, `B.Ink` cuts, and `engraveText` labels:

- `LEDGER_BOX = [1420, 200, 1800, 560] as const`
- `ledgerColumns(mode: "hill" | "random", restarts: number, progress: number, budget = BUDGET)`:
  returns an array of `{ index: number; capacity: number; spent: number; x: number; w: number }`:
  - In `"random"` mode: 1 column of capacity `budget` (`180`), `spent = Math.round(budget * progress)`.
  - In `"hill"` mode: `restarts` columns, each of capacity `perExpeditionBudget(restarts, budget)`,
    and `spent = Math.round(capacity * Math.max(0, Math.min(1, progress)))` — no column ever
    overdraws its capacity (`spent <= capacity`).
  - Columns span `x ∈ [1444, 1776]` with `6 px` gutter between them.
- `ledgerStatusLine(hit: RingHit | null, progress: number, budget = BUDGET): string`:
  - If `hit` is non-null and `Math.round(progress * budget) >= hit.measure`:
    returns `\`found, expedition ${hit.expedition}, measure ${hit.measure} of ${budget}\``.
  - If `progress < 0.05`: returns `"oil full — 180 measures ready"`.
  - Otherwise: returns `"deepest pit not yet reached"`.
- `drawLedger(ink: B.Ink, mode: "hill" | "random", restarts: number, progress: number): void`:
  - Cuts the ledger frame `[1420, 200, 1800, 560]`, header rule, bottom status rule, each
    column's outline (height proportional to `capacity / 180` or uniform bar height with
    tick subdivisions), and fills the spent fraction of each column with horizontal hachure
    strokes.
- `drawLedgerText(ctx: CanvasRenderingContext2D, mode: "hill" | "random", restarts: number, progress: number, hit: RingHit | null): void`:
  - Uses `engraveText` to write `"Oil Ledger (180)"` at the top, column numbers `"1".."8"`
    beneath each column, and `ledgerStatusLine(hit, progress)` on the bottom line.

Scene wiring (`Scene.tsx`):
- Import `drawLedger`, `drawLedgerText` from `./draw-ledger`.
- Cut `ledgerInk` on state change and draw `ledgerInk.draw(ctx, Infinity)` +
  `drawLedgerText(ctx, ctrl.mode, ctrl.restarts, ctrl.progress, hit)` inside `draw()`.

### Behaviour checklist

- **Refit on resize:** world-space coordinates inside `LEDGER_BOX`; `build()` re-cuts `ledgerInk`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `expeditions.onChange`, `march.onChange`,
  `mode.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/landscapes-and-local-search/draw-ledger.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BUDGET, SCENE_SEED, firstRingHit } from "./model";
import {
  LEDGER_BOX,
  drawLedger,
  ledgerColumns,
  ledgerStatusLine,
} from "./draw-ledger";

describe("draw-ledger", () => {
  it("splits 180 measures into 1 column of 180 or 8 columns of 22 without overdraw", () => {
    const c1 = ledgerColumns("hill", 1, 1, BUDGET);
    expect(c1).toHaveLength(1);
    expect(c1[0].capacity).toBe(180);
    expect(c1[0].spent).toBe(180);

    const c8 = ledgerColumns("hill", 8, 1, BUDGET);
    expect(c8).toHaveLength(8);
    for (const col of c8) {
      expect(col.capacity).toBe(22);
      expect(col.spent).toBeLessThanOrEqual(col.capacity);
      expect(col.x).toBeGreaterThanOrEqual(LEDGER_BOX[0]);
      expect(col.x + col.w).toBeLessThanOrEqual(LEDGER_BOX[2]);
    }
  });

  it("reports the exact expedition and measure only once the ring is entered", () => {
    const hit1 = firstRingHit("hill", 1, BUDGET, SCENE_SEED);
    expect(hit1).toBeNull();
    expect(ledgerStatusLine(hit1, 0)).toBe("oil full — 180 measures ready");
    expect(ledgerStatusLine(hit1, 1)).toBe("deepest pit not yet reached");

    const hit8 = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit8).not.toBeNull();
    expect(ledgerStatusLine(hit8, 0.2)).toBe("deepest pit not yet reached");
    expect(ledgerStatusLine(hit8, 1)).toBe("found, expedition 6, measure 112 of 180");
  });

  it("darkens columns with more strokes as progress rises from 0 to 1", () => {
    const empty = new B.Ink();
    const full = new B.Ink();
    drawLedger(empty, "hill", 8, 0);
    drawLedger(full, "hill", 8, 1);
    expect(full.count()).toBeGreaterThan(empty.count());
  });
});
```

## Steps

1. Create `draw-ledger.test.ts` verbatim. Run vitest — red.
2. Create `draw-ledger.ts` implementing the interface above. Run vitest — green.
3. Wire `drawLedger` and `drawLedgerText` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): draw 180-measure oil ledger with per-expedition columns
