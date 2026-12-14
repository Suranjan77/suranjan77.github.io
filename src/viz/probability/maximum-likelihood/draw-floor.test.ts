// draw-floor.test.ts — the floor picture's geometry, pinned against the design and the
// clearances: mound outlines are exact integer arithmetic, ticks land on every integer μ, the
// sack clears the map inset called in and the border while waiting, stipple is deterministic.
// The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import {
  AXIS_TOP, CALLED_X, MOUND, SACK, WAIT_AT,
  drawAxis, drawCalledSack, drawMounds, drawWaitingSack, moundPoly, sackBody, sackMouth, tickXs,
} from "./draw-floor";

describe("the yard floor", () => {
  it("ticks land on every integer μ — 200 to 1700 in steps of 150", () => {
    expect(tickXs()).toEqual([200, 350, 500, 650, 800, 950, 1100, 1250, 1400, 1550, 1700]);
    const ink = new B.Ink();
    drawAxis(ink, [200, 900, 1700, 930]);
    expect(ink.count()).toBe(12); // one frame outline + eleven ticks — stroke entries are exact
    expect(ink.groups()).toEqual(["main"]);
  });

  it("the mound is exact integer arithmetic on the spec — crown at 872", () => {
    expect(MOUND).toEqual({ hw: 15, sh: 7, shy: 14, h: 28 });
    expect(AXIS_TOP).toBe(900);
    expect(moundPoly(800)).toEqual([[785, 900], [793, 886], [800, 872], [807, 886], [815, 900]]);
  });

  it("the sack body mirrors its offsets — called in at 1490 it clears the map's left edge", () => {
    expect(sackBody(1490, 900)).toEqual([
      [1454, 900], [1442, 848], [1456, 804], [1460, 785],
      [1520, 785], [1524, 804], [1538, 848], [1526, 900],
    ]);
    expect(Math.max(...sackBody(1490, 900).map((p) => p[0]))).toBe(1538); // < 1540, the map inset
    expect(CALLED_X).toBe(1490); // xForMu(4.6), integer-exact
  });

  it("the waiting sack stays inside SAFE and clears the map's foot", () => {
    expect(WAIT_AT).toEqual([1710, 982]);
    const w = sackBody(1710, 982);
    expect(Math.max(...w.map((p) => p[0]))).toBeLessThanOrEqual(1824); // inside SAFE right
    expect(Math.min(...w.map((p) => p[0]))).toBeGreaterThanOrEqual(96);
    expect(Math.min(...w.map((p) => p[1]))).toBe(867);  // mouth line; clears map's foot
    expect(Math.max(...w.map((p) => p[1]))).toBe(982);  // base inside SAFE bottom (990)
  });

  it("the mouth straddles the mouth line — ellipse centre 6 above it", () => {
    const m = sackMouth(1490, 900); // ellipsePts(1490, 779, 22, 7), n = 64
    expect(m).toHaveLength(64);
    expect(m[0]).toEqual([1512, 779]);   // k=0: [cx + rx, cy]
    expect(m[16]).toEqual([1490, 786]);  // k=16 (a = π/2): [cx, cy + ry]
    expect(SACK.rx).toBe(22);
    expect(SACK.ry).toBe(7);
  });

  it("mound stipple draws grain — deterministic across rebuilds", () => {
    const xs = [500, 537, 574, 611, 648, 685]; // six mounds — the bounds sit far from the tail
    const a = new B.Ink(), b = new B.Ink();
    drawMounds(a, xs);
    drawMounds(b, xs);
    expect(a.count()).toBe(b.count()); // RNG-seeded — same input, same dots
    expect(a.count()).toBeGreaterThan(20); // six outlines + ~7 grains each
    expect(a.count()).toBeLessThan(200);
    const day = new B.Ink();
    drawMounds(day, Array.from({ length: 18 }, (_, k) => 500 + k * 37));
    expect(day.count()).toBeGreaterThan(80); // eighteen outlines + their grain
    expect(day.groups()).toEqual(["main"]);
  });

  it("both sacks draw bodies, grain and mouths in the main group", () => {
    const w = new B.Ink();
    drawWaitingSack(w);
    expect(w.count()).toBeGreaterThan(30); // patch + body + grain + mouth
    expect(w.count()).toBeLessThan(200);
    expect(w.groups()).toEqual(["main"]);
    const c = new B.Ink();
    drawCalledSack(c);
    expect(c.count()).toBeGreaterThan(30);
    expect(c.count()).toBeLessThan(200);
    expect(c.groups()).toEqual(["main"]);
  });
});
