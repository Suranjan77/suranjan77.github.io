# Card O55: simulated-annealing draw — the pinned quench card

Owner: qwen. Depends on: O48, O54.

## Goal

Draw the pinned quench card at `(1480, 820)–(1790, 972)` in the lower-right corner beside the bench: a small pinned card depicting a hot bar plunged straight into cold water, with jagged frozen crystal grains locked around flaws — showing slow cooling's opposite without arguing it. Pure static module `draw-quench.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 327–329 — Composition: "The quench card: a pinned card at (1620, 900) with a small drawing — a bar plunged straight from white to water, its grains locked around the flaws it had at the plunge; the slow cooling's opposite, shown, not argued."
- `src/viz/optimisation/simulated-annealing/Scene.tsx` — `LAYOUT.quench`.

## Files

- Create: `src/viz/optimisation/simulated-annealing/draw-quench.ts`
- Create: `src/viz/optimisation/simulated-annealing/draw-quench.test.ts`
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (build static quench card in `build()`, draw in `draw()` with caption `"Quench — cooled too fast"` via `writeScript`)

## Interface — `draw-quench.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";

export interface QuenchCardRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly grainCount: number;
}

/** Builds the static pinned card at rect [x0, y0, x1, y1]: card border with brass pin dot at top
 *  centre, water trough with Wash (PIGMENT.blueGrey), plunging iron bar, and jagged locked grain
 *  boundaries around flaws inside the bar. */
export function buildQuenchCard(
  rect: readonly [number, number, number, number], // [1480, 820, 1790, 972]
): QuenchCardRender;
```

Details:
- Static ink built once in `Scene.tsx`'s `build()`.
- Card label `"Quench — cooled too fast"` drawn via `writeScript` at bottom of card (plain words only; no forbidden words).

## Behaviour checklist

- **Refit on resize**: Static world-space ink drawn inside `PlateStage`'s world transform; `build()` runs on mount and orientation flip.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: None added; static card draws on every existing frame invalidation.

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/draw-quench.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildQuenchCard } from "./draw-quench";

describe("draw-quench", () => {
  it("builds a static quench card ink and water wash inside LAYOUT.quench", () => {
    const card = buildQuenchCard([1480, 820, 1790, 972]);
    expect(card.ink).toBeTruthy();
    expect(card.wash).toBeTruthy();
    expect(card.grainCount).toBeGreaterThanOrEqual(5);
  });
});
```

## Steps

1. Create `src/viz/optimisation/simulated-annealing/draw-quench.ts` per Interface.
2. Create `src/viz/optimisation/simulated-annealing/draw-quench.test.ts` verbatim.
3. Wire `buildQuenchCard(LAYOUT.quench)` into `Scene.tsx`'s `build()`, draw wash + ink in `draw()`, and write `"Quench — cooled too fast"` via `writeScript`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): draw pinned quench card for simulated-annealing
