import { describe, expect, it } from "vitest";
import {
  ANGLE_BEHIND,
  ANGLE_RIGHT,
  ANGLE_START,
  LEN_DOUBLE,
  LEN_START,
  LEN_UNIT,
  QUERY_START,
  ROD,
  analysePair,
  leaderByCosine,
  leaderByDot,
  polar,
  queryAtAngle,
  rankByDot,
  rankBySimilarity,
  words,
} from "./model";

describe("vectors and dot product — sundial arithmetic", () => {
  it("agrees between the component and geometric definitions", () => {
    const a = [1.3, -0.4] as const;
    const b = [0.2, 2.1] as const;
    const r = analysePair(a, b);
    expect(r.dot).toBeCloseTo(1.3 * 0.2 + -0.4 * 2.1, 12);
    expect(r.dot).toBeCloseTo(r.normA * r.normB * r.cosine, 12);
  });

  it("reads 3.12 at the starting 30° rod against b = (2, 0)", () => {
    const r = analysePair(polar(ANGLE_START, LEN_START), ROD);
    expect(r.dot).toBeCloseTo(3.12, 2);
    expect(r.shadow * r.normB).toBeCloseTo(r.dot, 12);
    expect(r.cosine).toBeCloseTo(Math.cos((30 * Math.PI) / 180), 12);
  });

  it("casts no shadow at 90° and a negative one behind the pivot", () => {
    const edge = analysePair(polar(ANGLE_RIGHT, LEN_START), ROD);
    expect(edge.dot).toBeCloseTo(0, 12);
    expect(edge.shadow).toBeCloseTo(0, 12);
    expect(edge.angleDeg).toBeCloseTo(90, 10);

    const behind = analysePair(polar(ANGLE_BEHIND, LEN_START), ROD);
    expect(behind.dot).toBeLessThan(0);
    expect(behind.shadow).toBeLessThan(0);
  });

  it("doubles the dot product without moving the cosine when a doubles", () => {
    const one = analysePair(polar(ANGLE_START, LEN_UNIT), ROD);
    const two = analysePair(polar(ANGLE_START, LEN_DOUBLE), ROD);
    expect(two.dot).toBeCloseTo(2 * one.dot, 12);
    expect(two.cosine).toBeCloseTo(one.cosine, 12);
  });

  it("returns NaN cosine for the zero vector instead of dividing by zero", () => {
    const r = analysePair([0, 0], ROD);
    expect(Number.isNaN(r.cosine)).toBe(true);
    expect(r.dot).toBe(0);
    expect(r.shadow).toBe(0);
  });
});

describe("the ten mason words and query ranking", () => {
  it("lists the ten design words", () => {
    expect(words.map((w) => w.word)).toEqual([
      "stone", "mortar", "course", "joint", "arch", "chord", "line", "plumb", "level", "square",
    ]);
  });

  it("starts at 120° where reach and direction agree on chord", () => {
    const q0 = queryAtAngle(QUERY_START);
    expect(leaderByDot(q0)).toBe("chord");
    expect(leaderByCosine(q0)).toBe("chord");
  });

  it("changes the reach leader within two 5° turns and disagrees with direction at 100°", () => {
    expect(leaderByDot(queryAtAngle(110))).toBe("arch");
    expect(leaderByDot(queryAtAngle(100))).toBe("arch");
    expect(leaderByCosine(queryAtAngle(100))).toBe("line");
  });

  it("cycles through at least five distinct leaders around the rose", () => {
    const seen = new Set<string>();
    for (let deg = 0; deg < 360; deg += 5) seen.add(leaderByDot(queryAtAngle(deg)));
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  it("ignores query length when ranking by direction (cosine)", () => {
    const short = rankBySimilarity(polar(100, 0.2)).map((w) => w.word);
    const long = rankBySimilarity(polar(100, 5.0)).map((w) => w.word);
    expect(short).toEqual(long);
    const dots = rankByDot(queryAtAngle(100)).map((w) => w.dot);
    expect([...dots].sort((a, b) => b - a)).toEqual(dots);
  });
});
