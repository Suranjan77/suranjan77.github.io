import { describe, expect, it } from "vitest";
import { isPlateLesson } from "@/viz/plate-lessons";
import { ROD, analysePair, leaderByCosine, leaderByDot, polar, queryAtAngle, words } from "./model";
import { START, checkMet } from "./checks";
import * as checksModule from "./checks";

describe("vectors-and-dot-product finish", () => {
  it("stands as a registered plate lesson with no legacy restsOn export", () => {
    expect(isPlateLesson("vectors-and-dot-product")).toBe(true);
    expect("restsOn" in checksModule).toBe(false);
    expect(typeof checkMet).toBe("function");
    expect(words).toHaveLength(10);
  });

  it("holds the sundial and word-rose numbers end to end", () => {
    const s0 = START[0];
    const p0 = analysePair(polar(s0.angleDeg, s0.len), ROD);
    expect(p0.dot).toBeCloseTo(3.12, 2);

    const p2 = analysePair(polar(START[2].angleDeg, START[2].len), ROD);
    expect(p2.dot).toBeGreaterThan(0);
    expect(analysePair(polar(115, START[2].len), ROD).dot).toBeLessThan(0);

    const p3One = analysePair(polar(START[3].angleDeg, START[3].len), ROD);
    const p3Two = analysePair(polar(START[3].angleDeg, START[3].len * 2), ROD);
    expect(p3Two.dot).toBeCloseTo(2 * p3One.dot, 10);
    expect(p3Two.cosine).toBeCloseTo(p3One.cosine, 12);

    const qStart = queryAtAngle(START[4].queryDeg);
    expect(leaderByDot(qStart)).toBe(leaderByCosine(qStart));
    const qDiff = queryAtAngle(100);
    expect(leaderByDot(qDiff)).not.toBe(leaderByCosine(qDiff));
  });
});
