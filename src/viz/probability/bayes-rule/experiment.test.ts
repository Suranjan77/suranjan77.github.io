import { describe, expect, it } from "vitest";
import {
  counts,
  defaultInputs,
  describeComparison,
  formatCount,
  formatPercent,
  readFrame,
  readInputs,
  writeInputs,
} from "./experiment";

describe("expected Bayes counts and limits", () => {
  it("keeps fractional expectation counts and detailScale at 1% prevalence", () => {
    const result = counts(defaultInputs);
    expect(result.affected).toBe(10);
    expect(result.unaffected).toBe(990);
    expect(result.truePositive).toBe(9);
    expect(result.falseNegative).toBe(1);
    expect(result.falsePositive).toBe(49.5);
    expect(result.positive).toBe(58.5);
    expect(result.detailScale).toBe(58.5);
    expect(result.posterior).toBeCloseTo(9 / 58.5);
    expect(result.affectedRatio).toBeCloseTo(0.9);
  });

  it("gives two thirds at 10% prevalence and keeps detailScale at max(positive, affected)", () => {
    const result = counts({ ...defaultInputs, prevalence: 10 });
    expect(result.truePositive).toBe(90);
    expect(result.falsePositive).toBe(45);
    expect(result.positive).toBe(135);
    expect(result.detailScale).toBe(135);
    expect(result.posterior).toBeCloseTo(2 / 3);
    expect(result.affectedRatio).toBeCloseTo(0.9);
  });

  it("reproduces the 2% fresh case: 18 / (18 + 49) ≈ 26.87%", () => {
    const result = counts({ ...defaultInputs, prevalence: 2 });
    expect(result.truePositive).toBe(18);
    expect(result.falsePositive).toBe(49);
    expect(result.posterior).toBeCloseTo(18 / 67);
  });

  it("matches prevalence when sensitivity equals false-positive rate (s = f > 0)", () => {
    const result = counts({ prevalence: 15, sensitivity: 40, falsePositiveRate: 40, round: 1 });
    expect(result.posterior).toBeCloseTo(0.15);
  });

  it("returns 100% precision at f = 0 with true positives, and 0% at p = 0 with f > 0", () => {
    const perfectSpec = counts({ ...defaultInputs, falsePositiveRate: 0 });
    expect(perfectSpec.falsePositive).toBe(0);
    expect(perfectSpec.posterior).toBe(1);

    const zeroPrev = counts({ ...defaultInputs, prevalence: 0 });
    expect(zeroPrev.posterior).toBe(0);
    expect(zeroPrev.affectedRatio).toBeNull();
  });

  it("returns undefined posterior when nobody can be positive, and undefined affectedRatio when none affected", () => {
    const empty = counts({ ...defaultInputs, prevalence: 0, falsePositiveRate: 0 });
    expect(empty.posterior).toBeNull();
    expect(empty.affectedRatio).toBeNull();
    expect(empty.detailScale).toBe(0);
  });

  it("uses affected as detailScale when affected exceeds positive", () => {
    const result = counts({ prevalence: 50, sensitivity: 20, falsePositiveRate: 5, round: 1 });
    expect(result.affected).toBe(500);
    expect(result.positive).toBe(125);
    expect(result.detailScale).toBe(500);
  });

  it("uses the first positive groups as the population for a repeat test", () => {
    const result = counts({ ...defaultInputs, round: 2 });
    expect(result.firstPositive).toBe(58.5);
    expect(result.total).toBe(58.5);
    expect(result.affected).toBe(9);
    expect(result.unaffected).toBe(49.5);
    expect(result.truePositive).toBe(8.1);
    expect(result.falsePositive).toBe(2.475);
    expect(result.posterior).toBeCloseTo(8.1 / 10.575);
  });

  it("does not round away very small nonzero counts or percentages", () => {
    const tiny = counts({ prevalence: 0.1, sensitivity: 0.1, falsePositiveRate: 100, round: 1 });
    expect(formatCount(tiny.truePositive)).not.toBe("0");
    expect(formatPercent(tiny.posterior)).not.toBe("0%");
  });

  it("generates neutral wording when contributions are equal and distinct wording per frame", () => {
    // 10 affected * 50% = 5, 990 unaffected -> pick p=5, s=95, f=5 => 50*0.95=47.5, 950*0.05=47.5
    const equalInputs = { prevalence: 5, sensitivity: 95, falsePositiveRate: 5, round: 1 as const };
    const equalTally = counts(equalInputs);
    expect(equalTally.truePositive).toBeCloseTo(equalTally.falsePositive);
    expect(describeComparison(equalInputs, equalTally, "positives")).toContain("equally");

    const defTally = counts(defaultInputs);
    expect(describeComparison(defaultInputs, defTally, "positives")).toContain("49.5");
    expect(describeComparison(defaultInputs, defTally, "affected")).toContain("missed");
  });
});

describe("Bayes state in shared URLs", () => {
  it("reads defaults, reference frame, and legacy example steps", () => {
    expect(readInputs("")).toEqual(defaultInputs);
    expect(readFrame("")).toBe("positives");
    expect(readFrame("?frame=affected")).toBe("affected");
    expect(readInputs("?step=5").prevalence).toBe(20);
    expect(readInputs("?step=6").round).toBe(2);
    expect(readFrame("?step=2")).toBe("affected");
    expect(readInputs("?step=2")).toEqual(defaultInputs);
    expect(readInputs("?step=3").prevalence).toBe(5);
    expect(readInputs("?step=4").falsePositiveRate).toBe(1);
  });

  it("lets explicit valid inputs override legacy presets and ignores invalid values", () => {
    expect(readInputs("?step=5&prevalence=10&sensitivity=abc&falsePositiveRate=101"))
      .toEqual({ ...defaultInputs, prevalence: 10 });
  });

  it("writes experiment settings and keeps other query values", () => {
    const params = new URLSearchParams("embed=1&step=5&positives=1&share=abc");
    writeInputs(params, { ...defaultInputs, prevalence: 10, round: 2 });
    expect(params.get("embed")).toBe("1");
    expect(params.get("share")).toBe("abc");
    expect(params.has("step")).toBe(false);
    expect(params.has("positives")).toBe(false);
    expect(readInputs(params.toString())).toEqual({ ...defaultInputs, prevalence: 10, round: 2 });
  });
});
