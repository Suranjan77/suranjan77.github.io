import { describe, expect, it } from "vitest";
import { ANGLE_I, ANGLE_II, ANGLE_III, LEN_LONG, LEN_SHORT, ROD, analysePair, arrowAt, leaderByCosine, leaderByDot, modeOf, polar, queryAt, rankByDot, rankBySimilarity, stationOf, words } from "./model";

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

describe("plate XX: the pull", () => {
  const turns = Array.from({ length: 24 }, (_, k) => k);

  it("swings a from 30 to 90 to 140 degrees, back to 30, and doubles it", () => {
    expect(arrowAt(0)).toEqual({ angle: ANGLE_I, len: LEN_SHORT });
    expect(arrowAt(0.2).angle).toBeCloseTo(ANGLE_II, 10);
    expect(arrowAt(0.4).angle).toBeCloseTo(ANGLE_III, 10);
    expect(arrowAt(0.6)).toEqual({ angle: ANGLE_I, len: LEN_LONG });
    expect(arrowAt(1)).toEqual({ angle: ANGLE_I, len: LEN_LONG });
    // the length grows only after the angle is home
    expect(arrowAt(0.5).len).toBeCloseTo(LEN_SHORT, 10);
  });

  it("casts no shadow at 90 degrees and a negative one at 140", () => {
    const edge = polar(arrowAt(0.2).angle, arrowAt(0.2).len);
    expect(analysePair(edge, ROD).shadow).toBeCloseTo(0, 10);
    const behind = polar(arrowAt(0.4).angle, arrowAt(0.4).len);
    expect(analysePair(behind, ROD).dot).toBeLessThan(0);
  });

  it("doubles the ink and keeps the angle between III and IV", () => {
    const one = analysePair(polar(ANGLE_I, LEN_SHORT), ROD);
    const two = analysePair(polar(ANGLE_I, LEN_LONG), ROD);
    expect(two.dot).toBeCloseTo(2 * one.dot, 10);
    expect(two.cosine).toBeCloseTo(one.cosine, 12);
  });

  it("names the station and the figure the mark is nearest to", () => {
    expect([0, 0.19, 0.4, 0.6, 0.8, 1].map(stationOf)).toEqual([0, 1, 2, 3, 4, 5]);
    expect([0, 0.6, 0.71, 0.8, 1].map(modeOf)).toEqual(["arrow", "arrow", "words", "words", "cosine"]);
  });

  it("changes the leader of the ledger within the 24 turns of the query", () => {
    expect(new Set(turns.map((k) => leaderByDot(queryAt(k)))).size).toBeGreaterThan(2);
    // from the starting query a different word leads after a few turns
    const first = leaderByDot(queryAt(0));
    expect(turns.some((k) => leaderByDot(queryAt(k)) !== first)).toBe(true);
  });

  it("has a query where length changes the leader: the top word by dot is not the top by cosine", () => {
    const apart = turns.filter((k) => leaderByDot(queryAt(k)) !== leaderByCosine(queryAt(k)));
    expect(apart.length).toBeGreaterThan(0);
  });

  it("ranks by dot product, longest-winning, and by cosine, direction-only", () => {
    const q = queryAt(5);
    const dots = rankByDot(q).map((w) => w.dot);
    expect([...dots].sort((a, b) => b - a)).toEqual(dots);
    expect(rankBySimilarity(q).map((w) => w.cosine)).toEqual([...rankBySimilarity(q).map((w) => w.cosine)].sort((a, b) => b - a));
  });
});

describe("plate XX: the query at arrival", () => {
  it("starts where both rankings agree, so VI is not met on arrival", () => {
    expect(leaderByDot(queryAt(0))).toBe(leaderByCosine(queryAt(0)));
  });
  it("needs only a few turns to a different leader at V and to a disagreement at VI", () => {
    const turn = (list: number[]) => list.find((k) => k > 0);
    const leaderChange = Array.from({ length: 12 }, (_, k) => k).filter((k) => leaderByDot(queryAt(k)) !== leaderByDot(queryAt(0)));
    const apart = Array.from({ length: 12 }, (_, k) => k).filter((k) => leaderByDot(queryAt(k)) !== leaderByCosine(queryAt(k)));
    expect(turn(leaderChange)).toBeLessThanOrEqual(4);
    expect(turn(apart)).toBeLessThanOrEqual(3);
  });
});
