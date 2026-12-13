import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { bedToWorld, drawBeds, drawBench } from "./draw-beds";
import { CLOUD_SEED, CLOUD_SIZE, makeCloud, pickTrackedIndices } from "./model";

const BEDS = {
  bench: [170, 525, 1040, 945] as const,
  centre: [605, 735] as const,
  scale: 72,
};

describe("draw-beds", () => {
  const cloud = makeCloud(CLOUD_SIZE, CLOUD_SEED);
  const tracked = pickTrackedIndices(cloud);

  it("maps math coordinates isotropically and clamps within the bench", () => {
    const [cx, cy] = bedToWorld(0, 0, BEDS);
    expect(cx).toBe(605);
    expect(cy).toBe(735);
    const [rx, ry] = bedToWorld(1, 1, BEDS);
    expect(rx - cx).toBe(72);
    expect(cy - ry).toBe(72);
    const [clampedX] = bedToWorld(50, 0, BEDS);
    expect(clampedX).toBeLessThanOrEqual(BEDS.bench[2] - 18);
  });

  it("cuts the static bench and three shallow tray outlines", () => {
    const ink = new B.Ink();
    drawBench(ink, BEDS);
    expect(ink.groups()).toEqual(["bench", "trays"]);
    expect(ink.count("trays")).toBeGreaterThanOrEqual(3);
  });

  it("draws only grains when tags are lowered, and adds journeys, halfway ticks and tags when lifted", () => {
    const plain = new B.Ink();
    drawBeds(plain, cloud, "linear", 0.3, tracked, false, BEDS);
    expect(plain.groups()).toEqual(["grains"]);
    expect(plain.count("grains")).toBe(CLOUD_SIZE * 2);

    const tagged = new B.Ink();
    drawBeds(tagged, cloud, "cosine", 0.5, tracked, true, BEDS);
    expect(tagged.groups()).toEqual(["grains", "journeys", "halfTicks", "tags"]);
    expect(tagged.count("journeys")).toBeGreaterThanOrEqual(6);
    expect(tagged.count("halfTicks")).toBe(12); // 6 grains × 2 cross strokes
    expect(tagged.count("tags")).toBeGreaterThanOrEqual(6);
  });
});
