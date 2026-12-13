import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { drawPegs, SAMPLE_PEGS } from "./draw-pegs";

describe("draw-pegs", () => {
  it("defines the three sample pegs in order: observatory, machine, arithmetic", () => {
    expect(SAMPLE_PEGS.map((p) => p.id)).toEqual(["observatory", "neural", "numbers"]);
    expect(SAMPLE_PEGS.map((p) => p.title)).toEqual(["Observatory", "Machine", "Arithmetic"]);
  });

  it("cuts the brass rail, pins and hanging tags into B.Ink", () => {
    const ink = new B.Ink();
    const wash = new Wash();
    drawPegs(ink, wash, "observatory");
    expect(ink.S.length).toBeGreaterThan(10);
  });
});
