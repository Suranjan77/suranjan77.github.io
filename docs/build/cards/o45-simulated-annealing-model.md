# Card O45: the simulated-annealing model — double well, Metropolis rule, detailed trace

Owner: qwen. Depends on: K6.

## Goal

Replace `simulated-annealing`'s model and its tests with the design's pinned 1D double-well energy landscape, exact Metropolis acceptance probability, and detailed proposal trace (recording every accepted and refused uphill step and every ridge crossing at pinned fixture `seed = 3`), while preserving `energy`, `metropolisAccept`, `AnnealingTrace`, and `runAnnealing(steps, tStart, cooling, seed = 1)` so `form.ts` stays compiling until O56 deletes it. Stub `Scene.tsx` (preserving `SimulatedAnnealingScene`) and `checks.ts`/`checks.test.ts` so the folder compiles cleanly while rebuilt.

## Read

- `docs/lessons/optimisation.md` lines 288–374 — the design (Honesty lines 360–368 pin `energy`, `metropolisAccept`, `AnnealingTrace`, `runAnnealing`, proposal `N(0, 0.55)`, geometric cooling `T₀·r^k` floored at `0.01`, start at `-1.65`).
- `src/viz/optimisation/simulated-annealing/model.ts` (whole, 53 lines) — existing exports.
- `src/viz/optimisation/simulated-annealing/Scene.tsx` lines 1–12 — default export name `SimulatedAnnealingScene` (`src/viz/registry.tsx` line 60).

## Files

- Modify: `src/viz/optimisation/simulated-annealing/model.ts` (replace whole file; keep existing exports, add constants, `AnnealingProposal`, `DetailedAnnealingTrace`, `runAnnealingDetailed`)
- Modify: `src/viz/optimisation/simulated-annealing/model.test.ts` (replace whole file with pinned tests)
- Modify: `src/viz/optimisation/simulated-annealing/Scene.tsx` (stub preserving `SimulatedAnnealingScene`; O48 replaces it)
- Create: `src/viz/optimisation/simulated-annealing/checks.ts` (stub; O46 replaces it)
- Create: `src/viz/optimisation/simulated-annealing/checks.test.ts` (stub; O46 replaces it)

Do NOT touch `form.ts` (O56 deletes it), `src/content/curriculum/lessons/optimisation.ts` (O47), or `src/viz/plate-lessons.ts` (O56).

## Interface

`src/viz/optimisation/simulated-annealing/model.ts`:

- Constants: `SA_START_X = -1.65`, `SA_DEEP_X = 1.55`, `SA_STEPS = 120`, `SA_COOLING = 0.97`, `SA_STEP_SD = 0.55`, `SA_TEMP_FLOOR = 0.01`, `SA_SEED = 3`.
- `energy(x: number): number`:
  `2.2 - 1.15 * Math.exp(-((x + 1.65) ** 2) / 0.45) - 2.15 * Math.exp(-((x - 1.55) ** 2) / 0.5) + 0.08 * x * x`.
- `metropolisAccept(deltaE: number, temp: number): number`:
  if `deltaE <= 0` return `1`; else `Math.exp(-deltaE / Math.max(1e-4, temp))`.
- `AnnealingTrace`: `{ xs: number[]; temps: number[]; acceptedUphill: number; bestX: number; bestE: number }`.
- `AnnealingProposal`: `{ step: number; fromX: number; toX: number; dE: number; temp: number; prob: number; accepted: boolean; crossedRidge: boolean }`.
- `DetailedAnnealingTrace extends AnnealingTrace`: `{ proposals: AnnealingProposal[]; refusedCount: number; ridgeCrossings: number }`.
- `runAnnealingDetailed(steps: number, tStart: number, cooling: number, seed = SA_SEED): DetailedAnnealingTrace`:
  - Uses `createRng(seed)` from `@/viz/kit/math/rng`, starts at `x = SA_START_X`.
  - For `k = 1..steps`: `temp = Math.max(SA_TEMP_FLOOR, tStart * Math.pow(cooling, k))`, `nx = Math.max(-2.9, Math.min(2.9, x + rng.normal(0, SA_STEP_SD)))`, `dE = energy(nx) - e`, `prob = metropolisAccept(dE, temp)`.
  - IMPORTANT: match exact RNG consumption of `runAnnealing`: only call `rng.next()` when `dE > 0` (`const accepted = dE <= 0 || rng.next() < prob`).
  - `crossedRidge = accepted && ((x < 0 && nx >= 0) || (x >= 0 && nx < 0))`.
  - Record `AnnealingProposal`, update `x, e, bestX, bestE, acceptedUphill, refusedCount, ridgeCrossings`, push `x` to `xs` and `temp` to `temps`.
