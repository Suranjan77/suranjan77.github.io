import { describe, expect, it } from "vitest";
import { counts, defaultInputs, readInputs, writeInputs } from "./experiment";

describe("expected Bayes counts", () => {
  it("keeps fractional expectation counts at one percent prevalence", () => {
    const result = counts(defaultInputs);
    expect(result.affected).toBe(10);
    expect(result.unaffected).toBe(990);
    expect(result.truePositive).toBe(9);
    expect(result.falsePositive).toBe(49.5);
    expect(result.positive).toBe(58.5);
    expect(result.posterior).toBe(9 / 58.5);
  });

  it("gives two thirds at ten percent prevalence", () => {
    expect(counts({ ...defaultInputs, prevalence: 10 }).posterior).toBeCloseTo(2 / 3);
  });

  it("returns an undefined posterior when nobody can be positive", () => {
    expect(counts({ ...defaultInputs, prevalence: 0, falsePositiveRate: 0 }).posterior).toBeNull();
  });

  it("handles perfect specificity without false positives", () => {
    const result = counts({ ...defaultInputs, falsePositiveRate: 0 });
    expect(result.falsePositive).toBe(0);
    expect(result.posterior).toBe(1);
  });

  it("uses the first positive groups as the population for a repeat test", () => {
    const result = counts({ ...defaultInputs, round: 2 });
    expect(result.total).toBe(58.5);
    expect(result.affected).toBe(9);
    expect(result.unaffected).toBe(49.5);
    expect(result.truePositive).toBe(8.1);
    expect(result.falsePositive).toBe(2.475);
    expect(result.posterior).toBeCloseTo(8.1 / 10.575);
  });
});

describe("Bayes state in shared URLs", () => {
  it("reads defaults and legacy example steps", () => {
    expect(readInputs("")).toEqual(defaultInputs);
    expect(readInputs("?step=5").prevalence).toBe(20);
    expect(readInputs("?step=6").round).toBe(2);
    expect(readInputs("?step=4")).toEqual(defaultInputs);
  });

  it("lets explicit valid inputs override legacy presets and ignores invalid values", () => {
    expect(readInputs("?step=5&prevalence=10&sensitivity=abc&falsePositiveRate=101"))
      .toEqual({ ...defaultInputs, prevalence: 10 });
  });

  it("writes experiment settings and keeps other query values", () => {
    const params = new URLSearchParams("embed=1&step=5&share=abc");
    writeInputs(params, { ...defaultInputs, prevalence: 10, round: 2 });
    expect(params.get("embed")).toBe("1");
    expect(params.get("share")).toBe("abc");
    expect(params.has("step")).toBe(false);
    expect(readInputs(params.toString())).toEqual({ ...defaultInputs, prevalence: 10, round: 2 });
  });
});
