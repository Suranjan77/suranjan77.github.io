import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { drawGauge, gaugeWashPolys } from "./draw-gauge";
import { fitOutputLayer, targets } from "./model";

describe("drawGauge", () => {
  it("draws slats, heavy gauge curve, and hinge pins for a single kink", () => {
    const net = fitOutputLayer([0.5], targets.wave.f);
    const ink = new B.Ink();
    drawGauge(ink, net);
    expect(ink.groups()).toEqual(["gauge-slats", "gauge-curve", "hinge-pins"]);
    expect(ink.count("hinge-pins")).toBeGreaterThan(0);
  });

  it("includes faint individual hinge curves when two or more hinges exist", () => {
    const net = fitOutputLayer([-1.2, 0.2, 1.3], targets.wave.f);
    const ink = new B.Ink();
    drawGauge(ink, net, 1);
    expect(ink.groups()).toContain("hinge-components");
    expect(ink.count("hinge-components")).toBe(3);
  });

  it("builds a closed wash polygon between gauge and target across all 121 samples", () => {
    const net = fitOutputLayer([-1, 1], targets.bump.f);
    const polys = gaugeWashPolys(net, "bump");
    expect(polys).toHaveLength(1);
    expect(polys[0]).toHaveLength(242);
  });
});
