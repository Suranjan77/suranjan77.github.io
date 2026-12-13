# Card P40: the lln-and-clt model — grain bins, sacks and the chalk tally

Owner: qwen. Depends on: K6.

## Goal

Replace the `lln-and-clt` model and its tests wholesale with the weighbridge-and-chalk-wall arithmetic pinned in the design's Honesty section (`docs/lessons/probability.md` lines 276–280), dropping the old `STATIONS`, `N_AT`, `nAt` and `PARENT_NAMES` exports. Because the old `Scene.tsx`, `checks.ts` and `checks.test.ts` import `STATIONS`, this card stubs all three so the folder compiles cleanly while P41 and P43 rebuild them.

## Read

- `docs/lessons/probability.md` lines 208–288 — the design: four grains (exponential, two kinds mixed, level, spike), four scoop settings (1, 2, 5, 30), 1,500 sacks per setting, 48 tally columns, exact 32-bin histogram parents with finite mean and variance, and the normal curve `N(μ, σ²/n)` computed from the parent's moments.
- `src/viz/probability/lln-and-clt/model.ts` lines 1–139 — the old model (`STATIONS`, `N_AT`, `nAt`, `PARENT_NAMES`, `edges` are dropped; the exact 32-bin histogram maths is kept and renamed for sacks and tally columns).
- `src/viz/probability/lln-and-clt/Scene.tsx` lines 120–125 — confirms the default export name `LlnCltScene`, which `src/viz/registry.tsx` line 17 imports.
- `src/viz/kit/math/rng.ts` lines 1–61 — `createRng` (mulberry32) used for all seeded draws.

## Files

- Modify: `src/viz/probability/lln-and-clt/model.ts`
- Modify: `src/viz/probability/lln-and-clt/model.test.ts`
- Modify: `src/viz/probability/lln-and-clt/Scene.tsx`
- Modify: `src/viz/probability/lln-and-clt/checks.ts`
- Modify: `src/viz/probability/lln-and-clt/checks.test.ts`

## Interface

`model.ts` imports only `createRng` and `type Rng` from `@/viz/kit/math/rng`. Never `Math.random`. No `STATIONS`, no `N_AT`, no `nAt`, no `PARENT_NAMES`.

```ts
import { createRng, type Rng } from "@/viz/kit/math/rng";

/** A parent grain distribution on [0, 1] represented as a 32-bin piecewise-uniform histogram. */
export interface Shape {
  weights: Float64Array;
}

export const BINS = 32;
/** Sacks weighed per crank setting. */
export const SACK_COUNT = 1500;
/** Tally columns across the plaster wall. */
export const TALLY_COLS = 48;
/** The four detent settings on the crank: scoops per sack. */
export const SCOOP_COUNTS = [1, 2, 5, 30] as const;
export type ScoopCount = (typeof SCOOP_COUNTS)[number];

export const grainSpecs = {
  skewed: { label: "Exponential", f: (x: number) => Math.exp(-x * 5) },
  bimodal: {
    label: "Two kinds",
    f: (x: number) =>
      Math.exp(-(((x - 0.22) / 0.08) ** 2)) + 0.7 * Math.exp(-(((x - 0.78) / 0.1) ** 2)),
  },
  uniform: { label: "Level", f: () => 1 },
  /** All mass in one bin: finite variance, very narrow bell. */
  spike: { label: "Spike", f: (x: number) => (Math.abs(x - 0.578125) < 0.016 ? 1 : 0) },
} as const;

export type GrainId = keyof typeof grainSpecs;
export const GRAIN_IDS: readonly GrainId[] = ["skewed", "bimodal", "uniform", "spike"];

export function shapeFrom(f: (x: number) => number, bins = BINS): Shape;
export function moments(shape: Shape): { mean: number; variance: number; sd: number };
export function sampler(shape: Shape): (rng: Rng) => number;
export function sampleMeans(shape: Shape, n: number, count: number, rng: Rng): Float64Array;
export function sampleStats(values: ArrayLike<number>): { mean: number; sd: number; skewness: number };
export function parentOf(id: GrainId): {
  id: GrainId;
  label: string;
  shape: Shape;
  mean: number;
  variance: number;
  sd: number;
};
/** SACK_COUNT seeded sack weights, each the mean of n independent scoops; empty when n <= 0. */
export function sackWeights(id: GrainId, n: number): Float64Array;
/** Bin sack weights on [0, 1] into `cols` tally columns (default TALLY_COLS = 48). */
export function tallyBins(
  weights: ArrayLike<number>,
  cols?: number,
): { counts: number[]; maxCount: number; peakCol: number };
/** One representative sack of n scoops and its mean weight, for the weighbridge beam. */
export function oneSack(id: GrainId, n: number): { scoops: Float64Array; weight: number };
```

