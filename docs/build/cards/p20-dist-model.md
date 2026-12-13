# Card P20: the distributions-and-sampling model — seeded inverse-CDF chute

Owner: qwen. Depends on: K6.

## Goal

Replace the `distributions-and-sampling` lesson's model and its test wholesale, dropping
the old `STATIONS` constant and the unused `skewed`/`uniform` shapes so the model carries
only the three carved boards in the design (`normal`, `exponential`, `bimodal`) plus the
exact seeded inverse-CDF arithmetic. Replace `Scene.tsx` with a compiling stub preserving
its default export `DistributionsScene`, and replace `checks.ts` and `checks.test.ts` with
compiling stubs (dropping `restsOn` early so nothing imports `STATIONS`); P21 replaces
both checks files and P23 replaces `Scene.tsx`.

## Read

- `docs/lessons/probability.md` lines 123–205 — the design (*The hopper and the ramp
  board*, running head *Sampling*, Honesty lines 192–197).
- `docs/build/CARD-TEMPLATE.md` (whole) — card shape and limits.
- `docs/build/cards/p80-mle-model.md` (whole) — house pattern for model + stub cards.
- `src/viz/probability/distributions-and-sampling/model.ts` (whole, 138 lines) — old model
  with `STATIONS`, `ROUNDUL_US`, and five distributions.
- `src/viz/probability/distributions-and-sampling/Scene.tsx` lines 120–135 — default
  export name `DistributionsScene` (imported by `src/viz/registry.tsx` line 15).
- `src/viz/kit/math/stats.ts` lines 19–70 — `normalPdf`, `normalCdf`, `invertMonotone`.
- `src/viz/kit/math/rng.ts` lines 1–35 — `createRng`, `type Rng`.

## Files

- Modify: `src/viz/probability/distributions-and-sampling/model.ts` (replace wholesale)
- Modify: `src/viz/probability/distributions-and-sampling/model.test.ts` (replace wholesale)
- Modify: `src/viz/probability/distributions-and-sampling/Scene.tsx` (compiling stub;
  default export stays `DistributionsScene`)
- Modify: `src/viz/probability/distributions-and-sampling/checks.ts` (compiling stub;
  P21 replaces it)
- Modify: `src/viz/probability/distributions-and-sampling/checks.test.ts` (compiling stub;
  P21 replaces it)

## Interface — `model.ts`

Pure mathematics — imports only `invertMonotone`, `normalCdf`, `normalPdf` from
`@/viz/kit/math/stats` and `createRng`, `type Rng` from `@/viz/kit/math/rng`. No DOM, no
React, no `STATIONS`.

- `WINDOW: readonly [number, number] = [-4, 4]` — bounded drawing window; tails beyond it
  are clipped from the floor bins but included in the CDF.
- `BIN_COUNT = 40` — 40 equal-width bins across `WINDOW` (bin width `0.2`, 23.5 world px
  each across the 940 px floor).
- `PILE_N = 2000` — full pour size.
- `DEFAULT_SEED = 17` — pinned seed for the scene's pours (same seed, same pile).
- `EXPONENTIAL_RATE = 2` — exponential board rate, support starting at `WINDOW[0] = -4`.
- `INSET_US: readonly number[] = [0.1, 0.3, 0.5, 0.7, 0.9]` — five equally spaced chances
  for the Fig. 3 inset (replaces the old `ROUNDUL_US`).
- `type DistributionId = "normal" | "exponential" | "bimodal"`.
- `interface Distribution { id: DistributionId; label: string; pdf(x: number): number; cdf(x: number): number; quantile(u: number): number }`.
- `distributions: Record<DistributionId, Distribution>`:
  - `normal`: standard normal `N(0, 1)`, inverse CDF by bisection over `[-40, 40]` (80
    iterations, `u` clamped to `[1e-12, 1 - 1e-12]`).
  - `exponential`: shifted to `t = x - WINDOW[0]`, `pdf = t < 0 ? 0 : λ e^{-λt}`,
    `cdf = t <= 0 ? 0 : 1 - e^{-λt}` with `λ = EXPONENTIAL_RATE = 2`.
  - `bimodal`: `0.4 * N(-1.6, 0.55^2) + 0.6 * N(1.2, 0.8^2)`, inverse CDF by bisection.
- `distributionIds: DistributionId[] = Object.keys(distributions) as DistributionId[]`.
- `bandProbability(d, a, b)` — `d.cdf(Math.max(a, b)) - d.cdf(Math.min(a, b))`.
- `drawSample(d, rng): { u: number; x: number }` — one uniform `u = rng.next()` and its
  inverse-CDF landing `x = d.quantile(u)`.
