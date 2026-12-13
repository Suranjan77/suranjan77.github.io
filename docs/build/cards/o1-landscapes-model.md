# Card O1: the local-search model — rugged range, greedy climber and pinned fixture

Owner: qwen. Depends on: K6.

## Goal

Replace the `landscapes-and-local-search` lesson's model and its test, and replace its Scene
with a stub the later cards build on. The design (The climber in the fog,
`docs/lessons/optimisation.md` lines 28–112) pins `GLOBAL_MIN`, `ruggedLoss`, `SearchRun`
and `runSearch(mode, restarts, budget, seed)` verbatim so every expedition's chalk track and
every oil measure are honest to the model — and `genetic-algorithm/model.ts` imports
`ruggedLoss` from this file, so its signature and arithmetic stay identical. We add pure
helpers (`SCENE_SEED`, `BUDGET`, `GLOBAL_RING_RADIUS`, `perExpeditionBudget`,
`firstRingHit`) so checks and draw cards share one definition of ring entry and budget split.
`form.ts` imports only survivors (`GLOBAL_MIN`, `ruggedLoss`, `runSearch`, `SearchRun`), so
it stays untouched until O11 deletes it. Stub `checks.ts` / `checks.test.ts` are created so
the folder compiles cleanly from here on; O2 replaces both.

The scene fixture is pinned at **`SCENE_SEED = 7`** with **`BUDGET = 180`**: at seed 7 a
single hill climber (`restarts = 1`) gets trapped in the southwest shallow basin (`bestLoss`
≈ 1.1914, never entering the global ring), whereas eight expeditions (`restarts = 8`, 22
measures each) locate the global pit on expedition 6 at measure 112 (`bestLoss` ≈ 0.4825).

## Read

- `docs/lessons/optimisation.md` lines 28–112 — the design (Honesty lines 97–106).
- `docs/build/CARD-TEMPLATE.md` (whole) — card shape and limits.
- `src/viz/optimisation/landscapes-and-local-search/model.ts` (whole, 67 lines) — existing
  exports that must survive untouched in signature (`GLOBAL_MIN`, `ruggedLoss`, `SearchRun`,
  `runSearch`) because `genetic-algorithm/model.ts` and `form.ts` import them.
- `src/viz/optimisation/landscapes-and-local-search/model.test.ts` (whole, 10 lines).
- `src/viz/optimisation/landscapes-and-local-search/Scene.tsx` lines 1–15 — default export
  name `LocalSearchScene` (imported by `src/viz/registry.tsx` line 57).

## Files

- Modify: `src/viz/optimisation/landscapes-and-local-search/model.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/model.test.ts`
- Modify: `src/viz/optimisation/landscapes-and-local-search/Scene.tsx` (stub; O4 replaces it;
  default export stays `LocalSearchScene`)
- Create: `src/viz/optimisation/landscapes-and-local-search/checks.ts` (stub; O2 replaces it)
- Create: `src/viz/optimisation/landscapes-and-local-search/checks.test.ts` (stub; O2 replaces it)

Do NOT touch `form.ts` (O11 deletes it), `src/content/curriculum/lessons/optimisation.ts`
(O3) or `src/viz/plate-lessons.ts` (O11 registers the slug).

## Interface

`model.ts` — keeps every existing export with identical arithmetic and adds five pure
constants/helpers:

- `GLOBAL_MIN: readonly [number, number] = [1.35, -1.05]`
- `SCENE_SEED = 7` — pinned fixture seed where 1 expedition traps and 8 find the global pit.
- `BUDGET = 180` — total function evaluations split across expeditions.
- `GLOBAL_RING_RADIUS = 0.45` — radius in domain units of the dashed ring around `GLOBAL_MIN`.
- `ruggedLoss(x: number, y: number): number` — exact existing four-well + bowl formula.
- `perExpeditionBudget(restarts: number, budget = BUDGET): number` —
  `Math.max(4, Math.floor(budget / Math.max(1, restarts)))`.
- `SearchRun`: `{ paths: [number, number][][]; bestPoint: [number, number]; bestLoss: number }`.
- `runSearch(mode: "random" | "hill", restarts: number, budget: number, seed = 1): SearchRun`
  — exact existing implementation using `createRng(seed)` from `@/viz/kit/math/rng` and
  `perExpeditionBudget(restarts, budget)`.
- `RingHit`: `{ expedition: number; measure: number; point: [number, number]; loss: number }`.
- `firstRingHit(mode: "random" | "hill", restarts: number, budget: number, seed: number, radius = GLOBAL_RING_RADIUS): RingHit | null`
  — replays the exact same `createRng(seed)` evaluation sequence as `runSearch` and returns
  the first 1-indexed `{ expedition, measure, point, loss }` whose Euclidean distance to
  `GLOBAL_MIN` is `<= radius` (for `"hill"`, only accepted points or bivouac starts light the
  lantern inside the ring; for `"random"`, every sampled point counts as expedition 1), or
  `null` if no lantern enters the ring.

The stub `Scene.tsx`, in full (O4 replaces it; default export `LocalSearchScene`):