Seeding rules (pinned so tests and every draw card agree):
- `sackWeights(id, n)` uses `createRng(23 + n * 101 + GRAIN_IDS.indexOf(id) * 7919)`.
- `oneSack(id, n)` uses `createRng(23 * 3 + n + GRAIN_IDS.indexOf(id) * 131)`.
- `moments(shape)` treats each bin of width `w = 1 / n` as uniform within the bin, adding `w * w / 12` to the second moment so every parent on `[0, 1]` has exact finite mean and variance.
- `tallyBins(weights, cols = TALLY_COLS)` clamps each weight `m` into `Math.max(0, Math.min(cols - 1, Math.floor(m * cols)))`, and returns `{ counts, maxCount, peakCol }` where `peakCol` is the first column attaining `maxCount` (`0` when empty).

Stub `Scene.tsx` (preserves default export `LlnCltScene`; P43 replaces it):

```tsx
"use client";

/* Placeholder while the weighbridge and chalk wall are rebuilt — P43 replaces this file. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function LlnCltScene() {
  const lesson = useMemo(() => findLesson("lln-and-clt"), []);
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
        engraveText(ctx, "Averages", 960, 100, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Expectation, the LLN and the CLT" steps={steps} />;
}
```

Stub `checks.ts` and `checks.test.ts` (P41 replaces both):

```ts
/* Placeholder — P41 replaces this file. */
export interface CheckInputs {
  step: number;
  controls: { scoops: number; grain: string };
  settled: boolean;
  seen: { grainsCount: number };
}

export function checkMet(i: CheckInputs): boolean {
  return i.settled;
}
```

```ts
import { describe, expect, it } from "vitest";
import { checkMet, type CheckInputs } from "./checks";

/* Placeholder — P41 replaces this file. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { scoops: 1, grain: "skewed" },
      settled: false,
      seen: { grainsCount: 1 },
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (copy exactly)

Replace `src/viz/probability/lln-and-clt/model.test.ts` wholesale with:

```ts
import { describe, expect, it } from "vitest";
import { createRng } from "@/viz/kit/math/rng";
import {
  GRAIN_IDS,
  SACK_COUNT,
  SCOOP_COUNTS,
  TALLY_COLS,
  moments,
  oneSack,
  parentOf,
  sackWeights,
  sampleMeans,
  sampleStats,
  sampler,
  shapeFrom,
  grainSpecs,
  tallyBins,
} from "./model";

describe("lln-and-clt model: parents and moments", () => {
  it("computes exact moments for the level (uniform) grain", () => {
    const m = moments(shapeFrom(() => 1));
    expect(m.mean).toBeCloseTo(0.5, 12);
    expect(m.variance).toBeCloseTo(1 / 12, 12);
    expect(m.sd).toBeCloseTo(Math.sqrt(1 / 12), 12);
  });

  it("pins the four parents: exponential ≈ (0.19, 0.18) and spike narrow but finite", () => {
    const exp = parentOf("skewed");
    expect(exp.mean).toBeCloseTo(0.1936, 3);
    expect(exp.sd).toBeCloseTo(0.1821, 3);
    expect(exp.sd / Math.sqrt(30)).toBeCloseTo(0.0333, 3);

    const bi = parentOf("bimodal");
    expect(bi.mean).toBeCloseTo(0.4811, 3);
    expect(bi.sd).toBeCloseTo(0.2865, 3);

    const sp = parentOf("spike");
    expect(sp.mean).toBeCloseTo(0.578125, 6);
    expect(sp.sd).toBeGreaterThan(0);
    expect(sp.sd).toBeLessThan(0.01);
  });

  it("samples match each parent's moments", () => {
    for (const id of GRAIN_IDS) {
      const shape = shapeFrom(grainSpecs[id].f);
      const draw = sampler(shape);
      const rng = createRng(3);
      const xs = Float64Array.from({ length: 40000 }, () => draw(rng));
      const s = sampleStats(xs);
      const m = moments(shape);
      expect(s.mean).toBeCloseTo(m.mean, 2);
      expect(s.sd).toBeCloseTo(m.sd, 2);
    }
  });
});

