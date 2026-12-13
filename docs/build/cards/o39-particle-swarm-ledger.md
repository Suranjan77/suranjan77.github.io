# Card O39: particle-swarm draw — the sweep ledger

Owner: qwen. Depends on: O33, O38.

## Goal

Draw the sweep ledger at `(1500, 700)` to `(1820, 960)`: a ruled column of flight rows plotting the lantern's record depth across flights `0..flight`, where each row darkens as the lantern settles and flattening rows visibly distinguish balanced convergence (`0.428`) from premature collapse (`1.060`). Pure module `draw-ledger.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 237–240 — Composition: "The sweep ledger: at (1500, 700), a ledger of the flight count against the lantern's record depth — each flight a row, the row darkening as the lantern settles; the flock's convergence read as the ledger's rows flattening."
- `src/viz/optimisation/particle-swarm/Scene.tsx` — `LAYOUT.ledger`.
- `src/viz/optimisation/particle-swarm/model.ts` — `tracePso().history`.

## Files

- Create: `src/viz/optimisation/particle-swarm/draw-ledger.ts`
- Create: `src/viz/optimisation/particle-swarm/draw-ledger.test.ts`
- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (draw ledger ink + header/readout via `engraveText`)

## Interface — `draw-ledger.ts`

```ts
import { B } from "@/viz/plate/engine/index.js";

export interface LedgerRow {
  readonly flight: number;
  readonly loss: number;
  readonly y: number;
  readonly barRightX: number;
  readonly settledWeight: number; // 0.8 (new drop) .. 2.0 (flat/settled)
}

/** Computes up to (flight + 1) row entries inside rect [x0, y0, x1, y1], mapping loss in [0.35, 1.65]
 *  to horizontal bar length so lower loss (deeper hollow) produces a shorter bar. */
export function ledgerRows(
  history: readonly number[],
  flight: number,
  rect: readonly [number, number, number, number],
): LedgerRow[];

/** Builds B.Ink for the ledger frame, column rule, and flight-by-flight horizontal rows. */
export function buildLedgerInk(
  history: readonly number[],
  flight: number,
  rect: readonly [number, number, number, number],
): B.Ink;
```

Details:
- `rect` is `[1500, 700, 1820, 960]`. Inner plot spans `x ∈ [1530, 1804]`, `y ∈ [736, 944]`.
- For each flight `k = 0..flight`, `tLoss = clamp((history[k] - 0.35) / 1.30, 0, 1)`, `barRightX = 1530 + tLoss * 274`.
- `settledWeight` is `1.9` when `k > 0 && Math.abs(history[k] - history[k - 1]) < 1e-4` (flat/settled row), else `0.9` (active drop).
- `Scene.tsx` draws `"Sweep ledger"` above the ledger and `"Flight N · best D"` below via `engraveText` (plain words only).

## Behaviour checklist

- **Refit on resize**: Drawn in world units; follows canvas refit automatically.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: Rebuilt on `flights`, `lever`, or `horn` change, each already calling `sheet.invalidate()`.

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/draw-ledger.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_SEED, tracePso } from "./model";
import { buildLedgerInk, ledgerRows } from "./draw-ledger";

const RECT = [1500, 700, 1820, 960] as const;

describe("draw-ledger", () => {
  it("produces one row per flight up to the current flight with non-increasing bar lengths", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    const rows = ledgerRows(trace.history, 60, RECT);
    expect(rows).toHaveLength(61);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].barRightX).toBeLessThanOrEqual(rows[i - 1].barRightX + 1e-9);
    }
    expect(rows[60].barRightX).toBeLessThan(rows[0].barRightX - 150);
  });

  it("flattens higher under premature collapse than under balanced convergence", () => {
    const good = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    const bad = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.2, PSO_C1, 2.8, PSO_SEED);
    const goodEnd = ledgerRows(good.history, 60, RECT)[60];
    const badEnd = ledgerRows(bad.history, 60, RECT)[60];
    expect(badEnd.barRightX).toBeGreaterThan(goodEnd.barRightX + 100);
    expect(buildLedgerInk(good.history, 60, RECT)).toBeTruthy();
  });
});
```

## Steps

1. Create `src/viz/optimisation/particle-swarm/draw-ledger.ts` per Interface.
2. Create `src/viz/optimisation/particle-swarm/draw-ledger.test.ts` verbatim.
3. Wire `buildLedgerInk(...)` and `engraveText` header/readout into `Scene.tsx`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): draw sweep ledger for particle-swarm
