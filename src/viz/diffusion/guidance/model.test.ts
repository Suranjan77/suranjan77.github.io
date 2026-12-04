import { describe, expect, it } from "vitest";
import { data, guidedSamples, noiseStarts, stats } from "./model";

const starts = noiseStarts(400, 2);

describe("classifier-free guidance", () => {
  it("is unconditional at w = −1: samples spread over every class", () => {
    const s = stats(guidedSamples(starts, 0, -1), 0);
    expect(s.inClass).toBeGreaterThan(0.2);
    expect(s.inClass).toBeLessThan(0.7);
    expect(s.offData).toBeLessThan(0.1);
  });

  it("stays in the class at w = 0 and keeps its variety", () => {
    const s = stats(guidedSamples(starts, 0, 0), 0);
    expect(s.inClass).toBeGreaterThan(0.97);
    expect(s.coverage).toBeGreaterThan(0.9);
  });

  it("trades variety and realism for strength at large w", () => {
    const mild = stats(guidedSamples(starts, 0, 0), 0);
    const strong = stats(guidedSamples(starts, 0, 8), 0);
    expect(strong.inClass).toBeGreaterThan(0.97);
    expect(strong.coverage).toBeLessThan(mild.coverage);
    expect(strong.meanGap).toBeGreaterThan(mild.meanGap);
  });

  it("works for every class", () => {
    data.classNames.forEach((_, c) => {
      expect(stats(guidedSamples(starts.slice(0, 120), c, 1), c).inClass).toBeGreaterThan(0.95);
    });
  });
});
