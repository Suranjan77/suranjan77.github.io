# Card O30: the particle-swarm model — twenty-four birds, clamped speed, pinned seed

Owner: qwen. Depends on: K6.

## Goal

Replace `particle-swarm`'s model and its tests with the design's pinned PSO arithmetic (24 birds, fixed cognitive pull `c₁ = 1.2`, speed clamped at `0.65`, 60 flights, pinned fixture `seed = 709` where balanced search finds the global hollow and low-inertia / loud-horn collapses into a local trap), and stub `Scene.tsx` and `checks.ts` so the folder compiles cleanly while rebuilt. `runPso`'s exact signature and default `seed = 1` survive untouched, so `form.ts` stays compiling until O40 deletes it.

## Read

- `docs/lessons/optimisation.md` lines 199–287 — the design (Honesty lines 273–281 pin `SwarmParticle`, `SwarmState`, `runPso`, `c₁ = 1.2`, clamped speed `0.65`).
- `src/viz/optimisation/particle-swarm/model.ts` (whole, 58 lines) — existing exports `SwarmParticle`, `SwarmState`, `runPso`.
- `src/viz/optimisation/particle-swarm/Scene.tsx` lines 1–12 — default export name `ParticleSwarmScene` (`src/viz/registry.tsx` line 59).
- `src/viz/optimisation/landscapes-and-local-search/model.ts` lines 7–17 — `GLOBAL_MIN` and `ruggedLoss`.

## Files

- Modify: `src/viz/optimisation/particle-swarm/model.ts` (replace whole file; keep `SwarmParticle`, `SwarmState`, `runPso`, add constants and `tracePso`)
- Modify: `src/viz/optimisation/particle-swarm/model.test.ts` (replace whole file with pinned tests)
- Modify: `src/viz/optimisation/particle-swarm/Scene.tsx` (stub preserving `ParticleSwarmScene`; O33 replaces it)
- Create: `src/viz/optimisation/particle-swarm/checks.ts` (stub; O31 replaces it)
- Create: `src/viz/optimisation/particle-swarm/checks.test.ts` (stub; O31 replaces it)

Do NOT touch `form.ts` (O40 deletes it), `src/content/curriculum/lessons/optimisation.ts` (O32), or `src/viz/plate-lessons.ts` (O40).

## Interface

`src/viz/optimisation/particle-swarm/model.ts`:

- Constants: `PSO_COUNT = 24`, `PSO_C1 = 1.2`, `PSO_MAX_SPEED = 0.65`, `PSO_FLIGHTS = 60`, `PSO_SEED = 709`.
- `SwarmParticle` (`x, y, vx, vy, px, py, pLoss`) and `SwarmState` (`particles, gx, gy, gLoss`) — identical fields to today.
- `PsoTrace`: `{ frames: SwarmState[]; history: number[]; improvements: number[] }`.
- `tracePso(n: number, maxSteps: number, inertia: number, c1: number, c2: number, seed = PSO_SEED): PsoTrace`:
  - Uses `createRng(seed)` from `@/viz/kit/math/rng` and `ruggedLoss` from `../landscapes-and-local-search/model`.
  - Initialises `n` particles with `x = rng.uniform(-2.3, 2.3)`, `y = rng.uniform(-1.9, 1.9)`, `vx = rng.uniform(-0.2, 0.2)`, `vy = rng.uniform(-0.2, 0.2)`, `px = x`, `py = y`, `pLoss = ruggedLoss(x, y)`.
  - Finds opening best `(gx, gy, gLoss)` across particles; pushes cloned snapshot to `frames[0]` and `gLoss` to `history[0]`.
  - For each flight `s = 1..maxSteps`: updates each particle in order (`r1 = rng.next()`, `r2 = rng.next()`, velocity update, speed clamp at `PSO_MAX_SPEED = 0.65`, position clamp to `x ∈ [-2.45, 2.45]`, `y ∈ [-2.05, 2.05]`, personal best update, global best update). Records `s` in `improvements` whenever `gLoss` strictly decreases during flight `s`. Pushes cloned snapshot to `frames[s]` and `gLoss` to `history[s]`.
- `runPso(n: number, steps: number, inertia: number, c1: number, c2: number, seed = 1): SwarmState`:
  - Delegates to `tracePso(n, steps, inertia, c1, c2, seed).frames[steps]`.

Stub `Scene.tsx` (preserves default export `ParticleSwarmScene`; imports nothing from `./model`, `./checks`, or `./form`):

