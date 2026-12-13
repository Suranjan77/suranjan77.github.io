import { describe, expect, it } from "vitest";
import { checkMet, MU_TOL, MESHES, MESH_SLACK, SIG_TOL, START, type CheckInputs, type Seen } from "./checks";
import { logDensity, logLikelihood, makeData, mle } from "./model";

const none: Seen = { coarseSeen: false, fineSeen: false, starDragged: false, bellowsPressed: false };
const at = (over: Partial<CheckInputs> = {}): CheckInputs => ({
  step: 0,
  controls: { mu: 1, sigma: MESHES[1], outlier: false },
  settled: true,
  seen: none,
  ...over,
});

const HONEST = makeData(18, 3);            // the plate's fixture: the day's heaps
const CLEAN = mle(HONEST);                 // where the maths puts them: (1.0661, 0.6912)
const PULLED = mle(makeData(28, 3, true)); // ten more heaps and the sack: (1.1266, 0.9220)

describe("START", () => {
  it("pins the arrival state every step begins from", () => {
    expect(START.mu).toBe(1);          // mid-rail
    expect(START.meshIndex).toBe(1);   // the correct mesh, MESHES[1] = 0.7
    expect(START.outlier).toBe(false); // the sack waits off the axis
  });
});

describe("step 1 — one stub stem drags the whole scale down", () => {
  it("the arrival state is not yet a stub", () => {
    expect(checkMet(at())).toBe(false); // ratio at (1, 0.7) is 0.204, above STUB_RATIO
  });

  it("sliding past either crossing shows the stub — and motion is not required", () => {
    const left = { mu: 0.5, sigma: MESHES[1], outlier: false };
    expect(checkMet(at({ controls: left }))).toBe(true);
    expect(checkMet(at({ settled: false, controls: left }))).toBe(true);
    expect(checkMet(at({ controls: { mu: 1.6, sigma: MESHES[1], outlier: false } }))).toBe(true);
  });

  it("staying near the mean keeps every stem alive", () => {
    expect(checkMet(at({ controls: { mu: 0.8, sigma: MESHES[1], outlier: false } }))).toBe(false);
  });

  it("a wrong mesh never answers — coarse or fine", () => {
    expect(checkMet(at({ controls: { mu: -4, sigma: MESHES[4], outlier: false } }))).toBe(false);
    expect(checkMet(at({ controls: { mu: 1, sigma: MESHES[0], outlier: false } }))).toBe(false);
  });

  it("the stub state really tips the scale", () => {
    const atMean = logLikelihood(HONEST, CLEAN.mu, MESHES[1]);
    expect(atMean - logLikelihood(HONEST, 0.5, MESHES[1])).toBeGreaterThan(3);   // ≈ 5.9 nats
    expect(atMean - logLikelihood(HONEST, 1.48, MESHES[1])).toBeGreaterThan(2.5); // ≈ 3.1 nats
  });
});

describe("step 2 — both mesh failures performed once each", () => {
  it("neither extreme hung, nothing passed", () => {
    expect(checkMet(at({ step: 1 }))).toBe(false);
  });

  it("each flag alone is half the check", () => {
    expect(checkMet(at({ step: 1, seen: { ...none, coarseSeen: true } }))).toBe(false);
    expect(checkMet(at({ step: 1, seen: { ...none, fineSeen: true } }))).toBe(false);
  });

  it("coarse then fine shuts the step", () => {
    expect(
      checkMet(at({ step: 1, seen: { ...none, coarseSeen: true, fineSeen: true } })),
    ).toBe(true);
  });

  it("the coarse failure is real — nearly every stem thins, three tails thicken", () => {
    let thinner = 0;
    let tallCoarse = -Infinity;
    let tallCorrect = -Infinity;
    for (const x of HONEST) {
      const dc = Math.exp(logDensity(x, CLEAN.mu, MESHES[4]));
      const dw = Math.exp(logDensity(x, CLEAN.mu, MESHES[1]));
      if (dc < dw) thinner++;
      tallCoarse = Math.max(tallCoarse, dc);
      tallCorrect = Math.max(tallCorrect, dw);
    }
    expect(thinner).toBeGreaterThanOrEqual(14);         // printer: 15 of 18
    expect(tallCoarse / tallCorrect).toBeLessThan(0.4); // printer: 0.350
  });

  it("the fine failure is real — the outer heaps' stems vanish", () => {
    let tallest = -Infinity;
    for (const x of HONEST) tallest = Math.max(tallest, logDensity(x, CLEAN.mu, MESHES[0]));
    const outer = [Math.min(...HONEST), Math.max(...HONEST)];
    for (const x of outer) {
      expect(Math.exp(logDensity(x, CLEAN.mu, MESHES[0]) - tallest)).toBeLessThan(0.02); // 0.0048 / 0.0125
    }
  });
});

describe("step 3 — the star rests on the carve", () => {
  it("the arrival state is already close enough — resting proves nothing without work", () => {
    expect(checkMet(at({ step: 2 }))).toBe(false); // (1, 0.7) sits within (0.15, 0.1) of the carve
  });

  it("a hand on the map star, at rest on the carve, shuts the step", () => {
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(true);
  });

  it("one full bellows press is the other witness", () => {
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, bellowsPressed: true },
      })),
    ).toBe(true);
  });

  it("the star must be at rest", () => {
    expect(
      checkMet(at({
        step: 2,
        settled: false,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
  });

  it("a star anywhere else is not on the carve", () => {
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: -4, sigma: MESHES[1], outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu + MU_TOL + 0.01, sigma: CLEAN.sigma, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
    expect(
      checkMet(at({
        step: 2,
        controls: { mu: CLEAN.mu, sigma: CLEAN.sigma + SIG_TOL + 0.01, outlier: false },
        seen: { ...none, starDragged: true },
      })),
    ).toBe(false);
  });
});

describe("step 4 — which way each parameter moved", () => {
  it("without the sack weighed, nothing has moved toward it", () => {
    expect(checkMet(at({ step: 3, controls: { mu: PULLED.mu, sigma: PULLED.sigma, outlier: false } }))).toBe(false);
  });

  it("the clean estimate cannot pass — the sack pulls both parameters up", () => {
    expect(CLEAN.mu).toBeLessThan((CLEAN.mu + PULLED.mu) / 2);
    expect(CLEAN.sigma).toBeLessThan((CLEAN.sigma + PULLED.sigma) / 2);
    expect(checkMet(at({ step: 3, controls: { mu: CLEAN.mu, sigma: CLEAN.sigma, outlier: true } }))).toBe(false);
  });

  it("past the midpoint, at rest, with the sack weighed, the move is witnessed", () => {
    expect(checkMet(at({ step: 3, controls: { mu: PULLED.mu, sigma: PULLED.sigma, outlier: true } }))).toBe(true);
  });

  it("the move must have happened and settled", () => {
    expect(
      checkMet(at({ step: 3, settled: false, controls: { mu: PULLED.mu, sigma: PULLED.sigma, outlier: true } })),
    ).toBe(false);
  });

  it("the coarsened mesh really covers the sack: detent 2 is nearest", () => {
    expect(Math.abs(MESHES[2] - PULLED.sigma)).toBeLessThan(Math.abs(MESHES[1] - PULLED.sigma)); // 0.078 vs 0.231
  });
});

describe("out of range", () => {
  it("no step beyond three answers yes", () => {
    expect(checkMet(at({ step: 4, seen: { ...none, coarseSeen: true, fineSeen: true } }))).toBe(false);
    expect(checkMet(at({ step: -1 }))).toBe(false);
  });
});