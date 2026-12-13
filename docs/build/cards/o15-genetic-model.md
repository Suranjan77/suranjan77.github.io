# Card O15: the genetic-algorithm model — elitist selection, crossover and Gaussian jitter

Owner: qwen. Depends on: K6.

## Goal

Replace the `genetic-algorithm` lesson's model and its test, and replace its Scene with a
stub the later cards build on. The design (The fancier's pedigree,
`docs/lessons/optimisation.md` lines 113–198) pins `Individual`, `GaGeneration` and
`evolveGa(popSize, generations, mutation, seed)` verbatim so every season's flock, top
quartile elites, coordinate crossover, isotropic Gaussian jitter and `diversity` spread are
honest to the model. We keep those exports identical (so `form.ts` continues to compile until
O25 deletes it) and add pure constants/helpers (`POP_SIZE = 32`, `SCENE_SEED = 1`,
`RINGED_COUNT = 4`, `eliteCount`, `ringedSpread`) for the checks and draw modules. Stub
`checks.ts` / `checks.test.ts` are created so the folder compiles cleanly from here on; O16
replaces both.

## Read

- `docs/lessons/optimisation.md` lines 113–198 — the design (Honesty lines 182–192).
- `docs/build/CARD-TEMPLATE.md` (whole) — card shape and limits.
- `src/viz/optimisation/genetic-algorithm/model.ts` (whole, 49 lines) — existing exports
  (`Individual`, `GaGeneration`, `evolveGa`) importing `ruggedLoss` from
  `../landscapes-and-local-search/model`.
- `src/viz/optimisation/genetic-algorithm/Scene.tsx` lines 1–15 — default export name
  `GeneticAlgorithmScene` (imported by `src/viz/registry.tsx` line 58).

## Files

- Modify: `src/viz/optimisation/genetic-algorithm/model.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/model.test.ts`
- Modify: `src/viz/optimisation/genetic-algorithm/Scene.tsx` (stub; O18 replaces it; default
  export stays `GeneticAlgorithmScene`)
- Create: `src/viz/optimisation/genetic-algorithm/checks.ts` (stub; O16 replaces it)
- Create: `src/viz/optimisation/genetic-algorithm/checks.test.ts` (stub; O16 replaces it)

Do NOT touch `form.ts` (O25 deletes it), `src/content/curriculum/lessons/optimisation.ts`
(O17) or `src/viz/plate-lessons.ts` (O25 registers the slug).

## Interface

`model.ts` — keeps every existing export with identical arithmetic and adds pure helpers:

- `POP_SIZE = 32` — the thirty-two birds on the breeding chart.
- `SCENE_SEED = 1` — pinned fixture seed.
- `RINGED_COUNT = 4` — the four best lines ringed on the chart.
- `eliteCount(popSize: number): number` — `Math.max(2, Math.floor(popSize * 0.25))` (8 for 32).
- `Individual`: `{ x: number; y: number; loss: number }`.
- `GaGeneration`: `{ pop: Individual[]; best: Individual; diversity: number }`.
- `evolveGa(popSize: number, generations: number, mutation: number, seed = 1): GaGeneration`
  — exact existing implementation using `createRng(seed)` and `ruggedLoss`.
- `ringedSpread(gen: GaGeneration, count = RINGED_COUNT): number` — maximum Euclidean
  distance from `gen.best` among the top `count` individuals in `gen.pop`.

The stub `Scene.tsx`, in full (O18 replaces it; default export `GeneticAlgorithmScene`):

```tsx
"use client";

/* Placeholder while the fancier's pedigree scene is rebuilt — O18 replaces this file.
   It must not import ./checks, ./model or ./form: those are being rewritten around it. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function GeneticAlgorithmScene() {
  const lesson = useMemo(() => findLesson("genetic-algorithm"), []);
  const steps = lesson?.steps ?? [];
  const mount: PlateMount = (host) => {
    let ink: B.Ink | null = null;
    host.ready();
    return {
      build() {
        ink = new B.Ink();
        borderInk(ink, [70, 44, 1850, 1036]);
        ink.instant("main");
        ink.build();
      },
      draw(ctx: CanvasRenderingContext2D) {
        if (!ink) return false;
        ink.draw(ctx, Infinity);
        engraveText(ctx, "Pedigree Chart", 960, 88, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Genetic algorithms" steps={steps} />;
}
```

