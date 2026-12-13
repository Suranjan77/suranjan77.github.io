# Card O34: particle-swarm draw — the hedged fields and contour hachure

Owner: qwen. Depends on: O33.

## Goal

Draw the patchwork of hedged fields filling `(140, 120)` to `(1420, 980)`, with grain depth rendered as contour hachure sampled directly from `ruggedLoss(x, y)` and subtle hedgerow dividers between parcels. The deepest hollow stays unmarked as required by the design, so the flock has to discover it. Pure drawing module `draw-fields.ts`, its unit test, and its wiring into `Scene.tsx`.

## Read

- `docs/lessons/optimisation.md` lines 217–220 — Composition: "The fields: a patchwork of hedged fields filling the world at (140, 120) to (1420, 980), each field's grain depth cut as contour hachure — the deepest hollows on the sheet the richest, one of them the flock's eventual prize, unmarked."
- `src/viz/optimisation/particle-swarm/Scene.tsx` — `LAYOUT.fields`, `fieldX`, `fieldY`.
- `src/viz/optimisation/landscapes-and-local-search/model.ts` lines 10–17 — `ruggedLoss(x, y)`.
- `src/viz/plate/engine/index.js` — `B.Ink`, `B.outline`, `B.stroke`, `B.hatch`, `Wash`.

## Files

- Create: `src/viz/optimisation/particle-swarm/draw-fields.ts`
- Create: `src/viz/optimisation/particle-swarm/draw-fields.test.ts`
- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (build static fields ink + wash in `build()`, draw before birds in `draw()`)

## Interface — `draw-fields.ts`

```ts
import { B, Wash } from "@/viz/plate/engine/index.js";
import { PIGMENT } from "@/viz/plate/sheet.js";
import { ruggedLoss } from "../landscapes-and-local-search/model";

export interface FieldsBounds {
  readonly rect: readonly [number, number, number, number]; // [140, 120, 1420, 980]
}

export interface FieldsRender {
  readonly ink: B.Ink;
  readonly wash: Wash;
  readonly sampleCount: number;
}

/** Converts loss to grain richness in [0, 1]: deepest hollow (~0.43) -> 1, outer ridge (~2.4) -> 0. */
export function fieldRichness(x: number, y: number): number;

/** Builds the static hedged-fields B.Ink (outer boundary, hedgerow subdivisions, and contour hachure
 *  driven by fieldRichness) and subtle warm Wash tinting the richest basins. No marker on GLOBAL_MIN. */
export function buildFields(bounds: FieldsBounds): FieldsRender;
```

Details:
- `fieldRichness(x, y)` clamps `(2.25 - ruggedLoss(x, y)) / 1.85` to `[0, 1]`.
- `buildFields` builds once in `Scene.tsx`'s `build()` (static across flights and control moves — never rebuilt per frame).
- Draws the outer field rectangle `[140, 120, 1420, 980]` with `B.outline`, four crooked hedgerow lines subdividing the patchwork using `B.stroke`, and a contour-hachure pass (`B.hatch` over the field polygon using a tone function derived from `fieldRichness` mapped from world pixel `(px, py)` back to model `(mx, my)`).
- Adds a low-alpha `Wash` (`PIGMENT.optimisation`, `alpha: 0.14`) over the rich hollows (`fieldRichness > 0.55`).
- Does NOT draw any star, circle, or label on `GLOBAL_MIN`.

## Behaviour checklist

- **Refit on resize**: Static world-space ink drawn inside `PlateStage`'s world transform; `build()` runs on mount and orientation flip.
- **Focus-leave stops gestures**: No interactive gestures in this module.
- **Every `sheet.invalidate()` trigger**: None added; fields are static and drawn on every existing frame invalidation.

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/draw-fields.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { GLOBAL_MIN } from "../landscapes-and-local-search/model";
import { buildFields, fieldRichness } from "./draw-fields";

describe("draw-fields", () => {
  it("scores the global hollow richer than local traps and outer edges", () => {
    const deep = fieldRichness(GLOBAL_MIN[0], GLOBAL_MIN[1]);
    const trap = fieldRichness(-1.4, 0.9);
    const edge = fieldRichness(-2.4, -2.0);
    expect(deep).toBeGreaterThan(0.9);
    expect(deep).toBeGreaterThan(trap);
    expect(trap).toBeGreaterThan(edge);
    expect(edge).toBeGreaterThanOrEqual(0);
    expect(deep).toBeLessThanOrEqual(1);
  });

  it("builds a non-empty static fields ink and wash within [140, 120, 1420, 980]", () => {
    const built = buildFields({ rect: [140, 120, 1420, 980] });
    expect(built.ink).toBeTruthy();
    expect(built.wash).toBeTruthy();
    expect(built.sampleCount).toBeGreaterThan(0);
  });
});
```

## Steps

1. Create `src/viz/optimisation/particle-swarm/draw-fields.ts` per Interface.
2. Create `src/viz/optimisation/particle-swarm/draw-fields.test.ts` verbatim.
3. Wire `buildFields({ rect: LAYOUT.fields })` into `Scene.tsx`'s `build()` and draw `fields.wash.draw(ctx, Infinity)` then `fields.ink.draw(ctx, Infinity)` in `draw()`.
4. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): draw hedged fields and contour hachure for particle-swarm
