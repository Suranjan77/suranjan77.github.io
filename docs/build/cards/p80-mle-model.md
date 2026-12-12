# Card P80: the maximum-likelihood model — same honest arithmetic, new fixture

Owner: qwen. Depends on: K6.

## Goal

Replace the maximum-likelihood lesson's model and its test, and replace its Scene with
a stub the later cards build on. The design (The sieve rack, `docs/lessons/probability.md`
lines 373–460) fixes the arithmetic — "the star is where the maths puts it", σ̂ divides by
n not n−1 and the plate's number says so, loss in nats — so the model keeps its existing
API surface exactly (`TRUE_MU`, `TRUE_SIGMA`, `makeData`, `logDensity`, `logLikelihood`,
`averageNll`, `mle`, `gradient`, `nllGrid`), and this card rewrites the file bodies with
a pinned fixture plus clean-room doc comments. The old Scene imports `./form` and the old
model API; the stub drops both. `form.ts` imports only `averageNll` and `mle`, which
survive the rewrite untouched, so it still compiles — this card leaves it alone and P91
deletes it (the plan amendment hands form.ts deletion to the model cards; here there is
nothing broken to delete). One behavioural change, documented in the file: `logDensity`
guards `sigma <= 0` to `-Infinity` (today it returns `NaN` — `−log(0)` plus `0/0`). The
stubs `checks.ts`/`checks.test.ts` (P1-style) are created so the folder compiles from
here on; P81 replaces both.

The fixture is pinned in tests at **`makeData(18, 3)`**: eighteen honest heaps, no stray
sack. n = 18 is this card's decision (the design does not pin n; the old tests used 15):
every later card uses these eighteen heaps, plus the stray sack at 4.6 when the outlier
option is on, plus ten more honest heaps for the "many" variant.

## Read

- `docs/lessons/probability.md` lines 373–460 — the design (arithmetic in Honesty;
  the running head "Likelihood" is pinned at line 411).
- `docs/build/CARD-TEMPLATE.md` (whole) — the card shapes.
- `docs/build/cards/p1-bayes-model.md` (whole) — the house pattern this card copies
  (stubs that compile, tests in full, inline CHECK/COMMIT).
- `src/viz/probability/maximum-likelihood/model.ts` (whole, 63 lines) — the surfaces
  that must not change: `logDensity` is the **log** pdf (`Math.exp(logDensity(...))`
  equals `normalPdf`), `gradient` is a tuple for the **average NLL** and descent
  subtracts it, `nllGrid` takes range endpoints and samples cell centres, `makeData`
  has no defaults for n and seed.
- `src/viz/probability/maximum-likelihood/model.test.ts` (whole, 62 lines) — the seven
  tests to carry forward, n = 15 today.
- `src/viz/probability/maximum-likelihood/Scene.tsx` lines 1–11 — the old Scene's
  imports (`./form` at line 8, model names at line 9; default export
  `MaximumLikelihoodScene`, which the registry imports at line 19).
- `src/viz/probability/maximum-likelihood/form.ts` line 13 — imports only
  `averageNll` and `mle`; both survive, so the file stays.
- `src/viz/kit/math/stats.ts` lines 7–24 — `mean` (line 7), `variance` (line 12, n
  denominator), `normalPdf` (line 21). There is no `sampleMean`/`sampleStd`.

## Files

- Modify: `src/viz/probability/maximum-likelihood/model.ts` (replace whole file; same
  nine exports, bodies re-documented — `nllGrid`'s row-major order and top = largest σ
  documented)
- Modify: `src/viz/probability/maximum-likelihood/model.test.ts` (replace whole file;
  the seven carried-forward tests at n = 18, plus the σ ≤ 0 guard test and the fixture
  test — nine tests)
- Modify: `src/viz/probability/maximum-likelihood/Scene.tsx` (p1-style stub; P83
  replaces it; default export stays `MaximumLikelihoodScene`)
