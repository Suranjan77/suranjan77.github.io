import { describe, expect, it } from "vitest";
import { energy } from "./model";
import { buildRailInk, sampleRailProfile } from "./draw-rail";

const toX = (x: number) => 160 + ((x + 3.0) / 6.0) * 1600;
const toY = (e: number) => 760 - ((e - 0.1) / 2.7) * 200;

describe("draw-rail", () => {
  it("matches energy(x) exactly at every sampled groove point", () => {
    const pts = sampleRailProfile(120, toX, toY);
    expect(pts).toHaveLength(121);
    for (const pt of pts) {
      expect(pt.e).toBeCloseTo(energy(pt.x), 12);
      expect(pt.px).toBeCloseTo(toX(pt.x), 9);
      expect(pt.py).toBeCloseTo(toY(pt.e), 9);
    }
  });

  it("builds a closed iron section ink with deep hollow lower on canvas than shallow hollow", () => {
    const built = buildRailInk(toX, toY, 780);
    expect(built.ink).toBeTruthy();
    const left = built.profile.find((p) => Math.abs(p.x + 1.65) < 0.03)!;
    const right = built.profile.find((p) => Math.abs(p.x - 1.55) < 0.03)!;
    expect(right.py).toBeGreaterThan(left.py + 50);
  });
});