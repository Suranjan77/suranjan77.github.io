import { describe, expect, it } from "vitest";
import { fromPosition } from "./Diagram";
import { examples, projection, readExperiment, writeExperiment, type Experiment } from "./experiment";

describe("experiment deep links", () => {
  it("defines six requested example states", () => {
    expect(examples).toEqual([
      { angle: 30, length: 1.8, base: 2, mode: "projection" },
      { angle: 90, length: 1.8, base: 2, mode: "projection" },
      { angle: 130, length: 1.8, base: 2, mode: "projection" },
      { angle: 30, length: 1, base: 2, mode: "projection" },
      { angle: 120, length: 1.5, base: 2, mode: "search" },
      { angle: 100, length: 1.5, base: 2, mode: "search" },
    ]);
    expect(examples.map((_, i) => readExperiment(`?step=${i + 1}`))).toEqual(examples);
  });

  it("round trips explicit values and retains unrelated parameters", () => {
    const state: Experiment = { angle: 47, length: 0, base: 1.25, mode: "search" };
    const query = writeExperiment(state, "?step=6&embed=1&theme=warm");
    expect(new URLSearchParams(query)).toEqual(new URLSearchParams("step=6&embed=1&theme=warm&angle=47&length=0&base=1.25&mode=search"));
    expect(readExperiment(query)).toEqual(state);
  });

  it("ignores invalid and out-of-range values while retaining a valid step", () => {
    expect(readExperiment("?step=5&angle=181&length=-1&base=3&mode=other")).toEqual(examples[4]);
    expect(readExperiment("?step=0&angle=45.5&length=2.5&base=0.5&mode=projection")).toEqual({
      ...examples[0], angle: 45.5, length: 2.5, base: 0.5,
    });
    expect(readExperiment("?step=2.4")).toEqual(examples[0]);
  });
});

describe("projection geometry", () => {
  it("keeps cardinal components exactly zero and gives the expected signed projection", () => {
    const vertical = projection(examples[1]);
    expect(vertical.dot).toBe(0);
    expect(vertical.projection).toEqual([0, 0]);
    expect(vertical.cosine).toBe(0);
    expect(projection(examples[0]).dot).toBeCloseTo(1.8 * 2 * Math.cos(Math.PI / 6));
    expect(projection(examples[2]).dot).toBeLessThan(0);
    expect(projection(examples[0]).angleDeg).toBeCloseTo(30);
    expect(projection(examples[3]).normA).toBe(1);
  });

  it("handles a zero vector without inventing cosine or angle", () => {
    const result = projection({ ...examples[0], length: 0 });
    expect(result.dot).toBe(0);
    expect(result.normA).toBe(0);
    expect(result.cosine).toBeNaN();
    expect(result.angleDeg).toBeNaN();
    expect(result.projection).toEqual([0, 0]);
  });

  it("sets the vertical component to exactly zero at both endpoints", () => {
    expect(projection({ ...examples[0], angle: 0 }).projection[1]).toBe(0);
    expect(projection({ ...examples[0], angle: 180 }).projection[1]).toBe(0);
  });
});

describe("mapping a drag back to the experiment", () => {
  it("maps the origin, cardinal points and both range limits", () => {
    expect(fromPosition(360,322,false)).toEqual({angle:0,length:0});
    expect(fromPosition(360,219,false)).toEqual({angle:90,length:1});
    expect(fromPosition(0,322,false)).toEqual({angle:180,length:2.5});
    expect(fromPosition(700,400,false)).toEqual({angle:0,length:2.5});
    expect(fromPosition(360,69,true)).toEqual({angle:90});
  });

  it("separates changing the base length from changing the projected vector", () => {
    const start = projection(examples[0]);
    const shorter = projection({...examples[0], base:1});
    expect(shorter.shadow).toBeCloseTo(start.shadow);
    expect(shorter.cosine).toBeCloseTo(start.cosine);
    expect(shorter.dot).toBeCloseTo(start.dot/2);
  });
});