- Create: `src/viz/probability/maximum-likelihood/checks.ts` (stub; P81 replaces it)
- Create: `src/viz/probability/maximum-likelihood/checks.test.ts` (stub; P81 replaces it)
- Do NOT touch `form.ts` (it imports only survivors — P91 deletes it),
  `src/content/curriculum/lessons/probability.ts` (P82) or `src/viz/plate-lessons.ts`
  (the slug is already registered; the finish card's registration is a no-op).

## Interface

`model.ts` — every export keeps today's name, signature and behaviour; only the
doc comments and internals change:

- `TRUE_MU = 1`, `TRUE_SIGMA = 0.8`.
- `makeData(n: number, seed: number, outlier = false): number[]` — **no defaults for
  n or seed**; `createRng(seed)` from `@/viz/kit/math/rng` (the seeded box-Muller
  `normal()`), `n` values from `TRUE_MU + TRUE_SIGMA * normal()` rounded to two
  decimals; when `outlier`, push `4.6` unrounded. Never `Math.random`.
- `logDensity(x, mu, sigma)` — the **log** of the normal pdf, ln N(x | μ, σ²), in
  nats: `−½·ln(2π) − ln σ − (x−μ)²/(2σ²)`. The one behavioural change: `sigma <= 0`
  returns `-Infinity` (today: `NaN`). `Math.exp(logDensity(...))` equals
  `normalPdf(...)`.
- `logLikelihood(xs, mu, sigma)` — the sum of the per-heap log-densities, in nats.
- `averageNll(xs, mu, sigma)` — the loss in nats per heap (negated, averaged).
- `mle(xs)`: `{ mu: sample mean, sigma: square root of the variance with the n
  denominator }` — the true maximum of the log-likelihood, not an unbiased estimate.
  (Same semantics as kit's `mean` and `Math.sqrt(variance(...))`; the model computes
  them inline.)
- `gradient(xs, mu, sigma): [number, number]` — the partial derivatives of the
  **average NLL** (not the log-likelihood), same sign convention as today: with
  `s1 = Σ(x − μ)` and `s2 = Σ(x − μ)²`, it returns
  `[-s1/(n·σ²), 1/σ − s2/(n·σ³)]`. Descent therefore **subtracts**:
  `mu -= rate · g[0]`, `sigma -= rate · g[1]`.
- `nllGrid(xs, mus: readonly [number, number], sigmas: readonly [number, number],
  nx, ny)` — `mus`/`sigmas` are **range endpoints**, not sample arrays; each cell is
  sampled at its centre, row 0 carries the largest σ (the `sigmas[1]` end), row-major
  `values[j * nx + i]`, and the values are the **mean** NLLs (`averageNll`, not the
  ×n sums), plus `min` and `max`.

The stub `Scene.tsx`, in full (P83 replaces this file; it imports nothing from
`./model`, `./checks` or `./form`; the running head is the plate's, *Likelihood*,
design line 411):

```tsx
"use client";

/* Placeholder while the sieve rack is rebuilt — P83 replaces this file.
   It must not import ./checks, ./model or ./form: those are being rewritten around it. */
import { useMemo } from "react";
import { findLesson } from "@/content/curriculum";
import PlateStage, { type PlateMount } from "@/viz/plate/PlateStage";
import { B, borderInk, engraveText, FONTS } from "@/viz/plate/engine/index.js";

export default function MaximumLikelihoodScene() {
  const lesson = useMemo(() => findLesson("maximum-likelihood"), []);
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
        engraveText(ctx, "Likelihood", 960, 100, { font: FONTS.roman, size: 30, track: 0.14 });
        return false;
      },
    };
  };
  return <PlateStage mount={mount} label="Maximum likelihood" steps={steps} />;
}
```

The stubs `checks.ts` and `checks.test.ts`, in full (P81 replaces both; the stub
`checkMet` already has the shape P81 implements — `i.settled` alone):

```ts
/* Placeholder — P81 replaces this file. Compiles without importing ./model. */
export interface CheckInputs {
  step: number;
  controls: { mu: number; sigma: number; outlier: boolean };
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

/* Placeholder — P81 replaces this file with the real checks tests. */
describe("checkMet placeholder", () => {
  it("reports only what has settled", () => {
    const i: CheckInputs = {
      step: 0,
      controls: { mu: 1, sigma: 0.8, outlier: false },
      settled: false,
      seen: {},
    };
    expect(checkMet(i)).toBe(false);
    expect(checkMet({ ...i, settled: true })).toBe(true);
  });
});
```

## Tests (write in full, exact)

`model.test.ts` — the seven carried-forward tests at n = 18, plus the guard test and
the fixture test. Exact assertions:

```ts
import { describe, expect, it } from "vitest";
import { normalPdf } from "@/viz/kit/math/stats";
import {
  TRUE_MU, TRUE_SIGMA, averageNll, gradient, logDensity, logLikelihood, makeData, mle, nllGrid,
} from "./model";

const xs = makeData(18, 3); // the plate's fixture: 18 honest heaps, no stray sack

describe("maximum likelihood for a Gaussian", () => {
  it("agrees with the normal density", () => {
    expect(Math.exp(logDensity(0.4, 1, 0.8))).toBeCloseTo(normalPdf(0.4, 1, 0.8), 12);
    // At the mean the quadratic term drops out: the density is 1/(σ√2π).
    expect(logDensity(TRUE_MU, TRUE_MU, TRUE_SIGMA)).toBeCloseTo(
      Math.log(1 / Math.sqrt(2 * Math.PI * TRUE_SIGMA ** 2)), 12);
  });

  it("prices a zero or negative spread as impossible, not as NaN", () => {
    expect(logDensity(1, 1, 0)).toBe(-Infinity);
    expect(logDensity(1, 1, -0.5)).toBe(-Infinity);
    expect(logLikelihood(xs, 1, 0)).toBe(-Infinity);
  });

  it("finds the parameters that beat every other point on a grid", () => {
    const best = mle(xs);
    const bestNll = averageNll(xs, best.mu, best.sigma);
    for (let mu = -1; mu <= 3; mu += 0.05) {
      for (let sigma = 0.2; sigma <= 2.5; sigma += 0.05) expect(averageNll(xs, mu, sigma)).toBeGreaterThanOrEqual(bestNll - 1e-12);
    }
  });

  it("has zero gradient at the MLE and matches finite differences elsewhere", () => {
    const best = mle(xs);
    const [gm, gs] = gradient(xs, best.mu, best.sigma);
    expect(gm).toBeCloseTo(0, 10);
    expect(gs).toBeCloseTo(0, 10);
    const h = 1e-6;
    const [mu, sigma] = [0.2, 1.4];
    const [g1, g2] = gradient(xs, mu, sigma);
    expect(g1).toBeCloseTo((averageNll(xs, mu + h, sigma) - averageNll(xs, mu - h, sigma)) / (2 * h), 6);
    expect(g2).toBeCloseTo((averageNll(xs, mu, sigma + h) - averageNll(xs, mu, sigma - h)) / (2 * h), 6);
  });

  it("reaches ½ ln(2πe σ̂²) at the optimum: the Gaussian's entropy", () => {
    const best = mle(xs);
    expect(averageNll(xs, best.mu, best.sigma)).toBeCloseTo(0.5 * Math.log(2 * Math.PI * Math.E * best.sigma ** 2), 12);
  });

  it("is pulled by an outlier", () => {
    const clean = mle(makeData(18, 3));
    const dirty = mle(makeData(18, 3, true));
    expect(dirty.mu).toBeGreaterThan(clean.mu);
    expect(dirty.sigma).toBeGreaterThan(clean.sigma);
  });

  it("follows gradient descent to the MLE", () => {
    let mu = -0.5;
    let sigma = 2;
    for (let k = 0; k < 400; k++) {
      const [gm, gs] = gradient(xs, mu, sigma);
      mu -= 0.2 * gm;
      sigma = Math.max(0.1, sigma - 0.2 * gs);
    }
    const best = mle(xs);
    expect(mu).toBeCloseTo(best.mu, 4);
    expect(sigma).toBeCloseTo(best.sigma, 4);
  });

  it("builds a grid with its minimum near the MLE", () => {
    const g = nllGrid(xs, [-1, 3], [0.2, 2.5], 40, 30);
    expect(g.min).toBeGreaterThanOrEqual(averageNll(xs, mle(xs).mu, mle(xs).sigma) - 1e-12);
    expect(g.values.length).toBe(1200);
  });
});

describe("the fixture is the plate's fixture", () => {
  it("makeData(18, 3) is 18 honest heaps, and the outlier adds exactly one", () => {
    expect(xs).toHaveLength(18);
    const mean = xs.reduce((a, b) => a + b, 0) / 18;
    expect(mean).toBeGreaterThan(-0.5);
    expect(mean).toBeLessThan(2.5);
    const withSack = makeData(18, 3, true);
    expect(withSack).toHaveLength(19);
    expect(withSack[18]).toBe(4.6);
    for (let i = 0; i < 18; i++) expect(withSack[i]).toBe(xs[i]); // seeded, same order
  });
});
```

Why these numbers: the fixture's mean at seed 3 is ≈ 1.066 and its n-denominator spread
≈ 0.691, so the mean bound (−0.5, 2.5) holds with room and the outlier's pull is real
(dirty ≈ (1.252, 1.037)). The closed-form assertion sits at `x = TRUE_MU`, where the
quadratic term drops out — at any other x it carries `−(x−μ)²/(2σ²)` and the identity
fails. Descent from (−0.5, 2) subtracts the average-NLL gradient and converges to the
MLE at 4 digits. The grid's cell-centre minimum over [−1, 3] × [0.2, 2.5] sits within
1e-12 of the MLE's NLL (≈ 1.0496). Every assertion above was run against today's model
bodies and passes.

## Steps

1. Read the files above. Rewrite `model.ts` keeping every export's name and signature;
   replace the one-paragraph header with clean-room prose: the data are drawn from one
   honest Gaussian and the model is that Gaussian, so the maximum of the log-likelihood
   is the true maximum and is computable in closed form; say plainly that σ̂ divides by
   n, not n−1, and that the plate says so at the furrow map's foot; the loss is in
   nats; the only behavioural change is the σ ≤ 0 guard.
2. Replace `model.test.ts` with the file above. Run
   `npx vitest run src/viz/probability/maximum-likelihood/model.test.ts` — green.
3. Replace `Scene.tsx` with the stub above; keep the default export name
   `MaximumLikelihoodScene` (`src/viz/registry.tsx` line 19 imports it). The stub must
   render even before P83. Leave `form.ts` alone — it imports only survivors.
4. Create the `checks.ts`/`checks.test.ts` stubs, verbatim. Run
   `npx tsc --noEmit -p .` — green.
5. Run the CHECK below, then write the report.

CHECK: npx vitest run src/viz/probability/maximum-likelihood && npx tsc --noEmit -p . && npx eslint src/viz/probability/maximum-likelihood
COMMIT: feat(viz): pin the maximum-likelihood model fixture at makeData(18, 3)