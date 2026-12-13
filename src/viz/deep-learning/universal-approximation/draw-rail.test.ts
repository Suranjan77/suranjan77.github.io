import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawRail } from "./draw-rail";

describe("drawRail", () => {
  it("engraves the straightedge rail, target stamps, crank, and 200-steps lever", () => {
    const ink = new B.Ink();
    drawRail(ink, { target: "wave", crankAngle: 0.4, leverPull: 0.5, canAdd: true });
    expect(ink.groups()).toEqual(["straightedge-rail", "control-rail", "target-stamps", "crank", "lever"]);
    expect(ink.count("crank")).toBeGreaterThan(10);
    expect(ink.count("lever")).toBeGreaterThan(3);
  });
});
