import { describe, expect, it } from "vitest";
import { advance, createRun, currentTime, dataShare, quality } from "./model";

describe("reverse sampling", () => {
  it("starts as noise and ends on the data", () => {
    const run = createRun(600, 1, "cosine", 60, "ddim");
    expect(currentTime(run)).toBe(1);
    expect(quality(run.pos).onData).toBeLessThan(0.4);
    let finished = false;
    while (!finished) finished = advance(run, 7);
    expect(run.done).toBe(60);
    expect(currentTime(run)).toBe(0);
    expect(quality(run.pos).onData).toBeGreaterThan(0.95);
  });

  it("is deterministic with DDIM and seeded with DDPM", () => {
    const a = createRun(50, 3, "linear", 20, "ddim");
    const b = createRun(50, 3, "linear", 20, "ddim");
    advance(a, 20);
    advance(b, 20);
    expect(Array.from(a.pos)).toEqual(Array.from(b.pos));
    const c = createRun(50, 3, "linear", 20, "ddpm");
    const d = createRun(50, 3, "linear", 20, "ddpm");
    advance(c, 20);
    advance(d, 20);
    expect(Array.from(c.pos)).toEqual(Array.from(d.pos));
    expect(Array.from(c.pos)).not.toEqual(Array.from(a.pos));
  });

  it("needs many steps for DDPM but few for DDIM", () => {
    const final = (steps: number, sampler: "ddpm" | "ddim") => {
      const run = createRun(500, 2, "cosine", steps, sampler);
      advance(run, steps);
      return quality(run.pos).onData;
    };
    expect(final(5, "ddim")).toBeGreaterThan(final(5, "ddpm"));
    expect(final(200, "ddpm")).toBeGreaterThan(0.9);
  });

  it("reproduces the class proportions of the data", () => {
    const run = createRun(1500, 5, "cosine", 80, "ddpm");
    advance(run, 80);
    const q = quality(run.pos);
    const target = dataShare();
    q.classShare.forEach((s, k) => expect(s).toBeCloseTo(target[k], 1));
    expect(target.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });

  it("records trails for tracked particles", () => {
    const run = createRun(20, 1, "linear", 10, "ddim", [0, 5]);
    advance(run, 10);
    expect(run.trails).toHaveLength(2);
    expect(run.trails[0]).toHaveLength(11);
    expect(run.trails[1][10]).toEqual([run.pos[10], run.pos[11]]);
  });
});