- `drawGrains(d, n, seed): { u: number; x: number }[]` — `n` seeded `{ u, x }` draws.
- `drawSamples(d, n, seed): number[]` — `n` seeded `x` landings (same sequence as
  `drawGrains(d, n, seed).map(g => g.x)`).
- `binIndex(x): number` — `-1` if `x < WINDOW[0] || x >= WINDOW[1]`, else
  `Math.floor(((x - WINDOW[0]) / (WINDOW[1] - WINDOW[0])) * BIN_COUNT)`.
- `binWidth(): number` — `(WINDOW[1] - WINDOW[0]) / BIN_COUNT` (`0.2`).
- `pileCounts(xs: readonly number[]): number[]` — length-`BIN_COUNT` array counting
  landings per bin, clipping landings outside `WINDOW`.
- `peakDensity(d): number` — maximum of `d.pdf(x)` sampled over 401 points across `WINDOW`.

### Stub `Scene.tsx` (P23 replaces this file)

```tsx
"use client";

/* Placeholder while the hopper and ramp board are rebuilt — P23 replaces this file.
   It must not import ./checks or ./model: those are being rewritten around it. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function DistributionsScene() {
  const lesson = useMemo(() => findLesson("distributions-and-sampling"), []);
  const steps = lesson?.steps ?? [];
  const mount: PlateMount = useMemo(
    () => (host) => {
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
          engraveText(ctx, "Sampling", 960, 100, { font: FONTS.roman, size: 30, track: 0.14 });
          return false;
        },
      };
    },
    [],
  );
  return <PlateStage mount={mount} label="Distributions and sampling" steps={steps} />;
}
```

### Stub `checks.ts` and `checks.test.ts` (P21 replaces both)

```ts
/* Placeholder — P21 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { n: number };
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

/* Placeholder — P21 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = { step: 0, controls: { n: 0 }, settled: false, seen: {} };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

Replace `src/viz/probability/distributions-and-sampling/model.test.ts` with:

```ts
import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import {
  BIN_COUNT,
  DEFAULT_SEED,
  EXPONENTIAL_RATE,
  INSET_US,
  PILE_N,
  WINDOW,
  bandProbability,
  binIndex,
  binWidth,
  distributionIds,
  distributions,
  drawGrains,
  drawSample,
  drawSamples,
  peakDensity,
  pileCounts,
} from "./model";

