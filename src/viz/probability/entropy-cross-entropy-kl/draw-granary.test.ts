// draw-granary.test.ts — the granary picture's geometry, pinned against the specs and the
// bands: bodies and mouths sit exactly where the design places them around P63's bands, the
// floor-share rule draws nothing, and the stipple is deterministic. The scene's wiring stays
// pinned by Scene.test.tsx; the composition on the sheet is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { BELIEF_SACK, TRUTH_SACK, drawFloor, drawGallery, drawGrain, floorPts, galleryPts, sackBody, sackMouth } from "./draw-granary";

describe("the granary picture", () => {
  it("the truth body wraps the band — bottom 898, mouth line 536, belly ±84 at 740", () => {
    expect(sackBody(300, TRUTH_SACK)).toEqual([
      [238, 898], [216, 740], [240, 560], [246, 536],
      [354, 536], [360, 560], [384, 740], [362, 898],
    ]);
  });

  it("the belief body fits the gallery — bottom 312, mouth line 152, inside (200,120)–(1240,330)", () => {
    expect(sackBody(300, BELIEF_SACK)).toEqual([
      [242, 312], [226, 244], [242, 172], [248, 152],
      [352, 152], [358, 172], [374, 244], [358, 312],
    ]);
  });

  it("the mouths straddle their mouth lines — ellipse centres 6 above", () => {
    const t = sackMouth(300, TRUTH_SACK); // ellipsePts(300, 530, 54, 14), n = 64
    expect(t).toHaveLength(64);
    expect(t[0]).toEqual([354, 530]);   // k=0: [cx + rx, cy]
    expect(t[16]).toEqual([300, 544]);  // k=16 (a = π/2): [cx, cy + ry]
    const b = sackMouth(300, BELIEF_SACK); // ellipsePts(300, 146, 52, 12)
    expect(b[0]).toEqual([352, 146]);
    expect(b[16]).toEqual([300, 158]);
  });

  it("the floor and gallery frames are the rects' corners — exact", () => {
    expect(floorPts([160, 460, 1240, 940])).toEqual([[160, 460], [1240, 460], [1240, 940], [160, 940]]);
    expect(galleryPts([200, 120, 1240, 330])).toEqual([[200, 120], [1240, 120], [1240, 330], [200, 330]]);
  });

  it("the floor share draws nothing — the sack reads empty, honestly", () => {
    const ink = new B.Ink();
    drawGrain(ink, [300, 500], [900, 900], TRUTH_SACK.bottom, TRUTH_SACK.hw); // band bottom = floor share
    expect(ink.count()).toBe(0);
    const at = new B.Ink();
    drawGrain(at, [300], [892], TRUTH_SACK.bottom, TRUTH_SACK.hw); // exactly ib — still nothing
    expect(at.count()).toBe(0);
  });

  it("grain below the lip draws — dots and a surface line, deterministic across rebuilds", () => {
    const a = new B.Ink(), b = new B.Ink();
    drawGrain(a, [300], [746.57], TRUTH_SACK.bottom, TRUTH_SACK.hw); // wheat's init share
    drawGrain(b, [300], [746.57], TRUTH_SACK.bottom, TRUTH_SACK.hw);
    expect(a.count()).toBe(b.count()); // the stipple is RNG-seeded — same input, same dots
    expect(a.count()).toBeGreaterThan(70); // ~94 expected: 244 candidates × 0.35 pass ≈ 85 dots + surface line
    expect(a.count()).toBeLessThan(400);
    expect(a.groups()).toEqual(["main"]);
    const sliver = new B.Ink();
    drawGrain(sliver, [1100], [890.09], TRUTH_SACK.bottom, TRUTH_SACK.hw); // beans' init: a 2 px sliver
    expect(sliver.count()).toBeGreaterThan(0);
  });

  it("the floor and gallery cuts add strokes in the main group", () => {
    const ink = new B.Ink();
    drawFloor(ink, [160, 460, 1240, 940]);
    drawGallery(ink, [200, 120, 1240, 330]);
    expect(ink.count()).toBeGreaterThan(100); // frames + edges + tooth stipple
    expect(ink.groups()).toEqual(["main"]);
  });
});
