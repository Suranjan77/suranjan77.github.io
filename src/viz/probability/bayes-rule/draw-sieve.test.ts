import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawSieve } from "./draw-sieve";

const SIEVE = [1400, 470, 1790, 620] as const; // the frozen LAYOUT.sieve span

describe("drawSieve", () => {
  it("cuts under exactly two groups — the frame and the mesh", () => {
    const ink = new B.Ink();
    drawSieve(ink, SIEVE);
    expect(ink.groups()).toEqual(["sieve", "mesh"]);
  });

  it("the frame is two rails, both above the burin's minimum width", () => {
    const ink = new B.Ink();
    drawSieve(ink, SIEVE);
    // 2.2 and 1.2 are well over minW 0.16 — neither line breaks, so both survive.
    expect(ink.count("sieve")).toBe(2);
  });

  it("the mesh is two seeded hatch families — forty-two lines at this spacing", () => {
    const ink = new B.Ink();
    drawSieve(ink, SIEVE);
    expect(ink.count("mesh")).toBe(42); // seeds 3 and 4, spacing 10, fixed forever
  });

  it("the same span always cuts the same sieve", () => {
    const a = new B.Ink();
    const b = new B.Ink();
    drawSieve(a, SIEVE);
    drawSieve(b, SIEVE);
    expect(a.groups()).toEqual(b.groups());
    expect(a.count("mesh")).toBe(b.count("mesh"));
  });
});
