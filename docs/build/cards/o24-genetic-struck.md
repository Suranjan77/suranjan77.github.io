# Card O24: the struck ledger — margin ghosts of unbred lines

Owner: qwen. Depends on: O23.

## Goal

Draw the struck ledger in the chart's right margin at `[1460, 160, 1820, 520]`: each season
keeps the two worst struck birds from the previous season as faint grey ghosts on a
miniature margin sheet, so the reader sees what selection gave up as the bright stars drain
into the deepest hollow. At season 0 the ledger is blank; as seasons advance, struck ghosts
accumulate deterministically from `evolveGa`. Creates `draw-struck.ts` and
`draw-struck.test.ts` and wires them into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 149–150, 169–170 — struck ledger at `(1460, 160)`,
  each struck star kept as a grey ghost in the margin.
- `docs/build/cards/o18-genetic-scene-frame.md` — `LAYOUT.struck` (`[1460, 160, 1820, 520]`).

## Files

- Create: `src/viz/optimisation/genetic-algorithm/draw-struck.ts`
- Create: `src/viz/optimisation/genetic-algorithm/draw-struck.test.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx`

## Interface

`draw-struck.ts` — pure geometry, `B.Ink` ghost cuts, and `engraveText` labels:

- `STRUCK_BOX = [1460, 160, 1820, 520] as const`
- `collectStruckGhosts(season: number, sigma: number, seed = SCENE_SEED): Individual[]`:
  - At `season <= 0`, returns `[]`.
  - For each completed season `g = 0 .. season - 1`, takes the two worst individuals
    (`pop[pop.length - 1]` and `pop[pop.length - 2]`) from `evolveGa(POP_SIZE, g, sigma, seed)`
    and returns the resulting `2 * season` struck ghosts.
- `toStruckX(x: number): number` — maps `x ∈ [-2.5, 2.5]` into `[1480, 1800]`.
- `toStruckY(y: number): number` — maps `y ∈ [-2.1, 2.1]` into `[490, 210]` (y-up).
- `drawStruckLedger(ink: B.Ink, ghosts: readonly Individual[]): void`:
  - Cuts the ledger frame `STRUCK_BOX`, header rule, subtle crosshair axes, and a small
    crossed ghost dot (`±4 px` faint X) at `(toStruckX(g.x), toStruckY(g.y))` for each ghost.
- `drawStruckLedgerText(ctx: CanvasRenderingContext2D, count: number): void`:
  - Uses `engraveText` to write `"Struck Ledger"` at the top and
    `count === 0 ? "none struck yet" : \`${count} struck ghosts\`` at the foot. No forbidden words.

Scene wiring (`Scene.tsx`):
- Import `collectStruckGhosts`, `drawStruckLedger`, `drawStruckLedgerText` from `./draw-struck`.
- Cut `struckInk` on `wheel.onChange`, `crank.onChange`, `host.onStep` and draw
  `struckInk.draw(ctx, Infinity)` + `drawStruckLedgerText(ctx, ghosts.length)` inside `draw()`.

### Behaviour checklist

- **Refit on resize:** world coordinates inside `STRUCK_BOX`; `build()` re-cuts `struckInk`.
- **Focus-leave stops gestures:** no new controls or timers.
- **`sheet.invalidate()` triggers:** `wheel.onChange`, `crank.onChange`, `host.onStep`.

## Tests (copy exactly)

Create `src/viz/optimisation/genetic-algorithm/draw-struck.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  STRUCK_BOX,
  collectStruckGhosts,
  drawStruckLedger,
  toStruckX,
  toStruckY,
} from "./draw-struck";

describe("draw-struck", () => {
  it("keeps two struck ghosts per completed season and maps them inside STRUCK_BOX", () => {
    expect(STRUCK_BOX).toEqual([1460, 160, 1820, 520]);
    expect(collectStruckGhosts(0, 0.25)).toHaveLength(0);
    const g12 = collectStruckGhosts(12, 0.25);
    expect(g12).toHaveLength(24);
    for (const ghost of g12) {
      const wx = toStruckX(ghost.x);
      const wy = toStruckY(ghost.y);
      expect(wx).toBeGreaterThanOrEqual(STRUCK_BOX[0]);
      expect(wx).toBeLessThanOrEqual(STRUCK_BOX[2]);
      expect(wy).toBeGreaterThanOrEqual(STRUCK_BOX[1]);
      expect(wy).toBeLessThanOrEqual(STRUCK_BOX[3]);
    }
  });

  it("thickens the margin ledger with more strokes as seasons accumulate", () => {
    const empty = new B.Ink();
    const grown = new B.Ink();
    drawStruckLedger(empty, []);
    drawStruckLedger(grown, collectStruckGhosts(12, 0.25));
    expect(grown.count()).toBeGreaterThan(empty.count());
  });
});
```

## Steps

1. Create `draw-struck.test.ts` verbatim. Run vitest — red.
2. Create `draw-struck.ts` implementing the interface above. Run vitest — green.
3. Wire `collectStruckGhosts`, `drawStruckLedger` and `drawStruckLedgerText` into `Scene.tsx`.
4. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): draw struck-star ghost ledger in the chart margin
