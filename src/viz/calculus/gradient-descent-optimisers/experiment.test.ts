import { describe, expect, it } from "vitest";
import { bottom, error, methods, replay, slope, start, step } from "./experiment";

const moves = (method: typeof methods[number], count: number, rate: number) => {
  const trail = replay(method, count, rate);
  return trail.slice(1).map((s, i) => s.at - trail[i].at);
};

describe("the valley", () => {
  it("has one lowest point, and a slope that matches its height", () => {
    expect(slope(bottom)).toBeCloseTo(0, 8);
    for (let x = -.9; x < 10.9; x += .05) {
      expect(error(x)).toBeGreaterThanOrEqual(0);
      expect((error(x + 1e-5) - error(x - 1e-5)) / 2e-5).toBeCloseTo(slope(x), 3);
      if (Math.abs(x - bottom) > .01) expect(Math.sign(slope(x))).toBe(Math.sign(x - bottom));
    }
  });
});

describe("the three methods", () => {
  it("plain steps follow the slope, so they shrink on the flat stretch", () => {
    const m = moves("plain", 20, .4);
    expect(m[0]).toBeCloseTo(-.4 * slope(start.at), 10);
    expect(m[19]).toBeLessThan(m[0] / 3);
    expect(error(replay("plain", 60, .4).at(-1)!.at)).toBeLessThan(.001);
  });
  it("momentum begins like a plain step, and then carries most of its speed over the flat", () => {
    const first = step("momentum", start, .4);
    expect(first.kept).toBeCloseTo(0, 10);
    expect(first.move).toBeCloseTo(step("plain", start, .4).move, 10);
    const later = step("momentum", replay("momentum", 6, .4).at(-1)!, .4);
    expect(later.kept).toBeGreaterThan(later.move * .7);
    expect(Math.max(...replay("momentum", 12, .4).map((s) => s.at))).toBeGreaterThan(bottom + .5);
  });
  it("Adam's first step is the step size itself, and the next ones stay near it", () => {
    const m = moves("adam", 8, .4);
    expect(m[0]).toBeCloseTo(.4, 6);
    for (const move of m) { expect(move).toBeGreaterThan(.2); expect(move).toBeLessThan(.45); }
  });
  it("steps that are too big jump over the lowest point and never settle", () => {
    const late = replay("plain", 40, 2).slice(-10).map((s) => Math.sign(s.at - bottom));
    expect(new Set(late).size).toBe(2);
    expect(Math.min(...replay("plain", 40, 2).slice(-10).map((s) => error(s.at)))).toBeGreaterThan(.02);
  });
});
