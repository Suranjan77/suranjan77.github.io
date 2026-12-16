import { describe, expect, it } from "vitest";
import {
  BIN_WIDTH, GROUP_IDS, HEIGHT_RANGE, LINE_SIZE, MAX_PICKS,
  drawPlaces, groups, personAt, personHeight, pileDensities, quarterCuts,
} from "./heights";

const line = (id: (typeof GROUP_IDS)[number]) => Array.from({ length: LINE_SIZE }, (_, i) => personHeight(groups[id], i));

describe("height model", () => {
  it("matches CDC Table 8 percentiles within 0.41 cm (largest gap: men, 95th, 0.401)", () => {
    const P = [0.05, 0.1, 0.15, 0.25, 0.5, 0.75, 0.85, 0.9, 0.95];
    const women = [149.6, 152.0, 153.9, 156.4, 161.2, 166.1, 168.6, 170.4, 172.5];
    const men = [162.2, 165.2, 167.5, 170.0, 175.2, 180.1, 183.0, 184.8, 187.2];
    P.forEach((p, i) => {
      expect(Math.abs(groups.women.quantile(p) - women[i])).toBeLessThanOrEqual(0.41);
      expect(Math.abs(groups.men.quantile(p) - men[i])).toBeLessThanOrEqual(0.41);
    });
  });

  it("line ends, quartiles and median per group", () => {
    const want = {
      women: [137.84, 156.41, 161.2, 165.99, 184.56],
      men: [150.09, 169.97, 175.1, 180.23, 200.11],
      everyone: [139.26, 160.68, 167.91, 175.52, 198.59],
    };
    for (const id of GROUP_IDS) {
      const g = groups[id];
      const got = [personHeight(g, 0), ...quarterCuts(g), personHeight(g, LINE_SIZE - 1)];
      got.forEach((v, i) => expect(v).toBeCloseTo(want[id][i], 1));
    }
  });

  it("everyone has one hump at 165.3 cm with peak density 0.0352", () => {
    const d = groups.everyone.density;
    const peaks: number[] = [];
    for (let x = 130; x <= 210; x += 0.01) if (d(x) > d(x - 0.01) && d(x) > d(x + 0.01)) peaks.push(x);
    expect(peaks).toHaveLength(1);
    expect(Math.abs(peaks[0] - 165.33)).toBeLessThanOrEqual(0.02);
    expect(Math.abs(d(peaks[0]) - 0.03521)).toBeLessThanOrEqual(0.00002);
  });

  it("peak densities: women 0.05619, men 0.05249", () => {
    expect(groups.women.density(161.2)).toBeCloseTo(0.05619, 5);
    expect(groups.men.density(175.1)).toBeCloseTo(0.05249, 5);
  });

  it("densities integrate to 1 over 100..250", () => {
    for (const id of GROUP_IDS) {
      let area = 0;
      const n = 15_000;
      const w = 150 / n;
      for (let i = 0; i < n; i++) area += groups[id].density(100 + (i + 0.5) * w) * w;
      expect(area).toBeCloseTo(1, 6);
    }
  });

  it("ends of the line are finite people", () => {
    expect(personAt(0)).toBe(0);
    expect(personAt(0.999)).toBe(999);
    expect(personAt(1)).toBe(999);
    expect(personAt(-0.2)).toBe(0);
    expect(Number.isFinite(personHeight(groups.women, personAt(0)))).toBe(true);
  });

  it("same seed gives the same places across groups", () => {
    expect(drawPlaces(500)).toEqual(drawPlaces(500));
    expect(drawPlaces(10)).toEqual(drawPlaces(500).slice(0, 10));
    drawPlaces(500).forEach((u) => expect(u >= 0 && u < 1).toBe(true));
  });

  it("caps places at MAX_PICKS", () => {
    expect(drawPlaces(5000)).toHaveLength(MAX_PICKS);
  });

  it("pile of the whole line sums to area 1 and has no clamped heights", () => {
    for (const id of GROUP_IDS) {
      const hs = line(id);
      hs.forEach((h) => expect(h > HEIGHT_RANGE[0] && h < HEIGHT_RANGE[1]).toBe(true));
      const d = pileDensities(hs);
      expect(d).toHaveLength(40);
      expect(d.reduce((s, v) => s + v * BIN_WIDTH, 0)).toBeCloseTo(1, 12);
    }
  });
});