describe("distributions and sampling model", () => {
  it("exposes exactly the three boards in the design", () => {
    expect(distributionIds).toEqual(["normal", "exponential", "bimodal"]);
  });

  for (const id of distributionIds) {
    const d = distributions[id];

    describe(d.label, () => {
      it("has a density that integrates to (almost) one on the window", () => {
        let area = 0;
        const h = 0.0005;
        for (let x = WINDOW[0]; x < WINDOW[1]; x += h) area += d.pdf(x + h / 2) * h;
        expect(area).toBeGreaterThan(0.99);
        expect(area).toBeLessThanOrEqual(1.0001);
      });

      it("has a monotone CDF rising from 0 to 1 and matching the density area", () => {
        expect(d.cdf(-40)).toBeCloseTo(0, 6);
        expect(d.cdf(40)).toBeCloseTo(1, 6);
        let prev = -Infinity;
        for (let x = -5; x <= 5; x += 0.05) {
          expect(d.cdf(x)).toBeGreaterThanOrEqual(prev - 1e-12);
          prev = d.cdf(x);
        }
        let area = 0;
        const h = 0.0005;
        for (let x = -1; x < 1.5; x += h) area += d.pdf(x + h / 2) * h;
        expect(bandProbability(d, -1, 1.5)).toBeCloseTo(area, 3);
      });

      it("inverts the CDF by bisection", () => {
        for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) {
          expect(d.cdf(d.quantile(u))).toBeCloseTo(u, 6);
        }
      });

      it("produces inverse-CDF samples matching band probabilities", () => {
        const rng = createRng(DEFAULT_SEED);
        const n = 20000;
        let inside = 0;
        for (let i = 0; i < n; i++) {
          const { x } = drawSample(d, rng);
          if (x >= -0.5 && x <= 1) inside++;
        }
        expect(inside / n).toBeCloseTo(bandProbability(d, -0.5, 1), 1);
      });
    });
  }

  it("treats band edges in either order and matches the standard normal ±1 band", () => {
    const d = distributions.normal;
    expect(bandProbability(d, 1, -1)).toBeCloseTo(bandProbability(d, -1, 1), 12);
    expect(bandProbability(d, -1, 1)).toBeCloseTo(0.6827, 3);
  });

  it("bins the bounded window [-4, 4] into 40 equal bins of width 0.2", () => {
    expect(WINDOW).toEqual([-4, 4]);
    expect(BIN_COUNT).toBe(40);
    expect(binWidth()).toBeCloseTo(0.2, 12);
    expect(binIndex(WINDOW[0])).toBe(0);
    expect(binIndex(WINDOW[1] - 1e-9)).toBe(BIN_COUNT - 1);
    expect(binIndex(WINDOW[0] - 0.01)).toBe(-1);
    expect(binIndex(WINDOW[1])).toBe(-1);
  });

  it("clips landings outside the window when counting the pile", () => {
    const counts = pileCounts([WINDOW[0], WINDOW[0], 0, WINDOW[1] - 1e-9, WINDOW[1], 5, -5]);
    expect(counts).toHaveLength(BIN_COUNT);
    expect(counts[0]).toBe(2);
    expect(counts[20]).toBe(1);
    expect(counts[BIN_COUNT - 1]).toBe(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(4);
  });

  it("is reproducible for a seed: drawSamples and drawGrains agree", () => {
    const a = drawSamples(distributions.normal, 60, 11);
    const b = drawSamples(distributions.normal, 60, 11);
    const c = drawSamples(distributions.normal, 60, 12);
    const grains = drawGrains(distributions.normal, 60, 11);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(grains.map((g) => g.x)).toEqual(a);
  });

  it("pins the seeded 2,000-grain piles and peak densities", () => {
    expect(PILE_N).toBe(2000);
    const normCounts = pileCounts(drawSamples(distributions.normal, PILE_N, DEFAULT_SEED));
    expect(Math.max(...normCounts)).toBe(170);
    expect(normCounts[20]).toBe(170);
    expect(peakDensity(distributions.normal)).toBeCloseTo(0.398942, 5);

    const expCounts = pileCounts(drawSamples(distributions.exponential, PILE_N, DEFAULT_SEED));
    expect(expCounts[0]).toBe(657);
    expect(expCounts[BIN_COUNT - 1]).toBe(0);
    expect(distributions.exponential.pdf(WINDOW[0])).toBeCloseTo(EXPONENTIAL_RATE, 12);
    expect(distributions.exponential.cdf(WINDOW[0] + Math.LN2 / EXPONENTIAL_RATE)).toBeCloseTo(0.5, 9);
    expect(peakDensity(distributions.exponential)).toBeCloseTo(2, 6);

    const biCounts = pileCounts(drawSamples(distributions.bimodal, PILE_N, DEFAULT_SEED));
    expect(biCounts[12]).toBe(96);
    expect(biCounts[18]).toBe(24);
    expect(biCounts[19]).toBe(24);
    expect(biCounts[26]).toBe(112);
    expect(peakDensity(distributions.bimodal)).toBeCloseTo(0.299207, 5);
  });

  it("gives five equally spaced inset drops that produce unequal landings on the bimodal board", () => {
    expect(INSET_US).toEqual([0.1, 0.3, 0.5, 0.7, 0.9]);
    const lands = INSET_US.map((u) => distributions.bimodal.quantile(u));
    expect(lands[0]).toBeCloseTo(-1.9711, 3);
    expect(lands[1]).toBeCloseTo(-1.2321, 3);
    expect(lands[2]).toBeCloseTo(0.4263, 3);
    expect(lands[3]).toBeCloseTo(1.2, 3);
    expect(lands[4]).toBeCloseTo(1.9739, 3);
    const flatGap = lands[2] - lands[1];
    const steepGap = lands[1] - lands[0];
    expect(flatGap).toBeCloseTo(1.6584, 3);
    expect(steepGap).toBeCloseTo(0.739, 3);
    expect(flatGap).toBeGreaterThan(2 * steepGap);
  });
});
```

## Steps

1. Replace `model.ts` with the clean three-board model matching Interface (no `STATIONS`,
   no `ROUNDUL_US`, no `skewed`/`uniform`).
2. Replace `model.test.ts` with the exact test file above.
3. Replace `Scene.tsx` with the compiling stub above, keeping `DistributionsScene`.
4. Replace `checks.ts` and `checks.test.ts` with the compiling stubs above.
5. Run the CHECK below and confirm all tests, typecheck and lint pass.

CHECK: npx vitest run src/viz/probability/distributions-and-sampling && npx tsc --noEmit -p . && npx eslint src/viz/probability/distributions-and-sampling
COMMIT: feat(viz): rebuild distributions-and-sampling model without STATIONS