The stubs `checks.ts` and `checks.test.ts` (O16 replaces both):

```ts
/* Placeholder — O16 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { season: number; sigma: number };
  settled: boolean;
  seen: Record<string, boolean>;
}

export function checkMet(i: CheckInputs): boolean {
  return i.settled;
}
```

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — O16 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { season: 0, sigma: 0.25 },
      settled: false,
      seen: {},
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

Replace `src/viz/optimisation/genetic-algorithm/model.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import {
  POP_SIZE,
  RINGED_COUNT,
  SCENE_SEED,
  eliteCount,
  evolveGa,
  ringedSpread,
} from "./model";

describe("genetic-algorithm model", () => {
  it("keeps the top quartile as elites with a floor of 2", () => {
    expect(eliteCount(POP_SIZE)).toBe(8);
    expect(eliteCount(4)).toBe(2);
    expect(eliteCount(12)).toBe(3);
  });

  it("pulls the 32-bird flock into the deepest valley over 12 seasons at sigma = 0.25", () => {
    const g0 = evolveGa(POP_SIZE, 0, 0.25, SCENE_SEED);
    const g12 = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    expect(g0.pop).toHaveLength(POP_SIZE);
    expect(g0.best.loss).toBeCloseTo(0.582, 3);
    expect(g0.diversity).toBeCloseTo(1.7943, 3);

    expect(g12.best.loss).toBeCloseTo(0.4291, 3);
    expect(g12.best.loss).toBeLessThan(g0.best.loss);
    expect(g12.diversity).toBeCloseTo(0.4141, 3);
    expect(ringedSpread(g12, RINGED_COUNT)).toBeCloseTo(0.1821, 3);
    expect(ringedSpread(g12, RINGED_COUNT)).toBeLessThan(0.25);
  });

  it("separates diversity cleanly across sigma = 0.02, 0.25 and 0.85 after 8 seasons", () => {
    const low = evolveGa(POP_SIZE, 8, 0.02, SCENE_SEED);
    const mid = evolveGa(POP_SIZE, 8, 0.25, SCENE_SEED);
    const high = evolveGa(POP_SIZE, 8, 0.85, SCENE_SEED);
    expect(low.diversity).toBeCloseTo(0.0357, 3);
    expect(mid.diversity).toBeCloseTo(0.3502, 3);
    expect(high.diversity).toBeCloseTo(1.0255, 3);
    expect(low.diversity).toBeLessThan(0.1);
    expect(mid.diversity).toBeGreaterThan(low.diversity);
    expect(mid.diversity).toBeLessThan(high.diversity);
    expect(high.diversity).toBeGreaterThan(0.9);
  });

  it("is deterministic for a given seed and keeps population sorted by loss", () => {
    const a = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const b = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    expect(a.best).toEqual(b.best);
    expect(a.diversity).toBe(b.diversity);
    for (let i = 1; i < a.pop.length; i++) {
      expect(a.pop[i].loss).toBeGreaterThanOrEqual(a.pop[i - 1].loss);
    }
  });
});
```

## Steps

1. Rewrite `src/viz/optimisation/genetic-algorithm/model.ts` keeping `Individual`,
   `GaGeneration` and `evolveGa` exact, and exporting `POP_SIZE`, `SCENE_SEED`,
   `RINGED_COUNT`, `eliteCount` and `ringedSpread`.
2. Replace `model.test.ts` with the exact test file above.
3. Replace `Scene.tsx` with the stub above (preserving default export `GeneticAlgorithmScene`).
4. Create `checks.ts` and `checks.test.ts` stubs verbatim.
5. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/genetic-algorithm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/genetic-algorithm
COMMIT: feat(viz): pin genetic-algorithm model fixture at popSize 32 and stub scene
