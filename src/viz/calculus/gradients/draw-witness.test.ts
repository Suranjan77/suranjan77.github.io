// draw-witness.test.ts — the witness inset's geometry, pinned against the frozen board and the
// model itself: the patch centres on the board's middle at four times the map's scale, the
// needle runs its fixed lengths exactly where ∇f is exact, the square stands dead true at the
// crossing, flat ground draws no needle, and every clipped contour stroke stays on the board.
// The scene's wiring stays pinned by Scene.test.tsx; the composition on the sheet — the title
// against the frame's head, the square against the crossing — is Part D's eye.
import { describe, expect, it } from "vitest";
import { B } from "@/viz/plate/engine/index.js";
import { CONTOUR_STEP } from "./draw-map";
import { contourLevels } from "./model";
import { SHEET } from "./sheet";
import { drawWitness, witnessCut } from "./draw-witness";

const WITNESS: [number, number, number, number] = [1300, 680, 1880, 1035]; // C4's frozen LAYOUT.witness
const LEVELS = contourLevels(CONTOUR_STEP); // the static hill country — the map's own loops

describe("the contour-crossing witness", () => {
  it("the patch centres on the board's middle, magnified four times the map", () => {
    const c = witnessCut(WITNESS, { x: -1, y: -0.8 }, LEVELS);
    expect(c.center).toEqual([1590, 857.5]); // exact in doubles for the frozen rect
    expect(c.scale).toBe(SHEET.scale * 4);   // four is a power of two — the double is exact
  });

  it("at the origin the needle points uphill exactly — head 90, tail 45", () => {
    const c = witnessCut(WITNESS, { x: 0, y: 0 }, LEVELS); // ∇f = [3, −3]: screen direction [3, 3]/m
    const [tail, head] = c.needle!;
    // The two components of the screen direction are the same double (∇f's components are
    // equal and opposite), so the head's offsets from the centre are equal to within the
    // float noise of the centre subtraction — closeness at nine decimals, not equality.
    expect((head[0] - c.center[0]) - (head[1] - c.center[1])).toBeCloseTo(0, 9);
    expect(Math.hypot(head[0] - c.center[0], head[1] - c.center[1])).toBeCloseTo(90, 9);
    expect(Math.hypot(c.center[0] - tail[0], c.center[1] - tail[1])).toBeCloseTo(45, 9);
    // The literals: 90/√2 = 63.639610307…, 45/√2 = 31.819805153…
    expect(head[0]).toBeCloseTo(1653.639610307, 6);
    expect(head[1]).toBeCloseTo(921.139610307, 6);
    expect(tail[0]).toBeCloseTo(1558.180194847, 6);
    expect(tail[1]).toBeCloseTo(825.680194847, 6);
  });

  it("the square straddles the crossing — sides of 26, the corner dead true", () => {
    const c = witnessCut(WITNESS, { x: 0, y: 0 }, LEVELS);
    const [q1, q2, q3] = c.square!;
    expect(q1[0]).toBeCloseTo(1608.384776311, 6); // centre + 26·û — 26/√2 = 18.3847763109…
    expect(q1[1]).toBeCloseTo(875.884776311, 6);
    expect(q2[0]).toBeCloseTo(1626.769552622, 6); // centre + 26·(û + t) — the far corner
    // The one true equality: at the origin û and t are equal and opposite in y, so the far
    // corner's offset is SIDE · 0 exactly and its height is the centre's height exactly.
    expect(q2[1]).toBe(857.5);
    expect(q3[1]).toBeCloseTo(839.115223689, 6);
    // Dead square: the two sides from the centre are perpendicular — their dot product
    // cancels to the float noise of the centre subtraction (~4e-12), never more.
    expect((q1[0] - c.center[0]) * (q3[0] - c.center[0]) + (q1[1] - c.center[1]) * (q3[1] - c.center[1])).toBeCloseTo(0, 9);
    expect(Math.hypot(q1[0] - c.center[0], q1[1] - c.center[1])).toBeCloseTo(26, 9);
    expect(Math.hypot(q2[0] - q1[0], q2[1] - q1[1])).toBeCloseTo(26, 9);
  });

  it("flat ground has no uphill — the needle and its square are not drawn", () => {
    const c = witnessCut(WITNESS, { x: 1, y: -1 }, LEVELS); // the summit: ∇f = [0, 0] exactly
    expect(c.needle).toBeNull();
    expect(c.square).toBeNull();
    expect(c.center).toEqual([1590, 857.5]); // the glass still centres — on nothing in particular
  });

  it("every contour stroke stays on the board — and at the origin some cross", () => {
    const c = witnessCut(WITNESS, { x: 0, y: 0 }, LEVELS); // f(0, 0) = 0 exactly: level 0 crosses
    expect(c.contours.length).toBeGreaterThan(0);
    for (const seg of c.contours) {
      expect(seg).toHaveLength(2);
      for (const [x, y] of seg) {
        // Clipped endpoints ride the boundary within float noise — a micron of slack, never more.
        expect(x).toBeGreaterThanOrEqual(1300 - 1e-6);
        expect(x).toBeLessThanOrEqual(1880 + 1e-6);
        expect(y).toBeGreaterThanOrEqual(680 - 1e-6);
        expect(y).toBeLessThanOrEqual(1035 + 1e-6);
      }
    }
  });

  it("the ink carries frame, contours, needle and square — groups in first-appearance order", () => {
    const ink = new B.Ink();
    drawWitness(ink, WITNESS, { x: 0, y: 0 }, LEVELS);
    expect(ink.groups()).toEqual(["main", "contour"]); // frame first; contours take the map's group
    expect(ink.count()).toBeGreaterThanOrEqual(5);     // frame 2 + needle 1 + square 1 + ≥ 1 contour
  });
});
