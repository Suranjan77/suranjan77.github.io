import { describe, expect, it } from "vitest";
import { B, Wash } from "@/viz/plate/engine/index.js";
import { POP_SIZE, SCENE_SEED, evolveGa } from "./model";
import { LOOM_BOX, drawLoom, weavePreview } from "./draw-loom";

describe("draw-loom", () => {
  it("weaves Parent 1 easting with Parent 2 northing exactly", () => {
    const gen = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const w = weavePreview(gen.pop[0], gen.pop[1]);
    expect(w.easting).toBe(gen.pop[0].x);
    expect(w.northing).toBe(gen.pop[1].y);
  });

  it("anchors the bench at the design's exact coordinates", () => {
    expect(LOOM_BOX).toEqual([170, 700, 760, 940]);
  });

  it("cuts deterministic bench, three cards and shuttle threads", () => {
    const gen = evolveGa(POP_SIZE, 12, 0.25, SCENE_SEED);
    const a = new B.Ink();
    const b = new B.Ink();
    drawLoom(a, new Wash(), gen);
    drawLoom(b, new Wash(), gen);
    expect(a.count()).toBeGreaterThan(8);
    expect(b.count()).toBe(a.count());
  });
});