```tsx
"use client";

import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function ParticleSwarmScene() {
  const lesson = useMemo(() => findLesson("particle-swarm"), []);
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
        engraveText(ctx, "The Flock", 960, 96, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Particle swarm optimisation" steps={steps} />;
}
```

Stub `checks.ts` and `checks.test.ts`:

```ts
/* Placeholder — O31 replaces this file. */
export interface CheckInputs {
  step: number;
  controls: { w: number; c2: number; flight: number };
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

describe("particle-swarm checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = { step: 0, controls: { w: 0.72, c2: 1.4, flight: 0 }, settled: false, seen: {} };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

`src/viz/optimisation/particle-swarm/model.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { GLOBAL_MIN, ruggedLoss } from "../landscapes-and-local-search/model";
import { PSO_C1, PSO_COUNT, PSO_FLIGHTS, PSO_MAX_SPEED, PSO_SEED, runPso, tracePso } from "./model";

describe("particle-swarm model", () => {
  it("matches runPso at every flight and clamps every bird's speed at 0.65", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(trace.frames).toHaveLength(PSO_FLIGHTS + 1);
    expect(trace.history).toHaveLength(PSO_FLIGHTS + 1);
    const direct = runPso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(trace.frames[PSO_FLIGHTS].gLoss).toBeCloseTo(direct.gLoss, 12);
    expect(trace.frames[PSO_FLIGHTS].gx).toBeCloseTo(direct.gx, 12);
    expect(trace.frames[PSO_FLIGHTS].gy).toBeCloseTo(direct.gy, 12);

    let maxSpeed = 0;
    for (const frame of trace.frames) {
      for (const p of frame.particles) {
        const speed = Math.hypot(p.vx, p.vy);
        expect(speed).toBeLessThanOrEqual(PSO_MAX_SPEED + 1e-12);
        if (speed > maxSpeed) maxSpeed = speed;
      }
    }
    expect(maxSpeed).toBeCloseTo(PSO_MAX_SPEED, 6);
  });

  it("converges to the deepest basin with balanced w = 0.72, c2 = 1.4", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    expect(trace.history[0]).toBeCloseTo(1.3973, 3);
    const end = trace.frames[PSO_FLIGHTS];
    expect(end.gLoss).toBeCloseTo(0.4282, 3);
    expect(Math.hypot(end.gx - GLOBAL_MIN[0], end.gy - GLOBAL_MIN[1])).toBeLessThan(0.1);
    for (const p of end.particles) {
      expect(Math.hypot(p.px - end.gx, p.py - end.gy)).toBeLessThan(0.05);
      expect(p.pLoss).toBeCloseTo(ruggedLoss(p.px, p.py), 12);
    }
  });

  it("collapses prematurely onto a shallow trap with w = 0.2, c2 = 2.8", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.2, PSO_C1, 2.8, PSO_SEED);
    const end = trace.frames[PSO_FLIGHTS];
    expect(end.gLoss).toBeCloseTo(1.0604, 3);
    expect(Math.hypot(end.gx - GLOBAL_MIN[0], end.gy - GLOBAL_MIN[1])).toBeGreaterThan(3.0);
    expect(trace.history[5]).toBeCloseTo(1.0605, 3);
  });

  it("keeps history monotonically non-increasing and records every lantern move", () => {
    const trace = tracePso(PSO_COUNT, PSO_FLIGHTS, 0.72, PSO_C1, 1.4, PSO_SEED);
    for (let s = 1; s < trace.history.length; s++) {
      expect(trace.history[s]).toBeLessThanOrEqual(trace.history[s - 1] + 1e-12);
      const improved = trace.history[s] < trace.history[s - 1];
      expect(trace.improvements.includes(s)).toBe(improved);
    }
    expect(trace.improvements).toHaveLength(29);
  });
});
```

## Steps

1. Rewrite `src/viz/optimisation/particle-swarm/model.ts` per Interface.
2. Replace `src/viz/optimisation/particle-swarm/model.test.ts` with the test file above.
3. Replace `src/viz/optimisation/particle-swarm/Scene.tsx` with the stub above, preserving `ParticleSwarmScene`.
4. Create `checks.ts` and `checks.test.ts` stubs.
5. Run CHECK.

CHECK: npx vitest run src/viz/optimisation/particle-swarm && npx tsc --noEmit -p . && npx eslint src/viz/optimisation/particle-swarm
COMMIT: feat(viz): pin particle-swarm model with 60-flight trace and seed 709
