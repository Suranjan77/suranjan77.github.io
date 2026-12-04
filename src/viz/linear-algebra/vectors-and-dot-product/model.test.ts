import { describe, expect, it } from "vitest";
import { analysePair, rankBySimilarity, words } from "./model";

describe("vectors and dot product", () => {
  it("agrees between the component and geometric definitions", () => {
    const a = [1.3, -0.4] as const;
    const b = [0.2, 2.1] as const;
    const r = analysePair(a, b);
    expect(r.dot).toBeCloseTo(1.3 * 0.2 + -0.4 * 2.1, 12);
    expect(r.dot).toBeCloseTo(r.normA * r.normB * r.cosine, 12);
  });

  it("is zero, with a vanished shadow, at a right angle", () => {
    const r = analysePair([0, 2], [3, 0]);
    expect(r.dot).toBe(0);
    expect(r.angleDeg).toBeCloseTo(90, 10);
    expect(r.shadow).toBeCloseTo(0, 12);
  });

  it("makes the shadow times |b| equal to the dot product", () => {
    const r = analysePair([2, 1], [1, 1]);
    expect(r.shadow * r.normB).toBeCloseTo(r.dot, 12);
    expect(Math.hypot(...r.projection)).toBeCloseTo(Math.abs(r.shadow), 12);
  });

  it("doubles the dot product but not the cosine when a doubles", () => {
    const one = analysePair([0.7, 0.9], [1.5, -0.3]);
    const two = analysePair([1.4, 1.8], [1.5, -0.3]);
    expect(two.dot).toBeCloseTo(2 * one.dot, 12);
    expect(two.cosine).toBeCloseTo(one.cosine, 12);
  });

  it("returns NaN cosine for the zero vector instead of dividing by zero", () => {
    const r = analysePair([0, 0], [1, 0]);
    expect(Number.isNaN(r.cosine)).toBe(true);
    expect(r.dot).toBe(0);
  });

  it("ranks a word's near-synonym above words from other groups", () => {
    const cat = words.find((w) => w.word === "cat")!;
    const ranking = rankBySimilarity(cat.vector).map((w) => w.word);
    expect(ranking[0]).toBe("cat");
    expect(ranking.slice(1, 4)).toEqual(expect.arrayContaining(["kitten"]));
    expect(ranking.indexOf("kitten")).toBeLessThan(ranking.indexOf("car"));
    expect(ranking.indexOf("kitten")).toBeLessThan(ranking.indexOf("banana"));
  });

  it("ignores length when ranking", () => {
    const short = rankBySimilarity([0.1, 0.02]).map((w) => w.word);
    const long = rankBySimilarity([10, 2]).map((w) => w.word);
    expect(short).toEqual(long);
  });
});