- `runAnnealing(steps: number, tStart: number, cooling: number, seed = 1): AnnealingTrace`:
  - Calls `runAnnealingDetailed(steps, tStart, cooling, seed)` and returns `{ xs, temps, acceptedUphill, bestX, bestE }`.

Stub `Scene.tsx` (preserves default export `SimulatedAnnealingScene`; imports nothing from `./model`, `./checks`, or `./form`):

```tsx
"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function SimulatedAnnealingScene() {
  const lesson = useMemo(() => findLesson("simulated-annealing"), []);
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
        engraveText(ctx, "Slow Cooling", 960, 96, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Simulated annealing" steps={steps} />;
}
```

Stub `checks.ts` and `checks.test.ts`:

```ts
/* Placeholder — O46 replaces this file. */
export interface CheckInputs {
  step: number;
  controls: { tStart: number; strikes: number; dripRunning: boolean };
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

describe("simulated-annealing checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = { step: 0, controls: { tStart: 0.1, strikes: 0, dripRunning: false }, settled: false, seen: {} };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

`src/viz/optimisation/simulated-annealing/model.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  SA_COOLING, SA_DEEP_X, SA_SEED, SA_START_X, SA_STEPS,
  energy, metropolisAccept, runAnnealing, runAnnealingDetailed,
} from "./model";

describe("simulated-annealing model", () => {
  it("pins the double-well depths and Metropolis acceptance curve", () => {
    expect(energy(SA_START_X)).toBeCloseTo(1.2678, 3);
    expect(energy(0)).toBeCloseTo(2.1797, 3);
    expect(energy(SA_DEEP_X)).toBeCloseTo(0.2422, 3);
    expect(metropolisAccept(-0.5, 0.1)).toBe(1);
    expect(metropolisAccept(0, 0.1)).toBe(1);
    expect(metropolisAccept(energy(0) - energy(SA_START_X), 0.1)).toBeLessThan(2e-4);
    expect(metropolisAccept(0.5, 0.2)).toBeLessThan(metropolisAccept(0.5, 1.6));
  });

  it("stays trapped in the shallow left hollow over 20 cold strikes at T0 = 0.1", () => {
    const trace = runAnnealingDetailed(20, 0.1, SA_COOLING, SA_SEED);
    expect(trace.xs).toHaveLength(21);
    expect(trace.proposals).toHaveLength(20);
    expect(trace.ridgeCrossings).toBe(0);
    expect(Math.max(...trace.xs)).toBeLessThan(0);
    expect(trace.xs[20]).toBeCloseTo(-1.4265, 3);
    expect(trace.refusedCount).toBe(10);
  });

  it("vaults the ridge while hot at T0 = 1.6 and settles in the deep right hollow", () => {
    const trace = runAnnealingDetailed(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    const basic = runAnnealing(SA_STEPS, 1.6, SA_COOLING, SA_SEED);
    expect(trace.xs).toEqual(basic.xs);
    expect(trace.temps).toEqual(basic.temps);
    expect(trace.acceptedUphill).toBe(28);
    expect(trace.refusedCount).toBe(64);
    expect(trace.ridgeCrossings).toBe(3);
    const crossSteps = trace.proposals.filter((p) => p.crossedRidge).map((p) => p.step);
    expect(crossSteps).toEqual([15, 16, 21]);
    expect(trace.xs[SA_STEPS]).toBeCloseTo(1.4702, 3);
    expect(trace.temps[SA_STEPS]).toBeCloseTo(0.0414, 3);
  });
});
```

## Steps

1. Rewrite `src/viz/optimisation/simulated-annealing/model.ts` per Interface.
2. Replace `src/viz/optimisation/simulated-annealing/model.test.ts` verbatim.
3. Replace `src/viz/optimisation/simulated-annealing/Scene.tsx` with the stub above, preserving `SimulatedAnnealingScene`.
4. Create `checks.ts` and `checks.test.ts` stubs.
5. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/simulated-annealing && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/simulated-annealing
COMMIT: feat(viz): pin simulated-annealing double-well model and detailed trace at seed 3