```tsx
"use client";

/* Placeholder while the climber-in-the-fog scene is rebuilt — O4 replaces this file.
   It must not import ./checks, ./model or ./form: those are being rewritten around it. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function LocalSearchScene() {
  const lesson = useMemo(() => findLesson("landscapes-and-local-search"), []);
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
        engraveText(ctx, "Local Search", 960, 88, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Landscapes and local search" steps={steps} />;
}
```

The stubs `checks.ts` and `checks.test.ts` (O2 replaces both):

```ts
/* Placeholder — O2 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { mode: "hill" | "random"; restarts: number; progress: number };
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

/* Placeholder — O2 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { mode: "hill", restarts: 1, progress: 0 },
      settled: false,
      seen: {},
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

Replace `src/viz/optimisation/landscapes-and-local-search/model.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import {
  BUDGET,
  GLOBAL_MIN,
  GLOBAL_RING_RADIUS,
  SCENE_SEED,
  firstRingHit,
  perExpeditionBudget,
  ruggedLoss,
  runSearch,
} from "./model";

describe("landscapes-and-local-search model", () => {
  it("places the global pit strictly deeper than the three local traps", () => {
    const globalVal = ruggedLoss(GLOBAL_MIN[0], GLOBAL_MIN[1]);
    expect(globalVal).toBeCloseTo(0.4339, 3);
    expect(ruggedLoss(-1.4, 0.9)).toBeCloseTo(1.0705, 3);
    expect(ruggedLoss(-1.1, -1.1)).toBeCloseTo(1.1914, 3);
    expect(ruggedLoss(1.1, 1.2)).toBeCloseTo(1.2618, 3);
    expect(globalVal).toBeLessThan(0.5);
  });

  it("splits the 180-evaluation budget evenly with a floor of 4", () => {
    expect(perExpeditionBudget(1, BUDGET)).toBe(180);
    expect(perExpeditionBudget(4, BUDGET)).toBe(45);
    expect(perExpeditionBudget(8, BUDGET)).toBe(22);
    expect(perExpeditionBudget(100, BUDGET)).toBe(4);
  });

  it("traps a single climber at SCENE_SEED = 7 in a shallow local basin", () => {
    const run = runSearch("hill", 1, BUDGET, SCENE_SEED);
    expect(run.paths).toHaveLength(1);
    expect(run.paths[0]).toHaveLength(6);
    expect(run.bestLoss).toBeCloseTo(1.1914, 3);
    const dist = Math.hypot(run.bestPoint[0] - GLOBAL_MIN[0], run.bestPoint[1] - GLOBAL_MIN[1]);
    expect(dist).toBeGreaterThan(2.0);
    expect(firstRingHit("hill", 1, BUDGET, SCENE_SEED)).toBeNull();
  });

  it("only accepts strictly lower steps along every hill-climbing path", () => {
    const run = runSearch("hill", 8, BUDGET, SCENE_SEED);
    expect(run.paths).toHaveLength(8);
    for (const path of run.paths) {
      for (let i = 1; i < path.length; i++) {
        expect(ruggedLoss(path[i][0], path[i][1])).toBeLessThan(
          ruggedLoss(path[i - 1][0], path[i - 1][1]),
        );
      }
    }
  });

  it("finds the global pit with 8 restarts at SCENE_SEED = 7 on expedition 6, measure 112", () => {
    const run = runSearch("hill", 8, BUDGET, SCENE_SEED);
    expect(run.bestLoss).toBeCloseTo(0.4825, 3);
    const hit = firstRingHit("hill", 8, BUDGET, SCENE_SEED);
    expect(hit).not.toBeNull();
    expect(hit!.expedition).toBe(6);
    expect(hit!.measure).toBe(112);
    expect(Math.hypot(hit!.point[0] - GLOBAL_MIN[0], hit!.point[1] - GLOBAL_MIN[1])).toBeLessThanOrEqual(
      GLOBAL_RING_RADIUS,
    );
  });

  it("samples 180 blind points in random mode and stays deterministic for a seed", () => {
    const a = runSearch("random", 1, BUDGET, SCENE_SEED);
    const b = runSearch("random", 1, BUDGET, SCENE_SEED);
    expect(a.paths).toHaveLength(1);
    expect(a.paths[0]).toHaveLength(BUDGET);
    expect(a.bestLoss).toBeCloseTo(0.7631, 3);
    expect(a.bestPoint).toEqual(b.bestPoint);
    const hit = firstRingHit("random", 1, BUDGET, SCENE_SEED);
    expect(hit).not.toBeNull();
    expect(hit!.expedition).toBe(1);
    expect(hit!.measure).toBe(122);
  });
});
```

## Steps

1. Rewrite `src/viz/optimisation/landscapes-and-local-search/model.ts` keeping `GLOBAL_MIN`,
   `ruggedLoss`, `SearchRun` and `runSearch` exact, and exporting `SCENE_SEED`, `BUDGET`,
   `GLOBAL_RING_RADIUS`, `perExpeditionBudget`, `RingHit` and `firstRingHit`.
2. Replace `model.test.ts` with the exact test file above.
3. Replace `Scene.tsx` with the stub above (preserving default export `LocalSearchScene`).
4. Create `checks.ts` and `checks.test.ts` stubs verbatim.
5. Run CHECK below.

CHECK: npx vitest run src/viz/optimisation/landscapes-and-local-search && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/landscapes-and-local-search
COMMIT: feat(viz): pin local-search model fixture at seed 7 and stub scene