describe("lln-and-clt model: sacks and chalk wall tally", () => {
  it("pins the four scoop detents and returns empty sacks when n <= 0", () => {
    expect([...SCOOP_COUNTS]).toEqual([1, 2, 5, 30]);
    expect(sackWeights("skewed", 0)).toHaveLength(0);
  });

  it("weighs 1,500 seeded sacks per setting that centre on μ and narrow like σ/√n", () => {
    for (const id of GRAIN_IDS) {
      const parent = parentOf(id);
      for (const n of SCOOP_COUNTS) {
        const sacks = sackWeights(id, n);
        expect(sacks).toHaveLength(SACK_COUNT);
        const s = sampleStats(sacks);
        expect(Math.abs(s.mean - parent.mean)).toBeLessThan(
          (4 * parent.sd) / Math.sqrt(n * SACK_COUNT) + 1e-9,
        );
        const ratio = s.sd / (parent.sd / Math.sqrt(n));
        expect(ratio).toBeGreaterThan(0.94);
        expect(ratio).toBeLessThan(1.06);
      }
    }
  });

  it("drops the exponential's left cliff by n = 2 and loses skewness by n = 30", () => {
    const t1 = tallyBins(sackWeights("skewed", 1));
    const t2 = tallyBins(sackWeights("skewed", 2));
    expect(t1.counts).toHaveLength(TALLY_COLS);
    expect(t1.peakCol).toBe(0);
    expect(t1.counts[0]).toBe(132);
    expect(t2.peakCol).toBe(4);
    expect(t2.counts[0]).toBe(24);

    const skew1 = sampleStats(sackWeights("skewed", 1)).skewness;
    const skew30 = sampleStats(sackWeights("skewed", 30)).skewness;
    expect(skew1).toBeGreaterThan(1.4);
    expect(Math.abs(skew30)).toBeLessThan(0.2);
  });

  it("is deterministic for a given grain and scoop count", () => {
    expect(sackWeights("bimodal", 5)).toEqual(sackWeights("bimodal", 5));
    const d = oneSack("uniform", 5);
    expect(d.scoops).toHaveLength(5);
    expect(d.weight).toBeCloseTo(d.scoops.reduce((a, b) => a + b, 0) / 5, 12);
  });

  it("shrinks sample-mean spread like σ/√n across powers of four", () => {
    const shape = shapeFrom(grainSpecs.bimodal.f);
    const m = moments(shape);
    for (const n of [1, 4, 16, 64]) {
      const s = sampleStats(sampleMeans(shape, n, 6000, createRng(n)));
      expect(s.mean).toBeCloseTo(m.mean, 2);
      expect(s.sd / (m.sd / Math.sqrt(n))).toBeGreaterThan(0.95);
      expect(s.sd / (m.sd / Math.sqrt(n))).toBeLessThan(1.05);
    }
  });
});
```

## Steps

1. Replace `model.ts` with the clean implementation matching the interface and seed formulas above.
2. Replace `model.test.ts` with the test file above and run `npx vitest run src/viz/probability/lln-and-clt/model.test.ts` — green.
3. Replace `Scene.tsx`, `checks.ts` and `checks.test.ts` with the stubs above, preserving `export default function LlnCltScene()`.
4. Run the CHECK below.

CHECK: npx vitest run src/viz/probability/lln-and-clt && npx tsc --noEmit -p . && npx eslint src/viz/probability/lln-and-clt
COMMIT: feat(viz): replace lln-and-clt model with grain bins, sacks and 48-column tally
